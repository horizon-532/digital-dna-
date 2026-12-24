import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getSunHaloTexture } from '../../three/proceduralTextures';
import {
  CORONA_SHELL_FRAGMENT_SHADER,
  CORONA_SHELL_VERTEX_SHADER,
  SUN_FRAGMENT_SHADER,
  SUN_VERTEX_SHADER,
} from '../../three/shaders';

interface InderSunProps {
  showLabel: boolean;
  onSelectSun: () => void;
  segments: number;
}

export function InderSun({ showLabel, onSelectSun, segments }: InderSunProps) {
  const sunMeshRef = useRef<THREE.Mesh>(null);
  const haloTexture = useMemo(() => getSunHaloTexture(), []);

  const sunMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
        },
        vertexShader: SUN_VERTEX_SHADER,
        fragmentShader: SUN_FRAGMENT_SHADER,
      }),
    []
  );

  const coronaMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uInnerColor: { value: new THREE.Color('#ffd470') },
          uOuterColor: { value: new THREE.Color('#d97706') },
        },
        vertexShader: CORONA_SHELL_VERTEX_SHADER,
        fragmentShader: CORONA_SHELL_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useEffect(() => {
    return () => {
      sunMaterial.dispose();
      coronaMaterial.dispose();
    };
  }, [sunMaterial, coronaMaterial]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    sunMaterial.uniforms.uTime.value = t;
    coronaMaterial.uniforms.uTime.value = t;
    if (sunMeshRef.current) {
      sunMeshRef.current.rotation.y += Math.min(delta, 0.05) * 0.05;
    }
  });

  return (
    <group name="inder-sun">
      {/* Primary golden illumination radiating out to every planet */}
      <pointLight
        color="#ffe1a8"
        intensity={4.2}
        distance={260}
        decay={0}
      />

      {/* Photosphere core */}
      <mesh
        ref={sunMeshRef}
        material={sunMaterial}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSun();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'default';
        }}
      >
        <sphereGeometry args={[3.9, segments, segments]} />
      </mesh>

      {/* Fresnel corona atmosphere shell */}
      <mesh material={coronaMaterial}>
        <sphereGeometry args={[4.85, Math.max(24, Math.floor(segments * 0.75)), Math.max(24, Math.floor(segments * 0.75))]} />
      </mesh>

      {/* Wide radial additive halo sprite */}
      <sprite scale={[24, 24, 1]} renderOrder={-1}>
        <spriteMaterial
          map={haloTexture}
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Subtle calibrated equatorial halo ring around INDER */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.95, 6.02, 96]} />
        <meshBasicMaterial
          color="#f5b942"
          transparent
          opacity={0.18}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {showLabel && (
        <Html
          position={[0, -5.25, 0]}
          center
          style={{ pointerEvents: 'none' }}
          zIndexRange={[10, 0]}
        >
          <div className="select-none whitespace-nowrap text-center">
            <span className="font-display text-[12px] font-semibold tracking-[0.28em] text-[#fde68a]">
              INDER
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}
