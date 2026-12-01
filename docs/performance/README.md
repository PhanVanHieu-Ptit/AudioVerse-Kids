# Kiểm tra hiệu năng AudioVerse Kids

Ngày kiểm tra: 01/12/2026 (Asia/Ho_Chi_Minh). Số liệu lấy từ bản production thực tế; baseline được build trước khi sửa và giữ riêng trong `.cache/performance/baseline-dist`.

## Kết quả so sánh

| Chỉ số                                                       |  Baseline |             Sau tối ưu |
| ------------------------------------------------------------ | --------: | ---------------------: |
| JavaScript khởi động, chưa nén                               | 515,29 kB |     375,45 kB (−27,1%) |
| JavaScript khởi động, gzip                                   | 158,17 kB |     121,05 kB (−23,5%) |
| Dung lượng precache thực tế sau cài đặt                      | 12,21 MiB |      2,92 MiB (−76,1%) |
| Số tệp audio trong precache                                  |       219 | 17 hướng dẫn thiết yếu |
| React Profiler: commit của nút clip qua 10 cập nhật playhead |        11 |                      1 |
| Low-end-phone: blocking của `/stories`, trung vị             |    134 ms |                  15 ms |
| Low-end-phone: blocking của `/learning`, trung vị            |     88 ms |                  11 ms |
| Desktop: CLS của `/stories`, trung vị                        |    0,1741 |                      0 |

`kB` = 1.000 byte; `MiB` = 1.048.576 byte. Dung lượng precache là tổng response body trong Cache Storage, không phải lượng RAM hoặc số byte truyền qua mạng có nén. Các giới hạn 8 MiB/64 MiB trong mã là ngân sách cấu hình, không phải số liệu đo phần cứng.

| Lighthouse (một audit mỗi ô) | Điểm trước → sau |  LCP trước → sau | CLS trước → sau |
| ---------------------------- | ---------------: | ---------------: | --------------: |
| Mobile `/`                   |          93 → 98 | 2.280 → 2.135 ms |      0,1295 → 0 |
| Mobile `/stories`            |          88 → 96 | 2.884 → 2.580 ms |      0,1295 → 0 |
| Desktop `/`                  |        100 → 100 |     530 → 489 ms |      0,0308 → 0 |
| Desktop `/stories`           |         99 → 100 |     613 → 574 ms |      0,0712 → 0 |

Không phải mọi chỉ số đều giảm: trong mẫu CDP desktop, LCP `/stories` tăng 352 → 356 ms, CLS game âm cao/âm trầm tăng 0,0042 → 0,0189; blocking của trang chủ low-end-phone tăng 13 → 14 ms. Thời điểm automation phát hiện route mở cũng dao động và không cho thấy cải thiện nhất quán. Không diễn giải các chênh lệch nhỏ này thành kết luận về FPS hoặc tốc độ trên máy thật. Toàn bộ trung vị của 25 nhóm route/profile nằm trong [comparison.json](comparison.json), kèm mẫu thô để kiểm tra biến thiên.

Snapshot CDP chưa GC có số DOM nodes/listener cao hơn ở một số route sau thay đổi. Vì chúng tính cả tài nguyên chưa được thu gom, không dùng snapshot này để khẳng định đã giảm listener hoặc không có memory leak. Có phép đo riêng sau GC qua mười vòng điều hướng ở phần dưới.

## Giữ tài nguyên sau nhiều lần điều hướng

Sau GC, cả baseline và bản mới đều giữ 348 listener và 274 DOM nodes ở các vòng 1, 5 và 10; live elements là 172. JS heap ở vòng 10 giảm từ 8,05 MiB xuống 6,17 MiB. Điều này phân biệt rõ các snapshot chưa GC ở trên với tài nguyên thực sự còn giữ trong kịch bản này.

Lượt bổ sung [50 vòng điều hướng](after-endurance/memory-cycles.json) trên bản mới (300 lần đổi route) vẫn giữ cùng số listener/DOM và không ghi nhận lỗi JavaScript. Heap vẫn tăng từ 5,31 MiB ở vòng 1 lên 6,73 MiB ở vòng 50; chưa phân tích retainer để kết luận nguyên nhân là warm-up, cache nội bộ hay rò rỉ. Không khẳng định heap đã ổn định hoặc ứng dụng hoàn toàn không có memory leak.

