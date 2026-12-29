# 대본 장면 ↔ 사진 맞춘 릴스 만들기 (2026-10-26 시온님 "대본에 '바다 앞 통창'이면 영상도 그 이미지가 나와야 해").
# 입력 scripts/tts/<name>.json: voice(타입캐스트 voice_id)·tempo·stay(감성숙소 slug)·imgDate·scenes[{t 대본 조각, img "p:N"(숙소 사진 N) | "ai:N"(insta 브랜치 img/<imgDate>/<stay>/N_pro.jpg 또는 N_edit.jpg), hl 강조 단어}]
# 1) 타입캐스트 with-timestamps 로 전체 대본 음성 + 단어 시간  2) 장면마다 첫 단어~다음 장면 첫 단어 = 그 사진이 나오는 시간
# 3) 장면이 1.8초 넘으면 같은 사진을 넓게/가깝게 1.2초 안팎 컷으로 나눔, 컷마다 카메라 움직임(줌인·좌우 이동·줌아웃)
# 4) 자막: 2~3단어씩, 가운데 아래 흰 글씨+검은 테두리, hl 단어는 주황  → reel_out/<name>/reel.mp4 (워크플로가 insta 브랜치 reels/ 로)
import re, json, os, sys, subprocess, base64, argparse, datetime, requests
ap = argparse.ArgumentParser(); ap.add_argument("--name", default="daytona"); ap.add_argument("--thumb-only", action="store_true"); a = ap.parse_args()
# 폰트: 여기어때 잘난체 + 기울임 (2026-10-26 시온님, scripts/get_font.py 가 먼저 받아 둠)
FU = json.load(open("fonts_used.json")) if os.path.exists("fonts_used.json") else {}
FAM = FU.get("family") or "Noto Sans CJK KR Black"; os.environ["REEL_FONT"] = FU.get("file", "")
KEY = os.environ.get("TYPECAST_API_KEY", "").strip()
st = {"at": datetime.datetime.utcnow().isoformat(), "name": a.name}
def save(): json.dump(st, open("scripts/reel_status.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
st["font"] = FAM; st["fontInfo"] = FU
J = json.load(open(f"scripts/tts/{a.name}.json", encoding="utf-8")); SC = J["scenes"]
P = json.load(open(f"scripts/stays/{J['stay']}.json", encoding="utf-8"))
# 2026-10-31 시온님 "숙소마다 특색이 있으니 색감은 알아서": tts json "look" 으로 마지막 보정을 숙소 콘셉트에 맞춤
GRADE = {"sunrise": "eq=brightness=0.02:contrast=1.04:saturation=1.08,colorbalance=rs=0.04:gs=0.01:bs=-0.03", "day": "eq=brightness=0.01:contrast=1.03:saturation=1.03",
         "moody": "eq=contrast=1.04:saturation=1.03,colorbalance=rs=0.02:bs=-0.01",
         "warm": "eq=brightness=0.01:contrast=1.03:saturation=1.04,colorbalance=rs=0.02:bs=-0.01",
         "pastel": "eq=brightness=0.04:contrast=1.02:saturation=0.96:gamma=1.04,unsharp=5:5:0.5:5:5:0.0"}
OUT = f"reel_out/{a.name}"; os.makedirs(OUT + "/cuts", exist_ok=True)
if a.thumb_only: THUMB_ONLY = True
elif not KEY: st["error"] = "TYPECAST_API_KEY 없음"; save(); sys.exit(0)
def thumb():
    TT = J.get("title") or []
    if not TT: return
    th = J.get("thumb") or {}; ti = th.get("img") or next((x["img"] for x in SC if x["img"].startswith("p:")), SC[0]["img"])
    sec = th.get("sec", 1.5)
    # 2026-12-29 시온님 "앞으로는 숙소 릴스 커버사진을 드론샷처럼 하늘에서 찍은 사진으로": 1번 장면(드론 전경, move reveal)의
    # 끝쪽 프레임(가장 높이 올라간 순간)을 표지로. 1번 장면이 드론샷이 아니면(드론 사진 없음) thumb.img 그대로. "thumb":{"aerial":false} 면 예전처럼.
    if th.get("aerial", True):
        try:
            kf = next((f for f in (f"scripts/kie_prompts/{a.name}.json", f"scripts/kie_prompts/{J.get('stay')}.json") if os.path.exists(f)), None)
            kp = json.load(open(kf, encoding="utf-8")) if kf else []
            k1 = next((x for x in kp if int(x.get("n", 0)) == 1), {})
        except Exception: k1 = {}
        a1 = next((x["img"] for x in SC if x["img"] in ("ai:1", "p:1")), None)
        if a1 and (k1.get("move") == "reveal" or k1.get("aerial")):
            c1 = clip(a1)
            if c1: ti, sec = a1, max(0.5, vlen(c1) - 0.6)
    tsrc = clip(ti) or src(ti)
    # 2026-12-29 시온님 "썸네일을 이런 디자인으로(사진 배경 + 꾸민 글씨)": cover_deco.py (꼬리표 thumb.label·이모지 thumb.emoji·스타일 thumb.style). 안 되면 예전 reel_thumb.py
    cmd = [sys.executable, "scripts/cover_deco.py", tsrc, OUT + "/thumb.jpg", "--sec", str(sec), "--label", th.get("label", ""), "--l1", TT[0], "--l2", TT[1] if len(TT) > 1 else "", "--l3", TT[2] if len(TT) > 2 else "", "--emoji", th.get("emoji", "")]
    if th.get("style") is not None: cmd += ["--style", str(th["style"])]
    if th.get("deco", True) and subprocess.run(cmd).returncode == 0: return
    subprocess.run([sys.executable, "scripts/reel_thumb.py", tsrc, OUT + "/thumb.jpg", TT[0], TT[1] if len(TT) > 1 else "", str(sec)], check=False)
TEXT = " ".join(s["t"] for s in SC)
if a.thumb_only: R = {"audio": "", "words": [{"start": 0, "end": 1, "text": ""}]}
else: r = requests.post("https://api.typecast.ai/v1/text-to-speech/with-timestamps", headers={"X-API-KEY": KEY, "Content-Type": "application/json"},
                  json={"model": "ssfm-v30", "voice_id": J["voice"], "text": TEXT, "prompt": {"emotion_type": "smart"},
                        "output": {"audio_format": "mp3", "audio_tempo": float(J.get("tempo", 1.0)), "target_lufs": -14}}, timeout=240)
if not a.thumb_only and r.status_code != 200: st["error"] = r.text[:300]; save(); sys.exit(0)
if not a.thumb_only: R = r.json()
open(OUT + "/voice.mp3", "wb").write(base64.b64decode(R["audio"])); W = R["words"]
dur = float(R.get("audio_duration") or W[-1]["end"]) + 0.6
# 말 사이 빈 곳 줄이기(2026-10-30 시온님 "중간중간 음성이 비는데"): 타입캐스트가 문장 끝마다 0.3~0.7초 쉬어서 끊겨 들림
# → 단어 사이 쉼이 GAP 보다 길면 GAP 만 남기고 잘라 붙이고, 단어 시간도 같이 당긴다. 맨 앞 쉼도 0.05초로.
GAP = float(J.get("gap", 0.12))
if not a.thumb_only and W:
    cut_ = []
    if W[0]["start"] > 0.08: cut_.append((0.0, W[0]["start"] - 0.05))
    for i in range(len(W) - 1):
        g = W[i + 1]["start"] - W[i]["end"]
        if g > GAP + 0.04: cut_.append((W[i]["end"] + GAP / 2, W[i + 1]["start"] - GAP / 2))
    if cut_:
        def mp(t):
            sh = 0.0
            for a0, b0 in cut_:
                if t >= b0: sh += b0 - a0
                elif t > a0: return a0 - sh
            return t - sh
        keep, prev = [], 0.0
        for a0, b0 in cut_:
            if a0 > prev: keep.append((prev, a0))
            prev = b0
        keep.append((prev, None))
        fl = "".join(f"[0:a]atrim=start={x0:.3f}" + (f":end={x1:.3f}" if x1 else "") + f",asetpts=PTS-STARTPTS[k{i}];" for i, (x0, x1) in enumerate(keep))
        fl += "".join(f"[k{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=0:a=1[o]"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", OUT + "/voice.mp3", "-filter_complex", fl, "-map", "[o]", "-c:a", "libmp3lame", "-b:a", "192k", OUT + "/voice2.mp3"], check=True)
        os.replace(OUT + "/voice2.mp3", OUT + "/voice.mp3")
        W = [dict(w, start=mp(w["start"]), end=mp(w["end"])) for w in W]
        st["gapCut"] = round(sum(b0 - a0 for a0, b0 in cut_), 2)
        dur = W[-1]["end"] + 0.6
# 제목과 자막 겹치지 않게(2026-10-30 22:14 시온님 "동시에 나오게 하지 말아줘"): 제목이 있으면 목소리를 제목 시간(TD)만큼 늦게 시작
TT0 = J.get("title") or []
TD = 0.8 if (TT0 and J.get("titleInVideo", True) and not a.thumb_only) else 0.0
if TD:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", OUT + "/voice.mp3", "-af", f"adelay={int(TD*1000)}:all=1", "-c:a", "libmp3lame", "-b:a", "192k", OUT + "/voice2.mp3"], check=True)
    os.replace(OUT + "/voice2.mp3", OUT + "/voice.mp3")
    W = [dict(w, start=w["start"] + TD, end=w["end"] + TD) for w in W]
    dur += TD
# 장면 시작 시간: 단어를 순서대로 세어 맞춤
idx, starts, wsc = 0, [], []
for s in SC:
    n = len(s["t"].split()); starts.append(0.0 if idx == 0 or idx >= len(W) else W[idx]["start"] - 0.05); wsc.append(W[idx:idx + n]); idx += n
ends = starts[1:] + [dur]
def src(img):
    kind, n = img.split(":"); p = f"{OUT}/src_{kind}{n}.jpg"
    if os.path.exists(p): return p
    if kind == "p":
        b = requests.get(P["photos"][int(n) - 1]["src"], headers={"Referer": "https://trip.coupang.com/", "User-Agent": "Mozilla/5.0"}, timeout=60).content
        open(p, "wb").write(b)
    else:
        for suf in ("_pro", "_edit", ""):
            q = subprocess.run(["git", "show", f"origin/insta:img/{J['imgDate']}/{J['stay']}/{n}{suf}.jpg"], capture_output=True)
            if q.returncode == 0: open(p, "wb").write(q.stdout); break
    return p
MOV = ["zin", "pr", "zout", "pl"]
def cut(img, d, mode, close, out):
    fr = max(2, round(d * 30)); base = "scale=2160:3840:force_original_aspect_ratio=increase,crop=2160:3840"
    z0 = 1.25 if close else 1.0
    if mode == "zin":  z = f"{z0}+0.12*on/{fr}"; x = "iw/2-(iw/zoom/2)"; y = "ih/2-(ih/zoom/2)"
    elif mode == "zout": z = f"{z0+0.12}-0.12*on/{fr}"; x = "iw/2-(iw/zoom/2)"; y = "ih/2-(ih/zoom/2)"
    elif mode == "pr": z = f"{z0+0.15}"; x = f"(iw-iw/zoom)*on/{fr}"; y = "ih/2-(ih/zoom/2)"
    else:              z = f"{z0+0.15}"; x = f"(iw-iw/zoom)*(1-on/{fr})"; y = "ih/2-(ih/zoom/2)"
    vf = f"{base},zoompan=z='{z}':x='{x}':y='{y}':d={fr}:s=1080x1920:fps=30,format=yuv420p"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", img, "-vf", vf, "-frames:v", str(fr), "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", out], check=True)
def clip(img):
    kind, n = img.split(":"); p = f"{OUT}/clip_{kind}{n}.mp4"
    if os.path.exists(p): return p
    q = subprocess.run(["git", "show", f"origin/insta:video/{J['imgDate']}/{J['stay']}/clip_{kind}{n}.mp4"], capture_output=True)
    if q.returncode == 0 and len(q.stdout) > 1000: open(p, "wb").write(q.stdout); return p
    return None
def vlen(v): return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",v],capture_output=True,text=True).stdout or 4)
def vcut(v, ss, d, rate, out, zoom=1.0, shake=True):
    # 2026-11-03 시온님 "마지막 이미지가 확대축소 반복, 천천히 앞으로 전진하는 느낌으로": 컷마다 1배↔1.25배로 번갈아 확대하지 않고, 되감지도 않는다.
    # 같은 영상을 이어 쓰면 앞으로만 흐르고, 모자라면 조금 느리게(rate) 늘린다
    z2 = zoom * (1.035 if shake else 1); hs = f":x='(iw-1080)/2+9*sin(t*1.7)+5*sin(t*3.3+1)':y='(ih-1920)/2+8*sin(t*2.1+2)+4*sin(t*3.9)'" if shake else ""  # 손에 든 듯 아주 작은 흔들림(첫 드론 장면 빼고)
    vf = f"scale={round(1080*z2)}:{round(1920*z2)}:force_original_aspect_ratio=increase,crop=1080:1920{hs},setpts={rate:.4f}*(PTS-STARTPTS),fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=0.3"
    subprocess.run(["ffmpeg","-y","-loglevel","error","-ss",f"{ss:.3f}","-i",v,"-t",f"{d:.3f}","-vf",vf,"-an","-r","30","-c:v","libx264","-preset","veryfast","-crf","18",out],check=True)
if a.thumb_only:
    thumb(); [os.remove(f"{OUT}/{f}") for f in os.listdir(OUT) if f.startswith(("src_", "clip_"))]; os.rmdir(OUT + "/cuts")
    st.update({"thumbOnly": True, "file": f"reels/{a.name}/thumb.jpg"}); save(); sys.exit(0)
used = {}
total = {}
for i, s in enumerate(SC): total[s["img"]] = total.get(s["img"], 0) + ends[i] - starts[i]
cuts, plan, k = [], [], 0
for i, s in enumerate(SC):
    d = ends[i] - starts[i]
    tv = clip("tr:" + s["img"].split(":")[1]) if s.get("tr") and i > 0 else None  # 2026-11-02 시온님 "휩팬·돌진": 앞 장면 → 이 장면 전환 영상을 맨 앞에 짧게
    if tv:
        tt = min(0.55, d * 0.4); o = f"{OUT}/cuts/{len(cuts):02d}.mp4"
        tl = vlen(tv)
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",tv,"-vf",f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setpts=PTS*{tt/tl:.4f},fps=30,format=yuv420p","-t",f"{tt:.3f}","-an","-r","30","-c:v","libx264","-preset","veryfast","-crf","18",o],check=True)
        cuts.append(o); d -= tt
    v0 = clip(s["img"])
    parts = 1 if v0 else (max(1, round(d / 1.0)) if d > 1.4 else 1)  # 영상 장면은 한 번에 이어서(2026-11-03), 사진만 있을 때는 컷을 1초 안팎으로(2026-10-30)
    for j in range(parts):
        o = f"{OUT}/cuts/{len(cuts):02d}.mp4"; v = v0
        if v: ss = used.get(s["img"], 0.0); rate = max(1.0, total[s["img"]] / vlen(v)); vcut(v, ss, d, rate, o, float(s.get("zoom") or 1), i > 0); used[s["img"]] = ss + d / rate
        else: cut(src(s["img"]), d / parts, MOV[k % 4], j % 2 == 1, o)
        cuts.append(o); k += 1
    plan.append({"video": bool(clip(s["img"])), "tr": bool(tv), "t": s["t"], "img": s["img"], "start": round(starts[i], 2), "end": round(ends[i], 2), "cuts": parts})
open(OUT + "/list.txt", "w").write("".join(f"file '{os.path.basename(c)}'\n" for c in cuts))
os.replace(OUT + "/list.txt", OUT + "/cuts/list.txt")
# 자막 (ASS)
def ts(t): t = max(0, t); return f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
L = ["[Script Info]", "ScriptType: v4.00+", "WrapStyle: 2", "PlayResX: 1080", "PlayResY: 1920", "", "[V4+ Styles]",
     "Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV",
     "Style: D,"+FAM+",80,&H00FFFFFF,&H00000000,&H64000000,1,1,6,3,5,60,60,0",  # 2026-10-30 22:02 시온님 "원래대로, 글씨 크기만 중간으로" (104 → 80)
     "Style: E,Noto Sans CJK KR,40,&H00FFFFFF,&H00000000,&H64000000,0,1,3,2,5,80,80,0",  # 2026-12-29 시온님 "자막 아래 작은 글씨로 영어 문장도 같이": 장면 "en"
     "Style: T,"+FAM+",118,&H00FFFFFF,&H00000000,&H90000000,1,1,6,5,8,50,50,330", "", "[Events]",  # T = 처음 1.6초 큰 제목(흰 글씨 두 줄)
     "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
TT = J.get("title") or []
if TT and J.get("titleInVideo", True):  # 2026-10-30 22:04 시온님 "처음 0.5~1초만": 맨 처음 0.8초만 위쪽 흰 글씨 두 줄(예전 2.8초·노란 둘째 줄·기울임은 옛 기록)
    TFS = min(118, int(930 / max(1, max(len(x.replace(" ", "")) + 0.4 * x.count(" ") for x in TT[:2]))))  # 2026-10-31 시온님 "제목 3줄 → 2줄": 줄마다 화면 폭에 맞춰 글씨를 줄여 한 줄로
    t1 = f"{{\\fs{TFS}}}" + TT[0] + ("\\N{\\c&H00FFFF&}" + TT[1] if len(TT) > 1 else "")  # 2026-10-30 22:14 시온님 "썸네일처럼 아래줄 색깔": 둘째 줄 노란색
    if FU.get("family") and not FU.get("hasSpace"): t1 = t1.replace(" ", "{\\fnNoto Sans CJK KR Black} {\\fn" + FAM + "}")
    L.append(f"Dialogue: 1,{ts(0)},{ts(min(0.8, dur))},T,,0,0,0,,{{\\fad(0,120)}}{t1}")
def chunk(ws):
    # 2026-10-27 시온님 "네 명이 가면 문장이 잘렸어": 숫자·세는 말(한/두/세/네/다섯…/숫자)과 1글자 말은 다음 말과 붙여 둔다, 쉼표·마침표에서 끊는다
    NUM = re.compile(r"^(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|몇|\d[\d,]*)$")
    glue = lambda t: bool(NUM.match(t.rstrip(",."))) or len(t.rstrip(",.")) <= 1
    out, cur = [], []
    for w in ws:
        n = len("".join(x["text"] for x in cur + [w]))
        if cur and cur[-1]["text"].endswith((",", ".", "?", "!")): out.append(cur); cur = []
        elif cur and not glue(cur[-1]["text"]) and (len(cur) >= 2 or n > 9): out.append(cur); cur = []
        elif cur and len(cur) >= 3: out.append(cur); cur = []
        cur.append(w)
    return out + ([cur] if cur else [])
for i, s in enumerate(SC):
    if s.get("en"):  # 영어 문장: 그 장면 내내 한글 자막 바로 아래 작은 글씨(기울임 없이)
        e0 = TD if i == 0 else starts[i]; e1 = ends[i] if i + 1 < len(SC) else dur
        L.append(f"Dialogue: 0,{ts(e0)},{ts(e1)},E,,0,0,0,,{{\\pos(540,910)}}" + str(s["en"]).replace("\n", " ").strip())
    ws = wsc[i]; chunks = chunk(ws)
    for c, ch in enumerate(chunks):
        a0 = TD if (i == 0 and c == 0) else ch[0]["start"]  # 2026-10-30 22:04 시온님: 제목이 떠 있어도 자막은 TTS 그대로  # 첫 자막은 0초부터(2026-10-28 선재담 첫 프레임에 글자 없음 → 건너뛰기 84.9%)
        a1 = chunks[c + 1][0]["start"] if c + 1 < len(chunks) else (ends[i] if i + 1 < len(SC) else dur)
        txt = " ".join(w["text"].rstrip(",.") for w in ch)
        for h in s.get("hl", []): txt = txt.replace(h, "{\\c&H0080FF&}" + h + "{\\c&HFFFFFF&}")
        if FU.get("family") and not FU.get("hasSpace"): txt = txt.replace(" ", "{\\fnNoto Sans CJK KR Black} {\\fn" + FAM + "}")  # 잘난체 웹폰트엔 띄어쓰기 글자가 없음
        L.append(f"Dialogue: 0,{ts(a0)},{ts(a1)},D,,0,0,0,,{{\\i1\\pos(540,830)}}{txt}")  # 2026-10-30 시온님: 강조색·기울임 없이 가는 흰 글씨, 화면 위쪽 1/3  # 2026-10-28 시온님 "자막을 중앙에서 1cm 정도 위로" (화면 높이 1920 ≈ 휴대폰 14.5cm → 1cm ≈ 130px)
open(OUT + "/sub.ass", "w", encoding="utf-8").write("\n".join(L) + "\n")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", OUT + "/cuts/list.txt", "-i", OUT + "/voice.mp3",
                "-vf", GRADE.get(J.get("look") or "day", GRADE["day"]) + "," + f"subtitles={OUT}/sub.ass:fontsdir=" + os.path.expanduser("~/.fonts"), "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                "-c:a", "aac", "-b:a", "192k", "-t", f"{dur:.2f}", "-movflags", "+faststart", OUT + "/reel.mp4"], check=True)
thumb()  # 썸네일(표지) = thumb.img(기본 첫 풍경 장면) 영상/사진 + 제목 2줄
import shutil; shutil.rmtree(OUT + "/cuts"); [os.remove(f"{OUT}/{f}") for f in os.listdir(OUT) if f.startswith(("src_", "clip_"))]
st.update({"dur": round(dur, 2), "cuts": len(cuts), "plan": plan, "file": f"reels/{a.name}/reel.mp4"}); save()
