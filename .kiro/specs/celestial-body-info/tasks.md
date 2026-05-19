# Implementation Plan: Celestial Body Info

## Overview

This implementation plan covers the development of an interactive celestial body information system for a 3D solar system visualization. The feature includes click-to-select interactions, hover tooltips, an information panel with formatted data, visual selection highlights, responsive layout, and Galaxy View support with Milky Way information. The implementation uses React/TypeScript and integrates with existing scene-renderer and camera-controls features.

## Tasks

- [ ] 1. Tạo type definitions và constants cho celestial body info
  - Tạo `src/types/celestialInfo.ts` với `CelestialBodyInfoData`, `GalaxyInfoData`, `InfoTargetData`, `CelestialBodyHitTarget`, `CelestialBodyInfoState`
  - Tạo `src/celestial-info/constants.ts` với `NO_DATA_LABEL`, `TOOLTIP_DELAY_MS = 400`, breakpoint `INFO_PANEL_MOBILE_MAX_WIDTH = 768`
  - Export type qua barrel file nếu project đang dùng `src/types/index.ts`
  - _Requirements: 1.1, 2.1, 4.1, 5.2, 5.3, 6.1, 8.1_

- [ ] 2. Implement formatter và mapper dữ liệu InfoPanel
  - Tạo `src/celestial-info/infoFormatters.ts` để format kg, km, AU, ngày/năm, giờ/ngày, °C, năm ánh sáng và fallback `Không có dữ liệu`
  - Tạo `src/celestial-info/infoMappers.ts` để map solar-system body thành đúng 9 rows
  - Map galaxy data thành rows: tên, loại/loại thiên hà, đường kính, số lượng sao ước tính, tuổi, mô tả
  - Đảm bảo mọi field thiếu/null/undefined/NaN/chuỗi rỗng đều hiển thị `Không có dữ liệu`
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.2, 6.3_

- [ ] 3. Viết unit tests cho formatter và mapper
  - Test fallback cho `null`, `undefined`, `NaN`, chuỗi rỗng
  - Test body đầy đủ trả đúng 9 rows và không thiếu field
  - Test body thiếu một vài field vẫn render các field còn lại
  - Test galaxy data thiếu field dùng fallback đúng
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.2, 6.3_

- [ ] 4. Implement CelestialBodyInfoProvider và hook public
  - Tạo `src/celestial-info/CelestialBodyInfoProvider.tsx`
  - Quản lý `selectedId`, `hoveredId`, `tooltipVisible`, `tooltipScreenPosition`, `viewMode`
  - Cung cấp actions `selectBody`, `clearSelection`, `startHover`, `endHover`
  - Tạo `src/hooks/useCelestialBodyInfo.ts` để components truy cập state/actions
  - Gọi optional `onSelectedBodyChange` để đồng bộ selected id với scene/camera nếu cần
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.1, 3.2, 3.3, 4.3, 4.4, 4.5_

- [ ] 5. Implement SceneInteractionLayer cho pointer/click handling
  - Tạo `src/celestial-info/SceneInteractionLayer.tsx` hoặc adapter tương đương trong component mesh hiện có
  - Gắn single-click body để gọi `selectBody(bodyId)` và `stopPropagation()`
  - Gắn click background/empty Scene để gọi `clearSelection()`
  - Đảm bảo click body khác khi panel đang mở sẽ cập nhật selection
  - Không để double-click focus của `camera-controls` bị single-click handler phá vỡ
  - _Requirements: 1.1, 1.2, 1.4_

- [ ] 6. Thêm Milky Way hit proxy cho Galaxy View
  - Tạo invisible proxy mesh/bounding volume cho Milky Way thay vì raycast trực tiếp vào particle cloud
  - Chỉ enable proxy khi `viewMode === 'Galaxy'`
  - Click proxy gọi `selectBody('milky-way')`
  - Hover proxy dùng cùng tooltip flow nếu galaxy có name
  - _Requirements: 6.1, 6.2, 6.3, 4.1, 4.2_

