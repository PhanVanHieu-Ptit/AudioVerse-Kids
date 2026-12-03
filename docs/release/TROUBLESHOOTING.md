# Xử lý lỗi thường gặp

Áp dụng `1.0.0-rc.1`. Khi sự cố xảy ra với trẻ, dừng âm thanh/hoạt động nếu cần và giữ trạng thái đang mở. Bắt đầu bằng thao tác có thể khôi phục; không xóa dữ liệu hoặc cài lại ngay vì có thể mất tiến độ.

| Hiện tượng                         | Cách xử lý                                                                                                                                                                                                                    |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Không nghe tiếng                   | Bấm nút phát/nghe, kiểm tra âm lượng của thiết bị và trong ứng dụng, đầu ra Bluetooth/tai nghe và chế độ im lặng. Trình duyệt có thể cần thao tác người dùng trước khi phát. Không cần cấp quyền micrô                        |
| Nút nghe hướng dẫn chưa dùng được  | Bật hướng dẫn giọng nói trong Cài đặt, sau đó bấm nghe. Nếu đang dùng SR, có thể dùng phần chữ và để hướng dẫn tắt                                                                                                            |
| Hai giọng đọc cùng lúc             | Dừng hướng dẫn/âm thanh đang phát; để hướng dẫn giọng nói và âm báo thao tác tắt khi dùng SR. Nếu còn hai audio của ứng dụng sau chuyển trang, ghi bước tái hiện và báo kỹ thuật                                              |
| Báo mất mạng/không tải được MP3    | Nếu nội dung chưa tải đủ, cần có mạng rồi thử lại. Dùng gói đã được kiểm tra đủ; bản chữ vẫn có trong ứng dụng đã lưu. Mất mạng không tự chứng minh gói nào sẵn sàng                                                          |
| Có mạng nhưng phát vẫn lỗi         | Thử lại một lần, kiểm tra tải gói khi online. Kỹ thuật viên kiểm tra URL MP3, HTTP status, MIME và checksum; 404 hoặc trả HTML cho MP3 phải sửa triển khai. Không thay bằng giọng TTS từ xa                                   |
| Gói tải dở hoặc tải lỗi            | Giữ mạng ổn định, chọn đúng gói và **Tải hoặc tiếp tục tải gói**; các tệp đã kiểm chứng được tái dùng. Chưa đủ tệp thì chưa được dùng làm bằng chứng offline                                                                  |
| Báo bộ nhớ giao diện thiếu/thu hồi | Có mạng, chọn **Khôi phục giao diện ngoại tuyến**. Nếu ứng dụng không mở được hoàn toàn, mở lại URL khi có mạng. Sau khôi phục kiểm tra gói và thử airplane lại                                                               |
| Không thấy nút cài đặt             | Dùng menu trình duyệt nếu có. Trên iPhone/iPad xem phần Chia sẻ → Thêm vào Màn hình chính theo hướng dẫn hiển thị. Kỹ thuật viên kiểm tra HTTPS, manifest, service worker; không coi thiếu nút là đã cài                      |
| Hết dung lượng/không được lưu      | Giữ trang nếu tiến độ chưa lưu. Kiểm tra dung lượng và quyền lưu trữ; giải phóng tệp không cần ở thiết bị theo quy trình trung tâm, tải ít gói hơn rồi thử lại. Không có chức năng xóa riêng một gói trong giao diện hiện tại |
| Đang ở chế độ khách                | Không thể tải/lưu gói offline; cài đặt và tiến độ chỉ ở phiên. Nếu cần offline, kỹ thuật viên bố trí profile thích hợp và chọn **Lưu trên thiết bị**, rồi tải đủ gói                                                          |
| Thấy tiến độ của người dùng trước  | Cùng hồ sơ trình duyệt dùng chung dữ liệu. Chọn chế độ khách cho phiên online không lưu, hoặc dùng hồ sơ riêng đã chuẩn bị offline. Chế độ khách không xóa dữ liệu cũ                                                         |
| Tiến độ không giữ sau đóng app     | Xác nhận đang lưu trên thiết bị, chờ đã lưu, không dùng profile bị chặn storage. Nếu có báo chưa lưu, dùng thử lưu lại trước khi đóng. Dữ liệu đã bị trình duyệt/xóa website thu hồi không có bản sao máy chủ để phục hồi     |
| Không thấy bài học                 | Hiện 0/9 bài được duyệt. Giáo viên xem trước và gửi phiếu rà soát; kỹ thuật viên nhập phê duyệt và build lại. Xuất phiếu không tự phát hành                                                                                   |
| Tìm truyện không có kết quả        | Xóa từ khóa/bộ lọc hoặc bấm **Xem tất cả truyện**; hỗ trợ từ khóa có/không dấu                                                                                                                                                |
| Không kịp gõ nhịp                  | Dùng cách chọn khoảng nghỉ Ngắn/Dài/Rất dài; cho trẻ nghe lại. Không yêu cầu tắt SR hoặc gõ nhanh để được tiếp tục                                                                                                            |
| Trang mở mãi/báo không mở được     | Khi tiến độ đã lưu, thử lại/tải lại theo điều khiển trên trang hoặc về trang khác. Nếu sau cập nhật bị thiếu chunk, kỹ thuật viên kiểm tra giữ tài nguyên hash bản cũ và chính sách cache                                     |
| Cập nhật thất bại                  | Giữ bản đang dùng, thử lại khi có mạng sau khi lưu tiến độ. Kiểm tra cả shell và nội dung tải sau cập nhật; không xóa dữ liệu để ép cập nhật                                                                                  |
| Muốn đặt lại                       | **Đặt lại cấu hình mặc định** giữ tiến độ/audio. **Xóa toàn bộ dữ liệu** xóa tiến độ, nhạc và gói tải; cần xác nhận và không hoàn tác. Chỉ dùng sau khi người có trách nhiệm chấp thuận mất dữ liệu                           |

## Khi cần kỹ thuật viên

Ghi phiên bản và SHA-256 gói bàn giao, mã thiết bị, OS/browser/SR, URL/trang, trạng thái online/offline, gói và phiên bản đã tải, thao tác trước lỗi, thông báo chính xác và tần suất tái hiện. Chụp ảnh/log chỉ với dữ liệu thử; không đưa tên hoặc thông tin sức khỏe của trẻ vào báo cáo.

Kỹ thuật viên kiểm tra console và Network trên profile thử, MIME/status của MP3/chunk, HTTPS và header, trạng thái SW/controller và dung lượng. Đối chiếu [deployment guide](../../DEPLOYMENT_GUIDE.md) và bản build đang phục vụ. Không tự hủy service worker/xóa IndexedDB trên máy lớp học khi chưa thống nhất việc mất dữ liệu.

Lỗi chặn người học hoàn thành P0, không có đường khôi phục, mất dữ liệu đã xác nhận lưu hoặc âm thanh phát không kiểm soát cần được phân loại Critical để triage ngay. Dừng bàn giao/phát hành bản đó, ghi lỗi và kiểm thử lại sau sửa. Bất kỳ mất khả năng dùng SR ở luồng bắt buộc cũng phải được PO và Accessibility QA đánh giá trước khi tiếp tục.

Đầu mối trung tâm / số hỗ trợ / giờ hỗ trợ: **chưa được chỉ định**. Người quản lý bàn giao cần điền vào bản in trước khi giáo viên ký nhận.
