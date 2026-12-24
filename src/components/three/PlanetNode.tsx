import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { ProjectRecord, ProjectSatellite } from '../../types/universe';
import { getPlanetTextures } from '../../three/proceduralTextures';
import {
  ATMOSPHERE_FRAGMENT_SHADER,
  ATMOSPHERE_VERTEX_SHADER,
} from '../../three/shaders';
import { getSatelliteColor, getStatusAccent } from '../../utils/relations';

interface PlanetNodeProps {
  project: ProjectRecord;
  isSelected: boolean;
  isHovered: boolean;
  isRelated: boolean;
  hasSelection: boolean;
  showOrbit: boolean;
  showLabel: boolean;
  isPaused: boolean;
  speedMultiplier: number;
  segments: number;
  positionRegistry: React.MutableRefObject<Map<string, THREE.Vector3>>;
  onSelect: (projectId: string) => void;
  onHoverChange: (projectId: string | null) => void;
}

function SatelliteCraft({
  satellite,
  index,
  total,
  planetRadius,
  isPaused,
  speedMultiplier,
}: {
  satellite: ProjectSatellite;
  index: number;
  total: number;
  planetRadius: number;
  isPaused: boolean;
  speedMultiplier: number;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  const color = getSatelliteColor(satellite.kind);
  const orbitR = planetRadius + 0.95 + (index % 3) * 0.42 + Math.floor(index / 3) * 0.28;
  const tiltX = ((index % 5) - 2) * 0.22;
  const tiltZ = ((index % 3) - 1) * 0.16;
  const baseAngle = (index / Math.max(1, total)) * Math.PI * 2;
  const speed = 0.55 + (index % 4) * 0.14;

  const orbitGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * orbitR, 0, Math.sin(a) * orbitR));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [orbitR]);

  useEffect(() => {
    return () => orbitGeo.dispose();
  }, [orbitGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!isPaused && pivotRef.current) {
      pivotRef.current.rotation.y += dt * speed * speedMultiplier;
    }
    if (bodyRef.current) {
      bodyRef.current.rotation.y += dt * 0.9;
    }
  });

  return (
    <group rotation={[tiltX, 0, tiltZ]}>
      <lineLoop geometry={orbitGeo}>
        <lineBasicMaterial
          color={color}
          transparent
          opacity={satellite.completed ? 0.24 : 0.12}
          depthWrite={false}
        />
      </lineLoop>
      <group ref={pivotRef} rotation={[0, baseAngle, 0]}>
        <group ref={bodyRef} position={[orbitR, 0, 0]}>
          {satellite.kind === 'milestone' ? (
            // Sculpted octahedron beacon + halo ring for milestones
            <group>
              <mesh>
                <octahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={satellite.completed ? 0.85 : 0.35}
                  metalness={0.8}
                  roughness={0.22}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.21, 0.015, 6, 20]} />
                <meshStandardMaterial
                  color="#fde68a"
                  metalness={0.9}
                  roughness={0.2}
                />
              </mesh>
            </group>
          ) : satellite.kind === 'feature' ? (
            // Composite orbital probe with solar wings for features
            <group>
              <mesh>
                <cylinderGeometry args={[0.055, 0.055, 0.14, 8]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0.14, 0, 0]}>
                <boxGeometry args={[0.15, 0.012, 0.075]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={0.35}
                  metalness={0.6}
                  roughness={0.28}
                />
              </mesh>
              <mesh position={[-0.14, 0, 0]}>
                <boxGeometry args={[0.15, 0.012, 0.075]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={0.35}
                  metalness={0.6}
                  roughness={0.28}
                />
              </mesh>
            </group>
          ) : (
            // Small rocky/crystalline moonlet for modules and updates
            <mesh>
              <icosahedronGeometry args={[satellite.kind === 'module' ? 0.11 : 0.085, 1]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.25}
                roughness={0.48}
                metalness={0.55}
              />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}

export function PlanetNode({
  project,
  isSelected,
  isHovered,
  isRelated,
  hasSelection,
  showOrbit,
  showLabel,
  isPaused,
  speedMultiplier,
  segments,
  positionRegistry,
  onSelect,
  onHoverChange,
}: PlanetNodeProps) {
  const { planet } = project;
  const planetGroupRef = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Mesh>(null);
  const angleRef = useRef(planet.initialAngle);

  const textures = useMemo(() => getPlanetTextures(planet), [planet]);

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(planet.atmosphereColor) },
          uIntensity: { value: 0.72 },
          uPower: { value: 3.1 },
        },
        vertexShader: ATMOSPHERE_VERTEX_SHADER,
        fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [planet.atmosphereColor]
  );

  // Orbit path geometry in the planet's inclined plane
  const orbitGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 128;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const x = Math.cos(a) * planet.orbitRadius;
      const z = Math.sin(a) * planet.orbitRadius;
      const y = Math.sin(a) * planet.orbitRadius * Math.sin(planet.orbitInclination);
      pts.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [planet.orbitRadius, planet.orbitInclination]);

  // Custom radial UV RingGeometry so the concentric texture wraps cleanly around the planet
  const ringGeometry = useMemo(() => {
    if (!planet.hasRings) return null;
    const innerR = planet.radius * 1.42;
    const outerR = planet.radius * 2.28;
    const geo = new THREE.RingGeometry(innerR, outerR, 64);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, y);
      const u = (r - innerR) / (outerR - innerR);
      uv.setXY(i, u, 0.5);
    }
    return geo;
  }, [planet.hasRings, planet.radius]);

  useEffect(() => {
    return () => {
      atmosphereMaterial.dispose();
      orbitGeometry.dispose();
      ringGeometry?.dispose();
    };
  }, [atmosphereMaterial, orbitGeometry, ringGeometry]);

  // Initialize exact world position immediately so connection arcs don't flash at origin
  useEffect(() => {
    const angle = angleRef.current;
    const x = Math.cos(angle) * planet.orbitRadius;
    const z = Math.sin(angle) * planet.orbitRadius;
    const y = Math.sin(angle) * planet.orbitRadius * Math.sin(planet.orbitInclination);
    const existing = positionRegistry.current.get(project.id);
    if (existing) {
      existing.set(x, y, z);
    } else {
      positionRegistry.current.set(project.id, new THREE.Vector3(x, y, z));
    }
    if (planetGroupRef.current) {
      planetGroupRef.current.position.set(x, y, z);
    }
  }, [project.id, planet.orbitRadius, planet.orbitInclination, positionRegistry]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!isPaused) {
      angleRef.current += dt * planet.orbitSpeed * speedMultiplier * 0.65;
    }

    const angle = angleRef.current;
    const x = Math.cos(angle) * planet.orbitRadius;
    const z = Math.sin(angle) * planet.orbitRadius;
    const y = Math.sin(angle) * planet.orbitRadius * Math.sin(planet.orbitInclination);

    if (planetGroupRef.current) {
      planetGroupRef.current.position.set(x, y, z);
      const targetScale = isSelected ? 1.08 : isHovered ? 1.05 : 1.0;
      const s = THREE.MathUtils.damp(planetGroupRef.current.scale.x, targetScale, 8, dt);
      planetGroupRef.current.scale.setScalar(s);
    }

    const tracked = positionRegistry.current.get(project.id);
    if (tracked) {
      tracked.set(x, y, z);
    } else {
      positionRegistry.current.set(project.id, new THREE.Vector3(x, y, z));
    }

    if (sphereRef.current) {
      sphereRef.current.rotation.y += dt * (isPaused ? 0.03 : 0.14);
    }

    // Brighten atmosphere rim smoothly on focus/hover
    const targetIntensity = isSelected ? 1.15 : isHovered ? 0.95 : isRelated ? 0.82 : 0.65;
    atmosphereMaterial.uniforms.uIntensity.value = THREE.MathUtils.damp(
      atmosphereMaterial.uniforms.uIntensity.value,
      targetIntensity,
      8,
      dt
    );
  });

  const statusAccent = getStatusAccent(project.status);
  const orbitOpacity = isSelected
    ? 0.62
    : isHovered
    ? 0.48
    : isRelated
    ? 0.34
    : hasSelection
    ? 0.1
    : 0.22;

  const visibleSatellites = project.satellites.slice(0, 12);

  return (
    <group name={`planet-orbit-${project.id}`}>
      {/* Glowing orbital path */}
      {showOrbit && (
        <lineLoop geometry={orbitGeometry}>
          <lineBasicMaterial
            color={isSelected || isHovered ? '#38bdf8' : statusAccent.orbitTint}
            transparent
            opacity={orbitOpacity}
            depthWrite={false}
          />
        </lineLoop>
      )}

      {/* Planet assembly positioned in world space along orbit */}
      <group ref={planetGroupRef} name={`planet-${project.id}`}>
        {/* Invisible expanded hitbox so distant planets are effortless to click */}
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            onSelect(project.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverChange(project.id);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHoverChange(null);
            document.body.style.cursor = 'default';
          }}
        >
          <sphereGeometry args={[Math.max(planet.radius * 1.45, 2.0), 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Axial tilted planetary body + atmosphere + optional rings */}
        <group rotation={[0, 0, planet.axialTilt]}>
          <mesh ref={sphereRef}>
            <sphereGeometry args={[planet.radius, segments, segments]} />
            <meshStandardMaterial
              map={textures.map}
              bumpMap={textures.bumpMap}
              bumpScale={0.045}
              roughnessMap={textures.roughnessMap}
              roughness={1}
              metalness={0.08}
            />
          </mesh>

          {/* Fresnel atmosphere shell */}
          <mesh material={atmosphereMaterial}>
            <sphereGeometry args={[planet.radius * 1.075, Math.max(20, Math.floor(segments * 0.7)), Math.max(20, Math.floor(segments * 0.7))]} />
          </mesh>

          {/* Concentric translucent ring system */}
          {planet.hasRings && ringGeometry && textures.ringMap && (
            <mesh geometry={ringGeometry} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial
                map={textures.ringMap}
                transparent
                opacity={0.82}
                side={THREE.DoubleSide}
                depthWrite={false}
                roughness={0.78}
                metalness={0.05}
              />
            </mesh>
          )}
        </group>

        {/* Selection reticle ring */}
        {(isSelected || isHovered) && (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[planet.radius * 1.32, planet.radius * 1.37, 48]} />
            <meshBasicMaterial
              color={isSelected ? '#38bdf8' : '#93c5fd'}
              transparent
              opacity={isSelected ? 0.75 : 0.42}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Orbiting satellites (features, modules, milestones, updates) */}
        {visibleSatellites.map((sat, idx) => (
          <SatelliteCraft
            key={sat.id}
            satellite={sat}
            index={idx}
            total={visibleSatellites.length}
            planetRadius={planet.radius}
            isPaused={isPaused}
            speedMultiplier={speedMultiplier}
          />
        ))}

        {/* Clean unboxed floating label */}
        {(showLabel || isSelected || isHovered || isRelated) && (
          <Html
            position={[0, planet.radius + 1.05, 0]}
            center
            style={{ pointerEvents: 'none' }}
            zIndexRange={[8, 0]}
          >
            <div
              className={`select-none whitespace-nowrap text-center transition-opacity duration-150 ${
                hasSelection && !isSelected && !isHovered && !isRelated
                  ? 'opacity-30'
                  : 'opacity-100'
              }`}
            >
              <span
                className={`font-display text-[11px] font-medium tracking-[0.06em] ${
                  isSelected
                    ? 'text-[#7dd3fc]'
                    : isHovered || isRelated
                    ? 'text-white'
                    : 'text-[#cbd5e1]/90'
                }`}
              >
                {project.name}
              </span>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
