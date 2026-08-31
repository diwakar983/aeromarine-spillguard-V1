import math
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.db.models import Vessel
from backend.db.session import IS_POSTGRES
from backend.schemas.vessel import VesselCreate, VesselUpdate

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    a = math.sin(delta_phi / 2.0)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0)**2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c

def get_vessel(db: Session, vessel_id: int) -> Optional[Vessel]:
    """
    Lookup vessel by primary key ID.
    Query Plan: Direct index scan on vessels_pkey (O(1)).
    """
    return db.query(Vessel).filter(Vessel.id == vessel_id).first()

def get_vessel_by_mmsi(db: Session, mmsi: str) -> Optional[Vessel]:
    """
    Lookup vessel by Maritime Mobile Service Identity (MMSI).
    Query Plan: Unique B-Tree Index Scan on idx_vessels_mmsi (O(log N)).
    """
    return db.query(Vessel).filter(Vessel.mmsi == mmsi).first()

def get_vessel_by_imo(db: Session, imo: str) -> Optional[Vessel]:
    """
    Lookup vessel by International Maritime Organization (IMO) number.
    Query Plan: B-Tree Index Scan on idx_vessels_imo (O(log N)).
    
    Query Optimization Note:
    ------------------------
    The IMO number is a 7-digit identifier assigned under SOLAS regulation XI-1/3.
    Unlike MMSI (which can change when a vessel is re-flagged), IMO numbers are permanent
    hull identifiers. Indexing `imo` ensures instant Lloyd's Register cross-referencing
    and Port State Control history resolution.
    """
    return db.query(Vessel).filter(Vessel.imo == imo).first()

def get_vessels(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    vessel_type: Optional[str] = None,
    imo: Optional[str] = None,
    anomaly_only: bool = False,
    min_risk: Optional[float] = None,
) -> List[Vessel]:
    """
    Retrieves vessel list with multi-parameter indexed filtering.
    - If `imo` is supplied: Uses `idx_vessels_imo` B-Tree index.
    - If `min_risk` is supplied: Uses `idx_vessels_risk_score` B-Tree index.
    - Ordered by `risk_score DESC` for automated high-priority anomaly triage.
    """
    query = db.query(Vessel)
    if imo:
        query = query.filter(Vessel.imo == imo)
    if vessel_type:
        query = query.filter(Vessel.vessel_type.ilike(f"%{vessel_type}%"))
    if anomaly_only:
        query = query.filter(Vessel.is_anomaly == True)
    if min_risk is not None:
        query = query.filter(Vessel.risk_score >= min_risk)
    return query.order_by(Vessel.risk_score.desc()).offset(skip).limit(limit).all()

def find_nearby_vessels(
    db: Session,
    lat: float,
    lon: float,
    radius_km: float = 50.0,
    vessel_type: Optional[str] = None,
    min_risk_score: Optional[float] = None,
    limit: int = 50,
) -> List[Tuple[Vessel, float]]:
    """
    Finds vessels within a specified search radius of coordinates (lat, lon).
    
    PostgreSQL / PostGIS Query Optimization Architecture:
    -----------------------------------------------------
    1. GiST Spatial Index Utilization:
       - Uses `location` geometry column with PostGIS `ST_DWithin` on geography.
       - PostGIS evaluates the GiST R-Tree index bounding-box filter (`&&`) first,
         pruning non-candidate vessel points with O(log N) tree traversal.
       - Only points passing the bounding box are evaluated with true great-circle
         ellipsoidal distance calculations on WGS84 spheroid (epsg:4326).
    2. Zero-Copy Spatial Projection:
       - ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography computes accurate metric
         distances without manual projection distortions in equatorial or high-latitude waters.
    3. Server-Side Distance Ordering & Limit:
       - ORDER BY distance_km LIMIT :limit pushes sorting down into the database engine,
         avoiding memory bloat in the application server tier.
    """
    results = []
    
    if IS_POSTGRES:
        try:
            # PostGIS ST_DWithin query leveraging idx_vessels_location_gist
            sql = text("""
                SELECT id, ST_Distance(
                    COALESCE(location, ST_SetSRID(ST_MakePoint(lon, lat), 4326))::geography,
                    ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography
                ) / 1000.0 AS distance_km
                FROM vessels
                WHERE ST_DWithin(
                    COALESCE(location, ST_SetSRID(ST_MakePoint(lon, lat), 4326))::geography,
                    ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography,
                    :radius_m
                )
                ORDER BY distance_km ASC
                LIMIT :limit
            """)
            rows = db.execute(sql, {
                "lon": lon,
                "lat": lat,
                "radius_m": radius_km * 1000.0,
                "limit": limit,
            }).fetchall()
            
            for row in rows:
                vessel = get_vessel(db, row[0])
                if vessel:
                    if vessel_type and vessel_type.lower() not in vessel.vessel_type.lower():
                        continue
                    if min_risk_score is not None and vessel.risk_score < min_risk_score:
                        continue
                    results.append((vessel, round(row[1], 2)))
            return results
        except Exception:
            pass # Fallback to in-memory geodesic filter below

    # Geodesic haversine fallback for standalone/SQLite environments
    all_vessels = db.query(Vessel).all()
    for v in all_vessels:
        dist = haversine_distance_km(lat, lon, v.lat, v.lon)
        if dist <= radius_km:
            if vessel_type and vessel_type.lower() not in v.vessel_type.lower():
                continue
            if min_risk_score is not None and v.risk_score < min_risk_score:
                continue
            results.append((v, round(dist, 2)))

    results.sort(key=lambda x: x[1])
    return results[:limit]

def create_vessel(db: Session, vessel_in: VesselCreate) -> Vessel:
    data = vessel_in.model_dump()
    db_vessel = Vessel(**data)
    
    # Generate PostGIS Point if on Postgres
    if IS_POSTGRES:
        try:
            from geoalchemy2.shape import from_shape
            from shapely.geometry import Point
            db_vessel.location = from_shape(Point(data["lon"], data["lat"]), srid=4326)
        except Exception:
            pass

    db.add(db_vessel)
    db.commit()
    db.refresh(db_vessel)
    return db_vessel

def update_vessel(db: Session, db_vessel: Vessel, vessel_in: VesselUpdate) -> Vessel:
    update_data = vessel_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_vessel, field, value)
    
    if "lat" in update_data or "lon" in update_data:
        lat = getattr(db_vessel, "lat")
        lon = getattr(db_vessel, "lon")
        if IS_POSTGRES:
            try:
                from geoalchemy2.shape import from_shape
                from shapely.geometry import Point
                db_vessel.location = from_shape(Point(lon, lat), srid=4326)
            except Exception:
                pass

    db.commit()
    db.refresh(db_vessel)
    return db_vessel

def delete_vessel(db: Session, db_vessel: Vessel) -> bool:
    db.delete(db_vessel)
    db.commit()
    return True
