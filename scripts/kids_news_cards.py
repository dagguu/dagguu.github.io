#!/usr/bin/env python3
"""다꾸키즈 채널 소식(캐러셀 커머스형) 카드 이미지 만들기(2026-12-22 시온님 "채널 소식 사진도 같이 만들어서 보내줘야해" — 맘맘 광고 카드 모양).
사용: python3 scripts/kids_news_cards.py 카드목록.json 사진폴더 출력폴더
카드목록.json = [{"file":"1-1-3937","photo":"3937.jpg","hook":"작은 윗줄","title":"상품 이름","chip":"노란 딱지","band":"아래 띠 가격","bg":"#e9eef6","bc":"#2d3e66"}]
800x800 정사각형: 위 연한 바탕에 작은 글(hook)·굵은 상품 이름·노란 딱지, 가운데 상품 사진(꽉 채움), 아래 색 띠에 가격.
아래 띠(band)는 "공구가 19,800원"(일반 상품 할인은 "할인판매가 N원"), "품절 시 마감"은 노란 딱지에 "바로배송 · 품절 시 마감"처럼(2026-12-22 시온님). 글은 사실만(가격·1+1·국내제작·바로배송 1~3일 등 쇼핑몰 데이터) — 최저가·역대급·마감 임박 같은 말 금지."""
import sys, json
from PIL import Image, ImageDraw, ImageFont, ImageOps
F = '/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc'
def font(w, s): return ImageFont.truetype(F % w, s, index=1)
cards, src, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
W, H, TOP, BAND = 800, 800, 190, 90  # 정사각형(2026-12-22 시온님 "정사각형으로" — 카카오 커머스 카드가 1:1로 잘림)
for c in cards:
    im = Image.new('RGB', (W, H), c.get('bg', '#f3ecfb')); d = ImageDraw.Draw(im)
    ph = ImageOps.fit(Image.open(f"{src}/{c['photo']}").convert('RGB'), (W, H - TOP - BAND), centering=(0.5, 0.25))
    im.paste(ph, (0, TOP))
    def ct(t, y, f, fill):
        d.text(((W - d.textlength(t, font=f)) / 2, y), t, font=f, fill=fill)
    ct(c.get('hook', ''), 18, font('Medium', 28), '#555555')
    tf = font('Black', 56)
    while d.textlength(c['title'], font=tf) > W - 60: tf = font('Black', tf.size - 2)
    ct(c['title'], 54, tf, '#222222')
    if c.get('chip'):
        cf = font('Bold', 26); cw = d.textlength(c['chip'], font=cf) + 40
        d.rounded_rectangle(((W - cw) / 2, 138, (W + cw) / 2, 176), 19, fill='#ffd43b'); ct(c['chip'], 138, cf, '#3a2a00')
    d.rectangle((0, H - BAND, W, H), fill=c.get('bc', '#6a3fc8'))
    ct(c['band'], H - BAND + 16, font('Black', 42), '#ffffff')
    im.save(f"{out}/{c['file']}.jpg", quality=90)
print('카드', len(cards))
