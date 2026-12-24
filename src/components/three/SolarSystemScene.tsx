import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  ProjectConnection,
  ProjectRecord,
  UniversePreferences,
} from '../../types/universe';
import { isSoftwareWebGL, isWebGLAvailable } from '../../three/gpuDetect';
import { DeepSpaceBackdrop } from './DeepSpaceBackdrop';
import { InderSun } from './InderSun';
import { PlanetNode } from './PlanetNode';
import { ConnectionArcs } from './ConnectionArcs';

interface SolarSystemSceneProps {
  projects: ProjectRecord[];
  connections: ProjectConnection[];
  selectedProjectId: string | null;
  preferences: UniversePreferences;
  homeTrigger: number;
  onSelectProject: (projectId: string | null) => void;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 34, 62);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);
const _targetPos = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _offsetDir = new THREE.Vector3();

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function CameraRig({
  selectedProjectId,
  projects,
  positionRegistry,
  homeTrigger,
  isSoftwareGl,
}: {
  selectedProjectId: string | null;
  projects: ProjectRecord[];
  positionRegistry: React.MutableRefObject<Map<string, THREE.Vector3>>;
  homeTrigger: number;
  isSoftwareGl: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const isTransitioningRef = useRef(false);
  const modeRef = useRef<'home' | 'follow' | 'free'>('free');
  const lastHomeTriggerRef = useRef(homeTrigger);
  const lastSelectedRef = useRef<string | null>(selectedProjectId);
  const followOffsetRef = useRef(new THREE.Vector3(7, 3.8, 10));

  useEffect(() => {
    if (homeTrigger !== lastHomeTriggerRef.current) {
      lastHomeTriggerRef.current = homeTrigger;
      modeRef.current = 'home';
      isTransitioningRef.current = true;
    }
  }, [homeTrigger]);

  useEffect(() => {
    if (selectedProjectId !== lastSelectedRef.current) {
      lastSelectedRef.current = selectedProjectId;
      if (selectedProjectId) {
        const proj = projects.find((p) => p.id === selectedProjectId);
        const radius = proj?.planet.radius ?? 1.5;
        const dist = Math.max(6.2, radius * 4.4);
        // Slightly offset rightwards target angle so planet sits nicely left of inspector panel
        followOffsetRef.current.set(dist * 0.65, dist * 0.36, dist * 0.85);
        modeRef.current = 'follow';
        isTransitioningRef.current = true;
      } else {
        modeRef.current = 'home';
        isTransitioningRef.current = true;
      }
    }
  }, [selectedProjectId, projects]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.05);

    if (modeRef.current === 'home' && isTransitioningRef.current) {
      const damping = 3.2;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_CAMERA_POS.x, damping, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_CAMERA_POS.y, damping, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_CAMERA_POS.z, damping, dt);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, DEFAULT_TARGET.x, damping, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, DEFAULT_TARGET.y, damping, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, DEFAULT_TARGET.z, damping, dt);

      controls.update();

      if (
        camera.position.distanceTo(DEFAULT_CAMERA_POS) < 0.25 &&
        controls.target.distanceTo(DEFAULT_TARGET) < 0.12
      ) {
        isTransitioningRef.current = false;
        modeRef.current = 'free';
      }
    } else if (modeRef.current === 'follow' && selectedProjectId) {
      const worldPos = positionRegistry.current.get(selectedProjectId);
      if (worldPos) {
        _targetPos.copy(worldPos);

        // Shift target gently right of the planet in world space so right-side panel never covers it
        _offsetDir.copy(camera.position).sub(controls.target).normalize();
        const rightX = -_offsetDir.z;
        const rightZ = _offsetDir.x;
        const shift = 1.15;
        _targetPos.x += rightX * shift;
        _targetPos.z += rightZ * shift;

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetPos.x, 4.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetPos.y, 4.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetPos.z, 4.2, dt);

        if (isTransitioningRef.current) {
          _desiredCamPos.copy(worldPos).add(followOffsetRef.current);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 3.6, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 3.6, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 3.6, dt);

          if (camera.position.distanceTo(_desiredCamPos) < 0.3) {
            isTransitioningRef.current = false;
          }
        }
        controls.update();
      }
    } else {
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.055}
      minDistance={5.2}
      maxDistance={155}
      enablePan
      rotateSpeed={0.62}
      zoomSpeed={0.9}
      onStart={() => {
        // Cancel automated camera glide immediately so user always owns the viewport
        isTransitioningRef.current = false;
        if (modeRef.current === 'home') {
          modeRef.current = 'free';
        }
      }}
    />
  );
}

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#040711] p-8 text-center">
          <div className="max-w-md border border-slate-700/60 bg-[#080e1c] p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              3D Viewport Interrupted
            </h2>
            <p className="mt-2 text-sm text-[#9fb0c9]">
              Your projects remain safely stored in IndexedDB. Refresh the page to restore the 3D solar system.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function SolarSystemScene({
  projects,
  connections,
  selectedProjectId,
  preferences,
  homeTrigger,
  onSelectProject,
}: SolarSystemSceneProps) {
  const positionRegistry = useRef<Map<string, THREE.Vector3>>(new Map());
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const webglSupported = useMemo(() => isWebGLAvailable(), []);
  const isSoftwareGl = useMemo(() => isSoftwareWebGL(), []);
  const segments = isSoftwareGl ? 28 : 40;

  // Determine which planets are connected to the currently selected or hovered planet
  const relatedIds = useMemo(() => {
    const focusId = hoveredProjectId || selectedProjectId;
    const set = new Set<string>();
    if (!focusId) return set;
    for (const c of connections) {
      if (c.sourceId === focusId) set.add(c.targetId);
      if (c.targetId === focusId) set.add(c.sourceId);
    }
    return set;
  }, [connections, hoveredProjectId, selectedProjectId]);

  if (!webglSupported || contextLost) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#040711] px-6 text-center">
        <div className="max-w-lg border border-slate-700/50 bg-[#080e1c] p-8">
          <p className="font-display text-sm tracking-[0.2em] text-[#f5b942]">
            INDER
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-white">
            WebGL Preview Unavailable
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#9fb0c9]">
            Graphics acceleration is currently paused or unavailable. You can still browse, create, update, and back up every project using the Timeline and Archive views above.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() => onSelectProject(p.id)}
                className="border border-slate-700/70 bg-[#0d1529] px-3 py-1.5 text-xs font-medium text-[#e6edf7] hover:border-[#38bdf8]/60"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <SceneErrorBoundary>
      <div className="relative h-full w-full bg-[#040711]">
        <Canvas
          dpr={isSoftwareGl ? 1 : [1, 1.5]}
          camera={{ position: [0, 34, 62], fov: 44, near: 0.2, far: 650 }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onPointerMissed={() => {
            if (selectedProjectId) onSelectProject(null);
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            const canvas = gl.domElement;
            canvas.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            canvas.addEventListener('webglcontextrestored', () => {
              setContextLost(false);
            });
          }}
        >
          <color attach="background" args={['#040711']} />
          <fog attach="fog" args={['#040711', 110, 320]} />

          {/* Cool deep-space ambient contrast so planetary nightsides retain crisp detail */}
          <hemisphereLight args={['#8fb4ff', '#0b1224', 0.42]} />
          <ambientLight intensity={0.14} color="#cbd5e1" />

          <StudioEnvironment />
          <DeepSpaceBackdrop />

          <InderSun
            showLabel={preferences.showLabels}
            onSelectSun={() => onSelectProject(null)}
            segments={segments}
          />

          <ConnectionArcs
            connections={connections}
            positionRegistry={positionRegistry}
            selectedProjectId={selectedProjectId}
            hoveredProjectId={hoveredProjectId}
            visible={preferences.showConnections}
          />

          {projects.map((project) => (
            <PlanetNode
              key={project.id}
              project={project}
              isSelected={project.id === selectedProjectId}
              isHovered={project.id === hoveredProjectId}
              isRelated={relatedIds.has(project.id)}
              hasSelection={selectedProjectId !== null}
              showOrbit={preferences.showOrbits}
              showLabel={preferences.showLabels}
              isPaused={preferences.isPaused}
              speedMultiplier={preferences.orbitSpeedMultiplier}
              segments={segments}
              positionRegistry={positionRegistry}
              onSelect={(id) => onSelectProject(id)}
              onHoverChange={setHoveredProjectId}
            />
          ))}

          <CameraRig
            selectedProjectId={selectedProjectId}
            projects={projects}
            positionRegistry={positionRegistry}
            homeTrigger={homeTrigger}
            isSoftwareGl={isSoftwareGl}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
