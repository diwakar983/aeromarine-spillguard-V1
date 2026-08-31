from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.db.session import get_db
from backend.schemas.oil_spill import (
    OilSpillCreate,
    OilSpillUpdate,
    OilSpillResponse,
)
from backend.crud import crud_oil_spill
from backend.db.models import OilSpill, User
from backend.core.auth import (
    require_investigation_access,
    require_analyst_or_above,
    require_supervisor_or_above,
    require_admin,
)

router = APIRouter(prefix="/api/oil-spills", tags=["Oil Spills"])

@router.get("/", response_model=List[OilSpillResponse])
def read_oil_spills(
    skip: int = 0,
    limit: int = 100,
    status_filter: Optional[str] = None,
    source_type: Optional[str] = None,
    detected_after: Optional[datetime] = Query(None, description="Filter spills detected after ISO timestamp (uses idx_oil_spills_detected_at index)"),
    detected_before: Optional[datetime] = Query(None, description="Filter spills detected before ISO timestamp (uses idx_oil_spills_detected_at index)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Retrieve verified and active oil spill incident polygons.
    
    Query Optimization:
    -------------------
    - Indexed on `detection_timestamp` (`idx_oil_spills_detected_at`) for fast chronological scans.
    - Composite indexed on `(status, detection_timestamp)` for index-only filtering on active alerts.
    """
    return crud_oil_spill.get_oil_spills(
        db,
        skip=skip,
        limit=limit,
        status=status_filter,
        source_type=source_type,
        detected_after=detected_after,
        detected_before=detected_before,
    )

@router.get("/spatial/bounding-box", response_model=List[OilSpillResponse])
def get_spills_in_envelope(
    min_lat: float = Query(..., description="South bounding box latitude"),
    min_lon: float = Query(..., description="West bounding box longitude"),
    max_lat: float = Query(..., description="North bounding box latitude"),
    max_lon: float = Query(..., description="East bounding box longitude"),
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Fast spatial envelope intersection using PostGIS GiST polygon & centroid indexes.
    """
    return crud_oil_spill.find_spills_in_bounding_box(
        db,
        min_lat=min_lat,
        min_lon=min_lon,
        max_lat=max_lat,
        max_lon=max_lon,
        limit=limit,
    )

@router.post("/", response_model=OilSpillResponse, status_code=status.HTTP_201_CREATED)
def create_oil_spill(
    spill_in: OilSpillCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_analyst_or_above),
):
    """
    Protected Investigation API: Ingest newly detected SAR oil spill polygon.
    Requires Analyst, Supervisor, or Administrator.
    """
    existing = crud_oil_spill.get_oil_spill_by_identifier(db, identifier=spill_in.spill_identifier)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Oil spill identifier '{spill_in.spill_identifier}' already exists.",
        )
    return crud_oil_spill.create_oil_spill(db, spill_in=spill_in)

@router.get("/statistics")
def get_spill_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Summary metrics of detected spills, total estimated volume, and active zones.
    """
    total_spills = db.query(OilSpill).count()
    verified_spills = db.query(OilSpill).filter(OilSpill.status == "verified").count()
    total_area_km2 = db.query(func.sum(OilSpill.area_km2)).scalar() or 0.0
    total_volume_bbl = db.query(func.sum(OilSpill.estimated_volume_bbl)).scalar() or 0.0

    return {
        "totalDetectedSpills": total_spills,
        "verifiedSpills": verified_spills,
        "totalAreaKm2": round(float(total_area_km2), 2),
        "totalEstimatedVolumeBbl": round(float(total_volume_bbl), 1),
    }

@router.get("/{spill_id}", response_model=OilSpillResponse)
def read_oil_spill(
    spill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Retrieve detailed geometric, SAR backscatter, and hindcast origin parameters.
    """
    db_spill = crud_oil_spill.get_oil_spill(db, spill_id=spill_id)
    if not db_spill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Oil spill record not found.")
    return db_spill

@router.put("/{spill_id}", response_model=OilSpillResponse)
def update_oil_spill(
    spill_id: int,
    spill_in: OilSpillUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_supervisor_or_above),
):
    """
    Protected Investigation API: Update slick contour polygons, weathering states, or status.
    Requires Supervisor or Administrator.
    """
    db_spill = crud_oil_spill.get_oil_spill(db, spill_id=spill_id)
    if not db_spill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Oil spill record not found.")
    return crud_oil_spill.update_oil_spill(db, db_spill=db_spill, spill_in=spill_in)

@router.delete("/{spill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_oil_spill(
    spill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """
    Protected Admin API: Purge an oil spill record from database. Requires Administrator clearance.
    """
    db_spill = crud_oil_spill.get_oil_spill(db, spill_id=spill_id)
    if not db_spill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Oil spill record not found.")
    crud_oil_spill.delete_oil_spill(db, db_spill=db_spill)
    return None
