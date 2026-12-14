# OrtresWeb

Trang giới thiệu và tải ứng dụng **Ortres**.

Đây chỉ là một trang web tĩnh: một "bộ phim" 3D ngắn chạy theo thanh cuộn (5 cảnh: Seed, Flow, Grain,
Tutorial, Night) kể Ortres là gì, rồi kết thúc bằng nút **Download**. Không có backend, không có tài
khoản, không có dữ liệu thật.

Dựng bằng Vite, three.js (WebGPU, tự lùi về WebGL2), GSAP và Lenis.

## Chạy

Cần Node 20 trở lên.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # xuất ra dist/, đưa lên bất kỳ host tĩnh nào
npm run preview   # xem thử bản đã build
```

## Trước khi đưa lên mạng

Sửa `src/config.js`:

- `DOWNLOADS`: link tải cho Windows / macOS / Linux. Chưa có link nào thì nút Download ẩn đi và trang
  ghi "Downloads are not available yet."
- `TUTORIAL_VIDEO`: video hướng dẫn (để file trong `public/assets/` hoặc dùng link ngoài).

## Tài liệu

- [docs/structure.md](docs/structure.md): cấu trúc thư mục, luồng chạy, muốn sửa gì thì sửa ở đâu
- [docs/rules.md](docs/rules.md): quy tắc viết code cho dự án
