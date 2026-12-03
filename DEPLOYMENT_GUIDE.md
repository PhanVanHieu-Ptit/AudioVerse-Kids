# Hướng dẫn triển khai và cài đặt – AudioVerse Kids 1.0

Bản ứng viên `1.0.0-rc.1`, ngày 03/12/2026. **Chưa được duyệt bàn giao chính thức.** Tài liệu này cho phép kỹ thuật viên dựng môi trường nghiệm thu; quyết định phát hành tuân theo [release gates](RELEASE_NOTES.md). Chưa có URL hosting hoặc thiết bị đích được xác nhận trong lần chuẩn bị này.

## 1. Chuẩn bị bản build

Cần Node.js ≥22.12, npm ≥10; dùng `package-lock.json` bằng `npm ci`. Các MP3 đã có trong repository. Build thông thường không sinh giọng và không cần Python/mô hình TTS. Cần FFmpeg trong PATH nếu thực hiện kiểm toán toàn bộ audio.

```sh
npm ci
npm run typecheck
npm run lint
npm run format:check
npm run test:qa:unit
npm run build
npm run release:audio:audit
npm run test:e2e -- --workers=2
npm run test:e2e:audio -- --workers=2
```

Playwright lần đầu cần `npx playwright install chromium`. Cổng 4173/4174 phải trống. Nếu môi trường chặn mở cổng hoặc khởi động Chromium, đó là kiểm thử chưa thực thi, không được ghi PASS. Build tự chạy kiểm tra schema/nội dung, sinh gói có hash và TypeScript. Chỉ tiếp tục nếu các lệnh bắt buộc đều thành công.

Kiểm tra `dist/` chứa `index.html`, `assets/`, `audio/`, `content/`, `icons/`, `manifest.webmanifest`, `sw.js` và `_headers`. Giữ nguyên tên/hash tệp. Không đưa `.env.*.local`, `.cache`, mô hình TTS, mã nguồn, `node_modules` hoặc dữ liệu thử vào web root.

Định danh artifact bằng version, commit nền, diff nguồn, checksum toàn bộ tệp và checksum tệp nén. Bộ chuẩn bị của lần này nằm trong `artifacts/release-1.0/`; [bằng chứng gọn](docs/release/evidence/) được lưu cùng mã nguồn. File generated bị gitignore nên cần sao chép vào kho lưu bàn giao riêng của trung tâm.

## 2. Phục vụ đúng cách

Deploy **toàn bộ nội dung của `dist/` tại gốc origin `/`**, qua HTTPS. Manifest, route, worker và audio hiện dùng đường dẫn gốc; chưa hỗ trợ đưa nguyên bản dưới `/audioverse/`. Không mở bằng `file://`, không dùng Vite dev/HMR làm máy chủ production. `vite preview` chỉ phục vụ kiểm tra local.

```sh
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

`localhost` chỉ áp dụng cho chính máy chạy server. Điện thoại truy cập địa chỉ IP LAN qua HTTP không tương đương localhost trên điện thoại; cần origin HTTPS phù hợp để nghiệm thu cài đặt/SW.

Yêu cầu máy chủ:

- Fallback các route giao diện như `/stories/...`, `/games/...`, `/settings` về `index.html`.
- Với `/audio/`, `/assets/`, `/content/`, `/icons/`: trả tệp đúng hoặc **404**, không trả HTML thành công khi thiếu tệp. MP3 có MIME `audio/mpeg`; manifest dùng `application/manifest+json`; JS/CSS/PNG đúng MIME. Cho phép Range/206 cho audio.
- `index.html`, `sw.js`, `manifest.webmanifest` và tệp đăng ký worker: revalidate, tránh cache bất biến. Có thể dùng `Cache-Control: no-cache`.
- Chỉ đặt cache dài/bất biến với tài nguyên có hash trong tên và thực sự không đổi bytes. Icon và tên `.v1/.v2` không chứa hash cần chính sách phù hợp; không ghi đè nội dung khác vào URL đã công bố.
- Áp dụng header bảo mật từ `dist/_headers` nếu host hiểu định dạng đó. Với host khác, cấu hình các response header tương đương từ `scripts/security-headers.ts`; tệp `_headers` đơn thuần không tự cấu hình Nginx/Apache.

Ví dụ phần routing/cache đặt trong **server HTTPS đã được quản trị viên cấu hình TLS** của Nginx; thay `/srv/audioverse/current` bằng thư mục triển khai thực:

```nginx
root /srv/audioverse/current;
index index.html;

