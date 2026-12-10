#!/usr/bin/env python3
"""국내숙소추천 매거진(2026-10-24 시온님 요청): 매일 숙소 1곳을 소개하는 글.
입력: scripts/stays/<slug>.json  (숙소는 쿠팡트래블에 있는 곳만, 사진·사실은 쿠팡트래블 상품 페이지에서)
링크: data.json links["stay-<slug>"] = {cpUrl: 쿠팡트래블 상품 주소} → push 하면 coupang.yml 이 u(파트너스 링크)를 채운다.
출력: m/<slug>.html, m/index.html, m/list.json  (gen_share.py 끝에서 매일 다시 만들고 sitemap.xml 에 m/ 주소를 더한다)
지킬 것: 맨 위 대가성 문구, 쿠팡트래블 원문에 없는 사실·평점·순위·'최고/1위/최저가/무료' 쓰지 않기, 사진 출처 표시.
"""
import json, os, re, glob, html, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://www.dagguu.com"
e = lambda s: html.escape(str(s or ""), quote=True)
GA = re.search(r"^GA = '(.*?)'  #", open(os.path.join(ROOT, "scripts", "gen_share.py"), encoding="utf-8").read(), re.M).group(1)
d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8"))
def reel_props(slug):
    """2026-12-07 영상 속 체험단 제품: kie_prompts/<slug>.json 의 prop.id 중 지금 모집 중인 것만"""
    f = os.path.join(ROOT, "scripts", "kie_prompts", slug + ".json")
    if not os.path.exists(f): return []
    by = {it["id"]: it for it in d.get("items", [])}
    out = []
    for x in json.load(open(f, encoding="utf-8")):
        pid = (x.get("prop") or {}).get("id") if isinstance(x.get("prop"), dict) else None
        it = by.get(pid)
        if not it or it.get("closed") or any(o["id"] == pid for o in out): continue
        if it.get("end") and it["end"] < TODAY_: continue
        out.append({"id": pid, "name": it.get("name", ""), "img": it.get("image", ""), "benefit": it.get("benefit", "")[:60]})
    return out
TODAY_ = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d")
TODAY = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d")
THEME = {"인기": "요즘 인기 숙소", "신기한": "신기한 숙소", "감성": "감성 숙소"}

