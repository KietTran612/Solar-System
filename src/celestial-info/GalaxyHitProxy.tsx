import { useCelestialBodyInfo } from '@/hooks/useCelestialBodyInfo';

export function GalaxyHitProxy() {
  const { viewMode, selectBody, startHover, moveHover, endHover } = useCelestialBodyInfo();

  if (viewMode !== 'Galaxy') {
    return null;
  }

  return (
    <mesh
      name="milky-way-hit-proxy"
      onClick={(event) => {
        event.stopPropagation();
        selectBody('milky-way');
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        startHover('milky-way', { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY });
      }}
      onPointerMove={(event) => {
        moveHover({ x: event.nativeEvent.clientX, y: event.nativeEvent.clientY });
      }}
      onPointerOut={() => endHover('milky-way')}
    >
      <sphereGeometry args={[1200, 24, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}
