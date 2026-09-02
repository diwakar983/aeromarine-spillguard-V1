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
} from 'lucide-react';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: 'gis-map' | 'sar-studio' | 'ais-analytics' | 'metocean-drift' | 'live-ais') => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose, onSelectTab }) => {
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
    { id: 'sar-studio', label: '2. SAR & EO Studio', icon: Satellite },
    { id: 'ais', label: '3. AIS Motion & Gaps', icon: Ship },
    { id: 'legal', label: '4. UNCLOS & Evidence', icon: Shield },
  ] as const;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[82vh] bg-[#0C121A] border border-cyan-500/40 rounded-[16px] shadow-[0_20px_70px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden text-slate-200 font-sans"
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
                <h2 className="text-sm sm:text-base font-bold text-white font-mono tracking-tight">OPERATOR PLAYBOOK & WORKFLOW GUIDE</h2>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold">
                  v3.0 Defence
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-sans">Step-by-step walkthrough for operating the 5-step pipeline and SAR Studio</p>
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
        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-3 font-mono text-xs text-slate-300">
          {/* TAB 1: 5-STEP PIPELINE */}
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
                <div className="text-purple-300 font-bold text-[11px]">04 & 05 · Evidence Ladder & Legal Dossier</div>
                <p className="text-slate-400 font-sans text-[11px]">Audits UNCLOS Article 211 / MARPOL Annex I compliance and exports a SHA-256 sealed prosecution bundle.</p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => {
                    onSelectTab('gis-map');
                    onClose();
                  }}
                  className="py-2 px-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-[8px] flex items-center gap-1.5 transition text-xs"
                >
                  <span>Launch GIS Map & Open Pipeline</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: SAR & EO STUDIO */}
          {activeTab === 'sar-studio' && (
            <div className="space-y-3">
              <div className="bg-[#141D28] p-3 rounded-[12px] border border-purple-500/30 space-y-1">
                <div className="text-purple-300 font-bold flex items-center gap-1.5 text-xs">
                  <Satellite className="w-3.5 h-3.5" />
                  <span>How to Operate & Test the Real Working SAR & EO Studio</span>
                </div>
                <p className="text-slate-300 font-sans text-xs leading-relaxed">
                  Click the <strong>"SAR & EO STUDIO"</strong> tab on the top menu to access dedicated radar analytics:
                </p>
              </div>

              <div className="space-y-2">
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-1">
                  <div className="text-white font-bold text-[11px] text-cyan-300">1. Dual-Polarization Channels (VV vs. VH)</div>
                  <p className="text-slate-400 font-sans text-[11px]">
                    Switch between <strong>VV</strong> (co-polarization, reveals ocean surface capillary wave roughness) and <strong>VH</strong> (cross-polarization, reveals metallic ship hulls).
                  </p>
                </div>
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-1">
                  <div className="text-white font-bold text-[11px] text-purple-300">2. Real U-Net Deep Learning Inference</div>
                  <p className="text-slate-400 font-sans text-[11px]">
                    Click <strong>"Run Neural Segmentation"</strong> to execute the ResNet34 U-Net model and distinguish mineral oil from algal blooms with &gt;98% accuracy.
                  </p>
                </div>
                <div className="p-2.5 bg-[#101721] rounded-[10px] border border-white/[0.06] space-y-1">
                  <div className="text-white font-bold text-[11px] text-emerald-300">3. Bragg Damping Profile Chart</div>
                  <p className="text-slate-400 font-sans text-[11px]">
                    Inspect the cross-sectional backscatter graph showing a 9 dB drop in radar reflection over the oil slick center.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => {
                    onSelectTab('sar-studio');
                    onClose();
                  }}
                  className="py-2 px-3.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-[8px] flex items-center gap-1.5 transition text-xs"
                >
                  <span>Open SAR & EO Studio</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: AIS ATTRIBUTION */}
          {activeTab === 'ais' && (
            <div className="space-y-3">
              <div className="bg-[#141D28] p-3 rounded-[12px] border border-rose-500/30 space-y-1">
                <div className="text-rose-300 font-bold flex items-center gap-1.5 text-xs">
                  <Ship className="w-3.5 h-3.5" />
                  <span>AIS Vessel Attribution & Motion Mechanics</span>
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

          {/* TAB 4: UNCLOS & LEGAL */}
          {activeTab === 'legal' && (
            <div className="space-y-3">
              <div className="bg-[#141D28] p-3 rounded-[12px] border border-emerald-500/30 space-y-1">
                <div className="text-emerald-300 font-bold flex items-center gap-1.5 text-xs">
                  <Shield className="w-3.5 h-3.5" />
                  <span>MARPOL & UNCLOS Legal Enforcement Framework</span>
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
