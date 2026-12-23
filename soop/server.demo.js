/* 시험판 전용: server/Code.gs 를 그대로 감싼 것 */
window.SOOP_SERVER=function(G){var SpreadsheetApp=G.SpreadsheetApp,CacheService=G.CacheService,PropertiesService=G.PropertiesService,LockService=G.LockService,Utilities=G.Utilities,ContentService=G.ContentService;
/** @OnlyCurrentDoc */
/* 생각이 숲숲 – 서버 (구글 Apps Script + 구글 시트)
   ─ 비밀번호가 없습니다. 선생님 브라우저마다 만들어 둔 긴 열쇠가 있고, 그 열쇠로 만든 반만 그 브라우저에서 보여요.
     시트에는 열쇠가 아니라 열쇠로 셈한 표시('주인')만 남습니다.
   ─ 처음 한 번 setup 함수를 실행해 주세요.
   ─ 저장 방식: 글을 고쳐 쓰지 않고 한 줄씩 덧붙입니다. 한꺼번에 낸 글은 모아서 한 번에 적어요(add_).
     시트의 appendRow 는 여럿이 동시에 쓰면 줄을 잃을 수 있어서, 시트에 적는 일은 모두 add_ 나 잠금 안에서만 합니다. */

var T_CLASS = '반', T_LESSON = '수업', T_STU = '학생';
var DURS = [240, 120, 300, 180, 60];              // 뿌리 내리기, 숲 둘러보기, 꽃 피우기, 열매 맺기, 씨앗 받기
var FRESH = 2500;                                 // 이 시간(밀리초) 안에는 시트를 다시 읽지 않아요
var LIM = { text: 300, ans: 200, seed: 60, q: 80, nick: 6 };
var CAP = { cls: 30, day: 20, clsAll: 150, dayAll: 300 };   // 한 선생님 반 수, 한 반 하루 수업 수, 앱 전체 하루 새 반·새 수업 수

function setup() {
  tab_(T_CLASS, ['반번호', '코드', '과목', '반 이름', '만든 때', '지금 수업', '주인']);
  sheet_(T_CLASS).getRange(1, 7).setValue('주인');
  tab_(T_LESSON, ['수업번호', '반번호', '날짜', '질문', '종류', '시간(초)']);
  tab_(T_STU, ['반번호', '학생키', '학번', '별명', '처음 들어온 때']);
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
}

function doGet() { return out_({ ok: true, app: 'soop', now: Date.now() }); }

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: '요청을 읽지 못했어요.' }); }
  try {
    var f = API[b && b.a];
    if (!f || !Object.prototype.hasOwnProperty.call(API, b.a)) return out_({ ok: false, error: '알 수 없는 요청이에요.' });
    if (b.a.charAt(0) === 't') {
      if (!keyOk_(b.tk)) return out_({ ok: false, code: 'KEY', error: '처음 화면에서 다시 들어와 주세요.' });
      b.own = own_(b.tk);                       // 주인은 언제나 열쇠로 다시 셈해요 (보낸 값은 믿지 않음)
    }
    var r = f(b); r.now = Date.now(); if (r.ok === undefined) r.ok = true;
    return out_(r);
  } catch (err) {
    if (err && err.say) return out_({ ok: false, code: err.code || '', error: err.say, now: Date.now() });
    console.error(err && err.stack || err);
    return out_({ ok: false, code: 'BUSY', error: '잠시 뒤 다시 해 주세요.' });
  }
}

