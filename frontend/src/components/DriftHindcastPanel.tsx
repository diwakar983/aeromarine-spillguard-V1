/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Wind,
  Navigation,
  Compass,
  RotateCcw,
  TrendingUp,
  Sliders,
  ShieldCheck,
  RefreshCw,
  Radio,
  Waves,
  Thermometer,
  CloudRain,
  CheckCircle2,
  Cpu,
} from 'lucide-react';
import { IncidentCaseStudy, MetoceanConditions, LiveMetoceanData, DriftTrajectoryStep } from '../types';
import { fetchLiveMetocean, convertLiveMetoceanToConditions } from '../services/liveMetoceanService';
import { timeService, TimeZoneMode } from '../services/timeService';

interface DriftHindcastPanelProps {
  incident: IncidentCaseStudy;
  onUpdateMetocean?: (metocean: MetoceanConditions) => void;
  selectedHindcastStep?: DriftTrajectoryStep | null;
  onSelectHindcastStep?: (step: DriftTrajectoryStep, options?: { jumpToMap?: boolean }) => void;
}

export const DriftHindcastPanel: React.FC<DriftHindcastPanelProps> = ({
  incident,
  onUpdateMetocean,
  selectedHindcastStep,
  onSelectHindcastStep,
}) => {
  const defaultMetocean: MetoceanConditions = {
    windSpeedKts: 14.5,
    windDirDeg: 245,
    currentSpeedKts: 0.85,
    currentDirDeg: 45,
    waveHeightM: 1.4,
    seaSurfaceTempC: 28.4,
    leewayFactor: 0.03,
    coriolisAngleDeg: 15,
    stokesDriftKts: 0.17,
  };

  const [metocean, setMetocean] = useState<MetoceanConditions>(incident?.metocean || defaultMetocean);
  const [liveMetocean, setLiveMetocean] = useState<LiveMetoceanData | null>(null);
  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(false);
  const [autoSyncLive, setAutoSyncLive] = useState<boolean>(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>('');
  const [tzMode, setTzMode] = useState<TimeZoneMode>(() => timeService.getTimeZoneMode());

  useEffect(() => {
    return timeService.subscribe((mode) => setTzMode(mode));
  }, []);

  // Sync state when incident changes
  useEffect(() => {
    if (incident?.metocean) {
      setMetocean(incident.metocean);
    }
  }, [incident?.id, incident?.metocean]);

  // Function to load real-time oceanic wind, current, SST & waves
  const loadLiveMetoceanData = async () => {
    setIsLoadingLive(true);
    const coords = incident?.location || incident?.geometry?.centroid || { lat: 19.12, lon: 71.35 };
    const data = await fetchLiveMetocean(coords.lat, coords.lon);
    if (data) {
      setLiveMetocean(data);
      setLastSyncTime(new Date().toLocaleTimeString());
      if (autoSyncLive) {
        const liveCond = convertLiveMetoceanToConditions(data);
        setMetocean(liveCond);
        if (onUpdateMetocean) onUpdateMetocean(liveCond);
      }
    }
    setIsLoadingLive(false);
  };

  // Initial and periodic fetch of live data
  useEffect(() => {
    loadLiveMetoceanData();
    const interval = setInterval(() => {
      if (autoSyncLive) {
        loadLiveMetoceanData();
      }
    }, 10000); // 10s auto-refresh
    return () => clearInterval(interval);
  }, [incident?.location?.lat, incident?.location?.lon, autoSyncLive]);

  const hindcastSteps = incident?.hindcastTrajectory || [];
  const forecastSteps = incident?.forecastTrajectory || [];

  const handleSliderChange = (key: keyof MetoceanConditions, val: number) => {
    setAutoSyncLive(false); // Switch to manual override mode when user manipulates sliders
    const updated = { ...metocean, [key]: val };
    setMetocean(updated);
    if (onUpdateMetocean) onUpdateMetocean(updated);
  };

  const handleApplyLiveMetocean = () => {
    if (liveMetocean) {
      setAutoSyncLive(true);
      const liveCond = convertLiveMetoceanToConditions(liveMetocean);
      setMetocean(liveCond);
      if (onUpdateMetocean) onUpdateMetocean(liveCond);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1750px] w-full mx-auto text-slate-300 select-none">
      {/* Header with Live Telemetry Status Bar */}
      <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-4 shadow-soft flex flex-col md:flex-row items-start md:items-center justify-between gap-3 transition-all duration-200">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-orange-950/80 text-orange-300 border border-orange-800/60 shadow-sm">
              MODULE B: HYDRODYNAMIC DRIFT HINDCAST & FORECAST
            </span>
            <span className="text-[11px] text-slate-400 font-mono">Runge-Kutta 2D Numerical Leeway Model</span>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-sm ${
              autoSyncLive
                ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-700/80'
                : 'bg-amber-950/90 text-amber-300 border border-amber-700/80'
            }`}>
              <Radio className={`w-3 h-3 ${autoSyncLive ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
              {autoSyncLive ? 'LIVE METOCEAN STREAMING' : 'MANUAL SCENARIO OVERRIDE'}
            </span>
          </div>
          <h2 className="text-base font-bold text-white tracking-tight mt-1 font-mono uppercase">
            Metocean Drift Simulation & Origin Hindcast Engine
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl font-sans mt-0.5">
            Advection vectors combining real-time 10m surface winds (3% leeway with Coriolis deflection) and Copernicus/HYCOM hydrodynamic surface currents.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadLiveMetoceanData}
            disabled={isLoadingLive}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1B2530] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-mono text-cyan-300 transition-all duration-200 shadow-sm hover:scale-105 active:scale-95 disabled:opacity-50"
            title="Refresh live ocean weather telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLive ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{isLoadingLive ? 'Polling API...' : 'Fetch Live Data'}</span>
          </button>

          <div className="text-right font-mono text-xs border-l border-white/[0.08] pl-3">
            <div className="text-slate-400 text-[10px] uppercase">Net Drift Speed</div>
            <div className="text-base font-bold text-cyan-300 font-mono">
              {(metocean.currentSpeedKts + metocean.windSpeedKts * metocean.leewayFactor).toFixed(2)} kts
            </div>
          </div>
        </div>
      </div>

      {/* Live Ocean Metocean Real-Time Card */}
      {isLoadingLive ? (
        <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-3 shadow-soft space-y-2">
          <div className="h-4 w-1/3 skeleton-tactical"></div>
          <div className="h-3 w-full skeleton-tactical"></div>
        </div>
      ) : liveMetocean ? (
        <div className="bg-[#0B1118] border border-cyan-900/50 rounded-[14px] p-3 shadow-soft flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
              <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span>LIVE SENSORS ({incident.location?.lat.toFixed(2)}°N, {incident.location?.lon.toFixed(2)}°E):</span>
            </div>
            <span className="text-slate-400 text-[11px] flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-cyan-400" />
              Wind: <strong className="text-white">{liveMetocean.windSpeedKts} kts @ {liveMetocean.windDirDeg}°</strong> (Gusts {liveMetocean.windGustKts} kts)
            </span>
            <span className="text-slate-400 text-[11px] flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5 text-blue-400" />
              Current: <strong className="text-white">{liveMetocean.currentSpeedKts} kts @ {liveMetocean.currentDirDeg}°</strong>
            </span>
            <span className="text-slate-400 text-[11px] flex items-center gap-1">
              <Waves className="w-3.5 h-3.5 text-emerald-400" />
              Swell: <strong className="text-white">{liveMetocean.waveHeightM}m / {liveMetocean.wavePeriodSec}s</strong>
            </span>
            <span className="text-slate-400 text-[11px] flex items-center gap-1">
              <Thermometer className="w-3.5 h-3.5 text-amber-400" />
              SST: <strong className="text-white">{liveMetocean.seaSurfaceTempC}°C</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!autoSyncLive && (
              <button
                onClick={handleApplyLiveMetocean}
                className="px-3 py-1 rounded-full bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-700/80 text-[11px] font-mono font-bold flex items-center gap-1 transition"
              >
                <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                Re-sync Live Feed
              </button>
            )}
            <span className="text-[10px] text-slate-500">
              Synced: {lastSyncTime || 'Just now'}
            </span>
          </div>
        </div>
      ) : null}

      {/* Grid: Metocean Controls (4 Cols) & Hindcast/Forecast Tables (8 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Sensitivity Controls & Formula Details (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-4 shadow-soft space-y-3.5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
              <h3 className="text-xs font-bold text-white flex items-center gap-1.5 font-mono uppercase">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                Metocean Parameters & Tuning
              </h3>
              <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/80 px-2 py-0.5 rounded-full border border-cyan-800/60 font-semibold">
                {autoSyncLive ? 'Live Synchronized' : 'Manual Tuning'}
              </span>
            </div>

            {/* Wind Speed */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300 flex items-center gap-1.5 text-[11px]">
                  <Wind className="w-3.5 h-3.5 text-cyan-400" />
                  10m Surface Wind Speed:
                </span>
                <span className="text-cyan-300 font-bold text-xs">{metocean.windSpeedKts} kts</span>
              </div>
              <input
                type="range"
                min={2}
                max={35}
                step={0.5}
                value={metocean.windSpeedKts}
                onChange={(e) => handleSliderChange('windSpeedKts', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-[#0B1118] rounded-full appearance-none cursor-pointer accent-cyan-500"
              />
            </div>

            {/* Wind Direction */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300 flex items-center gap-1.5 text-[11px]">
                  <Compass className="w-3.5 h-3.5 text-cyan-400" />
                  Wind Direction (From):
                </span>
                <span className="text-cyan-300 font-bold text-xs">{metocean.windDirDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                step={1}
                value={metocean.windDirDeg}
                onChange={(e) => handleSliderChange('windDirDeg', parseInt(e.target.value))}
                className="w-full h-1.5 bg-[#0B1118] rounded-full appearance-none cursor-pointer accent-cyan-500"
              />
            </div>

            {/* Ocean Current Speed */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300 flex items-center gap-1.5 text-[11px]">
                  <Navigation className="w-3.5 h-3.5 text-blue-400" />
                  Ocean Current Speed:
                </span>
                <span className="text-blue-300 font-bold text-xs">{metocean.currentSpeedKts} kts</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={3.5}
                step={0.05}
                value={metocean.currentSpeedKts}
                onChange={(e) => handleSliderChange('currentSpeedKts', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-[#0B1118] rounded-full appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            {/* Current Direction */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300 flex items-center gap-1.5 text-[11px]">
                  <Compass className="w-3.5 h-3.5 text-blue-400" />
                  Current Direction (Towards):
                </span>
                <span className="text-blue-300 font-bold text-xs">{metocean.currentDirDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                step={1}
                value={metocean.currentDirDeg}
                onChange={(e) => handleSliderChange('currentDirDeg', parseInt(e.target.value))}
                className="w-full h-1.5 bg-[#0B1118] rounded-full appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            {/* Leeway Factor */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300 text-[11px]">Wind Leeway Factor (α):</span>
                <span className="text-white font-bold text-xs">{(metocean.leewayFactor * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={0.01}
                max={0.05}
                step={0.005}
                value={metocean.leewayFactor}
                onChange={(e) => handleSliderChange('leewayFactor', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-[#0B1118] rounded-full appearance-none cursor-pointer accent-slate-400"
              />
            </div>

            {/* Drift Formula Card */}
            <div className="bg-[#0B1118] p-3 rounded-[12px] border border-white/[0.08] space-y-1 font-mono text-[10px] text-slate-300">
              <div className="text-cyan-400 font-bold">Drift Vector Equation:</div>
              <div className="text-slate-400 text-[10px]">
                U_drift = U_curr + α · R(θ_coriolis) · U_wind + U_stokes
              </div>
              <div className="text-[9px] text-slate-500">
                Uncertainty expansion: σ(t) = σ₀ + β · √t (km)
              </div>
            </div>
          </div>

          {/* Marine Protected Area Coastal Alert */}
          {incident.marineProtectedAreasNearby && incident.marineProtectedAreasNearby.length > 0 && (
            <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-4 shadow-soft space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5 text-emerald-400 font-bold font-mono text-[11px]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Sensitive Marine Protected Areas (MPA)
                </span>
              </div>
              <div className="space-y-2">
                {incident.marineProtectedAreasNearby.map((mpa, mIdx) => (
                  <div key={mIdx} className="bg-[#0B1118] p-2.5 rounded-[12px] border border-white/[0.08] space-y-1">
                    <div className="font-bold text-white flex justify-between text-xs font-mono">
                      <span>{mpa.name}</span>
                      <span className="text-amber-400">ETA: {mpa.impactEtaHours}h</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 flex justify-between">
                      <span>Direct Distance: <strong className="text-slate-200">{mpa.distanceKm} km</strong></span>
                      <span className="text-emerald-400">Containment Alert Dispatched</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Backward Hindcast & Forward Forecast Tables (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Backward Hindcast Path Table */}
          <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] shadow-soft overflow-hidden">
            <div className="p-3.5 bg-[#0B1118] border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="text-xs font-bold text-orange-400 flex items-center gap-1.5 font-mono uppercase">
                <RotateCcw className="w-3.5 h-3.5" />
                Backward Hindcast Trajectory (Tracing to Origin)
              </h3>
              <span className="text-[10px] font-mono text-orange-300 bg-orange-950/80 px-2.5 py-0.5 rounded-full border border-orange-800/60 font-semibold">
                Spill Origin: T - {incident?.hindcastOrigin?.hoursAgo ?? 5.5}h
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse font-mono">
                <thead>
                  <tr className="bg-[#0B1118] text-slate-400 border-b border-white/[0.08] text-[10px] uppercase">
                    <th className="py-2.5 px-3.5">Time Offset</th>
                    <th className="py-2.5 px-3.5">
                      <button
                        onClick={() => timeService.toggleTimeZoneMode()}
                        className="flex items-center gap-1 font-mono uppercase text-slate-300 hover:text-cyan-300"
                        title="Click to toggle timezone (IST / UTC)"
                      >
                        Timestamp ({tzMode})
                      </button>
                    </th>
                    <th className="py-2.5 px-3.5">Position (Lat, Lon)</th>
                    <th className="py-2.5 px-3.5">Drift Speed</th>
                    <th className="py-2.5 px-3.5">Error Radius (±σ)</th>
                    <th className="py-2.5 px-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-sans">
                  {hindcastSteps.map((step, idx) => {
                    const isOrigin = Math.abs(step.hoursOffset + (incident?.hindcastOrigin?.hoursAgo ?? 5.5)) < 0.3;
                    const isSelected = selectedHindcastStep
                      ? Math.abs(selectedHindcastStep.hoursOffset - step.hoursOffset) < 0.1
                      : false;
                    return (
                      <tr
                        key={idx}
                        onClick={() => onSelectHindcastStep?.(step, { jumpToMap: true })}
                        className={`group transition-all duration-200 cursor-pointer ${
                          isSelected
                            ? 'bg-orange-950/60 font-semibold border-l-4 border-orange-400 ring-1 ring-orange-500/40 text-white'
                            : isOrigin
                            ? 'bg-orange-950/30 font-semibold hover:bg-orange-900/40'
                            : 'hover:bg-white/[0.04]'
                        }`}
                        title="Click to zoom map to this event, move timeline scrubber, and highlight slick polygon"
                      >
                        <td className="py-2.5 px-3.5 font-mono text-orange-300 text-[11px] flex items-center gap-1.5">
                          {isSelected ? (
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
                          ) : isOrigin ? (
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                          ) : null}
                          <span>{step.hoursOffset === 0 ? 'T₀ (Observed)' : `T - ${Math.abs(step.hoursOffset).toFixed(1)}h`}</span>
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-300 text-[11px] font-mono">
                          {timeService.formatTimeOnly(step.timestamp, tzMode)}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-200 text-[11px]">
                          {step.position.lat.toFixed(4)}°N, {step.position.lon.toFixed(4)}°E
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-cyan-400 text-[11px]">
                          {step.driftSpeedKts.toFixed(2)} kts
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-amber-400 text-[11px]">
                          ±{step.uncertaintyRadiusKm.toFixed(2)} km
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isOrigin && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold font-mono bg-orange-600 text-white shadow-sm">
                                ★ ORIGIN SPILL
                              </span>
                            )}
                            <span
                              className={`text-[9px] font-mono px-2 py-0.5 rounded-full transition-all duration-200 ${
                                isSelected
                                  ? 'bg-amber-400 text-slate-950 font-bold shadow'
                                  : 'text-cyan-400 bg-cyan-950/70 border border-cyan-800/60 group-hover:bg-cyan-900 group-hover:text-cyan-200'
                              }`}
                            >
                              {isSelected ? 'ACTIVE ON MAP' : 'FLY TO MAP ➔'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Forward 24h Forecast Path Table */}
          <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] shadow-soft overflow-hidden">
            <div className="p-3.5 bg-[#0B1118] border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="text-xs font-bold text-cyan-400 flex items-center gap-1.5 font-mono uppercase">
                <TrendingUp className="w-3.5 h-3.5" />
                Forward Forecast Horizon (+24h Disaster Prediction)
              </h3>
              <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/80 px-2.5 py-0.5 rounded-full border border-cyan-800/60 font-semibold">
                Hourly Simulation
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse font-mono">
                <thead>
                  <tr className="bg-[#0B1118] text-slate-400 border-b border-white/[0.08] text-[10px] uppercase">
                    <th className="py-2.5 px-3.5">Horizon</th>
                    <th className="py-2.5 px-3.5">
                      <button
                        onClick={() => timeService.toggleTimeZoneMode()}
                        className="flex items-center gap-1 font-mono uppercase text-slate-300 hover:text-cyan-300"
                        title="Click to toggle timezone (IST / UTC)"
                      >
                        Timestamp ({tzMode})
                      </button>
                    </th>
                    <th className="py-2.5 px-3.5">Projected Coordinates</th>
                    <th className="py-2.5 px-3.5">Vol Remaining (Weathering)</th>
                    <th className="py-2.5 px-3.5 text-right">Plume Uncertainty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-sans">
                  {forecastSteps
                    .filter((_, idx) => idx % 2 === 0)
                    .map((step, idx) => (
                      <tr key={idx} className="transition-all duration-200 hover:bg-white/[0.04]">
                        <td className="py-2.5 px-3.5 font-mono text-cyan-300 text-[11px]">
                          +{step.hoursOffset.toFixed(0)} Hours
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-300 text-[11px] font-mono">
                          {timeService.formatDateTime(step.timestamp, tzMode, { showZoneBadge: false })}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-200 text-[11px]">
                          {step.position.lat.toFixed(4)}°N, {step.position.lon.toFixed(4)}°E
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-amber-300 text-[11px]">
                          ~{step.weatheringVolumeRemainingPct.toFixed(0)}% ({((step.weatheringVolumeRemainingPct / 100) * (incident?.geometry?.estimatedVolumeBarrels ?? 3400)).toFixed(0)} bbl)
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-slate-400 text-[11px]">
                          ±{step.uncertaintyRadiusKm.toFixed(2)} km
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

