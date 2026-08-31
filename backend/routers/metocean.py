from typing import Optional
from fastapi import APIRouter, Query, Depends
from backend.services.live_metocean_engine import get_live_metocean
from backend.core.auth import require_investigation_access
from backend.db.models import User

router = APIRouter(prefix="/api/metocean", tags=["Metocean"])

@router.get("/live")
async def get_metocean_live(
    lat: Optional[float] = Query(19.12),
    lon: Optional[float] = Query(71.35),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Hydrodynamic drift vector calculations & real-time ECMWF/INCOIS metocean feed.
    """
    data = await get_live_metocean(lat=lat, lon=lon)
    return {
        "success": True,
        "data": data,
        "authorizedOfficer": current_user.name,
    }
