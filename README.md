# Phim Trong 30 Phút

Thư viện tóm tắt và review phim bằng tiếng Việt, mỗi phim đọc khoảng 30–40 phút, dựng từ phụ đề SDH tiếng Anh.

## Cấu trúc

```
index.html            khung trang: giao diện, cách hiển thị, chuyển phim theo #p1, #p2, #loat-phim
data/films.json       danh sách phim trên kệ
data/p1.json, p2.json nội dung từng phim (hồi, nhân vật, cài cắm, từ vựng, số liệu SDH…)
data/series.json      trang mạch xuyên suốt cả loạt
audio/                giọng đọc MP3 cho từng hồi
tools/srt_stats.py    đếm số liệu từ tệp .srt
tools/validate.py     kiểm tra dữ liệu trước khi đưa lên
tools/build_audio.py  tạo lại giọng đọc bằng Piper
```

## Thêm một phim

1. Đếm số liệu: `python3 tools/srt_stats.py phim.srt --names Harry Ron … > stats.json`
2. Tạo `data/<id>.json` theo khuôn của `data/p2.json`, thêm phim vào `data/films.json`.
3. (Tùy chọn) Tạo giọng đọc: `python3 tools/build_audio.py --model vi_VN-vais1000-medium.onnx --film <id>`
4. Kiểm tra: `python3 tools/validate.py`

## Xem trên máy

Trang tải dữ liệu bằng `fetch`, nên cần chạy qua một máy chủ nhỏ thay vì mở thẳng tệp:

```
python3 -m http.server 8000
```

rồi mở http://localhost:8000.

## Đăng lên GitHub Pages

Workflow `.github/workflows/pages.yml` chạy `tools/validate.py` ở mỗi lần push và đăng trang khi nhánh `main` thay đổi. Trong Settings → Pages của repo, chọn Source là **GitHub Actions**.

## Bản quyền

Không đưa tệp phụ đề (.srt) lên repo: `.gitignore` đã chặn sẵn. Trang chỉ chứa tóm tắt, nhận xét và vài câu trích ngắn.
