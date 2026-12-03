"""원고료 기자단 모아보기 (2026-12-03 시범 운영).
인플렉서 기자단 목록(inflexer.net:5000/press, type=PRS)을 읽어
- 전체 목록은 Supabase press_feed 표에만(SUPABASE_SERVICE_KEY, 저장소·사이트 파일에 안 올림)
- data.json press 에는 개수와 맛보기 3개만(원고료 큰 순, 마감 2일 이상 남은 것)
제품을 주는 것("~원 상당")과 시험 글은 뺀다. 체험모아 기자단 API 는 2026-12-03 부터 막혀서 인플렉서로 바꿨다.
쓰기: SUPABASE_SERVICE_KEY=... python3 scripts/press_feed.py   (키가 없으면 data.json 만 바꿈)
"""
import json, os, re, sys, datetime, urllib.request, urllib.error, urllib.parse

KST = datetime.timezone(datetime.timedelta(hours=9))
now = datetime.datetime.now(KST)
today = now.date().isoformat()
MEDIA = ["BP_", "BC_", "IP_", "IR_", "YS_", "YP_", "TT_", "TH_", "SR_"]
CH = {"BP_": "blog", "BC_": "clip", "IP_": "insta", "IR_": "reels", "YS_": "youtube", "YP_": "youtube", "TT_": "tiktok", "TH_": "threads", "SR_": "shop"}
UA = {"User-Agent": "Mozilla/5.0", "Origin": "https://inflexer.net", "Referer": "https://inflexer.net/press"}


def get(url, headers=None, data=None, method=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    with urllib.request.urlopen(req, timeout=40) as r:
        b = r.read()
        return json.loads(b) if b else None


def amt(o):
    """원고료 원문에서 앞에 나온 첫 금액(10,000P · 3만원 · 포인트 3000)."""
    o = (o or "").replace(",", "")
    best = None
    for pat, f in ((r"([0-9]+(?:\.[0-9]+)?)\s*만\s*(?:원|P|p|포인트)?", lambda m: int(float(m.group(1)) * 10000)),
                   (r"([0-9]{3,7})\s*(?:원|P|p|포인트|point)", lambda m: int(m.group(1))),
                   (r"(?:포인트|원고료)\s*([0-9]{3,7})", lambda m: int(m.group(1)))):
        m = re.search(pat, o)
        if m and (best is None or m.start() < best[0]):
            best = (m.start(), f(m))
    return best[1] if best else None


q = "&".join("media=" + m for m in MEDIA)
raw = get("https://inflexer.net:5000/press?" + q + "&type=PRS&target=TOTAL", UA)
rows = (raw or {}).get("result") or []
print("inflexer press", len(rows), "valid", (raw or {}).get("is_valid"))
if not rows:
    sys.exit("인플렉서 기자단 목록이 비어 있어요 — 예전 목록 그대로 둠")

seen, out = set(), []
for x in rows:
    url, e = (x.get("url") or "").strip(), (x.get("apl_due_dt") or "")[:10]
    t = re.sub(r"\s+", " ", x.get("title") or "").strip()
    o = re.sub(r"\s+", " ", x.get("offer") or "").strip()
    if not url.startswith("http") or not e or e < today or url in seen:
        continue
    if re.search(r"상당|[0-9]개 제공", o) or re.search(r"^\[?시험\]?|노출 금지", t):
        continue
    seen.add(url)
    out.append({"id": url, "t": t[:200], "src": x.get("domain") or "", "url": url, "o": o[:200], "amt": amt(o),
                "ch": CH.get(x.get("media"), ""), "s": (x.get("apl_stt_dt") or "")[:10] or None, "e": e,
                "pub": (x.get("pub_due_dt") or "")[:10] or None, "at": now.isoformat()})
print("원고료 기자단", len(out))

d = json.load(open("data.json", encoding="utf-8"))
key = os.environ.get("SUPABASE_SERVICE_KEY", "").strip()
base = (d.get("auth") or {}).get("url", "").rstrip("/")
if key and base:
    H = {"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json", "Prefer": "return=minimal"}
    try:
        get(base + "/rest/v1/press_feed?id=neq.__none__", H, method="DELETE")
        for i in range(0, len(out), 200):
            get(base + "/rest/v1/press_feed", H, json.dumps(out[i:i + 200], ensure_ascii=False).encode(), "POST")
        print("Supabase press_feed 저장", len(out))
    except urllib.error.HTTPError as e:
        print("::warning::Supabase press_feed 저장 실패", e.code, "(supabase/press_feed.sql 을 아직 실행 안 했으면 404)")
else:
    print("::warning::SUPABASE_SERVICE_KEY 가 없어 Supabase 에는 안 넣음")

# 맛보기: 원고료 숫자가 있고 마감 2일 이상 남은 것 중 큰 순 3개(블로그 먼저)
d2 = (now.date() + datetime.timedelta(days=2)).isoformat()
pick = sorted([r for r in out if r["amt"] and r["e"] >= d2], key=lambda r: (r["ch"] != "blog", -(r["amt"] or 0)))[:3]
d["press"] = {"at": now.replace(microsecond=0).isoformat(), "n": len(out), "src": "인플렉서",
              "list": [{"t": r["t"], "o": r["o"] or "원고료는 모집 글 참고", "e": r["e"], "ch": r["ch"], "img": ""} for r in pick]}
open("data.json", "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
print("data.json press n", len(out))