Một lượt chẩn đoán memory ban đầu bị timeout khi đợi heading `/music`, không tạo dữ liệu đo. Hai lượt sau hoàn tất 10 và 50 vòng; chưa tái hiện được hoặc xác định nguyên nhân timeout. Không dùng lượt lỗi để tính kết quả.

## Xác nhận chức năng

- `npm run build` thành công, bao gồm kiểm tra nội dung, TypeScript và PWA.
- `npm run lint`, `npm run format:check` và `git diff --check` thành công.
- 543 unit/integration test qua 56 file thành công (`npm test -- --maxWorkers=2`). Một lượt chạy đồng thời quá nhiều worker với browser bị timeout; lượt xác nhận dùng hai worker, không tăng timeout hoặc bỏ assertion.
- Toàn bộ 279 Playwright production test thành công trên desktop, mobile và tablet; 30 test audio riêng cũng thành công. Các ca giữ focus sau hủy tải, corruption/eviction, cập nhật PWA, guidance offline và bản thu tùy chọn sau reload đều được chạy.
- Trong cả baseline và bản mới, kịch bản audio thực tạo 3 context và đóng đủ 3 context qua 3 lần vào/rời game; phát hai lần trong mỗi lượt chỉ decode một lần. Không có bằng chứng baseline rò rỉ context ở kịch bản này. Dữ liệu: [baseline audio](baseline/audio-lifecycle.json), [sau tối ưu audio](after/audio-lifecycle.json).
- 75 mẫu CDP sau tối ưu không ghi nhận lỗi JavaScript hoặc tràn ngang trong các viewport đã chọn. Đây không thay thế kiểm tra thiết bị vật lý.

## Điều kiện đo

- Chrome DevTools Protocol qua Playwright/Chromium, Vite preview trên loopback, HTTP không nén, không giả lập mạng chậm. Service worker được cài bình thường; mỗi lần mở trang dùng browser context mới.
- Năm profile: desktop 1440×900, laptop 1366×768, phone 390×844 (CPU ×4), tablet 768×1024 (CPU ×4), low-end-phone 360×800 (CPU ×6).
- Mỗi profile đo `/`, `/stories`, `/games/am-cao-am-tram`, `/learning`, `/music` ba lần: 75 mẫu mỗi phiên bản. Quan sát thêm một giây sau khi route xuất hiện. `routeReadyMs` là thời điểm automation nhận ra route đã mở, bao gồm độ trễ polling; không phải Web Vital.
- `blockingMs` là tổng phần vượt 50 ms của long task trong cửa sổ quan sát. Chỉ số này khác TBT của Lighthouse vì cửa sổ đo khác. CLS dùng session window tối đa, loại bỏ thay đổi sau tương tác gần đây. LCP chỉ được quan sát đến hết cửa sổ đo.
- Heap, DOM nodes và listener là snapshot từ CDP. JS heap không bao gồm toàn bộ PCM, native decoder hoặc GPU memory. Snapshot không chứng minh ứng dụng không rò rỉ bộ nhớ. Các listener của React và trình duyệt cũng nằm trong tổng số.
- Chẩn đoán giữ tài nguyên riêng dùng một context desktop, cài xong service worker, đóng thông báo rồi lặp mười vòng stories → games → music → learning → settings → home. Đo trên cùng trang home sau vòng 1, 5 và 10, có gọi `HeapProfiler.collectGarbage` trước mỗi snapshot. Xem [baseline memory](baseline/memory-cycles.json) và [sau tối ưu memory](after/memory-cycles.json); không trộn số này với cửa sổ đo cold route.
- Lighthouse dùng Chrome và phiên bản công cụ ghi trong từng JSON, profile trình duyệt mới cho mỗi audit, cấu hình mobile/desktop thực sự tương ứng. Mỗi route/profile chạy một lần; điểm có thể dao động. Không so trực tiếp thời gian Lighthouse với thời gian CDP vì cấu hình throttling khác nhau.
- React `<Profiler>` đo số commit cho một nút nghe phản hồi khi playhead cập nhật mười lần bằng mười đợt `act` riêng, trong môi trường test React/jsdom. Đây là phép đo số commit, không phải thời gian render trên thiết bị thực.
- Một lượt đo ban đầu đã chặn service worker và làm xuất hiện lỗi đăng ký PWA, ảnh hưởng CLS. Lượt này bị loại khỏi báo cáo; baseline được đo lại với service worker hoạt động bình thường. Một lượt Lighthouse ban đầu dùng sai cấu hình desktop cũng đã bị loại và chạy lại.

