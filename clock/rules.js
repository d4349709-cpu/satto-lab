/* 사또샘의 교직 시계 – 점수 계산
   근거: 교육공무원 승진규정, 경기도교육청 평정업무처리요령(중등, 2026. 2. 28. 기준),
   경기도교육청 제36차 교육전문직원 선발 전형기준(2027 적용),
   국가공무원 명예퇴직수당 등 지급 규정 [별표 1].
   서울: 서울특별시교육청 교육공무원 승진가산점 평정 규정(공고 제2025-29호, 2025. 7. 1. 시행),
   2026 서울 중등 교육전문직원 임용후보자 선발 전형 시행 계획.
   화면과 떨어진 순수 계산만 둡니다. (node로 시험할 수 있게) */
(function (root) {
  'use strict';
  const DAY = 86400000;

  // ---------- 날짜 ----------
  function D(s) { if (!s) return null; const p = String(s).split('-').map(Number); return Date.UTC(p[0], (p[1] || 1) - 1, p[2] || 1); }
  function iso(t) { const d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(t) { const d = new Date(t); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; }
  function lastDay(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function addMonths(t, n) {
    const [y, m, d] = ymd(t); const tm = (m - 1) + n, ny = y + Math.floor(tm / 12), nm = ((tm % 12) + 12) % 12 + 1;
    return Date.UTC(ny, nm - 1, Math.min(d, lastDay(ny, nm)));
  }
  // a 부터 b 직전까지 개월 수 (끝 달은 날짜 비율)
  function months(a, b) {
    if (a == null || b == null || b <= a) return 0;
    const [y1, m1, d1] = ymd(a), [y2, m2, d2] = ymd(b);
    let n = (y2 - y1) * 12 + (m2 - m1);
    let s = addMonths(a, n);
    if (s > b) { n--; s = addMonths(a, n); }
    const nx = addMonths(a, n + 1);
    return n + (b - s) / (nx - s);
  }
  function today() { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
  // 학년도: 3월 1일 ~ 다음 해 2월 말
  function schoolYear(t) { const [y, m] = ymd(t); return m >= 3 ? y : y - 1; }
  function syEnd(y) { return Date.UTC(y + 1, 1, lastDay(y + 1, 2)); }          // y학년도 마지막 날(2월 말)
  function syStart(y) { return Date.UTC(y, 2, 1); }

  // ---------- 정년·명퇴·시계 ----------
  // 교육공무원법 제47조: 정년 62세, 3~8월생은 8월 31일, 9~2월생은 2월 말일
  function retireDate(birth) {
    const b = D(birth); if (b == null) return null; const [y, m] = ymd(b), ry = y + 62;
    if (m >= 3 && m <= 8) return Date.UTC(ry, 7, 31);
    if (m >= 9) return Date.UTC(ry + 1, 1, lastDay(ry + 1, 2));
    return Date.UTC(ry, 1, lastDay(ry, 2));
  }
  // 명퇴: 재직 20년 이상, 정년까지 1년 이상 남아야 함
  function mtDate(st) {
    const h = D(st.hire); if (h == null) return null;
    let credit = 0;
    if (st.armyPension) credit += +st.army || 0;
    if (st.saripPension) credit += +st.sarip || 0;
    return addMonths(h, 240 - Math.round(credit)) - DAY;
  }
  function clockOf(st, now) {
    now = now == null ? today() : now;
    const h = D(st.hire), r = retireDate(st.birth); if (h == null || r == null || r <= h) return null;
    const end = r + DAY, span = end - h;
    const f = Math.max(0, Math.min(1, (now - h) / span));
    const mt = mtDate(st), mtOk = mt != null && months(Math.max(mt, now) + DAY, end) >= 12;
    return { f: f, hire: h, retire: r, mt: mt, mtOk: mtOk, fmt: mt == null ? null : Math.max(0, Math.min(1, (mt + DAY - h) / span)) };
  }
  function clockText(f) {
    const mins = Math.round(f * 1440), hh = Math.floor(mins / 60), mm = mins % 60;
    if (mins >= 1440) return { ap: '밤', t: '12:00', full: '밤 12:00', h: 24, m: 0 };
    const ap = hh < 12 ? '오전' : '오후', h12 = hh % 12 === 0 ? 12 : hh % 12;
    return { ap: ap, t: h12 + ':' + pad(mm), full: ap + ' ' + h12 + ':' + pad(mm), h: hh, m: mm };
  }
  function ym(mo) { mo = Math.max(0, Math.floor(mo + 1e-6)); return { y: Math.floor(mo / 12), m: mo % 12 }; }

  // ---------- 휴직·파견 종류 ----------
  // pro: 승진 경력 반영 비율(승진규정 제11조), jang: 장학사 응시 교육경력 인정, leave: 휴직이면 true
  const LEAVE = {
    yuga: { n: '육아', s: '경력 전부', pro: 1, jang: 0, leave: 1 },
    sickw: { n: '공무상 질병', s: '경력 전부', pro: 1, jang: 0, leave: 1 },
    sick: { n: '일반 질병', s: '경력 제외', pro: 0, jang: 0, leave: 1 },
    study: { n: '유학·연수', s: '경력 절반', pro: 0.5, jang: 0, leave: 1 },
    care: { n: '간병·동반', s: '경력 제외', pro: 0, jang: 0, leave: 1 },
    army: { n: '병역', s: '경력 전부', pro: 1, jang: 0, leave: 1 },
    self: { n: '자율연수 등', s: '경력 제외', pro: 0, jang: 0, leave: 1 },
    dedu: { n: '교육청 파견', s: '장학사도 인정', pro: 1, jang: 1, leave: 0 },
    disp: { n: '그 밖의 파견', s: '장학사만 제외', pro: 1, jang: 0, leave: 0 }
  };

  // ---------- 해마다 담임·보직 ----------
  // 칸 값: 0 없음, 'y' 1년, 'h1' 1학기, 'h2' 2학기
  function cellMonths(v) { return v === 'y' ? 12 : (v === 'h1' || v === 'h2') ? 6 : 0; }
  function yearRows(st) { return st.years || {}; }

  // ---------- 교감: 경력평정 (70) ----------
  function evalDate(now) { now = now == null ? today() : now; return syEnd(schoolYear(now)); }
  function career(st, E) {
    const h = D(st.hire); if (h == null) return { v: 0 };
    E = E == null ? evalDate() : E;
    let G = months(h, E + DAY);
    (st.leaves || []).forEach(l => {
      const k = LEAVE[l.k]; if (!k) return;
      const a = Math.max(D(l.s), h), b = Math.min(D(l.e) + DAY, E + DAY);
      if (b > a) G -= months(a, b) * (1 - k.pro);
    });
    G += (+st.army || 0) + (+st.sarip || 0);
    const N = +st.gigan || 0;
    const gb = Math.min(G, 180), nb = Math.min(N, 180 - gb);
    const ge = Math.min(G - gb, 60), ne = Math.min(N - nb, 60 - ge);
    let base = gb * 0.3555 + nb * 0.3333; if (gb + nb >= 180 - 1e-9) base = Math.max(base, gb >= 180 - 1e-9 ? 64 : base);
    base = Math.min(64, base);
    const extra = Math.min(6, ge * 0.1 + ne * 0.0833);
    return { v: r3(base + extra), base: r3(base), extra: r3(extra), ga: G, na: N };
  }

  // ---------- 근무성적(다면평가 합산점, 100) ----------
  function geunpyeong(st) {
    const list = (st.gp || []).filter(x => x && x.v != null && x.v !== '' && !isNaN(+x.v)).map(x => ({ y: +x.y, v: +x.v }));
    if (list.length < 3) return { v: null, use: [] };
    const top = list.slice().sort((a, b) => b.v - a.v || b.y - a.y).slice(0, 3).sort((a, b) => b.y - a.y);
    const w = [0.34, 0.33, 0.33];
    return { v: r3(top.reduce((s, x, i) => s + x.v * w[i], 0)), use: top.map(x => x.y) };
  }

  // ---------- 연수 성적 (교감 자격연수 대상자 순위명부, 27) ----------
  function q1Score(q) {
    q = q || {};
    if (q.m === 'unknown' || !q.m) return null;
    if (q.m === 'none' || q.m === 'notyet') return 0;
    const s = q.m === 'grade' ? (+q.g || 80) : +q.s;
    if (q.m === 'score' && (q.s === '' || q.s == null || isNaN(s))) return null;
    return Math.max(0, r3(9 - (100 - Math.min(100, s)) * 0.025));
  }
  function jmConv(b) { return b > 95 ? 100 : b > 90 ? 95 : b > 85 ? 90 : 85; }
  function jmScore(j) {
    j = j || {}; const c = Math.max(0, Math.min(3, +j.c || 0));
    if (c === 0) return 0;
    if (j.b === '' || j.b == null || isNaN(+j.b)) return null;
    return r3(6 * jmConv(+j.b) / 100 + 6 * (c - 1));
  }
  function yeonsu(st) {
    const a = q1Score(st.q1), b = jmScore(st.jm);
    return { v: (a == null || b == null) ? null : r3(a + b), q1: a, jm: b, part: r3((a || 0) + (b || 0)) };
  }

  // ---------- 연구실적 ----------
  const CO = n => n <= 1 ? 1 : n === 2 ? 0.7 : n === 3 ? 0.5 : 0.3;
  const PRO_C = { nat: [1.5, 1.25, 1.0], reg: [1.0, 0.75, 0.5] };
  function researchPro(st) {
    const by = {};
    (st.res || []).filter(x => x.t === 'c').forEach(x => {
      const v = (PRO_C[x.sc] || PRO_C.reg)[(+x.g || 1) - 1] * CO(+x.p || 1);
      by[x.y] = Math.max(by[x.y] || 0, v);
    });
    const c = Object.keys(by).reduce((s, k) => s + by[k], 0);
    const d = Math.max(0, ...(st.res || []).filter(x => x.t === 'd').map(x => x.lv === 'phd' ? (x.rel ? 3 : 1.5) : (x.rel ? 1.5 : 1)));
    return r3(Math.min(3, c + d));
  }
  function researchJang(st) {
    const by = {};
    (st.res || []).filter(x => x.t === 'c').forEach(x => { by[x.y] = Math.max(by[x.y] || 0, x.sc === 'nat' ? 1 : 0.5); });
    const c = Object.keys(by).reduce((s, k) => s + by[k], 0);
    const d = Math.max(0, ...(st.res || []).filter(x => x.t === 'd').map(x => x.lv === 'phd' ? (x.rel ? 1 : 0.5) : (x.rel ? 0.5 : 0.25)));
    return r3(Math.min(2, c + d));
  }

  // ---------- 공통가산점 (3.5) ----------
  function rschool(st) {
    const cm = st.cm || {};
    const moe = Math.min(1, (+cm.moe || 0) * 0.018);
    const loc = Math.min(1 - moe, (+cm.edu || 0) * 0.015 + (+cm.ed2 || 0) * 0.0075);
    return { moe: moe, loc: Math.max(0, loc) };
  }
  function common(st) {
    const cm = st.cm || {};
    const hak = Math.min(1, (+cm.hak || 0) * 0.1);
    const cr = Math.min(1, (+cm.cr || 0) * 0.02);
    const ab = Math.min(0.5, (+cm.ab || 0) * 0.015);
    const rs = rschool(st).moe;
    return { v: r3(Math.min(3.5, hak + cr + rs + ab)), hak: r3(hak), cr: r3(cr), rs: r3(rs), ab: r3(ab) };
  }

  // ---------- 선택가산점 (중등 7.5, 초등 8) ----------
  const REGION = {
    none: { n: '해당 없음', s: '동 지역', r: 0 },
    eup: { n: '읍', s: '월 0.012', r: 0.012 },
    myeon: { n: '면', s: '월 0.015', r: 0.015 },
    isl: { n: '도서·벽지', s: '월 0.027~0.045', r: 0.045 },
    border: { n: '접경', s: '월 0.015', r: 0.015 },
    gongdan: { n: '공단 근처', s: '월 0.009', r: 0.009 },
    meister: { n: '마이스터고', s: '월 0.0081', r: 0.0081 },
    daemyung: { n: '경기대명고', s: '월 0.015', r: 0.015 }
  };
  const ISL = { ga: 0.045, na: 0.039, da: 0.033, ra: 0.027 };
  function regionRate(x) { return x.k === 'isl' ? (ISL[x.g] || 0.045) : (REGION[x.k] ? REGION[x.k].r : 0); }
  function regionMonths(x) { const a = D(x.s + '-01'), b = D(x.e + '-01'); if (a == null || b == null || b < a) return 0; return Math.round(months(a, addMonths(b, 1))); }
  function regionPts(x) { return r3(regionMonths(x) * regionRate(x)); }
  function selectPts(st) {
    if (isSe(st)) return seSelect(st);
    let bo = 0, dam = 0; const Y = yearRows(st);
    Object.keys(Y).forEach(y => { const r = Y[y] || {}; bo += Math.max(cellMonths(r.b), cellMonths(r.c)); dam += cellMonths(r.d); });
    const pb = Math.min(2, bo * 0.027), pd = Math.min(3, dam * 0.021);
    const reg = Math.min(1.5, (st.reg || []).reduce((s, x) => s + regionPts(x), 0));
    const loc = rschool(st).loc;
    const cap = st.lv === 'e' ? 8 : 7.5;
    return { v: r3(Math.min(cap, pb + pd + reg + loc)), bo: r3(pb), dam: r3(pd), reg: r3(reg), rs: r3(loc), cap: cap, boM: bo, damM: dam };
  }

  // ---------- 서울 선택가산점 (공고 제2025-29호 제5조·제6조) ----------
  function isSe(st) { return st && st.sido === 'se'; }
  // 학년도 칸을 학기(6개월) 단위로 펼침. 1학기 = 3~8월, 2학기 = 9~다음 해 2월
  function semesters(st) {
    const Y = yearRows(st), out = [];
    const has = (v, s) => v === 'y' || (v === 'h1' && s === 1) || (v === 'h2' && s === 2);
    Object.keys(Y).map(Number).sort((a, b) => a - b).forEach(y => {
      const r = Y[y] || {};
      [1, 2].forEach(s => out.push({ y: y, s: s, bo: has(r.b, s) || has(r.c, s), dam: has(r.d, s), ch: has(r.c, s) }));
    });
    return out;
  }
  function seSelect(st) {
    const sm = semesters(st), mid = st.lv !== 'e';
    let bo = 0, boPre = 0, boPre14 = 0, boM = 0, over = [];
    // 보직: 월 0.021, 2점까지 (2009. 2. 28.까지 경력은 1.75점까지). 같은 학기 담임과 겹치면 유리한 보직 하나만
    sm.filter(x => x.bo).forEach(x => {
      let add = 6 * 0.021;
      if (x.y <= 2008) add = Math.min(add, 1.75 - boPre);
      add = Math.max(0, Math.min(add, 2 - bo));
      if (add > 1e-9) { bo += add; boM += 6; if (x.y <= 2008) boPre += add; if (x.y <= 2013) boPre14 += add; }
      else over.push(x);
    });
    // 담임(중등만): 2009. 3. 1. 이후, 2014. 2. 28.까지 월 0.005, 그 뒤 월 0.006, 1점까지
    // 2016. 3. 1. 이후 보직 경력 중 보직 2점을 넘친 학기는 담임 경력으로 칠 수 있음
    let dam = 0, damPre14 = 0, damM = 0;
    if (mid) {
      sm.filter(x => (!x.bo && x.dam) || (x.bo && x.y >= 2016 && over.indexOf(x) >= 0)).forEach(x => {
        if (x.y < 2009) return;
        const add = Math.max(0, Math.min(6 * (x.y <= 2013 ? 0.005 : 0.006), 1 - dam));
        if (add > 1e-9) { dam += add; damM += 6; if (x.y <= 2013) damPre14 += add; }
      });
    }
    // 초등: 보직 2점을 채운 뒤 2022. 3. 1. 이후 보직 경력은 월 0.01, 0.48점까지
    let ex = 0;
    if (!mid) over.filter(x => x.y >= 2022).forEach(x => { ex = Math.min(0.48, ex + 0.06); });
    const pre = Math.min(2, boPre14 + damPre14), post = bo + dam + ex - boPre14 - damPre14;
    const bd = Math.min(3, pre + post);
    // 교육감 지정 연구·시범·선도학교, 교육복지 등 유공교원: 월 0.01, 교육부 연구학교와 합쳐 1.25점까지
    const cm = st.cm || {}, moe = Math.min(1, (+cm.moe || 0) * 0.018);
    const rs = Math.max(0, Math.min(1.25 - moe, (+cm.edu || 0) * 0.01));
    // 장학사·교육연구사 경력: 월 0.021, 1점까지
    const js = Math.min(1, (+cm.js || 0) * 0.021);
    return { v: r3(bd + rs + js), bo: r3(bo + ex), dam: r3(dam), bd: r3(bd), reg: 0, rs: r3(rs), js: r3(js), cap: 5.25, boM: boM, damM: damM, se: true };
  }

  function proScore(st) {
    const c = career(st), y = yeonsu(st), r = researchPro(st), cm = common(st), se = selectPts(st), g = geunpyeong(st);
    const noGp = r3(c.v + y.part + r + cm.v + se.v);
    return { career: c, ys: y, res: r, common: cm, sel: se, gp: g, total: noGp, totalGp: g.v == null ? null : r3(noGp + g.v), max: se.se ? r3(103.5 + se.cap) : 111 };
  }

  // ---------- 경기 장학사 서류 (20) ----------
  function jangYears(st) {
    const Y = yearRows(st); let A = 0, B = 0, C = 0, ch = 0, boY = 0;
    Object.keys(Y).forEach(y => {
      const r = Y[y] || {}, b = Math.max(cellMonths(r.b), cellMonths(r.c)) >= 6, d = cellMonths(r.d) >= 6;
      if (b && d) C++; else if (b) A++; else if (d) B++;
      if (b) boY++;
      if (cellMonths(r.c) >= 6) ch++;
    });
    return { A: A, B: B, C: C, ch: ch, boY: boY };
  }
  function jangCareer(st) {
    const j = jangYears(st), ded = st.tt === 'sp' ? 0 : 3;
    let best = 0, bb = 0, bd = 0;
    for (let k = 0; k <= j.C; k++) {
      const b = Math.min(7, Math.max(0, j.A + k - ded)), d = Math.min(7, j.B + j.C - k), s = Math.min(12, b + d);
      if (s > best) { best = s; bb = b; bd = d; }
    }
    const ch = Math.min(1, j.ch * 0.2);
    return { v: r3(Math.min(15, best + ch)), main: best, bo: bb, dam: bd, ch: r3(ch), chY: j.ch, years: best };
  }
  function jangAwards(st) {
    const by = {};
    (st.aw || []).forEach(x => { const v = x.lv === 'gov' ? 0.4 : 0.2; if (!by[x.y] || by[x.y].v < v) by[x.y] = { v: v, k: x.k }; });
    let p = 0, w = 0;
    Object.keys(by).forEach(y => { if (by[y].k === 'w') w += by[y].v; else p += by[y].v; });
    return r3(Math.min(3, Math.min(2, p) + Math.min(2, w)));
  }
  function jangElig(st, now) {
    now = now == null ? today() : now;
    const h = D(st.hire); if (h == null) return null;
    let edu = months(h, now + DAY) + (+st.gigan || 0) + (+st.sarip || 0), onLeave = false;
    (st.leaves || []).forEach(l => {
      const k = LEAVE[l.k]; if (!k) return;
      const a = Math.max(D(l.s), h), b = Math.min(D(l.e) + DAY, now + DAY);
      if (b > a && !k.jang) edu -= months(a, b);
      if (k.leave && D(l.s) <= now && D(l.e) >= now) onLeave = true;
    });
    const gs = st.ggFrom === 'other' && st.ggDate ? D(st.ggDate) : h;
    const gg = months(gs, now + DAY);
    const j = jangYears(st), sp = st.tt === 'sp';
    const items = [
      { k: 'edu', n: '교육경력', need: '12년 이상', ok: edu >= 144, have: edu, short: Math.max(0, 144 - edu) },
      { k: 'gg', n: '경기 근무', need: '5년 이상', ok: gg >= 60, have: gg, short: Math.max(0, 60 - gg) },
      { k: 'bo', n: '보직', need: sp ? '해당 없음' : '3년 이상', ok: sp || j.boY >= 3, have: j.boY, short: sp ? 0 : Math.max(0, 3 - j.boY) },
      { k: 'lv', n: '휴직 중이 아닐 것', need: '지금', ok: !onLeave, have: onLeave }
    ];
    // 언제 응시할 수 있나 (개월 부족분은 날짜로, 보직은 학년도 끝으로)
    let when = now;
    items.forEach(it => {
      if (it.ok || it.k === 'lv') return;
      if (it.k === 'bo') when = Math.max(when, syEnd(schoolYear(now) + it.short));
      else when = Math.max(when, addMonths(now, Math.ceil(it.short)));
    });
    return { items: items, n: items.filter(x => x.ok).length, ok: items.every(x => x.ok), when: when };
  }
  // ---------- 서울 장학사 (2026 서울 중등 교육전문직원 선발 전형 시행 계획) ----------
  function seJangElig(st, now) {
    now = now == null ? today() : now;
    const h = D(st.hire); if (h == null) return null;
    // 교육경력 13년: 기간제·사립 포함, 휴직·파견은 승진규정상 인정분을 3년까지, 임용 전 병역 3년까지
    let edu = months(h, now + DAY) + (+st.gigan || 0) + (+st.sarip || 0) + Math.min(36, +st.army || 0), lp = 0, onLeave = false;
    const se0 = st.ggFrom === 'other' && st.ggDate ? Math.max(D(st.ggDate), h) : h;
    let se = months(se0, now + DAY);
    (st.leaves || []).forEach(l => {
      const k = LEAVE[l.k]; if (!k) return;
      const a = Math.max(D(l.s), h), b = Math.min(D(l.e) + DAY, now + DAY);
      if (b > a) { const m = months(a, b); edu -= m; lp += m * k.pro; }
      // 서울 정규교원 실 교육경력: 휴직 기간은 빠짐
      const a2 = Math.max(D(l.s), se0); if (k.leave && b > a2) se -= months(a2, b);
      if (k.leave && D(l.s) <= now && D(l.e) >= now) onLeave = true;
    });
    edu += Math.min(36, lp);
    const items = [
      { k: 'edu', n: '교육경력', need: '13년 이상', ok: edu >= 156 - 1e-9, have: edu, short: Math.max(0, 156 - edu) },
      { k: 'gg', n: '서울 정규교원 근무', need: '5년 이상', ok: se >= 60 - 1e-9, have: Math.max(0, se), short: Math.max(0, 60 - se) },
      { k: 'lv', n: '휴직 중이 아닐 것', need: '지금', ok: !onLeave, have: onLeave }
    ];
    let when = now;
    items.forEach(it => { if (!it.ok && it.k !== 'lv') when = Math.max(when, addMonths(now, Math.ceil(it.short - 1e-9))); });
    return { items: items, n: items.filter(x => x.ok).length, ok: items.every(x => x.ok), when: when };
  }
  function seJangScore(st) {
    if (st.lv === 'e') return { na: true, total: 0, max: 11, elig: seJangElig(st), career: { v: 0, main: 0, chY: 0 }, res: 0, aw: 0, pen: 0 };
    const sm = semesters(st), now = today();
    // 보직 월 0.1(6점까지), 담임·기획업무 월 0.05(3점까지, 5년). 같은 학기는 하나만
    let bo = 0, dam = 0, boM = 0, damM = 0;
    sm.forEach(x => {
      if (x.bo && bo < 6 - 1e-9) { bo = Math.min(6, bo + 0.6); boM += 6; }
      else if (x.dam && dam < 3 - 1e-9) { dam = Math.min(3, dam + 0.3); damM += 6; }
    });
    // 선택가산점: 학위(박사 2, 석사 1, 임용 뒤 취득)와 교육청·교육지원청 파견(월 0.03, 1.8점까지) 중 유리한 하나
    const deg = Math.max(0, ...(st.res || []).filter(x => x.t === 'd').map(x => x.lv === 'phd' ? 2 : 1));
    let dm = 0;
    (st.leaves || []).forEach(l => { if (l.k !== 'dedu') return; const a = D(l.s), b = Math.min(D(l.e) + DAY, now + DAY); if (b > a) dm += months(a, b); });
    const disp = Math.min(1.8, Math.round(dm) * 0.03), sel = Math.max(deg, disp);
    const bonus = r3(bo + dam + sel);
    // 감점: 4번째 응시부터 (응시 횟수 - 3) × 1.5, 가산점 안에서만
    const n = Math.max(0, Math.round(+st.seTry || 0)), pen = Math.min(bonus, n >= 4 ? (n - 3) * 1.5 : 0);
    return { se: true, career: { v: r3(bo + dam), bo: r3(bo), dam: r3(dam), boM: boM, damM: damM, main: Math.round((boM + damM) / 12), chY: 0 },
      res: r3(sel), selK: sel <= 0 ? '' : deg >= disp ? 'deg' : 'disp', deg: deg, disp: r3(disp), dispM: Math.round(dm), aw: 0, pen: r3(pen), tries: n, bonus: bonus,
      total: r3(bonus - pen), max: 11, elig: seJangElig(st) };
  }
  function jangScore(st) {
    if (isSe(st)) return seJangScore(st);
    const c = jangCareer(st), r = researchJang(st), a = jangAwards(st);
    return { career: c, res: r, aw: a, total: r3(c.v + r + a), max: 20, elig: jangElig(st) };
  }

  // ---------- 명퇴수당 ----------
  // 2026 교원 봉급표(정부 예산안 기준, 3.5% 인상 반영 값). 확정표와 다를 수 있어 '예시 금액'으로만 보여 줌.
  const PAY = [0, 1926033, 1984345, 2043511, 2102464, 2161949, 2221222, 2279961, 2338381, 2395841, 2436884, 2477927, 2541676, 2657449, 2773649, 2889742, 3006154, 3121075, 3241538, 3361149, 3480973, 3600690, 3733520, 3865284, 3997474, 4129451, 4261961, 4400121, 4537962, 4682092, 4826861, 4971098, 5115228, 5261596, 5407432, 5553587, 5699103, 5825750, 5952503, 6079470, 6205690];
  function mtPay(st, at) {
    const r = retireDate(st.birth); if (r == null || at == null) return null;
    const R = Math.floor(months(at + DAY, r + DAY) + 1e-6);
    if (R < 12) return { ok: false, R: R };
    const hb = Math.min(40, Math.max(1, Math.round((+st.hb || 0) + (schoolYear(at) - schoolYear(today())))));
    const m = PAY[hb] * 0.68 * 0.5;
    const k = R <= 60 ? R : 60 + (Math.min(R, 120) - 60) / 2;
    return { ok: true, R: R, hb: hb, v: Math.round(m * k) };
  }

  // ---------- 비교 묶음: 임용 연도 5년, 2016/2017 경계 ----------
  const BANDS = [
    { k: 0, n: '2001년 이전', lo: 0, hi: 2001 }, { k: 1, n: '2002~06년', lo: 2002, hi: 2006 },
    { k: 2, n: '2007~11년', lo: 2007, hi: 2011 }, { k: 3, n: '2012~16년', lo: 2012, hi: 2016 },
    { k: 4, n: '2017년 이후', lo: 2017, hi: 9999 }
  ];
  function bandOf(hire) { const y = +String(hire || '').slice(0, 4); return y >= 2017 ? 4 : y >= 2012 ? 3 : y >= 2007 ? 2 : y >= 2002 ? 1 : 0; }
  // 30명이 안 되면 옆 묶음과 합침(2016/2017 경계는 넘지 않음)
  function groupFor(band, countOf, min) {
    min = min || 30;
    if (band === 4) return { bands: [4], n: countOf(4), ok: countOf(4) >= min };
    let g = [band], n = countOf(band);
    while (n < min) {
      const lo = Math.min(...g) - 1, hi = Math.max(...g) + 1;
      const cl = lo >= 0 ? countOf(lo) : -1, ch = hi <= 3 ? countOf(hi) : -1;
      if (cl < 0 && ch < 0) break;
      if (ch > cl) { g.push(hi); n += ch; } else { g.push(lo); n += cl; }
    }
    g.sort();
    return { bands: g, n: n, ok: n >= min };
  }
  function groupName(g) {
    if (g.bands.length === 1) return BANDS[g.bands[0]].n;
    const a = BANDS[g.bands[0]], b = BANDS[g.bands[g.bands.length - 1]];
    if (a.k === 0) return b.hi + '년 이전';
    return a.lo + '~' + String(b.hi).slice(2) + '년';
  }

  function r3(x) { return Math.round(x * 1000) / 1000; }

  root.CLK = {
    D: D, iso: iso, months: months, addMonths: addMonths, today: today, schoolYear: schoolYear, syEnd: syEnd, syStart: syStart, ym: ym,
    retireDate: retireDate, mtDate: mtDate, clockOf: clockOf, clockText: clockText, evalDate: evalDate,
    LEAVE: LEAVE, REGION: REGION, ISL: ISL, cellMonths: cellMonths, regionMonths: regionMonths, regionPts: regionPts, regionRate: regionRate,
    career: career, geunpyeong: geunpyeong, yeonsu: yeonsu, q1Score: q1Score, jmScore: jmScore, researchPro: researchPro, researchJang: researchJang,
    common: common, selectPts: selectPts, isSe: isSe, semesters: semesters, seSelect: seSelect, seJangElig: seJangElig, seJangScore: seJangScore, proScore: proScore, jangCareer: jangCareer, jangAwards: jangAwards, jangElig: jangElig, jangScore: jangScore, jangYears: jangYears,
    PAY: PAY, mtPay: mtPay, BANDS: BANDS, bandOf: bandOf, groupFor: groupFor, groupName: groupName, r3: r3
  };
})(typeof window !== 'undefined' ? window : globalThis);
