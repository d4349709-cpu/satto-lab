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

  const S = { boot: null, me: null, cred: store.get('cred', null), level: store.get('level', '중등'), result: null, admin: '' };
  // ---------- 대회 ----------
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
      body.token = S.cred.token;
    }
    let res;
    try {
      res = await fetch(C.API, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json());
    } catch (_) {
      throw { msg: '인터넷 연결을 확인해 주세요. 잠시 뒤 다시 해 주세요.' };
    }
    if (!res.ok) {
      if (res.code === 'LOGIN') { S.cred = null; store.del('cred'); S.me = null; topRight(); openLogin(); throw { quiet: true }; }
      throw { msg: res.error || '잠시 뒤 다시 해 주세요.', code: res.code };
    }
    return res;
  }
  function validCred() { return S.cred && S.cred.exp * 1000 > Date.now() + 60000; }

  // ---------- 로그인 ----------
  let gisReady = false;
  function initGis() {
    if (gisReady || !window.google || !google.accounts || !google.accounts.id) return false;
    google.accounts.id.initialize({ client_id: C.CLIENT_ID, callback: onCred, auto_select: true, cancel_on_tap_outside: true, ux_mode: 'popup' });
    gisReady = true;
    return true;
  }
  function onCred(r) {
    try {
      const p = JSON.parse(decodeURIComponent(escape(atob(r.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))));
      S.cred = { token: r.credential, exp: p.exp, email: p.email, name: p.name || '' };
      store.set('cred', S.cred);
    } catch (_) { toast('로그인을 다시 해 주세요.'); return; }
    closeSheet();
    loadMe().then(() => { route(); if (S.afterLogin) { const f = S.afterLogin; S.afterLogin = null; f(); } });
  }
  function gButton(el) {
    if (!el) return;
    if (inApp()) { el.innerHTML = '<button class="btn" type="button" data-act="inapp">구글로 로그인</button>'; return; }
    const draw = () => {
      if (!initGis()) return setTimeout(draw, 300);
      el.innerHTML = '';
      google.accounts.id.renderButton(el, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', locale: 'ko', width: Math.min(320, el.clientWidth || 320) });
    };
    draw();
  }
  function openLogin(why) {
    if (inApp()) return openInApp();
    sheet(`<h2>구글 계정으로 시작해요</h2>
      <p class="lead small">${esc(why || '제목 분석은 로그인한 선생님께 무료로 3회 열려 있어요.')}</p>
      <div class="gbtn" id="gsiSheet" style="margin:18px 0 10px"></div>
      <p class="tiny mute">이름과 메일 주소만 받아요. 검색한 말은 이름 없이 통계에만 쓰여요. <a href="privacy.html">개인정보 처리방침</a></p>`);
    gButton($('#gsiSheet'));
  }
  async function loadMe() {
    if (!validCred()) { S.me = null; topRight(); return null; }
    try { S.me = await api('me', {}, true); } catch (_) { S.me = null; }
    topRight();
    return S.me;
  }
  function logout() {
    S.cred = null; S.me = null; S.liveFull = null; store.del('cred');
    try { google.accounts.id.disableAutoSelect(); } catch (_) { }
    topRight(); route(); toast('로그아웃했어요.');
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
    if (S.me) {
      const tag = S.me.unlimited ? '<span class="left-badge inf">무제한</span>' : `<span class="left-badge">남은 ${S.me.remaining}회</span>`;
      el.innerHTML = tag + '<a href="#/records">내 기록</a>';
    } else el.innerHTML = '<button type="button" data-act="login">로그인</button>';
  }
  const ICON = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
    me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    shield: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" fill="none" stroke="#0B5A9C" stroke-width="2.2" stroke-linejoin="round"/></svg>'
  };
  function nav(cur) {
    const items = [['', '홈', ICON.home], ['search', '제목 분석', ICON.search], ['stats', '수상작 통계', ICON.stats], ['trend', '관심 키워드', ICON.trend], ['about', '사또샘', '<img class="nav-face" src="img/satto.png" alt="" width="24" height="24">']];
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
      <img src="img/book.jpg" alt="" width="52" height="70">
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
  function closeSheet() { const b = $('.sheet-bg'); b && b.remove(); }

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
      <div class="between live-sub"><div class="lv-meta"><b>${esc(CONTEST_FULL[ct] || ct)} · ${esc(lv)}</b><span>최근 30일 · 1인 1회 기준</span></div>${levelSeg(lv, 'home-level', levelsOf(ct))}</div>`;
    if (!live.length) return `<section class="sec stack live-sec">${sh}<div class="live stack" style="gap:12px">${head}
      <div class="live-item"><span class="w" style="font-weight:700;font-size:15px">검색이 쌓이는 중이에요. 5명 이상이 고른 키워드부터 여기에 보여요.</span></div>
      <a class="link small lv-go" href="#/search">내 주제로 분석하기 ›</a></div></section>`;
    if (!validCred()) {
      const fake = [{ key: '키워드', pct: 27 }, { key: '', pct: 20 }, { key: '', pct: 18 }, { key: '', pct: 14 }, { key: '', pct: 11 }];
      const rows = fake.slice(0, 3).map((x, i) => `<div class="sh-row"><span class="sh-n">${i + 1}</span><span class="sh-k"><i style="background:${SHARE_COLORS[i]}"></i>키워드</span><span class="sh-bar"><b style="width:${90 - i * 20}%;background:${SHARE_COLORS[i]}"></b></span><span class="sh-p">${live[i] ? fmt(live[i].people) + '명' : ''}</span></div>`).join('');
      return `<section class="sec stack live-sec">${sh}<div class="live stack" style="gap:12px">${head}
        <div class="veil"><div class="veil-in home-share" aria-hidden="true"><div class="share-chart">${donut(fake, 170, '지금 1위')}</div><div class="share-legend">${rows}</div></div>
          <div class="veil-over" style="align-items:center;padding-top:0"><div class="card" style="background:#fff;border:2px solid var(--ink);text-align:center;padding:14px 18px">
            <b style="font-size:17px">로그인하면 바로 보여요</b><div class="small mute">지금 선생님들의 관심 키워드와 비중</div></div></div></div>
        <button class="btn yellow" type="button" data-act="login">구글로 로그인하고 보기</button>
        <div class="tiny mute" style="text-align:center">선생님이 늘수록 흐름이 더 또렷해져요</div></div></section>`;
    }
    const total = live.reduce((t, x) => t + (x.people || 0), 0) || 1;
    const items = live.map(x => ({ key: x.key, people: x.people, pct: Math.round(x.people / total * 1000) / 10 }));
    const max = Math.max.apply(null, items.map(x => x.pct).concat([1]));
    const rows = items.map((x, i) => `<div class="sh-row"><span class="sh-n">${i + 1}</span><span class="sh-k"><i style="background:${SHARE_COLORS[i % SHARE_COLORS.length]}"></i>${esc(x.key)}</span>
      <span class="sh-bar"><b style="width:${Math.max(6, x.pct / max * 100)}%;background:${SHARE_COLORS[i % SHARE_COLORS.length]}"></b></span><span class="sh-p">${fmt(x.people)}명</span></div>`).join('');
    return `<section class="sec stack live-sec">${sh}<div class="live stack" style="gap:12px">${head}
      <div class="home-share"><div class="share-chart">${donut(items, 170, '지금 1위')}</div><div class="share-legend">${rows}<div class="tiny mute" style="margin-top:6px">비중은 상위 ${items.length}개 말 안에서 계산했어요.</div></div></div>
      <div class="lv-links"><a class="link small" href="#/trend">전체 순위 · 워드클라우드 ›</a><a class="link small" href="#/search">내 주제로 분석하기 ›</a></div></div></section>`;
  }
  // ---------- 첫 화면: 할 수 있는 것 쇼케이스 ----------
  const SC = [
    { t: '수상작 분석', go: '#/search', cta: '내 키워드로 분석하기' },
    { t: '주제 디자인', go: '#/search', cta: '내 제목 진단받기' },
    { t: '수상작 추천', go: '#/search', cta: '비슷한 수상작 찾기' },
    { t: '관심 키워드', go: '#live-sec', cta: '실시간 관심 키워드 보기' }];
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
    return `<div class="sc-p sc-live">${scSteps('대회·학교급 고르기', '이번 달 화두 순위', 1.2)}<div class="sc-cap"><span class="live-dot">실시간</span></div>
      <div class="sc-q">지금 전국 선생님들은<br><b>무엇을 연구할까요?</b></div>
      <div class="sc-ring"><svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">${[['#0B5A9C', 0, 90], ['#C3121B', 92, 60], ['#FFCF00', 154, 50], ['#100D0D', 206, 40], ['#E4E0D6', 248, 106]].map(c => `<circle cx="60" cy="60" r="46" fill="none" stroke="${c[0]}" stroke-width="18" stroke-dasharray="${c[2]} 400" stroke-dashoffset="${-c[1]}" transform="rotate(-90 60 60)"/>`).join('')}</svg><span>?</span></div>
      <div class="sc-note">${((S.boot && S.boot.counts && S.boot.counts.teachers) || 0) >= 10 ? `<b class="sc-count" data-to="${S.boot.counts.teachers}" data-int="1" data-delay="600">0</b>명의 선생님이 함께 만드는 순위예요` : '선생님이 늘수록 흐름이 더 또렷해져요'}</div></div>`;
  }
  function showcase() {
    const K = scContests(), by = (S.boot && S.boot.counts && S.boot.counts.byContest) || {};
    return `<section class="sec stack" style="gap:12px" id="showcase">${secHead('WHAT YOU CAN DO', '수업연구소에서 할 수 있는 것')}
      <div class="sc-tabs" role="tablist">${SC.map((x, i) => `<button type="button" role="tab" class="sc-tab ${i ? '' : 'on'}" aria-selected="${!i}" data-act="sc-tab" data-v="${i}"><span>${i + 1}</span>${x.t}<i class="sc-prog"></i></button>`).join('')}</div>
      <div class="sc-stage" id="sc-stage" aria-live="polite">${scPanel(0)}</div>
      <a class="btn" id="sc-cta" data-act="sc-cta" href="${SC[0].go}">${SC[0].cta} ›</a></section>`;
  }
  function scShow(i) {
    const st = $('#sc-stage'); if (!st) return false;
    S.scIdx = i;
    st.innerHTML = scPanel(i);
    $$('.sc-tab').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); const p = b.querySelector('.sc-prog'); if (p) { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; } });
    const c = $('#sc-cta'); if (c) { c.href = SC[i].go; c.textContent = SC[i].cta + ' ›'; }
    const n = $('.sc-count', st);
    if (n) {
      const to = Number(n.dataset.to), int = !!n.dataset.int, show = x => int ? fmt(Math.round(x)) : x.toFixed(1);
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) n.textContent = show(to);
      else setTimeout(() => { const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1100); n.textContent = show(to * (1 - Math.pow(1 - k, 3))); if (k < 1 && document.body.contains(n)) requestAnimationFrame(step); }; requestAnimationFrame(step); }, Number(n.dataset.delay) || 0);
    }
    return true;
  }
  // ---------- 첫 화면: 방금 분석 (키워드만, 누가 했는지는 없음) ----------
  function ago() { return '실시간'; }
  function tickLine(x) { return `<span class="tk-m"><b>${esc(x.c)} ${esc(x.lv)}</b> 선생님 · <b class="tk-k">${x.keys.map(esc).join(' + ')}</b> 분석</span>`; }
  function tickerHtml(r) {
    S.recent = (r || []).filter(x => x.keys && x.keys.length);
    if (S.recent.length < 3) return '';
    return `<section class="sec" style="padding-top:0"><div class="ticker" aria-live="off"><span class="live-dot" id="tk-badge">${ago(S.recent[0].t)}</span><div class="tk-win"><div class="tk-line" id="tk-line">${tickLine(S.recent[0])}</div></div></div></section>`;
  }
  function startTicker() {
    clearInterval(S.tkTimer); S.tkIdx = 0;
    if (!S.recent || S.recent.length < 3 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    S.tkTimer = setInterval(() => {
      const el = $('#tk-line'); if (!el) { clearInterval(S.tkTimer); return; }
      S.tkIdx = (S.tkIdx + 1) % S.recent.length;
      el.classList.remove('in'); void el.offsetWidth; el.innerHTML = tickLine(S.recent[S.tkIdx]); el.classList.add('in'); const bd = $('#tk-badge'); if (bd) bd.textContent = ago(S.recent[S.tkIdx].t);
    }, 3600);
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
      <div class="qz-res" aria-live="polite"></div></div>`;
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
  function secHead(eye, title, right) { return `<div class="sec-head"><div><span class="eyebrow">${eye}</span><h2>${title}</h2></div>${right || ''}</div>`; }
  function startBlock() {
    const me = S.me, out = me && !me.unlimited && !me.remaining;
    return `<section class="sec stack" id="start-sec">${secHead('START', out ? '무료 3회를 다 쓰셨어요' : '무료 3회로 시작해요')}
      <div class="start-card">
        <div class="st-row"><span class="st-n">1</span><div><b>구글 로그인으로 무료 분석 3회</b><span>같은 주제를 대회만 바꿔 다시 보는 건 횟수에 넣지 않아요.</span></div></div>
        <div class="st-row"><span class="st-n">2</span><div><b>그 뒤로는 코드로 계속 무제한</b><span>횟수를 나눈 건 관심 키워드 통계를 실제 준비하는 선생님들의 검색으로 채우기 위해서예요.</span>
          <a class="link small" href="#/unlock">${out ? '코드 넣기 ›' : '코드 받는 방법 ›'}</a></div></div>
        <button type="button" class="st-row st-gift" data-act="go-reviews"><img src="img/book.jpg" alt="" width="40" height="54"><div><b>후기 남기고 연구대회 책 선물 받기</b><span>써 보신 소감을 남겨 주시면, 몇 분을 골라 곧 나올 책을 보내 드려요.</span></div><span class="st-go" aria-hidden="true">›</span></button>
      </div></section>`;
  }
  function startShowcase() {
    clearInterval(S.scTimer); S.scIdx = 0; scShow(0);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { $$('.sc-tab').forEach(b => b.classList.add('still')); return; }
    S.scTimer = setInterval(() => { if (S.scHold && Date.now() < S.scHold) return; if (!scShow((S.scIdx + 1) % SC.length)) clearInterval(S.scTimer); }, 4800);
  }
  async function home() {
    nav('');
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
    const showRv = b.reviews && b.reviews.total >= (Number(s['후기 홈 노출 기준']) || 10);
    view.innerHTML = `<div class="home">
      <div class="home-top">
        <section class="sec stack hero">
          <div class="badge"><i></i>${esc(s['데이터 기준'] || '2023~2026 전국 수상작')} 반영</div>
          <h1>연구대회 입상,<br><span class="hl">제목에서</span> 갈립니다</h1>
          <p class="lead">내 주제가 역대 수상작과 지금 준비하는 선생님들 사이에서 어디쯤인지 확인하세요.</p>
          <div class="big-stats">
            <div><div class="num">${fmt(b.counts.teachers)}<small>명</small></div><div class="st-l">함께 쓰는 선생님</div></div>
            <div><div class="num blue">${fmt(b.counts.awards)}<small>편</small></div><div class="st-l">분석한 전국 수상작 <span>${contestList().length > 1 ? contestList().length + '개 대회 · ' : ''}2023~26</span></div></div>
          </div>
          ${tickerHtml(b.recent)}
        </section>
        ${showcase()}
      </div>
      <div class="home-duo">
        <div id="live-sec">${liveHtml}</div>
        ${quizHtml(b.quiz, ct, lv)}
      </div>
      ${showRv ? reviewsBlock(b.reviews) : ''}
      ${startBlock()}
      ${foot(true)}</div>`;
    startShowcase(); startTicker();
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
      <section class="sec stack">
        ${contestBar(f.contest, 'form-contest')}
        <div class="between"><h2 style="margin:0">제목 분석</h2>${levelSeg(f.level, 'form-level', levelsOf(f.contest))}</div>
        <p class="lead small">${esc(CONTEST_FULL[f.contest])} 수상작 ${fmt(awardCount(f.contest))}편으로 봐요. 세 칸 중 한 칸만 적어도 돼요.${f.level === '중등' && !isMain ? ' 중등에는 고등·특수학교 수상작도 함께 담았어요.' : ''}</p>
      </section>
      ${me && !me.unlimited && !me.remaining ? `<section class="sec"><div class="card yellow stack" style="gap:8px"><b>무료 분석 3회를 다 쓰셨어요</b>
        <div class="small">전에 했던 검색은 횟수 없이 다시 볼 수 있어요. 새로 분석하려면 코드를 넣어 주세요.</div>
        <div class="row"><a class="btn" style="flex:1;min-height:46px;font-size:15px" href="#/unlock">코드 넣기</a><a class="btn line" style="flex:1;min-height:46px;font-size:15px" href="#/records">내 기록</a></div></div></section>` : ''}
      <form class="sec stack" id="sform" style="gap:22px" novalidate>
        ${isMain ? `<div class="field"><span class="lb">영역</span><div class="chips">${['', '교과', '융합', '창체'].map(a => `<button type="button" class="chip s ${f.area === a ? 'on' : ''}" data-act="area" data-v="${a}">${a || '전체'}</button>`).join('')}</div></div>` : ''}
        ${slot('C', '주제·화두', '예: 질문, AI')}
        ${slot('A', '수업 방법', '예: 프로젝트')}
        ${slot('B', '기를 역량·모습', '예: 주도성')}
        <div class="field">
          <label class="lb" for="ftitle">내 제목 초안 <span class="mute small" style="font-weight:500">선택</span></label>
          <input class="inp" id="ftitle" name="title" maxlength="120" placeholder="적으면 길이·끝맺음을 진단해요" value="${esc(f.title)}" autocomplete="off">
          <div class="tiny mute" id="tcount">${f.title ? f.title.length + '자' : '제목 초안은 서버에 저장하지 않아요.'}</div>
        </div>
        ${isMain ? `<div class="field">
          <label class="lb" for="fregion">우리 지역 <span class="mute small" style="font-weight:500">선택 · 비슷한 수상작 찾기에만 써요</span></label>
          <select class="inp" id="fregion" name="region"><option value="">고르지 않음</option>${REGIONS.map(r => `<option ${f.region === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
        </div>` : ''}
        <div id="ferr"></div>
        <button class="btn" type="submit">${me ? (me.unlimited ? '분석하기' : `분석하기 · 남은 ${me.remaining}회`) : '구글로 로그인하고 분석하기'}</button>
        <p class="tiny mute" style="margin:-8px 0 0">같은 검색을 다시 하거나 결과가 0편이면 횟수를 세지 않아요. 적은 말은 이름 없이 '관심 키워드' 통계에만 쓰여요.</p>
        ${me ? '<a class="link small" href="#/records">내 기록 보기 ›</a>' : ''}
      </form>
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
      if (r.locked) { if (S.me) { S.me.remaining = 0; topRight(); } return locked(); }
      r.params = p;
      if (p.title) { const d = store.get('drafts', []); if (!d.length || d[0].title !== p.title) { d.unshift({ title: p.title, at: Date.now() }); store.set('drafts', d.slice(0, 20)); } }
      S.result = r; store.set('lastResult', r);
      if (S.me && !r.unlimited) S.me.remaining = r.remaining;
      if (S.me && r.counted) S.me.history = [{ when: new Date(), params: p }].concat(S.me.history || []).slice(0, 3);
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
  function result(example) {
    nav('search');
    const r = example || S.result || store.get('lastResult', null);
    if (!r) { location.hash = '#/search'; return; }
    const p = r.params || {};
    const q = [p.C, p.A, p.B].filter(Boolean).join(' · ');
    if (!r.total) {
      view.innerHTML = `<div class="empty"><img src="img/satto.png" alt=""><h2>아직 이 말로 상을 받은 제목이 없어요</h2>
        <p class="small">'${esc(q)}'는 ${esc(r.contest && r.contest !== '수업혁신' ? r.contest + ' 대회 ' : '')}${esc(r.level)} 수상작에서 찾지 못했어요. 횟수는 세지 않았어요.<br>비슷한 뜻의 다른 말로 다시 찾아보세요.</p></div>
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
        <div class="trend" aria-label="연도별 비중">${k.trend.map((t, i) => `<div class="${i === k.trend.length - 1 ? 'last' : ''}"><span class="v">${t.pct}</span><span class="col" style="height:${Math.max(4, t.pct / max * 70)}px"></span><span class="y">${String(t.year).slice(2)}년${r.g1n ? `<br><small>${r.g1n[i]}편</small>` : ''}</span></div>`).join('')}</div>
        ${r.g1n && Math.min.apply(null, r.g1n) < 20 ? '<div class="tiny mute">해마다 1등급 편수가 적어 한두 편으로도 %가 크게 움직여요. 흐름만 참고해 주세요.</div>' : ''}
        ${r.pooled ? `<div class="tiny mute">아래 등급 비교는 올해 1등급이 적어 4년 합계(${esc(r.baseLabel)})로 봤어요.</div>` : ''}
        <div class="stack" style="gap:6px">${k.grades.map(g => `<div class="row small"><span style="width:44px" class="b">${g.grade}등급</span><div class="bar ${g.grade === 1 ? '' : 'y'}" style="flex:1"><i style="width:${Math.min(100, g.pct)}%"></i></div><span style="width:44px;text-align:right">${g.pct}%</span></div>`).join('')}</div>
      </div>`;
    }).join('');
    const peers = r.keys.map(k => `<div class="kv"><span class="b">${esc(k.key)}</span><span>${k.peers == null ? '<span class="mute">로그인하면 보여요</span>' : k.peers ? `<b>${fmt(k.peers)}명</b>이 최근 30일에 찾았어요` : '<span class="mute">아직 찾은 분이 적어요</span>'}</span></div>`).join('');
    const d = r.diag;
    const diag = d ? `<div class="kv"><span>글자 수</span><span><b>${d.length}자</b> · ${r.pooled ? '4년' : r.year} 1등급 평균 ${d.avgLength}자${d.length < d.avgLength - 10 ? ' <span class="blue b">짧은 편</span>' : d.length > d.avgLength + 10 ? ' <span class="up b">긴 편</span>' : ''}</span></div>
        <div class="kv"><span>끝맺음</span><span><b>'${esc(d.ending)}'</b> · 1등급 ${d.g1Count}편 중 ${d.endingCount}편</span></div>
        ${d.combo != null ? `<div class="kv"><span>같은 조합</span><span>${esc(q)} 모두 들어간 수상작 <b>${d.combo}편</b>${d.combo >= 10 ? ' <span class="up b">흔한 조합</span>' : d.combo <= 2 ? ' <span class="blue b">드문 조합</span>' : ''}</span></div>` : ''}`
      : `<p class="small mute" style="margin:0">제목 초안을 적으면 길이와 끝맺음을 1등급과 견줘 드려요.</p><a class="link small" href="#/search">초안 적으러 가기 ›</a>`;
    const EDU = 'https://www.edunet.net/rsrchCnfrncRprt/list/120';
    const sim = r.similar.map(t => `<a class="title-item" href="${EDU}" target="_blank" rel="noopener" data-act="edunet" data-v="${esc(t.title)}"><b>${t.grade === 1 ? '<span class="g1">1등급</span>' : ''}${esc(t.title)}</b><span>${[t.year, t.region, t.grade + '등급', t.area].filter(Boolean).map(esc).join(' · ')} ›</span></a>`).join('');
    const s = (S.boot && S.boot.settings) || {};
    view.innerHTML = `
      ${example ? '<div class="sec" style="padding-top:16px"><div class="notice">' + ICON.shield + '<span>예시 결과예요. 내 주제로 보려면 로그인 후 분석해 주세요.</span></div></div>' : ''}
      <section class="sec stack" style="gap:6px">
        <div class="tiny mute b">${r.contestName ? esc(r.contestName) + ' · ' : ''}${esc(r.level)}${r.area ? ' · ' + esc(r.area) : ''} · 2023~${r.year} 수상작</div>
        <h2 style="margin:0">'${esc(q)}' 관련 수상작 <span class="blue">${fmt(r.total)}편</span></h2>
        ${r.counted ? `<div class="tiny mute">무료 ${r.remaining}회 남았어요</div>` : r.repeat ? '<div class="tiny mute">전에 했던 검색이라 횟수를 세지 않았어요</div>' : ''}
      </section>
      <div class="jump"><div class="chips scroll">${[['sec-share', '수상작 비중'], ['sec-peers', '관심 선생님'], ['sec-diag', '제목 진단'], ['sec-top', '비슷한 수상작']].map(x => `<button type="button" class="chip s" data-act="jump" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>
      <section class="sec stack" id="sec-share"><h2>1등급 제목 속 비중</h2><div class="grid2 stack">${keyCards}</div></section>
      <section class="sec" id="sec-peers"><h2>이 키워드에 관심 있는 선생님</h2><div class="card">${peers}</div></section>
      <section class="sec" id="sec-diag"><h2>제목 진단</h2><div class="card">${diag}</div></section>
      <section class="sec" id="sec-top"><h2>비슷한 수상작</h2><p class="small mute" style="margin:0 0 4px">제목을 누르면 제목이 복사되고 에듀넷 연구대회 보고서 화면이 열려요. 교사 로그인 후 상세검색에 붙여 넣으세요.</p><div>${sim}</div></section>
      <section class="sec stack">
        ${example ? '<a class="btn" href="#/search">내 주제로 분석하기</a>' : '<button class="btn" type="button" data-act="share">결과 나누기</button><a class="btn line" href="#/search">다른 말로 다시 찾기</a>'}
        <div class="card soft row small"><img src="img/book.jpg" width="44" alt="" style="border-radius:4px"><span>제목 다음은 보고서예요. 『${esc(s['책 제목'] || '7전8기 사또샘의 연구대회 도전기')}』 ${esc(s['책 상태'] || '')} <a href="#/about">›</a></span></div>
      </section>
      ${foot()}`;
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
        <div><h2 style="margin:0">무료 검색 3회를<br>모두 쓰셨어요</h2><a class="link small" href="#/records">지난 3번 결과는 계속 볼 수 있어요 ›</a></div></div></section>
      <section class="sec"><h3 class="row" style="gap:8px">${ICON.shield}왜 횟수를 제한하나요?</h3>
        <p class="small" style="color:var(--ink2)">'관심 키워드' 통계는 실제로 연구대회를 준비하는 선생님들의 검색으로 만들어요. <b>통계의 신뢰성을 확보하기 위해</b> 확인된 선생님께만 무제한 검색을 열어 드려요.</p></section>
      <section class="sec stack">
        <h2 style="margin:0">더 쓰고 싶으시다면</h2><div class="small mute">편한 곳 한 군데만 들러 주세요.</div>
        <div class="notice">${ICON.shield}<span>${esc(s['코드 안내 문구'] || '통계의 신뢰도를 위해 코드는 주기적으로 바뀌어요. 받으신 코드는 다른 분과 공유하지 말아 주세요. 한 번 열면 계속 무제한이에요.')}</span></div>
        <div class="card stack" style="gap:10px"><b>인스타그램 @ssattosam</b>
          <div class="row small"><span class="step">1</span><span>편하게 <b>DM</b>을 주시거나, <b>아무 게시글에나 댓글</b>을 남겨 주세요</span></div>
          <div class="row small"><span class="step">2</span><span>사또샘이 <b>DM으로 코드</b>를 보내 드려요</span></div>
          <a class="link" href="${esc(s['인스타그램'] || 'https://www.instagram.com/ssattosam')}" target="_blank" rel="noopener">인스타그램 열기 ›</a></div>
        <div class="card stack" style="gap:10px"><b>네이버 블로그</b>
          <div class="small">이웃공개 <b>'코드'</b> 글에서 보실 수 있어요.</div>
          <a class="link" href="${esc(s['코드 글 링크'] || s['블로그'] || 'https://blog.naver.com/ssattosam')}" target="_blank" rel="noopener">'코드' 글 열기 ›</a></div>
      </section>
      <section class="sec stack">
        <label class="lb" for="code">받은 코드 입력</label>
        <div class="row"><input class="inp" id="code" autocomplete="off" autocapitalize="characters" placeholder="받은 코드"><button class="btn" style="width:auto;padding:0 22px" type="button" data-act="redeem">열기</button></div>
        <div id="cerr"></div>
        <div class="tiny mute">코드를 넣으면 이 구글 계정은 바로 무제한으로 바뀌어요.</div>
      </section>${foot()}`;
  }
  async function redeem() {
    const code = $('#code').value.trim();
    if (!code) return;
    try {
      await api('redeem', { code: code }, true);
      await loadMe();
      toast('무제한으로 열렸어요!');
      location.hash = '#/search';
    } catch (e) { if (!e.quiet) $('#cerr').innerHTML = `<div class="err">${esc(e.msg)}</div>`; }
  }

  // ---------- 내 기록 ----------
  async function records() {
    nav('search');
    if (!validCred()) { view.innerHTML = `<div class="empty"><img src="img/satto.png" alt=""><p>로그인하면 지난 검색을 다시 볼 수 있어요.</p></div><div class="sec"><div class="gbtn" id="gsiRec"></div></div>`; gButton($('#gsiRec')); return; }
    view.innerHTML = loading(3);
    await loadMe();
    const h = (S.me && S.me.history) || [];
    const drafts = store.get('drafts', []);
    view.innerHTML = `
      <section class="sec stack"><h2 style="margin:0">내 기록</h2><div class="small mute">${esc(S.cred.email)} · ${S.me && S.me.unlimited ? '무제한' : `무료 ${S.me ? S.me.remaining : 0}회 남음`}</div></section>
      <section class="sec stack"><h3>지난 검색</h3>
        ${h.length ? h.map((x, i) => `<button type="button" class="card between" style="width:100%;text-align:left;background:#fff;cursor:pointer" data-act="replay" data-i="${i}"><span><b>${esc([x.params.C, x.params.A, x.params.B].filter(Boolean).join(' · '))}</b><br><span class="tiny mute">${x.params.contest && x.params.contest !== '수업혁신' ? esc(x.params.contest) + ' · ' : ''}${esc(x.params.level)}${x.params.area ? ' · ' + esc(x.params.area) : ''}</span></span><span class="blue b small">다시 보기 ›</span></button>`).join('') : '<p class="small mute">아직 검색 기록이 없어요.</p>'}
        <p class="tiny mute" style="margin:0">다시 보기는 횟수를 세지 않아요.</p></section>
      <section class="sec stack"><h3>내 제목 초안</h3>
        ${drafts.length ? drafts.map((d, i) => `<div class="card between"><span><b>${esc(d.title)}</b><br><span class="tiny mute">v${drafts.length - i} · ${d.title.length}자</span></span></div>`).join('') : '<p class="small mute">제목 초안을 적어 분석하면 이 기기에 저장돼요.</p>'}
        <p class="tiny mute" style="margin:0">초안은 이 기기에만 저장되고 서버로 보내지 않아요.</p></section>
      <section class="sec"><button class="btn line" type="button" data-act="logout">로그아웃</button></section>${foot()}`;
  }
  async function replay(i) {
    const x = S.me && S.me.history && S.me.history[i];
    if (!x) return;
    view.innerHTML = loading(4);
    try { const r = await api('replay', x.params, true); r.params = x.params; S.result = r; store.set('lastResult', r); location.hash = '#/result'; if (location.hash === '#/result') result(); }
    catch (e) { if (!e.quiet) view.innerHTML = errBox(e.msg, 'reload'); }
  }

  // ---------- 수상작 통계 ----------
  async function stats() {
    nav('stats');
    try { await ensureBoot(); } catch (_) { }
    const st = store.get('statsF', { level: S.level, area: '' });
    st.contest = contestNow(st.contest || '수업혁신'); st.level = fixLevel(st.level || S.level, st.contest);
    if (st.contest !== '수업혁신') st.area = '';
    store.set('statsF', st);
    view.innerHTML = `<section class="sec stack">${contestBar(st.contest, 'stats-contest')}<div class="between"><h2 style="margin:0">수상작 통계</h2>${levelSeg(st.level, 'stats-level', levelsOf(st.contest))}</div>
      ${st.contest === '수업혁신' ? `<div class="chips">${['', '교과', '융합', '창체'].map(a => `<button type="button" class="chip s ${st.area === a ? 'on' : ''}" data-act="stats-area" data-v="${a}">${a || '전체'}</button>`).join('')}</div>` : `<div class="tiny mute">${esc(CONTEST_FULL[st.contest])}${st.level === '중등' ? ' · 중등에는 고등·특수학교도 함께 담았어요' : ''}</div>`}</section><div id="sbody">${loading(4)}</div>`;
    let d;
    try { d = await api('stats', Object.assign({}, st, validCred() ? { token: S.cred.token } : {})); } catch (e) { $('#sbody').innerHTML = errBox(e.msg, 'reload'); return; }
    if (!validCred() || d.masked) return statsLocked(d);
    $('#sbody').innerHTML = statsBody(d);
    S.statsData = d;
    drawLine();
  }
  // ---------- 수상작 통계 조각 ----------
  const PLACE = { C: ['주제', '#0B5A9C'], A: ['방법', '#100D0D'], B: ['역량', '#C3121B'] };
  function ptag(p) { const x = PLACE[p]; return x ? `<span class="ptag" style="color:${x[1]};border-color:${x[1]}">${x[0]}</span>` : ''; }
  function spark(tr) {
    const W = 64, H = 22, mx = Math.max.apply(null, tr.concat([1]));
    const pts = tr.map((v, i) => `${(i * (W - 4) / (tr.length - 1) + 2).toFixed(1)},${(H - 3 - v / mx * (H - 6)).toFixed(1)}`).join(' ');
    const up = tr[tr.length - 1] >= tr[0];
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><polyline fill="none" stroke="${up ? '#C3121B' : '#0B5A9C'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/></svg>`;
  }
  function statsInsights(d) {
    const out = [], fy = d.firstYear || d.years[0];
    if (d.rising && d.rising[0]) { const r = d.rising[0]; out.push(['뜨는 말', `<b>'${esc(r.key)}'</b>이 1등급 제목에서 ${fy}년 ${r.from}% → ${d.year}년 <b class="up">${r.to}%</b>로 가장 크게 늘었어요.`]); }
    if (d.falling && d.falling[0]) { const f = d.falling[0]; out.push(['지는 말', `<b>'${esc(f.key)}'</b>은 ${f.from}% → <b class="down">${f.to}%</b>로 줄었어요. 흔한 말일수록 눈에 덜 띌 수 있어요.`]); }
    const sum = (d.slots || []).reduce((t, n) => t + n, 0);
    if (sum) out.push(['세 자리', `1등급 제목의 <b>${Math.round(d.slots[3] / sum * 100)}%</b>는 주제·방법·역량을 모두 담았어요.`]);
    const ends = d.endings.filter(e => e.end !== '기타');
    if (ends[0]) out.push(['끝맺음', `가장 많은 끝맺음은 <b>'${esc(ends[0].end)}'</b>(${ends[0].pct}%)예요.`]);
    if (d.avgOthers) { const g = d.avgLength - d.avgOthers; out.push(['길이', Math.abs(g) <= 2 ? `1등급 평균 <b>${d.avgLength}자</b>, 2·3등급은 ${d.avgOthers}자예요. 길이보다는 무엇을 담았는지가 중요해요.` : `1등급 평균 <b>${d.avgLength}자</b>로 2·3등급보다 ${Math.abs(g)}자 ${g < 0 ? '짧아요' : '길어요'}.`]); }
    return out.length ? `<section class="sec"><div class="insight"><h2 style="margin:0 0 4px">한눈에 읽기</h2><p class="small mute" style="margin:0 0 10px">${d.contest && d.contest !== '수업혁신' ? esc(d.contest) + ' · ' : ''}${d.level} ${d.area || '전체'} · ${esc(d.baseLabel || (d.year + ' 1등급 ' + d.g1 + '편'))} 기준${d.pooled ? ' · 올해 1등급이 20편 미만이라 4년을 합쳐 봤어요' : ''}${d.g1 < 20 ? ' · 편수가 적어 참고로만 봐 주세요' : ''}</p>
      ${out.map(x => `<div class="ins-row"><span class="ins-k">${x[0]}</span><span class="ins-v">${x[1]}</span></div>`).join('')}</div></section>` : '';
  }
  function moveCard(title, list, up) {
    if (!list || !list.length) return '';
    return `<div class="card stack" style="gap:10px"><b class="${up ? 'up' : 'down'}">${up ? '▲' : '▼'} ${title}</b>${list.map(m => `<div class="mv"><span class="mv-k">${esc(m.key)} ${ptag(m.place)}</span><span class="mv-v">${m.from}% → <b>${m.to}%</b></span></div>`).join('')}</div>`;
  }
  function statsBody(d, preview) {
    if (!d.g1) {
      const mx = Math.max.apply(null, d.byYear.map(y => y.n).concat([1]));
      return `<section class="sec"><div class="card soft stack" style="gap:6px"><b>${d.year}년 ${esc(d.level)} ${esc(d.area || '')} 1등급 수상작이 아직 없어요</b><span class="small mute">'전체'를 고르면 더 많은 수상작으로 볼 수 있어요.</span></div></section>
        <section class="sec"><h2>해마다 수상작 수</h2><p class="small mute" style="margin:0 0 10px">진한 부분이 1등급이에요</p><div class="card"><div class="trend stack-col" style="height:140px">${d.byYear.map(y => `<div><span class="v">${y.n}</span><span class="col2" style="height:${Math.max(4, y.n / mx * 96)}px"><i style="height:${y.n ? y.g1 / y.n * 100 : 0}%"></i></span><span class="y">${y.year}<br>1등급 ${y.g1}</span></div>`).join('')}</div></div></section>${foot()}`;
    }
    const maxN = Math.max.apply(null, d.byYear.map(y => y.n).concat([1]));
    const sum = (d.slots || []).reduce((t, n) => t + n, 0);
    const slotItems = sum ? [['세 자리 모두', d.slots[3]], ['두 자리', d.slots[2]], ['한 자리', d.slots[1]], ['기타', d.slots[0]]].map(x => ({ key: x[0], n: x[1], pct: Math.round(x[1] / sum * 1000) / 10 })).filter(x => x.n) : [];
    const ends = d.endings.filter(e => e.end !== '기타').slice(0, 5), etcN = d.g1 - ends.reduce((t, e) => t + e.n, 0);
    const endItems = ends.map(e => ({ key: e.end, n: e.n, pct: e.pct })).concat(etcN > 0 ? [{ key: '기타', n: etcN, pct: Math.round(etcN / Math.max(1, d.g1) * 1000) / 10 }] : []);
    const legend = (items, unit) => items.map((x, i) => `<div class="sh-row${x.key === '기타' ? ' etc' : ''}"><span class="sh-n"></span><span class="sh-k"><i style="background:${x.key === '기타' ? ETC : SHARE_COLORS[i % SHARE_COLORS.length]}"></i>${x.key === '기타' ? (unit === 'end' ? '그 밖의 끝맺음' : '없음') : esc(x.key)}</span><span class="sh-bar">${x.key === '기타' ? '' : `<b style="width:${Math.max(4, x.pct / Math.max.apply(null, items.filter(y => y.key !== '기타').map(y => y.pct).concat([1])) * 100)}%;background:${SHARE_COLORS[i % SHARE_COLORS.length]}"></b>`}</span><span class="sh-p">${x.pct}%</span></div>`).join('');
    const maxR = Math.max.apply(null, d.regions.map(r => r.n).concat([1]));
    const edgeMax = Math.max.apply(null, (d.edge || []).map(e => Math.max(e.g1, e.others)).concat([1]));
    return `
      ${preview ? '' : `<section class="sec"><div class="big-stats">
        <div><div class="num">${fmt(d.total)}<small>편</small></div><div class="small b mute">2023~${d.year} 수상작</div></div>
        <div><div class="num blue">${d.avgLength}<small>자</small></div><div class="small b mute">${d.pooled ? '4년간' : d.year} 1등급 평균 길이</div></div>
      </div></section>`}
      ${statsInsights(d)}
      <section class="sec"><h2>${d.pooled ? '4년간' : d.year} 1등급 제목에 많이 쓰인 말</h2><p class="small mute" style="margin:0 0 10px">1등급 ${d.g1}편 중 이 말이 들어간 비율 · 오른쪽 선은 ${d.years[0]}년부터의 흐름${(d.byYear || []).some(y => y.g1 < 20) ? ' (해마다 1등급 ' + (d.byYear || []).map(y => y.g1).join('·') + '편)' : ''}</p>
        <div class="card stack" style="gap:14px">${d.top.map((t, i) => { const z = t.trend[t.trend.length - 1], a = t.trend[0]; return `<div><div class="between small"><span><b>${i + 1}. ${esc(t.key)}</b> ${ptag(t.place)}</span><span class="row" style="gap:10px">${spark(t.trend)}<b style="min-width:52px;text-align:right">${t.pct}%</b></span></div>
          <div class="bar" style="margin:6px 0 0"><i style="width:${Math.min(100, t.pct)}%"></i></div></div>`; }).join('')}</div></section>
      ${(d.rising && d.rising.length) || (d.falling && d.falling.length) ? `<section class="sec"><h2>뜨는 말 · 지는 말</h2><p class="small mute" style="margin:0 0 10px">1등급 제목 속 비율, ${d.firstYear || d.years[0]}년 → ${d.year}년</p>
        <div class="grid2 g-tight">${moveCard('뜨는 말', d.rising, true)}${moveCard('지는 말', d.falling, false)}</div></section>` : ''}
      ${d.edge && d.edge.length ? `<section class="sec"><h2>1등급이 더 자주 쓴 말</h2><p class="small mute" style="margin:0 0 10px">${d.pooled ? '4년간' : d.year} 1등급과 2·3등급 제목 속 비율 비교</p>
        <div class="card stack" style="gap:12px">${d.edge.map(e => `<div><div class="between small"><span><b>${esc(e.key)}</b> ${ptag(e.place)}</span><span class="b up">+${e.diff}%p</span></div>
          <div class="pair"><span class="pl">1등급</span><span class="bar"><i style="width:${e.g1 / edgeMax * 100}%"></i></span><span class="pv">${e.g1}%</span></div>
          <div class="pair"><span class="pl">2·3등급</span><span class="bar gray"><i style="width:${e.others / edgeMax * 100}%"></i></span><span class="pv">${e.others}%</span></div></div>`).join('')}</div></section>` : ''}
      ${slotItems.length ? `<section class="sec"><h2>제목의 세 자리, 얼마나 채웠을까</h2><p class="small mute" style="margin:0 0 10px">주제·방법·역량 키워드를 몇 자리나 담았는지 · ${d.pooled ? '4년간' : d.year} 1등급</p>
        <div class="card share-card"><div class="share-chart">${donut(slotItems, 180, '가장 많은 구성')}</div><div class="share-legend">${legend(slotItems, 'slot')}
          <div class="place-bars">${(d.placeShare || []).map(x => `<div class="pair"><span class="pl" style="color:${PLACE[x.place][1]}">${PLACE[x.place][0]}</span><span class="bar"><i style="width:${x.pct}%;background:${PLACE[x.place][1]}"></i></span><span class="pv">${x.pct}%</span></div>`).join('')}</div>
          <div class="tiny mute">아래 막대: 그 자리 키워드가 들어간 1등급 제목 비율</div></div></div></section>` : ''}
      <section class="sec"><h2>연도별 변화</h2><p class="small mute" style="margin:0 0 10px">해마다 1등급 제목 중 이 말이 들어간 비율(%) · 말을 눌러 최대 4개까지 견줘 보세요</p>
        <div class="card stack"><div class="chips" id="lineKeys">${d.top.map((t, i) => `<button type="button" class="chip s ${i < 3 ? 'on' : ''}" data-act="line-key" data-v="${esc(t.key)}">${esc(t.key)}</button>`).join('')}</div>
        <div id="lineChart" class="line-wrap">${preview ? '<svg viewBox="0 0 340 180" width="100%"><polyline fill="none" stroke="#0B5A9C" stroke-width="3" points="30,110 130,100 230,50 330,55"/><polyline fill="none" stroke="#C3121B" stroke-width="3" points="30,160 130,140 230,138 330,90"/><polyline fill="none" stroke="#D99A00" stroke-width="3" points="30,120 130,85 230,82 330,112"/></svg>' : ''}</div></div></section>
      <section class="sec grid2">
        ${endItems.length ? `<div><h2>끝맺음</h2><div class="card share-card one"><div class="share-chart">${donut(endItems, 160, '가장 많은 끝맺음')}</div><div class="share-legend">${legend(endItems, 'end')}</div></div></div>` : ''}
        ${d.regions && d.regions.length ? `<div><h2>1등급이 많은 지역</h2><div class="card stack" style="gap:10px">${d.regions.map(r => `<div class="pair"><span class="pl" style="width:44px">${esc(r.region)}</span><span class="bar"><i style="width:${r.n / maxR * 100}%"></i></span><span class="pv">${r.n}편</span></div>`).join('')}</div></div>` : ''}
      </section>
      <section class="sec"><h2>해마다 수상작 수</h2><p class="small mute" style="margin:0 0 10px">진한 부분이 1등급이에요</p><div class="card"><div class="trend stack-col" style="height:140px">${d.byYear.map(y => `<div><span class="v">${y.n}</span><span class="col2" style="height:${Math.max(4, y.n / maxN * 96)}px"><i style="height:${y.n ? y.g1 / y.n * 100 : 0}%"></i></span><span class="y">${y.year}<br>1등급 ${y.g1}</span></div>`).join('')}</div></div></section>
      ${preview ? '' : `<section class="sec"><a class="card yellow between" style="text-decoration:none;color:var(--ink)" href="#/trend"><span><b>지금 선생님들은 무엇을 찾을까?</b><br><span class="small">관심 키워드 순위 보기</span></span><span class="b">›</span></a></section>
      ${foot()}`}`;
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
      regions: [32, 8, 7, 7, 7].map(n => ({ region: '지역', n: n })),
      byYear: ys.map((y, i) => ({ year: y, n: [65, 151, 189, 255][i], g1: [22, 51, 63, 85][i] })) };
    $('#sbody').innerHTML = `
      <section class="sec"><div class="big-stats">
        <div><div class="num">${fmt(d.total)}<small>편</small></div><div class="small b mute">2023~${d.year} 수상작</div></div>
        <div><div class="num blue">${d.avgLength}<small>자</small></div><div class="small b mute">${d.year} 1등급 평균 길이</div></div>
      </div></section>
      <div class="veil stats-veil"><div class="veil-in" aria-hidden="true">${statsBody(fake, true)}</div>
      <div class="veil-over"><div class="card stack" style="background:#fff;box-shadow:0 8px 28px rgba(0,0,0,.12);text-align:center;max-width:300px">
        <img src="img/satto.png" width="56" height="56" style="border-radius:28px;margin:0 auto" alt="">
        <b style="font-size:18px">로그인하면 통계가 보여요</b>
        <span class="small mute">한눈에 읽기, 뜨는 말·지는 말, 1등급 비교, 세 자리 도넛, 연도별 변화, 끝맺음·지역까지 통계 9가지를 볼 수 있어요.</span>
        <button class="btn" type="button" data-act="login">구글로 로그인하기</button></div></div>
      </div>
      ${foot()}`;
  }
  const LINE_COLORS = ['#0B5A9C', '#C3121B', '#D99A00', '#100D0D'];
  function drawLine() {
    const d = S.statsData, box = $('#lineChart');
    if (!d || !box) return;
    const keys = $$('#lineKeys .chip.on').map(b => b.dataset.v).slice(0, 4);
    $$('#lineKeys .chip').forEach(b => { const i = keys.indexOf(b.dataset.v); b.style.background = i >= 0 ? LINE_COLORS[i] : ''; b.style.borderColor = i >= 0 ? LINE_COLORS[i] : ''; b.style.color = i === 2 ? '#100D0D' : ''; });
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
    const legend = series.map((t, si) => { const a = t.trend[0], z = t.trend[t.trend.length - 1]; return `<div class="kv small"><span class="row" style="gap:8px"><i style="width:12px;height:12px;border-radius:6px;background:${LINE_COLORS[si]};display:inline-block"></i><b>${esc(t.key)}</b></span><span>${d.years[0]} ${a}% → ${d.years[d.years.length - 1]} <b>${z}%</b> ${z > a ? '<span class="up b">▲</span>' : z < a ? '<span class="down b">▼</span>' : ''}</span></div>`; }).join('');
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="연도별 1등급 비중 변화">${g}</svg><div>${legend}</div>`;
  }

  // ---------- 관심 키워드 ----------
  async function trend() {
    nav('trend');
    try { await ensureBoot(); } catch (_) { }
    const tf = store.get('trendF', { level: S.level }); tf.includeWC = true;
    tf.contest = contestNow(tf.contest); tf.level = fixLevel(tf.level || S.level, tf.contest);
    view.innerHTML = `<section class="sec stack"><div class="between"><h2 style="margin:0">관심 키워드</h2>${levelSeg(tf.level, 'trend-level', levelsOf(tf.contest))}</div>
      ${contestBar(tf.contest, 'trend-contest')}
      <div class="small mute"><b style="color:var(--ink)">${esc(CONTEST_FULL[tf.contest] || tf.contest)} · ${esc(tf.level)}</b> · 이 대회를 준비하는 선생님들이 고른 키워드만 모았어요.</div></section><div id="tbody">${loading(4)}</div>`;
    let d;
    try { d = await api('trend', Object.assign({}, tf, validCred() ? { token: S.cred.token } : {})); } catch (e) { $('#tbody').innerHTML = errBox(e.msg, 'reload'); return; }
    if (!validCred() || d.masked) return trendLocked(d);
    const total = d.list.reduce((s, x) => s + x.people, 0);
    const ch = x => x.change === 'new' ? '<span class="c up">NEW</span>' : x.change > 0 ? `<span class="c up">▲ ${x.change}</span>` : x.change < 0 ? `<span class="c down">▼ ${-x.change}</span>` : '<span class="c mute">–</span>';
    $('#tbody').innerHTML = `${shareBlock(d)}${cloudBlock(d)}
      <section class="sec"><h2>지난달과 이번 달 순위</h2><p class="small mute" style="margin:0 0 6px">${esc(d.month)} · 1인 1회 기준</p>
        ${d.list.length ? `<div>${d.list.map(x => `<div class="rank-row"><span class="n">${x.rank}</span><span class="w">${esc(x.key)}</span><span class="small mute">${fmt(x.people)}명</span>${ch(x)}</div>`).join('')}</div>` : '<div class="empty" style="padding:28px 0">이번 달 검색이 아직 없어요.</div>'}
      </section>
      <section class="sec"><h2>덜 붐비는 주제</h2>
        ${total >= 30 && d.quiet.length ? `<p class="small mute" style="margin:0 0 10px">1등급에는 자주 나오는데 이번 달 찾는 선생님은 적은 말이에요.</p><div class="stack">${d.quiet.map(x => `<div class="card between"><span><b>${esc(x.key)}</b><br><span class="tiny mute">${esc(d.contest || '')} ${d.level} 1등급 ${x.share}% · 이번 달 ${fmt(x.people)}명</span></span></div>`).join('')}</div>`
        : '<div class="card soft small">이번 달 검색이 더 쌓이면 보여 드려요.</div>'}
      </section>${foot()}`;
  }
  // 이번 달 관심 키워드 비중 (도넛 그래프) — 브랜드 색만 쓰고, 5위까지 + 기타
  const SHARE_COLORS = ['#0B5A9C', '#C3121B', '#FFCF00', '#100D0D', '#7FA7D1'], ETC = '#E4E0D6';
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
      <text x="100" y="78" text-anchor="middle" font-size="13" font-weight="700" fill="#6B6B6B">${label || '이번 달 1위'}</text>
      <text x="100" y="108" text-anchor="middle" font-size="${String(t.key).length > 4 ? 20 : 26}" font-weight="900" fill="#100D0D">${esc(t.key)}</text>
      <text x="100" y="134" text-anchor="middle" font-size="18" font-weight="900" fill="#0B5A9C">${t.pct === '' ? '' : Number(t.pct).toFixed(1) + '%'}</text></svg>`;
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
    return `<section class="sec"><h2>이번 달 관심 키워드 비중</h2><p class="small mute" style="margin:0 0 10px">${esc(d.month)} · 선생님들이 고른 키워드 ${fmt(s.total)}번 중 차지한 비율</p>
      <div class="card share-card"><div class="share-chart">${donut(items, 196)}</div><div class="share-legend">${rows}</div></div></section>`;
  }
  // 주제·방법·역량을 한 화면에 (워드클라우드) — 노랑은 글자색으로 쓰지 않음
  const CLOUD = { C: ['주제·화두', '#0B5A9C'], A: ['수업 방법', '#100D0D'], B: ['기를 역량·모습', '#C3121B'] };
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
    const words = arr.map(x => `<span class="cw" style="font-size:${x.s}px;font-weight:${x.w};color:${CLOUD[x.p][1]}" title="${esc(x.key)} · ${fmt(x.people)}명">${esc(x.key)}</span>`).join('');
    const legend = ['C', 'A', 'B'].map(p => `<span class="cl-chip"><i style="background:${CLOUD[p][1]}"></i>${CLOUD[p][0]}</span>`).join('');
    return `<section class="sec"><h2>주제 · 방법 · 역량 한눈에</h2><p class="small mute" style="margin:0 0 10px">글자가 클수록 이번 달 많이 찾은 말이에요.</p>
      <div class="cloud-wrap"><div class="cloud">${words}</div><div class="cl-legend">${legend}</div></div></section>`;
  }
  // 로그인 전: 진짜 순위 대신 자리만 채운 글자를 흐리게 보여 줌
  function trendLocked(d) {
    const fake = ['수업 키워드', '키워드', '배움 키워드', '수업 방법', '역량 키워드', '주제', '키워드 하나', '수업 화두'];
    const n = Math.max(5, Math.min(8, d.rows || 6));
    const rows = Array.from({ length: n }, (_, i) => `<div class="rank-row"><span class="n">${i + 1}</span><span class="w">${fake[i % fake.length]}</span><span class="small mute">${9 - i}명</span><span class="c ${i % 3 ? 'down' : 'up'}">${i % 3 ? '▼ 1' : '▲ 2'}</span></div>`).join('');
    $('#tbody').innerHTML = `
      <section class="sec"><h2>지난달과 이번 달 순위</h2><p class="small mute" style="margin:0 0 6px">${esc(d.month || '')} · 1인 1회 기준</p>
        <div class="veil"><div class="veil-in" aria-hidden="true"><div class="card share-card" style="margin-bottom:12px">${donut([{ key: '키워드', pct: 28 }, { key: '', pct: 22 }, { key: '', pct: 17 }, { key: '', pct: 13 }, { key: '', pct: 10 }, { key: '기타', pct: 10 }], 150)}</div>${rows}
          <div class="card" style="margin-top:20px"><b>덜 붐비는 주제</b><br><span class="small">1등급에는 많은데 찾는 사람은 적은 말</span></div></div>
          <div class="veil-over"><div class="card stack" style="background:#fff;box-shadow:0 8px 28px rgba(0,0,0,.12);text-align:center;max-width:300px">
            <img src="img/satto.png" width="56" height="56" style="border-radius:28px;margin:0 auto" alt="">
            <b style="font-size:18px">로그인하면 순위가 보여요</b>
            <span class="small mute">이번 달 관심 키워드 비중과 순위, 주제·방법·역량 워드클라우드까지 볼 수 있어요.</span>
            <button class="btn" type="button" data-act="login">구글로 로그인하기</button></div></div>
        </div>
      </section>${foot()}`;
  }

  // ---------- 사또샘 ----------
  async function about() {
    nav('about');
    let s = {};
    try { s = (await ensureBoot()).settings || {}; } catch (_) { }
    const course = s['연수 상태'] === '신청하기' && s['연수 링크'];
    const bookBuy = s['책 링크'];
    view.innerHTML = `
      <section class="sec row" style="gap:16px"><img src="img/satto.png" width="88" height="88" style="border-radius:44px" alt="사또샘 캐릭터">
        <div><div class="small mute b">중등 역사교사</div><h2 style="margin:2px 0">사또샘</h2>
        <div class="small"><b>2026 수업혁신사례연구대회 전국 1등급</b><br>연구대회 4년 연속 입상</div></div></section>
      <section class="sec"><h2>연구대회</h2><div class="card">
        ${[['2026', '수업혁신사례연구대회', '경기 2등급 · <b>전국 1등급</b>'], ['2025', '수업혁신사례연구대회', '경기 1등급'], ['2024', '수업혁신사례연구대회', '경기 1등급 · 전국 3등급'], ['2023', '인성교육실천사례연구발표대회', '경기 2등급']].map(a => `<div class="award"><span class="yr">${a[0]}</span><span class="aw-b"><span class="aw-t">${a[1]}</span><span class="aw-r">${a[2]}</span></span></div>`).join('')}</div></section>
      <section class="sec"><h2>주요 수상</h2><div class="card">
        ${[['2026', '경기도 디지털 역량강화 유공', '교육감 표창'], ['2026', "'5월의 감사, 함께 학교 이야기' 공모전", '교육부장관상'], ['2025', '학교 미디어교육 실천사례 공모', '교육감상'], ['2025', '경기 온라인 학교 학습 콘텐츠 공모', '교육감상'], ['2024', '올해의 수업혁신교사상', '교육부장관 표창'], ['2024', '신규교사를 위한 마이크로러닝 콘텐츠 공모제안', '교육감상']]
        .map(a => `<div class="award"><span class="yr">${a[0]}</span><span class="aw-b"><span class="aw-t">${a[1]}</span><span class="tg">${a[2]}</span></span></div>`).join('')}</div></section>
      <section class="sec"><h2>더 쓰고 싶으시다면</h2><p class="small mute" style="margin:0 0 6px">처음 3회로 나눈 건 '관심 키워드' 통계를 믿을 수 있게 하려는 거예요. 더 쓰고 싶으시면 편한 곳에서 코드를 받아 가세요.</p><div class="card">
        <a class="ch" href="${esc(s['인스타그램'] || 'https://www.instagram.com/ssattosam')}" target="_blank" rel="noopener"><span class="ic">IG</span><span><b>인스타그램 @ssattosam</b><br><span class="tiny mute">편하게 DM 주시거나 아무 게시글에 댓글 남겨 주세요</span></span></a>
        <a class="ch" href="${esc(s['코드 글 링크'] || s['블로그'] || 'https://blog.naver.com/ssattosam')}" target="_blank" rel="noopener"><span class="ic">B</span><span><b>네이버 블로그</b><br><span class="tiny mute">이웃공개 '코드' 글에서 보실 수 있어요</span></span></a>
      </div></section>
      <section class="sec">
        <div class="card book"><img src="img/book.jpg" alt="『7전8기 사또샘의 연구대회 도전기』 표지"><div class="stack" style="gap:6px">
          <b>『${esc(s['책 제목'] || '7전8기 사또샘의 연구대회 도전기')}』</b><span class="small mute">${esc(s['책 상태'] || '2027 출간 예정')}</span>
          <div class="book-acts">${bookBuy ? `<a class="link" href="${esc(bookBuy)}" target="_blank" rel="noopener">책 보러 가기 ›</a>` : ''}
          <button type="button" class="link" style="border:0;background:none;padding:0;color:var(--blue);cursor:pointer" data-act="go-reviews">후기 남기기 ›</button></div>
          <span class="tiny mute">후기를 남겨 주시면 몇 분께 이 책을 보내 드려요.</span></div></div>
      </section>
      ${reviewsBlock(S.boot && S.boot.reviews)}
      ${suggestBlock()}
      <section class="sec stack"><a class="btn" href="#/request">연수·강의 요청하기</a>${course ? `<a class="link" style="text-align:center" href="${esc(s['연수 링크'])}" target="_blank" rel="noopener">연수 신청하기 ›</a>` : ''}</section>
      ${foot(true)}`;
    if (S.goReviews) { S.goReviews = false; const t = $('#reviews'); if (t) setTimeout(() => window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' }), 60); }
  }
  // ---------- 기능 제안 ----------
  const SG_KINDS = ['새 기능', '불편한 점', '데이터·대회 추가', '기타'];
  function suggestBlock() {
    const logged = validCred();
    return `<section class="sec stack" id="suggest" style="gap:12px">
      <div><h2 style="margin:0">이런 기능이 있으면 좋겠어요</h2><p class="small mute" style="margin:4px 0 0">써 보시며 아쉬웠던 점, 더 있었으면 하는 기능을 들려주세요. 사또샘이 직접 읽고 다음 업데이트에 반영할게요.</p></div>
      <div class="sg-card stack" id="sg-box">
        <div class="chips" role="radiogroup" aria-label="제안 종류">${SG_KINDS.map((k, i) => `<button type="button" role="radio" aria-checked="${!i}" class="chip s ${i ? '' : 'on'}" data-act="sg-kind" data-v="${k}">${k}</button>`).join('')}</div>
        <div class="field"><label class="lb sr" for="sg-text">제안 내용</label><textarea class="inp" id="sg-text" rows="4" maxlength="1000" placeholder="예) 내 제목을 저장해 두고 나중에 다시 비교하고 싶어요."></textarea><div class="tiny mute" id="sg-count" style="text-align:right">0/1000</div></div>
        ${logged ? `<div class="tiny mute">${esc(S.cred.email)} 계정으로 보내요. 답이 필요하면 이 메일로 연락드릴게요.</div>`
          : `<div class="field"><label class="lb small" for="sg-email">답장 받을 메일 <span class="mute">(선택)</span></label><input class="inp" id="sg-email" type="email" inputmode="email" autocomplete="email" placeholder="비워 두셔도 돼요"></div>`}
        <div id="sg-err"></div>
        <button class="btn line" type="button" data-act="sg-send">제안 보내기</button>
      </div></section>`;
  }
  async function suggestSend(btn) {
    const ta = $('#sg-text'), text = ta ? ta.value.trim() : '';
    const err = $('#sg-err');
    if (text.length < 5) { err.innerHTML = '<div class="err">제안을 다섯 글자 이상 적어 주세요.</div>'; ta.focus(); return; }
    const kind = ($('[data-act=sg-kind].on') || {}).dataset;
    const body = { kind: kind ? kind.v : '기타', text: text, level: S.level || '', email: ($('#sg-email') || {}).value || '' };
    if (validCred()) body.token = S.cred.token;
    btn.disabled = true; btn.textContent = '보내는 중…'; err.innerHTML = '';
    try {
      await api('suggest', body);
      $('#sg-box').innerHTML = `<div class="sg-done"><b>고마워요! 잘 받았어요.</b><span class="small mute">보내 주신 제안은 사또샘이 직접 읽어요. 더 생각나시면 또 보내 주세요.</span>
        <button class="link small" type="button" data-act="sg-again" style="border:0;background:none;padding:0;color:var(--blue);cursor:pointer">하나 더 보내기 ›</button></div>`;
    } catch (x) { if (!x.quiet) err.innerHTML = `<div class="err">${esc(x.msg)}</div>`; btn.disabled = false; btn.textContent = '제안 보내기'; }
  }
  // ---------- 후기 ----------
  function stars(n, cls) {
    const k = Math.round(Number(n) || 0);
    return `<span class="stars ${cls || ''}" role="img" aria-label="별점 5점 중 ${k}점">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= k ? 'on' : ''}">★</i>`).join('')}</span>`;
  }
  function reviewsBlock(r) {
    r = r || { total: 0, avg: 0, top: [] };
    const list = r.top.length ? r.top.map(x => `<article class="rv"><div class="between">${stars(x.stars)}<span class="tiny mute">${esc(x.when)}</span></div>
      <p class="rv-t">${esc(x.text)}</p><div class="tiny mute">${x.level ? esc(x.level) + ' 선생님 · ' : ''}${esc(x.who)}</div></article>`).join('')
      : '<div class="card small mute" style="text-align:center">아직 후기가 없어요. 첫 후기를 들려주세요.</div>';
    return `<section class="sec stack" id="reviews" style="gap:12px">
      <div class="between" style="align-items:flex-end"><h2 style="margin:0">선생님들의 후기</h2><span class="small mute b">총 ${fmt(r.total)}건</span></div>
      ${r.total ? `<div class="rv-sum">${stars(r.avg, 'lg')}<b>${Number(r.avg).toFixed(1)}</b><span class="small mute">/ 5</span></div>` : ''}
      <div class="stack" style="gap:10px">${list}</div>
      <div class="gift"><b>고마운 마음을 담아</b><span class="small">후기를 남겨 주신 선생님들 가운데 몇 분을 골라, 곧 나올 연구대회 책을 보내 드려요.</span><span class="tiny mute">고른 분께는 로그인한 메일로 따로 연락드릴게요.</span></div>
      <button class="btn line" type="button" data-act="review">후기 남기기</button></section>`;
  }
  async function reviewSheet() {
    if (!validCred()) return openLogin('로그인하면 후기를 남길 수 있어요.');
    let mine = null;
    try { mine = (await api('myReview', {}, true)).review; } catch (x) { if (x.quiet) return; }
    const m = mine || { stars: 0, text: '', level: S.level };
    sheet(`<h2>후기 남기기</h2><p class="small mute">써 보신 그대로 편하게 들려주세요. 다음 선생님들께 큰 도움이 돼요.</p>
      <form id="rform" class="stack" novalidate>
        <div class="field"><span class="lb" id="rstar-lb">별점</span><div id="rstars" class="star-pick" role="radiogroup" aria-labelledby="rstar-lb" data-n="${m.stars || 0}">
          ${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${i === m.stars}" aria-label="${i}점" class="${i <= m.stars ? 'on' : ''}" data-act="star" data-v="${i}">★</button>`).join('')}</div></div>
        <div class="field"><span class="lb">학교급</span><div class="chips">${['초등', '중등', '기타'].map(l => `<button type="button" class="chip s ${l === m.level ? 'on' : ''}" data-act="rlevel" data-v="${l}">${l}</button>`).join('')}</div></div>
        <div class="field"><label class="lb" for="rtext">후기</label><textarea class="inp" id="rtext" rows="5" maxlength="1000" placeholder="어떤 점이 도움이 되었는지, 제목을 어떻게 다듬으셨는지 들려주세요.">${esc(m.text)}</textarea><div class="tiny mute" id="rcount" style="text-align:right">${m.text.length}/1000</div></div>
        <label class="check small"><input type="checkbox" name="consent" ${mine ? 'checked' : ''}>후기를 사이트에 보여 주는 데 동의해요.</label>
        <div id="rerr"></div><button class="btn" type="submit">${mine ? '후기 고치기' : '후기 남기기'}</button></form>`);
    const ta = $('#rtext'); ta.addEventListener('input', () => { $('#rcount').textContent = ta.value.length + '/1000'; });
    $('#rform').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, btn = $('button[type=submit]', f); btn.disabled = true;
      const lv = $('[data-act=rlevel].on');
      try {
        const r = await api('review', { stars: Number($('#rstars').dataset.n), text: ta.value, level: lv ? lv.dataset.v : '', consent: f.consent.checked }, true);
        if (S.boot) { S.boot.reviews = r.reviews; store.del('boot'); }
        closeSheet(); toast('후기 고마워요. 큰 힘이 돼요.'); route();
      } catch (x) { if (!x.quiet) $('#rerr').innerHTML = `<div class="err">${esc(x.msg)}</div>`; btn.disabled = false; }
    });
  }
  function notifySheet(type) {
    const email = (S.cred && S.cred.email) || '';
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
    const email = (S.cred && S.cred.email) || '';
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
      <section class="sec stack"><h2 style="margin:0">사용자 ${users.length}명</h2><p class="small mute" style="margin:0">'막기'를 켜면 그 계정의 무제한이 풀려요.</p>
        <div class="card">${users.slice().reverse().map(u => `<div class="kv"><span class="small"><b>${esc(u.email)}</b><br><span class="tiny mute">${u.unlimited ? '무제한' : '무료 ' + u.used + '회 씀'}</span></span><label class="row tiny">막기<span class="switch"><input type="checkbox" data-act="block" data-email="${esc(u.email)}" ${u.blocked ? 'checked' : ''}><i></i></span></label></div>`).join('')}</div>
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
    if (a === 'login') return openLogin('로그인하면 지금 선생님들의 관심 키워드를 보고, 무료로 3번 제목을 분석할 수 있어요.');
    if (a === 'inapp') return openInApp();
    if (a === 'copy-url') return copy(location.href);
    if (a === 'logout') return logout();
    if (a === 'reload') { S.boot = null; store.del('boot'); return route(); }
    if (a === 'home-level' || a === 'home-contest') {
      if (a === 'home-level') { S.level = v; store.set('level', v); } else store.set('liveContest', v);
      return home().then(() => { const t = $('#live-sec'); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70 }); });
    }
    if (a === 'trend-contest') { const tf = store.get('trendF', { level: S.level }); tf.contest = v; tf.level = fixLevel(tf.level || S.level, v); store.set('trendF', tf); return trend(); }
    if (a === 'form-contest') { saveForm(); const f = store.get('form', {}); f.contest = v; f.level = fixLevel(f.level || S.level, v); store.set('form', f); return search(); }
    if (a === 'stats-contest') { const st = store.get('statsF', { level: S.level, area: '' }); st.contest = v; st.level = fixLevel(st.level || S.level, v); store.set('statsF', st); return stats(); }
    if (a === 'form-level') { saveForm(); const f = store.get('form', {}); f.level = v; store.set('form', f); if (v !== '유치원') { S.level = v; store.set('level', v); } return search(); }
    if (a === 'area') { saveForm(); const f = store.get('form', {}); f.area = v; store.set('form', f); $$('[data-act=area]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); return; }
    if (a === 'fill') { const inp = $('#f' + el.dataset.k); const cur = inp.value.split(',').map(x => x.trim()).filter(Boolean); if (cur.indexOf(v) < 0) cur.push(v); inp.value = cur.join(', '); saveForm(); return; }
    if (a === 'jump') { const t = document.getElementById(v); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 120, behavior: 'smooth' }); return; }
    if (a === 'edunet') { try { navigator.clipboard && navigator.clipboard.writeText(v); } catch (_) { } toast('제목을 복사했어요. 에듀넷 상세검색에 붙여 넣으세요.'); return; }
    if (a === 'share') return share();
    if (a === 'redeem') return redeem();
    if (a === 'replay') return replay(Number(el.dataset.i));
    if (a === 'stats-level' || a === 'stats-area') { const st = store.get('statsF', { level: S.level, area: '' }); st[a === 'stats-level' ? 'level' : 'area'] = v; store.set('statsF', st); return stats(); }
    if (a === 'trend-level') { const tf = store.get('trendF', { level: S.level, includeWC: false }); tf.level = v; store.set('trendF', tf); return trend(); }
    if (a === 'notify') return notifySheet(v);
    if (a === 'review') return reviewSheet();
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
    if (a === 'line-key') { const on = $$('#lineKeys .chip.on'); if (!el.classList.contains('on') && on.length >= 4) { toast('4개까지 견줄 수 있어요.'); return; } el.classList.toggle('on'); return drawLine(); }
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.act === 'block') {
      try { await api('admin', { password: S.admin, op: 'block', email: el.dataset.email, blocked: el.checked }); toast(el.checked ? '막았어요.' : '풀었어요.'); }
      catch (x) { el.checked = !el.checked; toast(x.msg); }
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); if (e.key === 'Enter' && e.target.id === 'code') redeem(); });

  // ---------- 길 찾기 ----------
  const ROUTES = { '': home, unlock: locked, search: search, result: () => result(), example: example, stats: stats, trend: trend, about: about, request: request, records: records, admin: admin };
  function route() {
    closeSheet();
    const k = (location.hash.replace(/^#\/?/, '').split('?')[0]) || '';
    (ROUTES[k] || home)();
    view.focus({ preventScroll: true });
    if (k !== 'result') window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  topRight();
  route();
  if (validCred()) loadMe().then(() => { const k = location.hash.replace(/^#\/?/, ''); if (k === '' || k === 'search') route(); });
  else { S.cred = null; store.del('cred'); }
  if (inApp() && !sessionStorage.getItem('satto_inapp_seen')) { sessionStorage.setItem('satto_inapp_seen', '1'); setTimeout(openInApp, 600); }
})();
