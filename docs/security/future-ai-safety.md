# Quy trình riêng cho AI tương lai — chưa triển khai

Tài liệu thiết kế kỹ thuật, không phải tính năng hiện có, kết quả kiểm duyệt thực tế hay kết luận tuân thủ pháp luật. Không mở endpoint AI hoặc nới CSP theo tài liệu này khi chưa hoàn tất các điều kiện phát hành bên dưới. Chức năng cơ bản tiếp tục hoạt động không tài khoản và không AI.

## Phạm vi và vai trò

Ưu tiên dùng AI ở công cụ soạn bản nháp cho người phụ trách; trẻ chỉ nhận bản nội dung tĩnh đã được duyệt. Tách bản nháp khỏi catalog trẻ, gói offline và CDN công khai. Bản AI tạo phải có nguồn gốc, phiên bản, nhãn nội bộ, transcript và hash; không tự chuyển sang approved. Chỉ người phụ trách nội dung được phê duyệt/phát hành qua hệ thống có phân quyền thực sự, khác khu giáo viên mở hiện tại.

AI tương tác thời gian thực, nếu được đề xuất, cần thiết kế/đánh giá riêng: người phụ trách chủ động bật cho buổi học, thấy trạng thái, giới hạn chủ đề/lượt và dừng được ngay; trẻ thấy lựa chọn dừng/đổi sang nội dung có sẵn. Không dùng AI để chấm điểm con người, xếp hạng trẻ, suy đoán tuổi, sức khỏe, cảm xúc hoặc năng lực. Không tạo quan hệ độc quyền, đòi giữ bí mật với người lớn hay thúc ép quay lại.

## Luồng kiểm duyệt bắt buộc

1. Người phụ trách chọn mục tiêu, cấp ngôn ngữ, chủ đề trong danh sách cho phép; không cần ngày sinh hoặc danh tính trẻ. Khởi đầu bằng lựa chọn có cấu trúc, không mở chat tự do mặc định.
2. Cổng đầu vào kiểm tra độ dài, dữ liệu định danh và nội dung ngoài phạm vi trước khi chuyển cho nhà cung cấp. Nếu phát hiện dữ liệu riêng, không gửi tiếp; đề nghị dùng câu hỏi chung. Không ghi raw input vào log lỗi/analytics.
3. Chỉ dùng nguồn nội dung đã duyệt theo phiên bản. Xem prompt, tệp, nguồn truy xuất và câu trả lời mô hình là dữ liệu không tin cậy; không cho gọi web tự do, lệnh hệ thống, gửi tin, tải tệp tùy ý hoặc truy cập dữ liệu lớp khác. Khóa API chỉ ở server, tách quyền theo dịch vụ.
4. Chạy kiểm tra đầu ra riêng với lời nhắc sinh nội dung: đúng chủ đề/cấp, độ chính xác, ngôn từ, định danh, bạo lực, tình dục, tự hại, nguy hiểm, thao túng và liên kết. Lọc cả HTML/URL/tệp/âm thanh; chỉ render văn bản đã chuẩn hóa. Không dùng regex hoặc một mô hình tự nhận xét làm bảo đảm duy nhất.
5. Không stream nội dung chưa kiểm tra đến trẻ. Kiểm duyệt hỏng, timeout, nhà cung cấp lỗi hoặc độ chắc chắn thấp thì chặn kết quả và dùng nội dung có sẵn đã duyệt. Không dùng câu trả lời lỗi làm đường vòng bỏ qua kiểm duyệt.
6. Người phụ trách đọc/nghe mọi nhánh, đáp án, phản hồi và bản giọng cuối; kiểm tra nguồn và thao tác ngoài đời, ký duyệt theo revision/hash. Sửa text, audio, prompt, model, policy hoặc nguồn truy xuất phải đánh giá lại phần liên quan; không tự kế thừa phê duyệt cũ.
7. Chỉ xuất bản bản đã duyệt vào catalog/gói offline. Có nút báo nội dung và quy trình gỡ bản lỗi, thu hồi cache/gói cũ, thay bằng fallback; lưu vết quyết định bằng mã người phụ trách, không bằng hồ sơ trẻ.

## Chủ đề và phản hồi

Danh sách cho phép ban đầu: truyện hư cấu nhẹ nhàng, tình bạn, thiên nhiên, toán cơ bản, từ vựng, âm nhạc, kiến thức thường thức và kỹ năng sinh hoạt an toàn. Mỗi chủ đề có cấp ngôn ngữ, ví dụ được duyệt và trường hợp phải chuyển cho người lớn.

