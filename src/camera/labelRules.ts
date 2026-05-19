import type { CelestialBodyRef, LabelVisibilityRule } from '@/types';

export interface LabelCandidate {
  body: CelestialBodyRef;
  priority: number;
  rect?: DOMRectLike;
}

export interface DOMRectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const DEFAULT_LABEL_RULES = {
  star: { minDistance: 2, maxDistance: 100_000, priority: 100 },
  galaxy: { minDistance: 5_000, maxDistance: 100_000, priority: 95 },
  planet: { minDistance: 2, maxDistance: 30_000, priority: 80 },
  moon: { minDistance: 2, maxDistance: 2_500, priority: 50 },
  satellite: { minDistance: 2, maxDistance: 2_500, priority: 50 },
  asteroid: { minDistance: 2, maxDistance: 1_200, priority: 30 },
  comet: { minDistance: 2, maxDistance: 1_200, priority: 30 },
  ring: { minDistance: 2, maxDistance: 1_500, priority: 20 },
} satisfies Record<CelestialBodyRef['type'], LabelVisibilityRule>;

export function getLabelPriority(
  body: CelestialBodyRef,
  selectedBodyId: string | null,
  focusedBodyId: string | null,
): number {
  const basePriority = body.labelPriority ?? DEFAULT_LABEL_RULES[body.type].priority;
  return body.id === selectedBodyId || body.id === focusedBodyId
    ? basePriority + 1_000
    : basePriority;
}

export function shouldShowLabel({
  body,
  zoomDistance,
  labelsEnabled,
}: {
  body: CelestialBodyRef;
  zoomDistance: number;
  labelsEnabled: boolean;
}): boolean {
  if (!labelsEnabled || !body.name) {
    return false;
  }

  const rule = DEFAULT_LABEL_RULES[body.type];
  return zoomDistance >= rule.minDistance && zoomDistance <= rule.maxDistance;
}

export function rectsOverlap(first: DOMRectLike, second: DOMRectLike): boolean {
  return !(
    first.right <= second.left ||
    first.left >= second.right ||
    first.bottom <= second.top ||
    first.top >= second.bottom
  );
}

export function suppressOverlappingLabels(candidates: LabelCandidate[]): LabelCandidate[] {
  const accepted: LabelCandidate[] = [];

  for (const candidate of [...candidates].sort((a, b) => b.priority - a.priority)) {
    if (
      !candidate.rect ||
      accepted.every((acceptedCandidate) => {
        return (
          !acceptedCandidate.rect ||
          !candidate.rect ||
          !rectsOverlap(candidate.rect, acceptedCandidate.rect)
        );
      })
    ) {
      accepted.push(candidate);
    }
  }

  return accepted;
}
