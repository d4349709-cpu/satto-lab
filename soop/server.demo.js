/* 체험·가상 수업 전용: server/Code.gs 를 그대로 감싼 것 (tools/make_demo_server.py 로 만듦) */
window.SOOP_SERVER=function(G){var SpreadsheetApp=G.SpreadsheetApp,CacheService=G.CacheService,PropertiesService=G.PropertiesService,LockService=G.LockService,Utilities=G.Utilities,ContentService=G.ContentService;
/** @OnlyCurrentDoc */
/* 생각이 숲숲 – 서버 (구글 Apps Script + 구글 시트)
   ─ 비밀번호가 없습니다. 선생님 브라우저마다 만들어 둔 긴 열쇠가 있고, 그 열쇠로 만든 반만 그 브라우저에서 보여요.
     시트에는 열쇠가 아니라 열쇠로 셈한 표시('주인')만 남습니다.
   ─ 처음 한 번 setup 함수를 실행해 주세요.
   ─ 저장 방식: 글을 고쳐 쓰지 않고 한 줄씩 덧붙입니다. 한꺼번에 낸 글은 모아서 한 번에 적어요(add_).
     시트의 appendRow 는 여럿이 동시에 쓰면 줄을 잃을 수 있어서, 시트에 적는 일은 모두 add_ 나 잠금 안에서만 합니다. */

var T_CLASS = '반', T_LESSON = '수업', T_STU = '학생', T_WOOD = '숲';
var DURS = [240, 120, 300, 180, 60];              // 뿌리 내리기, 숲 둘러보기, 꽃 피우기, 열매 맺기, 씨앗 받기
var FRESH = 2500;                                 // 이 시간(밀리초) 안에는 시트를 다시 읽지 않아요
var LIM = { text: 300, ans: 200, seed: 60, q: 80, nick: 6 };
var CAP = { cls: 30, day: 20, clsAll: 150, dayAll: 300 };   // 한 선생님 반 수, 한 반 하루 수업 수, 앱 전체 하루 새 반·새 수업 수

function setup() {
  tab_(T_CLASS, ['반번호', '코드', '과목', '반 이름', '만든 때', '지금 수업', '주인']);
  sheet_(T_CLASS).getRange(1, 7).setValue('주인');
  tab_(T_LESSON, ['수업번호', '반번호', '날짜', '질문', '종류', '시간(초)']);
  tab_(T_STU, ['반번호', '학생키', '학번', '별명', '처음 들어온 때']);
  tab_(T_WOOD, WOOD_HEAD);
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
}

var WOOD_HEAD = ['때', '반번호', '학생키', '한 일', '내용', '나라 숲에 열기(O)'];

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
    auth_(b); var c = classByCode_(b.code), lid = c.lid, vt = vote_(c, b.sid);
    if (!lid) return { wait: 1, vt: vt };
    var m = meta_(lid);
    if (b.lid === lid || !b.lid) beat_(lid, b);
    var s = cur_(m.st, m.durs, Date.now()), k = lid + '.' + m.v + '.' + s.i;
    if (vt && s.i >= 0 && s.i < 5) vt = null;                // 수업 중에는 투표를 보이지 않아요
    if (b.k === k) return { same: 1, st: m.st, durs: m.durs, lid: lid, vt: vt };
    var R = raw_(lid, m);
    return { k: k, lid: lid, q: R.q, kind: R.kind, durs: m.durs, st: m.st, vt: vt, view: studentView_(R, c, b.sid, s.i) };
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
    if (o.x && bad_(o.x)) { add_(c.lid, [new Date(), b.sid, 'bad', '{}']); say_(BADMSG, 'BAD'); }
    o.r = String(b.rid || '').slice(0, 24);
    add_(c.lid, [new Date(), b.sid, t, JSON.stringify(o)]);
    return {};
  },

  /* ─── 수업 밖의 숲: 내 숲, 반 숲, 반 목표, 숲 산책, 질문 숲 ─── */
  hub: function (b) {
    var c = stu_(b), me = b.sid, L = lessons_().filter(function (x) { return x.cid === c.cid; }), out = [];
    L.forEach(function (x) {
      var g = digest_(x.lid, x.lid === c.lid); if (g.i < 0) return;
      out.push({ lid: x.lid, date: x.date, q: x.q, kind: x.kind, on: g.i < 5 ? 1 : 0, n: g.n, me: g.s[me] || null });
    });
    var F = wood_(c.cid), dw = (F.E[me] || {})[sem_(Date.now())] || [], miss = 0, k;
    for (k = L.length - 1; k >= 0; k--) { var z = digest_(L[k].lid, L[k].lid === c.lid); if (z.i < 5) continue; if (z.s[me] || dw.indexOf(L[k].lid) >= 0) break; if (z.ab && z.ab.indexOf(me) >= 0) miss++; }   // 들어왔는데 한 글자도 안 쓴 수업만 세요. 결석은 세지 않아요
    var r = { cls: c.name, subj: c.subj, lessons: out.reverse(), miss: miss, dew: 2 - dw.length }; if (b.lite) return r;
    var M = month_(Date.now()), all = open_(c), ros = roster_(c.cid);
    r.goal = goal_(c, me); r.m = M;
    r.tree = (F.T[M] || {})[me] || null;
    r.trees = Object.keys(F.T[M] || {}).filter(function (s) { return s !== me && ros[s]; }).map(function (s) { var t = F.T[M][s]; return { s: s, n: ros[s].nick, x: t.x, l: t.l, w: (F.W[M + s] || []).length, on: (F.W[M + s] || []).indexOf(me) >= 0 ? 1 : 0 }; });
    r.wet = (F.D[me] || {})[day_(Date.now())] || 0; r.sent = F.X.filter(function (x) { return x.s === me; }); r.got = F.X.filter(function (x) { return x.to === me; });
    r.q = null; Object.keys(F.Q).forEach(function (k) { if (F.Q[k].s === me) r.q = { id: k, x: F.Q[k].x, m: F.Q[k].m, rec: all.R[k] ? 1 : 0, na: all.R[k] && all.R[k].na ? 1 : 0, w: all.R[k] ? all.R[k].w : 0 }; });
    r.sc = all.sc; r.na = all.na; r.my = {}; F.V.filter(function (v) { return v.s === me && v.m === M; }).forEach(function (v) { r.my[v.f] = v.to; });
    return r;
  },

  fview: function (b) {                                   // 지난 수업의 반 숲: 우리 반 것만, 끝난 수업만
    var c = stu_(b), x = past_(c, b.lid), R = raw_(b.lid, x);
    return { lid: b.lid, q: R.q, kind: R.kind, view: studentView_(R, c, b.sid, 5) };
  },

  fput: function (b) {
    var c = stu_(b), t = String(b.t || ''), d = b.d || {}, o = {}, M = month_(Date.now()), F = wood_(c.cid);
    if (t === 'pastdrop') {
      past_(c, d.lid); o.to = String(d.to || '').slice(0, 20); if (o.to === b.sid) say_('내 나무에는 물을 줄 수 없어요.'); o.r = String(b.rid || '').slice(0, 24);
      add_(d.lid, [new Date(), b.sid, 'drop', JSON.stringify(o)]); cache_().remove('dg2:' + d.lid); return {};
    }
    if (t === 'dia') {                                     // 숲 일기 한 줄: 끝난 수업을 돌아보며 스스로 남겨요
      past_(c, d.lid); o.x = clean_(d.x, 100); if (o.x.length < 5) say_('한 줄로 조금 더 써 주세요.'); if (bad_(o.x)) say_(BADMSG, 'BAD'); o.r = String(b.rid || '').slice(0, 24);
      add_(d.lid, [new Date(), b.sid, 'dia', JSON.stringify(o)]); return {};
    }
    if (t === 'tree') { o.x = clean_(d.x, LIM.text); o.l = d.l >= 0 && d.l <= 4 ? d.l | 0 : -1; o.m = M; if (o.x.length < 10) say_('이유까지 조금 더 써 주세요.'); }
    else if (t === 'q') { o.x = clean_(d.x, LIM.seed); o.m = M; o.id = 'q' + b.sid.slice(1) + M.replace('-', ''); if (o.x.length < 5) say_('질문을 조금 더 써 주세요.'); if (open_(c).R[o.id]) say_('이미 학교 숲에 심긴 질문이에요. 다음 달에 새로 심을 수 있어요.'); }
    else if (t === 'qd') { o.f = ['sc', 'na', 'wo'].indexOf(d.f) < 0 ? 'sc' : d.f; o.to = String(d.to || '').slice(0, 40); o.m = M; if (F.V.some(function (v) { return v.s === b.sid && v.m === M && v.f === o.f; })) say_('이번 달 물은 이미 줬어요.'); if (F.Q[o.to] && F.Q[o.to].s === b.sid) say_('내 질문에는 물을 줄 수 없어요.'); }
    else if (t === 'wd') { o.to = String(d.to || '').slice(0, 30); o.m = M; if (o.to === b.sid) say_('내 나무에는 물을 줄 수 없어요.'); }
    else if (t === 'wq') { o.to = String(d.to || '').slice(0, 30); o.x = clean_(d.x, LIM.seed); o.id = 'x' + String(b.rid || Date.now()).slice(0, 20); o.m = M; if (o.x.length < 5) say_('질문을 조금 더 써 주세요.'); if (o.to === b.sid) say_('나에게는 보낼 수 없어요.'); }
    else if (t === 'wa') { o.id = String(d.id || '').slice(0, 30); o.x = clean_(d.x, LIM.ans); if (o.x.length < 5) say_('답을 조금 더 써 주세요.'); if (!F.X.some(function (x) { return x.id === o.id && x.to === b.sid; })) say_('받은 씨앗을 찾지 못했어요.'); }
    else if (t === 'dew') { var P = lessons_().filter(function (x) { return x.cid === c.cid; }), S = sem_(Date.now()); if (((F.E[b.sid] || {})[S] || []).length >= 2) say_('이슬 방울을 다 썼어요. 다음 수업에서 글을 쓰면 깨어나요.'); o.m = S; o.lid = P.length ? P[P.length - 1].lid : ''; }
    else if (t === 'vq' || t === 'vv') {
      var v = F.vote, now = Date.now(); if (!v || v.id !== d.id) say_('투표가 끝났어요.', 'MOVED');
      if (t === 'vq') { if (now > v.ce + 4000) say_('질문 올리는 시간이 끝났어요.'); o.x = clean_(d.x, LIM.seed); if (o.x.length < 5) say_('질문을 조금 더 써 주세요.'); }
      else { if (now < v.ce || now > v.ve + 4000) say_('지금은 투표 시간이 아니에요.'); o.to = String(d.to || '').slice(0, 20); if (o.to === b.sid) say_('내 질문에는 물을 줄 수 없어요.'); }
      o.id = v.id;
    } else say_('알 수 없는 요청이에요.');
    if (o.x && bad_(o.x)) say_(BADMSG, 'BAD');
    o.r = String(b.rid || '').slice(0, 24); woodAdd_(c.cid, b.sid, t, o); return {};
  },

