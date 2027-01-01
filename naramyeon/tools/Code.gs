/* 나라면 무엇을 샀을까? : 또래 순위와 모의 투자
 * 처음 한 번 setup 을 실행하면 기록 시트와 시간 알림이 만들어집니다.
 * 이름, 연락처, 성별, 용돈 액수는 받지 않습니다. 별명은 스스로 지은 것을 받되 욕설은 받지 않습니다. */
var PX_URL = 'https://d4349709-cpu.github.io/satto-lab/asset/assets/prices.js'; // 국내 종가(공공데이터포털 금융위원회). 읽기만 함
var CODES = ['069500','360750','133690','241180','411060','148070','261240','261220','329200','005930','000660','005380','035420','035720','352820','259960','271560','003230'];
var WA = ['느긋한','용감한','꼼꼼한','졸린','씩씩한','엉뚱한','조용한','배고픈','반짝이는','재빠른','수줍은','든든한','궁금한','차분한','통통한','날쌘','다정한','신중한','명랑한','덜렁대는'];
var WB = ['수달','다람쥐','고슴도치','부엉이','펭귄','너구리','돌고래','고양이','거북이','토끼','여우','참새','햄스터','두더지','사슴','오리','코알라','판다','물개','강아지'];
var LEGS = /^(1a|1b|2a|2b|3a|3b|4a|4b|5a|5b|6a|6b|7a|7b|8a|8b|8c|c[1-8]|w20\d\d-\d{1,2})$/;
var MIX = /^[a-z]{2,8}:\d{1,3}(,[a-z]{2,8}:\d{1,3}){0,9}$/; // 무엇에 얼마씩 나눠 담았나(%)
var MAXR = 1000000, FEE = 0.01, KEEP = 60, FEW = 5;
var PROP = PropertiesService.getScriptProperties();

function setup() {
  if (!PROP.getProperty('SHEET')) {
    var ss = SpreadsheetApp.create('나라면무엇을샀을까_기록(자동)');
    ss.getSheets()[0].setName('score').appendRow(['참여번호', '장', '별명1', '별명2', '나이', '수익률', '날짜']);
    ss.insertSheet('mock').appendRow(['참여번호', '별명1', '별명2', '나이', '시작한 날', '자료']);
    ss.insertSheet('price').appendRow(['날짜', '종가']);
    PROP.setProperty('SHEET', ss.getId());
  }
  if (!ScriptApp.getProjectTriggers().length) ScriptApp.newTrigger('hourly').timeBased().everyHours(1).create();
  hourly();
  Logger.log('준비 끝');
}

function tab(n) { return SpreadsheetApp.openById(PROP.getProperty('SHEET')).getSheetByName(n); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function no(why) { return { ok: false, why: why }; }
function now() { return new Date(); }
function kst() { return new Date(now().getTime() + 9 * 36e5); }              // getUTC* 로 읽으면 한국 시각
function num(d) { return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
function toDate(n) { return new Date(Date.UTC(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100)); }
function week(n) { var d = toDate(n); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return num(d); }  // 그 주 월요일
/* 주문이 사지는 날. 장이 끝나기 전(3시 20분)에 넣으면 그날, 아니면 다음 평일. 이미 나온 값으로는 살 수 없다 */
function fillDay() {
  var d = kst(), late = d.getUTCHours() * 60 + d.getUTCMinutes() >= 920;
  if (late) d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() % 6 === 0) d.setUTCDate(d.getUTCDate() + 1);
  return num(d);
}

function doGet() { return out({ ok: true }); }
function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out(no('글')); }
  try { return out(handle(b)); } catch (x) { console.error(x); return out(no('서버')); }
}
function handle(b) {
  if (!b || !/^[0-9a-f]{24}$/.test(String(b.id))) return no('번호');
  if (b.a === 'leave') return leave(b.id);
  if (b.a === 'stat') return stat(b);
  if (!whole(b.g, 1, 4)) return no('나이');
  if (b.a === 'board') return LEGS.test(b.k) ? { ok: true, b: board(b.k, b.id, b.g, null) } : no('장');
  if (b.n != null) { if (typeof b.n !== 'string' || nickWhy(b.n)) return no('별명'); b.n0 = 'n' + b.n.replace(/\s+/g, ' ').trim(); b.n1 = ''; } // 시트가 숫자나 수식으로 바꾸지 않게 앞에 n을 붙인다
  else if (!whole(b.n0, 0, WA.length - 1) || !whole(b.n1, 0, WB.length - 1)) return no('별명');
  if (b.a === 'join' || b.a === 'nick') {
    var c = claim(b.id, nameOf(b.n0, b.n1));
    return c === 1 ? b.a === 'nick' ? rename(b) : { ok: true } : no(c ? '붐빔' : '겹침');
  }
  if (b.a === 'score' || b.a === 'mock' || b.a === 'order') {
    var dup = mineName(b) === 0; if (dup) { b.n0 = 'n'; b.n1 = ''; } // 먼저 쓰는 사람이 있으면 기록은 남기고 별명만 비운다
    var o = b.a === 'score' ? score(b) : b.a === 'mock' ? mock(b) : order(b);
    if (dup) o.dup = 1; return o;
  }
  if (b.a === 'mrank') return { ok: true, w: mrank('w', b.id, b.g), t: mrank('t', b.id, b.g) };
  return no('모름');
}
function whole(v, a, z) { return typeof v === 'number' && v % 1 === 0 && v >= a && v <= z; }

