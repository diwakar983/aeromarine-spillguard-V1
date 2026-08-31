import os
import logging
import sqlite3
from typing import Generator
from urllib.parse import quote_plus
from dotenv import load_dotenv
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import QueuePool, StaticPool
from backend.db.base import Base

load_dotenv()
logger = logging.getLogger(__name__)

def build_database_url() -> str:
    """
    Constructs the Database URL from environment variables.
    Supports standard DATABASE_URL, Cloud SQL / Postgres environment variables,
    or falls back to SQLite for local development.
    """
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        if database_url.startswith("postgres://"):
            database_url = database_url.replace("postgres://", "postgresql://", 1)
        return database_url

    host = os.getenv("SQL_HOST") or os.getenv("POSTGRES_HOST")
    user = os.getenv("SQL_USER") or os.getenv("POSTGRES_USER")
    password = os.getenv("SQL_PASSWORD") or os.getenv("POSTGRES_PASSWORD")
    db_name = os.getenv("SQL_DB_NAME") or os.getenv("POSTGRES_DB")
    port = os.getenv("SQL_PORT") or os.getenv("POSTGRES_PORT") or "5432"

    if host and user and db_name:
        encoded_password = quote_plus(password) if password else ""
        auth_part = f"{user}:{encoded_password}@" if user else ""
        
        if host.startswith("/"):
            return f"postgresql://{auth_part}/{db_name}?host={host}"
        
        return f"postgresql://{auth_part}{host}:{port}/{db_name}"

    sqlite_path = os.getenv("SQLITE_PATH", "aeromarine_spillguard.db")
    return f"sqlite:///{sqlite_path}"

DATABASE_URL = build_database_url()
IS_POSTGRES = DATABASE_URL.startswith("postgresql")

# Create Engine with connection pooling
if IS_POSTGRES:
    engine = create_engine(
        DATABASE_URL,
        poolclass=QueuePool,
        pool_size=int(os.getenv("DB_POOL_SIZE", "10")),
        max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "20")),
        pool_timeout=int(os.getenv("DB_POOL_TIMEOUT", "30")),
        pool_recycle=int(os.getenv("DB_POOL_RECYCLE", "1800")), # 30 mins
        pool_pre_ping=True,
        echo=os.getenv("DB_ECHO", "false").lower() == "true",
    )
else:
    # SQLite configuration for standalone testing / development
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        echo=False,
    )

    # Register Spatialite compatibility shims for SQLite so GeoAlchemy2 works in local mock mode
    @event.listens_for(engine, "connect")
    def register_sqlite_spatialite_shims(dbapi_connection, connection_record):
        if isinstance(dbapi_connection, sqlite3.Connection):
            def identity_fn(val=None, *args):
                return val if val is not None else None
            
            # Geometry DDL and transformation shims for SQLite
            dbapi_connection.create_function("RecoverGeometryColumn", -1, lambda *a: 1)
            dbapi_connection.create_function("InitSpatialMetaData", -1, lambda *a: 1)
            dbapi_connection.create_function("InitSpatialMetadata", -1, lambda *a: 1)
            dbapi_connection.create_function("CheckSpatialMetaData", -1, lambda *a: 1)
            dbapi_connection.create_function("AddGeometryColumn", -1, lambda *a: 1)
            dbapi_connection.create_function("DiscardGeometryColumn", -1, lambda *a: 1)
            dbapi_connection.create_function("CreateSpatialIndex", -1, lambda *a: 1)
            dbapi_connection.create_function("DisableSpatialIndex", -1, lambda *a: 1)
            dbapi_connection.create_function("DiscardSpatialIndex", -1, lambda *a: 1)
            dbapi_connection.create_function("DropSpatialIndex", -1, lambda *a: 1)
            
            dbapi_connection.create_function("GeomFromEWKT", -1, identity_fn)
            dbapi_connection.create_function("ST_GeomFromEWKT", -1, identity_fn)
            dbapi_connection.create_function("GeomFromText", -1, identity_fn)
            dbapi_connection.create_function("ST_GeomFromText", -1, identity_fn)
            
            dbapi_connection.create_function("AsEWKB", -1, identity_fn)
            dbapi_connection.create_function("ST_AsEWKB", -1, identity_fn)
            dbapi_connection.create_function("AsEWKT", -1, identity_fn)
            dbapi_connection.create_function("ST_AsEWKT", -1, identity_fn)
            dbapi_connection.create_function("AsBinary", -1, identity_fn)
            dbapi_connection.create_function("ST_AsBinary", -1, identity_fn)
            dbapi_connection.create_function("AsText", -1, identity_fn)
            dbapi_connection.create_function("ST_AsText", -1, identity_fn)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that provides a transactional database session per request.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_pool_status() -> dict:
    """
    Returns diagnostic metrics about the SQLAlchemy connection pool.
    """
    if IS_POSTGRES and hasattr(engine, "pool"):
        pool = engine.pool
        return {
            "driver": "PostgreSQL (psycopg2)",
            "database_type": "PostgreSQL + PostGIS",
            "is_postgres": True,
            "pool_size": pool.size(),
            "checked_in_connections": pool.checkedin(),
            "checked_out_connections": pool.checkedout(),
            "overflow": pool.overflow(),
        }
    return {
        "driver": "SQLite Local Mock (Standalone)",
        "database_type": "SQLite with Geometry Coordinate Emulation",
        "is_postgres": False,
        "pool_size": 1,
        "checked_in_connections": 1,
        "checked_out_connections": 0,
        "overflow": 0,
    }
