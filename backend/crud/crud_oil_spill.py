from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.db.models import OilSpill
from backend.db.session import IS_POSTGRES
from backend.schemas.oil_spill import OilSpillCreate, OilSpillUpdate

def get_oil_spill(db: Session, spill_id: int) -> Optional[OilSpill]:
    """
    Lookup oil spill by primary key ID.
    Query Plan: Direct index scan on oil_spills_pkey (O(1)).
    """
    return db.query(OilSpill).filter(OilSpill.id == spill_id).first()

def get_oil_spill_by_identifier(db: Session, identifier: str) -> Optional[OilSpill]:
    """
    Lookup oil spill by incident identifier (e.g., 'INC-2026-08-AS01').
    Query Plan: Unique B-Tree Index Scan on idx_oil_spills_spill_identifier (O(log N)).
    """
    return db.query(OilSpill).filter(OilSpill.spill_identifier == identifier).first()

def get_oil_spills(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    status: Optional[str] = None,
    source_type: Optional[str] = None,
    detected_after: Optional[datetime] = None,
    detected_before: Optional[datetime] = None,
) -> List[OilSpill]:
    """
    Retrieves oil spills with multi-column indexed filtering.
    
    PostgreSQL Query Optimization Architecture:
    -------------------------------------------
    - Uses `idx_oil_spills_detected_at` B-Tree index for temporal range scans
      (`detected_after`, `detected_before`) and reverse-chronological ordering.
    - If `status` is provided with time bounds, the query engine leverages the
      composite index `idx_oil_spills_status_detected_at` (status, detection_timestamp)
      for an index-only scan without bitmap index combining overhead.
    """
    query = db.query(OilSpill)
    if status:
        query = query.filter(OilSpill.status == status)
    if source_type:
        query = query.filter(OilSpill.source_type == source_type)
    if detected_after:
        query = query.filter(OilSpill.detection_timestamp >= detected_after)
    if detected_before:
        query = query.filter(OilSpill.detection_timestamp <= detected_before)
        
    return query.order_by(OilSpill.detection_timestamp.desc()).offset(skip).limit(limit).all()

def find_spills_in_bounding_box(
    db: Session,
    min_lat: float,
    min_lon: float,
    max_lat: float,
    max_lon: float,
    limit: int = 50,
) -> List[OilSpill]:
    """
    Finds oil spill polygons intersecting a geographic bounding box.
    
    PostGIS Query Optimization:
    ---------------------------
    Leverages `idx_oil_spills_boundary_geom_gist` and `idx_oil_spills_center_geom_gist`
    with the PostGIS bounding-box overlap operator (&&) and ST_MakeEnvelope.
    """
    if IS_POSTGRES:
        try:
            sql = text("""
                SELECT id FROM oil_spills
                WHERE (
                    boundary_geom && ST_MakeEnvelope(:min_lon, :min_lat, :max_lon, :max_lat, 4326)
                    OR center_geom && ST_MakeEnvelope(:min_lon, :min_lat, :max_lon, :max_lat, 4326)
                )
                ORDER BY detection_timestamp DESC
                LIMIT :limit
            """)
            rows = db.execute(sql, {
                "min_lon": min_lon,
                "min_lat": min_lat,
                "max_lon": max_lon,
                "max_lat": max_lat,
                "limit": limit,
            }).fetchall()
            
            spill_ids = [r[0] for r in rows]
            if spill_ids:
                return db.query(OilSpill).filter(OilSpill.id.in_(spill_ids)).all()
        except Exception:
            pass

    # Fallback coordinate box filtering
    return (
        db.query(OilSpill)
        .filter(
            OilSpill.center_lat >= min_lat,
            OilSpill.center_lat <= max_lat,
            OilSpill.center_lon >= min_lon,
            OilSpill.center_lon <= max_lon,
        )
        .order_by(OilSpill.detection_timestamp.desc())
        .limit(limit)
        .all()
    )

def create_oil_spill(db: Session, spill_in: OilSpillCreate) -> OilSpill:
    data = spill_in.model_dump()
    db_spill = OilSpill(**data)
    
    if IS_POSTGRES:
        try:
            from geoalchemy2.shape import from_shape
            from shapely.geometry import Point, Polygon
            db_spill.center_geom = from_shape(Point(data["center_lon"], data["center_lat"]), srid=4326)
            
            if data.get("hindcast_origin_lat") and data.get("hindcast_origin_lon"):
                db_spill.hindcast_origin_geom = from_shape(
                    Point(data["hindcast_origin_lon"], data["hindcast_origin_lat"]), srid=4326
                )
            
            if data.get("boundary_coords") and len(data["boundary_coords"]) >= 3:
                # GeoJSON/Shapely polygon requires (lon, lat) tuples
                poly_pts = [(pt[1], pt[0]) for pt in data["boundary_coords"]]
                if poly_pts[0] != poly_pts[-1]:
                    poly_pts.append(poly_pts[0])
                db_spill.boundary_geom = from_shape(Polygon(poly_pts), srid=4326)
        except Exception:
            pass

    db.add(db_spill)
    db.commit()
    db.refresh(db_spill)
    return db_spill

def update_oil_spill(db: Session, db_spill: OilSpill, spill_in: OilSpillUpdate) -> OilSpill:
    update_data = spill_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_spill, field, value)
    
    if IS_POSTGRES:
        try:
            from geoalchemy2.shape import from_shape
            from shapely.geometry import Point, Polygon
            if "center_lat" in update_data or "center_lon" in update_data:
                db_spill.center_geom = from_shape(
                    Point(db_spill.center_lon, db_spill.center_lat), srid=4326
                )
            if "hindcast_origin_lat" in update_data or "hindcast_origin_lon" in update_data:
                if db_spill.hindcast_origin_lat and db_spill.hindcast_origin_lon:
                    db_spill.hindcast_origin_geom = from_shape(
                        Point(db_spill.hindcast_origin_lon, db_spill.hindcast_origin_lat), srid=4326
                    )
            if "boundary_coords" in update_data and db_spill.boundary_coords:
                poly_pts = [(pt[1], pt[0]) for pt in db_spill.boundary_coords]
                if poly_pts and poly_pts[0] != poly_pts[-1]:
                    poly_pts.append(poly_pts[0])
                db_spill.boundary_geom = from_shape(Polygon(poly_pts), srid=4326)
        except Exception:
            pass

    db.commit()
    db.refresh(db_spill)
    return db_spill

def delete_oil_spill(db: Session, db_spill: OilSpill) -> bool:
    db.delete(db_spill)
    db.commit()
    return True