/* ---- 장마다의 순위 ---- */
function score(b) {
  if (!LEGS.test(b.k) || typeof b.r !== 'number' || !(b.r >= -100 && b.r <= MAXR)) return no('점수');
  var r = Math.round(b.r * 10) / 10;
  var x = MIX.test(b.x) ? 'm' + b.x : '';
  if (!seat('score', tab('score'), ['u' + b.id, 'k' + b.k, b.n0, b.n1, b.g, r, num(kst()), x])) return no('붐빔');
  return { ok: true, b: board(b.k, b.id, b.g, [r, b.n0, b.n1, b.g, b.id.slice(0, 8)]) };
}
/* 한 사람에 한 줄, 가장 좋은 기록만. [수익률, 별명1, 별명2, 나이, 번호 앞부분, 등수 자리, 담은 비율] */
function list(k) {
  var c = getBig('s' + k); if (c) return c;
  var m = {}, v = tab('score').getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (v[i][1] !== 'k' + k) continue;
    var q = String(v[i][0]).slice(1, 9);
    var o = m[q]; if (o && !(v[i][5] > o[0])) { o[1] = v[i][2]; o[2] = v[i][3]; o[3] = v[i][4]; } // 별명은 가장 나중 것
    else m[q] = [Number(v[i][5]), v[i][2], v[i][3], v[i][4], q, 0, String(v[i][7] || '').slice(1)];
  }
  var a = Object.keys(m).map(function (q) { return m[q]; }).sort(function (x, y) { return y[0] - x[0]; });
  putBig('s' + k, a, 20); return a;
}
function board(k, id, g, mine) {
  var a = list(k), q = id.slice(0, 8);
  if (mine) { var old = a.filter(function (x) { return x[4] === q; })[0]; if (old && old[0] > mine[0]) mine = [old[0]].concat(mine.slice(1)); a = a.filter(function (x) { return x[4] !== q; }); a.push(mine); a.sort(function (x, y) { return y[0] - x[0]; }); }
  return both(a, q, g);
}
function nameOf(a, b) { if (typeof a !== 'string') return WA[a] + ' ' + WB[b]; var s = a.slice(1); return nickWhy(s) ? '이름 없는 친구' : s; }
/* 별명은 한 사람만 쓴다. nick 시트에 [참여번호, 별명]을 적어 두고, 띄어쓰기와 대소문자만 다른 것은 같은 별명으로 본다.
 * 거의 동시에 같은 별명을 고르면 캐시에 먼저 적은 사람이 갖는다. 돌려주는 값: 1 내 것, 0 남의 것, -1 붐빔 */
