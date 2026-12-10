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
const bang = (t, quake = true) => { try { SFX.bang(t); } catch (e) {} const o = document.createElement('div'); o.className = 'bang'; o.innerHTML = '<span></span>'; o.firstChild.textContent = t; o.firstChild.style.fontSize = `min(120px, ${Math.floor(86 / Math.max(t.length, 3))}vw)`; document.body.appendChild(o); if (quake) { document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 400); } setTimeout(() => o.remove(), 950); };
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
  /* 홈은 스크롤 없이 한 화면: 높이를 화면에 맞추고, 그림 칸(stage)이 남는 공간만큼 줄었다 늘었다 합니다 */
  .home{--hh:var(--header-h,62px);max-width:600px;margin:0 auto;padding:clamp(8px,1.6vh,16px) 18px clamp(10px,2vh,22px);height:calc(100dvh - var(--hh));min-height:540px;box-sizing:border-box;display:flex;flex-direction:column;gap:clamp(6px,1.3vh,12px);overflow:hidden}
  .home .top{display:flex;align-items:center;justify-content:space-between}
  .home h1{font-size:clamp(28px,min(8.6vw,5.4vh),52px);line-height:1.1;margin:0}
  .home .lead{margin:0;font-size:clamp(13px,1.9vh,16px);line-height:1.5;color:#D8E6E3}
  .stage{position:relative;flex:1 1 0;min-height:150px}
  .stage .news{position:absolute;left:0;top:0;width:min(48%,330px);max-height:58%;object-fit:cover;object-position:top;border-radius:6px;border:2px solid var(--line);box-shadow:0 10px 24px rgba(0,0,0,.45);z-index:1;animation:paperIn 1.1s cubic-bezier(.2,.8,.3,1) both}
  @keyframes paperIn{0%{transform:translateY(-60px) rotate(-12deg);opacity:0}65%{transform:translateY(6px) rotate(1deg);opacity:1}100%{transform:rotate(-4deg)}}
  .stage .court{position:absolute;right:0;top:4%;bottom:68px;width:72%;display:flex;justify-content:flex-end;align-items:flex-end}
  .stage .court img{max-width:100%;max-height:100%;object-fit:contain;animation:bob 3.2s ease-in-out infinite}
  @keyframes bob{50%{transform:translateY(-8px) rotate(-1.5deg)}}
  .rise{position:absolute;animation:rise 5s ease-in infinite;opacity:0}
  @keyframes rise{0%{transform:translateY(0) scale(.7);opacity:0}20%{opacity:.9}100%{transform:translateY(-200px) scale(1.1);opacity:0}}
  .stage .say{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:8px 12px}
  .stage .say p{margin:1px 0 0;font-family:'Jua';font-size:clamp(15px,2.2vh,18px);line-height:1.35}
  .pop{animation:pop .6s .9s ease-out both}@keyframes pop{0%{transform:scale(.85);opacity:0}}
  .ph{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .ph div{border-radius:12px;background:var(--paper);color:var(--ink);border:2px solid var(--line);padding:clamp(4px,.8vh,8px) 8px;display:flex;flex-direction:column;gap:0}
  .ph div.on{background:var(--yellow)}.ph small{font-size:11px;font-weight:700;color:#8E2119;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ph b{font-family:'Jua';font-weight:400;font-size:15px}
  .home .btn{min-height:clamp(48px,6.6vh,58px)}.home .btn2{min-height:clamp(42px,5.6vh,50px)}
  .home .cta{display:flex;flex-direction:column;gap:clamp(6px,1.1vh,10px)}
  @media(min-width:900px){
    .home{max-width:1180px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);grid-template-rows:1fr auto auto auto auto auto 1fr;column-gap:56px;row-gap:clamp(12px,2.2vh,22px);padding-top:clamp(16px,3vh,40px);padding-bottom:clamp(16px,3vh,40px)}
    .home>.top,.home>h1,.home>.lead,.home>.ph,.home>.cta{grid-column:1}
    .home>.top{grid-row:2}.home>h1{grid-row:3;font-size:clamp(44px,7.4vh,76px)}.home>.lead{grid-row:4;font-size:clamp(16px,2.1vh,19px);margin-bottom:clamp(4px,2vh,24px)}.home>.ph{grid-row:5}.home>.cta{grid-row:6}
    .home>.stage{grid-column:2;grid-row:1/8;min-height:0}
    .stage .news{width:60%;max-height:46%}.stage .court{width:84%;bottom:80px}.stage .say{padding:12px 16px}
  }
  </style>
  <div class="home">
    <div class="top"><span class="pill">··· 저승 법정 특별 판사 모집 ···</span><span>${flame(16)}${flame(22, .4)}${flame(16, .8)}</span></div>
    <h1>저승 법정이<br>다시 열렸다!</h1>
    <p class="lead">염라대왕이 여러분을 특별 판사로 임명합니다. 『왕을 심판하라』 속 조선 왕 7명 중 한 명을 골라 판결을 내려 주세요.</p>
    <div class="stage">
      <img class="news" src="img/news.jpg" alt="저승일보 긴급 속보: 충격! 조선의 모든 왕들은 재판을 받지 않았다">
      <div class="court"><span class="rise" style="left:6%;bottom:15%">${flame(18)}</span><span class="rise" style="right:4%;bottom:25%;animation-delay:1.7s">${flame(22)}</span><span class="rise" style="left:30%;bottom:0;animation-delay:3.3s">${flame(14)}</span><img src="img/court.png" alt="신문을 든 염라대왕과 저승 관리들"></div>
      <div class="paper pop say"><div class="who">염라대왕</div><p>“오늘 감히 왕의 운명을 결정할 사람은… 바로 여러분이다!”</p></div>
    </div>
    <div class="ph">${st.map(([k, t, d]) => `<div class="${k === p ? 'on' : ''}"><small>${k === p ? '지금' : esc(d || '')}</small><b>${t}</b></div>`).join('')}</div>
    <div class="cta">${cta}</div>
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

S.gate = () => {
  if (CFG.phase !== 'open') return S.notOpen();
  if (LS.get('gate', false)) { setTimeout(() => go('kings')); return ''; }
  return `<div class="screen">${top2('home', 0, '판사 출입 심사')}
    <span class="pill">··· 판사 출입 심사 ···</span>
    <h1 style="text-shadow:0 0 16px rgba(127,227,214,.5)">멈춰라!<br>판사 암호를 대라</h1>
    ${bubble('이 문은 『왕을 심판하라』를 읽은 판사만 지날 수 있다. 머리말 ‘특별 초대장’에 적힌 암호를 말해 보거라.', 'yeomra', 100)}
    <form id="codeF" class="paper" style="display:flex;flex-direction:column;gap:10px">
      <label class="lab" for="code" style="color:var(--ink)">판사 암호</label>
      <input id="code" class="field" autocomplete="off" style="font-family:'Jua';font-size:24px;letter-spacing:.2em;text-align:center;border-color:var(--line)" placeholder="암호 입력">
      <button class="btn">출입 허가 받기</button>
      <small style="text-align:center">책 앞쪽 ‘저승 법정 특별 초대장’ 아래에 적혀 있어요.${DEMO ? `<br><b style="color:var(--red)">체험용 암호: ${esc(C.DEMO_JUDGE_CODE)}</b>` : ''}</small>
      <span class="err" id="codeE" style="color:var(--red);text-align:center"></span>
    </form>
    <div class="grow"></div></div>`;
};
let passing = false;
const pass = () => { if (passing) return; passing = true; LS.set('gate', true); bang('출입 허가!'); setTimeout(() => { passing = false; go('kings'); }, 900); };
const bindGate = () => {
  const f = document.getElementById('codeF'); if (!f) return;
  const btn = f.querySelector('button'); let busy = false;
  f.onsubmit = async e => {
    e.preventDefault(); if (busy || passing) return;   // 확인 중에 버튼을 또 눌러도 한 번만 처리
    busy = true; btn.disabled = true; btn.style.opacity = '.6';
    const inp = document.getElementById('code'), E = document.getElementById('codeE'); E.textContent = '업경이 암호를 비춰 보는 중…';
    try { const r = await api.checkCode(inp.value); if (r.ok) { E.textContent = ''; pass(); return; } E.textContent = '암호가 틀렸다! 초대장을 다시 살펴보거라.'; f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
    catch (x) { E.textContent = x.message; }
    busy = false; btn.disabled = false; btn.style.opacity = '';
  };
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
  const link = (u, h, t) => u ? `<a class="btn2" style="font-size:14px;min-height:46px" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : `<a class="btn2" style="font-size:14px;min-height:46px" href="#${h}">${t}</a>`;
  return `<div class="screen">${top2('info', 0, '심사 기준과 유의사항')}
  <h1>염라대왕은 이렇게 심사한다</h1>
  <div class="paper" style="display:flex;flex-direction:column;gap:10px">${cr.map(([t, d, v]) => `<div><div style="display:flex;justify-content:space-between;font-family:'Jua';font-size:16px"><span>${t}</span><span style="color:var(--red)">${v}점</span></div><div style="height:10px;border-radius:5px;background:#E3D6BA;overflow:hidden"><div style="width:${v * 2.5}%;height:10px;background:var(--red)"></div></div><small>${d}</small></div>`).join('')}</div>
  <div class="glass"><b style="font-family:'Jua';font-weight:400;font-size:16px;color:var(--yellow)">판사가 지켜야 할 법도</b>
  <ul style="margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px"><li>한 판사는 왕마다 판결문 1편씩, 최대 7편까지 낼 수 있어요.</li><li>상은 한 판사에게 하나만 드려요.</li><li>다른 사람의 글을 베끼거나 AI가 쓴 글은 수상이 취소돼요.</li><li>판결문은 선생님 확인을 거쳐 공개 기간에 공개돼요.</li></ul></div>
  <p class="sub">판결문의 저작권은 판사에게 있어요. 수상작은 책과 홍보에 소개될 수 있어요. 문의: ${esc(C.CONTACT || '')}</p>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${link(C.PRIVACY_URL, 'privacy', '개인정보 처리방침')}${link(C.TEACHER_GUIDE_URL, 'teacher', '선생님용 안내 자료')}</div>
  <div class="grow"></div>${CFG.phase === 'open' ? '<a class="btn" href="#gate">판결하러 가기</a>' : ''}</div>`;
};

/* 개인정보 처리방침 · 선생님용 안내 (config에 외부 주소를 넣으면 그 주소로, 비워 두면 이 화면으로) */
const docSec = (t, body) => `<div class="paper" style="display:flex;flex-direction:column;gap:6px;font-size:14px;line-height:1.6"><b style="font-family:'Jua';font-weight:400;font-size:17px">${t}</b>${body}</div>`;
const ul = a => `<ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:3px">${a.map(i => `<li>${i}</li>`).join('')}</ul>`;
S.privacy = () => {
  const D = CFG.dates || {};
  return `<div class="screen">${top2('rules', 0, '개인정보 처리방침')}
  <h1>개인정보는 이렇게 다뤄요</h1>
  <p class="sub">이 공모전은 이름·연락처·학교 같은 개인정보를 받지 않아요.</p>
  ${docSec('1. 받는 정보', ul(['판사 이름(닉네임), 학년', '판결 내용과 판결 이유, 생각 정리 답변', '접수번호와 비밀번호(비밀번호는 알아볼 수 없게 바꿔서 저장해요)', '중복 응모·중복 공감을 막기 위한 기기 구분값(이 기기에서만 만든 임의의 값이에요)']))}
  ${docSec('2. 쓰는 곳', ul(['판결문 심사와 수상자 발표', '판결 현황 통계와 판결문 공개(판사 이름과 학년만 함께 보여요)']))}
  ${docSec('3. 보관 기간', `<span>공모전 결과 발표${D.result ? '(' + esc(D.result) + ')' : ''} 뒤 6개월이 지나면 지워요. 수상작은 책과 홍보에 소개될 수 있어요.</span>`)}
  ${docSec('4. 수상자 보호자 확인', `<span>상품을 보내기 위해 수상자에게만 보호자 연락처를 따로 받아요. 이때 보호자께 동의를 받고, 상품 발송이 끝나면 바로 지워요.</span>`)}
  ${docSec('5. 지켜 주세요', ul(['판사 이름에 진짜 이름, 학교, 전화번호를 쓰지 마세요.', '판결문에도 나나 친구를 알아볼 수 있는 내용은 쓰지 마세요.', '그런 내용이 보이면 공개하지 않거나 지울 수 있어요.']))}
  ${docSec('6. 문의', `<span>${esc(C.CONTACT || '『왕을 심판하라』 출판사')}</span>`)}
  <div class="grow"></div><a class="btn2" href="#rules">심사 기준으로 돌아가기</a></div>`;
};
S.teacher = () => {
  const D = CFG.dates || {};
  return `<div class="screen">${top2('rules', 0, '선생님용 안내 자료')}
  <h1>선생님, 교실에서 이렇게 써 보세요</h1>
  ${docSec('공모전 한눈에', `<div style="display:grid;grid-template-columns:auto 1fr;gap:4px 12px"><b>대상</b><span>『왕을 심판하라』를 읽은 초3~중3</span><b>접수</b><span>${esc(D.open || '')}</span><b>공개·투표</b><span>${esc(D.vote || '')}</span><b>발표</b><span>${esc(D.result || '')}</span><b>입장</b><span>책 속 초대장의 '판사 암호'</span></div>`)}
  ${docSec('수업 흐름 (2차시 예시)', ul(['<b>1차시</b> 책의 한 장을 함께 읽고, 검사와 변호사의 주장을 표로 정리해요.', '<b>2차시</b> 웹앱에서 왕을 고르고 생각 정리 → 최종 판결 → 판결문 쓰기까지 해요.', '<b>마무리</b> 판결 현황 그래프를 함께 보며 "나와 다른 판결을 한 친구는 왜 그랬을까?" 이야기 나눠요.']))}
  ${docSec('지도 팁', ul(['정답은 없어요. 근거가 책 속 증언·사실에 있는지를 봐 주세요.', '왕의 입장과 백성의 입장을 모두 따져 보게 하면 글이 깊어져요.', '판사 이름은 닉네임으로! 실명·학교 이름은 쓰지 않게 지도해 주세요.', '한 기기에서는 왕마다 판결문 1편만 낼 수 있어요. 교실 공용 기기를 쓸 때는 학생마다 다른 왕을 고르거나, 각자 휴대폰·태블릿을 쓰게 해 주세요.', '접수번호와 비밀번호는 꼭 따로 적어 두게 해 주세요.']))}
  ${docSec('평가 기준', ul(['근거가 타당한가 40점', '생각이 깊은가 30점', '내 말로 썼는가 20점', '공감 투표 10점']))}
  <div class="grow"></div><a class="btn2" href="#rules">심사 기준으로 돌아가기</a></div>`;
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
const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const drawCert = async m => {
  const k = KB[m.king], W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const BH = '"Black Han Sans", "Noto Sans KR", sans-serif', JU = 'Jua, "Noto Sans KR", sans-serif', NS = '"Noto Sans KR", sans-serif', MJ = '"Nanum Myeongjo", serif';
  const vs = VS[m.verdict] || '', lab = '피고  ' + k.no + ' 왕 ' + k.name;
  // 구글 글꼴은 글자 묶음별로 나눠 받기 때문에, 그림에 쓸 글자를 미리 모두 불러와야 글씨가 깨지지 않아요
  try { await Promise.race([Promise.all([
    document.fonts.load('100px "Black Han Sans"', '판사 임명장' + vs + '!염라대왕'),
    document.fonts.load('40px Jua', lab + '위 사건을 맡은 판사' + m.grade + '너도 저승 법정의 판사가 되어 봐!'),
    document.fonts.load('800 90px "Nanum Myeongjo"', m.nick),
    document.fonts.load('700 30px "Noto Sans KR"', '저승 법정 · 특별 판사 모집 내 판결은 바로'),
    document.fonts.load('500 30px "Noto Sans KR"', '『왕을 심판하라』 역사 판결문 공모전 접수번호 ' + m.receipt)]), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  const [mist, king, scene, yeomra] = await Promise.all([loadImg('img/mist.jpg'), loadImg('img/' + k.id + '.png'), loadImg('img/scene_' + k.id + '.jpg'), loadImg('img/yeomra.png')]);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fit = (t, font, size, max) => { let s = size; do { x.font = font.replace('#', s); s -= 2; } while (x.measureText(t).width > max && s > 20); };
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };

  /* 1. 저승 배경: 안개 + 짙은 청록 + 가운데 빛 + 도깨비불 */
  x.fillStyle = '#0B1F26'; x.fillRect(0, 0, W, H);
  if (mist) { const sc = Math.max(W / mist.width, H / mist.height); x.globalAlpha = .55; x.drawImage(mist, (W - mist.width * sc) / 2, (H - mist.height * sc) / 2, mist.width * sc, mist.height * sc); x.globalAlpha = 1; }
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,22,28,.55)'); g.addColorStop(.5, 'rgba(14,40,48,.25)'); g.addColorStop(1, 'rgba(5,14,18,.85)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(540, 640, 60, 540, 640, 720); g.addColorStop(0, 'rgba(120,230,210,.28)'); g.addColorStop(1, 'rgba(120,230,210,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) { const px = rnd() * W, py = rnd() * H, r = 2 + rnd() * 7, cyan = rnd() > .4; const gg = x.createRadialGradient(px, py, 0, px, py, r * 4); gg.addColorStop(0, cyan ? 'rgba(160,255,235,.9)' : 'rgba(255,190,90,.9)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.beginPath(); x.arc(px, py, r * 4, 0, 7); x.fill(); }

  /* 2. 머리 제목 */
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = '700 30px ' + NS; const tag = '저승 법정 · 특별 판사 모집'; const tw = x.measureText(tag).width + 56;
  rr(540 - tw / 2, 54, tw, 54, 27); x.fillStyle = 'rgba(200,55,45,.9)'; x.fill(); x.strokeStyle = '#FFD27A'; x.lineWidth = 2; x.stroke();
  x.fillStyle = '#FFF4DC'; x.fillText(tag, 540, 92);
  x.font = '132px ' + BH; x.lineJoin = 'round';
  x.shadowColor = 'rgba(255,200,90,.75)'; x.shadowBlur = 36; x.lineWidth = 16; x.strokeStyle = '#2A140A'; x.strokeText('판사 임명장', 540, 250);
  x.shadowBlur = 0; g = x.createLinearGradient(0, 140, 0, 255); g.addColorStop(0, '#FFF6C8'); g.addColorStop(.5, '#FFD24D'); g.addColorStop(1, '#E08A1E'); x.fillStyle = g; x.fillText('판사 임명장', 540, 250);

  /* 3. 두루마리 (한지 + 나무 축) */
  const PX = 104, PY = 318, PW = 872, PH = 820;
  x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 40; x.shadowOffsetY = 16; x.fillStyle = '#F4E2BC'; x.fillRect(PX, PY, PW, PH); x.restore();
  g = x.createLinearGradient(PX, 0, PX + PW, 0); g.addColorStop(0, '#E9CFA0'); g.addColorStop(.12, '#F8EBCD'); g.addColorStop(.88, '#F8EBCD'); g.addColorStop(1, '#E3C493'); x.fillStyle = g; x.fillRect(PX, PY, PW, PH);
  x.strokeStyle = 'rgba(150,110,60,.12)'; x.lineWidth = 1.5; for (let i = 0; i < 160; i++) { const sx = PX + rnd() * PW, sy = PY + rnd() * PH, l = 10 + rnd() * 34, a = rnd() * 3.14; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); x.stroke(); }
  x.strokeStyle = '#B5332A'; x.lineWidth = 5; x.strokeRect(PX + 26, PY + 26, PW - 52, PH - 52); x.lineWidth = 2; x.strokeRect(PX + 38, PY + 38, PW - 76, PH - 76);
  [[PX + 26, PY + 26, 1, 1], [PX + PW - 26, PY + 26, -1, 1], [PX + 26, PY + PH - 26, 1, -1], [PX + PW - 26, PY + PH - 26, -1, -1]].forEach(([cx, cy, sx, sy]) => { x.fillStyle = '#B5332A'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 46 * sx, cy); x.lineTo(cx, cy + 46 * sy); x.closePath(); x.fill(); });
  const rod = y => { g = x.createLinearGradient(0, y - 22, 0, y + 22); g.addColorStop(0, '#5A2E14'); g.addColorStop(.45, '#B47440'); g.addColorStop(1, '#4A240F'); x.fillStyle = g; rr(PX - 40, y - 22, PW + 80, 44, 22); x.fill();
    [PX - 52, PX + PW + 52].forEach(cx => { const k2 = x.createRadialGradient(cx - 6, y - 8, 4, cx, y, 34); k2.addColorStop(0, '#E7B262'); k2.addColorStop(1, '#6B3A16'); x.fillStyle = k2; x.beginPath(); x.arc(cx, y, 32, 0, 7); x.fill(); x.strokeStyle = '#3A1A08'; x.lineWidth = 3; x.stroke(); }); };
  rod(PY); rod(PY + PH);

  /* 4. 피고 왕 메달 */
  const MX = 540, MY = PY + 178, MR = 120;
  x.save(); x.beginPath(); x.arc(MX, MY, MR, 0, 7); x.clip();
  if (scene) { const sc = Math.max(2 * MR / scene.width, 2 * MR / scene.height); x.drawImage(scene, MX - scene.width * sc / 2, MY - scene.height * sc / 2, scene.width * sc, scene.height * sc); }
  x.fillStyle = 'rgba(20,50,58,.62)'; x.fillRect(MX - MR, MY - MR, 2 * MR, 2 * MR);
  g = x.createRadialGradient(MX, MY, 10, MX, MY, MR); g.addColorStop(0, 'rgba(255,230,160,.55)'); g.addColorStop(1, 'rgba(255,230,160,0)'); x.fillStyle = g; x.fillRect(MX - MR, MY - MR, 2 * MR, 2 * MR);
  if (king) { const h = 214, w = h * king.width / king.height; x.drawImage(king, MX - w / 2, MY + MR - h - 2, w, h); }
  x.restore();
  g = x.createLinearGradient(MX - MR, MY - MR, MX + MR, MY + MR); g.addColorStop(0, '#FFE9A0'); g.addColorStop(.5, '#C8902E'); g.addColorStop(1, '#FFE29A'); x.strokeStyle = g; x.lineWidth = 12; x.beginPath(); x.arc(MX, MY, MR + 4, 0, 7); x.stroke();
  x.strokeStyle = '#7A4A12'; x.lineWidth = 2.5; x.beginPath(); x.arc(MX, MY, MR + 11, 0, 7); x.stroke();
  x.font = '38px ' + JU; const lw = x.measureText(lab).width + 64, ly = MY + MR - 8;   // 책 속 왕 이름표처럼 노란 띠
  rr(MX - lw / 2 + 5, ly + 6, lw, 58, 8); x.fillStyle = '#2A1E14'; x.fill();
  rr(MX - lw / 2, ly, lw, 58, 8); g = x.createLinearGradient(0, ly, 0, ly + 58); g.addColorStop(0, '#FFE07A'); g.addColorStop(1, '#F2B93B'); x.fillStyle = g; x.fill(); x.strokeStyle = '#2A1E14'; x.lineWidth = 3.5; x.stroke();
  x.fillStyle = '#2A1E14'; x.fillText(lab, MX, ly + 42);

  /* 5. 판사 이름 */
  x.fillStyle = '#8A5A2B'; x.font = '34px ' + JU; x.fillText('위 사건을 맡은 판사', 540, PY + 404);
  x.fillStyle = '#2A1E14'; fit(m.nick, '800 #px ' + MJ, 92, 560); x.fillText(m.nick, 540, PY + 500);
  x.fillStyle = '#B5332A'; x.font = '36px ' + JU; x.fillText(m.grade + ' 판사', 540, PY + 550);

  /* 6. 판결 도장 */
  const col = ['#C8261E', '#D9661A', '#1C7F86'][m.verdict] || '#C8261E';
  x.fillStyle = '#5A3A1C'; x.font = '700 30px ' + NS; x.fillText('내 판결은 바로', 540, PY + 608);
  x.save(); x.translate(540, PY + 684); x.rotate(-.06);
  x.font = '74px ' + BH; const sw = Math.max(320, x.measureText(vs + '!').width + 90);
  rr(-sw / 2, -56, sw, 112, 18); x.fillStyle = col; x.globalAlpha = .14; x.fill(); x.globalAlpha = 1; x.strokeStyle = col; x.lineWidth = 9; x.stroke();
  rr(-sw / 2 + 12, -44, sw - 24, 88, 12); x.lineWidth = 3; x.stroke();
  x.fillStyle = col; x.textBaseline = 'middle'; x.fillText(vs + '!', 0, 4); x.textBaseline = 'alphabetic';
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(0,0,0,${.15 + rnd() * .35})`; x.beginPath(); x.arc((rnd() - .5) * sw, (rnd() - .5) * 112, .8 + rnd() * 2, 0, 7); x.fill(); }
  x.restore();

  /* 7. 염라대왕 확인 + 낙관 */
  if (yeomra) { const h = 190, w = h * yeomra.width / yeomra.height; x.drawImage(yeomra, PX + 50, PY + PH - 34 - h, w, h); }
  x.save(); x.translate(PX + PW - 140, PY + PH - 140); x.rotate(-.12); x.fillStyle = '#C8261E'; rr(-62, -62, 124, 124, 10); x.fill();
  x.fillStyle = '#F8EBCD'; x.font = '44px ' + BH; x.textBaseline = 'middle'; x.fillText('염라', 0, -22); x.fillText('대왕', 0, 26); x.restore(); x.textBaseline = 'alphabetic';
  x.fillStyle = '#8A5A2B'; x.font = '24px ' + NS; x.fillText('접수번호 ' + m.receipt, 540, PY + PH - 50);

  /* 8. 아래 문구 */
  x.fillStyle = '#FFE08A'; x.font = '50px ' + JU; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 12; x.fillText('너도 저승 법정의 판사가 되어 봐!', 540, 1240); x.shadowBlur = 0;
  x.fillStyle = 'rgba(243,238,226,.85)'; x.font = '500 30px ' + NS; x.fillText('『왕을 심판하라』 역사 판결문 공모전', 540, 1296);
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
  document.getElementById('share').onclick = () => {
    const url = location.origin + location.pathname;
    shareInvite('저승 법정 특별 판사로 임명되었어요! 『왕을 심판하라』 역사 판결문 공모전에서 너도 판결해 봐!', url);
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
const titles = { home: '저승 법정 특별 판사 모집', gate: '판사 출입 심사', info: '저승 법정 공고', rules: '심사 기준과 유의사항', kings: '피고 소환하기', think: '생각 정리하기', verdict: '최종 판결', write: '판결문 쓰기', confirm: '제출 전 확인', cert: '판사 임명장', stats: '판결 현황', gallery: '판결문 공감 투표', awards: '저승 법정 시상식', find: '내 판결 찾기', closed: '휴정 중', privacy: '개인정보 처리방침', teacher: '선생님용 안내 자료' };
function render() {
  const r = (location.hash || '#home').slice(1);
  const name = S[r] ? r : 'home';
  app.innerHTML = S[name]();
  document.title = titles[name] + ' · 『왕을 심판하라』 판결문 공모전';
  if (binders[name]) binders[name]();
  justSel = null;
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
// 홈을 한 화면에 맞추려고 위쪽 머리띠(헤더·체험 띠) 높이를 잽니다
const measureTop = () => { const h = ['top', 'demo'].reduce((t, id) => { const e = document.getElementById(id); return t + (e && !e.hidden ? e.offsetHeight : 0); }, 0); document.documentElement.style.setProperty('--header-h', h + 'px'); };
window.addEventListener('resize', measureTop); window.addEventListener('load', measureTop);

/* ============ 체험 모드 띠 ============ */
function demoBar() {
  if (!DEMO) return;
  const d = document.getElementById('demo'); d.hidden = false;
  d.innerHTML = `체험 모드(실제 접수 안 됨) · 단계 <select id="dp" aria-label="체험용 진행 단계">${Object.entries(phaseName).map(([k, v]) => `<option value="${k}" ${CFG.phase === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
  document.getElementById('dp').onchange = e => { LS.set('demo_phase', e.target.value); CFG.phase = e.target.value; go('home'); };
}

/* 친구에게 알리기: 공유 창 → 복사 → 직접 복사 창 순서로 시도 (카톡·인스타 안 브라우저, PC 모두 대응) */
async function shareInvite(msg, url) {
  const text = msg + ' ' + url;
  if (navigator.share) {
    try { await navigator.share({ title: '『왕을 심판하라』 역사 판결문 공모전', text: msg, url }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); toast('알림 문구를 복사했어요. 카톡이나 문자에 붙여 넣어 보세요.'); return; } } catch (e) {}
  try {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length); const ok = document.execCommand('copy'); ta.remove();
    if (ok) { toast('알림 문구를 복사했어요. 카톡이나 문자에 붙여 넣어 보세요.'); return; }
  } catch (e) {}
  const md = document.createElement('div'); md.className = 'modal';
  md.innerHTML = `<div class="paper" style="display:flex;flex-direction:column;gap:10px;text-align:center"><b style="font-family:'Jua';font-size:18px">친구에게 알리기</b><small>아래 글을 길게 눌러 복사한 뒤, 카톡이나 문자에 붙여 넣으세요.</small><textarea readonly rows="4" style="width:100%;font:inherit;font-size:15px;padding:10px;border-radius:10px;border:1.5px solid var(--ink);resize:none"></textarea><button class="btn2" type="button" style="color:var(--ink);border-color:var(--ink)">닫기</button></div>`;
  const ta = md.querySelector('textarea'); ta.value = text;
  md.onclick = e => { if (e.target === md || e.target.tagName === 'BUTTON') md.remove(); };
  document.body.appendChild(md); ta.focus(); ta.select();
}

/* ============ 저승 배경음악 (Pixabay 무료 음원: Koto Dark Asian Ambient) ============ */
// 기본은 켜짐. 들어오자마자 재생을 시도하고, 브라우저가 막으면 첫 터치·클릭·키 입력 때 바로 시작합니다.
// 음소거를 누르면 그 기기에서는 다음에 와도 꺼진 채로 둡니다.
const snd = document.getElementById('snd'); const bgm = new Audio('bgm.mp3?v=2'); bgm.loop = true; bgm.preload = 'auto'; bgm.volume = 0; let fadeT = null;
const ico = on => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>${on ? '<path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6a8 8 0 0 1 0 12"/>' : '<path d="M17 9l5 6"/><path d="M22 9l-5 6"/>'}</svg>`;
const setIcon = on => { snd.classList.toggle('on', on); snd.setAttribute('aria-pressed', on); snd.setAttribute('aria-label', on ? '배경음악 끄기(음소거)' : '배경음악 켜기'); snd.title = on ? '음소거' : '음악 켜기'; snd.innerHTML = ico(on); };
const fadeTo = (v, done) => { clearInterval(fadeT); fadeT = setInterval(() => { const d = v - bgm.volume; if (Math.abs(d) < .03) { bgm.volume = v; clearInterval(fadeT); if (done) done(); } else bgm.volume = Math.min(1, Math.max(0, bgm.volume + Math.sign(d) * .03)); }, 60); };
let wantMusic = LS.get('sound', true);
const tryPlay = () => bgm.play().then(() => { fadeTo(.5); return true; }).catch(() => false);
const musicOn = () => { wantMusic = true; LS.set('sound', true); setIcon(true); tryPlay(); };
const musicOff = () => { wantMusic = false; LS.set('sound', false); setIcon(false); fadeTo(0, () => bgm.pause()); };
snd.onclick = () => (wantMusic ? musicOff() : musicOn());
setIcon(wantMusic);
if (wantMusic) tryPlay().then(ok => {
  if (ok) return;
  const evs = ['pointerdown', 'keydown', 'touchstart'];
  const kick = e => { if (e.target && e.target.closest && e.target.closest('#snd')) return; evs.forEach(n => document.removeEventListener(n, kick, true)); if (wantMusic && bgm.paused) tryPlay(); };
  evs.forEach(n => document.addEventListener(n, kick, true));
});
document.addEventListener('visibilitychange', () => { if (document.hidden) bgm.pause(); else if (wantMusic && bgm.paused && bgm.currentTime > 0) tryPlay(); });

/* ============ 효과음: 고르기(딸깍), 소환(도장), 판결(법봉 탕!) — 음소거하면 모두 꺼짐 ============ */
const SFX = (() => {
  let ac = null;
  const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state === 'suspended') ac.resume(); return ac; };
  const on = () => wantMusic;
  const noise = (c, dur) => { const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = c.createBufferSource(); n.buffer = b; return n; };
  // 나무를 톡 치는 소리 (선택)
  const tick = (vol = .22, f = 1700) => { const c = ctx(); if (!c || !on()) return; const t = c.currentTime;
    const n = noise(c, .05), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6; const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); n.connect(bp).connect(g).connect(c.destination); n.start(t);
    const o = c.createOscillator(), og = c.createGain(); o.frequency.setValueAtTime(f * .55, t); o.frequency.exponentialRampToValueAtTime(f * .35, t + .06); og.gain.setValueAtTime(vol * .6, t); og.gain.exponentialRampToValueAtTime(.001, t + .07); o.connect(og).connect(c.destination); o.start(t); o.stop(t + .08); };
  // 둔탁한 나무 쿵 (도장·법봉 대신)
  const thud = (when = 0, vol = .7) => { const c = ctx(); if (!c) return; const t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(240, t + .12);   // 휴대폰 스피커로도 들리는 높이 g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .25);
    const n = noise(c, .08), lp = c.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 1500; lp.Q.value = 1.5; const ng = c.createGain(); ng.gain.setValueAtTime(vol * .9, t); ng.gain.exponentialRampToValueAtTime(.001, t + .08); n.connect(lp).connect(ng).connect(c.destination); n.start(t); };
  // 법봉: ① 웹오디오(카톡·안드로이드 웹뷰에서도 배경음악과 섞여 잘 남) ② 안 되면 <audio> ③ 그것도 안 되면 흉내 소리
  let gavel = null, why = '';
  // 법봉 소리 파일을 코드 안에 넣어 둠 (카톡 브라우저 캐시·다운로드 문제 없이 바로 씀)
  const GAVEL64 = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';   // 22050Hz 16비트 PCM (해석 과정 없이 바로 소리로 만듦)
  const gavelBytes = Promise.resolve().then(() => { const s = atob(GAVEL64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; });
  const decode = () => { const c = ctx(); if (!c || gavel) return; gavelBytes.then(b => { try { const v = new Int16Array(b), d = c.createBuffer(1, v.length, 22050), ch = d.getChannelData(0); for (let i = 0; i < v.length; i++) ch[i] = v[i] / 32768; gavel = d; } catch (e) { why = 'pcm ' + e.message; } }); };
  setTimeout(decode, 0);   // 미리 풀어 두기(소리 장치는 첫 터치 때 깨어남)
  const pool = [0, 1, 2].map(() => { const x = new Audio('gavel.mp3?v=2'); x.preload = 'auto'; return x; }); let pi = 0;
  const viaTag = vol => { why = why || 'tag'; const x = pool[pi++ % pool.length]; try { x.currentTime = 0; } catch (e) {} x.volume = vol; const p = x.play(); if (p && p.catch) p.catch(() => thud(0, vol)); };
  const strike = (when = 0, vol = .9) => {
    const c = ac;
    if (c && gavel && c.state === 'running') { const src = c.createBufferSource(), g = c.createGain(); src.buffer = gavel; g.gain.value = vol; src.connect(g).connect(c.destination); src.start(c.currentTime + when); return; }
    if (when === 0) viaTag(vol); else setTimeout(() => viaTag(vol), when * 1000);   // 첫 타는 누른 그 순간 바로 (웹뷰는 터치 순간에만 소리 허용)
  };
  return {
    tick, stamp: () => on() && thud(0, .55),
    info: () => ({ ctx: ac ? ac.state : 'none', gavel: !!gavel, why, sound: on(), ua: navigator.userAgent.slice(0, 120) }),
    bang: t => { if (!on()) return; const n = Math.max(1, (t.match(/탕/g) || []).length); for (let i = 0; i < n; i++) strike(i * .2, i === n - 1 ? 1 : .8); },
    // 터치할 때마다 소리 장치를 깨워 둠 (카톡·아이폰은 터치 순간에만 깨울 수 있음)
    warm: () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} if (!on()) return; const c = ctx(); if (c && c.state !== 'running') c.resume(); decode(); }
  };
})();
// 첫 터치 때 소리 준비, 선택 버튼마다 딸깍
['pointerdown', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, () => SFX.warm(), { capture: true, passive: true }));
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('.kc,.opt,.ck,.gk,.gs,.st,.mf,.btn,.btn2,.pg,.more,.back,nav a');
  if (!el || el.disabled || el.classList.contains('vd')) return;   // 판결 고르기는 법봉 소리만
  if (el.classList.contains('kc')) SFX.stamp();
  else if (el.matches('.btn,.btn2')) SFX.tick(.18, 1100);
  else SFX.tick();
}, true);


