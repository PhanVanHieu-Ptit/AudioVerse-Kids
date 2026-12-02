# Checklist kiểm thử thủ công AudioVerse Kids

**Trạng thái hiện tại: M01–M18 đều NOT RUN. Không có ca tương tác thủ công bằng người hoặc screen reader thực nào được báo PASS.** Hai ảnh do agent xem được ghi riêng trong [báo cáo](test-report.md).

Chạy trên bản production qua HTTPS hoặc localhost. Tạo profile test riêng, không dùng dữ liệu thật. Chuẩn bị một phiên local có checkpoint, một phiên sạch và ít nhất một gói game/truyện đã tải đủ. Chỉ xóa dữ liệu profile test. Đọc yêu cầu trước, sau đó che màn hình khi thực hiện các ca không nhìn; không dùng chỉ dẫn vị trí thị giác để hoàn thành.

Ghi cho mỗi lần thực hiện: build SHA, ngày giờ, tester, thiết bị, OS, browser/version, SR/version/giọng tiếng Việt, settings, bước thực tế, kết quả PASS/FAIL/BLOCKED, recording hoặc ảnh nếu có, bug ID. Khi không có thiết bị/công cụ, giữ NOT RUN hoặc ghi BLOCKED kèm lý do; không suy đoán PASS.

| Môi trường cần thực hiện                                   | Trạng thái |
| ---------------------------------------------------------- | ---------- |
| Windows + NVDA + Firefox; NVDA + Chrome                    | NOT RUN    |
| macOS + VoiceOver + Safari                                 | NOT RUN    |
| iPhone màn hình nhỏ + VoiceOver + Safari và PWA standalone | NOT RUN    |
| Android màn hình nhỏ + TalkBack + Chrome và PWA standalone | NOT RUN    |
| Desktop browser zoom 200%/400%, OS text scaling            | NOT RUN    |