function keyOf(s) { return String(s).toLowerCase().replace(/ /g, ''); }
function mineName(b) {
  var k = keyOf(nameOf(b.n0, b.n1));
  return CacheService.getScriptCache().get('ni' + b.id) === k ? 1 : claim(b.id, k);
}
function claim(id, name) {
  var k = keyOf(name), ca = CacheService.getScriptCache(), l = LockService.getScriptLock(), s = nickTab(); if (!s) return -1;
  if (!l.tryLock(25000)) return -1;
  try { var h = ca.get('nk' + k); if (h && h !== id) return 0; ca.put('nk' + k, id, 21600); } finally { l.releaseLock(); }
  var c = s.getRange('B:B').createTextFinder('k' + k).matchEntireCell(true).findNext();
  if (c) {
    var w = String(s.getRange(c.getRow(), 1).getValue()).slice(1);
    if (w !== id) { ca.put('nk' + k, w, 21600); return 0; }
  } else {
    var n = row(s, id);
    if (n) { ca.remove('nk' + String(s.getRange(n, 2).getValue()).slice(1)); s.getRange(n, 1, 1, 2).setValues([['u' + id, 'k' + k]]); }
    else if (!seat('nick', s, ['u' + id, 'k' + k])) { ca.remove('nk' + k); return -1; }
    SpreadsheetApp.flush();
  }
  ca.put('ni' + id, k, 21600); return 1;
}
function nickTab() {
  var s = tab('nick'); if (s) return s;
  var l = LockService.getScriptLock(); if (!l.tryLock(25000)) return null;
  try {
    var f = SpreadsheetApp.openById(PROP.getProperty('SHEET')); s = f.getSheetByName('nick'); if (s) return s;
    var m = {}, used = {}, a = [['참여번호', '별명']]; // 처음 한 번, 이미 있는 기록의 별명을 먼저 온 차례로 옮긴다
    [['score', 2], ['mock', 1]].forEach(function (n) { tab(n[0]).getDataRange().getValues().slice(1).forEach(function (x) { if (x[0]) m[x[0]] = keyOf(nameOf(x[n[1]], x[n[1] + 1])); }); });
    Object.keys(m).forEach(function (u) { if (m[u] !== '이름없는친구' && !used['k' + m[u]]) { used['k' + m[u]] = 1; a.push([u, 'k' + m[u]]); } });
    s = f.insertSheet('nick'); s.getRange(1, 1, a.length, 2).setValues(a); SpreadsheetApp.flush(); return s;
  } finally { l.releaseLock(); }
}
/* 별명 바꾸기: 내가 남긴 기록의 별명을 모두 새것으로 */
function rename(b) {
  if (CacheService.getScriptCache().get('busy')) return no('붐빔');
  [['score', 3], ['mock', 2]].forEach(function (n) {
    var s = tab(n[0]); s.getRange('A:A').createTextFinder('u' + b.id).matchEntireCell(true).findAll().forEach(function (c) { s.getRange(c.getRow(), n[1], 1, 3).setValues([[b.n0, b.n1, b.g]]); });
  });
  SpreadsheetApp.flush();
  CacheService.getScriptCache().removeAll(['mw', 'mt'].concat(LEGKEYS()));
  return { ok: true };
}
/* 모두와 또래, 두 벌. 번호는 내보내지 않는다 */
function both(a, q, g) { return { all: cut(a, q), age: cut(a.filter(function (x) { return x[3] === g; }), q) }; }
function cut(a, q) {
  var me = -1, rk = 0, o = [];
  for (var i = 0; i < a.length; i++) {
    if (!i || a[i][0] < a[i - 1][0]) rk = i + 1;
    if (a[i][4] === q) me = i;
    a[i][5] = rk;
  }
  a.forEach(function (x, i) { if (i < 3 || Math.abs(i - me) <= 1 && me >= 0 || me < 0 && i < 5) o.push([x[5], nameOf(x[1], x[2]), x[0], i === me ? 1 : 0]); });
  return { n: a.length, me: me < 0 ? 0 : a[me][5], rows: o };
}

