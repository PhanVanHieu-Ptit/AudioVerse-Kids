# Hướng dẫn giáo viên – AudioVerse Kids 1.0

Phiên bản hướng dẫn: `1.0.0-rc.1`, ngày 03/12/2026. Đây là tài liệu phục vụ thử nghiệm và nghiệm thu. Chưa được xác nhận vận hành trên thiết bị thật của trung tâm; xem [các điều kiện còn thiếu](RELEASE_NOTES.md).

## Chuẩn bị lần đầu

1. Nhờ kỹ thuật viên mở đúng địa chỉ HTTPS của bản bàn giao khi có mạng. Nếu chỉ nhận thư mục hoặc tệp nén, làm theo [hướng dẫn triển khai](DEPLOYMENT_GUIDE.md); không mở `index.html` bằng cách bấm đúp.
2. Mở **Cài đặt**. Chọn âm lượng nhỏ, nghe thử bằng loa/tai nghe sẽ dùng trong lớp rồi điều chỉnh vừa nghe. Cho trẻ chủ động dừng, nghỉ hoặc đổi hoạt động.
3. Cùng trẻ chọn cách điều khiển: bàn phím, cảm ứng hoặc trình đọc màn hình. Có thể bật chữ lớn, tương phản cao và giảm chuyển động. Không cần nhập tên thật, tuổi hoặc tình trạng thị lực.
4. Nếu trẻ dùng VoiceOver, TalkBack hoặc NVDA, ban đầu để **hướng dẫn giọng nói tắt**. Trình đọc màn hình vẫn đọc nhãn và phần chữ. Nếu cần hướng dẫn của ứng dụng, bật trong Cài đặt rồi chủ động bấm nút nghe; dùng nút dừng khi hai giọng chồng nhau.
5. Quyết định cách lưu dữ liệu theo mục dưới đây, rồi tải nội dung cần cho buổi học. Hoàn thành checklist thiết bị thực trước khi cho trẻ sử dụng độc lập.

## Cách lưu trên thiết bị dùng chung

**Lưu trên thiết bị** giữ tiến độ, cài đặt, bản nhạc và gói đã tải trong hồ sơ trình duyệt đang dùng. Các trẻ dùng cùng hồ sơ sẽ dùng chung dữ liệu đó; ứng dụng không có đăng nhập riêng cho từng trẻ. Nếu cần tiến độ riêng và offline, kỹ thuật viên cần bố trí hồ sơ trình duyệt hoặc tài khoản thiết bị riêng, rồi cài và tải gói trong từng hồ sơ.

**Chế độ khách · Không lưu** phù hợp phiên trải nghiệm có mạng, khi không muốn giữ thay đổi của phiên. Chế độ này không cho tải/lưu gói offline. Tải lại trang sẽ bỏ tiến độ và cấu hình trong bộ nhớ của phiên khách. Quay về lưu trên thiết bị mở lại dữ liệu đã có trước đó; vào chế độ khách không xóa dữ liệu cũ.

**Đặt lại cấu hình mặc định** giữ tiến độ, bản nhạc và audio tải xuống. **Xóa toàn bộ dữ liệu** xóa các dữ liệu này sau xác nhận, kể cả dữ liệu đã có trước khi vào chế độ khách; không thể hoàn tác. Không dùng thao tác xóa làm bước thử lỗi đầu tiên. Không đặt tên trẻ hoặc thông tin riêng trong tên bản nhạc.

## Chuẩn bị buổi học không có Internet

1. Dùng đúng thiết bị, hồ sơ trình duyệt và biểu tượng PWA sẽ sử dụng trong lớp. Bật mạng và chọn **Lưu trên thiết bị**.
2. Trong **Cài đặt → Cài đặt AudioVerse Kids**, cài ứng dụng nếu trình duyệt có hỗ trợ. Có thể tiếp tục dùng trình duyệt nếu chưa có nút cài; việc cài biểu tượng không tự tải nội dung.
3. Tại **Nội dung ngoại tuyến**, chọn gói trò chơi/hướng dẫn và từng truyện dự kiến dùng. Chọn **Tải hoặc tiếp tục tải gói**. Chờ thông báo **Đã kiểm tra đủ dữ liệu và âm thanh. Gói sẵn sàng ngoại tuyến.**
4. Nếu dừng giữa chừng, giữ mạng và tiếp tục tải. Chỉ các tệp hoàn chỉnh được giữ; số tệp đã tải một phần không phải xác nhận gói sẵn sàng.
5. Chọn **Kiểm tra dung lượng và yêu cầu giữ dữ liệu**. Trình duyệt có thể không cấp quyền giữ dữ liệu; kiểm tra lại các gói trước mỗi buổi học.
6. Bật chế độ máy bay và tắt Wi-Fi trên chính thiết bị đó. Đóng ứng dụng hoàn toàn, mở lại từ biểu tượng sẽ dùng. Vào một truyện, mở cảnh/nhánh chưa nghe, phát câu hỏi/phản hồi; thử trò chơi và mở Cài đặt. Người kiểm thử cần nghe tiếng thật từ loa/tai nghe, không chỉ nhìn trạng thái phát.
7. Nếu có nội dung không dùng được, bật mạng, tải/khôi phục rồi thử lại. Chỉ ghi **offline đạt** cho thiết bị sau khi hoàn thành phép thử và lưu biên bản.

