# Requirements Document

## Introduction

Spec này định nghĩa các yêu cầu nền tảng cho dự án **Solar System & Galaxy Simulator** — một ứng dụng mô phỏng hệ mặt trời và thiên hà chạy trên trình duyệt web. Spec `project-setup` bao gồm việc khởi tạo project, cấu hình framework, thiết lập cấu trúc thư mục chuẩn, kiểm tra WebGL, và cấu hình môi trường phát triển lẫn production. Tất cả các spec tiếp theo (`scene-renderer`, `camera-controls`, `celestial-body-info`, `time-travel-data`) đều phụ thuộc vào spec này.

---

## Glossary

- **Project**: Toàn bộ ứng dụng Solar System & Galaxy Simulator, được khởi tạo bằng Vite + React + TypeScript.
- **Canvas**: Phần tử HTML canvas toàn màn hình do React Three Fiber quản lý, nơi toàn bộ cảnh 3D được render.
- **WebGL**: API đồ họa web tiêu chuẩn được sử dụng bởi Three.js để render 3D trong trình duyệt.
- **DevMode**: Chế độ phát triển được kích hoạt khi chạy dev server (`NODE_ENV=development`), bao gồm hot reload; FPS counter do `scene-renderer` hiển thị.
- **Bundle**: Tập hợp các file JavaScript/CSS đã được tối ưu hóa và nén, tạo ra bởi Vite trong quá trình build production.

---

## Requirements

### Requirement 1: Khởi tạo Project với Vite + React + TypeScript

**User Story:** Là một developer, tôi muốn khởi tạo project bằng Vite + React + TypeScript, để có nền tảng phát triển hiện đại với hiệu năng cao và type safety.

#### Acceptance Criteria

1. THE Project SHALL được khởi tạo bằng Vite với template `react-ts`.
2. THE Project SHALL sử dụng React phiên bản 18 trở lên.
3. THE Project SHALL sử dụng TypeScript phiên bản 5 trở lên.
4. WHEN developer chạy lệnh `npm install`, THE Project SHALL cài đặt toàn bộ dependencies mà không có lỗi.
5. WHEN developer chạy lệnh `npm run dev`, THE Project SHALL khởi động dev server thành công và có thể truy cập qua trình duyệt.

---

### Requirement 2: Cài đặt và Cấu hình Dependencies 3D

**User Story:** Là một developer, tôi muốn cài đặt Three.js, @react-three/fiber và @react-three/drei, để có đầy đủ công cụ render 3D và các helper component sẵn có.

#### Acceptance Criteria

1. THE Project SHALL có `three` được liệt kê trong `dependencies` của `package.json`.
2. THE Project SHALL có `@react-three/fiber` được liệt kê trong `dependencies` của `package.json`.
3. THE Project SHALL có `@react-three/drei` được liệt kê trong `dependencies` của `package.json`.
4. THE Project SHALL có các type definition tương ứng (`@types/three`) được liệt kê trong `devDependencies`.
5. WHEN developer import các module từ `three`, `@react-three/fiber`, hoặc `@react-three/drei`, THE TypeScript Compiler SHALL resolve các import đó mà không báo lỗi.

---

### Requirement 3: Cấu trúc Thư mục Chuẩn

**User Story:** Là một developer, tôi muốn có cấu trúc thư mục được định nghĩa rõ ràng, để dễ dàng tổ chức và tìm kiếm code trong suốt vòng đời dự án.

#### Acceptance Criteria

1. THE Project SHALL có thư mục `src/components` để chứa các React component.
2. THE Project SHALL có thư mục `src/hooks` để chứa các custom React hook.
3. THE Project SHALL có thư mục `src/data` để chứa dữ liệu tĩnh và constants.
4. THE Project SHALL có thư mục `src/utils` để chứa các hàm tiện ích thuần túy.
5. THE Project SHALL có thư mục `src/types` để chứa các TypeScript type và interface definitions.
6. THE Project SHALL có thư mục `src/shaders` để chứa các GLSL shader files.
7. THE Project SHALL có file `src/types/index.ts` làm entry point export toàn bộ type definitions.

---

### Requirement 4: Cấu hình TypeScript Strict Mode

**User Story:** Là một developer, tôi muốn TypeScript được cấu hình ở strict mode, để phát hiện lỗi sớm và đảm bảo chất lượng code.

#### Acceptance Criteria

1. THE Project SHALL có file `tsconfig.json` với `"strict": true` được bật.
2. THE Project SHALL có `"noUnusedLocals": true` trong `tsconfig.json`.
3. THE Project SHALL có `"noUnusedParameters": true` trong `tsconfig.json`.
4. THE Project SHALL có `"noImplicitReturns": true` trong `tsconfig.json`.
5. WHEN developer viết code TypeScript vi phạm strict mode, THE TypeScript Compiler SHALL báo lỗi compile-time trước khi code được chạy.

---

### Requirement 5: Cấu hình ESLint và Prettier

**User Story:** Là một developer, tôi muốn có ESLint và Prettier được cấu hình sẵn, để đảm bảo code style nhất quán trong toàn bộ dự án.

#### Acceptance Criteria

1. THE Project SHALL có file cấu hình ESLint (`.eslintrc.json` hoặc `eslint.config.js`) với các rule phù hợp cho React + TypeScript.
2. THE Project SHALL có file cấu hình Prettier (`.prettierrc`) định nghĩa code formatting rules.
3. WHEN developer chạy lệnh `npm run lint`, THE ESLint SHALL kiểm tra toàn bộ file TypeScript/TSX trong thư mục `src` và báo cáo các vi phạm.
4. WHEN developer chạy lệnh `npm run format`, THE Prettier SHALL format toàn bộ file trong thư mục `src` theo đúng cấu hình đã định nghĩa.
5. THE Project SHALL có script `lint` và `format` được định nghĩa trong `package.json`.