CSS = """.smap{height:240px;border-radius:14px;overflow:hidden;background:#eef0f4;border:1px solid #e6e6ee;z-index:0;position:relative;touch-action:pan-x pan-y pinch-zoom}.maddr{margin:10px 2px 4px;font-size:14px;color:#444}.mmore{display:inline-block;font-size:13px;color:#7a3fd0;text-decoration:none;font-weight:600;margin:2px 2px 0}.spin{background:none;border:0}.spin span{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50% 50% 50% 0;background:#7a3fd0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.3);font-size:15px}.spin i{transform:rotate(45deg);font-style:normal}.leaflet-container{font:inherit}*{box-sizing:border-box}body{margin:0;background:#fff;color:#16151c;font-family:Pretendard Variable,Pretendard,-apple-system,BlinkMacSystemFont,sans-serif;-webkit-text-size-adjust:100%;touch-action:manipulation}
a{color:inherit;text-decoration:none}.w{max-width:640px;margin:0 auto;padding:0 16px 130px}
.disc{margin:0 -16px;padding:7px 16px;background:#f6f6f8;color:#77768a;font-size:11.5px;line-height:1.5;text-align:center;position:sticky;top:0;z-index:30}
header{display:flex;justify-content:space-between;align-items:center;height:56px}.logo{font-weight:800;font-size:19px;letter-spacing:-.03em}.logo i{font-style:normal;color:#6a3fc8}
header .hl{display:flex;align-items:center;gap:4px}.bk{width:34px;height:34px;margin-left:-8px;border:0;background:none;font-size:30px;line-height:1;color:#16151c;cursor:pointer;padding:0 0 4px}
header .app{font-size:13px;font-weight:700;color:#6a3fc8;border:1px solid #e3dbf7;border-radius:999px;padding:7px 12px}
.cov{position:relative;margin:0 -16px;aspect-ratio:4/5;max-height:78vh;overflow:hidden;background:#222}.cov img{width:100%;height:100%;object-fit:cover;display:block}
.rb{position:absolute;left:14px;top:14px;z-index:2;display:inline-flex;align-items:center;gap:6px;background:#ff2d55;color:#fff;font-weight:900;font-size:15px;letter-spacing:-.02em;border-radius:999px;padding:9px 14px;box-shadow:0 6px 18px rgba(255,45,85,.45);animation:rbp 1.4s ease-in-out infinite}.rb b{background:#fff;color:#ff2d55;border-radius:999px;padding:2px 8px;font-size:13.5px}
@keyframes rbp{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}@media (prefers-reduced-motion:reduce){.rb{animation:none}}
.lc .mvc{display:block;margin-top:4px;font-size:12px;font-style:normal;font-weight:700;color:#8a8994;background:none;padding:0}.lim{position:relative;flex:none;display:block}.rb.sm{white-space:nowrap;left:50%;transform:translateX(-50%);top:auto;bottom:4px;font-size:10px;padding:3px 6px;gap:3px;animation:none;box-shadow:none}.rb.sm b{font-size:9.5px;padding:1px 4px}
.cov:after{content:"";position:absolute;inset:auto 0 0 0;height:55%;background:linear-gradient(transparent,rgba(0,0,0,.62))}
.cov .tx{position:absolute;left:20px;right:20px;bottom:22px;z-index:1;color:#fff}.cov small{display:inline-block;font-size:12px;font-weight:800;background:rgba(255,255,255,.22);backdrop-filter:blur(6px);border-radius:999px;padding:5px 10px}
.cov h1{font-size:28px;line-height:1.3;letter-spacing:-.03em;margin:10px 0 6px;text-shadow:0 2px 10px rgba(0,0,0,.35)}.cov p{margin:0;font-size:13.5px;opacity:.92}
.lead{font-size:15.5px;line-height:1.8;color:#3d3c4a;margin:22px 0 0}
.pts{margin:22px 0 0;display:grid;gap:10px}.pts div{display:flex;gap:12px;padding:14px;border:1px solid #ececf2;border-radius:16px}.pts i{font-style:normal;font-size:22px;line-height:1.2}.pts b{display:block;font-size:15px;margin-bottom:3px}.pts span{font-size:13.5px;color:#5b5a6a;line-height:1.6}
.gal{margin:30px 0 0}.gal h2,.sec h2{font-size:20px;letter-spacing:-.02em;margin:0 0 12px}.gal figure{margin:0 0 14px}.gal img{width:100%;border-radius:16px;display:block;background:#f4f4f7}.gal figcaption{font-size:13px;color:#6b6a7a;margin-top:7px;line-height:1.5}
.src{font-size:11.5px;color:#9a99a6;margin:-4px 0 0}
.sec{margin-top:34px}.sec p{font-size:15px;line-height:1.8;color:#3d3c4a;margin:0 0 10px}
.inf{width:100%;border-collapse:collapse;font-size:14px}.inf th{width:92px;text-align:left;color:#8a8994;font-weight:600;padding:10px 0;vertical-align:top;border-bottom:1px solid #f1f1f4}.inf td{padding:10px 0;line-height:1.55;border-bottom:1px solid #f1f1f4}
.fit{display:flex;flex-wrap:wrap;gap:8px}.fit span{font-size:13.5px;font-weight:700;background:#f4f0ff;color:#5b2fc0;border-radius:999px;padding:8px 12px}
.tags{margin-top:18px;font-size:13px;color:#6a3fc8;line-height:1.8}
.camp{margin-top:36px;padding:20px 18px;border-radius:18px;background:#f4f0ff}.camp h2{font-size:18px;margin:0 0 4px}.camp>p{font-size:13.5px;color:#5b5a6a;margin:0 0 10px;line-height:1.6}
.camp ul{list-style:none;margin:0;padding:0}.camp li a{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid #e6defa}
.camp li img{width:56px;height:56px;border-radius:10px;object-fit:cover;flex:none;background:#fff}.camp li b{display:block;font-size:14px;line-height:1.4}.camp li span{font-size:12.5px;color:#6b6a7a}
.camp .more{display:block;text-align:center;margin-top:12px;padding:12px;border-radius:12px;background:#6a3fc8;color:#fff;font-weight:800;font-size:14px}
.more2{margin-top:34px}.more2 h2{font-size:18px;margin:0 0 10px}.ml{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px}.ml a{flex:none;width:150px}.ml img{width:150px;height:150px;border-radius:14px;object-fit:cover;display:block;background:#f4f4f7}.ml b{display:block;font-size:13.5px;line-height:1.4;margin-top:7px}.ml small{font-size:12px;color:#8a8994}
.bar{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #eee;padding:10px 16px max(22px,calc(12px + env(safe-area-inset-bottom)));z-index:40}.bar a{display:block;max-width:608px;margin:0 auto;text-align:center;padding:15px;border-radius:14px;background:#6a3fc8;color:#fff;font-weight:800;font-size:15.5px}.bar a::after{content:" ↗"}
.mine{margin-top:22px;padding:16px 16px 14px;border-radius:16px}.mine b{display:block;font-size:15.5px;margin-bottom:4px}.mine p{margin:0 0 12px;font-size:13.5px;line-height:1.6;color:#4d4c5a}.mine small{color:#8a8994}
.mine a{display:block;text-align:center;padding:13px;border-radius:12px;font-weight:800;font-size:14.5px}.mine.on{background:#f4f0ff}.mine.on a{background:#6a3fc8;color:#fff}.mine.off{background:#fff8d6}.mine.off a{background:#fee500;color:#191600}
.deal{margin-top:22px;padding:16px;border:1.5px solid #ececf2;border-radius:16px}.deal>b{display:block;font-size:15.5px;margin-bottom:10px}
.dr{display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #f1f1f4}.dr:first-of-type{border-top:0;padding-top:2px}.dr .dl{flex:1;min-width:0}.dr .dl small{display:block;font-size:12px;color:#8a8994;margin-bottom:3px}.dr .dl strong{font-size:17px;letter-spacing:-.02em}.dr .dl s{font-size:12.5px;color:#a3a2ad;margin-left:6px}.dr .dl em{font-style:normal;color:#ff2d55;font-weight:900;font-size:15px;margin-right:5px}.dr .dl span{font-size:14px;font-weight:700;line-height:1.45}
.dr a{flex:none;font-size:13px;font-weight:800;border-radius:10px;padding:10px 12px;background:#16151c;color:#fff}.dr a::after{content:" ↗"}.dr a.yg{background:#ff1468}.bpn{margin:-2px 0 8px;font-size:12px;color:#555;line-height:1.5}.bpn b{display:inline-block;color:#2b5cd6;background:#eef4ff;border-radius:6px;padding:1px 6px;font-size:11.5px}.bpn a{color:#555;text-decoration:underline;background:none;padding:0;font-weight:600;font-size:12px}.bpn a::after{content:""}
.deal p{margin:8px 0 0;font-size:11.5px;color:#9a99a6;line-height:1.55}
.note{font-size:12px;color:#8a8994;line-height:1.6;margin:14px 0 0}
footer{margin-top:40px;font-size:12px;color:#8a8994;line-height:1.7;text-align:center}footer a{color:#6a3fc8;font-weight:700}
.lst{display:flex;flex-direction:column;gap:12px;margin-top:18px}.lc{display:flex;gap:12px;align-items:center;border:1px solid #ececf2;border-radius:16px;padding:10px}.lc img{width:84px;height:84px;border-radius:12px;object-fit:cover;flex:none;background:#f4f4f7}.lc b{display:block;font-size:15px;line-height:1.4;margin-bottom:4px}.lc small{font-size:12.5px;color:#6b6a7a;line-height:1.5}.lc em{display:inline-block;font-style:normal;font-size:11px;font-weight:800;color:#6a3fc8;background:#f4f0ff;border-radius:6px;padding:2px 6px;margin-bottom:5px}
.srch{position:sticky;top:var(--dh,0px);z-index:5;display:flex;align-items:center;gap:8px;margin:14px -16px 0;padding:10px 16px;background:#fff}.srch span{position:absolute;left:30px;font-size:15px}.srch input{width:100%;height:48px;border:1.5px solid #6a3fc8;border-radius:999px;padding:0 16px 0 42px;font-size:16px;outline:none;background:#faf8ff}
.lc{position:relative}.lc[hidden]{display:none}.lc .lgo{display:block;margin-top:4px;font-size:12px;font-weight:800;color:#6a3fc8}.lc .no{position:absolute;left:4px;top:4px;z-index:1;min-width:26px;height:22px;padding:0 6px;border-radius:8px;background:#16151c;color:#fff;font-style:normal;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}
.nores{text-align:center;color:#8a8994;font-size:14px;padding:30px 0}
h1.ix{font-size:26px;margin:18px 0 6px;letter-spacing:-.03em}
"""

