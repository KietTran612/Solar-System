import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CelestialBodyData } from '@/types';
import { DEFAULT_LOD_CONFIG } from '@/types';
import { useLazyTexture } from '@/hooks/useLazyTexture';
import { calculateRenderScale } from '@/utils/scaleCalculations';

export interface CelestialBodyProps {
  data: CelestialBodyData;
  position: [number, number, number];
  lodLevel: number;
  onSelect?: () => void;
  onFocus?: () => void;
  onHoverStart?: (position: { x: number; y: number }) => void;
  onHoverMove?: (position: { x: number; y: number }) => void;
  onHoverEnd?: () => void;
  scaleFactor?: number;
}

const ATMOSPHERE_COLORS: Record<string, string> = {
  earth: '#77b8ff',
  venus: '#f4d27a',
  mars: '#d77a52',
  jupiter: '#f1c38f',
  saturn: '#ecd89a',
  uranus: '#94eef5',
  neptune: '#5578ff',
};

const GAS_GIANTS = new Set(['jupiter', 'saturn', 'uranus', 'neptune']);
const CLOUD_TEXTURES: Record<string, string> = {
  earth: '/textures/earth_clouds.jpg',
  venus: '/textures/venus_atmosphere.jpg',
};
const SATURN_RING_TEXTURE_URL = '/textures/saturn_ring.png';

const PLANET_TINTS: Record<string, [string, string]> = {
  mercury: ['#7f7468', '#c6b49f'],
  venus: ['#b88435', '#f2d184'],
  earth: ['#1d5fa8', '#5fc17b'],
  mars: ['#8f3f24', '#e19a63'],
  jupiter: ['#b27d4e', '#f0d0a0'],
  saturn: ['#bca56b', '#efe0aa'],
  uranus: ['#6fcad4', '#c2fbff'],
  neptune: ['#1d3f99', '#6486ff'],
  moon: ['#777777', '#c4c4c4'],
};

function getSphereSegments(subdivisions: number, bodyType: CelestialBodyData['type']) {
  const baseSegments = bodyType === 'moon' || bodyType === 'satellite' ? 12 : 24;
  const widthSegments = Math.max(baseSegments, baseSegments + subdivisions * 8);
  return {
    widthSegments,
    heightSegments: Math.max(8, Math.floor(widthSegments / 2)),
  };
}

