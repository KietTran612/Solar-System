# Requirements Document

## Introduction

Spec **time-travel-data** bao gồm toàn bộ hệ thống điều khiển thời gian mô phỏng và quản lý dữ liệu ephemeris cho ứng dụng Solar System & Galaxy Simulator. Hệ thống cho phép người dùng tua thời gian về quá khứ và tương lai với dữ liệu thiên văn chính xác từ JPL Horizons API, đồng thời đảm bảo trải nghiệm mượt mà thông qua EphemerisCache thông minh và KeplerFallback khi API không khả dụng.

Spec này phụ thuộc vào:
- **project-setup**: Cơ sở hạ tầng dự án, cấu hình build, và môi trường phát triển
- **scene-renderer**: Hệ thống render 3D, CelestialBody, và Scene đã được thiết lập

## Glossary

- **SimulationTime**: Thời gian nội bộ của mô phỏng, có thể tua nhanh/chậm/ngược; được biểu diễn dưới dạng timestamp UTC và hiển thị theo định dạng "DD/MM/YYYY HH:MM:SS"
- **TimeController**: Thành phần UI điều khiển tốc độ và chiều của SimulationTime, đặt ở phía dưới màn hình, có thể thu gọn
- **OrbitalMechanics**: Hệ thống tính toán và cập nhật vị trí quỹ đạo của tất cả CelestialBody dựa trên SimulationTime
- **Ephemeris**: Bảng dữ liệu vị trí (x, y, z) và vận tốc (vx, vy, vz) của vật thể thiên thể tại các thời điểm cụ thể, tính theo hệ tọa độ thiên văn chuẩn J2000
- **JPL_Horizons**: Hệ thống API của NASA Jet Propulsion Laboratory cung cấp ephemeris chính xác cho các vật thể trong hệ mặt trời tại bất kỳ thời điểm nào (quá khứ và tương lai), truy cập qua `https://ssd.jpl.nasa.gov/api/horizons.api`
- **SBDB**: Small-Body Database — cơ sở dữ liệu của NASA JPL chứa thông tin về các tiểu hành tinh, sao chổi và các vật thể nhỏ trong hệ mặt trời, truy cập qua `https://ssd.jpl.nasa.gov/api/sbdb.api`
- **EphemerisCache**: Bộ nhớ đệm trong bộ nhớ (in-memory) lưu trữ dữ liệu ephemeris đã fetch theo đơn vị TimeRange (chunk 30 ngày), tra cứu theo cặp khóa `(celestialBodyId, timeRange)`, giới hạn tối đa 50MB
- **KeplerFallback**: Cơ chế tính toán vị trí quỹ đạo cục bộ bằng công thức Kepler với tham số J2000 epoch được bundle sẵn trong ứng dụng, dùng khi JPL_Horizons API không khả dụng
- **TimeRange**: Khoảng thời gian 30 ngày liên tiếp dùng làm đơn vị lưu trữ trong EphemerisCache; được xác định bởi thời điểm bắt đầu (start timestamp) và kết thúc (end timestamp)
- **RateLimit**: Giới hạn tần suất gọi JPL_Horizons API không quá 1 request mỗi giây để tuân thủ chính sách sử dụng của NASA
- **Interpolation**: Phép nội suy tuyến tính tính toán vị trí xấp xỉ của CelestialBody tại thời điểm bất kỳ trong một TimeRange dựa trên các điểm ephemeris đã biết; sai lệch cho phép ≤ 0,1% so với giá trị ephemeris tại điểm gần nhất
- **LRU**: Least Recently Used — chiến lược eviction xóa các TimeRange ít được truy cập nhất khi EphemerisCache vượt giới hạn dung lượng

---

## Requirements

### Requirement 1: Giao Diện TimeController

**User Story:** As a người dùng, I want một thanh điều khiển thời gian trực quan ở phía dưới màn hình, so that tôi có thể dễ dàng điều chỉnh tốc độ và chiều của SimulationTime mà không cần rời mắt khỏi Scene.

#### Acceptance Criteria

