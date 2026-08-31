from typing import List, Optional
from pydantic import BaseModel
from backend.schemas.vessel import VesselResponse

class SpatialIntersectionRequest(BaseModel):
    spill_id: int
    hindcast_buffer_km: float = 15.0
    time_window_hours: float = 12.0

class SpatialIntersectionVessel(BaseModel):
    vessel: VesselResponse
    closest_distance_km: float
    trajectory_intersection: bool
    heading_slick_alignment_deg: float
    dark_ais_gap: bool
    calculated_attribution_score: float

class SpatialIntersectionResponse(BaseModel):
    spill_id: int
    spill_name: str
    hindcast_origin: dict
    total_candidates_analyzed: int
    ranked_suspects: List[SpatialIntersectionVessel]
