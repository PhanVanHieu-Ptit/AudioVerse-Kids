# Checklist nghiệm thu trên thiết bị thực

Ngày lập: 03/12/2026. Build ứng viên: `1.0.0-rc.1`. **Tất cả ca dưới đây: NOT RUN.** Không tự chuyển sang PASS từ kết quả Playwright hoặc khi chưa nhận được phản hồi của trung tâm.

## Hồ sơ mỗi thiết bị bàn giao

Sao chép bảng và biên bản dưới đây cho **từng thiết bị**, đúng hồ sơ trình duyệt và cách mở PWA/trình duyệt sẽ dùng. Không chỉ kiểm tra một máy đại diện để kết luận offline đạt cho tất cả máy.

| Trường                                    | Giá trị cần ghi                              |
| ----------------------------------------- | -------------------------------------------- |
| Mã thiết bị / người giữ                   | Chưa cung cấp                                |
| Hãng, model, loại bàn phím/tai nghe       | Chưa cung cấp                                |
| OS / phiên bản                            | Chưa cung cấp                                |
| Trình duyệt / phiên bản / hồ sơ           | Chưa cung cấp                                |
| Trình đọc màn hình / phiên bản / giọng    | Chưa cung cấp                                |
| URL / phiên bản / SHA-256 gói build       | Lấy từ release notes và `SHA256SUMS` của gói |
| Ngày giờ thử (Việt Nam) / người thử       | Chưa thực hiện                               |
| Giáo viên nghiệm thu / đại diện trung tâm | Chưa cung cấp                                |
| Gói offline đã tải và phiên bản           | Ghi đúng gói đang dùng                       |

Các tổ hợp cần bố trí theo thiết bị trung tâm thực nhận: Android + Chrome/PWA + TalkBack; iPhone/iPad + Safari/PWA + VoiceOver; máy tính Windows + Chrome hoặc Firefox + NVDA; macOS + Safari + VoiceOver nếu có. Đây là danh sách đề xuất kiểm thử, chưa phải danh sách tương thích đã chứng nhận. Ghi rõ tổ hợp không thuộc phạm vi bàn giao và người chấp thuận; không dùng N/A cho thiết bị thực nhận.

## Ca kiểm thử

Thử với dữ liệu giả, âm lượng vừa nghe; giáo viên/người thử biết cách dừng âm thanh. Với bài không nhìn màn hình, người thử có thể tìm hướng dẫn trước; khi thực hiện không nhờ người khác chỉ vị trí trên màn hình.

