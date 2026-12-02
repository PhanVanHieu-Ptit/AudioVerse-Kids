# Báo cáo kiểm thử AudioVerse Kids

Ngày kiểm thử: **01/12/2026**, múi giờ Việt Nam. Mã nguồn nền: `59f7ef6661bdf331cd4288e74d4fd035b1c77860`; lần kiểm thử có bổ sung test và cấu hình QA trong working tree. Không thay đổi hành vi ứng dụng.

**Kết luận QA: chưa đủ bằng chứng để ký duyệt phát hành cho trẻ khiếm thị.** Toàn bộ lượt kiểm thử tự động cuối cùng đạt; kiểm thử bằng screen reader thực, sử dụng không nhìn màn hình và vòng đời ứng dụng trên thiết bị thật còn chưa thực hiện. Đây là các điều kiện chặn ký duyệt, không phải lỗi sản phẩm đã được tái hiện. Có một vấn đề độ ổn định của bộ test routing cần theo dõi.

## Kết quả đã thực thi

| Nhóm                                                | Kết quả                                              | Bằng chứng                              |
| --------------------------------------------------- | ---------------------------------------------------- | --------------------------------------- |
| Vitest lần đầu, cấu hình coverage cũ                | 541 đạt, 2 thất bại / 543; 55/56 file đạt            | `artifacts/qa/unit-results.json`        |
| Chạy riêng routing sau thất bại                     | 2/2 đạt; không sửa routing                           | `artifacts/qa/logs/routing-recheck.log` |
| Vitest cuối cùng, coverage toàn ứng dụng, 2 workers | **547/547 đạt**, 56/56 file; 59,99 giây              | `artifacts/qa/unit-final.json`          |
| Regression E2E hiện có                              | **279/279 đạt**, 0 skipped, 0 flaky; khoảng 4,1 phút | `artifacts/qa/e2e-baseline.json`        |
| E2E audio bằng fixture                              | **30/30 đạt**, 0 skipped, 0 flaky; 20,16 giây        | `artifacts/qa/audio-results.json`       |
| E2E tình huống quan trọng bổ sung                   | **21/21 đạt**, 0 skipped, 0 flaky; 31,61 giây        | `artifacts/qa/critical-results.json`    |
| Kiểm tra lại hook audio sau chỉnh lint trong test   | 6/6 đạt                                              | `artifacts/qa/logs/hook-final.log`      |
| Build production và xác thực nội dung               | Đạt; 21 truyện, 9 bài học hợp lệ, 23 offline package | `artifacts/qa/logs/build.log`           |
| TypeScript, ESLint, Prettier cuối cùng              | Đạt, mỗi lệnh exit 0                                 | `artifacts/qa/logs/`                    |

Kết quả cuối cùng gồm **547 lượt Vitest và 330 lượt E2E**. E2E có tham số hóa trên ba cấu hình nên không phải 330 kịch bản độc lập. Các lần chạy lại routing/hook không cộng thêm vào tổng cuối cùng. Vitest gồm unit, component và integration; không gọi toàn bộ 547 test là unit thuần.

Lần E2E đầu bị sandbox chặn `listen EPERM` ở cổng 4173/4174 trước khi test chạy. Sau khi chạy với quyền phù hợp, cả hai suite thực thi thành công. Không tính lỗi hạ tầng này thành lỗi ứng dụng hoặc lượt test đạt.

## Môi trường và phương pháp

- macOS 15.7.4, Node 22.22.3, Vitest 4.1.12, Playwright 1.65.1; gói Chromium của Playwright khai báo 159.0.8154.6, revision 1255.
- Desktop Chrome profile 1280 × 720; Pixel 7 profile 412 × 839; tablet Chromium 768 × 1024 có cảm ứng mô phỏng. Các test responsive còn đặt viewport 320 × 740 và cỡ chữ gốc 200%.
- E2E giao diện dùng bản production do Vite preview phục vụ; service worker thật được bật ở các bài offline. Test tiêm lỗi thiếu file/mất mạng mới chặn service worker để cache không che lỗi.
- Suite audio riêng dùng test harness trên Vite development và WAV tổng hợp. Các suite game, story, animal và voice-guidance hiện có cùng suite QA mới còn kiểm tra file MP3 thật đi kèm ứng dụng.
- Vitest dùng jsdom, fake IndexedDB và các mock tại ranh giới audio. Chúng kiểm tra logic/vòng đời, không chứng minh giải mã hoặc âm thanh tới loa.
- Bộ kiểm tra axe và các assertion focus/ARIA là tự động. Không dùng kết quả này để chứng nhận tương thích screen reader hoặc tuân thủ WCAG toàn phần.
- Không dùng công cụ trình duyệt tích hợp do không có công cụ điều khiển trong phiên; đã thực thi Playwright của repository. Không có thử nghiệm thủ công tương tác bằng trình duyệt trong lần này.

