# Learning Hub

Learning Hub tại `/learning` phục vụ việc học qua âm thanh, bàn phím và hoạt động không phụ thuộc thị giác. `/teacher` cung cấp Teacher Content Selector; `/teacher/learning/:lessonId` dùng để xem trước và rà soát.

## Thành phần

| Thành phần                                                       | Trách nhiệm                                                                                                                |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `src/types/lesson.ts`, `src/content/learning/lesson.schema.json` | Kiểu TypeScript và JSON Schema nghiêm ngặt cho bài học, âm thanh, câu hỏi và phiếu duyệt.                                  |
| `src/content/learning/lessons.json`                              | Nội dung có phiên bản; 9 bài mẫu, 7 chủ đề, 3 cấp độ tự chọn. Tất cả ban đầu chờ con người rà soát.                        |
| `LearningPlayer`                                                 | Giới thiệu → các phần ngắn và hoạt động → câu hỏi → phản hồi, giải thích → hoàn thành hoặc học lại.                        |
| `QuizEngine`                                                     | Kiểm tra đáp án, cho thử lại không giới hạn, chuyển phần theo thao tác chủ động và kiểm tra snapshot khi khôi phục.        |
| `ProgressStore`                                                  | Lưu riêng theo `lesson:<id>` qua ActivityStore/IndexedDB, chia sẻ hàng đợi ghi, thử lưu lại và cảnh báo khi rời hoạt động. |
| `TeacherContentSelector`                                         | Lọc chủ đề, cấp độ và trạng thái; chọn nhiều bài đã duyệt để mở danh sách học cho trẻ.                                     |
| `LessonReviewForm`                                               | Checklist do con người xác nhận; xuất phiếu JSON gắn SHA-256 với chính nội dung đang xem.                                  |

Cấp 1 là làm quen, cấp 2 là luyện tập, cấp 3 là vận dụng. Đây là phạm vi hoạt động của bài, không phải phân loại năng lực trẻ. Người dùng tự chọn; hệ thống không dùng tuổi, tình trạng thị lực hay kết quả trả lời để tự chuyển cấp. Bộ lọc nằm trong URL để giữ lựa chọn khi tải lại và có thể chia sẻ danh sách đã chọn.

## Lesson schema

Một bài gồm `schemaVersion`, `id`, `revision`, `title`, `summary`, `topic`, `level`, `objectives`, `introduction`, `sections`, `questions`, `review`.

- `LessonSpeech`: `text` bắt buộc; `audioSrc` tùy chọn trỏ tới tệp lời đọc có thật trong `/audio/`. Lời thu phải khớp văn bản. Không khai báo đường dẫn chưa tồn tại.
- Mỗi phần có tiêu đề, nội dung ngắn, hoạt động và ví dụ âm thanh khi phù hợp. Ví dụ phân biệt rõ `recording` và `synthesized`, luôn có mô tả bằng chữ.
- Mỗi câu hỏi có 2–4 lựa chọn, một `correctOptionId`, phản hồi riêng cho từng lựa chọn và phần giải thích. Validator kiểm tra ID trùng và đáp án tham chiếu không tồn tại.
- `review` có trạng thái `draft`, `pending`, `changes-requested`, `approved`, phiên bản được duyệt, người duyệt, thời điểm, ghi chú, checklist và dấu vân tay nội dung.

Lời giới thiệu, nội dung, hướng dẫn hoạt động, câu hỏi, lựa chọn, phản hồi và giải thích đều có nút nghe. Không tự phát hoặc tự chuyển phần. Learning Hub phát **104 tệp lời đọc tạo sẵn bằng giọng tổng hợp Thanh Bình**, cùng preset với phần truyện. Mỗi câu giữ tốc độ tự nhiên, nghỉ 260 ms giữa câu và 160 ms cuối tệp; không tách từng từ hoặc hạ pitch nhân tạo. Không dùng giọng TTS mặc định của thiết bị và không tự đổi sang giọng đó nếu tải MP3 thất bại. Khi lỗi, giao diện cho thử lại và vẫn cung cấp chữ cho trình đọc màn hình. Đây chưa phải bản thu người thật; độ tự nhiên và phát âm vẫn chờ người phụ trách nghe đánh giá. Không dùng dịch vụ TTS từ xa, không thu âm trẻ.

Bản thu ví dụ động vật dùng các tệp và nguồn ghi công hiện có trong `public/audio/animals`; nốt nhạc và tiếng gõ là âm tổng hợp, được ghi rõ. Rời phần, tạm dừng, rời trang hoặc chuyển sang nguồn âm khác sẽ dừng âm thanh cũ.

## Tiến độ

Snapshot chứa phiên bản cấu trúc, phiên bản bài, vị trí, lựa chọn/số lần thử/trạng thái giải từng câu và trạng thái hoàn thành. Không lưu tên, tuổi, hồ sơ thị lực hoặc suy đoán năng lực. Tiến độ chỉ nằm trên thiết bị này.

Đáp án chưa đúng giữ nguyên câu hỏi và cho nghe phản hồi/giải thích rồi thử lại. Chỉ thao tác “Phần tiếp theo” mới chuyển phần; hoàn thành sau khi trả lời đúng các câu. Nút “Phần trước” cho xem lại nội dung. “Học lại từ đầu” xóa snapshot của riêng bài đó và bắt đầu một lượt mới; không có bảng xếp hạng hoặc tự nâng cấp.

