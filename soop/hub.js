/* 생각이 숲숲 – 학생의 수업 밖 화면: 질문 투표 · 반 숲 · 세계 숲 · 반 목표 · 내 숲
   app.js 의 학생 화면이 만들어 쓰고, 서버와는 hub / fview / fput 으로만 이야기해요. */
window.SOOP_HUB = function (x) {
'use strict';
var E = x.E, im = x.im, leaf = x.leaf, tree = x.tree, LN = x.LN, LC = x.LC, W = window.SOOP_WORLD, root = x.root, db = x.db, B = {};
var I = function (d) { return '<svg class="hbi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
var IC = { cls: I('<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2z"/><path d="M12 6v14"/>'), wood: I('<path d="M8 3c3 2.6 4.4 5 4.4 7.4A4.4 4.4 0 0 1 8 15a4.4 4.4 0 0 1-4.4-4.6C3.600 8 5 5.600 8 3zM8 10v11"/><path d="M15.500 5.500c3 2 4.900 4.200 4.900 6.700a4 4 0 0 1-4.400 4.100M16 12v9"/>'), world: I('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 2.600 4.200 5.600 4.200 9S15 18.400 12 21c-3-2.600-4.200-5.600-4.200-9S9 5.600 12 3z"/>'), goal: I('<path d="M5 20v-7M12 20V4M19 20v-4"/>'), me: I('<circle cx="12" cy="8" r="4.200"/><path d="M4 21c.6-4.600 3.800-7 8-7s7.400 2.400 8 7"/>'), lock: I('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), drop: '<svg class="hbd" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#8CC4E8" stroke="#4A3426" stroke-width="2"/></svg>', gold: '<svg class="hbd" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#F2C94C" stroke="#4A3426" stroke-width="2"/></svg>', stu: I('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>'), warn: I('<path d="M12 4 2.800 20h18.400z"/><path d="M12 10v4.500M12 17.400v.1"/>') };
var RO = !!x.ro, TABS = [['cls', '수업'], ['wood', '반 숲'], ['world', '세계 숲'], ['goal', '반 목표'], RO ? ['stu', '학생 기록'] : ['me', '나']];   // RO: 선생님이 보는 화면. 쓰기와 물 주기가 없어요
var H = null, HL = {}, busy = 0, at = 0, sub = null, seg = 'walk', qtab = 'up', cn = '한국', path = 0, pick = -1, wl = null, FV = {}, more = 0, tmr = 0, err = '';
var me = function () { return x.me(); }, mine = function () { var a = db.get('soop.mine') || [], m = me(); if (m && !a.some(function (c) { return c.sid === m.sid; })) a = a.concat([m]); return a; };
var dt = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }, sd = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate(); };
var num = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); };
var ask = function (o, who) { var c = who || me(); o.code = c.code; o.sid = c.sid; o.key = c.key; return x.sure(o); };
var put = function (t, d, back) { return ask({ a: 'fput', t: t, d: d, rid: x.rid() }).then(function (r) { if (!r.ok) { if (back) back(); x.toast(r.error); draw(); } else setTimeout(load, 700); return r; }); };

/* 새로 읽기: 메뉴를 열 때와 무언가 한 다음, 그리고 열어 둔 동안 20초마다 */
function load() {
  if (RO) return x.load(); if (busy || !me()) return; busy = 1; var m = me(); clearTimeout(tmr);
  ask({ a: 'hub' }).then(function (r) { busy = 0; if (!me() || me().sid !== m.sid) return; if (r.ok) { H = r; H.sid = m.sid; HL[m.sid] = r; at = Date.now(); err = ''; } else err = r.error; draw(); if (x.tab() !== 'cls') tmr = setTimeout(load, 20000 + Math.random() * 5000); });
}
function others() { mine().forEach(function (c) { if (HL[c.sid]) return; HL[c.sid] = { wait: 1 }; ask({ a: 'hub', lite: 1 }, c).then(function (r) { if (r.ok) HL[c.sid] = r; else if (r.code === 'AUTH' || r.code === 'CODE') { HL[c.sid] = { gone: 1 }; db.set('soop.mine', mine().filter(function (y) { return y.sid !== c.sid; })); } else delete HL[c.sid]; draw(); }); }); }
function draw() { x.draw(); }
function set(h, k) {                                      // 달라졌을 때만 다시 그리고, 밀어 본 자리는 지켜요
  var pg = x.pg; if (pg.dataset.hh === h && pg.querySelector('[data-hub]')) return; var s = pg.querySelector('[data-keep]'), y = s && pg.dataset.hk === k ? s.scrollTop : 0;
  pg.innerHTML = h; pg.dataset.hh = h; pg.dataset.hk = k; s = pg.querySelector('[data-keep]'); if (s) s.scrollTop = y;
}
function pop(h, on, cls) { var v = document.createElement('div'); v.className = 'ov hbp ' + (cls || ''); v.innerHTML = '<div role="dialog">' + h + '</div>'; root.appendChild(v); v.addEventListener('click', function (e) { if (e.target === v || e.target.closest('[data-x="shut"]')) { v.remove(); return; } var b = e.target.closest('[data-x]'); if (b && !b.disabled && on) on(b.dataset.x, b, v); }); return v; }
var bar = function (t, r) { return '<div class="bar" data-hub><h2>' + t + '</h2>' + (r || '') + '</div>'; }, chip = function (t) { return '<span class="chip hbk">' + t + '</span>'; };
var opening = function (t) { if (!busy && !err) setTimeout(load, 0);   // 열어 둔 사이 새로 읽을 일이 생겨도 멈춰 있지 않게
  set(bar(t) + '<div class="grow mid">' + im('mascot', 'tree') + '<b>' + (err ? E(err) : '숲을 여는 중이에요…') + '</b>' + (err ? '<button class="btn" data-do="hre">다시 열기</button>' : '') + '</div>', 'o'); };
var none = function (img, t, s) { return '<div class="grow mid">' + im(img, 'tree') + '<h2>' + t + '</h2><p>' + s + '</p></div>'; };