1. THE TimeController SHALL hiển thị ở phía dưới màn hình và bao gồm các thành phần: nút Play/Pause, nút tua ngược, nút tua nhanh, thanh trượt tốc độ, và ô hiển thị SimulationTime.
2. THE TimeController SHALL hiển thị SimulationTime theo định dạng "DD/MM/YYYY HH:MM:SS" và cập nhật hiển thị mỗi khi SimulationTime thay đổi.
3. THE TimeController SHALL cung cấp nút "Về Hiện Tại" để người dùng có thể reset SimulationTime về thời điểm thực tế.
4. THE TimeController SHALL có thể thu gọn (collapse) và mở rộng (expand) để không che khuất Scene khi người dùng không cần sử dụng.
5. WHEN TimeController ở trạng thái thu gọn, THE TimeController SHALL chỉ hiển thị nút mở rộng và ô hiển thị SimulationTime.

---

### Requirement 2: Điều Khiển Tốc Độ và Chiều Thời Gian

**User Story:** As a người dùng, I want điều chỉnh tốc độ và chiều của SimulationTime bằng các nút và thanh trượt, so that tôi có thể quan sát sự thay đổi vị trí thiên thể theo nhiều tốc độ khác nhau và tua về quá khứ.

#### Acceptance Criteria

1. WHEN người dùng nhấn nút Play, THE TimeController SHALL bắt đầu tiến SimulationTime theo tốc độ hiện tại đang được chọn.
2. WHEN người dùng nhấn nút Pause, THE TimeController SHALL dừng SimulationTime tại thời điểm hiện tại và giữ nguyên trạng thái đó cho đến khi có lệnh tiếp theo.
3. THE TimeController SHALL hỗ trợ đúng 6 mức tốc độ tiến: 1x (thời gian thực), 10x, 100x, 1.000x, 10.000x, và 100.000x (1 giây thực tương đương 100.000 giây mô phỏng).
4. WHEN người dùng kéo thanh trượt tốc độ sang phía trái (giá trị âm), THE TimeController SHALL chạy SimulationTime ngược chiều (về quá khứ) với mức tốc độ tương ứng trong danh sách 6 mức đã định nghĩa.
5. WHEN người dùng nhấn nút tua ngược, THE TimeController SHALL đặt tốc độ về mức âm gần nhất trong danh sách 6 mức và bắt đầu chạy SimulationTime về quá khứ.
6. WHEN người dùng nhấn nút tua nhanh, THE TimeController SHALL tăng tốc độ lên mức tiếp theo trong danh sách 6 mức (nếu chưa ở mức tối đa).
7. WHEN người dùng nhấn nút "Về Hiện Tại", THE TimeController SHALL đặt lại SimulationTime về thời điểm UTC thực tế hiện tại và đặt tốc độ về 1x.

---

### Requirement 3: Cập Nhật Vị Trí Theo SimulationTime

**User Story:** As a người dùng, I want vị trí của các thiên thể được cập nhật chính xác khi SimulationTime thay đổi, so that tôi có thể quan sát đúng vị trí thiên văn học tại thời điểm được chọn.

#### Acceptance Criteria

1. WHEN SimulationTime thay đổi, THE OrbitalMechanics SHALL truy vấn EphemerisCache để lấy dữ liệu vị trí của tất cả CelestialBody tại SimulationTime mới.
2. IF dữ liệu ephemeris tại SimulationTime chưa có trong EphemerisCache, THEN THE OrbitalMechanics SHALL gọi JPL_Horizons API để fetch ephemeris cho TimeRange chứa SimulationTime đó.
3. WHILE fetch ephemeris từ JPL_Horizons API đang diễn ra, THE OrbitalMechanics SHALL tính toán vị trí xấp xỉ của CelestialBody bằng Interpolation từ dữ liệu ephemeris cũ gần nhất đang có trong EphemerisCache.
4. WHEN EphemerisCache có dữ liệu cho TimeRange chứa SimulationTime, THE OrbitalMechanics SHALL sử dụng Interpolation để tính vị trí chính xác tại đúng thời điểm SimulationTime trong TimeRange đó.
5. THE OrbitalMechanics SHALL cập nhật vị trí của tất cả CelestialBody trong Scene mỗi frame render khi SimulationTime đang chạy.

---

### Requirement 4: Hiển Thị Trạng Thái Loading

