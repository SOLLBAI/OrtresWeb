# Cấu trúc dự án

Một trang overview: giới thiệu Ortres và cho tải ứng dụng. Không backend, không framework UI. Chỉ có Vite, WebGL2 và
CSS thuần.

Ba cảnh động, vẽ bằng một shader WebGL2 theo kiểu chấm halftone:

| Cảnh | Ở đâu | Nội dung |
| --- | --- | --- |
| Intro | Cả màn hình lúc mở trang | Giọt nước rơi, bắn nước, trắng xoá rồi hiện trang |
| Ocean | Đầu trang | Con sứa (video Pexels), đàn cá, đèn pin theo con trỏ |
| Cliff | Footer | Người trên vách đá lúc hoàng hôn, parallax, gợn sóng khi chạm |

## Thư mục

```
OrtresWeb/
├── index.html             Khung trang chủ; phần thân do components/ tạo lúc build
├── docs.html              Khung trang tài liệu (Read the Docs), dùng cho src/docs/plugin.js
├── public/                Favicon, logo Ortres (brand/), logo các agent (giữ nguyên tên khi build)
├── src/
│   ├── main.js            Điểm vào trang chủ: font, CSS, gọi App
│   ├── docs.js            Điểm vào trang docs: font, tokens + docs.css, gọi client.js
│   ├── App.js             Khởi động: gắn nút, tạo WebGL, nạp ảnh và video, chạy vòng lặp
│   ├── config.js          Lệnh cài, link tải, video sứa
│   ├── state.js           Trạng thái dùng chung (S, chỉ đọc) và các hàm set…
│   ├── assets/images/     Ảnh cảnh vách đá
│   ├── content/docs/web/  Nội dung tài liệu người dùng (*.md + sidebar.json)
│   ├── docs/              Hệ thống render trang docs tĩnh
│   │   ├── markdown.js    Parse frontmatter & render Markdown sang HTML + TOC
│   │   ├── loader.js      Đọc sidebar.json và các file .md (chỉ chạy trong Node)
│   │   ├── render.js      Render khung HTML 3 cột và search index
│   │   ├── plugin.js      Plugin Vite: serve /docs/* lúc dev và xuất HTML tĩnh lúc build
│   │   └── client.js      Menu drawer mobile, copy code, TOC scroll-spy, tìm kiếm
│   ├── components/        Mỗi phần trang một file: Header, Hero, Download, LiveButton,
│   │                      AppShot, HowItWorks, Agents, Footer, IntroOverlay; Page.js ghép lại
│   ├── features/          Mỗi cảnh một thư mục: code + shader của cảnh đó
│   │   ├── intro/         scene.js, flow.js (chuyển intro ⇄ trang), intro.glsl
│   │   ├── ocean/         index.js, video.js, frameCache.js, school.js, ocean.glsl
│   │   └── cliff/         scene.js, cliff.glsl
│   ├── services/
│   │   ├── webgl/         context, programs, textures, shader (ráp .glsl), views, renderer (vòng lặp)
│   │   ├── pointer.js     Chuột / chạm cho hero và footer
│   │   └── debug.js       window.__ortres (khi URL có ?debug)
│   ├── utils/             dom.js, math.js, time.js
│   └── styles/            CSS, mỗi phần trang một file (thứ tự trong index.css); docs.css cho trang docs
├── tests/                 Test (Vitest): npm test (gồm cả tests/docs.test.js)
├── tools/prep_hero.py     Tạo lại ảnh vách đá từ tools/src/ref_cliff.webp
└── docs/                  Tài liệu nội bộ cho dev (rules.md, structure.md)
```

Không có `hooks/` và `.env.example`: trang không dùng React, không có biến môi trường hay bí mật.

## Chạy thế nào

1. Lúc build (và lúc `npm run dev`), `vite.config.js` gọi `Page()` để chèn HTML vào `index.html`. Vì vậy trang là HTML
   tĩnh, đọc được cả khi chưa chạy JavaScript. Component không được đụng vào DOM lúc import.
2. `App.js` gắn nút, tạo WebGL2 (không có thì trang tĩnh), dịch 3 bản shader song song, nạp ảnh và video.
3. `services/webgl/renderer.js` chạy mỗi khung hình: lúc intro thì vẽ cả màn hình, sau đó vẽ hero và footer khi
   chúng đang hiện trên màn hình.

### Cảnh

Mỗi cảnh là một object cùng hình dạng (mô tả ở đầu `renderer.js`): `mode` (bản shader nào), `update(dt, running)`,
`uniforms(u, o)` (trả `false` khi chưa sẵn sàng), `init()` nếu cần. Thêm cảnh mới thì viết object như vậy rồi thêm vào
`SCENES`.

### Vì sao shader dịch thành 3 bản

Dịch cả shader một lần có máy mất hơn một phút và treo GPU. `programs.js` thay `uniform int uMode` bằng hằng số cho
từng bản, trình dịch bỏ phần của các cảnh khác.

### Video sứa

Video phát thẳng từ Pexels, chỉ chạy khi khung sứa đang hiện. `frameCache.js` lưu khung hình vào GPU rồi cho sứa bơi
qua lại liền mạch. Máy thiếu bộ nhớ GPU thì quay về kiểu lặp thường.

## Muốn đổi gì

| Muốn đổi | Sửa ở đâu |
| --- | --- |
| Lệnh cài, link tải, video | `src/config.js` |
| Chữ của một phần trang | file tương ứng trong `src/components/` |
| Các câu tự gõ ở tiêu đề | `src/components/Hero.js` (`PHRASES`) |
| Danh sách agent, logo | `src/components/Agents.js` (`AGENTS`), logo trong `public/agents/` |
| Cửa sổ app (dựng bằng HTML theo ảnh chụp màn hình New thread của Ortres) | `src/components/AppShot.js` |
| Màu, font giao diện | `src/styles/tokens.css` |
| Màu cảnh | `src/services/webgl/shaders/style.glsl` (`violet`, `dusk`) |
| Ảnh vách đá | thay ảnh mẫu, chạy `python tools/prep_hero.py` |
| Nhịp intro | `src/features/intro/scene.js` (`DROP`, `JET`, `T`) |
| Nội dung, mục lục trang docs | `src/content/docs/web/` và `src/content/docs/web/sidebar.json` |
| Bố cục, giao diện trang docs | `src/docs/`, `src/styles/docs.css` |

## Kiểm tra

- `npm test`: test nhanh (HTML có đủ phần tử, shader còn đúng dòng `uMode`…).
- Mở trang với `?debug` để có `window.__ortres`:

```js
__ortres.end();                                        // bỏ qua intro
__ortres.sheet([{intro: 2}, {hero: 10, cam: [0, 0]}]); // vẽ đúng các trạng thái thành một bảng ảnh
__ortres.bench({hero: 10});                            // ms mỗi khung
__ortres.state();                                      // shader, cỡ khung, video…
```

`sheet` cho cùng một ảnh mỗi lần chạy, nên dùng nó để kiểm tra một thay đổi có làm khác hình không. Với cảnh vách đá
nhớ truyền `cam`, nếu không góc parallax của lần trước sẽ dính sang.