/* ── 질문 투표 ── */
B.vote = function () {
  var v = x.vt(), now = x.now(), h, n; if (!v) return; var st = now < v.ce ? 0 : now < v.ve ? 1 : 2, dr = B.vd || (B.vd = {});
  var clk = st < 2 ? '<span class="clk hbc" role="timer" data-end="' + (st ? v.ve : v.ce) + '"></span>' : '';
  if (st === 0) {
    if (v.mine && !dr.ed) h = '<div class="grow mid">' + im('t2', 'tree') + '<h2>내 질문을 올렸어요</h2><p class="card hbw">' + E(v.mine) + '</p><small>지금까지 ' + v.n + '명이 올렸어요 · 곧 투표해요</small></div><button class="btn big" data-do="hved">고쳐 쓰기</button>';
    else { if (x.pg.dataset.hk === 'v0' + v.id && x.pg.querySelector('#hvq')) { tickClk(); return; } h = '<div class="grow mid">' + im('mascot', 'tree') + '<h2>함께 생각하고 싶은 질문이 있나요?</h2><p>한 사람이 하나씩 올려요. 1위가 오늘의 질문이 돼요.</p><textarea class="ta hbq" id="hvq" maxlength="60" placeholder="예) 우리 반 규칙은 누가 정해야 할까?">' + E(dr.x || v.mine || '') + '</textarea><p class="err" role="alert"></p></div><button class="btn go big" data-do="hvq">질문 올리기</button>'; }
    set(bar('질문 올리기', clk) + h, 'v0' + v.id);
    var t = x.pg.querySelector('#hvq'); if (t && !t.oninput) { t.oninput = function () { dr.x = t.value; x.pg.querySelector('[data-do=hvq]').disabled = t.value.trim().length < 5; }; t.oninput(); }
  } else if (st === 1) {
    var to = v.to || dr.to; n = (v.qs || []);
    set(bar('질문 투표', clk) + '<p><b>' + (to ? '물을 줬어요. 결과를 기다려요.' : '함께 이야기하고 싶은 질문 하나에 물을 줘요.') + '</b></p><div class="grow scroll list hbv" data-keep>' + (n.length ? n.map(function (q) { var my = q.s === me().sid; return '<button class="card hbvq' + (to === q.s ? ' on' : '') + '" data-do="hvv" data-s="' + q.s + '"' + (my || to ? ' disabled' : '') + '><span>' + E(q.x) + (my ? ' <small>내 질문</small>' : '') + '</span>' + (my ? '' : IC.drop) + '</button>'; }).join('') : none('mascot', v.qs ? '올라온 질문이 없어요' : '질문을 모으는 중이에요', '선생님이 질문을 정해 줄 거예요.')) + '</div><p class="mid"><small>표 수는 투표가 끝나면 보여요</small></p>', 'v1' + v.id);
  } else { n = (v.qs || []); set(bar('투표 결과') + (v.top ? '<div class="grow scroll list" data-keep><div class="mid">' + im('big1', 'tree') + '</div><div class="q"><small>가장 많은 물을 받은 질문</small>' + E(v.top) + '</div>' + n.slice(1).map(function (q, i) { return '<div class="card row1"><span><b>' + (i + 2) + '</b>&nbsp; ' + E(q.x) + '</span><span class="chip">' + IC.drop + (q.v || 0) + '</span></div>'; }).join('') + '</div>' : none('mascot', '결과를 모으는 중이에요', '잠깐만 기다려요.')) + '<p class="mid"><b>선생님이 시작하면 이 질문으로 나무를 키워요</b></p>', 'v2' + v.id); }
  tickClk();
};
function tickClk() { var c = x.pg.querySelector('.hbc'); if (!c) return; var l = +c.dataset.end - x.now(), t = x.mmss(l); x.tmSet(c, t); c.classList.toggle('hot', l < 20000); }
B.stage = function () { var v = x.vt(), n = x.now(); return v ? v.id + (n < v.ce ? 0 : n < v.ve ? 1 : 2) : ''; };

/* ── 반 목표 ── */
/* 반 숲 위쪽의 큰 나무: 목표를 채운 수만큼 (세 그루까지 그리고 넘으면 수로) */
B.big = function (g) { var n = g ? Math.floor(g.n / g.max) : 0; return n ? '<div class="hbig" role="img" aria-label="큰 나무 ' + n + '그루">' + Array(Math.min(n, 3) + 1).join(im('big2')) + (n > 3 ? '<b>' + n + '그루</b>' : '') + '</div>' : ''; };
B.goal = function () {
  if (!H) return opening('우리 반 목표'); var g = H.goal, big = Math.floor(g.n / g.max), now = g.n % g.max, r = now / g.max, top = Math.max.apply(null, g.rows.map(function (a) { return a.n; }).concat([g.max])), my = g.my, s = my[0] + my[1] + my[2] + my[3], z = [['고쳐 쓰기', my[0]], ['친구 글에 답', my[1]], ['물 주기', my[2]], ['햇살', my[3]]];
  set(bar('우리 반 목표', RO ? x.csel() : '') + '<div class="hbg grow scroll" data-keep><div class="hbgc">' + im(r >= .5 ? 'big1' : 'big0') + '<div><p class="hbn"><b>' + now + '</b> / ' + g.max + '</p><div class="hbb"><i style="width:' + Math.round(r * 100) + '%"></i></div><b>' + (big ? '다 채우면 큰 나무가 한 그루 더 서요' : '다 채우면 반 숲에 큰 나무가 서요') + '</b></div></div>' + (big ? '<div class="hbtw"><b>우리 반 큰 나무 ' + big + '그루</b><span>' + Array(Math.min(big, 12) + 1).join(im('big2')) + '</span></div>' : '') + '<div class="hbch">' + z.map(function (a) { return '<span class="chip">' + a[0] + '</span>'; }).join('') + '<small>하나에 1씩 모여요</small></div>' +
    '<div class="hbr"><p class="hbrt">반마다 지금까지 모은 수</p>' + g.rows.map(function (a) { return '<div class="' + (a.me ? 'on' : '') + '"><span>' + E(a.name) + '</span><i><u style="width:' + (a.n ? Math.max(3, Math.round(a.n / top * 100)) : 0) + '%"></u></i><b>' + a.n + '</b></div>'; }).join('') + '</div>' + (RO ? '' : '<div class="hbm">' + IC.lock + '<div><b>내가 보탠 것 ' + s + '</b><small>' + (s ? z.filter(function (a) { return a[1]; }).map(function (a) { return a[0] + ' ' + a[1]; }).join(' · ') : '수업에서 고쳐 쓰거나 답하면 모여요') + ' · 나만 봐요</small></div></div>') + '</div>', 'g');
};

