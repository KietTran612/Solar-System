import { SCALE_NOTE } from '@/celestial-info/constants';
import { formatBodyType } from '@/celestial-info/infoFormatters';
import { mapInfoTargetToFields } from '@/celestial-info/infoMappers';
import {
  CAMERA_ZOOM_BODY_EVENT,
  type CameraZoomBodyEventDetail,
} from '@/camera/CameraControlsProvider';
import { useCelestialBodyInfo } from '@/hooks/useCelestialBodyInfo';

export function InfoPanel() {
  const { selectedData, clearSelection } = useCelestialBodyInfo();

  if (!selectedData) {
    return null;
  }

  const rows = mapInfoTargetToFields(selectedData);
  const canZoomSelectedBody = selectedData.type !== 'galaxy';
  const selectedName = selectedData.name ?? selectedData.id;
  const dispatchZoomBody = (direction: CameraZoomBodyEventDetail['direction']) => {
    window.dispatchEvent(
      new CustomEvent<CameraZoomBodyEventDetail>(CAMERA_ZOOM_BODY_EVENT, {
        detail: { bodyId: selectedData.id, direction },
      }),
    );
  };

  return (
    <aside
      className="info-panel"
      aria-label="Celestial body information"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <header className="info-panel__header">
        <div>
          <p className="info-panel__type">{formatBodyType(selectedData.type)}</p>
          <h2>{selectedData.name || 'Khong co du lieu'}</h2>
        </div>
        <div className="info-panel__actions" aria-label="Camera actions">
          {canZoomSelectedBody && (
            <>
              <button
                className="info-panel__action"
                type="button"
                aria-label={`Zoom in ${selectedName}`}
                onClick={() => dispatchZoomBody('in')}
              >
                +
              </button>
              <button
                className="info-panel__action"
                type="button"
                aria-label={`Zoom out ${selectedName}`}
                onClick={() => dispatchZoomBody('out')}
              >
                -
              </button>
            </>
          )}
          <button
            className="info-panel__close"
            type="button"
            aria-label="Close"
            onClick={clearSelection}
          >
            x
          </button>
        </div>
      </header>
      <div className="info-panel__body">
        <dl>
          {rows.map((row) => (
            <div className="info-panel__row" key={row.key}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <footer className="info-panel__note">{SCALE_NOTE}</footer>
    </aside>
  );
}
