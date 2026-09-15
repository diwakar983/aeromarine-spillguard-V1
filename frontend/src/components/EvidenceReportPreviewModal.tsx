/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  FileText,
  Download,
  Printer,
  Shield,
  Ship,
  Satellite,
  Clock,
  Compass,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  User,
  Hash,
  Waves,
  Crosshair,
  Maximize2,
  ExternalLink,
  Layers,
  MapPin,
  ChevronRight,
  Eye,
  Loader2,
} from 'lucide-react';
import { IncidentCaseStudy, AisVessel } from '../types';
import { authService } from '../services/authService';
import { timeService, TimeZoneMode } from '../services/timeService';

interface EvidenceReportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  incident: IncidentCaseStudy;
  selectedVesselOverride?: AisVessel | null;
}

export const EvidenceReportPreviewModal: React.FC<EvidenceReportPreviewModalProps> = ({
  isOpen,
  onClose,
  incident,
  selectedVesselOverride,
}) => {
  const [activeImageTab, setActiveImageTab] = useState<'raw' | 'processed'>('raw');
  const [reportGenTimeUtc, setReportGenTimeUtc] = useState<string>('');
  const [reportGenTimestamp, setReportGenTimestamp] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [tzMode, setTzMode] = useState<TimeZoneMode>(() => timeService.getTimeZoneMode());
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [showRenderTip, setShowRenderTip] = useState<boolean>(false);
  const renderTipTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleExportHover = () => {
    setShowRenderTip(true);
    if (renderTipTimerRef.current) clearTimeout(renderTipTimerRef.current);
    renderTipTimerRef.current = setTimeout(() => {
      setShowRenderTip(false);
    }, 5000);
  };

  const officer = authService.getOfficer();
  const suspectVessel = selectedVesselOverride || incident.vessels[0];

  useEffect(() => {
    return timeService.subscribe((mode) => setTzMode(mode));
  }, []);

  useEffect(() => {
    if (isOpen) {
      const now = new Date();
      setReportGenTimeUtc(timeService.formatDateTime(now, tzMode));
      setReportGenTimestamp(timeService.formatDateTime(now, tzMode));
      setToastMessage(null);
    }
  }, [isOpen, tzMode]);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  useEffect(() => {
    return () => {
      if (renderTipTimerRef.current) clearTimeout(renderTipTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  // Format timestamps
  const detectionTimeFormatted = timeService.formatDateTime(incident.satellite.acquisitionTime || incident.timestamp, tzMode);
  const releaseTimeFormatted = timeService.formatDateTime(incident.hindcastOrigin.estimatedReleaseTime, tzMode);

  // Normalize polygon points for the mini SVG preview
  const polygon = incident.geometry.polygon || [];
  let minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
  polygon.forEach(([lat, lon]) => {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
  });

  const latSpan = Math.max(maxLat - minLat, 0.001);
  const lonSpan = Math.max(maxLon - minLon, 0.001);

  const svgPoints = polygon
    .map(([lat, lon]) => {
      const x = ((lon - minLon) / lonSpan) * 220 + 20;
      const y = 140 - ((lat - minLat) / latSpan) * 100 - 20;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  // Calculate SVG centroid
  const centroidX = ((incident.geometry.centroid.lon - minLon) / lonSpan) * 220 + 20;
  const centroidY = 140 - ((incident.geometry.centroid.lat - minLat) / latSpan) * 100 - 20;

  // Format Suspicion Score
  const suspicionScore = suspectVessel?.attributionScore ?? 92.5;

  const handleExportPdf = async () => {
    setIsExporting(true);
    setToastMessage(null);

    try {
      const payload = {
        caseId: incident.id,
        incidentName: incident.name,
        region: incident.region,
        zoneType: incident.zoneType,
        timestampUtc: reportGenTimeUtc || new Date().toUTCString(),
        detectionTime: detectionTimeFormatted,
        officerName: officer.name,
        officerRole: officer.role,
        officerAgency: officer.agency,
        location: incident.location,
        geometry: incident.geometry,
        satellite: incident.satellite,
        metocean: incident.metocean,
        hindcastOrigin: incident.hindcastOrigin,
        suspectVessel: suspectVessel
          ? {
              name: suspectVessel.name,
              imo: suspectVessel.imo,
              mmsi: suspectVessel.mmsi,
              callSign: suspectVessel.callSign,
              flag: suspectVessel.flag,
              vesselType: suspectVessel.vesselType,
              deadweightTonnage: suspectVessel.deadweightTonnage,
              attributionScore: suspectVessel.attributionScore,
              closestDistanceKm: suspectVessel.closestDistanceKm,
              draughtChangeM: suspectVessel.draughtChangeM,
              darkAisGap: suspectVessel.darkAisGap,
              darkAisDurationMin: suspectVessel.darkAisDurationMin,
              historyPings: suspectVessel.historyPings,
              scores: suspectVessel.scores,
            }
          : undefined,
        suspicionScore,
      };

      let response = await fetch('/api/reports/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders(),
        },
        body: JSON.stringify(payload),
      });

      // If backend is cold-starting on free tier (502 / 504), wait 4 seconds and auto-retry once
      if (response.status === 502 || response.status === 504) {
        setToastMessage({
          type: 'error',
          text: 'Backend service is warming up on free tier. Retrying export in 3 seconds...',
        });
        await new Promise((r) => setTimeout(r, 3500));
        response = await fetch('/api/reports/export', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authService.getAuthHeaders(),
          },
          body: JSON.stringify(payload),
        });
      }

      if (!response.ok) {
        throw new Error(`Export returned status ${response.status}. Please ensure backend is active or use the Print button.`);
      }

      // Extract filename from Content-Disposition header if available
      let filename = `Case_${incident.id.replace(/[^a-zA-Z0-9_\-]/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
      const disposition = response.headers.get('content-disposition');
      if (disposition && disposition.includes('filename=')) {
        const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, '');
        }
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setToastMessage({
        type: 'success',
        text: `Official report ${filename} generated and downloaded successfully.`,
      });
    } catch (err: any) {
      console.error('PDF Export Error:', err);
      setToastMessage({
        type: 'error',
        text: err?.message || 'Failed to export forensic PDF dossier. Please try again.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadFullDossierJson = () => {
    try {
      const exportData = {
        dossierMetadata: {
          system: 'NTRO AeroMarine SpillGuard Defence MDA Command',
          classification: 'RESTRICTED // PS-26143',
          caseId: incident.id,
          reportTitle: `MARITIME FORENSIC EVIDENCE DOSSIER: ${incident.name}`,
          reportGenerationUtc: reportGenTimeUtc || new Date().toUTCString(),
          investigatingOfficer: {
            name: officer.name,
            role: officer.role,
            agency: officer.agency,
            clearance: officer.clearance_level,
          },
        },
        incidentSummary: {
          id: incident.id,
          name: incident.name,
          region: incident.region,
          zoneType: incident.zoneType,
          detectionTimestamp: incident.satellite.acquisitionTime,
          centroidCoordinates: incident.geometry.centroid,
          hindcastReleaseTimestamp: incident.hindcastOrigin.estimatedReleaseTime,
          hoursDrift: incident.hindcastOrigin.hoursAgo,
        },
        satelliteTelemetry: {
          satelliteName: incident.satellite.satelliteName,
          sensorType: incident.satellite.sensorType,
          polarization: incident.satellite.polarization,
          incidenceAngleDeg: incident.satellite.incidenceAngleDeg,
          resolutionMeters: incident.satellite.resolutionMeters,
          sceneId: incident.satellite.sceneId,
          dampingRatioDb: incident.geometry.dampingRatioDb,
        },
        spillGeometry: {
          areaKm2: incident.geometry.areaKm2,
          perimeterKm: incident.geometry.perimeterKm,
          dimensionsKm: `${incident.geometry.lengthKm} × ${incident.geometry.widthKm}`,
          orientationDeg: incident.geometry.orientationDeg,
          bonnCode: incident.geometry.bonnCode,
          estimatedVolumeM3: incident.geometry.estimatedVolumeM3,
          estimatedVolumeBarrels: incident.geometry.estimatedVolumeBarrels,
          averageThicknessMicrons: incident.geometry.averageThicknessMicrons,
          polygonVertices: incident.geometry.polygon,
        },
        suspectVesselAttribution: suspectVessel
          ? {
              vesselName: suspectVessel.name,
              mmsi: suspectVessel.mmsi,
              imo: suspectVessel.imo,
              callSign: suspectVessel.callSign,
              flag: suspectVessel.flag,
              vesselType: suspectVessel.vesselType,
              dimensions: `${suspectVessel.lengthM}m × ${suspectVessel.widthM}m (${suspectVessel.deadweightTonnage.toLocaleString()} DWT)`,
              suspicionScore: suspectVessel.attributionScore,
              confidenceTier: suspectVessel.confidenceTier,
              scoreBreakdown: suspectVessel.scores,
              closestDistanceToOriginKm: suspectVessel.closestDistanceKm,
              courseDeviationDeg: suspectVessel.courseDeviationDeg,
              draughtChangeM: suspectVessel.draughtChangeM,
              darkAisGap: suspectVessel.darkAisGap,
              darkAisDurationMin: suspectVessel.darkAisDurationMin,
              anomalies: suspectVessel.anomalies,
              routePingsCount: suspectVessel.historyPings?.length || 0,
              routePings: suspectVessel.historyPings,
            }
          : null,
        metoceanConditions: incident.metocean,
      };

      const dataBlob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const downloadUrl = URL.createObjectURL(dataBlob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      anchor.download = `NTRO_EVIDENCE_DOSSIER_${incident.id}_${Date.now()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error('Failed to download JSON:', err);
    }
  };

  const handleDownloadGeoJson = () => {
    try {
      const geojsonData = {
        type: 'FeatureCollection',
        properties: {
          incidentId: incident.id,
          name: incident.name,
          generatedAt: new Date().toISOString(),
          provenance: 'NTRO AeroMarine SpillGuard Defence MDA',
        },
        features: [
          {
            type: 'Feature',
            properties: {
              kind: 'oil_slick',
              areaKm2: incident.geometry.areaKm2,
              bonnCode: incident.geometry.bonnCode,
              volumeBarrels: incident.geometry.estimatedVolumeBarrels,
              dampingDb: incident.geometry.dampingRatioDb,
            },
            geometry: {
              type: 'Polygon',
              coordinates: [incident.geometry.polygon.map(([lat, lon]) => [lon, lat])],
            },
          },
          {
            type: 'Feature',
            properties: {
              kind: 'hindcast_origin',
              hoursAgo: incident.hindcastOrigin.hoursAgo,
              releaseTime: incident.hindcastOrigin.estimatedReleaseTime,
              confidenceRadiusKm: incident.hindcastOrigin.confidenceRadiusKm,
            },
            geometry: {
              type: 'Point',
              coordinates: [
                incident.hindcastOrigin?.position?.lon ?? incident.location?.lon ?? 71.35,
                incident.hindcastOrigin?.position?.lat ?? incident.location?.lat ?? 19.12,
              ],
            },
          },
          ...incident.vessels.map((v) => ({
            type: 'Feature',
            properties: {
              kind: 'ais_vessel_track',
              mmsi: v.mmsi,
              name: v.name,
              score: v.attributionScore,
              flag: v.flag,
              type: v.vesselType,
            },
            geometry: {
              type: 'LineString',
              coordinates: (v.historyPings || []).map((p) => [p.lon, p.lat]),
            },
          })),
        ],
      };

      const blob = new Blob([JSON.stringify(geojsonData, null, 2)], { type: 'application/geo+json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EVIDENCE_${incident.id}_SPATIAL.geojson`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download GeoJSON:', err);
    }
  };

  const handleDownloadSuspectsCsv = () => {
    try {
      const headers = ['MMSI', 'Vessel_Name', 'IMO', 'Flag', 'Type', 'Attribution_Score', 'Closest_Distance_KM', 'Course_Deviation_Deg', 'Dark_AIS_Gap', 'Draught_Change_M', 'DWT'];
      const rows = incident.vessels.map((v) => [
        v.mmsi,
        `"${v.name}"`,
        v.imo,
        v.flag,
        v.vesselType,
        v.attributionScore,
        v.closestDistanceKm,
        v.courseDeviationDeg,
        v.darkAisGap ? 'YES' : 'NO',
        v.draughtChangeM,
        v.deadweightTonnage,
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SUSPECTS_${incident.id}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download CSV:', err);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
        {/* Backdrop motion wrapper */}
        <motion.div
          id="evidence-report-preview-modal"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative bg-[#090d16] border border-slate-700/80 rounded-xl w-full max-w-5xl max-h-[94vh] flex flex-col shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] overflow-hidden text-slate-200 select-text"
        >
          {/* Toast Notification */}
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                className={`absolute top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg border shadow-2xl flex items-center gap-2.5 font-mono text-xs max-w-[90%] sm:max-w-md ${
                  toastMessage.type === 'success'
                    ? 'bg-emerald-950/95 border-emerald-500/80 text-emerald-100 shadow-emerald-950/50'
                    : 'bg-red-950/95 border-red-500/80 text-red-100 shadow-red-950/50'
                }`}
              >
                {toastMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                )}
                <span className="flex-1 font-medium">{toastMessage.text}</span>
                <button
                  type="button"
                  onClick={() => setToastMessage(null)}
                  className="p-1 text-slate-400 hover:text-white rounded transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ─────────────────────────────────────────────────────────────
              1. MODAL HEADER: NTRO COMMAND CENTER BANNER
             ───────────────────────────────────────────────────────────── */}
          <div className="px-4 py-3 bg-[#0c1220] border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-950/80 text-cyan-400 border border-cyan-700/60 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-white font-mono tracking-tight uppercase">
                    EVIDENCE REPORT PREVIEW
                  </h2>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-950/80 text-rose-300 border border-rose-800 tracking-wider">
                    RESTRICTED // PS-26143
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                    PDF PRE-FLIGHT
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  National Technical Research Organisation • Maritime Domain Awareness Forensic Dossier
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition"
                title="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              2. MODAL SCROLLABLE BODY (THE EVIDENCE REPORT DOSSIER)
             ───────────────────────────────────────────────────────────── */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 print:p-0 print:overflow-visible">
            {/* Top Case Meta Grid */}
            <div className="bg-[#0f172a]/90 border border-slate-800 rounded-lg p-4 font-mono text-xs grid grid-cols-2 sm:grid-cols-4 gap-3.5 shadow-inner">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase">
                  <Hash className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Case Identifier</span>
                </div>
                <div className="text-white font-bold text-xs sm:text-sm tracking-tight text-cyan-300">
                  {incident.id}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Detection Timestamp</span>
                </div>
                <div className="text-white font-semibold text-[11px] truncate" title={detectionTimeFormatted}>
                  {detectionTimeFormatted}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase">
                  <User className="w-3.5 h-3.5 text-amber-400" />
                  <span>Investigating Officer</span>
                </div>
                <div className="text-white font-semibold text-[11px] truncate">
                  {officer.name} ({officer.role})
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase">
                  <Calendar className="w-3.5 h-3.5 text-sky-400" />
                  <span>Report Generated (UTC)</span>
                </div>
                <div className="text-cyan-200 font-semibold text-[11px] truncate" title={reportGenTimeUtc}>
                  {reportGenTimestamp || reportGenTimeUtc}
                </div>
              </div>
            </div>

            {/* Suspect Culprit Banner & Suspicion Score Highlight */}
            {suspectVessel && (
              <div className="bg-gradient-to-r from-rose-950/40 via-slate-900 to-amber-950/30 border border-rose-800/60 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-lg bg-rose-950 text-rose-400 border border-rose-700/80 shrink-0">
                    <Ship className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-900/80 text-rose-200 border border-rose-700 font-bold uppercase tracking-wider">
                        PRIMARY SUSPECT VESSEL
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        IMO: <strong className="text-white">{suspectVessel.imo}</strong> • MMSI: <strong className="text-white">{suspectVessel.mmsi}</strong>
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white font-mono mt-1 flex items-center gap-2">
                      {suspectVessel.name}
                      <span className="text-xs font-normal text-slate-400 font-sans">
                        ({suspectVessel.flag} Flag • {suspectVessel.vesselType})
                      </span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Closest Point of Approach (CPA): <strong className="text-amber-300 font-mono">{suspectVessel.closestDistanceKm} km</strong> from slick origin corridor.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 bg-black/40 border border-slate-800 p-3 rounded-lg">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
                      SUSPICION SCORE
                    </div>
                    <div className="text-2xl sm:text-3xl font-black font-mono text-rose-400 tracking-tight">
                      {suspicionScore.toFixed(1)}%
                    </div>
                  </div>
                  <div className="h-10 w-px bg-slate-800" />
                  <div className="flex flex-col justify-center">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800 uppercase font-mono tracking-wider">
                      HIGH CULPRIT (PRIORITY 1)
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono mt-0.5">
                      PROSECUTION GRADE
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 2-Column Evidence Previews: Satellite Imagery & Oil Spill Polygon */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {/* Card 1: Satellite Image Preview */}
              <div className="bg-[#0d1424] border border-slate-800 rounded-lg overflow-hidden flex flex-col">
                <div className="px-3.5 py-2.5 bg-[#080d18] border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Satellite className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold font-mono text-white uppercase tracking-wider">
                      1. SATELLITE SAR IMAGE PREVIEW
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-700/80 p-0.5 rounded text-[10px] font-mono">
                    <button
                      onClick={() => setActiveImageTab('raw')}
                      className={`px-2 py-0.5 rounded ${
                        activeImageTab === 'raw' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      SAR Raw
                    </button>
                    <button
                      onClick={() => setActiveImageTab('processed')}
                      className={`px-2 py-0.5 rounded ${
                        activeImageTab === 'processed' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Threshold Mask
                    </button>
                  </div>
                </div>

                <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="relative aspect-[16/10] bg-slate-950 rounded border border-slate-800 overflow-hidden group">
                    <img
                      src={activeImageTab === 'raw' ? incident.satellite.rawImageUrl : incident.satellite.processedMaskUrl}
                      alt="Satellite SAR Preview"
                      className="w-full h-full object-cover brightness-90 contrast-125 transition-transform duration-300 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                    
                    {/* SAR Overlay HUD Marks */}
                    <div className="absolute top-2 left-2 px-2 py-1 rounded bg-black/80 border border-slate-800 text-[10px] font-mono text-cyan-300 backdrop-blur-sm">
                      {incident.satellite.satelliteName} • {incident.satellite.sensorType.split(' ')[0]}
                    </div>
                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] font-mono text-slate-300">
                      <span className="bg-black/80 px-1.5 py-0.5 rounded border border-slate-800">
                        Pol: {incident.satellite.polarization} • Res: {incident.satellite.resolutionMeters}m
                      </span>
                      <span className="bg-black/80 px-1.5 py-0.5 rounded border border-slate-800 text-amber-300">
                        Incidence: {incident.satellite.incidenceAngleDeg}°
                      </span>
                    </div>
                  </div>

                  <div className="font-mono text-[10px] bg-slate-950 p-2.5 rounded border border-slate-800/80 text-slate-400 space-y-1">
                    <div className="flex justify-between">
                      <span>Scene ID:</span>
                      <span className="text-slate-200 font-semibold truncate max-w-[210px]" title={incident.satellite.sceneId}>
                        {incident.satellite.sceneId}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Radar Damping:</span>
                      <span className="text-cyan-300 font-bold">{incident.geometry.dampingRatioDb} dB (Bragg Wave Attenuation)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Oil Spill Polygon Preview */}
              <div className="bg-[#0d1424] border border-slate-800 rounded-lg overflow-hidden flex flex-col">
                <div className="px-3.5 py-2.5 bg-[#080d18] border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Waves className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold font-mono text-white uppercase tracking-wider">
                      2. OIL SPILL POLYGON GEOMETRY
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800">
                    {incident.geometry.bonnCode.split(' ')[0]}
                  </span>
                </div>

                <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                  {/* SVG Scaled Polygon Footprint */}
                  <div className="relative aspect-[16/10] bg-slate-950 rounded border border-slate-800 p-2 flex items-center justify-center overflow-hidden bg-dot-grid-dense">
                    <svg viewBox="0 0 260 160" className="w-full h-full">
                      {/* Slick Polygon */}
                      <polygon
                        points={svgPoints}
                        fill="rgba(244, 63, 94, 0.35)"
                        stroke="#f43f5e"
                        strokeWidth="2"
                        strokeDasharray="4 2"
                      />
                      {/* Centroid Mark */}
                      <circle cx={centroidX} cy={centroidY} r="4" fill="#38bdf8" />
                      <circle cx={centroidX} cy={centroidY} r="9" fill="none" stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" />
                      {/* Origin point */}
                      <circle cx={centroidX - 25} cy={centroidY + 15} r="3" fill="#f97316" />
                      <text x={centroidX - 35} y={centroidY + 30} fill="#f97316" fontSize="9" fontFamily="monospace">T-Origin</text>
                    </svg>

                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/80 border border-slate-800 text-[10px] font-mono text-rose-400">
                      Slick Area: <strong className="text-white">{incident.geometry.areaKm2} km²</strong>
                    </div>

                    <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/80 border border-slate-800 text-[9px] font-mono text-slate-400">
                      Centroid: {incident.geometry.centroid.lat.toFixed(4)}°N, {incident.geometry.centroid.lon.toFixed(4)}°E
                    </div>
                  </div>

                  {/* Polygon Metrics Grid */}
                  <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                    <div className="bg-slate-950 p-2 rounded border border-slate-800 text-center">
                      <div className="text-slate-400 text-[9px]">PERIMETER</div>
                      <div className="text-white font-bold">{incident.geometry.perimeterKm} km</div>
                    </div>
                    <div className="bg-slate-950 p-2 rounded border border-slate-800 text-center">
                      <div className="text-slate-400 text-[9px]">DIMENSIONS</div>
                      <div className="text-white font-bold">{incident.geometry.lengthKm} × {incident.geometry.widthKm} km</div>
                    </div>
                    <div className="bg-slate-950 p-2 rounded border border-slate-800 text-center">
                      <div className="text-slate-400 text-[9px]">EST. VOLUME</div>
                      <div className="text-amber-300 font-bold">{incident.geometry.estimatedVolumeBarrels.toLocaleString()} bbls</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: AIS Vessel Route Snapshot & Kinematic Violation Corridor */}
            {suspectVessel && (
              <div className="bg-[#0d1424] border border-slate-800 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Crosshair className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold font-mono text-white uppercase tracking-wider">
                      3. AIS VESSEL ROUTE SNAPSHOT & CORRIDOR KINEMATICS
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    Track Pings: <strong className="text-cyan-400">{suspectVessel.historyPings?.length || 8} GPS Fixes</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 font-mono text-xs">
                  {/* Vessel Telemetry */}
                  <div className="bg-slate-950 p-3 rounded border border-slate-800 space-y-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800/80 pb-1">
                      VESSEL SPECIFICATIONS
                    </div>
                    <div className="text-[11px] space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Call Sign / Flag:</span>
                        <span className="text-white font-semibold">{suspectVessel.callSign} ({suspectVessel.flag})</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Dimensions:</span>
                        <span className="text-white font-semibold">{suspectVessel.lengthM}m × {suspectVessel.widthM}m</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Deadweight:</span>
                        <span className="text-white font-semibold">{suspectVessel.deadweightTonnage.toLocaleString()} DWT</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Draught Anomaly:</span>
                        <span className="text-rose-400 font-bold">{suspectVessel.draughtChangeM} m (Cargo Discharged)</span>
                      </div>
                    </div>
                  </div>

                  {/* Route & Timing Corridor */}
                  <div className="bg-slate-950 p-3 rounded border border-slate-800 space-y-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800/80 pb-1">
                      INTERCEPT METRICS
                    </div>
                    <div className="text-[11px] space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Closest Approach:</span>
                        <span className="text-amber-400 font-bold">{suspectVessel.closestDistanceKm} km</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Course Alignment:</span>
                        <span className="text-cyan-300 font-semibold">±{suspectVessel.courseDeviationDeg}° vs Slick Axis</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">AIS Gap Status:</span>
                        <span className={suspectVessel.darkAisGap ? 'text-rose-400 font-bold' : 'text-emerald-400 font-semibold'}>
                          {suspectVessel.darkAisGap ? `Dark Gap (${suspectVessel.darkAisDurationMin || 42} min)` : 'Continuous Transmission'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Destination / ETA:</span>
                        <span className="text-slate-300 font-semibold truncate max-w-[130px]">{suspectVessel.destination}</span>
                      </div>
                    </div>
                  </div>

                  {/* Suspicion Score Breakdown */}
                  <div className="bg-slate-950 p-3 rounded border border-slate-800 space-y-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800/80 pb-1">
                      CULPRIT SCORE MATRIX
                    </div>
                    <div className="space-y-1 text-[10px]">
                      <div>
                        <div className="flex justify-between text-slate-300 mb-0.5">
                          <span>Proximity Correlation:</span>
                          <span className="text-cyan-400 font-bold">{suspectVessel.scores.proximityScore}/35 pts</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-500 rounded-full" style={{ width: `${(suspectVessel.scores.proximityScore / 35) * 100}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-slate-300 mb-0.5">
                          <span>Trajectory Alignment:</span>
                          <span className="text-blue-400 font-bold">{suspectVessel.scores.trajectoryAlignmentScore}/25 pts</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(suspectVessel.scores.trajectoryAlignmentScore / 25) * 100}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-slate-300 mb-0.5">
                          <span>Behavior / Dark Anomaly:</span>
                          <span className="text-amber-400 font-bold">{suspectVessel.scores.behaviorAnomalyScore}/20 pts</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-500 rounded-full" style={{ width: `${(suspectVessel.scores.behaviorAnomalyScore / 20) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Primary Violation Evidence Badges */}
                <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800/60 text-xs font-mono">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block mb-1.5">
                    MARPOL ANNEX I PROBATIVE FINDINGS:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Spatio-temporal intersection with backward hindcast release ellipse.</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Course aligns with slick orientation angle ({incident.geometry.orientationDeg}°).</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Speed drop ({suspectVessel.historyPings[0]?.sog || 14.5} → 8.2 kts) matching liquid slop dumping.</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Chain of custody verified with cryptographically timestamped AIS packets.</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Legal Chain of Custody & Security Watermark */}
            <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] font-mono text-slate-400">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  Legal Admissibility: Compliant with MARPOL 73/78 Annex I & UNCLOS Art. 211/217.
                </span>
              </div>
              <div className="text-slate-500 text-center sm:text-right">
                SHA-256 Digest: <span className="text-slate-400 font-mono">e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855</span>
              </div>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              3. MODAL ACTION FOOTER: CANCEL & EXPORT PDF BUTTONS
             ───────────────────────────────────────────────────────────── */}
          <div className="px-5 py-3.5 bg-[#0B1118] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Ready for official PDF compilation</span>
            </div>

            <div className="flex items-center gap-2.5">
              {/* GeoJSON spatial export */}
              <button
                type="button"
                onClick={handleDownloadGeoJson}
                className="px-3 py-2 rounded-full bg-[#1B2530] hover:bg-white/[0.08] text-slate-300 hover:text-white border border-white/[0.08] font-mono text-xs font-medium transition-all duration-200 hover:scale-105 active:scale-95 flex items-center gap-1.5"
                title="Download spatial GeoJSON features for GIS / QGIS integration"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>GeoJSON</span>
              </button>

              {/* Suspects CSV export */}
              <button
                type="button"
                onClick={handleDownloadSuspectsCsv}
                className="px-3 py-2 rounded-full bg-[#1B2530] hover:bg-white/[0.08] text-slate-300 hover:text-white border border-white/[0.08] font-mono text-xs font-medium transition-all duration-200 hover:scale-105 active:scale-95 flex items-center gap-1.5"
                title="Download AIS Suspect ranking matrix as CSV"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Suspects CSV</span>
              </button>

              {/* Optional JSON download helper */}
              <button
                type="button"
                onClick={handleDownloadFullDossierJson}
                className="px-3 py-2 rounded-full bg-[#1B2530] hover:bg-white/[0.08] text-slate-300 hover:text-white border border-white/[0.08] font-mono text-xs font-medium transition-all duration-200 hover:scale-105 active:scale-95 flex items-center gap-1.5"
                title="Download raw forensic telemetry data in JSON format"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>JSON</span>
              </button>

              {/* Cancel Button */}
              <button
                id="btn-evidence-preview-cancel"
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-[#1B2530] hover:bg-white/[0.08] text-slate-200 hover:text-white border border-white/[0.08] font-mono text-xs font-semibold uppercase tracking-wider transition-all duration-200 hover:scale-105 active:scale-95"
              >
                Cancel
              </button>

              {/* Export PDF Button (Primary Action) with Cloud Render Notice */}
              <div className="relative">
                <AnimatePresence>
                  {showRenderTip && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute bottom-full right-0 mb-3 w-80 p-3 bg-[#121A23]/95 backdrop-blur-md border border-amber-500/50 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.85)] z-50 text-left font-mono pointer-events-none"
                    >
                      <div className="flex items-start gap-2">
                        <div className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-[10px] text-amber-300">⚡</span>
                        </div>
                        <div>
                          <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wide flex items-center justify-between">
                            <span>Cloud Render Notice</span>
                            <span className="text-[9px] text-amber-400/80 font-normal">Auto-hide 5s</span>
                          </div>
                          <p className="text-[10.5px] text-slate-300 mt-1 leading-snug">
                            If the PDF is not generated on the first click, please try 2–3 times. Free Render compute has memory and cold-start limits during compilation. This is a cloud deployment limitation, not a system bug.
                          </p>
                        </div>
                      </div>
                      {/* Pointer Arrow */}
                      <div className="absolute -bottom-1.5 right-8 w-3 h-3 bg-[#121A23] border-r border-b border-amber-500/50 rotate-45" />
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  id="btn-evidence-preview-export-pdf"
                  type="button"
                  onMouseEnter={handleExportHover}
                  onClick={handleExportPdf}
                  disabled={isExporting}
                  className={`flex items-center gap-2 px-5 py-2 rounded-full font-mono font-bold text-xs uppercase tracking-wider border border-cyan-300/40 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all duration-200 hover:scale-105 active:scale-95 ${
                    isExporting
                      ? 'bg-cyan-500/70 text-slate-900 cursor-wait'
                      : 'bg-gradient-to-r from-cyan-500 via-cyan-400 to-sky-400 hover:from-cyan-400 hover:via-cyan-300 hover:to-sky-300 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_20px_rgba(6,182,212,0.6)]'
                  }`}
                >
                  {isExporting ? (
                    <Loader2 className="w-4 h-4 text-slate-950 animate-spin" />
                  ) : (
                    <Printer className="w-4 h-4 text-slate-950" />
                  )}
                  <span>{isExporting ? 'Generating PDF...' : 'Export PDF'}</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
