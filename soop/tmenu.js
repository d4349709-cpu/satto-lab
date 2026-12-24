/* 생각이 숲숲 – 선생님 메뉴: 반 숲 · 세계 숲 · 반 목표 · 학생 기록
   학생 화면(hub.js)을 읽기만 하는 모습으로 함께 쓰고, 학생 기록(누가기록)은 여기서 그려요. */
window.SOOP_TMENU = function (x, m) {
'use strict';
var E = x.E, im = x.im, LN = x.LN, F = null, fc = '', at = 0, busy = 0, err = '', tab = 'wood', sid = null, wl = null, term = '', FV = {}, all = 0;
var sd = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate(); }, dt = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
var HB = window.SOOP_HUB({ ro: 1, E: E, im: im, leaf: x.leaf, tree: x.tree, LN: LN, LC: x.LC, root: x.root, pg: x.pg, db: x.db, now: x.now, mmss: x.mmss, tmSet: x.tmSet, toast: x.toast, draw: draw, load: load, me: function () { return { sid: '', nick: '', cls: x.cls().name }; }, tab: function () { return x.view() === 'hub' ? tab : 'cls'; }, asked: asked, csel: function () { return csel(); } });
var csel = function () { var H = x.all(); return H.length < 2 || x.bak() ? '' : '<select class="in tmcs" aria-label="반 고르기">' + H.map(function (c) { return '<option value="' + c.cid + '"' + (c.cid === x.cid() ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select>'; };
var bar = function (t, r) { return '<div class="bar" data-hub>' + x.nb + '<h2>' + t + '</h2>' + csel() + (r || '') + '</div>'; };
function set(h, k) { var pg = x.pg; if (pg.dataset.hh === h && pg.querySelector('[data-hub]')) return; var s = pg.querySelector('[data-keep]'), y = s && pg.dataset.hk === k ? s.scrollTop : 0; pg.innerHTML = h; pg.dataset.hh = h; pg.dataset.hk = k; s = pg.querySelector('[data-keep]'); if (s) s.scrollTop = y; }
function load() {
  if (busy) return; busy = 1; var c = x.cid();
  x.call({ a: 'tforest', cid: c }).then(function (r) { busy = 0; if (x.dead()) return; if (c !== x.cid()) return x.view() === 'hub' ? load() : 0; if (!r.ok) err = r.error; else { err = ''; F = r; fc = c; at = Date.now(); m.feed(r); feed(); } if (x.view() === 'hub') draw(); });
}
function feed() {                                         // 학생 화면이 읽는 모양으로 바꿔 줘요. 선생님에게는 별명 대신 이름
  var N = {}; F.stu.forEach(function (s) { N[s.sid] = x.nm(s); }); var g = F.goal || { n: 0, max: 10, rows: [], my: [0, 0, 0, 0] };
  HB.feed({ m: F.m, goal: g, trees: (F.trees || []).map(function (t) { return { s: t.s, n: N[t.s] || '', l: t.l, x: t.x, w: t.w, on: 0 }; }), tree: null, wet: 0, got: [], sent: [], q: null, my: {}, sc: F.sc || [], na: F.na || [], lessons: [] });
}
var none = function (img, t, s) { return '<div class="grow mid">' + im(img, 'tree') + '<h2>' + t + '</h2><p>' + s + '</p></div>'; };
/* 학생이 '씨앗 심기'에서 심은 질문: 추천하면 학교 숲에 심겨요 */
function asked() {
  var N = {}; F.stu.forEach(function (s) { N[s.sid] = x.nm(s); }); var Q = Object.keys(F.Q).filter(function (k) { return F.Q[k].x; });
  return '<div class="hbql tmql"><b>학생들이 심은 질문</b><small>추천하면 학교 숲에 심겨 다른 반도 봐요</small>' + csel() + '</div><div class="grow scroll list hbqf" data-keep>' + (Q.length ? Q.map(function (k) { var on = F.rec.indexOf(k) >= 0; return '<div class="hbqr tmq"><span><small>' + E(N[F.Q[k].s] || '') + '</small>' + E(F.Q[k].x) + '</span><button class="btn sm" data-do="thq" data-x="' + E(F.Q[k].x) + '">수업에 쓰기</button><button class="btn sm' + (on ? ' done' : ' go') + '" data-do="threc" data-id="' + E(k) + '" aria-pressed="' + on + '">' + (on ? '추천함' : '추천') + '</button></div>'; }).join('') : none('field_seed', '아직 심은 질문이 없어요', '학생이 세계 숲의 질문 숲에서 심으면 여기에 모여요.')) + '</div>';
}
/* 반 숲: 끝난 수업의 숲. 나무를 누르면 그 학생의 자란 기록으로 가요 */
function wood() {
  var P = F.lessons.filter(function (l) { return l.i > 4; }).sort(function (a, b) { return b.date - a.date; }); if (!P.length) return set(bar('반 숲') + none('field_seed', '첫 수업이 끝나면 숲이 열려요', '수업마다 우리 반 숲이 하나씩 남아요.'), 'tw0');
  if (!P.some(function (l) { return l.lid === wl; })) wl = P[0].lid; var L = P.filter(function (l) { return l.lid === wl; })[0], V = FV[wl], id = wl, h;
  if (!V) { FV[id] = { wait: 1 }; x.call({ a: 'tpoll', lid: id }).then(function (r) { if (r.ok) FV[id] = r; else FV[id] = { bad: r.error }; if (x.view() === 'hub' && tab === 'wood') draw(); }); V = FV[id]; }
  if (V.bad) h = none('mascot', '숲을 열지 못했어요', E(V.bad)); else if (V.wait) h = '<div class="grow mid">' + im('mascot', 'tree') + '<b>숲을 여는 중이에요…</b></div>'; else {
    var an = {}, S = V.stu.filter(function (s) { return (V.P[s.sid] || {}).x; }).sort(function (a, b) { return a.no - b.no; }), n = S.length, g = n <= 6 ? 3 : n <= 12 ? 4 : n <= 24 ? 6 : 7; V.A.forEach(function (a) { an[a.from] = 1; });
    h = '<div class="wood grow hbf" data-keep style="--n:' + g + ';--n5:' + Math.min(5, g) + ';--r:' + Math.max(3, Math.ceil(n / g)) + ';background-image:url(img/bg_myforest.webp)">' + S.map(function (s) { var p = V.P[s.sid]; return '<button class="tr' + (p.sun ? ' lit' : '') + '" data-do="threr" data-k="rec" data-l="' + wl + '" data-s="' + s.sid + '">' + im(p.hide ? 'cloud_cover' : x.tree(p, an[s.sid])) + (p.sun ? '<i>' + im('acc_sun2') + '</i>' : '') + '<b>' + E(x.nm(s)) + '</b></button>'; }).join('') + '</div>'; }
  set(bar('반 숲') + '<div class="hbd0">' + (all ? P : P.slice(0, 6)).map(function (l) { return '<button class="' + (l.lid === wl ? 'on' : '') + '" data-do="thday" data-l="' + l.lid + '">' + sd(l.date) + '</button>'; }).join('') + (P.length > 6 ? '<button data-do="thmore">' + (all ? '접기' : '더 보기') + '</button>' : '') + '</div><div class="q"><small>' + dt(L.date) + '의 질문</small>' + E(L.q) + '</div>' + h + '<p class="hbtip"><b>나무를 누르면 그 학생의 자란 기록이 열려요</b></p>', 'tw' + wl);
}
/* 학생 기록: 한 학기 동안 쌓인 기록(누가기록) */
var pts = function (l, s) { var R = m.rub(), g = ((F.G || {})[l.lid] || {})[s] || [], on = 0, n = R.reduce(function (a, r, k) { if (g[k] >= 0 && g[k] !== null && r.P[g[k]] !== undefined) { on = 1; return a + r.P[g[k]]; } return a; }, 0); return on ? n : null; };
var terms = function () { var T = m.terms(); return { T: T, K: Object.keys(T).sort().reverse() }; };
var tname = function (k) { var a = k.split('-'); return a[0] + '년 ' + a[1] + '학기'; };
function stus() { return F.stu.slice().sort(function (a, b) { return a.no - b.no; }); }
function pick(T) { if (T.K.indexOf(term) < 0) term = T.K[0]; return (T.T[term] || []).slice().sort(function (a, b) { return b.date - a.date; }); }
function sel(T) { return T.K.length ? '<select class="in tmt" aria-label="학기">' + T.K.map(function (k) { return '<option value="' + k + '"' + (k === term ? ' selected' : '') + '>' + tname(k) + '</option>'; }).join('') + '</select>' : ''; }
function stu() {
  var T = terms(), L = pick(T), S = stus(), one = sid && S.filter(function (s) { return s.sid === sid; })[0]; if (one) return card(one, S, T, L); sid = null;
  if (!S.length) return set(bar('학생 기록') + none('mascot', '아직 들어온 학생이 없어요', '학생이 반 코드로 들어오면 여기에 모여요.'), 'ts0');
  set(bar('학생 기록', sel(T) + '<button class="btn sm go" data-do="thx">누가기록 엑셀</button>') + '<div class="card tml grow"><div class="tmh"><span>학생</span><span>쓴 글</span><span>고쳐 씀</span><span>친구에게 답</span><span>채점</span><span>세특 메모</span></div><div class="scroll grow" data-keep>' + S.map(function (s) {
    var A = L.filter(function (l) { return l.s[s.sid]; }), c = function (i) { return A.filter(function (l) { return l.s[s.sid][i]; }).length; }, g = A.filter(function (l) { return pts(l, s.sid) !== null; }).length, me = (F.M || {})[s.sid]; return '<button class="tmr" data-do="thst" data-s="' + s.sid + '"><span><b>' + E(x.nm(s)) + '</b><small>' + E(s.no) + '</small></span><span>' + A.length + '<small>/' + L.length + '</small></span><span>' + c(6) + '</span><span>' + c(8) + '</span><span>' + g + '<small>/' + A.length + '</small></span><span class="tmm">' + (me ? E(me) : '<small>-</small>') + '</span></button>'; }).join('') + '</div></div>', 'ts' + term);
}
function card(s, S, T, L) {
  var A = L.filter(function (l) { return l.s[s.sid]; }), me = (F.M || {})[s.sid] || '', t = function (i) { return A.reduce(function (n, l) { return n + l.s[s.sid][i]; }, 0); }, n = function (i) { return A.filter(function (l) { return l.s[s.sid][i]; }).length; }, G = A.slice(0, 10).reverse().map(function (l) { return { d: l.date, a: l.s[s.sid][0], b: l.s[s.sid][1] }; }), old = x.pg.querySelector('#thm'), keep = old && old.dataset.s === s.sid && old.value !== old.defaultValue ? old.value : null;
  set(bar('학생 기록', sel(T)) + '<div class="tmn"><button class="btn sm" data-do="thall">‹ 모두</button><button class="btn sm" data-do="thmv" data-n="-1" aria-label="이전 학생">‹</button><select class="in tms" aria-label="학생">' + S.map(function (y) { return '<option value="' + y.sid + '"' + (y.sid === s.sid ? ' selected' : '') + '>' + E(x.full(y)) + '</option>'; }).join('') + '</select><button class="btn sm" data-do="thmv" data-n="1" aria-label="다음 학생">›</button></div><div class="tmc2 grow scroll" data-keep><div class="tmcl">' +
    '<div class="nums tmk"><div><b>' + A.length + '</b>쓴 글</div><div><b>' + n(6) + '</b>고쳐 쓴 글</div><div><b>' + n(9) + '</b>반대 입장에 답</div><div><b>' + A.filter(function (l) { var d = l.s[s.sid]; return d[4] >= 0 && d[4] !== d[5]; }).length + '</b>잎을 바꿈</div></div>' + (G.length ? '<div class="card"><h3>글이 자란 정도</h3>' + m.graph(G) + '</div>' : '') +
    '<div class="card tmme"><h3>세특 메모</h3><textarea class="ta" id="thm" data-s="' + s.sid + '" maxlength="500" placeholder="학기 동안 본 모습을 적어 두세요. 채점 화면의 메모와 같아요.">' + E(me) + '</textarea><div class="wh"><small class="thms" role="status"></small><button class="btn sm go" data-do="thsv">저장</button></div></div></div><div class="tmcr"><h3>수업마다</h3>' + (A.length ? A.map(function (l) { var d = l.s[s.sid], p = pts(l, s.sid); return '<div class="card tmu"><small>' + dt(l.date) + '</small><b>' + E(l.q) + '</b><span class="tmv">' + d[0] + '자 → ' + d[1] + '자' + (d[4] >= 0 ? ' · ' + LN[d[4]] + (d[5] !== d[4] ? ' → ' + LN[d[5]] : '') : '') + (d[8] ? ' · 답 ' + d[8] : '') + '</span><div><button class="btn sm" data-do="threr" data-k="rec" data-l="' + l.lid + '" data-s="' + s.sid + '">글 보기</button><button class="btn sm go" data-do="threr" data-k="grd" data-l="' + l.lid + '" data-s="' + s.sid + '">' + (p === null ? '채점하기' : '채점 ' + p + '점') + '</button></div></div>'; }).join('') : '<p class="card">이 학기에 쓴 글이 없어요.</p>') + '</div></div>', 'tc' + s.sid + term);
  if (keep !== null) { var e = x.pg.querySelector('#thm'); if (e) e.value = keep; }
}
x.root.addEventListener('change', function (e) { if (x.view() !== 'hub') return; var v = e.target.value; if (e.target.matches('.tmcs')) { memo(); sid = null; wl = null; term = ''; HB.feed(null); FV = {}; err = ''; x.setC(v); } else if (e.target.matches('.tmt')) { memo(); term = v; draw(); } else if (e.target.matches('.tms')) go(v); });
function memo(say) {                                      // 고친 메모는 다른 곳으로 갈 때도 저장해요
  var e = x.pg.querySelector('#thm'); if (!e || !F) return; var s = e.dataset.s, t = e.value.trim(), old = (F.M || {})[s] || ''; if (t === old) { if (say) say('저장했어요'); return; }
  F.M = F.M || {}; F.M[s] = t; e.defaultValue = t; m.put('memo', { x: t }, s).then(function (r) { if (!r.ok) { F.M[s] = old; x.toast('메모를 저장하지 못했어요. ' + r.error); } else if (say) say('저장했어요'); });
}
function go(s) { memo(); sid = s; x.mark(); draw(); }
function csv() {
  var T = terms(), L = pick(T).slice().reverse(), R = [['학번', '이름', '날짜', '질문', '처음 글자 수', '고친 글자 수', '처음 입장', '고친 입장', '고쳐 씀', '친구에게 답', '반대 입장에 답', '점수', '세특 메모']]; stus().forEach(function (s) { L.forEach(function (l) { var d = l.s[s.sid]; if (!d) return; var p = pts(l, s.sid); R.push([s.no, x.nm(s), dt(l.date), l.q, d[0], d[1], d[4] >= 0 ? LN[d[4]] : '', d[5] >= 0 ? LN[d[5]] : '', d[6] ? 'O' : '', d[8], d[9], p === null ? '' : p, (F.M || {})[s.sid] || '']); }); });
  return '\ufeff' + R.map(function (r) { return r.map(m.cell).join(','); }).join('\r\n');
}
function draw() {
  if (x.view() !== 'hub' || x.dead()) return; x.root.classList.toggle('s', tab !== 'stu'); x.root.classList.toggle('t', tab === 'stu'); HB.nav(true, x.bak());
  var N = m.cur(); if (N !== F || fc !== x.cid()) { F = N && N.trees ? N : null; fc = F ? x.cid() : ''; if (F) feed(); }   // 채점 화면과 같은 자료를 봐서 점수·메모가 늘 같아요
  if (!F) { if (!err) load(); return set(bar({ wood: '반 숲', world: '세계 숲', goal: '반 목표', stu: '학생 기록' }[tab]) + '<div class="grow mid">' + im('mascot', 'tree') + '<b>' + (err ? E(err) : '숲을 여는 중이에요…') + '</b>' + (err ? '<button class="btn" data-do="thre">다시 열기</button>' : '') + '</div>', 'to'); }
  if (tab === 'wood') wood(); else if (tab === 'stu') stu(); else HB[tab]();
}
var A = {
  htab: function (b) { var k = b.dataset.k; memo(); if (k === 'cls') return x.toCls(); if (x.view() === 'hub' && k === tab) sid = null; tab = k; sid = null; x.open(); },
  thre: function () { err = ''; draw(); }, thday: function (b) { wl = b.dataset.l; draw(); }, thmore: function () { all = !all; draw(); },
  thst: function (b) { go(b.dataset.s); }, thall: function () { go(null); }, thmv: function (b) { var S = stus(), i = S.findIndex(function (s) { return s.sid === sid; }); go(S[(i + +b.dataset.n + S.length) % S.length].sid); },
  thsv: function () { memo(function (t) { var e = x.pg.querySelector('.thms'); if (e) e.textContent = t; }); }, threr: function (b) { memo(); delete FV[b.dataset.l]; x.rec(b.dataset.l, b.dataset.k, b.dataset.s); },
  thq: function (b) { var q = b.dataset.x; m.pop('<h2>이 질문으로 수업할까요?</h2><div class="q">' + E(q) + '</div><p>‘오늘의 질문’ 칸에 넣어 드려요. 고쳐 쓸 수 있어요.</p><div class="two"><button class="btn big" data-x="shut">닫기</button><button class="btn go big" data-x="ok">오늘의 질문에 넣기</button></div>', function (k, y, v) { v.remove(); x.useQ(q); }, ''); },
  threc: function (b) { var id = b.dataset.id, i = F.rec.indexOf(id), on = i >= 0, q = F.Q[id].x, name = x.cls().name; if (on) { F.rec.splice(i, 1); F.sc = (F.sc || []).filter(function (z) { return z.id !== id; }); } else { F.rec.push(id); F.sc = (F.sc || []).concat([{ id: id, x: q, w: 0, cl: name }]); } feed(); draw(); m.put('rec', { id: id, x: q, off: on ? 1 : 0 }).then(function (r) { if (!r.ok) x.toast(r.error); load(); }); },
  thx: function () { m.save('생각이숲숲_누가기록.csv', csv(), 'text/csv;charset=utf-8'); }
};
['hseg', 'hqt', 'hpath', 'hft', 'hfull', 'horig'].forEach(function (k) { A[k] = HB.A[k]; });
return { A: A, tabs: HB.tabs, draw: function () { if (F && Date.now() - at > 5000) load(); draw(); }, state: function (v) { if (v) { var a = v.split('|'); tab = a[0]; sid = a[1] || null; } return tab + '|' + (sid || ''); }, csv: csv, leave: memo,
  nav: function (on, bak) { if (!on || x.view() !== 'hub') { x.root.classList.remove('s'); x.root.classList.add('t'); } HB.nav(on, bak); }, fresh: function () { FV = {}; at = 0; F = null; err = ''; } };
};