Kết quả thô: [baseline CDP](baseline/metrics.json), [sau tối ưu CDP](after/metrics.json), [baseline Lighthouse](baseline/lighthouse.json), [sau tối ưu Lighthouse](after/lighthouse.json). Trace DevTools và báo cáo Lighthouse đầy đủ nằm trong `.cache/performance/` (không commit tệp trace lớn).

## Phân tích và thay đổi

| Hạng mục              | Phát hiện và xử lý                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bundle, route loading | Các route vốn đã dùng `React.lazy` và Suspense. Catalog ngoại tuyến trước đây bị import tĩnh bởi audio repository dùng chung, đi vào entry của mọi route. Chuyển sang import động, chỉ đọc khi có dữ liệu đã lưu; lần phát online đầu tiên không cần tải catalog để xác nhận cache rỗng. Bản thu tùy chọn nằm ngoài các gói vẫn đọc được từ IndexedDB khi offline sau reload.                                                                                                                                              |
| Game loading          | Tách `ToneGame` và `ActivityGame` thành các chunk lazy riêng; chỉ evaluate bộ xử lý đang dùng. Service worker vẫn lưu các chunk JS của phiên bản ứng dụng để giữ khả năng mở route khi offline; lưu chunk vào cache không đồng nghĩa evaluate game đó.                                                                                                                                                                                                                                                                     |
| Thư viện nặng         | JSON truyện, bộ sưu tập và bài học có sẵn trong repository được kiểm tra tại build. `build` bắt buộc chạy cả `content:validate` và `learning:validate`; thư viện không phải tải/biên dịch schema Ajv. Các API validate và luồng rà soát nội dung vẫn giữ kiểm tra runtime. Ajv vẫn cần cho tooling và editor; không thêm thư viện runtime.                                                                                                                                                                                 |
| React, Zustand        | `usePreferences` hỗ trợ selector có kiểu; audio hook và provider chỉ theo dõi dữ liệu liên quan. Dùng `useShallow` cho selector trả về object. Nút nghe phản hồi chỉ theo dõi trạng thái của clip của nó; không subscribe thời gian phát, queue hoặc kênh khác.                                                                                                                                                                                                                                                            |
| Cập nhật audio        | Bỏ snapshot không thay đổi, gộp cập nhật volume/effectiveVolume và chỉ đổi ducking khi narration chuyển vào/ra trạng thái playing. Không ghi lại các thuộc tính giao diện HTML khi chỉ thay đổi volume hay trạng thái lưu cài đặt.                                                                                                                                                                                                                                                                                         |
| Audio decoding, RAM   | Không decode trước thư viện. Chỉ decode bản thu được chọn, bỏ tác vụ đã lỗi thời trước khi decode. Cache PCM LRU tối đa 8 MiB hoặc 8 mục, tính bằng `length × channels × 4`, không dùng dung lượng MP3 để ước lượng RAM. Clip vượt mức vẫn phát được nhưng không giữ trong cache. Buffer nguồn được bỏ tham chiếu khi dừng/kết thúc; cache được xóa khi dispose. Decode đang chạy trong trình duyệt không thể hủy, nên kết quả lỗi thời bị bỏ.                                                                             |
| Preload audio         | Shell precache JS/CSS/HTML/icon/font/manifest và whitelist 17 bản hướng dẫn thiết yếu cho trợ giúp, cài đặt, báo lỗi và khu vườn âm nhạc. Giữ hướng dẫn tiếp cận offline theo hành vi đã có; không tải sẵn bản thu động vật, truyện, bài học hoặc câu hỏi game chưa dùng. HTML audio đang được chọn dùng `preload="metadata"`; `play()` điều khiển streaming. Gói truyện, game và bài học tiếp tục được tải theo yêu cầu và kiểm tra checksum.                                                                             |
| Cache storage         | Nội dung người dùng tải vào IndexedDB giới hạn 64 MiB hoặc 1.024 tệp; kiểm tra và ghi nằm trong cùng transaction. Khi đầy, từ chối tệp mới, giữ bản cũ và thông báo giải phóng dung lượng. Giới hạn áp dụng cho ghi mới, không tự xóa dữ liệu cũ của người dùng. Shell chỉ precache các URL trong manifest, không tự cache URL tùy ý; dọn entry/cache Workbox cũ khi activate thành công. Khi cập nhật đang chờ xác nhận, cache có thể chứa nhiều phiên bản và lớn hơn phép đo cài mới. HTTP cache do trình duyệt quản lý. |
| Công việc nền         | Gộp các yêu cầu `VERIFY_SHELL` đồng thời cho cùng worker, không giữ kết quả sau khi hoàn tất để vẫn phát hiện cache bị hỏng. Mỗi tệp shell chỉ hash một lần trong một lượt kiểm tra. Chặn các lượt kiểm tra gói chồng nhau khi focus/online/visibility/interval cùng kích hoạt. Kiểm tra nền không vô hiệu hóa nút tải lại đang có focus sau khi hủy tải.                                                                                                                                                                  |
| Story metadata        | Dùng index theo ID thay cho `.find` lặp trên manifest; tạo transcript/recording metadata khi mở từng truyện. Cache metadata LRU giữ tối đa ba truyện.                                                                                                                                                                                                                                                                                                                                                                      |
| Context và listeners  | Các engine đã dispose AudioContext và gỡ listener khi unmount, dừng khi tab ẩn. Giữ các cơ chế này; GameAudio đã dispose không tạo context mới. MessageChannel được đóng cả khi gửi lỗi. Kiểm thử thêm phát lại và đóng context qua ba lần vào/rời game trong trình duyệt thật.                                                                                                                                                                                                                                            |
| Layout và animation   | Fallback route giữ chiều cao để footer không nhảy vào/ra vùng nhìn khi lazy chunk tải. Bỏ animation box-shadow của nút; giữ spinner báo tải và các thiết lập reduced motion hiện có.                                                                                                                                                                                                                                                                                                                                       |
| Hình ảnh và font      | Giao diện hiện dùng icon SVG có kích thước cố định, hình trang chủ bằng CSS và system font; không có font web hay ảnh raster nội dung cần tải. Icon PWA giữ kích thước khai báo. Không thêm ảnh/font nặng để làm đẹp báo cáo.                                                                                                                                                                                                                                                                                              |

