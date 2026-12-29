"""쿠팡 메인 슬라이드 → data.json cpSlides (2026-12-29). 사용: python3 scripts/set_cp_slides.py 결과.json
   cp_main_slides.js 결과(배열)를 받아 제한 브랜드를 빼고, 예전 링크(u)가 있으면 이어 씀. u 는 coupang.yml deeplink 가 채움."""
import json, sys, datetime
sys.path.insert(0, "scripts")
try:
    from cp_banned import is_banned
except Exception:
    is_banned = lambda s: False
new = json.load(open(sys.argv[1], encoding="utf-8"))
d = json.load(open("data.json", encoding="utf-8"))
old = {x.get("cpUrl"): x.get("u") for x in d.get("cpSlides", []) if x.get("u")}
out = []
for x in new:
    if is_banned(x.get("t", "")): continue
    y = {"t": x["t"], "cpUrl": x["cpUrl"], "imgs": x["imgs"][:3], "src": x.get("src", "event"), "rate": int(x.get("rate") or 0), "u": old.get(x["cpUrl"], "")}
    out.append(y)
d["cpSlides"] = out[:10]
d["cpSlidesAt"] = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")
json.dump(d, open("data.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("cpSlides", len(out))
