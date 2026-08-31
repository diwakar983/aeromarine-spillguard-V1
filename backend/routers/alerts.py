from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.db.session import get_db
from backend.schemas.alert import (
    AlertCreate,
    AlertUpdate,
    AlertStatusUpdate,
    AlertResponse,
)
from backend.crud import crud_alert
from backend.core.auth import (
    require_investigation_access,
    require_coast_guard_or_above,
    require_admin,
)
from backend.db.models import User

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])

@router.get("/", response_model=List[AlertResponse])
def read_alerts(
    skip: int = 0,
    limit: int = 100,
    severity: Optional[str] = None,
    status_filter: Optional[str] = None,
    spill_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Retrieve pollution alert notifications and escalation records.
    """
    return crud_alert.get_alerts(
        db,
        skip=skip,
        limit=limit,
        severity=severity,
        status=status_filter,
        spill_id=spill_id,
    )

@router.get("/active", response_model=List[AlertResponse])
def read_active_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Quick lookup of high-priority and critical active alerts.
    """
    return crud_alert.get_alerts(db, skip=0, limit=20, status="ACTIVE")

@router.post("/", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
def create_alert(
    alert_in: AlertCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Dispatch and record an automated or analyst-generated alert.
    """
    existing = crud_alert.get_alert_by_code(db, code=alert_in.alert_code)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Alert with code '{alert_in.alert_code}' already exists.",
        )
    return crud_alert.create_alert(db, alert_in=alert_in)

@router.get("/{alert_id}", response_model=AlertResponse)
def read_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Retrieve details and chain-of-custody log for a specific alert.
    """
    db_alert = crud_alert.get_alert(db, alert_id=alert_id)
    if not db_alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
    return db_alert

@router.put("/{alert_id}", response_model=AlertResponse)
def update_alert(
    alert_id: int,
    alert_in: AlertUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_coast_guard_or_above),
):
    """
    Protected Investigation API: Update alert metadata, assigned response vessels, or narrative.
    Requires Coast Guard, Supervisor, or Administrator.
    """
    db_alert = crud_alert.get_alert(db, alert_id=alert_id)
    if not db_alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
    return crud_alert.update_alert(db, db_alert=db_alert, alert_in=alert_in)

@router.patch("/{alert_id}/status", response_model=AlertResponse)
def transition_alert_status(
    alert_id: int,
    status_in: AlertStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_coast_guard_or_above),
):
    """
    Protected Investigation API: Acknowledge, dispatch interceptors, or resolve a maritime alert.
    Requires Coast Guard, Supervisor, or Administrator.
    """
    db_alert = crud_alert.get_alert(db, alert_id=alert_id)
    if not db_alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
    return crud_alert.update_alert_status(db, db_alert=db_alert, status_in=status_in)

@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """
    Protected Admin API: Delete an alert record. Requires Administrator clearance.
    """
    db_alert = crud_alert.get_alert(db, alert_id=alert_id)
    if not db_alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
    crud_alert.delete_alert(db, db_alert=db_alert)
    return None
