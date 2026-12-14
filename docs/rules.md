# Quy tắc viết code

Mục tiêu: người sau đọc một file là hiểu file đó làm gì, sửa một thứ không làm vỡ thứ khác,
và trang vẫn mượt trên máy yếu.

## Tổ chức

- **Một file, một việc.** Mỗi vật thể 3D một file trong `src/film/layers/`, mỗi phần giao diện một file
  trong `src/ui/`, mỗi phần CSS một file trong `src/styles/`. File dài quá ~400 dòng thì tách.
- **Phụ thuộc đi một chiều:** `ui/` → `film/` → `engine/`. `engine/` không biết câu chuyện,
  `film/` không chạm DOM, chỉ `ui/` và `main.js` đọc/ghi DOM.
- **Module UI là factory:** `createX(app, deps)` trả về `{ update(), … }`. Nhận phụ thuộc qua tham số,
  không import lẫn nhau theo vòng. `main.js` là nơi duy nhất nối chúng lại.
- **Không biến toàn cục.** Trạng thái chung nằm trong `app` (ở `main.js`). `window.__ortres` chỉ dành
  cho kiểm tra.
- **Một nơi cho mỗi loại dữ liệu:**
  - chữ người đọc → `index.html` (để trang vẫn đọc được khi tắt JavaScript);
  - nội dung code cần (cảnh, agent, lớp) → `src/content.js`;
  - cài đặt chủ trang → `src/config.js`;
  - màu phim → `src/film/palette.js`; màu giao diện → `src/styles/tokens.css`;
  - số đo hình học dùng chung → `src/film/constants.js`.
  Không viết cứng một màu hay một con số ở hai nơi.

## Phim chạy theo `F`

- Mọi thứ nhìn thấy phải là **hàm của `F`** (và của `app.tIntro` cho đoạn mở đầu). Cuộn ngược phải ra
  đúng hình như lúc cuộn xuôi. Không lưu "đã xem cảnh này rồi".
- Bật/tắt hiệu ứng bằng `smooth()` / `band()` trên `F`, không dùng `if` nhảy cứng (gây giật hình).
- Chuyển động tự chạy (gió, đĩa xoay, camera trôi) phải dừng hẳn ở chế độ êm (`calm`).
- Số ngẫu nhiên trong thế giới 3D dùng `rng(seed)` để mọi lần mở trang ra cùng một hình.
  Đổi thứ tự các lần gọi `R()` là đổi hình: chỉ làm khi cố ý.

## Hiệu năng

Trang vẽ ~200k điểm mỗi khung hình. Giữ nó mượt:

- **Không cấp phát trong vòng lặp khung hình**: dùng lại `Vector3`, object tạm (`this.tmp`, `_s`, …).
- **Đọc DOM trước, ghi sau** trong cùng một khung hình (đo `offsetWidth` hết rồi mới đặt `transform`),
  để trình duyệt chỉ tính layout một lần.
- **Không ghi DOM khi giá trị không đổi**: so với giá trị cũ trước khi ghi (xem `setOpacity`).
- Di chuyển phần tử bằng `transform`, không bằng `left/top` (trừ màn hình video bám theo khung lá).
- Không thêm animation CSS chạy liên tục.
- Việc nặng (sinh cây, biên dịch shader) làm sau màn hình tải, không làm giữa lúc cuộn.

## Shader (TSL)

- Viết bằng node TSL của three.js (`three/tsl`), không viết chuỗi GLSL.
- Mỗi `uniform` có tên ngắn gọn và được khai báo một chỗ: `World.init()` (`this.u`). Layer nhận `U`
  và chỉ đọc. Chỉ `World.update*()` ghi giá trị uniform.
- `Loop` phải nằm trong `Fn(() => …)()`; đặt ngoài `Fn`, three bỏ qua vòng lặp mà không báo lỗi.
- Màu trong shader là hệ số tuyến tính: lớn hơn 1 là ánh sáng sẽ được bloom bắt lấy.

## Giao diện

- Mọi nút bấm phải dùng được bằng bàn phím; mọi thứ chỉ có trong hình 3D phải có đường vào bằng
  DOM (danh sách agent, danh sách vòng, nút Tutorial).
- Thay đổi quan trọng báo cho trình đọc màn hình qua `announce()`.
- Kiểm tra cả màn hình hẹp (≤ 760 px: chữ nằm dưới đáy, ảnh nằm trên) và chế độ êm.
- Không giả dữ liệu thật: số liệu và việc của agent là ví dụ, và trang nói rõ như vậy.

## Comment

- Comment giải thích **vì sao**, không kể lại code làm gì.
- Đầu mỗi file một đoạn ngắn: file này là gì, nằm ở đâu trong phim.
- Viết comment bằng tiếng Anh cho thống nhất với code; tài liệu trong `docs/` viết tiếng Việt.

## Kiểm tra trước khi xong

1. `npm run build` không lỗi.
2. `npm run dev`, cuộn hết 5 cảnh rồi cuộn ngược về đầu.
3. Bật/tắt Motion; thử màn hình điện thoại (DevTools, 375 px).
4. Console không có lỗi.
