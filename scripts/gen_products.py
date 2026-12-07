#!/usr/bin/env python3
"""제품 정보 페이지 i/<slug>.html (2026-12-07 시온님 "라비킷 마이리무버100 검색했을 때 다꾸가 안 나와")

체험단 페이지(s/)는 마감 뒤 지워져서 검색 점수가 쌓이지 않는다 → 제품마다 안 지워지는 페이지를 둔다.
입력: scripts/products/<slug>.json (제품 이름·모델명·검색어·출처 있는 사실(facts)·FAQ·지난 체험단 기록)
      data.json items 중 pids(쿠팡 상품번호)·match(이름 조각)에 맞는 모집 중 체험단 → "지금 모집 중인 체험단"
출력: i/<slug>.html, i/index.html, i/list.json, sitemap.xml 에 i/ 주소 추가. gen_share.py 끝에서 매일 다시 만든다.
"""
import json, os, glob, re, datetime, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://www.dagguu.com"
KST = datetime.timezone(datetime.timedelta(hours=9))
TODAY = datetime.datetime.now(KST).strftime("%Y-%m-%d")
WD = "월화수목금토일"
e = lambda s: html.escape(str(s or ""), quote=True)
src = open(os.path.join(ROOT, "scripts", "gen_share.py"), encoding="utf-8").read()
GA = re.search(r"^GA = '(.*)'", src, re.M).group(1)
d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8"))
items = d.get("items", [])
CATN = {"stay": "숙박", "baby": "육아", "beauty": "뷰티", "life": "생활", "elec": "가전/가구", "health": "건강식품", "pet": "반려동물", "etc": "티켓", "fashion": "패션"}
CHN = {"blog": "블로그", "clip": "클립", "insta": "인스타그램", "reels": "릴스", "youtube": "유튜브", "tiktok": "틱톡", "cafe": "맘카페"}

def pid_of(it):
    m = re.search(r"/products/(\d+)", it.get("cpUrl") or "")
    return str(it.get("coupangPid") or (m.group(1) if m else ""))

def live(it): return not it.get("closed") and (not it.get("end") or it["end"] >= TODAY)

def md(s):
    try:
        x = datetime.date.fromisoformat(s); return f"{x.month}/{x.day}({WD[x.weekday()]})"
    except Exception: return s or ""

def won(n): return f"{int(n):,}원"

CSS = """*{box-sizing:border-box}body{margin:0;background:#fff;color:#111;font-family:Pretendard Variable,Pretendard,-apple-system,sans-serif;line-height:1.6;word-break:keep-all}
.w{max-width:680px;margin:0 auto;padding:0 16px 120px}.disc{font-size:11.5px;color:#999;margin:8px 0}header{display:flex;justify-content:space-between;align-items:center;padding:8px 0 14px}
.logo{font-weight:800;color:#6a3fc8;text-decoration:none;font-size:18px}.logo i{font-style:normal;color:#111}.app{font-size:13px;color:#6a3fc8;text-decoration:none}
.bc{font-size:12px;color:#999;margin:0 0 8px}.bc a{color:inherit;text-decoration:none}
.hero{display:flex;gap:14px;align-items:center}.hero img{width:120px;height:120px;border-radius:16px;object-fit:cover;background:#f4f4f6;flex:none}
.hero small{color:#6a3fc8;font-size:12.5px;font-weight:600}.hero h1{font-size:21px;line-height:1.35;margin:4px 0 6px;letter-spacing:-.02em}.mdl{font-size:12.5px;color:#666}
.lead{font-size:15px;color:#333;margin:16px 0}h2{font-size:18px;margin:30px 0 10px;letter-spacing:-.02em}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{border-bottom:1px solid #f0f0f0;padding:10px 6px;text-align:left;vertical-align:top}th{width:96px;color:#888;font-weight:500}
.src{font-size:12px;color:#999;margin:6px 0 0}ul{padding-left:18px}li{margin:4px 0}
.camp{display:flex;gap:12px;align-items:center;padding:12px;border:1.5px solid #6a3fc8;border-radius:14px;text-decoration:none;color:inherit;margin:0 0 8px;background:#faf7ff}
.camp img{width:64px;height:64px;border-radius:10px;object-fit:cover;flex:none}.camp b{display:block;font-size:14.5px}.camp small{display:block;font-size:12.5px;color:#666}.camp em{font-style:normal;color:#e0245e;font-weight:700;font-size:12.5px}
.none{background:#f6f6f8;border-radius:14px;padding:14px;font-size:14px;color:#555}.kk{display:inline-block;margin-top:10px;background:#fee500;color:#111;font-weight:700;padding:10px 14px;border-radius:10px;text-decoration:none;font-size:14px}
.price{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;border:1px solid #eee;border-radius:14px}.price b{font-size:18px}.price small{display:block;font-size:12px;color:#888}
.price a{background:#6a3fc8;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:10px 14px;border-radius:10px;white-space:nowrap}
.rk{display:inline-block;font-size:11px;color:#1a73e8;border:1px solid #cfe0fb;border-radius:6px;padding:0 5px;margin-left:4px;vertical-align:2px}
details{border-bottom:1px solid #f0f0f0;padding:10px 0}summary{font-weight:600;cursor:pointer;font-size:14.5px}details p{margin:8px 0 0;font-size:14px;color:#444}
.list{list-style:none;padding:0;margin:0}.list li{border-bottom:1px solid #f0f0f0;margin:0}.list a{display:flex;gap:12px;padding:10px 0;text-decoration:none;color:inherit;align-items:center}
.list img{width:56px;height:56px;border-radius:10px;object-fit:cover;flex:none;background:#f4f4f6}.list b{font-size:14px;display:block}.list small{font-size:12px;color:#888}
.kw{display:flex;flex-wrap:wrap;gap:6px}.kw span{font-size:12.5px;border:1px solid #e5e5e8;border-radius:999px;padding:3px 10px;color:#555}
footer{font-size:12px;color:#999;border-top:1px solid #eee;padding:14px 0;margin-top:30px;line-height:1.7}"""

