from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class LocationCoords(BaseModel):
    lat: float
    lon: float
    name: Optional[str] = None

class SatelliteMetadata(BaseModel):
    sensor: Optional[str] = "Sentinel-1 C-SAR"
    mode: Optional[str] = "IW GRD"
    acquisitionTime: Optional[str] = None
    orbitDirection: Optional[str] = None
    polarization: Optional[str] = None

class GeometricProperties(BaseModel):
    areaKm2: Optional[float] = 14.8
    lengthKm: Optional[float] = 9.2
    estimatedVolumeBarrels: Optional[float] = 2480
    dampingRatioDb: Optional[float] = 7.8
    bonnCode: Optional[str] = "Bonn-4"
    orientationDeg: Optional[float] = 68.0
    weathering: Optional[str] = "Moderately Weathered Emulsion"

class HindcastOrigin(BaseModel):
    lat: Optional[float] = 18.92
    lon: Optional[float] = 72.83
    estimatedReleaseTime: Optional[str] = "T-6.2 hours"
    hoursAgo: Optional[float] = 6.2
    confidenceRadiusKm: Optional[float] = 1.85

class MetoceanPayload(BaseModel):
    windSpeedKts: Optional[float] = 14.0
    windDirDeg: Optional[int] = 230
    currentSpeedKts: Optional[float] = 1.1
    currentDirDeg: Optional[int] = 45
    waveHeightM: Optional[float] = 1.6
    seaSurfaceTempC: Optional[float] = 28.4
    leewayFactor: Optional[float] = 0.03
    coriolisAngleDeg: Optional[float] = 15.0

class ForensicAnalysisRequest(BaseModel):
    incidentId: Optional[str] = None
    incidentName: Optional[str] = None
    location: Optional[LocationCoords] = None
    satelliteMeta: Optional[SatelliteMetadata] = None
    geometricProperties: Optional[GeometricProperties] = None
    hindcastOrigin: Optional[HindcastOrigin] = None
    suspectVessels: Optional[List[Dict[str, Any]]] = None
    metoceanData: Optional[MetoceanPayload] = None

class SarInspectRequest(BaseModel):
    sensorType: Optional[str] = "Sentinel-1 C-SAR IW"
    backscatterStats: Optional[Dict[str, Any]] = None
    textureFeatures: Optional[Dict[str, Any]] = None

class AisCorrelateRequest(BaseModel):
    spillLat: Optional[float] = 19.12
    spillLon: Optional[float] = 71.35
    originLat: Optional[float] = None
    originLon: Optional[float] = None
    orientationDeg: Optional[float] = None
