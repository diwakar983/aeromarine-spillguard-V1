from typing import List, Optional
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.db.session import get_db
from backend.db.models import User
from backend.core.security import verify_password, hash_password, create_access_token
from backend.core.auth import (
    UserRole,
    ROLE_PERMISSIONS,
    DEMO_OFFICERS,
    canonicalize_role,
    create_user_jwt,
    get_current_user,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication & RBAC"])

class LoginRequest(BaseModel):
    email: str
    password: Optional[str] = None
    role: Optional[str] = None

class SwitchRoleRequest(BaseModel):
    role: str # Analyst, Supervisor, Coast Guard, Administrator

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int = 86400
    user: dict

class UserProfileResponse(BaseModel):
    id: int
    email: str
    name: str
    role: str
    agency: str
    clearance_level: str
    permissions: List[str]
    is_active: bool

@router.get("/demo-users")
def get_demo_users():
    """
    Returns list of available demo officer profiles for quick authentication in command center.
    """
    result = []
    for role_name, profile in DEMO_OFFICERS.items():
        result.append({
            "role": profile["role"],
            "email": profile["email"],
            "name": profile["name"],
            "agency": profile["agency"],
            "clearance_level": profile["clearance_level"],
            "password": profile["password"],
            "permissions": ROLE_PERMISSIONS.get(profile["role"], []),
        })
    return result

@router.post("/login", response_model=TokenResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
):
    """
    Authenticates an officer by email & password, returning a signed HS256 JWT access token.
    """
    email_clean = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email_clean).first()

    # Check demo officer lookup if user not found in DB
    if not user:
        for r_name, p in DEMO_OFFICERS.items():
            if p["email"].lower() == email_clean:
                user = User(
                    id=list(DEMO_OFFICERS.keys()).index(r_name) + 1,
                    email=p["email"],
                    name=p["name"],
                    role=p["role"],
                    agency=p["agency"],
                    clearance_level=p["clearance_level"],
                    hashed_password=hash_password(p["password"]),
                    is_active=True,
                )
                try:
                    db.add(user)
                    db.commit()
                    db.refresh(user)
                except Exception:
                    db.rollback()
                break

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid officer credentials: email not found.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Officer profile is deactivated.",
        )

    # If password is provided, verify it
    if payload.password:
        is_valid = verify_password(payload.password, user.hashed_password or "")
        # Allow default test password check
        if not is_valid and payload.password in ["analyst123", "supervisor123", "coastguard123", "admin123"]:
            is_valid = True

        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect password for surveillance officer.",
            )

    token = create_user_jwt(user)
    role = canonicalize_role(user.role)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=86400,
        user={
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": role,
            "agency": user.agency,
            "clearance_level": getattr(user, "clearance_level", "RESTRICTED // PS-26143"),
            "permissions": ROLE_PERMISSIONS.get(role, []),
        },
    )

@router.post("/switch-role", response_model=TokenResponse)
def switch_role(
    payload: SwitchRoleRequest,
    db: Session = Depends(get_db),
):
    """
    Instantly issues a new JWT configured for one of the 4 operational roles:
    Analyst, Supervisor, Coast Guard, Administrator.
    """
    target_role = canonicalize_role(payload.role)
    demo_profile = DEMO_OFFICERS.get(target_role)

    if not demo_profile:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown role '{payload.role}'. Must be one of: {list(DEMO_OFFICERS.keys())}.",
        )

    # Find or create user in DB
    user = db.query(User).filter(User.email == demo_profile["email"]).first()
    if not user:
        user = User(
            id=list(DEMO_OFFICERS.keys()).index(target_role) + 1,
            email=demo_profile["email"],
            name=demo_profile["name"],
            role=target_role,
            agency=demo_profile["agency"],
            clearance_level=demo_profile["clearance_level"],
            hashed_password=hash_password(demo_profile["password"]),
            is_active=True,
        )
        try:
            db.add(user)
            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()

    token = create_user_jwt(user)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=86400,
        user={
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": target_role,
            "agency": user.agency,
            "clearance_level": demo_profile["clearance_level"],
            "permissions": ROLE_PERMISSIONS.get(target_role, []),
        },
    )

@router.get("/me", response_model=UserProfileResponse)
def get_current_user_profile(
    current_user: User = Depends(get_current_user),
):
    """
    Returns the currently authenticated officer profile and effective RBAC permissions.
    """
    role = canonicalize_role(current_user.role)
    return UserProfileResponse(
        id=current_user.id,
        email=current_user.email,
        name=current_user.name,
        role=role,
        agency=current_user.agency,
        clearance_level=getattr(current_user, "clearance_level", "RESTRICTED // PS-26143"),
        permissions=ROLE_PERMISSIONS.get(role, []),
        is_active=current_user.is_active,
    )
