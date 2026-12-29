/* 공유 페이지(s/)의 신청 팝업 + 이동 중 다꾸키즈 화면 (2026-11-18 시온님 "s/ 에서도 동일하게").
   앱(app.js applyPopup·apGoBtn·goWait)과 같은 모양. 쿠팡 버튼은 잠금·강제 이동 없이 두기만 한다(운영정책 4.1-2·4.1-8). */
(function(){
  if(!document.querySelector('link[href*="simple.css"]')){ var st=document.createElement('style'); st.textContent='.goint{position:fixed;inset:0;z-index:3000;background:rgba(20,16,40,.55);display:flex;align-items:center;justify-content:center;padding:16px}\n.goint .gis{background:#fff;border-radius:22px;width:min(100%,380px);padding:22px 18px 18px;box-sizing:border-box;text-align:center}\n.goint .gil b{display:block;font-size:18px;margin-top:10px}\n.goint .gil small{display:block;color:#888;font-size:13px;margin-top:4px}\n.goint .gisp{display:inline-block;width:28px;height:28px;border:3px solid #e6defb;border-top-color:#6a3fc8;border-radius:50%;animation:gisp .8s linear infinite}\n@keyframes gisp{to{transform:rotate(360deg)}}\n.goint .gibar{height:4px;background:#eee;border-radius:4px;margin:14px 0 4px;overflow:hidden}\n.goint .gibar i{display:block;height:100%;width:0;background:#6a3fc8;animation:gibar 5s linear forwards}\n@keyframes gibar{to{width:100%}}\n.goint .gik{margin:14px 0 12px;text-align:left}\n.goint .gikh b{font-size:15px}.goint .gikh small{display:block;color:#999;font-size:12px}\n.goint .gikr{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}\n.goint .gikr a{text-decoration:none;color:#222;font-size:12px;min-width:0}\n.goint .gikr span{display:block;aspect-ratio:4/5;border-radius:10px;overflow:hidden;background:#f4f4f4}\n.goint .gikr img{width:100%;height:100%;object-fit:cover;object-position:top}\n.goint .gikr em{display:block;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}\n.goint .gikr b{display:block;font-size:13px}\n.goint .gikm{display:block;text-align:center;margin-top:10px;color:#6a3fc8;font-size:13px;font-weight:700;text-decoration:none}\n.goint .gicd{display:inline-block;min-width:1.2em;opacity:.75}\n.goint .gskip:disabled{background:#c9bdf0;opacity:1;cursor:default}\n.goint .gikr span{position:relative}\n.goint .kt{position:absolute;left:4px;top:4px;z-index:1;font-style:normal;font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;color:#fff;line-height:1.4}\n.goint .kt.ks{background:#ff3b5c}.goint .kt.kb{background:#ff8a00}.goint .kt.kn{background:#6a3fc8}\n.goint .gikr s{display:block;color:#aaa;font-size:11px;margin-top:2px}\n.goint .gikr b em{font-style:normal;color:#ff3b5c;margin-right:3px}\n.goint .gikr small{display:block;color:#999;font-size:10px}\n.goint .gikr{transition:opacity .25s}.goint .gikr.gfade{opacity:0}\n.goint .gis{position:relative}\n.goint .gix{position:absolute;right:10px;top:10px;width:32px;height:32px;border:0;background:transparent;color:#999;font-size:18px;display:flex;align-items:center;justify-content:center;cursor:pointer}\n.goint .gix svg{width:20px;height:20px}\n.goint *{box-sizing:border-box;font-family:inherit}.goint .gis{font-family:Pretendard,system-ui,sans-serif;color:#222}'+'.goint .b.pri.wide{display:block;width:100%;height:50px;border:0;border-radius:14px;background:#6a3fc8;color:#fff;font-size:16px;font-weight:700;margin-top:8px}'; document.head.appendChild(st); }
  var KU="https://dagguukids.com", KIDS=null;
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ga(n,p){ try{ if(window.gtag) gtag("event",n,p||{}); }catch(e){} }
  function kgo(p){ return KU+p+(p.indexOf("?")>=0?"&":"?")+"utm_source=dagguu&utm_medium=site"; }
  var KSALE={rate:10,days:3}, KBEST=null;  /* app.js KSALE 와 같이 바꾼다 */
  var H={headers:{"X-Cafe24-Client-Id":"JzTmuiBPItGvZ6KG8g3aPC"}};
  function loadKids(cb){
    if(KIDS&&KBEST) return cb();
    var a=fetch("https://dagguu.cafe24api.com/api/v2/products?display=T&selling=T&limit=12&sort=created_date&order=desc&fields=product_no,product_name,price,list_image,list_icon",H)
      .then(function(r){ return r.json(); }).then(function(j){
        KIDS=(j.products||[]).filter(function(p){ return p.list_image&&+p.price>0; }).map(function(p){ var m=String(p.list_image).match(/\/(20\d{6})\//); return {no:p.product_no,name:p.product_name,img:p.list_image,p:+p.price,price:(+p.price).toLocaleString("ko-KR")+"원",d:m?m[1]:"",nw:!!(p.list_icon&&p.list_icon.new_icon)}; });
      });
    var b=fetch("https://dagguu.cafe24api.com/api/v2/categories/55/products?display_group=1&limit=100",H).then(function(r){ return r.json(); }).then(function(j){ KBEST={}; (j.products||[]).forEach(function(p){ KBEST[p.product_no]=1; }); }).catch(function(){ KBEST={}; });
    Promise.all([a,b]).then(cb).catch(function(){ cb(); });
  }
  function kSale(x){ if(!x||!x.d) return false; var t=new Date(), d=new Date(+x.d.slice(0,4),+x.d.slice(4,6)-1,+x.d.slice(6,8)); return (t-d)>=0 && (t-d)/864e5 < KSALE.days; }
  function kCard(x){
    var sale=kSale(x), best=KBEST&&KBEST[x.no], tag=sale?'<i class="kt ks">신상 '+KSALE.rate+'%</i>':(best?'<i class="kt kb">BEST</i>':(x.nw?'<i class="kt kn">NEW</i>':''));
    var pr=sale?'<s>'+esc(x.price)+'</s><b><em>'+KSALE.rate+'%</em>'+Math.floor(x.p*(100-KSALE.rate)/100).toLocaleString("ko-KR")+'원</b><small>가입 회원가</small>':'<b>'+esc(x.price)+'</b>';
    return '<a data-gk href="'+esc(kgo("/product/detail.html?product_no="+x.no))+'" target="_blank" rel="noopener"><span>'+tag+'<img src="'+esc(x.img)+'" alt="" referrerpolicy="no-referrer"></span><em>'+esc(x.name)+'</em>'+pr+'</a>';
  }
  var LOGO='<svg width="40" height="40" viewBox="0 0 100 100" aria-hidden="true"><rect x="0.5" y="0.5" width="99" height="99" rx="23" fill="#6a3fc8"></rect><path fill="#ffffff" d="M29.9 21.3V26.6H21.4V31.4H29.2C29.2 35 27.3 38.5 20 39.5L22.6 44.2C27.9 43.2 31.2 40.9 32.8 37.7C34.5 40.9 37.8 43.2 43.1 44.2L45.7 39.5C38.4 38.5 36.5 35 36.5 31.4H44.4V26.6H35.9V21.3ZM67.2 31.1C61.8 31.1 57.8 34 57.8 38.2C57.8 42.3 61.8 45.2 67.2 45.2C72.7 45.2 76.7 42.3 76.7 38.2C76.7 34 72.7 31.1 67.2 31.1ZM67.2 36.1C69.1 36.1 70.6 36.6 70.6 38.2C70.6 39.7 69.1 40.2 67.2 40.2C65.3 40.2 63.9 39.7 63.9 38.2C63.9 36.6 65.3 36.1 67.2 36.1ZM64.3 20.7V24.8H55.7V29.7H78.7V24.8H70.3V20.7ZM29.9 59V63.9C29.9 68.5 27.7 73 20 74.5L22.8 79.3C27.8 78.1 31 75.7 32.9 72.5C34.8 75.7 38 78.1 43 79.3L45.8 74.5C38.1 73 35.9 68.5 35.9 63.9V59ZM64.1 59V63.9C64.1 68.5 61.9 73 54.2 74.5L57 79.3C62 78.1 65.2 75.7 67.1 72.5C69 75.7 72.2 78.1 77.2 79.3L80 74.5C72.3 73 70.1 68.5 70.1 63.9V59Z"></path></svg>';
  function cpWin(e,a){ try{ var u=a.getAttribute("href"); if(!u) return; var w=window.open(u,"_blank"); if(!w) return; e.preventDefault(); try{ w.opener=null; }catch(_){} var t0=Date.now(); var fin=function(){ if(Date.now()-t0<1500) return; try{ w.close(); }catch(_){} document.removeEventListener("visibilitychange",vis); window.removeEventListener("focus",fin); }; var vis=function(){ if(document.visibilityState==="visible") fin(); }; document.addEventListener("visibilitychange",vis); window.addEventListener("focus",fin); }catch(_){} }  /* 2026-12-02 시온님 "쿠팡 갔다 오면 쿠팡 창 꺼줘": 돌아오면 연 쿠팡 창을 닫음 */
  /* 2026-12-29 시온님: 어떤 쿠팡 링크든 24시간 안에 한 번 눌렀으면 신청 버튼 바로 열림(app.js cpSeen 과 같은 저장값) */
  function seen(id,set){ try{ var o=JSON.parse(localStorage.getItem("dakku-cpseen")||"{}"); if(set){ o[id]=Date.now(); o._any=Date.now(); localStorage.setItem("dakku-cpseen",JSON.stringify(o)); } return !!o[id]||(o._any&&Date.now()-o._any<864e5); }catch(_){ return !!set; } }
  function goWait(url,src,id,cp){
    var w=document.createElement("div"); w.className="goint"; w.setAttribute("role","dialog");
    var done=false, tm, cd;
    var nw=null; if(!cp){ try{ nw=window.open(url,"_blank"); if(nw) nw.opener=null; }catch(_){ nw=null; } }  /* 2026-12-01 새 창으로 열기 */
    function go(){ if(done) return; done=true; clearTimeout(tm); clearInterval(cd); w.remove(); if(nw) return; location.href=url; }
    function kids(){
      var L=(KIDS||[]).slice(); if(L.length<3) return "";
      var o=(new Date().getMinutes())%L.length; L=L.slice(o).concat(L.slice(0,o));
      L=L.filter(kSale).concat(L.filter(function(x){ return !kSale(x); }));
      var n=Math.floor(L.length/3)||1; var pg=(KPG||0)%n; L=L.slice(pg*3,pg*3+3);  /* 3초마다 다음 3개(2026-11-18 시온님) */
      return '<div class="gik"><div class="gikh"><b>👕 다꾸키즈 오늘의 신상</b><small>다꾸체험단이 운영하는 아동복 쇼핑몰</small></div><div class="gikr">'+
        L.map(kCard).join("")+
        '</div><a class="gikm" data-gk href="'+esc(kgo("/"))+'" target="_blank" rel="noopener">다꾸키즈 구경가기 ›</a></div>';
    }
    w.innerHTML='<div class="gis">'+(cp?'':'<button class="gix" data-gx aria-label="닫기">✕</button>')+'<div class="gil"><span class="gisp"></span><b>'+(cp?'쿠팡으로 이동 중이에요':nw?esc(src)+' 신청 페이지를 새 창으로 열었어요':esc(src)+' 사이트로 이동 중이에요')+'</b><small>'+(cp?'3초 뒤 상품 페이지가 열려요':nw?'신청을 마치고 이 창으로 돌아오면 다른 체험단도 볼 수 있어요':'3초 뒤 신청 페이지가 자동으로 열려요')+'</small></div>'+
      (nw?'':'<div class="gibar"><i></i></div>')+'<div class="gikw">'+kids()+'</div>'+(cp?'':nw?'<button class="b sec wide" data-gx>닫기</button>':'<button class="b pri wide gskip" data-gnow><span class="gicd">3</span>초 후 이동 · 바로 가기 ›</button>')+'</div>';
    w.addEventListener("click",function(e){
      if(e.target.closest("[data-gx]")){ done=true; clearInterval(cd); w.remove(); ga("apply_wait_close",{item_id:id,page:"share"}); return; }
      var sk=e.target.closest("[data-gnow]"); if(sk){ if(sk.disabled) return; ga(cp?"coupang_go":"apply_go",{item_id:id,how:"now",page:"share"}); return go(); }
      if(e.target.closest("[data-gk]")) ga("kids_click",{place:"apply_wait_share",item_id:id});
    });
    document.body.appendChild(w);
    loadKids(function(){ var k=w.querySelector(".gikw"); if(k&&!done) k.innerHTML=kids(); });
    var KPG=0, rot=setInterval(function(){ if(done||!w.isConnected){ clearInterval(rot); return; } if(!KIDS||KIDS.length<6) return;
      KPG++; var r=w.querySelector(".gikr"); if(r){ r.classList.add("gfade"); setTimeout(function(){ var k=w.querySelector(".gikw"); if(k) k.innerHTML=kids(); var r2=w.querySelector(".gikr"); if(r2){ r2.classList.add("gfade"); requestAnimationFrame(function(){ requestAnimationFrame(function(){ r2.classList.remove("gfade"); }); }); } },250); } },3000);
    if(nw){ ga("apply_wait",{item_id:id,source:src,page:"share"}); ga("apply_go",{item_id:id,how:"newtab",page:"share"}); return; }
    var left=3; cd=setInterval(function(){ left--; var el=w.querySelector(".gicd"), bt=w.querySelector(".gskip"); if(el) el.textContent=left;
      if(left<=0){ clearInterval(cd); if(bt) bt.innerHTML="이동 중…"; } },1000);
    ga(cp?"coupang_wait":"apply_wait",{item_id:id,source:src,page:"share"});
    tm=setTimeout(function(){ if(!done) ga(cp?"coupang_go":"apply_go",{item_id:id,how:"auto"}); go(); },3000);  /* 2026-11-24 시온님 "3초 후 바로 타사이트로": 신청도 3초 뒤 자동 이동(X 로 취소, 버튼은 바로 가기) */
  }
  function popup(a){
    var d=a.dataset, url=a.getAttribute("href"), src=d.src||"체험단", cat=d.cat||"stay";
    var t=cat==="stay"?"객실 사진 더 보기":(cat==="etc"?"입장권 가격 보기":"제품 상세 보기"), pr=+d.price||0, R=' href="'+esc(d.view)+'" target="_blank" rel="sponsored nofollow noopener"';
    var W=d.srch==="1"?["쿠팡에서 <b>같은 이름으로 검색한 결과</b>예요.","같은 "+(cat==="stay"?"숙소":"상품")+"인지, 지금 얼마인지 확인해 보세요.","검색 결과 확인하기"]:cat==="stay"?["같은 숙소가 쿠팡트래블에서 <b>지금 얼마에</b> 예약되는지,","객실 사진은 어떤지 먼저 확인해 보세요.","실제 가격·객실 확인하기"]:cat==="etc"?["같은 입장권이 쿠팡에서 <b>지금 얼마에</b> 팔리는지,","이용 조건은 어떤지 먼저 확인해 보세요.","실제 가격·입장권 확인하기"]:["같은 상품이 쿠팡에서 <b>지금 얼마에</b> 팔리는지,","실제 상품 구성은 어떤지 먼저 확인해 보세요.","실제 가격·상품 확인하기"];
    var cp=d.view?(function(c,attr,sr){
  var n=c==="stay"?"숙소":(c==="etc"?"입장권":"상품");
  var sub=sr?"쿠팡에서 같은 이름으로 검색한 결과예요. 같은 "+n+"인지 확인해 보세요.":c==="stay"?"같은 숙소의 지금 가격과 객실 사진을 쿠팡트래블에서 볼 수 있어요.":c==="etc"?"같은 입장권의 지금 가격과 이용 조건을 쿠팡에서 볼 수 있어요.":"같은 상품의 지금 가격과 구성을 쿠팡에서 볼 수 있어요.";
  var lab=sr?"검색 결과 확인하기":"실제 가격·"+(c==="stay"?"객실":n)+" 확인하기";
  return '<div class="apw apw2"><div class="apstep"><span class="on"><b>1</b>'+n+' 확인</span><i></i><span><b>2</b>신청하기</span></div>'+
    '<h3>어떤 '+n+'인지<br>먼저 확인해 볼까요?</h3><p class="apsub">'+sub+'</p>'+
    '<a class="b wide apgo apwgo" data-m="cp" '+attr+'>'+(c==="stay"?"🏡 ":c==="etc"?"🎟️ ":"📦 ")+lab+' ↗</a>'+
    '<p class="apwad">이 버튼은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>'+
    '<p class="apnext">🔓 확인하고 돌아오면 신청 버튼이 열려요</p></div>'; })(cat,R.trim(),d.srch==="1"):'';  /* 2026-12-02 시온님 '좀 달라보이게': 1 상품 확인 → 2 신청하기 단계 창(app.js apWait 와 같이) */
    var w=document.createElement("div"); w.className="modal applym"; w.setAttribute("role","dialog"); w.setAttribute("aria-modal","true");
    w.innerHTML='<div class="sheet apsheet"><button class="mx" data-m="x" aria-label="닫기">✕</button>'+

      (d.view?'':'<div class="apdone"><h3>📝 체험단 신청</h3><p>'+esc(src)+'에서 신청서를 작성해요.<br>모집 조건을 꼭 확인해 주세요.</p></div>')+cp+(d.view&&!seen(d.id)?'<div class="aplock" hidden>':'')+(d.apl?d.apl.split(";;").map(function(x){ var p=x.split("|"); return '<a class="b pri wide apch" data-m="go" href="'+esc(p.slice(1).join("|"))+'">'+esc(p[0])+' 체험단 신청 ↗</a>'; }).join(""):'<a class="b pri wide" data-m="go" href="'+esc(url)+'">'+esc(src)+'에서 신청하기 ↗</a>')+(d.view&&!seen(d.id)?'</div>':'')+
      '<p class="apwx">창 바깥을 누르면 닫혀요</p>'+'</div>';
    function close(){ w.remove(); }
    w.addEventListener("click",function(e){
      if(e.target===w) return close();
      var b=e.target.closest("[data-m]"); if(!b) return;
      if(b.dataset.m==="cp"){ cpWin(e,b); ga("coupang_click",{place:"apply_popup_share",item_id:d.id}); seen(d.id,1); setTimeout(function(){ var l=w.querySelector(".aplock"); if(l) l.hidden=false; var a=w.querySelector(".apw"); if(!a) return; var x=document.createElement("div"); x.className="apdone"; x.innerHTML='<div class="apstep"><span class="ok"><b>✓</b>확인 완료</span><i class="on"></i><span class="on"><b>2</b>신청하기</span></div><h3>이제 신청할 차례예요</h3><p>원하는 방법으로 신청해 주세요.</p>'; a.replaceWith(x); },300); return; }
      if(b.dataset.m==="go"){ e.preventDefault(); try{ var A=JSON.parse(localStorage.getItem("dakku-applied")||"[]"); A=A.filter(function(x){ return x!==d.id; }); A.unshift(d.id); localStorage.setItem("dakku-applied",JSON.stringify(A.slice(0,50))); }catch(_){}
        close(); goWait(b.getAttribute("href")||url,src,d.id); return; }
      if(b.dataset.m==="x") close();
    });
    document.body.appendChild(w);
    loadKids(function(){});
  }
  document.addEventListener("click",function(e){
    var c=e.target.closest('.dbar a.dbl, a#go[href*="link.coupang.com"]'); if(c&&!e.ctrlKey&&!e.metaKey){ ga("coupang_click",{place:"detail_share"}); return; }  /* 쿠팡은 대기 화면 없이 바로(2026-11-23) */
  },true);
  document.addEventListener("click",function(e){
    var a=e.target.closest("a[data-ap]"); if(!a) return;
    e.preventDefault(); ga("apply_open",{item_id:a.dataset.id,page:"share"}); popup(a);
  },true);
})();
