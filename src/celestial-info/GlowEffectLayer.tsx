import { useMemo } from 'react';
import * as THREE from 'three';
import { useCelestialBodyInfo } from '@/hooks/useCelestialBodyInfo';
import { useSceneContext } from '@/components/SceneRenderer/SceneContext';

export function GlowEffectLayer() {
  const { selectedId } = useCelestialBodyInfo();
  const sceneContext = useSceneContext();

  const selectedBody = useMemo(
    () => sceneContext.getCameraBodyRefs().find((body) => body.id === selectedId),
    [sceneContext, selectedId],
  );

  if (!selectedId) {
    return null;
  }

  if (selectedId === 'milky-way') {
    return (
      <mesh name="milky-way-glow">
        <sphereGeometry args={[1300, 48, 24]} />
        <meshBasicMaterial color="#f8d66d" transparent opacity={0.06} side={THREE.BackSide} />
      </mesh>
    );
  }

  if (!selectedBody) {
    return null;
  }

  return (
    <mesh name={`${selectedBody.id}-glow`} position={selectedBody.position}>
      <sphereGeometry args={[Math.max(selectedBody.radius * 1.35, selectedBody.radius + 0.8), 32, 16]} />
      <meshBasicMaterial color="#ffd86b" transparent opacity={0.32} depthWrite={false} />
    </mesh>
  );
}
