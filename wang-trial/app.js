{
/* ============ 기본 도구 ============ */
const C = window.CONTEST_CONFIG || {};
const K = window.KINGS, V = window.VERDICTS, VS = window.VERDICT_SHORT, G = window.GRADES;
const KB = Object.fromEntries(K.map(k => [k.id, k]));
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem('wsh_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('wsh_' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('wsh_' + k); } catch (e) {} }
};
const device = LS.get('device') || (() => { const d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); LS.set('device', d); return d; })();
const DEMO = !C.API_URL;
const flame = (w = 18, d = 0) => `<svg class="flame" style="animation-delay:${d}s" width="${w}" height="${Math.round(w * 30 / 22)}" viewBox="0 0 22 30" aria-hidden="true"><path d="M11 1C14 8 21 11 21 19a10 10 0 0 1-20 0C1 13 6 11 7 6c2 3 3 4 4 5 0-4-1-7 0-10z" fill="#FF6A3D"/><path d="M11 14c2 3 5 4 5 8a5 5 0 0 1-10 0c0-3 3-4 5-8z" fill="#FFD27A"/></svg>`;
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };
const toast = msg => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
let justSel = null;
const bang = (t, quake = true) => { const o = document.createElement('div'); o.className = 'bang'; o.innerHTML = '<span></span>'; o.firstChild.textContent = t; document.body.appendChild(o); if (quake) { document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 400); } setTimeout(() => o.remove(), 950); };
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
const now = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const top2 = (back, step, label) => `<div class="top2"><a class="back" href="#${back}" aria-label="뒤로">‹</a><div class="steps"><b>${step ? step + '단계 / 4단계 · ' : ''}${label}</b>${step ? `<div class="bar">${[1, 2, 3, 4].map(i => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div></div>`;
const bubble = (text, img = 'yeomra', w = 88) => `<div class="bub"><img src="img/${img}.png" alt="염라대왕" style="width:${w}px"><div class="say"><div class="who">염라대왕</div><p>${text}</p></div></div>`;

/* ============ 저장소: 구글 시트(Apps Script) 또는 체험 모드 ============ */
function remoteApi(url) {
  const get = async p => { const r = await fetch(url + '?' + new URLSearchParams(p)); const j = await r.json(); if (j.error) throw new Error(j.error); return j; };
  const post = async b => { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }); const j = await r.json(); if (j.error) throw new Error(j.error); return j; };
  return {
    config: () => get({ action: 'config' }), stats: () => get({ action: 'stats' }), awards: () => get({ action: 'awards' }),
    list: (king, sort, page) => get({ action: 'list', king, sort, page, device }),
    checkCode: code => post({ action: 'checkCode', code }), submit: d => post({ action: 'submit', ...d }),
    like: id => post({ action: 'like', id, device }), report: id => post({ action: 'report', id, device }),
    find: (receipt, pin) => post({ action: 'find', receipt, pin })
  };
}
function demoApi() {
  // 체험 모드 전용 예시 판결문 (실제 운영 때는 쓰이지 않음)
  const S = [
    ['sejong', 1, '정의로운망치', '초5', '세종은 훈민정음을 만들고 나라를 크게 발전시켰지만, 부민 고소 금지법 때문에 억울한 백성이 하소연하지 못했어요. 업적이 크다고 잘못까지 사라지지는 않는다고 생각해요. 억울한 백성의 목소리도 함께 저울에 올려야 해요.', 128],
    ['sejong', 2, '업경지킴이', '초6', '사민 정책은 백성에게 힘든 일이었지만, 변호사 말처럼 세종은 북쪽 땅을 지키려 했고 끝까지 책임지려 했어요. 그 시대에는 나라를 지키는 일이 더 급했다고 봐요.', 96],
    ['sejong', 0, '저승판사별', '초4', '화폐 정책이 실패해서 백성들이 먹고살기 힘들어졌어요. 왕은 백성의 생활을 가장 먼저 생각해야 하니까 책임이 크다고 판결합니다.', 71],
    ['taejo', 1, '정직한업경', '중1', '위화도에서 돌아온 것은 군사들의 목숨을 지키려는 이유가 있었지만, 그 뒤 고려 왕족을 해친 일까지 옳다고 할 수는 없어요. 뜻이 옳아도 방법이 옳아야 한다고 생각합니다.', 88],
    ['taejong', 0, '칼날판사', '중2', '형제와 공신을 해친 것은 어떤 이유로도 가볍게 볼 수 없어요. 나라가 안정되었다고 해도 그 과정의 피를 잊으면 안 된다고 생각합니다.', 64],
    ['munjong', 2, '측우기소년', '초5', '문종은 세자 시절 측우기를 만들 만큼 백성을 생각했어요. 왕위에 오른 기간이 너무 짧았던 것은 문종 탓이 아니라고 생각해요.', 59],
    ['danjong', 2, '영월지기', '초6', '단종은 어린 나이에 왕이 되었고 스스로 고를 수 있는 것이 거의 없었어요. 왕이었다는 이유만으로 모든 책임을 지게 하는 것은 공정하지 않아요.', 77],
    ['sejo', 0, '균형저울', '중3', '계유정난으로 많은 사람이 목숨을 잃었고 어린 조카의 자리를 빼앗았어요. 나라를 강하게 했다는 결과가 그 피를 정당화할 수는 없다고 판결합니다.', 81],
    ['seongjong', 1, '침묵깨기', '중1', '성종은 경국대전을 완성한 좋은 왕이었지만, 아들에게 어머니의 죽음을 숨긴 침묵이 비극의 시작이 되었어요. 좋은 왕이라도 가족에 대한 책임은 남는다고 생각해요.', 69]
  ].map((s, i) => ({ id: 'ex' + i, king: s[0], verdict: s[1], nick: s[2], grade: s[3], reason: s[4], likes: s[5], status: 'approved', sample: true, time: Date.now() - (i + 1) * 3.6e6, receipt: KB[s[0]].short + '-' + (1001 + i) }));
  const base = { taejo: [124, 198, 90], taejong: [113, 130, 53], sejong: [43, 199, 296], munjong: [7, 27, 87], danjong: [8, 30, 126], sejo: [173, 151, 53], seongjong: [86, 124, 44] };
  const gbase = [130, 302, 584, 541, 281, 195, 129];
  const all = () => S.concat(LS.get('demo_entries', []));
  const phase = () => LS.get('demo_phase', C.DEMO_PHASE || 'open');
  const liked = () => LS.get('demo_liked', {});
  const wait = v => new Promise(r => setTimeout(() => r(v), 250));
  return {
    config: () => wait({ phase: phase(), dates: C.DATES || {}, demo: true }),
    checkCode: code => wait({ ok: String(code).replace(/\s/g, '') === String(C.DEMO_JUDGE_CODE || '').replace(/\s/g, '') }),
    submit: d => {
      const mine = LS.get('demo_entries', []);
      const receipt = KB[d.king].short + '-' + String(1100 + mine.length * 7 + Math.floor(Math.random() * 6)).padStart(4, '0');
      const pin = String(Math.floor(1000 + Math.random() * 9000));
      mine.push({ ...d, id: 'me' + Date.now(), receipt, pin, likes: 0, status: 'approved', time: Date.now() });
      LS.set('demo_entries', mine);
      return wait({ receipt, pin });
    },
    stats: () => {
      const kings = {}; K.forEach(k => { kings[k.id] = base[k.id].slice(); });
      const grades = gbase.slice();
      LS.get('demo_entries', []).forEach(e => { kings[e.king][e.verdict]++; const gi = G.indexOf(e.grade); if (gi > -1) grades[gi]++; });
      return wait({ kings, grades, sample: true });
    },
    list: (king, sort, page) => {
      if (phase() === 'open') return Promise.reject(new Error('판결문은 공개 기간에 열려요.'));
      const L = liked();
      let items = all().filter(e => e.king === king && e.status === 'approved').map(e => ({ ...e, liked: !!L[e.id], likes: e.likes + (L[e.id] ? 1 : 0) }));
      if (sort === 'like') items.sort((a, b) => b.likes - a.likes);
      else if (sort === 'new') items.sort((a, b) => b.time - a.time);
      else { const h = s => [...(s + device)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); items.sort((a, b) => h(a.id) - h(b.id)); }
      const pages = Math.max(1, Math.ceil(items.length / 3)), p = Math.min(Math.max(1, page), pages);
      return wait({ items: items.slice((p - 1) * 3, p * 3).map(({ pin, answers, ...rest }) => rest), page: p, pages, total: items.length });
    },
    like: id => { if (phase() !== 'vote') return Promise.reject(new Error('공감 투표 기간이 아니에요.')); const L = liked(); if (L[id]) return Promise.reject(new Error('이미 공감 망치를 두드렸어요.')); L[id] = 1; LS.set('demo_liked', L); return wait({ ok: true }); },
    report: () => wait({ ok: true }),
    find: (receipt, pin) => { const e = LS.get('demo_entries', []).find(x => x.receipt === receipt.trim() && x.pin === pin.trim()); return e ? wait({ entry: { ...e, pin: undefined }, award: '' }) : Promise.reject(new Error('접수번호나 비밀번호가 맞지 않아요.')); },
    awards: () => {
      if (!['result', 'closed'].includes(phase())) return Promise.reject(new Error('시상식은 발표일에 열려요.'));
      const pick = i => { const e = S[i]; return { nick: e.nick, grade: e.grade, king: e.king, receipt: e.receipt, reason: e.reason }; };
      return wait({ grand: pick(0), best: [pick(3), pick(7)], mirror: [pick(6), pick(5), pick(4)], lottery: ['침묵깨기', '업경도령', '판결왕', '저울지기'].map(n => ({ nick: n })), sample: true });
    }
  };
}
const api = DEMO ? demoApi() : remoteApi(C.API_URL);
let CFG = { phase: 'open', dates: C.DATES || {} };

/* ============ 판결 초안 (자동 임시 저장) ============ */
const blankDraft = king => ({ king, step: 0, ans: [0, 1, 2, 3].map(() => ({ pick: [], etc: '', text: '' })), verdict: -1, reason: '', last: '', nick: '', grade: '', saved: '' });
let draft = LS.get('draft', null);
const saveDraft = () => { draft.saved = now(); LS.set('draft', draft); };

/* ============ 화면들 ============ */
const S = {};
const phaseName = { open: '판결 접수 중', vote: '판결문 공개 · 공감 투표 중', result: '최고의 판결 발표', closed: '휴정 중' };

S.home = () => {
  if (CFG.phase === 'closed') return S.closed();
  const p = CFG.phase, D = CFG.dates || {};
  const cta = p === 'open' ? `<a class="btn pulse" href="#${LS.get('gate', false) ? 'kings' : 'gate'}">저승 법정 입장하기</a><a class="btn2" href="#info">공모 기간 · 상품 안내</a>`
    : p === 'vote' ? `<a class="btn pulse" href="#gallery">판결문 보고 공감 망치 두드리기</a><a class="btn2" href="#stats">판결 현황 보기</a>`
    : `<a class="btn pulse" href="#awards">저승 법정 시상식 보기</a><a class="btn2" href="#gallery">판결문 보기</a>`;
  const st = [['open', '① 판결 접수', D.open], ['vote', '② 공개·공감', D.vote], ['result', '③ 최고 판결', D.result]];
  return `<style>
  .home{max-width:600px;margin:0 auto;padding:16px 18px 28px;display:flex;flex-direction:column;gap:14px;min-height:calc(100dvh - 65px)}
  .home .news{width:100%;aspect-ratio:1264/560;object-fit:cover;object-position:top;border-radius:6px;border:2px solid var(--line);box-shadow:0 10px 24px rgba(0,0,0,.45);animation:paperIn 1.1s cubic-bezier(.2,.8,.3,1) both}
  @keyframes paperIn{0%{transform:translateY(-60px) rotate(-12deg);opacity:0}65%{transform:translateY(6px) rotate(1deg);opacity:1}100%{transform:rotate(-1.5deg)}}
  .home h1{font-size:clamp(34px,9vw,52px);line-height:1.12}
  .court{position:relative;align-self:center;width:min(320px,82vw)}
  .court img{width:100%;animation:bob 3.2s ease-in-out infinite}
  @keyframes bob{50%{transform:translateY(-10px) rotate(-1.5deg)}}
  .rise{position:absolute;animation:rise 5s ease-in infinite;opacity:0}
  @keyframes rise{0%{transform:translateY(0) scale(.7);opacity:0}20%{opacity:.9}100%{transform:translateY(-240px) scale(1.1);opacity:0}}
  .pop{animation:pop .6s .9s ease-out both}@keyframes pop{0%{transform:scale(.85);opacity:0}}
  .ph{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .ph div{border-radius:12px;background:var(--paper);color:var(--ink);border:2px solid var(--line);padding:8px;display:flex;flex-direction:column;gap:1px}
  .ph div.on{background:var(--yellow)}.ph small{font-size:11px;font-weight:700;color:#8E2119}.ph b{font-family:'Jua';font-weight:400;font-size:15px}
  @media(min-width:900px){.home{max-width:1140px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);column-gap:56px;align-content:center}.home .l,.home .r{display:flex;flex-direction:column;gap:16px}.home .l p{font-size:18px}}
  </style>
  <div class="home">
    <div class="l">
      <div style="display:flex;align-items:center;justify-content:space-between"><span class="pill">··· 저승 법정 특별 판사 모집 ···</span><span>${flame(16)}${flame(22, .4)}${flame(16, .8)}</span></div>
      <img class="news" src="img/news.jpg" alt="저승일보 긴급 속보: 충격! 조선의 모든 왕들은 재판을 받지 않았다">
      <h1>저승 법정이<br>다시 열렸다!</h1>
      <p class="sub" style="font-size:15px;color:#D8E6E3">염라대왕이 여러분을 저승 법정의 특별 판사로 임명합니다. 『왕을 심판하라』 속 조선 왕 7명 가운데 한 명을 골라 판결을 내려 주세요.</p>
    </div>
    <div class="r">
      <div class="court"><span class="rise" style="left:4%;bottom:15%">${flame(18)}</span><span class="rise" style="right:4%;bottom:25%;animation-delay:1.7s">${flame(22)}</span><span class="rise" style="left:25%;bottom:0;animation-delay:3.3s">${flame(14)}</span><img src="img/court.png" alt="신문을 든 염라대왕과 저승 관리들"></div>
      <div class="paper pop"><div class="who">염라대왕</div><p style="margin:2px 0 0;font-family:'Jua';font-size:18px;line-height:1.45">“오늘 감히 왕의 운명을 결정할 사람은… 바로 여러분이다!”</p></div>
      <div class="ph">${st.map(([k, t, d]) => `<div class="${k === p ? 'on' : ''}"><small>${k === p ? '지금' : esc(d || '')}</small><b>${t}</b></div>`).join('')}</div>
      ${cta}
    </div>
  </div>`;
};

S.closed = () => `<div class="screen">
  <span class="pill">··· 저승 법정 휴정 중 ···</span>
  <h1 style="text-shadow:0 0 18px rgba(127,227,214,.5)">이번 재판은<br>막을 내렸다!</h1>
  <div style="align-self:center;width:220px;height:220px;border-radius:50%;background:var(--paper);border:3px solid var(--line);box-shadow:0 0 40px rgba(127,227,214,.45);display:flex;justify-content:center;overflow:hidden;animation:bob 3.2s ease-in-out infinite"><img src="img/siwang.png" alt="저승 시왕" style="width:180px;margin-top:28px"></div>
  ${bubble('판사들 수고 많았다. 다음 재판이 열리면 이곳에 공고를 붙여 두마. 그때까지 책 속 재판을 다시 살펴 두거라.')}
  <div class="glass"><b style="color:var(--yellow)">다음 재판</b> 2권 출간과 함께 열릴 예정이에요. 날짜는 이 페이지에서 알려 드려요.</div>
  <div class="grow"></div>
  <a class="btn" href="#awards">지난 시상식 보기</a><a class="btn2" href="#stats">판결 현황 보기</a>
</div><style>@keyframes bob{50%{transform:translateY(-10px)}}</style>`;

let gq = null;
const newQuiz = () => { const idx = QUIZ.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 3); gq = { idx, i: 0, score: 0, picked: -1 }; };
S.gate = () => {
  if (CFG.phase !== 'open') return S.notOpen();
  if (LS.get('gate', false)) { setTimeout(() => go('kings')); return ''; }
  if (!gq) newQuiz();
  if (gq.i >= 3) {
    const ok = gq.score >= 2;
    return `<div class="screen">${top2('home', 0, '판사 출입 심사')}<h1>${ok ? '출입을 허가한다!' : '아직 문을 열 수 없다'}</h1>
    ${bubble(ok ? `${gq.score}문제를 맞혔구나. 책을 제대로 읽은 판사로다. 어서 들어오거라!` : `${gq.score}문제밖에 맞히지 못했구나. 책을 다시 떠올려 보고 다른 문제에 도전하거라.`)}
    <div class="grow"></div>${ok ? '<button class="btn pulse" id="gIn" type="button">저승 법정으로 들어가기</button>' : '<button class="btn" id="gRe" type="button">다른 문제로 다시 도전</button>'}</div>`;
  }
  const Q = QUIZ[gq.idx[gq.i]], done = gq.picked > -1;
  return `<div class="screen">${top2('home', 0, '판사 출입 심사')}
    <span class="pill">··· 판사 출입 심사 ···</span>
    <h1 style="text-shadow:0 0 16px rgba(127,227,214,.5)">멈춰라!<br>업경의 물음에 답하라</h1>
    ${bubble('이 문은 『왕을 심판하라』를 읽은 판사만 지날 수 있다. 세 문제 가운데 두 문제를 맞히면 문을 열어 주마.', 'yeomra', 96)}
    <div style="display:flex;justify-content:center;gap:8px" aria-label="문제 ${gq.i + 1} / 3">${[0, 1, 2].map(k => `<i style="width:12px;height:12px;border-radius:50%;background:${k < gq.i ? 'var(--spirit)' : k === gq.i ? 'var(--yellow)' : 'rgba(243,238,226,.3)'}"></i>`).join('')}</div>
    <div class="paper" style="display:flex;flex-direction:column;gap:8px">
      <small style="font-weight:700;color:#1F6B73">업경이 묻는다 · ${gq.i + 1} / 3</small>
      <h2 style="margin:0;font-family:'Jua';font-weight:400;font-size:20px;line-height:1.4">${esc(Q.q)}</h2>
      ${Q.opts.map((o, j) => { const cls = done ? (j === Q.a ? 'right' : j === gq.picked ? 'wrong shake' : '') : ''; return `<button type="button" class="opt qz ${cls}" data-j="${j}" ${done ? 'disabled' : ''}><span class="box" style="${done && j === Q.a ? 'background:#2FA89A;border-color:#2FA89A' : ''}">${done && j === Q.a ? '✓' : ''}</span><span style="flex:1;font-weight:700">${esc(o)}</span>${done && j === Q.a ? '<span class="seal" style="padding:2px 8px;border:2.5px solid #2FA89A;border-radius:8px;color:#1F8A7E;font-family:\'Black Han Sans\'">정답</span>' : ''}</button>`; }).join('')}
    </div>
    <div class="grow"></div></div>`;
};
const pass = () => { LS.set('gate', true); gq = null; bang('출입 허가!'); setTimeout(() => go('kings'), 750); };
const bindGate = () => {
  const gi = document.getElementById('gIn'), gr = document.getElementById('gRe');
  if (gi) gi.onclick = pass;
  if (gr) gr.onclick = () => { newQuiz(); render(); };
  document.querySelectorAll('.qz').forEach(b => b.onclick = () => {
    if (gq.picked > -1) return; const Q = QUIZ[gq.idx[gq.i]];
    gq.picked = +b.dataset.j; if (gq.picked === Q.a) gq.score++;
    render();
    setTimeout(() => { gq.i++; gq.picked = -1; render(); }, gq.picked === Q.a ? 900 : 1500);
  });
};

S.notOpen = () => `<div class="screen">${top2('home', 0, '판결 접수')}<h1>지금은 판결을 받지 않는다</h1>${bubble(CFG.phase === 'vote' ? '판결 접수는 끝났다. 이제 다른 판사들의 판결문을 읽고 공감 망치를 두드려 보거라.' : '판결 접수가 끝났다. 시상식을 확인해 보거라.')}<div class="grow"></div><a class="btn" href="#${CFG.phase === 'vote' ? 'gallery' : 'awards'}">${CFG.phase === 'vote' ? '판결문 보러 가기' : '시상식 보기'}</a></div>`;

S.info = () => {
  const D = CFG.dates || {};
  const P = [['yeomra', '염라대왕상', '대상 1명', '문화상품권 3만 원'], ['judge', '명판관상', '최우수 2명', '문화상품권 1만 원'], ['lawyer', '업경상', '공감 투표 상위 3명', '『왕을 심판하라 2』'], ['siwang', '시왕상', '참가자 추첨 4명', '문화상품권 5천 원']];
  return `<div class="screen">${top2('home', 0, '저승 법정 공고문')}
  <h1>저승 법정 공고</h1>
  <div class="paper" style="display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:14px">
    <b>판결 접수</b><span>${esc(D.open || '')}</span><b>공개·공감 투표</b><span>${esc(D.vote || '')}</span><b>최고 판결 발표</b><span>${esc(D.result || '')}</span>
    <b>누가?</b><span>『왕을 심판하라』를 읽은 초3~중3 학생 누구나</span><b>어떻게?</b><span>판사 이름(닉네임)으로만 응모해요. 이름·연락처는 받지 않아요.</span>
  </div>
  <b style="font-family:'Jua';font-weight:400;font-size:17px;color:var(--spirit)">염라대왕이 내리는 상 · 모두 10명</b>
  ${P.map(([i, n, c, p]) => `<div class="paper" style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:#fff"><span style="width:52px;height:52px;flex:none;border-radius:50%;background:#D5EEF0;overflow:hidden;display:flex;justify-content:center"><img src="img/${i}.png" alt="" style="width:52px;height:auto"></span><span><b style="font-family:'Jua';font-weight:400;font-size:17px">${n}</b> <small style="color:var(--red);font-weight:700">${c}</small><br><span style="font-size:13px">${p}</span></span></div>`).join('')}
  <p class="sub">수상자는 판사 이름과 접수번호로만 발표하고, 상품은 보호자 확인 뒤 보내 드려요.</p>
  <a class="btn2" href="#rules">심사 기준 · 유의사항 보기 ›</a>
  <div class="grow"></div>${CFG.phase === 'open' ? '<a class="btn" href="#gate">판결하러 가기</a>' : ''}</div>`;
};

S.rules = () => {
  const cr = [['근거가 타당한가', '책 속 증언과 역사적 사실을 근거로 들었나요?', 40], ['생각이 깊은가', '왕의 입장과 백성의 입장을 함께 따져 보았나요?', 30], ['내 말로 썼는가', '자기 생각을 자기 말로 분명하게 썼나요?', 20], ['공감 투표', '다른 판사들의 공감 망치 수', 10]];
  const link = (u, t) => u ? `<a class="btn2" style="font-size:14px;min-height:46px" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : `<span class="btn2" style="font-size:14px;min-height:46px;opacity:.6">${t}</span>`;
  return `<div class="screen">${top2('info', 0, '심사 기준과 유의사항')}
  <h1>염라대왕은 이렇게 심사한다</h1>
  <div class="paper" style="display:flex;flex-direction:column;gap:10px">${cr.map(([t, d, v]) => `<div><div style="display:flex;justify-content:space-between;font-family:'Jua';font-size:16px"><span>${t}</span><span style="color:var(--red)">${v}점</span></div><div style="height:10px;border-radius:5px;background:#E3D6BA;overflow:hidden"><div style="width:${v * 2.5}%;height:10px;background:var(--red)"></div></div><small>${d}</small></div>`).join('')}</div>
  <div class="glass"><b style="font-family:'Jua';font-weight:400;font-size:16px;color:var(--yellow)">판사가 지켜야 할 법도</b>
  <ul style="margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px"><li>한 판사는 왕마다 판결문 1편씩, 최대 7편까지 낼 수 있어요.</li><li>상은 한 판사에게 하나만 드려요.</li><li>다른 사람의 글을 베끼거나 AI가 쓴 글은 수상이 취소돼요.</li><li>판결문은 선생님 확인을 거쳐 공개 기간에 공개돼요.</li></ul></div>
  <p class="sub">판결문의 저작권은 판사에게 있어요. 수상작은 책과 홍보에 소개될 수 있어요. 문의: ${esc(C.CONTACT || '')}</p>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${link(C.PRIVACY_URL, '개인정보 처리방침')}${link(C.TEACHER_GUIDE_URL, '선생님용 안내 자료')}</div>
  <div class="grow"></div>${CFG.phase === 'open' ? '<a class="btn" href="#gate">판결하러 가기</a>' : ''}</div>`;
};

S.kings = () => {
  if (CFG.phase !== 'open') return S.notOpen();
  if (!LS.get('gate', false)) { setTimeout(() => go('gate')); return ''; }
  return `<div class="screen">${top2('home', 1, '피고 소환하기')}
  <span class="pill">··· 피고를 들여보내라! ···</span>
  <h1>어느 왕에게 소환장을 보낼까?</h1><p class="sub">책에서 재판을 지켜본 왕을 골라 주세요.${draft && draft.king ? ' 쓰던 판결은 이어서 쓸 수 있어요.' : ''}</p>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">${K.map(k => `<button type="button" class="kc" data-k="${k.id}" style="display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:var(--paper);color:var(--ink);border:2px solid var(--line);padding:0;text-align:left;cursor:pointer;${draft && draft.king === k.id ? 'box-shadow:0 0 0 3px var(--yellow);' : ''}">
    <span style="display:flex;justify-content:space-between;width:100%;padding:3px 8px;background:var(--red);color:#fff;font-size:11px;font-weight:700"><span>저승 법정 소환장</span><span>${k.no}</span></span>
    <span style="display:flex;gap:6px;padding:6px 8px 8px 4px;align-items:flex-end"><img src="img/${k.id}.png" alt="" style="width:52px;height:72px;object-fit:contain;object-position:bottom;flex:none"><span style="display:flex;flex-direction:column;gap:2px"><b style="font-family:'Jua';font-weight:400;font-size:16px;line-height:1.2">${k.name}</b><small style="line-height:1.35">${esc(k.title.replace(k.short, '').replace(/^[은는의,]\s*/, ''))}</small></span></span></button>`).join('')}
  <div style="display:flex;align-items:center;gap:6px;padding:8px;border-radius:12px;border:2px dashed var(--line);background:#D5EEF0;color:#10282B"><img src="img/siwang.png" alt="" style="width:56px"><small><b style="font-family:'Jua';font-weight:400;font-size:15px;color:#1F6B73">2·3권 왕들</b><br>소환 대기 중</small></div></div></div>`;
};
const bindKings = () => document.querySelectorAll('.kc').forEach(b => b.onclick = () => {
  const k = b.dataset.k;
  if (!draft || draft.king !== k) { draft = blankDraft(k); saveDraft(); }
  b.style.position = 'relative'; b.classList.add('chosen');
  const s = document.createElement('span'); s.className = 'seal'; s.textContent = '소환';
  s.style.cssText = 'position:absolute;right:8px;bottom:8px;padding:4px 8px;border:3px solid var(--red);border-radius:8px;color:var(--red);background:rgba(255,255,255,.85);font-family:"Black Han Sans";font-size:20px';
  b.appendChild(s); setTimeout(() => go('think'), 700);
});

const needDraft = () => { if (CFG.phase !== 'open') return S.notOpen(); if (!draft || !draft.king) { setTimeout(() => go('kings')); return ''; } return null; };
S.think = () => {
  const n = needDraft(); if (n !== null) return n;
  const k = KB[draft.king], i = Math.min(draft.step, 3), q = k.qs[i], a = draft.ans[i], cs = k.cases[i % k.cases.length];
  const opts = q.opts ? q.opts.map((o, j) => `<button type="button" class="opt ${a.pick.includes(j) ? 'on' : ''} ${justSel === 'q' + i + '-' + j ? 'just' : ''}" data-j="${j}" aria-pressed="${a.pick.includes(j)}"><span class="box">${a.pick.includes(j) ? '✓' : ''}</span><span>${esc(o)}</span></button>`).join('') : '';
  return `<div class="screen">${top2('kings', 2, '판사가 되어 생각 정리하기')}
  <div style="position:relative;border-radius:22px;overflow:hidden;background:#fff;box-shadow:0 0 0 2px var(--spirit),0 0 24px #2FA89A;flex:none"><img src="img/scene_${k.id}.jpg" alt="업경에 비친 ${k.short} 시대의 장면" style="width:100%;height:150px;object-fit:cover;display:block"><span style="position:absolute;left:10px;top:10px;padding:3px 10px;border-radius:999px;background:rgba(14,40,48,.85);color:var(--spirit);font-size:12px;font-weight:700">업경에 비친 장면 · ${esc(cs[0])}</span></div>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
    <div style="display:flex;align-items:center;gap:6px;padding:6px 8px 6px 4px;border-radius:12px;background:rgba(243,238,226,.1);border:1.5px solid #FF8A6A"><img src="img/prosecutor.png" alt="" style="width:38px;height:52px;object-fit:contain;object-position:top;flex:none"><span><small style="color:#FF8A6A;font-weight:700">저승 검사</small><br><b style="font-size:13px;line-height:1.35">“${esc(cs[1])}”</b></span></div>
    <div style="display:flex;align-items:center;gap:6px;padding:6px 8px 6px 4px;border-radius:12px;background:rgba(243,238,226,.1);border:1.5px solid var(--spirit)"><img src="img/lawyer.png" alt="" style="width:38px;height:52px;object-fit:contain;object-position:top;flex:none"><span><small style="color:var(--spirit);font-weight:700">저승 변호사</small><br><b style="font-size:13px;line-height:1.35">“${esc(cs[2])}”</b></span></div>
  </div>
  <div class="paper" style="display:flex;flex-direction:column;gap:8px">
    <div style="display:flex;justify-content:space-between;align-items:center"><span style="width:30px;height:30px;border-radius:50%;border:2px solid #6A5AA6;color:#6A5AA6;display:flex;align-items:center;justify-content:center;font-family:'Jua'">${i + 1}</span><small style="font-weight:700">질문 ${i + 1} / 4${q.type === 'multi' ? ' · 여러 개 골라도 돼요' : ''}</small></div>
    <h2 style="margin:0;font-family:'Jua';font-weight:400;font-size:19px;line-height:1.4">${esc(q.q)}</h2>
    ${opts}
    ${q.etc ? `<label style="display:flex;align-items:center;gap:8px;min-height:46px;padding:0 10px;border-radius:12px;border:2px solid #E3D6BA;background:#fff"><b style="font-size:14px">기타</b><input id="etc" value="${esc(a.etc)}" placeholder="내 생각을 직접 써도 돼요" style="flex:1;border:none;outline:none;background:transparent;font-size:16px;color:var(--ink)"></label>` : ''}
    ${q.type === 'text' || q.reason ? `<label class="lab" style="color:var(--ink)">${q.type === 'text' ? '내 생각' : '이유'}<textarea id="txt" class="field" rows="${q.type === 'text' ? 4 : 2}" placeholder="${q.type === 'text' ? '책에서 본 증언이나 사실을 떠올리며 써 보세요.' : '왜 그렇게 생각했나요?'}">${esc(a.text)}</textarea></label>` : ''}
    <span class="err" id="thE" style="color:var(--red)"></span>
  </div>
  <div class="grow"></div>
  <div class="row2"><button class="btn2" id="prev" type="button">이전</button><button class="btn" id="next" type="button">${i < 3 ? '다음 질문' : '판결 내리러 가기'}</button></div></div>`;
};
const bindThink = () => {
  const nx = document.getElementById('next'); if (!nx) return;
  const k = KB[draft.king], i = Math.min(draft.step, 3), q = k.qs[i], a = draft.ans[i];
  document.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    const j = +b.dataset.j;
    if (q.type === 'multi') a.pick = a.pick.includes(j) ? a.pick.filter(x => x !== j) : a.pick.concat(j); else a.pick = [j];
    justSel = 'q' + i + '-' + j;
    saveDraft(); render();
  });
  const etc = document.getElementById('etc'), txt = document.getElementById('txt');
  if (etc) etc.oninput = () => { a.etc = etc.value; saveDraft(); };
  if (txt) txt.oninput = () => { a.text = txt.value; saveDraft(); };
  document.getElementById('prev').onclick = () => { if (i === 0) go('kings'); else { draft.step = i - 1; saveDraft(); render(); } };
  nx.onclick = () => {
    const ok = q.type === 'text' ? a.text.trim().length >= 5 : (a.pick.length > 0 || a.etc.trim().length > 0);
    if (!ok) { document.getElementById('thE').textContent = q.type === 'text' ? '한두 문장이라도 생각을 적어 주세요.' : '하나를 고르거나 기타에 적어 주세요.'; return; }
    if (i < 3) { draft.step = i + 1; saveDraft(); render(); window.scrollTo(0, 0); } else { saveDraft(); go('verdict'); }
  };
};