/* ───────── 학생 ───────── */
var API = {
  peek: function (b) { var c = classByCode_(b.code); return { cls: c.name, subj: c.subj }; },

  join: function (b) {
    var c = classByCode_(b.code), no = String(b.no || '').replace(/\D/g, '').slice(0, 8), nick = clean_(b.nick, LIM.nick);
    if (!no) say_('학번을 써 주세요.');
    if (nick.length < 2) say_('별명을 2자 이상 써 주세요.');
    var sid = 's' + hash_('s|' + c.cid + '|' + no, 12), old = roster_(c.cid)[sid];
    if (!old) old = roster_(c.cid, true)[sid];
    if (old && old.nick !== nick) say_('이미 들어온 학번이에요. 학번과 별명을 다시 확인해 주세요.', 'TAKEN');
    if (!old) add_(T_STU, [c.cid, sid, safe_(no), safe_(nick), new Date()]);
    return { sid: sid, key: hash_('k|' + sid, 24), cls: c.name, subj: c.subj, code: c.code, nick: nick };
  },

  poll: function (b) {
    auth_(b); var c = classByCode_(b.code), lid = c.lid;
    if (!lid) return { wait: 1 };
    var m = meta_(lid);
    if (b.lid === lid || !b.lid) beat_(lid, b);
    var s = cur_(m.st, m.durs, Date.now()), k = lid + '.' + m.v + '.' + s.i;
    if (b.k === k) return { same: 1, st: m.st, durs: m.durs, lid: lid };
    var R = raw_(lid, m);
    return { k: k, lid: lid, q: R.q, kind: R.kind, durs: m.durs, st: m.st, view: studentView_(R, c, b.sid, s.i) };
  },

  put: function (b) {
    auth_(b); var c = classByCode_(b.code);
    if (!c.lid || c.lid !== b.lid) say_('수업이 바뀌었어요. 새 수업으로 들어갈게요.', 'MOVED');
    var m = meta_(c.lid), i = cur_(m.st, m.durs, Date.now()).i, d = b.d || {}, o = {}, t = String(b.t || '');
    if (i < 0) say_('아직 수업이 시작되지 않았어요.');
    if (t === 'root' || t === 'fruit' || t === 'fix') {
      o.x = clean_(d.x, LIM.text); if (o.x.length < 2) say_('글을 조금 더 써 주세요.');
      o.l = (d.l >= 0 && d.l <= 4) ? d.l | 0 : -1;
      if (t === 'fruit' && i < 3) say_('아직 열매 맺기 시간이 아니에요.');
    } else if (t === 'ans') {
      if (i < 2) say_('아직 답하기 시간이 아니에요.');
      o.x = clean_(d.x, LIM.ans); if (o.x.length < 2) say_('답을 조금 더 써 주세요.');
      o.to = String(d.to || '').slice(0, 20); o.g = d.g ? 1 : 0; if (o.to === b.sid) say_('내 글에는 답할 수 없어요.');
    } else if (t === 'seed') {
      if (i < 4) say_('아직 씨앗 받기 시간이 아니에요.');
      o.x = clean_(d.x, LIM.seed); if (o.x.length < 2) say_('질문을 조금 더 써 주세요.');
    } else if (t === 'drop' || t === 'sdrop') {
      if (i < (t === 'drop' ? 1 : 4)) say_('아직 물을 줄 수 없어요.');
      o.to = String(d.to || '').slice(0, 20); if (o.to === b.sid) say_('내 나무에는 물을 줄 수 없어요.');
    } else say_('알 수 없는 요청이에요.');
    o.r = String(b.rid || '').slice(0, 24);
    add_(c.lid, [new Date(), b.sid, t, JSON.stringify(o)]);
    return {};
  },

/* ───────── 교사 ───────── */
  /* 다른 컴퓨터로 옮기기: 10분 동안 쓰는 짧은 코드 */
  tmove: function (b) { var k = code_(8, {}); cache_().put('v:' + k, b.tk, 600); return { code: k }; },

  /* 옮기기 코드(8자)나 보관 코드(24자)로 내 반 불러오기. 이 컴퓨터에서 만든 반도 함께 합쳐요 */
  tuse: function (b) {
    var k = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), tk = k.length === 8 ? cache_().get('v:' + k) : keyOk_(k) ? k : null;
    if (!tk) say_(k.length === 8 ? '맞지 않거나 10분이 지난 코드예요.' : '코드를 다시 확인해 주세요.');
    var own = own_(tk), all = classes_(true);
    if (k.length !== 8 && !all.some(function (c) { return c.own === own; })) say_('이 코드로 만든 반이 없어요.');
    if (own !== b.own && all.some(function (c) { return c.own === b.own; })) locked_(function () {
      var sh = sheet_(T_CLASS), rows = sh.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) if (rows[i][6] === b.own) sh.getRange(i + 1, 7).setValue(own);
      cache_().remove('cls2');
    });
    return { tk: tk };
  },

  thome: function (b) {
    var L = lessons_();
    return { classes: classes_(true).filter(function (c) { return c.own === b.own; }).map(function (c) {
      return { cid: c.cid, code: c.code, subj: c.subj, name: c.name, lid: c.lid, lessons: L.filter(function (x) { return x.cid === c.cid; }).map(function (x) { return { lid: x.lid, date: x.date, q: x.q, kind: x.kind }; }).reverse() };
    }).reverse() };
  },

  tclass: function (b) {
    var name = clean_(b.name, 12), subj = clean_(b.subj, 10); if (!name) say_('반 이름을 써 주세요.');
    return locked_(function () {
      var used = {}, all = classes_(true), day = Date.now() - 864e5; all.forEach(function (c) { used[c.code] = 1; });
      if (all.filter(function (c) { return c.own === b.own; }).length >= CAP.cls) say_('반은 ' + CAP.cls + '개까지 만들 수 있어요.');
      if (all.filter(function (c) { return c.at > day; }).length >= CAP.clsAll) say_('오늘은 새 반을 더 만들 수 없어요. 내일 다시 해 주세요.');
      var code = code_(5, used);
      var cid = 'C' + Date.now().toString(36);
      write_(T_CLASS, [[cid, safe_(code), safe_(subj), safe_(name), new Date(), '', b.own]]); cache_().remove('cls2');
      return { cid: cid, code: code };
    });
  },

  tlesson: function (b) {
    var q = clean_(b.q, LIM.q), kind = b.kind === 'open' ? 'open' : 'pick'; if (q.length < 4) say_('질문을 써 주세요.');
    var durs = DURS.map(function (d, i) { var v = Math.round(+((b.durs || [])[i])); return v >= 30 && v <= 3600 ? v : d; });
    return locked_(function () {
      var sh = sheet_(T_CLASS), rows = sh.getDataRange().getValues(), r = -1;
      for (var i = 1; i < rows.length; i++) if (rows[i][0] === b.cid && rows[i][6] === b.own) r = i;
      if (r < 0) say_('내 반에서 찾지 못했어요.', 'MINE');
      var day = Date.now() - 864e5, L = lessons_().filter(function (x) { return x.date > day; });
      if (L.length >= CAP.dayAll || L.filter(function (x) { return x.cid === b.cid; }).length >= CAP.day) say_('오늘은 수업을 더 만들 수 없어요. 내일 다시 해 주세요.');
      var lid = 'L' + Date.now().toString(36), prop = [];
      if (rows[r][5]) try { prop = Object.keys(fold_(sheet_(rows[r][5]).getDataRange().getValues().slice(1)).S); } catch (e) { prop = []; }   // 지지대는 다음 수업에도 이어져요
      tab_(lid, ['때', '학생키', '한 일', '내용']); write_(lid, [[new Date(), '', 'open', JSON.stringify({ q: q, kind: kind, durs: durs, cid: b.cid, prop: prop })]]);
      write_(T_LESSON, [[lid, b.cid, new Date(), safe_(q), kind, durs.join(',')]]);
      sh.getRange(r + 1, 6).setValue(lid); cache_().remove('cls2');
      return { lid: lid };
    });
  },

  tctl: function (b) {
    mine_(b);
    return locked_(function () {
      var m = build_(b.lid), now = Date.now(), c = cur_(m.st, m.durs, now), d = m.durs, st;
      var run = function (i) { return i > 4 ? { i: 5 } : { i: i, end: now + d[i] * 1000 }; };
      if (b.op === 'start') { if (c.i >= 0) return { st: m.st }; st = run(0); }
      else if (c.i < 0) say_('먼저 수업을 시작해 주세요.');
      else if (b.op === 'end') st = { i: 5 };
      else if (b.op === 'back') { if (c.i < 1 || (b.i !== undefined && b.i !== c.i)) return { st: m.st }; st = { i: c.i - 1, end: now + 60000 }; }   // 잘못 넘겼을 때: 앞 단계를 1분 더
      else if (c.i > 4) return { st: m.st };
      else if (b.op === 'next') { if (b.i !== undefined && b.i !== c.i) return { st: m.st }; st = run(c.i + 1); }
      else if (b.op === 'pause') st = c.paused ? m.st : { i: c.i, left: c.left, paused: 1 };
      else if (b.op === 'resume') st = c.paused ? { i: c.i, end: now + c.left } : m.st;
      else if (b.op === 'plus') st = c.paused ? { i: c.i, left: c.left + 60000, paused: 1 } : { i: c.i, end: now + c.left + 60000 };
      else say_('알 수 없는 요청이에요.');
      write_(b.lid, [[new Date(), '', 'ctl', JSON.stringify(st)]]);
      build_(b.lid); return { st: st };
    });
  },

  tact: function (b) {
    mine_(b);
    if (['sun', 'hide', 'show', 'prop', 'unprop'].indexOf(b.op) < 0) say_('알 수 없는 요청이에요.');
    add_(b.lid, [new Date(), String(b.sid || '').slice(0, 20), b.op, JSON.stringify({ r: String(b.rid || '').slice(0, 24) })]); return {};
  },

  tpoll: function (b) {
    var m = mine_(b), R = raw_(b.lid, m), ros = roster_(R.cid); if (Object.keys(R.P).some(function (s) { return !ros[s]; })) ros = roster_(R.cid, true);
    var ids = Object.keys(ros), live = {};
    var got = ids.length ? cache_().getAll(ids.map(function (s) { return 'h:' + b.lid + ':' + s; })) : {};
    Object.keys(got).forEach(function (k) { live[k.split(':')[2]] = JSON.parse(got[k]); });
    return { q: R.q, kind: R.kind, durs: m.durs, st: m.st, P: R.P, A: R.A, W: R.W, SW: R.SW, S: R.S || {}, live: live,
      stu: ids.map(function (s) { return { sid: s, no: ros[s].no, nick: ros[s].nick }; }) };
  }
};

