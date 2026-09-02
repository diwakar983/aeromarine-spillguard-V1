/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface InterpolatedVesselState {
  lat: number;
  lon: number;
  cog: number;
  sog: number;
  inDarkGap: boolean;
}

/**
 * Continuous high-precision interpolation for AIS vessel tracks
 * Ensures 60 FPS smooth gliding motion without stepping or jumping frames.
 */
export function interpolateVesselPosition(
  pings: Array<{ timestamp: string; lat: number; lon: number; sog: number; cog: number; isSpeedAnomaly?: boolean }>,
  targetTimeMs: number
): InterpolatedVesselState {
  if (!pings || pings.length === 0) {
    return { lat: 0, lon: 0, cog: 0, sog: 0, inDarkGap: false };
  }

  if (pings.length === 1) {
    return {
      lat: pings[0].lat,
      lon: pings[0].lon,
      cog: pings[0].cog,
      sog: pings[0].sog,
      inDarkGap: false,
    };
  }

  const times = pings.map((p) => new Date(p.timestamp).getTime());

  // Before first recorded ping
  if (targetTimeMs <= times[0]) {
    return {
      lat: pings[0].lat,
      lon: pings[0].lon,
      cog: pings[0].cog,
      sog: pings[0].sog,
      inDarkGap: false,
    };
  }

  // After last recorded ping
  if (targetTimeMs >= times[times.length - 1]) {
    const last = pings[pings.length - 1];
    return {
      lat: last.lat,
      lon: last.lon,
      cog: last.cog,
      sog: last.sog,
      inDarkGap: false,
    };
  }

  // Binary search for ping interval
  let lo = 0;
  let hi = times.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= targetTimeMs) lo = mid;
    else hi = mid;
  }

  const p0 = pings[lo];
  const p1 = pings[hi];
  const t0 = times[lo];
  const t1 = times[hi];

  const frac = t1 === t0 ? 0 : (targetTimeMs - t0) / (t1 - t0);

  // Smooth linear lat/lon interpolation
  const lat = p0.lat + (p1.lat - p0.lat) * frac;
  const lon = p0.lon + (p1.lon - p0.lon) * frac;
  const sog = p0.sog + (p1.sog - p0.sog) * frac;

  // Shortest angular distance interpolation for COG
  let dCog = (p1.cog - p0.cog) % 360;
  if (dCog > 180) dCog -= 360;
  if (dCog < -180) dCog += 360;
  let cog = (p0.cog + dCog * frac + 360) % 360;

  // If ship is moving between different coordinates, compute direct track azimuth
  if (Math.abs(p1.lat - p0.lat) > 0.001 || Math.abs(p1.lon - p0.lon) > 0.001) {
    const dLat = (p1.lat - p0.lat) * 111.0;
    const dLon = (p1.lon - p0.lon) * 111.0 * Math.cos((lat * Math.PI) / 180);
    const trackHeading = (Math.atan2(dLon, dLat) * 180 / Math.PI + 360) % 360;
    cog = trackHeading;
  }

  // Dark gap detector (beacon off for > 35 minutes)
  const isDarkGap = (t1 - t0) > 35 * 60 * 1000 && frac > 0.05 && frac < 0.95;

  return { lat, lon, cog, sog, inDarkGap: isDarkGap };
}