S.verdict = () => {
  const n = needDraft(); if (n !== null) return n;
  const k = KB[draft.king];
  return `<div class="screen">${top2('think', 3, '최종 판결 내리기')}
  <div style="display:flex;align-items:flex-end;gap:10px"><img src="img/judge.png" alt="망치를 든 어린이 판사" style="width:120px;flex:none"><div style="display:flex;flex-direction:column;gap:6px;padding-bottom:6px"><span style="font-family:'Black Han Sans';font-size:30px;color:#FF8A6A;text-shadow:0 0 14px rgba(255,106,61,.6);transform:rotate(-4deg)">탕! 탕! 탕!</span><h1 style="font-family:'Jua';font-size:21px;text-shadow:none">판사여, 이제 판결을 내릴 시간이다</h1></div></div>
  <div style="display:flex;align-items:center;gap:8px"><img src="img/${k.id}.png" alt="" style="width:34px;height:46px;object-fit:contain;object-position:top"><span style="font-family:'Jua';font-size:19px">나는 ${k.short}에게…</span></div>
  ${V.map((v, j) => `<button type="button" class="opt vd ${draft.verdict === j ? 'on' : ''} ${justSel === 'v' + j ? 'just' : ''}" data-j="${j}" aria-pressed="${draft.verdict === j}" style="min-height:60px;font-size:16px;font-weight:700;background:${draft.verdict === j ? '#FFF3B8' : 'var(--paper)'};border-color:${draft.verdict === j ? 'var(--red)' : 'var(--line)'}"><span class="box">${draft.verdict === j ? '✓' : ''}</span><span style="flex:1">${v}</span>${draft.verdict === j ? '<span class="seal" style="padding:3px 7px;border:2.5px solid var(--red);border-radius:8px;color:var(--red);font-family:\'Black Han Sans\'">판결</span>' : ''}</button>`).join('')}
  <div class="spirit" style="display:flex;gap:8px;align-items:flex-start"><img src="img/yeomra.png" alt="" style="width:34px;flex:none"><span>“판결에는 정해진 답이 없다. <b style="color:var(--yellow)">어떤 증거와 이유로</b> 판단했는지가 가장 중요하니라.”</span></div>
  <div class="grow"></div><button class="btn" id="vnext" type="button" ${draft.verdict < 0 ? 'disabled' : ''}>${draft.verdict < 0 ? '판결을 하나 골라 주세요' : '판결 이유 쓰러 가기'}</button></div>`;
};
const bindVerdict = () => {
  document.querySelectorAll('.vd').forEach(b => b.onclick = () => { draft.verdict = +b.dataset.j; justSel = 'v' + draft.verdict; saveDraft(); render(); bang('탕!'); });
  const n = document.getElementById('vnext'); if (n) n.onclick = () => go('write');
};

