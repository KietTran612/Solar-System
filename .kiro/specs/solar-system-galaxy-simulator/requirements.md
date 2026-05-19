# Requirements Document

## Introduction

Ứng dụng **Solar System & Galaxy Simulator** là một trình mô phỏng thiên văn học tương tác chạy trên trình duyệt web. Người dùng có thể quan sát hệ mặt trời và thiên hà theo thời gian thực, phóng to/thu nhỏ để khám phá các vật thể thiên thể, nhấp vào hành tinh/ngôi sao/thiên hà để xem thông tin chi tiết, và điều khiển thời gian để quan sát sự thay đổi vị trí và trạng thái của các vật thể theo dòng lịch sử.

**Framework được chọn:** React + React Three Fiber (Three.js) + Vite
- React Three Fiber là lớp React wrapper cho Three.js, cho phép render 3D WebGL hiệu năng cao
- Vite cung cấp môi trường phát triển nhanh và build tối ưu
- Drei (helper library cho R3F) cung cấp sẵn OrbitControls, Stars, và các tiện ích 3D

## Glossary

- **Simulator**: Ứng dụng web mô phỏng thiên văn học chạy trên trình duyệt
- **Scene**: Không gian 3D chứa tất cả các vật thể thiên thể được render bởi Three.js
- **CelestialBody**: Vật thể thiên thể bao gồm ngôi sao, hành tinh, vệ tinh, thiên hà
- **SolarSystem**: Hệ mặt trời gồm Mặt Trời và 8 hành tinh cùng các vệ tinh của chúng
- **Galaxy**: Thiên hà được mô phỏng bằng hàng triệu điểm sáng (particle system)
- **Camera**: Camera 3D điều khiển góc nhìn và mức zoom trong Scene
- **OrbitControls**: Bộ điều khiển cho phép xoay, zoom, và pan Camera
- **TimeController**: Thành phần điều khiển tốc độ và chiều của thời gian mô phỏng
- **InfoPanel**: Bảng thông tin hiển thị chi tiết về CelestialBody được chọn
- **Raycaster**: Cơ chế phát tia từ Camera để phát hiện CelestialBody được click
- **SimulationTime**: Thời gian nội bộ của mô phỏng, có thể tua nhanh/chậm/ngược
- **OrbitalMechanics**: Hệ thống tính toán vị trí quỹ đạo dựa trên các tham số Kepler
- **ParticleSystem**: Hệ thống hạt dùng để render thiên hà với hàng triệu ngôi sao
- **LOD**: Level of Detail — kỹ thuật giảm độ phức tạp render khi vật thể ở xa Camera
- **Ephemeris**: Bảng dữ liệu vị trí và vận tốc của vật thể thiên thể tại các thời điểm cụ thể, tính theo hệ tọa độ thiên văn chuẩn
- **JPL_Horizons**: Hệ thống API của NASA Jet Propulsion Laboratory cung cấp ephemeris chính xác cho các vật thể trong hệ mặt trời tại bất kỳ thời điểm nào (quá khứ và tương lai), truy cập qua https://ssd.jpl.nasa.gov/api/horizons.api
- **SBDB**: Small-Body Database — cơ sở dữ liệu của NASA JPL chứa thông tin về các tiểu hành tinh, sao chổi và các vật thể nhỏ trong hệ mặt trời
- **EphemerisCache**: Bộ nhớ đệm lưu trữ dữ liệu ephemeris đã fetch theo khoảng thời gian (time range) để tránh gọi API lặp lại khi người dùng tua thời gian trong phạm vi đã cache
- **KeplerFallback**: Cơ chế tính toán vị trí quỹ đạo cục bộ bằng công thức Kepler với tham số J2000 epoch được bundle sẵn, dùng khi JPL_Horizons API không khả dụng

---

## Requirements

### Requirement 1: Khởi tạo và Render Scene 3D

**User Story:** As a người dùng, I want xem một Scene 3D mô phỏng hệ mặt trời và thiên hà ngay khi mở ứng dụng, so that tôi có thể bắt đầu khám phá vũ trụ mà không cần cấu hình thêm.

#### Acceptance Criteria

