import React, { useState, useEffect, useRef } from 'react';
import {
  Satellite,
  Shield,
  Radio,
  Waves,
  Ship,
  FileText,
  ChevronRight,
  Activity,
  ArrowRight,
  Crosshair,
  Cpu,
  Layers,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Compass,
  Eye,
  Zap,
  BarChart3,
  ExternalLink,
  Radar as RadarIcon,
  Maximize2,
  X,
  Sparkles,
  Check,
  Camera,
  MapPin,
  Play,
  Pause,
  Binary,
  Scale,
  Database,
  Gauge,
  Terminal,
  FileCheck2,
} from 'lucide-react';
import './landing.css';

export interface LandingPageProps {
  onOpenCommandCenter?: () => void;
}

const SATELLITE_EO_SHOWCASE = [
  {
    id: 'eo-deep-bay',
    title: 'Deep Ocean & Coastal Baseline Calibration',
    category: 'OPTICAL MULTI-SPECTRAL (MSI)',
    sensor: 'Sentinel-2A · 10m VNIR Bands (B2/B3/B4/B8)',
    location: '18.95°N, 72.82°E · Western Continental Shelf',
    description:
      'High-resolution multi-spectral spaceborne baseline capturing deep-water coastal bays. Calibrates solar specular reflection and water-leaving radiance to accurately identify surface film anomalies and ambient sea-surface temperature.',
    image: '/landing/satellite_coastal_bay.jpg',
    tag: 'SPECTRAL BASELINE',
    features: ['Solar Glint Normalization', 'Coastal Water Radiance', 'Multi-Band VNIR Alignment'],
  },
  {
    id: 'eo-estuary-plume',
    title: 'Estuarine Plume & Look-Alike Discriminator',
    category: 'TURBIDITY & HYDROCARBON SEPARATION',
    sensor: 'Sentinel-2B · SWIR Bands (B11/B12) + SAR C-Band',
    location: '9.93°N, 76.26°E · Southwest Estuary & Backwaters',
    description:
      'Advanced multi-band spectral discrimination distinguishing organic river sediment plumes, suspended matter, and algae blooms from true petroleum hydrocarbon discharges. Applies wind speed threshold (>4 kts) to eliminate low-wind false positives.',
    image: '/landing/satellite_estuary_plume.jpg',
    tag: 'LOOK-ALIKE SEPARATION',
    features: ['Sediment Runoff Filtering', '16 kts Wind Rule-Out', 'Bonn Agreement Thickness'],
  },
  {
    id: 'eo-delta-archipelago',
    title: 'Deltaic Corridor & Chokepoint Maritime Surveillance',
    category: 'CHOKEPOINT TRAFFIC CORRELATION',
    sensor: 'Sentinel-1A + Sentinel-2 MSI Composite',
    location: '8.48°N, 77.01°E · Strategic Maritime Chokepoint',
    description:
      'Continuous wide-area radar surveillance tracking dense commercial vessel traffic through complex archipelagic waterways and river deltas. Cross-correlates vessel transponder tracks with hydrodynamic dispersion patterns.',
    image: '/landing/satellite_delta_archipelago.jpg',
    tag: 'CHOKEPOINT TRAIL',
    features: ['Complex Channel Routing', 'High-Density AIS Fusion', 'Sub-Kilometer Drift Advection'],
  },
];

