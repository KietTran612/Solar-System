import { mapInfoTargetToFields } from '@/celestial-info/infoMappers';
import { SCALE_NOTE } from '@/celestial-info/constants';
import { useCelestialBodyInfo } from '@/hooks/useCelestialBodyInfo';
import { formatBodyType } from '@/celestial-info/infoFormatters';

export function InfoPanel() {
  const { selectedData, clearSelection } = useCelestialBodyInfo();

  if (!selectedData) {
    return null;
  }

  const rows = mapInfoTargetToFields(selectedData);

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
          <h2>{selectedData.name || 'Không có dữ liệu'}</h2>
        </div>
        <button className="info-panel__close" type="button" aria-label="Close" onClick={clearSelection}>
          ×
        </button>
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
