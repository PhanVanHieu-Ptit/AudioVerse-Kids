# AudioVerse Kids – Thế Giới Âm Thanh

Ứng dụng tiếng Việt ưu tiên âm thanh, bàn phím và trình đọc màn hình, dành cho trẻ em khiếm thị và trẻ có các mức thị lực khác nhau. Không cần tài khoản; tiến độ, cài đặt và bản nhạc lưu trong trình duyệt của thiết bị. Không thu âm trẻ, không quảng cáo hoặc analytics.

**Ứng viên bàn giao `1.0.0-rc.1`, ngày 03/12/2026: CHƯA ĐỦ ĐIỀU KIỆN PHÁT HÀNH.** Kiểm thử tự động không thay thế nghiệm thu offline trên từng thiết bị bàn giao, thử không nhìn màn hình và xác nhận giáo viên vận hành được. Chín bài học đang chờ duyệt, chưa xuất hiện trong thư viện của trẻ. Xem [release notes và các gate](RELEASE_NOTES.md).

| Tài liệu                                                         | Dành cho                             |
| ---------------------------------------------------------------- | ------------------------------------ |
| [Hướng dẫn sử dụng](USER_GUIDE.md)                               | Giáo viên, người chăm sóc            |
| [Hướng dẫn cài đặt và triển khai](DEPLOYMENT_GUIDE.md)           | Kỹ thuật viên, quản trị thiết bị     |
| [Báo cáo khả năng tiếp cận](ACCESSIBILITY_TEST_REPORT.md)        | QA, người nghiệm thu                 |
| [Checklist thiết bị thực](docs/release/DEVICE_TEST_CHECKLIST.md) | Người kiểm thử và đại diện trung tâm |
| [Xử lý lỗi thường gặp](docs/release/TROUBLESHOOTING.md)          | Giáo viên, hỗ trợ kỹ thuật           |
| [Quy trình bổ sung nội dung](docs/release/CONTENT_WORKFLOW.md)   | Biên tập viên và lập trình viên      |

## Chạy trên máy phát triển

Cần Node.js **22.12 trở lên** và npm **10 trở lên**; `.nvmrc` chọn Node 22. Tệp âm thanh đã có trong repository; chạy ứng dụng và build không cần mô hình tạo giọng, Python hoặc FFmpeg.

```sh
npm ci
npm run dev
```

Mở URL Vite in ra terminal. Không dùng máy chủ phát triển để nghiệm thu PWA/offline. Cấu hình mặc định đã có trong `.env.development` và `.env.production`; xem `.env.example` nếu cần đổi tên hiển thị. Chỉ đặt giá trị công khai trong `VITE_*`, vì chúng được đưa vào bundle trình duyệt. Các tệp `.env.*.local` không thuộc gói bàn giao.

## Kiểm tra và build production

```sh
npm run typecheck
npm run lint
npm run format:check
npm run test:qa:unit
npm run build
npm run test:e2e -- --workers=2
npm run test:e2e:audio -- --workers=2
```

Lần đầu cần cài Chromium cho Playwright bằng `npx playwright install chromium`; Linux CI có thể dùng `npx playwright install --with-deps chromium`. E2E dùng cổng 4173, audio harness dùng 4174; để trống hai cổng. `npm run test:qa:e2e` dùng 4175 và chỉ chạy nhóm tình huống quan trọng bổ sung; nhóm đó cũng nằm trong bộ E2E đầy đủ.

`npm run build` kiểm tra nội dung truyện, bài học, sinh gói ngoại tuyến, kiểm tra TypeScript và xuất website tĩnh vào `dist/`. Để kiểm tra bản build:

