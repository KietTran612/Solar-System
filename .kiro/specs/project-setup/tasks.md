# Implementation Plan: Project Setup

## Overview

This implementation plan sets up a Vite-based React TypeScript project with Three.js integration, including WebGL detection, fallback UI, development tooling (ESLint, Prettier, Vitest), and production build optimization with compression.

## Tasks

- [x] 1. Khởi tạo Vite React TypeScript project
  - Tạo project Vite với template `react-ts` trong workspace hiện tại
  - Đảm bảo `package.json` có `"type": "module"`, script `dev`, `build`, `preview`
  - Kiểm tra `npm install` chạy thành công sau khi khai báo dependencies
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. Cài đặt dependencies 3D và tooling nền tảng
  - Thêm runtime dependencies: `three`, `@react-three/fiber`, `@react-three/drei`
  - Thêm type và build dependencies: `@types/three`, `@vitejs/plugin-react`, `typescript`, `vite`
  - Thêm lint/format/test dependencies: ESLint flat config packages, Prettier, Vitest, Testing Library, jsdom, fast-check
  - Thêm `vite-plugin-compression` để tạo gzip/brotli assets trong production build
  - _Requirements: 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 9.3_

- [x] 3. Tạo cấu trúc thư mục chuẩn trong `src`
  - Tạo các thư mục `src/components`, `src/hooks`, `src/data`, `src/utils`, `src/types`, `src/shaders`
  - Tạo `src/types/index.ts` làm entry point cho shared types
  - Thêm `.gitkeep` cho các thư mục chưa có file implementation
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [x] 4. Cấu hình TypeScript strict mode
  - Cập nhật `tsconfig.json` với `strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`
  - Cấu hình bundler module resolution, React JSX transform, DOM libs
  - Thêm path alias `@/*` trỏ đến `src/*`
  - Cấu hình `tsconfig.node.json` để typecheck `vite.config.ts`
  - Thêm script `typecheck` chạy typecheck cho cả app và Vite config
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 5. Cấu hình ESLint và Prettier
  - Tạo `eslint.config.js` dùng ESLint flat config cho TypeScript và React Hooks
  - Thêm rule React Refresh và rule unused variables phù hợp TypeScript
  - Tạo `.prettierrc` theo formatting rules đã định nghĩa trong design
  - Cập nhật script `lint`, `format`, `format:check` trong `package.json`
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 6. Cấu hình Vite build và development server
  - Cập nhật `vite.config.ts` với React plugin
  - Thêm `resolve.alias` cho `@`
  - Cấu hình manual chunks cho `three` và React Three Fiber dependencies
  - Cấu hình production build dùng `esbuild`, tắt sourcemap, tạo gzip và brotli assets
  - Cấu hình dev server port `5173`
  - _Requirements: 8.1, 8.3, 8.4, 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 7. Định nghĩa shared types cho WebGL và app config
  - Thêm `WebGLCheckResult` vào `src/types/index.ts`
  - Thêm `WebGLFallbackProps` vào `src/types/index.ts`
  - Thêm `AppConfig` nếu cần dùng cho environment-driven configuration
  - _Requirements: 6.1, 6.2, 6.5_

- [x] 8. Implement WebGL detection utility
  - Tạo `src/utils/webgl.ts` với function `checkWebGLSupport()`
  - Kiểm tra WebGL2 trước, fallback sang WebGL1/experimental WebGL
  - Trả về renderer nếu browser cho phép đọc `WEBGL_debug_renderer_info`
  - Bọc logic bằng `try/catch` để canvas/context creation failure trả về unsupported thay vì crash
  - _Requirements: 6.1, 6.4, 6.5_

- [x] 9. Implement `useWebGL` hook
  - Tạo `src/hooks/useWebGL.ts`
  - Chạy `checkWebGLSupport()` một lần khi component mount
  - Trả về loading state ban đầu là `null` và kết quả kiểm tra sau khi hoàn tất
  - _Requirements: 6.1, 6.4, 6.5_

