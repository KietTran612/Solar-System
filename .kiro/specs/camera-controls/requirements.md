# Requirements Document

## Introduction

Spec **Camera Controls** định nghĩa toàn bộ hành vi điều khiển Camera trong Scene 3D của ứng dụng Solar System & Galaxy Simulator. Phạm vi bao gồm: zoom in/out bằng chuột và cảm ứng, xoay Camera quanh điểm nhìn, pan trong mặt phẳng ngang, animation di chuyển mượt mà đến CelestialBody, chuyển đổi giữa chế độ xem Solar System và Galaxy, hiển thị label tên, và hệ thống LOD ẩn/hiện vật thể theo khoảng cách Camera.

Spec này phụ thuộc vào **project-setup** (môi trường React + React Three Fiber) và **scene-renderer** (Scene 3D, CelestialBody đã được render).

## Glossary

- **Camera**: Camera 3D trong Scene điều khiển góc nhìn, vị trí, và mức zoom của người dùng.
- **OrbitControls**: Bộ điều khiển (từ thư viện Drei) cho phép xoay, zoom, và pan Camera quanh một điểm nhìn (target).
- **ZoomDistance**: Khoảng cách từ Camera đến điểm nhìn (target), tính bằng đơn vị Three.js. Giới hạn tối thiểu là 2 đơn vị, tối đa là 100.000 đơn vị.
- **PanPlane**: Mặt phẳng vuông góc với hướng nhìn của Camera, dùng làm mặt phẳng dịch chuyển khi người dùng pan.
- **FocusAnimation**: Hiệu ứng di chuyển mượt mà của Camera đến vị trí quan sát tối ưu của một CelestialBody hoặc một ViewMode.
- **ViewMode**: Chế độ xem hiện tại của Camera — `SolarSystem` (nhìn toàn bộ hệ mặt trời) hoặc `Galaxy` (nhìn toàn bộ thiên hà Milky Way).
- **Label**: Nhãn tên hiển thị trong Scene 3D gắn với một CelestialBody, hiển thị hoặc ẩn tùy theo ZoomDistance và cài đặt người dùng.
- **CelestialBody**: Vật thể thiên thể (ngôi sao, hành tinh, vệ tinh, thiên hà) đã được render bởi scene-renderer.
- **LOD**: Level of Detail — cơ chế ẩn/hiện vật thể hoặc giảm độ phức tạp render dựa trên ZoomDistance để duy trì hiệu năng.
- **Toolbar**: Thanh công cụ ở góc trên bên trái màn hình chứa các nút điều khiển Camera và chế độ xem.

---

## Requirements

### Requirement 1: Zoom In / Zoom Out bằng Con Lăn Chuột

**User Story:** As a người dùng, I want phóng to và thu nhỏ Scene bằng con lăn chuột, so that tôi có thể quan sát chi tiết từng hành tinh hoặc nhìn toàn cảnh thiên hà.

#### Acceptance Criteria

1. WHEN người dùng cuộn con lăn chuột lên, THE Camera SHALL di chuyển gần hơn về phía điểm nhìn hiện tại với tốc độ tỷ lệ thuận với ZoomDistance hiện tại.
2. WHEN người dùng cuộn con lăn chuột xuống, THE Camera SHALL di chuyển xa hơn khỏi điểm nhìn hiện tại với tốc độ tỷ lệ thuận với ZoomDistance hiện tại.
3. THE OrbitControls SHALL giới hạn ZoomDistance tối thiểu là 2 đơn vị và tối đa là 100.000 đơn vị.
4. THE OrbitControls SHALL đảm bảo giá trị ZoomDistance tối thiểu luôn nhỏ hơn giá trị ZoomDistance tối đa.
5. WHEN ZoomDistance đạt giới hạn tối thiểu hoặc tối đa, THE Camera SHALL dừng di chuyển theo hướng đó và giữ nguyên vị trí.

---

### Requirement 2: Xoay Camera

**User Story:** As a người dùng, I want xoay góc nhìn bằng cách giữ và kéo chuột trái, so that tôi có thể quan sát Scene từ nhiều góc độ khác nhau.

#### Acceptance Criteria

1. WHEN người dùng nhấn giữ chuột trái và kéo, THE Camera SHALL xoay quanh điểm nhìn hiện tại theo hướng kéo của chuột.
2. WHEN người dùng thả chuột trái, THE Camera SHALL dừng xoay và giữ nguyên góc nhìn hiện tại.
3. THE OrbitControls SHALL duy trì khoảng cách ZoomDistance không đổi trong suốt thao tác xoay.

---

### Requirement 3: Pan Camera

**User Story:** As a người dùng, I want dịch chuyển ngang góc nhìn bằng cách giữ và kéo chuột phải, so that tôi có thể di chuyển điểm nhìn sang các vùng khác trong Scene mà không thay đổi góc nhìn.

#### Acceptance Criteria

