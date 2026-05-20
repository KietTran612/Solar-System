import { CameraToolbar } from './CameraToolbar';
import { FpsCounter } from './FpsCounter';
import { InfoPanel } from './InfoPanel';
import { Tooltip } from './Tooltip';

export function InfoOverlayRoot({ currentFPS }: { currentFPS: number }) {
  return (
    <div className="info-overlay-root" aria-live="polite">
      <CameraToolbar />
      <FpsCounter fps={currentFPS} />
      <InfoPanel />
      <Tooltip />
    </div>
  );
}
