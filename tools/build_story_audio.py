#!/usr/bin/env python3
"""Tạo bản kể chuyện liền mạch (một tệp MP3 dài) cho từng phim từ data/stories/<id>.json.

    pip install piper-tts
    python3 tools/build_story_audio.py --model vi_VN-vais1000-medium.onnx [--film p1] [--length-scale 1.25]

Kết quả:
  public/audio/<id>-truyen.mp3   một tệp duy nhất, mono 40 kbps, đọc chậm, nghỉ giữa các chương
  public/truyen/<id>.txt         văn bản thuần để đưa vào TTS khác (VieNeu-TTS, Siri…)
  data/stories/<id>.json         thêm "audio", "duration" (giây) và "start" (giây) cho từng chương

Cần ffmpeg trong PATH. Muốn dùng giọng khác, chỉ cần thay hàm synth().
"""
import argparse, json, os, subprocess, tempfile, wave

ROOT = os.path.join(os.path.dirname(__file__), "..")
RATE = 22050


def synth(text, wav, a):
    subprocess.run(["python3", "-m", "piper", "-m", a.model, "-f", wav,
                    "--sentence-silence", str(a.pause), "--length-scale", str(a.length_scale)],
                   input=text.encode(), check=True, capture_output=True)


def silence(path, sec):
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b"\0\0" * int(RATE * sec))


def dur(path):
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()


def plain(st):
    out = [st["title"], "", st["intro"], ""]
    for i, c in enumerate(st["chapters"]):
        out += [f"Chương {i + 1}. {c['title']}", ""] + [p + "\n" for p in c["paras"]]
    return "\n".join(out).strip() + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--film", nargs="*")
    ap.add_argument("--length-scale", type=float, default=1.25)
    ap.add_argument("--pause", type=float, default=0.7, help="nghỉ giữa các câu (giây)")
    ap.add_argument("--gap", type=float, default=2.0, help="nghỉ giữa các chương (giây)")
    a = ap.parse_args()
    sdir = os.path.join(ROOT, "data", "stories")
    os.makedirs(os.path.join(ROOT, "public", "truyen"), exist_ok=True)
    for name in sorted(os.listdir(sdir)):
        fid = name[:-5]
        if a.film and fid not in a.film:
            continue
        path = os.path.join(sdir, name)
        st = json.load(open(path, encoding="utf-8"))
        open(os.path.join(ROOT, "public", "truyen", fid + ".txt"), "w", encoding="utf-8").write(plain(st))
        with tempfile.TemporaryDirectory() as tmp:
            parts, t = [], 0.0
            head = os.path.join(tmp, "head.wav")
            synth(f"{st['title']}.\n{st['intro']}", head, a)
            gap = os.path.join(tmp, "gap.wav"); silence(gap, a.gap)
            parts += [head, gap]; t += dur(head) + a.gap
            for i, c in enumerate(st["chapters"]):
                c["start"] = round(t, 1)
                w = os.path.join(tmp, f"c{i}.wav")
                synth(f"Chương {i + 1}. {c['title']}.\n" + "\n".join(c["paras"]), w, a)
                parts += [w, gap]; t += dur(w) + a.gap
            lst = os.path.join(tmp, "list.txt")
            open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
            out = f"audio/{fid}-truyen.mp3"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
                            "-ac", "1", "-ar", str(RATE), "-b:a", "40k", os.path.join(ROOT, "public", out)], check=True)
        st["audio"], st["duration"] = out, round(t, 1)
        json.dump(st, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"{out}: {t / 60:.1f} phút, {len(st['chapters'])} chương")


if __name__ == "__main__":
    main()
