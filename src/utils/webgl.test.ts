import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkWebGLSupport } from './webgl';

describe('checkWebGLSupport', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns WebGL2 support when a WebGL2 context is available', () => {
    const webgl2Context = {
      getExtension: vi.fn(() => ({ UNMASKED_RENDERER_WEBGL: 37446 })),
      getParameter: vi.fn(() => 'Mock WebGL2 GPU'),
    };

    vi.spyOn(document, 'createElement').mockReturnValue({
      getContext: vi.fn((contextId: string) => (contextId === 'webgl2' ? webgl2Context : null)),
    } as unknown as HTMLCanvasElement);

    expect(checkWebGLSupport()).toEqual({
      supported: true,
      version: 2,
      renderer: 'Mock WebGL2 GPU',
    });
  });

  it('returns unsupported when no WebGL context is available', () => {
    vi.spyOn(document, 'createElement').mockReturnValue({
      getContext: vi.fn(() => null),
    } as unknown as HTMLCanvasElement);

    expect(checkWebGLSupport()).toEqual({
      supported: false,
      version: null,
      renderer: null,
    });
  });

  it('returns unsupported when canvas creation fails', () => {
    vi.spyOn(document, 'createElement').mockImplementation(() => {
      throw new Error('canvas unavailable');
    });

    expect(checkWebGLSupport()).toEqual({
      supported: false,
      version: null,
      renderer: null,
    });
  });
});