/* ───────── 교사 ───────── */
  /* 반의 숲 기록: 한 학기 자란 정도, 학생이 심은 질문, 투표, 채점 기준·점수, 세특 메모 */
  tforest: function (b) {
    var c = mineC_(b), F = wood_(c.cid), ros = roster_(c.cid, true), all = open_(c), L = lessons_(), used = {};
    L.forEach(function (x) { used[x.q] = (used[x.q] || 0) + 1; });
    var M = month_(Date.now()), T = F.T[M] || {};
    return { cid: c.cid, m: M, goal: goal_(c, ''), sc: all.sc, na: all.na, trees: Object.keys(T).filter(function (s) { return ros[s]; }).map(function (s) { return { s: s, x: T[s].x, l: T[s].l, w: (F.W[M + s] || []).length }; }),
      lessons: L.filter(function (x) { return x.cid === c.cid; }).map(function (x) { var g = digest_(x.lid, x.lid === c.lid); return { lid: x.lid, date: x.date, q: x.q, kind: x.kind, i: g.i, s: g.s }; }),
      stu: Object.keys(ros).map(function (s) { return { sid: s, no: ros[s].no, nick: ros[s].nick }; }),
      Q: F.Q, G: F.G, M: F.M, rub: F.rub, rec: Object.keys(all.R), pool: all.sc.concat(all.na.filter(function (q) { return !all.sc.some(function (z) { return z.id === q.id; }); })).map(function (q) { return { x: q.x, w: q.w, cl: q.cl || '', used: used[q.x] || 0 }; }), vote: tvote_(F, ros) };
  },

  tvote: function (b) { var c = mineC_(b), ros = roster_(c.cid); return { vote: tvote_(wood_(c.cid), ros), n: Object.keys(ros).length }; },

  tfput: function (b) {
    var c = mineC_(b), t = String(b.t || ''), d = b.d || {}, o = {}, now = Date.now(), s = String(b.sid || '').slice(0, 20), F;
    if (t === 'vote') { var q = Math.min(600, Math.max(30, d.q | 0)), v = Math.min(600, Math.max(30, d.v | 0)); o = { id: 'v' + now.toString(36), ce: now + q * 1000, ve: now + (q + v) * 1000 }; }
    else if (t === 'vctl') { F = wood_(c.cid); if (!F.vote) say_('투표를 찾지 못했어요.'); o = { id: F.vote.id, ce: F.vote.ce, ve: F.vote.ve }; if (d.op === 'next') { if (now < o.ce) { o.ve = now + (o.ve - o.ce); o.ce = now; } else o.ve = Math.min(o.ve, now); } else if (d.op === 'drop') o.off = 1; else if (now < o.ve) { if (now < o.ce) o.ce += 60000; o.ve += 60000; } }
    else if (t === 'rec') { o = { id: String(d.id || '').slice(0, 60), x: clean_(d.x, LIM.q), off: d.off ? 1 : 0 }; if (!o.id || (!o.off && o.x.length < 5)) say_('질문을 찾지 못했어요.'); if (bad_(o.x)) say_(BADMSG, 'BAD'); }
    else if (t === 'grade') o = { lid: String(d.lid || '').slice(0, 20), v: (d.v || []).slice(0, 6).map(function (x) { return x === null || x === undefined || x < 0 || x > 5 ? -1 : x | 0; }) };
    else if (t === 'memo') o = { x: clean_(d.x, 500) };
    else if (t === 'rub') o = { c: (d.c || []).slice(0, 6).map(function (r) { return { n: clean_(r.n, 20), L: (r.L || []).slice(0, 5).map(function (x) { return clean_(x, 80); }), P: (r.P || []).slice(0, 5).map(function (x) { return Math.min(100, Math.max(0, Math.round(+x) || 0)); }) }; }) };
    else say_('알 수 없는 요청이에요.');
    if ((t === 'grade' || t === 'memo') && !roster_(c.cid)[s] && !roster_(c.cid, true)[s]) say_('학생을 찾지 못했어요.');
    o.r = String(b.rid || '').slice(0, 24); woodAdd_(c.cid, t === 'grade' || t === 'memo' ? s : '', t, o);
    return { d: o };
  },

  /* 반 지우기: 그 반의 학생 글·기록을 모두 지워요. 되돌릴 수 없어서 반 이름을 똑같이 써야 지워져요 */
  tdel: function (b) {
    var c = mineC_(b); if (clean_(b.name, 12) !== c.name) say_('반 이름을 똑같이 써 주세요.');
    return locked_(function () {
      var ss = SpreadsheetApp.getActive(), L = lessons_().filter(function (x) { return x.cid === c.cid; }), k = cache_();
      cut_(T_CLASS, 0, c.cid); cut_(T_STU, 0, c.cid); if (ss.getSheetByName(T_WOOD)) cut_(T_WOOD, 1, c.cid); cut_(T_LESSON, 1, c.cid);
      L.forEach(function (x) { var s = /^L[a-z0-9]+$/.test(x.lid) && ss.getSheetByName(x.lid); if (s) ss.deleteSheet(s); k.removeAll(['m2:' + x.lid, 'dg2:' + x.lid, 'n:' + x.lid]); PropertiesService.getScriptProperties().deleteProperty('g:' + x.lid); });
      k.removeAll(['cls2', 'r:' + c.cid, 'f2:' + c.cid, 'fg2']); return { n: L.length };
    });
  },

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
    var L = lessons_(), now = Date.now(), end = function (c) { var x = L.filter(function (l) { return l.lid === c.lid; })[0]; if (!x || now - x.date > 14 * 864e5) return 1; try { var m = meta_(c.lid); return cur_(m.st, m.durs, now).i > 4 ? 1 : 0; } catch (e) { return 0; } };
    return { classes: classes_(true).filter(function (c) { return c.own === b.own; }).map(function (c) {
      return { cid: c.cid, code: c.code, subj: c.subj, name: c.name, lid: c.lid, end: end(c), lessons: L.filter(function (x) { return x.cid === c.cid; }).map(function (x) { return { lid: x.lid, date: x.date, q: x.q, kind: x.kind }; }).reverse() };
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
    var durs = DURS.map(function (d, i) { var v = Math.round(+((b.durs || [])[i])); return v >= 30 && v <= 3600 ? v : d; }), std = clean_(b.std, 200);
    return locked_(function () {
      var sh = sheet_(T_CLASS), rows = sh.getDataRange().getValues(), r = -1;
      for (var i = 1; i < rows.length; i++) if (rows[i][0] === b.cid && rows[i][6] === b.own) r = i;
      if (r < 0) say_('내 반에서 찾지 못했어요.', 'MINE');
      var day = Date.now() - 864e5, L = lessons_().filter(function (x) { return x.date > day; });
      if (L.length >= CAP.dayAll || L.filter(function (x) { return x.cid === b.cid; }).length >= CAP.day) say_('오늘은 수업을 더 만들 수 없어요. 내일 다시 해 주세요.');
      var lid = 'L' + Date.now().toString(36), prop = [];
      if (rows[r][5]) try { prop = Object.keys(fold_(sheet_(rows[r][5]).getDataRange().getValues().slice(1)).S); } catch (e) { prop = []; }   // 지지대는 다음 수업에도 이어져요
      tab_(lid, ['때', '학생키', '한 일', '내용']); write_(lid, [[new Date(), '', 'open', JSON.stringify({ q: q, kind: kind, durs: durs, cid: b.cid, prop: prop, std: std })]]);
      write_(T_LESSON, [[lid, b.cid, new Date(), safe_(q), kind, durs.join(',')]]);
      sh.getRange(r + 1, 6).setValue(lid); cache_().remove('cls2');
      return { lid: lid };
    });
  },

  tctl: function (b) {
    mine_(b);
    return locked_(function () {
      var m = build_(b.lid), T = Date.now(), now = Math.max(T - 20000, Math.min(T, +b.at || T)), c = cur_(m.st, m.durs, now), d = m.durs, st;   // at: 누른 때. 늦게 닿아도 시계가 되돌아가지 않아요
      var run = function (i) { return i > 4 ? { i: 5 } : { i: i, end: now + d[i] * 1000 }; };
      if (b.op === 'start') { if (c.i >= 0) return { st: m.st }; st = run(0); }
      else if (c.i < 0) say_('먼저 수업을 시작해 주세요.');
      else if (b.op === 'end') st = { i: 5 };
      else if (b.op === 'back') { if (c.i < 1 || (b.i !== undefined && b.i !== c.i)) return { st: m.st }; st = b.to === undefined ? { i: c.i - 1, end: now + 60000 } : run(Math.max(0, Math.min(c.i - 1, Math.floor(+b.to) || 0))); }   // 앞 단계로 돌아가기: 고른 단계를 처음 시간부터 다시
      else if (c.i > 4) return { st: m.st };
      else if (b.op === 'next') { if (b.i !== undefined && b.i !== c.i) return { st: m.st }; st = run(c.i + 1); }
      else if (b.op === 'pause') st = c.paused ? m.st : { i: c.i, left: c.left, paused: 1 };
      else if (b.op === 'resume') st = c.paused ? { i: c.i, end: now + c.left } : m.st;
      else if (b.op === 'plus') st = c.paused ? { i: c.i, left: c.left + 60000, paused: 1 } : { i: c.i, end: now + c.left + 60000 };
      else if (b.op === 'clk') st = c.paused ? { i: c.i, left: c.left, paused: 1 } : { i: c.i, end: now + c.left };   // 학생 화면 시계 켬·끔
      else say_('알 수 없는 요청이에요.');
      if (b.op === 'clk' || b.op === 'start' ? b.hc : (m.st || {}).hc) st.hc = 1; else delete st.hc;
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
    var ids = Object.keys(ros), live = {}, i = cur_(m.st, m.durs, Date.now()).i;
    var got = ids.length ? cache_().getAll(ids.map(function (s) { return 'h:' + b.lid + ':' + s; })) : {};
    Object.keys(got).forEach(function (k) { live[k.split(':')[2]] = JSON.parse(got[k]); });
    if (i > 4 && !R.O) { var os = {}, any = 0, ab = []; Object.keys(live).forEach(function (s) { if (live[s].os > 2) { os[s] = live[s].os; any = 1; } if (!(R.P[s] || {}).x && !(R.S || {})[s]) { ab.push(s); any = 1; } }); if (ab.length) os._ab = ab; if (any) add_(b.lid, [new Date(), '', 'outs', JSON.stringify(os)]); }   // 화면을 나갔던 시간은 수업이 끝난 뒤에도 볼 수 있게 남겨요
    return { q: R.q, kind: R.kind, durs: m.durs, st: m.st, P: R.P, A: R.A, W: R.W, SW: R.SW, S: R.S || {}, B: R.B || {}, O: R.O || null, std: R.std || '', live: live,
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
  var R = { P: {}, A: [], W: {}, SW: {}, S: {}, B: {}, O: null, std: '', st: null, durs: DURS, q: '', kind: 'pick', cid: '' }, seen = {};
  rows.forEach(function (r) {
    var t = r[2], s = r[1], d; try { d = JSON.parse(r[3]); } catch (e) { return; }
    if (d.r) { if (seen[s + d.r]) return; seen[s + d.r] = 1; }
    var p = R.P[s];
    if (t === 'open') { R.q = d.q; R.kind = d.kind; R.durs = d.durs; R.cid = d.cid; R.std = d.std || ''; (d.prop || []).forEach(function (x) { R.S[x] = 1; }); }
    else if (t === 'ctl') R.st = d;
    else if (t === 'root') { if (!p) p = R.P[s] = {}; if (p.x1) return; p.x = d.x; p.l = d.l; }
    else if (t === 'fruit') { if (!p) p = R.P[s] = { x: d.x, l: d.l }; p.x1 = d.x; p.l1 = d.l; }
    else if (t === 'fix') { if (!p) return; if (p.x1) { p.x1 = d.x; p.l1 = d.l; } else { p.x = d.x; p.l = d.l; } if (p.hide) p.redo = 1; }
    else if (t === 'seed') { if (!p) p = R.P[s] = { x: '', l: -1 }; p.seed = d.x; }
    else if (t === 'dia') { if (p && p.x) p.dia = d.x; }
    else if (t === 'ans') { if (R.P[d.to] && R.A.filter(function (a) { return a.from === s; }).length < 5) R.A.push({ from: s, to: d.to, g: d.g, x: d.x }); }
    else if (t === 'drop') { var w = R.W[d.to] = R.W[d.to] || [], n = 0; for (var k in R.W) if (R.W[k].indexOf(s) >= 0) n++; if (w.indexOf(s) < 0 && n < 3) w.push(s); }
    else if (t === 'sdrop') { var z = R.SW[d.to] = R.SW[d.to] || []; if (z.indexOf(s) < 0) z.push(s); }
    else if (t === 'sun') { if (p) p.sun = p.sun ? 0 : 1; }
    else if (t === 'bad') R.B[s] = (R.B[s] || 0) + 1;
    else if (t === 'outs') { if (!R.O) R.O = d; }
    else if (t === 'prop') R.S[s] = 1;
    else if (t === 'unprop') delete R.S[s];
    else if (t === 'hide') { if (p) { p.hide = 1; p.redo = 0; } }
    else if (t === 'show') { if (p) { p.hide = 0; p.redo = 0; } }
  });
  return R;
}

/* ───────── 수업 밖의 숲 ─────────
   '숲' 탭 하나에 반마다 한 줄씩 덧붙여요. 다른 반으로 나가는 것은 선생님이 추천한 '질문'뿐이고, 학생의 글과 별명은 나가지 않아요.
   다른 학교 질문은 '나라 숲에 열기' 칸에 O 를 적은 줄만 보여요. */
function woodTab_() { return SpreadsheetApp.getActive().getSheetByName(T_WOOD) || locked_(function () { return tab_(T_WOOD, WOOD_HEAD); }); }
function woodAdd_(cid, sid, t, o) { woodTab_(); add_(T_WOOD, [new Date(), cid, sid, t, JSON.stringify(o), '']); var k = cache_(); k.removeAll(['f2:' + cid, 'fg2']); }
function woodRows_() { return woodTab_().getDataRange().getValues().slice(1).map(function (r) { var d; try { d = JSON.parse(r[4]); } catch (e) { d = null; } return { at: +new Date(r[0]), c: r[1], s: r[2], t: r[3], d: d, na: /^o$/i.test(String(r[5] || '').trim()) }; }).filter(function (r) { return r.d; }); }
function wood_(cid) {
  var k = cache_(), v = k.get('f2:' + cid); if (v) return unzip_(v);
  var F = { Q: {}, V: [], T: {}, W: {}, D: {}, X: [], E: {}, G: {}, M: {}, rub: null, vote: null }, seen = {};
  woodRows_().forEach(function (r) {
    if (r.c !== cid) return; var d = r.d, s = r.s; if (d.r) { if (seen[s + d.r]) return; seen[s + d.r] = 1; } delete d.r;
    if (r.t === 'q') F.Q[d.id] = { s: s, x: d.x, m: d.m };
    else if (r.t === 'qd') { if (!F.V.some(function (v) { return v.s === s && v.m === d.m && v.f === d.f; })) F.V.push({ s: s, f: d.f, to: d.to, m: d.m }); }
    else if (r.t === 'tree') (F.T[d.m] = F.T[d.m] || {})[s] = { x: d.x, l: d.l };
    else if (r.t === 'wd') { var w = F.W[d.m + d.to] = F.W[d.m + d.to] || [], y = day_(r.at), D = F.D[s] = F.D[s] || {}; if (w.indexOf(s) < 0 && (D[y] || 0) < 3) { w.push(s); D[y] = (D[y] || 0) + 1; } }
    else if (r.t === 'dew') { var e = F.E[s] = F.E[s] || {}; e = e[d.m] = e[d.m] || []; if (e.length < 2) e.push(d.lid); }
    else if (r.t === 'wq') { if (F.X.filter(function (x) { return x.s === s && x.m === d.m; }).length < 10) F.X.push({ id: d.id, s: s, to: d.to, x: d.x, m: d.m, a: '' }); }
    else if (r.t === 'wa') F.X.forEach(function (x) { if (x.id === d.id && x.to === s) x.a = d.x; });
    else if (r.t === 'vote') F.vote = d.off ? null : { id: d.id, ce: d.ce, ve: d.ve, U: {}, V: {} };
    else if (r.t === 'vctl') { if (F.vote && F.vote.id === d.id) { if (d.off) F.vote = null; else { F.vote.ce = d.ce; F.vote.ve = d.ve; } } }
    else if (r.t === 'vq') { if (F.vote && F.vote.id === d.id) F.vote.U[s] = d.x; }
    else if (r.t === 'vv') { if (F.vote && F.vote.id === d.id && !F.vote.V[s] && F.vote.U[d.to]) F.vote.V[s] = d.to; }
    else if (r.t === 'grade') (F.G[d.lid] = F.G[d.lid] || {})[s] = d.v;
    else if (r.t === 'memo') F.M[s] = d.x;
    else if (r.t === 'rub') F.rub = d.c;
  });
  v = zip_(F); if (v.length < 95000) k.put('f2:' + cid, v, 4); return F;
}
function zip_(o) { return Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(o), 'text/plain', 'w')).getBytes()); }
function unzip_(s) { return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(s), 'application/x-gzip', 'w.gz')).getDataAsString('UTF-8')); }
/* 추천된 질문 모두: 학교 숲(같은 선생님의 반들)과 나라 숲(시트에서 O 로 연 것). 별명은 담지 않아요 */
function open_(c) {
  var k = cache_(), v = k.get('fg2'), A; if (v) A = unzip_(v); else {
    A = { R: {}, W: {} }; var one = {}, seen = {};
    woodRows_().forEach(function (r) { var d = r.d; if (d.r) { if (seen[r.s + d.r]) return; seen[r.s + d.r] = 1; }
      if (r.t === 'rec') { if (d.off) { if (A.R[d.id] && A.R[d.id].c === r.c) delete A.R[d.id]; } else if (!A.R[d.id]) A.R[d.id] = { x: d.x, c: r.c, na: r.na ? 1 : 0 }; }
      else if (r.t === 'qd') { var o = r.s + d.m + d.f; if (!one[o]) { one[o] = 1; A.W[d.to] = (A.W[d.to] || 0) + 1; } } });
    v = zip_(A); if (v.length < 95000) k.put('fg2', v, 20);
  }
  var C = {}, sc = [], na = [], own = null; classes_().forEach(function (x) { C[x.cid] = x; if (x.cid === c.cid) own = x.own; });
  Object.keys(A.R).forEach(function (id) { var q = A.R[id], z = C[q.c]; if (!z) return; q.w = A.W[id] || 0; var o = { id: id, x: q.x, w: q.w }; if (z.own === own) sc.push({ id: id, x: q.x, w: q.w, cl: z.name }); if (q.na) na.push(o); });
  var by = function (x, y) { return y.w - x.w || (x.id < y.id ? -1 : 1); }; return { R: A.R, sc: sc.sort(by).slice(0, 30), na: na.sort(by).slice(0, 30) };
}
/* 투표: 질문 올리기(ce 까지) → 투표(ve 까지) → 결과. 표 수는 끝난 뒤에만 보여요 */
function vote_(c, me) {
  var k = cache_(), no = k.get('nv:' + c.cid); if (no) return null;
  var F = wood_(c.cid), v = F.vote, now = Date.now(); if (!v || now > v.ve + 18e5) { k.put('nv:' + c.cid, '1', 5); return null; }
  var o = { id: v.id, ce: v.ce, ve: v.ve, mine: v.U[me] || '', to: v.V[me] || '', n: Object.keys(v.U).length }, ids = Object.keys(v.U).sort();
  if (now >= v.ce) o.qs = ids.map(function (s) { return { s: s, x: v.U[s] }; });
  if (now >= v.ve) { var t = tally_(v); o.top = t.length ? t[0].x : ''; o.qs = t.map(function (q) { return { s: q.s, x: q.x, v: q.v }; }); }
  return o;
}
function tally_(v) { var n = {}; Object.keys(v.V).forEach(function (s) { n[v.V[s]] = (n[v.V[s]] || 0) + 1; }); return Object.keys(v.U).map(function (s) { return { s: s, x: v.U[s], v: n[s] || 0 }; }).sort(function (a, b) { return b.v - a.v || (a.s < b.s ? -1 : 1); }); }
function tvote_(F, ros) { var v = F.vote; if (!v) return null; return { id: v.id, ce: v.ce, ve: v.ve, voted: Object.keys(v.V).length, qs: tally_(v).map(function (q) { return { x: q.x, n: (ros[q.s] || {}).nick || '', v: Date.now() < v.ve ? null : q.v }; }) }; }