function createProceduralMap(data: CelestialBodyData) {
  if (typeof document === 'undefined' || data.type === 'star') {
    return null;
  }

  const canvas = document.createElement('canvas');
  const textureWidth = data.type === 'moon' || data.type === 'satellite' ? 256 : 1024;
  canvas.width = textureWidth;
  canvas.height = textureWidth / 2;
  const context = canvas.getContext('2d');

  if (!context) {
    return null;
  }

  const [dark, light] = PLANET_TINTS[data.id] ?? [data.color, '#ffffff'];
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, dark);
  gradient.addColorStop(0.5, light);
  gradient.addColorStop(1, dark);
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (GAS_GIANTS.has(data.id)) {
    for (let y = 0; y < canvas.height; y += 18) {
      const opacity = 0.08 + ((y / 18) % 4) * 0.035;
      context.fillStyle =
        y % 36 === 0 ? `rgba(255,255,255,${opacity})` : `rgba(42,30,22,${opacity})`;
      context.fillRect(0, y, canvas.width, 10 + ((y / 18) % 3) * 5);
    }

    if (data.id === 'jupiter') {
      context.fillStyle = 'rgba(150, 58, 38, 0.56)';
      context.beginPath();
      context.ellipse(canvas.width * 0.68, canvas.height * 0.56, 58, 24, -0.2, 0, Math.PI * 2);
      context.fill();
    }
  } else if (data.id === 'earth') {
    context.fillStyle = 'rgba(36, 126, 68, 0.86)';
    for (let index = 0; index < 18; index += 1) {
      const x = ((index * 211) % canvas.width) + 20;
      const y = 70 + ((index * 83) % (canvas.height - 140));
      context.beginPath();
      context.ellipse(
        x,
        y,
        72 + (index % 4) * 24,
        24 + (index % 3) * 16,
        index * 0.48,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
    context.fillStyle = 'rgba(255,255,255,0.34)';
    for (let index = 0; index < 16; index += 1) {
      context.beginPath();
      context.ellipse(
        (index * 157) % canvas.width,
        45 + ((index * 61) % (canvas.height - 90)),
        88,
        14,
        index * 0.22,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  } else {
    for (let index = 0; index < 140; index += 1) {
      const shade = index % 2 === 0 ? 0 : 255;
      context.fillStyle = `rgba(${shade},${shade},${shade},0.08)`;
      context.beginPath();
      context.arc(
        (index * 97) % canvas.width,
        (index * 53) % canvas.height,
        2 + (index % 17),
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function useOptionalTexture(textureUrl?: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!textureUrl) {
      setTexture(null);
      return undefined;
    }

    let disposed = false;
    const loader = new THREE.TextureLoader();

    loader.load(
      textureUrl,
      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose();
          return;
        }

        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTexture.wrapS = THREE.RepeatWrapping;
        loadedTexture.wrapT = THREE.RepeatWrapping;
        setTexture(loadedTexture);
      },
      undefined,
      () => {
        if (!disposed) {
          setTexture(null);
        }
      },
    );

    return () => {
      disposed = true;
      setTexture((currentTexture) => {
        currentTexture?.dispose();
        return null;
      });
    };
  }, [textureUrl]);

  return texture;
}

export function CelestialBody({
  data,
  position,
  lodLevel,
  onSelect,
  onFocus,
  onHoverStart,
  onHoverMove,
  onHoverEnd,
  scaleFactor = 1,
}: CelestialBodyProps) {
  const rotatingGroupRef = useRef<THREE.Group>(null);
  const { material, texture } = useLazyTexture(data.textureUrl, data.color);
  const cloudTexture = useOptionalTexture(CLOUD_TEXTURES[data.id]);
  const ringTexture = useOptionalTexture(
    data.id === 'saturn' ? SATURN_RING_TEXTURE_URL : undefined,
  );
  const proceduralMap = useMemo(() => createProceduralMap(data), [data]);
  const radius = calculateRenderScale(data.diameter) * scaleFactor;
  const isStar = data.type === 'star';
  const atmosphereColor = ATMOSPHERE_COLORS[data.id];
  const lodConfig =
    DEFAULT_LOD_CONFIG.levels.find((level) => level.level === lodLevel) ??
    DEFAULT_LOD_CONFIG.levels[DEFAULT_LOD_CONFIG.levels.length - 1];

  const { widthSegments, heightSegments } = getSphereSegments(
    lodConfig.geometry.subdivisions,
    data.type,
  );

  const geometry = useMemo(() => {
    return new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  }, [heightSegments, radius, widthSegments]);

  const atmosphereGeometry = useMemo(() => {
    if (!atmosphereColor && !isStar) {
      return null;
    }

    const scale = isStar ? 1.18 : 1.045;
    return new THREE.SphereGeometry(radius * scale, widthSegments, heightSegments);
  }, [atmosphereColor, heightSegments, isStar, radius, widthSegments]);

  const atmosphereMaterial = useMemo(() => {
    if (!atmosphereColor && !isStar) {
      return null;
    }

    return new THREE.MeshBasicMaterial({
      color: isStar ? (data.emissive ?? data.color) : atmosphereColor,
      transparent: true,
      opacity: isStar ? 0.18 : 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
    });
  }, [atmosphereColor, data.color, data.emissive, isStar]);

  const ringGeometry = useMemo(() => {
    if (data.id !== 'saturn') {
      return null;
    }

    return new THREE.RingGeometry(radius * 1.42, radius * 2.28, 128, 8);
  }, [data.id, radius]);

  const ringMaterial = useMemo(() => {
    if (data.id !== 'saturn') {
      return null;
    }

    return new THREE.MeshBasicMaterial({
      color: '#dbc68a',
      map: ringTexture,
      alphaMap: ringTexture,
      transparent: true,
      opacity: ringTexture ? 0.82 : 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, [data.id, ringTexture]);

  const cloudGeometry = useMemo(() => {
    if (!cloudTexture) {
      return null;
    }

    return new THREE.SphereGeometry(radius * 1.018, widthSegments, heightSegments);
  }, [cloudTexture, heightSegments, radius, widthSegments]);

  const cloudMaterial = useMemo(() => {
    if (!cloudTexture) {
      return null;
    }

    return new THREE.MeshBasicMaterial({
      map: cloudTexture,
      transparent: true,
      opacity: data.id === 'venus' ? 0.38 : 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }, [cloudTexture, data.id]);

  useFrame((_, delta) => {
    if (rotatingGroupRef.current) {
      const rotationDirection = data.rotationPeriod < 0 ? -1 : 1;
      rotatingGroupRef.current.rotation.y += delta * 0.15 * rotationDirection;
    }
  });

  const bodyMaterial = useMemo(() => {
    const surfaceMap = texture ?? proceduralMap;
    if (surfaceMap) {
      material.map = surfaceMap;
      material.bumpMap = surfaceMap;
      material.needsUpdate = true;
    }

    material.roughness = GAS_GIANTS.has(data.id) ? 0.72 : 0.92;
    material.metalness = 0;
    material.bumpScale = data.type === 'planet' && !GAS_GIANTS.has(data.id) ? radius * 0.012 : 0;

    if (data.emissive) {
      material.emissive = new THREE.Color(data.emissive);
      material.emissiveIntensity = 1.2;
    }

    return material;
  }, [data.emissive, data.id, data.type, material, proceduralMap, radius, texture]);

  useEffect(() => {
    return () => {
      atmosphereGeometry?.dispose();
      atmosphereMaterial?.dispose();
      cloudGeometry?.dispose();
      cloudMaterial?.dispose();
      proceduralMap?.dispose();
      ringGeometry?.dispose();
      ringMaterial?.dispose();
    };
  }, [
    atmosphereGeometry,
    atmosphereMaterial,
    cloudGeometry,
    cloudMaterial,
    proceduralMap,
    ringGeometry,
    ringMaterial,
  ]);

  return (
    <group position={position} name={data.id}>
      {ringGeometry && ringMaterial && (
        <mesh
          name={`${data.id}-rings`}
          geometry={ringGeometry}
          material={ringMaterial}
          rotation={[Math.PI / 2.65, 0, 0.22]}
        />
      )}
      <group ref={rotatingGroupRef} name={`${data.id}-rotating-body`}>
        <mesh
          name={`${data.id}-surface`}
          geometry={geometry}
          material={bodyMaterial}
          onClick={(event) => {
            event.stopPropagation();
            onSelect?.();
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            onHoverStart?.({ x: event.nativeEvent.clientX, y: event.nativeEvent.clientY });
          }}
          onPointerMove={(event) => {
            onHoverMove?.({ x: event.nativeEvent.clientX, y: event.nativeEvent.clientY });
          }}
          onPointerOut={() => {
            onHoverEnd?.();
          }}
          onDoubleClick={(event) => {
            event.stopPropagation();
            onFocus?.();
          }}
        />
        {atmosphereGeometry && atmosphereMaterial && (
          <mesh
            name={`${data.id}-atmosphere`}
            geometry={atmosphereGeometry}
            material={atmosphereMaterial}
          />
        )}
        {cloudGeometry && cloudMaterial && (
          <mesh name={`${data.id}-clouds`} geometry={cloudGeometry} material={cloudMaterial} />
        )}
      </group>
    </group>
  );
}

export default CelestialBody;