/* ───────── 화면에 줄 내용 ───────── */
function studentView_(R, c, me, i) {
  var ros = roster_(c.cid), mine = R.P[me] || null, v = { n: Object.keys(R.P).length, total: Object.keys(ros).length, me: mine };
  if (mine && !ros[me]) ros = roster_(c.cid, true);
  if ((R.S || {})[me]) v.sup = 1;                        // 지지대: 본인 기기에만 알려요 (시간이 끝나도 계속 쓰기)
  if (i >= 1) {
    var cnt = {}; R.A.forEach(function (a) { cnt[a.to] = cnt[a.to] || [0, 0]; cnt[a.to][a.g]++; });
    v.posts = Object.keys(R.P).filter(function (s) { return s !== me && !R.P[s].hide; }).map(function (s) {
      var p = R.P[s]; return { s: s, n: ros[s] ? ros[s].nick : '친구', l: p.l1 === undefined ? p.l : p.l1, x: p.x1 || p.x, a: cnt[s] || [0, 0], w: (R.W[s] || []).length, sun: p.sun ? 1 : 0, f: p.x1 && p.x1 !== p.x ? 1 : 0, b: R.A.some(function (a) { return a.from === s; }) ? 1 : 0 };
    }).sort(function (x, y) { return (y.a[0] + y.a[1] + y.sun) - (x.a[0] + x.a[1] + x.sun); });
    v.got = R.A.filter(function (a) { return a.to === me && !(R.P[a.from] || {}).hide; }).map(function (a) { return { n: ros[a.from] ? ros[a.from].nick : '친구', g: a.g, x: a.x }; });
    v.sent = R.A.filter(function (a) { return a.from === me; }).map(function (a) { return { to: a.to, g: a.g, x: a.x }; });
    v.wet = Object.keys(R.W).filter(function (s) { return R.W[s].indexOf(me) >= 0; });
    v.mw = (R.W[me] || []).length;
  }
  // 씨앗 바구니는 내 씨앗을 낸 뒤에 열려요
  if (i >= 4 && ((mine && mine.seed) || i > 4)) v.seeds = Object.keys(R.P).filter(function (s) { return R.P[s].seed && !R.P[s].hide && s !== me; }).map(function (s) { return { s: s, x: R.P[s].seed, w: (R.SW[s] || []).length, on: (R.SW[s] || []).indexOf(me) >= 0 ? 1 : 0 }; });
  return v;
}

