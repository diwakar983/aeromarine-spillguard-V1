from datetime import datetime
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, ConfigDict

class OilSpillBase(BaseModel):
    spill_identifier: str
    name: str
    source_type: str = "satellite_sar"
    sensor_type: str = "Sentinel-1 C-SAR IW"
    status: str = "detected"
    confidence_score: float = 95.0
    center_lat: float
    center_lon: float
    area_km2: float = 0.0
    length_km: float = 0.0
    estimated_volume_bbl: float = 0.0
    damping_ratio_db: float = 7.0
    bonn_code: str = "Bonn-4"
    orientation_deg: float = 0.0
    weathering_state: str = "Emulsified"
    hindcast_origin_lat: Optional[float] = None
    hindcast_origin_lon: Optional[float] = None
    hindcast_release_time: Optional[str] = None
    hindcast_hours_ago: float = 0.0
    hindcast_confidence_radius_km: float = 2.0
    metocean_snapshot: Optional[Dict[str, Any]] = None
    boundary_coords: Optional[List[List[float]]] = None

class OilSpillCreate(OilSpillBase):
    detection_timestamp: Optional[datetime] = None

class OilSpillUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[str] = None
    confidence_score: Optional[float] = None
    center_lat: Optional[float] = None
    center_lon: Optional[float] = None
    area_km2: Optional[float] = None
    length_km: Optional[float] = None
    estimated_volume_bbl: Optional[float] = None
    damping_ratio_db: Optional[float] = None
    bonn_code: Optional[str] = None
    orientation_deg: Optional[float] = None
    weathering_state: Optional[str] = None
    hindcast_origin_lat: Optional[float] = None
    hindcast_origin_lon: Optional[float] = None
    hindcast_release_time: Optional[str] = None
    hindcast_hours_ago: Optional[float] = None
    hindcast_confidence_radius_km: Optional[float] = None
    metocean_snapshot: Optional[Dict[str, Any]] = None
    boundary_coords: Optional[List[List[float]]] = None

class OilSpillResponse(OilSpillBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    detection_timestamp: datetime
    created_at: datetime
    updated_at: datetime
