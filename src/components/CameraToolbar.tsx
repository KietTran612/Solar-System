import { useState } from 'react';
import { CAMERA_COMMAND_EVENT, type CameraCommand } from '@/camera/CameraControlsProvider';
import { useCelestialBodyInfo } from '@/hooks/useCelestialBodyInfo';

function dispatchCameraCommand(command: CameraCommand) {
  window.dispatchEvent(new CustomEvent<CameraCommand>(CAMERA_COMMAND_EVENT, { detail: command }));
}

export function CameraToolbar() {
  const { viewMode } = useCelestialBodyInfo();
  const [labelsEnabled, setLabelsEnabled] = useState(true);

  const handleToggleLabels = () => {
    setLabelsEnabled((enabled) => !enabled);
    dispatchCameraCommand('toggle-labels');
  };

  return (
    <div
      className="camera-toolbar"
      role="toolbar"
      aria-label="Camera controls"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <div className="camera-toolbar__status" aria-live="polite">
        {viewMode}
      </div>
      <button
        type="button"
        aria-label="Xem Thien Ha"
        disabled={viewMode === 'Galaxy'}
        onClick={() => dispatchCameraCommand('galaxy')}
      >
        Xem Thien Ha
      </button>
      <button
        type="button"
        aria-label="Xem He Mat Troi"
        disabled={viewMode === 'SolarSystem'}
        onClick={() => dispatchCameraCommand('solar-system')}
      >
        Xem He Mat Troi
      </button>
      <button
        type="button"
        aria-label="Reset Camera"
        onClick={() => dispatchCameraCommand('reset')}
      >
        Reset Camera
      </button>
      <button
        type="button"
        aria-label={labelsEnabled ? 'An nhan' : 'Hien nhan'}
        aria-pressed={labelsEnabled}
        onClick={handleToggleLabels}
      >
        {labelsEnabled ? 'An nhan' : 'Hien nhan'}
      </button>
    </div>
  );
}

export default CameraToolbar;