SEARCH = ('<form class="srch" onsubmit="return false" role="search"><span>🔍</span>'
          '<input id="q" type="search" inputmode="search" placeholder="번호 또는 숙소 이름·지역 검색 (예: 3, 가평)" autocomplete="off" enterkeyhint="search"></form>')
SEARCH_JS = r"""<script>(function(){var q=document.getElementById('q'),L=[].slice.call(document.querySelectorAll('#lst .lc')),N=document.getElementById('nores');
function run(){var v=q.value.trim().toLowerCase().replace(/[\[\]]/g,'').replace(/^no\.?\s*/,'').replace(/^#/,''),hit=0;L.forEach(function(a){var ok=!v||(/^\d+$/.test(v)?a.getAttribute('data-no')===String(+v):a.getAttribute('data-q').indexOf(v)>=0);a.hidden=!ok;if(ok)hit++;});N.hidden=!!hit||!v;
if(window.gtag&&v.length)clearTimeout(run.t),run.t=setTimeout(function(){gtag('event','search',{search_term:'stay_mag:'+v});},1200);}
q.addEventListener('input',run);var m=(location.hash.match(/^#(\d+)$/)||location.search.match(/[?&]n=(\d+)/));if(m){q.value=m[1];run();}})();</script>"""

def load_all():
    L = []
    for f in sorted(glob.glob(os.path.join(ROOT, "scripts", "stays", "*.json"))):
        try:
            P = json.load(open(f, encoding="utf-8"))
            if P.get("date", "9999") <= TODAY: L.append(P)   # 예약해 둔 날짜가 지난 글만 공개
        except Exception as ex:
            print("숙소 글 읽기 실패", f, ex)
    L.sort(key=lambda P: (-int(P.get("no") or 0), P["date"]))  # 2026-10-31 시온님 "번호 순서대로" — 번호 큰 것(최신)부터
    return L

def _list_inf():
    try:
        sl = json.load(open(os.path.join(ROOT, "scripts", "stay_list.json"), encoding="utf-8"))
        arr = sl if isinstance(sl, list) else (sl.get("list") or sl.get("items") or [])
        return {str(e["pid"]): e["infUrl"] for e in arr if isinstance(e, dict) and e.get("pid") and e.get("infUrl")}
    except Exception:
        return {}
LIST_INF = _list_inf()

def _list_links():
    # stay_list.json 에 시온님이 준 링크(yeogi·infUrl)를 숙소 이름(띄어쓰기 무시)으로 찾기 — 매거진 글이 생기기 전에 받은 링크
    try:
        sl = json.load(open(os.path.join(ROOT, "scripts", "stay_list.json"), encoding="utf-8"))
        arr = sl if isinstance(sl, list) else (sl.get("list") or sl.get("items") or [])
        return {re.sub(r"\s+", "", e["name"]): e for e in arr if isinstance(e, dict) and e.get("name") and (e.get("yeogi") or e.get("infUrl") or e.get("yanolja"))}
    except Exception:
        return {}
LIST_LK = _list_links()

def list_lk(P):
    for k in (P.get("listName"), P.get("name")):
        if k and re.sub(r"\s+", "", k) in LIST_LK: return LIST_LK[re.sub(r"\s+", "", k)]
    return {}

def link_of(P):
    # 인플루언서 링크(시온님이 준 것) → links infUrl → stay_list.json 같은 pid 의 infUrl → 파트너스 u
    x = (d.get("links") or {}).get("stay-" + P["slug"]) or {}
    return x.get("infUrl") or LIST_INF.get(str(P.get("pid") or "")) or list_lk(P).get("infUrl") or x.get("u") or ""

def open_stays(region, n=5):
    def worth(it):
        m = re.search(r"(\d+)\s*만", str(it.get("worth") or "")); return int(m.group(1)) if m else 0
    L = [it for it in d.get("items", []) if it.get("cat") == "stay" and str(it.get("end") or "") >= TODAY and not it.get("closed")]
    same = [it for it in L if region and it.get("region") == region]
    rest = [it for it in L if it not in same]
    same.sort(key=lambda it: -worth(it)); rest.sort(key=lambda it: -worth(it))
    return (same + rest)[:n]

KAKAO = (d.get("kakao") or "http://pf.kakao.com/_xkqEFX/friend")
def camp_end(P):
    """이 숙소에 모집 중인 체험단이 있으면 가장 빠른 마감일(YYYY-MM-DD), 없으면 ""."""
    pid = str(P.get("pid") or "")
    L = [str(it.get("end") or "") for it in d.get("items", []) if it.get("cat") == "stay" and not it.get("closed") and str(it.get("end") or "") >= TODAY and ((pid and str(it.get("coupangPid") or "") == pid) or it.get("id") == P.get("camp"))]
    return min(L) if L else ""

def dday(end):
    n = (datetime.date.fromisoformat(end) - datetime.date.fromisoformat(TODAY)).days
    return "D-DAY" if n <= 0 else f"D-{n}"

def rbadge(end, cls="rb"):
    # 2026-10-25 시온님 "숙소추천 매거진 글 사진에 🚨체험단 모집중! D-1 한번 더 강조" — 날짜는 페이지 JS 가 오늘 기준으로 다시 계산(DDJS)
    if not end: return ""
    lab = "🚨모집중" if "sm" in cls else "🚨체험단 모집중!"
    return f'<span class="{cls}" data-end="{e(end)}">{lab} <b>{dday(end)}</b></span>'

DDJS = r"""<script>(function(){var t=new Date(Date.now()+9*36e5).toISOString().slice(0,10);document.querySelectorAll("[data-end]").forEach(function(x){var n=Math.round((Date.parse(x.getAttribute("data-end"))-Date.parse(t))/864e5);if(n<0){x.remove();return;}var b=x.querySelector("b");if(b)b.textContent=n===0?"D-DAY":"D-"+n;});})();</script>"""

