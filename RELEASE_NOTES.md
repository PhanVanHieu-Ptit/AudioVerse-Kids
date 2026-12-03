# AudioVerse Kids 1.0 – hồ sơ ứng viên bàn giao

**Phiên bản: `1.0.0-rc.1`. Ngày đánh giá: 03/12/2026 (Việt Nam). Quyết định: NO-GO – CHƯA ĐỦ ĐIỀU KIỆN BÀN GIAO CHÍNH THỨC.**

Đã chuẩn bị production build và tài liệu để trung tâm nghiệm thu. Không gắn tag `1.0.0`, không tuyên bố sản phẩm sẵn sàng. Offline trên thiết bị bàn giao, trải nghiệm không cần thị giác, nghe duyệt tiếng Việt và khả năng giáo viên vận hành còn thiếu biên bản.

## Phạm vi ứng viên

21 truyện tiếng Việt với 133 cảnh, 70 đường đi trong đồ thị, 301 MP3 lời đọc/câu hỏi/phản hồi hiện hành; 8 game ×24 thử thách/3 cấp độ, thêm trò âm cao–trầm 3 lượt; Khu vườn âm nhạc; cài đặt khả năng tiếp cận, lưu tiến độ và PWA có 23 gói ngoại tuyến.

Learning Hub có 9 bài mẫu nhưng **0 bài approved**, nên thư viện trẻ chưa có bài học. Không tự duyệt các bài này hoặc loại chúng khỏi phạm vi thay cho quyết định của trung tâm. Nếu bài học là nội dung bắt buộc, phải duyệt và kiểm thử lại sau khi xuất bản. Hiệu ứng truyện chỉ có trong kế hoạch, chưa có tài nguyên playback; PO cần xác nhận phạm vi bắt buộc trước khi ký.

## Thay đổi của lần chuẩn bị

- Bổ sung thông báo thiết bị mất mạng với live region tiếng Việt có tên, giữ nguyên focus và có đường tới quản lý nội dung ngoại tuyến. Không dùng tín hiệu online/offline để tự xác nhận gói đã tải đủ.
- Hoàn thiện metadata PWA: ngôn ngữ/hướng chữ, nhóm giáo dục/giải trí, shortcuts truyện/game/trợ giúp. Xác minh các icon PNG 192/512 và maskable 512 giải mã được, đúng MIME/kích thước; đã xem icon maskable. Cài vào hệ điều hành vẫn chờ thiết bị thực.
- Bổ sung smoke test trên 38 route/profile để bắt console/runtime không dự kiến; kiểm tra manifest/icons, thông báo mất mạng, điều hướng tới Cài đặt bằng bàn phím và reload offline.
- Thêm `npm run release:audio:audit`: giải mã mọi audio được phân phối, kiểm tra checksum danh mục hiện tại, transcript và mọi mục tài nguyên gói offline; giữ riêng trạng thái nghe duyệt.
- Rà soát các trạng thái loading/empty/error đã có: lazy route có status/focus, tìm không kết quả, thư viện bài chờ duyệt, chưa có nhạc, audio/storage lỗi có thử lại, shell/gói thiếu không báo sẵn sàng. Kiểm thử lại các luồng khôi phục; không có biên bản SR thực để khẳng định trải nghiệm lời báo đạt.
- Viết lại README và bổ sung hướng dẫn giáo viên, triển khai, xử lý sự cố, checklist thiết bị, báo cáo accessibility và quy trình nội dung.

## Kết quả đã thực thi

| Nhóm                                                             | Kết quả cuối                                                         | Bằng chứng                                                  |
| ---------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------- |
| Nội dung truyện, bài học, offline packages                       | Build thành công; 21 truyện, 9 bài hợp lệ, 23 gói                    | `artifacts/release-1.0/logs/build.log`                      |
| TypeScript và production build                                   | PASS                                                                 | Lệnh build chạy typecheck bắt buộc                          |
| ESLint                                                           | PASS                                                                 | `artifacts/release-1.0/logs/lint.log`                       |
| Prettier                                                         | PASS                                                                 | `artifacts/release-1.0/logs/format.log`                     |
| Unit/component/integration                                       | **548/548 PASS**, 56 file                                            | `artifacts/release-1.0/logs/unit.log`                       |
| Production E2E                                                   | **315/315 PASS**, 0 skipped/flaky                                    | `artifacts/release-1.0/e2e-results.json`                    |
| Audio harness E2E                                                | **30/30 PASS**, 0 skipped/flaky                                      | `artifacts/release-1.0/audio-e2e-results.json`              |
| Giải mã tất cả MP3                                               | **821/821 PASS**, có tín hiệu                                        | [Audio summary](docs/release/evidence/audio-summary.json)   |
| Tài nguyên hiện hành                                             | **520/520** khớp bytes/hash; 23 gói có **543 mục tài nguyên** hợp lệ | Audio summary và inventory đầy đủ trong artifact            |
| Console/runtime smoke                                            | **0 lỗi không dự kiến** trên 38 route ×3 profile                     | Attachment `console-runtime.json` của `e2e/release.spec.ts` |
| Screen reader / không nhìn / thiết bị thật / giáo viên thực hành | **NOT RUN**                                                          | [Checklist chưa ký](docs/release/DEVICE_TEST_CHECKLIST.md)  |

