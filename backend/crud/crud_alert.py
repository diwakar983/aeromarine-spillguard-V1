from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.orm import Session
from backend.db.models import Alert
from backend.schemas.alert import AlertCreate, AlertUpdate, AlertStatusUpdate

def get_alert(db: Session, alert_id: int) -> Optional[Alert]:
    return db.query(Alert).filter(Alert.id == alert_id).first()

def get_alert_by_code(db: Session, code: str) -> Optional[Alert]:
    return db.query(Alert).filter(Alert.alert_code == code).first()

def get_alerts(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    spill_id: Optional[int] = None,
) -> List[Alert]:
    query = db.query(Alert)
    if severity:
        query = query.filter(Alert.severity == severity.upper())
    if status:
        query = query.filter(Alert.status == status.upper())
    if spill_id:
        query = query.filter(Alert.spill_id == spill_id)
    return query.order_by(Alert.created_at.desc()).offset(skip).limit(limit).all()

def create_alert(db: Session, alert_in: AlertCreate) -> Alert:
    data = alert_in.model_dump()
    db_alert = Alert(**data)
    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert

def update_alert(db: Session, db_alert: Alert, alert_in: AlertUpdate) -> Alert:
    update_data = alert_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_alert, field, value)
    db.commit()
    db.refresh(db_alert)
    return db_alert

def update_alert_status(db: Session, db_alert: Alert, status_in: AlertStatusUpdate) -> Alert:
    db_alert.status = status_in.status.upper()
    if status_in.action_notes:
        db_alert.action_notes = (db_alert.action_notes or "") + f"\n[{datetime.now(timezone.utc).isoformat()}] {status_in.action_notes}"
    if db_alert.status == "ACKNOWLEDGED" and not db_alert.acknowledged_at:
        db_alert.acknowledged_at = datetime.now(timezone.utc)
    elif db_alert.status == "RESOLVED" and not db_alert.resolved_at:
        db_alert.resolved_at = datetime.now(timezone.utc)
    
    db.commit()
    db.refresh(db_alert)
    return db_alert

def delete_alert(db: Session, db_alert: Alert) -> bool:
    db.delete(db_alert)
    db.commit()
    return True
