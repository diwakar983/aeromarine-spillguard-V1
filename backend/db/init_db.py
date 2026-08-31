import logging
from datetime import datetime, timezone, timedelta
from sqlalchemy import text
from backend.db.base import Base
from backend.db.session import engine, SessionLocal, IS_POSTGRES
from backend.db.models import User, Vessel, OilSpill, Alert, Report

logger = logging.getLogger(__name__)

def init_db(force_reseed: bool = False):
    """
    Initializes tables, spatial extensions, GiST and B-Tree indexes, and seeds baseline records if empty.
    
    PostgreSQL Geospatial Query Optimizations Applied:
    --------------------------------------------------
    1. PostGIS Extension:
       - Installs and enables postgis extension for spatial geometry/geography data types
         and spatial predicate operators (ST_DWithin, ST_Intersects, ST_Distance, ST_Contains).
    2. GiST (Generalized Search Tree) Indexes:
       - vessels.location (Point, 4326): O(log N) nearest-neighbor and bounding-box queries.
       - oil_spills.center_geom (Point, 4326): Rapid centroid proximity indexing.
       - oil_spills.boundary_geom (Polygon, 4326): Spatial polygon intersection with vessel trajectories.
       - oil_spills.hindcast_origin_geom (Point, 4326): Reverse drift origin cone spatial lookup.
       - alerts.location (Point, 4326): Tactical alert cluster queries.
    3. B-Tree IMO & Timestamp Indexes:
       - vessels.imo: Constant-time O(log N) lookup for vessel hull identification.
       - oil_spills.detection_timestamp (detected_at): Time-series filtering for SAR satellite detections.
       - alerts.created_at: Fast emergency response sorting.
    """
    # Create PostGIS extension and explicit GiST indexes on PostgreSQL
    if IS_POSTGRES:
        try:
            with engine.connect() as conn:
                conn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis;"))
                conn.commit()
                logger.info("PostGIS extension confirmed/enabled.")
        except Exception as e:
            logger.warning(f"Could not run CREATE EXTENSION postgis (may already exist or lack superuser): {e}")

    # Create all tables defined in Base
    Base.metadata.create_all(bind=engine)
    logger.info("SQLAlchemy database tables verified/created.")

    # Create explicit PostGIS GiST and B-Tree indexes on Postgres if not automatically created
    if IS_POSTGRES:
        try:
            with engine.connect() as conn:
                # 1. PostGIS GiST Spatial Indexes
                conn.execute(text("CREATE INDEX IF NOT EXISTS idx_vessels_location_gist ON vessels USING GIST (location);"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS idx_oil_spills_center_geom_gist ON oil_spills USING GIST (center_geom);"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS idx_oil_spills_boundary_geom_gist ON oil_spills USING GIST (boundary_geom);"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS idx_oil_spills_hindcast_origin_geom_gist ON oil_spills USING GIST (hindcast_origin_geom);"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS idx_alerts_location_gist ON alerts USING GIST (location);"))
                
                # 2. IMO B-Tree Index for Vessel Identity Resolution
                conn.execute(text("CREATE INDEX IF NOT EXISTS idx_vessels_imo ON vessels (imo);"))
                
                # 3. Detection Timestamp (detected_at) B-Tree Indexes
                conn.execute(text("CREATE INDEX IF NOT EXISTS idx_oil_spills_detected_at ON oil_spills (detection_timestamp);"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS idx_oil_spills_status_detected_at ON oil_spills (status, detection_timestamp);"))
                conn.commit()
                logger.info("PostgreSQL PostGIS GiST and IMO / detected_at indexes verified/created.")
        except Exception as e:
            logger.warning(f"Note on explicit index creation: {e}")

    db = SessionLocal()
    try:
        # Check if users exist
        user_count = db.query(User).count()
        if user_count == 0 or force_reseed:
            logger.info("Seeding initial NTRO database records...")
            seed_baseline_data(db)
    except Exception as e:
        logger.error(f"Error during database initialization: {e}")
        db.rollback()
    finally:
        db.close()

def seed_baseline_data(db):
    now = datetime.now(timezone.utc)
    from backend.core.security import hash_password

    # 1. Users representing the 4 key roles
    user_analyst = User(
        uid="analyst-01",
        email="analyst@spillguard.ntro.gov.in",
        hashed_password=hash_password("analyst123"),
        name="Dr. Arvind Swaminathan",
        role="Analyst",
        agency="INCOIS Ocean Metocean Forensics Lab",
        clearance_level="RESTRICTED // PS-26143",
        is_active=True,
    )
    user_supervisor = User(
        uid="supervisor-02",
        email="supervisor@spillguard.ntro.gov.in",
        hashed_password=hash_password("supervisor123"),
        name="Capt. Rajeshwar Varma",
        role="Supervisor",
        agency="NTRO Maritime Surveillance Division",
        clearance_level="SECRET // NOFORN",
        is_active=True,
    )
    user_coastguard = User(
        uid="coastguard-03",
        email="coastguard@icg.gov.in",
        hashed_password=hash_password("coastguard123"),
        name="Cmdr. Sunita Deshmukh",
        role="Coast Guard",
        agency="Indian Coast Guard - PRV Samudra Prahari",
        clearance_level="CONFIDENTIAL // LAW-ENF",
        is_active=True,
    )
    user_admin = User(
        uid="admin-04",
        email="admin@spillguard.ntro.gov.in",
        hashed_password=hash_password("admin123"),
        name="Director K. S. Nair",
        role="Administrator",
        agency="NTRO Cyber & Geospatial Directorate",
        clearance_level="TOP SECRET // SI/TK",
        is_active=True,
    )
    db.add_all([user_analyst, user_supervisor, user_coastguard, user_admin])
    db.flush()

    # 2. Vessels
    vessels_data = [
        Vessel(
            mmsi="419001234",
            imo="9312456",
            name="MT PACIFIC MARINER",
            call_sign="9V8765",
            flag="Panama",
            flag_code="PA",
            vessel_type="Crude Oil Tanker",
            length_m=274.0,
            width_m=48.0,
            draught_m=16.8,
            lat=19.1450,
            lon=72.7820,
            sog=13.8,
            cog=64.0,
            heading=65.0,
            nav_status="Underway using engine",
            destination="MUMBAI OFFSHORE TERMINAL",
            eta="2026-08-27 18:00 UTC",
            is_anomaly=True,
            anomaly_reason="AIS transponder gap of 42 min coinciding with slick hindcast origin cone + abrupt draught change",
            dark_ais_gap=True,
            dark_ais_duration_min=42,
            risk_score=94.0,
            last_ping_at=now,
        ),
        Vessel(
            mmsi="419005678",
            imo="9456789",
            name="MV ARABIAN TRADER",
            call_sign="V7AB1",
            flag="Liberia",
            flag_code="LR",
            vessel_type="Bulk Carrier",
            length_m=225.0,
            width_m=32.2,
            draught_m=12.4,
            lat=18.7200,
            lon=72.4100,
            sog=11.2,
            cog=178.0,
            heading=176.0,
            nav_status="Underway using engine",
            destination="SINGAPORE",
            eta="2026-09-02 06:00 UTC",
            is_anomaly=False,
            risk_score=18.0,
            last_ping_at=now,
        ),
        Vessel(
            mmsi="419009012",
            imo="9678123",
            name="MT OCEAN BREEZE",
            call_sign="3E4567",
            flag="Marshall Islands",
            flag_code="MH",
            vessel_type="Chemical Tanker",
            length_m=183.0,
            width_m=27.4,
            draught_m=9.8,
            lat=18.9800,
            lon=72.2900,
            sog=10.5,
            cog=88.0,
            heading=90.0,
            nav_status="Underway using engine",
            destination="JNPT NHAVA SHEVA",
            eta="2026-08-27 22:30 UTC",
            is_anomaly=False,
            risk_score=26.0,
            last_ping_at=now,
        ),
        Vessel(
            mmsi="419003456",
            imo="9123456",
            name="MV GUJARAT STAR",
            call_sign="A8BC9",
            flag="India",
            flag_code="IN",
            vessel_type="Container Ship",
            length_m=294.0,
            width_m=40.0,
            draught_m=14.2,
            lat=19.4500,
            lon=72.1000,
            sog=16.4,
            cog=320.0,
            heading=322.0,
            nav_status="Underway using engine",
            destination="KANDLA PORT",
            eta="2026-08-28 04:00 UTC",
            is_anomaly=False,
            risk_score=12.0,
            last_ping_at=now,
        ),
        Vessel(
            mmsi="419007890",
            imo="9567890",
            name="ICGS SAMUDRA PRAHARI",
            call_sign="AVXP",
            flag="India",
            flag_code="IN",
            vessel_type="Pollution Control Vessel (Govt)",
            length_m=95.0,
            width_m=14.5,
            draught_m=4.5,
            lat=18.8900,
            lon=72.7500,
            sog=14.0,
            cog=285.0,
            heading=285.0,
            nav_status="Engaged in patrol / response",
            destination="MUMBAI HIGH SECTOR",
            eta="2026-08-27 12:00 UTC",
            is_anomaly=False,
            risk_score=0.0,
            last_ping_at=now,
        ),
    ]
    db.add_all(vessels_data)
    db.flush()

    # 3. Oil Spill Incident
    spill = OilSpill(
        spill_identifier="INC-2026-08-AS01",
        name="Mumbai High Sector Bravo Hydrocarbon Slick",
        source_type="satellite_sar",
        sensor_type="Sentinel-1 C-SAR IW Mode (VV+VH)",
        status="verified",
        confidence_score=97.4,
        center_lat=18.9240,
        center_lon=72.8310,
        area_km2=14.8,
        length_km=18.6,
        estimated_volume_bbl=2480.0,
        damping_ratio_db=7.8,
        bonn_code="Bonn-4 (Metallic/Continuous Sheen)",
        orientation_deg=68.0,
        weathering_state="Emulsified Weathered Slop",
        hindcast_origin_lat=18.7840,
        hindcast_origin_lon=72.6120,
        hindcast_release_time="2026-08-27 02:45 UTC (T-6.2 hrs)",
        hindcast_hours_ago=6.2,
        hindcast_confidence_radius_km=1.85,
        boundary_coords=[
            [18.9550, 72.8050],
            [18.9480, 72.8480],
            [18.9100, 72.8700],
            [18.8920, 72.8420],
            [18.9050, 72.7980],
            [18.9550, 72.8050],
        ],
        metocean_snapshot={
            "windSpeedKts": 14.2,
            "windDirDeg": 230,
            "currentSpeedKts": 1.15,
            "currentDirDeg": 45,
            "waveHeightM": 1.8,
            "seaSurfaceTempC": 28.6,
        },
        detection_timestamp=now - timedelta(hours=6),
    )
    db.add(spill)
    db.flush()

    # 4. Alert
    alert = Alert(
        alert_code="ALT-2026-08-001",
        title="Critical Hydrocarbon Discharge - High Attribution Confidence",
        severity="CRITICAL",
        status="ACTIVE",
        spill_id=spill.id,
        vessel_id=vessels_data[0].id,
        created_by_user_id=user_analyst.id,
        lat=18.9240,
        lon=72.8310,
        description="Sentinel-1 SAR patch identified 14.8 km² slick with 7.8 dB radar backscatter damping. Reverse drift hindcast links trajectory directly to MT PACIFIC MARINER (MMSI: 419001234).",
        violation_clause="MARPOL 73/78 Annex I Regulation 15 & UNCLOS Art. 211",
        assigned_agency="Indian Coast Guard (ICG)",
        action_notes="PRV Samudra Prahari dispatched for containment & oil slick sampling.",
    )
    db.add(alert)
    db.flush()

    # 5. Report
    report = Report(
        report_number="REP-NTRO-2026-0827-01",
        title="Forensic Attribution Dossier: Incident INC-2026-08-AS01",
        spill_id=spill.id,
        culprit_vessel_id=vessels_data[0].id,
        author_user_id=user_analyst.id,
        executive_summary="Automated remote sensing pipeline detected a severe mineral oil discharge off Mumbai High. Spatio-temporal corridor intersection confirms 94% attribution confidence for MT PACIFIC MARINER.",
        attribution_score=94.0,
        confidence_level="HIGH CONFIDENCE (PROSECUTION GRADE)",
        primary_violation_evidence=[
            "Spatio-temporal intersection: Trajectory passed within 0.38 km of hindcast origin.",
            "Course alignment: COG 064° aligns with slick elongation angle 068°.",
            "42-minute AIS transponder dark gap during estimated discharge time.",
            "Recorded draught change consistent with liquid tank slop de-slopping.",
        ],
        metocean_hindcast_synthesis="Backward Runge-Kutta 4th-order trajectory model integrated 3% leeway with Coriolis deflection.",
        actionable_recommendations=[
            "Issue immediate Formal Notice of Investigation to Vessel Master and Flag State.",
            "Dispatch ICG Pollution Response Vessel for containment boom deployment.",
            "Coordinate Port State Control boarding inspection at next port of call.",
        ],
        technical_notes="Bonn Agreement Category Bonn-4 with 7.8 dB SAR damping ratio.",
        status="SUBMITTED",
    )
    db.add(report)
    db.commit()
    logger.info("Database seeding completed successfully.")