/* 한 줄씩 쌓인 기록을 차례로 읽어 지금 모습을 만듭니다 */
function fold_(rows) {
  var R = { P: {}, A: [], W: {}, SW: {}, S: {}, st: null, durs: DURS, q: '', kind: 'pick', cid: '' }, seen = {};
  rows.forEach(function (r) {
    var t = r[2], s = r[1], d; try { d = JSON.parse(r[3]); } catch (e) { return; }
    if (d.r) { if (seen[s + d.r]) return; seen[s + d.r] = 1; }
    var p = R.P[s];
    if (t === 'open') { R.q = d.q; R.kind = d.kind; R.durs = d.durs; R.cid = d.cid; (d.prop || []).forEach(function (x) { R.S[x] = 1; }); }
    else if (t === 'ctl') R.st = d;
    else if (t === 'root') { if (!p) p = R.P[s] = {}; if (p.x1) return; p.x = d.x; p.l = d.l; }
    else if (t === 'fruit') { if (!p) p = R.P[s] = { x: d.x, l: d.l }; p.x1 = d.x; p.l1 = d.l; }
    else if (t === 'fix') { if (!p) return; if (p.x1) { p.x1 = d.x; p.l1 = d.l; } else { p.x = d.x; p.l = d.l; } if (p.hide) p.redo = 1; }
    else if (t === 'seed') { if (!p) p = R.P[s] = { x: '', l: -1 }; p.seed = d.x; }
    else if (t === 'ans') { if (R.P[d.to] && R.A.filter(function (a) { return a.from === s; }).length < 5) R.A.push({ from: s, to: d.to, g: d.g, x: d.x }); }
    else if (t === 'drop') { var w = R.W[d.to] = R.W[d.to] || [], n = 0; for (var k in R.W) if (R.W[k].indexOf(s) >= 0) n++; if (w.indexOf(s) < 0 && n < 3) w.push(s); }
    else if (t === 'sdrop') { var z = R.SW[d.to] = R.SW[d.to] || []; if (z.indexOf(s) < 0) z.push(s); }
    else if (t === 'sun') { if (p) p.sun = p.sun ? 0 : 1; }
    else if (t === 'prop') R.S[s] = 1;
    else if (t === 'unprop') delete R.S[s];
    else if (t === 'hide') { if (p) { p.hide = 1; p.redo = 0; } }
    else if (t === 'show') { if (p) { p.hide = 0; p.redo = 0; } }
  });
  return R;
}

