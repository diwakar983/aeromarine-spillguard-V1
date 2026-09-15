/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import {
  Layers,
  Eye,
  EyeOff,
  Navigation,
  Wind,
  Compass,
  AlertOctagon,
  Ship,
  Info,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Crosshair,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
  Droplets,
  Activity,
  FileText,
  Radio,
  Waves,
  Thermometer,
  RotateCcw,
  Clock,
  X,
  Target,
  Shield,
  Filter,
  CheckCircle2,
  Anchor,
  Sliders,
  Check,
  Search,
  Globe,
  Box,
  Map as MapIcon,
} from 'lucide-react';
import { IncidentCaseStudy, AisVessel, LiveAisVessel, DriftTrajectoryStep } from '../types';
import { GISLayerPopover } from './GISLayerPopover';
import { timeService, TimeZoneMode } from '../services/timeService';
import { createSyntheticSarTexture } from '../services/sarTextureService';
import { interpolateVesselPosition } from '../services/vesselInterpolator';

export type BaseMapType = 'satellite' | 'dark' | 'ocean' | 'osm' | 'topo';

const BASEMAP_CONFIGS: Record<BaseMapType, { name: string; url: string; subdomains?: string; maxZoom: number; attr: string; icon: string }> = {
  satellite: {
    name: 'Satellite Imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 19,
    attr: 'Esri, Maxar, Earthstar Geographics',
    icon: '🛰️',
  },
  dark: {
    name: 'Dark Nautical',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 16,
    attr: 'Esri, HERE, Garmin, OpenStreetMap',
    icon: '🌌',
  },
  ocean: {
    name: 'Ocean Bathymetry',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 13,
    attr: 'Esri, GEBCO, NOAA, National Geographic',
    icon: '🌊',
  },
  osm: {
    name: 'OpenStreetMap Topo',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    maxZoom: 19,
    attr: 'OpenStreetMap contributors',
    icon: '🗺️',
  },
  topo: {
    name: 'Tactical Navigation',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 19,
    attr: 'Esri, HERE, Garmin, USGS, EPA',
    icon: '🧭',
  },
};

// Crisp Tactical Naval Vessel SVG Sprite (0 network requests, 0ms load time, flawless vector rendering)
function getTacticalShipSvg(color: string, strokeColor = '#ffffff') {
  return `
    <svg viewBox="0 0 36 36" width="32" height="32" fill="none" xmlns="http://www.w3.org/2000/svg" class="filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
      <!-- Vessel Hull Outer Glow/Shadow -->
      <path d="M18 2 L25 12 L24 28 L21 33 L15 33 L12 28 L11 12 Z" fill="${color}" fill-opacity="0.25" />
      <!-- Main Hull -->
      <path d="M18 3 L24 12 L23 27 L20 32 L16 32 L13 27 L12 12 Z" fill="${color}" stroke="${strokeColor}" stroke-width="1.2" stroke-linejoin="round" />
      <!-- Superstructure / Deckhouse -->
      <rect x="15" y="15" width="6" height="8" rx="1.5" fill="#0f172a" stroke="${strokeColor}" stroke-width="0.8" />
      <!-- Bridge Wing / Nav Bridge -->
      <rect x="14" y="17" width="8" height="3" rx="0.5" fill="${color}" fill-opacity="0.9" />
      <!-- Forward Mast / Bow Heading Needle -->
      <line x1="18" y1="4" x2="18" y2="10" stroke="${strokeColor}" stroke-width="1.2" stroke-linecap="round" />
      <!-- Stern Wake / Propulsion Indicator -->
      <circle cx="18" cy="30" r="1.2" fill="${strokeColor}" />
    </svg>
  `;
}

interface MapViewProps {
  incident: IncidentCaseStudy;
  currentHoursOffset: number; // For timeline scrubbing (-12 to +24)
  selectedVessel: AisVessel | null;
  onSelectVessel: (vessel: AisVessel | null) => void;
  onOpenForensicModal: () => void;
  liveVessels?: LiveAisVessel[];
  onSelectLiveVessel?: (vessel: LiveAisVessel) => void;
  selectedHindcastStep?: DriftTrajectoryStep | null;
  onSelectHindcastStep?: (step: DriftTrajectoryStep) => void;
  onChangeHoursOffset?: (offset: number) => void;
  isDemoMode?: boolean;
  isActive?: boolean;
  isPipelineOpen?: boolean;
  onTogglePipeline?: (isOpen: boolean) => void;
}