// 소리 점검 화면: 주소 끝에 ?debug 를 붙이면 아래에 소리 상태가 보여요
if (/[?&]debug/.test(location.search)) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#000c;color:#7f7;font:12px monospace;padding:6px;white-space:pre-wrap;pointer-events:none'; document.body.appendChild(d); setInterval(() => { d.textContent = JSON.stringify(SFX.info()); }, 500); }

/* ============ 첫 입장: 궁궐 대문이 열리는 장면 (세션당 1회, 누르면 바로 열림) ============ */
/* 책 그림체에 맞춰: 굵은 먹선 + 평평한 색 + 단순한 명암 (그라데이션·사실 질감 없이) */
(function palaceGate() {
  const h = (location.hash || '#home').slice(1);
  let seen = false; try { seen = sessionStorage.getItem('wsh_gate_seen') === '1'; } catch (e) {}
  if (seen || (h && h !== 'home')) return;
  try { sessionStorage.setItem('wsh_gate_seen', '1'); } catch (e) {}
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#2A1E14';
  const door = side => {
    const studs = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) { const x = 45 + c * 60, y = 70 + r * 78 + (r > 2 ? 26 : 0); studs.push(`<circle cx="${x}" cy="${y}" r="10" fill="#F2B93B" stroke="${INK}" stroke-width="3.5"/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#FFF4C8"/>`); }
    const edge = side === 'L' ? 'x="0"' : 'x="174"', rx = side === 'L' ? 186 : 24;
    return `<svg viewBox="0 0 210 540" preserveAspectRatio="none" aria-hidden="true">
      <rect x="3" y="3" width="204" height="534" fill="#C8372D" stroke="${INK}" stroke-width="6"/>
      <rect ${edge} y="3" width="33" height="534" fill="#9E2A20"/>
      <g stroke="${INK}" stroke-width="2.5" opacity=".55">${[52, 105, 158].map(x => `<line x1="${x}" y1="6" x2="${x}" y2="534"/>`).join('')}</g>
      <rect x="3" y="228" width="204" height="30" fill="#F2B93B" stroke="${INK}" stroke-width="4"/>
      <rect x="3" y="40" width="204" height="14" fill="#7A1C14" stroke="${INK}" stroke-width="3"/><rect x="3" y="486" width="204" height="14" fill="#7A1C14" stroke="${INK}" stroke-width="3"/>
      ${studs.join('')}
      <circle cx="${rx}" cy="300" r="17" fill="none" stroke="${INK}" stroke-width="9"/><circle cx="${rx}" cy="300" r="17" fill="none" stroke="#F2B93B" stroke-width="4.5"/>
      <circle cx="${rx}" cy="281" r="9" fill="#F2B93B" stroke="${INK}" stroke-width="3.5"/>
      <rect x="3" y="3" width="204" height="534" fill="none" stroke="${INK}" stroke-width="6"/></svg>`;
  };
  const tiles = Array.from({ length: 23 }, (_, i) => `<line x1="${28 + i * 25}" y1="40" x2="${20 + i * 25.6}" y2="112" stroke="${INK}" stroke-width="3"/>`).join('');
  const frame = `<svg class="frame" viewBox="0 0 600 760" aria-hidden="true">
    <rect x="18" y="196" width="66" height="552" fill="#B8322A" stroke="${INK}" stroke-width="6"/><rect x="18" y="196" width="18" height="552" fill="#8E2119"/>
    <rect x="516" y="196" width="66" height="552" fill="#B8322A" stroke="${INK}" stroke-width="6"/><rect x="564" y="196" width="18" height="552" fill="#8E2119"/>
    <path d="M6 118 Q300 96 594 118 L594 204 L6 204 Z" fill="#2C8C7A" stroke="${INK}" stroke-width="6"/>
    <g stroke="${INK}" stroke-width="3">${[60, 150, 450, 540].map(x => `<circle cx="${x}" cy="160" r="18" fill="#F2B93B"/><circle cx="${x}" cy="160" r="8" fill="#C8372D"/>`).join('')}
      <rect x="6" y="186" width="588" height="18" fill="#C8372D"/></g>
    <path d="M-10 118 Q40 70 70 52 L530 52 Q560 70 610 118 Q300 92 -10 118 Z" fill="#3B3F46" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <g opacity=".7">${tiles}</g>
    <path d="M60 52 Q300 26 540 52" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <path d="M-10 118 Q-18 96 -2 90" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M610 118 Q618 96 602 90" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <g transform="translate(300 150)"><rect x="-108" y="-44" width="216" height="84" rx="6" fill="${INK}" stroke="#F2B93B" stroke-width="6"/>
      <text x="0" y="14" text-anchor="middle" font-family="Black Han Sans, sans-serif" font-size="44" letter-spacing="6" fill="#F6D06A">저승법정</text></g>
    <rect x="0" y="744" width="600" height="16" fill="#6E6A62" stroke="${INK}" stroke-width="5"/></svg>`;
  const o = document.createElement('div'); o.id = 'palace'; o.setAttribute('role', 'button'); o.setAttribute('aria-label', '저승 법정 문 열기'); o.tabIndex = 0;
  o.innerHTML = `<style>
    #palace{position:fixed;inset:0;z-index:60;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;
      background:linear-gradient(rgba(6,20,24,.55),rgba(4,12,14,.88)),url(img/mist.jpg) center/cover #0B1F26}
    #palace .wrap{position:relative;width:min(92vw,calc(80vh*600/760));aspect-ratio:600/760;transform-origin:50% 64%;perspective:1600px;will-change:transform,opacity}
    #palace .shadow{position:absolute;left:4%;right:4%;bottom:-3%;height:8%;border-radius:50%;background:rgba(0,0,0,.55);filter:blur(10px);z-index:0}
    #palace .frame{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
    #palace .hole{position:absolute;left:14%;right:14%;top:26.8%;bottom:2.1%;z-index:1;background:#08181B;overflow:hidden}
    #palace .hole i{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,#FFF4D6 0 18%,#9BE8D8 45%,#123236 78%);opacity:0;will-change:opacity}
    #palace .doors{position:absolute;left:14%;right:14%;top:26.8%;bottom:2.1%;z-index:3;display:flex;transform-style:preserve-3d}
    #palace .dr{width:50%;height:100%;will-change:transform;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:translateZ(0)}#palace .dr svg{width:100%;height:100%;display:block}
    #palace .L{transform-origin:left center}#palace .R{transform-origin:right center}
    #palace .fl{position:absolute;z-index:4;animation:flk 1.6s ease-in-out infinite}@keyframes flk{50%{transform:translateY(-6px) scale(1.06)}}
    #palace .hint{position:absolute;left:0;right:0;bottom:clamp(14px,4vh,40px);z-index:5;text-align:center;font-family:Jua,sans-serif;font-size:clamp(17px,2.4vh,22px);color:#FFF4DC;text-shadow:0 2px 0 ${INK},0 0 12px #000;animation:hintB 1.4s ease-in-out infinite}
    @keyframes hintB{50%{opacity:.4}}
    #palace.open .L{animation:openL 1.7s cubic-bezier(.42,0,.22,1) forwards}#palace.open .R{animation:openR 1.7s cubic-bezier(.42,0,.22,1) forwards}
    @keyframes openL{from{transform:rotateY(0)}to{transform:rotateY(-96deg)}}
    @keyframes openR{from{transform:rotateY(0)}to{transform:rotateY(96deg)}}
    #palace.open .hole i{animation:lit 1.3s .15s ease-in-out forwards}@keyframes lit{to{opacity:1}}
    #palace.open .wrap{animation:through 1.2s 1.05s cubic-bezier(.55,0,.75,.35) forwards}@keyframes through{0%{transform:scale(1);opacity:1}70%{opacity:1}100%{transform:scale(3.6);opacity:0}}
    #palace.open .hint,#palace.open .fl{animation:none;opacity:0;transition:opacity .25s}
    #palace{will-change:opacity}#palace.done{opacity:0;transition:opacity .4s ease}
    #palace.knock .doors{animation:knock .22s ease-out}@keyframes knock{40%{transform:translateY(2px) scale(.995)}}
  </style>
  <div class="wrap"><div class="shadow"></div><div class="hole"><i></i></div><div class="doors"><div class="dr L">${door('L')}</div><div class="dr R">${door('R')}</div></div>${frame}
    <span class="fl" style="left:-2%;top:22%">${flame(30)}</span><span class="fl" style="right:-2%;top:22%;animation-delay:.6s">${flame(30)}</span></div>
  <div class="hint">문을 눌러 들어가기</div>`;
  document.body.appendChild(o);
  const creak = new Audio('door.mp3?v=2'); creak.preload = 'auto'; creak.volume = .85;   // Pixabay 무료 효과음 (Old Creaking Wooden Door 005)
  let opened = false;
  const open = byTap => {
    if (opened) return; opened = true;
    if (byTap && wantMusic && bgm.paused) tryPlay();
    if (byTap && wantMusic) { try { creak.currentTime = 0; creak.play().catch(() => {}); } catch (e) {} }   // 음소거해 둔 사람은 문소리도 끔
    if (reduce) { o.classList.add('done'); setTimeout(() => o.remove(), 500); return; }
    o.classList.add('knock'); setTimeout(() => { o.classList.remove('knock'); o.classList.add('open'); }, 200);
    setTimeout(() => o.classList.add('done'), 2150);
    setTimeout(() => o.remove(), 2600);
  };
  o.addEventListener('click', () => open(true));
  o.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(true); });
  setTimeout(() => open(false), 3200);   // 안 눌러도 잠시 뒤 저절로 열림 (소리는 누를 때만)
})();

/* ============ 시작 ============ */
(async () => {
  try { const c = await Promise.race([api.config(), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 10000))]); CFG = { ...CFG, ...c }; }
  catch (e) { toast('저승 법정과 연결이 느려요. 잠시 뒤 새로고침해 주세요.'); }
  demoBar(); measureTop(); render();
})();
}