def stay_camp(P):
    """이 숙소의 체험단(2026-10-25 시온님): 모집 중이면 신청 정보로, 끝났으면 카카오 채널 알림받기."""
    pid = str(P.get("pid") or "")
    L = [it for it in d.get("items", []) if it.get("cat") == "stay" and ((pid and str(it.get("coupangPid") or "") == pid) or it.get("id") == P.get("camp"))]
    if not L:
        try: ended = set(json.load(open(os.path.join(ROOT, "scripts", "ended_pids.json"), encoding="utf-8")))
        except Exception: ended = set()
        if not (pid and pid in ended): return ""
    op = sorted([it for it in L if str(it.get("end") or "") >= TODAY and not it.get("closed")], key=lambda it: it["end"])
    if op:
        it = op[0]; m, dd = int(it["end"][5:7]), int(it["end"][8:10])
        return (f'<section class="mine on"><b>✨ 이 숙소 체험단 모집 중이에요</b><p>{e((it.get("benefit") or "")[:60])}<br><small>{m}월 {dd}일까지 · {e(it.get("source") or "")}</small></p>'
                f'<a href="/s/{e(it["id"])}.html" id="campgo">체험단 자세히 보기 ›</a></section>')
    return ('<section class="mine off"><b>이 숙소 체험단은 모집이 끝났어요</b><p>다꾸체험단 카카오톡 채널을 추가하면 새 숙박 체험단 소식을 받아 볼 수 있어요.</p>'
            f'<a href="{e(KAKAO)}" target="_blank" rel="noopener noreferrer" id="kakaogo">🔔 알림받기 (카카오톡 채널 추가)</a></section>')

try: MRT = json.load(open(os.path.join(ROOT, "scripts", "stay_mrt.json"), encoding="utf-8"))
except Exception: MRT = {}
WD = "월화수목금토일"
try: BP = json.load(open(os.path.join(ROOT, "scripts", "stay_mrt_bp.json"), encoding="utf-8"))   # 마이리얼트립 최저가 보장제 표시를 숙소 페이지에서 직접 본 곳(2026-10-30 시온님)
except Exception: BP = {}
BP_URL = "https://www.myrealtrip.com/main/best-price"
try: CPP = json.load(open(os.path.join(ROOT, "scripts", "stay_cp.json"), encoding="utf-8"))
except Exception: CPP = {}
# 여기어때·야놀자 가격(2026-10-30 시온님 "야놀자 여기어때 가격 써주고 특가 보러가기로"): 내장 브라우저로 그 숙소 검색 결과(같은 날짜 1박·성인 2)를 읽어 scripts/stay_ota.json {slug:{yeogi|yanolja:{price,checkIn,at}}}
try: OTA = json.load(open(os.path.join(ROOT, "scripts", "stay_ota.json"), encoding="utf-8"))
except Exception: OTA = {}
def ota_row(slug, k, name, url, gid):
    o = (OTA.get(slug) or {}).get(k) or {}
    if o.get("price") and o.get("checkIn"):
        dd = datetime.date.fromisoformat(o["checkIn"])
        return f'<div class="dr"><span class="dl"><small>{name} · {dd.month}/{dd.day}({WD[dd.weekday()]}) 1박 · 성인 2명</small><strong>{o["price"]:,}원부터</strong></span><a class="yg" href="{e(url)}" target="_blank" rel="noopener noreferrer sponsored" id="{gid}">특가 보러가기</a></div>'
    return f'<div class="dr"><span class="dl"><small>{name}</small><span>{name}에서도 이 숙소를 볼 수 있어요</span></span><a class="yg" href="{e(url)}" target="_blank" rel="noopener noreferrer sponsored" id="{gid}">특가 보러가기</a></div>'
def ota_offer(slug, k, name, url):
    o = (OTA.get(slug) or {}).get(k) or {}
    if o.get("price") and o.get("checkIn"):
        dd = datetime.date.fromisoformat(o["checkIn"])
        return {"src": name, "price": o["price"], "rate": 0, "cond": f"{dd.month}/{dd.day}({WD[dd.weekday()]}) 1박 조회 기준", "u": url}
    return {"src": name, "price": 0, "rate": 0, "cond": f"{name}에서 이 숙소 보기", "u": url}

