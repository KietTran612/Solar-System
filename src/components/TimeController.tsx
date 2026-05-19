import { TIME_SPEEDS } from '@/time/timeConstants';
import { formatSimulationTimeUtc } from '@/time/timeFormatting';
import { useSimulationTime } from '@/time/SimulationTimeProvider';
import type { FetchStatus } from '@/types';

interface TimeControllerProps {
  fetchStatus?: FetchStatus;
}

const MIN_SLIDER_LEVEL = -TIME_SPEEDS.length;
const MAX_SLIDER_LEVEL = TIME_SPEEDS.length;

function speedToSliderLevel(speedMultiplier: number): number {
  const magnitude = Math.abs(speedMultiplier);
  const index = TIME_SPEEDS.findIndex((speed) => speed === magnitude);
  const level = index === -1 ? 1 : index + 1;

  return speedMultiplier < 0 ? -level : level;
}

function sliderLevelToSpeed(level: number): number {
  const direction = level < 0 ? -1 : 1;
  const speedIndex = Math.max(0, Math.min(TIME_SPEEDS.length - 1, Math.abs(level) - 1));

  return TIME_SPEEDS[speedIndex] * direction;
}

export function TimeController({ fetchStatus }: TimeControllerProps) {
  const simulationTime = useSimulationTime();
  const formattedTime = formatSimulationTimeUtc(simulationTime.currentTimeUtcMs);
  const speedLabel = `${simulationTime.speedMultiplier.toLocaleString('en-US')}x`;
  const sliderLevel = speedToSliderLevel(simulationTime.speedMultiplier);

  if (simulationTime.isCollapsed) {
    return (
      <div className="time-controller time-controller--collapsed" role="toolbar" aria-label="Time controls">
        <button type="button" aria-label="Mo dieu khien thoi gian" onClick={simulationTime.toggleCollapsed}>
          ^
        </button>
        <output className="time-controller__time" aria-label="Simulation time">
          {formattedTime}
        </output>
      </div>
    );
  }

  return (
    <div className="time-controller" role="toolbar" aria-label="Time controls">
      <button
        type="button"
        aria-label={simulationTime.isPlaying ? 'Tam dung thoi gian' : 'Chay thoi gian'}
        onClick={simulationTime.togglePlayback}
      >
        {simulationTime.isPlaying ? 'Pause' : 'Play'}
      </button>
      <button type="button" aria-label="Tua nguoc" onClick={simulationTime.rewind}>
        Back
      </button>
      <button type="button" aria-label="Tua nhanh" onClick={simulationTime.fastForward}>
        Fast
      </button>
      <label className="time-controller__speed">
        <span>Speed {speedLabel}</span>
        <input
          aria-label="Toc do thoi gian"
          type="range"
          min={MIN_SLIDER_LEVEL}
          max={MAX_SLIDER_LEVEL}
          step={1}
          value={sliderLevel}
          onChange={(event) => {
            const level = Number(event.currentTarget.value);
            simulationTime.setSpeed(sliderLevelToSpeed(level === 0 ? 1 : level));
          }}
        />
      </label>
      <output className="time-controller__time" aria-label="Simulation time">
        {formattedTime}
      </output>
      <button type="button" aria-label="Ve hien tai" onClick={simulationTime.resetToNow}>
        Now
      </button>
      <button type="button" aria-label="Thu gon dieu khien thoi gian" onClick={simulationTime.toggleCollapsed}>
        v
      </button>
      {fetchStatus?.showLoadingIndicator ? (
        <span className="time-controller__status" role="status">
          Loading ephemeris
        </span>
      ) : null}
      {fetchStatus?.usingFallback && fetchStatus.warningMessage ? (
        <span className="time-controller__warning" role="status">
          {fetchStatus.warningMessage}
        </span>
      ) : null}
    </div>
  );
}

export default TimeController;