1. THE Simulator SHALL render một Scene 3D chứa Mặt Trời ở trung tâm, 8 hành tinh (Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune) với quỹ đạo tương ứng khi ứng dụng khởi động.
2. THE Simulator SHALL render nền không gian với ít nhất 10.000 ngôi sao nền sử dụng ParticleSystem.
3. THE Simulator SHALL hiển thị một thiên hà Milky Way dạng đĩa xoắn ốc ở khoảng cách xa sử dụng ParticleSystem với ít nhất 50.000 điểm sáng.
4. WHEN Scene được khởi tạo, THE Simulator SHALL đặt Camera ở vị trí mặc định cho phép nhìn thấy toàn bộ hệ mặt trời.
5. THE Simulator SHALL duy trì tốc độ render tối thiểu 30 FPS trên thiết bị có GPU tích hợp hiện đại.
6. WHEN trình duyệt không hỗ trợ WebGL, THEN THE Simulator SHALL hiển thị thông báo lỗi rõ ràng yêu cầu người dùng sử dụng trình duyệt hỗ trợ WebGL.

---

### Requirement 2: Điều khiển Camera (Zoom In / Zoom Out)

**User Story:** As a người dùng, I want phóng to và thu nhỏ Scene bằng chuột hoặc cảm ứng, so that tôi có thể quan sát chi tiết từng hành tinh hoặc nhìn toàn cảnh thiên hà.

#### Acceptance Criteria

1. WHEN người dùng cuộn con lăn chuột lên, THE Camera SHALL di chuyển gần hơn về phía điểm nhìn hiện tại với tốc độ tỷ lệ thuận với khoảng cách hiện tại.
2. WHEN người dùng cuộn con lăn chuột xuống, THE Camera SHALL di chuyển xa hơn khỏi điểm nhìn hiện tại với tốc độ tỷ lệ thuận với khoảng cách hiện tại.
3. THE Camera SHALL giới hạn khoảng cách zoom tối thiểu là 2 đơn vị (không xuyên qua bề mặt vật thể) và tối đa là 100.000 đơn vị (đủ để nhìn thấy thiên hà); khoảng cách tối thiểu phải luôn nhỏ hơn khoảng cách tối đa.
4. WHEN người dùng nhấn giữ chuột trái và kéo, THE Camera SHALL xoay quanh điểm nhìn hiện tại.
5. WHEN người dùng nhấn giữ chuột phải và kéo, THE Camera SHALL dịch chuyển ngang (pan) trong mặt phẳng vuông góc với hướng nhìn.
6. WHERE thiết bị hỗ trợ cảm ứng, THE Camera SHALL hỗ trợ gesture pinch-to-zoom và swipe-to-rotate.
7. WHEN người dùng nhấn đúp vào một CelestialBody, THE Camera SHALL di chuyển mượt mà (animation 1 giây) đến vị trí quan sát tối ưu của CelestialBody đó.

---

### Requirement 3: Tương tác Click để Xem Thông Tin Chi Tiết

**User Story:** As a người dùng, I want nhấp vào hành tinh, ngôi sao, hoặc thiên hà để xem thông tin chi tiết, so that tôi có thể học hỏi về các vật thể thiên thể.

#### Acceptance Criteria

1. WHEN người dùng click vào một CelestialBody, THE Raycaster SHALL xác định CelestialBody được click và THE InfoPanel SHALL hiển thị thông tin chi tiết của CelestialBody đó.
2. THE InfoPanel SHALL hiển thị các thông tin: tên, loại vật thể, khối lượng (kg), đường kính (km), khoảng cách từ Mặt Trời (km hoặc AU), chu kỳ quỹ đạo (ngày/năm), chu kỳ tự quay (giờ/ngày), nhiệt độ bề mặt trung bình (°C), và mô tả ngắn.
3. WHEN người dùng click vào vùng trống trong Scene (không phải CelestialBody), THE InfoPanel SHALL đóng lại.
4. WHEN InfoPanel đang hiển thị, THE Simulator SHALL highlight CelestialBody được chọn bằng vòng sáng (glow effect) màu vàng.
5. WHEN người dùng di chuyển chuột qua một CelestialBody và con trỏ dừng lại trên vật thể đó, THE Simulator SHALL hiển thị tooltip nhỏ chứa tên của CelestialBody đó sau một khoảng trễ ngắn; IF CelestialBody không có dữ liệu tên, THEN THE Simulator SHALL không hiển thị tooltip.
6. THE InfoPanel SHALL có nút đóng (X) để người dùng có thể đóng bảng thông tin.
7. IF một trường thông tin cụ thể của CelestialBody không có dữ liệu, THEN THE InfoPanel SHALL hiển thị "Không có dữ liệu" cho từng trường đó thay vì để trống.