def deal_box(P):
    """할인 정보(2026-10-30 시온님): 마이리얼트립 공식 API 로 찾은 이 숙소 가격·할인 + 수익 링크, 여기어때는 시온님이 준 링크만."""
    rows = []
    m = MRT.get(P["slug"])
    if m and m.get("u") and m.get("price"):
        dd = datetime.date.fromisoformat(m["checkIn"])
        cond = f'{dd.month}/{dd.day}({WD[dd.weekday()]}) 1박 · 성인 2명'
        pr = f'<em>{m["rate"]}%</em><strong>{m["price"]:,}원</strong><s>{m["orig"]:,}원</s>' if m.get("rate", 0) >= 3 and m.get("orig", 0) > m["price"] else f'<strong>{m["price"]:,}원부터</strong>'
        rows.append(f'<div class="dr"><span class="dl"><small>마이리얼트립 · {cond}</small>{pr}</span><a href="{e(m["u"])}" target="_blank" rel="noopener noreferrer sponsored" id="mrtgo">보러가기</a></div>')
        if BP.get(P["slug"]):
            rows.append(f'<p class="bpn"><b>마이리얼트립 최저가 보장제 적용</b> · 보장 조건은 <a href="{BP_URL}" target="_blank" rel="noopener noreferrer">마이리얼트립 안내</a> 기준이에요 ({int(BP[P["slug"]]["at"][5:7])}/{int(BP[P["slug"]]["at"][8:10])} 숙소 페이지 확인)</p>')
    elif m and m.get("u"):   # 2026-11-01 시온님 "마이리얼트립 링크도 넣어줘": 조회 날짜에 빈 객실이 없어 가격이 안 잡혀도 링크는 보여 줌
        rows.append(f'<div class="dr"><span class="dl"><small>마이리얼트립</small><span>날짜를 바꿔 빈 객실을 확인해 보세요</span></span><a href="{e(m["u"])}" target="_blank" rel="noopener noreferrer sponsored" id="mrtgo">보러가기</a></div>')
    mc = d.get("mrtCoupon") or {}
    if mc.get("u") and (mc.get("until") or "9999") >= TODAY:   # 마이리얼트립 숙박세일 페스타 쿠폰(시온님이 준 링크, 모든 숙소 공용)
        ud = datetime.date.fromisoformat(mc["until"]) if mc.get("until") else None
        ut = f' · {ud.month}/{ud.day}까지' if ud else ''
        rows.append(f'<div class="dr"><span class="dl"><small>마이리얼트립 할인 쿠폰{ut}</small><span>{e(mc.get("t"))}</span></span><a href="{e(mc["u"])}" target="_blank" rel="noopener noreferrer sponsored" id="mrtcp">쿠폰 다운받기</a></div>')
    c = CPP.get(P["slug"]); cu = link_of(P)
    if c and c.get("price") and cu:   # 쿠팡트래블 같은 날짜 객실표(scripts/stay_cp.json, 브라우저로 읽음)
        dd = datetime.date.fromisoformat(c["checkIn"])
        cond = f'{dd.month}/{dd.day}({WD[dd.weekday()]}) 1박 · 기준 {c.get("base", 2)}인'
        if c.get("orig", 0) > c["price"]:
            r = round((c["orig"] - c["price"]) * 100 / c["orig"])
            pr = f'<em>{r}%</em><strong>{c["price"]:,}원</strong><s>{c["orig"]:,}원</s>'
            if c.get("tag"): cond += f' · {e(c["tag"])}'
        else: pr = f'<strong>{c["price"]:,}원부터</strong>'
        rows.append(f'<div class="dr"><span class="dl"><small>쿠팡트래블 · {cond}</small>{pr}</span><a href="{e(cu)}" target="_blank" rel="noopener noreferrer sponsored" id="cpgo">보러가기</a></div>')
    x = (d.get("links") or {}).get("stay-" + P["slug"]) or {}
    if not x.get("yeogi") and list_lk(P).get("yeogi"): x = dict(x, yeogi=list_lk(P)["yeogi"])
    yn = x.get("yanolja") or list_lk(P).get("yanolja")
    if yn:   # 시온님이 준 야놀자 제휴 링크(3ha.in, 2026-10-30)
        rows.append(ota_row(P["slug"], "yanolja", "야놀자", yn, "yanoljago"))
    if x.get("yeogi"):   # 시온님이 여기어때 파트너센터에서 만든 이 숙소 링크
        rows.append(ota_row(P["slug"], "yeogi", "여기어때", x["yeogi"], "yeogigo"))
    cp = next((y for y in (d.get("yeogi") or []) if "쿠폰" in (y.get("t") or "") and "해외" not in (y.get("t") or "") and (y.get("until") or "9999") >= TODAY and y.get("u")), None)
    if cp:
        ut = f' · {int(cp["until"][5:7])}/{int(cp["until"][8:10])}까지' if cp.get("until") else ""
        rows.append(f'<div class="dr"><span class="dl"><small>여기어때 할인 쿠폰{ut}</small><span>{e(cp.get("t"))}</span></span><a class="yg" href="{e(cp["u"])}" target="_blank" rel="noopener noreferrer sponsored" id="yeogicp">쿠폰 받기</a></div>')
    if not rows: return ""
    note = ""
    if not (m and m.get("at")) and c and c.get("at"): m = c
    if m and m.get("at"):
        note = f'<p>가격은 {int(m["at"][5:7])}월 {int(m["at"][8:10])}일 조회 기준이에요. 날짜·객실·쿠폰에 따라 달라지니 예약 화면에서 꼭 확인해 주세요. 쿠폰은 국내 숙소 공용 쿠폰이라 이 숙소에 쓸 수 있는지는 여기어때에서 확인해 주세요.</p>' if cp else f'<p>{int(m["at"][5:7])}월 {int(m["at"][8:10])}일 조회 기준이에요. 날짜·객실·쿠폰에 따라 달라지니 예약 화면에서 꼭 확인해 주세요.</p>'
    elif cp:
        note = '<p>국내 숙소 공용 쿠폰이라 이 숙소에 쓸 수 있는지는 여기어때에서 확인해 주세요.</p>'
    return f'<section class="deal"><b>🏷️ 할인 정보</b>{"".join(rows)}{note}</section>'

def map_box(P):
    """글 안 작은 지도(2026-10-30 시온님 "글 안에 작은 지도를 넣어줘"): 좌표는 쿠팡트래블 상품 페이지 location(P["geo"]).
    Leaflet 1.9.4(cdnjs) + OpenStreetMap 타일, 화면에 가까워지면 불러옴. 쿠팡으로 보내지 않는다."""
    g = P.get("geo")
    if not g: return ""
    addr = next((b for a, b in P.get("info", []) if a == "주소"), P.get("geoAddr") or P.get("area", ""))
    return (f'<section class="sec mapsec"><h2>숙소 위치</h2><div id="smap" class="smap" data-lat="{g[0]}" data-lng="{g[1]}" data-nm="{e(P["name"])}" role="img" aria-label="{e(P["name"])} 위치 지도"></div>'
            f'<p class="maddr">📍 {e(addr)}</p><a class="mmore" href="/#/map?c=stay">다꾸 지도에서 주변 숙박 체험단 보기 ›</a></section>')

MAPJS = """<script>(function(){var el=document.getElementById("smap");if(!el)return;var done=0;function go(){if(done)return;done=1;var c=document.createElement("link");c.rel="stylesheet";c.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";document.head.appendChild(c);var s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";s.onload=function(){var la=+el.dataset.lat,lo=+el.dataset.lng;var m=L.map(el,{scrollWheelZoom:false,zoomControl:true,attributionControl:true}).setView([la,lo],14);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);var ic=L.divIcon({className:"spin",html:"<span><i>💜</i></span>",iconSize:[34,34],iconAnchor:[17,34]});L.marker([la,lo],{icon:ic}).addTo(m).bindTooltip(el.dataset.nm,{direction:"top",offset:[0,-30]});};document.head.appendChild(s);}if("IntersectionObserver"in window){new IntersectionObserver(function(es,o){if(es[0].isIntersecting){o.disconnect();go();}},{rootMargin:"400px"}).observe(el);setTimeout(go,2500);}else go();})();</script>"""

