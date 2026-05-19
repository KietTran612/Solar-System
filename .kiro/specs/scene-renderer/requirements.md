# Requirements Document

## Introduction

Spec **scene-renderer** định nghĩa các yêu cầu cho hệ thống render Scene 3D của ứng dụng Solar System & Galaxy Simulator. Spec này bao gồm việc khởi tạo và render Scene 3D chứa hệ mặt trời, thiên hà Milky Way, cùng các cơ chế tối ưu hóa hiệu năng render. Đây là nền tảng render cốt lõi mà các spec `camera-controls`, `celestial-body-info`, và `time-travel-data` đều phụ thuộc vào.

**Phụ thuộc vào:** `project-setup`

**Framework:** React + React Three Fiber (Three.js) + Vite

---

## Glossary

- **Scene**: Không gian 3D chứa tất cả các vật thể thiên thể được render bởi Three.js/React Three Fiber.
- **CelestialBody**: Vật thể thiên thể bao gồm ngôi sao, hành tinh, vệ tinh; được render trong Scene.
- **SolarSystem**: Hệ mặt trời gồm Mặt Trời ở trung tâm và 8 hành tinh (Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune) cùng các vệ tinh.
- **Galaxy**: Thiên hà Milky Way được mô phỏng dạng đĩa xoắn ốc bằng ParticleSystem với hàng chục nghìn điểm sáng.
- **ParticleSystem**: Hệ thống hạt dùng để render nền sao và thiên hà; sử dụng BufferGeometry và shader tùy chỉnh thay vì individual Mesh.
- **LOD**: Level of Detail — kỹ thuật giảm số lượng polygon của CelestialBody khi vật thể ở xa Camera để tối ưu hiệu năng.
- **Frustum Culling**: Kỹ thuật bỏ qua render các CelestialBody nằm ngoài tầm nhìn (frustum) của Camera.
- **BufferGeometry**: Cấu trúc dữ liệu geometry của Three.js lưu trữ dữ liệu đỉnh (vertex) trực tiếp trong buffer để render hiệu quả.
- **Shader**: Chương trình chạy trên GPU để tính toán màu sắc và vị trí của từng điểm sáng trong ParticleSystem.
- **Camera**: Camera 3D điều khiển góc nhìn và mức zoom trong Scene.
- **InfoPanel**: Bảng thông tin hiển thị chi tiết về CelestialBody được chọn; được sở hữu bởi spec `celestial-body-info` và dùng metadata từ `scene-renderer`.
- **RenderLoop**: Vòng lặp render sử dụng `requestAnimationFrame` để đồng bộ với refresh rate của màn hình.
- **FPS**: Frames Per Second — số khung hình được render mỗi giây, dùng để đo hiệu năng render.

---

## Requirements

### Requirement 1: Khởi Tạo và Render Scene 3D

**User Story:** As a người dùng, I want xem một Scene 3D mô phỏng hệ mặt trời và thiên hà ngay khi mở ứng dụng, so that tôi có thể bắt đầu khám phá vũ trụ mà không cần cấu hình thêm.

#### Acceptance Criteria

1. THE Renderer SHALL khởi tạo một Scene 3D chứa Mặt Trời ở trung tâm và 8 hành tinh (Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune) cùng quỹ đạo tương ứng khi ứng dụng khởi động.
2. THE Renderer SHALL render nền không gian với ít nhất 10.000 ngôi sao nền sử dụng ParticleSystem.
3. THE Renderer SHALL hiển thị thiên hà Milky Way dạng đĩa xoắn ốc ở khoảng cách xa sử dụng ParticleSystem với ít nhất 50.000 điểm sáng.
4. WHEN Scene được khởi tạo, THE Renderer SHALL đặt Camera ở vị trí mặc định cho phép nhìn thấy toàn bộ SolarSystem.
5. THE Renderer SHALL duy trì tốc độ render tối thiểu 30 FPS trên thiết bị có GPU tích hợp hiện đại.
6. WHEN trình duyệt không hỗ trợ WebGL (được phát hiện bởi `project-setup`), THEN THE Renderer SHALL không khởi tạo Scene và nhường quyền hiển thị thông báo lỗi cho `project-setup`.

---

### Requirement 2: Tối Ưu Hóa Hiệu Năng Render

**User Story:** As a người dùng, I want ứng dụng chạy mượt mà trên trình duyệt thông thường, so that tôi có thể trải nghiệm mô phỏng mà không bị giật lag.

#### Acceptance Criteria

