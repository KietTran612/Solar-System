# Implementation Plan: Camera Controls

## Overview

This implementation plan covers the development of a comprehensive camera control system for a 3D space scene, including orbit controls, view mode transitions, focus animations, label visibility management, and LOD (Level of Detail) optimization. The system will provide smooth camera animations, interactive controls for exploring celestial bodies, and performance-optimized rendering based on zoom distance.

## Tasks

- [ ] 1. Tạo type definitions và constants cho camera controls
  - Tạo `src/types/camera.ts` với `ViewMode`, `CelestialBodyRef`, `SceneBounds`, `CameraPose`, `CameraControlState`, `LODState`
  - Tạo `src/camera/cameraConstants.ts` với zoom limits, animation durations và default view presets
  - Export các type cần dùng từ `src/types/index.ts` nếu project đang dùng central type barrel
  - _Requirements: 1.3, 1.4, 5.1, 6.1, 7.1, 8.1, 9.1, 10.1, 11.6_

- [ ] 2. Implement camera math utilities
  - Tạo `src/camera/cameraMath.ts`
  - Implement clamp zoom distance trong `[2, 100_000]`
  - Implement `resolveViewPreset()` từ `SceneBounds` hoặc fallback constants
  - Implement `calculateFocusPose()` từ `CelestialBodyRef`, camera direction và body radius
  - _Requirements: 1.3, 1.4, 1.5, 5.1, 5.3, 6.1, 7.1, 8.1_

- [ ] 3. Implement animation state machine
  - Tạo `src/camera/cameraAnimation.ts`
  - Implement easing `easeInOutCubic`
  - Implement helper tạo animation từ pose hiện tại đến target pose với duration cụ thể
  - Implement cancel/interrupt behavior để animation mới bắt đầu từ pose hiện tại
  - _Requirements: 5.2, 5.3, 5.6, 6.2, 7.2, 8.2_

- [ ] 4. Implement CameraControlsProvider và public hook
  - Tạo `src/camera/CameraControlsProvider.tsx`
  - Quản lý `viewMode`, `zoomDistance`, `labelsEnabled`, `focusedBodyId`, `selectedBodyId`, `isAnimating`
  - Cung cấp API `focusBody`, `goToGalaxy`, `goToSolarSystem`, `resetCamera`, `toggleLabels`
  - Tạo `src/hooks/useCameraControls.ts` để components truy cập state/API
  - _Requirements: 5.1, 5.4, 5.5, 5.6, 6.3, 6.4, 6.5, 7.3, 7.4, 7.5, 8.3, 9.3, 11.6_

- [ ] 5. Implement CameraRig với Drei OrbitControls
  - Tạo `src/camera/CameraRig.tsx`
  - Gắn `OrbitControls` với `minDistance=2`, `maxDistance=100000`
  - Cấu hình mouse: left rotate, middle/wheel dolly, right pan
  - Cấu hình touch: one-finger rotate, two-finger dolly/pan
  - Disable OrbitControls khi animation đang chạy và enable lại khi hoàn tất
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 5.4, 5.5_

- [ ] 6. Kết nối animation với CameraRig frame loop
  - Trong `useFrame`, nội suy camera position và OrbitControls target theo animation hiện tại
  - Cập nhật `zoomDistance` từ camera position đến target mỗi frame hoặc khi controls change
  - Gọi completion callback để update `viewMode` hoặc `focusedBodyId`
  - Đảm bảo reset camera dùng preset của ViewMode hiện tại và duration 1 giây
  - _Requirements: 5.2, 5.3, 5.5, 6.2, 6.3, 6.5, 7.2, 7.3, 7.5, 8.1, 8.2, 8.3_

- [ ] 7. Tích hợp double-click focus với CelestialBody
  - Định nghĩa contract để `scene-renderer` truyền danh sách `CelestialBodyRef` vào provider
  - Thêm handler/API cho CelestialBody mesh gọi `focusBody(body.id)` khi double-click
  - Bỏ qua focus an toàn nếu body thiếu position/radius và log warning trong dev
  - Đảm bảo double-click body khác khi đang animation sẽ interrupt animation hiện tại
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

- [ ] 8. Implement CameraToolbar overlay
  - Tạo `src/components/CameraToolbar.tsx`
  - Render overlay góc trên bên trái trên Scene
  - Thêm nút `Xem Thiên Hà`, `Xem Hệ Mặt Trời`, `Reset Camera`, toggle label
  - Hiển thị trạng thái ViewMode hiện tại
  - Thêm `aria-label` và disabled state cho mode button đang active
  - _Requirements: 6.1, 7.1, 8.1, 9.3, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

