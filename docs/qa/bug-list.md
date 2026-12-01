# Danh sách lỗi và khoảng trống xác minh

Ngày 01/12/2026. Chỉ có vấn đề dưới đây được quan sát như thất bại test; không tạo bug sản phẩm từ các ca chưa chạy. Không xác nhận lỗi sản phẩm P0/P1 trong phạm vi tự động đã thực thi.

## QA 001 Routing test có kết quả không ổn định

| Thuộc tính                 | Chi tiết                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Loại / severity / priority | Độ ổn định test; S3/P2                                                                                     |
| Trạng thái                 | OPEN — cần tìm nguyên nhân; rerun đạt chưa đủ đóng                                                         |
| Thành phần                 | `src/app/routes.test.tsx`, Testing Library + lazy routes                                                   |
| Lần quan sát               | Full Vitest coverage cấu hình mặc định chạy cùng lúc build; 2/543 test thất bại                            |
| Ảnh hưởng                  | Bộ kiểm tra có thể báo đỏ không ổn định; hiện chưa chứng minh người dùng gặp lỗi routing                   |
| Expected                   | Mở thư viện qua accessible link và URL 404; heading xuất hiện/focus đúng trong điều kiện test được hỗ trợ  |
| Actual                     | Không tìm thấy heading “Thư viện truyện” và “Không tìm thấy trang” trong thời gian chờ assertion           |
| Rerun                      | Chạy riêng: 2/2 đạt; full suite cấu hình QA 2 workers: 547/547 đạt                                         |
| Root cause                 | Chưa xác định. Contention khi transform/lazy import hoặc thời gian chờ là giả thuyết, chưa được chứng minh |
| Owner đề xuất              | Frontend test maintainer                                                                                   |
| Release impact             | Không là blocker chức năng hiện tại; cần xử lý trước khi phụ thuộc vào CI gate mặc định ổn định            |

Các bước đã dẫn tới lần quan sát:

1. Working tree nền `59f7ef6`, dependencies đã cài; chạy `npm run build` và `npm run test:coverage -- --reporter=default --reporter=json --outputFile=artifacts/qa/unit-results.json` đồng thời.
2. Kiểm tra JSON: hai assertion trong `application routing` thất bại; 541 assertion khác đạt.
3. Chạy riêng `npx vitest run src/app/routes.test.tsx --reporter=verbose`: cả hai đạt mà không sửa routing.
4. Chạy full `vitest.qa.config.ts` giới hạn 2 workers: đạt toàn bộ. Đây là workaround kiểm soát tải trong lần QA, chưa chứng minh sửa root cause.

Bằng chứng: [JSON lần đầu](../../artifacts/qa/unit-results.json), [log lần đầu](../../artifacts/qa/logs/unit-initial.log), [rerun](../../artifacts/qa/logs/routing-recheck.log), [JSON cuối](../../artifacts/qa/unit-final.json). Mức tái hiện trong phiên: một lần full run lỗi, một full run và một isolated run không lỗi; không có thống kê tần suất dài hạn.

Đề xuất xử lý: đo import/render khi chạy cùng tải; tách điều kiện cold lazy loading với assertion focus; kiểm tra router disposal giữa test; chỉ điều chỉnh timeout khi có số đo. Không thêm retry để che lỗi. Tiêu chí đóng đề xuất: có nguyên nhân/sửa phù hợp và chạy lặp cả suite lẫn hai ca với cấu hình CI tương ứng, giữ mọi lần thất bại trong evidence. Các bước xác minh bổ sung này **chưa thực hiện**.

## Khoảng trống xác minh và nội dung

| ID     | Phát hiện                                                                       | Phân loại / trạng thái                                           | Xử lý                                                                           |
| ------ | ------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| RB-01  | Chưa chạy VoiceOver/NVDA/TalkBack hoặc người dùng không nhìn màn hình           | Chặn accessibility sign-off; NOT RUN; không phải bug đã tái hiện | Thực thi M01–M06                                                                |
| RB-02  | Chưa kiểm tra OS kill/PWA/gián đoạn audio/offline trên điện thoại thật          | Chặn mobile sign-off; NOT RUN                                    | Thực thi M09–M13, M17–M18                                                       |
| OBS-01 | Build xác nhận 9 bài học hợp lệ nhưng 0 đã duyệt; thư viện trẻ ẩn đúng thiết kế | Quan sát nội dung đã xác minh, không phải bug                    | Chỉ chặn nếu release công bố nội dung học cho trẻ                               |
| GAP-01 | Branch coverage của useContentPackage/PwaStatus/AppDialog còn thấp              | Khoảng trống coverage đã đo                                      | Ưu tiên thêm test lỗi/transition phù hợp; không suy ra lỗi sản phẩm từ coverage |

Lỗi hạ tầng `listen EPERM` đã được khắc phục bằng quyền chạy server local. Trong lúc tạo test mới, lint bắt generated Playwright JS và một callback `act` trong test mới; đã sửa ignore cho artifact và callback, kiểm tra lint cuối đạt. Hai mục này không được báo thành bug ứng dụng.