def head(title, desc, canon, img):
    return f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8">{GA}
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta name="robots" content="index,follow"><link rel="canonical" href="{e(canon)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="다꾸체험단"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{e(canon)}"><meta property="og:image" content="{e(img)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon-192.png"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>{CSS}</style>'''

TOP = ('<p class="disc">이 페이지는 쿠팡 파트너스·마이리얼트립·여기어때·야놀자 제휴 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>'
       '<header><span class="hl"><button class="bk" type="button" aria-label="뒤로 가기" onclick="if(history.length>1&&document.referrer)history.back();else location.href=\'/\'">‹</button>'
       '<a class="logo" href="/">다꾸<i>체험단</i></a></span><a class="app" href="/m/">감성숙소 추천 더 보기 ›</a></header>')


# 2026-11-01 시온님 "숙소는 링크 클릭하기 전에는 숙소 이름 노출하지 않을래": 매거진 글·목록·릴스 카드·오늘의 감성숙소에 숙소 이름을 쓰지 않는다.
# 이름은 "객실·가격 보기"(쿠팡트래블 등) 링크를 눌러야 보인다. 글 json 의 name 은 그대로 두고(링크·검색용) 화면에 나가는 글만 가린다.
GENERIC = {"글램핑", "리조트", "풀빌라", "호텔", "료칸", "펜션", "스테이", "카라반", "캠핑장", "독채", "한옥", "by", "아늑", "스파", "온천", "&"}
def name_tokens(P):
    area = re.sub(r"[()]", " ", P.get("area", "")).split()
    out = set()
    for nm in (P.get("name"), P.get("listName")):
        if not nm: continue
        out.add(nm); out.add(nm.replace(" ", ""))
        for t in re.split(r"[\s&]+", nm):
            t = t.strip()
            if len(t) >= 3 and t not in GENERIC and t not in area and not re.fullmatch(r"[가-힣]{2}(시|군|구|도)", t): out.add(t)
    return sorted(out, key=len, reverse=True)
def mask(P, txt):
    for t in name_tokens(P): txt = txt.replace(t, "이 숙소")
    txt = re.sub(r"#이 숙소\S*\s*", "", txt)
    return txt.replace("이 숙소 이 숙소", "이 숙소")
def build(P, allP):
    slug = P["slug"]; canon = f"{SITE}/m/{slug}.html"
    ph = P["photos"]; cov = ph[0]
    title = P.get("title") or f'No.{P.get("no","")} {" ".join(P["h1"])} · {P["area"]} {P.get("type","숙소")} | 다꾸 감성숙소 추천'
    desc = P.get("desc") or P["lead"][:110]
    u = link_of(P)
    mm, dd = int(P["date"][5:7]), int(P["date"][8:10])
    pts = "".join(f'<div><i>{e(a)}</i><span><b>{e(b)}</b>{e(c)}</span></div>' for a, b, c in P.get("points", []))
    # 2026-12-07 시온님 "네이버 이미지·동영상 검색": 사진 설명은 이름 대신 "지역 + 숙소 유형 + 장면", 릴스 영상이 있으면 VideoObject·영상 칸·영상 사이트맵
    _ar = re.sub(r"\(.*?\)", "", P.get("area", "")).split()
    city = (_ar[0] if _ar[-1].endswith("구") and len(_ar) > 1 else _ar[-1]) if _ar else ""
    kw = (city + " " + P.get("type", "숙소")).strip()
    gal = "".join(f'<figure><img src="{e(x["src"])}" alt="{e(kw)} {e(x.get("cap",""))}" loading="lazy" referrerpolicy="no-referrer"><figcaption>{e(x.get("cap",""))}</figcaption></figure>' for x in ph[1:])
    inf = "".join(f'<tr><th>{e(a)}</th><td>{e(b)}</td></tr>' for a, b in P.get("info", []))
    fit = "".join(f'<span>{e(x)}</span>' for x in P.get("fit", []))
    guide = "".join(f'<section class="sec"><h2>{e(g["h"])}</h2>' + "".join(f"<p>{e(t)}</p>" for t in g["p"]) + "</section>" for g in P.get("guide", []))
    tags = " ".join("#" + e(t) for t in P.get("tags", []))
    S = open_stays(P.get("region", ""))
    camp = ""
    if S:
        lis = "".join(f'<li><a href="/s/{e(it["id"])}.html"><img src="{e(it.get("image") or "")}" alt="" loading="lazy" referrerpolicy="no-referrer"><span><b>{e(it["name"])}</b><span>{e((it.get("benefit") or "")[:40])}</span></span></a></li>' for it in S)
        camp = (f'<section class="camp"><h2>{e(P.get("region") or "전국")} 숙박 체험단도 있어요</h2><p>숙박을 제공받고 후기를 남기는 조건의 체험단이에요. 지금 모집 중인 곳을 모았어요.</p><ul>{lis}</ul>'
                f'<a class="more" href="/#/list?cat=stay">숙박 체험단 더 보기</a></section>')
    others = [Q for Q in allP if Q["slug"] != slug][:8]
    more = ""
    if others:
        more = '<section class="more2"><h2>다른 감성숙소 추천</h2><div class="ml">' + "".join(
            f'<a href="/m/{e(Q["slug"])}.html"><img src="{e(Q["photos"][0]["src"])}" alt="" loading="lazy" referrerpolicy="no-referrer"><b>{e(" ".join(Q["h1"]))}</b><small>{e(Q["area"])}</small></a>' for Q in others) + '</div></section>'
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": " ".join(P["h1"]), "datePublished": P["date"], "image": [x["src"] for x in ph[:3]],
          "about": {"@type": "LodgingBusiness", "address": next((b for a, b in P.get("info", []) if a == "주소"), P["area"])},
          "publisher": {"@type": "Organization", "name": "다꾸체험단", "url": SITE}}
    vid = ""
    if os.path.exists(os.path.join(ROOT, "v", slug + ".mp4")):
        vname = f'{kw} 영상 · {" ".join(P["h1"])}'
        ldv = {"@context": "https://schema.org", "@type": "VideoObject", "name": vname, "description": desc,
               "thumbnailUrl": [f"{SITE}/v/{slug}.jpg"], "contentUrl": f"{SITE}/v/{slug}.mp4", "uploadDate": P["date"] + "T17:00:00+09:00",
               "publisher": {"@type": "Organization", "name": "다꾸체험단", "url": SITE}}
        vid = (f'<section class="sec"><h2>영상으로 둘러보기</h2><video src="/v/{slug}.mp4" poster="/v/{slug}.jpg" controls playsinline preload="none" style="width:100%;max-width:420px;border-radius:14px;display:block;margin:0 auto;background:#000" aria-label="{e(vname)}"></video>'
               f'<p class="src">숙소 사진으로 만든 소개 영상이에요 (AI 연출 장면 포함).</p>' + "".join(
                   (f'<h3 style="font-size:15px;margin:14px 0 8px">영상 속 제품</h3>' if i == 0 else "") +
                   f'<a href="/s/{e(q["id"])}.html" style="display:flex;gap:10px;align-items:center;padding:8px;border:1px solid #eee;border-radius:12px;margin-bottom:6px;color:inherit;text-decoration:none"><img src="{e(q["img"])}" alt="" style="width:52px;height:52px;border-radius:8px;object-fit:cover" referrerpolicy="no-referrer"><span style="flex:1;font-size:13px;line-height:1.4"><b>{e(q["name"])}</b><br><small style="color:#888">체험단 모집 중 · 자세히 보기 ›</small></span></a>'
                   for i, q in enumerate(reel_props(slug))) + '<p class="src">영상 속 제품은 AI 로 연출해 넣은 것이며 숙소에서 제공하는 물건이 아니에요.</p>' * bool(reel_props(slug)) + f'</section><script type="application/ld+json">{json.dumps(ldv, ensure_ascii=False)}</script>')
    bar = f'<div class="bar"><a href="{e(u)}" target="_blank" rel="noopener noreferrer sponsored" id="go">객실·가격 보기</a></div>' if u else ""
    out = head(title, desc, canon, (SITE + "/images/og/m-" + slug + ".jpg" if os.path.exists("images/og/m-" + slug + ".jpg") else cov["src"])) + f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script></head><body><div class="w">{TOP}' + f'''
