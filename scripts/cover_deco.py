# 릴스·영상 피드 표지(커버) = 사진 배경 + 꾸민 글씨 (2026-12-29 시온님이 노트 템플릿 영상 앱 표지 7장 보여주며
# "피드나 릴스 썸네일을 이런 디자인으로" → "노트종이 배경이 아니라, 사진을 배경으로 위에 텍스트를 저렇게 꾸며주는 거야").
# 사진(또는 영상 프레임) 꽉 채움 + 작은 꼬리표 상자 + 큰 글씨 2~3줄(굵은 테두리·채움색·빛 번짐) + 손그림 스티커(꽃·반짝이·별) + @dagguu.trip.
# 글꼴: assets/fonts (주아·도현·귀여운·싱글데이, SIL OFL). 그림은 직접 그린 도형만(남의 앱 그림·스티커를 가져오지 않음).
# 사용: python3 scripts/cover_deco.py <사진|영상> <저장.jpg> --label "해돋이 보러 가기 딱 좋은" --l1 "전국 감성숙소" --l2 "추천"
#        [--l3 ...] [--style 0..3(기본: 날짜로 돌림)] [--size reel|feed] [--sec 영상이면 초] [--handle @dagguu.trip] [--emoji 🌅]
import argparse, base64, datetime, html, os, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--label", default=""); ap.add_argument("--l1", default=""); ap.add_argument("--l2", default=""); ap.add_argument("--l3", default="")
ap.add_argument("--style", type=int, default=-1); ap.add_argument("--size", default="reel"); ap.add_argument("--sec", default="1.0")
ap.add_argument("--handle", default="@dagguu.trip"); ap.add_argument("--emoji", default="")
ap.add_argument("--font", default="")  # 2026-12-29 시온님 글꼴 고르기: 교보손글씨·꼬꼬마·몽글몽글·코트라·단정해·경기천년·써라운드·개구·도현·주아
ap.add_argument("--overlay", action="store_true")  # 사진 없이 투명 PNG(영상 피드 첫 장 위에 얹기)
ap.add_argument("--w", type=int, default=0); ap.add_argument("--h", type=int, default=0)
a = ap.parse_args()
W, H = (1080, 1920) if a.size == "reel" else (1080, 1350)
if a.w and a.h: W, H = a.w, a.h
src = a.src
if src.lower().endswith((".mp4", ".mov")):
    fr = tempfile.mktemp(suffix=".jpg")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(a.sec), "-i", src, "-frames:v", "1", "-q:v", "2", fr], check=True); src = fr
if src.startswith("http"):
    import urllib.request
    fr = tempfile.mktemp(suffix=".jpg"); urllib.request.urlretrieve(src, fr); src = fr
img = "" if a.overlay else "data:image/jpeg;base64," + base64.b64encode(open(src, "rb").read()).decode()
st = a.style if a.style >= 0 else [0, 2, 3][datetime.date.today().toordinal() % 3]  # 2026-12-29 시온님: 하늘색(1)은 빼고 3가지만 돌림
E = html.escape
FONT = "file://" + os.path.join(ROOT, "assets", "fonts")
# 스타일 4가지 (2026-12-29 시온님 "폰트도 다르고 테두리 굵기도 다르고" → 보여준 표지에 맞춤):
#  줄마다 dict: f 글꼴, w 굵기, c 채움, o 테두리색, sw 보이는 테두리 굵기(px, 글씨 150px 기준), g 빛 번짐(색 또는 ""), k 크기 배율
#  꼬리표: (바탕, 글씨색, 글꼴, 굵기)
GA = "Gaegu"; GO = "Gothic A1"; PEN = "Nanum Pen Script"
S = [
    # 0 "해돋이 보러 가기 딱 좋은 / 전국 감성숙소 / 추천": 손글씨 연노랑 + 얇은 진회색 테두리, 마지막 줄 굵은 고딕 흰 글씨 + 얇은 검은 테두리, 흰 둥근 꼬리표
    ([dict(f=GA, w=700, c="#ffe98a", o="#2a2a2a", sw=4.5, th=3.5, g="", k=1.0), dict(f=GO, w=900, c="#ffffff", o="#1e1e1e", sw=4, th=0.5, g="", k=1.0), dict(f=GA, w=700, c="#ffe98a", o="#2a2a2a", sw=4.5, th=3.5, g="", k=1.0)],
     ("#ffffff", "#1e1e1e", GA, 700, "16px")),
    # 1 "줄, 인파, 돈 걱정 없는 / 3세 아이와 / 가기 좋은 곳": 굵은 둥근 글씨 노랑 + 진한 테두리, 둘째 줄 하늘색 + 흰 빛
    ([dict(f="Jua", w=400, c="#fff0a0", o="#3a3226", sw=5, g="rgba(255,255,255,.9)", k=1.0), dict(f="Jua", w=400, c="#b9dcff", o="#ffffff", sw=4, g="#7fb6ff", k=1.0), dict(f="Jua", w=400, c="#fff0a0", o="#3a3226", sw=5, g="", k=1.0)],
     ("rgba(255,255,255,.85)", "#333", GA, 700, "40px")),
    # 2026-12-30 시온님 "분홍색 글씨가 잘 눈에 안 띄어": 분홍 줄은 진한 분홍(#ff3d8b) + 굵은 흰 테두리 + 어두운 그림자(밝은 하늘·바다에서도 보이게)
    # 2 "부업하는 3년차 직장인 / 인스타그램 / 3개월 운영한": 검은 꼬리표, 흰 굵은 고딕 + 얇은 검은 테두리, 분홍 줄 + 흰 빛
    ([dict(f=GO, w=900, c="#ffffff", o="#222222", sw=3, g="rgba(0,0,0,.25)", k=1.0), dict(f=GO, w=900, c="#ff3d8b", o="#ffffff", sw=6, g="rgba(70,0,35,.55)", k=1.0), dict(f=GO, w=900, c="#ff3d8b", o="#ffffff", sw=6, g="rgba(70,0,35,.55)", k=1.0)],
     ("#111111", "#ffffff", GO, 800, "4px")),
    # 3 "자취 1년차 (취향)대로 요리하기": 펜 손글씨 연노랑 + 얇은 테두리, 둘째 줄 분홍 + 흰 빛 크게
    ([dict(f=PEN, w=400, c="#fff3a6", o="#2f2f2f", sw=3.5, th=2.5, g="", k=1.15), dict(f=GA, w=700, c="#ff3d8b", o="#ffffff", sw=6, th=3, g="rgba(70,0,35,.55)", k=1.0), dict(f=PEN, w=400, c="#fff3a6", o="#2f2f2f", sw=3.5, th=2.5, g="", k=1.15)],
     ("#fff6a8", "#333", GA, 700, "4px")),
][st]
lines = [x for x in (a.l1, a.l2, a.l3) if x]
# 2026-12-29 시온님 글꼴 결정: 소제목(꼬리표) 교보손글씨2019 · 제목1(첫 줄) 카페24 써라운드 · 제목2(둘째 줄) 코트라 볼드체 (셋째 줄은 제목1과 같게). 색·테두리는 스타일대로.
for i, d in enumerate(S[0]):
    d["f"] = "Kotra Bold" if i == 1 else "Ssurround"; d["w"] = 400; d["th"] = min(d.get("th", 0), 1.5)
