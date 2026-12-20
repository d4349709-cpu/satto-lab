/* 사또샘의 교직 시계 – 서버 (구글 Apps Script)
   하는 일: 입장 코드 확인, 사용자 수 세기, 평균 비교용 점수(이름 없음) 모으기.
   입장 코드는 이 파일에 적지 않습니다. 스크립트 속성 CLOCK_CODE 에만 넣어 주세요.
   (프로젝트 설정 → 스크립트 속성 → 속성 추가: CLOCK_CODE = 받은 코드) */

var SHEET_USERS = '사용자';
var SHEET_SCORES = '점수';
var SCORE_HEAD = ['기기', '고친 때', '학교급', '임용묶음', '목표', '경력', '연수', '연구실적', '공통가산', '선택가산', '근평', '장학사합', '장학사경력', '장학사연구', '장학사포상', '응시조건', '시도'];

function setup() {
  var ss = SpreadsheetApp.getActive();
  var u = ss.getSheetByName(SHEET_USERS) || ss.insertSheet(SHEET_USERS);
  if (u.getLastRow() === 0) u.appendRow(['기기', '처음 입장', '마지막 입장']);
  var s = ss.getSheetByName(SHEET_SCORES) || ss.insertSheet(SHEET_SCORES);
  if (s.getLastRow() === 0) s.appendRow(SCORE_HEAD);
  u.setFrozenRows(1); s.setFrozenRows(1);
}

function doGet(e) { return out({ ok: true, count: userCount(), sido: true }); }

function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: '요청을 읽지 못했어요.' }); }
  try {
    if (b.action === 'boot') return out({ ok: true, count: userCount(), sido: true });
    if (b.action === 'enter') return out(enter(b));
    if (b.action === 'submit') return out(submit(b));
    if (b.action === 'stats') return out(stats());
    return out({ ok: false, error: '알 수 없는 요청이에요.' });
  } catch (err) {
    return out({ ok: false, error: '잠시 뒤 다시 해 주세요.' });
  }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function userCount() {
  var c = CacheService.getScriptCache(), v = c.get('count');
  if (v) return +v;
  var n = Math.max(0, SpreadsheetApp.getActive().getSheetByName(SHEET_USERS).getLastRow() - 1);
  c.put('count', String(n), 300);
  return n;
}

function findRow(sh, id) {
  if (!id) return 0;
  var f = sh.getRange('A:A').createTextFinder(String(id)).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}

function enter(b) {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_USERS);
  // 이 기기가 전에 들어온 적 있으면 같은 번호 그대로
  if (b.dev) {
    var r0 = findRow(sh, b.dev);
    if (r0 > 1) { sh.getRange(r0, 3).setValue(new Date()); return { ok: true, id: String(b.dev), count: userCount() }; }
  }
  var code = PropertiesService.getScriptProperties().getProperty('CLOCK_CODE') || '';
  var given = String(b.code || '').replace(/\s/g, '').toUpperCase();
  if (!code || given !== String(code).replace(/\s/g, '').toUpperCase()) {
    Utilities.sleep(700);
    return { ok: false, code: 'CODE', error: '코드가 맞지 않아요. 다시 확인해 주세요.' };
  }
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var id = 'c' + Utilities.getUuid().replace(/-/g, '').slice(0, 14);
    sh.appendRow([id, new Date(), new Date()]);
    CacheService.getScriptCache().remove('count');
    return { ok: true, id: id, count: userCount() };
  } finally { lock.releaseLock(); }
}

function num(v, lo, hi) { if (v === null || v === '' || v === undefined) return ''; v = +v; if (isNaN(v)) return ''; return Math.max(lo, Math.min(hi, Math.round(v * 1000) / 1000)); }

function submit(b) {
  var ss = SpreadsheetApp.getActive();
  if (findRow(ss.getSheetByName(SHEET_USERS), b.id) < 2) return { ok: false, code: 'LOGIN', error: '입장 코드를 다시 넣어 주세요.' };
  var p = b.row || {};
  var goal = ['pro', 'jang', 'ret', 'stay'].indexOf(p.goal) >= 0 ? p.goal : 'stay';
  var row = [String(b.id), new Date(), p.lv === 'e' ? 'e' : 'm', num(p.band, 0, 4), goal,
    num(p.c, 0, 70), num(p.ys, 0, 27), num(p.r, 0, 3), num(p.cm, 0, 3.5), num(p.se, 0, 8), num(p.gp, 0, 100),
    num(p.jt, 0, 20), num(p.jc, 0, 15), num(p.jr, 0, 2), num(p.ja, 0, 3), p.el ? 1 : 0, p.sido === 'se' ? 'se' : p.sido === 'gn' ? 'gn' : 'gg'];
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = ss.getSheetByName(SHEET_SCORES), r = findRow(sh, b.id);
    if (r > 1) sh.getRange(r, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    CacheService.getScriptCache().remove('stats');
  } finally { lock.releaseLock(); }
  return { ok: true };
}

// 기기 번호 없이 숫자만 돌려줌
function stats() {
  var c = CacheService.getScriptCache(), v = c.get('stats');
  if (v) return JSON.parse(v);
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_SCORES), n = sh.getLastRow() - 1, rows = [];
  if (n > 0) {
    rows = sh.getRange(2, 3, n, SCORE_HEAD.length - 2).getValues().map(function (r) {
      return r.map(function (x) { return x === '' ? null : x; });
    });
  }
  var o = { ok: true, count: userCount(), rows: rows, sido: true, at: new Date().toISOString() };
  var s = JSON.stringify(o);
  if (s.length < 90000) c.put('stats', s, 600);
  return o;
}