---

### Requirement 6: Kiểm tra WebGL Support

**User Story:** Là một người dùng, tôi muốn được thông báo rõ ràng khi trình duyệt không hỗ trợ WebGL, để tôi biết lý do ứng dụng không hoạt động thay vì thấy màn hình trắng.

#### Acceptance Criteria

1. WHEN ứng dụng khởi động, THE Project SHALL kiểm tra sự hỗ trợ WebGL của trình duyệt trước khi cho phép `scene-renderer` render Canvas.
2. IF trình duyệt không hỗ trợ WebGL, THEN THE Project SHALL hiển thị thông báo lỗi rõ ràng bằng tiếng Việt thay vì scene shell.
3. IF trình duyệt không hỗ trợ WebGL, THEN THE Project SHALL hiển thị hướng dẫn cụ thể để người dùng bật WebGL hoặc nâng cấp trình duyệt.
4. IF trình duyệt không hỗ trợ WebGL, THEN THE Project SHALL không cố gắng khởi tạo Canvas hoặc load các 3D assets.
5. WHEN WebGL được hỗ trợ, THE Project SHALL hiển thị scene shell để `scene-renderer` render Canvas bình thường mà không hiển thị thông báo lỗi.

---

### Requirement 7: Thiết lập Root Container Fullscreen cho Canvas

**User Story:** Là một người dùng, tôi muốn vùng chứa Scene chiếm toàn bộ màn hình, để `scene-renderer` có thể render Canvas fullscreen cho trải nghiệm mô phỏng vũ trụ immersive nhất.

#### Acceptance Criteria

1. THE Project SHALL cung cấp root container chiếm 100% chiều rộng và 100% chiều cao của viewport trình duyệt.
2. WHEN người dùng thay đổi kích thước cửa sổ trình duyệt, THE root container SHALL tự động điều chỉnh kích thước theo viewport mới.
3. THE Project SHALL cho phép `scene-renderer` render React Three Fiber `<Canvas>` bên trong root container.
4. THE Project SHALL loại bỏ toàn bộ margin và padding mặc định của trình duyệt để Canvas của `scene-renderer` hiển thị đúng fullscreen.
5. THE root container SHALL không gây thanh cuộn (scrollbar) ở bất kỳ kích thước viewport nào.

---

### Requirement 8: Cấu hình Môi trường Development

**User Story:** Là một developer, tôi muốn có môi trường development được cấu hình đầy đủ với hot reload và nền tảng để scene-renderer hiển thị FPS counter, để phát triển và debug hiệu quả.

#### Acceptance Criteria

1. WHILE DevMode đang hoạt động, THE Project SHALL hỗ trợ Hot Module Replacement (HMR) để cập nhật component mà không cần reload toàn bộ trang.
2. WHILE DevMode đang hoạt động, THE Project SHALL cung cấp môi trường để `scene-renderer` hiển thị FPS counter ở góc màn hình.
3. WHILE DevMode đang hoạt động, THE Project SHALL chạy dev server tại cổng mặc định `5173` của Vite.
4. WHEN developer lưu file trong thư mục `src`, THE Project SHALL tự động cập nhật giao diện trong vòng 500ms thông qua HMR.
5. WHERE DevMode không được kích hoạt (production build), THE Project SHALL không tự hiển thị FPS counter.

---

### Requirement 9: Cấu hình Build Production

**User Story:** Là một developer, tôi muốn có cấu hình build production tối ưu, để Bundle có kích thước nhỏ nhất và hiệu năng tải trang tốt nhất.

#### Acceptance Criteria

1. WHEN developer chạy lệnh `npm run build`, THE Project SHALL tạo ra Bundle trong thư mục `dist` mà không có lỗi.
2. THE Bundle SHALL được chia nhỏ (code splitting) theo từng route hoặc module lớn để tối ưu lazy loading.
3. THE Bundle SHALL nén các assets (JavaScript, CSS) bằng thuật toán gzip hoặc brotli.
4. THE Bundle SHALL loại bỏ toàn bộ dead code (tree shaking) trong quá trình build.
5. WHEN developer chạy lệnh `npm run preview`, THE Project SHALL phục vụ Bundle từ thư mục `dist` để kiểm tra production build cục bộ.

---

### Requirement 10: Thiết lập Dark Theme CSS Baseline

**User Story:** Là một người dùng, tôi muốn ứng dụng có nền đen và font phù hợp ngay từ đầu, để giao diện phù hợp với chủ đề vũ trụ và dễ nhìn trong môi trường tối.

#### Acceptance Criteria

1. THE Project SHALL thiết lập màu nền mặc định là `#000000` (đen tuyệt đối) cho toàn bộ trang.
2. THE Project SHALL sử dụng font sans-serif hiện đại (ưu tiên `Inter`, fallback sang `system-ui`, `sans-serif`) cho toàn bộ text UI.
3. THE Project SHALL thiết lập màu text mặc định là `#ffffff` (trắng) để đảm bảo độ tương phản trên nền đen.
4. THE Project SHALL có file CSS global (`src/index.css`) chứa toàn bộ CSS baseline reset và dark theme variables.
5. THE Project SHALL định nghĩa CSS custom properties (variables) cho color palette (`--color-bg`, `--color-text`, `--color-accent`) để các component có thể tái sử dụng.
6. THE Project SHALL đặt `box-sizing: border-box` cho toàn bộ elements để đảm bảo layout nhất quán.