const nickBad = s => /\d{6,}|01[016789]|학교|초등|중학|@/.test(s);
S.write = () => {
  const n = needDraft(); if (n !== null) return n;
  if (draft.verdict < 0) { setTimeout(() => go('verdict')); return ''; }
  const k = KB[draft.king];
  return `<div class="screen">${top2('verdict', 4, '최종 판결문 작성하기')}
  <div class="paper" style="display:flex;flex-direction:column;gap:8px">
    <span style="align-self:flex-start;padding:3px 9px;border-radius:8px;background:#FFF3B8;border:1.5px solid var(--red);font-size:12px;font-weight:700;color:#8E2119">나는 ${k.short}에게 ${esc(V[draft.verdict])}</span>
    <h1 style="font-family:'Jua';font-size:20px;text-shadow:none">그렇게 생각한 이유를 써 봅시다</h1>
    <textarea id="rs" class="field" rows="7" placeholder="책에 먼저 써 본 판결문을 옮겨 적어도 좋아요. 증인의 말이나 역사적 사실을 근거로 설명해 주세요.">${esc(draft.reason)}</textarea>
    <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700"><span id="sv" style="color:#1F6B73">${draft.saved ? '자동 임시 저장됨 · ' + draft.saved : ''}</span><span id="cnt">${draft.reason.trim().length}자 / 50자 이상</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${['제가 이렇게 판결한 까닭은 ', '그 증거로 ', '만약 내가 그 시대에 있었다면 '].map(s => `<button type="button" class="st" style="min-height:44px;padding:0 10px;border-radius:999px;border:1.5px solid var(--line);background:#fff;color:var(--ink);font-size:12px;font-weight:700;cursor:pointer">${s.trim()}…</button>`).join('')}</div>
  </div>
  <details class="spirit"><summary style="cursor:pointer;min-height:28px"><b style="color:var(--spirit)">염라대왕의 마지막 질문</b>에도 답해 볼래요? (선택)</summary><p style="margin:8px 0;font-family:'Jua';font-size:16px">“${esc(k.last)}”</p><textarea id="ls" class="field" rows="3" placeholder="내 생각을 짧게 적어 보세요.">${esc(draft.last)}</textarea></details>
  <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px">
    <label class="lab">판사 이름(닉네임)<input id="nk" class="field" maxlength="12" value="${esc(draft.nick)}" placeholder="예: 정의로운망치" style="background:var(--paper);border-color:var(--line)"></label>
    <label class="lab">학년<select id="gr" class="field" style="background:var(--paper);border-color:var(--line)"><option value="">선택</option>${G.map(g => `<option ${draft.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
  </div>
  <p class="sub" style="font-size:12px">실제 이름·학교·연락처는 쓰지 마세요. 판결문은 공개 기간 전까지 아무에게도 보이지 않아요.</p>
  <span class="err" id="wE"></span>
  <div class="grow"></div><button class="btn" id="wnext" type="button">다 썼어요, 확인하기</button></div>`;
};
const bindWrite = () => {
  const rs = document.getElementById('rs'); if (!rs) return;
  const up = () => { draft.reason = rs.value; saveDraft(); document.getElementById('cnt').textContent = rs.value.trim().length + '자 / 50자 이상'; document.getElementById('sv').textContent = '자동 임시 저장됨 · ' + draft.saved; };
  rs.oninput = up;
  document.querySelectorAll('.st').forEach(b => b.onclick = () => { rs.value += (rs.value && !rs.value.endsWith(' ') ? ' ' : '') + b.textContent.replace('…', ' '); rs.focus(); up(); });
  const ls = document.getElementById('ls'); ls.oninput = () => { draft.last = ls.value; saveDraft(); };
  const nk = document.getElementById('nk'), gr = document.getElementById('gr');
  nk.oninput = () => { draft.nick = nk.value; saveDraft(); }; gr.onchange = () => { draft.grade = gr.value; saveDraft(); };
  document.getElementById('wnext').onclick = () => {
    const E = document.getElementById('wE');
    if (draft.reason.trim().length < 50) return E.textContent = '판결 이유를 50자 이상 써 주세요.';
    if (draft.nick.trim().length < 2) return E.textContent = '판사 이름(닉네임)을 2글자 이상 지어 주세요.';
    if (nickBad(draft.nick) || /01[016789][- ]?\d{3,4}/.test(draft.reason)) return E.textContent = '학교 이름이나 전화번호 같은 개인정보는 빼 주세요.';
    if (!draft.grade) return E.textContent = '학년을 골라 주세요.';
    go('confirm');
  };
};

let checks = { a: false, b: false }, sending = false;
S.confirm = () => {
  const n = needDraft(); if (n !== null) return n;
  if (draft.reason.trim().length < 50 || !draft.nick || !draft.grade) { setTimeout(() => go('write')); return ''; }
  const k = KB[draft.king], ck = (id, on, t) => `<button type="button" class="opt ck ${justSel === 'c' + id ? 'just' : ''}" data-c="${id}" aria-pressed="${on}" style="min-height:54px;font-weight:700;background:${on ? '#FFF3B8' : 'var(--paper)'};border-color:${on ? 'var(--red)' : 'var(--line)'}"><span class="box">${on ? '✓' : ''}</span><span>${t}</span></button>`;
  return `<div class="screen">${top2('write', 4, '제출 전 마지막 확인')}
  ${bubble('망치를 내리치면 되돌릴 수 없다. 이대로 판결하겠느냐?', 'yeomra', 84)}
  <div class="paper" style="background:#fff;display:flex;flex-direction:column;gap:8px">
    <div style="display:grid;grid-template-columns:64px 1fr;row-gap:6px;font-size:14px"><b>피고</b><span style="font-family:'Jua';font-size:16px">${k.no} 왕 ${k.name}</span><b>판결</b><span style="font-family:'Jua';font-size:16px;color:var(--red)">${VS[draft.verdict]}</span><b>판사</b><span style="font-family:'Jua';font-size:16px">${esc(draft.nick)} · ${esc(draft.grade)}</span></div>
    <p style="margin:0;padding:10px;border-radius:10px;background:#F7EFE0;font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(draft.reason)}</p>
  </div>
  ${ck('a', checks.a, '내가 직접 생각하고 쓴 판결문이에요. (베끼거나 AI가 쓴 글이 아니에요)')}
  ${ck('b', checks.b, '상을 받으면 내 판결문이 책이나 홍보에 소개될 수 있어요.')}
  <span class="err" id="cE"></span>
  <div class="grow"></div>
  <div class="row2"><a class="btn2" href="#write">고치기</a><button class="btn ${checks.a && checks.b ? 'pulse' : ''}" id="send" type="button" ${checks.a && checks.b && !sending ? '' : 'disabled'}>${sending ? '접수하는 중…' : checks.a && checks.b ? '탕! 판결하기' : '두 가지를 확인해 주세요'}</button></div></div>`;
};
const bindConfirm = () => {
  document.querySelectorAll('.ck').forEach(b => b.onclick = () => { checks[b.dataset.c] = !checks[b.dataset.c]; justSel = 'c' + b.dataset.c; render(); });
  const s = document.getElementById('send'); if (!s) return;
  s.onclick = async () => {
    if (sending) return; sending = true; render();
    const k = KB[draft.king];
    const answers = draft.ans.map((a, i) => { const q = k.qs[i]; const picked = (q.opts ? a.pick.map(j => q.opts[j]) : []).concat(a.etc.trim() ? ['기타: ' + a.etc.trim()] : []); return [picked.join(' / '), a.text.trim()].filter(Boolean).join(' | 이유·생각: '); });
    try {
      const r = await api.submit({ king: draft.king, verdict: draft.verdict, answers, reason: draft.reason.trim(), last: draft.last.trim(), nick: draft.nick.trim(), grade: draft.grade, device });
      const mine = LS.get('mine', []); mine.unshift({ receipt: r.receipt, pin: r.pin, king: draft.king, verdict: draft.verdict, nick: draft.nick.trim(), grade: draft.grade, time: Date.now() });
      LS.set('mine', mine.slice(0, 20)); LS.del('draft'); draft = null; checks = { a: false, b: false }; sending = false;
      bang('탕! 탕! 탕!'); setTimeout(() => go('cert'), 800);
    } catch (x) { sending = false; render(); const E = document.getElementById('cE'); if (E) E.textContent = '접수하지 못했어요: ' + x.message + ' 잠시 뒤 다시 눌러 주세요.'; }
  };
};

S.cert = () => {
  const m = LS.get('mine', [])[0]; if (!m) { setTimeout(() => go('find')); return ''; }
  const k = KB[m.king];
  const rod = '<div style="display:flex;align-items:center;height:18px"><span style="width:14px;height:18px;border-radius:6px;background:#6B3E1F;border:2px solid var(--line)"></span><span style="flex:1;height:12px;background:#A86A3A;border-top:2px solid var(--line);border-bottom:2px solid var(--line)"></span><span style="width:14px;height:18px;border-radius:6px;background:#6B3E1F;border:2px solid var(--line)"></span></div>';
  return `<div class="screen">${top2('home', 0, '판결 접수 완료')}
  <h1 style="text-align:center">${flame(18)} 판결이 접수되었다! ${flame(18, .5)}</h1>
  <div>${rod}<div style="position:relative;margin:0 8px;padding:14px 16px 16px;background:#F7E7C4;border-left:2px solid var(--line);border-right:2px solid var(--line);color:var(--ink);display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center">
    <span style="font-family:'Jua';font-size:21px;color:var(--red)">저승 법정 판사 임명장</span>
    <div style="display:grid;grid-template-columns:60px 1fr;width:100%;border:1.5px solid #8A5A2B;font-size:13px"><b style="padding:4px;background:#E8C9A0">판사</b><span style="padding:4px;background:#fff">${esc(m.nick)} · ${esc(m.grade)}</span><b style="padding:4px;background:#E8C9A0;border-top:1.5px solid #8A5A2B">피고</b><span style="padding:4px;background:#fff;border-top:1.5px solid #8A5A2B">${k.no} 왕 ${k.name}</span></div>
    <span style="font-size:13px;line-height:1.5;padding-right:46px">위 판사는 “${VS[m.verdict]}”${jo(VS[m.verdict], '이라는', '라는').slice(VS[m.verdict].length)}<br>판결을 내렸음을 증명한다.</span>
    <span style="position:absolute;right:16px;bottom:14px;width:42px;height:42px;display:flex;align-items:center;justify-content:center;border:2.5px solid var(--red);border-radius:6px;color:var(--red);font-family:'Black Han Sans';font-size:13px;line-height:1.05;transform:rotate(-6deg)">염라<br>대왕</span>
  </div>${rod}</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <div><small style="color:var(--spirit);font-weight:700">접수번호</small><div style="padding:8px;border-radius:12px;background:var(--yellow);color:var(--ink);border:2px solid var(--line);font-family:'Jua';font-size:24px;text-align:center">${esc(m.receipt)}</div></div>
    <div><small style="color:var(--spirit);font-weight:700">비밀번호</small><div style="padding:8px;border-radius:12px;background:var(--paper);color:var(--ink);border:2px solid var(--line);font-family:'Jua';font-size:24px;letter-spacing:.3em;text-align:center">${esc(m.pin)}</div></div>
  </div>
  <div style="padding:10px 12px;border-radius:14px;background:rgba(200,55,45,.2);border:1.5px solid #FF8A6A;font-size:14px"><b style="color:#FFB49E">꼭 저장하세요!</b> 이 번호는 다시 찾을 수 없어요. 임명장을 저장하거나 보호자께 알려 주세요. 수상하면 이 번호로 상을 받아요.${DEMO ? ' (체험 모드라 실제로 접수되지는 않았어요)' : ''}</div>
  <div class="grow"></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn2" id="saveImg" type="button">임명장 저장</button><button class="btn2" id="share" type="button">친구에게 알리기</button></div>
  <a class="btn" href="#stats" style="font-size:18px">다른 판사들은 어떻게 판결했을까?</a>
  ${CFG.phase === 'open' ? '<a class="btn2" href="#kings">다른 왕도 판결하기</a>' : ''}</div>`;
};
const drawCert = async m => {
  const k = KB[m.king], c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  try { await document.fonts.ready; } catch (e) {}
  x.fillStyle = '#0E2830'; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#F7E7C4'; x.fillRect(90, 150, 900, 1050); x.fillStyle = '#A86A3A'; x.fillRect(60, 120, 960, 40); x.fillRect(60, 1190, 960, 40);
  x.fillStyle = '#C8372D'; x.textAlign = 'center'; x.font = '72px Jua, sans-serif'; x.fillText('저승 법정 판사 임명장', 540, 290);
  const img = new Image(); img.src = 'img/' + k.id + '.png';
  await new Promise(r => { img.onload = r; img.onerror = r; });
  if (img.naturalWidth) { const h = 380, w = h * img.naturalWidth / img.naturalHeight; x.drawImage(img, 540 - w / 2, 340, w, h); }
  x.fillStyle = '#2A1E14'; x.font = '52px Jua, sans-serif'; x.fillText('판사 ' + m.nick + ' · ' + m.grade, 540, 820); x.fillText('피고 ' + k.no + ' 왕 ' + k.name, 540, 900);
  x.font = '44px "Noto Sans KR", sans-serif'; x.fillText('“' + VS[m.verdict] + '”' + jo(VS[m.verdict], '이라는', '라는').slice(VS[m.verdict].length) + ' 판결을 내렸음을 증명한다.', 540, 990);
  x.fillStyle = '#F6E35A'; x.fillRect(250, 1040, 580, 100); x.fillStyle = '#2A1E14'; x.font = '56px Jua, sans-serif'; x.fillText('접수번호 ' + m.receipt, 540, 1110);
  x.save(); x.translate(905, 1090); x.rotate(-0.1); x.strokeStyle = '#C8372D'; x.lineWidth = 8; x.strokeRect(-70, -70, 140, 140); x.fillStyle = '#C8372D'; x.font = '48px "Black Han Sans", sans-serif'; x.fillText('염라', 0, -8); x.fillText('대왕', 0, 50); x.restore();
  x.fillStyle = '#F3EEE2'; x.font = '36px "Noto Sans KR", sans-serif'; x.fillText('『왕을 심판하라』 역사 판결문 공모전', 540, 1300);
  return c.toDataURL('image/png');
};
const bindCert = () => {
  const m = LS.get('mine', [])[0]; const b = document.getElementById('saveImg'); if (!b || !m) return;
  b.onclick = async () => {
    const url = await drawCert(m);
    const md = document.createElement('div'); md.className = 'modal'; md.innerHTML = `<div class="paper" style="display:flex;flex-direction:column;gap:10px;text-align:center"><b style="font-family:'Jua';font-size:18px">임명장 이미지</b><img src="${url}" alt="판사 임명장 이미지" style="width:100%;border-radius:10px"><small>휴대폰은 이미지를 길게 눌러, PC는 오른쪽 클릭해서 저장하세요.</small><a class="btn" href="${url}" download="판사임명장_${esc(m.receipt)}.png" style="font-size:17px">이미지 내려받기</a><button class="btn2" type="button" style="color:var(--ink);border-color:var(--ink)">닫기</button></div>`;
    md.querySelector('button').onclick = () => md.remove(); md.onclick = e => { if (e.target === md) md.remove(); };
    document.body.appendChild(md);
  };
  document.getElementById('share').onclick = async () => {
    const text = '저승 법정 특별 판사로 임명되었어요! 『왕을 심판하라』 역사 판결문 공모전에서 너도 판결해 봐! ' + location.href.split('#')[0];
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('알림 문구를 복사했어요. 친구에게 붙여 넣어 보세요.'); } } catch (e) { toast('복사하지 못했어요. 주소를 직접 알려 주세요.'); }
  };
};

S.stats = () => `<div class="screen">${top2('home', 0, '저승 법정 판결 현황')}<h1>판사들은 어떻게 판결했을까?</h1><p class="sub">${CFG.phase === 'open' ? '판결문은 공개 기간까지 비밀! 판결 결과만 먼저 보여 줄게요.' : '지금까지 모인 판결 결과예요.'}</p><div id="st"><p class="loading">업경에 판결을 비추는 중…</p></div></div>`;
const loadStats = async () => {
  const el = document.getElementById('st'); if (!el) return;
  const t = setTimeout(() => { el.innerHTML = '<p class="err">업경이 흐려졌어요. 잠시 뒤 다시 열어 주세요.</p>'; }, 10000);
  try {
    const r = await api.stats(); clearTimeout(t);
    const col = ['#C8372D', '#F2B33D', '#4FB3A9'], fg = ['#fff', '#2A1E14', '#10282B'];
    const m = LS.get('mine', [])[0]; let mineLine = '';
    if (m && r.kings[m.king]) { const a = r.kings[m.king], s = a.reduce((p, c) => p + c, 0) || 1; mineLine = `<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:var(--yellow);color:var(--ink);border:2px solid var(--line);margin-bottom:12px"><img src="img/judge.png" alt="" style="width:40px"><span>${KB[m.king].short} 재판에서 <b>나와 같은 판결(${VS[m.verdict]})</b>을 내린 판사는 <b style="font-family:'Jua';font-size:22px;color:var(--red)">${Math.round(a[m.verdict] / s * 100)}%</b></span></div>`; }
    let even = null, ev = 1e9;
    const rows = K.map(k => { const a = r.kings[k.id] || [0, 0, 0], s = a.reduce((p, c) => p + c, 0); if (s > 5) { const d = Math.max(...a) - Math.min(...a.slice(0, 2)); if (Math.abs(a[0] - a[1]) / s < ev) { ev = Math.abs(a[0] - a[1]) / s; even = k; } } return `<div style="display:flex;align-items:center;gap:8px"><img src="img/${k.id}.png" alt="" style="width:30px;height:40px;object-fit:contain;object-position:top;flex:none"><div style="flex:1"><div style="display:flex;justify-content:space-between;font-size:13px"><b style="font-family:'Jua';font-weight:400;font-size:15px">${k.short}</b><span>판결 ${s.toLocaleString()}건</span></div><div style="display:flex;border-radius:8px;overflow:hidden;background:#E3D6BA;height:24px;${m && m.king === k.id ? 'box-shadow:0 0 0 2.5px var(--red);' : ''}">${s ? a.map((v, j) => { const p = Math.round(v / s * 100); return p ? `<span style="width:${p}%;background:${col[j]};color:${fg[j]};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700">${p >= 12 ? p + '%' : ''}</span>` : ''; }).join('') : ''}</div></div></div>`; }).join('');
    const gs = r.grades || [], gt = gs.reduce((p, c) => p + c, 0) || 1, gmax = Math.max(...gs, 1);
    el.innerHTML = mineLine + `<div class="paper" style="display:flex;flex-direction:column;gap:7px"><div style="display:flex;gap:10px;font-size:12px;font-weight:700;flex-wrap:wrap">${VS.map((v, j) => `<span><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${col[j]};vertical-align:-1px"></i> ${v}</span>`).join('')}${r.sample ? '<span style="margin-left:auto;padding:1px 6px;border-radius:6px;background:#E3D6BA">체험용 예시 숫자</span>' : ''}</div>${rows}</div>
    <div class="spirit" style="margin-top:12px"><div style="display:flex;justify-content:space-between"><b style="font-family:'Jua';font-weight:400;font-size:16px;color:var(--spirit)">어느 학년 판사가 많을까?</b><small>판사 ${gs.reduce((p, c) => p + c, 0).toLocaleString()}명</small></div>
    <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;align-items:end;height:110px;margin-top:6px">${G.map((g, j) => { const p = Math.round((gs[j] || 0) / gt * 100); return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;height:100%"><small style="font-weight:700">${p}%</small><span style="width:100%;height:${Math.round((gs[j] || 0) / gmax * 60)}px;border-radius:5px 5px 0 0;background:${m && m.grade === g ? 'var(--yellow)' : 'var(--spirit)'}"></span><small style="font-weight:700">${g}</small></div>`; }).join('')}</div></div>
    ${even ? `<div style="display:flex;align-items:center;gap:8px;margin-top:12px" class="glass"><img src="img/yeomra.png" alt="" style="width:32px;flex:none"><span>“허허, <b style="color:var(--yellow)">${even.short}</b>${jo(even.short, '을', '를').slice(even.short.length)} 두고는 판사들 의견이 팽팽하구나!”</span></div>` : ''}`;
  } catch (x) { clearTimeout(t); el.innerHTML = `<p class="err">${esc(x.message)}</p>`; }
};

