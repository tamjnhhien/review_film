#!/usr/bin/env python3
"""Đếm số liệu từ một tệp phụ đề .srt (ưu tiên bản SDH) cho trang Phim Trong 30 Phút.

Cách dùng:
    python3 tools/srt_stats.py phim.srt --names Harry Ron Hermione > stats.json

Kết quả (JSON):
    blocks      tổng số khối phụ đề
    lines       số khối có lời thoại (đã bỏ mô tả âm thanh và nhãn người nói)
    cues        số mô tả âm thanh trong [ngoặc vuông]
    dialogMin   tổng số phút có thoại hiện trên màn hình
    words       số từ tiếng Anh được nói
    endMin      phút của câu phụ đề cuối cùng
    bins        số câu thoại theo từng khung 10 phút
    speakers    nhãn người nói (HARRY:, VOICE:…) và số lần xuất hiện
    cueList     [phút, mô tả] của từng mô tả âm thanh
    names       số lần mỗi tên trong --names được nhắc trong thoại
"""
import argparse
import collections
import json
import re
import sys

CUE = re.compile(r"\[([^\]]+)\]")
TAG = re.compile(r"<[^>]+>")
SPEAKER = re.compile(r"\b([A-Z][A-Z\.' ]*[A-Z0-9]):")


def ts(s):
    h, m, rest = s.strip().split(":")
    sec, ms = rest.split(",")
    return int(h) * 3600 + int(m) * 60 + int(sec) + int(ms) / 1000


def parse(path):
    text = open(path, encoding="utf-8-sig").read().replace("\r\n", "\n")
    for block in re.split(r"\n\s*\n", text.strip()):
        rows = block.split("\n")
        if len(rows) < 3 or "-->" not in rows[1]:
            continue
        start, end = rows[1].split("-->")
        yield ts(start), ts(end), " ".join(rows[2:])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("srt")
    ap.add_argument("--names", nargs="*", default=[])
    ap.add_argument("--bin", type=int, default=10, help="độ dài mỗi khung, tính bằng phút")
    a = ap.parse_args()

    blocks = lines = words = 0
    dialog = 0.0
    end_min = 0
    bins = collections.Counter()
    speakers = collections.Counter()
    cues = []
    spoken = []
    for start, end, raw in parse(a.srt):
        blocks += 1
        end_min = start / 60
        for c in CUE.findall(raw):
            cues.append([round(start / 60, 1), c])
        for s in SPEAKER.findall(raw):
            speakers[s.strip()] += 1
        clean = SPEAKER.sub("", TAG.sub("", CUE.sub("", raw))).strip(" -")
        if not clean:
            continue
        lines += 1
        dialog += end - start
        words += len(clean.split())
        bins[int(start // (a.bin * 60))] += 1
        spoken.append(clean)

    full = " ".join(spoken)
    out = {
        "blocks": blocks,
        "lines": lines,
        "cues": len(cues),
        "dialogMin": round(dialog / 60, 1),
        "words": words,
        "endMin": round(end_min, 1),
        "bins": [bins[i] for i in range(max(bins) + 1)] if bins else [],
        "speakers": speakers.most_common(),
        "cueList": cues,
        "names": {n: len(re.findall(r"\b" + re.escape(n), full)) for n in a.names},
    }
    json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
    print()


if __name__ == "__main__":
    main()
