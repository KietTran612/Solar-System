import type { CelestialBodyRef, LODState, ViewMode } from '@/types';

export function calculateLODStates({
  bodies,
  zoomDistance,
  viewMode,
  focusedBodyId,
  selectedBodyId,
  performanceDegraded,
}: {
  bodies: CelestialBodyRef[];
  zoomDistance: number;
  viewMode: ViewMode;
  focusedBodyId: string | null;
  selectedBodyId: string | null;
  performanceDegraded: boolean;
}): LODState[] {
  return bodies.map((body) => {
    const protectedBody = body.id === focusedBodyId || body.id === selectedBodyId;
    const minorBody = body.type === 'moon' || body.type === 'satellite' || body.type === 'ring';
    const galaxyOverview = viewMode === 'Galaxy' || zoomDistance > 60_000;
    const farSolar = zoomDistance > 20_000;
    const mediumSolar = zoomDistance > 2_500;
    let detailLevel: LODState['detailLevel'] = 'high';
    let visible = true;

    if (galaxyOverview) {
      detailLevel = 'hidden';
      visible = body.type === 'galaxy' || protectedBody;
    } else if (farSolar) {
      detailLevel = 'low';
      visible = !minorBody || protectedBody;
    } else if (mediumSolar) {
      detailLevel = 'medium';
      visible =
        !(body.type === 'ring' || body.type === 'asteroid' || body.type === 'comet') ||
        protectedBody;
    }

    if (performanceDegraded && detailLevel === 'high') {
      detailLevel = 'medium';
    } else if (performanceDegraded && detailLevel === 'medium') {
      detailLevel = 'low';
    }

    if (body.type === 'star' && viewMode === 'SolarSystem') {
      visible = true;
    }

    if (protectedBody) {
      visible = true;
      if (detailLevel === 'hidden') {
        detailLevel = 'low';
      }
    }

    return {
      bodyId: body.id,
      visible,
      showMoons: zoomDistance < 20_000 || protectedBody,
      showRings: zoomDistance < 2_500 || protectedBody,
      detailLevel: visible ? detailLevel : 'hidden',
    };
  });
}
