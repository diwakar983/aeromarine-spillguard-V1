/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface GeoPoint {
  lat: number;
  lon: number;
}

export type BonnAgreementCode = 
  | 'Bonn-1 (Sheen / Silvery - 0.1 µm)'
  | 'Bonn-2 (Rainbow - 0.3-5.0 µm)'
  | 'Bonn-3 (Metallic - 5.0-50 µm)'
  | 'Bonn-4 (Discontinuous True Color - 50-200 µm)'
  | 'Bonn-5 (Continuous Dark True Color - >200 µm)';

export type WeatheringState = 'Fresh Discharge (<4h)' | 'Weathered Slick (4-12h)' | 'Emulsified Mousse (>12h)' | 'Dispersing Plume';

export type VesselCategory = 
  | 'Crude Oil Tanker' 
  | 'Product Tanker' 
  | 'Chemical Carrier' 
  | 'Container Ship' 
  | 'Bulk Carrier' 
  | 'General Cargo' 
  | 'Fishing Vessel' 
  | 'Tug / Supply Vessel';

export interface OilSpillGeometry {
  areaKm2: number;
  perimeterKm: number;
  lengthKm: number;
  widthKm: number;
  orientationDeg: number;
  aspectRatio: number;
  centroid: GeoPoint;
  estimatedVolumeM3: number;
  estimatedVolumeBarrels: number;
  bonnCode: BonnAgreementCode;
  averageThicknessMicrons: number;
  weatheringState: WeatheringState;
  dampingRatioDb: number;
  polygon: [number, number][]; // [lat, lon]
}

export interface SatelliteMetadata {
  satelliteName: 'Sentinel-1A' | 'Sentinel-1B' | 'Sentinel-2A' | 'Landsat-9' | 'RADARSAT-Constellation';
  sensorType: 'C-Band Synthetic Aperture Radar (SAR)' | 'Multi-Spectral Optical (EO)' | 'Hybrid SAR/EO';
  acquisitionTime: string; // ISO String
  orbitPass: 'Ascending' | 'Descending';
  polarization: 'VV + VH' | 'HH + HV' | 'VV';
  incidenceAngleDeg: number;
  resolutionMeters: number;
  sceneId: string;
  rawImageUrl: string;
  processedMaskUrl: string;
  opticalOverlayUrl?: string;
  swathPolygon: [number, number][];
}

export interface MetoceanConditions {
  windSpeedKts: number;
  windDirDeg: number; // Meteorological direction (from where wind blows)
  currentSpeedKts: number;
  currentDirDeg: number; // Oceanographic direction (towards where current flows)
  waveHeightM: number;
  seaSurfaceTempC: number;
  leewayFactor: number; // Nominal ~0.03 (3% of wind)
  coriolisAngleDeg: number; // Deflection ~15° right in NH
  stokesDriftKts: number;
}

export interface DriftTrajectoryStep {
  hoursOffset: number; // Negative for hindcast, 0 for sat pass, Positive for forecast
  timestamp: string;
  position: GeoPoint;
  uncertaintyRadiusKm: number; // Error radius ellipse expansion
  driftSpeedKts: number;
  advectionVector: { u: number; v: number };
  weatheringVolumeRemainingPct: number;
}

export interface AisPing {
  timestamp: string;
  lat: number;
  lon: number;
  sog: number; // Speed Over Ground (knots)
  cog: number; // Course Over Ground (degrees)
  heading: number;
  draughtM?: number;
  navStatus: string;
  distanceToOriginKm?: number;
  isSpeedAnomaly?: boolean;
  isDarkGap?: boolean;
}

export interface AisVessel {
  mmsi: string;
  imo: string;
  name: string;
  callSign: string;
  flag: string;
  flagCode: string;
  vesselType: VesselCategory;
  lengthM: number;
  widthM: number;
  deadweightTonnage: number;
  initialDraughtM: number;
  recordedDraughtM: number;
  draughtChangeM: number; // Negative value indicates loss of draught
  destination: string;
  eta: string;
  historyPings: AisPing[];
  
