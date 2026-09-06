import os
import logging

# Ensure sandboxed SSL log path does not block SSL context creation
os.environ.pop("SSLKEYLOGFILE", None)

from pathlib import Path
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Load environment variables
load_dotenv()
logger = logging.getLogger(__name__)

from backend.db.init_db import init_db
from backend.routers import (
    health,
    auth,
    users,
    vessels,
    oil_spills,
    alerts,
    reports,
    spatial,
    db_admin,
    forensics,
    sar,
    ais,
    metocean,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database tables and seed baseline records
    try:
        init_db()
        logger.info("Database & PostGIS tables verified and initialized.")
    except Exception as e:
        logger.error(f"Database init warning: {e}")
    yield

app = FastAPI(
    title="AeroMarine SpillGuard API",
    description="NTRO Satellite SAR Oil Spill & AIS Vessel Forensic Attribution Backend (PostgreSQL + PostGIS)",
    version="3.0.0",
    lifespan=lifespan,
)

# Allowed Origins for local development, Vercel deployments, and production
ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "https://aeromarine-spillguard-v1.vercel.app",
]

# Enable CORS for Vercel, local dev, and Render API consumers
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "Content-Length"],
)

@app.get("/", tags=["Root"])
async def root_status():
    """Root status probe returning API operational status."""
    return {
        "status": "online",
        "service": "AeroMarine SpillGuard API",
        "version": "3.0.0",
        "docs_url": "/docs",
        "health_url": "/api/health",
    }

# Include all API Routers
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(vessels.router)
app.include_router(oil_spills.router)
app.include_router(alerts.router)
app.include_router(reports.router)
app.include_router(spatial.router)
app.include_router(db_admin.router)
app.include_router(forensics.router)
app.include_router(sar.router)
app.include_router(ais.router)
app.include_router(metocean.router)

# Production Static SPA Serving
dist_path = Path(__file__).resolve().parent.parent / "dist"
if dist_path.exists():
    app.mount("/assets", StaticFiles(directory=str(dist_path / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_target = dist_path / full_path
        if file_target.is_file():
            return FileResponse(file_target)
        index_file = dist_path / "index.html"
        if index_file.exists():
            return FileResponse(index_file)
        return {"message": "AeroMarine SpillGuard API active"}
