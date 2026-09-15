/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Satellite, Radio, Shield, Activity, Waves, Sparkles } from 'lucide-react';
import spillguardLogo from "../assets/spillguard_logo.jpeg";

interface LoadingScreenProps {
  onFinish?: () => void;
  durationMs?: number;
}

const STATUS_STEPS = [
  { text: 'INITIALIZING SATELLITE SAR U-NET SEGMENTATION...', progress: 20 },
  { text: 'CALIBRATING C-BAND BACKSCATTER TRANSECT ARRAYS...', progress: 45 },
  { text: 'SYNCHRONIZING MARITIME AIS VESSEL POSITIONING FEED...', progress: 70 },
  { text: 'CONFIGURING METOCEAN DRIFT & WEATHERING PHYSICS ENGINE...', progress: 90 },
  { text: 'SYSTEM READY · LAUNCHING AEROMARINE SPILLGUARD', progress: 100 },
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onFinish,
  durationMs = 2600,
}) => {
  const [progress, setProgress] = useState(0);
  const [statusIndex, setStatusIndex] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);

      if (pct < 25) setStatusIndex(0);
      else if (pct < 50) setStatusIndex(1);
      else if (pct < 75) setStatusIndex(2);
      else if (pct < 95) setStatusIndex(3);
      else setStatusIndex(4);

      if (elapsed >= durationMs) {
        clearInterval(interval);
        setIsFadingOut(true);
        setTimeout(() => {
          if (onFinish) onFinish();
        }, 450);
      }
    }, 30);

    return () => clearInterval(interval);
  }, [durationMs, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#070B10] text-slate-100 font-mono select-none transition-all duration-500 ${
        isFadingOut ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Ambient Tactical Grid & Glow Background */}
      <div className="absolute inset-0 bg-[radial-gradient(#0ea5e9_1px,transparent_1px)] [background-size:24px_24px] opacity-20 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070B10] via-transparent to-[#070B10] pointer-events-none" />
      <div className="absolute w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[120px] pointer-events-none animate-pulse" />

      {/* Main Logo & Animated Card Container */}
      <div className="relative z-10 flex flex-col items-center max-w-md w-full px-6 text-center space-y-6">
        {/* Logo Shield Frame with Glowing Ring */}
        <div className="relative group">
          {/* Outer Pulsing Tactical Radar Ring */}
          <div className="absolute -inset-4 rounded-3xl border border-cyan-500/40 animate-ping opacity-25 pointer-events-none" />
          <div className="absolute -inset-2 rounded-3xl bg-gradient-to-r from-cyan-500/40 via-blue-600/40 to-teal-500/40 blur-xl opacity-80 animate-pulse pointer-events-none" />

          {/* Logo Card */}
          <div className="relative bg-white/95 border-2 border-cyan-400/80 rounded-2xl p-3 shadow-[0_0_45px_rgba(6,182,212,0.45)] backdrop-blur-xl flex items-center justify-center overflow-hidden">
            {/* Sweep Scanline Light Effect */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-400/25 to-transparent -translate-y-full animate-[scanline_2s_ease-in-out_infinite] pointer-events-none" />

            <img
              src={spillguardLogo}
              alt="AeroMarine SpillGuard Emblem"
              className="w-64 md:w-72 h-auto object-contain rounded-lg drop-shadow-md transition-transform duration-700 hover:scale-105"
            />
          </div>
        </div>

        {/* Tactical Subtitle / Clearance Tag */}
        <div className="flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/40 shadow-sm">
          <Shield className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span className="text-[10px] tracking-widest text-cyan-300 uppercase font-bold">
            NTRO Satellite Remote Sensing & AIS Forensic Core
          </span>
        </div>

        {/* Progress Bar & Telemetry Status */}
        <div className="w-full space-y-2.5">
          {/* Progress Bar Track */}
          <div className="relative w-full h-2 bg-[#141E2B] border border-white/[0.12] rounded-full overflow-hidden p-0.5 shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-500 transition-all duration-75 ease-out shadow-[0_0_12px_rgba(6,182,212,0.8)]"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Telemetry Status Line & Percentage */}
          <div className="flex items-center justify-between text-[10.5px] text-slate-400">
            <span className="text-cyan-300 font-semibold truncate max-w-[280px] text-left">
              {STATUS_STEPS[statusIndex].text}
            </span>
            <span className="text-white font-bold tracking-wider shrink-0">
              {progress}%
            </span>
          </div>
        </div>

        {/* Constellation HUD Icons */}
        <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500 pt-2 border-t border-white/[0.08] w-full">
          <div className="flex items-center gap-1.5">
            <Satellite className="w-3 h-3 text-cyan-400" />
            <span>Sentinel-1 SAR</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Radio className="w-3 h-3 text-emerald-400" />
            <span>AIS Live Network</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Waves className="w-3 h-3 text-blue-400" />
            <span>Metocean NOAA/ECMWF</span>
          </div>
        </div>
      </div>
    </div>
  );
};
