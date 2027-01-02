/* 우리 아이 정보 → 추천 사이즈·옵션 자동 선택 + 적립 말풍선 (2026-11-12 시온님). footer.html 끝. 역슬래시·body 닫는 태그 글자 쓰지 말 것.
   ① 마이쇼핑(/myshop/index.html) 혜택 칸 아래 "우리 아이 정보"(아이 여러 명, + 아이 추가) → 이 기기 localStorage dk_kids(배열)·dk_kid_i(고른 아이). 서버 저장 아님.
   ② 상품 상세: 옵션 아래 "OO 추천 사이즈 M"(아이가 둘 이상이면 이름 칩으로 바꿈). 사이즈 옵션이 열리면(색상 고른 뒤) 아직 안 골랐을 때 추천 사이즈를 한 번 자동으로 고름.
      브랜드 몸무게표(KG, design/sizekg.js 와 같음)가 있으면 몸무게로, 없으면 평균 사이즈표(S, design/sizecalc.js 와 같음)로 호수·숫자·문자 옵션을 맞춤.
   ③ 구매 버튼 위에 둥둥 뜨는 말풍선 "지금 구매하면 N원 적립! (1%)" — 등급별 적립률(R), 가족·지인은 회원가 기준. 등급 적립률을 바꾸면 R 도 같이. */
(function(){
  var KG = {
    "피피": { XXS: 9, XS: 10, S: 12, M: 13 },
    "아오스타": { S: 10, M: 12, L: 15, XL: 18, XXL: 24 },
    "아오스타|니트": { S: 10, M: 15, L: 24 },
    "데일리베베": { "3호": 10, "5호": 13, "7호": 17, "9호": 20, "11호": 22, "13호": 27, "15호": 31, "17호": 35, XS: 10, S: 13, M: 17, L: 20, XL: 22, JS: 27, JM: 31, JL: 35 }
  };
  var S = [["베베","12M","70",65,75,9],["3호","XS","80",75,85,12],["5호","S","90",85,95,14],["7호","M","100",95,105,17],["9호","L","110",105,115,20],["11호","XL","120",115,125,24],["13호","JS","130",125,135,29],["15호","JM","140",135,145,35],["17호","JL","150",145,155,42]];
  var AVG = { b: [50,76,87,96,103,110,116,122,128,133,139,145,151], g: [49,74,86,95,102,109,115,121,127,133,139,145,151] };
  var R = { 1: [1, 0], 4: [2, 0], 2: [3, 0], 3: [5, 0], 5: [1, 0], 6: [1, 0], 7: [1, 0] };  /* 7 엘리프회원(2026-12-11) */  /* 2026-11-14 시온님: 기본 1·다꾸 2·VIP 3·VVIP 5% (모나마켓과 같게, 금액 조건 없음) */
  var GP = { 5: 0.7647, 6: 0.8235, 7: 0.9 };  /* 7 엘리프회원 = 판매가 10% 할인(2026-12-12 시온님) */
  function won(n){ return String(n).replace(/(?=(?:[0-9]{3})+$)(?!^)/g, ",") + "원"; }
  function esc(s){ return String(s || "").replace(/[&<>"']/g, ""); }
  function kids(){
    try {
      var a = JSON.parse(localStorage.getItem("dk_kids") || "null");
      if (!a) { var o = JSON.parse(localStorage.getItem("dk_kid") || "null"); a = o ? [o] : []; }
      return a.filter(function(k){ return k && (k.h || k.w || k.birth); });
    } catch(e){ return []; }
  }
  function idx(){ try { return parseInt(localStorage.getItem("dk_kid_i") || "0", 10) || 0; } catch(e){ return 0; } }
  function kid(){ var a = kids(); if (!a.length) return null; return a[Math.min(idx(), a.length - 1)]; }
  function months(k){
    if (!k || !k.birth) return 0; var p = k.birth.split("-"), d = new Date();
    return Math.max(0, (d.getFullYear() - (+p[0])) * 12 + (d.getMonth() + 1 - (+p[1])));
  }
  function ageTxt(m){ return m < 24 ? m + "개월" : Math.floor(m / 12) + "살"; }
  function momInfo(){ try { return JSON.parse(localStorage.getItem("dk_mom") || "null"); } catch(e){ return null; } }
  var MS = [["44","XS",45],["55","S",50],["66","M",57],["77","L",64],["88","XL",72]]; // 엄마 사이즈: 숫자·문자·몸무게 위
  function momPick(m, opts){
    var up = opts.map(function(o){ return o.toUpperCase(); });
    for (var f = 0; f < up.length; f++) if (up[f] === "FREE" || up[f] === "F" || up[f] === "ONE") return opts[f];
    var i = -1;
    if (m.top) for (var a = 0; a < MS.length; a++) if (MS[a][0] === m.top) i = a;
    if (i < 0 && m.w) { i = MS.length - 1; for (var b = 0; b < MS.length; b++) if (m.w <= MS[b][2]) { i = b; break; } }
    if (i < 0) return null;
    for (var c = 0; c < up.length; c++) if (up[c] === MS[i][0] || up[c] === MS[i][1]) return opts[c];
    return null;
  }
  function pno(){ var m = location.href.match(/product_no=([0-9]+)/) || location.pathname.match(/[/]([0-9]+)[/]category[/]/) || location.pathname.match(/[/]([0-9]+)[/]?$/); return m ? m[1] : ""; }
  var MOMCAT = 23, momSet = null;
  function loadMom(cb){
    try { var c = JSON.parse(sessionStorage.getItem("dk_momset") || "null"); if (c && Date.now() - c.t < 1800000) { momSet = c.n; cb(); return; } } catch(e){}
    fetch("https://dagguu.cafe24api.com/api/v2/categories/" + MOMCAT + "/products?display_group=1&limit=100&fields=product_no", { headers: { "X-Cafe24-Client-Id": "JzTmuiBPItGvZ6KG8g3aPC" } })
      .then(function(r){ return r.json(); }).then(function(j){
        momSet = (j.products || []).map(function(x){ return String(x.product_no); });
        try { sessionStorage.setItem("dk_momset", JSON.stringify({ t: Date.now(), n: momSet })); } catch(e){}
        cb();
      }).catch(function(){ momSet = []; cb(); });
  }
  function isMom(){ return !!(momSet && momSet.indexOf(pno()) >= 0); }

  /* ---------- ① 마이쇼핑 아이 정보 ---------- */
  var INP = "padding:10px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;width:100%;box-sizing:border-box;background:#fff;margin-top:4px";
  function kidRow(k, i){
    k = k || {};
    return "<div class='dkk-row' style='position:relative;margin-top:12px;padding:14px;border:1px solid #ece6fb;border-radius:12px;background:#fff'>" +
      "<div style='font-size:13px;font-weight:800;color:#6a3fc8'>아이 " + (i + 1) + "</div>" +
      "<button type='button' class='dkk-del' style='position:absolute;right:10px;top:10px;border:0;background:none;font-size:13px;color:#aaa;cursor:pointer'>삭제 ✕</button>" +
      "<div class='dkk-g' style='display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-top:8px'>" +
        "<label style='font-size:12px;color:#555'>이름(선택)<input class='dkk-n' style='" + INP + "' placeholder='예: 하린' value='" + esc(k.name) + "'></label>" +
        "<label style='font-size:12px;color:#555'>성별<select class='dkk-s' style='" + INP + "'><option value='g'" + (k.sex === "b" ? "" : " selected") + ">여아</option><option value='b'" + (k.sex === "b" ? " selected" : "") + ">남아</option></select></label>" +
        "<label style='font-size:12px;color:#555'>태어난 달<input class='dkk-b' type='month' style='" + INP + "' value='" + esc(k.birth) + "'></label>" +
        "<label style='font-size:12px;color:#555'>키(cm)<input class='dkk-h' type='number' inputmode='decimal' style='" + INP + "' value='" + (k.h || "") + "'></label>" +
        "<label style='font-size:12px;color:#555'>몸무게(kg)<input class='dkk-w' type='number' inputmode='decimal' style='" + INP + "' value='" + (k.w || "") + "'></label>" +
      "</div></div>";
  }

  /* ---------- ⑲ 마이페이지 바잇미식 위 칸 + 멤버십 창 (2026-11-14 시온님) ---------- */
  var MS_G = [
    { k: "basic", n: "기본회원", c: "B", bg: "#fff", fg: "#9a9a9a", bd: "#cfcfcf", cond: "직전 6개월 구매금액 10만원 미만", save: 1, link: 3 },
    { k: "dakku", n: "다꾸회원", c: "D", bg: "#ede6ff", fg: "#6a3fc8", bd: "#c9b6f5", cond: "직전 6개월 구매금액 10만원 이상 30만원 미만", save: 2, link: 5 },
    { k: "vip", n: "VIP", c: "V", bg: "#7b3fe4", fg: "#fff", bd: "#7b3fe4", cond: "직전 6개월 구매금액 30만원 이상 50만원 미만", save: 3, link: 7 },
    { k: "vvip", n: "VVIP", c: "VV", bg: "#1d1235", fg: "#ffd86b", bd: "#1d1235", cond: "직전 6개월 구매금액 50만원 이상", save: 5, link: 10 }
  ];
  var MS_P = { k: "priv", c: "💜", bg: "#faf8ff", fg: "#6a3fc8", bd: "#e2dcf3", save: 1, link: 10, priv: 1 };
  function msOf(name){
    name = (name || "").replace(/\s/g, "");
    if (/엘리프/.test(name)) return { k: "elif", n: "엘리프회원", c: "🏡", bg: "#fff8e6", fg: "#b7791f", bd: "#f3d08a", cond: "엘리프 의왕역 이웃 회원 · 배송비 무료 · 직접 전달", save: 1, link: 3, priv: 1 };  /* 2026-12-11 시온님 */
    if (/가족|지인/.test(name)) { var p = {}; for (var k in MS_P) p[k] = MS_P[k]; p.n = /가족/.test(name) ? "가족" : "지인"; return p; }
    if (/VVIP|평생/.test(name)) return MS_G[3];
    if (/VIP|우수/.test(name)) return MS_G[2];
    if (/다꾸/.test(name)) return MS_G[1];
    if (/기본|일반/.test(name)) return MS_G[0];
    return null;
  }
  function msBadge(g, sz){
    sz = sz || 64;
    if (!g) return "<span style='flex:0 0 " + sz + "px;width:" + sz + "px;height:" + sz + "px;border-radius:50%;border:3px solid #e2dcf3;background:#faf8ff;display:inline-flex;align-items:center;justify-content:center;color:#6a3fc8;font-weight:800;font-size:" + Math.round(sz * .34) + "px'>💜</span>";
    return "<span style='flex:0 0 " + sz + "px;width:" + sz + "px;height:" + sz + "px;border-radius:50%;border:3px solid " + g.bd + ";background:" + g.bg + ";display:inline-flex;align-items:center;justify-content:center;color:" + g.fg + ";font-weight:800;font-size:" + Math.round(sz * (g.c.length > 1 ? .3 : .4)) + "px;box-sizing:border-box'>" + g.c + "</span>";
  }
  function msSheet(cur){
    var old = document.getElementById("dk-ms"); if (old) old.remove();
    var g = msOf(cur), box = "background:#f4f4f6;border-radius:10px;padding:14px 10px;text-align:center;font-size:14px;color:#333;line-height:1.45";
    var cards = "";
    for (var i = 0; i < MS_G.length; i++) {
      var x = MS_G[i], me = g && g.k === x.k;
      if (x.k === "basic") continue; /* 2026-11-20 시온님 "등급별혜택 기본회원은 못보게" */
      cards += "<div style='border:" + (me ? "2px solid #6a3fc8" : "1px solid #e5e5e5") + ";border-radius:14px;padding:18px 16px;margin:0 0 14px;background:#fff'>" +
        "<div style='display:flex;align-items:center;gap:14px'>" + msBadge(x, 48) + "<div style='min-width:0'><div style='font-size:18px;font-weight:800;color:#222'>" + x.n + (me ? " <span style='font-size:11px;font-weight:700;color:#fff;background:#6a3fc8;border-radius:20px;padding:2px 8px;vertical-align:3px'>지금 내 등급</span>" : "") + "</div><div style='margin-top:3px;font-size:13px;color:#666'>" + x.cond + "</div></div></div>" +
        "<div style='display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px'>" +
          "<div style='" + box + "'>결제 시 <b>" + x.save + "%</b> 적립</div>" +
          "<div style='" + box + "'>수익 링크 <b>" + x.link + "%</b> 적립</div>" +
          "<div style='" + box + ";grid-column:1/3'>5만원 이상 구매 시 무료배송</div>" +
        "</div></div>";
    }
    var w = document.createElement("div"); w.id = "dk-ms";
    w.style.cssText = "position:fixed;inset:0;z-index:100000;background:#fff;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:inherit";
    w.innerHTML = "<div style='position:sticky;top:0;background:#fff;display:flex;align-items:center;height:56px;border-bottom:1px solid #f0f0f0;z-index:1'><button type='button' id='dk-ms-x' aria-label='뒤로' style='width:56px;height:56px;border:0;background:none;font-size:26px;color:#222;cursor:pointer'>‹</button><div style='flex:1;text-align:center;font-size:18px;font-weight:800;margin-right:56px'>멤버십</div></div>" +
      "<div style='max-width:640px;margin:0 auto;padding:0 18px 40px;box-sizing:border-box'>" +
        "<div style='text-align:center;padding:30px 0 26px'>" + msBadge(g, 76).replace("display:inline-flex", "display:inline-flex;margin:0 auto") +
          "<div style='margin-top:12px;font-size:24px;font-weight:800;color:#333'>" + esc(cur || "") + "</div>" +
          (g && g.priv ? "<div style='margin:14px auto 0;max-width:340px;display:grid;grid-template-columns:1fr 1fr;gap:8px'><div style='" + box + "'>결제 시 <b>" + g.save + "%</b> 적립</div><div style='" + box + "'>수익 링크 <b>" + g.link + "%</b> 적립</div></div>" : "") +
          "<div style='margin-top:10px;font-size:13px;color:#888;line-height:1.6'>※ 등급은 직전 6개월 구매금액으로 매월 1일에 정해져요.<br>배송 완료된 주문만, 취소·반품 금액은 빼고 계산해요.</div></div>" +
        "<div style='height:10px;background:#f4f4f6;margin:0 -18px'></div>" +
        "<div style='text-align:center;padding:28px 0 6px'><div style='font-size:24px;font-weight:800;color:#222'>Membership</div><div style='margin-top:6px;font-size:14px;color:#888'>등급에 따라 적립금과 수익 링크 혜택이 달라져요!</div></div>" +
        "<div style='text-align:center;font-size:18px;font-weight:800;color:#333;margin:22px 0 16px'>등급별 혜택안내</div>" + cards +
        "<div style='margin:24px -18px 0;background:#f4f4f6;padding:22px 18px;font-size:13px;color:#555;line-height:1.8'><div style='font-size:16px;font-weight:800;color:#222;margin-bottom:6px'>유의사항</div>" +
          "- 직전 6개월 누적 실결제금액 기준으로 매월 1일 회원등급이 정해져요.<br>" +
          "- 실결제금액은 배송 완료된 주문에서 쿠폰·적립금·배송비를 뺀 금액이에요. 취소·반품 금액은 빼요.<br>" +
          "- 적립금은 배송 완료 후 들어오고, 현금으로 바꾸거나 다른 사람에게 줄 수 없어요.<br>" +
          "- 수익 링크 적립은 다꾸파트너스에서 내 링크로 친구가 구매했을 때 받아요(본인 구매 제외).<br>" +
          "- 회원등급별 혜택과 기준은 바뀔 수 있고, 바뀌면 미리 알려 드려요.</div>" +
      "</div>";
    document.body.appendChild(w);
    var bodyOv = document.body.style.overflow; document.body.style.overflow = "hidden";
    function close(){ w.remove(); document.body.style.overflow = bodyOv; if (location.hash === "#membership") history.replaceState(null, "", location.pathname + location.search); }
    document.getElementById("dk-ms-x").onclick = close;
  }
  function myTop(){
    if (!/myshop.index/.test(location.pathname) || document.getElementById("dk-my")) return;
    var ben = document.querySelector(".section.benefit"); if (!ben) return;
    var nameEl = ben.querySelector(".txtEm1"), grpEl = ben.querySelector(".user__data span");
    var nm = nameEl ? nameEl.textContent.replace(/안녕하세요\.?\s*/, "").replace(/\s*님!?\s*$/, "").trim() : "";
    var grp = grpEl ? grpEl.textContent.trim() : "";
    // 2026-11-15: 카페24 혜택 칸은 늦게 채워짐(처음엔 이름 *****·숫자 빈칸) → 채워질 때까지 최대 8초 기다림
    var notReady = !nm || /^[*＊\s]+$/.test(nm) || !grp || [].some.call(ben.querySelectorAll("li .data"), function(d){ return !d.textContent.trim(); });
    if (notReady && (myTop.n = (myTop.n || 0) + 1) < 20) { setTimeout(myTop, 400); return; }
    if (/^[*＊\s]+$/.test(nm)) { try { nm = (JSON.parse(sessionStorage.getItem("dk_me") || "{}").n) || "회원"; } catch(e){ nm = ""; } }
    if (!nm && !grp) return;
    var lis = ben.querySelectorAll("li"), mil = "0", cp = "0", ord = "0원";
    for (var i = 0; i < lis.length; i++) {
      var a = lis[i].querySelector("a"), d = lis[i].querySelector(".data"); if (!a || !d) continue;
      var h = a.getAttribute("href") || "";
      if (/mileage/.test(h)) mil = d.textContent.trim().replace(/원$/, "");
      else if (/coupon/.test(h)) cp = d.textContent.trim().replace(/개$/, "");
      else if (/order/.test(h)) ord = d.textContent.trim().replace(/\(.*\)/, "");
    }
    var g = msOf(grp);
    var t = document.querySelector("#contents .titleArea"); if (t) t.style.display = "none";
    /* 2026-11-15: 위에 남던 뒤로가기 ‹ 버튼이 초대 카드와 겹쳐서 숨김 */
    [].forEach.call(document.querySelectorAll("#contents .titleArea, #contents [onclick*='history'], #contents a[href*='history.'], #contents .btnBack, #contents .btn_back"), function(e){ if (!ben.contains(e)) e.style.display = "none"; });
    ben.style.display = "none";
    var ic = function(p){ return "<svg width='40' height='40' viewBox='0 0 24 24' fill='none' stroke='#222' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'>" + p + "</svg>"; };
    var row = function(t, u){ return "<a href='" + u + "' style='display:flex;align-items:center;justify-content:space-between;padding:18px 18px;border-bottom:1px solid #eee;color:#222;text-decoration:none;font-size:14px'>" + t + "<span style='color:#aaa;font-size:17px'>›</span></a>"; };
    var stat = function(t, v, u){ return "<a href='" + u + "' style='flex:1;text-align:center;padding:18px 0;color:#333;text-decoration:none;border-right:1px solid #eee'><div style='font-size:12.5px;color:#555'>" + t + "</div><div style='margin-top:6px;font-size:18px;font-weight:800;color:#6a3fc8'>" + esc(v) + "</div></a>"; };
    var w = document.createElement("div"); w.id = "dk-my";
    w.style.cssText = "max-width:720px;margin:0 auto 10px;font-family:inherit;box-sizing:border-box";
    w.innerHTML =
      "<div style='display:flex;align-items:center;gap:14px;padding:16px 18px 20px'>" + msBadge(g, 64) +
        "<div style='flex:1;min-width:0'><div style='font-size:17px;font-weight:800;color:#222'>" + esc(nm || "회원") + "</div>" +
        "<a href='#membership' id='dk-my-ms' style='display:inline-block;margin-top:4px;font-size:13px;color:#6a3fc8;font-weight:700;text-decoration:none'>" + esc(grp) + " <span style='color:#888;font-weight:500'>등급혜택보기 ›</span></a>" +
        (g && g.priv ? "<div style='margin-top:4px;font-size:12px;color:#555'>수익 링크 <b style='color:#6a3fc8'>" + g.link + "%</b> 적립 · 결제 시 " + g.save + "% 적립</div>" : "") + "</div>" +
        "<a href='/member/modify.html' aria-label='회원정보 수정' style='flex:0 0 auto;color:#888;text-decoration:none'><svg width='30' height='30' viewBox='0 0 24 24' fill='none' stroke='#888' stroke-width='1.5'><circle cx='12' cy='12' r='3'/><path d='M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'/></svg></a></div>" +
      "<div style='display:flex;border-bottom:10px solid #f4f4f6'>" + stat("보유쿠폰", cp, "/myshop/coupon/coupon.html") + stat("적립금", mil, "/myshop/mileage/historyList.html") + stat("총주문", ord, "/myshop/order/list.html").replace("border-right:1px solid #eee", "") + "</div>" +
      "<div style='display:flex;border-bottom:10px solid #f4f4f6'>" +
        "<a href='/myshop/order/list.html' style='flex:1;text-align:center;padding:16px 0;color:#222;text-decoration:none;border-right:1px solid #eee'>" + ic("<path d='M1 7h13v9H1zM14 10h4l3 3v3h-7'/><circle cx='5.5' cy='17.5' r='1.8'/><circle cx='17.5' cy='17.5' r='1.8'/>") + "<div style='margin-top:8px;font-size:13px'>주문/배송</div></a>" +
        "<a href='https://partners.dagguu.com/#/dp' style='flex:1;text-align:center;padding:16px 0;color:#222;text-decoration:none;border-right:1px solid #eee'>" + ic("<circle cx='12' cy='9' r='6'/><path d='M12 6l1 2.2 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3zM8 14l-2 7 4-2 2 3 1-6M16 14l2 7-4-2'/>") + "<div style='margin-top:8px;font-size:13px'>수익 링크</div></a>" +
        "<a href='/myshop/board_list.html' style='flex:1;text-align:center;padding:16px 0;color:#222;text-decoration:none'>" + ic("<path d='M4 4h16v12H9l-5 4z'/><path d='M8 8h8M8 12h5'/>") + "<div style='margin-top:8px;font-size:13px'>리뷰</div></a></div>" +
      "<a href='/product/coffee.html' style='display:block;position:relative;overflow:hidden;background:linear-gradient(90deg,#f3ecff,#ffe3f1);padding:14px 18px;text-decoration:none'>" +
        "<div style='font-size:12px;font-weight:700;color:#c2408a'>@dagguu.kids 태그하면</div><div style='margin-top:4px;font-size:15px;font-weight:800;color:#6a3fc8'>0원체험단 커피 받기! ›</div>" +
        "<span style='position:absolute;right:16px;top:50%;transform:translateY(-50%);font-size:28px'>☕</span></a>" +
      "<a href='#dk-invite' id='dk-my-inv' style='display:flex;align-items:center;gap:12px;margin:14px;padding:14px;border:1px solid #e6dbff;border-radius:14px;background:#f7f2ff;text-decoration:none;color:#222'>" +
        "<span style='flex:0 0 44px;height:44px;border-radius:10px;background:#6a3fc8;color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px'>🎁</span>" +
        "<span style='flex:1;min-width:0'><b style='display:block;font-size:13px'>친구 초대하고 1,000원 적립</b><span style='font-size:12px;color:#777'>친구도 나도 적립금 1,000원씩 받아요!</span></span>" +
        "<span style='flex:0 0 auto;background:#6a3fc8;color:#fff;font-size:12px;font-weight:700;border-radius:8px;padding:8px 12px'>초대하기</span></a>" +
      row("관심상품", "/myshop/wish_list.html") + row("쿠폰내역", "/myshop/coupon/coupon.html") + row("적립금 내역", "/myshop/mileage/historyList.html") + row("배송 주소록", "/myshop/addr/list.html") +
      "<div style='height:10px;background:#f4f4f6'></div>";
    ben.parentNode.insertBefore(w, ben);
    document.getElementById("dk-my-ms").onclick = function(e){ e.preventDefault(); msSheet(grp); };
    document.getElementById("dk-my-inv").onclick = function(e){ var iv = document.getElementById("dk-invite") || document.querySelector(".myshop_recommender"); if (iv) { e.preventDefault(); iv.scrollIntoView({ behavior: "smooth", block: "center" }); } };
    if (location.hash === "#membership") msSheet(grp);
  }
  /* 2026-11-19 시온님 "저장하러 가기 누르면 안 떠": 마이페이지는 로그인해야 열려서 손님은 로그인 화면으로 갔음 → 상품 화면에서 바로 아래 창으로 입력(이 기기에만 저장) */
  function kidSheet(){
    var old = document.getElementById("dk-kidsheet"); if (old) old.remove();
    var kb = document.getElementById("dk-kidbox"); if (kb) kb.remove();
    var w = document.createElement("div"); w.id = "dk-kidsheet";
    w.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center";
    w.innerHTML = "<div style='position:relative;width:100%;max-width:720px;max-height:88vh;overflow:auto;background:#fff;border-radius:20px 20px 0 0;-webkit-overflow-scrolling:touch'><button type='button' id='dk-ks-x' aria-label='닫기' style='position:absolute;top:10px;right:12px;z-index:2;width:36px;height:36px;border:0;background:none;font-size:22px;color:#888;cursor:pointer'>✕</button><div id='dk-ks-in'></div></div>";
    document.body.appendChild(w);
    var ov = document.body.style.overflow; document.body.style.overflow = "hidden";
    function close(){ w.remove(); document.body.style.overflow = ov; try { recLine(); } catch(e){} }
    document.getElementById("dk-ks-x").onclick = close;
    w.onclick = function(e){ if (e.target === w) close(); };
    mypage(document.getElementById("dk-ks-in"), close);
  }
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a[href*='#dk-kid']"); if (!a || /myshop.index/.test(location.pathname)) return;
    e.preventDefault(); kidSheet();
  }, true);
  function mypage(sheet, onSaved){
    if (!sheet && (!/myshop.index/.test(location.pathname) || document.getElementById("dk-kidbox"))) return;
    var host = sheet || document.querySelector(".section.benefit") || document.querySelector("#contents");
    if (!host) return;
    if (!document.getElementById("dk-kb-css")) { var kst = document.createElement("style"); kst.id = "dk-kb-css";  /* 2026-11-14 시온님 "네모칸이 삐뚤빼뚤": 카페24 기본 label·input 여백 무시, 2칸 격자 고정 */
      kst.textContent = "#dk-kidbox .dkk-g{display:grid!important;grid-template-columns:1fr 1fr!important;gap:12px 10px!important}" +
        "#dk-kidbox label{display:block!important;margin:0!important;padding:0!important;min-width:0!important;width:auto!important;float:none!important;text-indent:0!important;font-size:12px;color:#555}" +
        "#dk-kidbox label input,#dk-kidbox label select{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;height:44px!important;margin:4px 0 0!important;padding:0 12px!important;line-height:44px!important;border:1px solid #ddd!important;border-radius:8px!important;background:#fff!important;font-size:16px!important;color:#222!important;box-sizing:border-box!important;-webkit-appearance:none;appearance:none;float:none!important}" +
        "#dk-kidbox label select{background-image:linear-gradient(45deg,transparent 50%,#888 50%),linear-gradient(135deg,#888 50%,transparent 50%)!important;background-position:calc(100% - 18px) 19px,calc(100% - 13px) 19px!important;background-size:5px 5px!important;background-repeat:no-repeat!important;padding-right:30px!important}" +
        "#dk-kidbox input[type=month]::-webkit-date-and-time-value{text-align:left}";
      document.head.appendChild(kst); }
    var d = document.createElement("div"); d.id = "dk-kidbox";
    d.style.cssText = "max-width:720px;margin:20px auto;padding:20px;border:1px solid #eee;border-radius:16px;background:#faf8ff;font-family:inherit;box-sizing:border-box";
    if (sheet) { d.style.margin = "0"; d.style.border = "0"; d.style.borderRadius = "20px 20px 0 0"; sheet.appendChild(d); } else host.parentNode.insertBefore(d, host.nextSibling);
    function draw(list){
      var h = "<div style='font-size:16px;font-weight:800;color:#222'>👶 우리 아이 · 엄마 사이즈</div>" +
        "<div style='margin-top:4px;font-size:12px;color:#888;line-height:1.5'>저장해 두면 상품마다 추천 사이즈를 알려 드리고 사이즈 옵션을 미리 골라 드려요. (이 기기에만 저장돼요)</div><div class='dkk-list'>";
      for (var i = 0; i < list.length; i++) h += kidRow(list[i], i);
      var mm = momInfo() || {};
      var tops = "<option value=''>모름</option>"; for (var t = 0; t < MS.length; t++) tops += "<option value='" + MS[t][0] + "'" + (mm.top === MS[t][0] ? " selected" : "") + ">" + MS[t][0] + " (" + MS[t][1] + ")</option>";
      var momBox = "<div style='margin-top:18px;padding:14px;border:1px solid #ece6fb;border-radius:12px;background:#fff'><div style='font-size:13px;font-weight:800;color:#6a3fc8'>👩 엄마 사이즈</div>" +
        "<div class='dkk-g' style='display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-top:8px'>" +
        "<label style='font-size:12px;color:#555'>키(cm)<input id='dkm-h' type='number' inputmode='decimal' style='" + INP + "' value='" + (mm.h || "") + "'></label>" +
        "<label style='font-size:12px;color:#555'>몸무게(kg)<input id='dkm-w' type='number' inputmode='decimal' style='" + INP + "' value='" + (mm.w || "") + "'></label>" +
        "<label style='font-size:12px;color:#555'>평소 상의 사이즈<select id='dkm-t' style='" + INP + "'>" + tops + "</select></label>" +
        "</div></div>";
      h += "</div><button type='button' id='dkk-add' style='margin-top:12px;width:100%;padding:12px 0;border:1px dashed #b9a5ec;border-radius:12px;background:#fff;color:#6a3fc8;font-size:14px;font-weight:800;cursor:pointer'>＋ 아이 추가</button>" +
        momBox + "<div style='margin-top:14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap'><button type='button' id='dkk-save' style='padding:12px 26px;border:0;border-radius:10px;background:#6a3fc8;color:#fff;font-size:14px;font-weight:800;cursor:pointer'>저장하기</button><span id='dkk-msg' style='font-size:13px;color:#6a3fc8'></span></div>";
      d.innerHTML = h;
      var dels = d.querySelectorAll(".dkk-del");
      for (var j = 0; j < dels.length; j++) (function(n){ dels[n].onclick = function(){ var c = read(); c.splice(n, 1); if (!c.length) c.push({}); draw(c); }; })(j);
      document.getElementById("dkk-add").onclick = function(){ var c = read(); c.push({}); draw(c); };
      document.getElementById("dkk-save").onclick = function(){
        var c = read().filter(function(k){ return k.h || k.w || k.birth; });
        var mo = { h: parseFloat(document.getElementById("dkm-h").value) || 0, w: parseFloat(document.getElementById("dkm-w").value) || 0, top: document.getElementById("dkm-t").value };
        try { if (mo.h || mo.w || mo.top) localStorage.setItem("dk_mom", JSON.stringify(mo)); else localStorage.removeItem("dk_mom"); } catch(e){}
        try { localStorage.setItem("dk_kids", JSON.stringify(c)); localStorage.removeItem("dk_kid"); if (idx() >= c.length) localStorage.setItem("dk_kid_i", "0"); } catch(e){}
        var ok = c.length || mo.h || mo.w || mo.top;
        document.getElementById("dkk-msg").textContent = ok ? (onSaved ? "저장했어요 💜" : "저장했어요 💜 상품 화면에서 추천 사이즈가 보여요") : "키·몸무게·태어난 달 중 하나는 넣어 주세요";
        if (ok && onSaved) setTimeout(onSaved, 600);
      };
    }
    function read(){
      var rows = d.querySelectorAll(".dkk-row"), out = [];
      for (var i = 0; i < rows.length; i++) {
        var q = function(c){ return rows[i].querySelector(c).value; };
        out.push({ name: q(".dkk-n").trim().slice(0, 10), sex: q(".dkk-s"), birth: q(".dkk-b"), h: parseFloat(q(".dkk-h")) || 0, w: parseFloat(q(".dkk-w")) || 0 });
      }
      return out;
    }
    var start = kids(); if (!start.length) start = [{}];
    draw(start);
    if (!sheet && location.hash === "#dk-kid") d.scrollIntoView({ block: "center" });
  }

  /* ---------- ② 추천 사이즈 ---------- */
  var SALE_RE = /^\s*\(세일\)\s*/;  /* 2026-12-30 세일 상품 이름 앞 "(세일)" — 브랜드 읽을 때 뗌 */
  function brandT(){
    var nm = ((document.querySelector('meta[property="og:title"]') || {}).content || document.title || "").split(" - ")[0].replace(/^다꾸키즈 [|] /, "").replace(SALE_RE, "");
    var b = nm.split(" ")[0];
    if (KG[b + "|니트"] && nm.indexOf("니트") >= 0) return KG[b + "|니트"];
    return KG[b] || null;
  }
  function recGeneric(k){
    var h = k.h, m = months(k);
    if (!h && m) { var a = m / 12, t = AVG[k.sex === "b" ? "b" : "g"], i = Math.min(Math.floor(a), t.length - 2); h = t[i] + (t[i + 1] - t[i]) * (Math.min(a, t.length - 1) - i); }
    var bi = -1;
    if (h) { for (var j = 0; j < S.length; j++) if (h <= S[j][4]) { bi = j; break; } if (bi < 0) bi = S.length - 1; var r = (h - S[bi][3]) / (S[bi][4] - S[bi][3]); if (r >= 0.5) bi = Math.min(bi + 1, S.length - 1); }
    if (k.w) { var wi = S.length - 1; for (var q = 0; q < S.length; q++) if (k.w <= S[q][5]) { wi = q; break; } if (wi > bi) bi = bi < 0 ? wi : Math.min(wi, bi + 1); }
    return bi;
  }
  function sizeOf(t){ var m = t.split(" (")[0].split("-"); return m[m.length - 1].trim(); }
  /* 2026-11-18 시온님: 브랜드 사이즈표(키·몸무게)와 모델 착용(model_specs)으로 고르기.
     ① 모델과 키 3cm·몸무게 1.5kg 안이면 그 모델 사이즈 ② 키 사이즈와 몸무게 사이즈가 같으면 그것
     ③ 몸무게가 더 크면 큰 쪽 ④ 몸무게가 더 작으면 키가 그 구간 아래쪽 절반일 때만 작은 쪽(크리스 102cm 16kg = S, 나율이 98cm 14kg = S) */
  var BT = null, MSP = null, recWhy = "", recUp = "";
  function brandName(){
    var nm = ((document.querySelector('meta[property="og:title"]') || {}).content || document.title || "").split(" - ")[0].replace(/^다꾸키즈 [|] /, "").replace(SALE_RE, "");
    return (nm.split(" ")[0] || "").replace(/con$/i, "");
  }
  function loadBT(){
    if (BT) return; BT = {}; MSP = {};
    var d = new Date().toISOString().slice(0, 10);
    fetch("https://www.dagguu.com/kids/brand_size_tbl.json?d=" + d).then(function(r){ return r.json(); }).then(function(j){ BT = j || {}; try { recLine(); } catch(e){} }).catch(function(){});
    fetch("https://www.dagguu.com/kids/model_specs.json?d=" + d).then(function(r){ return r.json(); }).then(function(j){ MSP = (j && j.b) || {}; try { recLine(); } catch(e){} }).catch(function(){});
  }
  function rng(t){ var m = String(t || "").match(/[0-9.]+/g); if (!m) return null; return [parseFloat(m[0]), parseFloat(m[m.length - 1])]; }
  function pickBrand(k, opts){
    recWhy = ""; recUp = "";
    var b = brandName(); if (!b) return null;
    var ms = (MSP || {})[b];
    if (ms && ms.r && k.h && k.w) {
      for (var i = 0; i < ms.r.length; i++) {
        var r = ms.r[i], mh = parseFloat(r[0]), mw = parseFloat(r[1]);
        if (mh && mw && Math.abs(mh - k.h) <= 3 && Math.abs(mw - k.w) <= 1.5 && opts.indexOf(r[3]) >= 0) { recWhy = "모델" + (r[4] ? " " + r[4] : "") + "(" + r[0] + "·" + r[1] + ")이 " + r[3] + " 착용"; return r[3]; }
      }
    }
    var tb = (BT || {})[b]; if (!tb || !tb.t || !(k.h || k.w)) return null;
    var rows = null;
    for (var a = 0; a < tb.t.length; a++) { var hd = (tb.t[a][1] || []).join(","); if (hd.indexOf("키") >= 0 && hd.indexOf("몸무게") >= 0) { rows = tb.t[a]; break; } }
    if (!rows) return null;
    var hc = rows[1].indexOf("키"), wc = rows[1].indexOf("몸무게"), L = [];
    rows[2].forEach(function(x){ if (opts.indexOf(x[0]) >= 0) L.push({ s: x[0], h: rng(x[hc]), w: rng(x[wc]) }); });
    if (!L.length) return null;
    function idxBy(v, key){ if (!v) return -1; for (var q = 0; q < L.length; q++) if (L[q][key] && v <= L[q][key][1]) return q; return L.length - 1; }
    var hi = idxBy(k.h, "h"), wi = idxBy(k.w, "w"), bi;
    if (hi < 0) bi = wi; else if (wi < 0 || wi === hi) bi = hi;
    else if (wi > hi) bi = wi;
    else { var hr = L[hi].h; bi = (hr && k.h < (hr[0] + hr[1]) / 2) ? hi - 1 : hi; }
    if (bi < 0) return null;
    recWhy = b + " 사이즈표 기준";
    if (bi + 1 < L.length && /패딩|점퍼|아노락|자켓|재킷|코트|집업|플리스|후리스|조끼|베스트/.test(document.title)) recUp = L[bi + 1].s;
    return L[bi].s;
  }
  function pick(k, opts){
    loadBT();
    var pb = pickBrand(k, opts); if (pb) return pb;
    var T = brandT();
    if (T && k.w) {
      var best = null, bk = 999;
      for (var i = 0; i < opts.length; i++) { var u = T[opts[i]]; if (u && u >= k.w && u < bk) { bk = u; best = opts[i]; } }
      if (best) return best;
    }
    var gi = recGeneric(k); if (gi < 0) return null;
    var names = [S[gi][0], S[gi][1], S[gi][2]];
    for (var x = 0; x < opts.length; x++) if (names.indexOf(opts[x]) >= 0) return opts[x];
    return null;
  }
  function sizeSelect(){
    var ss = document.querySelectorAll("select[option_title]");
    for (var i = 0; i < ss.length; i++) if (/사이즈|size|호/i.test(ss[i].getAttribute("option_title") || "")) return ss[i];
    return null;
  }
  function recLine(){
    var area = document.getElementById("orderFixArea"); if (!area) return;
    var line = document.getElementById("dk-rec");
    if (!line) { line = document.createElement("div"); line.id = "dk-rec"; line.style.cssText = "margin:10px 0;padding:11px 14px;border-radius:10px;background:#f6f2ff;font-size:13px;color:#333;line-height:1.6"; var an = document.getElementById("totalProducts") || document.querySelector(".infoArea .productAction") || area; an.parentNode.insertBefore(line, an); }
    if (momSet === null) { loadMom(recLine); return; }
    if (isMom()) { momLine(line); return; }
    var all = kids(), k = kid();
    if (!k) { line.innerHTML = "👶 아이 키·몸무게를 저장하면 추천 사이즈를 알려 드려요 <a href='/myshop/index.html#dk-kid' style='color:#6a3fc8;font-weight:800;text-decoration:underline'>저장하러 가기 ›</a>"; return; }
    var s = sizeSelect(), opts = [];
    if (s) for (var i = 0; i < s.options.length; i++) { var v = s.options[i].value; if (v && v.charAt(0) !== "*") opts.push(sizeOf(s.options[i].textContent)); }
    var rec = opts.length ? pick(k, opts) : null;
    var chips = "";
    if (all.length > 1) {
      var cur = Math.min(idx(), all.length - 1);
      for (var c = 0; c < all.length; c++) chips += "<a href='#none' data-dkk='" + c + "' style='display:inline-block;margin:0 6px 6px 0;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;text-decoration:none;" + (c === cur ? "background:#6a3fc8;color:#fff" : "background:#fff;color:#6a3fc8;border:1px solid #d9cdf7") + "'>" + esc(all[c].name || "아이 " + (c + 1)) + "</a>";
      chips = "<div>" + chips + "</div>";
    }
    var who = esc(k.name || "우리 아이") + " (" + [k.h ? k.h + "cm" : "", k.w ? k.w + "kg" : "", months(k) ? ageTxt(months(k)) : ""].filter(Boolean).join(" · ") + ")";
    line.innerHTML = chips + "👶 " + who + " 추천 사이즈 " + (rec ? "<b style='color:#6a3fc8;font-size:15px'>" + rec + "</b>" : (opts.length ? "<b>맞는 사이즈 없음</b> · 사이즈표를 확인해 주세요" : "<span style='color:#888'>· 색상을 고르면 알려 드려요</span>")) +
      (rec && recWhy ? "<div style='font-size:12px;color:#888'>" + esc(recWhy) + (recUp ? " · 겨울 아우터를 오래 입히려면 " + esc(recUp) : "") + "</div>" : "") +
      " <a href='/myshop/index.html#dk-kid' style='margin-left:6px;font-size:12px;color:#999;text-decoration:underline'>바꾸기</a>";
    var cs = line.querySelectorAll("a[data-dkk]");
    for (var z = 0; z < cs.length; z++) cs[z].onclick = function(e){ e.preventDefault(); try { localStorage.setItem("dk_kid_i", this.getAttribute("data-dkk")); } catch(x){} recLine(); };
    if (s && rec && s.value.charAt(0) === "*" && s.getAttribute("data-dkauto") !== s.options.length + ":" + rec) {
      s.setAttribute("data-dkauto", s.options.length + ":" + rec);
      for (var j = 0; j < s.options.length; j++) if (sizeOf(s.options[j].textContent) === rec) {
        s.value = s.options[j].value;
        if (window.jQuery) jQuery(s).trigger("change"); else s.dispatchEvent(new Event("change", { bubbles: true }));
        break;
      }
    }
  }

  function autoPick(s, rec){
    if (!s || !rec || s.value.charAt(0) !== "*" || s.getAttribute("data-dkauto") === s.options.length + ":" + rec) return;
    s.setAttribute("data-dkauto", s.options.length + ":" + rec);
    for (var j = 0; j < s.options.length; j++) if (sizeOf(s.options[j].textContent) === rec) {
      s.value = s.options[j].value;
      if (window.jQuery) jQuery(s).trigger("change"); else s.dispatchEvent(new Event("change", { bubbles: true }));
      break;
    }
  }
  function momLine(line){
    var m = momInfo();
    if (!m) { line.innerHTML = "👩 엄마 키·몸무게·평소 사이즈를 저장하면 추천 사이즈를 알려 드려요 <a href='/myshop/index.html#dk-kid' style='color:#6a3fc8;font-weight:800;text-decoration:underline'>저장하러 가기 ›</a>"; return; }
    var s = sizeSelect(), opts = [];
    if (s) for (var i = 0; i < s.options.length; i++) { var v = s.options[i].value; if (v && v.charAt(0) !== "*") opts.push(sizeOf(s.options[i].textContent)); }
    var rec = opts.length ? momPick(m, opts) : null;
    var who = "엄마 (" + [m.h ? m.h + "cm" : "", m.w ? m.w + "kg" : "", m.top ? "평소 " + m.top : ""].filter(Boolean).join(" · ") + ")";
    line.innerHTML = "👩 " + who + " 추천 사이즈 " + (rec ? "<b style='color:#6a3fc8;font-size:15px'>" + rec + "</b>" : (opts.length ? "<b>맞는 사이즈 없음</b> · 상세 실측을 확인해 주세요" : "<span style='color:#888'>· 색상을 고르면 알려 드려요</span>")) +
      " <a href='/myshop/index.html#dk-kid' style='margin-left:6px;font-size:12px;color:#999;text-decoration:underline'>바꾸기</a>";
    autoPick(s, rec);
  }

  /* ---------- 공구 상품 (2026-12-13 시온님 "공구상품은 적립금, 수익공유, 쿠폰 등등 다 빼줘, 판매가 그대로") ----------
     공구 분류(75) 상품은 쿠폰 예상가·적립 말풍선·수익 링크 적립 안내를 붙이지 않음. 목록은 공개 API, 30분 sessionStorage dk_gg75. */
  var GG_KEY = "dk_gg75", ggWait = [];
  function ggList(){ try { var c = JSON.parse(sessionStorage.getItem(GG_KEY) || "null"); if (c && Date.now() - c.t < 1800000) return c.l; } catch(e){} return null; }
  function ggLoad(cb){
    var l = ggList(); if (l) return cb(l);
    ggWait.push(cb); if (ggWait.length > 1) return;
    var out = [], off = 0;
    (function next(){
      fetch("https://dagguu.cafe24api.com/api/v2/products?category=75&limit=100&offset=" + off + "&fields=product_no", { headers: { "X-Cafe24-Client-Id": CID } })
        .then(function(r){ return r.json(); }).then(function(j){
          var p = (j.products || []).map(function(x){ return x.product_no; }); out = out.concat(p);
          if (p.length === 100 && off < 900) { off += 100; return next(); }
          try { sessionStorage.setItem(GG_KEY, JSON.stringify({ t: Date.now(), l: out })); } catch(e){}
          var w = ggWait; ggWait = []; w.forEach(function(f){ try { f(out); } catch(e){} });
        }).catch(function(){ var w = ggWait; ggWait = []; w.forEach(function(f){ try { f([]); } catch(e){} }); });
    })();
  }
  function curNo(){ return (location.search.match(/product_no=([0-9]+)/) || [])[1] || (location.pathname.match(/[/]([0-9]+)[/](category|display)[/]/) || [])[1] || ""; }
  function isGG(no){ var l = ggList(); return !!(l && no && l.indexOf(+no) >= 0); }

  /* ---------- ③ 적립 말풍선 ---------- */
  function grp(){ try { var c = JSON.parse(sessionStorage.getItem("dk_grp") || "null"); return c && c.no ? c.no : 0; } catch(e){ return 0; } }
  function bubble(){
    var act = document.querySelector(".infoArea .productAction"); if (!act) return;
    if (ggList() === null) { ggLoad(function(){ bubble(); }); return; }
    if (isGG(curNo())) { var ob = document.getElementById("dk-pt"); if (ob) ob.remove(); return; }
    var sp = document.getElementById("span_product_price_text"); if (!sp) return;
    var p = parseInt((sp.textContent || "").replace(/[^0-9]/g, ""), 10); if (!p) return;
    var logged = false, as = document.querySelectorAll("a"); for (var i = 0; i < as.length; i++) { var x = (as[i].textContent || "").trim(); if (x === "로그아웃") { logged = true; break; } }
    var g = grp(), html;
    if (logged && R[g]) {
      var price = GP[g] ? Math.floor(p * GP[g] / 10) * 10 : p;
      var nd = document.querySelector(".dk-nsd span:nth-child(2)"); if (!GP[g] && nd) { var q = parseInt(nd.textContent.replace(/[^0-9]/g, ""), 10); if (q) price = q; }
      var pt = Math.floor(price * R[g][0] / 100 / 10) * 10;
      html = "지금 구매하면 <b>" + won(pt) + " 적립!</b> (" + R[g][0] + "%)" + (R[g][1] ? " <span style='font-size:11px;opacity:.85;font-weight:500'>· 3만원 이상 주문 시</span>" : "");
    } else if (!logged) {
      html = "회원가입하고 구매하면 <b>1% 적립!</b>";
    } else return;
    if (!document.getElementById("dk-pt-css")) {
      var st = document.createElement("style"); st.id = "dk-pt-css";
      st.textContent = "@keyframes dkbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}#dk-pt{animation:dkbob 1.6s ease-in-out infinite}";
      document.head.appendChild(st);
    }
    if (getComputedStyle(act).position === "static") act.style.position = "relative";
    if (!act.style.marginTop) act.style.marginTop = "46px";
    var b = document.getElementById("dk-pt");
    if (!b) { b = document.createElement("div"); b.id = "dk-pt"; b.style.cssText = "position:absolute;left:0;top:-44px;z-index:5;white-space:nowrap;padding:8px 14px;border-radius:12px;background:#6a3fc8;color:#fff;font-size:13px;line-height:1.4;box-shadow:0 6px 14px rgba(106,63,200,.3);pointer-events:none"; act.insertBefore(b, act.firstChild); }
    b.innerHTML = html + "<i style='position:absolute;left:24px;bottom:-6px;width:12px;height:12px;background:#6a3fc8;transform:rotate(45deg)'></i>";
  }

  /* ---------- ④ 최저가 보장제 (2026-11-12 시온님: 판가 기준·구매 후 7일·카톡 캡처·차액 환불) ---------- */
  function lowest(){
    var sp = document.getElementById("span_product_price_text"); if (!sp || document.getElementById("dk-low")) return;
    var an = sp.closest("table") || sp.closest(".xans-product-detaildesign") || sp.parentNode; if (!an || !an.parentNode) return;
    var d = document.createElement("div"); d.id = "dk-low";
    d.style.cssText = "margin:12px 0;padding:12px 14px;border:1px solid #e3dbfb;border-radius:12px;background:#fff;font-size:13px;color:#333;line-height:1.6";
    d.innerHTML = "<a href='#none' id='dk-low-t' style='display:flex;justify-content:space-between;align-items:center;text-decoration:none;color:#333'><span>🏷️ <b style='color:#6a3fc8'>최저가 보장제</b> · 더 싼 곳이 있으면 <b>차액 환불</b></span><span style='font-size:12px;color:#999'>자세히 ▾</span></a>" +
      "<div id='dk-low-b' style='display:none;margin-top:8px;padding-top:8px;border-top:1px dashed #e3dbfb;font-size:12.5px;color:#555'>" +
      "다꾸키즈는 최저가 보장제를 운영해요. 같은 상품(같은 브랜드·상품·옵션)을 다른 온라인몰에서 판매가 기준으로 더 싸게 팔고 있으면 차액을 돌려드려요." +
      "<ul style='margin:6px 0 0;padding-left:16px'>" +
      "<li>비교 기준: 판매가 (쿠폰·적립금·카드 할인·배송비, 회원 전용가·품절·중고·해외 상품은 제외)</li>" +
      "<li>보장하지 않는 경우: 판매처가 가격을 잘못 올린 것이 분명한 경우(다른 판매처 대부분보다 크게 낮은 가격 오류), 브랜드·도매처가 정한 판매가를 지키지 않고 낮춰 파는 판매처의 상품, 실제로 주문·배송이 되지 않는 상품, 타임딜·한정 수량 특가, 개인 간 거래</li>" +
      "<li>신청 기간: 구매 후 7일 안</li>" +
      "<li>신청 방법: 카카오톡 채널 <a href='https://pf.kakao.com/_xhihNX' target='_blank' style='color:#6a3fc8;font-weight:700'>다꾸키즈</a>로 주문번호와 다른 몰 상품 화면 캡처 보내기</li>" +
      "<li>돌려드리는 것: 판매가 차액</li></ul></div>";
    an.parentNode.insertBefore(d, an.nextSibling);
    document.getElementById("dk-low-t").onclick = function(e){ e.preventDefault(); var b = document.getElementById("dk-low-b"); b.style.display = b.style.display === "none" ? "block" : "none"; };
  }

  /* ---------- ⑤ 무료배송까지 남은 금액 + 비슷한 상품 (2026-11-12 시온님, 알파업셀 참고·직접 만듦, "AI" 라고 부르지 않음) ---------- */
  var FREE = 50000,  /* 2026-12-11 시온님 다시 5만원 */ CID = "JzTmuiBPItGvZ6KG8g3aPC";
  function num(t){ return parseInt(String(t || "").replace(/[^0-9]/g, ""), 10) || 0; }
  /* 2027-01-01: 판매가 칸에 "20,200원 30%" 처럼 할인율이 붙으면 숫자가 이어 붙어 1,919,030원이 됨 → 첫 금액만 */
  function num1(t){ var m = String(t || "").match(/[0-9][0-9,]*/); return m ? parseInt(m[0].replace(/,/g, ""), 10) || 0 : 0; }
  function myNo(){ var m = location.search.match(/product_no=([0-9]+)/) || location.pathname.match(/\/([0-9]+)\/(category|display|$)/); return m ? m[1] : ""; }
  function shipBar(){
    var act = document.querySelector(".infoArea .productAction"); if (!act) return;
    if (!window.__dkSBgg) { window.__dkSBgg = 1; ggLoad(function(){ if (isGG(curNo())) { var fb = document.getElementById("dk-freebar"); if (fb) fb.parentNode.removeChild(fb); window.__dkSBno = 1; } else shipBar(); }); return; }
    if (window.__dkSBno) return; /* 공구는 5만원 무료배송에서 빠지니 무료배송 막대를 안 보임(2026-12-13) */
    var bp = document.getElementById("xans_myshop_basket_price");
    var cart = bp ? num(bp.textContent) : 0;
    var sp = document.getElementById("span_product_price_text"); var me = sp ? num1(sp.textContent) : 0;
    var low = document.getElementById("dk-low"); if (!low || !low.parentNode) return;
    /* 2026-11-12: id 를 dk-freebar 로(배송 안내 칸 shipnotice 가 dk-ship 을 써서 겹쳐 덮어쓰던 것 고침), 최저가 보장제 바로 위에 작게 */
    var d = document.getElementById("dk-freebar");
    if (!d) { d = document.createElement("div"); d.id = "dk-freebar"; d.style.cssText = "margin:0 0 8px;padding:8px 12px;border-radius:10px;background:#f6f2ff;font-size:12px;color:#333;line-height:1.45"; }
    if (d.nextSibling !== low) low.parentNode.insertBefore(d, low);
    var left = FREE - cart, pct = Math.min(100, Math.round(cart / FREE * 100)), msg;
    if (grp() == 7) { d.innerHTML = "🏡 <b style='color:#b7791f'>엘리프회원은 배송비 무료예요</b> <span style='color:#888'>· 직접 전달해 드려요</span>"; return; }
    if (left <= 0) msg = "🚚 <b style='color:#6a3fc8'>무료배송 조건을 채웠어요!</b> <span style='color:#888'>(장바구니 " + won(cart) + ")</span>";
    else if (me && cart + me >= FREE) msg = "🚚 <b style='color:#6a3fc8'>이 상품을 담으면 무료배송이에요!</b>" + (cart ? " <span style='color:#888'>(장바구니 " + won(cart) + ")</span>" : "");
    else msg = "🚚 <b style='color:#6a3fc8'>" + won(left) + "</b> 더 담으면 무료배송" + (cart ? " <span style='color:#888'>(장바구니 " + won(cart) + ")</span>" : "");
    d.innerHTML = msg + "<div style='margin-top:5px;height:4px;border-radius:2px;background:#e4dbfa;overflow:hidden'><div style='height:100%;width:" + pct + "%;background:#6a3fc8;border-radius:3px'></div></div>";
  }
  var TY = [
    ["dress", ["원피스", "점프슈트", "롬퍼", "바디수트"]],
    ["acc", ["양말", "모자", "비니", "신발", "운동화", "부츠", "가방", "머리띠", "헤어", "장갑", "목도리", "넥워머", "바라클라바", "턱받이", "스카프"]],
    ["inner", ["실내복", "내복", "잠옷", "파자마", "홈웨어"]],
    ["bottom", ["바지", "팬츠", "레깅스", "스커트", "치마", "조거", "데님", "청바지", "슬랙스", "멜빵"]],
    ["outer", ["점퍼", "자켓", "재킷", "집업", "가디건", "코트", "패딩", "베스트", "조끼", "아노락", "바람막이", "무스탕", "후리스", "플리스"]],
    ["top", ["티셔츠", "맨투맨", "후드티", "니트", "블라우스", "셔츠", "탑", "티", "폴라", "나시"]]
  ];
  function typ(n){ for (var i = 0; i < TY.length; i++) for (var j = 0; j < TY[i][1].length; j++) if (n.indexOf(TY[i][1][j]) >= 0) return TY[i][0]; return "etc"; }
  function prods(cb){
    try { var c = JSON.parse(sessionStorage.getItem("dk_prods") || "null"); if (c && Date.now() - c.t < 1800000 && c.l && c.l.length) return cb(c.l); } catch(e){}
    var all = [];
    function page(off){
      fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&limit=100&offset=" + off + "&fields=product_no,product_name,price,list_image,sold_out", { headers: { "X-Cafe24-Client-Id": CID } })
        .then(function(r){ return r.json(); }).then(function(j){
          var ps = j.products || [];
          all = all.concat(ps.map(function(x){ return { n: x.product_no, nm: x.product_name, p: Math.round(parseFloat(x.price) || 0), im: x.list_image, so: x.sold_out }; }));
          if (ps.length === 100 && off < 900) { setTimeout(function(){ page(off + 100); }, 400); return; }
          try { sessionStorage.setItem("dk_prods", JSON.stringify({ t: Date.now(), l: all })); } catch(e){}
          cb(all);
        }).catch(function(){ if (all.length) cb(all); });
    }
    page(0);
  }
  function pcCss(){
    if (document.getElementById("dk-pc-css")) return;
    var st = document.createElement("style"); st.id = "dk-pc-css";
    st.textContent = ".dk-pc{display:block!important;position:relative;overflow:hidden;border-radius:10px;background:#f2f2f2;border:1px solid #eee;box-sizing:border-box}.dk-pc img{position:absolute!important;left:0;top:0;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:cover!important;object-position:center top;margin:0!important}";
    document.head.appendChild(st);
  }
  function similar(){
    if (document.getElementById("dk-sim")) return;
    var no = pno(); if (!no) return;
    var top = document.getElementById("tabProduct") || document.getElementById("prdDetail"); if (!top || !top.parentNode) return;
    var holder = document.createElement("div"); holder.id = "dk-sim"; holder.style.cssText = "max-width:1200px;margin:24px auto 8px;padding:0 16px"; top.parentNode.insertBefore(holder, top);
    prods(function(l){
      var me = l.filter(function(x){ return String(x.n) === no; })[0];
      var sp = document.getElementById("span_product_price_text");
      var nm = me ? me.nm : ((document.querySelector('meta[property="og:title"]') || {}).content || "");
      var p = me ? me.p : (sp ? num1(sp.textContent) : 0), t = typ(nm), mm = isMom();
      var c = l.filter(function(x){ return String(x.n) !== no && x.so !== "T" && x.p > 0 && typ(x.nm) === t && (momSet.indexOf(String(x.n)) >= 0) === mm; });
      c.sort(function(a, b){ return Math.abs(a.p - p) - Math.abs(b.p - p); });
      c = c.slice(0, 8); if (c.length < 2) { holder.parentNode.removeChild(holder); return; }
      var h = "<div style='margin:16px 0 0;padding:14px 0 4px;border-top:1px solid #eee'><div style='font-size:14px;font-weight:800;color:#222;margin-bottom:10px'>보고 있는 상품과 비슷한 상품이에요</div>" +
        "<div style='display:flex;gap:10px;overflow-x:auto;padding-bottom:8px;-webkit-overflow-scrolling:touch'>";
      c.forEach(function(x){
        h += "<a href='/product/detail.html?product_no=" + x.n + "' style='flex:0 0 108px;text-decoration:none;color:#222'>" +
          "<span class='dk-pc' style='width:108px;height:135px'><img src='" + x.im + "' alt='' loading='lazy'></span>" +
          "<div style='font-size:12px;line-height:1.35;margin-top:6px;height:32px;overflow:hidden'>" + String(x.nm).replace(/</g, "&lt;") + "</div>" +
          "<div style='font-size:13px;font-weight:800;margin-top:2px'>" + won(x.p) + "</div>" +
          "<div style='margin-top:6px;padding:6px 0;border:1px solid #ddd;border-radius:8px;text-align:center;font-size:12px;color:#555'>보러가기</div></a>";
      });
      holder.innerHTML = h + "</div></div>";
    });
  }

  /* ---------- ⑥ 장바구니: 무료배송 게이지 + 남은 금액만큼 채울 상품 (2026-11-12 시온님, 알파업셀 '프로모션' 참고) ---------- */
  function cartBox(){
    if (location.pathname.indexOf("/order/basket") < 0 || document.getElementById("dk-cartfree")) return;
    var pk = document.querySelector(".xans-order-basketpackage"); if (!pk) return;
    var bp = document.getElementById("xans_myshop_basket_price"); var cart = bp ? num(bp.textContent) : 0;
    if (!cart) return;
    if (grp() == 7) { var eb = document.createElement("div"); eb.id = "dk-cartfree"; eb.style.cssText = "margin:0 0 20px;padding:16px 18px;border:1px solid #f3d08a;border-radius:16px;background:#fff8e6;color:#222;font-size:14px"; eb.innerHTML = "🏡 <b style='color:#b7791f'>엘리프회원은 금액 상관없이 배송비 무료예요</b><div style='margin-top:4px;font-size:12px;color:#888'>상품은 다꾸키즈가 받아서 직접 전달해 드려요</div>"; pk.parentNode.insertBefore(eb, pk); return; }
    var inCart = {}; [].forEach.call(pk.querySelectorAll('a[href*="product_no="]'), function(a){ var m = a.href.match(/product_no=([0-9]+)/); if (m) inCart[m[1]] = 1; });
    var left = FREE - cart, pct = Math.min(100, Math.round(cart / FREE * 100));
    var box = document.createElement("div"); box.id = "dk-cartfree";
    box.style.cssText = "margin:0 0 20px;padding:18px 18px 14px;border:1px solid #ece6fb;border-radius:16px;background:#fff;box-shadow:0 4px 16px rgba(106,63,200,.08);color:#222";
    var head = left > 0
      ? "💜 <b style='font-size:16px'>" + won(left) + "</b> 더 담으면 <b style='color:#6a3fc8'>무료배송!</b>"
      : "💜 <b style='color:#6a3fc8'>무료배송 조건을 채웠어요!</b> 배송비 없이 받아 보세요";
    box.innerHTML = "<div style='font-size:14px'>" + head + "</div>" +
      "<div style='margin-top:10px;height:8px;border-radius:4px;background:#ece6fb;overflow:hidden'><div style='height:100%;width:" + pct + "%;background:#6a3fc8;border-radius:4px;transition:width .6s'></div></div>" +
      "<div style='display:flex;justify-content:space-between;margin-top:5px;font-size:11px;color:#999'><span>장바구니 " + won(cart) + "</span><span>" + won(FREE) + " 이상 무료배송</span></div>" +
      "<div id='dk-cartrec'></div>";
    var tab = pk.querySelector(".xans-order-tabinfo");
    if (tab && tab.nextSibling) pk.insertBefore(box, tab.nextSibling); else pk.insertBefore(box, pk.firstChild);
    if (left <= 0) return;
    prods(function(l){
      var c = l.filter(function(x){ return !inCart[String(x.n)] && x.so !== "T" && x.p >= left; });
      c.sort(function(a, b){ return a.p - b.p; });
      c = c.slice(0, 10); if (c.length < 2) return;
      var h = "<div style='margin-top:14px;font-size:13px;font-weight:800'>이 상품 하나만 더 담으면 무료배송이에요</div>" +
        "<div style='display:flex;gap:10px;overflow-x:auto;padding:10px 0 4px;-webkit-overflow-scrolling:touch'>";
      c.forEach(function(x){
        h += "<a href='/product/detail.html?product_no=" + x.n + "' style='flex:0 0 112px;text-decoration:none;color:#222'>" +
          "<span class='dk-pc' style='width:112px;height:140px'><img src='" + x.im + "' alt='' loading='lazy'></span>" +
          "<div style='font-size:12px;line-height:1.35;margin-top:6px;height:32px;overflow:hidden'>" + String(x.nm).replace(/</g, "&lt;") + "</div>" +
          "<div style='font-size:13px;font-weight:800;margin-top:2px'>" + won(x.p) + "</div></a>";
      });
      document.getElementById("dk-cartrec").innerHTML = h + "</div>";
    });
  }

  /* ---------- ⑦ 쇼핑정보 수신 동의 옆 "동의하면 매달 할인쿠폰" (2026-11-12 시온님) ---------- */
  function consentNote(){
    if (document.getElementById("dk-mkt")) return;
    var at = document.querySelector('label[for="sMarketingAgreeAllChecked"].check');
    if (!at) { var sms = document.querySelector('input[name="is_sms"]'); if (!sms) return; at = document.querySelector('label.check[for="' + sms.id + '"]') || sms.parentNode; }
    var b = document.createElement("span"); b.id = "dk-mkt";
    b.style.cssText = "display:inline-block;margin-left:8px;padding:3px 10px;border-radius:999px;background:#6a3fc8;color:#fff;font-size:12px;font-weight:700;vertical-align:middle;line-height:1.6";
    b.textContent = "🎁 동의하면 매달 할인쿠폰";
    at.parentNode.insertBefore(b, at.nextSibling);
  }

  /* ---------- ⑧ 쿠폰: 예상 최저가(목록·상세)·장바구니 쿠폰 혜택·내 쿠폰함 (2026-11-12 시온님, 1초쿠폰 참고·직접 만듦) ----------
     내 쿠폰 = /myshop/coupon/coupon.html 표를 읽음(로그인). 받을 수 있는 쿠폰 = 상품 상세의 쿠폰 다운로드 칸을 읽음.
     주문당 쿠폰 1장 → 가장 큰 1장만 계산. 신상 할인 중인 상품은 쿠폰을 같이 못 써서(혜택 '모든 쿠폰 사용제한') 쿠폰가를 붙이지 않음. */

  /* 인기상품(분류 55)에 BEST 딱지(2026-11-16 시온님): 목록 사진 왼쪽 위(NEW 동그라미가 있으면 그 옆), 상품 상세 큰 사진에도. 분류 상품 번호는 공개 API, 30분 기억 */
  var BEST_SET = null, BEST_ASK = 0, MD_SET = {};
  /* 2026-11-17 시온님 "디그린 좋아하니까 MD 딱지": 이 브랜드 상품엔 보라 MD 딱지 */
  var MD_BRANDS = ["디그린"];
  function bestLoad(cb){
    if (BEST_SET) return cb();
    try { var c = JSON.parse(sessionStorage.getItem("dk_best2") || "null"); if (c && Date.now() - c.t < 1800000) { BEST_SET = {}; c.n.forEach(function(n){ BEST_SET[n] = 1; }); (c.m || []).forEach(function(n){ MD_SET[n] = 1; }); return cb(); } } catch(e){}
    if (BEST_ASK) return; BEST_ASK = 1;
    var all = [], md = [], H = { "X-Cafe24-Client-Id": "JzTmuiBPItGvZ6KG8g3aPC" };
    function fin(){
      BEST_SET = {}; all.forEach(function(n){ BEST_SET[n] = 1; }); md.forEach(function(n){ MD_SET[n] = 1; });
      try { sessionStorage.setItem("dk_best2", JSON.stringify({ t: Date.now(), n: all, m: md })); } catch(e){}
      cb();
    }
    function mdPg(bi, off){
      if (bi >= MD_BRANDS.length) return fin();
      var b = MD_BRANDS[bi];
      fetch("https://dagguu.cafe24api.com/api/v2/products?product_name=" + encodeURIComponent(b) + "&display=T&selling=T&limit=100&offset=" + off + "&fields=product_no,product_name", { headers: H }).then(function(r){ return r.json(); }).then(function(j){
        var ps = (j && j.products) || []; ps.forEach(function(p){ if (String(p.product_name || "").replace(SALE_RE, "").split(" ")[0] === b) md.push(p.product_no); });
        if (ps.length === 100 && off < 900) return mdPg(bi, off + 100);
        mdPg(bi + 1, 0);
      }).catch(function(){ fin(); });
    }
    (function pg(off){
      fetch("https://dagguu.cafe24api.com/api/v2/products?category=55&display=T&selling=T&limit=100&offset=" + off + "&fields=product_no", { headers: H }).then(function(r){ return r.json(); }).then(function(j){
        var ps = (j && j.products) || []; ps.forEach(function(p){ all.push(p.product_no); });
        if (ps.length === 100 && off < 900) return setTimeout(function(){ pg(off + 100); }, 300);
        setTimeout(function(){ mdPg(0, 0); }, 300);
      }).catch(function(){ BEST_ASK = 0; });
    })(0);
  }
  /* 2026-12-30 시온님 "SALE 강조 딱지 붙여줘": 26겨울 세일(분류 79) 상품 사진 오른쪽 위 빨간 SALE 딱지 + 메뉴의 26겨울 세일 링크 옆 빨간 SALE */
  function saleBadge(){
    if (!document.getElementById("dk-sale-css")) { var st = document.createElement("style"); st.id = "dk-sale-css";
      st.textContent = "*:has(> .dk-sale) .dk-best,*:has(> .dk-sale) .dk-newdot,*:has(> .dk-sale) .badge,*:has(> .dk-sale) > .dk-best,*:has(> .dk-sale) > .badge{display:none!important}" /* 2026-12-30 시온님 "딱지가 왜 저래" — 세일 상품은 BEST·NEW 동그라미 숨기고 SALE 만 */ + ".dk-sale{position:absolute;top:16px;z-index:3;background:#e8202a;color:#fff;font:900 12px/1 sans-serif;letter-spacing:.6px;padding:5px 7px 4px;border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,.2);pointer-events:none}.dk-sale.big{top:22px;font-size:16px;padding:7px 10px 6px}.dk-salepill{display:inline-block;margin-left:4px;background:#e8202a;color:#fff!important;font:900 10px/1 sans-serif;letter-spacing:.4px;padding:3px 5px 2px;border-radius:3px;vertical-align:2px}";
      document.head.appendChild(st); }
    [].forEach.call(document.querySelectorAll("a[href*='cate_no=79']"), function(a){ if (!a.querySelector(".dk-salepill") && !a.closest(".prdList, #dk-pop, .bn, .dk-bm") && !a.querySelector("img")) { var b = document.createElement("span"); b.className = "dk-salepill"; b.textContent = "SALE"; a.appendChild(b); } });
    function draw(set){
      function put(th, big){ [].forEach.call(th.querySelectorAll(".dk-newdot, .badge"), function(e){ e.style.setProperty("display", "none", "important"); }); /* 2026-12-30 시온님 "동그란 딱지랑 SALE 겹침 → SALE 만" */ if (th.querySelector(".dk-sale")) return; if (getComputedStyle(th).position === "static") th.style.position = "relative"; var k = 0; var b = document.createElement("span"); b.className = "dk-sale" + (big ? " big" : ""); b.textContent = "SALE"; b.style.left = (big ? 12 + k * 58 : 8 + k * 42) + "px"; th.appendChild(b); }
      [].forEach.call(document.querySelectorAll("ul.prdList > li, .dk-hdbox li, #dk-all li"), function(li){
        var m = (li.id || "").match(/(\d+)$/), n = m && m[1];
        if (!n) { var a = li.querySelector("a[href*='product_no='], a[href*='/product/']"); var h = a && a.getAttribute("href") || ""; m = h.match(/product_no=(\d+)/) || h.match(/\/(\d+)\/category\//) || h.match(/\/product\/[^\/]+\/(\d+)/); n = m && m[1]; }
        var nmEl = li.querySelector(".name"), isS = nmEl && /\(세일\)/.test(nmEl.textContent || "");  /* 2026-12-31: 이름 앞 (세일) 이면 분류 목록에 없어도 딱지(공개 API category 필터가 다 안 돌려줌) */
        if ((n && set[n]) || isS) put(li.querySelector(".thumbnail") || li.querySelector(".prdImg") || li);
      });
      var pn = (window.iProductNo || (location.search.match(/product_no=(\d+)/) || [])[1] || (location.pathname.match(/\/product\/[^\/]+\/(\d+)/) || [])[1]);
      var ogt = (document.querySelector("meta[property='og:title']") || {}).content || "";
      var k2 = pn && (set[pn] || /^\s*\(세일\)/.test(ogt)) && document.querySelector(".keyImg, .xans-product-image .thumbnail, .xans-product-image");
      if (k2) put(k2, 1);
    }
    try { var c = JSON.parse(sessionStorage.getItem("dk_sale79") || "null"); if (c && Date.now() - c.t < 1800000) { var o = {}; c.n.forEach(function(n){ o[n] = 1; }); return draw(o); } } catch(e){}
    if (window.__dkSaleAsk) return; window.__dkSaleAsk = 1;
    var all = [], H = { "X-Cafe24-Client-Id": "JzTmuiBPItGvZ6KG8g3aPC" };
    (function pg(off){
      fetch("https://dagguu.cafe24api.com/api/v2/products?category=79&display=T&selling=T&limit=100&offset=" + off + "&fields=product_no", { headers: H }).then(function(r){ return r.json(); }).then(function(j){
        var ps = (j && j.products) || []; ps.forEach(function(p){ all.push(String(p.product_no)); });
        if (ps.length === 100 && off < 1900) return pg(off + 100);
        try { sessionStorage.setItem("dk_sale79", JSON.stringify({ t: Date.now(), n: all })); } catch(e){}
        var o = {}; all.forEach(function(n){ o[n] = 1; }); draw(o);
      }).catch(function(){});
    })(0);
  }
  function bestBadge(){
    bestLoad(function(){
      if (!document.getElementById("dk-best-css")) { var st = document.createElement("style"); st.id = "dk-best-css";
        st.textContent = ".dk-best{position:absolute;left:8px;top:8px;z-index:3;width:38px;height:38px;border-radius:50%;background:#ff5a36;color:#fff;font-size:10.5px;font-weight:900;letter-spacing:.3px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.18);pointer-events:none}.dk-best.md{background:#ffd43b;color:#3a2a00;font-size:12px}.dk-best.big{width:52px;height:52px;font-size:13px;top:12px}.dk-best.big.md{font-size:15px}.dk-gtag{position:absolute;right:8px;top:8px;z-index:3;padding:4px 8px;border-radius:6px;background:#e8344e;color:#fff;font-size:11.5px;font-weight:900;line-height:1.2;box-shadow:0 2px 6px rgba(0,0,0,.18);pointer-events:none}.dk-gtag.sv{background:#6a3fc8}.dk-gtag.ye{background:#ffd43b;color:#3a2a00}.dk-gtag.big{right:12px;top:12px;padding:6px 11px;font-size:14px}";
        document.head.appendChild(st); }
      function put(th, cls, txt, big){
        if (getComputedStyle(th).position === "static") th.style.position = "relative";
        var k = th.querySelectorAll(".dk-newdot, .dk-best" + (big ? ".big" : ":not(.big)")).length;
        var b = document.createElement("span"); b.className = "dk-best " + cls + (big ? " big" : ""); b.textContent = txt;
        b.style.left = (big ? 12 + k * 58 : 8 + k * 42) + "px"; th.appendChild(b);
      }
      /* 2026-11-20 시온님 "다꾸회원·VIP·VVIP·지인·가족은 % 딱지도": 가족·지인 = 회원가 할인율, 다꾸·VIP·VVIP = 할인이 없어서 적립률 딱지 */
      var GT = { 5: ["가족 " + Math.floor((1 - GP[5]) * 100) + "% 할인", ""], 6: ["지인 " + Math.floor((1 - GP[6]) * 100) + "% 할인", ""], 7: ["🏡 엘리프 10% 할인", ""], 4: ["💎2% 적립", "ye"], 2: ["VIP 3% 적립", "sv"], 3: ["VVIP 5% 적립", "sv"] }[grp()];
      function gtag(th, big){ if (!GT || th.querySelector(".dk-gtag")) return; if (getComputedStyle(th).position === "static") th.style.position = "relative";
        var b = document.createElement("span"); b.className = "dk-gtag " + GT[1] + (big ? " big" : ""); b.textContent = GT[0]; th.appendChild(b); }
      [].forEach.call(document.querySelectorAll("ul.prdList > li, .dk-hdbox li, #dk-all li"), function(li){
        var m = (li.id || "").match(/(\d+)$/), n = m && m[1];
        if (!n) { var a = li.querySelector("a[href*='product_no='], a[href*='/product/']"); var h = a && a.getAttribute("href") || ""; m = h.match(/product_no=(\d+)/) || h.match(/\/(\d+)\/category\//) || h.match(/\/product\/[^\/]+\/(\d+)/); n = m && m[1]; }
        if (!n) return;
        var th = li.querySelector(".thumbnail") || li.querySelector(".prdImg") || li;
        if (BEST_SET[n] && !li.querySelector(".dk-best.bs")) put(th, "bs", "BEST");
        gtag(th);
        /* 2026-11-17 19:42 시온님 "MD 스티커는 노란색으로, 아무 딱지도 안 붙은 데에만": NEW·BEST 가 없는 상품에만 노란 MD */
        var other = [].some.call(li.querySelectorAll(".dk-best.bs, .dk-newdot, .badge"), function(e){ return (e.textContent || "").trim(); }), md = li.querySelector(".dk-best.md");
        if (other && md) md.parentNode.removeChild(md);
        else if (!other && !md) put(th, "md", "MD");
      });
      var pn = (window.iProductNo || (location.search.match(/product_no=(\d+)/) || [])[1] || (location.pathname.match(/\/product\/[^\/]+\/(\d+)/) || [])[1]);
      var k2 = pn && document.querySelector(".keyImg, .xans-product-image .thumbnail, .xans-product-image");
      if (k2) {
        if (BEST_SET[pn] && !document.querySelector(".dk-best.big.bs")) put(k2, "bs", "BEST", 1);
        gtag(k2, 1);
        var o2 = [].some.call(k2.querySelectorAll(".dk-best.big.bs, .dk-newdot, .badge"), function(e){ return (e.textContent || "").trim(); }), m2 = document.querySelector(".dk-best.big.md");
        if (o2 && m2) m2.parentNode.removeChild(m2); else if (!o2 && !m2) put(k2, "md", "MD", 1);
      }
    });
  }
  /* 2026-11-20 시온님 "인기상품에 번호 붙여줘"(바잇미 순위 목록 참고): 인기상품(55) 목록 사진 왼쪽 위 네모 번호(1~3 보라, 그 뒤 진한 회색).
     카페24 사용자지정 진열 순서(best_refresh 가 맞춤) 그대로, 쪽마다 20개씩 이어지는 번호. 정렬을 바꾼 화면(sort_method)에는 안 붙임. 이 화면에선 BEST·MD 동그라미는 숨김(번호와 겹침). */
  function rankNo(){
    if (!/\/product\/list\.html/.test(location.pathname) || !/[?&]cate_no=55(&|$)/.test(location.search) || /sort_method=/.test(location.search)) return;
    var ul = document.querySelector(".xans-product-listnormal ul.prdList"); if (!ul) return;
    if (!document.getElementById("dk-rank-css")) { var st = document.createElement("style"); st.id = "dk-rank-css";
      st.textContent = "body.dk-rankpg .xans-product-listnormal .dk-best{display:none!important}body.dk-rankpg .xans-product-listnormal .dk-newdot{top:44px!important}.dk-rank{position:absolute;left:0;top:0;z-index:4;min-width:34px;height:34px;padding:0 6px;box-sizing:border-box;background:#4a4a4a;color:#fff;font-size:17px;font-weight:800;display:flex;align-items:center;justify-content:center;pointer-events:none;font-family:inherit}.dk-rank.top{background:#6a3fc8}@media(max-width:1024px){.dk-rank{min-width:30px;height:30px;font-size:15px}}";
      document.head.appendChild(st); }
    document.body.classList.add("dk-rankpg");
    var pg = +((location.search.match(/[?&]page=(\d+)/) || [])[1] || 1), per = 20;
    [].forEach.call(ul.children, function(li, i){
      var th = li.querySelector(".thumbnail") || li; if (th.querySelector(".dk-rank")) return;
      if (getComputedStyle(th).position === "static") th.style.position = "relative";
      var r = (pg - 1) * per + i + 1, b = document.createElement("span");
      b.className = "dk-rank" + (r <= 3 ? " top" : ""); b.textContent = r; th.appendChild(b);
    });
  }
  (function(){ var tm4; try { new MutationObserver(function(){ clearTimeout(tm4); tm4 = setTimeout(function(){ try { bestBadge(); } catch(e){} try { saleBadge(); setTimeout(saleBadge, 2000); } catch(e){} try { rankNo(); } catch(e){} }, 300); }).observe(document.documentElement, { childList: true, subtree: true }); } catch(e){} })();
  function dkHome(){ var p = location.pathname; return p === "/" || p === "/index.html"; }
  /* 2026-11-16 시온님 "홈페이지가 정신없어 정리": 떠 있는 것 줄이기 — 로그인 인사 토스트 숨김, 휴대폰 카톡 버튼은 상품 상세에서만 */
  function tidy(){
    if (document.getElementById("dk-tidy")) return;
    var st = document.createElement("style"); st.id = "dk-tidy";
    st.textContent = "#dk-hi{display:none!important}@media(max-width:1024px){#dk-kfab{display:none!important}body.dk-pd #dk-kfab{display:flex!important}}";
    document.head.appendChild(st);
  }
  /* 2026-11-20 시온님 "로그인하면 회원님은 [기본회원]입니다. 최상단에 표기": 맨 위 얇은 줄, 누르면 멤버십 창 */
  var GNM = { 1: "기본회원", 4: "다꾸회원", 2: "VIP", 3: "VVIP", 5: "가족", 6: "지인" };
  function gradeBar(n){
    n = n || 0;
    if (document.getElementById("dk-gbar") || /\/order\/order(form|_result)/.test(location.pathname)) return;
    if (!isLogged()) return;
    var g = GNM[grp()];
    if (!g) { if (n < 10) setTimeout(function(){ gradeBar(n + 1); }, 700); return; }
    var b = document.createElement("a"); b.id = "dk-gbar"; b.href = "/myshop/index.html#membership";
    b.style.cssText = "display:block;padding:6px 12px;background:#f3eefd;color:#5b2fc0;font-size:12.5px;text-align:center;text-decoration:none;line-height:1.5;position:relative;z-index:1001";
    b.innerHTML = "회원님은 <b>[" + g + "]</b>입니다.";
    document.body.insertBefore(b, document.body.firstChild);
  }
  function isLogged(){ var a = document.querySelectorAll("a"); for (var i = 0; i < a.length; i++) { var t = (a[i].textContent || "").trim(); if (t === "로그아웃" || t === "LOGOUT") return true; } return false; }
  function kst(s){ var m = String(s || "").match(/([0-9]{4})-([0-9]{2})-([0-9]{2}) ([0-9]{2}):([0-9]{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]) : 0; }
  function minOf(t){ t = String(t || "").replace(/\s/g, ""); var m = t.match(/([0-9]+)만원이상/); if (m) return +m[1] * 10000; m = t.match(/([0-9,]+)원이상/); return m ? num(m[1]) : 0; }
  function cpOff(c, p){ return c.pct ? Math.floor(p * c.pct / 100 / 10) * 10 : Math.min(c.amt || 0, p); }
  function myCps(cb){
    if (!isLogged()) return cb([]);
    try { var c = JSON.parse(sessionStorage.getItem("dk_mycp") || "null"); if (c && Date.now() - c.t < 300000) return cb(c.l); } catch(e){}
    fetch("/myshop/coupon/coupon.html", { credentials: "include" }).then(function(r){ return r.text(); }).then(function(h){
      var d = new DOMParser().parseFromString(h, "text/html"), out = [];
      [].forEach.call(d.querySelectorAll(".xans-myshop-couponlist tbody"), function(tb){
        var nmEl = tb.querySelector("td.coupon_name"); if (!nmEl) return;
        var f = {}; [].forEach.call(tb.querySelectorAll("li"), function(li){ var s = li.querySelector("strong"), v = li.querySelector(".content"); if (s && v) f[s.textContent.trim()] = v.textContent.replace(/\s+/g, " ").trim(); });
        var dc = f["할인액(률)"] || "", c = { nm: nmEl.textContent.replace("쿠폰명", "").trim(), own: 1 };
        if (/%/.test(dc)) c.pct = parseFloat(dc); else if (/원/.test(dc)) c.amt = num(dc); else return;
        c.min = /제한/.test(f["구매금액"] || "제한") ? 0 : minOf(f["구매금액"]) || num(f["구매금액"]);
        var per = (f["사용가능 기간"] || "").split("~"); c.end = kst(per[1]);
        c.all = /전체/.test(f["쿠폰적용상품"] || "전체");
        if (c.all && (!c.end || c.end > Date.now())) out.push(c);
      });
      try { sessionStorage.setItem("dk_mycp", JSON.stringify({ t: Date.now(), l: out })); } catch(e){}
      cb(out);
    }).catch(function(){ cb([]); });
  }
  function dlCps(cb){
    try { var c = JSON.parse(sessionStorage.getItem("dk_dlcp") || "null"); if (c && Date.now() - c.t < 600000) return cb(c.l); } catch(e){}
    function parse(root){
      var out = [];
      [].forEach.call(root.querySelectorAll(".xans-coupon-productdetailajax .couponSkinArea li, .couponSkinArea li"), function(li){
        var a = li.querySelector('a[href*="IssueDownload"]'); if (!a) return;
        var m = a.getAttribute("href").match(/coupon_no=([0-9]+)/); if (!m) return;
        var t = (li.querySelector(".title") || {}).textContent || "", dc = (li.querySelector(".discount") || {}).textContent || "";
        var c = { no: m[1], nm: t.replace(/\s*\.\.\.\s*$/, "").trim(), per: ((li.querySelector(".period") || {}).textContent || "").trim(), min: minOf(t), all: 1 };
        if (/%/.test(dc)) c.pct = parseFloat(dc); else if (/원/.test(dc)) c.amt = num(dc); else return;
        if (!out.some(function(x){ return x.no === c.no; })) out.push(c);
      });
      return out;
    }
    var here = document.querySelector(".xans-coupon-productdetailajax");
    if (here && here.querySelector('a[href*="IssueDownload"]')) { var l0 = parse(document); try { sessionStorage.setItem("dk_dlcp", JSON.stringify({ t: Date.now(), l: l0 })); } catch(e){} return cb(l0); }
    prods(function(l){
      var no = (l[0] || {}).n; if (!no) return cb([]);
      fetch("/product/detail.html?product_no=" + no).then(function(r){ return r.text(); }).then(function(h){
        var l1 = parse(new DOMParser().parseFromString(h, "text/html"));
        try { sessionStorage.setItem("dk_dlcp", JSON.stringify({ t: Date.now(), l: l1 })); } catch(e){}
        cb(l1);
      }).catch(function(){ cb([]); });
    });
  }
  function allCps(cb){ myCps(function(my){ dlCps(function(dl){
    var own = my.map(function(x){ return x.nm.replace(/\s|\.\.\./g, ""); });
    var rest = dl.filter(function(d){ var k = d.nm.replace(/\s|\.\.\./g, ""); return !own.some(function(o){ return o.indexOf(k) === 0 || k.indexOf(o) === 0; }); });
    cb(my, rest);
  }); }); }
  function bestCp(p, list){ var b = null; list.forEach(function(c){ if (c.min && c.min > p) return; var o = cpOff(c, p); if (o > 0 && (!b || o > b.off)) b = { off: o, c: c }; }); return b; }
  function basePrice(p){ var g = grp(); return GP[g] ? Math.floor(p * GP[g] / 10) * 10 : p; }
  function saleRow(){ var trs = document.querySelectorAll("tr"); for (var i = 0; i < trs.length; i++) { var th = trs[i].querySelector("th"); if (th && /할인 기간/.test(th.textContent || "")) return window.dkNewSale ? window.dkNewSale(trs[i]) : trs[i]; } return null; }
  /* 2026-11-15 시온님: 가족·지인은 쿠폰 안 됨(카페24 할인 동시사용 = 회원등급 할인만), 적립금만 */
  function noCp(){ return !!GP[grp()]; }
  function cpList(){
    if (!isLogged() || noCp()) return;
    if (ggList() === null) { ggLoad(function(){ cpList(); }); return; }
    var items = document.querySelectorAll(".prdList li .description"); if (!items.length) return;
    allCps(function(my, dl){
      var L = my.concat(dl); if (!L.length) return;
      [].forEach.call(items, function(d){
        if (d.getAttribute("data-dkcp2")) return;
        var li0 = d.closest("li"), pn = li0 && li0.id ? (li0.id.match(/([0-9]+)$/) || [])[1] : ""; if (isGG(pn)) return;
        var p = parseInt((d.getAttribute("ec-data-price") || "0").split(",").join(""), 10); if (!p) return;
        var lis = d.querySelectorAll("ul.spec > li"), priceLi = null, sale = false;
        for (var j = 0; j < lis.length; j++) { var tt = (lis[j].querySelector(".title") || {}).textContent || ""; if (/판매가/.test(tt) && !priceLi) priceLi = lis[j]; if (/할인 ?기간/.test(tt) && (!window.dkNewSale || window.dkNewSale(lis[j]))) sale = true; }
        if (d.querySelector("li.dk-ns")) sale = true;
        if (!priceLi || sale) return;
        var bp = basePrice(p), b = bestCp(bp, L); if (!b) return;
        d.setAttribute("data-dkcp2", "1");
        var li = document.createElement("li"); li.className = "dk-cp2";
        li.innerHTML = '<span style="display:inline-block;margin-top:3px;font-size:12px;font-weight:800;color:#e8312f">' + (grp() === 4 ? "🎟 쿠폰할인가 " : "🎟 예상 최저가 ") + won(bp - b.off) + '</span>';  /* 2026-11-20 시온님: 다꾸회원은 "쿠폰할인가" */
        var after = d.querySelector("li.dk-gp") || priceLi; after.parentNode.insertBefore(li, after.nextSibling);
      });
    });
  }
  function cpDetail(){
    var sp = document.getElementById("span_product_price_text"); if (!sp) return;
    var old = document.getElementById("dk-cpd");
    if (ggList() === null) { ggLoad(function(){ cpDetail(); }); return; }
    if (isGG(curNo())) { if (old) old.parentNode.removeChild(old); return; }
    if (saleRow() || document.querySelector(".dk-nsd")) { if (old) old.parentNode.removeChild(old); return; }
    if (old) return;
    if (isLogged() && noCp()) return;
    var p = num1(sp.textContent); if (!p) return;
    var an = document.getElementById("dk-low") || sp.closest("table"); if (!an || !an.parentNode) return;
    var box = document.createElement("div"); box.id = "dk-cpd";
    box.style.cssText = "margin:12px 0;padding:14px 16px;border:1px solid #f1d4d2;border-radius:12px;background:#fff;font-size:13px;color:#333;line-height:1.6";
    an.parentNode.insertBefore(box, an);
    if (!isLogged()) {
      var off0 = Math.floor(p * 0.05 / 10) * 10;  /* 2026-11-12 1,000원 가입 쿠폰 삭제 → 수신동의 5% 쿠폰만 */
      box.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center'><b style='color:#e8312f'>🎟 가입 쿠폰 적용 시</b><b style='font-size:17px;color:#111'>" + won(p - off0) + "</b></div>" +
        "<div style='font-size:12px;color:#888;margin-top:2px'>쇼핑정보 수신에 동의하고 가입하면 5% 쿠폰과 적립금 1,000원을 바로 드려요</div>" +
        "<a href='/member/agreement.html' style='display:block;margin-top:8px;padding:9px;border-radius:8px;background:#e8312f;color:#fff;text-align:center;font-weight:800;text-decoration:none'>회원가입하고 쿠폰 받기</a>";
      return;
    }
    allCps(function(my, dl){
      var bp = basePrice(p), b = bestCp(bp, my.concat(dl));
      if (!b) { box.parentNode.removeChild(box); return; }
      var fin = bp - b.off, g = grp(), r = R[g] || R[1], pt = (!r[1] || fin >= r[1]) ? Math.floor(fin * r[0] / 100 / 10) * 10 : 0;
      box.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center'><b style='color:#e8312f'>🎟 내 쿠폰 혜택</b><span style='font-size:11px;color:#fff;background:#e8312f;border-radius:999px;padding:1px 8px'>" + (b.c.own ? "보유 쿠폰" : "받을 수 있는 쿠폰") + "</span></div>" +
        "<div style='display:flex;justify-content:space-between;align-items:baseline;margin-top:6px'><span>예상 최저가</span><b style='font-size:18px;color:#111'>" + won(fin) + "</b></div>" +
        "<div style='display:flex;justify-content:space-between;color:#666'><span>최대 할인 쿠폰 · " + String(b.c.nm).replace(/</g, "&lt;") + "</span><span style='color:#e8312f'>-" + won(b.off) + "</span></div>" +
        (pt ? "<div style='display:flex;justify-content:space-between;color:#666'><span>결제 시 적립금</span><span>" + won(pt) + "</span></div>" : "") +
        (b.c.own ? "" : "<a href='/exec/front/newcoupon/IssueDownload?coupon_no=" + b.c.no + "&opener_url=" + encodeURIComponent(location.href) + "' style='display:block;margin-top:8px;padding:9px;border-radius:8px;background:#e8312f;color:#fff;text-align:center;font-weight:800;text-decoration:none'>쿠폰 받고 이 가격에 사기</a>") +
        "<div style='font-size:11px;color:#999;margin-top:4px'>주문당 쿠폰 1장 기준 예상 금액이에요. 쿠폰 조건·옵션 금액에 따라 달라질 수 있어요.</div>";
    });
  }
  function cpCart(){
    var box = document.getElementById("dk-cartfree"); if (!box || document.getElementById("dk-cartcp") || noCp()) return;
    var bp = document.getElementById("xans_myshop_basket_price"); var cart = basePrice(bp ? num(bp.textContent) : 0); if (!cart) return;
    var w = document.createElement("div"); w.id = "dk-cartcp"; box.appendChild(w);
    allCps(function(my, dl){
      var L = my.concat(dl), b = bestCp(cart, L), next = null;
      L.forEach(function(c){ if (c.min > cart) { var o = cpOff(c, c.min); if (!next || c.min < next.c.min) next = { c: c, off: o }; } });
      var h = "";
      if (next) h += "<div style='margin-top:12px;padding:10px 12px;border-radius:10px;background:#fff6f5;font-size:13px'>🎟 <b>" + won(next.c.min) + " 이상 쿠폰</b>까지 <b style='color:#e8312f'>" + won(next.c.min - cart) + "</b> 남았어요 · 담으면 " + (next.c.pct ? next.c.pct + "% 할인" : won(next.c.amt) + " 할인") + (next.c.own ? "" : " <a href='/exec/front/newcoupon/IssueDownload?coupon_no=" + next.c.no + "&opener_url=" + encodeURIComponent(location.href) + "' style='color:#e8312f;font-weight:800'>쿠폰 받기 ›</a>") + "</div>";
      if (b) h += "<div style='margin-top:10px;border:1px solid #f1d4d2;border-radius:10px;overflow:hidden'><div style='background:#e8312f;color:#fff;font-weight:800;padding:7px 12px;font-size:13px'>🎟 내 쿠폰 혜택</div>" +
        "<div style='padding:10px 12px;font-size:13px;line-height:1.8'><div style='display:flex;justify-content:space-between'><span>상품 금액" + (GP[grp()] ? " (회원가)" : "") + "</span><span>" + won(cart) + "</span></div>" +
        "<div style='display:flex;justify-content:space-between'><span>최대 할인 쿠폰</span><span style='color:#e8312f'>" + String(b.c.nm).replace(/</g, "&lt;") + " -" + won(b.off) + "</span></div>" +
        "<div style='display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid #eee;margin-top:4px;padding-top:6px'><b>예상 결제 금액</b><b style='font-size:18px;color:#e8312f'>" + won(cart - b.off) + "</b></div>" +
        "<div style='font-size:11px;color:#999'>배송비는 주문서에서 따로 계산돼요. 신상 할인 상품은 쿠폰이 적용되지 않아요." + (b.c.own ? "" : " 쿠폰을 먼저 받아 주세요.") + "</div>" +
        (b.c.own ? "" : "<a href='/exec/front/newcoupon/IssueDownload?coupon_no=" + b.c.no + "&opener_url=" + encodeURIComponent(location.href) + "' style='display:block;margin-top:6px;padding:8px;border-radius:8px;background:#e8312f;color:#fff;text-align:center;font-weight:800;text-decoration:none'>쿠폰 받기</a>") + "</div></div>";
      w.innerHTML = h;
    });
  }
  function cpPage(){
    if (location.pathname.indexOf("/myshop/coupon/coupon") < 0 || document.getElementById("dk-cpz")) return;
    var list = document.querySelector(".xans-myshop-couponlist"); if (!list) return;
    var z = document.createElement("div"); z.id = "dk-cpz"; z.style.cssText = "max-width:720px;margin:0 auto 24px;color:#222";
    list.parentNode.insertBefore(z, list);
    try { sessionStorage.removeItem("dk_mycp"); } catch(e){}
    allCps(function(my, dl){
      var now = Date.now(), soon = my.filter(function(c){ return c.end && c.end - now < 3 * 86400000; }).sort(function(a, b){ return a.end - b.end; });
      var rest = my.filter(function(c){ return soon.indexOf(c) < 0; }).sort(function(a, b){ return (a.end || 9e15) - (b.end || 9e15); });
      function card(c, btn){
        var left = c.end ? c.end - now : 0, dd = Math.ceil(left / 86400000), dt = c.end ? new Date(c.end + 9 * 3600000) : null;
        var when = !c.end ? (c.per || "") : (left < 3 * 86400000 ? "<span data-dkend='" + c.end + "' style='color:#e8312f;font-weight:800'></span> 남음" : (dt.getUTCMonth() + 1) + "/" + dt.getUTCDate() + "까지 (D-" + dd + ")");
        return "<div style='display:flex;align-items:center;gap:12px;padding:14px 16px;margin:0 0 10px;border:1px solid #eee;border-radius:12px;background:#fff'>" +
          "<div style='flex:1;min-width:0'><div style='font-size:18px;font-weight:900'><span style='color:#e8312f'>" + (c.pct ? c.pct + "%" : won(c.amt)) + "</span> 쿠폰</div>" +
          "<div style='font-size:12px;color:#666;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>" + String(c.nm).replace(/</g, "&lt;") + (c.min ? " · " + won(c.min) + " 이상" : "") + "</div>" +
          "<div style='font-size:12px;color:#888;margin-top:2px'>⏱ " + when + "</div></div>" + btn + "</div>";
      }
      var go = "<a href='/product/list.html?cate_no=54' style='flex:0 0 auto;padding:8px 12px;border-radius:999px;background:#111;color:#fff;font-size:12px;font-weight:700;text-decoration:none'>쓰러 가기 ›</a>";
      var h = "<div style='padding:18px 18px 16px;border-radius:14px;background:#151515;color:#fff;margin-bottom:16px'><div style='font-size:20px;font-weight:900'>🎟 내 쿠폰함</div><div style='font-size:13px;color:#bbb;margin-top:4px'>기한 지나기 전에 쿠폰을 확인하세요 · 주문당 1장 사용</div></div>";
      if (soon.length) h += "<div style='font-size:14px;font-weight:800;margin:6px 0 8px'>3일 안에 써야 해요 " + soon.length + "장</div>" + soon.map(function(c){ return card(c, go); }).join("");
      h += "<div style='font-size:14px;font-weight:800;margin:14px 0 8px'>보유 쿠폰 " + rest.length + "장</div>" + (rest.length ? rest.map(function(c){ return card(c, go); }).join("") : "<div style='padding:14px;color:#999;font-size:13px'>" + (soon.length ? "다른 쿠폰은 없어요." : "아직 받은 쿠폰이 없어요.") + "</div>");
      if (dl.length) h += "<div style='font-size:14px;font-weight:800;margin:14px 0 8px'>받을 수 있는 쿠폰 " + dl.length + "장 <span style='color:#e8312f'>●</span></div>" + dl.map(function(c){
        return card(c, "<a href='/exec/front/newcoupon/IssueDownload?coupon_no=" + c.no + "&opener_url=" + encodeURIComponent(location.href) + "' style='flex:0 0 auto;padding:8px 12px;border-radius:999px;background:#e8312f;color:#fff;font-size:12px;font-weight:700;text-decoration:none'>받기 ⤓</a>");
      }).join("");
      z.innerHTML = h;
      list.style.display = "none"; var pg = document.querySelector(".xans-myshop-couponlistpaging"); if (pg) pg.style.display = "none";
      if (window.dkTick) window.dkTick();
    });
  }

  /* ---------- ⑨ 오타·한영·초성·비슷한 말 검색 (2026-11-12 시온님) ----------
     검색창에 치는 동안 아래에 상품을 바로 보여 줌. rkelrjs → 가디건(한영 전환), ㄱㄷㄱ(초성), 바지=팬츠(비슷한 말).
     상품 목록은 prods()(공개 API, 30분 캐시). Enter 때 원래 글자로 찾을 게 없고 한영 전환 글자로 있으면 바꿔서 검색. */
  var KM = { q:"ㅂ",w:"ㅈ",e:"ㄷ",r:"ㄱ",t:"ㅅ",y:"ㅛ",u:"ㅕ",i:"ㅑ",o:"ㅐ",p:"ㅔ",a:"ㅁ",s:"ㄴ",d:"ㅇ",f:"ㄹ",g:"ㅎ",h:"ㅗ",j:"ㅓ",k:"ㅏ",l:"ㅣ",z:"ㅋ",x:"ㅌ",c:"ㅊ",v:"ㅍ",b:"ㅠ",n:"ㅜ",m:"ㅡ",Q:"ㅃ",W:"ㅉ",E:"ㄸ",R:"ㄲ",T:"ㅆ",O:"ㅒ",P:"ㅖ" };
  var CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ", JONG = " ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
  var VV = { "ㅗㅏ":"ㅘ","ㅗㅐ":"ㅙ","ㅗㅣ":"ㅚ","ㅜㅓ":"ㅝ","ㅜㅔ":"ㅞ","ㅜㅣ":"ㅟ","ㅡㅣ":"ㅢ" };
  var CC = { "ㄱㅅ":"ㄳ","ㄴㅈ":"ㄵ","ㄴㅎ":"ㄶ","ㄹㄱ":"ㄺ","ㄹㅁ":"ㄻ","ㄹㅂ":"ㄼ","ㄹㅅ":"ㄽ","ㄹㅌ":"ㄾ","ㄹㅍ":"ㄿ","ㄹㅎ":"ㅀ","ㅂㅅ":"ㅄ" };
  function isV(j){ return JUNG.indexOf(j) >= 0; }
  function eng2kor(s){
    var js = [], out = "", i;
    for (i = 0; i < s.length; i++) { var c = s[i], k = KM[c] || KM[c.toLowerCase()]; js.push(k || c); }
    var cho = "", jung = "", jong = "";
    function flush(){ if (cho && jung) out += String.fromCharCode(0xAC00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong || " ")); else out += cho + jung + jong; cho = jung = jong = ""; }
    for (i = 0; i < js.length; i++) {
      var j = js[i];
      if (!/[ㄱ-ㅣ]/.test(j)) { flush(); out += j; continue; }
      if (isV(j)) {
        if (jong) { var last = jong, keep = ""; for (var k2 in CC) if (CC[k2] === jong) { keep = k2[0]; last = k2[1]; }
          if (keep) { jong = keep; flush(); cho = last; jung = j; } else { jong = ""; flush(); cho = last; jung = j; } }
        else if (cho && jung) { if (VV[jung + j]) jung = VV[jung + j]; else { flush(); jung = j; } }
        else if (cho) jung = j;
        else { if (jung && VV[jung + j]) jung = VV[jung + j]; else { flush(); jung = j; } }
      } else {
        if (cho && jung) {
          if (!jong) { if (JONG.indexOf(j) > 0) jong = j; else { flush(); cho = j; } }
          else if (CC[jong + j]) jong = CC[jong + j];
          else { flush(); cho = j; }
        } else { flush(); cho = j; }
      }
    }
    flush(); return out;
  }
  function chosung(s){ var o = ""; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 0xAC00; o += (c >= 0 && c < 11172) ? CHO[Math.floor(c / 588)] : s[i]; } return o; }
  var SYN = [["후드","후디","후드티"],["바지","팬츠"],["트레이닝","츄리닝","추리닝"],["레깅스","쫄바지"],["맨투맨","스웨트셔츠","mtm"],["점퍼","잠바","자켓","재킷"],["패딩","덕다운","구스"],["원피스","드레스"],["실내복","내복","잠옷","파자마","홈웨어"],["가디건","카디건"],["조끼","베스트"],["양말","삭스"],["모자","비니","캡"],["니트","스웨터"],["후리스","플리스"],["셔츠","남방"],["치마","스커트"],["기모","융털"],["상하복","세트","셋업"]];
  function sKey(s){ return String(s || "").toLowerCase().replace(/\s+/g, ""); }
  function sTerms(q){
    var raw = sKey(q), t = [{ w: raw, why: "" }];
    if (/[a-z]/i.test(q) && !/[가-힣]/.test(q)) { var k = sKey(eng2kor(q.trim())); if (/[가-힣]/.test(k)) t.push({ w: k, why: "kor" }); }
    t.slice().forEach(function(x){ SYN.forEach(function(g){ g.forEach(function(a){ if (x.w.indexOf(a) >= 0) g.forEach(function(b){ if (b !== a) t.push({ w: x.w.replace(a, b), why: x.why || "syn", from: a, to: b }); }); }); }); });
    return t;
  }
  function sMatch(l, q){
    var terms = sTerms(q), raw = sKey(q), out = [], used = {};
    var onlyCho = /^[ㄱ-ㅎ]+$/.test(raw);
    l.forEach(function(x){
      if (x.so === "T") return;
      var n = sKey(x.nm), hit = null;
      for (var i = 0; i < terms.length && !hit; i++) if (terms[i].w.length && n.indexOf(terms[i].w) >= 0) hit = terms[i];
      if (!hit && onlyCho && raw.length >= 2 && chosung(n).indexOf(raw) >= 0) hit = { w: raw, why: "cho" };
      if (hit) { out.push({ x: x, h: hit }); used[hit.why] = hit; }
    });
    out.sort(function(a, b){ return (a.h.why ? 1 : 0) - (b.h.why ? 1 : 0); });
    return { list: out, used: used, kor: terms.filter(function(t){ return t.why === "kor"; })[0] };
  }
  function sBox(inp){
    if (inp.getAttribute("data-dksr")) return; inp.setAttribute("data-dksr", "1");
    var host = inp.parentNode; if (getComputedStyle(host).position === "static") host.style.position = "relative";
    var d = document.createElement("div"); d.className = "dk-sug";
    d.style.cssText = "display:none;position:absolute;left:0;right:0;top:100%;z-index:10000;margin-top:6px;background:#fff;border:1px solid #e5e5e5;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:10px 0;text-align:left;min-width:280px;max-height:70vh;overflow:auto";
    host.appendChild(d);
    var timer = null, last = null;
    function draw(){
      var q = inp.value.trim(); if (!q) { d.style.display = "none"; return; }
      prods(function(l){
        if (inp.value.trim() !== q) return;
        var r = sMatch(l, q); last = r;
        var h = "";
        if (r.kor && r.used.kor) h += "<div style='margin:0 12px 8px;padding:10px 12px;border-radius:10px;background:#f3efff;font-size:13px'><span style='color:#aaa;text-decoration:line-through'>" + q.replace(/</g, "&lt;") + "</span> → <b>" + r.kor.w + "</b><div style='font-size:11px;color:#6a3fc8;margin-top:2px'>한영 전환으로 찾았어요</div></div>";
        else if (r.used.cho) h += "<div style='margin:0 12px 8px;font-size:12px;color:#6a3fc8'>초성으로 찾았어요</div>";
        else if (r.used.syn) h += "<div style='margin:0 12px 8px;font-size:12px;color:#6a3fc8'>'" + r.used.syn.from + "' 비슷한 말 '" + r.used.syn.to + "'도 같이 찾았어요</div>";
        if (!r.list.length) h += "<div style='padding:6px 14px;font-size:13px;color:#999'>찾는 상품이 없어요. 다른 말로 검색해 보세요.</div>";
        else {
          h += "<div style='padding:0 14px 4px;font-size:12px;font-weight:800;color:#999'>상품 " + r.list.length + "개</div>";
          r.list.slice(0, 6).forEach(function(o){ var x = o.x;
            h += "<a href='/product/detail.html?product_no=" + x.n + "' style='display:flex;gap:10px;align-items:center;padding:7px 14px;text-decoration:none;color:#222'>" +
              "<span class='dk-pc' style='flex:0 0 48px;width:48px;height:60px;border-radius:8px'><img src='" + x.im + "' alt=''></span>" +
              "<span style='flex:1;min-width:0'><span style='display:block;font-size:13px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>" + String(x.nm).replace(/</g, "&lt;") + "</span>" +
              "<b style='font-size:13px'>" + won(x.p) + "</b>" + (o.h.why ? " <span style='font-size:10px;color:#888;border:1px solid #ddd;border-radius:4px;padding:0 4px;margin-left:4px'>" + ({ kor: "한영 전환", cho: "초성", syn: "비슷한 말" })[o.h.why] + "</span>" : "") + "</span></a>";
          });
          if (r.list.length > 6) h += "<a href='#none' class='dk-sug-all' style='display:block;margin:6px 14px 0;padding:8px;border-radius:8px;background:#f5f5f5;text-align:center;font-size:12px;color:#333;text-decoration:none'>검색 결과 전체 보기 ›</a>";
        }
        d.innerHTML = h; d.style.display = "block";
      });
    }
    function target(){ var q = inp.value.trim(); if (last && last.kor && last.used.kor && !last.list.some(function(o){ return !o.h.why; })) return last.kor.w; return q; }
    inp.addEventListener("input", function(){ clearTimeout(timer); timer = setTimeout(draw, 180); });
    inp.addEventListener("focus", function(){ if (inp.value.trim()) draw(); });
    inp.addEventListener("blur", function(){ setTimeout(function(){ d.style.display = "none"; }, 200); });
    d.addEventListener("mousedown", function(e){ var a = e.target.closest("a"); if (!a) return; e.preventDefault(); if (a.className === "dk-sug-all") location.href = "/product/search.html?keyword=" + encodeURIComponent(target()); else location.href = a.getAttribute("href"); });
    var f = inp.form;
    if (f) f.addEventListener("submit", function(){ var t = target(); if (t && t !== inp.value.trim()) inp.value = t; }, true);
    inp.addEventListener("keydown", function(e){ if (e.key === "Enter") { var t = target(); if (t && t !== inp.value.trim()) inp.value = t; } });
  }
  function searchSug(){ pcCss(); [].forEach.call(document.querySelectorAll("input[name=keyword]"), sBox); }

  /* ---------- ⑩ 홈 숏폼 영상 칸 + 영상 속 상품 (2026-11-12 시온님) ----------
     영상 = 다꾸 저장소 kids-video.yml 이 상품 사진으로 만든 kids/v/*.mp4 (list.json). 홈 브랜드 칸 아래 가로 카드(보이면 소리 없이 재생),
     누르면 전체 화면 세로 피드(위아래로 넘김) + 아래 상품 카드(사진·이름·가격·바로가기). */
  var HV = "https://www.dagguu.com/kids/v/list.json";
  function homeVideos(){
    var p = location.pathname; if (!(p === "/" || p === "/index.html")) return;
    if (document.getElementById("dk-hv")) return;
    /* 2026-11-12 시온님 "shorts pick 을 맨 위로": 홈 맨 위 신상 칸(#dk-new) 바로 앞에 */
    var top = document.getElementById("dk-new");
    var at = document.getElementById("dk-brands") || document.querySelector(".dk-brands") || document.querySelector(".dk-hdbox");
    if (!(top && top.parentNode) && !(at && at.parentNode)) return;
    var sec = document.createElement("section"); sec.id = "dk-hv";
    if (top && top.parentNode) top.parentNode.insertBefore(sec, top);
    else if (at.classList && at.classList.contains("dk-hdbox")) at.parentNode.insertBefore(sec, at); else at.parentNode.insertBefore(sec, at.nextSibling);
    fetch(HV + "?d=" + new Date().toISOString().slice(0, 13)).then(function(r){ return r.json(); }).then(function(l){
      l = (l || []).slice(0, 12); if (!l.length) { sec.parentNode.removeChild(sec); return; }
      /* 2026-11-12 시온님 "깔끔한 느낌으로"(CREATOR PICK 참고): 가운데 카드 크게, 양옆 살짝 보이게, 아래 '상품 보기' */
      var st = "<style>#dk-hv{background:#f6f3ee;margin:0 0 10px;padding:28px 0 26px;text-align:center}" +
        "#dk-hv .hh{font-size:22px;letter-spacing:3px;font-weight:600;color:#111;margin:0}#dk-hv .hs{font-size:13px;color:#888;margin:6px 0 18px}" +
        "#dk-hv .hvr{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px calc(50% - min(31vw,150px)) 6px;-webkit-overflow-scrolling:touch;scrollbar-width:none}#dk-hv .hvr::-webkit-scrollbar{display:none}" +
        "#dk-hv .hvc{flex:0 0 min(62vw,300px);width:min(62vw,300px);scroll-snap-align:center;cursor:pointer;text-decoration:none;color:#222;transition:opacity .35s;opacity:.75}" +
        "#dk-hv .hvb{display:none!important}#dk-hv .hvc.on{opacity:1}#dk-hv .hvc,#dk-hv .hvv{box-sizing:border-box}#dk-hv .hvc{min-width:0;overflow:hidden}#dk-hv .hvm>span{flex:1;min-width:0;overflow:hidden}#dk-hv .hvv{height:auto}" +
        "@media(min-width:1025px){#dk-hv .hvr{max-width:1240px;margin:0 auto;padding:4px 20px 6px;scroll-snap-type:x proximity}#dk-hv .hvc{flex:0 0 calc((100% - 56px)/5);width:calc((100% - 56px)/5);max-width:calc((100% - 56px)/5);scroll-snap-align:start;opacity:1}}" +
        "#dk-hv .hvv{display:block;position:relative;width:100%;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#e9e4dc}#dk-hv .hvv video{width:100%;height:100%;object-fit:cover;display:block}" +
        "#dk-hv .hvb{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(20,20,20,.72);color:#fff;font-size:12px;font-weight:700;border-radius:999px;padding:7px 14px;white-space:nowrap}" +
        "#dk-hv .hvm{display:flex;align-items:center;gap:8px;margin:10px 4px 0;text-align:left}#dk-hv .hvm img{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:0 0 auto;background:#ddd}" +
        "#dk-hv .hvm b{font-size:13px;font-weight:700}#dk-hv .hvm span{display:block;font-size:12px;color:#888;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
        "#dk-hvf{position:fixed;inset:0;z-index:100000;background:#000;display:none}#dk-hvf .fs{height:100%;overflow-y:auto;scroll-snap-type:y mandatory}#dk-hvf .fs::-webkit-scrollbar{display:none}" +
        "#dk-hvf .sl{position:relative;height:100%;scroll-snap-align:start;display:flex;align-items:center;justify-content:center}#dk-hvf video{max-width:100%;max-height:100%;width:auto;height:100%;object-fit:contain}" +
        "#dk-hvf .pc{position:absolute;left:12px;right:12px;bottom:max(16px,env(safe-area-inset-bottom));max-width:480px;margin:0 auto;display:flex;gap:10px;align-items:center;background:#fff;border-radius:12px;padding:10px;text-decoration:none;color:#222}" +
        "#dk-hvf .bw{position:absolute;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));max-width:520px;margin:0 auto;padding:0 12px}#dk-hvf .bt{display:flex;justify-content:space-between;align-items:center;color:#fff;font-size:13px;margin-bottom:8px;text-shadow:0 1px 4px rgba(0,0,0,.6)}#dk-hvf .bt a{background:#fff;color:#111;font-size:12px;font-weight:800;border-radius:999px;padding:6px 12px;text-decoration:none;text-shadow:none}#dk-hvf .bl{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}#dk-hvf .bl::-webkit-scrollbar{display:none}#dk-hvf .bi{flex:0 0 108px;background:#fff;border-radius:10px;padding:6px;text-decoration:none;color:#222;border:2px solid transparent;transition:border-color .2s}#dk-hvf .bi.on{border-color:#6a3fc8}#dk-hvf .bi img{width:100%;height:110px;object-fit:cover;border-radius:6px;display:block}#dk-hvf .bi span{display:block;font-size:11px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#dk-hvf .bi b{font-size:12px}" +
        "#dk-hvf .tb{position:absolute;top:max(12px,env(safe-area-inset-top));left:0;right:0;display:flex;justify-content:space-between;padding:0 14px;z-index:2}#dk-hvf .tb a{color:#fff;font-size:26px;text-decoration:none;line-height:1;text-shadow:0 1px 4px rgba(0,0,0,.6)}</style>";
      var h = st + "<h3 class='hh'>SHORTS PICK</h3><p class='hs'>다꾸키즈가 직접 보고 고른 이번 주 신상</p><div class='hvr'>";
      l.forEach(function(x, i){ h += "<a class='hvc' data-i='" + i + "'><span class='hvv'><video muted playsinline loop preload='none' poster='" + x.poster + "' data-src='" + x.video + "'></video><span class='hvb'>" + (x.type === "brand" ? "브랜드 바로가기" : "상품 보기") + "</span></span>" +
        "<span class='hvm'><img src='" + x.img + "' alt=''><span style='min-width:0'><b>" + String(x.brand || "").replace(/</g, "") + "</b><span>" + (x.type === "brand" ? "신상 " + x.items.length + "종 · " + won(x.price) + "~" : String(x.name).replace(/</g, "&lt;") + " · " + won(x.price)) + "</span></span></span></a>"; });
      sec.innerHTML = h + "</div>";
      /* 2026-11-12 시온님: PC 는 스와이프가 안 돼서 양쪽 화살표 + 4초마다 자동으로 한 칸씩(마우스 올리면 멈춤) */
      if (window.matchMedia && matchMedia("(min-width:1025px)").matches) {
        var wr = document.createElement("div"); wr.style.cssText = "position:relative;max-width:1240px;margin:0 auto";
        var rw = sec.querySelector(".hvr"); rw.parentNode.insertBefore(wr, rw); wr.appendChild(rw);
        var ab = "position:absolute;top:38%;z-index:3;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.95);box-shadow:0 2px 10px rgba(0,0,0,.15);font-size:22px;color:#222;cursor:pointer;line-height:44px;padding:0";
        var bl = document.createElement("button"); bl.type = "button"; bl.textContent = "‹"; bl.setAttribute("aria-label", "이전"); bl.style.cssText = ab + ";left:4px";
        var br = document.createElement("button"); br.type = "button"; br.textContent = "›"; br.setAttribute("aria-label", "다음"); br.style.cssText = ab + ";right:4px";
        wr.appendChild(bl); wr.appendChild(br);
        function step(d){ var c = rw.querySelector(".hvc"); var w = c ? c.getBoundingClientRect().width + 14 : 260; var max = rw.scrollWidth - rw.clientWidth - 4;
          if (d > 0 && rw.scrollLeft >= max) rw.scrollTo({ left: 0, behavior: "smooth" }); else if (d < 0 && rw.scrollLeft <= 4) rw.scrollTo({ left: max + 4, behavior: "smooth" }); else rw.scrollBy({ left: d * w, behavior: "smooth" }); }
        bl.onclick = function(){ step(-1); }; br.onclick = function(){ step(1); };
        var hov = false; wr.addEventListener("mouseenter", function(){ hov = true; }); wr.addEventListener("mouseleave", function(){ hov = false; });
        setInterval(function(){ var ff = document.getElementById("dk-hvf"); if (!hov && !document.hidden && !dkBusy() && !(ff && ff.style.display === "block")) step(1); }, 4000);
      }
      var row = sec.querySelector(".hvr"), cards = sec.querySelectorAll(".hvc"), cur = -1, vis = false;
      var PC = window.matchMedia && matchMedia("(min-width:1025px)").matches;
      function pick(){
        if (PC) { var rr = row.getBoundingClientRect(); [].forEach.call(cards, function(c){ var r = c.getBoundingClientRect(), v = c.querySelector("video"), inV = vis && r.left >= rr.left - 10 && r.right <= rr.right + 10; c.classList.add("on"); if (inV) { if (!v.src) v.src = v.getAttribute("data-src"); var pr = v.play(); if (pr && pr.catch) pr.catch(function(){}); } else v.pause(); }); cur = -2; return; }
        var rc = row.getBoundingClientRect(), mid = rc.left + rc.width / 2, best = 0, bd = 1e9;
        [].forEach.call(cards, function(c, i){ var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = i; } });
        [].forEach.call(cards, function(c, i){ var v = c.querySelector("video"); if (i === best) { c.classList.add("on"); if (vis) { if (!v.src) v.src = v.getAttribute("data-src"); var pr = v.play(); if (pr && pr.catch) pr.catch(function(){}); } else v.pause(); } else { c.classList.remove("on"); v.pause(); } });
        cur = best;
      }
      var t; row.addEventListener("scroll", function(){ clearTimeout(t); t = setTimeout(pick, 90); });
      try { new IntersectionObserver(function(es){ vis = es[0].isIntersecting; pick(); }, { threshold: 0.4 }).observe(row); } catch(e){ vis = true; }
      setTimeout(pick, 50);
      [].forEach.call(cards, function(a, i){ a.onclick = function(e){ e.preventDefault(); if (cur !== -2 && i !== cur) { a.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); return; } hvOpen(l, i); }; });
    }).catch(function(){ if (sec.parentNode) sec.parentNode.removeChild(sec); });
  }
  function hvOpen(l, start){
    var f = document.getElementById("dk-hvf");
    if (!f) { f = document.createElement("div"); f.id = "dk-hvf"; document.body.appendChild(f); }
    var h = "<div class='tb'><a href='#none' class='mu'>🔇</a><a href='#none' class='x'>✕</a></div><div class='fs'>";
    l.forEach(function(x){
      if (x.type === "brand") {
        h += "<div class='sl'><video playsinline loop muted preload='none' poster='" + x.poster + "' data-src='" + x.video + "' data-seg='" + (x.seg || 1.32) + "'></video>" +
          "<div class='bw'><div class='bt'><b>" + String(x.brand).replace(/</g, "") + " · 영상 속 상품 " + x.items.length + "</b><a href='" + x.url + "'>브랜드 바로가기 ›</a></div><div class='bl'>" +
          x.items.map(function(it, j){ return "<a class='bi' data-j='" + j + "' href='" + it.url + "'><img src='" + it.img + "' alt=''><span>" + String(it.name).replace(/</g, "&lt;") + "</span><b>" + won(it.price) + "</b></a>"; }).join("") + "</div></div></div>";
        return;
      }
      h += "<div class='sl'><video playsinline loop muted preload='none' poster='" + x.poster + "' data-src='" + x.video + "'></video>" +
      "<a class='pc' href='" + x.url + "'><img src='" + x.img + "' alt='' style='width:52px;height:64px;object-fit:cover;border-radius:8px;flex:0 0 auto'><span style='flex:1;min-width:0'><span style='display:block;font-size:11px;color:#888'>영상 속 상품</span><span style='display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>" + String(x.name).replace(/</g, "&lt;") + "</span><b style='font-size:15px'>" + won(x.price) + "</b></span><span style='flex:0 0 auto;background:#111;color:#fff;font-size:12px;font-weight:700;border-radius:8px;padding:8px 12px'>바로가기</span></a></div>"; });
    f.innerHTML = h + "</div>"; f.style.display = "block"; document.documentElement.style.overflow = "hidden";
    var fs = f.querySelector(".fs"), vs = f.querySelectorAll("video"), muted = true;
    function playVis(){ [].forEach.call(vs, function(v){ var r = v.parentNode.getBoundingClientRect(); if (Math.abs(r.top) < r.height / 2) { if (!v.src) v.src = v.getAttribute("data-src"); v.muted = muted; var p = v.play(); if (p && p.catch) p.catch(function(){ v.muted = true; v.play(); }); } else v.pause(); }); }
    fs.scrollTop = start * fs.clientHeight; setTimeout(playVis, 60);
    [].forEach.call(vs, function(v){ var seg = parseFloat(v.getAttribute("data-seg") || "0"); if (!seg) return; var last = -1, bis = v.parentNode.querySelectorAll(".bi");
      v.addEventListener("timeupdate", function(){ var j = Math.min(bis.length - 1, Math.floor(v.currentTime / seg)); if (j === last) return; last = j;
        [].forEach.call(bis, function(b, k){ b.classList.toggle("on", k === j); }); var b = bis[j]; if (b) { var bl = b.parentNode; bl.scrollTo({ left: b.offsetLeft - bl.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" }); } }); });
    var t; fs.addEventListener("scroll", function(){ clearTimeout(t); t = setTimeout(playVis, 120); });
    f.querySelector(".x").onclick = function(e){ e.preventDefault(); [].forEach.call(vs, function(v){ v.pause(); }); f.style.display = "none"; document.documentElement.style.overflow = ""; };
    f.querySelector(".mu").onclick = function(e){ e.preventDefault(); muted = !muted; this.textContent = muted ? "🔇" : "🔊"; playVis(); };
  }

  /* ---------- ⑪ 검색창 인기 검색어 바로 보이기 (2026-11-12 시온님 "서치에서 바로 확인할 수 있게") ---------- */
  /* 2026-11-22 시온님 "검색어 1~10 인기상품 브랜드명으로" (셀러퀸즈 판매 순·인기상품 브랜드) */
  /* 2026-12-30 시온님 "인기검색어 1.세일미니로브 2.세일디그린 3.세일보니토 등등" — 보이는 글자는 붙여 쓰고, 검색은 "세일 브랜드"(상품명 "(세일) 브랜드 …"에 걸림) */
  var KW2 = ["세일", "미니로브", "디그린", "아토메메", "아오스타", "콘", "보니토", "블랙빈", "미니멀", "바나나제이"];  /* 2026-12-30 18:36 시온님 "1위 세일, 2위 미니로브, 3위 디그린 등등" */
  function kwQ(k){ return /^세일./.test(k) ? "세일 " + k.slice(2) : k; }
  /* 2026-11-12 시온님: 홈 친구 초대 배너 → 마이페이지 맨 위(우리 아이 정보 위)에 초대 칸 */
  function inviteTop(){
    if (location.pathname.indexOf("/myshop/index.html") !== 0 && location.pathname !== "/myshop/") return;
    var kb = document.getElementById("dk-kidbox"); if (!kb || document.getElementById("dk-invite")) return;
    var iv = [].filter.call(document.querySelectorAll("div.invite"), function(x){ return x.offsetParent && x.querySelector("input"); })[0]; if (!iv) return;
    var inp = iv.querySelector("input"); if (!inp) return;
    /* 2026-11-14 시온님: 상품 공유 창(💌 이 옷 친구에게 알려주기)처럼 다시 그림. 카페24 기본 칸(주소·주소복사·안내)은 숨기고 주소 값만 씀. */
    if (!document.getElementById("dk-iv-css")) { var st = document.createElement("style"); st.id = "dk-iv-css"; st.textContent =
      "#dk-invite{max-width:720px;margin:16px auto 20px!important;padding:20px 16px 18px!important;border:0!important;border-radius:22px!important;background:#fff!important;box-shadow:0 4px 18px rgba(80,40,160,.10);box-sizing:border-box;text-align:center}" +
      "#dk-invite>*:not(.dkiv){display:none!important}" +
      "#dk-invite .ivtop{display:flex;align-items:center;gap:10px;padding:14px 14px 14px 16px;border:1px solid #ebe4ff;border-radius:16px;text-align:left;box-shadow:0 2px 10px rgba(80,40,160,.06)}" +
      "#dk-invite .ivtop b{flex:1;font-size:15px;font-weight:700;color:#222;line-height:1.4}" +
      "#dk-invite .ivtop a{flex:0 0 auto;background:#6a3fc8;color:#fff;font-size:14px;font-weight:700;border-radius:999px;padding:9px 16px;text-decoration:none}" +
      "#dk-invite .ivico{font-size:30px;margin:4px 0 2px}" +
      "#dk-invite h3{font-size:17px;font-weight:800;margin:0 0 6px;color:#222}" +
      "#dk-invite .ivsub{font-size:12.5px;color:#777;margin:0 0 16px}" +
      "#dk-invite .ivbtn{display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;border:0;border-radius:18px;padding:12px 14px;margin:0 0 8px;text-align:left;cursor:pointer;text-decoration:none;font-family:inherit}" +
      "#dk-invite .ivbtn i{font-style:normal;font-size:24px;flex:0 0 auto}" +
      "#dk-invite .ivbtn b{display:block;font-size:14.5px;font-weight:800}" +
      "#dk-invite .ivbtn small{display:block;font-size:12px;margin-top:2px}" +
      "#dk-invite .ivg{background:#f3f3f5;color:#222}#dk-invite .ivg small{color:#777}" +
      "#dk-invite .ivp{background:#6a3fc8;color:#fff}#dk-invite .ivp small{color:#e6dcff}" +
      "#dk-invite .ivnote{font-size:12px;color:#999;line-height:1.6;margin:6px 0 0}";
      document.head.appendChild(st); }
    iv.id = "dk-invite";
    var code = ""; try { code = localStorage.getItem("dk_dpme") || ""; } catch (e) {}
    var w = document.createElement("div"); w.className = "dkiv";
    w.innerHTML = "<div class='ivico'>💌</div><h3>친구 초대하고 함께 적립받기</h3><p class='ivsub'>친구가 내 링크로 가입하면 친구도 나도 1,000원</p>" +
      "<button type='button' class='ivbtn ivg' data-iv='share'><i>💬</i><span><b>친구 초대하기</b><small>카톡·문자로 초대 링크를 바로 보내요</small></span></button>" +
      (code ? "<button type='button' class='ivbtn ivp' data-iv='copy'><i>🎁</i><span><b>공유하고 최대 10% 적립받기</b><small>내 링크(" + code + ")를 복사해요</small></span></button>"
            : "<a class='ivbtn ivp' href='https://partners.dagguu.com/#/dp' target='_blank' rel='noopener'><i>🎁</i><span><b>공유하고 최대 10% 적립받기</b><small>1분 가입하고 내 수익 링크 만들기</small></span></a>") +
      "<p class='ivnote'>" + (code ? "친구가 링크를 누른 날부터 30일 동안 사는 옷 모두 적립(등급별 3~10%) · 링크를 다시 보내면 30일이 다시 시작돼요" : "가입하면 내 링크로 친구가 산 옷의 3%가 적립돼요") + "</p>";
    iv.insertBefore(w, iv.firstChild);
    function url(){ var u = inp.value || location.origin + "/"; if (code && u.indexOf("pt=") < 0) u += (u.indexOf("?") < 0 ? "?" : "&") + "pt=" + code; return u.replace(/^http:/, "https:"); }
    function toast(t){ try { shCss(); shToast(t); } catch (e) { alert(t); } }
    function copy(){ var u = url(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function(){ toast("링크를 복사했어요 💜"); }, function(){ prompt("아래 링크를 복사해 주세요", u); }); else prompt("아래 링크를 복사해 주세요", u); }
    w.addEventListener("click", function(e){
      var b = e.target.closest("[data-iv]"); if (!b) return;
      if (b.getAttribute("data-iv") === "share" && navigator.share) { navigator.share({ title: "다꾸키즈", text: "다꾸키즈에 가입하면 적립금 1,000원을 받아요 💜", url: url() }).catch(function(){}); }
      else copy();
    });
    kb.parentNode.insertBefore(iv, kb);
    if (location.hash === "#dk-invite") setTimeout(function(){ window.scrollTo({ top: iv.getBoundingClientRect().top + window.pageYOffset - 140, behavior: "smooth" }); }, 300);
  }
  /* 2026-11-17 시온님 "크리스마스 상품 기준이 뭐야? 느낌이 안 나": 카페24 검색은 예전 '크리스마스룩' 검색어가 붙은 도트리본·트리플 상품까지 보여 줘서,
     🎄크리스마스 메뉴 화면은 상품 이름에 크리스마스·산타·루돌프·눈사람 등이 실제로 들어간 상품만 직접 모아 보여 줌 */
  var XMAS_WORDS = ["크리스마스", "산타", "루돌프", "눈사람", "홀리데이", "캐롤", "노엘", "썰매", "진저", "트리베어"];
  function xmasPage(){
    if (location.pathname.indexOf("/product/search.html") !== 0) return;
    var q = ""; try { q = (new URLSearchParams(location.search).get("keyword") || "").trim(); } catch(e){}
    if (q !== "크리스마스" || document.getElementById("dk-xmas-list")) return;
    var box = document.createElement("div"); box.id = "dk-xmas-list";
    box.innerHTML = "<p style='text-align:center;color:#888;padding:40px 0'>크리스마스 상품을 모으는 중이에요…</p>";
    var anchor = document.querySelector(".xans-search-result, ul.prdList");
    var host = anchor ? (anchor.closest(".xans-search-result") || anchor.parentNode) : document.querySelector("#contents");
    if (!host) return;
    host.parentNode.insertBefore(box, host);
    var st = document.createElement("style"); st.textContent = ".xans-search-result,.xans-search-paging,.xans-product-normalpaging,ul.prdList{display:none!important}#dk-xmas-list .g{display:grid;grid-template-columns:repeat(2,1fr);gap:18px 12px;padding:6px 14px 40px;max-width:1240px;margin:0 auto}@media(min-width:1025px){#dk-xmas-list .g{grid-template-columns:repeat(4,1fr);gap:28px 20px}}#dk-xmas-list a{color:#222;text-decoration:none}#dk-xmas-list .pc{aspect-ratio:4/5}#dk-xmas-list .nm{font-size:13px;margin-top:8px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#dk-xmas-list .pr{font-size:14px;font-weight:700;margin-top:4px}"; document.head.appendChild(st);
    var got = {}, list = [], i = 0;
    function next(){
      if (i >= XMAS_WORDS.length) return draw();
      var w = XMAS_WORDS[i++];
      fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&limit=100&product_name=" + encodeURIComponent(w) + "&fields=product_no,product_name,price,list_image,sold_out", { headers: { "X-Cafe24-Client-Id": CID } })
        .then(function(r){ return r.json(); }).then(function(j){
          (j.products || []).forEach(function(x){ if (!got[x.product_no] && x.sold_out !== "T" && !/산타바바라/.test(x.product_name)) { got[x.product_no] = 1; list.push(x); } });
        }).catch(function(){}).then(function(){ setTimeout(next, 350); });
    }
    function draw(){
      list.sort(function(a, b){ return b.product_no - a.product_no; });
      if (!list.length) { box.innerHTML = "<p style='text-align:center;color:#888;padding:40px 0'>지금은 크리스마스 상품이 없어요</p>"; return; }
      var h = "<p style='text-align:center;font-size:13px;color:#1a7f37;margin:4px 0 14px'>🎄 크리스마스 상품 " + list.length + "개 · 11월 27일(금)까지 주문받아요</p><div class='g'>";
      list.forEach(function(x){
        h += "<a href='/product/detail.html?product_no=" + x.product_no + "'><span class='dk-pc pc'><img src='" + (x.list_image || "") + "' alt='' loading='lazy'></span><div class='nm'>" + x.product_name + "</div><div class='pr'>" + Math.round(parseFloat(x.price) || 0).toLocaleString() + "원</div></a>";
      });
      box.innerHTML = h + "</div>";
    }
    next();
  }
  /* 2026-11-18 시온님 "커플룩 메뉴, 같은 옷 엄마·아이 같이 입는 패밀리룩 모아줘": kids/couple.json(한 상품에 아이·어른 사이즈 / 엄마·아이 같은 디자인 두 상품) → search.html?keyword=커플룩 화면을 직접 그림 */
  function couplePage(){
    if (location.pathname.indexOf("/product/search.html") !== 0) return;
    var q = ""; try { q = (new URLSearchParams(location.search).get("keyword") || "").trim(); } catch(e){}
    if (q !== "커플룩" || document.getElementById("dk-couple")) return;
    var box = document.createElement("div"); box.id = "dk-couple";
    box.innerHTML = "<p style='text-align:center;color:#888;padding:40px 0'>커플룩 상품을 모으는 중이에요…</p>";
    var anchor = document.querySelector(".xans-search-result, ul.prdList");
    var host = anchor ? (anchor.closest(".xans-search-result") || anchor.parentNode) : document.querySelector("#contents");
    if (!host) return;
    host.parentNode.insertBefore(box, host);
    var st = document.createElement("style"); st.textContent = ".xans-search-result,.xans-search-paging,.xans-product-normalpaging,ul.prdList,.xans-search-noresult,p.noData{display:none!important}#dk-couple{max-width:1240px;margin:0 auto;padding:6px 14px 40px}#dk-couple .cg{display:grid;grid-template-columns:1fr;gap:16px}@media(min-width:1025px){#dk-couple .cg{grid-template-columns:1fr 1fr}}#dk-couple .grp{border:1px solid #f0e3ea;border-radius:16px;padding:12px;background:#fffafc}#dk-couple .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}#dk-couple a{color:#222;text-decoration:none}#dk-couple .pc{aspect-ratio:4/5}#dk-couple .lb{display:inline-block;font-size:11px;font-weight:700;color:#fff;background:#c2185b;border-radius:10px;padding:2px 8px;margin-top:8px}#dk-couple .lb.k{background:#6a3fc8}#dk-couple .nm{font-size:13px;margin-top:5px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#dk-couple .pr{font-size:14px;font-weight:700;margin-top:3px}#dk-couple .one{display:grid;grid-template-columns:44% 1fr;gap:12px;align-items:center}"; document.head.appendChild(st);
    fetch("https://www.dagguu.com/kids/couple.json?d=" + new Date().toISOString().slice(0, 10)).then(function(r){ return r.json(); }).then(function(j){
      var g = j.g || [], nos = [];
      g.forEach(function(x){ [x.one, x.mom, x.kid].forEach(function(n){ if (n) nos.push(n); }); });
      return fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&limit=100&product_no=" + nos.join(",") + "&fields=product_no,product_name,price,list_image,sold_out", { headers: { "X-Cafe24-Client-Id": CID } }).then(function(r){ return r.json(); }).then(function(pj){
        var P = {}; (pj.products || []).forEach(function(p){ if (p.sold_out !== "T") P[p.product_no] = p; });
        var e = function(v){ return String(v).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
        var card = function(p, lb, k){ return "<a href='/product/detail.html?product_no=" + p.product_no + "'><span class='dk-pc pc'><img src='" + e(p.list_image || "") + "' alt='' loading='lazy'></span><span class='lb" + (k ? " k" : "") + "'>" + lb + "</span><div class='nm'>" + e(p.product_name) + "</div><div class='pr'>" + Math.round(parseFloat(p.price) || 0).toLocaleString() + "원</div></a>"; };
        var h = "", cnt = 0;
        g.forEach(function(x){
          if (x.one && P[x.one]) { cnt++; h += "<div class='grp'><div class='one'>" + card(P[x.one], "엄마·아이 함께", 0) + "<div style='font-size:13px;color:#555;line-height:1.6'>👩‍👧 한 상품에 <b>아이와 어른 사이즈</b>가 같이 있어요<br><span style='color:#c2185b;font-weight:700'>" + e(x.n || "") + "</span><br><span style='font-size:12px;color:#999'>옵션에서 사이즈를 골라 함께 담아 주세요</span></div></div></div>"; }
          else if (x.mom && x.kid && P[x.mom] && P[x.kid]) { cnt++; h += "<div class='grp'><div class='row'>" + card(P[x.mom], "엄마", 0) + card(P[x.kid], "아이", 1) + "</div></div>"; }
        });
        box.innerHTML = cnt ? "<p style='text-align:center;font-size:13px;color:#c2185b;margin:4px 0 14px'>👩‍👧 엄마와 아이가 같은 옷으로 맞춰 입는 커플룩 · " + cnt + "가지</p><div class='cg'>" + h + "</div>" : "<p style='text-align:center;color:#888;padding:40px 0'>지금은 커플룩 상품이 없어요</p>";
      });
    }).catch(function(){ box.innerHTML = "<p style='text-align:center;color:#888;padding:40px 0'>잠시 후 다시 시도해 주세요</p>"; });
  }
  /* 2026-12-17 시온님 "상단메뉴 공구 클릭하면 아래에서 소분류로 [공구/슈] [공구/더] 이런식으로": 공구 분류(75) 화면 위에 거래처 글자별 칩, 누르면 ?g=글자 로 그 상품만 그림(공개 API 분류 75 전체에서 이름 [ … /글자] 로 거름, 가격은 공구 혜택 5 의 100원 할인을 뺀 화면 가격) */
  /* 공구 화면 맨 위 상품 = 그 주 카톡 채널 소식에 고른 공구(시온님이 고름, 쇼핑몰 config gonggu_top 과 같게) */
  var GG_TOP = [3937, 4285, 4177, 4511, 4096];
  function gongguSub(){
    if (location.pathname.indexOf("/product/list.html") !== 0) return;
    var sp; try { sp = new URLSearchParams(location.search); } catch(e){ return; }
    if (sp.get("cate_no") !== "75" || document.getElementById("dk-ggsub")) return;
    var sel = sp.get("g") || "";
    var anchor = document.querySelector("ul.prdList");
    var host = anchor ? (anchor.closest(".xans-product-normalpackage, .xans-product-listnormal") || anchor.parentNode) : document.querySelector("#contents");
    if (!host) return;
    var bar = document.createElement("div"); bar.id = "dk-ggsub";
    bar.innerHTML = "<p style='text-align:center;color:#999;font-size:12px;padding:8px 0'>소분류를 불러오는 중이에요…</p>";
    host.parentNode.insertBefore(bar, host);
    var css = "#dk-ggsub{max-width:1240px;margin:0 auto;padding:6px 14px 4px}#dk-ggsub .ch{display:flex;flex-wrap:nowrap;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;margin:4px -14px 14px;padding:2px 14px 4px}#dk-ggsub .ch::-webkit-scrollbar{display:none}#dk-ggsub .ch a{flex:0 0 auto;white-space:nowrap}#dk-ggsub .ch a{font-size:13px;font-weight:600;color:#444;border:1px solid #ddd;border-radius:18px;padding:6px 12px;text-decoration:none;background:#fff}#dk-ggsub .ch a.on{background:#6a3fc8;border-color:#6a3fc8;color:#fff}#dk-ggsub .ch small{font-weight:400;opacity:.75;margin-left:3px}#dk-ggsub .g{display:grid;grid-template-columns:repeat(2,1fr);gap:18px 12px;padding:6px 0 40px}@media(min-width:1025px){#dk-ggsub .g{grid-template-columns:repeat(4,1fr);gap:28px 20px}}#dk-ggsub .g a{color:#222;text-decoration:none}#dk-ggsub .pc{aspect-ratio:4/5}#dk-ggsub .nm{font-size:13px;margin-top:8px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#dk-ggsub .pr{font-size:14px;font-weight:700;margin-top:4px}";
    /* 2026-12-22 시온님 "전체보기에 원더베베가 안 보여, 최근 올린 상품을 위로, 카톡소식 상품을 제일 위에": 전체도 직접 그림(분류 75+71, GG_TOP 먼저 → 최근 등록 순) */
    css += ".xans-product-normalpackage ul.prdList,.xans-product-listnormal,.xans-product-normalpaging,.xans-product-orderby,.normalpackage_box .prdCount{display:none!important}";
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var all = [], off = 0, cat = 75, seen = {};
    function tagOf(n){ var m = /^\s*\[([^\]]*)\]/.exec(n || ""); if (!m) return ""; var p = m[1].split("/"); var t = p[p.length - 1].trim(); return (t.length === 1) ? t : ""; }
    function head(n){ var m = /^\s*\[([^\]]*)\]/.exec(n || ""); if (!m) return ""; var p = m[1].split("/"); return /단독/.test(m[1]) && !/공구/.test(m[1]) ? "단독" : "공구"; }
    /* 2026-12-23 시온님 "공구 메뉴 상품이 너무 느리게 로딩": 예전엔 100개씩 6번(0.7초 쉬며) 다 받은 뒤에야 그려서 약 7초 → 첫 100개 받자마자 그리고 받을 때마다 이어 그림, 다 받은 목록은 30분 sessionStorage(dk_gg_all)에 기억해 다시 들어오면 바로 그림 */
    var GG_ALL = "dk_gg_all";
    try { var c0 = JSON.parse(sessionStorage.getItem(GG_ALL) || "null"); if (c0 && Date.now() - c0.t < 1800000 && c0.l && c0.l.length) { all = c0.l; draw(); return; } } catch(x){}
    function page(){
      /* 2026-12-22: 새로 올린 공구가 밤 정리 전이라 분류 75 에 아직 없을 수 있어 분류 71(공구·거래처 직배송)도 같이 읽음 */
      fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&category=" + cat + "&limit=100&offset=" + off + "&fields=product_no,product_name,price,list_image,sold_out", { headers: { "X-Cafe24-Client-Id": CID } })
        .then(function(r){ if (!r.ok) throw r.status; return r.json(); }).then(function(j){
          var ps = j.products || [], n0 = all.length;
          ps.forEach(function(x){ if (!seen[x.product_no]) { seen[x.product_no] = 1; all.push(x); } });
          if (all.length > n0) draw();
          if (ps.length === 100 && off < 900) { off += 100; setTimeout(page, 700); }
          else if (cat === 75) { cat = 71; off = 0; setTimeout(page, 700); }
          else { draw(); try { sessionStorage.setItem(GG_ALL, JSON.stringify({ t: Date.now(), l: all })); } catch(x){} }
        }).catch(function(){ if ((page.r = (page.r || 0) + 1) <= 4) setTimeout(page, 1500); else draw(); });
    }
    function draw(){
      var cnt = {}, hd = {};
      all.forEach(function(x){ var t = tagOf(x.product_name); if (t) { cnt[t] = (cnt[t] || 0) + 1; hd[t] = hd[t] || head(x.product_name); } });
      var keys = Object.keys(cnt).sort(function(a, b){ return cnt[b] - cnt[a]; });
      var e = function(v){ return String(v).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
      /* 2026-12-22 시온님 "공동구매 배송은 /노 /더 /우 /꼬 등 끼리 합배송 된다는 설명을 사이트에" */
      var ex = keys.filter(function(k){ return GG_SHIP.indexOf(k) >= 0; }).slice(0, 5).map(function(k){ return "[공구/" + e(k) + "]"; });
      var tg0 = sel && GG_SHIP.indexOf(sel) >= 0 ? "[공구/" + e(sel) + "]" : "";
      var h = "<div class='dk-ggship' style='max-width:720px;margin:0 auto 16px;padding:12px 16px;border-radius:12px;background:#f6f2ff;border:1px solid #e1d6fb;font-size:14px;line-height:1.8;color:#3b2a73'>" +
        "<b>📦 공구 배송 안내</b><br>" +
        "✔ " + (tg0 ? "<b>" + tg0 + "끼리 합배송</b>" : "<b>같은 업체끼리 합배송</b> <span style='color:#8a7bb8'>(예: [공구/노]+[공구/노])</span>") + "<br>" +
        "✔ 배송비 업체별 <b>3,500원</b><br>" +
        "✔ 일반 상품과 따로 배송 · 5만원 무료배송 제외<br>" + ggFreeBtn("gglist") + "</div>";
      h += "<div class='ch'><a href='/product/list.html?cate_no=75'" + (sel ? "" : " class='on'") + ">전체<small>" + all.length + "</small></a>";
      keys.forEach(function(k){ h += "<a href='/product/list.html?cate_no=75&g=" + encodeURIComponent(k) + "'" + (sel === k ? " class='on'" : "") + ">[" + hd[k] + "/" + e(k) + "]<small>" + cnt[k] + "</small></a>"; });
      h += "</div>";
      {
        var list = all.filter(function(x){ return (!sel || tagOf(x.product_name) === sel) && x.sold_out !== "T"; }).sort(function(a, b){
          var ia = GG_TOP.indexOf(a.product_no), ib = GG_TOP.indexOf(b.product_no);
          if (ia >= 0 || ib >= 0) return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
          return b.product_no - a.product_no; });
        h += list.length ? "<div class='g'>" + list.map(function(x){ return "<a href='/product/detail.html?product_no=" + x.product_no + "'><span class='dk-pc pc'><img src='" + e(x.list_image || "") + "' alt='' loading='lazy'></span><div class='nm'>" + e(x.product_name) + "</div><div class='pr'>" + Math.max(0, Math.round(parseFloat(x.price) || 0) - 100).toLocaleString() + "원</div></a>"; }).join("") + "</div>" : "<p style='text-align:center;color:#888;padding:40px 0'>지금은 이 공구 상품이 없어요</p>";
      }
      bar.innerHTML = h;
      try { var on = bar.querySelector(".ch a.on"); if (on && sel) on.parentNode.scrollLeft = on.offsetLeft - 40; } catch(x){}
    }
    page();
  }
  /* 2026-12-30 시온님: 26겨울 세일(79) 분류 화면의 "💜신상품💜" 칸 → "26마감세일" + 안내 */
  function saleListTitle(){
    var u = location.pathname + location.search;
    if (!/cate_no=79(\D|$)/.test(u) && !/\/category\/[^\/]+\/79\/?$/.test(location.pathname)) return;
    [].forEach.call(document.querySelectorAll("[data-ez-module^='product-listnew']"), function(m){
      var t = m.querySelector("[data-ez-role=title]"), sb = m.querySelector("[data-ez-role=subtitle]");
      if (t && t.textContent !== "26마감세일") t.textContent = "26마감세일";
      if (sb && sb.getAttribute("data-dksale") !== "1") { sb.setAttribute("data-dksale", "1"); sb.textContent = "겨울마감 세일가로 판매해요. 주문 후에 품절로 취소 될 수 있어요."; }
    });
  }
  var MENU_KW = ["양말", "실내복", "1+1", "크리스마스", "기획", "커플룩"];
  function kwAlways(){
    if (!document.getElementById("dk-kw2-css")) { var st = document.createElement("style"); st.id = "dk-kw2-css"; st.textContent = ".dk-kw{display:none!important}.xans-layout-searchheader{background:#fff!important;height:auto!important;max-height:100vh;overflow-y:auto;padding-bottom:40px!important;box-shadow:0 8px 20px rgba(0,0,0,.08)}"; document.head.appendChild(st); }
    /* 2026-11-12 시온님: 상단 메뉴(양말·실내복)로 들어온 검색 결과 화면에는 '상품검색' 칸을 숨김 */
    if (location.pathname.indexOf("/product/search.html") === 0) {
      var q = ""; try { q = new URLSearchParams(location.search).get("keyword") || ""; } catch(e){}
      if (MENU_KW.indexOf(q.trim()) >= 0 && !document.documentElement.getAttribute("data-dkmenu")) { document.documentElement.setAttribute("data-dkmenu", "1"); var sf = document.querySelector("form.searchField"); if (sf) sf.style.display = "none"; var h2 = document.querySelector(".titleArea h2"); if (h2) h2.textContent = q.trim(); }
    }
    [].forEach.call(document.querySelectorAll(".dk-kw a[data-k]"), function(a, i){ var k = KW2[i % 10]; if (a.getAttribute("data-k") === k) return; a.setAttribute("data-k", k); try { a.href = "/product/search.html?keyword=" + encodeURIComponent(kwQ(k)); } catch(x){} var b = a.querySelector("b"); a.textContent = ""; if (b) a.appendChild(b); a.appendChild(document.createTextNode(k)); });
    [].forEach.call(document.querySelectorAll(".dk-kw2"), function(d){ if (!d.closest(".xans-layout-searchheader")) d.parentNode.removeChild(d); });
    var lay = document.querySelector(".xans-layout-searchheader"); if (!lay) return;
    var inp = lay.querySelector("input[name=keyword]"); if (!inp || lay.querySelector(".dk-kw2")) return;
    var d = document.createElement("div"); d.className = "dk-kw2";
    d.style.cssText = "max-width:650px;margin:22px auto 0;padding:0 4px;text-align:left";
    var h = "<div style='font-size:14px;font-weight:800;color:#222;margin-bottom:12px'>🔥 인기 검색어</div><div style='display:grid;grid-template-columns:1fr 1fr;gap:8px 18px'>";
    KW2.forEach(function(k, i){ h += "<a href='/product/search.html?keyword=" + encodeURIComponent(kwQ(k)) + "' style='display:flex;gap:10px;align-items:center;font-size:14px;color:#333;text-decoration:none;padding:4px 0'><b style='width:18px;color:" + (i < 3 ? "#6a3fc8" : "#aaa") + "'>" + (i + 1) + "</b>" + k + "</a>"; });
    d.innerHTML = h + "</div>";
    var fs = inp.closest("fieldset"); if (fs && fs.parentNode === lay) lay.insertBefore(d, fs.nextSibling); else lay.appendChild(d);
    var v0 = inp.value;
    function upd(){ d.style.display = inp.value.trim() && inp.value !== v0 ? "none" : "block"; }
    inp.addEventListener("input", upd); upd();
  }
  /* ---------- ⑫ 상품 목록 끝없이 이어 보기 (2026-11-12 시온님 "페이지 안 넘겨도 계속 스크롤하면 상품") ---------- */
  function infList(){
    if (window.dkInf) return;
    var pg = document.querySelector(".xans-product-normalpaging, .xans-search-paging");
    var ul = document.querySelector(".xans-product-normalpackage ul.prdList, .xans-search-result ul.prdList");
    if (!pg || !ul) return;
    function nextOf(root){ var a = [].filter.call(root.querySelectorAll("a"), function(x){ return /다음 페이지/.test(x.textContent); })[0]; var href = a && a.getAttribute("href"); if (!href || href === "#none") return null; var u = new URL(href, location.href); return u.href; }
    var next = nextOf(pg); if (!next) return;
    window.dkInf = 1;
    var curPage = (location.search.match(/[?&]page=([0-9]+)/) || [0, 1])[1];
    pg.style.display = "none";
    var sen = document.createElement("div"); sen.id = "dk-inf"; sen.style.cssText = "padding:24px 0 40px;text-align:center;font-size:13px;color:#999";
    sen.textContent = "상품을 더 불러오는 중…";
    pg.parentNode.insertBefore(sen, pg.nextSibling);
    var busy = false;
    function load(){
      if (busy || !next) return; busy = true;
      fetch(next, { credentials: "include" }).then(function(r){ return r.text(); }).then(function(h){
        var d = new DOMParser().parseFromString(h, "text/html");
        var lis = d.querySelectorAll(".xans-product-normalpackage ul.prdList > li, .xans-search-result ul.prdList > li");
        var seen = {}; [].forEach.call(ul.querySelectorAll(":scope > li[id]"), function(li){ seen[li.id] = 1; });
        [].forEach.call(lis, function(li){ if (li.id && seen[li.id]) return; ul.appendChild(document.importNode(li, true)); });
        var p2 = d.querySelector(".xans-product-normalpaging, .xans-search-paging");
        next = p2 ? nextOf(p2) : null;
        busy = false;
        if (!next) sen.textContent = "모든 상품을 다 봤어요 💜";
        try { cpList(); } catch(e){}
        if (next && sen.getBoundingClientRect().top < innerHeight + 900) load();
      }).catch(function(){ busy = false; sen.innerHTML = "<a href='" + next + "' style='color:#6a3fc8'>다음 상품 보기 ›</a>"; next = null; });
    }
    function near(){ if (sen.getBoundingClientRect().top < innerHeight + 900) load(); }
    try { new IntersectionObserver(function(es){ if (es[0].isIntersecting) load(); }, { rootMargin: "900px 0px" }).observe(sen); } catch(e){}
    addEventListener("scroll", function(){ clearTimeout(window.dkInfT); window.dkInfT = setTimeout(near, 120); }, { passive: true });
    setTimeout(near, 800);
  }

  /* ---------- ⑪ 홈 끝없는 상품 목록 (2026-11-12 시온님 "홈화면에서 스크롤이 멈추지 않도록 상품을 계속") ----------
     홈 마지막 상품 칸 아래에 "전체 상품" 칸을 만들고, 신상품 분류(54) 목록 페이지를 차례로 읽어 카드를 이어 붙임. 홈에 이미 있는 상품은 건너뜀. */
  function homeInf(){
    var p = location.pathname; if (!(p === "/" || p === "/index.html") || document.getElementById("dk-all")) return;
    var secs = [].filter.call(document.querySelectorAll(".dk-sec"), function(s){ return s.querySelector("ul.prdList"); });
    if (!secs.length) return;
    var last = secs[secs.length - 1], cls = (last.querySelector("ul.prdList").className || "prdList grid4");
    var ag = ageGet(), cate = ag ? AGE[ag][1] : 54;
    var sec = document.createElement("section"); sec.className = "dk-sec"; sec.id = "dk-all";
    sec.innerHTML = ag ? "<h2>" + AGE[ag][2] + " " + AGE[ag][0] + " <em>신상품</em></h2><p>" + AGE[ag][3] + " 아이옷만 모아 봤어요</p><div class='ec-base-product'><ul class='" + cls + "'></ul></div>"
      : "<h2>🛍️ 다꾸키즈 <em>전체 상품</em></h2><p>다꾸키즈의 모든 상품을 모아 봤어요</p><div class='ec-base-product'><ul class='" + cls + "'></ul></div>";
    if (ag) { secs[0].parentNode.insertBefore(sec, secs[0]); secs.forEach(function(x){ x.style.display = "none"; }); }
    else last.parentNode.insertBefore(sec, last.nextSibling);
    var ul = sec.querySelector("ul");
    var sen = document.createElement("div"); sen.style.cssText = "padding:24px 0 40px;text-align:center;font-size:13px;color:#999"; sen.textContent = "상품을 더 불러오는 중…";
    sec.appendChild(sen);
    /* 2026-11-16 네이버 검색광고 "메인페이지에 사업자정보 없음" 반려: 끝없이 불러오면 아래 사업자 정보(footer)에 닿을 수 없어서
       자동으로는 2쪽까지만, 그다음은 "상품 더 보기" 버튼으로 */
    var page = 1, busy = false, done = false, seen = {}, AUTO = 2, held = false;
    function more(){ held = true; sen.innerHTML = "<button type='button' style='padding:13px 28px;border:1px solid #ddd;border-radius:24px;background:#fff;font-size:14px;font-weight:600;color:#333;cursor:pointer'>상품 더 보기 ⌄</button>"; sen.querySelector("button").onclick = function(){ held = false; AUTO = page + 1; sen.textContent = "상품을 더 불러오는 중…"; load(); }; }
    function idOf(li){ var m = String(li.id || "").match(/([0-9]+)$/); if (m) return m[1]; var a = li.querySelector("a[href*='product_no='],a[href*='/product/']"); var h = a ? a.getAttribute("href") : ""; m = h.match(/product_no=([0-9]+)/) || h.match(/[/]([0-9]+)[/]category[/]/); return m ? m[1] : ""; }
    if (!ag) [].forEach.call(document.querySelectorAll(".dk-sec ul.prdList > li"), function(li){ var k = idOf(li); if (k) seen[k] = 1; });
    function load(){
      if (busy || done || held) return; busy = true;
      fetch("/product/list.html?cate_no=" + cate + "&page=" + page, { credentials: "include" }).then(function(r){ return r.text(); }).then(function(h){
        var d = new DOMParser().parseFromString(h, "text/html");
        var lis = d.querySelectorAll(".xans-product-normalpackage ul.prdList > li");
        var add = 0;
        [].forEach.call(lis, function(li){ var k = idOf(li); if (!k || seen[k]) return; seen[k] = 1; ul.appendChild(document.importNode(li, true)); add++; });
        page++; busy = false;
        if (!lis.length || page > 60) { done = true; sen.textContent = "모든 상품을 다 봤어요 💜"; return; }
        try { cpList(); } catch(e){}
        if (page > AUTO) { more(); return; }
        if (sen.getBoundingClientRect().top < innerHeight + 1200) load();
      }).catch(function(){ busy = false; done = true; sen.innerHTML = "<a href='/product/list.html?cate_no=54' style='color:#6a3fc8'>전체 상품 보러가기 ›</a>"; });
    }
    function near(){ if (sen.getBoundingClientRect().top < innerHeight + 1200) load(); }
    try { new IntersectionObserver(function(es){ if (es[0].isIntersecting) load(); }, { rootMargin: "1200px 0px" }).observe(sen); } catch(e){}
    addEventListener("scroll", function(){ clearTimeout(window.dkHiT); window.dkHiT = setTimeout(near, 120); }, { passive: true });
    setTimeout(near, 600);
  }

  /* ---------- ⑫ 홈 새 구성 (2026-11-13 시온님이 바잇미 모바일 화면 6장 보여주며 "홈페이지 디자인 이렇게") ----------
     구성만 참고하고 그림·글은 다꾸키즈 것: ① 혜택 카드(로그인 전 = 가입 혜택, 로그인 후 = 친구 초대) ② 둥근 슬라이드 배너(다꾸 kids-cards.yml 이 매일 만드는 B1~B4)
     ③ 동그란 네모 아이콘 2줄(5칸) ④ "오늘의 신상 할인"(카페24 신상 3일 5% 혜택이 걸린 상품 = 목록 페이지의 할인 기간·최적할인가 그대로, 끝나는 시간 가까운 순 3개)
     ⑤ 휴대폰 아래 고정 탭(홈·카테고리·장바구니·관심·MY) ⑥ 카테고리 창(카테고리/브랜드 탭, 왼쪽 목록 + 이 카테고리 인기상품) ⑦ 홈 아래 팝업(오늘 하루 보지 않기).
     숫자는 카페24 화면 값만 쓰고 지어내지 않는다. */
  /* 아이콘 = 직접 그린 SVG(2026-11-13 시온님 "바잇미처럼"): 첫 줄은 진한 남보라 칸 + 형광 글자, 둘째 줄은 연한 칸 + 그림 */
  function bmTx(t, fs, c2){ return "<svg viewBox='0 0 64 64' width='100%' height='100%'><g fill='#d9ff3d' opacity='.85'><circle cx='12' cy='13' r='1.6'/><circle cx='53' cy='18' r='1.3'/><circle cx='49' cy='52' r='1.6'/><circle cx='14' cy='50' r='1.2'/></g><text x='32' y='" + (fs > 18 ? 40 : 38) + "' text-anchor='middle' font-family='Pretendard,Apple SD Gothic Neo,sans-serif' font-size='" + fs + "' font-weight='900' fill='" + (c2 || "#d9ff3d") + "' letter-spacing='-0.5'>" + t + "</text></svg>"; }
  var BM_SVGI = {
    tree: "<svg viewBox='0 0 64 64' width='78%' height='78%'><rect x='28' y='48' width='8' height='9' rx='2' fill='#9b6a43'/><path d='M32 14 14 34h9L11 48h42L41 34h9z' fill='#3fae5a'/><path d='M32 14 21 26.5h22z' fill='#57c46f'/><circle cx='26' cy='36' r='2.6' fill='#ff5a6e'/><circle cx='38' cy='41' r='2.6' fill='#ffd23f'/><circle cx='34' cy='29' r='2.2' fill='#ff5a6e'/><circle cx='22' cy='44' r='2.2' fill='#ffd23f'/><circle cx='43' cy='45' r='2.2' fill='#ff5a6e'/><path d='m32 5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L32 18.3l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z' fill='#ffcc2e'/></svg>",
    bottle: "<svg viewBox='0 0 64 64' width='78%' height='78%'><path d='M28 6c0-2 8-2 8 0l2 9H26z' fill='#ffc2a8'/><rect x='22' y='15' width='20' height='7' rx='3' fill='#6aa7ff'/><rect x='20' y='22' width='24' height='36' rx='9' fill='#e3efff' stroke='#6aa7ff' stroke-width='2.5'/><path d='M20 40h24v9a9 9 0 0 1-9 9h-6a9 9 0 0 1-9-9z' fill='#fff' opacity='.9'/><g stroke='#6aa7ff' stroke-width='2' stroke-linecap='round'><path d='M37 29h4M37 34h4M37 39h4'/></g></svg>",
    tee: "<svg viewBox='0 0 64 64' width='80%' height='80%'><path d='M23 10h18l4 4 12 6-5 11-6-3v26H18V28l-6 3-5-11 12-6z' fill='#ffb84d'/><path d='M26 10a6 6 0 0 0 12 0' fill='none' stroke='#e8962a' stroke-width='3'/><circle cx='32' cy='36' r='6' fill='#fff' opacity='.9'/><circle cx='30' cy='35' r='1' fill='#555'/><circle cx='34.5' cy='35' r='1' fill='#555'/><path d='M29.5 38.2q2.5 2 5 0' stroke='#555' stroke-width='1.3' fill='none' stroke-linecap='round'/></svg>",
    dress: "<svg viewBox='0 0 64 64' width='80%' height='80%'><path d='M25 6h3l4 6 4-6h3l1 10-4 6 12 32H16l12-32-4-6z' fill='#ff8db5'/><path d='M24 22h16' stroke='#e2628f' stroke-width='3'/><g fill='#fff' opacity='.85'><circle cx='26' cy='36' r='1.8'/><circle cx='36' cy='42' r='1.8'/><circle cx='31' cy='48' r='1.8'/><circle cx='40' cy='50' r='1.6'/><circle cx='22' cy='48' r='1.6'/></g></svg>",
    ruler: "<svg viewBox='0 0 64 64' width='80%' height='80%'><g transform='rotate(-35 32 32)'><rect x='6' y='23' width='52' height='18' rx='3' fill='#ffd84d' stroke='#e0b52a' stroke-width='2'/><g stroke='#8a6d1a' stroke-width='2' stroke-linecap='round'><path d='M13 23v7M20 23v5M27 23v7M34 23v5M41 23v7M48 23v5'/></g></g></svg>",
    cup: "<svg viewBox='0 0 64 64' width='80%' height='80%'><path d='M24 8q-3 4 0 8t0 8M33 8q-3 4 0 8t0 8' fill='none' stroke='#c9a98a' stroke-width='2.5' stroke-linecap='round'/><path d='M12 28h34v8a15 15 0 0 1-15 15h-4a15 15 0 0 1-15-15z' fill='#a8754d'/><path d='M46 31h4a6 6 0 0 1 0 12h-5' fill='none' stroke='#a8754d' stroke-width='4'/><rect x='8' y='52' width='42' height='5' rx='2.5' fill='#e3d2c2'/><path d='M23 36q4.5-5 9 0-4.5 6-9 0z' fill='#fff' opacity='.85'/></svg>"
  };
  BM_SVGI.gift = "<svg viewBox='0 0 64 64' width='80%' height='80%'><rect x='12' y='28' width='40' height='26' rx='3' fill='#ff7a59'/><rect x='9' y='20' width='46' height='10' rx='3' fill='#ff9a7e'/><rect x='29' y='20' width='6' height='34' fill='#ffd84d'/><path d='M32 20c-4-10-14-10-14-4s10 4 14 4zM32 20c4-10 14-10 14-4s-10 4-14 4z' fill='#ffd84d'/></svg>";
  BM_SVGI.box = "<svg viewBox='0 0 64 64' width='82%' height='82%'><path d='M10 24 32 14l22 10v24L32 58 10 48z' fill='#f5b26b'/><path d='M10 24l22 10 22-10M32 34v24' fill='none' stroke='#d98c3e' stroke-width='2.5'/><text x='32' y='51' text-anchor='middle' font-size='13' font-weight='800' fill='#fff' font-family='sans-serif'>0원</text><circle cx='22' cy='9' r='2' fill='#ffd84d'/><circle cx='44' cy='8' r='1.6' fill='#ffd84d'/></svg>";
  BM_SVGI.ribbon = "<svg viewBox='4 6 56 52' width='92%' height='92%'><path d='M29 34 22 52l6-3 4 6 3-18z' fill='#ff8fb3'/><path d='M35 34l7 18-6-3-4 6-3-18z' fill='#ff7aa5'/><path d='M30 30C22 18 8 16 8 27c0 10 14 10 22 5z' fill='#ffa6c4'/><path d='M34 30c8-12 22-14 22-3 0 10-14 10-22 5z' fill='#ff9abd'/><path d='M27 28c-5-5-12-6-14-2' fill='none' stroke='#fff' stroke-width='2.2' stroke-linecap='round' opacity='.75'/><path d='M37 28c5-5 12-6 14-2' fill='none' stroke='#fff' stroke-width='2.2' stroke-linecap='round' opacity='.75'/><rect x='26.5' y='24.5' width='11' height='12' rx='5' fill='#ff6f9c'/><ellipse cx='30' cy='28' rx='2' ry='1.4' fill='#fff' opacity='.7'/><circle cx='12' cy='12' r='1.6' fill='#ffd84d'/><circle cx='53' cy='11' r='1.3' fill='#ffd84d'/><circle cx='54' cy='47' r='1.5' fill='#ffd84d'/></svg>";  /* 귀여운 리본(2026-11-17 시온님) */
  BM_SVGI.tag = "<svg viewBox='0 0 64 64' width='78%' height='78%'><path d='M10 12h22l22 22-20 20-24-22z' fill='#8f6bf0'/><circle cx='21' cy='23' r='4' fill='#fff'/><text x='35' y='42' text-anchor='middle' font-size='11' font-weight='800' fill='#fff' font-family='sans-serif' transform='rotate(45 35 38)'>BRAND</text></svg>";
  BM_SVGI.truck = "<svg viewBox='0 0 64 64' width='82%' height='82%'><rect x='6' y='20' width='32' height='22' rx='3' fill='#4fb3a5'/><path d='M38 26h10l8 9v7H38z' fill='#7fd1c4'/><circle cx='17' cy='45' r='5' fill='#2f5f59'/><circle cx='47' cy='45' r='5' fill='#2f5f59'/><text x='22' y='35' text-anchor='middle' font-size='10' font-weight='800' fill='#fff' font-family='sans-serif'>FREE</text></svg>";
  BM_SVGI.hanbok = "<svg viewBox='0 0 64 64' width='84%' height='84%'><path d='M18 35h28l7 21H11z' fill='#e94f7c'/><path d='M18 35h28l1.6 5H16.4z' fill='#f5c542'/><path d='M22 13 7 24l5 11 9-6z' fill='#8fd3c1'/><path d='M42 13l15 11-5 11-9-6z' fill='#8fd3c1'/><path d='M9.5 28.5l5.5-3.6M10.8 31.4l5.4-3.6M54.5 28.5 49 24.9M53.2 31.4l-5.4-3.6' stroke='#f26d8f' stroke-width='2.2'/><path d='M22 13h20v24H22z' fill='#a6e0d0'/><path d='M26 13l6 9 6-9z' fill='#fff'/><path d='M26 13l6 9 6-9' fill='none' stroke='#5aa995' stroke-width='1.6'/><path d='M32 23l-5 14M32 23l4 13' stroke='#e0245e' stroke-width='3' stroke-linecap='round'/><circle cx='32' cy='23' r='2.6' fill='#e0245e'/></svg>";  /* 한복 저고리·치마(2026-12-19) */
  BM_SVGI.set = "<svg viewBox='0 0 64 64' width='84%' height='84%'><path d='M20 8l-9 6 4 8 5-3v13h20V19l5 3 4-8-9-6h-5a6 6 0 0 1-10 0z' fill='#7fb6f0'/><path d='M27 8a5 4 0 0 0 10 0' fill='none' stroke='#4a87c9' stroke-width='2'/><path d='M21 36h22l1 20h-8l-3-13-3 13h-8z' fill='#5b6fd6'/><path d='M21 36h22v4H21z' fill='#4253b0'/></svg>";  /* 세트(상의+하의, 2026-12-21) */
  /* 홈 아이콘 순서(2026-11-17 시온님) */
  /* 쿠폰(티켓) 모양 아이콘(2026-11-17 시온님 "1+1·5%신상·BEST 는 쿠폰 아이콘으로") */
  function bmCp(t, c, fs){ return "<svg viewBox='4 4 56 56' width='96%' height='96%'><g transform='rotate(-8 32 32)'><path d='M8 20h48v8a4 4 0 0 0 0 8v8H8v-8a4 4 0 0 0 0-8z' fill='" + c + "'/><path d='M44 21v22' stroke='#fff' stroke-width='1.6' stroke-dasharray='2.5 2.5' opacity='.8'/><text x='26' y='" + (fs > 15 ? 38 : 37) + "' text-anchor='middle' font-size='" + fs + "' font-weight='900' fill='#fff' font-family='sans-serif'>" + t + "</text><circle cx='50' cy='32' r='2.2' fill='#fff' opacity='.9'/></g></svg>"; }
  var BM_ICONS = [
    [BM_SVGI.gift, "첫 구매 혜택", "/member/login.html?dkkakao=1", "#fff1ea"],
    [BM_SVGI.box, "0원체험단", "/product/coffee.html?t=exp", "#fff5e6"],
    [bmCp("1+1", "#ff5a8a", 17), "1+1", "/product/search.html?keyword=1%2B1", "#ffeef3"],
    [BM_SVGI.ribbon, "기획상품", "/product/search.html?keyword=%EA%B8%B0%ED%9A%8D", "#ffeef4"],
    [BM_SVGI.tag, "브랜드별", "#dk-brand", "#f1ecff"],
    [BM_SVGI.ruler, "사이즈표", "/product/brand_size.html", "#fff8d9"],
    [bmCp("공구", "#e0245e", 15), "공구", "/product/list.html?cate_no=75", "#ffeef3"],
    [BM_SVGI.hanbok, "한복", "/product/list.html?cate_no=78", "#fdeef3"],
    [BM_SVGI.set, "세트", "/product/list.html?cate_no=70", "#eaf2fd"],  /* 2026-12-21 시온님 "바로배송칸도 빼줘" → 빈 자리에 세트 */  /* 2026-12-19 시온님 "빈칸 채워줘": 끝난 크리스마스 자리에 설날 한복 */
    [BM_SVGI.truck, "무료배송", "/product/list.html?cate_no=56", "#e8f7f4"],
    [bmCp("5%", "#7a4fe0", 18), "신상5%", "/product/list.html?cate_no=54", "#f1ecff"],
    [bmCp("BEST", "#ff7a2f", 13), "인기상품", "/product/list.html?cate_no=55", "#fff1e6"]
  ];
  /* 2026-12-21 시온님 "롤링배너 중 바로배송 상품 모아보기 빼줘" → B3 뺌 */
  /* 연말 SALE(B6)은 12/31까지(2026-12-24 시온님 "연말세일은 12/31일에 내릴게") */
  /* 2026-12-30 시온님 "26겨울마감 SALE 롤링배너" → B7(26겨울 세일 79) 맨 앞 */
  var BM_BAN = [["7", "/product/list.html?cate_no=79"]].concat(new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) <= "2026-12-31" ? [["6", "/product/list.html?cate_no=75"]] : []).concat([
    ["1", "/product/list.html?cate_no=55"], ["2", "/product/list.html?cate_no=75"], ["4", "/product/list.html?cate_no=52"], ["5", "/product/list.html?cate_no=47"]]);
  // 2026-11-22 크리스마스 배너(scripts/kids_cards.py XMAS_BAN)는 11/27까지 — 링크도 같은 날짜로
  (function(){ var t = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    if (t <= "2026-11-27") BM_BAN = [["1", "/product/search.html?keyword=" + encodeURIComponent("크리스마스")], ["2", "/product/search.html?keyword=" + encodeURIComponent("크리스마스")], ["3", "/product/list.html?cate_no=66"], ["4", "/product/list.html?cate_no=55"]]; })();
  var BM_CATS = [
    ["⏰타임특가", 54], ["인기상품", 55], ["🎁선물하기", 66], ["1+1", "q:1+1"], ["🚚무료배송", 56], ["🤝공구", 75], ["1만원 이하", 77], ["1만원대", 72], ["2만원대", 73], ["3만원대", 74], ["🎄크리스마스", "q:크리스마스"], ["BABY", 52], ["KIDS", 53], ["여아", 50], ["남아", 51], ["MOM", 23],
    ["아우터", 24], ["상의", 25], ["원피스", 26], ["하의", 27], ["세트", 70], ["🎎한복", 78], ["❄️26겨울 세일", 79], ["잡화", 28], ["양말", "q:양말"], ["실내복", "q:실내복"]
  ];
  var BM_QBRANDS = ["콘", "보니토", "비비드아이", "비다이어리", "소이빈", "고유", "라라랜드", "미니로브", "아토메메", "디그린", "니니벨로", "테테코", "바코드", "몽베베", "오뜨베베", "소예"];
  function bmHome(){ var p = location.pathname; return p === "/" || p === "/index.html"; }
  function bmMobile(){ return !(window.matchMedia && matchMedia("(min-width:1025px)").matches); }
  function bmUrl(v){ return typeof v === "number" ? "/product/list.html?cate_no=" + v : "/product/search.html?keyword=" + encodeURIComponent(String(v).slice(2)); }
  function bmCss(){
    if (document.getElementById("dk-bm-css")) return;
    var st = document.createElement("style"); st.id = "dk-bm-css";
    st.textContent =
      "#dk-bm{max-width:1240px;margin:0 auto;padding:14px 16px 4px;box-sizing:border-box}#dk-bm *{box-sizing:border-box}" +
      "#dk-bm .bc{display:flex;align-items:center;gap:12px;background:#f7f2ff;border:1px solid #e6dbff;border-radius:14px;padding:12px 14px;text-decoration:none;color:#222}" +
      "#dk-bm .bc i{flex:0 0 44px;height:44px;border-radius:10px;background:#6a3fc8;color:#fff;font-style:normal;font-size:22px;display:flex;align-items:center;justify-content:center}" +
      "#dk-bm .bc b{display:block;font-size:15px;white-space:nowrap;font-weight:600;line-height:1.35}#dk-bm .bc span{display:block;font-size:12px;color:#777;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#dk-bm .bc em{margin-left:auto;flex:0 0 auto;font-style:normal;background:#6a3fc8;color:#fff;font-size:13px;font-weight:500;border-radius:8px;padding:8px 12px}" +
      "#dk-bm .bn{position:relative;margin-top:12px;border-radius:16px;overflow:hidden;background:#eee;aspect-ratio:8/5}#dk-bm .bnr{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}#dk-bm .bnr::-webkit-scrollbar{display:none}" +
      "#dk-bm .bnr a{flex:0 0 100%;height:100%;scroll-snap-align:start}#dk-bm .bnr img{width:100%;height:100%;object-fit:cover;display:block}" +
      "#dk-bm .bnc{position:absolute;right:12px;bottom:12px;background:rgba(0,0,0,.45);color:#fff;font-size:12px;font-weight:700;border-radius:999px;padding:4px 10px}" +
      "@media(min-width:1025px){#dk-bm .bn{aspect-ratio:16/6}}" +
      "#dk-bm .ic{display:grid;grid-template-columns:repeat(6,1fr);gap:14px 4px;margin:20px 0 6px}#dk-bm .ic a{font-size:12px!important;letter-spacing:-.3px}@media(min-width:1025px){#dk-bm .ic{grid-template-columns:repeat(12,1fr)}#dk-bm .ic a{font-size:13px!important}}" +
      "#dk-bm .ic a{display:flex;flex-direction:column;align-items:center;text-decoration:none;color:#222;font-size:13px;font-weight:400;text-align:center;line-height:1.3;word-break:keep-all}" +
      "#dk-bm .ic span{width:100%;max-width:72px;aspect-ratio:1;border-radius:16px;display:flex;align-items:center;justify-content:center;margin-bottom:7px;overflow:hidden}#dk-bm .ic span svg{display:block}" +
      "#dk-bm .dl{margin-top:22px}#dk-bm .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}#dk-bm .hd h3{font-size:20px;font-weight:700;margin:0;color:#111}#dk-bm .hd a{font-size:20px;color:#bbb;text-decoration:none;line-height:1}" +
      "#dk-bm .dli{display:flex;flex-direction:column;gap:16px}@media(min-width:1025px){#dk-bm .dli{display:grid;grid-template-columns:repeat(3,1fr)}}" +
      "#dk-bm .di{display:flex;gap:14px;text-decoration:none;color:#222;align-items:flex-start}#dk-bm .di .im{flex:0 0 42%;max-width:220px;aspect-ratio:4/5;border-radius:6px;overflow:hidden;background:#f2f2f2;position:relative}#dk-bm .di .im img{width:100%;height:100%;object-fit:cover;object-position:center top;display:block}" +
      "#dk-bm .di .im u{position:absolute;left:8px;top:8px;width:42px;height:42px;display:flex;align-items:center;justify-content:center;text-decoration:none;background:#6a3fc8;color:#fff;font-size:11.5px;font-weight:800;border-radius:50%;padding:0;box-shadow:0 2px 6px rgba(0,0,0,.18)}" +
      "#dk-bm .di .tx{flex:1;min-width:0}#dk-bm .di .tm{display:inline-block;background:#f3f3f3;color:#e0513b;font-size:13px;font-weight:700;padding:3px 9px;border-radius:4px;font-variant-numeric:tabular-nums}" +
      "#dk-bm .di .pc{display:block;color:#e0513b;font-size:24px;font-weight:900;margin:6px 0 2px}#dk-bm .di .nm{font-size:14px;color:#444;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
      "#dk-bm .di .pr{margin-top:6px;font-size:17px;font-weight:800}#dk-bm .di .pr s{font-size:13px;color:#aaa;font-weight:400;margin-left:5px}#dk-bm .di .tg{margin-top:7px;display:flex;gap:5px;flex-wrap:wrap}#dk-bm .di .tg b{font-size:11.5px;font-weight:700;border-radius:4px;padding:3px 7px;background:#f3effb;color:#6a3fc8}#dk-bm .di .tg b.r{background:#ffeef0;color:#e0245e}" +
      "#dk-tab{display:none}@media(max-width:1024px){#dk-tab{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:9990;background:#fff;border-top:1px solid #eee;padding:9px 0 max(9px,env(safe-area-inset-bottom))}" +
      "#dk-tab a{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;text-decoration:none;color:#555;font-size:12.5px;position:relative}#dk-tab a svg{width:28px;height:28px}#dk-tab a.on{color:#6a3fc8}" +
      "#dk-tab a i{position:absolute;top:-2px;left:calc(50% + 6px);min-width:16px;height:16px;border-radius:8px;background:#6a3fc8;color:#fff;font-size:10px;font-style:normal;font-weight:700;line-height:16px;text-align:center;padding:0 4px}" +
      "body.dk-hastab{padding-bottom:74px}body.dk-hastab #footer{padding-bottom:80px}}" +
      "#dk-cat{position:fixed;inset:0;z-index:100001;background:#fff;display:none;flex-direction:column}#dk-cat.on{display:flex}#dk-cat .ct{display:flex;align-items:center;border-bottom:1px solid #eee;padding:0 8px 0 18px;flex:0 0 auto}" +
      "#dk-cat .ct a{padding:16px 10px 14px;margin-right:14px;font-size:17px;font-weight:800;color:#999;text-decoration:none;border-bottom:3px solid transparent}#dk-cat .ct a.on{color:#6a3fc8;border-color:#6a3fc8}#dk-cat .ct .x{margin-left:auto;margin-right:0;font-size:24px;color:#333;border:0;font-weight:400}" +
      "#dk-cat .cb{flex:1;display:flex;min-height:0}#dk-cat .cl{flex:0 0 34%;max-width:170px;background:#f5f5f5;overflow-y:auto}#dk-cat .cl a{display:block;padding:15px 16px;font-size:15px;color:#555;text-decoration:none}#dk-cat .cl a.on{background:#fff;color:#6a3fc8;font-weight:800}" +
      "#dk-cat .cr{flex:1;overflow-y:auto;padding:6px 18px 90px}#dk-cat .ca{display:flex;justify-content:space-between;align-items:center;padding:16px 0;font-size:17px;font-weight:800;color:#222;text-decoration:none;border-bottom:1px solid #eee}" +
      "#dk-cat .cp h4{font-size:16px;font-weight:800;margin:20px 0 12px}#dk-cat .cg{display:grid;grid-template-columns:1fr 1fr;gap:14px 10px}#dk-cat .cg a{text-decoration:none;color:#222}#dk-cat .cg img{width:100%;aspect-ratio:4/5;object-fit:cover;object-position:center top;border-radius:4px;background:#f2f2f2;display:block}" +
      "#dk-cat .cg span{display:block;font-size:12.5px;line-height:1.4;margin-top:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#dk-cat .cg b{display:block;font-size:13px;margin-top:3px}#dk-cat .cg b em{font-style:normal;color:#e0513b;margin-right:4px}" +
      "#dk-cat .cs{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}#dk-cat .cs a{padding:13px 0;font-size:15px;color:#333;text-decoration:none}" +
      "#dk-pop{position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}#dk-pop .pw{width:100%;max-width:520px;background:#fff;border-radius:20px 20px 0 0;overflow:hidden}" +
      "#dk-pop .pa{display:block;text-decoration:none;color:#3b1f86;background:linear-gradient(160deg,#f1e9ff,#ffe9f3);padding:30px 26px 34px;position:relative}#dk-pop .pa small{display:block;font-size:14px;font-weight:800;color:#6a3fc8}" +
      "#dk-pop .pa b{display:block;font-size:30px;font-weight:900;line-height:1.3;margin:10px 0 12px;letter-spacing:-1px}#dk-pop .pa b em{font-style:normal;color:#e0245e}#dk-pop .pa span{display:block;font-size:13px;color:#6b5a99;line-height:1.6}" +
      "#dk-pop .pa i{position:absolute;right:20px;top:24px;font-size:56px;font-style:normal}#dk-pop .pa u{display:inline-block;margin-top:16px;text-decoration:none;background:#6a3fc8;color:#fff;font-size:14px;font-weight:800;border-radius:10px;padding:11px 18px}" +
      "#dk-pop .pf{display:flex;justify-content:space-between;padding:16px 22px max(16px,env(safe-area-inset-bottom))}#dk-pop .pf a{font-size:15px;color:#888;text-decoration:none}#dk-pop .pf a.c{color:#222;font-weight:700}" +
      "@media(min-width:1025px){#dk-pop{align-items:center}#dk-pop .pw{border-radius:20px}}";
    document.head.appendChild(st);
  }
  function bmTick(){
    if (window.dkBmT) return;
    window.dkBmT = setInterval(function(){
      if (dkBusy()) return;
      [].forEach.call(document.querySelectorAll("#dk-bm [data-end]"), function(e){
        var s = Math.floor((+e.getAttribute("data-end") - Date.now()) / 1000);
        if (s <= 0) { var c = e.closest(".di"); if (c) c.parentNode.removeChild(c); return; }
        var d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
        e.textContent = "남은시간 " + (d ? d + "일 " : "") + ("0" + hh).slice(-2) + ":" + ("0" + mm).slice(-2) + ":" + ("0" + ss).slice(-2);
      });
    }, 1000);
  }
  function bmName(t){ return String(t || "").replace(/ [0-9]{2}(봄|여름|가을|겨울) .*$/, "").trim(); }
  function bmDeals(box){
    fetch("/product/list.html?cate_no=54", { credentials: "include" }).then(function(r){ return r.text(); }).then(function(h){
      var d = new DOMParser().parseFromString(h, "text/html"), out = [];
      [].forEach.call(d.querySelectorAll(".xans-product-normalpackage ul.prdList > li"), function(li){
        var per = li.querySelector(".layerDiscountPeriod"); if (!per) return;
        var tx = per.textContent.replace(/ +/g, " ");
        var m = tx.match(/~ *([0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2})/); if (!m) return;
        var end = kst(m[1]); if (!end || end < Date.now() + 60000) return;
        var a = li.querySelector(".name a"), img = li.querySelector(".thumbnail img, .prdImg img");
        var price = 0, sale = 0;
        [].forEach.call(li.querySelectorAll(".spec li"), function(x){ var t = x.textContent.replace(/ +/g, " "); if (/판매가/.test(t)) price = num(t.split(":")[1]); if (/최적할인가/.test(t)) sale = num(t.split(":")[1]); });
        if (!price || !sale || sale >= price || !a) return;
        var nm = a.textContent.replace(/상품명 *:/, "").trim();
        out.push({ u: a.getAttribute("href"), im: img ? (img.getAttribute("ec-data-src") || img.getAttribute("src")) : "", nm: bmName(nm), p: price, s: sale, end: end });
      });
      out.sort(function(x, y){ return x.end - y.end; });
      out = out.slice(0, bmMobile() ? 3 : 6);
      if (!out.length) { box.parentNode && box.parentNode.removeChild(box); return; }
      box.innerHTML = "<div class='hd'><h3>오늘의 신상 할인</h3><a href='/product/list.html?cate_no=54' aria-label='신상품 전체' style='font-size:14px;color:#888;text-decoration:none;white-space:nowrap'>더보기 ›</a></div><div class='dli'>" + out.map(function(x){
        var pc = Math.round((1 - x.s / x.p) * 100);
        return "<a class='di' href='" + x.u + "'><span class='im'><img src='" + x.im + "' alt='' loading='lazy'><u>NEW</u></span><span class='tx'><span class='tm' data-end='" + x.end + "'></span>" +
          "<span class='pc'>" + pc + "%</span><span class='nm'>" + esc(x.nm) + "</span><div class='pr'>" + won(x.s) + "<s>" + won(x.p).replace("원", "") + "</s></div><div class='tg'><b class='r'>신상할인</b><b>3일 한정</b></div></span></a>";
      }).join("") + "</div>";
      bmTick();
    }).catch(function(){ if (box.parentNode) box.parentNode.removeChild(box); });
  }
  function bmBuild(){
    if (!bmHome() || document.getElementById("dk-bm")) return;
    var wrap = document.querySelector(".dk-wrap"); if (!wrap) return;
    bmCss();
    var sec = document.createElement("section"); sec.id = "dk-bm";
    var logged = isLogged();
    var bc = logged
      ? "<a class='bc' href='/myshop/index.html#dk-invite'><i>💌</i><span style='min-width:0'><b>친구 초대하고 1,000원 적립</b><span>친구가 내 초대 링크로 가입하면 둘 다 적립금 1,000원</span></span><em>초대하기</em></a>"
      : "<a class='bc' href='/member/login.html?dkkakao=1'><i>🎁</i><span style='min-width:0'><b>1초 가입하면 1만원 쿠폰</b><span>10만원 이상 주문 · 수신 동의 시 적립금 1,000원</span></span><em>가입하기</em></a>";
    var day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), sfx = bmMobile() ? "m" : "";
    var bn = "<div class='bn'><div class='bnr'>" + BM_BAN.map(function(b, i){ return "<a href='" + b[1] + "'><img src='https://www.dagguu.com/kids/banner/B" + b[0] + sfx + ".jpg?d=" + day + "v4' alt='' " + (i ? "loading='lazy'" : "") + "></a>"; }).join("") + "</div><span class='bnc'>1 / " + BM_BAN.length + "</span></div>";
    var ic = "<div class='ic'>" + BM_ICONS.map(function(x){ return "<a href='" + x[2] + "'><span style='background:" + x[3] + "'>" + x[0] + "</span>" + x[1] + "</a>"; }).join("") + "</div>";
    /* 2026-12-19 시온님 "메인에서 1만원대 2만원대 3만원대 볼 수 있게": 아이콘 아래 가격대 버튼 줄 */
    var pr = "<style>#dk-bm .pr{display:flex;gap:6px;margin:14px 0 4px}#dk-bm .pr b{flex:0 0 auto;align-self:center;font-size:13px;font-weight:800;color:#222;margin-right:2px}#dk-bm .pr a{flex:1;text-align:center;padding:9px 0;border-radius:20px;background:#f4f0ff;color:#5b2bb0!important;font-size:13px;font-weight:700;text-decoration:none!important;white-space:nowrap}</style><div class='pr'><b>💰가격대</b>" + [["1만원 이하", 77], ["1만원대", 72], ["2만원대", 73], ["3만원대", 74]].map(function(x){ return "<a href='/product/list.html?cate_no=" + x[1] + "'>" + x[0] + "</a>"; }).join("") + "</div>";
    sec.innerHTML = bc + bn + ic + pr + "<style>.dk-gbn{display:flex;align-items:center;gap:12px;margin:14px 0 6px;padding:14px 16px;border-radius:14px;background:linear-gradient(100deg,#3a1670,#8a3fd0 60%,#d46fd8);color:#fff!important;text-decoration:none!important}.dk-gbn .gi{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.18);display:grid;place-items:center;font-size:20px;flex:0 0 auto}.dk-gbn .gt{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35}.dk-gbn .gt small{font-size:12px;color:#ffe066;font-weight:700}.dk-gbn .gt b{font-size:15.5px;font-weight:800;color:#fff}.dk-gbn .ga{font-size:13px;font-weight:700;background:#fff;color:#5b2bb0;border-radius:18px;padding:7px 12px;white-space:nowrap}.dk-gbn.dk-gok{margin-top:6px;background:linear-gradient(100deg,#6b4a2e,#a9774a 60%,#d9b48a)}.dk-gok .gt small{color:#fff3d6}.dk-gok .ga{color:#7a5230}.dk-gbn .gstk{display:flex;flex:0 0 auto}.dk-gbn .gstk img{width:46px;height:46px;border-radius:10px;object-fit:cover;border:2px solid #fff;background:#f3e6d4;margin-left:-14px!important;box-shadow:0 1px 4px rgba(0,0,0,.15)}.dk-gbn .gstk img:first-child{margin-left:0!important}.dk-gbn .gph{position:relative;overflow:hidden;width:52px;height:52px;background:#f3e6d4}.dk-gbn .gph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}</style><a class='dk-gbn' href='https://link.snscommerce.com/dagguu' target='_blank' rel='noopener' onclick='try{gtag(\"event\",\"gonggu_link_click\",{place:\"kids_home\"})}catch(e){}'><span class='gi'>🛍️</span><span class='gt'><small>다꾸 공구</small><b>쿠팡보다 싸게 모실게요</b></span><span class='ga'>보러가기 ›</span></a><a class='dk-gbn dk-gok' href='https://link.snscommerce.com/dagguu' target='_blank' rel='noopener' onclick='try{gtag(\"event\",\"gonggu_link_click\",{place:\"kids_home\",banner:\"oikos\"})}catch(e){}'><span class='gstk'><img src='https://saas-file.styleseller.co.kr/THUMBNAIL/a53db183-8359-4291-af4d-080bd170e57b.jpg' alt='오이코스 공구 상품' onerror='this.remove()'><img src='https://saas-file.styleseller.co.kr/THUMBNAIL/368cf4b9-c227-4a65-9ffb-3fbb2a6cb201.jpg' alt='오이코스 공구 상품' onerror='this.remove()'><img src='https://saas-file.styleseller.co.kr/THUMBNAIL/fabe2f58-e2b4-48a4-be3d-c35d82a083e3.jpg' alt='오이코스 공구 상품' onerror='this.remove()'></span><span class='gt'><small>인테리어 감성템</small><b>오이코스 공구중</b></span><span class='ga'>보러가기 ›</span></a>" + "<div class='dl' id='dk-int' style='display:none'></div><div class='dl' id='dk-pick' style='display:none'></div><div class='dl' id='dk-solo' style='display:none'></div><div class='dl' id='dk-deal'></div>";
    wrap.insertBefore(sec, wrap.firstChild);
    var r = sec.querySelector(".bnr"), cnt = sec.querySelector(".bnc"), n = BM_BAN.length;
    function cur(){ return Math.round(r.scrollLeft / Math.max(1, r.clientWidth)); }
    r.addEventListener("scroll", function(){ cnt.textContent = (cur() + 1) + " / " + n; }, { passive: true });
    var hold = false; r.addEventListener("touchstart", function(){ hold = true; }, { passive: true }); r.addEventListener("touchend", function(){ setTimeout(function(){ hold = false; }, 3000); });
    r.addEventListener("mouseenter", function(){ hold = true; }); r.addEventListener("mouseleave", function(){ hold = false; });
    setInterval(function(){ if (hold || document.hidden || dkBusy()) return; var i = (cur() + 1) % n; r.scrollTo({ left: i * r.clientWidth, behavior: "smooth" }); }, 4000);
    if (logged) { var fb = sec.querySelector(".ic a[href*='dkkakao']"); if (fb) fb.href = "/myshop/coupon/coupon.html"; }
    var br = sec.querySelector(".ic a[href='#dk-brand']"); if (br) br.onclick = function(e){ e.preventDefault(); bmCat(); var t = document.querySelector("#dk-cat [data-t='b']"); if (t) t.click(); };
    var dk = sec.querySelector("a[href='#dk-deal']"); if (dk) dk.onclick = function(e){ e.preventDefault(); var t = document.getElementById("dk-deal"); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); };
    bmDeals(sec.querySelector("#dk-deal"));
    try { soloBox(sec.querySelector("#dk-solo")); } catch(e){}
    try { pickBox(sec.querySelector("#dk-pick")); } catch(e){}
    try { intBox(sec.querySelector("#dk-int")); } catch(e){}
  }
  /* 2026-12-31 시온님 "그 폰에서 최근 검색했거나 관심 있는 상품 위주로": 다꾸키즈 안에서 본 상품·검색어만 이 기기 localStorage(dk_int)에 저장(서버로 안 보냄).
     상품 상세 → {no,b(브랜드),t(종류),n,img,p}, 검색 → q. 홈 맨 위 "💜 관심 있는 상품" = 최근 본 상품 + 많이 본 브랜드·종류·검색어로 고른 판매 중 상품 */
  var INT_K = "dk_int", INT_T = [["아우터", /패딩|점퍼|자켓|재킷|코트|집업|가디건|베스트|조끼|무스탕|아노락|덤블/], ["하의", /팬츠|조거|바지|레깅스|스커트|청바지|데님|부츠컷|고쟁이|오버롤/], ["원피스", /원피스/], ["실내복", /실내복|내복|잠옷|수면|파자마/], ["상의", /티|맨투맨|니트|블라우스|셔츠|후드|폴라|탑/], ["잡화", /양말|삭스|모자|비니|머플러|장갑|바라클라바|가방|헤어|넥워머/]];
  function intGet(){ try { return JSON.parse(localStorage.getItem(INT_K) || "{}") || {}; } catch(e){ return {}; } }
  function intSet(d){ try { localStorage.setItem(INT_K, JSON.stringify(d)); } catch(e){} }
  function intBrand(n){ return String(n || "").replace(SALE_RE, "").replace(/^\[[^\]]*\]\s*/, "").replace(/^\d+\+\d+\s*/, "").split(/\s+/)[0].replace(/con$/i, ""); }
  function intType(n){ for (var i = 0; i < INT_T.length; i++) if (INT_T[i][1].test(n)) return INT_T[i][0]; return ""; }
  function intTrack(){
    var d = intGet(), now = Date.now();
    if (/\/product\/(detail\.html|[^\/]+\/\d+)/.test(location.pathname)) {
      var mt = function(k){ var m = document.querySelector("meta[property='" + k + "']"); return m ? m.getAttribute("content") || "" : ""; };
      var no = +(mt("product:productId") || (typeof iProductNo !== "undefined" ? iProductNo : 0)); if (!no) return;
      var nm = mt("og:title").replace(/\s*-\s*다꾸키즈\s*$/, ""); if (!nm) return;
      var v = (d.v || []).filter(function(x){ return x.no !== no; });
      v.unshift({ no: no, n: nm, b: intBrand(nm), t: intType(nm), img: mt("og:image"), p: +(mt("product:sale_price:amount") || mt("product:price:amount") || 0), ts: now });
      d.v = v.slice(0, 30); intSet(d);
    } else if (/\/product\/search\.html/.test(location.pathname)) {
      var q = (new URLSearchParams(location.search).get("keyword") || "").trim(); if (!q || q.length > 30) return;
      d.q = [q].concat((d.q || []).filter(function(x){ return x !== q; })).slice(0, 10); intSet(d);
    }
  }
  try { intTrack(); } catch(e){}
  function intBox(box){
    if (!box) return;
    var d = intGet(), v = (d.v || []).filter(function(x){ return Date.now() - x.ts < 45 * 864e5; }), q = d.q || [];
    if (v.length < 2 && !q.length) return;
    var sc = {}, tc = {}; v.forEach(function(x, i){ var w = Math.max(1, 10 - i); if (x.b) sc[x.b] = (sc[x.b] || 0) + w; if (x.t) tc[x.t] = (tc[x.t] || 0) + w; });
    var brands = Object.keys(sc).sort(function(a, b){ return sc[b] - sc[a]; }).slice(0, 2), type = Object.keys(tc).sort(function(a, b){ return tc[b] - tc[a]; })[0] || "";
    var qs = brands.map(function(b){ return "product_name=" + encodeURIComponent(b); }).concat(q.slice(0, 1).map(function(w){ return "product_name=" + encodeURIComponent(w); }));
    var H = { headers: { "X-Cafe24-Client-Id": CID } }, out = [];
    function get(u, n){ return fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&limit=60&" + u + "&fields=product_no,product_name,price,retail_price,list_image,sold_out", H).then(function(r){ if (!r.ok) throw r.status; return r.json(); }).catch(function(){ return n ? new Promise(function(ok){ setTimeout(function(){ ok(get(u, n - 1)); }, 1200); }) : {}; }); }
    qs.reduce(function(pr, u){ return pr.then(function(){ return get(u, 2).then(function(j){ out.push(j.products || []); }); }); }, new Promise(function(ok){ setTimeout(ok, 400); })).then(function(){
      var seenV = {}; v.forEach(function(x){ seenV[x.no] = 1; });
      var pool = [], seen = {};
      out.forEach(function(L){ L.filter(function(x){ return x.sold_out !== "T" && x.list_image && !seenV[x.product_no]; }).sort(function(a, b){ var ta = type && intType(a.product_name) === type ? 1 : 0, tb = type && intType(b.product_name) === type ? 1 : 0; return (tb - ta) || (b.product_no - a.product_no); }).slice(0, 12).forEach(function(x){ if (!seen[x.product_no]) { seen[x.product_no] = 1; pool.push(x); } }); });
      var rec = pool.slice(0, 16), recent = v.slice(0, 8);
      if (!rec.length && recent.length < 2) return;
      var css = "<style>#dk-int .hd{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:8px}#dk-int .hd b{font-size:17px;font-weight:800}#dk-int .hd small{font-size:12px;color:#999}#dk-int .sub{font-size:13px;font-weight:700;color:#5b2bb0;margin:10px 0 6px}#dk-int .sr{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}#dk-int .sr::-webkit-scrollbar{display:none}#dk-int .sc{flex:0 0 38%;max-width:170px;text-decoration:none;color:#222}#dk-int .sc.sm{flex-basis:26%;max-width:120px}#dk-int .im{position:relative;aspect-ratio:4/5;border-radius:8px;overflow:hidden;background:#f3f3f3}#dk-int .im img{width:100%;height:100%;object-fit:cover}#dk-int .nm{font-size:13px;line-height:1.35;margin-top:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#dk-int .pr{font-size:15px;font-weight:800;margin-top:3px}#dk-int .pr s{font-size:12px;color:#aaa;font-weight:400;margin-right:4px}</style>";
      var clean = function(n){ return String(n).replace(/^\[[^\]]+\]\s*/, ""); };
      var why = brands.length ? brands.join(" · ") + (type ? " · " + type : "") : (q[0] || "");
      box.innerHTML = css + "<div class='hd'><b>💜 관심 있는 상품</b><small>최근 본 상품 기준</small></div>" +
        (rec.length ? "<div class='sub'>" + why + " 좋아하시는 분께 추천</div><div class='sr'>" + rec.map(function(x){ var p = Math.round(parseFloat(x.price) || 0), rp = Math.round(parseFloat(x.retail_price) || 0); return "<a class='sc' href='/product/detail.html?product_no=" + x.product_no + "'><div class='im'><img src='" + x.list_image + "' alt='' loading='lazy'></div><div class='nm'>" + clean(x.product_name) + "</div><div class='pr'>" + (rp > p ? "<s>" + won(rp) + "</s>" : "") + won(p) + "</div></a>"; }).join("") + "</div>" : "") +
        (recent.length >= 2 ? "<div class='sub'>최근 본 상품</div><div class='sr'>" + recent.map(function(x){ return "<a class='sc sm' href='/product/detail.html?product_no=" + x.no + "'><div class='im'><img src='" + x.img + "' alt='' loading='lazy'></div><div class='nm'>" + clean(x.n) + "</div>" + (x.p ? "<div class='pr'>" + won(x.p) + "</div>" : "") + "</a>"; }).join("") + "</div>" : "");
      box.style.display = "";
    });
  }
  /* 2026-12-31 시온님 "다꾸키즈 메인에 1+1·기획상품·1만원 상품 위주로 진열": 홈 맨 위(공구 칸 위) 탭 3개 — 1+1(이름), 기획(이름), 1만원 이하(분류 77). 판매 중·품절 아님, 최근 등록순 */
  var PICK_TABS = [["1+1", "product_name=" + encodeURIComponent("1+1"), "/product/search.html?keyword=1%2B1"], ["기획상품", "product_name=" + encodeURIComponent("기획"), "/product/search.html?keyword=%EA%B8%B0%ED%9A%8D"], ["1만원 이하", "category=77", "/product/list.html?cate_no=77"]];
  function pickBox(box){
    if (!box) return;
    var H = { headers: { "X-Cafe24-Client-Id": CID } };
    /* 공개 API 는 한꺼번에 부르면 429 로 빈 결과가 와서 하나씩, 실패하면 1초 뒤 한 번 더 */
    function get(t, n){ return fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&limit=100&" + t[1] + "&fields=product_no,product_name,price,retail_price,list_image,sold_out", H).then(function(r){ if (!r.ok) throw r.status; return r.json(); }).catch(function(){ return n ? new Promise(function(ok){ setTimeout(function(){ ok(get(t, n - 1)); }, 1200); }) : {}; }); }
    var rs0 = []; PICK_TABS.reduce(function(pr, t){ return pr.then(function(){ return get(t, 2).then(function(j){ rs0.push(j); }); }); }, new Promise(function(ok){ setTimeout(ok, 900); })).then(function(){ return rs0; }).then(function(rs){
      var L = rs.map(function(j){ return (j.products || []).filter(function(x){ return x.sold_out !== "T" && x.list_image && !/사은품/.test(x.product_name); }).sort(function(a, b){ return b.product_no - a.product_no; }).slice(0, 20); });
      if (!L.some(function(a){ return a.length; })) return;
      var css = "<style>#dk-pick .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}#dk-pick .hd b{font-size:17px;font-weight:800}#dk-pick .hd a{font-size:13px;color:#888;text-decoration:none}#dk-pick .tb{display:flex;gap:6px;margin-bottom:10px}#dk-pick .tb button{flex:0 0 auto;padding:7px 14px;border-radius:999px;border:1px solid #e5dcff;background:#fff;color:#5b2bb0;font-size:13px;font-weight:700}#dk-pick .tb button.on{background:#6a3fc8;color:#fff;border-color:#6a3fc8}#dk-pick .sr{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}#dk-pick .sr::-webkit-scrollbar{display:none}#dk-pick .sc{flex:0 0 38%;max-width:170px;text-decoration:none;color:#222}#dk-pick .im{position:relative;aspect-ratio:4/5;border-radius:8px;overflow:hidden;background:#f3f3f3}#dk-pick .im img{width:100%;height:100%;object-fit:cover}#dk-pick .nm{font-size:13px;line-height:1.35;margin-top:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#dk-pick .pr{font-size:15px;font-weight:800;margin-top:3px}#dk-pick .pr s{font-size:12px;color:#aaa;font-weight:400;margin-right:4px}</style>";
      var cur = 0; while (cur < L.length && !L[cur].length) cur++;
      function row(i){ return L[i].map(function(x){ var p = Math.round(parseFloat(x.price) || 0), rp = Math.round(parseFloat(x.retail_price) || 0); return "<a class='sc' href='/product/detail.html?product_no=" + x.product_no + "'><div class='im'><img src='" + x.list_image + "' alt='' loading='lazy'></div><div class='nm'>" + x.product_name.replace(/^\[[^\]]+\]\s*/, "") + "</div><div class='pr'>" + (rp > p ? "<s>" + won(rp) + "</s>" : "") + won(p) + "</div></a>"; }).join(""); }
      function draw(){ box.innerHTML = css + "<div class='hd'><b>💜 1+1 · 기획 · 1만원 이하</b><a href='" + PICK_TABS[cur][2] + "'>더보기 ›</a></div><div class='tb'>" + PICK_TABS.map(function(t, i){ return L[i].length ? "<button type='button' data-i='" + i + "'" + (i === cur ? " class='on'" : "") + ">" + t[0] + "</button>" : ""; }).join("") + "</div><div class='sr'>" + row(cur) + "</div>";
        [].forEach.call(box.querySelectorAll(".tb button"), function(b){ b.onclick = function(){ cur = +b.getAttribute("data-i"); draw(); }; }); }
      draw(); box.style.display = "";
    });
  }
  /* 2026-12-11 시온님 "홈 상단에는 공구상품이나 단독, 바배 상품을 먼저": 이름에 단독·바배·공구 가 든 판매 중 상품, 최근 등록순 */
  function soloBox(box){
    if (!box) return;
    var H = { headers: { "X-Cafe24-Client-Id": CID } }, seen = {}, all = [];
    var q = ["단독", "바배", "공구"];
    Promise.all(q.map(function(w){
      return fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&limit=100&product_name=" + encodeURIComponent(w) + "&fields=product_no,product_name,price,list_image,sold_out", H).then(function(r){ return r.json(); }).catch(function(){ return {}; });
    }).concat([fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&limit=100&category=75&fields=product_no,product_name,price,list_image,sold_out", H).then(function(r){ return r.json(); }).catch(function(){ return {}; })])).then(function(rs){
      rs.forEach(function(j){ (j.products || []).forEach(function(x){
        if (seen[x.product_no] || x.sold_out === "T" || /사은품/.test(x.product_name)) return;
        seen[x.product_no] = 1; all.push(x);
      }); });
      if (!all.length) return;
      all.sort(function(a, b){ return b.product_no - a.product_no; });
      var css = "<style>#dk-solo .sr{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}#dk-solo .sr::-webkit-scrollbar{display:none}#dk-solo .sc{flex:0 0 38%;max-width:170px;text-decoration:none;color:#222}#dk-solo .sc .im{position:relative;aspect-ratio:4/5;border-radius:8px;overflow:hidden;background:#f2f2f2}#dk-solo .sc img{width:100%;height:100%;object-fit:cover;object-position:center top;display:block}#dk-solo .sc i{position:absolute;left:6px;top:6px;font-style:normal;background:#e0245e;color:#fff;font-size:11px;font-weight:700;border-radius:4px;padding:3px 6px}#dk-solo .sc .nm{font-size:13px;line-height:1.4;margin-top:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#dk-solo .sc .pr{font-size:15px;font-weight:800;margin-top:3px}@media(min-width:1025px){#dk-solo .sc{flex-basis:170px}}</style>";
      box.innerHTML = css + "<style>#dk-solo .hd{display:flex;align-items:center;justify-content:space-between}#dk-solo .hd .mr{display:flex;align-items:center;gap:6px}#dk-solo .hd .mr a{font-size:13px;color:#888;text-decoration:none;white-space:nowrap}#dk-solo .hd .mr button{display:none;width:30px;height:30px;border-radius:50%;border:1px solid #ddd;background:#fff;color:#333;font-size:16px;line-height:1;cursor:pointer;padding:0}@media(min-width:1025px){#dk-solo .hd .mr button{display:inline-block}}</style><div class='hd'><h3>🔥 단독 · 공구 특가</h3><div class='mr'><button type='button' data-d='-1' aria-label='이전'>‹</button><button type='button' data-d='1' aria-label='다음'>›</button><a href='/product/list.html?cate_no=75'>더 보기 ›</a></div></div><div class='sr'>" + all.slice(0, 20).map(function(x){
        var nm = x.product_name || "", m = nm.match(/^\[([^\]]+)\]\s*/), tag = m ? m[1].replace(/\//g, "·") : (/공구/.test(nm) ? "공구" : "단독");
        return "<a class='sc' href='/product/detail.html?product_no=" + x.product_no + "'><div class='im'><img src='" + (x.list_image || "") + "' alt='' loading='lazy'><i>" + tag + "</i></div><div class='nm'>" + nm.replace(/^\[[^\]]+\]\s*/, "") + "</div><div class='pr'>" + won(Math.round(parseFloat(x.price) || 0)) + "</div></a>";
      }).join("") + "</div>";
      box.style.display = "";
      /* 2026-12-12 시온님 "옆으로 옮겨지지가 않아": PC 는 ‹ › 버튼·마우스 휠로 넘김 */
      var sr = box.querySelector(".sr");
      [].forEach.call(box.querySelectorAll(".hd button"), function(b){ b.onclick = function(){ sr.scrollBy({ left: +b.getAttribute("data-d") * sr.clientWidth * .8, behavior: "smooth" }); }; });
      sr.addEventListener("wheel", function(e){ if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && sr.scrollWidth > sr.clientWidth) { var x = sr.scrollLeft; sr.scrollLeft += e.deltaY; if (sr.scrollLeft !== x) e.preventDefault(); } }, { passive: false });
    });
  }
  var BM_SVG = {
    home: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8'><path d='M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z'/></svg>",
    cat: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8'><rect x='4' y='4' width='6.5' height='6.5' rx='1.5'/><rect x='13.5' y='4' width='6.5' height='6.5' rx='1.5'/><rect x='4' y='13.5' width='6.5' height='6.5' rx='1.5'/><rect x='13.5' y='13.5' width='6.5' height='6.5' rx='1.5'/></svg>",
    cart: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8'><path d='M3 4h2.5l2 11h10.5l2-8H6.5'/><circle cx='9' cy='19.5' r='1.4'/><circle cx='17' cy='19.5' r='1.4'/></svg>",
    wish: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8'><path d='M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z'/></svg>",
    my: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8'><circle cx='12' cy='8.5' r='4'/><path d='M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5'/></svg>"
  };
  function bmTab(){
    if (document.getElementById("dk-tab") || !document.body) return;
    /* 상품 상세·주문 화면은 아래 고정 구매 버튼이 있어서 탭을 안 띄움(2026-11-13 시온님 "아래 버튼이 안 나와") */
    if (document.querySelector(".xans-product-detail, #orderFixArea") || /^[/](order|product[/]detail)/.test(location.pathname) || /[/][0-9]+[/]category[/]/.test(location.pathname)) return;
    bmCss();
    var p = location.pathname, on = function(k){ return (k === "home" && bmHome()) || (k === "cart" && /basket/.test(p)) || (k === "wish" && /wish/.test(p)) || (k === "my" && /myshop|member/.test(p) && !/wish/.test(p)) ? " class='on'" : ""; };
    var t = document.createElement("nav"); t.id = "dk-tab";
    t.innerHTML = "<a href='/'" + on("home") + ">" + BM_SVG.home + "홈</a><a href='#none' data-cat='1'>" + BM_SVG.cat + "카테고리</a><a href='/order/basket.html'" + on("cart") + ">" + BM_SVG.cart + "장바구니<i style='display:none'></i></a><a href='/myshop/wish_list.html'" + on("wish") + ">" + BM_SVG.wish + "관심</a><a href='/myshop/index.html'" + on("my") + ">" + BM_SVG.my + "MY</a>";
    document.body.appendChild(t); document.body.classList.add("dk-hastab");
    t.querySelector("[data-cat]").onclick = function(e){ e.preventDefault(); bmCat(); };
    function cnt(){ var c = document.querySelector(".xans-layout-orderbasketcount .count, .EC-Layout-Basket-count, #xans_myshop_basket_cnt"); var n = c ? num(c.textContent) : 0; var i = t.querySelector("i"); i.textContent = n; i.style.display = n ? "block" : "none"; }
    cnt(); setTimeout(cnt, 1500);
    /* 2026-11-20 시온님 "하단바가 이상한데": 아이폰 사파리에서 주소창·키보드가 사라진 뒤 화면 기준(레이아웃 뷰포트)이 늦게 바뀌면 아래 탭이 화면 중간에 떠 있음 → 실제 보이는 화면(visualViewport) 바닥에 맞춰 내림, 글자 입력 중엔 숨김 */
    (function(){
      var vv = window.visualViewport; if (!vv) return;
      function fix(){
        var a = document.activeElement, typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
        var gap = Math.round(vv.height + vv.offsetTop - window.innerHeight);
        t.style.visibility = typing ? "hidden" : "";
        t.style.transform = (!typing && Math.abs(gap) > 2 && vv.scale < 1.05) ? "translateY(" + gap + "px)" : "";
      }
      vv.addEventListener("resize", fix); vv.addEventListener("scroll", fix);
      window.addEventListener("scroll", fix, { passive: true }); window.addEventListener("orientationchange", function(){ setTimeout(fix, 400); });
      document.addEventListener("focusin", fix); document.addEventListener("focusout", function(){ setTimeout(fix, 300); setTimeout(fix, 900); });
      fix();
    })();
    /* 휴대폰 위 ☰ 도 같은 카테고리 창으로 (PC 는 원래 전체메뉴) */
    document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest(".eNavFold"); if (b && bmMobile()) { e.preventDefault(); e.stopPropagation(); bmCat(); } }, true);
  }
  function bmCat(){
    bmCss();
    var c = document.getElementById("dk-cat");
    if (!c) {
      c = document.createElement("div"); c.id = "dk-cat";
      c.innerHTML = "<div class='ct'><a href='#none' class='on' data-t='c'>카테고리</a><a href='#none' data-t='b'>브랜드</a><a href='#none' class='x' aria-label='닫기'>✕</a></div><div class='cb'><div class='cl'></div><div class='cr'></div></div>";
      document.body.appendChild(c);
      c.querySelector(".x").onclick = function(e){ e.preventDefault(); c.classList.remove("on"); document.documentElement.style.overflow = ""; };
      [].forEach.call(c.querySelectorAll("[data-t]"), function(a){ a.onclick = function(e){ e.preventDefault(); [].forEach.call(c.querySelectorAll("[data-t]"), function(x){ x.classList.toggle("on", x === a); }); bmCatTab(c, a.getAttribute("data-t")); }; });
      bmCatTab(c, "c");
    }
    c.classList.add("on"); document.documentElement.style.overflow = "hidden";
  }
  function bmCatTab(c, t){
    var L = c.querySelector(".cl"), R2 = c.querySelector(".cr");
    if (t === "c") {
      L.innerHTML = BM_CATS.map(function(x, i){ return "<a href='#none' data-i='" + i + "'" + (i ? "" : " class='on'") + ">" + x[0] + "</a>"; }).join("");
      [].forEach.call(L.querySelectorAll("a"), function(a){ a.onclick = function(e){ e.preventDefault(); [].forEach.call(L.querySelectorAll("a"), function(x){ x.classList.toggle("on", x === a); }); bmCatRight(R2, BM_CATS[+a.getAttribute("data-i")]); }; });
      bmCatRight(R2, BM_CATS[0]);
      return;
    }
    L.innerHTML = "<a href='#none' class='on'>전체 브랜드</a>";
    R2.innerHTML = "<a class='ca' href='/product/brand_size.html'>브랜드별 사이즈표 <span>›</span></a><div class='cs'></div>";
    var cs = R2.querySelector(".cs"), seen = {};
    function add(nm, url){ if (seen[nm]) return; seen[nm] = 1; var a = document.createElement("a"); a.href = url; a.textContent = nm; cs.appendChild(a); }
    fetch("https://dagguu.cafe24api.com/api/v2/categories?parent_category_no=42&limit=100&fields=category_no,category_name", { headers: { "X-Cafe24-Client-Id": CID } }).then(function(r){ return r.json(); })
      .then(function(j){ (j.categories || []).forEach(function(x){ add(x.category_name, "/product/list.html?cate_no=" + x.category_no); }); })
      .catch(function(){}).then(function(){ BM_QBRANDS.forEach(function(b){ add(b, "/product/search.html?keyword=" + encodeURIComponent(b)); }); });
  }
  function bmCatRight(R2, x){
    var url = bmUrl(x[1]);
    R2.innerHTML = "<a class='ca' href='" + url + "'>" + x[0] + " 전체보기 <span>›</span></a><div class='cp'><h4>이 카테고리 상품</h4><div class='cg'><span style='grid-column:1/-1;font-size:13px;color:#999'>불러오는 중…</span></div></div>";
    var g = R2.querySelector(".cg");
    fetch(url, { credentials: "include" }).then(function(r){ return r.text(); }).then(function(h){
      var d = new DOMParser().parseFromString(h, "text/html"), lis = d.querySelectorAll(".xans-product-normalpackage ul.prdList > li, .xans-product-listnormal ul.prdList > li, ul.prdList > li"), out = [];
      var sn = {};
      [].some.call(lis, function(li){
        var a = li.querySelector(".name a"), img = li.querySelector(".thumbnail img, .prdImg img"); if (!a || !img) return false;
        var hk = (a.getAttribute("href") || "").replace(/[/]category[/].*$/, ""); if (sn[hk]) return false; sn[hk] = 1;
        var price = 0, sale = 0;
        [].forEach.call(li.querySelectorAll(".spec li"), function(y){ var t = y.textContent.replace(/ +/g, " "); if (/판매가/.test(t)) price = num(t.split(":")[1]); if (/최적할인가/.test(t)) sale = num(t.split(":")[1]); });
        out.push("<a href='" + a.getAttribute("href") + "'><img src='" + (img.getAttribute("ec-data-src") || img.getAttribute("src")) + "' alt='' loading='lazy'><span>" + esc(bmName(a.textContent.replace(/상품명 *:/, ""))) + "</span><b>" +
          (sale && sale < price ? "<em>" + Math.round((1 - sale / price) * 100) + "%</em>" + won(sale) : won(price)) + "</b></a>");
        return out.length >= 6;
      });
      g.innerHTML = out.length ? out.join("") : "<span style='grid-column:1/-1;font-size:13px;color:#999'>상품을 준비하고 있어요</span>";
    }).catch(function(){ g.innerHTML = ""; });
  }
  function bmPop(){
    if (!bmHome() || document.getElementById("dk-pop") || window.dkBmPop) return;
    var day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    try { if (localStorage.getItem("dk_pop_hide") === day || sessionStorage.getItem("dk_pop_seen")) return; } catch(e){}
    window.dkBmPop = 1;
    setTimeout(function(){
      bmCss();
      var logged = isLogged();
      /* 2026-11-13 시온님(바잇미 팝업 보여주며 "배경은 어떻게든 사진을 깔아줘"): 사진 꽉 채운 슬라이드 + 스티커 + 흰 글씨, 1 / N, 자동 넘김.
         첫 장 = 가입 혜택(로그인 후 = 커피 이벤트), 다음 장 = 홈 배너(B1~B4, 다꾸 kids/banner, 매일 새로 만듦). 사진은 인기 브랜드 모델 컷(kids_banner_pick.json 과 같은 사진). */
      var PH1 = "https://ecimg.cafe24img.com/pg3599b80335735046/dagguu/web/upload/NNEditor/20261111/ad12ac6c63c584e8930f3661cb526942.jpg";
      var PH2 = "https://ecimg.cafe24img.com/pg3599b80335735046/dagguu/web/upload/NNEditor/20261111/9b57e1866ba44d2bf1be89f7bb018101.jpg";
      var first = logged
        ? "<a class='ps' href='/product/coffee.html' style='background-image:url(" + PH2 + ")'><i class='s1'>☕ 커피 이벤트</i><i class='s2'>상시 10명</i><span class='tx'><b>@dagguu.kids 태그하고<br>커피 받아가세요</b><small>우리 아이 코디 사진에 태그만 하면 돼요</small></span></a>"
        : "<a class='ps' href='/member/agreement.html' style='background-image:url(" + PH1 + ")'><i class='s1'>🎁 첫 가입 혜택</i><i class='s2'>바로 지급</i><span class='tx'><b>1초 가입하면<br>1만원 쿠폰!</b><small>10만원 이상 주문 시 · 수신 동의하면 적립금 1,000원도</small></span></a>";
      var dd = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10).replace(/-/g, "");
      var bans = BM_BAN.map(function(x){ return "<a class='ps' href='" + x[1] + "' style='background-image:url(https://www.dagguu.com/kids/banner/B" + x[0] + "m.jpg?d=" + dd + "v4)'></a>"; }).join("");
      /* 12월 다꾸키즈데이(2026-12-01 시온님 "1일부터 7일까지 메인 팝업"): 12/1 기준 회원(가족·지인 제외 38명)에게 1만원 쿠폰(5만원 이상)+적립금 1만원, 12/7까지 사용, 안 쓴 적립금 12/8 회수. 12/8 0시(한국)부터 자동으로 안 보임 */
      var kday = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), dkd = "";
      if (kday >= "2026-12-01" && kday <= "2026-12-07") {
        dkd = "<a class='ps' href='" + (logged ? "/myshop/coupon/coupon.html" : "/member/login.html") + "' style='background-image:url(" + PH2 + ")'><i class='s1'>🎁 12월 다꾸키즈데이</i><i class='s2'>12/7까지</i><span class='tx'><b>1만원 쿠폰 +<br>적립금 1만원 💜</b><small>" + (logged ? "쿠폰함에서 확인해 보세요" : "로그인하고 쿠폰함에서 확인해 보세요") + "</small></span></a>";
        first = dkd + first;
      }
      /* 12월 체험단 당첨자(2026-12-09 시온님 "12월 당첨자 팝업으로", 이름·번호 가운데는 가림 — 원래 이름·번호는 저장소에 넣지 않음). 1월 당첨자 발표 전까지 첫 장 */
      var WIN = [["이**","010-****-8002"],["한**","010-****-8734"],["양**","010-****-2979"],["강**","010-****-5665"],["백**","010-****-5690"],["고**","010-****-9283"],["이**","010-****-9366"],["박**","010-****-1202"],["한**","010-****-1617"],["임**","010-****-0068"]], win = "";
      if (kday >= "2026-12-09") {  /* 2026-12-23 시온님 "1월 당첨자 발표하기 전까지는 계속" — 끝 날짜 없음, 1월 당첨자 올릴 때 이 장을 바꾼다 */
        win = "<a class='ps win' href='/product/coffee.html?t=exp'><span class='wh'><i>🎉 당첨을 축하드려요</i><b>12월 다꾸키즈 체험단 당첨자</b><small>벙어리장갑 체험단 · " + WIN.length + "명</small></span><span class='wl'>" + WIN.map(function(w){ return "<span><b>" + w[0] + "</b>" + w[1] + "</span>"; }).join("") + "</span><span class='wf'>당첨되신 분께는 카카오톡으로 따로 안내드려요</span></a>";
        /* 2026-12-23 시온님 "12월 당첨자에 콘요술양말 당첨자 추가" — 한 장에 다 안 들어가서 다음 장으로 */
        var WIN2 = [["김**","010-****-0403"],["방**","010-****-7026"],["이**","010-****-8301"],["윤**","010-****-7178"],["박**","010-****-4330"],["천**","010-****-5138"]];
        var win2 = "<a class='ps win' href='/product/coffee.html?t=exp'><span class='wh'><i>🎉 당첨을 축하드려요</i><b>12월 다꾸키즈 체험단 당첨자</b><small>콘요술양말 체험단 · " + WIN2.length + "명</small></span><span class='wl'>" + WIN2.map(function(w){ return "<span><b>" + w[0] + "</b>" + w[1] + "</span>"; }).join("") + "</span><span class='wf'>당첨되신 분께는 카카오톡으로 따로 안내드려요</span></a>";
        first = win + win2 + first;
      }
      /* 시즌 품절 안내(2026-12-17 22시 시온님 "팝업 말고 당첨자 나오는 거처럼"): 홈 팝업 첫 장, 2027-02-28까지 */
      var sold = "";
      if (kday <= "2027-02-28") {
        sold = "<a class='ps win' href='#none' onclick='return false'><span class='wh'><i>📦 꼭 읽어 주세요</i><b>겨울 시즌 품절 기간 안내</b><small>주문 후 품절 안내를 받으실 수 있어요</small></span><span class='wl sd'><span>🔔 품절되면 바로 연락드려요</span><span>💳 품절 상품만 부분 취소(환불)</span><span>📦 나머지 상품은 그대로 발송</span><span>🔁 다른 색상·사이즈로 변경 가능</span></span><span class='wf'>찾으시는 상품이 있으면 카카오톡으로 재고 먼저 물어봐 주세요</span></a>";
        first = sold + first;
      }
      /* 2026-12-28 시온님 "스윗드림코튼실내복 공구중 다꾸키즈 팝업으로 홍보": 홈 팝업 첫 장(품절·마감되면 이 줄을 지운다) */
      var sd = "<a class='ps' href='/product/detail.html?product_no=4511&cate_no=75' style='background-image:url(https://ecimg.cafe24img.com/pg3599b80335735046/dagguu/web/upload/NNEditor/20261222/0ecf5f6a90f806f1f6e6d424f49b8fea.jpg)'><i class='s1'>🧸 공구 진행 중</i><i class='s2'>품절 시 마감</i><span class='tx'><b>스윗드림 코튼<br>시보리 실내복</b><small>공구가 15,900원 · 포근한 코튼 시보리</small></span></a>";
      first = sd + first;
      /* 2026-12-30 시온님 "26겨울마감 SALE 팝업" — 홈 팝업 첫 장(세일 끝나면 지운다) */
      first = "<a class='ps' href='/product/list.html?cate_no=79' style='background-image:url(https://ecimg.cafe24img.com/pg3599b80335735046/dagguu/web/product/big/20261228/9142136880ef475021801622aeba4800.jpg)'><i class='s1' style='background:#e8202a'>❄️ 26겨울 마감세일</i><i class='s2'>SALE</i><span class='tx'><b>겨울옷<br>세일가로 만나요</b><small>디그린 · 미니로브 · 아토메메 · 아오스타 외<br>주문 후 품절로 취소될 수 있어요</small></span></a>" + first;
      var n = 1 + BM_BAN.length + (dkd ? 1 : 0) + (win ? 2 : 0) + (sold ? 1 : 0) + 2;
      var p = document.createElement("div"); p.id = "dk-pop";
      if (!document.getElementById("dk-pop2-css")) { var st = document.createElement("style"); st.id = "dk-pop2-css";
        st.textContent = "#dk-pop .pr{position:relative}#dk-pop .pt{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}#dk-pop .pt::-webkit-scrollbar{display:none}" +
          "#dk-pop .ps{flex:0 0 100%;scroll-snap-align:start;aspect-ratio:8/5;background:#ddd center 22%/cover no-repeat;position:relative;display:block;text-decoration:none;overflow:hidden}" +
          "#dk-pop .ps:before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 80% 60% at 50% 72%,rgba(0,0,0,.45),rgba(0,0,0,0) 72%),linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.35))}" +
          "#dk-pop .ps[style*='kids/banner']:before{display:none}" +
          "#dk-pop .ps i{position:absolute;font-style:normal;font-size:13px;font-weight:700;border-radius:999px;padding:5px 12px;box-shadow:0 4px 12px rgba(0,0,0,.15)}#dk-pop .ps .s1{left:7%;top:36%;background:#6a3fc8;color:#fff}#dk-pop .ps .s2{right:7%;top:36%;background:#ffe94d;color:#2a1b55}" +
          "#dk-pop .ps .tx{position:absolute;left:0;right:0;bottom:9%;text-align:center;color:#fff;text-shadow:0 2px 4px rgba(0,0,0,.35),0 6px 20px rgba(0,0,0,.45)}#dk-pop .ps .tx b{display:block;font-size:clamp(20px,6vw,28px);font-weight:800;line-height:1.25;letter-spacing:-1px}#dk-pop .ps .tx small{display:block;margin-top:6px;font-size:12.5px;font-weight:500;opacity:.95}" +
          "#dk-pop .ps.win{background:linear-gradient(160deg,#f6f0ff,#fff 55%,#fff6d9);display:flex;flex-direction:column;justify-content:center;padding:4% 6%;box-sizing:border-box;color:#2a1b55}#dk-pop .ps.win:before{display:none}#dk-pop .ps.win .wh{text-align:center}#dk-pop .ps.win .wh i{position:static;display:inline-block;box-shadow:none;background:#6a3fc8;color:#fff;font-size:11px;padding:3px 10px}#dk-pop .ps.win .wh b{display:block;font-size:clamp(15px,4.4vw,20px);font-weight:800;margin-top:5px;letter-spacing:-.5px}#dk-pop .ps.win .wh small{display:block;font-size:11.5px;color:#6a5a8a;margin-top:2px}#dk-pop .ps.win .wl{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;margin-top:7px;font-size:clamp(11px,3.1vw,13px);color:#444}#dk-pop .ps.win .wl span{display:flex;justify-content:space-between;gap:6px;background:rgba(255,255,255,.85);border-radius:8px;padding:2px 8px}#dk-pop .ps.win .wl b{color:#2a1b55}#dk-pop .ps.win .wl.sd{grid-template-columns:1fr;gap:4px}#dk-pop .ps.win .wl.sd span{justify-content:flex-start;padding:4px 10px}#dk-pop .ps.win .wf{text-align:center;font-size:10.5px;color:#8a7aa8;margin-top:6px}" +
          "#dk-pop .pc{position:absolute;right:12px;top:12px;background:rgba(0,0,0,.45);color:#fff;font-size:12px;font-weight:600;border-radius:999px;padding:4px 10px;pointer-events:none}";
        document.head.appendChild(st); }
      p.innerHTML = "<div class='pw'><div class='pr'><div class='pt'>" + first + bans + "</div><span class='pc'>1 / " + n + "</span></div><div class='pf'><a href='#none' class='h'>오늘 하루 보지 않기</a><a href='#none' class='c'>닫기</a></div></div>";
      document.body.appendChild(p);
      try { sessionStorage.setItem("dk_pop_seen", "1"); } catch(e){}
      var tr = p.querySelector(".pt"), pc = p.querySelector(".pc"), hold = false, tm;
      function cur(){ return Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)); }
      tr.addEventListener("scroll", function(){ pc.textContent = (cur() + 1) + " / " + n; }, { passive: true });
      tr.addEventListener("touchstart", function(){ hold = true; }, { passive: true });
      tm = setInterval(function(){ if (hold || !p.parentNode || dkBusy()) return; tr.scrollTo({ left: ((cur() + 1) % n) * tr.clientWidth, behavior: "smooth" }); }, 3500);
      function close(){ clearInterval(tm); if (p.parentNode) p.parentNode.removeChild(p); }
      p.querySelector(".c").onclick = function(e){ e.preventDefault(); close(); };
      p.querySelector(".h").onclick = function(e){ e.preventDefault(); try { localStorage.setItem("dk_pop_hide", day); } catch(x){} close(); };
      p.onclick = function(e){ if (e.target === p) close(); };
    }, 1500);
  }
  /* 체험단 당첨자 발표 팝업(2026-11-20 시온님 "11월 당첨자 윤** 님 010-****-5678 이런 식으로 축하드립니다"): Supabase exp_winners(이름 첫 글자·번호 뒤 4자리만) — 이번 달 당첨자가 있으면 홈에서 먼저 띄우고, 없으면 원래 홈 팝업 */
  function winPop(done){
    if (!bmHome()) return done(false);
    var now = new Date(Date.now() + 9 * 3600000), day = now.toISOString().slice(0, 10), mon = day.slice(0, 7), mn = +day.slice(5, 7);
    try { if (localStorage.getItem("dk_win_hide") === day || sessionStorage.getItem("dk_win_seen")) return done(false); } catch(e){}
    gfRpc("exp_winners", { p_month: mon }).then(function(L){
      if (!L || !L.length) return done(false);
      try { sessionStorage.setItem("dk_win_seen", "1"); } catch(e){}
      var rows = L.map(function(x){ return "<li style='display:flex;justify-content:space-between;gap:8px;padding:9px 2px;border-bottom:1px dashed #eadff9;font-size:14.5px'><span><b>" + gfEsc(x.nm) + "</b> 님 <span style='color:#888'>" + gfEsc(x.ph) + "</span></span><span style='color:#6a3fc8;font-size:12.5px;text-align:right;max-width:48%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + gfEsc((x.title || "").replace(/ ?체험단$/, "")) + "</span></li>"; }).join("");
      var w = document.createElement("div"); w.id = "dk-win";
      w.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box";
      w.innerHTML = "<div style='background:#fff;border-radius:18px;width:100%;max-width:380px;max-height:82vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.25)'>" +
        "<div style='background:linear-gradient(135deg,#7b4fe0,#b18cff);color:#fff;text-align:center;padding:22px 16px 18px'><div style='font-size:34px'>🎉</div><div style='font-size:13px;opacity:.9;margin-top:4px'>다꾸키즈 체험단</div><div style='font-size:21px;font-weight:800;margin-top:2px'>" + mn + "월 당첨자 발표</div></div>" +
        "<ul style='list-style:none;margin:0;padding:6px 18px;overflow-y:auto'>" + rows + "</ul>" +
        "<div style='padding:12px 18px 4px;text-align:center;font-size:15px;font-weight:700;color:#333'>당첨을 축하드립니다! 💜</div>" +
        "<div style='padding:0 18px 14px;text-align:center;font-size:12px;color:#888;line-height:1.6'>당첨되신 분께는 따로 연락드려요.<br>다음 체험단도 많이 신청해 주세요.</div>" +
        "<a href='/product/coffee.html?t=exp' style='display:block;margin:0 18px 12px;height:46px;line-height:46px;border-radius:23px;background:#6a3fc8;color:#fff;text-align:center;font-weight:700;text-decoration:none'>모집 중인 체험단 보기 ›</a>" +
        "<div style='display:flex;border-top:1px solid #eee'><a href='#none' class='h' style='flex:1;text-align:center;padding:13px 0;font-size:13px;color:#888;text-decoration:none'>오늘 하루 보지 않기</a><a href='#none' class='x' style='flex:1;text-align:center;padding:13px 0;font-size:13px;color:#333;font-weight:700;text-decoration:none;border-left:1px solid #eee'>닫기</a></div></div>";
      document.body.appendChild(w);
      function close(){ w.remove(); }
      w.querySelector(".x").onclick = function(e){ e.preventDefault(); close(); };
      w.querySelector(".h").onclick = function(e){ e.preventDefault(); try { localStorage.setItem("dk_win_hide", day); } catch(x){} close(); };
      w.onclick = function(e){ if (e.target === w) close(); };
      try { gtag("event", "win_popup_view", { n: L.length }); } catch(e){}
      done(true);
    }).catch(function(){ done(false); });
  }
  function homeBM(){ try { bmBuild(); } catch(e){} try { bmTab(); } catch(e){} try { winPop(function(shown){ if (!shown) { try { bmPop(); } catch(e){} } }); } catch(e){ try { bmPop(); } catch(e2){} } }

  /* 로그인 화면 PC: 위로 옮긴 카카오 로그인 칸이 왼쪽에 붙던 것(2026-11-13 시온님) → 아이디 칸과 같은 폭으로 가운데 */
  function loginFix(){ var s = document.querySelector(".xans-member-login .login__sns.dk-top"); if (!s) return; ["max-width:400px", "margin-left:auto", "margin-right:auto"].forEach(function(x){ var k = x.split(":"); s.style.setProperty(k[0], k[1], "important"); }); }
  /* ---------- ⑬ 바잇미 느낌 전체 손질 (2026-11-13 시온님 "응 그렇게해줘") ----------
     맨 위 띠배너 밝은 노랑 + ✕(오늘 하루 숨김), 상단 글자 메뉴 굵고 크게·고른 칸 밑줄, 상품 카드 사진 정사각형·이름 2줄(상품명 뒤 검색어 꼬리는 화면에서만 뗌)·가격 크게,
     상세·장바구니 버튼 보라 둥글게. 카페24 상품명(검색용)은 그대로 둔다. */
  /* 2026-12-09 시온님 "다꾸키즈 로고도 바꿔줘" → "다꾸체험단 로고랑 디자인 똑같게": 보라 둥근 네모(흰 ㄷㄲ/ㅋㅈ) + 굵은 검정 "다꾸키즈"(다꾸체험단 appbar 로고와 같은 모양) */
  var KLOGO_D = "M23.98 36.65V40.84H43.75V36.65H29.33V28.00H43.52V23.81H23.98Z M53.97 23.88V28.07H60.50V40.80H65.71V23.88ZM67.00 23.88V28.07H72.74V40.80H77.99V23.88Z M24.54 58.51V62.70H38.73V66.07L23.62 66.66L24.21 71.15L38.73 70.13V76.10H44.08V58.51Z M56.28 58.51V62.70H63.54V62.84C63.54 66.99 61.52 70.95 55.12 72.31L57.53 76.33C61.85 75.24 64.62 73.00 66.18 70.00C67.73 73.00 70.50 75.24 74.82 76.33L77.23 72.31C70.83 70.95 68.82 66.99 68.82 62.84V62.70H76.34V58.51Z";
  function klogoSvg(n){ return "<svg width='" + n + "' height='" + n + "' viewBox='0 0 100 100' aria-hidden='true' style='flex:0 0 auto;display:block'><rect x='.5' y='.5' width='99' height='99' rx='23' fill='#6a3fc8'/><path fill='#fff' d='" + KLOGO_D + "'/></svg>"; }
  /* 2026-12-09 12:37 시온님 "사이트에는 다꾸키즈로 그대로": 화면에서는 안 씀(run 에서 뺌). 로고 그림은 시온님께 파일로만 드림 */
  function logoFix(){
    var ls = document.querySelectorAll(".dk-logo"); if (!ls.length) return;
    if (!document.getElementById("dk-logo2-css")) { var st = document.createElement("style"); st.id = "dk-logo2-css";
      st.textContent = "html body .dk-logo.dk-l2{display:inline-flex!important;align-items:center;gap:8px;font-size:24px!important;font-weight:900!important;letter-spacing:-.04em!important;color:#111!important;line-height:1!important;vertical-align:middle}html body .dk-logo.dk-l2 svg{width:30px;height:30px}@media (max-width:1024px){html body .dk-logo.dk-l2{font-size:20px!important;gap:7px}html body .dk-logo.dk-l2 svg{width:26px;height:26px}}";
      document.head.appendChild(st); }
    for (var i = 0; i < ls.length; i++) { var l = ls[i]; if (l.classList.contains("dk-l2")) continue; l.classList.add("dk-l2"); l.setAttribute("aria-label", "다꾸키즈"); l.innerHTML = klogoSvg(30) + "<b style='font-weight:900'>다꾸키즈</b>"; }
    try { var href = "data:image/svg+xml," + encodeURIComponent(klogoSvg(64).replace("aria-hidden='true'", "xmlns='http://www.w3.org/2000/svg'")); var fl = document.querySelectorAll("link[rel~='icon']"); if (fl.length) for (var k = 0; k < fl.length; k++) fl[k].href = href; else { var ln = document.createElement("link"); ln.rel = "icon"; ln.href = href; document.head.appendChild(ln); } } catch (e) {}
  }
  function bmStyle(){
    if (!document.getElementById("dk-bms-css")) {
      var st = document.createElement("style"); st.id = "dk-bms-css";
      st.textContent =
        ".main_top_banner{background:#fff35c!important}.main_top_banner .top_banner_text a{color:#5b2fc0!important;font-weight:500!important}.main_top_banner{position:relative}" +
        ".main_top_banner .top_banner_close{display:none!important}#dk-tbx{position:absolute;right:12px;top:50%;transform:translateY(-50%);width:28px;height:28px;border:0;background:none;font-size:20px;line-height:28px;color:#333;cursor:pointer;padding:0;z-index:2}" +
        "@media(max-width:1024px){.dk-wrap{padding-left:14px!important;padding-right:14px!important}#dk-bm{padding-left:0!important;padding-right:0!important}}" + ".dk-mnav{border-bottom:1px solid #eee!important;padding:4px 2px 0!important}.dk-mnav a{font-size:14px!important;font-weight:400!important;letter-spacing:-.3px;margin:0 6px!important;padding:11px 2px 10px!important;border-bottom:2px solid transparent}.dk-mnav a:first-child{margin-left:12px!important}.dk-mnav a:not([style*='color']){color:#222!important}.dk-mnav a.dk-n{font-weight:500!important;color:#6a3fc8!important;border-bottom-color:transparent!important}" +
        "@media(min-width:1025px){.top_category>ul>li>a{font-size:15px!important;font-weight:400!important}.top_category>ul>li>a:not([style*='color']){color:#222}}" +
        "ul.prdList>li .thumbnail{position:relative;overflow:hidden;border-radius:6px;background:#f4f4f4}ul.prdList>li .thumbnail>a{display:block;aspect-ratio:4/5!important}ul.prdList>li .thumbnail>a img{width:100%!important;height:100%!important;object-fit:cover;object-position:center top}" +
        "ul.prdList>li .description .name{margin-top:9px!important}ul.prdList>li .description .name a span:not(.title){font-size:14px!important;color:#444!important;line-height:1.45!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
        "ul.prdList>li .description .spec li.dk-ns span{font-size:17px!important}ul.prdList>li .description .spec li>span[style*='font-weight:bold']{font-size:16px!important}ul.prdList>li .description .spec li>span[style*='line-through']{font-size:13px!important}" +
        ".xans-product-action .btnSubmit,.xans-product-action #btnBuy,.infoArea .productAction .btnSubmit{background:#6a3fc8!important;border-color:#6a3fc8!important;border-radius:8px!important}.infoArea .productAction .btnNormal,.infoArea .productAction .btnBasic{border-radius:8px!important}" +
        ".xans-order-totalorder .btnSubmit,.xans-order-basketpackage .btnSubmit{background:#6a3fc8!important;border-color:#6a3fc8!important;border-radius:8px!important}";
      document.head.appendChild(st);
    }
    var tb = document.querySelector(".main_top_banner"), day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    if (tb) {
      try { if (localStorage.getItem("dk_tb_hide") === day) tb.style.setProperty("display", "none", "important"); } catch(e){}
      if (!document.getElementById("dk-tbx")) { var b = document.createElement("button"); b.id = "dk-tbx"; b.type = "button"; b.setAttribute("aria-label", "오늘 하루 닫기"); b.textContent = "✕"; b.onclick = function(){ tb.style.setProperty("display", "none", "important"); try { localStorage.setItem("dk_tb_hide", day); } catch(e){} setTimeout(function(){ window.dispatchEvent(new Event("resize")); }, 50); }; tb.appendChild(b); }
    }
    if (tb) tbRoll(tb);
    var mn = document.querySelector(".dk-mnav"); if (mn && !mn.hasAttribute("data-built") && !mn.querySelector(".dk-n")) { var f = mn.querySelector("a"); if (f) f.classList.add("dk-n"); }
    bmNames();
  }
  /* 상단 띠배너 롤링(2026-11-20 시온님 "상단롤링배너에 친구에게 선물해보세요! 선물하기 쿠폰받기> 선물하기시 추가할인!"): 원래 문구 + 선물하기 두 줄을 3초마다 위로 넘김 */
  var GIFT_CP = "6086824593700007032";
  function tbRoll(tb){
    var box = tb.querySelector(".top_banner_text"); if (!box || box.getAttribute("data-dkroll")) return;
    var a0 = box.querySelector("a"); if (!a0) return;
    box.setAttribute("data-dkroll", "1");
    if (!document.getElementById("dk-tbr-css")) { var st = document.createElement("style"); st.id = "dk-tbr-css";
      st.textContent = ".dk-tbr{position:relative;height:1.6em;overflow:hidden}.dk-tbr>div{transition:transform .45s ease}.dk-tbr a{display:block;text-align:center;height:1.6em;line-height:1.6em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dk-tbr a b{font-weight:700}";
      document.head.appendChild(st); }
    var dl = "/exec/front/newcoupon/IssueDownload?coupon_no=" + GIFT_CP + "&opener_url=" + encodeURIComponent("/product/list.html?cate_no=66");
    var w = document.createElement("div"); w.className = "dk-tbr"; var inner = document.createElement("div");
    var c0 = a0.cloneNode(true);
    var c1 = document.createElement("a"); c1.href = dl; c1.innerHTML = "🎁 친구에게 선물해보세요! <b>선물하기 쿠폰받기 ›</b>";
    var c2 = document.createElement("a"); c2.href = "/product/list.html?cate_no=66"; c2.innerHTML = "💜 선물하기 시 추가할인! <b>3만원 이상 3,000원 ›</b>";
    var c3 = c0.cloneNode(true); /* 끝에서 처음으로 자연스럽게 */
    [c0, c1, c3].forEach(function(x){ inner.appendChild(x); });
    [c1].forEach(function(x){ x.onclick = function(){ try { gtag("event", "gift_banner_click", { to: x === c1 ? "coupon" : "category" }); } catch(e){} }; });
    w.appendChild(inner); a0.style.display = "none"; box.appendChild(w);
    var i = 0, n = 2;
    setInterval(function(){
      if (document.hidden) return;
      i++; inner.style.transition = "transform .45s ease"; inner.style.transform = "translateY(-" + (i * 1.6) + "em)";
      if (i === n) setTimeout(function(){ inner.style.transition = "none"; inner.style.transform = "translateY(0)"; i = 0; }, 500);
    }, 3200);
  }
  function bmNames(){
    [].forEach.call(document.querySelectorAll("ul.prdList>li .description .name a span:not(.title), #dk-cat .cg span, .infoArea .headingArea h1, .infoArea .headingArea h2"), function(sp){
      if (sp.getAttribute("data-dkn")) return; var t = sp.textContent, n = bmName(t); if (n && n !== t) { sp.setAttribute("title", t); sp.textContent = n; } sp.setAttribute("data-dkn", "1");
    });
  }
  /* 2026-12-30 시온님: 목록 가격 = 원래 가격(줄그은 가격) 굵은 검정 + 할인가 줄 숨김 + 쿠폰적용가 빨간 큰 글씨 (쿠폰적용가가 보일 때만 — 비로그인 손님) */
  function cpBig(){
    [].forEach.call(document.querySelectorAll("ul.spec li.dk-cp"), function(cp){
      var ul = cp.parentNode; if (!ul || ul.getAttribute("data-dkcb")) return; ul.setAttribute("data-dkcb", "1");
      var orig = null, sale = null;
      [].forEach.call(ul.children, function(li){ if (li === cp || li.style.display === "none") return; var sp = li.querySelector("span[style*='line-through']"); if (sp && !orig) { orig = sp; return; } if (!sale && /[0-9],?[0-9]*원/.test(li.textContent) && !/dk-/.test(li.className)) sale = li; });
      if (orig) { orig.style.setProperty("color", "#111", "important"); orig.style.setProperty("font-weight", "800", "important"); orig.style.setProperty("font-size", "15px", "important"); if (sale) sale.style.setProperty("display", "none", "important"); }
      var cs = cp.querySelector("span"); if (cs) { cs.style.setProperty("color", "#e02020", "important"); cs.style.setProperty("font-size", "18px", "important"); cs.style.setProperty("font-weight", "800", "important"); }
    });
  }
  (function(){ var tm9; try { new MutationObserver(function(){ clearTimeout(tm9); tm9 = setTimeout(function(){ try { cpBig(); } catch(e){} }, 250); }).observe(document.documentElement, { childList: true, subtree: true }); } catch(e){} try { cpBig(); } catch(e){} })();
  (function(){ var tm; try { new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(bmNames, 200); }).observe(document.documentElement, { childList: true, subtree: true }); } catch(e){} })();

  /* ---------- ⑮ 상품 공유 (2026-11-13 시온님이 바잇미 상품 화면·공유 창 보여주며 "공유 모양 저 위치, 말풍선, 클릭하면 저렇게") ----------
     상품 이름 위 줄: 왼쪽 브랜드 ›, 오른쪽 공유 아이콘 + 위에 말풍선 "상품 링크 공유하고 최대 3% 포인트 받기".
     누르면 아래에서 올라오는 "제품 공유하기" 창: 포인트 카드(링크 칸 + 복사) · 링크 복사하기 · 카카오톡 공유하기(휴대폰 공유 창).
     파트너 기기(localStorage dk_dpme, 다꾸파트너스 #/dp 에서 켬)면 내 수익 링크(&pt=코드), 아니면 상품 링크 + 다꾸파트너스 가입 안내.
     예전 보라 "공유하기" 큰 버튼(footer dp_track.js #dk-dpshare)은 숨김. 포인트 = 다꾸키즈 적립금(상품 금액 3%). */
  var SHARE_SVG = "<svg viewBox='0 0 24 24' width='26' height='26' fill='none' stroke='#9a9a9a' stroke-width='1.6' stroke-linecap='round'><circle cx='18' cy='5' r='2.6'/><circle cx='6' cy='12' r='2.6'/><circle cx='18' cy='19' r='2.6'/><path d='M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4'/></svg>";
  function shCss(){
    if (document.getElementById("dk-sh-css")) return;
    var st = document.createElement("style"); st.id = "dk-sh-css";
    st.textContent = "#dk-dpshare{display:none!important}" +
      ".dk-shrow{display:flex;align-items:center;justify-content:space-between;margin:2px 0 6px;position:relative}.dk-shrow .br{font-size:14px;color:#666;text-decoration:none}.dk-shrow .br:after{content:' ›';color:#aaa}" +
      ".dk-shbtn{position:relative;border:0;background:none;padding:4px;cursor:pointer;line-height:0}" +
      ".dk-shtip{position:absolute;right:-4px;bottom:calc(100% + 10px);background:#6a3fc8;color:#fff;font-size:13.5px;font-weight:500;line-height:1.4;border-radius:10px;padding:9px 13px;white-space:nowrap;text-align:left;box-shadow:0 6px 16px rgba(106,63,200,.28);animation:dkshb 1.8s ease-in-out infinite;pointer-events:none;z-index:5}.dk-shtip:after{content:'';position:absolute;right:14px;top:100%;border:7px solid transparent;border-top-color:#6a3fc8}@keyframes dkshb{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}" +
      "#dk-shs{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}#dk-shs .sh{width:100%;max-width:560px;background:#fff;border-radius:22px 22px 0 0;padding:22px 22px calc(26px + env(safe-area-inset-bottom));animation:dkshup .25s ease-out}@keyframes dkshup{from{transform:translateY(100%)}to{transform:none}}" +
      "#dk-shs .tt{position:relative;text-align:center;font-size:18px;font-weight:700;color:#111;margin-bottom:18px}#dk-shs .tt button{position:absolute;right:-4px;top:-4px;border:0;background:none;font-size:26px;line-height:1;color:#333;cursor:pointer;padding:4px}" +
      "#dk-shs .cd{background:#f4f4f6;border-radius:16px;padding:18px 18px 16px}#dk-shs .cd .hd{display:flex;align-items:center;gap:8px;margin-bottom:12px}#dk-shs .cd .hd i{font-style:normal;background:#6a3fc8;color:#fff;font-size:13px;font-weight:500;border-radius:999px;padding:4px 12px}#dk-shs .cd .hd b{color:#6a3fc8;font-size:16px;font-weight:700}" +
      "#dk-shs .cd .ln{display:flex;gap:8px}#dk-shs .cd .ln input{flex:1;min-width:0;border:1px solid #ddd;border-radius:10px;background:#fff;padding:11px 12px;font-size:14px;color:#888}#dk-shs .cd .ln button{flex:0 0 46px;border:1px solid #ddd;border-radius:10px;background:#fff;cursor:pointer;font-size:18px;color:#333}" +
      "#dk-shs .cd p{margin:10px 0 0;font-size:13px;color:#666}#dk-shs .cd p a{color:#6a3fc8;font-weight:600;text-decoration:underline}" +
      "#dk-shs .rw{display:flex;align-items:center;gap:16px;width:100%;border:0;border-bottom:1px solid #eee;background:none;padding:18px 4px;font-size:16px;font-weight:600;color:#111;cursor:pointer;text-align:left}#dk-shs .rw span{width:26px;text-align:center;font-size:20px}" +
      "#dk-shtoast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:100001;background:#222;color:#fff;font-size:14px;border-radius:999px;padding:10px 18px}";
    document.head.appendChild(st);
  }
  function shToast(t){ var o = document.getElementById("dk-shtoast"); if (o) o.remove(); o = document.createElement("div"); o.id = "dk-shtoast"; o.textContent = t; document.body.appendChild(o); setTimeout(function(){ o.remove(); }, 1800); }
  function shInfo(){
    var n = (location.search.match(/product_no=([0-9]+)/) || [])[1] || (location.pathname.match(/[/]([0-9]+)[/]category[/]/) || [])[1] || "";
    var me = ""; try { me = localStorage.getItem("dk_dpme") || ""; } catch(e){}
    if (!/^[a-z0-9_]{3,20}$/.test(me)) me = "";
    var plain = location.origin + "/product/detail.html?product_no=" + n, gg = isGG(n);
    return { n: n, me: me, gg: gg, link: me && !gg ? plain + "&pt=" + me : plain, title: (document.querySelector("meta[property='og:title']") || {}).content || document.title };
  }
  function shCopy(u){ var ok = function(){ shToast("링크를 복사했어요"); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, function(){ prompt("아래 링크를 복사해 주세요", u); }); else prompt("아래 링크를 복사해 주세요", u); }
  function shOpen(){
    shCss(); var f = shInfo(); if (!f.n) return;
    var o = document.createElement("div"); o.id = "dk-shs";
    o.innerHTML = "<div class='sh'><div class='tt'>제품 공유하기<button type='button' aria-label='닫기'>×</button></div>" +
      "<div class='cd'><div class='hd'><i>" + (f.gg ? "공구 상품" : "포인트") + "</i><b>" + (f.gg ? "링크 공유" : f.me ? "등급별 3~10% 적립" : "최대 10% 적립") + "</b></div>" +
      "<div class='ln'><input readonly value='" + f.link + "'><button type='button' class='cp' aria-label='링크 복사'>⧉</button></div>" +
      (f.gg ? "<p>공구 상품은 수익 링크 적립·쿠폰·적립금 대상이 아니에요.</p>" : f.me ? "<p>이 링크로 친구가 구매하면 포인트를 받을 수 있어요!</p>" : "<p>다꾸파트너스에 1분 가입하면 내 링크로 공유하고 최대 10% 포인트를 받아요. <a href='https://partners.dagguu.com/#/dp' target='_blank' rel='noopener'>가입하기 ›</a></p>") +
      "</div><button type='button' class='rw cp'><span>🔗</span>링크 복사하기</button><button type='button' class='rw ka'><span>💬</span>카카오톡 공유하기</button></div>";
    document.body.appendChild(o);
    var close = function(){ o.remove(); };
    o.addEventListener("click", function(e){ if (e.target === o) close(); });
    o.querySelector(".tt button").onclick = close;
    [].forEach.call(o.querySelectorAll(".cp"), function(b){ b.onclick = function(){ shCopy(f.link); }; });
    o.querySelector(".ka").onclick = function(){ if (navigator.share) navigator.share({ title: f.title, text: f.title, url: f.link }).catch(function(){}); else { shCopy(f.link); shToast("링크를 복사했어요. 카카오톡에 붙여넣어 주세요"); } };
    try { if (window.gtag) gtag("event", "share_open", { partner: f.me ? 1 : 0 }); } catch(e){}
  }
  function shareRow(){
    var h = document.querySelector(".infoArea .headingArea"); if (!h || h.querySelector(".dk-shrow")) return;
    shCss();
    var nm = ((h.querySelector("h1,h2") || {}).textContent || "").trim().replace(SALE_RE, ""); var br = nm.split(/\s+/)[0] || "";
    var r = document.createElement("div"); r.className = "dk-shrow";
    r.innerHTML = (br ? "<a class='br' href='/product/search.html?keyword=" + encodeURIComponent(br) + "'>" + br + "</a>" : "<span></span>") +
      "<button type='button' class='dk-shbtn' aria-label='공유하기'>" + SHARE_SVG + "<span class='dk-shtip'>상품 링크 공유하고<br>최대 10% 포인트 받기</span></button>";
    h.insertBefore(r, h.firstChild);
    r.querySelector(".dk-shbtn").onclick = function(e){ e.preventDefault(); shOpen(); };
    ggLoad(function(){ if (isGG(curNo())) { var tp = r.querySelector(".dk-shtip"); if (tp) tp.innerHTML = "상품 링크<br>공유하기"; } });
  }
  (function(){ var tm2; try { new MutationObserver(function(){ clearTimeout(tm2); tm2 = setTimeout(function(){ try { shareRow(); } catch(e){} }, 80); }).observe(document.documentElement, { childList: true, subtree: true }); } catch(e){} })();

  /* ---------- ⑯ 상품 상세 혜택 띠 배너 (2026-11-13 시온님이 바잇미 상품 화면 아래 배너 5줄 보여주며 "이런 느낌으로 배너 더") ----------
     그림 대신 글씨·도형으로 직접 그림(바잇미 그림·문구 안 씀). 사실만: 수신 동의 적립금 1,000원·5% 쿠폰, 5만원 이상 무료배송, 수익 링크 3%, 카톡 채널, 커피 이벤트.
     위치 = 상세 탭(상세정보·구매안내…) 바로 위, 위에 브랜드 줄(브랜드 이름 · 브랜드 상품보기 ›). */
  function promoStack(){
    if (!document.querySelector(".xans-product-detail") || document.getElementById("dk-promo")) return;
    var at = document.querySelector("#tabProduct, .xans-product-additional, #prdDetail"); if (!at) return;
    if (!document.getElementById("dk-promo-css")) { var st = document.createElement("style"); st.id = "dk-promo-css";
      st.textContent = "#dk-promo{margin:18px 0 26px}#dk-promo .pbr{display:flex;align-items:center;gap:12px;padding:14px 2px 16px;border-bottom:1px solid #eee;margin-bottom:14px}#dk-promo .pbr i{flex:0 0 46px;height:46px;border-radius:50%;background:#6a3fc8;color:#fff;font-style:normal;font-weight:800;font-size:19px;display:flex;align-items:center;justify-content:center}#dk-promo .pbr b{font-size:16px;font-weight:600;color:#222}#dk-promo .pbr small{display:block;font-size:12.5px;color:#888;margin-top:2px}#dk-promo .pbr a{margin-left:auto;font-size:14px;color:#6a3fc8;text-decoration:none;white-space:nowrap}" +
        "#dk-promo .pb{position:relative;display:flex;align-items:center;height:96px;border-radius:12px;overflow:hidden;margin-bottom:10px;padding:0 0 0 22px;text-decoration:none;box-sizing:border-box}#dk-promo .pb .t{position:relative;z-index:2;font-size:16.5px;line-height:1.4;letter-spacing:-.4px;font-weight:500}#dk-promo .pb .t b{font-weight:800}#dk-promo .pb .t small{display:block;font-size:12.5px;font-weight:500;opacity:.85;margin-bottom:2px}#dk-promo .pb .r{position:absolute;right:0;top:0;bottom:0;width:38%;z-index:1}" +
        "#dk-promo .p1{background:#111;color:#fff}#dk-promo .p1 .t b{color:#ffe94d}#dk-promo .p1 .r:before{content:'';position:absolute;right:-30px;top:-20px;width:170px;height:170px;border-radius:50%;background:#2b2b2b}#dk-promo .p1 .c1{position:absolute;right:46px;top:8px;transform:rotate(-14deg);background:#fff;color:#111;border-radius:10px;padding:7px 10px;font-size:11px;font-weight:700;line-height:1.1;text-align:center}#dk-promo .p1 .c1 em{display:block;font-style:normal;font-size:19px;font-weight:900}#dk-promo .p1 .c2{position:absolute;right:8px;bottom:-4px;transform:rotate(12deg);background:#ffe94d;color:#111;border-radius:10px;padding:6px 10px;font-size:11px;font-weight:700;line-height:1.1;text-align:center}#dk-promo .p1 .c2 em{display:block;font-style:normal;font-size:20px;font-weight:900}" +
        "#dk-promo .p2{background:#7b4fd6;color:#fff}#dk-promo .p2 .t b{color:#fff}#dk-promo .p2 .r{background:#fff;width:30%;right:18px;top:12px;bottom:0;border-radius:8px 8px 0 0;color:#3b1f86;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11.5px;font-weight:600}#dk-promo .p2 .r em{font-style:normal;font-size:22px;font-weight:900;letter-spacing:-1px}" +
        "#dk-promo .p3{background:#f7ddcf;color:#c2410c}#dk-promo .p3 .t{font-size:20px;font-weight:800}#dk-promo .p3 .t small{color:#d9541a}#dk-promo .p3 .r{display:flex;align-items:center;justify-content:center;gap:0}#dk-promo .p3 .r i{width:38px;height:38px;border-radius:50%;background:#f5b91e;border:3px solid #e89a00;margin-left:-12px;font-style:normal;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:15px;box-shadow:0 3px 6px rgba(0,0,0,.12)}" +
        "#dk-promo .p4{background:#fee500;color:#191919}#dk-promo .p4 .r{display:flex;align-items:center;justify-content:center}#dk-promo .p4 .r i{width:60px;height:60px;border-radius:50%;background:#3c1e1e;color:#fee500;font-style:normal;display:flex;align-items:center;justify-content:center;font-size:30px}" +
        "#dk-promo .p5{background:#efe4d6;color:#4a2f1b}#dk-promo .p5 .t b{color:#8a4b1f}#dk-promo .p5 .r{display:flex;align-items:center;justify-content:center;font-size:52px}";
      document.head.appendChild(st); }
    var nm = ((document.querySelector(".infoArea .headingArea h1, .infoArea .headingArea h2") || {}).textContent || "").trim().replace(SALE_RE, ""), br = nm.split(/\s+/)[0] || "";
    var logged = isLogged();
    /* 2026-12-22 시온님 "보라 원형에 [ 말고 꼬 라고, 다른 공구들도": 이름이 [공구/꼬]·[바배/공구/뽀] 처럼 시작하면 원 안 글자 = 업체 글자, 링크 = 공구 화면 그 업체 */
    var ggm = /^\[([^\]]*)\]$/.exec(br), ggc = ggm ? ggm[1].split("/").pop().trim() : "";
    var pbr = !br ? "" : ggc
      ? "<div class='pbr'><i>" + ggc + "</i><div><b>[공구/" + ggc + "]</b><small>다꾸키즈 [공구/" + ggc + "] 공동구매 상품 · 같은 업체끼리 합배송</small></div><a href='/product/list.html?cate_no=75&g=" + encodeURIComponent(ggc) + "'>공구상품보기 ›</a></div>"
      : "<div class='pbr'><i>" + br.charAt(0) + "</i><div><b>" + br + "</b><small>다꾸키즈에서 만나는 " + br + " 아이옷</small></div><a href='/product/search.html?keyword=" + encodeURIComponent(br) + "'>브랜드상품보기 ›</a></div>";
    var h = "<div id='dk-promo'>" + pbr +
      (logged
        ? "<a class='pb p1' href='/myshop/index.html#dk-invite'><span class='t'>친구에게 다꾸키즈 알려주고<br><b>친구도 나도 적립금 1,000원</b></span><span class='r'><span class='c1'>친구 초대<em>500원</em></span><span class='c2'>나도<em>500원</em></span></span></a>"
        : "<a class='pb p1' href='/member/agreement.html'><span class='t'>아직 <b>회원가입</b> 안 했다면?<br>수신 동의하면 <b>적립금 1,000원</b> 바로 지급</span><span class='r'><span class='c1'>수신 동의<em>1,000원</em></span><span class='c2'>수신 동의<em>5% 쿠폰</em></span></span></a>") +
      "<a class='pb p2' href='/product/list.html?cate_no=54'><span class='t'>남대문 아동복을 집에서 편하게<br><b>5만원 이상 무료배송</b></span><span class='r'>5만원 이상<em>무료배송</em></span></a>" +
      "<a class='pb p3' href='https://partners.dagguu.com/#/dp' target='_blank' rel='noopener'><span class='t'><small>친구가 내 링크로 사면</small>포인트 최대 10% 쏙쏙 받기 ›</span><span class='r'><i>P</i><i>P</i><i>P</i></span></a>" +
      "<a class='pb p4' href='https://pf.kakao.com/_xhihNX' target='_blank' rel='noopener'><span class='t'>카카오톡 채널 친구 추가하고<br><b>신상·할인 소식 먼저 받기</b></span><span class='r'><i>💬</i></span></a>" +
      "<a class='pb p5' href='/product/coffee.html'><span class='t'><small>상시 모집 · 10명</small><b>@dagguu.kids 태그하고<br>커피 받아가세요 ›</b></span><span class='r'>☕</span></a><a class='pb p5' href='/product/coffee.html?t=buy' style='background:#fff7e6'><span class='t'><small>구매 인증 기자단</small><b>산 옷 입은 사진 올리고<br>적립금 5,000원 받기 ›</b></span><span class='r'>🎁</span></a></div>";
    var w = document.createElement("div"); w.innerHTML = h; at.parentNode.insertBefore(w.firstChild, at);
  }
  (function(){ var tm3; try { new MutationObserver(function(){ clearTimeout(tm3); tm3 = setTimeout(function(){ try { promoStack(); } catch(e){} }, 120); }).observe(document.documentElement, { childList: true, subtree: true }); } catch(e){} })();

  /* ---------- ⑰ 상품 상세 깔끔하게 (2026-11-13 시온님 "바잇미가 더 깔끔, 제목 사이즈 줄이고 정리") ----------
     제목 19px·보통 굵기(이름 뒤 검색어 꼬리 뗌), 정보표에서 상품요약정보·국내·해외배송·최적할인가 줄 숨김, 표 글씨 14px·회색 이름, 말풍선 작게. */
  function detailTidy(){
    if (!document.querySelector(".xans-product-detail")) return;
    if (!document.getElementById("dk-tidy-css")) { var st = document.createElement("style"); st.id = "dk-tidy-css";
      st.textContent = ".infoArea .headingArea h1,.infoArea .headingArea h2{font-size:19px!important;font-weight:500!important;line-height:1.45!important;letter-spacing:-.3px!important;margin:4px 0 10px!important}" +
        ".infoArea .xans-product-detaildesign th,.infoArea .xans-product-detaildesign td{font-size:14px!important;padding-top:5px!important;padding-bottom:5px!important}.infoArea .xans-product-detaildesign th{color:#888!important;font-weight:400!important}" +
        ".infoArea tr.dk-hide{display:none!important}.dk-shtip{font-size:12.5px!important;padding:7px 11px!important;border-radius:9px!important}" +
        /* 2026-11-14 시온님 "하트 찜이 너무 작아": 큰 사진 위 찜 하트를 오른쪽 위 흰 동그라미 44px 로 */
        ".prdImg .thumbnail .wish{position:absolute!important;left:auto!important;right:14px!important;top:14px!important;width:44px!important;height:44px!important;border-radius:50%!important;background:rgba(255,255,255,.92)!important;box-shadow:0 2px 8px rgba(0,0,0,.15);display:flex!important;align-items:center;justify-content:center;z-index:5;cursor:pointer}.prdImg .thumbnail .wish img{width:26px!important;height:26px!important;margin:0!important}";
      document.head.appendChild(st); }
    [].forEach.call(document.querySelectorAll(".infoArea .xans-product-detaildesign tr"), function(tr){
      if (tr.getAttribute("data-dkt")) return; tr.setAttribute("data-dkt", "1");
      var th = ((tr.querySelector("th") || {}).textContent || "").replace(/\s/g, "");
      if (/상품요약정보|국내.?해외배송|최적할인가/.test(th)) tr.classList.add("dk-hide");
    });
  }
  (function(){ var tm4; try { new MutationObserver(function(){ clearTimeout(tm4); tm4 = setTimeout(function(){ try { detailTidy(); } catch(e){} }, 120); }).observe(document.documentElement, { childList: true, subtree: true }); } catch(e){} })();

  /* ---------- ⑭ 베베·키즈 고르기 (2026-11-13 시온님이 바잇미 로고 옆 "강아지 ⌄ / 고양이" 보여주며 "베베, 키즈 따로") ----------
     로고 오른쪽 "전체 ⌄" → 베베(0~2세)·키즈(3세~)·전체. 이 기기 localStorage dk_age. 고르면 홈의 상품 목록이 그 분류(52 BABY / 53 KIDS) 상품으로
     바뀌고(위 신상·아우터 등 전체 상품 칸은 숨김), 모바일 글자 메뉴 첫 칸 "신상품"도 그 분류로 간다. */
  var AGE = { baby: ["베이비", 52, "👶", "0~2세"], kids: ["키즈", 53, "🧒", "3세~"] };
  function ageGet(){ try { var v = localStorage.getItem("dk_age") || ""; return AGE[v] ? v : ""; } catch(e){ return ""; } }
  function ageSel(){
    var lg = document.querySelector(".top_logo"); if (!lg || document.getElementById("dk-age")) return;
    if (!document.getElementById("dk-age-css")) { var st = document.createElement("style"); st.id = "dk-age-css";
      st.textContent = "#dk-age{position:relative;display:inline-flex;align-items:center;vertical-align:middle;margin-left:8px;z-index:1200}#dk-age>button{border:0;background:none;padding:4px 2px;color:#6a3fc8;font-size:15px!important;font-weight:500!important;letter-spacing:-.2px;cursor:pointer;display:flex;align-items:center;gap:4px;font-family:inherit}#dk-age>button i{display:inline-flex;width:15px;height:15px;border:1.2px solid #6a3fc8;border-radius:50%;align-items:center;justify-content:center;font-style:normal;font-size:10px;line-height:1;transition:transform .2s}#dk-age.on>button i{transform:rotate(180deg)}#dk-age ul{display:none;position:absolute;left:50%;top:100%;transform:translateX(-50%);margin:6px 0 0;padding:0;list-style:none;background:#fff;border:1px solid #e6e1f3;border-radius:14px;box-shadow:0 10px 24px rgba(0,0,0,.12);min-width:118px;overflow:hidden}#dk-age.on ul{display:block}#dk-age li a{display:block!important;padding:11px 16px;font-size:15px!important;font-weight:400!important;line-height:1.3!important;letter-spacing:0!important;color:#999!important;text-decoration:none;text-align:center;white-space:nowrap;border-top:1px solid #f1f1f1}#dk-age li:first-child a{border-top:0}#dk-age li a.cur{color:#6a3fc8!important;font-weight:600!important}#dk-age li a small{display:block!important;font-size:11px!important;font-weight:400!important;color:#aaa!important;margin-top:1px}" +
        ".top_nav_box .top_logo{display:inline-flex!important;align-items:center;overflow:visible!important}@media(max-width:1024px){.top_nav_box .top_nav{flex:0 0 40px!important;width:40px!important}.top_nav_box .top_logo{justify-content:flex-start!important;text-align:left!important;padding-left:0!important;margin-left:-4px!important}.top_nav_box .top_logo>a{margin:0!important}html body #header .top_nav_box .top_nav,html body .top_nav_box>.top_nav{flex:0 0 36px!important;width:36px!important;min-width:36px!important;max-width:36px!important}html body .top_nav_box .top_logo{margin-left:0!important}}";
      document.head.appendChild(st); }
    var cur = ageGet();
    var w = document.createElement("span"); w.id = "dk-age";
    var li = function(k, t, sub){ return "<li><a href='#' data-age='" + k + "' class='" + (cur === k ? "cur" : "") + "'>" + t + (sub ? "<small>" + sub + "</small>" : "") + "</a></li>"; };
    w.innerHTML = "<button type='button'>" + (cur ? AGE[cur][0] : "전체") + " <i>⌄</i></button><ul>" + li("baby", "베이비", "0~2세") + li("kids", "키즈", "3세~") + li("", "전체", "") + "</ul>";
    lg.appendChild(w);
    w.querySelector("button").addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); w.classList.toggle("on"); });
    [].forEach.call(w.querySelectorAll("a[data-age]"), function(a){ a.addEventListener("click", function(e){
      e.preventDefault(); e.stopPropagation();
      try { localStorage.setItem("dk_age", a.getAttribute("data-age")); } catch(x){}
      var p = location.pathname; location.href = (p === "/" || p === "/index.html") ? "/?age=" + (a.getAttribute("data-age") || "all") : "/";
    }); });
    document.addEventListener("click", function(){ w.classList.remove("on"); });
    if (cur) { var mn = document.querySelector(".dk-mnav a"); if (mn) { mn.setAttribute("href", "/product/list.html?cate_no=" + AGE[cur][1]); mn.textContent = AGE[cur][2] + AGE[cur][0] + " 신상"; } }
  }

  /* ⑱ 크리스마스 상품 배송 안내(2026-11-14 시온님 "리오더 걸려서 파티에 지장 있으면 안 돼"): 상품 이름에 크리스마스·산타·루돌프 등이 있으면
     구매 버튼 위에 안내 상자. 주문 들어오면 시온님이 모아픽·기린 재고를 바로 확인 → 크리스마스 전 도착이 어려우면 연락·취소. 12/26 부터 안 보임. */
  var XMAS_RE = /크리스마스|산타|루돌프|트리|캐롤|눈사람/;
  var XMAS_END = "2026-11-27";  // 크리스마스 상품 주문 마감(시온님 2026-11-14). 다음 날 00:05 쇼핑몰에서 자동으로 판매안함(sync.py seasonoff)
  function xmasNote(){
    if (document.getElementById("dk-xmas")) return;
    var k = new Date(Date.now() + 9 * 3600000), today = k.toISOString().slice(0, 10); if (today > XMAS_END) return;
    var h = document.querySelector(".infoArea .headingArea h1, .infoArea .headingArea h2"); if (!h || !/크리스마스|산타|루돌프/.test(h.textContent)) return;
    var at = document.querySelector(".infoArea .productAction") || document.getElementById("totalProducts"); if (!at) return;
    var left = Math.round((Date.parse(XMAS_END + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
    var d = document.createElement("div"); d.id = "dk-xmas";
    d.style.cssText = "margin:10px 0;padding:12px 14px;border-radius:12px;background:#eef7ef;border:1px solid #cfe7d2;color:#1f4d2a;font-size:13px;line-height:1.6";
    d.innerHTML = "<b style='font-size:14px'>🎄 크리스마스 상품 주문 마감 안내 " + (left ? "· D-" + left : "· 오늘 마감") + "</b><br>크리스마스 관련 상품(의류·액세서리·신발 등)은 <b>11월 27일(금)까지만</b> 주문받아요. 크리스마스 전에 배송이 늦어지지 않도록 주문 기간을 정해 두었어요.<br><span style='color:#4b6b52'>남대문 상품이라 재고가 없으면 리오더로 시간이 걸릴 수 있어요. 크리스마스 전 도착이 어려우면 먼저 연락드리고, 원하시면 주문을 취소(전액 환불)해 드려요 · 재고 문의는 <a href='https://pf.kakao.com/_xhihNX/chat' target='_blank' style='color:#1f4d2a;text-decoration:underline'>카톡 채널</a></span>";
    at.parentNode.insertBefore(d, at);
  }

  /* 콘·미니멀 공식몰 입고 안내(2026-11-16 시온님 "콘 홈페이지 리오더·품절·재고 참고"): kids/con_status.json(공식몰 목록의 입고 예정·지연·품절 글)을
     상품 이름(띄어쓰기·앞 콘con/콘/미니멀 무시)으로 맞춰 구매 버튼 위에 안내. 우리 재고와 다를 수 있어 "공식몰 기준"이라고 밝힘. */
  function cnNorm(t){ t = (t || "").replace(/\[[^\]]*\]|[^가-힣a-zA-Z0-9]/g, "").toLowerCase(); var o; do { o = t; t = t.replace(/^(콘con|con|콘|미니멀|minimal)/, ""); } while (t !== o && t.length > 3); return t; }
  function conNote(){
    if (document.getElementById("dk-con")) return;
    var h = document.querySelector(".infoArea .headingArea h1, .infoArea .headingArea h2"); if (!h) return;
    var title = h.textContent.trim(); if (!/^(콘|미니멀)/.test(title)) return;
    var at = document.querySelector(".infoArea .productAction") || document.getElementById("totalProducts"); if (!at) return;
    fetch("https://www.dagguu.com/kids/con_status.json?v=" + Math.floor(Date.now() / 600000)).then(function(r){ return r.json(); }).then(function(j){
      if (document.getElementById("dk-con")) return;
      var me = cnNorm(title.split(/\s+\d{2}(봄|여름|가을|겨울)/)[0]); if (me.length < 3) return;
      function hit(n){ var x = cnNorm(n); return x.length >= 3 && (x === me || (x.length >= 4 && (me.indexOf(x) === 0 || x.indexOf(me) === 0))); }
      var msg = "", k;
      for (k in j.notes) if (hit(k)) { msg = j.notes[k]; break; }
      var sold = (j.sold || []).some(hit);
      if (!msg && !sold) return;
      var d = document.createElement("div"); d.id = "dk-con";
      d.style.cssText = "margin:10px 0;padding:11px 14px;border-radius:12px;background:#f6f3ff;border:1px solid #e2dafa;color:#3d2a7a;font-size:13px;line-height:1.6";
      var md = (j.at || "").slice(5).replace("-", "/");
      d.innerHTML = "<b style='font-size:14px'>📦 브랜드 입고 안내</b><br>" + (sold ? "브랜드 공식몰에서 <b>품절</b>로 표시된 상품이에요." : "브랜드 공식몰 안내: <b>" + msg + "</b>") + "<br><span style='color:#6b5ca5'>남대문 리오더 상품이라 배송이 늦어질 수 있어요(" + md + " 공식몰 기준, 실제 재고와 다를 수 있어요) · 재고 문의는 <a href='https://pf.kakao.com/_xhihNX/chat' target='_blank' style='color:#3d2a7a;text-decoration:underline'>카톡 채널</a></span>";
      at.parentNode.insertBefore(d, at);
    }).catch(function(){});
  }
  function xmasMenuOff(){ var k = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); if (k <= XMAS_END) return; var a = document.querySelectorAll("a[href*='keyword=%ED%81%AC%EB%A6%AC%EC%8A%A4%EB%A7%88%EC%8A%A4'], a[href*='keyword=크리스마스']"); for (var i = 0; i < a.length; i++) { var li = a[i].closest("li"); (li || a[i]).style.display = "none"; } }

  /* 2026-11-15 시온님 "커피 주는 기자단도 상시로, 10명": 스킨 coffee.html 글자를 화면에서 바꿈 */
  var CF_P = [["매달 선착순 30명이에요. 마감되면 다음 달 1일에 다시 열려요.", "10명 모집이에요. 인원이 차면 마감돼요."], ["한 달에 한 번씩 참여할 수 있어요.", "한 분당 한 번 참여할 수 있어요."], ["매달 선착순 30명", "10명"], ["링크까지 넣으면 3% 적립도 받아요", "링크까지 넣으면 최대 10% 적립도 받아요"], ["상품 금액의 3%", "상품 금액의 3~10%(등급별)"], ["한 분당 한 번만 참여할 수 있어요.", "한 달에 한 번씩 참여할 수 있어요."], ["가입하지 않은 친구는 링크를 누른 뒤 7일 안의 구매만, 가입한 친구는 마지막 구매 후 1년 동안 사지 않으면 연결이 끝나요.", "가입하지 않은 친구는 링크를 누른 뒤 7일 안의 구매만, 가입한 친구는 링크를 누른 날부터 30일 동안의 구매가 적립돼요(링크를 다시 보내면 30일이 다시 시작돼요)."]];
  var RV_DONE = 0;
  function reviewPage(){ if (RV_DONE || location.search.indexOf("t=buy") < 0) return; var cf = document.querySelector(".cf"); if (!cf) return; RV_DONE = 1; cf.style.visibility = "hidden"; fetch("https://www.dagguu.com/kids/skin/review.txt?v=" + Math.floor(Date.now() / 600000)).then(function (r) { return r.text(); }).then(function (t) { var d = document.createElement("div"); d.innerHTML = t; var st = d.querySelector("style"), nb = d.querySelector(".cf"), sc = d.querySelector("script"); if (!nb) { cf.style.visibility = ""; return; } if (st) document.head.appendChild(st); cf.parentNode.replaceChild(nb, cf); document.title = "다꾸키즈 구매 인증 기자단"; if (sc) { try { (new Function(sc.textContent))(); } catch (e) {} } window.scrollTo(0, 0); }).catch(function () { cf.style.visibility = ""; }); }
  function recoFix(){ var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n; while ((n = w.nextNode())) { if (n.nodeValue && n.nodeValue.indexOf("3%") >= 0) n.nodeValue = n.nodeValue.replace(/상품 금액의 3% 적립/g, "상품 금액의 3~10% 적립(등급별)").replace(/3% 적립까지/g, "최대 10% 적립까지").replace(/구매하면 3% 적립/g, "구매하면 최대 10% 적립"); if (n.nodeValue && n.nodeValue.indexOf("12개월") >= 0 && n.nodeValue.indexOf("구매") >= 0) n.nodeValue = n.nodeValue.replace(/친구가 마지막으로 구매한 날부터 12개월 동안/g, "친구가 링크를 누른 날부터 30일 동안").replace(/12개월 동안 구매가 없으면 연결이 끝나요/g, "링크를 다시 보내면 30일이 다시 시작돼요"); } }
  function cfAgree(ok){
    var lb = ok.parentNode; lb.style.display = "none";
    var CK = [
      ["p", "유의사항 및 참여 제한 정책 동의 (필수)", "위 '꼭 확인해 주세요'의 내용을 모두 확인했어요.<br>· 게시물 맨 앞에 <b>#광고</b> 를 넣었어요.<br>· 다른 사람의 사진·글 사용, 여러 계정·다른 사람 정보로 참여, 받은 기프티콘 판매가 확인되면 이후 이벤트 참여가 일시 또는 영구 제한될 수 있어요.<br>· 올린 피드를 지우면 다음 이벤트·다꾸파트너스 적립에서 제외될 수 있어요.<br>· 참여 제한이 생기면 회원정보의 연락처(문자·카카오톡)로 알려 드려요."],
      ["i", "개인정보 수집·이용 동의 (필수)", "<b>수집하는 곳</b> : 다꾸키즈(플랜비)<br><b>항목</b> : 인스타그램 아이디, 휴대폰 번호, 다꾸키즈 회원 아이디<br><b>목적</b> : 참여 확인, 기프티콘 발송, 한 달 한 번 참여 여부 확인<br><b>보유 기간</b> : 참여일로부터 1년 뒤 파기<br><b>거부할 권리</b> : 동의하지 않을 수 있지만, 그 경우 이벤트에 참여할 수 없어요."],
      ["m", "쇼핑정보(문자·이메일) 수신 동의 회원 확인 (필수)", "이 이벤트는 다꾸키즈 회원 중 쇼핑정보(문자·이메일) 수신에 동의한 분만 참여할 수 있어요. 동의 여부는 <a href='/member/modify.html' style='color:#6a3fc8;font-weight:700'>회원정보 수정</a>에서 확인·변경할 수 있고, 기프티콘을 보내기 전에 확인해요. 동의를 철회하면 다음 참여부터 제외돼요."],
      ["r", "게시물 소개(리그램) 동의 (선택)", "올려 주신 게시물을 다꾸키즈 인스타그램(@dagguu.kids)과 쇼핑몰에서 <b>출처(인스타 아이디)를 밝히고</b> 소개할 수 있어요. 아이 얼굴이 보이는 사진은 쓰지 않거나 가려서 써요. 동의하지 않아도 참여할 수 있고, 언제든 카카오톡 채널로 철회할 수 있어요."]
    ];
    var w = document.createElement("div"); w.id = "dk-cfag";
    w.style.cssText = "margin-top:16px;border-top:1px solid #eee;padding-top:14px;font-size:13.5px;color:#333";
    var h = "<label style='display:flex;gap:10px;align-items:center;font-weight:800;font-size:15px;margin:0 0 10px;cursor:pointer'><input type='checkbox' data-ag='all' style='width:22px;height:22px;accent-color:#6a3fc8;margin:0'> 유의사항을 확인했으며, 아래 내용에 모두 동의해요.</label>";
    for (var i = 0; i < CK.length; i++) {
      h += "<div style='margin:0 0 8px 12px'><div style='display:flex;align-items:center;gap:8px'><label style='display:flex;gap:8px;align-items:center;flex:1;color:#666;font-size:13px;cursor:pointer;margin:0'><input type='checkbox' data-ag='" + CK[i][0] + "' style='width:18px;height:18px;accent-color:#6a3fc8;margin:0'> " + CK[i][1] + "</label><a href='#none' data-agd='" + i + "' style='color:#999;font-size:12px;text-decoration:underline;white-space:nowrap'>자세히</a></div><div data-agb='" + i + "' style='display:none;margin:8px 0 4px 26px;background:#f8f8fa;border-radius:10px;padding:10px 12px;line-height:1.65;color:#555;font-size:12.5px'>" + CK[i][2] + "</div></div>";
    }
    w.innerHTML = h; lb.parentNode.insertBefore(w, lb.nextSibling);
    var boxes = w.querySelectorAll("input[data-ag]"), all = w.querySelector("input[data-ag='all']");
    function req(){ var r = true; for (var j = 0; j < boxes.length; j++) { var k = boxes[j].getAttribute("data-ag"); if (k !== "all" && k !== "r" && !boxes[j].checked) r = false; } return r; }
    function sync(){ var every = true; for (var j = 0; j < boxes.length; j++) if (boxes[j] !== all && !boxes[j].checked) every = false; all.checked = every; ok.checked = req(); }
    w.addEventListener("change", function(e){ var t = e.target; if (!t.getAttribute) return; if (t.getAttribute("data-ag") === "all") { for (var j = 0; j < boxes.length; j++) boxes[j].checked = t.checked; ok.checked = req(); } else sync(); });
    w.addEventListener("click", function(e){ var a = e.target.closest ? e.target.closest("[data-agd]") : null; if (!a) return; e.preventDefault(); var b = w.querySelector("[data-agb='" + a.getAttribute("data-agd") + "']"); b.style.display = b.style.display === "none" ? "block" : "none"; a.textContent = b.style.display === "none" ? "자세히" : "접기"; });
    var go = document.getElementById("cfGo");
    if (go) go.onclick = function(){
      function v(id){ var x = document.getElementById(id); return x ? (x.value || "").trim() : ""; }
      if (!v("cfIg") || !v("cfPh")) { alert("인스타그램 아이디와 휴대폰 번호를 적어 주세요."); return; }
      if (!req()) { alert("필수 동의 항목에 모두 체크해 주세요."); return; }
      var NL = String.fromCharCode(10), m = new Date(Date.now() + 9 * 3600000).getUTCMonth() + 1;
      var rg = w.querySelector("input[data-ag='r']").checked;
      var txt = "[다꾸키즈 0원체험단 " + m + "월]" + NL + "인스타: " + v("cfIg") + NL + "휴대폰: " + v("cfPh") + NL + "필수 동의: 유의사항·개인정보·수신동의 회원 확인" + NL + "게시물 소개(리그램): " + (rg ? "동의" : "동의 안 함") + NL + "(게시물 캡처 사진 같이 보내요)";
      var fin = function(){ var d = document.getElementById("cfDone"); if (d) d.style.display = "block"; window.open("https://pf.kakao.com/_xhihNX/chat", "_blank"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(fin, function(){ prompt("아래 내용을 복사해 주세요", txt); fin(); });
      else { prompt("아래 내용을 복사해 주세요", txt); fin(); }
    };
  }
  function cfConsent(){
    if (document.getElementById("dk-cfcs")) return;
    var CS = "다꾸키즈 회원 + 쇼핑정보(문자·이메일) 수신 동의";
    var dts = document.querySelectorAll(".tb dt"), i;
    for (i = 0; i < dts.length; i++) if (dts[i].textContent.indexOf("참여 대상") >= 0) {
      var dd = dts[i].nextElementSibling; if (dd) { var sm = document.createElement("small"); sm.style.color = "#6a3fc8"; sm.style.fontWeight = "700"; sm.textContent = CS + " 필수"; dd.appendChild(sm); }
    }
    for (i = 0; i < dts.length; i++) if (dts[i].textContent.indexOf("혜택") >= 0) {
      var bd = dts[i].nextElementSibling; if (bd && !bd.querySelector(".dk-cfdraw")) { var sb = document.createElement("small"); sb.className = "dk-cfdraw"; sb.style.cssText = "display:block;color:#c2408a;font-weight:700"; sb.textContent = "+ 추첨으로 다꾸키즈 아기옷 선물 🎁"; bd.appendChild(sb); }
    }
    var tb0 = document.querySelector(".tb");
    if (tb0 && !document.getElementById("dk-cfgift")) { var gb = document.createElement("div"); gb.id = "dk-cfgift"; gb.style.cssText = "margin:0 0 16px;background:linear-gradient(90deg,#fff0f7,#f3ecff);border:1px solid #f3c6dd;border-radius:14px;padding:14px 16px;color:#5a2147;font-size:14px;line-height:1.6"; gb.innerHTML = "<b style='font-size:16px;color:#c2408a'>🎁 추첨 선물</b><br>인스타 코디 체험단에 참여하신 분 중 <b>추첨을 통해 다꾸키즈 아기옷</b>을 보내드려요!"; tb0.parentNode.insertBefore(gb, tb0); }
    var nt = null, hs = document.querySelectorAll("h2");
    for (i = 0; i < hs.length; i++) if (hs[i].textContent.indexOf("꼭 확인해 주세요") >= 0) nt = hs[i].nextElementSibling;
    if (nt && nt.tagName === "UL" && !document.getElementById("dk-cfdrawli")) { var dl = document.createElement("li"); dl.id = "dk-cfdrawli"; dl.innerHTML = "<b>아기옷 추첨</b>은 그달 참여를 마친 분(커피 받은 분) 중에서 해요. 당첨되신 분께는 카카오톡 채널로 따로 연락드리고, 아이 사이즈를 여쭤본 뒤 다꾸키즈 옷을 보내드려요. 상품은 다꾸키즈가 골라요(고를 수 없어요)."; nt.appendChild(dl); }
    if (nt && nt.tagName === "UL") { var li = document.createElement("li"); li.innerHTML = "<b>" + CS + "</b>가 되어 있어야 참여할 수 있어요. 동의 여부는 <a class='ig' href='/member/modify.html'>회원정보 수정</a>에서 확인·변경할 수 있고, 커피를 보내기 전에 확인해요. 언제든 동의를 철회할 수 있어요(철회하면 다음 참여부터 제외돼요)."; nt.insertBefore(li, nt.firstChild); }
    var ok = document.getElementById("cfOk");
    if (nt && nt.tagName === "UL") {
      var add = ["올린 게시물 캡처와 신청서를 보낸 뒤에는 참여 내용(인스타 아이디·휴대폰 번호) 변경이 어려워요. 바꿔야 하면 카카오톡 채널로 말씀해 주세요.",
        "휴대폰 번호를 잘못 적어 기프티콘을 받지 못한 경우 다시 보내 드리기 어려워요.",
        "진행 일정(확인·발송)은 운영 사정에 따라 바뀔 수 있고, 바뀌면 카카오톡으로 미리 알려 드려요.",
        "받은 기프티콘은 다른 사람에게 팔 수 없어요.",
        "다른 사람의 사진·글을 쓰거나, 여러 계정·다른 사람 정보로 참여한 경우 이후 이벤트 참여가 제한될 수 있어요."];
      for (var a2 = 0; a2 < add.length; a2++) { var l2 = document.createElement("li"); l2.textContent = add[a2]; nt.appendChild(l2); }
    }
    if (ok && ok.parentNode && !document.getElementById("dk-cfag")) cfAgree(ok);
    var f = document.getElementById("cfForm");
    if (f) {
      var bx = document.createElement("div"); bx.id = "dk-cfcs";
      bx.style.cssText = "background:#f5f2fb;border:1px solid #e3d8ff;border-radius:12px;padding:12px 14px;margin:0 0 14px;font-size:13.5px;line-height:1.6;color:#3a2a66";
      var login = !!document.querySelector("a[href*='/exec/front/Member/logout']");
      bx.innerHTML = "<b>📩 참여 조건</b><br>" + CS + "가 필요해요.<br>" + (login ? "<a href='/member/modify.html' style='color:#6a3fc8;font-weight:800'>내 수신 동의 확인하기 ›</a>" : "<a href='/member/agreement.html' style='color:#6a3fc8;font-weight:800'>회원가입하고 수신 동의하기 ›</a>");
      f.insertBefore(bx, f.firstChild);
    }
  }
  /* 2026-11-18 시온님 "인스타그램 커피체험단도 선정 후에 보내는거로": 먼저 올리고 캡처를 카톡으로 보내던 방식 → 신청(체험단 화면 ?t=exp&id=coffee) → 선정 → 올리기 → 게시물 주소 제출 → 커피 */
  function cfSelFirst(){
    if (document.getElementById("dk-cfsel")) return;
    var AP = "/product/coffee.html?t=exp&id=coffee&step=apply", DT = "/product/coffee.html?t=exp&id=coffee";
    var lis = document.querySelectorAll(".cf .nt li"), i;
    for (i = 0; i < lis.length; i++) if (lis[i].textContent.indexOf("캡처") >= 0) lis[i].innerHTML = "먼저 아래 <b>신청하기</b>로 신청해 주세요. <b>선정되신 분께 카카오톡으로 연락</b>드리면, 그때 올리고 게시물 주소를 제출해 주세요.";
    var dds = document.querySelectorAll(".cf .tb dd");
    for (i = 0; i < dds.length; i++) if (dds[i].textContent.indexOf("영업일") >= 0) dds[i].innerHTML = "게시물 주소 제출·확인 후 영업일 3일 이내<small>카카오톡으로 보내 드려요</small>";
    var nl = document.querySelectorAll(".cf .nt li, .cf li");
    for (i = 0; i < nl.length; i++) if (nl[i].textContent.indexOf("게시물 캡처와 신청서를 보낸 뒤") >= 0) nl[i].textContent = "신청한 뒤에는 참여 내용(인스타 아이디·휴대폰 번호) 변경이 어려워요. 바꿔야 하면 카카오톡 채널로 말씀해 주세요.";
    var tb = document.querySelector(".cf .tb");
    if (tb) { var b = document.createElement("div"); b.id = "dk-cfsel"; b.style.cssText = "margin:0 0 16px;background:#f5f2fb;border:1px solid #e3d8ff;border-radius:14px;padding:14px 16px;color:#3a2a66;font-size:14px;line-height:1.7"; b.innerHTML = "<b style='font-size:16px;color:#6a3fc8'>📢 선정된 분만 올려 주세요</b><br>① 신청하기 → ② 선정 연락(카카오톡) → ③ 인스타그램 피드 올리기 → ④ 게시물 주소 제출 → ⑤ 확인 후 커피 기프티콘 발송<br><a href='" + DT + "' style='color:#6a3fc8;font-weight:800'>내 신청·선정 결과 보기 ›</a>"; tb.parentNode.insertBefore(b, tb); }
    var f = document.getElementById("cfForm");
    if (f) { var cs = document.getElementById("dk-cfcs"); f.innerHTML = ""; if (cs) f.appendChild(cs); var a = document.createElement("a"); a.href = AP; a.textContent = "체험단 신청하기 ›"; a.style.cssText = "display:block;height:54px;line-height:54px;border-radius:27px;background:#6a3fc8;color:#fff;text-align:center;font-size:17px;font-weight:700;text-decoration:none"; f.appendChild(a); var sm = document.createElement("p"); sm.style.cssText = "font-size:13px;color:#888;text-align:center;margin:10px 0 0"; sm.textContent = "신청 → 선정 → 올리기 → 게시물 주소 제출 → 커피 발송"; f.appendChild(sm); }
    var fx = document.getElementById("cfFx"); if (fx) { fx.href = AP; fx.textContent = "체험단 신청하기"; fx.onclick = null; }
  }
  /* ⑳ 다꾸키즈 체험단 (2026-11-15 시온님: 바닐라버니 장갑·목도리 등 각 10명, 상시 모집, 인스타 피드, 커피 이벤트와 별개).
     바잇미 체험단처럼: 목록(2열 카드) → 상세(사진·상품 보러가기·브랜드·표·미션) → 체험단 신청하기 → 신청서(배송정보·인스타 주소·동의) → 신청완료.
     /product/coffee.html?t=exp = 목록, &id= 상세, &id=&step=apply 신청서. 내용 = 다꾸 kids/exp.json, 상품 사진·링크 = 카페24 공개 상품 API(q 검색).
     신청은 Supabase exp_apply(supabase/exp_apps.sql) 에 저장 → 다꾸파트너스 #/padmin 에서 확인. 신청자 수는 보여 주지 않는다(부풀리지 않음). */
  var EXP_DONE = 0;
  function expPage(){
    if (location.pathname.indexOf("/product/coffee.html") !== 0 || !/[?&]t=exp/.test(location.search)) return false;
    if (EXP_DONE) return true;
    var cf = document.querySelector(".cf"); if (!cf) return true;
    EXP_DONE = 1; cf.style.visibility = "hidden";
    var Q = location.search, id = (Q.match(/[?&]id=([a-z0-9-]+)/) || [])[1] || "", step = (Q.match(/[?&]step=([a-z]+)/) || [])[1] || "";
    /* 2026-12-02 시온님 "링크 제출하기가 안 보여": 11/18 전 신청·다른 기기 신청은 이 기기에 열쇠가 없어 제출 칸이 안 떴음 → 다꾸파트너스에서 복사한 개인 제출 링크(&k=열쇠)로 들어오면 열쇠를 이 기기에 저장 */
    (function(){ var kk = (Q.match(/[?&]k=([0-9a-f]{32})/) || [])[1]; if (!kk || !id) return; try { var o = JSON.parse(localStorage.getItem("dk_exp_tok") || "{}") || {}; o[id] = kk; localStorage.setItem("dk_exp_tok", JSON.stringify(o)); var a = JSON.parse(localStorage.getItem("dk_exp_applied") || "{}") || {}; if (!a[id]) a[id] = Date.now(); localStorage.setItem("dk_exp_applied", JSON.stringify(a)); try { sessionStorage.setItem("dk_exp_k", "1"); } catch(e){} history.replaceState(null, "", location.pathname + "?t=exp&id=" + id); } catch(e){} })();
    var P = "#6a3fc8", SBU = "https://nytoxoupvaozgjpnmmdh.supabase.co", SBK = "sb_publishable_i57GJzzp-hE1tNUaLGmMqA_Lw0jSJvD";
    function kd(s){ return new Date(s + "T00:00:00+09:00"); }
    function md(s){ var d = kd(s); return (d.getMonth() + 1) + "." + d.getDate() + "(" + "일월화수목금토".charAt(d.getDay()) + ")"; }
    function dleft(e){ var end = new Date(e + "T23:59:59+09:00").getTime(), now = Date.now(); if (now > end) return -1; return Math.floor((end - now) / 86400000); }
    function state(x){ if (!x.end) return "on"; if (x.start && Date.now() < kd(x.start).getTime()) return "soon"; return dleft(x.end) < 0 ? "end" : "on"; }
    function badge(x){ if (!x.end) return "상시 모집"; var s = state(x), d = dleft(x.end); return s === "end" ? "모집 마감" : s === "soon" ? md(x.start) + " 오픈" : (d === 0 ? "D-DAY" : "D-" + d); }
    function pbrand(p){ return String(p.product_name || "").replace(SALE_RE, "").split(" ")[0].replace(/[(].*$/, "").replace(/con$/i, ""); }
    function api(q, no){ return fetch("https://dagguu.cafe24api.com/api/v2/products?" + (no ? "product_no=" + no : "product_name=" + encodeURIComponent(q) + "&selling=T&display=T") + "&limit=5&fields=product_no,product_name,detail_image,list_image,price", { headers: { "X-Cafe24-Client-Id": "JzTmuiBPItGvZ6KG8g3aPC" } }).then(function(r){ return r.json(); }).then(function(j){ return (j.products || [])[0] || null; }).catch(function(){ return null; }); }
    function title(x, p){ var bn = x.brand || (p ? pbrand(p) : ""); return (bn && x.title.indexOf(bn) < 0 ? bn + " " : "") + x.title; }
    /* 2026-11-18 시온님 "인스타그램 커피체험단도 선정 후에 보내는거로": exp.json kind "coffee" = 커피 기프티콘(배송 없음) — 신청서에 주소 칸 없음, 미션·안내가 다름 */
    function CFX(x){ return x && x.kind === "coffee"; }
    var CFPH = " style='background:linear-gradient(135deg,#f3ecff,#ffe3f1);display:flex;align-items:center;justify-content:center'><span style='font-size:64px'>☕</span";
    /* 2026-11-25 시온님 "다꾸키즈 체험단 각각 공유할 수 있게": 목록 카드 오른쪽 위·상세 제목 옆 공유 버튼 → 휴대폰 공유 창(카톡 등), 안 되면 링크 복사 */
    function exUrl(x){ return "https://dagguukids.com/product/coffee.html?t=exp&id=" + x.id; }
    function exShare(x, ttl){ var u = exUrl(x), t = "[다꾸키즈 체험단] " + (ttl || x.title); try { gtag("event", "share", { place: "kids_exp", exp: x.id }); } catch(e){}
      if (navigator.share) navigator.share({ title: t, text: t + " · " + x.n + "명 모집", url: u }).catch(function(){}); else { try { shCss(); shCopy(u); } catch(e){ prompt("아래 링크를 복사해 주세요", u); } } }
    var SHSVG = "<svg width='17' height='17' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><circle cx='18' cy='5' r='3'/><circle cx='6' cy='12' r='3'/><circle cx='18' cy='19' r='3'/><path d='M8.6 13.5l6.8 4M15.4 6.5l-6.8 4'/></svg>";
    var logged = !!document.querySelector("a[href*='logout']");
    var loginUrl = "/member/login.html?returnUrl=" + encodeURIComponent(location.pathname + location.search);
    var css = "<style id='dk-exp-css'>.dkx{max-width:720px;margin:0 auto;padding:0 0 110px;font-family:inherit;color:#222;box-sizing:border-box;background:#fff}.dkx *{box-sizing:border-box}.dkx-l{background:#f2f2f4}" +
      ".dkx-hd{display:flex;justify-content:space-between;align-items:flex-start;padding:26px 18px 6px}.dkx-hd small{display:block;font-size:15px;color:#333}.dkx-hd h1{margin:2px 0 0;font-size:26px;font-weight:800}.dkx-my{border:1px solid #bbb;border-radius:8px;padding:7px 12px;font-size:13px;color:#555;text-decoration:none;background:#fff;white-space:nowrap}" +
      ".dkx-ds{padding:10px 18px 0;font-size:14px;color:#777;line-height:1.6}.dkx-cnt{padding:18px 18px 0;text-align:right;font-size:14px;color:#777}.dkx-cnt b{color:" + P + "}" +
      ".dkx-g{display:grid;grid-template-columns:1fr 1fr;gap:14px 12px;padding:14px 14px 24px}.dkx-c{display:block;color:#222;text-decoration:none;background:#fff;border:1px solid #e6e6e8;border-radius:10px;overflow:hidden}.dkx-ph{position:relative;aspect-ratio:1/1;overflow:hidden;background:#f1eef8}.dkx-ph img{width:100%;height:100%;object-fit:cover;display:block}" +
      ".dkx-d{position:absolute;left:10px;bottom:10px;background:rgba(0,0,0,.75);color:#fff;font-size:12px;font-weight:700;border-radius:4px;padding:4px 8px}.dkx-cb{padding:12px 12px 14px}.dkx-b{font-size:13px;color:#666}.dkx-t{margin-top:6px;font-size:15px;line-height:1.45;min-height:43px}.dkx-n{margin-top:8px;font-size:13px;color:#777}.dkx-n b{color:" + P + ";font-weight:600}" +
      ".dkx-tb{width:100%;border-collapse:collapse;font-size:14.5px}.dkx-tb th{width:92px;text-align:left;color:#888;font-weight:400;padding:9px 0;vertical-align:top}.dkx-tb td{padding:9px 0;line-height:1.5}" +
      ".dkx-s{padding:20px 18px}.dkx-s h2{font-size:18px;margin:0 0 12px;font-weight:700}.dkx-s ul{margin:0;padding-left:18px;font-size:14.5px;line-height:1.8;color:#333}.dkx-hr{height:10px;background:#f2f2f4}" +
      ".dkx-row{display:flex;gap:10px;align-items:flex-start;margin:0 0 12px}.dkx-row>span{flex:0 0 82px;font-size:14.5px;font-weight:700;padding-top:13px}.dkx-row>span i{color:" + P + ";font-style:normal}.dkx-row>div{flex:1;min-width:0}" +
      ".dkx-in{display:block;width:100%;height:46px;border:1px solid #ddd;border-radius:0;padding:0 12px;font-size:16px;margin:0 0 8px;background:#fff}textarea.dkx-in{height:70px;padding:10px 12px}" +
      ".dkx-btn{display:block;width:100%;height:54px;border:0;border-radius:27px;background:" + P + ";color:#fff;font-size:17px;font-weight:700;cursor:pointer;text-align:center;line-height:54px;text-decoration:none}.dkx-zip{flex:0 0 auto;height:46px;border:1px solid " + P + ";color:" + P + ";background:#fff;border-radius:23px;padding:0 16px;font-size:15px;cursor:pointer}" +
      ".dkx-fix{position:fixed;left:0;right:0;bottom:0;z-index:900;background:#fff;border-top:1px solid #eee;padding:10px 14px calc(10px + env(safe-area-inset-bottom))}.dkx-fix .dkx-btn{max-width:692px;margin:0 auto}.dkx-off{background:#bbb!important}" +
      ".dkx-sh{position:absolute!important;top:8px;right:8px;left:auto!important;width:34px!important;height:34px!important;border:0;border-radius:50%;background:rgba(255,255,255,.92);color:#333;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.18);z-index:2;padding:0}.dkx-shb{flex:0 0 auto;display:flex;align-items:center;gap:5px;border:1px solid #ddd;background:#fff;color:#444;border-radius:18px;padding:7px 12px;font-size:13.5px;cursor:pointer;white-space:nowrap}.dkx-ck{display:flex;gap:10px;align-items:center;margin:0 0 12px;font-size:14.5px;cursor:pointer}.dkx-ck input{width:22px;height:22px;flex:0 0 22px;accent-color:" + P + "}" +
      "@media(max-width:1024px){body:has(.dkx-fix) #dk-tab{display:none!important}body:has(.dkx-fix) #dk-kfab{bottom:96px!important}}@media(min-width:1025px){.dkx.dkx-l{max-width:1100px}.dkx-l .dkx-g{grid-template-columns:repeat(4,1fr);gap:22px 16px}}</style>";
    function done(html){ var w = document.createElement("div"); w.className = "cf dkx-wrap"; w.innerHTML = css + html; cf.parentNode.replaceChild(w, cf); cf = w; window.scrollTo(0, 0); return w; }
    /* 2026-11-18 시온님: 내가 신청한 체험단 표시 — 이 기기에 신청한 체험단 id 를 기억(서버 저장 아님) */
    var APK = "dk_exp_applied"; function apGet(){ if (!logged && !(function(){ try { return sessionStorage.getItem("dk_exp_k"); } catch(e){ return 0; } })()) return {}; try { return JSON.parse(localStorage.getItem(APK) || "{}") || {}; } catch(e){ return {}; } } function apSet(eid){ try { var o = apGet(); o[eid] = Date.now(); localStorage.setItem(APK, JSON.stringify(o)); } catch(e){} } var APL = apGet(); var TKK = "dk_exp_tok"; function tkGet(){ if (!logged && !(function(){ try { return sessionStorage.getItem("dk_exp_k"); } catch(e){ return 0; } })()) return {}; try { return JSON.parse(localStorage.getItem(TKK) || "{}") || {}; } catch(e){ return {}; } } function tkSet(eid, t){ try { var o = tkGet(); o[eid] = t; localStorage.setItem(TKK, JSON.stringify(o)); } catch(e){} } var TOK = tkGet();
    /* 2026-11-18 시온님: 선정 결과 보기 — 신청할 때 받은 열쇠로 내 상태만 읽음(supabase/exp_status.sql exp_mine) */
    function mine(cb){ var ts = Object.keys(TOK).map(function(k){ return TOK[k]; }).filter(function(t){ return /^[0-9a-f]{32}$/.test(t); }); if (!ts.length) return; fetch(SBU + "/rest/v1/rpc/exp_mine", { method: "POST", headers: { apikey: SBK, Authorization: "Bearer " + SBK, "Content-Type": "application/json" }, body: JSON.stringify({ p_toks: ts }) }).then(function(r){ return r.ok ? r.json() : []; }).then(function(L){ var m = {}; (L || []).forEach(function(z){ m[z.exp_id] = z; }); cb(m); }).catch(function(){}); }  /* 2026-11-18: 두 번째 화면 바꿈(신청완료)에서 예전 cf 가 이미 빠져 있어 오류 → 저장은 됐는데 "저장되지 않았어요"가 뜨던 것 고침 */
    expSync(function(){ APL = apGet(); TOK = tkGet();
    fetch("https://www.dagguu.com/kids/exp.json?v=" + Math.floor(Date.now() / 600000)).then(function(r){ return r.json(); }).then(function(data){
      var items = data.items || [];
      if (!id) {
        document.title = "다꾸키즈 체험단";
        var h = "<div class='dkx dkx-l'><div class='dkx-hd'><div><small>함께해요!</small><h1>다꾸키즈 체험단</h1><p style='margin:6px 0 0;font-size:13.5px;color:#6a3fc8;font-weight:700'>💜 다꾸키즈 구매 고객을 우선 선정해요</p></div><a class='dkx-my' href='https://pf.kakao.com/_xhihNX/chat'>체험단 문의</a></div>" +
          "<div class='dkx-ds'>좋아하는 브랜드의 체험단에 무료로 참여해 보세요!<br>새로운 체험단이 계속 올라와요.</div><div class='dkx-cnt'>상품 <b>" + items.length + "</b>개</div><div class='dkx-g'>";
        items.forEach(function(x, i){ h += "<a class='dkx-c' href='/product/coffee.html?t=exp&id=" + x.id + "'><div class='dkx-ph'" + (CFX(x) ? CFPH : "") + "><img data-i='" + i + "' alt=''" + (x.img ? " src='" + esc(x.img) + "'" : CFX(x) ? " style='display:none'" : "") + "><span role='button' class='dkx-sh' data-sh='" + i + "' aria-label='공유하기'>" + SHSVG + "</span><span class='dkx-d'>" + badge(x) + "</span>" + (APL[x.id] ? "<span class='dkx-d' style='left:auto;right:10px;background:" + P + "'>✓ 신청완료</span>" : "") + "</div><div class='dkx-cb'><div class='dkx-b' data-b='" + i + "'>" + esc(x.brand) + "</div><div class='dkx-t' data-t='" + i + "'>" + esc(x.title) + "</div><div class='dkx-n'><b>" + x.n + "명 모집중</b></div></div></a>"; });
        /* 2026-12-09 시온님 "하단에 더 많은 체험단 보러가기 배너 → 다꾸체험단 사이트" */
        h += "</div><a id='dkx-more' href='https://www.dagguu.com/?utm_source=dagguukids&utm_medium=banner&utm_campaign=exp_list' target='_blank' rel='noopener' style='display:flex;align-items:center;gap:14px;margin:26px 0 8px;padding:18px 18px;border-radius:16px;background:linear-gradient(120deg,#3a1670,#8a3fd0 60%,#b558d6);color:#fff;text-decoration:none'><span style='font-size:34px;line-height:1'>🎁</span><span style='flex:1;min-width:0'><b style='display:block;font-size:17px;letter-spacing:-.3px'>더 많은 체험단 보러가기</b><span id='dkx-morec' style='display:block;font-size:13px;opacity:.9;margin-top:4px'>숙박·육아·뷰티·생활 체험단을 다꾸체험단에서 모아 봐요</span></span><span style='flex:0 0 auto;background:#fff;color:#6a3fc8;font-weight:800;font-size:13px;border-radius:999px;padding:8px 12px'>다꾸체험단 ›</span></a><a id='dkx-ig' href='https://www.instagram.com/dagguu.kids/' target='_blank' rel='noopener' style='display:flex;align-items:center;gap:14px;margin:10px 0 0;padding:16px 18px;border-radius:16px;background:linear-gradient(120deg,#f58529,#dd2a7b 55%,#8134af);color:#fff;text-decoration:none'><span style='font-size:30px;line-height:1'>📸</span><span style='flex:1;min-width:0'><b style='display:block;font-size:16px;letter-spacing:-.3px'>인스타그램 이벤트 확인하기</b><span style='display:block;font-size:12.5px;opacity:.85;margin-top:3px'>@dagguu.kids 에서 진행 중인 이벤트·신상 소식</span></span><span style='flex:0 0 auto;background:#fff;color:#c1306c;font-weight:800;font-size:13px;border-radius:999px;padding:8px 12px'>보러가기 ›</span></a><a id='dkx-kk' href='https://pf.kakao.com/_xhihNX/friend' target='_blank' rel='noopener' style='display:flex;align-items:center;gap:14px;margin:10px 0 0;padding:16px 18px;border-radius:16px;background:#FEE500;color:#3c1e1e;text-decoration:none'><span style='font-size:30px;line-height:1'>💬</span><span style='flex:1;min-width:0'><b style='display:block;font-size:16px;letter-spacing:-.3px'>카카오톡 소식받기</b><span style='display:block;font-size:12.5px;opacity:.85;margin-top:3px'>채널 추가하고 새 체험단·할인 소식 먼저 받아요</span></span><span style='flex:0 0 auto;background:#3c1e1e;color:#FEE500;font-weight:800;font-size:13px;border-radius:999px;padding:8px 12px'>채널 추가 ›</span></a></div>";
        var w = done(h);
        try { [["dkx-ig","insta_go"],["dkx-kk","kakao_add"]].forEach(function(a){ var el = w.querySelector("#" + a[0]); if (el) el.addEventListener("click", function(){ try { gtag("event", a[1], { place: "kids_exp_list" }); } catch (x) {} }); }); } catch (e) {}
        try { fetch("https://www.dagguu.com/data-live.json").then(function(r){ return r.json(); }).then(function(d){ var t = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), n = (d.items || []).filter(function(x){ return !x.closed && (!x.end || x.end >= t); }).length, e = document.getElementById("dkx-morec"); if (e && n > 30) e.textContent = "지금 모집 중인 체험단 " + n + "곳 · 숙박·육아·뷰티·생활"; w.querySelector("#dkx-more").addEventListener("click", function(){ try { gtag("event", "dagguu_go", { place: "kids_exp_list" }); } catch (x) {} }); }).catch(function(){}); } catch (e) {}
        w.addEventListener("click", function(e){ var b = e.target.closest(".dkx-sh"); if (!b) return; e.preventDefault(); e.stopPropagation(); var i = +b.getAttribute("data-sh"), te = w.querySelector("[data-t='" + i + "']"); exShare(items[i], te ? te.textContent : ""); }, true);
        mine(function(m){ Object.keys(m).forEach(function(k){ var st = m[k].status; if (st !== "selected" && st !== "posted") return; var c = w.querySelector("a.dkx-c[href$='id=" + k + "'] .dkx-ph"); if (!c) return; var old = c.querySelectorAll(".dkx-d")[1]; if (old) old.remove(); var b = document.createElement("span"); b.className = "dkx-d"; b.style.cssText = "left:auto;right:10px;background:#e8456b"; b.textContent = "🎉 선정됨"; c.appendChild(b); }); });
        var cache = {};
        items.forEach(function(x, i){ if (x.img) { var im0 = w.querySelector("img[data-i='" + i + "']"); if (im0) im0.src = x.img; } }); var miss = items.filter(function(x){ return x.no && !x.img; }).map(function(x){ return x.no; }); if (miss.length) fetch("https://dagguu.cafe24api.com/api/v2/products?product_no=" + miss.join(",") + "&limit=50&fields=product_no,detail_image,list_image", { headers: { "X-Cafe24-Client-Id": "JzTmuiBPItGvZ6KG8g3aPC" } }).then(function(r){ return r.json(); }).then(function(j){ (j.products || []).forEach(function(p){ items.forEach(function(x, i){ if (x.no == p.product_no && !x.img) { var im = w.querySelector("img[data-i='" + i + "']"); if (im) im.src = p.detail_image || p.list_image; } }); }); }).catch(function(){}); items.forEach(function(x, i){ if (x.no || CFX(x)) return; setTimeout(function(){ var key = x.no || x.q; (cache[key] = cache[key] || api(x.q, x.no)).then(function(p){ if (!p) return; var im = w.querySelector("img[data-i='" + i + "']"); if (im) im.src = p.detail_image || p.list_image; var be = w.querySelector("[data-b='" + i + "']"), te = w.querySelector("[data-t='" + i + "']"); if (be && !x.brand) be.textContent = pbrand(p); if (te) te.textContent = title(x, p); }); }, i * 350); });
        return;
      }
      var x = items.filter(function(it){ return it.id === id; })[0];
      if (!x) { location.replace("/product/coffee.html?t=exp"); return; }
      var s = state(x), always = !x.end, d = always ? 0 : dleft(x.end);
      if (step === "apply") {
        if (!logged) { location.replace(loginUrl); return; }
        if (s !== "on") { location.replace("/product/coffee.html?t=exp&id=" + x.id); return; } if (APL[x.id] && TOK[x.id]) { location.replace("/product/coffee.html?t=exp&id=" + x.id); return; }
        document.title = "체험단 신청 - 다꾸키즈";
        var me = ""; try { me = (JSON.parse(sessionStorage.getItem("dk_me") || "{}").n) || ""; } catch(e){}
        var row = function(lb, req, inner){ return "<div class='dkx-row'><span>" + (req ? "<i>■</i> " : "") + lb + "</span><div>" + inner + "</div></div>"; };
        var h = "<div class='dkx'><div style='background:#f2f2f4;padding:16px 18px;font-size:17px;font-weight:700'>" + (CFX(x) ? "신청 정보" : "배송정보") + "</div><div class='dkx-s' id='dkx-f'>" +
          row("이름", 1, "<input class='dkx-in' id='f-name' value='" + esc(me) + "' placeholder='이름을 입력해 주세요.'>") +
          (CFX(x) ? "" : row("주소", 1, "<div style='display:flex;gap:8px'><input class='dkx-in' id='f-zip' readonly placeholder='우편번호'><button type='button' class='dkx-zip' id='f-zipb'>우편번호</button></div><input class='dkx-in' id='f-a1' readonly placeholder='기본 주소'><input class='dkx-in' id='f-a2' placeholder='상세 주소'>")) +
          row("휴대폰번호", 1, "<input class='dkx-in' id='f-ph' inputmode='numeric' placeholder=\"'-' 제외한 숫자만 입력해 주세요.\">") +
          row("이메일", 0, "<input class='dkx-in' id='f-em' inputmode='email' placeholder='이메일 (선택)'>") +
          row("인스타그램", 1, "<input class='dkx-in' id='f-ig' placeholder='인스타그램 주소 또는 @아이디'>") +
          (CFX(x) ? "" : row("배송메모", 0, "<textarea class='dkx-in' id='f-memo' placeholder='배송일 지정은 어려워요'></textarea>")) + "<label class='dkx-ck' style='margin:4px 0 0 92px;font-size:14px'><input type='checkbox' id='f-save' checked>" + (CFX(x) ? "신청 정보" : "배송정보") + " 저장하기 <span style='font-size:12px;color:#999'>(다음 신청 때 자동 입력)</span></label></div><div class='dkx-hr'></div>" +
          "<div class='dkx-s'><div style='display:flex;gap:14px;align-items:center'><img id='dkx-pim' alt='' style='width:96px;height:96px;object-fit:cover;background:#f1eef8;flex:0 0 96px'><div><div style='font-size:13px;color:#777' id='dkx-pb'>" + esc(x.brand) + "</div><div style='font-size:15.5px;margin-top:4px;line-height:1.45' id='dkx-pt'>" + esc(x.title) + "</div><div style='font-size:13px;color:#999;margin-top:6px'>수량 : 1개</div></div></div></div><div class='dkx-hr'></div>" +
          "<div class='dkx-s'><h2>유의사항</h2><ul><li><b style='color:#e8456b'>다꾸키즈 인스타그램 팔로우 필수</b> · 선정할 때 팔로우 여부를 확인해요. <a href='https://www.instagram.com/dagguu.kids/' target='_blank' rel='noopener' style='color:#6a3fc8;font-weight:800;text-decoration:underline'>@dagguu.kids 팔로우하러 가기 ›</a></li><li><b style='color:#e8456b'>카카오톡 채널 '다꾸키즈' 추가 필수</b> · 선정 연락을 카카오톡으로 드려서, 채널을 추가하지 않으면 선정에서 빠질 수 있어요. <a href='https://pf.kakao.com/_xhihNX/friend' target='_blank' rel='noopener' style='color:#6a3fc8;font-weight:800;text-decoration:underline'>카카오톡 채널 추가하기 ›</a></li>" + (CFX(x) ? "<li>먼저 신청하고, <b>선정 연락을 받은 뒤에</b> 올려 주세요.</li><li>선정되면 인스타그램 피드에 아이 일상 사진 + 오늘의 코디 + 아이 스펙(개월 수·키·몸무게·입은 사이즈)을 올리고, 글 맨 앞 #광고, @dagguu.kids 태그, #다꾸키즈 #다꾸체험단 해시태그를 넣어 주세요.</li><li>올린 뒤 이 화면에서 게시물 주소를 제출하면, 확인 후 커피 기프티콘을 휴대폰 번호(카카오톡)로 보내드려요.</li><li>다꾸키즈 회원 + 쇼핑정보(문자·이메일) 수신 동의가 되어 있어야 해요.</li>" : "<li>선정되신 분께 카카오톡으로 연락드려요.</li><li>재고에 따라 신청한 상품과 다른 상품 또는 옵션(색상)으로 바뀔 수 있어요.</li><li>제품을 받으면 인스타그램 피드에 #광고 표시와 @dagguu.kids 태그, #다꾸키즈 #다꾸체험단 #다꾸파트너스" + (x.brand ? " #" + esc(x.brand) : "") + " 해시태그를 넣어 올려 주세요.</li><li style='color:#e8456b'><b>제품을 받은 날부터 7일 안에</b> 피드를 올리고 이 화면에서 게시물 주소를 제출해 주세요. <b>기한 내 미업로드 시 이후 다꾸키즈 체험단 참여가 제한되고, 받은 제품의 판매가(제품값)와 택배비를 청구해요. 반품·회수는 어려워요.</b> 배송 지연·불량 등 사정이 있으면 기한 전에 카카오톡으로 알려 주세요.</li>") + "</ul></div><div class='dkx-hr'></div>" +
          "<div class='dkx-s'><label class='dkx-ck'><input type='checkbox' id='ck-all'><b>유의사항을 확인했으며, 아래 내용에 모두 동의합니다.</b></label>" +
          "<label class='dkx-ck' style='margin-left:30px;color:#666;font-size:13.5px'><input type='checkbox' class='ck-one'>개인정보 수집·이용 동의(필수) <a href='#' id='ck-more' style='margin-left:auto;color:#888'>자세히</a></label>" +
          "<div id='ck-txt' style='display:none;margin:-4px 0 12px 30px;font-size:12.5px;color:#777;line-height:1.6;background:#f7f7f9;padding:10px 12px'>" + (CFX(x) ? "수집 항목: 이름, 휴대폰 번호, 이메일, 인스타그램 주소<br>목적: 체험단 선정 연락·커피 기프티콘 발송<br>" : "수집 항목: 이름, 주소, 휴대폰 번호, 이메일, 인스타그램 주소<br>목적: 체험단 선정 연락·제품 발송<br>") + "보관: 체험단 진행이 끝나면 파기 (최대 8개월)<br>동의하지 않으면 체험단에 신청할 수 없어요.</div>" +
          "<label class='dkx-ck' style='margin-left:30px;color:#666;font-size:13.5px'><input type='checkbox' class='ck-one'>체험단 유의사항 동의(필수) · 7일 안에 미게재 시 참여 제한·제품값+택배비 청구(반품·회수 불가)</label><label class='dkx-ck' style='margin-left:30px;color:#666;font-size:13.5px'><input type='checkbox' class='ck-one'>다꾸키즈 인스타그램 팔로우했어요(필수) · <a href='https://www.instagram.com/dagguu.kids/' target='_blank' rel='noopener' style='color:#6a3fc8'>@dagguu.kids</a></label><label class='dkx-ck' style='margin-left:30px;color:#666;font-size:13.5px'><input type='checkbox' class='ck-one'>카카오톡 채널 '다꾸키즈' 추가했어요(필수) · <a href='https://pf.kakao.com/_xhihNX/friend' target='_blank' rel='noopener' style='color:#6a3fc8'>추가하기</a></label>" +
          "<button class='dkx-btn' id='dkx-send' style='margin-top:18px'>신청완료</button></div></div>";
        var w = done(h);
        var SHIPK = "dk_ship"; try { var sv = JSON.parse(localStorage.getItem(SHIPK) || "null"); if (sv) { [["f-name","name"],["f-zip","zip"],["f-a1","addr1"],["f-a2","addr2"],["f-ph","phone"],["f-em","email"],["f-ig","insta"],["f-memo","memo"]].forEach(function(z){ var e = document.getElementById(z[0]); if (e && sv[z[1]]) e.value = sv[z[1]]; }); } } catch(e){}
        if (CFX(x)) { var pim = document.getElementById("dkx-pim"); if (x.img) pim.src = x.img; else { var sp = document.createElement("span"); sp.style.cssText = "width:96px;height:96px;flex:0 0 96px;background:linear-gradient(135deg,#f3ecff,#ffe3f1);display:flex;align-items:center;justify-content:center;font-size:46px"; sp.textContent = "☕"; pim.parentNode.replaceChild(sp, pim); } } else api(x.q, x.no).then(function(p){ if (!p) return; document.getElementById("dkx-pim").src = p.list_image || p.detail_image; if (!x.brand) document.getElementById("dkx-pb").textContent = pbrand(p); document.getElementById("dkx-pt").textContent = title(x, p); });
        if (document.getElementById("f-zipb")) document.getElementById("f-zipb").onclick = function(){
          function open(){ new daum.Postcode({ oncomplete: function(r){ document.getElementById("f-zip").value = r.zonecode; document.getElementById("f-a1").value = r.roadAddress || r.jibunAddress; document.getElementById("f-a2").focus(); } }).open(); }
          if (window.daum && daum.Postcode) open(); else { var sc = document.createElement("script"); sc.src = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js"; sc.onload = open; document.head.appendChild(sc); }
        };
        if (document.getElementById("f-a1")) document.getElementById("f-a1").onclick = function(){ document.getElementById("f-zipb").click(); };
        document.getElementById("ck-more").onclick = function(e){ e.preventDefault(); var t = document.getElementById("ck-txt"); t.style.display = t.style.display === "none" ? "block" : "none"; };
        var all = document.getElementById("ck-all"), ones = w.querySelectorAll(".ck-one");
        all.onchange = function(){ for (var k = 0; k < ones.length; k++) ones[k].checked = all.checked; };
        for (var k = 0; k < ones.length; k++) ones[k].onchange = function(){ var ev = true; for (var j = 0; j < ones.length; j++) if (!ones[j].checked) ev = false; all.checked = ev; };
        var sb = document.getElementById("dkx-send");
        sb.onclick = function(){
          function v(k){ var e = document.getElementById(k); return e ? e.value.trim() : ""; }
          if (!v("f-name")) { alert("이름을 입력해 주세요."); return; }
          if (!CFX(x) && !v("f-a1")) { alert("우편번호 찾기로 주소를 입력해 주세요."); return; }
          if (v("f-ph").replace(/[^0-9]/g, "").length < 10) { alert("휴대폰 번호를 확인해 주세요."); return; }
          if (v("f-ig").length < 3) { alert("인스타그램 주소를 입력해 주세요."); return; }
          if (!all.checked) { alert("필수 동의에 체크해 주세요."); return; }
          var mid = ""; try { mid = sessionStorage.getItem("dk_mid") || ""; } catch(e){}
          try { var o0 = {}; try { o0 = JSON.parse(localStorage.getItem(SHIPK) || "{}") || {}; } catch(e2){} var o1 = CFX(x) ? Object.assign(o0, { name: v("f-name"), phone: v("f-ph"), email: v("f-em"), insta: v("f-ig") }) : { name: v("f-name"), zip: v("f-zip"), addr1: v("f-a1"), addr2: v("f-a2"), phone: v("f-ph"), email: v("f-em"), insta: v("f-ig"), memo: v("f-memo") }; if (document.getElementById("f-save").checked) localStorage.setItem(SHIPK, JSON.stringify(o1)); else if (!CFX(x)) localStorage.removeItem(SHIPK); } catch(e){}
          sb.disabled = true; sb.textContent = "신청하는 중…";
          fetch(SBU + "/rest/v1/rpc/exp_apply", { method: "POST", headers: { apikey: SBK, Authorization: "Bearer " + SBK, "Content-Type": "application/json" },
            body: JSON.stringify({ p: { exp: x.id, title: document.getElementById("dkx-pt").textContent, name: v("f-name"), zip: v("f-zip"), addr1: CFX(x) ? "커피 기프티콘(배송 없음)" : v("f-a1"), addr2: v("f-a2"), phone: v("f-ph"), email: v("f-em"), insta: v("f-ig"), memo: v("f-memo"), member: [me, mid].filter(Boolean).join(" / "), v: "2" } }) })
            .then(function(r){ return r.json(); }).then(function(res){
              var mm = /^(ok|dup)(?::([0-9a-f]{32}))?$/.exec(String(res)); if (mm) { res = mm[1]; apSet(x.id); if (mm[2]) tkSet(x.id, mm[2]);
                try { gtag("event", "exp_apply", { exp: x.id }); } catch(e){}
                done("<div class='dkx' style='text-align:center;padding:60px 20px 120px'><div style='font-size:54px'>💜</div><h1 style='margin:14px 0 8px;font-size:22px'>" + (res === "dup" ? "이미 신청하셨어요" : "체험단 신청이 완료됐어요!") + "</h1><p style='font-size:14.5px;color:#666;line-height:1.7;margin:0'>선정되시면 카카오톡으로 연락드려요.</p>" +
                  "<a class='dkx-btn' style='margin:24px auto 0;max-width:420px;background:#fee500;color:#222' href='https://pf.kakao.com/_xhihNX/friend'>카카오톡 채널 추가하기</a><a class='dkx-btn' style='margin:10px auto 0;max-width:420px;background:#fff;color:" + P + ";border:1px solid " + P + "' href='/product/coffee.html?t=exp'>다른 체험단 보기</a><a class='dkx-btn' style='margin:10px auto 0;max-width:420px;background:#fff;color:#666;border:1px solid #ccc' href='/product/coffee.html?t=exp&id=" + x.id + "'>내 신청 보기 (선정 결과)</a></div>");
              } else { sb.disabled = false; sb.textContent = "신청완료"; alert(res === "bad" ? "입력한 내용을 다시 확인해 주세요." : "잠시 후 다시 시도해 주세요."); }
            }).catch(function(){ sb.disabled = false; sb.textContent = "신청완료"; alert("신청이 저장되지 않았어요. 잠시 후 다시 시도해 주세요."); });
        };
        return;
      }
      document.title = x.title + " - 다꾸키즈";
      var pct = 0; if (!always) { var tot = (new Date(x.end + "T23:59:59+09:00") - kd(x.start)) / 86400000; pct = s === "end" ? 100 : s === "soon" ? 0 : Math.min(100, Math.max(4, Math.round((1 - (d + 1) / tot) * 100))); }
      var applyUrl = "/product/coffee.html?t=exp&id=" + x.id + "&step=apply";
      var h = "<div class='dkx'><div class='dkx-ph'" + (CFX(x) && !x.img ? CFPH.replace("64px", "110px") : "") + "><img id='dkx-img' alt=''" + (CFX(x) && !x.img ? " style='display:none'" : "") + "><a id='dkx-go' href='#' style='display:none;position:absolute;left:14px;bottom:14px;background:rgba(80,80,80,.85);color:#fff;font-size:14px;border-radius:4px;padding:8px 12px;text-decoration:none'>상품 보러가기</a></div>" +
        "<div class='dkx-s' style='display:flex;align-items:center;gap:12px;border-bottom:1px solid #eee'><span style='width:52px;height:52px;border-radius:50%;background:" + P + ";color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;flex:0 0 52px'>D</span><div><b style='font-size:16px' id='dkx-br'>" + esc(x.brand || "다꾸키즈") + "</b><div style='font-size:13px;color:#888;margin-top:2px'>다꾸키즈</div></div></div>" +
        "<div class='dkx-s'><div style='display:flex;gap:10px;align-items:flex-start'><h1 id='dkx-h' style='margin:0;flex:1;font-size:20px;font-weight:600;line-height:1.45'>" + esc(x.title) + "</h1><span role='button' class='dkx-shb' id='dkx-shb'>" + SHSVG + "공유하기</span></div>" +
        "<div style='margin-top:18px;height:8px;border-radius:4px;background:#eee;overflow:hidden'><div style='height:100%;width:" + (always ? 100 : pct) + "%;background:" + P + "'></div></div>" +
        "<div style='margin-top:10px;font-size:14px;color:#777'>" + (always ? "상시 모집 중 · 신청자 중에서 선정해요" + (CFX(x) ? "" : " (다꾸키즈 구매 고객 우선)") + "" : s === "end" ? "모집이 끝났어요" : "모집 종료까지 D-" + d + " 남음") + "</div></div><div class='dkx-hr'></div>" +
        "<div class='dkx-s'><table class='dkx-tb'><tr><th>모집 현황</th><td><b style='color:" + P + "'>" + x.n + "명 모집</b></td></tr><tr><th>모집기간</th><td>" + (always ? "상시 모집" : md(x.start) + " ~ " + md(x.end)) + "</td></tr>" + (CFX(x) ? "<tr><th>혜택</th><td>커피 기프티콘 1잔<br><small style='color:#c2408a;font-weight:700'>+ 추첨으로 다꾸키즈 아기옷 선물 🎁</small></td></tr>" : "") + "<tr><th>선정 안내</th><td>카카오톡으로 개별 연락</td></tr>" + (CFX(x) ? "" : "<tr><th>우선 선정</th><td><b style='color:" + P + "'>💜 다꾸키즈 구매 고객 우선 선정</b><br><small style='color:#777'>다꾸키즈에서 구매한 적 있는 분을 먼저 선정해요</small></td></tr>") + "<tr><th>참여 조건</th><td><b style='color:#e8456b'>카카오톡 채널 '다꾸키즈' 추가 필수</b><br><a href='https://pf.kakao.com/_xhihNX/friend' target='_blank' rel='noopener' style='color:#6a3fc8;font-weight:800;text-decoration:underline'>카카오톡 채널 추가하기 ›</a></td></tr><tr><th>작성 채널</th><td>" + esc(x.ch) + "</td></tr></table></div><div class='dkx-hr'></div>" +
        (CFX(x) ? "<div class='dkx-s'><h2>참여 순서</h2><ul><li><b>① 신청하기</b> → <b>② 선정 연락</b>(카카오톡) → <b>③ 인스타그램 피드 올리기</b> → <b>④ 이 화면에서 게시물 주소 제출</b> → <b>⑤ 확인 후 커피 기프티콘 발송</b></li><li>선정 연락을 받기 전에는 올리지 않아도 돼요.</li></ul></div><div class='dkx-hr'></div><div class='dkx-s'><h2>올리는 방법</h2><ul><li>우리 아이 <b>일상 사진</b> + <b>오늘의 코디</b> + <b>아이 스펙</b>(개월 수·키·몸무게·입은 사이즈) · 얼굴은 안 나와도 괜찮아요</li><li>글 맨 앞에 <b>#광고</b></li><li><b>@dagguu.kids</b> 태그</li><li>해시태그 <b>#다꾸키즈 #다꾸체험단</b> + 좋아하는 브랜드</li><li>다꾸키즈 회원 + 쇼핑정보(문자·이메일) 수신 동의가 필요해요</li><li>올린 피드는 지우지 않아요</li></ul><a href='/product/coffee.html' style='display:inline-block;margin-top:12px;color:" + P + ";font-size:14px;font-weight:700;text-decoration:none'>예시·자세한 안내 보기 ›</a></div>" : "<div class='dkx-s'><ul><li>인스타그램 피드 1개 (사진 3장 이상)</li><li>글 첫 줄 맨 앞에 <b>#광고</b></li><li><b>@dagguu.kids</b> 태그</li><li>해시태그 <b>#다꾸키즈 #다꾸체험단 #다꾸파트너스</b><span id='dkx-bt'>" + (x.brand ? " <b>#" + esc(x.brand) + "</b>" : "") + "</span></li><li>품절 시 비슷한 상품으로 바뀔 수 있어요.</li><li style='color:#e8456b'><b>제품을 받은 날부터 7일 안에</b> 피드를 올리고 게시물 주소를 제출해 주세요. <b>기한 내 미업로드 시 이후 다꾸키즈 체험단 참여가 제한되고, 받은 제품의 판매가(제품값)와 택배비를 청구해요. 반품·회수는 어려워요.</b> 배송 지연·불량 등 사정이 있으면 기한 전에 카카오톡으로 알려 주세요.</li></ul></div>") +
        "<div id='dkx-st'></div><div class='dkx-fix' id='dkx-fx'>" + (TOK[x.id] && APL[x.id] ? "<span class='dkx-btn dkx-off'>✓ 신청완료 · 선정되면 카카오톡으로 연락드려요</span>" : s !== "on" ? "<span class='dkx-btn dkx-off'>" + (s === "end" ? "모집 마감" : md(x.start) + " 오픈") + "</span>" : APL[x.id] ? "<a class='dkx-btn' style='background:#fff;color:" + P + ";border:1px solid " + P + "' href='" + applyUrl + "'>✓ 신청완료 · 선정 결과 확인하기 ›</a>" : "<a class='dkx-btn' href='" + (logged ? applyUrl : "/member/login.html?returnUrl=" + encodeURIComponent(applyUrl)) + "'>체험단 신청하기</a><a href='" + (logged ? applyUrl : "/member/login.html?returnUrl=" + encodeURIComponent(applyUrl)) + "' style='display:block;text-align:center;font-size:12.5px;color:#777;margin-top:7px;text-decoration:underline'>이미 신청했어요 · 선정 결과 확인하기 ›</a>") + "</div></div>";
      done(h);
      document.getElementById("dkx-shb").onclick = function(){ exShare(x, document.getElementById("dkx-h").textContent); };
      if (TOK[x.id]) mine(function(m){ var z = m[x.id]; if (!z) return; var fx = document.getElementById("dkx-fx"), st = document.getElementById("dkx-st"); if (!fx || !st) return;
        if (z.status === "rejected") { fx.innerHTML = "<span class='dkx-btn dkx-off'>아쉽게도 이번에는 선정되지 않았어요</span>"; return; }
        if (z.status === "applied") { /* 2026-12-02 시온님: 선정 전이면 신청 취소 (supabase/exp_cancel.sql) */
          var cx = document.createElement("a"); cx.href = "#"; cx.textContent = "신청 취소하기"; cx.style.cssText = "display:block;text-align:center;font-size:12.5px;color:#999;margin-top:8px;text-decoration:underline";
          cx.onclick = function(e){ e.preventDefault(); if (!confirm("이 체험단 신청을 취소할까요?\n취소하면 신청 내용이 지워져요. (모집 중이면 다시 신청할 수 있어요)")) return; cx.textContent = "취소하는 중…";
            fetch(SBU + "/rest/v1/rpc/exp_cancel", { method: "POST", headers: { apikey: SBK, Authorization: "Bearer " + SBK, "Content-Type": "application/json" }, body: JSON.stringify({ p_tok: TOK[x.id] }) }).then(function(r){ return r.json(); }).then(function(res){
              if (res === "ok" || res === "none") { try { var o = tkGet(); delete o[x.id]; localStorage.setItem(TKK, JSON.stringify(o)); var a = apGet(); delete a[x.id]; localStorage.setItem(APK, JSON.stringify(a)); sessionStorage.removeItem("dk_expsync"); } catch(e2){} try { gtag("event", "exp_cancel", { exp: x.id }); } catch(e3){} alert("신청을 취소했어요."); location.reload(); }
              else { cx.textContent = "신청 취소하기"; alert(res === "locked" ? "이미 선정 결과가 나온 체험단은 취소할 수 없어요. 카카오톡 채널로 문의해 주세요." : "취소하지 못했어요. 카카오톡 채널 '다꾸키즈'로 문의해 주세요."); }
            }).catch(function(){ cx.textContent = "신청 취소하기"; alert("취소하지 못했어요. 잠시 후 다시 시도해 주세요."); }); };
          fx.appendChild(cx); return; }
        if (z.status !== "selected" && z.status !== "posted") return;
        fx.innerHTML = "<span class='dkx-btn' style='background:#e8456b'>🎉 축하합니다 선정되셨습니다!</span>";
        var sub = !!z.post_url;
        st.innerHTML = "<div class='dkx-hr'></div><div class='dkx-s'><h2>📷 인스타그램 게시물 제출하기</h2><p style='font-size:14px;color:#666;line-height:1.6;margin:0 0 12px'>" + (CFX(x) ? "인스타그램 피드에 올린 뒤 게시물 주소를 붙여 넣어 주세요. 확인 후 커피 기프티콘을 보내드려요." : "제품을 받고 인스타그램 피드에 올린 뒤, 게시물 주소를 붙여 넣어 주세요.") + "<br>게시물 ⋯ → 링크 복사 (예: https://www.instagram.com/p/…)</p>" +
          "<input class='dkx-in' id='dkx-url' inputmode='url' placeholder='https://www.instagram.com/p/...' value='" + esc(z.post_url || "") + "'><button class='dkx-btn' id='dkx-sub'>" + (sub ? "다시 제출하기" : "제출하기") + "</button>" +
          "<p id='dkx-sm' style='font-size:13.5px;color:#6a3fc8;margin:10px 0 0;text-align:center'>" + (z.status === "posted" ? "✓ 게시물 확인이 끝났어요. 감사합니다!" : sub ? "✓ 제출했어요. 확인 후 카카오톡으로 연락드려요." : "") + "</p></div>";
        document.getElementById("dkx-sub").onclick = function(){ var b = this, u = document.getElementById("dkx-url").value.trim();
          if (!/^https?:\/\/(www\.)?instagram\.com\/(p|reel|reels)\/[A-Za-z0-9_-]+/i.test(u)) { alert("인스타그램 게시물 주소를 붙여 넣어 주세요. (https://www.instagram.com/p/… 모양)"); return; }
          b.disabled = true; b.textContent = "제출하는 중…";
          fetch(SBU + "/rest/v1/rpc/exp_submit", { method: "POST", headers: { apikey: SBK, Authorization: "Bearer " + SBK, "Content-Type": "application/json" }, body: JSON.stringify({ p_tok: TOK[x.id], p_url: u }) }).then(function(r){ return r.json(); }).then(function(res){
            b.disabled = false; b.textContent = "다시 제출하기";
            if (res === "ok") { document.getElementById("dkx-sm").textContent = "✓ 제출했어요. 확인 후 카카오톡으로 연락드려요."; try { gtag("event", "exp_post_submit", { exp: x.id }); } catch(e){} }
            else alert(res === "url" ? "인스타그램 게시물 주소를 다시 확인해 주세요." : res === "notsel" ? "선정된 체험단만 제출할 수 있어요." : "잠시 후 다시 시도해 주세요.");
          }).catch(function(){ b.disabled = false; b.textContent = "제출하기"; alert("제출하지 못했어요. 잠시 후 다시 시도해 주세요."); });
        };
      });
      if (x.img) document.getElementById("dkx-img").src = x.img;
      if (!CFX(x)) api(x.q, x.no).then(function(p){ if (!p) return; if (!x.img) document.getElementById("dkx-img").src = p.detail_image || p.list_image; var g = document.getElementById("dkx-go"); g.href = "/product/detail.html?product_no=" + p.product_no; g.style.display = "inline-block"; if (!x.brand) { document.getElementById("dkx-br").textContent = pbrand(p); var bt = document.getElementById("dkx-bt"); if (bt && pbrand(p)) bt.innerHTML = " <b>#" + esc(pbrand(p)) + "</b>"; } document.getElementById("dkx-h").textContent = title(x, p); });
    }).catch(function(){ cf.style.visibility = ""; }); });
    return true;
  }
  /* ㉑ 브랜드 모아보기(2026-11-16 시온님, 링크 모음 페이지 3열 브랜드 카드 참고): /product/coffee.html?t=brands
     자료 = 다꾸 kids/brand_size.json(매일 12:23 kids-brandsize.yml, 브랜드마다 최근 상품 대표 사진 cover) */
  var BR_TOP = ["보니토","콘","블랙빈","디그린","비비드아이","데일리베베","라라랜드","고유","아오스타","피피","소이빈","제니베이직","미니로브","아워","테테코","더고구마","오오오","칸투치스튜디오","칩","멜멜","아토메메","니니벨로","소예","바나나제이"];
  var BR_DONE = 0;
  function brandsPage(){
    if (location.pathname.indexOf("/product/coffee.html") !== 0 || !/[?&]t=brands/.test(location.search)) return false;
    if (BR_DONE) return true;
    var cf = document.querySelector(".cf"); if (!cf) return true;
    BR_DONE = 1; cf.style.visibility = "hidden"; document.title = "브랜드 모아보기 - 다꾸키즈";
    var esc = function(v){ return String(v == null ? "" : v).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
    var css = "<style id='dk-br-css'>.dkb{max-width:760px;margin:0 auto;padding:22px 14px 120px;color:#222;background:#fff;box-sizing:border-box}.dkb *{box-sizing:border-box}" +
      ".dkb h1{margin:0;text-align:center;font-size:21px;font-weight:800;letter-spacing:-.02em}.dkb .sub{margin:6px 0 16px;text-align:center;font-size:13.5px;color:#888}" +
      ".dkb .sch{display:block;width:100%;height:44px;border:1px solid #e3e0ea;border-radius:22px;padding:0 18px;font-size:16px;margin:0 0 18px;background:#faf9fc;outline:none}.dkb .sch:focus{border-color:#6a3fc8;background:#fff}" +
      ".dkb .g{display:grid;grid-template-columns:repeat(3,1fr);gap:12px 10px}.dkb a.c{display:block;color:#222;text-decoration:none;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.08)}" +
      ".dkb .ph{aspect-ratio:1/1;background:#f3f0f8;overflow:hidden}.dkb .ph img{width:100%;height:100%;object-fit:cover;object-position:center top;display:block}" +
      ".dkb .nm{padding:11px 6px 12px;text-align:center;font-size:15.5px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dkb .nm small{display:block;margin-top:3px;font-size:11.5px;font-weight:400;color:#999}" +
      ".dkb .none{padding:40px 0;text-align:center;color:#999;font-size:14px}@media(min-width:1025px){.dkb{max-width:1000px}.dkb .g{grid-template-columns:repeat(5,1fr);gap:18px 14px}}</style>";
    fetch("https://www.dagguu.com/kids/brand_size.json?v=" + Math.floor(Date.now() / 600000)).then(function(r){ return r.json(); }).then(function(d){
      var list = (d.brands || []).filter(function(b){ return b.cnt >= 2 && (b.cover && b.cover.length || (b.img && b.img.length)); });
      list.sort(function(a, b){ var ia = BR_TOP.indexOf(a.n), ib = BR_TOP.indexOf(b.n); ia = ia < 0 ? 999 : ia; ib = ib < 0 ? 999 : ib; return ia - ib || b.cnt - a.cnt; });
      var h = "<div class='dkb'><h1>• 브랜드별로 모아보기 •</h1><div class='sub'>다꾸키즈에 있는 브랜드 " + list.length + "곳을 한눈에 봐요</div><input class='sch' type='search' placeholder='브랜드 이름으로 찾기' aria-label='브랜드 찾기'><div class='g'>";
      list.forEach(function(b){
        var href = b.cate ? "/product/list.html?cate_no=" + b.cate : "/product/search.html?keyword=" + encodeURIComponent(b.n);
        var img = (b.cover && b.cover[0]) || b.img[0];
        h += "<a class='c' data-n='" + esc(b.n.toLowerCase()) + "' href='" + href + "'><div class='ph'><img loading='lazy' alt='" + esc(b.n) + "' src='" + esc(img) + "'></div><div class='nm'>" + esc(b.n) + "<small>상품 " + b.cnt + "개</small></div></a>";
      });
      h += "</div><div class='none' style='display:none'>찾는 브랜드가 없어요. 카톡 채널로 물어봐 주세요!</div></div>";
      var w = document.createElement("div"); w.className = "cf"; w.innerHTML = css + h; cf.parentNode.replaceChild(w, cf); window.scrollTo(0, 0);
      var inp = w.querySelector(".sch"), cs = w.querySelectorAll("a.c"), none = w.querySelector(".none");
      inp.addEventListener("input", function(){ var q = inp.value.trim().toLowerCase(), k = 0; for (var i = 0; i < cs.length; i++) { var on = !q || cs[i].getAttribute("data-n").indexOf(q) >= 0; cs[i].style.display = on ? "" : "none"; if (on) k++; } none.style.display = k ? "none" : ""; });
      try { if (window.gtag) gtag("event", "brands_view"); } catch(e){}
    }).catch(function(){ cf.style.visibility = ""; });
    return true;
  }
  function coffeeFix(){ if (brandsPage()) return; if (giftPage()) return; if (expPage()) return; if (location.pathname.indexOf("/myshop") === 0) { try { recoFix(); } catch (e) {} } try { reviewPage(); } catch (e) {} if (location.pathname.indexOf("/product/coffee.html") !== 0 || location.search.indexOf("t=buy") >= 0) return; var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, t; while ((n = w.nextNode())) { t = n.nodeValue; if (!t || t.length < 3) continue; for (var k = 0; k < CF_P.length; k++) if (t.indexOf(CF_P[k][0]) >= 0) t = t.split(CF_P[k][0]).join(CF_P[k][1]); if (t !== n.nodeValue) n.nodeValue = t; } try { var dd = document.getElementById("cfDd"); if (dd && dd.textContent.indexOf("상시") < 0) dd.textContent = "상시 모집 중 · 인원이 차면 마감돼요"; var dds = document.querySelectorAll(".cf dd, .cf td"); for (var z = 0; z < dds.length; z++) if (/^20[0-9]{2}[.][0-9]{2}[.][0-9]{2}.*~/.test(dds[z].textContent.trim())) dds[z].textContent = "상시 모집"; } catch (e) {} try { cfConsent(); } catch (e) {} try { cfSelFirst(); } catch (e) {} if (!document.getElementById("dk-rvlink")) { var pl = null, hs = document.querySelectorAll(".cf h2"); for (var q = 0; q < hs.length; q++) if (hs[q].textContent.indexOf("PLUS") >= 0) pl = hs[q]; if (pl) { var a = document.createElement("a"); a.id = "dk-rvlink"; a.href = "/product/coffee.html?t=buy"; a.style.cssText = "display:block;margin:22px 0 0;background:#fff7e6;border:1px solid #ffe2a8;border-radius:14px;padding:14px 16px;color:#5a3d00;text-decoration:none;font-size:14px"; a.innerHTML = "<b style='font-size:15px'>🎁 다꾸키즈에서 옷을 사셨나요?</b><br>배송 받은 옷 입은 사진을 올리면 <b>적립금 5,000원</b>을 드려요 ›"; pl.parentNode.insertBefore(a, pl); } } }
  // 리뷰 적립 배지(2026-11-14 시온님): 상품명 아래 "리뷰 쓰고 최대 1,000P 적립" → 누르면 상품후기 칸
  function reviewBadge(){
    var h = document.querySelector(".infoArea .headingArea h1, .infoArea .headingArea h2"); if (!h || document.getElementById("dk-rvb")) return;
    var a = document.createElement("a"); a.id = "dk-rvb"; a.href = "#prdReview";
    a.style.cssText = "display:flex;width:max-content;align-items:center;gap:4px;margin:2px 0 10px;padding:3px 8px;border-radius:6px;background:#fff3e0;color:#f07a1a;font-size:11.5px;font-weight:600;line-height:1.4;text-decoration:none";
    a.innerHTML = "<span style='display:inline-flex;width:13px;height:13px;border-radius:50%;background:#f7a046;color:#fff;font-size:8px;align-items:center;justify-content:center'>★</span>리뷰 쓰고 최대 1,000P 적립";
    a.onclick = function(e){ var t = document.getElementById("prdReview") || document.querySelector(".xans-product-review"); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth", block: "start" }); } };
    h.parentNode.insertBefore(a, h.nextSibling);
  }
  // 상단 메뉴(2026-11-14 시온님): 신상품 → ⏰타임특가, 1+1 다음에 0원체험단·기획상품(상품명에 "기획")
  var MENU_ADD = [["🇰🇷국내제작", "/product/list.html?cate_no=80", "#0f6b3a"], ["🎁선물하기", "/product/list.html?cate_no=66", "#6a3fc8"], ["👕세트", "/product/list.html?cate_no=70", ""], ["🎎한복", "/product/list.html?cate_no=78", "#b8326e"], ["❄️26겨울 세일", "/product/list.html?cate_no=79", "#1e6fd9"], ["👩‍👧커플룩", "/product/search.html?keyword=%EC%BB%A4%ED%94%8C%EB%A3%A9", "#c2185b"], ["🎁0원체험단", "/product/coffee.html?t=exp", ""], ["🎀기획상품", "/product/search.html?keyword=%EA%B8%B0%ED%9A%8D", "#e8792b"], ["🚚무료배송", "/product/list.html?cate_no=56", ""], ["1만원 이하", "/product/list.html?cate_no=77", ""], ["1만원대", "/product/list.html?cate_no=72", ""], ["2만원대", "/product/list.html?cate_no=73", ""], ["3만원대", "/product/list.html?cate_no=74", ""], ["🤝공구", "/product/list.html?cate_no=75", "#e0245e"]];
  /* 적립금 사용 조건 3만원(2026-11-15): 스킨에 박힌 '5만원 이상 구매 시 사용' 글자를 화면에서 바꿈 */
  function mileFix(){ var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n; while ((n = w.nextNode())) { var t = n.nodeValue; /* 무료배송 다시 5만원(2026-12-11 시온님): 스킨·상품 안내에 남은 4만원 무료배송 글자 */ if (t && t.indexOf("무료") >= 0 && /4만원|40,000원/.test(t)) { t = t.replace(/4만원/g, "5만원").replace(/40,000원/g, "50,000원"); n.nodeValue = t; } if (t && t.indexOf("5만원 이상") >= 0 && /사용|쓸 수/.test(t) && t.indexOf("무료배송") < 0) n.nodeValue = t.split("5만원 이상").join("3만원 이상"); } jcFix(); setTimeout(jcFix, 1800); setTimeout(jcFix, 3500); }
  function jcFix(){ var li = document.getElementById("dk-joincp"); if (!li || li.getAttribute("data-dkm")) return; li.setAttribute("data-dkm", "1"); var t = li.querySelector(".title"), pd = li.querySelector(".period"); if (t) t.textContent = "[수신동의] 가입 적립금"; if (pd) pd.textContent = "쇼핑정보 수신 동의하고 가입하면 바로 지급 · 3만원 이상 구매 시 사용"; }
  // 남아 메뉴 브랜드 더하기(2026-11-18 시온님 "남아에 보니토·고유·디그린") — 스킨 header·sidebar 의 손으로 적은 목록에 화면에서 붙임
  var BOY_ADD = [["보니토", "%EB%B3%B4%EB%8B%88%ED%86%A0"], ["고유", "%EA%B3%A0%EC%9C%A0"], ["디그린", "%EB%94%94%EA%B7%B8%EB%A6%B0"]];
  function boyMenu(){
    var subs = document.querySelectorAll("a[href*='cate_no=51']");
    for (var i = 0; i < subs.length; i++) {
      var li = subs[i].parentNode; if (!li || li.tagName !== "LI") continue;
      var ul = li.querySelector("ul"); if (!ul || ul.getAttribute("data-dkboy")) continue;
      ul.setAttribute("data-dkboy", "1");
      var tpl = ul.querySelector("li:last-child"); if (!tpl) continue;
      for (var k = 0; k < BOY_ADD.length; k++) {
        if (ul.querySelector("a[href*='keyword=" + BOY_ADD[k][1] + "']")) continue;
        var c = tpl.cloneNode(true), a = c.querySelector("a"); if (!a) continue;
        a.href = "/product/search.html?keyword=" + BOY_ADD[k][1]; a.textContent = BOY_ADD[k][0];
        ul.appendChild(c);
      }
    }
  }
  function coupleMenu(){
    var K = "keyword=%EC%BB%A4%ED%94%8C%EB%A3%A9";
    var ones = document.querySelectorAll("a[href*='keyword=1%2B1'], a[href*='keyword=1+1']");
    for (var i = 0; i < ones.length; i++) {
      var o = ones[i]; if (o.closest("#dk-bm, #dk-cat, .dk-sug, .xans-product-listnormal, .prdList")) continue;
      var li = o.parentNode && o.parentNode.tagName === "LI" ? o.parentNode : o, box = li.parentNode;
      if (!box || box.querySelector("a[href*='" + K + "']")) continue;
      var c = li.cloneNode(true); c.removeAttribute("data-dkm"); c.setAttribute("data-dkm-add", "1");
      var ca = c.tagName === "A" ? c : c.querySelector("a"); if (!ca) continue;
      ca.href = "/product/search.html?" + K; ca.textContent = "👩‍👧커플룩"; ca.style.color = "#c2185b";
      var sub = c.querySelectorAll("ul, .sub, .depth2"); for (var q = 0; q < sub.length; q++) sub[q].remove();
      li.parentNode.insertBefore(c, li.nextSibling);
    }
  }
  /* PC 상단 메뉴 두 줄(2026-12-12 시온님 "상단메뉴가 너무 기니까 2단으로"): 윗줄 기획 메뉴, 아랫줄 분류(BABY부터) */
  function pcMenu2(){
    var ul = document.querySelector(".top_category>ul"); if (!ul) return;
    if (!document.getElementById("dk-pc2")) { var st = document.createElement("style"); st.id = "dk-pc2"; st.textContent = "@media(min-width:1025px){html body #header .inner .top_nav_box .top_category>ul,html body #header .top_category>ul{flex-wrap:wrap!important;justify-content:center;row-gap:0;overflow:visible!important}html body #header .top_category>ul>li.dk-br{flex-basis:100%!important;width:100%!important;height:0!important;padding:0!important;margin:0!important;border:0!important;overflow:hidden}html body #header .top_category{height:auto!important}html body #header .top_category>ul{height:auto!important;min-height:0!important;align-content:flex-start!important}html body #header .top_category>ul>li{height:40px!important}html body #header .top_category>ul>li>a{line-height:40px!important;padding-top:0!important;padding-bottom:0!important;font-size:13.5px!important}html body #header .top_category>ul>li{margin:0 6px!important;padding:0!important}}"; document.head.appendChild(st); }
    if (ul.querySelector("li.dk-br")) return;
    var b = ul.querySelector("li.dk-brli") || (ul.querySelector("a[href*='cate_no=52']") || {closest:function(){return null}}).closest("li"); if (!b || b.parentNode !== ul) return;
    var br = document.createElement("li"); br.className = "dk-br"; br.setAttribute("aria-hidden", "true"); ul.insertBefore(br, b);
  }

  /* ㉓ PC 상단 메뉴 펼침 판(2026-12-12 시온님이 모나마켓 메뉴 보여주며 "너무 똑같지는 않게, 저런 식으로 볼 수 있게"):
     분류 메뉴에 마우스를 올리면 머리글 아래로 '브랜드 + 종류별 세부 검색어' 카드 판이 펼쳐짐. 여아·남아처럼 자체 펼침(.dk-sub)이 있는 칸은 그대로. */
  var MEGA = [
    ["🧥", "아우터", 24, ["패딩", "점퍼", "가디건", "집업", "조끼", "코트", "후리스", "바람막이"]],
    ["👕", "상의", 25, ["티셔츠", "맨투맨", "후드", "니트", "폴라", "블라우스", "셔츠", "베스트"]],
    ["👖", "하의", 27, ["팬츠", "조거", "레깅스", "데님", "스커트", "기모", "멜빵"]],
    ["👗", "원피스", 26, ["원피스", "점프수트", "슈트"]],
    ["🧸", "세트", 70, ["상하세트", "셋업", "실내복", "내복", "잠옷"]],
    ["🧦", "잡화", 28, ["양말", "모자", "장갑", "목도리", "머플러", "헤어", "신발", "가방"]],
    ["👶", "나이·성별", 0, [["BABY 0~2세", 52], ["KIDS 3세~", 53], ["여아", 50], ["남아", 51], ["MOM", 23]]],
    ["💰", "가격·배송", 0, [["1만원 이하", 77], ["1만원대", 72], ["2만원대", 73], ["3만원대", 74], ["🤝공구", 75], ["🚚무료배송", 56]]]
  ];
  var MEGA_CATS = /cate_no=(23|24|25|26|27|28|52|53|70)(&|$)/;
  var POP_BR = ["콘", "보니토", "피피", "아오스타", "제니베이직", "데일리베베", "비비드아이", "소이빈", "고유", "라라랜드", "미니로브", "아토메메", "디그린", "니니벨로", "아워", "소예", "바나나제이", "벨라밤비나", "오뜨베베", "마이베베", "린도", "헤이", "화이트스케치북", "엘리몰리", "푸아송", "씨엘드마망", "블랙빈", "하로하로", "레브", "몽베베", "피카부", "히얼아이엠", "라임앤블루", "새로빈", "오잉", "멜론스위치", "상상", "몽젤로", "백프로코튼", "슈르르까", "하이바이베베", "미미언니", "베베나인", "다조아", "더랄라", "누누비엘", "데일리데일리", "로이", "마마미", "도미니코", "파티키즈", "버니베베", "모란", "베베홀릭", "미미상회", "빠빠", "우디베베", "바닐라버니", "앙꼬", "포크칩스", "미소"]; /* 2026-12-12 시온님 '브랜드에 인기브랜드는 보라색 굵게' */
  function megaMenu(){
    if (window.innerWidth < 1025 || document.getElementById("dk-mega")) return;
    var ul = document.querySelector(".top_category>ul"), hd = document.getElementById("header");
    if (!ul || !hd) return;
    /* 2026-12-12 00:58 시온님 "브랜드는 브랜드 상단메뉴를 만들고 거기를 롤오버했을 때 브랜드가 나오게": 아랫줄 맨 앞에 🏷️브랜드 칸 */
    var bb = ul.querySelector("a[href*='cate_no=52']"); bb = bb && bb.closest("li");
    if (bb && !ul.querySelector("li.dk-brli")) { var bl = bb.cloneNode(true); bl.className = (bl.className || "") + " dk-brli"; var sub = bl.querySelectorAll("ul, .sub, .depth2, .dk-sub"); for (var k = 0; k < sub.length; k++) sub[k].remove(); var ba = bl.querySelector("a"); ba.href = "/product/brand_size.html"; ba.textContent = "🏷️브랜드"; ba.style.color = "#6a3fc8"; ba.style.fontWeight = "700"; ul.insertBefore(bl, bb); }
    var css = document.createElement("style");
    css.textContent = "#dk-mega{position:absolute;left:0;right:0;top:100%;z-index:1001;background:#fff;border-top:1px solid #eee;box-shadow:0 18px 30px rgba(30,10,60,.10);display:none}#dk-mega.on{display:block}" +
      "#dk-mega .in{max-width:1240px;margin:0 auto;padding:18px 24px 22px}#dk-mega .gr{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}" +
      "#dk-mega .cd{border-radius:14px;background:#fbf9ff;padding:14px 16px 12px;border:1px solid #efe9fb}#dk-mega .cd.on{border-color:#6a3fc8;box-shadow:0 0 0 2px #efe6ff inset}" +
      "#dk-mega .cd>a{display:flex;align-items:center;gap:6px;font-size:15px;font-weight:700;color:#3b2a7a;text-decoration:none;margin-bottom:9px}#dk-mega .cd>a i{font-style:normal}#dk-mega .cd>a em{font-style:normal;font-size:12px;font-weight:400;color:#aaa;margin-left:auto}" +
      "#dk-mega .ch{display:flex;flex-wrap:wrap;gap:6px}#dk-mega .ch a{font-size:12.5px;color:#555;text-decoration:none;background:#fff;border:1px solid #e6e0f3;border-radius:999px;padding:4px 10px;line-height:1.3}#dk-mega .ch a:hover{border-color:#6a3fc8;color:#6a3fc8}" +
      "#dk-mega .bw{border-radius:14px;border:1px solid #efe9fb;background:#fbf9ff;padding:14px 16px}#dk-mega .bw .bt{display:flex;align-items:center;justify-content:space-between;font-size:15px;font-weight:700;color:#3b2a7a;margin-bottom:10px}#dk-mega .bw .bt a{font-size:12px;font-weight:400;color:#999;text-decoration:none}" +
      "#dk-mega .bl{display:flex;flex-wrap:wrap;gap:4px 16px}#dk-mega .bl a{font-size:13px;color:#444;text-decoration:none;line-height:2}#dk-mega .bl a:hover{color:#6a3fc8;text-decoration:underline}#dk-mega .bl a.pop{color:#6a3fc8;font-weight:800}#dk-mega .bl a small{color:#bbb;font-size:11px;margin-left:2px}";
    document.head.appendChild(css);
    var q = function(w){ return "/product/search.html?keyword=" + encodeURIComponent(w); };
    var cards = MEGA.map(function(m){
      var head = m[2] ? "<a href='/product/list.html?cate_no=" + m[2] + "'><i>" + m[0] + "</i>" + m[1] + "<em>전체 ›</em></a>" : "<a href='javascript:void(0)' style='cursor:default'><i>" + m[0] + "</i>" + m[1] + "</a>";
      return "<div class='cd' data-c='" + (m[2] || "") + "'>" + head + "<div class='ch'>" + m[3].map(function(x){ return typeof x === "string" ? "<a href='" + q(x) + "'>" + x + "</a>" : "<a href='/product/list.html?cate_no=" + x[1] + "'>" + x[0] + "</a>"; }).join("") + "</div></div>";
    }).join("");
    var pn = document.createElement("div"); pn.id = "dk-mega";
    pn.innerHTML = "<div class='in'><div class='bw' data-p='br' style='display:none'><div class='bt'>🏷️ 브랜드 <a href='/product/brand_size.html'>브랜드별 사이즈표 ›</a></div><div class='bl'></div></div><div class='gr' data-p='cat'>" + cards + "</div></div>";
    if (getComputedStyle(hd).position === "static") hd.style.position = "relative";
    hd.appendChild(pn);
    fetch("https://www.dagguu.com/kids/brand_size.json").then(function(r){ return r.json(); }).then(function(j){
      var bs = (j.brands || []).filter(function(b){ return b.n && b.cnt >= 1; }).sort(function(a, b){ return a.n.localeCompare(b.n, "ko"); });
      pn.querySelector(".bl").innerHTML = bs.map(function(b){ var pop = POP_BR.indexOf(b.n.replace(/\s/g, "")) >= 0; return "<a" + (pop ? " class='pop'" : "") + " href='" + (b.cate ? "/product/list.html?cate_no=" + b.cate : q(b.n)) + "'>" + b.n + "</a>"; }).join("");
    }).catch(function(){});
    var t = 0, hide = function(){ clearTimeout(t); t = setTimeout(function(){ pn.classList.remove("on"); }, 180); };
    var show = function(mode, cat){ clearTimeout(t); pn.querySelector("[data-p=br]").style.display = mode === "br" ? "" : "none"; pn.querySelector("[data-p=cat]").style.display = mode === "br" ? "none" : ""; [].forEach.call(pn.querySelectorAll(".cd"), function(c){ c.classList.toggle("on", !!cat && c.getAttribute("data-c") === cat); }); pn.classList.add("on"); };
    [].forEach.call(ul.children, function(li){
      var a = li.querySelector("a"), h = a ? a.getAttribute("href") || "" : "";
      if (li.classList.contains("dk-brli")) { li.addEventListener("mouseenter", function(){ show("br"); }); li.addEventListener("mouseleave", hide); return; }
      if (!a || li.querySelector(".dk-sub")) { li.addEventListener("mouseenter", hide); return; }
      var m = h.match(MEGA_CATS);
      if (m) { li.addEventListener("mouseenter", function(){ show("cat", m[1]); }); li.addEventListener("mouseleave", hide); } else li.addEventListener("mouseenter", hide);
    });
    pn.addEventListener("mouseenter", function(){ clearTimeout(t); }); pn.addEventListener("mouseleave", hide);
  }
  function menuFix(){
    var a = document.querySelectorAll("#header a[href*='cate_no=54'], .dk-mnav a[href*='cate_no=54'], [data-ez-module^='menu-side'] a[href*='cate_no=54'], #aside a[href*='cate_no=54']"), i, w, n;
    for (i = 0; i < a.length; i++) { w = document.createTreeWalker(a[i], NodeFilter.SHOW_TEXT, null); while ((n = w.nextNode())) { if (n.nodeValue.indexOf("신상품") >= 0) n.nodeValue = n.nodeValue.replace(/💜?신상품💜?/, "⏰타임특가"); } }
    if (location.search.indexOf("cate_no=54") >= 0) { var hs = document.querySelectorAll(".xans-product-headcategory h2, .xans-product-headcategory h3, .titleArea h2, .title h2"); for (i = 0; i < hs.length; i++) if (hs[i].textContent.indexOf("신상품") >= 0 && !hs[i].children.length) hs[i].textContent = "⏰타임특가"; }
    setTimeout(pcMenu2, 50); setTimeout(function(){ try { megaMenu(); } catch(e){} }, 400);
    /* 스킨 홈의 휴대폰 글자 메뉴(1+1 칸이 data-dkm 으로 막혀 있음)에도 새 메뉴를 선물하기 뒤에 넣음(2026-12-12) */
    var nv = document.querySelectorAll(".dk-mnav");
    for (i = 0; i < nv.length; i++) {
      var g = nv[i].querySelector("a[href*='cate_no=66']"), at = g;
      if (!g) continue;
      MENU_ADD.forEach(function(m){ if (!/cate_no=7[2-7]/.test(m[1]) || nv[i].querySelector("a[href='" + m[1] + "']")) return; var x = document.createElement("a"); x.href = m[1]; x.textContent = m[0]; if (m[2]) x.style.color = m[2]; at.parentNode.insertBefore(x, at.nextSibling); at = x; });
    }
    var ones = document.querySelectorAll("a[href*='keyword=1%2B1'], a[href*='keyword=1+1']");
    for (i = 0; i < ones.length; i++) {
      var o = ones[i]; if (o.closest("#dk-bm, #dk-cat, .dk-sug, .xans-product-listnormal, .prdList")) continue;
      var li = o.parentNode && o.parentNode.tagName === "LI" ? o.parentNode : o;
      if (li.getAttribute("data-dkm")) continue; li.setAttribute("data-dkm", "1");
      var after = li;
      for (var k = 0; k < MENU_ADD.length; k++) {
        if (li.parentNode.querySelector("a[href='" + MENU_ADD[k][1] + "']")) continue;  /* 2026-11-22 휴대폰 글자 메뉴(MNAV)에 이미 있는 칸은 또 안 넣음(커플룩·선물하기 두 번 보이던 것) */
        var c = li.cloneNode(true); c.removeAttribute("data-dkm"); c.setAttribute("data-dkm-add", "1");
        var ca = c.tagName === "A" ? c : c.querySelector("a"); if (!ca) continue;
        ca.href = MENU_ADD[k][1]; ca.textContent = MENU_ADD[k][0]; ca.style.color = MENU_ADD[k][2] || "";
        var sub = c.querySelectorAll("ul, .sub, .depth2"); for (var q = 0; q < sub.length; q++) sub[q].remove();
        after.parentNode.insertBefore(c, after.nextSibling); after = c;
      }
    }
  }
  // 카카오톡 채널 친구 추가 떠 있는 버튼(2026-11-15 시온님)
  // PC 옆 사이드 배너 "아동복 창업 AI 자동화 쇼핑몰 운영상담"(2026-12-12 시온님 그림, 2026-12-22 글씨 바꿈) — 화면 폭 1440px 이상에서만 왼쪽 여백에, ✕ 로 이번 방문 동안 숨김
  function sideBanner(){
    if (document.getElementById("dk-sbn") || location.pathname.indexOf("/order/") === 0) return;
    try { if (sessionStorage.getItem("dk_sbn_hide")) return; } catch(e){}
    var st = document.createElement("style");
    st.textContent = "#dk-sbn{position:fixed;top:190px;width:160px;z-index:900;display:none}" +
      "#dk-sbn a{display:block;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.12)}#dk-sbn img{display:block;width:100%;height:auto}" +
      "#dk-sbn .x{position:absolute;right:-8px;top:-8px;width:22px;height:22px;border-radius:50%;background:#333;color:#fff;font-size:12px;line-height:22px;text-align:center;cursor:pointer}" +
      "@media(max-width:1024px){#dk-sbn{display:none!important}}";
    document.head.appendChild(st);
    var d = document.createElement("div");
    d.id = "dk-sbn";
    d.innerHTML = "<a href='https://www.dagguu.com/kids/startup.html' target='_blank' rel='noopener' aria-label='아동복 창업 AI 자동화 쇼핑몰 운영상담'><img src='https://www.dagguu.com/kids/banner/side_startup.jpg?v=3' alt='아동복 창업 AI 자동화 쇼핑몰 운영상담 · 대량업로드 가능 · 브랜드별 파일 무료제공'></a><span class='x' aria-label='닫기'>✕</span>";
    d.querySelector("a").addEventListener("click", function(){ try { gtag("event", "startup_banner_click", {place: "side"}); } catch(e){} });
    d.querySelector(".x").addEventListener("click", function(){ d.remove(); try { sessionStorage.setItem("dk_sbn_hide", "1"); } catch(e){} });
    document.body.appendChild(d);
    // 본문(상품 목록·상세·홈) 왼쪽 끝을 재서 그 바깥 여백이 넉넉할 때만 보임 — 상품 위를 가리지 않게
    function place(){
      var L = 99999;
      ["ul.prdList", ".dk-wrap", ".xans-product-detail", ".xans-product-listnormal", "#contents .titleArea", ".path"].forEach(function(q){
        var e = document.querySelector(q); if (!e || !e.offsetParent) return;
        var r = e.getBoundingClientRect(); if (r.width > 200) L = Math.min(L, r.left);
      });
      if (L === 99999 || L < 196) { d.style.display = "none"; return; }
      d.style.display = "block"; d.style.left = Math.round(L - 180) + "px";
      // 위에 붙어 있는(고정) 머리 메뉴 아래로 내려서 배너 윗부분이 가려지지 않게(2026-12-22 시온님 "왼쪽에 짤려보여")
      var hb = 0;
      try { var hd = document.getElementById("header"); if (hd && /fixed|sticky/.test(getComputedStyle(hd).position)) hb = hd.getBoundingClientRect().bottom; } catch(x){}
      try {
        var e = document.elementFromPoint(Math.round(innerWidth / 2), 3);
        while (e && e !== document.body) {
          var ps = getComputedStyle(e).position;
          if (ps === "fixed" || ps === "sticky") { hb = Math.max(hb, e.getBoundingClientRect().bottom); }
          e = e.parentElement;
        }
      } catch(x){}
      d.style.top = Math.max(190, Math.round(hb + 20)) + "px";
    }
    place(); setTimeout(place, 1500); setTimeout(place, 4000);
    var rt; window.addEventListener("resize", function(){ clearTimeout(rt); rt = setTimeout(place, 200); });
    var sr; window.addEventListener("scroll", function(){ clearTimeout(sr); sr = setTimeout(place, 80); }, {passive: true});
  }

  function kakaoFab(){
    if (document.getElementById("dk-kfab")) return;
    var st = document.createElement("style");
    st.textContent = "#dk-kfab{position:fixed;right:16px;bottom:100px;z-index:9989;display:flex;align-items:center;gap:8px;text-decoration:none}" +
      "#dk-kfab .ic{width:52px;height:52px;border-radius:50%;background:#FEE500;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.18)}" +
      "#dk-kfab .ic svg{width:28px;height:28px}" +
      "#dk-kfab .lb{background:#191919;color:#fff;font-size:12px;font-weight:600;border-radius:999px;padding:6px 11px;white-space:nowrap}" +
      "@media(max-width:1024px){#dk-kfab{bottom:calc(78px + env(safe-area-inset-bottom))}#dk-kfab .lb{display:none}#dk-kfab .ic{width:48px;height:48px}}" +
      "body.dk-pd #dk-kfab{bottom:calc(150px + env(safe-area-inset-bottom))}";
    document.head.appendChild(st);
    var a = document.createElement("a");
    a.id = "dk-kfab"; a.href = "https://pf.kakao.com/_xhihNX/friend"; a.target = "_blank"; a.rel = "noopener";
    a.setAttribute("aria-label", "카카오톡 채널 친구 추가");
    a.innerHTML = "<span class='lb'>카톡 채널 친구 추가</span><span class='ic'><svg viewBox='0 0 24 24'><path fill='#191919' d='M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7l-1 3.6c-.1.4.3.7.6.5l4.3-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z'/></svg></span>";
    a.addEventListener("click", function(){ try { gtag("event", "kakao_add", {place: "fab"}); } catch(e){} });
    document.body.appendChild(a);
    if (document.getElementById("orderFixArea")) document.body.classList.add("dk-pd");
  }

  // 검색 아이콘 아래 둥둥 말풍선 "🔥인기 검색어"(2026-11-15 시온님, 검색어는 안 적음) — 누르면 검색창이 열리고 거기 인기 검색어 목록(searchkw.js)이 보임
  function hotBubble(){
    if (document.getElementById("dk-hkb") || !dkHome()) return;
    try { if (sessionStorage.getItem("dk_hkb")) return; sessionStorage.setItem("dk_hkb", "1"); } catch(e){}
    setTimeout(function(){ var b = document.getElementById("dk-hkb"); if (b) b.remove(); }, 6000);
    var ic = document.querySelector("#header a.eSearch");
    var hd = document.getElementById("header");
    if (!ic || !hd || !ic.offsetParent) return;
    var st = document.createElement("style");
    st.textContent = "#dk-hkb{position:absolute;z-index:1001;transform:translate3d(-50%,0,0);animation:dkhkb 2.2s ease-in-out infinite;white-space:nowrap;will-change:transform}" +
      "@keyframes dkhkb{0%,100%{transform:translate3d(-50%,0,0)}50%{transform:translate3d(-50%,-5px,0)}}" +
      "#dk-hkb a{display:block;background:#6a3fc8;color:#fff;font-size:12px;font-weight:600;line-height:1;border-radius:999px;padding:7px 11px;text-decoration:none;box-shadow:0 4px 12px rgba(106,63,200,.3)}" +
      "#dk-hkb:before{content:'';position:absolute;top:-5px;left:var(--tx,50%);transform:translateX(-50%);border:6px solid transparent;border-top:0;border-bottom-color:#6a3fc8}";
    document.head.appendChild(st);
    var w = document.createElement("div");
    w.id = "dk-hkb";
    w.innerHTML = "<a href='javascript:;'>🔥인기 검색어</a>";
    if (getComputedStyle(hd).position === "static") hd.style.position = "relative";
    hd.appendChild(w);
    w.querySelector("a").addEventListener("click", function(e){ e.preventDefault(); try { gtag("event", "hot_bubble_click"); } catch(x){} ic.click(); });
    function place(){
      if (!ic.offsetParent) { w.style.display = "none"; return; }
      w.style.display = "";
      var r = (ic.querySelector("svg") || ic).getBoundingClientRect(), h = hd.getBoundingClientRect();
      var cx = r.left + r.width / 2 - h.left, bw = w.offsetWidth || 110;
      var left = Math.min(Math.max(cx, bw / 2 + 8), h.width - bw / 2 - 8);
      w.style.left = left + "px";
      w.style.top = (r.bottom - h.top + 9) + "px";
      w.style.setProperty("--tx", (bw / 2 + cx - left) + "px");
    }
    place(); setTimeout(place, 800);
    // 갤럭시 등 안드로이드는 스크롤할 때 주소창이 들어가며 resize 가 계속 일어남 → 폭이 바뀔 때만 다시 계산(2026-11-15 흔들림)
    var lw = window.innerWidth;
    window.addEventListener("resize", function(){ if (window.innerWidth !== lw) { lw = window.innerWidth; requestAnimationFrame(place); } });
  }

  // 상품 상세 '평균 배송 기간' 글자 바꾸기(2026-11-15 시온님: 일부 상품 바로 배송 → 3~7일, 공구 상품 → 전체 상품). 스킨 detail.html 을 고치면 지워도 됨.
  /* 2026-12-11 시온님 "바배 써있는 상품은 배송예정일을 1~3일로": 상품명에 [바배 가 있으면 구매 버튼 위 안내 + 배송 안내 칸 평균 기간을 1~3일 한 줄로 */
  function baeNote(){
    var h = document.querySelector(".infoArea .headingArea h1, .infoArea .headingArea h2"); if (!h || !/바배/.test(h.textContent)) return;
    var act = document.querySelector(".infoArea .productAction");
    if (act && !document.getElementById("dk-bae")) {
      var d = document.createElement("div"); d.id = "dk-bae";
      d.style.cssText = "margin:0 0 10px;padding:10px 14px;border-radius:10px;background:#eefbf2;border:1px solid #bfe8cc;font-size:13.5px;color:#1a7f37;line-height:1.5";
      d.innerHTML = "🚚 <b>바로배송 상품이에요</b> · 배송예정일 <b>주문 후 1~3일</b><span style='display:block;font-size:12px;color:#5a8f6a'>주말·공휴일은 빼고 세어요 · 재고가 바로 있는 상품이에요</span>";
      act.parentNode.insertBefore(d, act);
    }
    var n = 0, t = setInterval(function(){
      var box = document.getElementById("dk-ship");
      if (box && !box.getAttribute("data-bae")) {
        var blk = [].filter.call(box.querySelectorAll("div"), function(x){ return /^\s*평균 배송 기간\s*$/.test(x.textContent); })[0];
        var wrap = blk && blk.parentNode;
        if (wrap) {
          box.setAttribute("data-bae", "1");
          wrap.innerHTML = "<div style='font-size:15px;font-weight:800;color:#1a7f37'>배송예정일</div><div style='display:flex;justify-content:space-between;align-items:center;max-width:340px;margin:10px auto 0;padding:12px 18px;background:#fff;border:1px solid #bfe8cc;border-radius:12px'><span style='font-size:15px;font-weight:700;color:#555'>바로배송 상품</span><span style='font-size:20px;font-weight:900;color:#1a7f37'>1~3일</span></div><div style='margin-top:8px;font-size:13px;color:#777'>주문 후 1~3일 안에 받아요 (주말·공휴일 제외).</div>";
        }
      }
      if ((box && box.getAttribute("data-bae")) || ++n > 20) clearInterval(t);
    }, 500);
  }
  /* 2026-12-17 21시 시온님 "팝업하나: 시즌 품절기간, 주문 후 품절 안내, 품절 시 부분취소": 하루 한 번(주문서 화면 제외) */
  function soldPop(){
    if (window.__dkSP || /^\/order\//.test(location.pathname)) return; window.__dkSP = 1;
    var day = new Date().toISOString().slice(0,10);
    try { if (localStorage.getItem("dk_sp_hide") === day || sessionStorage.getItem("dk_sp_seen")) return; } catch(e){}
    var w = document.createElement("div"); w.id = "dk-soldpop";
    w.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px";
    w.innerHTML = "<div style='background:#fff;border-radius:18px;max-width:340px;width:100%;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.25);font-family:inherit'>"
      + "<div style='background:#6a3fc8;color:#fff;padding:16px 20px;font-size:17px;font-weight:700'>📦 시즌 품절 기간 안내</div>"
      + "<div style='padding:18px 20px;font-size:14px;line-height:1.7;color:#333'>지금은 겨울 시즌 <b>품절 기간</b>이라 주문 후 일부 상품이 <b>품절 안내</b>를 받으실 수 있어요.<br><br>품절된 상품은 <b>부분 취소(환불)</b>로 바로 처리해 드리고, 나머지 상품은 그대로 보내 드려요.<br><span style='font-size:12.5px;color:#777'>품절 시 연락드리며, 다른 색상·사이즈로 변경도 가능해요.</span></div>"
      + "<div style='display:flex;border-top:1px solid #eee'><button type='button' id='dk-sp-day' style='flex:1;padding:14px;border:0;background:#f6f6f8;color:#666;font-size:13.5px'>오늘 하루 보지 않기</button><button type='button' id='dk-sp-x' style='flex:1;padding:14px;border:0;background:#6a3fc8;color:#fff;font-size:14px;font-weight:700'>확인</button></div></div>";
    document.body.appendChild(w);
    function close(d){ w.remove(); try { sessionStorage.setItem("dk_sp_seen", "1"); if (d) localStorage.setItem("dk_sp_hide", day); } catch(e){} }
    document.getElementById("dk-sp-x").onclick = function(){ close(false); };
    document.getElementById("dk-sp-day").onclick = function(){ close(true); };
    w.onclick = function(e){ if (e.target === w) close(false); };
  }
  /* 2026-12-17 시온님 "상세페이지에 품절될 수 있다는 내용": 모든 상품 배송 안내 칸(#dk-ship) 아래 회색 안내 */
  function soldNote(){
    var n = 0, t = setInterval(function(){
      var box = document.getElementById("dk-ship");
      if (box && !document.getElementById("dk-soldnote")) {
        var p = document.createElement("div"); p.id = "dk-soldnote";
        p.style.cssText = "margin:16px auto 0;max-width:420px;padding:12px 16px;border-radius:12px;background:#f6f6f8;border:1px solid #e2e2e8;font-size:13px;color:#555;line-height:1.6;text-align:left";
        p.innerHTML = "<b style='color:#333'>⚠️ 주문 후 품절 안내</b><br>여러 거래처 재고를 실시간으로 함께 판매하고 있어, 주문 시점에 거래처 재고가 먼저 소진되면 <b>주문 후 품절</b>될 수 있어요.<br>품절되면 바로 연락드리고, <b>다른 색상·사이즈로 변경</b>하거나 <b>전액 환불</b>해 드려요.";
        box.appendChild(p);
      }
      if (document.getElementById("dk-soldnote") || ++n > 20) clearInterval(t);
    }, 500);
  }
  /* 2026-12-20 업체별 배송비(같은 업체 3,500원·5만원↑ 무료)로 문구 바꿈. 2026-12-11 시온님 "공구상품 상세페이지에 합배불가": 숨은 분류 71(단독·거래처 직배송, 개별배송비 3,500원) 상품이면 구매 버튼 위·배송 안내 칸에 합배송 불가 안내 */
  /* 2026-12-22 시온님 "공구/뽀 끼리는 합배송 가능하다는 설명": 상품명 앞 [공구/뽀]·[바배/공구/뽀] 의 업체 글자 → "[공구/뽀]".
     업체(공급사)별 배송비가 걸린 곳만(블=블랙빈은 상품마다 3,500원이라 뺌) */
  var GG_SHIP = "슈더꼬우올키노미시뽀원";
  function ggTag(){
    var t = (document.querySelector(".infoArea .headingArea h2, .infoArea h2, .xans-product-detail h2") || {}).textContent || ((document.querySelector("meta[property='og:title']") || {}).content || "");
    var m = t.match(/\[(?:[^\]]*\/)?공구\/([가-힣])\]/);
    return m && GG_SHIP.indexOf(m[1]) >= 0 ? "[공구/" + m[1] + "]" : "";
  }
  /* 2026-12-22 시온님 "무료배송 문의하기 버튼 만들어서 내 카톡상담하기로": 공구 배송 안내 칸마다 붙임 */
  function ggFreeBtn(place){
    return "<a href='https://pf.kakao.com/_xhihNX/chat' target='_blank' rel='noopener' onclick=\"try{gtag('event','free_ship_ask',{place:'" + place + "'})}catch(e){}\" style='display:inline-block;margin-top:8px;padding:7px 14px;border-radius:999px;background:#fee500;color:#191600;font-size:13px;font-weight:700;text-decoration:none'>💬 무료배송 문의하기</a>";
  }
  /* 2026-12-22 시온님: 장바구니에 공구 상품이 있으면 업체별 합배송 안내 */
  function ggCartNote(){
    if (location.pathname.indexOf("/order/basket.html") !== 0 || document.getElementById("dk-ggcart")) return;
    var names = [].map.call(document.querySelectorAll(".xans-order-normallist .prdBox .name a, .xans-order-normallist td.left a strong, .xans-order-list .name a, a[href*='product_no']"), function(a){ return a.textContent; }).join(" ");
    var tags = {}, re = /\[(?:[^\]]*\/)?공구\/([가-힣])\]/g, m;
    while ((m = re.exec(names))) tags[m[1]] = 1;
    var ks = Object.keys(tags); if (!ks.length) return;
    var host = document.querySelector(".xans-order-basketpackage, #contents"); if (!host) return;
    var d = document.createElement("div"); d.id = "dk-ggcart";
    d.style.cssText = "margin:10px 12px 14px;padding:12px 16px;border-radius:12px;background:#f6f2ff;border:1px solid #e1d6fb;font-size:13.5px;line-height:1.6;color:#3b2a73";
    d.innerHTML = "<b>📦 공구 배송 안내</b><br>✔ " + ks.map(function(k){ return "[공구/" + k + "]끼리"; }).join(", ") + " 합배송<br>✔ 배송비 업체별 3,500원<br>✔ 일반 상품과 따로 배송<br>" + ggFreeBtn("cart");
    host.insertBefore(d, host.firstChild);
  }
  function noBundle(){
    var m = location.search.match(/product_no=([0-9]+)/) || location.pathname.match(/\/([0-9]+)\/(category|display|$)/); if (!m) return;
    var no = m[1];
    function show(){
      /* 2026-12-11 시온님 "엘리프회원한테는 합배송 가능": 등급 7 이면 초록 안내 */
      var el = grp() == 7;
      var act = document.querySelector(".infoArea .productAction");
      var o1 = document.getElementById("dk-nobd"), o2 = document.getElementById("dk-nobd2");
      if (o1 && o1.getAttribute("data-el") !== String(el)) { o1.remove(); if (o2) o2.remove(); }
      if (act && !document.getElementById("dk-nobd")) {
        var d = document.createElement("div"); d.id = "dk-nobd";
        d.style.cssText = "margin:0 0 10px;padding:10px 14px;border-radius:10px;background:#fff4f2;border:1px solid #ffd0c7;font-size:13.5px;color:#c0392b;line-height:1.5";
        d.setAttribute("data-el", String(el));
        var tg = ggTag();
        d.innerHTML = tg
          ? "📦 <b>" + tg + "끼리 합배송</b><span style='display:block;font-size:12.5px;color:#a45a4f'>배송비 업체별 3,500원 · 일반 상품과 따로 배송 · <a href='/product/list.html?cate_no=75&g=" + encodeURIComponent(tg.slice(4, -1)) + "' style='color:#c0392b;text-decoration:underline'>" + tg + " 더 보기 ›</a></span>" + ggFreeBtn("detail")
          : "📦 <b>공구 업체에서 바로 보내는 상품이에요</b><span style='display:block;font-size:12px;color:#a45a4f'>같은 업체 공구 상품끼리 묶어 보내요 · 업체별 배송비 3,500원(금액 상관없이) · 5만원 이상 무료배송에 포함되지 않고, 다꾸키즈 일반 상품과는 따로 배송돼요</span>" + ggFreeBtn("detail");
        if (el) { d.style.background = "#eefbf2"; d.style.borderColor = "#bfe8cc"; d.style.color = "#1a7f37"; d.innerHTML = "🏡 <b>엘리프회원은 합배송 가능해요</b><span style='display:block;font-size:12px;color:#5a8f6a'>다꾸키즈가 받아서 다른 상품과 같이 전달해 드려요</span>"; }
        act.parentNode.insertBefore(d, act);
      }
      var n = 0, t = setInterval(function(){
        var box = document.getElementById("dk-ship");
        if (box && !document.getElementById("dk-nobd2")) {
          var p2 = document.createElement("div"); p2.id = "dk-nobd2";
          p2.style.cssText = "margin:16px auto 0;max-width:420px;padding:12px 16px;border-radius:12px;background:#fff4f2;border:1px solid #ffd0c7;font-size:14px;color:#c0392b;line-height:1.55;text-align:center";
          var tg2 = ggTag();
          p2.innerHTML = tg2
            ? "<b>📦 " + tg2 + "끼리 합배송</b><br>배송비 업체별 3,500원 · 일반 상품과 따로 배송 · 5만원 무료배송 제외"
            : "<b>📦 공구 업체 직배송</b><br>같은 업체 공구 상품끼리는 한 번에 보내고 배송비는 3,500원이에요(5만원 이상 무료배송 제외). 다꾸키즈 일반 상품이나 다른 업체 상품과는 따로 배송돼요.";
          if (grp() == 7) { p2.style.background = "#eefbf2"; p2.style.borderColor = "#bfe8cc"; p2.style.color = "#1a7f37"; p2.innerHTML = "<b>🏡 엘리프회원은 합배송 가능</b><br>다꾸키즈가 받아서 다른 상품과 같이 전달해 드려요."; }
          box.appendChild(p2);
        }
        if (document.getElementById("dk-nobd2") || ++n > 20) clearInterval(t);
      }, 500);
    }
    var key = "dk_nobd71b";
    try { var c = JSON.parse(sessionStorage.getItem(key) || "null"); if (c && Date.now() - c.t < 1800000) { if (c.l.indexOf(+no) >= 0) { show(); setTimeout(show, 2500); setTimeout(show, 6000); } return; } } catch(e){}
    // 분류 71 이 100개가 넘어서 여러 쪽을 읽는다(2026-12-22)
    function page(off, acc){
      return fetch("https://dagguu.cafe24api.com/api/v2/products?category=71&limit=100&offset=" + off + "&fields=product_no", { headers: { "X-Cafe24-Client-Id": CID } })
        .then(function(r){ return r.json(); }).then(function(j){
          var a = acc.concat((j.products || []).map(function(x){ return x.product_no; }));
          return (j.products || []).length === 100 && off < 900 ? page(off + 100, a) : a;
        });
    }
    page(0, []).then(function(l){
        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), l: l })); } catch(e){}
        if (l.indexOf(+no) >= 0) { show(); setTimeout(show, 2500); setTimeout(show, 6000); }
      }).catch(function(){});
  }
  function shipFix(){
    var n = 0, t = setInterval(function(){
      var box = document.getElementById("dk-ship");
      if (box) {
        [].forEach.call(box.querySelectorAll("span"), function(sp){
          var v = sp.textContent.trim();
          if (v === "바로 배송") sp.textContent = "3~7일";
          else if (v === "공구 상품") sp.textContent = "전체 상품";
        });
      }
      if (++n > 20) clearInterval(t);
    }, 500);
  }

  // 홈 휴대폰 글자 메뉴(.dk-mnav)를 머리글(#header) 안으로 옮겨 고정 칸을 하나로(2026-11-15 갤럭시 네이버 앱에서 스크롤 끝날 때마다 화면이 40px쯤 위아래로 튐 — 고정 칸 두 개가 겹친 안드로이드 문제로 봄)
  // 2026-11-16 시온님 "상단메뉴바 항상 고정": 홈에만 있던 휴대폰 글자 메뉴를 모든 페이지 머리글에 만듦(홈 스킨 index.html 목록과 같게)
  var MNAV = [["💜신상품💜","/product/list.html?cate_no=54"],["인기상품","/product/list.html?cate_no=55"],["1+1","/product/search.html?keyword=1%2B1","#e0245e"],["❄️26겨울 세일","/product/list.html?cate_no=79","#1e6fd9"],["🇰🇷국내제작","/product/list.html?cate_no=80","#0f6b3a"],["👩‍👧커플룩","/product/search.html?keyword=%EC%BB%A4%ED%94%8C%EB%A3%A9","#c2185b"],["🎎한복","/product/list.html?cate_no=78","#b8326e"],["🎁선물하기","/product/list.html?cate_no=66","#6a3fc8"],["🤝공구","/product/list.html?cate_no=75","#e0245e"],["1만원 이하","/product/list.html?cate_no=77"],["1만원대","/product/list.html?cate_no=72"],["2만원대","/product/list.html?cate_no=73"],["3만원대","/product/list.html?cate_no=74"],["BABY","/product/list.html?cate_no=52"],["KIDS","/product/list.html?cate_no=53"],["여아","/product/list.html?cate_no=50"],["남아","/product/list.html?cate_no=51"],["아우터","/product/list.html?cate_no=24"],["상의","/product/list.html?cate_no=25"],["원피스","/product/list.html?cate_no=26"],["하의","/product/list.html?cate_no=27"],["세트","/product/list.html?cate_no=70"],["잡화","/product/list.html?cate_no=28"],["양말","/product/search.html?keyword=%EC%96%91%EB%A7%90"],["실내복","/product/search.html?keyword=%EC%8B%A4%EB%82%B4%EB%B3%B5"],["MOM","/product/list.html?cate_no=23"],["사이즈표","/product/brand_size.html"],["공지사항","/board/free/list.html?board_no=1"]];
  function mnavBuild(){
    if (document.querySelector(".dk-mnav") || window.innerWidth > 1024) return;
    var hd = document.getElementById("header"); if (!hd) return;
    if (location.pathname.indexOf("/order/orderform") === 0 || location.pathname.indexOf("/order/order_result") === 0) return;
    if (!document.getElementById("dk-mnav-css")) { var st = document.createElement("style"); st.id = "dk-mnav-css"; st.textContent = "@media(max-width:1024px){.dk-mnav{display:flex;gap:0;overflow-x:auto;padding:6px 8px 0;scrollbar-width:none;background:#fff}.dk-mnav::-webkit-scrollbar{display:none}.dk-mnav a{flex:0 0 auto;margin:0 7px;text-decoration:none;white-space:nowrap}}@media(min-width:1025px){.dk-mnav{display:none}}"; document.head.appendChild(st); }
    var nav = document.createElement("nav"); nav.className = "dk-mnav"; nav.setAttribute("data-built", "1");
    var here = location.pathname + location.search, cur = null;
    MNAV.forEach(function(m){ var a = document.createElement("a"); a.href = m[1]; a.textContent = m[0]; if (m[2]) a.style.color = m[2]; var q = m[1].split("?")[1]; if (!cur && (q ? here.indexOf(q) >= 0 && location.pathname === m[1].split("?")[0] : location.pathname === m[1])) { cur = a; a.classList.add("dk-n"); } nav.appendChild(a); });
    hd.appendChild(nav);
    if (cur) setTimeout(function(){ try { nav.scrollLeft = Math.max(0, cur.offsetLeft - 40); } catch(e){} }, 300);
  }
  function brLinks(){
    var nav = document.querySelector(".dk-mnav");
    if (nav && !nav.querySelector("a[href*='t=brands']")) { var mom = nav.querySelector("a[href*='cate_no=23']"); var a = document.createElement("a"); a.href = "/product/coffee.html?t=brands"; a.textContent = "🏷️브랜드"; a.style.color = "#6a3fc8"; if (location.search.indexOf("t=brands") >= 0) a.classList.add("dk-n"); if (mom && mom.nextSibling) nav.insertBefore(a, mom.nextSibling); else nav.appendChild(a); }
    var bx = document.getElementById("dk-brands");
    if (bx && !document.getElementById("dk-brall")) { var hh = bx.querySelector("h2, h3, .dk-tit, strong"); var l = document.createElement("a"); l.id = "dk-brall"; l.href = "/product/coffee.html?t=brands"; l.textContent = "전체 브랜드 보기 ›"; l.style.cssText = "display:block;margin:12px auto 0;max-width:360px;text-align:center;border:1px solid #d9d0ee;border-radius:22px;padding:10px 0;font-size:14px;font-weight:600;color:#6a3fc8;text-decoration:none;background:#faf8ff"; bx.appendChild(l); }
  }
  var MNAV2_CSS = "@media(max-width:1024px){html body .dk-mnav{display:flex!important;flex-wrap:wrap!important;overflow:hidden!important;max-height:72px;padding:4px 64px 4px 10px!important;position:relative!important;top:auto!important;row-gap:0}html body .dk-mnav.dk-open{max-height:none;padding-right:10px!important}html body .dk-mnav a{flex:0 0 auto!important;margin:0 9px 0 0!important;padding:8px 0 7px!important;font-size:13.5px!important;line-height:20px!important;white-space:nowrap}html body .dk-mnav a:first-child{margin-left:0!important}.dk-mnav .dk-mmore{position:absolute;right:6px;top:4px;height:28px;padding:0 9px;border:1px solid #ddd;border-radius:14px;background:#fff;font-size:12px;color:#555;line-height:26px;cursor:pointer;z-index:2}.dk-mnav.dk-open .dk-mmore{position:static;margin:6px 0 4px}}";
  /* 2026-12-12 08:25 시온님 "상단메뉴 슬라이딩 말고 메뉴 두 줄로": 휴대폰 글자 메뉴를 옆으로 미는 대신 줄바꿈 두 줄 + 더보기 ▾ 로 나머지 펼침 */
  /* 2026-12-13 02:03 시온님 "상단 메뉴가 너무 많아": 휴대폰 글자 메뉴는 기획 메뉴(MKEEP)만 두 줄로 보이고, 분류(아우터·BABY·가격대·브랜드…)는 숨김.
     지금 보고 있는 분류면 그 칸은 보임. "전체 ▾"는 펼치지 않고 카테고리 창(bmCat)을 엶. */
  var MKEEP = [/cate_no=79\b/, /cate_no=80\b/, /cate_no=54\b/, /cate_no=55\b/, /1%2B1|1\+1/, /cate_no=75\b/, /cate_no=66\b/, /cate_no=70\b/, /cate_no=78\b/, /%EC%BB%A4%ED%94%8C%EB%A3%A9|커플룩/, /coffee\.html(\?t=exp)?$/, /%EA%B8%B0%ED%9A%8D|기획/, /cate_no=56\b/];
  function mnav2(){
    if (window.innerWidth > 1024) return;
    if (!document.getElementById("dk-mnav2")) { var st = document.createElement("style"); st.id = "dk-mnav2"; st.textContent = MNAV2_CSS + "@media(max-width:1024px){html body .dk-mnav a.dk-mx{display:none!important}}"; document.head.appendChild(st); }
    [].forEach.call(document.querySelectorAll(".dk-mnav"), function(nav){
      [].forEach.call(nav.querySelectorAll("a"), function(a){
        var h = a.getAttribute("href") || "", keep = MKEEP.some(function(r){ return r.test(h); });
        if (!keep && !a.classList.contains("dk-n")) a.classList.add("dk-mx"); else a.classList.remove("dk-mx");
      });
      nav.classList.remove("dk-open");
      /* 2026-12-19 시온님 "최상단 메뉴에 공구": 공구가 셋째 줄로 밀려 안 보여서 1+1 바로 뒤로 */
      var gg = nav.querySelector("a[href*='cate_no=75']"), one = nav.querySelector("a[href*='1%2B1'], a[href*='1+1']");
      if (gg && one && one.nextElementSibling !== gg) nav.insertBefore(gg, one.nextElementSibling);
      /* 2026-12-30 시온님 "모바일 상단에 26겨울세일 메뉴 안 보여": 공구 바로 뒤(첫 줄)로 */
      var sl = nav.querySelector("a[href*='cate_no=79']"), af = gg || one; if (sl && af && af.nextElementSibling !== sl) nav.insertBefore(sl, af.nextElementSibling);
      var cur = nav.querySelector("a.dk-n"); if (cur && cur.offsetTop > 40) nav.insertBefore(cur, nav.querySelector("a"));
      if (nav.querySelector(".dk-mmore")) return;
      var b = document.createElement("span"); b.className = "dk-mmore"; b.setAttribute("role", "button"); b.textContent = "전체 ▾";
      b.onclick = function(e){ e.preventDefault(); try { if (typeof bmCat === "function") { bmCat(); return; } } catch(x){} location.href = "/product/list.html?cate_no=54"; };
      nav.appendChild(b);
    });
  }
  function mnavMerge(){
    try { mnavBuild(); } catch(e){}
    try { brLinks(); } catch(e){}
    setTimeout(function(){ try { mnav2(); } catch(e){} }, 120);
    var nav = document.querySelector("nav.dk-mnav, .dk-mnav"), hd = document.getElementById("header");
    if (!nav || !hd || hd.contains(nav) || window.innerWidth > 1024) return;
    nav.style.setProperty("position", "static", "important");
    nav.style.setProperty("top", "auto", "important");
    hd.appendChild(nav);
  }

  // 2026-11-15: 상품 상세 '브랜드 실측표 준비 중' 칸을 브랜드 추천 사이즈표(kids/brand_size_tbl.json)로 바꿈
  /* 2026-11-18 시온님 "브랜드마다 모델 사이즈 써 있으면 상세페이지에 모델 스펙": kids/model_specs.json(도매처 모델 착용 정보에서 숫자만) → 상세 설명의 사이즈 찾기 칸 위에 MODEL SPEC 상자 */
  function modelSpec(){
    if (document.getElementById("dk-mspec")) return;
    var h = document.querySelector(".infoArea .headingArea h1, .infoArea .headingArea h2");
    var br = (((h || {}).textContent || "").trim().replace(SALE_RE, "").split(/\s+/)[0] || "").replace(/con$/i, "");
    if (!br) return;
    fetch("https://www.dagguu.com/kids/model_specs.json?d=" + new Date().toISOString().slice(0, 10)).then(function(r){ return r.json(); }).then(function(j){
      var x = (j.b || {})[br]; if (!x || !x.r || !x.r.length || document.getElementById("dk-mspec")) return;
      var e = function(v){ return String(v).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
      var hasN = x.r.some(function(r){ return r[4]; }), hasA = x.r.some(function(r){ return r[2]; });
      var td = "<td style='padding:8px 6px;border-bottom:1px solid #eee'>";
      var rows = x.r.map(function(r){ return "<tr>" + (hasN ? td + "<b>" + e(r[4] || "-") + "</b></td>" : "") + td + e(r[0]) + "</td>" + td + e(r[1] || "-") + "</td>" + (hasA ? "<td style='padding:8px 6px;border-bottom:1px solid #eee;color:#888'>" + e(r[2] || "-") + "</td>" : "") + "<td style='padding:8px 6px;border-bottom:1px solid #eee;font-weight:700'>" + e(r[3]) + "</td></tr>"; }).join("");
      var rows0 = x.r.map(function(r){ return "<tr><td style='padding:8px 6px;border-bottom:1px solid #eee'>" + e(r[0]) + "</td><td style='padding:8px 6px;border-bottom:1px solid #eee'>" + e(r[1] || "-") + "</td><td style='padding:8px 6px;border-bottom:1px solid #eee;color:#888'>" + e(r[2] || "-") + "</td><td style='padding:8px 6px;border-bottom:1px solid #eee;font-weight:700'>" + e(r[3]) + "</td></tr>"; }).join("");
      var d = document.createElement("div"); d.id = "dk-mspec";
      d.style.cssText = "max-width:640px;margin:0 auto;padding:22px 12px 6px;text-align:left;font-size:13px;line-height:1.5;color:#222";
      d.innerHTML = "<div style='font-size:11px;letter-spacing:2px;color:#999;font-weight:700'>MODEL SPEC</div><div style='font-size:16px;font-weight:800;margin:4px 0 10px'>👶 " + e(br) + " 모델 착용 사이즈 <span style='font-size:12px;font-weight:500;color:#999'>(" + e(x.s || "") + ")</span></div>" +
        "<table style='width:100%;border-collapse:collapse;text-align:center;font-size:13px'><thead><tr style='background:#f6f6f6;color:#555'>" + (hasN ? "<th style='padding:8px 6px;font-weight:600'>모델</th>" : "") + "<th style='padding:8px 6px;font-weight:600'>키</th><th style='padding:8px 6px;font-weight:600'>몸무게</th>" + (hasA ? "<th style='padding:8px 6px;font-weight:600'>나이</th>" : "") + "<th style='padding:8px 6px;font-weight:600'>착용 사이즈</th></tr></thead><tbody>" + rows + "</tbody></table>" +
        "<p style='font-size:12px;color:#999;margin:8px 0 0'>브랜드가 알려 준 모델 착용 정보예요. 상품·핏에 따라 다를 수 있어요.</p>";
      var anchor = document.getElementById("dk-btbl") || document.getElementById("dk-sizecalc");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(d, anchor);
      else { var pd = document.getElementById("prdDetail"); if (!pd) return; var c = pd.querySelector(".cont") || pd; c.insertBefore(d, c.firstChild); }
    }).catch(function(){});
  }
  function sizeTbl(){
    var tries = 0;
    (function go(){
      var box = null;
      [].forEach.call(document.querySelectorAll("#prdDetail div, .cont div"), function(d){ if (!box && !d.querySelector("div") && /실측표가 준비 중이에요|사이즈표가 준비 중이에요/.test(d.textContent)) box = d; });
      if (!box) { if (++tries < 20) setTimeout(go, 500); return; }
      var h = document.querySelector(".infoArea .headingArea h1, .infoArea .headingArea h2");
      var nm = ((h || {}).textContent || "").trim().replace(SALE_RE, ""), br = (nm.split(/\s+/)[0] || "").replace(/con$/i, "");
      if (!br) return;
      fetch("https://www.dagguu.com/kids/brand_size_tbl.json?d=" + new Date().toISOString().slice(0, 10)).then(function(r){ return r.json(); }).then(function(tb){
        var x = tb[br]; if (!x || !x.t || !x.t.length) return;
        var e = function(v){ return String(v).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
        var html = '<div id="dk-btbl" style="max-width:640px;margin:0 auto;padding:22px 12px;text-align:left;font-size:13px;line-height:1.6;color:#222">' +
          '<div style="font-size:11px;letter-spacing:.14em;color:#888;font-weight:700">BRAND SIZE</div>' +
          '<div style="font-size:17px;font-weight:700;margin:2px 0 4px">' + e(br) + ' 브랜드 추천 사이즈</div>' +
          '<div style="font-size:12px;color:#888;margin-bottom:10px">' + e(x.s || "") + ' 기준 · 브랜드에서 권하는 사이즈예요</div>' +
          x.t.map(function(t){
            return (x.t.length > 1 || t[0] !== "의류" ? '<div style="font-weight:700;margin:12px 0 6px">' + e(t[0]) + '</div>' : '') +
              '<table style="width:100%;border-collapse:collapse;font-size:12.5px;text-align:center"><tr>' +
              t[1].map(function(c){ return '<th style="background:#f3f3f3;border:1px solid #e3e3e3;padding:7px 4px;font-weight:600">' + e(c) + '</th>'; }).join("") + '</tr>' +
              t[2].map(function(r){ return '<tr>' + r.map(function(c){ return '<td style="border:1px solid #e9e9e9;padding:7px 4px">' + e(c) + '</td>'; }).join("") + '</tr>'; }).join("") + '</table>';
          }).join("") +
          '<div style="font-size:12px;color:#777;margin-top:10px">' + (x.m || []).map(function(m){ return '· ' + e(m) + '<br>'; }).join("") +
          '· 상품마다 실측이 조금씩 달라요. 고민되면 카카오톡 채널 <b>다꾸키즈</b>로 아이 키·몸무게를 알려 주세요.</div></div>';
        box.outerHTML = html;
      }).catch(function(){});
    })();
  }
  // 2026-11-15 갤럭시 흔들림: 화면을 넘기는 동안(손가락 닿음·관성 스크롤 + 0.8초)에는 타이머 글자 바꾸기·자동 넘김을 멈춤
  var dkSt = 0, dkTouch = false;
  window.addEventListener("scroll", function(){ dkSt = Date.now(); }, { passive: true });
  window.addEventListener("touchstart", function(){ dkTouch = true; dkSt = Date.now(); }, { passive: true });
  window.addEventListener("touchend", function(){ dkTouch = false; dkSt = Date.now(); }, { passive: true });
  function dkBusy(){ return dkTouch || Date.now() - dkSt < 800; }
  // 신상할인 타이머(스킨 listcard 의 data-dkend)를 넘겨받아 화면에 보이는 것만, 스크롤 멈췄을 때만 바꿈
  function ggNoGrade(){ /* 2026-12-13: 공구 상품은 회원가(가족·지인 할인)가 안 붙으니 회원가 줄을 숨김 */
    var no = curNo(); if (!no) return;
    ggLoad(function(){ if (!isGG(no)) return; [].forEach.call(document.querySelectorAll(".infoArea .dk-gpd, .infoArea .dk-gp"), function(x){ x.style.display = "none"; }); [].forEach.call(document.querySelectorAll(".infoArea [style*='line-through']"), function(x){ if (x.closest("#span_product_price_text, .price, [id*='product_price']") && !x.closest(".dk-nsd")) x.style.textDecoration = "none"; }); });
  }
  function nsTimer(){
    if (window.dkNsT) return;
    function two(n){ return (n < 10 ? "0" : "") + n; }
    function upd(){
      if (document.hidden || dkBusy()) return;
      [].forEach.call(document.querySelectorAll("[data-dkend]"), function(e){ e.setAttribute("data-dkend2", e.getAttribute("data-dkend")); e.removeAttribute("data-dkend"); });
      var vh = window.innerHeight, now = Date.now();
      /* 2026-12-12 시온님 "384일 신상할인 종료시? 빼줘": 공구 쿠폰 막기 혜택(기간할인 1년)에도 신상할인 시계가 붙어서, 4일 넘게 남은 할인은 시계를 숨김 */
      [].forEach.call(document.querySelectorAll("[data-dkend2]:not([data-dklong])"), function(e){
        if (+e.getAttribute("data-dkend2") - now < 4 * 86400000) return;
        e.setAttribute("data-dklong", "1");
        var ov = e.closest(".dk-nsov"); if (ov) { ov.style.display = "none"; return; }
        var bx = e.parentNode; if (bx && bx.closest(".dk-nsd")) bx.style.display = "none";
      });
      /* 2026-12-13 시온님 "가족은 가격무료야?": 공구 쿠폰 막기 혜택(100원 기간할인)이 "99%" 처럼 엉뚱한 할인율로 보여서, 4일 넘게 남은 할인은 할인율 글자를 숨김 */
      [].forEach.call(document.querySelectorAll("[data-dklong]"), function(e){
        var bx = e.closest(".dk-nsd") || ((e.closest("li[id^='anchorBoxId_'], li.xans-record-, .prdList > li") || {}).querySelector ? e.closest("li[id^='anchorBoxId_'], li.xans-record-, .prdList > li").querySelector("li.dk-ns") : null);
        var sp = bx && bx.querySelector("span"); if (sp && /%$/.test(sp.textContent.trim())) sp.style.display = "none";
      });
      [].forEach.call(document.querySelectorAll("[data-dkend2]"), function(e){
        var b = e.getBoundingClientRect(); if (b.bottom < -50 || b.top > vh + 50) return;
        var r = Math.max(0, Math.floor((+e.getAttribute("data-dkend2") - now) / 1000)), dd = Math.floor(r / 86400);
        var t = (dd ? dd + "일 " : "") + two(Math.floor(r % 86400 / 3600)) + ":" + two(Math.floor(r % 3600 / 60)) + ":" + two(r % 60);
        if (e.textContent !== t) e.textContent = t;
      });
    }
    window.dkNsT = setInterval(upd, 1000); upd();
  }
  // 2026-11-16 시온님 "신상할인 10%로": 스킨 목록카드 스크립트가 할인율을 "5%"로 적어 두어서, 줄그은 가격·할인가로 실제 할인율을 다시 계산해 바꿈(스킨 header 를 고치면 필요 없음)
  function nsNum(t){ return parseInt(String(t || "").replace(/[^0-9]/g, ""), 10) || 0; }
  function nsRate(){
    var fix = function(box, orig){ var sp = box.querySelectorAll("span"); if (sp.length < 2) return; var sale = nsNum(sp[1].textContent); if (!orig || !sale || sale >= orig) return; var r = Math.round((orig - sale) * 100 / orig) + "%"; if (sp[0].textContent !== r && /%$/.test(sp[0].textContent.trim())) sp[0].textContent = r; };
    [].forEach.call(document.querySelectorAll("li.dk-ns"), function(li){ var pv = li.previousElementSibling, o = 0; if (pv) [].forEach.call(pv.querySelectorAll("span"), function(x){ if (!o && /line-through/.test(x.getAttribute("style") || "")) o = nsNum(x.textContent); }); fix(li, o); });
    var d = document.querySelector(".dk-nsd"), pt = document.getElementById("span_product_price_text"); if (d && pt) fix(d, nsNum(pt.textContent));
  }
  var NSR = 0;
  function nsRateWatch(){ if (NSR) { nsRate(); return; } NSR = 1; nsRate(); var n = 0, iv = setInterval(function(){ nsRate(); if (++n > 20) clearInterval(iv); }, 1000); var t = 0; try { new MutationObserver(function(){ if (t) return; t = setTimeout(function(){ t = 0; nsRate(); }, 300); }).observe(document.body, { childList: true, subtree: true }); } catch(e){} }
  /* 친구 초대 적립금 1,000원(2026-11-16): 스킨에 박힌 "500원" 초대 문구를 화면에서 바꿈 */
  function inv1000(){ var els = document.querySelectorAll("a.dk-invite, #dk-invite, .myshop_recommender, p, span, b"); for (var i = 0; i < els.length; i++) { var el = els[i]; if (el.children.length > 3) continue; var t = el.innerHTML; if (t.indexOf("500원") < 0) continue; if (!/친구|초대|추천/.test(el.textContent + (el.parentNode ? el.parentNode.textContent : ""))) continue; var n = t.replace(/(^|[^0-9,])500원/g, function(m, a){ return a + "1,000원"; }); if (n !== t) el.innerHTML = n; } }
  /* 1초 가입 1만원 쿠폰 안내(2026-11-16 시온님, 젝시믹스 참고): 비회원에게 휴대폰 MY 탭 위 노란 말풍선 + PC 머리글 빨간 알약. 누르면 카카오 1초 가입. 쿠폰은 10만원 이상 주문에 사용(2026-12-12) */
  var JOIN10 = "/member/login.html?dkkakao=1";
  function join10(){
    if (isLogged() || !dkHome() || document.getElementById("dk-j10css")) return;
    var st = document.createElement("style"); st.id = "dk-j10css";
    st.textContent = "#dk-j10tip{position:fixed;z-index:1001;bottom:calc(64px + env(safe-area-inset-bottom));right:6px;background:#fff35c;color:#222;font-size:13px;font-weight:800;letter-spacing:-.3px;padding:7px 12px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.15);text-decoration:none;white-space:nowrap;animation:dkj10 1.6s ease-in-out infinite}#dk-j10tip:after{content:'';position:absolute;bottom:-6px;right:24px;border:6px solid transparent;border-bottom:0;border-top-color:#fff35c}#dk-j10tip small{font-size:10.5px;font-weight:600;color:#666;margin-left:4px}@keyframes dkj10{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}" +
      "#dk-j10pill{display:none!important}@media(min-width:1025px){#dk-j10pill{display:inline-flex!important;align-items:center;position:absolute;right:150px;top:50%;transform:translateY(-50%);background:#ef5a3c;color:#fff!important;font-size:13px!important;font-weight:700!important;line-height:1!important;padding:8px 14px!important;border-radius:999px;text-decoration:none;white-space:nowrap;z-index:5}}" +
      "@media(max-width:1024px){body.dk-j10 #dk-kfab{bottom:132px!important}}";
    document.head.appendChild(st);
    var tab = document.getElementById("dk-tab");
    if (tab && getComputedStyle(tab).display !== "none") { var a = document.createElement("a"); a.id = "dk-j10tip"; a.href = JOIN10; a.innerHTML = "1초 가입 시 1만원 쿠폰! <small>10만원↑</small>"; document.body.appendChild(a); document.body.classList.add("dk-j10"); }
    /* PC 알약은 메뉴 줄과 겹쳐서 뺌(2026-11-16) */
  }
  /* ㉒ 모델 코디 세트(2026-11-18 시온님 "코디 세트로 사면 할인, 한 번에 담기 — 시범으로 고유"): 다꾸 kids/coordi_sets.json
     {sets:[{id,title,photo,items:[상품번호],set_no:카페24 세트상품 번호,disc}]} — 세트상품(카페24 bundle)이 할인·옵션 고르기·장바구니를 맡음.
     세트에 든 상품 상세 구매 버튼 위에 "모델 코디 그대로 · N개 한 번에 담기 · 세트로 사면 N% 할인" 카드. */
  // 추가구성상품 이름 바꾸기(2026-11-18 시온님 "코디 상품 옵션을 상품마다 넣어주고 선택으로"): 카페24 추가구성상품 칸 제목·안내 글자만 화면에서 바꿈
  function addPrdLabel(){ // 2026-12-22 시온님 "옵션으로 넣지 말고, 이 모델이 입은 상품 보러가기 정도로만": 추가구성상품 칸(옵션 고르기)은 숨기고 상품 카드 링크만
    var box = document.querySelector(".xans-product-addproduct"); if (!box || box.getAttribute("data-dkl")) return;
    box.setAttribute("data-dkl", "1"); box.style.display = "none";
    var e = function(t){ return String(t).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); };
    var L = [].slice.call(box.querySelectorAll("ul.product > li")).map(function(li){
      var a = li.querySelector(".thumbnail a"), im = li.querySelector(".thumbnail img"), nm = li.querySelector(".name"), sp = li.querySelector(".salePrice"), pr = li.querySelector(".price");
      var price = ((sp && sp.textContent.trim()) || (pr && pr.textContent.trim()) || "").replace(/\s+/g, " ");
      return a ? { href: a.getAttribute("href"), img: im ? im.getAttribute("src") : "", name: nm ? nm.textContent.trim() : "", price: price } : null; }).filter(Boolean);
    if (!L.length || document.getElementById("dk-mwear")) return;
    var d = document.createElement("div"); d.id = "dk-mwear"; d.style.cssText = "margin:14px 0 6px;text-align:left";
    d.innerHTML = "<div style='font-size:14px;font-weight:700;color:#222;margin:0 0 8px'>👗 이 모델이 입은 상품</div><div style='display:flex;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none'>" + L.map(function(p){
      return "<a href='" + e(p.href) + "' style='flex:0 0 " + (L.length > 1 ? "84%" : "100%") + ";max-width:360px;display:flex;gap:10px;align-items:center;border:1px solid #e6e0f5;border-radius:12px;padding:8px;text-decoration:none;color:#222;background:#fff'>" +
        "<img src='" + e(p.img) + "' alt='' style='width:56px;height:56px;object-fit:cover;object-position:top;border-radius:8px;flex:0 0 auto;background:#f2f2f2'>" +
        "<span style='flex:1;min-width:0'><span style='display:block;font-size:13px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + e(p.name) + "</span>" +
        (p.price ? "<b style='display:block;font-size:13px;margin-top:2px'>" + e(p.price) + "</b>" : "") + "</span>" +
        "<span style='flex:0 0 auto;font-size:12.5px;font-weight:600;color:#6a3fc8;white-space:nowrap'>보러가기 ›</span></a>"; }).join("") + "</div>";
    box.parentNode.insertBefore(d, box.nextSibling);
    d.addEventListener("click", function(ev){ var a = ev.target.closest("a"); if (a && window.gtag) try { gtag("event", "model_wear_click", { to: a.getAttribute("href") }); } catch(x){} });
  }

  function coordiSet(){
    var no = pno(); if (!no || document.getElementById("dk-cset")) return;
    fetch("https://www.dagguu.com/kids/coordi_sets.json?d=" + new Date().toISOString().slice(0, 13)).then(function(r){ return r.json(); }).then(function(J){
      var S = (J.sets || []).filter(function(s){ return s.set_no && (s.items || []).map(String).indexOf(String(no)) >= 0; });
      if (!S.length || document.getElementById("dk-cset")) return;
      var at = document.querySelector(".infoArea .productAction") || document.querySelector("#orderFixArea"); if (!at) return;
      var e = function(t){ return String(t).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); };
      var box = document.createElement("div"); box.id = "dk-cset";
      box.style.cssText = "margin:14px 0 12px;text-align:left";
      var pc = window.innerWidth >= 768;  // PC 는 옆으로 넘기기 대신 위아래로 쌓기(2026-11-18 시온님 "PC 에서 옆으로 안 넘어가")
      box.innerHTML = "<div style='font-size:14px;font-weight:700;color:#222;margin:0 0 8px'>👗 모델 코디 그대로 사기" + (!pc && S.length > 1 ? " <span style='font-weight:400;font-size:12px;color:#888'>옆으로 넘겨 보세요 ›</span>" : "") + "</div><div style='display:flex;gap:10px;" + (pc ? "flex-direction:column" : "overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch") + "'>" + S.map(function(s){
        return "<a href='/product/detail.html?product_no=" + s.set_no + "' data-set='" + e(s.id) + "' style='scroll-snap-align:start;flex:0 0 " + (!pc && S.length > 1 ? "86%" : "auto") + ";display:flex;gap:12px;align-items:center;background:#f6f2ff;border:1px solid #e3d9ff;border-radius:14px;padding:10px;text-decoration:none;color:#222'>" +
          "<img src='" + e(s.photo) + "' alt='' style='width:78px;height:98px;object-fit:cover;object-position:top;border-radius:10px;flex:0 0 auto;background:#eee'>" +
          "<span style='display:block;min-width:0'><b style='display:block;font-size:14px;line-height:1.35'>" + e(s.title) + "</b>" +
          "<span style='display:block;font-size:12.5px;color:#666;margin-top:3px'>사진 속 " + s.items.length + "개 한 번에 담기</span>" +
          "<span style='display:inline-block;margin-top:7px;background:#6a3fc8;color:#fff;font-size:12.5px;font-weight:600;padding:6px 11px;border-radius:999px'>세트로 사면 " + (s.disc || 5) + "% 더 할인 ›</span></span></a>";
      }).join("") + "</div>";
      at.parentNode.insertBefore(box, at);
      box.addEventListener("click", function(ev){ var a = ev.target.closest("a[data-set]"); if (a && window.gtag) try { gtag("event", "coordi_set_click", { set: a.getAttribute("data-set") }); } catch(x){} });
    }).catch(function(){});
  }
  /* ㉑ 코디 상품 태그(2026-11-17 시온님 "같이 코디하기 좋은 상품, 이미지에 상품 태그 느낌으로"): 다꾸 kids/coordi_tags.json
     {상품번호:[{f:상세 사진 파일 이름, t:[{x,y(%), no:태그 상품번호}]}]} — 사진을 보고 같은 상품이 쇼핑몰에 있을 때만 손으로 정함.
     상세 사진 위에 인스타 태그 같은 말풍선(누르면 그 상품), 사진 아래 "이 사진 속 상품" 카드. 판매·진열 안 하는 상품은 안 보임. */
  function coordiTags(){
    var no = pno(); if (!no || document.getElementById("dk-ct-css")) return;
    var st = document.createElement("style"); st.id = "dk-ct-css";
    st.textContent = ".dk-ctw{position:relative;display:block;width:fit-content;max-width:100%;margin:0 auto}.dk-ctw>img{display:block;max-width:100%}.dk-ctov{position:absolute;pointer-events:none;z-index:3}.dk-ctov .dk-ct{pointer-events:auto}" +
      ".dk-ct{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:4px;background:rgba(30,20,20,.72);color:#fff!important;font-size:12.5px;font-weight:500;line-height:1;padding:8px 10px 8px 12px;border-radius:999px;text-decoration:none!important;white-space:nowrap;max-width:70%;box-shadow:0 2px 8px rgba(0,0,0,.18);z-index:2}" +
      ".dk-ct span{overflow:hidden;text-overflow:ellipsis}.dk-ct:before{content:'';position:absolute;left:50%;top:-5px;margin-left:-5px;border:5px solid transparent;border-top:0;border-bottom-color:rgba(30,20,20,.72)}" +
      ".dk-ctb{display:flex;gap:10px;overflow-x:auto;padding:10px 2px 18px;text-align:left;scrollbar-width:none}.dk-ctb::-webkit-scrollbar{display:none}.dk-ctb p{flex:0 0 100%;margin:0 0 2px;font-size:13px;font-weight:600;color:#222}" +
      ".dk-ctb a{flex:0 0 112px;text-decoration:none;color:#222}.dk-ctb a img{width:112px;aspect-ratio:4/5;object-fit:cover;object-position:top;border-radius:6px;display:block;background:#f2f2f2}.dk-ctb a span{display:block;font-size:12px;line-height:1.35;margin-top:5px;height:32px;overflow:hidden}.dk-ctb a b{display:block;font-size:13px;margin-top:2px}";
    document.head.appendChild(st);
    fetch("https://www.dagguu.com/kids/coordi_tags.json?d=" + new Date().toISOString().slice(0, 13)).then(function(r){ return r.json(); }).then(function(J){
      var L = J[no]; if (!L || !L.length) return;
      var ids = {}; L.forEach(function(e){ e.t.forEach(function(t){ ids[t.no] = 1; }); });
      return fetch("https://dagguu.cafe24api.com/api/v2/products?product_no=" + Object.keys(ids).join(",") + "&display=T&selling=T&limit=100&fields=product_no,product_name,price,list_image", { headers: { "X-Cafe24-Client-Id": CID } }).then(function(r){ return r.json(); }).then(function(j){
        var P = {}; (j.products || []).forEach(function(p){ P[p.product_no] = p; });
        function nm(p){ return String(p.product_name).replace(/^콘con /, "콘 ").replace(/\s+\d{2}(겨울|봄|여름|가을)\s.*$/, ""); }
        var tries = 0, M = {};
        L.forEach(function(e){ var tg = e.t.filter(function(t){ return P[t.no]; }); if (tg.length) M[e.f] = tg; });
        function tagsOf(img){ var s = (img.getAttribute("ec-data-src") || "") + " " + (img.getAttribute("src") || ""); for (var f in M) if (s.indexOf(f) >= 0) return M[f]; return null; }
        function tagEl(t, p){ var a = document.createElement("a"); a.className = "dk-ct"; a.href = "/product/detail.html?product_no=" + t.no; a.style.left = t.x + "%"; a.style.top = t.y + "%"; a.innerHTML = "<span></span>›"; a.firstChild.textContent = nm(p); a.onclick = function(ev){ ev.stopPropagation(); try { gtag("event", "coordi_tag_click", { from: no, to: t.no }); } catch(x){} }; return a; }
        /* 맨 위 대표 사진들(PC 큰 사진·휴대폰 사진 줄): 사진 위 같은 크기 겹침 칸, PC 큰 사진은 작은 사진을 눌러 바뀌면 태그도 바뀜 */
        function mainImg(img){
          if (img.getAttribute("data-dkct")) return; img.setAttribute("data-dkct", "1");
          var box = img.parentNode; if (getComputedStyle(box).position === "static") box.style.position = "relative";
          var ov = document.createElement("div"); ov.className = "dk-ctov"; box.appendChild(ov);
          function fit(){ ov.style.left = img.offsetLeft + "px"; ov.style.top = img.offsetTop + "px"; ov.style.width = img.offsetWidth + "px"; ov.style.height = img.offsetHeight + "px"; }
          function paint(){ ov.innerHTML = ""; var tg = tagsOf(img); if (tg) tg.forEach(function(t){ ov.appendChild(tagEl(t, P[t.no])); }); fit(); }
          paint(); img.addEventListener("load", fit);
          try { new ResizeObserver(fit).observe(img); } catch(x){ addEventListener("resize", fit); }
          try { new MutationObserver(paint).observe(img, { attributes: true, attributeFilter: ["src"] }); } catch(x){}
        }
        (function go(){
          [].forEach.call(document.querySelectorAll("img.BigImage, .xans-product-mobileimage img"), function(img){
            if (/\/big\//.test(img.getAttribute("src") || "") && (img.classList.contains("BigImage") || tagsOf(img))) mainImg(img);
          });
          [].forEach.call(document.querySelectorAll("#prdDetail img"), function(img){
            if (img.getAttribute("data-dkct")) return; var tags = tagsOf(img); if (!tags) return; img.setAttribute("data-dkct", "1");
            var w = document.createElement("span"); w.className = "dk-ctw"; img.parentNode.insertBefore(w, img); w.appendChild(img);
            tags.forEach(function(t){ w.appendChild(tagEl(t, P[t.no])); });
            var b = document.createElement("div"); b.className = "dk-ctb";
            b.innerHTML = "<p>이 사진 속 상품</p>" + tags.map(function(t){ var p = P[t.no]; return "<a href='/product/detail.html?product_no=" + t.no + "'><img src='" + p.list_image + "' alt='' loading='lazy'><span></span><b>" + Number(p.price).toLocaleString() + "원</b></a>"; }).join("");
            [].forEach.call(b.querySelectorAll("a span"), function(sp, k){ sp.textContent = nm(P[tags[k].no]); });
            w.parentNode.insertBefore(b, w.nextSibling);
          });
          if (++tries < 8) setTimeout(go, 800);
        })();
      });
    }).catch(function(){});
  }
  /* 2026-11-17 시온님 "라라노아 글씨 크기 확인하고 내 사이트도 같이": 휴대폰(1024px 이하) 글씨를 라라노아 크기로 — Pretendard, 상품명 13px·500, 할인율 12px·가격 13px·600, 정가 줄긋기 10px, 글자 메뉴 13px·500, 로고 17px */
  function laFont(){
    if (document.getElementById("dk-lafont")) return;
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"; document.head.appendChild(l);
    var st = document.createElement("style"); st.id = "dk-lafont";
    st.textContent = "@media(max-width:1024px){html body,html body input,html body button,html body select{font-family:Pretendard,-apple-system,BlinkMacSystemFont,'Noto Sans KR',sans-serif!important;letter-spacing:-.3px}" +
      "html body ul.prdList>li .description .name a span:not(.title){font-size:13px!important;font-weight:500!important;color:#555!important;line-height:1.5!important}" +
      "html body ul.prdList>li .description .spec li.dk-ns span{font-size:13px!important;font-weight:600!important}html body ul.prdList>li .description .spec li.dk-ns span:first-child{font-size:12px!important}" +
      "html body ul.prdList>li .description .spec li>span[style*='font-weight:bold']{font-size:13px!important;font-weight:600!important}html body ul.prdList>li .description .spec li>span[style*='line-through']{font-size:10px!important}" +
      "html body .dk-mnav a{font-size:13px!important;font-weight:500!important}html body .dk-mnav a.dk-n{font-weight:600!important}html body .dk-logo{font-size:17px!important}}";
    document.head.appendChild(st);
  }
  /* 2026-11-17 시온님: 네이버 검색광고 "통신판매업 신고번호 미기재" 노출제한 → 쇼핑몰 정보의 "1월예정"을 화면에서 "통신판매업 신고 면제(간이과세자)"로 (카페24 관리자 쇼핑몰 정보 칸을 고치면 이 함수는 지워도 됨) */
  function tongFix(){
    [].forEach.call(document.querySelectorAll("[data-ez-item='network_regno'] [data-ez-role='value']"), function(v){
      var n = v.firstChild; if (n && n.nodeType === 3 && /예정/.test(n.nodeValue)) n.nodeValue = "통신판매업 신고 면제(간이과세자) ";
    });
  }
  /* ---------- ㉒ 선물하기 (2026-11-20 시온님 "다꾸키즈 선물하기 넣을 수 있어? → 너가 만들어 줘 → 진행해") ----------
     상품 상세 🎁 선물하기 → (보내는 분·메시지) → 바로 구매 → 주문서 맨 위 안내 + 배송메시지 "[선물] …" 자동 → 주문 완료·주문 상세에서 선물 링크(gift_create)
     → 주는 사람이 카톡으로 보냄 → 받는 사람 /product/coffee.html?t=gift&k=열쇠 에서 이름·연락처·주소(gift_fill) → 다꾸파트너스 #/padmin 에서 배송지 바꿔 발송.
     DB = 다꾸 저장소 supabase/gifts.sql. 7일 안에 주소가 안 오면 보낸 분께 연락·원하면 취소(전액 환불). */
  var GF_SBU = "https://nytoxoupvaozgjpnmmdh.supabase.co", GF_SBK = "sb_publishable_i57GJzzp-hE1tNUaLGmMqA_Lw0jSJvD", GF_P = "#6a3fc8";
  /* 2026-11-20 시온님 "로그인하면 내가 지원했던 체험단 확인": 카페24 암호화 회원 ID(JWT, getEncryptedMemberId) → Supabase 함수 cafe24-oauth {mine}
     이 Service Key 로 검증한 뒤 그 회원 신청만 돌려줌 → 이 기기 열쇠(dk_exp_tok)에 합쳐서 어느 기기에서든 선정 결과·게시물 제출이 보임 */
  var EXS_CID = "JzTmuiBPItGvZ6KG8g3aPC";
  function expSync(cb){
    var fired = 0; function fin(L){ if (fired) return; fired = 1; try { cb(L || null); } catch(e){} }
    if (!document.querySelector("a[href*='logout']")) return fin(null);
    try { var c = JSON.parse(sessionStorage.getItem("dk_expsync") || "null"); if (c && Date.now() - c.t < 300000) return fin(c.l); } catch(e){}
    setTimeout(function(){ fin(null); }, 3500);
    function no(){ try { sessionStorage.setItem("dk_expsync", JSON.stringify({ t: Date.now(), l: null })); } catch(e){} fin(null); }
    var api = null; try { api = window.CAFE24API && CAFE24API.init({ client_id: EXS_CID }); } catch(e){}
    var fn = api && api.getEncryptedMemberId ? api : (window.CAFE24API && CAFE24API.getEncryptedMemberId ? CAFE24API : null);
    if (!fn) return fin(null);
    try {
      fn.getEncryptedMemberId(EXS_CID, function(err, res){
        var jwt = ""; (function pick(o){ if (jwt || !o) return; if (typeof o === "string") { if (/^[\w-]+\.[\w-]+\.[\w-]+$/.test(o)) jwt = o; return; } if (typeof o === "object") for (var k in o) pick(o[k]); })(res);
        if (err || !jwt) return no();
        fetch("https://nytoxoupvaozgjpnmmdh.supabase.co/functions/v1/cafe24-oauth", { method: "POST", headers: { "Content-Type": "application/json", apikey: "sb_publishable_i57GJzzp-hE1tNUaLGmMqA_Lw0jSJvD" }, body: JSON.stringify({ mine: jwt }) })
          .then(function(r){ return r.json(); }).then(function(j){
            if (!j || !j.ok) return no();
            var L = j.list || [];
            try { var tk = JSON.parse(localStorage.getItem("dk_exp_tok") || "{}") || {}, ap = JSON.parse(localStorage.getItem("dk_exp_applied") || "{}") || {};
              L.forEach(function(x){ if (x.exp_id && x.tok) { tk[x.exp_id] = x.tok; if (!ap[x.exp_id]) ap[x.exp_id] = Date.parse(x.at) || Date.now(); } });
              localStorage.setItem("dk_exp_tok", JSON.stringify(tk)); localStorage.setItem("dk_exp_applied", JSON.stringify(ap)); } catch(e){}
            try { sessionStorage.setItem("dk_expsync", JSON.stringify({ t: Date.now(), l: L })); } catch(e){}
            fin(L);
          }).catch(function(){ fin(null); });
      });
    } catch(e){ fin(null); }
  }
  function myExp(){
    if (!/myshop.index/.test(location.pathname) || document.getElementById("dk-myexp")) return;
    var my = document.getElementById("dk-my"); if (!my) { if ((myExp.n = (myExp.n || 0) + 1) < 30) setTimeout(myExp, 500); return; }
    var w = document.createElement("div"); w.id = "dk-myexp"; w.style.cssText = "max-width:720px;margin:0 auto 10px;font-family:inherit;box-sizing:border-box;border-bottom:10px solid #f4f4f6";
    w.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;padding:18px 18px 8px'><b style='font-size:16px'>📋 내 체험단 활동</b><a href='/product/coffee.html?t=exp' style='font-size:13px;color:#888;text-decoration:none'>체험단 보러가기 ›</a></div><div id='dk-myexp-l' style='padding:4px 18px 16px;font-size:13.5px;color:#999'>불러오는 중…</div>";
    my.parentNode.insertBefore(w, my.nextSibling);
    var ST = { applied: ["신청완료", "#f1f1f3", "#666"], selected: ["🎉 선정", "#ffe8ee", "#e8456b"], rejected: ["미선정", "#f1f1f3", "#999"], posted: ["✅ 게시 완료", "#e9f8ef", "#1f9d55"] };
    expSync(function(L){
      var box = document.getElementById("dk-myexp-l"); if (!box) return;
      if (!L) { box.innerHTML = "체험단 신청 내역을 불러오지 못했어요.<br><span style='color:#555'>👉 신청한 체험단 화면에서 <b>'이미 신청했어요 · 선정 결과 확인하기'</b>를 누르고 신청할 때와 같은 이름·휴대폰 번호를 넣으면 선정 결과와 <b>게시물 제출하기</b> 버튼이 보여요.</span>"; return; }
      if (!L.length) { box.innerHTML = "아직 신청한 체험단이 없어요."; return; }
      box.style.color = "#222";
      box.innerHTML = L.map(function(x){ var s = ST[x.status] || ST.applied, d = x.at ? new Date(x.at) : null;
        return "<a href='/product/coffee.html?t=exp&id=" + encodeURIComponent(x.exp_id) + "' style='display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #f0f0f0;color:#222;text-decoration:none'>" +
          "<div style='flex:1;min-width:0'><div style='font-size:14px;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + esc(x.title || x.exp_id) + "</div><div style='margin-top:3px;font-size:12px;color:#999'>" + (d ? (d.getMonth() + 1) + "." + d.getDate() + " 신청" : "") + (x.status === "selected" && !x.post_url ? " · <b style='color:#e8456b'>게시물 제출하기 ›</b>" : "") + "</div></div>" +
          "<span style='flex:0 0 auto;font-size:12px;font-weight:700;border-radius:20px;padding:5px 10px;background:" + s[1] + ";color:" + s[2] + "'>" + s[0] + "</span></a>"; }).join("");
    });
  }
  function gfRpc(fn, body){ return fetch(GF_SBU + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: GF_SBK, Authorization: "Bearer " + GF_SBK, "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function(r){ return r.ok ? r.json() : null; }); }
  function gfGet(){ try { var g = JSON.parse(sessionStorage.getItem("dk_gift") || "null"); if (g && Date.now() - g.t < 3 * 3600000) return g; } catch(e){} return null; }
  function gfEsc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /* 2026-11-20 시온님이 카카오톡 선물하기 메시지 보여줌 → 선물 링크를 카톡 카드(사진·"OO님이 선물을 보냈어요"·M월 D일까지 배송지 입력·선물 받기 버튼)로 보냄.
     카카오 JS 키 = 카페24 카카오싱크 로그인 버튼에 들어 있는 공개 키(앱 다꾸 체험단). 안 되면 휴대폰 공유 창. */
  var GF_KJS = "5774de363afe361d50d802a13daf2960";
  /* 선물 카드 6종(2026-11-20 시온님 "카드 선택·메시지") — 그림은 kids/gift/<k>.svg·png (scripts/cards/gift_cards.py) */
  var GF_IMG = "https://www.dagguu.com/kids/gift/";
  var GF_CARDS = [["basic","기본","#f7f4fd","선물이 도착했어요 💜"],["birth","출산 축하","#f6cfe1","출산 축하해요! 몸조리 잘하고 OO이랑 행복하게 💕"],["bday","생일 축하","#ffe08a","생일 축하해! 오늘 하루 제일 행복하길 🎂"],["thanks","고마워요","#cdeedc","늘 고마워요. 작은 마음 담아 보내요 💐"],["love","사랑해요","#e3d5fb","사랑해요 💜 따뜻하게 입어요"],["cheer","응원해요","#cfe6fb","항상 응원해! 힘내 ✨"]];
  function gfCard(k){ for (var i = 0; i < GF_CARDS.length; i++) if (GF_CARDS[i][0] === k) return GF_CARDS[i]; return GF_CARDS[0]; }
  function gfDue(){ var d = new Date(Date.now() + 9 * 3600e3 + 7 * 864e5); return String(d.getUTCFullYear()) + ("0" + (d.getUTCMonth() + 1)).slice(-2) + ("0" + d.getUTCDate()).slice(-2); }
  function gfDueTxt(s){ var m = /^(\d{4})(\d{2})(\d{2})$/.exec(s || ""); return m ? (+m[2]) + "월 " + (+m[3]) + "일" : ""; }
  function gfKakao(o, fb){
    function go(){ try { var K = window.Kakao; if (!K.isInitialized()) K.init(GF_KJS); var S = K.Share || K.Link;
        var tpl = { objectType: "feed", content: { title: o.title, description: o.desc, imageUrl: o.img, imageWidth: 800, imageHeight: 800, link: { mobileWebUrl: o.url, webUrl: o.url } }, buttons: [{ title: o.btn || "선물 받기", link: { mobileWebUrl: o.url, webUrl: o.url } }] };
        /* 카톡 선물하기처럼 상품 줄(이름 + 오른쪽 작은 사진) */
        if (o.pname) tpl.itemContent = { titleImageText: String(o.pname).slice(0, 40), titleImageCategory: "다꾸키즈", titleImageUrl: o.pimg || o.img };
        S.sendDefault(tpl);
      } catch(e){ fb(); } }
    if (window.Kakao && (Kakao.Share || Kakao.Link)) return go();
    var sc = document.createElement("script"); sc.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js"; sc.crossOrigin = "anonymous";
    sc.onload = go; sc.onerror = fb; document.head.appendChild(sc);
  }
  function gfImg(pno){ if (!pno) return Promise.resolve(""); return fetch("https://dagguu.cafe24api.com/api/v2/products?product_no=" + pno + "&fields=product_no,product_name,list_image,detail_image", { headers: { "X-Cafe24-Client-Id": "JzTmuiBPItGvZ6KG8g3aPC" } }).then(function(r){ return r.json(); }).then(function(j){ var pr = (j.products || [])[0] || {}; return pr.detail_image || pr.list_image || ""; }).catch(function(){ return ""; }); }
  var GF_MEMO = "[선물] 받는 분 주소 대기 · 선물 링크로 받은 주소로 보내 주세요";
  function giftBtn(){
    if (document.getElementById("dk-giftbtn")) return;
    var buy = null; [].forEach.call(document.querySelectorAll(".infoArea .productAction a, .infoArea .productAction button, #orderFixArea a, #orderFixArea button"), function(a){ if (!buy && /바로\s*구매|BUY IT NOW/i.test(a.textContent || "") && a.offsetParent) buy = a; });
    if (!buy) return;
    var box = buy.closest(".productAction") || buy.parentNode;
    var b = document.createElement("a"); b.id = "dk-giftbtn"; b.href = "#none";
    b.style.cssText = "display:flex;align-items:center;justify-content:center;gap:6px;margin:10px 0 0;height:50px;border:1.5px solid " + GF_P + ";border-radius:10px;background:#fff;color:" + GF_P + ";font-size:16px;font-weight:700;text-decoration:none";
    b.innerHTML = "🎁 선물하기 <small style='font-weight:500;font-size:12.5px;color:#8a6fd0'>주소 몰라도 OK</small>";
    box.parentNode.insertBefore(b, box.nextSibling);
    b.onclick = function(e){ e.preventDefault(); giftSheet(buy); };
  }
  function giftSheet(buy){
    var old = document.getElementById("dk-giftsh"); if (old) old.parentNode.removeChild(old);
    var me = ""; try { me = (JSON.parse(sessionStorage.getItem("dk_me") || "null") || {}).name || ""; } catch(e){}
    var pno = window.iProductNo || (location.search.match(/product_no=([0-9]+)/) || [])[1] || (location.pathname.match(/\/product\/[^\/]+\/([0-9]+)/) || [])[1] || "";
    var pname = ((document.querySelector(".infoArea .headingArea h2, .infoArea h2, .infoArea h3") || {}).textContent || document.title.replace(/ - 다꾸키즈.*$/, "")).trim().slice(0, 100);
    var w = document.createElement("div"); w.id = "dk-giftsh";
    w.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center";
    w.innerHTML = "<div style='width:100%;max-width:520px;background:#fff;border-radius:18px 18px 0 0;padding:22px 20px calc(18px + env(safe-area-inset-bottom));max-height:88vh;overflow:auto;font-size:14.5px;color:#222'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center'><b style='font-size:19px'>🎁 선물하기</b><a href='#none' id='gf-x' style='font-size:24px;color:#999;text-decoration:none'>✕</a></div>" +
      "<div id='gf-who' style='display:flex;gap:6px;margin:12px 0 0;padding:4px;background:#f3f0fa;border-radius:12px'><a href='#none' data-w='f' style='flex:1;text-align:center;padding:9px 0;border-radius:9px;background:#fff;color:#222;font-weight:800;text-decoration:none;box-shadow:0 1px 3px rgba(0,0,0,.08)'>🎁 친구에게</a><a href='#none' data-w='m' style='flex:1;text-align:center;padding:9px 0;border-radius:9px;color:#888;font-weight:600;text-decoration:none'>💝 나에게</a></div>" +
      "<p id='gf-desc' style='margin:10px 0 14px;color:#666;line-height:1.6'>받는 분 주소를 몰라도 괜찮아요. 결제 뒤 <b>선물 링크</b>를 카톡으로 보내면, 받는 분이 주소를 직접 넣어요.</p>" +
      "<div id='gf-snw'><label style='display:block;font-weight:700;margin:0 0 6px'>보내는 분 이름 <span style='color:" + GF_P + "'>*</span></label><input id='gf-sn' maxlength='20' value='" + gfEsc(me) + "' placeholder='받는 분께 보일 이름' style='width:100%;height:46px;border:1px solid #ddd;border-radius:8px;padding:0 12px;font-size:16px;box-sizing:border-box'>" +
      "</div>" +
      "<label style='display:block;font-weight:700;margin:14px 0 8px'>카드 고르기</label><div id='gf-cards' style='display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch'>" +
        GF_CARDS.map(function(c, i){ return "<a href='#none' data-c='" + c[0] + "' style='flex:0 0 84px;text-align:center;text-decoration:none;color:#444;font-size:12.5px'><img src='" + GF_IMG + c[0] + ".svg' alt='' style='display:block;width:84px;height:84px;border-radius:12px;box-sizing:border-box;border:3px solid " + (i ? "transparent" : GF_P) + "'><span style='display:block;margin-top:4px;font-weight:" + (i ? 500 : 800) + "'>" + c[1] + "</span></a>"; }).join("") + "</div>" +
      "<label style='display:block;font-weight:700;margin:14px 0 6px'>선물 메시지 <span style='color:#999;font-weight:400'>(선택 · 200자)</span></label><textarea id='gf-msg' maxlength='200' placeholder='" + GF_CARDS[0][3] + "' style='width:100%;height:84px;border:1px solid #ddd;border-radius:8px;padding:10px 12px;font-size:16px;box-sizing:border-box'></textarea>" +
      "<div style='text-align:right;font-size:12px;color:#999;margin-top:2px'><a href='#none' id='gf-ex' style='color:" + GF_P + "'>예시 문구 넣기</a> · <span id='gf-cnt'>0</span>/200</div>" +
      "<ul id='gf-info' style='margin:14px 0 0;padding:12px 14px 12px 30px;background:#f7f4fd;border-radius:10px;color:#555;font-size:13px;line-height:1.75'><li>옵션(색상·사이즈)을 고른 뒤 주문해 주세요.</li><li>주문서에서 <b>받는 분이 입력</b> 또는 <b>내가 대신 입력</b>을 고를 수 있어요.</li><li>결제를 마치면 나오는 <b>선물 링크</b>를 받는 분께 보내 주세요. (마이쇼핑 주문 상세에서도 다시 볼 수 있어요)</li><li>7일 안에 받는 분 주소가 들어오지 않으면 연락드리고, 원하시면 주문을 취소하고 전액 환불해 드려요.</li></ul>" +
      "<a href='#none' id='gf-go' style='display:block;margin:16px 0 0;height:52px;line-height:52px;border-radius:26px;background:" + GF_P + ";color:#fff;text-align:center;font-size:17px;font-weight:700;text-decoration:none'>선물 주문하기</a></div>";
    document.body.appendChild(w);
    function close(){ if (w.parentNode) w.parentNode.removeChild(w); }
    w.onclick = function(e){ if (e.target === w) close(); };
    document.getElementById("gf-x").onclick = function(e){ e.preventDefault(); close(); };
    var gfInfo0 = document.getElementById("gf-info").innerHTML, gfDesc0 = document.getElementById("gf-desc").innerHTML;
    [].forEach.call(w.querySelectorAll("#gf-who a"), function(a){ a.onclick = function(e){ e.preventDefault(); var me2 = a.getAttribute("data-w") === "m";
      w.setAttribute("data-self", me2 ? "1" : "0");
      [].forEach.call(w.querySelectorAll("#gf-who a"), function(b){ var on = b === a; b.style.background = on ? "#fff" : "transparent"; b.style.color = on ? "#222" : "#888"; b.style.fontWeight = on ? 800 : 600; b.style.boxShadow = on ? "0 1px 3px rgba(0,0,0,.08)" : "none"; });
      document.getElementById("gf-snw").style.display = me2 ? "none" : "";
      document.getElementById("gf-desc").innerHTML = me2 ? "수고한 나에게 주는 선물이에요. 고른 카드와 메시지가 <b>주문 완료 화면</b>에 담기고, 상품은 <b>내 배송지</b>로 보내 드려요." : gfDesc0;
      document.getElementById("gf-info").innerHTML = me2 ? "<li>옵션(색상·사이즈)을 고른 뒤 주문해 주세요.</li><li>주문서 배송지는 평소처럼 <b>내 주소</b>로 두시면 돼요.</li><li>카드·메시지는 주문 배송 메시지에 함께 남아요.</li>" : gfInfo0;
      document.getElementById("gf-go").textContent = me2 ? "나에게 선물 주문하기" : "선물 주문하기";
      if (me2 && !ta.value) ta.placeholder = "오늘도 수고했어, 나 💜"; else ta.placeholder = gfCard(card)[3]; }; });
    var card = "basic", ta = document.getElementById("gf-msg");
    [].forEach.call(w.querySelectorAll("#gf-cards a"), function(a){ a.onclick = function(e){ e.preventDefault(); card = a.getAttribute("data-c");
      [].forEach.call(w.querySelectorAll("#gf-cards a"), function(b){ var on = b === a; b.querySelector("img").style.borderColor = on ? GF_P : "transparent"; b.querySelector("span").style.fontWeight = on ? 800 : 500; });
      ta.placeholder = gfCard(card)[3]; }; });
    ta.oninput = function(){ document.getElementById("gf-cnt").textContent = ta.value.length; };
    document.getElementById("gf-ex").onclick = function(e){ e.preventDefault(); ta.value = gfCard(card)[3]; ta.oninput(); ta.focus(); };
    document.getElementById("gf-go").onclick = function(e){
      e.preventDefault();
      var self = w.getAttribute("data-self") === "1";
      var sn = document.getElementById("gf-sn").value.trim(); if (!sn && !self) { alert("보내는 분 이름을 입력해 주세요."); return; }
      try { sessionStorage.setItem("dk_gift", JSON.stringify({ pno: pno, pname: pname, sender: sn, msg: document.getElementById("gf-msg").value.trim(), card: card, self: self ? 1 : 0, t: Date.now() })); } catch(e2){}
      try { gtag("event", "gift_start", { pno: pno }); } catch(e3){}
      close(); buy.click();
    };
  }
  /* 2026-11-20 시온님 "선물하기에 배송지가 내 꺼로 되어 있는데": 주문서에서 두 가지 고르기 —
     ① 받는 분 주소를 알면 배송지 "직접입력"에 받는 분 정보 → 그 주소로 바로 발송(선물 링크 없음)
     ② 모르면 내 주소 그대로 결제 → 결제 뒤 선물 링크를 보내면 받는 분이 주소 입력. 카페24 주문서는 레이아웃을 안 써서 스킨 orderform.html 에 kidfit 을 따로 붙임. */
  var GF_MEMO2 = "[선물] 받는 분 주소로 바로 보내 주세요";
  function gfSetMemo(txt){
    var sel = document.getElementById("omessage_select"), m = document.getElementById("omessage") || document.querySelector("textarea[name='omessage']");
    if (sel && [].some.call(sel.options, function(o){ return o.value === "oMessage-input"; })) { sel.value = "oMessage-input"; try { sel.dispatchEvent(new Event("change", { bubbles: true })); } catch(e){} try { if (window.jQuery) jQuery(sel).trigger("change"); } catch(e){} }
    if (!m) return;
    var w = m.closest(".ec-shippingInfo-omessageInput"); if (w) w.style.display = "";
    var v = m.value.replace(/^\[선물\][^/]*(\/ )?/, "");
    m.value = txt ? txt + (v ? " / " + v : "") : v;
    try { m.dispatchEvent(new Event("input", { bubbles: true })); m.dispatchEvent(new Event("change", { bubbles: true })); } catch(e){}
  }
  function giftOrderForm(){
    if (location.pathname.indexOf("/order/orderform") !== 0) return;
    var g = gfGet(); if (!g) return;
    if (document.getElementById("dk-giftof")) return;
    if (g.self) { /* 2026-11-20 시온님 "나에게 선물하기": 배송지는 내 주소 그대로, 배송 메시지에 카드·메시지만 남김 */
      var h0 = [].filter.call(document.querySelectorAll("h2, h3"), function(e){ return e.textContent.trim() === "배송지"; })[0];
      var sec0 = h0 && (h0.closest(".ec-base-fold") || h0.parentNode);
      var d0 = document.createElement("div"); d0.id = "dk-giftof";
      d0.style.cssText = "margin:0 0 12px;padding:16px;border-radius:14px;background:#fff;font-size:14px;line-height:1.6;color:#333;display:flex;gap:12px;align-items:center";
      d0.innerHTML = "<img src='" + GF_IMG + (g.card || "basic") + ".png' alt='' style='width:64px;height:64px;border-radius:10px;flex:0 0 64px'><div><b style='font-size:16px'>💝 나에게 주는 선물이에요</b><br><span style='color:#777;font-size:13px'>배송지는 평소처럼 내 주소로 두시면 돼요.</span> <a href='#none' id='gf-no' style='color:#aaa;font-size:12px'>선물 아니에요</a></div>";
      if (sec0 && sec0.parentNode) sec0.parentNode.insertBefore(d0, sec0); else document.body.insertBefore(d0, document.body.firstChild);
      gfSetMemo(("[나에게 선물] " + gfCard(g.card)[1] + " 카드" + (g.msg ? " · " + g.msg : "")).slice(0, 180));
      document.getElementById("gf-no").onclick = function(e){ e.preventDefault(); try { sessionStorage.removeItem("dk_gift"); } catch(e2){} d0.parentNode.removeChild(d0); gfSetMemo(""); };
      return;
    }
    /* 2026-11-20 10:34 시온님이 카카오톡 선물하기 화면 보여주며 "배송지 부분이 이렇게": 선물 배송지 입력 — ● 선물 받는 분이 입력할 거예요(배송지 칸 접힘, 내 최근 배송지는 임시) / ○ 내가 대신 입력할 거예요(직접입력 + [필수] 개인정보 제3자 제공 동의) */
    var h = [].filter.call(document.querySelectorAll("h2, h3"), function(e){ return e.textContent.trim() === "배송지"; })[0];
    var sec = h && (h.closest(".ec-base-fold") || h.parentNode);
    var host = sec && sec.parentNode ? sec : (document.querySelector("#contents") || document.body.firstElementChild);
    if (!document.getElementById("dk-giftof-css")) { var st = document.createElement("style"); st.id = "dk-giftof-css";
      st.textContent = "#dk-giftof{margin:0 0 12px;padding:18px 16px;border-radius:14px;background:#fff;font-size:14px;line-height:1.6;color:#222}#dk-giftof .gt{font-size:17px;font-weight:800;margin-bottom:12px}#dk-giftof .gs{font-size:12.5px;color:#888;font-weight:500;margin-left:6px}#dk-giftof .gr{display:flex;align-items:flex-start;gap:10px;padding:10px 0;cursor:pointer}#dk-giftof .gr i{flex:0 0 22px;width:22px;height:22px;border-radius:50%;border:2px solid #c8c8c8;box-sizing:border-box;margin-top:1px;position:relative}#dk-giftof .gr.on i{border-color:" + GF_P + ";background:" + GF_P + "}#dk-giftof .gr.on i:after{content:'';position:absolute;left:5px;top:5px;width:8px;height:8px;border-radius:50%;background:#fff}#dk-giftof .gr b{font-size:15.5px;font-weight:600}#dk-giftof .gd{margin:0 0 4px 32px;font-size:12.5px;color:#888}#dk-giftof .gc{display:flex;gap:8px;align-items:center;margin:6px 0 0 32px;font-size:13px;color:#555;cursor:pointer}#dk-giftof .gc input{width:18px;height:18px;accent-color:" + GF_P + "}#dk-giftof .gc a{color:#2f6fe4;text-decoration:underline}#dk-giftof .gm{margin-top:10px;padding:10px 12px;border-radius:10px;background:#f7f4fd;font-size:12.5px;color:#555}#dk-giftof .gp{display:none;margin:8px 0 0 32px;padding:10px 12px;border-radius:8px;background:#f6f6f6;font-size:12px;color:#666;line-height:1.6}" + "/* 주문 정보 확인 창: 받는 분이 입력하는 선물이면 내 임시 배송지를 감춤(2026-11-20 시온님) */html.dk-gwait #ec-shop-confirm-shippingInfo .contents{display:none!important}html.dk-gwait #ec-shop-confirm-shippingInfo .title:after{content:'🎁 선물 받는 분이 선물 링크에서 직접 주소를 넣어요';display:block;margin-top:8px;font-size:14px;font-weight:500;color:#555}";
      document.head.appendChild(st); }
    var d = document.createElement("div"); d.id = "dk-giftof";
    d.innerHTML = "<div class='gt'>🎁 선물 배송지 입력<span class='gs'>보내는 분: " + gfEsc(g.sender) + "</span></div>" +
      "<div class='gr' id='gf-r1'><i></i><div><b>선물 받는 분이 입력할 거예요</b></div></div>" +
      "<div class='gd'>결제 뒤 나오는 선물 링크를 카톡으로 보내면, 받는 분이 직접 주소를 넣어요.</div>" +
      "<div class='gr' id='gf-r2'><i></i><div><b>내가 받는 분 대신 입력할 거예요</b></div></div>" +
      "<label class='gc' id='gf-c2'><input type='checkbox' id='gf-agree'><span>입력한 받는 분 정보를 배송에 쓰는 것에 동의해요. <a href='#none' id='gf-pv'>[필수] 개인정보 이용 및 제3자 제공 동의</a></span></label>" +
      "<div class='gp' id='gf-pvt'>받는 분 이름·연락처·주소는 상품 배송을 위해 다꾸키즈(플랜비)와 택배사·상품 공급처에 전달되며, 배송 완료 후 관계 법령에 따른 기간 동안 보관 후 파기해요. 받는 분께 정보 제공 사실을 미리 알려 주세요.</div>" +
      "<div class='gm' id='gf-msg'></div>" +
      "<small style='display:block;margin-top:8px;color:#aaa;font-size:12px'><a href='#none' id='gf-no' style='color:#aaa'>선물 아니에요</a></small>";
    if (host && host.parentNode) host.parentNode.insertBefore(d, host); else document.body.insertBefore(d, document.body.firstChild);
    function save(){ try { sessionStorage.setItem("dk_gift", JSON.stringify(g)); } catch(e){} }
    function tab(t){ var x = [].filter.call(document.querySelectorAll("a, li, button, label"), function(e){ return e.textContent.trim() === t; })[0]; if (x) { try { x.click(); } catch(e){} } }
    var hasRecent = [].some.call(document.querySelectorAll("a, li, button, label"), function(e){ return e.textContent.trim() === "최근 배송지" && e.offsetParent; });
    var GF_TMP = { z: "16108", a1: "경기 의왕시 광진말로 54 스마트시티퀀텀", a2: "(선물 받는 분 주소 대기)" };
    function gfTmpAddr(on){
      var $ = function(i){ return document.getElementById(i); };
      function setv(e, v){ if (!e) return; e.value = v; try { e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); } catch(x){} }
      var rn = $("rname"), rz = $("rzipcode1"), r1 = $("raddr1"), r2 = $("raddr2"), rp = $("rphone2_");
      if (on) {
        var on2 = $("oname"), op = $("ophone2_");
        if (rn && !rn.value) { setv(rn, (on2 && on2.value) || "선물 받는 분"); rn.dataset.dkt = 1; }
        if (rz && !rz.value) { setv(rz, GF_TMP.z); setv(r1, GF_TMP.a1); setv(r2, GF_TMP.a2); rz.dataset.dkt = 1; }
        if (rp && !rp.value && op && op.value) { setv(rp, op.value); rp.dataset.dkt = 1; }
        /* 주문자 이름·연락처는 결제하기 직전에 다시 복사(나중에 적는 경우) */
        if (!gfTmpAddr.b) { gfTmpAddr.b = 1; document.addEventListener("click", function(e){
          if (!document.documentElement.classList.contains("dk-gwait") || hasRecent) return;
          var b = e.target.closest && e.target.closest("button, a, input[type=button], input[type=submit]"); if (!b || !/결제하기/.test(b.textContent || b.value || "")) return;
          var on3 = $("oname"), op3 = $("ophone2_");
          if (rn && rn.dataset.dkt && on3 && on3.value) setv(rn, on3.value);
          if (rp && (rp.dataset.dkt || !rp.value) && op3 && op3.value) { setv(rp, op3.value); rp.dataset.dkt = 1; }
          if (rz && !rz.value) { setv(rz, GF_TMP.z); setv(r1, GF_TMP.a1); setv(r2, GF_TMP.a2); rz.dataset.dkt = 1; }
        }, true); }
      } else {
        [rn, rp].forEach(function(e){ if (e && e.dataset.dkt) { setv(e, ""); delete e.dataset.dkt; } });
        if (rz && rz.dataset.dkt) { setv(rz, ""); setv(r1, ""); setv(r2, ""); delete rz.dataset.dkt; }
      }
    }
    function pick(direct){
      document.getElementById("gf-r1").className = "gr" + (direct ? "" : " on");
      document.getElementById("gf-r2").className = "gr" + (direct ? " on" : "");
      document.getElementById("gf-c2").style.display = direct ? "flex" : "none";
      if (direct) { g.direct = 1; gfSetMemo(GF_MEMO2); gfTmpAddr(0); if (sec) sec.style.display = ""; tab("직접입력");
        document.getElementById("gf-msg").innerHTML = "아래 <b>배송지 · 직접입력</b>에 받는 분 이름·연락처·주소를 넣어 주세요. 그 주소로 바로 보내 드려요."; }
      else if (!hasRecent) { delete g.direct; gfSetMemo(GF_MEMO); gfTmpAddr(1); if (sec) sec.style.display = "none";
        /* 비회원·처음 주문은 최근 배송지가 없음 → 2026-11-20 시온님 "주소 남기는 창 없애줘": 배송지 칸을 숨기고, 결제가 되도록 주문자 이름·연락처 + 다꾸키즈 사업장 주소를 임시로 넣음(받는 분이 주소를 넣으면 그 주소로 바꿔 보냄) */
        document.getElementById("gf-msg").innerHTML = "배송지는 따로 안 넣으셔도 돼요. 결제 뒤 나오는 선물 링크를 보내면 받는 분이 직접 주소를 넣고, 그 주소로 보내 드려요. 7일 안에 주소가 안 들어오면 연락드려요."; }
      else { delete g.direct; gfSetMemo(GF_MEMO); tab("최근 배송지"); if (sec) sec.style.display = "none";
        document.getElementById("gf-msg").innerHTML = "주문서의 배송지 칸은 결제를 위해 <b>내 최근 배송지</b>로 임시로 두고, 받는 분이 주소를 넣으면 그 주소로 바꿔서 보내 드려요. 7일 안에 주소가 안 들어오면 연락드려요. <a href='#none' id='gf-show' style='color:" + GF_P + "'>임시 배송지 보기</a>";
        var sh = document.getElementById("gf-show"); if (sh) sh.onclick = function(e){ e.preventDefault(); if (sec) { sec.style.display = ""; try { sec.scrollIntoView({ behavior: "smooth", block: "start" }); } catch(e2){} } }; }
      try { document.documentElement.classList.toggle("dk-gwait", !direct); } catch(e){}
      g.t = Date.now(); save();
    }
    document.getElementById("gf-r1").onclick = function(){ pick(0); };
    document.getElementById("gf-r2").onclick = function(){ pick(1); };
    document.getElementById("gf-pv").onclick = function(e){ e.preventDefault(); var t = document.getElementById("gf-pvt"); t.style.display = t.style.display === "block" ? "none" : "block"; };
    document.getElementById("gf-no").onclick = function(e){ e.preventDefault(); try { sessionStorage.removeItem("dk_gift"); } catch(e2){} gfTmpAddr(0); if (sec) sec.style.display = ""; try { document.documentElement.classList.remove("dk-gwait"); } catch(e3){} d.parentNode.removeChild(d); gfSetMemo(""); };
    /* 대신 입력인데 동의 안 했으면 결제 막기 */
    document.addEventListener("click", function(e){
      if (!document.getElementById("dk-giftof") || !g.direct) return;
      var b = e.target.closest && e.target.closest("button, a, input[type=button], input[type=submit]"); if (!b) return;
      if (!/결제하기/.test(b.textContent || b.value || "")) return;
      if (!document.getElementById("gf-agree").checked) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); alert("받는 분 정보 제3자 제공 동의에 체크해 주세요."); try { d.scrollIntoView({ behavior: "smooth", block: "center" }); } catch(e2){} }
    }, true);
    pick(g.direct ? 1 : 0);
  }
  function giftLinkBox(orderId, anchor, g){
    if (!orderId || document.getElementById("dk-giftlink")) return;
    var d = document.createElement("div"); d.id = "dk-giftlink";
    d.style.cssText = "margin:14px auto;width:calc(100% - 24px);max-width:520px;box-sizing:border-box;padding:18px 16px;border-radius:14px;background:#f7f4fd;border:1.5px solid " + GF_P + ";font-size:14px;line-height:1.7;color:#333;text-align:center";
    d.innerHTML = "<b style='font-size:17px'>🎁 선물 링크를 만드는 중…</b>";
    anchor.parentNode.insertBefore(d, anchor);
    gfRpc("gift_create", { p: { order: orderId, pno: g && g.pno || "", pname: g && g.pname || "", sender: g && g.sender || "", msg: g && g.msg || "" } }).then(function(res){
      var m = /^ok:([0-9a-f]{16})$/.exec(String(res || ""));
      if (!m) { d.innerHTML = "<b>선물 링크를 만들지 못했어요.</b><br>카카오톡 채널로 주문번호를 알려 주시면 바로 만들어 드릴게요. <a href='https://pf.kakao.com/_xhihNX/chat' style='color:" + GF_P + "'>문의하기 ›</a>"; return; }
      try { sessionStorage.removeItem("dk_gift"); var L = JSON.parse(localStorage.getItem("dk_gifts") || "{}") || {}; L[orderId] = m[1]; localStorage.setItem("dk_gifts", JSON.stringify(L)); } catch(e){}
      var due = gfDue(), url = "https://www.dagguu.com/kids/g/" + ((g && g.card) || "basic") + ".html?k=" + m[1] + "&d=" + due, img = GF_IMG + ((g && g.card) || "basic") + ".png", pimg = "";
      /* 카톡 카드 버튼은 카카오 앱에 등록된 도메인(dagguukids.com)만 열림 — 받는 화면으로 바로 */
      var kurl = "https://dagguukids.com/product/coffee.html?t=gift&k=" + m[1] + "&d=" + due + "&c=" + ((g && g.card) || "basic");
      gfImg(g && g.pno).then(function(u){ pimg = u; });
      var who = (g && g.sender) ? g.sender + "님이" : "";
      var txt = (who ? who + " " : "") + "다꾸키즈 선물을 보냈어요 🎁\n받을 주소를 알려 주세요 👉 " + url;
      d.innerHTML = "<b style='font-size:17px'>🎁 이제 선물 링크를 보내 주세요</b><br><span style='color:#666'>받는 분이 링크에서 주소를 넣으면 그 주소로 보내 드려요.</span>" +
        "<div style='margin:12px 0;padding:10px;background:#fff;border:1px solid #e3d8fa;border-radius:8px;font-size:13px;word-break:break-all;color:#555'>" + gfEsc(url) + "</div>" +
        "<a href='#none' id='gf-share' style='display:block;height:50px;line-height:50px;border-radius:25px;background:#fee500;color:#222;font-weight:700;font-size:16px;text-decoration:none'>💬 카카오톡으로 보내기</a>" +
        "<a href='#none' id='gf-copy' style='display:block;margin-top:8px;height:46px;line-height:46px;border-radius:23px;background:#fff;border:1px solid " + GF_P + ";color:" + GF_P + ";font-weight:700;font-size:15px;text-decoration:none'>링크 복사하기</a>" +
        "<small style='display:block;margin-top:10px;color:#999'>받는 분은 " + gfDueTxt(due) + "까지 주소를 넣으면 돼요. 안 들어오면 연락드려요. 이 링크는 마이쇼핑 › 주문 상세에서도 다시 볼 수 있어요.</small>";
      function copy(){ try { navigator.clipboard.writeText(txt).then(function(){ alert("링크를 복사했어요. 카톡 대화창에 붙여 넣어 보내 주세요."); }); } catch(e){ prompt("아래 내용을 복사해 주세요", txt); } }
      document.getElementById("gf-share").onclick = function(e){ e.preventDefault(); try { gtag("event", "gift_share"); } catch(e2){} function fb(){ if (navigator.share) navigator.share({ title: "다꾸키즈 선물", text: txt }).catch(function(){}); else copy(); }
        gfKakao({ title: (who ? who + " " : "") + "선물을 보냈어요. 🎁", desc: gfDueTxt(due) + "까지 배송지를 입력해 주세요.\n입력하지 않으면 선물이 취소될 수 있어요.", img: img, url: kurl, pname: (g && g.pname) || "다꾸키즈 선물", pimg: pimg }, fb); };
      document.getElementById("gf-copy").onclick = function(e){ e.preventDefault(); copy(); };
    }).catch(function(){ d.innerHTML = "<b>선물 링크를 만들지 못했어요.</b> 잠시 뒤 새로고침해 주세요."; });
  }
  function giftAfter(){
    var p = location.pathname;
    if (p.indexOf("/order/order_result") === 0) {
      var g = gfGet(); if (!g) return;
      var o = (document.getElementById("dkpt-order") || {}).getAttribute ? document.getElementById("dkpt-order").getAttribute("data-o") : "";
      if (!o) { var mm = (document.body.innerText || "").match(/주문번호\s*:?\s*([0-9]{8}-[0-9]{7})/); o = mm && mm[1]; }
      var an = document.querySelector(".xans-order-result, #contents > *") || document.body.firstChild;
      if (o && an && g.self) { if (!document.getElementById("dk-giftlink")) { var ds = document.createElement("div"); ds.id = "dk-giftlink"; var cc = gfCard(g.card);
          ds.style.cssText = "margin:14px auto;width:calc(100% - 24px);max-width:460px;border-radius:16px;overflow:hidden;background:" + cc[2] + ";text-align:center";
          ds.innerHTML = "<img src='" + GF_IMG + cc[0] + ".png' alt='' style='display:block;width:100%'>" + (g.msg ? "<div style='margin:0 16px;padding:14px;background:rgba(255,255,255,.75);border-radius:12px;font-size:17px;font-weight:700;color:#333;line-height:1.6;white-space:pre-line'>" + gfEsc(g.msg) + "</div>" : "") + "<div style='padding:14px 16px 6px;font-size:14px;color:#555'>💝 나에게 주는 선물이 주문됐어요. 내 배송지로 보내 드릴게요.</div>" +
            "<a href='#none' id='gf-selfk' style='display:block;margin:6px 16px 18px;height:48px;line-height:48px;border-radius:24px;background:#fee500;color:#222;font-weight:700;font-size:15px;text-decoration:none'>💬 나에게 카톡으로 보내기</a>";
          an.parentNode.insertBefore(ds, an);
          /* 2026-11-20 시온님 "나에게 선물은 카톡 보내기가 없어서 확인을 못했어" → 카톡 카드로 '나와의 채팅'에 보관 */
          (function(gg, oid){ var u = "https://dagguukids.com/myshop/order/list.html";
            document.getElementById("gf-selfk").onclick = function(e){ e.preventDefault(); try { gtag("event", "gift_self_share"); } catch(e2){}
              gfKakao({ title: "나에게 주는 선물 💝", desc: (gg.msg ? gg.msg.slice(0, 60) + "\n" : "") + "주문번호 " + oid, img: GF_IMG + (gg.card || "basic") + ".png", url: u, pname: gg.pname || "다꾸키즈 선물", pimg: "", btn: "주문 확인하기" },
                function(){ if (navigator.share) navigator.share({ title: "나에게 주는 선물", text: (gg.msg || "나에게 주는 선물") + " " + u }).catch(function(){}); }); }; })(g, o); try { gtag("event", "gift_self_done"); } catch(e){} } try { sessionStorage.removeItem("dk_gift"); } catch(e){} }
      else if (o && an && g.direct) { if (!document.getElementById("dk-giftlink")) { var dn = document.createElement("div"); dn.id = "dk-giftlink"; dn.style.cssText = "margin:14px auto;width:calc(100% - 24px);max-width:520px;box-sizing:border-box;padding:16px;border-radius:14px;background:#f7f4fd;border:1.5px solid " + GF_P + ";font-size:14px;line-height:1.7;text-align:center"; dn.innerHTML = "<b style='font-size:16px'>🎁 선물 주문이 완료됐어요</b><br><span style='color:#666'>입력하신 받는 분 주소로 바로 보내 드려요.</span>"; an.parentNode.insertBefore(dn, an); } try { sessionStorage.removeItem("dk_gift"); } catch(e){} }
      else if (o && an) giftLinkBox(o, an, g);
    } else if (p.indexOf("/myshop/order/detail") === 0) {
      var t = document.body.innerText || ""; if (t.indexOf("[선물] 받는 분 주소 대기") < 0) return;
      var o2 = (location.search.match(/order_id=([0-9A-Za-z-]+)/) || [])[1] || ((t.match(/주문번호\s*:?\s*([0-9]{8}-[0-9]{7})/) || [])[1]);
      var an2 = document.querySelector(".xans-myshop-orderhistorydetail, #contents > *"); if (o2 && an2) giftLinkBox(o2, an2, gfGet());
    }
  }
  var GF_DONE = 0;
  function giftPage(){
    if (location.pathname.indexOf("/product/coffee.html") !== 0 || !/[?&]t=gift/.test(location.search)) return false;
    if (GF_DONE) return true;
    var cf = document.querySelector(".cf"); if (!cf) return true;
    GF_DONE = 1; document.title = "다꾸키즈 선물이 도착했어요";
    var k = (location.search.match(/[?&]k=([0-9a-f]{16})/) || [])[1] || "";
    var w = document.createElement("div"); w.className = "cf";
    w.style.cssText = "max-width:560px;margin:0 auto;padding:24px 18px 120px;font-size:14.5px;color:#222;box-sizing:border-box";
    w.innerHTML = "<div style='text-align:center;padding:40px 0;color:#888'>선물을 불러오는 중…</div>";
    cf.parentNode.replaceChild(w, cf); window.scrollTo(0, 0);
    if (!k) { w.innerHTML = "<div style='text-align:center;padding:40px 0'>선물 링크가 올바르지 않아요.<br>받은 링크를 다시 눌러 주세요.</div>"; return true; }
    gfRpc("gift_get", { p_k: k }).then(function(g){
      if (!g) { w.innerHTML = "<div style='text-align:center;padding:40px 0'>선물을 찾지 못했어요.<br>링크가 오래됐거나 잘못된 링크예요.<br><a href='https://pf.kakao.com/_xhihNX/chat' style='color:" + GF_P + "'>카카오톡으로 문의하기 ›</a></div>"; return; }
      var inp = "width:100%;height:48px;border:1px solid #ddd;border-radius:8px;padding:0 12px;font-size:16px;box-sizing:border-box;margin:0 0 10px;background:#fff";
      var due = (location.search.match(/[?&]d=([0-9]{8})/) || [])[1] || "", gc = gfCard((location.search.match(/[?&]c=([a-z]+)/) || [])[1]);
      /* 카카오톡 선물 카드처럼: 분홍 메시지 칸 → "OO님이 선물을 보냈어요" → 상품(오른쪽 사진) → 배송지 입력 기한 */
      var h = "<div style='border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 2px 14px rgba(0,0,0,.08);border:1px solid #f0e9fb'>" +
        "<div style='background:" + gc[2] + ";padding:0 0 22px;text-align:center'><img src='" + GF_IMG + gc[0] + ".svg' alt='' style='display:block;width:100%;max-width:420px;margin:0 auto'>" + (g.msg ? "<div style='margin:0 18px;padding:16px 16px;background:rgba(255,255,255,.75);border-radius:14px;font-size:18px;font-weight:700;color:#333;line-height:1.6;white-space:pre-line;word-break:keep-all'>" + gfEsc(g.msg) + "</div>" : "") + "</div>" +
        "<div style='padding:18px 18px 16px'><div style='font-size:16px;padding-bottom:14px;border-bottom:1px solid #eee'>" + (g.sender ? gfEsc(g.sender) + "님이 " : "") + "선물을 보냈어요.</div>" +
        "<div style='display:flex;gap:14px;align-items:center;padding:14px 0;border-bottom:1px solid #eee'><div style='flex:1;min-width:0'><div style='font-size:16px;font-weight:600;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden' id='gf-pn'>" + gfEsc(g.pname || "다꾸키즈 선물") + "</div><div style='margin-top:4px;color:#888;font-size:13.5px'>다꾸키즈</div></div><img id='gf-pim' alt='' style='width:78px;height:78px;flex:0 0 78px;object-fit:cover;border-radius:8px;background:#f1eef8'></div>" +
        (g.status === "sent" || g.status === "canceled" ? "" : "<div style='padding:14px 0 2px;font-size:15px;line-height:1.65'>" + (due ? gfDueTxt(due) + "까지 " : "") + "배송지를 입력해 주세요.<br>입력하지 않으면 선물이 취소될 수 있어요.</div>") +
        "</div></div><div style='height:22px'></div>";
      if (g.status === "sent") { w.innerHTML = h + "<div style='text-align:center;padding:16px;background:#eefbf1;border-radius:12px'>🚚 선물이 출발했어요! 곧 받아 보실 수 있어요.</div>"; }
      else if (g.status === "canceled") { w.innerHTML = h + "<div style='text-align:center;padding:16px;background:#f5f5f5;border-radius:12px'>취소된 선물이에요.</div>"; }
      else {
        h += (g.filled ? "<div style='padding:12px 14px;background:#eefbf1;border-radius:10px;margin:0 0 14px;font-size:13.5px'>✅ 주소를 이미 받았어요. 바꾸려면 다시 입력해 주세요.</div>" : "") +
          "<h2 style='font-size:17px;margin:0 0 12px'>선물 받을 주소를 알려 주세요</h2>" +
          "<input id='gf-n' placeholder='받는 분 이름' maxlength='30' style='" + inp + "'>" +
          "<input id='gf-t' placeholder=\"휴대폰 번호 ('-' 없이)\" inputmode='numeric' maxlength='13' style='" + inp + "'>" +
          "<div style='display:flex;gap:8px'><input id='gf-z' placeholder='우편번호' readonly style='" + inp + "flex:1'><a href='#none' id='gf-zb' style='flex:0 0 auto;height:48px;line-height:46px;padding:0 16px;border:1px solid " + GF_P + ";color:" + GF_P + ";border-radius:24px;text-decoration:none;box-sizing:border-box'>우편번호 찾기</a></div>" +
          "<input id='gf-a1' placeholder='주소' readonly style='" + inp + "'><input id='gf-a2' placeholder='상세 주소' maxlength='100' style='" + inp + "'>" +
          "<input id='gf-m' placeholder='배송 메모 (선택)' maxlength='200' style='" + inp + "'>" +
          "<label style='display:flex;gap:8px;align-items:flex-start;font-size:13px;color:#555;margin:6px 0 0;line-height:1.6'><input type='checkbox' id='gf-ok' style='width:20px;height:20px;flex:0 0 20px;accent-color:" + GF_P + "'><span>[필수] 선물 배송을 위해 이름·휴대폰 번호·주소를 수집·이용하는 데 동의해요. <small style='color:#999'>(보관: 주문일부터 3개월 뒤 파기, 배송 목적 외 사용 안 함)</small></span></label>" +
          "<a href='#none' id='gf-send' style='display:block;margin:18px 0 0;height:54px;line-height:54px;border-radius:27px;background:" + GF_P + ";color:#fff;text-align:center;font-size:17px;font-weight:700;text-decoration:none'>주소 보내기</a>" +
          "<p style='margin:12px 0 0;font-size:12.5px;color:#999;text-align:center'>상품은 남대문 도매처에서 준비해 보내 드려요 (보통 3일~2주, 리오더 상품은 더 걸릴 수 있어요)</p>";
        w.innerHTML = h;
        document.getElementById("gf-zb").onclick = function(e){ e.preventDefault();
          function open(){ new daum.Postcode({ oncomplete: function(r){ document.getElementById("gf-z").value = r.zonecode; document.getElementById("gf-a1").value = r.roadAddress || r.jibunAddress; document.getElementById("gf-a2").focus(); } }).open(); }
          if (window.daum && daum.Postcode) open(); else { var sc = document.createElement("script"); sc.src = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js"; sc.onload = open; document.head.appendChild(sc); } };
        document.getElementById("gf-a1").onclick = function(){ document.getElementById("gf-zb").click(); };
        var sb = document.getElementById("gf-send");
        sb.onclick = function(e){ e.preventDefault();
          function v(id){ return document.getElementById(id).value.trim(); }
          if (!v("gf-n")) { alert("받는 분 이름을 입력해 주세요."); return; }
          if (v("gf-t").replace(/[^0-9]/g, "").length < 10) { alert("휴대폰 번호를 확인해 주세요."); return; }
          if (!v("gf-a1")) { alert("우편번호 찾기로 주소를 입력해 주세요."); return; }
          if (!document.getElementById("gf-ok").checked) { alert("개인정보 수집·이용에 동의해 주세요."); return; }
          sb.textContent = "보내는 중…";
          gfRpc("gift_fill", { p: { k: k, name: v("gf-n"), tel: v("gf-t"), zip: v("gf-z"), addr1: v("gf-a1"), addr2: v("gf-a2"), memo: v("gf-m") } }).then(function(res){
            if (res === "ok") { try { gtag("event", "gift_fill"); } catch(e2){}
              /* 2026-11-20 시온님 "카페24에 바로 주소 들어오게": 받은 주소로 카페24 주문 배송지 자동 변경(Edge Function cafe24-oauth, 실패해도 다꾸파트너스 관리자 화면에 남음) */
              try { fetch(GF_SBU + "/functions/v1/cafe24-oauth", { method: "POST", headers: { "Content-Type": "application/json", apikey: GF_SBK }, body: JSON.stringify({ gift: k }) }).catch(function(){}); } catch(e3){} w.innerHTML = "<div style='text-align:center;padding:50px 10px'><div style='font-size:54px'>💜</div><h1 style='font-size:22px;margin:12px 0 8px'>주소를 받았어요!</h1><p style='color:#666;line-height:1.7;margin:0'>" + (g.sender ? gfEsc(g.sender) + "님의 " : "") + "선물을 이 주소로 보내 드릴게요.<br>주소를 바꾸려면 링크를 다시 열어 주세요.</p><a href='/' style='display:block;max-width:360px;margin:24px auto 0;height:50px;line-height:50px;border-radius:25px;background:" + GF_P + ";color:#fff;text-decoration:none;font-weight:700'>다꾸키즈 구경하기</a></div>"; window.scrollTo(0, 0); }
            else { sb.textContent = "주소 보내기"; alert(res === "closed" ? "이미 출발했거나 취소된 선물이에요." : "입력한 내용을 확인해 주세요."); }
          }).catch(function(){ sb.textContent = "주소 보내기"; alert("잠시 뒤 다시 시도해 주세요."); });
        };
      }
      if (g.pno) fetch("https://dagguu.cafe24api.com/api/v2/products?product_no=" + g.pno + "&fields=product_no,product_name,list_image,detail_image", { headers: { "X-Cafe24-Client-Id": "JzTmuiBPItGvZ6KG8g3aPC" } }).then(function(r){ return r.json(); }).then(function(j){ var pr = (j.products || [])[0]; if (!pr) return; var im = document.getElementById("gf-pim"); if (im) im.src = pr.detail_image || pr.list_image; var pn = document.getElementById("gf-pn"); if (pn && !g.pname) pn.textContent = pr.product_name; }).catch(function(){});
    }).catch(function(){ w.innerHTML = "<div style='text-align:center;padding:40px 0'>잠시 뒤 다시 열어 주세요.</div>"; });
    return true;
  }
  function giftKit(){ try { if (document.getElementById("orderFixArea")) giftBtn(); } catch(e){} try { giftOrderForm(); } catch(e){} try { giftAfter(); } catch(e){} }
  // 휴대폰 '상품선택' 창(바로 구매·장바구니 누르면 뜨는 옵션 창): 창을 키우고 장바구니·구매하기 버튼을 아래에 고정(2026-11-25 시온님)
  function optLayerFix(){ if (window.__dkOLF) return; window.__dkOLF = 1;
    function fit(){ var f = document.getElementById("productOptionIframe"); if (!f) return; var d; try { d = f.contentDocument; } catch(e){ return; } if (!d || !d.body) return;
      var L = d.getElementById("product_detail_option_layer"); if (!L) return;
      var H = Math.min(Math.round(window.innerHeight * 0.78), 640);
      if (parseInt(f.style.height) !== H) { f.style.height = H + "px"; var p = f.parentElement; if (p) { p.style.top = Math.max(10, Math.round((window.innerHeight - H) / 2)) + "px"; p.style.bottom = "auto"; } }
      L.style.maxHeight = (H - 66) + "px"; L.style.height = (H - 66) + "px"; try { optOne(d, f.contentWindow); } catch(e){}
      if (!d.getElementById("dk-olf")) { var st = d.createElement("style"); st.id = "dk-olf"; st.textContent = "#product_detail_option_layer .xans-product-addproduct{display:none!important}#product_detail_option_layer .xans-product-action{position:sticky;bottom:0;background:#fff;z-index:5;margin:0!important;padding:10px 0 4px;box-shadow:0 -8px 12px -6px rgba(0,0,0,.12)}#product_detail_option_layer .xans-product-action .btnSubmit{background:#6a3fc8!important;border-color:#6a3fc8!important;color:#fff!important}"; (d.head || d.body).appendChild(st); } }
    setInterval(fit, 400); }
  // 주문서 사은품(콘양말 등): 고를 수 있는 사은품이 1개뿐이면 자동으로 골라 둠(2026-11-26 시온님 "사은품으로 콘요술양말이 안떠")
  function giftDelayNote(g){ if (document.getElementById("dk-giftnote") || !/요술양말/.test(g.innerText || "")) return; var d = document.createElement("div"); d.id = "dk-giftnote"; d.style.cssText = "margin:10px 0;padding:12px 14px;border-radius:10px;background:#fff7e0;border:1px solid #f5d27a;color:#5a4300;font-size:13px;line-height:1.6;text-align:left"; d.innerHTML = '<b>🧦 사은품 콘 요술양말 안내</b><br>사은품을 선택하시면 양말을 따로 챙겨 함께 보내 드리느라 <b>배송이 조금 늦어질 수 있어요.</b><br><span style="color:#8a6d1f">색상은 랜덤으로 보내 드려요.</span>'; var at = g.querySelector(".ec-base-table, table, ul") || g.firstElementChild; if (at && at.parentNode) at.parentNode.insertBefore(d, at); else g.insertBefore(d, g.firstChild); }
  /* 2027-01-01 시온님 "상품상세페이지에 카카오페이로 결제하기 보이게": 구매 버튼 아래 노란 버튼 → 바로 구매(#actionBuy)와 같고, 주문서에서 결제수단 카카오페이를 미리 골라 둠(kpayPick) */
  /* 다꾸체험단 바로가기(2027-01-02 시온님 "상품 페이지에 숙소체험단 바로가기나 아기용품체험단 바로가기 같은 링크"): 상품 상세 정보(#prdDetail) 바로 위 작은 카드.
     kids/reel_wear.json {상품번호: {no: 감성숙소 번호, slug}} 에 있으면 "영상 속 아이가 이 옷 입고 간 숙소"도 보여 줌(릴스 kidwear 작업이 채움). 구매 버튼 근처엔 두지 않음. */
  function tripLink(){
    if (document.getElementById("dk-trip")) return;
    var at = document.getElementById("prdDetail") || document.querySelector(".xans-product-additional"); if (!at) return;
    var m = location.search.match(/product_no=(\d+)/) || location.pathname.match(/\/(\d+)\/category\//); var no = m ? m[1] : "";
    var U = function(h, c){ return "https://www.dagguu.com/" + h + (h.indexOf("?") >= 0 ? "&" : "?") + "utm_source=dagguukids&utm_medium=product&utm_campaign=" + c; };
    var box = document.createElement("div"); box.id = "dk-trip";
    box.style.cssText = "margin:18px auto 8px;max-width:860px;padding:14px 16px;border:1px solid #e6dcff;border-radius:14px;background:#faf7ff;font-size:14px;line-height:1.5;color:#333;text-align:left;box-sizing:border-box";
    var chip = "display:inline-block;margin:6px 6px 0 0;padding:8px 12px;border-radius:999px;background:#fff;border:1px solid #d9ccff;color:#4b2a9e;font-weight:700;text-decoration:none";
    box.innerHTML = '<b style="color:#6a3fc8">💜 다꾸체험단</b> <span style="color:#666">· 다꾸키즈가 운영하는 체험단 모음 사이트예요</span><div id="dk-trip-stay"></div>' +
      '<div><a style="' + chip + '" target="_blank" rel="noopener" href="' + U("#/list?cat=stay", "stay") + '">🏡 아이랑 갈 숙소 체험단 바로가기</a>' +
      '<a style="' + chip + '" target="_blank" rel="noopener" href="' + U("#/list?cat=baby", "baby") + '">🍼 아기용품 체험단 바로가기</a></div>';
    at.parentNode.insertBefore(box, at);
    if (!no) return;
    fetch("https://www.dagguu.com/kids/reel_wear.json?t=" + Math.floor(Date.now() / 6e5)).then(function(r){ return r.ok ? r.json() : {}; }).then(function(j){
      var x = j && j[no]; if (!x || !x.slug) return;
      var el = document.getElementById("dk-trip-stay"); if (!el) return;
      var cp = (j._cp === true && /^https:\/\/link\.coupang\.com\//.test(x.cp || "")) ? x.cp : "";  /* 2027-01-02 시온님 "다꾸키즈 파트너스에 등록해둘테니 파트너스 링크도": 등록 확인 뒤 reel_wear.json "_cp": true 일 때만 */
      el.innerHTML = '<a style="display:block;margin-top:8px;padding:10px 12px;border-radius:10px;background:#6a3fc8;color:#fff;font-weight:700;text-decoration:none" target="_blank" rel="noopener" href="' + U("m/" + x.slug + ".html", "reelstay") + '">🎬 영상 속 아이가 이 옷 입고 간 숙소 보기' + (x.no ? ' · 감성숙소 ' + x.no + '번' : '') + ' ›</a>' +
        (cp ? '<a style="display:block;margin-top:6px;padding:10px 12px;border-radius:10px;background:#fff;border:1px solid #d9ccff;color:#4b2a9e;font-weight:700;text-decoration:none" target="_blank" rel="noopener sponsored" href="' + cp + '">🏡 그 숙소 객실·가격 보기 (쿠팡트래블) ↗</a>' +
          '<small style="display:block;margin-top:6px;color:#999;font-size:11.5px">이 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 가격은 날짜·객실마다 달라요.</small>' : '');
    }).catch(function(){});
  }
  function kpayBtn(){
    if (document.getElementById("dk-kpay")) return;
    var buy = [].filter.call(document.querySelectorAll(".infoArea #actionBuy, .infoArea a#actionBuy"), function(a){ return a.offsetParent !== null; })[0] || document.querySelector(".infoArea #actionBuy");
    if (!buy) return;
    var wrap = buy.closest(".productAction") || buy.parentNode;
    var b = document.createElement("a"); b.id = "dk-kpay"; b.href = "#none";
    b.style.cssText = "display:block;margin:8px 0 0;padding:14px 0;border-radius:12px;background:#ffeb00;color:#191919;font-size:16px;font-weight:800;text-align:center;text-decoration:none;letter-spacing:-.2px";
    b.innerHTML = "카카오페이로 결제하기";
    b.addEventListener("click", function(e){ e.preventDefault(); try { sessionStorage.setItem("dk_kpay", String(Date.now())); } catch(x){} buy.click(); });
    wrap.parentNode.insertBefore(b, wrap.nextSibling);
  }
  function kpayPick(){ var t0; try { t0 = +sessionStorage.getItem("dk_kpay") || 0; } catch(e){ return; } if (!t0 || Date.now() - t0 > 30 * 60 * 1000) return;
    var t = 0, iv = setInterval(function(){ t++;
      var r = document.querySelector('input[type="radio"][value="kakaopay"], input[type="radio"][value*="kakao"]');
      if (r) { clearInterval(iv); if (!r.checked) { r.click(); if (!r.checked) { r.checked = true; try { r.dispatchEvent(new Event("change", { bubbles: true })); } catch(e){} } } try { sessionStorage.removeItem("dk_kpay"); } catch(e){} }
      if (t > 30) clearInterval(iv); }, 500); }
  function giftAutoPick(){ var t = 0; var iv = setInterval(function(){ t++; var g = document.getElementById("ec-shop-gift_orderform"); if (g) { var rs = g.querySelectorAll('input[name="sel_product[]"]'); if (rs.length === 1 && !rs[0].checked && !rs[0].disabled) { rs[0].click(); if (!rs[0].checked) { rs[0].checked = true; try { rs[0].dispatchEvent(new Event("change", { bubbles: true })); } catch(e){} } } if (rs.length) { clearInterval(iv); giftDelayNote(g); } } if (t > 30) clearInterval(iv); }, 500); }
  // 옵션 한 줄(2026-12-22 시온님 "옵션선택박스 한줄로", 해피원처럼 "색상-사이즈" 한 칸): 조합형 옵션 select 가 2개 이상이면
  // option_stock_data 로 "여아-S" 같은 조합을 한 칸에 보여 주고, 고르면 원래 칸(숨김)을 차례로 골라 카페24 동작은 그대로 씀.
  function optOne(doc, win){ doc = doc || document; win = win || window;
    var sels = [].slice.call(doc.querySelectorAll('select[id^="product_option_id"]')).filter(function(s){ return /^product_option_id\d+$/.test(s.id); });
    if (sels.length < 2 || doc.getElementById("dk-opt1")) return;
    var raw = win.option_stock_data; if (!raw) return; var data; try { data = typeof raw === "string" ? JSON.parse(raw) : raw; } catch(e){ return; }
    var rows = sels.map(function(s){ return s.closest("tr") || s.parentNode; }); if (!rows[0]) return;
    var names = sels.map(function(s){ return s.getAttribute("option_title") || ""; });
    var base = parseFloat(win.product_price || 0) || 0, list = [];
    Object.keys(data).forEach(function(k){ var v = data[k]; if (!v || v.is_display === "F") return; var vals = v.option_value_orginal || []; if (vals.length !== sels.length) return;
      var sold = v.is_selling !== "T" || (v.use_soldout === "T" && +v.stock_number <= 0) || v.is_auto_soldout === "T";
      var add = Math.round((+v.option_price || 0) - base); list.push({ vals: vals, sold: sold, add: add }); });
    if (!list.length) return;
    var $ = win.jQuery || win.$;
    function pick(s, val){ for (var i = 0; i < s.options.length; i++) if (s.options[i].value === val || s.options[i].text.replace(/\s*\(.*$/, "").trim() === val) { s.selectedIndex = i; if ($) $(s).trigger("change"); else s.dispatchEvent(new Event("change", { bubbles: true })); return true; } return false; }
    function apply(o, done){ var k = 0;
      (function step(){ if (k >= sels.length) { setTimeout(done, 300); return; } var tries = 0;
        (function tryIt(){ if (pick(sels[k], o.vals[k])) { k++; setTimeout(step, 60); } else if (++tries < 25) setTimeout(tryIt, 60); else { rows.forEach(function(r){ r.style.display = ""; }); [].forEach.call(doc.querySelectorAll(".dk-opt-row"), function(x){ x.style.display = "none"; }); } })(); })(); }
    function addTxt(a){ return a > 0 ? " (+" + a.toLocaleString() + "원)" : a < 0 ? " (" + a.toLocaleString() + "원)" : ""; }
    function mkRow(label, sel){ var r = rows[0].tagName === "TR" ? doc.createElement("tr") : doc.createElement("div"); r.className = "dk-opt-row";
      if (r.tagName === "TR") r.innerHTML = '<th scope="row">' + label + '</th><td></td>'; else r.innerHTML = '<div></div>';
      (r.querySelector("td") || r.firstChild).appendChild(sel); rows[0].parentNode.insertBefore(r, rows[0]); return r; }
    /* 2026-12-22 시온님 "1+1 같은 경우에는 선택하는 칸을 두 개로": 옵션이 첫번째 색상·두번째 색상·사이즈면 칸 둘(1번 옷 색상 / 2번 옷 색상-사이즈) */
    if (sels.length === 3 && /첫/.test(names[0]) && /두/.test(names[1])) {
      var A = doc.createElement("select"), B = doc.createElement("select"); A.id = "dk-opt1"; A.className = B.className = sels[0].className; A.style.cssText = B.style.cssText = "width:100%";
      var av = [], bv = []; list.forEach(function(o){ if (av.indexOf(o.vals[0]) < 0) av.push(o.vals[0]); var b = o.vals[1] + "-" + o.vals[2]; if (bv.indexOf(b) < 0) bv.push(b); });
      A.innerHTML = '<option value="">- [필수] 첫번째 옷 색상 -</option>' + av.map(function(v, i){ return '<option value="' + i + '">' + v.replace(/</g, "&lt;") + "</option>"; }).join("");
      function fillB(){ var a = av[+A.value]; B.innerHTML = '<option value="">- [필수] 두번째 옷 색상-사이즈 -</option>' + bv.map(function(v, i){
          var o = a == null ? null : list.filter(function(x){ return x.vals[0] === a && x.vals[1] + "-" + x.vals[2] === v; })[0];
          var sold = a != null && (!o || o.sold); return '<option value="' + i + '"' + (sold ? " disabled" : "") + ">" + (v + (o ? addTxt(o.add) : "") + (sold ? " [품절]" : "")).replace(/</g, "&lt;") + "</option>"; }).join(""); }
      fillB();
      mkRow("첫번째 옷", A); mkRow("두번째 옷", B);
      rows.forEach(function(r){ r.style.display = "none"; });
      function go(){ if (A.value === "" || B.value === "") return; var a = av[+A.value], b = bv[+B.value];
        var o = list.filter(function(x){ return x.vals[0] === a && x.vals[1] + "-" + x.vals[2] === b; })[0]; if (!o || o.sold) return;
        apply(o, function(){ A.value = ""; fillB(); }); }
      A.addEventListener("change", function(){ fillB(); });
      B.addEventListener("change", go); A.addEventListener("change", go);
      return;
    }
    var one = doc.createElement("select"); one.id = "dk-opt1"; one.className = sels[0].className; one.style.cssText = "width:100%";
    one.innerHTML = '<option value="">- [필수] 옵션을 선택해 주세요 -</option>' + list.map(function(o, i){ var t = o.vals.join("-") + (o.add > 0 ? " (+" + o.add.toLocaleString() + "원)" : o.add < 0 ? " (" + o.add.toLocaleString() + "원)" : "") + (o.sold ? " [품절]" : ""); return '<option value="' + i + '"' + (o.sold ? " disabled" : "") + ">" + t.replace(/</g, "&lt;") + "</option>"; }).join("");
    var tr = rows[0].tagName === "TR" ? doc.createElement("tr") : doc.createElement("div");
    var th0 = rows[0].querySelector("th");
    if (tr.tagName === "TR") tr.innerHTML = '<th scope="row">' + names.join("-") + '</th><td></td>'; else tr.innerHTML = '<div></div>';
    (tr.querySelector("td") || tr.firstChild).appendChild(one);
    rows[0].parentNode.insertBefore(tr, rows[0]);
    rows.forEach(function(r){ r.style.display = "none"; });
    tr.className = "dk-opt-row";
    one.addEventListener("change", function(){ var o = list[+one.value]; if (one.value === "" || !o) return; apply(o, function(){ one.value = ""; }); });
  }
  function homeIcon(){ // 휴대폰 홈 화면 추가 아이콘·이름 (2026-12-19 시온님)
    var h=document.head; if(!h||document.getElementById("dk-ati")) return;
    [].forEach.call(document.querySelectorAll('link[rel="apple-touch-icon"],link[rel="apple-touch-icon-precomposed"]'),function(l){l.parentNode.removeChild(l);});
    var l=document.createElement("link"); l.id="dk-ati"; l.rel="apple-touch-icon"; l.setAttribute("sizes","180x180"); l.href="https://www.dagguu.com/kids/icon-180.png?v=1"; h.appendChild(l);
    var m=document.querySelector('meta[name="apple-mobile-web-app-title"]'); if(!m){ m=document.createElement("meta"); m.name="apple-mobile-web-app-title"; h.appendChild(m); } m.content="다꾸키즈";
    var a=document.querySelector('meta[name="application-name"]'); if(!a){ a=document.createElement("meta"); a.name="application-name"; h.appendChild(a); } a.content="다꾸키즈";
  }
  function run(){ try { homeIcon(); } catch(e){} try { saleListTitle(); } catch(e){} if (window.DK_GIFT_ONLY) { try { giftKit(); } catch(e){} try { if (location.pathname.indexOf("/order/orderform") === 0 && !window.__dkGAP) { window.__dkGAP = 1; giftAutoPick(); } if (location.pathname.indexOf("/order/orderform") === 0) kpayPick(); } catch(e){} return; } try { document.documentElement.classList.add("dk-ok"); } catch(e){} try { tidy(); } catch(e){} try { optLayerFix(); } catch(e){} try { bestBadge(); } catch(e){} try { rankNo(); } catch(e){} try { nsTimer(); } catch(e){} try { nsRateWatch(); } catch(e){} try { mnavMerge(); } catch(e){} try { kakaoFab(); } catch(e){} try { sideBanner(); } catch(e){} try { if (document.getElementById("orderFixArea")) shipFix(); } catch(e){} try { hotBubble(); } catch(e){} try { menuFix(); } catch(e){} try { coupleMenu(); } catch(e){} try { boyMenu(); } catch(e){} try { mileFix(); } catch(e){} try { inv1000(); } catch(e){} try { coffeeFix(); } catch(e){} try { giftKit(); } catch(e){} try { xmasMenuOff(); } catch(e){} try { bmStyle(); } catch(e){} try { laFont(); } catch(e){} try { tongFix(); } catch(e){} try { ageSel(); } catch(e){} loginFix(); homeBM(); try{ join10(); }catch(e){} kwAlways(); try{ xmasPage(); }catch(e){} try{ couplePage(); }catch(e){} try{ gongguSub(); }catch(e){} try{ inviteTop(); }catch(e){} infList(); homeVideos(); homeInf(); searchSug(); consentNote(); cpPage(); cpList(); pcCss(); mypage(); try{ myTop(); }catch(e){} try{ myExp(); }catch(e){} try{ inviteTop(); }catch(e){} cartBox(); cpCart(); try{ ggCartNote(); setTimeout(function(){ try{ ggCartNote(); }catch(e){} }, 1500); }catch(e){} if (document.getElementById("orderFixArea")) { try { xmasNote(); } catch(e){} try { conNote(); } catch(e){} try { reviewBadge(); } catch(e){} try { baeNote(); } catch(e){} try { kpayBtn(); setTimeout(function(){ try { kpayBtn(); } catch(e){} }, 1500); } catch(e){} try { noBundle(); } catch(e){} try { tripLink(); setTimeout(function(){ try { tripLink(); } catch(e){} }, 1500); } catch(e){} try { soldNote(); } catch(e){} try { sizeTbl(); } catch(e){} try { setTimeout(modelSpec, 1500); } catch(e){} try { coordiTags(); } catch(e){} try { coordiSet(); } catch(e){} try { addPrdLabel(); } catch(e){} try { optOne(); setTimeout(function(){ try { optOne(); } catch(e){} }, 1500); } catch(e){} try{ ggNoGrade(); setTimeout(ggNoGrade, 2000); }catch(e){} lowest(); cpDetail(); recLine(); bubble(); shipBar(); if (momSet !== null) similar(); } }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  setTimeout(run, 1200); setTimeout(run, 3000);
  document.addEventListener("change", function(e){ if (e.target && e.target.tagName === "SELECT") { setTimeout(recLine, 700); setTimeout(recLine, 1800); } }, true);
})();
