import { Component, type ErrorInfo, type ReactNode } from 'react';

interface SceneErrorBoundaryProps {
  children: ReactNode;
}

interface SceneErrorBoundaryState {
  error: Error | null;
}

export class SceneErrorBoundary extends Component<
  SceneErrorBoundaryProps,
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = {
    error: null,
  };

  static getDerivedStateFromError(error: Error): SceneErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Scene renderer failed', error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <section className="scene-error" role="alert">
          <h1>Không thể khởi tạo Scene 3D</h1>
          <p>{this.state.error.message}</p>
          <button type="button" onClick={() => window.location.reload()}>
            Thử lại
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}
