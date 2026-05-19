import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const projectRoot = process.cwd();

describe('project setup smoke checks', () => {
  it('declares required 3D dependencies', () => {
    const packageJson = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8'));

    expect(packageJson.dependencies).toHaveProperty('three');
    expect(packageJson.dependencies).toHaveProperty('@react-three/fiber');
    expect(packageJson.dependencies).toHaveProperty('@react-three/drei');
    expect(packageJson.devDependencies).toHaveProperty('@types/three');
  });

  it('contains the standard source directories', () => {
    for (const directory of ['components', 'hooks', 'data', 'utils', 'types', 'shaders']) {
      expect(existsSync(join(projectRoot, 'src', directory))).toBe(true);
    }
  });

  it('defines dark theme and fullscreen root CSS rules', () => {
    const css = readFileSync(join(projectRoot, 'src', 'index.css'), 'utf8');

    expect(css).toContain('--color-bg: #000000');
    expect(css).toContain('--color-text: #ffffff');
    expect(css).toContain('--color-accent: #4a9eff');
    expect(css).toContain('box-sizing: border-box');
    expect(css).toContain('#scene-root');
    expect(css).toContain('overflow: hidden');
  });
});