## Phạm vi và bằng chứng

| Phạm vi        | Đã thực thi                                                                                                              | Giới hạn còn lại                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Functional     | Luồng 8 game qua UI, 3 cấp độ, sai/đúng, điểm, kết quả, chơi lại; truyện, âm nhạc, settings, teacher/learning            | 9 bài học chưa được duyệt nên thư viện trẻ ẩn chúng; không có hành trình học với nội dung đã duyệt trên production hiện tại |
| Unit           | Luật game/quiz, audio engine, adapter giọng đọc, parsing, lọc, store, storage, schema/migration                          | Xem coverage; không bao phủ mọi nhánh                                                                                       |
| Integration    | React → hook/store → repository, khôi phục snapshot, feedback/live region, lưu lỗi/thử lại                               | Một số ranh giới audio dùng mock; fake IndexedDB khác thiết bị thật                                                         |
| E2E            | 279 regression + 21 QA + 30 audio                                                                                        | Chỉ Chromium; mobile/tablet là mô phỏng                                                                                     |
| Keyboard       | Tab/Shift+Tab, Enter/Space, skip link, native controls, Escape, modal trap và trả focus; luồng mới từ home tới trả lời   | Không có người kiểm thử hoàn thành khi che màn hình                                                                         |
| Screen reader  | Tên/vai trò/trạng thái, heading focus, live region và axe                                                                | VoiceOver/NVDA/TalkBack chưa thực thi                                                                                       |
| Responsive     | Ba profile, 320px, chữ 200%, contrast, giảm chuyển động; assertion tràn ngang và target size ở các suite tương ứng       | Chữ 200% qua CSS không tương đương browser zoom 200%/400%; chưa thiết bị thật/orientation/OS text scaling                   |
| Audio          | Play/pause/resume/replay/seek/rate, media clock, giải mã bản thu động vật, không autoplay, audio focus và cleanup        | Chưa nghe bằng tai, đo loa/tai nghe, Bluetooth, audio interruption của OS                                                   |
| Offline        | SW precache, route chưa ghé, tải gói, partial/cancel/retry, integrity/corruption/eviction, quota, audio từ IndexedDB     | Mất mạng được mô phỏng qua browser context; không thay cho mạng di động/PWA thực                                            |
| Error recovery | MP3 404, tải chậm, audio không hỗ trợ, storage bị chặn/đầy, lazy chunk lỗi, render crash, retry, đóng tab sau checkpoint | Chưa force-kill OS, mất điện, đóng ngay khi transaction đang chờ                                                            |

[Test matrix](test-matrix.md) ghi các ca quan trọng, cách thực thi và oracle. [Manual checklist](manual-checklist.md) tách riêng các mục cần người kiểm thử.

## Coverage

Coverage V8 của **160 file mã ứng dụng có executable coverage**, lấy từ lần chạy Vitest 547/547 đạt. Cấu hình `vitest.qa.config.ts` chọn `src/**/*.{ts,tsx}`, loại test, `src/test/**` và declaration; giữ cả entry point chưa được unit test import. Đây không phải coverage E2E, nội dung media hay độ phủ thiết bị.

| Chỉ số     | Đã phủ / tổng | Tỷ lệ      |
| ---------- | ------------- | ---------- |
| Statements | 3195/3603     | **88,67%** |
| Branches   | 2138/2594     | **82,42%** |
| Functions  | 893/1045      | **85,45%** |
| Lines      | 2930/3223     | **90,90%** |

| Khu vực         | Lines  | Branches |
| --------------- | ------ | -------- |
| Audio engines   | 96,68% | 85,02%   |
| Game engines    | 89,58% | 86,50%   |
| Game UI         | 92,13% | 92,76%   |
| Accessibility   | 96,96% | 87,50%   |
| Offline library | 94,59% | 84,74%   |
| Storage         | 96,10% | 92,68%   |
| Stores          | 100%   | 79,45%   |

