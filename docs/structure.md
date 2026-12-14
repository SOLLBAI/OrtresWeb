# Cấu trúc dự án

Trang web Ortres là **một trang duy nhất**: giới thiệu Ortres và cho tải ứng dụng. Không backend, không router,
không framework UI. Chỉ có Vite, WebGL2 viết tay và CSS thuần.

Mọi hình ảnh động trên trang được vẽ bằng **một shader WebGL2** theo kiểu chấm halftone (như video in lưới chấm):

| Cảnh | Ở đâu trên trang | Nội dung |
| --- | --- | --- |
| Intro | Phủ cả màn hình lúc mở trang | Giọt nước rơi chậm, chạm mặt nước, bắn cột nước, gợn sóng, rồi trắng xoá và trang hiện ra |
| Ocean | Mục đầu trang (hero) | Con sứa phát sáng (video Pexels), đàn cá nhỏ bơi quanh, đèn pin theo con trỏ |
| Cliff | Footer | Người đứng trên vách đá lúc hoàng hôn, biển động, parallax theo chuột, chạm vào nước ra gợn sóng |

## Thư mục

```
OrtresWeb/
├── index.html                 Toàn bộ chữ và khung HTML của trang
├── public/assets/
│   ├── brand/                 Favicon
│   └── img/                   Ảnh cảnh vách đá: hero_fg.jpg + 3 ảnh dữ liệu hero_m1..3.png
├── src/
│   ├── main.js                Điểm vào: khởi động, vòng lặp khung hình, intro ⇄ trang, nút LIVE
│   ├── config.js              Cài đặt cho chủ trang: lệnh cài, link tải, video sứa
│   ├── state.js               Trạng thái dùng chung (S): đang intro?, tạm dừng?, cỡ khung đang vẽ
│   ├── util.js                $, clamp, ease, sstep, đồng hồ trang
│   ├── views.js               Các khung vẽ (cả màn hình, hero, footer): kích thước, chép ảnh ra canvas 2D
│   ├── input.js               Con trỏ: parallax và gợn sóng ở footer, đèn pin và cá giật mình ở hero
│   ├── debug.js               window.__ortres (chỉ khi URL có ?debug)
│   ├── gl/
│   │   ├── context.js         Ngữ cảnh WebGL2 duy nhất, hàm tạo texture
│   │   ├── programs.js        3 bản dịch của shader (intro / cliff / ocean) và bản đang dùng
│   │   └── textures.js        Atlas ký tự ASCII, ảnh cảnh vách đá
│   ├── shaders/               Shader chính, chia theo cảnh (ráp lại theo thứ tự trong index.js)
│   │   ├── header.glsl        Khai báo uniform, hàm dùng chung
│   │   ├── intro.glsl         Dò tia giọt nước, khúc xạ, phản chiếu, gợn sóng
│   │   ├── cliff.glsl         Hoàng hôn, mặt biển, sóng vỡ, vách đá, người
│   │   ├── ocean.glsl         Video sứa, đàn cá, bọt, đèn pin
│   │   └── style.glsl         Lên tông tím và phủ lưới chấm, hàm main()
│   ├── scenes/
│   │   ├── intro.js           Vật lý giọt nước và đường đi camera theo thời gian
│   │   ├── cliff.js           Khớp ảnh vào footer, giữ chữ không đè lên người và mặt trời, gợn sóng
│   │   └── ocean/
│   │       ├── index.js       Ghép cảnh sứa: video + đàn cá + đèn pin
│   │       ├── video.js       Phát video, đưa khung lên GPU, tự cân sáng, khung cắt bám theo con sứa
│   │       ├── frameCache.js  Bộ nhớ khung: sứa bơi qua lại liền mạch, không thấy chỗ lặp
│   │       └── school.js      Đàn cá (boids 3 chiều)
│   ├── ui/
│   │   ├── intro.js           Ẩn/hiện trang quanh intro, lớp trắng tan dần, dòng tiêu đề tự gõ
│   │   └── download.js        Tab hệ điều hành, lệnh cài, nút chép, nhãn nút tải
│   └── styles/                CSS, mỗi file một phần trang (thứ tự nạp trong index.css)
├── tools/
│   ├── prep_hero.py           Tạo lại ảnh trong public/assets/img/ từ ảnh mẫu
│   └── src/ref_cliff.webp     Ảnh mẫu của cảnh vách đá
└── docs/                      Tài liệu này
```

