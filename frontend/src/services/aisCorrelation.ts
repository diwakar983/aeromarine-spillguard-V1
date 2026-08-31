/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AisVessel, AisPing, GeoPoint, OilSpillGeometry, VesselCategory } from '../types';
import { haversineDistanceKm } from './driftModel';

export interface CorrelationParams {
  hindcastOrigin: {
    position: GeoPoint;
    estimatedReleaseTime: string;
    confidenceRadiusKm: number;
  };
  spillGeometry: OilSpillGeometry;
  vessels: any[];
  timeWindowHours?: number; // Search corridor window (default ±3 hours)
}

/**
 * Vessel Type base risk weighting (Max 20 pts)
 */
export function getVesselTypeRiskScore(type: VesselCategory): number {
  switch (type) {
    case 'Crude Oil Tanker':
      return 20;
    case 'Product Tanker':
      return 18;
    case 'Chemical Carrier':
      return 17;
    case 'Container Ship':
      return 12; // Heavy fuel oil bunker risk
    case 'Bulk Carrier':
      return 11;
    case 'General Cargo':
      return 8;
    case 'Tug / Supply Vessel':
      return 4;
    case 'Fishing Vessel':
      return 2;
    default:
      return 5;
  }
}

/**
 * Normalizes angle difference between two bearings to 0-90 degrees (undirected axis alignment)
 */
export function getAngularDifference(angle1: number, angle2: number): number {
  let diff = Math.abs(angle1 - angle2) % 360;
  if (diff > 180) diff = 360 - diff;
  // Slick elongation is bidirectional (0° is same axis as 180°)
  if (diff > 90) diff = 180 - diff;
  return diff;
}

/**
 * Evaluates and scores all vessels against hindcast origin & slick parameters
 */
