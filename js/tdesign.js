/* 사또샘의 수업연구소 · 제목 디자인 (제목 분석 안, 코드 없이 누구나, 기기 안에서만 그려요) */
(function () {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const KEY = 'satto_td', SKEY = 'satto_tdSaved', LKEY = 'satto_tdLink';
  const W = 1600, P = 84;

  // 톤앤매너: [이름, 강조 색, 짙은 색]
  const TONES = [
    ['사또 노랑', '#FFCF00', '#100D0D'], ['믿음 남색', '#1E6FD9', '#0E2A47'], ['자람 초록', '#2E9D5B', '#123B27'],
    ['따뜻한 주황', '#F07A2A', '#3A2416'], ['창의 보라', '#7A5AF8', '#271C4A'], ['열정 빨강', '#D7263D', '#2B1114']
  ];
  // 배치 유형: [키, 이름, 설명, 어울리는 글꼴, 묶음]
  const STY = [
    ['center', '가운데 정석', '위아래 줄로 단정하게', 'g', 'mid'],
    ['myeong', '명조 단정', '명조체와 겹줄', 'm', 'mid'],
    ['box', '테두리 상자', '제목을 상자에 담기', 'h', 'mid'],
    ['bar', '왼쪽 막대', '왼쪽 정렬 + 세로 막대', 'g', 'left'],
    ['band', '위 띠', '대회 이름을 색 띠에', 'g', 'left'],
    ['weight', '두께 대비', '앞은 가늘게, 핵심은 굵게', 'g', 'left'],
    ['acro', '약자 크게', '영어 약자를 글자 타일로', 'g', 'key'],
    ['hl', '형광펜', '핵심 말에 형광펜', 'g', 'key'],
    ['dark', '어두운 바탕', '짙은 바탕에 흰 글자', 'h', 'key']
  ];
  const GROUPS = [['mid', '가운데 정렬형', '제목을 가운데에 두고 위아래를 정돈해요'], ['left', '왼쪽 정렬형', '읽기 시작점이 분명해 긴 제목에 좋아요'], ['key', '핵심 강조형', '약자·핵심 말이 먼저 눈에 들어와요']];
  // 유형마다 보여 줄 예시 (지어낸 제목이에요. 실제 수상작 제목이 아님)
  const SAMPLE = {
    center: { title: '함께 묻고 답하는 질문 릴레이 수업으로 기르는 학습자 주도성', sub: '질문 만들기 3단계를 중심으로', key: '질문 릴레이', label: '2027 수업혁신사례연구대회 · 초등', tone: 1 },
    myeong: { title: '고전 읽기와 쓰기를 잇는 깊이 읽기 수업으로 키우는 인문적 소양', sub: '한 학기 한 권 읽기를 중심으로', key: '깊이 읽기', label: '2027 수업혁신사례연구대회 · 중등 국어', tone: 0 },
    box: { title: '놀이로 배우는 한글 놀이터 수업으로 기초 문해력 다지기', sub: '', key: '한글 놀이터', label: '2027 수업혁신사례연구대회 · 초등 1학년', tone: 3 },
    bar: { title: '데이터로 말하는 AI 융합 수학 수업으로 문제해결력 신장', sub: '실생활 자료 탐구를 중심으로', key: 'AI 융합', label: '2027 수업혁신사례연구대회 · 중등 수학', tone: 1 },
    band: { title: '생태 감수성을 키우는 우리 마을 숲 탐구 프로젝트', sub: '사계절 관찰 일지를 중심으로', key: '숲 탐구', label: '2027 수업혁신사례연구대회 · 초등 과학', tone: 2 },
    weight: { title: '스스로 계획하고 함께 성찰하는 배움 일지를 통한 자기주도 학습 역량 기르기', sub: '', key: '배움 일지', label: '2027 수업혁신사례연구대회 · 중등', tone: 4 },
    acro: { title: 'B.R.I.D.G.E. 프로젝트로 잇는 교과 간 융합적 사고력 기르기', sub: '여섯 단계 융합 수업을 중심으로', key: 'B.R.I.D.G.E.', label: '2027 수업혁신사례연구대회 · 중등 융합', tone: 0 },
    hl: { title: '실패해도 괜찮아! 메이커 수업으로 키우는 회복탄력성', sub: '만들고 고치는 수업을 중심으로', key: '메이커 수업', label: '2027 수업혁신사례연구대회 · 중등 기술', tone: 5 },
    dark: { title: 'STEP UP 토론 수업으로 기르는 민주 시민 역량', sub: '한 걸음씩 오르는 토론 4단계', key: 'STEP UP', label: '2027 수업혁신사례연구대회 · 중등 사회', tone: 0 }
  };
  const FONTS = [['auto', '유형 기본'], ['g', '고딕'], ['m', '명조'], ['h', '헤드라인'], ['r', '둥근'], ['p', '손글씨']];
  const FX = [['none', '없음'], ['shadow', '그림자'], ['sticker', '흰 테두리'], ['d3', '입체']];
  const KFX = [['auto', '자동'], ['color', '색 글자'], ['hl', '형광펜'], ['ul', '밑줄'], ['box', '색 상자'], ['none', '강조 안 함']];
  const IPOS = [['none', '안 넣음'], ['top', '위'], ['left', '왼쪽'], ['right', '오른쪽']];
  const ISTY = [['circle', '원 안'], ['square', '네모 안'], ['line', '선만']];
  const NOT_ACR = /^(AI|IT|ICT|SW|IB|PBL|UDL|STEAM|ESG|SDGS?|VR|AR|XR|UCC|QR|K)$/i;

  let T, ctx, view, PIC = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DEF = { title: '', sub: '', key: '', label: '2027 수업혁신사례연구대회', school: '', tone: 0, c1: '', font: 'auto', wt: 900, size: 100, subSize: 100, fx: 'none', kfx: 'auto', icon: '', iconPos: 'none', iconSty: 'circle', bg: 'none', sty: 'center', keyAuto: true, tab: 'text' };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (_) { } }
  function load(pre) {
    let t = null; try { t = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { }
    t = Object.assign({}, DEF, t || {});
    if (pre && pre !== t.pre) { t.title = pre; t.pre = pre; t.keyAuto = true; }
    if (t.keyAuto) t.key = acros(t.title)[0] || t.key || '';
    return t;
  }
  function acros(t) { return (String(t).match(/(?:[A-Z]\.){3,}|[A-Z][A-Za-z]*[A-Z](?:[-·.][A-Z]+)*\.?/g) || []).filter(x => !NOT_ACR.test(x) && x.replace(/[^A-Z]/g, '').length >= 3); }

  // ---------- 색 ----------
  function hex(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); const n = m ? parseInt(m[1], 16) : 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(c) { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; }
  function onC(c) { return lum(c) > .45 ? '#100D0D' : '#FFFFFF'; }
  function rgba(c, a) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }
  function pal(t) { t = t || T; const k = TONES[t.tone] || TONES[0]; const c1 = t.c1 || k[1]; return { c1, c2: t.c1 ? (lum(t.c1) > .3 ? '#100D0D' : t.c1) : k[2], ink: '#100D0D', mute: '#5E5E5E' }; }
  // 흰 바탕에서 읽히는 강조 색 (노랑처럼 밝으면 짙은 색)
  function readable(p) { return lum(p.c1) > .5 ? p.c2 : p.c1; }

  // ---------- 글꼴 ----------
  const FAM = {
    g: `"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`,
    m: `"Nanum Myeongjo", "Noto Serif KR", serif`, h: `"Black Han Sans", "Pretendard Variable", sans-serif`,
    r: `"Jua", "Pretendard Variable", sans-serif`, p: `"Nanum Pen Script", "Pretendard Variable", cursive`
  };
  function fnt(f, wt, px) { if (f === 'h' || f === 'r' || f === 'p') return `400 ${px}px ${FAM[f]}`; if (f === 'm') return `${wt >= 700 ? 800 : 400} ${px}px ${FAM.m}`; return `${wt} ${px}px ${FAM.g}`; }
  let fontsP = null;
  function loadFonts() {
    if (fontsP) return fontsP;
    fontsP = new Promise(r => {
      if ($('#td-fonts')) return r();
      const l = document.createElement('link'); l.id = 'td-fonts'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Jua&family=Nanum+Myeongjo:wght@400;800&family=Nanum+Pen+Script&display=swap';
      l.onload = l.onerror = () => r(); setTimeout(r, 4000); document.head.appendChild(l);
    });
    return fontsP;
  }
  let lastTxt = null;
  async function needFonts(txt) {
    await loadFonts(); if (!document.fonts || txt === lastTxt) return; lastTxt = txt;
    const fs = ['g', 'm', 'h', 'r', 'p'].map(f => fnt(f, 900, 40)).concat([fnt('g', 400, 40), fnt('g', 700, 40), fnt('g', 500, 40), fnt('m', 400, 40)]);
    try { await Promise.race([Promise.all(fs.map(f => document.fonts.load(f, txt))), new Promise(r => setTimeout(r, 4000))]); } catch (_) { }
  }

  // ---------- 픽토그램 (앱의 data/picto.json, 7,700개) ----------
  async function picto() { if (PIC) return PIC; try { PIC = await fetch('data/picto.json?v=2').then(r => r.json()); } catch (_) { PIC = { i: {}, ko: {} }; } return PIC; }
  function picSearch(q) {
    if (!PIC) return []; q = String(q || '').trim(); const out = [];
    const add = n => { if (PIC.i[n] && out.indexOf(n) < 0) out.push(n); };
    if (!q) { ['message-circle-question-mark', 'lightbulb', 'users', 'sprout', 'rocket', 'puzzle', 'book-open', 'target', 'sparkles', 'handshake', 'brain', 'trophy'].forEach(add); return out; }
    Object.keys(PIC.ko).forEach(k => { if (k.indexOf(q) >= 0 || q.indexOf(k) >= 0) PIC.ko[k].forEach(add); });
    const lq = q.toLowerCase(); Object.keys(PIC.i).forEach(n => { if (out.length < 36 && (n.indexOf(lq) >= 0 || (PIC.t && PIC.t[n] && PIC.t[n].indexOf(lq) >= 0))) add(n); });
    return out.slice(0, 36);
  }
  const imgCache = {};
  function iconImg(name, color) {
    const k = name + color; if (imgCache[k]) return imgCache[k];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(PIC && PIC.i[name]) || ''}</svg>`;
    const im = new Image();
    imgCache[k] = new Promise(r => { im.onload = () => r(im); im.onerror = () => r(null); });
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return imgCache[k];
  }

  // ---------- 글 줄 나누기 ----------
  const GOOD_END = /(통한|위한|활용한|기반|중심의|중심으로|으로|에서|하는|하며|하고|잇는|및|와|과|의|로)$/;
  function wrap(c, text, maxW, maxL) {
    const words = String(text || '').trim().split(/[ \t\n]+/).filter(Boolean); if (!words.length) return [];
    const wid = s => c.measureText(s).width;
    if (wid(words.join(' ')) <= maxW) return [words.join(' ')];
    let best = null; const N = words.length;
    for (let n = 2; n <= Math.min(maxL, N); n++) {
      const tries = [];
      (function rec(start, left, acc) {
        if (left === 1) { tries.push(acc.concat([words.slice(start).join(' ')])); return; }
        for (let i = start + 1; i <= N - left + 1; i++) rec(i, left - 1, acc.concat([words.slice(start, i).join(' ')]));
      })(0, n, []);
      tries.forEach(L => {
        const ws = L.map(wid); if (Math.max.apply(null, ws) > maxW) return;
        let sc = Math.max.apply(null, ws) - Math.min.apply(null, ws) * .6;
        L.slice(0, -1).forEach(l => { if (GOOD_END.test(l)) sc -= maxW * .12; });
        if (!best || sc < best.sc) best = { sc, L };
      });
      if (best) return best.L;
    }
    return null;
  }
  function fit(c, text, f, wt, px, maxW, maxL) {
    for (let k = 0; k < 16; k++) { c.font = fnt(f, wt, px); const L = wrap(c, text, maxW, maxL); if (L) return { L, px }; px = Math.round(px * .93); }
    c.font = fnt(f, wt, px); return { L: [text], px };
  }
  function runs(t, line) {
    const k = (t.key || '').trim().replace(/ /g, '\u00A0'); if (!k) return [{ t: line }];
    const out = []; let i = 0, j;
    while ((j = line.indexOf(k, i)) >= 0) { if (j > i) out.push({ t: line.slice(i, j) }); out.push({ t: k, k: 1 }); i = j + k.length; }
    if (i < line.length) out.push({ t: line.slice(i) });
    return out;
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  // 글자 효과를 넣어 한 조각 그리기
  function txt(c, t, s, x, y, color, px, fx, dark) {
    const p = pal(t);
    if (fx === 'shadow') { c.fillStyle = dark ? 'rgba(0,0,0,.55)' : rgba(p.c1, lum(p.c1) > .5 ? .9 : .35); c.fillText(s, x + px * .055, y + px * .055); }
    if (fx === 'd3') { c.fillStyle = dark ? '#000000' : (lum(p.c1) > .5 ? p.c1 : p.c2); for (let i = 6; i >= 1; i--) c.fillText(s, x + i * px * .011, y + i * px * .011); }
    if (fx === 'sticker') { c.save(); c.lineJoin = 'round'; c.lineWidth = px * .18; c.strokeStyle = dark ? p.c2 : '#FFFFFF'; if (!dark) { c.shadowColor = 'rgba(0,0,0,.32)'; c.shadowBlur = px * .1; c.shadowOffsetY = px * .03; } c.strokeText(s, x, y); c.restore(); }
    c.fillStyle = color; c.fillText(s, x, y);
  }
  // 한 줄: o = {f, wt, px, color, x, y, align, key, dark, fx}
  function line(c, t, s, o) {
    c.font = fnt(o.f, o.wt, o.px); c.textBaseline = 'alphabetic';
    if ('letterSpacing' in c) c.letterSpacing = (o.f === 'g' && o.px > 60) ? '-2px' : '0px';
    const rs = runs(t, s), ws = rs.map(r => c.measureText(r.t).width), tw = ws.reduce((a, b) => a + b, 0);
    let x = o.align === 'center' ? o.x - tw / 2 : o.align === 'right' ? o.x - tw : o.x;
    const p = pal(t); let km = o.key || 'none';
    if (km === 'auto') km = (t.kfx && t.kfx !== 'auto') ? t.kfx : (lum(p.c1) > .5 && !o.dark ? 'hl' : 'color');
    rs.forEach((r, i) => {
      let col = o.color;
      if (r.k && km !== 'none') {
        if (km === 'hl') { c.fillStyle = rgba(p.c1, o.dark ? .9 : .8); c.fillRect(x - 4, o.y - o.px * .34, ws[i] + 8, o.px * .42); if (o.dark) col = '#100D0D'; }
        else if (km === 'ul') { c.fillStyle = p.c1; c.fillRect(x, o.y + o.px * .1, ws[i], Math.max(6, o.px * .09)); }
        else if (km === 'box') { rr(c, x - o.px * .1, o.y - o.px * .86, ws[i] + o.px * .2, o.px * 1.1, o.px * .16); c.fillStyle = p.c1; c.fill(); col = onC(p.c1); }
        else if (km === 'color') col = o.dark ? p.c1 : readable(p);
      }
      txt(c, t, r.t, x, o.y, col, o.px, r.k && km === 'box' && o.fx === 'sticker' ? 'none' : o.fx, o.dark); x += ws[i];
    });
    return tw;
  }
  function lines(c, t, L, o) { let y = o.y; L.forEach(l => { line(c, t, l, Object.assign({}, o, { y: y + o.px * .82 })); y += o.px * (o.lh || 1.3); }); return y - o.px * ((o.lh || 1.3) - 1); }
  function sub(c, t, s, o) {
    if (!s) return o.y; if (o.f !== 'g' && o.f !== 'm') o = Object.assign({}, o, { f: 'g' });
    const px = Math.round(o.px * (t.subSize || 100) / 100), r = fit(c, s, o.f, o.wt || 500, px, o.maxW, 2);
    return lines(c, t, r.L, Object.assign({}, o, { px: r.px, key: 'none', lh: 1.35, fx: 'none' }));
  }
  function pill(c, s, x, y, o) {
    c.font = fnt('g', 800, o.px); if ('letterSpacing' in c) c.letterSpacing = '0px';
    const w = c.measureText(s).width + o.px * 1.3, h = o.px * 1.8, x0 = o.align === 'center' ? x - w / 2 : x;
    rr(c, x0, y, w, h, h / 2); if (o.fill) { c.fillStyle = o.fill; c.fill(); } if (o.stroke) { c.lineWidth = 4; c.strokeStyle = o.stroke; c.stroke(); }
    c.fillStyle = o.color; c.textAlign = 'left'; c.fillText(s, x0 + o.px * .65, y + h / 2 + o.px * .36); return y + h;
  }

  // ---------- 유형별 그리기: 큰 캔버스에 그리고 높이를 돌려줌 ----------
  function draw(c, t) {
    const sty = t.sty, p = pal(t), s = STY.find(x => x[0] === sty) || STY[0];
    const f = t.font === 'auto' ? s[3] : t.font, kw = (t.key || '').trim(), mw = W - P * 2;
    let title = (t.title || '').trim() || '보고서 제목을 적어 주세요'; if (kw && kw.indexOf(' ') > 0) title = title.split(kw).join(kw.replace(/ /g, '\u00A0'));
    const subT = (t.sub || '').trim(), lab = (t.label || '').trim(), Z = (t.size || 100) / 100, wt = t.wt || 900, fx = t.fx || 'none';
    let y = P, bg = null;
    const TT = (o) => { const r = fit(c, title, f, o.wt || wt, Math.round(o.px * Z), o.maxW || mw, o.maxL || 3); return lines(c, t, r.L, Object.assign({ f, wt, color: p.c2, lh: f === 'p' ? 1.1 : 1.28, key: 'auto', fx }, o, { px: r.px })); };
    const LAB = (al, x) => { line(c, t, lab, { f: 'g', wt: 700, px: 40, color: p.mute, x, y: y + 34, align: al }); y += 74; };
    if (sty === 'center') {
      if (lab) LAB('center', W / 2);
      c.fillStyle = p.c2; c.fillRect(P, y, mw, 4); y += 52;
      y = TT({ px: 104, x: W / 2, y, align: 'center' }); y += 36;
      if (subT) { y = sub(c, t, '- ' + subT + ' -', { f, px: 50, color: '#3F3F3F', x: W / 2, y, align: 'center', maxW: mw }); y += 44; }
      c.fillStyle = p.c2; c.fillRect(P, y, mw, 4); y += 4;
    } else if (sty === 'acro') {
      const k = (t.key || '').replace(/[^A-Za-z0-9가-힣]/g, '').slice(0, 8);
      if (lab) { LAB('center', W / 2); y += 4; }
      if (k) {
        const n = k.length, g = 18, s0 = Math.min(190, (mw - g * (n - 1)) / n), x0 = W / 2 - (s0 * n + g * (n - 1)) / 2;
        [...k].forEach((ch, i) => {
          const fill = i % 2 ? p.c2 : p.c1; rr(c, x0 + i * (s0 + g), y, s0, s0, s0 * .18); c.fillStyle = fill; c.fill();
          c.font = fnt(f === 'm' || f === 'p' ? 'g' : f, 900, s0 * .62); c.fillStyle = onC(fill); c.textAlign = 'center'; c.fillText(ch, x0 + i * (s0 + g) + s0 / 2, y + s0 * .72); c.textAlign = 'left';
        });
        y += s0 + 54;
      }
      y = TT({ px: k ? 80 : 104, wt: Math.min(wt, 800), x: W / 2, y, align: 'center', color: p.ink }); y += 30;
      if (subT) y = sub(c, t, subT, { f, px: 46, color: p.mute, x: W / 2, y, align: 'center', maxW: mw });
    } else if (sty === 'band') {
      const bh = 132; c.fillStyle = p.c1; c.fillRect(0, 0, W, bh);
      line(c, t, lab || subT || ' ', { f: 'g', wt: 800, px: 46, color: onC(p.c1), x: P, y: bh / 2 + 17, align: 'left' });
      y = bh + 66; y = TT({ px: 104, x: P, y, align: 'left' }); y += 34;
      if (subT && lab) y = sub(c, t, subT, { f, px: 50, color: p.mute, x: P, y, align: 'left', maxW: mw });
    } else if (sty === 'bar') {
      const x = P + 66, top = y;
      if (lab) { line(c, t, lab, { f: 'g', wt: 800, px: 42, color: readable(p), x, y: y + 36, align: 'left' }); y += 78; }
      y = TT({ px: 100, x, y, align: 'left', maxW: mw - 66 }); y += 30;
      if (subT) y = sub(c, t, subT, { f, px: 48, color: p.mute, x, y, align: 'left', maxW: mw - 66 });
      c.fillStyle = p.c1; c.fillRect(P, top, 22, y - top);
    } else if (sty === 'weight') {
      const ws = title.split(/[ \t\n]+/); let cut = -1;
      for (let i = ws.length - 2; i >= 1; i--) if (/(통한|위한|활용한|기반|중심의|으로|하는)$/.test(ws[i])) { cut = i; break; }
      if (cut < 0) cut = Math.max(0, Math.floor(ws.length / 2) - 1);
      const front = ws.slice(0, cut + 1).join(' '), back = ws.slice(cut + 1).join(' ');
      if (lab) LAB('left', P);
      const a = fit(c, front, f, 400, Math.round(74 * Z), mw, 2); y = lines(c, t, a.L, { f, wt: 400, px: a.px, color: '#4A4A4A', x: P, y, align: 'left', lh: 1.3, key: 'auto', fx: 'none' }); y += 22;
      const b = fit(c, back, f, wt, Math.round(120 * Z), mw, 2); y = lines(c, t, b.L, { f, wt, px: b.px, color: p.c2, x: P, y, align: 'left', lh: 1.22, key: 'auto', fx }); y += 26;
      c.fillStyle = p.c1; c.fillRect(P, y, 160, 14); y += 14 + 34;
      if (subT) y = sub(c, t, subT, { f, px: 48, color: p.mute, x: P, y, align: 'left', maxW: mw });
    } else if (sty === 'box') {
      const top = y + 40, ip = 76; y = top + ip + 20;
      y = TT({ px: 96, x: W / 2, y, align: 'center', maxW: mw - ip * 2 }); y += ip;
      c.lineWidth = 8; c.strokeStyle = p.c2; rr(c, P + 6, top, mw - 12, y - top, 40); c.stroke();
      if (lab) { c.font = fnt('g', 800, 40); const tw = c.measureText(lab).width + 52; c.clearRect(W / 2 - tw / 2 - 16, top - 10, tw + 32, 20); pill(c, lab, W / 2, top - 36, { px: 40, fill: p.c1, color: onC(p.c1), align: 'center' }); }
      y += 40;
      if (subT) y = sub(c, t, '- ' + subT + ' -', { f, px: 48, color: '#3F3F3F', x: W / 2, y, align: 'center', maxW: mw });
    } else if (sty === 'dark') {
      bg = lum(p.c2) < .08 ? p.c2 : '#100D0D'; y += 16;
      if (lab) y = pill(c, lab, W / 2, y, { px: 38, stroke: p.c1, color: p.c1, align: 'center' }) + 54;
      y = TT({ px: 104, x: W / 2, y, align: 'center', color: '#FFFFFF', dark: 1 }); y += 34;
      c.fillStyle = p.c1; c.fillRect(W / 2 - 70, y, 140, 10); y += 50;
      if (subT) y = sub(c, t, subT, { f, px: 48, color: '#CFCFCF', x: W / 2, y, align: 'center', maxW: mw });
      y += 16;
    } else if (sty === 'myeong') {
      c.fillStyle = p.c2; c.fillRect(P, y, mw, 6); c.fillRect(P, y + 14, mw, 2); y += 16;
      if (lab) { y += 40; line(c, t, lab, { f: f === 'g' ? 'g' : 'm', wt: 400, px: 42, color: p.mute, x: W / 2, y: y + 34, align: 'center' }); y += 48; }
      y += 46; y = TT({ px: 98, x: W / 2, y, align: 'center', lh: 1.34 }); y += 40;
      if (subT) { y = sub(c, t, '― ' + subT + ' ―', { f: f === 'g' ? 'g' : 'm', wt: 400, px: 48, color: '#3F3F3F', x: W / 2, y, align: 'center', maxW: mw }); y += 10; }
      y += 46; c.fillStyle = p.c2; c.fillRect(P, y, mw, 2); c.fillRect(P, y + 10, mw, 6); y += 16;
    } else if (sty === 'hl') {
      if (lab) { LAB('left', P); y += 6; }
      const tt = Object.assign({}, t, { kfx: t.kfx === 'auto' ? 'hl' : t.kfx });
      const r = fit(c, title, f, wt, Math.round(106 * Z), mw, 3); y = lines(c, tt, r.L, { f, wt, px: r.px, color: p.ink, x: P, y, align: 'left', lh: 1.28, key: 'auto', fx }); y += 36;
      if (subT) y = sub(c, t, subT, { f, px: 50, color: p.mute, x: P, y, align: 'left', maxW: mw });
    }
    return { h: Math.ceil(y + P), bg };
  }
  // 제목 그림: 글 덩이 + 픽토그램 자리. bgMode 'none'이면 배경 없음 (어두운 바탕 유형은 둥근 바탕째)
  async function render(t, scale, bgMode) {
    t = t || T; const big = document.createElement('canvas'); big.width = W; big.height = 2000;
    const c = big.getContext('2d'); const r = draw(c, t);
    let bw = W, bh = r.h, ix = 0, iy = 0, is = 0, tx = 0, ty = 0, tw = W, th = r.h;
    const pos = t.icon ? t.iconPos : 'none';
    if (pos === 'top') { is = 220; bh = r.h + is - 30; iy = P - 10; ty = is - 30; ix = (STY.find(x => x[0] === t.sty) || [])[4] === 'left' && t.sty !== 'band' ? P : (W - is) / 2; if (t.sty === 'band') { ty = 0; iy = r.h - 30; bh = r.h + is; } }
    if (pos === 'left' || pos === 'right') { is = Math.min(300, Math.max(180, r.h * .5)); const gap = 10; tw = W - is - gap - P * .6; th = r.h * tw / W; bh = Math.max(th, is + P); ty = (bh - th) / 2; iy = (bh - is) / 2; if (pos === 'left') { ix = P * .6; tx = ix + is + gap; } else { tx = 0; ix = tw + gap; } }
    const s = scale || 1, out = document.createElement('canvas'); out.width = Math.round(bw * s); out.height = Math.round(bh * s);
    const o = out.getContext('2d'); o.scale(s, s);
    if (r.bg) { o.fillStyle = r.bg; if (bgMode === 'white') o.fillRect(0, 0, bw, bh); else { rr(o, 0, 0, bw, bh, 36); o.fill(); } }
    else if (bgMode === 'white') { o.fillStyle = '#FFFFFF'; o.fillRect(0, 0, bw, bh); }
    o.imageSmoothingQuality = 'high'; o.drawImage(big, 0, 0, W, r.h, tx, ty, tw, th);
    if (is) {
      const p = pal(t), ist = t.iconSty || 'circle', dark = !!r.bg, fill = p.c1;
      if (ist !== 'line') { o.fillStyle = fill; if (ist === 'circle') { o.beginPath(); o.arc(ix + is / 2, iy + is / 2, is / 2, 0, Math.PI * 2); o.fill(); } else { rr(o, ix, iy, is, is, is * .22); o.fill(); } }
      const im = await iconImg(t.icon, ist === 'line' ? (dark ? p.c1 : readable(p)) : onC(fill)); const pad = ist === 'line' ? 0 : is * .2;
      if (im) o.drawImage(im, ix + pad, iy + pad, is - pad * 2, is - pad * 2);
    }
    return out;
  }
  async function cover(t, scale) {
    t = t || T; const s = scale || 1, cw = 1240, ch = 1754, cv = document.createElement('canvas'); cv.width = cw * s; cv.height = ch * s;
    const c = cv.getContext('2d'); c.scale(s, s); c.fillStyle = '#fff'; c.fillRect(0, 0, cw, ch);
    const b = await render(t, 1, 'none'), bw = 1080, bh = b.height * bw / b.width; c.drawImage(b, (cw - bw) / 2, Math.max(200, 560 - bh / 2), bw, bh);
    c.textAlign = 'center'; c.fillStyle = '#100D0D'; c.font = fnt('g', 700, 40);
    const sc = (t.school || '').trim(); c.fillText(sc || 'OO학교  교사 OOO', cw / 2, 1540);
    if (!sc) { c.fillStyle = '#9A9A9A'; c.font = fnt('g', 500, 26); c.fillText('학교·이름 칸을 채우면 여기에 들어가요', cw / 2, 1590); }
    return cv;
  }

  // ---------- 저장 · 설계실 연동 ----------
  function savedList() { try { const l = JSON.parse(localStorage.getItem(SKEY) || '[]'); return Array.isArray(l) ? l : []; } catch (_) { return []; } }
  function linkGet() { try { return JSON.parse(localStorage.getItem(LKEY) || 'null'); } catch (_) { return null; } }
  async function saveNow() {
    const th = (await render(T, .25, 'white')).toDataURL('image/jpeg', .8), png = (await render(T, .5, 'none')).toDataURL('image/png');
    const keep = Object.assign({}, T); delete keep.tab;
    let l = savedList().filter(x => x.T && !(x.T.title === T.title && x.T.sty === T.sty));
    l.unshift({ id: Date.now().toString(36), at: Date.now(), T: keep, th }); l = l.slice(0, 12);
    const p = pal();
    const link = { title: T.title.trim(), sub: T.sub.trim(), key: T.key.trim(), c1: p.c1, c2: p.c2, font: T.font, sty: T.sty, png, at: Date.now() };
    try { localStorage.setItem(SKEY, JSON.stringify(l)); localStorage.setItem(LKEY, JSON.stringify(link)); }
    catch (_) { try { delete link.png; localStorage.setItem(SKEY, JSON.stringify(l.slice(0, 6))); localStorage.setItem(LKEY, JSON.stringify(link)); } catch (__) { return ctx.toast('기기 저장 공간이 부족해요.'); } }
    ctx.toast('저장했어요. 설계실 메뉴마다 이 제목이 들어가요.'); bridge();
  }
  // 설계실 메뉴별로 넘어가는 것
  function bridgeRows() {
    const L = linkGet();
    if (!L) return `<div class="td-br off"><div class="td-brh"><b>설계실로 이어가기</b></div><p class="small mute" style="margin:0">[저장]을 누르면 이 제목이 설계실의 톤앤매너·강조 글자·연구 모형·요약서·한글 내보내기에 미리 들어가요.</p></div>`;
    const k = L.key || '', sw = `<i class="td-sw" style="background:${L.c1}"></i><i class="td-sw" style="background:${L.c2}"></i>`, ac = k.replace(/[^A-Z]/g, '');
    const rows = [
      ['톤앤매너', `${sw}제목 색으로 보고서 색을 시작해요`],
      ['강조 글자', k ? `'${esc(k)}'를 강조할 말로 넣어 둬요` : '강조할 말을 정하면 넣어 둬요'],
      ['연구 모형', ac.length >= 3 ? `모형 이름 '${esc(k)}', 글자 칸 ${[...ac].join('·')}` : '모형 이름에 제목의 핵심 말을 넣어 둬요'],
      ['요약서', '요약서 쪽 맨 위 띠에 이 제목이 들어가요'],
      ['한글 내보내기', '머리말 연구 제목 칸이 이 제목으로 채워져요']
    ];
    return `<div class="td-br"><div class="td-brh"><b>설계실로 이어가기</b><span class="tiny mute">저장한 제목: ${esc(L.title.slice(0, 18))}${L.title.length > 18 ? '…' : ''}</span></div>
      <ol>${rows.map(r => `<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ol>
      <a class="btn yellow" href="#/design">설계실에서 보고서 기획 이어가기 ›</a><p class="tiny mute" style="margin:0">설계실(수업 설계)은 3월 1일부터 책 코드로 열려요.</p></div>`;
  }
  function bridge() { const b = $('#td-bridge', view); if (b) b.innerHTML = bridgeRows(); }

  // ---------- 화면 ----------
  function top(mode) {
    return `<section class="sec stack" style="gap:12px;padding-bottom:4px">
      <div class="td-switch" role="tablist" aria-label="제목 분석 메뉴"><a role="tab" href="#/search" aria-selected="false">제목 분석</a><a role="tab" class="on" href="#/title" aria-selected="true">제목 디자인 <em>NEW</em></a></div>
      ${mode === 'edit' ? `<div class="between"><a class="link small" href="#/title">‹ 유형 다시 고르기</a><span class="td-free">코드 없이 무료</span></div>` : ''}
    </section>`;
  }
  function gallery() {
    const sv = savedList();
    view.innerHTML = `<div class="td">${top('pick')}
      <section class="sec stack" style="gap:6px;padding-top:8px">
        <h2 style="margin:0">어떤 표지 제목으로 갈까요?</h2>
        <p class="lead small" style="margin:0">1등급 보고서 표지에서 볼 수 있는 제목 배치를 유형별로 모았어요. 유형을 누르면 내 제목으로 바로 편집해요.</p>
        <p class="tiny mute" style="margin:0">카드 속 제목은 배치를 보여 주려고 지어낸 예시예요.</p>
      </section>
      <section class="sec"><div class="td-mine"><label class="lb" for="td-title0">내 보고서 제목</label>
        <textarea class="inp td-ta" id="td-title0" rows="2" maxlength="120" placeholder="제목 분석에서 적은 초안이 들어와요. 비워 두면 예시로 시작해요." data-td="title">${esc(T.title)}</textarea></div></section>
      ${sv.length ? `<section class="sec"><div class="between"><b class="td-h">저장한 제목 ${sv.length}</b><span class="tiny mute">눌러서 이어 고치기</span></div><div class="td-saved">${sv.map((x, i) => `<button type="button" class="td-sv" data-tdo="open" data-v="${i}"><img src="${x.th}" alt=""><small>${esc((x.T.title || '').slice(0, 22))}</small></button>`).join('')}</div></section>` : ''}
      ${GROUPS.map(g => `<section class="sec"><div class="td-gh"><b>${g[1]}</b><span>${g[2]}</span></div>
        <div class="td-grid">${STY.filter(s => s[4] === g[0]).map(s => `<button type="button" class="td-card" data-tdo="pick" data-v="${s[0]}"><span class="td-img" data-img="${s[0]}"></span><span class="td-nm"><b>${s[1]}</b><small>${s[2]}</small></span><span class="td-use">이 유형으로 편집 ›</span></button>`).join('')}</div></section>`).join('')}
      ${ctx.foot ? ctx.foot() : ''}</div>`;
    (async () => {
      await needFonts(Object.values(SAMPLE).map(x => x.title + x.sub + x.label).join(''));
      for (const el of $$('.td-img', view)) { const k = el.dataset.img, sm = Object.assign({}, DEF, SAMPLE[k], { sty: k, keyAuto: false }); const cv = await render(sm, .42, 'white'); el.innerHTML = ''; el.appendChild(cv); }
    })();
  }
  const seg = (act, list, cur) => `<div class="td-seg">${list.map(x => `<button type="button" class="${String(cur) === String(x[0]) ? 'on' : ''}" data-tdo="${act}" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  function panel() {
    const p = pal(), ac = acros(T.title), tab = T.tab || 'text';
    if (tab === 'text') return `
      <div class="field"><label class="lb" for="td-title">보고서 제목</label><textarea class="inp td-ta" id="td-title" maxlength="120" rows="3" data-td="title">${esc(T.title)}</textarea></div>
      <div class="field"><label class="lb" for="td-key">강조할 말 <span class="mute small" style="font-weight:500">제목 속 말 그대로</span></label>
        <input class="inp" id="td-key" maxlength="20" placeholder="예: SPARK, 질문" value="${esc(T.key)}" data-td="key">
        ${ac.length ? `<div class="chips">${ac.map(a => `<button type="button" class="chip s ${a === T.key ? 'on' : ''}" data-tdo="key" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div>` : ''}</div>
      <div class="field"><label class="lb" for="td-sub">부제 <span class="mute small" style="font-weight:500">선택</span></label><input class="inp" id="td-sub" maxlength="60" placeholder="예: 질문 만들기 수업을 중심으로" value="${esc(T.sub)}" data-td="sub"></div>
      <div class="field"><label class="lb" for="td-label">맨 위 작은 줄 <span class="mute small" style="font-weight:500">선택</span></label><input class="inp" id="td-label" maxlength="40" value="${esc(T.label)}" data-td="label"></div>`;
    if (tab === 'font') return `
      <div class="field"><span class="lb">글꼴</span>${seg('font', FONTS, T.font)}</div>
      ${(T.font === 'g' || (T.font === 'auto' && (STY.find(s => s[0] === T.sty) || [])[3] === 'g')) ? `<div class="field"><span class="lb">굵기</span>${seg('wt', [['500', '보통'], ['700', '굵게'], ['900', '아주 굵게']], T.wt)}</div>` : ''}
      <div class="field"><label class="lb" for="td-size">제목 크기 <b class="td-val" id="td-size-v">${T.size}%</b></label><input type="range" class="td-range" id="td-size" min="70" max="130" step="5" value="${T.size}" data-td="size"></div>
      <div class="field"><label class="lb" for="td-subsize">부제 크기 <b class="td-val" id="td-subsize-v">${T.subSize}%</b></label><input type="range" class="td-range" id="td-subsize" min="70" max="140" step="5" value="${T.subSize}" data-td="subSize"></div>`;
    if (tab === 'fx') return `
      <div class="field"><span class="lb">강조할 말 효과</span>${seg('kfx', KFX, T.kfx)}</div>
      <div class="field"><span class="lb">제목 글자 효과</span>${seg('fx', FX, T.fx)}<p class="tiny mute" style="margin:0">흰 테두리는 배경 없는 그림을 색 바탕 위에 올릴 때 잘 보여요.</p></div>`;
    if (tab === 'icon') return `
      <div class="field"><span class="lb">자리</span>${seg('ipos', IPOS, T.icon ? T.iconPos : 'none')}</div>
      <div class="field"><span class="lb">모양</span>${seg('isty', ISTY, T.iconSty)}</div>
      <div class="field"><label class="lb" for="td-iq">낱말로 찾기 <span class="mute small" style="font-weight:500">7,700개</span></label><input class="inp" id="td-iq" placeholder="질문, 협력, 성장, 생태…" value="${esc(T.iq || '')}" data-td="iq"><div class="td-icons" id="td-icons"></div></div>`;
    return `
      <div class="field"><span class="lb">톤앤매너</span>
        <div class="td-tones">${TONES.map((t, i) => `<button type="button" class="td-tone ${!T.c1 && T.tone === i ? 'on' : ''}" data-tdo="tone" data-v="${i}"><i style="background:${t[1]}"></i><i style="background:${t[2]}"></i><span>${t[0]}</span></button>`).join('')}
          <label class="td-tone ${T.c1 ? 'on' : ''}"><i style="background:${T.c1 || '#ffffff'};box-shadow:inset 0 0 0 1px #ccc"></i><span>직접 고르기</span><input type="color" value="${T.c1 || p.c1}" data-td="c1"></label></div></div>`;
  }
  function icons() { const g = $('#td-icons', view); if (!g) return; const L = picSearch(T.iq); g.innerHTML = L.length ? L.map(n => `<button type="button" class="${T.icon === n ? 'on' : ''}" data-tdo="icon" data-v="${n}" aria-label="${n}"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#100D0D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PIC.i[n]}</svg></button>`).join('') : '<p class="tiny mute">맞는 그림이 없어요. 다른 낱말로 찾아보세요.</p>'; }
  function editor() {
    const s = STY.find(x => x[0] === T.sty) || STY[0];
    view.innerHTML = `<div class="td td-ed">${top('edit')}
      <div class="td-two">
        <section class="sec td-stage">
          <div class="td-pvw"><div class="between"><b class="td-h"><span id="td-sname">${s[1]}</span> <span class="tiny mute" style="font-weight:600">실시간 미리 보기</span></b>${seg('bg', [['none', '배경 없음'], ['white', '흰 배경']], T.bg)}</div>
          <div class="td-prev ${T.bg === 'none' ? 'clear' : ''}" id="td-prev"></div></div>
          <div class="td-acts"><div class="td-btns"><button type="button" class="btn line" data-tdo="save">저장</button><button type="button" class="btn" data-tdo="dl">PNG 받기${T.bg === 'none' ? ' · 배경 없음' : ''}</button></div>
          <div class="td-btns2"><button type="button" class="btn line" data-tdo="copy">복사해서 한글에 붙이기</button><button type="button" class="btn line" data-tdo="cover">A4 표지에 놓아 보기</button></div></div>
        </section>
        <section class="sec td-ctl">
          <div class="td-tabs" role="tablist">${[['text', '글자'], ['font', '글꼴·크기'], ['fx', '효과'], ['icon', '픽토그램'], ['color', '색']].map(x => `<button type="button" role="tab" class="${(T.tab || 'text') === x[0] ? 'on' : ''}" data-tdo="tab" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
          <div class="td-panel stack" id="td-panel">${panel()}</div>
          <div class="td-other"><span class="lb">유형 바꾸기</span><div class="td-sty">${STY.map(x => `<button type="button" class="${T.sty === x[0] ? 'on' : ''}" data-tdo="sty" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>
          <div id="td-bridge">${bridgeRows()}</div>
        </section>
      </div>${ctx.foot ? ctx.foot() : ''}</div>`;
    if (T.tab === 'icon') picto().then(icons);
    paint(true);
  }
  let rT = null, seq = 0;
  function paint(now) {
    clearTimeout(rT); rT = setTimeout(async () => {
      const my = ++seq; await needFonts([T.title, T.sub, T.label, T.key, T.school].join(' ')); if (T.icon) await picto(); if (my !== seq) return;
      const cv = await render(T, 1, T.bg); if (my !== seq) return;
      const pv = $('#td-prev', view); if (pv) { pv.innerHTML = ''; pv.appendChild(cv); }
    }, now ? 0 : 60);
  }
  function fname(tail) { const t = (T.title || '제목').replace(/[\\/:*?"<>|]/g, '').slice(0, 24); return `제목디자인_${t}${tail || ''}.png`; }
  function dl(cv, name) { cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }, 'image/png'); }
  async function copy(cv) {
    try { const b = await new Promise(r => cv.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); ctx.toast('복사했어요. 한글 표지에 붙여 넣으세요.'); }
    catch (_) { ctx.toast('이 브라우저는 그림 복사가 안 돼요. [PNG 받기]를 써 주세요.'); }
  }
  async function coverSheet() {
    const cv = await cover(T, .7);
    ctx.sheet(`<h2>A4 표지에 놓아 보기</h2><div class="td-a4"></div>
      <div class="field" style="margin:12px 0"><label class="lb" for="td-school">학교·이름 <span class="mute small" style="font-weight:500">표지에만 들어가요</span></label><input class="inp" id="td-school" maxlength="40" placeholder="예: OO중학교 교사 홍길동" value="${esc(T.school)}"></div>
      <button class="btn" type="button" id="td-dlc">표지째 PNG 받기</button>`);
    const box = $('.td-a4'); if (box) box.appendChild(cv);
    const inp = $('#td-school'); if (inp) inp.addEventListener('input', async e => { T.school = e.target.value; save(); const c2 = await cover(T, .7); const b = $('.td-a4'); if (b) { b.innerHTML = ''; b.appendChild(c2); } });
    const d = $('#td-dlc'); if (d) d.addEventListener('click', () => cover(T, 2).then(c3 => dl(c3, fname('_표지'))));
  }
  function bind() {
    view.oninput = e => {
      const k = e.target.dataset.td; if (!k) return;
      let v = e.target.value; if (k === 'size' || k === 'subSize') { v = +v; const o = $('#td-' + k.toLowerCase() + '-v', view); if (o) o.textContent = v + '%'; }
      T[k] = v;
      if (k === 'title' && T.keyAuto) { T.key = acros(T.title)[0] || ''; const ki = $('#td-key', view); if (ki) ki.value = T.key; }
      if (k === 'key') T.keyAuto = false;
      if (k === 'iq') { save(); return picto().then(icons); }
      if (k === 'c1') { $$('.td-tone', view).forEach(b => b.classList.remove('on')); e.target.closest('.td-tone').classList.add('on'); e.target.closest('.td-tone').querySelector('i').style.background = T.c1; }
      save(); if ($('#td-prev', view)) paint();
    };
    view.onclick = e => {
      const b = e.target.closest('[data-tdo]'); if (!b) return;
      const a = b.dataset.tdo, v = b.dataset.v;
      const reP = () => { const pn = $('#td-panel', view); if (pn) pn.innerHTML = panel(); if (T.tab === 'icon') picto().then(icons); };
      if (a === 'pick') {
        const sm = SAMPLE[v]; T.sty = v;
        if (!T.title.trim()) Object.assign(T, { title: sm.title, sub: sm.sub, key: sm.key, label: sm.label, keyAuto: false });
        if (!T.c1 && !T.toneSet) T.tone = sm.tone;
        T.font = 'auto'; T.tab = 'text'; save(); location.hash = '#/title?e=1'; return;
      }
      if (a === 'open') { const x = savedList()[+v]; if (x) { T = Object.assign({}, DEF, x.T, { tab: 'text' }); save(); location.hash = '#/title?e=1'; } return; }
      if (a === 'tab') { T.tab = v; save(); $$('.td-tabs button', view).forEach(x => x.classList.toggle('on', x === b)); return reP(); }
      if (a === 'sty') { T.sty = v; save(); $$('.td-sty button', view).forEach(x => x.classList.toggle('on', x === b)); const h = $('#td-sname', view); if (h) h.textContent = (STY.find(s => s[0] === v) || [])[1]; if (T.tab === 'font') reP(); return paint(true); }
      if (a === 'bg') { T.bg = v; save(); return editor(); }
      if (a === 'tone') { T.tone = +v; T.c1 = ''; T.toneSet = 1; save(); reP(); return paint(true); }
      if (a === 'font') { T.font = v; save(); reP(); return paint(true); }
      if (a === 'wt') { T.wt = +v; save(); reP(); return paint(true); }
      if (a === 'kfx') { T.kfx = v; save(); reP(); return paint(true); }
      if (a === 'fx') { T.fx = v; save(); reP(); return paint(true); }
      if (a === 'ipos') { T.iconPos = v; if (v !== 'none' && !T.icon) T.icon = 'lightbulb'; save(); reP(); return paint(true); }
      if (a === 'isty') { T.iconSty = v; save(); reP(); return paint(true); }
      if (a === 'icon') { T.icon = v; if (T.iconPos === 'none') T.iconPos = 'left'; save(); reP(); return paint(true); }
      if (a === 'key') { T.key = v; T.keyAuto = false; save(); reP(); return paint(true); }
      if (a === 'save') return saveNow();
      if (a === 'dl') return render(T, 1, T.bg).then(cv => dl(cv, fname(T.bg === 'none' ? '_배경없음' : '')));
      if (a === 'copy') return render(T, 1, 'white').then(copy);
      if (a === 'cover') return coverSheet();
    };
  }
  function mount(v, c, pre, mode) {
    view = v; ctx = c; T = load(pre); loadFonts(); bind();
    if (mode === 'edit') editor(); else gallery();
  }
  window.TD = { mount, render, cover, STY, SAMPLE, DEF, setT: x => { T = Object.assign({}, DEF, x); } };
})();
