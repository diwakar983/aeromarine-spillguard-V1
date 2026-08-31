from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from backend.db.session import get_db
from backend.schemas.vessel import (
    VesselCreate,
    VesselUpdate,
    VesselResponse,
    NearbyVesselQuery,
    NearbyVesselResponseItem,
)
from backend.crud import crud_vessel
from backend.core.auth import (
    require_investigation_access,
    require_coast_guard_or_above,
    require_admin,
)
from backend.db.models import User

router = APIRouter(prefix="/api/vessels", tags=["Vessels"])

@router.get("/", response_model=List[VesselResponse])
def read_vessels(
    skip: int = 0,
    limit: int = 100,
    vessel_type: Optional[str] = None,
    imo: Optional[str] = Query(None, description="Filter by unique 7-digit IMO number (uses idx_vessels_imo B-Tree index)"),
    anomaly_only: bool = False,
    min_risk: Optional[float] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Retrieve vessels currently logged in surveillance database.
    Query Optimization: Supports fast B-Tree index lookups on IMO (`idx_vessels_imo`) and risk score (`idx_vessels_risk_score`).
    """
    return crud_vessel.get_vessels(
        db,
        skip=skip,
        limit=limit,
        vessel_type=vessel_type,
        imo=imo,
        anomaly_only=anomaly_only,
        min_risk=min_risk,
    )

@router.get("/imo/{imo_number}", response_model=VesselResponse)
def read_vessel_by_imo(
    imo_number: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Constant-time O(log N) vessel lookup by IMO number utilizing idx_vessels_imo.
    """
    db_vessel = crud_vessel.get_vessel_by_imo(db, imo=imo_number)
    if not db_vessel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vessel with IMO '{imo_number}' not found in registry.",
        )
    return db_vessel

@router.post("/", response_model=VesselResponse, status_code=status.HTTP_201_CREATED)
def create_vessel(
    vessel_in: VesselCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_coast_guard_or_above),
):
    """
    Protected Investigation API: Register new vessel in enforcement database.
    Requires Coast Guard, Supervisor, or Administrator.
    """
    existing = crud_vessel.get_vessel_by_mmsi(db, mmsi=vessel_in.mmsi)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Vessel with MMSI '{vessel_in.mmsi}' already exists.",
        )
    return crud_vessel.create_vessel(db, vessel_in=vessel_in)

@router.post("/spatial/nearby", response_model=List[NearbyVesselResponseItem])
def find_nearby_vessels(
    query_in: NearbyVesselQuery,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: PostGIS spatial distance query for vessels near coordinate.
    """
    matches = crud_vessel.find_nearby_vessels(
        db,
        lat=query_in.lat,
        lon=query_in.lon,
        radius_km=query_in.radius_km,
        vessel_type=query_in.vessel_type,
        min_risk_score=query_in.min_risk_score,
        limit=query_in.limit,
    )
    response = []
    for vessel, distance_km in matches:
        item = NearbyVesselResponseItem(
            **{k: getattr(vessel, k) for k in vessel.__dict__ if not k.startswith("_") and k != "location"},
            distance_km=distance_km,
        )
        response.append(item)
    return response

@router.get("/{vessel_id}", response_model=VesselResponse)
def read_vessel(
    vessel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Retrieve vessel profile and kinematics by ID.
    """
    db_vessel = crud_vessel.get_vessel(db, vessel_id=vessel_id)
    if not db_vessel:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vessel not found.")
    return db_vessel

@router.put("/{vessel_id}", response_model=VesselResponse)
def update_vessel(
    vessel_id: int,
    vessel_in: VesselUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_coast_guard_or_above),
):
    """
    Protected Investigation API: Update dynamic kinematics, dark AIS gap risk, or enforcement flags.
    Requires Coast Guard, Supervisor, or Administrator.
    """
    db_vessel = crud_vessel.get_vessel(db, vessel_id=vessel_id)
    if not db_vessel:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vessel not found.")
    return crud_vessel.update_vessel(db, db_vessel=db_vessel, vessel_in=vessel_in)

@router.delete("/{vessel_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vessel(
    vessel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """
    Protected Admin API: Decommission vessel record. Requires Administrator clearance.
    """
    db_vessel = crud_vessel.get_vessel(db, vessel_id=vessel_id)
    if not db_vessel:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vessel not found.")
    crud_vessel.delete_vessel(db, db_vessel=db_vessel)
    return None