---

### Requirement 4: Điều Khiển Thời Gian Mô Phỏng

**User Story:** As a người dùng, I want tua thời gian về quá khứ và tương lai, so that tôi có thể quan sát sự thay đổi vị trí và trạng thái của các vật thể thiên thể theo dòng lịch sử với dữ liệu thiên văn chính xác.

#### Acceptance Criteria

1. THE Simulator SHALL hiển thị một thanh điều khiển thời gian (TimeController) ở phía dưới màn hình chứa: nút Play/Pause, nút tua ngược, nút tua nhanh, thanh trượt tốc độ, và hiển thị ngày/giờ hiện tại của SimulationTime.
2. WHEN người dùng nhấn nút Play, THE TimeController SHALL bắt đầu tiến SimulationTime theo tốc độ hiện tại.
3. WHEN người dùng nhấn nút Pause, THE TimeController SHALL dừng SimulationTime tại thời điểm hiện tại.
4. THE TimeController SHALL hỗ trợ các mức tốc độ: 1x (thời gian thực), 10x, 100x, 1.000x, 10.000x, 100.000x (1 giây thực = 100.000 giây mô phỏng).
5. WHEN người dùng kéo thanh trượt tốc độ sang trái (giá trị âm), THE TimeController SHALL chạy SimulationTime ngược chiều (về quá khứ) với tốc độ tương ứng.
6. WHEN SimulationTime thay đổi, THE OrbitalMechanics SHALL tính toán lại vị trí của tất cả CelestialBody bằng cách truy vấn EphemerisCache trước; IF dữ liệu chưa có trong EphemerisCache, THEN THE OrbitalMechanics SHALL gọi JPL_Horizons API để fetch ephemeris cho khoảng thời gian đó; WHILE fetch đang diễn ra, THE Simulator SHALL hiển thị vị trí xấp xỉ dựa trên dữ liệu cũ hoặc nội suy.
7. THE Simulator SHALL hiển thị SimulationTime theo định dạng "DD/MM/YYYY HH:MM:SS" trong TimeController.
8. WHEN người dùng nhấn nút "Về Hiện Tại", THE TimeController SHALL đặt lại SimulationTime về thời điểm thực tế hiện tại và đặt tốc độ về 1x.
9. WHEN người dùng tua thời gian đến một khoảng thời gian mới chưa có trong EphemerisCache, THE Simulator SHALL hiển thị trạng thái loading trong khi fetch ephemeris từ JPL_Horizons API; IF fetch hoàn thành trong vòng 100ms, THEN THE Simulator SHALL không hiển thị loading indicator để tránh visual flicker.
10. WHEN người dùng tua thời gian liên tục, THE EphemerisCache SHALL prefetch ephemeris cho khoảng thời gian tiếp theo (±1 khoảng cache) để giảm độ trễ hiển thị.

---

### Requirement 5: Chế Độ Xem Thiên Hà

**User Story:** As a người dùng, I want chuyển đổi giữa chế độ xem hệ mặt trời và chế độ xem thiên hà, so that tôi có thể khám phá cả hai quy mô không gian khác nhau.

#### Acceptance Criteria

