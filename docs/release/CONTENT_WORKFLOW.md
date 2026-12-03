# Quy trình bổ sung truyện, trò chơi và bài học

Áp dụng cho kho mã AudioVerse Kids, lập ngày 03/12/2026. Vai trò: người biên tập soạn nội dung; giáo viên/người phụ trách nghe và rà soát; lập trình viên tích hợp; QA xác minh; Product Owner chốt phạm vi và phát hành. Một người có thể kiêm vai, nhưng chữ ký và bằng chứng từng bước vẫn cần rõ ràng.

## Nguyên tắc chung

Mỗi yêu cầu cần ghi mục tiêu, nhóm trẻ/bối cảnh sử dụng, nội dung và tài nguyên bắt buộc, cách hoàn thành không cần nhìn màn hình, nguồn/ghi công, tiêu chí kiểm thử và người duyệt. Không đưa tên hay thông tin riêng của trẻ vào nội dung thử. Không tự đánh giá năng lực theo tình trạng thị lực, không bắt trẻ thao tác nhanh hoặc kéo/thả để hoàn thành.

Đường đi: **đề xuất → bản nháp → rà soát chữ/nguồn → sản xuất audio → nghe duyệt → tích hợp → QA online/offline/SR → phê duyệt → build ứng viên → nghiệm thu thiết bị → phát hành**. Thiếu tệp hoặc chưa nghe duyệt thì vẫn là bản nháp/ứng viên. Bằng chứng nghe cần gắn với đúng checksum, không chỉ tên tệp. Khi sửa chữ/giọng/bytes, những phê duyệt liên quan phải được đánh giá lại.

## Thêm hoặc sửa truyện

1. Làm việc trên nhánh riêng. Biên tập `src/content/stories/stories.json`, cập nhật `collections.json` và metadata liên quan. Dùng ID ổn định; thay đổi nội dung tăng revision theo schema. Mỗi cảnh, lựa chọn, câu hỏi, feedback, kết thúc và nguồn phải có nội dung đầy đủ. Thêm lưu ý phù hợp trong `src/content/storySafety.ts` nếu cần.
2. Dùng schema và `src/lib/stories/validateStory.ts`: đồ thị không có đích thiếu/cảnh không đi tới, có đường kết thúc và đáp án đúng. Giữ lời hướng dẫn/nhánh đủ rõ khi chỉ nghe. Tác phẩm chờ quyền tiếp tục ở danh sách hoãn, không xuất hiện như truyện phát được.
3. Sinh transcript, kế hoạch và báo cáo rồi kiểm tra diff:

   ```sh
   npm run content:build
   npm run content:validate
   npm run stories:audio:generate -- --plan-only
   ```

4. Chuẩn bị môi trường theo `scripts/local-tts/README.md`, rồi chạy `npm run stories:audio:generate`. Script dùng mô hình cục bộ đã chuẩn bị, tạo staging và chỉ công bố manifest sau khi đủ tệp hợp lệ. Không cần sinh lại giọng trong CI/deploy thông thường. Không tạo URL giả cho hiệu ứng chưa có; kế hoạch cue không phải playback manifest.
5. Chạy lại `npm run content:build` và `npm run content:validate` sau sản xuất. Kiểm tra playback manifest tại `public/audio/stories/manifest.json`, danh mục nhẹ `src/content/stories/audio-availability.json`, transcript và tất cả nhánh. File có tên/hash mới khi transcript/profile đổi; giữ URL đã công bố cho phiên cũ.
6. Người duyệt nghe **mọi tệp mới hoặc thay đổi**, gồm câu hỏi và feedback đúng/sai, mọi nhánh và kết thúc, ghi nguồn. So lời thực nghe với transcript; kiểm tra phát âm, ngắt câu, âm lượng, khả năng hiểu ở tốc độ sẽ dùng. Lưu phiếu theo mẫu dưới đây; không đổi `listeningReview` thành approved chỉ vì hash/RMS đạt.
7. Mở truyện bằng bàn phím/SR, thử đáp án sai, đổi nhánh, nghe/dừng, lưu/khôi phục; tải toàn gói rồi offline nghe cảnh chưa ghé. QA kiểm tra cả tệp lỗi và thao tác thử lại.

## Thêm hoặc sửa trò chơi

