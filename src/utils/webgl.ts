import type { WebGLCheckResult } from '../types';

export function checkWebGLSupport(): WebGLCheckResult {
  try {
    const canvas = document.createElement('canvas');

    const gl2 = canvas.getContext('webgl2');
    if (gl2) {
      const debugInfo = gl2.getExtension('WEBGL_debug_renderer_info');
      const renderer = debugInfo
        ? String(gl2.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
        : null;

      return { supported: true, version: 2, renderer };
    }

    const gl1 = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (gl1) {
      const glContext = gl1 as WebGLRenderingContext;
      const debugInfo = glContext.getExtension('WEBGL_debug_renderer_info');
      const renderer = debugInfo
        ? String(glContext.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
        : null;

      return { supported: true, version: 1, renderer };
    }

    return { supported: false, version: null, renderer: null };
  } catch {
    return { supported: false, version: null, renderer: null };
  }
}