1. THE Renderer SHALL sử dụng LOD để giảm số lượng polygon của CelestialBody khi Camera ở xa, đảm bảo tổng số polygon trong Scene không vượt quá 500.000 tại bất kỳ thời điểm nào.
2. THE Renderer SHALL sử dụng Frustum Culling để không render các CelestialBody nằm ngoài tầm nhìn của Camera.
3. THE ParticleSystem SHALL sử dụng BufferGeometry và Shader tùy chỉnh để render hiệu quả; THE ParticleSystem SHALL không sử dụng individual Mesh cho mỗi ngôi sao hoặc điểm sáng.
4. WHEN FPS của ứng dụng giảm xuống mức ≤ 20, THE Renderer SHALL tự động giảm số lượng particle của ParticleSystem xuống 50% để cải thiện hiệu năng.
5. WHILE FPS vẫn ở mức ≤ 20, THE Renderer SHALL không tăng lại số lượng particle của ParticleSystem.
6. THE Renderer SHALL lazy-load texture của các CelestialBody; WHILE texture đang tải, THE Renderer SHALL hiển thị CelestialBody ở trạng thái không có texture hoặc chưa hoàn chỉnh.
7. THE Renderer SHALL sử dụng `requestAnimationFrame` để đồng bộ RenderLoop với refresh rate của màn hình.

---

### Requirement 3: Dữ Liệu Tĩnh Cho CelestialBody

**User Story:** As a nhà phát triển, I want dữ liệu mô tả của các vật thể thiên thể được lưu trữ dưới dạng JSON tĩnh, so that Scene có thể khởi tạo nhanh mà không cần gọi API bên ngoài khi render lần đầu.

#### Acceptance Criteria

1. THE Renderer SHALL lưu trữ dữ liệu mô tả tĩnh (tên, loại, khối lượng, đường kính, nhiệt độ bề mặt, mô tả) của 8 hành tinh, Mặt Trời, và ít nhất 20 vệ tinh tự nhiên lớn trong file JSON tĩnh.
2. THE Renderer SHALL hiển thị kích thước tương đối của các CelestialBody theo tỷ lệ so với nhau; THE Renderer SHALL không hiển thị kích thước và khoảng cách theo tỷ lệ thực để đảm bảo khả năng quan sát.
3. THE Renderer SHALL cung cấp metadata ghi chú rõ ràng rằng kích thước và khoảng cách hiển thị trong Scene không theo tỷ lệ thực để `celestial-body-info` hiển thị trong InfoPanel.
4. IF dữ liệu JSON tĩnh không tải được, THEN THE Renderer SHALL hiển thị thông báo lỗi và không tiếp tục khởi tạo Scene.

---

## Correctness Properties

### Property 1: Bất Biến Polygon Count (LOD Invariant)

**Loại:** Invariant  
**Liên quan đến:** Requirement 2, Acceptance Criteria 1

Tại bất kỳ thời điểm nào trong RenderLoop, tổng số polygon đang được render trong Scene phải không vượt quá 500.000. Thuộc tính này phải được duy trì bất kể vị trí Camera, số lượng CelestialBody hiển thị, hay trạng thái LOD.

```
FOR ALL camera_positions, FOR ALL scene_states:
  total_polygon_count(scene) <= 500_000
```

**Cách kiểm tra:** Property-based test với các vị trí Camera ngẫu nhiên (gần/xa, góc nhìn khác nhau), kiểm tra tổng polygon count sau mỗi frame.

---

### Property 2: Frustum Culling Correctness

**Loại:** Invariant  
**Liên quan đến:** Requirement 2, Acceptance Criteria 2

Mọi CelestialBody nằm hoàn toàn ngoài frustum của Camera đều không được đưa vào draw call. Ngược lại, mọi CelestialBody nằm trong frustum phải được render (trừ khi bị LOD ẩn).

```
FOR ALL celestial_bodies:
  IF NOT intersects_frustum(body, camera):
    body NOT IN render_list
```

**Cách kiểm tra:** Integration test với các vị trí Camera cụ thể, kiểm tra danh sách draw call.

---

### Property 3: FPS Adaptive Particle Reduction (Idempotence)

**Loại:** Idempotence  
**Liên quan đến:** Requirement 2, Acceptance Criteria 4 & 5

Khi FPS ≤ 20, việc giảm particle 50% chỉ xảy ra một lần. Áp dụng cơ chế giảm nhiều lần liên tiếp trong cùng trạng thái FPS ≤ 20 không làm giảm thêm số lượng particle.

```
WHEN fps <= 20:
  reduce_particles(system)  -- giảm xuống 50%
  reduce_particles(system)  -- không giảm thêm
  particle_count == initial_count * 0.5
```

**Cách kiểm tra:** Unit test kích hoạt cơ chế giảm particle nhiều lần, kiểm tra particle count không thay đổi sau lần đầu.

---

### Property 4: Lazy-Load Texture Round-Trip

**Loại:** Round-Trip  
**Liên quan đến:** Requirement 2, Acceptance Criteria 6

Sau khi texture của một CelestialBody được lazy-load thành công, CelestialBody đó phải hiển thị đúng texture đã load. Trạng thái "không có texture" chỉ tồn tại trong khi đang tải.

```
WHEN texture_loaded(body):
  body.material.map == loaded_texture
  body.render_state != "no_texture"
```

**Cách kiểm tra:** Integration test mock texture loading, kiểm tra trạng thái material trước và sau khi load.
