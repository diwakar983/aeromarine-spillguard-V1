/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Satellite,
  Ship,
  Wind,
  Download,
  Upload,
  Layers,
  Sparkles,
  ChevronDown,
  AlertTriangle,
  Radio,
  Clock,
  Activity,
  Shield,
  Bell,
  CheckCircle2,
  AlertCircle,
  Info,
  ExternalLink,
  Volume2,
  VolumeX,
  X,
  Database,
  Cpu,
  Waves,
  RefreshCw,
  Tv,
  Monitor,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { IncidentCaseStudy, LiveAisVessel, RoleType, AuthOfficer } from '../types';
import { authService, DEMO_ROLES_INFO } from '../services/authService';
import { timeService, TimeZoneMode } from '../services/timeService';
import { AuthRoleModal } from './AuthRoleModal';
import { GuideModal } from './GuideModal';

export interface TacticalAlert {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  timestamp: string;
  source: 'SAR Satellite' | 'AIS Transponder' | 'Metocean Hindcast' | 'EEZ Surveillance' | 'MARPOL Law Enforcement';
  vesselName?: string;
  mmsi?: string;
  actionRequired?: string;
}

interface NavbarProps {
  incidents: IncidentCaseStudy[];
  activeIncident: IncidentCaseStudy;
  onSelectIncident: (incident: IncidentCaseStudy) => void;
  onOpenForensicModal: () => void;
  onOpenUploadModal?: () => void;
  onExport?: () => void;
  activeTab: 'gis-map' | 'sar-studio' | 'ais-analytics' | 'metocean-drift' | 'live-ais';
  onSelectTab: (tab: 'gis-map' | 'sar-studio' | 'ais-analytics' | 'metocean-drift' | 'live-ais') => void;
  geminiActive: boolean;
  liveVesselCount?: number;
  liveVessels?: LiveAisVessel[];
  onSelectVesselFromAlert?: (vesselName: string) => void;
  isDemoMode?: boolean;
  onToggleDemoMode?: () => void;
  onOpenGuideModal?: () => void;
  onOpenLanding?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  incidents,
  activeIncident,
  onSelectIncident,
  onOpenForensicModal,
  onOpenUploadModal,
  onExport,
  activeTab,
  onSelectTab,
  liveVesselCount = 14,
  liveVessels = [],
  onSelectVesselFromAlert,
  isDemoMode = false,
  onToggleDemoMode,
  onOpenGuideModal,
  onOpenLanding,
}) => {
  const topCulprit = activeIncident.vessels[0];

  // 1. Real-time Clock synchronized with timeService (Default: IST, click to toggle UTC)
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [tzMode, setTzMode] = useState<TimeZoneMode>(() => timeService.getTimeZoneMode());

  // Authentication & RBAC state
  const [officer, setOfficer] = useState<AuthOfficer>(authService.getOfficer());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const roleDropdownRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcut listener for Demo/Presentation Mode (D or P)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if ((e.key === 'd' || e.key === 'D' || e.key === 'p' || e.key === 'P') && onToggleDemoMode) {
        onToggleDemoMode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggleDemoMode]);

  useEffect(() => {
    const unsubAuth = authService.subscribe((updated) => {
      setOfficer(updated);
    });
    const unsubTime = timeService.subscribe((mode) => {
      setTzMode(mode);
    });
    return () => {
      unsubAuth();
      unsubTime();
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(e.target as Node)) {
        setIsRoleDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const clockData = timeService.formatClock(currentTime, tzMode);

  // 2. Derive Active Alerts
  const [alerts, setAlerts] = useState<TacticalAlert[]>([]);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isHealthOpen, setIsHealthOpen] = useState(false);
  const [alertsMuted, setAlertsMuted] = useState(false);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<Set<string>>(new Set());

  const alertsRef = useRef<HTMLDivElement>(null);
  const healthRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(event.target as Node)) {
        setIsAlertsOpen(false);
      }
      if (healthRef.current && !healthRef.current.contains(event.target as Node)) {
        setIsHealthOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Recalculate dynamic tactical alerts whenever active incident or live fleet changes
  useEffect(() => {
    const newAlerts: TacticalAlert[] = [];

    // Alert 1: High Culprit MARPOL Violation
    if (topCulprit && topCulprit.attributionScore >= 70) {
      newAlerts.push({
        id: `alert-culprit-${activeIncident.id}-${topCulprit.mmsi}`,
        severity: 'CRITICAL',
        title: `MARPOL Violation: ${topCulprit.name}`,
        description: `${topCulprit.name} (${topCulprit.vesselType}) identified with ${topCulprit.attributionScore}% attribution match at slick release point.`,
        timestamp: activeIncident.timestamp,
        source: 'MARPOL Law Enforcement',
        vesselName: topCulprit.name,
        mmsi: topCulprit.mmsi,
        actionRequired: 'Generate Legal Forensic Dossier & Alert Maritime Board',
      });
    }

    // Alert 2: Dark AIS Transponder Gaps
    activeIncident.vessels.forEach((v) => {
      if (v.darkAisGap) {
        newAlerts.push({
          id: `alert-dark-ais-${activeIncident.id}-${v.mmsi}`,
          severity: 'HIGH',
          title: `Dark-AIS Gap Detected: ${v.name}`,
          description: `Transponder disabled for ${v.darkAisDurationMin || 240} mins while transiting EEZ corridor near spill coordinates.`,
          timestamp: v.closestTimestamp || activeIncident.timestamp,
          source: 'AIS Transponder',
          vesselName: v.name,
          mmsi: v.mmsi,
          actionRequired: 'Inspect AIS Telemetry & Flag for Interception',
        });
      }
    });

    // Alert 3: Marine Protected Area Impact Warnings
    if (activeIncident.marineProtectedAreasNearby && activeIncident.marineProtectedAreasNearby.length > 0) {
      activeIncident.marineProtectedAreasNearby.forEach((mpa) => {
        newAlerts.push({
          id: `alert-mpa-${activeIncident.id}-${mpa.name}`,
          severity: mpa.impactEtaHours <= 18 ? 'CRITICAL' : 'HIGH',
          title: `Ecological Threat: ${mpa.name}`,
          description: `Oil slick advection vector is within ${mpa.distanceKm} km with forecasted shoreline impact in ~${mpa.impactEtaHours} hours.`,
          timestamp: activeIncident.timestamp,
          source: 'Metocean Hindcast',
          actionRequired: 'Deploy Containment Booms & Notify Coast Guard Sector',
        });
      });
    }

    // Alert 4: Large Spill Volume Detection
    if (activeIncident.geometry.estimatedVolumeM3 > 50) {
      newAlerts.push({
        id: `alert-vol-${activeIncident.id}`,
        severity: 'WARNING',
        title: `Substantial Slick Volume: ${activeIncident.geometry.estimatedVolumeM3} m³`,
        description: `Bonn Code: ${activeIncident.geometry.bonnCode.split(' ')[0]} covering ${activeIncident.geometry.areaKm2} km² with ${activeIncident.geometry.weatheringState}.`,
        timestamp: activeIncident.satellite.acquisitionTime,
        source: 'SAR Satellite',
        actionRequired: 'Run Metocean Hindcast Simulation',
      });
    }

    // Alert 5: Live Fleet Anomalies
    liveVessels.forEach((lv) => {
      if (lv.isAnomaly) {
        newAlerts.push({
          id: `alert-live-anomaly-${lv.mmsi}`,
          severity: 'WARNING',
          title: `Live AIS Track Anomaly: ${lv.name}`,
          description: lv.anomalyReason || `Sudden speed reduction (${lv.sog} kts) inside monitored surveillance box.`,
          timestamp: lv.lastUpdated,
          source: 'AIS Transponder',
          vesselName: lv.name,
          mmsi: lv.mmsi,
          actionRequired: 'Track Live Position on GIS Map',
        });
      }
    });

    setAlerts(newAlerts);
  }, [activeIncident, liveVessels, topCulprit]);

  const activeAlerts = alerts.filter((a) => !dismissedAlertIds.has(a.id));
  const criticalCount = activeAlerts.filter((a) => a.severity === 'CRITICAL').length;
  const highCount = activeAlerts.filter((a) => a.severity === 'HIGH').length;

  const handleExport = () => {
    if (onExport) {
      onExport();
      return;
    }

    try {
      const exportPayload = {
        metadata: {
          system: 'NTRO AeroMarine SpillGuard Defence MDA Command',
          classification: 'RESTRICTED // PS-26143',
          exportTimestamp: new Date().toISOString(),
          operatorClearance: officer.role,
          operatorName: officer.name,
        },
        activeIncident: {
          id: activeIncident.id,
          name: activeIncident.name,
          timestamp: activeIncident.timestamp,
          location: activeIncident.location,
          geometry: activeIncident.geometry,
          satellite: activeIncident.satellite,
          metocean: activeIncident.metocean,
          hindcastOrigin: activeIncident.hindcastOrigin,
          hindcastTrajectory: activeIncident.hindcastTrajectory,
          forecastTrajectory: activeIncident.forecastTrajectory,
          vessels: activeIncident.vessels,
        },
      };

      const dataBlob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
      const downloadUrl = URL.createObjectURL(dataBlob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      anchor.download = `NTRO_${activeIncident.id}_Forensic_Dossier_${Date.now()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  return (
    <header className="bg-[#0B1118] border-b border-white/[0.08] text-slate-200 sticky top-0 z-50 select-none shadow-soft">
      {/* ─────────────────────────────────────────────────────────────
          TOP COMMAND BAR (Brand, Emblem, Clocks, Status, Live Counters)
         ───────────────────────────────────────────────────────────── */}
      <div className="h-14 flex items-center justify-between px-3 sm:px-4 lg:px-6 gap-2 lg:gap-3 border-b border-white/[0.08] bg-[#0B1118] min-w-0 w-full">
        {/* LEFT SECTION: NTRO Emblem Placeholder & Tactical Title */}
        <div 
          onClick={onOpenLanding}
          className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink cursor-pointer group"
          title="Click to view Landing Page & System Overview"
        >
          {/* NTRO EMBLEM PLACEHOLDER */}
          <div
            className="group relative flex items-center justify-center shrink-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] bg-[#121A23] border border-cyan-500/30 p-1.5 flex items-center justify-center shadow-soft group-hover:border-cyan-400 group-hover:shadow-[0_0_12px_rgba(6,182,212,0.25)] transition-all duration-200">
              {/* Tactical Insignia SVG */}
              <svg viewBox="0 0 100 100" className="w-full h-full text-cyan-400">
                {/* Outer Circular Radar Range Rings */}
                <circle cx="50" cy="50" r="46" fill="none" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="3 3" opacity="0.6" />
                <circle cx="50" cy="50" r="38" fill="#0B1118" stroke="#38bdf8" strokeWidth="1.5" />
                
                {/* Radar Grid Lines */}
                <line x1="50" y1="12" x2="50" y2="88" stroke="#0284c7" strokeWidth="1" opacity="0.5" />
                <line x1="12" y1="50" x2="88" y2="50" stroke="#0284c7" strokeWidth="1" opacity="0.5" />
                <circle cx="50" cy="50" r="22" fill="none" stroke="#0284c7" strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />

                {/* Maritime Anchor & Surveillance Wings Symbol */}
                <path
                  d="M50 20 L54 28 L62 28 L56 34 L58 42 L50 37 L42 42 L44 34 L38 28 L46 28 Z"
                  fill="#f59e0b"
                  stroke="#d97706"
                  strokeWidth="0.8"
                />
                <path
                  d="M32 50 C32 64, 68 64, 68 50"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <line x1="50" y1="36" x2="50" y2="66" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="42" y1="56" x2="58" y2="56" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
                <circle cx="50" cy="50" r="3.5" fill="#ef4444" className="animate-ping origin-center" />
                <circle cx="50" cy="50" r="3" fill="#ef4444" />
              </svg>
            </div>

            {/* Emblem Hover Card */}
            <div className="absolute left-0 top-12 w-64 p-3 bg-[#121A23] backdrop-blur-md border border-white/[0.1] rounded-[14px] shadow-soft z-50 text-left text-xs pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <div className="flex items-center gap-2 pb-1.5 border-b border-white/[0.08] text-cyan-400 font-bold font-mono">
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span>NTRO // MDA COMMAND</span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                National Technical Research Organisation — Satellite SAR &amp; AIS Maritime Forensics Directorate.
              </p>
              <div className="mt-2 text-[10px] font-mono text-slate-400 flex items-center justify-between">
                <span>CLASSIFICATION:</span>
                <span className="text-amber-400 font-bold">RESTRICTED // PS-26143</span>
              </div>
            </div>
          </div>

          {/* Title & Organization Subtitle */}
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap min-w-0">
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-white uppercase font-heading whitespace-nowrap truncate">
                <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-400 bg-clip-text text-transparent group-hover:brightness-125 transition-all">
                  AeroMarine SpillGuard
                </span>
              </h1>
            </div>
            <span className="text-[10px] text-slate-400 font-mono tracking-wide hidden 2xl:block truncate">
              DEFENCE SAR SATELLITE &amp; AIS VESSEL ATTRIBUTION CONSOLE
            </span>
          </div>
        </div>

        {/* TOP NAVIGATION ACTIONS (LANDING PAGE + GUIDE) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* LANDING PAGE BUTTON */}
          <button
            onClick={onOpenLanding}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#121A23] hover:bg-[#1B2530] border border-white/[0.1] hover:border-cyan-400/60 text-slate-300 hover:text-white transition shadow-soft font-mono text-xs font-medium shrink-0 hover:scale-[1.02] active:scale-[0.98]"
            title="Return to Landing Page & Architecture Overview"
          >
            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">LANDING</span>
          </button>

          {/* OPERATOR GUIDE & WORKFLOW MANUAL BUTTON */}
          <button
            onClick={onOpenGuideModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#121A23] hover:bg-[#1B2530] border border-cyan-500/30 hover:border-cyan-400 text-cyan-300 hover:text-cyan-200 transition shadow-soft font-mono text-xs font-bold shrink-0 hover:scale-[1.02] active:scale-[0.98]"
            title="Open Operator Guide & Workflow Playbook"
          >
            <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span>GUIDE</span>
          </button>
        </div>

        {/* CENTER & RIGHT SECTION WRAPPER */}
        <div className="flex items-center gap-2 lg:gap-3 min-w-0 shrink-0">
          {/* CENTER-RIGHT: Live Telemetry, Timezone Clock, Health, Live Counters */}
          <div className="hidden lg:flex items-center gap-1.5 xl:gap-2.5 shrink min-w-0">
            {/* 1. TIMEZONE CLOCK (Default: IST, Click to Toggle UTC) */}
            <div
              onClick={() => timeService.toggleTimeZoneMode()}
              className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-[10px] bg-[#121A23] border border-white/[0.08] hover:border-cyan-500/40 cursor-pointer transition group shadow-soft shrink-0"
              title={`Click to switch between IST (Indian Standard Time) and UTC (Currently: ${tzMode === 'IST' ? 'IST (UTC+05:30)' : 'UTC/Zulu'})`}
            >
              <div className="flex items-center justify-center w-5 h-5 rounded-[5px] bg-[#1B2530] border border-cyan-500/20 text-cyan-400 group-hover:text-cyan-300 shrink-0">
                <Clock className="w-3 h-3" />
              </div>
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-1 leading-none">
                  <span className="text-xs font-mono font-bold text-cyan-300 tracking-wider tabular-nums whitespace-nowrap">
                    {clockData.time}
                  </span>
                  <span className={`text-[8px] font-mono font-bold px-1 py-0.2 rounded-[3px] uppercase ${
                    tzMode === 'IST' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                  }`}>
                    {tzMode}
                  </span>
                </div>
                <span className="text-[8px] font-mono text-slate-400 tracking-tight leading-none mt-0.5 hidden 2xl:inline whitespace-nowrap">
                  {clockData.date}
                </span>
              </div>
            </div>

            {/* 2. SYSTEM HEALTH INDICATOR (With Diagnostic Popover) */}
          <div className="relative" ref={healthRef}>
            <button
              onClick={() => setIsHealthOpen(!isHealthOpen)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-[10px] border transition shadow-soft ${
                isHealthOpen
                  ? 'bg-[#1B2530] border-emerald-500/60 text-emerald-200'
                  : 'bg-[#121A23] border-white/[0.08] hover:border-emerald-500/40 text-slate-300'
              }`}
              title="System Health & Infrastructure Telemetry"
            >
              <div className="relative flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping absolute opacity-75"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
              </div>
              <div className="hidden lg:flex flex-col text-left leading-none">
                <span className="text-[11px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                  SYS: NOMINAL
                </span>
                <span className="text-[9px] font-mono text-slate-400 mt-0.5">PostGIS • AI Ops</span>
              </div>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {/* Health Diagnostic Popover */}
            {isHealthOpen && (
              <div className="absolute right-0 top-12 w-80 p-3.5 bg-[#121A23]/95 backdrop-blur-md border border-white/[0.1] rounded-[14px] shadow-soft z-50 text-left font-mono">
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 font-heading">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    <span>SYSTEM HEALTH MONITOR</span>
                  </div>
                  <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded font-semibold">
                    100% OPERATIONAL
                  </span>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  {/* Database Subsystem */}
                  <div className="flex items-center justify-between p-2 rounded-[10px] bg-[#1B2530] border border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <Database className="w-3.5 h-3.5 text-cyan-400" />
                      <div>
                        <div className="text-slate-200 text-[11px] font-semibold">PostgreSQL & PostGIS</div>
                        <div className="text-[9px] text-slate-400">Spatial engine / QueuePool (10 conn)</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> ONLINE
                    </span>
                  </div>

                  {/* Satellite SAR Pipeline */}
                  <div className="flex items-center justify-between p-2 rounded-[10px] bg-[#1B2530] border border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <Satellite className="w-3.5 h-3.5 text-blue-400" />
                      <div>
                        <div className="text-slate-200 text-[11px] font-semibold">SAR Imagery Ingestion</div>
                        <div className="text-[9px] text-slate-400">Sentinel-1A/B C-Band SAR feed</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> SYNCED
                    </span>
                  </div>

                  {/* AIS Transponder Stream */}
                  <div className="flex items-center justify-between p-2 rounded-[10px] bg-[#1B2530] border border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <Radio className="w-3.5 h-3.5 text-amber-400" />
                      <div>
                        <div className="text-slate-200 text-[11px] font-semibold">Live AIS Telemetry Engine</div>
                        <div className="text-[9px] text-slate-400">NMEA decoding (18 pkts/sec)</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> STREAMING
                    </span>
                  </div>

                  {/* Metocean Drift Engine */}
                  <div className="flex items-center justify-between p-2 rounded-[10px] bg-[#1B2530] border border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <Waves className="w-3.5 h-3.5 text-teal-400" />
                      <div>
                        <div className="text-slate-200 text-[11px] font-semibold">Metocean Leeway Simulator</div>
                        <div className="text-[9px] text-slate-400">Runge-Kutta 4th order physics</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> ACTIVE
                    </span>
                  </div>

                  {/* AI Forensics */}
                  <div className="flex items-center justify-between p-2 rounded-[10px] bg-[#1B2530] border border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-3.5 h-3.5 text-purple-400" />
                      <div>
                        <div className="text-slate-200 text-[11px] font-semibold">Custom Neural & AIS AI</div>
                        <div className="text-[9px] text-slate-400">ResNet34 U-Net & MARPOL legal engine</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-cyan-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> READY
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-white/[0.08] flex items-center justify-between text-[10px] text-slate-400">
                  <span>Latency: <strong className="text-slate-200">14 ms</strong></span>
                  <span>Uptime: <strong className="text-slate-200">99.98%</strong></span>
                </div>
              </div>
            )}
          </div>

          {/* 3. ACTIVE ALERTS COUNT BADGE & DROPDOWN */}
          <div className="relative shrink-0" ref={alertsRef}>
            <button
              onClick={() => setIsAlertsOpen(!isAlertsOpen)}
              className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-[10px] border transition shadow-soft ${
                activeAlerts.length > 0
                  ? criticalCount > 0
                    ? 'bg-red-950/40 border-red-500/50 text-red-200 hover:bg-red-950/60'
                    : 'bg-amber-950/40 border-amber-500/50 text-amber-200 hover:bg-amber-950/60'
                  : 'bg-[#121A23] border-white/[0.08] hover:border-white/[0.15] text-slate-400'
              }`}
              title="Active Tactical Surveillance Alerts"
            >
              <div className="relative flex items-center justify-center w-5 h-5 rounded-[5px] bg-red-950/80 border border-red-500/40 shrink-0">
                <Bell className={`w-3 h-3 ${criticalCount > 0 ? 'text-red-400 animate-bounce' : 'text-amber-400'}`} />
                {activeAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
                )}
              </div>

              <div className="flex flex-col text-left leading-none">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-mono font-bold text-white tabular-nums">
                    {activeAlerts.length}
                  </span>
                  {criticalCount > 0 && (
                    <span className="text-[8px] font-mono font-bold px-1 rounded bg-red-500/30 text-red-300 uppercase">
                      {criticalCount} CRIT
                    </span>
                  )}
                </div>
                <span className="text-[8px] font-mono text-slate-400 uppercase tracking-tighter mt-0.5 hidden 2xl:inline">
                  Alerts
                </span>
              </div>
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
            </button>

            {/* Active Alerts Feed Dropdown */}
            {isAlertsOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 max-h-[500px] flex flex-col bg-[#121A23]/95 backdrop-blur-md border border-white/[0.1] rounded-[14px] shadow-soft z-50 text-left font-mono">
                {/* Header */}
                <div className="flex items-center justify-between p-3 border-b border-white/[0.08] bg-[#0B1118]/80">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                    <span className="text-xs font-bold text-white font-heading">TACTICAL ALERTS FEED</span>
                    <span className="px-1.5 py-0.5 text-[9px] rounded-full bg-red-500/20 text-red-300 font-bold">
                      {activeAlerts.length} ACTIVE
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setAlertsMuted(!alertsMuted)}
                      className="p-1 rounded-[6px] text-slate-400 hover:text-white hover:bg-white/[0.06] transition"
                      title={alertsMuted ? 'Unmute Audio Alarms' : 'Mute Audio Alarms'}
                    >
                      {alertsMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
                    </button>
                    <button
                      onClick={() => setIsAlertsOpen(false)}
                      className="p-1 rounded-[6px] text-slate-400 hover:text-white hover:bg-white/[0.06] transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Alerts List */}
                <div className="p-2 space-y-2 overflow-y-auto max-h-80 divide-y divide-white/[0.04]">
                  {activeAlerts.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-xs">
                      <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500/50" />
                      No active maritime infractions or collision alerts.
                    </div>
                  ) : (
                    activeAlerts.map((alert) => {
                      const isCrit = alert.severity === 'CRITICAL';
                      const isHigh = alert.severity === 'HIGH';
                      const isWarn = alert.severity === 'WARNING';

                      const borderClass = isCrit
                        ? 'border-red-500/40 bg-red-950/20 hover:bg-red-950/30'
                        : isHigh
                        ? 'border-amber-500/40 bg-amber-950/20 hover:bg-amber-950/30'
                        : isWarn
                        ? 'border-yellow-500/30 bg-yellow-950/10 hover:bg-yellow-950/20'
                        : 'border-white/[0.08] bg-[#1B2530]/40';

                      return (
                        <div
                          key={alert.id}
                          className={`p-2.5 rounded-[10px] border ${borderClass} transition relative group/item pt-3`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded-[4px] uppercase ${
                                  isCrit
                                    ? 'bg-red-500/30 text-red-300 border border-red-500/40'
                                    : isHigh
                                    ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40'
                                    : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                                }`}
                              >
                                {alert.severity}
                              </span>
                              <span className="text-[10px] text-slate-400">{alert.source}</span>
                            </div>
                            <button
                              onClick={() => setDismissedAlertIds((prev) => new Set([...prev, alert.id]))}
                              className="text-slate-500 hover:text-slate-300 text-[10px] opacity-0 group-hover/item:opacity-100 transition"
                              title="Acknowledge and dismiss"
                            >
                              Dismiss
                            </button>
                          </div>

                          <h4 className="text-xs font-bold text-slate-100 mt-1.5">{alert.title}</h4>
                          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{alert.description}</p>

                          {alert.actionRequired && (
                            <div className="mt-2 text-[10px] text-cyan-300 bg-cyan-950/60 border border-cyan-800/60 px-2 py-1 rounded-[6px] flex items-center justify-between">
                              <span>Action: {alert.actionRequired}</span>
                            </div>
                          )}

                          {alert.vesselName && (
                            <div className="mt-2 flex items-center gap-2">
                              <button
                                onClick={() => {
                                  if (onSelectVesselFromAlert && alert.vesselName) {
                                    onSelectVesselFromAlert(alert.vesselName);
                                  }
                                  onSelectTab('ais-analytics');
                                  setIsAlertsOpen(false);
                                }}
                                className="px-2.5 py-1 text-[10px] bg-[#1B2530] hover:bg-white/[0.08] text-cyan-400 hover:text-cyan-300 rounded-[6px] border border-white/[0.08] flex items-center gap-1 transition"
                              >
                                <Ship className="w-3 h-3" />
                                <span>Inspect Vessel Track</span>
                              </button>

                              <button
                                onClick={() => {
                                  onOpenForensicModal();
                                  setIsAlertsOpen(false);
                                }}
                                className="px-2.5 py-1 text-[10px] bg-cyan-950 hover:bg-cyan-900 text-cyan-300 rounded-[6px] border border-cyan-700/60 flex items-center gap-1 transition"
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>Generate Dossier</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Footer */}
                {activeAlerts.length > 0 && (
                  <div className="p-2.5 border-t border-white/[0.08] bg-[#0B1118]/90 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Active Incident: <strong className="text-slate-200">{activeIncident.name}</strong></span>
                    <button
                      onClick={() => setDismissedAlertIds(new Set(alerts.map((a) => a.id)))}
                      className="text-cyan-400 hover:underline"
                    >
                      Dismiss All
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Top-Right Action Buttons: Supervisor, Demo Mode, AI Advisor, Export */}
        <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0 pl-1.5 sm:pl-2.5 border-l border-white/[0.08]">
            {/* 1. Supervisor Button (Secondary Outline) */}
            <div className="relative shrink-0" ref={roleDropdownRef}>
              <button
                id="btn-nav-supervisor"
                onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                className="group flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-[10px] bg-[#121A23] hover:bg-[#1B2530] text-slate-200 hover:text-white border border-white/[0.08] hover:border-white/[0.15] focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-400 active:scale-[0.98] transition-all duration-200 shadow-soft font-mono text-xs font-semibold uppercase tracking-wider select-none shrink-0 whitespace-nowrap"
                title="Operational Security Role & Clearance Level (Click to switch)"
              >
                <div className="relative flex items-center justify-center shrink-0">
                  <Shield className="w-3.5 h-3.5 text-amber-400 group-hover:text-amber-300 transition-colors shrink-0" />
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <span className="text-slate-200 group-hover:text-white font-bold tracking-wide">
                  {officer.role || 'Supervisor'}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-slate-200 transition-transform duration-200 shrink-0" />
              </button>

              {/* Quick Role Switch Popover */}
              {isRoleDropdownOpen && (
                <div className="absolute right-0 top-12 w-64 bg-[#121A23] border border-white/[0.1] rounded-[14px] shadow-soft z-50 p-2 text-left font-mono">
                  <div className="px-2 py-1.5 border-b border-white/[0.08] mb-1 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                      OPERATIONAL ROLES
                    </span>
                    <button
                      onClick={() => {
                        setIsRoleDropdownOpen(false);
                        setIsAuthModalOpen(true);
                      }}
                      className="text-[10px] text-cyan-400 hover:underline"
                    >
                      Clearance Matrix →
                    </button>
                  </div>

                  <div className="space-y-1">
                    {(['Analyst', 'Supervisor', 'Coast Guard', 'Administrator'] as RoleType[]).map((r) => {
                      const info = DEMO_ROLES_INFO[r];
                      const isSelected = officer.role === r;
                      return (
                        <button
                          key={r}
                          onClick={async () => {
                            await authService.switchRole(r);
                            setIsRoleDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between p-2 rounded-[8px] text-xs transition ${
                            isSelected
                              ? `${info.badgeBg} ${info.badgeBorder} border text-white font-bold`
                              : 'hover:bg-[#1B2530] text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${r === 'Analyst' ? 'bg-cyan-400' : r === 'Supervisor' ? 'bg-amber-400' : r === 'Coast Guard' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                            <div className="text-left font-sans">
                              <div className="font-semibold text-[11px] leading-tight">{r}</div>
                              <div className="text-[9px] text-slate-400 font-mono">{info.name.split(' ')[0]} {info.name.split(' ').slice(-1)[0]}</div>
                            </div>
                          </div>
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-2 pt-2 border-t border-white/[0.08]">
                    <button
                      onClick={() => {
                        setIsRoleDropdownOpen(false);
                        setIsAuthModalOpen(true);
                      }}
                      className="w-full py-1.5 text-center text-[10px] text-slate-300 bg-[#1B2530] hover:bg-white/[0.08] rounded-[8px] transition"
                    >
                      View Clearance & JWT Claims
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. AI Advisor Button (Primary Filled) */}
            <button
              id="btn-nav-ai-advisor"
              onClick={onOpenForensicModal}
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-[10px] bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 font-mono font-bold text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_20px_rgba(6,182,212,0.45)] border border-cyan-300/40 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-[#0B1118] active:scale-[0.98] transition-all duration-200 shrink-0 select-none whitespace-nowrap"
              title="Open AI Forensic Advisor & Legal Dossier Generator"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950 shrink-0" />
              <span>AI Advisor</span>
            </button>

            {/* 4. Export Button (Secondary Outline - ALWAYS PERMANENTLY VISIBLE) */}
            <button
              id="btn-nav-export"
              onClick={handleExport}
              className="group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-[10px] bg-[#121A23] hover:bg-[#1B2530] text-slate-200 hover:text-white border border-white/[0.08] hover:border-white/[0.15] focus:outline-none focus:ring-2 focus:ring-slate-400/40 focus:border-slate-400 active:scale-[0.98] transition-all duration-200 shadow-soft font-mono text-xs font-semibold uppercase tracking-wider shrink-0 select-none whitespace-nowrap"
              title="Export Incident Forensic Dossier & Telemetry Data (JSON)"
            >
              <Download className="w-3.5 h-3.5 text-slate-300 group-hover:text-cyan-300 transition-colors shrink-0" />
              <span>Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* Auth & RBAC Modal */}
      <AuthRoleModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      {/* ─────────────────────────────────────────────────────────────
          SUB-BAR (Navigation Tabs & Incident Selector)
         ───────────────────────────────────────────────────────────── */}
      <div className="h-11 px-3 sm:px-4 lg:px-6 bg-[#121A23] flex items-center justify-between gap-2 sm:gap-4 border-t border-white/[0.06] w-full min-w-0">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink min-w-0 overflow-x-auto no-scrollbar">
          <button
            onClick={() => onSelectTab('gis-map')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-mono uppercase tracking-wider rounded-[8px] transition whitespace-nowrap shrink-0 ${
              activeTab === 'gis-map'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 font-bold shadow-soft'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1B2530] border border-transparent'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>GIS Map</span>
          </button>

          <button
            onClick={() => onSelectTab('sar-studio')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-mono uppercase tracking-wider rounded-[8px] transition whitespace-nowrap shrink-0 ${
              activeTab === 'sar-studio'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 font-bold shadow-soft'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1B2530] border border-transparent'
            }`}
          >
            <Satellite className="w-3.5 h-3.5" />
            <span>SAR & EO Studio</span>
          </button>

          <button
            onClick={() => onSelectTab('ais-analytics')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-mono uppercase tracking-wider rounded-[8px] transition whitespace-nowrap shrink-0 ${
              activeTab === 'ais-analytics'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 font-bold shadow-soft'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1B2530] border border-transparent'
            }`}
          >
            <Ship className="w-3.5 h-3.5" />
            <span>AIS Attribution ({activeIncident.vessels.length})</span>
          </button>

          <button
            onClick={() => onSelectTab('metocean-drift')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-mono uppercase tracking-wider rounded-[8px] transition whitespace-nowrap shrink-0 ${
              activeTab === 'metocean-drift'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 font-bold shadow-soft'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1B2530] border border-transparent'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>Metocean Hindcast</span>
          </button>

          <button
            onClick={() => onSelectTab('live-ais')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-mono uppercase tracking-wider rounded-[8px] transition whitespace-nowrap shrink-0 ${
              activeTab === 'live-ais'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 font-bold shadow-soft'
                : 'text-emerald-400 hover:text-emerald-300 hover:bg-[#1B2530] border border-emerald-900/40'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>Live AIS ({liveVesselCount})</span>
          </button>
        </div>

        {/* Case Study Switcher & Suspect Pill */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {topCulprit && (
            <div
              onClick={() => onSelectTab('ais-analytics')}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-rose-950/80 border border-rose-600 text-[11px] font-mono cursor-pointer hover:bg-rose-900 transition-all duration-200 shadow-[0_0_10px_rgba(244,63,94,0.3)] shrink-0 whitespace-nowrap"
              title="Click to view full culprit forensic attribution"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse"></span>
              <span className="text-slate-300">#1 Suspect:</span>
              <span className="text-white font-bold uppercase">{topCulprit.name}</span>
              <span className="text-rose-300 font-bold">({topCulprit.attributionScore}%)</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-mono shrink-0">
            <span className="text-[10px] uppercase tracking-widest text-slate-400 whitespace-nowrap">Active Case:</span>
            <div className="relative shrink-0">
              <select
                value={activeIncident.id}
                onChange={(e) => {
                  const inc = incidents.find((i) => i.id === e.target.value);
                  if (inc) onSelectIncident(inc);
                }}
                className="appearance-none bg-[#1B2530] border border-white/[0.08] hover:border-cyan-500/50 rounded-full pl-3 pr-7 py-1 text-xs font-mono text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer shadow-soft font-bold max-w-[180px] sm:max-w-[240px] md:max-w-[280px] truncate"
              >
                {incidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.name.replace(/ Offshore Oil Spill.*$/, '')}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
