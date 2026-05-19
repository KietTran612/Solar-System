# Design Document: Project Setup

## Overview

Spec này thiết kế nền tảng kỹ thuật cho dự án **Solar System & Galaxy Simulator** — một ứng dụng web mô phỏng hệ mặt trời và thiên hà sử dụng React Three Fiber. Design bao gồm:

- Khởi tạo project Vite + React + TypeScript
- Cấu trúc thư mục chuẩn hóa
- Cấu hình toolchain (TypeScript strict, ESLint, Prettier)
- WebGL detection flow với fallback UI
- Root shell để `scene-renderer` sở hữu Canvas fullscreen
- Dark theme CSS baseline
- Cấu hình môi trường development và production

Toàn bộ các spec tiếp theo (`scene-renderer`, `camera-controls`, `celestial-body-info`, `time-travel-data`) đều phụ thuộc vào nền tảng này.

---

## Architecture

### High-Level Architecture

```mermaid
graph TD
    A[Vite Dev Server / Build] --> B[index.html]
    B --> C[main.tsx - Entry Point]
    C --> D[App.tsx]
    D --> E{WebGL Supported?}
    E -->|Yes| F[SceneRenderer Placeholder]
    E -->|No| G[WebGLFallback Component]
    F --> H[Scene Graph - future scene-renderer spec]
    G --> I[Error Message UI]

    subgraph "Build Pipeline"
        J[TypeScript Compiler] --> K[ESLint Check]
        K --> L[Vite Bundler]
        L --> M[Code Splitting]
        M --> N[Compression Plugin - gzip/brotli]
    end

    subgraph "Dev Tools"
        O[HMR - Hot Module Replacement]
        P[PerformanceMonitor - future scene-renderer spec]
    end
```

### Luồng Khởi Động Ứng Dụng

```mermaid
sequenceDiagram
    participant Browser
    participant Vite
    participant Main as main.tsx
    participant App as App.tsx
    participant WebGL as WebGL Detector
    participant Scene as SceneRenderer

    Browser->>Vite: Request index.html
    Vite->>Browser: Serve HTML + JS bundle
    Browser->>Main: Execute main.tsx
    Main->>App: Render <App />
    App->>WebGL: checkWebGLSupport()
    alt WebGL supported
        WebGL-->>App: true
        App->>Scene: Render scene-renderer entry when implemented
    else WebGL not supported
        WebGL-->>App: false
        App->>Browser: Render <WebGLFallback />
    end
```

---

## Components and Interfaces

### Component Tree

```
<React.StrictMode>
  └── <App>
      ├── [WebGL supported] → <SceneRenderer> (future spec)
      └── [WebGL not supported] → <WebGLFallback>
```

### Interface Definitions

```typescript
// src/types/index.ts

/** Kết quả kiểm tra WebGL */
export interface WebGLCheckResult {
  supported: boolean;
  version: 1 | 2 | null;
  renderer: string | null;
}

/** Props cho WebGLFallback component */
export interface WebGLFallbackProps {
  checkResult: WebGLCheckResult;
}

/** Environment configuration */
export interface AppConfig {
  isDev: boolean;
  basePath: string;
}
```

### Core Components

| Component | File | Responsibility |
|-----------|------|----------------|
| `App` | `src/App.tsx` | Root component, WebGL check orchestration |
| `WebGLFallback` | `src/components/WebGLFallback.tsx` | Hiển thị lỗi khi không có WebGL |
| `useWebGL` | `src/hooks/useWebGL.ts` | Custom hook kiểm tra WebGL support |
| `checkWebGLSupport` | `src/utils/webgl.ts` | Pure function kiểm tra WebGL |

---

## Data Models

### Environment Variables

```typescript
// Vite environment variables (import.meta.env)
interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string;
  readonly MODE: 'development' | 'production';
  readonly DEV: boolean;
  readonly PROD: boolean;
}
```

### CSS Custom Properties

```css
:root {
  --color-bg: #000000;
  --color-text: #ffffff;
  --color-accent: #4a9eff;
  --color-error: #ff4444;
  --font-family: 'Inter', system-ui, -apple-system, sans-serif;
}
```

### Project Configuration Files