Khi thiết bị báo mất mạng, ứng dụng hiển thị thông báo và liên kết **Quản lý nội dung ngoại tuyến**. Thông báo mất mạng không chứng minh mọi nội dung đã sẵn sàng. Nếu máy chưa từng mở/cài ứng dụng, hoặc trình duyệt đã xóa bộ nhớ giao diện, phải có mạng để khởi động lại.

## Điều khiển không cần nhìn màn hình

| Thao tác                          | Cách thực hiện                                                       |
| --------------------------------- | -------------------------------------------------------------------- |
| Sang điều khiển tiếp/trước        | Tab / Shift + Tab                                                    |
| Mở liên kết                       | Enter                                                                |
| Bấm nút                           | Enter hoặc Space                                                     |
| Đổi giá trị thanh trượt/danh sách | Các phím mũi tên theo điều khiển của trình duyệt                     |
| Đóng hộp thoại                    | Escape; focus trở lại điều khiển đã mở hộp thoại                     |
| Bỏ qua menu                       | Dùng liên kết “Bỏ qua điều hướng, đến nội dung chính”                |
| Cảm ứng với trình đọc màn hình    | Vuốt lần lượt đến điều khiển rồi chạm hai lần theo cách của thiết bị |

Sau khi chuyển trang, tiêu đề nhận focus. Vào **Trợ giúp bàn phím** để xem/nghe hướng dẫn. Nếu dùng phím tắt của trình đọc màn hình, tiếp tục dùng chế độ quen thuộc của người học; không cần bật phím tắt ứng dụng. Phím tắt âm thanh chỉ có tác dụng khi được bật và focus nằm trên nút trong bộ điều khiển; xem nút **Trợ giúp điều khiển** để biết phạm vi.

## Nghe và tương tác với truyện

1. Chọn **Thư viện truyện**. Tìm theo tên có hoặc không dấu; lọc cấp độ/bộ truyện. Khi không có kết quả, chọn **Xem tất cả truyện**.
2. Chọn **Nghe hoặc đọc: [tên truyện]**. Giáo viên đọc phần lưu ý, nhân vật và nghe trước các nhánh dự định sử dụng. Cấp độ là gợi ý độ phức tạp, không phải đánh giá năng lực của trẻ.
3. Dùng bộ điều khiển để phát, tạm dừng, nghe lại, tua, đổi tốc độ hoặc âm lượng. Chỉ phát sau thao tác chủ động. Có phần chữ để đọc bằng trình đọc màn hình.
4. Khi có lựa chọn, nghe/đọc các phương án rồi chọn nhánh. Với câu hỏi, chọn đáp án, nghe phản hồi và thử lại nếu muốn. Không cần trả lời nhanh; không có bảng xếp hạng.
5. Tiếp tục theo điều khiển trên trang; khi rời hoạt động, đọc hộp thoại lưu/rời và chờ trạng thái lưu xong. Nếu có cảnh báo chưa lưu được, không đóng/tải lại trước khi thử lưu lại.

Thư viện có 21 truyện. Lời đọc là giọng tổng hợp; các hiệu ứng âm thanh ghi trong kế hoạch truyện chưa được sản xuất. Không giới thiệu hiệu ứng đó như âm thanh hiện có. Trẻ có thể đổi truyện bất cứ lúc nào nếu thấy không thoải mái.

## Chơi trò chơi

Vào **Trò chơi**, chọn một trò, cấp độ rồi **Bắt đầu trò chơi**. Có thể nghe lại và dùng mô tả bằng chữ; trả lời chưa đúng được thử lại. Sau phản hồi, chủ động chọn tiếp tục. Không giới hạn thời gian cho việc suy nghĩ/chọn đáp án.

