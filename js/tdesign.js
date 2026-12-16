/* 사또샘의 수업연구소 · 제목 디자인 (제목 분석 안, 입장 코드로 열림, 기기 안에서만 그려요)
   1등급 보고서 표지 19편(2025 전국 우수작 + 2026)을 보고 정리: 표지는 모두 공식 양식이고
   차이는 '주제 칸' 안 제목, 특히 영어 약자를 꾸미는 방식에서 나요. 로고·배경 그림은 없어요. */
(function () {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const KEY = 'satto_td2', SKEY = 'satto_tdSaved', LKEY = 'satto_tdLink';
  let W = 1600; const P = 70;

  // 톤앤매너: [이름, 강조 색, 글자 색]
  const TONES = [
    ['검정 + 노랑', '#FFCF00', '#100D0D'], ['남색 + 하늘', '#2F8CFF', '#16295A'], ['초록 + 연두', '#2E9D5B', '#123B27'],
    ['주황 + 갈색', '#F07A2A', '#3A2416'], ['보라 + 분홍', '#8B5CF6', '#2A1F4D'], ['빨강 + 검정', '#E03A3E', '#151515']
  ];
  const RAIN = ['#E8423F', '#F59E0B', '#2E9D5B', '#1E6FD9', '#8B5CF6', '#EC4899'];
  // 유형: [키, 이름, 설명, 글꼴, 묶음, 약자 꾸밈, 비슷한 1등급 표지 수]
  const STY = [
    ['plain', '검정 글자 정석', '꾸밈 없이 굵은 글자로 단정하게', 'g', 'base', 'none', 7],
    ['mainsub', '큰 주제목 + 부제', '짧은 주제목을 크게, 풀이는 작게', 'h', 'base', 'color', 2],
    ['colon', '앞 구절 나누기', '쌍점 앞 구절을 작게 떼어 쓰기', 'g', 'base', 'color', 2],
    ['tile', '약자 색 타일', '약자 글자를 네모 타일에', 'g', 'acr', 'tile', 2],
    ['circle', '약자 색 동그라미', '약자 글자를 동그라미에', 'g', 'acr', 'circle', 2],
    ['rainbow', '글자마다 다른 색', '약자 글자를 한 자씩 다른 색으로', 'r', 'acr', 'rainbow', 6],
    ['pill', '알약 버튼', '약자를 재생 버튼처럼', 'g', 'acr', 'pill', 1],
    ['icon', '핵심어 색 + 아이콘', '앞뒤에 작은 그림, 핵심어는 색으로', 'g', 'acr', 'color', 8]
  ];
  const GROUPS = [['base', '글자로 승부하는 표지', '약자를 꾸미지 않거나 짜임으로 힘을 준 표지'], ['acr', '약자를 꾸민 표지', '약자를 색·도형으로 꾸며 눈에 띄게 한 표지']];
  // 유형마다 보여 줄 예시: 1등급 표지 짜임을 본떠 새로 지은 문장 (실제 수상작 제목 아님)
  const SAMPLE = {
    plain: { title: '학생 주도성의 열쇠를 여는 D.R.E.A.M. 과학 수업으로 탐구 역량 기르기', sub: '', key: 'D.R.E.A.M.', tone: 0 },
    mainsub: { title: 'ECO-MAP으로 우리 마을을 지켜라!', sub: '생태 지도 만들기로 키우는 초등 생태 시민 역량', key: 'ECO-MAP', tone: 2 },
    colon: { title: '교실에서 세상으로: TALK 토론 수업으로 민주 시민 역량 기르기', sub: '', key: 'TALK', tone: 1 },
    tile: { title: 'BRIDGE 융합 프로젝트로 교과의 벽을 넘어 협력적 문제해결력 기르기', sub: '', key: 'BRIDGE', tone: 5 },
    circle: { title: '질문 기반 STEP 모형으로 한 걸음씩 자라는 수학적 사고력', sub: '', key: 'STEP', tone: 1 },
    rainbow: { title: '함께 자라는 GROW 독서 프로젝트로 문해력과 공감 역량 키우기', sub: '', key: 'GROW', tone: 0 },
    pill: { title: '삶과 배움을 잇는 PLAY 체육 수업으로 건강한 공동체 역량 ON', sub: '', key: 'PLAY', tone: 4 },
    icon: { title: '질문이 피어나는 Q-LAB 탐구 수업으로 과학적 소양 UP', sub: '', key: 'Q-LAB', tone: 1, icon: 'message-circle-question-mark', icon2: 'trending-up', iconPos: 'both' }
  };
  const FONTS = [['auto', '유형 기본'], ['g', '고딕'], ['m', '명조'], ['h', '헤드라인'], ['r', '둥근'], ['p', '손글씨']];
  const FX = [['none', '없음'], ['shadow', '그림자'], ['sticker', '흰 테두리'], ['d3', '입체']];
  const KFX = [['auto', '유형 기본'], ['none', '꾸밈 없음'], ['color', '색 글자'], ['tile', '색 타일'], ['circle', '동그라미'], ['rainbow', '글자마다 색'], ['pill', '알약 버튼'], ['hl', '형광펜'], ['ul', '밑줄']];
  const IPOS = [['none', '안 넣음'], ['front', '제목 앞'], ['back', '제목 뒤'], ['both', '앞뒤 모두']];
  const ISTY = [['line', '선 그림'], ['circle', '동그라미 안']];
  const NOT_ACR = /^(AI|IT|ICT|SW|IB|PBL|UDL|STEAM|ESG|SDGS?|VR|AR|XR|UCC|QR|K|ON|UP)$/i;

  let T, ctx, view, PIC = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DEF = { title: '', sub: '', key: '', label: '', lv: '중등', subj: '○○', tone: 0, c1: '', font: 'auto', wt: 900, size: 100, subSize: 100, fx: 'none', kfx: 'auto', icon: 'message-circle-question-mark', icon2: 'trending-up', iconPos: 'none', iconSty: 'line', slot: 'front', bg: 'none', sty: 'plain', keyAuto: true, tab: 'text' };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (_) { } }
  function load(pre) {
    let t = null; try { t = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { }
    t = Object.assign({}, DEF, t || {});
    if (pre && pre !== t.pre) { t.title = pre; t.pre = pre; t.keyAuto = true; }
    if (t.keyAuto) t.key = acros(t.title)[0] || t.key || '';
    return t;
  }
  function acros(t) { return (String(t).match(/(?:[A-Z]\.){3,}|[A-Z0-9]*[A-Z][A-Za-z0-9]*[A-Z](?:[-·.&][A-Z]+)*\.?/g) || []).filter(x => !NOT_ACR.test(x) && x.replace(/[^A-Z]/g, '').length >= 3); }

  // ---------- 색 ----------
  function hex(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); const n = m ? parseInt(m[1], 16) : 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(c) { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; }
  function onC(c) { return lum(c) > .45 ? '#100D0D' : '#FFFFFF'; }
  function light(c, k) { const [r, g, b] = hex(c), m = v => Math.round(v * (1 - k) + 255 * k).toString(16).padStart(2, '0'); return '#' + m(r) + m(g) + m(b); }
  function dark(c, k) { const [r, g, b] = hex(c), m = v => Math.round(v * (1 - k) + 16 * k).toString(16).padStart(2, '0'); return '#' + m(r) + m(g) + m(b); }
  function rgba(c, a) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }
  function pal(t) { t = t || T; const k = TONES[t.tone] || TONES[0]; const c1 = t.c1 || k[1]; return { c1, c2: t.c1 ? (lum(t.c1) > .3 ? '#100D0D' : t.c1) : k[2], ink: '#100D0D', mute: '#5E5E5E' }; }
  function readable(p) { return lum(p.c1) > .45 ? p.c2 : p.c1; }
  function styOf(t) { return STY.find(x => x[0] === (t || T).sty) || STY[0]; }
  function kmode(t) { return t.kfx && t.kfx !== 'auto' ? t.kfx : styOf(t)[5]; }

  // ---------- 글꼴 ----------
  const FAM = {
    g: `"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`,
    m: `"Nanum Myeongjo", "Noto Serif KR", serif`, h: `"Black Han Sans", "Pretendard Variable", sans-serif`,
    r: `"Jua", "Pretendard Variable", sans-serif`, p: `"Nanum Pen Script", "Pretendard Variable", cursive`
  };
  function fnt(f, wt, px) { if (f === 'h' || f === 'r' || f === 'p') return `400 ${px}px ${FAM[f]}`; if (f === 'm') return `${wt >= 700 ? 800 : 400} ${px}px ${FAM.m}`; return `${wt} ${px}px ${FAM.g}`; }
  let fontsP = null, lastTxt = null;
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
  async function needFonts(txt) {
    await loadFonts(); if (!document.fonts || txt === lastTxt) return; lastTxt = txt;
    const fs = ['g', 'm', 'h', 'r', 'p'].map(f => fnt(f, 900, 40)).concat([fnt('g', 400, 40), fnt('g', 600, 40), fnt('g', 700, 40), fnt('m', 400, 40)]);
    try { await Promise.race([Promise.all(fs.map(f => document.fonts.load(f, txt + '2027년도 수업혁신사례연구대회 보고서 주제 영역 교과 학교급 관리번호 연구 형태 학년 학생수 ○'))), new Promise(r => setTimeout(r, 4000))]); } catch (_) { }
  }

  // ---------- 픽토그램 (앱 data/picto.json, 7,700개) ----------
  async function picto() { if (PIC) return PIC; try { PIC = await fetch('data/picto.json?v=2').then(r => r.json()); } catch (_) { PIC = { i: {}, ko: {} }; } return PIC; }
  function picSearch(q) {
    if (!PIC) return []; q = String(q || '').trim(); const out = [];
    const add = n => { if (PIC.i[n] && out.indexOf(n) < 0) out.push(n); };
    if (!q) { ['message-circle-question-mark', 'trending-up', 'lightbulb', 'rocket', 'sprout', 'search', 'chart-column', 'users', 'puzzle', 'book-open', 'target', 'sparkles', 'play', 'plus', 'globe', 'flask-conical'].forEach(add); return out; }
    Object.keys(PIC.ko).forEach(k => { if (k.indexOf(q) >= 0 || q.indexOf(k) >= 0) PIC.ko[k].forEach(add); });
    const lq = q.toLowerCase(); Object.keys(PIC.i).forEach(n => { if (out.length < 36 && (n.indexOf(lq) >= 0 || (PIC.t && PIC.t[n] && PIC.t[n].indexOf(lq) >= 0))) add(n); });
    return out.slice(0, 36);
  }
  const imgCache = {};
  function iconImg(name, color) {
    const k = name + color; if (imgCache[k]) return imgCache[k];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${(PIC && PIC.i[name]) || ''}</svg>`;
    const im = new Image();
    imgCache[k] = new Promise(r => { im.onload = () => r(im); im.onerror = () => r(null); });
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return imgCache[k];
  }

  // ---------- 글 조각 (강조할 말 꾸밈) ----------
  function runs(t, s) {
    const k = (t.key || '').trim().replace(/ /g, ' '); if (!k) return [{ t: s }];
    const out = []; let i = 0, j;
    while ((j = s.indexOf(k, i)) >= 0) { if (j > i) out.push({ t: s.slice(i, j) }); out.push({ t: k, k: 1 }); i = j + k.length; }
    if (i < s.length) out.push({ t: s.slice(i) });
    return out;
  }
  const ALNUM = /[A-Za-z0-9가-힣]/;
  // 꾸민 약자 한 덩이의 폭
  function keyW(c, s, km, px) {
    if (km === 'tile' || km === 'circle') { const sz = px * 1.02, g = px * .1; let w = px * .14; [...s].forEach(ch => { if (ALNUM.test(ch)) w += sz + g; else if (ch !== '.') w += c.measureText(ch).width + g; }); return w; }
    if (km === 'pill') return c.measureText(s).width + px * 1.25;
    return c.measureText(s).width;
  }
  function runW(c, t, s, km, px) { return runs(t, s).reduce((a, r) => a + (r.k && km !== 'none' ? keyW(c, r.t, km, px) : c.measureText(r.t).width), 0); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function txt(c, t, s, x, y, color, px, fx) {
    const p = pal(t);
    // 글자 색이 밝으면(강조 말 등) 그림자·입체를 같은 색이 아니라 그 색을 어둡게 한 색으로 깔아 글자가 뭉개지지 않게 해요.
    const lit = /^#/.test(color) && lum(color) > .12, dk = lit ? dark(color, .55) : null;
    if (fx === 'shadow') { c.fillStyle = lit ? rgba(dk, .45) : rgba(lum(p.c1) > .45 ? p.c1 : p.c2, .35); c.fillText(s, x + px * .05, y + px * .05); }
    if (fx === 'd3') { c.fillStyle = lit ? dk : light(p.c1, lum(p.c1) > .45 ? .35 : .6); for (let i = 6; i >= 1; i--) c.fillText(s, x + i * px * .011, y + i * px * .011); }
    if (fx === 'sticker') { c.save(); c.lineJoin = 'round'; c.lineWidth = px * .18; c.strokeStyle = '#FFFFFF'; c.shadowColor = 'rgba(0,0,0,.32)'; c.shadowBlur = px * .1; c.shadowOffsetY = px * .03; c.strokeText(s, x, y); c.restore(); }
    c.fillStyle = color; c.fillText(s, x, y);
  }
  // 꾸민 약자 그리기 → 폭
  function keyDraw(c, t, s, km, x, y, px, o) {
    const p = pal(t);
    if (km === 'tile' || km === 'circle') {
      const sz = px * 1.02, g = px * .1, f0 = c.font; let xx = x + px * .07, n = 0;
      [...s].forEach(ch => {
        if (ALNUM.test(ch)) {
          const fill = km === 'circle' ? [p.c1, p.c2, RAIN[3], RAIN[2]][n % (lum(p.c1) > .45 ? 2 : 4)] : (n % 2 ? p.c2 : p.c1);
          if (km === 'circle') { c.beginPath(); c.arc(xx + sz / 2, y - px * .34, sz / 2, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
          else { rr(c, xx, y - px * .34 - sz / 2, sz, sz, sz * .2); c.fillStyle = fill; c.fill(); }
          c.font = fnt(o.f === 'm' || o.f === 'p' ? 'g' : o.f, 900, px * .74); const cw = c.measureText(ch).width;
          c.fillStyle = onC(fill); c.fillText(ch, xx + (sz - cw) / 2, y - px * .34 + px * .27); c.font = f0; xx += sz + g; n++;
        } else if (ch !== '.') { c.fillStyle = o.color; c.fillText(ch, xx, y); xx += c.measureText(ch).width + g; }
      });
      return xx - x;
    }
    const w = c.measureText(s).width;
    if (km === 'pill') {
      const h = px * 1.06, pw = w + px * 1.15; rr(c, x + px * .05, y - px * .34 - h / 2, pw, h, h / 2); c.fillStyle = p.c2 === '#100D0D' ? '#100D0D' : p.c2; c.fill();
      const tx = x + px * .3, ty = y - px * .34; c.beginPath(); c.moveTo(tx, ty - px * .2); c.lineTo(tx + px * .3, ty); c.lineTo(tx, ty + px * .2); c.closePath(); c.fillStyle = p.c1; c.fill();
      c.fillStyle = '#FFFFFF'; c.fillText(s, x + px * .78, y); return w + px * 1.25;
    }
    if (km === 'rainbow') { let xx = x, n = 0; [...s].forEach(ch => { const cw = c.measureText(ch).width; txt(c, t, ch, xx, y, ALNUM.test(ch) ? RAIN[n++ % RAIN.length] : o.color, px, o.fx); xx += cw; }); return w; }
    if (km === 'hl') { c.fillStyle = rgba(p.c1, lum(p.c1) > .45 ? .75 : .3); c.fillRect(x - 4, y - px * .34, w + 8, px * .42); txt(c, t, s, x, y, o.color, px, o.fx); return w; }
    if (km === 'ul') { c.fillStyle = p.c1; c.fillRect(x, y + px * .1, w, Math.max(6, px * .09)); txt(c, t, s, x, y, o.color, px, o.fx); return w; }
    txt(c, t, s, x, y, km === 'color' ? readable(p) : o.color, px, o.fx); return w;
  }
  // 한 줄: o = {f, wt, px, color, x, y, align, km, fx, ic:[앞 그림, 뒤 그림]}
  function line(c, t, s, o) {
    c.font = fnt(o.f, o.wt, o.px); c.textBaseline = 'alphabetic';
    if ('letterSpacing' in c) c.letterSpacing = (o.f === 'g' && o.px > 60) ? '-2px' : '0px';
    const km = o.km || 'none', rs = runs(t, s), ws = rs.map(r => r.k && km !== 'none' ? keyW(c, r.t, km, o.px) : c.measureText(r.t).width);
    const is = o.px * 1.05, ig = o.px * .22, fi = o.ic && o.ic[0], bi = o.ic && o.ic[1];
    const tw = ws.reduce((a, b) => a + b, 0) + (fi ? is + ig : 0) + (bi ? is + ig : 0);
    let x = o.align === 'center' ? o.x - tw / 2 : o.x;
    if (fi) { drawIc(c, t, fi, x, o.y - o.px * .34 - is / 2, is); x += is + ig; }
    rs.forEach((r, i) => {
      c.font = fnt(o.f, o.wt, o.px);
      if (r.k && km !== 'none') keyDraw(c, t, r.t, km, x, o.y, o.px, o); else txt(c, t, r.t, x, o.y, o.color, o.px, o.fx);
      x += ws[i];
    });
    if (bi) drawIc(c, t, bi, x + ig, o.y - o.px * .34 - is / 2, is);
    return tw;
  }
  function drawIc(c, t, im, x, y, s) {
    if (!im) return; const p = pal(t);
    if (t.iconSty === 'circle') { c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2); c.fillStyle = p.c1; c.fill(); c.drawImage(im.on, x + s * .2, y + s * .2, s * .6, s * .6); }
    else c.drawImage(im.ln, x, y, s, s);
  }
  // ---------- 줄 나누기 (꾸민 약자 폭까지 셈) ----------
  const GOOD_END = /(통한|위한|활용한|기반|중심의|중심으로|으로|에서|하는|하며|하고|잇는|여는|및|와|과|의|로)$/;
  function wrap(c, t, text, km, px, maxW, maxL, extra) {
    const words = String(text || '').trim().split(/[ \t\n]+/).filter(Boolean); if (!words.length) return [];
    const wid = s => runW(c, t, s, km, px) + (extra || 0);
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
  function fit(c, t, text, f, wt, km, px, maxW, maxL, extra) {
    for (let k = 0; k < 18; k++) { c.font = fnt(f, wt, px); const L = wrap(c, t, text, km, px, maxW, maxL, extra ? extra * px : 0); if (L) return { L, px }; px = Math.round(px * .93); }
    c.font = fnt(f, wt, px); return { L: [text], px };
  }
  function lines(c, t, L, o) {
    let y = o.y; const lh = o.lh || 1.3;
    L.forEach((l, i) => { const ic = o.ic ? [i === 0 ? o.ic[0] : null, i === L.length - 1 ? o.ic[1] : null] : null; line(c, t, l, Object.assign({}, o, { y: y + o.px * .86, ic })); y += o.px * lh; });
    return y - o.px * (lh - 1);
  }
  function glue(t, s) { const kw = (t.key || '').trim(); return kw && kw.indexOf(' ') > 0 ? s.split(kw).join(kw.replace(/ /g, ' ')) : s; }

  // ---------- 유형별 그리기: 큰 캔버스에 그리고 높이를 돌려줌 ----------
  function draw(c, t, icons) {
    const s = styOf(t), p = pal(t), f = t.font === 'auto' ? s[3] : t.font, km = kmode(t), mw = W - P * 2;
    const Z = (t.size || 100) / 100, wt = t.wt || 900, fx = t.fx || 'none', lab = (t.label || '').trim(), subT = (t.sub || '').trim();
    const title = glue(t, (t.title || '').trim() || '보고서 제목을 적어 주세요');
    const deco = km === 'tile' || km === 'circle' || km === 'pill', lh = deco ? 1.42 : 1.3;
    const pos = t.iconPos || 'none', ic = (pos === 'none' || !icons) ? null : [pos === 'front' || pos === 'both' ? icons[0] : null, pos === 'back' || pos === 'both' ? icons[1] : null];
    const icx = ic ? ((ic[0] ? 1.27 : 0) + (ic[1] ? 1.27 : 0)) : 0;
    const SUB = (s0, y, o) => { if (!s0) return y; const sf = f === 'm' ? 'm' : 'g', px = Math.round((o.px || 50) * (t.subSize || 100) / 100), r = fit(c, t, s0, sf, o.wt || 600, 'none', px, mw, 2); return lines(c, t, r.L, { f: sf, wt: o.wt || 600, px: r.px, color: o.color || '#3F3F3F', x: W / 2, y, align: 'center', km: 'none', fx: 'none', lh: 1.35 }); };
    let y = P;
    if (lab) { c.font = fnt('g', 700, 40); line(c, t, lab, { f: 'g', wt: 700, px: 40, color: p.mute, x: W / 2, y: y + 36, align: 'center', km: 'none' }); y += 80; }
    if (t.sty === 'mainsub') {
      const r = fit(c, t, title, f, wt, km, Math.round(132 * Z), mw, 3, icx);
      y = lines(c, t, r.L, { f, wt, px: r.px, color: p.c2, x: W / 2, y, align: 'center', km, fx, lh: 1.24, ic }); y += 34;
      y = SUB(subT, y, { px: 54, wt: 700, color: p.ink });
    } else if (t.sty === 'colon') {
      let i = title.indexOf(':'), front, back;
      if (i > 0) { front = title.slice(0, i + 1).trim(); back = title.slice(i + 1).trim(); }
      else { const ws = title.split(/[ \t\n]+/); let cut = -1; for (let k = 1; k < ws.length - 2; k++) if (GOOD_END.test(ws[k])) { cut = k; break; } if (cut < 0) cut = Math.floor(ws.length / 3); front = ws.slice(0, cut + 1).join(' '); back = ws.slice(cut + 1).join(' '); }
      const a = fit(c, t, front, f, 700, 'none', Math.round(70 * Z), mw, 1); y = lines(c, t, a.L, { f, wt: 700, px: a.px, color: readable(p), x: W / 2, y, align: 'center', km: 'none', fx: 'none' }); y += 18;
      const b = fit(c, t, back, f, wt, km, Math.round(104 * Z), mw, 2, icx); y = lines(c, t, b.L, { f, wt, px: b.px, color: p.c2, x: W / 2, y, align: 'center', km, fx, lh, ic }); y += 30;
      y = SUB(subT, y, { px: 48 });
    } else {
      const r = fit(c, t, title, f, wt, km, Math.round(104 * Z), mw, 3, icx);
      y = lines(c, t, r.L, { f, wt, px: r.px, color: p.c2, x: W / 2, y, align: 'center', km, fx, lh, ic }); y += 30;
      y = SUB(subT ? '- ' + subT + ' -' : '', y, { px: 48 });
    }
    return Math.ceil(y + P * .8);
  }
  async function iconsFor(t) {
    if (!t.iconPos || t.iconPos === 'none') return null; await picto(); const p = pal(t);
    const one = async n => n ? { ln: await iconImg(n, readable(p)), on: await iconImg(n, onC(p.c1)) } : null;
    return [await one(t.icon), await one(t.icon2)];
  }
  // 제목 그림: 배경 없음(주제 칸에 붙이기 좋게) 또는 흰 배경
  async function render(t, scale, bgMode, w) {
    const W0 = W; if (w) W = w;
    try { return await render0(t, scale, bgMode); } finally { W = W0; }
  }
  async function render0(t, scale, bgMode) {
    t = t || T; const icons = await iconsFor(t);
    const big = document.createElement('canvas'); big.width = W; big.height = 1800;
    const c = big.getContext('2d'); const h = draw(c, t, icons);
    const s = scale || 1, out = document.createElement('canvas'); out.width = Math.round(W * s); out.height = Math.round(h * s);
    const o = out.getContext('2d'); if (bgMode === 'white') { o.fillStyle = '#FFFFFF'; o.fillRect(0, 0, out.width, out.height); }
    o.imageSmoothingQuality = 'high'; o.drawImage(big, 0, 0, W, h, 0, 0, out.width, out.height); return out;
  }
  // 1등급 표지 공식 양식에 놓아 보기 (학교 이름은 표지에 없어요)
  async function cover(t, scale) {
    t = t || T; const s = scale || 1, cw = 1240, ch = 1754, cv = document.createElement('canvas'); cv.width = cw * s; cv.height = ch * s;
    const c = cv.getContext('2d'); c.scale(s, s); c.fillStyle = '#fff'; c.fillRect(0, 0, cw, ch);
    const G = '#E2EFD9', L = '#333333';
    const cell = (x, y, w, h, tx, fill, f) => { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } c.lineWidth = 1.6; c.strokeStyle = L; c.strokeRect(x, y, w, h); if (tx) { c.fillStyle = '#100D0D'; c.font = f || fnt('g', 600, 24); c.textAlign = 'center'; c.fillText(tx, x + w / 2, y + h / 2 + 9); c.textAlign = 'left'; } };
    cell(90, 90, 130, 54, '영역', G); cell(220, 90, 170, 54, '교과');
    cell(90, 144, 130, 54, '학교급', G); cell(220, 144, 170, 54, t.lv || '중등');
    cell(cw - 90 - 330, 90, 130, 54, '관리번호', G); cell(cw - 90 - 200, 90, 200, 54, '');
    cell((cw - 820) / 2, 300, 820, 104, '2027년도 수업혁신사례연구대회 보고서', null, fnt('m', 800, 40));
    const bx = 90, by = 500, bw = cw - 180, bh = 560; c.lineWidth = 2; c.strokeStyle = L; c.strokeRect(bx, by, bw, bh);
    c.fillStyle = '#100D0D'; c.font = fnt('g', 700, 30); c.fillText('주제 :', bx + 30, by + 56);
    const im = await render(t, 1, 'none'); let iw = bw - 80, ih = im.height * iw / im.width; if (ih > bh - 110) { ih = bh - 110; iw = im.width * ih / im.height; }
    c.drawImage(im, bx + (bw - iw) / 2, by + 80 + (bh - 80 - ih) / 2, iw, ih);
    const hd = ['교과', '연구 형태', '학교급', '학년', '학생수'], vs = [t.subj || '○○', '개인', t.lv || '중등', '○', '○○명'], tw = 820, cx = (cw - tw) / 2, cwid = tw / 5;
    hd.forEach((h, i) => { cell(cx + i * cwid, 1400, cwid, 64, h, G); cell(cx + i * cwid, 1464, cwid, 64, vs[i]); });
    c.fillStyle = '#9A9A9A'; c.font = fnt('g', 500, 22); c.textAlign = 'center'; c.fillText('1등급 보고서 표지의 공식 양식을 본뜬 미리 보기예요. 학교 이름은 표지에 쓰지 않아요.', cw / 2, 1650); c.textAlign = 'left';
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
  function bridge() { $$('.td-bridge', view).forEach(b => { b.innerHTML = bridgeRows(); }); }

  // ---------- 화면 ----------
  function top(mode) {
    return `<section class="sec stack" style="gap:12px;padding-bottom:4px">
      ${window.tdSwitch ? window.tdSwitch('title') : ''}
      ${mode === 'edit' ? `<div class="between"><a class="link small" href="#/title">‹ 1등급 유형 다시 고르기</a></div>` : ''}
    </section>`;
  }
  function gallery() {
    const sv = savedList();
    view.innerHTML = `<div class="td">${top('pick')}
      <section class="sec" style="padding-top:6px"><div class="td-mine"><label class="lb" for="td-title0">내 보고서 제목</label>
        <textarea class="inp td-ta td-ta0" id="td-title0" rows="2" maxlength="120" placeholder="제목을 적으면 아래 유형 카드가 내 제목으로 바뀌어요." data-td="title">${esc(T.title)}</textarea></div></section>
      ${sv.length ? `<section class="sec"><div class="between"><b class="td-h">저장한 제목 ${sv.length}</b><span class="tiny mute">눌러서 이어 고치기</span></div><div class="td-saved">${sv.map((x, i) => `<button type="button" class="td-sv" data-tdo="open" data-v="${i}"><img src="${x.th}" alt=""><small>${esc((x.T.title || '').slice(0, 22))}</small></button>`).join('')}</div></section>` : ''}
      <section class="sec stack" style="gap:10px">
        <div class="td-gh2"><h2>1등급 보고서에서 고른 제목 유형</h2><p id="td-note">${noteTxt()}</p></div>
        <div class="td-grid">${STY.map(s => `<button type="button" class="td-card" data-tdo="pick" data-v="${s[0]}"><span class="td-img" data-img="${s[0]}"></span><span class="td-nm"><b>${s[1]}</b><small>${s[2]}</small></span></button>`).join('')}</div>
      </section>
      ${ctx.foot ? ctx.foot() : ''}</div>`;
    cards();
  }
  function noteTxt() { return T.title.trim() ? '카드마다 내 제목을 넣어 보여 줘요. 누르면 그 유형으로 편집해요.' : '카드 속 제목은 새로 지은 예시예요. 누르면 그 유형으로 편집해요.'; }
  let cSeq = 0;
  async function cards() {
    const my = ++cSeq, mine = T.title.trim(), key = (T.key || acros(T.title)[0] || '').trim();
    await needFonts(Object.values(SAMPLE).map(x => x.title + x.sub).join('') + T.title + T.sub);
    for (const el of $$('.td-img', view)) {
      if (my !== cSeq) return;
      const k = el.dataset.img, own = mine && (styOf({ sty: k })[4] === 'base' || key);
      const sm = Object.assign({}, DEF, SAMPLE[k], { sty: k, keyAuto: false }, own ? { title: T.title, sub: T.sub, key } : {});
      if (own && T.toneSet) sm.tone = T.tone;
      const im = await render(sm, .62, 'white', 1040); if (my !== cSeq) return;
      // 카드 높이를 맞추려고 같은 크기 흰 종이(16:9)에 가운데 맞춰 얹어요
      const cv = document.createElement('canvas'); cv.width = 640; cv.height = 360;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 640, 360);
      const z = Math.min(600 / im.width, 330 / im.height, 1); const w = im.width * z, h = im.height * z;
      g.imageSmoothingQuality = 'high'; g.drawImage(im, (640 - w) / 2, (360 - h) / 2, w, h);
      const old = el.querySelector('canvas'); if (old) old.remove(); el.insertBefore(cv, el.firstChild);
    }
  }
  const seg = (act, list, cur) => `<div class="td-seg">${list.map(x => `<button type="button" class="${String(cur) === String(x[0]) ? 'on' : ''}" data-tdo="${act}" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  function panel() {
    const p = pal(), ac = acros(T.title), tab = T.tab || 'text';
    if (tab === 'sty') return `
      <div class="field"><span class="lb">1등급 보고서에서 고른 제목 유형</span>
        ${GROUPS.map(g => `<div class="td-sty"><small>${g[1]}</small>${STY.filter(x => x[4] === g[0]).map(x => `<button type="button" class="${T.sty === x[0] ? 'on' : ''}" data-tdo="sty" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`).join('')}</div>`;
    if (tab === 'text') return `
      <div class="field"><label class="lb" for="td-title">보고서 제목</label><textarea class="inp td-ta" id="td-title" maxlength="120" rows="3" data-td="title">${esc(T.title)}</textarea></div>
      <div class="field"><label class="lb" for="td-key">꾸밀 말 <span class="mute small" style="font-weight:500">영어 약자나 핵심어, 제목 속 말 그대로</span></label>
        <input class="inp" id="td-key" maxlength="20" placeholder="예: SPARK, 질문" value="${esc(T.key)}" data-td="key">
        <p class="td-hint" id="td-khint"${khint() ? '' : ' hidden'}>${khint()}</p>
        ${ac.length ? `<div class="chips">${ac.map(a => `<button type="button" class="chip s ${a === T.key ? 'on' : ''}" data-tdo="key" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div>` : ''}</div>
      <div class="field"><label class="lb" for="td-sub">부제 <span class="mute small" style="font-weight:500">선택 · 1등급 표지에서는 드물게 썼어요</span></label><input class="inp" id="td-sub" maxlength="60" placeholder="예: 질문 만들기 수업을 중심으로" value="${esc(T.sub)}" data-td="sub"></div>`;
    if (tab === 'font') return `
      <div class="field"><span class="lb">글꼴</span>${seg('font', FONTS, T.font)}</div>
      ${(T.font === 'g' || (T.font === 'auto' && styOf()[3] === 'g')) ? `<div class="field"><span class="lb">굵기</span>${seg('wt', [['600', '보통'], ['800', '굵게'], ['900', '아주 굵게']], T.wt)}</div>` : ''}
      <div class="field"><label class="lb" for="td-size">제목 크기 <b class="td-val" id="td-size-v">${T.size}%</b></label><input type="range" class="td-range" id="td-size" min="70" max="130" step="5" value="${T.size}" data-td="size"></div>
      <div class="field"><label class="lb" for="td-subsize">부제 크기 <b class="td-val" id="td-subsize-v">${T.subSize}%</b></label><input type="range" class="td-range" id="td-subsize" min="70" max="140" step="5" value="${T.subSize}" data-td="subSize"></div>`;
    if (tab === 'fx') return `
      <div class="field"><span class="lb">꾸밀 말 모양</span>${seg('kfx', KFX, T.kfx)}<p class="tiny mute" style="margin:0">1등급 표지에서 본 방식이에요. 꾸밈 없이 검정 글자만 쓴 표지도 많았어요.</p></div>
      <div class="field"><span class="lb">제목 글자 효과</span>${seg('fx', FX, T.fx)}</div>`;
    if (tab === 'icon') return `
      <div class="field"><span class="lb">자리</span>${seg('ipos', IPOS, T.iconPos)}<p class="tiny mute" style="margin:0">1등급 표지는 제목 앞뒤에 작은 그림을 붙였어요. 로고나 배경 그림은 없었어요.</p></div>
      ${T.iconPos !== 'none' ? `<div class="field"><span class="lb">모양</span>${seg('isty', ISTY, T.iconSty)}</div>
      ${T.iconPos === 'both' ? `<div class="field"><span class="lb">바꿀 그림</span>${seg('slot', [['front', '앞 그림'], ['back', '뒤 그림']], T.slot)}</div>` : ''}
      <div class="field"><label class="lb" for="td-iq">낱말로 찾기 <span class="mute small" style="font-weight:500">7,700개</span></label><input class="inp" id="td-iq" placeholder="질문, 성장, 탐구, 로켓…" value="${esc(T.iq || '')}" data-td="iq"><div class="td-icons" id="td-icons"></div></div>` : ''}`;
    return `
      <div class="field"><span class="lb">톤앤매너</span>
        <div class="td-tones">${TONES.map((t, i) => `<button type="button" class="td-tone ${!T.c1 && T.tone === i ? 'on' : ''}" data-tdo="tone" data-v="${i}"><i style="background:${t[1]}"></i><i style="background:${t[2]}"></i><span>${t[0]}</span></button>`).join('')}
          <label class="td-tone ${T.c1 ? 'on' : ''}"><i style="background:${T.c1 || '#ffffff'};box-shadow:inset 0 0 0 1px #ccc"></i><span>직접 고르기</span><input type="color" value="${T.c1 || p.c1}" data-td="c1"></label></div>
        <p class="tiny mute" style="margin:0">1등급 표지 글자는 대부분 검정·남색이고, 꾸밀 말에만 색을 썼어요.</p></div>`;
  }
  function khint() {
    const k = (T.key || '').trim();
    if (!k) return kmode(T) !== 'none' ? '꾸밀 말이 비어 있어요. 제목 속 영어 약자나 핵심어를 적으면 그 말에 꾸밈이 들어가요.' : '';
    return T.title.indexOf(k) < 0 ? '제목에 없는 말이에요. 제목에 쓴 글자 그대로 적어 주세요.' : '';
  }
  function sname() { const k = KFX.find(x => x[0] === T.kfx); return styOf()[1] + (T.kfx && T.kfx !== 'auto' && k ? ' · ' + k[1] : ''); }
  function curIcon() { return T.iconPos === 'back' || (T.iconPos === 'both' && T.slot === 'back') ? 'icon2' : 'icon'; }
  function icons() { const g = $('#td-icons', view); if (!g) return; const L = picSearch(T.iq), cur = T[curIcon()]; g.innerHTML = L.length ? L.map(n => `<button type="button" class="${cur === n ? 'on' : ''}" data-tdo="icon" data-v="${n}" aria-label="${n}"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#100D0D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PIC.i[n]}</svg></button>`).join('') : '<p class="tiny mute">맞는 그림이 없어요. 다른 낱말로 찾아보세요.</p>'; }
  function editor() {
    const s = styOf();
    view.innerHTML = `<div class="td td-ed">${top('edit')}
      <div class="td-two">
        <section class="sec td-stage">
          <div class="td-pvw"><div class="between"><b class="td-h"><span id="td-sname">${sname()}</span> <span class="tiny mute" style="font-weight:600">실시간 미리 보기</span></b>${seg('bg', [['none', '배경 없음'], ['white', '흰 배경']], T.bg)}</div>
          <div class="td-prev ${T.bg === 'none' ? 'clear' : ''}" id="td-prev"></div></div>
          <div class="td-acts pc"><div class="td-btns"><button type="button" class="btn line" data-tdo="save">저장</button><button type="button" class="btn" data-tdo="dl">PNG 받기${T.bg === 'none' ? ' · 배경 없음' : ''}</button></div>
          <div class="td-btns2"><button type="button" class="btn line" data-tdo="copy">복사해서 한글에 붙이기</button><button type="button" class="btn line" data-tdo="cover">표지 양식에 놓아 보기</button></div></div>
          <div class="td-bridge pc">${bridgeRows()}</div>
        </section>
        <section class="sec td-ctl">
          <div class="td-tabs" role="tablist">${[['sty', '유형'], ['text', '글자'], ['fx', '꾸밈'], ['font', '글꼴·크기'], ['icon', '그림'], ['color', '색']].map(x => `<button type="button" role="tab" class="${(T.tab || 'text') === x[0] ? 'on' : ''}" data-tdo="tab" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
          <div class="td-panel stack" id="td-panel">${panel()}</div>
          <div class="td-acts mo"><div class="td-btns"><button type="button" class="btn line" data-tdo="save">저장</button><button type="button" class="btn" data-tdo="dl">PNG 받기${T.bg === 'none' ? ' · 배경 없음' : ''}</button></div>
          <div class="td-btns2"><button type="button" class="btn line" data-tdo="copy">복사해서 한글에 붙이기</button><button type="button" class="btn line" data-tdo="cover">표지 양식에 놓아 보기</button></div></div>
          <div class="td-bridge mo">${bridgeRows()}</div>
        </section>
      </div>${ctx.foot ? ctx.foot() : ''}</div>`;
    if (T.tab === 'icon') picto().then(icons);
    paint(true);
  }
  let rT = null, seq = 0;
  function paint(now) {
    clearTimeout(rT); rT = setTimeout(async () => {
      const my = ++seq; await needFonts([T.title, T.sub, T.label, T.key].join(' ')); if (my !== seq) return;
      const cv = await render(T, 1, T.bg); if (my !== seq) return;
      const pv = $('#td-prev', view); if (pv) { pv.innerHTML = ''; pv.appendChild(cv); }
    }, now ? 0 : 60);
  }
  function fname(tail) { const t = (T.title || '제목').replace(/[\\/:*?"<>|]/g, '').slice(0, 24); return `제목디자인_${t}${tail || ''}.png`; }
  function dl(cv, name) { cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }, 'image/png'); }
  async function copy(cv) {
    try { const b = await new Promise(r => cv.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); ctx.toast('복사했어요. 한글 표지 주제 칸에 붙여 넣으세요.'); }
    catch (_) { ctx.toast('이 브라우저는 그림 복사가 안 돼요. [PNG 받기]를 써 주세요.'); }
  }
  async function coverSheet() {
    const cv = await cover(T, .7);
    ctx.sheet(`<h2>1등급 표지 양식에 놓아 보기</h2><div class="td-a4"></div>
      <div class="td-cvf"><div class="field"><span class="lb">학교급</span>${seg('cv-lv', [['초등', '초등'], ['중등', '중등']], T.lv)}</div>
      <div class="field"><label class="lb" for="td-subj">교과</label><input class="inp" id="td-subj" maxlength="10" placeholder="예: 과학" value="${esc(T.subj === '○○' ? '' : T.subj)}"></div></div>
      <button class="btn" type="button" id="td-dlc">표지째 PNG 받기</button>`);
    const box = $('.td-a4'); if (box) box.appendChild(cv);
    const re = async () => { const c2 = await cover(T, .7); const b = $('.td-a4'); if (b) { b.innerHTML = ''; b.appendChild(c2); } };
    const inp = $('#td-subj'); if (inp) inp.addEventListener('input', e => { T.subj = e.target.value || '○○'; save(); re(); });
    $$('[data-tdo="cv-lv"]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); T.lv = b.dataset.v; save(); $$('[data-tdo="cv-lv"]').forEach(x => x.classList.toggle('on', x === b)); re(); }));
    const d = $('#td-dlc'); if (d) d.addEventListener('click', () => cover(T, 2).then(c3 => dl(c3, fname('_표지'))));
  }
  function bind() {
    view.oninput = e => {
      const k = e.target.dataset.td; if (!k) return;
      let v = e.target.value; if (k === 'size' || k === 'subSize') { v = +v; const o = $('#td-' + k.toLowerCase() + '-v', view); if (o) o.textContent = v + '%'; }
      T[k] = v;
      if (k === 'title' && T.keyAuto) { T.key = acros(T.title)[0] || ''; const ki = $('#td-key', view); if (ki) ki.value = T.key; }
      if (k === 'key') T.keyAuto = false;
      if (k === 'key' || k === 'title') { const h = $('#td-khint', view); if (h) { h.textContent = khint(); h.hidden = !khint(); } }
      if (k === 'iq') { save(); return picto().then(icons); }
      if (e.target.id === 'td-title0') { save(); const n = $('#td-note', view); if (n) n.textContent = noteTxt(); clearTimeout(rT); rT = setTimeout(cards, 350); return; }
      if (k === 'c1') { $$('.td-tone', view).forEach(b => b.classList.remove('on')); e.target.closest('.td-tone').classList.add('on'); e.target.closest('.td-tone').querySelector('i').style.background = T.c1; }
      save(); if ($('#td-prev', view)) paint();
    };
    view.onclick = e => {
      const b = e.target.closest('[data-tdo]'); if (!b) return;
      const a = b.dataset.tdo, v = b.dataset.v;
      const reP = () => { const pn = $('#td-panel', view); if (pn) pn.innerHTML = panel(); if (T.tab === 'icon') picto().then(icons); };
      if (a === 'pick') {
        const sm = SAMPLE[v]; T.sty = v; T.kfx = 'auto'; T.font = 'auto'; T.tab = 'text';
        if (!T.title.trim()) Object.assign(T, { title: sm.title, sub: sm.sub, key: sm.key, keyAuto: false });
        if (!T.c1 && !T.toneSet) T.tone = sm.tone;
        if (sm.iconPos) { T.iconPos = sm.iconPos; T.icon = sm.icon; T.icon2 = sm.icon2; } else if (!T.iconSet) T.iconPos = 'none';
        save(); location.hash = '#/title?e=1'; return;
      }
      if (a === 'open') { const x = savedList()[+v]; if (x) { T = Object.assign({}, DEF, x.T, { tab: 'text' }); save(); location.hash = '#/title?e=1'; } return; }
      if (a === 'tab') { T.tab = v; save(); $$('.td-tabs button', view).forEach(x => x.classList.toggle('on', x === b)); return reP(); }
      if (a === 'sty') { T.sty = v; T.kfx = 'auto'; save(); $$('.td-sty button', view).forEach(x => x.classList.toggle('on', x === b)); const h = $('#td-sname', view); if (h) h.textContent = sname(); reP(); return paint(true); }
      if (a === 'bg') { T.bg = v; save(); return editor(); }
      if (a === 'tone') { T.tone = +v; T.c1 = ''; T.toneSet = 1; save(); reP(); return paint(true); }
      if (a === 'font') { T.font = v; save(); reP(); return paint(true); }
      if (a === 'wt') { T.wt = +v; save(); reP(); return paint(true); }
      if (a === 'kfx') { T.kfx = v; save(); reP(); const h = $('#td-sname', view); if (h) h.textContent = sname(); return paint(true); }
      if (a === 'fx') { T.fx = v; save(); reP(); return paint(true); }
      if (a === 'ipos') { T.iconPos = v; T.iconSet = 1; save(); reP(); return paint(true); }
      if (a === 'isty') { T.iconSty = v; save(); reP(); return paint(true); }
      if (a === 'slot') { T.slot = v; save(); reP(); return; }
      if (a === 'icon') { T[curIcon()] = v; T.iconSet = 1; save(); reP(); return paint(true); }
      if (a === 'key') { T.key = v; T.keyAuto = false; save(); reP(); return paint(true); }
      if (a === 'save') return saveNow();
      if (a === 'dl') return render(T, 1, T.bg).then(cv => dl(cv, fname(T.bg === 'none' ? '_배경없음' : '')));
      if (a === 'copy') return render(T, 1, 'none').then(copy);
      if (a === 'cover') return coverSheet();
    };
  }
  function mount(v, c, pre, mode) {
    view = v; ctx = c; T = load(pre); loadFonts(); bind();
    if (mode === 'edit') editor(); else gallery();
  }
  window.TD = { mount, render, cover, STY, SAMPLE, DEF };
})();
