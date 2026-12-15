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
sdir = os.path.join(ROOT, "data/series")
for name in os.listdir(sdir):
    json.load(open(os.path.join(sdir, name), encoding="utf-8"))
known = {s["id"] for s in json.load(open(os.path.join(ROOT, "data/films.json"), encoding="utf-8")).get("series", [])}
for f in films:
    if f.get("series") and f["series"] not in known:
        errors.append(f"{f['id']}: loạt phim {f['series']} chưa khai báo trong films.json")

stdir = os.path.join(ROOT, "data/stories")
ids = {f["id"] for f in films}
for name in (os.listdir(stdir) if os.path.isdir(stdir) else []):
    st = json.load(open(os.path.join(stdir, name), encoding="utf-8"))
    if st.get("id") != name[:-5] or st["id"] not in ids:
        errors.append(f"stories/{name}: id không khớp phim nào")
    if st.get("audio") and not os.path.exists(os.path.join(ROOT, "public", st["audio"])):
        errors.append(f"stories/{name}: không thấy {st['audio']}")
    if not os.path.exists(os.path.join(ROOT, "public/truyen", name[:-5] + ".txt")):
        errors.append(f"stories/{name}: thiếu public/truyen/{name[:-5]}.txt")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"OK: {len(films)} phim")