const SYSTEM_SHOWCASES = [
  {
    id: 'coastal-tracking',
    tabName: '01. COASTAL SAR SWATH',
    badge: 'COASTAL RADAR & REVERSE TRAJECTORY',
    tag: 'SENTINEL-1B C-BAND SWATH · 10M RES',
    title: 'High-Resolution Coastal Swath & Lagrangian Particle Advection',
    subtitle: '10m Spatial Resolution · Multi-Hour Backward Drift Cone · Suspect Interception',
    description:
      'High-precision ascending satellite radar pass captures the exact oil slick footprint along sensitive shoreline corridors. 4th-Order Runge-Kutta hydrodynamic advection backtracks oil particles across 5 hours (T-5) to correlate with passing commercial traffic (MT CHEM SUNSHINE at 11.6 kn vs. EVER LEADER at 19.1 kn).',
    image: '/landing/coastal_swath_tracking.png',
    metrics: [
      { label: 'Sensor Swath', val: 'Sentinel-1B (C-Band)' },
      { label: 'Spatial Resolution', val: '10m / pixel' },
      { label: 'Backtrack Window', val: 'T-5 Hours' },
      { label: 'Primary Suspect', val: 'MT CHEM SUNSHINE (72%)' },
    ],
    accent: '#f59e0b',
  },
  {
    id: 'sar-studio',
    tabName: '02. SAR AI & GEOMETRIC STUDIO',
    badge: 'SAR AI & GEOMETRIC ANALYSIS',
    tag: 'DEEP NEURAL SEGMENTATION · BONN-4',
    title: 'Autonomous SAR AI Mask & Geometric Properties Studio',
    subtitle: 'Dual-Pol C-Band Ingestion · Enhanced-Lee Speckle Filtering · Bonn-4 Thickness Categorization',
    description:
      'Processes raw Sentinel-1 Level-1 GRD imagery through Enhanced-Lee speckle reduction, extracts polarized VV backscatter, generates AI neural segmentations, and calculates precise geometric properties (surface area, aspect ratio, elongation heading, and estimated volume). Evaluates look-alike wind speed thresholds to rule out false positives.',
    image: '/landing/sar_ai_mask_studio.png',
    metrics: [
      { label: 'Surface Area', val: '2.9 km² (290 Ha)' },
      { label: 'Spilled Volume', val: '1,550 bbl' },
      { label: 'Bonn Standard', val: 'Bonn-4 (85 µm)' },
      { label: 'Look-Alike Test', val: 'PASSED (16 kts wind)' },
    ],
    accent: '#06b6d4',
  },
  {
    id: 'eez-tactical',
    tabName: '03. 3D EEZ INTERCEPTION GIS',
    badge: 'TACTICAL MARITIME GIS & INTERCEPTION',
    tag: 'EXCLUSIVE ECONOMIC ZONE (EEZ) · UNCLOS 211',
    title: '3D EEZ Territorial Surveillance & Coast Guard Asset Vectoring',
    subtitle: 'UNCLOS Art. 211 Enforcement · Real-Time AIS Fusion · Law Enforcement Interception',
    description:
      'Tactical 3D GIS visualization mapping national EEZ borders, sensitive marine bio-reserves, and real-time vessel vectors. Correlates oil discharge release locus (T-2) with primary culprit MV CORAL TRADER (87% confidence) while dynamically calculating interception course for Indian Coast Guard ship ICGS VAJRA (15.2 kn).',
    image: '/landing/eez_vessel_interception.png',
    metrics: [
      { label: 'Jurisdiction', val: 'India EEZ (UNCLOS 211)' },
      { label: 'Primary Culprit', val: 'MV CORAL TRADER (87%)' },
      { label: 'Response Asset', val: 'ICGS VAJRA (15.2 kn)' },
      { label: 'Release Locus', val: 'T-2 Hours Proven' },
    ],
    accent: '#ef4444',
  },
  {
    id: 'evidence-dossier',
    tabName: '04. FORENSIC EVIDENCE PREVIEW',
    badge: 'UNCLOS LEGAL DOSSIER & AUDIT TRAIL',
    tag: 'RESTRICTED // PS-26143 · SHA-256 SEAL',
    title: 'Automated Forensic Dossier & Multi-Format Pre-Flight Export',
    subtitle: 'Cryptographic SHA-256 Tamper-Proof Seal · SAR Hybrid Rasters · Admiralty Court Ready',
    description:
      'Synthesizes all satellite observations, Bragg wave damping transects (3.8 dB attenuation), slick geometry polygons, and AIS telemetry audit trails into a comprehensive, court-admissible forensic dossier. Exports instant GeoJSON, Suspects CSV, JSON, and high-resolution multi-page PDF evidence packages.',
    image: '/landing/evidence_report_preview.png',
    metrics: [
      { label: 'Classification', val: 'RESTRICTED // PS-26143' },
      { label: 'Bragg Damping', val: '3.8 dB Wave Damping' },
      { label: 'Data Formats', val: 'PDF, GeoJSON, CSV, JSON' },
      { label: 'Audit Security', val: 'SHA-256 Tamper-Proof' },
    ],
    accent: '#10b981',
  },
];

const TECHNICAL_PILLARS = [
  {
    id: 'bragg-physics',
    icon: Waves,
    tag: 'RADAR BACKSCATTER PHYSICS',
    title: 'Bragg Capillary Wave Damping Mechanism',
    formula: 'λ_B = λ_r / (2 · sin θ_i)',
    subtitle: 'Resonance Wavelength λ_B ≈ 4.5 cm at C-Band (5.405 GHz)',
    description:
      'Mineral oil forms a viscoelastic monomolecular surface film that suppresses ocean centimeter-scale capillary waves. This reduces radar backscatter by -8 dB to -14 dB in VV polarization, creating distinct dark patches against the rough ocean background.',
    details: [
      { label: 'Incident Frequency', val: '5.405 GHz (C-Band)' },
      { label: 'Incidence Angle', val: '38.5° (Sentinel-1)' },
      { label: 'Backscatter Damping', val: '3.8 to 12.4 dB' },
      { label: 'Valid Wind Speed', val: '3.0 - 12.0 m/s' },
    ],
    accent: '#38bdf8',
  },
  {
    id: 'rk4-advection',
    icon: Compass,
    tag: 'HYDRODYNAMIC HINDCAST PHYSICS',
    title: '4th-Order Runge-Kutta Lagrangian Drift',
    formula: 'x(t - Δt) = x(t) - ∫ [U_ocean + α · R(θ) · W_10 + U_Stokes] dτ',
    subtitle: 'HYCOM 1/12° Surface Currents + ECMWF 10m Wind Forcing',
    description:
      'Integrates ocean surface velocity vectors with wind leeway drag factor (α = 3.0%) and Coriolis deflection angle (θ = 28°) backward in time. Disperses millions of virtual Lagrangian particles to construct a 95% confidence release ellipse.',
    details: [
      { label: 'Integration Order', val: '4th-Order Runge-Kutta' },
      { label: 'Wind Drift Factor', val: 'α = 0.030 (3.0%)' },
      { label: 'Coriolis Deflection', val: '28° Clockwise (NH)' },
      { label: 'Ocean Resolution', val: 'HYCOM 1/12° (~9 km)' },
    ],
    accent: '#f59e0b',
  },
  {
    id: 'ais-attribution',
    icon: Ship,
    tag: 'SPATIO-TEMPORAL SCORING',
    title: 'Multi-Parametric Vessel Attribution Matrix',
    formula: 'S_attr = w_d · exp(-d_cpa² / 2σ_d²) + w_t · exp(-Δt² / 2σ_t²) + w_v · Δv + w_dark · I_gap',
    subtitle: 'Correlates CPA, Speed Deflections, Draught Loss & Transponder Gaps',
    description:
      'Evaluates all candidate vessels within the spatiotemporal release cone. Computes probabilistic scores based on Closest Point of Approach (CPA), abrupt speed drops during tank washing, draught loss from discharged cargo, and deliberate dark AIS shutoffs.',
    details: [
      { label: 'CPA Distance Tolerance', val: '≤ 1.2 Nautical Miles' },
      { label: 'Speed Deceleration', val: 'Δv ≥ 3.5 kts threshold' },
      { label: 'Dark AIS Gap Detection', val: 'Automated 24h Scan' },
      { label: 'Ranking Confidence', val: 'Probabilistic 0 - 100%' },
    ],
    accent: '#10b981',
  },
  {
    id: 'statutory-legal',
    icon: Scale,
    tag: 'UNCLOS & MARPOL JURISDICTION',
    title: 'Statutory Maritime Prosecution Standards',
    formula: 'MARPOL Annex I Reg. 15/34 + UNCLOS Arts. 211 / 217 / 220',
    subtitle: 'Cryptographic SHA-256 Audit Trail for Admiralty Court Admissibility',
    description:
      'Maps findings to international maritime law statutes. Verifies MARPOL Annex I 15 ppm effluent ceiling and 30 L/NM instantaneous discharge rate, compiling an immutable evidence dossier with a SHA-256 cryptographic seal ready for Port State Control actions.',
    details: [
      { label: 'EEZ Enforcement', val: 'UNCLOS Art. 211 (200 NM)' },
      { label: 'Discharge Ceiling', val: '15 ppm Oil-in-Water' },
      { label: 'Rate Limit', val: '30 Litres / Nautical Mile' },
      { label: 'Chain of Custody', val: 'SHA-256 Digital Seal' },
    ],
    accent: '#ef4444',
  },
];

