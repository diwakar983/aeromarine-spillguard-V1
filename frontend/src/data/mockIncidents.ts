/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IncidentCaseStudy } from '../types';
import { computeHindcastTrajectory, computeForecastTrajectory } from '../services/driftModel';
import { evaluateVesselAttributions } from '../services/aisCorrelation';

// Helper to construct realistic incident case studies
function buildCaseStudy(raw: {
  id: string;
  name: string;
  region: string;
  zoneType: string;
  location: { lat: number; lon: number };
  timestamp: string;
  description: string;
  satellite: any;
  geometry: any;
  metocean: any;
  hoursAgoSpill: number;
  rawVessels: any[];
  marineProtectedAreasNearby?: any[];
}): IncidentCaseStudy {
  const hindcastTrajectory = computeHindcastTrajectory(
    raw.geometry.centroid,
    raw.timestamp,
    raw.metocean,
    raw.hoursAgoSpill + 2,
    30
  );

  const forecastTrajectory = computeForecastTrajectory(
    raw.geometry.centroid,
    raw.timestamp,
    raw.metocean,
    24,
    60
  );

  const originStep = hindcastTrajectory.find(
    (step) => Math.abs(step.hoursOffset + raw.hoursAgoSpill) < 0.3
  ) || hindcastTrajectory[hindcastTrajectory.length - 1];

  const hindcastOrigin = {
    estimatedReleaseTime: originStep.timestamp,
    hoursAgo: raw.hoursAgoSpill,
    position: originStep.position,
    confidenceRadiusKm: originStep.uncertaintyRadiusKm,
  };

  const processedVessels = evaluateVesselAttributions({
    hindcastOrigin,
    spillGeometry: raw.geometry,
    vessels: raw.rawVessels,
  });

  return {
    id: raw.id,
    name: raw.name,
    region: raw.region,
    zoneType: raw.zoneType,
    location: raw.location,
    timestamp: raw.timestamp,
    description: raw.description,
    satellite: raw.satellite,
    geometry: raw.geometry,
    metocean: raw.metocean,
    hindcastOrigin,
    hindcastTrajectory,
    forecastTrajectory,
    vessels: processedVessels,
    marineProtectedAreasNearby: raw.marineProtectedAreasNearby,
  };
}