## Luồng chạy

1. `main.js` khởi động:
   - gắn nút tải, LIVE, SKIP;
   - tạo ngữ cảnh WebGL2 (không có thì hiện trang tĩnh, xem `.nogl` trong CSS);
   - bắt đầu dịch 3 bản shader **song song, không chặn trang**;
   - nạp ảnh và video.
2. **Intro**: canvas `#c` phủ cả màn hình. Lần đầu vào, trang ghi "Đang chuẩn bị" trong vài giây chờ dịch shader;
   các lần sau trình duyệt đã nhớ sẵn bản dịch. Hết intro (hoặc bấm SKIP / Esc) thì lớp trắng tan dần và trang hiện ra.
3. **Trên trang**, mỗi khung hình (`frame()` trong `main.js`):
   - mỗi khung đang hiện (hero, footer) được vẽ vào góc của `#c` (lúc này đã ẩn) rồi chép ngay sang canvas 2D
     của chính khung đó (`views.js`), nhờ vậy khung cuộn theo trang mà không trễ nhịp;
   - khung nào đã cuộn khuất thì không vẽ.

### Vì sao shader dịch thành 3 bản

Shader rất lớn. Dịch cả khối một lần có máy mất hơn một phút, GPU treo và mất ngữ cảnh. Vì vậy `programs.js` thay
`uniform int uMode` bằng hằng số (0, 1 hoặc 2) cho từng bản, và trình dịch bỏ hết phần của các cảnh khác.

### Video sứa

- `video.js` phát video Pexels thẳng từ mạng. Video chỉ chạy khi khung sứa thật sự đang được vẽ.
- `frameCache.js`: ở lượt phát đầu, khung hình được chép vào một texture mảng. Sau đó cảnh chạy qua lại trong bộ nhớ:
  chậm dần, đứng yên rồi đổi chiều, nên mắt không thấy chỗ nối.
- Máy không đủ bộ nhớ GPU thì quay về kiểu lặp cũ: tua về đầu đoạn và tan dần.

## Sửa những thứ hay gặp

| Muốn đổi | Sửa ở đâu |
| --- | --- |
| Lệnh cài, link tải | `src/config.js` (`DOWNLOADS`) |
| Video sứa (nên tự lưu một bản trước khi lên mạng) | `src/config.js` (`JELLY_VIDEO`) |
| Chữ trên trang (tiếng Anh) | `index.html` |
| Các câu tự gõ ở tiêu đề | `src/ui/intro.js` (`PHRASES`) |
| Danh sách agent | `index.html` (`.alist`) |
| Nhãn nút tải, nút chép | `src/ui/download.js` |
| Màu, font của chữ và nút | `src/styles/tokens.css` |
| Màu của cảnh (tông tím) | `src/shaders/style.glsl` (`violet`, `dusk`) |
| Ảnh cảnh vách đá | thay ảnh mẫu, chạy `python tools/prep_hero.py`, rồi tăng `CLIFF_VERSION` trong `src/gl/textures.js` |
| Nhịp intro | `src/scenes/intro.js` (`DROP`, `JET`, `T`) |

## Công cụ kiểm tra

Mở trang với `?debug` để có `window.__ortres`:

```js
__ortres.end();                                   // bỏ qua intro
__ortres.sheet([{intro: 2}, {intro: 6}, {hero: 10}], 3, 0.5);   // vẽ đúng các trạng thái thành một bảng ảnh
__ortres.bench({hero: 10});                       // ms mỗi khung cho một trạng thái
__ortres.school(30, 1);                           // theo dõi đàn cá trong 30 s
__ortres.state();                                 // shader đã dịch chưa, cỡ khung, video, bám sứa…
```

`sheet` dựng đúng từng thời điểm nên hai lần chạy cùng tham số ra ảnh giống hệt nhau. Dùng nó để kiểm tra một thay đổi
có làm khác hình hay không.