const BENCHMARK_METRICS = [
  { metric: 'Satellite Revisit Cadence', val: '< 12 Hours', desc: 'Sentinel-1A/1B Constellation Swath' },
  { metric: 'Spatial Resolution', val: '10m / Pixel', desc: 'Interferometric Wide Swath (IW GRD)' },
  { metric: 'Neural AI Segmentation F1', val: '94.8%', desc: 'ResNet-34 U-Net Trained on SAR Datasets' },
  { metric: 'Look-Alike Rejection Rate', val: '98.6%', desc: 'Rules out Algae, Low-Wind & River Runoff' },
  { metric: 'Hindcast Computation Time', val: '< 3.2 Seconds', desc: 'Vectorized RK4 GPU Acceleration' },
  { metric: 'Case Dossier Generation', val: '< 45 Seconds', desc: 'Multi-Page High-Res PDF & GeoJSON' },
];

const SCENARIOS = [
  {
    id: 'INC-2026-ARABIAN-01',
    name: 'Arabian Sea / Mumbai High',
    region: 'Western Continental Shelf, India (EEZ)',
    area: '16.2 km²',
    volume: '~3,400 bbl',
    sensor: 'Sentinel-1A (C-Band VV)',
    suspect: 'MT OCEANIC TITAN',
    suspectType: 'Crude Oil Tanker (VLCC)',
    score: '94.2%',
    anomaly: '42 min Dark AIS Blackout + -0.45m Draught Loss',
  },
  {
    id: 'INC-2026-KERALA-02',
    name: 'Kerala Continental Shelf',
    region: 'Southwest EEZ & Cochin Offshore Corridor',
    area: '11.0 km²',
    volume: '~2,150 bbl',
    sensor: 'Sentinel-1B (C-Band VH)',
    suspect: 'MT DESH SHANTI',
    suspectType: 'Product Tanker (Aframax)',
    score: '88.5%',
    anomaly: 'Abrupt 4.2 kts speed drop at estimated discharge origin',
  },
  {
    id: 'INC-2026-MANNAR-03',
    name: 'Gulf of Mannar Biosphere',
    region: 'Indo-Sri Lanka Ecological Corridor (Palk Strait)',
    area: '8.4 km²',
    volume: '~1,600 bbl',
    sensor: 'Sentinel-1A (C-Band VV)',
    suspect: 'MV GANGA EXPRESS',
    suspectType: 'Bulk Carrier (Capesize)',
    score: '82.0%',
    anomaly: 'Course deflection of 28° across marine protected sanctuary',
  },
  {
    id: 'INC-2026-MALACCA-04',
    name: 'Strait of Malacca Approach',
    region: 'Andaman Sea & Nicobar Gateway',
    area: '14.8 km²',
    volume: '~2,900 bbl',
    sensor: 'Sentinel-1B (C-Band VV)',
    suspect: 'MT PACIFIC BREEZE',
    suspectType: 'Chemical / Oil Tanker',
    score: '79.4%',
    anomaly: 'Late night unpermitted engine-room bilge discharge signature',
  },
];

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Dual-Pol SAR Acquisition',
    subtitle: 'Sentinel-1 C-Band Ingestion',
    desc: 'Extracts calibrated VV/VH normalized radar backscatter (\u03c3\u2070) to detect dark ocean patches and severe Bragg capillary wave damping (-11.2 dB).',
    icon: Satellite,
    badge: '10m Resolution · All-Weather',
    accent: '#38bdf8',
  },
  {
    step: '02',
    title: 'Neural AI Segmentation',
    subtitle: 'ResNet-34 U-Net Deep Learning',
    desc: 'Differentiates mineral oil slicks from biogenic look-alikes, computes exact surface area, and applies Bonn Agreement appearance codes.',
    icon: Cpu,
    badge: '98.6% Model Confidence',
    accent: '#a855f7',
  },
  {
    step: '03',
    title: 'Hydrodynamic Hindcast',
    subtitle: '4th-Order Runge-Kutta Advection',
    desc: 'Simulates backward drift through HYCOM ocean surface currents and ECMWF 10m wind fields to pinpoint the exact time and locus of discharge.',
    icon: Waves,
    badge: 'RK4 Vector Physics',
    accent: '#f59e0b',
  },
  {
    step: '04',
    title: 'AIS Vessel Attribution',
    subtitle: 'Multi-Parametric Spatio-Temporal Match',
    desc: 'Correlates historical AIS tracks with the release window, flagging closest point of approach (CPA), speed drops, draught loss, and dark AIS gaps.',
    icon: Ship,
    badge: 'Real-time & Historical Telemetry',
    accent: '#10b981',
  },
  {
    step: '05',
    title: 'UNCLOS Evidence Dossier',
    subtitle: 'Automated High-Res Forensic Export',
    desc: 'Compiles satellite radar rasters, transect profiles, trajectory charts, and statutory MARPOL/UNCLOS findings into a tamper-proof SHA-256 sealed PDF.',
    icon: FileText,
    badge: 'Court-Admissible Export',
    accent: '#ec4899',
  },
];