FOOT = ('<footer>다꾸체험단은 여러 체험단 사이트의 모집 정보를 모아 보여 주는 서비스로, 각 체험단 사이트와 무관해요. 신청·선정·진행은 해당 사이트에서 이뤄져요.<br>'
        '이 사이트는 쿠팡 파트너스 활동의 일환으로 일정액의 수수료를 제공받을 수 있습니다.<br><a href="/c/" style="color:inherit">체험단 모아보기</a> · <a href="/i/" style="color:inherit">제품 정보</a></footer>')

def page(title, desc, canon, body, img="", kws=(), ld=()):
    lds = "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in ld)
    return f'''<!doctype html><html lang="ko"><head><meta charset="utf-8">{GA}
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta name="robots" content="index,follow">
<link rel="canonical" href="{e(canon)}">{f'<meta name="keywords" content="{e(", ".join(kws))}">' if kws else ""}
<meta property="og:type" content="website"><meta property="og:site_name" content="다꾸체험단"><meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{e(canon)}"><meta property="og:image" content="{e(img or SITE + "/images/og.png")}">
<link rel="icon" href="/icons/icon-192.png"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>{CSS}</style>{lds}</head><body><div class="w">
<p class="disc">이 사이트는 쿠팡 파트너스 등 제휴 활동의 일환으로 일정액의 수수료를 제공받을 수 있습니다.</p>
<header><a class="logo" href="/">다꾸<i>체험단</i></a><a class="app" href="/">앱으로 보기</a></header>
{body}{FOOT}</div></body></html>'''

def camps_of(P):
    pids = set(map(str, P.get("pids", []))); keys = [k.replace(" ", "") for k in P.get("match", [])]
    out = []
    for it in items:
        if not live(it): continue
        nm = (it.get("name") or "").replace(" ", "")
        if pid_of(it) in pids or any(k and k in nm for k in keys): out.append(it)
    return sorted(out, key=lambda it: it.get("end") or "9999")