/* 수업 하나를 학생마다 숫자 몇 개로 줄인 것 (내 숲·반 목표·한 학기 효과에 써요) */
var DG = ['len0', 'len1', 'sn0', 'sn1', 'l0', 'l1', 'ch', 'nw', 'ans', 'opp', 'drop', 'sun', 'seed', 'got'];
function digest_(lid, live) {
  var k = cache_(), v = k.get('dg2:' + lid); if (v) return JSON.parse(v);
  var m, R; try { m = meta_(lid); R = raw_(lid, m); } catch (e) { if (e && e.code === 'BUSY') throw e; return { i: -1, n: 0, s: {} }; }
  var i = cur_(m.st, m.durs, Date.now()).i, o = { i: i, n: 0, s: {}, ab: (R.O || {})._ab || [] }, side = function (p) { var l = p.l1 >= 0 ? p.l1 : p.l; return l > 2 ? 1 : l < 2 && l >= 0 ? -1 : 0; };
  Object.keys(R.P).forEach(function (s) {
    var p = R.P[s]; if (!p.x) return; o.n++; var f = p.x1 || p.x, A = sents_(p.x), B = sents_(f), sent = R.A.filter(function (a) { return a.from === s; });
    o.s[s] = [p.x.length, f.length, A.length, B.length, p.l === undefined ? -1 : p.l, p.l1 === undefined ? (p.l === undefined ? -1 : p.l) : p.l1, f !== p.x ? 1 : 0, f !== p.x && B.some(function (x) { return !A.some(function (y) { return near_(x, y) >= .45; }); }) ? 1 : 0,
      sent.length, sent.filter(function (a) { return R.P[a.to] && side(R.P[a.to]) * side(p) < 0; }).length, 0, p.sun ? 1 : 0, p.seed ? 1 : 0, R.A.filter(function (a) { return a.to === s; }).length];
  });
  Object.keys(R.W).forEach(function (t) { R.W[t].forEach(function (s) { if (o.s[s]) o.s[s][10]++; }); });
  if (i > 4) { var gp = PropertiesService.getScriptProperties(), gv = String(pts_(o)); if (gp.getProperty('g:' + lid) !== gv) gp.setProperty('g:' + lid, gv); }
  v = JSON.stringify(o); if (v.length < 95000) k.put('dg2:' + lid, v, live && i < 5 ? 8 : live ? 60 : 3600); return o;
}
function sents_(t) { return String(t || '').split(/[.!?。]\s+|\n+/).map(function (x) { return x.replace(/[.!?。\s]+$/, '').trim(); }).filter(function (x) { return x; }); }
function near_(a, b) { var g = function (s) { s = s.replace(/\s/g, ''); var o = []; for (var i = 0; i < s.length - 1; i++) o.push(s.substr(i, 2)); return o; }, x = g(a), y = g(b), c = y.slice(), n = 0; x.forEach(function (k) { var i = c.indexOf(k); if (i >= 0) { n++; c.splice(i, 1); } }); return x.length + y.length ? 2 * n / (x.length + y.length) : 0; }
/* 반 목표: 고쳐 쓰기·답·물 주기·햇살을 계속 더해요(다시 0이 되지 않아요). 한 사람에 열씩 모일 때마다 큰 나무 한 그루
   우리 반은 그때그때 세고, 다른 반은 수업마다 적어 둔 합(g:수업)을 써서 빨리 답해요 */
