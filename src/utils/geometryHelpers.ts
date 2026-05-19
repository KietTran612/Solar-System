import * as THREE from 'three';
import type { LODLevel } from '@/types';

export function createOrbitPath(radius: number, segments = 160): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];

  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
  }

  return new THREE.BufferGeometry().setFromPoints(points);
}

export function calculatePolygonCount(levels: LODLevel[], lodLevels: number[]): number {
  return lodLevels.reduce((total, lodLevel) => {
    const config = levels.find((level) => level.level === lodLevel) ?? levels[levels.length - 1];
    return total + config.geometry.estimatedPolygons;
  }, 0);
}

export function createLODGeometry(radius: number, lodLevel: LODLevel): THREE.IcosahedronGeometry {
  return new THREE.IcosahedronGeometry(radius, lodLevel.geometry.subdivisions);
}