Khoảng trống cần ưu tiên: `useContentPackage.ts` có 26,53% branches, `PwaStatus.tsx` 25%, `AppDialog.tsx` 39,28%, `OfflineSettings.tsx` 50%; `main.tsx` và `AppRouter.tsx` 0% lines ở Vitest. Một số luồng này đã có E2E nhưng không được cộng vào V8 coverage. Coverage cũ chỉ chọn store/storage; không dùng nó làm số đại diện toàn ứng dụng.

Chi tiết: [coverage HTML](../../artifacts/qa/coverage/index.html), [coverage JSON](../../artifacts/qa/coverage/coverage-summary.json), [kết quả gọn để lưu phiên bản](evidence/results-summary.json).

## Quan sát hình ảnh đã thực hiện

Đã mở và xem trực tiếp hai ảnh do E2E tạo: bộ audio controls ở 320px/chữ 200% và game Tìm cặp âm thanh ở 320px/chữ 200%. Chữ/nút trong hai ảnh không bị chồng lấp rõ ràng; layout dọc rất dài. Đây là rà soát ảnh bởi agent, không phải test thủ công tương tác hoặc xác nhận khả năng dùng thiết bị thật. Ảnh được giữ tại `artifacts/qa/visual-review/`.

## Bugs và điều kiện phát hành

[Bug list](bug-list.md): **QA-001**, hai assertion routing thất bại ở lần chạy đầu nhưng đạt khi chạy riêng và trong toàn suite với 2 workers. Chưa xác định nguyên nhân; không sửa hoặc đóng lỗi chỉ vì rerun đạt. Chưa xác nhận bug sản phẩm mức P0/P1 trong các ca đã thực thi.

**Chặn ký duyệt phát hành cho đối tượng khiếm thị:**

1. **RB-01 — Screen reader và hành trình không nhìn màn hình chưa được kiểm chứng.** Accessibility QA cần thực thi M01–M06 trên VoiceOver + Safari, NVDA + Firefox/Chrome, TalkBack + Chrome; ghi OS/browser/SR, lời đọc, kết quả và lỗi. Đạt khi bắt đầu, nghe lại, trả lời, chuyển trò, đóng modal và khôi phục tiến độ đều hoàn thành mà không cần nhìn màn hình hoặc được trợ giúp.
2. **RB-02 — Vòng đời/audio trên thiết bị thật chưa được kiểm chứng.** Mobile QA cần thực thi M09–M13, M17–M18 trên iOS Safari/PWA và Android Chrome/PWA; xác nhận khôi phục checkpoint sau đóng ứng dụng, offline tải sẵn và dừng/tiếp tục audio sau gián đoạn. Tách rõ checkpoint đã lưu với thao tác chưa kịp ghi.

Điều kiện theo phạm vi phát hành: nếu Learning Hub được công bố có bài học cho trẻ, cần duyệt nội dung vì build hiện có **0/9 bài đã duyệt**. Không coi việc ẩn bài chưa duyệt là bug. Nếu chỉ phát hành các chức năng đang khả dụng, đây không phải blocker độc lập.

QA-001 là vấn đề độ ổn định test mức P2; không phải blocker chức năng hiện đã chứng minh. Không đặt ngưỡng coverage mới như điều kiện bắt buộc vì repository chưa có thỏa thuận đó. Xem [regression results và cách chạy lại](regression-results.md).

## Tài liệu và bằng chứng bàn giao

- [Test matrix](test-matrix.md), [manual checklist](manual-checklist.md), [bug list](bug-list.md), [regression results](regression-results.md).
- [E2E mới](../../e2e/qa-critical.spec.ts), [unit tests bổ sung](../../src/hooks/useGameAudio.test.tsx), [cấu hình coverage](../../vitest.qa.config.ts), [cấu hình critical E2E](../../playwright.qa.config.ts).
- JSON/log/HTML đầy đủ ở `artifacts/qa/`; ảnh regression ở `test-results/` và `test-results-audio/`; HTML regression ở `playwright-report/` và `playwright-audio-report/`. Các thư mục sinh tự động được gitignore để không đưa JS bundle/trace vào lint và format.
- Snapshot kết quả và coverage summary gọn được lưu trong `docs/qa/evidence/`. Các kết quả trong báo cáo áp dụng cho lần chạy này; thay đổi mã nguồn hoặc nội dung cần regression lại.
