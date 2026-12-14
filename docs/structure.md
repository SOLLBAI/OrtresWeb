# Cấu trúc dự án

Trang web Ortres là **một trang duy nhất**: một "bộ phim" 3D chạy theo thanh cuộn (5 cảnh) để giới thiệu
Ortres, kết thúc bằng nút tải ứng dụng. Không có backend, không có router, không có framework UI:
Vite + three.js (WebGPU, tự lùi về WebGL2) + GSAP + Lenis.

## Thư mục

```
OrtresWeb/
├── index.html              Toàn bộ chữ trên trang + khung HTML của các lớp phủ
├── public/assets/          File tĩnh, phục vụ nguyên trạng
│   ├── brand/              Logo, favicon
│   └── models/             traveller.glb (con robot, làm bằng Forma)
├── src/
│   ├── main.js             Điểm vào: tạo mọi thứ, vòng lặp khung hình, màn hình tải
│   ├── config.js           Cài đặt cho chủ trang: link tải, video hướng dẫn
│   ├── content.js          Nội dung mà code cần: 5 cảnh, 5 agent mẫu, 5 lớp harness
│   ├── engine/             Phần dùng chung, không biết gì về câu chuyện
│   │   ├── stage.js        Renderer + hậu kỳ (bloom, vignette, grain, chuyển cảnh mờ dần)
│   │   ├── input.js        Con trỏ: tia rẽ lá, nhấn giữ để tua nhanh, chạm để chọn
│   │   ├── cameraPath.js   Camera theo keyframe (spline Catmull-Rom)
│   │   ├── sky.js          Bầu trời sao + dải Ngân Hà
│   │   ├── math.js         clamp/smooth/band/ease, RNG có seed, chiếu điểm 3D ra pixel
│   │   └── adaptiveQuality.js  Giảm độ phân giải khi máy yếu
│   ├── film/               Thế giới 3D
│   │   ├── world.js        Lớp World: trạng thái phim + update() mỗi khung hình
│   │   ├── cameraKeys.js   Đường đi của camera qua cả 5 cảnh
│   │   ├── constants.js    Số đo dùng chung (vị trí mặt cắt, khung màn hình, …)
│   │   ├── palette.js      Toàn bộ màu của phim
│   │   ├── tree.js         Sinh cây (cành, rễ) và rải điểm sáng lên cây
│   │   ├── robot.js        Nạp robot từ .glb thành điểm; bản dự phòng nếu không nạp được
│   │   └── layers/         Mỗi vật thể 3D một file (shader TSL)
│   │       ├── treeDots.js   Cây ~200k điểm, gói việc chạy trên cành, lá bay thành màn hình/sao
│   │       ├── disc.js       Đĩa vòng sáng dưới đất
│   │       ├── glows.js      Ánh sáng ở gốc, quầng tím, hạt giống rơi
│   │       ├── slice.js      Mặt cắt thân cây (5 vòng) xoắn thành thiên hà
│   │       ├── traveller.js  Con robot
│   │       └── shared.js     Hàm dựng vật liệu/sprite dùng chung
│   ├── ui/                 Lớp trang web (DOM) nằm trên canvas
│   │   ├── dom.js          $, $$, announce (cho trình đọc màn hình), setOpacity
│   │   ├── motion.js       Công tắc Motion (đầy đủ / êm), nhớ lựa chọn
│   │   ├── scroll.js       Cuộn ↔ vị trí phim F, bay tới một cảnh
│   │   ├── copy.js         Khối chữ từng cảnh, lớp tối phía sau, gợi ý "Scroll to grow"
│   │   ├── chapters.js     Thanh chương bên phải, link data-f, tấm tiêu đề khi sang cảnh
│   │   ├── titleCard.js    Tấm tiêu đề giữa các cảnh (GSAP)
│   │   ├── agents.js       Cảnh 02: gửi việc cho agent, nhãn trên tán cây
│   │   ├── rings.js        Cảnh 03: chọn một lớp harness, nhãn ghim vào vòng
│   │   ├── tutorial.js     Cảnh 04: màn hình video trong lá + trình phát toàn màn hình
│   │   ├── hud.js          Timecode và dòng thông số ở góc
│   │   └── downloads.js    Nút Download theo hệ điều hành của khách
│   └── styles/             CSS, mỗi file một phần trang (thứ tự nạp trong index.css)
└── docs/                   Tài liệu này
```

