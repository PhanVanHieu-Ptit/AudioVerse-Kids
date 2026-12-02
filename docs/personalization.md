# Cá nhân hóa không cần tài khoản

Triển khai tại `/settings`. Không có hồ sơ người dùng, tên thật, ngày sinh, dữ liệu sức khỏe, ghi âm hay bảng xếp hạng công khai. Không thêm API, analytics hoặc gửi cấu hình/tiến độ ra mạng. Mỗi trình duyệt/origin có một bộ dữ liệu chung trên thiết bị; không đồng bộ giữa thiết bị.

## Settings schema

TypeScript: `src/types/preferences.ts`. Giá trị mặc định, kiểm tra dữ liệu lúc chạy và migration: `src/lib/storage/settingsSchema.ts`. Mọi lần đọc/ghi đều tạo đối tượng mới từ danh sách trường cho phép; trường không nhận biết bị loại bỏ.

| Trường                                       | Miền giá trị                               | Mặc định           |
| -------------------------------------------- | ------------------------------------------ | ------------------ |
| `contentLevel`                               | `null`, `1`, `2`, `3`                      | `null` (chưa chọn) |
| `favoriteTopics`                             | Mảng ID trong `favoriteTopics`, loại trùng | `[]`               |
| `readingRate`                                | Số hữu hạn từ `0.5` đến `2`                | `1`                |
| `volume`                                     | Số hữu hạn từ `0` đến `1`                  | `0.3`              |
| `backgroundMusic`                            | Boolean                                    | `false`            |
| `controlMode`                                | `standard`, `keyboard`, `sequential`       | `standard`         |
| `theme`                                      | `light`, `dark`                            | `light`            |
| `largeText`, `highContrast`, `reducedMotion` | Boolean                                    | `false`            |
| `voiceGuidance`                              | Boolean                                    | `false`            |
| `guidanceRate`                               | `0.8`, `1`, `1.2`                          | `1`                |
| `guidanceVolume`                             | Số hữu hạn từ `0` đến `1`                  | `0.7`              |
| `guidanceTts`                                | Boolean                                    | `true`             |

Giá trị sai kiểu, vượt miền, `NaN`, vô cực dùng mặc định. Chủ đề là mã nội dung cố định, không phải ô nhập tự do. `guidanceRate`/`guidanceVolume` dành riêng cho hướng dẫn; `readingRate`/`volume` áp dụng cho lời đọc nội dung. Âm lượng nội dung cũng áp dụng cho nhạc tự tạo, âm mẫu và âm trò chơi. Tắt nhạc nền dừng và chặn kênh `music`; nhạc do trẻ chủ động chơi vẫn hoạt động. Không tự phát âm khi mở trang hoặc bật nhạc nền.

Truyện và bài học được sắp xếp ưu tiên theo lựa chọn rõ ràng của người dùng, vẫn giữ toàn bộ nội dung. Bộ lọc URL luôn được ưu tiên. Cấp độ nội dung chỉ là cấp bắt đầu cho trò chơi chưa có tiến độ; tiến độ cũ giữ cấp đã chọn. Kết quả, số lần đúng và hoàn thành không sửa cấu hình, không suy đoán năng lực, không tự chuyển cấp. Trong trò chơi, chuyển cấp vẫn cần bấm lựa chọn.

Chế độ `keyboard` bật phím tắt có phạm vi tại trình phát và khu vực chơi nhạc, bỏ qua các ô nhập. `sequential` ưu tiên bộ điều khiển chọn từng nốt trong khu vườn âm nhạc. Các nút native, Tab, Enter và Space vẫn sử dụng được ở mọi chế độ. Giảm chuyển động của hệ điều hành tiếp tục được tôn trọng.

## Persistence layer

IndexedDB `audioverse-kids`, database version **4**:

| Object store       | Key / giá trị                                                        |
| ------------------ | -------------------------------------------------------------------- |
| `preferences`      | `personalization-v2` → `{ schemaVersion: 2, settings: Preferences }` |
| `activityProgress` | `kind:id` → `{ schemaVersion: 1, progress: ActivityProgress }`       |
| `audioAssets`      | ID tài nguyên → `{ src, blob }`, chỉ tải khi người dùng yêu cầu      |
| `compositions`     | `library` → `{ version: 1, songs: Composition[] }`                   |

Tiến độ gồm ID hoạt động, vị trí, trạng thái hoàn thành, thời điểm cập nhật và snapshot trò chơi/bài học. Snapshot có version riêng; engine kiểm tra tiếp theo ngân hàng câu hỏi và revision bài học hiện tại. Không dùng thời điểm hoặc điểm số để suy đoán cấp độ. Thư viện nhạc chỉ lưu tên **bản nhạc** tự đặt và các bước nốt nhạc, không có trường tên người dùng.

Store Zustand giữ trạng thái tức thời và tuần tự hóa các lần ghi. Repository dùng `storageSession.ts` để đưa các thao tác cục bộ vào chung hàng đợi. Mỗi lần đổi phiên tăng generation; các lượt ghi và phản hồi hydrate của phiên cũ không được áp dụng lại. `transaction.ts` abort khi kiểm tra dữ liệu, API đồng bộ hoặc yêu cầu IndexedDB thất bại.

