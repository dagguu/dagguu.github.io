/* 쿠팡 메인 슬라이드 배너 → 다꾸 홈 슬라이드(2026-12-29 시온님 "매일 쿠팡 메인 슬라이딩 배너로 내 수익링크").
   내장 브라우저 www.coupang.com 탭에서 실행. 쿠팡 배너 그림은 쓰지 않고(로고·디자인), 기획전 제목 + 그 기획전 상품 사진 3장만.
   결과 JSON 배열 → data.json cpSlides [{t, cpUrl, imgs, src}] (u 는 coupang.yml 공식 deeplink 가 채움). */
(async () => {
  const seen = new Set(), banners = [];
  for (const a of document.querySelectorAll('a')) {
    const img = a.querySelector('img'); if (!img) continue;
    if (img.getBoundingClientRect().width < 500) continue;
    const h = a.href || ''; if (!/pages\.coupang\.com\/p\/\d+|shop\.coupang\.com\/[^/?]+\/\d+|coupang\.com\/np\/campaigns\/\d+/.test(h)) continue;  // 쿠팡이츠·로그인·멤버십 빼기
    const clean = h.replace(/[?#].*$/, ''); if (seen.has(clean)) continue; seen.add(clean); banners.push(clean);
  }
  const out = [];
  for (const u of banners.slice(0, 12)) {
    try {
      const html = await (await fetch(u, { credentials: 'include' })).text();
      let t = ((html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/) || [])[1] || (html.match(/<title>([^<]*)/) || [])[1] || '').trim();
      t = t.replace(/^쿠팡이 추천하는\s*/, '').replace(/\s*관련 혜택과 특가$/, '').replace(/\s*[|\-]\s*쿠팡.*$/, '').replace(/&amp;/g, '&').trim();
      if (!t || /^쿠팡( 모바일)?$/.test(t)) continue;
      const imgs = [...new Set([...html.matchAll(/thumbnail\d*\.coupangcdn\.com\/thumbnails\/remote\/\d+x\d+ex\/image\/[^"'\s\\|)]+\.(?:jpg|png|webp)/g)].map(m => 'https://' + m[0].replace(/remote\/\d+x\d+ex/, 'remote/492x492ex')))].slice(0, 3);
      if (imgs.length < 2) continue;
      const rates = [...html.matchAll(/"discountRate"\s*:\s*"?(\d{1,2})/g)].map(m => +m[1]).filter(n => n > 0 && n < 100);  // 실제 할인율(있을 때만)
      out.push({ t, cpUrl: u, imgs, src: u.includes('shop.coupang.com') ? 'brand' : 'event', rate: rates.length ? Math.max(...rates) : 0 });
    } catch (e) {}
    await new Promise(r => setTimeout(r, 800));
  }
  return JSON.stringify(out);
})()