<section class="cov"><img src="{e(cov["src"])}" alt="{e(kw)} {e(cov.get("cap",""))}" referrerpolicy="no-referrer">{rbadge(camp_end(P))}<div class="tx"><small>No.{e(P.get("no",""))} · {e(THEME.get(P.get("theme"), "감성숙소 추천"))} · {e(P["area"])}</small><h1>{e(P["h1"][0])}<br>{e(P["h1"][1])}</h1></div></section>
<p class="lead">{e(P["lead"])}</p>
{stay_camp(P)}
{deal_box(P)}
<div class="pts">{pts}</div>
<section class="gal"><h2>공간 둘러보기</h2>{gal}<p class="src">사진: 쿠팡트래블 숙소 정보</p></section>
{vid}
<section class="sec"><h2>기본 정보</h2><table class="inf">{inf}</table></section>
{map_box(P)}
{('<section class="sec"><h2>이런 여행에 어울려요</h2><div class="fit">'+fit+'</div></section>') if fit else ""}
{guide}
<p class="tags">{tags}</p>
<p class="note">숙소 정보는 {mm}월 {dd}일 쿠팡트래블 상품 페이지를 기준으로 정리했어요. 객실·요금·운영 시설은 바뀔 수 있으니 예약 전에 꼭 확인해 주세요.</p>
{camp}
{more}
<footer>다꾸체험단 · 국내 감성숙소 추천 매거진<br><a href="/m/">감성숙소 추천 전체 보기</a> · <a href="/">www.dagguu.com</a></footer>
</div>{bar}
<script>document.addEventListener("click",function(ev){{if(!window.gtag)return;var nm={json.dumps(slug, ensure_ascii=False)};if(ev.target.closest("#go,#cpgo"))gtag("event","coupang_click",{{place:"stay_mag",item_name:nm}});if(ev.target.closest("#mrtgo,#mrtcp"))gtag("event","mrt_click",{{place:"stay_mag",item_name:nm}});if(ev.target.closest("#yanoljago"))gtag("event","yanolja_click",{{place:"stay_mag",item_name:nm}});if(ev.target.closest("#yeogigo,#yeogicp"))gtag("event","yeogi_click",{{place:"stay_mag",item_name:nm}});if(ev.target.closest("#kakaogo"))gtag("event","kakao_add",{{place:"stay_mag",item_name:nm}});if(ev.target.closest("#campgo"))gtag("event","camp_click",{{place:"stay_mag",item_name:nm}});}});</script>{DDJS}{MAPJS if P.get("geo") else ""}
<script src="/mv.js" defer></script></body></html>
'''
    out = mask(P, out)
    open(os.path.join(ROOT, "m", slug + ".html"), "w", encoding="utf-8").write(out)
    return {"no": P.get("no", 0), "slug": slug, "name": "", "q": P["name"], "area": P["area"], "theme": P.get("theme", ""), "t": " ".join(P["h1"]), "tl": P["h1"], "d": mask(P, P["lead"])[:80], "date": P["date"], "img": cov["src"], "campEnd": camp_end(P)}

if __name__ == "__main__":
    os.makedirs(os.path.join(ROOT, "m"), exist_ok=True)
    allP = load_all()
    done = [build(P, allP) for P in allP]
    json.dump(done, open(os.path.join(ROOT, "m", "list.json"), "w", encoding="utf-8"), ensure_ascii=False)
    # 여행 탭 릴스 카드(2026-10-30 시온님 "내가 만든 릴스를 마이리얼트립 지금특가처럼"): v/<slug>.mp4 가 있는 공개 글만 → m/reels.json
    reels = []
    for x in done:
        if not os.path.exists(os.path.join(ROOT, "v", x["slug"] + ".mp4")): continue
        r = {"slug": x["slug"], "no": x["no"], "name": "", "q": x.get("q", ""), "area": x["area"], "h": x["tl"], "campEnd": x.get("campEnd", ""),
             "v": "/v/" + x["slug"] + ".mp4", "img": "/v/" + x["slug"] + ".jpg"}
        pp = reel_props(x["slug"])
        if pp: r["props"] = [{"id": q["id"], "name": q["name"], "img": q["img"]} for q in pp]
        m, c = MRT.get(x["slug"]) or {}, CPP.get(x["slug"]) or {}
        opts = []
        PP = next((Q for Q in allP if Q["slug"] == x["slug"]), {})
        if m.get("price") and m.get("u"): opts.append((m["price"], m.get("rate", 0) if m.get("orig", 0) > m["price"] else 0, "마이리얼트립", m.get("checkIn", ""), m["u"]))
        if c.get("price") and PP and link_of(PP): opts.append((c["price"], round((c["orig"] - c["price"]) * 100 / c["orig"]) if c.get("orig", 0) > c["price"] else 0, "쿠팡트래블", c.get("checkIn", ""), link_of(PP)))
        offs = []   # 피드 가격 카드 → 누르면 사이트별 목록(2026-10-30 시온님 "여기어때/쿠팡/마이리얼트립 나오게")
        for o in sorted(opts, key=lambda o: (-(o[1] >= 3), o[0])):
            cd = ""
            if o[3]:
                dd = datetime.date.fromisoformat(o[3]); cd = f"{dd.month}/{dd.day}({WD[dd.weekday()]}) 1박 조회 기준"
            offs.append({"src": o[2], "price": o[0], "rate": o[1] if o[1] >= 3 else 0, "cond": cd, "u": o[4]})
            if o[2] == "마이리얼트립" and BP.get(x["slug"]): offs[-1]["bp"] = 1
        if not any(o["src"] == "마이리얼트립" for o in offs) and m.get("u"):
            offs.append({"src": "마이리얼트립", "price": 0, "rate": 0, "cond": "마이리얼트립에서 이 숙소 보기", "u": m["u"]})
        if not any(o["src"] == "쿠팡트래블" for o in offs) and PP and link_of(PP):
            offs.append({"src": "쿠팡트래블", "price": 0, "rate": 0, "cond": "쿠팡트래블에서 이 숙소 보기", "u": link_of(PP)})
        yg = ((d.get("links") or {}).get("stay-" + x["slug"]) or {}).get("yeogi") or list_lk(PP or x).get("yeogi")
        if yg: offs.append(ota_offer(x["slug"], "yeogi", "여기어때", yg))
        yn = ((d.get("links") or {}).get("stay-" + x["slug"]) or {}).get("yanolja") or list_lk(PP or x).get("yanolja")
        if yn: offs.append(ota_offer(x["slug"], "yanolja", "야놀자", yn))
        if offs: r["offers"] = offs
        if opts:
            pr, rt, src, ci, pu = sorted(opts, key=lambda o: (-(o[1] >= 3), o[0]))[0]
            if ci:
                dd = datetime.date.fromisoformat(ci); src += f" · {dd.month}/{dd.day}({WD[dd.weekday()]}) 1박"
            r.update({"price": pr, "rate": rt if rt >= 3 else 0, "src": src, "pu": pu})
        reels.append(r)
    reels.sort(key=lambda r: -int(r.get("no") or 0))
    json.dump(reels, open(os.path.join(ROOT, "m", "reels.json"), "w", encoding="utf-8"), ensure_ascii=False)
    # 2026-11-19 시온님 "이 화면에서 바로 쿠팡 파트너스 링크로 연결": 목록 카드는 수익 링크(link_of)로 바로 감, 링크 없는 숙소만 글로
    def _lk(x):
        P = next((Q for Q in allP if Q["slug"] == x["slug"]), {})
        u = link_of(P) if P else ""
        return (e(u), ' target="_blank" rel="noopener noreferrer sponsored"', '<small class="lgo">객실·가격 보기 ↗</small>') if u else ("/m/" + e(x["slug"]) + ".html", "", "")
    lis = "".join(f'<a class="lc" href="{_lk(x)[0]}"{_lk(x)[1]} data-no="{e(x["no"])}" data-q="{e((x.get("q","")+" "+x["area"]+" "+x["t"]).lower())}"><i class="no">{e(x["no"])}</i><span class="lim"><img src="{e(x["img"])}" alt="" loading="lazy" referrerpolicy="no-referrer">{rbadge(x.get("campEnd",""), "rb sm")}</span><span><em>{e(THEME.get(x["theme"], "감성숙소 추천"))} · {e(x["area"])}</em><b>{e(x["t"])}</b><em class="mvc" data-mv="m:{e(x["slug"])}" hidden></em>{_lk(x)[2]}</span></a>' for x in done)
    idx = head("국내 감성숙소 추천 · 매일 한 곳씩 | 다꾸체험단", "요즘 인기 있는 숙소, 신기한 숙소, 감성 숙소를 매일 한 곳씩 사진과 함께 소개해요.", SITE + "/m/", done[0]["img"] if done else SITE + "/images/og.png") + \
        f'</head><body><div class="w">{TOP.replace("감성숙소 추천 더 보기 ›", "다꾸 매거진 ›").replace("/m/", "/#/mag?t=s", 1)}<h1 class="ix">국내 감성숙소 추천</h1><p class="lead" style="margin-top:6px">요즘 인기 숙소, 신기한 숙소, 감성 숙소를 매일 한 곳씩 소개해요. 번호나 숙소 이름·지역으로 찾아보세요.</p>{SEARCH}<div class="lst" id="lst">{lis or "<p>곧 첫 글이 올라와요</p>"}</div><p class="nores" id="nores" hidden>찾는 숙소가 없어요. 번호를 다시 확인해 주세요.</p><footer><a href="/">다꾸체험단 홈</a></footer></div>{SEARCH_JS}{DDJS}<script src="/mv.js" defer></script></body></html>'
    open(os.path.join(ROOT, "m", "index.html"), "w", encoding="utf-8").write(idx)
    # 사이트맵에 m/ 주소 더하기 (gen_share.py 가 먼저 sitemap.xml 을 새로 쓴 뒤 불림)
    sm = os.path.join(ROOT, "sitemap.xml")
    if os.path.exists(sm):
        s = open(sm, encoding="utf-8").read()
        def _v(x):
            if not os.path.exists(os.path.join(ROOT, "v", x["slug"] + ".mp4")): return ""
            t = x["t"].replace("&", "&amp;").replace("<", "")
            return (f"<video:video><video:thumbnail_loc>{SITE}/v/{x['slug']}.jpg</video:thumbnail_loc><video:title>{t}</video:title>"
                    f"<video:description>{x['area']} {t}</video:description><video:content_loc>{SITE}/v/{x['slug']}.mp4</video:content_loc>"
                    f"<video:publication_date>{x['date']}T17:00:00+09:00</video:publication_date></video:video>")
        add = "".join(f"<url><loc>{SITE}/m/{x['slug']}.html</loc><lastmod>{x['date']}</lastmod>{_v(x)}</url>" for x in done if f"/m/{x['slug']}.html" not in s)
        if "xmlns:video" not in s: s = s.replace('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"', 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"', 1)
        if done and f"{SITE}/m/<" not in s: add = f"<url><loc>{SITE}/m/</loc></url>" + add
        open(sm, "w", encoding="utf-8").write(s.replace("</urlset>", add + "</urlset>"))
    # 홈 인트로 사진 + 오늘의 감성숙소(슬라이드·띠 배너·팝업용)를 index.html 에 직접 넣는다(2026-10-25 시온님: 인트로 글씨는 그대로, 사진만 감성숙소로)
    ix = os.path.join(ROOT, "index.html")
    if done and os.path.exists(ix):
        T = done[0]
        h = open(ix, encoding="utf-8").read()
        h2 = re.sub(r'<img class="ftbg[^>]*>', '<img class="ftbg ph" src="' + e(T["img"]) + '" referrerpolicy="no-referrer" onerror="this.className=\'ftbg\';this.src=\'images/free-trip.svg\'" alt="">', h, count=1)
        tj = json.dumps({k: T[k] for k in ("no", "slug", "name", "area", "t", "tl", "img", "date") if k in T}, ensure_ascii=False).replace("</", "<\\/")
        tag = '<script id="staytoday">window.STAY_TODAY=' + tj + ';</script>'
        h2 = re.sub(r'<script id="staytoday">.*?</script>', tag, h2, count=1) if 'id="staytoday"' in h2 else h2.replace('<div id="app"></div>', tag + '\n<div id="app"></div>', 1)
        if h2 != h: open(ix, "w", encoding="utf-8").write(h2)
    print("숙소 추천 글:", ", ".join(x["slug"] for x in done) or "없음")
