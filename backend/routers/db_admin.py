from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.db.session import get_db, get_pool_status, IS_POSTGRES
from backend.db.init_db import init_db
from backend.db.models import User, Vessel, OilSpill, Alert, Report
from backend.core.auth import (
    require_investigation_access,
    require_admin,
)

router = APIRouter(prefix="/api/database", tags=["Database & PostGIS Admin"])

@router.get("/status")
def get_database_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: Returns database connectivity, PostGIS metrics, and pool status.
    """
    postgis_version = None
    spatial_indexes = []
    if IS_POSTGRES:
        try:
            res = db.execute(text("SELECT PostGIS_Version();")).fetchone()
            if res:
                postgis_version = res[0]
            
            idx_res = db.execute(text("""
                SELECT tablename, indexname, indexdef 
                FROM pg_indexes 
                WHERE schemaname = 'public'
                ORDER BY tablename, indexname;
            """)).fetchall()
            spatial_indexes = [{"table": r[0], "name": r[1], "definition": r[2]} for r in idx_res]
        except Exception as e:
            postgis_version = f"Not available or error: {e}"
    else:
        spatial_indexes = [
            {"table": "vessels", "name": "idx_vessels_location_gist", "type": "GiST (Geometry Point 4326)"},
            {"table": "vessels", "name": "idx_vessels_imo", "type": "B-Tree (IMO Number)"},
            {"table": "oil_spills", "name": "idx_oil_spills_detected_at", "type": "B-Tree (Detection Timestamp)"},
            {"table": "oil_spills", "name": "idx_oil_spills_boundary_geom_gist", "type": "GiST (Geometry Polygon 4326)"},
            {"table": "oil_spills", "name": "idx_oil_spills_center_geom_gist", "type": "GiST (Geometry Point 4326)"},
            {"table": "oil_spills", "name": "idx_oil_spills_hindcast_origin_geom_gist", "type": "GiST (Geometry Point 4326)"},
        ]

    pool_metrics = get_pool_status()
    
    table_counts = {
        "users": db.query(User).count(),
        "vessels": db.query(Vessel).count(),
        "oil_spills": db.query(OilSpill).count(),
        "alerts": db.query(Alert).count(),
        "reports": db.query(Report).count(),
    }

    return {
        "status": "HEALTHY",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "connection_pool": pool_metrics,
        "postgis_version": postgis_version,
        "spatial_indexes": spatial_indexes,
        "table_counts": table_counts,
        "requestedBy": current_user.name,
    }

@router.post("/reseed")
def reseed_database_data(
    current_user: User = Depends(require_admin),
):
    """
    Protected Admin API: Reseeds default maritime surveillance dataset.
    Requires Administrator clearance.
    """
    init_db(force_reseed=True)
    return {
        "message": "Database successfully reseeded with baseline surveillance records.",
        "authorizedBy": current_user.name,
    }
