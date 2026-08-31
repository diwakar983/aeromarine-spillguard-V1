/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, FastForward, Clock, Calendar, Sparkles, Navigation, AlertTriangle, Satellite, Radio, ShieldAlert } from 'lucide-react';
import { IncidentCaseStudy } from '../types';
import { timeService, TimeZoneMode } from '../services/timeService';

interface TimeSliderControlProps {
  incident: IncidentCaseStudy;
  currentHoursOffset: number;
  onChangeHoursOffset: React.Dispatch<React.SetStateAction<number>>;
}

export const TimeSliderControl: React.FC<TimeSliderControlProps> = ({
  incident,
  currentHoursOffset,
  onChangeHoursOffset,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2 | 4>(1);
  const [hoveredMilestone, setHoveredMilestone] = useState<string | null>(null);
  const [tzMode, setTzMode] = useState<TimeZoneMode>(() => timeService.getTimeZoneMode());

  useEffect(() => {
    return timeService.subscribe((mode) => setTzMode(mode));
  }, []);

  const minHours = -incident.hindcastOrigin.hoursAgo - 2; // e.g. -8h
  const maxHours = 24; // +24h forecast

  // Automatically stop playback when reaching horizon
  useEffect(() => {
    if (isPlaying && currentHoursOffset >= maxHours) {
      setIsPlaying(false);
    }
  }, [isPlaying, currentHoursOffset, maxHours]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      onChangeHoursOffset((prev) => {
        const next = prev + 0.25 * playbackSpeed;
        if (next >= maxHours) {
          return maxHours;
        }
        return parseFloat(next.toFixed(2));
      });
    }, 250);

    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, maxHours, onChangeHoursOffset]);

  // Compute actual date string at current slider position
  const satTimeMs = new Date(incident.timestamp).getTime();
  const currentTimeMs = satTimeMs + currentHoursOffset * 3600 * 1000;
  const currentDate = new Date(currentTimeMs);

  const formatOffsetLabel = (hours: number) => {
    if (Math.abs(hours) < 0.1) return 'T₀ • Sentinel-1 SAR Acquisition Pass';
    if (hours < 0) return `T - ${Math.abs(hours).toFixed(1)}h • Hydrodynamic Backward Hindcast`;
    return `T + ${hours.toFixed(1)}h • 24h Dispersion Forecast Plume`;
  };

  // Calculate percentage along the slider track for event markers
  const originPercent = Math.max(0, Math.min(100, ((-incident.hindcastOrigin.hoursAgo - minHours) / (maxHours - minHours)) * 100));
  const darkAisPercent = Math.max(0, Math.min(100, (((-incident.hindcastOrigin.hoursAgo / 2) - minHours) / (maxHours - minHours)) * 100));
  const t0Percent = Math.max(0, Math.min(100, ((0 - minHours) / (maxHours - minHours)) * 100));
  const forecast12Percent = Math.max(0, Math.min(100, ((12 - minHours) / (maxHours - minHours)) * 100));
  const currentPercent = Math.max(0, Math.min(100, ((currentHoursOffset - minHours) / (maxHours - minHours)) * 100));

  return (
    <div className="bg-[#121A23]/95 backdrop-blur-md border-t border-white/[0.08] px-4 py-2.5 text-slate-300 select-none shadow-[0_-8px_24px_rgba(0,0,0,0.5)] z-20">
      <div className="flex flex-col lg:flex-row items-center justify-between gap-3 w-full">
        {/* Playback Controls & Forensic Timestamp HUD */}
        <div className="flex items-center gap-3 w-full lg:w-auto justify-between lg:justify-start shrink-0">
          {/* Circular & Pill Media Controls */}
          <div className="flex items-center gap-1.5 bg-[#1B2530] p-1 rounded-full border border-white/[0.08] shadow-inner">
            <button
              onClick={() => {
                setIsPlaying(false);
                onChangeHoursOffset(-incident.hindcastOrigin.hoursAgo);
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-orange-300 hover:bg-orange-500/10 hover:border-orange-500/30 border border-transparent transition-all duration-200"
              title="Jump to Estimated Discharge Release Window (T-origin)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-white transition-all duration-200 shadow-md hover:scale-105 active:scale-95 ${
                isPlaying
                  ? 'bg-amber-500 hover:bg-amber-400 shadow-[0_0_14px_rgba(245,158,11,0.4)]'
                  : 'bg-cyan-500 hover:bg-cyan-400 shadow-[0_0_14px_rgba(6,182,212,0.4)]'
              }`}
              title={isPlaying ? 'Pause Forensic Timeline' : 'Play Forensic Timeline Reconstruction'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
            </button>

            <button
              onClick={() => {
                const nextSpeed = playbackSpeed === 1 ? 2 : playbackSpeed === 2 ? 4 : 1;
                setPlaybackSpeed(nextSpeed);
              }}
              className="px-2.5 h-8 rounded-full text-[10px] font-mono font-bold text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent hover:border-white/[0.1] transition flex items-center gap-1"
              title="Toggle Playback Speed (1x / 2x / 4x)"
            >
              <span>{playbackSpeed}x</span>
              <FastForward className="w-3 h-3 text-cyan-400" />
            </button>
          </div>

          {/* High-Precision Forensic Investigation Timestamp */}
          <div className="bg-[#1B2530] px-3.5 py-1.5 rounded-[14px] border border-white/[0.08] flex items-center gap-3 font-mono text-xs shadow-soft">
            <div className="w-7 h-7 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-white font-bold text-[12px] tracking-tight">
                  {timeService.formatDateTime(currentDate, tzMode, { showZoneBadge: false })}
                </span>
                <button
                  onClick={() => timeService.toggleTimeZoneMode()}
                  className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-semibold cursor-pointer transition-all hover:scale-105 ${
                    tzMode === 'IST'
                      ? 'bg-amber-950/80 text-amber-300 border border-amber-800/60'
                      : 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/60'
                  }`}
                  title={`Click to switch between IST and UTC (Currently: ${tzMode})`}
                >
                  {tzMode}
                </button>
              </div>
              <div className="text-[10px] text-cyan-400 font-semibold flex items-center gap-1.5 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${
                  currentHoursOffset < 0 ? 'bg-orange-400' : currentHoursOffset === 0 ? 'bg-rose-400' : 'bg-cyan-400'
                }`}></span>
                <span>{formatOffsetLabel(currentHoursOffset)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Forensic Evidence Scrubber with Connecting Milestone Line & Cards */}
        <div className="w-full flex-1 flex flex-col gap-1 px-2">
          {/* Milestone Labels Row */}
          <div className="flex items-center justify-between text-[10px] font-mono">
            {/* Origin Milestone */}
            <div
              onClick={() => {
                setIsPlaying(false);
                onChangeHoursOffset(-incident.hindcastOrigin.hoursAgo);
              }}
              onMouseEnter={() => setHoveredMilestone('origin')}
              onMouseLeave={() => setHoveredMilestone(null)}
              className="flex items-center gap-1.5 text-orange-400 font-semibold bg-orange-950/50 hover:bg-orange-900/60 px-2 py-0.5 rounded-full border border-orange-800/50 cursor-pointer transition shadow-sm"
              title="Click to jump to estimated illegal discharge window"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse"></span>
              <span>1. Discharge Origin (T-{incident.hindcastOrigin.hoursAgo}h)</span>
            </div>

            {/* Dark AIS Gap Milestone */}
            <div
              onClick={() => {
                setIsPlaying(false);
                onChangeHoursOffset(-incident.hindcastOrigin.hoursAgo / 2);
              }}
              onMouseEnter={() => setHoveredMilestone('dark-ais')}
              onMouseLeave={() => setHoveredMilestone(null)}
              className="hidden sm:flex items-center gap-1.5 text-amber-400 font-semibold bg-amber-950/50 hover:bg-amber-900/60 px-2 py-0.5 rounded-full border border-amber-800/50 cursor-pointer transition shadow-sm"
              title="Click to inspect transponder blackout window"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              <span>2. Dark AIS Gap</span>
            </div>

            {/* T0 Scan Milestone */}
            <div
              onClick={() => {
                setIsPlaying(false);
                onChangeHoursOffset(0);
              }}
              onMouseEnter={() => setHoveredMilestone('t0')}
              onMouseLeave={() => setHoveredMilestone(null)}
              className="flex items-center gap-1.5 text-rose-400 font-semibold bg-rose-950/50 hover:bg-rose-900/60 px-2 py-0.5 rounded-full border border-rose-800/50 cursor-pointer transition shadow-sm"
              title="Click to jump to Sentinel-1 SAR acquisition scan"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping"></span>
              <span>3. SAR Scene T₀</span>
            </div>

            {/* Forecast Milestone */}
            <div
              onClick={() => {
                setIsPlaying(false);
                onChangeHoursOffset(12);
              }}
              onMouseEnter={() => setHoveredMilestone('forecast')}
              onMouseLeave={() => setHoveredMilestone(null)}
              className="flex items-center gap-1.5 text-cyan-400 font-semibold bg-cyan-950/50 hover:bg-cyan-900/60 px-2 py-0.5 rounded-full border border-cyan-800/50 cursor-pointer transition shadow-sm"
              title="Click to inspect 24h dispersion forecast"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              <span>4. Forecast +24h</span>
            </div>
          </div>

          <div className="relative flex items-center h-6">
            {/* Custom Multi-Zone Track Background */}
            <div className="absolute inset-x-0 h-2 bg-[#1B2530] rounded-full overflow-hidden border border-white/[0.08]">
              {/* Hindcast Zone (Orange Tint) */}
              <div
                className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-orange-500/25 to-orange-500/10"
                style={{ width: `${t0Percent}%` }}
              />
              {/* Active Progress Fill */}
              <div
                className={`absolute left-0 top-0 bottom-0 transition-all duration-75 ${
                  currentHoursOffset < 0
                    ? 'bg-gradient-to-r from-orange-600 to-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                    : 'bg-gradient-to-r from-orange-500 via-rose-500 to-cyan-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]'
                }`}
                style={{ width: `${currentPercent}%` }}
              />
            </div>

            {/* Tactical Forensic Milestone Pins on Track */}
            {/* 1. Origin Release Pin */}
            <div
              className="absolute top-0 bottom-0 flex flex-col items-center justify-center z-10 pointer-events-none transform -translate-x-1/2"
              style={{ left: `${originPercent}%` }}
            >
              <div className="w-2 h-4 bg-orange-400 rounded-full shadow-[0_0_8px_rgba(251,146,60,0.9)] ring-1 ring-white/60"></div>
            </div>

            {/* 2. Dark AIS Gap Pin */}
            <div
              className="absolute top-0 bottom-0 flex flex-col items-center justify-center z-10 pointer-events-none transform -translate-x-1/2"
              style={{ left: `${darkAisPercent}%` }}
            >
              <div className="w-1.5 h-3 bg-amber-400 rounded-full shadow-[0_0_6px_rgba(245,158,11,0.8)]"></div>
            </div>

            {/* 3. T0 SAR Acquisition Pin */}
            <div
              className="absolute top-0 bottom-0 flex flex-col items-center justify-center z-10 pointer-events-none transform -translate-x-1/2"
              style={{ left: `${t0Percent}%` }}
            >
              <div className="w-2 h-4 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(244,63,94,0.9)] ring-1 ring-white/60"></div>
            </div>

            {/* 4. Forecast +12h Pin */}
            <div
              className="absolute top-0 bottom-0 flex flex-col items-center justify-center z-10 pointer-events-none transform -translate-x-1/2"
              style={{ left: `${forecast12Percent}%` }}
            >
              <div className="w-1.5 h-3 bg-cyan-400 rounded-full shadow-[0_0_6px_rgba(6,182,212,0.8)]"></div>
            </div>

            {/* Interactive Range Input */}
            <input
              type="range"
              min={minHours}
              max={maxHours}
              step={0.1}
              value={currentHoursOffset}
              onChange={(e) => {
                setIsPlaying(false);
                onChangeHoursOffset(parseFloat(e.target.value));
              }}
              className="w-full h-2 bg-transparent appearance-none cursor-pointer relative z-20 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};



