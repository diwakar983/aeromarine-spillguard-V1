/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { MapView } from './components/MapView';
import { TimeSliderControl } from './components/TimeSliderControl';
import { SarAnalysisStudio } from './components/SarAnalysisStudio';
import { AisAttributionTable } from './components/AisAttributionTable';
import { DriftHindcastPanel } from './components/DriftHindcastPanel';
import { LiveAisPanel } from './components/LiveAisPanel';
import { ForensicDossierModal } from './components/ForensicDossierModal';
import { UploadCustomDataModal } from './components/UploadCustomDataModal';
import { EvidenceReportPreviewModal } from './components/EvidenceReportPreviewModal';
import { GuideModal } from './components/GuideModal';
import { LoadingScreen } from './components/LoadingScreen';
import LandingPage from './landing/LandingPage';
import { mockIncidents } from './data/mockIncidents';
import { IncidentCaseStudy, AisVessel, MetoceanConditions, LiveAisVessel, DriftTrajectoryStep } from './types';
import { computeHindcastTrajectory, computeForecastTrajectory } from './services/driftModel';
import { evaluateVesselAttributions } from './services/aisCorrelation';
import { fetchLiveAisFeed } from './services/liveAisService';

export default function App() {
  const [showInitialLoading, setShowInitialLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'landing' | 'command-center'>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash === '#command-center') return 'command-center';
    }
    return 'landing';
  });

  const [incidents, setIncidents] = useState<IncidentCaseStudy[]>(mockIncidents);
  const [activeIncident, setActiveIncident] = useState<IncidentCaseStudy>(mockIncidents[0]);
  const [activeTab, setActiveTab] = useState<'gis-map' | 'sar-studio' | 'ais-analytics' | 'metocean-drift' | 'live-ais'>('gis-map');
  const [currentHoursOffset, setCurrentHoursOffset] = useState<number>(0);
  const [selectedVessel, setSelectedVessel] = useState<AisVessel | null>(null);
  const [selectedHindcastStep, setSelectedHindcastStep] = useState<DriftTrajectoryStep | null>(null);
  const [liveVessels, setLiveVessels] = useState<LiveAisVessel[]>([]);
  const [selectedLiveVessel, setSelectedLiveVessel] = useState<LiveAisVessel | null>(null);

  const [isForensicModalOpen, setIsForensicModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isEvidencePreviewOpen, setIsEvidencePreviewOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isPipelineOpen, setIsPipelineOpen] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Hash listener for seamless routing
  React.useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#command-center') {
        setViewMode('command-center');
      } else if (window.location.hash === '#landing' || window.location.hash === '#platform') {
        setViewMode('landing');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Synchronized step selection handler
  const handleSelectHindcastStep = (
    step: DriftTrajectoryStep,
    options?: { jumpToMap?: boolean }
  ) => {
    setSelectedHindcastStep(step);
    setCurrentHoursOffset(step.hoursOffset);
    if (options?.jumpToMap) {
      setActiveTab('gis-map');
    }
  };

  // Periodic background fetch of live AIS fleet
  React.useEffect(() => {
    let isMounted = true;
    const updateFleet = async () => {
      const feed = await fetchLiveAisFeed();
      if (isMounted && feed?.vessels) {
        setLiveVessels(feed.vessels);
      }
    };
    updateFleet();
    const interval = setInterval(updateFleet, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Handle changing metocean dynamically and re-calculating hindcast + forecast + AIS correlation
  const handleUpdateMetocean = (newMetocean: MetoceanConditions) => {
    try {
      const originCentroid = activeIncident.geometry?.centroid || activeIncident.location || { lat: 19.12, lon: 71.35 };
      const acquisitionTime = activeIncident.satellite?.acquisitionTime || activeIncident.timestamp || new Date().toISOString();
      const hoursAgo = activeIncident.hindcastOrigin?.hoursAgo || 5.5;

      const updatedHindcast = computeHindcastTrajectory(
        originCentroid,
        acquisitionTime,
        newMetocean,
        hoursAgo,
        30
      );

      const updatedForecast = computeForecastTrajectory(
        originCentroid,
        acquisitionTime,
        newMetocean,
        24,
        60
      );

      const lastStep = updatedHindcast && updatedHindcast.length > 0
        ? updatedHindcast[updatedHindcast.length - 1]
        : null;

      const newOrigin = {
        estimatedReleaseTime: lastStep?.timestamp || acquisitionTime,
        hoursAgo,
        position: lastStep?.position || originCentroid,
        confidenceRadiusKm: lastStep?.uncertaintyRadiusKm || 2.5,
      };

      const updatedVessels = evaluateVesselAttributions({
        hindcastOrigin: newOrigin,
        spillGeometry: activeIncident.geometry || {
          areaKm2: 16.2,
          lengthKm: 7.8,
          widthKm: 2.1,
          orientationDeg: 48,
          dampingRatioDb: 11.2,
          estimatedVolumeBarrels: 3400,
          estimatedVolumeM3: 540,
          centroid: originCentroid,
        },
        vessels: activeIncident.vessels || [],
      });

      const updatedIncident: IncidentCaseStudy = {
        ...activeIncident,
        metocean: newMetocean,
        hindcastTrajectory: updatedHindcast,
        forecastTrajectory: updatedForecast,
        hindcastOrigin: newOrigin,
        vessels: updatedVessels,
      };

      setActiveIncident(updatedIncident);
      setIncidents((prev) =>
        prev.map((inc) => (inc.id === updatedIncident.id ? updatedIncident : inc))
      );
    } catch (err) {
      console.warn('handleUpdateMetocean error:', err);
    }
  };

  const handleImportIncident = (newIncident: IncidentCaseStudy) => {
    setIncidents([newIncident, ...incidents]);
    setActiveIncident(newIncident);
    setActiveTab('gis-map');
    setCurrentHoursOffset(0);
  };

  if (viewMode === 'landing') {
    return (
      <>
        {showInitialLoading && (
          <LoadingScreen onFinish={() => setShowInitialLoading(false)} durationMs={2600} />
        )}
        <LandingPage
          onOpenCommandCenter={() => {
            setViewMode('command-center');
            window.location.hash = '#command-center';
          }}
        />
      </>
    );
  }

  return (
    <div className={`flex flex-col h-screen w-screen overflow-hidden bg-[#0B1118] text-slate-100 font-sans select-none ${isDemoMode ? 'demo-mode' : ''}`}>
      {showInitialLoading && (
        <LoadingScreen onFinish={() => setShowInitialLoading(false)} durationMs={2600} />
      )}
      {/* Top Navbar */}
      <Navbar
        incidents={incidents}
        activeIncident={activeIncident}
        onSelectIncident={(inc) => {
          setActiveIncident(inc);
          setCurrentHoursOffset(0);
          setSelectedVessel(null);
          setSelectedHindcastStep(null);
        }}
        onOpenForensicModal={() => setIsForensicModalOpen(true)}
        onOpenUploadModal={() => setIsUploadModalOpen(true)}
        onExport={() => setIsEvidencePreviewOpen(true)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        geminiActive={true}
        liveVesselCount={liveVessels.length}
        liveVessels={liveVessels}
        onSelectVesselFromAlert={(vesselName) => {
          const v = activeIncident.vessels.find((item) => item.name === vesselName);
          if (v) setSelectedVessel(v);
        }}
        isDemoMode={isDemoMode}
        onToggleDemoMode={() => setIsDemoMode((prev) => !prev)}
        onOpenGuideModal={() => setIsGuideOpen(true)}
        onOpenLanding={() => {
          setViewMode('landing');
          window.location.hash = '#platform';
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-y-auto bg-[#0B1118]">
        {/* Persistent GIS Map Viewport (preserved across tab switches to prevent Leaflet crash) */}
        <div className={`h-full w-full flex-col ${activeTab === 'gis-map' ? 'flex' : 'hidden'}`}>
          <div className="flex-1 relative min-h-[450px]">
            <MapView
              incident={activeIncident}
              currentHoursOffset={currentHoursOffset}
              selectedVessel={selectedVessel}
              onSelectVessel={setSelectedVessel}
              onOpenForensicModal={() => setIsForensicModalOpen(true)}
              liveVessels={liveVessels}
              onSelectLiveVessel={(lv) => {
                setSelectedLiveVessel(lv);
              }}
              selectedHindcastStep={selectedHindcastStep}
              onSelectHindcastStep={handleSelectHindcastStep}
              onChangeHoursOffset={setCurrentHoursOffset}
              isDemoMode={isDemoMode}
              isActive={activeTab === 'gis-map'}
              isPipelineOpen={isPipelineOpen}
              onTogglePipeline={setIsPipelineOpen}
            />
          </div>
          {/* Bottom Timeline Scrubber */}
          <TimeSliderControl
            incident={activeIncident}
            currentHoursOffset={currentHoursOffset}
            onChangeHoursOffset={(offset) => {
              setCurrentHoursOffset(offset);
            }}
          />
        </div>

        {activeTab === 'sar-studio' && (
          <div className="h-full overflow-y-auto">
            <SarAnalysisStudio
              incident={activeIncident}
              onUpdateIncident={(updated) => {
                setActiveIncident(updated);
                setIncidents((prev) => {
                  const exists = prev.some((inc) => inc.id === updated.id);
                  return exists
                    ? prev.map((inc) => (inc.id === updated.id ? updated : inc))
                    : [updated, ...prev];
                });
              }}
              onNavigateToMap={() => setActiveTab('gis-map')}
            />
          </div>
        )}

        {activeTab === 'ais-analytics' && (
          <div className="h-full overflow-y-auto">
            <AisAttributionTable
              incident={activeIncident}
              selectedVessel={selectedVessel}
              onSelectVessel={setSelectedVessel}
              onOpenForensicModal={() => setIsForensicModalOpen(true)}
              onSwitchToLiveAis={() => setActiveTab('live-ais')}
            />
          </div>
        )}

        {activeTab === 'metocean-drift' && (
          <div className="h-full overflow-y-auto">
            <DriftHindcastPanel
              incident={activeIncident}
              onUpdateMetocean={handleUpdateMetocean}
              selectedHindcastStep={selectedHindcastStep}
              onSelectHindcastStep={handleSelectHindcastStep}
            />
          </div>
        )}

        {activeTab === 'live-ais' && (
          <div className="h-full overflow-y-auto">
            <LiveAisPanel
              incident={activeIncident}
              onSelectVesselOnMap={(vessel) => {
                setSelectedLiveVessel(vessel);
                setActiveTab('gis-map');
              }}
              onOpenForensicModal={() => setIsForensicModalOpen(true)}
            />
          </div>
        )}
      </main>

      {/* Modals */}
      <ForensicDossierModal
        isOpen={isForensicModalOpen}
        onClose={() => setIsForensicModalOpen(false)}
        incident={activeIncident}
      />

      <EvidenceReportPreviewModal
        isOpen={isEvidencePreviewOpen}
        onClose={() => setIsEvidencePreviewOpen(false)}
        incident={activeIncident}
        selectedVesselOverride={selectedVessel}
      />

      <UploadCustomDataModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onImportIncident={handleImportIncident}
      />

      {/* Operator Guide & Workflow Playbook Modal */}
      <GuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onSelectTab={setActiveTab}
        onOpenPipeline={() => {
          setActiveTab('gis-map');
          setIsPipelineOpen(true);
        }}
      />
    </div>
  );
}