let gal = { king: 'sejong', sort: 'mix', page: 1 };
S.gallery = () => {
  if (CFG.phase === 'open') return `<div class="screen">${top2('home', 0, '판결문 공개')}<h1>판결문은 아직 비밀이다</h1>${bubble('판결 접수가 끝나면 공개 기간(' + esc((CFG.dates || {}).vote || '') + ')에 모든 판사의 판결문을 공개하마. 그때 공감 망치를 두드려 보거라.')}<div class="grow"></div><a class="btn" href="#stats">판결 현황 그래프 보기</a></div>`;
  const k = KB[gal.king];
  return `<div class="screen">${top2('home', 0, CFG.phase === 'vote' ? '판결문 공개 · 공감 투표 기간' : '판결문 공개')}
  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><h1 style="font-size:24px">${k.short} 재판의 판결문</h1><small style="flex:none;padding:3px 8px;border-radius:999px;border:1.5px solid var(--spirit);color:var(--spirit);font-weight:700">선생님 확인 완료작만 공개</small></div>
  <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">${K.map(x => `<button type="button" class="gk" data-k="${x.id}" aria-pressed="${x.id === gal.king}" style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 0 3px;border-radius:12px;cursor:pointer;${x.id === gal.king ? 'background:var(--yellow);color:var(--ink);border:2px solid var(--line)' : 'background:rgba(243,238,226,.1);border:2px solid rgba(243,238,226,.35)'}"><img src="img/${x.id}.png" alt="" style="width:28px;height:34px;object-fit:contain;object-position:top"><small style="font-weight:700">${x.short}</small></button>`).join('')}</div>
  <div style="display:flex;gap:4px;padding:3px;border-radius:12px;border:1.5px solid rgba(243,238,226,.4)">${[['mix', '섞어 보기'], ['like', '공감 많은 순'], ['new', '새로운 순']].map(([s, t]) => `<button type="button" class="gs" data-s="${s}" aria-pressed="${s === gal.sort}" style="flex:1;min-height:44px;border-radius:10px;border:none;cursor:pointer;font-size:13px;font-weight:700;${s === gal.sort ? 'background:var(--yellow);color:var(--ink)' : 'background:transparent'}">${t}</button>`).join('')}</div>
  <div id="gl"><p class="loading">판결문을 불러오는 중…</p></div></div>`;
};
const loadGallery = async () => {
  const el = document.getElementById('gl'); if (!el) return;
  document.querySelectorAll('.gk').forEach(b => b.onclick = () => { gal = { ...gal, king: b.dataset.k, page: 1 }; render(); });
  document.querySelectorAll('.gs').forEach(b => b.onclick = () => { gal = { ...gal, sort: b.dataset.s, page: 1 }; render(); });
  try {
    const r = await api.list(gal.king, gal.sort, gal.page); const tc = { 0: 'background:#C8372D;color:#fff', 1: 'background:#F2B33D;color:#2A1E14', 2: 'background:#4FB3A9;color:#10282B' };
    if (!r.items.length) { el.innerHTML = `<div class="glass">아직 공개된 판결문이 없어요. 다른 왕의 재판도 살펴보세요.</div>`; return; }
    el.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">${r.items.map(e => `<article class="paper" style="display:flex;flex-direction:column;gap:6px;padding:12px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b style="font-family:'Jua';font-weight:400;font-size:16px">${esc(e.nick)} 판사</b><small>${esc(e.grade)}</small>${e.sample ? '<small style="padding:0 5px;border-radius:5px;background:#E3D6BA">예시</small>' : ''}<span style="margin-left:auto;padding:2px 8px;border-radius:6px;font-size:12px;font-weight:700;${tc[e.verdict]}">${VS[e.verdict]}</span></div>
      <p class="rx" style="margin:0;font-size:14px;line-height:1.6;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(e.reason)}</p>
      <div style="display:flex;align-items:center;justify-content:space-between"><span><button type="button" class="more" style="min-height:44px;padding:0 6px;border:none;background:none;color:#1F6B73;font-weight:700;cursor:pointer">전체 읽기</button><button type="button" class="rp" data-id="${esc(e.id)}" style="min-height:44px;padding:0 6px;border:none;background:none;color:#7A6A56;font-size:12px;font-weight:700;cursor:pointer">신고</button></span>
      <button type="button" class="lk" data-id="${esc(e.id)}" aria-pressed="${!!e.liked}" ${CFG.phase !== 'vote' ? 'disabled' : ''} style="display:flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px;border:2px solid var(--red);font-weight:700;cursor:pointer;${e.liked ? 'background:var(--red);color:#fff' : 'background:#fff;color:var(--red)'}">공감 망치 ${Number(e.likes) || 0}</button></div></article>`).join('')}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><button type="button" class="btn2 pg" data-p="${r.page - 1}" ${r.page <= 1 ? 'disabled style="opacity:.4"' : ''} style="font-size:14px;min-height:44px">이전 3장</button><small style="font-weight:700">${r.page} / ${r.pages}쪽 · 공감은 한 번씩</small><button type="button" class="btn2 pg" data-p="${r.page + 1}" ${r.page >= r.pages ? 'disabled style="opacity:.4"' : ''} style="font-size:14px;min-height:44px">다음 3장</button></div></div>`;
    el.querySelectorAll('.more').forEach(b => b.onclick = () => { const p = b.closest('article').querySelector('.rx'); const open = p.style.webkitLineClamp === 'unset'; p.style.webkitLineClamp = open ? '3' : 'unset'; b.textContent = open ? '전체 읽기' : '접기'; });
    el.querySelectorAll('.pg').forEach(b => b.onclick = () => { if (b.disabled) return; gal.page = +b.dataset.p; loadGallery(); });
    el.querySelectorAll('.lk').forEach(b => b.onclick = async () => { if (b.getAttribute('aria-pressed') === 'true') return toast('이미 공감 망치를 두드렸어요.'); try { await api.like(b.dataset.id); b.classList.add('just'); bang('탕!', false); setTimeout(loadGallery, 500); } catch (x) { toast(x.message); } });
    el.querySelectorAll('.rp').forEach(b => b.onclick = async () => { try { await api.report(b.dataset.id); toast('신고가 접수됐어요. 선생님이 확인할게요.'); } catch (x) { toast(x.message); } });
  } catch (x) { el.innerHTML = `<p class="err">${esc(x.message)}</p>`; }
};

