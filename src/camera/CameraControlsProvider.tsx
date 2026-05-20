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

export const CAMERA_ZOOM_BODY_EVENT = 'camera:zoom-body';
export const CAMERA_COMMAND_EVENT = 'camera:command';

export type CameraCommand = 'galaxy' | 'solar-system' | 'reset' | 'toggle-labels';

export interface CameraZoomBodyEventDetail {
  bodyId: string;
  direction: 'in' | 'out';
}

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

  const zoomBody = useCallback(
    (bodyId: string, zoomFactor: number) => {
      const body = bodies.find((candidate) => candidate.id === bodyId);

      if (!body || !Number.isFinite(body.radius) || body.radius <= 0) {
        if (import.meta.env.DEV) {
          console.warn(`Cannot zoom body "${bodyId}": missing position or radius`);
        }
        return;
      }

      const target = new Vector3(...body.position);
      const currentPosition = new Vector3(...currentPoseRef.current.position);
      const direction = currentPosition.sub(target);
      const currentDistance = direction.length();
      const fallbackDirection = new Vector3(0, 0.35, 1).normalize();
      const nextDistance = clampZoomDistance(
        Math.max(body.radius * 2.35, currentDistance * zoomFactor),
      );

      const nextDirection = direction.lengthSq() > 0 ? direction.normalize() : fallbackDirection;

      startAnimation(
        {
          target: target.toArray(),
          position: target.clone().add(nextDirection.multiplyScalar(nextDistance)).toArray(),
        },
        450,
        () => {
          setFocusedBodyId(body.id);
        },
      );
    },
    [bodies, startAnimation],
  );

  const zoomInBody = useCallback((bodyId: string) => zoomBody(bodyId, 0.58), [zoomBody]);

  const zoomOutBody = useCallback((bodyId: string) => zoomBody(bodyId, 1.7), [zoomBody]);

  useEffect(() => {
    const handleZoomBody = (event: Event) => {
      const detail = (event as CustomEvent<CameraZoomBodyEventDetail>).detail;
      if (!detail?.bodyId) {
        return;
      }

      if (detail.direction === 'in') {
        zoomInBody(detail.bodyId);
      } else {
        zoomOutBody(detail.bodyId);
      }
    };

    window.addEventListener(CAMERA_ZOOM_BODY_EVENT, handleZoomBody);
    return () => window.removeEventListener(CAMERA_ZOOM_BODY_EVENT, handleZoomBody);
  }, [zoomInBody, zoomOutBody]);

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

  useEffect(() => {
    const handleCameraCommand = (event: Event) => {
      const command = (event as CustomEvent<CameraCommand>).detail;

      if (command === 'galaxy') {
        goToGalaxy();
      } else if (command === 'solar-system') {
        goToSolarSystem();
      } else if (command === 'reset') {
        resetCamera();
      } else if (command === 'toggle-labels') {
        toggleLabels();
      }
    };

    window.addEventListener(CAMERA_COMMAND_EVENT, handleCameraCommand);
    return () => window.removeEventListener(CAMERA_COMMAND_EVENT, handleCameraCommand);
  }, [goToGalaxy, goToSolarSystem, resetCamera, toggleLabels]);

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
      zoomInBody,
      zoomOutBody,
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
      zoomInBody,
      zoomOutBody,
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
