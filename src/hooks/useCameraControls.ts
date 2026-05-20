import { useCameraControlsContext } from '@/camera/CameraControlsProvider';

export function useCameraControls() {
  const {
    viewMode,
    zoomDistance,
    labelsEnabled,
    focusedBodyId,
    selectedBodyId,
    isAnimating,
    focusBody,
    zoomInBody,
    zoomOutBody,
    goToGalaxy,
    goToSolarSystem,
    resetCamera,
    toggleLabels,
  } = useCameraControlsContext();

  return {
    viewMode,
    zoomDistance,
    labelsEnabled,
    focusedBodyId,
    selectedBodyId,
    isAnimating,
    focusBody,
    zoomInBody,
    zoomOutBody,
    goToGalaxy,
    goToSolarSystem,
    resetCamera,
    toggleLabels,
  };
}
