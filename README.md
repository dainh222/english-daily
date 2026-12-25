# English mỗi ngày

App học tiếng Anh offline: 60 bài (30 Data Engineer trong `data.js`, 30 giao tiếp trong `lessons.js`), 480 từ; 20 bài đọc song ngữ (`readings.js`), 96 mẫu câu (`phrases.js`); flashcard, ghép cặp, nghe chép (`practice.js`), kiểm tra, ôn tập ngắt quãng, chuỗi ngày học.

## Cài lên iPhone
iPhone chỉ cho chạy offline khi trang được tải qua HTTPS, nên cần đưa thư mục này lên mạng một lần.

1. Vào https://app.netlify.com/drop (cần tài khoản miễn phí để giữ trang lâu dài) và kéo thả cả thư mục `english-daily`.
   Hoặc dùng GitHub Pages: đẩy các file lên một repo, bật Settings → Pages.
2. Mở link bằng **Safari** trên iPhone → nút Chia sẻ → **Thêm vào MH chính**.
3. Mở app từ biểu tượng một lần khi còn mạng. Sau đó tắt mạng vẫn dùng được.

## Chạy thử trên máy Mac
    python3 -m http.server 8000
rồi mở http://localhost:8000

## Sửa nội dung
Thêm hoặc sửa bài trong `lessons.js`, sau đó tăng số phiên bản `CACHE` trong `sw.js` và đăng lại.
Trên iPhone, mở app khi có mạng, đóng hẳn rồi mở lại để nhận bản mới.
