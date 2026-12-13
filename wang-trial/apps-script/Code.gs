/**
 * 『왕을 심판하라』 역사 판결문 공모전 – 구글 시트 저장소 (Apps Script)
 *
 * 처음 한 번: 메뉴에서 setup 함수를 실행하면 시트 4개(판결문·공감·설정·수상)가 만들어집니다.
 * 그다음 [배포 > 새 배포 > 웹 앱], 실행 사용자 '나', 액세스 '모든 사용자'로 배포하고
 * 받은 주소(…/exec)를 웹앱의 config.js API_URL에 붙여 넣으세요.
 *
 * 학생 개인정보는 받지 않습니다. 닉네임·학년·판결·판결문 사진과 기기 무작위 번호만 저장합니다.
 * 판결문 사진은 내 구글 드라이브의 '왕을 심판하라 판결문 사진' 폴더에 저장됩니다.
 */

// 시트를 따로 연결할 때 시트 주소의 /d/ 와 /edit 사이 값을 넣습니다. (시트 메뉴에서 연 스크립트라면 비워 둬도 됩니다)
const SHEET_ID = '';
const book = () => (SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActive());

const KINGS = { taejo: '태조', taejong: '태종', sejong: '세종', munjong: '문종', danjong: '단종', sejo: '세조', seongjong: '성종' };
const GRADES = ['초3', '초4', '초5', '초6', '중1', '중2', '중3'];
const H = ['접수시각', '접수번호', '비밀번호확인값', '왕', '판결(0큰죄 1일부잘못 2죄없음)', '판결 이유', '질문1', '질문2', '질문3', '질문4', '마지막 질문', '판사 이름', '학년', '상태', '공감 수', '신고 수', '기기', '사진', '보호자 동의'];
const COL = Object.fromEntries(H.map((h, i) => [h, i]));
const C_STATUS = 13, C_LIKES = 14, C_REPORTS = 15;
const STATUS = { '대기': 'pending', '승인': 'approved', '반려': 'rejected', '보류': 'pending' };

function setup() {
  const ss = book();
  const make = (name, head) => { let s = ss.getSheetByName(name); if (!s) s = ss.insertSheet(name); if (s.getLastRow() === 0) { s.appendRow(head); s.setFrozenRows(1); s.getRange(1, 1, 1, head.length).setFontWeight('bold'); } return s; };
  const sub = make('판결문', H);
  sub.getRange('N2:N').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['대기', '승인', '반려', '보류']).build());
  make('공감', ['시각', '접수번호', '기기']);
  const st = make('설정', ['항목', '값', '설명']);
  if (st.getLastRow() === 1) {
    st.getRange(2, 1, 6, 3).setValues([
      ['단계', 'open', 'open(판결 접수) · review(저자 심사 중) · result(시상 발표) · closed(휴정)'],
      ['판사 암호', '업경탕탕탕', '책 머리말 특별 초대장에 인쇄한 암호 (띄어쓰기 무시)'],
      ['접수 기간', '○월 ○일 ~ ○월 ○일', '화면 안내 문구'],
      ['공개 기간', '접수 마감 뒤 안내', '저자 심사 기간 (화면 안내 문구)'],
      ['발표일', '○월 ○일', '화면 안내 문구'],
      ['자동 승인', '아니오', '예로 바꾸면 검수 없이 바로 공개 (권장하지 않음)']
    ]);
  }
  const aw = make('수상', ['상(염라대왕상·명판관상·업경상)', '접수번호']);
  if (aw.getLastRow() === 1) aw.getRange(2, 1, 1, 2).setValues([['대상', '']]);
}

