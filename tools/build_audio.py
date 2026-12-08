#!/usr/bin/env python3
"""Tạo lại tệp MP3 giọng đọc cho từng hồi bằng Piper (chạy trên máy của bạn).

    pip install piper-tts
    python3 tools/build_audio.py --model vi_VN-vais1000-medium.onnx [--film p1] [--length-scale 1.08]

Cần ffmpeg trong PATH. Tệp ra: audio/<phim>-hoi-<n>.mp3 và trường "audio" trong data/<phim>.json được cập nhật.
Muốn đổi giọng khác (edge-tts, VieNeu…), chỉ cần thay hàm synth().
"""
import argparse, html, json, os, re, subprocess, tempfile

ROOT = os.path.join(os.path.dirname(__file__), "..")
NUM = {1: "một", 2: "hai", 3: "ba", 4: "bốn", 5: "năm", 6: "sáu", 7: "bảy", 8: "tám"}


def clean(h):
    t = html.unescape(re.sub(r"<[^>]+>", "", h))
    return t.replace("“", "").replace("”", "").replace("…", ".")


def synth(text, wav, a):
    subprocess.run(["python3", "-m", "piper", "-m", a.model, "-f", wav,
                    "--sentence-silence", "0.4", "--length-scale", str(a.length_scale)],
                   input=text.encode(), check=True, capture_output=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--film", nargs="*")
    ap.add_argument("--length-scale", type=float, default=1.08)
    a = ap.parse_args()
    films = json.load(open(os.path.join(ROOT, "data/films.json"), encoding="utf-8"))["films"]
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    for f in films:
        if a.film and f["id"] not in a.film:
            continue
        path = os.path.join(ROOT, "data", f["id"] + ".json")
        d = json.load(open(path, encoding="utf-8"))
        for i, act in enumerate(d["acts"]):
            prefix = f.get("audioPrefix") or f"Phần {NUM.get(f['part'], f['part'])}"
            text = "\n".join([f"{prefix}. {act['label']}. {act['title']}."]
                             + [clean(p["html"]) for p in act["paras"]]
                             + ["Vì sao quan trọng. " + clean(act["why"])])
            out = f"audio/{f['id']}-hoi-{i+1}.mp3"
            with tempfile.TemporaryDirectory() as tmp:
                wav = os.path.join(tmp, "a.wav")
                synth(text, wav, a)
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1",
                                "-ar", "22050", "-b:a", "48k", os.path.join(ROOT, "public", out)], check=True)
            act["audio"] = out
            print(out)
        json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
