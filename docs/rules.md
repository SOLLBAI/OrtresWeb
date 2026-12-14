# Quy tắc viết code

Mục tiêu: người sau đọc một file là hiểu file đó làm gì, sửa một chỗ không làm vỡ chỗ khác, và trang vẫn mượt trên
máy yếu.

## Tổ chức

- **Một file, một việc.** Mỗi cảnh một thư mục trong `features/` (code và shader của nó), mỗi phần trang một
  component trong `components/` và một file CSS. File dài quá ~400 dòng thì tách.
- **Không biến toàn cục.** Trạng thái dùng chung giữa nhiều module nằm trong `S` (`src/state.js`). Đọc `S` ở đâu
  cũng được, nhưng chỉ đổi qua các hàm `set…` trong `state.js` (bản dev báo lỗi nếu gán thẳng). Trạng thái chỉ
  một module dùng thì để trong module đó. Muốn module khác đọc/ghi được thì xuất ra một object (ví dụ `cch`, `trk`),
  không xuất biến `let` (module khác không gán lại được).
- **Module chạm GPU không làm gì lúc import.** Tạo texture, dịch shader… đặt trong hàm `init*()` (hoặc `init()` của cảnh) để `App.js` gọi
  sau khi chắc chắn có WebGL2.
- **Component không đụng DOM lúc import**, và chỉ import những file cũng như vậy (`utils/`, `state.js`, `config.js`):
  `vite.config.js` chạy chúng trong Node để tạo HTML.
- **Cảnh theo một hình dạng chung** (`mode`, `update`, `uniforms`, `init?`, xem `services/webgl/renderer.js`). Đồng hồ và tài nguyên
  của cảnh nằm trong object cảnh, không để ở vòng lặp.
- **`App.js` điều phối, không vẽ.** Code vẽ thuộc về `features/`, code DOM thuộc về `components/`, phần dùng chung
  (WebGL, con trỏ) thuộc về `services/`.
- **Một nơi cho mỗi loại dữ liệu:**
  - chữ người đọc → `src/components/` (thành HTML tĩnh lúc build, đọc được khi không có WebGL);
  - cài đặt chủ trang → `src/config.js`;
  - màu và font giao diện → `src/styles/tokens.css`; màu cảnh → shader (`style.glsl`).

## Shader

- Shader chính là chuỗi ráp từ các file `.glsl` theo thứ tự trong `src/services/webgl/shader.js`. Thứ tự này là một phần của
  code: hàm phải được khai báo trước khi dùng.
- Mọi phần riêng của một cảnh phải nằm trong nhánh `uMode` của cảnh đó, để bản dịch của cảnh khác bỏ được nó.
- Giữ mẹo `uZ`: vòng lặp chạy tới `N + uZ` (`uZ` luôn bằng 0). Nhờ vậy trình dịch HLSL trên Windows không trải vòng lặp
  ra, và cảnh vách đá dịch mất 7 s thay vì 92 s.
- Uniform không còn dùng thì đổi thành `const` (như `uFish`): trình dịch tự bỏ phần code liên quan.
- Đổi shader xong thì so lại bằng `__ortres.sheet` (xem `structure.md`), trước và sau phải ra ảnh giống nhau, trừ khi
  bạn cố ý đổi hình.

## Hiệu năng

Shader nặng, và mỗi điểm ảnh tốn nhiều phép tính. Giữ trang mượt:

- Không vẽ khung đã khuất (`IntersectionObserver` trong `views.js` lo việc này).
- Giới hạn số điểm ảnh của mỗi khung (`dprFor`). Đừng nâng giới hạn này nếu chưa đo bằng `__ortres.bench`.
- Video chỉ chạy khi khung của nó đang được vẽ, tab đang hiện và người xem không bấm tạm dừng.
- Không cấp phát trong vòng lặp khung hình: dùng lại mảng (`Float32Array`) và object có sẵn.
- Đọc DOM (`getBoundingClientRect`) chỉ khi đổi cỡ (`resize`), không đọc mỗi khung hình.
- Không thêm animation CSS chạy liên tục, trừ mấy chỗ nhỏ đã có (con trỏ nhấp nháy, chấm LIVE).

## Giao diện

- Mọi nút dùng được bằng bàn phím. Tab hệ điều hành theo chuẩn tablist: phím ← → để chuyển.
- Canvas có `role="img"` và `aria-label` mô tả cảnh; canvas chỉ để trang trí thì để `aria-hidden`.
- Không có WebGL2 thì trang vẫn phải đọc và tải được (`.nogl`).
- Kiểm tra cả màn hình dọc (≤ 700 px hoặc máy tính bảng dựng đứng: cảnh ở trên, chữ ở dưới) và màn laptop thấp
  (≤ 720 px chiều cao).
- Chữ ở footer không được đè lên người hay mặt trời: `footSpace()` trong `features/cliff/scene.js` tự lo. Đổi chữ ở footer xong
  thì xem lại ở vài cỡ màn hình.

## Comment

- Comment giải thích **vì sao**, không kể lại code làm gì.
- Đầu mỗi file có một đoạn ngắn nói file đó là gì.
- Comment trong code viết tiếng Anh; tài liệu trong `docs/` viết tiếng Việt.

## Kiểm tra trước khi xong

1. `npm test` và `npm run build` không lỗi.
2. `npm run dev`: xem hết intro, cuộn tới footer, rê chuột lên cảnh sứa và mặt biển.
3. Thử màn hình điện thoại (DevTools, 375 px).
4. Console không có lỗi.
5. Nếu có đổi shader hay cách vẽ: so bằng `__ortres.sheet`.