1. THE Simulator SHALL cung cấp nút "Xem Thiên Hà" và "Xem Hệ Mặt Trời" để chuyển đổi giữa hai chế độ xem.
2. WHEN người dùng nhấn "Xem Thiên Hà", THE Camera SHALL di chuyển mượt mà (animation 2 giây) đến vị trí đủ xa để nhìn thấy toàn bộ thiên hà Milky Way dạng đĩa xoắn ốc.
3. WHEN người dùng nhấn "Xem Hệ Mặt Trời", THE Camera SHALL di chuyển mượt mà (animation 2 giây) về vị trí mặc định nhìn toàn bộ hệ mặt trời.
4. WHEN người dùng click vào thiên hà trong chế độ xem thiên hà, THE InfoPanel SHALL hiển thị thông tin về thiên hà Milky Way (đường kính, số lượng ngôi sao ước tính, tuổi, loại thiên hà).
5. THE Simulator SHALL hiển thị nhãn tên (label) cho các CelestialBody chính khi Camera ở khoảng cách phù hợp để nhìn thấy nhãn rõ ràng.
6. WHEN Camera zoom ra đủ xa, THE Simulator SHALL ẩn các chi tiết nhỏ (vệ tinh, vành đai) và ở khoảng cách cực xa SHALL ẩn cả các hành tinh chính như một phần của hệ thống LOD; THE LOD system SHALL được phép ẩn bất kỳ vật thể nào (bao gồm hành tinh và vành đai) ở bất kỳ khoảng cách nào khi cần thiết để duy trì hiệu năng render.

---

### Requirement 6: Hiệu Năng và Tối Ưu Hóa

**User Story:** As a người dùng, I want ứng dụng chạy mượt mà trên trình duyệt thông thường, so that tôi có thể trải nghiệm mô phỏng mà không bị giật lag.

#### Acceptance Criteria

1. THE Simulator SHALL sử dụng LOD để giảm số lượng polygon của CelestialBody khi Camera ở xa, đảm bảo tổng số polygon trong Scene không vượt quá 500.000 tại bất kỳ thời điểm nào.
2. THE Simulator SHALL sử dụng frustum culling để không render các CelestialBody nằm ngoài tầm nhìn của Camera.
3. THE ParticleSystem của thiên hà SHALL sử dụng BufferGeometry và shader tùy chỉnh để render hiệu quả, không sử dụng individual Mesh cho mỗi ngôi sao.
4. WHEN ứng dụng chạy trên thiết bị có hiệu năng thấp (FPS ≤ 20), THE Simulator SHALL tự động giảm số lượng particle của ParticleSystem xuống 50% để cải thiện hiệu năng; WHILE FPS vẫn ở mức ≤ 20, THE Simulator SHALL không tăng lại số lượng particle.
5. THE Simulator SHALL lazy-load texture của các CelestialBody; trong khi texture đang tải, CelestialBody có thể hiển thị không có texture hoặc ở trạng thái chưa hoàn chỉnh.
6. THE Simulator SHALL sử dụng requestAnimationFrame để đồng bộ render loop với refresh rate của màn hình.

---

### Requirement 7: Giao Diện Người Dùng (UI)

**User Story:** As a người dùng, I want giao diện điều khiển trực quan và không che khuất Scene 3D, so that tôi có thể tương tác dễ dàng trong khi vẫn quan sát được mô phỏng.

#### Acceptance Criteria

1. THE Simulator SHALL hiển thị Scene 3D chiếm toàn bộ màn hình (fullscreen canvas) với các thành phần UI được overlay lên trên.
2. THE Simulator SHALL hiển thị thanh công cụ (toolbar) ở góc trên bên trái chứa: nút chuyển chế độ xem, nút reset Camera, và nút bật/tắt nhãn tên.
3. THE TimeController SHALL được đặt ở phía dưới màn hình và có thể thu gọn (collapse) để không che khuất Scene.
4. THE InfoPanel SHALL xuất hiện ở bên phải màn hình với chiều rộng tối đa 320px và có thể cuộn nội dung nếu thông tin dài.
5. WHEN màn hình có chiều rộng nhỏ hơn hoặc bằng 768px, THE Simulator SHALL điều chỉnh layout để InfoPanel hiển thị ở phía dưới màn hình thay vì bên phải.
6. THE Simulator SHALL hỗ trợ khả năng dark theme với nền đen và chữ trắng/xám phù hợp với chủ đề không gian vũ trụ; dark theme không cần phải được kích hoạt mặc định.
7. THE Simulator SHALL hiển thị chỉ số FPS ở góc trên bên phải trong chế độ phát triển (development mode).

---

### Requirement 8: Dữ Liệu Thiên Văn Học