| File | Purpose |
|------|---------|
| `vite.config.ts` | Vite build configuration |
| `tsconfig.json` | TypeScript compiler options |
| `tsconfig.node.json` | TypeScript config cho Vite config file |
| `eslint.config.js` | ESLint flat config |
| `.prettierrc` | Prettier formatting rules |
| `package.json` | Dependencies và scripts |

---

## Error Handling

### WebGL Detection Errors

| Scenario | Handling |
|----------|----------|
| WebGL không được hỗ trợ | Hiển thị `<WebGLFallback>` với thông báo tiếng Việt |
| Canvas/WebGL context creation fails | `checkWebGLSupport()` catch error và hiển thị `<WebGLFallback>` |
| WebGL context bị mất sau khi Canvas đã render | Để spec `scene-renderer` xử lý vì thuộc lifecycle của scene/runtime |

### Build Errors

| Scenario | Handling |
|----------|----------|
| TypeScript type errors | Block build, hiển thị lỗi trong terminal |
| ESLint violations | Warning trong dev, error trong CI |
| Missing dependencies | `npm install` fail với error message rõ ràng |

---

## Testing Strategy

### Phương pháp Testing

**Property-Based Testing không phù hợp cho spec này** vì:
- Phần lớn requirements là configuration validation (SMOKE tests)
- WebGL detection là kiểm tra browser API (INTEGRATION)
- Root container fullscreen là UI rendering (visual regression)
- CSS baseline là static styling (snapshot tests)

### Testing Approach

| Requirement | Test Type | Strategy |
|-------------|-----------|----------|
| Req 1-2: Project init & deps | SMOKE | Verify `package.json` contains correct deps |
| Req 3: Folder structure | SMOKE | Check directories exist |
| Req 4: TypeScript strict | SMOKE | Run `tsc --noEmit`, expect 0 errors |
| Req 5: ESLint/Prettier | SMOKE | Run `npm run lint`, expect 0 errors |
| Req 6: WebGL detection | EXAMPLE | Unit test `checkWebGLSupport()` with mocked canvas |
| Req 7: Root container fullscreen | EXAMPLE | Check CSS properties, viewport coverage |
| Req 8: Dev environment | INTEGRATION | Verify HMR works and DevMode env is available for scene-renderer FPS counter |
| Req 9: Production build | INTEGRATION | Run build, check output size/splitting |
| Req 10: Dark theme | SNAPSHOT | Verify CSS variables and computed styles |

### Specific Test Cases

**WebGL Detection (Req 6):**
- Test case 1: Mock canvas with WebGL2 context → returns `{ supported: true, version: 2 }`
- Test case 2: Mock canvas without WebGL → returns `{ supported: false, version: null }`
- Test case 3: Mock canvas creation failure → returns `{ supported: false, version: null }`

**Build Verification (Req 9):**
- Test case 1: `npm run build` exits with code 0
- Test case 2: `dist/` contains `.js` and `.css` files
- Test case 3: No source maps in production build (optional)

### Test Tools

- **Vitest**: Unit testing framework (tích hợp sẵn với Vite)
- **@testing-library/react**: Component testing
- **jsdom**: Browser environment simulation cho tests

---

## Low-Level Design

### 1. Cấu trúc Thư mục Chi Tiết

```
solar-system-simulator/
├── public/
│   └── vite.svg
├── src/
│   ├── components/
│   │   └── WebGLFallback.tsx
│   ├── hooks/
│   │   └── useWebGL.ts
│   ├── data/
│   │   └── .gitkeep
│   ├── utils/
│   │   └── webgl.ts
│   ├── types/
│   │   └── index.ts
│   ├── shaders/
│   │   └── .gitkeep
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tsconfig.node.json
├── eslint.config.js
├── .prettierrc
├── .env
├── .env.production
└── package.json
```

### 2. Package.json Scripts & Dependencies