location = /sw.js {
    add_header Cache-Control "no-cache";
    try_files $uri =404;
}
location = /index.html {
    add_header Cache-Control "no-cache";
    try_files $uri =404;
}
location = /manifest.webmanifest {
    default_type application/manifest+json;
    add_header Cache-Control "no-cache";
    try_files $uri =404;
}
location ~ ^/(audio|assets|content|icons)/ {
    try_files $uri =404;
}
location / {
    try_files $uri $uri/ /index.html;
}
```

Đoạn trên chỉ minh họa routing/cache. Nạp `mime.types` và cấu hình header bảo mật cho **mọi location**, kể cả location có `add_header` riêng (kiểm tra quy tắc kế thừa trong cấu hình host thực). Nguồn giá trị:

```text
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; base-uri 'none'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'none'
Permissions-Policy: microphone=(), camera=(), geolocation=(), payment=(), usb=()
Referrer-Policy: no-referrer
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
```

CSP cũng được nhúng trong HTML cho các directive hỗ trợ; `frame-ancestors` cần response header. Không mở rộng CSP để tải giọng, font hoặc script bên ngoài khi chưa có thay đổi sản phẩm được duyệt.

## 3. Kiểm tra sau deploy

1. Dùng profile thử sạch, kiểm tra HTTPS và các header/status/MIME. Mở trực tiếp một URL truyện rồi reload; phải vào đúng trang.
2. So khớp checksum artifact nguồn với các tệp phục vụ; kiểm tra manifest và icon tải được. Thử một URL MP3 không tồn tại: phải 404, không HTML 200.
3. Mở các trang chính, nghe/dừng bản thu, chơi và chờ lưu tiến độ. Console không có lỗi không dự kiến; các test tiêm lỗi cần được ghi tách khỏi smoke test thông thường.
4. Chờ worker điều khiển trang, vào Cài đặt tải đủ gói bắt buộc. Cài PWA theo trình duyệt nếu hỗ trợ; desktop/Android thường qua menu cài, iOS/iPadOS qua Safari/Chia sẻ theo hướng dẫn UI. Không coi hướng dẫn menu là bằng chứng đã cài thành công.
5. Thực thi [checklist thiết bị thực](docs/release/DEVICE_TEST_CHECKLIST.md), đặc biệt D07 và D14 trên từng thiết bị nhận bàn giao. Kiểm tra browser và PWA theo đúng cách lớp học sẽ sử dụng; không mặc định chúng dùng chung dữ liệu.
6. Cất biên bản có build hash, tên người nghiệm thu và mã thiết bị. Chỉ khi mọi gate đạt mới cho phép chuyển sang phát hành chính thức.

## 4. Cập nhật và rollback

Triển khai vào thư mục release riêng, xác thực đủ tệp trước khi đổi con trỏ/web root. Không thay từng tệp trên bản đang phục vụ. Giữ các URL có hash của bản cũ, MP3 `.v1` và JSON snapshot cũ trong giai đoạn chuyển tiếp để tab/worker cũ còn tải được. Tệp nén của lần này chỉ là ảnh chụp bản ứng viên; khi nâng từ release khác phải hợp nhất tài nguyên hash cũ theo hồ sơ release đó trước khi chuyển origin.

Worker mới chờ người dùng chọn **Cập nhật ứng dụng**. Hướng dẫn giáo viên kết thúc hoạt động và chờ lưu trước khi cập nhật; sau đó kiểm tra/tải lại gói mới và thử offline. Không ép reload mọi máy giữa buổi học. Bản cài lỗi cần giữ bản worker/cache hiện tại; xác minh điều này trên thiết bị đích.

Nếu có lỗi Critical sau deploy: dừng mở rộng bàn giao, lưu lỗi và artifact gây lỗi, chuyển máy chủ về artifact trước đã kiểm chứng cùng tài nguyên cũ. SW đang chờ/đã kích hoạt và dữ liệu người dùng có vòng đời riêng; đổi web root không bảo đảm mọi PWA tự rollback. Chuẩn bị revision khắc phục, để người dùng cập nhật có xác nhận; thử tương thích schema/checkpoint trước. Không hứa phục hồi dữ liệu chưa commit hoặc bị xóa. Không xóa IndexedDB/cache của lớp học để ép hạ phiên bản.

## 5. Gói bàn giao và trách nhiệm

Gói ứng viên cần gồm website, bốn tài liệu gốc, checklist, troubleshooting, quy trình nội dung, bằng chứng gọn, inventory/checksum, báo cáo kiểm thử và diff nguồn tương ứng. Kiểm tra SHA-256 sau khi chép sang thiết bị lưu trữ của trung tâm.

Release Engineer chịu trách nhiệm artifact và hồi quy; người quản trị chịu trách nhiệm hosting/TLS và thiết bị; người phụ trách nội dung chịu trách nhiệm nghe/duyệt; giáo viên thực hành theo USER_GUIDE; Product Owner cùng đại diện trung tâm ký GO/NO-GO. Tên người nhận, URL, danh sách thiết bị, đầu mối hỗ trợ và biên bản nghiệm thu hiện **chưa được cung cấp**.

Đổi package từ `1.0.0-rc.1` sang `1.0.0` chỉ sau khi đóng gate; cập nhật lockfile, build lại, kiểm tra lại đúng artifact mới và lập checksum/biên bản mới. Không gắn tag final hoặc công bố đã sẵn sàng từ kết quả ứng viên này.