const CAPABILITIES = [
  {
    title: 'Multi-Sensor Spaceborne Surveillance',
    desc: 'Operates continuously through cloud cover, monsoons, and night-time conditions using Sentinel-1 C-Band SAR and optical multi-spectral sensors.',
    icon: Satellite,
    color: '#38bdf8',
  },
  {
    title: 'Dark AIS Transponder Gap Detection',
    desc: 'Identifies deliberate transponder shutdowns by vessels attempting illicit tank-washing or bilge discharges within national EEZs.',
    icon: Eye,
    color: '#ef4444',
  },
  {
    title: 'Bragg Wave Damping Cross-Section',
    desc: 'Calculates transect profiles showing severe suppression of ocean capillary waves (8–12 dB damping) to verify hydrocarbon presence.',
    icon: BarChart3,
    color: '#f59e0b',
  },
  {
    title: 'Automated Multi-Candidate Ranking',
    desc: 'Computes explainable attribution scores across all candidate vessels operating within the hydrodynamic release cone.',
    icon: Crosshair,
    color: '#10b981',
  },
  {
    title: 'Defense-Grade PostGIS Architecture',
    desc: 'High-throughput spatial indexing for millions of AIS voyage points and polygon spatial intersections at sub-second response times.',
    icon: Layers,
    color: '#8b5cf6',
  },
  {
    title: 'Cryptographic Chain of Custody',
    desc: 'Every evidence dossier is stamped with an immutable SHA-256 audit hash and official Coast Guard / Port State Control action directives.',
    icon: Lock,
    color: '#06b6d4',
  },
];