function goal_(c, me) {
  var L = lessons_(), P = PropertiesService.getScriptProperties().getProperties(), own = null, t = 0, my = [0, 0, 0, 0], end = Date.now() + 5000; classes_().forEach(function (x) { if (x.cid === c.cid) own = x.own; });
  L.forEach(function (x) { if (x.cid !== c.cid) return; var g = digest_(x.lid, x.lid === c.lid); t += pts_(g); if (g.s[me]) act_(g.s[me]).forEach(function (v, i) { my[i] += v; }); });
  var sum = function (y) { return L.reduce(function (n, x) { if (x.cid !== y.cid) return n; var v = P['g:' + x.lid]; return n + (v !== undefined ? +v : Date.now() < end ? pts_(digest_(x.lid, x.lid === y.lid)) : 0); }, 0); };
  var rows = classes_().filter(function (x) { return x.own === own && x.subj === c.subj; }).slice(0, 12).map(function (x) { return { name: x.name, n: x.cid === c.cid ? t : sum(x), me: x.cid === c.cid ? 1 : 0 }; });
  rows.sort(function (a, b) { return a.name.localeCompare(b.name, 'ko', { numeric: true }); });
  return { n: t, max: Math.max(10, Object.keys(roster_(c.cid)).length * 10), my: my, rows: rows };
}
function act_(d) { return [d[6], d[8], d[10], d[11]]; }
function pts_(g) { return Object.keys(g.s).reduce(function (n, s) { return n + act_(g.s[s]).reduce(function (a, b) { return a + b; }, 0); }, 0); }
var KST = 324e5;
function day_(t) { return new Date(t + KST).toISOString().slice(0, 10); }
function month_(t) { return day_(t).slice(0, 7); }
function sem_(t) { var m = +month_(t).slice(5), y = +month_(t).slice(0, 4); return m >= 3 && m <= 8 ? y + '-1' : (m < 3 ? y - 1 : y) + '-2'; }
function stu_(b) { auth_(b); var c = classByCode_(b.code); if (!roster_(c.cid)[b.sid] && !roster_(c.cid, true)[b.sid]) say_('다시 들어와 주세요.', 'AUTH'); return c; }
function mineC_(b) { var f = function (L) { return L.filter(function (c) { return c.cid === b.cid && c.own === b.own; })[0]; }, c = f(classes_()) || f(classes_(true)); if (!c) say_('내 반에서 찾지 못했어요.', 'MINE'); return c; }
function past_(c, lid) { var m = meta_(lid); if (m.cid !== c.cid) say_('우리 반의 수업이 아니에요.', 'MINE'); if (cur_(m.st, m.durs, Date.now()).i < 5) say_('아직 끝나지 않은 수업이에요.'); return m; }
function cut_(tab, col, id) { var sh = sheet_(tab), V = sh.getDataRange().getValues(), i = V.length - 1; while (i > 0) { if (V[i][col] !== id) { i--; continue; } var e = i; while (i > 1 && V[i - 1][col] === id) i--; if (sh.getMaxRows() - (e - i + 1) < 2) sh.insertRowsAfter(sh.getMaxRows(), 2); sh.deleteRows(i + 1, e - i + 1); i--; } SpreadsheetApp.flush(); cache_().put('n:' + tab, String(sh.getLastRow()), 21600); }
/* 거친 말은 올리지 않고 막아요. 사이에 띄어쓰기·숫자·기호를 넣어도 알아봐요 */
var BADMSG = '친구가 읽기에 거친 말이 있어요. 다른 말로 바꿔 주세요.';
var BAD = /씨+(발|팔|벌)(?!라|려|아)|(^|\s|아|존나|야)시+(발(?!점|역|달|전|생|명|표|견|행|매|굽|차|택시|자동차|원|효|음|언|사|을|이|로|포|탄|걸)|팔(?!이|을|꿈|찌|짱)|벌(?!이|을|레|금|집|써|떼|어))|[ㅅㅆ]\s*ㅂ|ㅂ\s*ㅅ|ㅄ|ㅈ\s*ㄹ|ㄲ\s*ㅈ|병신(?!년|양|처분)|븅신|빙신|지랄(?!탄)|존나|존내|개(새끼|색기|색끼|쉐이|소리(?!를 내|가 나))|(^|\s)[이저그]\s?새끼(?!는|손|발|줄|를|가|의|와|도)|새끼(야|들아|네)|좆|(니|느)\s?(애미|에미|금마)|느금|엠창|창녀|썅|쌍년|미친\s?(놈|새끼)|미친년(?!도)|(입\s?|아가리\s?)닥쳐|닥쳐라|뒈져|나가\s?(죽어|뒤져)|찐따|\b(fuck|shit|bitch)/i;
function bad_(t) { return BAD.test(String(t || '').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z\s]/g, '')); }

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