**User Story:** As a người dùng, I want biết khi nào ứng dụng đang tải dữ liệu ephemeris mới, so that tôi hiểu tại sao vị trí thiên thể chưa được cập nhật chính xác.

#### Acceptance Criteria

1. WHEN người dùng tua SimulationTime đến một TimeRange chưa có trong EphemerisCache, THE TimeController SHALL hiển thị trạng thái loading để thông báo đang fetch dữ liệu.
2. IF fetch ephemeris hoàn thành trong vòng 100ms kể từ khi bắt đầu, THEN THE TimeController SHALL không hiển thị loading indicator để tránh visual flicker.
3. WHEN fetch ephemeris hoàn thành, THE TimeController SHALL ẩn loading indicator và cập nhật vị trí CelestialBody với dữ liệu chính xác.
4. WHILE loading indicator đang hiển thị, THE OrbitalMechanics SHALL tiếp tục hiển thị vị trí xấp xỉ từ Interpolation để Scene không bị trống.

---

### Requirement 5: Prefetch Dữ Liệu Ephemeris

**User Story:** As a người dùng, I want ứng dụng tự động tải trước dữ liệu ephemeris khi tôi đang tua thời gian, so that tôi có thể tua liên tục mà không bị gián đoạn do chờ tải dữ liệu.

#### Acceptance Criteria

1. WHEN người dùng đang tua SimulationTime liên tục theo một chiều, THE EphemerisCache SHALL tự động prefetch ephemeris cho TimeRange tiếp theo theo chiều đang tua (±1 TimeRange so với TimeRange hiện tại).
2. WHEN prefetch hoàn thành, THE EphemerisCache SHALL lưu dữ liệu vào cache và sẵn sàng phục vụ truy vấn mà không cần gọi API thêm.
3. THE EphemerisCache SHALL không prefetch nếu TimeRange tiếp theo đã có trong cache.
4. THE EphemerisCache SHALL tính prefetch request vào RateLimit chung của JPL_Horizons API.

---

### Requirement 6: Khởi Tạo EphemerisCache

**User Story:** As a người dùng, I want ứng dụng tự động tải dữ liệu ephemeris khi khởi động, so that tôi có thể bắt đầu tua thời gian ngay lập tức mà không phải chờ tải dữ liệu.

#### Acceptance Criteria

1. WHEN ứng dụng khởi động, THE EphemerisCache SHALL fetch ephemeris từ JPL_Horizons API cho khoảng thời gian mặc định là ±30 ngày tính từ thời điểm hiện tại và lưu vào cache.
2. THE EphemerisCache SHALL lưu trữ ephemeris theo đơn vị TimeRange (mỗi chunk tương ứng 30 ngày) và tra cứu theo cặp khóa `(celestialBodyId, timeRange)` để tránh fetch trùng lặp.
3. WHEN ứng dụng khởi động và đang fetch dữ liệu ban đầu, THE OrbitalMechanics SHALL sử dụng KeplerFallback để hiển thị vị trí xấp xỉ cho đến khi EphemerisCache có dữ liệu.

---

### Requirement 7: Fetch Ephemeris Theo Yêu Cầu

**User Story:** As a người dùng, I want ứng dụng tự động lấy dữ liệu ephemeris khi tôi tua đến khoảng thời gian mới, so that tôi có thể khám phá bất kỳ thời điểm nào trong lịch sử thiên văn mà không bị giới hạn.

#### Acceptance Criteria

1. WHEN người dùng tua SimulationTime đến một TimeRange chưa có trong EphemerisCache, THE EphemerisCache SHALL gọi JPL_Horizons API để fetch ephemeris cho TimeRange đó và bắt đầu trả dữ liệu chính xác cho các CelestialBody ưu tiên hiện đang hiển thị trong vòng 5 giây, trong khi các CelestialBody còn lại tiếp tục được fetch theo hàng đợi RateLimit.
2. THE EphemerisCache SHALL sử dụng SBDB API để fetch dữ liệu ephemeris bổ sung cho các tiểu hành tinh và vật thể nhỏ không có trong JPL_Horizons.
3. WHEN fetch hoàn thành thành công, THE EphemerisCache SHALL lưu dữ liệu vào cache với khóa `(celestialBodyId, timeRange)` và thông báo cho OrbitalMechanics cập nhật vị trí.

