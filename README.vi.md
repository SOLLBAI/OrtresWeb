# OrtresWeb

[English](README.md) · **Tiếng Việt**

Trang giới thiệu và tải ứng dụng **Ortres**.

Đây chỉ là một trang web tĩnh, chưa có gì khác: phần giới thiệu và chỗ tải ứng dụng. Mở trang là một đoạn intro giọt
nước. Đầu trang là con sứa phát sáng giữa đàn cá. Dưới đó là lệnh cài và nút tải cho Windows, macOS, Linux. Tiếp theo là phần cách hoạt động và
danh sách agent được hỗ trợ. Footer là cảnh vách đá lúc hoàng hôn. Chữ trên trang viết bằng tiếng Anh. Toàn bộ vẽ bằng WebGL2 theo kiểu chấm halftone.

Không có backend, không có tài khoản, không thu thập dữ liệu.

## Chạy

Cần Node 20 trở lên.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # xuất ra dist/, đưa lên bất kỳ host tĩnh nào
npm run preview   # xem thử bản đã build
npm test          # chạy test
```

## Trước khi đưa lên mạng

Sửa `src/config.js`:

- `INSTALL`: các lệnh cài hiện ở hero (curl, PowerShell, npx), lấy theo hướng dẫn cài của Ortres.
- `DOWNLOADS`: link tải cho từng hệ điều hành. Hiện để `#`, nên nút tải chưa dẫn đi đâu.
- `JELLY_VIDEO`: video sứa đang phát thẳng từ Pexels. Nên tải một bản về `public/assets/` rồi trỏ `src` vào đó.

## Tài liệu

- [docs/structure.md](docs/structure.md): cấu trúc thư mục, trang chạy thế nào, muốn sửa gì thì sửa ở đâu
- [docs/rules.md](docs/rules.md): quy tắc viết code cho dự án
