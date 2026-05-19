/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Vector3 } from 'three';
import {
  FOCUS_BODY_DURATION_MS,
  RESET_DURATION_MS,
  VIEW_MODE_DURATION_MS,
} from './cameraConstants';
import { calculateFocusPose, clampZoomDistance, resolveViewPreset } from './cameraMath';
import type {
  CameraControlsContextValue,
  CameraControlsProviderProps,
  CameraPose,
  ViewMode,
} from '@/types';

const DEFAULT_POSE: CameraPose = {
  position: [0, 50, 100],
  target: [0, 0, 0],
};

const CameraControlsContext = createContext<CameraControlsContextValue | null>(null);

export function CameraControlsProvider({
  bodies,
  sceneBounds,
  selectedBodyId = null,
  performanceDegraded = false,
  onLODChange,
  children,
}: CameraControlsProviderProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('SolarSystem');
  const [zoomDistance, setZoomDistanceState] = useState(100);
  const [labelsEnabled, setLabelsEnabled] = useState(true);
  const [focusedBodyId, setFocusedBodyId] = useState<string | null>(null);
  const [selectedBodyState, setSelectedBodyState] = useState<string | null>(selectedBodyId);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationRequest, setAnimationRequest] =
    useState<CameraControlsContextValue['animationRequest']>(null);
  const requestIdRef = useRef(0);
  const currentPoseRef = useRef<CameraPose>(DEFAULT_POSE);

  useEffect(() => {
    setSelectedBodyState(selectedBodyId);
  }, [selectedBodyId]);

  const updateCurrentPose = useCallback((pose: CameraPose) => {
    currentPoseRef.current = pose;
  }, []);

  const setZoomDistance = useCallback((distance: number) => {
    setZoomDistanceState(clampZoomDistance(distance));
  }, []);

  const startAnimation = useCallback(
    (targetPose: CameraPose, durationMs: number, onComplete?: () => void) => {
      const id = ++requestIdRef.current;
      setIsAnimating(true);
      setAnimationRequest({ id, targetPose, durationMs, onComplete });
    },
    [],
  );

  const focusBody = useCallback(
    (bodyId: string) => {
      const body = bodies.find((candidate) => candidate.id === bodyId);

      if (!body || !Number.isFinite(body.radius) || body.radius <= 0) {
        if (import.meta.env.DEV) {
          console.warn(`Cannot focus body "${bodyId}": missing position or radius`);
        }
        return;
      }

      const currentPosition = new Vector3(...currentPoseRef.current.position);
      const currentTarget = new Vector3(...currentPoseRef.current.target);
      const direction = currentPosition.sub(currentTarget);
      const pose = calculateFocusPose(body, direction);

      startAnimation(pose, FOCUS_BODY_DURATION_MS, () => {
        setFocusedBodyId(body.id);
      });
    },
    [bodies, startAnimation],
  );

  const startViewModeAnimation = useCallback(
    (mode: ViewMode) => {
      const preset = resolveViewPreset(mode, sceneBounds);
      startAnimation(preset, VIEW_MODE_DURATION_MS, () => {
        setViewMode(mode);
        setFocusedBodyId(null);
      });
    },
    [sceneBounds, startAnimation],
  );

  const goToGalaxy = useCallback(() => startViewModeAnimation('Galaxy'), [startViewModeAnimation]);
  const goToSolarSystem = useCallback(
    () => startViewModeAnimation('SolarSystem'),
    [startViewModeAnimation],
  );

  const resetCamera = useCallback(() => {
    const preset = resolveViewPreset(viewMode, sceneBounds);
    startAnimation(preset, RESET_DURATION_MS);
  }, [sceneBounds, startAnimation, viewMode]);

  const toggleLabels = useCallback(() => {
    setLabelsEnabled((enabled) => !enabled);
  }, []);

  const completeAnimation = useCallback((requestId: number) => {
    setAnimationRequest((currentRequest) => {
      if (currentRequest?.id === requestId) {
        currentRequest.onComplete?.();
        setIsAnimating(false);
        return null;
      }
      return currentRequest;
    });
  }, []);

  const value = useMemo<CameraControlsContextValue>(
    () => ({
      bodies,
      sceneBounds,
      performanceDegraded,
      onLODChange,
      animationRequest,
      viewMode,
      zoomDistance,
      labelsEnabled,
      focusedBodyId,
      selectedBodyId: selectedBodyState,
      isAnimating,
      focusBody,
      goToGalaxy,
      goToSolarSystem,
      resetCamera,
      toggleLabels,
      completeAnimation,
      updateCurrentPose,
      setZoomDistance,
    }),
    [
      animationRequest,
      bodies,
      completeAnimation,
      focusBody,
      focusedBodyId,
      goToGalaxy,
      goToSolarSystem,
      isAnimating,
      labelsEnabled,
      onLODChange,
      performanceDegraded,
      resetCamera,
      sceneBounds,
      selectedBodyState,
      setZoomDistance,
      toggleLabels,
      updateCurrentPose,
      viewMode,
      zoomDistance,
    ],
  );

  return <CameraControlsContext.Provider value={value}>{children}</CameraControlsContext.Provider>;
}

export function useCameraControlsContext(): CameraControlsContextValue {
  const context = useContext(CameraControlsContext);
  if (!context) {
    throw new Error('useCameraControls must be used within CameraControlsProvider');
  }
  return context;
}
