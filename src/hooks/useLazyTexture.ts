import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

export interface LazyTextureResult {
  material: THREE.MeshStandardMaterial;
  loading: boolean;
  texture: THREE.Texture | null;
}

export function useLazyTexture(textureUrl: string, placeholderColor: string): LazyTextureResult {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;
    const loader = new THREE.TextureLoader();

    setLoading(true);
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
        setLoading(false);
      },
      undefined,
      (error) => {
        console.error(`Failed to load texture: ${textureUrl}`, error);
        if (!disposed) {
          setLoading(false);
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

  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: texture ? '#ffffff' : placeholderColor,
      map: texture,
      bumpMap: texture,
      bumpScale: texture ? 0.035 : 0,
      roughness: 0.85,
      metalness: 0.05,
    });
  }, [placeholderColor, texture]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return { material, loading, texture };
}
