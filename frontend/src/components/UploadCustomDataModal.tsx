/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Upload, FileText, Satellite, Ship, CheckCircle2, AlertCircle } from 'lucide-react';
import { IncidentCaseStudy, MetoceanConditions } from '../types';
import { computeHindcastTrajectory, computeForecastTrajectory } from '../services/driftModel';
import { evaluateVesselAttributions } from '../services/aisCorrelation';

interface UploadCustomDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportIncident: (incident: IncidentCaseStudy) => void;
}

export const UploadCustomDataModal: React.FC<UploadCustomDataModalProps> = ({
  isOpen,
  onClose,
  onImportIncident,
}) => {
  const [activeTab, setActiveTab] = useState<'csv' | 'geojson' | 'manual'>('csv');
  const [incidentName, setIncidentName] = useState('Custom Test Scenario');
  const [lat, setLat] = useState('18.92');
  const [lon, setLon] = useState('72.83');
  const [windSpeed, setWindSpeed] = useState('14');
  const [windDir, setWindDir] = useState('240');
  const [currentSpeed, setCurrentSpeed] = useState('1.1');
  const [currentDir, setCurrentDir] = useState('65');
  const [vesselName, setVesselName] = useState('MT PACIFIC VOYAGER');
  const [mmsi, setMmsi] = useState('538009876');
  const [areaKm2, setAreaKm2] = useState('12.5');

  if (!isOpen) return null;

  const handleSimulate = (e: React.FormEvent) => {
    e.preventDefault();
    const latitude = parseFloat(lat) || 18.92;
    const longitude = parseFloat(lon) || 72.83;

    const metocean: MetoceanConditions = {
      windSpeedKts: parseFloat(windSpeed) || 14,
      windDirDeg: parseInt(windDir) || 240,
      currentSpeedKts: parseFloat(currentSpeed) || 1.1,
      currentDirDeg: parseInt(currentDir) || 65,
      waveHeightM: 1.4,
      seaSurfaceTempC: 28.5,
      leewayFactor: 0.03,
      coriolisAngleDeg: 12,
      stokesDriftKts: 0.2,
    };

    const geometry = {
      centroid: { lat: latitude, lon: longitude },
      polygon: [
        [latitude + 0.03, longitude - 0.05],
        [latitude + 0.045, longitude + 0.01],
        [latitude + 0.015, longitude + 0.07],
        [latitude - 0.03, longitude + 0.05],
        [latitude - 0.02, longitude - 0.04],
      ] as [number, number][],
      areaKm2: parseFloat(areaKm2) || 12.5,
      perimeterKm: 18.4,
      lengthKm: 7.2,
      widthKm: 2.3,
      orientationDeg: 55,
      aspectRatio: 3.1,
      dampingRatioDb: 8.6,
      averageThicknessMicrons: 45,
      estimatedVolumeM3: 450,
      estimatedVolumeBarrels: 2830,
      bonnCode: 'Bonn-4 (Discontinuous True Color - 50-200 µm)' as const,
      weatheringState: 'Weathered Slick (4-12h)' as const,
    };

    const timestamp = new Date().toISOString();
    const hindcastTrajectory = computeHindcastTrajectory(geometry.centroid, timestamp, metocean, 5, 30);
    const forecastTrajectory = computeForecastTrajectory(geometry.centroid, timestamp, metocean, 24, 60);

    const originStep = hindcastTrajectory[hindcastTrajectory.length - 1];
    const hindcastOrigin = {
      estimatedReleaseTime: originStep.timestamp,
      hoursAgo: 5,
      position: originStep.position,
      confidenceRadiusKm: originStep.uncertaintyRadiusKm,
    };

    const rawVessels = [
      {
        mmsi: mmsi,
        imo: '9482145',
        callSign: '9V8214',
        name: vesselName,
        vesselType: 'Crude Oil Tanker' as const,
        flag: 'Panama',
        flagCode: 'PA',
        lengthM: 274,
        widthM: 48,
        deadweightTonnage: 158000,
        initialDraughtM: 15.4,
        recordedDraughtM: 14.8,
        draughtChangeM: -0.6,
        destination: 'SINGAPORE',
        eta: '2026-08-27 12:00',
        darkAisGap: true,
        darkAisDurationMin: 45,
        historyPings: [
          { timestamp: new Date(Date.now() - 7 * 3600 * 1000).toISOString(), lat: latitude - 0.12, lon: longitude - 0.16, sog: 14.2, cog: 54, heading: 55, navStatus: 'Under way using engine' },
          { timestamp: new Date(Date.now() - 5.2 * 3600 * 1000).toISOString(), lat: latitude - 0.065, lon: longitude - 0.082, sog: 6.8, cog: 55, heading: 55, navStatus: 'Under way using engine', isSpeedAnomaly: true },
          { timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), lat: latitude + 0.04, lon: longitude + 0.05, sog: 14.5, cog: 56, heading: 56, navStatus: 'Under way using engine' },
        ],
      },
    ];

    const vessels = evaluateVesselAttributions({
      hindcastOrigin,
      spillGeometry: geometry,
      vessels: rawVessels,
    });

    const customIncident: IncidentCaseStudy = {
      id: `CUSTOM-${Date.now()}`,
      name: incidentName,
      region: 'Custom Maritime Domain',
      zoneType: 'EEZ Exclusive Economic Zone',
      description: `Custom ingested dataset at Lat: ${latitude.toFixed(4)}°N, Lon: ${longitude.toFixed(4)}°E`,
      timestamp,
      location: {
        lat: latitude,
        lon: longitude,
      },
      satellite: {
        sceneId: `S1A_IW_GRDH_1SDV_${Date.now()}`,
        satelliteName: 'Sentinel-1A',
        sensorType: 'C-Band Synthetic Aperture Radar (SAR)',
        acquisitionTime: timestamp,
        orbitPass: 'Descending',
        polarization: 'VV + VH',
        incidenceAngleDeg: 34.8,
        resolutionMeters: 10,
        rawImageUrl: '',
        processedMaskUrl: '',
        swathPolygon: [
          [latitude + 0.35, longitude - 0.45],
          [latitude + 0.35, longitude + 0.45],
          [latitude - 0.35, longitude + 0.45],
          [latitude - 0.35, longitude - 0.45],
        ],
      },
      geometry,
      metocean,
      hindcastOrigin,
      hindcastTrajectory,
      forecastTrajectory,
      vessels,
    };

    onImportIncident(customIncident);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-sm overflow-y-auto animate-in fade-in">
      <div className="bg-[#0f172a] border border-slate-800 rounded w-full max-w-xl shadow-2xl overflow-hidden text-slate-300">
        {/* Top Header */}
        <div className="px-4 py-2.5 bg-[#020617] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-cyan-400" />
            <div>
              <h2 className="text-xs font-bold text-white font-mono uppercase">Import Custom Telemetry / Simulate Scenario</h2>
              <p className="text-[10px] text-slate-400 font-mono">Load AIS CSV, Satellite GeoJSON, or configure parameters</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSimulate} className="p-4 space-y-3 text-xs font-mono">
          <div className="space-y-1">
            <label className="text-slate-300 font-semibold text-[11px]">Incident / Scenario Name</label>
            <input
              type="text"
              value={incidentName}
              onChange={(e) => setIncidentName(e.target.value)}
              className="w-full bg-[#020617] border border-slate-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-500 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold text-[11px]">Spill Centroid Lat (°N)</label>
              <input
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full bg-[#020617] border border-slate-700 rounded px-2.5 py-1.5 text-white text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold text-[11px]">Spill Centroid Lon (°E)</label>
              <input
                type="number"
                step="0.0001"
                value={lon}
                onChange={(e) => setLon(e.target.value)}
                className="w-full bg-[#020617] border border-slate-700 rounded px-2.5 py-1.5 text-white text-xs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold text-[11px]">10m Wind Speed (kts) / Dir (°)</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={windSpeed}
                  onChange={(e) => setWindSpeed(e.target.value)}
                  className="w-1/2 bg-[#020617] border border-slate-700 rounded px-2 py-1.5 text-white text-xs"
                  placeholder="Speed"
                />
                <input
                  type="number"
                  value={windDir}
                  onChange={(e) => setWindDir(e.target.value)}
                  className="w-1/2 bg-[#020617] border border-slate-700 rounded px-2 py-1.5 text-white text-xs"
                  placeholder="Dir"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-semibold text-[11px]">Current Speed (kts) / Dir (°)</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  value={currentSpeed}
                  onChange={(e) => setCurrentSpeed(e.target.value)}
                  className="w-1/2 bg-[#020617] border border-slate-700 rounded px-2 py-1.5 text-white text-xs"
                  placeholder="Speed"
                />
                <input
                  type="number"
                  value={currentDir}
                  onChange={(e) => setCurrentDir(e.target.value)}
                  className="w-1/2 bg-[#020617] border border-slate-700 rounded px-2 py-1.5 text-white text-xs"
                  placeholder="Dir"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold text-[11px]">Candidate Vessel Name</label>
              <input
                type="text"
                value={vesselName}
                onChange={(e) => setVesselName(e.target.value)}
                className="w-full bg-[#020617] border border-slate-700 rounded px-2.5 py-1.5 text-white text-xs font-sans"
              />
            </div>
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold text-[11px]">Vessel MMSI</label>
              <input
                type="text"
                value={mmsi}
                onChange={(e) => setMmsi(e.target.value)}
                className="w-full bg-[#020617] border border-slate-700 rounded px-2.5 py-1.5 text-white text-xs"
              />
            </div>
          </div>

          <div className="p-2.5 bg-[#020617] rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed">
            The automated pipeline will run reverse drift Runge-Kutta numerical hindcasting, calculate the origin uncertainty ellipse, and correlate candidate vessel tracks.
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold shadow transition text-xs"
            >
              Run Pipeline & Load Scenario
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
