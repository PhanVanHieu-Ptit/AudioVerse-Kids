# Offline và cài đặt PWA

## Sử dụng

1. Mở bản production qua HTTPS (hoặc localhost). Chờ thông báo giao diện đã sẵn sàng.
2. Vào **Cài đặt → Nội dung ngoại tuyến**, chọn từng gói và xem dung lượng dự kiến. Có gói trò chơi/hướng dẫn, từng truyện, và bài học. Bài học chưa duyệt vẫn chỉ xuất hiện trong luồng xem trước cho giáo viên.
3. Chọn tải, theo dõi số tệp và MB đã lưu. Nút dừng giữ các tệp hoàn chỉnh; lần sau chỉ tải lại tệp thiếu/hỏng. Đóng tab, mất mạng hoặc reload cũng có thể tiếp tục theo từng tệp.
4. Chỉ tắt mạng sau khi gói báo sẵn sàng. Nút tải trên trang truyện dùng cùng cơ chế và bao gồm mọi nhánh/câu hỏi/phản hồi, không chỉ cảnh đã nghe.
5. Trong Cài đặt có hướng dẫn cài PWA. Nút cài đặt chỉ xuất hiện khi nhận được lời mời từ trình duyệt; có hướng dẫn menu và Safari iOS/iPadOS. Cài PWA không đồng nghĩa đã tải nội dung.

**Kiểm tra dung lượng và yêu cầu giữ dữ liệu** dùng Storage API nếu có. `persist()` có thể bị từ chối; `estimate()` chỉ là ước tính. Không có cam kết giữ dữ liệu vĩnh viễn.

## Cơ chế lưu và cập nhật

- `vite-plugin-pwa` dùng `injectManifest`. CacheStorage giữ HTML, CSS, JS kể cả lazy chunks, manifest, icon và audio hướng dẫn/trò chơi/bài học vốn được đóng gói với ứng dụng. Audio truyện và JSON snapshot không precache hàng loạt.
- Manifest precache có SRI SHA-256. Worker kiểm tra đủ mọi URL và checksum trước khi UI báo giao diện sẵn sàng. Manifest/icon trùng do plugin tự bổ sung được hợp nhất theo URL. Audio precache hỗ trợ Range requests.
- `npm run offline:build` tạo `src/content/offline/packages.json` và JSON snapshot có tên chứa hash trong `public/content/`. Mỗi gói ghi version, dung lượng, mọi tài nguyên bắt buộc, kích thước và SHA-256. Build thất bại nếu thiếu bản đọc truyện theo định nghĩa nội dung hoặc checksum audio không khớp.
- IndexedDB `audioverse-kids` lưu snapshot/audio trong `audioAssets`, khóa `asset:<src>:<sha256>`. Nội dung được kiểm chứng trước khi ghi và được đọc/hash lại trước khi xác nhận hoàn tất. Biên nhận `offline-package:<id>:<version>` cùng con trỏ phiên bản được ghi trong một transaction sau khi đủ mọi tệp. Biên nhận riêng không chứng minh gói còn đầy đủ.
- Audio đọc từ IndexedDB và kiểm tra checksum trước khi phát; lỗi lưu trữ vẫn cho phép nghe trực tuyến. GameAudio cũng dùng nguồn này. Worker phục vụ JSON snapshot đã tải từ IndexedDB khi request `/content/*.json` không có mạng. Các route hiện tại còn có dữ liệu đúng phiên bản trong JS của shell.
- Đổi nội dung cần build/deploy bản mới; manifest gói đi cùng phiên bản ứng dụng. Người dùng chấp nhận cập nhật ứng dụng rồi tải phiên bản gói mới. Không lấy manifest online có thể lệch phiên bản với JS đang mở.
- Gói mới dùng vùng tài nguyên riêng, kể cả khi nhà xuất bản dùng lại URL. Lỗi mạng/quota/hủy tải không sửa biên nhận hay xóa tệp của bản cũ. Các tab dùng bản cũ vẫn có biên nhận và tài nguyên của bản đó. Chưa tự thu gom phiên bản cũ để tránh xóa dữ liệu còn được dùng; có thể xóa qua **Dữ liệu trên thiết bị → Xóa toàn bộ dữ liệu** hoặc cài đặt website của trình duyệt.
- Worker mới chờ người dùng chấp nhận; chỉ activate sau khi cài đặt thành công. Cài đặt thất bại giữ worker và cache đang dùng. Khi deploy, giữ các URL có hash của bản trước trong khoảng chuyển tiếp để các tab còn mở có thể lấy tài nguyên chưa tải.

