import os
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    Text,
    DateTime,
    ForeignKey,
    JSON,
    Index,
)
from sqlalchemy.orm import relationship
from geoalchemy2 import Geometry
from backend.db.base import Base

def utc_now():
    return datetime.now(timezone.utc)

# ============================================================================
# Maritime Geospatial Database Schema & Query Optimization
# ============================================================================
# Architectural Indexing & Performance Strategy:
# 1. PostGIS GiST (Generalized Search Tree) Indexes:
#    - GiST indexes (using R-Tree bounding boxes) provide O(log N) spatial filtering
#      for 2D point kinematics (vessel locations, alert markers) and polygon geometry
#      (oil slick boundaries, reverse hindcast advection origin cones).
#    - Spatial predicates like ST_DWithin, ST_Intersects, ST_Contains, and the spatial
#      overlap operator (&&) leverage GiST to eliminate 99%+ of non-candidate records
#      before evaluating expensive geodesic distance calculations on the WGS84 spheroid.
#
# 2. IMO B-Tree Index (idx_vessels_imo):
#    - International Maritime Organization (IMO) 7-digit identification numbers remain
#      fixed throughout a ship's lifetime (unlike MMSI which may change upon flag re-registration).
#    - B-Tree index allows instant O(log N) vessel identity resolution for Port State
#      Control lookups, Lloyd's Register cross-referencing, and dark AIS history analysis.
#
# 3. Detection Timestamp / detected_at B-Tree Index (idx_oil_spills_detected_at):
#    - SAR and optical satellite observations are time-sensitive. Indexing detected_at
#      enables rapid reverse-chronological incident feeds and high-performance temporal
#      window filtering for drift hindcast advection modeling and corridor correlation.
#
# 4. Composite & Multi-Column Indexes:
#    - (status, detection_timestamp): Powers filtered incident dashboards without sorting overhead.
#    - (lat, lon): Provides fast non-spatial bounding box fallback for lightweight clients.
#    - (severity, status): Optimizes emergency triage response queues.
# ============================================================================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    uid = Column(String(128), unique=True, index=True, nullable=True) # Firebase / Auth UID
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=True)
    name = Column(String(255), nullable=False)
    role = Column(String(50), default="Analyst", nullable=False) # Analyst, Supervisor, Coast Guard, Administrator
    agency = Column(String(100), default="NTRO Maritime Surveillance", nullable=False)
    clearance_level = Column(String(100), default="RESTRICTED // PS-26143", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    alerts_created = relationship("Alert", back_populates="creator", foreign_keys="Alert.created_by_user_id")
    reports_authored = relationship("Report", back_populates="author", foreign_keys="Report.author_user_id")


class Vessel(Base):
    """
    AIS Live Tracking & Vessel Registry Model.
    Optimized for high-throughput spatio-temporal queries and IMO/MMSI lookup.
    """
    __tablename__ = "vessels"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    mmsi = Column(String(20), unique=True, index=True, nullable=False)
    # IMO (International Maritime Organization) Unique Hull Identifier
    imo = Column(String(20), index=True, nullable=True)
    name = Column(String(255), index=True, nullable=False)
    call_sign = Column(String(50), nullable=True)
    flag = Column(String(100), default="Unknown", nullable=False)
    flag_code = Column(String(10), default="XX", nullable=False)
    vessel_type = Column(String(100), default="Cargo", nullable=False)
    length_m = Column(Float, nullable=True)
    width_m = Column(Float, nullable=True)
    draught_m = Column(Float, nullable=True)
    
    # Geodesic Kinematics
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    # PostGIS 2D Point Geometry in WGS84 (SRID 4326) - Indexed via GiST
    location = Column(Geometry(geometry_type="POINT", srid=4326, spatial_index=True), nullable=True)
    
    sog = Column(Float, default=0.0, nullable=False) # Speed over ground in knots
    cog = Column(Float, default=0.0, nullable=False) # Course over ground in degrees
    heading = Column(Float, default=0.0, nullable=False)
    nav_status = Column(String(100), default="Underway using engine", nullable=False)
    destination = Column(String(255), nullable=True)
    eta = Column(String(100), nullable=True)
    
    # Anomaly / Risk indicators
    is_anomaly = Column(Boolean, default=False, nullable=False)
    anomaly_reason = Column(Text, nullable=True)
    dark_ais_gap = Column(Boolean, default=False, nullable=False)
    dark_ais_duration_min = Column(Integer, default=0, nullable=False)
    risk_score = Column(Float, default=0.0, nullable=False)
    
    # Historical pings / track cache
    track_history = Column(JSON, nullable=True)
    last_ping_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    alerts = relationship("Alert", back_populates="vessel")
    reports_as_culprit = relationship("Report", back_populates="culprit_vessel")

    __table_args__ = (
        # PostGIS GiST index for fast radius/bounding-box queries (ST_DWithin, ST_Distance)
        Index("idx_vessels_location_gist", "location", postgresql_using="gist"),
        # B-Tree index for IMO unique hull lookup
        Index("idx_vessels_imo", "imo"),
        # Composite spatial fallback index for non-PostGIS spatial range scans
        Index("idx_vessels_lat_lon", "lat", "lon"),
        # B-Tree index for high-risk surveillance sorting
        Index("idx_vessels_risk_score", "risk_score"),
        # B-Tree index for AIS latency / dark vessel detection
        Index("idx_vessels_last_ping_at", "last_ping_at"),
    )


class OilSpill(Base):
    """
    Satellite SAR & Optical Oil Spill Detection Model.
    Optimized for geometric intersection (ST_Intersects, ST_Contains),
    temporal hindcast correlation, and reverse-chronological incident feeds.
    """
    __tablename__ = "oil_spills"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    spill_identifier = Column(String(100), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    source_type = Column(String(50), default="satellite_sar", nullable=False) # satellite_sar, optical, aerial, coastal_radar
    sensor_type = Column(String(100), default="Sentinel-1 C-SAR IW", nullable=False)
    status = Column(String(50), default="detected", nullable=False) # detected, analyzing, verified, contained, resolved
    confidence_score = Column(Float, default=95.0, nullable=False)
    
    # Spatial Center & Geometries
    center_lat = Column(Float, nullable=False)
    center_lon = Column(Float, nullable=False)
    # PostGIS Point Geometry for slick centroid - Indexed via GiST
    center_geom = Column(Geometry(geometry_type="POINT", srid=4326, spatial_index=True), nullable=True)
    # PostGIS Polygon Geometry for slick boundary contour - Indexed via GiST
    boundary_geom = Column(Geometry(geometry_type="POLYGON", srid=4326, spatial_index=True), nullable=True)
    
    # Geometric and Radar Characterisation
    area_km2 = Column(Float, default=0.0, nullable=False)
    length_km = Column(Float, default=0.0, nullable=False)
    estimated_volume_bbl = Column(Float, default=0.0, nullable=False)
    damping_ratio_db = Column(Float, default=7.0, nullable=False)
    bonn_code = Column(String(50), default="Bonn-4", nullable=False)
    orientation_deg = Column(Float, default=0.0, nullable=False)
    weathering_state = Column(String(100), default="Emulsified", nullable=False)
    
    # Metocean Hindcast Advection Origin (Estimated discharge location)
    hindcast_origin_lat = Column(Float, nullable=True)
    hindcast_origin_lon = Column(Float, nullable=True)
    # PostGIS Point Geometry for hindcast release point - Indexed via GiST
    hindcast_origin_geom = Column(Geometry(geometry_type="POINT", srid=4326, spatial_index=True), nullable=True)
    hindcast_release_time = Column(String(100), nullable=True)
    hindcast_hours_ago = Column(Float, default=0.0, nullable=False)
    hindcast_confidence_radius_km = Column(Float, default=2.0, nullable=False)
    
    # Metocean snapshot data
    metocean_snapshot = Column(JSON, nullable=True)
    # Raw polygon coordinate array cache for fast web clients
    boundary_coords = Column(JSON, nullable=True)
    
    # Temporal detection timestamp (detected_at)
    detection_timestamp = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    @property
    def detected_at(self) -> datetime:
        """Alias for detection_timestamp to maintain semantic naming across pipelines."""
        return self.detection_timestamp

    # Relationships
    alerts = relationship("Alert", back_populates="oil_spill", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="oil_spill", cascade="all, delete-orphan")

    __table_args__ = (
        # PostGIS GiST spatial indexes for centroid, boundary polygon, and hindcast release point
        Index("idx_oil_spills_center_geom_gist", "center_geom", postgresql_using="gist"),
        Index("idx_oil_spills_boundary_geom_gist", "boundary_geom", postgresql_using="gist"),
        Index("idx_oil_spills_hindcast_origin_geom_gist", "hindcast_origin_geom", postgresql_using="gist"),
        # B-Tree index for detected_at / detection_timestamp
        Index("idx_oil_spills_detected_at", "detection_timestamp"),
        # Composite index for status + detection_timestamp for quick active incident querying
        Index("idx_oil_spills_status_detected_at", "status", "detection_timestamp"),
        # Geographic coordinates fallback index
        Index("idx_spills_center", "center_lat", "center_lon"),
        # Status index
        Index("idx_spills_status", "status"),
    )


class Alert(Base):
    """
    Tactical Maritime Alert & Escalation Model.
    Optimized for priority dispatch and spatial incident clustering.
    """
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    alert_code = Column(String(100), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    severity = Column(String(50), default="HIGH", nullable=False) # CRITICAL, HIGH, MEDIUM, LOW
    status = Column(String(50), default="ACTIVE", nullable=False) # ACTIVE, INVESTIGATING, ESCALATED, ACKNOWLEDGED, RESOLVED
    
    spill_id = Column(Integer, ForeignKey("oil_spills.id", ondelete="CASCADE"), nullable=False, index=True)
    vessel_id = Column(Integer, ForeignKey("vessels.id", ondelete="SET NULL"), nullable=True, index=True)
    created_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    location = Column(Geometry(geometry_type="POINT", srid=4326, spatial_index=True), nullable=True)
    
    description = Column(Text, nullable=False)
    violation_clause = Column(String(255), default="MARPOL 73/78 Annex I", nullable=False)
    assigned_agency = Column(String(100), default="Indian Coast Guard (ICG)", nullable=False)
    action_notes = Column(Text, nullable=True)
    
    acknowledged_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    oil_spill = relationship("OilSpill", back_populates="alerts")
    vessel = relationship("Vessel", back_populates="alerts")
    creator = relationship("User", back_populates="alerts_created", foreign_keys=[created_by_user_id])

    __table_args__ = (
        # PostGIS GiST index on alert location
        Index("idx_alerts_location_gist", "location", postgresql_using="gist"),
        # B-Tree index on alert creation timestamp
        Index("idx_alerts_created_at", "created_at"),
        # Composite index for filtering priority active alarms
        Index("idx_alerts_severity_status", "severity", "status"),
    )


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    report_number = Column(String(100), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    
    spill_id = Column(Integer, ForeignKey("oil_spills.id", ondelete="CASCADE"), nullable=False, index=True)
    culprit_vessel_id = Column(Integer, ForeignKey("vessels.id", ondelete="SET NULL"), nullable=True, index=True)
    author_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    executive_summary = Column(Text, nullable=False)
    attribution_score = Column(Float, default=90.0, nullable=False)
    confidence_level = Column(String(100), default="HIGH CONFIDENCE (PROSECUTION GRADE)", nullable=False)
    primary_violation_evidence = Column(JSON, nullable=True) # List of strings
    metocean_hindcast_synthesis = Column(Text, nullable=True)
    actionable_recommendations = Column(JSON, nullable=True) # List of strings
    technical_notes = Column(Text, nullable=True)
    
    status = Column(String(50), default="SUBMITTED", nullable=False) # DRAFT, SUBMITTED, APPROVED, ARCHIVED, PROSECUTION_READY
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    oil_spill = relationship("OilSpill", back_populates="reports")
    culprit_vessel = relationship("Vessel", back_populates="reports_as_culprit")
    author = relationship("User", back_populates="reports_authored", foreign_keys=[author_user_id])
