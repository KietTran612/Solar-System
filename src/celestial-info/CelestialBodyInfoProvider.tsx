/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  CelestialBodyInfoActions,
  CelestialBodyInfoState,
  InfoTargetData,
  ScreenPosition,
  ViewMode,
} from '@/types';
import { TOOLTIP_DELAY_MS } from './constants';

interface CelestialBodyInfoContextValue extends CelestialBodyInfoState, CelestialBodyInfoActions {
  selectedData: InfoTargetData | null;
  tooltipLabel: string | null;
  getInfoTargetData: (id: string) => InfoTargetData | null;
}

interface CelestialBodyInfoProviderProps {
  children: React.ReactNode;
  viewMode: ViewMode;
  getInfoTargetData: (id: string) => InfoTargetData | null;
  onSelectedBodyChange?: (id: string | null) => void;
}

const CelestialBodyInfoContext = createContext<CelestialBodyInfoContextValue | null>(null);

export function CelestialBodyInfoProvider({
  children,
  viewMode,
  getInfoTargetData,
  onSelectedBodyChange,
}: CelestialBodyInfoProviderProps) {
  const [currentViewMode, setCurrentViewMode] = useState<ViewMode>(viewMode);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [tooltipScreenPosition, setTooltipScreenPosition] = useState<ScreenPosition | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTooltipTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const selectedData = useMemo(
    () => (selectedId ? getInfoTargetData(selectedId) : null),
    [getInfoTargetData, selectedId],
  );

  const tooltipData = useMemo(
    () => (hoveredId ? getInfoTargetData(hoveredId) : null),
    [getInfoTargetData, hoveredId],
  );

  const tooltipLabel =
    tooltipData?.name && tooltipData.name.trim().length > 0 ? tooltipData.name.trim() : null;

  const selectBody = useCallback(
    (id: string) => {
      clearTooltipTimer();
      setTooltipVisible(false);
      setHoveredId(null);
      setTooltipScreenPosition(null);

      if (!getInfoTargetData(id)) {
        if (import.meta.env.DEV) {
          console.warn(`No celestial info data found for "${id}"`);
        }
        return;
      }

      setSelectedId(id);
      onSelectedBodyChange?.(id);
    },
    [clearTooltipTimer, getInfoTargetData, onSelectedBodyChange],
  );

  const clearSelection = useCallback(() => {
    setSelectedId(null);
    onSelectedBodyChange?.(null);
  }, [onSelectedBodyChange]);

  const startHover = useCallback(
    (id: string, screenPosition: ScreenPosition) => {
      clearTooltipTimer();
      setHoveredId(id);
      setTooltipVisible(false);
      setTooltipScreenPosition(screenPosition);

      const target = getInfoTargetData(id);
      if (!target?.name?.trim()) {
        return;
      }

      timerRef.current = window.setTimeout(() => {
        setTooltipVisible(true);
        timerRef.current = null;
      }, TOOLTIP_DELAY_MS);
    },
    [clearTooltipTimer, getInfoTargetData],
  );

  const moveHover = useCallback((screenPosition: ScreenPosition) => {
    setTooltipScreenPosition(screenPosition);
  }, []);

  const endHover = useCallback(
    (id?: string) => {
      clearTooltipTimer();
      setHoveredId((currentId) => (id && currentId !== id ? currentId : null));
      setTooltipVisible(false);
      setTooltipScreenPosition(null);
    },
    [clearTooltipTimer],
  );

  useEffect(() => clearTooltipTimer, [clearTooltipTimer]);
  useEffect(() => setCurrentViewMode(viewMode), [viewMode]);

  const value = useMemo<CelestialBodyInfoContextValue>(
    () => ({
      selectedId,
      hoveredId,
      tooltipVisible,
      tooltipScreenPosition,
      viewMode: currentViewMode,
      selectedData,
      tooltipLabel,
      getInfoTargetData,
      selectBody,
      clearSelection,
      startHover,
      moveHover,
      endHover,
      setViewMode: setCurrentViewMode,
    }),
    [
      clearSelection,
      currentViewMode,
      endHover,
      getInfoTargetData,
      hoveredId,
      moveHover,
      selectedData,
      selectedId,
      selectBody,
      startHover,
      tooltipLabel,
      tooltipScreenPosition,
      tooltipVisible,
    ],
  );

  return (
    <CelestialBodyInfoContext.Provider value={value}>{children}</CelestialBodyInfoContext.Provider>
  );
}

export function useCelestialBodyInfoContext(): CelestialBodyInfoContextValue {
  const context = useContext(CelestialBodyInfoContext);
  if (!context) {
    throw new Error('useCelestialBodyInfo must be used within CelestialBodyInfoProvider');
  }
  return context;
}
