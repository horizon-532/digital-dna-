import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getStarSpriteTexture } from '../../three/proceduralTextures';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function DeepSpaceBackdrop() {
  const starPointsRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.InstancedMesh>(null);
  const starSprite = useMemo(() => getStarSpriteTexture(), []);

  // Multi-temperature deep space starfield + faint Milky Way band
  const { starGeometry, nebulaGeometry } = useMemo(() => {
    const count = 2400;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#dbeafe'), // crisp blue-white
      new THREE.Color('#f8fafc'), // pure white
      new THREE.Color('#fef3c7'), // soft warm gold
      new THREE.Color('#c7d2fe'), // pale indigo
      new THREE.Color('#bae6fd'), // faint cyan tint
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const inBand = i < 750;
      const r = 115 + Math.random() * 210;

      if (inBand) {
        const theta = Math.random() * Math.PI * 2;
        const spread = (Math.random() - 0.5) * 0.28 + (Math.random() - 0.5) * 0.14;
        const x = r * Math.cos(theta);
        const y = r * Math.sin(spread);
        const z = r * Math.sin(theta);
        // Tilt the galactic plane ~24 deg
        positions[i3] = x;
        positions[i3 + 1] = y * 0.91 - z * 0.41;
        positions[i3 + 2] = y * 0.41 + z * 0.91;
      } else {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        positions[i3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = r * Math.cos(phi);
        positions[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }

      const c = palette[Math.floor(Math.random() * palette.length)];
      const brightness = inBand ? 0.45 + Math.random() * 0.55 : 0.35 + Math.random() * 0.65;
      colors[i3] = c.r * brightness;
      colors[i3 + 1] = c.g * brightness;
      colors[i3 + 2] = c.b * brightness;
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Faint distant nebula cloud puffs (very subtle navy/indigo/cyan)
    const nCount = 120;
    const nPos = new Float32Array(nCount * 3);
    const nCol = new Float32Array(nCount * 3);
    const nPalette = [
      new THREE.Color('#1e3a8a'),
      new THREE.Color('#312e81'),
      new THREE.Color('#0c4a6e'),
    ];
    for (let i = 0; i < nCount; i++) {
      const i3 = i * 3;
      const theta = Math.random() * Math.PI * 2;
      const radius = 140 + Math.random() * 80;
      const spread = (Math.random() - 0.5) * 45;
      nPos[i3] = Math.cos(theta) * radius;
      nPos[i3 + 1] = spread;
      nPos[i3 + 2] = Math.sin(theta) * radius;
      const c = nPalette[i % nPalette.length];
      nCol[i3] = c.r;
      nCol[i3 + 1] = c.g;
      nCol[i3 + 2] = c.b;
    }
    const nGeo = new THREE.BufferGeometry();
    nGeo.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
    nGeo.setAttribute('color', new THREE.BufferAttribute(nCol, 3));

    return { starGeometry: sGeo, nebulaGeometry: nGeo };
  }, []);

  // Sparse micro-asteroid belt for cinematic depth around outer system
  const asteroidCount = 180;
  useEffect(() => {
    const mesh = dustRef.current;
    if (!mesh) return;
    for (let i = 0; i < asteroidCount; i++) {
      const angle = (i / asteroidCount) * Math.PI * 2 + Math.random() * 0.2;
      const radius = 56 + (Math.random() - 0.5) * 7.5;
      const y = (Math.random() - 0.5) * 2.4;
      _dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const scale = 0.08 + Math.random() * 0.16;
      _dummy.scale.set(scale * (0.8 + Math.random() * 0.6), scale * 0.85, scale);
      _dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      const shade = 0.35 + Math.random() * 0.3;
      _color.setRGB(shade * 0.88, shade * 0.92, shade);
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
      nebulaGeometry.dispose();
    };
  }, [starGeometry, nebulaGeometry]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (starPointsRef.current) {
      starPointsRef.current.rotation.y += dt * 0.0022;
    }
    if (dustRef.current) {
      dustRef.current.rotation.y += dt * 0.008;
    }
  });

  return (
    <group>
      <points ref={starPointsRef} geometry={starGeometry} frustumCulled={false}>
        <pointsMaterial
          map={starSprite}
          size={1.25}
          sizeAttenuation
          transparent
          opacity={0.92}
          vertexColors
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points geometry={nebulaGeometry} frustumCulled={false}>
        <pointsMaterial
          map={starSprite}
          size={58}
          sizeAttenuation
          transparent
          opacity={0.055}
          vertexColors
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <instancedMesh
        ref={dustRef}
        args={[undefined, undefined, asteroidCount]}
        frustumCulled={false}
      >
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.86} metalness={0.18} />
      </instancedMesh>
    </group>
  );
}