- [ ] 7. Implement tooltip controller
  - Tạo `src/celestial-info/tooltipController.ts` hoặc logic tương đương trong Provider
  - Dùng delay cố định 400ms trước khi hiển thị tooltip
  - Hủy timer và ẩn tooltip ngay khi pointer leave
  - Không hiển thị tooltip nếu body không có tên hợp lệ
  - Click body khi tooltip đang mở phải ẩn tooltip và mở InfoPanel
  - Đảm bảo tối đa một tooltip visible tại mọi thời điểm
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ] 8. Implement Tooltip component
  - Tạo `src/components/Tooltip.tsx`
  - Render tên body ở vị trí screen-space từ pointer event
  - Đặt `pointer-events: none` để tooltip không chặn hover/click scene
  - Thêm style compact, readable trên nền scene tối
  - Không render trên touch-only interaction nếu không có hover state
  - _Requirements: 4.1, 4.2, 4.3, 4.5_

- [ ] 9. Implement InfoOverlayRoot và event isolation
  - Tạo `src/components/InfoOverlayRoot.tsx`
  - Root overlay phủ fullscreen với `pointer-events: none`
  - Các phần tử tương tác như InfoPanel/FpsCounter dùng `pointer-events: auto`
  - Chặn propagation cho click/scroll trong InfoPanel để không trigger clear selection của Scene
  - Đảm bảo overlay không phá fullscreen canvas
  - _Requirements: 1.2, 1.3, 5.1, 5.4_

- [ ] 10. Implement InfoPanel component
  - Tạo `src/components/InfoPanel.tsx`
  - Render title, type, rows từ mapper và mô tả
  - Thêm nút đóng X gọi `clearSelection()`
  - Render scale note rõ ràng rằng kích thước và khoảng cách trong Scene không theo tỷ lệ thực
  - Đặt scale note ở header/footer sticky để không bị ẩn khi scroll nội dung
  - _Requirements: 1.1, 1.3, 2.1, 2.2, 2.3, 7.1, 7.2_

- [ ] 11. Implement responsive layout cho InfoPanel
  - Desktop `> 768px`: panel nằm bên phải, width tối đa 320px
  - Mobile `<= 768px`: panel nằm phía dưới màn hình
  - Nội dung dài scroll trong panel, không scroll toàn Scene phía sau
  - Resize qua ngưỡng 768px đổi layout bằng CSS media query, không reload
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 12. Implement GlowEffectLayer
  - Tạo `src/celestial-info/GlowEffectLayer.tsx`
  - Render halo/glow màu vàng cho selected solar-system body
  - Render glow/outline phù hợp cho galaxy proxy khi selected id là `milky-way`
  - Khi panel đóng hoặc selection clear, unmount glow
  - Đảm bảo chỉ một GlowEffect active tại một thời điểm
  - Đảm bảo glow không nhấp nháy do render loop
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 6.1_

- [ ] 13. Implement FpsCounter DevOverlay
  - Tạo `src/components/FpsCounter.tsx`
  - Chỉ render khi `import.meta.env.DEV === true`
  - Lấy FPS từ `scene-renderer`/PerformanceMonitor; không tạo bộ đo FPS riêng trong spec này
  - Cập nhật hiển thị ít nhất mỗi 1 giây
  - Đặt counter góc trên bên phải và tránh che InfoPanel desktop nếu cả hai cùng ở cạnh phải
  - _Requirements: 8.1, 8.2, 8.3_

- [ ] 14. Tích hợp feature vào Scene/App
  - Wrap Scene hoặc app shell bằng `CelestialBodyInfoProvider`
  - Truyền adapter `bodies`, `viewMode`, `getInfoTargetData`, `currentFPS` từ `scene-renderer`/`camera-controls`
  - Mount `InfoOverlayRoot`, `InfoPanel`, `Tooltip`, `FpsCounter`, `GlowEffectLayer`
  - Đảm bảo selection state đồng bộ với mesh refs khi body unmount do LOD hoặc view mode change
  - _Requirements: 1.1, 1.4, 3.1, 3.2, 5.1, 6.1, 8.1_

