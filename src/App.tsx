import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActiveOverlayView,
  CreateProjectInput,
  ProjectRecord,
  ProjectSatellite,
  ProjectUpdateEntry,
  RecordUpdateInput,
  SatelliteKind,
  UniversePreferences,
} from './types/universe';
import {
  DEFAULT_PREFERENCES,
  clearAllProjects,
  deleteProjectById,
  loadPreferences,
  loadUniverseProjects,
  restoreSampleUniverse,
  saveManyProjects,
  savePreferences,
  saveProject,
} from './db/universeDb';
import {
  computeConnections,
  createId,
  generatePlanetAppearance,
} from './utils/relations';
import { SolarSystemScene } from './components/three/SolarSystemScene';
import { TopBar } from './components/ui/TopBar';
import { ControlDock } from './components/ui/ControlDock';
import { StartupModal } from './components/ui/StartupModal';
import { NewProjectModal } from './components/ui/NewProjectModal';
import { UpdateProjectModal } from './components/ui/UpdateProjectModal';
import { PlanetInspector } from './components/ui/PlanetInspector';
import { TimelineView } from './components/ui/TimelineView';
import { ArchiveView } from './components/ui/ArchiveView';
import { GuideView } from './components/ui/GuideView';

export default function App() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [preferences, setPreferences] = useState<UniversePreferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ActiveOverlayView>('universe');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [homeTrigger, setHomeTrigger] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [showStartupModal, setShowStartupModal] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [updateModalProjectId, setUpdateModalProjectId] = useState<string | null | undefined>(
    undefined // undefined = closed, null = pick project first, string = direct project update
  );

  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Initial load from IndexedDB
  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const [loadedProjects, loadedPrefs] = await Promise.all([
          loadUniverseProjects(),
          loadPreferences(),
        ]);
        if (!active) return;
        setProjects(loadedProjects);
        setPreferences(loadedPrefs);
        if (loadedPrefs.showGreetingOnLaunch) {
          setShowStartupModal(true);
        }
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to open local IndexedDB storage.'
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }
    boot();
    return () => {
      active = false;
    };
  }, []);

  const connections = useMemo(() => computeConnections(projects), [projects]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const handleUpdatePreferences = useCallback(
    (patch: Partial<UniversePreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        savePreferences(next).catch(() => {});
        return next;
      });
    },
    []
  );

  const handleGoHome = useCallback(() => {
    setActiveView('universe');
    setSelectedProjectId(null);
    setHomeTrigger((n) => n + 1);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (showNewModal) {
          setShowNewModal(false);
        } else if (updateModalProjectId !== undefined) {
          setUpdateModalProjectId(undefined);
        } else if (showStartupModal) {
          setShowStartupModal(false);
        } else if (activeView !== 'universe') {
          setActiveView('universe');
        } else if (selectedProjectId) {
          handleGoHome();
        }
        return;
      }

      if (isTyping || showNewModal || showStartupModal || updateModalProjectId !== undefined) {
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        handleGoHome();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleUpdatePreferences({ isPaused: !preferences.isPaused });
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    handleGoHome,
    handleUpdatePreferences,
    preferences.isPaused,
    selectedProjectId,
    showNewModal,
    showStartupModal,
    updateModalProjectId,
  ]);

  const handleCreateProject = useCallback(
    async (input: CreateProjectInput) => {
      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);

      const initialSatellites: ProjectSatellite[] = [
        ...(input.initialFeatures || []).map((name) => ({
          id: createId('sat'),
          name,
          kind: 'feature' as SatelliteKind,
          completed: true,
          createdAt: input.startDate || today,
        })),
        ...(input.initialMilestones || []).map((name) => ({
          id: createId('sat'),
          name,
          kind: 'milestone' as SatelliteKind,
          completed: false,
          createdAt: input.startDate || today,
        })),
      ];

      const initialUpdate: ProjectUpdateEntry = {
        id: createId('upd'),
        date: input.startDate || today,
        title: 'Planet created in universe',
        newFeatures: input.initialFeatures || [],
        bugFixes: [],
        techChanges: input.technologies,
        milestones: input.initialMilestones || [],
        statusBefore: input.status,
        statusAfter: input.status,
        notes: input.description,
      };

      const planet = generatePlanetAppearance(
        input.name,
        input.category,
        projects,
        input.technologies.length
      );

      const newProject: ProjectRecord = {
        id: createId('proj'),
        name: input.name,
        description: input.description,
        category: input.category,
        technologies: input.technologies,
        folderLocation: input.folderLocation,
        startDate: input.startDate || today,
        status: input.status,
        satellites: initialSatellites,
        updates: [initialUpdate],
        relatedProjectIds: input.manualRelatedIds || [],
        planet,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await saveProject(newProject);
      setProjects((prev) =>
        [...prev, newProject].sort((a, b) => a.planet.orbitRadius - b.planet.orbitRadius)
      );
      setShowNewModal(false);
      setShowStartupModal(false);
      setActiveView('universe');
      setSelectedProjectId(newProject.id);
      notify(`Created planet "${newProject.name}"`);
    },
    [projects, notify]
  );

  const handleRecordUpdate = useCallback(
    async (input: RecordUpdateInput) => {
      const target = projects.find((p) => p.id === input.projectId);
      if (!target) return;

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);

      // Merge new tech changes cleanly
      const techLower = new Set(target.technologies.map((t) => t.toLowerCase()));
      const mergedTech = [...target.technologies];
      for (const t of input.techChanges) {
        if (!techLower.has(t.toLowerCase())) {
          mergedTech.push(t);
          techLower.add(t.toLowerCase());
        }
      }

      // Convert new features and milestones into orbiting satellites
      const newSatellites: ProjectSatellite[] = [
        ...input.newFeatures.map((name) => ({
          id: createId('sat'),
          name,
          kind: 'feature' as SatelliteKind,
          completed: true,
          createdAt: today,
        })),
        ...input.milestones.map((name) => ({
          id: createId('sat'),
          name,
          kind: 'milestone' as SatelliteKind,
          completed: true,
          createdAt: today,
        })),
      ];

      const entry: ProjectUpdateEntry = {
        id: createId('upd'),
        date: today,
        title: input.title,
        newFeatures: input.newFeatures,
        bugFixes: input.bugFixes,
        techChanges: input.techChanges,
        milestones: input.milestones,
        statusBefore: target.status,
        statusAfter: input.status,
        notes: input.notes,
      };

      const updated: ProjectRecord = {
        ...target,
        technologies: mergedTech,
        status: input.status,
        satellites: [...newSatellites, ...target.satellites],
        updates: [entry, ...target.updates],
        updatedAt: nowIso,
      };

      await saveProject(updated);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setUpdateModalProjectId(undefined);
      setShowStartupModal(false);
      setActiveView('universe');
      setSelectedProjectId(updated.id);
      notify(`Updated "${updated.name}" timeline`);
    },
    [projects, notify]
  );

  const handleAddSatellite = useCallback(
    async (
      projectId: string,
      satellite: { name: string; kind: SatelliteKind; description: string }
    ) => {
      const target = projects.find((p) => p.id === projectId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const newSat: ProjectSatellite = {
        id: createId('sat'),
        name: satellite.name,
        kind: satellite.kind,
        description: satellite.description || undefined,
        completed: satellite.kind !== 'milestone',
        createdAt: nowIso.slice(0, 10),
      };
      const updated: ProjectRecord = {
        ...target,
        satellites: [newSat, ...target.satellites],
        updatedAt: nowIso,
      };
      await saveProject(updated);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      notify(`Launched satellite "${newSat.name}"`);
    },
    [projects, notify]
  );

  const handleToggleSatellite = useCallback(
    async (projectId: string, satelliteId: string) => {
      const target = projects.find((p) => p.id === projectId);
      if (!target) return;
      const updated: ProjectRecord = {
        ...target,
        satellites: target.satellites.map((s) =>
          s.id === satelliteId ? { ...s, completed: !s.completed } : s
        ),
        updatedAt: new Date().toISOString(),
      };
      await saveProject(updated);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    },
    [projects]
  );

  const handleDeleteSatellite = useCallback(
    async (projectId: string, satelliteId: string) => {
      const target = projects.find((p) => p.id === projectId);
      if (!target) return;
      const updated: ProjectRecord = {
        ...target,
        satellites: target.satellites.filter((s) => s.id !== satelliteId),
        updatedAt: new Date().toISOString(),
      };
      await saveProject(updated);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    },
    [projects]
  );

  const handleToggleManualConnection = useCallback(
    async (sourceId: string, targetId: string) => {
      const a = projects.find((p) => p.id === sourceId);
      const b = projects.find((p) => p.id === targetId);
      if (!a || !b) return;

      const currentlyLinked =
        a.relatedProjectIds.includes(targetId) || b.relatedProjectIds.includes(sourceId);

      const updatedA: ProjectRecord = {
        ...a,
        relatedProjectIds: currentlyLinked
          ? a.relatedProjectIds.filter((id) => id !== targetId)
          : Array.from(new Set([...a.relatedProjectIds, targetId])),
      };
      const updatedB: ProjectRecord = {
        ...b,
        relatedProjectIds: currentlyLinked
          ? b.relatedProjectIds.filter((id) => id !== sourceId)
          : Array.from(new Set([...b.relatedProjectIds, sourceId])),
      };

      await saveManyProjects([updatedA, updatedB]);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === updatedA.id ? updatedA : p.id === updatedB.id ? updatedB : p
        )
      );
      notify(
        currentlyLinked
          ? `Unlinked ${a.name} and ${b.name}`
          : `Linked ${a.name} and ${b.name}`
      );
    },
    [projects, notify]
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      const target = projects.find((p) => p.id === projectId);
      await deleteProjectById(projectId);
      setProjects((prev) =>
        prev
          .filter((p) => p.id !== projectId)
          .map((p) => ({
            ...p,
            relatedProjectIds: p.relatedProjectIds.filter((id) => id !== projectId),
          }))
      );
      setSelectedProjectId(null);
      setHomeTrigger((n) => n + 1);
      if (target) notify(`Removed "${target.name}" from universe`);
    },
    [projects, notify]
  );

  const handleImportProjects = useCallback(
    async (incoming: ProjectRecord[], mode: 'merge' | 'replace') => {
      if (mode === 'replace') {
        await clearAllProjects();
        await saveManyProjects(incoming);
        setProjects(
          [...incoming].sort((a, b) => a.planet.orbitRadius - b.planet.orbitRadius)
        );
        setSelectedProjectId(null);
      } else {
        const mergedMap = new Map<string, ProjectRecord>();
        for (const p of projects) mergedMap.set(p.id, p);
        for (const p of incoming) mergedMap.set(p.id, p);
        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => a.planet.orbitRadius - b.planet.orbitRadius
        );
        await saveManyProjects(merged);
        setProjects(merged);
      }
      setHomeTrigger((n) => n + 1);
    },
    [projects]
  );

  const handleRestoreSamples = useCallback(async () => {
    const seeded = await restoreSampleUniverse();
    setProjects(seeded);
    setSelectedProjectId(null);
    setHomeTrigger((n) => n + 1);
  }, []);

  const handleClearAll = useCallback(async () => {
    await clearAllProjects();
    setProjects([]);
    setSelectedProjectId(null);
    setHomeTrigger((n) => n + 1);
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040711] text-[#e6edf7]">
      {/* Full-viewport 3D solar system canvas */}
      {isLoading ? (
        <div className="flex h-full w-full items-center justify-center bg-[#040711]">
          <div className="text-center">
            <p className="font-display text-sm font-semibold tracking-[0.28em] text-[#f5b942]">
              INDER
            </p>
            <p className="mt-2 text-xs text-[#9fb0c9]">Loading your digital universe...</p>
          </div>
        </div>
      ) : loadError ? (
        <div className="flex h-full w-full items-center justify-center bg-[#040711] p-6">
          <div className="max-w-md rounded-lg border border-rose-500/35 bg-[#081022] p-6 text-center">
            <h1 className="font-display text-lg font-semibold text-white">
              Local Storage Unavailable
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#9fb0c9]">{loadError}</p>
          </div>
        </div>
      ) : (
        <SolarSystemScene
          projects={projects}
          connections={connections}
          selectedProjectId={selectedProjectId}
          preferences={preferences}
          homeTrigger={homeTrigger}
          onSelectProject={(id) => {
            setSelectedProjectId(id);
            if (id) setActiveView('universe');
          }}
        />
      )}

      {/* Minimal 3-zone top navigation */}
      <TopBar
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          if (view !== 'universe') {
            setShowStartupModal(false);
          }
        }}
        onOpenNewProject={() => {
          setShowStartupModal(false);
          setShowNewModal(true);
        }}
      />

      {/* Secondary full views */}
      {activeView === 'timeline' && (
        <TimelineView
          projects={projects}
          onJumpToProject={(projectId) => {
            setActiveView('universe');
            setSelectedProjectId(projectId);
          }}
        />
      )}

      {activeView === 'archive' && (
        <ArchiveView
          projects={projects}
          connectionCount={connections.length}
          preferences={preferences}
          onUpdatePreferences={handleUpdatePreferences}
          onImportProjects={handleImportProjects}
          onRestoreSamples={handleRestoreSamples}
          onClearAll={handleClearAll}
        />
      )}

      {activeView === 'guide' && <GuideView />}

      {/* Floating planet inspector panel when a planet is selected */}
      {activeView === 'universe' && selectedProject && (
        <PlanetInspector
          project={selectedProject}
          allProjects={projects}
          connections={connections}
          onClose={handleGoHome}
          onSelectProject={(id) => setSelectedProjectId(id)}
          onOpenUpdateModal={(id) => setUpdateModalProjectId(id)}
          onAddSatellite={handleAddSatellite}
          onToggleSatellite={handleToggleSatellite}
          onDeleteSatellite={handleDeleteSatellite}
          onToggleManualConnection={handleToggleManualConnection}
          onDeleteProject={handleDeleteProject}
        />
      )}

      {/* Collapsible bottom control dock */}
      {activeView === 'universe' && !isLoading && !loadError && (
        <ControlDock
          projectCount={projects.length}
          connectionCount={connections.length}
          preferences={preferences}
          isCollapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
          onHome={handleGoHome}
          onOpenCheckIn={() => setShowStartupModal(true)}
          onUpdatePreferences={handleUpdatePreferences}
        />
      )}

      {/* Startup welcome greeting */}
      {showStartupModal && (
        <StartupModal
          projectCount={projects.length}
          onNewProject={() => {
            setShowStartupModal(false);
            setShowNewModal(true);
          }}
          onExistingProject={() => {
            setShowStartupModal(false);
            setUpdateModalProjectId(null);
          }}
          onExplore={() => setShowStartupModal(false)}
        />
      )}

      {/* New project modal */}
      {showNewModal && (
        <NewProjectModal
          existingProjects={projects}
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateProject}
        />
      )}

      {/* Existing project update modal */}
      {updateModalProjectId !== undefined && (
        <UpdateProjectModal
          projects={projects}
          initialProjectId={updateModalProjectId}
          onClose={() => setUpdateModalProjectId(undefined)}
          onSaveUpdate={handleRecordUpdate}
        />
      )}

      {/* Subtle transient feedback toast */}
      {toast && (
        <div
          className="animate-fade-up pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-md border border-slate-500/30 bg-[#081022]/95 px-4 py-2 text-xs font-medium text-[#e6edf7] shadow-lg"
          role="status"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
