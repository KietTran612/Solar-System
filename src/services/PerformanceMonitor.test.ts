import { describe, expect, it, vi } from 'vitest';
import { PerformanceMonitor } from './PerformanceMonitor';

describe('PerformanceMonitor', () => {
  it('calculates current and average FPS from recorded frames', () => {
    const monitor = new PerformanceMonitor();

    monitor.recordFrame(0);
    monitor.recordFrame(50);
    monitor.recordFrame(100);

    expect(Math.round(monitor.getCurrentFPS())).toBe(20);
    expect(Math.round(monitor.getAverageFPS())).toBe(20);
  });

  it('triggers threshold callback once until quality is allowed to stabilize', () => {
    const monitor = new PerformanceMonitor();
    const callback = vi.fn();
    monitor.onFPSThresholdCrossed(20, callback);

    monitor.recordFrame(1000);
    monitor.recordFrame(1100);
    monitor.recordFrame(1200);

    expect(callback).toHaveBeenCalledTimes(1);
  });
});
