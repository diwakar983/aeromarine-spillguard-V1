/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LiveMetoceanData, MetoceanConditions } from '../types';
import { authService } from './authService';
import { getApiUrl } from './apiConfig';

export async function fetchLiveMetocean(lat: number, lon: number): Promise<LiveMetoceanData | null> {
  try {
    const res = await fetch(getApiUrl(`/api/metocean/live?lat=${lat}&lon=${lon}`), {
      headers: authService.getAuthHeaders(),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.json();
    return body.data;
  } catch (err) {
    console.warn('Failed to fetch live metocean, utilizing fallback:', err);
    return null;
  }
}

export function convertLiveMetoceanToConditions(live: LiveMetoceanData): MetoceanConditions {
  const waveHeight = Number(live?.waveHeightM ?? 1.4);
  const safeWaveHeight = isNaN(waveHeight) ? 1.4 : waveHeight;

  return {
    windSpeedKts: Number(live?.windSpeedKts ?? 14.5),
    windDirDeg: Number(live?.windDirDeg ?? 245),
    currentSpeedKts: Number(live?.currentSpeedKts ?? 0.85),
    currentDirDeg: Number(live?.currentDirDeg ?? 45),
    waveHeightM: safeWaveHeight,
    seaSurfaceTempC: Number(live?.seaSurfaceTempC ?? 28.4),
    leewayFactor: 0.03, // 3% Leeway standard
    coriolisAngleDeg: 15, // 15° Right deflection in Northern Hemisphere
    stokesDriftKts: parseFloat((safeWaveHeight * 0.12).toFixed(2)),
  };
}
