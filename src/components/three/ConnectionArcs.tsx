import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProjectConnection } from '../../types/universe';

interface ConnectionArcsProps {
  connections: ProjectConnection[];
  positionRegistry: React.MutableRefObject<Map<string, THREE.Vector3>>;
  selectedProjectId: string | null;
  hoveredProjectId: string | null;
  visible: boolean;
}

const SEGMENTS = 28;
const _mid = new THREE.Vector3();
const _curvePoint = new THREE.Vector3();

function SingleConnectionArc({
  connection,
  positionRegistry,
  selectedProjectId,
  hoveredProjectId,
}: {
  connection: ProjectConnection;
  positionRegistry: React.MutableRefObject<Map<string, THREE.Vector3>>;
  selectedProjectId: string | null;
  hoveredProjectId: string | null;
}) {
  const lineRef = useRef<THREE.Line>(null);

  const { lineObj, material, geometry } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array((SEGMENTS + 1) * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.LineBasicMaterial({
      color: connection.isManual ? '#818cf8' : '#38bdf8',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    return { lineObj: line, material: mat, geometry: geo };
  }, [connection.isManual]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    const a = positionRegistry.current.get(connection.sourceId);
    const b = positionRegistry.current.get(connection.targetId);
    if (!a || !b) return;

    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;

    // Gentle upward arc curving slightly above the ecliptic plane
    const dist = a.distanceTo(b);
    const arcHeight = Math.min(7.5, 1.4 + dist * 0.14);
    _mid.addVectors(a, b).multiplyScalar(0.5);
    _mid.y += arcHeight;

    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      const inv = 1 - t;
      _curvePoint.set(
        inv * inv * a.x + 2 * inv * t * _mid.x + t * t * b.x,
        inv * inv * a.y + 2 * inv * t * _mid.y + t * t * b.y,
        inv * inv * a.z + 2 * inv * t * _mid.z + t * t * b.z
      );
      const idx = i * 3;
      arr[idx] = _curvePoint.x;
      arr[idx + 1] = _curvePoint.y;
      arr[idx + 2] = _curvePoint.z;
    }
    attr.needsUpdate = true;

    const activeId = hoveredProjectId || selectedProjectId;
    const isConnectedToActive =
      activeId !== null &&
      (connection.sourceId === activeId || connection.targetId === activeId);

    const targetOpacity = activeId
      ? isConnectedToActive
        ? connection.isManual
          ? 0.72
          : 0.56
        : 0.04
      : 0.12 + connection.strength * 0.14;

    material.opacity = THREE.MathUtils.damp(
      material.opacity,
      targetOpacity,
      7,
      Math.min(delta, 0.05)
    );
  });

  return <primitive ref={lineRef} object={lineObj} />;
}

export function ConnectionArcs({
  connections,
  positionRegistry,
  selectedProjectId,
  hoveredProjectId,
  visible,
}: ConnectionArcsProps) {
  if (!visible || connections.length === 0) return null;

  return (
    <group name="project-connections">
      {connections.map((conn) => (
        <SingleConnectionArc
          key={conn.id}
          connection={conn}
          positionRegistry={positionRegistry}
          selectedProjectId={selectedProjectId}
          hoveredProjectId={hoveredProjectId}
        />
      ))}
    </group>
  );
}
