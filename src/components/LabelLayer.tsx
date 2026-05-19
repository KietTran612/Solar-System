import { Html } from '@react-three/drei';
import { getLabelPriority, shouldShowLabel } from '@/camera/labelRules';
import { useCameraControlsContext } from '@/camera/CameraControlsProvider';

const MAX_VISIBLE_LABELS = 12;

export function LabelLayer() {
  const { bodies, zoomDistance, labelsEnabled, focusedBodyId, selectedBodyId } =
    useCameraControlsContext();

  const labels = bodies
    .filter((body) => shouldShowLabel({ body, zoomDistance, labelsEnabled }))
    .map((body) => ({
      body,
      priority: getLabelPriority(body, selectedBodyId, focusedBodyId),
    }))
    .sort((first, second) => second.priority - first.priority)
    .slice(0, MAX_VISIBLE_LABELS);

  return (
    <>
      {labels.map(({ body }) => (
        <Html
          key={body.id}
          position={body.position}
          center
          distanceFactor={12}
          occlude
          className="body-label"
        >
          <span>{body.name}</span>
        </Html>
      ))}
    </>
  );
}

export default LabelLayer;