- [ ] 9. Implement label visibility rules
  - Tạo `src/camera/labelRules.ts`
  - Định nghĩa default min/max distance và priority theo body type
  - Implement logic ẩn label khi `labelsEnabled=false`, body thiếu name, hoặc ZoomDistance ngoài threshold
  - Implement priority boost cho selected/focused body
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [ ] 10. Implement LabelLayer billboard và overlap suppression
  - Tạo `src/components/LabelLayer.tsx`
  - Render label cho candidates hợp lệ bằng `Html` hoặc DOM overlay
  - Đảm bảo label luôn quay mặt về Camera hoặc nằm trong screen-space
  - Tính screen rect, sort theo priority và ẩn label bị overlap bởi label ưu tiên cao hơn
  - Không render label nằm ngoài viewport
  - _Requirements: 9.1, 9.2, 9.4, 9.5_

- [ ] 11. Implement LOD rules theo ZoomDistance
  - Tạo `src/camera/LODController.tsx`
  - Tính `LODState` cho từng body theo distance thresholds và ViewMode
  - Ẩn moons/rings khi zoom xa, ẩn major planets ở Galaxy overview khi phù hợp
  - Hiển thị lại object khi zoom vào gần dưới threshold tương ứng
  - _Requirements: 10.1, 10.2, 10.4_

- [ ] 12. Thêm LOD safety rules và performance integration
  - Không ẩn `focusedBodyId` hoặc `selectedBodyId`
  - Không ẩn `star` trong ViewMode `SolarSystem`
  - Nhận optional performance degradation signal từ `scene-renderer` để hạ detail level thêm một cấp
  - Publish `LODState[]` qua callback `onLODChange` để scene-renderer áp dụng visibility/detail
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [ ] 13. Tích hợp CameraControlsProvider vào Scene
  - Wrap Scene content bằng `CameraControlsProvider`
  - Truyền `bodies`, `sceneBounds`, `selectedBodyId` từ `scene-renderer` hoặc adapter tạm thời
  - Mount `CameraRig`, `LabelLayer`, `LODController`, `CameraToolbar`
  - Đảm bảo Canvas vẫn fullscreen và toolbar overlay không phá layout hiện có
  - _Requirements: 1.1, 2.1, 3.1, 5.1, 6.1, 7.1, 9.1, 10.1, 11.1_

- [ ] 14. Viết unit tests cho camera math và animation
  - Test clamp zoom min/max
  - Test ViewMode preset dùng SceneBounds và không vượt `MAX_ZOOM_DISTANCE`
  - Test focus pose dùng body radius và current camera direction
  - Test animation duration 1s/2s và interrupt behavior
  - _Requirements: 1.3, 1.4, 1.5, 5.2, 5.3, 5.6, 6.2, 7.2, 8.2_

- [ ] 15. Viết tests cho label rules
  - Test body thiếu name không render label
  - Test ZoomDistance ngoài threshold ẩn label
  - Test toggle labels ẩn toàn bộ label
  - Test overlap suppression giữ label priority cao hơn
  - Test focused/selected label thắng overlap
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 16. Viết tests cho LOD rules
  - Test zoom xa ẩn moons/rings
  - Test Galaxy overview có thể ẩn planets theo threshold
  - Test zoom gần hiển thị lại object đã bị ẩn
  - Test focused/selected body luôn visible
  - Test performance degradation hạ detail nhưng không vi phạm safety rules
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [ ] 17. Viết component/integration tests cho Toolbar và Provider
  - Test toolbar render đúng vị trí/state ViewMode
  - Test click `Xem Thiên Hà` gọi animation Galaxy
  - Test click `Xem Hệ Mặt Trời` gọi animation SolarSystem
  - Test click reset dùng ViewMode hiện tại
  - Test toggle label cập nhật `labelsEnabled`
  - _Requirements: 6.1, 6.3, 7.1, 7.3, 8.1, 9.3, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

- [ ] 18. Verify camera controls end-to-end
  - Chạy `npm run typecheck` và sửa lỗi type
  - Chạy `npm run lint` và sửa lỗi lint
  - Chạy `npm run test` và đảm bảo tests pass
  - Chạy app dev để kiểm tra wheel zoom, rotate, right-pan, touch gestures nếu có thiết bị hỗ trợ
  - Kiểm tra focus body 1s, view mode 2s, reset 1s, labels và LOD trong Scene thật
  - _Requirements: 1.1, 1.2, 1.5, 2.1, 2.2, 3.1, 3.2, 4.1, 4.2, 4.3, 5.1, 5.2, 6.1, 6.2, 7.1, 7.2, 8.1, 8.2, 9.1, 10.1, 11.1_

## Notes

- Tasks 14-17 are test-related tasks that validate the implementation
- Each task references specific requirements for traceability
- The implementation follows a bottom-up approach: utilities → state management → UI components → integration
- Animation system uses easeInOutCubic for smooth transitions
- LOD and label systems optimize performance based on camera distance
- All camera controls are accessible via keyboard and touch gestures for accessibility

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2"] },
    { "id": 1, "tasks": ["3", "4", "9"] },
    { "id": 2, "tasks": ["5", "8", "10", "11"] },
    { "id": 3, "tasks": ["6", "7", "12"] },
    { "id": 4, "tasks": ["13"] },
    { "id": 5, "tasks": ["14", "15", "16", "17"] },
    { "id": 6, "tasks": ["18"] }
  ]
}
```