def build(P):
    slug = P["slug"]; canon = f"{SITE}/i/{slug}.html"; camps = camps_of(P)
    title = f'{P["name"]} · 제품 정보·가격·체험단 | 다꾸체험단'
    desc = (P["lead"][:110] + (" 지금 모집 중인 체험단 " + str(len(camps)) + "곳." if camps else ""))
    # 쿠팡 링크: 모집 중(또는 기록) 체험단의 수익 링크
    by_pid = [it for it in items if pid_of(it) in set(map(str, P.get("pids", []))) and (it.get("infUrl") or it.get("viewUrl"))]
    cpu = (by_pid[0].get("infUrl") or by_pid[0].get("viewUrl")) if by_pid else P.get("cpLink", "")
    if not cpu:
        mm = [it for it in camps if it.get("infUrl") or it.get("viewUrl")]
        if mm: cpu = mm[0].get("infUrl") or mm[0].get("viewUrl")
    if cpu and not P.get("cpLink") and not by_pid: P = dict(P, cpLink=cpu)
    b = f'<p class="bc"><a href="/">홈</a> › <a href="/i/">제품 정보</a> › {e(CATN.get(P.get("cat"), ""))}</p>'
    b += (f'<div class="hero"><img src="{e(P["img"])}" alt="{e(P["name"])}" referrerpolicy="no-referrer"><div><small>{e(P.get("brand"))} · {e(P.get("kind"))}</small>'
          f'<h1>{e(P["name"])}</h1><div class="mdl">모델명 {e(P.get("model"))}{(" (" + e(P.get("model","").replace(" ","")) + ")") if " " in P.get("model","") else ""}</div></div></div>')
    b += f'<p class="lead">{e(P["lead"])}</p>'
    # 체험단
    b += '<h2>지금 모집 중인 체험단</h2>'
    if camps:
        for it in camps:
            ch = " · ".join(CHN.get(c, c) for c in (it.get("ch") or []))
            ap = f' · 지원 {it["ap"][0]}명 / 모집 {it["ap"][1]}명' if isinstance(it.get("ap"), list) and len(it["ap"]) == 2 else ""
            b += (f'<a class="camp" href="/s/{e(it["id"])}.html"><img src="{e(it.get("image"))}" alt="" referrerpolicy="no-referrer"><span><b>{e(it["name"])}</b>'
                  f'<small>{e(it.get("source"))}에서 모집 · {e(ch)}{e(ap)}</small><em>{"마감일 " + md(it["end"]) + "까지" if it.get("end") else "상시 모집"}</em></span></a>')
    else:
        b += ('<div class="none">지금은 모집 중인 체험단이 없어요. 같은 제품 체험단이 다시 열리면 이 페이지와 다꾸체험단 목록에 올라와요.'
              f'<br><a class="kk" href="{e(d.get("kakao") or "https://pf.kakao.com/_xkqEFX")}" target="_blank" rel="noopener" onclick="try{{gtag(\'event\',\'kakao_add\',{{place:\'product\'}})}}catch(e){{}}">🔔 다시 열리면 알림받기 (카카오톡 채널)</a></div>')
    # 제품 정보
    b += '<h2>제품 정보</h2><table>' + "".join(f'<tr><th>{e(k)}</th><td>{e(v)}</td></tr>' for k, v in P.get("facts", [])) + '</table>'
    if P.get("factSrc"): b += f'<p class="src">{e(P["factSrc"])}</p>'
    if P.get("price") and cpu:
        b += (f'<h2>가격</h2><div class="price"><span><b>{won(P["price"])}</b>{"<span class=rk>로켓배송</span>" if P.get("rocket") else ""}'
              f'<small>쿠팡 판매가 · {md(P.get("priceAt"))} 조회 기준, 바뀔 수 있어요</small></span>'
              f'<a href="{e(cpu)}" target="_blank" rel="noopener noreferrer sponsored" onclick="try{{gtag(\'event\',\'coupang_click\',{{place:\'product\'}})}}catch(e){{}}">제품 상세 보기 ↗</a></div>')
    elif cpu:
        b += (f'<h2>가격</h2><div class="price"><span><b style="font-size:15px">쿠팡 검색 결과</b><small>같은 이름으로 검색한 결과예요. 구성·가격은 판매처마다 달라요</small></span>'
              f'<a href="{e(cpu)}" target="_blank" rel="noopener noreferrer sponsored" onclick="try{{gtag(\'event\',\'coupang_click\',{{place:\'product\'}})}}catch(e){{}}">검색 결과 보기 ↗</a></div>')
    if P.get("who"): b += '<h2>이런 분이 찾아요</h2><ul>' + "".join(f"<li>{e(x)}</li>" for x in P["who"]) + "</ul>"
    if P.get("tips"): b += '<h2>쓸 때 알아 두면 좋아요</h2><ul>' + "".join(f"<li>{e(x)}</li>" for x in P["tips"]) + "</ul>"
    if P.get("history"):
        b += '<h2>지난 체험단 기록</h2><table>' + "".join(f'<tr><th>{md(s)}~{md(t)}</th><td>{e(" · ".join(x for x in (site, ch, note) if x))}</td></tr>' for s, t, site, ch, note in P["history"]) + '</table>'
    if P.get("faq"): b += '<h2>자주 묻는 질문</h2>' + "".join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in P["faq"])
    sim = [it for it in items if live(it) and it.get("cat") == P.get("cat") and it not in camps][:6]
    if sim:
        b += f'<h2>모집 중인 {e(CATN.get(P.get("cat"), ""))} 체험단</h2><ul class="list">' + "".join(
            f'<li><a href="/s/{e(it["id"])}.html"><img src="{e(it.get("image"))}" alt="" loading="lazy" referrerpolicy="no-referrer"><span><b>{e(it["name"])}</b><small>{e(it.get("source"))}{" · " + md(it["end"]) + " 마감" if it.get("end") else ""}</small></span></a></li>' for it in sim) + '</ul>'
    b += '<h2>이 페이지의 검색어</h2><div class="kw">' + "".join(f"<span>{e(k)}</span>" for k in P.get("keywords", [])) + "</div>"
    ld = [{"@context": "https://schema.org", "@type": "Product", "name": P["name"], "brand": {"@type": "Brand", "name": P.get("brand")}, "model": P.get("model"), "image": [P["img"]], "description": P["lead"]},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in P.get("faq", [])]},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "홈", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": "제품 정보", "item": SITE + "/i/"}, {"@type": "ListItem", "position": 3, "name": P["name"], "item": canon}]}]
    open(os.path.join(ROOT, "i", slug + ".html"), "w", encoding="utf-8").write(page(title, desc, canon, b, P["img"], P.get("keywords", []), ld))
    return {"slug": slug, "name": P["name"], "img": P["img"], "cat": P.get("cat"), "camps": len(camps), "pids": P.get("pids", []), "match": P.get("match", [])}