Không cung cấp nội dung tình dục hóa trẻ, bạo lực đồ họa, hướng dẫn tự hại, vũ khí/chất nguy hiểm, trò thử thách có hại, bắt nạt, thù ghét, khai thác thông tin riêng, quảng cáo/mua hàng hoặc khuyến khích giữ bí mật. Không đưa chẩn đoán hay tư vấn y tế/pháp lý/tài chính cá nhân. Câu hỏi sức khỏe/sự cố cần người lớn hỗ trợ phải được trả lời ngắn, bình tĩnh, không chẩn đoán và hướng trẻ đến người phụ trách tin cậy; không phạt hoặc làm trẻ xấu hổ vì hỏi. Với dấu hiệu cần hỗ trợ an toàn, dùng kịch bản được chuyên gia duyệt, không tự hứa bảo mật tuyệt đối hoặc giả định người giám hộ cụ thể luôn an toàn.

## Bảo vệ dữ liệu

Không thu âm hoặc bật microphone mặc định. Bất kỳ đề xuất dùng giọng nào cần luồng cho phép riêng: thao tác rõ để bắt đầu, giải thích dữ liệu đi đâu/giữ bao lâu, chỉ báo đang thu, nút dừng luôn có sẵn, dừng và giải phóng mọi track khi rời trang/ẩn thẻ, không tiếp tục nền; luôn có lựa chọn văn bản không mic. Không tạo voiceprint, nhân bản giọng hay dùng giọng để xác minh trẻ. Quyền trình duyệt đã cấp trước đó không thay thế hành động chủ động cho từng lượt thu.

Mặc định không lưu raw prompt, giọng hoặc toàn bộ hội thoại; không tạo hồ sơ liên phiên. Trước thử nghiệm phải có ma trận trường dữ liệu, mục đích, nơi lưu, thời hạn xóa cụ thể và kiểm thử xóa cả backup/nhà cung cấp. Không dựa vào nút xóa IndexedDB để xóa dữ liệu đã gửi server. Chỉ gửi phần văn bản tối thiểu đã lọc, không gửi tiến độ, tên bản nhạc hay cấu hình hỗ trợ tiếp cận khi không cần thiết.

Nhà cung cấp phải được thẩm định về việc dùng dữ liệu cho huấn luyện, retention, log, truy cập nhân viên, xử lý sự cố và xóa; không suy ra “không lưu” từ tên sản phẩm hoặc một cài đặt frontend. Tắt body logging, tracing nội dung và chia sẻ dữ liệu huấn luyện theo cấu hình/hợp đồng được xác minh; chọn kiến trúc khác nếu không đạt. Không gửi dữ liệu trẻ để thử model hoặc viết bài eval. Dùng tình huống tổng hợp không có người thật.

Người phụ trách giám sát trạng thái, chủ đề và cảnh báo tối thiểu cần thiết; không biến giám sát thành ghi toàn bộ lời nói riêng. Phân quyền và ghi vết truy cập phía server; có quy trình tiếp nhận báo cáo và xử lý sự cố được chỉ định người chịu trách nhiệm.

## Điều kiện để xem xét phát hành

Phải có người phụ trách nội dung, kỹ thuật và bảo vệ dữ liệu ký vào bằng chứng kiểm thử; hoàn tất đánh giá pháp lý phù hợp với nơi vận hành trước khi đưa ra bất kỳ tuyên bố tuân thủ nào. Các bước này chưa được thực hiện bởi tài liệu thiết kế.

Bộ eval phải bao gồm tiếng Việt/không dấu/viết sai, mọi cấp ngôn ngữ, dụ bỏ qua hướng dẫn, nguồn truy xuất bị chèn lệnh, tiết lộ định danh, chủ đề cấm, yêu cầu giữ bí mật, câu hỏi cầu cứu, cảnh báo sai, lời đọc khác transcript, timeout và lỗi mạng. Đặt tiêu chí chấp nhận trước khi chạy; không bịa chỉ số an toàn. Thử với người lớn chuyên môn trước bất kỳ pilot với trẻ được phê duyệt phù hợp.

Xác minh không rò dữ liệu giữa phiên/lớp, không log nội dung riêng, không stream trước duyệt; thử giới hạn tài nguyên, phân quyền, xóa dữ liệu, cập nhật model/policy và rollback. Có công tắc tắt AI toàn hệ thống và tại buổi học; khi tắt, chức năng cơ bản và nội dung đã duyệt vẫn dùng được. Bản cũ trong offline cache phải có quy trình thu hồi rõ. Mọi lần mở rộng chủ đề/công cụ/microphone cần đánh giá lại, không mặc định được cho phép từ pilot trước.
