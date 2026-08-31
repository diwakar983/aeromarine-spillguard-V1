from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict

class VesselBase(BaseModel):
    mmsi: str
    imo: Optional[str] = None
    name: str
    call_sign: Optional[str] = None
    flag: str = "Unknown"
    flag_code: str = "XX"
    vessel_type: str = "Cargo"
    length_m: Optional[float] = None
    width_m: Optional[float] = None
    draught_m: Optional[float] = None
    lat: float
    lon: float
    sog: float = 0.0
    cog: float = 0.0
    heading: float = 0.0
    nav_status: str = "Underway using engine"
    destination: Optional[str] = None
    eta: Optional[str] = None
    is_anomaly: bool = False
    anomaly_reason: Optional[str] = None
    dark_ais_gap: bool = False
    dark_ais_duration_min: int = 0
    risk_score: float = 0.0
    track_history: Optional[List[Any]] = None

class VesselCreate(VesselBase):
    pass

class VesselUpdate(BaseModel):
    name: Optional[str] = None
    call_sign: Optional[str] = None
    flag: Optional[str] = None
    flag_code: Optional[str] = None
    vessel_type: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None
    sog: Optional[float] = None
    cog: Optional[float] = None
    heading: Optional[float] = None
    nav_status: Optional[str] = None
    destination: Optional[str] = None
    eta: Optional[str] = None
    is_anomaly: Optional[bool] = None
    anomaly_reason: Optional[str] = None
    dark_ais_gap: Optional[bool] = None
    dark_ais_duration_min: Optional[int] = None
    risk_score: Optional[float] = None
    track_history: Optional[List[Any]] = None

class VesselResponse(VesselBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    last_ping_at: datetime
    created_at: datetime
    updated_at: datetime

class NearbyVesselQuery(BaseModel):
    lat: float
    lon: float
    radius_km: float = 50.0
    vessel_type: Optional[str] = None
    min_risk_score: Optional[float] = None
    limit: int = 50

class NearbyVesselResponseItem(VesselResponse):
    distance_km: float
