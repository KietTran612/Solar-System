import { useMemo } from 'react';
import * as THREE from 'three';
import {
  createParticleGeometry,
  generateSpiralGalaxyDistribution,
} from '@/utils/particleGeneration';

const vertexShader = `
attribute float size;
varying vec3 vColor;

void main() {
  vColor = color;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * (260.0 / -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const fragmentShader = `
varying vec3 vColor;

void main() {
  float dist = length(gl_PointCoord - vec2(0.5));
  if (dist > 0.5) discard;
  gl_FragColor = vec4(vColor, 1.0 - dist * 1.6);
}
`;

export interface GalaxyRendererProps {
  particleCount?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function GalaxyRenderer({
  particleCount = 50_000,
  position = [0, -120, -1000],
  rotation = [Math.PI / 4, 0, 0],
}: GalaxyRendererProps) {
  const geometry = useMemo(
    () => createParticleGeometry(generateSpiralGalaxyDistribution(particleCount, 500)),
    [particleCount],
  );

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  return (
    <points
      geometry={geometry}
      material={material}
      position={position}
      rotation={rotation}
      frustumCulled={false}
    />
  );
}

export default GalaxyRenderer;