/* ── 반 숲: 끝난 수업의 숲. 읽기와 물 주기만 ── */
function past() { return (H ? H.lessons : []).filter(function (l) { return !l.on; }); }
function fv(lid, who) { var c = FV[lid]; if (c || c === 0) return c; FV[lid] = 0; ask({ a: 'fview', lid: lid }, who).then(function (r) { if (r.ok) FV[lid] = r; else { delete FV[lid]; if (r.code !== 'BUSY' && r.code !== 'NET') FV[lid] = { bad: r.error }; } draw(); }); return 0; }
B.wood = function () {
  if (!H) return opening('반 숲'); var P = past(); if (!P.length) return set(bar('반 숲', chip(E(me().cls))) + none('field_seed', '첫 수업이 끝나면 숲이 열려요', '수업마다 우리 반 숲이 하나씩 남아요.'), 'w0');
  if (!P.some(function (l) { return l.lid === wl; })) wl = P[0].lid; var L = P.filter(function (l) { return l.lid === wl; })[0], F = fv(wl), days = more ? P : P.slice(0, 6), full = H.goal.n >= H.goal.max, h = '';
  if (F && F.bad) h = none('mascot', '숲을 열지 못했어요', E(F.bad)); else if (!F) h = '<div class="grow mid">' + im('mascot', 'tree') + '<b>숲을 여는 중이에요…</b></div>'; else {
    var v = F.view, m = v.me, all = (v.posts || []).slice(); if (m && m.x) all.unshift({ s: 'me', n: me().nick, x: m.x1 || m.x, l: m.l1 === undefined ? m.l : m.l1, a: [v.got.length, 0], f: m.x1 && m.x1 !== m.x, b: v.sent.length, w: v.mw || 0, sun: m.sun });
    var n = all.length, g = n <= 6 ? 3 : n <= 12 ? 4 : n <= 24 ? 6 : 7;
    h = '<div class="wood grow hbf" data-keep style="--n:' + g + ';--n5:' + Math.min(5, g) + ';--r:' + Math.max(3, Math.ceil(n / g)) + ';background-image:url(img/bg_myforest.webp)">' + (full ? B.big(H.goal) : '') + all.map(function (p) { return '<button class="tr' + (p.sun ? ' lit' : '') + (p.s === 'me' ? ' me' : '') + '" data-do="hsee" data-s="' + p.s + '">' + im(tree(p, p.b)) + (p.sun ? '<i>' + im('acc_sun2') + '</i>' : '') + '<b>' + E(p.n) + '</b></button>'; }).join('') + '</div>'; }
  set(bar('반 숲', chip(E(me().cls))) + '<div class="hbd0">' + days.map(function (l) { return '<button class="' + (l.lid === wl ? 'on' : '') + '" data-do="hday" data-l="' + l.lid + '">' + sd(l.date) + '</button>'; }).join('') + (P.length > 6 ? '<button data-do="hmore">' + (more ? '접기' : '더 보기') + '</button>' : '') + '</div><div class="q"><small>' + dt(L.date) + '의 질문</small>' + E(L.q) + '</div>' + h + (F && F.view ? '<p class="hbtip"><b>나무를 누르면 글이 열려요</b><span>' + IC.drop + (3 - Math.min(3, wetN(F))) + '번 더 줄 수 있어요</span></p>' : ''), 'w' + wl);
};
var wetN = function (F) { return (F.view.wet || []).length; };
function see(s) {
  var F = FV[wl], v = F.view, my = s === 'me', p = my ? null : v.posts.filter(function (q) { return q.s === s; })[0], m = v.me; if (!my && !p) return;
  var on = !my && v.wet.indexOf(s) >= 0, full = wetN(F) >= 3;
  pop('<div class="seh"><span class="sun' + ((my ? m.sun : p.sun) ? ' lit' : '') + '">' + im(my ? tree(m, v.sent.length) : tree(p, p.b)) + '</span><h2>' + E(my ? me().nick : p.n) + '</h2></div>' + (my ? x.cmp(m) + (v.got.length ? '<h3>받은 답 ' + v.got.length + '</h3>' + v.got.map(x.ga).join('') : '') : '<div class="card">' + (p.l >= 0 ? '<small>' + LN[p.l] + '</small>' : '') + '<p>' + E(p.x) + '</p></div><div class="row1"><small>받은 답 ' + (p.a[0] + p.a[1]) + '</small><span class="chip">' + IC.drop + p.w + '</span></div>') + '<div class="two">' + (my ? '' : '<button class="btn big wet" data-x="wet"' + (on || full ? ' disabled' : '') + '>' + (on ? '물 줬어요' : full ? '물을 다 줬어요' : '물 주기') + '</button>') + '<button class="btn go big" data-x="shut"' + (my ? ' style="grid-column:1/-1"' : '') + '>닫기</button></div>', function (k, b, o) {
    if (k !== 'wet') return; v.wet.push(s); p.w++; o.remove(); draw(); put('pastdrop', { lid: wl, to: s }, function () { v.wet = v.wet.filter(function (q) { return q !== s; }); p.w--; }); }, 'left');
}