def main():
    os.makedirs(os.path.join(ROOT, "i"), exist_ok=True)
    PS = [json.load(open(f, encoding="utf-8")) for f in sorted(glob.glob(os.path.join(ROOT, "scripts", "products", "*.json")))]
    done = [build(P) for P in PS]
    json.dump(done, open(os.path.join(ROOT, "i", "list.json"), "w", encoding="utf-8"), ensure_ascii=False)
    body = '<h1 style="font-size:22px">제품 정보</h1><p class="lead">체험단이 열렸던 제품의 정보·가격과 지금 모집 중인 체험단을 모았어요.</p><ul class="list">' + "".join(
        f'<li><a href="/i/{e(x["slug"])}.html"><img src="{e(x["img"])}" alt="" referrerpolicy="no-referrer"><span><b>{e(x["name"])}</b><small>{e(CATN.get(x["cat"], ""))}{" · 체험단 모집 중 " + str(x["camps"]) + "곳" if x["camps"] else ""}</small></span></a></li>' for x in done) + "</ul>"
    open(os.path.join(ROOT, "i", "index.html"), "w", encoding="utf-8").write(page("제품 정보 · 체험단 열렸던 제품 모음 | 다꾸체험단", "체험단이 열렸던 제품의 정보·가격과 지금 모집 중인 체험단을 모았어요.", SITE + "/i/", body))
    sm = os.path.join(ROOT, "sitemap.xml")
    if os.path.exists(sm):
        s = open(sm, encoding="utf-8").read()
        add = "".join(f"<url><loc>{SITE}/i/{x['slug']}.html</loc><lastmod>{TODAY}</lastmod><changefreq>weekly</changefreq></url>\n" for x in done if f"/i/{x['slug']}.html" not in s)
        if f"{SITE}/i/</loc>" not in s: add = f"<url><loc>{SITE}/i/</loc><lastmod>{TODAY}</lastmod><changefreq>weekly</changefreq></url>\n" + add
        if add: open(sm, "w", encoding="utf-8").write(s.replace("</urlset>", add + "</urlset>"))
    print(f"제품 정보 페이지 {len(done)}개")

if __name__ == "__main__":
    main()
