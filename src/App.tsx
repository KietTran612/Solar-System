import { WebGLFallback } from './components/WebGLFallback';
import { SceneRenderer } from './components/SceneRenderer';
import { TimeController } from './components/TimeController';
import { useWebGL } from './hooks/useWebGL';
import { SimulationTimeProvider } from './time/SimulationTimeProvider';

function App() {
  const webglResult = useWebGL();

  if (webglResult === null) {
    return null;
  }

  if (!webglResult.supported) {
    return <WebGLFallback checkResult={webglResult} />;
  }

  return (
    <div id="scene-root" aria-label="Solar System scene root">
      <SimulationTimeProvider>
        <SceneRenderer />
        <TimeController />
      </SimulationTimeProvider>
    </div>
  );
}

export default App;