/* ── 세계 숲 ── */
var MQ = function () { return W.Q[(+H.m.slice(5) + 1) % W.Q.length]; }, MI = function () { return (+H.m.slice(5) + 1) % W.Q.length; };
var XY = [[17, 72], [33, 93], [50, 70], [68, 94], [85, 73]];
function walk() {                                         // 지금 길의 나무 다섯: 한국 숲에는 우리 반 친구의 진짜 나무가 먼저 서요
  var a = [], mi = MI(); if (cn === '한국') a = H.trees.map(function (t) { return { id: t.s, n: t.n, l: t.l, ko: t.x, o: '', w: t.w, on: t.on, real: 1 }; });
  [mi, 1 - mi].forEach(function (q) { W.W[cn][q].forEach(function (p, i) { a.push({ id: cn + q + i, n: p[0], l: p[1], ko: p[2], o: p[3], w: (p[0].length + i) % 5, q: q, old: q !== mi }); }); });
  var R = a.filter(function (t) { return t.real; }), out = [], k; for (k = 0; k < R.length; k += 5) out.push(R.slice(k, k + 5)); if (out.length && out[out.length - 1].length < 5) { var ex = a.filter(function (t) { return !t.real && !t.old; }); while (out[out.length - 1].length < 5) out[out.length - 1].push(ex.shift()); a = ex.concat(a.filter(function (t) { return t.old; })); } else a = a.filter(function (t) { return !t.real; });
  for (k = 0; k < a.length; k += 5) out.push(a.slice(k, k + 5)); var w = wd(); out.forEach(function (P) { P.forEach(function (t) { if (!t.real && w.indexOf(t.id) >= 0) { t.on = 1; t.w++; } }); }); return out;
}
var wd = function () { var d = db.get('soop.wd') || {}; return d.m === (H && H.m) && d.s === me().sid ? d.a : []; };
B.world = function () {
  if (!H) return opening('세계 숲'); var head = '<div class="bar hbt" data-hub><div class="seg hbs"><button data-do="hseg" data-k="walk" class="' + (seg === 'walk' ? 'on' : '') + '">숲 산책</button><button data-do="hseg" data-k="q" class="' + (seg === 'q' ? 'on' : '') + '">질문 숲</button></div>'; if (seg === 'q') return qwood(head);
  var got = H.got.filter(function (g) { return !g.a; }).length, W5 = walk(), P; if (path >= W5.length) path = 0; P = W5[path]; if (pick < 0 || pick >= P.length) pick = Math.min(2, P.length - 1); var t = P[pick], left = 3 - H.wet;
  set(head + (RO ? '' : '<button class="btn sm hbl" data-do="hmail" aria-label="씨앗 나누기 기록">' + im('letter') + (got ? '<em>' + got + '</em>' : '') + '</button>') + '<select class="in hbcn" aria-label="나라">' + Object.keys(W.W).map(function (c) { return '<option' + (c === cn ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
    '<div class="card hbmq"><span><small>이달의 숲 질문</small><b>' + E(MQ()) + '</b></span>' + (RO ? '<span class="chip hbk">우리 반 나무 ' + H.trees.length + '</span>' : '<button class="btn go" data-do="htree">' + (H.tree ? '내 나무' : '내 나무 심기') + '</button>') + '</div>' +
    '<div class="hbwk grow"><span class="chip">' + E(cn) + ' 숲 · 길 ' + (path + 1) + ' / ' + W5.length + '</span><button class="btn go sm" data-do="hpath">다른 길로</button>' + P.map(function (t, i) { return '<button class="hbft' + (i === pick ? ' on' : '') + (t.on ? ' wt' : '') + '" data-do="hft" data-i="' + i + '" style="left:' + XY[i][0] + '%;top:' + XY[i][1] + '%;--k:' + (XY[i][1] > 85 ? 1.12 : .92) + '">' + im(t.on ? 't4_' + (4 - t.l) : 't3_' + (4 - t.l)) + '<b>' + E(t.n) + '</b></button>'; }).join('') + '</div>' +
    '<div class="card hbpt"><div class="hd">' + leaf(t.l) + '<b>' + E(t.n) + '</b><small>' + (t.real ? '우리 반' : E(cn) + ' · 예시 친구') + ' · ' + LN[t.l] + '</small><span class="chip">' + IC.drop + t.w + '</span></div>' + (t.old ? '<small>지난달 질문: ' + E(W.Q[t.q]) + '</small>' : '') + '<p class="hbtx">' + E(t.ko) + '</p><div class="hbft2"><button class="btn sm" data-do="hfull" hidden>더보기</button>' + (t.o ? '<button class="btn sm" data-do="horig">원문 보기</button>' : '') + (RO ? '' : '<button class="btn sm go" data-do="hask">질문 보내기</button>') + '</div></div>' + (RO ? '' :
    '<div class="hbwt"><span class="hbcan' + (t.on || left < 1 ? ' off' : '') + '">' + im('can_blue') + '</span><button class="btn go big" data-do="hwet"' + (t.on || left < 1 ? ' disabled' : '') + '>' + (t.on ? '물 줬어요' : left < 1 ? '오늘 물은 다 줬어요' : '물 주기 · ' + left + '번 남음') + '</button></div>'), 'k' + cn + path);
  var pg = x.pg, s = pg.querySelector('.hbcn'); s.onchange = function () { cn = this.value; path = 0; pick = -1; draw(); };
  var p = pg.querySelector('.hbtx'), long = p.scrollHeight > p.clientHeight + 3, rd = B.read = B.read || {}; pg.querySelector('[data-do=hfull]').hidden = !long; if (!RO && long && !rd[t.id] && !t.on && left > 0) pg.querySelector('[data-do=hwet]').textContent = '다 읽고 물 주기'; drag(pg.querySelector('.hbcan'));
};
function drag(c) {                                        // 물뿌리개를 나무로 끌어도 돼요
  if (!c || c.on1) return; c.on1 = 1; var o = null, hot = function (e) { var b = null, m = 90; x.pg.querySelectorAll('.hbft').forEach(function (f) { var r = f.getBoundingClientRect(), k = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY); if (k < m) { m = k; b = f; } }); return b; };
  c.onpointerdown = function (e) { if (c.classList.contains('off')) return; o = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); c.classList.add('dg'); };
  c.onpointermove = function (e) { if (!o) return; c.style.transform = 'translate(' + (e.clientX - o[0]) + 'px,' + (e.clientY - o[1]) + 'px) scale(1.2)'; var h = hot(e); x.pg.querySelectorAll('.hbft').forEach(function (f) { f.classList.toggle('hot', f === h); }); };
  c.onpointerup = c.onpointercancel = function (e) { if (!o) return; o = null; c.style.transform = ''; c.classList.remove('dg'); var h = e.type === 'pointerup' && hot(e); if (h) { pick = +h.dataset.i; B.A.hwet(); } };
}
function pour() {
  var f = x.pg.querySelector('.hbft.on'), box = x.pg.querySelector('.hbwk'); if (!f || !f.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return; var c = document.createElement('img'); c.src = 'img/can_blue.webp'; c.className = 'hbpr'; c.style.left = f.style.left; c.style.top = 'calc(' + f.style.top + ' - 9em)'; box.appendChild(c);
  c.animate([{ transform: 'rotate(0)', opacity: 0 }, { transform: 'rotate(-34deg)', opacity: 1, offset: .25 }, { transform: 'rotate(-34deg)', opacity: 1, offset: .8 }, { transform: 'rotate(0)', opacity: 0 }], { duration: 1100 }).onfinish = function () { c.remove(); };
  for (var i = 0; i < 6; i++) (function (i) { var d = document.createElement('i'); d.className = 'hbdr'; d.style.left = 'calc(' + f.style.left + ' + ' + (i * 5 - 16) + 'px)'; d.style.top = 'calc(' + f.style.top + ' - 6.4em)'; box.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translateY(3.4em)', opacity: 0 }], { duration: 650, delay: 260 + i * 70, fill: 'both' }).onfinish = function () { d.remove(); }; })(i);
  f.firstChild.animate([{ transform: 'none' }, { transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 500, delay: 780 });
}
function write(o) {                                       // 글이나 질문을 쓰는 창
  var v = pop('<h2>' + o.t + '</h2>' + (o.top || '') + (o.leaf ? '<div class="lfs">' + LN.map(function (n, i) { return '<button class="lf' + (o.l === i ? ' on' : '') + '" data-x="leaf" data-i="' + i + '">' + leaf(i) + n + '</button>'; }).join('') + '</div>' : '') + '<textarea class="ta" maxlength="' + o.max + '" placeholder="' + E(o.ph) + '">' + E(o.v || '') + '</textarea>' + (o.warn || '') + '<p class="err" role="alert"></p><div class="two"><button class="btn big" data-x="shut">닫기</button><button class="btn go big" data-x="ok">' + o.go + '</button></div>', function (k, b, w) {
    if (k === 'leaf') { o.l = +b.dataset.i; w.querySelectorAll('.lf').forEach(function (y) { y.classList.toggle('on', y === b); }); ck(); return; }
    if (k === 'ok') { b.disabled = true; var tx = w.querySelector('.ta').value.trim(); o.done(tx, o.l).then(function (r) { if (r && !r.ok) { b.disabled = false; w.querySelector('.err').textContent = r.error; return; } w.remove(); if (o.after) o.after(tx); draw(); }); } }, 'left hbwr'), t = v.querySelector('.ta');
  var ck = function () { v.querySelector('[data-x=ok]').disabled = t.value.trim().length < o.min || (o.leaf && !(o.l >= 0)); }; t.oninput = ck; ck(); return v;
}
var WARN = '<div class="hbwn">' + IC.warn + '<p><b>다른 나라 친구도 답할 수 있는 질문</b>으로 써요. 우리만 아는 이름 대신 누구나 아는 말로 바꿔요. 비방이나 욕설은 보내지지 않아요.</p></div>';
function mail() {
  var nm = {}; H.trees.forEach(function (t) { nm[t.s] = t.n; });
  var v = pop('<div class="seh">' + im('letter', 'hbli') + '<h2>씨앗 나누기</h2></div><h3>받은 씨앗 ' + H.got.length + '</h3>' + (H.got.length ? H.got.map(function (g) { return '<div class="card"><small>' + E(nm[g.s] || '우리 반 친구') + '의 질문</small><p><b>' + E(g.x) + '</b></p>' + (g.a ? '<p>' + E(g.a) + '</p><span class="chip">꽃이 피었어요</span>' : '<button class="btn sm go" data-x="an" data-id="' + E(g.id) + '">답 보내기</button>') + '</div>'; }).join('') : '<p>내 나무를 심으면 친구가 질문 씨앗을 보내요.</p>') + '<h3>보낸 씨앗 ' + H.sent.length + '</h3>' + (H.sent.length ? H.sent.map(function (g) { return '<div class="card row1"><span><small>' + E(nm[g.to] || g.to.replace(/\d+$/, '') + ' 예시 친구') + '에게</small><br><b>' + E(g.x) + '</b>' + (g.a ? '<br>' + E(g.a) : '') + '</span>' + im(g.a ? 't4' : 't2', 'hbmi') + '</div>'; }).join('') : '<p>친구 글을 읽고 질문을 보내 보세요. 답이 오면 꽃이 펴요.</p>') + '<button class="btn go big" data-x="shut">닫기</button>', function (k, b, w) {
    if (k !== 'an') return; var g = H.got.filter(function (y) { return y.id === b.dataset.id; })[0]; w.remove(); write({ t: '답 보내기', top: '<div class="card"><small>친구의 질문</small><p><b>' + E(g.x) + '</b></p></div>', max: 200, min: 5, ph: '나는 이렇게 생각해. 왜냐하면 ', go: '답 보내기', done: function (s) { return put('wa', { id: g.id, x: s }).then(function (r) { if (r.ok) g.a = s; return r; }); }, after: function () { x.grow('t4', '꽃이 피었어요', '친구의 질문 씨앗에 답했어요.'); } }); }, 'left'); return v;
}

/* 질문 숲: 씨앗 심기 → 학교 숲 → 나라 숲 → 세계 숲 */
function qwood(head) {
  var T = [['up', RO ? '학생 질문' : '씨앗 심기'], ['sc', '학교 숲'], ['na', '나라 숲'], ['wo', '세계 숲']], d = new Date(x.now()), left = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate(), h, q = H.q, now = q && q.m === H.m ? q : null;
  head += chip(left ? left + '일 남음' : '오늘까지') + '</div><div class="seg hbq4">' + T.map(function (t) { return '<button data-do="hqt" data-k="' + t[0] + '" class="' + (qtab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
  if (qtab === 'up') {
    if (RO) return set(head + x.asked(), 'q0'); var st = !now ? 0 : now.na ? 3 : now.rec ? 2 : 1, S = ['씨앗 심기', '선생님 확인', '학교 숲', '나라 숲'];
    h = '<div class="grow mid hbup scroll"><div class="hbgd">' + im(now ? ['', 't2', 't4', 'big1'][st] : 'field_seed', 'tree') + '</div>' + (now ? '<div class="q" style="align-self:stretch"><small>이달에 심은 내 질문</small>' + E(now.x) + '</div>' : '<h2>친구들과 나누고 싶은 질문이 있나요?</h2><p>한 달에 하나, 심고 싶은 사람만 심어요.</p>') + '<ol class="hbst">' + S.map(function (s, i) { return '<li class="' + (i < st || (i === 0 && now) ? 'ok' : i === st && now ? 'on' : '') + '"><i>' + (i + 1) + '</i>' + s + '</li>'; }).join('') + '</ol></div>' + (st < 2 ? '<button class="btn go big" data-do="hq">' + (now ? '고쳐서 다시 심기' : '질문 씨앗 심기') + '</button>' : '<p class="mid"><b>학교 숲에서 친구들의 물을 받고 있어요</b></p>');
    return set(head + h, 'q0');
  }
  var ex = qtab === 'na' ? W.NA.map(function (a, i) { return { id: 'exna' + i, x: a[0], w: a[1], ex: 1 }; }) : qtab === 'wo' ? W.WO.map(function (a, i) { return { id: 'exwo' + i, x: a[0], w: a[1], c: a[2], o: a[3], ex: 1 }; }) : [], real = (qtab === 'sc' ? H.sc : qtab === 'na' ? H.na : []).slice(), my = H.my[qtab];
  var rows = function (A) { var mx = Math.max.apply(null, A.map(function (a) { return a.w; }).concat([1])); return A.map(function (a, i) { var r = a.w / mx, own = q && q.id === a.id, on = my === a.id; return '<button class="hbqr' + (i === 0 && a.w ? ' top' : '') + (on ? ' on' : '') + '" data-do="' + (RO ? 'thq' : 'hgold') + '" data-id="' + E(a.id) + '" data-x="' + E(a.x) + '"' + (my || own ? ' disabled' : '') + '><em>' + (i + 1) + '</em>' + im(r >= .99 && a.w ? 'big2' : r >= .6 ? 't5' : r >= .3 ? 't4' : r > .08 ? 't3' : 't2') + '<span>' + (a.cl ? '<small>' + E(a.cl) + '</small>' : '') + E(a.x) + (own ? ' <small>내 질문</small>' : '') + ((my || RO) && a.c ? '<small>' + E(a.c) + (a.o ? ' · ' + E(a.o) : '') + '</small>' : '') + '</span><b>' + IC.gold + num(a.w + (on && a.ex ? 1 : 0)) + '</b></button>'; }).join(''); };
  h = '<p class="hbql"><b>' + { sc: '우리 학교 반들이 심은 질문', na: '다른 학교 친구들의 질문', wo: '나라마다 1등 질문' }[qtab] + '</b><small>' + (RO ? '질문을 누르면 우리 반 수업 질문으로 쓸 수 있어요' : qtab === 'wo' ? '물을 주면 어느 나라 질문인지 보여요' : qtab === 'sc' ? '선생님이 추천한 질문만 심겨요' : '학교 숲 질문 가운데 뽑힌 질문이에요') + '</small></p><div class="grow scroll list hbqf" data-keep>' + (real.length ? rows(real) : qtab === 'sc' ? none('field_seed', '아직 심긴 질문이 없어요', RO ? '학생 질문에서 추천하면 여기에 심겨요.' : '씨앗 심기에서 첫 질문을 심어 보세요.') : '') + (ex.length ? '<p class="hbex"><span class="chip">예시</span> 여러 학교가 함께하면 진짜 질문으로 바뀌어요</p>' + rows(ex) : '') + '</div>' + (RO ? '' : '<div class="hbwt gd"><span class="hbcan' + (my ? ' off' : '') + '">' + im('can_gold') + '</span><p><b>' + (my ? '이번 달 금빛 물을 줬어요' : '마음에 드는 질문을 누르면 금빛 물을 줘요') + '</b><small>숲마다 한 달에 한 방울</small></p></div>');
  set(head + h, 'q' + qtab);
}

/* ── 내 숲 ── */
var XP = function (d) { return d ? 2 + (d[8] ? 1 : 0) + (d[6] ? 2 : 0) + (d[11] ? 1 : 0) : 0; }, LV = [[50, '깊은 숲'], [30, '울창한 숲'], [15, '작은 숲'], [5, '세 그루'], [0, '풀밭']];
function sums(h) {
  var a = (h.lessons || []).filter(function (l) { return l.me; }), xp = a.reduce(function (n, l) { return n + XP(l.me); }, 0), k = LV.findIndex(function (v) { return xp >= v[0]; }), hi = k ? LV[k - 1][0] : 0, lo = LV[k][0];
  return { n: a.length, xp: xp, lv: 5 - k, name: LV[k][1], pc: hi ? (xp - lo) / (hi - lo) : 1, next: hi ? LV[k - 1][1] : '', miss: h.miss || 0, dew: h.dew === undefined ? 2 : h.dew, fr: a.filter(function (l) { return l.me[6]; }).length, sun: a.filter(function (l) { return l.me[11]; }).length, a: a };
}
var fimg = function (s) { return s.miss > 2 ? 'forest_sleep' : s.miss > 1 ? 'forest_thirsty' : 'forest' + Math.max(1, s.lv); };
B.me = function () {
  var M = mine(); others(); if (!H && !HL[me().sid]) return opening('내 숲'); if (sub) { var c = M.filter(function (y) { return y.sid === sub; })[0]; if (c && HL[sub] && HL[sub].lessons) return subj(c, HL[sub]); sub = null; }
  var od = db.get('soop.ord') || [], A = M.map(function (c) { var h = c.sid === me().sid && H ? H : HL[c.sid]; return h && h.lessons ? { c: c, s: sums(h) } : null; }).filter(Boolean), n = A.reduce(function (t, a) { return t + a.s.n; }, 0), sun = A.reduce(function (t, a) { return t + a.s.sun; }, 0);
  A.sort(function (a, b) { var i = od.indexOf(a.c.sid), j = od.indexOf(b.c.sid); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
  var foot = '<div class="two hbfo"><button class="btn" data-do="hadd">다른 반 코드 넣기</button><button class="btn" data-do="leave">나가기</button></div>';
  if (!n) return set(bar('내 숲', chip(E(me().nick))) + '<div class="grow mid">' + im('field_seed', 'tree') + '<p class="hbn"><b>0</b> 그루</p><h2>첫 수업을 마치면 첫 그루가 자라요</h2><p>질문이 쌓일수록 과목 숲이 울창해져요.</p></div>' + foot, 'm0');
  var k = A.length; set(bar('내 숲', chip(E(me().nick))) + '<div class="hbtot"><p class="hbn"><b>' + n + '</b> 그루</p><span class="chip">깊은 숲 ' + A.filter(function (a) { return a.s.lv === 5; }).length + '곳</span><span class="hbsn">' + im('acc_sun2') + sun + '</span></div><div class="hbfm grow n' + Math.min(k, 10) + '" style="--a:' + Math.min(3, k) + ';--b:' + Math.min(5, k > 6 ? Math.ceil(k / 2) : k > 3 ? Math.ceil(k / 2) : k) + ';--r:' + Math.ceil(k / Math.min(3, k)) + '">' + A.map(function (a) { return '<button class="hbfs" data-do="hsub" data-s="' + a.c.sid + '">' + im(fimg(a.s)) + (a.s.fr >= 8 ? '<u>' + im('fruit_ripe') + '</u>' : '') + '<b>' + E(a.c.subj || a.c.cls) + ' <em>' + a.s.n + '그루</em></b><i><s style="width:' + Math.round(a.s.pc * 100) + '%"></s></i></button>'; }).join('') + '</div><p class="hbtip"><b>숲을 누르면 자란 기록이 열려요</b>' + (k > 1 ? '<span>끌면 자리가 바뀌어요</span>' : '') + '</p>' + foot, 'm1'); swap();
};
function swap() {
  var box = x.pg.querySelector('.hbfm'), o = null; if (!box || box.on1) return; box.on1 = 1;
  box.onpointerdown = function (e) { var f = e.target.closest('.hbfs'); if (f) o = { f: f, x: e.clientX, y: e.clientY, id: e.pointerId }; };
  box.onpointermove = function (e) { if (!o) return; var a = e.clientX - o.x, b = e.clientY - o.y; if (!o.m && Math.hypot(a, b) < 10) return; if (!o.m) { o.m = 1; o.f.setPointerCapture(o.id); o.f.classList.add('dg'); } o.f.style.transform = 'translate(' + a + 'px,' + b + 'px) scale(1.08)'; };
  box.onpointerup = box.onpointercancel = function (e) { if (!o) return; var q = o; o = null; q.f.style.transform = ''; q.f.classList.remove('dg'); if (!q.m) return; B.sw = Date.now(); var L = [].slice.call(box.querySelectorAll('.hbfs')), best = null, m = 1e9; L.forEach(function (f) { if (f === q.f) return; var r = f.getBoundingClientRect(), k = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY); if (k < m) { m = k; best = f; } }); if (!best || m > 110) return;
    var ids = L.map(function (f) { return f.dataset.s; }), i = L.indexOf(q.f), j = L.indexOf(best), t = ids[i]; ids[i] = ids[j]; ids[j] = t; db.set('soop.ord', ids); draw(); };
}
var gw = 0; window.addEventListener('resize', function () { clearTimeout(gw); gw = setTimeout(function () { if (x.pg.querySelector('.hbgr')) { delete x.pg.dataset.hh; draw(); } }, 200); });
function graph(a) {                                       // 처음 글 → 고친 글 글자 수
  var L = a.slice(0, 10).reverse(), w = Math.max(280, Math.min(1100, x.pg.clientWidth - 64)), h = w > 600 ? 220 : 190, mx = Math.max.apply(null, L.map(function (l) { return l.me[1]; }).concat([40])), X = function (i) { return L.length < 2 ? w / 2 : 46 + i * (w - 92) / (L.length - 1); }, Y = function (v) { return h - 34 - v / mx * (h - 66); };
  var ln = function (k, c, d) { return '<polyline points="' + L.map(function (l, i) { return X(i) + ',' + Y(l.me[k]); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="4" stroke-linejoin="round"' + (d ? ' stroke-dasharray="7 7"' : '') + '/>' + L.map(function (l, i) { return '<circle cx="' + X(i) + '" cy="' + Y(l.me[k]) + '" r="6" fill="' + (d ? '#fff' : c) + '" stroke="' + c + '" stroke-width="3"/>'; }).join(''); };
  return '<svg class="hbgr" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="수업마다 처음 글과 고친 글의 글자 수"><path d="M20 ' + (h - 34) + 'H' + (w - 20) + '" stroke="#E2D5C2" stroke-width="2"/>' + ln(0, '#B79E84', 1) + ln(1, '#4F7D2F') + L.map(function (l, i) { return '<text x="' + X(i) + '" y="' + (h - 8) + '"' + (w / L.length < 52 ? ' style="font-size:14px"' : '') + '>' + sd(l.date) + '</text>' + (i === L.length - 1 ? '<text x="' + X(i) + '" y="' + (Y(l.me[1]) - 14) + '" class="b">' + l.me[1] + '자</text>' : ''); }).join('') + '</svg><p class="hblg"><span><i style="border-color:#B79E84;border-top-style:dashed"></i>처음 글</span><span><i style="border-color:#4F7D2F"></i>고친 글</span></p>';
}
function subj(c, h) {
  var s = sums(h), a = s.a, t = function (i) { return a.reduce(function (n, l) { return n + l.me[i]; }, 0); }, lf = a.filter(function (l) { return l.me[4] >= 0 && l.me[4] !== l.me[5]; }).length, dry = s.miss > 1;
  set('<div class="bar" data-hub><button class="btn sm bk" data-do="hback">‹ 이전</button><h2>' + E(c.subj || c.cls) + ' 숲</h2>' + chip(E(c.cls)) + '</div><div class="grow scroll list" data-keep><div class="card hbsb">' + im(fimg(s)) + '<div><h3>' + (s.miss > 2 ? '숲이 잠들었어요' : dry ? '숲이 목말라요' : s.name) + '</h3><p>' + (dry ? '숲은 그대로예요. 다음 수업에서 글을 쓰면 바로 깨어나요.' : s.next ? '곧 ' + s.next + '으로 자라요' : '가장 깊은 숲이 됐어요') + '</p><div class="hbb"><i style="width:' + Math.round(s.pc * 100) + '%"></i></div><small>' + s.n + '그루 · 경험치 ' + s.xp + (s.next ? ' / ' + LV[4 - s.lv][0] : '') + '</small>' + (dry && s.dew ? '<button class="btn sm wet" data-do="hdew" data-s="' + c.sid + '">이슬 방울 뿌리기 · ' + s.dew + '개</button>' : '') + '</div></div>' +
    (a.length > 1 ? '<div class="card"><h3>한 학기 동안 내 글</h3>' + graph(a) + '</div>' : '') + '<div class="card"><h3>내 생각이 자란 길</h3><div class="hbrd"><div><b>' + t(3) + '</b>쓴 문장</div><div><b>' + s.fr + '</b>고쳐 쓴 글</div><div><b>' + lf + '</b>잎을 바꾼 수업</div><div><b>' + t(9) + '</b>반대 입장에 답</div></div><small>나만 봐요</small></div>' + (s.fr >= 8 ? '<div class="card hbsb">' + im('harvest') + '<div><h3>큰 열매가 익었어요</h3><p>고쳐 쓴 글이 ' + s.fr + '편 쌓였어요.</p></div></div>' : '') +
    '<h3>수업마다</h3>' + a.map(function (l) { var d = l.me; return '<button class="card hbls" data-do="hles" data-l="' + l.lid + '" data-s="' + c.sid + '">' + im(d[6] ? 't5' : d[8] ? 't4' : 't3') + '<span><small>' + dt(l.date) + '</small><b>' + E(l.q) + '</b></span><em>+' + XP(d) + '</em></button>'; }).join('') + '</div>', 's' + c.sid);
}
/* 숲 일기 한 줄: 수업을 돌아보며 남겨요. 안 써도 돼요 */
function dia(m, ed) {
  var ch = m.x1 && (m.x1 !== m.x || m.l1 !== m.l); if (m.dia && !ed) return '<div class="card hbdi"><small>숲 일기 한 줄</small><p>' + E(m.dia) + '</p><button class="btn sm" data-x="died">고치기</button></div>';
  return '<div class="card hbdi"><small>숲 일기 한 줄 · 안 써도 돼요 · 선생님도 봐요</small><b>' + (ch ? '무엇 때문에 생각이 바뀌었나요?' : '생각은 같지만 이유가 더 단단해졌나요?') + '</b><input class="in" maxlength="100" value="' + E(m.dia || '') + '" aria-label="숲 일기 한 줄" placeholder="한 줄로 써요"><p class="err" role="alert"></p><button class="btn go" data-x="dia">남기기</button></div>';
}
function les(lid, who) {
  var F = fv(lid, who), v = pop('<b>글을 여는 중이에요…</b><button class="btn big" data-x="shut">닫기</button>', function (k, b) {
    var m = F.view.me, bx = v.querySelector('.hbdi'), i = bx.querySelector('input'); if (k === 'died') { bx.outerHTML = dia(m, 1); v.querySelector('.hbdi input').focus(); return; }
    var t = i.value.trim(); b.disabled = true; ask({ a: 'fput', t: 'dia', d: { lid: lid, x: t }, rid: x.rid() }, who).then(function (r) { if (!v.isConnected) return; if (!r.ok) { b.disabled = false; bx.querySelector('.err').textContent = r.error; return; } m.dia = t; bx.outerHTML = dia(m); });
  }, 'left'), n = 0, go = function () { if (!v.isConnected) return; F = FV[lid]; if (!F) { if (n++ < 60) setTimeout(go, 200); return; } var m = F.view && F.view.me; v.firstChild.innerHTML = '<div class="q"><small>질문</small>' + E(F.q || '') + '</div>' + (m && m.x ? x.cmp(m) + (F.view.got.length ? '<h3>받은 답 ' + F.view.got.length + '</h3>' + F.view.got.map(x.ga).join('') : '') + (m.seed ? '<div class="card"><small>남긴 씨앗</small><p>' + E(m.seed) + '</p></div>' : '') + dia(m) : '<p>' + E(F.bad || '이 수업에 쓴 글이 없어요.') + '</p>') + '<button class="btn go big" data-x="shut">닫기</button>'; }; go();
}

B.A = {
  htab: function (b) { sub = null; x.tab(b.dataset.k); if (b.dataset.k !== 'cls') { if (!H || Date.now() - at > 4000) load(); } draw(); }, hre: function () { err = ''; load(); draw(); },
  hved: function () { B.vd.ed = 1; draw(); }, hvq: function (b) { var v = x.vt(), t = x.pg.querySelector('#hvq').value.trim(), e = x.pg.querySelector('.err'); b.disabled = true; ask({ a: 'fput', t: 'vq', d: { id: v.id, x: t }, rid: x.rid() }).then(function (r) { if (!r.ok) { b.disabled = false; e.textContent = r.error; return; } v.mine = t; B.vd = { x: t }; draw(); x.poll(); }); },
  hvv: function (b) { var v = x.vt(), s = b.dataset.s; B.vd.to = s; draw(); ask({ a: 'fput', t: 'vv', d: { id: v.id, to: s }, rid: x.rid() }).then(function (r) { if (!r.ok) { B.vd.to = ''; x.toast(r.error); draw(); } }); },
  hday: function (b) { wl = b.dataset.l; delete FV[wl]; draw(); }, hmore: function () { more = !more; draw(); }, hsee: function (b) { see(b.dataset.s); },
  hseg: function (b) { seg = b.dataset.k; draw(); }, hqt: function (b) { qtab = b.dataset.k; draw(); }, hpath: function () { path++; pick = -1; draw(); var w = x.pg.querySelector('.hbwk'); if (w && w.animate) w.animate([{ opacity: .3, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' }); }, hft: function (b) { pick = +b.dataset.i; draw(); },
  hfull: function (b, after) { var t = walk()[path][pick]; B.read[t.id] = 1; pop('<div class="hd">' + leaf(t.l) + '<h2>' + E(t.n) + '</h2></div><p class="card">' + E(t.ko) + '</p>' + (t.o ? '<p class="card"><small>원문</small><br>' + E(t.o) + '</p>' : '') + '<button class="btn go big" data-x="' + (after === 1 ? 'pour' : 'shut') + '">' + (after === 1 ? '물 주기' : '다 읽었어요') + '</button>', function (k, b, w) { w.remove(); B.A.hwet(); }, 'left'); draw(); },
  horig: function (b) { var t = walk()[path][pick], p = x.pg.querySelector('.hbtx'), on = p.textContent === t.ko; p.textContent = on ? t.o : t.ko; b.textContent = on ? '우리말 보기' : '원문 보기'; },
  hwet: function () { var t = walk()[path][pick], f = x.pg.querySelector('[data-do=hfull]'); if (H.wet >= 3 || t.on) return draw(); if (f && !f.hidden && !B.read[t.id]) return B.A.hfull(null, 1); H.wet++; if (t.real) H.trees.forEach(function (r) { if (r.s === t.id) { r.on = 1; r.w++; } }); else db.set('soop.wd', { m: H.m, s: me().sid, a: wd().concat(t.id) }); x.pg.querySelectorAll('.hbft').forEach(function (g, i) { g.classList.toggle('on', i === pick); }); pour(); setTimeout(draw, 1150); put('wd', { to: t.id }, function () { H.wet--; }); },
  htree: function () { var o = H.tree || {}; write({ t: '이달의 숲 질문', top: '<div class="q">' + E(MQ()) + '</div>', leaf: 1, l: o.l, v: o.x, max: 300, min: 10, ph: '나는 이렇게 생각해. 왜냐하면 ', go: H.tree ? '고쳐 심기' : '내 나무 심기', done: function (s, l) { return put('tree', { x: s, l: l }).then(function (r) { if (r.ok) H.tree = { x: s, l: l }; return r; }); }, after: function () { x.grow('t3_' + (4 - H.tree.l), '내 나무를 심었어요', '우리 반 친구가 숲 산책에서 만나요.'); } }); },
  hask: function () { var t = walk()[path][pick]; write({ t: '씨앗 나누기', top: '<div class="card"><small>' + E(t.n) + '의 글</small><p>' + E(t.ko) + '</p></div>', max: 60, min: 5, ph: '~일까?로 끝나는 질문', warn: WARN, go: '씨앗 보내기', done: function (s) { return put('wq', { to: t.id, x: s }).then(function (r) { if (r.ok) H.sent.push({ id: 'n', to: t.id, x: s, a: '' }); return r; }); }, after: function () { x.grow('t2', '씨앗이 도착했어요', t.real ? '친구가 답하면 꽃이 펴요.' : '예시 친구라서 답은 오지 않아요. 우리 반 친구에게 보내면 답을 받을 수 있어요.'); } }); },
  hmail: mail, hq: function () { var q = H.q && H.q.m === H.m ? H.q.x : ''; write({ t: '질문 씨앗 심기', top: '<p>어느 과목이든, 친구들과 오래 생각하고 싶은 질문을 써요.</p>', v: q, max: 60, min: 5, ph: '예) 동물원은 동물에게 좋은 곳일까?', warn: WARN.replace('다른 나라 친구도', '다른 반 친구도'), go: '심기', done: function (s) { return put('q', { x: s }).then(function (r) { if (r.ok) H.q = { x: s, m: H.m, id: (H.q || {}).id || 'n', w: 0 }; return r; }); }, after: function () { x.grow('t2', '질문을 심었어요', '선생님이 추천하면 학교 숲에 심겨요.'); } }); },
  hgold: function (b) { var id = b.dataset.id, f = qtab; H.my[f] = id; H.sc.concat(H.na).forEach(function (q) { if (q.id === id) q.w++; }); draw(); put('qd', { f: f, to: id }, function () { delete H.my[f]; }); },
  hsub: function (b) { if (Date.now() - (B.sw || 0) < 350) return; sub = b.dataset.s; draw(); }, hback: function () { sub = null; draw(); }, hles: function (b) { les(b.dataset.l, mine().filter(function (c) { return c.sid === b.dataset.s; })[0]); },
  hdew: function (b) { var c = mine().filter(function (y) { return y.sid === b.dataset.s; })[0], h = c.sid === me().sid ? H : HL[c.sid]; b.disabled = true; ask({ a: 'fput', t: 'dew', d: {}, rid: x.rid() }, c).then(function (r) { if (!r.ok) { x.toast(r.error); b.disabled = false; return; } h.miss = 0; h.dew--; x.grow('forest' + Math.max(1, sums(h).lv), '숲이 깨어났어요', '이슬 방울이 숲을 적셨어요.'); draw(); }); },
  hadd: function () { x.add(); }
};
B.away = '<div class="hbwn">' + IC.warn + '<p><b>수업 화면을 나가면 선생님께 보여요.</b></p></div>'; B.tabs = TABS.map(function (t) { return [t[0], t[1], IC[t[0]]]; });
B.nav = function (on, bak) {
  var n = root.querySelector('.hbnav'); root.classList.toggle('hasnav', !!on); if (!on) { if (n) n.remove(); return; } if (!n) { n = document.createElement('nav'); n.className = 'hbnav'; n.setAttribute('aria-label', RO ? '선생님 메뉴' : '학생 메뉴'); root.appendChild(n); }
  var h = TABS.map(function (t) { return '<button data-do="htab" data-k="' + t[0] + '" class="' + (x.tab() === t[0] ? 'on' : '') + '"' + (x.tab() === t[0] ? ' aria-current="page"' : '') + '>' + IC[t[0]] + (bak && t[0] === 'cls' ? '수업으로' : t[1]) + '</button>'; }).join(''); n.classList.toggle('bak', !!bak); if (n.dataset.h !== h) { n.dataset.h = h; n.innerHTML = h; }
};
B.feed = function (r) { H = r; }; B.tick = tickClk; B.load = load; B.depth = function () { return sub ? 1 : 0; }; B.back = function () { if (sub) { sub = null; draw(); return true; } return false; };
B.reset = function () { H = null; HL = {}; FV = {}; sub = null; wl = null; err = ''; clearTimeout(tmr); busy = 0; B.vd = {}; };
B.fresh = function () { FV = {}; H = null; HL = {}; };     // 수업이 끝나면 새로 읽어요
B.kill = function () { clearTimeout(tmr); };
return B;
};