| ID  | Cách thực hiện và điều kiện đạt                                                                                                                                                                                                                                    | Kết quả |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| D01 | Mở URL HTTPS trên profile sạch; cài bằng menu hỗ trợ; đóng/mở từ biểu tượng; tên/icon đúng, không yêu cầu micrô hoặc thông tin cá nhân                                                                                                                             | NOT RUN |
| D02 | Chỉ dùng Tab, Shift+Tab, Enter, Space: từ trang chủ mở truyện, nghe/dừng, chọn nhánh, trả lời; focus có ngữ cảnh, không cần chuột                                                                                                                                  | NOT RUN |
| D03 | Bật SR và che màn hình: đọc tên/vai trò/trạng thái nút; đi theo heading/landmark; hoàn thành trò lựa chọn, chuỗi, ghép cặp và nhịp qua cách chọn khoảng nghỉ                                                                                                       | NOT RUN |
| D04 | Khi rời hoạt động, mở trợ giúp và đóng modal: Tab giữ trong modal, Escape hủy/đóng, focus trả về đúng nút; không bị kẹt ngoài hộp thoại                                                                                                                            | NOT RUN |
| D05 | Trả lời sai lặp, nghe lại ≥10 lần, bật/tắt voice cùng SR; nghe rõ phản hồi và lỗi, không hai audio ứng dụng chồng nhau hoặc mất câu hỏi                                                                                                                            | NOT RUN |
| D06 | Với từng nội dung dự kiến dùng: nghe loa/tai nghe, kiểm tra tiếng Việt, đúng câu, đúng tên, không cụt/méo/âm lượng đột ngột; đánh giá ở các tốc độ dùng trong lớp. Lưu phiếu nghe theo từng tệp, không ký toàn bộ danh mục từ vài mẫu                              | NOT RUN |
| D07 | **Offline bắt buộc trên từng thiết bị:** tải đủ gói; máy bay + tắt Wi-Fi; đóng ứng dụng hoàn toàn; mở lại từ biểu tượng/hồ sơ thực dùng; mở route/cảnh chưa ghé, đổi nhánh, nghe câu hỏi/phản hồi và chơi game; mọi nội dung trong phạm vi bàn giao phải dùng được | NOT RUN |
| D08 | Profile thử chỉ tải shell/chưa tải truyện: tắt mạng, thử phát; nghe/đọc được báo lỗi trung thực, có bản chữ. Bật mạng, tải và thử lại thành công; không nhảy câu/đổi tiến độ                                                                                       | NOT RUN |
| D09 | Chơi một phần chuỗi, chờ xác nhận lưu, đóng PWA/browser hoàn toàn và mở lại; khôi phục checkpoint đúng, không autoplay. Thử OS thu hồi ứng dụng khi có điều kiện                                                                                                   | NOT RUN |
| D10 | Khóa màn hình, chuyển app, audio app khác/call gián đoạn, rút tai nghe/chuyển Bluetooth; khi quay lại không phát bất ngờ, nút điều khiển đúng, nghe tiếp theo thao tác chủ động                                                                                    | NOT RUN |
| D11 | Trên profile thử: storage bị chặn hoặc gần đầy; không báo lưu/tải đủ sai; có thể dùng trong phiên, thử lưu/tải lại. Không thu hồi dữ liệu lớp thật để kiểm thử                                                                                                     | NOT RUN |
| D12 | Cập nhật từ bản cũ có checkpoint: từ chối rồi chấp nhận sau khi lưu; đóng/mở và kiểm tra offline/gói phiên bản mới; không mất dữ liệu đã commit. Cần hai revision do kỹ thuật viên chuẩn bị                                                                        | NOT RUN |
| D13 | Xoay dọc/ngang, OS chữ lớn, zoom trình duyệt 200%/400% khi hỗ trợ; không cắt chữ/che nút; focus rõ trong tương phản cao/giảm chuyển động; thao tác cảm ứng chính xác                                                                                               | NOT RUN |
| D14 | Giáo viên tự làm không được chỉ từng bước: mở, chỉnh âm lượng, chọn truyện, chơi và tiếp tục tiến độ, tải gói/airplane, xử lý một lỗi audio; tìm đúng hướng dẫn trong tài liệu                                                                                     | NOT RUN |
| D15 | Dùng lớp thử liên tục ít nhất 30 phút, chuyển nhiều hoạt động, nghe/dừng và lưu; không crash/tiếng cũ/focus mất ngữ cảnh; ghi thời lượng thực tế                                                                                                                   | NOT RUN |

Nếu Learning Hub là bắt buộc, thêm D16: sau khi người quản lý nhập phê duyệt và tạo bản build mới, trẻ mở bài đã duyệt, nghe đủ nội dung/câu hỏi/phản hồi, hoàn thành và tiếp tục checkpoint trên thiết bị đích. Hiện **NOT RUN, chưa có bài được duyệt**.

## Mẫu biên bản từng ca

```text
Mã thiết bị / ID ca:
Phiên bản / SHA-256 gói / URL:
Người thử / ngày giờ:
OS / browser / SR / phiên bản / kiểu mở:
Cấu hình voice, tốc độ, loa/tai nghe, cách lưu:
Gói offline / version / trạng thái trước thử:
Các bước đã thực hiện:
Kết quả mong đợi:
Kết quả thực tế / lời SR đã nghe / lỗi:
PASS / FAIL / BLOCKED / NOT RUN:
Bằng chứng (ảnh, log hoặc ghi chép không có dữ liệu trẻ):
Bug ID / mức độ / người xử lý / kết quả thử lại:
```

## Ký duyệt

- [ ] Release Engineer xác nhận kiểm thử tự động đúng artifact, không có Critical mở.
- [ ] Người phụ trách nội dung ký danh sách truyện/game/audio thực sự nghe duyệt; PO chốt phạm vi Learning Hub và hiệu ứng truyện.
- [ ] Accessibility QA ký D02–D05, D13 và trải nghiệm không nhìn màn hình với SR đích.
- [ ] Kỹ thuật viên ký D07 cho **mọi mã thiết bị bàn giao**, cùng các ca vòng đời liên quan.
- [ ] Giáo viên và đại diện trung tâm ký D14, nhận đủ tài liệu, biết nơi báo lỗi.
- [ ] Product Owner đối chiếu tất cả release gates, quyết định GO bằng biên bản có ngày và artifact hash.

**Quyết định hiện tại: NO-GO / chưa ký.** Ghi FAIL khi đã tái hiện lỗi; dùng NOT RUN/BLOCKED cho thiếu bằng chứng, không gộp thành bug đã xác nhận. Không chấp nhận “đã cài PWA” hoặc “test Chromium mô phỏng đạt” thay cho D07.
