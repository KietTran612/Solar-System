export const SIZE_SCALE_FACTOR = 0.0001;
export const DISTANCE_SCALE_FACTOR = 0.1;
export const MIN_RENDER_RADIUS = 0.18;
export const SUN_RENDER_RADIUS_LIMIT = 3.5;

export function calculateRenderScale(diameterKm: number): number {
  if (!Number.isFinite(diameterKm) || diameterKm <= 0) {
    return MIN_RENDER_RADIUS;
  }

  const radius = (diameterKm * SIZE_SCALE_FACTOR) / 2;
  return Math.max(MIN_RENDER_RADIUS, Math.min(radius, SUN_RENDER_RADIUS_LIMIT));
}

export function calculateOrbitRadius(orbitalRadiusAu: number): number {
  if (!Number.isFinite(orbitalRadiusAu) || orbitalRadiusAu <= 0) {
    return 0;
  }

  return orbitalRadiusAu * DISTANCE_SCALE_FACTOR * 100;
}

export function calculateRelativeRenderRatio(
  firstDiameter: number,
  secondDiameter: number,
): number {
  return calculateRenderScale(firstDiameter) / calculateRenderScale(secondDiameter);
}
