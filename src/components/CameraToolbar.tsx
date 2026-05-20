import { Html } from '@react-three/drei';
import { useCameraControls } from '@/hooks/useCameraControls';

export function CameraToolbar() {
  const {
    viewMode,
    labelsEnabled,
    isAnimating,
    goToGalaxy,
    goToSolarSystem,
    resetCamera,
    toggleLabels,
  } = useCameraControls();

  return (
    <Html fullscreen prepend style={{ pointerEvents: 'none' }}>
      <div className="camera-toolbar" role="toolbar" aria-label="Camera controls">
        <div className="camera-toolbar__status" aria-live="polite">
          {viewMode}
          {isAnimating ? ' - Dang di chuyen' : ''}
        </div>
        <button
          type="button"
          aria-label="Xem Thien Ha"
          disabled={viewMode === 'Galaxy' && !isAnimating}
          onClick={goToGalaxy}
        >
          Xem Thien Ha
        </button>
        <button
          type="button"
          aria-label="Xem He Mat Troi"
          disabled={viewMode === 'SolarSystem' && !isAnimating}
          onClick={goToSolarSystem}
        >
          Xem He Mat Troi
        </button>
        <button type="button" aria-label="Reset Camera" onClick={resetCamera}>
          Reset Camera
        </button>
        <button
          type="button"
          aria-label={labelsEnabled ? 'An nhan' : 'Hien nhan'}
          aria-pressed={labelsEnabled}
          onClick={toggleLabels}
        >
          {labelsEnabled ? 'An nhan' : 'Hien nhan'}
        </button>
      </div>
    </Html>
  );
}

export default CameraToolbar;
