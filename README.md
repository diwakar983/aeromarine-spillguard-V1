<div align="center">

# 🛰️ AEROMARINE SPILLGUARD
### **Spaceborne SAR Satellite Oil Spill Detection & Spatio-Temporal AIS Vessel Attribution System**
**Problem Statement PS-26143 · National Maritime Domain Awareness (MDA) & Defence Directorate**

[![Classification: RESTRICTED // PS-26143](https://img.shields.io/badge/CLASSIFICATION-RESTRICTED%20%2F%2F%20PS--26143-red?style=for-the-badge&logo=shield)](https://github.com)
[![System Version: v3.0 Defence](https://img.shields.io/badge/SYSTEM%20VERSION-v3.0%20DEFENCE-cyan?style=for-the-badge&logo=satellite)](https://github.com)
[![Frontend: React + Vite + Tailwind](https://img.shields.io/badge/FRONTEND-REACT%2018%20%2B%20VITE-blue?style=for-the-badge&logo=react)](https://github.com)
[![Backend: FastAPI + Python](https://img.shields.io/badge/BACKEND-FASTAPI%20%2B%20PYTHON%203.11-emerald?style=for-the-badge&logo=fastapi)](https://github.com)
[![Compliance: UNCLOS & MARPOL](https://img.shields.io/badge/COMPLIANCE-UNCLOS%20211%20%2F%20MARPOL%20ANNEX%20I-amber?style=for-the-badge&logo=scale)](https://github.com)

<p align="center">
  <em>An autonomous multi-source intelligence platform combining Sentinel-1 C-Band Synthetic Aperture Radar (SAR), multi-spectral Earth Observation (EO), 4th-Order Runge-Kutta Lagrangian hydrodynamic advection, and spatio-temporal AIS vessel correlation to detect clandestine marine oil spills, reconstruct release origins, and legally attribute offending vessels for coastal state prosecution.</em>
</p>

[System Overview](#-executive-overview) •
[5-Step Intelligence Pipeline](#-5-step-intelligence-investigation-pipeline) •
[Scientific Physics Formulations](#-scientific-physics--mathematical-formulations) •
[Key System Modules](#-key-system-modules) •
[Installation & Quickstart](#-installation--quickstart-guide) •
[API Reference](#-api-endpoints--architecture) •
[Legal & Compliance](#-statutory--admissibility-framework)

---

</div>

## 📌 Executive Overview

Every year, thousands of metric tonnes of persistent hydrocarbons and oily bilge waste are clandestinely discharged across Exclusive Economic Zones (EEZ) and vital maritime choke points under cover of darkness or intentional Automatic Identification System (AIS) transponder deactivation.

Traditional coastal surveillance relies on optical satellites (which fail during overcast weather and night transit) or manual patrol sorties with delayed response cycles.

**AEROMARINE SPILLGUARD** solves this operational challenge through an integrated, end-to-end maritime defense pipeline:
1. **Day & Night All-Weather Detection:** Ingestion of C-Band Synthetic Aperture Radar (Sentinel-1A/B GRD) measuring Bragg capillary wave damping ($\lambda_B$) on the ocean surface.
2. **Speckle Reduction & Neural Segmentation:** Enhanced-Lee / Frost / Gamma-Map spatial filters paired with deep ResNet-34 U-Net convolutional neural segmentation.
3. **Hydrodynamic Lagrangian Backward Trajectory (Hindcasting):** 4th-Order Runge-Kutta (RK4) advection models incorporating ECMWF wind leeway (3% vector) and HYCOM/Copernicus surface currents to backtrack the spill centroid to its exact release origin locus ($T_0 - \Delta t$).
4. **Spatio-Temporal AIS Attribution Scoring:** Multi-parametric correlation matrix ranking commercial ships by Closest Point of Approach (CPA), speed throttling anomalies, and deliberate dark transponder gaps.
5. **Court-Ready Legal Dossier Generation:** Multi-tier evidentiary corroboration compliant with **UNCLOS Article 211 / 220(3)** and **MARPOL 73/78 Annex I**, sealed with a tamper-proof SHA-256 cryptographic audit hash.

---

## ⚡ 5-Step Intelligence Investigation Pipeline

The platform standardizes maritime oil pollution forensics into an operational 5-step investigative workflow accessible via both the **Tactical Command Center Console** and the **Operator Playbook**:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                    AEROMARINE SPILLGUARD 5-STEP FORENSIC INVESTIGATION                      │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│  STEP 00: CASE OVERVIEW & MULTI-SOURCE TELEMETRY INGESTION                                  │
│   • Displays surface slick polygon (km² / Ha), sensor swath metadata, estimated release     │
│     time window (T - Δh), and primary suspect attribution percentage.                       │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│  STEP 01: SAR SATELLITE DETECTION & BRAGG WAVE DAMPING QUANTIFICATION                       │
│   • Calibrates normalized radar cross-section (σ° in dB).                                   │
│   • Quantifies -8 dB to -14 dB capillary wave attenuation and Bonn-4 thickness.            │
│   • Eliminates calm-water look-alikes via wind speed threshold test (sustained >4 kts).     │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│  STEP 02: 4TH-ORDER RUNGE-KUTTA (RK4) LAGRANGIAN HINDCAST ORIGIN                            │
│   • Reconstructs backward advection trajectory under leeway windage (3%) & ocean currents.  │
│   • Computes spatial release locus (Latitude, Longitude) with ±1σ uncertainty ellipse.     │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│  STEP 03: AIS SPATIO-TEMPORAL VESSEL ATTRIBUTION & BEACON GAP DETECTION                     │
│   • Correlates historical vessel voyages intersecting the release locus.                    │
│   • Detects speed throttling anomalies (e.g. slowing from 18 kn to 6.4 kn for discharge).  │
│   • Flags deliberate transponder deactivations (e.g. 42-minute dark gap coincident with T₀).│
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│  STEP 04: MULTI-TIER EVIDENTIARY CORROBORATION (TIER 1 - 4)                                 │
│   • Tier 1: SAR Radar Slicing · Tier 2: Metocean Origin Convergence                         │
│   • Tier 3: AIS Voyage Coincidence · Tier 4: Oil Record Book (ORB) Volumetric Match.       │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│  STEP 05: UNCLOS & MARPOL PROSECUTION DOSSIER GENERATION                                    │
│   • Compiles comprehensive judicial evidence bundle with SHA-256 cryptographic seal.        │
│   • Exports instant Multi-Page PDF, GeoJSON GIS polygons, CSV tables, and JSON telemetry.   │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🔬 Scientific Physics & Mathematical Formulations

### 1. Bragg Capillary Wave Attenuation (SAR Radar Physics)
Synthetic Aperture Radar detects surface slicks through the suppression of centimeter-scale ocean capillary and short gravity waves that produce Bragg backscattering:

$$\lambda_B = rac{\lambda_r}{2 \sin 	heta_i}$$

* $\lambda_r$: Microwave radar wavelength ($pprox 5.546	ext{ cm}$ for Sentinel-1 C-Band).
* $	heta_i$: Incident angle of satellite radar pulse ($20^\circ \le 	heta_i \le 46^\circ$).
* **Physical Phenomenon:** Thin mono-molecular hydrocarbon films damp high-frequency resonant ripple waves ($\lambda_B pprox 3.7	ext{ cm}$ to $7.8	ext{ cm}$), causing a dramatic reduction in backscatter reflection ($\Delta \sigma^0 \le -6.5	ext{ dB}$ to $-14.2	ext{ dB}$), yielding the characteristic dark radar footprint.

---

### 2. 4th-Order Runge-Kutta (RK4) Hydrodynamic Lagrangian Particle Tracking
The backward trajectory from observed satellite slick centroid $(x_0, y_0, t_{	ext{sat}})$ to discharge origin $(x_{	ext{origin}}, y_{	ext{origin}}, t_0)$ is solved via continuous integration:

$$rac{dec{x}}{dt} = ec{u}_{	ext{current}}(ec{x}, t) + lpha_{	ext{leeway}} \mathbf{R}(	heta) ec{u}_{	ext{wind}}(ec{x}, t) + ec{u}_{	ext{Stokes}}(ec{x}, t)$$

$$ec{k}_1 = f(t_n, ec{x}_n)$$

$$ec{k}_2 = f\left(t_n - rac{\Delta t}{2}, ec{x}_n - rac{\Delta t}{2} ec{k}_1ight)$$

$$ec{k}_3 = f\left(t_n - rac{\Delta t}{2}, ec{x}_n - rac{\Delta t}{2} ec{k}_2ight)$$

$$ec{k}_4 = f\left(t_n - \Delta t, ec{x}_n - \Delta t ec{k}_3ight)$$

$$ec{x}_{n-1} = ec{x}_n - rac{\Delta t}{6} \left(ec{k}_1 + 2ec{k}_2 + 2ec{k}_3 + ec{k}_4ight)$$

* $ec{u}_{	ext{current}}$: HYCOM / CMEMS 3D ocean current velocity vector.
* $lpha_{	ext{leeway}}$: Wind leeway drag coefficient ($0.030 \le lpha \le 0.035$).
* $\mathbf{R}(	heta)$: Coriolis deflection rotation matrix ($	heta pprox 15^\circ$ to $28^\circ$ right of wind vector in Northern Hemisphere).
* $ec{u}_{	ext{Stokes}}$: Wave-induced Stokes drift velocity.

---

### 3. Spatio-Temporal AIS Culprit Attribution Scoring Matrix
Candidate vessels within the spatio-temporal search cone are ranked using a multi-parametric attribution formula:

$$S_{	ext{attr}} = w_1 S_{	ext{CPA}} + w_2 S_{	ext{drift}} + w_3 S_{	ext{dark}} + w_4 S_{	ext{throttle}} + w_5 S_{	ext{spill\_risk}}$$

Where:
* $S_{	ext{CPA}} = \exp\left(-rac{d_{	ext{CPA}}^2}{2 \sigma_{	ext{spatial}}^2}ight)$: Closest Point of Approach proximity score.
* $S_{	ext{drift}} = \exp\left(-rac{\Delta t_{	ext{intercept}}^2}{2 \sigma_{	ext{temporal}}^2}ight)$: Temporal coincidence with RK4 backward particle trajectory.
* $S_{	ext{dark}} = \min\left(1.0, rac{\Delta t_{	ext{gap}}}{30	ext{ min}}ight)$: Penalty score for deliberate AIS beacon deactivation.
* $S_{	ext{throttle}} = rac{|V_{	ext{cruising}} - V_{	ext{transit}}|}{V_{	ext{cruising}}}$: Score for anomalous speed deceleration during discharge.
* $S_{	ext{spill\_risk}}$: Vessel type risk index (Crude Tanker: $1.0$, Chemical Carrier: $0.9$, Container Ship: $0.6$).

---

### 4. Bonn Agreement Volumetric Estimation Formula
Total spilled oil volume is quantified from spatial raster segmentations using standard optical/radar code thicknesses:

$$V_{	ext{total}} = \sum_{i=1}^{N_{	ext{regions}}} A_i \cdot ar{T}_i$$

| Bonn Code | Appearance Category | Thickness Range ($\mu	ext{m}$) | Nominal ($	ext{m}^3/	ext{km}^2$) |
| :--- | :--- | :--- | :--- |
| **Bonn 1** | Sheen (Silvery/Grey) | $0.04 - 0.30$ | $0.1$ |
| **Bonn 2** | Rainbow Iridescent | $0.30 - 5.00$ | $1.0$ |
| **Bonn 3** | Metallic Sheen | $5.00 - 50.0$ | $25.0$ |
| **Bonn 4** | Discontinuous True Color | $50.0 - 200.0$ | $100.0$ |
| **Bonn 5** | Continuous Heavy Emulsion | $> 200.0$ | $300.0$ |

---

## 🖥️ Key System Modules

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                SYSTEM MODULE OVERVIEW                                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. TACTICAL COMMAND CENTER CONSOLE (#command-center)                                   │
│  • 3D Leaflet GIS viewport with zero-watermark, keyless official Esri/OSM basemaps:    │
│    - Dark Nautical (Esri Dark Gray Canvas)                                             │
│    - Tactical Topographic Navigation (Esri Topo World Map)                             │
│    - Satellite Imagery (Esri World Imagery)                                            │
│    - Ocean Bathymetry (Esri GEBCO/NOAA)                                                │
│    - OpenStreetMap Topo                                                                │
│  • Interactive 60 FPS Ship Gliding: Drag/play timeline scrubber from -24h to +24h.     │
│  • GIS Layer Stack: Toggle SAR swaths, slicks, hindcast origin, MPAs, EEZ borders.     │
│  • Interactive 5-Step Pipeline Drawer: Expandable investigation cockpit.               │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 2. SAR & EO ANALYSIS STUDIO (/sar-studio)                                              │
│  • Direct satellite image upload (.tif, .tiff, .png, .jpg, .jpeg, .webp up to 50MB).   │
│  • Layer Switcher: Raw SAR Backscatter (VV), Filtered (Lee/Frost/Gamma), AI Mask, EO.  │
│  • Deep Convolutional U-Net boundary segmentation.                                     │
│  • Real-time geometric properties: Surface Area (km² & Ha), Bonn Volume (bbl & m³),   │
│    Bragg damping cross-section (-8 to -14 dB), and Wind Speed Look-Alike Test.        │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 3. AIS ATTRIBUTION & MOTION ANALYTICS (/ais-analytics)                                 │
│  • Culprit ranking table with attribution percentage, CPA distance, and voyage status. │
│  • Transponder gap audit (flags deliberate AIS dark gaps).                             │
│  • Speed throttling detection (identifies sudden deceleration during illegal dumps).   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 4. METOCEAN DRIFT & FORECAST SIMULATOR (/metocean-drift)                               │
│  • Real-time wind vectors, ocean current velocities, wave height/period, and SST.      │
│  • Dynamic forward dispersion plume (+24h forecast) and backward origin locus.         │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 5. SPACEBORNE TACTICAL LANDING PAGE (/)                                                │
│  • Cinematic satellite orbital pass hero video (/landing/hero-video.mp4) with HUD.     │
│  • Live Tactical Reconnaissance HUD Cockpit with 4 HD engines and Zoom Lightbox.       │
│  • Earth Observation (EO) multi-spectral gallery.                                      │
│  • Interactive Scientific Physics & Formulations section.                              │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📂 Project Directory Structure

```
aeromarine-spillguard/
├── backend/
│   ├── main.py                      # FastAPI application entrypoint & routing
│   ├── sar_service.py               # SAR ingestion, speckle reduction & U-Net inference
│   ├── drift_service.py             # 4th-Order RK4 Lagrangian advection engine
│   ├── ais_service.py               # Spatio-temporal AIS correlation & anomaly detection
│   └── dossier_service.py           # Multi-format legal evidence compiler (PDF, GeoJSON, CSV)
├── frontend/
│   ├── public/
│   │   └── landing/                 # HD satellite passes, emblems, and hero-video.mp4
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx           # Command center navigation header
│   │   │   ├── MapView.tsx          # 3D Leaflet GIS viewport with clean keyless basemaps
│   │   │   ├── TimeSliderControl.tsx# 60 FPS temporal voyage scrubber (-24h to +24h)
│   │   │   ├── SarAnalysisStudio.tsx# SAR & EO upload, speckle filtering, neural AI mask
│   │   │   ├── AisAttributionTable.tsx # Culprit ranking, dark gaps, and anomaly badges
│   │   │   ├── DriftHindcastPanel.tsx  # Metocean conditions and RK4 drift simulator
│   │   │   ├── GuideModal.tsx       # Operator Playbook & 5-Step Pipeline Manual
│   │   │   ├── ForensicDossierModal.tsx# SHA-256 sealed prosecution dossier viewer
│   │   │   ├── EvidenceReportPreviewModal.tsx # Pre-flight evidence inspection
│   │   │   └── UploadCustomDataModal.tsx # Custom SAR / AIS scene importer
│   │   ├── landing/
│   │   │   ├── LandingPage.tsx      # Cinematic Landing Page with Video Hero & HUD
│   │   │   └── landing.css          # Tactical glow, telemetry HUD, and vignette styles
│   │   ├── data/
│   │   │   └── mockIncidents.ts     # Curated maritime incident case studies
│   │   ├── services/
│   │   │   ├── aisCorrelation.ts    # Client-side attribution scoring algorithm
│   │   │   ├── driftModel.ts        # Client-side RK4 Lagrangian particle integration
│   │   │   ├── authService.ts       # Role-Based Access Control (Analyst, Supervisor, etc.)
│   │   │   └── timeService.ts       # Dual IST/UTC Zulu synchronized tactical clock
│   │   ├── types.ts                 # TypeScript data contracts & telemetry interfaces
│   │   ├── App.tsx                  # Main application router and state coordinator
│   │   └── index.css                # Tailwind CSS v4 & tactical design system
│   ├── package.json                 # Frontend dependencies & build scripts
│   ├── vite.config.ts               # Vite configuration & dev server settings
│   └── tsconfig.json                # TypeScript compiler configuration
├── public/
│   └── landing/                     # Mirrored static assets for production builds
├── dist/                            # Production build bundle
└── README.md                        # Defense MDA documentation (this file)
```

---

## 🚀 Installation & Quickstart Guide

### Prerequisites
* **Node.js:** `v18.0.0` or higher
* **Python:** `3.10` or higher
* **Package Managers:** `npm` and `pip`

---

### Step 1: Clone and Set Up Workspace
```bash
# Clone the repository
git clone https://github.com/your-org/aeromarine-spillguard.git
cd aeromarine-spillguard
```

---

### Step 2: Install Frontend Dependencies
```bash
# Install NPM packages
npm install
```

---

### Step 3: Install Backend Dependencies
```bash
# Install Python packages
python -m pip install fastapi uvicorn pillow numpy opencv-python imageio imageio-ffmpeg
```

---

### Step 4: Run the Development Servers

You can launch both the **FastAPI Backend** and the **Vite Frontend**:

#### Option A: Run Backend Server
```bash
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
*Backend API online at `http://127.0.0.1:8000`*

#### Option B: Run Frontend Dev Server
```bash
node node_modules/vite/bin/vite.js --port 3000 --host 127.0.0.1
```
*Frontend Web App online at `http://127.0.0.1:3000`*

---

### Step 5: Build for Production
```bash
# Build optimized production bundle
npm run build

# Synchronize static assets
Copy-Item -Path "public/*" -Destination "dist/" -Recurse -Force
```

---

## 🌐 API Endpoints & Architecture

The FastAPI backend exposes standard REST endpoints for spatial intelligence:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Subsystem health telemetry (PostGIS, SAR Ingestion, AIS Stream, RK4 Engine). |
| `POST` | `/api/v1/sar/neural-segment` | Uploads a custom SAR raster (`.tif`/`.png`) and returns binary mask & geometric area ($A$) / volume ($V$). |
| `POST` | `/api/v1/metocean/hindcast` | Computes RK4 backward trajectory points from spill centroid, wind vector, and ocean current. |
| `POST` | `/api/v1/ais/correlate` | Ranks candidate vessels passing through the spatial release cone and flags dark gaps. |
| `POST` | `/api/v1/dossier/generate` | Generates a cryptographically signed prosecution bundle (PDF, GeoJSON, CSV, JSON). |

---

## ⚖️ Statutory & Admissibility Framework

All forensic outputs generated by AeroMarine SpillGuard are formatted to satisfy international maritime law and digital evidence chain-of-custody standards:

1. **UNCLOS Article 211 & Article 220(3):**
   * Recognizes coastal state jurisdiction to enforce anti-pollution laws within its Exclusive Economic Zone (EEZ).
   * Authorizes coastal authorities to require the vessel to provide information regarding its identity, port of registry, and last/next port of call where there are clear grounds to believe an illegal discharge occurred.
2. **MARPOL 73/78 Annex I (Regulation 15):**
   * Sets the statutory prohibition against oily bilge discharge exceeding $15	ext{ ppm}$ oil-in-water content.
   * Mandates continuous retention of Oil Record Book (ORB) entries.
3. **ISO/IEC 27037 Digital Evidence Admissibility:**
   * Raw SAR sensor coordinates, radar backscatter histogram transects, and AIS transponder pings are sealed with **SHA-256 cryptographic hashes** to ensure non-repudiation in maritime admiralty tribunals.

---

## 👥 Operational User Roles (RBAC)

The Command Center features Role-Based Access Control (RBAC) to support varying levels of operational clearance:

* **Operator / Analyst:** Real-time SAR inspection, layer toggling, time slider exploration, and suspect tracking.
* **Supervisor:** Case approval, evidence validation, anomaly verification, and dossier sign-off.
* **Coast Guard Commander:** Live asset dispatch, interception course vectoring, and boarding authorization.
* **Administrator:** System configuration, telemetry integration, and cryptographic key management.

---

<div align="center">

**AeroMarine SpillGuard © 2026 · Defence & Maritime Domain Awareness Directorate**  
*National Technical Research & Coastal Defense Systems*

</div>
