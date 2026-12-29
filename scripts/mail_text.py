#!/usr/bin/env python3
"""글(초안)을 시온님 네이버 메일로 보낸다(2026-12-22 시온님 "소식을 이메일로 보내줄래?"). text-mail.yml 이 부른다.
본문은 저장소에 남기지 않고 실행 입력(base64)으로만 받는다. 로그에 본문을 찍지 않는다."""
import os, sys, base64, smtplib, glob
from email.message import EmailMessage
uid, pw = os.environ.get('NAVER_MAIL_ID', '').strip(), os.environ.get('NAVER_MAIL_PW', '').strip()
if not uid or not pw:
    print('메일 비밀값이 없어 건너뜀'); sys.exit(0)
addr = uid if '@' in uid else uid + '@naver.com'
title = os.environ.get('MAIL_TITLE', '초안').strip() or '초안'
body = base64.b64decode(os.environ.get('MAIL_BODY', '')).decode('utf-8')
m = EmailMessage(); m['Subject'] = f'[다꾸] {title}'; m['From'] = addr; m['To'] = addr
m.set_content(body)
m.add_attachment(body.encode('utf-8-sig'), maintype='text', subtype='plain', filename=f'{title}.txt')
# 카드 이미지도 같은 메일에(2026-12-22 시온님 "메일 보낼 때 이미지랑 초안 같이")
pat = os.environ.get('MAIL_FILES', '').strip()
for f in (sorted(glob.glob(pat)) if pat else []):
    m.add_attachment(open(f, 'rb').read(), maintype='image', subtype='jpeg', filename=os.path.basename(f))
with smtplib.SMTP_SSL('smtp.naver.com', 465) as s:
    s.login(uid.split('@')[0], pw); s.send_message(m)
print('메일 보냄', len(body), '자')