```sh
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Kiểm toán toàn bộ âm thanh cần **FFmpeg** có trong PATH:

```sh
npm run release:audio:audit
```

Lệnh này giải mã mọi tệp audio trong `public/audio`, so khớp checksum của danh mục đang dùng và kiểm tra từng tài nguyên trong gói ngoại tuyến. Chi tiết ở `artifacts/release-1.0/audio-audit.json`; [tóm tắt được lưu phiên bản](docs/release/evidence/audio-summary.json). Lệnh thất bại nếu thiếu/hỏng tài nguyên; không tự duyệt chất lượng lời đọc. Chạy sau `npm run build` khi nội dung đã thay đổi.

## Phạm vi hiện có

- 21 truyện: 15 truyện gốc, 6 bản kể lại; 133 cảnh và 70 đường đi trong đồ thị truyện. Có 301 MP3 lời đọc hiện hành, câu hỏi/phản hồi, bản chữ, tìm kiếm có/không dấu và lựa chọn nhánh.
- 8 trò chơi, mỗi trò có 24 thử thách qua 3 cấp độ; thêm trò **Âm cao hay âm trầm?** gồm 3 lượt. Âm động vật là bản thu; nhạc cụ là âm sắc mô phỏng.
- Khu vườn âm nhạc: chơi nhạc, trò chơi nhạc và lưu bản nhạc trên thiết bị.
- 9 bài Learning Hub đang chờ duyệt; giáo viên được xem trước và xuất phiếu rà soát. Thao tác xuất phiếu không tự xuất bản bài học.
- PWA: cài theo khả năng trình duyệt, thông báo mất mạng, cập nhật có xác nhận, 23 gói nội dung kiểm tra SHA-256. Cài PWA không đồng nghĩa đã tải đủ âm thanh.

Hướng dẫn giọng nói mặc định tắt. Khi dùng trình đọc màn hình, có thể tiếp tục để tắt để tránh hai giọng cùng đọc. Không dùng TTS từ xa làm phương án thay thế âm thanh bị lỗi. Không có phím tắt toàn cục; phím tắt của bộ điều khiển mặc định tắt.

## Cấu trúc và tài liệu kỹ thuật

`src/features` chứa truyện, trò chơi, âm nhạc, bài học, giáo viên và cài đặt; `src/engines` chứa luật và audio engine; `src/lib/storage` chứa IndexedDB; `src/lib/offline` và `src/pwa` quản lý gói và service worker. Dữ liệu biên tập ở `src/content`, tài nguyên được phát ở `public/audio`, kiểm thử trình duyệt ở `e2e`.

Tham khảo [audio engine](docs/audio-engine.md), [game engine](docs/game-engine.md), [offline/PWA](docs/offline-pwa.md), [accessibility](docs/accessibility.md), [giọng hướng dẫn](docs/voice-guidance.md), [cá nhân hóa](docs/personalization.md), [kho truyện](docs/stories/README.md), [nghe truyện](docs/stories/listening.md), [Learning Hub](docs/learning/README.md) và [môi trường tạo giọng cục bộ](scripts/local-tts/README.md).

Các báo cáo QA ngày trước tại `docs/qa/` là lịch sử, không phải bằng chứng cho mọi bản build mới. Nguồn kết luận bàn giao hiện tại là bốn tài liệu ở đầu README cùng bằng chứng trong `docs/release/evidence/`. Thay đổi mã nguồn/nội dung phải kiểm tra lại phạm vi bị ảnh hưởng.

## Dữ liệu và giới hạn

Không đồng bộ tiến độ giữa thiết bị, không có tài khoản riêng cho từng trẻ hoặc sao lưu tiến độ qua giao diện. Chế độ khách không lưu gói ngoại tuyến. Dữ liệu trong cùng hồ sơ trình duyệt được dùng chung; xóa dữ liệu website sẽ mất tiến độ và nội dung tải xuống. Hãy dùng hồ sơ riêng khi cần tách dữ liệu và đọc hướng dẫn giáo viên trước khi thay đổi cách lưu.

Các tài nguyên có thông tin nguồn tại `public/audio/animals/sources.json`, manifest audio và [hồ sơ nguồn truyện](docs/stories/rights.md). Hoàng tử bé chưa được đưa vào thư viện. Hiệu ứng truyện trong kế hoạch chưa được sản xuất; chưa được công bố như tài nguyên có thể nghe.
