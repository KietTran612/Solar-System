export type FPSCallback = (fps: number) => void;

export class PerformanceMonitor {
  private fpsHistory: number[] = [];
  private lastFrameTime = 0;
  private frameCount = 0;
  private rafId: number | null = null;
  private isMonitoring = false;
  private qualityReduced = false;
  private stableFrameCount = 0;
  private readonly callbacks = new Map<number, FPSCallback>();
  private readonly stableFramesRequired = 180;

  startMonitoring(): void {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stopMonitoring(): void {
    this.isMonitoring = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  getCurrentFPS(): number {
    return this.fpsHistory[this.fpsHistory.length - 1] ?? 0;
  }

  getAverageFPS(windowSize = 60): number {
    const samples = this.fpsHistory.slice(-windowSize);
    if (samples.length === 0) {
      return 0;
    }

    return samples.reduce((total, fps) => total + fps, 0) / samples.length;
  }

  onFPSThresholdCrossed(threshold: number, callback: FPSCallback): void {
    this.callbacks.set(threshold, callback);
  }

  recordFrame(timestamp: number): void {
    const delta = timestamp - this.lastFrameTime;
    this.lastFrameTime = timestamp;

    if (delta <= 0) {
      return;
    }

    this.frameCount += 1;
    const fps = 1000 / delta;
    this.fpsHistory.push(fps);

    if (this.fpsHistory.length > 120) {
      this.fpsHistory.shift();
    }

    const averageFPS = this.getAverageFPS();
    for (const [threshold, callback] of this.callbacks) {
      if (averageFPS <= threshold && !this.qualityReduced) {
        this.qualityReduced = true;
        this.stableFrameCount = 0;
        callback(averageFPS);
      } else if (averageFPS > 30 && this.qualityReduced) {
        this.stableFrameCount += 1;
        if (this.stableFrameCount >= this.stableFramesRequired) {
          this.qualityReduced = false;
          this.stableFrameCount = 0;
        }
      }
    }
  }

  private readonly tick = (timestamp: number): void => {
    if (!this.isMonitoring) {
      return;
    }

    this.recordFrame(timestamp);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
