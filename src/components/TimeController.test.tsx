import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TimeController } from './TimeController';
import { SimulationTimeProvider } from '@/time/SimulationTimeProvider';

function renderController() {
  return render(
    <SimulationTimeProvider initialTimeUtcMs={Date.UTC(2026, 4, 19, 8, 7, 6)}>
      <TimeController />
    </SimulationTimeProvider>,
  );
}

describe('TimeController', () => {
  it('renders simulation time and toggles playback controls', () => {
    renderController();

    expect(screen.getByLabelText('Simulation time').textContent).toBe('19/05/2026 08:07:06');

    fireEvent.click(screen.getByRole('button', { name: 'Chay thoi gian' }));
    expect(screen.getByRole('button', { name: 'Tam dung thoi gian' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Tua nhanh' }));
    expect(screen.getByText('Speed 10x')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Tua nguoc' }));
    expect(screen.getByText('Speed -10x')).toBeTruthy();
  });

  it('starts playback when the speed slider changes', () => {
    renderController();

    fireEvent.change(screen.getByLabelText('Toc do thoi gian'), { target: { value: '3' } });

    expect(screen.getByText('Speed 100x')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tam dung thoi gian' })).toBeTruthy();
  });

  it('supports reset to now and collapsed view', () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.UTC(2026, 4, 20, 1, 2, 3));
    renderController();

    fireEvent.click(screen.getByRole('button', { name: 'Ve hien tai' }));
    expect(screen.getByLabelText('Simulation time').textContent).toBe('20/05/2026 01:02:03');

    fireEvent.click(screen.getByRole('button', { name: 'Thu gon dieu khien thoi gian' }));
    expect(screen.getByRole('button', { name: 'Mo dieu khien thoi gian' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ve hien tai' })).toBeNull();
  });

  it('renders loading and fallback statuses', () => {
    render(
      <SimulationTimeProvider initialTimeUtcMs={Date.UTC(2026, 4, 19)}>
        <TimeController
          fetchStatus={{
            isLoading: true,
            showLoadingIndicator: true,
            usingFallback: true,
            warningMessage: 'Approximate ephemeris data',
          }}
        />
      </SimulationTimeProvider>,
    );

    expect(screen.getByText('Loading ephemeris')).toBeTruthy();
    expect(screen.getByText('Approximate ephemeris data')).toBeTruthy();
  });
});