/* ---- 모의 투자 ---- */
function closes() { // [[날짜, {종목: 종가}] ...] 오래된 것부터
  var c = getBig('px'); if (c) return c;
  var s = tab('price'), n = s.getLastRow(), a = [];
  if (n > 1) { var f = Math.max(2, n - KEEP + 1); a = s.getRange(f, 1, n - f + 1, 2).getValues().map(function (x) { return [Number(x[0]), JSON.parse(x[1])]; }); }
  putBig('px', a, 600); return a;
}
function hourly() {
  var t = UrlFetchApp.fetch(PX_URL + '?h=' + Math.floor(now().getTime() / 36e5), { muteHttpExceptions: true });
  if (t.getResponseCode() !== 200) return;
  var m = /window\.PX=(\{.*\});/.exec(t.getContentText()); if (!m) return;
  var j = JSON.parse(m[1]), d = Number(j.d.replace(/-/g, '')), q = {}, all = {};
  j.p.split(',').forEach(function (x) { var y = x.split(':'); all[y[0]] = Number(y[1]); });
  var lock = LockService.getScriptLock(); if (!lock.tryLock(60000)) return;
  try {
    CacheService.getScriptCache().remove('px');
    var a = closes(), last = a[a.length - 1];
    if (!last || d > last[0]) {
      CODES.forEach(function (c) { var v = all[c] > 0 ? all[c] : last && last[1][c]; if (v) q[c] = v; }); // 거래가 멈춘 날은 앞 값
      if (Object.keys(q).length < CODES.length * 0.7) return;
      tab('price').appendRow([d, JSON.stringify(q)]); SpreadsheetApp.flush();
      CacheService.getScriptCache().remove('px');
    }
    settleAll(closes());
  } finally { lock.releaseLock(); }
}
function settleAll(C) {
  var s = tab('mock'), n = s.getLastRow(), ca = CacheService.getScriptCache(); if (n < 2 || !C.length) return;
  var old = s.getRange(2, 6, n - 1, 1).getValues().some(function (x) { return x[0] && JSON.parse(x[0]).l < C[C.length - 1][0]; });
  if (!old) return;
  ca.put('busy', '1', 300); Utilities.sleep(10000); // 이미 들어온 주문이 다 적힐 때까지 기다린다
  try {
    n = s.getLastRow();
    var R = s.getRange(2, 6, n - 1, 1), v = R.getValues();
    v.forEach(function (x) { if (!x[0]) return; var p = JSON.parse(x[0]); if (settle(p, C)) x[0] = JSON.stringify(p); });
    R.setValues(v); SpreadsheetApp.flush(); ca.removeAll(['mw', 'mt']);
  } finally { ca.remove('busy'); }
}
/* p: m0 시작 돈, c 현금, h 보유 수량, o 주문 [금액, 비율, 날], l 마지막 반영한 날, v 그날 가진 돈, w 이번 주 월요일, b 지난주 끝 돈, s 그래프, t 사고판 횟수 */
function settle(p, C) {
  var ch = false;
  for (var i = 0; i < C.length; i++) {
    var d = C[i][0], q = C[i][1]; if (d <= p.l) continue;
    var q0 = null; for (var j = i - 1; j >= 0; j--) if (C[j][0] <= p.l) { q0 = C[j][1]; break; }
    for (var k in p.h) if (q0 && q0[k] && q[k]) { var z = q[k] / q0[k]; if (z > 1.5 || z < 0.6) p.h[k] *= 1 / z; } // 하루 30%를 넘게 바뀌면 주식을 쪼개거나 합친 것
    var w = week(d); if (w !== p.w) { p.w = w; p.b = p.v; }
    var ks = Object.keys(p.o).filter(function (k) { return p.o[k][2] <= d && q[k]; });
    ks.forEach(function (k) { var o = p.o[k]; if (o[1] > 0) { var u = (p.h[k] || 0) * o[1]; p.c += u * q[k] * (1 - FEE); p.h[k] -= u; if (o[1] > 0.999) delete p.h[k]; p.t++; delete p.o[k]; } });
    ks.forEach(function (k) { var o = p.o[k]; if (o) { var x = Math.min(o[0], p.c); if (x >= 1) { p.c -= x; p.h[k] = (p.h[k] || 0) + x * (1 - FEE) / q[k]; p.t++; } delete p.o[k]; } });
    p.v = worth(p, q); p.l = d; p.s.push([d, Math.round(p.v)]); if (p.s.length > KEEP) p.s.shift(); ch = true;
  }
  return ch;
}
function worth(p, q) { var v = p.c; for (var k in p.h) v += p.h[k] * (q[k] || 0); return v; }
/* 새 줄. appendRow는 여럿이 한꺼번에 부르면 같은 줄에 겹쳐 쓰므로, 줄 번호만 차례로 나눠 받고 쓰기는 저마다 한다 */
function seat(name, s, v) {
  var l = LockService.getScriptLock(), n; if (!l.tryLock(25000)) return false;
  try {
    n = (Number(PROP.getProperty('N' + name)) || s.getLastRow()) + 1; PROP.setProperty('N' + name, String(n));
    if (n % 200 === 0 && s.getMaxRows() < n + 600) { s.insertRowsAfter(s.getMaxRows(), 1000); SpreadsheetApp.flush(); }
  } finally { l.releaseLock(); }
  s.getRange(n, 1, 1, v.length).setValues([v]); return true;
}
function row(s, id) { var c = s.getRange('A:A').createTextFinder('u' + id).matchEntireCell(true).findNext(); return c ? c.getRow() : 0; }

