/* 사또샘의 수업연구소 · 화면 */
(function () {
  'use strict';
  const C = window.SATTO;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const view = $('#view');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('ko-KR');
  const store = {
    get(k, d) { try { const v = localStorage.getItem('satto_' + k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('satto_' + k, JSON.stringify(v)); } catch (_) { } },
    del(k) { try { localStorage.removeItem('satto_' + k); } catch (_) { } }
  };

  const S = { boot: null, me: null, id: store.get('id', null), level: store.get('level', '중등'), result: null, admin: '' };
  if (S.id && !store.get('dev', null)) store.set('dev', S.id); // 이미 들어온 기기도 번호를 기억
  // ---------- 대회 ----------
  // 코드 받는 글: 인스타 게시물에 '코드'로 댓글, 블로그는 이웃추가 후 이 글에 댓글
  const CODE_POST = 'https://blog.naver.com/ssattosam/224505606180';
  const CODE_INSTA = 'https://www.instagram.com/p/Dgpj3vOmJvH/';
  const CONTEST_FULL = { '수업혁신': '수업혁신사례연구대회', '디지털': '디지털교육연구대회', '현장': '전국현장교육연구대회', '인성': '인성교육실천사례연구발표대회' };
  function contestList() {
    const b = S.boot || {}, by = (b.counts && b.counts.byContest) || {};
    const list = b.contests || [{ key: '수업혁신', name: CONTEST_FULL['수업혁신'], levels: ['초등', '중등'] }];
    return list.filter(c => c.key === '수업혁신' || by[c.key] > 0);
  }
  function contestNow(v) { const l = contestList(); return l.find(c => c.key === v) ? v : '수업혁신'; }
  function levelsOf(c) { const x = contestList().find(k => k.key === c); return x ? x.levels : ['초등', '중등']; }
  function fixLevel(lv, c) { return levelsOf(c).indexOf(lv) >= 0 ? lv : (lv === '유치원' ? '초등' : '중등'); }
  function awardCount(c) { const by = (S.boot && S.boot.counts && S.boot.counts.byContest) || {}; return c ? (by[c] || (c === '수업혁신' ? 1757 : 0)) : ((S.boot && S.boot.counts && S.boot.counts.awards) || 1757); }
  function contestBar(cur, act) {
    const l = contestList();
    if (l.length < 2) return '';
    return `<div class="contest-bar" role="tablist" aria-label="대회 고르기">${l.map(c => `<button type="button" role="tab" aria-selected="${c.key === cur}" class="ct ${c.key === cur ? 'on' : ''}" data-act="${act}" data-v="${c.key}"><b>${esc(c.key)}</b><span>${fmt(awardCount(c.key))}편</span></button>`).join('')}</div>`;
  }

  // ---------- 서버 ----------
  async function api(action, data, needAuth) {
    const body = Object.assign({ action: action }, data || {});
    if (needAuth) {
      if (!validCred()) { openLogin(); throw { quiet: true }; }
      body.token = S.id;
    }
    let res;
    try {
      res = await fetch(C.API, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json());
    } catch (_) {
      throw { msg: '인터넷 연결을 확인해 주세요. 잠시 뒤 다시 해 주세요.' };
    }
    if (!res.ok) {
      if (res.code === 'LOGIN') { S.id = null; store.del('id'); S.me = null; topRight(); openLogin(); throw { quiet: true }; }
      throw { msg: res.error || '잠시 뒤 다시 해 주세요.', code: res.code };
    }
    return res;
  }
  function validCred() { return !!S.id; }

  // ---------- 입장: 코드 한 번 넣으면 이 기기를 기억 ----------
  // 서버가 기기마다 번호를 하나 만들어 줌 → 관심 키워드는 기기 1대를 1명으로 셈
  function codeBox(tag) {
    return `<div class="row"><input class="inp" id="code-${tag}" data-code autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="받은 코드"><button class="btn" style="width:auto;padding:0 22px" type="button" data-act="redeem" data-v="${tag}">입장</button></div>
      <div class="cerr" id="cerr-${tag}"></div>`;
  }
  // 입장 전 흐린 화면 위에 띄우는 카드 (제목 분석·수상작 통계·관심 키워드 공통)
  function gateCard(title, desc, tag) {
    return `<div class="card stack gate-card" style="background:#fff;box-shadow:0 8px 28px rgba(0,0,0,.12);text-align:center;max-width:320px">
        <img src="img/satto.png" width="56" height="56" style="border-radius:28px;margin:0 auto" alt="">
        <b style="font-size:18px">${title}</b>
        <span class="small mute">${desc} 한 번만 넣으면 이 기기에서는 계속 쓸 수 있어요.</span>
        <div style="text-align:left">${codeBox(tag)}</div>
        <span class="tiny mute">코드는 인스타그램 @ssattosam을 팔로우하고 게시물에 '코드'로 댓글을 달거나, 블로그 이웃추가 후 글에 댓글을 남기면 받아요. <a href="#/unlock">받는 방법 ›</a></span></div>`;
  }
  function openLogin(why) {
    sheet(`<h2>코드로 입장해요</h2>
      <p class="lead small">${esc(why || '받은 코드를 한 번만 넣으면 이 기기에서는 계속 쓸 수 있어요.')}</p>
      <div style="margin:16px 0 10px">${codeBox('sheet')}</div>
      <p class="tiny mute">코드는 인스타그램 @ssattosam을 팔로우하고 게시물에 '코드'로 댓글을 달거나, 블로그 이웃추가 후 글에 댓글을 남기면 받아요. <a href="#/unlock">받는 방법 ›</a></p>`);
  }
  async function redeem(tag) {
    const inp = $('#code-' + (tag || 'page')), err = $('#cerr-' + (tag || 'page'));
    const code = inp ? inp.value.trim() : '';
    if (!code) { inp && inp.focus(); return; }
    // 버튼을 여러 번 눌러도 한 번만 (번호가 여러 개 생기지 않게)
    if (S.entering) return;
    S.entering = true;
    const btn = $(`[data-act=redeem][data-v="${tag || 'page'}"]`); if (btn) btn.disabled = true;
    try {
      // 이 기기가 전에 받은 번호가 있으면 새로 만들지 않고 그 번호로 다시 들어옴 (기기 1대 = 1명)
      let r = null;
      const dev = store.get('dev', null);
      if (dev) { try { r = await api('restore', { id: dev }); } catch (_) { r = null; } }
      if (!r || !r.id) r = await api('enter', { code: code });
      S.id = r.id; store.set('id', r.id); store.set('dev', r.id); S.liveFull = null;
      closeSheet();
      dsTry(code);
      await loadMe();
      toast('입장했어요. 이 기기에서는 다음부터 바로 열려요.');
      const f = S.afterLogin; S.afterLogin = null;
      if (f) f(); else if (location.hash === '#/unlock') location.hash = '#/search'; else route();
    } catch (e) { if (!e.quiet && err) err.innerHTML = `<div class="err">${esc(e.msg)}</div>`; }
    finally { S.entering = false; const b = $(`[data-act=redeem][data-v="${tag || 'page'}"]`); if (b) b.disabled = false; }
  }
  async function loadMe() {
    if (!validCred()) { S.me = null; topRight(); return null; }
    try { S.me = await api('me', {}, true); } catch (_) { S.me = null; }
    topRight();
    return S.me;
  }
  function logout() {
    S.id = null; S.me = null; S.liveFull = null; store.del('id');
    topRight(); route(); toast('이 기기에서 나갔어요. 다시 쓰려면 코드를 넣어 주세요.');
  }

  // ---------- 인앱 브라우저 ----------
  function inApp() { return /KAKAOTALK|Instagram|NAVER\(inapp|FBAN|FBAV|Line\/|DaumApps|everytimeApp|BAND\/|; wv\)/i.test(navigator.userAgent); }
  function openInApp() {
    const url = location.href;
    const android = /Android/i.test(navigator.userAgent);
    const kakao = /KAKAOTALK/i.test(navigator.userAgent);
    let btn = '';
    if (kakao) btn = `<a class="btn" href="kakaotalk://web/openExternal?url=${encodeURIComponent(url)}">다른 브라우저로 열기</a>`;
    else if (android) btn = `<a class="btn" href="intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end">크롬으로 열기</a>`;
    sheet(`<h2>사파리·크롬에서 열어 주세요</h2>
      <p class="lead small">인스타그램·카카오톡 안의 브라우저에서는 구글 로그인이 막혀 있어요.</p>
      <div class="card soft small stack" style="margin:14px 0">
        <div><b>아이폰</b> · 오른쪽 아래 또는 위의 <b>⋯</b> → <b>외부 브라우저로 열기</b>(Safari)</div>
        <div><b>안드로이드</b> · 오른쪽 위 <b>⋮</b> → <b>다른 브라우저로 열기</b>(Chrome)</div>
      </div>
      <div class="stack">${btn}<button class="btn line" type="button" data-act="copy-url">주소 복사하기</button></div>`);
  }

  // ---------- 공통 조각 ----------
  function topRight() {
    const el = $('#topRight');
    if (!el) return;
    el.innerHTML = validCred() ? '<a href="#/records">내 기록</a>' : '<button type="button" data-act="login">코드 입장</button>';
  }
  const ICON = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
    me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    lib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/><path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5"/></svg>',
    design: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    shield: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" fill="none" stroke="#100D0D" stroke-width="2.2" stroke-linejoin="round"/></svg>'
  };
  function nav(cur) {
    if (cur === 'trend') cur = 'stats';
    const items = [['', '홈', ICON.home], ['search', '제목 분석', ICON.search], ['stats', '수업 통계', ICON.stats], ['design', '수업 설계', ICON.design], ['lib', '자료실', ICON.lib], ['about', '사또샘', '<img class="nav-face" src="img/satto.png" alt="" width="24" height="24">']];
    $('#nav').innerHTML = items.map(i => `<a href="#/${i[0]}" class="${cur === i[0] ? 'on' : ''}" ${cur === i[0] ? 'aria-current="page"' : ''}>${i[2]}<span>${i[1]}</span></a>`).join('');
  }
  function levelSeg(cur, act, levels) {
    const ls = levels ? ['중등', '초등', '유치원'].filter(l => levels.indexOf(l) >= 0) : ['중등', '초등'];
    return `<div class="seg" role="tablist">${ls.map(l => `<button type="button" role="tab" aria-selected="${l === cur}" class="${l === cur ? 'on' : ''}" data-act="${act}" data-v="${l}">${l}</button>`).join('')}</div>`;
  }
  function loading(n) { return '<div class="sec stack">' + Array.from({ length: n || 3 }, (_, i) => `<div class="skel" style="height:${i ? 90 : 46}px"></div>`).join('') + '</div>'; }
  function errBox(m, retry) { return `<div class="sec"><div class="err">${esc(m)}</div>${retry ? `<button class="btn line" style="margin-top:12px" type="button" data-act="${retry}">다시 불러오기</button>` : ''}</div>`; }
  function giftBanner() {
    return `<section class="sec"><button type="button" class="gift-cta" data-act="go-reviews">
      <img class="bk3d" src="img/book3d.webp?v=1" alt="" width="52" height="70">
      <span class="gift-tx"><b>후기 남기고 연구대회 책 선물 받기</b><span>써 보신 소감을 남겨 주시면, 몇 분을 골라 곧 나올 책을 보내 드려요.</span></span>
      <span class="gift-go" aria-hidden="true">›</span></button></section>`;
  }
  function foot(noGift) {
    const s = (S.boot && S.boot.settings) || {};
    return `${noGift ? '' : giftBanner()}<footer class="foot">데이터: ${esc(s['데이터 기준'] || '2023~2026 전국 수상작')} · 에듀넷에 공개된 전국 수상작 명단을 정리했어요. 이름과 학교는 담지 않았어요.<br>
      <a href="privacy.html">개인정보 처리방침</a> · © 사또샘</footer>`;
  }
  let toastT;
  function toast(m) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600);
  }
  function sheet(html) {
    closeSheet();
    const bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><button class="x" type="button" data-act="close" aria-label="닫기">×</button>${html}</div>`;
    bg.addEventListener('click', e => { if (e.target === bg) closeSheet(); });
    document.body.appendChild(bg);
    const f = $('input,button:not(.x),a', bg); f && f.focus({ preventScroll: true });
  }
  function tipTitle() {
    sheet(`<h2>제목 짓는 법</h2><p class="small mute" style="margin:-4px 0 14px">1등급 수상작 제목에서 찾은 세 가지예요.</p>
      <ol class="tt-list">
        <li><b class="tt-h">A → B → C 순서로 정해요</b><span>화두(A)부터 찾고, 내 수업 방법(B)을 잇고, 기를 역량(C)으로 맺어요.</span></li>
        <li><b class="tt-h">뼈대는 'B로 C 기르기'</b><span>2026 1등급 238편 중 104편이 '기르기'로 끝나요.</span></li>
        <li><b class="tt-h">영어 약자 = 순서 + 비유</b><span>철자는 프로젝트 순서, 단어 뜻은 연구의 핵심 성격을 빗대요.</span><em class="tt-ex"><b>BLOOM</b> 단계 5개 · '꽃피우는' 성장</em></li>
      </ol>
      <button class="btn" type="button" data-act="close">초안 적으러 가기</button>`);
  }
  function closeSheet() { const b = $('.sheet-bg'); b && b.remove(); }


  // ---------- 보고서 설계실 ----------
  // 화면 코드는 공개 저장소에 두지 않고, 책 코드가 맞을 때 서버에서 받아 와요.
  const DS_OPEN = new Date('2027-03-01T00:00:00+09:00').getTime();
  const DS_NEW_END = new Date('2027-03-15T00:00:00+09:00').getTime();
  function tdBand() {
    return `<section class="sec"><a class="td-band" href="#/title"><span class="td-bpv" aria-hidden="true"><i>S</i><i>P</i><i>A</i></span><span class="dt"><b>제목 디자인</b><small>지은 제목을 1등급 표지처럼 꾸며 그림으로 받아요</small></span><span class="ar" aria-hidden="true">›</span></a></section>`;
  }
  // 홈 새 도구 띠: 제목 디자인(+ 나중에 용량 줄이기). 데이터 배지 자리에 들어가 홈 길이를 늘리지 않아요.
  function freeBand() {
    const items = [{ h: '#/title', tiles: ['제', '목'], b: '제목 디자인', nw: 1, s: '내 제목을 1등급 표지처럼 꾸며 PNG로', s2: '1등급 표지처럼' }];
    // 용량 줄이기 화면(shrink)이 앱에 있으면 저절로 두 칸이 돼요.
    if (typeof shrink === 'function' || store.get('fxDemo')) items.push({ h: '#/shrink', ic: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h5V4M20 15h-5v5M9 9 3 3M15 15l6 6"/></svg>', b: '용량 줄이기', nw: 1, s: 'PDF·사진을 제출 용량에 맞춰요', s2: 'PDF·사진 제출용' });
    const one = items.length === 1;
    return `<div class="fx-row${one ? '' : ' two'}"><div class="fx-lab">새로 들어온 도구</div>${items.map(x => `<a class="fx-band" href="${x.h}"><span class="fx-ic" aria-hidden="true">${x.tiles ? x.tiles.map(t => `<i>${t}</i>`).join('') : x.ic}</span><span class="dt"><b>${x.b}${x.nw ? ' <em>NEW</em>' : ''}</b><small>${one ? x.s : x.s2}</small></span><span class="ar" aria-hidden="true">›</span></a>`).join('')}</div>`;
  }
  // 제목 분석 | 제목 디자인 전환 (두 화면 공통)
  function tdSwitch(on) {
    // 수업 통계·수업 설계 위 전환과 같은 모양 (검정 칸 + 노란 그림자)
    const it = (k, h, b, nw) => `<a role="tab" href="${h}" class="${on === k ? 'on' : ''}" aria-selected="${on === k}">${b}${nw ? ' <em>NEW</em>' : ''}</a>`;
    return `<div class="stat-switch td-swt" role="tablist" aria-label="제목 분석 메뉴">${it('search', '#/search', '제목 분석')}${it('title', '#/title', '제목 디자인', 1)}</div>`;
  }
  window.tdSwitch = tdSwitch;
  function dsDays() { return Math.max(0, Math.ceil((DS_OPEN - Date.now()) / 864e5)); }
  function designBand() {
    const now = Date.now();
    if (now >= DS_NEW_END) return '';
    if (now >= DS_OPEN) return `<a class="ds-band new" href="#/design"><span class="dp">NEW</span><span class="dt"><b>수업 설계가 열렸어요</b><small>내 보고서를 설계해요</small></span><span class="ar" aria-hidden="true">›</span></a>`;
    return `<a class="ds-band" href="#/design"><span class="dp">D-${dsDays()}</span><span class="dt"><b>수업 설계 오픈</b><small>내 보고서를 설계해요 · 3월 1일</small></span><span class="ar" aria-hidden="true">›</span></a>`;
  }
  const PL_SPREAD = `<svg viewBox="0 0 220 150" width="200" height="136" aria-hidden="true"><rect x="4" y="4" width="104" height="142" rx="4" fill="#fff" stroke="#100D0D" stroke-width="1.6"/><rect x="112" y="4" width="104" height="142" rx="4" fill="#fff" stroke="#100D0D" stroke-width="1.6"/><rect x="12" y="12" width="88" height="12" rx="2" fill="#100D0D"/><rect x="12" y="29" width="42" height="17" rx="7" fill="#FFF6CC" stroke="#100D0D" stroke-width="1.3"/><rect x="58" y="29" width="42" height="17" rx="7" fill="#FFF6CC" stroke="#100D0D" stroke-width="1.3"/><rect x="12" y="51" width="27" height="62" rx="2" fill="#fff" stroke="#100D0D" stroke-width="1.4"/><rect x="42.5" y="51" width="27" height="62" rx="2" fill="#fff" stroke="#100D0D" stroke-width="1.4"/><rect x="73" y="51" width="27" height="62" rx="2" fill="#fff" stroke="#100D0D" stroke-width="1.4"/><rect x="12" y="118" width="88" height="12" rx="2" fill="#100D0D"/><rect x="120" y="12" width="88" height="12" rx="2" fill="#100D0D"/><rect x="120" y="29" width="88" height="11" rx="2" fill="#EDEDEA"/><rect x="120" y="43" width="88" height="11" rx="2" fill="#EDEDEA"/><rect x="120" y="57" width="88" height="11" rx="2" fill="#EDEDEA"/><rect x="120" y="74" width="88" height="56" rx="2" fill="none" stroke="#100D0D" stroke-width="1.3" stroke-dasharray="4 3"/><g transform="translate(146 88) rotate(-8)"><rect width="58" height="26" rx="4" fill="#FFCF00" stroke="#100D0D" stroke-width="2"/><text x="8" y="17" font-size="10" font-weight="900">모형 그림</text></g></svg>`;
  const PL_LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" fill="#100D0D"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#100D0D" stroke-width="2.4"/><circle cx="12" cy="15.5" r="1.6" fill="#FFCF00"/></svg>';
  const PL_SHAPE = [
    '<svg viewBox="14 10 98 40"><circle cx="30" cy="30" r="11" fill="#100D0D"/><circle cx="52" cy="30" r="11" fill="#100D0D"/><circle cx="74" cy="30" r="11" fill="#FFF6CC"/><circle cx="96" cy="30" r="11" fill="#100D0D"/></svg>',
    '<svg viewBox="28 2 64 58"><rect x="34" y="6" width="52" height="50" rx="3" fill="#fff" stroke="#100D0D" stroke-width="1.4"/><rect x="39" y="11" width="42" height="7" fill="#100D0D"/><rect x="39" y="22" width="20" height="9" rx="4" fill="#FFF6CC"/><rect x="61" y="22" width="20" height="9" rx="4" fill="#FFF6CC"/><rect x="39" y="35" width="42" height="15" fill="none" stroke="#100D0D" stroke-width="1.3"/></svg>',
    '<svg viewBox="36 2 58 56"><rect x="42" y="6" width="38" height="48" rx="3" fill="#fff" stroke="#100D0D" stroke-width="1.4"/><rect x="47" y="13" width="28" height="4" fill="#100D0D"/><rect x="47" y="21" width="22" height="3" fill="#9A9A9A"/><rect x="58" y="36" width="30" height="14" rx="3" fill="#100D0D"/></svg>',
    '<svg viewBox="24 6 80 50"><rect x="30" y="30" width="10" height="22" fill="#100D0D"/><rect x="42" y="18" width="10" height="34" fill="#FFCF00"/><rect x="58" y="34" width="10" height="18" fill="#100D0D"/><rect x="70" y="12" width="10" height="40" fill="#FFCF00"/></svg>',
    '<svg viewBox="30 2 60 56"><circle cx="60" cy="30" r="25" fill="#fff" stroke="#100D0D" stroke-width="1.2"/><rect x="44" y="24" width="30" height="10" rx="3" fill="#100D0D"/><rect x="48" y="14" width="16" height="5" fill="#9A9A9A"/><rect x="62" y="38" width="16" height="6" fill="#FFCF00"/></svg>'];
  const PL_STATE = [3, 2, 1];
  const PL_NAME = ['톤앤매너', '블록 쌓기', '미리보기'];
  const PL_TOOLS = ['연구 모형', '그래프', '워드클라우드', '강조 글자', '사진 다듬기', '픽토그램'];
  const PL_PV = ["<svg viewBox=\"0 0 120 84\" class=\"pv-svg\"><g transform=\"rotate(-12 44 50)\"><rect x=\"22\" y=\"14\" width=\"40\" height=\"58\" rx=\"6\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"2\"></rect><rect x=\"22\" y=\"14\" width=\"40\" height=\"34\" rx=\"6\" fill=\"#D9D6CE\"></rect><rect x=\"22\" y=\"40\" width=\"40\" height=\"8\" fill=\"#D9D6CE\"></rect></g><g transform=\"rotate(-2 62 46)\"><rect x=\"42\" y=\"10\" width=\"40\" height=\"58\" rx=\"6\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"2\"></rect><rect x=\"42\" y=\"10\" width=\"40\" height=\"34\" rx=\"6\" fill=\"#FFCF00\"></rect><rect x=\"42\" y=\"36\" width=\"40\" height=\"8\" fill=\"#FFCF00\"></rect></g><g transform=\"rotate(9 82 46)\"><rect x=\"62\" y=\"12\" width=\"40\" height=\"58\" rx=\"6\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"2\"></rect><rect x=\"62\" y=\"12\" width=\"40\" height=\"34\" rx=\"6\" fill=\"#100D0D\"></rect><rect x=\"62\" y=\"38\" width=\"40\" height=\"8\" fill=\"#100D0D\"></rect><rect x=\"69\" y=\"52\" width=\"20\" height=\"4\" rx=\"2\" fill=\"#100D0D\"></rect><rect x=\"69\" y=\"59\" width=\"13\" height=\"4\" rx=\"2\" fill=\"#D9D6CE\"></rect></g></svg>", "<svg viewBox=\"0 0 120 84\" class=\"pv-svg\"><rect x=\"28\" y=\"4\" width=\"64\" height=\"76\" rx=\"5\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"2\"></rect><rect x=\"34\" y=\"10\" width=\"52\" height=\"9\" rx=\"2.5\" fill=\"#100D0D\"></rect><rect x=\"34\" y=\"23\" width=\"25\" height=\"20\" rx=\"2.5\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"1.3\"></rect><rect x=\"61\" y=\"23\" width=\"25\" height=\"20\" rx=\"2.5\" fill=\"#D9D6CE\"></rect><rect x=\"34\" y=\"47\" width=\"52\" height=\"14\" rx=\"2.5\" fill=\"#D9D6CE\"></rect><rect x=\"34\" y=\"65\" width=\"52\" height=\"9\" rx=\"2.5\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"1.3\" stroke-dasharray=\"3 2.5\"></rect><g transform=\"translate(86 50) rotate(8)\"><rect x=\"0\" y=\"0\" width=\"26\" height=\"18\" rx=\"3\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"1.8\"></rect><path d=\"M13 5v8M9 9h8\" stroke=\"#100D0D\" stroke-width=\"1.8\" stroke-linecap=\"round\"></path></g></svg>", "<svg viewBox=\"0 0 120 84\" class=\"pv-svg\"><rect x=\"16\" y=\"10\" width=\"44\" height=\"62\" rx=\"4\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"2\"></rect><rect x=\"60\" y=\"10\" width=\"44\" height=\"62\" rx=\"4\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"2\"></rect><rect x=\"22\" y=\"16\" width=\"32\" height=\"7\" rx=\"2\" fill=\"#100D0D\"></rect><rect x=\"22\" y=\"27\" width=\"32\" height=\"16\" rx=\"2\" fill=\"#D9D6CE\"></rect><rect x=\"22\" y=\"47\" width=\"15\" height=\"18\" rx=\"2\" fill=\"#FFCF00\"></rect><rect x=\"39\" y=\"47\" width=\"15\" height=\"18\" rx=\"2\" fill=\"#D9D6CE\"></rect><rect x=\"66\" y=\"16\" width=\"32\" height=\"7\" rx=\"2\" fill=\"#100D0D\"></rect><rect x=\"66\" y=\"27\" width=\"32\" height=\"38\" rx=\"2\" fill=\"#D9D6CE\"></rect><circle cx=\"96\" cy=\"64\" r=\"13\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"2\"></circle><path d=\"M89 64c4-5 10-5 14 0-4 5-10 5-14 0z\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"1.6\"></path><circle cx=\"96\" cy=\"64\" r=\"2.2\" fill=\"#100D0D\"></circle></svg>", "<span class=\"pv-md\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 420\" font-family=\"Pretendard,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif\"><rect x=\"20\" y=\"14\" width=\"600\" height=\"40\" rx=\"20\" fill=\"#100D0D\"></rect><text x=\"320\" y=\"34\" font-size=\"17\" font-weight=\"900\" fill=\"#FFFFFF\" text-anchor=\"middle\" dominant-baseline=\"central\">C.O.R.E. 질문 탐구 수업</text><rect x=\"20\" y=\"74\" width=\"141\" height=\"270\" rx=\"14\" fill=\"#DEDDDD\"></rect><circle cx=\"90.5\" cy=\"116\" r=\"30\" fill=\"#100D0D\"></circle><text x=\"90.5\" y=\"117\" font-size=\"30\" font-weight=\"900\" fill=\"#FFFFFF\" text-anchor=\"middle\" dominant-baseline=\"central\">C</text><text x=\"90.5\" y=\"170\" font-size=\"16\" font-weight=\"800\" fill=\"#100D0D\" text-anchor=\"middle\" dominant-baseline=\"central\">질문 만들기</text><svg x=\"75.5\" y=\"199\" width=\"30\" height=\"30\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719\"></path> <path d=\"M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5\"></path> <path d=\"M12 17h.01\"></path></svg><text x=\"90.5\" y=\"302.1875\" font-size=\"12.5\" font-weight=\"600\" fill=\"#3A3535\" text-anchor=\"middle\" dominant-baseline=\"central\">자료를 보고 스스로</text><text x=\"90.5\" y=\"317.8125\" font-size=\"12.5\" font-weight=\"600\" fill=\"#3A3535\" text-anchor=\"middle\" dominant-baseline=\"central\">물음 세우기</text><rect x=\"173\" y=\"74\" width=\"141\" height=\"270\" rx=\"14\" fill=\"#FFF8DB\"></rect><circle cx=\"243.5\" cy=\"116\" r=\"30\" fill=\"#FFCF00\"></circle><text x=\"243.5\" y=\"117\" font-size=\"30\" font-weight=\"900\" fill=\"#100D0D\" text-anchor=\"middle\" dominant-baseline=\"central\">O</text><text x=\"243.5\" y=\"170\" font-size=\"16\" font-weight=\"800\" fill=\"#100D0D\" text-anchor=\"middle\" dominant-baseline=\"central\">함께 탐구</text><svg x=\"228.5\" y=\"199\" width=\"30\" height=\"30\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#FFCF00\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"></path> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\"></path> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"></path> <circle cx=\"9\" cy=\"7\" r=\"4\"></circle></svg><text x=\"243.5\" y=\"302.1875\" font-size=\"12.5\" font-weight=\"600\" fill=\"#3A3535\" text-anchor=\"middle\" dominant-baseline=\"central\">모둠별 자료 조사와</text><text x=\"243.5\" y=\"317.8125\" font-size=\"12.5\" font-weight=\"600\" fill=\"#3A3535\" text-anchor=\"middle\" dominant-baseline=\"central\">토의</text><rect x=\"326\" y=\"74\" width=\"141\" height=\"270\" rx=\"14\" fill=\"#DEDDDD\"></rect><circle cx=\"396.5\" cy=\"116\" r=\"30\" fill=\"#100D0D\"></circle><text x=\"396.5\" y=\"117\" font-size=\"30\" font-weight=\"900\" fill=\"#FFFFFF\" text-anchor=\"middle\" dominant-baseline=\"central\">R</text><text x=\"396.5\" y=\"170\" font-size=\"16\" font-weight=\"800\" fill=\"#100D0D\" text-anchor=\"middle\" dominant-baseline=\"central\">생각 표현</text><svg x=\"381.5\" y=\"199\" width=\"30\" height=\"30\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 3h20\"></path> <path d=\"M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3\"></path> <path d=\"m7 21 5-5 5 5\"></path></svg><text x=\"396.5\" y=\"302.1875\" font-size=\"12.5\" font-weight=\"600\" fill=\"#3A3535\" text-anchor=\"middle\" dominant-baseline=\"central\">디지털 도구로 결과물</text><text x=\"396.5\" y=\"317.8125\" font-size=\"12.5\" font-weight=\"600\" fill=\"#3A3535\" text-anchor=\"middle\" dominant-baseline=\"central\">만들기</text><rect x=\"479\" y=\"74\" width=\"141\" height=\"270\" rx=\"14\" fill=\"#FFF8DB\"></rect><circle cx=\"549.5\" cy=\"116\" r=\"30\" fill=\"#FFCF00\"></circle><text x=\"549.5\" y=\"117\" font-size=\"30\" font-weight=\"900\" fill=\"#100D0D\" text-anchor=\"middle\" dominant-baseline=\"central\">E</text><text x=\"549.5\" y=\"170\" font-size=\"16\" font-weight=\"800\" fill=\"#100D0D\" text-anchor=\"middle\" dominant-baseline=\"central\">성찰·나눔</text><svg x=\"534.5\" y=\"199\" width=\"30\" height=\"30\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#FFCF00\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4\"></path> <path d=\"M2 6h4\"></path> <path d=\"M2 10h4\"></path> <path d=\"M2 14h4\"></path> <path d=\"M2 18h4\"></path> <path d=\"M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z\"></path></svg><text x=\"549.5\" y=\"302.1875\" font-size=\"12.5\" font-weight=\"600\" fill=\"#3A3535\" text-anchor=\"middle\" dominant-baseline=\"central\">배움 일지와 동료</text><text x=\"549.5\" y=\"317.8125\" font-size=\"12.5\" font-weight=\"600\" fill=\"#3A3535\" text-anchor=\"middle\" dominant-baseline=\"central\">피드백</text><path d=\"M306 354l14 12 14-12z\" fill=\"#FFCF00\"></path><rect x=\"20\" y=\"370\" width=\"600\" height=\"38\" rx=\"10\" fill=\"none\" stroke=\"#FFCF00\" stroke-width=\"2.5\"></rect><text x=\"320\" y=\"389\" font-size=\"15\" font-weight=\"900\" fill=\"#FFCF00\" text-anchor=\"middle\" dominant-baseline=\"central\">스스로 묻고 함께 답하는 학습자 주도성</text></svg></span>", "<svg viewBox=\"0 0 120 84\" class=\"pv-svg\"><path d=\"M12 6V72H114\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2\" stroke-linecap=\"round\"></path><rect x=\"24\" y=\"41.199999999999996\" width=\"10\" height=\"30.800000000000004\" rx=\"2\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"1.5\"></rect><rect x=\"36\" y=\"21.6\" width=\"10\" height=\"50.4\" rx=\"2\" fill=\"#100D0D\" stroke=\"#100D0D\" stroke-width=\"1.5\"></rect><rect x=\"54\" y=\"34.199999999999996\" width=\"10\" height=\"37.800000000000004\" rx=\"2\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"1.5\"></rect><rect x=\"66\" y=\"17.4\" width=\"10\" height=\"54.6\" rx=\"2\" fill=\"#100D0D\" stroke=\"#100D0D\" stroke-width=\"1.5\"></rect><rect x=\"84\" y=\"30\" width=\"10\" height=\"42\" rx=\"2\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"1.5\"></rect><rect x=\"96\" y=\"11.800000000000004\" width=\"10\" height=\"60.199999999999996\" rx=\"2\" fill=\"#100D0D\" stroke=\"#100D0D\" stroke-width=\"1.5\"></rect><rect x=\"78\" y=\"4\" width=\"36\" height=\"13\" rx=\"6.5\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"1.3\"></rect><rect x=\"83\" y=\"8\" width=\"5\" height=\"5\" rx=\"1\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"1\"></rect><rect x=\"99\" y=\"8\" width=\"5\" height=\"5\" rx=\"1\" fill=\"#100D0D\"></rect></svg>", "<img src=\"img/pl-wc.png\" alt=\"\" class=\"pv-img pv-wcimg\">", "<span class=\"em-pv big\"><i style=\"background:#100D0D;color:#fff;\">C</i><i style=\"background:#FFCF00;color:#100D0D;box-shadow:inset 0 0 0 1.5px #100D0D\">H</i><i style=\"background:#100D0D;color:#fff;\">A</i><i style=\"background:#FFCF00;color:#100D0D;box-shadow:inset 0 0 0 1.5px #100D0D\">N</i></span>", "<svg viewBox=\"0 0 120 84\" class=\"pv-ph\"><rect x=\"10\" y=\"10\" width=\"100\" height=\"66\" rx=\"8\" fill=\"#EFECE4\" stroke=\"#100D0D\" stroke-width=\"2\"></rect><path d=\"M10 62l24-18 18 12 22-16 36 26v2a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8z\" fill=\"#D9D6CE\"></path><circle cx=\"38\" cy=\"36\" r=\"9\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"1.6\"></circle><rect x=\"32\" y=\"30\" width=\"4\" height=\"4\" fill=\"#8F8A80\"></rect><rect x=\"32\" y=\"34\" width=\"4\" height=\"4\" fill=\"#BDB8AE\"></rect><rect x=\"32\" y=\"38\" width=\"4\" height=\"4\" fill=\"#8F8A80\"></rect><rect x=\"36\" y=\"30\" width=\"4\" height=\"4\" fill=\"#BDB8AE\"></rect><rect x=\"36\" y=\"34\" width=\"4\" height=\"4\" fill=\"#8F8A80\"></rect><rect x=\"36\" y=\"38\" width=\"4\" height=\"4\" fill=\"#BDB8AE\"></rect><rect x=\"40\" y=\"30\" width=\"4\" height=\"4\" fill=\"#8F8A80\"></rect><rect x=\"40\" y=\"34\" width=\"4\" height=\"4\" fill=\"#BDB8AE\"></rect><rect x=\"40\" y=\"38\" width=\"4\" height=\"4\" fill=\"#8F8A80\"></rect><path d=\"M29 58c2-7 16-7 18 0\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"1.6\"></path><circle cx=\"74\" cy=\"38\" r=\"8\" fill=\"#fff\" stroke=\"#100D0D\" stroke-width=\"1.6\"></circle><path d=\"M65 58c2-7 16-7 18 0\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"1.6\"></path><rect x=\"78\" y=\"14\" width=\"28\" height=\"13\" rx=\"6.5\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"1.4\"></rect><path d=\"M84 27l-3 5 7-5\" fill=\"#FFCF00\" stroke=\"#100D0D\" stroke-width=\"1.4\" stroke-linejoin=\"round\"></path><text x=\"92\" y=\"21\" font-size=\"7.5\" font-weight=\"900\" text-anchor=\"middle\" dominant-baseline=\"central\" fill=\"#100D0D\">왜?</text><path d=\"M4 13V4H13\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2.4\" stroke-linecap=\"round\"></path><path d=\"M116 13V4H107\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2.4\" stroke-linecap=\"round\"></path><path d=\"M4 71V80H13\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2.4\" stroke-linecap=\"round\"></path><path d=\"M116 71V80H107\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2.4\" stroke-linecap=\"round\"></path></svg>", "<span class=\"pv-pg\"><i style=\"background:#FFCF00;box-shadow:inset 0 0 0 1.5px #100D0D\"><svg viewBox=\"0 0 24 24\" width=\"26\" height=\"26\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"></path> <path d=\"M9 18h6\"></path> <path d=\"M10 22h4\"></path></svg></i><i class=\"sq\" style=\"background:#100D0D\"><svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"#FFCF00\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"></path> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\"></path> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"></path> <circle cx=\"9\" cy=\"7\" r=\"4\"></circle></svg></i><i class=\"ring\" style=\"border-color:#100D0D\"><svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"#100D0D\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719\"></path> <path d=\"M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5\"></path> <path d=\"M12 17h.01\"></path></svg></i></span>"];
  function plFit() {
    const pl = document.querySelector('.pl'), last = pl && pl.querySelector('.pl-code'); if (!pl || !last) return;
    pl.style.removeProperty('--pvh');
    const pv = pl.querySelector('.pl-c .pv'), nav = document.querySelector('.nav'), pad = parseFloat(getComputedStyle(pl).paddingBottom || 0);
    for (let k = 0; k < 4; k++) {
      const cur = pv.getBoundingClientRect().height;
      const nt = nav ? nav.getBoundingClientRect().top : innerHeight, floor = (nt > innerHeight / 2 ? nt : innerHeight) - pad;
      const d = floor - last.getBoundingClientRect().bottom; // 내용 기준 (안드로이드 100vh가 주소창만큼 길어 생기는 가짜 넘침은 무시)
      if (Math.abs(d) <= 3) break;
      pl.style.setProperty('--pvh', Math.max(40, Math.min(cur + d / 3, Math.max(210, pv.getBoundingClientRect().width * .8))) + 'px');
    }
  }
  function prelaunch(mode) {
    nav('design');
    const door = mode === 'door', lr = store.get('lastResult', null), lp = (lr && lr.params) || {}, carry = [lp.C, lp.A, lp.B].filter(Boolean).join(' · ');
    const BOOK = '『수업혁신사례연구대회 1등급 필승 전략』';
    const st = { 3: '거의 완성', 2: '다듬는 중', 1: '시험 중' };
    document.body.classList.add('on-pl');
    setTimeout(plFit, 0); setTimeout(plFit, 400); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => plFit()); $$('.pl img').forEach(im => { if (!im.complete) im.addEventListener('load', () => plFit(), { once: true }); }); if (!window._plFitOn) { window._plFitOn = 1; addEventListener('resize', () => { clearTimeout(window._plFitT); window._plFitT = setTimeout(plFit, 120); }); }
    view.innerHTML = `<div class="pl">
      <div class="pl-hero${door ? ' door' : ''}">${door ? `<div class="pl-dday"><small>책 부록 코드로</small><b>OPEN</b><span>2027. 3. 1.</span></div>` : `<div class="pl-dday"><small>공개까지</small><b>D-${dsDays()}</b><span>2027. 3. 1.</span></div>`}${door ? '<div class="pl-bkwrap"><img class="pl-bookc bk3d" src="img/book3d.webp?v=1" alt="책 표지"><div class="pl-slip"><div class="sl-h"><span class="sl-k"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="8" cy="12" r="4.2" fill="none" stroke="#100D0D" stroke-width="2.4"/><path d="M12 12h9M18 12v3.5M21 12v2.5" stroke="#100D0D" stroke-width="2.4" stroke-linecap="round"/></svg></span><b>책 코드</b><small>부록 8</small></div><div class="sl-c"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span>책에 적힌 7자리를 옆 칸에 넣어요 →</span></div></div>' : ''}<div class="pl-spread">${PL_SPREAD}</div><span class="pl-stamp${door ? ' open' : ''}">${door ? '공개' : '시험 중'}</span>
        <p class="pl-side">${door ? '책 부록의 코드를 넣으면 <br>바로 쓸 수 있어요.' : '공개일이 되면 이 화면이 <br>저절로 수업 설계 입구로 바뀌어요.'}</p></div>
      <div class="pl-card">
        <h2>수업 설계, <br>${door ? '<em>문을 열었어요</em>' : '곧 <em>문을 열어요</em>'}</h2>
        <p class="pl-lead">${door ? `책 <b>${BOOK}</b><br class="pl-br"> 부록의 코드로 열려요` : '테스터 선생님들이 먼저 써 보며 다듬고 있어요'}</p>
        <div class="pl-sec"><b>보고서 설계</b><span>순서대로 3단계</span></div>
        <div class="pl-flow">${PL_NAME.map((n, i) => `<div class="pl-c"><span class="pv">${PL_PV[i]}<span class="no">${i + 1}</span></span><b>${PL_LOCK}${n}</b></div>`).join('')}</div>
        <div class="pl-sec"><b>디자인 도구</b><span>자료 만들기 · 꾸미기 6가지</span></div>
        <div class="pl-grid6">${PL_TOOLS.map((n, i) => `<div class="pl-c"><span class="pv">${PL_PV[i + 3]}</span><b>${PL_LOCK}${n}</b></div>`).join('')}</div>
        ${door ? `<div class="pl-hook pl-door"><div class="hk"><b>책 코드 넣기</b><small>코드는 책 부록 8에 있어요 · 한 번 넣으면 이 기기에서 계속 써요</small></div>
          <div class="pl-in"><input class="inp" id="ds-code" data-dscode autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="책 코드 (영문·숫자 7자리)" aria-label="책 코드"><button class="btn" type="button" data-act="ds-enter">입장</button></div><div class="cerr" id="ds-err"></div>
          ${carry ? `<p class="pl-carry">분석한 주제가 그대로 이어져요 · <b>${esc(carry)}</b></p>` : ''}</div>` : `<div class="pl-hook"><b class="hk2">공개 소식은 블로그·인스타에서 가장 먼저 전해요</b>
          <div class="pl-sns"><a href="https://blog.naver.com/ssattosam" target="_blank" rel="noopener"><span class="ic ic-bl sm" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H13l-3.5 3.6V16h-3A2.5 2.5 0 0 1 4 13.5z" fill="#fff"/><text x="12" y="12.9" text-anchor="middle" font-size="7.2" font-weight="900" fill="#03A94E" font-family="Arial,sans-serif">blog</text></svg></span><span><b>네이버 블로그</b><small>이웃추가</small></span></a><a href="https://www.instagram.com/ssattosam/" target="_blank" rel="noopener"><span class="ic ic-ig sm" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="#fff" stroke="none"/></svg></span><span><b>인스타그램</b><small>@ssattosam</small></span></a></div></div>
        ${door ? `<div class="pl-code"></div>` : `<div class="pl-code"><button type="button" class="pl-tl" data-act="pl-tester" aria-expanded="false">테스터 코드가 있나요?</button>
          <div id="pl-tbox" hidden><div class="row"><input class="inp" id="ds-code" data-dscode autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="테스터 코드" aria-label="테스터 코드"><button class="btn" style="width:auto;padding:0 22px" type="button" data-act="ds-enter">입장</button></div><div class="cerr" id="ds-err"></div></div></div>`}`}
      </div></div>`;
  }
  async function designDoor() {
    nav('design');
    view.innerHTML = loading(3);
    let html = null;
    try {
      const r = await api('door');
      if (r && r.open) return prelaunch('door');
      if (r && r.open && r.key) {
        const pkg = await (await fetch('data/door.json?t=' + Math.floor(Date.now() / 6e5), { cache: 'no-cache' })).json();
        const key = await crypto.subtle.importKey('raw', b64d(r.key), 'AES-GCM', false, ['decrypt']);
        const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(pkg.iv) }, key, b64d(pkg.ct));
        html = pkg.z ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(buf);
      }
    } catch (_) { html = null; }
    if (!html) return prelaunch();
    view.innerHTML = html;
  }
  // 화면 코드는 책 코드로 잠가 data/ds.json에 둠 → 맞는 코드로만 풀려요
  const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function dsPkg() { const r = await fetch('data/ds.json?t=' + Math.floor(Date.now() / 6e5), { cache: 'no-cache' }); if (!r.ok) throw { msg: '수업 설계를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.' }; return r.json(); }
  async function dsUnlock(code, pkg) {
    if (!window.crypto || !crypto.subtle) throw { msg: '이 브라우저에서는 수업 설계를 열 수 없어요. 크롬·사파리 최신판에서 열어 주세요.' };
    const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(code).replace(/\s+/g, '').toUpperCase()), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64d(pkg.salt), iterations: pkg.it, hash: 'SHA-256' }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    let buf;
    try { buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(pkg.iv) }, key, b64d(pkg.ct)); } catch (_) { throw { msg: '코드가 맞지 않아요. 책 부록 장의 코드를 확인해 주세요.', code: 'BADCODE' }; }
    if (pkg.z) { if (!window.DecompressionStream) throw { msg: '이 브라우저에서는 수업 설계를 열 수 없어요. 크롬·사파리 최신판에서 열어 주세요.' }; return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
    return new TextDecoder().decode(buf);
  }
  function dsBundle() { return store.get('dsBundle', null); }
  function dsCtx() {
    return { store, toast, sheet, closeSheet, esc, nav, api, view, leave: () => { store.del('dsCode'); store.del('dsBundle'); route(); } };
  }
  function dsMount(b) {
    try {
      if (!window.SattoDesign || window.SattoDesign.ver !== b.ver) { delete window.SattoDesign; (new Function(b.js))(); }
      window.SattoDesign.mount(dsCtx());
      return true;
    } catch (e) { console.error(e); return false; }
  }
  async function design() {
    nav('design');
    const code = store.get('dsCode', null), cached = dsBundle();
    if (code) {
      if (cached && dsMount(cached)) { dsRefresh(code, cached); return; }
      view.innerHTML = loading(3);
      try { const pkg = await dsPkg(); const js = await dsUnlock(code, pkg); const b = { ver: pkg.v, js: js }; store.set('dsBundle', b); if (dsMount(b)) return; }
      catch (e) { if (e.code === 'BADCODE') { store.del('dsCode'); store.del('dsBundle'); } else { view.innerHTML = errBox(e.msg || '수업 설계를 불러오지 못했어요.', 'reload'); return; } }
    }
    if (Date.now() < DS_OPEN) return prelaunch();
    return designDoor();
  }
  // 새 판이 올라왔으면 받아 두고, 다음에 열 때 바뀌어요
  async function dsRefresh(code, cached) {
    try { const pkg = await dsPkg(); if (pkg.v === cached.ver) return; const js = await dsUnlock(code, pkg); store.set('dsBundle', { ver: pkg.v, js: js }); }
    catch (e) { if (e.code === 'BADCODE') { store.del('dsCode'); store.del('dsBundle'); } }
  }
  // 책 코드는 코드 입장·설계실 어디에 넣어도 둘 다 열려요 (맞는 코드일 때만 조용히 열림)
  async function dsTry(code) {
    try { const pkg = await dsPkg(), js = await dsUnlock(code, pkg); store.set('dsCode', code.replace(/\s+/g, '').toUpperCase()); store.set('dsBundle', { ver: pkg.v, js: js }); } catch (_) {}
  }
  async function enterTry(code) {
    if (validCred()) return;
    try { const dev = store.get('dev', null); let r = null; if (dev) { try { r = await api('restore', { id: dev }); } catch (_) { r = null; } } if (!r || !r.id) r = await api('enter', { code: code }); if (r && r.id) { S.id = r.id; store.set('id', r.id); store.set('dev', r.id); loadMe(); } } catch (_) {}
  }
  async function dsEnter() {
    const inp = $('#ds-code'), err = $('#ds-err'), code = inp ? inp.value.trim() : '';
    if (!code) { inp && inp.focus(); return; }
    if (S.dsBusy) return; S.dsBusy = true;
    const btn = $('[data-act=ds-enter]'); if (btn) btn.disabled = true;
    try {
      if (S.dsTries > 8 && Date.now() - S.dsT0 < 6e5) throw { msg: '잠시 뒤에 다시 넣어 주세요.' };
      if (!S.dsT0 || Date.now() - S.dsT0 > 6e5) { S.dsT0 = Date.now(); S.dsTries = 0; } S.dsTries++;
      const pkg = await dsPkg(), js = await dsUnlock(code, pkg), b = { ver: pkg.v, js: js };
      store.set('dsCode', code.replace(/\s+/g, '').toUpperCase()); store.set('dsBundle', b); enterTry(code);
      if (!dsMount(b)) throw { msg: '수업 설계를 여는 중에 문제가 생겼어요. 잠시 뒤 다시 해 주세요.' };
    } catch (e) {
      if (err) err.innerHTML = `<div class="err">${esc(e.msg || '잠시 뒤 다시 해 주세요.')}</div>`;
      const row = inp && inp.closest('.row'); if (row) { row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); }
    } finally { S.dsBusy = false; const b2 = $('[data-act=ds-enter]'); if (b2) b2.disabled = false; }
  }

  // ---------- 자료실 (책 부록 PDF) ----------
  // 파일은 책 코드로 잠가 data/ax/*.bin 에 둠 → 맞는 코드로만 풀려요 (수업 설계와 같은 코드)
  const AX_ICON = {
    plan: '<rect x="7" y="8" width="26" height="5" fill="#100D0D"/><rect x="7" y="16" width="8" height="18" fill="#FFCF00" stroke="#100D0D" stroke-width="1.2"/><rect x="16" y="16" width="8" height="18" fill="#fff" stroke="#100D0D" stroke-width="1.2"/><rect x="25" y="16" width="8" height="18" fill="#fff" stroke="#100D0D" stroke-width="1.2"/>',
    log: '<rect x="7" y="9" width="26" height="4" fill="#100D0D"/><path d="M7 17h26M7 22h26M7 27h26M7 32h18" stroke="#BDB8AE" stroke-width="2"/>',
    video: '<rect x="7" y="9" width="26" height="16" rx="2" fill="#100D0D"/><path d="M17 13v8l7-4z" fill="#FFCF00"/><path d="M7 29h26M7 33h16" stroke="#BDB8AE" stroke-width="2"/>',
    idea: '<rect x="7" y="8" width="12" height="9" rx="2" fill="#100D0D"/><rect x="21" y="8" width="12" height="9" rx="2" fill="#FFCF00" stroke="#100D0D" stroke-width="1.2"/><rect x="7" y="20" width="12" height="9" rx="2" fill="#FFCF00" stroke="#100D0D" stroke-width="1.2"/><rect x="21" y="20" width="12" height="9" rx="2" fill="#100D0D"/><path d="M7 33h26" stroke="#BDB8AE" stroke-width="2"/>',
    type: '<rect x="7" y="8" width="7" height="7" fill="#100D0D"/><rect x="16.5" y="8" width="7" height="7" fill="#FFCF00" stroke="#100D0D" stroke-width="1"/><rect x="26" y="8" width="7" height="7" fill="#100D0D"/><rect x="7" y="17.5" width="7" height="7" fill="#FFCF00" stroke="#100D0D" stroke-width="1"/><rect x="16.5" y="17.5" width="7" height="7" fill="#100D0D"/><rect x="26" y="17.5" width="7" height="7" fill="#FFCF00" stroke="#100D0D" stroke-width="1"/><rect x="7" y="27" width="7" height="7" fill="#100D0D"/><rect x="16.5" y="27" width="7" height="7" fill="#FFCF00" stroke="#100D0D" stroke-width="1"/><rect x="26" y="27" width="7" height="7" fill="#D9D6CE"/>'
  };
  const AX_DL = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  const AX_LOCK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" fill="#100D0D"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#100D0D" stroke-width="2.4"/><circle cx="12" cy="15.5" r="1.6" fill="#FFCF00"/></svg>';
  const axThumb = k => `<svg class="ax-th" viewBox="0 0 40 42" aria-hidden="true"><rect x="2" y="2" width="36" height="38" rx="4" fill="#fff" stroke="#100D0D" stroke-width="1.8"/>${AX_ICON[k] || AX_ICON.log}</svg>`;
  async function axPkg() { if (S.axPkg) return S.axPkg; const r = await fetch('data/ax.json?t=' + Math.floor(Date.now() / 6e5), { cache: 'no-cache' }); if (!r.ok) throw { msg: '자료실을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.' }; S.axPkg = await r.json(); return S.axPkg; }
  async function axKey(code, pkg) {
    const c = String(code || '').replace(/\s+/g, '').toUpperCase();
    if (S.axKeyFor === c && S.axKey) return S.axKey;
    if (!window.crypto || !crypto.subtle) throw { msg: '이 브라우저에서는 자료를 받을 수 없어요. 크롬·사파리 최신판에서 열어 주세요.' };
    const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64d(pkg.salt), iterations: pkg.it, hash: 'SHA-256' }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const chk = b64d(pkg.chk);
    try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: chk.slice(0, 12) }, key, chk.slice(12)); } catch (_) { throw { msg: '코드가 맞지 않아요. 책 부록 8의 코드를 확인해 주세요.', code: 'BADCODE' }; }
    S.axKey = key; S.axKeyFor = c; return key;
  }
  function axCode() { return store.get('axCode', null) || store.get('dsCode', null); }
  async function axOpenCode() {
    const pkg = await axPkg();
    for (const c of [store.get('axCode', null), store.get('dsCode', null)]) { if (!c) continue; try { await axKey(c, pkg); return c; } catch (e) { if (e.code !== 'BADCODE') throw e; } }
    return null;
  }
  async function library() {
    nav('lib');
    view.innerHTML = loading(3);
    let pkg, open = null;
    try { pkg = await axPkg(); open = await axOpenCode(); } catch (e) { view.innerHTML = errBox(e.msg || '자료실을 불러오지 못했어요.', 'reload'); return; }
    if (location.hash.replace(/^#\/?/, '').split('?')[0] !== 'lib') return;
    document.body.classList.add('on-ax');
    const rows = pkg.files.map(f => {
      const btns = open ? `<span class="ax-dl"><button type="button" class="h" data-act="ax-get" data-b="${esc(f.pdf.b)}" data-n="${esc(f.pdf.n)}">${AX_DL}PDF</button>${f.ex ? `<button type="button" class="ex" data-act="ax-get" data-b="${esc(f.ex.b)}" data-n="${esc(f.ex.n)}">${AX_DL}작성 예시</button>` : ''}</span>` : '';
      return `<li>${axThumb(f.k)}<div class="t"><b><span class="no">부록 ${esc(f.no)}</span>${esc(f.t)}</b><small>${esc(f.d)}</small>${btns}</div>${open ? '' : `<span class="lk">${AX_LOCK}</span>`}</li>`;
    }).join('');
    view.innerHTML = `<div class="ax${open ? '' : ' locked'}">
      <div class="ax-h"><img src="img/book.jpg?v=3" alt="" width="34" height="46"><div><h2>자료실</h2><p>『수업혁신사례연구대회 1등급 필승 전략』 부록 파일을 받아요</p></div></div>
      ${open ? `<div class="ax-no"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="#C3121B" stroke-width="2.4"/><path d="M5.5 5.5l13 13" stroke="#C3121B" stroke-width="2.4"/></svg><p><b>공유 금지</b> 책 구입자 전용 자료예요. 올리거나 전달하지 마세요.</p></div>
      <div class="ax-ok"><i aria-hidden="true">✓</i>책 코드로 열렸어요 · 모두 PDF로 받아요</div>` : ''}
      <ul class="ax-list">${rows}</ul>
      ${open ? `<button type="button" class="ax-all" data-act="ax-all">${AX_DL} ${pkg.files.length === 5 ? '다섯 가지' : '모두'} 한꺼번에 받기 (zip)</button>`
        : `<div class="ax-door"><b>책 코드 넣기</b><small>책 부록 8의 코드 · 수업 설계를 연 기기는 넣지 않아도 돼요</small>
        <div class="row ax-in"><input class="inp" id="ax-code" data-axcode autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="책 코드 (영문·숫자 7자리)" aria-label="책 코드"><button class="btn" type="button" data-act="ax-enter">열기</button></div><div class="cerr" id="ax-err"></div></div>`}
    </div>`;
    axFit(); setTimeout(axFit, 300); if (document.fonts && document.fonts.ready) document.fonts.ready.then(axFit);
    if (!window._axFitOn) { window._axFitOn = 1; addEventListener('resize', () => { clearTimeout(window._axFitT); window._axFitT = setTimeout(axFit, 120); }); }
  }
  // 아래 메뉴 바로 위까지 꽉 차게: 그림 크기를 키우거나 줄여 맞춰요
  function axFit() {
    const ax = $('.ax'), last = ax && (ax.querySelector('.ax-all') || ax.querySelector('.ax-door')); if (!ax || !last) return;
    const nv = $('.nav'), nt = nv ? nv.getBoundingClientRect().top : innerHeight, floor = (nt > innerHeight / 2 ? nt : innerHeight) - 12;
    let w = 32; const set = () => ax.style.setProperty('--tw', w + 'px'); set();
    const max = Math.min(96, ax.getBoundingClientRect().width * .22);
    for (let k = 0; k < 80 && w < max; k++) { const d = floor - last.getBoundingClientRect().bottom; if (d < 3) break; w = Math.min(max, w + Math.max(.5, Math.min(4, d / 12))); set(); }
    while (floor - last.getBoundingClientRect().bottom < 0 && w > 32) { w -= .5; set(); }
  }
  async function axEnter() {
    const inp = $('#ax-code'), err = $('#ax-err'), code = inp ? inp.value.replace(/\s+/g, '').toUpperCase() : '';
    if (!code) { inp && inp.focus(); return; }
    if (S.axBusy) return; S.axBusy = true;
    const btn = $('[data-act=ax-enter]'); if (btn) btn.disabled = true;
    try {
      if (S.axTries > 8 && Date.now() - S.axT0 < 6e5) throw { msg: '잠시 뒤에 다시 넣어 주세요.' };
      if (!S.axT0 || Date.now() - S.axT0 > 6e5) { S.axT0 = Date.now(); S.axTries = 0; } S.axTries++;
      await axKey(code, await axPkg());
      store.set('axCode', code); dsTry(code); enterTry(code);
      library();
    } catch (e) {
      if (err) err.innerHTML = `<div class="err">${esc(e.msg || '잠시 뒤 다시 해 주세요.')}</div>`;
      const row = inp && inp.closest('.row'); if (row) { row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); }
    } finally { S.axBusy = false; const b2 = $('[data-act=ax-enter]'); if (b2) b2.disabled = false; }
  }
  async function axFile(b) {
    const pkg = await axPkg(), key = await axKey(axCode(), pkg);
    const r = await fetch('data/ax/' + b + '?v=' + pkg.v); if (!r.ok) throw { msg: '파일을 받지 못했어요. 인터넷 연결을 확인해 주세요.' };
    const u = new Uint8Array(await r.arrayBuffer());
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)));
  }
  function axSave(bytes, name, type) {
    const url = URL.createObjectURL(new Blob([bytes], { type: type }));
    const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
    setTimeout(() => URL.revokeObjectURL(url), 6e4);
  }
  async function axGet(el) {
    if (el.disabled) return; const old = el.innerHTML; el.disabled = true; el.classList.add('busy'); el.innerHTML = '받는 중…';
    try { axSave(await axFile(el.dataset.b), el.dataset.n, 'application/pdf'); }
    catch (e) { toast(e.msg || '파일을 받지 못했어요. 잠시 뒤 다시 해 주세요.'); if (e.code === 'BADCODE') { store.del('axCode'); library(); return; } }
    finally { el.disabled = false; el.classList.remove('busy'); el.innerHTML = old; }
  }
  // 압축 없이 묶는 zip (PDF는 이미 압축돼 있어요)
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    for (const f of files) {
      const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, sz, true); h.setUint32(22, sz, true); h.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(h.buffer), nm, f.data);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      cen.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + sz;
    }
    const cl = cen.reduce((s, p) => s + p.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  }
  async function axAll(el) {
    if (el.disabled) return; const old = el.innerHTML; el.disabled = true;
    try {
      const pkg = await axPkg(), list = []; pkg.files.forEach(f => { list.push(f.pdf); if (f.ex) list.push(f.ex); });
      const out = [];
      for (let i = 0; i < list.length; i++) { el.innerHTML = `받는 중… ${i + 1}/${list.length}`; out.push({ name: list[i].n, data: await axFile(list[i].b) }); }
      axSave(zipStore(out), pkg.zip || '사또샘_책부록.zip', 'application/zip');
    } catch (e) { toast(e.msg || '파일을 받지 못했어요. 잠시 뒤 다시 해 주세요.'); }
    finally { el.disabled = false; el.innerHTML = old; }
  }

  // ---------- 용량 줄이기 (PDF·사진을 이 기기 안에서만) ----------
  // 서버로 보내지 않아요. 사진은 캔버스로 다시 압축, PDF는 pdf.js로 쪽마다 그림으로 바꿔 다시 묶어요.
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
  const SH_ICON = '<svg viewBox="0 0 40 42" aria-hidden="true"><rect x="2" y="2" width="36" height="38" rx="4" fill="#fff" stroke="#100D0D" stroke-width="1.8"/><rect x="13" y="14" width="14" height="14" rx="2" fill="#FFCF00" stroke="#100D0D" stroke-width="1.6"/><path d="M7 8l5 5M12 8.5V13H7.5M33 8l-5 5M28 8.5V13h4.5M7 34l5-5M12 33.5V29H7.5M33 34l-5-5M28 33.5V29h4.5" fill="none" stroke="#100D0D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SH_SAFE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" fill="#FFCF00" stroke="#100D0D" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="#100D0D" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const shMB = b => b >= 1048576 ? (b / 1048576).toFixed(b >= 104857600 ? 0 : 1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB';
  function shState() { if (!S.sh) S.sh = { mode: 'pdf', mb: store.get('shMb', 5), kb: store.get('shKb', 500), st: 'pick' }; return S.sh; }
  function shrink() {
    nav('shrink');
    const s = shState();
    if (s.st === 'work') return shWorkView();
    if (s.st === 'done') return shDoneView();
    const pdf = s.mode === 'pdf';
    const tg = pdf
      ? [3, 5, 10, 20].map(v => `<button type="button" class="chip s${s.mb === v ? ' on' : ''}" data-sh="mb" data-v="${v}">${v}MB</button>`).join('')
      : [300, 500, 1000].map(v => `<button type="button" class="chip s${s.kb === v ? ' on' : ''}" data-sh="kb" data-v="${v}">${v >= 1000 ? '1MB' : v + 'KB'}</button>`).join('');
    view.innerHTML = `<div class="sh${validCred() ? ' sh-pick' : ''}">
      <div class="ax-h sh-hd">${SH_ICON}<div><h2>PDF·사진 용량 줄이기</h2><p>보고서 PDF와 사진을 제출 용량에 맞춰 줄여요</p></div></div>
      ${validCred() ? '' : '<div class="veil sh-veil"><div class="veil-in">'}<div class="sh-safe">${SH_SAFE}<p><b>파일은 이 기기 밖으로 나가지 않아요.</b> 어디에도 올리지 않고 지금 쓰는 기기 안에서만 줄여요.</p></div>
      <div class="seg sh-seg" role="tablist"><button type="button" role="tab" aria-selected="${pdf}" class="${pdf ? 'on' : ''}" data-sh="mode" data-v="pdf">PDF 줄이기</button><button type="button" role="tab" aria-selected="${!pdf}" class="${pdf ? '' : 'on'}" data-sh="mode" data-v="img">사진 줄이기</button></div>
      <div class="sh-step s1"><span class="sh-n">1</span><b>${pdf ? '목표 용량' : '사진 한 장 크기'}</b><small>${pdf ? '대회 공문에 적힌 제출 용량보다 작게 골라요' : '보고서에 넣을 사진은 500KB면 또렷해요'}</small></div>
      <div class="sh-chips ${pdf ? 'c5' : 'c3'}">${tg}${pdf ? `<label class="sh-own${[3, 5, 10, 20].indexOf(s.mb) < 0 ? ' on' : ''}"><input type="number" inputmode="decimal" min="0.5" step="0.5" data-sh="own" value="${[3, 5, 10, 20].indexOf(s.mb) < 0 ? s.mb : ''}" placeholder="직접" aria-label="목표 용량 직접 넣기">MB</label>` : ''}</div>
      <div class="sh-step s2"><span class="sh-n">2</span><b>${pdf ? 'PDF 고르기' : '사진 고르기'}</b><small>${pdf ? '고르면 바로 줄이기 시작해요' : '여러 장을 한꺼번에 골라도 돼요'}</small></div>
      <label class="sh-drop" id="sh-drop"><input type="file" id="sh-file" ${pdf ? 'accept="application/pdf,.pdf"' : 'accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png" multiple'} hidden>
        <span class="sh-btn">${pdf ? 'PDF 파일 고르기' : '사진 고르기'}</span><small class="sh-pc">또는 파일을 여기로 끌어 놓아요</small></label>
      ${pdf ? `<p class="sh-note"><b>알아 두세요</b> 쪽마다 그림으로 바꿔 줄이기 때문에 줄인 PDF에서는 글자 복사·검색이 안 돼요. 보이는 모습은 그대로예요. 원본은 따로 꼭 보관해 주세요.</p>`
        : `<p class="sh-note"><b>알아 두세요</b> 사진은 JPG로 바꿔 줄여요. 이미 작은 사진은 그대로 두고, 폰 사진의 방향도 그대로 지켜요.</p>`}
      ${validCred() ? '' : `</div><div class="veil-over">${gateCard('코드로 입장하면 바로 줄일 수 있어요', 'PDF·사진 모두 횟수 제한 없이 줄여요.', 'sh')}</div></div>`}
    </div>`;
    if (validCred()) shBind();
  }
  function shBind() {
    const s = shState(), inp = $('#sh-file'), drop = $('#sh-drop');
    view.querySelectorAll('[data-sh]').forEach(b => {
      if (b.tagName === 'INPUT') { b.addEventListener('change', () => { const v = parseFloat(b.value); if (v > 0) { s.mb = Math.round(v * 10) / 10; store.set('shMb', s.mb); shrink(); } }); return; }
      b.addEventListener('click', () => {
        const k = b.dataset.sh, v = b.dataset.v;
        if (k === 'mode') s.mode = v; if (k === 'mb') { s.mb = +v; store.set('shMb', s.mb); } if (k === 'kb') { s.kb = +v; store.set('shKb', s.kb); }
        shrink();
      });
    });
    if (inp) inp.addEventListener('change', () => { if (inp.files && inp.files.length) shStart([...inp.files]); });
    if (drop) {
      ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
      ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
      drop.addEventListener('drop', e => { const f = [...(e.dataTransfer && e.dataTransfer.files || [])]; if (f.length) shStart(f); });
    }
  }
  async function shStart(files) {
    const s = shState();
    if (s.mode === 'pdf') files = files.filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)).slice(0, 1);
    else files = files.filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
    if (!files.length) { toast(s.mode === 'pdf' ? 'PDF 파일을 골라 주세요.' : '사진 파일을 골라 주세요.'); return; }
    (s.live || []).forEach(u => URL.revokeObjectURL(u));
    s.st = 'work'; s.files = files; s.done = 0; s.total = 1; s.msg = '준비하는 중'; s.res = null; s.cancel = false; s.live = [];
    shWorkView();
    try { s.res = s.mode === 'pdf' ? await shPdf(files[0], s) : await shImgs(files, s); s.st = 'done'; }
    catch (e) { console.error(e); s.st = 'pick'; if (!s.cancel) toast(e.msg || '줄이지 못했어요. 다른 파일로 해 보세요.'); }
    if (location.hash.replace(/^#\/?/, '').split('?')[0] === 'shrink') shrink();
  }
  function shWorkView() {
    const s = shState(), f = s.files[0], n = s.files.length;
    view.innerHTML = `<div class="sh"><div class="ax-h sh-hd">${SH_ICON}<div><h2>줄이는 중이에요</h2><p>${esc(n > 1 ? `사진 ${n}장` : f.name)} · 원래 ${shMB(s.files.reduce((a, x) => a + x.size, 0))}</p></div></div>
      <div class="sh-work"><div class="sh-bar"><i id="sh-bar" style="width:${Math.round(s.done / s.total * 100)}%"></i></div><p id="sh-msg">${esc(s.msg)}</p>
      <small>이 화면을 닫거나 다른 메뉴로 가면 멈춰요</small><div class="sh-live" id="sh-live">${(s.live || []).map(u => `<img src="${u}" alt="">`).join('')}</div><button type="button" class="btn line sh-stop" id="sh-stop">그만두기</button></div></div>`;
    $('#sh-stop').addEventListener('click', () => { s.cancel = true; s.st = 'pick'; shrink(); });
  }
  function shTick(s, done, total, msg) {
    s.done = done; s.total = total; s.msg = msg;
    const b = $('#sh-bar'), m = $('#sh-msg'); if (b) b.style.width = Math.round(done / total * 100) + '%'; if (m) m.textContent = msg;
    if (s.cancel) throw { msg: '그만뒀어요.' };
  }
  function shLive(s, blob) { const u = URL.createObjectURL(blob); s.live.push(u); const g = $('#sh-live'); if (g) { const im = new Image(); im.src = u; im.alt = ''; g.appendChild(im); } }
  const shBlob = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
  const shYield = () => new Promise(r => setTimeout(r, 0));
  // ----- 사진 -----
  async function shLoadImg(file) {
    const url = URL.createObjectURL(file);
    try { const im = new Image(); im.src = url; await im.decode(); return im; }
    catch (_) { throw { msg: /heic/i.test(file.name) ? '아이폰 HEIC 사진은 이 브라우저에서 열 수 없어요. 사진 앱에서 JPG로 보내거나 사파리에서 해 주세요.' : `${file.name}을(를) 열지 못했어요.` }; }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  async function shOneImg(file, kb) {
    const goal = kb * 1024;
    if (/jpe?g$/i.test(file.type) && file.size <= goal) return { name: file.name, before: file.size, blob: file, same: true };
    const im = await shLoadImg(file);
    let side = Math.min(2400, Math.max(im.naturalWidth, im.naturalHeight)), best = null;
    for (let t = 0; t < 6 && !best; t++) {
      const k = side / Math.max(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
      let lo = .45, hi = .92, got = null;
      for (let i = 0; i < 6; i++) { const q = (lo + hi) / 2, b = await shBlob(c, q); if (b.size <= goal) { got = b; lo = q; } else hi = q; }
      if (!got) { const b = await shBlob(c, .45); if (b.size <= goal) got = b; }
      best = got; c.width = c.height = 0; side = Math.round(side * .8);
    }
    if (!best) throw { msg: '사진을 그만큼 작게 줄이지 못했어요. 크기를 한 단계 크게 골라 주세요.' };
    return { name: file.name.replace(/\.[^.]+$/, '') + '_줄임.jpg', before: file.size, blob: best, w: im.naturalWidth, h: im.naturalHeight };
  }
  async function shImgs(files, s) {
    const out = [];
    for (let i = 0; i < files.length; i++) { shTick(s, i, files.length, `사진 ${i + 1} / ${files.length}장 줄이는 중`); const r = await shOneImg(files[i], s.kb); out.push(r); shLive(s, r.blob); await shYield(); }
    shTick(s, files.length, files.length, '다 됐어요');
    return { kind: 'img', items: out, before: out.reduce((a, x) => a + x.before, 0), after: out.reduce((a, x) => a + x.blob.size, 0) };
  }
  // ----- PDF -----
  async function shPdfLib() {
    if (window._pdfjs) return window._pdfjs;
    try { const m = await import(PDFJS + 'legacy/build/pdf.min.mjs'); m.GlobalWorkerOptions.workerSrc = PDFJS + 'legacy/build/pdf.worker.min.mjs'; window._pdfjs = m; return m; }
    catch (_) { throw { msg: 'PDF 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.' }; }
  }
  // 쪽 그림 품질 사다리: 위에서부터 목표에 맞는 첫 단계를 써요 (dpi, jpg 품질). 96dpi 밑으로는 글자가 뭉개져서 내려가지 않아요
  const SH_LAD = [[150, .82], [150, .72], [144, .62], [132, .56], [120, .5], [110, .45], [100, .4], [96, .34]];
  async function shRender(doc, no, dpi, q) {
    const pg = await doc.getPage(no), v1 = pg.getViewport({ scale: 1 });
    let sc = dpi / 72; const big = Math.max(v1.width, v1.height) * sc; if (big > 2600) sc *= 2600 / big;
    const vp = pg.getViewport({ scale: sc }), c = document.createElement('canvas');
    c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: g, viewport: vp }).promise; pg.cleanup();
    const b = await shBlob(c, q), r = { w: v1.width, h: v1.height, jw: c.width, jh: c.height, blob: b };
    c.width = c.height = 0; return r;
  }
  async function shPdf(file, s) {
    const lib = await shPdfLib(), goal = s.mb * 1048576 * .97;
    shTick(s, 0, 1, 'PDF를 여는 중');
    let doc; try { doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/', isEvalSupported: false }).promise; }
    catch (e) { throw { msg: e && e.name === 'PasswordException' ? '암호가 걸린 PDF는 줄일 수 없어요.' : 'PDF를 열지 못했어요. 파일이 깨졌는지 확인해 주세요.' }; }
    const n = doc.numPages;
    // 몇 쪽만 먼저 그려 보고 시작 단계를 골라요
    const smp = [...new Set([1, Math.ceil(n / 2), n])];
    shTick(s, 0, n, '알맞은 화질을 찾는 중');
    let per = 0; for (const p of smp) per += (await shRender(doc, p, 150, .82)).blob.size; per /= smp.length;
    const est = i => per * n * Math.pow(SH_LAD[i][0] / 150, 2) * Math.pow(SH_LAD[i][1] / .82, 1.6) + 2000 * n;
    let step = 0; while (step < SH_LAD.length - 1 && est(step) > goal * .92) step++;
    let pages, size;
    for (let tr = 0; tr < 4; tr++) {
      pages = []; size = 0;
      for (let p = 1; p <= n; p++) { shTick(s, p - 1, n, `${p} / ${n}쪽 줄이는 중`); const r = await shRender(doc, p, SH_LAD[step][0], SH_LAD[step][1]); pages.push(r); size += r.blob.size; if (tr === 0) shLive(s, r.blob); }
      if (size + 600 * n <= goal || step === SH_LAD.length - 1) break;
      step = Math.min(SH_LAD.length - 1, step + (size > goal * 1.3 ? 3 : 2)); shTick(s, 0, n, '조금 더 줄여 다시 묶는 중');
    }
    shTick(s, n, n, 'PDF로 묶는 중');
    const out = await shJpgPdf(pages); doc.destroy();
    return { kind: 'pdf', name: file.name.replace(/\.pdf$/i, '') + '_줄임.pdf', before: file.size, after: out.size, blob: out, pages: pages.map(p => p.blob), n: n, dpi: SH_LAD[step][0], goal: s.mb, fit: out.size <= s.mb * 1048576 };
  }
  // 쪽 그림(JPG)만으로 PDF 만들기
  async function shJpgPdf(pages) {
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const put = x => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
    const obj = (i, body) => { offs[i] = len; put(i + ' 0 obj\n' + body + '\nendobj\n'); };
    const f2 = x => (Math.round(x * 100) / 100).toString();
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Kids [${pages.map((_, k) => (3 + k * 3) + ' 0 R').join(' ')}] /Count ${pages.length} >>`);
    for (let k = 0; k < pages.length; k++) {
      const p = pages[k], a = 3 + k * 3, w = f2(p.w), h = f2(p.h), cs = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
      obj(a, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${a + 2} 0 R >> >> /Contents ${a + 1} 0 R >>`);
      obj(a + 1, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
      const jpg = new Uint8Array(await p.blob.arrayBuffer());
      offs[a + 2] = len; put(`${a + 2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.jw} /Height ${p.jh} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); put(jpg); put('\nendstream\nendobj\n');
    }
    const cnt = 3 + pages.length * 3, x0 = len;
    let xr = `xref\n0 ${cnt}\n0000000000 65535 f \n`; for (let i = 1; i < cnt; i++) xr += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    put(xr + `trailer\n<< /Size ${cnt} /Root 1 0 R >>\nstartxref\n${x0}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  // ----- 결과 -----
  function shDoneView() {
    const s = shState(), r = s.res, cut = Math.max(0, Math.round((1 - r.after / r.before) * 100)), wAfter = Math.max(3, Math.round(r.after / r.before * 100));
    const urls = (S.shUrls || []); urls.forEach(u => URL.revokeObjectURL(u)); S.shUrls = [];
    const U = b => { const u = URL.createObjectURL(b); S.shUrls.push(u); return u; };
    const head = r.kind === 'pdf'
      ? (r.fit ? `<span class="sh-pass">✓ 목표 ${r.goal}MB 안에 들어왔어요</span>` : `<span class="sh-fail">목표 ${r.goal}MB까지는 못 줄였어요</span>`)
      : `<span class="sh-pass">✓ 사진 ${r.items.length}장 모두 ${s.kb >= 1000 ? '1MB' : s.kb + 'KB'} 이하예요</span>`;
    const body = r.kind === 'pdf'
      ? `<div class="sh-pv-h"><b>줄인 PDF 미리 보기</b><small>쪽을 누르면 크게 봐요 · 글자가 또렷한지 확인해 주세요</small></div>
        <div class="sh-pv">${r.pages.map((b, i) => `<button type="button" data-shpv="${i}"><img src="${U(b)}" alt="${i + 1}쪽" loading="lazy"><span>${i + 1}</span></button>`).join('')}</div>
        ${r.fit ? '' : `<p class="sh-note warn"><b>이렇게 해 보세요</b> 글자가 뭉개지지 않는 데까지만 줄였어요. 보고서를 두세 개로 나눠 줄이거나, 한글에서 사진을 줄여 넣은 뒤 다시 PDF로 저장해 주세요.</p>`}
        <button type="button" class="btn yellow sh-get" data-shget="pdf">줄인 PDF 받기 · ${shMB(r.after)}</button>`
      : `<ul class="sh-list">${r.items.map((x, i) => `<li><img src="${U(x.blob)}" alt=""><div><b>${esc(x.name)}</b><small>${x.same ? `원래 ${shMB(x.before)} · 이미 작아서 그대로 둬요` : `<s>${shMB(x.before)}</s> → <em>${shMB(x.blob.size)}</em>`}</small></div><button type="button" class="sh-one" data-shget="${i}" aria-label="${esc(x.name)} 받기">받기</button></li>`).join('')}</ul>
        <button type="button" class="btn yellow sh-get" data-shget="all">${r.items.length > 1 ? `사진 ${r.items.length}장 한꺼번에 받기 (zip)` : '줄인 사진 받기'} · ${shMB(r.after)}</button>`;
    view.innerHTML = `<div class="sh${validCred() ? ' sh-pick' : ''}">
      <div class="ax-h sh-hd">${SH_ICON}<div><h2>다 줄였어요</h2><p>${esc(r.kind === 'pdf' ? r.name : `사진 ${r.items.length}장`)}</p></div></div>
      <div class="sh-res">
        <div class="sh-big"><span><small>원래</small><s>${shMB(r.before)}</s></span><span class="ar" aria-hidden="true">→</span><span><small>줄인 뒤</small><b>${shMB(r.after)}</b></span><em>${cut}%<small>줄었어요</small></em></div>
        <div class="sh-bars"><i class="b0"></i><i class="b1" style="width:${wAfter}%"></i></div>
        ${head}
      </div>
      ${body}
      <button type="button" class="btn line sh-again" data-shget="again">다른 파일 줄이기</button>
      ${r.kind === 'pdf' ? '<p class="sh-foot">줄인 PDF는 글자 복사·검색이 안 돼요. 원본은 따로 꼭 보관해 주세요.</p>' : ''}
    </div>`;
    view.querySelectorAll('[data-shpv]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.shpv; sheet(`<h3 style="margin:6px 0 12px">${i + 1}쪽 / ${r.n}쪽</h3><img class="sh-big-pv" src="${S.shUrls[i]}" alt="${i + 1}쪽 크게 보기">`); }));
    view.querySelectorAll('[data-shget]').forEach(b => b.addEventListener('click', async () => {
      const k = b.dataset.shget;
      if (k === 'again') { s.st = 'pick'; s.res = null; return shrink(); }
      if (k === 'pdf') return axSave(r.blob, r.name, 'application/pdf');
      if (k === 'all' && r.items.length > 1) { const fs = []; for (const x of r.items) fs.push({ name: x.name, data: new Uint8Array(await x.blob.arrayBuffer()) }); return axSave(zipStore(fs), '줄인사진_' + r.items.length + '장.zip', 'application/zip'); }
      const x = r.items[k === 'all' ? 0 : +k]; axSave(x.blob, x.name, 'image/jpeg');
    }));
  }

  // ---------- 첫 화면 ----------
  async function ensureBoot() {
    if (S.boot) return S.boot;
    const cached = store.get('boot', null);
    if (cached && Date.now() - cached.at < 6e5) { S.boot = cached.data; return S.boot; }
    S.boot = await api('boot');
    store.set('boot', { at: Date.now(), data: S.boot });
    return S.boot;
  }
  // 첫 화면: 지금 선생님들이 찾는 말을 도넛으로 (로그인 전에는 흐리게)
  function homeLive(live, lv, ct) {
    const sh = secHead('<span class="live-dot">실시간</span>', '지금 전국 선생님들은<br>무엇을 연구할까요?');
    const head = `${contestBar(ct, 'home-contest')}
      <div class="between live-sub"><div class="lv-meta"><b>${esc(CONTEST_FULL[ct] || ct)} · ${esc(lv)}</b><span>${Math.max(2027, new Date().getFullYear())}년 모음 · 검색 횟수 기준</span></div>${levelSeg(lv, 'home-level', levelsOf(ct))}</div>`;
    if (!live.length) return `<section class="sec stack live-sec">${sh}<div class="live stack" style="gap:12px">${head}
      <div class="live-item"><span class="w" style="font-weight:700;font-size:15px">검색이 쌓이는 중이에요. 5번 이상 검색된 키워드부터 여기에 보여요.</span></div>
      <a class="link small lv-go" href="#/search">내 주제로 분석하기 ›</a></div></section>`;
    if (!validCred()) {
      const fake = [{ key: '키워드', pct: 27 }, { key: '', pct: 20 }, { key: '', pct: 18 }, { key: '', pct: 14 }, { key: '', pct: 11 }];
      const rows = fake.slice(0, 3).map((x, i) => `<div class="sh-row"><span class="sh-n">${i + 1}</span><span class="sh-k"><i style="background:${SHARE_COLORS[i]}"></i>키워드</span><span class="sh-bar"><b style="width:${90 - i * 20}%;background:${SHARE_COLORS[i]}"></b></span><span class="sh-p">${live[i] ? fmt(live[i].people) + '명' : ''}</span></div>`).join('');
      return `<section class="sec stack live-sec">${sh}<div class="live stack" style="gap:12px">${head}
        <div class="veil"><div class="veil-in home-share" aria-hidden="true"><div class="share-chart">${donut(fake, 170, '지금 1위')}</div><div class="share-legend">${rows}</div></div>
          <div class="veil-over" style="align-items:center;padding-top:0"><div class="card" style="background:#fff;border:2px solid var(--ink);text-align:center;padding:14px 18px">
            <b style="font-size:17px">코드로 입장하면 바로 보여요</b><div class="small mute">지금 선생님들의 관심 키워드와 비중</div></div></div></div>
        <button class="btn yellow" type="button" data-act="login">코드 넣고 보기</button>
        <div class="tiny mute" style="text-align:center">선생님이 늘수록 흐름이 더 또렷해져요</div></div></section>`;
    }
    const total = live.reduce((t, x) => t + (x.people || 0), 0) || 1;
    const items = live.map(x => ({ key: x.key, people: x.people, pct: Math.round(x.people / total * 1000) / 10 }));
    const max = Math.max.apply(null, items.map(x => x.pct).concat([1]));
    const rows = items.map((x, i) => `<div class="sh-row"><span class="sh-n">${i + 1}</span><span class="sh-k"><i style="background:${SHARE_COLORS[i % SHARE_COLORS.length]}"></i>${esc(x.key)}</span>
      <span class="sh-bar"><b style="width:${Math.max(6, x.pct / max * 100)}%;background:${SHARE_COLORS[i % SHARE_COLORS.length]}"></b></span><span class="sh-p">${fmt(x.people)}회</span></div>`).join('');
    return `<section class="sec stack live-sec">${sh}<div class="live stack" style="gap:12px">${head}
      <div class="home-share"><div class="share-chart">${donut(items, 170, '지금 1위')}</div><div class="share-legend">${rows}<div class="tiny mute" style="margin-top:6px">비중은 상위 ${items.length}개 말 안에서 계산했어요.</div></div></div>
      <div class="lv-links"><a class="link small" href="#/trend">전체 순위 · 워드클라우드 ›</a><a class="link small" href="#/search">내 주제로 분석하기 ›</a></div></div></section>`;
  }
  // ---------- 첫 화면: 할 수 있는 것 쇼케이스 ----------
  const SC = [
    { t: '수상작 분석', go: '#/search', cta: '내 키워드로 분석하기' },
    { t: '주제 디자인', go: '#/search', cta: '내 제목 진단받기' },
    { t: '수상작 추천', go: '#/search', cta: '비슷한 수상작 찾기' },
    { t: '관심 키워드', go: '#/trend', cta: '실시간 관심 키워드 보기' }];
  function scContests() {
    const l = contestList();
    return { n: l.length, total: fmt(awardCount()), names: l.map(c => c.key).join('·') };
  }
  const HAND = '<i class="sc-hand" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l.1-1.2a1.5 1.5 0 0 1 3 .2V11l.1-.6a1.5 1.5 0 0 1 3 .3V15c0 3.3-2.4 6-5.7 6h-.6c-1.8 0-3.4-.8-4.5-2.2L4 15.6a1.5 1.5 0 0 1 2.3-1.9L9 16" fill="#fff" stroke="#100D0D" stroke-width="1.6" stroke-linejoin="round"/></svg><b class="sc-ripple"></b></i>';
  function scSteps(a, b, d) { return `<div class="sc-steps"><span class="s1">${a}</span><span class="sc-arr">→</span><span class="s2" style="animation-delay:${d}s">${b}</span></div>`; }
  function scPanel(i) {
    const K = scContests();
    if (i === 0) return `<div class="sc-p sc-ana">${scSteps('키워드 하나 고르기', '1등급 속 비율·흐름', .9)}<div class="sc-cap"><span class="sc-tag">내 키워드</span><b class="sc-chip sc-tapt" style="--td:.35s">질문${HAND}</b></div>
      <div class="sc-big"><span class="sc-count" data-to="28.2" data-delay="900">0</span><small>%</small></div><div class="small mute">2026 1등급 제목 속 비율</div>
      <div class="sc-cols">${[['2023', 4], ['2024', 35], ['2025', 34], ['2026', 100]].map((c, k) => `<div><i style="--h:${c[1]}%;animation-delay:${1.0 + k * .15}s"></i><span>${c[0]}</span></div>`).join('')}</div>
      <div class="sc-note">2년 새 <b class="up">약 3배</b> 늘었어요${K.n > 1 ? ` · <b>${K.n}개 대회</b> 모두 대회별로 볼 수 있어요` : ''}</div></div>`;
    if (i === 1) return `<div class="sc-p sc-design">${scSteps('세 자리 고르기', '제목 초안 진단', 2.2)}<div class="sc-slots">${[['A', '주제', '질문'], ['B', '방법', '프로젝트'], ['C', '역량', '주도성']].map((x, k) => `<span class="sc-slot${k === 2 ? ' sc-tapt' : ''}" style="animation-delay:${k * .35}s;--td:.85s"><em>${x[0]}</em>${x[2]}${k === 2 ? HAND : ''}</span>`).join('<span class="sc-plus">+</span>')}</div>
      <div class="sc-title" aria-label="「질문으로 여는 프로젝트로 주도성 기르기」">${[...'「질문으로 여는 프로젝트로 주도성 기르기」'].map((ch, k) => `${ch === ' ' ? ' ' : `<span class="sc-ch" style="animation-delay:${(1.1 + k * .05).toFixed(2)}s">${ch}</span>`}`).join('')}<span class="sc-caret" aria-hidden="true"></span></div>
      <div class="sc-checks">${['세 자리 모두', '끝맺음 기르기', '1등급 평균 길이'].concat(K.n > 1 ? [K.n + '개 대회 1등급과 비교'] : []).map((x, k) => `<span style="animation-delay:${2.2 + k * .25}s">✓ ${x}</span>`).join('')}</div></div>`;
    if (i === 2) return `<div class="sc-p sc-rec">${scSteps('내 주제 넣기', '비슷한 수상작 10편', 1.6)}<div class="sc-cap"><span class="sc-tag">비슷한 수상작</span><b>10편 추천</b>${K.n > 1 ? `<span class="sc-sub">${K.n}개 대회 ${K.total}편 중에서</span>` : ''}</div>
      ${[[1, 92, '수업혁신'], [1, 78, '디지털'], [2, 85, '인성']].map((x, k) => `<div class="sc-item${k ? '' : ' sc-tapt sc-hit'}" style="animation-delay:${k * .3}s;--td:1.5s"><span class="sc-g g${x[0]}">${x[0]}등급</span>${K.n > 1 ? `<span class="sc-c">${x[2]}</span>` : ''}<span class="sc-lines"><i style="width:${x[1]}%"></i><i style="width:${x[1] - 30}%"></i></span>${k ? '<span class="sc-arrow">›</span>' : `<span class="sc-open">에듀넷 ↗</span>${HAND}`}</div>`).join('')}
      <div class="sc-note">제목을 누르면 <b>에듀넷 보고서</b>로 바로 가요${K.n > 1 ? `<br><b>${esc(K.names)}</b> 대회 탭을 골라 찾아요` : ''}</div></div>`;
    return `<div class="sc-p sc-live">${scSteps('대회·학교급 고르기', '올해 화두 순위', 1.2)}<div class="sc-cap"><span class="live-dot">실시간</span></div>
      <div class="sc-q">지금 전국 선생님들은<br><b>무엇을 연구할까요?</b></div>
      <div class="sc-ring"><svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">${[['#FFCF00', 0, 90], ['#100D0D', 92, 60], ['#6B6660', 154, 50], ['#A39E95', 206, 40], ['#EDEDEA', 248, 106]].map(c => `<circle cx="60" cy="60" r="46" fill="none" stroke="${c[0]}" stroke-width="18" stroke-dasharray="${c[2]} 400" stroke-dashoffset="${-c[1]}" transform="rotate(-90 60 60)"/>`).join('')}</svg><span>?</span></div>
      <div class="sc-note">${((S.boot && S.boot.counts && S.boot.counts.teachers) || 0) >= 10 ? `<b class="sc-count" data-to="${S.boot.counts.teachers}" data-int="1" data-delay="600">0</b>명의 선생님이 함께 만드는 순위예요` : '선생님이 늘수록 흐름이 더 또렷해져요'}</div></div>`;
  }
  function showcase() {
    const K = scContests(), by = (S.boot && S.boot.counts && S.boot.counts.byContest) || {};
    return `<section class="sec stack" style="gap:12px" id="showcase">${secHead('WHAT YOU CAN DO', '수업연구소에서 할 수 있는 것')}
      <div class="sc-tabs" role="tablist">${SC.map((x, i) => `<button type="button" role="tab" class="sc-tab ${i ? '' : 'on'}" aria-selected="${!i}" data-act="sc-tab" data-v="${i}"><span>${i + 1}</span>${x.t}<i class="sc-prog"></i></button>`).join('')}</div>
      <div class="sc-stage" id="sc-stage" aria-live="polite">${scPanel(0)}</div>
      <a class="btn" id="sc-cta" data-act="sc-cta" href="${SC[0].go}">${SC[0].cta} ›</a></section>`;
  }
  const SC_MS = 2000, SC_F = 0.42;
  function scShow(i) {
    const st = $('#sc-stage'); if (!st) return false;
    S.scIdx = i;
    // 네 장을 같은 칸에 겹쳐 두고 지금 장만 보이게 → 상자 높이가 가장 긴 장에 맞춰 늘 같음
    st.innerHTML = SC.map((_, k) => k === i ? scPanel(k) : scPanel(k).replace('<div class="sc-p ', '<div aria-hidden="true" class="sc-p sc-ghost ')).join('');
    // 2초마다 넘어가므로 패널 속 연출 시간을 줄임
    $$('[style]', st).forEach(e => { const v = e.getAttribute('style'); const w = v.replace(/(animation-delay:\s*|--td:\s*)([\d.]+)s/g, (m, a, t) => a + (t * SC_F).toFixed(2) + 's'); if (w !== v) e.setAttribute('style', w); });
    $$('.sc-tab').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); const p = b.querySelector('.sc-prog'); if (p) { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; } });
    const c = $('#sc-cta'); if (c) { c.href = SC[i].go; c.textContent = SC[i].cta + ' ›'; }
    const n = $('.sc-p:not(.sc-ghost) .sc-count', st);
    if (n) {
      const to = Number(n.dataset.to), int = !!n.dataset.int, show = x => int ? fmt(Math.round(x)) : x.toFixed(1);
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) n.textContent = show(to);
      else setTimeout(() => { const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 550); n.textContent = show(to * (1 - Math.pow(1 - k, 3))); if (k < 1 && document.body.contains(n)) requestAnimationFrame(step); }; requestAnimationFrame(step); }, (Number(n.dataset.delay) || 0) * SC_F);
    }
    return true;
  }
  // ---------- 첫 화면: 방금 분석 (키워드만, 누가 했는지는 없음) ----------
  function ago() { return '실시간'; }
  function tickLine(x) { return `<span class="tk-m"><b>${esc(x.c)} ${esc(x.lv)}</b> 선생님 · <b class="tk-k">${x.keys.map(esc).join(' + ')}</b> 분석</span>`; }
  function tickerHtml(r) {
    S.recent = (r || []).filter(x => x.keys && x.keys.length);
    if (S.recent.length < 3) return '';
    return `<div class="ticker" aria-live="off"><span class="live-dot" id="tk-badge">${ago(S.recent[0].t)}</span><div class="tk-win"><div class="tk-line" id="tk-line">${tickLine(S.recent[0])}</div></div></div>`;
  }
  // 선생님 수 카드: 얼굴 줄 (최근 검색 선생님의 학교급), 숫자 카운트업
  const FACE_C = ['#100D0D', '#FFCF00', '#6B6660', '#3A3535', '#A39E95'];
  function faceOf(x, i) { const l = String((x && x.lv) || '').charAt(0) || '중'; const c = FACE_C[i % FACE_C.length]; return `<i style="background:${c}${c === '#FFCF00' || c === '#A39E95' ? ';color:#100D0D' : ''}">${esc(l)}</i>`; }
  function tcFaces() {
    const r = S.recent && S.recent.length >= 3 ? S.recent.slice(0, 5) : [{ lv: '초' }, { lv: '중' }, { lv: '중' }, { lv: '초' }, { lv: '중' }];
    S.faceN = r.length;
    return r.map(faceOf).join('') + '<i class="more">+</i>';
  }
  function faceIn(x) {
    const box = $('#tc-faces'); if (!box) return;
    const old = box.querySelector('i.new'); if (old) old.classList.remove('new');
    const t = document.createElement('div'); t.innerHTML = faceOf(x, S.faceN = (S.faceN || 0) + 1);
    const f = t.firstChild; f.classList.add('new'); box.insertBefore(f, box.firstChild);
    const all = box.querySelectorAll('i:not(.more)'); if (all.length > 5) all[all.length - 1].remove();
  }
  // 다 세면: 얼굴 줄 물결 → 물결 끝에 숫자 도장 팡 + 카드 흔들림
  function tcFinish(tok) {
    const box = $('#tc-faces'), fs = box ? Array.from(box.querySelectorAll('i')) : [];
    fs.forEach((f, i) => f.style.setProperty('--i', i));
    if (box) box.classList.add('wave');
    setTimeout(() => {
      if (box) box.classList.remove('wave');
      const n = $('#tc-n'); if (!n || tok !== S.cuTok) return; n.classList.add('done');
      const c = n.closest('.tc-card'); if (c) c.classList.add('done');
    }, fs.length * 110 + 260);
  }
  function countUp() {
    const el = $('#tc-n'); if (!el) return;
    const n = Number(el.dataset.n) || 0;
    if (n < 2 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const tok = S.cuTok = (S.cuTok || 0) + 1; // 홈에 올 때마다 다시 (이전 홈의 애니메이션은 멈춤)
    const d = 3000, wait = 400; let t0 = 0;
    const step = now => { const e = $('#tc-n'); if (!e || tok !== S.cuTok) return; t0 = t0 || now; const k = Math.min(1, (now - t0) / d); e.textContent = fmt(Math.round(n * (1 - Math.pow(1 - k, 2)))) + '명'; if (k < 1) requestAnimationFrame(step); else tcFinish(tok); };
    el.textContent = '0명'; setTimeout(() => requestAnimationFrame(step), wait);
    setTimeout(() => { const e = $('#tc-n'); if (e && tok === S.cuTok && !e.classList.contains('done')) e.textContent = fmt(n) + '명'; }, wait + d + 800);
  }
  function startTicker() {
    clearInterval(S.tkTimer); S.tkIdx = 0;
    if (!S.recent || S.recent.length < 3 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    S.tkTimer = setInterval(() => {
      const el = $('#tk-line'); if (!el) { clearInterval(S.tkTimer); return; }
      S.tkIdx = (S.tkIdx + 1) % S.recent.length;
      el.classList.remove('in'); void el.offsetWidth; el.innerHTML = tickLine(S.recent[S.tkIdx]); el.classList.add('in'); const bd = $('#tk-badge'); if (bd) bd.textContent = ago(S.recent[S.tkIdx].t);
      faceIn(S.recent[S.tkIdx]);
    }, 3000);
  }
  // ---------- 첫 화면: 1등급 감 잡기 퀴즈 (종류가 번갈아 나오게) ----------
  function quizOrder(list, ct, lv) {
    if (!list || !list.length) return [];
    const by = {}; list.forEach((q, i) => (by[q.t] = by[q.t] || []).push(i));
    const types = Object.keys(by);
    // 고른 대회·학교급 문제를 각 종류 안에서 앞으로
    types.forEach(t => by[t].sort((a, b) => (list[b].c === ct) - (list[a].c === ct) || (list[b].lv === lv) - (list[a].lv === lv)));
    const order = [];
    for (let k = 0; order.length < list.length; k++) types.forEach(t => { if (by[t][k] != null) order.push(by[t][k]); });
    // 첫 문제는 고른 대회 문제로
    const f = order.findIndex(i => list[i].c === ct && (!list[i].lv || list[i].lv === lv));
    if (f > 0) order.unshift(order.splice(f, 1)[0]);
    return order;
  }
  function quizCard(q, pos) {
    const opts = q.opts.slice().sort((a, b) => (a.label + pos).localeCompare(b.label + pos));
    const where = q.t === 'contest' ? contestList().length + '개 대회 1등급 비교' : (CONTEST_FULL[q.c] || q.c) + (q.lv ? ' · ' + q.lv : '');
    return `<div class="qz-card" data-pos="${pos}"><div class="qz-head"><span class="sc-tag">${esc(q.tag || '퀴즈')}</span><span class="qz-meta">${esc(where)}</span><span class="qz-no">${pos + 1} / ${S.quizOrder.length}</span></div>
      <div class="qz-q">${esc(q.q[0])}<br><b>${esc(q.q[1])}</b>${esc(q.q[2])}</div>
      <div class="qz-opts">${opts.map(o => `<button type="button" class="qz-o" data-act="quiz" data-v="${esc(o.label)}" data-n="${o.n}" data-show="${esc(o.v || '')}"><span class="qz-fill"></span><span class="qz-k">${esc(o.label)}</span><span class="qz-p"></span></button>`).join('')}</div>
      <div class="qz-res" aria-live="polite"></div>
      <div class="qz-foot"><span>보기를 고르면 실제 1등급 비율이 나와요</span>${S.quizOrder.length > 1 ? `<button type="button" class="lnk-sm" data-act="quiz-next" data-v="${(pos + 1) % S.quizOrder.length}">다른 문제 ›</button>` : ''}</div></div>`;
  }
  function quizHtml(list, ct, lv) {
    S.quizList = (list || []).filter(q => q && q.q && q.opts); S.quizOrder = quizOrder(S.quizList, ct, lv);
    if (!S.quizOrder.length) return '';
    return `<section class="sec stack" style="gap:12px" id="quiz-sec">${secHead('QUIZ', '1등급 감 잡기 퀴즈')}${quizCard(S.quizList[S.quizOrder[0]], 0)}</section>`;
  }
  function quizAnswer(btn) {
    const card = btn.closest('.qz-card'); if (!card || card.classList.contains('done')) return;
    const pos = Number(card.dataset.pos), q = S.quizList[S.quizOrder[pos]]; if (!q) return;
    card.classList.add('done');
    const max = Math.max.apply(null, q.opts.map(o => Number(o.n) || 0).concat([1]));
    $$('.qz-o', card).forEach(b => {
      const ok = b.dataset.v === q.answer;
      b.classList.add(ok ? 'ok' : 'no'); if (b === btn) b.classList.add('me');
      b.disabled = true; b.querySelector('.qz-fill').style.width = Math.max(4, (Number(b.dataset.n) || 0) / max * 100) + '%';
      b.querySelector('.qz-p').textContent = b.dataset.show;
    });
    const right = btn.dataset.v === q.answer, nx = (pos + 1) % S.quizOrder.length;
    card.querySelector('.qz-res').innerHTML = `<b class="${right ? 'blue' : 'up'}">${right ? '정답이에요!' : '아쉬워요, 정답은 「' + esc(q.answer) + '」'}</b>
      <span class="small mute">${esc(q.why)}</span>
      <div class="qz-acts">${S.quizOrder.length > 1 ? `<button type="button" class="btn line" data-act="quiz-next" data-v="${nx}">다음 문제 ›</button>` : ''}<a class="link small" href="#/search">내 주제로 확인하기 ›</a></div>`;
  }
  // ---------- 스크롤 줄이기: 탭(한 번에 한 묶음) ----------
  function tabbar(id, list, cur) {
    list = list.filter(t => t && t[2]);
    if (!list.length) return '';
    S.tabs = S.tabs || {};
    cur = cur || S.tabs[id];
    if (!list.some(t => t[0] === cur)) cur = list[0][0];
    S.tabs[id] = cur;
    return `<div class="jump" data-tabs="${id}"><div class="chips scroll" role="tablist">${list.map(t => `<button type="button" role="tab" aria-selected="${t[0] === cur}" class="chip s ${t[0] === cur ? 'on' : ''}" data-act="tab" data-g="${id}" data-v="${t[0]}">${t[1]}</button>`).join('')}</div></div>
      ${list.map(t => `<div class="pane" data-g="${id}" data-pane="${t[0]}" ${t[0] === cur ? '' : 'hidden'}>${t[2]}</div>`).join('')}`;
  }
  function switchTab(g, v) {
    S.tabs = S.tabs || {}; S.tabs[g] = v;
    $$(`[data-act=tab][data-g="${g}"]`).forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    $$(`.pane[data-g="${g}"]`).forEach(p => { p.hidden = p.dataset.pane !== v; });
    const bar = $(`[data-tabs="${g}"]`);
    if (bar) { const top = bar.getBoundingClientRect().top; if (top < 66) window.scrollTo({ top: Math.max(0, top + scrollY - 66) }); }
    if (g === 'st') drawLine();
    if (g === 'res' && v === 'read') loadRead();
  }
  const SWIPE_HINT = '<p class="swipe-hint">옆으로 넘겨 보세요 ›</p>';
  function secHead(eye, title, right) { return `<div class="sec-head"><div><span class="eyebrow">${eye}</span><h2>${title}</h2></div>${right || ''}</div>`; }
  function startBlock() {
    const s = (S.boot && S.boot.settings) || {};
    return `<section class="sec stack" id="start-sec">${secHead('START', validCred() ? '입장했어요' : '코드로 시작해요')}
      <div class="start-card">
        <div class="st-row"><span class="st-n">1</span><div><b>코드 받기</b><span>인스타그램 @ssattosam을 팔로우하고 게시물에 '코드'로 댓글을 달거나, 블로그 이웃추가 후 글에 댓글을 남기면 받아요.</span>
          <a class="link small" href="#/unlock">${validCred() ? '코드 받는 곳 ›' : '코드 넣기 ›'}</a></div></div>
        <div class="st-row"><span class="st-n">2</span><div><b>한 번 넣으면 이 기기에서 계속</b><span>횟수 제한 없이 4개 대회 수상작을 분석해요. 코드는 관심 키워드 통계를 실제 준비하는 선생님들의 검색으로 채우기 위해서예요.</span></div></div>
        <button type="button" class="st-row st-gift" data-act="go-reviews"><img class="bk3d" src="img/book3d.webp?v=1" alt="" width="40" height="54"><div><b>후기 남기고 연구대회 책 선물 받기</b><span>써 보신 소감을 남겨 주시면, 몇 분을 골라 곧 나올 책을 보내 드려요.</span></div><span class="st-go" aria-hidden="true">›</span></button>
      </div></section>`;
  }
  function startShowcase() {
    clearInterval(S.scTimer); S.scIdx = 0; scShow(0);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { $$('.sc-tab').forEach(b => b.classList.add('still')); return; }
    S.scTimer = setInterval(() => { if (S.scHold && Date.now() < S.scHold) return; if (!scShow((S.scIdx + 1) % SC.length)) clearInterval(S.scTimer); }, SC_MS);
  }
  async function home() {
    nav(''); let tk = '';
    if (validCred() && !S.me) await loadMe();
    view.innerHTML = loading(4);
    let b;
    try { b = await ensureBoot(); } catch (e) { view.innerHTML = errBox(e.msg, 'reload'); return; }
    const ct = contestNow(store.get('liveContest', '수업혁신')), lv = fixLevel(S.level, ct);
    if (validCred() && !S.liveFull) { try { S.liveFull = (await api('live', {}, true)).live; } catch (_) { } }
    const pick = o => (o && o[ct] && !Array.isArray(o[ct]) ? o[ct][lv] : null);
    const live = ((S.liveFull && validCred()) ? pick(S.liveFull) : pick(b.live)) || [];
    const liveHtml = homeLive(live, lv, ct);
    const s = b.settings || {};
    const showRv = b.reviews && b.reviews.total >= (Number(s['후기 홈 노출 기준']) || 3);
    view.innerHTML = `<div class="home">
      <div class="home-top">
        <section class="sec stack hero">
          ${freeBand()}${(tk = tickerHtml(b.recent)), ''}
          <h1>연구대회 입상,<br><span class="hl">제목에서</span> 갈립니다</h1>
          <p class="lead">내 주제가 역대 수상작과 지금 준비하는 선생님들 사이에서 어디쯤인지 확인하세요.</p>
          <div class="tc-card">
            <div class="tc-faces" id="tc-faces" aria-hidden="true">${tcFaces()}</div>
            <div class="tc-big"><b id="tc-n" data-n="${Number(b.counts.teachers) || 0}">${fmt(b.counts.teachers)}명</b>의 선생님이 <br>함께 쓰고 있어요</div>
            <div class="tc-sub">분석한 전국 수상작 <b>${fmt(b.counts.awards)}편</b> · ${contestList().length > 1 ? contestList().length + '개 대회 · ' : ''}2023~26</div>
            ${tk ? `<div class="tc-live">${tk}</div>` : ''}
          </div>
          ${showRv ? tcReview(b.reviews) : ''}
        </section>
        ${showcase()}
      </div>
      ${showRv ? homeReviews(b.reviews) : ''}
      ${foot(showRv)}</div>`;
    startShowcase(); startTicker(); duoLoop(); startRv(); startTcRv(); rvReveal(); countUp();
  }
  // 첫 화면 두 카드(지금 찾는 말 → 퀴즈)를 휴대폰에서 한 바퀴 돌게:
  // 맨 끝에 첫 카드 사본을 두고, 사본까지 넘기면 소리 없이 처음 카드로 되돌림
  function duoClone() {
    const c = $('.duo-clone'), src = $('#live-sec'); if (!c || !src) return;
    const k = src.cloneNode(true); k.removeAttribute('id');
    $$('[id]', k).forEach(e => e.removeAttribute('id'));
    $$('[data-act]', k).forEach(e => e.removeAttribute('data-act'));
    c.innerHTML = ''; c.appendChild(k);
  }
  function duoLoop() {
    const d = $('.home-duo'), c = $('.duo-clone'); if (!d || !c) return;
    duoClone();
    let t = null;
    const wrap = () => {
      if (getComputedStyle(c).display === 'none') return;
      const goal = c.offsetLeft - d.offsetLeft - parseFloat(getComputedStyle(d).paddingLeft || 0);
      if (d.scrollLeft >= Math.min(goal, d.scrollWidth - d.clientWidth) - 8) { d.style.scrollSnapType = 'none'; d.scrollLeft = 0; requestAnimationFrame(() => { d.style.scrollSnapType = ''; }); }
    };
    d.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(wrap, 140); }, { passive: true });
    if ('onscrollend' in window) d.addEventListener('scrollend', wrap);
  }


  // ---------- 제목 분석 입력 ----------
  const REGIONS = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
  async function search() {
    nav('search');
    view.innerHTML = loading(5);
    let b;
    try { b = await ensureBoot(); } catch (e) { view.innerHTML = errBox(e.msg, 'reload'); return; }
    const f = store.get('form', { level: S.level, area: '', region: '', C: '', A: '', B: '', title: '' });
    f.contest = contestNow(f.contest || '수업혁신'); f.level = fixLevel(f.level || S.level, f.contest);
    const isMain = f.contest === '수업혁신';
    if (!isMain) { f.area = ''; f.region = ''; }
    store.set('form', f);
    const chips = (b.chips && b.chips.byContest && b.chips.byContest[f.contest] && b.chips.byContest[f.contest][f.level]) || (b.chips && b.chips[f.level]) || { C: [], A: [], B: [] };
    const slot = (k, name, ph) => `<div class="field slot-card">
        <label class="lb" for="f${k}"><span class="step" style="margin-right:6px">${{ C: 'A', A: 'B', B: 'C' }[k]}</span>${name}</label>
        <input class="inp" id="f${k}" name="${k}" maxlength="40" placeholder="${ph}" value="${esc(f[k])}" autocomplete="off">
        <div class="tiny mute">1등급에 많이 쓰인 말</div>
        <div class="chips">${(chips[k] || []).map(w => `<button type="button" class="chip s" data-act="fill" data-k="${k}" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>
      </div>`;
    const me = S.me;
    view.innerHTML = `
      <section class="sec" style="padding-bottom:0">${tdSwitch('search')}</section>
      <section class="sec stack">
        ${contestBar(f.contest, 'form-contest')}
        <div class="between"><h2 style="margin:0">제목 분석</h2>${levelSeg(f.level, 'form-level', levelsOf(f.contest))}</div>
        <p class="lead small">${esc(CONTEST_FULL[f.contest])} 수상작 ${fmt(awardCount(f.contest))}편으로 봐요. 세 칸 중 한 칸만 적어도 돼요.${f.level === '중등' && !isMain ? ' 중등에는 고등·특수학교 수상작도 함께 담았어요.' : ''}</p>
      </section>
      ${validCred() ? '' : '<div class="veil search-veil"><div class="veil-in" aria-hidden="true" inert>'}
      <form class="sec stack" id="sform" style="gap:22px" novalidate>
        ${isMain ? `<div class="field"><span class="lb">영역</span><div class="chips">${['', '교과', '융합', '창체'].map(a => `<button type="button" class="chip s ${f.area === a ? 'on' : ''}" data-act="area" data-v="${a}">${a || '전체'}</button>`).join('')}</div></div>` : ''}
        ${slot('C', '주제·화두', '예: 질문, AI')}
        ${slot('A', '수업 방법', '예: 프로젝트')}
        ${slot('B', '기를 역량·모습', '예: 주도성')}
        <div class="field">
          <div class="tl-row"><label class="lb" for="ftitle">내 제목 초안 <span class="mute small" style="font-weight:500">선택</span></label><button type="button" class="tl-tip" data-act="tip-title">제목 짓는 법 ›</button></div>
          <input class="inp" id="ftitle" name="title" maxlength="120" placeholder="적으면 길이·끝맺음을 진단해요" value="${esc(f.title)}" autocomplete="off">
          <div class="tiny mute" id="tcount">${f.title ? f.title.length + '자' : '제목 초안은 서버에 저장하지 않아요.'}</div>
        </div>
        ${isMain ? `<div class="field">
          <label class="lb" for="fregion">우리 지역 <span class="mute small" style="font-weight:500">선택 · 비슷한 수상작 찾기에만 써요</span></label>
          <select class="inp" id="fregion" name="region"><option value="">고르지 않음</option>${REGIONS.map(r => `<option ${f.region === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
        </div>` : ''}
        <div id="ferr"></div>
        <button class="btn" type="submit">${validCred() ? '분석하기' : '코드 넣고 분석하기'}</button>
        <p class="tiny mute" style="margin:-8px 0 0">적은 말은 이름 없이 '관심 키워드' 통계에만 쓰여요.</p>
        ${validCred() ? '<a class="link small" href="#/records">내 기록 보기 ›</a>' : ''}
      </form>
      ${validCred() ? '' : `</div><div class="veil-over">${gateCard('코드로 입장하면 제목 분석을 할 수 있어요', '횟수 제한 없이 분석해요.', 'srch')}</div></div>`}
      ${tdBand()}
      ${foot()}`;
    const form = $('#sform');
    form.addEventListener('input', () => { saveForm(); const t = $('#ftitle').value; $('#tcount').textContent = t ? t.length + '자' : '제목 초안은 서버에 저장하지 않아요.'; });
    form.addEventListener('submit', e => { e.preventDefault(); runSearch(); });
  }
  function readForm() {
    const f = store.get('form', {});
    return { contest: f.contest || '수업혁신', level: f.level || S.level, area: f.area || '', region: $('#fregion') ? $('#fregion').value : (f.region || ''), C: $('#fC').value.trim(), A: $('#fA').value.trim(), B: $('#fB').value.trim(), title: $('#ftitle').value.trim() };
  }
  function saveForm() { if ($('#fC')) store.set('form', readForm()); }
  async function runSearch(p) {
    p = p || readForm();
    if (!(p.C + p.A + p.B)) { $('#ferr') && ($('#ferr').innerHTML = '<div class="err">주제·수업 방법·기를 모습 중 하나는 적어 주세요.</div>'); return; }
    if (!validCred()) { S.afterLogin = () => runSearch(p); return openLogin(); }
    view.innerHTML = `<div class="sec stack"><div class="card yellow row"><img src="img/satto.png" width="44" height="44" style="border-radius:22px" alt=""><div><b>${esc(p.contest && p.contest !== '수업혁신' ? p.contest + ' ' : '')}수상작 ${fmt(awardCount(p.contest || '수업혁신'))}편에서 찾는 중이에요</b><div class="tiny mute">보통 3~5초 걸려요</div></div></div></div>` + loading(4);
    window.scrollTo(0, 0);
    try {
      const r = await api('analyze', p, true);
      r.params = p;
      if (p.title) { const d = store.get('drafts', []); if (!d.length || d[0].title !== p.title) { d.unshift({ title: p.title, at: Date.now() }); store.set('drafts', d.slice(0, 20)); } }
      S.result = r; store.set('lastResult', r);
      if (S.me && r.total) S.me.history = [{ when: new Date(), params: p }].concat(S.me.history || []).slice(0, 5);
      topRight();
      S.boot = null; store.del('boot');
      location.hash = '#/result';
      if (location.hash === '#/result') result();
    } catch (e) {
      if (e.quiet) return;
      view.innerHTML = errBox(e.msg) + '<div class="sec"><a class="btn line" href="#/search">입력으로 돌아가기</a></div>';
    }
  }

  // ---------- 결과 ----------
  // ---------- 책·논문 (국립중앙도서관) ----------
  const RD_CATS = [['book', '도서'], ['paper', '논문 (학위·학술지)']];
  function readKws(p) {   // [글자, 말]: 입력 화면의 A 주제·화두, B 수업 방법과 같은 글자
    const k = [['A', p.C], ['B', p.A]].map(x => [x[0], String(x[1] || '').trim()]).filter(x => x[1]);
    if (!k.length && p.B) k.push(['C', String(p.B).trim()]);
    return k.slice(0, 2);
  }
  function readPane(p) {
    const lab = readKws(p), kws = lab.map(x => x[1]), lv = p.level === '초등' ? '초등' : '중등';
    S.rd = (S.rd && S.rd.key === kws.join('|') + lv) ? S.rd : { key: kws.join('|') + lv, kws: kws, lv: lv, cat: 'book', data: {} };
    if (!kws.length) return '<div class="card small mute">주제·화두나 수업 방법을 적으면 관련 책과 논문을 찾아 드려요.</div>';
    return `<div class="card stack rd-box">
      <div class="between rd-top"><h3 class="rd-h">${lab.map(x => `<span class="rd-kw"><span class="step">${x[0]}</span>${esc(x[1])}</span>`).join('<i>+</i>')}<span class="rd-h2">더 읽기</span></h3><span class="tiny mute">최근 5년 · 교육학 · 관련도순</span></div>
      <div class="seg rd-seg" role="tablist">${RD_CATS.map(c => `<button type="button" role="tab" data-act="rd-cat" data-v="${c[0]}" class="${c[0] === S.rd.cat ? 'on' : ''}" aria-selected="${c[0] === S.rd.cat}">${c[1]}</button>`).join('')}</div>
      <div id="rd-list" class="rd-list">${rdSkel()}</div>
      <div class="tiny mute">자료: 국립중앙도서관 · 제목을 누르면 상세 화면이 열려요</div>
    </div>`;
  }
  const rdSkel = () => '<div class="rd-row sk"></div>'.repeat(4);
  function rdAuthor(a) {
    a = String(a || '').replace(/\s*(지음|공저|공편저|편저|글쓴이|저자|지은이|엮음|편)\s*/g, ' ').replace(/\[.*?\]/g, '').trim();
    const n = a.split(/\s*[,·;]\s*|\s+/).filter(Boolean);
    return n.length > 1 ? `${n[0]} 외 ${n.length - 1}명` : (n[0] || '');
  }
  function rdMark(t, kws) {
    let h = esc(t);
    kws.forEach(k => { const e = esc(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); h = h.replace(new RegExp(e, 'g'), '<mark>$&</mark>'); });
    return h;
  }
  function rdCard(x, rd) {
    const k = x.title.indexOf(' : '), main = k > 0 ? x.title.slice(0, k) : x.title, sub = k > 0 ? x.title.slice(k + 3).replace(/ : /g, ' · ') : '';
    const kinds = x.kinds || [];
    const tags = [x.lv === 1 ? `<i class="t-lv">${rd.lv}</i>` : '', kinds.indexOf('thesis') >= 0 ? `<i>${esc(x.deg || '학위')}</i>` : '', kinds.indexOf('journal') >= 0 ? '<i>학술지</i>' : '', x.full ? '<i class="t-full" title="국립중앙도서관 온라인에서 원문을 볼 수 있어요">원문</i>' : ''].join('');
    return `<a class="rd-row" href="${esc(x.link || 'https://www.nl.go.kr')}" target="_blank" rel="noopener">
      <span class="rd-main"><b class="rd-t">${rdMark(main, rd.kws)}</b>${sub ? `<span class="rd-sub">${esc(sub)}</span>` : ''}
        <span class="rd-meta"><span class="rd-by2">${x.year ? `<b>${x.year}</b> · ` : ''}${esc([rdAuthor(x.author), x.pub].filter(Boolean).join(' · '))}</span>${tags}</span></span>
      <span class="rd-go" aria-hidden="true">›</span></a>`;
  }
  async function loadRead(cat) {
    const rd = S.rd; if (!rd || !rd.kws.length) return;
    if (cat) rd.cat = cat;
    $$('[data-act=rd-cat]').forEach(b => { const on = b.dataset.v === rd.cat; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    const box = $('#rd-list'); if (!box) return;
    const show = d => {
      if (!$('#rd-list') || rd.cat !== d.cat) return;
      const name = RD_CATS.find(c => c[0] === d.cat)[1];
      $('#rd-list').innerHTML = d.items.length ? d.items.map(x => rdCard(x, rd)).join('')
        : `<div class="rd-empty"><b>최근 5년 ${d.cat === 'paper' ? '논문' : name} 중에 아직 맞는 자료가 없어요</b><span>다른 칸을 눌러 보거나, 수업 방법을 더 넓은 말로 바꿔 보세요.</span></div>`;
    };
    if (rd.data[rd.cat]) return show(rd.data[rd.cat]);
    box.innerHTML = rdSkel();
    const want = rd.cat;
    try {
      const d = await api('books', { kws: rd.kws, cat: want, level: rd.lv }, true);
      rd.data[want] = { cat: want, items: d.items || [] };
      show(rd.data[want]);
    } catch (e) {
      if (e && e.quiet) return;
      if (rd.cat === want && $('#rd-list')) $('#rd-list').innerHTML = `<div class="rd-empty"><b>${esc(e && e.code && e.code !== 'NLK_DOWN' ? e.msg : '도서관 검색이 잠시 안 돼요.')}</b><span>조금 뒤 다시 눌러 주세요.</span></div>`;
    }
  }
  function titleChecks(p) {
    const t = (p.title || '').trim(); if (!t) return '';
    const sq = x => String(x || '').replace(/\s+/g, ''), T = sq(t);
    const has = x => x && T.includes(sq(x));
    const mark = (lab, x) => x ? `<span class="tc">${lab} <b>${esc(x)}</b> ${has(x) ? '<span class="tc-ok">✓</span>' : '<span class="tc-no">안 보여요</span>'}</span>` : '';
    const bone = [mark('방법', p.A), mark('역량', p.B)].filter(Boolean).map((x, i) => i ? x.replace('<span class="tc">', '<span class="tc">· ') : x).join(' ');
    const NOT = /^(AI|IT|ICT|SW|IB|PBL|UDL|STEAM|ESG|SDGS?|VR|AR|XR|UCC|QR|K)$/i, ac = (t.match(/[A-Z][A-Za-z]*[A-Z](?:[-·][A-Z]+)*/g) || []).filter(x => !NOT.test(x) && x.replace(/[^A-Z]/g, '').length >= 3).slice(0, 2);
    return `${bone ? `<div class="kv"><span>뼈대</span><span>${bone}</span></div>` : ''}
        ${p.C ? `<div class="kv"><span>화두</span><span>${mark('', p.C).trim()}</span></div>` : ''}
        <div class="kv"><span>영어 약자</span><span>${ac.length ? `<b>${esc(ac.join(', '))}</b> · 순서와 성격이 함께 담겼나요?` : '<span class="mute">없어요</span>'} <button type="button" class="tl-tip sm" data-act="tip-title">짓는 법 ›</button></span></div>`;
  }
  function result(example) {
    nav('search');
    const r = example || S.result || store.get('lastResult', null);
    if (!r) { location.hash = '#/search'; return; }
    const p = r.params || {};
    const q = [p.C, p.A, p.B].filter(Boolean).join(' · ');
    if (!r.total) {
      view.innerHTML = `<div class="empty"><img src="img/satto.png" alt=""><h2>아직 이 말로 상을 받은 제목이 없어요</h2>
        <p class="small">'${esc(q)}'는 ${esc(r.contest && r.contest !== '수업혁신' ? r.contest + ' 대회 ' : '')}${esc(r.level)} 수상작에서 찾지 못했어요.<br>비슷한 뜻의 다른 말로 다시 찾아보세요.</p></div>
        <div class="sec"><a class="btn" href="#/search">다른 말로 찾기</a></div>${foot()}`;
      return;
    }
    const keyCards = r.keys.map(k => {
      const last = k.trend[k.trend.length - 1].pct, first = k.trend.find(t => t.pct > 0) || k.trend[0];
      const max = Math.max.apply(null, k.trend.map(t => t.pct).concat([1]));
      const dir = last > first.pct ? `<span class="up b">▲ ${first.year}년 ${first.pct}%에서 늘었어요</span>` : last < first.pct ? `<span class="down b">▼ ${first.year}년 ${first.pct}%에서 줄었어요</span>` : '';
      return `<div class="card stack">
        <div class="between"><h3>${esc(k.key)}</h3><span class="tiny mute">${esc(r.level)} 1등급 기준</span></div>
        <div><span class="num">${last}<small>%</small></span> <span class="small mute">${r.year}년 1등급 제목 중${r.g1n ? ` (${r.g1n[r.g1n.length - 1]}편)` : ''}</span></div>
        ${dir ? `<div class="small">${dir}</div>` : ''}
        <div class="trend" aria-label="연도별 비중">${k.trend.map((t, i) => `<div class="${i === k.trend.length - 1 ? 'last' : ''}"><span class="v">${t.pct}</span><span class="col" style="height:${Math.max(4, t.pct / max * 92)}px"></span><span class="y">${String(t.year).slice(2)}년${r.g1n ? `<br><small>${r.g1n[i]}편</small>` : ''}</span></div>`).join('')}</div>
        ${r.g1n && Math.min.apply(null, r.g1n) < 20 ? '<div class="tiny mute">해마다 1등급 편수가 적어 한두 편으로도 %가 크게 움직여요. 흐름만 참고해 주세요.</div>' : ''}
        ${r.pooled ? `<div class="tiny mute">아래 등급 비교는 올해 1등급이 적어 4년 합계(${esc(r.baseLabel)})로 봤어요.</div>` : ''}
        <div class="stack" style="gap:6px">${k.grades.map(g => `<div class="row small"><span style="width:44px" class="b">${g.grade}등급</span><div class="bar ${g.grade === 1 ? '' : 'y'}" style="flex:1"><i style="width:${Math.min(100, g.pct)}%"></i></div><span style="width:44px;text-align:right">${g.pct}%</span></div>`).join('')}</div>
      </div>`;
    }).join('');
    const peers = r.keys.map(k => `<div class="kv"><span class="b">${esc(k.key)}</span><span>${k.peers == null ? '<span class="mute">코드로 입장하면 보여요</span>' : k.peers ? `<b>${fmt(k.peers)}명</b>이 최근 30일에 찾았어요` : '<span class="mute">아직 찾은 분이 적어요</span>'}</span></div>`).join('');
    const d = r.diag;
    const diag = d ? `<div class="kv"><span>글자 수</span><span><b>${d.length}자</b> · ${r.pooled ? '4년' : r.year} 1등급 평균 ${d.avgLength}자${d.length < d.avgLength - 10 ? ' <span class="blue b">짧은 편</span>' : d.length > d.avgLength + 10 ? ' <span class="up b">긴 편</span>' : ''}</span></div>
        <div class="kv"><span>끝맺음</span><span><b>'${esc(d.ending)}'</b> · 1등급 ${d.g1Count}편 중 ${d.endingCount}편</span></div>
        ${d.combo != null ? `<div class="kv"><span>같은 조합</span><span>${esc(q)} 모두 들어간 수상작 <b>${d.combo}편</b>${d.combo >= 10 ? ' <span class="up b">흔한 조합</span>' : d.combo <= 2 ? ' <span class="blue b">드문 조합</span>' : ''}</span></div>` : ''}${titleChecks(p)}`
      : `<p class="small mute" style="margin:0">제목 초안을 적으면 길이와 끝맺음을 1등급과 견줘 드려요.</p><a class="link small" href="#/search">초안 적으러 가기 ›</a>`;
    const EDU = 'https://www.edunet.net/rsrchCnfrncRprt/list/120';
    const sim = r.similar.map(t => `<a class="title-item" href="${EDU}" target="_blank" rel="noopener" data-act="edunet" data-v="${esc(t.title)}"><b>${t.grade === 1 ? '<span class="g1">1등급</span>' : ''}${esc(t.title)}</b><span>${[t.year, t.region, t.grade + '등급', t.area].filter(Boolean).map(esc).join(' · ')} ›</span></a>`).join('');
    const s = (S.boot && S.boot.settings) || {};
    view.innerHTML = `
      ${example ? '<div class="sec" style="padding-top:16px"><div class="notice">' + ICON.shield + '<span>예시 결과예요. 내 주제로 보려면 코드로 입장한 뒤 분석해 주세요.</span></div></div>' : ''}
      <section class="sec stack" style="gap:6px">
        <div class="tiny mute b">${r.contestName ? esc(r.contestName) + ' · ' : ''}${esc(r.level)}${r.area ? ' · ' + esc(r.area) : ''} · 2023~${r.year} 수상작</div>
        <h2 style="margin:0">'${esc(q)}' 관련 수상작 <span class="blue">${fmt(r.total)}편</span></h2>
      </section>
      ${tabbar('res', [
        ['share', '1등급 비중', `<section class="sec stack" style="gap:10px">${r.keys.length > 1 ? SWIPE_HINT : ''}<div class="${r.keys.length > 1 ? 'swipe' : 'stack'}">${keyCards}</div></section>`],
        ['peers', '관심 선생님', `<section class="sec"><h2>이 키워드에 관심 있는 선생님</h2><div class="card">${peers}</div></section>`],
        ['diag', '제목 진단', `<section class="sec"><h2>제목 진단</h2><div class="card dg">${diag}</div>${p.title ? '<a class="btn line td-go" href="#/title">이 제목 디자인해 보기 ›</a>' : ''}</section>`],
        ['top', `비슷한 수상작 ${r.similar.length}`, `<section class="sec"><p class="small mute" style="margin:0 0 4px">제목을 누르면 제목이 복사되고 에듀넷 연구대회 보고서 화면이 열려요. 교사 로그인 후 상세검색에 붙여 넣으세요.</p><div>${sim}</div></section>`],
        example ? null : ['read', '책·논문', `<section class="sec">${readPane(p)}</section>`]
      ], 'share')}
      <section class="sec stack">
        ${example ? '<a class="btn" href="#/search">내 주제로 분석하기</a>' : '<button class="btn" type="button" data-act="share">결과 나누기</button><a class="btn line" href="#/search">다른 말로 다시 찾기</a>'}
        <div class="card soft row small"><img class="bk3d" src="img/book3d.webp?v=1" width="38" alt=""><span>제목 다음은 보고서예요. 『${esc(s['책 제목'] || '수업혁신사례연구대회 1등급 필승 전략')}』 ${esc(s['책 상태'] || '')} <a href="#/about">›</a></span></div>
      </section>
      ${foot()}`;
    if (!example && S.tabs.res === 'read') loadRead();
  }
  async function example() {
    let b; try { b = await ensureBoot(); } catch (_) { }
    try { const r = await fetch('data/example.json').then(x => x.json()); result(r); }
    catch (_) { view.innerHTML = errBox('예시를 불러오지 못했어요.', 'reload'); }
  }

  // ---------- 잠금 ----------
  function locked() {
    nav('search');
    const s = (S.boot && S.boot.settings) || {};
    view.innerHTML = `
      <section class="sec"><div class="card yellow row" style="gap:16px"><img src="img/satto.png" width="72" height="72" style="border-radius:36px" alt="">
        <div><h2 style="margin:0">코드로 입장해요</h2><span class="small">한 번 넣으면 이 기기에서는 계속 쓸 수 있어요.</span></div></div></section>
      ${validCred() ? '<section class="sec"><div class="ok">이 기기는 이미 입장했어요. <a href="#/search">제목 분석하러 가기 ›</a></div></section>' : `<section class="sec stack"><label class="lb" for="code-page">받은 코드 입력</label>${codeBox('page')}</section>`}
      <section class="sec"><h3 class="row" style="gap:8px">${ICON.shield}왜 코드를 받나요?</h3>
        <p class="small" style="color:var(--ink2)">'관심 키워드' 통계는 실제로 연구대회를 준비하는 선생님들의 검색으로 만들어요. <b>통계의 신뢰성을 확보하기 위해</b> 코드를 받은 선생님께 열어 드려요.</p></section>
      <section class="sec stack">
        <h2 style="margin:0">코드 받는 곳</h2><div class="small mute">편한 곳 한 군데만 들러 주세요.</div>
        <div class="notice">${ICON.shield}<span>${esc(s['코드 안내 문구'] || '통계의 신뢰도를 위해 코드는 주기적으로 바뀌어요. 받으신 코드는 다른 분과 공유하지 말아 주세요. 한 번 넣으면 이 기기에서는 계속 쓸 수 있어요.')}</span></div>
        <div class="card stack" style="gap:10px"><b class="row" style="gap:10px"><span class="ic ic-ig sm" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="#fff" stroke="none"/></svg></span>인스타그램 @ssattosam</b>
          <div class="row small"><span class="step">1</span><span><b>@ssattosam을 팔로우</b>하고 아래 게시물에 <b>'코드'로 댓글</b>을 달아 주세요</span></div>
          <div class="row small"><span class="step">2</span><span>사또샘이 <b>DM으로 코드</b>를 보내 드려요</span></div>
          <a class="link" href="${esc(CODE_INSTA)}" target="_blank" rel="noopener">댓글 달 게시물 열기 ›</a></div>
        <div class="card stack" style="gap:10px"><b class="row" style="gap:10px"><span class="ic ic-bl sm" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H13l-3.5 3.6V16h-3A2.5 2.5 0 0 1 4 13.5z" fill="#fff"/><text x="12" y="12.9" text-anchor="middle" font-size="7.2" font-weight="900" fill="#03A94E" font-family="Arial,sans-serif">blog</text></svg></span>네이버 블로그</b>
          <div class="row small"><span class="step">1</span><span>블로그를 <b>이웃추가</b>하고 <b>아래 글에 댓글</b>을 남겨 주세요</span></div>
          <div class="row small"><span class="step">2</span><span>사또샘이 확인하고 <b>코드</b>를 보내 드려요</span></div>
          <a class="link" href="${esc(CODE_POST)}" target="_blank" rel="noopener">댓글 남길 글 열기 ›</a></div>
      </section>
      ${foot()}`;
  }

  // 내 기록 › 내 설계도 (설계실에서 확정한 것, 이 기기에만)
  function dsSaved() { try { const l = JSON.parse(localStorage.getItem('satto_dsSaved') || '[]'); return Array.isArray(l) ? l : []; } catch (_) { return []; } }
  function dsSavedHtml() {
    if (!store.get('dsCode', null)) return '';
    const l = dsSaved();
    return `<section class="sec stack"><h3>내 설계도</h3>
      ${l.length ? l.map((s, i) => { const d = new Date(s.at); return `<div class="card dsv"><div class="between"><span><b>${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} 확정</b>${i === 0 ? ' <span class="dsv-new">최근</span>' : ''}<br><span class="tiny mute">${s.total}쪽 · ${esc(({ 보색: '보색', 유사색: '유사색', 명암: '흑백 명암' })[s.scheme] || '')} ${s.n}색</span></span><span class="dsv-dots">${(s.colors || []).map(c => `<i style="background:${esc(c)}"></i>`).join('')}</span></div>
        <div class="dsv-act"><button type="button" class="btn line" data-act="dsv-open" data-i="${i}">열기</button><button type="button" class="btn line" data-act="dsv-down" data-i="${i}">내려받기</button><button type="button" class="dsv-del" data-act="dsv-del" data-i="${i}" aria-label="지우기">지우기</button></div></div>`; }).join('')
        : '<p class="small mute">수업 설계 미리보기에서 [이 설계로 확정하기]를 누르면 여기에 담겨요.</p>'}
      <p class="tiny mute" style="margin:0">최근 5개까지 이 기기에만 저장돼요.</p></section>`;
  }
  function dsvLoad(i, v) {
    const s = dsSaved()[i]; if (!s) return;
    const cur = JSON.parse(localStorage.getItem('satto_ds') || 'null');
    if (cur && cur.at && cur.at > s.at && !confirm('지금 수업 설계에 있는 설계를 이 설계로 바꿀까요?')) return;
    localStorage.setItem('satto_ds', JSON.stringify(s.data));
    if (window.SattoDesign) delete window.SattoDesign;
    location.hash = '#/design?v=' + v;
  }
  // ---------- 내 기록 ----------
  async function records() {
    nav('search');
    if (!validCred()) { view.innerHTML = `<div class="empty"><img src="img/satto.png" alt=""><p>코드로 입장하면 이 기기에서 한 검색을 다시 볼 수 있어요.</p></div><section class="sec stack"><label class="lb" for="code-rec">받은 코드 입력</label>${codeBox('rec')}</section>`; return; }
    view.innerHTML = loading(3);
    await loadMe();
    const h = (S.me && S.me.history) || [];
    const drafts = store.get('drafts', []);
    view.innerHTML = `
      <section class="sec stack"><h2 style="margin:0">내 기록</h2><div class="small mute">이 기기에서 한 검색이에요 · 횟수 제한 없음<br><span class="tiny">기기 번호 ${esc(S.id)}</span></div></section>
      <section class="sec stack"><h3>지난 검색</h3>
        ${h.length ? h.map((x, i) => `<button type="button" class="card between" style="width:100%;text-align:left;background:#fff;cursor:pointer" data-act="replay" data-i="${i}"><span><b>${esc([x.params.C, x.params.A, x.params.B].filter(Boolean).join(' · '))}</b><br><span class="tiny mute">${x.params.contest && x.params.contest !== '수업혁신' ? esc(x.params.contest) + ' · ' : ''}${esc(x.params.level)}${x.params.area ? ' · ' + esc(x.params.area) : ''}</span></span><span class="blue b small">다시 보기 ›</span></button>`).join('') : '<p class="small mute">아직 검색 기록이 없어요.</p>'}
</section>
      ${dsSavedHtml()}
      <section class="sec stack"><h3>내 제목 초안</h3>
        ${drafts.length ? drafts.map((d, i) => `<div class="card between"><span><b>${esc(d.title)}</b><br><span class="tiny mute">v${drafts.length - i} · ${d.title.length}자</span></span></div>`).join('') : '<p class="small mute">제목 초안을 적어 분석하면 이 기기에 저장돼요.</p>'}
        <p class="tiny mute" style="margin:0">초안은 이 기기에만 저장되고 서버로 보내지 않아요.</p></section>
      <section class="sec"><button class="btn line" type="button" data-act="logout">이 기기에서 나가기</button></section>${foot()}`;
  }
  async function replay(i) {
    const x = S.me && S.me.history && S.me.history[i];
    if (!x) return;
    view.innerHTML = loading(4);
    try { const r = await api('replay', x.params, true); r.params = x.params; S.result = r; store.set('lastResult', r); location.hash = '#/result'; if (location.hash === '#/result') result(); }
    catch (e) { if (!e.quiet) view.innerHTML = errBox(e.msg, 'reload'); }
  }

  // ---------- 수상작 통계 ----------
  // 통계 메뉴 안에서 수상작 통계 ↔ 관심 키워드
  function statSwitch(cur) {
    return `<div class="stat-switch" role="tablist" aria-label="통계 고르기"><a role="tab" href="#/stats" class="${cur === 'stats' ? 'on' : ''}" aria-selected="${cur === 'stats'}">수상작 통계</a><a role="tab" href="#/trend" class="${cur === 'trend' ? 'on' : ''}" aria-selected="${cur === 'trend'}">관심 키워드</a></div>`;
  }
  async function stats() {
    nav('stats');
    try { await ensureBoot(); } catch (_) { }
    const st = store.get('statsF', { level: S.level, area: '' });
    st.contest = contestNow(st.contest || '수업혁신'); st.level = fixLevel(st.level || S.level, st.contest);
    if (st.contest !== '수업혁신') st.area = '';
    store.set('statsF', st);
    view.innerHTML = `${statSwitch('stats')}<section class="sec stack">${contestBar(st.contest, 'stats-contest')}<div class="between"><h2 style="margin:0">수상작 통계</h2>${levelSeg(st.level, 'stats-level', levelsOf(st.contest))}</div>
      ${st.contest === '수업혁신' ? `<div class="chips">${['', '교과', '융합', '창체'].map(a => `<button type="button" class="chip s ${st.area === a ? 'on' : ''}" data-act="stats-area" data-v="${a}">${a || '전체'}</button>`).join('')}</div>` : `<div class="tiny mute">${esc(CONTEST_FULL[st.contest])}${st.level === '중등' ? ' · 중등에는 고등·특수학교도 함께 담았어요' : ''}</div>`}</section><div id="sbody">${loading(4)}</div>`;
    let d;
    try { d = await api('stats', Object.assign({}, st, validCred() ? { token: S.id } : {})); } catch (e) { $('#sbody').innerHTML = errBox(e.msg, 'reload'); return; }
    if (!validCred() || d.masked) return statsLocked(d);
    S.statsData = d;
    renderStats();
  }
  // ---------- 수상작 통계 조각 ----------
  const PLACE = { C: ['주제', '#100D0D'], A: ['방법', '#6B6660'], B: ['역량', '#C99A00'] };
  function ptag(p) { const x = PLACE[p]; return x ? `<span class="ptag" style="color:${x[1]};border-color:${x[1]}">${x[0]}</span>` : ''; }
  function spark(tr) {
    const W = 64, H = 22, mx = Math.max.apply(null, tr.concat([1]));
    const pts = tr.map((v, i) => `${(i * (W - 4) / (tr.length - 1) + 2).toFixed(1)},${(H - 3 - v / mx * (H - 6)).toFixed(1)}`).join(' ');
    const up = tr[tr.length - 1] >= tr[0];
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><polyline fill="none" stroke="${up ? '#100D0D' : '#A39E95'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/></svg>`;
  }
  function renderStats(keep) {
    const d = S.statsData, box = $('#sbody'); if (!d || !box) return;
    const y = scrollY;
    box.innerHTML = (d.g1 ? `<section class="sec" style="padding-top:14px">${statsMineBar(d)}</section>` : '') + statsBody(d);
    drawLine();
    if (keep) window.scrollTo(0, y);
  }
  function jo(w, a, b) { const t = String(w), c = t.charCodeAt(t.length - 1) - 44032; if (c < 0 || c > 11171) return b; const f = c % 28; return f && !(a === '으로' && f === 8) ? a : b; }
  // ---------- 수상작 통계 (2026-12 개편): 결론 → 그래프 → 읽는 법·내 제목에는 ----------
  const STAT_CH = [['st-c1', '담는 말'], ['st-c2', '쓰는 법'], ['st-c3', '흐름'], ['st-c4', '비결'], ['st-ref', '참고']];
  function statMine() { return (store.get('statsMine', []) || []).slice(0, 2); }
  function freq(pct, n, small) {
    if (small) { const k = Math.round(pct * n / 100); return `${n}편 중 ${k}편`; }
    const t = Math.round(pct / 10);
    return t >= 1 ? `10편 중 ${t}편` : `100편 중 ${Math.max(1, Math.round(pct))}편`;
  }
  function relTag(n, small) { return `<em class="${small ? 'low' : 'ok'}">${fmt(n)}편 · ${small ? '편수가 적어요' : '넉넉해요'}</em>`; }
  function sCard(kind, cap, rel, head, body, read) {
    return `<div class="${kind}-card st-card"><div class="st-cap"><span>${cap}</span>${rel || ''}</div>${head ? `<p class="st-head">${head}</p>` : ''}${body}${read ? `<div class="st-read">${read}</div>` : ''}</div>`;
  }
  function readLine(lab, txt, tip) { return `<p class="${tip ? 'tip' : ''}"><b class="lab">${lab}</b>${txt}</p>`; }
  function hbars(rows, opt) {
    opt = opt || {}; const mine = statMine();
    const max = opt.max || Math.max.apply(null, rows.map(r => r.v).concat([1]));
    const top = Math.max.apply(null, rows.filter(r => !r.dim).map(r => r.v).concat([0]));
    return `<div class="st-bars">${rows.map(r => { const me = mine.indexOf(r.key) >= 0; return `<div class="st-br${me ? ' me' : ''}${r.dim ? ' dim' : ''}${!r.dim && r.v === top && top > 0 ? ' tp' : ''}"><span class="k">${esc(r.label || r.key)}${me ? ' ●' : ''}</span><span class="t"><i style="width:${Math.max(2, Math.min(100, r.v / max * 100))}%"></i>${opt.avg != null ? `<b class="avg" style="left:${Math.min(100, opt.avg / max * 100)}%"></b>` : ''}</span><span class="v">${r.txt != null ? r.txt : r.v + '%'}</span></div>`; }).join('')}</div>`;
  }
  function statsSummary(d, small) {
    const out = [], ties = d.top.filter(t => t.pct === d.top[0].pct && t.pct > 0).slice(0, 2);
    if (ties.length) out.push(`1등급에서 가장 많이 쓴 말은 <b>${ties.map(t => `'${esc(t.key)}'`).join('·')}</b>, ${freq(ties[0].pct, d.g1, small)}${small ? '' : '꼴'}이에요.`);
    if (d.rising && d.rising[0]) { const r = d.rising[0]; out.push(`'${esc(r.key)}'${jo(r.key, '은', '는')} ${d.firstYear}→${d.year}년 <b>${Math.round(r.from)}% → ${Math.round(r.to)}%</b>, 가장 빨리 뜨는 말이에요.`); }
    else if (d.falling && d.falling[0]) { const f = d.falling[0]; out.push(`'${esc(f.key)}'${jo(f.key, '은', '는')} ${d.firstYear}→${d.year}년 <b>${Math.round(f.from)}% → ${Math.round(f.to)}%</b>로 가장 많이 줄었어요.`); }
    if (d.lenDist) out.push(`1등급 <b>${freq(d.lenDist.inPct, d.g1, small)}</b>은 ${d.lenDist.lo}~${d.lenDist.hi}자 길이예요.`);
    if (!out.length) return '';
    const src = `${esc(d.contestName || d.contest)} ${esc(d.level)}${d.area ? ' ' + esc(d.area) : ''} · ${esc(d.baseLabel || '')} 기준${d.pooled ? ' (한 해 1등급이 적어 4년을 합쳤어요)' : ''}${(d.hiddenNames || []).length ? ` · ${d.hiddenNames.map(k => `'${esc(k)}'`).join('·')}은 너무 흔해 통계에서 뺐어요` : ''}`;
    return `<section class="sec stack st-sec" style="gap:14px">${secHead('SUMMARY', '한눈에 읽기')}
      <div class="st-sum">${out.map((t, i) => `<div class="st-sum-row"><span class="n">${i + 1}</span><p>${t}</p></div>`).join('')}<div class="st-src">${src}</div>
      ${small ? '<div class="st-warn">1등급 편수가 적어요. 숫자는 경향으로만 봐 주세요.</div>' : ''}</div>
      </section><div class="jump st-chap-bar"><div class="seg st-chap" role="tablist">${STAT_CH.map((c, i) => `<button type="button" class="${c[0] === (S.stCh || 'st-c1') ? 'on' : ''}" data-act="st-jump" data-v="${c[0]}"><i>0${i + 1}</i>${c[1]}</button>`).join('')}</div></div>`;
  }
  function statsMineBar(d) {
    const mine = statMine(), keys = d.keys || [];
    return `<div class="st-mine"><span class="lb">내 키워드</span>${mine.map(k => `<button type="button" class="st-kw" data-act="st-mine-del" data-v="${esc(k)}">${esc(k)} ×</button>`).join('')}
      ${mine.length < 2 ? `<button type="button" class="st-add" data-act="st-mine-open">+ 추가</button>` : ''}</div>
      <div class="st-pick" id="st-pick" hidden><div class="chips">${keys.map(k => `<button type="button" class="chip s ${mine.indexOf(k) >= 0 ? 'on' : ''}" data-act="st-mine-add" data-v="${esc(k)}">${esc(k)}</button>`).join('')}</div></div>`;
  }
  function statsBody(d, preview) {
    if (!d.g1) {
      const mx = Math.max.apply(null, d.byYear.map(y => y.n).concat([1]));
      return `<section class="sec"><div class="card soft stack" style="gap:6px"><b>${d.year}년 ${esc(d.level)} ${esc(d.area || '')} 1등급 수상작이 아직 없어요</b><span class="small mute">'전체'를 고르면 더 많은 수상작으로 볼 수 있어요.</span></div></section>
        <section class="sec"><h2>해마다 수상작 수</h2><p class="small mute" style="margin:0 0 10px">진한 부분이 1등급이에요</p><div class="card"><div class="trend stack-col" style="height:140px">${d.byYear.map(y => `<div><span class="v">${y.n}</span><span class="col2" style="height:${Math.max(4, y.n / mx * 96)}px"><i style="height:${y.n ? y.g1 / y.n * 100 : 0}%"></i></span><span class="y">${y.year}<br>1등급 ${y.g1}</span></div>`).join('')}</div></div></section>${foot()}`;
    }
    const small = d.g1 < 20, mine = statMine(), when = d.pooled ? '4년간' : d.year;
    const rel = relTag(d.g1, small);
    // 01 담는 말
    const top = d.top.slice(0, 6), t0 = top[0], ties = top.filter(t => t.pct === t0.pct).slice(0, 2);
    const extraMine = mine.filter(k => !top.find(t => t.key === k) && d.all && d.all[k] != null).map(k => ({ key: k, v: d.all[k] }));
    const docsOn = Math.max(0, Math.min(10, Math.round(t0.pct / 10)));
    const c1a = sCard('show', '가장 많이 쓴 말', rel,
      `${ties.map(t => `'${esc(t.key)}'`).join('·')}${ties.length > 1 ? ' 공동 1위' : ''}<br>1등급 <b>${freq(t0.pct, d.g1, small)}</b>`,
      `<div class="st-docs">${Array.from({ length: 10 }, (_, k) => `<i class="${k < docsOn ? 'on' : ''}"></i>`).join('')}</div>${hbars(top.map(t => ({ key: t.key, v: t.pct }))
        .concat(extraMine.map(x => ({ key: x.key, v: x.v, label: x.key }))))}`,
      readLine('읽는 법', `${when} 1등급 제목 ${fmt(d.g1)}편 가운데 그 말이 들어간 비율이에요.`) +
      (small ? '' : readLine('내 제목에는', t0.pct >= 20 ? `'${esc(t0.key)}'${jo(t0.key, '은', '는')} 1위지만 이미 ${freq(t0.pct, d.g1)}이 써요. 무엇을 하는 수업인지 한 단어를 더 붙여야 눈에 띄어요.` : `1위도 ${freq(t0.pct, d.g1)}뿐이에요. 한 말에 몰리지 않은 대회라 내 수업의 색을 그대로 드러내도 좋아요.`, true)));
    const pairs = (d.pairs || []).slice(0, 4);
    const pm = pairs.find(p => mine.indexOf(p.a) >= 0 || mine.indexOf(p.b) >= 0);
    const c1b = pairs.length ? sCard('plain', '함께 쓴 짝꿍 키워드', `<em>1등급 ${fmt(d.g1)}편 중</em>`, '',
      `<div>${pairs.map(p => `<div class="st-pair"><span class="k${mine.indexOf(p.a) >= 0 ? ' me' : ''}">${esc(p.a)}</span><span class="pp">+</span><span class="k${mine.indexOf(p.b) >= 0 ? ' me' : ''}">${esc(p.b)}</span><span class="v">${p.n}편<small>${p.pct}%</small></span></div>`).join('')}</div>`,
      pm ? (() => { const x = mine.indexOf(pm.a) >= 0 ? pm.a : pm.b, y = x === pm.a ? pm.b : pm.a; return readLine('내 제목에는', `'${esc(x)}'${jo(x, '은', '는')} '${esc(y)}'${jo(y, '과', '와')} 가장 자주 짝지었어요.`, true); })()
        : readLine('읽는 법', `한 제목에 두 말이 함께 들어간 1등급 편수예요. '${esc(pairs[0].a)}'+'${esc(pairs[0].b)}' 조합이 가장 많아요.`)) : '';
    // 02 쓰는 법
    const L = d.lenDist;
    let c2a = '';
    if (L) {
      const mx = Math.max.apply(null, L.bins.map(b => b.n).concat([1]));
      const inBin = b => b.from + 9 >= L.lo && b.from <= L.hi;
      const idx = L.bins.map((b, k) => inBin(b) ? k : -1).filter(k => k >= 0);
      c2a = sCard('show', '제목 길이', rel, `1등급 <b>${freq(L.inPct, d.g1, small)}</b>은<br>${L.lo}~${L.hi}자예요`,
        `<div class="st-hist">${idx.length ? `<span class="band" style="left:calc(100% / 7 * ${idx[0]});width:calc(100% / 7 * ${idx.length})"></span>` : ''}${L.bins.map(b => `<div class="${inBin(b) ? 'in' : ''}"><i style="height:${Math.max(3, b.n / mx * 100)}%"></i><span>${b.from}${b.from === 80 ? '+' : ''}자</span></div>`).join('')}</div>`,
        readLine('읽는 법', `노란 막대가 1등급이 몰린 구간이에요. 평균은 ${L.avg}자${d.avgOthers ? `, 2·3등급은 ${d.avgOthers}자` : ''}예요.`) +
        (d.shape ? readLine('제목 모양', `부제(:)·따옴표를 쓴 제목은 1등급 ${d.shape.g1}% · 2·3등급 ${d.shape.others}%예요.`) : '') +
        (small ? '' : readLine('내 제목에는', `초안이 ${L.hi}자를 넘으면 꾸밈말을 하나 덜어 보세요.`, true)));
    }
    const ends = d.endings.filter(e => e.end !== '기타').slice(0, 5);
    const sum = (d.slots || []).reduce((t, n) => t + n, 0);
    const c2b = (ends.length || sum) ? sCard('plain', '끝맺음과 세 자리', `<em>${when} 1등급</em>`, '',
      (ends.length ? `<div class="st-sub">끝맺음</div>${hbars(ends.map(e => ({ key: e.end, label: /영어/.test(e.end) ? '영어 (UP·ON 등)' : '~' + e.end.replace(/^~/, ''), v: e.pct })))}` : '') +
      (sum ? `<div class="st-sub">주제·방법·역량을 몇 자리 담았나</div>${hbars([['세 자리 모두', d.slots[3]], ['두 자리', d.slots[2]], ['한 자리', d.slots[1]]].map(x => ({ key: x[0], v: Math.round(x[1] / sum * 1000) / 10 })))}` : ''),
      ends[0] ? readLine('읽는 법', `가장 많은 끝맺음은 '${esc(ends[0].end.replace(/^~/, ''))}'(${ends[0].pct}%)예요.${sum ? ` 세 자리를 모두 담은 1등급은 ${Math.round(d.slots[3] / sum * 100)}%예요.` : ''}`) : '') : '';
    // 03 흐름
    const rs = d.rising || [], fs = d.falling || [];
    const c3a = (rs.length || fs.length) ? sCard('show', '뜨는 말 · 지는 말', `<em>${d.firstYear}→${d.year}년 1등급</em>`,
      rs[0] ? `'${esc(rs[0].key)}' <b>${Math.round(rs[0].from)}% → ${Math.round(rs[0].to)}%</b><br>가장 빨리 뜨는 말` : `'${esc(fs[0].key)}' ${Math.round(fs[0].from)}% → ${Math.round(fs[0].to)}%`,
      `<div class="st-moves">${rs.length ? `<div><div class="st-sub up">▲ 뜨는 말</div>${rs.map(m => `<div class="st-mv${mine.indexOf(m.key) >= 0 ? ' me' : ''}"><span>${esc(m.key)}</span><span>${Math.round(m.from)}% → <b>${Math.round(m.to)}%</b></span></div>`).join('')}</div>` : ''}
        ${fs.length ? `<div><div class="st-sub down">▼ 지는 말</div>${fs.map(m => `<div class="st-mv${mine.indexOf(m.key) >= 0 ? ' me' : ''}"><span>${esc(m.key)}</span><span>${Math.round(m.from)}% → <b>${Math.round(m.to)}%</b></span></div>`).join('')}</div>` : ''}</div>`,
      readLine('읽는 법', `${d.firstYear}년과 ${d.year}년 1등급 제목 속 비율을 견줬어요.`) + (fs[0] ? readLine('내 제목에는', `'${esc(fs[0].key)}'처럼 줄어드는 말은 흔해졌다는 뜻일 수 있어요. 쓴다면 새로운 각도를 붙여 보세요.`, true) : '')) : '';
    const lineSel = d.top.map(t => t.key), mineIn = mine.filter(k => lineSel.indexOf(k) >= 0);
    const onKeys = mineIn.concat(lineSel.filter(k => mineIn.indexOf(k) < 0)).slice(0, 3);
    const c3b = sCard('plain', '연도별 변화', `<em>말을 눌러 4개까지</em>`, '',
      `<div class="chips" id="lineKeys">${d.top.map(t => `<button type="button" class="chip s ${onKeys.indexOf(t.key) >= 0 ? 'on' : ''}" data-act="line-key" data-v="${esc(t.key)}">${esc(t.key)}</button>`).join('')}</div>
      <div id="lineChart" class="line-wrap">${preview ? '<svg viewBox="0 0 340 180" width="100%"><polyline fill="none" stroke="#100D0D" stroke-width="3" points="30,110 130,100 230,50 330,55"/><polyline fill="none" stroke="#C3121B" stroke-width="3" points="30,160 130,140 230,138 330,90"/></svg>' : ''}</div>`,
      readLine('읽는 법', '해마다 1등급 제목 중 그 말이 들어간 비율(%)이에요.') + (d.byYear.some(y => y.g1 < 10) ? readLine('조심할 점', `해마다 1등급이 ${d.byYear.map(y => y.g1).join('·')}편이라 선이 크게 출렁여요.`) : ''));
    // 04 1등급 비결
    let c4a = '';
    const lf = d.lift;
    if (lf) {
      const myL = lf.rows.find(r => mine.indexOf(r.key) >= 0);
      const pick = lf.rows.slice(0, 3).concat(myL && lf.rows.indexOf(myL) >= 3 ? [myL] : []).concat([lf.rows[lf.rows.length - 1]]);
      const uniq = pick.filter((r, k) => pick.indexOf(r) === k);
      const hd = myL || lf.rows[0], max = Math.max(lf.rows[0].pct, lf.avg) * 1.15;
      c4a = sCard('show', '말별 1등급 비율', `<em class="low">말마다 15편 이상만</em>`,
        `'${esc(hd.key)}'${jo(hd.key, '을', '를')} 쓴 수상작의<br><b>${Math.round(hd.pct)}%</b>가 1등급`,
        hbars(uniq.map(r => ({ key: r.key, v: r.pct, txt: Math.round(r.pct) + '%', dim: r.pct < lf.avg - 5 })), { max: max, avg: lf.avg }),
        readLine('읽는 법', `같은 기준 수상작 ${fmt(lf.base)}편에서 그 말을 쓴 제목 중 1등급 비율이에요. 검은 세로선이 평균(${Math.round(lf.avg)}%)이에요.`) +
        readLine('조심할 점', '말 하나가 등급을 정하지는 않아요. 경향으로만 봐 주세요.', true));
    }
    const lc = d.levelCmp;
    let c4b = '';
    if (lc) {
      const myR = lc.all.filter(r => mine.indexOf(r.key) >= 0 && !lc.rows.some(x => x.key === r.key));
      const rows = lc.rows.concat(myR).slice(0, 4), me = lc.levels.indexOf(d.level);
      const big = rows[0], hiIdx = big.vals.indexOf(Math.max.apply(null, big.vals));
      c4b = sCard('plain', `${lc.levels.join('과 ')}은 다를까`, `<em>각 학교급 1등급 기준</em>`, '',
        `<div class="st-cmp" style="grid-template-columns:1fr repeat(${lc.levels.length},60px)"><span></span>${lc.levels.map((l, k) => `<span class="h${k === me ? ' cur' : ''}">${l}</span>`).join('')}
          ${rows.map(r => { const mx = Math.max.apply(null, r.vals); return `<span class="k${mine.indexOf(r.key) >= 0 ? ' me' : ''}">${esc(r.key)}${mine.indexOf(r.key) >= 0 ? ' ●' : ''}</span>${r.vals.map(v => `<span class="c${v === mx && r.gap >= 5 ? ' hi' : ''}">${Math.round(v)}%</span>`).join('')}`; }).join('')}</div>`,
        readLine('읽는 법', `'${esc(big.key)}'${jo(big.key, '은', '는')} ${lc.levels[hiIdx]}에서 가장 자주 보여요(${Math.round(big.vals[hiIdx])}%). 학교급마다 1등급의 화두가 달라요.`)
        + (lc.n.some(n => n < 20) ? readLine('편수', lc.levels.map((l, k) => `${l} ${lc.n[k]}편`).join(' · ')) : ''));
    }
    // 참고
    const maxN = Math.max.apply(null, d.byYear.map(y => y.n).concat([1])), maxR = Math.max.apply(null, d.regions.map(r => r.n).concat([1]));
    const ref = `<section class="sec stack st-sec" id="st-ref" ${(S.stCh || 'st-c1') === 'st-ref' ? '' : 'hidden'}>${secHead('MORE', '참고 통계')}<div class="st-duo">
      ${sCard('plain', '해마다 수상작 수', '<em>진한 부분이 1등급</em>', '', `<div class="trend stack-col" style="height:130px">${d.byYear.map(y => `<div><span class="v">${y.n}</span><span class="col2" style="height:${Math.max(4, y.n / maxN * 90)}px"><i style="height:${y.n ? y.g1 / y.n * 100 : 0}%"></i></span><span class="y">${y.year}<br>1등급 ${y.g1}</span></div>`).join('')}</div>`)}
      ${d.regions && d.regions.length ? sCard('plain', '1등급이 많은 지역', `<em>${when}</em>`, '', hbars(d.regions.map(r => ({ key: r.region, v: r.n, txt: r.n + '편' })))) : ''}
    </div></section>`;
    const chap = (id, eye, title, a, b) => (a || b) ? `<section class="sec stack st-sec" id="${id}" ${preview || (S.stCh || 'st-c1') === id ? '' : 'hidden'}>${secHead(eye, title)}${a && b ? SWIPE_HINT : ''}<div class="st-duo">${a}${b}</div></section>` : '';
    return `${preview ? '' : statsSummary(d, small)}
      ${chap('st-c1', '01 담는 말', '1등급은 어떤 말을 담았을까', c1a, c1b)}
      ${chap('st-c2', '02 쓰는 법', '1등급은 어떻게 썼을까', c2a, c2b)}
      ${chap('st-c3', '03 흐름', '어떤 말이 뜨고 질까', c3a, c3b)}
      ${chap('st-c4', '04 1등급 비결', '무엇이 1등급을 가를까', c4a, c4b)}
      ${preview ? '' : ref + `<section class="sec"><a class="card yellow between" style="text-decoration:none;color:var(--ink)" href="#/trend"><span><b>지금 선생님들은 무엇을 찾을까?</b><br><span class="small">관심 키워드 순위 보기</span></span><span class="b">›</span></a></section>${foot()}`}`;
  }
  // 로그인 전: 큰 숫자만 보이고 나머지는 자리만 채운 가짜를 흐리게
  function statsLocked(d) {
    const K = '수업 키워드', yr = d.year || 2026, ys = [yr - 3, yr - 2, yr - 1, yr];
    const fake = { level: '중등', area: '', year: yr, years: ys, firstYear: ys[0], g1: 85, avgLength: 46, avgOthers: 47,
      top: [59, 28, 28, 26, 19, 17, 15, 13].map((p, i) => ({ key: K, place: ['A', 'C', 'C', 'A', 'C', 'C', 'B', 'B'][i], pct: p, trend: i % 3 ? [p + 9, p + 6, p + 3, p] : [p - 18, p - 12, p - 6, p] })),
      rising: [[0, 28], [0, 26], [41, 59]].map(x => ({ key: K, place: 'C', from: x[0], to: x[1] })),
      falling: [[32, 13], [36, 19], [14, 4]].map(x => ({ key: K, place: 'B', from: x[0], to: x[1] })),
      edge: [[28, 20], [26, 19], [28, 22]].map(x => ({ key: K, place: 'C', g1: x[0], others: x[1], diff: x[0] - x[1] })),
      slots: [2, 13, 25, 45], placeShare: [{ place: 'C', pct: 73 }, { place: 'A', pct: 81 }, { place: 'B', pct: 79 }],
      endings: [['○○기', 25], ['○○기', 12], ['○○기', 7], ['○○기', 4], ['○○기', 2]].map(e => ({ end: e[0], n: e[1], pct: Math.round(e[1] / 85 * 1000) / 10 })),
      keys: [K], all: {}, hiddenNames: [],
      pairs: [9, 9, 9, 6].map(n => ({ a: K, b: K, n: n, pct: Math.round(n / 85 * 1000) / 10 })),
      lenDist: { bins: [5, 19, 30, 21, 6, 3, 1].map((n, k) => ({ from: 20 + k * 10, n: n })), lo: 35, hi: 60, inPct: 75, avg: 46 },
      shape: { g1: 45, others: 39 },
      lift: { avg: 33, base: 255, rows: [41, 41, 39, 19].map(p => ({ key: K, n: 50, g1: 20, pct: p })) },
      levelCmp: { levels: ['초등', '중등'], n: [153, 85], rows: [[7, 19], [12, 0], [11, 1]].map(v => ({ key: K, vals: v, gap: Math.abs(v[0] - v[1]) })), all: [] },
      regions: [32, 8, 7, 7, 7].map(n => ({ region: '지역', n: n })),
      byYear: ys.map((y, i) => ({ year: y, n: [65, 151, 189, 255][i], g1: [22, 51, 63, 85][i] })) };
    $('#sbody').innerHTML = `
      <section class="sec"><div class="big-stats">
        <div><div class="num">${fmt(d.total)}<small>편</small></div><div class="small b mute">2023~${d.year} 수상작</div></div>
        <div><div class="num blue">${d.avgLength}<small>자</small></div><div class="small b mute">${d.year} 1등급 평균 길이</div></div>
      </div></section>
      <div class="veil stats-veil"><div class="veil-in" aria-hidden="true">${statsBody(fake, true)}</div>
      <div class="veil-over">${gateCard('코드로 입장하면 통계가 보여요', '한눈에 읽기, 짝꿍 키워드, 제목 길이, 뜨는 말·지는 말, 말별 1등급 비율, 학교급 비교까지 볼 수 있어요.', 'stats')}</div>
      </div>
      ${foot()}`;
  }
  const LINE_COLORS = ['#100D0D', '#E0AE00', '#A39E95', '#6B6660'];
  function drawLine() {
    const d = S.statsData, box = $('#lineChart');
    if (!d || !box) return;
    const keys = $$('#lineKeys .chip.on').map(b => b.dataset.v).slice(0, 4);
    $$('#lineKeys .chip').forEach(b => { const i = keys.indexOf(b.dataset.v); b.style.background = i >= 0 ? LINE_COLORS[i] : ''; b.style.borderColor = i >= 0 ? LINE_COLORS[i] : ''; b.style.color = i === 1 || i === 2 ? '#100D0D' : ''; });
    const series = keys.map(k => d.top.find(t => t.key === k)).filter(Boolean);
    if (!series.length) { box.innerHTML = '<p class="small mute">위에서 말을 골라 주세요.</p>'; return; }
    const W = 340, H = 210, L = 34, R = 14, T = 16, B = 30;
    const top = Math.max.apply(null, series.map(t => Math.max.apply(null, t.trend))), step = top > 40 ? 20 : 10;
    const max = Math.max(step * 2, Math.ceil(top / step) * step);
    const x = i => L + i * (W - L - R) / (d.years.length - 1), y = v => T + (1 - v / max) * (H - T - B);
    let g = '';
    for (let v = 0; v <= max; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#EEE"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="#6B6B6B">${Math.round(v)}</text>`;
    d.years.forEach((yr, i) => g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#6B6B6B">${yr}</text>`);
    series.forEach((t, si) => {
      const c = LINE_COLORS[si];
      g += `<polyline fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" points="${t.trend.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>`;
      t.trend.forEach((v, i) => g += `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#fff" stroke="${c}" stroke-width="2"><title>${esc(t.key)} ${d.years[i]}년 ${v}%</title></circle>`);
    });
    const legend = series.map((t, si) => { const a = t.trend[0], z = t.trend[t.trend.length - 1]; return `<div class="kv small"><span class="row" style="gap:8px"><i style="width:12px;height:12px;border-radius:6px;background:${LINE_COLORS[si]};display:inline-block"></i><b>${esc(t.key)}</b></span><span>${Math.round(a)}% → <b>${Math.round(z)}%</b> ${z > a ? '<span class="up b">▲</span>' : z < a ? '<span class="down b">▼</span>' : ''}</span></div>`; }).join('');
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="연도별 1등급 비중 변화">${g}</svg><div>${legend}</div>`;
  }

  // ---------- 관심 키워드 ----------
  async function trend() {
    nav('trend');
    try { await ensureBoot(); } catch (_) { }
    const tf = store.get('trendF', { level: S.level }); tf.includeWC = true;
    tf.contest = contestNow(tf.contest); tf.level = fixLevel(tf.level || S.level, tf.contest);
    view.innerHTML = `${statSwitch('trend')}<section class="sec stack"><div class="between"><h2 style="margin:0">관심 키워드</h2>${levelSeg(tf.level, 'trend-level', levelsOf(tf.contest))}</div>
      ${contestBar(tf.contest, 'trend-contest')}
      <div class="small mute"><b style="color:var(--ink)">${esc(CONTEST_FULL[tf.contest] || tf.contest)} · ${esc(tf.level)}</b> · 이 대회를 준비하는 선생님들이 고른 키워드만 모았어요.</div></section><div id="tbody">${loading(4)}</div>`;
    let d;
    try { d = await api('trend', Object.assign({}, tf, validCred() ? { token: S.id } : {})); } catch (e) { $('#tbody').innerHTML = errBox(e.msg, 'reload'); return; }
    if (!validCred() || d.masked) return trendLocked(d);
    const total = d.list.reduce((s, x) => s + x.people, 0);
    const ch = x => x.change === 'new' ? '<span class="c up">NEW</span>' : x.change > 0 ? `<span class="c up">▲ ${x.change}</span>` : x.change < 0 ? `<span class="c down">▼ ${-x.change}</span>` : '<span class="c mute">–</span>';
    const rank = `      <section class="sec"><h2>작년과 올해 순위</h2><p class="small mute" style="margin:0 0 6px">${esc(d.month)} 모음 · 검색 횟수 기준 · 2026년 검색도 2027년에 넣어 셈</p>
        ${d.list.length ? `<div>${d.list.map(x => `<div class="rank-row"><span class="n">${x.rank}</span><span class="w">${esc(x.key)}</span><span class="small mute">${fmt(x.people)}회</span>${ch(x)}</div>`).join('')}</div>` : '<div class="empty" style="padding:28px 0">이번 달 검색이 아직 없어요.</div>'}
      </section>`;
    const quiet = `      <section class="sec"><h2>덜 붐비는 주제</h2>
        ${total >= 30 && d.quiet.length ? `<p class="small mute" style="margin:0 0 10px">1등급에는 자주 나오는데 올해 찾는 선생님은 적은 말이에요.</p><div class="stack">${d.quiet.map(x => `<div class="card between"><span><b>${esc(x.key)}</b><br><span class="tiny mute">${esc(d.contest || '')} ${d.level} 1등급 ${x.share}% · 이번 달 ${fmt(x.people)}명</span></span></div>`).join('')}</div>`
        : '<div class="card soft small">올해 검색이 더 쌓이면 보여 드려요.</div>'}
      </section>`;
    $('#tbody').innerHTML = tabbar('tr', [['share', '비중', shareBlock(d)], ['rank', '순위', rank], ['cloud', '워드클라우드', cloudBlock(d)], ['quiet', '덜 붐비는 주제', quiet]]) + foot();
  }
  // 올해 관심 키워드 비중 (도넛 그래프) — 브랜드 색만 쓰고, 5위까지 + 기타
  const SHARE_COLORS = ['#FFCF00', '#100D0D', '#6B6660', '#A39E95', '#D9D6CE'], ETC = '#EDEDEA';
  function top5(items) {
    const main = items.filter(x => x.key !== '기타'), rest = items.filter(x => x.key === '기타');
    const head = main.slice(0, 5), tail = main.slice(5).concat(rest);
    if (tail.length) head.push({ key: '기타', people: tail.reduce((s, x) => s + (x.people || 0), 0), pct: Math.round(tail.reduce((s, x) => s + x.pct, 0) * 10) / 10 });
    return head;
  }
  function donut(items, size, label) {
    const r = 74, c = 2 * Math.PI * r, gap = items.length > 1 ? 2.5 : 0; let off = 0;
    const arcs = items.map((x, i) => {
      const len = Math.max(0, c * x.pct / 100 - gap);
      const s = `<circle r="${r}" cx="100" cy="100" fill="none" stroke="${x.key === '기타' ? ETC : SHARE_COLORS[i % SHARE_COLORS.length]}" stroke-width="26" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 100 100)"><title>${esc(x.key)} ${x.pct}%</title></circle>`;
      off += c * x.pct / 100; return s;
    }).join('');
    const t = items[0] || { key: '', pct: '' };
    return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="관심 키워드 비중">${arcs}
      <text x="100" y="78" text-anchor="middle" font-size="13" font-weight="700" fill="#6B6B6B">${label || '올해 1위'}</text>
      <text x="100" y="108" text-anchor="middle" font-size="${String(t.key).length > 4 ? 20 : 26}" font-weight="900" fill="#100D0D">${esc(t.key)}</text>
      <text x="100" y="134" text-anchor="middle" font-size="18" font-weight="900" fill="#100D0D">${t.pct === '' ? '' : Number(t.pct).toFixed(1) + '%'}</text></svg>`;
  }
  function shareBlock(d) {
    const s = d.share;
    if (!s || !s.items || !s.items.length) return '';
    const items = top5(s.items), max = Math.max.apply(null, items.filter(x => x.key !== '기타').map(x => x.pct).concat([1]));
    const rows = items.map((x, i) => {
      const etc = x.key === '기타', col = etc ? ETC : SHARE_COLORS[i % SHARE_COLORS.length];
      return `<div class="sh-row${etc ? ' etc' : ''}"><span class="sh-n">${etc ? '' : i + 1}</span><span class="sh-k"><i style="background:${col}"></i>${esc(x.key)}</span>
        <span class="sh-bar">${etc ? '' : `<b style="width:${Math.max(6, x.pct / max * 100)}%;background:${col}"></b>`}</span><span class="sh-p">${Number(x.pct).toFixed(1)}%</span></div>`;
    }).join('');
    return `<section class="sec"><h2>올해 관심 키워드 비중</h2><p class="small mute" style="margin:0 0 10px">${esc(d.month)} · 선생님들이 고른 키워드 ${fmt(s.total)}번 중 차지한 비율</p>
      <div class="card share-card"><div class="share-chart">${donut(items, 196)}</div><div class="share-legend">${rows}</div></div></section>`;
  }
  // 주제·방법·역량을 한 화면에 (워드클라우드) — 노랑은 글자색으로 쓰지 않음
  const CLOUD = { C: ['주제·화두', '#100D0D'], A: ['수업 방법', '#6B6660'], B: ['기를 역량·모습', '#C99A00'] };
  function cloudBlock(d) {
    const c = d.cloud;
    if (!c) return '';
    const all = [];
    ['C', 'A', 'B'].forEach(p => (c[p] || []).forEach(x => all.push({ key: x.key, people: x.people, p: p })));
    if (!all.length) return '';
    const sorted = all.slice().sort((a, b) => b.people - a.people);
    // 순위로 크기를 정해 차이가 분명하게: 1위 46px → 끝 16px
    const n = sorted.length, size = i => Math.round(46 - (n > 1 ? i / (n - 1) : 0) * 30);
    sorted.forEach((x, i) => { x.s = size(i); x.w = i < Math.ceil(n / 3) ? 900 : 700; });
    const arr = []; sorted.forEach((x, i) => i % 2 ? arr.push(x) : arr.unshift(x));
    const words = arr.map(x => `<span class="cw" style="font-size:${x.s}px;font-weight:${x.w};color:${CLOUD[x.p][1]}" title="${esc(x.key)} · ${fmt(x.people)}회">${esc(x.key)}</span>`).join('');
    const legend = ['C', 'A', 'B'].map(p => `<span class="cl-chip"><i style="background:${CLOUD[p][1]}"></i>${CLOUD[p][0]}</span>`).join('');
    return `<section class="sec"><h2>주제 · 방법 · 역량 한눈에</h2><p class="small mute" style="margin:0 0 10px">글자가 클수록 올해 많이 찾은 말이에요.</p>
      <div class="cloud-wrap"><div class="cloud">${words}</div><div class="cl-legend">${legend}</div></div></section>`;
  }
  // 로그인 전: 진짜 순위 대신 자리만 채운 글자를 흐리게 보여 줌
  function trendLocked(d) {
    const fake = ['수업 키워드', '키워드', '배움 키워드', '수업 방법', '역량 키워드', '주제', '키워드 하나', '수업 화두'];
    const n = Math.max(5, Math.min(8, d.rows || 6));
    const rows = Array.from({ length: n }, (_, i) => `<div class="rank-row"><span class="n">${i + 1}</span><span class="w">${fake[i % fake.length]}</span><span class="small mute">${9 - i}명</span><span class="c ${i % 3 ? 'down' : 'up'}">${i % 3 ? '▼ 1' : '▲ 2'}</span></div>`).join('');
    $('#tbody').innerHTML = `
      <section class="sec"><h2>작년과 올해 순위</h2><p class="small mute" style="margin:0 0 6px">${esc(d.month || '')} 모음 · 검색 횟수 기준</p>
        <div class="veil"><div class="veil-in" aria-hidden="true"><div class="card share-card" style="margin-bottom:12px">${donut([{ key: '키워드', pct: 28 }, { key: '', pct: 22 }, { key: '', pct: 17 }, { key: '', pct: 13 }, { key: '', pct: 10 }, { key: '기타', pct: 10 }], 150)}</div>${rows}
          <div class="card" style="margin-top:20px"><b>덜 붐비는 주제</b><br><span class="small">1등급에는 많은데 찾는 사람은 적은 말</span></div></div>
          <div class="veil-over">${gateCard('코드로 입장하면 순위가 보여요', '올해 관심 키워드 비중과 순위, 주제·방법·역량 워드클라우드까지 볼 수 있어요.', 'trend')}</div>
        </div>
      </section>${foot()}`;
  }

  // ---------- 사또샘 ----------
  async function about() {
    nav('about');
    let s = {};
    try { s = (await ensureBoot()).settings || {}; } catch (_) { }
    const course = s['연수 상태'] === '신청하기' && s['연수 링크'];
    view.innerHTML = `
      <section class="sec row" style="gap:16px"><img src="img/satto.png" width="88" height="88" style="border-radius:44px" alt="사또샘 캐릭터">
        <div><div class="small mute b">중등 역사교사</div><h2 style="margin:2px 0">사또샘</h2>
        <div class="small"><b>2026 수업혁신사례연구대회 <span style="white-space:nowrap">전국 1등급</span></b><br>연구대회 4년 연속 입상</div></div></section>
      <section class="sec"><h2>입장 코드 받는 곳</h2><p class="small mute" style="margin:0 0 6px">코드는 '관심 키워드' 통계를 믿을 수 있게 하려는 거예요. 편한 곳에서 받아 가세요.</p><div class="card">
        <a class="ch" href="${esc(CODE_INSTA)}" target="_blank" rel="noopener"><span class="ic ic-ig" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="#fff" stroke="none"/></svg></span><span><b>인스타그램 @ssattosam</b><br><span class="tiny mute">팔로우하고 이 게시물에 '코드'로 댓글 달아 주세요</span></span></a>
        <a class="ch" href="${esc(CODE_POST)}" target="_blank" rel="noopener"><span class="ic ic-bl" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H13l-3.5 3.6V16h-3A2.5 2.5 0 0 1 4 13.5z" fill="#fff"/><text x="12" y="12.9" text-anchor="middle" font-size="7.2" font-weight="900" fill="#03A94E" font-family="Arial,sans-serif">blog</text></svg></span><span><b>네이버 블로그</b><br><span class="tiny mute">이웃추가하고 이 글에 댓글 남겨 주세요</span></span></a>
      </div></section>
      ${reviewsBlock(S.boot && S.boot.reviews)}

      ${course ? `<section class="sec"><a class="link" href="${esc(s['연수 링크'])}" target="_blank" rel="noopener">연수 신청하기 ›</a></section>` : ''}
      ${foot(true)}`;
    rvRowBind();
    if (S.goReviews) { S.goReviews = false; const t = $('#reviews'); if (t) setTimeout(() => window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' }), 60); }
  }
  // ---------- 기능 제안 ----------
  const SG_KINDS = ['새 기능', '불편한 점', '데이터·대회 추가', '기타'];
  function suggestBlock() {
    const head = `<div><h2 style="margin:0">이런 기능이 있으면 좋겠어요</h2><p class="small mute" style="margin:4px 0 0">써 보시며 아쉬웠던 점, 더 있었으면 하는 기능을 들려주세요. 사또샘이 직접 읽고 다음 업데이트에 반영할게요.</p></div>`;
    if (!validCred()) return `<section class="sec stack" id="suggest" style="gap:12px">${head}
      <div class="sg-card stack" style="align-items:flex-start"><span class="small">코드로 입장한 선생님만 제안을 보낼 수 있어요.</span><button class="btn yellow" type="button" data-act="login" style="width:auto;padding:0 20px">코드 넣기</button></div></section>`;
    return `<section class="sec stack" id="suggest" style="gap:12px">${head}
      <div class="sg-card stack" id="sg-box">
        <div class="chips" role="radiogroup" aria-label="제안 종류">${SG_KINDS.map((k, i) => `<button type="button" role="radio" aria-checked="${!i}" class="chip s ${i ? '' : 'on'}" data-act="sg-kind" data-v="${k}">${k}</button>`).join('')}</div>
        <div class="field"><label class="lb sr" for="sg-text">제안 내용</label><textarea class="inp" id="sg-text" rows="4" maxlength="1000" placeholder="예) 내 제목을 저장해 두고 나중에 다시 비교하고 싶어요."></textarea><div class="tiny mute" id="sg-count" style="text-align:right">0/1000</div></div>
        <div class="field"><label class="lb sr" for="sg-mail">답장 받을 메일</label><input class="inp" id="sg-mail" type="email" inputmode="email" autocomplete="email" placeholder="답장 받을 메일 (선택)"></div>
        <div id="sg-err"></div>
        <button class="btn line" type="button" data-act="sg-send">제안 보내기</button>
      </div></section>`;
  }
  async function suggestSend(btn) {
    const ta = $('#sg-text'), text = ta ? ta.value.trim() : '';
    const err = $('#sg-err');
    if (text.length < 5) { err.innerHTML = '<div class="err">제안을 다섯 글자 이상 적어 주세요.</div>'; ta.focus(); return; }
    const kind = ($('[data-act=sg-kind].on') || {}).dataset;
    if (!validCred()) { err.innerHTML = '<div class="err">코드로 입장한 뒤 보내 주세요.</div>'; return; }
    const body = { kind: kind ? kind.v : '기타', text: text, level: S.level || '', email: ($('#sg-mail') || {}).value || '', token: S.id };
    btn.disabled = true; btn.textContent = '보내는 중…'; err.innerHTML = '';
    try {
      await api('suggest', body);
      $('#sg-box').innerHTML = `<div class="sg-done"><b>고마워요! 잘 받았어요.</b><span class="small mute">보내 주신 제안은 사또샘이 직접 읽어요. 더 생각나시면 또 보내 주세요.</span>
        <button class="link small" type="button" data-act="sg-again" style="border:0;background:none;padding:0;color:var(--blue);cursor:pointer">하나 더 보내기 ›</button></div>`;
    } catch (x) { if (!x.quiet) err.innerHTML = `<div class="err">${esc(x.msg)}</div>`; btn.disabled = false; btn.textContent = '제안 보내기'; }
  }
  // ---------- 후기 ----------
  // 홈: 별점 크게 + 후기 한 편씩 차례로 (시안 D)
  // PC 홈: 선생님 수 카드 안에 후기 한 줄 (아래 후기 칸 대신)
  function tcReview(r) {
    const top = ((r && r.top) || []).filter(x => x.text), v = Number(r.avg) || 0;
    S.tcTop = top; S.tcIdx = 0;
    return `<div class="rvh"><div class="rvh-h"><b class="rvh-t">선생님 후기</b><span class="rvh-s" aria-label="별점 ${v.toFixed(1)}">★★★★★</span><b>${v.toFixed(1)}</b><span class="rvh-c">(${fmt(r.total)})</span><a class="rvh-all" href="#/about" data-act="go-reviews">전체 보기 ›</a></div>
      ${top.length ? `<div class="tc-rv-one" id="tc-rv-one">${tcQ(top[0], 0, top.length)}</div>` : ''}
      <button type="button" class="rvh-go" data-act="review"><img class="bk3d" src="img/book3d.webp?v=1" alt="">후기 남기면 책 선물 추첨 <b>후기 남기기 ›</b></button></div>`;
  }
  // 첫 화면 후기: 인사말은 떼고 본문부터 두 줄
  function rvClip(t) { return String(t || '').replace(/^\s*(선생님\s*)?안녕하세요[~!.^*\s]*/, '').replace(/\s+/g, ' ').trim(); }
  function tcQ(x, i, n) { return `<p class="tc-rv-q">“${esc(rvClip(x.text))}”</p><div class="tc-rv-m"><span>${x.level ? esc(x.level) + ' 선생님' : '선생님'}</span>${n > 1 ? `<span class="tc-rv-dots" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>`; }
  function startTcRv() {
    clearInterval(S.tcTimer);
    const top = S.tcTop || [];
    if (top.length < 2 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    S.tcTimer = setInterval(() => {
      const el = $('#tc-rv-one'); if (!el) { clearInterval(S.tcTimer); return; }
      S.tcIdx = (S.tcIdx + 1) % top.length;
      el.classList.remove('in'); void el.offsetWidth; el.innerHTML = tcQ(top[S.tcIdx], S.tcIdx, top.length); el.classList.add('in');
    }, 5000);
  }
  function homeReviews(r) {
    r = r || { total: 0, avg: 0, top: [] };
    const top = (r.top || []).filter(x => x.text);
    S.rvTop = top; S.rvIdx = 0;
    const k = Math.round(Number(r.avg) || 0);
    return `<section class="sec stack" id="reviews" style="gap:12px">
      <div class="between" style="align-items:flex-end"><h2 style="margin:0">선생님들의 후기</h2><a class="link small" href="#/about">전체 보기 ›</a></div>
      <div class="hrv" id="hrv"><div class="hrv-score"><div class="hrv-n"><b id="hrv-avg" data-v="${Number(r.avg) || 0}">${Number(r.avg).toFixed(1)}</b><small> / 5</small></div>
        <div><div class="hrv-stars" role="img" aria-label="별점 5점 중 ${Number(r.avg).toFixed(1)}점">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= k ? 'on' : ''}" style="--i:${i - 1}">★</i>`).join('')}</div><div class="hrv-c">선생님 ${fmt(r.total)}명이 남긴 별점</div></div></div>
        ${top.length ? `<span class="hrv-qm" aria-hidden="true">“</span><div id="hrv-one">${rvOne(top[0], 0, top.length)}</div>` : ''}</div>
      <div class="hrv-gift"><img class="bk3d" src="img/book3d.webp?v=1" alt="">후기 남기면 책 선물 추첨<button type="button" class="hrv-go" data-act="review">후기 남기기 ›</button></div></section>`;
  }
  function rvOne(x, i, n) {
    return `<p class="hrv-t">${esc(x.text)}</p><div class="hrv-meta"><span>${stars(x.stars)} ${x.level ? esc(x.level) + ' 선생님' : ''}</span>${n > 1 ? `<button type="button" class="hrv-nx" data-act="rv-next" aria-label="다음 후기">${i + 1} / ${n} ›</button>` : ''}</div>`;
  }
  function rvShow(d) {
    const el = $('#hrv-one'); const top = S.rvTop || [];
    if (!el || top.length < 2) return;
    S.rvIdx = (S.rvIdx + d + top.length) % top.length;
    el.classList.remove('in'); void el.offsetWidth; el.innerHTML = rvOne(top[S.rvIdx], S.rvIdx, top.length); el.classList.add('in');
    startRv();
  }
  // 후기 상자가 화면에 들어오면: 살짝 떠오르며 나타나고 별이 왼쪽부터 하나씩 채워짐 (홈에 올 때마다)
  function rvReveal() {
    return; // 점수 올라가기·도장 효과 없이 처음부터 그대로 보여 줌
    const el = $('#hrv'); if (!el) return;
    if (!('IntersectionObserver' in window) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    el.classList.add('pre');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { el.classList.remove('pre'); el.classList.add('show'); io.disconnect(); avgUp(); } }), { threshold: 0.35 });
    io.observe(el);
  }
  // 별이 차는 동안 평균 별점이 0.0부터 올라가고, 다 차면 도장처럼 쾅
  function avgUp() {
    const a = $('#hrv-avg'); if (!a) return;
    const v = Number(a.dataset.v) || 0, d = 1000, wait = 450; let t0 = 0;
    a.textContent = '0.0';
    const step = now => { const e = $('#hrv-avg'); if (!e || e !== a) return; t0 = t0 || now; const k = Math.min(1, (now - t0) / d); e.textContent = (v * k).toFixed(1); if (k < 1) requestAnimationFrame(step); else { e.textContent = v.toFixed(1); e.classList.add('stamp'); const h = $('#hrv'); if (h) h.classList.add('stamped'); } };
    setTimeout(() => requestAnimationFrame(step), wait);
    setTimeout(() => { if (a.isConnected && !a.classList.contains('stamp')) a.textContent = v.toFixed(1); }, wait + d + 800);
  }
  function startRv() {
    clearInterval(S.rvTimer);
    if (!S.rvTop || S.rvTop.length < 2 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    S.rvTimer = setInterval(() => { if (!$('#hrv-one')) { clearInterval(S.rvTimer); return; } rvShow(1); }, 7000);
  }
  function stars(n, cls) {
    const k = Math.round(Number(n) || 0);
    return `<span class="stars ${cls || ''}" role="img" aria-label="별점 5점 중 ${k}점">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= k ? 'on' : ''}">★</i>`).join('')}</span>`;
  }
  // 후기 줄: 마우스 휠(세로)로도 옆으로 넘기고, 끌어서 넘기고, 양옆 화살표로 넘김
  function rvRowBind() {
    const row = $('.rv-row'); if (!row) return;
    const wrap = row.parentNode, upd = () => { wrap.classList.toggle('at-s', row.scrollLeft < 4); wrap.classList.toggle('at-e', row.scrollLeft + row.clientWidth > row.scrollWidth - 4); };
    row.addEventListener('scroll', upd, { passive: true }); upd();
    row.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const max = row.scrollWidth - row.clientWidth, d = e.deltaY;
      if ((d > 0 && row.scrollLeft < max - 2) || (d < 0 && row.scrollLeft > 2)) { e.preventDefault(); row.scrollLeft += d; }
    }, { passive: false });
    let sx = 0, sl = 0, drag = false, moved = false;
    row.addEventListener('mousedown', e => { if (e.button) return; drag = true; moved = false; sx = e.clientX; sl = row.scrollLeft; row.classList.add('drag'); });
    window.addEventListener('mousemove', e => { if (!drag) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; row.scrollLeft = sl - dx; });
    window.addEventListener('mouseup', () => { if (!drag) return; drag = false; row.classList.remove('drag'); });
    row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    wrap.querySelectorAll('[data-rvar]').forEach(b => b.addEventListener('click', () => { const c = row.querySelector('.rv'); row.scrollBy({ left: Number(b.dataset.rvar) * ((c ? c.offsetWidth : 300) + 12), behavior: 'smooth' }); }));
  }
  function reviewsBlock(r) {
    r = r || { total: 0, avg: 0, top: [] }; if (!Array.isArray(r.top)) r.top = [];
    const list = r.top.length ? r.top.map(x => `<article class="rv"><div class="between">${stars(x.stars)}<span class="tiny mute">${esc(x.when)}</span></div>
      <p class="rv-t">${esc(x.text)}</p>${String(x.text || '').length > 80 ? '<button type="button" class="rv-more" data-act="rv-more">더 보기 ›</button>' : ''}<div class="tiny mute">${[x.level ? esc(x.level) + ' 선생님' : '', esc(x.who || '')].filter(Boolean).join(' · ')}</div></article>`).join('')
      : '<div class="card small mute" style="text-align:center">아직 후기가 없어요. 첫 후기를 들려주세요.</div>';
    return `<section class="sec stack" id="reviews" style="gap:12px">
      <div class="between" style="align-items:flex-end"><h2 style="margin:0">선생님들의 후기</h2><span class="small mute b">총 ${fmt(r.total)}건</span></div>
      ${r.total ? `<div class="rv-sum">${stars(r.avg, 'lg')}<b>${Number(r.avg).toFixed(1)}</b><span class="small mute">/ 5</span></div>` : ''}
      ${r.top.length ? `<div class="rv-wrap"><button type="button" class="rv-ar l" data-rvar="-1" aria-label="이전 후기">‹</button><div class="rv-row">${list}</div><button type="button" class="rv-ar r" data-rvar="1" aria-label="다음 후기">›</button></div>` : list}
      ${(() => { const bs = (S.boot && S.boot.settings) || {}; return `<div class="gift gift-book"><img class="bk3d" src="img/book3d.webp?v=1" width="60" alt="『${esc(bs['책 제목'] || '수업혁신사례연구대회 1등급 필승 전략')}』 표지"><div class="gift-in"><b>고마운 마음을 담아</b><span class="small">후기를 남겨 주신 선생님들 가운데 몇 분을 골라, 곧 나올 연구대회 책 『${esc(bs['책 제목'] || '수업혁신사례연구대회 1등급 필승 전략')}』을 보내 드려요.</span><span class="tiny mute">고른 분께는 후기에 남겨 주신 메일로 연락드릴게요.</span>${bs['책 링크'] ? `<a class="link small" href="${esc(bs['책 링크'])}" target="_blank" rel="noopener">책 보러 가기 ›</a>` : ''}</div></div>`; })()}
      <button class="btn line" type="button" data-act="review">후기 남기기</button></section>`;
  }
  async function reviewSheet() {
    if (!validCred()) return openLogin('코드로 입장하면 후기를 남길 수 있어요.');
    let mine = null;
    try { mine = (await api('myReview', {}, true)).review; } catch (x) { if (x.quiet) return; }
    const m = mine || { stars: 0, text: '', level: S.level };
    sheet(`<h2>후기 남기기</h2><p class="small mute">써 보신 그대로 편하게 들려주세요. 다음 선생님들께 큰 도움이 돼요.</p>
      <form id="rform" class="stack" novalidate>
        <div class="field"><span class="lb" id="rstar-lb">별점</span><div id="rstars" class="star-pick" role="radiogroup" aria-labelledby="rstar-lb" data-n="${m.stars || 0}">
          ${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${i === m.stars}" aria-label="${i}점" class="${i <= m.stars ? 'on' : ''}" data-act="star" data-v="${i}">★</button>`).join('')}</div></div>
        <div class="field"><span class="lb">학교급</span><div class="chips">${['유치원', '초등', '중등', '기타'].map(l => `<button type="button" class="chip s ${l === m.level ? 'on' : ''}" data-act="rlevel" data-v="${l}">${l}</button>`).join('')}</div></div>
        <div class="field"><label class="lb" for="rtext">후기</label><textarea class="inp" id="rtext" rows="5" maxlength="1000" placeholder="어떤 점이 도움이 되었는지, 제목을 어떻게 다듬으셨는지 들려주세요.">${esc(m.text)}</textarea><div class="tiny mute" id="rcount" style="text-align:right">${m.text.length}/1000</div></div>
        <div class="field"><label class="lb" for="rcontact">연락 메일</label><input class="inp" id="rcontact" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" required><div class="tiny mute">앱에는 보이지 않아요. 책 선물 연락에만 써요.</div></div>
        <div id="rerr"></div><p class="tiny mute" style="margin:0">남겨 주신 후기는 별점·학교급과 함께 사이트에 소개될 수 있어요. 메일은 보이지 않아요.</p><button class="btn" type="submit">${mine ? '후기 고치기' : '후기 남기기'}</button></form>`);
    const ta = $('#rtext'); ta.addEventListener('input', () => { $('#rcount').textContent = ta.value.length + '/1000'; });
    $('#rform').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, btn = $('button[type=submit]', f); btn.disabled = true;
      const lv = $('[data-act=rlevel].on');
      // 연락 메일은 꼭 받되 화면에는 보이지 않음 (서버가 후기 시트 '연락 메일' 칸에만 저장)
      const mail = $('#rcontact').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { $('#rerr').innerHTML = '<div class="err">연락 메일을 적어 주세요. 앱에는 보이지 않아요.</div>'; btn.disabled = false; $('#rcontact').focus(); return; }
      try {
        const r = await api('review', { stars: Number($('#rstars').dataset.n), text: ta.value, level: lv ? lv.dataset.v : '', consent: true, contact: mail }, true);
        if (S.boot) { S.boot.reviews = r.reviews; store.del('boot'); }
        closeSheet(); toast('후기 고마워요. 큰 힘이 돼요.'); route();
      } catch (x) { if (!x.quiet) $('#rerr').innerHTML = `<div class="err">${esc(x.msg)}</div>`; btn.disabled = false; }
    });
  }
  function notifySheet(type) {
    const email = '';
    sheet(`<h2>알림 받기</h2><p class="small mute">소식이 생기면 메일로 한 번 알려 드려요.</p>
      <form id="nform" class="stack" novalidate>
        <div class="field"><label class="lb" for="nemail">메일 주소</label><input class="inp" id="nemail" type="email" inputmode="email" autocomplete="email" value="${esc(email)}" required></div>
        <div><label class="check"><input type="checkbox" name="book" ${type === 'book' ? 'checked' : ''}>책 출간 소식</label>
        <label class="check"><input type="checkbox" name="course" ${type === 'course' ? 'checked' : ''}>연수 소식</label>
        <label class="check"><input type="checkbox" name="award" ${type === 'award' ? 'checked' : ''}>12월 새 수상작 반영 소식</label></div>
        <label class="check small"><input type="checkbox" name="consent">홍보성 알림 메일(광고) 받기에 동의해요. 메일마다 있는 링크로 언제든 그만 받을 수 있어요.</label>
        <div id="nerr"></div><button class="btn" type="submit">알림 신청</button></form>`);
    $('#nform').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target;
      const btn = $('button[type=submit]', f); btn.disabled = true;
      try {
        await api('notify', { email: $('#nemail').value.trim(), consent: f.consent.checked, types: { book: f.book.checked, course: f.course.checked, award: f.award.checked } });
        closeSheet(); toast('알림을 신청했어요.');
      } catch (x) { $('#nerr').innerHTML = `<div class="err">${esc(x.msg)}</div>`; btn.disabled = false; }
    });
  }

  // ---------- 연수·강의 요청 ----------
  function request() {
    nav('about');
    const email = '';
    const fld = (id, label, attrs, ph) => `<div class="field"><label class="lb" for="r${id}">${label}</label><input class="inp" id="r${id}" name="${id}" ${attrs || ''} placeholder="${ph || ''}"></div>`;
    view.innerHTML = `<section class="sec stack"><h2 style="margin:0">연수·강의 요청</h2><p class="small mute" style="margin:0">적어 주신 메일로 사또샘이 직접 답장드려요.</p></section>
      <form class="sec stack" id="rform" novalidate>
        ${fld('name', '이름', 'autocomplete="name" maxlength="30"')}
        ${fld('org', '소속', 'maxlength="60"', '예: OO교육지원청, OO중학교')}
        ${fld('email', '답장 받을 메일', `type="email" inputmode="email" autocomplete="email" value="${esc(email)}"`)}
        ${fld('phone', '연락처 (선택)', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20"')}
        ${fld('when', '희망 시기 (선택)', 'maxlength="40"', '예: 2027년 3월 중')}
        ${fld('audience', '대상·인원 (선택)', 'maxlength="40"', '예: 중등 교사 40명')}
        <div class="field"><label class="lb" for="rmessage">요청 내용</label><textarea class="inp" id="rmessage" name="message" maxlength="2000" placeholder="연수 주제, 시간, 방식(대면·온라인) 등을 적어 주세요."></textarea></div>
        <div id="rerr"></div><button class="btn" type="submit">요청 보내기</button>
        <p class="tiny mute" style="margin:0">적어 주신 정보는 요청에 답하는 데만 써요.</p>
      </form>${foot()}`;
    $('#rform').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, data = {};
      ['name', 'org', 'email', 'phone', 'when', 'audience', 'message'].forEach(k => data[k] = f[k].value.trim());
      const btn = $('button[type=submit]', f); btn.disabled = true; btn.textContent = '보내는 중…';
      try {
        await api('request', data);
        view.innerHTML = `<div class="empty"><img src="img/satto.png" alt=""><h2>요청을 보냈어요</h2><p class="small">사또샘이 확인하고 ${esc(data.email)}로 답장드릴게요.</p></div><div class="sec"><a class="btn line" href="#/about">돌아가기</a></div>`;
      } catch (x) { $('#rerr').innerHTML = `<div class="err">${esc(x.msg)}</div>`; btn.disabled = false; btn.textContent = '요청 보내기'; }
    });
  }

  // ---------- 운영자 ----------
  async function admin() {
    nav('admin');
    if (!S.admin) {
      view.innerHTML = `<section class="sec stack"><h2>운영자</h2><form id="aform" class="stack"><input class="inp" type="password" id="apw" autocomplete="current-password" placeholder="운영자 비밀번호"><div id="aerr"></div><button class="btn" type="submit">들어가기</button></form></section>`;
      $('#aform').addEventListener('submit', async e => {
        e.preventDefault();
        S.admin = $('#apw').value;
        try { await api('admin', { password: S.admin, op: 'rooms' }); admin(); } catch (x) { S.admin = ''; $('#aerr').innerHTML = `<div class="err">${esc(x.msg)}</div>`; }
      });
      return;
    }
    view.innerHTML = loading(3);
    let rooms, users;
    try {
      rooms = (await api('admin', { password: S.admin, op: 'rooms' })).rooms;
      users = (await api('admin', { password: S.admin, op: 'users' })).users;
    } catch (e) { view.innerHTML = errBox(e.msg, 'reload'); return; }
    const sel = (name, opts, v) => `<select class="inp" style="min-height:44px;padding:6px 10px" name="${name}">${opts.map(o => `<option value="${o}" ${o === v ? 'selected' : ''}>${o || '전체'}</option>`).join('')}</select>`;
    view.innerHTML = `<section class="sec stack"><h2 style="margin:0">워드클라우드 방 반영</h2><p class="small mute" style="margin:0">켠 방의 응답만 '관심 키워드'에 더해져요.</p>
      ${rooms.map(r => `<form class="card stack room" data-id="${esc(r.id)}" data-title="${esc(r.title)}" style="gap:10px">
        <div class="between"><span><b>${esc(r.title)}</b><br><span class="tiny mute">${esc(r.question || '')} · 응답 ${r.responses}</span></span><span class="switch"><input type="checkbox" name="reflect" ${r.reflect ? 'checked' : ''} aria-label="반영"><i></i></span></div>
        <div class="row">${sel('level', ['', '중등', '초등'], r.level)}${sel('area', ['', '교과', '융합', '창체'], r.area)}<button class="btn" style="width:auto;padding:0 18px;min-height:44px" type="submit">저장</button></div></form>`).join('') || '<p class="small mute">방이 없어요.</p>'}
      </section>
      <section class="sec stack"><h2 style="margin:0">사용자 ${users.length}명</h2><p class="small mute" style="margin:0">'막기'를 켜면 그 기기로는 분석할 수 없어요.</p>
        <div class="card">${users.slice().reverse().map(u => `<div class="kv"><span class="small"><b>${esc(u.email)}</b><br><span class="tiny mute">검색 ${u.used || 0}회</span></span><label class="row tiny">막기<span class="switch"><input type="checkbox" data-act="block" data-email="${esc(u.email)}" ${u.blocked ? 'checked' : ''}><i></i></span></label></div>`).join('')}</div>
      </section>`;
    $$('form.room').forEach(f => f.addEventListener('submit', async e => {
      e.preventDefault();
      try { await api('admin', { password: S.admin, op: 'setRoom', id: f.dataset.id, title: f.dataset.title, reflect: f.reflect.checked, level: f.level.value, area: f.area.value }); toast('저장했어요.'); }
      catch (x) { toast(x.msg); }
    }));
  }

  // ---------- 나누기 ----------
  async function share() {
    const r = S.result; if (!r) return;
    const k = r.keys[0];
    const text = `'${[r.params.C, r.params.A, r.params.B].filter(Boolean).join(' · ')}' 관련 수상작 ${r.total}편${k ? ` · ${k.key}는 ${r.year} 1등급의 ${k.trend[k.trend.length - 1].pct}%` : ''}\n사또샘의 수업연구소에서 내 연구 제목 점검하기`;
    const url = location.origin + location.pathname;
    if (navigator.share) { try { await navigator.share({ title: '사또샘의 수업연구소', text: text, url: url }); } catch (_) { } }
    else { copy(text + '\n' + url); }
  }
  function copy(t) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('복사했어요.')).catch(() => { window.prompt('복사해 주세요', t); });
  }

  // ---------- 클릭 ----------
  document.addEventListener('input', e => { if (e.target && e.target.id === 'sg-text') { const c = $('#sg-count'); if (c) c.textContent = e.target.value.length + '/1000'; } });
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act, v = el.dataset.v;
    if (a === 'close') return closeSheet();
    if (a === 'tip-title') return tipTitle();
    if (a === 'rd-cat') return loadRead(v);
    if (a === 'login') return openLogin();
    if (a === 'ds-enter') return dsEnter();
    if (a === 'ax-enter') return axEnter();
    if (a === 'ax-get') return axGet(el);
    if (a === 'ax-all') return axAll(el);
    if (a === 'pl-how') { const h = $('#pl-how'); if (h) { h.hidden = !h.hidden; el.setAttribute('aria-expanded', String(!h.hidden)); } return; }
    if (a === 'pl-tester') { const b = $('#pl-tbox'); if (b) { b.hidden = !b.hidden; el.setAttribute('aria-expanded', String(!b.hidden)); const hk = $('.pl-hook'); if (hk && innerWidth < 820) hk.hidden = !b.hidden; plFit(); if (!b.hidden) { const i = $('#ds-code'); i && i.focus(); } } return; }
    if (a === 'inapp') return openInApp();
    if (a === 'copy-url') return copy(location.href);
    if (a === 'logout') return logout();
    if (a === 'reload') { S.boot = null; store.del('boot'); return route(); }
    if (a === 'home-level' || a === 'home-contest') {
      if (a === 'home-level') { S.level = v; store.set('level', v); } else store.set('liveContest', v);
      // 첫 화면 전체를 다시 그리지 않고 '지금 찾는 말' 카드만 바꿈 → 옆으로 넘긴 자리(퀴즈로 안 돌아감)와 스크롤 위치 유지
      const box = $('#live-sec');
      if (!box || !S.boot) return home();
      const ct = contestNow(store.get('liveContest', '수업혁신')), lv = fixLevel(S.level, ct);
      const pick = o => (o && o[ct] && !Array.isArray(o[ct]) ? o[ct][lv] : null);
      box.innerHTML = homeLive(((S.liveFull && validCred()) ? pick(S.liveFull) : pick(S.boot.live)) || [], lv, ct);
      duoClone();
      return;
    }
    if (a === 'trend-contest') { const tf = store.get('trendF', { level: S.level }); tf.contest = v; tf.level = fixLevel(tf.level || S.level, v); store.set('trendF', tf); return trend(); }
    if (a === 'form-contest') { saveForm(); const f = store.get('form', {}); f.contest = v; f.level = fixLevel(f.level || S.level, v); store.set('form', f); return search(); }
    if (a === 'stats-contest') { const st = store.get('statsF', { level: S.level, area: '' }); st.contest = v; st.level = fixLevel(st.level || S.level, v); store.set('statsF', st); return stats(); }
    if (a === 'form-level') { saveForm(); const f = store.get('form', {}); f.level = v; store.set('form', f); if (v !== '유치원') { S.level = v; store.set('level', v); } return search(); }
    if (a === 'area') { saveForm(); const f = store.get('form', {}); f.area = v; store.set('form', f); $$('[data-act=area]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); return; }
    if (a === 'fill') { const inp = $('#f' + el.dataset.k); const cur = inp.value.split(',').map(x => x.trim()).filter(Boolean); if (cur.indexOf(v) < 0) cur.push(v); inp.value = cur.join(', '); saveForm(); return; }
    if (a === 'tab') return switchTab(el.dataset.g, v);
    if (a === 'jump') { const t = document.getElementById(v); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 120, behavior: 'smooth' }); return; }
    if (a === 'edunet') { try { navigator.clipboard && navigator.clipboard.writeText(v); } catch (_) { } toast('제목을 복사했어요. 에듀넷 상세검색에 붙여 넣으세요.'); return; }
    if (a === 'share') return share();
    if (a === 'redeem') return redeem(v);
    if (a === 'replay') return replay(Number(el.dataset.i));
    if (a === 'dsv-open') return dsvLoad(Number(el.dataset.i), 'hub');
    if (a === 'dsv-down') return dsvLoad(Number(el.dataset.i), 'export');
    if (a === 'dsv-del') { if (!confirm('이 설계도를 내 기록에서 지울까요? 되돌릴 수 없어요.')) return; const l = dsSaved(); l.splice(Number(el.dataset.i), 1); localStorage.setItem('satto_dsSaved', JSON.stringify(l)); return records(); }
    if (a === 'stats-level' || a === 'stats-area') { const st = store.get('statsF', { level: S.level, area: '' }); st[a === 'stats-level' ? 'level' : 'area'] = v; store.set('statsF', st); return stats(); }
    if (a === 'trend-level') { const tf = store.get('trendF', { level: S.level, includeWC: false }); tf.level = v; store.set('trendF', tf); return trend(); }
    if (a === 'notify') return notifySheet(v);
    if (a === 'review') return reviewSheet();
    if (a === 'rv-next') return rvShow(1);
    if (a === 'rv-more') { const c = el.closest('.rv'); const o = c.classList.toggle('open'); el.textContent = o ? '접기 ‹' : '더 보기 ›'; return; }
    if (a === 'sg-kind') { $$('[data-act=sg-kind]').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); return; }
    if (a === 'sg-send') return suggestSend(el);
    if (a === 'sg-again') { const box = $('#suggest'); if (box) box.outerHTML = suggestBlock(); return; }
    if (a === 'sc-cta' && SC[S.scIdx || 0].go.charAt(1) !== '/') { e.preventDefault(); const t = $('#live-sec'); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70, behavior: 'smooth' }); return; }
    if (a === 'quiz') { quizAnswer(el); return; }
    if (a === 'quiz-next') { const sec = $('#quiz-sec .qz-card'), p = Number(v); if (sec && S.quizOrder[p] != null) { sec.outerHTML = quizCard(S.quizList[S.quizOrder[p]], p); const c = $('#quiz-sec .qz-card'); if (c) c.classList.add('qz-in'); } return; }
    if (a === 'sc-tab') { S.scHold = Date.now() + 15000; scShow(Number(v)); return; }
    if (a === 'go-reviews') { const t = $('#reviews'); if (t && location.hash.indexOf('about') >= 0) { window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' }); return; } S.goReviews = true; location.hash = '#/about'; return; }
    if (a === 'star') { const n = Number(v); $$('#rstars button').forEach(b => { const on = Number(b.dataset.v) <= n; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(Number(b.dataset.v) === n)); }); $('#rstars').dataset.n = n; return; }
    if (a === 'rlevel') { $$('[data-act=rlevel]').forEach(b => b.classList.toggle('on', b === el)); return; }
    if (a === 'st-jump') { S.stCh = v; $$('[data-act=st-jump]').forEach(b => b.classList.toggle('on', b === el)); STAT_CH.forEach(c => { const t = document.getElementById(c[0]); if (t) t.hidden = c[0] !== v; }); const bar = $('.st-chap-bar'); if (bar && bar.getBoundingClientRect().top < 66) window.scrollTo({ top: bar.getBoundingClientRect().top + scrollY - 66 }); drawLine(); return; }
    if (a === 'st-mine-open') { const p = $('#st-pick'); if (p) p.hidden = !p.hidden; return; }
    if (a === 'st-mine-add' || a === 'st-mine-del') {
      let m = statMine(); const i = m.indexOf(v);
      if (i >= 0) m.splice(i, 1); else { if (m.length >= 2) { toast('내 키워드는 2개까지 고를 수 있어요.'); return; } m.push(v); }
      store.set('statsMine', m); renderStats(true); if (a === 'st-mine-add') { const p = $('#st-pick'); if (p) p.hidden = false; } return;
    }
    if (a === 'line-key') { const on = $$('#lineKeys .chip.on'); if (!el.classList.contains('on') && on.length >= 4) { toast('4개까지 견줄 수 있어요.'); return; } el.classList.toggle('on'); return drawLine(); }
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.act === 'block') {
      try { await api('admin', { password: S.admin, op: 'block', email: el.dataset.email, blocked: el.checked }); toast(el.checked ? '막았어요.' : '풀었어요.'); }
      catch (x) { el.checked = !el.checked; toast(x.msg); }
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); if (e.key === 'Enter' && e.target.dataset && e.target.dataset.code !== undefined) redeem(e.target.id.replace('code-', '')); if (e.key === 'Enter' && e.target.dataset && e.target.dataset.dscode !== undefined) dsEnter(); if (e.key === 'Enter' && e.target.dataset && e.target.dataset.axcode !== undefined) axEnter(); });

  // ---------- 제목 디자인 (입장 코드로 열림, 그림은 기기 안에서만) ----------
  function tdesign() {
    nav('search');
    const f = store.get('form', {}), r = S.result || store.get('lastResult', null), pre = (f.title || (r && r.params && r.params.title) || '').trim();
    const mode = /[?&]e=/.test(location.hash) ? 'edit' : 'pick';
    const go = () => {
      let root = view;
      if (!validCred()) {
        view.innerHTML = `<div class="veil td-veil"><div class="veil-in" aria-hidden="true" inert><div id="td-root"></div></div><div class="veil-over">${gateCard('코드로 입장하면 제목 디자인을 써요', '1등급 보고서에서 고른 제목 유형으로 내 제목을 꾸며요.', 'td')}</div></div>`;
        root = $('#td-root');
      }
      window.TD.mount(root, { toast, sheet, foot: () => foot() }, pre, mode);
    };
    if (window.TD) return go();
    view.innerHTML = loading(3);
    const sc = document.createElement('script'); sc.src = 'js/tdesign.js?v=17'; sc.onload = go; sc.onerror = () => { view.innerHTML = errBox('제목 디자인을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.'); }; document.head.appendChild(sc);
  }
  // ---------- 길 찾기 ----------
  const ROUTES = { title: tdesign, design: design, lib: library, shrink: shrink, '': home, unlock: locked, search: search, result: () => result(), example: example, stats: stats, trend: trend, about: about, request: request, records: records, admin: admin };
  function route() {
    closeSheet(); document.body.classList.remove('on-pl'); document.body.classList.remove('on-ax');
    const k = (location.hash.replace(/^#\/?/, '').split('?')[0]) || '';
    (ROUTES[k] || home)();
    view.focus({ preventScroll: true });
    if (k !== 'result') window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  topRight();
  route();
  store.del('cred');
  if (validCred()) loadMe().then(() => { const k = location.hash.replace(/^#\/?/, ''); if (k === '' || k === 'search') route(); });
})();