1. Nếu dùng loại thử thách đã có, thêm nội dung trong `src/content/activityGames.ts`, `gameQuestions.ts`, `gameSounds.ts`. Nếu tạo loại mới, cập nhật hợp đồng ở `src/types/game.ts`, luật thuần trong `src/engines/game/GameEngine.ts`, renderer trong `ChallengeControls.tsx` và phần phiên/lưu trong `ActivityGame.tsx`.
2. Ghi luật đúng/sai, số lượt, cấu trúc cấp độ và kết quả rõ ràng. Không tự nâng cấp dựa trên suy đoán năng lực. Nếu khác khuôn 24 thử thách/3 cấp hiện tại, cập nhật mô tả danh mục và test theo yêu cầu được duyệt; không chỉ tăng số đếm để làm test xanh.
3. Âm ghi sẵn cần tệp thật, nguồn/giấy phép, checksum và mô tả bằng chữ. Âm tổng hợp ghi rõ là mô phỏng; không gọi thành tiếng nhạc cụ thật. Lời hướng dẫn/câu hỏi mới thêm vào catalog tương ứng (`voiceMessages`, `gameVoiceMessages`, `musicVoiceMessages`) và dùng `npm run voice:generate` trong môi trường TTS cục bộ đã chuẩn bị.
4. Có nút nghe lại/dừng, thông báo phản hồi qua live region, focus tới bước mới và cách chơi bằng Tab/Enter/Space. Hoạt động theo nhịp cần đường hoàn thành không phụ thuộc tốc độ thao tác, như chọn khoảng nghỉ. Không thêm shortcut toàn cục chiếm phím SR.
5. Nếu có loại snapshot mới, kiểm tra cấu trúc/version khi khôi phục, dữ liệu cũ/sai, lỗi lưu và thử lại. Nếu giữ cùng ID nhưng đổi luật, xác định chính sách checkpoint; không âm thầm chấm phiên cũ bằng đáp án mới.
6. Rà `scripts/offline-content.ts`: tài nguyên mới phải thực sự được thu vào gói bắt buộc. Xác nhận game được render tại `/games`, route trực tiếp, catalog hướng dẫn và khả năng offline.
7. Thêm test có ý nghĩa: luật đúng/sai/lặp, hoàn thành/chơi lại, checkpoint lỗi, bàn phím/SR, audio lỗi/mất mạng. Chạy ít nhất một luồng end-to-end với tệp thật và thử trên thiết bị đích.

## Duyệt bài học

Chỉnh `src/content/learning/lessons.json`, tăng `revision` khi thay nội dung; đưa về `pending` và bỏ thông tin duyệt cũ. Sinh audio bằng `npm run learning:audio:generate`, sau đó `npm run learning:validate`. Người phụ trách dùng `/teacher` để nghe/đọc/thử mọi phần và xuất phiếu có checklist thực hiện thật.

Người quản lý nội dung kiểm tra phiếu đúng người/đúng nội dung, rồi nhập:

```sh
npm run learning:review -- /duong/dan/bai-hoc.review.json
npm run learning:validate
```

Phiếu gắn với revision và SHA-256 nội dung/audio. Không sửa trạng thái approved bằng tay để vượt kiểm tra, không dùng phiếu cũ sau thay đổi giọng/tệp. Xuất phiếu ở UI không tự phát hành; phải nhập, review diff, build và triển khai bản mới. Hiện 9 bài đều chưa duyệt.

## Kiểm tra trước khi phát hành nội dung

```sh
npm run content:validate
npm run learning:validate
npm run typecheck
npm run lint
npm run format:check
npm run test:qa:unit
npm run build
npm run release:audio:audit
npm run test:e2e -- --workers=2
npm run test:e2e:audio -- --workers=2
```

`offline:build` chạy trong build, sinh snapshot và `src/content/offline/packages.json`. Không format các JSON snapshot có hash trong `public/content`. Kiểm tra manifest gói mới, đủ tài nguyên, checksum và byte size; thử hủy/tiếp tục, nâng từ bản cũ và offline trên thiết bị. Test có số lượng cố định cần được cập nhật bằng bằng chứng nội dung mới và yêu cầu rõ ràng, vẫn giữ assertions về đủ cảnh/câu hỏi/nguồn.

## Biểu mẫu phê duyệt nội dung

```text
Yêu cầu / ID truyện hoặc game / revision / commit:
Danh sách tệp mới hoặc đổi / SHA-256 / transcript tương ứng:
Nguồn và ghi công / người rà soát:
Người nghe / ngày / thiết bị / loa hoặc tai nghe / tốc độ:
Đã nghe toàn bộ tệp được liệt kê: có / chưa
Kết quả từng tệp / lỗi phát âm, ngắt câu, thiếu lời, mức âm:
Các nhánh, đáp án sai/đúng, đường hoàn thành không nhìn đã thử:
Kiểm thử bàn phím / SR / offline / khôi phục / phiên bản thiết bị:
Quyết định: yêu cầu sửa / phê duyệt, kèm ghi chú:
Người chịu trách nhiệm / bằng chứng:
```

Lưu phiếu trong hồ sơ release (không có dữ liệu cá nhân trẻ), cập nhật release notes, hạn chế, hướng dẫn nếu cách dùng đổi và checksum artifact. Kiểm tra trên staging trước; triển khai bản có thể rollback, giữ tài nguyên phiên cũ, giáo viên tải/kiểm tra lại gói sau cập nhật. Mọi gate nghiệm thu của release tiếp theo vẫn áp dụng; không kế thừa PASS thiết bị từ bản cũ khi tài nguyên hoặc luồng quan trọng đổi.