| Trò chơi               | Cách hỗ trợ trẻ                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| Đoán tiếng động vật    | Nghe bản thu tiếng kêu thật rồi chọn con vật                                                 |
| Đoán nhạc cụ           | Nghe âm sắc mô phỏng rồi chọn nhạc cụ; không giới thiệu là bản thu nhạc cụ thật              |
| Nhớ chuỗi âm thanh     | Nghe mẫu, nhập các nốt theo thứ tự; dùng xóa/nhập lại khi cần                                |
| Tìm cặp âm thanh       | Mở hai thẻ để nghe; nếu chưa khớp, úp lại rồi thử cặp khác                                   |
| Đố vui kiến thức       | Nghe câu hỏi/lựa chọn, chọn đáp án và nghe phản hồi                                          |
| Toán học bằng âm thanh | Nghe bài toán, cho phép nghe lại và giải theo nhịp riêng                                     |
| Phiêu lưu giải đố      | Đi từng chặng, nghe giải thích và chủ động chuyển tiếp                                       |
| Ghi nhớ nhịp điệu      | Gõ theo mẫu hoặc dùng cách chọn khoảng nghỉ Ngắn/Dài/Rất dài nếu thao tác theo thời gian khó |
| Âm cao hay âm trầm?    | Nghe ba nốt và chọn âm cao/âm trầm, có mô tả bằng chữ                                        |

Tám trò đầu có 3 cấp độ, mỗi cấp 8 thử thách. Trò cuối có 3 lượt riêng. Chơi lại một cấp xóa phiên của cấp đó; không dùng thao tác này nếu muốn giữ phiên đang học. Khi mở lại, dùng tiến độ đã lưu; âm thanh không tự phát lại.

## Khu vườn âm nhạc

Chọn nhạc cụ/âm sắc rồi chủ động chơi hoặc nghe. Các âm nhạc cụ được tổng hợp trên thiết bị. Khi soạn nhạc, thêm/chỉnh nốt và lưu với tên không chứa thông tin riêng; kiểm tra trạng thái lưu. Bản nhạc nằm trên thiết bị, không tự chuyển sang máy khác. Nếu lưu lỗi, giữ trang đang mở và thử lưu lại.

## Học điều hay và khu vực giáo viên

Hiện **0/9 bài học được duyệt**, nên trẻ thấy **Bài học đang được chuẩn bị**. Đây không phải lỗi tải trang. Không coi bài xem trước là nội dung đã được phép sử dụng độc lập với trẻ.

Trong **Chế độ giáo viên**, người phụ trách có thể lọc bài, xem trước, đọc/nghe toàn bộ nội dung và thử các đáp án đúng/sai. Chỉ xác nhận checklist sau khi thực sự kiểm tra, ghi nhận xét và tải phiếu JSON. Gửi phiếu cho người quản lý nội dung bằng quy trình của trung tâm; bộ phận kỹ thuật nhập phiếu và phát hành bản cập nhật. Xuất phiếu không tự mở khóa bài cho trẻ. Khu vực giáo viên không có mật khẩu/phân quyền; không dùng nó để chứa hồ sơ nhạy cảm.

## Kết thúc buổi học và cập nhật

Dừng audio, chờ lưu xong rồi đóng ứng dụng. Ghi riêng nhận xét sư phạm theo quy trình trung tâm; sản phẩm không tự đánh giá hoặc suy đoán năng lực trẻ.

Khi báo có phiên bản mới, kết thúc hoạt động, chờ lưu rồi kết nối mạng và chọn **Cập nhật ứng dụng**. Sau cập nhật, kiểm tra/tải lại các gói dự kiến dùng và thử offline trước buổi học. Không cập nhật giữa buổi học quan trọng.

## Tự kiểm tra khả năng vận hành

Giáo viên cần tự thực hiện: mở ứng dụng; chọn cách điều khiển; phát/dừng truyện; bắt đầu trò và nghe lại; tải gói và thử chế độ máy bay; tìm cách khôi phục khi mất mạng/audio lỗi. Ghi kết quả trong [checklist thiết bị thực](docs/release/DEVICE_TEST_CHECKLIST.md). Hiện chưa có biên bản giáo viên hoàn thành bài thực hành này.

Nếu gặp sự cố, xem [xử lý lỗi thường gặp](docs/release/TROUBLESHOOTING.md). Ghi thiết bị, thời điểm, trang đang dùng, lời báo lỗi và các bước tái hiện; không gửi dữ liệu cá nhân của trẻ.