S.awards = () => `<div class="screen">${top2('home', 0, '최고의 판결 발표')}<h1 style="text-align:center;text-shadow:0 0 16px rgba(246,227,90,.55)">${flame(18)} 저승 법정 시상식 ${flame(18, .5)}</h1><div id="aw"><p class="loading">시상식장을 꾸미는 중…</p></div></div>`;
const loadAwards = async () => {
  const el = document.getElementById('aw'); if (!el) return;
  try {
    const r = await api.awards();
    const cell = e => `<div class="paper" style="display:flex;align-items:center;gap:6px;padding:5px 8px 5px 4px"><img src="img/${e.king}.png" alt="" style="width:30px;height:40px;object-fit:contain;object-position:top;flex:none"><span style="min-width:0"><small style="color:var(--red);font-weight:700">${KB[e.king] ? KB[e.king].short : ''} 재판</small><br><b style="font-family:'Jua';font-weight:400;font-size:14px;white-space:nowrap">${esc(e.nick)}</b></span></div>`;
    const head = (t, s) => `<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:12px"><b style="font-family:'Jua';font-weight:400;font-size:16px;color:var(--spirit)">${t}</b><small>${s}</small></div>`;
    const g = r.grand;
    el.innerHTML = (g ? `<div class="paper" style="background:var(--yellow);box-shadow:0 0 26px rgba(246,227,90,.45);display:flex;flex-direction:column;gap:6px"><div style="display:flex;align-items:flex-end;gap:10px"><img src="img/yeomra.png" alt="염라대왕" style="width:78px"><div><small style="font-weight:700;color:#8E2119">대상 · 염라대왕상 · 문화상품권 3만 원</small><div style="font-family:'Jua';font-size:22px">${esc(g.nick)} 판사</div><small>${esc(g.grade || '')} · ${KB[g.king] ? KB[g.king].short : ''} 재판 · 접수번호 ${esc(g.receipt || '')}</small></div></div><p style="margin:0;font-size:14px;line-height:1.55">“${esc(g.reason || '')}”</p></div>` : '')
      + head('명판관상 · 최우수 2명', '문화상품권 1만 원') + `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px">${(r.best || []).map(cell).join('')}</div>`
      + head('업경상 · 공감 투표 상위 3명', '『왕을 심판하라 2』') + `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px">${(r.mirror || []).map(cell).join('')}</div>`
      + head('시왕상 · 참가자 추첨 4명', '문화상품권 5천 원') + `<div class="glass" style="margin-top:6px;text-align:center;font-family:'Jua';font-size:16px">${(r.lottery || []).map(e => esc(e.nick)).join(' · ')}</div>`
      + `<p class="sub" style="margin-top:12px">수상자는 판사 이름과 접수번호로만 발표해요. ‘내 판결 찾기’에서 접수번호와 비밀번호를 넣으면 상품 받는 방법을 알려 드려요.${r.sample ? ' (체험용 예시 발표)' : ''}</p><a class="btn" href="#find" style="margin-top:10px;font-size:18px">내 접수번호로 수상 확인하기</a>`;
  } catch (x) { el.innerHTML = bubble(esc(x.message) + ' 발표일(' + esc((CFG.dates || {}).result || '') + ')에 다시 오거라.'); }
};