- [x] 10. Implement WebGL fallback UI
  - Tạo `src/components/WebGLFallback.tsx`
  - Hiển thị thông báo lỗi rõ ràng bằng tiếng Việt khi WebGL không được hỗ trợ
  - Hiển thị hướng dẫn bật WebGL, bật hardware acceleration, cập nhật browser/driver
  - Đảm bảo fallback chiếm viewport và dùng dark theme variables
  - _Requirements: 6.2, 6.3, 10.1, 10.2, 10.3, 10.5_

- [x] 11. Implement root App shell và WebGL gate
  - Tạo `src/App.tsx` dùng `useWebGL()` để quyết định render fallback hoặc scene shell
  - Không khởi tạo `<Canvas>` khi WebGL không được hỗ trợ
  - Render placeholder `#scene-root` cho `scene-renderer` mount Canvas trong spec sau
  - Không render FPS counter trong project-setup; FPS thuộc `scene-renderer`
  - _Requirements: 6.4, 6.5_

- [x] 12. Implement entry point và HTML metadata
  - Tạo `src/main.tsx` render `<App />` trong `<React.StrictMode>`
  - Import global CSS trong entry point
  - Cập nhật `index.html` với `lang="vi"`, viewport meta, description và title
  - _Requirements: 1.1, 7.3, 10.4_

- [x] 13. Implement CSS baseline và dark theme
  - Tạo `src/index.css` với CSS reset, `box-sizing: border-box`, zero margin/padding
  - Đặt `html`, `body`, `#root` full width/height và `overflow: hidden`
  - Định nghĩa CSS variables `--color-bg`, `--color-text`, `--color-accent`, `--color-error`, `--color-surface`
  - Đặt nền đen, text trắng, font sans-serif hiện đại và canvas display block
  - _Requirements: 7.1, 7.2, 7.4, 7.5, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

- [x] 14. Thêm environment files
  - Tạo `.env` với `VITE_APP_TITLE`
  - Tạo `.env.production` với `VITE_APP_TITLE`
  - Đảm bảo app có thể đọc Vite environment variables nếu cần ở các task sau
  - _Requirements: 8.1, 8.5, 9.5_

- [x] 15. Viết unit tests cho WebGL detection
  - Tạo test cho WebGL2 context trả về `{ supported: true, version: 2 }`
  - Tạo test cho browser không có WebGL trả về `{ supported: false, version: null }`
  - Tạo test cho canvas/context creation failure không throw và trả về unsupported
  - _Requirements: 6.1, 6.2, 6.4, 6.5_

- [x] 16. Viết smoke tests cho cấu hình project
  - Kiểm tra `package.json` chứa dependencies 3D bắt buộc
  - Kiểm tra các thư mục chuẩn trong `src` tồn tại
  - Kiểm tra CSS baseline có dark theme variables và fullscreen rules
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 10.1, 10.4, 10.5, 10.6_

- [x] 17. Verify toàn bộ setup bằng scripts
  - Chạy `npm run typecheck` và sửa toàn bộ TypeScript errors
  - Chạy `npm run lint` và sửa toàn bộ lint errors
  - Chạy `npm run test` và đảm bảo toàn bộ tests pass
  - Chạy `npm run build` và xác nhận `dist/` có JS/CSS assets cùng `.gz`/`.br`
  - Chạy `npm run preview` để kiểm tra production bundle phục vụ cục bộ
  - _Requirements: 1.4, 1.5, 4.5, 5.3, 5.4, 8.1, 8.3, 8.4, 9.1, 9.2, 9.3, 9.4, 9.5_

## Notes

- All tasks build incrementally on previous steps
- WebGL detection and fallback UI ensure graceful degradation for unsupported browsers
- TypeScript strict mode and ESLint enforce code quality from the start
- Production build includes compression (gzip/brotli) for optimal performance
- Development environment includes hot reload, type checking, and testing infrastructure

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2"] },
    { "id": 1, "tasks": ["3", "4", "5", "6", "14"] },
    { "id": 2, "tasks": ["7", "8", "13"] },
    { "id": 3, "tasks": ["9", "10"] },
    { "id": 4, "tasks": ["11", "12"] },
    { "id": 5, "tasks": ["15", "16"] },
    { "id": 6, "tasks": ["17"] }
  ]
}
```