function withMe(b, fn) {
  /* 줄은 지워도 당겨지지 않고 저마다 제 줄에만 쓰므로 서로 기다리지 않는다. 하루 값을 한꺼번에 반영하는 동안만 쓰기를 미룬다 */
    var C = closes(); if (!C.length) return no('시세');
    var s = tab('mock'), r = row(s, b.id), p, neu = !r;
    if (CacheService.getScriptCache().get('busy') && (neu || fn)) return no('붐빔');
    if (r) p = JSON.parse(s.getRange(r, 6).getValue());
    else {
      if (!whole(b.m, 50000, 1e9)) return no('돈');
      var d = C[C.length - 1][0];
      p = { m0: b.m, c: b.m, h: {}, o: {}, l: d, v: b.m, w: week(d), b: b.m, s: [[d, b.m]], t: 0 };
    }
    settle(p, C);
    var e = fn ? fn(p, C[C.length - 1][1]) : 0;
    if (typeof e === 'string') return no(e);
    if (neu) { if (!seat('mock', s, ['u' + b.id, b.n0, b.n1, b.g, num(kst()), JSON.stringify(p)])) return no('붐빔'); }
    else if (e) s.getRange(r, 2, 1, 5).setValues([[b.n0, b.n1, b.g, s.getRange(r, 5).getValue(), JSON.stringify(p)]]);
    if (neu || e) SpreadsheetApp.flush();
    return view(p, C);
}
function view(p, C) {
  var L = C[C.length - 1], tr = {};
  CODES.forEach(function (k) { tr[k] = C.slice(-30).map(function (x) { return x[1][k] || null; }); });
  return { ok: true, d: L[0], q: tr, me: { m0: p.m0, c: Math.round(p.c), h: hold(p, L[1]), o: p.o, v: Math.round(p.v), b: p.b, s: p.s, t: p.t } };
}
function hold(p, q) { var o = {}; for (var k in p.h) o[k] = Math.round(p.h[k] * q[k]); return o; }
function mock(b) { return withMe(b, null); }
/* won: 더 넣을 돈(0보다 크면 사기), part: 팔 비율(0~1), 둘 다 0이면 주문 거두기 */
function order(b) {
  if (CODES.indexOf(b.c) < 0) return no('종목');
  var won = Number(b.won) || 0, part = Number(b.part) || 0;
  if (!(won >= 0 && part >= 0 && part <= 1)) return no('주문');
  return withMe(b, function (p, q) {
    if (!q[b.c]) return '시세';
    delete p.o[b.c];
    if (part > 0) { if (!(p.h[b.c] > 0)) return '없음'; p.o[b.c] = [0, part, fillDay()]; }
    else if (won > 0) {
      var used = 0; for (var k in p.o) used += p.o[k][0];
      won = Math.floor(Math.min(won, p.c - used)); if (won < 1000) return '현금';
      p.o[b.c] = [won, 0, fillDay()];
    }
    return 1;
  });
}
function mrank(kind, id, g) { return both(mlist(kind), id.slice(0, 8), g); }
function mlist(kind) {
  var a = getBig('m' + kind);
  if (!a) {
    var seen = {}, C = closes(), q = C.length ? C[C.length - 1][1] : {};
    a = tab('mock').getDataRange().getValues().slice(1).filter(function (x) { if (!x[5] || seen[x[0]]) return false; return seen[x[0]] = true; }).map(function (x) {
      var p = JSON.parse(x[5]); return p.t ? [Math.round((p.v / (kind === 'w' ? p.b : p.m0) - 1) * 1000) / 10, x[1], x[2], x[3], String(x[0]).slice(1, 9), 0, kind === 't' ? held(p, q) : ''] : null;
    }).filter(Boolean).sort(function (x, y) { return y[0] - x[0]; });
    putBig('m' + kind, a, 300);
  }
  return a;
}
function held(p, q) { var o = ['cash:' + Math.round(p.c / p.v * 100)]; for (var k in p.h) o.push(k + ':' + Math.round(p.h[k] * (q[k] || 0) / p.v * 100)); return o.join(','); }

