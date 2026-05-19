import { useMemo } from 'react';
import * as THREE from 'three';
import { createParticleGeometry, generateSphereDistribution } from '@/utils/particleGeneration';

export interface ParticleSystemProps {
  particleCount?: number;
  radius?: number;
  size?: number;
}

export function ParticleSystem({
  particleCount = 10_000,
  radius = 2000,
  size = 1.8,
}: ParticleSystemProps) {
  const geometry = useMemo(
    () => createParticleGeometry(generateSphereDistribution(particleCount, radius)),
    [particleCount, radius],
  );

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        size,
        vertexColors: true,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [size],
  );

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export default ParticleSystem;
