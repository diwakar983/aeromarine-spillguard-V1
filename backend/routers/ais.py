import random
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Query, Depends
from backend.models.schemas import AisCorrelateRequest
from backend.services.live_ais_engine import live_ais_engine, LiveAisEngine
from backend.core.auth import require_investigation_access
from backend.db.models import User

router = APIRouter(prefix="/api/ais", tags=["AIS"])

@router.get("/live")
def get_live_ais_feed(
    lat: Optional[float] = Query(None),
    lon: Optional[float] = Query(None),
    radius: Optional[float] = Query(None),
    region: Optional[str] = Query("all"),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Real-time AIS vessel telemetry and kinematic streaming.
    """
    vessels = live_ais_engine.get_live_fleet(lat=lat, lon=lon, radius_km=radius, region=region)
    recent_packets = live_ais_engine.get_recent_nmea_packets(12)

    return {
        "success": True,
        "status": "STREAMING",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "totalVessels": len(vessels),
        "region": region,
        "packetsPerSec": round(random.uniform(8.0, 12.0), 1),
        "vessels": vessels,
        "recentPackets": recent_packets,
        "authorizedOfficer": current_user.name,
    }

@router.get("/live/nmea")
def get_live_nmea_sentences(
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Raw NMEA 0183 AIVDM stream.
    """
    packets = live_ais_engine.get_recent_nmea_packets(20)
    return {
        "success": True,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "packets": packets,
    }

@router.post("/live/correlate")
def correlate_live_ais(
    payload: AisCorrelateRequest,
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Spatio-temporal live AIS correlate against spill hindcast.
    """
    spill_lat = payload.spillLat or 19.12
    spill_lon = payload.spillLon or 71.35
    origin_lat = payload.originLat
    origin_lon = payload.originLon

    vessels = live_ais_engine.get_live_fleet()
    scored = []

    for v in vessels:
        v_lat = v["lat"]
        v_lon = v["lon"]
        dist_to_spill = LiveAisEngine.haversine(spill_lat, spill_lon, v_lat, v_lon)
        dist_to_origin = LiveAisEngine.haversine(origin_lat, origin_lon, v_lat, v_lon) if (origin_lat and origin_lon) else dist_to_spill

        cpa_km = round(dist_to_spill * 0.85, 2)
        sog = v.get("sog", 10.0)
        tcpa_min = round((dist_to_spill / (sog * 1.852)) * 60) if sog > 0 else 999

        risk_score = 15
        if dist_to_origin < 10:
            risk_score += 40
        elif dist_to_origin < 25:
            risk_score += 20

        v_type = v.get("vesselType", "")
        if "Tanker" in v_type:
            risk_score += 25
        elif "Chemical" in v_type:
            risk_score += 20

        if v.get("isAnomaly"):
            risk_score += 20

        scored.append({
            **v,
            "distanceToSpillKm": round(dist_to_spill, 2),
            "cpaKm": cpa_km,
            "tcpaMin": tcpa_min,
            "riskScore": min(99, risk_score),
        })

    scored.sort(key=lambda x: x.get("riskScore", 0), reverse=True)

    return {
        "success": True,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "vessels": scored,
        "investigatingOfficer": current_user.name,
    }