/* ---- 모두의 선택: 수익률이 어떻게 퍼져 있고 무엇을 샀는지. 사람을 가리키는 것은 내보내지 않는다 ---- */
function stat(b) {
  if (b.k !== 'mock' && !LEGS.test(b.k)) return no('장');
  var a = b.k === 'mock' ? mlist('t') : list(b.k), q = b.id.slice(0, 8);
  return { ok: true, g: [0, 1, 2, 3, 4].map(function (g) { return spread(g ? a.filter(function (x) { return x[3] === g; }) : a, q); }) };
}
function spread(a, q) { // a는 높은 순
  var n = a.length; if (n < FEW) return { n: n };
  var s = a.map(function (x) { return Math.abs(x[0]); }).sort(function (x, y) { return x - y; })[Math.floor(n * 0.8)] / 3;
  var st = [0.5, 1, 2, 5, 10, 20, 30, 50, 100, 200, 500, 1000, 2000].filter(function (x) { return x >= s; })[0] || 2000, h = [0, 0, 0, 0, 0, 0, 0, 0], me = -1, up = 0;
  a.forEach(function (x) { var i = Math.max(0, Math.min(7, Math.floor(x[0] / st) + 4)); h[i]++; if (x[0] > 0) up++; if (x[4] === q) me = i; });
  var w = a.filter(function (x) { return x[6]; }), t = avg(w.slice(0, Math.ceil(w.length / 2))), o = avg(w);
  return { n: n, st: st, h: h, me: me, up: up, mx: w.length < FEW ? [] : Object.keys(o).map(function (k) { return [k, Math.round(o[k]), Math.round(t[k] || 0)]; }).filter(function (x) { return x[1] || x[2]; }).sort(function (x, y) { return y[1] - x[1]; }).slice(0, 5) };
}
function avg(w) { var o = {}; w.forEach(function (x) { x[6].split(',').forEach(function (y) { var z = y.split(':'); o[z[0]] = (o[z[0]] || 0) + Number(z[1]) / w.length; }); }); return o; }

/* 그만두기: 내 기록을 모두 지운다 */
function leave(id) {
  if (CacheService.getScriptCache().get('busy')) return no('붐빔');
  var ca = CacheService.getScriptCache(), ns = tab('nick'), nr = ns && row(ns, id);
  if (nr) ca.remove('nk' + String(ns.getRange(nr, 2).getValue()).slice(1)); // 별명도 놓아 준다
  ca.remove('ni' + id);
  [['score', 8], ['mock', 6]].concat(nr ? [['nick', 2]] : []).forEach(function (n) {
    var s = tab(n[0]); s.getRange('A:A').createTextFinder('u' + id).matchEntireCell(true).findAll().forEach(function (c) { s.getRange(c.getRow(), 1, 1, n[1]).clearContent(); }); // 줄은 남기고 내용만 비운다
  });
  SpreadsheetApp.flush();
  CacheService.getScriptCache().removeAll(['mw', 'mt'].concat(LEGKEYS()));
  return { ok: true };
}
function LEGKEYS() { return '1a 1b 2a 2b 3a 3b 4a 4b 5a 5b 6a 6b 7a 7b 8a 8b 8c c1 c2 c3 c4 c5 c6 c7 c8'.split(' ').map(function (k) { return 's' + k; }); }

/* 캐시 한 칸은 100KB까지라 나눠 담는다 */
function putBig(k, v, sec) {
  var s = JSON.stringify(v), n = Math.ceil(s.length / 30000), o = {};
  if (n > 30) return;
  for (var i = 0; i < n; i++) o[k + '#' + i] = s.substr(i * 30000, 30000);
  o[k] = String(n); CacheService.getScriptCache().putAll(o, sec);
}
function getBig(k) {
  var c = CacheService.getScriptCache(), n = Number(c.get(k)); if (!n) return null;
  var ks = []; for (var i = 0; i < n; i++) ks.push(k + '#' + i);
  var m = c.getAll(ks), s = ''; for (i = 0; i < n; i++) { if (m[ks[i]] == null) return null; s += m[ks[i]]; }
  try { return JSON.parse(s); } catch (x) { return null; } 
}