```json
{
  "name": "solar-system-simulator",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && tsc -p tsconfig.node.json --noEmit && vite build",
    "preview": "vite preview",
    "lint": "eslint \"src/**/*.{ts,tsx}\" --report-unused-disable-directives --max-warnings 0",
    "format": "prettier --write \"src/**/*.{ts,tsx,css}\"",
    "format:check": "prettier --check \"src/**/*.{ts,tsx,css}\"",
    "typecheck": "tsc --noEmit && tsc -p tsconfig.node.json --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "three": "^0.170.0",
    "@react-three/fiber": "^8.17.0",
    "@react-three/drei": "^9.114.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@types/three": "^0.170.0",
    "@types/node": "^22.10.0",
    "@testing-library/react": "^16.1.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.6.0",
    "vite": "^6.0.0",
    "vitest": "^2.1.0",
    "vite-plugin-compression": "^0.5.1",
    "fast-check": "^3.23.0",
    "eslint": "^9.0.0",
    "@eslint/js": "^9.0.0",
    "typescript-eslint": "^8.0.0",
    "eslint-plugin-react-hooks": "^5.0.0",
    "eslint-plugin-react-refresh": "^0.4.0",
    "prettier": "^3.4.0",
    "globals": "^15.0.0",
    "jsdom": "^25.0.0"
  }
}
```

### 3. Vite Configuration

```typescript
// vite.config.ts
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import viteCompression from 'vite-plugin-compression';

export default defineConfig({
  plugins: [
    react(),
    viteCompression({
      algorithm: 'gzip',
      ext: '.gz',
    }),
    viteCompression({
      algorithm: 'brotliCompress',
      ext: '.br',
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three'],
          'r3f-vendor': ['@react-three/fiber', '@react-three/drei'],
        },
      },
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
```

### 4. TypeScript Configuration

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",

    /* Strict mode */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,

    /* Paths */
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
```

```json
// tsconfig.node.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true,
    "types": ["node"]
  },
  "include": ["vite.config.ts"]
}
```

### 5. ESLint Configuration (Flat Config)

```javascript
// eslint.config.js
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_' },
      ],
    },
  }
);
```

### 6. Prettier Configuration

```json
// .prettierrc
{
  "semi": true,
  "trailingComma": "all",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "bracketSpacing": true,
  "jsxSingleQuote": false,
  "arrowParens": "always"
}
```

### 7. WebGL Detection Utility

```typescript
// src/utils/webgl.ts
import { WebGLCheckResult } from '../types';

/**
 * Kiểm tra trình duyệt có hỗ trợ WebGL hay không.
 * Thử WebGL2 trước, fallback sang WebGL1.
 */
export function checkWebGLSupport(): WebGLCheckResult {
  try {
    const canvas = document.createElement('canvas');

    // Thử WebGL2 trước
    const gl2 = canvas.getContext('webgl2');
    if (gl2) {
      const debugInfo = gl2.getExtension('WEBGL_debug_renderer_info');
      const renderer = debugInfo
        ? gl2.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
        : null;
      return { supported: true, version: 2, renderer };
    }

    // Fallback sang WebGL1
    const gl1 = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (gl1) {
      const glContext = gl1 as WebGLRenderingContext;
      const debugInfo = glContext.getExtension('WEBGL_debug_renderer_info');
      const renderer = debugInfo
        ? glContext.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
        : null;
      return { supported: true, version: 1, renderer };
    }

    return { supported: false, version: null, renderer: null };
  } catch {
    return { supported: false, version: null, renderer: null };
  }
}
```

### 8. useWebGL Hook

```typescript
// src/hooks/useWebGL.ts
import { useState, useEffect } from 'react';
import { WebGLCheckResult } from '../types';
import { checkWebGLSupport } from '../utils/webgl';

/**
 * Custom hook kiểm tra WebGL support.
 * Chạy một lần khi component mount.
 */
export function useWebGL(): WebGLCheckResult | null {
  const [result, setResult] = useState<WebGLCheckResult | null>(null);

  useEffect(() => {
    const check = checkWebGLSupport();
    setResult(check);
  }, []);

  return result;
}
```

### 9. WebGLFallback Component

```tsx
// src/components/WebGLFallback.tsx
import { WebGLFallbackProps } from '../types';