/* ---------- 공통 ---------- */
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const sheet = n => book().getSheetByName(n);
function settings() {
  const v = sheet('설정').getDataRange().getValues().slice(1), m = {};
  v.forEach(r => m[r[0]] = String(r[1]).trim());
  return m;
}
const phaseOf = s => (['open', 'review', 'vote', 'result', 'closed'].includes(s['단계']) ? s['단계'] : 'open');   // review = 저자 심사 중
const hash = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
const rows = () => { const s = sheet('판결문'); const n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, H.length).getValues(); };
const photoId = v => { const m = String(v || '').match(/[-\w]{25,}/); return m ? m[0] : ''; };
const pub = r => ({ id: r[1], receipt: r[1], king: r[3], verdict: Number(r[4]), reason: r[5], nick: r[11], grade: r[12], likes: Number(r[14]) || 0, time: new Date(r[0]).getTime(), photo: photoId(r[17]) });
// 사진 폴더 (처음 한 번 만들고 기억)
function photoFolder() {
  const P = PropertiesService.getScriptProperties(); let id = P.getProperty('PHOTO_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('왕을 심판하라 판결문 사진'); P.setProperty('PHOTO_FOLDER', f.getId()); return f;
}
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
const asText = s => (/^[=+\-@]/.test(s) ? "'" + s : s); // 시트 수식 주입 방지

/* ---------- 읽기 ---------- */
function doGet(e) {
  try {
    const p = e.parameter || {}, s = settings(), phase = phaseOf(s);
    if (p.action === 'config') return out({ phase, dates: { open: s['접수 기간'], vote: s['공개 기간'], result: s['발표일'] } });
    if (p.action === 'stats') {
      const cache = CacheService.getScriptCache(), hit = cache.get('stats'); if (hit) return out(JSON.parse(hit));
      const kings = {}; Object.keys(KINGS).forEach(k => kings[k] = [0, 0, 0]); const grades = GRADES.map(() => 0);
      rows().forEach(r => { if (r[C_STATUS] === '반려') return; if (kings[r[3]] && [0, 1, 2].includes(Number(r[4]))) kings[r[3]][Number(r[4])]++; const g = GRADES.indexOf(r[12]); if (g > -1) grades[g]++; });
      const res = { kings, grades }; cache.put('stats', JSON.stringify(res), 60); return out(res);
    }
    if (p.action === 'list') {
      return out({ error: '판결문은 공개하지 않아요. 저자들이 심사해 시상식에서 발표해요.' });   // 공개 게시판 없음 (사진 보호)
      const king = p.king, dev = String(p.device || ''), page = Math.max(1, Number(p.page) || 1);
      const liked = new Set(); const lk = sheet('공감'); if (lk.getLastRow() > 1) lk.getRange(2, 2, lk.getLastRow() - 1, 2).getValues().forEach(r => { if (r[1] === dev) liked.add(r[0]); });
      let items = rows().filter(r => r[3] === king && r[C_STATUS] === '승인').map(r => ({ ...pub(r), liked: liked.has(r[1]) }));
      if (p.sort === 'like') items.sort((a, b) => b.likes - a.likes); else if (p.sort === 'new') items.sort((a, b) => b.time - a.time);
      else { const h = x => hash(x + dev).slice(0, 8); items.sort((a, b) => (h(a.id) < h(b.id) ? -1 : 1)); }
      const pages = Math.max(1, Math.ceil(items.length / 3)), pg = Math.min(page, pages);
      return out({ items: items.slice((pg - 1) * 3, pg * 3), page: pg, pages, total: items.length });
    }
    if (p.action === 'awards') {
      if (!['result', 'closed'].includes(phase)) return out({ error: '시상식은 발표일에 열려요.' });
      const byR = {}; rows().forEach(r => byR[r[1]] = r);
      // 수상 탭: 상 이름(염라대왕상·명판관상·업경상) + 접수번호. 초등부·중등부는 학년으로 저절로 나뉨
      const NAME = { '대상': '염라대왕상', '최우수상': '명판관상', '우수상': '업경상' };
      const list = [];
      sheet('수상').getDataRange().getValues().slice(1).forEach(([a, rc]) => {
        const r = byR[String(rc).trim()]; if (!r) return; const aw = NAME[String(a).trim()] || String(a).trim();
        if (['염라대왕상', '명판관상', '업경상'].includes(aw)) list.push({ ...pub(r), award: aw });
      });
      return out({ list });
    }
    return out({ error: '알 수 없는 요청이에요.' });
  } catch (err) { return out({ error: '저승 법정에 문제가 생겼어요. 잠시 뒤 다시 해 주세요.' }); }
}

/* ---------- 쓰기 ---------- */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse(e.postData.contents || '{}'), s = settings(), phase = phaseOf(s);
    if (b.action === 'checkCode') return out({ ok: String(b.code || '').replace(/\s/g, '') === String(s['판사 암호'] || '').replace(/\s/g, '') });

    if (b.action === 'submit') {
      if (phase !== 'open') return out({ error: '지금은 판결을 받지 않아요.' });
      const king = String(b.king), v = Number(b.verdict), reason = clean(b.reason, 200).trim(), photo = String(b.photo || ''), nick = clean(b.nick, 12).trim(), grade = String(b.grade), dev = clean(b.device, 60);
      if (!KINGS[king] || ![0, 1, 2].includes(v) || nick.length < 2 || !GRADES.includes(grade)) return out({ error: '판결문 내용을 다시 확인해 주세요.' });
      if (photo.length < 2000 || photo.length > 4000000 || !/^[A-Za-z0-9+/=]+$/.test(photo)) return out({ error: '판결문 사진을 다시 올려 주세요.' });
      if (b.guardian !== true) return out({ error: '보호자 동의를 체크해 주세요.' });
      lock.waitLock(20000);
      const all = rows();
      if (dev && all.some(r => r[16] === dev && r[3] === king)) return out({ error: '이 기기에서 이미 ' + KINGS[king] + ' 판결문을 냈어요. 왕마다 한 편씩만 낼 수 있어요.' });
      const n = all.filter(r => r[3] === king).length;
      const receipt = KINGS[king] + '-' + (1001 + n), pin = String(Math.floor(1000 + Math.random() * 9000));
      const ans = (b.answers || []).slice(0, 4).map(a => asText(clean(a, 800)));
      while (ans.length < 4) ans.push('');
      const sh = sheet('판결문'); if (sh.getRange(1, H.length).getValue() !== '보호자 동의') sh.getRange(1, H.length - 1, 1, 2).setValues([['사진', '보호자 동의']]).setFontWeight('bold');
      const file = photoFolder().createFile(Utilities.newBlob(Utilities.base64Decode(photo), 'image/jpeg', receipt + '.jpg'));
      try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (x) {}   // 공개 기간에 승인된 것만 화면에 보여 줌
      sh.appendRow([new Date(), receipt, hash(receipt + pin), king, v, asText(reason), ...ans, asText(clean(b.last, 1000)), asText(nick), grade, s['자동 승인'] === '예' ? '승인' : '대기', 0, 0, dev, file.getUrl(), '예']);
      CacheService.getScriptCache().remove('stats');
      return out({ receipt, pin });
    }

    if (b.action === 'like' || b.action === 'report') {
      const id = String(b.id), dev = clean(b.device, 60);
      if (b.action === 'like') return out({ error: '공감 투표는 하지 않아요.' });
      lock.waitLock(20000);
      const s1 = sheet('판결문'), all = rows(), i = all.findIndex(r => r[1] === id);
      if (i < 0 || all[i][C_STATUS] !== '승인') return out({ error: '판결문을 찾을 수 없어요.' });
      if (b.action === 'like') {
        const lk = sheet('공감');
        if (lk.getLastRow() > 1 && lk.getRange(2, 2, lk.getLastRow() - 1, 2).getValues().some(r => r[0] === id && r[1] === dev)) return out({ error: '이미 공감 망치를 두드렸어요.' });
        lk.appendRow([new Date(), id, dev]);
        s1.getRange(i + 2, C_LIKES + 1).setValue((Number(all[i][C_LIKES]) || 0) + 1);
      } else {
        const c = (Number(all[i][C_REPORTS]) || 0) + 1;
        s1.getRange(i + 2, C_REPORTS + 1).setValue(c);
        if (c >= 3) s1.getRange(i + 2, C_STATUS + 1).setValue('보류'); // 신고 3번이면 선생님이 다시 볼 때까지 숨김
      }
      return out({ ok: true });
    }

    if (b.action === 'find') {
      const receipt = String(b.receipt || '').trim(), pin = String(b.pin || '').trim();
      const r = rows().find(x => x[1] === receipt && x[2] === hash(receipt + pin));
      if (!r) return out({ error: '접수번호나 비밀번호가 맞지 않아요.' });
      let award = '';
      if (['result', 'closed'].includes(phase)) sheet('수상').getDataRange().getValues().slice(1).forEach(([a, rc]) => { if (String(rc).trim() === receipt) award = a; });
      return out({ entry: { ...pub(r), status: STATUS[r[C_STATUS]] || 'pending' }, award });
    }
    return out({ error: '알 수 없는 요청이에요.' });
  } catch (err) { return out({ error: '저승 법정에 문제가 생겼어요. 잠시 뒤 다시 해 주세요.' }); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}