Khi bị chặn IndexedDB, hết quota hoặc dữ liệu thuộc phiên bản mới hơn, ứng dụng vẫn chạy với bộ nhớ phiên và báo chưa lưu được. Không báo thành công giả. Tiến độ lỗi ghi có thể thử lại; đặt lại/xóa phiên cũng xóa danh sách chờ thử lại.

## Chế độ khách, đặt lại và xóa

- **Lưu trên thiết bị** là mặc định, vẫn không cần tài khoản.
- **Khách** bắt đầu bằng cấu hình mặc định và tiến độ/thư viện nhạc trống. Thay đổi chỉ ở RAM; không đọc hoặc ghi dữ liệu cá nhân đã lưu, không cho tải thêm audio ngoại tuyến. Dữ liệu cục bộ có trước được giữ nguyên. Rời khách bỏ phiên khách và nạp lại dữ liệu cục bộ. Chỉ lựa chọn mode được giữ trong `sessionStorage` của thẻ: tải lại vẫn ở khách nhưng bỏ cài đặt/tiến độ khách. Thẻ mới mặc định local khi không có lựa chọn; nếu sessionStorage bị chặn, khởi đầu guest. Shell PWA vẫn có cache để mở app ngoại tuyến. Kiểm tra chế độ trước mỗi lần bàn giao thiết bị dùng chung.
- **Đặt lại cấu hình** có xác nhận và Hủy. Lưu cấu hình mặc định, giữ tiến độ, nhạc và audio. Trong khách chỉ đặt lại cấu hình phiên khách.
- **Xóa toàn bộ dữ liệu** có xác nhận riêng, kể cả khi đang là khách. Dừng âm thanh, chuyển tạm sang khách, bỏ hàng đợi cũ, chờ thao tác đang ghi, rồi clear cả bốn object store trong một transaction. Xóa thêm key nhạc localStorage cũ. Xóa cả dữ liệu trong RAM; nếu thành công trở lại chế độ trước thao tác. Nếu thất bại, ở lại khách và báo có thể thử xóa lại. Không xóa các key của ứng dụng khác trên cùng origin.

Việc xóa bao phủ dữ liệu người dùng và audio tải chủ động; cache service worker chứa mã ứng dụng/tài nguyên phát hành chung được giữ để ứng dụng còn chạy offline. IndexedDB của trình duyệt có thể bị trình duyệt dọn tự động. Hàng đợi/generation bảo vệ các thao tác trong cùng tab; các tab khác không đồng bộ trạng thái tức thời và nên đóng khi xóa dữ liệu trên thiết bị dùng chung.

## Migration strategy

1. **Cấu trúc DB:** `openDatabase()` nâng v1/v2/v3 lên v4, chỉ tạo store còn thiếu; không xóa store đang có. Kết nối cũ đóng khi nhận yêu cầu nâng version.
2. **Settings cũ:** key `display-v1` (đối tượng không version), hoặc envelope `schemaVersion: 1`, được đọc thành v2. Giữ lựa chọn hiển thị/giọng nói hợp lệ; bổ sung cấu hình mới bằng mặc định. Ghi `personalization-v2` và xóa `display-v1` trong cùng transaction. Có thể chạy lại an toàn.
3. **Tiến độ cũ:** record chưa có envelope là v0; kiểm tra và lọc trường trước khi ghi envelope v1. Record hỏng bị bỏ; nested snapshot không tương thích được engine phục hồi an toàn theo nội dung hiện tại. Kiểm tra toàn bộ version trước khi ghi để không migrate một phần nếu gặp dữ liệu mới hơn.
4. **Nhạc cũ:** lần mở thư viện đọc `audioverse.music.v1` từ localStorage nếu IndexedDB chưa có thư viện. Kiểm tra giới hạn và nốt nhạc, ghi IndexedDB thành công rồi mới xóa key cũ. Dữ liệu cũ hỏng được giữ để phục hồi, UI báo lỗi.
5. **Phiên bản tương lai:** không đoán cách chuyển ngược. Settings/progress/music phiên bản không hỗ trợ bị từ chối đọc/ghi; vẫn dùng được phiên hiện tại. Chỉ thao tác xóa toàn bộ được người dùng xác nhận mới loại bỏ dữ liệu đó. Bản cập nhật sau cần thêm migration rõ ràng và giữ test các version cũ.

## Kiểm thử

- `src/lib/storage/personalization.test.ts`: migration DB v1/v2/v3, loại trường ngoài schema, dữ liệu hỏng/mới hơn, khách không truy cập IndexedDB, phục hồi local, đặt lại giữ tiến độ, xóa mọi store/legacy key, dữ liệu đang ghi/hydrate, lỗi xóa và thử lại.
- `src/lib/music/compositions.test.ts`: nhập localStorage, round-trip IndexedDB, lỗi quota, bảo vệ phiên bản mới hơn.
- `src/features/settings/SettingsPage.test.tsx`: các điều khiển có nhãn, áp dụng lựa chọn, khách/local, xác nhận/Hủy và thông báo thất bại.
- `src/lib/personalization.test.ts`: gợi ý ổn định, giữ mọi nội dung, ưu tiên bộ lọc rõ ràng, không sửa cấp độ nội dung.
- `e2e/personalization.spec.ts`: reload, guest/navigation, reset/delete, migration và kiểm tra khả năng tiếp cận/reflow trên Chromium desktop/mobile/tablet.

Chạy `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, sau đó `npx playwright test e2e/personalization.spec.ts`.
