import { useEffect, useMemo } from 'react';
import { calculateLODStates } from './lodRules';
import { useCameraControlsContext } from './CameraControlsProvider';

export function LODController() {
  const {
    bodies,
    zoomDistance,
    viewMode,
    focusedBodyId,
    selectedBodyId,
    performanceDegraded,
    onLODChange,
  } = useCameraControlsContext();

  const lodStates = useMemo(
    () =>
      calculateLODStates({
        bodies,
        zoomDistance,
        viewMode,
        focusedBodyId,
        selectedBodyId,
        performanceDegraded,
      }),
    [bodies, focusedBodyId, performanceDegraded, selectedBodyId, viewMode, zoomDistance],
  );

  useEffect(() => {
    onLODChange?.(lodStates);
  }, [lodStates, onLODChange]);

  return null;
}
