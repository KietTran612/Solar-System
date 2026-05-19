import { WebGLFallback } from './components/WebGLFallback';
import { SceneRenderer } from './components/SceneRenderer';
import { useWebGL } from './hooks/useWebGL';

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
      <SceneRenderer />
    </div>
  );
}

export default App;
