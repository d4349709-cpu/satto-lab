/* 사또샘의 교직 시계 – 화면 */
(function () {
  'use strict';
  const C = window.CLK, CFG = window.CLOCK_CFG || {}, DEMO = /[?&]demo=1/.test(location.search);
  const $ = s => document.querySelector(s);
  const KEY = 'clk_v1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n2 = x => x == null ? '-' : String(Math.round(x * 100) / 100);
  const n1 = x => x == null ? '-' : (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, '.0');
  const comma = x => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const dk = t => { if (t == null) return ''; const d = new Date(t); return d.getUTCFullYear() + '. ' + (d.getUTCMonth() + 1) + '. ' + d.getUTCDate() + '.'; };
  const ymk = m => { const o = C.ym(m); return o.y ? (o.y + '년' + (o.m ? ' ' + o.m + '개월' : '')) : o.m + '개월'; };

  // ---------- 저장 ----------
  function blank() {
    const sy = C.schoolYear(C.today());
    return {
      birth: '', hire: '', goal: '', sido: 'gg', lv: 'm', tt: 'gen', gigan: '', sarip: '', army: '', armyPension: false, saripPension: false,
      ggFrom: 'start', ggDate: '', years: {}, leaves: [], gpMode: 'score',
      gp: [1, 2, 3, 4, 5].map(k => ({ y: sy - k, v: '' })),
      q1: { m: '', s: '', g: 90 }, jm: { c: 0, b: '' }, cm: { hak: 0, cr: '', moe: '', edu: '', ed2: '', ab: '' },
      reg: [], res: [], aw: [], hb: '', seTry: 0, done: false, fz: 0
    };
  }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return Object.assign(blank(), s); } catch (_) { } return blank(); }
  const S = { st: load(), id: localStorage.getItem('clk_id') || '', stats: null, count: null, ui: { tab: 'me', gp: false, more: false, sheet: null } };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S.st)); } catch (_) { } queueSubmit(); }

  // ---------- 서버 ----------
  async function api(action, data) {
    if (DEMO) return demoApi(action, data);
    if (!CFG.API) throw { msg: '서버를 준비하고 있어요. 조금만 기다려 주세요.' };
    let res;
    try { res = await fetch(CFG.API, { method: 'POST', body: JSON.stringify(Object.assign({ action: action }, data || {})) }).then(r => r.json()); }
    catch (_) { throw { msg: '인터넷 연결을 확인해 주세요.' }; }
    if (!res.ok) { if (res.code === 'LOGIN') { S.id = ''; localStorage.removeItem('clk_id'); } throw { msg: res.error || '잠시 뒤 다시 해 주세요.', code: res.code }; }
    return res;
  }
  function demoApi(action) {
    if (action === 'enter') return Promise.resolve({ ok: true, id: 'demo', count: 1284 });
    if (action === 'stats') return Promise.resolve({ ok: true, count: 1284, rows: demoRows() });
    return Promise.resolve({ ok: true, count: 1284 });
  }
  // 체험 모드 예시 숫자 (실제 사용자 아님)
  let _demo = null;
  function demoRows() {
    if (_demo) return _demo;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const gs = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / 3; };
    const rows = [];
    const per = [[0, 90], [1, 95], [2, 110], [3, 92], [4, 26]];
    per.forEach(([b, n]) => {
      for (let i = 0; i < n; i++) {
        const c = Math.min(70, 64 + [5.8, 4.8, 3.6, 1.6, 0][b] + gs() * 0.6);
        const ys = b === 4 ? 17 + gs() * 0.6 : Math.min(27, 25.8 + gs() * 1.2), r = Math.max(0, Math.min(3, 1.6 + gs() * 1.6));
        const cm = Math.max(0, Math.min(3.5, 1.4 + gs() * 0.8)), se = Math.max(0, Math.min(7.5, 3 + b * -0.4 + 2.4 + gs() * 1.6));
        const gp = rnd() < 0.6 ? Math.min(100, 93 + gs() * 3) : null;
        rows.push([rnd() < 0.55 ? 'm' : 'e', b, 'pro', c, rnd() < 0.15 ? null : ys, r, cm, se, gp, null, null, null, null, 1]);
      }
    });
    for (let i = 0; i < 47; i++) {
      const jc = Math.max(3, Math.min(15, 9.8 + gs() * 3)), jr = Math.max(0, Math.min(2, 1.2 + gs() * 0.8)), ja = Math.max(0, Math.min(3, 2.4 + gs() * 0.8));
      rows.push([i < 26 ? 'e' : 'm', 2 + Math.floor(rnd() * 2), 'jang', 66, 26, 2, 1.5, 4, null, jc + jr + ja, jc, jr, ja, 1]);
    }
    return (_demo = rows);
  }
  let subT = null;
  function queueSubmit() {
    if (!S.id || !S.st.done || !S.st.hire) return;
    if (S.st.sido === 'se' && !S.sidoOk) return;   // 시·도를 따로 저장하는 서버일 때만 서울 점수를 보냄
    clearTimeout(subT); subT = setTimeout(() => { api('submit', { id: S.id, row: myRow() }).then(() => { S.stats = null; if (!S.st.sent) { S.st.sent = true; try { localStorage.setItem(KEY, JSON.stringify(S.st)); } catch (_) { } } }).catch(() => { }); }, 2500);
  }
  function myRow() {
    const p = C.proScore(S.st), j = C.jangScore(S.st);
    return { sido: S.st.sido === 'se' ? 'se' : 'gg', lv: S.st.lv, band: C.bandOf(S.st.hire), goal: S.st.goal || 'stay', c: p.career.v, ys: p.ys.v, r: p.res, cm: p.common.v, se: p.sel.v, gp: p.gp.v, jt: j.total, jc: j.career.v, jr: j.res, ja: j.aw, el: j.elig && j.elig.ok };
  }
  function getStats() {
    if (S.stats || S._sl) return;
    S._sl = true;
    api('stats').then(r => { if (r.sido) S.sidoOk = true; S.stats = (r.rows || []).filter(x => (x[R.sido] || 'gg') === (S.st.sido === 'se' ? 'se' : 'gg')); S.count = r.count; S._sl = false; render(); }).catch(() => { S._sl = false; S.stats = []; render(); });
  }

  // ---------- 통계 계산 ----------
  const R = { lv: 0, band: 1, goal: 2, c: 3, ys: 4, r: 5, cm: 6, se: 7, gp: 8, jt: 9, jc: 10, jr: 11, ja: 12, el: 13, sido: 14 };
  // 내 점수가 이미 서버 통계에 들어갔는지 (안 들어갔으면 나를 더해서 셈)
  function mine() { return !DEMO && !!S.st.sent; }
  function mean(a) { return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; }
  function q(a, p) { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); }
  function gseg(t) { return `<div class="seg sm" style="margin-top:8px">${[['0', '입력한 선생님 모두'], ['1', t]].map(x => `<button type="button" class="${(S.ui.gOnly ? '1' : '0') === x[0] ? 'on' : ''}" data-a="gonly" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`; }
  // 목표와 상관없이 점수를 다 넣은 선생님이면 통계에 넣어요 (기본). '이 목표인 분만'을 켜면 그 목표만
  function okPro(r) { return ['c', 'r', 'cm', 'se'].every(k => typeof r[R[k]] === 'number'); }
  function proTotal(r, withYs, withGp) { let t = r[R.c] + r[R.r] + r[R.cm] + r[R.se]; if (withYs) t += r[R.ys]; if (withGp) t += r[R.gp]; return t; }
  // 교감: 같은 학교급·같은 목표, 임용 연도 묶음(30명 미만이면 합침)
  function proCompare(withGp) {
    if (!S.stats) return null;
    const st = S.st, p = C.proScore(st), ysOk = p.ys.v != null;
    let base = S.stats.filter(r => (S.ui.gOnly ? r[R.goal] === 'pro' : okPro(r)) && r[R.lv] === st.lv && (!ysOk || r[R.ys] != null) && (!withGp || r[R.gp] != null));
    const cnt = b => base.filter(r => r[R.band] === b).length;
    const g = C.groupFor(C.bandOf(st.hire), cnt);
    const rows = base.filter(r => g.bands.indexOf(r[R.band]) >= 0);
    const tot = rows.map(r => proTotal(r, ysOk, withGp));
    const me = (ysOk ? p.total : C.r3(p.total - p.ys.part)) + (withGp ? (p.gp.v || 0) : 0);
    if (!mine() && (!S.ui.gOnly || st.goal === 'pro')) tot.push(me);
    const rank = tot.filter(x => x > me + 1e-9).length + 1;
    const avg = k => mean(rows.map(r => r[R[k]]).filter(x => x != null));
    return { g: g, name: C.groupName(g), n: tot.length, ok: g.ok, tot: tot, me: me, rank: rank, pct: Math.max(1, Math.round(rank / Math.max(rank, tot.length) * 100)),
      avg: mean(tot), top10: q(tot, 0.9), a: { c: avg('c'), ys: ysOk ? mean(rows.map(r => r[R.ys] + r[R.r])) : avg('r'), cm: avg('cm'), se: avg('se') }, ysOk: ysOk, base: base, all: S.stats.filter(r => S.ui.gOnly ? r[R.goal] === 'pro' : okPro(r)) };
  }
  function jangCompare() {
    if (!S.stats) return null;
    const rows0 = S.stats.filter(r => (!S.ui.gOnly || r[R.goal] === 'jang') && typeof r[R.jt] === 'number'), rows = S.st.sido === 'se' ? rows0.filter(r => r[R.lv] === S.st.lv) : rows0, me = C.jangScore(S.st).total, tot = rows.map(r => r[R.jt]);   // 서울은 초등·중등 점수 만점이 달라 같은 학교급끼리만 비교
    if (!mine() && (!S.ui.gOnly || S.st.goal === 'jang')) tot.push(me);
    const rank = tot.filter(x => x > me + 1e-9).length + 1;
    return { n: tot.length, ok: tot.length >= 30, me: me, rank: rank, pct: Math.max(1, Math.round(rank / Math.max(rank, rows.length) * 100)), avg: mean(tot), top30: q(tot, 0.7), tot: tot,
      a: { jc: mean(rows.map(r => r[R.jc])), jr: mean(rows.map(r => r[R.jr])), ja: mean(rows.map(r => r[R.ja])) }, e: rows0.filter(r => r[R.lv] === 'e').length, m: rows0.filter(r => r[R.lv] === 'm').length };
  }

  // ---------- 그림 ----------
  function clockSvg(Sz, f, fm) {
    const c = Sz / 2, P = Math.PI, big = Sz > 170, rim = Sz * .075, ri = c - rim, A = hh => hh / 12 * 2 * P - P / 2, pt = (a, rr) => [c + Math.cos(a) * rr, c + Math.sin(a) * rr];
    const now = f * 24, ret = fm == null ? null : fm * 24;
    let t = `<circle cx="${c}" cy="${c}" r="${c - rim / 2}" fill="#fff" stroke="#100D0D" stroke-width="${rim}"/>`;
    const wr = ri * .84;
    if (ret != null && ret > now) {
      const [x0, y0] = pt(A(now), wr), [x1, y1] = pt(A(ret), wr), large = (ret - now) > 12 ? 1 : 0;
      t += (ret - now) >= 11.99 ? `<circle cx="${c}" cy="${c}" r="${wr}" fill="#FFCF00"/>` : `<path d="M${c} ${c} L${x0} ${y0} A${wr} ${wr} 0 ${large} 1 ${x1} ${y1}Z" fill="#FFCF00"/>`;
    }
    for (let k = 0; k < 12; k++) { if (k % 3 === 0) continue; const a = A(k), [a1, b1] = pt(a, ri - Sz * .05), [a2, b2] = pt(a, ri - Sz * .095); t += `<line x1="${a1}" y1="${b1}" x2="${a2}" y2="${b2}" stroke="#100D0D" stroke-width="${Sz * .02}" stroke-linecap="round"/>`; }
    const fs = Sz * .11;[[12, 0], [3, 3], [6, 6], [9, 9]].forEach(([n, k]) => { const [x, y] = pt(A(k), ri - Sz * .1); t += `<text x="${x}" y="${y + fs * .36}" font-size="${fs}" font-weight="800" fill="#100D0D" text-anchor="middle" style="stroke:none">${n}</text>`; });
    if (big && ret != null && ret > now) { const [lx, ly] = pt(A(ret) + .36, wr * .58); t += `<text x="${lx}" y="${ly + 4}" font-size="${Sz * .058}" font-weight="800" fill="#100D0D" text-anchor="middle" style="stroke:none">명퇴</text>`; }
    const hand = (a, len, w) => { const [x, y] = pt(a, len); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="#100D0D" stroke-width="${w}" stroke-linecap="round"/>`; };
    const mins = Math.round(f * 1440) % 60;
    t += hand(A(now), ri * .5, Sz * .034) + hand(mins / 60 * 2 * P - P / 2, ri * .74, Sz * .02);
    t += `<circle cx="${c}" cy="${c}" r="${Sz * .034}" fill="#100D0D" stroke="#fff" stroke-width="${Sz * .012}"/>`;
    return `<svg width="${Sz}" height="${Sz}" viewBox="0 0 ${Sz} ${Sz}" role="img" aria-label="교직 시계">${t}</svg>`;
  }
  function ring(p, size, txt, sub) {
    const r = size / 2 - 12, c = 2 * Math.PI * r; p = Math.max(0, Math.min(1, p));
    return `<div style="position:relative;width:${size}px;height:${size}px;flex:none"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="#F6F6F4" stroke-width="16" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="#FFCF00" stroke-width="16" fill="none" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font-size:${size / 4.4}px;font-weight:800;line-height:1">${txt}</b><span style="font-size:13px;color:#5E5E5E;margin-top:3px">${sub}</span></div></div>`;
  }
  function digital(ck, cls) {
    if (!ck) return `<div class="dg ${cls || ''}"><span class="ap">　</span><span class="tm">--:--</span><span class="sb"><b>-</b>생년월과 임용일을 넣어요</span></div>`;
    const t = C.clockText(ck.f);
    return `<div class="dg ${cls || ''}"><span class="ap">${t.ap}</span><span class="tm">${t.t}</span><span class="sb"><b>${Math.round(ck.f * 100)}%</b>지남</span></div>`;
  }
  function bars(data) {
    return data.map(d => {
      const w = Math.min(100, d.v / d.m * 100), a = d.a == null ? null : Math.min(100, d.a / d.m * 100), rem = C.r3(d.m - d.v);
      return `<div class="bi"${d.k ? ` data-a="basis" data-v="${d.k}" role="button" tabindex="0"` : ''}><div class="n${d.k ? ' tap' : ''}">${d.n}<br><span style="font-size:12px;color:#6E6E6A">${d.sub || '만점 ' + d.m}</span></div><div class="t"><s style="width:${w}%"></s>${a == null ? '' : `<u style="left:${a}%"></u>`}</div><div class="r"><b>${d.vt || n2(d.v)}</b>${d.unk ? '<span class="ok">일부 모름</span>' : rem > 0.004 ? n2(rem) + ' 남음' : '<span class="ok">만점</span>'}</div></div>`;
    }).join('');
  }
  function histSvg(vals, me, avg, W, H, lo, hi, step, unit) {
    const nb = Math.round((hi - lo) / step), cnt = new Array(nb).fill(0);
    vals.forEach(v => { cnt[Math.max(0, Math.min(nb - 1, Math.floor((v - lo) / step)))]++; });
    const mi = Math.max(0, Math.min(nb - 1, Math.floor((me - lo) / step))), mx = Math.max(1, ...cnt), b = (W - 10) / nb, hh = H - 44;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin-top:8px">`;
    cnt.forEach((n, i) => {
      const h = n / mx * hh, xx = i * b + 4, yy = H - 22 - h;
      s += `<rect x="${xx}" y="${yy}" width="${Math.max(2, b - 5)}" height="${Math.max(h, n ? 2 : 0)}" rx="3" fill="${i === mi ? '#100D0D' : '#D6D6D2'}"/>`;
      if (i === mi) s += `<text x="${xx + (b - 5) / 2}" y="${yy - 6}" font-size="12" font-weight="800" text-anchor="middle">나</text>`;
    });
    const every = Math.ceil(nb / (W > 500 ? 10 : 5));
    for (let i = 0; i <= nb; i += every) s += `<text x="${Math.min(W - 14, Math.max(10, i * b + 4))}" y="${H - 5}" font-size="11.5" fill="#5E5E5E" text-anchor="middle">${Math.round((lo + i * step) * 10) / 10}${unit || ''}</text>`;
    if (avg != null) { const ax = 4 + (avg - lo) / step * b; s += `<line x1="${ax}" x2="${ax}" y1="6" y2="${H - 22}" stroke="#0B5A9C" stroke-width="2.5" stroke-dasharray="5 4"/>`; }
    return s + '</svg>';
  }

  // ---------- 공통 조각 ----------
  const NAV = [['home', '내 목표', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'], ['pro', '교감', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'], ['jang', '장학사', '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>'], ['ret', '명퇴·정년', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>']];
  function header() {
    return `<div class="hd"><button type="button" class="brd" data-a="brand" aria-label="첫 화면으로"><img class="logo" src="../img/satto.png" alt=""><span class="bt"><b>사또샘의 교직 시계</b></span></button>${S.st.done ? `<button class="fz" data-a="fzc" aria-label="글자 크기 바꾸기">글자</button>` : ''}</div>`;
  }
  function nav(cur) { return `<nav class="nav">${NAV.map(n => `<a href="#/${n[0]}" class="${n[0] === cur ? 'on' : ''}"><svg viewBox="0 0 24 24">${n[2]}</svg>${n[1]}</a>`).join('')}</nav>`; }
  function demoBand() { return ''; }
  function tabs(base, on) { return `<div class="tb s3"><a href="#/${base}" class="${on === 'me' ? 'on' : ''}">내 점수</a><a href="#/${base}/st" class="${on === 'st' ? 'on' : ''}">선생님 통계</a></div>`; }
  function sel(name, opts, val, attrs) { return `<select data-f="${name}" ${attrs || ''}>${opts.map(o => `<option value="${o[0]}"${String(o[0]) === String(val) ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>`; }
  function birthHire(bg) {
    const st = S.st, by = st.bY != null ? st.bY : (st.birth || '').slice(0, 4), bm = st.bM != null ? st.bM : (+(st.birth || '').slice(5, 7) || '');
    const yrs = [['', '년']]; for (let y = 2004; y >= 1960; y--) yrs.push([y, y + '년']);
    const ms = [['', '월']]; for (let m = 1; m <= 12; m++) ms.push([m, m + '월']);
    const hp = (st.hire || '').split('-'), hy = st.hY != null ? st.hY : (hp[0] || ''), hm = st.hM != null ? st.hM : (+hp[1] || ''), hd = st.hD != null ? st.hD : (+hp[2] || '');
    const hys = [['', '년']]; for (let y = new Date(C.today()).getFullYear(); y >= 1975; y--) hys.push([y, y + '년']);
    const ds = [['', '일']]; for (let d = 1; d <= 31; d++) ds.push([d, d + '일']);
    return `<div class="fld2 bh"><div class="fld"${bg ? ' style="background:#F6F6F4"' : ''}><label>생년월</label><div class="bsel">${sel('birthY', yrs, by, 'aria-label="태어난 해"')}${sel('birthM', ms, bm, 'aria-label="태어난 달"')}</div></div>
      <div class="fld"${bg ? ' style="background:#F6F6F4"' : ''}><label>첫 임용일</label><div class="bsel hsel">${sel('hireY', hys, hy, 'aria-label="임용 연도"')}${sel('hireM', ms, hm, 'aria-label="임용 월"')}${sel('hireD', ds, hd, 'aria-label="임용 날짜"')}</div></div></div>`;
  }
  // 첫 화면은 입력 없이 보여 주기만 해요. 직접 넣기는 코드로 들어간 뒤에 해요
  function startDates(ck) {
    const ex = !ck || ck.ex, bd = ex ? '1984년 5월' : (S.st.birth || '').slice(0, 4) + '년 ' + (+(S.st.birth || '').slice(5, 7)) + '월', hd = ex ? '2011년 3월 1일' : (S.st.hire || '').replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1년 $2월 $3일');
    return `<div class="fld2 bh"><div class="fld" style="background:#F6F6F4"><label>${ex ? '예시 생년월' : '생년월'}</label><b style="font-size:16px">${bd}</b></div><div class="fld" style="background:#F6F6F4"><label>${ex ? '예시 첫 임용일' : '첫 임용일'}</label><b style="font-size:16px">${hd}</b></div></div>`;
  }
  function numInp(path, val, label, unit, extra) {
    return `<label class="inp"${extra || ''}>${label}<input type="number" inputmode="decimal" min="0" step="any" data-f="${path}" value="${esc(val)}" placeholder="0">${unit ? `<span>${unit}</span>` : ''}</label>`;
  }
  function stepper(path, val, max, label) { return `<div class="stp" style="gap:10px"><span style="font-size:13.5px;color:var(--ink2);margin-right:auto">${label}</span><button type="button" data-a="step" data-v="${path}|-1|${max}" aria-label="빼기">−</button><b>${val || 0}</b><button type="button" data-a="step" data-v="${path}|1|${max}" aria-label="더하기">+</button></div>`; }

  function featRow(cls) {
    const I = { pro: '<svg viewBox="0 0 40 40" width="36" height="36"><rect x="6" y="20" width="7" height="13" rx="1.5" fill="#FFCF00" stroke="#100D0D" stroke-width="2.4"/><rect x="16.5" y="13" width="7" height="20" rx="1.5" fill="#FFCF00" stroke="#100D0D" stroke-width="2.4"/><rect x="27" y="6" width="7" height="27" rx="1.5" fill="#100D0D" stroke="#100D0D" stroke-width="2.4"/></svg>', jang: '<svg viewBox="0 0 40 40" width="36" height="36"><path d="M10 5h15l7 7v23H10z" fill="#FFCF00" stroke="#100D0D" stroke-width="2.4" stroke-linejoin="round"/><path d="M25 5v7h7" fill="none" stroke="#100D0D" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 22l4 4 7-8" fill="none" stroke="#100D0D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>', ret: '<svg viewBox="0 0 40 40" width="36" height="36"><circle cx="20" cy="20" r="14" fill="#fff" stroke="#100D0D" stroke-width="2.6"/><path d="M20 20 L20 6 A14 14 0 0 1 32.1 13 Z" fill="#FFCF00"/><circle cx="20" cy="20" r="14" fill="none" stroke="#100D0D" stroke-width="2.6"/><path d="M20 11v9l6 4" fill="none" stroke="#100D0D" stroke-width="2.8" stroke-linecap="round"/></svg>' };
    return `<div class="ft ${cls}"><div>${I.pro}<b>교감 점수</b><span>항목별 계산</span></div><div>${I.jang}<b>장학사 서류</b><span>응시 조건까지</span></div><div>${I.ret}<b>명퇴 시기</b><span>남은 시간</span></div></div>`;
  }
  // ---------- 첫 화면 ----------
  function vStart() {
    const ck = startCk(), t2 = ck ? C.clockText(ck.fmt || 0) : null;
    const cnt = S.count > 0 ? comma(S.count) : null;
    return `<main id="start">
      <div class="sth"><h1 class="q" style="margin:0">내 교직 생애는<br>현재 몇 시 몇 분일까요?</h1>
        <div class="rgn">경기도와 서울 선생님이 쓸 수 있어요.</div>${featRow('ftp')}
        <div class="pcb" style="margin-top:26px">${cnt ? `<div style="font-size:16px;color:#3F3F3F">지금까지 <b style="font-size:22px;color:#100D0D">${cnt}명</b>이 썼어요</div>` : ''}
        <button class="btn" data-a="begin" style="margin-top:24px;max-width:360px;width:100%">${S.id ? '내 점수 넣으러 가기' : '입장 코드 넣고 시작하기'}</button><div class="lock" style="text-align:left;margin-top:12px">입력한 내용은 이 기기에만 저장되고, 이름과 학교는 묻지 않아요.</div></div></div>
      <div class="card hero stc"><div id="clockS" data-live="clockS">${clockSvg(innerWidth >= 900 ? 300 : 190, ck ? ck.f : 0, ck && ck.mtOk ? ck.fmt : null)}</div>
        <div data-live="dgS">${digitalS(ck)}</div>
        <div style="margin-top:12px">${startDates(ck)}</div>
        <div class="stl" data-live="stlS">${stlS(ck)}</div></div>
      ${featRow('ftm')}
      ${cnt ? `<div class="mo usr"><span>지금까지 <b>${cnt}명</b>이 썼어요</span></div>` : ''}
      <div class="bot mo"><button class="btn" data-a="begin">${S.id ? '내 점수 넣으러 가기' : '입장 코드 넣고 시작하기'}</button><span class="btn2" style="padding-top:6px;font-size:12.5px">${S.id ? '입장 코드는 확인됐어요' : '코드는 인스타그램에서 받을 수 있어요'}</span></div>
    </main>`;
  }
  function liveStart() {
    const ck = startCk(), el = $('[data-live=clockS]'); if (!el) return;
    el.innerHTML = clockSvg(innerWidth >= 900 ? 300 : 190, ck ? ck.f : 0, ck && ck.mtOk ? ck.fmt : null);
    $('[data-live=dgS]').innerHTML = digitalS(ck);
    $('[data-live=stlS]').innerHTML = stlS(ck);
  }
  // 아직 안 넣었으면 예시 선생님(1984년 5월생, 2011년 3월 임용) 시계를 보여 줌
  function startCk() {
    const mine = C.clockOf(S.st); if (mine) return mine;
    const ex = C.clockOf(Object.assign({}, S.st, { birth: '1984-05', hire: '2011-03-01', leaves: [], gigan: '', sarip: '', army: '' }));
    if (ex) ex.ex = true; return ex;
  }
  function digitalS(ck) {
    if (!ck || !ck.ex) return digital(ck, 'big2');
    const t = C.clockText(ck.f);
    return `<div class="dg big2"><span class="ap">${t.ap}</span><span class="tm">${t.t}</span><span class="sb"><b>예시</b>시각</span></div>`;
  }
  function stlS(ck) {
    if (!ck) return '<span>임용부터 정년까지를 하루로 보여 드려요</span>';
    return `<span>명퇴 가능 <b>${ck.mtOk ? C.clockText(ck.fmt).full : '어려워요'}</b></span><span>정년 <b>밤 12:00</b></span>`;
  }

  // ---------- 입장 코드 ----------
  function vCode() {
    const ig = CFG.INSTA, bl = CFG.BLOG;
    return `<section class="wz on" id="code"><div class="wzh"><button class="bk" data-a="back" aria-label="뒤로">‹</button><b>입장 코드</b></div>
      <div style="padding:0 18px;text-align:center;max-width:460px;margin:0 auto">
        <img class="logo" src="../img/satto.png" style="width:72px;height:72px;margin:34px auto 0;display:block" alt="">
        <div class="q" style="margin-top:16px">입장 코드를 넣어 주세요</div><div class="qs">교직 시계 전용 코드예요. 한 번 넣으면 이 기기에서는 계속 쓸 수 있어요.</div>
        <input id="codeIn" class="codein" type="password" autocomplete="new-password" autocapitalize="characters" spellcheck="false" placeholder="받은 코드" aria-label="입장 코드">
        <div class="cerr" id="cerr"></div>
        <div class="sl" style="text-align:left;margin-top:28px">코드가 없으면</div><div class="card" style="text-align:left;padding:6px 18px">
          ${ig ? `<a class="lr" href="${esc(ig)}" target="_blank" rel="noopener">` : '<div class="lr">'}<div><b>인스타그램에서 받기</b><span>${ig ? '@ssattosam 팔로우하고 이 게시글에 “코드”라고 댓글을 남기면 DM으로 보내 드려요' : '안내 게시글을 준비하고 있어요'}</span></div><span class="gt">›</span>${ig ? '</a>' : '</div>'}
          ${bl ? `<a class="lr" style="border-top:1px solid var(--line)" href="${esc(bl)}" target="_blank" rel="noopener"><div><b>블로그에서 받기</b><span>블로그 이웃 추가하고 이 글에 댓글을 남겨 주세요. 코드를 보내 드려요</span></div><span class="gt">›</span></a>` : ''}
        </div>
        
      </div>
      <div class="bot"><button class="btn" data-a="redeem">입장하기</button></div></section>`;
  }
  // 코드가 맞으면 안내를 띄우고, 확인을 눌러야 시작해요
  function noticeOk() {
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'ovl on'; d.id = 'notice';
      d.innerHTML = '<div class="dim"></div><div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="ntt"><b id="ntt" style="font-size:19px">시작하기 전에</b><div style="margin-top:12px;font-size:15.5px;line-height:1.65">교직 시계는 <b>참고용</b>으로만 봐 주세요.<br>자세한 내용은 해당 교육청 공문을 꼭 확인해 주세요.</div><button class="btn" id="noticeBtn" style="margin-top:18px;width:100%">확인</button></div>';
      document.body.appendChild(d);
      const b = d.querySelector('#noticeBtn'); b.focus();
      b.addEventListener('click', () => { d.remove(); res(); });
    });
  }
  async function redeem() {
    const v = ($('#codeIn') || {}).value || '', er = $('#cerr');
    if (!v.trim()) { er.textContent = '코드를 넣어 주세요.'; return; }
    if (S._busy) return; S._busy = true; er.textContent = '확인하고 있어요…';
    try {
      const r = await api('enter', { code: v.trim(), dev: localStorage.getItem('clk_dev') || '' });
      S.id = r.id; S.count = r.count; localStorage.setItem('clk_id', r.id); localStorage.setItem('clk_dev', r.id);
      er.textContent = ''; await noticeOk();
      go(S.st.done ? 'home' : 'in/1');
    } catch (e) { er.textContent = e.msg || '다시 해 주세요.'; }
    S._busy = false;
  }

  // ---------- 입력 8단계 ----------
  const STEPS = ['1', '2', '3', '4', '5', '6', '7', '8'];
  function wzHead(n, title) {
    return `<div class="wzh"><button class="bk" data-a="back" aria-label="뒤로">‹</button><b>${title}</b><span class="st"><em class="sv">저장됨</em>${n} / 8</span><button type="button" class="xt" data-a="peek">나가기</button></div><div class="prog"><s style="width:${Math.round(n / 8 * 100)}%"></s></div>`;
  }
  function wzBot(n, skip) {
    return `<div class="bot"><button class="btn" data-a="next" data-v="${n}">${n === 8 ? '다 넣었어요' : '다음'}</button>${skip ? `<button class="btn2" data-a="next" data-v="${n}">${skip}</button>` : ''}</div>`;
  }
  function vIn(n) {
    n = +n || 1;
    const f = [null, in1, in1b, in2, in3, inyt, ingt, in3b, in4][n];
    return `<section class="wz on" id="in${n}">${f()}${sheetHtml()}</section>`;
  }
  function opt(goal, t, s) { return `<button type="button" class="opt${S.st.goal === goal ? ' on' : ''}" data-a="set" data-v="goal|${goal}"><div>${t}<span>${s}</span></div><i class="ck"></i></button>`; }
  function seg(path, items, val, cls) { return `<div class="seg ${cls || ''}" role="radiogroup">${items.map(i => `<button type="button" role="radio" aria-checked="${String(val) === String(i[0])}" class="${String(val) === String(i[0]) ? 'on' : ''}" data-a="${/\bsset\b/.test(cls || '') ? 'sset' : 'set'}" data-v="${path}|${i[0]}">${i[1]}</button>`).join('')}</div>`; }
  function in1() {
    const st = S.st;
    return wzHead(1, '내 목표 정하기') + `<div class="wzb">
      <div class="q">선생님의 목표는 무엇인가요?</div><div class="qs">하나만 고르면 돼요. 다른 계산도 나중에 다 볼 수 있어요.</div>
      <div style="display:grid;gap:8px">${opt('pro', '교감 승진', '근평, 경력, 실적')}${opt('jang', '장학사', st.sido === 'se' ? '담임·보직, 학위' : '경력, 실적, 포상')}${opt('ret', '명예퇴직', '생년월, 임용일, 호봉')}${opt('stay', '교사로 쭉', '교직 시계와 정년만')}</div>
      ${`<div class="sl">시·도</div>${seg('sido', [['gg', '경기'], ['se', '서울']], st.sido === 'se' ? 'se' : 'gg')}
      <div class="sl">학교급</div>${seg('lv', [['e', '초등'], ['m', '중등']], st.lv)}
      <div style="font-size:12.5px;color:#5E5E5E;margin-top:6px">${st.sido === 'se' ? '서울은 가산점 규정이 경기와 달라서 서울 기준으로 계산해요' : '선택가산점 상한이 초등 8점, 중등 7.5점이라 따로 계산해요'}</div>`}
      <div class="sl">날짜</div>${birthHire(false)}<div class="cerr" id="werr"></div></div>` + wzBot(1);
  }
  function in1b() {
    const st = S.st, se = st.sido === 'se', reg = se ? '서울' : '경기';
    return wzHead(2, '경력에 더할 것 (선택)') + `<div class="wzb">
      <div class="q">해당하는 것만 넣어 주세요</div><div class="qs">정규 임용 전 경력이나 다른 시도 경력이 있으면 넣어요.</div>
      ${se ? '' : `<div class="ys"><div class="hdr"><b>교사 종류</b><span>장학사 보직 조건이 달라져요</span></div>${seg('tt', [['gen', '교과·담임'], ['sp', '보건·사서·상담·특수']], st.tt)}</div>`}
      <div class="ys"><div class="hdr"><b>정규 임용 전 학교 경력</b></div>
        <div class="fld2" style="gap:8px">${numInp('gigan', st.gigan, '기간제', '개월', ' style="margin-top:0"')}${numInp('sarip', st.sarip, '사립', '개월', ' style="margin-top:0"')}</div>
        <label class="cbl"><input type="checkbox" data-f="saripPension"${st.saripPension ? ' checked' : ''}>사립 경력을 연금 재직기간에 합산했어요</label>
        <div class="hint">기간제는 승진엔 조금 낮게, 명퇴엔 빠져요. 사립은 그대로 들어가고, 명퇴는 사학연금을 합산했을 때만이에요.</div></div>
      <div class="ys"><div class="hdr"><b>임용 전 군복무</b><span>${se ? '승진 경력에 들어가고, 장학사엔 3년까지 들어가요' : '승진 경력엔 들어가고, 장학사엔 빠져요'}</span></div>
        ${numInp('army', st.army, '복무 기간', '개월')}<label class="cbl"><input type="checkbox" data-f="armyPension"${st.armyPension ? ' checked' : ''}>연금 재직기간에 합산했어요 (명퇴 20년에 들어가요)</label></div>
      <div class="ys"><div class="hdr"><b>${reg} 근무</b><span>${se ? '장학사는 서울 정규교원 5년 이상' : '장학사는 경기 5년 이상'}</span></div>${seg('ggFrom', [['start', '처음부터 ' + reg], ['other', '다른 시도에서 옴']], st.ggFrom)}
        ${st.ggFrom === 'other' ? `<label class="inp">${reg} 전입일<input type="date" data-f="ggDate" value="${esc(st.ggDate)}"></label>` : ''}</div></div>` + wzBot(2, '<b>해당 없으면 건너뛰기</b>');
  }
  function in2() {
    const st = S.st, g = C.geunpyeong(st);
    return wzHead(3, '근무성적·다면평가 (선택)') + `<div class="wzb">
      <div class="q">근평 점수를 알면 넣어 주세요</div><div class="qs">안 넣어도 돼요. 비교는 근평 미포함 점수로 먼저 하고, 넣으면 근평 포함 점수끼리도 보여 드려요.</div>
      <div style="display:grid;gap:7px" data-live="gpRows">${gpRows(st, g)}</div>
      <div class="live"><span class="lb">반영 점수</span><b data-live="gpV">${g.v == null ? '-' : g.v.toFixed(3)}</b><span style="color:#5E5E5E;font-size:14px;margin-left:4px">/ 100</span></div>
      <div class="hint" style="margin-top:8px">다면평가 합산점 기준이에요. 최근 5년 중 유리한 3년을 골라 가까운 해부터 34, 33, 33%로 더해요. 3년 이상 넣어야 계산돼요.</div></div>` +
      wzBot(3, '<b>모르면 건너뛰기</b> (본인이 요청하면 학교가 알려 줘야 해요)');
  }
  function gpRows(st, g) {
    return st.gp.map((x, i) => `<label class="yr${g.use.indexOf(+x.y) >= 0 ? ' on' : ''}"><span class="y">${x.y}</span><input class="in" type="number" inputmode="decimal" step="0.001" min="0" max="100" data-f="gp.${i}.v" value="${esc(x.v)}" placeholder="모름"><span class="bd" data-live="gpb${i}">${g.use.indexOf(+x.y) >= 0 ? '반영' : '제외'}</span></label>`).join('');
  }
  function years() {
    const st = S.st, h = C.D(st.hire); if (h == null) return [];
    const a = C.schoolYear(h), b = C.schoolYear(C.today()), out = [];
    for (let y = b; y >= a; y--) out.push(y);
    return out;
  }
  const CELL = { y: '1년', h1: '1학기', h2: '2학기' };
  function leaveIn(y) {
    const a = C.syStart(y), b = C.syEnd(y);
    return S.st.leaves.map((l, i) => Object.assign({ i: i }, l)).filter(l => C.D(l.s) <= b && C.D(l.e) >= a);
  }
  function in3() {
    const ys = years(), show = S.ui.more ? ys : ys.slice(0, 6), se = S.st.sido === 'se', j = se ? null : C.jangCareer(S.st), sj = se ? C.jangScore(S.st) : null, sp = se ? C.selectPts(S.st) : null;
    const cell = (y, k) => { const v = (S.st.years[y] || {})[k] || 0; return `<button type="button" class="cell ${v ? (k === 'c' ? 'y' : 'on') : ''}" data-a="cell" data-v="${y}|${k}" aria-label="${y}년 ${{ d: '담임', b: '보직', c: '총괄 보직(교무·연구·생활인권)' }[k]} ${CELL[v] || '없음'}">${CELL[v] || ''}</button>`; };
    const lv = y => { const l = leaveIn(y); return `<button type="button" class="cell ${l.length ? 'lv' : ''}" data-a="leave" data-v="${y}" aria-label="${y}년 휴직·파견">${l.length ? (C.LEAVE[l[0].k] || {}).n || '휴직' : ''}</button>`; };
    return wzHead(4, '담임·보직 경력') + `<div class="wzb">
      <div class="q">해마다 눌러 주세요</div><div class="qs">한 번 누르면 1년, 또 누르면 1학기, 2학기로 바뀌어요. 총괄은 교무·연구·생활인권부장 같은 총괄 보직일 때만 눌러요.</div>
      ${ys.length ? `<div class="grid"><table><tr><th></th><th>담임</th><th>보직</th><th>총괄</th><th>휴직</th></tr>
        ${show.map(y => `<tr><td>${y}</td><td>${cell(y, 'd')}</td><td>${cell(y, 'b')}</td><td>${cell(y, 'c')}</td><td>${lv(y)}</td></tr>`).join('')}
        <tr><td colspan="5" style="text-align:center;font-size:13px">${ys.length > 6 ? `<button class="lk" data-a="more">${S.ui.more ? '최근 6년만 보기' : (ys[6]) + '년 이전 보기'}</button> &nbsp; ` : ''}<button class="lk" data-a="fillD">담임 모두 채우기</button></td></tr></table></div>` : '<div class="note">첫 화면에서 첫 임용일을 먼저 넣어 주세요.</div>'}
      ${se ? `<div class="live"><div><span class="lb">교감 담임·보직 가산</span><div style="font-size:12.5px;color:#5E5E5E">보직 ${n2(sp.bo)}, 담임 ${n2(sp.dam)}, 합쳐 3점까지</div></div><b>${n2(sp.bd)}</b><span style="white-space:nowrap;color:#5E5E5E;font-size:14px;margin-left:4px">/ 3</span></div>
      ${S.st.lv === 'e' ? `<div class="live"><div><span class="lb">장학사 보직교사 가산</span></div><b>${n1(sj.career.v)}</b><span style="white-space:nowrap;color:#5E5E5E;font-size:14px;margin-left:4px">/ 3.5</span></div>` : `<div class="live"><div><span class="lb">장학사 담임·보직 가산</span><div style="font-size:12.5px;color:#5E5E5E">보직 ${n1(sj.career.bo)}, 담임 ${n1(sj.career.dam)}</div></div><b>${n1(sj.career.v)}</b><span style="white-space:nowrap;color:#5E5E5E;font-size:14px;margin-left:4px">/ 9</span></div>`}` :
      `<div class="live"><div><span class="lb">장학사 경력 가산</span><div style="font-size:12.5px;color:#5E5E5E">담임·보직 ${j.main}년, 총괄 ${j.chY}년${S.st.tt === 'sp' ? '' : '<br>보직 3년은 응시 조건이라 빼요'}</div></div><b>${n1(j.v)}</b><span style="white-space:nowrap;color:#5E5E5E;font-size:14px;margin-left:4px">/ 15</span></div>`}
      <div class="hint" style="margin-top:8px">같은 학기에 담임과 보직을 함께 했으면 하나만 쳐요(점수가 커지는 쪽으로 나눠요). 휴직 칸을 누르면 휴직·파견 종류와 날짜를 넣어요. 육아휴직은 승진 경력에 그대로 들어가요.</div></div>` + wzBot(4);
  }
  function inyt() {
    const st = S.st, y = C.yeonsu(st), q1 = st.q1 || {}, jm = st.jm || {};
    const md = [['score', '점수'], ['grade', '등급'], ['none', '합격만 받음'], ['notyet', '안 받음'], ['unknown', '모름']];
    return wzHead(5, '연수 성적 (선택)') + `<div class="wzb">
      <div class="q">연수 성적을 알면 넣어 주세요</div><div class="qs">나이스 인사기록카드 연수 칸에 있어요. 몰라도 넘어가면 돼요.</div>
      <div class="ys"><div class="hdr"><b>1급 정교사 자격연수</b><em data-live="q1v">${y.q1 == null ? '모름' : n2(y.q1)}<small> / 9</small></em></div>
        <div class="rg4">${md.map(m => `<button type="button" class="${q1.m === m[0] ? 'on' : ''}" data-a="set" data-v="q1.m|${m[0]}">${m[1]}</button>`).join('')}</div>
        ${q1.m === 'score' ? numInp('q1.s', q1.s, '성적', '/ 100') : ''}
        ${q1.m === 'grade' ? `<div style="margin-top:7px">${seg('q1.g', [[90, '최상위'], [85, '차상위'], [80, '그 아래']], q1.g || 90, 'sm')}</div>` : ''}</div>
      <div class="ys"><div class="hdr"><b>직무연수</b><span>60시간 이상, 최근 10년, 3개까지</span><em data-live="jmv">${y.jm == null ? '모름' : n2(y.jm)}<small> / 18</small></em></div>
        ${stepper('jm.c', jm.c, 3, '들은 횟수')}
        ${+jm.c ? numInp('jm.b', jm.b, '가장 좋은 성적', '/ 100') : ''}</div>
      <div class="tip">교감 자격연수 대상자 명부 기준이에요. 2020년부터 1정 연수는 합격·불합격만 나와요. 합격만 받았으면 성적을 80점으로 보고 8.5점으로, 아직 안 받았으면 0점으로 계산해요.</div></div>` +
      wzBot(5, '<b>모르면 건너뛰기</b> (연수만 빼고 비교해요)');
  }
  function ingt() {
    const st = S.st, cm = st.cm || {}, c = C.common(st), se = st.sido === 'se';
    return wzHead(6, '공통가산점 (선택)') + `<div class="wzb">
      <div class="q">해당하는 것만 넣어 주세요</div><div class="qs">없으면 0으로 두고 넘어가면 돼요.</div>
      <div class="ys"><div class="hdr"><b>학교폭력 예방 실적</b><span>1년에 0.1점</span><em>${c.hak.toFixed(2)}<small> / 1</small></em></div>${stepper('cm.hak', cm.hak, 10, '인정받은 해')}</div>
      <div class="ys"><div class="hdr"><b>연수 이수 학점</b><span>1학점 0.02점, 한 해 4학점까지</span><em data-live="crv">${c.cr.toFixed(2)}<small> / 1</small></em></div>
        ${numInp('cm.cr', cm.cr, '모두 합쳐', '학점')}<div class="hint">연수 성적에 쓴 직무연수는 빼고 넣어요.</div></div>
      <div class="ys"><div class="hdr"><b>연구학교 근무</b><span>개월 수, 지정한 곳마다 달라요</span><em data-live="rsv">${n2(c.rs + C.selectPts(st).rs)}<small> / ${se ? 1.25 : 1}</small></em></div>
        ${se ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${numInp('cm.moe', cm.moe, '교육부', '', ' style="margin-top:0"')}${numInp('cm.edu', cm.edu, '교육감 지정·유공', '', ' style="margin-top:0"')}</div>
        <div class="hint">교육감 지정 연구·시범·선도학교, 교육복지특별지원학교, 학교 교육력 유공 경력은 선택가산점이에요. 교육부 연구학교와 합쳐 1.25점까지예요.</div></div>
      <div class="ys"><div class="hdr"><b>장학사·교육연구사 근무</b><span>월 0.021점</span><em data-live="jsv">${n2(C.selectPts(st).js)}<small> / 1</small></em></div>${numInp('cm.js', cm.js, '근무 기간', '개월')}</div>` :
        `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">${numInp('cm.moe', cm.moe, '교육부', '', ' style="margin-top:0"')}${numInp('cm.edu', cm.edu, '교육감', '', ' style="margin-top:0"')}${numInp('cm.ed2', cm.ed2, '교육장', '', ' style="margin-top:0"')}</div>
        <div class="hint">교육감·교육장 지정과 선도학교는 선택가산점으로 들어가요. 모두 합쳐 1점까지예요.</div></div>`}
      <div class="ys"><div class="hdr"><b>재외 한국학교 파견</b><span>월 0.015점</span><em data-live="abv">${c.ab.toFixed(2)}<small> / 0.5</small></em></div>${numInp('cm.ab', cm.ab, '파견 기간', '개월')}</div>
      <div class="live" style="margin-top:2px"><span class="lb">공통가산점</span><b data-live="cmv">${n2(c.v)}</b><span style="color:#5E5E5E;font-size:14px;margin-left:4px">/ 3.5</span></div></div>` + wzBot(6, '<b>모르면 건너뛰기</b>');
  }
  function regName(x) { const r = C.REGION[x.k] || {}; return x.k === 'isl' ? '도서·벽지 ' + ({ ga: '가', na: '나', da: '다', ra: '라' }[x.g] || '가') + '지역' : (r.n || '') + (x.k === 'eup' || x.k === 'myeon' ? ' 지역' : ''); }
  function in3b() {
    const st = S.st, tot = C.selectPts(st).reg;
    if (st.sido === 'se') return wzHead(7, '근무 지역') + `<div class="wzb"><div class="q">서울은 근무 지역 가산점이 없어요</div><div class="qs">읍·면·도서·벽지 가산점은 경기 같은 도 지역에만 있어요. 1997년 이전 도서·벽지 경력은 계산하지 않아요.</div></div>` + wzBot(7);
    return wzHead(7, '근무 지역') + `<div class="wzb">
      <div class="q">읍·면이나 도서·벽지에서 근무했나요?</div><div class="qs">지역과 기간만 넣으면 돼요. 학교 이름은 묻지 않아요.</div>
      <div style="display:grid;gap:8px">${st.reg.map((x, i) => `<button type="button" class="ent" data-a="regEdit" data-v="${i}"><div><b>${regName(x)}</b><span>${x.s.replace('-', '. ')}.~${x.e.replace('-', '. ')}. (${C.regionMonths(x)}개월)</span></div><em>+${n2(C.regionPts(x, st.lv === 'e'))}</em></button>`).join('')}
        <button type="button" class="ent" style="justify-content:center;font-weight:700" data-a="regEdit" data-v="new">+ 기간 추가</button></div>
      ${st.reg.length ? `<div class="hint" style="margin-top:10px">${st.lv === 'e' ? '지역 가산점은 모두 합쳐 2점까지예요.' : '지역·마이스터고 가산점은 모두 합쳐 1.50점까지예요.'} 지금 ${n2(tot)}점</div>` : ''}</div>` + wzBot(7, st.reg.length ? '' : '<b>해당 없으면 건너뛰기</b>');
  }
  function resName(x) {
    if (x.t === 'd') return (x.lv === 'phd' ? '박사' : '석사') + (x.rel ? ' (직무 관련)' : ' (그 밖)');
    if (x.t === 't') return '연구교사';
    if (x.t === 'aw') return (x.k === 'w' ? '위촉' : '표창') + ' (' + (x.lv === 'gov' ? '교육감 이상' : '교육장') + ')';
    return '연구대회';
  }
  function in4() {
    const st = S.st, items = st.res.map((x, i) => ({ x: x, i: i, kind: 'res' })).concat(st.aw.map((x, i) => ({ x: Object.assign({ t: 'aw' }, x), i: i, kind: 'aw' })));
    return wzHead(8, '연구실적·포상') + `<div class="wzb">
      <div class="q">입상·학위·표창을 추가해 주세요</div><div class="qs">연구대회는 학년도마다 가장 높은 1건만, 표창·위촉도 학년도마다 1건만 반영돼요.</div>
      <div style="display:grid;gap:8px">${items.map(o => { const x = o.x; return `<button type="button" class="ent" data-a="resEdit" data-v="${o.kind}|${o.i}"><div><b>${resName(x)}</b><span>${x.t === 't' ? x.g + '등급' + ((+x.p || 1) > 1 ? ', ' + x.p + '명 공동' : '') : x.t === 'c' ? x.y + ' ' + (x.sc === 'nat' ? '전국' : '시·도') + ' ' + x.g + '등급' + ((+x.p || 1) > 1 ? ', ' + x.p + '명 공동' : '') : x.t === 'd' ? (x.y ? x.y + '년 취득' : '') : x.y + '학년도'}</span></div><em>›</em></button>`; }).join('')}
        <button type="button" class="ent" style="justify-content:center;font-weight:700" data-a="resEdit" data-v="new">+ 입상·학위·표창 추가</button></div>
      <div class="live"><span class="lb">교감용 연구점수</span><b>${n2(C.researchPro(st))}</b><span style="color:#5E5E5E;font-size:14px;margin-left:4px">/ 3</span></div>
      ${st.sido === 'se' ? (`<div class="live"><span class="lb">${st.lv === 'e' ? '장학사 학위·연구교사 가산' : '장학사 학위·파견 가산'}</span><b>${n2(C.jangScore(st).res)}</b><span style="color:#5E5E5E;font-size:14px;margin-left:4px">/ ${st.lv === 'e' ? 5 : 2}</span></div>
      <div class="ys" style="margin-top:10px"><div class="hdr"><b>서울 장학사 응시</b><span>올해 응시까지 센 횟수, 4번째부터 감점</span></div>${stepper('seTry', st.seTry, 15, '응시 횟수')}</div>`) :
      `<div class="live"><span class="lb">장학사용 연구·포상 점수</span><b>${n2(C.researchJang(st) + C.jangAwards(st))}</b><span style="color:#5E5E5E;font-size:14px;margin-left:4px">/ 5</span></div>`}
      <div class="hint" style="margin-top:8px">같은 입력도 교감용과 장학사용은 점수 기준이 달라 따로 계산해요. 석사 학위로 1급 정교사 자격을 받았다면 그 학위는 넣지 않아요.${st.sido === 'se' ? ' 서울 장학사 가산점은 임용 뒤 받은 학위만 쳐요. 표창·위촉은 서울 계산에 쓰지 않아요.' : ''}</div></div>` + wzBot(8, items.length ? '' : '<b>없으면 건너뛰기</b>');
  }

  // ---------- 아래에서 올라오는 시트 ----------
  function sheetHtml() {
    const sh = S.ui.sheet; if (!sh) return '';
    let body = '';
    if (sh.t === 'leave') body = sheetLeave(sh);
    else if (sh.t === 'reg') body = sheetReg(sh);
    else if (sh.t === 'res') body = sheetRes(sh);
    else if (sh.t === 'basis') body = sheetBasis(sh);
    else if (sh.t === 'docs') body = sheetDocs();
    else if (sh.t === 'fix') body = sheetFix();
    return `<div class="ovl on"><div class="dim" data-a="close"></div><div class="sheet" role="dialog" aria-modal="true">${body}</div></div>`;
  }
  function rg(path, list, val) { return `<div class="rg">${list.map(o => `<button type="button" class="${String(val) === String(o[0]) ? 'on' : ''}" data-a="sset" data-v="${path}|${o[0]}">${o[1]}<small>${o[2]}</small></button>`).join('')}</div>`; }
  function sheetLeave(sh) {
    const d = sh.d, k = C.LEAVE[d.k] || C.LEAVE.yuga, a = C.D(d.s), b = C.D(d.e), mo = a != null && b != null && b >= a ? C.months(a, b + 86400000) : 0;
    return `<b style="font-size:18px">${sh.y}년 휴직·파견 ${sh.i == null ? '넣기' : '고치기'}</b>
      <div class="sl">종류</div>${rg('k', Object.keys(C.LEAVE).map(x => [x, C.LEAVE[x].n, C.LEAVE[x].s]), d.k)}
      <div class="sl">기간</div><div class="fld2"><label class="fld" style="background:#F6F6F4"><span class="fl2">시작</span><input type="date" data-s="s" value="${esc(d.s)}"></label><label class="fld" style="background:#F6F6F4"><span class="fl2">끝</span><input type="date" data-s="e" value="${esc(d.e)}"></label></div>
      <div class="live" style="background:#F6F6F4;margin-top:14px"><span class="lb">승진 경력에 넣는 기간</span><b>${ymk(mo * k.pro)}${k.pro === 1 ? ' 전부' : k.pro ? ' (절반)' : ''}</b></div>
      <div class="hint">${k.leave ? '장학사 응시 교육경력에서는 빠지고, 명퇴 재직 20년에는 모두 들어가요' : k.jang ? '장학사 응시 교육경력에도 들어가요' : '장학사 응시 교육경력에서는 빠져요'}</div>
      <div class="sbtn">${sh.i != null ? '<button class="btn ghost" data-a="sdel">지우기</button>' : ''}<button class="btn" data-a="ssave">${sh.i == null ? '넣기' : '고치기'}</button></div>`;
  }
  function sheetReg(sh) {
    const el = S.st.lv === 'e', d = sh.d, pts = C.regionPts(d, el), mo = C.regionMonths(d), list = Object.keys(C.REGION).filter(k => !(el && (k === 'meister' || k === 'daemyung'))).map(k => [k, C.REGION[k].n, el ? ({ eup: '월 0.015 (2009. 2.까지 0.018)', myeon: '월 0.018', isl: '월 0.018~0.045', border: '월 0.015, 2014. 2.까지 0.018', gongdan: '월 0.012' }[k] || C.REGION[k].s) : C.REGION[k].s]);
    return `<b style="font-size:18px">근무 기간 ${sh.i == null ? '추가' : '고치기'}</b>
      <div class="sl">근무 기간</div><div class="fld2"><label class="fld" style="background:#F6F6F4"><span class="fl2">시작 (년-월)</span><input type="month" data-s="s" value="${esc(d.s)}" placeholder="2014-03"></label><label class="fld" style="background:#F6F6F4"><span class="fl2">끝 (년-월)</span><input type="month" data-s="e" value="${esc(d.e)}" placeholder="2018-02"></label></div>
      <div class="sl">지역</div>${rg('k', list, d.k)}
      ${d.k === 'isl' ? `<div class="sl">도서·벽지 급지</div>${seg('g', (el ? [['ga', '가 0.045'], ['na', '나 0.036'], ['da', '다 0.027'], ['ra', '라 0.018']] : [['ga', '가 0.045'], ['na', '나 0.039'], ['da', '다 0.033'], ['ra', '라 0.027']]), d.g || 'ga', 'sm sset')}` : ''}
      <div class="live" style="background:#F6F6F4;margin-top:14px"><span class="lb">${mo}개월이라</span><b>+${n2(pts)}점</b></div>
      <div class="hint">${el ? '지역 가산점은 모두 합쳐 2점까지예요.' : '지역·마이스터고 가산점은 모두 합쳐 1.50점까지예요.'} 휴직·파견 달은 빼고, 같은 달에 겹치면 유리한 하나만 쳐요.</div>
      <div class="sbtn">${sh.i != null ? '<button class="btn ghost" data-a="sdel">지우기</button>' : ''}<button class="btn" data-a="ssave">${sh.i == null ? '추가하기' : '고치기'}</button></div>`;
  }
  function sheetRes(sh) {
    const d = sh.d, sy = C.schoolYear(C.today()), yrs = []; for (let y = sy; y >= sy - 30; y--) yrs.push([y, y + '']);
    const t = d.t;
    let body = `<div class="sl">종류</div>${seg('t', [['c', '연구대회'], ['d', '학위']].concat(S.st.sido === 'se' && S.st.lv === 'e' ? [['t', '연구교사']] : []).concat([['aw', '표창·위촉']]), t, 'sset')}`;
    if (t === 't') body += `<div class="sl">연구교사 등급</div>${seg('g', [[1, '1등급'], [2, '2등급'], [3, '3등급']], d.g, 'sset')}
      <div class="sl">함께 쓴 사람 (나 포함)</div><div class="stp"><button type="button" data-a="sstep" data-v="-1">−</button><b>${d.p || 1}</b><button type="button" data-a="sstep" data-v="1">+</button><span style="font-size:13px;color:#5E5E5E">2명 70%, 3명 50%, 4명 이상 30%</span></div><div class="hint" style="margin-top:8px">수업방법개선연구교사와 서울시교육청 지정 연구교사만 서울 초등 장학사 가산점이에요.</div>`;
    else
    if (t === 'c') body += `<div class="sl">학년도</div><div class="fld" style="background:#F6F6F4">${sel('y', yrs, d.y, 'data-s="y"')}</div>
      <div class="sl">규모</div>${seg('sc', [['nat', '전국'], ['reg', '시·도']], d.sc, 'sset')}
      <div class="sl">등급</div>${seg('g', [[1, '1등급'], [2, '2등급'], [3, '3등급']], d.g, 'sset')}
      <div class="sl">함께 쓴 사람 (나 포함)</div><div class="stp"><button type="button" data-a="sstep" data-v="-1">−</button><b>${d.p || 1}</b><button type="button" data-a="sstep" data-v="1">+</button><span style="font-size:13px;color:#5E5E5E">2명 70%, 3명 50%, 4명 이상 30%</span></div>`;
    else if (t === 'd') body += `<div class="sl">학위</div>${seg('lv', [['ms', '석사'], ['phd', '박사']], d.lv, 'sset')}<div class="sl">전공</div>${seg('rel', [[1, '직무 관련'], [0, '그 밖']], d.rel ? 1 : 0, 'sset')}<div class="hint" style="margin-top:8px">학위는 가장 높은 하나만 반영돼요.</div>`;
    else body += `<div class="sl">학년도</div><div class="fld" style="background:#F6F6F4">${sel('y', yrs, d.y, 'data-s="y"')}</div><div class="sl">구분</div>${seg('k', [['p', '표창'], ['w', '위촉']], d.k, 'sset')}<div class="sl">주는 곳</div>${seg('lv', [['gov', '교육감 이상'], ['jang', '교육장']], d.lv, 'sset')}<div class="hint" style="margin-top:8px">${S.st.sido === 'se' ? '경기 장학사 서류점수에만 쓰는 항목이라 서울 계산에는 들어가지 않아요.' : '장학사 서류점수에만 들어가요. 교육감 이상 0.4점, 교육장 0.2점, 학년도마다 1건.'}</div>`;
    return `<b style="font-size:18px">입상·학위·표창 ${sh.i == null ? '추가' : '고치기'}</b>${body}
      <div class="sbtn">${sh.i != null ? '<button class="btn ghost" data-a="sdel">지우기</button>' : ''}<button class="btn" data-a="ssave">${sh.i == null ? '추가하기' : '고치기'}</button></div>`;
  }
  function doc(k, art) {
    const d = (CFG.DOCS || []).find(x => x.k === k); if (!d) return '';
    return `<div class="src" style="display:flex;align-items:center;gap:10px"><div style="flex:1"><b>${esc(d.n)}</b>${art ? ' ' + art : ''}<br><span>${esc(d.s)}</span></div>${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener" style="font-size:14px;font-weight:800;white-space:nowrap">원문 ›</a>` : '<span style="font-size:12.5px;white-space:nowrap">교육청 게시</span>'}</div>`;
  }
  function li(a, b, c) { return `<div class="li">${a}${b ? `<span>${b}</span>` : ''}<b>${c}</b></div>`; }
  function sheetBasis(sh) {
    const st = S.st, p = C.proScore(st), j = C.jangScore(st), E = C.evalDate(); let h = '', src = '';
    if (sh.k === 'career') {
      h = `<b style="font-size:19px">경력평정 ${n2(p.career.v)} / 70</b><div class="sl">계산</div>` + li('기본경력 15년', '월 0.3555', n2(p.career.base)) + li('초과경력 5년까지', '월 0.1', '+' + n2(p.career.extra)) + li('인정 경력', '휴직 반영', ymk(p.career.ga + p.career.na)) + li('기준일', '학년도 끝', dk(E));
      src = doc('law', '제9조~제12조') + (st.sido === 'se' ? '' : doc(st.lv === 'e' ? 'ge' : 'gm', '경력평정'));
    } else if (sh.k === 'ys') {
      h = `<b style="font-size:19px">연수 성적 ${n2(p.ys.part + p.res)} / 30</b><div class="sl">계산</div>` + li('1정 자격연수', '9점 만점', p.ys.q1 == null ? '모름' : n2(p.ys.q1)) + li('직무연수', '18점 만점', p.ys.jm == null ? '모름' : n2(p.ys.jm)) + li('연구실적', '3점 만점', n2(p.res)) +
        `<div class="hint" style="margin-top:6px">1정은 교감 자격연수 대상자 명부 기준, 9 − (100 − 성적) × 0.025예요. 직무연수는 가장 좋은 1개를 환산(95 초과 100, 90 초과 95, 85 초과 90, 그 밖 85)해 6점에 곱하고, 나머지는 1개에 6점씩이에요.</div>`;
      src = doc('law', '제32조~제37조') + (st.sido === 'se' ? '' : doc(st.lv === 'e' ? 'ge' : 'gm', '연수성적'));
    } else if (sh.k === 'common') {
      const c = p.common; h = `<b style="font-size:19px">공통가산점 ${n2(c.v)} / 3.5</b><div class="sl">계산</div>` + li('학교폭력 예방', '1점까지', n2(c.hak)) + li('연수 이수 학점', '1점까지', n2(c.cr)) + li('교육부 연구학교', '월 0.018', n2(c.rs)) + li('재외 한국학교', '0.5점까지', n2(c.ab));
      src = doc('law', '제41조') + (st.sido === 'se' ? doc('sa', '제4조') : doc(st.lv === 'e' ? 'ge' : 'gm', '가산점'));
    } else if (sh.k === 'sel' && st.sido === 'se') {
      const s = p.sel; h = `<b style="font-size:19px">선택가산점 ${n2(s.v)} / ${s.cap}</b><div class="sl">계산</div>` + li('보직교사', ymk(s.boM) + ', 월 0.021', n2(s.bo)) + li('담임', st.lv === 'e' ? '중등만' : ymk(s.damM) + ', 월 0.006', n2(s.dam)) + li('담임·보직 합', '3점까지', n2(s.bd)) + li('교육감 지정 학교·유공', '월 0.01', n2(s.rs)) + li('장학사·연구사', '월 0.021', n2(s.js)) +
        `<div class="hint" style="margin-top:6px">같은 학기에 담임과 보직을 함께 했으면 하나만 쳐요. 담임은 2009. 3. 1. 이후 경력만, 2014. 2. 28.까지는 월 0.005점이에요.${st.lv === 'e' ? ' 초등은 보직 2점을 채운 뒤 2022. 3. 1. 이후 보직 경력을 월 0.01점(0.48점까지)으로 더 쳐요.' : ''} 서울은 근무 지역 가산점이 없어요.</div>`;
      src = doc('sa', '제5조·제6조');
    } else if (sh.k === 'sel' && st.lv === 'e') {
      const s = p.sel; h = `<b style="font-size:19px">선택가산점 ${n2(s.v)} / ${s.cap}</b><div class="sl">계산</div>` + li('보직교사', ymk(s.boM) + ', 월 0.027', n2(s.bo)) + li('보직 초과', ymk(s.exM) + ', 월 0.021', n2(s.ex)) + li('담임', ymk(s.damM) + ', 월 0.009', n2(s.dam)) + li('근무 지역', '2점까지', n2(s.reg)) + li('교육감·교육장 연구학교', '', n2(s.rs)) +
        '<div class="hint" style="margin-top:6px">보직 2점을 채운 뒤 보직과 담임은 2020. 3. 1. 이후 경력만 더 쳐요. 둘을 합쳐 3점까지예요. 돌봄교실, 영재, 청소년단체 같은 항목은 아직 계산하지 않아요.</div>';
      src = doc('ge', '선택가산점');
    } else if (sh.k === 'sel') {
      const s = p.sel; h = `<b style="font-size:19px">선택가산점 ${n2(s.v)} / ${s.cap}</b><div class="sl">계산</div>` + li('보직교사', ymk(s.boM) + ', 월 0.027', n2(s.bo)) + li('담임', ymk(s.damM) + ', 월 0.021', n2(s.dam)) + li('근무 지역', '1.50점까지', n2(s.reg)) + li('교육감·교육장 연구학교', '', n2(s.rs)) +
        (st.lv === 'e' ? '<div class="hint" style="margin-top:6px">초등은 상한 8점으로 계산하지만, 항목 점수는 중등 요령 기준이에요. 학교 승진 담당 선생님 계산과 다를 수 있어요.</div>' : '');
      src = doc(st.lv === 'e' ? 'ge' : 'gm', '선택가산점');
    } else if (sh.k === 'jc') {
      const c = j.career; h = `<b style="font-size:19px">장학사 경력 가산 ${n2(c.v)} / 15</b><div class="sl">계산</div>` + li('보직', '응시 조건 3년 빼고, 7점까지', c.bo) + li('담임', '7점까지', c.dam) + li('총괄 보직', '교무·연구·생활인권 등, 1년 0.2점', n2(c.ch)) + '<div class="hint" style="margin-top:6px">학년도마다 6개월 이상이면 1년이에요. 같은 해 담임과 보직은 하나만 쳐요. 담임과 보직을 합쳐 12점까지예요.</div>';
      src = doc('g36', '제10조');
    } else if (sh.k === 'jr') {
      h = `<b style="font-size:19px">장학사 연구실적 ${n2(j.res)} / 2</b><div class="hint" style="margin-top:10px">연구대회 입상은 등급과 상관없이 전국 1.00점, 시·도 0.50점이에요. 학위는 박사 직무 관련 1.00, 그 밖 0.50, 석사 직무 관련 0.50, 그 밖 0.25점 중 높은 하나예요.</div>`;
      src = doc('g36', '제11조');
    } else if (sh.k === 'ja') {
      h = `<b style="font-size:19px">포상·위촉 ${n2(j.aw)} / 3</b><div class="hint" style="margin-top:10px">교육감 이상 표창 0.4점, 교육장 0.2점(합 2점까지), 위촉도 같은 방식(합 2점까지)이에요. 표창과 위촉을 합쳐 학년도마다 1건만 쳐요.</div>`;
      src = doc('g36', '제12조·제13조, 중복 제14조');
    } else if (sh.k === 'sjb' && j.elem) {
      const c = j.career; h = `<b style="font-size:19px">보직교사 가산 ${n2(c.v)} / 3.5</b><div class="sl">계산</div>` + li('보직교사', ymk(c.boM) + ', 월 0.0417', n2(c.bo)) + '<div class="hint" style="margin-top:6px">1년 0.5점이고 15일 이상이면 1개월로 쳐요. 3.5점까지예요. 초등은 담임 가산점이 없어요.</div>';
      src = doc('sje', '라. 가산점');
    } else if (sh.k === 'sjs' && j.elem) {
      h = `<b style="font-size:19px">학위·연구교사 가산 ${n2(j.res)} / 5</b><div class="sl">계산</div>` + li('학위', '박사 3, 석사 1.5', n2(j.deg)) + li('연구교사', '1등급 1, 2등급 0.75, 3등급 0.5', n2(j.teach)) + '<div class="hint" style="margin-top:6px">학위는 임용 뒤 받은 것만, 1정 자격에 쓴 석사는 빼요. 수업방법개선연구교사와 서울시교육청 지정 연구교사만 인정하고, 공동연구는 2명 7할, 3명 5할, 4명 이상 3할이에요. 둘을 합쳐 5점까지예요.</div>';
      src = doc('sje', '라. 가산점');
    } else if (sh.k === 'sjd') {
      h = `<b style="font-size:19px">교육청 파견 가산 ${n2(j.disp)} / 1.5</b><div class="sl">계산</div>` + li('학교 밖 서울시교육청·산하기관 파견', ymk(j.dispM) + ', 월 0.0417', n2(j.disp)) + '<div class="hint" style="margin-top:6px">휴직 칸의 교육청 파견 기간으로 계산해요. 1.5점까지예요.</div>';
      src = doc('sje', '라. 가산점');
    } else if (sh.k === 'sjb') {
      const c = j.career; h = `<b style="font-size:19px">담임·보직 가산 ${n2(c.v)} / 9</b><div class="sl">계산</div>` + li('보직교사', ymk(c.boM) + ', 월 0.1', n2(c.bo)) + li('담임·기획업무', ymk(c.damM) + ', 월 0.05', n2(c.dam)) + '<div class="hint" style="margin-top:6px">보직은 6점, 담임·기획업무는 3점(5년)까지예요. 같은 기간은 하나만 쳐요. 기획업무 담당교사 경력은 담임 칸에 넣어 주세요.</div>';
      src = doc('sj', '7. 가산점');
    } else if (sh.k === 'sjs') {
      h = `<b style="font-size:19px">학위·파견 가산 ${n2(j.res)} / 2</b><div class="sl">계산</div>` + li('학위', '박사 2, 석사 1', n2(j.deg)) + li('교육청·교육지원청 파견', ymk(j.dispM) + ', 월 0.03', n2(j.disp)) + '<div class="hint" style="margin-top:6px">둘 중 유리한 하나만 쳐요. 학위는 임용 뒤 받은 것만, 파견은 1.8점까지예요. 파견은 휴직 칸의 교육청 파견 기간으로 계산해요.</div>';
      src = doc('sj', '7. 가산점');
    } else if (sh.k === 'sjp') {
      h = `<b style="font-size:19px">응시 횟수 감점 −${n2(j.pen)}</b><div class="hint" style="margin-top:10px">2000년 이후 서울 교육전문직원 선발에 4번 이상 응시하면 (응시 횟수 − 3) × ${j.elem ? '1.0' : '1.5'}점을 빼요. 가산점보다 많이 빼지는 않아요. 서류 전형을 통과해 1차 시험 대상이 된 해만 1번으로 세요.</div>`;
      src = doc(j.elem ? 'sje' : 'sj', '7. 감점');
    }
    return h + `<div class="sl">근거</div>${src}<button class="btn" style="margin-top:14px;width:100%" data-a="close">닫기</button>`;
  }
  // 어느 단계를 고칠지 골라서 바로 가요
  function sheetFix() {
    const T = ['목표, 시·도, 학교급, 날짜', '경력에 더할 것', '근무성적·다면평가', '담임·보직 경력', '연수 성적', '공통가산점', '근무 지역', '연구실적·포상'];
    return `<b style="font-size:19px">입력 수정하기</b><div class="hint" style="margin-top:4px">고칠 단계를 골라 주세요. 시·도와 학교급은 1번이에요.</div><div style="margin-top:8px">${T.map((t, i) => `<button class="li lib" data-a="go" data-v="in/${i + 1}">${i + 1}. ${t}<b>›</b></button>`).join('')}</div>
      <button class="btn" style="margin-top:12px;width:100%" data-a="close">닫기</button>
      <button type="button" class="lk" data-a="wipe" style="display:block;margin:14px auto 0;font-size:12.5px;color:#8A8A86;text-decoration:underline;background:none;border:0;padding:6px">이 기기에서 내 기록 지우기</button>`;
  }
  // 원문만으로 정하지 못했거나 아직 반영하지 않은 곳(화면에 확인된 것처럼 보이지 않게 따로 적어요)
  function interpList() {
    const st = S.st, se = st.sido === 'se', e = st.lv === 'e', L = [];
    if (se) {
      L.push('서울 평정업무 처리요령 최신판은 구하지 못해, 승진가산점 평정 규정으로만 계산했어요.');
      if (e) L.push('연구교사 공동연구 비율은 공고의 비율을 그대로 적용했어요. 보직 3년에서 파견 기간 인정과 15일 기준은 반영하지 않았어요.');
    } else {
      L.push('접경·공단 근무 중 일부 시기는 입력만으로 점수 구간을 가를 수 없어 한쪽으로 정해 계산했어요.');
      L.push('장학사 연구대회 공동 입상은 인원 비율을 적용했어요.');
      L.push('전형기준 제5조의 파견 호수별 응시 제한은 반영하지 않았어요.');
      if (e) L.push('초등의 돌봄교실, 영재, 청소년단체 같은 가산점은 입력칸이 없어 빠져요. 보직 초과 달은 시간순으로 정했어요.');
    }
    L.push('응시 조건은 오늘 기준, 점수는 학년도 끝 기준으로 봐요.');
    return L;
  }
  function sheetDocs() {
    return `<b style="font-size:19px">계산에 쓴 기준 문서</b><div style="margin-top:10px">${(CFG.DOCS || []).filter(d => (!d.sido || d.sido === (S.st.sido === 'se' ? 'se' : 'gg')) && !(S.st.sido !== 'se' && (d.k === 'gm' || d.k === 'ge') && d.k !== (S.st.lv === 'e' ? 'ge' : 'gm')) && !(S.st.sido === 'se' && (d.k === 'sj' || d.k === 'sje') && d.k !== (S.st.lv === 'e' ? 'sje' : 'sj'))).map(d => doc(d.k)).join('')}</div>
      <div class="sl">해석해서 계산했거나 빠진 곳</div><div class="hint" style="margin-top:4px">${interpList().map(esc).join('<br>')}</div>
      <div class="hint" style="margin-top:10px">${S.st.sido === 'se' ? '서울 문서는 서울특별시교육청 누리집 공지사항에 있어요.' : '경기도교육청 문서는 교육청 누리집과 학교 공문으로 게시돼요.'} 기준이 바뀌면 계산도 바꿔 둡니다.</div>
      <button class="btn" style="margin-top:12px;width:100%" data-a="close">닫기</button>`;
  }

  // ---------- 내 목표 ----------
  function dday(t) { return Math.round((t - C.today()) / 86400000); }
  function dates() {
    const sy = C.schoolYear(C.today()), e = C.syEnd(sy), m = Date.UTC(sy + 1, 2, 31);
    return [['D-' + dday(e), '근평·경력 기준일', dk(e)], ['D-' + dday(m), '승진 명부 기준일', dk(m)], ['4월', (S.st.sido === 'se' ? '서울' : '경기') + ' 장학사 공고', '예정'], ['5월', '명퇴 신청', '5월, 11월']];
  }
  function todo() {
    const st = S.st, p = C.proScore(st), j = C.jangScore(st), out = [], jang = st.goal === 'jang';
    if (jang && j.se) {
      if (j.elem) {
        if (j.career.v < 3.5) out.push(['보직교사 1년', '월 0.0417점, 3.5점까지', C.r3(Math.min(0.5, 3.5 - j.career.v))]);
        if (j.res < 1.5) out.push(['석사 학위 (임용 뒤)', '학위와 연구교사 합쳐 5점까지', C.r3(1.5 - j.deg)]);
        return out;
      }
      if (j.career.bo < 6) out.push(['보직교사 1년', '월 0.1점, 6점까지', C.r3(Math.min(1.2, 6 - j.career.bo))]);
      if (j.career.dam < 3) out.push(['담임이나 기획업무 1년', '월 0.05점, 3점까지', C.r3(Math.min(0.6, 3 - j.career.dam))]);
      if (j.res < 1) out.push(['석사 학위 (임용 뒤)', '학위·파견 중 하나만', C.r3(1 - j.res)]);
    } else if (jang) {
      if (j.aw < 3) out.push(['교육감 표창이나 위촉 1건', '한 해 1건만 쳐요, ' + n2(j.aw) + '에서 ' + n2(Math.min(3, j.aw + 0.4)) + '으로', C.r3(Math.min(3, j.aw + 0.4) - j.aw)]);
      if (j.res < 2) out.push(['시·도 연구대회 입상 1회', '등급과 상관없이 0.5점', C.r3(Math.min(2, j.res + 0.5) - j.res), 1]);
      if (j.career.ch < 1) out.push(['총괄 보직 1년', '경력 ' + n2(j.career.v) + '에서 ' + n2(Math.min(15, j.career.v + 0.2)) + '으로', 0.2]);
      if (j.career.main < 12) out.push(['담임이나 보직 1년 더', '담임·보직 합쳐 12점까지', 1]);
    } else {
      if (p.res < 3) out.push(['시·도 연구대회 1등급', '연구실적 ' + n2(p.res) + '에서 ' + n2(Math.min(3, p.res + 1)) + '으로', C.r3(Math.min(3, p.res + 1) - p.res), 1]);
      if (p.sel.se) {
        const room = 3 - p.sel.bd;
        if (p.sel.bo < 2 && room > 0) out.push(['보직교사 1년', '월 0.021점', C.r3(Math.min(2 - p.sel.bo, 0.252, room))]);
        if (st.lv !== 'e' && p.sel.dam < 1 && room > 0) out.push(['담임 1년', '월 0.006점', C.r3(Math.min(1 - p.sel.dam, 0.072, room))]);
      } else {
      if (p.sel.bo < 2) out.push(['보직교사 1년', '월 0.027점', C.r3(Math.min(2 - p.sel.bo, 0.324))]);
      if (p.sel.dam < 3) out.push(['담임 1년', '월 0.021점', C.r3(Math.min(3 - p.sel.dam, 0.252))]);
      }
      if (p.common.hak < 1) out.push(['학교폭력 예방 실적', '1년에 0.1점', 0.1]);
      if (p.common.cr < 1) out.push(['직무연수 4학점', '한 해 0.08점까지', C.r3(Math.min(0.08, 1 - p.common.cr))]);
    }
    return out.filter(x => x[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 3);
  }
  // 입력을 끝내지 않고 나온 선생님에게는 점수 대신 기준과 배점을 보여 줘요
  function vPeek(k) {
    const st = S.st, se = st.sido === 'se', e = st.lv === 'e', cap = C.selectPts(st).cap;
    const rows = k === 'pro' ? (se ? [['경력평정', 70], ['연수성적', 30], ['공통 가산점', 3.5], ['선택 가산점', cap]] : [['경력평정', 70], ['연수성적', 30], ['공통 가산점', 3.5], ['선택 가산점', cap]])
      : k === 'jang' ? (se ? (e ? [['보직교사', 3.5], ['학위·연구교사', 5], ['교육청 파견', 1.5]] : [['담임·보직', 9], ['학위·파견', 2]]) : [['경력 가산', 15], ['연구실적', 2], ['포상·위촉', 3]]) : [];
    const sum = rows.reduce((a, r) => a + r[1], 0), title = { pro: '교감 승진 점수 기준', jang: '장학사 서류 점수 기준', ret: '명예퇴직·정년' }[k];
    let body;
    if (k === 'home') body = `<div class="card hero s3"><div class="lb">입력 없이 둘러보는 중이에요</div><div style="display:grid;gap:8px;margin-top:12px"><a class="li lib" href="#/pro">교감 점수 기준<b>›</b></a><a class="li lib" href="#/jang">장학사 서류 점수 기준<b>›</b></a><a class="li lib" href="#/ret">명퇴·정년 안내<b>›</b></a></div></div>`;
    else if (k === 'ret') body = `<div class="card hero s3"><div class="lb">${title}</div><div style="margin-top:10px;line-height:1.7">명퇴는 재직 20년을 채우고 정년까지 1년 넘게 남았을 때 신청할 수 있어요. 시기별 수당은 생년월, 임용일, 호봉을 넣으면 계산해요.</div>${disc('ret')}</div>`;
    else body = `<div class="card hero s3"><div class="lb">${title}</div><div style="margin-top:8px">${rows.map(r => li(r[0], '', '만점 ' + n2(r[1]))).join('')}</div><div class="hint" style="margin-top:8px">합계 ${n2(sum)}점${k === 'pro' ? ', 근무성적평정은 따로 더해져요' : ''}</div>${disc(k)}</div>`;
    return `<main id="peek"><div class="note" style="padding:0 4px 10px">입력하기 전이라 내 점수는 보여 드리지 않아요.</div>${body}<button class="btn" style="margin-top:14px;width:100%" data-a="resume">이어서 입력하기</button></main>`;
  }
  function vHome() {
    const st = S.st, ck = C.clockOf(st), pc = innerWidth >= 900, now = C.today();
    if (!ck) return `<main id="home"><div class="card hero s3"><div class="lb">생년월과 첫 임용일을 먼저 넣어 주세요</div><button class="btn" style="margin-top:12px" data-a="go" data-v="in/1">넣으러 가기</button></div></main>`;
    const t = C.clockText(ck.f), tm = ck.mtOk ? C.clockText(ck.fmt) : null;
    const toMt = ck.mt != null ? C.months(now, ck.mt + 86400000) : 0, toRet = C.months(now, ck.retire + 86400000);
    const served = C.months(ck.hire, now + 86400000);
    let goal = '';
    if (st.goal === 'jang') {
      const j = C.jangScore(st), cmp = jangCompare();
      const jm = j.max, jn = j.se ? '서울 장학사 가산점' : '경기 장학사 서류점수';
      goal = `<div id="ring">${ring(j.total / jm, pc ? 168 : 128, Math.round(j.total / jm * 100) + '%', n2(j.total) + ' / ' + jm + '점')}</div><div><div class="cap">${jn}</div><h2>${n2(jm - j.total)}점 남았어요</h2>
        <p>${!j.elig.ok ? `응시 조건 <b>${j.elig.n} / ${j.elig.items.length}</b> 충족` : cmp && cmp.ok ? `${S.ui.gOnly ? '같은 목표 ' : ''}${cmp.n}명 중 <b>${cmp.pct <= 50 ? '상위 ' + cmp.pct + '%' : cmp.rank + '등'}</b><br>평균보다 <b>${n2(Math.abs(j.total - cmp.avg))}점</b> ${j.total >= cmp.avg ? '높아요' : '낮아요'}` : cmp ? `같은 목표 선생님이 ${cmp.n}명이에요. 30명이 되면 비교해 드려요` : ''}</p></div>`;
    } else if (st.goal === 'pro') {
      const p = C.proScore(st), cmp = proCompare(false);
      goal = `<div id="ring">${ring(p.total / p.max, pc ? 168 : 128, Math.round(p.total / p.max * 100) + '%', n2(p.total) + ' / ' + p.max + '점')}</div><div><div class="cap">교감 승진 점수 (근평 미포함)</div><h2>${n2(p.max - p.total)}점 남았어요</h2>
        <p>${cmp && cmp.ok ? `${cmp.name} 임용 ${cmp.n}명 중 <b>${cmp.pct <= 50 ? '상위 ' + cmp.pct + '%' : cmp.rank + '등'}</b><br>평균보다 <b>${n2(Math.abs(cmp.me - cmp.avg))}점</b> ${cmp.me >= cmp.avg ? '높아요' : '낮아요'}` : cmp ? `같은 묶음 선생님이 ${cmp.n}명이에요. 30명이 되면 비교해 드려요` : ''}</p></div>`;
    } else {
      goal = `<div id="ring">${ring(Math.min(1, served / 240), pc ? 168 : 128, Math.round(Math.min(1, served / 240) * 100) + '%', '재직 20년 중')}</div><div><div class="cap">${st.goal === 'ret' ? '명예퇴직' : '교사로 쭉'}</div><h2>${ck.mtOk ? (toMt > 0 ? '명퇴 가능까지 ' + ymk(toMt) : '지금 명퇴 신청할 수 있어요') : '정년까지 ' + ymk(toRet)}</h2><p>재직 <b>${ymk(served)}</b>, 정년 <b>${dk(ck.retire)}</b></p></div>`;
    }
    const td = todo();
    return `<main id="home">${demoBand()}
      <div class="card mo hero"><div style="display:flex;align-items:center;gap:12px"><div><div class="cap" style="font-size:13px">내 교직 시계</div><div style="font-size:13px;color:#3F3F3F;margin-top:2px">${tm ? '명퇴 가능 ' + tm.full : '정년 밤 12:00'}</div></div>${digital(ck, 'sm')}</div></div>
      <div class="card goal s2"><div class="row" style="gap:18px">${goal}</div>${disc('home')}</div>
      <div class="card pc hero" style="grid-row:span 2"><div class="lb">내 교직 시계</div><div class="cap" style="font-size:13px;font-weight:500">임용부터 정년까지를 하루로 보면</div><div style="margin-top:10px">${digital(ck)}</div><div style="margin-top:12px;display:flex;justify-content:center">${clockSvg(190, ck.f, tm ? ck.fmt : null)}</div>
        <div class="li" style="margin-top:6px;border-top:1px solid var(--line);padding-top:12px">명퇴 가능<span>재직 20년</span><b>${tm ? tm.full : '어려워요'}</b></div><div class="li">정년<span>만 62세</span><b>밤 12:00</b></div></div>
      <div class="stats s2">
        <div class="stat"><i>명퇴 가능까지</i><b>${!ck.mtOk ? '-' : toMt > 0 ? ymHtml(toMt) : '지금'}</b><div class="pb"><s style="width:${Math.min(100, served / 240 * 100)}%"></s></div><i>${ck.mtOk ? dk(ck.mt) + '부터' : '정년 1년 전까지 재직 20년이 필요해요'}</i></div>
        <div class="stat"><i>정년까지</i><b>${ymHtml(toRet)}</b><div class="pb"><s style="width:${Math.round(ck.f * 100)}%"></s></div><i>${dk(ck.retire)}</i></div></div>
      ${td.length ? `<div class="card s2 todo"><div class="lbr"><div class="lb">올해 채울 수 있는 점수</div></div>${td.map(x => `<div class="td"><div><b>${x[0]}</b><span>${x[1]}${x[3] ? ` <a class="go" href="${esc(CFG.LAB)}" target="_blank" rel="noopener">수업연구소 ›</a>` : ''}</span></div><em>+${n2(x[2])}</em></div>`).join('')}</div>` : ''}
      <div class="dd mo">${dates().map(d => `<span><b>${d[0]}</b>${d[1]}</span>`).join('')}</div>
      <div class="card pc"><div class="lb">다가오는 날짜</div>${dates().map((d, i) => `<div class="li"${i ? '' : ' style="margin-top:8px"'}><b class="dday">${d[0]}</b>${d[1]}<span>${d[2]}</span></div>`).join('')}</div>
      <button type="button" class="card li lib" data-a="sheet" data-v="fix" style="width:100%;margin-top:10px;text-align:left">입력 수정하기<b>›</b></button>
    </main>`;
  }
  // 화면마다 점수가 기대는 문서(원문으로 확인한 이름만)를 한 줄로 보여줘요
  function discBasis(scope) {
    const st = S.st, se = st.sido === 'se', sc = scope === 'home' ? (st.goal || 'pro') : scope;
    if (sc === 'ret') return '국가공무원 명예퇴직수당 등 지급 규정, 공무원보수규정 별표 11';
    if (sc === 'jang') return se ? (st.lv === 'e' ? '서울 초등 전형 시행 계획(공고 제2026-188호) Ⅴ 응시 자격, 라 가산점' : '서울 중등 전형 시행 계획(2026. 4. 9.) 5 응시 자격, 7 가산점') : '경기 제36차 전형기준 제4조·제5조(응시), 제9조~제14조(점수)';
    return se ? '교육공무원 승진규정, 서울 승진가산점 평정 규정(공고 제2025-29호)' : '교육공무원 승진규정, 경기 평정업무처리요령(' + (st.lv === 'e' ? '초등' : '중등') + ', 2026. 2. 28.)';
  }
  function disc(scope) { return `<div class="disc"><button class="lk bs" data-a="sheet" data-v="docs"><b>근거</b> ${discBasis(scope || 'pro')} ›</button><br>참고용 계산이라 실제와 다를 수 있어요.</div>`; }
  function ymHtml(m) { const o = C.ym(m); return (o.y ? o.y + '<small>년</small> ' : '') + o.m + '<small>개월</small>'; }

  // ---------- 교감 ----------
  function vPro() {
    const st = S.st, p = C.proScore(st), gpOn = S.ui.gp && p.gp.v != null, cmp = proCompare(gpOn), pc = innerWidth >= 900;
    const total = gpOn ? p.totalGp : p.total, max = gpOn ? C.r3(p.max + 100) : p.max, PM = p.max, ysPart = p.ys.part + p.res, bonus = p.common.v + p.sel.v;
    const rows = [
      { k: 'career', n: '경력', v: p.career.v, m: 70, a: cmp && cmp.ok ? cmp.a.c : null },
      { k: 'ys', n: '연수 성적', v: ysPart, m: 30, a: cmp && cmp.ok && cmp.ysOk ? cmp.a.ys : null, unk: p.ys.v == null },
      { k: 'common', n: '공통가산', v: p.common.v, m: 3.5, a: cmp && cmp.ok ? cmp.a.cm : null },
      { k: 'sel', n: '선택가산', v: p.sel.v, m: p.sel.cap, a: cmp && cmp.ok ? cmp.a.se : null }
    ];
    if (gpOn) rows.unshift({ n: '근평', v: p.gp.v, m: 100 });
    // 지금처럼 쌓으면: 앞으로 5년
    const proj = projection(), cut = cmp && cmp.ok ? cmp.top10 : null, avg = cmp && cmp.ok ? cmp.avg : null;
    let pt = '지금처럼 쌓으면';
    if (cut != null && !gpOn) { const hit = proj.find(x => x.v >= cut); pt = proj[0].v >= cut ? '지금 상위 10%선 위에 있어요' : hit ? hit.y + '년에 상위 10%선을 넘어요' : '5년 안에는 상위 10%선에 못 미쳐요'; }
    return `<main id="pro">${demoBand()}${tabs('pro', 'me')}
      <div class="card hero"><div class="seg sm">${[['0', '근평 미포함'], ['1', '근평 포함']].map(x => `<button type="button" class="${(gpOn ? '1' : '0') === x[0] ? 'on' : ''}" data-a="gp" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
        ${S.ui.gp && p.gp.v == null ? `<div class="alt">근평을 3년 이상 넣으면 근평 포함 점수도 보여요. <button class="lk" data-a="go" data-v="in/3">넣으러 가기 ›</button></div>` : ''}
        <div class="cap" style="margin-top:12px">교감 승진 점수 (${gpOn ? '근평 포함' : '근평 미포함'})</div><div class="big">${n1(total)}<small>/ ${max}</small></div>
        <div style="margin-top:6px"><span class="rk">${cmp && cmp.ok ? `${cmp.n}명 중 <b>${cmp.rank}등</b>${cmp.pct <= 50 ? ', 상위 ' + cmp.pct + '%' : ''}` : cmp ? `비교할 선생님이 ${cmp.n}명이라 아직 순위는 숨겨요` : '비교 숫자를 불러오고 있어요'}</span></div>
        ${p.ys.v == null ? '<div class="alt">연수 성적을 모른다고 해서 연수만 빼고 비교해요.</div>' : ''}
        <div class="comp"><i style="width:${p.career.v / PM * 100}%;background:#100D0D"></i><i style="width:${ysPart / PM * 100}%;background:#8A8A86"></i><i style="width:${bonus / PM * 100}%;background:#FFCF00"></i><i style="flex:1;background:repeating-linear-gradient(45deg,#D6D6D2 0 3px,#fff 3px 6px)"></i></div>
        <div class="compl"><span style="--c:#100D0D">경력</span><span style="--c:#8A8A86">연수</span><span style="--c:#FFCF00">가산점</span><span style="--c:#D6D6D2">남은 ${n1(PM - p.total)}</span></div>${disc('pro')}</div>
      <div class="card s2"><div class="lbr"><div class="lb">항목별 점수</div>${cmp && cmp.ok ? `<div class="lg"><span class="a">파란 선은 ${cmp.name} 임용 평균</span></div>` : ''}</div><div class="bl">${bars(rows)}</div><div class="note pc" style="margin-top:8px;padding:0">항목 이름을 누르면 계산 근거를 볼 수 있어요.</div></div>
      ${gpOn ? '' : `<div class="card s3"><div class="lb">${pt}</div><div class="row" style="margin-top:3px"><div class="cap pc" style="font-size:13px;font-weight:500">올해처럼 담임·보직을 이어 가면</div><div class="lg" style="margin-left:auto"><span>나</span>${avg != null ? '<span class="a">지금 평균</span><span class="y">상위 10%선</span>' : ''}</div></div>${projSvg(proj, avg, cut, pc ? 720 : 360, pc ? 200 : 92, PM)}</div>`}
      ${sheetHtml()}</main>`;
  }
  function projection() {
    const st = S.st, sy = C.schoolYear(C.today()), cur = (st.years || {})[sy] || {}, out = [];
    for (let k = 0; k <= 5; k++) {
      const s2 = JSON.parse(JSON.stringify(st));
      for (let i = 1; i <= k; i++) s2.years[sy + i] = { d: cur.d || 0, b: cur.b || 0, c: cur.c || 0 };
      s2.leaves = st.leaves;
      const p = C.proScore(Object.assign(s2, {})), c = C.career(s2, C.syEnd(sy + k));
      out.push({ y: sy + k + 1, v: C.r3(c.v + p.ys.part + p.res + p.common.v + p.sel.v) });
    }
    return out;
  }
  function projSvg(me, avg, cut, W, H, PM) {
    const vals = me.map(x => x.v).concat(avg != null ? [avg] : [], cut != null ? [cut] : []);
    let lo = Math.floor(Math.min(...vals) - 2), hi = Math.min(PM || 111, Math.ceil(Math.max(...vals) + 2)); if (hi - lo < 6) lo = hi - 6;
    const x = i => 40 + i * (W - 70) / 5, y = v => 18 + (hi - v) / (hi - lo) * (H - 46);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin-top:8px">`;
    const step = H < 120 ? Math.max(2, Math.ceil((hi - lo) / 2 / 2) * 2) : (hi - lo) > 12 ? 5 : 2; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) s += `<line x1="30" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#EEEEEE"/><text x="0" y="${y(v) + 4}" font-size="11" fill="#8A8A86">${v}</text>`;
    if (cut != null) s += `<line x1="30" x2="${W}" y1="${y(cut)}" y2="${y(cut)}" stroke="#FFCF00" stroke-width="3" stroke-dasharray="8 5"/>`;
    if (avg != null) s += `<line x1="30" x2="${W}" y1="${y(avg)}" y2="${y(avg)}" stroke="#0B5A9C" stroke-width="2.5" stroke-dasharray="7 5"/>`;
    s += `<polyline points="${me.map((d, i) => x(i) + ',' + y(d.v)).join(' ')}" fill="none" stroke="#100D0D" stroke-width="5" stroke-linejoin="round"/>`;
    me.forEach((d, i) => { s += `<circle cx="${x(i)}" cy="${y(d.v)}" r="${i ? 5 : 7}" fill="${i ? '#100D0D' : '#FFCF00'}" stroke="${i ? '#fff' : '#100D0D'}" stroke-width="2"/>${(W > 500 || i % 2 === 0 || i === 5) ? `<text x="${x(i)}" y="${y(d.v) - 12}" font-size="12.5" font-weight="700" text-anchor="middle" fill="#100D0D">${n1(d.v)}</text>` : ''}<text x="${x(i)}" y="${H - 8}" font-size="12" fill="#5E5E5E" text-anchor="middle">${d.y}.3</text>`; });
    return s + '</svg>';
  }
  function vProSt() {
    const st = S.st, gpOn = S.ui.gp && C.proScore(st).gp.v != null, cmp = proCompare(gpOn), pc = innerWidth >= 900;
    if (!cmp) return `<main id="prost">${tabs('pro', 'st')}<div class="card hero s3">불러오고 있어요…</div></main>`;
    const all = cmp.base;
    const bandRows = C.BANDS.slice().reverse().map(b => { const r = all.filter(x => x[R.band] === b.k), t = r.map(x => proTotal(x, cmp.ysOk, gpOn)); return { n: b.n, cnt: r.length, lo: q(t, 0.1), hi: q(t, 0.9), m: mean(t), mine: C.bandOf(st.hire) === b.k }; });
    const W = pc ? 560 : 340, L = 82, vals = bandRows.filter(b => b.cnt >= 30).flatMap(b => [b.lo, b.hi]).concat([cmp.me]);
    const lo = Math.floor(Math.min(...vals) - 1), hi = Math.ceil(Math.max(...vals) + 1), xs = v => L + (v - lo) / Math.max(1, hi - lo) * (W - L - 14), rh = pc ? 34 : 30, H = 30 + bandRows.length * rh;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin-top:8px">`;
    bandRows.forEach((b, i) => {
      const yy = 22 + i * rh;
      s += `<text x="0" y="${yy + 4}" font-size="12.5" fill="#3F3F3F"${b.mine ? ' font-weight="800"' : ''}>${b.n}</text>`;
      if (b.cnt < 30) s += `<text x="${L}" y="${yy + 4}" font-size="12.5" fill="#8A8A86">${b.k === 4 || b.n.indexOf('2017') === 0 ? '1정 점수 없음, ' : ''}${b.cnt}명이라 숨겨요</text>`;
      else s += `<line x1="${xs(b.lo)}" x2="${xs(b.hi)}" y1="${yy}" y2="${yy}" stroke="#D6D6D2" stroke-width="10" stroke-linecap="round"/><circle cx="${xs(b.m)}" cy="${yy}" r="6.5" fill="#0B5A9C"/><text x="${xs(b.m)}" y="${yy - 11}" font-size="12" font-weight="700" fill="#0B5A9C" text-anchor="middle">${n1(b.m)}</text>`;
      if (b.mine) s += `<circle cx="${xs(cmp.me)}" cy="${yy}" r="7" fill="#FFCF00" stroke="#100D0D" stroke-width="2.5"/>`;
    });
    s += '</svg>';
    const tot = cmp.tot, e = all.filter(r => r[R.lv] === 'e').length;
    return `<main id="prost">${demoBand()}${tabs('pro', 'st')}
      <div class="card hero"><div class="seg sm">${[['0', '근평 미포함'], ['1', '근평 포함']].map(x => `<button type="button" class="${(gpOn ? '1' : '0') === x[0] ? 'on' : ''}" data-a="gp" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>${gseg('교감이 목표인 분만')}
        <div class="cap" style="margin-top:12px">${S.ui.gOnly ? '교감 승진이 목표인' : '점수를 입력한'} ${st.sido === 'se' ? '서울 ' : ''}${st.lv === 'e' ? '초등' : '중등'} 선생님</div><div class="big">${comma(all.length)}<small>명</small></div>
        ${cmp.ok ? `<div class="tri"><div class="a">평균<b>${n1(cmp.avg)}</b></div><div>상위 10%선<b>${n1(cmp.top10)}</b></div><div>나<b>${n1(cmp.me)}</b></div></div><div class="note" style="padding:6px 0 0">${cmp.name} 임용 ${cmp.n}명끼리 비교했어요</div>` : `<div class="alt">비교 묶음이 ${cmp.n}명이에요. 30명이 되면 평균과 순위를 보여 드려요.</div>`}</div>
      <div class="card s2"><div class="lb">임용 연도별 점수</div><div class="cap" style="font-size:13px;font-weight:500">점은 평균, 막대는 가운데 80%</div>${s}</div>
      ${cmp.ok ? `<div class="card s2"><div class="lbr"><div class="lb">점수대별 선생님 수</div><div class="lg"><span>나</span><span class="a">평균</span></div></div>${histSvg(tot, cmp.me, cmp.avg, W, pc ? 170 : 96, Math.floor(Math.min(...tot, cmp.me)), Math.ceil(Math.max(...tot, cmp.me)) + 1, Math.max(1, Math.ceil((Math.max(...tot) - Math.min(...tot)) / 10)))}</div>` : ''}
      <div class="card pc"><div class="lb">학교급</div><div class="note" style="padding:6px 0 0">${S.ui.gOnly ? '교감 목표 선생님 전체' : '점수를 입력한 선생님 전체'}</div><div class="tm4"><div style="background:#100D0D;color:#fff">중등<b>${cmp.all.filter(r => r[R.lv] === 'm').length}</b></div><div style="background:#FFCF00">초등<b>${cmp.all.filter(r => r[R.lv] === 'e').length}</b></div></div></div>
    </main>`;
  }

  // ---------- 장학사 ----------
  // 응시 조건 한 줄: 왼쪽은 조건 이름과 기준, 오른쪽은 지금 값(검정)과 모자란 만큼(빨강) 또는 충족
  function eligRows(items) {
    const st = S.st, nm = { self: '지난해 자율연수휴직' }, nd = { self: '없을 것' };
    return items.map((it, i) => {
      let v, sub;
      if (it.k === 'edu' || it.k === 'gg') { v = ymk(it.have); sub = it.ok ? '충족' : ymk(Math.ceil(it.short - 1e-9)) + ' 더 필요'; }
      else if (it.k === 'bo') { if (st.tt === 'sp') { v = '면제'; sub = '충족'; } else { v = ymk(it.have * 12); sub = it.ok ? '충족' : ymk(Math.ceil(it.short * 12 - 1e-9)) + ' 더 필요'; } }
      else if (it.k === 'self') { v = it.have ? '이력 있음' : '해당 없음'; sub = it.ok ? '충족' : '올해는 응시 불가'; }
      else { v = it.have ? '휴직 중' : '근무 중'; sub = it.ok ? '충족' : '복직 뒤에 응시'; }
      return `<div class="el"${i ? '' : ' style="margin-top:10px;border-top:1px solid var(--line);padding-top:12px"'}><div class="elL"><b>${nm[it.k] || it.n}</b><span>${nd[it.k] || it.need}</span></div><div class="elR"><b>${v}</b><em class="${it.ok ? 'ok' : 'no'}">${sub}</em></div></div>`;
    }).join('');
  }
  function vJang() {
    if (S.st.sido === 'se') return vJangSe();
    const st = S.st, j = C.jangScore(st), el = j.elig, cmp = jangCompare(), pc = innerWidth >= 900;
    const rowsJ = [{ k: 'jc', n: '경력 가산', v: j.career.v, m: 15, a: cmp && cmp.ok ? cmp.a.jc : null }, { k: 'jr', n: '연구실적', v: j.res, m: 2, a: cmp && cmp.ok ? cmp.a.jr : null }, { k: 'ja', n: '포상·위촉', v: j.aw, m: 3, a: cmp && cmp.ok ? cmp.a.ja : null }];
    if (!el) return `<main id="jang">${tabs('jang', 'me')}<div class="card hero s3">첫 임용일을 먼저 넣어 주세요.</div></main>`;
    const itemTxt = it => it.k === 'edu' || it.k === 'gg' ? ymk(it.have) : it.k === 'bo' ? (st.tt === 'sp' ? '면제' : ymk(it.have * 12) + (it.ok ? '' : ', ' + ymk(it.short * 12) + ' 더')) : (it.k === 'self' ? (it.have ? '이력 있음' : '해당 없음') : it.have ? '휴직 중' : '근무 중');
    if (!el.ok) {
      const add = [];
      if (j.aw < 3) add.push(['교육감 표창이나 위촉 1건', '포상', '+' + n2(Math.min(3, j.aw + 0.4) - j.aw)]);
      if (j.res < 2) add.push(['시·도 연구대회 입상', '연구실적', '+' + n2(Math.min(2, j.res + 0.5) - j.res)]);
      return `<main id="jangx">${demoBand()}${tabs('jang', 'me')}
        <div class="card hero"><div class="cap">경기 장학사 응시 조건</div><div class="big">${el.n}<small>/ ${el.items.length} 충족</small></div>
          ${eligRows(el.items)}
          <div class="alt">${!el.items[3].ok ? '복직한 뒤에 응시할 수 있어요' : !el.items[4].ok ? '자율연수휴직을 한 다음 해에는 응시할 수 없어요. 그다음 해 전형부터 가능해요' : `<b>${dk(el.when)}</b>이 지나면 응시할 수 있어요`}</div>${disc('jang')}</div>
        <div class="card s2"><div class="lb">서류점수는 미리 볼 수 있어요</div><div class="big" style="font-size:44px;margin-top:6px">${n1(j.total)}<small>/ 20</small></div><div class="bl" style="margin-top:8px">${bars(rowsJ.map(r => Object.assign({}, r, { a: null })))}</div></div>
        ${add.length ? `<div class="card s2"><div class="lb">조건을 채우는 동안 더 쌓으면</div>${add.map((a, i) => `<div class="li"${i ? '' : ' style="padding-top:4px"'}>${a[0]}<span>${a[1]}</span><b>${a[2]}</b></div>`).join('')}</div>` : ''}
        ${sheetHtml()}</main>`;
    }
    const wi = [['지금', j.total]], st2 = JSON.parse(JSON.stringify(st)), sy = C.schoolYear(C.today());
    st2.aw = st2.aw.concat([{ y: sy + 1, k: 'p', lv: 'gov' }, { y: sy + 2, k: 'p', lv: 'gov' }]); wi.push(['표창·위촉 2년 더', C.jangScore(st2).total]);
    const st3 = JSON.parse(JSON.stringify(st)); st3.years[sy + 1] = { c: 'y', b: 'y' }; wi.push(['총괄 보직 1년 더', C.jangScore(st3).total]);
    const st4 = JSON.parse(JSON.stringify(st)); st4.res = st4.res.concat([{ t: 'c', y: sy + 1, sc: 'reg', g: 1, p: 1 }]); wi.push(['시·도 연구대회 입상', C.jangScore(st4).total]);
    const avgL = cmp && cmp.ok ? cmp.avg / 20 * 100 : null;
    return `<main id="jang">${demoBand()}${tabs('jang', 'me')}
      <div class="card hero"><div class="cap">경기 장학사 서류점수</div><div class="big">${n1(j.total)}<small>/ 20</small></div>
        <div style="margin-top:6px;display:flex;align-items:center"><span class="rk">${cmp && cmp.ok ? `${cmp.n}명 중 <b>${cmp.rank}등</b>${cmp.pct <= 50 ? ', 상위 ' + cmp.pct + '%' : ''}` : cmp ? `비교할 선생님이 ${cmp.n}명이라 아직 순위는 숨겨요` : ''}</span><b class="mo" style="margin-left:auto;font-size:14px">응시 조건 충족</b></div>${disc('jang')}
        <div class="alt pc"><b>응시 조건 충족</b> 교육경력 ${ymk(el.items[0].have)}/12년, 경기 ${ymk(el.items[1].have)}/5년, 보직 ${st.tt === 'sp' ? '면제' : ymk(el.items[2].have * 12) + '/3년'}, 지금 근무 중</div>
        <div class="pc" style="margin-top:16px"><div class="lb">1차 반영</div><div style="font-size:14px;color:var(--ink2);margin-top:4px">현장 실천 평가 50, 동료평가 30, <b style="color:var(--ink)">서류 20</b></div>
        <div class="comp"><i style="width:50%;background:#D6D6D2"></i><i style="width:30%;background:#EEEEEE"></i><i style="width:20%;background:#100D0D"></i></div></div></div>
      <div class="card s2"><div class="lbr"><div class="lb">항목별 점수</div>${cmp && cmp.ok ? '<div class="lg"><span class="a">파란 선은 평균</span></div>' : ''}</div><div class="bl">${bars(rowsJ)}</div></div>
      <div class="card s2"><div class="lb">이렇게 채우면</div><div class="wi">${wi.map((d, i) => `<div class="wr"><span${i ? '' : ' class="on"'}>${d[0]}</span><div class="t"><s style="width:${d[1] / 20 * 100}%;background:${i ? '#8A8A86' : '#100D0D'}"></s>${avgL != null ? `<u style="left:${avgL}%"></u>` : ''}</div><b>${n1(d[1])}</b></div>`).join('')}</div></div>
      <a class="cta jcta" href="${esc(CFG.LAB)}" target="_blank" rel="noopener"><img class="logo" src="../img/satto.png" alt=""><div><b>${j.res < 2 ? '연구대회 한 번이면 연구실적이 올라가요' : '연구대회 준비는 수업연구소에서'}</b><span>사또샘의 수업연구소</span></div><span class="ar">준비하기</span></a>
      ${sheetHtml()}</main>`;
  }
  function vJangSe() {
    const st = S.st, j = C.jangScore(st), el = j.elig, cmp = jangCompare();
    if (!el) return `<main id="jang">${tabs('jang', 'me')}<div class="card hero s3">첫 임용일을 먼저 넣어 주세요.</div></main>`;
    const E = !!j.elem, mx = j.max, rowsJ = E ? [{ k: 'sjb', n: '보직교사', v: j.career.v, m: 3.5, a: cmp && cmp.ok ? cmp.a.jc : null }, { k: 'sjs', n: '학위·연구', v: j.res, m: 5, a: cmp && cmp.ok ? cmp.a.jr : null }, { k: 'sjd', n: '교육청 파견', v: j.disp, m: 1.5, a: null }] : [{ k: 'sjb', n: '담임·보직', v: j.career.v, m: 9, a: cmp && cmp.ok ? cmp.a.jc : null }, { k: 'sjs', n: '학위·파견', v: j.res, m: 2, a: cmp && cmp.ok ? cmp.a.jr : null }];
    const penTxt = j.pen > 0 ? `<div class="alt">${j.tries}번째 응시라 ${n2(j.pen)}점을 빼고 계산했어요. <button class="lk" data-a="basis" data-v="sjp">근거 ›</button></div>` : '';
    const itemTxt = it => it.k === 'lv' ? (it.have ? '휴직 중' : '근무 중') : it.k === 'bo' ? ymk(it.have * 12) + (it.ok ? '' : ', ' + ymk(it.short * 12) + ' 더') : ymk(it.have) + (it.ok ? '' : ', ' + ymk(it.short) + ' 더');
    const cond = `${eligRows(el.items)}`;
    const how = `<div class="pc" style="margin-top:16px"><div class="lb">서울은 서류 점수가 없어요</div><div style="font-size:14px;color:var(--ink2);margin-top:4px">서류는 합격·불합격만 보고, 가산점은 1차 시험 80점에 더해요. 1차 논술 30, 사업기획 20, 현장지원 30, 2차 현장실태 50, 면접·토의 50</div></div>`;
    if (!el.ok) {
      return `<main id="jangx">${demoBand()}${tabs('jang', 'me')}
        <div class="card hero"><div class="cap">서울 장학사 응시 조건</div><div class="big">${el.n}<small>/ ${el.items.length} 충족</small></div>${cond}
          <div class="alt">${el.items[el.items.length - 1].ok ? `<b>${dk(el.when)}</b>이 지나면 응시할 수 있어요` : '복직한 뒤에 응시할 수 있어요'}</div>${disc('jang')}</div>
        <div class="card s2"><div class="lb">가산점은 미리 볼 수 있어요</div><div class="big" style="font-size:44px;margin-top:6px">${n1(j.total)}<small>/ ${mx}</small></div>${penTxt}<div class="bl" style="margin-top:8px">${bars(rowsJ.map(r => Object.assign({}, r, { a: null })))}</div></div>
        ${sheetHtml()}</main>`;
    }
    const sy = C.schoolYear(C.today()), wi = [['지금', j.total]];
    const s1 = JSON.parse(JSON.stringify(st)); s1.years[sy + 1] = { b: 'y' }; wi.push(['보직 1년 더', C.jangScore(s1).total]);
    if (!E) { const s2 = JSON.parse(JSON.stringify(st)); s2.years[sy + 1] = { d: 'y' }; wi.push(['담임 1년 더', C.jangScore(s2).total]); }
    if (E) { const s4 = JSON.parse(JSON.stringify(st)); s4.res = s4.res.concat([{ t: 't', g: 1, p: 1 }]); wi.push(['연구교사 1등급', C.jangScore(s4).total]); }
    [['ms', '석사 학위'], ['phd', '박사 학위']].forEach(([lv, n]) => { const s3 = JSON.parse(JSON.stringify(st)); s3.res = s3.res.filter(x => x.t !== 'd').concat([{ t: 'd', lv: lv, rel: 1 }]); wi.push([n, C.jangScore(s3).total]); });
    const wiUp = [wi[0]].concat(wi.slice(1).filter(d => d[1] > j.total + 1e-9));
    const avgL = cmp && cmp.ok ? cmp.avg / mx * 100 : null;
    return `<main id="jang">${demoBand()}${tabs('jang', 'me')}
      <div class="card hero"><div class="cap">서울 장학사 가산점</div><div class="big">${n1(j.total)}<small>/ ${mx}</small></div>
        <div style="margin-top:6px;display:flex;align-items:center"><span class="rk">${cmp && cmp.ok ? `${cmp.n}명 중 <b>${cmp.rank}등</b>${cmp.pct <= 50 ? ', 상위 ' + cmp.pct + '%' : ''}` : cmp ? `비교할 선생님이 ${cmp.n}명이라 아직 순위는 숨겨요` : ''}</span><b class="mo" style="margin-left:auto;font-size:14px">응시 조건 충족</b></div>${penTxt}${disc('jang')}
        <div class="alt pc"><b>응시 조건 충족</b> 교육경력 ${ymk(el.items[0].have)}/${E ? 15 : 13}년, 서울 ${ymk(el.items[1].have)}/5년,${E ? ' 보직 ' + ymk(el.items[2].have * 12) + '/3년,' : ''} 지금 근무 중</div>${how}</div>
      <div class="card s2"><div class="lbr"><div class="lb">항목별 점수</div>${cmp && cmp.ok ? '<div class="lg"><span class="a">파란 선은 평균</span></div>' : ''}</div><div class="bl">${bars(rowsJ)}</div></div>
      <div class="card s2"><div class="lb">이렇게 채우면</div>${wiUp.length < 2 ? `<div class="note" style="padding:6px 0 0">${j.pen > 0 ? '응시 횟수 감점 때문에 더 올라가지 않아요.' : '가산점을 모두 채웠어요.'}</div>` : ''}<div class="wi">${wiUp.map((d, i) => `<div class="wr"><span${i ? '' : ' class="on"'}>${d[0]}</span><div class="t"><s style="width:${d[1] / mx * 100}%;background:${i ? '#8A8A86' : '#100D0D'}"></s>${avgL != null ? `<u style="left:${avgL}%"></u>` : ''}</div><b>${n1(d[1])}</b></div>`).join('')}</div></div>
      ${sheetHtml()}</main>`;
  }
  function vJangSt() {
    const cmp = jangCompare(), pc = innerWidth >= 900, W = pc ? 560 : 340;
    if (!cmp) return `<main id="jangst">${tabs('jang', 'st')}<div class="card hero s3">불러오고 있어요…</div></main>`;
    return `<main id="jangst">${demoBand()}${tabs('jang', 'st')}
      <div class="card hero">${gseg('장학사가 목표인 분만')}<div class="cap" style="margin-top:12px">${S.st.sido === 'se' ? '서울' : '경기'} ${S.ui.gOnly ? '장학사를 준비하는' : '점수를 입력한'} 선생님</div><div class="big">${cmp.n}<small>명</small></div>
        ${cmp.ok ? `<div class="tri"><div class="a">평균<b>${n1(cmp.avg)}</b></div><div>상위 30%선<b>${n1(cmp.top30)}</b></div><div>나<b>${n1(cmp.me)}</b></div></div>` : '<div class="alt">30명이 되면 평균과 분포를 보여 드려요.</div>'}</div>
      ${cmp.ok ? `<div class="card s2"><div class="lbr"><div class="lb">${S.st.sido === 'se' ? '가산점 분포' : '서류점수 분포'}</div><div class="lg"><span>나</span><span class="a">평균 ${n1(cmp.avg)}</span></div></div>${S.st.sido === 'se' ? histSvg(cmp.tot, cmp.me, cmp.avg, W, pc ? 190 : 130, 0, C.jangScore(S.st).max, 1, '') : histSvg(cmp.tot, cmp.me, cmp.avg, W, pc ? 190 : 130, 6, 20, 1.4, '')}</div>
      ${S.st.sido === 'se' ? `<div class="card s2"><div class="lb">항목별 평균</div><div class="av2"><span class="h0"></span><span class="h">평균</span><span class="h">나</span>${C.jangScore(S.st).elem ? `<span class="k">보직교사 (3.5)</span><em>${n1(cmp.a.jc)}</em><b>${n1(C.jangScore(S.st).career.v)}</b><span class="k">학위·연구교사 (5)</span><em>${n1(cmp.a.jr)}</em><b>${n1(C.jangScore(S.st).res)}</b>` : `<span class="k">담임·보직 (9)</span><em>${n1(cmp.a.jc)}</em><b>${n1(C.jangScore(S.st).career.v)}</b><span class="k">학위·파견 (2)</span><em>${n1(cmp.a.jr)}</em><b>${n1(C.jangScore(S.st).res)}</b>`}</div></div>` :
      `<div class="card s2"><div class="lb">항목별 평균</div><div class="av2"><span class="h0"></span><span class="h">평균</span><span class="h">나</span><span class="k">경력 가산 (15)</span><em>${n1(cmp.a.jc)}</em><b>${n1(C.jangScore(S.st).career.v)}</b><span class="k">연구실적 (2)</span><em>${n1(cmp.a.jr)}</em><b>${n1(C.jangScore(S.st).res)}</b><span class="k">포상·위촉 (3)</span><em>${n1(cmp.a.ja)}</em><b>${n1(C.jangScore(S.st).aw)}</b></div></div>`}` : ''}
      <div class="card pc"><div class="lb">학교급</div><div class="tm4"><div style="background:#100D0D;color:#fff">초등<b>${cmp.e}</b></div><div style="background:#FFCF00">중등<b>${cmp.m}</b></div></div></div>
    </main>`;
  }

  // ---------- 명퇴·정년 ----------
  function vRet() {
    const st = S.st, ck = C.clockOf(st), pc = innerWidth >= 900, now = C.today();
    if (!ck) return `<main id="ret"><div class="card hero s3">생년월과 첫 임용일을 먼저 넣어 주세요.</div></main>`;
    const t = C.clockText(ck.f), tm = ck.mtOk ? C.clockText(ck.fmt) : null, toMt = C.months(now, ck.mt + 86400000), toRet = C.months(now, ck.retire + 86400000), served = C.months(ck.hire, now + 86400000);
    const birthY = +st.birth.slice(0, 4);
    let opts = [];
    if (ck.mtOk && st.hb) {
      const first = Math.max(ck.mt, now), y0 = C.schoolYear(first);
      [0, 5, 10].forEach(k => { const at = C.syEnd(y0 + k); const m = C.mtPay(st, at); if (m && m.ok) opts.push({ y: y0 + k + 1, age: y0 + k + 1 - birthY - (+st.birth.slice(5, 7) > 2 ? 1 : 0), v: m.v, hb: m.hb }); });
    }
    const mx = Math.max(1, ...opts.map(o => o.v));
    return `<main id="ret">${demoBand()}
      <div class="card hero s2"><div class="lb">내 교직 시계</div><div class="cap" style="font-size:13px;font-weight:500">임용부터 정년까지를 하루로 보면</div><div style="margin-top:10px">${digital(ck)}</div>
        <div class="row" style="align-items:center;gap:16px;margin-top:12px"><div>${clockSvg(pc ? 200 : 132, ck.f, tm ? ck.fmt : null)}</div><div style="flex:1"><div class="li" style="padding-top:0">지금<b>${t.full}</b></div><div class="li">명퇴 가능<b>${tm ? tm.full : '어려워요'}</b></div><div class="li">정년<b>밤 12:00</b></div></div></div></div>
      <div class="stats">
        <div class="stat"><i>명퇴 가능까지</i><b>${!ck.mtOk ? '-' : toMt > 0 ? ymHtml(toMt) : '지금'}</b><div class="pb"><s style="width:${Math.min(100, served / 240 * 100)}%"></s></div><i>${ck.mtOk ? dk(ck.mt) + '부터' : '정년 1년 전까지 재직 20년이 필요해요'}</i></div>
        <div class="stat"><i>정년까지</i><b>${ymHtml(toRet)}</b><div class="pb"><s style="width:${Math.round(ck.f * 100)}%"></s></div><i>${dk(ck.retire)}</i></div></div>
      <div class="card s3"><div class="lb">명퇴 시기별 수당</div><div class="cap" style="font-size:12.5px;font-weight:500">예시 금액, 2026년 봉급표와 그해 예상 호봉으로 계산</div>
        <label class="inp" style="margin-top:10px">지금 호봉<input type="number" inputmode="numeric" min="1" max="40" data-f="hb" value="${esc(st.hb)}" placeholder="호봉"><span>호봉</span></label>
        ${!ck.mtOk ? '<div class="note" style="margin-top:10px;padding:0">명퇴는 재직 20년을 채우고 정년까지 1년 넘게 남았을 때만 신청할 수 있어요. 지금 기준으로는 대상이 아니에요.</div>' : !st.hb ? '<div class="note" style="margin-top:10px;padding:0">호봉을 넣으면 시기별 수당을 보여 드려요.</div>' :
          `<div class="bl" style="margin-top:12px">${opts.map((o, i) => `<div class="bi" style="grid-template-columns:96px 1fr 78px"><div class="n"><b style="color:#100D0D">${o.y}년 2월</b><br><span style="font-size:12px;color:#8A8A86">만 ${o.age}세, ${o.hb}호봉</span></div><div class="t"><s style="width:${o.v / mx * 100}%;${o.v === mx ? 'background:#FFCF00' : ''}"></s></div><div class="r"><b>${(o.v / 1e8).toFixed(2)}억</b></div></div>`).join('')}</div>
          <div class="note pc" style="margin-top:8px;padding:0">봉급의 68%를 월봉급액으로 보고, 정년까지 남은 달 수로 계산했어요. 실제 금액은 그해 공고와 봉급표로 정해져요.</div>`}${disc('ret')}
      </div>${sheetHtml()}</main>`;
  }

  // ---------- 그리기 ----------
  function route() { return (location.hash || '#/').slice(2); }
  function go(r) { if (route() === r) render(); else location.hash = '#/' + r; }
  function render() {
    const r = route(), st = S.st, app = $('#app');
    document.documentElement.style.setProperty('--z', [1, 1.1, 1.22][st.fz || 0]);
    let html = '', navOn = '', wiz = false;
    const need = !S.id || !st.done;
    if (r === '' || r === 'start') html = vStart();
    else if (r === 'code') html = vCode();
    else if (/^in\/\d$/.test(r)) { if (!S.id) { location.hash = '#/code'; return; } html = vIn(r.slice(3)); wiz = true; }
    else if (need && S.id && S.ui.peek && /^(home|pro|jang|ret)(\/st)?$/.test(r)) { const k = r.split('/')[0]; html = vPeek(k); navOn = k; }
    else if (need) { location.hash = S.id ? '#/in/1' : '#/'; return; }
    else if (r === 'home') { html = vHome(); navOn = 'home'; }
    else if (r === 'pro') { html = vPro(); navOn = 'pro'; }
    else if (r === 'pro/st') { html = vProSt(); navOn = 'pro'; }
    else if (r === 'jang') { html = vJang(); navOn = 'jang'; }
    else if (r === 'jang/st') { html = vJangSt(); navOn = 'jang'; }
    else if (r === 'ret') { html = vRet(); navOn = 'ret'; }
    else { location.hash = '#/'; return; }
    if (navOn && !/<div class="ovl/.test(html)) html += sheetHtml();
    const full = r === 'code' || (wiz && innerWidth < 900);
    app.className = 'app' + (wiz ? ' wizm' : '') + (r === '' ? ' st0' : '');
    app.innerHTML = (full ? '' : header()) + html + (navOn ? nav(navOn) : (r === '' && st.done && S.id ? nav('') : ''));
    if (navOn && (r.indexOf('pro') === 0 || r.indexOf('jang') === 0 || r === 'home')) getStats();
    document.body.classList.toggle('lock', !!S.ui.sheet);
  }

  // ---------- 고치기 ----------
  function setPath(obj, path, v) { const k = path.split('.'); let o = obj; for (let i = 0; i < k.length - 1; i++) { if (o[k[i]] == null) o[k[i]] = {}; o = o[k[i]]; } o[k[k.length - 1]] = v; }
  function getPath(obj, path) { return path.split('.').reduce((o, k) => o == null ? o : o[k], obj); }
  function live() {
    const st = S.st, r = route();
    if (r === '' || r === 'start') liveStart();
    if (r === 'in/3') { const g = C.geunpyeong(st); const e = $('[data-live=gpV]'); if (e) e.textContent = g.v == null ? '-' : g.v.toFixed(3); st.gp.forEach((x, i) => { const b = $('[data-live=gpb' + i + ']'); if (b) { const on = g.use.indexOf(+x.y) >= 0; b.textContent = on ? '반영' : '제외'; b.parentNode.classList.toggle('on', on); } }); }
    if (r === 'in/5') { const y = C.yeonsu(st); const a = $('[data-live=q1v]'), b = $('[data-live=jmv]'); if (a) a.innerHTML = (y.q1 == null ? '모름' : n2(y.q1)) + '<small> / 9</small>'; if (b) b.innerHTML = (y.jm == null ? '모름' : n2(y.jm)) + '<small> / 18</small>'; }
    if (r === 'in/6') { const c = C.common(st); const set = (k, v, m) => { const e = $('[data-live=' + k + ']'); if (e) e.innerHTML = v + (m ? '<small> / ' + m + '</small>' : ''); }; set('crv', c.cr.toFixed(2), 1); set('abv', c.ab.toFixed(2), 0.5); set('rsv', n2(c.rs + C.selectPts(st).rs), st.sido === 'se' ? 1.25 : 1); set('cmv', n2(c.v)); if (st.sido === 'se') set('jsv', n2(C.selectPts(st).js), 1); }
  }
  function flashSaved() { const e = $('.sv'); if (e) { e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 1200); } }
  function onInput(e) {
    const el = e.target;
    if (el.dataset.s != null && S.ui.sheet) { S.ui.sheet.d[el.dataset.s] = el.type === 'number' ? el.value : el.value; if (e.type === 'change') { if (el.type === 'date' || el.type === 'month') S._pend = true; else render(); } return; }
    const f = el.dataset.f; if (!f) return;
    const st = S.st;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (f === 'birthY' || f === 'birthM') {
      if (f === 'birthY') st.bY = v; else st.bM = v;
      const y = st.bY != null ? st.bY : (st.birth || '').slice(0, 4), m = st.bM != null ? st.bM : (st.birth || '').slice(5, 7);
      st.birth = y && m ? y + '-' + String(m).padStart(2, '0') : '';
    } else if (f === 'hireY' || f === 'hireM' || f === 'hireD') {
      const k = { hireY: 'hY', hireM: 'hM', hireD: 'hD' }[f]; st[k] = v;
      const hp = (st.hire || '').split('-'), y = st.hY != null ? st.hY : hp[0], m = st.hM != null ? st.hM : hp[1], d = st.hD != null && st.hD !== '' ? st.hD : (hp[2] || 1);
      if (y && m) { const last = new Date(+y, +m, 0).getDate(); st.hire = y + '-' + String(m).padStart(2, '0') + '-' + String(Math.min(+d, last)).padStart(2, '0'); } else st.hire = '';
      const dd = document.querySelector('select[data-f=hireD]'); if (dd && st.hire && !dd.value) dd.value = String(+st.hire.slice(8));
    } else if (el.type === 'number') { setPath(st, f, v === '' ? '' : v); }
    else setPath(st, f, v);
    save(); flashSaved(); live();
    if (f === 'hb' && route() === 'ret') { clearTimeout(S._hbT); S._hbT = setTimeout(() => { const a = document.activeElement, had = a && a.dataset && a.dataset.f === 'hb', val = a && a.value; render(); if (had) { const n = document.querySelector('input[data-f=hb]'); if (n) { n.focus(); try { n.setSelectionRange(String(val).length, String(val).length); } catch (_) { } } } }, 450); }
    if (e.type === 'change' && el.type === 'date') S._pend = true;   // 연도를 치는 중에는 다시 그리지 않아요(한 자리마다 칸이 바뀌어 포커스를 잃어요)
    else if (e.type === 'change' && (el.tagName === 'SELECT' || el.type === 'checkbox') && route() !== '' && route() !== 'start') render();
  }
  function cycle(v) { return v === 'y' ? 'h1' : v === 'h1' ? 'h2' : v === 'h2' ? 0 : 'y'; }
  function onClick(e) {
    const el = e.target.closest('[data-a]'); if (!el) return;
    const a = el.dataset.a, v = el.dataset.v || '', st = S.st;
    if (el.tagName === 'A' && !el.getAttribute('href')) e.preventDefault();
    if (a === 'import') return;
    if (a === 'brand') { api('boot').then(r => { S.count = r.count; if (route() === 'start') render(); }).catch(() => { }); go('start'); return; }
    if (a === 'begin') { go(S.id ? (st.done ? 'home' : 'in/1') : 'code'); return; }
    if (a === 'redeem') { redeem(); return; }
    if (a === 'go') { S.ui.sheet = null; go(v); return; }
    if (a === 'back') { S.ui.sheet = null; const r = route(); if (/^in\/\d$/.test(r) && +r.slice(3) > 1) go('in/' + (+r.slice(3) - 1)); else if (r === 'in/1' && st.done) go('home'); else go(''); return; }
    if (a === 'next') {
      const n = +v;
      if (n === 1) { const er = $('#werr'); if (!st.goal) { er.textContent = '목표를 하나 골라 주세요.'; return; } if (!/^\d{4}-\d{2}$/.test(st.birth) || !st.hire) { er.textContent = '생년월과 첫 임용일을 넣어 주세요.'; return; } }
      if (n === 8) { st.done = true; save(); go('home'); return; }
      st.step = n + 1; save(); go('in/' + (n + 1)); window.scrollTo(0, 0); return;
    }
    if (a === 'peek') { const m = /^in\/(\d)$/.exec(route()); if (m && +m[1] > (st.step || 1)) st.step = +m[1]; save(); S.ui.peek = true; go('home'); return; }
    if (a === 'resume') { S.ui.peek = false; go('in/' + Math.min(8, Math.max(1, +st.step || 1))); return; }
    if (a === 'gonly') { S.ui.gOnly = v === '1'; render(); return; }
    if (a === 'fzc') { st.fz = ((st.fz || 0) + 1) % 3; save(); render(); return; }
    if (a === 'set') { const [p, val] = v.split('|'); if (p === 'sido') S.stats = null; if (p === 'fz') { st.fz = +val; } else setPath(st, p, isNaN(+val) || val === '' ? val : (p === 'lv' || p === 'tt' || p === 'goal' || p === 'ggFrom' || p === 'sido' || p.endsWith('.m') ? val : +val)); save(); render(); return; }
    if (a === 'step') { const [p, d, mx] = v.split('|'); setPath(st, p, Math.max(0, Math.min(+mx, (+getPath(st, p) || 0) + (+d)))); save(); render(); return; }
    if (a === 'cell') { const [y, k] = v.split('|'); st.years[y] = st.years[y] || {}; st.years[y][k] = cycle(st.years[y][k]); save(); render(); return; }
    if (a === 'more') { S.ui.more = !S.ui.more; render(); return; }
    if (a === 'fillD') { years().forEach(y => { st.years[y] = st.years[y] || {}; if (!st.years[y].d) st.years[y].d = 'y'; }); save(); render(); return; }
    if (a === 'leave') { const l = leaveIn(+v)[0]; S.ui.sheet = { t: 'leave', y: +v, i: l ? l.i : null, d: l ? { k: l.k, s: l.s, e: l.e } : { k: 'yuga', s: v + '-09-01', e: (+v + 1) + '-02-' + (((+v + 1) % 4 === 0) ? '29' : '28') } }; render(); return; }
    if (a === 'regEdit') { S.ui.sheet = v === 'new' ? { t: 'reg', i: null, d: { k: 'myeon', s: '', e: '', g: 'ga' } } : { t: 'reg', i: +v, d: Object.assign({}, st.reg[+v]) }; render(); return; }
    if (a === 'resEdit') {
      const sy = C.schoolYear(C.today());
      if (v === 'new') S.ui.sheet = { t: 'res', i: null, kind: 'res', d: { t: 'c', y: sy, sc: 'nat', g: 1, p: 1, lv: 'ms', rel: 1, k: 'p' } };
      else { const [kind, i] = v.split('|'); const d = kind === 'aw' ? Object.assign({ t: 'aw', sc: 'nat', g: 1, p: 1, rel: 1 }, st.aw[+i]) : Object.assign({ y: sy, sc: 'nat', g: 1, p: 1, lv: 'ms', rel: 1, k: 'p' }, st.res[+i]); S.ui.sheet = { t: 'res', i: +i, kind: kind, d: d }; }
      render(); return;
    }
    if (a === 'sset') { const [p, val] = v.split('|'); const d = S.ui.sheet.d; d[p] = (p === 'g' && S.ui.sheet.t === 'res') || p === 'rel' ? +val : val; render(); return; }
    if (a === 'sstep') { const d = S.ui.sheet.d; d.p = Math.max(1, Math.min(9, (+d.p || 1) + (+v))); render(); return; }
    if (a === 'ssave') { sheetSave(); return; }
    if (a === 'sdel') { const sh = S.ui.sheet; if (sh.t === 'leave') st.leaves.splice(sh.i, 1); else if (sh.t === 'reg') st.reg.splice(sh.i, 1); else if (sh.kind === 'aw') st.aw.splice(sh.i, 1); else st.res.splice(sh.i, 1); S.ui.sheet = null; save(); render(); return; }
    if (a === 'close') { S.ui.sheet = null; render(); return; }
    if (a === 'basis') { S.ui.sheet = { t: 'basis', k: v }; render(); return; }
    if (a === 'sheet') { S.ui.sheet = { t: v }; render(); return; }
    if (a === 'gp') { S.ui.gp = v === '1'; render(); return; }
    if (a === 'export') { const b = new Blob([JSON.stringify({ app: 'satto-clock', v: 1, st: st })], { type: 'application/json' }); const u = URL.createObjectURL(b); const x = document.createElement('a'); x.href = u; x.download = '교직시계_기록.json'; document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); return; }
    if (a === 'wipe') { if (confirm('이 기기에 저장된 내 기록을 모두 지울까요? 되돌릴 수 없어요.')) { S.st = blank(); localStorage.removeItem(KEY); S.ui.sheet = null; go(''); } return; }
  }
  function sheetSave() {
    const sh = S.ui.sheet, st = S.st, d = sh.d;
    if (sh.t === 'leave') {
      if (!d.s || !d.e || C.D(d.e) < C.D(d.s)) { alertSheet('시작과 끝 날짜를 확인해 주세요.'); return; }
      const o = { k: d.k, s: d.s, e: d.e }; if (sh.i == null) st.leaves.push(o); else st.leaves[sh.i] = o;
    } else if (sh.t === 'reg') {
      if (!/^\d{4}-\d{2}$/.test(d.s) || !/^\d{4}-\d{2}$/.test(d.e) || d.e < d.s) { alertSheet('시작과 끝 달을 확인해 주세요.'); return; }
      const o = { k: d.k, s: d.s, e: d.e }; if (d.k === 'isl') o.g = d.g || 'ga'; if (sh.i == null) st.reg.push(o); else st.reg[sh.i] = o;
    } else if (sh.t === 'res') {
      let o, list;
      if (d.t === 'aw') { o = { y: +d.y, k: d.k === 'w' ? 'w' : 'p', lv: d.lv === 'jang' ? 'jang' : 'gov' }; list = 'aw'; }
      else if (d.t === 'd') { o = { t: 'd', lv: d.lv === 'phd' ? 'phd' : 'ms', rel: d.rel ? 1 : 0 }; list = 'res'; }
      else if (d.t === 't') { o = { t: 't', g: +d.g || 1, p: +d.p || 1 }; list = 'res'; }
      else { o = { t: 'c', y: +d.y, sc: d.sc === 'reg' ? 'reg' : 'nat', g: +d.g || 1, p: +d.p || 1 }; list = 'res'; }
      if (sh.i != null) st[sh.kind === 'aw' ? 'aw' : 'res'].splice(sh.i, 1);
      st[list].push(o);
    }
    S.ui.sheet = null; save(); render();
  }
  function alertSheet(m) { let e = $('.sheet .cerr'); if (!e) { e = document.createElement('div'); e.className = 'cerr'; $('.sheet .sbtn').before(e); } e.textContent = m; }
  function onImport(e) {
    const el = e.target; if (el.dataset.a !== 'import' || !el.files || !el.files[0]) return;
    const fr = new FileReader(); fr.onload = () => { try { const o = JSON.parse(fr.result); if (!o || o.app !== 'satto-clock' || !o.st) throw 0; S.st = Object.assign(blank(), o.st); save(); S.ui.sheet = null; go(S.st.done ? 'home' : 'in/1'); } catch (_) { alert('교직 시계 기록 파일이 아니에요.'); } }; fr.readAsText(el.files[0]);
  }

  // ---------- 시작 ----------
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  // 날짜·연월 칸은 칸을 벗어난 뒤에 화면을 갱신해요
  document.addEventListener('focusout', e => { const t = e.target; if (S._pend && t && (t.type === 'date' || t.type === 'month')) setTimeout(() => { if (S._pend) { S._pend = false; render(); } }, 250); });
  document.addEventListener('change', e => { if (e.target.dataset.a === 'import') onImport(e); else onInput(e); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'codeIn') redeem(); if (e.key === 'Escape' && S.ui.sheet) { S.ui.sheet = null; render(); } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.bi[data-a]')) { e.preventDefault(); e.target.click(); } });
  window.addEventListener('hashchange', () => { S.ui.sheet = null; render(); window.scrollTo(0, 0); });
  let rw = innerWidth >= 900; window.addEventListener('resize', () => { const w = innerWidth >= 900; if (w !== rw) { rw = w; render(); } });
  api('boot').then(r => { S.count = r.count; if (r.sido) S.sidoOk = true; if (route() === '' || route() === 'start') render(); }).catch(() => { });
  render();
})();
