import { useEffect, useState } from 'react';
import type { WebGLCheckResult } from '../types';
import { checkWebGLSupport } from '../utils/webgl';

export function useWebGL(): WebGLCheckResult | null {
  const [result, setResult] = useState<WebGLCheckResult | null>(null);

  useEffect(() => {
    setResult(checkWebGLSupport());
  }, []);

  return result;
}
