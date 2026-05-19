export interface WebGLCheckResult {
  supported: boolean;
  version: 1 | 2 | null;
  renderer: string | null;
}

export interface WebGLFallbackProps {
  checkResult: WebGLCheckResult;
}

export interface AppConfig {
  isDev: boolean;
  basePath: string;
}

export * from './CelestialBody';
export * from './camera';
export * from './celestialInfo';
export * from './LODConfiguration';
export * from './PerformanceMetrics';
export * from './SceneState';
export * from './timeTravel';