/* 지금 단계: 선생님이 따로 넘기지 않아도 시간이 되면 다음 단계로 셈해요 */
function cur_(st, durs, now) {
  if (!st) return { i: -1, left: 0 };
  if (st.i > 4) return { i: 5, left: 0 };
  if (st.paused) return { i: st.i, left: st.left, paused: 1 };
  var i = st.i, end = st.end; while (now >= end && i < 5) { i++; if (i < 5) end += durs[i] * 1000; }
  return i > 4 ? { i: 5, left: 0 } : { i: i, left: end - now };
}

/* ───────── 잠깐 기억해 두기 (시트를 덜 읽으려고) ───────── */
function meta_(lid) {
  if (!/^L[a-z0-9]+$/.test(String(lid))) say_('수업을 찾지 못했어요.');
  var c = cache_(), m = JSON.parse(c.get('m2:' + lid) || 'null');
  if (m && Date.now() - m.at < FRESH) return m;
  var lock = LockService.getScriptLock();
  if (m) {                                    // 한 명만 새로 읽고, 나머지는 방금 것을 그대로 봐요
    if (!lock.tryLock(10)) return m;
    try {
      if (sheet_(lid).getLastRow() === m.v) { m.at = Date.now(); c.put('m2:' + lid, JSON.stringify(m), 21600); return m; }
      return build_(lid);
    } finally { lock.releaseLock(); }
  }
  if (!lock.tryLock(8000)) say_('잠시 뒤 다시 해 주세요.', 'BUSY');
  try { m = JSON.parse(c.get('m2:' + lid) || 'null'); return m || build_(lid); } finally { lock.releaseLock(); }
}
function build_(lid) {
  var rows = sheet_(lid).getDataRange().getValues(), R = fold_(rows.slice(1));
  var m = { v: rows.length, at: Date.now(), st: R.st, durs: R.durs, cid: R.cid };
  var z = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(R), 'text/plain', 'r')).getBytes()), o = {}, n = 0;
  for (var i = 0; i < z.length; i += 90000) o['w:' + lid + ':' + m.v + ':' + n++] = z.substr(i, 90000);
  m.n = n; var c = cache_(); c.putAll(o, 600); c.put('m2:' + lid, JSON.stringify(m), 21600);
  return m;
}
function raw_(lid, m) {
  var keys = [], s = '', i; for (i = 0; i < m.n; i++) keys.push('w:' + lid + ':' + m.v + ':' + i);
  var g = cache_().getAll(keys);
  for (i = 0; i < keys.length; i++) { if (!g[keys[i]]) return fold_(sheet_(lid).getDataRange().getValues().slice(1)); s += g[keys[i]]; }
  return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(s), 'application/x-gzip', 'r.gz')).getDataAsString('UTF-8'));
}
function beat_(lid, b) { cache_().put('h:' + lid + ':' + b.sid, JSON.stringify({ n: Math.min(999, b.n | 0), out: b.out ? 1 : 0, os: Math.min(9999, b.os | 0), t: Date.now() }), 900); }

