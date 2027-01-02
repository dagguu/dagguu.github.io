# kie.ai 이미지만 만들기 (2026-10-26 시온님 "내 kie 에서 이미지 생성 가능하니까"). 영상은 만들지 않는다.
# 감성숙소 사진 + scripts/kie_prompts/<slug>.json 의 "img" 프롬프트 → 세로 9:16 이미지.
# 모델: google/nano-banana-edit(기본, 4크레딧, 2026-10-26 시온님) / nano-banana-pro(18크레딧, input.image_input·aspect_ratio·resolution) / bytedance/seedream-v4-edit(input.image_urls·image_size·image_resolution)
# 키: Secrets KIE_API_KEY (시온님이 직접). 결과 kie_img/<date>/<slug>/<n>_<model>.jpg (워크플로가 insta 브랜치 img/ 로) + scripts/kie_img_status.json
import json, os, sys, time, glob, datetime, urllib.request, urllib.error, argparse
KST = datetime.timezone(datetime.timedelta(hours=9))
TODAY = datetime.datetime.now(KST).strftime("%Y-%m-%d")
ap = argparse.ArgumentParser()
ap.add_argument("--slug", default="")
ap.add_argument("--only", default="")
ap.add_argument("--model", default="google/nano-banana-edit")
ap.add_argument("--res", default="2K")
ap.add_argument("--tasks", default="")  # "1:taskId,5:taskId" 이미 만든 결과 다시 받기(크레딧 안 씀)
a = ap.parse_args()
KEY = os.environ.get("KIE_API_KEY", "").strip()
API = "https://api.kie.ai/api/v1/jobs"
status = {"at": datetime.datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "model": a.model, "res": a.res, "images": []}
def save(): json.dump(status, open("scripts/kie_img_status.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
if not KEY: status["error"] = "KIE_API_KEY 없음"; save(); sys.exit(0)
stays = {}
for f in glob.glob("scripts/stays/*.json"):
    d = json.load(open(f, encoding="utf-8")); stays[d["slug"]] = d
slug = a.slug or next((s for s, d in sorted(stays.items(), key=lambda x: x[1].get("date", ""))[::-1] if d.get("date", "") <= TODAY), "")
P = stays.get(slug)
if not P: status["error"] = "숙소 글 없음: " + slug; save(); sys.exit(0)
status["slug"] = slug
PL = json.load(open(f"scripts/kie_prompts/{slug}.json", encoding="utf-8"))
imgp = {x["n"]: x["img"] for x in PL if x.get("img")}
photos = P.get("photos", [])
srcs = {int(x["n"]): x["src"] for x in PL if x.get("src")}
LOOK0 = next((x.get("look") for x in PL if x.get("look")), "day")  # 숙소 기본 색감(첫 항목 등에 "look": day|moody|warm|pastel)
SUNRISE_UNTIL = "2027-01-15"  # 2026-12-29 시온님 "내일부터는 해돋이 영상으로" — 이 날짜까지 색감 지정이 없는 장면은 해돋이(sunrise)
if LOOK0 == "day" and "2026-12-30" <= datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d") <= SUNRISE_UNTIL: LOOK0 = "sunrise"
times = {int(x["n"]): x.get("time") or LOOK0 for x in PL}  # 2026-10-31 시온님: 하루 흐름(낮 → 노을 → 밤), 장면마다 "time": day|sunset|night  # 장면별 사진 주소(여기어때·마이리얼트립 숙소 사진 등)
nums = [int(x) for x in a.only.split(",") if x.strip()] if a.only else sorted(imgp)
def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"},
                                 method="POST" if body is not None else "GET")
    try: return json.load(urllib.request.urlopen(req, timeout=60))
    except urllib.error.HTTPError as e: return {"code": e.code, "msg": e.read().decode("utf-8", "ignore")[:300]}
def find_imgs(o):
    out = []
    if isinstance(o, str):
        st = o.strip()
        if st[:1] in "{[":
            try: return find_imgs(json.loads(st))
            except Exception: pass
        if st.startswith("http") and any(e in st.lower() for e in (".png", ".jpg", ".jpeg", ".webp")): out.append(st)
    elif isinstance(o, dict):
        for v in o.values(): out += find_imgs(v)
    elif isinstance(o, list):
        for v in o: out += find_imgs(v)
    return out
def result_imgs(d):
    rj = d.get("resultJson")
    if isinstance(rj, str):
        try: rj = json.loads(rj)
        except Exception: rj = {}
    u = find_imgs((rj or {}).get("resultUrls") or rj or [])
    return u or find_imgs({k: v for k, v in d.items() if k not in ("param", "input")})
HUMAN = " Person rules (always): she stands, small in the frame and well away from the camera, seen from behind; both hands are hidden or relaxed at her sides, no close-up of hands, fingers, feet or legs. She does not sit on chairs and never touches or rests on furniture, tables, fire pits, grills or hot objects. Natural human proportions."  # 2026-11-03 시온님: 손 모양 이상·화로에 다리 올림 = 누가 봐도 AI
OUTFIT = " Outfit (always): the woman wears a long flowing white skirt (ankle-length) with a warm winter top or coat (the coat stays short enough to show the skirt); keep this white long skirt clearly visible."  # 2026-10-26 시온님: 여자는 항상 흰색 긴 치마
WINTER = " Winter scene: fresh natural white snow lies on the ground, roofs, trees and mountains wherever the outdoors is visible, including through windows; bare or snow-covered trees, no green leaves and no autumn leaves. Buildings, rooms and furniture stay exactly the same; no snow indoors. Pools and hot baths stay liquid and steaming, never frozen or covered with snow. The snow looks real and even, like a real winter photo."  # 2026-11-03 시온님 "내일부터 겨울이니까 눈 내린 겨울 느낌으로"
TONE = " Color and light (winter tone): clear bright winter day - a vivid deep-blue sky with a few small white clouds wherever sky is visible, bright direct sunlight, crisp clean colors, bright clean whites indoors with daylight through the windows; not dark, hazy, golden-hour or gloomy, keep the real place unchanged." + WINTER
XMAS_ON = False  # 2026-12-29 시온님 "이제 체험단 피드나 릴스 만들 때 크리스마스 분위기 빼줘" (내년 12월에 켜려면 True)
XMAS = " Christmas mood (December): add a few tasteful, realistic Christmas decorations that look like the host put them up - warm white fairy string lights, a small decorated Christmas tree with warm lights in a corner of the room or on the terrace, a green wreath with a red ribbon on the door or wall, a few red and gold ornaments or candles on a table. Keep it subtle and cozy (not cluttered, no inflatable or cartoon decorations, no Santa costumes, no text or signs). Decorations only sit on existing surfaces; the building, rooms, furniture, windows and view stay exactly the same."  # 2026-11-29 시온님 "12월 한달동안 크리스마스 느낌나게"
TONE_T = {  # 하루 흐름 장면용 (기본 day = TONE)
    # 2026-12-29 시온님 "내일부터는 해돋이 영상으로": 새해 해돋이 색감
    "sunrise": " Color and light (winter tone): new year sunrise - the sun just rising over the horizon (over the sea if the sea is visible, otherwise over the hills), golden-orange and soft pink sky fading to clear blue, long warm golden light falling on the building, water and snow, warm morning glow through the windows indoors; bright, clear and hopeful, not dark or hazy, keep the real place unchanged." + WINTER,
    "sunset": " Color and light (winter tone): late-afternoon sunset - warm orange and pink sky glow over the snowy hills, soft low sunlight, warm lights starting to glow inside, gentle steam over warm water; still bright and clear, not dark or murky, keep the real place unchanged." + WINTER,
    "night": " Color and light (winter tone): early night (blue hour) - deep navy sky with a few stars, warm yellow lights glowing from windows and lanterns, soft reflections on water, gentle steam; clean and clear, details still visible, not pitch-black or noisy, keep the real place unchanged." + WINTER,
    # 2026-10-31 시온님 "숙소마다 특색이 있으니 색감은 알아서": 숙소 콘셉트별 색감
    "moody": " Color and light (winter tone): keep the place's own dark, moody concept lighting - deep shadows, dark stone, wood and walls, warm amber indirect lights, lanterns and candles glowing, soft reflections on water and gentle steam; rich and cinematic, details still visible, do NOT brighten it into daylight, keep the real place unchanged." + WINTER,
    "warm": " Color and light (winter tone): cozy warm interior light - soft warm lamps and indirect lighting, honey-toned wood, gentle evening window light, calm and inviting, clean and clear, not dim or murky, keep the real place unchanged." + WINTER,
    "pastel": " Color and light (winter tone): soft bright airy daylight - creamy whites, gentle pastel colors (pale blue, pink, beige), diffused sunlight through sheer curtains, light and dreamy like a boutique hotel photo, not harsh, not dark, keep the real place unchanged." + WINTER}
SNAP = " Photo style: looks like a real photo taken by hand on a smartphone at eye level, natural true-to-life colors and light, no HDR look, no over-saturation, no heavy retouching."  # 2026-11-03 시온님 "직접 스마트폰으로 찍은 느낌" (2026-11-06 정의가 빠져 있어 추가)
SIZE = " Make the image in a vertical 9:16 size (portrait, 9:16 aspect ratio, full-bleed, no borders or letterboxing)."  # 2026-10-29 시온님: 프롬프트에 "9:16 사이즈로" 꼭
OUTF = {int(x["n"]): x["outfit"] for x in PL if x.get("outfit")}  # 2026-11-01 시온님: 장면별 옷("outfit")이 있으면 흰 긴 치마 대신 그 옷(예: 니지모리 기모노)
# 2026-11-02 시온님: 애견 가능 숙소는 우리집 강아지(크림색 포메라니안), 키즈풀빌라는 아이 뒷모습, 가끔 아빠 한 장면.
# kie_prompts 항목 "who": "dog" | "kid" | "dad" (여러 명이면 "kid,dad") → 아래 문장이 붙고, dog 는 참고 사진(REF)을 두 번째 이미지로 같이 보낸다.
REF = {"dog": "https://raw.githubusercontent.com/dagguu/dagguu.github.io/insta/img/src/ref/dog.jpg"}
WHO = {"dog": " Add one small fluffy cream-and-light-orange Pomeranian dog that looks exactly like the dog in the second reference image (same fur color, round fluffy face, small pointed ears, plumed tail); the dog sits or trots naturally in the scene at a realistic small size. Use the second image only for the dog; keep the place from the first image unchanged.",
       "kid": " Add one Korean child about 4 years old with short black hair, seen fully from behind (back of the head only), face completely hidden, never facing the camera, wearing simple casual kids clothes suited to the season.",
       "dad": " Add one Korean man in his 30s with short black hair, seen from behind or from the side, face not visible and never facing the camera, wearing a plain white or light shirt and casual pants."}
# 2026-12-07 시온님 "숙소 영상에 어울리는 체험단 제품도 같이 (식탁 위·침대 위 등)": kie_prompts 항목 "prop": {"id": 체험단 item id, "img": 제품 사진 주소, "where": "on the dining table"} → 제품 사진을 참고 이미지로 같이 보내 그 자리에 자연스럽게 놓음
PROPS = {int(x["n"]): x["prop"] for x in PL if isinstance(x.get("prop"), dict) and x["prop"].get("img")}
def prop_txt(p, k):
    return (f" Place the product shown in the {k} reference image ({p.get('what') or 'the product'}) naturally {p.get('where') or 'on a table'}, at a realistic real-world size, as if the guest brought it and set it there."
            " Copy its shape, colors and packaging from that image as closely as possible; do not invent extra text, logos or labels, and do not add any other products."
            f" Use the {k} image only for this product; keep the place, furniture and view from the first image exactly unchanged.")
WHOS = {int(x["n"]): [w.strip() for w in str(x["who"]).split(",") if w.strip() in WHO] for x in PL if x.get("who")}
# 2027-01-02 시온님 "숙소릴스에 여자가 주인공인거 말고 엄마랑 아이가 주인공으로, 아이가 쓰고 있는 모자·벙어리장갑·외투로 (다꾸키즈) 제품 선택할게":
# 사람 장면(woman)은 늘 엄마 + 아이(4~5살) 뒷모습. 아이 옷은 장면 "kidwear": [{"no": 다꾸키즈 상품번호, "img": 상품 사진, "what": "영어 한 줄"}] (최대 3개) 를 참고 이미지로 보내 그 옷을 입힘.
# 장면에 kidwear 가 없으면 파일 맨 앞 항목(n 0)의 kidwear 또는 기본 겨울옷. "solo": true 인 장면만 예전처럼 여자 혼자.
MOMKID = (" People (always): the woman is a Korean mother in her early 30s, together with her own Korean child about 4 to 5 years old with short black hair;"
          " they are seen from behind, walking side by side or holding hands, both faces completely hidden and never facing the camera; the child is small, natural child proportions, standing (not climbing furniture, not near hot objects or deep water edges).")
KID_DEF = " The child wears a warm winter padded coat, a knit beanie and mittens."
KIDW0 = next((x.get("kidwear") for x in PL if x.get("kidwear")), None)
KIDW = {int(x["n"]): x["kidwear"] for x in PL if x.get("kidwear")}
# 2027-01-02 시온님 "엄마옷도 맘룩코디나 엄마 옷으로, 커플룩 있으면 커플룩": "momwear": [{"no","img","what"}] (최대 2개) → 엄마가 그 옷을 입음(흰 긴 치마 대신).
MOMW0 = next((x.get("momwear") for x in PL if x.get("momwear")), None)
MOMW = {int(x["n"]): x["momwear"] for x in PL if x.get("momwear")}
def mom_txt(items, k0):
    ks = ["second", "third", "fourth", "fifth", "sixth"]; out = ""
    for i, w in enumerate(items[:2]):
        out += (f" The mother wears the {w.get('what') or 'clothing item'} shown in the {ks[k0 + i]} reference image, copying its shape, color, pattern and material as closely as possible"
                " (no extra logos or text; do not change the item).")
    return out
SOLO = {int(x["n"]) for x in PL if x.get("solo")}
def kid_txt(items, k0):
    ks = ["second", "third", "fourth", "fifth", "sixth", "seventh"]; out = ""
    for i, w in enumerate(items[:3]):
        out += (f" The child wears the {w.get('what') or 'clothing item'} shown in the {ks[k0 + i]} reference image, copying its shape, color, pattern and material as closely as possible"
                " (no extra logos or text; do not change the item).")
    return out + " Use those reference images only for the child's clothes; keep the place from the first image exactly unchanged."
def body(prompt, src, tm="day", n=0):
    refs = []
    mk = "woman" in prompt.lower() and n not in SOLO
    mw = [w for w in (MOMW.get(n) or MOMW0 or []) if w.get("img")][:2] if mk else []
    if "woman" in prompt.lower(): prompt = prompt + HUMAN + ((" Outfit: " + OUTF[n]) if n in OUTF else ("" if mw else OUTFIT))  # 엄마 옷(momwear)이 있으면 흰 긴 치마 대신 그 옷
    if mk:
        prompt += MOMKID
        if mw: prompt += mom_txt(mw, len(refs)); refs += [w["img"] for w in mw]
        kw = KIDW.get(n) or KIDW0 or []
        kw = [w for w in kw if w.get("img")][:3]
        if kw: prompt += kid_txt(kw, len(refs)); refs += [w["img"] for w in kw]
        if mw and any(w.get("couple") for w in mw): prompt += " The mother and child wear a matching couple look (same design and color family)."
        else: prompt += KID_DEF
    for w in WHOS.get(n, []):
        if mk and w == "kid": continue  # 엄마+아이 장면이면 아이를 또 넣지 않음
        prompt += WHO[w]
        if w in REF: refs.append(REF[w])
    if n in PROPS:
        refs.append(PROPS[n]["img"]); prompt += prop_txt(PROPS[n], ["second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"][len(refs) - 1])
    if "winter tone" not in prompt: prompt = prompt + TONE_T.get(tm, TONE) + SNAP
    if XMAS_ON and TODAY[5:7] == "12" and "Christmas" not in prompt: prompt = prompt + XMAS  # 2026-12-29 시온님 "크리스마스 분위기 빼줘" → XMAS_ON False
    if "9:16" not in prompt: prompt = prompt + SIZE
    if "nano-banana-edit" in a.model:
        return {"model": a.model, "input": {"prompt": prompt, "image_urls": [src] + refs, "output_format": "jpeg", "image_size": "9:16"}}
    if "seedream" in a.model:
        return {"model": a.model, "input": {"prompt": prompt, "image_urls": [src] + refs, "image_size": "portrait_16_9",
                "image_resolution": a.res, "max_images": 1}}
    return {"model": a.model, "input": {"prompt": prompt, "image_input": [src] + refs, "aspect_ratio": "9:16", "resolution": a.res}}
jobs = []
if a.tasks:
    for t in a.tasks.split(","):
        n, tid = t.split(":"); j = {"n": int(n), "taskId": tid.strip(), "state": "submitted"}; jobs.append(j); status["images"].append(j)
    nums = []
for n in nums:
    # 장면마다 kie_prompts 의 "src"(여기어때·마이리얼트립 숙소 페이지에서 고른 감성 사진 주소, 2026-10-30 시온님)가 있으면 그 사진, 없으면 감성숙소 json photos[n-1]
    if n not in imgp or n < 1 or (n > len(photos) and n not in srcs): continue
    r = call(API + "/createTask", body(imgp[n], srcs.get(n) or photos[n - 1]["src"], times.get(n, "day"), n))
    tid = (r.get("data") or {}).get("taskId") if isinstance(r.get("data"), dict) else None
    j = {"n": n, "taskId": tid, "state": "submitted" if tid else "error"}
    if not tid: j["msg"] = str(r.get("msg") or r)[:300]
    jobs.append(j); status["images"].append(j); save(); time.sleep(1)
end = time.time() + 15 * 60
while time.time() < end and any(j["state"] not in ("success", "fail", "error") for j in jobs):
    time.sleep(10)
    for j in jobs:
        if j["state"] in ("success", "fail", "error"): continue
        d = call(f"{API}/recordInfo?taskId={j['taskId']}").get("data") or {}
        j["state"] = d.get("state", j["state"])
        if j["state"] == "fail": j["msg"] = str(d.get("failMsg"))[:300]
        if j["state"] == "success":
            j["credits"] = d.get("creditsConsumed")
            u = (result_imgs(d) or [None])[0]; j["src_url_is_input"] = u in [p["src"] for p in photos] + list(srcs.values())
            if u:
                os.makedirs(f"kie_img/{TODAY}/{slug}", exist_ok=True)
                tag = "pro" if "pro" in a.model else ("edit" if "edit" in a.model and "nano" in a.model else "sd")
                fn = f"kie_img/{TODAY}/{slug}/{j['n']}_{tag}.jpg"
                open(fn, "wb").write(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=120).read())
                j["file"] = fn.replace("kie_img/", "img/")
        save()
save(); print(json.dumps(status, ensure_ascii=False))