export const MapView: React.FC<MapViewProps> = ({
  incident,
  currentHoursOffset,
  selectedVessel,
  onSelectVessel,
  onOpenForensicModal,
  liveVessels = [],
  onSelectLiveVessel,
  selectedHindcastStep,
  onSelectHindcastStep,
  onChangeHoursOffset,
  isDemoMode = false,
  isActive = true,
  isPipelineOpen,
  onTogglePipeline,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const sarLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const featuresLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const vesselsLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const liveAisLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const baseTileLayerRef = useRef<L.TileLayer | null>(null);
  const vesselMarkersRef = useRef<{ [mmsi: string]: L.Marker }>({});

  // Memoize SAR backscatter raster texture so it is generated ONCE per incident and never recomputed on live ticks
  const cachedSarTexture = useMemo(() => {
    try {
      return createSyntheticSarTexture(768, 768, incident.geometry?.orientationDeg || 45);
    } catch (e) {
      console.warn('SAR texture generation fallback:', e);
      return '';
    }
  }, [incident.id, incident.geometry?.orientationDeg]);

  const [baseMapType, setBaseMapType] = useState<BaseMapType>('satellite');
  const [showBasemapDropdown, setShowBasemapDropdown] = useState(false);
  const [is3DMode, setIs3DMode] = useState(false);
  const [bearingDeg, setBearingDeg] = useState(0);

  const [layersVisible, setLayersVisible] = useState({
    sarImage: true,
    sarSwath: true,
    oilSlick: true,
    hindcast: true,
    forecast: true,
    aisTracks: true,
    liveAis: true,
    metoceanVectors: true,
    mpas: true,
    eez: true,
  });

  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const [showHindcastDrawer, setShowHindcastDrawer] = useState(false);
  const [showLeftSidebar, setShowLeftSidebar] = useState(false);
  const [showRightSidebar, setShowRightSidebar] = useState(isPipelineOpen ?? false);

  useEffect(() => {
    if (typeof isPipelineOpen === 'boolean') {
      setShowRightSidebar(isPipelineOpen);
      requestAnimationFrame(() => mapInstanceRef.current?.invalidateSize({ animate: false }));
    }
  }, [isPipelineOpen]);
  const [pipelineStep, setPipelineStep] = useState<'00' | '01' | '02' | '03' | '04' | '05'>('00');
  const [layerOpacity, setLayerOpacity] = useState<number>(88);

  // Popover refs & outside-click/escape handlers for Map overlay controls
  const basemapBtnRef = useRef<HTMLButtonElement>(null);
  const basemapDropdownRef = useRef<HTMLDivElement>(null);
  const layerBtnRef = useRef<HTMLButtonElement>(null);
  const hindcastBtnRef = useRef<HTMLButtonElement>(null);
  const layerPopoverRef = useRef<HTMLDivElement>(null);
  const hindcastPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        showBasemapDropdown &&
        basemapDropdownRef.current &&
        !basemapDropdownRef.current.contains(e.target as Node) &&
        basemapBtnRef.current &&
        !basemapBtnRef.current.contains(e.target as Node)
      ) {
        setShowBasemapDropdown(false);
      }
      if (
        showLayerPanel &&
        layerPopoverRef.current &&
        !layerPopoverRef.current.contains(e.target as Node) &&
        layerBtnRef.current &&
        !layerBtnRef.current.contains(e.target as Node)
      ) {
        setShowLayerPanel(false);
      }
      if (
        showHindcastDrawer &&
        hindcastPopoverRef.current &&
        !hindcastPopoverRef.current.contains(e.target as Node) &&
        hindcastBtnRef.current &&
        !hindcastBtnRef.current.contains(e.target as Node)
      ) {
        setShowHindcastDrawer(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showBasemapDropdown) setShowBasemapDropdown(false);
        if (showLayerPanel) setShowLayerPanel(false);
        if (showHindcastDrawer) setShowHindcastDrawer(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showBasemapDropdown, showLayerPanel, showHindcastDrawer]);

  // Smoothly flyTo selected Hindcast step when it changes
  useEffect(() => {
    if (!selectedHindcastStep || !mapInstanceRef.current || !isActive) return;
    try {
      mapInstanceRef.current.flyTo(
        [selectedHindcastStep.position.lat, selectedHindcastStep.position.lon],
        12,
        { duration: 1.2, easeLinearity: 0.25 }
      );
    } catch (e) {
      console.warn('flyTo hindcast step error:', e);
    }
  }, [selectedHindcastStep, isActive]);

  // Live GIS Cursor, Zoom, Projection & TimeZone State
  const [tzMode, setTzMode] = useState<TimeZoneMode>(() => timeService.getTimeZoneMode());
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lon: number }>({
    lat: incident.location?.lat ?? 19.2,
    lon: incident.location?.lon ?? 71.0,
  });
  const [zoomLevel, setZoomLevel] = useState<number>(10);
  const [isCursorActive, setIsCursorActive] = useState<boolean>(false);

  useEffect(() => {
    return timeService.subscribe((mode) => setTzMode(mode));
  }, []);

  // 1. Initialize Map Once on Component Mount
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    if ((mapContainerRef.current as any)._leaflet_id) {
      delete (mapContainerRef.current as any)._leaflet_id;
    }

    const map = L.map(mapContainerRef.current, {
      center: [incident.location?.lat ?? 19.2, incident.location?.lon ?? 71.0],
      zoom: 10,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);
    map.attributionControl.addAttribution('NTRO Forensics | Sentinel-1 SAR | AIS MarineTraffic');

    mapInstanceRef.current = map;
    sarLayerGroupRef.current = L.layerGroup().addTo(map);
    featuresLayerGroupRef.current = L.layerGroup().addTo(map);
    vesselsLayerGroupRef.current = L.layerGroup().addTo(map);
    liveAisLayerGroupRef.current = L.layerGroup().addTo(map);

    // Add Initial Base Tile Layer
    const cfg = BASEMAP_CONFIGS[baseMapType] || BASEMAP_CONFIGS.satellite;
    const tileLayer = L.tileLayer(cfg.url, {
      maxZoom: cfg.maxZoom,
      subdomains: cfg.subdomains || 'abc',
      attribution: cfg.attr,
    });
    tileLayer.addTo(map);
    baseTileLayerRef.current = tileLayer;
    tileLayer.bringToBack();

    // Initial Coordinates and Zoom Level
    setCursorCoords({
      lat: incident.location?.lat ?? 19.2,
      lon: incident.location?.lon ?? 71.0,
    });
    setZoomLevel(map.getZoom());

    // Live mousemove tracking for high-precision cursor coordinates
    const handleMouseMove = (e: L.LeafletMouseEvent) => {
      setCursorCoords({
        lat: e.latlng.lat,
        lon: e.latlng.lng,
      });
      setIsCursorActive(true);
    };

    const handleMouseOut = () => {
      setIsCursorActive(false);
    };

    const handleZoom = () => {
      if (!map) return;
      try {
        const currentZoom = map.getZoom();
        setZoomLevel(Math.round(currentZoom * 10) / 10);
      } catch (e) {}
    };

    map.on('mousemove', handleMouseMove);
    map.on('mouseout', handleMouseOut);
    map.on('zoom', handleZoom);
    map.on('zoomend', handleZoom);

    requestAnimationFrame(() => {
      if (mapContainerRef.current && mapContainerRef.current.clientWidth > 0) {
        try {
          map.invalidateSize({ animate: false });
        } catch (e) {}
      }
    });
  }, []);

  // 2. Smoothly Fly to Target Incident Coordinates & Polygon when Active
  useEffect(() => {
    if (!isActive || !mapInstanceRef.current || !mapContainerRef.current) return;

    const performFlyTo = () => {
      const map = mapInstanceRef.current;
      const container = mapContainerRef.current;
      if (!map || !container || !isActive) return;
      if (container.clientWidth === 0 || container.clientHeight === 0) return;

      try {
        map.invalidateSize({ animate: false });
      } catch (e) {}

      const targetLat = incident.location?.lat ?? 19.2;
      const targetLon = incident.location?.lon ?? 71.0;

      if (incident.geometry?.polygon && incident.geometry.polygon.length > 2) {
        try {
          const polyBounds = L.latLngBounds(incident.geometry.polygon.map(([la, lo]) => [la, lo]));
          if (polyBounds.isValid()) {
            map.flyToBounds(polyBounds.pad(0.85), { duration: 1.4, maxZoom: 13 });
          } else {
            map.flyTo([targetLat, targetLon], 11, { duration: 1.4, easeLinearity: 0.25 });
          }
        } catch {
          try {
            map.flyTo([targetLat, targetLon], 11, { duration: 1.4, easeLinearity: 0.25 });
          } catch (e) {}
        }
      } else {
        try {
          map.flyTo([targetLat, targetLon], 11, { duration: 1.4, easeLinearity: 0.25 });
        } catch (e) {}
      }

      setCursorCoords({ lat: targetLat, lon: targetLon });

      setTimeout(() => {
        if (mapInstanceRef.current && isActive && container.clientWidth > 0) {
          try {
            mapInstanceRef.current.invalidateSize({ animate: false });
          } catch (e) {}
        }
      }, 250);
    };

    const rId = requestAnimationFrame(performFlyTo);
    const tId = setTimeout(performFlyTo, 80);

    return () => {
      cancelAnimationFrame(rId);
      clearTimeout(tId);
    };
  }, [
    incident.id,
    incident.location?.lat,
    incident.location?.lon,
    incident.geometry?.polygon,
    incident.satellite?.rawImageUrl,
    incident.timestamp,
    isActive,
  ]);

  // Clean up map on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          console.warn('Map remove error on unmount:', e);
        }
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Automated ResizeObserver for Map Container
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current && isActive && container.clientWidth > 0 && container.clientHeight > 0) {
        requestAnimationFrame(() => {
          try {
            mapInstanceRef.current?.invalidateSize({ animate: false });
          } catch (e) {}
        });
      }
    });

    resizeObserver.observe(container);
    return () => {
      resizeObserver.disconnect();
    };
  }, [isActive]);

  // Invalidate map size on layout changes & tab activation (Show Profile, Show Suspects, Demo Mode, 3D Mode, isActive)
  useEffect(() => {
    if (!mapInstanceRef.current || !isActive) return;
    const triggerInvalidate = () => {
      mapInstanceRef.current?.invalidateSize({ animate: false });
    };

    requestAnimationFrame(triggerInvalidate);
    const t1 = setTimeout(triggerInvalidate, 50);
    const t2 = setTimeout(triggerInvalidate, 150);
    const t3 = setTimeout(triggerInvalidate, 300);
    const t4 = setTimeout(triggerInvalidate, 600);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [showLeftSidebar, showRightSidebar, isDemoMode, is3DMode, isActive]);

  // Invalidate map size on Window resize
  useEffect(() => {
    const handleWinResize = () => {
      requestAnimationFrame(() => {
        mapInstanceRef.current?.invalidateSize({ animate: false });
      });
    };
    window.addEventListener('resize', handleWinResize);
    return () => window.removeEventListener('resize', handleWinResize);
  }, []);

  // Dedicated Persistent Basemap TileLayer (Updates ONLY when user switches basemap, never on live telemetry)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseTileLayerRef.current) {
      try {
        map.removeLayer(baseTileLayerRef.current);
      } catch (e) {
        console.warn('Basemap remove error:', e);
      }
      baseTileLayerRef.current = null;
    }

    const cfg = BASEMAP_CONFIGS[baseMapType] || BASEMAP_CONFIGS.satellite;
    const tileLayer = L.tileLayer(cfg.url, {
      maxZoom: cfg.maxZoom,
      subdomains: cfg.subdomains || 'abc',
      attribution: cfg.attr,
    });
    tileLayer.addTo(map);
    baseTileLayerRef.current = tileLayer;
    tileLayer.bringToBack();
  }, [baseMapType]);

  // 1. Dedicated SAR Scene Raster & Swath Layer (Updates only on SAR visibility, opacity, or incident change)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!sarLayerGroupRef.current) {
      sarLayerGroupRef.current = L.layerGroup().addTo(map);
    }
    const sarGroup = sarLayerGroupRef.current;
    sarGroup.clearLayers();

    // SAR Scene Image Overlay (Sentinel-1 C-Band radar backscatter speckle raster within swath footprint)
    if (layersVisible.sarImage !== false && incident.satellite?.swathPolygon && incident.satellite.swathPolygon.length >= 3) {
      const lats = incident.satellite.swathPolygon.map((p) => p[0]);
      const lons = incident.satellite.swathPolygon.map((p) => p[1]);
      const southLat = Math.min(...lats);
      const northLat = Math.max(...lats);
      const westLon = Math.min(...lons);
      const eastLon = Math.max(...lons);
      const imageBounds: [[number, number], [number, number]] = [
        [southLat, westLon],
        [northLat, eastLon],
      ];

      const sarImageUrl = incident.satellite.rawImageUrl || cachedSarTexture;
      if (sarImageUrl) {
        const sarImageOverlay = L.imageOverlay(sarImageUrl, imageBounds, {
          opacity: (layerOpacity / 100) * 0.72,
          interactive: false,
          className: 'sar-radar-raster-overlay',
        });

        sarImageOverlay.on('error', () => {
          if (cachedSarTexture && sarImageUrl !== cachedSarTexture) {
            sarImageOverlay.setUrl(cachedSarTexture);
          }
        });

        sarGroup.addLayer(sarImageOverlay);
      }
    }

    // SAR Swath Bounding Footprint Layer
    if (layersVisible.sarSwath && incident.satellite?.swathPolygon) {
      const swath = L.polygon(incident.satellite.swathPolygon, {
        color: '#06b6d4',
        weight: 1.5,
        dashArray: '6, 6',
        fillColor: '#0891b2',
        fillOpacity: layersVisible.sarImage === false ? 0.08 : 0.02,
      });
      swath.bindTooltip(
        `<div class="text-xs font-mono"><strong>SAR Swath</strong>: ${incident.satellite.satelliteName} (${incident.satellite.sensorType.split(' ')[0]})<br/><span class="text-[10px] text-slate-400">Res: ${incident.satellite.resolutionMeters}m | Pass: ${incident.satellite.orbitPass}</span></div>`,
        { sticky: true }
      );
      sarGroup.addLayer(swath);
    }
  }, [incident.id, incident.satellite, cachedSarTexture, layersVisible.sarImage, layersVisible.sarSwath, layerOpacity]);

  // 2. Dedicated GIS Polygons, EEZ, Slicks, Hindcast & Forecast Trajectories Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!featuresLayerGroupRef.current) {
      featuresLayerGroupRef.current = L.layerGroup().addTo(map);
    }
    const layerGroup = featuresLayerGroupRef.current;
    layerGroup.clearLayers();

    // India EEZ Boundary & MARPOL Special Areas Layer (from NTRO maritime specs)
    if (layersVisible.eez !== false) {
      const indiaEezCoords: [number, number][] = [
        [8.0, 68.0],
        [6.5, 77.5],
        [5.0, 82.5],
        [6.0, 87.0],
        [6.0, 93.5],
        [14.0, 94.5],
        [22.0, 92.0],
        [22.5, 88.5],
        [15.0, 80.0],
        [10.5, 79.5],
        [8.0, 77.0],
        [15.0, 72.5],
        [22.5, 68.0],
        [22.5, 66.5],
        [15.0, 66.5],
        [8.0, 68.0],
      ];
      const eezPolygon = L.polygon(indiaEezCoords, {
        color: '#f59e0b',
        weight: 1.5,
        dashArray: '6, 4',
        fillColor: '#f59e0b',
        fillOpacity: 0.02,
      });
      eezPolygon.bindTooltip(
        `<div class="text-xs font-mono"><strong class="text-amber-400">🇮🇳 India Exclusive Economic Zone (EEZ)</strong><br/><span class="text-[10px] text-slate-300">Territorial Maritime Jurisdiction · UNCLOS Art. 211 Enforcement</span></div>`,
        { sticky: true }
      );
      layerGroup.addLayer(eezPolygon);

      // MARPOL Special Area: Oman Area of Arabian Sea
      const marpolSpecialAreaCoords: [number, number][] = [
        [22.0, 56.0],
        [22.0, 72.0],
        [16.0, 72.0],
        [16.0, 56.0],
        [22.0, 56.0],
      ];
      const marpolPolygon = L.polygon(marpolSpecialAreaCoords, {
        color: '#38bdf8',
        weight: 1.2,
        dashArray: '4, 4',
        fillColor: '#38bdf8',
        fillOpacity: 0.03,
      });
      marpolPolygon.bindTooltip(
        `<div class="text-xs font-mono"><strong class="text-cyan-400">MARPOL Special Area (Oman Area / Arabian Sea)</strong><br/><span class="text-[10px] text-slate-300">MARPOL Annex I Reg 1.11.5 · Zero Discharge Standard</span></div>`,
        { sticky: true }
      );
      layerGroup.addLayer(marpolPolygon);
    }

    // Oil Spill Polygon Layer with Multi-Layered Glow & Depth
    if (layersVisible.oilSlick && incident.geometry?.polygon) {
      const slickAmbientGlow = L.polygon(incident.geometry.polygon, {
        color: '#f43f5e',
        weight: 8,
        opacity: 0.25,
        fillColor: '#f43f5e',
        fillOpacity: 0.08,
      });
      layerGroup.addLayer(slickAmbientGlow);

      const slick = L.polygon(incident.geometry.polygon, {
        color: '#f43f5e',
        weight: 2,
        fillColor: '#881337',
        fillOpacity: 0.75,
      });

      slick.bindPopup(`
        <div class="p-1 space-y-1.5 font-sans min-w-[220px]">
          <div class="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
            <span class="font-bold text-rose-400 text-xs flex items-center gap-1.5 font-mono uppercase">
              <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              SAR Detected Slick
            </span>
            <span class="text-[10px] font-mono bg-rose-950/80 text-rose-300 px-1.5 py-0.5 rounded border border-rose-800/60 font-semibold">
              ${incident.geometry.bonnCode.split(' ')[0]}
            </span>
          </div>
          <div class="text-xs space-y-1.5 text-slate-300 font-mono">
            <div class="flex justify-between"><span>Est. Area:</span> <strong class="text-white font-bold">${incident.geometry.areaKm2} km²</strong></div>
            <div class="flex justify-between"><span>Est. Volume:</span> <strong class="text-white font-bold">${incident.geometry.estimatedVolumeBarrels.toLocaleString()} bbl</strong></div>
            <div class="flex justify-between"><span>SAR Damping:</span> <strong class="text-emerald-400 font-bold">${incident.geometry.dampingRatioDb} dB</strong></div>
            <div class="flex justify-between"><span>Weathering:</span> <strong class="text-amber-300 font-bold">${incident.geometry.weatheringState}</strong></div>
          </div>
        </div>
      `);
      layerGroup.addLayer(slick);

      // Spill Centroid Marker with Beacon Rings
      const centroidIcon = L.divIcon({
        className: 'custom-centroid-icon',
        html: `
          <div class="relative flex items-center justify-center">
            <div class="w-6 h-6 rounded-full border border-rose-500 pulse-ring absolute"></div>
            <div class="w-3.5 h-3.5 rounded-full bg-rose-600 border-2 border-white shadow-[0_0_10px_rgba(244,63,94,0.8)] flex items-center justify-center">
              <div class="w-1 h-1 rounded-full bg-white"></div>
            </div>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const centroidMarker = L.marker([incident.geometry.centroid.lat, incident.geometry.centroid.lon], {
        icon: centroidIcon,
      });
      centroidMarker.bindTooltip(`<div class="font-mono text-xs"><strong class="text-rose-400">Spill Centroid</strong> <span class="text-[10px] text-slate-400">(T₀ Acquisition)</span></div>`, { permanent: false });
      layerGroup.addLayer(centroidMarker);
    }

    // Highlighted Advected Oil Spill Polygon (for selected Hindcast Step or scrubber offset)
    const activeHindcastStep =
      selectedHindcastStep ||
      (currentHoursOffset < 0
        ? incident.hindcastTrajectory?.find((s) => Math.abs(s.hoursOffset - currentHoursOffset) < 0.25)
        : null);

    if (
      layersVisible.oilSlick &&
      activeHindcastStep &&
      activeHindcastStep.hoursOffset !== 0 &&
      incident.geometry?.polygon
    ) {
      const dLat = activeHindcastStep.position.lat - incident.geometry.centroid.lat;
      const dLon = activeHindcastStep.position.lon - incident.geometry.centroid.lon;
      const advectedPolygon = incident.geometry.polygon.map(
        ([lat, lon]) => [lat + dLat, lon + dLon] as [number, number]
      );

      const hindcastGlow = L.polygon(advectedPolygon, {
        color: '#f59e0b',
        weight: 8,
        opacity: 0.45,
        fillColor: '#f59e0b',
        fillOpacity: 0.12,
      });
      layerGroup.addLayer(hindcastGlow);

      const hindcastSlick = L.polygon(advectedPolygon, {
        color: '#f97316',
        weight: 2.5,
        fillColor: '#ea580c',
        fillOpacity: 0.72,
        dashArray: '5, 5',
      });

      hindcastSlick.bindTooltip(
        `<div class="font-mono text-xs"><strong class="text-orange-300">Advected Slick Footprint (T${activeHindcastStep.hoursOffset.toFixed(1)}h)</strong><br/><span class="text-[10px] text-slate-300">Drift: ${activeHindcastStep.driftSpeedKts.toFixed(2)} kts | Error: ±${activeHindcastStep.uncertaintyRadiusKm.toFixed(2)} km</span></div>`,
        { sticky: true }
      );
      layerGroup.addLayer(hindcastSlick);

      const beaconIcon = L.divIcon({
        className: 'hindcast-active-beacon-icon',
        html: `
          <div class="relative flex items-center justify-center">
            <div class="w-10 h-10 rounded-full border-2 border-amber-400 animate-ping absolute opacity-80"></div>
            <div class="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-600 to-orange-500 border-2 border-white shadow-[0_0_12px_rgba(245,158,11,0.9)] flex items-center justify-center text-white text-[8px] font-bold font-mono">
              T${activeHindcastStep.hoursOffset.toFixed(0)}
            </div>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const beaconMarker = L.marker([activeHindcastStep.position.lat, activeHindcastStep.position.lon], {
        icon: beaconIcon,
      });
      beaconMarker.bindTooltip(
        `<div class="font-mono text-xs"><strong class="text-orange-400">Hindcast Event (T - ${Math.abs(activeHindcastStep.hoursOffset).toFixed(1)}h)</strong><br/><span class="text-[10px] text-slate-300">${activeHindcastStep.position.lat.toFixed(4)}°N, ${activeHindcastStep.position.lon.toFixed(4)}°E</span></div>`,
        { sticky: true }
      );
      layerGroup.addLayer(beaconMarker);
    }

    // Hindcast Trajectory & Origin Point
    if (layersVisible.hindcast && incident.hindcastTrajectory?.length > 0) {
      const latlngs = incident.hindcastTrajectory.map((t) => [t.position.lat, t.position.lon] as [number, number]);

      const hindcastLine = L.polyline(latlngs, {
        color: '#f97316',
        weight: 2.5,
        dashArray: '6, 6',
        opacity: 0.9,
      });
      layerGroup.addLayer(hindcastLine);

      incident.hindcastTrajectory.forEach((step, idx) => {
        const isSelectedStep =
          selectedHindcastStep && Math.abs(selectedHindcastStep.hoursOffset - step.hoursOffset) < 0.1;
        if (idx % 2 === 0 || idx === incident.hindcastTrajectory.length - 1 || isSelectedStep) {
          const circle = L.circle([step.position.lat, step.position.lon], {
            radius: step.uncertaintyRadiusKm * 1000,
            color: isSelectedStep ? '#f59e0b' : '#fb923c',
            weight: isSelectedStep ? 2.5 : 1,
            fillColor: isSelectedStep ? '#f59e0b' : '#ea580c',
            fillOpacity: isSelectedStep ? 0.25 : 0.08,
            dashArray: '3, 3',
          });
          circle.on('click', () => {
            if (onSelectHindcastStep) onSelectHindcastStep(step);
            if (onChangeHoursOffset) onChangeHoursOffset(step.hoursOffset);
            if (mapInstanceRef.current) {
              mapInstanceRef.current.flyTo([step.position.lat, step.position.lon], 12, {
                duration: 1.2,
                easeLinearity: 0.25,
              });
            }
          });
          circle.bindTooltip(
            `<div class="font-mono text-xs"><strong class="text-orange-400">Hindcast T${step.hoursOffset.toFixed(1)}h</strong><br/><span class="text-[10px] text-slate-300">Error: ±${step.uncertaintyRadiusKm.toFixed(2)} km</span></div>`,
            { sticky: true }
          );
          layerGroup.addLayer(circle);
        }
      });

      if (incident.hindcastOrigin) {
        const originIcon = L.divIcon({
          className: 'custom-origin-icon',
          html: `
            <div class="relative flex items-center justify-center">
              <div class="w-8 h-8 rounded-full border border-orange-400 pulse-ring absolute"></div>
              <div class="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-600 to-orange-500 border-2 border-white shadow-[0_0_12px_rgba(249,115,22,0.9)] flex items-center justify-center text-white text-[10px] font-bold">
                ★
              </div>
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const originMarker = L.marker(
          [incident.hindcastOrigin.position.lat, incident.hindcastOrigin.position.lon],
          { icon: originIcon }
        );

        originMarker.on('click', () => {
          const originStep = incident.hindcastTrajectory[incident.hindcastTrajectory.length - 1];
          if (originStep) {
            if (onSelectHindcastStep) onSelectHindcastStep(originStep);
            if (onChangeHoursOffset) onChangeHoursOffset(originStep.hoursOffset);
            if (mapInstanceRef.current) {
              mapInstanceRef.current.flyTo([originStep.position.lat, originStep.position.lon], 12, {
                duration: 1.2,
                easeLinearity: 0.25,
              });
            }
          }
        });

        originMarker.bindPopup(`
          <div class="p-1 space-y-1 font-sans min-w-[200px]">
            <div class="font-bold text-orange-400 text-xs border-b border-white/[0.08] pb-1 font-mono uppercase flex items-center gap-1">
              <span>★</span> Estimated Spill Origin
            </div>
            <div class="text-xs text-slate-300 space-y-1 font-mono">
              <div>Window: <strong class="text-white text-[11px]">${new Date(incident.hindcastOrigin.estimatedReleaseTime).toUTCString()}</strong></div>
              <div>Time Offset: <strong class="text-amber-300">T - ${incident.hindcastOrigin.hoursAgo}h</strong></div>
              <div>Confidence: <strong class="text-emerald-400">±${incident.hindcastOrigin.confidenceRadiusKm.toFixed(2)} km</strong></div>
            </div>
          </div>
        `);
        layerGroup.addLayer(originMarker);
      }
    }

    // Forecast Trajectory & Future Plume
    if (layersVisible.forecast && incident.forecastTrajectory?.length > 0) {
      const forecastLatLngs = incident.forecastTrajectory.map(
        (t) => [t.position.lat, t.position.lon] as [number, number]
      );

      const forecastLine = L.polyline(forecastLatLngs, {
        color: '#06b6d4',
        weight: 2,
        dashArray: '4, 4',
        opacity: 0.85,
      });
      layerGroup.addLayer(forecastLine);

      [6, 12, 24].forEach((hours) => {
        const step = incident.forecastTrajectory.find((s) => Math.abs(s.hoursOffset - hours) < 0.6);
        if (step) {
          const futureCircle = L.circle([step.position.lat, step.position.lon], {
            radius: step.uncertaintyRadiusKm * 1000,
            color: '#38bdf8',
            weight: 1,
            fillColor: '#0284c7',
            fillOpacity: 0.12,
          });
          futureCircle.bindTooltip(
            `<div class="font-mono text-xs"><strong class="text-cyan-400">Forecast +${hours}h</strong><br/><span class="text-[10px] text-slate-300">Rem. Vol: ~${step.weatheringVolumeRemainingPct.toFixed(0)}%</span></div>`,
            { sticky: true }
          );
          layerGroup.addLayer(futureCircle);
        }
      });
    }

    // Marine Protected Areas (MPAs)
    if (layersVisible.mpas && incident.marineProtectedAreasNearby) {
      incident.marineProtectedAreasNearby.forEach((mpa) => {
        const mpaIcon = L.divIcon({
          className: 'mpa-icon',
          html: `<div class="bg-emerald-950/95 border border-emerald-500/80 text-emerald-300 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.3)] whitespace-nowrap flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span>${mpa.name}</span>
          </div>`,
          iconAnchor: [35, 10],
        });
        const lastForecast = incident.forecastTrajectory?.[incident.forecastTrajectory.length - 1];
        if (lastForecast) {
          const marker = L.marker([lastForecast.position.lat + 0.15, lastForecast.position.lon + 0.15], {
            icon: mpaIcon,
          });
          marker.bindTooltip(
            `<div class="font-mono text-xs"><strong class="text-emerald-400">${mpa.name}</strong><br/><span class="text-[10px] text-slate-300">Dist: ${mpa.distanceKm} km | ETA: ${mpa.impactEtaHours}h</span></div>`,
            { sticky: true }
          );
          layerGroup.addLayer(marker);
        }
      });
    }

    // Investigated Vessel Tracks (Polylines)
    if (layersVisible.aisTracks && incident.vessels) {
      const hasFocusTarget = selectedVessel !== null;

      incident.vessels.forEach((vessel, idx) => {
        const isTopCulprit = idx === 0;
        const isSelected = selectedVessel?.mmsi === vessel.mmsi;
        const isDimmed = hasFocusTarget && !isSelected;
        const pings = vessel.historyPings;
        if (!pings || pings.length === 0) return;

        const trackPoints = pings.map((p) => [p.lat, p.lon] as [number, number]);
        const trackColor = isSelected
          ? '#38bdf8'
          : isTopCulprit
          ? '#ef4444'
          : '#64748b';

        const trackWeight = isSelected ? 3.5 : isTopCulprit ? 2.5 : 1.5;
        const trackOpacity = isDimmed ? 0.18 : isSelected ? 1.0 : isTopCulprit ? 0.85 : 0.45;

        const polyline = L.polyline(trackPoints, {
          color: trackColor,
          weight: trackWeight,
          opacity: trackOpacity,
          dashArray: isSelected ? undefined : isTopCulprit ? '6, 3' : '4, 4',
        });

        polyline.on('click', () => {
          onSelectVessel(vessel);
        });

        layerGroup.addLayer(polyline);
      });
    }
  }, [
    incident,
    layersVisible.eez,
    layersVisible.oilSlick,
    layersVisible.hindcast,
    layersVisible.forecast,
    layersVisible.mpas,
    layersVisible.aisTracks,
    selectedVessel,
    selectedHindcastStep,
    currentHoursOffset,
    onSelectVessel,
    onSelectHindcastStep,
    onChangeHoursOffset,
  ]);

  // 3. Dedicated Investigated Vessel Markers Layer (Scrubber interpolation & selection with crisp SVG markers)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!vesselsLayerGroupRef.current) {
      vesselsLayerGroupRef.current = L.layerGroup().addTo(map);
    }
    const layerGroup = vesselsLayerGroupRef.current;
    layerGroup.clearLayers();
    vesselMarkersRef.current = {};

    if (!layersVisible.aisTracks || !incident.vessels) return;
    const hasFocusTarget = selectedVessel !== null;

    incident.vessels.forEach((vessel, idx) => {
      const isTopCulprit = idx === 0;
      const isSelected = selectedVessel?.mmsi === vessel.mmsi;
      const isDimmed = hasFocusTarget && !isSelected;
      const pings = vessel.historyPings;
      if (!pings || pings.length === 0) return;

      const targetTimeMs =
        new Date(incident.timestamp).getTime() + currentHoursOffset * 3600 * 1000;

      const interp = interpolateVesselPosition(pings, targetTimeMs);
      const activeLat = interp.lat;
      const activeLon = interp.lon;
      const activeCog = interp.cog;
      const activeSog = interp.sog;

      const vesselColor = isTopCulprit ? '#f43f5e' : isSelected ? '#38bdf8' : '#64748b';
      const strokeColor = isTopCulprit ? '#fecdd3' : isSelected ? '#e0f2fe' : '#e2e8f0';
      const shipSvg = getTacticalShipSvg(vesselColor, strokeColor);

      const vesselHtml = `
        <div class="relative flex items-center justify-center cursor-pointer group ${
          isDimmed ? 'opacity-30 hover:opacity-100' : 'opacity-100'
        } transition-opacity duration-150 select-none" style="width: 44px; height: 44px;">
          ${
            isSelected
              ? `<div class="absolute w-12 h-12 rounded-full border-2 border-cyan-400 animate-ping opacity-75"></div>`
              : isTopCulprit
              ? `<div class="absolute w-10 h-10 rounded-full border border-rose-500 bg-rose-500/20 animate-ping"></div>`
              : ''
          }

          <!-- Realistic Crisp Naval Vessel Sprite with Heading Rotation -->
          <div class="relative flex items-center justify-center transition-transform group-hover:scale-125 pointer-events-none" style="width: 32px; height: 32px; transform: rotate(${activeCog}deg); transform-origin: center center;">
            ${shipSvg}
          </div>

          <!-- SagarNet-Style Clear Vessel Name & Speed Tag -->
          <div class="absolute left-8 whitespace-nowrap pointer-events-none flex items-center gap-1.5 font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[#070C12]/90 backdrop-blur-sm border border-white/[0.12] shadow-md z-30">
            <span class="${isTopCulprit ? 'text-rose-400 font-extrabold' : isSelected ? 'text-cyan-300 font-extrabold' : 'text-slate-200'}">
              ${vessel.name.toUpperCase()}
            </span>
            <span class="text-slate-500 text-[9px]">|</span>
            <span class="text-cyan-400 font-mono text-[10px]">
              ${activeSog.toFixed(1)} kn
            </span>
          </div>

          ${
            isTopCulprit
              ? `<div class="absolute -top-4.5 whitespace-nowrap bg-rose-950/95 text-rose-200 border border-rose-600 text-[8px] font-bold font-mono px-1.5 py-0.2 rounded-full shadow-lg">
                  #1 CULPRIT (${vessel.attributionScore}%)
                 </div>`
              : isSelected
              ? `<div class="absolute -top-4.5 whitespace-nowrap bg-cyan-950/95 text-cyan-200 border border-cyan-500 text-[8px] font-bold font-mono px-1.5 py-0.2 rounded-full shadow-lg">
                  INSPECTING
                 </div>`
              : ''
          }
        </div>
      `;

      const vesselIcon = L.divIcon({
        className: 'vessel-marker-sagarnet',
        html: vesselHtml,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });

      const marker = L.marker([activeLat, activeLon], { icon: vesselIcon });
      marker.on('click', () => {
        onSelectVessel(vessel);
      });

      marker.bindTooltip(`
        <div class="font-mono text-xs space-y-0.5">
          <div class="font-bold flex items-center justify-between gap-2 border-b border-white/[0.08] pb-0.5">
            <span class="${isTopCulprit ? 'text-rose-400' : isSelected ? 'text-cyan-400' : 'text-slate-200'}">${vessel.name}</span>
            <span class="text-[10px] text-slate-400">(${vessel.flag})</span>
          </div>
          <div class="text-[11px] text-slate-300">Type: ${vessel.vesselType}</div>
          <div class="text-[11px] text-slate-300">Speed: <strong class="text-white">${activeSog.toFixed(1)} kts</strong> | COG: <strong class="text-white">${activeCog.toFixed(0)}°</strong></div>
          <div class="text-[11px] flex justify-between pt-0.5"><span>Attribution:</span> <strong class="${vessel.attributionScore >= 75 ? 'text-rose-400' : 'text-amber-400'}">${vessel.attributionScore}/100</strong></div>
        </div>
      `);

      vesselMarkersRef.current[vessel.mmsi] = marker;
      layerGroup.addLayer(marker);
    });
  }, [incident.vessels, incident.timestamp, currentHoursOffset, selectedVessel, layersVisible.aisTracks, onSelectVessel]);

  // 4. Dedicated Real-time Live Satellite AIS Layer (Completely isolated from SAR & static layers)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!liveAisLayerGroupRef.current) {
      liveAisLayerGroupRef.current = L.layerGroup().addTo(map);
    }
    const layerGroup = liveAisLayerGroupRef.current;
    layerGroup.clearLayers();

    if (!layersVisible.liveAis || !liveVessels || liveVessels.length === 0) return;

    const liveShipSvg = getTacticalShipSvg('#10b981', '#a7f3d0');

    liveVessels.forEach((vessel) => {
      // Draw trailing breadcrumbs
      if (vessel.historyPings && vessel.historyPings.length > 1) {
        const latLngs = vessel.historyPings.map((p) => [p.lat, p.lon] as [number, number]);
        const trackLine = L.polyline(latLngs, {
          color: '#10b981',
          weight: 1.5,
          opacity: 0.6,
          dashArray: '2, 3',
        });
        layerGroup.addLayer(trackLine);
      }

      const liveHtml = `
        <div class="relative flex items-center justify-center cursor-pointer group select-none" style="width: 36px; height: 36px;">
          <div class="absolute w-8 h-8 rounded-full bg-emerald-500/20 animate-ping"></div>
          <div class="relative flex items-center justify-center transition-transform group-hover:scale-125 pointer-events-none" style="width: 26px; height: 26px; transform: rotate(${vessel.cog || 0}deg); transform-origin: center center;">
            ${liveShipSvg}
          </div>
          <div class="absolute left-7 whitespace-nowrap pointer-events-none flex items-center gap-1 font-mono text-[9.5px] font-bold px-1.5 py-0.2 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-600/50 shadow z-30">
            <span>${vessel.name.slice(0, 14)}</span>
            <span class="text-emerald-400 font-normal">| ${vessel.sog.toFixed(1)}kn</span>
          </div>
        </div>
      `;

      const liveIcon = L.divIcon({
        className: 'live-vessel-marker-sagarnet',
        html: liveHtml,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      const liveMarker = L.marker([vessel.lat, vessel.lon], { icon: liveIcon });
      if (onSelectLiveVessel) {
        liveMarker.on('click', () => {
          onSelectLiveVessel(vessel);
        });
      }

      liveMarker.bindTooltip(`
        <div class="font-mono text-xs space-y-0.5">
          <div class="font-bold text-emerald-400 border-b border-white/[0.08] pb-0.5 flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>LIVE AIS: ${vessel.name}</span>
          </div>
          <div class="text-[10px] text-slate-400">MMSI: ${vessel.mmsi} | Flag: ${vessel.flag}</div>
          <div class="text-[11px] text-slate-300">Speed: <strong class="text-white">${vessel.sog.toFixed(1)} kts</strong> | Heading: <strong class="text-white">${vessel.cog.toFixed(0)}°</strong></div>
          <div class="text-[10px] text-slate-400">Dest: ${vessel.destination || 'N/A'}</div>
        </div>
      `);

      layerGroup.addLayer(liveMarker);
    });
  }, [liveVessels, layersVisible.liveAis, onSelectLiveVessel]);

  const focusOnSpill = () => {
    if (!mapInstanceRef.current || !isActive) return;
    const targetLat = incident.location?.lat ?? 19.2;
    const targetLon = incident.location?.lon ?? 71.0;
    if (incident.geometry?.polygon && incident.geometry.polygon.length > 2) {
      try {
        const polyBounds = L.latLngBounds(incident.geometry.polygon.map(([la, lo]) => [la, lo]));
        if (polyBounds.isValid()) {
          mapInstanceRef.current.flyToBounds(polyBounds.pad(0.85), { duration: 1.4, maxZoom: 13 });
          return;
        }
      } catch (e) {
        console.warn('focusOnSpill error:', e);
      }
    }
    try {
      mapInstanceRef.current.flyTo([targetLat, targetLon], 12, { duration: 1.4, easeLinearity: 0.25 });
    } catch (e) {
      console.warn('focusOnSpill flyTo error:', e);
    }
  };

  const fitBoundsToAll = () => {
    if (!mapInstanceRef.current || !isActive || !incident.geometry?.polygon) return;
    try {
      const bounds = L.latLngBounds(incident.geometry.polygon);
      incident.vessels?.forEach((v) => {
        v.historyPings?.forEach((p) => bounds.extend([p.lat, p.lon]));
      });
      if (bounds.isValid()) {
        mapInstanceRef.current.fitBounds(bounds, { padding: [35, 35] });
      }
    } catch (e) {
      console.warn('fitBoundsToAll error:', e);
    }
  };

  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  };

  return (
    <div className="relative w-full h-full flex overflow-hidden bg-[#0B1118] text-slate-300 font-sans select-none p-3 gap-3 min-w-0 min-h-0">
      {/* Left Sidebar: Detection Profile, Metocean Conditions & Incident Queue */}
      {showLeftSidebar && (
        <aside className="w-80 border border-white/[0.08] bg-[#121A23] rounded-[18px] p-3.5 overflow-y-auto flex flex-col gap-3.5 shrink-0 z-20 shadow-[0_8px_32px_rgba(0,0,0,0.5)] transition-all duration-200">
          {/* DETECTION PROFILE SECTION */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]"></span>
                <span className="text-[11px] uppercase tracking-wider text-slate-200 font-mono font-bold">
                  Detection Profile
                </span>
              </div>
              <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/70 px-2 py-0.5 rounded-full border border-cyan-800/60 font-semibold">
                {incident.id.slice(0, 8)}
              </span>
            </div>

            {/* 4 Refined KPI Status Cards */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* Card 1: Est Area */}
              <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] flex flex-col justify-between hover:-translate-y-0.5 hover:border-cyan-500/40 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-slate-400 font-mono uppercase tracking-tight">Est. Area</span>
                  <div className="w-5 h-5 rounded-full bg-cyan-500/10 flex items-center justify-center">
                    <Droplets className="w-3 h-3 text-cyan-400" />
                  </div>
                </div>
                <div className="mt-1.5">
                  <span className="text-white font-mono font-bold text-base leading-none">{incident.geometry.areaKm2}</span>
                  <span className="text-[10px] text-slate-400 font-mono ml-0.5">km²</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9px] font-mono text-emerald-400">
                  <span>▲</span>
                  <span>99.2% Conf</span>
                </div>
              </div>

              {/* Card 2: Est Volume */}
              <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] flex flex-col justify-between hover:-translate-y-0.5 hover:border-amber-500/40 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-slate-400 font-mono uppercase tracking-tight">Est. Volume</span>
                  <div className="w-5 h-5 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                  </div>
                </div>
                <div className="mt-1.5">
                  <span className="text-amber-300 font-mono font-bold text-base leading-none">{incident.geometry.estimatedVolumeBarrels.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-400 font-mono ml-0.5">bbl</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9px] font-mono text-amber-400">
                  <span>●</span>
                  <span>±12% Tol</span>
                </div>
              </div>

              {/* Card 3: Est Age */}
              <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] flex flex-col justify-between hover:-translate-y-0.5 hover:border-rose-500/40 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-slate-400 font-mono uppercase tracking-tight">Release Age</span>
                  <div className="w-5 h-5 rounded-full bg-rose-500/10 flex items-center justify-center">
                    <Clock className="w-3 h-3 text-rose-400" />
                  </div>
                </div>
                <div className="mt-1.5">
                  <span className="text-rose-300 font-mono font-bold text-base leading-none">~{incident.hindcastOrigin.hoursAgo}</span>
                  <span className="text-[10px] text-slate-400 font-mono ml-0.5">Hours</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9px] font-mono text-rose-400">
                  <span>★</span>
                  <span>Hindcast T₀</span>
                </div>
              </div>

              {/* Card 4: Damping Ratio */}
              <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] flex flex-col justify-between hover:-translate-y-0.5 hover:border-emerald-500/40 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-slate-400 font-mono uppercase tracking-tight">SAR Damping</span>
                  <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <Activity className="w-3 h-3 text-emerald-400" />
                  </div>
                </div>
                <div className="mt-1.5">
                  <span className="text-emerald-300 font-mono font-bold text-base leading-none">{incident.geometry.dampingRatioDb}</span>
                  <span className="text-[10px] text-slate-400 font-mono ml-0.5">dB</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9px] font-mono text-emerald-400">
                  <span>✓</span>
                  <span>Mineral Oil</span>
                </div>
              </div>
            </div>

            {/* Geometry & Sensor Specs */}
            <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] space-y-1.5 text-xs font-mono">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-400">Centroid:</span>
                <span className="text-white font-semibold">{incident.geometry.centroid.lat.toFixed(4)}°N, {incident.geometry.centroid.lon.toFixed(4)}°E</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-400">Major Axis:</span>
                <span className="text-cyan-300 font-semibold">{incident.geometry.lengthKm} km ({incident.geometry.orientationDeg}°)</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-400">Satellite Sensor:</span>
                <span className="text-slate-200">{incident.satellite.satelliteName}</span>
              </div>
            </div>
          </div>

          {/* MET-OCEAN CONDITIONS SECTION */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-200 font-mono font-bold flex items-center gap-1.5">
                <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
                Copernicus Met-Ocean
              </span>
              <span className="text-[9px] font-mono text-emerald-300 bg-emerald-950/70 px-2 py-0.5 rounded-full border border-emerald-800/60 font-semibold">
                LIVE
              </span>
            </div>

            <div className="space-y-2 text-xs">
              {/* Currents */}
              <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <div className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <Navigation className="w-3.5 h-3.5 text-blue-400" />
                  </div>
                  <span className="font-medium text-[11px]">Current:</span>
                </div>
                <div className="font-mono text-right">
                  <span className="text-blue-300 font-bold">{incident.metocean.currentSpeedKts} kts</span>
                  <span className="text-slate-400 text-[10px] ml-1">@ {incident.metocean.currentDirDeg}°</span>
                </div>
              </div>

              {/* Surface Winds */}
              <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <div className="w-6 h-6 rounded-full bg-cyan-500/10 flex items-center justify-center">
                    <Wind className="w-3.5 h-3.5 text-cyan-400" />
                  </div>
                  <span className="font-medium text-[11px]">Winds (10m):</span>
                </div>
                <div className="font-mono text-right">
                  <span className="text-cyan-300 font-bold">{incident.metocean.windSpeedKts} kts</span>
                  <span className="text-slate-400 text-[10px] ml-1">@ {incident.metocean.windDirDeg}°</span>
                </div>
              </div>

              {/* Wave & Temp */}
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Waves className="w-3 h-3 text-emerald-400" />
                    Waves:
                  </span>
                  <span className="text-white font-bold">{incident.metocean.waveHeightM}m</span>
                </div>
                <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Thermometer className="w-3 h-3 text-amber-400" />
                    SST:
                  </span>
                  <span className="text-white font-bold">{incident.metocean.seaSurfaceTempC}°C</span>
                </div>
              </div>

              {/* Drift Vector indicator */}
              <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-white/[0.08] space-y-1 font-mono text-[11px]">
                <div className="flex justify-between text-slate-300">
                  <span>Net Drift Vector:</span>
                  <span className="text-orange-400 font-bold">
                    {(incident.metocean.currentSpeedKts + incident.metocean.windSpeedKts * incident.metocean.leewayFactor).toFixed(2)} kts
                  </span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Origin confidence: ±{incident.hindcastOrigin.confidenceRadiusKm.toFixed(1)} km
                </div>
              </div>
            </div>
          </div>

          {/* SENSITIVE MPAS OR OPERATIONAL EMPTY STATE */}
          <div className="flex flex-col gap-2 mt-auto">
            <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-mono font-bold flex items-center gap-1.5">
              <Shield className="w-3 h-3 text-emerald-400" />
              Protected Marine Areas
            </span>

            {incident.marineProtectedAreasNearby && incident.marineProtectedAreasNearby.length > 0 ? (
              <div className="bg-[#1B2530] p-2.5 rounded-[14px] border border-emerald-500/20 text-xs space-y-1.5">
                <div className="text-white font-semibold flex justify-between text-[11px]">
                  <span>{incident.marineProtectedAreasNearby[0].name}</span>
                  <span className="text-amber-400 font-mono">ETA {incident.marineProtectedAreasNearby[0].impactEtaHours}h</span>
                </div>
                <div className="text-[10px] text-slate-400 flex justify-between">
                  <span>Proximity: <strong className="text-slate-200">{incident.marineProtectedAreasNearby[0].distanceKm} km</strong></span>
                  <span className="text-emerald-400 font-mono font-bold">MONITORED</span>
                </div>
              </div>
            ) : (
              <div className="bg-[#1B2530]/60 p-3 rounded-[14px] border border-dashed border-white/[0.08] text-center space-y-1">
                <div className="text-[11px] text-slate-300 font-mono font-semibold">No MPAs in 50km Radius</div>
                <div className="text-[9px] text-slate-500 font-mono">Autonomous sanctuary alert standby</div>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Center Canvas Area: Interactive Hero Map & Floating Tactical Overlays */}
      <div className="flex-1 relative flex flex-col h-full min-w-0 bg-[#121A23] border border-white/[0.08] rounded-[18px] overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
        {/* Map Header HUD Bar */}
        <div className="h-10 px-3.5 bg-[#1B2530]/90 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between text-xs z-10 font-mono shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                setShowLeftSidebar((prev) => !prev);
                requestAnimationFrame(() => mapInstanceRef.current?.invalidateSize({ animate: false }));
              }}
              className="px-2.5 py-1 text-slate-300 hover:text-white rounded-full bg-[#121A23] border border-white/[0.08] hover:border-cyan-500/40 transition text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1"
              title="Toggle Left Profile Panel"
            >
              <span>{showLeftSidebar ? '◀ Hide Profile' : '▶ Show Profile'}</span>
            </button>
            <span className="text-slate-700">|</span>
            <div className="flex items-center gap-2.5 text-slate-400 text-[11px]">
              <span>TARGET: <strong className="text-white">{incident.id}</strong></span>
              <span className="hidden md:inline text-slate-600">|</span>
              <span className="hidden md:inline text-cyan-400">RES: {incident.satellite.resolutionMeters}m/px</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const next = !showRightSidebar;
                setShowRightSidebar(next);
                if (onTogglePipeline) onTogglePipeline(next);
                requestAnimationFrame(() => mapInstanceRef.current?.invalidateSize({ animate: false }));
              }}
              className="px-2.5 py-1 text-slate-300 hover:text-white rounded-full bg-[#121A23] border border-white/[0.08] hover:border-rose-500/40 transition text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1"
              title="Toggle Right Culprits Panel"
            >
              <span>{showRightSidebar ? 'Hide Suspects ▶' : '◀ Show Suspects'}</span>
            </button>
          </div>
        </div>

        {/* Map Container Viewport with 3D Perspective CSS capability */}
        <div className="w-full h-full flex-1 z-0 relative min-w-0 min-h-0 overflow-hidden bg-[#04070c]">
          <div
            ref={mapContainerRef}
            className="w-full h-full"
            style={{
              position: 'absolute',
              width: is3DMode ? '160%' : '100%',
              height: is3DMode ? '180%' : '100%',
              top: is3DMode ? '-40%' : '0',
              left: is3DMode ? '-30%' : '0',
              transform: is3DMode ? 'perspective(900px) rotateX(46deg)' : 'none',
              transformOrigin: '50% 75%',
              transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
          {/* Atmospheric Horizon Depth Overlay for 3D Mode */}
          {is3DMode && (
            <div className="absolute inset-0 pointer-events-none z-10 bg-gradient-to-b from-[#04070c] via-[#04070c]/25 via-35% to-transparent transition-opacity duration-500" />
          )}
        </div>

        {/* Top-Right Floating Circular Map Controls & Overlays */}
        <div className="absolute top-11 right-3 z-20 flex flex-col items-end gap-1.5 pointer-events-auto select-none">
          {/* 1. Primary Analysis & Modes Cluster */}
          <div className="flex flex-col items-center gap-1 bg-[#121A23]/95 backdrop-blur-md border border-white/[0.08] rounded-2xl p-1 shadow-2xl">
            {/* 1. Layer Switcher Toggle & Floating Rectangular Panel */}
            <div className="relative flex items-center">
              <button
                ref={layerBtnRef}
                onClick={() => {
                  setShowLayerPanel((prev) => !prev);
                  setShowHindcastDrawer(false);
                  setShowBasemapDropdown(false);
                }}
                className={`relative w-7.5 h-7.5 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 ${
                  showLayerPanel
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/60 shadow-[0_0_12px_rgba(6,182,212,0.45)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                }`}
                title="Toggle GIS Layer Stack"
                aria-label="Toggle GIS Layer Stack"
                aria-expanded={showLayerPanel}
              >
                <Layers className="w-3.5 h-3.5" />
                {showLayerPanel && (
                  <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0 border-y-4 border-y-transparent border-r-4 border-r-cyan-400 pointer-events-none" />
                )}
              </button>

              {/* Standalone GISLayerPopover Component */}
              <GISLayerPopover
                isOpen={showLayerPanel}
                onClose={() => setShowLayerPanel(false)}
                layersVisible={layersVisible}
                onToggleLayer={(layerKey) =>
                  setLayersVisible((prev) => ({
                    ...prev,
                    [layerKey]: !prev[layerKey],
                  }))
                }
                opacity={layerOpacity}
                onOpacityChange={setLayerOpacity}
                triggerRef={layerBtnRef}
              />
            </div>

            {/* 2. Interactive Hindcast Trajectory Table Toggle & Floating Panel */}
            <div className="relative flex items-center">
              <button
                ref={hindcastBtnRef}
                onClick={() => {
                  setShowHindcastDrawer((prev) => !prev);
                  setShowLayerPanel(false);
                  setShowBasemapDropdown(false);
                }}
                className={`relative w-7.5 h-7.5 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 ${
                  showHindcastDrawer
                    ? 'bg-orange-500/20 text-orange-300 border border-orange-500/60 shadow-[0_0_12px_rgba(249,115,22,0.45)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                }`}
                title="Toggle Hindcast Trajectory Table"
                aria-label="Toggle Hindcast Trajectory Table"
                aria-expanded={showHindcastDrawer}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {showHindcastDrawer && (
                  <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0 border-y-4 border-y-transparent border-r-4 border-r-orange-400 pointer-events-none" />
                )}
              </button>

              {/* Enterprise Floating Hindcast Trajectory Table Panel */}
              {showHindcastDrawer && (
                <div
                  ref={hindcastPopoverRef}
                  role="dialog"
                  aria-label="Backward Hindcast Trajectory"
                  style={{
                    position: 'absolute',
                    right: 'calc(100% + 14px)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '460px',
                    minHeight: '230px',
                    maxHeight: '320px',
                    height: 'auto',
                    zIndex: 10000,
                    borderRadius: '16px',
                    backgroundColor: '#121A23',
                  }}
                  className="border border-white/[0.08] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] text-xs font-mono flex flex-col map-floating-popover overflow-hidden select-none"
                >
                  {/* Header */}
                  <div className="p-3 bg-[#121A23] border-b border-white/[0.08] flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 flex items-center justify-center text-orange-400">
                        <RotateCcw className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-white font-heading tracking-wider uppercase">
                          HINDCAST TRAJECTORY TABLE
                        </h3>
                        <div className="text-[10px] text-orange-300 font-mono flex items-center gap-1.5 mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400"></span>
                          <span>Origin: T - {incident.hindcastOrigin.hoursAgo}h</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowHindcastDrawer(false)}
                      className="p-1 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-md transition"
                      title="Close Hindcast Table"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Scrollable Table Body with Sticky Header */}
                  <div className="overflow-y-auto overflow-x-auto flex-1 max-h-[160px]">
                    <table className="w-full text-left text-xs border-collapse font-mono">
                      <thead className="sticky top-0 z-10">
                        <tr className="bg-[#1B2530] text-slate-400 border-b border-white/[0.08] text-[9px] uppercase tracking-wider">
                          <th className="py-2 px-3">
                            <button
                              onClick={() => timeService.toggleTimeZoneMode()}
                              className="hover:text-cyan-300 transition"
                              title="Click to toggle timezone"
                            >
                              TIME ({tzMode})
                            </button>
                          </th>
                          <th className="py-2 px-2">POSITION (LAT, LON)</th>
                          <th className="py-2 px-2 text-right">DRIFT SPEED</th>
                          <th className="py-2 px-2 text-right">ERROR (±σ)</th>
                          <th className="py-2 px-3 text-right">ACTION</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04]">
                        {incident.hindcastTrajectory.map((step, idx) => {
                          const isOrigin = Math.abs(step.hoursOffset + incident.hindcastOrigin.hoursAgo) < 0.3;
                          const isSelected =
                            (selectedHindcastStep &&
                              Math.abs(selectedHindcastStep.hoursOffset - step.hoursOffset) < 0.1) ||
                            (currentHoursOffset <= 0 && Math.abs(step.hoursOffset - currentHoursOffset) < 0.25);
                          return (
                            <tr
                              key={idx}
                              onClick={() => {
                                if (onSelectHindcastStep) onSelectHindcastStep(step);
                                if (onChangeHoursOffset) onChangeHoursOffset(step.hoursOffset);
                                if (mapInstanceRef.current) {
                                  mapInstanceRef.current.flyTo(
                                    [step.position.lat, step.position.lon],
                                    12,
                                    { duration: 1.2, easeLinearity: 0.25 }
                                  );
                                }
                              }}
                              className={`group transition cursor-pointer hover:bg-[#1B2530]/70 ${
                                isSelected ? 'bg-orange-950/40 border-l-2 border-orange-400' : ''
                              }`}
                              title="Click to zoom map to this event and highlight slick polygon"
                            >
                              <td className="py-2 px-3 text-[11px] font-mono whitespace-nowrap">
                                <span className={isSelected || isOrigin ? 'text-orange-400 font-bold' : 'text-slate-300'}>
                                  {timeService.formatTimeOnly(step.timestamp, tzMode)}
                                </span>
                              </td>
                              <td className="py-2 px-2 text-slate-200 text-[11px] font-mono whitespace-nowrap">
                                {step.position.lat.toFixed(4)}°N, {step.position.lon.toFixed(4)}°E
                              </td>
                              <td className="py-2 px-2 text-right font-mono text-cyan-300 text-[11px] whitespace-nowrap">
                                {step.driftSpeedKts.toFixed(2)} kts
                              </td>
                              <td className="py-2 px-2 text-right font-mono text-amber-300 text-[11px] whitespace-nowrap">
                                ±{step.uncertaintyRadiusKm.toFixed(2)} km
                              </td>
                              <td className="py-2 px-3 text-right whitespace-nowrap">
                                {isSelected || isOrigin ? (
                                  <span className="px-2 py-0.5 rounded text-[9px] font-bold font-mono bg-amber-400 text-slate-950 uppercase shadow-sm">
                                    ACTIVE
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[9px] font-mono text-cyan-400 group-hover:text-cyan-200 border border-cyan-500/30 group-hover:border-cyan-400 uppercase transition">
                                    FLY TO →
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Basemap Selector Menu Popover */}
            <div className="relative flex items-center">
              <button
                ref={basemapBtnRef}
                onClick={() => {
                  setShowBasemapDropdown((prev) => !prev);
                  setShowLayerPanel(false);
                  setShowHindcastDrawer(false);
                }}
                className={`relative w-7.5 h-7.5 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 ${
                  showBasemapDropdown
                    ? 'bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.6)] font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                }`}
                title={`Basemap: ${BASEMAP_CONFIGS[baseMapType]?.name || 'Basemap Style'}`}
                aria-label="Select Basemap Style"
              >
                <Globe className="w-3.5 h-3.5" />
                {showBasemapDropdown && (
                  <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0 border-y-4 border-y-transparent border-r-4 border-r-cyan-400 pointer-events-none" />
                )}
              </button>

              {/* Floating Basemap Options Menu */}
              {showBasemapDropdown && (
                <div
                  ref={basemapDropdownRef}
                  role="dialog"
                  aria-label="Basemap Selector"
                  style={{
                    position: 'absolute',
                    right: 'calc(100% + 14px)',
                    top: 0,
                    width: '250px',
                    zIndex: 10000,
                    borderRadius: '16px',
                    backgroundColor: '#121A23',
                  }}
                  className="border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-2.5 text-xs font-mono flex flex-col gap-1 select-none"
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-white/[0.08]">
                    <span className="text-[10.5px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-cyan-400" />
                      BASEMAP STYLES
                    </span>
                    <button
                      onClick={() => setShowBasemapDropdown(false)}
                      className="p-0.5 text-slate-400 hover:text-white rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  {(Object.keys(BASEMAP_CONFIGS) as BaseMapType[]).map((key) => {
                    const mapCfg = BASEMAP_CONFIGS[key];
                    const isActive = baseMapType === key;
                    return (
                      <button
                        key={key}
                        onClick={() => {
                          setBaseMapType(key);
                          setShowBasemapDropdown(false);
                        }}
                        className={`flex items-center justify-between p-1.5 rounded-[8px] text-left transition-all ${
                          isActive
                            ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-700/80 shadow-sm font-semibold'
                            : 'hover:bg-[#1B2530] text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{mapCfg.icon}</span>
                          <div>
                            <div className="text-[11px] text-white font-medium">{mapCfg.name}</div>
                            <div className="text-[9px] text-slate-400">{mapCfg.attr.split(',')[0]}</div>
                          </div>
                        </div>
                        {isActive && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. 3D Tactical View Toggle */}
            <button
              onClick={() => setIs3DMode((prev) => !prev)}
              className={`w-7.5 h-7.5 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 ${
                is3DMode
                  ? 'bg-purple-600 text-white shadow-[0_0_12px_rgba(168,85,247,0.6)] font-bold border border-purple-400'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
              }`}
              title={is3DMode ? 'Disable 3D Perspective (Flat View)' : 'Enable 3D Perspective (46° Tilt View)'}
              aria-label="Toggle 3D Perspective"
            >
              <Box className="w-3.5 h-3.5" />
            </button>

            {/* 5. Reset Bearing to North (Compass N) */}
            <button
              onClick={() => {
                setBearingDeg(0);
                setIs3DMode(false);
                if (mapInstanceRef.current) {
                  mapInstanceRef.current.setView([incident.location.lat, incident.location.lon], mapInstanceRef.current.getZoom(), {
                    animate: true,
                  });
                }
              }}
              className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all duration-200 hover:scale-105 active:scale-95 relative group"
              title="Reset Bearing to North (0° / Flat Perspective)"
              aria-label="Reset Bearing to North"
            >
              <Compass className="w-3.5 h-3.5 text-rose-400" />
              <span className="absolute -bottom-0.5 -right-0.5 text-[7.5px] font-bold font-mono text-cyan-400 bg-[#0B1118] px-0.5 rounded-full border border-white/[0.1]">
                N
              </span>
            </button>

            {/* 6. Frame Slick Button */}
            <button
              onClick={() => {
                if (mapInstanceRef.current && incident.geometry.polygon) {
                  const bounds = L.polygon(incident.geometry.polygon).getBounds();
                  mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 13, animate: true });
                }
              }}
              className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all duration-200 hover:scale-105 active:scale-95"
              title="Frame Oil Slick Polygon"
              aria-label="Frame Oil Slick Polygon"
            >
              <Target className="w-3.5 h-3.5 text-emerald-400" />
            </button>
          </div>

          {/* 2. Navigation & Zoom Cluster */}
          <div className="flex flex-col items-center gap-1 bg-[#121A23]/95 backdrop-blur-md border border-white/[0.08] rounded-2xl p-1 shadow-2xl">
            {/* Fit Bounds to All */}
            <button
              onClick={fitBoundsToAll}
              className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all duration-200 hover:scale-105 active:scale-95"
              title="Recenter Map Bounds on Spill & Vessels"
              aria-label="Recenter Map Bounds"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>

            {/* Zoom In */}
            <button
              onClick={handleZoomIn}
              className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all duration-200 hover:scale-105 active:scale-95"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            {/* Zoom Out */}
            <button
              onClick={handleZoomOut}
              className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all duration-200 hover:scale-105 active:scale-95"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            {/* Target Inspector */}
            <button
              onClick={() => {
                if (mapInstanceRef.current) {
                  mapInstanceRef.current.flyTo([incident.location.lat, incident.location.lon], 11);
                }
              }}
              className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all duration-200 hover:scale-105 active:scale-95"
              title="Inspect Spill Target Center"
              aria-label="Inspect Target Center"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Bottom Left: GIS Coordinate Status Bar HUD & Map Legend */}
        <div className="absolute bottom-3 left-3 z-10 flex flex-col gap-2 max-w-[calc(100%-1.5rem)] pointer-events-none">
          {/* Command-Console HUD Bar */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-x-3.5 gap-y-1 bg-[#121A23]/95 backdrop-blur-md border border-white/[0.08] px-3.5 py-2 rounded-[14px] shadow-[0_8px_24px_rgba(0,0,0,0.6)] text-[10px] font-mono text-slate-300 select-none">
            {/* Radar Crosshair Indicator */}
            <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
              <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[10px] uppercase tracking-wider text-slate-300">RADAR HUD</span>
            </div>

            <span className="text-slate-700 hidden xs:inline">|</span>

            {/* Latitude */}
            <div className="flex items-center gap-1">
              <span className="text-slate-400">LAT:</span>
              <span className="text-white font-bold tracking-tight">
                {Math.abs(cursorCoords.lat).toFixed(5)}° {cursorCoords.lat >= 0 ? 'N' : 'S'}
              </span>
            </div>

            <span className="text-slate-700">|</span>

            {/* Longitude */}
            <div className="flex items-center gap-1">
              <span className="text-slate-400">LON:</span>
              <span className="text-white font-bold tracking-tight">
                {Math.abs(cursorCoords.lon).toFixed(5)}° {cursorCoords.lon >= 0 ? 'E' : 'W'}
              </span>
            </div>

            <span className="text-slate-700">|</span>

            {/* Zoom Level */}
            <div className="flex items-center gap-1">
              <span className="text-slate-400">ZOOM:</span>
              <span className="text-cyan-300 font-bold">
                {typeof zoomLevel === 'number' ? zoomLevel.toFixed(1) : zoomLevel}
              </span>
            </div>

            <span className="text-slate-700">|</span>

            {/* Projection */}
            <div className="flex items-center gap-1">
              <span className="text-slate-400">PROJ:</span>
              <span className="text-emerald-400 font-semibold">WGS84</span>
            </div>



            {/* Live Tracking Indicator */}
            <div className="hidden sm:flex items-center gap-1.5 pl-1 text-[9px]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isCursorActive ? 'bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.8)] animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className="text-slate-400 uppercase font-semibold text-[9px]">
                {isCursorActive ? 'LIVE' : 'CENTER'}
              </span>
            </div>
          </div>

          {/* Bottom Floating Map Legend */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-3 bg-[#121A23]/90 backdrop-blur-md border border-white/[0.08] px-3.5 py-1.5 rounded-[14px] text-[10px] font-mono text-slate-300 shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded bg-rose-600 border border-rose-400"></span>
              <span>Oil Slick</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-orange-400 font-bold">★</span>
              <span>Origin (T-origin)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-orange-500 border-t border-dashed border-orange-400"></span>
              <span>Hindcast</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-cyan-400 border-t border-dashed border-cyan-400"></span>
              <span>Forecast (+24h)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 ring-1 ring-white"></span>
              <span>Offending AIS</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-emerald-300 animate-pulse"></span>
              <span>🔴 Live AIS</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar: SagarNet 5-Step Intelligence Investigation Pipeline */}
      {showRightSidebar && (
        <aside className={`w-84 md:w-96 lg:w-[410px] xl:w-[430px] border border-white/[0.08] bg-[#0E151E] rounded-[18px] p-3.5 overflow-y-auto flex flex-col gap-3 shrink-0 z-20 shadow-[0_8px_32px_rgba(0,0,0,0.6)] transition-all duration-200 ${isDemoMode ? 'ring-1 ring-cyan-500/30' : ''}`}>
          {/* Top Orientation & Title Banner */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-cyan-400 font-bold uppercase tracking-wider">
                {pipelineStep === '00' ? 'ORIENTATION' : `PIPELINE STEP ${pipelineStep}`}
              </span>
              <span className="text-slate-400 font-medium">
                {pipelineStep === '00' ? '0/5 Complete' : `${parseInt(pipelineStep, 10)}/5 Complete`}
              </span>
            </div>
            <h2 className="text-base md:text-lg font-bold text-white tracking-tight">
              {pipelineStep === '00' && 'Case overview'}
              {pipelineStep === '01' && '01 Detection · SAR Analysis'}
              {pipelineStep === '02' && '02 Origin · RK4 Hindcast'}
              {pipelineStep === '03' && '03 Vessels · AIS Attribution'}
              {pipelineStep === '04' && '04 Evidence · Legal Chain'}
              {pipelineStep === '05' && '05 Report · Certified Dossier'}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              {pipelineStep === '00' && 'Everything the satellite, the ocean model and AIS agree on — on one map.'}
              {pipelineStep === '01' && 'Satellite radar backscatter segmentation and oil capillary wave damping quantification.'}
              {pipelineStep === '02' && '4th-order Runge-Kutta reverse advection trajectory from spill centroid to release locus.'}
              {pipelineStep === '03' && 'Spatio-temporal AIS candidate ranking, dark transponder gaps, and speed anomalies.'}
              {pipelineStep === '04' && 'Multi-tier evidentiary corroboration conforming to MARPOL 73/78 & UNCLOS Article 220.'}
              {pipelineStep === '05' && 'Cryptographically signed prosecution package for coastal state enforcement.'}
            </p>
          </div>

          {/* Evidence Strength Ladder (Tier 1-4) */}
          <div className="bg-[#141D28] p-2.5 rounded-[12px] border border-white/[0.06] space-y-1.5">
            <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
              <span className="uppercase font-semibold tracking-wider">EVIDENCE STRENGTH</span>
              <span className="text-cyan-300 font-bold">Tier 3 of 4 · Actionable</span>
            </div>
            <div className="grid grid-cols-4 gap-1 text-[8.5px] font-mono font-semibold text-center">
              <div className="py-1 px-1 rounded bg-emerald-950/80 border border-emerald-500/60 text-emerald-300">
                T1 Slick
              </div>
              <div className="py-1 px-1 rounded bg-amber-950/80 border border-amber-500/60 text-amber-300">
                T2 Suspect
              </div>
              <div className="py-1 px-1 rounded bg-purple-950/80 border border-purple-500/60 text-purple-300">
                T3 Anomaly
              </div>
              <div className="py-1 px-1 rounded bg-[#0A1017] border border-white/[0.08] text-slate-500">
                T4 ORB Match
              </div>
            </div>
          </div>

          {/* 6-Step Pipeline Tabs Navigation Bar */}
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-1 gap-1 text-[9.5px] font-mono font-bold select-none overflow-x-auto">
            {(['00', '01', '02', '03', '04', '05'] as const).map((step) => {
              const labels = {
                '00': 'OVERVIEW',
                '01': 'DETECTION',
                '02': 'ORIGIN',
                '03': 'VESSELS',
                '04': 'EVIDENCE',
                '05': 'REPORT',
              };
              const isActive = pipelineStep === step;
              return (
                <button
                  key={step}
                  onClick={() => setPipelineStep(step)}
                  className={`pb-1 px-1 whitespace-nowrap transition-all border-b-2 ${
                    isActive
                      ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_8px_rgba(6,182,212,0.3)]'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="opacity-60 mr-0.5">{step}</span> {labels[step]}
                </button>
              );
            })}
          </div>

          {/* Interactive Step Content Area */}
          <div className="flex-1 flex flex-col gap-3 min-h-[290px]">
            {/* STEP 00: OVERVIEW */}
            {pipelineStep === '00' && (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="bg-[#141D28] p-3 rounded-[14px] border border-cyan-500/30 space-y-1.5 shadow-sm">
                  <div className="text-[10px] font-bold font-mono text-cyan-400 uppercase tracking-wider">
                    START HERE
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">
                    Five steps take you from the radar pixel to a named ship. Pick one above, or review the four case indicators below — every figure is the model's estimate, backed by satellite physics.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                    THE CASE IN FOUR NUMBERS
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-[#141D28] p-2.5 rounded-[12px] border border-white/[0.06] space-y-0.5">
                      <div className="text-[9px] font-mono text-slate-400">SURFACE SLICK</div>
                      <div className="text-base font-bold text-white font-mono">{incident.geometry.areaKm2} km²</div>
                      <div className="text-[9px] text-cyan-400 font-mono">Sentinel-1 C-SAR</div>
                    </div>
                    <div className="bg-[#141D28] p-2.5 rounded-[12px] border border-white/[0.06] space-y-0.5">
                      <div className="text-[9px] font-mono text-slate-400">EST. DRIFT WINDOW</div>
                      <div className="text-base font-bold text-amber-300 font-mono">T - {incident.hindcastOrigin.hoursAgo}h</div>
                      <div className="text-[9px] text-slate-400 font-mono">RK4 Advection</div>
                    </div>
                    <div className="bg-[#141D28] p-2.5 rounded-[12px] border border-white/[0.06] space-y-0.5">
                      <div className="text-[9px] font-mono text-slate-400">TOP CANDIDATE</div>
                      <div className="text-base font-bold text-rose-400 font-mono">{incident.vessels[0]?.attributionScore || 77}%</div>
                      <div className="text-[9px] text-rose-300 font-mono truncate">{incident.vessels[0]?.name || 'MT OCEANIC TITAN'}</div>
                    </div>
                    <div className="bg-[#141D28] p-2.5 rounded-[12px] border border-white/[0.06] space-y-0.5">
                      <div className="text-[9px] font-mono text-slate-400">DARK AIS GAP</div>
                      <div className="text-base font-bold text-purple-300 font-mono">42 min</div>
                      <div className="text-[9px] text-purple-400 font-mono">Coincident with origin</div>
                    </div>
                  </div>
                </div>

                <div className="mt-auto pt-2">
                  <button
                    onClick={() => setPipelineStep('01')}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-mono font-bold rounded-[12px] flex items-center justify-between transition-all duration-200 shadow-md hover:scale-[1.01]"
                  >
                    <span>NEXT · STEP 01 Start with the detection</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 01: DETECTION */}
            {pipelineStep === '01' && (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="bg-[#141D28] p-3 rounded-[14px] border border-white/[0.06] space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-1.5">
                    <span className="text-slate-400 text-[10px]">RADAR SENSOR</span>
                    <span className="text-cyan-300 font-bold">{incident.satellite.satelliteName} ({incident.satellite.sensorType})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Bragg Wave Damping:</span>
                    <strong className="text-emerald-400">{incident.geometry.dampingRatioDb} dB</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Bonn Thickness Standard:</span>
                    <strong className="text-white">{incident.geometry.bonnCode}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Estimated Volume:</span>
                    <strong className="text-white">{incident.geometry.estimatedVolumeBarrels.toLocaleString()} bbl ({incident.geometry.estimatedVolumeM3} m³)</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Look-Alike False Alarm:</span>
                    <strong className="text-emerald-400">&lt; 1.2% (Biogenic Ruled Out)</strong>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (mapInstanceRef.current && incident.geometry.polygon) {
                      const bounds = L.polygon(incident.geometry.polygon).getBounds();
                      mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 13, animate: true });
                    }
                  }}
                  className="w-full py-2 px-3 bg-[#1B2530] hover:bg-[#22303E] border border-cyan-500/40 text-cyan-300 rounded-[10px] text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Inspect SAR Bragg Damping on Map</span>
                </button>

                <div className="mt-auto pt-2">
                  <button
                    onClick={() => setPipelineStep('02')}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-mono font-bold rounded-[12px] flex items-center justify-between transition-all duration-200 shadow-md"
                  >
                    <span>NEXT · STEP 02 Reconstruct origin with RK4</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 02: ORIGIN */}
            {pipelineStep === '02' && (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="bg-[#141D28] p-3 rounded-[14px] border border-white/[0.06] space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-1.5">
                    <span className="text-slate-400 text-[10px]">HINDCAST ENGINE</span>
                    <span className="text-amber-300 font-bold">4th-Order Runge-Kutta</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Release Locus:</span>
                    <strong className="text-white">{incident.hindcastOrigin.position.lat.toFixed(4)}°N, {incident.hindcastOrigin.position.lon.toFixed(4)}°E</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Time Ago:</span>
                    <strong className="text-amber-400">T - {incident.hindcastOrigin.hoursAgo} Hours</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Confidence Ellipse:</span>
                    <strong className="text-emerald-400">±{incident.hindcastOrigin.confidenceRadiusKm} km (95% CI)</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Leeway Windage Factor:</span>
                    <strong className="text-slate-300">3.0% Wind + ERA5 Stokes Drift</strong>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (onChangeHoursOffset) onChangeHoursOffset(-incident.hindcastOrigin.hoursAgo);
                    if (mapInstanceRef.current) {
                      mapInstanceRef.current.flyTo(
                        [incident.hindcastOrigin.position.lat, incident.hindcastOrigin.position.lon],
                        12,
                        { duration: 1.2 }
                      );
                    }
                  }}
                  className="w-full py-2 px-3 bg-[#1B2530] hover:bg-[#22303E] border border-amber-500/40 text-amber-300 rounded-[10px] text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rewind Time Scrubber to Origin (T - {incident.hindcastOrigin.hoursAgo}h)</span>
                </button>

                <div className="mt-auto pt-2">
                  <button
                    onClick={() => setPipelineStep('03')}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-mono font-bold rounded-[12px] flex items-center justify-between transition-all duration-200 shadow-md"
                  >
                    <span>NEXT · STEP 03 Correlate candidate AIS fleet</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 03: VESSELS */}
            {pipelineStep === '03' && (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span className="font-bold text-slate-200 uppercase tracking-wider">CANDIDATE RANKING</span>
                  <span>{incident.vessels.length} vessels screened</span>
                </div>

                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-0.5">
                  {incident.vessels.map((vessel, idx) => {
                    const isSelected = selectedVessel?.mmsi === vessel.mmsi;
                    const isTop = idx === 0;

                    return (
                      <div
                        key={vessel.mmsi}
                        onClick={() => onSelectVessel(vessel)}
                        className={`p-2.5 rounded-[12px] border transition-all duration-200 cursor-pointer select-none ${
                          isSelected
                            ? 'bg-[#1B2530] border-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.3)] ring-1 ring-cyan-500/50'
                            : isTop
                            ? 'bg-[#1B2530] border-rose-900/60 hover:border-rose-700/80 hover:-translate-y-0.5'
                            : 'bg-[#1B2530] border-white/[0.08] hover:border-white/[0.15] hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-4 h-4 rounded-md text-[9px] font-mono font-bold flex items-center justify-center ${
                                  vessel.attributionScore >= 75
                                    ? 'bg-rose-600 text-white shadow-sm'
                                    : vessel.attributionScore >= 50
                                    ? 'bg-amber-600 text-white shadow-sm'
                                    : 'bg-slate-700 text-slate-300'
                                }`}
                              >
                                #{idx + 1}
                              </span>
                              <h4 className="font-bold text-white text-xs font-mono">{vessel.name}</h4>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              MMSI: {vessel.mmsi} | Flag: {vessel.flag}
                            </div>
                          </div>

                          <div className="text-right font-mono">
                            <div
                              className={`text-xs font-bold ${
                                vessel.attributionScore >= 75
                                  ? 'text-rose-400'
                                  : vessel.attributionScore >= 50
                                  ? 'text-amber-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {vessel.attributionScore}%
                            </div>
                            <span className="text-[9px] text-slate-400 uppercase font-medium">{vessel.confidenceTier.split(' ')[0]}</span>
                          </div>
                        </div>

                        {/* Anomaly Badges */}
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {vessel.darkAisGap && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-amber-950/80 text-amber-300 border border-amber-800/60 font-semibold">
                              Dark AIS (42m)
                            </span>
                          )}
                          {vessel.anomalies.some((a) => a.toLowerCase().includes('throttling')) && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-rose-950/80 text-rose-300 border border-rose-800/60 font-semibold">
                              Slowdown (6.4kt)
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-auto pt-2">
                  <button
                    onClick={() => setPipelineStep('04')}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-mono font-bold rounded-[12px] flex items-center justify-between transition-all duration-200 shadow-md"
                  >
                    <span>NEXT · STEP 04 Assemble evidence ladder</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 04: EVIDENCE */}
            {pipelineStep === '04' && (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="bg-[#141D28] p-3 rounded-[14px] border border-white/[0.06] space-y-2.5 font-mono text-[11px]">
                  <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                    CHAIN OF CUSTODY & REGULATORY AUDIT
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-white font-bold">UNCLOS Article 211 & 220(3)</div>
                        <div className="text-[10px] text-slate-400">Coastal state enforcement jurisdiction validated in EEZ corridor.</div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-white font-bold">MARPOL 73/78 Annex I Reg 15</div>
                        <div className="text-[10px] text-slate-400">Exceeds 15 ppm effluent limit during night transit.</div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-white font-bold">SHA-256 Ledger Audit Seal</div>
                        <div className="text-[10px] text-slate-400 font-mono break-all text-cyan-300/80">9f8a4e...b129 (Tamper-proof certified)</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-auto pt-2">
                  <button
                    onClick={() => setPipelineStep('05')}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-mono font-bold rounded-[12px] flex items-center justify-between transition-all duration-200 shadow-md"
                  >
                    <span>NEXT · STEP 05 Generate court dossier</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 05: REPORT */}
            {pipelineStep === '05' && (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="bg-[#141D28] p-3.5 rounded-[14px] border border-rose-500/40 space-y-2 font-mono text-xs shadow-md">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
                    <span className="text-rose-400 font-bold uppercase text-[10px]">PROSECUTION BUNDLE</span>
                    <span className="text-emerald-400 text-[10px] font-bold">COURT READY</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px]">TARGET OFFENDING VESSEL:</span>
                    <div className="text-sm font-bold text-white">{incident.vessels[0]?.name || 'MT OCEANIC TITAN'}</div>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Attribution Probability:</span>
                    <strong className="text-rose-400 font-bold">{incident.vessels[0]?.attributionScore || 77}%</strong>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Enforcement Action:</span>
                    <strong className="text-cyan-300 font-bold">Immediate Flag State Notification</strong>
                  </div>
                </div>

                <button
                  onClick={onOpenForensicModal}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white text-xs font-mono font-bold uppercase rounded-[12px] flex items-center justify-center gap-2 transition-all duration-200 shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:scale-[1.01]"
                >
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                  <span>Export Certified UNCLOS Dossier</span>
                </button>

                <div className="mt-auto pt-2">
                  <button
                    onClick={() => setPipelineStep('00')}
                    className="w-full py-2 px-3 bg-[#1B2530] hover:bg-[#22303E] text-slate-300 text-xs font-mono rounded-[10px] flex items-center justify-center gap-1 transition"
                  >
                    <span>← Return to 00 Case Overview</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};