export function evaluateVesselAttributions(params: CorrelationParams): AisVessel[] {
  const { hindcastOrigin, spillGeometry, vessels } = params;
  if (!vessels || !Array.isArray(vessels)) return [];

  const originTime = hindcastOrigin?.estimatedReleaseTime ? new Date(hindcastOrigin.estimatedReleaseTime).getTime() : Date.now();
  const originPos = hindcastOrigin?.position || { lat: 19.12, lon: 71.35 };
  const originConfidenceRadius = Number(hindcastOrigin?.confidenceRadiusKm || 2.5);
  const slickOrientation = Number(spillGeometry?.orientationDeg || 0);

  return vessels.map((vessel) => {
    let minDistanceKm = Infinity;
    let closestPingTime = '';
    let closestPingCourse = 0;
    let closestPingSpeed = 0;
    let hasSpeedAnomaly = false;
    let hasDarkGap = false;
    let darkGapDurationMin = 0;
    const anomalies: string[] = [];

    // Analyze pings safely
    const rawPings = Array.isArray(vessel?.historyPings) ? vessel.historyPings : [];
    const sortedPings = [...rawPings].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    for (let i = 0; i < sortedPings.length; i++) {
      const ping = sortedPings[i];
      const pingTime = new Date(ping.timestamp).getTime();
      const dist = haversineDistanceKm(
        { lat: ping.lat, lon: ping.lon },
        originPos
      );

      if (dist < minDistanceKm) {
        minDistanceKm = dist;
        closestPingTime = ping.timestamp;
        closestPingCourse = ping.cog || 0;
        closestPingSpeed = ping.sog || 0;
      }

      // Check for AIS gap (if interval between consecutive pings > 25 mins)
      if (i > 0) {
        const prevPing = sortedPings[i - 1];
        const gapMin = (pingTime - new Date(prevPing.timestamp).getTime()) / (60 * 1000);
        if (gapMin > 25) {
          // Check if gap occurred near the origin time
          const midGapTime = (pingTime + new Date(prevPing.timestamp).getTime()) / 2;
          const timeDiffHours = Math.abs(midGapTime - originTime) / (3600 * 1000);
          if (timeDiffHours < 4) {
            hasDarkGap = true;
            darkGapDurationMin = Math.max(darkGapDurationMin, Math.round(gapMin));
          }
        }
      }

      // Check for speed throttling anomaly (normal cruising speed > 12 kts dropping to 3-7 kts)
      if (ping.isSpeedAnomaly || (ping.sog >= 3 && ping.sog <= 7.5 && (vessel.vesselType || '').includes('Tanker'))) {
        hasSpeedAnomaly = true;
      }
    }

    // 1. Proximity Score (Max 35 pts)
    const effectiveDist = Math.max(0, minDistanceKm === Infinity ? 25 : minDistanceKm);
    let proximityScore = 0;
    if (effectiveDist <= originConfidenceRadius) {
      proximityScore = 35;
    } else if (effectiveDist <= 5) {
      proximityScore = 35 * Math.exp(-(effectiveDist - originConfidenceRadius) / 3);
    } else if (effectiveDist <= 15) {
      proximityScore = 15 * Math.exp(-(effectiveDist - 5) / 8);
    } else {
      proximityScore = Math.max(0, 5 - effectiveDist * 0.2);
    }
    proximityScore = Math.round(Math.min(35, Math.max(0, proximityScore)));

    // 2. Trajectory & Heading Alignment Score (Max 25 pts)
    const angleDiff = getAngularDifference(closestPingCourse, slickOrientation);
    let trajectoryScore = 0;
    if (angleDiff <= 8) {
      trajectoryScore = 25;
    } else if (angleDiff <= 20) {
      trajectoryScore = 25 - (angleDiff - 8) * 0.9;
    } else if (angleDiff <= 45) {
      trajectoryScore = 14 - (angleDiff - 20) * 0.4;
    } else {
      trajectoryScore = Math.max(0, 4 - (angleDiff - 45) * 0.1);
    }
    trajectoryScore = Math.round(Math.min(25, Math.max(0, trajectoryScore)));

    // 3. Vessel Type Risk (Max 20 pts)
    const vesselTypeScore = getVesselTypeRiskScore(vessel.vesselType || 'General Cargo');

    // 4. Behavioral Anomaly Score (Max 20 pts)
    let behaviorScore = 0;
    if (hasSpeedAnomaly) {
      behaviorScore += 8;
      anomalies.push(`Throttling anomaly: Speed reduced to ${closestPingSpeed.toFixed(1)} kts during origin window.`);
    }

    if (hasDarkGap || vessel.darkAisGap) {
      behaviorScore += 10;
      const duration = darkGapDurationMin || vessel.darkAisDurationMin || 40;
      anomalies.push(`AIS Dark Gap: Transponder blackout detected for ${duration} min coinciding with spill release window.`);
    }

    if ((vessel.draughtChangeM ?? 0) < -0.3) {
      behaviorScore += 6;
      anomalies.push(`Draught loss of ${Math.abs(vessel.draughtChangeM).toFixed(2)}m recorded.`);
    }

    // Check night discharge window
    const originHourUtc = new Date(originTime).getUTCHours();
    if (originHourUtc >= 20 || originHourUtc <= 4) {
      behaviorScore += 3;
      anomalies.push(`Covert timing: Discharge window occurred under nautical darkness (${originHourUtc}:00 UTC).`);
    }

    behaviorScore = Math.round(Math.min(20, Math.max(0, behaviorScore)));

    // Total Attribution Score (0-100)
    const totalScore = Math.min(100, Math.max(0, proximityScore + trajectoryScore + vesselTypeScore + behaviorScore));

    let confidenceTier: AisVessel['confidenceTier'] = 'EXONERATED / IRRELEVANT';
    if (totalScore >= 75) {
      confidenceTier = 'HIGH CULPRIT (PRIORITY 1)';
    } else if (totalScore >= 50) {
      confidenceTier = 'SUSPECT (PRIORITY 2)';
    } else if (totalScore >= 25) {
      confidenceTier = 'LOW PROBABILITY';
    }

    return {
      ...vessel,
      closestDistanceKm: parseFloat(minDistanceKm.toFixed(2)),
      closestTimestamp: closestPingTime,
      courseDeviationDeg: Math.round(angleDiff),
      attributionScore: totalScore,
      confidenceTier,
      scores: {
        proximityScore,
        trajectoryAlignmentScore: trajectoryScore,
        vesselTypeRiskScore: vesselTypeScore,
        behaviorAnomalyScore: behaviorScore,
      },
      anomalies: anomalies.length > 0 ? anomalies : ['No critical behavioral anomalies flagged.'],
      darkAisGap: hasDarkGap || vessel.darkAisGap,
      darkAisDurationMin: darkGapDurationMin || vessel.darkAisDurationMin,
    };
  }).sort((a, b) => b.attributionScore - a.attributionScore);
}
