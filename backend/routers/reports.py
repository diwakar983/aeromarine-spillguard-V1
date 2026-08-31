import re
import logging
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse, JSONResponse
from sqlalchemy.orm import Session
from backend.db.session import get_db
from backend.schemas.report import (
    ReportCreate,
    ReportUpdate,
    ReportResponse,
)
from backend.crud import crud_report
from backend.core.auth import (
    get_current_user,
    require_investigation_access,
    require_analyst_or_above,
    require_supervisor_or_above,
    require_admin,
)
from backend.db.models import User
from backend.services.pdf_generator import generate_dossier_pdf

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/reports", tags=["Reports"])

@router.post("/export")
async def export_report_pdf(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Protected Maritime Investigation API:
    Generates a production-grade PDF Forensic Dossier using ReportLab and streams
    it back as a downloadable attachment.
    Filename: Case_<CASE_ID>_<YYYYMMDD_HHMMSS>.pdf
    """
    try:
        # Step 1: Export request received
        logger.info("[PDF Export] Step 1/5: Export request received. Payload keys: %s", list(payload.keys()) if isinstance(payload, dict) else type(payload))

        # Step 2: Data loaded
        case_id = (
            payload.get("caseId")
            or payload.get("id")
            or payload.get("dossierMetadata", {}).get("caseId")
            or payload.get("incidentSummary", {}).get("id")
            or "INCIDENT-001"
        )
        clean_case_id = re.sub(r"[^a-zA-Z0-9_\-]", "_", str(case_id)).strip("_") or "INCIDENT"
        incident_name = payload.get("name") or payload.get("incidentName") or "Maritime Oil Spill Incident"
        
        # UTC timestamp formatted as YYYYMMDD_HHMMSS
        now_str = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        filename = f"Case_{clean_case_id}_{now_str}.pdf"

        # Ensure officer information is present
        if not payload.get("officerName") and not payload.get("investigatingOfficer"):
            payload["officerName"] = getattr(current_user, "name", "Cmdr. R. K. Sharma")
            payload["officerRole"] = getattr(current_user, "role", "Senior Maritime Forensic Investigator")
            payload["officerAgency"] = getattr(current_user, "agency", "NTRO Centre for Maritime Domain Awareness")

        officer_name = payload.get("officerName")
        logger.info("[PDF Export] Step 2/5: Data loaded for Case ID: '%s', Incident: '%s', Officer: '%s'", clean_case_id, incident_name, officer_name)

        # Step 3: Logo / image loaded (handled within generate_dossier_pdf with logging)
        logger.info("[PDF Export] Step 3/5: Logo and satellite imagery verification initiated.")

        # Step 4: PDF generated
        pdf_buffer = generate_dossier_pdf(payload)
        buffer_size = len(pdf_buffer.getvalue())
        logger.info("[PDF Export] Step 4/5: PDF generated successfully with %d bytes.", buffer_size)

        # Step 5: Response sent
        headers = {
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Content-Type": "application/pdf",
            "Content-Length": str(buffer_size),
            "Access-Control-Expose-Headers": "Content-Disposition, Content-Length",
        }
        logger.info("[PDF Export] Step 5/5: StreamingResponse dispatched for '%s'.", filename)

        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers=headers,
        )
    except Exception as e:
        logger.error("[PDF Export] Error generating PDF report: %s", str(e), exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "status": "error",
                "error": "PDF_EXPORT_ERROR",
                "message": f"Failed to generate forensic PDF dossier: {str(e)}",
                "detail": str(e),
            },
        )



@router.get("/", response_model=List[ReportResponse])
def read_reports(
    skip: int = 0,
    limit: int = 100,
    spill_id: Optional[int] = None,
    culprit_vessel_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Retrieve archived and active Forensic Attribution Dossiers.
    Accessible to Analyst, Supervisor, Coast Guard, Administrator.
    """
    return crud_report.get_reports(
        db,
        skip=skip,
        limit=limit,
        spill_id=spill_id,
        culprit_vessel_id=culprit_vessel_id,
        status=status_filter,
    )

@router.post("/", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
def create_report(
    report_in: ReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_analyst_or_above),
):
    """
    Protected Investigation API: Store an official maritime forensic investigation dossier.
    Requires Analyst, Supervisor, or Administrator.
    """
    existing = crud_report.get_report_by_number(db, report_number=report_in.report_number)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Report with number '{report_in.report_number}' already exists.",
        )
    return crud_report.create_report(db, report_in=report_in)

@router.get("/{report_id}", response_model=ReportResponse)
def read_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Retrieve comprehensive forensic evidence and MARPOL legal basis.
    """
    db_report = crud_report.get_report(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
    return db_report

@router.put("/{report_id}", response_model=ReportResponse)
def update_report(
    report_id: int,
    report_in: ReportUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_supervisor_or_above),
):
    """
    Protected Investigation API: Authorize, approve, or update finalized dossier evidence findings.
    Requires Supervisor or Administrator clearance.
    """
    db_report = crud_report.get_report(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
    return crud_report.update_report(db, db_report=db_report, report_in=report_in)

@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """
    Protected Admin API: Purge a forensic report dossier.
    Requires Administrator clearance.
    """
    db_report = crud_report.get_report(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
    crud_report.delete_report(db, db_report=db_report)
    return None
