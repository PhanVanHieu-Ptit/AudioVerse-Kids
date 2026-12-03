# Báo cáo khả năng tiếp cận – ứng viên AudioVerse Kids 1.0

Ngày: **03/12/2026**, múi giờ Việt Nam. Phiên bản: **1.0.0-rc.1**. Kết quả áp dụng cho mã nguồn và artifact được ghi tại [bằng chứng release](docs/release/evidence/verification-summary.json).

**Kết luận: chưa đủ bằng chứng nghiệm thu cho trẻ khiếm thị.** Các ca tự động đạt không xác nhận tương thích screen reader thực hoặc khả năng hoàn thành độc lập khi không nhìn màn hình. Chưa có thiết bị của trung tâm, người kiểm thử SR hay giáo viên ký xác nhận.

## Môi trường và cách kiểm tra

Vitest chạy React/jsdom, mock tại một số ranh giới audio, fake IndexedDB; Playwright dùng Chromium với profile desktop, Pixel 7 và tablet 768×1024. Mobile/tablet là mô phỏng, không phải Android/iOS thật. Bộ giao diện chạy trên production do Vite preview phục vụ; audio harness riêng chạy development với WAV fixture. Offline dùng service worker và IndexedDB thật trong browser context; lỗi mạng/quota/eviction được tạo có kiểm soát.

Bộ kiểm thử bao gồm axe, tên/vai trò/trạng thái ARIA, thứ tự focus và thao tác bàn phím. Báo cáo này không phải chứng nhận WCAG toàn phần. Không có công cụ điều khiển trình duyệt tích hợp trong phiên; đã dùng bộ Playwright của repository. Ảnh do test tạo chỉ là bằng chứng giao diện, không phải thao tác thủ công của người dùng hoặc lần nghe bằng tai.

## Kết quả theo luồng P0

| Luồng / trạng thái                                      | Bằng chứng tự động                                                                                                                                                              | Phần cần thử thực                                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Điều hướng chính, skip link, route trực tiếp            | `app`, `navigation`, `accessibility`, `release`: H1 được focus, title tiếng Việt, liên kết skip hoạt động, không lỗi console/runtime trong smoke test                           | D02–D03: người dùng định hướng và hoàn thành không nhìn màn hình                         |
| Truyện: tìm/lọc, cảnh, nhánh, câu hỏi/feedback, bản chữ | `stories`, `story-audio`, integration; schema xác minh toàn bộ đồ thị; nút nghe/dừng/tiếp tục/tua/tốc độ                                                                        | D02, D06–D08: nghe tiếng Việt và mở nhánh chưa ghé khi offline trên thiết bị đích        |
| 8 trò ×3 cấp + âm cao/trầm                              | `GameEngine`, `ActivityGame.integration`, `games`, `qa-critical`; trả lời đúng/sai, chuỗi, ghép cặp, kết quả/chơi lại, lưu và thử lại                                           | D03–D05: SR đọc thẻ/chuỗi/feedback rõ; nhịp có cách chọn khoảng nghỉ không dựa tốc độ    |
| Bộ điều khiển audio                                     | `audio-controls`, `audio-engine`, `voice-recording`, voice-guidance; native controls, nghe lại, một nguồn audio ứng dụng tại một thời điểm                                      | D05–D06, D10: SR cùng voice, loa/tai nghe, ngắt audio OS/Bluetooth                       |
| Hộp thoại, rời hoạt động                                | `navigation`, `accessibility`: focus trap, Escape, trả focus và checkpoint                                                                                                      | D04: modal không gây kẹt khi dùng SR/bàn phím thực                                       |
| Loading                                                 | `navigation`, route/integration: status, focus tại main khi chờ lazy chunk, tiêu đề phục hồi sau tải                                                                            | SR thực có đọc trạng thái đủ rõ, không bị lặp                                            |
| Empty                                                   | `stories`, `learning`, `music`: tìm không khớp, bài chưa duyệt, chưa có nhạc; có giải thích và đường điều hướng                                                                 | Người dùng hiểu cách tiếp tục; thư viện trẻ hiện không có bài đã duyệt                   |
| Error và thử lại                                        | `qa-critical`, `story-audio`, `navigation`, storage tests: 404/mạng lỗi, chunk/render crash, lưu lỗi; giữ ngữ cảnh, có thử lại và bản chữ                                       | D05, D08, D11: lỗi được SR nghe và đường khôi phục tìm được                              |
| Offline                                                 | `offline`, `pwa-update`, `release`: precache route/chunk, tải đủ/hash, gói hỏng không báo ready; banner mạng có status được đặt tên; tới Cài đặt bằng Tab/Enter, reload offline | **D07 trên từng thiết bị**; tắt Wi-Fi/airplane, đóng/mở PWA thật, nghe cảnh chưa ghé     |
| Cài đặt và lưu dữ liệu                                  | settings/personalization tests, migration, guest/local, xóa/reset có xác nhận                                                                                                   | D09, D11: vòng đời thiết bị, profile, chính sách lưu trữ thực                            |
| Âm nhạc                                                 | music unit/integration/E2E: chơi/soạn, lưu và offline                                                                                                                           | D03, D06, D15: thao tác và nghe thực                                                     |
| Learning Hub và giáo viên                               | `learning`, schema/quiz/review: ẩn bài chưa duyệt, xem trước, xuất phiếu không tự phát hành                                                                                     | 0/9 bài approved; cần chốt phạm vi, duyệt nội dung và kiểm thử bài xuất bản nếu bắt buộc |

