/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  HelpCircle,
  Satellite,
  Ship,
  Shield,
  Activity,
  ChevronRight,
  Target,
  Sparkles,
  Layers,
  RotateCcw,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  Cpu,
  BarChart3,
  Waves,
  Sliders,
  FileCheck2,
  Compass,
  AlertTriangle,
  Info,
} from 'lucide-react';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: 'gis-map' | 'sar-studio' | 'ais-analytics' | 'metocean-drift' | 'live-ais') => void;
  onOpenPipeline?: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose, onSelectTab, onOpenPipeline }) => {
  const [activeTab, setActiveTab] = useState<'pipeline' | 'sar-studio' | 'ais' | 'legal'>('pipeline');

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const TABS = [
    { id: 'pipeline', label: '1. 5-Step Pipeline', icon: Activity },
    { id: 'sar-studio', label: '2. SAR & EO Studio Guide', icon: Satellite },
    { id: 'ais', label: '3. AIS Motion & Gaps', icon: Ship },
    { id: 'legal', label: '4. UNCLOS & Evidence', icon: Shield },
  ] as const;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 select-none"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[85vh] bg-[#0C121A] border border-cyan-500/40 rounded-[16px] shadow-[0_20px_70px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden text-slate-200 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-[#080D14] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white font-mono tracking-tight">OPERATOR PLAYBOOK &amp; WORKFLOW GUIDE</h2>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold">
                  v3.0 Defence
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-sans">Step-by-step instructions for operating SAR &amp; EO Studio, custom image upload, and 5-step pipeline</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-[#1B2530] hover:bg-[#2A3746] text-slate-400 hover:text-white flex items-center justify-center transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Tabs Bar */}
        <div className="flex items-center border-b border-white/[0.08] bg-[#0A1017] px-3 gap-1 overflow-x-auto shrink-0 select-none">
          {TABS.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 py-2.5 px-3 text-xs font-mono font-bold transition-all border-b-2 whitespace-nowrap ${
                  isActive
                    ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/[0.02]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Content Body */}
        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 font-mono text-xs text-slate-300">
          {/* ─────────────────────────────────────────────────────────────
              TAB 2: SAR & EO STUDIO (COMPREHENSIVE UPLOAD & RESULT GUIDE)
             ───────────────────────────────────────────────────────────── */}
          {activeTab === 'sar-studio' && (
            <div className="space-y-4 font-sans">
              {/* Top Banner */}
              <div className="bg-[#141D28] p-3.5 rounded-[12px] border border-cyan-500/40 space-y-1">
                <div className="text-cyan-300 font-bold flex items-center gap-2 text-xs font-mono">
                  <Satellite className="w-4 h-4 text-cyan-400" />
                  <span>SAR &amp; EO Studio: Image Upload &amp; Analysis User Guide</span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed">
                  The <strong>SAR &amp; EO Studio</strong> allows operators to inspect microwave radar backscatter, upload custom satellite scenes, execute deep neural segmentation, and extract court-admissible slick geometry in real-time.
                </p>
              </div>

              {/* STEP 1: How to Upload & Supported Formats */}
              <div className="p-3.5 bg-[#101721] rounded-[12px] border border-white/[0.08] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-400">
                  <Upload className="w-3.5 h-3.5" />
                  <span>STEP 1: HOW TO UPLOAD SATELLITE IMAGES</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-[8px] bg-[#090F16] border border-white/[0.06] space-y-1">
                    <span className="text-cyan-300 font-mono font-bold text-[11px]">📁 Upload Methods:</span>
                    <ul className="text-slate-300 text-[11px] list-disc list-inside space-y-0.5">
                      <li>Click the <strong>"Upload Custom SAR / EO Scene"</strong> button inside the studio.</li>
                      <li>Or <strong>Drag &amp; Drop</strong> any satellite image or screenshot directly onto the radar viewport.</li>
                    </ul>
                  </div>

                  <div className="p-2.5 rounded-[8px] bg-[#090F16] border border-white/[0.06] space-y-1">
                    <span className="text-emerald-300 font-mono font-bold text-[11px]">📋 Supported File Formats:</span>
                    <ul className="text-slate-300 text-[11px] list-disc list-inside space-y-0.5">
                      <li><strong>GeoTIFF</strong> (<code className="text-cyan-300">.tif</code>, <code className="text-cyan-300">.tiff</code>) with georeference tags.</li>
                      <li><strong>Standard Images</strong> (<code className="text-cyan-300">.png</code>, <code className="text-cyan-300">.jpg</code>, <code className="text-cyan-300">.jpeg</code>, <code className="text-cyan-300">.webp</code>).</li>
                      <li><strong>File Size</strong>: Up to 50 MB per satellite scene.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* STEP 2: Which Type of Images to Upload */}
              <div className="p-3.5 bg-[#101721] rounded-[12px] border border-white/[0.08] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-purple-400">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>STEP 2: WHICH TYPES OF IMAGERY TO USE</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-[8px] bg-[#090F16] border border-white/[0.06] space-y-1">
                    <div className="flex items-center gap-1.5 text-cyan-300 font-mono font-bold text-[11px]">
                      <Satellite className="w-3 h-3 text-cyan-400" />
                      <span>1. SAR Microwave Radar (Recommended)</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      • <strong>Sentinel-1 C-Band</strong>, <strong>RADARSAT-2</strong>, <strong>TerraSAR-X</strong>, <strong>ALOS-2</strong>.<br />
                      • Use <strong>VV Polarization</strong> (vertical co-pol) for clear ocean wave damping or <strong>VH</strong> for ship targets.
                    </p>
                  </div>

                  <div className="p-2.5 rounded-[8px] bg-[#090F16] border border-white/[0.06] space-y-1">
                    <div className="flex items-center gap-1.5 text-purple-300 font-mono font-bold text-[11px]">
                      <Sparkles className="w-3 h-3 text-purple-400" />
                      <span>2. Optical Multi-Spectral (EO)</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      • <strong>Sentinel-2 MSI</strong> or <strong>Landsat-8/9</strong> true-color RGB / SWIR.<br />
                      • Used to validate look-alikes, river sediment plumes, and biogenic algae blooms.
                    </p>
                  </div>
                </div>
              </div>

              {/* STEP 3: How to Process & View Results */}
              <div className="p-3.5 bg-[#101721] rounded-[12px] border border-white/[0.08] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-400">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>STEP 3: HOW TO RUN ANALYSIS &amp; VIEW RESULTS</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-[8px] bg-[#090F16] border border-white/[0.06] space-y-1">
                    <span className="text-purple-300 font-mono font-bold text-[11px]">Click on "AI Spectral &amp; Look-Alike Validation":</span>
                    <p className="text-slate-300 text-[11px]">
                      Click on <strong>"AI Spectral &amp; Look-Alike Validation"</strong>. The deep learning model identifies dark ocean clusters, separates look-alikes, and creates clean vector polygons.
                    </p>
                  </div>

                  <div className="p-2.5 rounded-[8px] bg-[#090F16] border border-white/[0.06] space-y-1">
                    <span className="text-emerald-300 font-mono font-bold text-[11px]">Reading Calculated Forensic Properties:</span>
                    <div className="grid grid-cols-2 gap-1.5 mt-1 text-[10px] font-mono">
                      <div className="p-1.5 rounded bg-[#070B10] text-slate-300 border border-white/[0.04]">
                        • <strong>Surface Area:</strong> Precise slick size in km² &amp; Ha.
                      </div>
                      <div className="p-1.5 rounded bg-[#070B10] text-slate-300 border border-white/[0.04]">
                        • <strong>Volume:</strong> Estimated barrels (bbl) via Bonn-4 code.
                      </div>
                      <div className="p-1.5 rounded bg-[#070B10] text-slate-300 border border-white/[0.04]">
                        • <strong>Bragg Damping:</strong> 8-12 dB wave damping cross-section.
                      </div>
                      <div className="p-1.5 rounded bg-[#070B10] text-slate-300 border border-white/[0.04]">
                        • <strong>Wind Test:</strong> Validates &gt;4 kts to rule out false positives.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400 font-mono">
                  Ready to test with live satellite scenes or custom uploads.
                </span>
                <button
                  onClick={() => {
                    onSelectTab('sar-studio');
                    onClose();
                  }}
                  className="w-full sm:w-auto py-2 px-4 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-bold rounded-[8px] flex items-center justify-center gap-1.5 transition text-xs font-mono shadow-md"
                >
                  <Satellite className="w-3.5 h-3.5" />
                  <span>OPEN SAR &amp; EO STUDIO NOW</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 1: 5-STEP PIPELINE
             ───────────────────────────────────────────────────────────── */}
          {activeTab === 'pipeline' && (
            <div className="space-y-3">
              <div className="bg-[#141D28] p-3 rounded-[12px] border border-cyan-500/30 space-y-1">
                <div className="text-cyan-400 font-bold flex items-center gap-1.5 text-xs">
                  <Activity className="w-3.5 h-3.5" />
                  <span>How to Run the 5-Step Intelligence Investigation Pipeline</span>
                </div>
                <p className="text-slate-300 font-sans text-xs leading-relaxed">
                  On the Tactical GIS Map, click <strong>"◀ Show Suspects / Pipeline"</strong> on the top-right header to open the interactive panel:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-0.5">
                  <div className="text-cyan-300 font-bold text-[11px]">00 · Case Overview</div>
                  <p className="text-slate-400 font-sans text-[11px]">Displays slick area, estimated drift window, candidate probability, and dark gap duration.</p>
                </div>
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-0.5">
                  <div className="text-emerald-300 font-bold text-[11px]">01 · SAR Detection</div>
                  <p className="text-slate-400 font-sans text-[11px]">Quantifies C-Band Bragg wave attenuation (-4.2 dB) and Bonn-3 metallic sheen classification.</p>
                </div>
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-0.5">
                  <div className="text-amber-300 font-bold text-[11px]">02 · Lagrangian RK4 Origin</div>
                  <p className="text-slate-400 font-sans text-[11px]">Reconstructs spill release locus with leeway windage (3%) and Stokes drift.</p>
                </div>
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-0.5">
                  <div className="text-rose-300 font-bold text-[11px]">03 · AIS Vessel Attribution</div>
                  <p className="text-slate-400 font-sans text-[11px]">Ranks candidate ships by Closest Point of Approach (CPA), speed throttling, and transponder dark gaps.</p>
                </div>
              </div>

              <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-0.5">
                <div className="text-purple-300 font-bold text-[11px]">04 &amp; 05 · Evidence Ladder &amp; Legal Dossier</div>
                <p className="text-slate-400 font-sans text-[11px]">Audits UNCLOS Article 211 / MARPOL Annex I compliance and exports a SHA-256 sealed prosecution bundle.</p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => {
                    onSelectTab('gis-map');
                    if (onOpenPipeline) {
                      onOpenPipeline();
                    }
                    onClose();
                  }}
                  className="py-2 px-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-[8px] flex items-center gap-1.5 transition text-xs"
                >
                  <span>Launch GIS Map &amp; Open Pipeline</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 3: AIS ATTRIBUTION
             ───────────────────────────────────────────────────────────── */}
          {activeTab === 'ais' && (
            <div className="space-y-3">
              <div className="bg-[#141D28] p-3 rounded-[12px] border border-rose-500/30 space-y-1">
                <div className="text-rose-300 font-bold flex items-center gap-1.5 text-xs">
                  <Ship className="w-3.5 h-3.5" />
                  <span>AIS Vessel Attribution &amp; Motion Mechanics</span>
                </div>
                <p className="text-slate-300 font-sans text-xs leading-relaxed">
                  Real-time and historical vessel tracking correlated with oceanographic drift models:
                </p>
              </div>

              <div className="space-y-2">
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-1">
                  <div className="text-white font-bold text-[11px] text-cyan-300">Continuous 60 FPS Ship Gliding</div>
                  <p className="text-slate-400 font-sans text-[11px]">
                    Drag or play the bottom timeline scrubber (-24h to +24h). Vessels smoothly glide along their voyage trajectory with realistic heading rotation.
                  </p>
                </div>
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-1">
                  <div className="text-white font-bold text-[11px] text-amber-300">Dark AIS Transponder Gap Detection</div>
                  <p className="text-slate-400 font-sans text-[11px]">
                    Flags when a vessel intentionally turned off its AIS beacon while passing through the spill release zone (e.g. 42 min gap).
                  </p>
                </div>
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-1">
                  <div className="text-white font-bold text-[11px] text-rose-300">Speed Throttling Anomaly</div>
                  <p className="text-slate-400 font-sans text-[11px]">
                    Detects sudden deceleration down to 6.4 knots during illegal oily bilge discharge, followed by immediate acceleration.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => {
                    onSelectTab('ais-analytics');
                    onClose();
                  }}
                  className="py-2 px-3.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-[8px] flex items-center gap-1.5 transition text-xs"
                >
                  <span>Open AIS Attribution Analytics</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 4: UNCLOS & LEGAL
             ───────────────────────────────────────────────────────────── */}
          {activeTab === 'legal' && (
            <div className="space-y-3">
              <div className="bg-[#141D28] p-3 rounded-[12px] border border-emerald-500/30 space-y-1">
                <div className="text-emerald-300 font-bold flex items-center gap-1.5 text-xs">
                  <Shield className="w-3.5 h-3.5" />
                  <span>MARPOL &amp; UNCLOS Legal Enforcement Framework</span>
                </div>
                <p className="text-slate-300 font-sans text-xs leading-relaxed">
                  Certified chain of custody protocols for coastal state prosecution:
                </p>
              </div>

              <div className="space-y-2">
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-1">
                  <div className="text-white font-bold text-[11px] text-emerald-300">UNCLOS Article 220(3) Rights</div>
                  <p className="text-slate-400 font-sans text-[11px]">
                    Gives coastal states the right to board, inspect, and detain vessels discharging oil within their Exclusive Economic Zone (EEZ).
                  </p>
                </div>
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-1">
                  <div className="text-white font-bold text-[11px] text-cyan-300">SHA-256 Cryptographic Audit Seal</div>
                  <p className="text-slate-400 font-sans text-[11px]">
                    All raw satellite data, hindcast parameters, and AIS pings are cryptographically hashed to guarantee tamper-proof chain of custody.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => {
                    onSelectTab('gis-map');
                    onClose();
                  }}
                  className="py-2 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-[8px] flex items-center gap-1.5 transition text-xs"
                >
                  <span>Return to Command Console</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
