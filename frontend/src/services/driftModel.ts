/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GeoPoint, MetoceanConditions, DriftTrajectoryStep } from '../types';

// Convert knots to meters per second
const KTS_TO_MS = 0.514444;
// Earth radius in km
const EARTH_RADIUS_KM = 6371;

/**
 * Calculates a new Lat/Lon given starting point, bearing in degrees, and distance in km
 */
export function destinationPoint(start: GeoPoint, bearingDeg: number, distanceKm: number): GeoPoint {
  const safeLat = typeof start?.lat === 'number' && !isNaN(start.lat) ? start.lat : 19.12;
  const safeLon = typeof start?.lon === 'number' && !isNaN(start.lon) ? start.lon : 71.35;
  const safeBearing = typeof bearingDeg === 'number' && !isNaN(bearingDeg) ? bearingDeg : 0;
  const safeDist = typeof distanceKm === 'number' && !isNaN(distanceKm) ? distanceKm : 0;

  const δ = safeDist / EARTH_RADIUS_KM;
  const θ = (safeBearing * Math.PI) / 180;
  const φ1 = (safeLat * Math.PI) / 180;
  const λ1 = (safeLon * Math.PI) / 180;

  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
  const λ2 = λ1 + Math.atan2(
    Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
    Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2)
  );

  const resLat = (φ2 * 180) / Math.PI;
  const resLon = (λ2 * 180) / Math.PI;

  return {
    lat: isNaN(resLat) ? safeLat : resLat,
    lon: isNaN(resLon) ? safeLon : resLon,
  };
}

/**
 * Haversine formula for distance between two points in kilometers
 */
