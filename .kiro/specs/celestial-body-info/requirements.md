# Requirements Document

## Introduction

Feature **Celestial Body Info** cung cấp khả năng tương tác với các vật thể thiên thể (CelestialBody) trong Scene 3D: người dùng có thể click vào một CelestialBody để xem thông tin chi tiết trong InfoPanel, hover để xem tooltip tên, và quan sát hiệu ứng highlight trên vật thể đang được chọn. Feature này cũng định nghĩa layout UI responsive cho InfoPanel và các thành phần overlay liên quan.

Feature này phụ thuộc vào:
- **project-setup**: Cung cấp môi trường React + React Three Fiber + Vite đã được cấu hình.
- **scene-renderer**: Cung cấp Scene 3D với các CelestialBody đã được render và dữ liệu tĩnh JSON mô tả từng vật thể.

## Glossary

- **CelestialBody**: Vật thể thiên thể trong Scene 3D bao gồm ngôi sao, hành tinh, vệ tinh, thiên hà — được render bởi scene-renderer.
- **Raycaster**: Cơ chế phát tia từ Camera qua vị trí con trỏ chuột để phát hiện CelestialBody nào đang được trỏ tới hoặc được click.
- **InfoPanel**: Bảng thông tin chi tiết hiển thị dữ liệu của CelestialBody được chọn, xuất hiện dưới dạng UI overlay lên trên Scene 3D.
- **Tooltip**: Nhãn nhỏ hiển thị tên của CelestialBody khi người dùng hover con trỏ chuột lên vật thể đó và dừng lại trong một khoảng thời gian ngắn.
- **GlowEffect**: Hiệu ứng vòng sáng (halo/glow) màu vàng bao quanh CelestialBody đang được chọn để phân biệt với các vật thể khác.
- **Highlight**: Trạng thái trực quan của CelestialBody đang được chọn, được thể hiện bằng GlowEffect.
- **Responsive**: Khả năng layout UI tự điều chỉnh vị trí và kích thước theo chiều rộng màn hình của thiết bị.
- **DevMode**: Chế độ phát triển (development mode) của ứng dụng, được kích hoạt khi chạy với môi trường `NODE_ENV=development` hoặc tương đương trong Vite.

---

## Requirements

### Requirement 1: Click vào CelestialBody để Xem Thông Tin Chi Tiết

**User Story:** As a người dùng, I want nhấp vào một vật thể thiên thể trong Scene 3D để xem thông tin chi tiết của nó, so that tôi có thể học hỏi về các đặc điểm khoa học của vật thể đó.

#### Acceptance Criteria

1. WHEN người dùng click vào một CelestialBody trong Scene 3D, THE Raycaster SHALL xác định CelestialBody được click và THE InfoPanel SHALL hiển thị thông tin chi tiết của CelestialBody đó.
2. WHEN người dùng click vào vùng trống trong Scene (không phải CelestialBody), THE InfoPanel SHALL đóng lại.
3. THE InfoPanel SHALL có nút đóng (X) để người dùng có thể đóng bảng thông tin bất kỳ lúc nào.
4. WHEN InfoPanel đang hiển thị, THE Raycaster SHALL tiếp tục nhận diện click vào CelestialBody khác và THE InfoPanel SHALL cập nhật nội dung sang CelestialBody mới được click.

---

### Requirement 2: Nội Dung Hiển Thị trong InfoPanel

**User Story:** As a người dùng, I want InfoPanel hiển thị đầy đủ các thông số khoa học của vật thể thiên thể, so that tôi có thể nắm bắt được các đặc điểm quan trọng của vật thể đó.

#### Acceptance Criteria

1. THE InfoPanel SHALL hiển thị các trường thông tin sau của CelestialBody được chọn: tên, loại vật thể, khối lượng (đơn vị kg), đường kính (đơn vị km), khoảng cách từ Mặt Trời (đơn vị km hoặc AU), chu kỳ quỹ đạo (đơn vị ngày hoặc năm), chu kỳ tự quay (đơn vị giờ hoặc ngày), nhiệt độ bề mặt trung bình (đơn vị °C), và mô tả ngắn.
2. IF một trường thông tin cụ thể của CelestialBody không có dữ liệu trong nguồn dữ liệu tĩnh JSON, THEN THE InfoPanel SHALL hiển thị chuỗi "Không có dữ liệu" cho trường đó thay vì để trống hoặc hiển thị giá trị null/undefined.
3. THE InfoPanel SHALL hiển thị từng trường thông tin một cách độc lập; IF một trường thiếu dữ liệu, THEN THE InfoPanel SHALL vẫn hiển thị đầy đủ các trường còn lại có dữ liệu.
4. FOR ALL CelestialBody có dữ liệu đầy đủ trong nguồn JSON, THE InfoPanel SHALL hiển thị đúng và đầy đủ tất cả 9 trường thông tin mà không bỏ sót trường nào (completeness property).

---

### Requirement 3: Highlight CelestialBody Đang Được Chọn

**User Story:** As a người dùng, I want vật thể thiên thể đang được chọn được làm nổi bật trực quan, so that tôi có thể dễ dàng nhận biết vật thể nào đang được hiển thị thông tin trong InfoPanel.

#### Acceptance Criteria

1. WHEN InfoPanel đang hiển thị thông tin của một CelestialBody, THE Simulator SHALL áp dụng GlowEffect màu vàng lên CelestialBody đó để Highlight vật thể được chọn.
2. WHEN InfoPanel đóng lại (do click vùng trống hoặc nhấn nút X), THE Simulator SHALL xóa GlowEffect khỏi CelestialBody trước đó và trả về trạng thái hiển thị bình thường.
3. THE Simulator SHALL chỉ áp dụng GlowEffect lên đúng một CelestialBody tại một thời điểm; WHEN người dùng click sang CelestialBody khác, THE Simulator SHALL chuyển GlowEffect từ vật thể cũ sang vật thể mới.
4. WHILE GlowEffect đang được áp dụng, THE Simulator SHALL duy trì GlowEffect liên tục mà không bị tắt hoặc nhấp nháy do render loop.