- [ ] **M01 — Bắt đầu không nhìn màn hình.** Phiên sạch, che màn hình, dùng SR từ home; tìm game, nghe hướng dẫn, chọn cấp, bắt đầu, nghe câu hỏi, khám phá đáp án, trả lời và đi tiếp. Đạt khi hoàn thành độc lập, luôn biết đang ở đâu và có thể thoát. Ghi riêng tình huống chỉ dùng voice tích hợp khi SR tắt: app có cung cấp đủ thông tin để chọn đáp án hay không. Hiện NOT RUN.
- [ ] **M02 — NVDA.** Duyệt landmarks/headings bằng browse mode, Tab trong focus mode; kiểm tra link/nút/switch/slider/progress và modal. Feedback đúng/sai và feedback lặp phải được đọc đúng, không mất câu hỏi đang cần nghe. Hiện NOT RUN.
- [ ] **M03 — VoiceOver.** Thử rotor headings/landmarks/form controls; VO navigation, Tab và cử chỉ iPhone; xác nhận tên/trạng thái thẻ, câu hỏi và nút nghe. H1/H2 sau navigation được đọc đúng ngữ cảnh. Hiện NOT RUN.
- [ ] **M04 — TalkBack và nhịp điệu.** Swipe khám phá, double-tap kích hoạt; chơi sequence/pairs/rhythm. Khi SR làm thao tác gõ theo thời gian khó, chế độ chọn khoảng nghỉ phải hoàn thành được độc lập. Hiện NOT RUN.
- [ ] **M05 — Modal và bàn phím.** Đang chơi thì rời trang; focus vào dialog, Tab/Shift+Tab không ra nền, Escape hủy và trả focus; chọn lưu/rời giữ đúng tiến độ. Thử không chuột và không nhìn, không có keyboard trap ngoài dialog. Hiện NOT RUN.
- [ ] **M06 — Hai giọng và thông báo lỗi.** Thử voice tích hợp bật/tắt cùng SR. Nghe lại câu hỏi ≥10 lần, trả lời sai lặp; kiểm tra câu không bị đọc trùng hoặc bị status át. Với audio lỗi, SR phải thông báo được lỗi và cách thử lại; transcript phải tìm được khi không nhìn. Hiện NOT RUN.
- [ ] **M07 — Chất lượng tiếng Việt.** Nghe hướng dẫn, câu hỏi, đáp án/feedback, truyện và động vật qua loa và tai nghe; tốc độ chậm/vừa/nhanh, volume 0/nhỏ/vừa. Đánh giá phát âm, đủ câu, ý nghĩa khớp chữ, độ dễ hiểu và không đột ngột quá lớn. Không chỉ nhìn thanh trạng thái để kết luận audio có tiếng. Hiện NOT RUN.
- [ ] **M08 — Chuyển trò liên tục.** Chuyển 8 game ít nhất 20 vòng khi có hướng dẫn/audio, trả lời và lưu/rời; nghe xem có tiếng cũ, lag, mất focus hoặc mất checkpoint. Ghi thời gian chạy và tình trạng bộ nhớ/crash; không gọi test tự động 2 vòng là soak test. Hiện NOT RUN.
- [ ] **M09 — Đóng ứng dụng sau checkpoint.** Chơi nửa chuỗi, chờ báo đã lưu, đóng browser/PWA hoàn toàn, mở lại; khôi phục đúng round/input/score mà không autoplay. Thử cả iOS/Android sau OS thu hồi tiến trình. Hiện NOT RUN.
- [ ] **M10 — Đóng ngay khi đang lưu.** Force-stop khi trạng thái đang lưu và ngay sau thao tác; mở lại, ghi checkpoint cuối thực tế. Không yêu cầu cứu dữ liệu chưa commit; không được làm hỏng tiến độ cũ hoặc nói đã lưu khi chưa lưu. Kiểm tra browser có/không hiện beforeunload. Hiện NOT RUN.
- [ ] **M11 — Offline thật.** Cài/mở online, tải đủ gói, bật airplane mode; đóng/mở lại; vào route chưa ghé và nghe cảnh chưa phát. Sau đó dùng phiên chỉ có shell nhưng chưa tải audio: phải có thông báo trung thực, chữ vẫn đọc được; online lại thử tải/phát lại. Hiện NOT RUN.
- [ ] **M12 — Gián đoạn audio của OS.** Đang nghe thì khóa màn hình, chuyển app, nhận cuộc gọi hoặc bật audio app khác. Trở lại không có hai track chồng/tiếng bất ngờ, điều khiển khớp trạng thái thực, nghe tiếp được theo chính sách sản phẩm. Ghi chính sách cần xác nhận nếu chưa có đặc tả. Hiện NOT RUN.
- [ ] **M13 — Thiết bị đầu ra và thiếu file.** Rút tai nghe/chuyển Bluetooth khi phát; kiểm tra không tăng âm lượng bất ngờ. Dùng proxy/devtools profile test chặn MP3 hoặc URL 404; tìm lỗi bằng SR; gỡ chặn, thử lại và tiếp tục đúng round. Hiện NOT RUN.
- [ ] **M14 — Reflow và zoom thật.** Màn hình 320 CSS px, xoay dọc/ngang, browser zoom 200%/400%, OS text lớn; kiểm tra labels/selects, nội dung dài, feedback, modals không bị cắt hoặc đòi cuộn hai chiều để đọc. Đối chiếu riêng zoom trình duyệt với CSS font-size trong test tự động. Hiện NOT RUN.
- [ ] **M15 — Focus và tương phản.** Bàn phím trên nền sáng/tối/high contrast/OS forced colors; focus thấy được, không bị sticky UI che. Kiểm tra cả hover/focus/disabled/error, reduced motion theo OS. Không suy ra mọi cặp màu đạt chỉ từ axe. Hiện NOT RUN.
- [ ] **M16 — Cảm ứng.** Dùng ngón tay trên điện thoại nhỏ; phát/dừng, slider, đáp án, mở thẻ và đóng modal không bấm nhầm. Thử SR bật/tắt; không cần gesture khó hoặc hover. Hiện NOT RUN.
- [ ] **M17 — PWA thực.** Install từ Safari/Chrome, chạy standalone, update khi đang hoạt động, chấp nhận/từ chối update, thử mở offline sau update. Không mất checkpoint; phiên cũ không bị thay giữa chừng ngoài chính sách đã mô tả. Hiện NOT RUN.
- [ ] **M18 — Storage recovery trên thiết bị.** Chặn storage/private mode/thu hồi site data trong profile test; UI không nói đã lưu/tải đủ khi dữ liệu không còn. Lỗi quota cho phép tiếp tục trong phiên và retry; xóa/reset dữ liệu phải đúng xác nhận, không xóa ngoài ứng dụng. Hiện NOT RUN.

Mẫu biên bản cho mỗi ca:

```text
Case ID / Build SHA:
Tester / Thời gian:
Thiết bị / OS / Browser / SR và phiên bản:
Tiền điều kiện / Settings / Trạng thái offline package:
Bước đã thực hiện:
Expected:
Actual và lời đọc/nghe quan sát được:
PASS / FAIL / BLOCKED / NOT RUN:
Bằng chứng / Bug ID:
```

Chỉ đánh dấu checkbox khi thực sự thực thi và có biên bản. Release sign-off theo RB-01/RB-02 trong [báo cáo](test-report.md).