## Chạy lại

```sh
npm run build
npm run perf:audit -- after dist
node scripts/performance-memory-audit.mjs after dist
npm run test:e2e -- e2e/performance.spec.ts
```

Lighthouse là công cụ tùy chọn ngoài bundle. Nếu đã cài Lighthouse trong project hoặc môi trường Node hiện tại:

```sh
node scripts/lighthouse-audit.mjs after dist
# Hoặc truyền đường dẫn tới bản công cụ đã có trên máy:
node scripts/lighthouse-audit.mjs after dist /absolute/path/to/lighthouse/core/index.js
```

Mở file `*-stories-trace.json` bằng Chrome DevTools → Performance → Load profile để xem main thread và long tasks. Báo cáo `*.lighthouse.html` có thể mở trực tiếp. Chạy audit tuần tự, đóng các tác vụ nền khi cần so sánh thời gian ổn định hơn.

## Giới hạn và kiểm tra thiết bị thực

Giới hạn 64 MiB không tự xóa bản tải. Điều khiển xóa hiện có trong phần Dữ liệu xóa cả cài đặt, tiến độ và bản nhạc, có bước xác nhận; chưa thêm quản lý xóa từng gói.

Không có điện thoại/tablet vật lý được kết nối trong phiên làm việc này. Kích thước viewport, touch và CPU throttling không mô phỏng đầy đủ CPU, RAM, GPU, nhiệt độ, decoder hoặc giới hạn Safari/iOS.

Cần xác nhận thêm trên Android cấu hình thấp, iPhone/iPad Safari và laptop yếu: cold start trên mạng chậm, phát lại/đổi bản thu nhanh, chuyển tab/khóa màn hình, offline sau khi tải từng gói, cập nhật PWA, giảm chuyển động và phiên sử dụng kéo dài. Dùng DevTools Performance/Memory và React DevTools Profiler trên các luồng tương tác thực; chưa có số liệu thiết bị thực hoặc cam kết FPS trong báo cáo này.
