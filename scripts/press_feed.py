"""원고료 기자단 모아보기 (2026-12-03 시범 운영).
인플렉서 기자단 목록(inflexer.net:5000/press, type=PRS)을 읽어
- 전체 목록은 Supabase press_feed 표에만(SUPABASE_SERVICE_KEY, 저장소·사이트 파일에 안 올림)
- data.json press 에는 개수와 맛보기 3개만(원고료 큰 순, 마감 2일 이상 남은 것)
제품을 주는 것("~원 상당")과 시험 글은 뺀다. 체험모아 기자단 API 는 2026-12-03 부터 막혀서 인플렉서로 바꿨다.
쓰기: SUPABASE_SERVICE_KEY=... python3 scripts/press_feed.py   (키가 없으면 data.json 만 바꿈)
"""
import json, os, re, sys, time, datetime, html as _h, urllib.request, urllib.error, urllib.parse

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

def _txt(u, hd=None):
    req = urllib.request.Request(u, headers=hd or {"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8", "replace")

# 리뷰노트·스타일씨 기자단(인플렉서에 없음, 2026-12-03 추가). 지원자·모집 숫자도 같이 온다. 막히면 건너뜀.
def _kst(iso):
    try: return (datetime.datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(KST)).date().isoformat()
    except Exception: return None
RNCH = {"BLOG": "blog", "BLOG_CLIP": "blog", "INSTAGRAM": "insta", "REELS": "reels", "YOUTUBE": "youtube", "SHORTS": "youtube", "CLIP": "clip", "TIKTOK": "tiktok"}
try:
    rn, pg = [], 1
    while pg < 20:
        j = get("https://www.reviewnote.co.kr/api/v2/campaigns?s=default&sort=REPORTER&limit=100&page=%d" % pg, {"User-Agent": "Mozilla/5.0", "Referer": "https://www.reviewnote.co.kr/campaigns"})
        rn += j.get("objects") or []
        if not j.get("has_more"): break
        pg += 1; time.sleep(0.6)
    k = 0
    for x in rn:
        e = _kst(x.get("applyEndAt") or "")
        url = "https://www.reviewnote.co.kr/campaigns/%s" % x.get("id")
        if x.get("status") != "SELECT" or not e or e < today or url in seen: continue
        o = re.sub(r"\s+", " ", x.get("offer") or "").strip()
        if re.search(r"상당|[0-9]개 제공", o) and not re.search(r"원고료", o): continue
        seen.add(url); k += 1
        out.append({"id": url, "t": "[기자단] " + (x.get("title") or "")[:190], "src": "리뷰노트", "url": url, "o": o[:200], "amt": x.get("infPoint") or amt(o),
                    "ch": RNCH.get(x.get("channel"), "blog"), "s": None, "e": e, "pub": None, "at": now.isoformat(),
                    "a": x.get("applicantCount"), "n": x.get("infNum") or None})
    print("리뷰노트 기자단", len(rn), "→", k)
except Exception as ex:
    print("::warning::리뷰노트 기자단 못 읽음", str(ex)[:120])
SCCH = {"naverblog": "blog", "instagram": "insta", "instagramreels": "reels", "naverclip": "clip", "youtubeshorts": "youtube", "tiktok": "tiktok"}
try:
    sc, pg, tot = [], 1, 1
    while pg < 10 and len(sc) < tot:
        j = (get("https://api2.stylec.co.kr:6439/v1/trial?order=default&page=%d&count=200&include_finish=false" % pg, {"User-Agent": "Mozilla/5.0", "Origin": "https://www.stylec.co.kr"}) or {}).get("data") or {}
        d0 = j.get("data") or []; tot = j.get("Total") or 0; sc += d0
        if not d0: break
        pg += 1
    k = 0
    for x in sc:
        if x.get("wr_type_label") != "기자단": continue
        e = (x.get("tr_recruit_finish") or "")[:10]; url = "https://www.stylec.co.kr/trials/%s" % x.get("wr_id")
        if not e or e < today or url in seen: continue
        cb = x.get("tr_cashback_amt") or 0
        seen.add(url); k += 1
        out.append({"id": url, "t": "[기자단] " + (x.get("wr_subject") or "")[:190], "src": "스타일씨", "url": url,
                    "o": ("원고료 %s원 (스타일씨 캐시)" % format(cb, ",")) if cb else "원고료는 모집 글 참고", "amt": cb or None,
                    "ch": SCCH.get(x.get("sns_type"), "blog"), "s": (x.get("tr_recruit_start") or "")[:10] or None, "e": e, "pub": None, "at": now.isoformat(),
                    "a": x.get("tr_enroll_cnt"), "n": x.get("tr_recruit_max") or None})
    print("스타일씨 기자단", k)
except Exception as ex:
    print("::warning::스타일씨 기자단 못 읽음", str(ex)[:120])
print("합계", len(out))

# 모아뷰 기자단(Type 30): 인플렉서·리뷰노트·스타일씨에 없는 캠페인만 더함(서울오빠·아싸뷰·어디야 등, 2026-12-03 추가).
# 경쟁률은 모아뷰 숫자가 늦어서(CLAUDE.md 경쟁률 줄) 넣지 않는다.
def _ck(u):
    q = urllib.parse.urlparse(u); ids = re.findall(r"\d{4,}", q.query + q.path)
    return q.netloc.replace("www.", "", 1) + "#" + (ids[-1] if ids else q.path)
have = {_ck(r["url"]) for r in out}
MVCH = {"블로그": "blog", "인스타": "insta", "릴스": "reels", "클립": "clip", "유튜브": "youtube", "쇼츠": "youtube", "틱톡": "tiktok"}
MOAVIEW = False  # 2026-12-03 자동 작업 요청을 모아뷰가 거절(406) — 우회하지 않고 끔
try:
    k, pg = 0, 1
    while MOAVIEW and pg < 60:
        req = urllib.request.Request("https://moaview.co.kr/home/filter", data=json.dumps({"Type": 30, "PageNo": pg, "Sort": "1"}).encode(),
                                     headers={"Content-Type": "application/json", "User-Agent": "Mozilla/5.0", "Referer": "https://moaview.co.kr/?type=30"}, method="POST")
        with urllib.request.urlopen(req, timeout=30) as rr:
            hh = rr.read().decode("utf-8", "replace")
        lis = [(m.group(1), seg) for seg in hh.split('<li class="list_item"')[1:] for m in [re.search(r'data-url="([^"]+)"', seg)] if m]
        if not lis: break
        for url, body in lis:
            url = _h.unescape(url).replace("http://", "https://", 1) if url.startswith("http://") and "odiya" not in url else _h.unescape(url)
            if _ck(url) in have: continue
            tx = lambda c: re.sub(r"\s+", " ", _h.unescape(re.sub(r"<[^>]+>", " ", c))).strip()
            fi = [tx(x) for x in re.findall(r'class="filter_item"[^>]*>(.*?)</li>', body, re.S)]
            tit = tx((re.search(r'class="info_tit"[^>]*>(.*?)</h3>', body, re.S) or [None, ""])[1])
            off = tx((re.search(r'class="info_offer"[^>]*>(.*?)</div>', body, re.S) or [None, ""])[1])
            dd = re.search(r"D-(\d+)|D-DAY|D-day", tx(body))
            if not dd: continue
            e = (now.date() + datetime.timedelta(days=int(dd.group(1) or 0))).isoformat()
            site = tx((re.search(r'마감</span>.*?</div>\s*<div class="date_offer">\s*<span class="tit">(.*?)</span>', body, re.S) or [None, ""])[1])
            pt = next((f for f in fi if re.search(r"[0-9].*(P|원)", f)), "")
            o = pt or (off if re.search(r"원고료|포인트|[0-9]+원|[0-9]+P", off) else "")
            if re.search(r"상당|[0-9]개 제공", off) and not re.search(r"원고료|포인트", off): continue
            ch = next((MVCH[f.replace(" ", "")] for f in fi if f.replace(" ", "") in MVCH), "blog")
            have.add(_ck(url)); k += 1
            out.append({"id": url, "t": ("[기자단] " + (tit or off))[:200], "src": site.replace("체험단", "") or urllib.parse.urlparse(url).netloc,
                        "url": url, "o": (o or "원고료는 모집 글 참고")[:200], "amt": amt(o), "ch": ch, "s": None, "e": e, "pub": None, "at": now.isoformat()})
        pg += 1; time.sleep(0.5)
    print("모아뷰 기자단 더함", k)
except Exception as ex:
    print("::warning::모아뷰 기자단 못 읽음", str(ex)[:120])
print("합계(모아뷰 포함)", len(out))

# 디너의여왕 기자단(모아뷰·인플렉서에 없음, 2026-12-03 추가). 신청 a/b 숫자는 그 사이트 카드에 바로 있음.
try:
    k, pg = 0, 1
    while pg < 20:
        q = urllib.parse.urlencode({"ct": "기자단", "area1": "전국", "area2": "전체", "page": pg, "ctype": "", "query": ""})
        j = get("https://dinnerqueen.net/taste/taste_list?" + q, {"User-Agent": "Mozilla/5.0", "X-Requested-With": "XMLHttpRequest", "Referer": "https://dinnerqueen.net/taste?ct=%EA%B8%B0%EC%9E%90%EB%8B%A8"}) or {}
        segs = (j.get("layout") or "").split('qz-dq-card campaign')[1:]
        if not segs: break
        for seg in segs:
            m = re.search(r'href="(/taste/(\d+))"', seg)
            if not m: continue
            url = "https://dinnerqueen.net" + m.group(1)
            if _ck(url) in have: continue
            t = re.sub(r"\s+", " ", _h.unescape(re.sub(r"<[^>]+>", " ", seg))).strip()
            dd = re.search(r"(\d+)일 남음", t); e = (now.date() + datetime.timedelta(days=int(dd.group(1)) if dd else 0)).isoformat()
            if not dd and "오늘까지" not in t: continue
            ap = re.search(r"신청\s*([0-9,]+)\s*/\s*([0-9,]+)", t)
            tm = re.search(r"(\[[^\]]*\][^★]*?)(?:★|\d+일 남음|오늘까지)", t)
            pt = re.search(r"\+\s*([0-9,]+)\s*P?", t)
            if re.search(r"상당", t) and "기자단" not in t: continue
            if re.search(r"컨설팅|사주|점집", t): continue
            have.add(_ck(url)); k += 1
            out.append({"id": url, "t": (tm.group(1).strip() if tm else "[기자단] 디너의여왕")[:200], "src": "디너의여왕", "url": url,
                        "o": ("포인트 %s원" % pt.group(1)) if pt else "원고료는 모집 글 참고", "amt": int(pt.group(1).replace(",", "")) if pt else None,
                        "ch": "blog", "s": None, "e": e, "pub": None, "at": now.isoformat(),
                        "a": int(ap.group(1).replace(",", "")) if ap else None, "n": int(ap.group(2).replace(",", "")) if ap else None})
        pg += 1
    print("디너의여왕 기자단", k)
except Exception as ex:
    print("::warning::디너의여왕 기자단 못 읽음", str(ex)[:120])

# 서울오빠 기자단(인플렉서엔 2개뿐, 2026-12-03 추가): /campaign/?cat=448 한 페이지에 모집 중 전부(li.campaign_content). 신청·모집 숫자도 카드에 있음.
try:
    hh = _txt("https://www.seoulouba.co.kr/campaign/?cat=448")
    k = 0
    for seg in hh.split('class="campaign_content"')[1:]:
        m = re.search(r'campaign/\?c=(\d+)', seg)
        if not m: continue
        url = "https://www.seoulouba.co.kr/campaign/?c=" + m.group(1)
        if _ck(url) in have: continue
        seg = seg[:6000]
        t = re.sub(r"\s+", " ", _h.unescape(re.sub(r"<script.*?</script>|<[^>]+>", " ", seg, flags=re.S))).strip()
        tm = re.search(r"(\[기자단\][^0-9]*?)\s+서울오빠", t) or re.search(r"(\[[^\]]+\][^\n]*?)\s+서울오빠", t)
        dd = re.search(r"D-(\d+)|D-day|D-DAY", t)
        if not tm or not dd: continue
        e = (now.date() + datetime.timedelta(days=int(dd.group(1) or 0))).isoformat()
        pt = re.search(r"([0-9,]+)\s*P", t)
        ap = re.search(r"신청\s*([0-9,]+)\s*/\s*모집\s*([0-9,]+)", t)
        ch = "clip" if "thum_ch_clip" in seg else "reels" if "thum_ch_reels" in seg else "youtube" if "thum_ch_you" in seg else "insta" if "thum_ch_insta" in seg else "blog"
        have.add(_ck(url)); k += 1
        out.append({"id": url, "t": tm.group(1).strip()[:200], "src": "서울오빠", "url": url,
                    "o": ("포인트 %sP" % pt.group(1)) if pt else "원고료는 모집 글 참고", "amt": int(pt.group(1).replace(",", "")) if pt else None,
                    "ch": ch, "s": None, "e": e, "pub": None, "at": now.isoformat(),
                    "a": int(ap.group(1).replace(",", "")) if ap else None, "n": int(ap.group(2).replace(",", "")) if ap else None})
    print("서울오빠 기자단", k)
except Exception as ex:
    print("::warning::서울오빠 기자단 못 읽음", str(ex)[:120])

# 경쟁률(지원자/모집): 사이트에서 직접 읽을 수 있는 곳만(포포몬·강남맛집·리뷰플레이스, 레뷰는 시도만). 못 읽으면 비워 둔다.
import time, html as _h
def _txt(u, hd=None):
    req = urllib.request.Request(u, headers=hd or {"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=8) as r:
        return r.read().decode("utf-8", "replace")
def ap_of(url):
    p = urllib.parse.urlparse(url); h = p.netloc.replace("www.", "", 1); ids = re.findall(r"\d{4,}", p.query + p.path)
    if not ids: return None
    i = ids[-1]
    if h == "popomon.com":
        j = json.loads(_txt("https://popomon.com/api_p/campaignDetail/fetch_getCampaignData?contentIdx=" + i))
        c = ((j.get("data") or {}).get("contentsData") or {})
        a, n = c.get("C_volunteer_count"), c.get("C_choice_count")
        return [int(a), int(n)] if str(a).isdigit() and str(n).isdigit() and int(n) > 0 else None
    if h == "xn--939au0g4vj8sq.net":
        t = re.sub(r"<[^>]+>", " ", _txt("https://xn--939au0g4vj8sq.net/cp/?id=" + i)); t = re.sub(r"\s+", " ", _h.unescape(t))
        m = re.search(r"신청자\s*([0-9,]+)\s*/\s*([0-9,]+)", t)
        return [int(m.group(1).replace(",", "")), int(m.group(2).replace(",", ""))] if m else None
    if h == "reviewplace.co.kr":
        m = re.search(r"cmp_curr_num['\"][^>]*>\s*([0-9,]+)\s*/\s*([0-9,]+)", _txt("https://www.reviewplace.co.kr/pr/?id=" + i))
        return [int(m.group(1).replace(",", "")), int(m.group(2).replace(",", ""))] if m else None
    return None
got, fail, errs, t0 = 0, {}, {}, time.time()
for r in out:
    h = urllib.parse.urlparse(r["url"]).netloc.replace("www.", "", 1)
    if h not in ("popomon.com", "xn--939au0g4vj8sq.net", "reviewplace.co.kr"):
        continue
    if time.time() - t0 > 240: break                       # 전체 4분 넘으면 그만
    if fail.get(h, 0) >= 4 and not any(urllib.parse.urlparse(x["url"]).netloc.replace("www.", "", 1) == h and x.get("n") for x in out):
        continue                                            # 처음 4번 다 못 읽은 사이트는 건너뜀(막힘)
    try:
        v = ap_of(r["url"])
        if v: r["a"], r["n"] = v; got += 1
        else: fail[h] = fail.get(h, 0) + 1
    except Exception as e:
        fail[h] = fail.get(h, 0) + 1; errs[h] = str(e)[:80]
    time.sleep(0.3)
print("오류 예", errs)
print("경쟁률 읽음", got, "못 읽음", fail)

d = json.load(open("data.json", encoding="utf-8"))
key = os.environ.get("SUPABASE_SERVICE_KEY", "").strip()
base = (d.get("auth") or {}).get("url", "").rstrip("/")
if key and base:
    H = {"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json", "Prefer": "return=minimal"}
    try:
        get(base + "/rest/v1/press_feed?id=neq.__none__", H, method="DELETE")
        rows2 = [dict(r, a=r.get("a"), n=r.get("n")) for r in out]
        try:
            for i in range(0, len(rows2), 200):
                get(base + "/rest/v1/press_feed", H, json.dumps(rows2[i:i + 200], ensure_ascii=False).encode(), "POST")
        except urllib.error.HTTPError as e:
            if e.code != 400: raise
            print("::warning::press_feed 에 a·n 칸이 없어 경쟁률 없이 저장 (press_feed.sql 다시 실행 필요)")
            for i in range(0, len(out), 200):
                get(base + "/rest/v1/press_feed", H, json.dumps([{k: v for k, v in r.items() if k not in ("a", "n")} for r in out[i:i + 200]], ensure_ascii=False).encode(), "POST")
        print("Supabase press_feed 저장", len(out))
    except urllib.error.HTTPError as e:
        print("::warning::Supabase press_feed 저장 실패", e.code, e.read()[:300].decode("utf-8","replace"))
else:
    print("::warning::SUPABASE_SERVICE_KEY 가 없어 Supabase 에는 안 넣음")

# 맛보기: 원고료 숫자가 있고 마감 2일 이상 남은 것 중 큰 순 3개(블로그 먼저)
d2 = (now.date() + datetime.timedelta(days=2)).isoformat()
pick = sorted([r for r in out if r["amt"] and r["e"] >= d2], key=lambda r: (r["ch"] != "blog", -(r["amt"] or 0)))[:3]
d["press"] = {"at": now.replace(microsecond=0).isoformat(), "n": len(out), "src": "인플렉서",
              "list": [{"t": r["t"], "o": r["o"] or "원고료는 모집 글 참고", "e": r["e"], "ch": r["ch"], "img": ""} for r in pick]}
open("data.json", "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
print("data.json press n", len(out))
