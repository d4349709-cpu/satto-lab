/* 생각이 숲숲 – 화면 */
(function () {
'use strict';
var LC = ['#C8432B', '#E8873A', '#F2C94C', '#8DBF6A', '#2F6B4F'], LN = ['매우 아니다', '아니다', '반반', '그렇다', '매우 그렇다'], LG = ['매우 아니라고', '아니라고', '반반이라고', '그렇다고', '매우 그렇다고'];
/* 단계 이름: 할 일(SN)은 크게, 숲 이름(FN)은 작게 */
var SN = ['이유 쓰기', '친구 글 읽기', '친구 글에 답하기', '내 글 고쳐 쓰기', '새 질문 만들기'], FN = ['뿌리 내리기', '숲 둘러보기', '꽃 피우기', '열매 맺기', '씨앗 받기'], SH = ['내 생각과 이유를 써요', '친구 글을 읽고 물을 줘요', '친구 글에 답을 보내요', '답을 읽고 내 글을 고쳐요', '새로 궁금한 질문을 남겨요'];
var E = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
var im = function (n, c) { return '<img src="img/' + n + '.webp" alt="" class="' + (c || '') + '">'; };
var leaf = function (l) { var c = l >= 0 ? LC[l] : '#8DBF6A'; return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4C30 10 34 22 20 36 6 22 10 10 20 4z" fill="' + c + '" stroke="#4A3426" stroke-width="2.5"/><path d="M20 8v26" stroke="#4A3426" stroke-width="1.8"/></svg>'; };
var tree = function (p, answered) {                       // 씨앗 → 어린 나무 → 꽃 → 열매
  if (!p || !p.x) return 't1'; var l = p.l1 === undefined ? p.l : p.l1;
  if (p.f || (p.x1 && p.x1 !== p.x)) return 't5'; if (answered) return l >= 0 ? 't4_' + (4 - l) : 't4'; return l >= 0 ? 't3_' + (4 - l) : 't3';
};
var SP = '<svg viewBox="0 0 30 28"><path d="M15 27V14" stroke="#4A3426" stroke-width="2.6" stroke-linecap="round"/><path d="M15 16c-2-7-10-8-13-4 3 6 10 7 13 4z" fill="#8DBF6A" stroke="#4A3426" stroke-width="2"/><path d="M15 14c2-7 10-8 13-4-3 6-10 7-13 4z" fill="#5E8C3A" stroke="#4A3426" stroke-width="2"/></svg>';
var QI = '<svg class="qi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v3M17 21h4M14 20v1"/></svg>';
var LOGO = '<div class="logo">생각이 <em><span class="ss">' + SP + '숲</span><span class="ss">' + SP + '숲</span></em></div>';
/* 숫자마다 같은 너비의 칸에 넣어, 시간이 줄어도 글자가 좌우로 움직이지 않아요 */
var tmh = function (t) { return /\d:\d/.test(t) ? t.replace(/\d/g, '<i class="tmd">$&</i>') : E(t); }, tmSet = function (e, t) { if (e && e.textContent !== t) e.innerHTML = tmh(t); };
/* 서버 시각과 이 기기 시각의 차이. 답이 늦게 온 만큼 시계가 뒤로 갔다 오지 않게, 가장 빨리 온 답을 기준으로 삼아요 */
var clkOff = function () { var v = null; return function (srv, sent) { var lo = srv - Date.now(), hi = srv - sent; v = v === null ? lo : Math.min(Math.max(v, lo), Math.max(hi, lo)); return v; }; };
var PAUSE = '<svg class="tmi" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="4.5"/></svg>', PLAY = '<svg class="tmi" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>', BACK = '<svg class="tmi" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3"/></svg>';
var mmss = function (ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); };
var cur = function (st, D, now) { if (!st) return { i: -1, left: 0 }; if (st.i > 4) return { i: 5, left: 0 }; if (st.paused) return { i: st.i, left: st.left, paused: 1 }; var i = st.i, e = st.end; while (now >= e && i < 5) { i++; if (i < 5) e += D[i] * 1000; } return i > 4 ? { i: 5, left: 0 } : { i: i, left: e - now }; };
var store = function (box) { return { get: function (k) { try { return JSON.parse(box.getItem(k)); } catch (e) { return null; } }, set: function (k, v) { try { v === null ? box.removeItem(k) : box.setItem(k, JSON.stringify(v)); } catch (e) {} } }; };
/* 누르는 사이에 화면이 새로 그려지면 누른 것이 사라져요 → 손을 뗄 때까지 미뤄요 */
var PR = 0, PQ = [], flush = function () { PR = 0; var q = PQ; PQ = []; q.forEach(function (f) { f(); }); };
window.addEventListener('pointerdown', function () { PR = Date.now(); }, true);
window.addEventListener('click', function () { PR = 0; setTimeout(flush, 0); }, true);
['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { setTimeout(flush, 120); }, true); });
var held = function (f) { if (!PR || Date.now() - PR > 1500) return false; if (PQ.indexOf(f) < 0) PQ.push(f); return true; };
var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
var sents = function (t) { return String(t || '').split(/(?<=[.!?。])\s+|\n+/).map(function (x) { return x.trim(); }).filter(Boolean); };
var dice = function (a, b) { var g = function (s) { s = s.replace(/\s/g, ''); var o = []; for (var i = 0; i < s.length - 1; i++) o.push(s.substr(i, 2)); return o; }, x = g(a), y = g(b), n = 0, c = y.slice(); x.forEach(function (k) { var i = c.indexOf(k); if (i >= 0) { n++; c.splice(i, 1); } }); return x.length + y.length ? 2 * n / (x.length + y.length) : 0; };
var diff = function (a, b) { var A = sents(a); return sents(b).map(function (s) { if (A.indexOf(s) >= 0) return { t: s, k: '' }; return { t: s, k: A.some(function (x) { return dice(x, s) >= .45; }) ? 'e' : 'n' }; }); };

/* 서버와 이야기하기 */
function httpApi(url) {
  return function (o, ms) {
    var ab = new AbortController(), t = setTimeout(function () { ab.abort(); }, ms || 16000);
    return fetch(url, { method: 'POST', body: JSON.stringify(o), signal: ab.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit' }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  };
}
/* 붐비면 조금 기다렸다 다시. 같은 rid 라서 두 번 저장되지 않아요 */
function sure(api, o, n) {
  var k = 0, go = function () {
    return api(o).catch(function () { return { ok: false, code: 'NET', error: '인터넷이 잠깐 끊겼어요.' }; }).then(function (r) {
      if (r.ok || (r.code !== 'NET' && r.code !== 'BUSY') || ++k >= (n || 6)) return r;
      return wait(Math.min(8000, 500 * Math.pow(1.8, k)) * (.6 + Math.random() * .8)).then(go);
    });
  }; return go();
}
/* 거친 말: 서버(Code.gs)와 같은 규칙. 보내기 전에 먼저 알아봐서 막힌 글에 축하 창이 뜨지 않게 해요. 서버 쪽을 고치면 여기도 똑같이 고쳐요 */
var BADMSG = '친구가 읽기에 거친 말이 있어요. 다른 말로 바꿔 주세요.';
var BAD = /씨+(발|팔|벌)(?!라|려|아)|(^|\s|아|존나|야)시+(발(?!점|역|달|전|생|명|표|견|행|매|굽|차|택시|자동차|원|효|음|언|사|을|이|로|포|탄|걸)|팔(?!이|을|꿈|찌|짱)|벌(?!이|을|레|금|집|써|떼|어))|[ㅅㅆ]\s*ㅂ|ㅂ\s*ㅅ|ㅄ|ㅈ\s*ㄹ|ㄲ\s*ㅈ|병신(?!년|양|처분)|븅신|빙신|지랄(?!탄)|존나|존내|개(새끼|색기|색끼|쉐이|소리(?!를 내|가 나))|(^|\s)[이저그]\s?새끼(?!는|손|발|줄|를|가|의|와|도)|새끼(야|들아|네)|좆|(니|느)\s?(애미|에미|금마)|느금|엠창|창녀|썅|쌍년|미친\s?(놈|새끼)|미친년(?!도)|(입\s?|아가리\s?)닥쳐|닥쳐라|뒈져|나가\s?(죽어|뒤져)|찐따|\b(fuck|shit|bitch)/i;
function rude(t) { return BAD.test(String(t || '').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z\s]/g, '')); }
var rid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };

/* 처음 한 번만 보여 주는 사용 안내 */
var AR = '<i class="gar"></i>', GUIDE = {
  s: [['내 나무가 다섯 걸음 자라요', '선생님 타이머를 따라 한 단계씩 자라요.', function () { return im('hole') + AR + im('t3') + AR + im('t4') + AR + im('t5'); }],
    ['입장을 고르고 이유를 써요', '선택 질문이면 가까운 잎을 고르고, 여는 질문이면 내 생각을 써요. 그다음 <b>왜냐하면</b>으로 이유를 써요.', function () { return [0, 1, 2, 3, 4].map(leaf).join(''); }],
    ['친구 글에 답하면 꽃이 피어요', '나와 다른 생각도 읽고, 반박·찬성 중 하나로 답해요.', function () { return im('t3') + AR + im('t4'); }],
    ['고쳐 쓰면 열매가 열려요', '처음 글에 새 문장을 넣거나 고쳐요. 잎을 바꿔도 괜찮아요.', function () { return im('t4') + AR + im('t5'); }],
    ['친구에게는 별명만 보여요', '학번은 선생님만 봐요.', function () { return im('mascot'); }]],
  t: [['반을 만들고 질문을 써요', '수업을 만들면 QR과 반 코드가 떠요. 학생은 찍거나 써서 들어와요.', function () { return im('hole') + AR + im('t2'); }],
    ['시간이 되면 저절로 넘어가요', '선생님은 <b>멈춤 · +1분</b>만 눌러요.', function () { return im('t3') + AR + im('t4') + AR + im('t5'); }],
    ['반 숲으로 한눈에 봐요', '나무를 누르면 글이 열려요. 좋은 글엔 햇살, 장난 글은 잠깐 가리기.', function () { return [4, 1, 2, 0, 3].map(function (i) { return im('t4_' + i); }).join(''); }],
    ['반은 이 컴퓨터가 기억해요', '다른 컴퓨터에서도 쓰려면 ‘보관·옮기기’를 눌러요. 함께 쓰는 컴퓨터라면 쓰고 나서 내 반을 빼 주세요.', function () { return im('mascot'); }]]
};
function guide(root, k, db, done) {
  if (db.get('soop.guide.' + k)) { done(); return; }
  var L = GUIDE[k], n = 0, v = document.createElement('div'); v.className = 'ov gd'; root.appendChild(v);
  var end = function () { db.set('soop.guide.' + k, 1); v.remove(); done(); };
  var show = function () { var g = L[n]; v.innerHTML = '<div role="dialog" aria-label="사용 안내"><div class="bar"><small style="flex:1;text-align:left">사용 안내 ' + (n + 1) + ' / ' + L.length + '</small><button class="btn sm" data-x="0">건너뛰기</button></div><div class="gdi">' + g[2]() + '</div><h2>' + g[0] + '</h2><p>' + g[1] + '</p><button class="btn go big" data-x="1">' + (n < L.length - 1 ? '다음' : '시작하기') + '</button></div>'; };
  v.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === '1' && ++n < L.length) show(); else end(); }; show();
}

/* QR 에 든 글에서 반 코드만 꺼내요. 주소로 옮겨 가지는 않아요 */
var qrCode = function (t) { t = String(t || '').trim(); var m = t.match(/[?&]c=([A-Za-z0-9]{4,8})(?:[&#]|$)/); if (m) return m[1].toUpperCase(); return /^[A-Za-z0-9]{5}$/.test(t) ? t.toUpperCase() : ''; };
var jsqr = null, loadQR = function () { return jsqr || (jsqr = new Promise(function (ok, no) { if (window.jsQR) return ok(window.jsQR); var s = document.createElement('script'); s.src = 'jsqr.js'; s.onload = function () { ok(window.jsQR); }; s.onerror = function () { jsqr = null; s.remove(); no(); }; document.head.appendChild(s); })); };
function scan(root, done) {
  var v = document.createElement('div'), dead = false, st = null, tm = 0, cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  v.className = 'ov qs'; v.innerHTML = '<div role="dialog" aria-label="QR 찍기"><b class="qm" role="status">카메라를 여는 중이에요…</b><div class="qv"><video playsinline muted></video><i></i></div><div class="two"><label class="btn big">사진으로 찍기<input type="file" accept="image/*" capture="environment"></label><button class="btn big" data-x>닫기</button></div></div>'; root.appendChild(v);
  var vd = v.querySelector('video'), box = v.querySelector('.qv'), msg = function (t) { v.querySelector('.qm').textContent = t; };
  var stop = function () { if (dead) return; dead = true; clearTimeout(tm); if (st) st.getTracks().forEach(function (t) { t.stop(); }); v.remove(); };
  var hit = function (t) { var c = qrCode(t); if (!c) { msg('우리 반 QR이 아니에요. 다시 비춰 주세요.'); return false; } stop(); done(c); return true; };
  var read = function (src, w, h, max) { var k = Math.min(1, max / Math.max(w, h)); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); cx.drawImage(src, 0, 0, cv.width, cv.height); return loadQR().then(function (Q) { var r = Q(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); return r && r.data; }); };
  var loop = function () { if (dead) return; var go = function () { if (!dead) tm = setTimeout(loop, 160); }; if (vd.readyState < 2 || !vd.videoWidth) return go(); read(vd, vd.videoWidth, vd.videoHeight, 640).then(function (t) { if (dead || (t && hit(t))) return; go(); }).catch(function () { msg('인터넷이 잠깐 끊겼어요. 반 코드를 직접 써도 돼요.'); go(); }); };
  var none = function (e) { if (dead) return; box.hidden = true; msg(e && e.name === 'NotAllowedError' ? '카메라가 막혀 있어요. ‘사진으로 찍기’를 누르거나 닫고 반 코드를 직접 써 주세요.' : '카메라를 열 수 없어요. ‘사진으로 찍기’를 누르거나 닫고 반 코드를 직접 써 주세요.'); };
  v.querySelector('[data-x]').onclick = stop;
  v.querySelector('input').onchange = function () { var f = this.files[0], u; if (!f) return; this.value = ''; msg('사진을 읽는 중이에요…'); u = URL.createObjectURL(f); var i = new Image(); i.onload = function () { read(i, i.naturalWidth, i.naturalHeight, 1000).then(function (t) { return t || read(i, i.naturalWidth, i.naturalHeight, 1800); }).then(function (t) { if (dead) return; if (t) hit(t); else msg('QR을 찾지 못했어요. 더 가까이, 또렷하게 찍어 주세요.'); }).catch(function () { msg('읽지 못했어요. 반 코드를 직접 써 주세요.'); }).then(function () { URL.revokeObjectURL(u); }); }; i.onerror = function () { URL.revokeObjectURL(u); msg('사진을 열지 못했어요. 반 코드를 직접 써 주세요.'); }; i.src = u; };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { none(); return stop; }
  navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }).then(function (s) { if (dead) { s.getTracks().forEach(function (t) { t.stop(); }); return; } st = s; vd.srcObject = s; return vd.play().then(function () { msg('칠판이나 학습지의 반 QR을 네모 안에 비춰요'); loop(); }); }).catch(none);
  return stop;
}

/* ════════ 학생 ════════ */
function Student(root, api, o) {
  var S = this; o = o || {}; root.classList.add('soop', 's'); root.innerHTML = '<div class="pg"></div>';
  var pg = root.firstChild, db = o.store || store(localStorage), me = db.get('soop.me'), L = null, vt = null, HB = null, keepMe = null, off = 0, loc = {}, view = '', busy = false, fails = 0, tmr = 0, tab = -1, ansTo = null, ansI = 0, ls = { n: 6, y: 0, k: '', o: [] }, ansG = 0, stg = null, outAt = 0, outSum = 0, dead = false, joinCode = o.code || '';
  var now = function () { return Date.now() + off; }, C = function () { return L ? cur(L.st, L.durs, now()) : { i: -1, left: 0 }; }, open = function () { return L && L.kind === 'open'; };
  var lk = function () { return 'soop.d.' + (L && L.lid) + '.' + (me && me.sid); };
  var save = function () { db.set(lk(), loc); };
  if (me && joinCode && me.code !== joinCode) me = null; if (o.demo) S.demo = true;

  /* 내 글 = 서버에 있는 것 + 방금 이 기기에서 낸 것 */
  function my() {
    var v = (L && L.view) || {}, s = v.me || {}, m = { x: s.x, l: s.l, x1: s.x1, l1: s.l1, seed: s.seed, hide: s.hide, redo: s.redo, sun: s.sun };
    if (loc.root) { m.x = loc.root.x; m.l = loc.root.l; } if (loc.fruit) { m.x1 = loc.fruit.x; m.l1 = loc.fruit.l; } if (loc.seed) m.seed = loc.seed; if (loc.redo && s.hide) m.redo = 1; else if (!s.hide) loc.redo = 0;
    var sent = (v.sent || []).slice(); (loc.sent || []).forEach(function (a) { if (!sent.some(function (b) { return b.to === a.to && b.x === a.x; })) sent.push(a); }); m.sent = sent;
    m.wet = (v.wet || []).concat((loc.wet || []).filter(function (w) { return (v.wet || []).indexOf(w) < 0; })); m.got = v.got || []; return m;
  }
  function put(t, d, r) { return sure(api, { a: 'put', code: me.code, sid: me.sid, key: me.key, lid: L.lid, t: t, d: d, rid: r || rid() }); }

  var clk0 = clkOff();
  function poll(quick) {
    clearTimeout(tmr); if (dead || !me) return;
    var d = pg.querySelector('.ta'), sent = Date.now();
    api({ a: 'poll', code: me.code, sid: me.sid, key: me.key, k: L && L.k, lid: L && L.lid, n: d && L && C().i < 5 && C().i >= 0 ? d.value.trim().length : 0, out: outAt ? 1 : 0, os: Math.round((outSum + (outAt ? Date.now() - outAt : 0)) / 1000) }).then(function (r) {
      if (dead) return; if (r.now) off = clk0(r.now, sent);
      if (!r.ok) { if (r.code === 'AUTH' || r.code === 'CODE') { S.leave(); return; } throw r; }
      fails = 0; offline(false);
      vt = r.vt || null; if (r.wait) { if (L) { L = null; loc = {}; } }
      else if (r.same) { L.st = r.st; L.durs = r.durs; }
      else { var nw = !L || L.lid !== r.lid; L = r; if (nw) { var pl0 = loc.pl0; loc = db.get(lk()) || {}; if (pl0 && !loc.pl) loc.pl = pl0; stg = null; ansTo = null; tab = -1; view = ''; posting = false; } }
      draw(); if (loc.box && loc.box.length) flushBox();
    }).catch(function () { fails++; if (fails > 1) offline(true); }).then(function () {
      if (dead) return; var i = C().i, base = o.fast || (document.hidden ? 15000 : vt && !live() ? 3200 : i === 0 ? 6500 : i === 5 ? 12000 : 4500);
      tmr = setTimeout(poll, fails ? Math.min(20000, 2000 * Math.pow(1.7, fails)) * (.7 + Math.random() * .6) : base * (.85 + Math.random() * .4));
    });
  }
  function offline(on) { var e = root.querySelector('.off:not(.bx)'); if (on && !e) { e = document.createElement('div'); e.className = 'off'; e.textContent = '다시 연결하는 중 · 글은 이 기기에 남아 있어요'; root.appendChild(e); } else if (!on && e) e.remove(); }

  function tick() {
    if (dead) return; var c = C(), k = pg.querySelector('.clk'); if (k) { var ov = over(), ct = ov ? '계속 써도 돼요' : c.paused ? '잠깐 멈춤' : mmss(c.left); tmSet(k, ct); k.hidden = !ct; k.classList.toggle('hot', !ov && !c.paused && c.left < 30000); }
    if (HB) { HB.tick(); var vs = vt && !live() ? HB.stage() : ''; if (vs !== S.vs) { S.vs = vs; if (view === 'vote') { draw(); setTimeout(poll, 300 + Math.random() * 1500); } } }
    if (L && stg !== c.i) { if (HB && c.i > 4 && stg !== null) HB.fresh(); var was = stg; stg = c.i; tab = -1; if (ansI === 1) ansTo = null; ls.k = ''; if (was !== null && was >= 0 && c.i > was) { if (sup() && c.i > 4) [0, 2, 3, 4].forEach(autoSend); else if (!over()) autoSend(was); } draw(); if (was !== null) { clearTimeout(tmr); tmr = setTimeout(poll, 300 + Math.random() * (o.fast ? 100 : 3500)); } }
  }
  /* 시간이 끝나면 쓰던 글을 저절로 내요. 30명이 같은 순간에 몰리지 않게 조금씩 어긋나게 */
  function later(t, d, j) { (loc.box = loc.box || []).push({ t: t, d: d, r: rid(), at: Date.now() + j }); save(); setTimeout(flushBox, j); }
  function autoSend(was) {
    var dr = loc.dr || {}, m = my(), j = o.fast ? 50 : Math.random() * 6000;
    if (was === 0 && !m.x && (dr.x || '').trim().length >= (sup() ? 2 : 10) && (open() || dr.l >= 0)) { var r0 = { x: dr.x.trim(), l: open() ? -1 : dr.l }; loc.root = r0; save(); later('root', r0, j); }
    if (was === 2 && loc.adr && ansOk(loc.adr.x)) { var a = { to: loc.adr.to, g: loc.adr.g, x: loc.adr.x.trim() }; loc.sent = (loc.sent || []).concat(a); loc.adr = null; save(); later('ans', a, j); }
    if (was === 3 && m.x && !m.x1 && dr.x1 && dr.x1.trim().length >= 10) { var f = { x: dr.x1.trim(), l: open() ? -1 : (dr.l1 === undefined ? m.l : dr.l1) }; loc.fruit = f; save(); later('fruit', f, j); }
    if (was === 4 && !m.seed && (dr.sd || '').trim().length >= 5) { loc.seed = dr.sd.trim(); save(); later('seed', { x: loc.seed }, j); }
  }

  /* 지지대: 선생님이 세워 준 학생은 시간이 끝나도 쓰던 것을 계속 써요 (화면에 지지대라는 말은 안 나와요) */
  var sup = function () { return !!(L && L.view && L.view.sup); };
  var over = function () { var i = C().i; return sup() && i < 5 && ((view === 'write' && i > 0 && !my().x) || (view === 'answer' && i > 2) || (view === 'fruit' && i > 3)); };
  function sunny() {                                       // 햇살을 받으면 화면에 빛이 한 번 내려와요. 쓰던 것은 막지 않아요
    var on = my().sun; pg.classList.toggle('lit', !!on); if (!on) { if (loc.sf) { loc.sf = 0; save(); } return; } if (loc.sf) return; loc.sf = 1; save();
    var v = document.createElement('div'); v.className = 'sfx'; v.setAttribute('role', 'status'); v.innerHTML = '<p>' + im('acc_sun2') + '선생님이 햇살을 비춰 줬어요</p>'; root.appendChild(v); setTimeout(function () { v.remove(); }, 4600);
  }
  var live = function () { var i = C().i; return !!L && i >= 0 && i < 5; };
  function which() {
    if (!me) return S.at || 'home'; if (HB) { if (live() && !S.free) S.tab = 'cls'; else if (S.tab !== 'cls') return 'h_' + S.tab; else if (vt && now() < vt.ve + 18e5) return 'vote'; } if (!L) return 'wait'; var i = C().i, m = my();
    if (i < 0) return 'wait'; if (i > 4) return 'end'; if (m.hide) return m.redo ? 'redo' : 'fix'; if (!m.x) return 'write';
    if (sup() && view === 'answer' && ansTo && i > 2 && (loc.adr || {}).x) return 'answer'; if (sup() && view === 'fruit' && !m.x1 && i > 3 && (loc.dr || {}).x1 !== m.x) return 'fruit';
    if (i === 0) return loc.edit ? 'write' : 'grown'; if (i === 1) return ansTo && ansI === 1 ? 'read' : 'look'; if (i === 2) return ansTo && ansI !== 1 ? 'answer' : 'flower';   // ansI = 글을 고른 단계

    if (i === 3) return m.x1 ? 'fruited' : 'fruit'; return m.seed ? 'basket' : loc.skip ? 'end' : 'seed';
  }
  function draw() { if (S.free && (S.tab === 'cls' || !live())) { S.free = 0; if (live()) o.step.stay(); } var w = which(); if (HB) HB.nav(!!me && (!live() || S.free) && w !== 'home' && w !== 'join', S.free); if (w !== view) { delete pg.dataset.hh; view = w; var f = document.activeElement; if (f && root.contains(f)) f.blur(); V[w](); pg.dataset.v = w; var t = pg.querySelector('.ta'); if (t) t.setSelectionRange(t.value.length, t.value.length); } else if (U[w] && !held(draw)) U[w](); nextBar(); if (L) { sunny(); if (loc.sp !== sup()) { loc.sp = sup(); var tk = pg.querySelector('.ta'); if (tk && tk._ck) tk._ck(); } } }
  var top = function (t, x) { var i = C().i; return '<div class="bar"><h2>' + t + (SN.indexOf(t) < 0 ? '' : '<small class="fnm">' + FN[SN.indexOf(t)] + '</small>') + '</h2><span class="clk" role="timer"></span><span class="stp">' + (x || (i >= 0 && i < 5 ? '<span class="chip">' + (i + 1) + ' / 5</span>' : '')) + '</span>' + (o.step ? '<button class="btn sm mnb" data-do="away">메뉴</button>' : '') + '</div>'; }, qbox = function () { return '<div class="q"><small>오늘의 질문</small>' + E(L.q) + '</div>'; };
  var leaves = function (on, was) { return open() ? '' : '<div class="lfs" role="group" aria-label="입장 고르기">' + LN.map(function (n, i) { return '<button class="lf' + (on === i ? ' on' : '') + '" data-do="leaf" data-i="' + i + '" aria-pressed="' + (on === i) + '">' + leaf(i) + n + (was === i ? '<span class="was">처음</span>' : '') + '</button>'; }).join('') + '</div>'; };
  var $ = function (q) { return pg.querySelector(q); };
  /* 답하기 문장 단추: 누르면 문장 틀이 들어가고, 쓰면 체크돼요. 이유는 꼭 있어야 보내져요 */
  var FR = [[['맞는 말', '네 말 중 ___ 는 맞아.', /네 말|맞아|맞는/], ['약한 곳', '그런데 ___ 라는 이유는 약해.', /그런데|하지만|약해/], ['내 이유', '왜냐하면 ___ 때문이야.', /왜냐하면|때문/]], [['같은 생각', '네 말처럼 ___.', /네 말|같은 생각/], ['하나 더', '게다가 ___ 도 있어.', /게다가|또/], ['내 이유', '왜냐하면 ___ 때문이야.', /왜냐하면|때문/]]];
  var ansOk = function (t) { t = t.trim(); return t.length >= 10 && t.indexOf('___') < 0 && /왜냐하면|때문/.test(t); };
  var best = function () {                               // 오늘 우리 반 나무: 답을 가장 많이 받은 글(같으면 햇살)
    var m = my(), a = ((L.view || {}).posts || []).map(function (p) { return { s: p.s, x: p.x, n: p.a[0] + p.a[1], u: p.sun || 0 }; }); if (m.x) a.push({ s: me.sid, x: m.x1 || m.x, n: m.got.length, u: m.sun ? 1 : 0 });
    a = a.filter(function (p) { return p.n > 0; }).sort(function (x, y) { return y.n - x.n || y.u - x.u || (x.s < y.s ? -1 : 1); }); return a.length ? '<div class="card bst"><small>오늘 우리 반 나무</small><p>“' + E(a[0].x) + '”</p></div>' : '';
  };
  function grow(img, t, s) { var v = document.createElement('div'); v.className = 'ov grw'; v.innerHTML = '<div role="dialog">' + im(img, 'tree') + '<h2>' + t + '</h2><p>' + s + '</p><button class="btn go big">확인</button></div>'; root.appendChild(v); var i = v.querySelector('img'); if (i.animate) i.animate([{ transform: 'scale(.3) translateY(30%)', opacity: 0 }, { transform: 'scale(1.12)' }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'ease-out' }); v.querySelector('button').onclick = function () { v.remove(); }; setTimeout(function () { v.remove(); }, 6000); }
  /* 보낼 것 상자: 기기에 적어 두고 차례로 보내요. 화면은 기다리지 않고, 껐다 켜도 이어서 보내요 */
  var posting = false;
  function send(b, t, d, done) {
    /* 막힐 글은 쓰던 화면에 그대로 두고, 선생님이 알 수 있게 서버에만 알려요 */
    if (rude(d.x)) { if (loc.rude !== d.x) { loc.rude = d.x; put(t, d); } toast(BADMSG); return; }
    done(); (loc.box = loc.box || []).push({ t: t, d: d, r: rid(), at: Date.now() }); save(); view = ''; draw(); flushBox(); }
  function flushBox() {
    var L0 = L && L.lid, x = (loc.box || [])[0]; if (posting || !x || !me || !L) { late(); return; } posting = true;
    put(x.t, x.d, x.r).then(function (r) {
      posting = false; if (dead || !L || L.lid !== L0) return;
      if (!r.ok && (r.code === 'NET' || r.code === 'BUSY')) { late(); setTimeout(flushBox, 4000 + Math.random() * 3000); return; }
      loc.box = loc.box.filter(function (y) { return y.r !== x.r; });
      if (!r.ok) { if (r.code === 'MOVED') { save(); poll(); return; } undo(x); var gw = root.querySelector('.ov.grw'); if (gw) gw.remove(); view = ''; draw(); toast(FN.reduce(function (t, f, k) { return t.replace(f, SN[k]); }, r.error)); }
      save(); late(); flushBox();
    });
  }
  function undo(x) { var dr = loc.dr = loc.dr || {}; if (x.t === 'root') { loc.root = null; dr.x = x.d.x; dr.l = x.d.l; } else if (x.t === 'fruit') { loc.fruit = null; dr.x1 = x.d.x; dr.l1 = x.d.l; } else if (x.t === 'seed') { loc.seed = null; dr.sd = x.d.x; } else if (x.t === 'ans') { loc.sent = (loc.sent || []).filter(function (a) { return a.to !== x.d.to || a.x !== x.d.x; }); loc.adr = { to: x.d.to, g: x.d.g, x: x.d.x }; } else if (x.t === 'fix') { loc.redo = 0; dr.fx = x.d.x; } }
  function late() { var x = (loc.box || [])[0], on = x && Date.now() - x.at > 7000, e = root.querySelector('.off.bx'); if (on && !e && !root.querySelector('.off')) { e = document.createElement('div'); e.className = 'off bx'; e.textContent = '글을 보내는 중이에요 · 화면을 닫지 마세요'; root.appendChild(e); } else if (!on && e) e.remove(); }
  function toast(t) { var e = document.createElement('div'); e.className = 'off'; e.setAttribute('role', 'alert'); e.textContent = t; root.appendChild(e); setTimeout(function () { e.remove(); }, 4500); }

  /* 체험하기에서만: 누르면 바로 다음 단계로 가는 단추. 할 일을 마치면 초록이 되고 시계도 빨라져요 */
  function nextBar() {
    if (!o.step) return; var i = C().i, w = view, m = L ? my() : null, old = pg.querySelector('.nxb');
    var ok = i >= 0 && i < 5 && ({ grown: 1, fruited: 1, basket: 1, look: 1, flower: 1 }[w] || (w === 'end' && i === 4)), did = ok && !(w === 'look' && !m.wet.length || w === 'flower' && !m.sent.length);
    if (!ok) { if (old) old.remove(); return; }
    if (!old) { old = document.createElement('button'); old.className = 'btn go big nxb'; old.dataset.do = 'nx'; var ed = w === 'grown' && $('[data-do=edit]'); if (ed) { var tw = document.createElement('div'); tw.className = 'two'; ed.replaceWith(tw); tw.append(ed, old); } else pg.appendChild(old); }
    old.classList.toggle('go', !!did); if (did && !old._d) { old._d = 1; o.step.done(i); }
    var t = i < 4 ? '다음 · ' + SN[i + 1] : '수업 마치기'; if (old.textContent !== t) old.textContent = t;
  }

  var V = {
    vote: function () { HB.vote(); }, h_wood: function () { HB.wood(); }, h_world: function () { HB.world(); }, h_goal: function () { HB.goal(); }, h_me: function () { HB.me(); },
    home: function () {
      var t = S.demo;
      pg.innerHTML = '<div class="grow hm0"><div class="hero">' + im('mascot') + LOGO + '<p><b>내가 심은 생각이<br>친구를 만나 꽃 피고 숲이 돼요.</b></p></div>' + (o.onTry ? '<div class="seg md"><button data-do="md" data-m="" class="' + (t ? '' : 'on') + '" aria-pressed="' + !t + '">시작하기</button><button data-do="md" data-m="1" class="' + (t ? 'on' : '') + '" aria-pressed="' + !!t + '">체험하기</button></div>' : '') + '<div class="role"><button data-do="stu">' + im('hole') + '학생<small>' + (t ? '예시 학생으로 보기' : '반 코드로 들어가기') + '</small></button><button data-do="tea">' + im('mascot') + '선생님<small>' + (t ? '예시 선생님으로 보기' : '반 만들기 · 기록') + '</small></button></div>' + (t && o.onPlay ? '<button class="btn big ply" data-do="play">가상 친구 29명과 수업해 보기</button>' : '') + '<p class="err hm" role="alert"></p></div>';
    },
    join: function () {
      var LG1 = (window.SOOP_WORLD || {}).LANG || {}, T = LG1[S.lang] || ['반 코드', '학번 · 선생님만 봐요', '별명 · 친구들에게 보여요', '숲으로 들어가기', '숲으로 들어가기'], LK = { ko: '한국어', vi: 'Tiếng Việt', id: 'Indonesia', es: 'Español', en: 'English', zh: '中文', ja: '日本語' };
      pg.innerHTML = '<div class="bar"><button class="btn sm" data-do="back">‹ 이전</button><h2>' + T[3] + '</h2><select class="in lgs" aria-label="말 고르기">' + Object.keys(LK).map(function (k) { return '<option value="' + k + '"' + (k === (S.lang || 'ko') ? ' selected' : '') + '>' + LK[k] + '</option>'; }).join('') + '</select></div><div class="grow jnb scroll">' + im('mascot', 'jnm') + '<div class="fld"><label for="jc">' + T[0] + '</label><div class="cdw"><input class="in" id="jc" maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="선생님이 알려 준 코드" value="' + E(joinCode) + '"><button class="btn" data-do="qr" aria-label="QR 찍어서 반 코드 넣기">' + QI + 'QR</button></div></div><label class="fld"><span>' + T[1] + '</span><input class="in" id="jn" maxlength="8" inputmode="numeric" autocomplete="off" placeholder="학번"></label><label class="fld"><span>' + T[2] + '</span><input class="in" id="jk" maxlength="6" autocomplete="off" placeholder="별명 2~6자"></label><p class="err" role="alert"></p><button class="btn go big" data-do="join">' + T[4] + '</button></div>'; $('.lgs').onchange = function () { var v = ['#jc', '#jn', '#jk'].map(function (q) { return $(q).value; }); S.lang = this.value; joinCode = v[0]; V.join(); $('#jn').value = v[1]; $('#jk').value = v[2]; };
    },
    wait: function () {
      pg.innerHTML = '<div class="bar"><h2>내 씨앗 심기</h2><span class="chip">' + E(me.subj ? me.subj + ' · ' : '') + E(me.cls) + '</span></div>' + (L && L.q ? qbox() : '') + '<div class="grow field" style="background-image:url(img/bg_field.webp)"><span class="msg">' + (loc.pl ? '선생님이 시작하면 숲이 열려요' : '씨앗을 끌어 심어요') + '</span></div><div class="pouch"><button class="seedp" aria-label="씨앗 심기">' + im('mascot') + '</button><span>' + E(me.nick) + '의 씨앗</span><button class="btn sm" data-do="leave" style="margin-left:auto">나가기</button></div>';
      var f = $('.field'), s = $('.seedp'), msg = $('.msg'), mv = !(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches), an = function (e, k, o) { if (mv && e.animate) return e.animate(k, o); }, put = function (tag, c, x, y, src) { var e = document.createElement(tag); e.className = c; if (src) { e.src = 'img/' + src + '.webp'; e.alt = ''; } e.style.left = x + '%'; e.style.top = y + '%'; f.appendChild(e); return e; };
      var name = function (x, y) { var b = put('b', 'mine', x, y); b.textContent = me.nick; return b; };
      if (loc.pl) { put('img', 'spr', loc.pl[0], loc.pl[1], 't2'); name(loc.pl[0], loc.pl[1]); s.hidden = true; return; }
      /* 구덩이: 뒤로 갈수록 작게. 가까이 끌고 가면 커지고, 놓으면 가장 가까운 곳에 떨어져요 */
      var H = [[24, 37, .74], [50, 34, .7], [76, 37, .74], [14, 58, .9], [38, 55, .88], [62, 55, .88], [86, 58, .9], [28, 78, 1.05], [72, 78, 1.05]].map(function (h) { var e = put('i', 'hol', h[0], h[1]); e.style.setProperty('--d', h[2]); e.at = h; e.onclick = function () { plant(e); }; return e; }), done = false, d = null;
      var near = function (e) { var b = null, m = 1e9; H.forEach(function (h) { var r = h.getBoundingClientRect(), k = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY); if (k < m) { m = k; b = h; } }); return b; }, hot = function (h) { H.forEach(function (x) { x.classList.toggle('hot', x === h); }); };
      var inF = function (e) { var r = f.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
      var plant = function (h) {
        if (done) return; done = true; var x = h.at[0], y = h.at[1]; loc.pl = [x, y]; if (L) save(); else loc.pl0 = loc.pl; hot(null); s.classList.remove('drag'); s.style.transform = ''; s.hidden = true; H.forEach(function (q) { q.classList.add('hoff'); }); h.hidden = true; msg.hidden = true;
        var g = put('img', 'spr sd', x, y, 't1');
        an(g, [{ transform: 'translateY(-5em) scale(.8)', opacity: .5 }, { transform: 'translateY(0) scale(1.18,.78)', offset: .6, opacity: 1 }, { transform: 'scale(.94,1.1)', offset: .8 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.4,0,.6,1)' });
        setTimeout(function () {                          // 톡: 흙이 튀고 이름표가 붙어요
          if (navigator.vibrate) try { navigator.vibrate(25); } catch (e) {}
          for (var i = 0; mv && i < 14; i++) (function () { var c = put('i', 'dirt', x, y), a = Math.PI * (1 + Math.random()), q = 26 + Math.random() * 30; an(c, [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(' + Math.cos(a) * q + 'px,' + Math.sin(a) * q + 'px)', offset: .55 }, { transform: 'translate(' + Math.cos(a) * q * 1.3 + 'px,' + (Math.sin(a) * q * .4 + 8) + 'px)', opacity: 0 }], { duration: 640, easing: 'ease-out', fill: 'forwards' }); setTimeout(function () { c.remove(); }, 660); })();
          var o = put('b', 'tok', 50, 16); o.textContent = '톡! 심었어요'; an(o, [{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1.1)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,0)', opacity: 1, offset: .85 }, { transform: 'translate(-50%,-.6em)', opacity: 0 }], { duration: 1700, fill: 'forwards' }); setTimeout(function () { o.remove(); }, 1700); an(name(x, y), [{ opacity: 0 }, { opacity: 1 }], 400);
        }, 460);
        setTimeout(function () { g.src = 'img/t2.webp'; g.classList.remove('sd'); an(g, [{ transform: 'scale(.15)' }, { transform: 'scale(1.25,1.15)', offset: .6 }, { transform: 'scale(.95)', offset: .8 }, { transform: 'none' }], { duration: 760, easing: 'ease-out' }); msg.textContent = '새싹이 났어요 · 곧 숲이 열려요'; msg.hidden = false; }, 1250);
      };
      s.onpointerdown = function (e) { e.preventDefault(); d = [e.clientX, e.clientY, 0]; s.setPointerCapture(e.pointerId); s.classList.add('drag'); };
      s.onpointermove = function (e) { if (!d) return; d[2] = Math.max(d[2], Math.abs(e.clientX - d[0]) + Math.abs(e.clientY - d[1])); s.style.transform = 'translate(' + (e.clientX - d[0]) + 'px,' + (e.clientY - d[1]) + 'px) scale(1.25) rotate(-10deg)'; hot(inF(e) ? near(e) : null); };
      s.onpointerup = s.onpointercancel = function (e) { if (!d) return; var tap = d[2] < 8; d = null; s.classList.remove('drag'); s.style.transform = ''; hot(null); if (e.type === 'pointercancel') return; if (tap) plant(H[4]); else if (inF(e)) plant(near(e)); };
      s.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') plant(H[4]); };
    },
    write: function () {
      var dr = loc.dr = loc.dr || {}, m = my(), late = C().i > 0 && !sup(); if (loc.edit) { dr.x = m.x; dr.l = m.l; }
      if (dr.x === undefined) dr.x = ''; if (dr.l === undefined) dr.l = -1;
      pg.innerHTML = top(SN[0]) + qbox() + (late ? '<p><b>먼저 내 생각을 써야 친구 숲에 들어갈 수 있어요.</b></p>' : '') + leaves(dr.l) + '<textarea class="ta grow" maxlength="300" placeholder="' + (open() ? '내 생각과 이유를 써요. 왜냐하면 ' : '입장을 고르고 이유를 써요. 왜냐하면 ') + '">' + E(dr.x) + '</textarea><div class="cnt"><span><b></b> / 300자<i></i></span><button class="btn sm" data-do="more">이유 하나 더</button></div><p class="err" role="alert"></p><button class="btn go big" data-do="root">나무로 키우기</button>'; wr();
    },
    grown: function () { var m = my(); pg.innerHTML = top('내 나무') + '<div class="grow mid scroll">' + im(tree(m), 'tree') + '<h2>어린 나무가 됐어요</h2><p class="card" style="text-align:left;white-space:pre-wrap;max-width:32em">' + E(m.x) + '</p><small class="wn"></small></div><button class="btn big" data-do="edit">고쳐 쓰기</button>'; U.grown(); },
    look: function () { pg.innerHTML = top(SN[1]) + qbox() + '<div class="lkw"></div>' + tabs() + '<div class="grow scroll list"></div>'; U.look(); seen(); },
    read: function () {                                    // 휴대폰: 고른 글을 한 장으로
      var p = post(ansTo); if (!p) { ansTo = null; view = ''; return draw(); } if ((loc.rd = loc.rd || []).indexOf(ansTo) < 0) { loc.rd.push(ansTo); save(); }   // 열어 본 글에만 물을 줄 수 있어요
      pg.innerHTML = top(SN[1]) + '<div class="rdq">' + qbox() + '</div>' + rdn() + '<div class="card rdc grow scroll"><div class="hd">' + im(tree(p, p.b)) + '<b>' + E(p.n) + '</b>' + (p.l >= 0 ? '<small>' + LN[p.l] + '</small>' : '') + '</div><p>' + E(p.x) + '</p></div><div class="two rdb"><button class="btn big" data-do="list">목록</button><span></span></div>'; U.read();
    },
    flower: function () { pg.innerHTML = top(SN[2]) + '<div class="gotb"></div>' + tabs() + '<div class="grow scroll list"></div>'; U.flower(); seen(); },
    answer: function () {
      var p = post(ansTo), mine = my().sent.filter(function (a) { return a.to === ansTo; })[0], d; if (!p) { ansTo = null; view = ''; return draw(); }
      if (mine || my().sent.length >= 5) { pg.innerHTML = top('답하기') + rdn() + '<div class="card rdc grow scroll"><div class="hd">' + im(tree(p, p.b)) + '<b>' + E(p.n) + '</b>' + (p.l >= 0 ? '<small>' + LN[p.l] + '</small>' : '') + '</div><p>' + E(p.x) + '</p>' + (mine ? '<div class="rda"><span class="chip">내 답 · ' + (mine.g ? '찬성' : '반박') + '</span><p>' + E(mine.x) + '</p></div>' : '<small>답은 다섯 번까지 보낼 수 있어요.</small>') + '</div><button class="btn big" data-do="list">목록</button>'; return; }
      if (loc.adr && loc.adr.to !== ansTo) { keep(); loc.adr = null; } d = loc.adr || (loc.adr = (loc.ads || {})[ansTo] || { to: ansTo, g: 0, x: '' });
      pg.innerHTML = top('답하기') + rdn() + '<div class="quote scroll"><b>' + E(p.n) + (p.l >= 0 ? ' · ' + LN[p.l] : '') + '</b><br>' + E(p.x) + '</div>' + (p.a[0] + p.a[1] ? '<div class="row1"><small>이 글에 달린 답</small><span class="chip">반박 ' + p.a[0] + '</span><span class="chip">찬성 ' + p.a[1] + '</span></div>' : '') + '<div class="seg"><button data-do="kind" data-g="0">반박하기</button><button data-do="kind" data-g="1">찬성하기</button></div><div class="frs"></div><textarea class="ta grow" maxlength="200" placeholder="위 단추를 눌러 문장을 시작해요">' + E(d.x) + '</textarea><div class="cnt"><span><b></b> / 200자</span></div><p class="err" role="alert"></p><div class="two" style="grid-template-columns:1fr 2fr"><button class="btn big" data-do="list">목록</button><button class="btn go big" data-do="ans">답 보내기</button></div>'; ak();
    },
    fruit: function () {
      var m = my(), dr = loc.dr = loc.dr || {}; if (dr.x1 === undefined) { dr.x1 = m.x; dr.l1 = m.l; }
      pg.innerHTML = top(SN[3]) + qbox() + '<div class="gotb"></div>' + leaves(dr.l1, m.l) + '<textarea class="ta grow" maxlength="300">' + E(dr.x1) + '</textarea><div class="cnt"><span><b></b> / 300자<i></i></span><button class="btn sm" data-do="more">이유 하나 더</button></div><p class="err" role="alert"></p><div class="two"><button class="btn big" data-do="same">그대로 내기</button><button class="btn go big" data-do="fruit">고쳐서 내기</button></div>'; U.fruit(); wr();
    },
    fruited: function () { var m = my(); pg.innerHTML = top(SN[3]) + '<div class="grow mid scroll">' + im(tree(m, m.sent.length), 'tree') + '<h2>' + (m.x1 !== m.x ? '열매가 열렸어요' : '생각을 지켰어요') + '</h2>' + cmp(m) + best() + '</div>'; },
    seed: function () { var dr = loc.dr = loc.dr || {}; pg.innerHTML = top(SN[4], '<button class="btn sm" data-do="skip">건너뛰기</button>') + '<div class="grow mid">' + im('mascot', 'tree') + '<h2>더 궁금해진 것이 있나요?</h2><div class="frs sqs">' + ['왜<i> ~일까</i>?', '만약<i> ~라면</i>?', '나라면?', '어떻게<i> 생각해</i>?'].map(function (t, i) { return '<button data-do="sq" data-i="' + i + '">' + t + '</button>'; }).join('') + '</div><input class="in" id="sd" maxlength="60" placeholder="새 질문 하나를 써요" value="' + E(dr.sd || '') + '"><p class="err" role="alert"></p></div><button class="btn go big" data-do="seed">바구니에 넣기</button>'; $('#sd').oninput = function () { dr.sd = this.value; save(); $('[data-do=seed]').disabled = this.value.trim().length < 5; }; $('#sd').oninput(); },
    basket: function () { pg.innerHTML = top('씨앗 바구니') + '<p><b>나도 궁금한 질문에 물을 줘요.</b></p><div class="grow scroll list"></div>'; U.basket(); },
    fix: function () { var m = my(), dr = loc.dr = loc.dr || {}, x = m.x1 || m.x; if (dr.fx === undefined) dr.fx = x; pg.innerHTML = '<div class="bar"><h2>다시 써 볼까요?</h2></div>' + qbox() + '<p><b>선생님이 잠깐 가렸어요. 고쳐서 다시 내면 선생님이 보고 열어 줘요.</b></p><textarea class="ta grow" maxlength="300">' + E(dr.fx) + '</textarea><p class="err" role="alert"></p><button class="btn go big" data-do="fix">다시 내기</button>'; var t = $('.ta'); t.oninput = function () { dr.fx = t.value; save(); $('[data-do=fix]').disabled = t.value.trim().length < 10 || t.value.trim() === x; }; t.oninput(); },
    redo: function () { pg.innerHTML = '<div class="grow mid">' + im('cloud_cover', 'tree') + '<h2>다시 냈어요</h2><p>선생님이 보고 있어요. 조금만 기다려요.</p></div>'; },
    end: function () { pg.innerHTML = '<div class="bar"><h2>오늘 자란 내 나무</h2><button class="btn sm" data-do="leave">나가기</button></div><div class="grow scroll list ed"></div>'; U.end(); }
  };
  var U = {
    grown: function () { var v = L.view || {}, e = $('.wn'); if (e) e.textContent = '지금까지 ' + (v.n || 1) + '명이 나무를 키웠어요'; },
    look: function () { wood(); list(function (p, m) { var on = m.wet.indexOf(p.s) >= 0; if (ph() && !on && (loc.rd || []).indexOf(p.s) < 0) return '<button class="btn sm act" data-do="rd" data-s="' + p.s + '">읽기</button>'; return '<button class="btn sm act wet" data-do="drop" data-s="' + p.s + '"' + (on || m.wet.length >= 3 ? ' disabled' : '') + '>' + (on ? '물 줬어요' : '물 주기') + '</button>'; }); },
    flower: function () { got(); same1(); list(function (p, m) { var on = m.sent.some(function (a) { return a.to === p.s; }); return on ? '<span class="chip act">' + (ph() ? '답함' : '답했어요') + '</span>' : '<button class="btn sm go act" data-do="to" data-s="' + p.s + '"' + (m.sent.length >= 5 ? ' disabled' : '') + '>답하기</button>'; }); },
    fruit: function () { got(); },
    read: function () { var m = my(), on = m.wet.indexOf(ansTo) >= 0, e = $('.rdb>:last-child'), h = '<button class="btn big wet" data-do="drop" data-s="' + ansTo + '"' + (on || m.wet.length >= 3 ? ' disabled' : '') + '>' + (on ? '물 줬어요' : m.wet.length >= 3 ? '물을 다 줬어요' : '물 주기') + '</button>'; if (e && e.outerHTML !== h && e.dataset.h !== h) { var d = document.createElement('div'); d.innerHTML = h; d = d.firstChild; d.dataset.h = h; e.replaceWith(d); } },
    basket: function () { var a = (L.view.seeds || []), w = loc.sw || []; $('.list').innerHTML = '<div class="card"><small>내 씨앗</small><p><b>' + E(my().seed) + '</b></p></div>' + (a.length ? a.map(function (s) { var on = s.on || w.indexOf(s.s) >= 0; return '<div class="card row rc"><span>' + E(s.x) + '</span><button class="btn sm wet" data-do="sdrop" data-s="' + s.s + '"' + (on ? ' disabled' : '') + '>' + im('drop_blue').replace('class=""', 'style="height:1.2em"') + (s.w + (on && !s.on ? 1 : 0)) + '</button></div>'; }).join('') : '<p class="mid"><small>친구들의 씨앗을 기다리는 중이에요.</small></p>'); },
    end: function () { var m = my(), v = L.view || {}, e = $('.ed'), y = e.scrollTop; e.innerHTML = '<div class="mid">' + im(tree(m, m.sent.length), 'tree') + '</div>' + qbox() + (m.x ? cmp(m) : '<p class="card">오늘은 글을 내지 않았어요.</p>') + best() + (m.got.length ? '<h3>친구가 준 답 ' + m.got.length + '</h3>' + m.got.map(ga).join('') : '') + (m.seed ? '<div class="card"><small>내가 남긴 씨앗</small><p><b>' + E(m.seed) + '</b></p></div>' : '') + '<div class="cnt"><span>받은 물 ' + (v.mw || 0) + ' · 보낸 답 ' + m.sent.length + (m.sun ? ' · 선생님 햇살' : '') + '</span></div>'; e.scrollTop = y; }
  };
  ['vote', 'h_wood', 'h_world', 'h_goal', 'h_me'].forEach(function (k) { U[k] = V[k]; });
  var ga = function (a) { return '<div class="card"><b>' + E(a.n) + '</b> <span class="chip">' + (a.g ? '찬성' : '반박') + '</span><p>' + E(a.x) + '</p></div>'; };
  function cmp(m) { var f = m.x1 || m.x; return '<div class="card" style="text-align:left;align-self:stretch"><small>처음 글' + (m.l >= 0 ? ' · ' + LN[m.l] : '') + '</small><p>' + E(m.x) + '</p></div>' + (m.x1 && m.x1 !== m.x ? '<div class="card" style="text-align:left;align-self:stretch"><small>고친 글' + (m.l1 >= 0 ? ' · ' + LN[m.l1] : '') + '</small><p>' + diff(m.x, f).map(function (d) { return d.k ? '<mark class="' + d.k + '">' + E(d.t) + '</mark>' : E(d.t); }).join(' ') + '</p></div>' : ''); }
  function got() { var g = my().got, e = $('.gotb'); if (!e) return; var h = g.length ? '<button class="btn sm" style="width:100%" data-do="got">나에게 온 답 ' + g.length + '</button>' : ''; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; e.hidden = !h; } }
  function post(s) { return ((L.view || {}).posts || []).filter(function (p) { return p.s === s; })[0]; }
  function wood() {                                       // 숲 그림: 잎마다 한 줄로 모인 나무. 누르면 그 글만
    var e = $('.lkw'), P = (L.view || {}).posts, m = my(); if (!e || !P) return;
    var col = function (i) { var a = P.filter(function (p) { return i < 0 || p.l === i; }), mine = i < 0 || (m.x1 ? m.l1 : m.l) === i, n = a.length + (mine ? 1 : 0), lim = i < 0 ? 30 : 9; return '<button class="lkc' + (tab === i && i >= 0 ? ' on' : '') + '" data-do="tab" data-i="' + i + '"' + (i < 0 ? ' disabled' : '') + ' aria-label="' + (i < 0 ? '우리 반' : LN[i]) + ' ' + n + '명"><span>' + (mine ? im(tree(m), 'me') : '') + a.slice(0, lim - (mine ? 1 : 0)).map(function (p) { return im(tree(p, p.b)); }).join('') + '</span><b>' + n + (mine ? ' · 나' : '') + '</b></button>'; };
    var h = (open() ? [-1] : [0, 1, 2, 3, 4]).map(col).join(''); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  }
  function same1() {                                      // 모두 같은 잎일 때 한 줄
    var P = (L.view || {}).posts || [], m = my(), l = m.l, e = $('.sml'), on = !open() && P.length > 1 && P.every(function (p) { return p.l === l; }); if (on && !e) { e = document.createElement('p'); e.className = 'sml'; e.innerHTML = '<b>모두 ‘' + LN[l] + '’ 잎이에요 · 이유의 약한 곳을 찾아봐요</b>'; $('.gotb').after(e); } else if (!on && e) e.remove();
  }
  function tabs() { return open() ? '' : '<div class="tb">' + [-1, 0, 1, 2, 3, 4].map(function (i) { return '<button data-do="tab" data-i="' + i + '">' + (i < 0 ? '전체' : LN[i]) + '<br><span></span></button>'; }).join('') + '</div>'; }
  /* 휴대폰: 글이 많으면 끝없이 내리게 되므로 두 줄로 줄인 글을 6개씩. 모든 기기에서 맨 위 = 아직 답이 없는 글 2 + 나와 입장이 다른 글 2, 그다음은 답을 많이 받은 차례. 차례는 단계 안에서 바뀌지 않아요 */
  function ph() { return root.clientWidth <= 560 || root.clientHeight <= 450; }
  function order(P) {
    var k = C().i + '|' + tab, R = P.filter(function (p) { return tab < 0 || p.l === tab; }), by = {}; R.forEach(function (p) { by[p.s] = p; });
    if (ls.k !== k || (!ls.tc && now() - ls.at < 1e4 && !(($('.list') || {}).scrollTop > 0))) {   // 단계가 막 열린 10초는 새로 온 답을 반영하고, 그 뒤나 한 번 누른 뒤에는 자리를 지켜요. 위 이름표를 누르면 새로 골라요
      var at = ls.k === k ? ls.at : now();
      var sc = function (p) { return (p.a[0] + p.a[1] + p.sun) * 100 + p.w; }, hs = function (p, all) { var h = 7, t = (all ? '' : me.sid) + p.s; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; };   // 점수가 같으면 학생마다 다른 글이 먼저 와요
      var a = R.slice().sort(function (x, y) { return sc(y) - sc(x) || hs(x) - hs(y); }), h = [], an = function (p) { return p.a[0] + p.a[1]; }, sd = function (l) { return l > 2 ? 1 : l < 2 ? -1 : 0; }, m = my(), ml = m.x1 ? m.l1 : m.l;
      /* 반 전체를 수업마다 다르게 섞은 동그라미로 놓고 내 다음 친구부터 골라요. 그래서 모든 글이 누군가의 맨 위에 고르게 놓여요 */
      var key = function (s) { return hs({ s: '|' + L.lid + s }, 1); }, all = P.map(function (p) { return p.s; }).concat([me.sid]).sort(function (x, y) { return key(x) - key(y) || (x < y ? -1 : 1); }), mi = all.indexOf(me.sid), rk = {}; all.forEach(function (s, i) { rk[s] = (i - mi + all.length) % all.length; });
      var top2 = function (f) { h = h.concat(a.filter(function (p) { return h.indexOf(p) < 0 && f(p); }).sort(function (x, y) { return an(x) - an(y) || rk[x.s] - rk[y.s]; }).slice(0, 2)); };
      top2(function (p) { return !an(p); }); if (!open() && ml >= 0) top2(function (p) { return p.l >= 0 && sd(p.l) !== sd(ml); });
      ls = { k: k, n: 6, y: 0, at: at, o: h.concat(a.filter(function (p) { return h.indexOf(p) < 0; })).map(function (p) { return p.s; }) };
    }
    R.forEach(function (p) { if (ls.o.indexOf(p.s) < 0) ls.o.push(p.s); }); return ls.o.map(function (s) { return by[s]; }).filter(Boolean);
  }
  function seen() { if (ph() && ls.y) $('.list').scrollTop = ls.y; }
  function keep() { var d = loc.adr; if (d && d.x.trim()) (loc.ads = loc.ads || {})[d.to] = d; }
  function rdn() { if (!ph()) return ''; var O = order((L.view || {}).posts || []), i = O.map(function (p) { return p.s; }).indexOf(ansTo); return '<div class="rdn"><button class="btn sm" data-do="rmv" data-n="-1"' + (i > 0 ? '' : ' disabled') + '>‹ 이전 글</button><span>' + (i + 1) + ' / ' + O.length + '</span><button class="btn sm" data-do="rmv" data-n="1"' + (i < O.length - 1 ? '' : ' disabled') + '>다음 글 ›</button></div>'; }
  function list(act) {
    var P = (L.view || {}).posts, m = my(), e = $('.list'), s1 = ph(), O, h; if (!P) { e.innerHTML = '<p class="mid"><b>숲을 여는 중이에요…</b></p>'; return; }
    pg.querySelectorAll('.tb button').forEach(function (b) { var i = +b.dataset.i; b.classList.toggle('on', i === tab); b.querySelector('span').textContent = P.filter(function (p) { return i < 0 || p.l === i; }).length; });
    O = order(P);
    h = O.slice(0, s1 ? ls.n : O.length).map(function (p) { return '<div class="card post' + (p.sun ? ' lit' : '') + (s1 ? ' psm' : '') + '">' + im(tree(p, p.b)) + '<div class="hd"><b>' + E(p.n) + '</b>' + (p.l >= 0 ? '<small>' + LN[p.l] + '</small>' : '') + (p.a[0] + p.a[1] ? '<span class="chip">답 ' + (p.a[0] + p.a[1]) + '</span>' : '') + (p.sun ? im('acc_sun2') : '') + act(p, m) + '</div>' + (s1 ? '<button class="ptx" data-do="rd" data-s="' + p.s + '"><span>' + E(p.x) + '</span></button>' : '<p>' + E(p.x) + '</p>') + '</div>'; }).join('') || '<p class="mid"><small>아직 글이 없어요.</small></p>';
    if (s1 && O.length > ls.n) h += '<button class="btn big lmo" data-do="lmore">' + Math.min(6, O.length - ls.n) + '개 더 보기<small>남은 글 ' + (O.length - ls.n) + '</small></button>';
    if (e.dataset.h !== h) { var y = e.scrollTop; e.innerHTML = h; e.dataset.h = h; e.scrollTop = y; }
  }
  function wr() {                                          // 쓰기·고쳐 쓰기 공통
    var t = $('.ta'), dr = loc.dr, fr = view === 'fruit' || which() === 'fruit', K = fr ? 'x1' : 'x', m = my();
    var ck = function () { var n = t.value.trim().length, lf = fr ? dr.l1 : dr.l, b = $(fr ? '[data-do=fruit]' : '[data-do=root]'); $('.cnt b').textContent = t.value.length; $('.cnt i').textContent = n ? ' · ' + sents(t.value).length + '문장' : ''; if (busy) return; b.disabled = n < (sup() ? 2 : 10) || (!open() && !(lf >= 0)) || (fr && t.value.trim() === m.x); if (!fr) b.textContent = !open() && !(lf >= 0) ? '입장을 먼저 골라요' : n < (sup() ? 2 : 10) ? '이유를 써요' : '나무로 키우기'; };
    t.oninput = function () { dr[K] = t.value; save(); ck(); }; t._ck = ck; ck();
  }
  function ak() {
    var t = $('.ta'), d = loc.adr, f = $('.frs'); f.innerHTML = FR[d.g].map(function (x, i) { return '<button data-do="fr" data-i="' + i + '">' + x[0] + (i === 2 ? '<em>꼭</em>' : '') + '</button>'; }).join('');
    var ck = function () { $('.cnt b').textContent = t.value.length; FR[d.g].forEach(function (x, i) { f.children[i].classList.toggle('on', x[2].test(t.value)); }); var ab = $('[data-do=ans]'), ok = ansOk(t.value); ab.disabled = !ok; ab.textContent = ok ? '답 보내기' : t.value.indexOf('___') >= 0 ? '빈칸을 채워요' : '이유를 써요'; };
    t.onclick = function () { var p = t.selectionStart, i = t.value.indexOf('___', Math.max(0, p - 3)); if (p === t.selectionEnd && i >= 0 && i <= p) t.setSelectionRange(i, i + 3); };
    pg.querySelectorAll('.seg button').forEach(function (b) { b.classList.toggle('on', +b.dataset.g === d.g); }); t.oninput = function () { d.x = t.value; save(); ck(); }; ck();
  }

  var A = {
    md: function (b) { S.demo = !!b.dataset.m; V.home(); }, play: function () { o.onPlay(); },
    stu: function () { if (S.demo) { o.onTry('s'); return; } if (o.off) { $('.err').textContent = o.off; return; } if (o.onStart) { o.onStart(); return; } guide(root, 's', db, function () { S.at = 'join'; view = ''; draw(); }); }, back: function () { if (keepMe) { me = keepMe; keepMe = null; S.at = 'home'; view = ''; draw(); poll(); return; } S.at = 'home'; view = ''; draw(); }, tea: function () { if (S.demo) { o.onTry('t'); return; } if (o.off) { $('.err').textContent = o.off; return; } if (o.onTeacher) o.onTeacher(); },
    join: function (b) { var g = function (q) { return $(q).value.trim(); }, e = $('.err'), c = g('#jc').toUpperCase(), n = g('#jn'), k = g('#jk'); if (!c || !n || k.length < 2) { e.textContent = !c ? '반 코드를 써 주세요. 코드가 없으면 첫 화면의 체험하기로 볼 수 있어요.' : !n ? '학번을 써 주세요.' : '별명을 2자 이상 써 주세요.'; return; } b.disabled = true; b.textContent = '들어가는 중…'; e.textContent = ''; sure(api, { a: 'join', code: c, no: n, nick: k }).then(function (r) { b.disabled = false; b.textContent = pg.querySelector('h2').textContent; if (!r.ok) { e.textContent = r.error; return; } me = { sid: r.sid, key: r.key, code: r.code, nick: r.nick, cls: r.cls, subj: r.subj }; db.set('soop.me', me); db.set('soop.mine', (db.get('soop.mine') || []).filter(function (c) { return c.sid !== me.sid; }).concat([me])); keepMe = null; if (HB) HB.reset(); S.tab = 'cls'; L = null; vt = null; loc = {}; view = ''; draw(); poll(); }); },
    leave: function () { S.leave(); },
    leaf: function (b) { var i = +b.dataset.i, fr = view === 'fruit'; loc.dr[fr ? 'l1' : 'l'] = i; save(); pg.querySelectorAll('.lf').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); var t = $('.ta'); if (!fr && (!t.value.trim() || /^(매우 )?(아니|반반이|그렇다)[^.]{0,3}고 생각해\. 왜냐하면 ?$/.test(t.value))) { t.value = loc.dr.x = LG[i] + ' 생각해. 왜냐하면 '; } t._ck(); },
    more: function () { var t = $('.ta'), v = t.value.replace(/\s+$/, ''); if ((v.match(/왜냐하면/g) || []).length >= 4 || v.length > 285) return; t.value = (v ? v + ' 또 ' : '') + '왜냐하면 '; t.oninput(); t.focus(); t.setSelectionRange(t.value.length, t.value.length); },
    root: function (b) { var d = { x: $('.ta').value.trim(), l: open() ? -1 : loc.dr.l }, first = !my().x; send(b, 'root', d, function () { loc.root = d; loc.edit = 0; if (first) grow(tree(d), '어린 나무가 됐어요', '이유가 뿌리가 되어 나무를 키웠어요.'); }); },
    /* 체험하기: 수업 중에 다른 곳을 둘러보고 와요. 그동안 시간은 멈춰요 (진짜 수업에서는 수업 화면에 머물러요) */
    away: function () { var v = document.createElement('div'); v.className = 'ov awy'; v.innerHTML = '<div role="dialog" aria-label="메뉴"><h2>메뉴</h2>' + HB.away + '<div class="awg">' + HB.tabs.slice(1).map(function (t) { return '<button class="btn" data-x="' + t[0] + '">' + t[2] + t[1] + '</button>'; }).join('') + '</div><button class="btn go big" data-x="0">수업 계속하기</button></div>'; root.appendChild(v); v.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b && e.target !== v) return; v.remove(); if (b && b.dataset.x !== '0') { o.step.away(); S.free = 1; S.go(b.dataset.x); } }; },
    nx: function (b) { b.disabled = true; o.step.go(); }, edit: function () { if (o.step) o.step.more(); loc.edit = 1; view = ''; draw(); },
    tab: function (b) { var i = +b.dataset.i; tab = b.classList.contains('lkc') && tab === i ? -1 : i; $('.list').scrollTop = 0; ls.k = ''; U[view](); },
    drop: function (b) { var s = b.dataset.s; ls.tc = 1; loc.wet = (loc.wet || []).concat(s); save(); U[view](); nextBar(); put('drop', { to: s }).then(function (r) { if (!r.ok) { loc.wet = loc.wet.filter(function (x) { return x !== s; }); save(); if (view === 'look' || view === 'read') U[view](); } }); },
    sdrop: function (b) { var s = b.dataset.s; loc.sw = (loc.sw || []).concat(s); save(); U.basket(); put('sdrop', { to: s }).then(function (r) { if (!r.ok) { loc.sw = loc.sw.filter(function (x) { return x !== s; }); save(); if (view === 'basket') U.basket(); } }); },
    to: function (b) { if (o.step) o.step.more(); ls.tc = 1; ls.y = $('.list').scrollTop; ansTo = b.dataset.s; ansI = C().i; draw(); }, list: function () { if (loc.adr) keep(); save(); var i = ls.o.indexOf(ansTo); if (i >= ls.n) ls.n = Math.ceil((i + 1) / 6) * 6; ansTo = null; draw(); },
    lmore: function () { ls.tc = 1; ls.n += 6; U[view](); }, rd: function (b) { if (o.step) o.step.more(); ls.tc = 1; ls.y = $('.list').scrollTop; ansTo = b.dataset.s; ansI = C().i; draw(); },
    rmv: function (b) { var O = order((L.view || {}).posts || []).map(function (p) { return p.s; }), t = O[O.indexOf(ansTo) + +b.dataset.n]; if (!t) return; if (o.step) o.step.more(); if (loc.adr) keep(); save(); ansTo = t; ansI = C().i; view = ''; draw(); },
    kind: function (b) { var d = loc.adr, t = $('.ta'), g = +b.dataset.g; d.g = g; d.x = t.value; save(); ak(); },
    ans: function (b) { var d = { to: ansTo, g: loc.adr.g, x: $('.ta').value.trim() }, n = my().sent.length; send(b, 'ans', d, function () { loc.sent = (loc.sent || []).concat(d); loc.adr = null; if (loc.ads) delete loc.ads[d.to]; ansTo = null; if (!n) grow(tree(my(), 1), '꽃이 피었어요', '친구에게 답해서 내 나무에 꽃이 피었어요.'); }); },
    fr: function (b) { var t = $('.ta'), f = FR[loc.adr.g][+b.dataset.i][1], v = t.value.replace(/\s+$/, ''), k; if ((v + f).length > 198) return; if (v.indexOf(f) < 0) t.value = (v ? v + ' ' : '') + f; t.oninput(); k = t.value.indexOf('___', Math.max(0, t.value.indexOf(f))); t.focus(); if (k >= 0) t.setSelectionRange(k, k + 3); },
    sq: function (b) { var t = $('#sd'), q = [['왜 ', '일까?'], ['만약 ', '라면 어떻게 될까?'], ['나라면 ', '을까?'], ['', '에 대해 어떻게 생각해?']][+b.dataset.i]; t.value = q[0] + q[1]; t.oninput(); t.focus(); t.setSelectionRange(q[0].length, q[0].length); },
    skip: function () { loc.skip = 1; save(); draw(); },
    qr: function () { scan(root, function (c) { var i = $('#jc'); if (!i) return; i.value = c; joinCode = c; $('.err').textContent = ''; ($('#jn').value ? $('#jk') : $('#jn')).focus(); }); },
    got: function () { var v = document.createElement('div'); v.className = 'ov left'; v.innerHTML = '<div role="dialog"><h2>나에게 온 답</h2><div class="list">' + my().got.map(ga).join('') + '</div><button class="btn go big">닫기</button></div>'; root.appendChild(v); v.onclick = function (e) { if (e.target === v || e.target.closest('.btn')) v.remove(); }; },
    same: function (b) { var m = my(), d = { x: m.x, l: m.l === undefined ? -1 : m.l }; send(b, 'fruit', d, function () { loc.fruit = d; }); },
    fruit: function (b) { var d = { x: $('.ta').value.trim(), l: open() ? -1 : loc.dr.l1 }; send(b, 'fruit', d, function () { loc.fruit = d; grow('t5', '열매가 열렸어요', '친구 생각을 만나 내 생각이 자랐어요.'); }); },
    seed: function (b) { var x = $('#sd').value.trim(); send(b, 'seed', { x: x }, function () { loc.seed = x; setTimeout(poll, 2600); }); },
    fix: function (b) { var m = my(), x = $('.ta').value.trim(), d = { x: x, l: (m.x1 ? m.l1 : m.l) }; send(b, 'fix', d, function () { if (m.x1) loc.fruit = d; else loc.root = d; loc.redo = 1; loc.dr.fx = undefined; }); }
  };
  S.tab = 'cls';
  if (window.SOOP_HUB && api) {
    HB = window.SOOP_HUB({ E: E, im: im, leaf: leaf, tree: tree, LN: LN, LC: LC, root: root, pg: pg, db: db, mmss: mmss, tmSet: tmSet, rid: rid, now: now, cmp: cmp, ga: ga, grow: grow, toast: toast, draw: draw, poll: poll, sure: function (q) { return sure(api, q, 4); }, me: function () { return me; }, vt: function () { return vt; }, tab: function (t) { if (t) S.tab = t; return S.tab; },
      add: function () { keepMe = me; me = null; joinCode = ''; clearTimeout(tmr); S.at = 'join'; view = ''; draw(); } });
    for (var hk in HB.A) A[hk] = HB.A[hk];
  }
  root.addEventListener('click', function (e) { var b = e.target.closest('[data-do]'); if (b && !b.disabled && root.contains(b) && A[b.dataset.do]) A[b.dataset.do](b); });
  var vis = function () { if (document.hidden) outAt = Date.now(); else if (outAt) { outSum += Date.now() - outAt; outAt = 0; } if (me && L && !o.quiet) poll(); };
  if (!o.quiet) document.addEventListener('visibilitychange', vis);
  S.depth = function () { return (root.querySelector('.ov') ? 1 : 0) + (me ? 1 + (view === 'answer' || view === 'read' ? 1 : 0) + (HB && S.tab !== 'cls' ? 1 + HB.depth() : 0) : S.at === 'join' ? 1 : 0); };
  S.back = function () { if (closeOv(root)) return; if (!me && keepMe) return A.back(); if (HB && me && S.tab !== 'cls') { if (!HB.back()) { S.tab = 'cls'; draw(); } return; } if (!me) { S.at = 'home'; view = ''; draw(); return; } var b = (view === 'answer' || view === 'read') && $('[data-do=list]'); if (b) { b.click(); return; }
    var v = document.createElement('div'); v.className = 'ov'; v.innerHTML = '<div role="dialog"><h2>수업에서 나갈까요?</h2><p>쓴 글은 남아 있어요. 같은 학번과 별명으로 다시 들어올 수 있어요.</p>' + (HB ? HB.away : '') + '<button class="btn go big" data-x="0">계속하기</button><button class="btn big" data-x="1">나가기</button></div>'; root.appendChild(v); v.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b) return; v.remove(); if (b.dataset.x === '1') S.leave(); }; };
  S.leave = function () { if (o.onLeave && !dead) { o.onLeave(); return; } me = null; keepMe = null; L = null; vt = null; loc = {}; db.set('soop.me', null); db.set('soop.mine', null); S.tab = 'cls'; if (HB) HB.reset(); clearTimeout(tmr); S.at = 'home'; view = ''; offline(false); draw(); };
  S.kill = function () { dead = true; if (HB) HB.kill(); clearTimeout(tmr); clearInterval(iv); document.removeEventListener('visibilitychange', vis); root.innerHTML = ''; };
  S.poll = poll; S.go = function (t) { S.tab = t; if (HB) HB.load(); draw(); }; if (joinCode && !me) S.at = 'join';
  var iv = setInterval(tick, 250); draw(); if (me) poll();
}

/* ════════ 뒤로 가기: 기기의 뒤로 가기를 누르면 앱이 닫히지 않고 바로 전 화면으로 ════════ */
var over = null, touched = false, touch = function () { touched = true; };
function closeOv(root) {                                  // 떠 있는 창이 있으면 그 창부터 닫아요
  var a = root.querySelectorAll('.ov'), v = a[a.length - 1]; if (!v) return false; if (v.classList.contains('gd')) { v.remove(); return true; }
  var b = v.querySelector('[data-x="shut"],[data-x="0"],[data-x=""],[data-do=shut],[data-do=shutp],[data-do=qrx]') || [].slice.call(v.querySelectorAll('.btn')).pop(); if (b) b.click(); else v.remove(); return true;
}
function nav(depth, back) {
  var hd = (history.state || {}).sp || 0, D = function () { return depth() + (over ? 1 + over.depth() : 0); };
  addEventListener('pointerdown', touch, true); addEventListener('keydown', touch, true);
  setInterval(function () { if (touched) { var d = D(); while (hd < d) history.pushState({ sp: ++hd }, ''); } }, 200);
  addEventListener('popstate', function (e) { var to = (e.state || {}).sp || 0; if (to >= hd) { hd = to; return; } hd = to; touched = false; if (D() <= hd) { history.back(); return; } if (over) { if (over.depth()) over.back(); else over.end(); } else back(); });
}
/* 체험·가상 수업 창 안의 뒤로 가기 */
function inner(f, end) { var k = function () { try { return f().contentWindow.SOOP_BACK; } catch (e) { return null; } }; return { depth: function () { var b = k(); return b ? b.depth() : 0; }, back: function () { var b = k(); if (b) b.back(); }, end: end }; }

/* ════════ 체험하기: 예시 학생·선생님 화면(try.html)을 앱 위에 엽니다. 서버를 쓰지 않아요 ════════ */
function Try(who) {                                       // 체험 화면이 온 화면을 쓰고, 메뉴는 오른쪽 끝에 접혀 있어요
  var v = document.createElement('div'); v.className = 'tryv';
  v.innerHTML = '<div class="tryf"></div><div class="tryk"><button class="tryp">이전</button><button class="tryn" hidden>다음</button><button class="tryh" aria-label="체험하기 메뉴 열기">체험</button></div><div class="tryb" role="group" aria-label="체험하기 메뉴"><b>체험하기</b><div class="trys"><button data-w="s">학생</button><button data-w="t">선생님</button></div><button class="tryq">이전 화면</button><button class="tryx">첫 화면으로</button><button class="tryc">메뉴 접기</button></div>';
  var q = function (x) { return v.querySelector(x); }, bar = q('.tryb'), box = q('.tryk'), han = q('.tryh'), tm = 0, d = null;
  var fold = function (on) { clearTimeout(tm); bar.classList.toggle('fold', on); box.hidden = !on; }, soon = function () { clearTimeout(tm); tm = setTimeout(function () { fold(true); }, 2600); };
  var open = function (w) { who = w; v.querySelectorAll('.trys button').forEach(function (b) { b.classList.toggle('on', b.dataset.w === w); b.setAttribute('aria-pressed', b.dataset.w === w); }); var f = document.createElement('iframe'); f.title = '체험 화면'; f.allow = 'fullscreen'; f.src = 'try.html#' + w; q('.tryf').replaceChildren(f); };
  var step = function () { try { return v.querySelector('iframe').contentWindow.SOOP_STEP; } catch (e) { return null; } }, si = setInterval(function () { var s = step(); q('.tryn').hidden = !(s && s.show()); }, 700); q('.tryn').onclick = function () { var s = step(); if (s) s.go(); };
  var end = function () { over = null; clearInterval(si); clearTimeout(tm); removeEventListener('message', msg); v.remove(); }, prev = function () { if (over.depth()) over.back(); else end(); }, msg = function (e) { var f = v.querySelector('iframe'); if (e.data === 'soop-try-exit' && f && e.source === f.contentWindow) end(); };
  addEventListener('message', msg); over = inner(function () { return v.querySelector('iframe'); }, end); q('.tryx').onclick = end; q('.tryp').onclick = prev; q('.tryq').onclick = function () { fold(true); prev(); }; q('.tryc').onclick = function () { fold(true); };
  q('.trys').onclick = function (e) { var b = e.target.closest('button'); if (b) { open(b.dataset.w); fold(true); } };
  /* 손잡이가 글을 가리면 위아래로 끌어 옮길 수 있어요 */
  han.onpointerdown = function (e) { d = [e.clientY, box.getBoundingClientRect(), 0]; han.setPointerCapture(e.pointerId); };
  han.onpointermove = function (e) { if (!d) return; var y = e.clientY - d[0]; if (Math.abs(y) > 5) d[2] = 1; if (d[2]) { var h = d[1].height / 2; box.style.top = Math.min(innerHeight - h - 4, Math.max(h + 4, d[1].top + h + y)) + 'px'; } };
  han.onpointerup = function () { var mv = d && d[2]; d = null; if (mv) han.dataset.mv = 1; };
  han.onclick = function () { if (han.dataset.mv) { delete han.dataset.mv; return; } fold(false); };
  document.body.appendChild(v); open(who); fold(true);
}

/* 연습 수업: 저장 없이 이 기기 안에서만. 가상 친구 29명이 함께 써요 */
function Play() {
  var v = document.createElement('div'); v.className = 'tryv'; v.innerHTML = '<div class="tryf"><iframe title="연습 수업" src="play.html"></iframe></div>';
  var f = v.querySelector('iframe'), end = function () { over = null; removeEventListener('message', msg); v.remove(); }, msg = function (e) { if (e.data === 'soop-play-exit' && e.source === f.contentWindow) end(); }; addEventListener('message', msg); over = inner(function () { return f; }, end); document.body.appendChild(v);
}

/* ════════ 선생님 ════════ */
function Teacher(root, api, o) {
  var T = this; o = o || {}; root.classList.add('soop', 't'); root.innerHTML = '<div class="pg"></div>';
  var pg = root.firstChild, db = o.store || store(localStorage), tk = db.get('soop.tkey'), keep = true, H = null, L = null, lid = null, cid = null, off = 0, view = '', qrOn = false, pick = null, tmr = 0, dead = false, kind = 'pick', stg = null, evq = 0, old = [], nextQ = '', rtab = 'rec', MO = null, TM = null, bak = null;
  var now = function () { return Date.now() + off; }, C = function () { return L ? cur(L.st, L.durs, now()) : { i: -1 }; }, $ = function (q) { return pg.querySelector(q); };
  var names = function () { return db.get('soop.names.' + cid) || {}; }, nm = function (s) { var n = names()[s.no]; return n || s.nick; }, full = function (s) { return s.no + ' ' + nm(s); };
  var cls = function () { return (H || []).filter(function (c) { return c.cid === cid; })[0] || {}; };
  var wn = 0, busyOn = function (d) { wn += d; if (wn > 0) setTimeout(function () { if (wn > 0 && !dead && !root.querySelector('.bsy')) { var e = document.createElement('div'); e.className = 'bsy'; e.setAttribute('role', 'status'); e.setAttribute('aria-label', '불러오는 중'); root.appendChild(e); } }, 350); else { var e = root.querySelector('.bsy'); if (e) e.remove(); } };
  var clk0 = clkOff(), call = function (q) { var w = q.a !== 'tpoll', sent = Date.now(); q.tk = tk; if (w) busyOn(1); return sure(api, q, 4).then(function (r) { if (w) busyOn(-1); if (r.now) off = clk0(r.now, sent); return r; }); };
  var link = function () { return (o.base || location.href.split(/[?#]/)[0]) + '?c=' + cls().code; };
  /* 비밀번호 대신: 이 브라우저만 아는 긴 열쇠. 서버는 이 열쇠로 만든 반만 보여 줘요 */
  function key() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(24)), k = ''; for (var i = 0; i < 24; i++) k += A[r[i] & 31]; return k; }
  function setKey(k) { tk = k; db.set('soop.tkey', k); keep = db.get('soop.tkey') === k; }
  /* 지나온 화면: 이미 지나온 곳으로 다시 가면 그 뒤는 지워서 제자리를 맴돌지 않아요 */
  var trail = o.go ? [{ v: 'cls', c: o.go.cid }] : [];
  function mark() { if (view === 'home') { trail = [{ v: 'home' }]; return; } var x = { v: view, c: cid, l: view === 'cls' || view === 'hub' ? null : lid, t: view === 'rec' ? rtab : view === 'hub' ? TM.state() : '' }, k = JSON.stringify(x), i = trail.findIndex(function (y) { return JSON.stringify(y) === k; }); if (i >= 0) trail.length = i + 1; else trail.push(x); }
  T.depth = function () { return root.querySelector('.ov.gd') ? 0 : (root.querySelector('.ov,.motv') ? 1 : 0) + Math.max(0, trail.length - 1); };
  T.back = function () { if (MO.tvOff() || closeOv(root) || trail.length < 2) return; trail.pop(); var x = trail[trail.length - 1]; pick = null; if (x.v === 'home') home(function () { go('home'); }); else if (x.v === 'cls') { cid = x.c; home(function () { go('cls'); }); } else if (x.v === 'hub') { cid = x.c; TM.state(x.t); go('hub'); } else { if (lid !== x.l) L = null; cid = x.c; lid = x.l; if (x.t && x.v === 'rec') rtab = x.t; go(x.v); if (L) draw(); } };
  var nb = '<button class="btn sm bk" data-do="prev">‹ 이전</button><button class="btn sm bk" data-do="menu">메뉴</button>';
  function go(v) { if (view === 'rec' && v !== 'rec') MO.leave(); if (view === 'hub' && v !== 'hub') TM.leave(); view = v; if (v === 'home' || v === 'cls' || v === 'live') bak = null; mark(); clearTimeout(tmr); delete pg.dataset.hh; if (cid && v !== 'home') db.set('soop.tc', cid); TM.nav(v === 'cls' || v === 'hub' || (v === 'home' && H.length > 0), !!bak); V[v](); if (v === 'live' || v === 'rec') poll(); }
  function home(then) { if (!H) pg.innerHTML = '<div class="grow mid">' + im('mascot', 'tree') + '<b>내 반을 여는 중이에요…</b></div>'; call({ a: 'thome' }).then(function (r) { if (r.ok) { H = r.classes; if (H.length && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); (then || (o.go ? function () { var g = o.go; o.go = null; cid = g.cid; lid = g.lid; go('live'); } : function () { go('home'); }))(); } else { pg.innerHTML = '<div class="grow mid"><p class="err">' + E(r.error) + '</p><button class="btn" data-do="home">다시 해 보기</button></div>'; } }); }
  function move() {                                       // 보관 코드 · 옮기기 코드
    var v = document.createElement('div'), has = H && H.length, fmt = function (k) { return k.match(/.{1,4}/g).join('-'); }, sure2 = 0; v.className = 'ov left mv';
    v.innerHTML = '<div role="dialog" aria-label="보관·옮기기"><div class="bar"><h2>보관·옮기기</h2><button class="btn sm" data-x="shut">닫기</button></div>' +
      (has ? '<div class="card"><h3>다른 컴퓨터로 옮기기</h3><div class="row1"><span class="mvc">10분 동안 쓰는 코드예요.</span><button class="btn go sm" data-x="make">코드 만들기</button></div></div><div class="card"><h3>보관 코드</h3><div class="row1"><span class="mvk">브라우저 기록이 지워져도 반을 되찾아요. 남에게 보이지 않게 해 주세요.</span><button class="btn sm" data-x="show">보기</button><button class="btn sm go" data-x="copy">복사</button></div></div>' : '') +
      '<div class="card"><h3>코드로 내 반 불러오기</h3><div class="cdw"><input class="in" maxlength="40" autocapitalize="characters" autocomplete="off" aria-label="옮기기 코드나 보관 코드" placeholder="내 다른 컴퓨터의 코드"><button class="btn go" data-x="use">불러오기</button></div></div><p class="err" role="alert"></p><small>이름 명단은 옮겨지지 않아요. 새 컴퓨터에서 다시 붙여 넣어 주세요.</small>' + (has ? '<button class="btn sm" data-x="out" style="align-self:flex-start">이 컴퓨터에서 내 반 빼기</button>' : '') + '</div>'; root.appendChild(v);
    var q = function (x) { return v.querySelector(x); }, err = function (t) { q('.err').textContent = t || ''; }, Z = {
      shut: function () { v.remove(); }, show: function () { q('.mvk').innerHTML = '<b class="mvb">' + fmt(tk) + '</b>'; },
      make: function (b) { b.disabled = true; err(); call({ a: 'tmove' }).then(function (r) { b.disabled = false; if (!r.ok) return err(r.error); q('.mvc').innerHTML = '<b class="mvb big">' + E(fmt(r.code)) + '</b><small>10분 동안 · 다른 컴퓨터의 선생님 화면에서 ‘보관·옮기기’에 써요</small>'; }); },
      copy: function (b) { var no = function () { Z.show(); err('복사가 막혀 있어요. 보이는 코드를 적어 두세요.'); }; try { navigator.clipboard.writeText(fmt(tk)).then(function () { b.textContent = '복사했어요'; }, no); } catch (e) { no(); } },
      use: function (b) { var c = q('.in').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 8 && c.length !== 24) return err('옮기기 코드는 8자, 보관 코드는 24자예요.'); b.disabled = true; err(); call({ a: 'tuse', code: c }).then(function (r) { b.disabled = false; if (!r.ok) return err(r.error); setKey(r.tk); v.remove(); home(); }); },
      out: function (b) { if (!sure2++) { err('보관 코드를 적어 두지 않으면 반을 다시 찾기 어려워요. 정말 빼려면 한 번 더 눌러 주세요.'); b.textContent = '적어 두었어요. 빼기'; return; } (H || []).forEach(function (c) { db.set('soop.names.' + c.cid, null); }); db.set('soop.tkey', null); v.remove(); T.kill(); if (o.onExit) o.onExit(); }
    };
    v.onclick = function (e) { var b = e.target.closest('[data-x]'); if (b && !b.disabled) Z[b.dataset.x](b); };
  }
  var gen = 0, pend = 0, mine = {}, hop = 0, ctq = Promise.resolve();
  /* 서버가 몇 초 늦게 따라와도 방금 누른 것이 화면에서 되돌아가지 않게 붙들어 둬요 */
  function keep1(s, f, v) { mine[s + '|' + f] = { v: v, t: Date.now() + 9000 }; }
  function apply1() { Object.keys(mine).forEach(function (k) { var m = mine[k], a = k.split('|'), p = L.P[a[0]], c = a[1] === 'S' ? ((L.S || {})[a[0]] ? 1 : 0) : p ? (p[a[1]] ? 1 : 0) : m.v; if (c === m.v || Date.now() > m.t) { delete mine[k]; return; } if (a[1] !== 'S') p[a[1]] = m.v; else { L.S = L.S || {}; if (m.v) L.S[a[0]] = 1; else delete L.S[a[0]]; } }); }
  function poll() { clearTimeout(tmr); if (dead || !lid) return; var my = lid, g = gen; call({ a: 'tpoll', lid: lid }).then(function (r) { if (dead || my !== lid || (view !== 'live' && view !== 'rec')) return; if (r.ok && (g !== gen || evq || pend)) { tmr = setTimeout(poll, 400); return; } if (r.ok) { L = r; apply1(); L.stu.sort(function (a, b) { return (+a.no) - (+b.no); }); draw(); } if (view === 'live') tmr = setTimeout(poll, C().i > 4 ? 10000 : (o.fast || 3200)); }); }
  function draw() { if (dead || held(draw)) return; if (L && lid) { var fe = C().i > 4; if (fe && lid === cls().lid) db.set('soop.end', lid); else if (!fe && db.get('soop.end') === lid) db.set('soop.end', ''); } if (view === 'live') live(); else if (view === 'rec') rec(); }
  function tick() { var c = C(), e = $('.bigt'), x = c.i < 0 ? '준비' : c.i > 4 ? '끝' : mmss(c.left); tmSet(e, x); MO.tvDraw(); if (view === 'live' && L && stg !== c.i) { stg = c.i; live(); } }

  var M0 = 0;                                              // 질문 종류를 직접 골랐으면 말끝을 보고 바꾸지 않아요
  var V = {
    home: function () { lid = null; L = null; pg.innerHTML = '<div class="bar"><button class="btn sm bk" data-do="exit">‹ 첫 화면</button><h2>내 반</h2>' + (o.onPlay ? '<button class="btn sm go" data-do="play">연습 수업</button>' : '') + '<button class="btn sm" data-do="move">보관·옮기기</button></div><div class="card" style="display:flex;gap:.6em;flex-wrap:wrap;align-items:end"><label class="fld" style="flex:1 1 7em"><span>과목</span><input class="in" id="ns" maxlength="10" placeholder="과목"></label><label class="fld" style="flex:2 1 10em"><span>반 이름</span><input class="in" id="nc" maxlength="12" placeholder="예) 3학년 1반"></label><button class="btn go" data-do="mk">반 만들기</button></div><p class="err" role="alert">' + (keep ? '' : '이 브라우저는 반을 기억하지 못해요. ‘보관·옮기기’에서 보관 코드를 꼭 복사해 두세요.') + '</p><div class="grow scroll list">' + (H.length ? H.map(function (c) { return '<div class="card row rc"><span><h3>' + E(c.name) + ' <small>' + E(c.subj) + '</small></h3><small>반 코드 ' + E(c.code) + ' · 수업 ' + c.lessons.length + '번</small></span><button class="btn go" data-do="cls" data-c="' + c.cid + '">열기</button></div>'; }).join('') : '<div class="mid grow">' + im('t2', 'tree') + '<b>첫 반을 만들어 주세요.</b>' + (o.onPlay ? '<button class="btn" data-do="play">가상 친구 29명과 먼저 연습하기</button>' : '') + '</div>') + '</div>'; },
    cls: function () { var c = cls(), fe0 = c.end || db.get('soop.end') === c.lid; old = []; H.forEach(function (k) { k.lessons.forEach(function (l) { if (!old.some(function (o) { return o.q === l.q; })) old.push(l); }); }); old.sort(function (a, b) { return b.date - a.date; }); old = old.slice(0, 8); var du = db.get('soop.durs') || [4, 2, 5, 3, 1]; lid = null; L = null; stg = null; MO.fresh(); pg.innerHTML = '<div class="bar">' + nb + '<h2>' + E(c.name) + '</h2>' + MO.qrBtn + '<button class="btn sm" data-do="names">이름 명단 ' + Object.keys(names()).length + '</button></div><div class="mkq grow"><div class="card side mq"><h3>오늘의 질문</h3><div class="mohd">' + MO.head() + '</div><div class="momy"><textarea class="ta" id="nq" rows="2" maxlength="80" placeholder="학생들이 생각할 질문을 써요">' + E(nextQ) + '</textarea><div class="seg"><button data-do="kd" data-k="pick">선택 질문</button><button data-do="kd" data-k="open">여는 질문</button></div><small class="kh"></small>' + (old.length ? '<div class="oq"><small>쓴 질문 다시 쓰기</small><div>' + old.map(function (x, i) { return '<button data-do="oq" data-i="' + i + '">' + E(x.q) + '</button>'; }).join('') + '</div></div>' : '') + '</div><div class="mopane" hidden></div><p class="err" role="alert"></p><button class="btn go big mkgo" data-do="ls">이 질문으로 수업 만들기</button></div><div class="card side mp' + (c.lid && !fe0 ? ' op' : '') + '"><button class="fdh" data-do="fold"><b>지난 수업</b><small>' + (c.lessons.length ? c.lessons.length + '번 · 최근 ' + dt(c.lessons[0].date).replace(/ \(.*/, '') : '아직 없어요') + '</small></button><h3>지난 수업</h3><div class="grow scroll">' + (c.lessons.length ? c.lessons.map(function (l) { return '<div class="row"><span>' + dt(l.date) + '<br><small>' + E(l.q) + '</small></span><button class="btn sm' + (l.lid === c.lid && !fe0 ? '' : ' go') + '" data-do="rc" data-l="' + l.lid + '">기록 보기</button>' + (l.lid === c.lid ? '<button class="btn sm' + (fe0 ? '' : ' go') + '" data-do="lv" data-l="' + l.lid + '">' + (fe0 ? '수업 화면' : '이어 하기') + '</button>' : '') + '</div>'; }).join('') : '<div class="mpe">' + im('mascot') + '<p>수업을 마치면 여기에<br>학생들의 기록이 모여요.</p></div>') + '</div></div><div class="card side ms"><button class="fdh" data-do="fold"><b>수업 순서</b><small class="sum2"></small></button><div class="wh"><h3>수업 순서</h3><span class="chip sum"></span></div><ol class="sts">' + du.map(function (m, i) { return '<li><i>' + (i + 1) + '</i>' + im(['t3', 'drop_blue', 't4', 't5', 'mascot'][i]) + '<span><b>' + SN[i] + '</b><small>' + FN[i] + '</small></span><label><input class="in du" type="number" inputmode="numeric" min="1" max="60" value="' + m + '" aria-label="' + SN[i] + ' 시간">분</label></li>'; }).join('') + '</ol></div></div>'; pg.querySelector('.sts').oninput = sum; sum(); kd(); MO.pane(); $('#nq').oninput = function () { nextQ = this.value; if (!M0) { var k = MO.guess(nextQ); if (k !== kind) { kind = k; kd(); } } }; },
    live: function () { pg.innerHTML = '<div class="bar">' + nb + '<h2>' + E(cls().name) + '<small class="lvq"></small></h2><button class="btn sm" data-do="qrp">QR</button><button class="btn sm go" data-do="mtv">큰 화면</button></div><div class="grow lv" style="display:flex;flex-direction:column;gap:.7em"></div>'; stg = null; if (L) live(); },
    hub: function () { TM.draw(); },
    rec: function () { pg.innerHTML = '<div class="grow mid"><b>기록을 여는 중이에요…</b></div>'; }
  };
  var dt = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + '일월화수목금토'[d.getDay()] + ')'; };
  function sum() { var n = 0; pg.querySelectorAll('.du').forEach(function (x) { n += +x.value || 0; }); $('.sum').textContent = '모두 ' + n + '분'; $('.sum2').textContent = '총 ' + n + '분'; }
  function kd() { pg.querySelectorAll('[data-do=kd]').forEach(function (b) { b.classList.toggle('on', b.dataset.k === kind); }); $('.kh').textContent = kind === 'pick' ? '‘~일까?’로 물으면 그렇다~아니다 다섯 입장 가운데 골라요.' : '입장을 고르지 않고 내 생각을 바로 써요.'; }
  var ansN = function (s) { return L.A.filter(function (a) { return a.from === s; }).length; };
  /* 지지대: 시간 안에 혼자 쓰기 어려운 학생에게 선생님이 직접 세워요. 다음 수업에도 이어져요 */
  var PROP = !(window.SOOP_CFG && !(SOOP_CFG.V >= 6)), prop = function (s) { return !!(L && L.S && L.S[s]); };
  var sw = function (s) { var on = prop(s); return '<button class="sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="지지대" data-do="prop" data-s="' + s + '"><i></i><span>' + (on ? '세움' : '없음') + '</span></button>'; };
  function props() {
    var v = root.querySelector('.ov.prs'); if (!v) return; var y = (v.querySelector('.prl') || {}).scrollTop || 0;
    var h = '<div role="dialog" aria-label="지지대"><div class="prh">' + im('acc_prop') + '<div><h2>지지대</h2><p>시간 안에 혼자 쓰기 어려운 학생에게 세워요.</p></div></div><ul class="pre"><li><b>시간</b>타이머가 끝나도 계속 써요</li><li><b>분량</b>짧거나 늦어도 알림이 없어요</li></ul><div class="prl scroll">' + (L.stu.map(function (s) { return '<div class="row"><span>' + E(full(s)) + (nm(s) === s.nick ? '' : ' <small>' + E(s.nick) + '</small>') + '</span>' + sw(s.sid) + '</div>'; }).join('') || '<p>학생이 들어오면 여기에 보여요.</p>') + '</div><small>친구 화면에는 안 보여요.</small><button class="btn go big" data-do="shutp">닫기</button></div>';
    if (v.dataset.h !== h) { v.innerHTML = h; v.dataset.h = h; v.querySelector('.prl').scrollTop = y; }
  }
  function burst(e) {                                      // 햇살을 주는 순간: 나무가 커지며 반짝여요
    if (!e || !e.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return; var t = e.querySelector('img');
    t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)', filter: 'drop-shadow(0 0 14px #F2C14E)' }, { transform: 'scale(1)' }], { duration: 900 });
    for (var q = 0; q < 8; q++) (function (q) { var s = document.createElement('s'), a = q / 8 * Math.PI * 2, x = Math.cos(a) * 46, y = Math.sin(a) * 40; e.appendChild(s); s.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 0 }, { transform: 'translate(calc(-50% + ' + x + 'px),calc(-50% + ' + y + 'px)) scale(1)', opacity: 1, offset: .5 }, { transform: 'translate(calc(-50% + ' + x * 1.3 + 'px),calc(-50% + ' + y * 1.3 + 'px)) scale(.3)', opacity: 0 }], { duration: 1000, delay: 120 + q * 40, easing: 'ease-out', fill: 'both' }).onfinish = function () { s.remove(); }; })(q);
  }
  function watch() {                                       // 지금 살펴볼 학생 (단계마다 다름: 못 쓴 학생 → 답 안 한 학생 → 안 고친 학생)
    var c = C(), i = c.i, r = [], z = [], half = i >= 0 && i < 5 && c.left < L.durs[i] * 600, an = {}; if (i < 0 || i > 4) return r; L.A.forEach(function (a) { an[a.from] = 1; });
    L.stu.forEach(function (s) {
      var p = L.P[s.sid], h = L.live[s.sid];
      if (p && p.hide) r.push([s, p.redo ? '다시 냈어요' : '가림', 1]); if (h && h.out && i < 5) r.push([s, '화면 나감', 0]); if ((L.B || {})[s.sid]) r.push([s, '거친 말 막음' + (L.B[s.sid] > 1 ? ' ' + L.B[s.sid] + '번' : ''), p && p.x ? 1 : 0]);
      if (prop(s.sid)) return;                             // 지지대를 세운 학생은 늦거나 짧아도 알리지 않아요
      if (!p || !p.x) { if (i > 0 || c.left < L.durs[0] * 1000 - 45000) r.push([s, h && h.n ? '쓰는 중 ' + h.n + '자' : '아직 0자', 0]); } else if ((p.x1 || p.x).length < 20) r.push([s, '짧음 · ' + (p.x1 || p.x).length + '자', 1]);
      else if (half && i === 2 && !an[s.sid]) z.push([s, '답 아직', 0]); else if (half && i === 3 && !p.x1) z.push([s, '고치기 아직', 1]);
    }); return r.concat(z);
  }
  function live() {
    var e = $('.lv'), i = C().i, W, h; if (!e) return; $('.lvq').textContent = L.q;
    var n = L.stu.length, w = Object.keys(L.P).filter(function (s) { return L.P[s].x; }).length, an = {}; L.A.forEach(function (a) { an[a.from] = 1; });
    var side = function () { W = watch(); return '<div class="side"><div class="nums"><div><b>' + n + '</b>들어옴</div><div><b>' + w + '</b>글 냄</div><div><b>' + Object.keys(an).length + '</b>답 보냄</div></div>' + (L.kind === 'pick' && w ? dist(function (p) { return p.l1 === undefined ? p.l : p.l1; }) : '') + '<div class="card grow side" style="gap:.2em"><div class="wh"><h3>지금 살펴볼 학생 <span class="chip">' + W.length + '</span></h3>' + (PROP ? '<button class="btn sm" data-do="props">지지대 ' + L.stu.filter(function (s) { return prop(s.sid); }).length + '</button>' : '') + '</div><div class="grow scroll wl">' + (W.length ? W.map(function (x) { return '<div class="row"><span>' + E(nm(x[0])) + '</span><span class="why">' + E(x[1]) + '</span>' + (x[2] ? '<button class="btn sm" data-do="see" data-s="' + x[0].sid + '">글 보기</button>' : '') + '</div>'; }).join('') : '<small>' + (i < 0 ? '수업을 시작하면 여기에 보여요.' : i === 0 ? '글을 쓰는 중이에요. 늦는 학생이 있으면 여기에 보여요.' : '모두 잘하고 있어요.') + '</small>') + '</div></div></div>'; };
    var c = C(), flow = '<div class="flow">' + SN.map(function (s, k) { return '<button ' + (k < i ? 'data-do="ct" data-op="back" data-to="' + k + '" title="이 단계로 돌아가기" class="done">' + BACK : 'tabindex="-1" class="' + (k === i ? 'on' : '') + '">') + '<em>' + (k + 1) + '</em> ' + s + ' <span class="flm">' + Math.round(L.durs[k] / 6) / 10 + '분</span><small>' + FN[k] + '</small></button>'; }).join('') + '</div>';
    var g = n <= 6 ? 3 : n <= 12 ? 4 : n <= 24 ? 6 : n <= 28 ? 7 : 8; 
    /* 반 숲 한 화면: 위에 다섯 단계, 숲 아래 작은 시계와 단추. QR은 단추를 눌러 창으로 */
    var ctl = i < 0 ? '<button class="btn go big lvgo" data-do="ct" data-op="start">수업 시작</button>' : i > 4 ? '<button class="btn go big lvgo" data-do="rc" data-t="chk" data-l="' + lid + '">수업 기록 보기</button>' : '<div class="tmx' + (c.paused ? ' off1' : '') + '"><div class="lvt"><b class="bigt"></b><small>' + (c.paused ? '멈춤' : '남은 시간') + '</small></div>' + MO.sndBtn() + '<button class="btn" data-do="ct" data-op="' + (c.paused ? 'resume" aria-label="이어서"' : 'pause" aria-label="멈춤"') + '>' + (c.paused ? PLAY : PAUSE) + '</button><button class="btn" data-do="ct" data-op="plus">+1분</button><button class="btn go" data-do="ct" data-op="next">' + (i < 4 ? '다음 단계로' : '마치기') + '</button></div>';
    h = flow + '<div class="live wv grow"><div class="lvl"><div class="wood" style="--n:' + g + ';--n5:' + Math.min(g, 5) + ';--r:' + Math.max(3, Math.ceil(n / g)) + ';--r5:' + Math.max(4, Math.ceil(n / Math.min(g, 5))) + ';background-image:url(img/bg_myforest.webp)">' + (n ? L.stu.map(function (s) { var p = L.P[s.sid], k = L.live[s.sid]; return '<button class="tr' + (p && p.sun ? ' lit' : '') + (k && k.out && i >= 0 && i < 5 ? ' out' : '') + '" data-do="see" data-s="' + s.sid + '">' + im(p && p.hide ? 'cloud_cover' : tree(p, an[s.sid])) + (p && p.sun ? '<i>' + im('acc_sun2') + '</i>' : '') + (prop(s.sid) ? '<u>' + im('acc_prop') + '</u>' : '') + '<b>' + E(nm(s)) + '</b></button>'; }).join('') : '<p class="lvn">학생이 들어오면 여기에 보여요</p>') + '</div>' + ctl + '</div>' + side() + '</div>';
    if (e.dataset.h !== h) { var y = $('.wl') ? $('.wl').scrollTop : 0; e.innerHTML = h; e.dataset.h = h; if ($('.wl')) $('.wl').scrollTop = y; } tick0();
    if (pick) see(pick, true); props(); if (qrOn) { qrOn = false; if (i < 0) qrPop(); } else if (root.querySelector('.ov.qrp')) qrPop();
  }
  function tick0() { var c = C(), e = $('.bigt'); tmSet(e, c.i < 0 ? '준비' : c.i > 4 ? '끝' : mmss(c.left)); }
  function dist(f) { var c = [0, 0, 0, 0, 0]; Object.keys(L.P).forEach(function (s) { var l = f(L.P[s]); if (l >= 0) c[l]++; }); return '<div class="dist">' + c.map(function (n, i) { return n ? '<i style="flex:' + n + ';background:' + LC[i] + (i === 0 || i === 4 ? ';color:#fff' : '') + '" title="' + LN[i] + '">' + n + '</i>' : ''; }).join('') + '</div>'; }
  /* QR 창: 수업을 만들면 한 번 저절로 열리고, 그다음에는 'QR' 단추로. 늦게 온 학생도 수업 중에 찍을 수 있어요 */
  function qrOff() { var v = root.querySelector('.ov.qrp'); if (v) v.remove(); }
  function qrPop() {
    var v = root.querySelector('.ov.qrp'), go0 = C().i < 0, h = '<div role="dialog" aria-label="QR"><div class="qrw">' + qr() + '<div><small>반 코드</small><div class="code">' + E(cls().code) + '</div><h2>' + L.stu.length + '명 들어왔어요</h2></div></div><div class="' + (go0 ? 'two' : 'qr1') + '"><button class="btn big" data-do="qrx">닫기</button>' + (go0 ? '<button class="btn go big" data-do="ct" data-op="start">수업 시작</button>' : '') + '</div></div>';
    if (!v) { v = document.createElement('div'); v.className = 'ov qrp'; root.appendChild(v); v.onclick = function (e) { if (e.target === v) v.remove(); }; } if (v.dataset.h !== h) { v.innerHTML = h; v.dataset.h = h; }
  }
  function qr() { try { var q = window.qrcode(0, 'M'); q.addData(link()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 12, scalable: true }); } catch (e) { return ''; } }
  function see(sid, upd) {
    var s = L.stu.filter(function (x) { return x.sid === sid; })[0], p = L.P[sid], v = root.querySelector('.ov.see'); if (!s) return; pick = sid; if (upd && !v) { pick = null; return; }
    var h = '<div role="dialog"><div class="seh"><span class="sun' + (p && p.sun ? ' lit' : '') + '">' + im(p && p.hide ? 'cloud_cover' : tree(p, L.A.some(function (a) { return a.from === sid; }))) + '</span><h2>' + E(full(s)) + (nm(s) === s.nick ? '' : ' <small>' + E(s.nick) + '</small>') + '</h2></div>' + (PROP ? '<div class="row prr"><span>' + im('acc_prop') + '<b>지지대</b></span>' + sw(sid) + '</div>' : '') + (p && p.x ? body(sid) + '<div class="two"><button class="btn" data-do="act" data-op="sun">' + im('acc_sun2') + (p.sun ? '햇살 거두기' : '햇살 주기') + '</button><button class="btn" data-do="act" data-op="' + (p.hide ? 'show' : 'hide') + '">' + (p.hide ? '다시 보이기' : '잠깐 가리기') + '</button></div>' : '<p>아직 글을 내지 않았어요.</p>') + '<button class="btn go big" data-do="shut">닫기</button></div>';
    if (!v) { v = document.createElement('div'); v.className = 'ov left see'; root.appendChild(v); v.onclick = function (e) { if (e.target === v) A.shut(); }; } if (v.dataset.h !== h) { v.innerHTML = h; v.dataset.h = h; }
  }
  function body(sid) {
    var p = L.P[sid], N = {}; L.stu.forEach(function (s) { N[s.sid] = nm(s); }); var got = L.A.filter(function (a) { return a.to === sid; }), sent = L.A.filter(function (a) { return a.from === sid; }), ch = p.x1 && p.x1 !== p.x;
    return '<div class="card"><small>처음 글' + (p.l >= 0 ? ' · ' + LN[p.l] : '') + ' · ' + p.x.length + '자</small><p style="white-space:pre-wrap">' + E(p.x) + '</p></div>' + (p.x1 ? '<div class="card"><small>' + (ch ? '고친 글' : '그대로 냄') + (p.l1 >= 0 ? ' · ' + LN[p.l1] : '') + ' · ' + p.x1.length + '자</small>' + (ch ? '<p>' + diff(p.x, p.x1).map(function (d) { return d.k ? '<mark class="' + d.k + '">' + E(d.t) + '</mark>' : E(d.t); }).join(' ') + '</p><small><mark class="n">새 문장</mark> <mark class="e">고친 문장</mark></small>' : '') + '</div>' : '') + [[sent, '보낸 답', 'to'], [got, '받은 답', 'from']].map(function (g) { return g[0].length ? '<div class="card"><small>' + g[1] + ' ' + g[0].length + '</small>' + g[0].map(function (a) { return '<p><span class="chip">' + (a.g ? '찬성' : '반박') + '</span> <b>' + E(N[a[g[2]]] || '') + '</b> ' + E(a.x) + '</p>'; }).join('') + '</div>' : ''; }).join('') + (p.seed ? '<div class="card"><small>남긴 씨앗</small><p>' + E(p.seed) + '</p></div>' : '') + (p.dia ? '<div class="card"><small>숲 일기 한 줄</small><p>' + E(p.dia) + '</p></div>' : '');
  }
  function rec() {                                         // 수업 기록: 확인 · 자란 기록 · 수업 효과 · 채점·세특
    var S = L.stu, an = {}; L.A.forEach(function (a) { an[a.from] = 1; }); if (!pick || !S.some(function (s) { return s.sid === pick; })) pick = (S.filter(function (s) { return L.P[s.sid] && L.P[s.sid].x; })[0] || S[0] || {}).sid;
    if (!$('.motab') || $('.motab').dataset.l !== lid) { pg.innerHTML = '<div class="bar">' + nb + '<h2>수업 기록</h2><select class="in" id="rd" aria-label="수업 날짜">' + (cls().lessons || []).map(function (l) { return '<option value="' + l.lid + '"' + (l.lid === lid ? ' selected' : '') + '>' + dt(l.date) + '</option>'; }).join('') + '</select><button class="btn sm go" data-do="csv">엑셀로 받기</button></div><div class="q">' + E(L.q) + '</div><div class="motbs"></div><div class="grow motab" data-l="' + lid + '"></div>'; $('#rd').onchange = function () { lid = this.value; pick = null; L = null; go('rec'); }; }
    var tb = MO.tabs(rtab); if ($('.motbs').dataset.t !== rtab) { $('.motbs').innerHTML = tb; $('.motbs').dataset.t = rtab; }
    if (rtab !== 'rec') { MO.tab(rtab); return; }
    var e = $('.motab'), y = $('.rl') ? [$('.rl').scrollTop, $('.rl').scrollLeft] : null, s = S.filter(function (x) { return x.sid === pick; })[0], p = s && L.P[s.sid]; e.dataset.t = 'rec';
    e.innerHTML = '<div class="rec grow"><div class="rl scroll">' + S.map(function (s) { return '<button class="' + (s.sid === pick ? 'on' : '') + '" data-do="pk" data-s="' + s.sid + '">' + im(tree(L.P[s.sid], an[s.sid])) + '<span>' + E(full(s)) + '</span></button>'; }).join('') + '</div><div class="scroll list">' + (s ? '<div class="wh"><h2>' + E(full(s)) + (nm(s) === s.nick ? '' : ' <small>' + E(s.nick) + '</small>') + '</h2>' + '<button class="btn sm tmsm" data-do="thsem" data-s="' + s.sid + '">한 학기 기록</button>' + (p && p.x ? '<button class="btn sm go" data-do="mgo" data-k="grd" data-s="' + s.sid + '">채점·세특 메모</button>' : '') + '</div>' + (p && p.x ? body(s.sid) : '<p class="card">이 수업에는 글이 없어요.</p>') : '<p>들어온 학생이 없어요.</p>') + '</div></div>';
    if (y) { $('.rl').scrollTop = y[0]; $('.rl').scrollLeft = y[1]; } else if ($('.rl .on')) { var on = $('.rl .on'), rl = $('.rl'); rl.scrollTop = on.offsetTop - rl.offsetTop - 60; rl.scrollLeft = on.offsetLeft - rl.offsetLeft - 60; }
  }
  function csv() {
    var N = {}; L.stu.forEach(function (s) { N[s.sid] = nm(s); }); var q = function (v) { v = String(v === undefined || v === null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var R = [['학번', '이름', '별명', '처음 잎', '처음 글', '처음 글자 수', '마지막 잎', '마지막 글', '마지막 글자 수', '새 문장 수', '보낸 답', '받은 답 수', '남긴 질문', '햇살']].concat(L.stu.map(function (s) { var p = L.P[s.sid] || {}, f = p.x1 || p.x || '', l = p.l1 === undefined ? p.l : p.l1; return [s.no, names()[s.no] || '', s.nick, LN[p.l] || '', p.x || '', (p.x || '').length, LN[l] || '', f, f.length, p.x1 ? diff(p.x, p.x1).filter(function (d) { return d.k === 'n'; }).length : 0, L.A.filter(function (a) { return a.from === s.sid; }).map(function (a) { return (a.g ? '찬성' : '반박') + ' → ' + (N[a.to] || '') + ': ' + a.x; }).join('\n'), L.A.filter(function (a) { return a.to === s.sid; }).length, p.seed || '', p.sun ? 'O' : '']; }));
    return '\ufeff' + R.map(function (r) { return r.map(q).join(','); }).join('\r\n');
  }
  T.csv = csv;
  var A = {
    exit: function () { if (o.onExit) o.onExit(); }, play: function () { if (o.onPlay) o.onPlay(); },
    move: function () { move(); }, prev: function () { if (trail.length > 1) T.back(); else home(function () { go('home'); }); },
    menu: function () { var v = document.createElement('div'); v.className = 'ov mnu'; v.innerHTML = '<div role="dialog" aria-label="메뉴"><h2>메뉴</h2>' + (cid && (view === 'live' || view === 'rec') ? '<div class="awg tmgo">' + TM.tabs.slice(1).map(function (t) { return '<button class="btn" data-do="htab" data-k="' + t[0] + '">' + t[2] + t[1] + '</button>'; }).join('') + '</div>' : '') + (bak || (view === 'live' && C().i >= 0 && C().i < 5) ? '<small>' + (bak ? '수업은 계속 가고 있어요.' : '다녀와도 수업 시간은 계속 가요.') + '</small>' : '') + (view !== 'cls' && cid ? '<button class="btn big" data-do="cls0">' + E(cls().name) + '<small>질문 만들기 · 지난 수업</small></button>' : '') + '<button class="btn big" data-do="home">내 반 모두 보기<small>반 만들기 · 반 고르기</small></button>' + (o.onExit ? '<button class="btn big" data-do="exit">첫 화면으로</button>' : '') + (cid && view !== 'home' ? '<button class="btn sm modelb" data-do="mdel">이 반 지우기</button>' : '') + '<button class="btn sm" data-x="shut">닫기</button></div>'; root.appendChild(v); v.addEventListener('click', function (e) { if (e.target === v || e.target.closest('button')) v.remove(); }); },
    home: function () { pick = null; home(function () { go('home'); }); }, cls: function (b) { if (cid !== b.dataset.c) TM.fresh(); cid = b.dataset.c; go('cls'); }, cls0: function () { pick = null; home(function () { go('cls'); }); },
    mk: function (b) { var n = $('#nc').value.trim(); if (!n) { $('.err').textContent = '반 이름을 써 주세요.'; return; } b.disabled = true; call({ a: 'tclass', name: n, subj: $('#ns').value.trim() }).then(function (r) { b.disabled = false; if (!r.ok) { $('.err').textContent = r.error; return; } cid = r.cid; home(function () { go('cls'); }); }); },
    kd: function (b) { kind = b.dataset.k; M0 = 1; kd(); },
    oq: function (b) { var x = old[+b.dataset.i]; $('#nq').value = nextQ = x.q; kind = x.kind; kd(); $('.err').textContent = ''; },
    useq: function (b) { nextQ = L.P[b.dataset.s].seed; kind = MO.guess(nextQ); MO.src('my'); home(function () { go('cls'); }); },
    ls: function (b) { var q = $('#nq').value.trim(); if (q.length < 4) { if (MO.src() !== 'my') { MO.src('my'); $('.mohd').innerHTML = MO.head(); MO.pane(); } $('.err').textContent = '질문을 써 주세요.'; return; } var du = [].map.call(pg.querySelectorAll('.du'), function (x) { return Math.min(60, Math.max(1, Math.round(+x.value) || 1)); }); db.set('soop.durs', du); b.disabled = true; b.textContent = '만드는 중…'; call({ a: 'tlesson', cid: cid, q: q, kind: kind, std: MO.std(), durs: du.map(function (x) { return x * 60; }) }).then(function (r) { if (!r.ok) { b.disabled = false; b.textContent = '이 질문으로 수업 만들기'; $('.err').textContent = r.error; return; } nextQ = ''; M0 = 0; home(function () { lid = r.lid; qrOn = true; go('live'); }); }); },
    lv: function (b) { lid = b.dataset.l; go('live'); }, rc: function (b) { if (lid !== b.dataset.l || !L) { L = null; pick = null; } lid = b.dataset.l; rtab = b.dataset.t || 'rec'; MO.fresh(); home(function () { go('rec'); }); },
    fold: function (b) { b.parentNode.classList.toggle('op'); }, qrp: function () { qrPop(); }, qrx: qrOff,
    ct: function (b) {                                       // 누르면 화면이 먼저 바뀌고, 서버에는 차례대로 알려요
      var op = b.dataset.op, c = C(), to = b.dataset.to === undefined ? undefined : +b.dataset.to, T = now(), run = function (k) { return k > 4 ? { i: 5 } : { i: k, end: T + L.durs[k] * 1000 }; }, q = { a: 'tctl', lid: lid, op: op }, st;
      if (op === 'start') { if (evq) return; b.disabled = true; }
      else {
        if ((op === 'next' || op === 'back') && T - hop < 900) return; if (op === 'next' || op === 'back') { q.i = c.i; hop = T; } if (op === 'back') q.to = to;
        st = op === 'pause' ? { i: c.i, left: c.left, paused: 1 } : op === 'resume' ? { i: c.i, end: T + c.left } : op === 'plus' ? (c.paused ? { i: c.i, left: c.left + 60000, paused: 1 } : { i: c.i, end: T + c.left + 60000 }) : run(op === 'back' ? to : c.i + 1);
        q.at = Math.round(T); L.st = st; live();
      }
      evq++; gen++; ctq = ctq.then(function () { return call(q); }).then(function (r) {
        evq--; gen++; if (q.lid !== lid || view !== 'live') return; if (!r.ok) { b.disabled = false; toast(r.error || '다시 눌러 주세요.'); return; } if (evq) return;
        L.st = r.st; if (op === 'start') qrOff(); $('.lv').dataset.h = ''; live();
      });
    },
    see: function (b) { see(b.dataset.s); }, shut: function () { pick = null; var v = root.querySelector('.ov.see'); if (v) v.remove(); },
    act: function (b) { var p = L.P[pick], op = b.dataset.op, s = pick;
      if (op === 'sun') { var fl = function () { p = (L && L.P[s]) || p; p.sun = p.sun ? 0 : 1; keep1(s, 'sun', p.sun); gen++; live(); }; fl(); if (p.sun) burst(root.querySelector('.ov.see .sun')); pend++; call({ a: 'tact', lid: lid, sid: s, op: op, rid: rid() }).then(function (r) { pend--; gen++; if (!r.ok) fl(); }); return; }
      b.disabled = true; call({ a: 'tact', lid: lid, sid: s, op: op, rid: rid() }).then(function (r) { gen++; if (!r.ok) { b.disabled = false; return; } p.hide = op === 'hide' ? 1 : 0; keep1(s, 'hide', p.hide); live(); }); },
    props: function () { var v = document.createElement('div'); v.className = 'ov left prs'; root.appendChild(v); v.onclick = function (e) { if (e.target === v) v.remove(); }; props(); }, shutp: function () { var v = root.querySelector('.ov.prs'); if (v) v.remove(); },
    prop: function (b) { var s = b.dataset.s, on = !prop(s), set = function (x) { L.S = L.S || {}; if (x) L.S[s] = 1; else delete L.S[s]; keep1(s, 'S', x ? 1 : 0); gen++; live(); }; set(on); pend++; call({ a: 'tact', lid: lid, sid: s, op: on ? 'prop' : 'unprop', rid: rid() }).then(function (r) { pend--; if (r.ok) gen++; else set(!on); }); },
    pk: function (b) { pick = b.dataset.s; rec(); },
    csv: function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv()], { type: 'text/csv;charset=utf-8' })); a.download = '생각이숲숲_수업기록.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); },
    names: function () { var v = document.createElement('div'), n = names(); v.className = 'ov left'; v.innerHTML = '<div role="dialog"><h2>이름 명단</h2><p>엑셀에서 학번과 이름 두 칸을 복사해 붙여 넣어요. <b>이 컴퓨터에만 저장</b>되고 서버로 보내지 않아요.</p><textarea class="ta" style="min-height:12em" placeholder="학번  이름">' + E(Object.keys(n).sort().map(function (k) { return k + '\t' + n[k]; }).join('\n')) + '</textarea><div class="two"><button class="btn big" data-x="0">닫기</button><button class="btn go big" data-x="1">저장</button></div></div>'; root.appendChild(v); v.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === '1') { var o2 = {}; v.querySelector('textarea').value.split(/\n/).forEach(function (l) { var m = l.trim().match(/^(\d+)[\s,]+(.+)$/); if (m) o2[m[1]] = m[2].trim().slice(0, 12); }); db.set('soop.names.' + cid, o2); } v.remove(); go('cls'); }; }
  };
  var toast = function (t) { var e = document.createElement('div'); e.className = 'off'; e.setAttribute('role', 'alert'); e.textContent = t; root.appendChild(e); setTimeout(function () { e.remove(); }, 4500); };
  MO = window.SOOP_MORE({ E: E, im: im, LN: LN, LC: LC, SN: SN, FN: FN, SH: SH, tree: tree, diff: diff, sents: sents, mmss: mmss, tmSet: tmSet, tmh: tmh, rid: rid, root: root, pg: pg, db: db, api: api, call: call, now: now, C: C, demo: !!o.demo, fast: o.fast, names: names, nm: nm, full: full, cls: cls, qr: qr, home: function () { home(function () { go('home'); }); }, live: function () { live(); },
    L: function () { return L; }, lid: function () { return lid; }, cid: function () { return cid; }, tk: function () { return tk; }, dead: function () { return dead; }, view: function () { return view; }, rt: function () { return rtab; }, pick: function (s) { if (s) pick = s; return pick; }, rec: function () { if (view === 'rec' && L) rec(); },
    setTab: function (t) { rtab = t; mark(); rec(); }, setQ: function (q) { nextQ = q; kind = MO.guess(q); V.cls(); }, qrRaw: function () { var q = window.qrcode(0, 'M'); q.addData(link()); q.make(); return q; },
    toast: toast });
  Object.keys(MO.A).forEach(function (k) { A[k] = MO.A[k]; });
  /* 반을 아직 안 골랐으면 지난번에 연 반(없으면 첫 반) */
  var lastC = function () { var ok = function (c) { return H.some(function (y) { return y.cid === c; }); }, c = db.get('soop.tc'); if (view === 'home' || !ok(cid)) { var n = view === 'home' && ok(c) ? c : ok(cid) ? cid : ok(c) ? c : H[0].cid; if (n !== cid) TM.fresh(); cid = n; } };
  /* 선생님 메뉴: 첫 화면과 반 화면에서는 아래에 늘 보이고, 수업 중에는 '메뉴'를 눌러 다녀와요 */
  TM = window.SOOP_TMENU({ E: E, im: im, leaf: leaf, tree: tree, LN: LN, LC: LC, root: root, pg: pg, db: db, now: now, mmss: mmss, tmSet: tmSet, toast: toast, call: call, cls: cls, body: function (V, s) { var k = L; L = V; try { return body(s); } finally { L = k; } }, nm: nm, full: full, prev: function () { A.prev(); }, dead: function () { return dead; }, cid: function () { return cid; }, view: function () { return view; }, bak: function () { return !!bak; }, mark: mark,
    all: function () { return H || []; }, setC: function (c) { cid = c; lid = null; L = null; go('hub'); },
    open: function () { lastC(); if (view === 'live' && L && C().i >= 0 && C().i < 5) bak = lid; go('hub'); }, toCls: function () { if (bak) { lid = bak; go('live'); } else { lastC(); A.cls0(); } },
    rec: function (l, k, s) { if (l !== lid) L = null; lid = l; pick = s; rtab = k; go('rec'); }, useQ: function (q) { nextQ = q; kind = MO.guess(q); MO.src('my'); A.cls0(); } }, MO.kit);
  Object.keys(TM.A).forEach(function (k) { A[k] = TM.A[k]; });
  root.addEventListener('click', function (e) { var b = e.target.closest('[data-do]'); if (b && !b.disabled && A[b.dataset.do]) A[b.dataset.do](b); });
  T.more = function () { return MO; }; T.menu = function () { return TM; }; T.kill = function () { dead = true; clearTimeout(tmr); clearInterval(iv); root.innerHTML = ''; };
  var iv = setInterval(function () { MO.snd(dead || view !== 'live' || !L ? null : C()); if (!dead) tick(); }, 250); if (/^[A-HJ-NP-Z2-9]{24}$/.test(tk || '')) keep = true; else setKey(key()); guide(root, 't', db, home);
}
window.addEventListener('resize', function () { var a = document.activeElement; if (a && /^(TEXTAREA|INPUT)$/.test(a.tagName) && a.closest('.soop')) setTimeout(function () { a.scrollIntoView({ block: 'center' }); }, 60); });
window.SOOP = { nav: nav, touch: touch, Try: Try, Play: Play, Student: Student, Teacher: Teacher, httpApi: httpApi, store: store, sure: sure, cur: cur, diff: diff, qrCode: qrCode };
})();
