import { useEffect, useRef } from 'react';
import type { ElementRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { MOUSE, TOUCH, Vector3 } from 'three';
import {
  createCameraAnimation,
  isCameraAnimationComplete,
  sampleCameraAnimation,
  type CameraAnimation,
} from './cameraAnimation';
import { MAX_ZOOM_DISTANCE, MIN_ZOOM_DISTANCE } from './cameraConstants';
import { useCameraControlsContext } from './CameraControlsProvider';

export function CameraRig() {
  const { camera } = useThree();
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);
  const activeAnimationRef = useRef<CameraAnimation | null>(null);
  const activeRequestIdRef = useRef<number | null>(null);
  const { animationRequest, completeAnimation, isAnimating, setZoomDistance, updateCurrentPose } =
    useCameraControlsContext();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !animationRequest) {
      return;
    }

    const from = {
      position: camera.position.toArray(),
      target: controls.target.toArray(),
    };

    activeAnimationRef.current = createCameraAnimation(
      from,
      animationRequest.targetPose,
      animationRequest.durationMs,
      performance.now(),
    );
    activeRequestIdRef.current = animationRequest.id;
  }, [animationRequest, camera]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) {
      return;
    }

    const animation = activeAnimationRef.current;
    if (animation && activeRequestIdRef.current !== null) {
      const now = performance.now();
      const pose = sampleCameraAnimation(animation, now);
      camera.position.set(...pose.position);
      controls.target.set(...pose.target);
      controls.update();

      if (isCameraAnimationComplete(animation, now)) {
        activeAnimationRef.current = null;
        const completedRequestId = activeRequestIdRef.current;
        activeRequestIdRef.current = null;
        completeAnimation(completedRequestId);
      }
    } else {
      controls.update();
    }

    const target = new Vector3().copy(controls.target);
    setZoomDistance(camera.position.distanceTo(target));
    updateCurrentPose({
      position: camera.position.toArray(),
      target: target.toArray(),
    });
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={!isAnimating}
      enableZoom
      enableRotate
      enablePan
      minDistance={MIN_ZOOM_DISTANCE}
      maxDistance={MAX_ZOOM_DISTANCE}
      mouseButtons={{
        LEFT: MOUSE.ROTATE,
        MIDDLE: MOUSE.DOLLY,
        RIGHT: MOUSE.PAN,
      }}
      touches={{
        ONE: TOUCH.ROTATE,
        TWO: TOUCH.DOLLY_PAN,
      }}
      dampingFactor={0.08}
      enableDamping
      makeDefault
    />
  );
}