S = (S[0], (S[1][0], S[1][1], "Kyobo Hand", 400, S[1][4]))
FMAP = {"교보손글씨": "Kyobo Hand", "꼬꼬마": "Kkokkoma", "몽글몽글": "Monggeul", "코트라": "Kotra Bold", "단정해": "Danjunghae", "경기천년": "Gyeonggi Title", "써라운드": "Ssurround", "개구": GA, "도현": "Do Hyeon", "주아": "Jua"}
if a.font:
    ff = next((v for k, v in FMAP.items() if k in a.font), a.font)
    for d in S[0]:
        if d["f"] in (GA, PEN, "Jua"): d["f"] = ff; d["w"] = 400; d["th"] = min(d.get("th", 0), 2)
def fs(t, d):  # 줄 길이에 맞춰 글씨 크기
    n = len(t.replace(" ", "")) + 0.4 * t.count(" ")
    return int(max(84, min(178, 940 / max(1, n))) * d["k"])
def css(t, d, front=False):
    z = fs(t, d); th = d.get("th", 0) / 150
    sw = (d["sw"] / 150 + th) * 2  # 뒤 층: 바깥 테두리 + 굵게 (em, 글씨 크기 따라감)
    if front: sw = th * 2           # 앞 층: 채움색으로 굵게
    sh = f"0 0 .08em {d['g']},0 0 .16em {d['g']}" if (d["g"] and not front) else "none"
    ls = "-.045em" if d["f"] == GA else "-.02em" if d["f"] == PEN else "-.02em"
    base = f"letter-spacing:{ls};font-family:'{d['f']}';font-weight:{d['w']};color:{d['c']};-webkit-text-stroke:{sw:.4f}em {d['c'] if front else d['o']};text-shadow:{sh}"
    return base if front else f"font-size:{z}px;" + base
def line(t, d):
    if not d.get("th"): return f'<div class="ln" style="{css(t, d)}"><span>{E(t)}</span></div>'
    return f'<div class="ln lyr" style="{css(t, d)}"><span>{E(t)}</span><i style="{css(t, d, True)}">{E(t)}</i></div>'