  // Culprit Scoring Metrics
  attributionScore: number; // 0 - 100
  confidenceTier: 'HIGH CULPRIT (PRIORITY 1)' | 'SUSPECT (PRIORITY 2)' | 'LOW PROBABILITY' | 'EXONERATED / IRRELEVANT';
  scores: {
    proximityScore: number; // Max 35 pts
    trajectoryAlignmentScore: number; // Max 25 pts
    vesselTypeRiskScore: number; // Max 20 pts
    behaviorAnomalyScore: number; // Max 20 pts
  };
  anomalies: string[];
  darkAisGap: boolean;
  darkAisDurationMin?: number;
  closestDistanceKm: number;
  closestTimestamp: string;
  courseDeviationDeg: number;
}

export interface IncidentCaseStudy {
  id: string;
  name: string;
  region: string;
  zoneType: string;
  location: GeoPoint;
  timestamp: string; // Satellite acquisition time
  description: string;
  satellite: SatelliteMetadata;
  geometry: OilSpillGeometry;
  metocean: MetoceanConditions;
  hindcastOrigin: {
    estimatedReleaseTime: string;
    hoursAgo: number;
    position: GeoPoint;
    confidenceRadiusKm: number;
  };
  hindcastTrajectory: DriftTrajectoryStep[];
  forecastTrajectory: DriftTrajectoryStep[];
  vessels: AisVessel[];
  marineProtectedAreasNearby?: {
    name: string;
    distanceKm: number;
    impactEtaHours: number;
  }[];
}

export interface LiveAisVessel {
  mmsi: string;
  imo: string;
  name: string;
  callSign: string;
  flag: string;
  flagCode: string;
  vesselType: VesselCategory;
  lengthM: number;
  widthM: number;
  draughtM: number;
  lat: number;
  lon: number;
  sog: number; // Knots
  cog: number; // Degrees
  heading: number; // Degrees
  navStatus: string;
  destination: string;
  eta: string;
  lastUpdated: string;
  signalAgeSec: number;
  distanceToSpillKm?: number;
  cpaKm?: number;
  tcpaMin?: number;
  riskScore: number;
  isAnomaly?: boolean;
  anomalyReason?: string;
  rawNmea?: string;
  historyPings: {
    timestamp: string;
    lat: number;
    lon: number;
    sog: number;
    cog: number;
  }[];
}

export interface LiveAisNmeaPacket {
  id: string;
  timestamp: string;
  rawNmea: string;
  messageType: number;
  mmsi: string;
  vesselName: string;
  sog: number;
  cog: number;
  lat: number;
  lon: number;
  status: string;
}

export interface LiveAisFeedState {
  isConnected: boolean;
  isStreaming: boolean;
  totalVessels: number;
  lastPacketTime: string;
  packetsPerSec: number;
  region: string;
  vessels: LiveAisVessel[];
  recentNmeaPackets: LiveAisNmeaPacket[];
}

export interface LiveMetoceanData {
  latitude: number;
  longitude: number;
  timestamp: string;
  windSpeedKts: number;
  windDirDeg: number;
  windGustKts: number;
  currentSpeedKts: number;
  currentDirDeg: number;
  seaSurfaceTempC: number;
  waveHeightM: number;
  wavePeriodSec: number;
  airPressureHpa: number;
  dataSource: string;
  isLiveFetched: boolean;
}

export interface ForensicReport {
  reportTitle: string;
  executiveSummary: string;
  culpritAttribution: {
    mmsi: string;
    vesselName: string;
    imo: string;
    flag: string;
    vesselType: string;
    attributionScore: number;
    confidenceLevel: string;
    primaryViolationEvidence: string[];
    marpolClause: string;
  } | null;
  metoceanHindcastSynthesis: string;
  actionableRecommendations: string[];
  technicalNotes?: string;
  isSimulated?: boolean;
  investigatingOfficer?: {
    name: string;
    role: string;
    agency: string;
    email: string;
  };
}

export type RoleType = 'Analyst' | 'Supervisor' | 'Coast Guard' | 'Administrator';

export interface AuthOfficer {
  id: number;
  email: string;
  name: string;
  role: RoleType;
  agency: string;
  clearance_level: string;
  permissions: string[];
  is_active: boolean;
}

export interface AuthSession {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthOfficer;
}