Snapshot sai cấu trúc, sai phiên bản, tham chiếu đáp án không tồn tại hoặc hoàn thành không hợp lệ sẽ được đặt lại an toàn. Nếu IndexedDB không ghi được, hoạt động tiếp tục trong bộ nhớ, hiển thị thông báo và nút thử lưu lại. Bản xem trước của giáo viên không ghi tiến độ của trẻ.

## Rà soát trước khi bàn giao

1. Người phụ trách mở bài tại khu vực giáo viên, đọc toàn bộ nội dung và thử bài từ đầu đến cuối, gồm lựa chọn sai, lựa chọn đúng và học lại.
2. Kiểm tra kiến thức/đáp án; độ rõ ràng và phạm vi cấp độ; bàn phím và trình đọc màn hình; nghe tất cả lời đọc/ví dụ/phản hồi; an toàn của hoạt động và ngôn từ.
3. Tự đánh dấu các mục đã kiểm tra, ghi người phụ trách và ghi chú. Không xác nhận mục âm thanh nếu chưa nghe đủ lời đọc; không xác nhận khả năng tiếp cận chỉ dựa vào bài kiểm tra tự động. Nếu có vấn đề, chọn “Yêu cầu chỉnh sửa”.
4. Tạo và tải phiếu JSON. Đây là bằng chứng rà soát; thao tác này **không tự phát hành** và không thay đổi thư viện của trẻ.
5. Người quản lý nội dung xem phiếu và nhập vào mã nguồn:

   ```sh
   npm run learning:review -- /duong/dan/ten-bai.review.json
   npm run learning:validate
   npm run check
   ```

6. Kiểm tra diff và xác nhận người rà soát có trách nhiệm trước khi bàn giao bản build. Duyệt mã nguồn là bước có thẩm quyền; không coi một phiếu do trình duyệt xuất ra là chứng thực danh tính.

Phiếu chỉ áp dụng cho đúng bài, phiên bản và SHA-256 của `lessonContent()`: toàn bộ bài sau khi bỏ trường `review`, cộng ánh xạ từng lời đọc sang tệp MP3 và checksum âm thanh. Thay giọng, thay tệp hoặc sửa lời đọc đều làm thay đổi dấu vân tay để phiếu cũ không còn hiệu lực. Lệnh nhập phiếu từ chối nội dung đã thay đổi. `learning:validate` được chạy bắt buộc trong `build` và `check`: bản được đánh dấu `approved` thiếu người duyệt, ngày, checklist, sai phiên bản hoặc sai hash sẽ làm kiểm tra thất bại. Thay đổi nội dung sau khi duyệt phải tăng `revision`, chuyển về `pending`, xóa thông tin duyệt cũ và rà soát lại. Khi thay đổi âm thanh, dùng tên tệp có phiên bản mới và cập nhật tham chiếu bài để phiếu cũ mất hiệu lực.

Thư viện và URL bài học của trẻ chỉ sử dụng nội dung `approved`. Bản mẫu chưa duyệt vẫn có thể thử đầy đủ trong khu vực xem trước. Ứng dụng hiện không có tài khoản hay phân quyền máy chủ; khu vực giáo viên là luồng biên tập được ghi nhãn, không phải một ranh giới xác thực. Việc xuất phiếu không lưu tên người duyệt lên máy chủ; chỉ có trong phiếu người dùng chủ động tải và trong mã nguồn sau khi người quản lý nhập.

## Kiểm chứng

```sh
npm run learning:audio:generate -- --plan-only
npm run learning:validate
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test e2e/learning.spec.ts e2e/app.spec.ts
```

Kiểm thử bao gồm schema/duyệt/phiếu gắn nội dung, QuizEngine, snapshot lỗi, lưu IndexedDB và thử lại, thao tác học/tạm dừng/tiếp tục/học lại, xem trước không lưu tiến độ, bộ lọc, khóa bài chưa duyệt, bàn phím, lỗi giọng đọc, ví dụ âm thanh thật, axe và màn hình 320px với chữ 200%. Kiểm tra tự động không thay thế việc nghe và thử bằng trình đọc màn hình của người phụ trách.

## Tạo lại lời đọc

Chạy `npm run learning:audio:generate` trong môi trường cục bộ đã chuẩn bị theo `scripts/local-tts/README.md`. Script dùng model offline, không tải từ mạng hoặc gửi nội dung đến dịch vụ ngoài; cache theo transcript, giọng và cấu hình. Chỉ cập nhật manifest sau khi đủ tệp và khớp checksum, thời lượng, mức tín hiệu. Manifest giữ `listeningReview: pending`; kiểm tra tín hiệu không thay cho nghe đánh giá.

Tệp nằm tại `public/audio/learning/`, được precache để nghe offline. Lookup chỉ khớp đúng transcript, kể cả nhãn lựa chọn và câu hoàn thành. `learning:validate` kiểm tra đủ lời đọc và checksum trước mỗi build. Bản nghe thử tại `artifacts/voice-previews/learning-thanh-binh.mp3`, transcript cùng tên `.txt`; bản thử không được đưa vào playback manifest.