export function haversineDistanceKm(p1: GeoPoint, p2: GeoPoint): number {
  const safeP1 = {
    lat: typeof p1?.lat === 'number' && !isNaN(p1.lat) ? p1.lat : 19.12,
    lon: typeof p1?.lon === 'number' && !isNaN(p1.lon) ? p1.lon : 71.35,
  };
  const safeP2 = {
    lat: typeof p2?.lat === 'number' && !isNaN(p2.lat) ? p2.lat : 19.12,
    lon: typeof p2?.lon === 'number' && !isNaN(p2.lon) ? p2.lon : 71.35,
  };

  const dLat = ((safeP2.lat - safeP1.lat) * Math.PI) / 180;
  const dLon = ((safeP2.lon - safeP1.lon) * Math.PI) / 180;
  const lat1 = (safeP1.lat * Math.PI) / 180;
  const lat2 = (safeP2.lat * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const dist = EARTH_RADIUS_KM * c;
  return isNaN(dist) ? 0 : dist;
}

/**
 * Computes the 2D drift vector (u: East, v: North) in knots from metocean parameters
 */
export function computeDriftVector(metocean: MetoceanConditions): { u: number; v: number; speedKts: number; courseDeg: number } {
  const safeCurrentDir = Number(metocean?.currentDirDeg || 0);
  const safeCurrentSpeed = Number(metocean?.currentSpeedKts || 0);
  const safeWindDir = Number(metocean?.windDirDeg || 0);
  const safeWindSpeed = Number(metocean?.windSpeedKts || 0);
  const safeCoriolis = Number(metocean?.coriolisAngleDeg || 15);
  const safeLeeway = Number(metocean?.leewayFactor || 0.03);
  const safeStokes = Number(metocean?.stokesDriftKts || 0);

  // Current vector (oceanographic: towards currentDirDeg)
  const currentRad = (safeCurrentDir * Math.PI) / 180;
  const u_curr = safeCurrentSpeed * Math.sin(currentRad);
  const v_curr = safeCurrentSpeed * Math.cos(currentRad);

  // Wind vector (meteorological: from windDirDeg -> blows towards windDirDeg + 180)
  const windBlowingTo = (safeWindDir + 180 + safeCoriolis) % 360;
  const windRad = (windBlowingTo * Math.PI) / 180;
  const windLeewaySpeed = safeWindSpeed * safeLeeway;
  const u_wind = windLeewaySpeed * Math.sin(windRad);
  const v_wind = windLeewaySpeed * Math.cos(windRad);

  // Stokes drift (aligned with wind)
  const u_stokes = safeStokes * Math.sin(windRad);
  const v_stokes = safeStokes * Math.cos(windRad);

  // Total drift components
  const u_total = u_curr + u_wind + u_stokes;
  const v_total = v_curr + v_wind + v_stokes;

  const speedKts = Math.sqrt(u_total * u_total + v_total * v_total);
  let courseDeg = (Math.atan2(u_total, v_total) * 180) / Math.PI;
  if (courseDeg < 0) courseDeg += 360;

  return {
    u: isNaN(u_total) ? 0 : u_total,
    v: isNaN(v_total) ? 0 : v_total,
    speedKts: isNaN(speedKts) ? 1.0 : speedKts,
    courseDeg: isNaN(courseDeg) ? 0 : courseDeg,
  };
}

/**
 * Generates Hindcast Trajectory (Stepping backward from t0)
 */
export function computeHindcastTrajectory(
  originPoint: GeoPoint,
  satAcquisitionIso: string,
  metocean: MetoceanConditions,
  hoursBackward: number = 8,
  stepMinutes: number = 60
): DriftTrajectoryStep[] {
  const steps: DriftTrajectoryStep[] = [];
  const satTime = (satAcquisitionIso ? new Date(satAcquisitionIso) : new Date()).getTime();
  const drift = computeDriftVector(metocean);

  // In hindcast, movement is OPPOSITE to drift direction
  const reverseBearing = (drift.courseDeg + 180) % 360;
  const safeOrigin: GeoPoint = {
    lat: typeof originPoint?.lat === 'number' && !isNaN(originPoint.lat) ? originPoint.lat : 19.12,
    lon: typeof originPoint?.lon === 'number' && !isNaN(originPoint.lon) ? originPoint.lon : 71.35,
  };
  let currentPos = { ...safeOrigin };

  const totalSteps = Math.floor(((hoursBackward || 8) * 60) / (stepMinutes || 60));

  for (let i = 0; i <= totalSteps; i++) {
    const hoursAgo = (i * stepMinutes) / 60;
    const stepTime = new Date(satTime - hoursAgo * 3600 * 1000).toISOString();

    // Distance drifted per step (knots * hours * 1.852 km/NM)
    const distanceKm = i === 0 ? 0 : (stepMinutes / 60) * drift.speedKts * 1.852;
    if (i > 0) {
      currentPos = destinationPoint(currentPos, reverseBearing, distanceKm);
    }

    // Uncertainty grows as we go further back in time (dispersion error cone)
    const uncertaintyRadiusKm = 0.4 + 0.35 * Math.sqrt(hoursAgo);

    steps.push({
      hoursOffset: -hoursAgo,
      timestamp: stepTime,
      position: { ...currentPos },
      uncertaintyRadiusKm,
      driftSpeedKts: drift.speedKts,
      advectionVector: { u: -drift.u, v: -drift.v },
      weatheringVolumeRemainingPct: Math.max(100 - hoursAgo * 3.5, 45),
    });
  }

  return steps;
}

/**
 * Generates Forecast Trajectory (Stepping forward from t0)
 */
export function computeForecastTrajectory(
  observedPoint: GeoPoint,
  satAcquisitionIso: string,
  metocean: MetoceanConditions,
  hoursForward: number = 24,
  stepMinutes: number = 60
): DriftTrajectoryStep[] {
  const steps: DriftTrajectoryStep[] = [];
  const satTime = (satAcquisitionIso ? new Date(satAcquisitionIso) : new Date()).getTime();
  const drift = computeDriftVector(metocean);

  const safeObserved: GeoPoint = {
    lat: typeof observedPoint?.lat === 'number' && !isNaN(observedPoint.lat) ? observedPoint.lat : 19.12,
    lon: typeof observedPoint?.lon === 'number' && !isNaN(observedPoint.lon) ? observedPoint.lon : 71.35,
  };
  let currentPos = { ...safeObserved };
  const totalSteps = Math.floor(((hoursForward || 24) * 60) / (stepMinutes || 60));

  for (let i = 0; i <= totalSteps; i++) {
    const hoursFuture = (i * stepMinutes) / 60;
    const stepTime = new Date(satTime + hoursFuture * 3600 * 1000).toISOString();

    const distanceKm = i === 0 ? 0 : (stepMinutes / 60) * drift.speedKts * 1.852;
    if (i > 0) {
      currentPos = destinationPoint(currentPos, drift.courseDeg, distanceKm);
    }

    // Uncertainty expands forward in time
    const uncertaintyRadiusKm = 0.5 + 0.45 * Math.sqrt(hoursFuture);

    steps.push({
      hoursOffset: hoursFuture,
      timestamp: stepTime,
      position: { ...currentPos },
      uncertaintyRadiusKm,
      driftSpeedKts: drift.speedKts,
      advectionVector: { u: drift.u, v: drift.v },
      weatheringVolumeRemainingPct: Math.max(100 - hoursFuture * 2.2, 20),
    });
  }

  return steps;
}