/* ---- 별명 검사: src/nick.js와 같은 글. build.py가 옮겨 적는다 ---- */
//NICK
/* 별명 검사. 앱과 순위 서버가 같은 것을 쓴다 (build.py가 Code.gs에 옮겨 적는다) */
var NKOK = /시발점|젖소|투자|부자|과자|감자|사자|모자|혼자|피자|여자|남자|타자|의자|바보|정보|울보|먹보|초보|여보|무지개|시바견|시바이누|다시|택시|역시|몇시|접시|미니미|어머니|할머니|언니|토토로|야스오|번개|조개|날개|안개|베개|대마왕|새우|마시|동시|도시|가시|표시|잠시|즉시|혹시|낚시|일시|무시|cocktail|peacock|dickens|sussex|essex|class|grass|glass|bass/g;
var NKNO = /[시씨쉬쒸싀씌씹쓰][이1!]*[발팔빨벌뻘펄밸]|[시씨]바(?!람|다)|^[시씨]8|씨8|18[년놈새]|십[팔8][년놈새]|씹|썅|쌍[년놈]|[병븅빙뷩][신싄딱]|등신|새[끼키]|쉐[끼리]|쌔끼|색[끼히]|개[새쉐색][^싹로벽]|^개[새쉐색]$|[미개이그저썩이]년[아이들]|[미친개걸]년$|미친|[개새저]놈|존[나내]|졸[라]게|[좆좇좃젖]|조까|좆|지랄|쥐랄|염병|옘병|[꺼]져라?|닥[쳐치]|뒤져|뒈[져지]|디져|죽[어여]|살인|자살|자해|엿먹|[느니]금마|느금|느개|니[애에]미|니[엄]마|니미|[에애]미[없뒤]|[엠엄앰]창|호로|후레|또라이|똘아이|돌아이|찐따|찐찌|찌질|멍청|장애[인새]?|저능|정신병|지체아|급식충|[남맘진한틀]충|틀딱|벌레|한남|김치녀|된장녀|[짱쨩][깨개]|쪽[바발]|깜둥|니거|흑형|똥남아|빨갱|홍어|일베|운지|노알라|히틀러|섹[스시]?|쎅|쉑스|[자쟈]지|[보뵤]지|꼬추|잠지|불알|부랄|자위|딸딸|딸치|성기|성관계|성폭|성추|강간|겁탈|변태|야동|야설|포르노|몰카|창녀|창놈|매춘|걸레|따먹|보빨|후장|가슴만|빨통|찌찌|유두|도박|카지노|토토|바카라|마약|필로폰|대마초|운영자|관리자|이름없는친구|f+u+c*k|fck|shit|b[i]?tch|sex|porn|penis|pussy|dick|cock|cunt|slut|whore|nigg|nazi|hitler|asshole|bastard|^ass$|tlqkf|qudtls|whssk|rotorl|wlfkf|alcls|sibal|ssibal|byungsin|byeongsin/;
function nickWhy(s) { // 쓸 수 있으면 빈 글, 아니면 까닭
  s = String(s).replace(/\s+/g, ' ').trim();
  if (!s) return '없음';
  if (/[ㄱ-ㅎㅏ-ㅣ]/.test(s)) return '낱자';
  if (!/^[가-힣A-Za-z0-9 ]+$/.test(s)) return '기호';
  if (s.length < 2) return '짧음';
  if (s.length > 8) return '김';
  if (/\d{5}/.test(s.replace(/ /g, '')) || /^[\d ]+$/.test(s)) return '숫자';
  var t = s.toLowerCase().replace(/ /g, ''), e = t.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's');
  return [t, e, t.replace(/[0-9]/g, ''), t.replace(/[^가-힣]/g, ''), t.replace(/(.)\1+/g, '$1')].some(function (x) { return NKNO.test(x.replace(NKOK, '_')); }) ? '욕' : '';
}
//NICKEND