1. WHEN người dùng nhấn giữ chuột phải và kéo, THE Camera SHALL dịch chuyển (pan) trong PanPlane vuông góc với hướng nhìn hiện tại.
2. WHEN người dùng thả chuột phải, THE Camera SHALL dừng pan và giữ nguyên vị trí hiện tại.
3. THE OrbitControls SHALL dịch chuyển cả Camera lẫn điểm nhìn (target) cùng một lượng bằng nhau trong thao tác pan để duy trì hướng nhìn.

---

### Requirement 4: Điều Khiển Cảm Ứng

**User Story:** As a người dùng trên thiết bị cảm ứng, I want điều khiển Camera bằng gesture ngón tay, so that tôi có thể zoom và xoay Scene mà không cần chuột.

#### Acceptance Criteria

1. WHERE thiết bị hỗ trợ màn hình cảm ứng, THE OrbitControls SHALL hỗ trợ gesture pinch-to-zoom để thay đổi ZoomDistance.
2. WHERE thiết bị hỗ trợ màn hình cảm ứng, THE OrbitControls SHALL hỗ trợ gesture swipe một ngón tay để xoay Camera quanh điểm nhìn.
3. WHERE thiết bị hỗ trợ màn hình cảm ứng, THE OrbitControls SHALL hỗ trợ gesture swipe hai ngón tay để pan Camera trong PanPlane.
4. WHERE thiết bị hỗ trợ màn hình cảm ứng, THE OrbitControls SHALL áp dụng cùng giới hạn ZoomDistance (tối thiểu 2, tối đa 100.000 đơn vị) như điều khiển bằng chuột.

---

### Requirement 5: Focus Animation đến CelestialBody

**User Story:** As a người dùng, I want nhấn đúp vào một CelestialBody để Camera tự động di chuyển đến vị trí quan sát tối ưu, so that tôi có thể nhanh chóng tập trung vào vật thể muốn xem mà không cần zoom và xoay thủ công.

#### Acceptance Criteria

1. WHEN người dùng nhấn đúp (double-click) vào một CelestialBody, THE Camera SHALL bắt đầu FocusAnimation di chuyển mượt mà đến vị trí quan sát tối ưu của CelestialBody đó.
2. THE FocusAnimation SHALL hoàn thành trong đúng 1 giây kể từ thời điểm người dùng nhấn đúp.
3. THE FocusAnimation SHALL di chuyển đồng thời cả vị trí Camera lẫn điểm nhìn (target) đến vị trí quan sát tối ưu.
4. WHILE FocusAnimation đang chạy, THE OrbitControls SHALL tạm thời vô hiệu hóa các thao tác zoom, xoay, và pan của người dùng.
5. WHEN FocusAnimation hoàn thành, THE OrbitControls SHALL kích hoạt lại đầy đủ các thao tác zoom, xoay, và pan.
6. IF người dùng nhấn đúp vào một CelestialBody khác trong khi FocusAnimation đang chạy, THEN THE Camera SHALL hủy FocusAnimation hiện tại và bắt đầu FocusAnimation mới đến CelestialBody vừa được chọn.

---

### Requirement 6: Chuyển Đổi ViewMode — Galaxy

**User Story:** As a người dùng, I want nhấn nút "Xem Thiên Hà" để Camera di chuyển đến vị trí nhìn toàn bộ thiên hà, so that tôi có thể khám phá Milky Way ở quy mô lớn.

#### Acceptance Criteria

1. WHEN người dùng nhấn nút "Xem Thiên Hà" trên Toolbar, THE Camera SHALL bắt đầu FocusAnimation di chuyển mượt mà đến vị trí đủ xa để nhìn thấy toàn bộ thiên hà Milky Way dạng đĩa xoắn ốc.
2. THE FocusAnimation chuyển sang ViewMode Galaxy SHALL hoàn thành trong đúng 2 giây.
3. WHEN FocusAnimation chuyển sang ViewMode Galaxy hoàn thành, THE Camera SHALL cập nhật ViewMode hiện tại thành `Galaxy`.
4. WHILE FocusAnimation chuyển ViewMode đang chạy, THE OrbitControls SHALL tạm thời vô hiệu hóa các thao tác của người dùng.
5. WHEN FocusAnimation chuyển ViewMode hoàn thành, THE OrbitControls SHALL kích hoạt lại đầy đủ các thao tác.

---

### Requirement 7: Chuyển Đổi ViewMode — Solar System

**User Story:** As a người dùng, I want nhấn nút "Xem Hệ Mặt Trời" để Camera quay về vị trí mặc định nhìn toàn bộ hệ mặt trời, so that tôi có thể quay lại khám phá hệ mặt trời sau khi xem thiên hà.

#### Acceptance Criteria