---

### Requirement 8: Xử Lý Lỗi API và KeplerFallback

**User Story:** As a người dùng, I want ứng dụng tiếp tục hoạt động khi JPL Horizons API không khả dụng, so that tôi vẫn có thể sử dụng mô phỏng dù không có kết nối internet ổn định.

#### Acceptance Criteria

1. IF JPL_Horizons API trả về lỗi HTTP (4xx hoặc 5xx), THEN THE EphemerisCache SHALL kích hoạt KeplerFallback cho TimeRange đó và ghi log lỗi bao gồm mã lỗi HTTP, thời điểm xảy ra, và celestialBodyId liên quan.
2. IF JPL_Horizons API không phản hồi trong vòng 10 giây (timeout), THEN THE EphemerisCache SHALL kích hoạt KeplerFallback cho TimeRange đó và ghi log lỗi timeout.
3. WHEN KeplerFallback được kích hoạt, THE OrbitalMechanics SHALL tính toán vị trí CelestialBody bằng công thức Kepler với tham số J2000 epoch được bundle sẵn.
4. WHEN KeplerFallback đang được sử dụng, THE TimeController SHALL hiển thị thông báo cảnh báo rõ ràng rằng đang dùng dữ liệu xấp xỉ (không phải dữ liệu JPL chính xác).
5. IF JPL_Horizons API không khả dụng, THEN THE OrbitalMechanics SHALL tiếp tục hoạt động bình thường với KeplerFallback mà không dừng mô phỏng.

---

### Requirement 9: Phục Hồi Sau Lỗi API

**User Story:** As a người dùng, I want ứng dụng tự động cập nhật lại dữ liệu chính xác khi API phục hồi, so that tôi không cần reload trang để có dữ liệu thiên văn chính xác sau khi kết nối được khôi phục.

#### Acceptance Criteria

1. WHEN JPL_Horizons API khả dụng trở lại sau khi đã kích hoạt KeplerFallback, THE EphemerisCache SHALL tự động fetch lại ephemeris chính xác cho các TimeRange hiện đang hiển thị trong Scene.
2. WHEN fetch lại thành công, THE OrbitalMechanics SHALL cập nhật vị trí CelestialBody từ dữ liệu JPL_Horizons chính xác và THE TimeController SHALL ẩn thông báo cảnh báo KeplerFallback.
3. THE EphemerisCache SHALL kiểm tra khả năng kết nối đến JPL_Horizons API theo chu kỳ 30 giây khi đang ở trạng thái KeplerFallback.

---

### Requirement 10: Quản Lý Dung Lượng EphemerisCache

**User Story:** As a người dùng, I want ứng dụng quản lý bộ nhớ cache hiệu quả, so that ứng dụng không tiêu thụ quá nhiều bộ nhớ khi tôi tua thời gian qua nhiều khoảng thời gian khác nhau.

#### Acceptance Criteria

1. THE EphemerisCache SHALL giới hạn tổng dung lượng dữ liệu lưu trữ tối đa 50MB trong bộ nhớ.
2. WHEN thêm dữ liệu ephemeris mới sẽ khiến tổng dung lượng EphemerisCache vượt quá 50MB, THE EphemerisCache SHALL thực hiện LRU eviction để xóa các TimeRange ít được truy cập nhất trước khi lưu dữ liệu mới.
3. THE EphemerisCache SHALL không xóa TimeRange đang được OrbitalMechanics sử dụng để tính toán vị trí hiện tại, ngay cả khi TimeRange đó là ứng viên LRU.
4. WHEN LRU eviction xảy ra, THE EphemerisCache SHALL ghi log số lượng TimeRange bị xóa và dung lượng được giải phóng.

---

### Requirement 11: Rate Limiting JPL Horizons API

**User Story:** As a nhà phát triển, I want ứng dụng tuân thủ giới hạn tần suất gọi API của NASA, so that tài khoản không bị khóa và ứng dụng hoạt động ổn định lâu dài.

#### Acceptance Criteria

