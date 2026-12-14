# Phim Trong 30 Phút

Thư viện tóm tắt và review phim bằng tiếng Việt, mỗi phim đọc khoảng 30–40 phút, dựng từ phụ đề SDH tiếng Anh. Trang được dựng bằng [Astro](https://astro.build) thành HTML tĩnh và đăng lên GitHub Pages: https://tamjnhhien.github.io/review_film/

## Cấu trúc

```
data/films.json             danh sách loạt phim và phim trên kệ (thứ tự, tên ngắn, năm, loạt)
data/<id>.json              nội dung từng phim (p1…p3 là Harry Potter, dune-2021 là Dune) (hồi, nhân vật, cài cắm, từ vựng, số liệu SDH…)
data/series/<id>.json       trang mạch xuyên suốt của một loạt phim
data/stories/<id>.json      bản kể chuyện liền mạch ~30 phút để nghe (chương, mốc giây trong MP3)
public/audio/               giọng đọc MP3 cho từng hồi và <id>-truyen.mp3 cho bản kể chuyện
public/truyen/              văn bản thuần của bản kể chuyện, để đọc bằng TTS khác
src/content.config.ts       schema dữ liệu: build sẽ báo lỗi nếu file phim thiếu trường hoặc sai mốc
src/pages/index.astro       trang chủ (kệ phim)
src/pages/phim/[id].astro   trang một phim → /phim/p1/
src/pages/loat-phim/[id].astro  trang loạt phim → /loat-phim/harry-potter/
src/layouts/Base.astro      khung chung: thanh kệ, công tắc “Chưa xem phim”, chân trang
src/scripts/app.ts          tương tác: chế độ chưa xem phim, nhớ chỗ đọc, nghe audio
src/styles/global.css       giao diện
tools/srt_stats.py          đếm số liệu từ tệp .srt
tools/validate.py           kiểm tra nhanh dữ liệu và file audio
tools/build_audio.py        tạo giọng đọc từng hồi bằng Piper
tools/build_story_audio.py  tạo một MP3 dài cho bản kể chuyện, kèm mốc chương và tệp .txt
```

## Chạy trên máy

```
npm install
npm run dev        # http://localhost:4321/review_film/
npm run build      # xuất ra dist/
```

## Thêm một phim

1. Đếm số liệu: `python3 tools/srt_stats.py phim.srt --names Harry Ron … > stats.json`
2. Tạo `data/<id>.json` theo khuôn của `data/dune-2021.json`, thêm phim vào `data/films.json`. Phim thuộc loạt mới thì khai báo loạt trong mảng `series` của file đó; trang loạt phim (`data/series/<loạt>.json`) là tùy chọn.
3. (Tùy chọn) Tạo giọng đọc: `python3 tools/build_audio.py --model vi_VN-vais1000-medium.onnx --film <id>`
4. (Tùy chọn) Viết `data/stories/<id>.json` rồi chạy `python3 tools/build_story_audio.py --model vi_VN-vais1000-medium.onnx --film <id>`. Mỗi chương khoảng 500–600 âm tiết; Piper đọc chậm khoảng 210 âm tiết mỗi phút, nên 6.000 âm tiết là chừng 30 phút.
5. Kiểm tra: `python3 tools/validate.py && npm run build`

## Đăng trang

Workflow `.github/workflows/pages.yml` kiểm tra dữ liệu và dựng trang ở mọi pull request, và đăng lên GitHub Pages khi nhánh `main` thay đổi. Trong Settings → Pages của repo, Source phải là **GitHub Actions**.

## Bản quyền

Không đưa tệp phụ đề (.srt) lên repo: `.gitignore` đã chặn sẵn. Trang chỉ chứa tóm tắt, nhận xét và vài câu trích ngắn.