export function WebGLFallback({ checkResult }: WebGLFallbackProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        padding: '2rem',
        textAlign: 'center',
        color: 'var(--color-text)',
        backgroundColor: 'var(--color-bg)',
        fontFamily: 'var(--font-family)',
      }}
    >
      <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>
        ⚠️ Trình duyệt không hỗ trợ WebGL
      </h1>
      <p style={{ fontSize: '1.1rem', marginBottom: '1.5rem', maxWidth: '600px' }}>
        Ứng dụng Solar System Simulator yêu cầu WebGL để hiển thị đồ họa 3D.
        Trình duyệt của bạn hiện không hỗ trợ hoặc đã tắt WebGL.
      </p>
      <div
        style={{
          backgroundColor: '#1a1a2e',
          padding: '1.5rem',
          borderRadius: '8px',
          maxWidth: '500px',
        }}
      >
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>
          Hướng dẫn khắc phục:
        </h2>
        <ul style={{ textAlign: 'left', lineHeight: '1.8' }}>
          <li>Cập nhật trình duyệt lên phiên bản mới nhất</li>
          <li>Bật tăng tốc phần cứng (Hardware Acceleration) trong cài đặt trình duyệt</li>
          <li>Cập nhật driver card đồ họa</li>
          <li>Thử sử dụng Chrome, Firefox, hoặc Edge phiên bản mới nhất</li>
        </ul>
      </div>
      {checkResult.renderer && (
        <p style={{ marginTop: '1rem', fontSize: '0.85rem', opacity: 0.6 }}>
          GPU: {checkResult.renderer}
        </p>
      )}
    </div>
  );
}
```

### 10. App Component

```tsx
// src/App.tsx
import { useWebGL } from './hooks/useWebGL';
import { WebGLFallback } from './components/WebGLFallback';

function App() {
  const webglResult = useWebGL();

  // Loading state - chờ kiểm tra WebGL
  if (webglResult === null) {
    return null;
  }

  // WebGL không được hỗ trợ
  if (!webglResult.supported) {
    return <WebGLFallback checkResult={webglResult} />;
  }

  // SceneRenderer sẽ được implement bởi spec `scene-renderer`.
  return <div id="scene-root" />;
}

export default App;
```

### 11. Entry Point

```tsx
// src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

### 12. CSS Baseline & Dark Theme

```css
/* src/index.css */

/* CSS Custom Properties */
:root {
  --color-bg: #000000;
  --color-text: #ffffff;
  --color-accent: #4a9eff;
  --color-error: #ff4444;
  --color-surface: #1a1a2e;
  --font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
}

/* CSS Reset */
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* Base styles */
html,
body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-family);
  font-size: 16px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#root {
  width: 100%;
  height: 100%;
}

/* Remove default scrollbar */
::-webkit-scrollbar {
  display: none;
}

/* Canvas/root container */
canvas {
  display: block;
}
```

### 13. HTML Entry

```html
<!-- index.html -->
<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="Solar System & Galaxy Simulator - Mô phỏng hệ mặt trời và thiên hà" />
    <title>Solar System Simulator</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### 14. Environment Files

```bash
# .env
VITE_APP_TITLE=Solar System Simulator
```

```bash
# .env.production
VITE_APP_TITLE=Solar System Simulator
```

---

## Design Decisions & Rationale

| Decision | Rationale |
|----------|-----------|
| Vite thay vì Webpack/CRA | Vite có HMR nhanh hơn đáng kể, native ESM support, và cấu hình đơn giản hơn |
| React Three Fiber thay vì Three.js thuần | R3F cho phép sử dụng React component model cho 3D scene, dễ quản lý state và lifecycle |
| ESLint Flat Config | Flat config là tiêu chuẩn mới của ESLint 9+, đơn giản và dễ maintain hơn |
| Manual chunks cho Three.js | Three.js bundle lớn, tách riêng giúp browser cache hiệu quả |
| Vite compression plugin | Tạo sẵn `.gz` và `.br` trong production build để đáp ứng requirement nén bundle |
| WebGL check trước khi render | Tránh crash và blank screen, cung cấp UX tốt cho user không có WebGL |
| CSS Custom Properties | Cho phép theming linh hoạt, dễ override trong các component con |
| `overflow: hidden` trên body | Đảm bảo không có scrollbar xuất hiện khi Canvas fullscreen |
| FPS ownership thuộc `scene-renderer` | Tránh render trùng FPS counter; project-setup chỉ chuẩn bị nền tảng và WebGL gate |
| TypeScript path aliases (`@/*`) | Tránh relative import dài (`../../../`), code dễ đọc hơn |
