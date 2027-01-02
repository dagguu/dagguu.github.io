#!/usr/bin/env python3
"""여러 통을 한 번에 시온님 네이버 메일로(2027-01-02 시온님 "메일 1건당 1숙소씩, 제목 [번호]숙소명"). multi-mail.yml 이 부른다.
입력 MAILS = base64(JSON [{subject, body}]) — 본문은 저장소에 남기지 않는다. 첨부 없음(메일 용량 아끼기)."""
import os, sys, json, base64, smtplib, time
from email.message import EmailMessage
uid, pw = os.environ.get('NAVER_MAIL_ID', '').strip(), os.environ.get('NAVER_MAIL_PW', '').strip()
if not uid or not pw: print('메일 비밀값이 없어 건너뜀'); sys.exit(0)
addr = uid if '@' in uid else uid + '@naver.com'
L = json.loads(base64.b64decode(os.environ['MAILS']).decode('utf-8'))
with smtplib.SMTP_SSL('smtp.naver.com', 465) as s:
    s.login(uid.split('@')[0], pw)
    for i, x in enumerate(L):
        m = EmailMessage(); m['Subject'] = x['subject']; m['From'] = addr; m['To'] = addr
        m.set_content(x['body']); s.send_message(m); print('보냄', i + 1, len(x['body'])); time.sleep(2)
