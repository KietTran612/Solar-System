import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CelestialBodyData } from '@/types';
import { DEFAULT_LOD_CONFIG } from '@/types';
import { useLazyTexture } from '@/hooks/useLazyTexture';
import { calculateRenderScale } from '@/utils/scaleCalculations';

export interface CelestialBodyProps {
  data: CelestialBodyData;
  position: [number, number, number];
  lodLevel: number;
  onSelect?: () => void;
  onFocus?: () => void;
  onHoverStart?: (position: { x: number; y: number }) => void;
  onHoverMove?: (position: { x: number; y: number }) => void;
  onHoverEnd?: () => void;
  scaleFactor?: number;
}

export function CelestialBody({
  data,
  position,
  lodLevel,
  onSelect,
  onFocus,
  onHoverStart,
  onHoverMove,
  onHoverEnd,
  scaleFactor = 1,
}: CelestialBodyProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { material } = useLazyTexture(data.textureUrl, data.color);
  const radius = calculateRenderScale(data.diameter) * scaleFactor;
  const lodConfig =
    DEFAULT_LOD_CONFIG.levels.find((level) => level.level === lodLevel) ??
    DEFAULT_LOD_CONFIG.levels[DEFAULT_LOD_CONFIG.levels.length - 1];

  const geometry = useMemo(
    () => new THREE.IcosahedronGeometry(radius, lodConfig.geometry.subdivisions),
    [lodConfig.geometry.subdivisions, radius],
  );

  useFrame((_, delta) => {
    if (meshRef.current) {
      const rotationDirection = data.rotationPeriod < 0 ? -1 : 1;
      meshRef.current.rotation.y += delta * 0.15 * rotationDirection;
    }
  });

  const bodyMaterial = useMemo(() => {
    if (data.emissive) {
      material.emissive = new THREE.Color(data.emissive);
      material.emissiveIntensity = 1.2;
    }

    return material;
  }, [data.emissive, material]);

  return (
    <mesh
      ref={meshRef}
      name={data.id}
      position={position}
      geometry={geometry}
      material={bodyMaterial}
      onClick={(event) => {
        event.stopPropagation();
        onSelect?.();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHoverStart?.({ x: event.nativeEvent.clientX, y: event.nativeEvent.clientY });
      }}
      onPointerMove={(event) => {
        onHoverMove?.({ x: event.nativeEvent.clientX, y: event.nativeEvent.clientY });
      }}
      onPointerOut={() => {
        onHoverEnd?.();
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onFocus?.();
      }}
    />
  );
}

export default CelestialBody;
