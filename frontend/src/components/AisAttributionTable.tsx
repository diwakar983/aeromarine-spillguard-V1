/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Ship,
  AlertTriangle,
  CheckCircle,
  Filter,
  ArrowUpDown,
  FileSearch,
  Activity,
  Compass,
  Clock,
  Radio,
  Sparkles,
  ChevronRight,
  ExternalLink,
  Search,
  X,
  Shield,
  ShieldAlert,
  AlertOctagon,
  Info,
  Anchor,
  FileText,
  Navigation,
  Scale,
  Layers,
} from 'lucide-react';
import { IncidentCaseStudy, AisVessel } from '../types';
import { timeService, TimeZoneMode } from '../services/timeService';

interface AisAttributionTableProps {
  incident: IncidentCaseStudy;
  selectedVessel: AisVessel | null;
  onSelectVessel: (vessel: AisVessel | null) => void;
  onOpenForensicModal: () => void;
  onSwitchToLiveAis?: () => void;
}

export const AisAttributionTable: React.FC<AisAttributionTableProps> = ({
  incident,
  selectedVessel,
  onSelectVessel,
  onOpenForensicModal,
  onSwitchToLiveAis,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'culprits-only' | 'tankers-only' | 'dark-gaps'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspectedVessel, setInspectedVessel] = useState<AisVessel | null>(
    selectedVessel || incident.vessels[0] || null
  );
  const [tzMode, setTzMode] = useState<TimeZoneMode>(() => timeService.getTimeZoneMode());

  React.useEffect(() => {
    return timeService.subscribe((mode) => setTzMode(mode));
  }, []);

  const { vessels, hindcastOrigin, geometry } = incident;

  const filteredVessels = vessels.filter((v) => {
    const matchesFilter =
      filterMode === 'culprits-only'
        ? v.attributionScore >= 50
        : filterMode === 'tankers-only'
        ? v.vesselType.includes('Tanker') || v.vesselType.includes('Chemical')
        : filterMode === 'dark-gaps'
        ? v.darkAisGap
        : true;

    const matchesSearch =
      searchQuery.trim() === ''
        ? true
        : v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.mmsi.includes(searchQuery) ||
          v.imo.includes(searchQuery) ||
          v.flag.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.vesselType.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.callSign.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  // Helper to determine score color styling (restrained Green / Amber / Red)
  const getScoreTheme = (score: number) => {
    if (score >= 75) {
      return {
        text: 'text-rose-400',
        bg: 'bg-rose-500',
        badgeBg: 'bg-rose-950/80',
        badgeBorder: 'border-rose-800/70',
        badgeText: 'text-rose-300',
        glow: 'shadow-[0_0_10px_rgba(244,63,94,0.35)]',
      };
    }
    if (score >= 50) {
      return {
        text: 'text-amber-400',
        bg: 'bg-amber-500',
        badgeBg: 'bg-amber-950/80',
        badgeBorder: 'border-amber-800/70',
        badgeText: 'text-amber-300',
        glow: 'shadow-[0_0_10px_rgba(245,158,11,0.35)]',
      };
    }
    return {
      text: 'text-emerald-400',
      bg: 'bg-emerald-500',
      badgeBg: 'bg-emerald-950/80',
      badgeBorder: 'border-emerald-800/70',
      badgeText: 'text-emerald-300',
      glow: 'shadow-[0_0_10px_rgba(16,185,129,0.35)]',
    };
  };

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1750px] w-full mx-auto text-slate-300">
      {/* Header Context Banner */}
      <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-950/80 text-rose-300 border border-rose-800/60 shadow-sm flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
              MODULE C: AIS SPATIO-TEMPORAL CORRELATION & ATTRIBUTION
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              Origin Window: <strong className="text-white">{new Date(hindcastOrigin.estimatedReleaseTime).toUTCString().slice(17, 22)} UTC</strong>
            </span>
            <span className="text-[11px] text-cyan-400 font-mono">
              Search Corridor: <strong className="text-cyan-300">±15 km / ±3.0h</strong>
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight mt-1.5 font-heading uppercase">
            AIS Traffic Forensic Correlation Engine
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl mt-1 leading-relaxed">
            Reconstructed historical Automatic Identification System (AIS) vessel trajectories correlated against hydrodynamic hindcast dispersion origin. Evaluates multi-variable forensic scores based on trajectory alignment, proximity, kinematic speed throttling, and transponder blackout anomalies.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {onSwitchToLiveAis && (
            <button
              onClick={onSwitchToLiveAis}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1B2530] hover:bg-white/[0.08] text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold shadow-soft transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>Live AIS Stream</span>
            </button>
          )}

          <button
            onClick={onOpenForensicModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 text-xs font-mono font-bold shadow-[0_0_16px_rgba(6,182,212,0.4)] transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <Sparkles className="w-4 h-4 text-slate-950" />
            <span>Generate Legal Dossier</span>
          </button>
        </div>
      </div>

      {/* Main Investigation Workspace: Vessel Roster (7 Cols) & Modular Intelligence Panel (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: AIS Suspect Roster Cards (7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] shadow-[0_8px_32px_rgba(0,0,0,0.5)] overflow-hidden">
            {/* Search & Filter Toolbar */}
            <div className="p-3 bg-[#0B1118]/90 border-b border-white/[0.08] flex items-center justify-between flex-wrap gap-2.5 text-xs font-mono">
              {/* Search Field */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by Vessel Name, IMO, MMSI, Flag..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 bg-[#121A23] border border-white/[0.08] focus:border-cyan-500/60 rounded-full text-xs text-slate-200 placeholder-slate-500 focus:outline-none transition font-mono"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setFilterMode('all')}
                  className={`px-3 py-1 rounded-full text-[10px] font-mono transition-all duration-200 flex items-center gap-1.5 ${
                    filterMode === 'all'
                      ? 'bg-[#1B2530] text-white border border-cyan-500/50 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>All</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-[#121A23] text-slate-400">
                    {vessels.length}
                  </span>
                </button>

                <button
                  onClick={() => setFilterMode('culprits-only')}
                  className={`px-3 py-1 rounded-full text-[10px] font-mono transition-all duration-200 flex items-center gap-1.5 ${
                    filterMode === 'culprits-only'
                      ? 'bg-rose-950/90 text-rose-300 border border-rose-600 font-bold shadow-[0_0_10px_rgba(244,63,94,0.3)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>High Suspects</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-rose-950 text-rose-300">
                    {vessels.filter((v) => v.attributionScore >= 50).length}
                  </span>
                </button>

                <button
                  onClick={() => setFilterMode('tankers-only')}
                  className={`px-3 py-1 rounded-full text-[10px] font-mono transition-all duration-200 flex items-center gap-1.5 ${
                    filterMode === 'tankers-only'
                      ? 'bg-cyan-950/90 text-cyan-300 border border-cyan-600 font-bold shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>Tankers</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-cyan-950 text-cyan-300">
                    {vessels.filter((v) => v.vesselType.includes('Tanker') || v.vesselType.includes('Chemical')).length}
                  </span>
                </button>

                <button
                  onClick={() => setFilterMode('dark-gaps')}
                  className={`px-3 py-1 rounded-full text-[10px] font-mono transition-all duration-200 flex items-center gap-1.5 ${
                    filterMode === 'dark-gaps'
                      ? 'bg-amber-950/90 text-amber-300 border border-amber-600 font-bold shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>Dark AIS Gaps</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-950 text-amber-300">
                    {vessels.filter((v) => v.darkAisGap).length}
                  </span>
                </button>
              </div>
            </div>

            {/* Candidate Vessel Cards List */}
            <div className="divide-y divide-white/[0.04] max-h-[640px] overflow-y-auto">
              {filteredVessels.length === 0 ? (
                /* Operational Empty State */
                <div className="p-10 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#1B2530] border border-white/[0.08] flex items-center justify-center mx-auto text-slate-400">
                    <FileSearch className="w-5 h-5 text-slate-400" />
                  </div>
                  <h4 className="text-sm font-bold text-white font-mono">No Correlated AIS Transponders in Corridor</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    No vessels match the current search or filter criteria within the ±15km space-time search corridor.
                  </p>
                  <button
                    onClick={() => {
                      setFilterMode('all');
                      setSearchQuery('');
                    }}
                    className="mt-2 px-3 py-1 bg-[#1B2530] hover:bg-white/[0.08] text-cyan-300 border border-cyan-500/40 rounded-full text-xs font-mono transition"
                  >
                    Reset Roster Filters
                  </button>
                </div>
              ) : (
                filteredVessels.map((vessel, idx) => {
                  const isSelected = inspectedVessel?.mmsi === vessel.mmsi;
                  const isTop1 = idx === 0 && filterMode === 'all';
                  const theme = getScoreTheme(vessel.attributionScore);
                  const lastPing = vessel.historyPings[vessel.historyPings.length - 1];

                  return (
                    <div
                      key={vessel.mmsi}
                      onClick={() => {
                        setInspectedVessel(vessel);
                        onSelectVessel(vessel);
                      }}
                      className={`p-3.5 cursor-pointer transition-all duration-200 select-none group ${
                        isSelected
                          ? 'bg-[#1B2530] border-l-4 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)] ring-1 ring-inset ring-cyan-500/40'
                          : inspectedVessel !== null
                          ? 'opacity-80 hover:opacity-100 hover:bg-[#1B2530]/60'
                          : 'hover:bg-[#1B2530]/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        {/* Left: Rank, Silhouette, Identity & Flag */}
                        <div className="flex items-start gap-3 min-w-0">
                          {/* Rank Badge */}
                          <div
                            className={`w-7 h-7 rounded-[10px] text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${
                              vessel.attributionScore >= 75
                                ? 'bg-rose-600 text-white shadow-[0_0_10px_rgba(244,63,94,0.6)]'
                                : vessel.attributionScore >= 50
                                ? 'bg-amber-600 text-white shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                                : 'bg-[#1B2530] text-slate-300 border border-white/[0.08]'
                            }`}
                          >
                            #{idx + 1}
                          </div>

                          {/* Ship Silhouette & Identifiers */}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white font-mono text-sm tracking-tight group-hover:text-cyan-300 transition-colors">
                                {vessel.name}
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#0B1118] text-slate-300 border border-white/[0.08]">
                                {vessel.flag}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                {vessel.vesselType}
                              </span>
                            </div>

                            <div className="text-[10px] font-mono text-slate-400 flex items-center gap-3 mt-1">
                              <span>IMO: <strong className="text-slate-300">{vessel.imo}</strong></span>
                              <span>•</span>
                              <span>MMSI: <strong className="text-slate-300">{vessel.mmsi}</strong></span>
                              <span>•</span>
                              <span>Call: <strong className="text-slate-300">{vessel.callSign}</strong></span>
                            </div>
                          </div>
                        </div>

                        {/* Right: Suspicion Score & Confidence Tier */}
                        <div className="text-right shrink-0 font-mono">
                          <div className="flex items-baseline justify-end gap-1">
                            <span className={`text-base font-bold ${theme.text}`}>
                              {vessel.attributionScore}
                            </span>
                            <span className="text-[10px] text-slate-500">/100</span>
                          </div>
                          <span className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded-full border ${theme.badgeBg} ${theme.badgeBorder} ${theme.badgeText}`}>
                            {vessel.confidenceTier.split(' ')[0]}
                          </span>
                        </div>
                      </div>

                      {/* Horizontal Confidence Bar */}
                      <div className="mt-2.5 space-y-1">
                        <div className="w-full bg-[#0B1118] h-1.5 rounded-full overflow-hidden border border-white/[0.04]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${theme.bg}`}
                            style={{ width: `${vessel.attributionScore}%` }}
                          />
                        </div>
                      </div>

                      {/* Kinematic Telemetry Snippet & Anomaly Tags */}
                      <div className="mt-2 pt-2 border-t border-white/[0.04] flex items-center justify-between flex-wrap gap-2 text-[10px] font-mono text-slate-400">
                        <div className="flex items-center gap-3">
                          <div>
                            Dist to Origin: <strong className="text-white">{vessel.closestDistanceKm} km</strong>
                          </div>
                          <div>
                            Align: <strong className="text-white">±{vessel.courseDeviationDeg}°</strong>
                          </div>
                          {lastPing && (
                            <div className="hidden sm:block">
                              SOG: <strong className="text-cyan-300">{lastPing.sog.toFixed(1)} kts</strong>
                            </div>
                          )}
                        </div>

                        {/* Anomaly Badges */}
                        <div className="flex items-center gap-1">
                          {vessel.darkAisGap && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-amber-950/80 text-amber-300 border border-amber-700/60 font-semibold">
                              Dark AIS Gap
                            </span>
                          )}
                          {vessel.anomalies.some((a) => a.toLowerCase().includes('throttling')) && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-rose-950/80 text-rose-300 border border-rose-700/60 font-semibold">
                              Throttling Drop
                            </span>
                          )}
                          {vessel.draughtChangeM < -0.3 && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-blue-950/80 text-blue-300 border border-blue-700/60 font-semibold">
                              ΔDraft -{Math.abs(vessel.draughtChangeM)}m
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Detailed Forensic Dossier & Intelligence Modules (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          {inspectedVessel ? (
            <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-4 shadow-[0_8px_32px_rgba(0,0,0,0.5)] space-y-3.5">
              {/* Intelligence Dossier Header */}
              <div className="flex items-start justify-between border-b border-white/[0.08] pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-white font-heading tracking-tight">{inspectedVessel.name}</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#1B2530] text-slate-300 border border-white/[0.08] font-semibold">
                      {inspectedVessel.flag}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-1">
                    IMO: <strong className="text-slate-300">{inspectedVessel.imo}</strong> | MMSI: <strong className="text-slate-300">{inspectedVessel.mmsi}</strong> | Call: <strong className="text-slate-300">{inspectedVessel.callSign}</strong>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">Suspicion Index</div>
                  <div className="text-xl font-bold font-mono text-rose-400 leading-tight">
                    {inspectedVessel.attributionScore}<span className="text-xs text-slate-500">/100</span>
                  </div>
                  <span className="text-[9px] font-mono uppercase text-slate-400 font-semibold">
                    {inspectedVessel.confidenceTier.split(' ')[0]}
                  </span>
                </div>
              </div>

              {/* Module 1: Multi-Factor Forensic Attribution Breakdown */}
              <div className="bg-[#0B1118] p-3 rounded-[14px] border border-white/[0.08] space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
                  <span className="font-bold text-slate-200 text-[10px] uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-cyan-400" />
                    Multi-Factor Forensic Attribution
                  </span>
                  <span className="text-[9px] font-mono text-cyan-400 bg-cyan-950/70 px-1.5 py-0.5 rounded border border-cyan-800/60 font-semibold">
                    WEIGHTED ALGORITHM
                  </span>
                </div>

                <div className="space-y-2 pt-1 font-mono">
                  {/* Factor 1: Proximity */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-slate-400 text-[10px]">
                      <span>1. Spatio-Temporal Proximity ({inspectedVessel.closestDistanceKm} km):</span>
                      <strong className="text-white">{inspectedVessel.scores.proximityScore} / 35 pts</strong>
                    </div>
                    <div className="w-full bg-[#1B2530] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-rose-500 h-full rounded-full"
                        style={{ width: `${(inspectedVessel.scores.proximityScore / 35) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Factor 2: Trajectory Alignment */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-slate-400 text-[10px]">
                      <span>2. Trajectory Alignment (Δ{inspectedVessel.courseDeviationDeg}°):</span>
                      <strong className="text-white">{inspectedVessel.scores.trajectoryAlignmentScore} / 25 pts</strong>
                    </div>
                    <div className="w-full bg-[#1B2530] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-cyan-500 h-full rounded-full"
                        style={{ width: `${(inspectedVessel.scores.trajectoryAlignmentScore / 25) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Factor 3: Vessel Type Risk */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-slate-400 text-[10px]">
                      <span>3. Vessel Type Risk ({inspectedVessel.vesselType}):</span>
                      <strong className="text-white">{inspectedVessel.scores.vesselTypeRiskScore} / 20 pts</strong>
                    </div>
                    <div className="w-full bg-[#1B2530] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-500 h-full rounded-full"
                        style={{ width: `${(inspectedVessel.scores.vesselTypeRiskScore / 20) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Factor 4: Behavioral Anomalies */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-slate-400 text-[10px]">
                      <span>4. Behavioral Anomalies:</span>
                      <strong className="text-white">{inspectedVessel.scores.behaviorAnomalyScore} / 20 pts</strong>
                    </div>
                    <div className="w-full bg-[#1B2530] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-purple-500 h-full rounded-full"
                        style={{ width: `${(inspectedVessel.scores.behaviorAnomalyScore / 20) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Module 2: Kinematic Speed Over Ground (SOG) Throttling Profile Chart */}
              <div className="bg-[#0B1118] p-3 rounded-[14px] border border-white/[0.08] space-y-2 font-mono">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" />
                    SOG Speed Profile vs Corridor Time (knots)
                  </span>
                  <span className="text-rose-400 text-[10px] font-bold bg-rose-950/80 px-1.5 py-0.5 rounded border border-rose-800/60">
                    DISCHARGE DROP DETECTED
                  </span>
                </div>

                <div className="h-16 w-full flex items-end gap-1.5 pt-2 px-1 border-b border-white/[0.08]">
                  {inspectedVessel.historyPings.map((ping, pIdx) => {
                    const isAnomaly = ping.isSpeedAnomaly || ping.sog < 8;
                    const heightPercent = (ping.sog / 20) * 100;
                    return (
                      <div key={pIdx} className="flex-1 flex flex-col items-center gap-0.5 h-full justify-end group cursor-default">
                        <div
                          className={`w-full rounded-t-[4px] transition-all duration-150 ${
                            isAnomaly
                              ? 'bg-rose-500 group-hover:bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.6)]'
                              : 'bg-cyan-600 group-hover:bg-cyan-400'
                          }`}
                          style={{ height: `${Math.max(10, heightPercent)}%` }}
                          title={`${timeService.formatTimeOnly(ping.timestamp, tzMode)} ${tzMode}: ${ping.sog.toFixed(1)} kts`}
                        />
                        <span className="text-[9px] font-mono text-slate-400">
                          {ping.sog.toFixed(0)}k
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 pt-0.5">
                  <span>Cruising (14.8 kts)</span>
                  <span className="text-rose-400 font-bold">Discharge (6.4 kts)</span>
                  <span>Departure (14.9 kts)</span>
                </div>
              </div>

              {/* Module 3: Operational Forensic Anomaly Log (Alert Cards with Indicators) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                    Forensic Anomaly Log
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {inspectedVessel.anomalies.length} Flagged
                  </span>
                </div>

                <div className="space-y-1.5">
                  {/* Dark AIS Alert Card */}
                  {inspectedVessel.darkAisGap && (
                    <div className="bg-[#0B1118] p-2.5 rounded-[12px] border-l-4 border-amber-500 border-y border-r border-white/[0.08] text-xs flex items-start gap-2.5 shadow-sm">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 font-mono">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-amber-300 text-[11px]">Dark AIS Transponder Disconnection</span>
                          <span className="text-[9px] text-amber-400 font-bold">CRITICAL</span>
                        </div>
                        <p className="text-[10px] text-slate-300 mt-0.5 leading-relaxed font-sans">
                          Vessel transponder stopped broadcasting for {inspectedVessel.darkAisDurationMin || 42} minutes while entering the hindcast origin ellipse.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Throttling Drop Alert Card */}
                  {inspectedVessel.anomalies.some((a) => a.toLowerCase().includes('throttling')) && (
                    <div className="bg-[#0B1118] p-2.5 rounded-[12px] border-l-4 border-rose-500 border-y border-r border-white/[0.08] text-xs flex items-start gap-2.5 shadow-sm">
                      <AlertOctagon className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 font-mono">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-rose-300 text-[11px]">Kinematic Throttling Drop</span>
                          <span className="text-[9px] text-rose-400 font-bold">HIGH RISK</span>
                        </div>
                        <p className="text-[10px] text-slate-300 mt-0.5 leading-relaxed font-sans">
                          Speed dropped abruptly from 14.8 to 6.4 knots at the spill origin, consistent with operational slop tank washing and bilge discharge.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Draught Change Alert Card */}
                  {inspectedVessel.draughtChangeM < -0.3 && (
                    <div className="bg-[#0B1118] p-2.5 rounded-[12px] border-l-4 border-blue-500 border-y border-r border-white/[0.08] text-xs flex items-start gap-2.5 shadow-sm">
                      <Info className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 font-mono">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-blue-300 text-[11px]">Hydrodynamic Draught Reduction</span>
                          <span className="text-[9px] text-blue-400 font-bold">MODERATE</span>
                        </div>
                        <p className="text-[10px] text-slate-300 mt-0.5 leading-relaxed font-sans">
                          Recorded dynamic draught reduced by {Math.abs(inspectedVessel.draughtChangeM)}m during passage, indicating loss of liquid cargo mass.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Standard anomaly entries */}
                  {inspectedVessel.anomalies
                    .filter((a) => !a.toLowerCase().includes('throttling') && !a.toLowerCase().includes('gap'))
                    .map((anom, aIdx) => (
                      <div
                        key={aIdx}
                        className="bg-[#0B1118] p-2.5 rounded-[12px] border-l-4 border-slate-500 border-y border-r border-white/[0.08] text-xs flex items-start gap-2.5 text-slate-300"
                      >
                        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="text-[11px] leading-relaxed font-mono">{anom}</span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Module 4: Vessel Specifications & Voyage Data */}
              <div className="grid grid-cols-2 gap-2 text-xs bg-[#0B1118] p-3 rounded-[14px] border border-white/[0.08] font-mono">
                <div>
                  <span className="text-slate-400 text-[10px]">Dimensions:</span>
                  <div className="text-slate-200 text-[11px] font-bold mt-0.5">{inspectedVessel.lengthM}m × {inspectedVessel.widthM}m</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px]">Deadweight:</span>
                  <div className="text-slate-200 text-[11px] font-bold mt-0.5">{inspectedVessel.deadweightTonnage.toLocaleString()} DWT</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px]">Recorded Draught:</span>
                  <div className="text-slate-200 text-[11px] font-bold mt-0.5">{inspectedVessel.recordedDraughtM}m ({inspectedVessel.draughtChangeM}m)</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px]">Destination:</span>
                  <div className="text-slate-200 truncate text-[11px] font-bold mt-0.5">{inspectedVessel.destination}</div>
                </div>
              </div>

              {/* Module 5: Actions / Open Full Dossier */}
              <button
                onClick={onOpenForensicModal}
                className="w-full mt-1 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-mono font-bold uppercase rounded-full flex items-center justify-center gap-2 transition-all duration-200 shadow-[0_0_16px_rgba(6,182,212,0.4)] hover:scale-[1.02] active:scale-[0.98]"
              >
                <Sparkles className="w-4 h-4 text-cyan-200" />
                <span>Open Complete Legal Forensic Dossier</span>
              </button>
            </div>
          ) : (
            /* Operational Empty State when no vessel is selected */
            <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-10 text-center space-y-2 shadow-soft">
              <div className="w-12 h-12 rounded-full bg-[#1B2530] border border-white/[0.08] flex items-center justify-center mx-auto text-slate-400">
                <Ship className="w-6 h-6 text-slate-400" />
              </div>
              <h4 className="text-sm font-bold text-white font-mono">No Vessel Selected</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto font-mono">
                Select a suspect vessel from the correlation roster to inspect full telemetry, kinematic anomalies, and multi-factor attribution breakdown.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