## Thiếu dung lượng, cache hỏng và thu hồi lưu trữ

Trước khi tải, ứng dụng so sánh dung lượng trống ước tính với phần chưa lưu (có dự phòng 10%). `QuotaExceededError` thực tế vẫn được xử lý; UI không xác nhận hoàn tất và hướng dẫn giải phóng dung lượng/chọn gói nhỏ hơn. Không tự xóa bản đang dùng để lấy chỗ cho bản mới.

Kiểm tra gói khi mở, focus, quay lại tab, có mạng trở lại, đổi worker và định kỳ 60 giây khi trang đang hiển thị. Kiểm tra lại checksum phát hiện cả tệp hỏng cùng kích thước; mất tệp hoặc biên nhận đều hủy trạng thái sẵn sàng. Nếu shell thiếu/hỏng, UI không báo gói sẵn sàng và cung cấp **Khôi phục giao diện ngoại tuyến** để tải lại các mục hỏng khi online. Nếu toàn bộ shell bị thu hồi khi ứng dụng đã đóng, cần mở lại khi có mạng; không thể hiển thị trang phục hồi khi không còn mã ứng dụng.

## Kiểm thử và giới hạn

Kết quả kiểm tra ngày 30/11/2026: build production, typecheck, lint, Prettier và kiểm tra nội dung đạt; 536 unit/integration test đạt. 150 ca E2E riêng biệt trong các suite app, story-audio, offline, pwa-update, games, music và animal-audio đã qua trên ba viewport Chromium (desktop/mobile/tablet). Đây là phạm vi các suite đã chạy, không phải toàn bộ E2E của dự án.

Chạy trên bản production, không dùng Vite HMR để xác nhận offline:

```sh
npm run build
npm test
npx playwright test e2e/offline.spec.ts e2e/pwa-update.spec.ts e2e/app.spec.ts e2e/story-audio.spec.ts
```

| Tình huống            | Kiểm tra tự động                                                                                                 |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| First install         | Manifest, đủ cache giao diện, gói chưa tải không báo sẵn sàng; bắt sự kiện cài đặt trước khi chuyển đến Cài đặt  |
| Reload/route offline  | Shell, route chưa mở, reload trực tiếp và bản chữ; test app/navigation/stories hiện có                           |
| Audio offline         | Tải mọi nhánh, reload, phát cảnh chưa mở từ Blob; audio game dùng bản đã tải                                     |
| Partial download      | Chặn một tệp, không xác nhận hoàn tất; thử lại bỏ qua tệp đã kiểm chứng                                          |
| Interrupted download  | Hủy và reload giữa lượt tải; giữ tệp hoàn chỉnh, tiếp tục được                                                   |
| Service worker update | Máy chủ thật phục vụ hai revision; install lỗi giữ worker/cache; bản hợp lệ chờ chấp nhận và reload offline được |
| Cache corruption      | Đổi byte audio nhưng giữ kích thước; sửa icon trong CacheStorage; phát hiện, hủy readiness và phục hồi           |
| Storage eviction      | Xóa tài nguyên nhưng giữ biên nhận; không tin biên nhận và không báo đủ                                          |
| Low storage           | Giả lập estimate thấp và lỗi ghi `QuotaExceededError`; không báo đủ, có thể thử lại                              |
| Content version       | Unit test cập nhật thất bại giữ bản cũ, checksum tách phiên bản kể cả khi trùng URL                              |

Viewport mobile/tablet trong Playwright là mô phỏng Chromium, không đại diện Safari, iOS, Android hay máy tính bảng thật. Ca cài đặt tự động giả lập sự kiện browser; chưa xác minh cài vào hệ điều hành. Eviction/quota được gây lỗi có kiểm soát, chưa chứng minh chính sách lưu trữ thực tế của từng thiết bị. Cần thử trực tiếp Safari/iOS, Chrome/Android và trình duyệt đích: cài, đóng/mở lại, chế độ máy bay, seek audio, cập nhật, gần đầy bộ nhớ và để lâu trong nền. Không khẳng định offline hoạt động trên mọi thiết bị.