1. THE EphemerisCache SHALL không gọi JPL_Horizons API quá 1 lần mỗi giây (RateLimit).
2. WHEN có nhiều yêu cầu fetch ephemeris đồng thời, THE EphemerisCache SHALL xếp hàng (queue) các request và gửi tuần tự với khoảng cách tối thiểu 1 giây giữa các request.
3. THE EphemerisCache SHALL ưu tiên fetch TimeRange hiện tại (đang hiển thị) trước các TimeRange prefetch trong hàng đợi.
4. WHEN một request trong hàng đợi bị hủy (do người dùng tua sang TimeRange khác), THE EphemerisCache SHALL loại bỏ request đó khỏi hàng đợi để tránh gọi API không cần thiết.

---

### Requirement 12: Độ Chính Xác Nội Suy (Interpolation Accuracy)

**User Story:** As a người dùng, I want vị trí thiên thể được nội suy chính xác giữa các điểm ephemeris, so that chuyển động của các hành tinh trông mượt mà và không có sai lệch đáng kể so với dữ liệu thực.

#### Acceptance Criteria

1. THE OrbitalMechanics SHALL sử dụng Interpolation tuyến tính để tính vị trí CelestialBody tại thời điểm bất kỳ trong một TimeRange dựa trên các điểm ephemeris đã biết.
2. FOR ALL TimeRange đã được fetch từ JPL_Horizons API, kết quả Interpolation tại thời điểm bất kỳ trong TimeRange đó SHALL có sai lệch không quá 0,1% so với giá trị ephemeris tại điểm gần nhất trong TimeRange (round-trip accuracy property).
3. THE OrbitalMechanics SHALL sử dụng Interpolation để tính vị trí xấp xỉ khi đang chờ fetch ephemeris mới, với dữ liệu từ TimeRange gần nhất đang có trong EphemerisCache.
4. IF không có TimeRange nào trong EphemerisCache để thực hiện Interpolation, THEN THE OrbitalMechanics SHALL sử dụng KeplerFallback thay thế.

---

### Requirement 13: Tích Hợp Dữ Liệu SBDB cho Tiểu Hành Tinh

**User Story:** As a người dùng, I want xem vị trí chính xác của các tiểu hành tinh và vật thể nhỏ trong hệ mặt trời, so that tôi có thể khám phá đầy đủ hơn về các vật thể ngoài 8 hành tinh chính.

#### Acceptance Criteria

1. THE EphemerisCache SHALL sử dụng SBDB API để fetch tham số quỹ đạo của các tiểu hành tinh và vật thể nhỏ không có trong JPL_Horizons.
2. WHEN SBDB API trả về tham số quỹ đạo, THE OrbitalMechanics SHALL sử dụng các tham số đó để tính vị trí bằng công thức Kepler tương tự KeplerFallback.
3. IF SBDB API không khả dụng, THEN THE EphemerisCache SHALL sử dụng tham số quỹ đạo J2000 epoch được bundle sẵn cho các tiểu hành tinh đã biết và THE TimeController SHALL hiển thị thông báo cảnh báo tương tự KeplerFallback.

---

### Requirement 14: Correctness Properties cho Cache và Interpolation

**User Story:** As a nhà phát triển, I want các thuộc tính đúng đắn (correctness properties) của EphemerisCache và Interpolation được kiểm tra tự động, so that tôi có thể tin tưởng vào tính chính xác của hệ thống khi deploy.

#### Acceptance Criteria

1. FOR ALL cặp `(celestialBodyId, timeRange)` hợp lệ, tra cứu EphemerisCache sau khi lưu SHALL trả về đúng dữ liệu đã lưu (cache read-after-write invariant).
2. FOR ALL TimeRange đã có trong EphemerisCache, gọi fetch lại cho cùng TimeRange đó SHALL không tạo thêm request API mới (idempotence property).
3. FOR ALL vị trí ephemeris `p` tại thời điểm `t` trong một TimeRange, Interpolation tại `t` SHALL trả về giá trị sai lệch không quá 0,1% so với `p` (interpolation accuracy round-trip property).
4. WHEN EphemerisCache thực hiện LRU eviction, tổng dung lượng sau eviction SHALL nhỏ hơn hoặc bằng 50MB (cache size invariant).
5. FOR ALL trạng thái của EphemerisCache, số lượng request đến JPL_Horizons API trong bất kỳ khoảng thời gian 1 giây nào SHALL không vượt quá 1 (rate limit invariant).