**User Story:** As a người dùng, I want dữ liệu về các vật thể thiên thể phản ánh vị trí và thông tin khoa học thực tế theo thời gian, so that tôi có thể tin tưởng vào tính chính xác của mô phỏng khi tua thời gian về quá khứ hoặc tương lai.

#### Acceptance Criteria

1. THE Simulator SHALL lưu trữ dữ liệu mô tả tĩnh (tên, loại, khối lượng, đường kính, nhiệt độ bề mặt, mô tả) của 8 hành tinh, Mặt Trời, và ít nhất 20 vệ tinh tự nhiên lớn trong file JSON tĩnh vì các thông tin này không thay đổi theo thời gian.
2. THE OrbitalMechanics SHALL sử dụng JPL_Horizons API để lấy ephemeris (vị trí và vận tốc) chính xác của tất cả CelestialBody tại SimulationTime hiện tại.
3. THE Simulator SHALL sử dụng SBDB API để lấy dữ liệu bổ sung cho các tiểu hành tinh và vật thể nhỏ trong hệ mặt trời.
4. THE Simulator SHALL hiển thị kích thước tương đối của các CelestialBody theo tỷ lệ so với nhau (không theo tỷ lệ thực với khoảng cách để đảm bảo khả năng quan sát).
5. IF JPL_Horizons API không khả dụng, THEN THE OrbitalMechanics SHALL tự động chuyển sang KeplerFallback sử dụng tham số quỹ đạo J2000 epoch được bundle sẵn và THE Simulator SHALL hiển thị thông báo cảnh báo rằng đang dùng dữ liệu xấp xỉ.
6. THE Simulator SHALL ghi chú rõ ràng trong InfoPanel rằng kích thước và khoảng cách hiển thị không theo tỷ lệ thực để tránh nhầm lẫn cho người dùng.

---

### Requirement 9: Tích Hợp API và Quản Lý Dữ Liệu Ephemeris

**User Story:** As a người dùng, I want ứng dụng tự động lấy dữ liệu vị trí thiên thể chính xác từ NASA và cache thông minh, so that tôi có thể tua thời gian mượt mà mà không bị gián đoạn do gọi API liên tục.

#### Acceptance Criteria

1. WHEN ứng dụng khởi động, THE Simulator SHALL fetch ephemeris từ JPL_Horizons API cho khoảng thời gian mặc định (±30 ngày từ thời điểm hiện tại) và lưu vào EphemerisCache.
2. THE EphemerisCache SHALL lưu trữ ephemeris theo đơn vị time range (mỗi chunk tương ứng 30 ngày) và tra cứu theo cặp (celestialBodyId, timeRange) để tránh fetch trùng lặp.
3. WHEN người dùng tua thời gian đến một time range chưa có trong EphemerisCache, THE Simulator SHALL gọi JPL_Horizons API để fetch ephemeris cho time range đó trong vòng 5 giây và cập nhật EphemerisCache.
4. IF JPL_Horizons API trả về lỗi HTTP (4xx, 5xx) hoặc timeout sau 10 giây, THEN THE Simulator SHALL kích hoạt KeplerFallback cho time range đó và ghi log lỗi để hỗ trợ debug.
5. THE EphemerisCache SHALL giới hạn dung lượng tối đa 50MB trong bộ nhớ; WHEN thêm dữ liệu mới sẽ khiến tổng dung lượng vượt quá 50MB, THE EphemerisCache SHALL xóa các time range ít được truy cập nhất (LRU eviction) trước khi lưu dữ liệu mới.
6. WHEN JPL_Horizons API khả dụng trở lại sau khi đã dùng KeplerFallback, THE Simulator SHALL tự động fetch lại ephemeris chính xác cho các time range đang hiển thị và cập nhật vị trí CelestialBody.
7. THE Simulator SHALL không gọi JPL_Horizons API quá 1 lần mỗi giây để tuân thủ rate limit của NASA API.
8. FOR ALL time range đã được fetch từ JPL_Horizons API, nội suy vị trí tại thời điểm bất kỳ trong range đó bằng phép nội suy tuyến tính SHALL cho kết quả sai lệch không quá 0,1% so với giá trị ephemeris tại điểm gần nhất (round-trip accuracy property).
