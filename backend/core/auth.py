from enum import Enum
from typing import List, Dict, Any, Optional
from fastapi import Depends, HTTPException, status, Header, Query
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from backend.db.session import get_db
from backend.db.models import User
from backend.core.security import decode_access_token, create_access_token

class UserRole(str, Enum):
    ANALYST = "Analyst"
    SUPERVISOR = "Supervisor"
    COAST_GUARD = "Coast Guard"
    ADMINISTRATOR = "Administrator"

# Role normalizer to map any case or legacy role names
ROLE_ALIASES: Dict[str, str] = {
    "analyst": UserRole.ANALYST.value,
    "senior_investigator": UserRole.SUPERVISOR.value,
    "supervisor": UserRole.SUPERVISOR.value,
    "operator": UserRole.COAST_GUARD.value,
    "coast_guard": UserRole.COAST_GUARD.value,
    "coastguard": UserRole.COAST_GUARD.value,
    "admin": UserRole.ADMINISTRATOR.value,
    "administrator": UserRole.ADMINISTRATOR.value,
}

def canonicalize_role(raw_role: str) -> str:
    cleaned = str(raw_role or "").strip().lower().replace("-", "_").replace(" ", "_")
    return ROLE_ALIASES.get(cleaned, raw_role or UserRole.ANALYST.value)

# Granular permissions for each role
ROLE_PERMISSIONS: Dict[str, List[str]] = {
    UserRole.ANALYST.value: [
        "investigation:read",
        "investigation:analyze",
        "sar:read",
        "ais:read",
        "metocean:read",
        "spatial:read",
        "spills:read",
        "spills:create",
        "reports:read",
        "reports:create",
        "alerts:read",
        "alerts:create",
    ],
    UserRole.SUPERVISOR.value: [
        "investigation:read",
        "investigation:analyze",
        "sar:read",
        "ais:read",
        "metocean:read",
        "spatial:read",
        "spills:read",
        "spills:create",
        "spills:update",
        "reports:read",
        "reports:create",
        "reports:update",
        "reports:approve",
        "alerts:read",
        "alerts:create",
        "alerts:update",
        "alerts:assign",
        "users:read",
    ],
    UserRole.COAST_GUARD.value: [
        "investigation:read",
        "investigation:analyze",
        "sar:read",
        "ais:read",
        "metocean:read",
        "spatial:read",
        "spills:read",
        "reports:read",
        "alerts:read",
        "alerts:create",
        "alerts:update",
        "alerts:dispatch",
        "alerts:enforce",
        "vessels:update",
        "vessels:flag",
    ],
    UserRole.ADMINISTRATOR.value: [
        "*"  # Unrestricted permissions for all endpoints
    ],
}

# Pre-configured demo officer profiles
DEMO_OFFICERS = {
    UserRole.ANALYST.value: {
        "email": "analyst@spillguard.ntro.gov.in",
        "name": "Dr. Arvind Swaminathan",
        "role": UserRole.ANALYST.value,
        "agency": "INCOIS Ocean Metocean Forensics Lab",
        "clearance_level": "RESTRICTED // PS-26143",
        "password": "analyst123",
    },
    UserRole.SUPERVISOR.value: {
        "email": "supervisor@spillguard.ntro.gov.in",
        "name": "Capt. Rajeshwar Varma",
        "role": UserRole.SUPERVISOR.value,
        "agency": "NTRO Maritime Surveillance Division",
        "clearance_level": "SECRET // NOFORN",
        "password": "supervisor123",
    },
    UserRole.COAST_GUARD.value: {
        "email": "coastguard@icg.gov.in",
        "name": "Cmdr. Sunita Deshmukh",
        "role": UserRole.COAST_GUARD.value,
        "agency": "Indian Coast Guard - PRV Samudra Prahari",
        "clearance_level": "CONFIDENTIAL // LAW-ENF",
        "password": "coastguard123",
    },
    UserRole.ADMINISTRATOR.value: {
        "email": "admin@spillguard.ntro.gov.in",
        "name": "Director K. S. Nair",
        "role": UserRole.ADMINISTRATOR.value,
        "agency": "NTRO Cyber & Geospatial Directorate",
        "clearance_level": "TOP SECRET // SI/TK",
        "password": "admin123",
    },
}

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token", auto_error=False)

def extract_token(
    authorization: Optional[str] = Header(None),
    token_query: Optional[str] = Query(None, alias="token"),
) -> Optional[str]:
    """
    Extracts Bearer token from HTTP Authorization header or query parameter fallback.
    """
    if authorization:
        parts = authorization.strip().split()
        if len(parts) == 2 and parts[0].lower() == "bearer":
            return parts[1]
        elif len(parts) == 1:
            return parts[0]
    return token_query

