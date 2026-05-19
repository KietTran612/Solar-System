import { useCelestialBodyInfo } from '@/hooks/useCelestialBodyInfo';

export function Tooltip() {
  const { tooltipVisible, tooltipScreenPosition, tooltipLabel } = useCelestialBodyInfo();

  if (!tooltipVisible || !tooltipScreenPosition || !tooltipLabel) {
    return null;
  }

  return (
    <div
      className="celestial-tooltip"
      role="tooltip"
      style={{
        left: tooltipScreenPosition.x,
        top: tooltipScreenPosition.y,
      }}
    >
      {tooltipLabel}
    </div>
  );
}
