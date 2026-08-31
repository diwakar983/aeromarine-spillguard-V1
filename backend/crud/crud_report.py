from typing import List, Optional
from sqlalchemy.orm import Session
from backend.db.models import Report
from backend.schemas.report import ReportCreate, ReportUpdate

def get_report(db: Session, report_id: int) -> Optional[Report]:
    return db.query(Report).filter(Report.id == report_id).first()

def get_report_by_number(db: Session, report_number: str) -> Optional[Report]:
    return db.query(Report).filter(Report.report_number == report_number).first()

def get_reports(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    spill_id: Optional[int] = None,
    culprit_vessel_id: Optional[int] = None,
    status: Optional[str] = None,
) -> List[Report]:
    query = db.query(Report)
    if spill_id:
        query = query.filter(Report.spill_id == spill_id)
    if culprit_vessel_id:
        query = query.filter(Report.culprit_vessel_id == culprit_vessel_id)
    if status:
        query = query.filter(Report.status == status.upper())
    return query.order_by(Report.created_at.desc()).offset(skip).limit(limit).all()

def create_report(db: Session, report_in: ReportCreate) -> Report:
    data = report_in.model_dump()
    db_report = Report(**data)
    db.add(db_report)
    db.commit()
    db.refresh(db_report)
    return db_report

def update_report(db: Session, db_report: Report, report_in: ReportUpdate) -> Report:
    update_data = report_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_report, field, value)
    db.commit()
    db.refresh(db_report)
    return db_report

def delete_report(db: Session, db_report: Report) -> bool:
    db.delete(db_report)
    db.commit()
    return True
