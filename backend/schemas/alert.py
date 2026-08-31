from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict
from backend.schemas.vessel import VesselResponse
from backend.schemas.oil_spill import OilSpillResponse

class AlertBase(BaseModel):
    alert_code: str
    title: str
    severity: str = "HIGH" # CRITICAL, HIGH, MEDIUM, LOW
    status: str = "ACTIVE" # ACTIVE, INVESTIGATING, ESCALATED, ACKNOWLEDGED, RESOLVED
    spill_id: int
    vessel_id: Optional[int] = None
    created_by_user_id: Optional[int] = None
    lat: float
    lon: float
    description: str
    violation_clause: str = "MARPOL 73/78 Annex I"
    assigned_agency: str = "Indian Coast Guard (ICG)"
    action_notes: Optional[str] = None

class AlertCreate(AlertBase):
    pass

class AlertUpdate(BaseModel):
    title: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = None
    description: Optional[str] = None
    violation_clause: Optional[str] = None
    assigned_agency: Optional[str] = None
    action_notes: Optional[str] = None

class AlertStatusUpdate(BaseModel):
    status: str
    action_notes: Optional[str] = None

class AlertResponse(AlertBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    acknowledged_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    oil_spill: Optional[OilSpillResponse] = None
    vessel: Optional[VesselResponse] = None