S.find = () => {
  const mine = LS.get('mine', []);
  return `<div class="screen">${top2('home', 0, '내 판결 찾기')}<h1>내 판결 찾기</h1>
  ${mine.length ? `<div class="glass"><b style="color:var(--yellow)">이 기기에서 낸 판결</b><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">${mine.map((m, i) => `<button type="button" class="btn2 mf" data-i="${i}" style="justify-content:space-between;font-size:15px;min-height:46px"><span>${KB[m.king].short} · ${VS[m.verdict]}</span><span>${esc(m.receipt)}</span></button>`).join('')}</div></div>` : ''}
  <form id="fF" class="paper" style="display:flex;flex-direction:column;gap:10px">
    <label class="lab">접수번호<input id="fr" class="field" placeholder="예: 세종-1104" autocomplete="off"></label>
    <label class="lab">비밀번호 4자리<input id="fp" class="field" inputmode="numeric" maxlength="4" autocomplete="off"></label>
    <button class="btn" style="font-size:18px">찾기</button><span class="err" id="fE" style="color:var(--red)"></span>
  </form><div id="fR"></div></div>`;
};
const bindFind = () => {
  const f = document.getElementById('fF'); if (!f) return;
  document.querySelectorAll('.mf').forEach(b => b.onclick = () => { const m = LS.get('mine', [])[+b.dataset.i]; document.getElementById('fr').value = m.receipt; document.getElementById('fp').value = m.pin; });
  f.onsubmit = async e => {
    e.preventDefault(); const E = document.getElementById('fE'), R = document.getElementById('fR'); E.textContent = '업경을 들여다보는 중…'; R.innerHTML = '';
    try {
      const r = await api.find(document.getElementById('fr').value, document.getElementById('fp').value); E.textContent = '';
      const x = r.entry, st = { pending: '선생님 확인 중', approved: '확인 완료', rejected: '공개되지 않음' }[x.status] || x.status;
      R.innerHTML = `<div class="paper" style="display:flex;flex-direction:column;gap:6px"><b style="font-family:'Jua';font-size:18px">${esc(x.nick)} 판사 · ${KB[x.king].short} 재판</b><small>판결: ${VS[x.verdict]} · 상태: ${st}</small><p style="margin:0;font-size:14px;white-space:pre-wrap">${esc(x.reason)}</p></div>`
        + (r.award ? `<div class="paper" style="margin-top:10px;background:var(--yellow)"><b style="font-family:'Jua';font-size:20px">축하한다! ${esc(r.award)} 수상!</b><p style="margin:6px 0;font-size:14px">상품을 받으려면 <b>보호자</b>와 함께 아래 신청서를 써 주세요. 접수번호를 꼭 적어 주세요.</p>${C.WINNER_FORM_URL ? `<a class="btn" href="${esc(C.WINNER_FORM_URL)}" target="_blank" rel="noopener" style="font-size:17px">보호자 확인 신청서 열기</a>` : '<small>신청서 주소는 발표 때 안내해요.</small>'}</div>` : '');
    } catch (x) { E.textContent = x.message; }
  };
};

/* ============ 라우터 ============ */
const binders = { gate: bindGate, kings: bindKings, think: bindThink, verdict: bindVerdict, write: bindWrite, confirm: bindConfirm, cert: bindCert, stats: loadStats, gallery: loadGallery, awards: loadAwards, find: bindFind };
const titles = { home: '저승 법정 특별 판사 모집', gate: '판사 출입 심사', info: '저승 법정 공고', rules: '심사 기준과 유의사항', kings: '피고 소환하기', think: '생각 정리하기', verdict: '최종 판결', write: '판결문 쓰기', confirm: '제출 전 확인', cert: '판사 임명장', stats: '판결 현황', gallery: '판결문 공감 투표', awards: '저승 법정 시상식', find: '내 판결 찾기', closed: '휴정 중' };
function render() {
  const r = (location.hash || '#home').slice(1);
  const name = S[r] ? r : 'home';
  app.innerHTML = S[name]();
  document.title = titles[name] + ' · 『왕을 심판하라』 판결문 공모전';
  if (binders[name]) binders[name]();
  justSel = null;
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ============ 체험 모드 띠 ============ */
function demoBar() {
  if (!DEMO) return;
  const d = document.getElementById('demo'); d.hidden = false;
  d.innerHTML = `체험 모드(실제 접수 안 됨) · 단계 <select id="dp" aria-label="체험용 진행 단계">${Object.entries(phaseName).map(([k, v]) => `<option value="${k}" ${CFG.phase === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
  document.getElementById('dp').onchange = e => { LS.set('demo_phase', e.target.value); CFG.phase = e.target.value; go('home'); };
}

/* ============ 저승 배경음악 (직접 작곡한 국악풍 곡, 저작권 걱정 없음) ============ */
const snd = document.getElementById('snd'); const bgm = new Audio('bgm.mp3'); bgm.loop = true; bgm.preload = 'none'; bgm.volume = 0; let fadeT = null;
const ico = on => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>${on ? '<path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6a8 8 0 0 1 0 12"/>' : '<path d="M17 9l5 6"/><path d="M22 9l-5 6"/>'}</svg>`;
const setIcon = on => { snd.classList.toggle('on', on); snd.setAttribute('aria-pressed', on); snd.innerHTML = ico(on); };
setIcon(false);
const fadeTo = (v, done) => { clearInterval(fadeT); fadeT = setInterval(() => { const d = v - bgm.volume; if (Math.abs(d) < .03) { bgm.volume = v; clearInterval(fadeT); if (done) done(); } else bgm.volume = Math.min(1, Math.max(0, bgm.volume + Math.sign(d) * .03)); }, 60); };
const musicOn = () => bgm.play().then(() => { fadeTo(.5); setIcon(true); LS.set('sound', true); }).catch(() => toast('이 기기에서는 음악을 틀 수 없어요.'));
const musicOff = () => { setIcon(false); LS.set('sound', false); fadeTo(0, () => bgm.pause()); };
snd.onclick = () => (bgm.paused || !snd.classList.contains('on') ? musicOn() : musicOff());
// 전에 음악을 켜 두었다면, 첫 터치 때 다시 켭니다 (브라우저는 누르기 전 자동 재생을 막습니다)
document.addEventListener('pointerdown', function once(e) { document.removeEventListener('pointerdown', once); if (LS.get('sound', false) && e.target !== snd && bgm.paused) musicOn(); });

/* ============ 시작 ============ */
(async () => {
  try { const c = await Promise.race([api.config(), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 10000))]); CFG = { ...CFG, ...c }; }
  catch (e) { toast('저승 법정과 연결이 느려요. 잠시 뒤 새로고침해 주세요.'); }
  demoBar(); render();
})();
}