ttl = "".join(line(t, d) for t, d in zip(lines, S[0]))
L0 = S[1]
lb = f'<div class="lb" style="background:{L0[0]};color:{L0[1]};font-family:\'{L0[2]}\';font-weight:{L0[3]};border-radius:{L0[4]};letter-spacing:{'-.06em' if L0[2]==GA else '-.02em'}">{E(a.label)}</div>' if a.label else ""
# 손그림 스티커(흰 선)
flower = '<svg viewBox="0 0 100 100"><path d="M50 28c6-16 30-14 28 4 18-2 22 22 6 28 10 14-6 32-22 20-6 16-30 14-28-4-18 2-22-22-6-28-10-14 6-32 22-20z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></svg>'
spark = '<svg viewBox="0 0 100 100"><path d="M50 4C54 38 62 46 96 50 62 54 54 62 50 96 46 62 38 54 4 50 38 46 46 38 50 4z" fill="#fff"/></svg>'
star = '<svg viewBox="0 0 100 100"><path d="M50 6l12 30 32 3-24 21 8 32-28-17-28 17 8-32L6 39l32-3z" fill="#fff59a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>'
STK = [(flower, 150, 120, 660, -12), (flower, 120, 760, 1240, 14), (spark, 60, 860, 640, 0), (spark, 38, 920, 720, 0), (star, 70, 140, 1170, -10)] if a.size == "reel" else \
      [(flower, 120, 90, 330, -12), (flower, 100, 840, 900, 14), (spark, 52, 880, 330, 0), (spark, 32, 940, 400, 0), (star, 60, 120, 880, -10)]
stk = "".join(f'<div class="st" style="width:{w}px;left:{x}px;top:{y}px;transform:rotate({r}deg)">{s}</div>' for s, w, x, y, r in STK)
emo = f'<div class="emo">{E(a.emoji)}</div>' if a.emoji else ""
cy = 960 if a.size == "reel" else 675
doc = f"""<!DOCTYPE html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="{FONT}/jua/font.css"><link rel="stylesheet" href="{FONT}/do-hyeon/font.css">
<link rel="stylesheet" href="{FONT}/single-day/font.css"><link rel="stylesheet" href="{FONT}/cute-font/font.css">
<link rel="stylesheet" href="{FONT}/extra/font.css"><link rel="stylesheet" href="{FONT}/gaegu/font.css"><link rel="stylesheet" href="{FONT}/gothic-a1/font.css"><link rel="stylesheet" href="{FONT}/nanum-pen-script/font.css">
<style>
*{{margin:0;padding:0;box-sizing:border-box}}
body{{width:{W}px;height:{H}px;overflow:hidden;position:relative;background:{'transparent' if a.overlay else '#000'}}}
.bg{{position:absolute;inset:0;background:url({img}) center/cover}}
.sh{{position:absolute;inset:0;background:radial-gradient(ellipse 75% 38% at 50% {cy/H*100:.0f}%,rgba(0,0,0,.38),rgba(0,0,0,0) 72%),linear-gradient(rgba(0,0,0,.18),rgba(0,0,0,0) 30%)}}
.hd{{position:absolute;top:{170 if a.size=='reel' else 60}px;width:100%;text-align:center;font:400 40px 'Single Day';color:#fff;opacity:.92;text-shadow:0 2px 6px rgba(0,0,0,.35)}}
.box{{position:absolute;left:0;right:0;top:{cy}px;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 50px}}
.emo{{font-size:96px;line-height:1;margin-bottom:14px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))}}
.lb{{font-size:58px;-webkit-text-stroke:.035em currentColor;line-height:1.15;padding:8px 30px 6px;margin-bottom:22px;box-shadow:0 3px 10px rgba(0,0,0,.15)}}
.ln{{line-height:1.12;text-align:center;paint-order:stroke fill;white-space:nowrap;position:relative}} .lyr i{{position:absolute;left:0;right:0;top:0;font-style:normal;paint-order:stroke fill}}
.st{{position:absolute;filter:drop-shadow(0 2px 4px rgba(0,0,0,.25))}} .st svg{{width:100%;height:auto;display:block}}
</style></head><body>{"" if a.overlay else '<div class="bg"></div>'}<div class="sh"></div>{stk}
<div class="hd">{E(a.handle)}</div><div class="box">{emo}{lb}{ttl}</div></body></html>"""
hp = tempfile.mktemp(suffix=".html"); open(hp, "w", encoding="utf-8").write(doc)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    try: b = p.chromium.launch(args=["--allow-file-access-from-files"])
    except Exception: b = p.chromium.launch(channel="chrome", args=["--allow-file-access-from-files"])
    pg = b.new_page(viewport={"width": W, "height": H})
    pg.goto("file://" + hp); pg.wait_for_timeout(300); pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(500)
    pg.evaluate("""()=>{const T=%d;const L=[...document.querySelectorAll('.ln')];L.forEach(l=>{const sp=l.querySelector('span');let f=parseFloat(l.style.fontSize),f0=f;
      const w=()=>sp.getBoundingClientRect().width;
      while(w()<T*0.86&&f<f0*1.45){f+=4;l.style.fontSize=f+'px'}
      while(w()>T&&f>60){f-=4;l.style.fontSize=f+'px'}});
      if(L.length>1){const m=parseFloat(L[0].style.fontSize)*1.0;L.slice(1).forEach(l=>{if(parseFloat(l.style.fontSize)>m)l.style.fontSize=m+'px'})}}""" % (W - 140))
    pg.wait_for_timeout(200)
    if a.overlay or a.out.endswith(".png"): pg.screenshot(path=a.out, omit_background=True)
    else: pg.screenshot(path=a.out, type="jpeg", quality=92)
    b.close()
print(a.out)
