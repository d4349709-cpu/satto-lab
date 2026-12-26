/* 생각이 숲숲 – 선생님 메뉴: 반 숲 · 세계 숲 · 반 목표 · 학생 기록
   학생 화면(hub.js)을 읽기만 하는 모습으로 함께 쓰고, 학생 기록(누가기록)은 여기서 그려요. */
window.SOOP_TMENU = function (x, m) {
'use strict';
var E = x.E, im = x.im, LN = x.LN, F = null, fc = '', at = 0, busy = 0, err = '', tab = 'wood', sid = null, day = null, wl = null, term = '', FV = {}, all = 0, from = '', OP = {};
var ph = function () { return x.root.clientWidth <= 560; };    // 휴대폰: 긴 칸은 한 줄로 접어 두고 누르면 펴져요
var sd = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate(); }, dt = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
var HB = window.SOOP_HUB({ ro: 1, E: E, im: im, leaf: x.leaf, tree: x.tree, LN: LN, LC: x.LC, root: x.root, pg: x.pg, db: x.db, now: x.now, mmss: x.mmss, tmSet: x.tmSet, toast: x.toast, draw: draw, load: load, me: function () { return { sid: '', nick: '', cls: x.cls().name }; }, tab: function () { return x.view() === 'hub' ? tab : 'cls'; }, asked: asked, csel: function () { return csel(); } });
var csel = function () { var H = x.all(); return H.length < 2 || x.bak() ? '' : '<select class="in tmcs" aria-label="반 고르기">' + H.map(function (c) { return '<option value="' + c.cid + '"' + (c.cid === x.cid() ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select>'; };
/* 아래 메뉴로 바로 오가는 화면이라 위에는 이전·메뉴를 두지 않아요. 다른 화면에서 한 학생을 눌러 들어왔을 때만 '이전' */
var bar = function (t, r) { return '<div class="bar" data-hub>' + (tab === 'stu' && from ? '<button class="btn sm bk" data-do="thbk">‹ 이전</button>' : '') + '<h2>' + t + '</h2>' + csel() + (r || '') + '</div>'; };
function set(h, k) {                                      // data-keep 칸의 스크롤 자리는 다시 그려도 그대로. 학생 목록(list)은 학생을 바꿔도 그대로
  var pg = x.pg, Y = {}, ks = function () { return [].slice.call(pg.querySelectorAll('[data-keep]')); }; if (pg.dataset.hh === h && pg.querySelector('[data-hub]')) return;
  ks().forEach(function (e) { var n = e.dataset.keep; if (n === 'list' || pg.dataset.hk === k) Y[n] = [e.scrollTop, e.scrollLeft]; }); pg.innerHTML = h; pg.dataset.hh = h; pg.dataset.hk = k;
  ks().forEach(function (e) { var y = Y[e.dataset.keep], o = e.dataset.keep === 'list' && e.querySelector('.on'); if (y) { e.scrollTop = y[0]; e.scrollLeft = y[1]; } if (o) { var a = o.getBoundingClientRect(), b = e.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) e.scrollTop += a.top - b.top - b.height / 2; if (a.left < b.left || a.right > b.right) e.scrollLeft += a.left - b.left - b.width / 2; } });
}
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
  return '<div class="hbql tmql"><b>학생들이 심은 질문</b><small>추천하면 학교 숲에 심겨 다른 반도 봐요</small>' + csel() + '</div><div class="grow scroll list hbqf" data-keep="m">' + (Q.length ? Q.map(function (k) { var on = F.rec.indexOf(k) >= 0; return '<div class="hbqr tmq"><span><small>' + E(N[F.Q[k].s] || '') + '</small>' + E(F.Q[k].x) + '</span><button class="btn sm" data-do="thq" data-x="' + E(F.Q[k].x) + '">수업에 쓰기</button><button class="btn sm' + (on ? ' done' : ' go') + '" data-do="threc" data-id="' + E(k) + '" aria-pressed="' + on + '">' + (on ? '추천함' : '추천') + '</button></div>'; }).join('') : none('field_seed', '아직 심은 질문이 없어요', '학생이 세계 숲의 질문 숲에서 심으면 여기에 모여요.')) + '</div>';
}
/* 한 수업의 글 전체. 받아 둔 것이 없으면 불러와요 */
function view(id) {
  if (!FV[id]) { FV[id] = { wait: 1 }; x.call({ a: 'tpoll', lid: id }).then(function (r) { FV[id] = r.ok ? r : { bad: r.error }; if (x.view() === 'hub') draw(); }); } return FV[id];
}
/* 반 숲: 끝난 수업의 숲. 나무를 누르면 그 학생의 자란 기록으로 가요 */
function wood() {
  var P = F.lessons.filter(function (l) { return l.i > 4; }).sort(function (a, b) { return b.date - a.date; }); if (!P.length) return set(bar('반 숲') + none('field_seed', '첫 수업이 끝나면 숲이 열려요', '수업마다 우리 반 숲이 하나씩 남아요.'), 'tw0');
  if (!P.some(function (l) { return l.lid === wl; })) wl = P[0].lid; var L = P.filter(function (l) { return l.lid === wl; })[0], V = view(wl), h;
  if (V.bad) h = none('mascot', '숲을 열지 못했어요', E(V.bad)); else if (V.wait) h = '<div class="grow mid">' + im('mascot', 'tree') + '<b>숲을 여는 중이에요…</b></div>'; else {
    var an = {}, S = V.stu.filter(function (s) { return (V.P[s.sid] || {}).x; }).sort(function (a, b) { return a.no - b.no; }), n = S.length, g = n <= 6 ? 3 : n <= 12 ? 4 : n <= 24 ? 6 : 7; V.A.forEach(function (a) { an[a.from] = 1; });
    h = '<div class="wood grow hbf" data-keep="m" style="--n:' + g + ';--n5:' + Math.min(5, g) + ';--r:' + Math.max(3, Math.ceil(n / g)) + ';background-image:url(img/bg_myforest.webp)">' + HB.big(F.goal) + S.map(function (s) { var p = V.P[s.sid]; return '<button class="tr' + (p.sun ? ' lit' : '') + '" data-do="thone" data-l="' + wl + '" data-s="' + s.sid + '">' + im(p.hide ? 'cloud_cover' : x.tree(p, an[s.sid])) + (p.sun ? '<i>' + im('acc_sun2') + '</i>' : '') + '<b>' + E(x.nm(s)) + '</b></button>'; }).join('') + '</div>'; }
  set(bar('반 숲') + '<div class="hbd0">' + (all ? P : P.slice(0, 6)).map(function (l) { return '<button class="' + (l.lid === wl ? 'on' : '') + '" data-do="thday" data-l="' + l.lid + '">' + sd(l.date) + '</button>'; }).join('') + (P.length > 6 ? '<button data-do="thmore">' + (all ? '접기' : '더 보기') + '</button>' : '') + '</div><div class="q"><small>' + dt(L.date) + '의 질문</small>' + E(L.q) + '</div>' + h + '<p class="hbtip"><b>나무를 누르면 그 학생의 기록이 열려요</b></p>', 'tw' + wl);
}
/* 학생 기록: 한 학기 동안 쌓인 기록(누가기록) */
var pts = function (l, s) { var R = m.rub(), g = ((F.G || {})[l.lid] || {})[s] || [], on = 0, n = R.reduce(function (a, r, k) { if (g[k] >= 0 && g[k] !== null && r.P[g[k]] !== undefined) { on = 1; return a + r.P[g[k]]; } return a; }, 0); return on ? n : null; };
var terms = function () { var T = m.terms(); return { T: T, K: Object.keys(T).sort().reverse() }; };
var tname = function (k) { var a = k.split('-'); return a[0] + '년 ' + a[1] + '학기'; };
function stus() { return F.stu.slice().sort(function (a, b) { return a.no - b.no; }); }
function pick(T) { if (T.K.indexOf(term) < 0) term = T.K[0]; return (T.T[term] || []).slice().sort(function (a, b) { return b.date - a.date; }); }
function sel(T) { return T.K.length ? '<select class="in tmt" aria-label="학기">' + T.K.map(function (k) { return '<option value="' + k + '"' + (k === term ? ' selected' : '') + '>' + tname(k) + '</option>'; }).join('') + '</select>' : ''; }
var xing = '', XB = function () { return '<button class="btn sm go" data-do="thx"' + (xing ? ' disabled' : '') + '>' + (xing || '엑셀로 받기') + '</button>'; };
var tr = function (d) { return im(d ? x.tree({ x: 1, l: d[4], l1: d[5], f: d[6] }, d[8]) : 't1'); };
/* 학생 기록: 첫 화면을 따로 두지 않고 학생 화면을 바로 열어요. 고른 학생이 없으면 맨 앞 번호부터 */
function stu() {
  var T = terms(), L = pick(T), S = stus(); if (!S.length) return set(bar('학생 기록') + none('mascot', '아직 들어온 학생이 없어요', '학생이 반 코드로 들어오면 여기에 모여요.'), 'ts0');
  var s = S.filter(function (y) { return y.sid === sid; })[0] || S[0]; sid = s.sid; card(s, S, T, L);
}
/* 한 학생: 반 숲에서 눌러도 학생 기록에서 눌러도 같은 화면. 날짜를 고르면 그날 글, '한 학기'를 고르면 모은 기록 */
function card(s, S, T, L) {
  var A = L.filter(function (l) { return l.s[s.sid]; }), D = day && L.filter(function (l) { return l.lid === day; })[0], me = (F.M || {})[s.sid] || '', n = function (i) { return A.filter(function (l) { return l.s[s.sid][i]; }).length; }, G = A.slice(0, 10).reverse().map(function (l) { return { d: l.date, a: l.s[s.sid][0], b: l.s[s.sid][1] }; }), old = x.pg.querySelector('#thm'), keep = old && old.dataset.s === s.sid && old.value !== old.defaultValue ? old.value : null, h, V;
  if (!D) day = null; if (D) { V = view(day); h = '<div class="scroll list grow" data-keep="d"><div class="q">' + E(D.q) + '</div>' + (V.wait ? '<p class="card">글을 여는 중이에요…</p>' : V.bad ? '<p class="card">' + E(V.bad) + '</p>' : (V.P[s.sid] || {}).x ? x.body(V, s.sid) : '<p class="card">이 수업에는 글이 없어요.</p>') + '</div>'; }
  else h = '<div class="tmc2 grow"><div class="tmcl" data-keep="a"><div class="nums tmk"><div><b>' + A.length + '</b>쓴 글</div><div><b>' + n(6) + '</b>고쳐 쓴 글</div><div><b>' + n(9) + '</b>반대 입장에 답</div><div><b>' + A.filter(function (l) { var d = l.s[s.sid]; return d[4] >= 0 && d[4] !== d[5]; }).length + '</b>잎을 바꿈</div></div>' + (!G.length ? '' : ph() && !OP.gr ? '<button class="fdh card" data-do="thop" data-k="gr"><b>글이 자란 정도</b><small>최근 ' + G[G.length - 1].a + '자 → ' + G[G.length - 1].b + '자</small></button>' : '<div class="card tmgr">' + (ph() ? '<button class="fdh op" data-do="thop" data-k="gr"><b>글이 자란 정도</b></button>' : '<h3>글이 자란 정도</h3>') + '' + m.graph(G, (function (w) { return w > 760 ? Math.max(260, Math.min(760, w * .4 - 30)) : Math.max(260, w - 70); })(x.pg.clientWidth), x.pg.clientWidth > 760 && x.pg.clientHeight < 800 ? 160 : 230) + '</div>') +
    '<div class="card tmme"><div class="wh"><h3>세특 메모</h3><small class="thms" role="status"></small><button class="btn sm go" data-do="thsv">저장</button></div><textarea class="ta" id="thm" data-s="' + s.sid + '" maxlength="500" placeholder="학기 동안 본 모습을 적어 두세요.">' + E(me) + '</textarea></div></div><div class="tmcr"><h3>수업마다</h3><div class="tmul" data-keep="b">' + (A.length ? A.map(function (l) { var d = l.s[s.sid], p = pts(l, s.sid); var o1 = ph(), on = OP[l.lid], hd = o1 ? '<button class="fdh' + (on ? ' op' : ' card') + '" data-do="thop" data-k="' + l.lid + '"><b>' + dt(l.date) + '</b><small>' + (p === null ? '채점 전' : p + '점') + '</small></button>' : '<small>' + dt(l.date) + '</small>'; if (o1 && !on) return hd; return '<div class="card tmu">' + hd + '<b>' + E(l.q) + '</b><span class="tmv">' + d[0] + '자 → ' + d[1] + '자' + (d[4] >= 0 ? ' · ' + LN[d[4]] + (d[5] !== d[4] ? ' → ' + LN[d[5]] : '') : '') + (d[8] ? ' · 답 ' + d[8] : '') + '</span><div><button class="btn sm" data-do="thone" data-l="' + l.lid + '" data-s="' + s.sid + '">글 보기</button><button class="btn sm go" data-do="threr" data-k="grd" data-l="' + l.lid + '" data-s="' + s.sid + '">' + (p === null ? '채점하기' : '채점 ' + p + '점') + '</button></div></div>'; }).join('') : '<p class="card">이 학기에 쓴 글이 없어요.</p>') + '</div></div></div>';
  set(bar('학생 기록', sel(T) + XB()) + '<div class="rec grow tmst"><div class="rl scroll" data-keep="list">' + S.map(function (y) { var d = D ? D.s[y.sid] : (L.filter(function (l) { return l.s[y.sid]; })[0] || { s: {} }).s[y.sid]; return '<button class="' + (y.sid === s.sid ? 'on' : '') + '" data-do="thst" data-s="' + y.sid + '">' + tr(d) + '<span>' + E(x.full(y)) + '</span></button>'; }).join('') + '</div><div class="tmsr"><div class="wh"><h2>' + E(x.full(s)) + (x.nm(s) === s.nick ? '' : ' <small>' + E(s.nick) + '</small>') + '</h2>' + (D && D.s[s.sid] ? '<button class="btn sm go" data-do="threr" data-k="grd" data-l="' + day + '" data-s="' + s.sid + '">채점·세특 메모</button>' : '') + '</div>' + (L.length ? '<div class="hbd0" data-keep="c"><button class="' + (D ? '' : 'on') + '" data-do="thone" data-l="" data-s="' + s.sid + '">한 학기</button>' + L.map(function (l) { return '<button class="' + (l === D ? 'on' : '') + '" data-do="thone" data-l="' + l.lid + '" data-s="' + s.sid + '">' + sd(l.date) + '</button>'; }).join('') + '</div>' : '') + h + '</div></div>', 'tc' + s.sid + term + (day || ''));
  if (keep !== null) { var e = x.pg.querySelector('#thm'); if (e) e.value = keep; }
}
x.root.addEventListener('change', function (e) { if (x.view() !== 'hub') return; var v = e.target.value; if (e.target.matches('.tmcs')) { memo(); sid = null; day = null; wl = null; term = ''; if (from === 'rec') from = ''; HB.feed(null); FV = {}; err = ''; x.setC(v); } else if (e.target.matches('.tmt')) { memo(); term = v; draw(); } });
function memo(say) {                                      // 고친 메모는 다른 곳으로 갈 때도 저장해요
  var e = x.pg.querySelector('#thm'); if (!e || !F) return; var s = e.dataset.s, t = e.value.trim(), old = (F.M || {})[s] || ''; if (t === old) { if (say) say('저장했어요'); return; }
  F.M = F.M || {}; F.M[s] = t; e.defaultValue = t; m.put('memo', { x: t }, s).then(function (r) { if (!r.ok) { F.M[s] = old; x.toast('메모를 저장하지 못했어요. ' + r.error); } else if (say) say('저장했어요'); });
}
function go(s, d) { if (tab === 'stu' && s === sid && (d === undefined || d === day) && x.pg.querySelector('.tmst')) return; memo(); sid = s; if (d !== undefined) day = d; x.mark(); draw(); }
/* 한 학기 엑셀: 학생이 쓴 글까지 한 파일에. 수업마다 글을 불러온 뒤에 만들어요. 하나라도 못 받으면 빠진 파일을 주지 않아요 */
function texts(done) {
  var c = x.cid(), Q = pick(terms()).filter(function (l) { return F.stu.some(function (s) { return l.s[s.sid]; }); }), X = {}, n = 0, on = 0, bad = '', over = 0;
  var say = function (t) { xing = t; var e = x.pg.querySelector('[data-do=thx]'); if (e) { e.textContent = t || '엑셀로 받기'; e.disabled = !!t; } };
  var end = function (e) { if (over) return; over = 1; say(''); done(e, X, Q); }, tot = Q.length, W = Q.slice();
  var next = function () {
    if (over) return; if (c !== x.cid() || x.dead()) return end('off'); if (bad) return on ? 0 : end(bad); if (!W.length) return on ? 0 : end('');
    var l = W.shift(); on++; x.call({ a: 'tpoll', lid: l.lid }).then(function (r) { on--; if (r.ok) { X[l.lid] = r; say('받는 중 ' + (++n) + '/' + tot); } else bad = r.error || '글을 다 받지 못했어요. 다시 눌러 주세요.'; next(); });
  };
  say('받는 중 0/' + tot); for (var i = 0; i < 3; i++) next();
}
function csv(X, Q) {
  X = X || {}; var N = {}; F.stu.forEach(function (s) { N[s.sid] = x.nm(s); });
  var wr = function (l, s) { var V = X[l.lid] || {}, p = (V.P || {})[s] || {}; return [p.x || '', p.x1 && p.x1 !== p.x ? p.x1 : '', (V.A || []).filter(function (a) { return a.from === s; }).map(function (a) { return (a.g ? '찬성' : '반박') + ' → ' + (N[a.to] || '') + ': ' + a.x; }).join('\n'), p.seed || '']; };
  var L = (Q || pick(terms())).slice().reverse(), R = [['학번', '이름', '날짜', '질문', '처음 글', '고친 글', '보낸 답', '남긴 질문', '처음 글자 수', '고친 글자 수', '처음 입장', '고친 입장', '고쳐 씀', '친구에게 답', '반대 입장에 답', '점수', '세특 메모']]; stus().forEach(function (s) { L.forEach(function (l) { var d = l.s[s.sid]; if (!d) return; var p = pts(l, s.sid); R.push([s.no, x.nm(s), dt(l.date), l.q].concat(wr(l, s.sid), [d[0], d[1], d[4] >= 0 ? LN[d[4]] : '', d[5] >= 0 ? LN[d[5]] : '', d[6] ? 'O' : '', d[8], d[9], p === null ? '' : p, (F.M || {})[s.sid] || ''])); }); });
  return '\ufeff' + R.map(function (r) { return r.map(m.cell).join(','); }).join('\r\n');
}
function draw() {
  if (x.view() !== 'hub' || x.dead()) return; x.root.classList.toggle('s', tab !== 'stu'); x.root.classList.toggle('t', tab === 'stu'); HB.nav(true, x.bak());
  var N = m.cur(); if (N !== F || fc !== x.cid()) { F = N && N.trees ? N : null; fc = F ? x.cid() : ''; if (F) feed(); }   // 채점 화면과 같은 자료를 봐서 점수·메모가 늘 같아요
  if (!F) { if (!err) load(); return set(bar({ wood: '반 숲', world: '세계 숲', goal: '반 목표', stu: '학생 기록' }[tab]) + '<div class="grow mid">' + im('mascot', 'tree') + '<b>' + (err ? E(err) : '숲을 여는 중이에요…') + '</b>' + (err ? '<button class="btn" data-do="thre">다시 열기</button>' : '') + '</div>', 'to'); }
  if (tab === 'wood') wood(); else if (tab === 'stu') stu(); else HB[tab]();
}
var A = {
  htab: function (b) { var k = b.dataset.k; memo(); if (k === 'cls') return x.toCls(); if (x.view() === 'hub' && k === tab) sid = null; tab = k; sid = null; day = null; from = ''; x.open(); },
  thbk: function () { memo(); if (from === 'rec') { from = ''; return x.prev(); } tab = 'wood'; from = ''; day = null; x.mark(); draw(); },
  thre: function () { err = ''; draw(); }, thday: function (b) { wl = b.dataset.l; draw(); }, thmore: function () { all = !all; draw(); },
  thop: function (b) { OP[b.dataset.k] = !OP[b.dataset.k]; draw(); },
  thst: function (b) { go(b.dataset.s); }, 
  thone: function (b) { var l = b.dataset.l || null, T = m.terms(); if (l) Object.keys(T).forEach(function (k) { if (T[k].some(function (y) { return y.lid === l; })) term = k; }); if (tab === 'wood') from = 'wood'; tab = 'stu'; go(b.dataset.s, l); },
  thsem: function (b) { from = 'rec'; tab = 'stu'; sid = b.dataset.s; day = null; term = ''; x.open(); },
  thsv: function () { memo(function (t) { var e = x.pg.querySelector('.thms'); if (e) e.textContent = t; }); }, threr: function (b) { memo(); delete FV[b.dataset.l]; x.rec(b.dataset.l, b.dataset.k, b.dataset.s); },
  thq: function (b) { var q = b.dataset.x; m.pop('<h2>이 질문으로 수업할까요?</h2><div class="q">' + E(q) + '</div><p>‘오늘의 질문’ 칸에 넣어 드려요. 고쳐 쓸 수 있어요.</p><div class="two"><button class="btn big" data-x="shut">닫기</button><button class="btn go big" data-x="ok">오늘의 질문에 넣기</button></div>', function (k, y, v) { v.remove(); x.useQ(q); }, ''); },
  threc: function (b) { var id = b.dataset.id, i = F.rec.indexOf(id), on = i >= 0, q = F.Q[id].x, name = x.cls().name; if (on) { F.rec.splice(i, 1); F.sc = (F.sc || []).filter(function (z) { return z.id !== id; }); } else { F.rec.push(id); F.sc = (F.sc || []).concat([{ id: id, x: q, w: 0, cl: name }]); } feed(); draw(); m.put('rec', { id: id, x: q, off: on ? 1 : 0 }).then(function (r) { if (!r.ok) x.toast(r.error); load(); }); },
  thx: function () { if (xing) return; memo(); texts(function (e, X, Q) { if (e === 'off') return; if (e) return x.toast(e); m.save('생각이숲숲_누가기록.csv', csv(X, Q), 'text/csv;charset=utf-8'); }); }
};
['hseg', 'hqt', 'hpath', 'hft', 'hfull', 'horig'].forEach(function (k) { A[k] = HB.A[k]; });
return { A: A, tabs: HB.tabs, draw: function () { if (F && Date.now() - at > 5000) load(); draw(); }, state: function (v) { if (v) { var a = v.split('|'); tab = a[0]; sid = a[1] || null; day = a[2] || null; from = a[3] || ''; } return tab + '|' + (sid || '') + '|' + (day || '') + '|' + from; }, csv: csv, leave: memo,
  nav: function (on, bak) { if (!on || x.view() !== 'hub') { x.root.classList.remove('s'); x.root.classList.add('t'); } HB.nav(on, bak); }, fresh: function () { FV = {}; at = 0; F = null; err = ''; } };
};