---

### Requirement 4: Tooltip Khi Hover CelestialBody

**User Story:** As a người dùng, I want thấy tên của vật thể thiên thể khi di chuyển chuột qua nó, so that tôi có thể nhận biết nhanh tên vật thể mà không cần click vào.

#### Acceptance Criteria

1. WHEN người dùng di chuyển con trỏ chuột qua một CelestialBody và con trỏ dừng lại trên vật thể đó trong khoảng thời gian từ 300ms đến 500ms, THE Simulator SHALL hiển thị Tooltip chứa tên của CelestialBody đó.
2. IF CelestialBody không có dữ liệu tên trong nguồn dữ liệu tĩnh JSON, THEN THE Simulator SHALL không hiển thị Tooltip cho vật thể đó.
3. WHEN con trỏ chuột rời khỏi CelestialBody, THE Simulator SHALL ẩn Tooltip ngay lập tức.
4. WHEN Tooltip đang hiển thị và người dùng click vào CelestialBody, THE Simulator SHALL ẩn Tooltip và hiển thị InfoPanel.
5. THE Simulator SHALL chỉ hiển thị tối đa một Tooltip tại một thời điểm; WHEN con trỏ di chuyển từ CelestialBody này sang CelestialBody khác, THE Simulator SHALL ẩn Tooltip cũ trước khi hiển thị Tooltip mới sau khoảng trễ tương ứng.

---

### Requirement 5: Layout UI Responsive

**User Story:** As a người dùng, I want giao diện InfoPanel hiển thị phù hợp trên cả màn hình lớn và màn hình nhỏ, so that tôi có thể sử dụng ứng dụng trên nhiều loại thiết bị khác nhau.

#### Acceptance Criteria

1. THE Simulator SHALL hiển thị Scene 3D chiếm toàn bộ màn hình (fullscreen canvas) với InfoPanel và các thành phần UI khác được overlay lên trên Scene.
2. WHILE chiều rộng màn hình lớn hơn 768px, THE InfoPanel SHALL hiển thị ở bên phải màn hình với chiều rộng tối đa 320px.
3. WHEN chiều rộng màn hình nhỏ hơn hoặc bằng 768px, THE InfoPanel SHALL chuyển sang hiển thị ở phía dưới màn hình thay vì bên phải.
4. WHILE InfoPanel hiển thị nội dung dài hơn chiều cao khả dụng, THE InfoPanel SHALL cho phép cuộn nội dung bên trong mà không ảnh hưởng đến Scene 3D phía sau.
5. WHEN chiều rộng màn hình thay đổi (ví dụ: xoay thiết bị hoặc resize cửa sổ trình duyệt) và vượt qua ngưỡng 768px theo bất kỳ chiều nào, THE Simulator SHALL điều chỉnh vị trí InfoPanel tương ứng mà không cần tải lại trang.

---

### Requirement 6: Click vào Thiên Hà trong Galaxy View

**User Story:** As a người dùng, I want nhấp vào thiên hà Milky Way khi đang ở chế độ xem thiên hà để xem thông tin chi tiết, so that tôi có thể tìm hiểu về thiên hà của chúng ta.

#### Acceptance Criteria

1. WHEN người dùng click vào thiên hà Milky Way trong ViewMode Galaxy, THE Raycaster SHALL xác định thiên hà được click và THE InfoPanel SHALL hiển thị thông tin về thiên hà Milky Way.
2. THE InfoPanel SHALL hiển thị các thông tin sau về thiên hà Milky Way: đường kính (đơn vị năm ánh sáng), số lượng ngôi sao ước tính, tuổi (đơn vị tỷ năm), và loại thiên hà.
3. IF một trường thông tin của thiên hà Milky Way không có dữ liệu, THEN THE InfoPanel SHALL hiển thị "Không có dữ liệu" cho trường đó thay vì để trống.

---

### Requirement 7: Ghi Chú Tỷ Lệ Hiển Thị trong InfoPanel

**User Story:** As a người dùng, I want InfoPanel ghi chú rõ ràng rằng kích thước và khoảng cách hiển thị không theo tỷ lệ thực, so that tôi không bị nhầm lẫn về tỷ lệ thực tế của các vật thể thiên thể.

#### Acceptance Criteria

1. THE InfoPanel SHALL hiển thị ghi chú rõ ràng rằng kích thước và khoảng cách hiển thị trong Scene không theo tỷ lệ thực tế.
2. THE ghi chú SHALL xuất hiện ở vị trí dễ thấy trong InfoPanel, không bị ẩn khi cuộn nội dung.

---

### Requirement 8: FPS Counter trong DevMode

**User Story:** As a developer, I want xem chỉ số FPS trong quá trình phát triển, so that tôi có thể theo dõi hiệu năng render khi tích hợp các tính năng tương tác mới.

#### Acceptance Criteria

1. WHERE ứng dụng đang chạy trong DevMode, THE Simulator SHALL hiển thị chỉ số FPS hiện tại ở góc trên bên phải màn hình.
2. WHERE ứng dụng đang chạy trong DevMode, THE Simulator SHALL cập nhật chỉ số FPS ít nhất mỗi 1 giây một lần để phản ánh hiệu năng render thực tế.
3. WHERE ứng dụng không chạy trong DevMode (production build), THE Simulator SHALL không hiển thị FPS counter để tránh ảnh hưởng đến giao diện người dùng cuối.
