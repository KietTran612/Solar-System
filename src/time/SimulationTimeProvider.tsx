/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { TIME_SPEEDS } from './timeConstants';
import type { SimulationTimeState, TimestampMs } from '@/types';

interface SimulationTimeContextValue extends SimulationTimeState {
  play: () => void;
  pause: () => void;
  togglePlayback: () => void;
  setSpeed: (speedMultiplier: number) => void;
  fastForward: () => void;
  rewind: () => void;
  resetToNow: () => void;
  setCollapsed: (isCollapsed: boolean) => void;
  toggleCollapsed: () => void;
  setCurrentTimeUtcMs: (timestampMs: TimestampMs) => void;
}

interface SimulationTimeProviderProps {
  children: ReactNode;
  initialTimeUtcMs?: TimestampMs;
}

const SimulationTimeContext = createContext<SimulationTimeContextValue | null>(null);

function normalizeSpeed(speedMultiplier: number): number {
  const direction = Math.sign(speedMultiplier) || 1;
  const magnitude = Math.abs(speedMultiplier);
  const nearestSpeed = TIME_SPEEDS.reduce((nearest, candidate) =>
    Math.abs(candidate - magnitude) < Math.abs(nearest - magnitude) ? candidate : nearest,
  );

  return nearestSpeed * direction;
}

function getNextPositiveSpeed(speedMultiplier: number): number {
  const magnitude = Math.abs(speedMultiplier);
  const currentIndex = TIME_SPEEDS.findIndex((speed) => speed >= magnitude);
  const safeIndex = currentIndex === -1 ? TIME_SPEEDS.length - 1 : currentIndex;
  return TIME_SPEEDS[Math.min(safeIndex + 1, TIME_SPEEDS.length - 1)];
}

function getNextNegativeSpeed(speedMultiplier: number): number {
  const magnitude = Math.abs(speedMultiplier);
  const currentIndex = TIME_SPEEDS.findIndex((speed) => speed >= magnitude);
  const safeIndex = currentIndex === -1 ? TIME_SPEEDS.length - 1 : currentIndex;
  return -TIME_SPEEDS[Math.min(safeIndex, TIME_SPEEDS.length - 1)];
}

export function SimulationTimeProvider({
  children,
  initialTimeUtcMs = Date.now(),
}: SimulationTimeProviderProps) {
  const [state, setState] = useState<SimulationTimeState>({
    currentTimeUtcMs: initialTimeUtcMs,
    speedMultiplier: 1,
    isPlaying: false,
    isCollapsed: false,
  });
  const lastFrameTimeRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!state.isPlaying) {
      lastFrameTimeRef.current = null;
      return undefined;
    }

    const tick = (frameTimeMs: number) => {
      const lastFrameTimeMs = lastFrameTimeRef.current ?? frameTimeMs;
      const deltaRealMs = frameTimeMs - lastFrameTimeMs;
      lastFrameTimeRef.current = frameTimeMs;

      setState((current) => {
        if (!current.isPlaying) {
          return current;
        }

        return {
          ...current,
          currentTimeUtcMs: current.currentTimeUtcMs + deltaRealMs * current.speedMultiplier,
        };
      });

      animationFrameRef.current = requestAnimationFrame(tick);
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      animationFrameRef.current = null;
      lastFrameTimeRef.current = null;
    };
  }, [state.isPlaying]);

  const play = useCallback(() => {
    setState((current) => ({ ...current, isPlaying: true }));
  }, []);

  const pause = useCallback(() => {
    setState((current) => ({ ...current, isPlaying: false }));
  }, []);

  const togglePlayback = useCallback(() => {
    setState((current) => ({ ...current, isPlaying: !current.isPlaying }));
  }, []);

  const setSpeed = useCallback((speedMultiplier: number) => {
    setState((current) => ({
      ...current,
      speedMultiplier: normalizeSpeed(speedMultiplier),
      isPlaying: true,
    }));
  }, []);

  const fastForward = useCallback(() => {
    setState((current) => ({
      ...current,
      speedMultiplier: getNextPositiveSpeed(current.speedMultiplier),
      isPlaying: true,
    }));
  }, []);

  const rewind = useCallback(() => {
    setState((current) => ({
      ...current,
      speedMultiplier: getNextNegativeSpeed(current.speedMultiplier),
      isPlaying: true,
    }));
  }, []);

  const resetToNow = useCallback(() => {
    setState((current) => ({
      ...current,
      currentTimeUtcMs: Date.now(),
      speedMultiplier: 1,
    }));
  }, []);

  const setCollapsed = useCallback((isCollapsed: boolean) => {
    setState((current) => ({ ...current, isCollapsed }));
  }, []);

  const toggleCollapsed = useCallback(() => {
    setState((current) => ({ ...current, isCollapsed: !current.isCollapsed }));
  }, []);

  const setCurrentTimeUtcMs = useCallback((timestampMs: TimestampMs) => {
    setState((current) => ({ ...current, currentTimeUtcMs: timestampMs }));
  }, []);

  const value = useMemo<SimulationTimeContextValue>(
    () => ({
      ...state,
      play,
      pause,
      togglePlayback,
      setSpeed,
      fastForward,
      rewind,
      resetToNow,
      setCollapsed,
      toggleCollapsed,
      setCurrentTimeUtcMs,
    }),
    [
      fastForward,
      pause,
      play,
      resetToNow,
      rewind,
      setCollapsed,
      setCurrentTimeUtcMs,
      setSpeed,
      state,
      toggleCollapsed,
      togglePlayback,
    ],
  );

  return <SimulationTimeContext.Provider value={value}>{children}</SimulationTimeContext.Provider>;
}

export function useSimulationTime(): SimulationTimeContextValue {
  const value = useContext(SimulationTimeContext);

  if (!value) {
    throw new Error('useSimulationTime must be used within SimulationTimeProvider');
  }

  return value;
}
