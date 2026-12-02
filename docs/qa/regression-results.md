# Kết quả regression AudioVerse Kids

Ngày 01/12/2026. Nền `59f7ef6661bdf331cd4288e74d4fd035b1c77860`, kèm các bổ sung QA trong working tree. [Báo cáo đầy đủ](test-report.md), [snapshot số liệu](evidence/results-summary.json).

| Run | Phạm vi                                       | Đạt | Thất bại | Bỏ qua | Kết luận                       |
| --- | --------------------------------------------- | --- | -------- | ------ | ------------------------------ |
| U0  | Vitest mặc định trước bổ sung                 | 541 | 2        | 0      | FAIL; giữ QA-001 mở            |
| U1  | Hai test routing chạy riêng                   | 2   | 0        | 0      | PASS ở rerun; chưa đóng QA-001 |
| U2  | Full Vitest + coverage toàn app, thêm 4 unit  | 547 | 0        | 0      | PASS                           |
| E1  | Regression UI/PWA hiện có, 93 case ×3 profile | 279 | 0        | 0      | PASS                           |
| E2  | Audio harness, 10 case ×3 profile             | 30  | 0        | 0      | PASS                           |
| E3  | Critical QA mới, 7 case ×3 profile            | 21  | 0        | 0      | PASS                           |
| U3  | Hook audio sau chỉnh callback test cho lint   | 6   | 0        | 0      | PASS                           |

Các suite Playwright không dùng retry trong lần chạy local này; JSON ghi 0 flaky. Điều đó không loại trừ flaky Vitest đã quan sát ở U0. Tổng cuối gồm U2 + E1 + E2 + E3: **877 lượt đạt**, không cộng các lượt chạy lại trùng lặp. Test chạy với DOM/media instrumentation để quan sát trạng thái; không có con người nghe hoặc dùng SR.

Các regression bổ sung bảo vệ những tình huống cụ thể:

- Hook audio: lỗi request cũ không đè request mới; lỗi thiếu recording có thể thử lại; ẩn trang dừng pending playback; request của game đã unmount không tác động game mới.
- `QA-K01`: Tab từ home, mở game, bật giọng, nghe câu hỏi và trả lời bằng Enter/Space; xác nhận focus/live region/axe.
- `QA-A01`: nghe/dừng câu hỏi thật 5 lần, không chồng HTML media hoặc thay round/progress.
- `QA-N01`: đi qua 8 game hai vòng/profile, stop hướng dẫn khi start/exit, không pageerror.
- `QA-P01`: đóng tab active sau checkpoint, mở tab mới trong cùng context, phục hồi partial sequence.
- `QA-A02`: 0.8/1/1.2 tới `HTMLMediaElement.playbackRate` thật, setting còn sau reload.
- `QA-E01-missing/offline`: bản thu động vật thật lỗi 404 hoặc mất mạng, hiển thị lỗi/chữ, online/gỡ chặn và nghe lại cùng round.

## Chạy lại

Cần dependencies và Chromium đã cài, Node 22.12+, cổng 4173/4174/4175 trống; môi trường phải cho mở localhost và launch browser. Không cần sửa production code hoặc dữ liệu ngoài repository.

```sh
npm run build
npm run test:qa:unit -- --reporter=default --reporter=json --outputFile=artifacts/qa/unit-final.json
PLAYWRIGHT_JSON_OUTPUT_FILE=artifacts/qa/e2e-regression.json npm run test:e2e -- --workers=2 --reporter=list,json
PLAYWRIGHT_JSON_OUTPUT_FILE=artifacts/qa/audio-results.json npm run test:e2e:audio -- --workers=2 --reporter=list,json
npm run test:qa:e2e -- --workers=2
npm run typecheck
npm run lint
npm run format:check
```

`test:e2e` mặc định nay bao gồm `qa-critical.spec.ts`: lần chạy kế tiếp dự kiến 300 lượt UI. Chạy thêm `test:qa:e2e` sau đó sẽ lặp 21 lượt critical; đừng cộng trùng. Trong lần báo cáo này E1 đã discovery trước khi thêm file QA, nên E1=279 và E3=21 là các lượt tách biệt. Suite audio riêng vẫn 30 lượt.

`test:qa:unit` thêm coverage rộng và giới hạn 2 workers; `test:coverage` gốc giữ nguyên phạm vi store/storage. HTML coverage và JSON/log đầy đủ sinh ở `artifacts/qa/`; mở HTML Playwright bằng `npx playwright show-report artifacts/qa/critical-report`. Không sửa các JSON sinh tự động để thay kết quả test.

Build, typecheck, lint và format đã chạy thành công trong phiên này. Lần lint đầu với artifact mới thất bại rồi được sửa cấu hình ignore; callback test mới cũng được chỉnh theo rule. Không sửa mã ứng dụng để làm test đạt, không sửa assertion routing và không bật retry.

Screen reader, thiết bị thật, browser khác Chromium và checklist manual vẫn **NOT RUN**; regression tự động không gỡ RB-01/RB-02.