## Luồng chạy

Mọi thứ xoay quanh một con số: **vị trí phim `F`, từ 0 đến 5**. Phần nguyên là cảnh
(0 Seed, 1 Flow, 2 Grain, 3 Tutorial, 4 Night), phần lẻ là tiến độ trong cảnh đó.

```
cuộn trang ──scroll.filmAt()──▶ app.F ──▶ world.update(F)  ──▶ stage.render()   (canvas)
                                     └──▶ ui/*.update()                         (DOM phủ lên)
```

1. `main.js` khởi động: dựng renderer, nạp robot, dựng thế giới, biên dịch trước shader của từng cảnh
   (để cuộn lần đầu không giật), rồi mới ẩn màn hình tải.
2. Mỗi khung hình (`frame()` trong `main.js`):
   - đọc `scrollY` → `F`;
   - `world.update()` đặt mọi uniform của shader và vị trí camera theo `F`;
   - `stage.render()` vẽ;
   - các module `ui/` cập nhật chữ, nhãn, nút theo `F` và theo vị trí 3D đã chiếu ra màn hình.
3. Cuộn ngược thì phim chạy ngược: không có gì phụ thuộc vào thứ tự đã xem, chỉ phụ thuộc vào `F`.
   Ngoại lệ duy nhất: đoạn mở đầu (hạt giống rơi xuống) chạy theo đồng hồ `app.tIntro`.

Trạng thái chung nằm trong object `app` của `main.js` (`F`, `clock`, `tIntro`, `full`, `ready`, …).
Module nào cần thì nhận `app` qua tham số; không có biến toàn cục nào khác.

## Chế độ Motion

- **Đầy đủ**: camera trôi nhẹ, gió lay lá, đĩa xoay, tấm tiêu đề có hiệu ứng chữ.
- **Êm** (mặc định khi hệ điều hành bật "giảm chuyển động"): không gì tự chuyển động, chỉ cuộn và bấm
  mới đổi hình. Hai cú bay camera dài được thay bằng cảnh mờ chéo: `stage` vẽ thêm một lượt từ camera
  thứ hai (`world.camB`) giữ góc nhìn cũ và trộn hai lượt bằng `stage.u.dissolve`.

## Sửa những thứ hay gặp

| Muốn đổi | Sửa ở đâu |
| --- | --- |
| Link tải, video hướng dẫn | `src/config.js` |
| Chữ trên trang | `index.html` |
| Tên/màu/việc mẫu của agent | `src/content.js` (`AGENTS`) |
| Độ dài cuộn của mỗi cảnh | `src/content.js` (`SHOTS[i].length`, đơn vị vh) |
| Màu của phim | `src/film/palette.js` |
| Màu, font của chữ và nút | `src/styles/tokens.css` |
| Góc máy | `src/film/cameraKeys.js` |
| Khi nào một hiệu ứng bật/tắt theo cuộn | hàm `update*` tương ứng trong `src/film/world.js` |

## Công cụ kiểm tra

Trang để sẵn `window.__ortres` cho console và test trình duyệt:

```js
__ortres.app.paused = true;   // dừng vòng lặp thật
__ortres.skipIntro();         // bỏ qua đoạn hạt giống rơi
__ortres.setF(2.25);          // ép vị trí phim (null để trả về theo cuộn)
__ortres.step(60);            // chạy 60 khung hình 1/60 s
```

Thêm `?calm` hoặc `?full` vào URL để ép chế độ Motion, `?webgl` để ép WebGL2.