function classes_(fresh) {
  var c = cache_(), v = !fresh && c.get('cls2'); if (v) return JSON.parse(v);
  var L = sheet_(T_CLASS).getDataRange().getValues().slice(1).map(function (r) { return { cid: r[0], code: unsafe_(r[1]), subj: unsafe_(r[2]), name: unsafe_(r[3]), at: +new Date(r[4]), lid: r[5] || '', own: String(r[6] || '') }; });
  c.put('cls2', JSON.stringify(L), 300); return L;
}
function classByCode_(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  var hit = function (L) { return L.filter(function (c) { return c.code === code; })[0]; }, c = hit(classes_());
  if (!c) say_('반 코드가 맞지 않아요. 선생님 화면을 다시 봐 주세요.', 'CODE');
  return c;
}
function lessons_() {
  return sheet_(T_LESSON).getDataRange().getValues().slice(1).map(function (r) { return { lid: r[0], cid: r[1], date: +new Date(r[2]), q: unsafe_(r[3]), kind: r[4] }; });
}
function roster_(cid, fresh) {
  var c = cache_(), k = 'r:' + cid, v = !fresh && c.get(k); if (v) return JSON.parse(v);
  var o = {}; sheet_(T_STU).getDataRange().getValues().slice(1).forEach(function (r) { if (r[0] === cid && !o[r[1]]) o[r[1]] = { no: unsafe_(r[2]), nick: unsafe_(r[3]) }; });
  c.put(k, JSON.stringify(o), 15); return o;
}

/* ───────── 잃어버리지 않게 적기 ─────────
   낸 글을 잠깐 칸(q:)에 올려 두고 잠금을 기다려요. 잠금을 얻은 한 명이 올라온 글을 모두 모아 한 번에 적고,
   나머지는 '적었음' 표시(d:)를 보고 바로 돌아가요. 칸이 겹치거나 사라져도 자기 글은 자기가 적으니 잃지 않아요. */
var SLOT = 48;
/* 잠금을 가진 동안에만 부르기. 한 번 실행하는 동안 시트는 마지막 줄을 기억해 두어서, 그 사이 남이 적은 줄을 모를 수 있어요.
   그래서 마지막 줄 번호를 따로 적어 두고 큰 쪽을 믿습니다. */