1. WHEN người dùng nhấn nút "Xem Hệ Mặt Trời" trên Toolbar, THE Camera SHALL bắt đầu FocusAnimation di chuyển mượt mà về vị trí mặc định nhìn toàn bộ hệ mặt trời.
2. THE FocusAnimation chuyển sang ViewMode SolarSystem SHALL hoàn thành trong đúng 2 giây.
3. WHEN FocusAnimation chuyển sang ViewMode SolarSystem hoàn thành, THE Camera SHALL cập nhật ViewMode hiện tại thành `SolarSystem`.
4. WHILE FocusAnimation chuyển ViewMode đang chạy, THE OrbitControls SHALL tạm thời vô hiệu hóa các thao tác của người dùng.
5. WHEN FocusAnimation chuyển ViewMode hoàn thành, THE OrbitControls SHALL kích hoạt lại đầy đủ các thao tác.

---

### Requirement 8: Reset Camera

**User Story:** As a người dùng, I want nhấn nút reset Camera để quay về vị trí mặc định, so that tôi có thể nhanh chóng định hướng lại khi bị lạc trong Scene.

#### Acceptance Criteria

1. WHEN người dùng nhấn nút reset Camera trên Toolbar, THE Camera SHALL di chuyển mượt mà về vị trí mặc định của ViewMode hiện tại.
2. THE FocusAnimation reset Camera SHALL hoàn thành trong đúng 1 giây.
3. WHEN FocusAnimation reset hoàn thành, THE OrbitControls SHALL kích hoạt lại đầy đủ các thao tác.

---

### Requirement 9: Hiển Thị Label Tên CelestialBody

**User Story:** As a người dùng, I want nhìn thấy tên của các CelestialBody trong Scene khi Camera ở khoảng cách phù hợp, so that tôi có thể nhận biết các vật thể mà không cần click vào từng cái.

#### Acceptance Criteria

1. THE Simulator SHALL hiển thị Label tên cho mỗi CelestialBody khi ZoomDistance nằm trong khoảng phù hợp để Label hiển thị rõ ràng và không chồng chéo lên nhau.
2. WHEN ZoomDistance vượt quá ngưỡng hiển thị của một CelestialBody, THE Simulator SHALL ẩn Label của CelestialBody đó.
3. WHEN người dùng nhấn nút bật/tắt Label trên Toolbar, THE Simulator SHALL ẩn toàn bộ Label nếu đang hiển thị, hoặc hiển thị lại Label theo quy tắc ZoomDistance nếu đang ẩn.
4. IF một CelestialBody không có dữ liệu tên, THEN THE Simulator SHALL không hiển thị Label cho CelestialBody đó.
5. THE Label SHALL luôn quay mặt về phía Camera (billboard behavior) để đảm bảo khả năng đọc từ mọi góc nhìn.

---

### Requirement 10: Hệ Thống LOD theo ZoomDistance

**User Story:** As a người dùng, I want ứng dụng tự động ẩn các chi tiết nhỏ khi zoom ra xa, so that tôi có thể duy trì hiệu năng render mượt mà ở mọi mức zoom.

#### Acceptance Criteria

1. WHEN Camera zoom ra đủ xa, THE LOD SHALL ẩn các chi tiết nhỏ của CelestialBody bao gồm vệ tinh và vành đai.
2. WHEN Camera zoom ra đến khoảng cách cực xa, THE LOD SHALL ẩn cả các hành tinh chính để duy trì hiệu năng render.
3. THE LOD SHALL được phép ẩn bất kỳ vật thể nào (bao gồm hành tinh, vệ tinh, và vành đai) ở bất kỳ ZoomDistance nào khi cần thiết để duy trì hiệu năng render.
4. WHEN Camera zoom vào gần trở lại, THE LOD SHALL hiển thị lại các vật thể đã ẩn theo ngưỡng ZoomDistance tương ứng.

---

### Requirement 11: Toolbar Điều Khiển Camera

**User Story:** As a người dùng, I want có thanh công cụ trực quan ở góc trên bên trái màn hình, so that tôi có thể truy cập nhanh các chức năng điều khiển Camera mà không che khuất Scene.

#### Acceptance Criteria

1. THE Toolbar SHALL được đặt ở góc trên bên trái màn hình và hiển thị overlay lên trên Scene 3D.
2. THE Toolbar SHALL chứa nút "Xem Thiên Hà" để chuyển sang ViewMode Galaxy.
3. THE Toolbar SHALL chứa nút "Xem Hệ Mặt Trời" để chuyển sang ViewMode SolarSystem.
4. THE Toolbar SHALL chứa nút reset Camera để đưa Camera về vị trí mặc định của ViewMode hiện tại.
5. THE Toolbar SHALL chứa nút bật/tắt Label để hiển thị hoặc ẩn toàn bộ Label tên CelestialBody.
6. THE Toolbar SHALL hiển thị trạng thái ViewMode hiện tại (`SolarSystem` hoặc `Galaxy`) để người dùng biết đang ở chế độ xem nào.