export default function LandingPage({ onOpenCommandCenter = () => {} }: LandingPageProps) {
  const [activeShowcase, setActiveShowcase] = useState(SYSTEM_SHOWCASES[0]);
  const [activeScenario, setActiveScenario] = useState(SCENARIOS[0]);
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    document.body.classList.add('landing-active');
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);
    return () => {
      document.body.classList.remove('landing-active');
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const toggleVideoPlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsVideoPlaying(true);
      } else {
        videoRef.current.pause();
        setIsVideoPlaying(false);
      }
    }
  };

  return (
    <div className="as-landing as-grid-pattern relative select-none">
      {/* ─────────────────────────────────────────────────────────────
          1. TACTICAL TOP NAVIGATION HEADER
         ───────────────────────────────────────────────────────────── */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#070B10]/95 backdrop-blur-md border-b border-white/[0.08] shadow-2xl py-3'
            : 'bg-transparent border-b border-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Brand Logo & Defense Insignia */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-10 h-10 rounded-[12px] bg-[#0D131C] border border-cyan-500/40 p-2 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.25)]">
              <RadarIcon className="w-full h-full text-cyan-400 animate-pulse" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-white uppercase font-mono leading-none">
                AEROMARINE <span className="text-cyan-400">SPILLGUARD</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider mt-0.5">
                DEFENCE SAR &amp; AIS ATTRIBUTION SYSTEM · PS-26143
              </span>
            </div>
          </div>

          {/* Center Links */}
          <div className="hidden md:flex items-center gap-6 text-xs font-mono font-medium text-slate-300">
            <a href="#reconnaissance" className="hover:text-cyan-400 transition-colors">RECONNAISSANCE HUD</a>
            <a href="#satellite-eo" className="hover:text-cyan-400 transition-colors">EARTH OBSERVATION</a>
            <a href="#specifications" className="hover:text-cyan-400 transition-colors">ARCHITECTURE &amp; SPECS</a>
            <a href="#pipeline" className="hover:text-cyan-400 transition-colors">PIPELINE</a>
            <a href="#scenarios" className="hover:text-cyan-400 transition-colors">CASES</a>
          </div>

          {/* Right Action: Launch Command Center */}
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenCommandCenter}
              className="flex items-center gap-2 px-4 py-2 rounded-[10px] bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono text-xs font-bold tracking-wider uppercase as-btn-glow transition-all active:scale-95 shadow-lg"
            >
              <span>COMMAND CENTER</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* ─────────────────────────────────────────────────────────────
          2. HERO SECTION WITH CINEMATIC SATELLITE VIDEO BACKGROUND
         ───────────────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-16 lg:pt-40 lg:pb-24 as-radar-glow overflow-hidden min-h-[90vh] flex items-center">
        {/* 🎬 Background Video Layer */}
        <div className="as-hero-video-container">
          <video
            ref={videoRef}
            autoPlay
            loop
            muted
            playsInline
            className="as-hero-video"
            poster="/landing/satellite_coastal_bay.jpg"
          >
            <source src="/landing/hero-video.mp4" type="video/mp4" />
          </video>
          {/* Dark Tactical Vignette Overlay */}
          <div className="as-video-vignette" />
        </div>

        {/* Ambient Glow Spheres */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-cyan-500/10 rounded-full blur-[160px] pointer-events-none z-[2]" />
        <div className="absolute top-1/3 right-10 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none z-[2]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
          <div className="text-center max-w-3xl mx-auto">
            {/* Top Tactical Chip */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0D131C]/90 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-semibold mb-6 shadow-xl backdrop-blur-md">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>DEFENCE SPECIFICATION // SIH PS-26143 · NATIONAL EEZ SURVEILLANCE</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1] font-sans drop-shadow-md">
              Space-to-Sea <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-400 bg-clip-text text-transparent">Oil Spill Intelligence</span> &amp; AIS Vessel Attribution
            </h1>

            {/* Sub-headline */}
            <p className="mt-6 text-sm sm:text-base lg:text-lg text-slate-200 font-normal leading-relaxed max-w-2xl mx-auto drop-shadow-sm">
              Transforming spaceborne Synthetic Aperture Radar (SAR) observations and multi-spectral optical Earth observations into court-admissible forensic evidence through deep neural AI segmentation and 4th-order Lagrangian hindcast physics.
            </p>

            {/* Action Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={onOpenCommandCenter}
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-[12px] bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono text-sm font-bold tracking-wider uppercase as-btn-glow transition-all active:scale-95 shadow-2xl"
              >
                <Radio className="w-4 h-4 text-slate-950" />
                <span>ENTER COMMAND CENTER</span>
                <ArrowRight className="w-4 h-4 text-slate-950" />
              </button>
              <a
                href="#reconnaissance"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-[12px] bg-[#0D131C]/90 hover:bg-[#151D2A] border border-white/[0.2] hover:border-cyan-500/40 text-slate-200 font-mono text-xs font-semibold tracking-wider transition-all backdrop-blur-md shadow-lg"
              >
                <RadarIcon className="w-3.5 h-3.5 text-cyan-400" />
                <span>EXPLORE MISSION RECONNAISSANCE</span>
                <ChevronRight className="w-3.5 h-3.5 text-cyan-400" />
              </a>
            </div>

            {/* Key Telemetry Badges */}
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              <div className="p-3 rounded-[12px] bg-[#0D131C]/85 border border-white/[0.1] backdrop-blur-md shadow-lg">
                <div className="text-xl font-bold font-mono text-cyan-400">10m / px</div>
                <div className="text-[11px] text-slate-300 font-mono mt-0.5">Sentinel-1 C-Band SAR</div>
              </div>
              <div className="p-3 rounded-[12px] bg-[#0D131C]/85 border border-white/[0.1] backdrop-blur-md shadow-lg">
                <div className="text-xl font-bold font-mono text-emerald-400">94.2%</div>
                <div className="text-[11px] text-slate-300 font-mono mt-0.5">AI Attribution Accuracy</div>
              </div>
              <div className="p-3 rounded-[12px] bg-[#0D131C]/85 border border-white/[0.1] backdrop-blur-md shadow-lg">
                <div className="text-xl font-bold font-mono text-amber-400">4th-Order</div>
                <div className="text-[11px] text-slate-300 font-mono mt-0.5">Lagrangian RK4 Advection</div>
              </div>
              <div className="p-3 rounded-[12px] bg-[#0D131C]/85 border border-white/[0.1] backdrop-blur-md shadow-lg">
                <div className="text-xl font-bold font-mono text-purple-400">&lt;45s</div>
                <div className="text-[11px] text-slate-300 font-mono mt-0.5">Automated Case Dossier</div>
              </div>
            </div>

            {/* Video HUD Control Tag & Toggle */}
            <div className="mt-6 flex items-center justify-center gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#070B10]/80 border border-white/[0.1] text-slate-400 text-[10px] font-mono backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span>LIVE ORBITAL PASS FEED // SENTINEL-1A C-BAND RADAR</span>
              </div>
              <button
                onClick={toggleVideoPlay}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#121A23]/90 hover:bg-[#1B2530] border border-cyan-500/30 text-cyan-300 hover:text-white text-[10px] font-mono transition"
                title={isVideoPlaying ? 'Pause Video Feed' : 'Resume Video Feed'}
              >
                {isVideoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{isVideoPlaying ? 'PAUSE' : 'PLAY'}</span>
              </button>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              LIVE RECONNAISSANCE HUD COCKPIT (CLEAN HD IMAGE CONTAINER)
             ───────────────────────────────────────────────────────────── */}
          <div id="reconnaissance" className="mt-14 max-w-5xl mx-auto rounded-[20px] bg-[#0D131C]/95 border border-cyan-500/30 p-4 sm:p-6 shadow-[0_0_70px_rgba(6,182,212,0.2)] relative overflow-hidden backdrop-blur-md">
            {/* Header with Switcher Tabs */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between pb-4 border-b border-white/[0.08] gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                  LIVE TACTICAL MISSION RECONNAISSANCE HUD
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-bold">
                  CRYSTAL-CLEAR HD FEED
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 bg-[#070B10] p-1 rounded-[10px] border border-white/[0.08] text-[11px] font-mono">
                {SYSTEM_SHOWCASES.map((showcase) => (
                  <button
                    key={showcase.id}
                    onClick={() => setActiveShowcase(showcase)}
                    className={`px-3 py-1.5 rounded-[6px] transition font-bold ${
                      activeShowcase.id === showcase.id
                        ? 'bg-cyan-500 text-slate-950 shadow-md'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    {showcase.tabName}
                  </button>
                ))}
              </div>
            </div>

            {/* Tactical Chassis Viewport Window */}
            <div className="mt-4 rounded-[14px] bg-[#070B10] border border-cyan-500/25 overflow-hidden shadow-2xl">
              {/* Window Title Bar */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#0A1017] border-b border-white/[0.08] text-xs font-mono text-slate-400">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="text-slate-300 font-semibold ml-2">{activeShowcase.title}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-cyan-400 hidden sm:inline">{activeShowcase.tag}</span>
                  <button
                    onClick={() => setZoomImage(activeShowcase.image)}
                    className="flex items-center gap-1 text-[11px] text-cyan-300 hover:text-white transition cursor-pointer"
                    title="Inspect in High-Resolution"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>ZOOM HD</span>
                  </button>
                </div>
              </div>

              {/* Clean HD Image Container */}
              <div 
                className="relative w-full bg-[#05080C] p-2 sm:p-4 flex items-center justify-center cursor-zoom-in"
                onClick={() => setZoomImage(activeShowcase.image)}
              >
                <img
                  src={activeShowcase.image}
                  alt={activeShowcase.title}
                  className="w-full h-auto max-h-[480px] object-contain rounded-[8px] border border-white/[0.06] shadow-lg transition-transform duration-300 hover:scale-[1.008]"
                  loading="lazy"
                />
              </div>

              {/* Bottom Info & Metrics Footer */}
              <div className="p-4 bg-[#0A1017] border-t border-white/[0.08]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono text-cyan-400 font-bold tracking-wider">
                      {activeShowcase.badge}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {activeShowcase.description}
                    </p>
                  </div>
                  <button
                    onClick={onOpenCommandCenter}
                    className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-[8px] bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono text-xs font-bold transition shadow-md"
                  >
                    <span>LAUNCH STUDIO</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 4 Key Metrics Cards */}
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-white/[0.06]">
                  {activeShowcase.metrics.map((m) => (
                    <div key={m.label} className="p-2.5 rounded-[8px] bg-[#0D131C] border border-white/[0.08]">
                      <div className="text-[9px] text-slate-400 font-mono uppercase">{m.label}</div>
                      <div className="text-xs font-bold text-cyan-300 font-mono mt-0.5 truncate">{m.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. SPACEBORNE SATELLITE EARTH OBSERVATION (3 REAL SATELLITE SCENES)
         ───────────────────────────────────────────────────────────── */}
      <section id="satellite-eo" className="py-20 bg-[#070B10] border-t border-white/[0.08] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-mono font-semibold mb-3">
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>SPACEBORNE EARTH OBSERVATION (EO) SUITE</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-1 font-sans">
              High-Altitude Multi-Spectral Optical &amp; Coastal Observation
            </h2>
            <p className="text-slate-400 text-sm mt-3">
              Fusing true-color VNIR / SWIR optical Sentinel-2 imagery with C-Band SAR radar backscatter to isolate biological river plumes from illicit petroleum discharges.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {SATELLITE_EO_SHOWCASE.map((eo, idx) => (
              <div
                key={eo.id}
                className="as-card-glass rounded-[18px] overflow-hidden border border-white/[0.08] hover:border-cyan-500/40 transition-all duration-300 flex flex-col justify-between group shadow-xl"
              >
                {/* Image Chassis with Zoom */}
                <div 
                  className="relative w-full aspect-[4/3] overflow-hidden bg-black/60 cursor-zoom-in"
                  onClick={() => setZoomImage(eo.image)}
                >
                  <img
                    src={eo.image}
                    alt={eo.title}
                    className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D131C] via-transparent to-transparent opacity-80" />
                  
                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#070B10]/90 text-cyan-300 border border-cyan-500/30 backdrop-blur-md font-bold">
                      {eo.tag}
                    </span>
                  </div>

                  <div className="absolute top-3 right-3">
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-[#070B10]/80 text-slate-300 border border-white/[0.1] backdrop-blur-md">
                      HD PASS #{idx + 1}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-slate-200">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      <span>{eo.location}</span>
                    </span>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col justify-between bg-[#0B1118]">
                  <div>
                    <div className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider">
                      {eo.category}
                    </div>
                    <h3 className="text-base font-bold text-white mt-1 font-sans group-hover:text-cyan-300 transition-colors">
                      {eo.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      {eo.description}
                    </p>

                    {/* Features list */}
                    <div className="mt-4 pt-3 border-t border-white/[0.06] flex flex-wrap gap-1.5">
                      {eo.features.map((feat) => (
                        <span
                          key={feat}
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-300 bg-[#070B10] px-2 py-0.5 rounded border border-white/[0.06]"
                        >
                          <Check className="w-2.5 h-2.5 text-emerald-400" />
                          <span>{feat}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-white/[0.08] flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-500 truncate max-w-[170px]">
                      {eo.sensor}
                    </span>
                    <button
                      onClick={() => setZoomImage(eo.image)}
                      className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-white transition font-bold"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>INSPECT PASS</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. INFORMATIVE SCIENTIFIC & MATHEMATICAL ARCHITECTURE SECTION
             (REPLACES DUPLICATE STUDIO GALLERY WITH HIGH-VALUE SPECS)
         ───────────────────────────────────────────────────────────── */}
      <section id="specifications" className="py-20 bg-[#0B1118] border-t border-white/[0.08] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-mono font-semibold mb-3">
              <Binary className="w-3.5 h-3.5 text-cyan-400" />
              <span>DEFENCE TECHNICAL SPECIFICATION &amp; METHODOLOGY</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-1 font-sans">
              Scientific Physics &amp; Mathematical Formulations
            </h2>
            <p className="text-slate-400 text-sm mt-3">
              An in-depth breakdown of the radar physics, hydrodynamic Lagrangian hindcasting, and statutory legal algorithms underpinning the AeroMarine SpillGuard forensic attribution engine.
            </p>
          </div>

          {/* 4 Core Mathematical Pillars */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {TECHNICAL_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.id}
                  className="as-card-glass p-6 sm:p-7 rounded-[20px] border border-white/[0.08] hover:border-cyan-500/40 transition-all duration-300 flex flex-col justify-between relative group shadow-xl"
                >
                  <div>
                    {/* Header with Tag & Icon */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-cyan-400">PILLAR 0{idx + 1}</span>
                        <span className="text-slate-500">•</span>
                        <span className="text-[11px] font-mono text-slate-300 font-semibold">{pillar.tag}</span>
                      </div>
                      <div
                        className="w-10 h-10 rounded-[12px] bg-[#121A23] border border-white/[0.1] flex items-center justify-center group-hover:border-cyan-400 transition-colors"
                        style={{ color: pillar.accent }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-white font-sans">{pillar.title}</h3>
                    <div className="text-xs text-slate-400 font-mono mt-0.5">{pillar.subtitle}</div>

                    {/* Formula Chassis Box */}
                    <div className="mt-4 p-3.5 rounded-[10px] bg-[#070B10] border border-cyan-500/25 text-xs font-mono text-cyan-300 overflow-x-auto shadow-inner">
                      <div className="text-[9px] text-slate-500 uppercase tracking-widest mb-1">GOVERNING EQUATION</div>
                      <code className="font-bold">{pillar.formula}</code>
                    </div>

                    <p className="text-xs text-slate-300 mt-4 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>

                  {/* 4 Quantitative Specs Grid */}
                  <div className="mt-6 pt-4 border-t border-white/[0.08] grid grid-cols-2 gap-2.5">
                    {pillar.details.map((d) => (
                      <div key={d.label} className="p-2.5 rounded-[8px] bg-[#070B10] border border-white/[0.06]">
                        <div className="text-[9px] text-slate-400 font-mono uppercase">{d.label}</div>
                        <div className="text-xs font-bold text-slate-200 font-mono mt-0.5 truncate">{d.val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Technical Benchmark Metrics Strip */}
          <div className="mt-12 p-6 sm:p-8 rounded-[20px] bg-[#070B10] border border-cyan-500/30 shadow-2xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/[0.08] gap-4">
              <div>
                <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider">
                  SYSTEM PERFORMANCE BENCHMARKS
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                  Defense-Grade Operational Precision Standards
                </h3>
              </div>
              <button
                onClick={onOpenCommandCenter}
                className="shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono text-xs font-bold transition shadow-lg"
              >
                <span>VALIDATE IN CONSOLE</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {BENCHMARK_METRICS.map((bench) => (
                <div key={bench.metric} className="p-3.5 rounded-[12px] bg-[#0D131C] border border-white/[0.08]">
                  <div className="text-lg sm:text-xl font-black font-mono text-cyan-400">{bench.val}</div>
                  <div className="text-[11px] font-bold text-white font-mono mt-1">{bench.metric}</div>
                  <div className="text-[9px] text-slate-400 font-mono mt-0.5 leading-tight">{bench.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. FIVE-STEP FORENSIC INVESTIGATION PIPELINE
         ───────────────────────────────────────────────────────────── */}
      <section id="pipeline" className="py-20 bg-[#070B10] border-t border-white/[0.08] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
              INVESTIGATION WORKFLOW
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-2 font-sans">
              Five-Step Autonomous Evidence Pipeline
            </h2>
            <p className="text-slate-400 text-sm mt-3">
              An end-to-end analytical workflow designed to meet international maritime prosecution standards under UNCLOS and MARPOL.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {PIPELINE_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.step}
                  className="as-card-glass p-5 rounded-[16px] flex flex-col justify-between transition-all duration-300 relative group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-2xl font-black font-mono text-white/30 group-hover:text-cyan-400/80 transition-colors">
                        {step.step}
                      </span>
                      <div className="w-8 h-8 rounded-[8px] bg-[#121A23] border border-white/[0.1] flex items-center justify-center text-cyan-400 group-hover:border-cyan-400 transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-white tracking-tight">{step.title}</h3>
                    <div className="text-[11px] text-cyan-400/90 font-mono mt-0.5">{step.subtitle}</div>
                    <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">{step.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/[0.06]">
                    <span className="inline-block text-[10px] font-mono text-slate-300 bg-white/[0.04] px-2 py-0.5 rounded border border-white/[0.06]">
                      {step.badge}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          6. INTERACTIVE MISSION CASE STUDIES SELECTOR
         ───────────────────────────────────────────────────────────── */}
      <section id="scenarios" className="py-20 bg-[#0B1118] border-t border-white/[0.08] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
                VERIFIED OPERATIONAL SCENARIOS
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-2 font-sans">
                Real-World Maritime Incident Cases
              </h2>
            </div>
            <button
              onClick={onOpenCommandCenter}
              className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 transition"
            >
              <span>OPEN ALL CASES IN COMMAND CENTER</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Scenario List */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {SCENARIOS.map((sc) => (
                <div
                  key={sc.id}
                  onClick={() => setActiveScenario(sc)}
                  className={`p-4 rounded-[14px] cursor-pointer transition-all border ${
                    activeScenario.id === sc.id
                      ? 'bg-[#121A23] border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
                      : 'bg-[#0D131C] border-white/[0.08] hover:border-white/[0.2]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-cyan-400 font-bold">{sc.id}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20 font-bold">
                      {sc.score} ATTRIBUTION
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white mt-1">{sc.name}</h3>
                  <div className="text-xs text-slate-400 mt-0.5">{sc.region}</div>
                  <div className="flex items-center gap-3 mt-3 text-[11px] font-mono text-slate-300">
                    <span>Slick: {sc.area}</span>
                    <span>•</span>
                    <span>Suspect: {sc.suspect}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Active Scenario Detailed Showcase Card */}
            <div className="lg:col-span-7 as-card-glass p-6 rounded-[20px] border border-cyan-500/30 flex flex-col justify-between relative overflow-hidden">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-mono font-bold text-white">
                      FORENSIC CASE STUDY: {activeScenario.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{activeScenario.sensor}</span>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-[10px] bg-[#070B10] border border-white/[0.06]">
                    <div className="text-[10px] text-slate-400 font-mono">SLICK SURFACE AREA</div>
                    <div className="text-base font-bold text-cyan-400 font-mono mt-0.5">{activeScenario.area}</div>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[#070B10] border border-white/[0.06]">
                    <div className="text-[10px] text-slate-400 font-mono">ESTIMATED VOLUME</div>
                    <div className="text-base font-bold text-amber-400 font-mono mt-0.5">{activeScenario.volume}</div>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[#070B10] border border-white/[0.06]">
                    <div className="text-[10px] text-slate-400 font-mono">PRIMARY CULPRIT</div>
                    <div className="text-base font-bold text-rose-400 font-mono mt-0.5 truncate">{activeScenario.suspect}</div>
                  </div>
                </div>

                <div className="mt-4 p-3.5 rounded-[12px] bg-rose-500/10 border border-rose-500/30">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300 font-mono">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>CORROBORATED ANOMALY &amp; MARPOL VIOLATION</span>
                  </div>
                  <p className="text-xs text-slate-200 mt-1">{activeScenario.anomaly}</p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-slate-400 font-mono">
                  Ready for live trajectory replay &amp; UNCLOS dossier export.
                </div>
                <button
                  onClick={onOpenCommandCenter}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-[10px] bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono text-xs font-bold uppercase transition"
                >
                  <span>INVESTIGATE IN COMMAND CENTER</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          7. CORE CAPABILITIES MATRIX
         ───────────────────────────────────────────────────────────── */}
      <section id="capabilities" className="py-20 bg-[#070B10] border-t border-white/[0.08] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
              DEFENCE &amp; CIVIL MARITIME CAPABILITIES
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-2 font-sans">
              Built for Maritime Domain Awareness
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="as-card-glass p-6 rounded-[18px] transition-all hover:translate-y-[-2px]"
                >
                  <div
                    className="w-10 h-10 rounded-[12px] bg-[#121A23] border border-white/[0.1] flex items-center justify-center mb-4"
                    style={{ color: cap.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">{cap.title}</h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          8. BOTTOM CALL-TO-ACTION BANNER
         ───────────────────────────────────────────────────────────── */}
      <section className="py-20 bg-gradient-to-b from-[#0B1118] to-[#070B10] border-t border-white/[0.08] relative overflow-hidden">
        <div className="absolute inset-0 as-radar-glow pointer-events-none" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="w-12 h-12 mx-auto rounded-[14px] bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 shadow-[0_0_20px_rgba(6,182,212,0.3)]">
            <RadarIcon className="w-6 h-6 animate-spin" style={{ animationDuration: '8s' }} />
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white font-sans">
            Ready to Deploy Satellite Maritime Forensics?
          </h2>
          <p className="text-slate-300 text-sm max-w-xl mx-auto mt-3">
            Access the full GIS tactical interface, test live SAR neural segmentation, run backward Lagrangian simulations, and generate court-ready UNCLOS dossiers.
          </p>
          <div className="mt-8 flex justify-center">
            <button
              onClick={onOpenCommandCenter}
              className="flex items-center gap-2.5 px-8 py-4 rounded-[14px] bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono text-sm font-bold tracking-wider uppercase as-btn-glow transition-all active:scale-95 shadow-2xl"
            >
              <Radio className="w-4 h-4 text-slate-950" />
              <span>LAUNCH COMMAND CENTER CONSOLE</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </button>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          9. FULLSCREEN HD INSPECT MODAL (FOR ALL SATELLITE & UI IMAGES)
         ───────────────────────────────────────────────────────────── */}
      {zoomImage && (
        <div 
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 select-none animate-fadeIn"
          onClick={() => setZoomImage(null)}
        >
          <div 
            className="relative max-w-6xl w-full bg-[#0B1118] border border-cyan-500/50 rounded-[16px] overflow-hidden shadow-[0_0_80px_rgba(6,182,212,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3 bg-[#070B10] border-b border-white/[0.1] text-xs font-mono">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-white uppercase tracking-wider">HIGH-DEFINITION SPACEBORNE EVIDENCE INSPECTOR</span>
              </div>
              <button
                onClick={() => setZoomImage(null)}
                className="w-8 h-8 rounded-full bg-[#121A23] border border-white/[0.1] hover:border-rose-500 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Image Body */}
            <div className="p-4 bg-[#05080C] flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={zoomImage}
                alt="Tactical Evidence Zoom"
                className="w-auto h-auto max-h-[70vh] object-contain rounded-[8px] border border-white/[0.08]"
              />
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-5 py-3 bg-[#070B10] border-t border-white/[0.1] text-xs font-mono text-slate-400">
              <span>RESOLUTION: 2048px+ ULTRA-HD NATIVE · SPACEBORNE PASS</span>
              <button
                onClick={onOpenCommandCenter}
                className="px-4 py-1.5 rounded-[8px] bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition"
              >
                OPEN IN COMMAND CENTER →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          10. FOOTER
         ───────────────────────────────────────────────────────────── */}
      <footer className="py-8 bg-[#04070A] border-t border-white/[0.06] text-xs font-mono text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-cyan-500" />
            <span>AEROMARINE SPILLGUARD™ · NATIONAL TECHNICAL RESEARCH ORGANISATION (NTRO)</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="text-amber-400/80">RESTRICTED // PS-26143</span>
            <span>•</span>
            <span>UNCLOS / MARPOL ANNEX I COMPLIANT</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
