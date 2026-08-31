import time
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.db.session import get_db, IS_POSTGRES

# Track process startup timestamp for uptime calculation
START_TIME = time.time()

router = APIRouter(prefix="/api", tags=["Health"])


def format_uptime(seconds: float) -> str:
    """Formats uptime seconds into a human-readable duration string."""
    seconds_int = int(seconds)
    days, remainder = divmod(seconds_int, 86400)
    hours, remainder = divmod(remainder, 3600)
    minutes, secs = divmod(remainder, 60)
    
    parts = []
    if days > 0:
        parts.append(f"{days}d")
    if hours > 0 or days > 0:
        parts.append(f"{hours}h")
    if minutes > 0 or hours > 0 or days > 0:
        parts.append(f"{minutes}m")
    parts.append(f"{secs}s")
    return " ".join(parts)


class DatabaseHealthDetails(BaseModel):
    status: str = Field(..., description="Database connection status: 'connected' or 'disconnected'")
    engine: str = Field(..., description="Database dialect/engine: PostgreSQL or SQLite")
    postgis_available: bool = Field(..., description="Whether PostGIS spatial extensions are enabled")
    postgis_version: Optional[str] = Field(None, description="Installed PostGIS version string if available")
    latency_ms: Optional[float] = Field(None, description="Round-trip database query latency in milliseconds")


class HealthResponse(BaseModel):
    status: str = Field(..., description="Overall system health status: 'healthy', 'degraded', or 'unhealthy'")
    api_version: str = Field(..., description="FastAPI service version")
    version: str = Field(..., description="API version alias for backward compatibility")
    timestamp: str = Field(..., description="Current ISO 8601 UTC timestamp")
    utc_timestamp: str = Field(..., description="Explicit UTC timestamp key")
    uptime_seconds: float = Field(..., description="Total service uptime in seconds")
    uptime: str = Field(..., description="Formatted human-readable uptime duration")
    database_connection_status: str = Field(..., description="Top-level database connectivity status")
    postgis_available: bool = Field(..., description="Top-level PostGIS availability flag")
    database: DatabaseHealthDetails = Field(..., description="Detailed database diagnostics")


@router.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="Service Health & Diagnostics",
    description="Public, unauthenticated health check endpoint returning API version, database connectivity, PostGIS availability, UTC timestamp, and uptime.",
)
def health_check(db: Session = Depends(get_db)):
    """
    Lightweight, production-ready health check endpoint.
    - Tests database connectivity via a fast lightweight query (`SELECT 1`).
    - Verifies PostGIS spatial extension availability and version.
    - Computes real-time service uptime and UTC timestamps.
    - Requires no authentication for monitoring probes and load balancers.
    """
    now_utc = datetime.now(timezone.utc)
    uptime_sec = round(time.time() - START_TIME, 2)
    formatted_uptime = format_uptime(uptime_sec)
    api_version = "3.0.0"

    db_status = "disconnected"
    postgis_available = False
    postgis_version = None
    latency_ms = None
    overall_status = "healthy"

    # Lightweight database connectivity & PostGIS check
    try:
        t0 = time.perf_counter()
        db.execute(text("SELECT 1;"))
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        db_status = "connected"

        if IS_POSTGRES:
            try:
                pgis_res = db.execute(text("SELECT PostGIS_Version();")).fetchone()
                if pgis_res and pgis_res[0]:
                    postgis_available = True
                    postgis_version = str(pgis_res[0])
            except Exception:
                postgis_available = False
                postgis_version = None
        else:
            # Standalone SQLite local mock mode
            postgis_available = False
            postgis_version = "SQLite Local Emulation"

    except Exception as exc:
        db_status = f"disconnected: {str(exc)}"
        overall_status = "unhealthy"

    response_payload = {
        "status": overall_status,
        "api_version": api_version,
        "version": api_version,
        "timestamp": now_utc.isoformat(),
        "utc_timestamp": now_utc.isoformat(),
        "uptime_seconds": uptime_sec,
        "uptime": formatted_uptime,
        "database_connection_status": "connected" if db_status == "connected" else "disconnected",
        "postgis_available": postgis_available,
        "database": {
            "status": db_status,
            "engine": "PostgreSQL (PostGIS)" if IS_POSTGRES else "SQLite Local",
            "postgis_available": postgis_available,
            "postgis_version": postgis_version,
            "latency_ms": latency_ms,
        },
    }

    if overall_status != "healthy":
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=response_payload,
        )

    return response_payload