export const INCIDENT_CASE_STUDIES: IncidentCaseStudy[] = [
  buildCaseStudy({
    id: 'INC-2026-ARABIAN-01',
    name: 'Arabian Sea / Mumbai High Offshore Discharge',
    region: 'Western Continental Shelf, India (EEZ)',
    zoneType: 'Offshore Energy Corridor & Deepwater Shipping Lane',
    location: { lat: 19.1245, lon: 71.3582 },
    timestamp: '2026-08-25T05:30:00Z',
    description:
      'Sentinel-1 C-SAR IW mode acquisition identified an elongated low-backscatter dark slick (16.2 km²) 95 km west of Mumbai. Metocean drift hindcasting correlates backward 5.5 hours to a covert nighttime discharge window near an international tanker transit corridor.',
    hoursAgoSpill: 5.5,
    satellite: {
      satelliteName: 'Sentinel-1A',
      sensorType: 'C-Band Synthetic Aperture Radar (SAR)',
      acquisitionTime: '2026-08-25T05:30:00Z',
      orbitPass: 'Descending',
      polarization: 'VV + VH',
      incidenceAngleDeg: 34.2,
      resolutionMeters: 10,
      sceneId: 'S1A_IW_GRDH_1SDV_20260825T053000_039821_04BE12',
      rawImageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80',
      processedMaskUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
      swathPolygon: [
        [19.45, 71.05],
        [19.45, 71.75],
        [18.8, 71.65],
        [18.8, 70.95],
      ],
    },
    geometry: {
      areaKm2: 16.2,
      perimeterKm: 38.4,
      lengthKm: 18.5,
      widthKm: 1.2,
      orientationDeg: 62.0, // North-East elongation
      aspectRatio: 15.4,
      centroid: { lat: 19.1245, lon: 71.3582 },
      estimatedVolumeM3: 486.0,
      estimatedVolumeBarrels: 3057,
      bonnCode: 'Bonn-3 (Metallic - 5.0-50 µm)',
      averageThicknessMicrons: 30.0,
      weatheringState: 'Weathered Slick (4-12h)',
      dampingRatioDb: 8.4,
      polygon: [
        [19.062, 71.245],
        [19.088, 71.295],
        [19.125, 71.36],
        [19.155, 71.425],
        [19.178, 71.48],
        [19.168, 71.488],
        [19.138, 71.428],
        [19.105, 71.355],
        [19.072, 71.288],
        [19.048, 71.238],
      ],
    },
    metocean: {
      windSpeedKts: 13.5,
      windDirDeg: 245.0, // From WSW
      currentSpeedKts: 0.95,
      currentDirDeg: 55.0, // Towards NE
      waveHeightM: 1.4,
      seaSurfaceTempC: 28.5,
      leewayFactor: 0.03,
      coriolisAngleDeg: 15.0,
      stokesDriftKts: 0.18,
    },
    rawVessels: [
      {
        mmsi: '538008912',
        imo: '9482156',
        name: 'MT OCEANIC TITAN',
        callSign: 'V7AB8',
        flag: 'Marshall Islands',
        flagCode: 'MH',
        vesselType: 'Crude Oil Tanker',
        lengthM: 333,
        widthM: 60,
        deadweightTonnage: 318000,
        initialDraughtM: 20.8,
        recordedDraughtM: 20.1,
        draughtChangeM: -0.7,
        destination: 'SIKKA (IN)',
        eta: '2026-08-26 14:00',
        darkAisGap: true,
        darkAisDurationMin: 42,
        historyPings: [
          { timestamp: '2026-08-24T22:30:00Z', lat: 18.88, lon: 70.92, sog: 14.8, cog: 61.5, heading: 62, navStatus: 'Underway using engine' },
          { timestamp: '2026-08-24T23:30:00Z', lat: 18.98, lon: 71.1, sog: 14.2, cog: 62.0, heading: 62, navStatus: 'Underway using engine' },
          { timestamp: '2026-08-25T00:00:00Z', lat: 19.035, lon: 71.2, sog: 6.4, cog: 63.5, heading: 64, isSpeedAnomaly: true, navStatus: 'Underway using engine' },
          // AIS Blackout gap from 00:00 to 00:42 UTC
          { timestamp: '2026-08-25T00:45:00Z', lat: 19.11, lon: 71.34, sog: 7.1, cog: 62.0, heading: 62, isSpeedAnomaly: true, navStatus: 'Underway using engine' },
          { timestamp: '2026-08-25T01:45:00Z', lat: 19.22, lon: 71.55, sog: 14.6, cog: 61.8, heading: 62, navStatus: 'Underway using engine' },
          { timestamp: '2026-08-25T03:30:00Z', lat: 19.45, lon: 71.98, sog: 15.0, cog: 62.0, heading: 62, navStatus: 'Underway using engine' },
          { timestamp: '2026-08-25T05:30:00Z', lat: 19.72, lon: 72.48, sog: 14.9, cog: 61.5, heading: 61, navStatus: 'Underway using engine' },
        ],
      },
      {
        mmsi: '419001452',
        imo: '9314488',
        name: 'MV GANGA EXPRESS',
        callSign: 'ATGY',
        flag: 'India',
        flagCode: 'IN',
        vesselType: 'Container Ship',
        lengthM: 260,
        widthM: 32,
        deadweightTonnage: 54000,
        initialDraughtM: 11.5,
        recordedDraughtM: 11.5,
        draughtChangeM: 0.0,
        destination: 'JNPT MUMBAI',
        eta: '2026-08-25 09:00',
        darkAisGap: false,
        historyPings: [
          { timestamp: '2026-08-24T22:30:00Z', lat: 18.75, lon: 71.4, sog: 18.2, cog: 42.0, heading: 42, navStatus: 'Underway' },
          { timestamp: '2026-08-25T00:00:00Z', lat: 18.98, lon: 71.65, sog: 18.0, cog: 41.5, heading: 41, navStatus: 'Underway' },
          { timestamp: '2026-08-25T02:00:00Z', lat: 19.28, lon: 71.95, sog: 17.8, cog: 42.0, heading: 42, navStatus: 'Underway' },
          { timestamp: '2026-08-25T05:30:00Z', lat: 19.65, lon: 72.35, sog: 17.5, cog: 43.0, heading: 43, navStatus: 'Underway' },
        ],
      },
      {
        mmsi: '636019874',
        imo: '9783210',
        name: 'MT PACIFIC BREEZE',
        callSign: 'D5XY2',
        flag: 'Liberia',
        flagCode: 'LR',
        vesselType: 'Product Tanker',
        lengthM: 183,
        widthM: 28,
        deadweightTonnage: 47000,
        initialDraughtM: 9.8,
        recordedDraughtM: 9.8,
        draughtChangeM: 0.0,
        destination: 'COLOMBO',
        eta: '2026-08-27 18:00',
        darkAisGap: false,
        historyPings: [
          { timestamp: '2026-08-24T23:00:00Z', lat: 19.65, lon: 71.1, sog: 13.5, cog: 165.0, heading: 165, navStatus: 'Underway' },
          { timestamp: '2026-08-25T00:00:00Z', lat: 19.45, lon: 71.18, sog: 13.4, cog: 164.0, heading: 164, navStatus: 'Underway' },
          { timestamp: '2026-08-25T02:00:00Z', lat: 19.05, lon: 71.32, sog: 13.6, cog: 165.0, heading: 165, navStatus: 'Underway' },
          { timestamp: '2026-08-25T05:30:00Z', lat: 18.35, lon: 71.55, sog: 13.5, cog: 165.0, heading: 165, navStatus: 'Underway' },
        ],
      },
      {
        mmsi: '419882310',
        imo: '0000000',
        name: 'SAMUDRA RATNA 4',
        callSign: 'INSR4',
        flag: 'India',
        flagCode: 'IN',
        vesselType: 'Fishing Vessel',
        lengthM: 28,
        widthM: 7,
        deadweightTonnage: 180,
        initialDraughtM: 2.8,
        recordedDraughtM: 2.8,
        draughtChangeM: 0.0,
        destination: 'FISHING GROUNDS',
        eta: '2026-08-25 12:00',
        darkAisGap: false,
        historyPings: [
          { timestamp: '2026-08-24T22:00:00Z', lat: 19.02, lon: 71.55, sog: 4.2, cog: 280.0, heading: 280, navStatus: 'Engaged in fishing' },
          { timestamp: '2026-08-25T00:00:00Z', lat: 19.04, lon: 71.5, sog: 3.8, cog: 295.0, heading: 295, navStatus: 'Engaged in fishing' },
          { timestamp: '2026-08-25T03:00:00Z', lat: 19.08, lon: 71.42, sog: 4.5, cog: 310.0, heading: 310, navStatus: 'Engaged in fishing' },
          { timestamp: '2026-08-25T05:30:00Z', lat: 19.12, lon: 71.35, sog: 4.1, cog: 285.0, heading: 285, navStatus: 'Engaged in fishing' },
        ],
      },
    ],
    marineProtectedAreasNearby: [
      { name: 'Thane Creek Flamingo Sanctuary Coastline', distanceKm: 88, impactEtaHours: 36 },
      { name: 'Malvan Marine Sanctuary', distanceKm: 240, impactEtaHours: 92 },
    ],
  }),

  buildCaseStudy({
    id: 'INC-2026-MALACCA-02',
    name: 'Strait of Malacca Illegal Tank Washing Bilge Slick',
    region: 'Malacca Strait Traffic Separation Scheme (TSS)',
    zoneType: 'High Density Chokepoint & International Maritime Strait',
    location: { lat: 2.4512, lon: 101.8845 },
    timestamp: '2026-08-25T08:15:00Z',
    description:
      'Sentinel-1 SAR C-band detection revealed a continuous 22 km ribbon slick aligned exactly with south-bound TSS channel. Hindcast trajectory isolated the spill origin 6.8 hours prior, pinpointing a chemical tanker that engaged in unpermitted slop tank washings.',
    hoursAgoSpill: 6.8,
    satellite: {
      satelliteName: 'Sentinel-1B',
      sensorType: 'C-Band Synthetic Aperture Radar (SAR)',
      acquisitionTime: '2026-08-25T08:15:00Z',
      orbitPass: 'Ascending',
      polarization: 'VV + VH',
      incidenceAngleDeg: 38.6,
      resolutionMeters: 10,
      sceneId: 'S1B_IW_GRDH_1SDV_20260825T081500_041289_05AF33',
      rawImageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
      processedMaskUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
      swathPolygon: [
        [2.8, 101.5],
        [2.8, 102.2],
        [2.1, 102.1],
        [2.1, 101.4],
      ],
    },
    geometry: {
      areaKm2: 12.8,
      perimeterKm: 46.2,
      lengthKm: 22.4,
      widthKm: 0.65,
      orientationDeg: 135.0, // SE direction along strait
      aspectRatio: 34.4,
      centroid: { lat: 2.4512, lon: 101.8845 },
      estimatedVolumeM3: 320.0,
      estimatedVolumeBarrels: 2012,
      bonnCode: 'Bonn-4 (Discontinuous True Color - 50-200 µm)',
      averageThicknessMicrons: 65.0,
      weatheringState: 'Weathered Slick (4-12h)',
      dampingRatioDb: 9.1,
      polygon: [
        [2.52, 101.81],
        [2.48, 101.85],
        [2.45, 101.89],
        [2.41, 101.93],
        [2.37, 101.97],
        [2.365, 101.96],
        [2.405, 101.92],
        [2.445, 101.88],
        [2.475, 101.84],
        [2.515, 101.8],
      ],
    },
    metocean: {
      windSpeedKts: 9.0,
      windDirDeg: 210.0,
      currentSpeedKts: 1.4,
      currentDirDeg: 125.0, // Strong SE tidal stream
      waveHeightM: 0.8,
      seaSurfaceTempC: 29.8,
      leewayFactor: 0.03,
      coriolisAngleDeg: 5.0,
      stokesDriftKts: 0.12,
    },
    rawVessels: [
      {
        mmsi: '352001449',
        imo: '9654123',
        name: 'MT CHEM SUNSHINE',
        callSign: '3EAB9',
        flag: 'Panama',
        flagCode: 'PA',
        vesselType: 'Chemical Carrier',
        lengthM: 180,
        widthM: 28,
        deadweightTonnage: 37000,
        initialDraughtM: 9.2,
        recordedDraughtM: 8.7,
        draughtChangeM: -0.5,
        destination: 'SINGAPORE',
        eta: '2026-08-25 18:00',
        darkAisGap: true,
        darkAisDurationMin: 55,
        historyPings: [
          { timestamp: '2026-08-25T00:30:00Z', lat: 2.65, lon: 101.68, sog: 13.8, cog: 134.5, heading: 135, navStatus: 'Underway' },
          { timestamp: '2026-08-25T01:15:00Z', lat: 2.58, lon: 101.75, sog: 5.8, cog: 136.0, heading: 136, isSpeedAnomaly: true, navStatus: 'Underway' },
          // AIS Gap
          { timestamp: '2026-08-25T02:10:00Z', lat: 2.49, lon: 101.84, sog: 6.2, cog: 135.0, heading: 135, isSpeedAnomaly: true, navStatus: 'Underway' },
          { timestamp: '2026-08-25T03:30:00Z', lat: 2.38, lon: 101.96, sog: 13.5, cog: 134.0, heading: 134, navStatus: 'Underway' },
          { timestamp: '2026-08-25T08:15:00Z', lat: 1.95, lon: 102.45, sog: 14.1, cog: 133.5, heading: 134, navStatus: 'Underway' },
        ],
      },
      {
        mmsi: '211884000',
        imo: '9801124',
        name: 'EVER LEADER',
        callSign: 'DLAK',
        flag: 'Germany',
        flagCode: 'DE',
        vesselType: 'Container Ship',
        lengthM: 366,
        widthM: 51,
        deadweightTonnage: 145000,
        initialDraughtM: 14.2,
        recordedDraughtM: 14.2,
        draughtChangeM: 0.0,
        destination: 'PORT KLANG',
        eta: '2026-08-25 14:00',
        darkAisGap: false,
        historyPings: [
          { timestamp: '2026-08-25T01:00:00Z', lat: 2.35, lon: 102.05, sog: 19.5, cog: 314.0, heading: 314, navStatus: 'Underway' },
          { timestamp: '2026-08-25T03:00:00Z', lat: 2.58, lon: 101.78, sog: 19.2, cog: 315.0, heading: 315, navStatus: 'Underway' },
          { timestamp: '2026-08-25T08:15:00Z', lat: 2.95, lon: 101.35, sog: 16.0, cog: 320.0, heading: 320, navStatus: 'Underway' },
        ],
      },
      {
        mmsi: '563009821',
        imo: '9512345',
        name: 'KAPAL RAJA 9',
        callSign: '9MVB',
        flag: 'Malaysia',
        flagCode: 'MY',
        vesselType: 'Tug / Supply Vessel',
        lengthM: 54,
        widthM: 12,
        deadweightTonnage: 1200,
        initialDraughtM: 4.1,
        recordedDraughtM: 4.1,
        draughtChangeM: 0.0,
        destination: 'MELAKA PORT',
        eta: '2026-08-25 10:00',
        darkAisGap: false,
        historyPings: [
          { timestamp: '2026-08-25T01:00:00Z', lat: 2.22, lon: 102.15, sog: 8.5, cog: 120.0, heading: 120, navStatus: 'Underway' },
          { timestamp: '2026-08-25T04:00:00Z', lat: 2.15, lon: 102.25, sog: 8.2, cog: 118.0, heading: 118, navStatus: 'Underway' },
          { timestamp: '2026-08-25T08:15:00Z', lat: 2.18, lon: 102.24, sog: 0.1, cog: 0, heading: 90, navStatus: 'Moored' },
        ],
      },
    ],
    marineProtectedAreasNearby: [
      { name: 'Tanjung Tuan Coastal Marine Reserve', distanceKm: 28, impactEtaHours: 14 },
    ],
  }),

  buildCaseStudy({
    id: 'INC-2026-MANNAR-03',
    name: 'Gulf of Mannar Heavy Fuel Oil Leak & Coral Hazard',
    region: 'Gulf of Mannar Biosphere Reserve, India/Sri Lanka',
    zoneType: 'Ecologically Sensitive Marine Biosphere & International Route',
    location: { lat: 8.9214, lon: 78.8512 },
    timestamp: '2026-08-25T11:45:00Z',
    description:
      'Multi-spectral EO (Sentinel-2) and SAR imagery confirmed a thick hydrocarbon patch (Bonn-4 true color) drifting towards the coral reefs of Tuticorin. AIS reconstruction identified a dry bulk carrier with oily bilge separator failure.',
    hoursAgoSpill: 4.2,
    satellite: {
      satelliteName: 'Sentinel-2A',
      sensorType: 'Hybrid SAR/EO',
      acquisitionTime: '2026-08-25T11:45:00Z',
      orbitPass: 'Descending',
      polarization: 'VV',
      incidenceAngleDeg: 28.5,
      resolutionMeters: 10,
      sceneId: 'S2A_MSIL2A_20260825T114500_N0500_R098_T44PMT',
      rawImageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
      processedMaskUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80',
      swathPolygon: [
        [9.2, 78.6],
        [9.2, 79.2],
        [8.6, 79.1],
        [8.6, 78.5],
      ],
    },
    geometry: {
      areaKm2: 8.9,
      perimeterKm: 24.5,
      lengthKm: 11.2,
      widthKm: 0.95,
      orientationDeg: 45.0,
      aspectRatio: 11.8,
      centroid: { lat: 8.9214, lon: 78.8512 },
      estimatedVolumeM3: 650.0,
      estimatedVolumeBarrels: 4088,
      bonnCode: 'Bonn-4 (Discontinuous True Color - 50-200 µm)',
      averageThicknessMicrons: 90.0,
      weatheringState: 'Fresh Discharge (<4h)',
      dampingRatioDb: 7.6,
      polygon: [
        [8.88, 78.8],
        [8.91, 78.83],
        [8.94, 78.87],
        [8.96, 78.91],
        [8.955, 78.915],
        [8.925, 78.875],
        [8.895, 78.835],
        [8.875, 78.805],
      ],
    },
    metocean: {
      windSpeedKts: 16.0,
      windDirDeg: 220.0,
      currentSpeedKts: 0.8,
      currentDirDeg: 35.0,
      waveHeightM: 1.6,
      seaSurfaceTempC: 29.2,
      leewayFactor: 0.03,
      coriolisAngleDeg: 12.0,
      stokesDriftKts: 0.22,
    },
    rawVessels: [
      {
        mmsi: '636014478',
        imo: '9519822',
        name: 'MV CORAL TRADER',
        callSign: 'ELTX9',
        flag: 'Liberia',
        flagCode: 'LR',
        vesselType: 'Bulk Carrier',
        lengthM: 225,
        widthM: 32,
        deadweightTonnage: 75000,
        initialDraughtM: 13.8,
        recordedDraughtM: 13.4,
        draughtChangeM: -0.4,
        destination: 'TUTICORIN (VOC PORT)',
        eta: '2026-08-25 16:00',
        darkAisGap: true,
        darkAisDurationMin: 35,
        historyPings: [
          { timestamp: '2026-08-25T06:00:00Z', lat: 8.75, lon: 78.65, sog: 13.2, cog: 44.5, heading: 45, navStatus: 'Underway' },
          { timestamp: '2026-08-25T07:30:00Z', lat: 8.85, lon: 78.77, sog: 5.1, cog: 46.0, heading: 46, isSpeedAnomaly: true, navStatus: 'Underway' },
          { timestamp: '2026-08-25T08:15:00Z', lat: 8.91, lon: 78.84, sog: 5.5, cog: 45.0, heading: 45, isSpeedAnomaly: true, navStatus: 'Underway' },
          { timestamp: '2026-08-25T09:30:00Z', lat: 9.02, lon: 78.96, sog: 13.0, cog: 44.0, heading: 44, navStatus: 'Underway' },
          { timestamp: '2026-08-25T11:45:00Z', lat: 9.18, lon: 79.15, sog: 12.8, cog: 45.0, heading: 45, navStatus: 'Underway' },
        ],
      },
      {
        mmsi: '419002999',
        imo: '9456123',
        name: 'ICGS VAJRA',
        callSign: 'ATVR',
        flag: 'India',
        flagCode: 'IN',
        vesselType: 'Tug / Supply Vessel',
        lengthM: 98,
        widthM: 15,
        deadweightTonnage: 2100,
        initialDraughtM: 3.8,
        recordedDraughtM: 3.8,
        draughtChangeM: 0.0,
        destination: 'COASTAL PATROL',
        eta: '2026-08-25 18:00',
        darkAisGap: false,
        historyPings: [
          { timestamp: '2026-08-25T06:00:00Z', lat: 8.6, lon: 78.9, sog: 15.0, cog: 340.0, heading: 340, navStatus: 'Underway' },
          { timestamp: '2026-08-25T08:00:00Z', lat: 8.8, lon: 78.82, sog: 16.0, cog: 345.0, heading: 345, navStatus: 'Underway' },
          { timestamp: '2026-08-25T11:45:00Z', lat: 9.1, lon: 78.75, sog: 14.5, cog: 350.0, heading: 350, navStatus: 'Underway' },
        ],
      },
    ],
    marineProtectedAreasNearby: [
      { name: 'Gulf of Mannar National Marine Coral Park', distanceKm: 18.5, impactEtaHours: 9.2 },
      { name: 'Kurusadai Island Seagrass Beds', distanceKm: 26.0, impactEtaHours: 14.0 },
    ],
  }),
];

export const mockIncidents = INCIDENT_CASE_STUDIES;

