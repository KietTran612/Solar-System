import * as THREE from 'three';

export interface AdaptiveParticleSystem {
  points: THREE.Points;
  particleCount: number;
  maxParticleCount: number;
}

export class AdaptivePerformanceSystem {
  private qualityReduced = false;

  constructor(private readonly systems: AdaptiveParticleSystem[]) {}

  handleFPS(fps: number): void {
    if (fps <= 20) {
      this.reduceQuality();
    }
  }

  reduceQuality(): void {
    if (this.qualityReduced) {
      return;
    }

    for (const system of this.systems) {
      this.reduceParticleSystem(system);
    }

    this.qualityReduced = true;
  }

  hasReducedQuality(): boolean {
    return this.qualityReduced;
  }

  private reduceParticleSystem(system: AdaptiveParticleSystem): void {
    const newCount = Math.floor(system.maxParticleCount * 0.5);
    const geometry = system.points.geometry;
    const position = geometry.getAttribute('position');
    const color = geometry.getAttribute('color');
    const size = geometry.getAttribute('size');

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(position.array.slice(0, newCount * 3) as Float32Array, 3),
    );

    if (color) {
      geometry.setAttribute(
        'color',
        new THREE.BufferAttribute(color.array.slice(0, newCount * 3) as Float32Array, 3),
      );
    }

    if (size) {
      geometry.setAttribute(
        'size',
        new THREE.BufferAttribute(size.array.slice(0, newCount) as Float32Array, 1),
      );
    }

    system.particleCount = newCount;
  }
}
