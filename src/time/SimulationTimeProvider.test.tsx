import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SimulationTimeProvider, useSimulationTime } from './SimulationTimeProvider';

function SimulationTimeProbe() {
  const simulationTime = useSimulationTime();

  return (
    <output
      aria-label="simulation time state"
      data-time={simulationTime.currentTimeUtcMs}
      data-speed={simulationTime.speedMultiplier}
      data-playing={String(simulationTime.isPlaying)}
      data-collapsed={String(simulationTime.isCollapsed)}
    >
      <button type="button" onClick={simulationTime.play}>
        Play
      </button>
      <button type="button" onClick={simulationTime.pause}>
        Pause
      </button>
      <button type="button" onClick={simulationTime.fastForward}>
        Fast
      </button>
      <button type="button" onClick={simulationTime.rewind}>
        Rewind
      </button>
      <button type="button" onClick={simulationTime.resetToNow}>
        Now
      </button>
      <button type="button" onClick={simulationTime.toggleCollapsed}>
        Collapse
      </button>
    </output>
  );
}

describe('SimulationTimeProvider', () => {
  const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
  const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
  let animationFrameCallback: FrameRequestCallback | null = null;

  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(5_000);
    animationFrameCallback = null;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      animationFrameCallback = callback;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('requestAnimationFrame', originalRequestAnimationFrame);
    vi.stubGlobal('cancelAnimationFrame', originalCancelAnimationFrame);
  });

  it('advances simulation time by frame delta and current speed', () => {
    render(
      <SimulationTimeProvider initialTimeUtcMs={1_000}>
        <SimulationTimeProbe />
      </SimulationTimeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));

    act(() => {
      animationFrameCallback?.(100);
      animationFrameCallback?.(116);
    });

    expect(screen.getByLabelText('simulation time state').getAttribute('data-time')).toBe('1016');
  });

  it('supports fast-forward, rewind, pause, reset and collapse actions', () => {
    render(
      <SimulationTimeProvider initialTimeUtcMs={1_000}>
        <SimulationTimeProbe />
      </SimulationTimeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Fast' }));
    expect(screen.getByLabelText('simulation time state').getAttribute('data-speed')).toBe('10');
    expect(screen.getByLabelText('simulation time state').getAttribute('data-playing')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Rewind' }));
    expect(screen.getByLabelText('simulation time state').getAttribute('data-speed')).toBe('-10');

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByLabelText('simulation time state').getAttribute('data-playing')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    expect(screen.getByLabelText('simulation time state').getAttribute('data-time')).toBe('5000');
    expect(screen.getByLabelText('simulation time state').getAttribute('data-speed')).toBe('1');

    fireEvent.click(screen.getByRole('button', { name: 'Collapse' }));
    expect(screen.getByLabelText('simulation time state').getAttribute('data-collapsed')).toBe('true');
  });
});