Tổng cuối: 548 lượt Vitest và 345 lượt E2E. E2E gồm 3 profile Chromium, không phải 345 kịch bản độc lập và không phải thử trên ba hệ điều hành. Coverage V8: statements 88,70%, branches 82,37%, functions 85,49%, lines 90,93%; không dùng coverage để chứng nhận khả năng tiếp cận. [Verification summary](docs/release/evidence/verification-summary.json) ghi phiên bản công cụ, commit nền và định danh build.

Bộ audio gồm 301 truyện +107 hướng dẫn/câu hỏi +104 bài học +8 động vật thuộc danh mục đang dùng. 301 MP3 truyện cũ còn được phân phối để phục vụ phiên PWA cũ, không được đếm là nội dung mới. SHA-256 và giải mã không xác nhận phát âm hay ý nghĩa tiếng Việt đúng khi nghe. Không có lần nghe bằng tai trong phiên này; truyện/bài học vẫn `listeningReview: pending`.

Lần unit đầu sau thêm thông báo mạng có một assertion status bị nhập nhằng; đã đặt tên status và chạy lại toàn bộ đạt. E2E ban đầu bị chặn cổng local; sau đó test mới có lỗi import JSON trước khi thu thập ca. Đã xử lý và chạy lại toàn suite; các lần chưa chạy/thất bại này không cộng vào số PASS. QA-001 về độ ổn định routing ở báo cáo lịch sử tiếp tục được theo dõi, chưa xác định nguyên nhân.

## Ma trận P0 và release gates

Định nghĩa P0 của ứng viên: vào/định hướng và trợ giúp; truyện có nhánh/câu hỏi; 9 game; nghe/dừng/nghe lại; âm nhạc; lưu/tiếp tục; cài đặt/guest; báo lỗi và khôi phục; tải gói/mở offline; cập nhật có xác nhận; giáo viên và bảo vệ bài chưa duyệt. Chi tiết test và phần thủ công ở [accessibility report](ACCESSIBILITY_TEST_REPORT.md), các suite và [QA matrix lịch sử](docs/qa/test-matrix.md). Đây là phạm vi đề xuất, cần trung tâm chốt nội dung học bắt buộc.

| Gate                                     | Đánh giá hiện tại                                                               | Bằng chứng còn cần để đóng                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Không có Critical chưa xử lý             | Không phát hiện Critical trong phạm vi đã kiểm thử; chưa có nghiệm thu đầy đủ   | Triage lỗi từ thiết bị/SR, không còn Critical mở trước ký               |
| Các chức năng P0 đã được kiểm thử        | AUTO PASS theo phạm vi trên; luồng Learning với bài đã xuất bản chưa có dữ liệu | Chốt P0/nội dung với PO; kiểm thử bài được duyệt nếu bắt buộc           |
| Nội dung bắt buộc có đầy đủ tài nguyên   | Kỹ thuật PASS cho danh mục hiện có; nghe duyệt và phạm vi chưa chốt             | RB-03: giáo viên/người phụ trách nghe duyệt, xác nhận danh mục bắt buộc |
| Luồng quan trọng hoạt động bằng bàn phím | AUTO PASS; chưa thử không nhìn/SR thật                                          | RB-01: D02–D05/D13 trên SR đích                                         |
| Offline trên thiết bị bàn giao           | **NOT RUN – CHẶN**                                                              | RB-02: D07 cho mọi thiết bị, kèm audio/vòng đời                         |
| Giáo viên vận hành được                  | Tài liệu đã có; **NOT RUN – CHẶN**                                              | RB-04: D14, giáo viên tự thực hành và ký                                |

Không có lỗi Critical đã tái hiện chưa xử lý trong lượt kiểm thử cuối **không đủ** để chuyển kết luận thành GO khi các gate khác chưa có bằng chứng.

## Hạn chế còn tồn tại