- [ ] 15. Viết component tests cho InfoPanel và overlay
  - Test click body hiển thị InfoPanel đúng nội dung
  - Test nút X đóng panel
  - Test click vùng trống đóng panel
  - Test click trong InfoPanel không bị hiểu là click vùng trống
  - Test scale note luôn render và nằm ngoài vùng scroll body hoặc sticky
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 5.4, 7.1, 7.2_

- [ ] 16. Viết tests cho tooltip behavior
  - Dùng fake timers để test tooltip xuất hiện sau 400ms
  - Test rời hover trước delay thì tooltip không hiện
  - Test body thiếu name không hiện tooltip
  - Test chuyển hover giữa hai body chỉ hiện tooltip mới sau delay
  - Test click body khi tooltip visible sẽ ẩn tooltip và mở InfoPanel
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ] 17. Viết tests cho selection và GlowEffect
  - Test selected body có GlowEffect vàng
  - Test clear selection xóa GlowEffect
  - Test chọn body khác chuyển GlowEffect từ body cũ sang body mới
  - Test không bao giờ có hơn một GlowEffect active
  - Test glow không bị reset khi component re-render
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [ ] 18. Viết tests cho Galaxy View
  - Test Milky Way proxy active trong `Galaxy` view và inactive ngoài `Galaxy` view
  - Test click proxy mở InfoPanel Milky Way
  - Test galaxy fields hiển thị đúng đơn vị năm ánh sáng, số lượng sao, tuổi tỷ năm, loại thiên hà
  - Test field galaxy thiếu dữ liệu hiển thị `Không có dữ liệu`
  - _Requirements: 6.1, 6.2, 6.3_

- [ ] 19. Viết responsive và DevMode tests
  - Test CSS/class layout desktop có max width 320px ở breakpoint lớn hơn 768px
  - Test CSS/class layout mobile chuyển panel xuống dưới ở breakpoint nhỏ hơn hoặc bằng 768px
  - Test content dài scroll trong panel
  - Test FpsCounter render trong DevMode và không render trong production build/mock
  - Test FPS text cập nhật theo interval 1 giây
  - _Requirements: 5.2, 5.3, 5.4, 5.5, 8.1, 8.2, 8.3_

- [ ] 20. Verify end-to-end trong app thật
  - Chạy `npm run typecheck` nếu có script
  - Chạy `npm run lint` nếu có script
  - Chạy `npm run test` nếu có script
  - Chạy app dev và kiểm tra click planet, click empty scene, close button, hover tooltip, highlight, responsive panel, galaxy click, FPS dev overlay
  - Kiểm tra mobile/touch viewport: tap mở panel, layout bottom, hover tooltip không gây lỗi
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 3.1, 4.1, 5.1, 6.1, 7.1, 8.1_

## Notes

- Tasks test có thể được triển khai song song với feature để giữ behavior rõ ràng.
- Galaxy raycast nên dùng hit proxy vì particle raycast khó ổn định và khó test.
- InfoPanel DOM overlay cần event isolation rõ ràng để không làm Scene hiểu nhầm click UI là click vùng trống.
- `FpsCounter` phải reuse `PerformanceMonitor` từ `scene-renderer` thay vì tạo bộ đo FPS thứ hai.

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": ["1"]
    },
    {
      "id": 1,
      "tasks": ["2", "4"]
    },
    {
      "id": 2,
      "tasks": ["3", "7", "8"]
    },
    {
      "id": 3,
      "tasks": ["9", "10"]
    },
    {
      "id": 4,
      "tasks": ["5", "6", "11", "12", "13"]
    },
    {
      "id": 5,
      "tasks": ["14"]
    },
    {
      "id": 6,
      "tasks": ["15", "16", "17", "18", "19"]
    },
    {
      "id": 7,
      "tasks": ["20"]
    }
  ]
}
```
