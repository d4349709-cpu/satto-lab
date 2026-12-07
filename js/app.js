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

  const S = { boot: null, me: null, id: store.get('id', null), level: store.get('level', '중등'), result: null, admin: '', tabs: {} };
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
      if (!validCred()) { openGate(); throw { quiet: true }; }
      body.token = S.id;
    }
    let res;
    try {
      res = await fetch(C.API, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json());
    } catch (_) {
      throw { msg: '인터넷 연결을 확인해 주세요. 잠시 뒤 다시 해 주세요.' };
    }
    if (!res.ok) {
      if (res.code === 'LOGIN') { S.id = null; store.del('id'); S.me = null; topRight(); openGate(res.error); throw { quiet: true }; }
      throw { msg: res.error || '잠시 뒤 다시 해 주세요.', code: res.code };
    }
    return res;
  }
  // 코드로 한 번 들어오면 받은 '내 번호'를 이 브라우저에 기억
  function validCred() { return !!S.id; }

  // ---------- 입장: 코드 한 번, 그다음은 '내 번호' ----------
  function gateForm(tag) {
    return `<form class="gate" data-gate="${tag}" data-mode="code" novalidate>
      <label class="lb" for="g-${tag}">입장 코드</label>
      <div class="gate-row"><input class="inp" id="g-${tag}" name="v" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="받은 코드"><button class="btn" type="submit">들어가기</button></div>
      <div class="gerr" aria-live="polite"></div>
      <p class="tiny mute gate-help"><span class="g-code">코드는 인스타그램 DM이나 블로그 이웃공개 글에서 받아요. <a href="#/unlock">받는 방법</a> · </span><button type="button" class="lnk" data-act="gate-mode">내 번호로 이어 쓰기</button></p>
    </form>`;
  }
  function gateMode(form, mode) {
    const id = mode === 'id';
    form.dataset.mode = mode;
    $('.lb', form).textContent = id ? '내 번호 (8자리)' : '입장 코드';
    const i = $('input', form); i.value = ''; i.placeholder = id ? '예: 7K3Q-M9XA' : '받은 코드'; i.focus();
    $('.g-code', form).hidden = id;
    $('[data-act=gate-mode]', form).textContent = id ? '코드로 들어가기' : '내 번호로 이어 쓰기';
    $('.gerr', form).innerHTML = '';
  }
  async function gateSubmit(form) {
    const inp = $('input', form), v = inp.value.trim(), btn = $('button[type=submit]', form), byId = form.dataset.mode === 'id';
    if (!v) { inp.focus(); return; }
    btn.disabled = true;
    try {
      const r = byId ? await api('restore', { id: v }) : await api('enter', { code: v });
      S.id = r.id; store.set('id', r.id); S.me = null; S.liveFull = null;
      loadMe();
      welcome(r.id, byId);
    } catch (e) {
      if (!e.quiet) $('.gerr', form).innerHTML = `<div class="err">${esc(e.msg || '잠시 뒤 다시 해 주세요.')}</div>`;
      btn.disabled = false;
    }
  }
  function welcome(id, back) {
    const after = S.afterLogin; S.afterLogin = null;
    sheet(`<h2>${back ? '다시 이어서 써요' : '들어왔어요'}</h2>
      <p class="lead small">이 브라우저는 다음부터 코드 없이 바로 열려요.</p>
      <div class="myid"><span class="tiny mute">내 번호</span><b>${esc(id)}</b><button type="button" class="btn line sm" data-act="copy-id">복사</button></div>
      <p class="tiny mute">다른 기기나 브라우저에서는 코드 대신 이 번호를 넣으면 기록이 이어져요. 이름·메일은 받지 않아요.</p>
      <button class="btn" type="button" data-act="close">시작하기</button>`, true);
    if (after) after(); else route();
  }
  function openGate(why) {
    sheet(`<h2>코드로 들어와요</h2>
      <p class="lead small">${esc(why || '제목 분석과 통계는 코드로 들어온 선생님께 열려 있어요. 한 번 들어오면 이 브라우저가 기억해요.')}</p>${gateForm('sheet')}`);
  }
  async function loadMe() {
    if (!validCred()) { S.me = null; topRight(); return null; }
    try { S.me = await api('me', {}, true); } catch (_) { S.me = null; }
    topRight();
    return S.me;
  }
  function logout() {
    S.id = null; S.me = null; S.liveFull = null; store.del('id');
    topRight(); toast('이 브라우저에서 나갔어요. 내 번호로 언제든 다시 들어올 수 있어요.');
    if (location.hash === '#/' || location.hash === '') route(); else location.hash = '#/';
  }

  // ---------- 공통 조각 ----------
  function topRight() {
    const el = $('#topRight');
    if (!el) return;
    el.innerHTML = validCred() ? '<a href="#/records">내 기록</a>' : '<button type="button" class="tr-in" data-act="login">코드 입장</button>';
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
  function foot() {
    const s = (S.boot && S.boot.settings) || {};
    return `<footer class="foot">데이터: ${esc(s['데이터 기준'] || '2023~2026 전국 수상작')} · 에듀넷에 공개된 전국 수상작 명단을 정리했어요. 이름과 학교는 담지 않았어요.<br>
      <a href="privacy.html">개인정보 처리방침</a> · © 사또샘</footer>`;
  }
  let toastT;
  function toast(m) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600);
  }
  function sheet(html, keep) {
    closeSheet();
    const bg = document.createElement('div');
    bg.className = 'sheet-bg';
    if (keep) bg.dataset.keep = '1';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><button class="x" type="button" data-act="close" aria-label="닫기">×</button>${html}</div>`;
    bg.addEventListener('click', e => { if (e.target === bg) closeSheet(); });
    document.body.appendChild(bg);
    const f = $('input,button:not(.x),a', bg); f && f.focus({ preventScroll: true });
  }
  function closeSheet(soft) { const b = $('.sheet-bg'); if (b && !(soft && b.dataset.keep)) b.remove(); }

  // ---------- 첫 화면 ----------
  async function ensureBoot() {
    if (S.boot) return S.boot;
    const cached = store.get('boot', null);
    if (cached && Date.now() - cached.at < 6e5) { S.boot = cached.data; return S.boot; }
    S.boot = await api('boot');
    store.set('boot', { at: Date.now(), data: S.boot });
    return S.boot;
  }
  // ---------- 옆으로 넘기는 카드 줄 ----------
  function rail(id, items, title) {
    items = items.filter(Boolean);
    const pager = items.length > 1 ? `<div class="pager" data-pager="${id}"><button type="button" data-act="rail-step" data-g="${id}" data-v="-1" aria-label="이전 카드">‹</button><span><b>1</b> / ${items.length}</span><button type="button" data-act="rail-step" data-g="${id}" data-v="1" aria-label="다음 카드">›</button></div>` : '';
    const head = title || pager ? `<div class="rail-head">${title ? `<h2 class="h-sm">${title}</h2>` : '<span></span>'}${pager}</div>` : '';
    return `${head}<div class="rail${items.length > 1 ? '' : ' one'}" data-rail="${id}">${items.map(x => `<div class="rail-item">${x}</div>`).join('')}</div>`;
  }
  function railIdx(r) { const a = r.children[0], b = r.children[1]; if (!a || !b) return 0; return Math.round(r.scrollLeft / (b.offsetLeft - a.offsetLeft)); }
  function railSync(r) { const p = $(`[data-pager="${r.dataset.rail}"] b`); if (p) p.textContent = Math.min(r.children.length, railIdx(r) + 1); }
  function railStep(g, d) {
    const r = $(`[data-rail="${g}"]`); if (!r) return;
    const i = Math.max(0, Math.min(r.children.length - 1, railIdx(r) + d));
    r.scrollTo({ left: r.children[i].offsetLeft - r.children[0].offsetLeft, behavior: 'smooth' });
  }
  document.addEventListener('scroll', e => { const r = e.target; if (r && r.classList && r.classList.contains('rail')) railSync(r); }, true);
  // ---------- 탭: 한 화면에 한 가지만 ----------
  function tabs(id, list, cur) {
    list = list.filter(t => t && t[2]);
    if (!list.length) return '';
    cur = cur || S.tabs[id];
    if (!list.some(t => t[0] === cur)) cur = list[0][0];
    S.tabs[id] = cur;
    return `<div class="tabs" role="tablist" data-tabs="${id}">${list.map(t => `<button type="button" role="tab" class="tab ${t[0] === cur ? 'on' : ''}" aria-selected="${t[0] === cur}" data-act="tab" data-g="${id}" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>
      ${list.map(t => `<div class="pane" role="tabpanel" data-g="${id}" data-pane="${t[0]}" ${t[0] === cur ? '' : 'hidden'}>${t[2]}</div>`).join('')}`;
  }
  function switchTab(g, v) {
    S.tabs[g] = v;
    $$(`.tab[data-g="${g}"]`).forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    $$(`.pane[data-g="${g}"]`).forEach(p => { p.hidden = p.dataset.pane !== v; });
    const bar = $(`.tabs[data-tabs="${g}"]`);
    if (bar) { const top = bar.getBoundingClientRect().top; if (top < 70) window.scrollTo({ top: Math.max(0, top + scrollY - 70) }); }
    if (g === 'st') drawLine();
  }
  // ---------- 첫 화면: 지금 선생님들이 찾는 말 ----------
  function liveNow() {
    const b = S.boot || {}, ct = contestNow(store.get('liveContest', '수업혁신')), lv = fixLevel(S.level, ct);
    const pick = o => (o && o[ct] && !Array.isArray(o[ct]) ? o[ct][lv] : null);
    return { ct: ct, lv: lv, live: ((S.liveFull && validCred()) ? pick(S.liveFull) : pick(b.live)) || [] };
  }
  function liveCard(live, lv, ct) {
    const cl = contestList();
    const ctl = `<div class="lc-ctl">${cl.length > 1 ? `<select class="mini-sel" data-chg="home-contest" aria-label="대회">${cl.map(c => `<option value="${c.key}" ${c.key === ct ? 'selected' : ''}>${esc(c.key)}</option>`).join('')}</select>` : ''}${levelSeg(lv, 'home-level', levelsOf(ct))}</div>`;
    let body;
    if (!validCred()) body = `<p class="small">코드로 들어오면 이번 달 ${esc(CONTEST_FULL[ct] || ct)}를 준비하는 선생님들이 고른 키워드 순위가 보여요.</p><button class="btn line" type="button" data-act="login">코드 입장</button>`;
    else if (!live.length) body = '<p class="small mute">검색이 쌓이는 중이에요. 5명 이상이 고른 키워드부터 보여요.</p>';
    else {
      const max = Math.max.apply(null, live.map(x => x.people || 0).concat([1]));
      body = `<ol class="lc-list">${live.slice(0, 5).map((x, i) => `<li><span class="n">${i + 1}</span><span class="k">${esc(x.key)}</span><span class="bar"><i style="width:${Math.max(6, (x.people || 0) / max * 100)}%"></i></span><span class="p">${fmt(x.people)}명</span></li>`).join('')}</ol>
        <a class="link small" href="#/trend">전체 순위 보기 ›</a>`;
    }
    return `<article class="pcard" id="live-card"><p class="kicker">최근 30일 · 1인 1회로 셈</p><h3>지금 선생님들이 찾는 말</h3>${ctl}${body}</article>`;
  }
  function refreshLive() { const c = $('#live-card'); if (!c) return; const x = liveNow(); c.outerHTML = liveCard(x.live, x.lv, x.ct); }
  function menuCard() {
    const it = [['#/search', '제목 분석', '키워드로 1등급 비중, 제목 진단, 비슷한 수상작'], ['#/stats', '수상작 통계', '1등급 제목이 담은 말과 쓰는 법'], ['#/trend', '관심 키워드', '이번 달 선생님들이 고른 말']];
    return `<article class="pcard"><p class="kicker">메뉴</p><h3>여기서 할 수 있는 것</h3><div class="mlist">${it.map((x, i) => `<a href="${x[0]}"><span class="mn">0${i + 1}</span><span class="mt"><b>${x[1]}</b><small>${x[2]}</small></span><span class="ar">›</span></a>`).join('')}</div></article>`;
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
    return `<article class="pcard" id="quiz-sec"><p class="kicker">퀴즈</p><h3>1등급 감 잡기</h3>${quizCard(S.quizList[S.quizOrder[0]], 0)}</article>`;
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
  async function home() {
    nav('');
    view.innerHTML = loading(3);
    let b;
    try { b = await ensureBoot(); } catch (e) { view.innerHTML = errBox(e.msg, 'reload'); return; }
    if (validCred() && !S.me) await loadMe();
    if (validCred() && !S.liveFull) { try { S.liveFull = (await api('live', {}, true)).live; } catch (_) { } }
    const x = liveNow(), n = contestList().length;
    view.innerHTML = `<div class="home2">
      <section class="sec intro">
        <p class="kicker">${n > 1 ? n + '개 연구대회 · ' : ''}2023~2026 전국 수상작 ${fmt(b.counts.awards)}편</p>
        <h1>내 연구 제목은<br>수상작 사이 어디쯤일까</h1>
        <p class="lead">키워드 몇 개를 넣으면 1등급 제목 속 비중, 제목 진단, 비슷한 수상작을 한 화면씩 넘겨 봐요.</p>
        ${validCred() ? '<div class="go-row"><a class="btn" href="#/search">제목 분석 시작</a><a class="btn line" href="#/stats">수상작 통계</a></div>' : gateForm('home')}
      </section>
      <section class="sec">${rail('home', [liveCard(x.live, x.lv, x.ct), quizHtml(b.quiz, x.ct, x.lv), menuCard()], '둘러보기')}</section>
      ${foot()}</div>`;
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
        <button class="btn" type="submit">${validCred() ? '분석하기' : '코드로 들어와서 분석하기'}</button>
        <p class="tiny mute" style="margin:-8px 0 0">적은 말은 이름 없이 '관심 키워드' 통계에만 쓰여요.</p>
        ${validCred() ? '<a class="link small" href="#/records">내 기록 보기 ›</a>' : ''}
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
    if (!validCred()) { S.afterLogin = () => runSearch(p); return openGate(); }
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
    const thin = r.g1n && Math.min.apply(null, r.g1n) < 20;
    const keyCard = k => {
      const last = k.trend[k.trend.length - 1].pct, first = k.trend.find(t => t.pct > 0) || k.trend[0];
      const max = Math.max.apply(null, k.trend.map(t => t.pct).concat([1]));
      const dir = last > first.pct ? `<span class="up b">${first.year}년 ${first.pct}%에서 늘었어요</span>` : last < first.pct ? `<span class="down b">${first.year}년 ${first.pct}%에서 줄었어요</span>` : '';
      const peer = k.peers == null ? '' : k.peers ? `최근 30일 <b>${fmt(k.peers)}명</b>이 이 말을 골랐어요` : '최근 30일 이 말을 고른 선생님은 아직 적어요';
      return `<article class="pcard kcard">
        <div class="between"><h3>${esc(k.key)}</h3><span class="tiny mute">${esc(r.level)} 1등급 기준</span></div>
        <div class="kc-num"><b>${last}</b><small>%</small><span class="small mute">${r.year}년 1등급 제목 중${r.g1n ? ` (${r.g1n[r.g1n.length - 1]}편)` : ''}</span></div>
        ${dir ? `<div class="small">${dir}</div>` : ''}
        <div class="trend" aria-label="연도별 비중">${k.trend.map((t, i) => `<div class="${i === k.trend.length - 1 ? 'last' : ''}"><span class="v">${t.pct}</span><span class="col" style="height:${Math.max(4, t.pct / max * 64)}px"></span><span class="y">${String(t.year).slice(2)}년${r.g1n ? `<br><small>${r.g1n[i]}편</small>` : ''}</span></div>`).join('')}</div>
        <div class="kc-grades">${k.grades.map(g => `<div class="row small"><span style="width:44px" class="b">${g.grade}등급</span><div class="bar ${g.grade === 1 ? '' : 'y'}" style="flex:1"><i style="width:${Math.min(100, g.pct)}%"></i></div><span style="width:44px;text-align:right">${g.pct}%</span></div>`).join('')}</div>
        ${peer ? `<div class="kc-peer small">${peer}</div>` : ''}
      </article>`;
    };
    const notes = [thin ? '해마다 1등급 편수가 적어 한두 편으로도 %가 크게 움직여요. 흐름만 참고해 주세요.' : '', r.pooled ? `등급 비교는 올해 1등급이 적어 4년 합계(${esc(r.baseLabel)})로 봤어요.` : ''].filter(Boolean);
    const d = r.diag;
    const diag = d ? `<div class="kv"><span>글자 수</span><span><b>${d.length}자</b> · ${r.pooled ? '4년' : r.year} 1등급 평균 ${d.avgLength}자${d.length < d.avgLength - 10 ? ' <span class="blue b">짧은 편</span>' : d.length > d.avgLength + 10 ? ' <span class="up b">긴 편</span>' : ''}</span></div>
        <div class="kv"><span>끝맺음</span><span><b>'${esc(d.ending)}'</b> · 1등급 ${d.g1Count}편 중 ${d.endingCount}편</span></div>
        ${d.combo != null ? `<div class="kv"><span>같은 조합</span><span>${esc(q)} 모두 들어간 수상작 <b>${d.combo}편</b>${d.combo >= 10 ? ' <span class="up b">흔한 조합</span>' : d.combo <= 2 ? ' <span class="blue b">드문 조합</span>' : ''}</span></div>` : ''}`
      : `<p class="small mute" style="margin:0">제목 초안을 적으면 길이와 끝맺음을 1등급과 견줘 드려요.</p><a class="link small" href="#/search">초안 적으러 가기 ›</a>`;
    const EDU = 'https://www.edunet.net/rsrchCnfrncRprt/list/120';
    const sim = r.similar.map(t => `<a class="title-item" href="${EDU}" target="_blank" rel="noopener" data-act="edunet" data-v="${esc(t.title)}"><b>${t.grade === 1 ? '<span class="g1">1등급</span>' : ''}${esc(t.title)}</b><span>${[t.year, t.region, t.grade + '등급', t.area].filter(Boolean).map(esc).join(' · ')} ›</span></a>`).join('');
    view.innerHTML = `
      ${example ? '<div class="sec" style="padding-top:16px"><div class="notice">' + ICON.shield + '<span>예시 결과예요. 내 주제로 보려면 코드로 들어와 분석해 주세요.</span></div></div>' : ''}
      <section class="sec res-head">
        <p class="kicker">${r.contestName ? esc(r.contestName) + ' · ' : ''}${esc(r.level)}${r.area ? ' · ' + esc(r.area) : ''} · 2023~${r.year} 수상작</p>
        <h2>'${esc(q)}' 관련 수상작 <span class="blue">${fmt(r.total)}편</span></h2>
      </section>
      ${tabs('res', [
        ['k', '1등급 비중', `<section class="sec">${rail('res-k', r.keys.map(keyCard), r.keys.length > 1 ? '키워드별' : '')}${notes.map(t => `<p class="tiny mute" style="margin:10px 0 0">${t}</p>`).join('')}</section>`],
        ['d', '제목 진단', `<section class="sec"><div class="pcard">${diag}</div></section>`],
        ['s', `비슷한 수상작 ${r.similar.length}`, `<section class="sec"><p class="small mute" style="margin:0 0 4px">제목을 누르면 제목이 복사되고 에듀넷 연구대회 보고서 화면이 열려요. 교사 로그인 후 상세검색에 붙여 넣으세요.</p><div>${sim}</div></section>`]
      ], 'k')}
      <section class="sec">${example ? '<a class="btn" href="#/search">내 주제로 분석하기</a>' : '<div class="go-row"><button class="btn" type="button" data-act="share">결과 나누기</button><a class="btn line" href="#/search">다른 말로 찾기</a></div>'}</section>
      ${foot()}`;
  }
  async function example() {
    let b; try { b = await ensureBoot(); } catch (_) { }
    try { const r = await fetch('data/example.json').then(x => x.json()); result(r); }
    catch (_) { view.innerHTML = errBox('예시를 불러오지 못했어요.', 'reload'); }
  }

  // ---------- 입장 화면 ----------
  function codeWhere() {
    const s = (S.boot && S.boot.settings) || {};
    return `<div class="links">
      <a class="ch" href="${esc(s['인스타그램'] || 'https://www.instagram.com/ssattosam')}" target="_blank" rel="noopener"><span class="ic">IG</span><span><b>인스타그램 @ssattosam</b><br><span class="tiny mute">DM을 주시거나 아무 게시글에 댓글을 남기면 DM으로 보내 드려요</span></span><span class="ar">↗</span></a>
      <a class="ch" href="${esc(s['코드 글 링크'] || s['블로그'] || 'https://blog.naver.com/ssattosam')}" target="_blank" rel="noopener"><span class="ic">B</span><span><b>네이버 블로그</b><br><span class="tiny mute">이웃공개 '코드' 글에서 볼 수 있어요</span></span><span class="ar">↗</span></a></div>`;
  }
  async function gatePage() {
    nav('');
    try { await ensureBoot(); } catch (_) { }
    if (validCred()) { location.hash = '#/records'; return; }
    view.innerHTML = `<section class="sec stack"><p class="kicker">입장</p><h2 style="margin:0">코드로 들어와요</h2>
        <p class="small mute" style="margin:0">'관심 키워드' 통계를 실제로 연구대회를 준비하는 선생님들의 검색으로 채우려고 코드로 열어 두었어요. 한 번 들어오면 '내 번호'가 생기고, 그 뒤로는 코드 없이 써요.</p>
        ${gateForm('page')}</section>
      <section class="sec"><h3 class="h-sm">코드 받는 곳</h3>${codeWhere()}</section>${foot()}`;
  }
  function gateInline(title, sub) {
    return `<section class="sec"><div class="pcard gate-card"><h3>${title}</h3>${sub ? `<p class="small mute" style="margin:6px 0 14px">${sub}</p>` : ''}${gateForm('in')}</div></section>`;
  }

  // ---------- 내 기록 ----------
  async function records() {
    nav('');
    if (!validCred()) return gatePage();
    view.innerHTML = loading(3);
    await loadMe();
    const h = (S.me && S.me.history) || [];
    const drafts = store.get('drafts', []);
    const hist = h.length ? h.map((x, i) => `<button type="button" class="row-item" data-act="replay" data-i="${i}"><span><b>${esc([x.params.C, x.params.A, x.params.B].filter(Boolean).join(' · '))}</b><br><span class="tiny mute">${x.params.contest && x.params.contest !== '수업혁신' ? esc(x.params.contest) + ' · ' : ''}${esc(x.params.level)}${x.params.area ? ' · ' + esc(x.params.area) : ''}</span></span><span class="blue b small">다시 보기 ›</span></button>`).join('') : '<p class="small mute">아직 검색 기록이 없어요.</p>';
    const dr = (drafts.length ? drafts.map((d, i) => `<div class="row-item"><span><b>${esc(d.title)}</b><br><span class="tiny mute">v${drafts.length - i} · ${d.title.length}자</span></span></div>`).join('') : '<p class="small mute">제목 초안을 적어 분석하면 이 기기에 저장돼요.</p>') + '<p class="tiny mute">초안은 이 기기에만 저장되고 서버로 보내지 않아요.</p>';
    view.innerHTML = `
      <section class="sec"><h2>내 기록</h2>
        <div class="myid"><span class="tiny mute">내 번호</span><b>${esc(S.id)}</b><button type="button" class="btn line sm" data-act="copy-id">복사</button></div>
        <p class="tiny mute" style="margin:8px 0 0">다른 기기나 브라우저에서 코드 대신 이 번호를 넣으면 기록이 이어져요.</p></section>
      ${tabs('rec', [['h', `지난 검색 ${h.length}`, `<section class="sec">${hist}</section>`], ['d', `제목 초안 ${drafts.length}`, `<section class="sec">${dr}</section>`]])}
      <section class="sec"><button class="btn line" type="button" data-act="logout">이 브라우저에서 나가기</button></section>${foot()}`;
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
    try { d = await api('stats', Object.assign({}, st, validCred() ? { token: S.id } : {})); } catch (e) { $('#sbody').innerHTML = errBox(e.msg, 'reload'); return; }
    if (!validCred() || d.masked) { $('#sbody').innerHTML = gateInline('통계는 코드로 들어오면 보여요', `${fmt(d.total)}편 · ${d.year} 1등급 평균 ${d.avgLength}자. 한눈에 읽기, 짝꿍 키워드, 제목 길이, 뜨는 말·지는 말까지 볼 수 있어요.`) + foot(); return; }
    S.statsData = d;
    renderStats();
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
  function renderStats(keep) {
    const d = S.statsData, box = $('#sbody'); if (!d || !box) return;
    const y = scrollY;
    box.innerHTML = (d.g1 ? `<section class="sec" style="padding-top:14px">${statsMineBar(d)}</section>` : '') + statsBody(d);
    drawLine();
    if (keep) window.scrollTo(0, y);
  }
  function jo(w, a, b) { const t = String(w), c = t.charCodeAt(t.length - 1) - 44032; if (c < 0 || c > 11171) return b; const f = c % 28; return f && !(a === '으로' && f === 8) ? a : b; }
  // ---------- 수상작 통계 (2026-12 개편): 결론 → 그래프 → 읽는 법·내 제목에는 ----------
  const STAT_CH = [['st-c1', '담는 말'], ['st-c2', '쓰는 법'], ['st-c3', '흐름'], ['st-c4', '1등급 비결']];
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
    return `<div class="st-bars">${rows.map(r => { const me = mine.indexOf(r.key) >= 0; return `<div class="st-br${me ? ' me' : ''}${r.dim ? ' dim' : ''}"><span class="k">${esc(r.label || r.key)}${me ? ' ●' : ''}</span><span class="t"><i style="width:${Math.max(2, Math.min(100, r.v / max * 100))}%"></i>${opt.avg != null ? `<b class="avg" style="left:${Math.min(100, opt.avg / max * 100)}%"></b>` : ''}</span><span class="v">${r.txt != null ? r.txt : r.v + '%'}</span></div>`; }).join('')}</div>`;
  }
  function statsSummary(d, small) {
    const out = [], ties = d.top.filter(t => t.pct === d.top[0].pct && t.pct > 0).slice(0, 2);
    if (ties.length) out.push(`1등급에서 가장 많이 쓴 말은 <b>${ties.map(t => `'${esc(t.key)}'`).join('·')}</b>, ${freq(ties[0].pct, d.g1, small)}${small ? '' : '꼴'}이에요.`);
    if (d.rising && d.rising[0]) { const r = d.rising[0]; out.push(`'${esc(r.key)}'${jo(r.key, '은', '는')} ${d.firstYear}→${d.year}년 <b>${Math.round(r.from)}% → ${Math.round(r.to)}%</b>, 가장 빨리 뜨는 말이에요.`); }
    else if (d.falling && d.falling[0]) { const f = d.falling[0]; out.push(`'${esc(f.key)}'${jo(f.key, '은', '는')} ${d.firstYear}→${d.year}년 <b>${Math.round(f.from)}% → ${Math.round(f.to)}%</b>로 가장 많이 줄었어요.`); }
    if (d.lenDist) out.push(`1등급 <b>${freq(d.lenDist.inPct, d.g1, small)}</b>은 ${d.lenDist.lo}~${d.lenDist.hi}자 길이예요.`);
    if (!out.length) return '';
    const src = `${esc(d.contestName || d.contest)} ${esc(d.level)}${d.area ? ' ' + esc(d.area) : ''} · ${esc(d.baseLabel || '')} 기준${d.pooled ? ' (한 해 1등급이 적어 4년을 합쳤어요)' : ''}${(d.hiddenNames || []).length ? ` · ${d.hiddenNames.map(k => `'${esc(k)}'`).join('·')}은 너무 흔해 통계에서 뺐어요` : ''}`;
    return `<div class="st-sum">${out.map((t, i) => `<div class="st-sum-row"><span class="n">${i + 1}</span><p>${t}</p></div>`).join('')}<div class="st-src">${src}</div>
      ${small ? '<div class="st-warn">1등급 편수가 적어요. 숫자는 경향으로만 봐 주세요.</div>' : ''}</div>
      <p class="tiny mute" style="margin:12px 0 0">위 탭을 넘기면 담는 말 · 쓰는 법 · 흐름 · 1등급 비결을 하나씩 볼 수 있어요.</p>`;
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
      `<div>${pairs.map(p => `<div class="st-pair"><span class="k${mine.indexOf(p.a) >= 0 ? ' me' : ''}">${esc(p.a)}</span><span class="pl">+</span><span class="k${mine.indexOf(p.b) >= 0 ? ' me' : ''}">${esc(p.b)}</span><span class="v">${p.n}편<small>${p.pct}%</small></span></div>`).join('')}</div>`,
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
        readLine('읽는 법', `노란 띠가 1등급이 몰린 구간이에요. 평균은 ${L.avg}자${d.avgOthers ? `, 2·3등급은 ${d.avgOthers}자` : ''}예요.`) +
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
      <div id="lineChart" class="line-wrap">${preview ? '<svg viewBox="0 0 340 180" width="100%"><polyline fill="none" stroke="#0B5A9C" stroke-width="3" points="30,110 130,100 230,50 330,55"/><polyline fill="none" stroke="#C3121B" stroke-width="3" points="30,160 130,140 230,138 330,90"/></svg>' : ''}</div>`,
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
    const maxN = Math.max.apply(null, d.byYear.map(y => y.n).concat([1]));
    const ref = `<section class="sec">${rail('st-ref', [
      sCard('plain', '해마다 수상작 수', '<em>진한 부분이 1등급</em>', '', `<div class="trend stack-col" style="height:130px">${d.byYear.map(y => `<div><span class="v">${y.n}</span><span class="col2" style="height:${Math.max(4, y.n / maxN * 90)}px"><i style="height:${y.n ? y.g1 / y.n * 100 : 0}%"></i></span><span class="y">${y.year}<br>1등급 ${y.g1}</span></div>`).join('')}</div>`),
      d.regions && d.regions.length ? sCard('plain', '1등급이 많은 지역', `<em>${when}</em>`, '', hbars(d.regions.map(r => ({ key: r.region, v: r.n, txt: r.n + '편' })))) : '']) }</section>`;
    const chap = (id, title, a, b) => (a || b) ? `<section class="sec">${rail('st-' + id, [a, b], title)}</section>` : '';
    const sumHtml = statsSummary(d, small);
    return tabs('st', [
      ['sum', '한눈에', sumHtml ? `<section class="sec">${sumHtml}</section>` : ''],
      ['c1', '담는 말', chap('c1', '1등급은 어떤 말을 담았을까', c1a, c1b)],
      ['c2', '쓰는 법', chap('c2', '1등급은 어떻게 썼을까', c2a, c2b)],
      ['c3', '흐름', chap('c3', '어떤 말이 뜨고 질까', c3a, c3b)],
      ['c4', '1등급 비결', chap('c4', '무엇이 1등급을 가를까', c4a, c4b)],
      ['ref', '참고', ref]]) + foot();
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
    const legend = series.map((t, si) => { const a = t.trend[0], z = t.trend[t.trend.length - 1]; return `<div class="kv small"><span class="row" style="gap:8px"><i style="width:12px;height:12px;border-radius:6px;background:${LINE_COLORS[si]};display:inline-block"></i><b>${esc(t.key)}</b></span><span>${Math.round(a)}% → <b>${Math.round(z)}%</b> ${z > a ? '<span class="up b">▲</span>' : z < a ? '<span class="down b">▼</span>' : ''}</span></div>`; }).join('');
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
    try { d = await api('trend', Object.assign({}, tf, validCred() ? { token: S.id } : {})); } catch (e) { $('#tbody').innerHTML = errBox(e.msg, 'reload'); return; }
    if (!validCred() || d.masked) { $('#tbody').innerHTML = gateInline('관심 키워드 순위는 코드로 들어오면 보여요', `${esc(d.month || '')} · 이번 달 비중과 순위, 주제·방법·역량 워드클라우드, 덜 붐비는 주제를 볼 수 있어요.`) + foot(); return; }
    const total = d.list.reduce((s, x) => s + x.people, 0);
    const ch = x => x.change === 'new' ? '<span class="c up">NEW</span>' : x.change > 0 ? `<span class="c up">▲ ${x.change}</span>` : x.change < 0 ? `<span class="c down">▼ ${-x.change}</span>` : '<span class="c mute">–</span>';
    const rank = `<section class="sec"><p class="small mute" style="margin:0 0 6px">${esc(d.month)} · 1인 1회 기준 · 지난달과 견준 순위</p>
        ${d.list.length ? `<div>${d.list.map(x => `<div class="rank-row"><span class="n">${x.rank}</span><span class="w">${esc(x.key)}</span><span class="small mute">${fmt(x.people)}명</span>${ch(x)}</div>`).join('')}</div>` : '<div class="empty" style="padding:28px 0">이번 달 검색이 아직 없어요.</div>'}</section>`;
    const quiet = `<section class="sec">${total >= 30 && d.quiet.length ? `<p class="small mute" style="margin:0 0 10px">1등급에는 자주 나오는데 이번 달 찾는 선생님은 적은 말이에요.</p><div>${d.quiet.map(x => `<div class="row-item"><span><b>${esc(x.key)}</b><br><span class="tiny mute">${esc(d.contest || '')} ${d.level} 1등급 ${x.share}% · 이번 달 ${fmt(x.people)}명</span></span></div>`).join('')}</div>`
        : '<p class="small mute">이번 달 검색이 더 쌓이면 보여 드려요.</p>'}</section>`;
    $('#tbody').innerHTML = tabs('tr', [['share', '비중', shareBlock(d)], ['rank', '순위', rank], ['cloud', '워드클라우드', cloudBlock(d)], ['quiet', '덜 붐비는 주제', quiet]]) + foot();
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
    return `<section class="sec"><p class="small mute" style="margin:0 0 10px">${esc(d.month)} · 선생님들이 고른 키워드 ${fmt(s.total)}번 중 차지한 비율</p>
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
    return `<section class="sec"><p class="small mute" style="margin:0 0 10px">글자가 클수록 이번 달 많이 찾은 말이에요.</p>
      <div class="cloud-wrap"><div class="cloud">${words}</div><div class="cl-legend">${legend}</div></div></section>`;
  }

  // ---------- 사또샘 ----------
  async function about() {
    nav('about');
    let s = {};
    try { s = (await ensureBoot()).settings || {}; } catch (_) { }
    const course = s['연수 상태'] === '신청하기' && s['연수 링크'];
    const bookBuy = s['책 링크'];
    const links = [[s['인스타그램'] || 'https://www.instagram.com/ssattosam', 'IG', '인스타그램', '@ssattosam'], [s['블로그'] || 'https://blog.naver.com/ssattosam', 'B', '네이버 블로그', 'ssattosam'], s['유튜브'] ? [s['유튜브'], 'YT', '유튜브', '사또샘'] : null].filter(Boolean);
    const go = S.goReviews ? 'rv' : null; S.goReviews = false;
    view.innerHTML = `
      <section class="sec about-head"><img src="img/satto.png" width="72" height="72" alt="사또샘 캐릭터">
        <div><p class="kicker">중등 역사교사</p><h2 style="margin:0">사또샘</h2><p class="small" style="margin:2px 0 0">2026 수업혁신사례연구대회 전국 1등급</p></div></section>
      <section class="sec"><div class="links">${links.map(l => `<a class="ch" href="${esc(l[0])}" target="_blank" rel="noopener"><span class="ic">${l[1]}</span><span><b>${l[2]}</b><br><span class="tiny mute">${esc(l[3])}</span></span><span class="ar">↗</span></a>`).join('')}</div></section>
      <section class="sec"><div class="book2"><img src="img/book.jpg?v=2" alt="『${esc(s['책 제목'] || '수업혁신사례연구대회 1등급 필승 전략')}』 표지">
        <div class="stack" style="gap:4px"><span class="kicker">책</span><b>『${esc(s['책 제목'] || '수업혁신사례연구대회 1등급 필승 전략')}』</b><span class="small mute">${esc(s['책 상태'] || '2027 출간 예정')}</span>
        ${bookBuy ? `<a class="link small" href="${esc(bookBuy)}" target="_blank" rel="noopener">책 보러 가기 ›</a>` : ''}</div></div>
        <div class="go-row" style="margin-top:16px"><a class="btn line" href="#/request">연수·강의 요청</a>${course ? `<a class="btn line" href="${esc(s['연수 링크'])}" target="_blank" rel="noopener">연수 신청</a>` : ''}</div></section>
      ${tabs('ab', [['rv', '후기', reviewsBlock(S.boot && S.boot.reviews)], ['sg', '기능 제안', suggestBlock()], ['code', '코드 받는 곳', `<section class="sec">${codeWhere()}</section>`]], go)}
      ${foot()}`;
    if (go) { const t = $('.tabs[data-tabs="ab"]'); if (t) setTimeout(() => window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70, behavior: 'smooth' }), 60); }
  }
  // ---------- 기능 제안 ----------
  const SG_KINDS = ['새 기능', '불편한 점', '데이터·대회 추가', '기타'];
  function suggestBlock() {
    const head = `<div><h2 style="margin:0">이런 기능이 있으면 좋겠어요</h2><p class="small mute" style="margin:4px 0 0">써 보시며 아쉬웠던 점, 더 있었으면 하는 기능을 들려주세요. 사또샘이 직접 읽고 다음 업데이트에 반영할게요.</p></div>`;
    if (!validCred()) return `<section class="sec stack" id="suggest" style="gap:12px">${head}
      <div class="sg-card stack" style="align-items:flex-start"><span class="small">코드로 들어온 선생님만 제안을 보낼 수 있어요.</span><button class="btn line" type="button" data-act="login" style="width:auto;padding:0 20px">코드 입장</button></div></section>`;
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
    if (!validCred()) { err.innerHTML = '<div class="err">코드로 들어온 뒤 보내 주세요.</div>'; return; }
    const body = { kind: kind ? kind.v : '기타', text: text, level: S.level || '', email: ($('#sg-mail') || {}).value || '', token: S.id };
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
      <p class="rv-t">${esc(x.text)}</p><div class="tiny mute">${[x.level ? esc(x.level) + ' 선생님' : '', esc(x.who || '')].filter(Boolean).join(' · ')}</div></article>`).join('')
      : '<div class="card small mute" style="text-align:center">아직 후기가 없어요. 첫 후기를 들려주세요.</div>';
    return `<section class="sec stack" id="reviews" style="gap:12px">
      <div class="between" style="align-items:flex-end"><h2 style="margin:0">선생님들의 후기</h2><span class="small mute b">총 ${fmt(r.total)}건</span></div>
      ${r.total ? `<div class="rv-sum">${stars(r.avg, 'lg')}<b>${Number(r.avg).toFixed(1)}</b><span class="small mute">/ 5</span></div>` : ''}
      <div class="stack" style="gap:10px">${list}</div>
      <div class="gift"><b>고마운 마음을 담아</b><span class="small">후기를 남겨 주신 선생님들 가운데 몇 분을 골라, 곧 나올 연구대회 책을 보내 드려요.</span><span class="tiny mute">고른 분께는 후기에 남겨 주신 메일로 연락드릴게요.</span></div>
      <button class="btn line" type="button" data-act="review">후기 남기기</button></section>`;
  }
  async function reviewSheet() {
    if (!validCred()) return openGate('코드로 들어오면 후기를 남길 수 있어요.');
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
        <div class="field"><label class="lb" for="rcontact">책 선물 연락 메일 <span class="mute small" style="font-weight:500">선택 · 공개되지 않아요</span></label><input class="inp" id="rcontact" type="email" inputmode="email" autocomplete="email"></div>
        <div id="rerr"></div><button class="btn" type="submit">${mine ? '후기 고치기' : '후기 남기기'}</button></form>`);
    const ta = $('#rtext'); ta.addEventListener('input', () => { $('#rcount').textContent = ta.value.length + '/1000'; });
    $('#rform').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, btn = $('button[type=submit]', f); btn.disabled = true;
      const lv = $('[data-act=rlevel].on');
      try {
        const r = await api('review', { stars: Number($('#rstars').dataset.n), text: ta.value, level: lv ? lv.dataset.v : '', consent: f.consent.checked, contact: $('#rcontact').value.trim() }, true);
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
      <section class="sec stack"><h2 style="margin:0">사용자 ${users.length}명</h2><p class="small mute" style="margin:0">'막기'를 켜면 그 번호로는 분석할 수 없어요.</p>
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
  document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('form[data-gate]'); if (f) { e.preventDefault(); gateSubmit(f); } });
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act, v = el.dataset.v;
    if (a === 'close') return closeSheet();
    if (a === 'login') return openGate();
    if (a === 'gate-mode') { const f = el.closest('form'); return gateMode(f, f.dataset.mode === 'id' ? 'code' : 'id'); }
    if (a === 'copy-id') return copy(S.id || '');
    if (a === 'logout') return logout();
    if (a === 'reload') { S.boot = null; store.del('boot'); return route(); }
    if (a === 'tab') return switchTab(el.dataset.g, v);
    if (a === 'rail-step') return railStep(el.dataset.g, Number(v));
    if (a === 'home-level') { S.level = v; store.set('level', v); return refreshLive(); }
    if (a === 'trend-contest') { const tf = store.get('trendF', { level: S.level }); tf.contest = v; tf.level = fixLevel(tf.level || S.level, v); store.set('trendF', tf); return trend(); }
    if (a === 'form-contest') { saveForm(); const f = store.get('form', {}); f.contest = v; f.level = fixLevel(f.level || S.level, v); store.set('form', f); return search(); }
    if (a === 'stats-contest') { const st = store.get('statsF', { level: S.level, area: '' }); st.contest = v; st.level = fixLevel(st.level || S.level, v); store.set('statsF', st); return stats(); }
    if (a === 'form-level') { saveForm(); const f = store.get('form', {}); f.level = v; store.set('form', f); if (v !== '유치원') { S.level = v; store.set('level', v); } return search(); }
    if (a === 'area') { saveForm(); const f = store.get('form', {}); f.area = v; store.set('form', f); $$('[data-act=area]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); return; }
    if (a === 'fill') { const inp = $('#f' + el.dataset.k); const cur = inp.value.split(',').map(x => x.trim()).filter(Boolean); if (cur.indexOf(v) < 0) cur.push(v); inp.value = cur.join(', '); saveForm(); return; }
    if (a === 'edunet') { try { navigator.clipboard && navigator.clipboard.writeText(v); } catch (_) { } toast('제목을 복사했어요. 에듀넷 상세검색에 붙여 넣으세요.'); return; }
    if (a === 'share') return share();
    if (a === 'replay') return replay(Number(el.dataset.i));
    if (a === 'stats-level' || a === 'stats-area') { const st = store.get('statsF', { level: S.level, area: '' }); st[a === 'stats-level' ? 'level' : 'area'] = v; store.set('statsF', st); return stats(); }
    if (a === 'trend-level') { const tf = store.get('trendF', { level: S.level, includeWC: false }); tf.level = v; store.set('trendF', tf); return trend(); }
    if (a === 'notify') return notifySheet(v);
    if (a === 'review') return reviewSheet();
    if (a === 'sg-kind') { $$('[data-act=sg-kind]').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); return; }
    if (a === 'sg-send') return suggestSend(el);
    if (a === 'sg-again') { const box = $('#suggest'); if (box) box.outerHTML = suggestBlock(); return; }
    if (a === 'quiz') { quizAnswer(el); return; }
    if (a === 'quiz-next') { const sec = $('#quiz-sec .qz-card'), p = Number(v); if (sec && S.quizOrder[p] != null) { sec.outerHTML = quizCard(S.quizList[S.quizOrder[p]], p); const c = $('#quiz-sec .qz-card'); if (c) c.classList.add('qz-in'); } return; }
    if (a === 'go-reviews') { if ($('.tabs[data-tabs="ab"]')) return switchTab('ab', 'rv'); S.goReviews = true; location.hash = '#/about'; return; }
    if (a === 'star') { const n = Number(v); $$('#rstars button').forEach(b => { const on = Number(b.dataset.v) <= n; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(Number(b.dataset.v) === n)); }); $('#rstars').dataset.n = n; return; }
    if (a === 'rlevel') { $$('[data-act=rlevel]').forEach(b => b.classList.toggle('on', b === el)); return; }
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
    if (el.dataset.chg === 'home-contest') { store.set('liveContest', el.value); return refreshLive(); }
    if (el.dataset.act === 'block') {
      try { await api('admin', { password: S.admin, op: 'block', email: el.dataset.email, blocked: el.checked }); toast(el.checked ? '막았어요.' : '풀었어요.'); }
      catch (x) { el.checked = !el.checked; toast(x.msg); }
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  // ---------- 길 찾기 ----------
  const ROUTES = { '': home, unlock: gatePage, search: search, result: () => result(), example: example, stats: stats, trend: trend, about: about, request: request, records: records, admin: admin };
  function route() {
    closeSheet(true);
    const k = (location.hash.replace(/^#\/?/, '').split('?')[0]) || '';
    (ROUTES[k] || home)();
    view.focus({ preventScroll: true });
    if (k !== 'result') window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  store.del('cred');
  topRight();
  route();
})();
