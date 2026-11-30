#!/usr/bin/env python3
"""특가 탭 '엄마들 장바구니' 테마 랭킹(2026-12-01 특가 탭으로 옮김, 처음엔 공구 탭) → rank.json (2026-10-23 시온님 "공구 페이지에 이거 넣어줘, 선물추천도")

진짜 데이터만 쓴다:
- 쿠팡 카테고리 베스트(data.json moreDeals, k=분류) 순서 = 쿠팡 공식 API 가 준 베스트 순서
- 골드박스(goldAll·babyDeals·lifeDeals), 계절 검색(seasonDeals)
- 선물 추천 = 다꾸 추천 모음(scripts/picks_*.json)에서 고른 상품
'N건 구매'·'N명 보는중'·순위 변동 같은 숫자는 데이터가 없어서 만들지 않는다(지어내면 표시광고법 위반).
제한 브랜드(cp_banned)는 뺀다.
"""
import json, os, re, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
try:
    from cp_banned import is_banned
except Exception:
    def is_banned(n): return False

D = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8"))

def won(p):
    if isinstance(p, (int, float)): return "{:,}원".format(int(p))
    return p or ""

def item(x):
    u = x.get("u") or x.get("url") or ""
    if not u or not x.get("name") or is_banned(x["name"]): return None
    return {"n": x["name"], "u": u, "img": x.get("img", ""), "p": won(x.get("price")), "r": bool(x.get("rocket"))}

def pick(src, rx=None, ex=None, n=10):
    out, seen = [], set()
    for x in src:
        nm = x.get("name", "")
        if rx and not re.search(rx, nm): continue
        if ex and re.search(ex, nm): continue
        k = re.sub(r"\s+", "", nm)[:14]
        if k in seen: continue
        it = item(x)
        if not it: continue
        seen.add(k); out.append(it)
        if len(out) >= n: break
    return out

MD = D.get("moreDeals") or []
def cat(k): return [x for x in MD if x.get("k") == k]
GOLD = (D.get("babyDeals") or []) + (D.get("goldAll") or [])
SEA = D.get("seasonDeals") or {}

def picks(slug, idx=None):
    p = os.path.join(ROOT, "scripts", "picks_%s.json" % slug)
    if not os.path.exists(p): return []
    j = json.load(open(p, encoding="utf-8"))
    secs = j.get("sections", [])
    if idx is not None: secs = [secs[i] for i in idx if i < len(secs)]
    return [it for s in secs for it in s.get("items", [])]

SNACK = r"요거트|요구르트|우유|두유|치즈|젤리|과자|쌀과자|떡뻥|퓨레|주스|고구마|바나나|이유식|유아식|빵|쿠키|크래커|김|어린이"
T = []
RC = D.get("rankCp") or {}
KC = D.get("kidsCp") or {}
def rc(*ks): return [x for k in ks for x in RC.get(k, [])]
# 2026-12-01 시온님(키즈노트 '옆집 장바구니 랭킹' 참고): 특가 탭에 넣음. 두 줄 제목(h · pre + hl 파란 글씨). '많이 산'은 실제 쿠팡 베스트 순서일 때만 쓰고, 검색 결과는 '쿠팡에서 찾은'으로.
def add(k, tab, h, pre, hl, src, items, more=""):
    if len(items) >= 4: T.append({"k": k, "tab": tab, "h": h, "pre": pre, "hl": hl, "src": src, "items": items, "more": more})

add("snack", "아이 먹거리", "자주 사는 건 쿠팡에서", "쿠팡 베스트 속", "아이 먹거리", "쿠팡 출산/유아동·식품 베스트 순서",
    pick(cat("출산/유아동") + cat("식품") + GOLD + rc("유아 김"), SNACK, r"강아지|고양이|반려|성인|다이어트|술|맥주|커피|칫솔|치약|세제|로션|샴푸|워시|물티슈|기저귀"))
add("block", "아이 블록 놀이", "블록으로 뭐 만들까요?", "쿠팡에서 찾은", "블록완구", "쿠팡 검색 결과 순서",
    pick(rc("레고 클래식", "자석블록") + cat("출산/유아동"), r"블록|레고|자석|맥포머스|스티클|조립", r"보호대|모서리"))
add("sleep", "아이 잠자리", "잘 자는 게 제일이죠!", "포근한", "아이 침구", "쿠팡 검색 결과 순서",
    pick(rc("아기 이불", "유아 매트리스") + [x for k in ("겨울이불", "극세사 이불", "전기요", "온수매트") for x in SEA.get(k, [])], r"이불|매트|토퍼|베개|담요|패드|요|침구", r"강아지|고양이|반려|자동차"))
add("processed", "우리집 가공식품", "오늘 뭐 해 먹지?", "쿠팡 식품 베스트", "가공식품", "쿠팡 식품 베스트 순서",
    pick(cat("식품") + GOLD + rc("비엔나 소시지"), r"교자|만두|라면|컵라면|햄|소시지|비엔나|어묵|곰탕|육개장|즉석밥|햇반|요거트|치즈|베이컨|떡볶이|카레|짜장|돈까스|너겟|탕수|김밥", r"강아지|고양이|반려|생수|샘물|국내산"))
add("kidswear", "아이 인기템", "아이 옷 고민될 때", "쿠팡에서 찾은", "아이 옷·잡화", "쿠팡 검색 결과 순서",
    pick([x for k in ("유아동복", "유아패딩", "아기내복", "유아모자", "유아양말", "유아신발") for x in KC.get(k, [])]))
add("fruit", "초겨울 제철 과일", "미리 챙기는", "", "초겨울 제철 과일", "쿠팡 검색·식품 베스트",
    pick(rc("감귤", "딸기") + cat("식품") + GOLD, r"귤|감귤|한라봉|천혜향|레드향|딸기|사과|배|곶감|홍시", r"주스|잼|젤리|맛|향"))
add("life", "엄마 또산템", "엄마들이 자주 사는", "", "살림 또산템", "쿠팡 골드박스·생활용품 베스트",
    pick((D.get("lifeDeals") or []) + cat("생활용품")))
add("wipe", "물티슈·기저귀", "떨어지기 전에", "쿠팡 베스트", "물티슈·기저귀", "쿠팡 골드박스·출산/유아동 베스트",
    pick(D.get("babyDeals", []) + cat("출산/유아동") + GOLD, r"물티슈|기저귀|팬티"))
add("winter", "겨울 준비", "추워지기 전에", "포근한", "겨울 준비템", "쿠팡 검색 결과 순서",
    pick([x for k in ("핫팩", "전기요", "수면양말", "가습기", "온수매트", "전기장판") for x in SEA.get(k, [])]))
add("gift", "출산선물", "선물 고민될 때", "예산별", "출산선물", "다꾸 생활꿀템에서 고른 상품",
    pick(picks("birth_gift")), "/p/birth-gift.html")
add("mom", "엄마 선물", "나를 위한 작은 선물", "쿠팡 베스트", "엄마 선물", "쿠팡 뷰티·헬스 베스트 순서",
    pick(cat("뷰티") + cat("헬스/건강식품"), None, r"남성|맨즈|옴므"))

out = {"at": time.strftime("%Y-%m-%d"), "themes": T}
json.dump(out, open(os.path.join(ROOT, "rank.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("랭킹 테마", len(T), [t["k"] + ":" + str(len(t["items"])) for t in T])
