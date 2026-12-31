/* 사또샘의 자산배분: 접속한 사람 수, 참여한 분들의 평균
 * 처음 한 번 setup 을 실행하면 저장용 시트가 드라이브에 만들어집니다.
 * 이름, 연락처, 금액, 수량은 받지 않습니다. */
var MIN = 30;                       // 평균은 이만큼 모였을 때만 내보냄
var AGE = 6;                        // 0 전체, 1 20대 ... 5 60대+
var PROP = PropertiesService.getScriptProperties();

function setup() {
  if (!PROP.getProperty('SHEET')) {
    var ss = SpreadsheetApp.create('자산배분앱_기록(자동)');
    ss.getSheets()[0].setName('visit').appendRow(['id', '처음 온 날']);
    ss.insertSheet('share').appendRow(['id', '날짜', '나이대', '비중', '수익률', '국면', '종목']);
    PROP.setProperty('SHEET', ss.getId());
  }
  Logger.log('준비 끝');
}

function tab(n) { return SpreadsheetApp.openById(PROP.getProperty('SHEET')).getSheetByName(n); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function find(sh, id) {
  var c = sh.getRange('A:A').createTextFinder(id).matchEntireCell(true).findNext();
  return c ? c.getRow() : 0;
}
function day() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); }

function doGet() { return out({ ok: true }); }

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false }); }
  if (b.action === 'stats') return out(stats());
  if (!/^[0-9a-f]{24}$/.test(String(b.id || ''))) return out({ ok: false });
  var row = b.action === 'share' ? clean(b) : null;
  if (b.action === 'share' && !row) return out({ ok: false });
  if (['enter', 'share', 'leave'].indexOf(b.action) < 0) return out({ ok: false });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return out({ ok: false });
  try {
    var ch = false;
    if (b.action !== 'leave') {
      var v = tab('visit');
      if (!find(v, b.id)) { v.appendRow([b.id, day()]); ch = true; }
    }
    if (b.action === 'share') {
      var s = tab('share'), r = find(s, b.id);
      if (r) s.getRange(r, 1, 1, 7).setValues([row]); else s.appendRow(row);
      ch = true;
    }
    if (b.action === 'leave') {
      var s2 = tab('share'), r2 = find(s2, b.id);
      if (r2) s2.deleteRow(r2);
      ch = true;
    }
    SpreadsheetApp.flush();
    if (ch) CacheService.getScriptCache().remove('stats');
  } finally { lock.releaseLock(); }
  return out(stats());
}

function clean(b) {
  var a = Number(b.age), w = b.w;
  if (!(a >= 1 && a < AGE) || a % 1 || !Array.isArray(w) || w.length !== 8) return null;
  w = w.map(Number);
  var sum = w.reduce(function (x, y) { return x + y; }, 0);
  if (w.some(function (x) { return !(x >= 0 && x <= 100); }) || Math.abs(sum - 100) > 1) return null;
  var r = b.r == null ? '' : Number(b.r);
  if (r !== '' && !(r >= -100 && r <= 1000)) r = '';
  var ph = b.ph == null ? '' : Number(b.ph);
  if ([0, 1, 2, 3].indexOf(ph) < 0) ph = '';
  var h = (Array.isArray(b.h) ? b.h : []).slice(0, 30).filter(function (x) {
    return Array.isArray(x) && x[1] >= 0 && x[1] <= 7 && x[1] % 1 === 0 && /^[^=+@<>"\\]{1,40}$/.test(String(x[0]));
  }).map(function (x) { return [String(x[0]), Number(x[1])]; });
  return [b.id, day(), a, JSON.stringify(w), r, ph, JSON.stringify(h)];
}

function stats() {
  var c = CacheService.getScriptCache(), k = c.get('stats');
  if (k) return JSON.parse(k);
  var rows = tab('share').getDataRange().getValues().slice(1).map(function (x) {
    return { a: Number(x[2]), w: JSON.parse(x[3]), r: x[4] === '' ? null : Number(x[4]), ph: x[5] === '' ? null : Number(x[5]), h: JSON.parse(x[6] || '[]') };
  });
  var res = summarize(rows);
  res.ok = true;
  res.count = Math.max(0, tab('visit').getLastRow() - 1);
  c.put('stats', JSON.stringify(res), 300);
  return res;
}

function summarize(rows) {
  var s = [];
  for (var a = 0; a < AGE; a++) {
    var g = rows.filter(function (x) { return !a || x.a === a; }), o = { n: g.length };
    if (g.length >= MIN) {
      o.w = round100(avg8(g));
      var rr = g.filter(function (x) { return x.r != null; }).map(function (x) { return x.r; });
      if (rr.length >= MIN) {
        o.v = Math.round(rr.reduce(function (x, y) { return x + y; }, 0) / rr.length * 10) / 10;
        o.d = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        rr.forEach(function (v) { o.d[Math.max(0, Math.min(11, Math.floor((v + 5) / 20 * 12)))]++; });
      }
    }
    s.push(o);
  }
  var res = { s: s, ph: null, top: {} };
  var p = rows.filter(function (x) { return x.ph != null; });
  if (p.length >= MIN) {
    res.ph = [0, 1, 2, 3].map(function (i) { return Math.round(p.filter(function (x) { return x.ph === i; }).length / p.length * 100); });
  }
  if (rows.length >= MIN) {
    for (var i = 0; i < 8; i++) {
      var m = {}, have = 0;
      rows.forEach(function (x) {
        var seen = {}, any = 0;
        x.h.forEach(function (y) { if (y[1] === i && !seen['$' + y[0]]) { seen['$' + y[0]] = 1; any = 1; m['$' + y[0]] = (m['$' + y[0]] || 0) + 1; } });
        have += any;
      });
      var t = Object.keys(m).filter(function (n) { return m[n] >= 3; }).sort(function (x, y) { return m[y] - m[x]; }).slice(0, 3);
      if (t.length) res.top[i] = t.map(function (n) { return [n.slice(1), Math.round(m[n] / have * 100)]; });
    }
  }
  return res;
}
function avg8(g) { return [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return g.reduce(function (x, y) { return x + y.w[i]; }, 0) / g.length; }); }
function round100(w) {
  var f = w.map(Math.floor), left = 100 - f.reduce(function (x, y) { return x + y; }, 0);
  w.map(function (v, i) { return [v - f[i], i]; }).sort(function (x, y) { return y[0] - x[0]; }).slice(0, Math.max(0, left)).forEach(function (x) { f[x[1]]++; });
  return f;
}
