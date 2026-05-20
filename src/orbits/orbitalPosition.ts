import * as THREE from 'three';
import type { CelestialBodyData } from '@/types';
import { calculateOrbitRadius } from '@/utils/scaleCalculations';

const MS_PER_DAY = 24 * 60 * 60 * 1_000;
const J2000_UTC_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

export function getBodyPositionAtTime(
  body: CelestialBodyData,
  index: number,
  timestampUtcMs: number,
): [number, number, number] {
  if (body.type === 'star') {
    return [0, 0, 0];
  }

  const radius = calculateOrbitRadius(body.orbitalRadius);
  const orbitalPeriodDays = Math.abs(body.orbitalPeriod);
  const baseAngle = index * 0.78;

  if (!Number.isFinite(orbitalPeriodDays) || orbitalPeriodDays <= 0) {
    return [Math.cos(baseAngle) * radius, 0, Math.sin(baseAngle) * radius];
  }

  const elapsedDays = (timestampUtcMs - J2000_UTC_MS) / MS_PER_DAY;
  const orbitDirection = body.orbitalPeriod < 0 ? -1 : 1;
  const angle = baseAngle + orbitDirection * (elapsedDays / orbitalPeriodDays) * Math.PI * 2;
  const inclination = THREE.MathUtils.degToRad(body.orbitalInclination || 0);

  return [
    Math.cos(angle) * radius,
    Math.sin(inclination) * Math.sin(angle) * radius,
    Math.cos(inclination) * Math.sin(angle) * radius,
  ];
}
