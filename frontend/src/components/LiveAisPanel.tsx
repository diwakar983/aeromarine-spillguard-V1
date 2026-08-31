/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  Ship,
  Compass,
  AlertTriangle,
  Activity,
  Filter,
  RefreshCw,
  Play,
  Pause,
  ExternalLink,
  Target,
  CheckCircle2,
  Terminal,
  ShieldAlert,
  Clock,
  Navigation,
  Globe,
  Layers,
  Sparkles,
  Search,
  X,
  Anchor,
  Info,
  AlertOctagon,
} from 'lucide-react';
import { LiveAisVessel, LiveAisNmeaPacket, LiveAisFeedState, IncidentCaseStudy } from '../types';
import { fetchLiveAisFeed, correlateLiveAisWithSpill, AIS_REGIONS } from '../services/liveAisService';

interface LiveAisPanelProps {
  incident: IncidentCaseStudy;
  onSelectVesselOnMap?: (vessel: LiveAisVessel) => void;
  onOpenForensicModal?: () => void;
}

export const LiveAisPanel: React.FC<LiveAisPanelProps> = ({
  incident,
  onSelectVesselOnMap,
  onOpenForensicModal,
}) => {
  const [feedState, setFeedState] = useState<LiveAisFeedState>({
    isConnected: true,
    isStreaming: true,
    totalVessels: 0,
    lastPacketTime: new Date().toISOString(),
    packetsPerSec: 12.5,
    region: 'all',
    vessels: [],
    recentNmeaPackets: [],
  });

  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [activeSubTab, setActiveSubTab] = useState<'fleet' | 'terminal' | 'corridor-alerts'>('fleet');
  const [selectedVessel, setSelectedVessel] = useState<LiveAisVessel | null>(null);
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [refreshIntervalSec, setRefreshIntervalSec] = useState<number>(3);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCorrelating, setIsCorrelating] = useState<boolean>(false);

  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Poll for Live AIS data
  const loadData = async () => {
    const data = await fetchLiveAisFeed({ region: selectedRegion });
    setFeedState(data);
    if (!selectedVessel && data.vessels.length > 0) {
      setSelectedVessel(data.vessels[0]);
    } else if (selectedVessel) {
      const updated = data.vessels.find((v) => v.mmsi === selectedVessel.mmsi);
      if (updated) setSelectedVessel(updated);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedRegion]);

  useEffect(() => {
    if (!isStreaming) return;
    const interval = setInterval(() => {
      loadData();
    }, refreshIntervalSec * 1000);
    return () => clearInterval(interval);
  }, [isStreaming, refreshIntervalSec, selectedRegion]);

  // Run live correlation with active spill
  const handleCorrelate = async () => {
    setIsCorrelating(true);
    try {
      const correlated = await correlateLiveAisWithSpill({
        spillLat: incident.geometry.centroid.lat,
        spillLon: incident.geometry.centroid.lon,
        originLat: incident.hindcastOrigin.position.lat,
        originLon: incident.hindcastOrigin.position.lon,
        orientationDeg: incident.geometry.orientationDeg,
      });
      if (correlated.length > 0) {
        setFeedState((prev) => ({
          ...prev,
          vessels: correlated,
        }));
        setSelectedVessel(correlated[0]);
      }
    } finally {
      setIsCorrelating(false);
    }
  };

  const filteredVessels = feedState.vessels.filter((v) => {
    const matchesCat =
      filterCategory === 'all'
        ? true
        : filterCategory === 'tankers'
        ? v.vesselType.includes('Tanker') || v.vesselType.includes('Chemical')
        : filterCategory === 'cargo'
        ? v.vesselType.includes('Cargo') || v.vesselType.includes('Container') || v.vesselType.includes('Bulk')
        : filterCategory === 'anomalies'
        ? v.isAnomaly || v.riskScore >= 60
        : true;

    const matchesSearch =
      searchQuery.trim() === ''
        ? true
        : v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.mmsi.includes(searchQuery) ||
          v.callSign.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.flag.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.destination.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCat && matchesSearch;
  });

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1750px] w-full mx-auto text-slate-300">
      {/* Live Stream Telemetry Header */}
      <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>LIVE SAT-AIS & TERRESTRIAL STREAM ACTIVE</span>
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              Frequency: <strong className="text-slate-300">161.975 / 162.025 MHz</strong> (VHF Ch 87B/88B)
            </span>
            <span className="text-[11px] text-cyan-400 font-mono">
              Receiver Latency: <strong className="text-cyan-300">~1.2s</strong>
            </span>
          </div>

          <h2 className="text-lg font-bold text-white tracking-tight font-heading uppercase">
            Live Satellite AIS Maritime Radar & Stream Receiver
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
            Real-time NMEA 0183 / AIVDM demodulation and live vessel kinematics across Indian EEZ and global choke points. Dynamic collision/spill corridor tracking against active Sentinel-1 SAR incident.
          </p>
        </div>

        {/* Live Controls */}
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            onClick={handleCorrelate}
            disabled={isCorrelating}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-mono font-bold rounded-full shadow-[0_0_16px_rgba(245,158,11,0.35)] transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50"
            title="Correlate live AIS vessel tracks with the active oil spill geometry"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            <span>{isCorrelating ? 'Correlating...' : 'Correlate with Spill'}</span>
          </button>

          <button
            onClick={() => setIsStreaming(!isStreaming)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-mono font-bold border transition-all duration-200 hover:scale-105 active:scale-95 ${
              isStreaming
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-600 hover:bg-emerald-900 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                : 'bg-[#1B2530] text-slate-300 border-white/[0.08] hover:bg-white/[0.08]'
            }`}
          >
            {isStreaming ? (
              <>
                <Pause className="w-3.5 h-3.5 text-emerald-400" />
                <span>Streaming</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-amber-400" />
                <span>Paused</span>
              </>
            )}
          </button>

          <button
            onClick={loadData}
            className="p-2 bg-[#1B2530] hover:bg-white/[0.08] text-slate-300 rounded-full border border-white/[0.08] transition-all duration-200 hover:scale-105 active:scale-95"
            title="Force refresh live AIS packets"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-Header Toolbar: Metrics & Region Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-[#121A23] border border-white/[0.08] p-3 rounded-[14px] flex items-center justify-between shadow-soft">
          <div className="flex items-center gap-2 text-slate-400">
            <Radio className="w-4 h-4 text-emerald-400" />
            <span>Packet Rate</span>
          </div>
          <span className="text-emerald-300 font-bold">{feedState.packetsPerSec} msg/s</span>
        </div>

        <div className="bg-[#121A23] border border-white/[0.08] p-3 rounded-[14px] flex items-center justify-between shadow-soft">
          <div className="flex items-center gap-2 text-slate-400">
            <Ship className="w-4 h-4 text-cyan-400" />
            <span>Tracked Fleet</span>
          </div>
          <span className="text-cyan-300 font-bold">{feedState.totalVessels} Vessels</span>
        </div>

        <div className="bg-[#121A23] border border-white/[0.08] p-3 rounded-[14px] flex items-center justify-between shadow-soft">
          <div className="flex items-center gap-2 text-slate-400">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Flagged Anomalies</span>
          </div>
          <span className="text-amber-300 font-bold">
            {feedState.vessels.filter((v) => v.isAnomaly || v.riskScore >= 60).length} Detected
          </span>
        </div>

        <div className="bg-[#121A23] border border-white/[0.08] p-3 rounded-[14px] flex items-center justify-between shadow-soft">
          <div className="flex items-center gap-2 text-slate-400">
            <Clock className="w-4 h-4 text-purple-400" />
            <span>Last Frame</span>
          </div>
          <span className="text-purple-300 font-mono text-[11px]">
            {new Date(feedState.lastPacketTime).toTimeString().slice(0, 8)} UTC
          </span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (7 Cols): Live Fleet & Subtabs */}
        <div className="lg:col-span-7 space-y-3">
          <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] shadow-[0_8px_32px_rgba(0,0,0,0.5)] overflow-hidden">
            {/* View Mode Tabs & Region Selector */}
            <div className="p-3 bg-[#0B1118]/90 border-b border-white/[0.08] flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setActiveSubTab('fleet')}
                  className={`px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-all duration-200 ${
                    activeSubTab === 'fleet'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/60 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <Ship className="w-3.5 h-3.5" />
                  <span>Live Fleet ({filteredVessels.length})</span>
                </button>

                <button
                  onClick={() => setActiveSubTab('terminal')}
                  className={`px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-all duration-200 ${
                    activeSubTab === 'terminal'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/60 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>NMEA 0183 Stream</span>
                </button>

                <button
                  onClick={() => setActiveSubTab('corridor-alerts')}
                  className={`px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-all duration-200 ${
                    activeSubTab === 'corridor-alerts'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/60 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Corridor Alerts</span>
                </button>
              </div>

              {/* Region Filter */}
              <div className="flex items-center gap-1.5 font-mono">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="bg-[#121A23] border border-white/[0.08] text-slate-200 text-[11px] font-mono rounded-full px-3 py-1 focus:outline-none focus:border-cyan-500 transition"
                >
                  {AIS_REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sub-tab 1: Live Fleet List */}
            {activeSubTab === 'fleet' && (
              <div>
                {/* Search & Category Filter */}
                <div className="p-3 border-b border-white/[0.08] bg-[#0B1118]/60 flex items-center justify-between gap-2.5 text-xs flex-wrap font-mono">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search Name, MMSI, Flag, Port..."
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

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setFilterCategory('all')}
                      className={`px-3 py-1 rounded-full text-[10px] font-mono transition-all duration-200 ${
                        filterCategory === 'all'
                          ? 'bg-[#1B2530] text-white border border-cyan-500/50 font-bold shadow-sm'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setFilterCategory('tankers')}
                      className={`px-3 py-1 rounded-full text-[10px] font-mono transition-all duration-200 ${
                        filterCategory === 'tankers'
                          ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-600 font-bold shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                      }`}
                    >
                      Tankers
                    </button>
                    <button
                      onClick={() => setFilterCategory('anomalies')}
                      className={`px-3 py-1 rounded-full text-[10px] font-mono transition-all duration-200 ${
                        filterCategory === 'anomalies'
                          ? 'bg-rose-950/80 text-rose-300 border border-rose-600 font-bold shadow-[0_0_10px_rgba(244,63,94,0.3)]'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                      }`}
                    >
                      Anomalies
                    </button>
                  </div>
                </div>

                {/* Vessel Cards List */}
                <div className="divide-y divide-white/[0.04] max-h-[520px] overflow-y-auto font-mono text-xs">
                  {filteredVessels.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <div className="w-10 h-10 rounded-full bg-[#1B2530] border border-white/[0.08] flex items-center justify-center mx-auto text-slate-400">
                        <Ship className="w-5 h-5 text-slate-400" />
                      </div>
                      <h4 className="text-sm font-bold text-white font-mono">No Vessels Found in Sector</h4>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        No vessels match the current filter query in this sector.
                      </p>
                    </div>
                  ) : (
                    filteredVessels.map((v) => {
                      const isSelected = selectedVessel?.mmsi === v.mmsi;
                      return (
                        <div
                          key={v.mmsi}
                          onClick={() => setSelectedVessel(v)}
                          className={`p-3 cursor-pointer transition-all duration-200 flex items-center justify-between gap-3 group select-none ${
                            isSelected
                              ? 'bg-[#1B2530] border-l-4 border-cyan-400 shadow-[0_0_16px_rgba(6,182,212,0.15)] ring-1 ring-inset ring-cyan-500/40'
                              : selectedVessel !== null
                              ? 'opacity-80 hover:opacity-100 hover:bg-[#1B2530]/60'
                              : 'hover:bg-[#1B2530]/60'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                                v.isAnomaly || (v.riskScore || 0) >= 60
                                  ? 'bg-rose-950 border border-rose-700 text-rose-300 shadow-[0_0_8px_rgba(244,63,94,0.4)]'
                                  : v.vesselType.includes('Tanker')
                                  ? 'bg-amber-950 border border-amber-800 text-amber-300'
                                  : 'bg-[#1B2530] text-slate-300 border border-white/[0.08]'
                              }`}
                            >
                              <Ship className="w-4 h-4" />
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-white uppercase truncate text-xs group-hover:text-cyan-300 transition-colors">
                                  {v.name}
                                </span>
                                <span className="text-[10px] text-slate-300 bg-[#0B1118] px-1.5 py-0.2 rounded border border-white/[0.08]">
                                  {v.flagCode}
                                </span>
                                {v.isAnomaly && (
                                  <span className="text-[9px] bg-rose-950/90 text-rose-200 border border-rose-700 px-1.5 py-0.2 rounded-full font-bold">
                                    ANOMALY
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                                <span>MMSI: <strong className="text-slate-300">{v.mmsi}</strong></span>
                                <span>•</span>
                                <span>{v.vesselType}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3.5 shrink-0 text-right">
                            <div>
                              <div className="text-white font-bold text-xs">{v.sog.toFixed(1)} kts</div>
                              <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1">
                                <Compass className="w-3 h-3 text-cyan-400" />
                                <span>{v.cog.toFixed(0)}°</span>
                              </div>
                            </div>

                            {v.distanceToSpillKm !== undefined && (
                              <div className="hidden sm:block">
                                <div className="text-amber-300 font-bold text-xs">
                                  {v.distanceToSpillKm.toFixed(1)} km
                                </div>
                                <div className="text-[9px] text-slate-500">to spill</div>
                              </div>
                            )}

                            {onSelectVesselOnMap && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectVesselOnMap(v);
                                }}
                                className="p-1.5 rounded-full bg-[#1B2530] hover:bg-cyan-950 text-cyan-300 border border-white/[0.08] hover:border-cyan-500/50 transition-all duration-200 hover:scale-110"
                                title="Locate and track on GIS Map"
                              >
                                <Target className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Sub-tab 2: Raw NMEA 0183 Terminal */}
            {activeSubTab === 'terminal' && (
              <div className="p-3.5 bg-black/90 font-mono text-[11px] space-y-2 max-h-[520px] overflow-y-auto border-t border-white/[0.08]">
                <div className="flex items-center justify-between text-slate-400 pb-1.5 border-b border-white/[0.08] text-[10px]">
                  <span>VHF RECEIVER DEMODULATION LOG (AIVDM PACKETS)</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    DEMODULATING ONLINE
                  </span>
                </div>

                <div className="space-y-1 text-slate-300">
                  {feedState.recentNmeaPackets.map((pkt, idx) => (
                    <div
                      key={pkt.id || idx}
                      className="p-2 rounded-[10px] bg-[#121A23]/60 hover:bg-[#121A23] border border-white/[0.06] font-mono text-[10px] space-y-0.5 transition"
                    >
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="text-cyan-400 font-bold">{pkt.timestamp.slice(11, 19)} UTC</span>
                        <span className="text-slate-300">
                          {pkt.vesselName} (MMSI: {pkt.mmsi})
                        </span>
                      </div>
                      <div className="text-amber-300 font-semibold tracking-wider select-all font-mono">
                        {pkt.rawNmea}
                      </div>
                      <div className="text-[9px] text-slate-400 flex items-center gap-3">
                        <span>Lat: {pkt.lat?.toFixed(4)}°</span>
                        <span>Lon: {pkt.lon?.toFixed(4)}°</span>
                        <span>SOG: {pkt.sog} kts</span>
                        <span>COG: {pkt.cog}°</span>
                        <span>Status: {pkt.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sub-tab 3: Corridor Alerts */}
            {activeSubTab === 'corridor-alerts' && (
              <div className="p-3.5 space-y-3 max-h-[520px] overflow-y-auto text-xs font-mono">
                <div className="p-3 rounded-[12px] bg-rose-950/40 border border-rose-800/70 text-rose-300 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-rose-200">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    <span>Real-Time Spill Boundary Proximity Engine</span>
                  </div>
                  <p className="text-[11px] text-rose-300/80 leading-relaxed font-sans">
                    Live vessels traversing within 25 km of the active Sentinel-1 spill centroid ({incident.geometry.centroid.lat.toFixed(4)}°N, {incident.geometry.centroid.lon.toFixed(4)}°E) or hindcast origin ({incident.hindcastOrigin.position.lat.toFixed(4)}°N, {incident.hindcastOrigin.position.lon.toFixed(4)}°E).
                  </p>
                </div>

                <div className="space-y-2">
                  {feedState.vessels.map((v) => {
                    const isHighRisk = (v.riskScore || 0) >= 70;
                    const isModRisk = (v.riskScore || 0) >= 40;
                    return (
                      <div
                        key={v.mmsi}
                        className={`p-3 rounded-[12px] border-l-4 border-y border-r border-white/[0.08] flex items-center justify-between gap-3 bg-[#0B1118] ${
                          isHighRisk
                            ? 'border-l-rose-500'
                            : isModRisk
                            ? 'border-l-amber-500'
                            : 'border-l-emerald-500'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-white flex items-center gap-2">
                            <span>{v.name}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#1B2530] text-slate-300 border border-white/[0.08]">
                              {v.vesselType}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Course: {v.cog}° | Speed: {v.sog} kts | Destination: {v.destination}
                          </div>
                        </div>

                        <div className="text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              isHighRisk
                                ? 'bg-rose-950 text-rose-300 border-rose-800'
                                : isModRisk
                                ? 'bg-amber-950 text-amber-300 border-amber-800'
                                : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            }`}
                          >
                            Risk: {v.riskScore || 20}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (5 Cols): Live Vessel Inspector & Telemetry HUD */}
        <div className="lg:col-span-5 space-y-4">
          {selectedVessel ? (
            <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-4 shadow-[0_8px_32px_rgba(0,0,0,0.5)] space-y-3.5 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div>
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">
                    Live Telemetry Inspector
                  </span>
                  <h3 className="text-base font-bold text-white flex items-center gap-2 mt-0.5">
                    <span>{selectedVessel.name}</span>
                    <span className="text-[10px] font-semibold text-cyan-300 bg-cyan-950 border border-cyan-700/60 px-2 py-0.5 rounded-full">
                      {selectedVessel.flag}
                    </span>
                  </h3>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-emerald-400 bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded-full font-bold flex items-center gap-1 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    LIVE AIS
                  </span>
                </div>
              </div>

              {/* Key Navigational Coordinates & SOG/COG */}
              <div className="grid grid-cols-2 gap-2 bg-[#0B1118] p-3 rounded-[14px] border border-white/[0.08] text-xs">
                <div>
                  <span className="text-slate-400 text-[10px]">Position (Lat/Lon)</span>
                  <div className="text-white font-bold text-[11px] mt-0.5">
                    {selectedVessel.lat.toFixed(4)}°N, {selectedVessel.lon.toFixed(4)}°E
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px]">Speed Over Ground</span>
                  <div className="text-cyan-400 font-bold text-[11px] mt-0.5">{selectedVessel.sog.toFixed(1)} kts</div>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px]">Course Over Ground</span>
                  <div className="text-white font-bold text-[11px] mt-0.5">{selectedVessel.cog.toFixed(0)}° (True)</div>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px]">Navigational Status</span>
                  <div className="text-emerald-400 font-bold text-[11px] truncate mt-0.5">
                    {selectedVessel.navStatus}
                  </div>
                </div>
              </div>

              {/* Vessel Identification Metadata */}
              <div className="space-y-1.5 text-[11px] bg-[#0B1118] p-3 rounded-[14px] border border-white/[0.08]">
                <div className="flex justify-between border-b border-white/[0.04] pb-1.5">
                  <span className="text-slate-400">MMSI / IMO:</span>
                  <span className="text-white font-bold">
                    {selectedVessel.mmsi} / {selectedVessel.imo || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/[0.04] py-1.5">
                  <span className="text-slate-400">Radio Call Sign:</span>
                  <span className="text-cyan-300 font-bold">{selectedVessel.callSign}</span>
                </div>
                <div className="flex justify-between border-b border-white/[0.04] py-1.5">
                  <span className="text-slate-400">Vessel Category:</span>
                  <span className="text-amber-300 font-bold">{selectedVessel.vesselType}</span>
                </div>
                <div className="flex justify-between border-b border-white/[0.04] py-1.5">
                  <span className="text-slate-400">Dimensions (L × W):</span>
                  <span className="text-white font-bold">
                    {selectedVessel.lengthM}m × {selectedVessel.widthM}m
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/[0.04] py-1.5">
                  <span className="text-slate-400">Current Draught:</span>
                  <span className="text-white font-bold">{selectedVessel.draughtM}m</span>
                </div>
                <div className="flex justify-between pt-1.5">
                  <span className="text-slate-400">Destination / ETA:</span>
                  <span className="text-white font-bold text-right truncate max-w-[180px]">
                    {selectedVessel.destination} ({selectedVessel.eta})
                  </span>
                </div>
              </div>

              {/* Anomaly / Correlation Note */}
              {selectedVessel.isAnomaly && (
                <div className="p-3 rounded-[12px] bg-rose-950/40 border-l-4 border-rose-500 border-y border-r border-white/[0.08] text-rose-200 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-rose-300">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    <span>Kinematic Anomaly Flagged</span>
                  </div>
                  <p className="text-[11px] text-rose-200/90 leading-relaxed font-sans">
                    {selectedVessel.anomalyReason}
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                {onSelectVesselOnMap && (
                  <button
                    onClick={() => onSelectVesselOnMap(selectedVessel)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-cyan-900/60 hover:bg-cyan-800 text-cyan-200 text-xs font-bold rounded-full border border-cyan-700/60 transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm"
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>Track on Map</span>
                  </button>
                )}

                {onOpenForensicModal && (
                  <button
                    onClick={onOpenForensicModal}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#1B2530] hover:bg-white/[0.08] text-slate-200 text-xs font-bold rounded-full border border-white/[0.08] transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Include in Dossier</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#121A23] border border-white/[0.08] rounded-[18px] p-10 text-center space-y-2 shadow-soft">
              <div className="w-12 h-12 rounded-full bg-[#1B2530] border border-white/[0.08] flex items-center justify-center mx-auto text-slate-400">
                <Ship className="w-6 h-6 text-slate-400" />
              </div>
              <h4 className="text-sm font-bold text-white font-mono">No Live Vessel Selected</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto font-mono">
                Select a live vessel from the fleet stream to inspect real-time kinematic telemetry and radio signals.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

