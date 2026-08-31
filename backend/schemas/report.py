from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict
from backend.schemas.vessel import VesselResponse
from backend.schemas.oil_spill import OilSpillResponse
from backend.schemas.user import UserResponse

class ReportBase(BaseModel):
    report_number: str
    title: str
    spill_id: int
    culprit_vessel_id: Optional[int] = None
    author_user_id: Optional[int] = None
    executive_summary: str
    attribution_score: float = 90.0
    confidence_level: str = "HIGH CONFIDENCE (PROSECUTION GRADE)"
    primary_violation_evidence: Optional[List[str]] = None
    metocean_hindcast_synthesis: Optional[str] = None
    actionable_recommendations: Optional[List[str]] = None
    technical_notes: Optional[str] = None
    status: str = "SUBMITTED" # DRAFT, SUBMITTED, APPROVED, ARCHIVED, PROSECUTION_READY

class ReportCreate(ReportBase):
    pass

class ReportUpdate(BaseModel):
    title: Optional[str] = None
    culprit_vessel_id: Optional[int] = None
    author_user_id: Optional[int] = None
    executive_summary: Optional[str] = None
    attribution_score: Optional[float] = None
    confidence_level: Optional[str] = None
    primary_violation_evidence: Optional[List[str]] = None
    metocean_hindcast_synthesis: Optional[str] = None
    actionable_recommendations: Optional[List[str]] = None
    technical_notes: Optional[str] = None
    status: Optional[str] = None

class ReportResponse(ReportBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime
    oil_spill: Optional[OilSpillResponse] = None
    culprit_vessel: Optional[VesselResponse] = None
    author: Optional[UserResponse] = None