| ID          | Hạn chế / ảnh hưởng                                                            | Hướng xử lý / trách nhiệm                                                                    |
| ----------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| L01 / RB-01 | Chưa xác minh VoiceOver/NVDA/TalkBack thật hoặc hoàn thành không nhìn màn hình | Accessibility QA thực hiện checklist trên tổ hợp nhận bàn giao                               |
| L02 / RB-02 | Chưa offline/PWA/cập nhật/gián đoạn audio trên thiết bị trung tâm              | Kỹ thuật viên và giáo viên thử mọi thiết bị; không suy từ mobile emulation                   |
| L03 / RB-03 | Chưa nghe duyệt toàn bộ audio; 9 bài học chưa approved                         | Người phụ trách nội dung ký theo checksum; PO chốt phạm vi, không tự miễn yêu cầu            |
| L04 / RB-04 | Chưa có giáo viên thử vận hành độc lập; chưa có đầu mối hỗ trợ                 | Trung tâm phân công, thực hành và ký trước bàn giao                                          |
| L05         | Chỉ Chromium được tự động hóa trong phiên này; chưa Safari/Firefox/Edge thực   | Bổ sung test cho thiết bị/browser đích                                                       |
| L06         | Không có đồng bộ/sao lưu tiến độ qua UI, không có hồ sơ riêng cho từng trẻ     | Dùng hồ sơ thiết bị riêng khi cần; thông báo mất dữ liệu khi xóa/thu hồi                     |
| L07         | Chế độ khách không lưu nội dung offline; browser có thể thu hồi storage        | Không dùng guest cho kế hoạch offline; kiểm tra lại trước buổi học                           |
| L08         | Hiệu ứng truyện còn là kế hoạch; âm nhạc cụ là mô phỏng, giọng đọc là tổng hợp | Không công bố có hiệu ứng/bản thu người thật; bổ sung theo workflow khi được yêu cầu         |
| L09         | Khu giáo viên không có xác thực, xuất phiếu không tự xuất bản                  | Không chứa dữ liệu nhạy cảm; người quản lý review/nhập phiếu qua mã nguồn                    |
| L10         | Chưa có UI xóa riêng từng gói; giữ phiên bản cũ có thể tăng dung lượng         | Theo dõi dung lượng; chỉ xóa toàn bộ với hiểu rõ dữ liệu mất; lên kế hoạch thu gom phiên bản |
| L11         | QA-001 lịch sử: routing từng lỗi không ổn định, chưa xác định nguyên nhân      | Theo dõi CI/log, điều tra khi tái hiện; không đóng từ rerun xanh                             |
| L12         | Thông báo mạng dựa vào tín hiệu browser, chưa bảo đảm truy cập origin          | Khi fetch lỗi dùng thông báo/thử lại; xác minh offline bằng gói và phép thử                  |
| L13         | Hosting, URL, thiết bị và người nhận chưa được xác nhận; chưa deploy           | Quản trị viên chuẩn bị staging, kiểm tra header/TLS và nghiệm thu                            |

L01–L04 là điều kiện chặn ký duyệt hiện tại; các hạn chế khác phải được ghi nhận trong phạm vi được PO/trung tâm chấp thuận, không biến thành lời hứa đã hỗ trợ.

## Bàn giao và quyết định tiếp theo

Tài liệu: [README](README.md), [USER_GUIDE](USER_GUIDE.md), [ACCESSIBILITY_TEST_REPORT](ACCESSIBILITY_TEST_REPORT.md), [DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md), [checklist thiết bị](docs/release/DEVICE_TEST_CHECKLIST.md), [troubleshooting](docs/release/TROUBLESHOOTING.md), [quy trình bổ sung nội dung](docs/release/CONTENT_WORKFLOW.md).

Website build ở `dist/`; gói ứng viên `artifacts/release-1.0/audioverse-kids-1.0.0-rc.1.zip` và checksum `artifacts/release-1.0/SHA256SUMS`. Đây là gói để nghiệm thu, chưa được triển khai hay gắn nhãn final. Giữ nguyên bằng chứng và kiểm tra hash sau khi sao chép; không đưa cache/mô hình/biến môi trường bí mật vào host.

Để chuyển sang GO: trung tâm cung cấp danh sách thiết bị và người phụ trách; PO xác nhận nội dung bắt buộc; hoàn tất RB-01–RB-04, sửa các lỗi phát sinh và hồi quy lại; giáo viên/QA/kỹ thuật viên/PO/đại diện trung tâm ký với artifact hash. Nếu mã nguồn hoặc nội dung thay đổi trong nghiệm thu, tạo ứng viên mới và cập nhật bằng chứng trước khi ký.
