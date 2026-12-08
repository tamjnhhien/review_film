#!/usr/bin/env python3
"""Kiểm tra dữ liệu phim trước khi đưa lên: JSON đọc được, đủ trường, mốc thời gian hợp lệ, tệp audio tồn tại."""
import json, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), "..")
REQ = ["id", "title", "acts", "bins", "cast", "setups", "score", "quotes", "vocab", "spoilerFrom", "stats"]
TS = re.compile(r"^\d{1,2}:\d{2}(:\d{2})?$")
errors = []

films = json.load(open(os.path.join(ROOT, "data/films.json"), encoding="utf-8"))["films"]
for f in films:
    path = os.path.join(ROOT, "data", f["id"] + ".json")
    try:
        d = json.load(open(path, encoding="utf-8"))
    except Exception as e:
        errors.append(f"{path}: {e}")
        continue
    for k in REQ:
        if k not in d:
            errors.append(f"{f['id']}: thiếu trường {k}")
    if not 0 < d.get("spoilerFrom", 0) < len(d.get("acts", [])):
        errors.append(f"{f['id']}: spoilerFrom nằm ngoài số hồi")
    for i, a in enumerate(d.get("acts", [])):
        for p in a.get("paras", []):
            if p.get("ts") and not TS.match(p["ts"]):
                errors.append(f"{f['id']} hồi {i+1}: mốc sai {p['ts']}")
        if a.get("audio") and not os.path.exists(os.path.join(ROOT, "public", a["audio"])):
            errors.append(f"{f['id']} hồi {i+1}: không thấy {a['audio']}")
    for v in d.get("vocab", []):
        if not TS.match(v["ts"]):
            errors.append(f"{f['id']}: mốc từ vựng sai {v['ts']}")
json.load(open(os.path.join(ROOT, "data/series/harry-potter.json"), encoding="utf-8"))

if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"OK: {len(films)} phim")