function write_(tab, rows) {
  var c = cache_(), sh = sheet_(tab), last = Math.max(sh.getLastRow(), +c.get('n:' + tab) || 0), need = last + rows.length - sh.getMaxRows(); if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need + 200);
  sh.getRange(last + 1, 1, rows.length, rows[0].length).setValues(rows); SpreadsheetApp.flush();
  c.put('n:' + tab, String(last + rows.length), 21600);
}
function add_(tab, row) {
  var c = cache_(), id = Utilities.getUuid().slice(0, 13), q = 'q:' + tab + ':', slot = q + (parseInt(id.slice(0, 7), 16) % SLOT), lock = LockService.getScriptLock(), t0 = Date.now();
  c.put(slot, JSON.stringify({ id: id, row: row.map(function (x) { return x instanceof Date ? { t: +x } : x; }) }), 60);
  while (Date.now() - t0 < 12000) {
    if (c.get('d:' + id)) return;
    if (!lock.tryLock(300)) continue;
    try {
      if (c.get('d:' + id)) return;
      var keys = [], i; for (i = 0; i < SLOT; i++) keys.push(q + i);
      var got = c.getAll(keys), rows = [row], done = {}, used = [slot]; done['d:' + id] = '1';
      for (var k in got) { var o = JSON.parse(got[k]); if (o.id === id) continue; rows.push(o.row.map(function (x) { return x && x.t ? new Date(x.t) : x; })); done['d:' + o.id] = '1'; used.push(k); }
      if (tab !== T_STU) rows.sort(function (a, b) { return a[0] - b[0]; });
      write_(tab, rows);
      c.putAll(done, 120); c.removeAll(used);
      if (tab === T_STU) c.removeAll(rows.map(function (x) { return 'r:' + x[0]; }));
      return;
    } finally { lock.releaseLock(); }
  }
  say_('잠시 뒤 다시 해 주세요.', 'BUSY');
}

/* ───────── 작은 도구 ───────── */
function code_(n, used) { var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', c; do { c = ''; while (c.length < n) c += A.charAt(parseInt(Utilities.getUuid().slice(0, 7), 16) % A.length); } while (used[c]); return c; }
function cache_() { return CacheService.getScriptCache(); }
function sheet_(n) { var s = SpreadsheetApp.getActive().getSheetByName(n); if (!s) say_('기록을 찾지 못했어요. setup 을 실행했는지 봐 주세요.'); return s; }
function tab_(n, head) { var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(n) || ss.insertSheet(n); if (s.getLastRow() === 0) { s.appendRow(head); s.setFrozenRows(1); if (s.getMaxColumns() > 7) s.deleteColumns(8, s.getMaxColumns() - 7); } return s; }
function locked_(f) { var l = LockService.getScriptLock(); if (!l.tryLock(10000)) say_('잠시 뒤 다시 해 주세요.', 'BUSY'); try { var r = f(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); } }
function auth_(b) { if (!b.sid || b.key !== hash_('k|' + b.sid, 24)) say_('다시 들어와 주세요.', 'AUTH'); }
/* 선생님 열쇠: 브라우저가 만든 24자(약 118비트). 주인 표시는 거꾸로 풀 수 없는 셈이에요 */
function keyOk_(t) { return /^[A-HJ-NP-Z2-9]{24}$/.test(String(t || '')); }
function own_(tk) { return 'o' + hash_('o|' + tk, 24); }
/* 이 수업이 내 반의 수업인지. 모든 수업 요청은 여기를 지나요 */
function mine_(b) {
  var m = meta_(b.lid), has = function (L) { return L.some(function (c) { return c.cid === m.cid && c.own === b.own; }); };
  if (!m.cid || !(has(classes_()) || has(classes_(true)))) say_('내 반의 수업이 아니에요.', 'MINE');
  return m;
}
function hash_(s, n) {
  var k = PropertiesService.getScriptProperties().getProperty('SECRET'); if (!k) say_('setup 함수를 먼저 실행해 주세요.');
  return Utilities.computeHmacSha256Signature(s, k).map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('').slice(0, n);
}
function clean_(s, n) { return String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').trim().slice(0, n); }
function safe_(s) { return "'" + s; }     // 시트가 글을 계산식·날짜('3-1')·숫자로 바꾸지 않게
function unsafe_(s) { return String(s).replace(/^'/, ''); }
function say_(m, code) { throw { say: m, code: code }; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

return{setup:setup,post:function(o){return JSON.parse(doPost({postData:{contents:JSON.stringify(o)}}).t)}}};