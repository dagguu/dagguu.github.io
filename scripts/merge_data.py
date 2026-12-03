"""data.json 3-way 합치기 (2026-12-03).
쓰기: python3 scripts/merge_data.py BASE.json MINE.json   → 지금 data.json(=원격 최신)에 MINE 이 BASE 에서 바꾼 것만 다시 넣는다.
- 맨 위 키(items 제외): MINE 에서 바뀐 키만 덮어씀.
- items: id 별로 MINE 에서 바뀐 필드만 덮어씀, MINE 에만 새로 생긴 item 은 더하고, MINE 에서 지운 item 은 지움.
Actions 가 push 충돌 때 `git pull --rebase -X theirs` 로 data.json 을 통째로 덮어써
다른 작업이 올린 체험단이 사라지던 문제(2026-12-03 새 체험단 66곳)를 막는다.
"""
import json, sys

base = json.load(open(sys.argv[1], encoding="utf-8"))
mine = json.load(open(sys.argv[2], encoding="utf-8"))
cur = json.load(open("data.json", encoding="utf-8"))

for k, v in mine.items():
    if k == "items":
        continue
    if base.get(k) != v:
        cur[k] = v

bi = {i["id"]: i for i in base.get("items", []) if i.get("id")}
mi = {i["id"]: i for i in mine.get("items", []) if i.get("id")}
ci = {i["id"]: i for i in cur.get("items", []) if i.get("id")}
for iid, m in mi.items():
    b = bi.get(iid)
    if b is None:
        if iid not in ci:
            cur["items"].append(m)
        continue
    c = ci.get(iid)
    if c is None:
        continue  # 다른 작업이 지운 것
    for f, v in m.items():
        if b.get(f) != v:
            c[f] = v
    for f in list(b):
        if f not in m and f in c:
            del c[f]
gone = set(bi) - set(mi)
if gone:
    cur["items"] = [i for i in cur["items"] if i.get("id") not in gone]
open("data.json", "w", encoding="utf-8").write(json.dumps(cur, ensure_ascii=False, separators=(",", ":")))
print("merge_data: items", len(cur["items"]))