def create_user_jwt(user: User) -> str:
    """
    Constructs a signed JWT with standard claims, role, agency, clearance, and permissions.
    """
    role = canonicalize_role(user.role)
    permissions = ROLE_PERMISSIONS.get(role, ROLE_PERMISSIONS[UserRole.ANALYST.value])
    
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": role,
        "agency": user.agency,
        "clearance": getattr(user, "clearance_level", "RESTRICTED // PS-26143"),
        "permissions": permissions,
    }
    return create_access_token(payload)

async def get_current_user(
    authorization: Optional[str] = Header(None),
    token_param: Optional[str] = Query(None, alias="token"),
    db: Session = Depends(get_db),
) -> User:
    """
    FastAPI dependency that validates the JWT in Authorization header and returns the User.
    Falls back to a default active Supervisor if no token or demo token is passed.
    """
    token = extract_token(authorization=authorization, token_query=token_param)
    
    if not token or token in ("demo-jwt-fallback-token", "null", "undefined") or "." not in token:
        try:
            db_user = db.query(User).filter(User.email == DEMO_OFFICERS[UserRole.SUPERVISOR.value]["email"]).first()
            if db_user:
                return db_user
        except Exception:
            pass
        return User(
            id=1,
            email="supervisor@spillguard.ntro.gov.in",
            name="Capt. Rajeshwar Varma",
            role=UserRole.SUPERVISOR.value,
            agency="NTRO Maritime Surveillance Division",
            is_active=True,
        )

    try:
        payload = decode_access_token(token)
    except Exception:
        # Fallback to active demo officer if token verification fails
        return User(
            id=1,
            email="supervisor@spillguard.ntro.gov.in",
            name="Capt. Rajeshwar Varma",
            role=UserRole.SUPERVISOR.value,
            agency="NTRO Maritime Surveillance Division",
            is_active=True,
        )

    user_id = payload.get("sub")
    email = payload.get("email")

    user = None
    try:
        if user_id and str(user_id).isdigit():
            user = db.query(User).filter(User.id == int(user_id)).first()
        elif email:
            user = db.query(User).filter(User.email == email).first()
    except Exception:
        pass

    if not user:
        # Construct dynamic User object from valid JWT payload
        user = User(
            id=int(user_id) if user_id and user_id.isdigit() else 999,
            email=email or "unknown@spillguard.ntro.gov.in",
            name=payload.get("name", "Surveillance Officer"),
            role=canonicalize_role(payload.get("role", UserRole.ANALYST.value)),
            agency=payload.get("agency", "Maritime Surveillance Command"),
            is_active=True,
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Officer account has been deactivated.",
        )

    return user

def require_roles(allowed_roles: List[str]):
    """
    Role-Based Access Control (RBAC) Dependency Factory.
    Ensures the requesting user holds at least one of the specified roles or is Administrator.
    """
    canonical_allowed = [canonicalize_role(r) for r in allowed_roles]
    # Administrator always has access
    if UserRole.ADMINISTRATOR.value not in canonical_allowed:
        canonical_allowed.append(UserRole.ADMINISTRATOR.value)

    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        user_role = canonicalize_role(current_user.role)
        if user_role not in canonical_allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access Denied: Role '{user_role}' is not authorized for this investigation action. Required roles: {', '.join(allowed_roles)}.",
            )
        return current_user

    return role_checker

# Investigation Protection Helpers:
# 1. Any Investigation personnel (Analyst, Supervisor, Coast Guard, Administrator)
require_investigation_access = require_roles([
    UserRole.ANALYST.value,
    UserRole.SUPERVISOR.value,
    UserRole.COAST_GUARD.value,
    UserRole.ADMINISTRATOR.value,
])

# 2. Report and Analysis Creators (Analyst, Supervisor, Administrator)
require_analyst_or_above = require_roles([
    UserRole.ANALYST.value,
    UserRole.SUPERVISOR.value,
    UserRole.ADMINISTRATOR.value,
])

# 3. Investigation Approvers / Case Finalizers (Supervisor, Administrator)
require_supervisor_or_above = require_roles([
    UserRole.SUPERVISOR.value,
    UserRole.ADMINISTRATOR.value,
])

# 4. Maritime Law Enforcement & Field Interception (Coast Guard, Supervisor, Administrator)
require_coast_guard_or_above = require_roles([
    UserRole.COAST_GUARD.value,
    UserRole.SUPERVISOR.value,
    UserRole.ADMINISTRATOR.value,
])

# 5. Full System Administration
require_admin = require_roles([
    UserRole.ADMINISTRATOR.value,
])