Tổng số lượt, kết quả và coverage hiện tại được ghi trong [verification summary](docs/release/evidence/verification-summary.json); cách chạy lại ở [deployment guide](DEPLOYMENT_GUIDE.md). Không cộng các lần chạy lại vào số ca cuối và không gọi mọi lượt theo ba profile là kịch bản độc lập.

## Rà soát tiếng Việt và audio

- Quét 179 tệp mã nguồn/nội dung: không có lỗi UTF-8 hoặc ký tự thay thế U+FFFD. Ngôn ngữ HTML là `vi`; title và thông báo chính được kiểm tra bằng assertions trong bộ route. Đã đọc các nội dung hướng dẫn, trạng thái lỗi/lưu/offline, văn bản danh mục và lưu ý giáo viên trong mã nguồn. Tài liệu bàn giao dùng tiếng Việt, phân biệt rõ âm thu thật/âm mô phỏng, lưu thật/lưu trong phiên và nội dung chờ duyệt.
- Validator/test kiểm tra schema, tham chiếu đáp án/nhánh, transcript, cue coverage và checksum theo đúng nội dung. Điều này không xác nhận mọi câu đã được giáo viên đánh giá về ngôn ngữ và sự phù hợp sư phạm.
- Kiểm toán FFmpeg đã giải mã **821/821 MP3**, kiểm tra tín hiệu; **520 tệp danh mục hiện tại** khớp bytes/hash: 301 truyện, 107 hướng dẫn/câu hỏi, 104 bài học, 8 tiếng động vật. 301 MP3 truyện cũ được giữ cho phiên PWA trước. 23 gói offline có 543 mục tài nguyên được so bytes/hash. Xem [audio summary](docs/release/evidence/audio-summary.json).
- Không có lần nghe bằng tai trong phiên này. Manifest truyện và bài học vẫn `listeningReview: pending`; guidance/animals chưa có phiếu nghe duyệt trong manifest. **Không sửa thành approved.** Người phụ trách phải nghe toàn bộ tệp thuộc nội dung bắt buộc, ghi checksum và quyết định theo [quy trình nội dung](docs/release/CONTENT_WORKFLOW.md).

## Điều kiện còn chặn nghiệm thu

| ID    | Điều kiện                                                                                          | Trạng thái / người cần thực hiện                             |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| RB-01 | Hoàn thành luồng quan trọng khi không nhìn màn hình, SR/bàn phím thật, lỗi/feedback/modal đọc được | NOT RUN; Accessibility QA với SR đích                        |
| RB-02 | Offline và audio/vòng đời thực trên tất cả thiết bị nhận bàn giao                                  | NOT RUN; kỹ thuật viên + giáo viên, D07/D09/D10/D12          |
| RB-03 | Nghe duyệt tiếng Việt/audio và chốt nội dung bắt buộc                                              | NOT RUN; người phụ trách nội dung + PO; bài học 0/9 approved |
| RB-04 | Giáo viên vận hành độc lập theo tài liệu, biết tải gói và khắc phục lỗi                            | NOT RUN; giáo viên + đại diện trung tâm, D14                 |

[Checklist thực thi](docs/release/DEVICE_TEST_CHECKLIST.md) có bước, expected result và biên bản cho mỗi ca/thiết bị. Kết quả lịch sử tại [QA matrix](docs/qa/test-matrix.md) và [manual checklist](docs/qa/manual-checklist.md) giúp đối chiếu nhưng không đóng các mục NOT RUN của lần bàn giao này.

## Thay đổi và giới hạn của lần kiểm tra

Bổ sung thông báo mất mạng không cướp focus, live region có tên **Trạng thái kết nối mạng**, liên kết tới quản lý gói và tự bỏ khi browser báo online. `navigator.onLine` là tín hiệu thiết bị; không chứng minh máy chủ còn truy cập được hoặc gói đã tải đủ. Khả năng offline vẫn dựa trên xác minh gói/shell và phép thử thực.

Một lần unit sau bổ sung banner gặp truy vấn status bị nhập nhằng; đã đặt tên truy cập cho status mới và chạy lại toàn bộ unit đạt. Lần E2E đầu cần quyền mở cổng local; sau đó có lỗi import JSON trong test mới trước khi thu thập ca, đã sửa import attribute. Đây là lỗi kiểm thử/hạ tầng đã xử lý, không được tính là ca đạt. Sự cố test routing không ổn định QA-001 của báo cáo trước chưa được xác định nguyên nhân trong phạm vi phiên này; không đóng nó bằng một lần chạy xanh.

Các giới hạn khác: chưa Safari/Firefox/Edge thật, chưa OS text scaling/zoom thật thay cho CSS 200%, chưa nghe Bluetooth/loa thật, chưa đo thời lượng lớp học hoặc trải nghiệm của trẻ. Không suy từ coverage hay axe sang khả năng sử dụng độc lập. Sau bất kỳ thay đổi quan trọng nào, cập nhật bằng chứng và kiểm tra lại đúng artifact trước ký nhận.

Ảnh thông báo mất mạng do Playwright chụp trên profile mobile Chromium (mô phỏng, không phải thiết bị bàn giao):

![Thông báo mất mạng và đường đến quản lý nội dung ngoại tuyến](docs/release/evidence/offline-notice.png)
