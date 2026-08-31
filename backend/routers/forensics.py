from fastapi import APIRouter, Depends
from backend.models.schemas import ForensicAnalysisRequest
from backend.services.forensic_service import generate_forensic_dossier
from backend.core.auth import require_investigation_access
from backend.db.models import User

# Router definition expected by backend.main
router = APIRouter(prefix="/api/forensics", tags=["Forensics"])

@router.post("/analyze")
async def analyze_incident_forensics(
    payload: ForensicAnalysisRequest,
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Generates AI MARPOL legal forensic investigation dossier.
    Requires at least Analyst, Supervisor, Coast Guard, or Administrator clearance.
    """
    data = payload.model_dump(exclude_none=True)
    report = await generate_forensic_dossier(data)
    
    # Attach audit trail of the generating officer
    if isinstance(report, dict):
        report["investigatingOfficer"] = {
            "name": current_user.name,
            "role": current_user.role,
            "agency": current_user.agency,
            "email": current_user.email,
        }
    return report