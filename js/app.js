/* ================================================================
   NutriPlate Kerala: application logic
   Text is bilingual: T(english, malayalam) from i18n.js.
   ================================================================ */
'use strict';

/* ---------- Lookups & constants ---------- */
const N = Object.fromEntries(NUTRIENTS.map(n => [n.id, n]));
const FOOD = Object.fromEntries(FOODS.map(f => [f.id, f]));
const CAT_ORDER = ['vit', 'min', 'mac'];
const HIGHLIGHT_EXCLUDE = new Set(['water', 'na', 'cl']);
const SCORE_EXCLUDE = new Set(['water', 'na', 'cl', 'b7', 'mo', 'cr', 'f']);
const MEALS = [
  { v: 0.15, label: T('🍎 Snack', '🍎 ലഘുഭക്ഷണം'), sub: T('15% of day', 'ദിവസത്തിന്റെ 15%') },
  { v: 0.33, label: T('🍽️ One meal', '🍽️ ഒരു നേരം'), sub: T('⅓ of day', 'ദിവസത്തിന്റെ ⅓') },
  { v: 0.40, label: T('🍛 Main meal', '🍛 പ്രധാന ഭക്ഷണം'), sub: T('40% of day', 'ദിവസത്തിന്റെ 40%') },
  { v: 1.00, label: T('📅 Whole day', '📅 ഒരു ദിവസം മുഴുവൻ'), sub: '100%' },
];

/* ---------- Persistence ---------- */
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

/* ---------- State ---------- */
const state = {
  person: Object.assign({ sex: store.get('np_profile', 'm') === 'f' ? 'f' : 'm', age: 30, activity: 'sed', status: 'none', name: '' }, store.get('np_person', {})),
  R: null,
  prefs: Object.assign({ diet: 'nonveg', avoid: [], favs: [] }, store.get('np_prefs', {})),
  plan: store.get('np_plan', null),
  plSel: null,
  pmodal: false,
  tab: store.get('np_tab', 'explorer'),
  cat: 'all',
  nq: '',
  open: null,
  dd: { q: '', group: 'all', mode: 'serving' },
  lib: { q: '', group: 'all', sort: 'name' },
  dish: store.get('np_dish', []).filter(i => FOOD[i.id]),
  dishName: store.get('np_dishname', T('My balanced dish', 'എന്റെ സമീകൃത വിഭവം')),
  meal: store.get('np_meal', 0.33),
  saved: store.get('np_saved', []),
  modal: null,
  sugIdx: 0,
};
const saveDish = () => { store.set('np_dish', state.dish); store.set('np_dishname', state.dishName); store.set('np_meal', state.meal); };

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rda = n => state.R[n.id];
const amount = (f, id, g = 100) => { const v = f.n[id]; return v == null ? null : v * g / 100; };
const pct = (f, id, g) => { const a = amount(f, id, g); return a == null ? null : a / rda(N[id]) * 100; };
const catVars = cat => `--c:${CATEGORIES[cat].color};--c-soft:${CATEGORIES[cat].soft}`;
const grpVars = f => `--g1:${GROUPS[f.g].c1};--g2:${GROUPS[f.g].c2}`;
const thumb = f => `<span class="f-thumb" style="${grpVars(f)}">${f.emoji}</span>`;
const who = () => personLabel(state.person);
/** "an 8-year-old girl's" / "8 വയസ്സുള്ള പെൺകുട്ടിയുടെ" */
const whoGen = () => ML_ON ? personLabel(state.person, false, 'gen') : who() + "'s";
const G = T('g', 'ഗ്രാം');
const NO_DATA = T('no data', 'വിവരമില്ല');
const matchesFood = (f, q) => !q || f.q.includes(q);

function fmt(v) {
  if (v == null) return '—';
  const a = Math.abs(v);
  if (a === 0) return '0';
  if (a >= 1000) return Math.round(v).toLocaleString('en-IN');
  if (a >= 100) return String(Math.round(v));
  if (a >= 1) return String(Math.round(v * 10) / 10);
  if (a >= 0.1) return String(Math.round(v * 100) / 100);
  if (a >= 0.01) return String(Math.round(v * 1000) / 1000);
  return '<0.01';
}
function fmtPct(p) {
  if (p == null) return '—';
  if (p === 0) return '0%';
  if (p < 1) return '<1%';
  return Math.round(p).toLocaleString('en-IN') + '%';
}
function level(p, limit) {
  if (p == null) return null;
  if (limit) return p >= 20 ? ['high-limit', T('Very salty', 'വളരെ ഉപ്പ്')] : p >= 10 ? ['some', T('High', 'കൂടുതൽ')] : ['low', T('Low', 'കുറവ്')];
  if (p >= 20) return ['high', T('Excellent', 'മികച്ചത്')];
  if (p >= 10) return ['good', T('Good', 'നല്ലത്')];
  if (p >= 5) return ['some', T('Some', 'കുറച്ച്')];
  return ['low', T('Little', 'വളരെ കുറവ്')];
}
const lvlTag = (p, limit) => { const l = level(p, limit); return l ? `<span class="lvl ${l[0] === 'high-limit' ? 'some' : l[0]}">${l[1]}</span>` : ''; };

/** Foods ranked by one nutrient */
function rankFoods(nid, mode = 'serving', group = 'all', q = '') {
  const ql = q.trim().toLowerCase();
  return FOODS
    .filter(f => f.n[nid] != null && f.n[nid] > 0)
    .filter(f => group === 'all' || f.g === group)
    .filter(f => matchesFood(f, ql))
    .map(f => { const g = mode === 'serving' ? f.srv : 100; return { f, g, amt: amount(f, nid, g), p: pct(f, nid, g) }; })
    .sort((a, b) => b.amt - a.amt);
}

/** Nutrients a food is richest in (for a given grams) */
function highlights(f, g) {
  return NUTRIENTS.filter(n => !HIGHLIGHT_EXCLUDE.has(n.id))
    .map(n => ({ n, p: pct(f, n.id, g) }))
    .filter(x => x.p != null && x.p >= 1)
    .sort((a, b) => b.p - a.p);
}

function toast(msg, action) {
  const t = $('#toast');
  t.innerHTML = `<span>${msg}</span>${action ? `<button data-tab="${action.tab}">${action.label}</button>` : ''}`;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 3200);
}

/* ================================================================
   RENDER: shell
   ================================================================ */
function render() {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));
  updateProfileBtn();
  updateDishCount();
  if (state.tab === 'explorer') renderExplorer();
  else if (state.tab === 'library') renderLibrary();
  else if (state.tab === 'dish') renderDish();
  else if (state.tab === 'planner') renderPlanner();
  else if (state.tab === 'goals') renderGoals();
  else if (state.tab === 'today') renderToday();
  else if (state.tab === 'health') renderReadings();
  else renderGuide();
}
function updateDishCount() {
  const c = $('#dishCount');
  c.textContent = state.dish.length || '';
  c.toggleAttribute('data-zero', !state.dish.length);
}

/* ================================================================
   NUTRIENT EXPLORER
   ================================================================ */
function renderExplorer() {
  const cnt = { all: NUTRIENTS.length };
  CAT_ORDER.forEach(c => cnt[c] = NUTRIENTS.filter(n => n.cat === c).length);
  app.innerHTML = `
    <div class="page-head">
      <div>
        <h1>${T('The <span>35 essential nutrients</span> your body needs', 'ശരീരത്തിന് ആവശ്യമായ <span>35 അവശ്യ പോഷകങ്ങൾ</span>')}</h1>
        <p>${T('Open any nutrient to see the Kerala and Indian foods richest in it, ranked from best to least. Tap a food to see its full nutrient picture and add it to your dish.',
          'ഏതെങ്കിലും പോഷകം തുറന്നാൽ അത് ഏറ്റവും കൂടുതലുള്ള കേരള, ഇന്ത്യൻ ഭക്ഷണങ്ങൾ മുൻഗണനാക്രമത്തിൽ കാണാം. ഒരു ഭക്ഷണത്തിൽ തൊട്ടാൽ അതിന്റെ മുഴുവൻ പോഷകവിവരവും കാണാം, വിഭവത്തിൽ ചേർക്കാം.')}</p>
      </div>
      <div class="stat-row">
        <div class="stat-pill"><b>${NUTRIENTS.length}</b><small>${T('Nutrients', 'പോഷകങ്ങൾ')}</small></div>
        <div class="stat-pill"><b>${FOODS.length}</b><small>${T('Kerala & Indian foods', 'കേരള, ഇന്ത്യൻ ഭക്ഷണങ്ങൾ')}</small></div>
        <div class="stat-pill"><b>${Object.keys(GROUPS).length}</b><small>${T('Food groups', 'ഭക്ഷ്യവിഭാഗങ്ങൾ')}</small></div>
      </div>
    </div>
    <div class="toolbar">
      <div class="chips">
        <button class="chip ${state.cat === 'all' ? 'active' : ''}" data-cat="all">✨ ${T('All', 'എല്ലാം')} <span class="n">${cnt.all}</span></button>
        ${CAT_ORDER.map(c => `<button class="chip ${state.cat === c ? 'active' : ''}" data-cat="${c}"><span class="emoji">${CATEGORIES[c].icon}</span> ${CATEGORIES[c].name} <span class="n">${cnt[c]}</span></button>`).join('')}
      </div>
      <label class="search"><input id="nSearch" type="search" placeholder="${T('Search nutrients, e.g. iron, B12, bones…', 'പോഷകം തിരയുക, ഉദാ: ഇരുമ്പ്, B12, എല്ലുകൾ…')}" value="${esc(state.nq)}"></label>
    </div>
    <div id="nSections"></div>`;
  renderSections();
}

function renderSections() {
  const q = state.nq.trim().toLowerCase();
  const match = n => !q || [n.name, n.en, n.alt, n.role, n.badge, n.sub].join(' ').toLowerCase().includes(q);
  let html = '';
  for (const c of CAT_ORDER) {
    if (state.cat !== 'all' && state.cat !== c) continue;
    const list = NUTRIENTS.filter(n => n.cat === c && match(n));
    if (!list.length) continue;
    const cat = CATEGORIES[c];
    const subs = [...new Set(list.map(n => n.sub))];
    html += `<section class="cat-section" style="${catVars(c)}">
      <div class="cat-head"><div class="cat-icon">${cat.icon}</div>
        <div><h2>${cat.name}</h2><p>${cat.desc}</p></div>
        <span class="count">${list.length} ${T(`nutrient${list.length > 1 ? 's' : ''}`, 'പോഷകങ്ങൾ')}</span></div>
      ${subs.map(s => `<div class="sub-title">${s}</div>
        <div class="n-grid">${list.filter(n => n.sub === s).map(nCard).join('')}</div>`).join('')}
    </section>`;
  }
  $('#nSections').innerHTML = html || `<div class="empty"><span class="emoji">🔍</span>${T(`No nutrient matches “${esc(state.nq)}”.`, `“${esc(state.nq)}” എന്നതിന് പോഷകമൊന്നും കണ്ടെത്തിയില്ല.`)}</div>`;
}

function nCard(n) {
  const open = state.open === n.id;
  const all = rankFoods(n.id, 'serving');
  const top = all.slice(0, 3);
  return `<article class="n-card ${open ? 'open' : ''}" id="card-${n.id}" style="${catVars(n.cat)}">
    <div class="n-top">
      <div class="n-badge">${n.badge}</div>
      <div class="n-title"><h3>${n.name}</h3><p class="alt">${esc(n.alt)}</p></div>
      <div class="n-req"><b>${fmt(rda(n))} ${n.unit}</b><small>${n.limit ? T('daily LIMIT', 'ദിവസ പരിധി') : T('daily need', 'ദിവസേന ആവശ്യം')}</small></div>
    </div>
    <p class="n-role">${n.role}</p>
    ${(n.limit || n.sparse) ? `<div class="tagline">${n.limit ? `<span class="tag warn">⚠️ ${T('Limit this, don’t maximise it', 'ഇത് കുറയ്ക്കുക, കൂട്ടരുത്')}</span>` : ''}${n.sparse ? `<span class="tag info">ℹ️ ${T('Limited food data', 'ഭക്ഷ്യവിവരങ്ങൾ പരിമിതം')}</span>` : ''}</div>` : ''}
    <div class="top3">${top.map(x => `<span class="mini-food" data-food="${x.f.id}" data-g="${x.g}" title="${esc(x.f.name)}: ${fmtPct(x.p)} / ${x.g} ${G}"><span class="emoji">${x.f.emoji}</span>${esc(x.f.name.split(' (')[0])}</span>`).join('')}</div>
    <button class="dd-btn" data-act="toggle" data-nid="${n.id}">
      <span class="emoji">🍽️</span><span class="lbl">${n.limit ? T(`Foods highest in ${n.name}`, `${n.name} ഏറ്റവും കൂടുതലുള്ള ഭക്ഷണങ്ങൾ`) : T(`Choose a food rich in ${n.name}`, `${n.name} ധാരാളമുള്ള ഭക്ഷണം തിരഞ്ഞെടുക്കുക`)}</span>
      <span class="cnt">${all.length} ${T('foods', 'ഭക്ഷണങ്ങൾ')}</span><span class="chev">▼</span>
    </button>
    ${open ? ddPanel(n) : ''}
  </article>`;
}

function ddPanel(n) {
  return `<div class="dd-panel">
    <div class="dd-info">
      <div><b>${n.limit ? T('Why limit it', 'എന്തുകൊണ്ട് കുറയ്ക്കണം') : T('If you don’t get enough', 'ആവശ്യത്തിന് ലഭിച്ചില്ലെങ്കിൽ')}</b>${n.lack}</div>
      <div><b>💡 ${T('Expert tip', 'വിദഗ്ധ നിർദ്ദേശം')}</b>${n.tip}</div>
    </div>
    <div class="dd-tools">
      <input data-dd="q" type="search" placeholder="${T('Search foods in this list…', 'ഈ പട്ടികയിൽ ഭക്ഷണം തിരയുക…')}" value="${esc(state.dd.q)}">
      <select data-dd="group">
        <option value="all">${T('All food groups', 'എല്ലാ ഭക്ഷ്യവിഭാഗങ്ങളും')}</option>
        ${Object.entries(GROUPS).map(([k, g]) => `<option value="${k}" ${state.dd.group === k ? 'selected' : ''}>${g.icon} ${g.name}</option>`).join('')}
      </select>
      <div class="seg">
        <button data-dd-mode="serving" class="${state.dd.mode === 'serving' ? 'active' : ''}">${T('Per typical serving', 'സാധാരണ അളവിൽ')}</button>
        <button data-dd-mode="100g" class="${state.dd.mode === '100g' ? 'active' : ''}">${T('Per 100 g', '100 ഗ്രാമിൽ')}</button>
      </div>
    </div>
    <div class="dd-list" id="ddList-${n.id}">${ddItems(n)}</div>
    <div class="dd-foot">${T(
      `% = share of ${whoGen()} daily ${n.limit ? 'limit' : 'need'} (${fmt(rda(n))} ${n.unit}). <b>Excellent</b> ≥ 20% · <b>Good</b> 10–19% · <b>Some</b> 5–9%. Tap any food to see its full nutrient picture.`,
      `% = ${whoGen()} ദിവസേനയുള്ള ${n.limit ? 'പരിധിയുടെ' : 'ആവശ്യത്തിന്റെ'} പങ്ക് (${fmt(rda(n))} ${n.unit}). <b>മികച്ചത്</b> ≥ 20% · <b>നല്ലത്</b> 10–19% · <b>കുറച്ച്</b> 5–9%. ഏതെങ്കിലും ഭക്ഷണത്തിൽ തൊട്ടാൽ മുഴുവൻ പോഷകവിവരവും കാണാം.`)}</div>
  </div>`;
}

function ddItems(n) {
  const list = rankFoods(n.id, state.dd.mode, state.dd.group, state.dd.q);
  if (!list.length) return `<div class="dd-empty">${T('No foods match. Try another search or food group.', 'ഭക്ഷണമൊന്നും കണ്ടെത്തിയില്ല. മറ്റൊരു വാക്കോ വിഭാഗമോ നോക്കൂ.')}</div>`;
  return list.map((x, i) => `
    <button class="dd-item" data-food="${x.f.id}" data-g="${x.g}">
      <span class="dd-rank">${i + 1}</span>
      ${thumb(x.f)}
      <span class="dd-main">
        <span class="dd-name">${esc(x.f.name)}</span>
        <span class="dd-sub" style="display:block">${esc(x.f.local)} · ${T(`${fmt(x.amt)} ${n.unit} in ${x.g} g`, `${x.g} ഗ്രാമിൽ ${fmt(x.amt)} ${n.unit}`)}</span>
        <span class="bar"><i style="width:${Math.min(x.p, 100)}%"></i></span>
      </span>
      <span class="dd-val"><b>${fmtPct(x.p)}</b>${lvlTag(x.p, n.limit)}</span>
    </button>`).join('');
}
function refreshDDList() {
  if (!state.open) return;
  const el = $(`#ddList-${state.open}`);
  if (el) el.innerHTML = ddItems(N[state.open]);
}

/* ================================================================
   FOOD LIBRARY
   ================================================================ */
function renderLibrary() {
  const cnt = g => FOODS.filter(f => f.g === g).length;
  app.innerHTML = `
    <div class="page-head">
      <div><h1>${T('Food <span>Library</span>', 'ഭക്ഷണ <span>ശേഖരം</span>')}</h1>
      <p>${T(`${FOODS.length} everyday Kerala and Indian foods. Each card shows what that food is richest in for a typical serving. Tap for the full breakdown.`,
        `${FOODS.length} നിത്യോപയോഗ കേരള, ഇന്ത്യൻ ഭക്ഷണങ്ങൾ. സാധാരണ അളവിൽ ഓരോ ഭക്ഷണത്തിലും ഏറ്റവും കൂടുതലുള്ള പോഷകങ്ങൾ കാർഡിൽ കാണാം. മുഴുവൻ വിവരങ്ങൾക്ക് തൊടുക.`)}</p></div>
    </div>
    <div class="toolbar">
      <div class="chips">
        <button class="chip ${state.lib.group === 'all' ? 'active' : ''}" data-grp="all">${T('All', 'എല്ലാം')} <span class="n">${FOODS.length}</span></button>
        <button class="chip ${state.lib.group === 'season' ? 'active' : ''}" data-grp="season"><span class="emoji">🌿</span> ${T('In season', 'സീസണിൽ')} <span class="n">${seasonalNow().length}</span></button>
        ${Object.entries(GROUPS).map(([k, g]) => `<button class="chip ${state.lib.group === k ? 'active' : ''}" data-grp="${k}"><span class="emoji">${g.icon}</span> ${g.name} <span class="n">${cnt(k)}</span></button>`).join('')}
      </div>
    </div>
    <div class="toolbar" style="top:auto;position:static;margin-top:-10px">
      <label class="search" style="margin-left:0"><input id="libSearch" type="search" placeholder="${T('Search foods (English or Malayalam), e.g. mathi, cheera…', 'ഭക്ഷണം തിരയുക (മലയാളം / English), ഉദാ: മത്തി, ചീര, mathi…')}" value="${esc(state.lib.q)}"></label>
      <div class="dd-tools" style="border:0;padding:0;background:none">
        <select id="libSort">
          <option value="name">${T('Sort: A → Z', 'ക്രമം: അക്ഷരമാല')}</option>
          <optgroup label="${T('Richest per 100 g in…', '100 ഗ്രാമിൽ ഏറ്റവും കൂടുതൽ…')}">
            ${NUTRIENTS.filter(n => !n.sparse && n.id !== 'water').map(n => `<option value="${n.id}" ${state.lib.sort === n.id ? 'selected' : ''}>${n.name}</option>`).join('')}
          </optgroup>
          <option value="kcal-low" ${state.lib.sort === 'kcal-low' ? 'selected' : ''}>${T('Lowest calories', 'ഏറ്റവും കുറഞ്ഞ കലോറി')}</option>
        </select>
      </div>
    </div>
    ${seasonStripHtml()}
    <div class="f-grid" id="libGrid"></div>`;
  $('#libSort').value = state.lib.sort;
  renderLibGrid();
}
function renderLibGrid() {
  const q = state.lib.q.trim().toLowerCase();
  let list = FOODS.filter(f => (state.lib.group === 'all' || f.g === state.lib.group || (state.lib.group === 'season' && inSeason(f.id))) && matchesFood(f, q));
  const s = state.lib.sort;
  if (s === 'name') list.sort((a, b) => a.name.localeCompare(b.name, LANG));
  else if (s === 'kcal-low') list.sort((a, b) => a.n.kcal - b.n.kcal);
  else list.sort((a, b) => (b.n[s] ?? -1) - (a.n[s] ?? -1));
  $('#libGrid').innerHTML = list.length ? list.map(foodCard).join('') : `<div class="empty" style="grid-column:1/-1"><span class="emoji">🧺</span>${T('No foods found.', 'ഭക്ഷണമൊന്നും കണ്ടെത്തിയില്ല.')}</div>`;
}
function foodCard(f) {
  const hl = highlights(f, f.srv).slice(0, 4);
  const sortN = N[state.lib.sort];
  const short = n => !ML_ON && n.badge.length <= 3 && n.cat === 'vit' ? 'Vit ' + n.badge : n.name;
  return `<button class="f-card" data-food="${f.id}" data-g="${f.srv}">
    <div class="f-card-img" style="${grpVars(f)}"><span class="grp">${GROUPS[f.g].name}</span><span class="kcal">${fmt(f.n.kcal * f.srv / 100)} kcal</span>${f.emoji}</div>
    <div class="f-card-body">
      <div><h4>${esc(f.name)}</h4><div class="local">${esc(f.local)} · ${T(`${f.srv} g serving`, `ഒരു നേരം ${f.srv} ഗ്രാം`)}</div></div>
      ${sortN ? `<div class="tag" style="align-self:flex-start">${sortN.name}: ${fmt(f.n[sortN.id])} ${sortN.unit} / 100 ${G}</div>` : ''}
      <div class="rich">${hl.map(x => `<span style="${catVars(x.n.cat)}">${fmtPct(x.p)} ${short(x.n)}</span>`).join('')}</div>
    </div>
  </button>`;
}

/* ================================================================
   FOOD DETAIL MODAL
   ================================================================ */
function openFood(id, g) {
  const f = FOOD[id];
  if (!f) return;
  state.modal = { id, g: +g || f.srv, tab: state.modal?.tab || 'vit' };
  const m = $('#modal');
  m.hidden = false;
  document.body.style.overflow = 'hidden';
  m.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(f.name)}" style="${grpVars(f)}">
    <button class="modal-close" data-act="close" aria-label="${T('Close', 'അടയ്ക്കുക')}">✕</button>
    <div class="m-left">
      <div class="hero" id="mHero"></div>
      <div class="hero-cap" id="mCap"></div>
      <div class="serving">
        <div class="serving-top"><label for="mG">⚖️ ${T('Serving size', 'അളവ്')}</label>
          <span class="g-input"><input id="mG" type="number" min="1" max="1000" value="${state.modal.g}"><span>${G}</span></span></div>
        <input id="mRange" type="range" min="1" max="${Math.max(300, f.srv * 3)}" value="${state.modal.g}">
        <div class="quick" id="mQuick">
          <button data-q="${f.srv}">${T('Typical', 'സാധാരണ')} · ${f.srv} ${G}</button>
          ${[50, 100, 200].filter(v => v !== f.srv).map(v => `<button data-q="${v}">${v} ${G}</button>`).join('')}
        </div>
      </div>
      <button class="btn btn-primary btn-block" data-act="add-dish" id="mAdd"></button>
    </div>
    <div class="m-right">
      <div class="m-title"><div>
        <h2>${esc(f.name)}</h2>
        <div class="local">${esc(f.local)}</div>
        <span class="grp-tag"><span class="emoji">${GROUPS[f.g].icon}</span>${GROUPS[f.g].name}</span>
      </div></div>
      ${f.note ? `<div class="note"><span class="emoji">💡</span><span>${esc(f.note)}</span></div>` : ''}
      <div class="macro-tiles" id="mTiles"></div>
      <div class="best-for" id="mBest"></div>
      <div class="nt-tabs" id="mTabs">
        ${CAT_ORDER.map(c => `<button data-mtab="${c}" style="${catVars(c)}">${CATEGORIES[c].icon} ${CATEGORIES[c].name}</button>`).join('')}
      </div>
      <div id="mRows"></div>
      <div class="legend">${T(`<span>% of ${whoGen()} daily need in this serving</span><span>— = not measured</span><span>Tap a row to see top foods for that nutrient</span>`,
        `<span>ഈ അളവിൽ ${whoGen()} ദിവസേന ആവശ്യത്തിന്റെ %</span><span>— = അളന്നിട്ടില്ല</span><span>ആ പോഷകം കൂടുതലുള്ള ഭക്ഷണങ്ങൾ കാണാൻ വരിയിൽ തൊടുക</span>`)}</div>
    </div>
  </div>`;
  updateModal();
  $('.modal-close').focus({ preventScroll: true });
}

function updateModal(skip) {
  const { id, g, tab } = state.modal;
  const f = FOOD[id];
  const hl = highlights(f, g);
  // Hero badges: top nutrients + β-carotene when notable
  const bc = amount(f, 'betaCarotene', g);
  let badges = hl.slice(0, 6).map(x => ({ c: CATEGORIES[x.n.cat].color, p: x.p, badge: x.n.badge, big: fmtPct(x.p), small: x.n.name }));
  if (f.n.betaCarotene >= 300) {
    badges = badges.slice(0, 5);
    badges.push({ c: '#f76707', p: 100, badge: 'β', big: `${fmt(bc)} µg`, small: T('β-carotene', 'ബീറ്റാ-കരോട്ടിൻ') });
  }
  $('#mHero').innerHTML = `<span class="hero-emoji">${f.emoji}</span>` + badges.map(b =>
    `<div class="hb" style="--c:${b.c};--p:${Math.min(b.p, 100)}"><div class="ring"><span>${b.badge}</span></div><div class="t"><b>${b.big}</b><small>${b.small}</small></div></div>`).join('');
  $('#mCap').textContent = T(`% of ${whoGen()} daily need from ${g} g`, `${g} ഗ്രാമിൽ നിന്ന് ${whoGen()} ദിവസേന ആവശ്യത്തിന്റെ %`);
  if (skip !== 'mG') $('#mG').value = g;
  if (skip !== 'mRange') $('#mRange').value = g;
  document.querySelectorAll('#mQuick button').forEach(b => b.classList.toggle('active', +b.dataset.q === g));
  $('#mAdd').innerHTML = T(`➕ Add ${g} g to my dish`, `➕ ${g} ഗ്രാം എന്റെ വിഭവത്തിൽ ചേർക്കുക`);

  const tile = (k, label, unit) => { const a = amount(f, k, g); return `<div class="mt"><b>${fmt(a)}<small style="font-size:12px"> ${unit}</small></b><small>${label}</small></div>`; };
  $('#mTiles').innerHTML = tile('kcal', T('Energy', 'ഊർജം'), 'kcal') + tile('protein', T('Protein', 'പ്രോട്ടീൻ'), G) + tile('carbs', T('Carbs', 'അന്നജം'), G)
    + tile('fat', T('Fat', 'കൊഴുപ്പ്'), G) + tile('fiber', T('Fibre', 'നാരുകൾ'), G);

  const exc = hl.filter(x => x.p >= 20).map(x => x.n.name);
  const good = hl.filter(x => x.p >= 10 && x.p < 20).map(x => x.n.name);
  const naP = pct(f, 'na', g);
  $('#mBest').innerHTML = (exc.length ? `🌟 <b>${T('Excellent source of:', 'മികച്ച സ്രോതസ്സ്:')}</b> ${exc.join(', ')}.<br>` : '')
    + (good.length ? `👍 <b>${T('Good source of:', 'നല്ല സ്രോതസ്സ്:')}</b> ${good.join(', ')}.` : '')
    + (!exc.length && !good.length ? T('This serving gives small amounts of many nutrients. Try a larger serving or pair it with other foods.', 'ഈ അളവിൽ പല പോഷകങ്ങളും ചെറിയ തോതിലേ ഉള്ളൂ. അളവ് കൂട്ടുകയോ മറ്റു ഭക്ഷണങ്ങളോടൊപ്പം കഴിക്കുകയോ ചെയ്യുക.') : '')
    + (naP >= 20 ? `<br>⚠️ <b>${T('High in sodium:', 'സോഡിയം കൂടുതൽ:')}</b> ${T(`${fmtPct(naP)} of the daily limit.`, `ദിവസ പരിധിയുടെ ${fmtPct(naP)}.`)}` : '');

  document.querySelectorAll('#mTabs button').forEach(b => b.classList.toggle('active', b.dataset.mtab === tab));
  const rows = NUTRIENTS.filter(n => n.cat === tab).map(n => {
    const a = amount(f, n.id, g), p = pct(f, n.id, g);
    let row = `<div class="nt-row ${a == null ? 'na' : ''}" data-goto="${n.id}" style="${catVars(n.cat)}" title="${T(`See top foods for ${esc(n.name)}`, `${esc(n.name)} കൂടുതലുള്ള ഭക്ഷണങ്ങൾ കാണുക`)}">
      <span class="nb">${n.badge}</span>
      <span class="nn">${n.name}<small>${esc(n.alt)}</small></span>
      <span class="bar"><i style="width:${Math.min(p ?? 0, 100)}%;${n.limit ? 'background:#ff8787' : ''}"></i></span>
      <span class="amt">${a == null ? NO_DATA : fmt(a) + ' ' + n.unit}</span>
      <span class="pc">${fmtPct(p)}</span></div>`;
    if (n.id === 'vitA' && f.n.betaCarotene != null) {
      row += `<div class="nt-row" style="${catVars('vit')};cursor:default"><span class="nb" style="background:#fff4e6;color:#f76707">β</span>
        <span class="nn">${T('β-carotene', 'ബീറ്റാ-കരോട്ടിൻ')}<small>${T('Plant form of vitamin A (counted above)', 'വിറ്റാമിൻ A-യുടെ സസ്യരൂപം (മുകളിൽ ഉൾപ്പെടുത്തി)')}</small></span><span></span>
        <span class="amt">${fmt(bc)} µg</span><span class="pc"></span></div>`;
    }
    return row;
  }).join('');
  $('#mRows').innerHTML = rows;
}

function closeModal() {
  const wasProfile = state.pmodal;
  state.modal = null; state.pmodal = false;
  $('#modal').hidden = true;
  $('#modal').innerHTML = '';
  document.body.style.overflow = '';
  if (wasProfile) render();
}

/* ================================================================
   DISH BUILDER
   ================================================================ */
function addToDish(id, g, quiet) {
  g = Math.max(1, Math.round(+g || FOOD[id].srv));
  const ex = state.dish.find(i => i.id === id);
  if (ex) ex.g += g; else state.dish.push({ id, g });
  saveDish();
  updateDishCount();
  if (!quiet) toast(`${FOOD[id].emoji} ${T(`Added ${g} g ${esc(FOOD[id].name)}`, `${esc(FOOD[id].name)} ${g} ഗ്രാം ചേർത്തു`)}`,
    state.tab !== 'dish' ? { tab: 'dish', label: T('View dish →', 'വിഭവം കാണുക →') } : null);
}

function dishTotals() {
  const t = {}, known = {};
  for (const k of [...MAC_KEYS, ...VIT_KEYS, ...MIN_KEYS, 'b7', 'cl', 'iodine', 'mo', 'cr', 'f']) { t[k] = 0; known[k] = 0; }
  for (const it of state.dish) {
    const f = FOOD[it.id];
    for (const k in t) { const a = amount(f, k, it.g); if (a != null) { t[k] += a; known[k]++; } }
  }
  return { t, known };
}

function analyse() {
  const { t, known } = dishTotals();
  const target = n => rda(n) * state.meal;
  const cov = {};
  NUTRIENTS.forEach(n => { cov[n.id] = { p: t[n.id] / target(n) * 100, amt: t[n.id], nd: known[n.id] === 0 }; });
  const scored = NUTRIENTS.filter(n => !SCORE_EXCLUDE.has(n.id));
  let score = scored.reduce((s, n) => s + Math.min(cov[n.id].p, 100), 0) / scored.length;
  const naP = cov.na.p;
  if (naP > 100) score -= Math.min(15, (naP - 100) / 4);
  score = Math.max(0, Math.round(score));
  const eP = t.protein * 4, eC = t.carbs * 4, eF = t.fat * 9, eT = eP + eC + eF || 1;
  return { t, cov, score, split: { p: eP / eT * 100, c: eC / eT * 100, f: eF / eT * 100 }, groups: new Set(state.dish.map(i => FOOD[i.id].g)) };
}

function renderDish() {
  app.innerHTML = `
    <div class="page-head">
      <div><h1>${T('Build a <span>balanced dish</span>', '<span>സമീകൃത വിഭവം</span> തയ്യാറാക്കാം')}</h1>
      <p>${T('Add ingredients with their weights. See instantly how much of each of the 35 nutrients your dish covers, and get suggestions to fill the gaps.',
        'ചേരുവകൾ തൂക്കത്തോടെ ചേർക്കുക. 35 പോഷകങ്ങളിൽ ഓരോന്നും വിഭവം എത്രത്തോളം നൽകുന്നുവെന്ന് ഉടൻ കാണാം, കുറവുകൾ നികത്താനുള്ള നിർദ്ദേശങ്ങളും ലഭിക്കും.')}</p></div>
    </div>
    <div class="dish-layout">
      <div class="dish-left">
        <div class="panel panel-pad">
          <input class="dish-name" id="dishName" value="${esc(state.dishName)}" aria-label="${T('Dish name', 'വിഭവത്തിന്റെ പേര്')}">
          <div class="add-box">
            <input id="addInput" placeholder="${T('Add ingredient, e.g. carrot, kadala, mathi…', 'ചേരുവ ചേർക്കുക, ഉദാ: കാരറ്റ്, കടല, മത്തി…')}" autocomplete="off">
            <div class="suggest" id="suggest" hidden></div>
          </div>
          <div id="ingList"></div>
          <div class="row-between" style="margin-top:14px">
            <button class="btn btn-ghost btn-sm" data-act="clear">🗑️ ${T('Clear', 'മായ്ക്കുക')}</button>
            <button class="btn btn-primary btn-sm" data-act="save">💾 ${T('Save dish', 'വിഭവം സേവ് ചെയ്യുക')}</button>
          </div>
        </div>
        <div class="panel panel-pad">
          <h3>${T('This dish is…', 'ഈ വിഭവം…')}</h3>
          <p class="hint">${T('Targets scale to the share of your daily needs this dish should cover.', 'ഈ വിഭവം ദിവസേനയുള്ള ആവശ്യത്തിന്റെ എത്ര ഭാഗം നൽകണമെന്നതനുസരിച്ച് ലക്ഷ്യം മാറും.')}</p>
          <div class="meal-seg">${MEALS.map(m => `<button data-meal="${m.v}" class="${state.meal === m.v ? 'active' : ''}" title="${m.sub}">${m.label}</button>`).join('')}</div>
        </div>
        <div class="panel panel-pad">
          <h3>${T('Start from a Kerala classic', 'ഒരു കേരള വിഭവത്തിൽ നിന്ന് തുടങ്ങാം')}</h3>
          <p class="hint">${T('Load a template recipe, then adjust it.', 'ഒരു മാതൃകാ പാചകക്കുറിപ്പ് എടുത്ത് ആവശ്യാനുസരണം മാറ്റുക.')}</p>
          <div class="preset-grid">${PRESETS.map(p => `<button class="preset" data-preset="${p.id}"><span class="emoji">${p.emoji}</span><span><b>${p.name}</b><small>${p.mealLabel || p.meal}</small></span></button>`).join('')}</div>
        </div>
        <div id="savedPanel"></div>
      </div>
      <div id="dishRight"></div>
    </div>`;
  renderIngList();
  renderSaved();
  renderAnalysis();
}

function renderIngList() {
  const el = $('#ingList');
  if (!el) return;
  if (!state.dish.length) {
    el.innerHTML = `<div class="empty"><span class="emoji">🥣</span>${T('Your dish is empty.', 'വിഭവത്തിൽ ഒന്നുമില്ല.')}<br><small>${T('Search above, load a Kerala classic below, or tap “Add to my dish” on any food.', 'മുകളിൽ തിരയുക, താഴെ നിന്ന് ഒരു കേരള വിഭവം എടുക്കുക, അല്ലെങ്കിൽ ഏതെങ്കിലും ഭക്ഷണത്തിലെ “വിഭവത്തിൽ ചേർക്കുക” അമർത്തുക.')}</small></div>`;
    return;
  }
  el.innerHTML = `<div class="ing-list">${state.dish.map((it, i) => {
    const f = FOOD[it.id];
    return `<div class="ing">
      <span data-food="${f.id}" data-g="${it.g}">${thumb(f)}</span>
      <div class="ing-main"><b data-food="${f.id}" data-g="${it.g}">${esc(f.name)}</b><small id="ingK-${i}">${fmt(f.n.kcal * it.g / 100)} kcal · ${esc(f.local)}</small></div>
      <span class="g-input"><input type="number" min="0" max="2000" value="${it.g}" data-ing="${i}" aria-label="${T(`Grams of ${esc(f.name)}`, `${esc(f.name)} ഗ്രാം`)}"><span>${G}</span></span>
      <button class="icon-btn" data-remove="${i}" title="${T('Remove', 'നീക്കുക')}">✕</button>
    </div>`;
  }).join('')}</div>`;
}

function renderSaved() {
  const el = $('#savedPanel');
  if (!el) return;
  el.innerHTML = state.saved.length ? `<div class="panel panel-pad"><h3>💾 ${T('My saved dishes', 'സേവ് ചെയ്ത വിഭവങ്ങൾ')}</h3>
    ${state.saved.map((s, i) => `<div class="saved-item"><b>${esc(s.name)}</b><small>${s.items.length} ${T('items', 'ചേരുവകൾ')}</small>
      <button class="btn btn-ghost btn-sm" data-load="${i}">${T('Load', 'തുറക്കുക')}</button><button class="icon-btn" data-delsaved="${i}" title="${T('Delete', 'ഒഴിവാക്കുക')}">✕</button></div>`).join('')}</div>` : '';
}

function renderAnalysis() {
  const el = $('#dishRight');
  if (!el) return;
  if (!state.dish.length) {
    el.innerHTML = `<div class="panel panel-pad" style="text-align:center;padding:50px 30px">
      <div class="emoji" style="font-size:64px">🍛</div>
      <h3 style="font-size:22px;margin-top:10px">${T('Your nutrition report appears here', 'പോഷക റിപ്പോർട്ട് ഇവിടെ കാണാം')}</h3>
      <p class="hint" style="max-width:460px;margin:8px auto 18px">${T('Add a few ingredients, or load a template such as <b>Puttu & Kadala Curry</b>, to see your balance score, all 35 nutrients and smart suggestions.',
        'കുറച്ച് ചേരുവകൾ ചേർക്കുക, അല്ലെങ്കിൽ <b>പുട്ടും കടലക്കറിയും</b> പോലുള്ള ഒരു മാതൃക എടുക്കുക. സന്തുലന സ്കോർ, 35 പോഷകങ്ങൾ, നിർദ്ദേശങ്ങൾ എന്നിവ കാണാം.')}</p>
      <button class="btn btn-primary" data-preset="meals">🐟 ${T('Try “Kerala Fish Meals”', '“കേരള മീൻ ഊണ്” പരീക്ഷിക്കൂ')}</button>
    </div>`;
    return;
  }
  const a = analyse();
  const s = a.score;
  const [label, color, desc] = s >= 80 ? [T('Excellent balance', 'മികച്ച സന്തുലനം'), '#16a34a', T('This dish covers its share of almost every nutrient. Great work!', 'ഈ വിഭവം ഏതാണ്ട് എല്ലാ പോഷകങ്ങളുടെയും പങ്ക് നൽകുന്നു. വളരെ നല്ലത്!')]
    : s >= 65 ? [T('Well balanced', 'നല്ല സന്തുലനം'), '#65a30d', T('A solid, nutritious dish with only a few small gaps.', 'ചെറിയ ചില കുറവുകൾ മാത്രമുള്ള, പോഷകസമ്പന്നമായ വിഭവം.')]
    : s >= 45 ? [T('Fair, with some gaps', 'തരക്കേടില്ല, ചില കുറവുകളുണ്ട്'), '#f59f00', T('Good start. Add the suggested foods below to fill the gaps.', 'നല്ല തുടക്കം. കുറവുകൾ നികത്താൻ താഴെ നിർദ്ദേശിച്ച ഭക്ഷണങ്ങൾ ചേർക്കുക.')]
    : [T('Needs more variety', 'കൂടുതൽ വൈവിധ്യം വേണം'), '#e03131', T('Several nutrients are low. Add vegetables, greens, a pulse or fish/egg.', 'പല പോഷകങ്ങളും കുറവാണ്. പച്ചക്കറി, ഇലക്കറി, പയർ, അല്ലെങ്കിൽ മീൻ / മുട്ട ചേർക്കുക.')];
  const C = 2 * Math.PI * 64;
  const kcalT = state.R.kcal * state.meal;
  const mealLbl = MEALS.find(m => m.v === state.meal)?.label.replace(/^\S+\s/, '') || '';
  const ofLimit = T(' of limit', ' (പരിധി)');

  const covRow = n => {
    const c = a.cov[n.id];
    let cls = c.nd ? 'nd' : n.limit ? (c.p > 100 ? 'over' : 'ok') : c.p >= 100 ? 'ok' : c.p >= 50 ? 'mid' : 'low';
    if (n.noScore) cls = 'nd';
    return `<div class="cov ${cls}" data-goto="${n.id}" title="${esc(n.name)}: ${fmt(c.amt)} ${n.unit} / ${fmt(rda(n) * state.meal)} ${n.unit}">
      <span class="nm">${n.name} <small>${fmt(c.amt)} ${n.unit}</small></span>
      <span class="pv">${c.nd ? NO_DATA : fmtPct(c.p)}${n.limit ? ofLimit : ''}</span>
      <span class="bar"><i style="width:${Math.min(c.p, 100)}%"></i></span></div>`;
  };
  const sections = CAT_ORDER.map(c => {
    const list = NUTRIENTS.filter(n => n.cat === c);
    const sc = list.filter(n => !SCORE_EXCLUDE.has(n.id));
    const avg = Math.round(sc.reduce((s, n) => s + Math.min(a.cov[n.id].p, 100), 0) / sc.length);
    return `<div class="panel cov-section" style="${catVars(c)};margin-top:16px">
      <div class="cov-head"><span class="emoji" style="font-size:20px">${CATEGORIES[c].icon}</span><h4>${CATEGORIES[c].name}</h4><span class="avg">${T('Average coverage', 'ശരാശരി ലഭ്യത')} ${avg}%</span></div>
      <div class="cov-grid">${list.map(covRow).join('')}</div></div>`;
  }).join('');

  // Gaps & suggestions
  const inDish = new Set(state.dish.map(i => i.id));
  const gaps = NUTRIENTS.filter(n => !SCORE_EXCLUDE.has(n.id) && a.cov[n.id].p < 50)
    .sort((x, y) => a.cov[x.id].p - a.cov[y.id].p).slice(0, 5);
  const gapHtml = gaps.map(n => {
    const target = rda(n) * state.meal;
    const sug = FOODS.filter(f => !inDish.has(f.id) && !['oil', 'spice', 'other'].includes(f.g) && f.n[n.id] > 0)
      .map(f => ({ f, gain: amount(f, n.id, f.srv) / target * 100 }))
      .sort((x, y) => y.gain - x.gain).slice(0, 3);
    return `<div class="gap-row"><div class="gap-n"><b>${n.name}</b><small>${T(`only ${fmtPct(a.cov[n.id].p)} of target`, `ലക്ഷ്യത്തിന്റെ ${fmtPct(a.cov[n.id].p)} മാത്രം`)}</small></div>
      <div class="gap-foods">${sug.map(x => `<button class="gap-food" data-gapadd="${x.f.id}" title="${T(`Add ${x.f.srv} g`, `${x.f.srv} ഗ്രാം ചേർക്കുക`)}">${thumb(x.f)}<span>${esc(x.f.name.split(' (')[0])} ${x.f.srv} ${G} <em>+${fmtPct(x.gain)}</em></span></button>`).join('')}</div></div>`;
  }).join('');

  el.innerHTML = `
    <div class="panel score-card">
      <div class="score-ring">
        <svg width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" fill="none" stroke="#eef2ea" stroke-width="13"/>
        <circle cx="75" cy="75" r="64" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - s / 100)}" style="transition:stroke-dashoffset .6s"/></svg>
        <div class="val"><div><b style="color:${color}">${s}</b><small>${T('Balance score', 'സന്തുലന സ്കോർ')}</small></div></div>
      </div>
      <div class="score-text">
        <h3 style="color:${color}">${label}</h3>
        <p>${desc} ${T(`Targets are set for <b>${mealLbl.toLowerCase()}</b> (${Math.round(state.meal * 100)}% of ${whoGen()} daily needs).`,
          `ലക്ഷ്യങ്ങൾ <b>${mealLbl}</b> എന്നതിനനുസരിച്ചാണ് (${whoGen()} ദിവസേന ആവശ്യത്തിന്റെ ${Math.round(state.meal * 100)}%).`)}</p>
        <div class="kpis">
          <div class="kpi"><b>${fmt(a.t.kcal)}</b><small>${T(`kcal of ~${fmt(kcalT)}`, `~${fmt(kcalT)} kcal-ൽ`)}</small></div>
          <div class="kpi"><b>${fmt(a.t.protein)} ${G}</b><small>${T('Protein', 'പ്രോട്ടീൻ')}</small></div>
          <div class="kpi"><b>${fmt(a.t.fiber)} ${G}</b><small>${T('Fibre', 'നാരുകൾ')}</small></div>
          <div class="kpi"><b>${a.groups.size}</b><small>${T('Food groups', 'ഭക്ഷ്യവിഭാഗങ്ങൾ')}</small></div>
        </div>
        <div class="split">
          <div class="split-bar"><i style="width:${a.split.c}%;background:#fab005"></i><i style="width:${a.split.p}%;background:#7c3aed"></i><i style="width:${a.split.f}%;background:#ff8787"></i></div>
          <div class="split-legend">
            <span style="--c:#fab005">${T('Carbs', 'അന്നജം')} ${Math.round(a.split.c)}% <em>(${T('ideal', 'ഉചിതം')} 50–60)</em></span>
            <span style="--c:#7c3aed">${T('Protein', 'പ്രോട്ടീൻ')} ${Math.round(a.split.p)}% <em>(${T('ideal', 'ഉചിതം')} 10–20)</em></span>
            <span style="--c:#ff8787">${T('Fat', 'കൊഴുപ്പ്')} ${Math.round(a.split.f)}% <em>(${T('ideal', 'ഉചിതം')} 20–30)</em></span>
          </div>
        </div>
      </div>
    </div>
    ${gaps.length ? `<div class="panel gaps" style="margin-top:16px"><h3>🧩 ${T('Fill the gaps', 'കുറവുകൾ നികത്താം')}</h3><p class="hint">${T('Lowest nutrients in this dish, with the best foods to add. Tap to add a typical serving.', 'ഈ വിഭവത്തിൽ ഏറ്റവും കുറവുള്ള പോഷകങ്ങളും ചേർക്കാൻ ഏറ്റവും നല്ല ഭക്ഷണങ്ങളും. സാധാരണ അളവ് ചേർക്കാൻ തൊടുക.')}</p>${gapHtml}</div>` : ''}
    ${tipsHtml(a)}
    ${sections}
    <p class="hint" style="margin-top:12px">${T(`Bars show how much of the <b>${Math.round(state.meal * 100)}%-of-day target</b> each nutrient reaches. Sodium is a limit. Water, biotin, chloride, molybdenum, chromium and fluoride are shown but not scored (limited data, or they come mostly from drinks and salt).`,
      `ഓരോ പോഷകവും <b>ദിവസത്തിന്റെ ${Math.round(state.meal * 100)}% ലക്ഷ്യത്തിന്റെ</b> എത്ര ഭാഗം എത്തിയെന്ന് ബാറുകൾ കാണിക്കുന്നു. സോഡിയം ഒരു പരിധിയാണ്. വെള്ളം, ബയോട്ടിൻ, ക്ലോറൈഡ്, മോളിബ്ഡിനം, ക്രോമിയം, ഫ്ലൂറൈഡ് എന്നിവ കാണിക്കുന്നുണ്ടെങ്കിലും സ്കോറിൽ ഉൾപ്പെടുത്തിയിട്ടില്ല (വിവരങ്ങൾ പരിമിതം, അല്ലെങ്കിൽ ഏറെയും പാനീയങ്ങളിൽ നിന്നും ഉപ്പിൽ നിന്നും ലഭിക്കുന്നു).`)}</p>`;
}

function tipsHtml(a) {
  const tips = [];
  const has = g => a.groups.has(g);
  const c = a.cov;
  if (c.na.p > 100) tips.push(['🧂', T(`Sodium is ${fmtPct(c.na.p)} of this meal's limit. Reduce salt, pickles or papadam.`, `സോഡിയം ഈ നേരത്തെ പരിധിയുടെ ${fmtPct(c.na.p)} ആണ്. ഉപ്പ്, അച്ചാർ, പപ്പടം കുറയ്ക്കുക.`)]);
  if (!has('veg') && !has('leafy') && !has('tuber')) tips.push(['🥬', T('No vegetables yet. Add a thoran, avial or a handful of greens (half your plate ideally).', 'പച്ചക്കറികൾ ഇല്ല. ഒരു തോരനോ അവിയലോ ഒരുപിടി ഇലക്കറിയോ ചേർക്കുക (പ്ലേറ്റിന്റെ പകുതി ഉത്തമം).')]);
  if (c.protein.p < 60) tips.push(['🫘', T('Protein is low. Add a pulse (cherupayar, kadala, parippu), fish, egg or curd.', 'പ്രോട്ടീൻ കുറവാണ്. പയർ (ചെറുപയർ, കടല, പരിപ്പ്), മീൻ, മുട്ട അല്ലെങ്കിൽ തൈര് ചേർക്കുക.')]);
  if (c.fe.p < 60 && c.vitC.p < 60) tips.push(['🍋', T('Iron and vitamin C are both low. Add greens plus lemon, amla or guava. Vitamin C boosts iron absorption.', 'ഇരുമ്പും വിറ്റാമിൻ C-യും കുറവാണ്. ഇലക്കറിയും ചെറുനാരങ്ങ, നെല്ലിക്ക അല്ലെങ്കിൽ പേരയ്ക്കയും ചേർക്കുക. വിറ്റാമിൻ C ഇരുമ്പിന്റെ ആഗിരണം കൂട്ടും.')]);
  else if (c.fe.p >= 50 && c.vitC.p < 40) tips.push(['🍋', T('Squeeze lemon or add a vitamin C fruit: it can triple the iron your body absorbs from this dish.', 'ചെറുനാരങ്ങ പിഴിയുകയോ വിറ്റാമിൻ C ഉള്ള പഴം ചേർക്കുകയോ ചെയ്യുക: ഈ വിഭവത്തിൽ നിന്ന് ശരീരം എടുക്കുന്ന ഇരുമ്പ് മൂന്നിരട്ടിയാകും.')]);
  if (c.b12.p < 30) tips.push(['🥚', T('Vitamin B12 is only found in animal foods. Add curd, milk, egg or fish.', 'വിറ്റാമിൻ B12 മൃഗജന്യ ഭക്ഷണങ്ങളിൽ മാത്രമേയുള്ളൂ. തൈര്, പാൽ, മുട്ട അല്ലെങ്കിൽ മീൻ ചേർക്കുക.')]);
  if (c.omega3.p < 40) tips.push(['🐟', T('Omega-3 is low. Mathi or ayala twice a week, or ground flaxseed for vegetarians.', 'ഒമേഗ-3 കുറവാണ്. ആഴ്ചയിൽ രണ്ടുതവണ മത്തിയോ അയലയോ; സസ്യാഹാരികൾക്ക് പൊടിച്ച ചെറുചണവിത്ത്.')]);
  if (c.vitD.p < 30) tips.push(['☀️', T('Vitamin D is hard to get from food. Get 15–30 min of midday sun on your arms.', 'വിറ്റാമിൻ D ഭക്ഷണത്തിൽ നിന്ന് ലഭിക്കാൻ പ്രയാസമാണ്. ദിവസവും 15–30 മിനിറ്റ് ഉച്ചവെയിൽ കൈകളിൽ ഏൽക്കട്ടെ.')]);
  if (a.split.f > 35) tips.push(['🫗', T(`Fat provides ${Math.round(a.split.f)}% of energy. Reduce oil or coconut a little.`, `ഊർജത്തിന്റെ ${Math.round(a.split.f)}% കൊഴുപ്പിൽ നിന്നാണ്. എണ്ണയോ തേങ്ങയോ അല്പം കുറയ്ക്കുക.`)]);
  if (state.dish.some(i => i.id === 'tea')) tips.push(['☕', T('Tea reduces iron absorption. Have it 1 hour before or after meals.', 'ചായ ഇരുമ്പിന്റെ ആഗിരണം കുറയ്ക്കും. ഭക്ഷണത്തിന് 1 മണിക്കൂർ മുമ്പോ ശേഷമോ കുടിക്കുക.')]);
  if (a.groups.size >= 5) tips.push(['🌈', T(`Great variety: ${a.groups.size} food groups. Diversity is the secret of a balanced diet.`, `മികച്ച വൈവിധ്യം: ${a.groups.size} ഭക്ഷ്യവിഭാഗങ്ങൾ. വൈവിധ്യമാണ് സമീകൃതാഹാരത്തിന്റെ രഹസ്യം.`)]);
  if (!tips.length) return '';
  return `<div class="panel panel-pad" style="margin-top:16px"><h3>🩺 ${T('Expert suggestions', 'വിദഗ്ധ നിർദ്ദേശങ്ങൾ')}</h3><p class="hint">${T('Personalised to this dish.', 'ഈ വിഭവത്തിനു മാത്രമായി.')}</p>
    <div class="tips">${tips.slice(0, 6).map(([e, t]) => `<div class="tip"><span class="emoji">${e}</span><span>${t}</span></div>`).join('')}</div></div>`;
}

function renderSuggest() {
  const inp = $('#addInput'), box = $('#suggest');
  const q = inp.value.trim().toLowerCase();
  if (!q) { box.hidden = true; return; }
  const list = FOODS.filter(f => matchesFood(f, q)).slice(0, 8);
  state.sugIdx = Math.min(state.sugIdx, Math.max(0, list.length - 1));
  box.hidden = false;
  box.innerHTML = list.length ? list.map((f, i) => `<button data-add="${f.id}" class="${i === state.sugIdx ? 'hl' : ''}">${thumb(f)}<span><b>${esc(f.name)}</b><small>${esc(f.local)} · ${T(`${f.srv} g serving`, `ഒരു നേരം ${f.srv} ഗ്രാം`)}</small></span></button>`).join('')
    : `<div class="dd-empty">${T(`No food found for “${esc(inp.value)}”`, `“${esc(inp.value)}” എന്ന ഭക്ഷണം കണ്ടെത്തിയില്ല`)}</div>`;
}
function addFromSearch(id) {
  addToDish(id, FOOD[id].srv, true);
  const inp = $('#addInput');
  inp.value = ''; $('#suggest').hidden = true; state.sugIdx = 0;
  renderIngList(); renderAnalysis();
  inp.focus();
}

/* ================================================================
   GUIDE
   ================================================================ */
function renderGuide() {
  const c = cat => NUTRIENTS.filter(n => n.cat === cat);
  app.innerHTML = `
    <div class="page-head"><div><h1>${T('How to use <span>NutriPlate</span>', '<span>NutriPlate</span> എങ്ങനെ ഉപയോഗിക്കാം')}</h1>
      <p>${T('A short, expert-backed guide to the nutrients, the numbers and building a balanced Kerala plate.', 'പോഷകങ്ങൾ, കണക്കുകൾ, സമീകൃതമായ ഒരു കേരള പ്ലേറ്റ് എന്നിവയെക്കുറിച്ചുള്ള ഒരു ചെറിയ വിദഗ്ധ സഹായി.')}</p></div></div>
    <div class="guide-grid">
      ${installCardHtml()}
      ${backupCardHtml()}
      ${seasonCalendarHtml()}
      <div class="panel guide-card">
        <h3>🔢 ${T('How many essential nutrients are there?', 'എത്ര അവശ്യ പോഷകങ്ങളുണ്ട്?')}</h3>
        <p>${T('Your estimate of <b>35</b> is right for practical purposes. Scientists usually list <b>about 40</b> when each of the 9 essential amino acids in protein is counted separately. This app groups them into <b>35 practical nutrients</b>:',
          'പ്രായോഗികമായി <b>35</b> എന്ന കണക്ക് ശരിയാണ്. പ്രോട്ടീനിലെ 9 അവശ്യ അമിനോ ആസിഡുകൾ ഓരോന്നും വെവ്വേറെ എണ്ണിയാൽ ശാസ്ത്രജ്ഞർ സാധാരണ <b>ഏകദേശം 40</b> എന്ന് പറയും. ഈ ആപ്പ് അവയെ <b>35 പ്രായോഗിക പോഷകങ്ങളായി</b> തിരിക്കുന്നു:')}</p>
        <table class="count-table">
          <tr><td>💊 ${T('Vitamins (A, D, E, K, C and 8 B-vitamins)', 'വിറ്റാമിനുകൾ (A, D, E, K, C, 8 B-വിറ്റാമിനുകൾ)')}</td><td>13</td></tr>
          <tr><td>🧠 ${T('Choline (vitamin-like)', 'കോളിൻ (വിറ്റാമിൻ പോലുള്ളത്)')}</td><td>1</td></tr>
          <tr><td>🪨 ${T('Minerals (6 major + 9 trace)', 'ധാതുക്കൾ (6 പ്രധാനം + 9 സൂക്ഷ്മം)')}</td><td>15</td></tr>
          <tr><td>⚡ ${T('Protein, carbohydrates, fibre', 'പ്രോട്ടീൻ, അന്നജം, നാരുകൾ')}</td><td>3</td></tr>
          <tr><td>🫒 ${T('Essential fats (omega-3, omega-6)', 'അവശ്യ കൊഴുപ്പുകൾ (ഒമേഗ-3, ഒമേഗ-6)')}</td><td>2</td></tr>
          <tr><td>💧 ${T('Water', 'വെള്ളം')}</td><td>1</td></tr>
          <tr class="total"><td>${T('Total', 'ആകെ')}</td><td>35</td></tr>
        </table>
        <p style="margin-top:12px">${T('Note that vitamins go beyond A to E. <b>Vitamin K</b> and the <b>B-complex</b> (B1, B2, B3, B5, B6, B7, B9, B12) are just as essential.',
          'വിറ്റാമിനുകൾ A മുതൽ E വരെ മാത്രമല്ല. <b>വിറ്റാമിൻ K</b>-യും <b>B-കോംപ്ലക്സും</b> (B1, B2, B3, B5, B6, B7, B9, B12) ഒരുപോലെ അത്യാവശ്യമാണ്.')}</p>
      </div>
      <div class="panel guide-card">
        <h3>📊 ${T('Reading the percentages', 'ശതമാനങ്ങൾ എങ്ങനെ വായിക്കാം')}</h3>
        <p>${T('Every % shows <b>how much of the daily requirement</b> one serving of the food provides. For example, <b>carrot 100 g = 84% Vitamin A</b>.',
          'ഓരോ %-ഉം ഒരു നേരത്തെ ഭക്ഷണം <b>ദിവസേനയുള്ള ആവശ്യത്തിന്റെ എത്ര ഭാഗം</b> നൽകുന്നുവെന്ന് കാണിക്കുന്നു. ഉദാഹരണം: <b>കാരറ്റ് 100 ഗ്രാം = 84% വിറ്റാമിൻ A</b>.')}</p>
        <ul>
          <li><span class="lvl high">${T('Excellent', 'മികച്ചത്')}</span> ${T('20% or more per serving', 'ഒരു നേരം 20%-ഓ അതിലധികമോ')}</li>
          <li><span class="lvl good">${T('Good', 'നല്ലത്')}</span> ${T('10–19% per serving', 'ഒരു നേരം 10–19%')}</li>
          <li><span class="lvl some">${T('Some', 'കുറച്ച്')}</span> ${T('5–9% per serving', 'ഒരു നേരം 5–9%')}</li>
        </ul>
        <p>${T("Over 100% is common for vitamins A, C and K in greens. That's fine from food. Tap the <b>profile button</b> at the top to set age, sex, activity and pregnancy; every % is recalculated from the ICMR-NIN 2020 allowances for that person.",
          'ഇലക്കറികളിൽ വിറ്റാമിൻ A, C, K എന്നിവ 100%-ൽ കൂടുന്നത് സാധാരണമാണ്; ഭക്ഷണത്തിൽ നിന്നായതിനാൽ പ്രശ്നമില്ല. പ്രായം, ലിംഗം, അധ്വാനം, ഗർഭാവസ്ഥ എന്നിവ സജ്ജമാക്കാൻ മുകളിലെ <b>പ്രൊഫൈൽ ബട്ടൺ</b> അമർത്തുക; ആ വ്യക്തിക്കുള്ള ICMR-NIN 2020 അളവുകൾ അനുസരിച്ച് എല്ലാ %-ഉം വീണ്ടും കണക്കാക്കും.')}</p>
        <p>${T("<b>Sodium</b> is the exception. It's a <i>limit</i>, so lower is better.", '<b>സോഡിയം</b> മാത്രം വ്യത്യസ്തമാണ്. അത് ഒരു <i>പരിധി</i> ആണ്, അതിനാൽ കുറയുന്നതാണ് നല്ലത്.')}</p>
      </div>
      <div class="panel guide-card">
        <h3>🍽️ ${T('The balanced Kerala plate (ICMR guideline)', 'സമീകൃതമായ കേരള പ്ലേറ്റ് (ICMR മാർഗ്ഗനിർദ്ദേശം)')}</h3>
        <div class="plate"><span style="width:45%;background:#40c057">${T('Vegetables, greens & fruits ½', 'പച്ചക്കറി, ഇലക്കറി, പഴങ്ങൾ ½')}</span><span style="width:27%;background:#f59f00">${T('Cereals & millets', 'ധാന്യങ്ങൾ')}</span><span style="width:17%;background:#e8590c">${T('Pulse / fish / egg', 'പയർ / മീൻ / മുട്ട')}</span><span style="width:11%;background:#4dabf7">${T('Curd', 'തൈര്')}</span></div>
        <ul>
          <li>${T('<b>Half the plate</b>: vegetables, greens (cheera, muringayila) and fruit', '<b>പ്ലേറ്റിന്റെ പകുതി</b>: പച്ചക്കറികൾ, ഇലക്കറികൾ (ചീര, മുരിങ്ങയില), പഴങ്ങൾ')}</li>
          <li>${T('<b>Cereals</b>: prefer matta rice, ragi, millets and whole wheat over maida', '<b>ധാന്യങ്ങൾ</b>: മൈദയെക്കാൾ മട്ട അരി, റാഗി, ചെറുധാന്യങ്ങൾ, ഗോതമ്പ്')}</li>
          <li>${T('<b>Protein</b> in every meal: pulses, mathi/ayala, egg or chicken', 'എല്ലാ നേരവും <b>പ്രോട്ടീൻ</b>: പയറുവർഗങ്ങൾ, മത്തി / അയല, മുട്ട അല്ലെങ്കിൽ കോഴിയിറച്ചി')}</li>
          <li>${T('<b>Curd or milk</b> daily for calcium and B12', 'കാൽസ്യത്തിനും B12-നും ദിവസവും <b>തൈരോ പാലോ</b>')}</li>
          <li>${T('<b>Oil</b> 20–30 g a day in total; mix coconut oil with others', '<b>എണ്ണ</b> ദിവസം ആകെ 20–30 ഗ്രാം; വെളിച്ചെണ്ണയോടൊപ്പം മറ്റ് എണ്ണകളും ഉപയോഗിക്കുക')}</li>
          <li>${T('<b>Salt</b> under 5 g a day; use iodised salt', '<b>ഉപ്പ്</b> ദിവസം 5 ഗ്രാമിൽ താഴെ; അയഡിൻ ഉപ്പ് ഉപയോഗിക്കുക')}</li>
        </ul>
      </div>
      <div class="panel guide-card">
        <h3>🚀 ${T('Four ways to use the app', 'ആപ്പ് ഉപയോഗിക്കാൻ നാല് വഴികൾ')}</h3>
        <ul>
          <li>${T('<b>🔬 Nutrient Explorer</b>: open a nutrient\'s dropdown to see foods ranked by how much they provide. Tap a food to see its "nutrient photo".', '<b>🔬 പോഷകങ്ങൾ</b>: ഒരു പോഷകത്തിന്റെ പട്ടിക തുറന്നാൽ അത് കൂടുതൽ നൽകുന്ന ഭക്ഷണങ്ങൾ ക്രമത്തിൽ കാണാം. ഭക്ഷണത്തിൽ തൊട്ടാൽ അതിന്റെ "പോഷക ചിത്രം" കാണാം.')}</li>
          <li>${T('<b>🧺 Food Library</b>: browse by group (fish, greens, millets…), search in Malayalam or English, sort by any nutrient.', '<b>🧺 ഭക്ഷണ ശേഖരം</b>: വിഭാഗമനുസരിച്ച് (മീൻ, ഇലക്കറി, ചെറുധാന്യങ്ങൾ…) കാണുക, മലയാളത്തിലോ ഇംഗ്ലീഷിലോ തിരയുക, ഏത് പോഷകമനുസരിച്ചും ക്രമീകരിക്കുക.')}</li>
          <li>${T('<b>🗓️ Weekly Planner</b>: enter age and favourite foods, press <b>Plan Balanced Diet</b>, and get a 7-day timetable that supplies every essential nutrient within the week.', '<b>🗓️ ആഴ്ചത്തെ പ്ലാനർ</b>: പ്രായവും ഇഷ്ടഭക്ഷണങ്ങളും നൽകി <b>സമീകൃതാഹാരം പ്ലാൻ ചെയ്യുക</b> അമർത്തുക; ആഴ്ചയ്ക്കുള്ളിൽ എല്ലാ അവശ്യ പോഷകങ്ങളും നൽകുന്ന 7 ദിവസത്തെ ടൈംടേബിൾ ലഭിക്കും.')}</li>
          <li>${T('<b>🍲 Dish Builder</b>: add ingredients with grams, get a <b>Balance Score</b>, full 35-nutrient coverage and suggestions to fill the gaps. Save your favourite dishes.', '<b>🍲 വിഭവം തയ്യാറാക്കാം</b>: ചേരുവകൾ ഗ്രാമിൽ ചേർക്കുക; <b>സന്തുലന സ്കോർ</b>, 35 പോഷകങ്ങളുടെ ലഭ്യത, കുറവുകൾ നികത്താനുള്ള നിർദ്ദേശങ്ങൾ എന്നിവ ലഭിക്കും. ഇഷ്ടവിഭവങ്ങൾ സേവ് ചെയ്യാം.')}</li>
        </ul>
        <div class="callout">💡 ${T('Tip: start from a template like <b>Puttu & Kadala</b>, then follow the “Fill the gaps” suggestions to make it complete.', 'ടിപ്പ്: <b>പുട്ടും കടലയും</b> പോലുള്ള ഒരു മാതൃകയിൽ തുടങ്ങി, “കുറവുകൾ നികത്താം” നിർദ്ദേശങ്ങൾ പിന്തുടർന്ന് അത് സമ്പൂർണ്ണമാക്കുക.')}</div>
      </div>
      <div class="panel guide-card">
        <h3>🧪 ${T('Expert cooking tips to keep nutrients', 'പോഷകങ്ങൾ നഷ്ടപ്പെടാതെ പാചകം ചെയ്യാൻ')}</h3>
        <ul>
          <li>${T('Vitamin C and folate are destroyed by long boiling. Steam, or cook greens briefly (thoran style).', 'ഏറെനേരം തിളപ്പിച്ചാൽ വിറ്റാമിൻ C-യും ഫോളേറ്റും നശിക്കും. ആവിയിൽ വേവിക്കുക, അല്ലെങ്കിൽ ഇലക്കറികൾ കുറച്ചുനേരം മാത്രം (തോരൻ പോലെ) പാകം ചെയ്യുക.')}</li>
          <li>${T("Don't throw away rice water (kanji vellam) or vegetable cooking water; they hold B-vitamins and minerals.", 'കഞ്ഞിവെള്ളവും പച്ചക്കറി വേവിച്ച വെള്ളവും കളയരുത്; അവയിൽ B-വിറ്റാമിനുകളും ധാതുക്കളുമുണ്ട്.')}</li>
          <li>${T('Add a little fat to carrots, pumpkin and greens, and the body absorbs far more vitamin A.', 'കാരറ്റ്, മത്തങ്ങ, ഇലക്കറികൾ എന്നിവയിൽ അല്പം കൊഴുപ്പ് ചേർത്താൽ ശരീരം വളരെ കൂടുതൽ വിറ്റാമിൻ A ആഗിരണം ചെയ്യും.')}</li>
          <li>${T('Soak, sprout or ferment pulses and grains (idli, dosa, sprouted cherupayar) to unlock iron and zinc.', 'പയറും ധാന്യങ്ങളും കുതിർക്കുകയോ മുളപ്പിക്കുകയോ പുളിപ്പിക്കുകയോ (ഇഡ്ഡലി, ദോശ, മുളപ്പിച്ച ചെറുപയർ) ചെയ്താൽ ഇരുമ്പും സിങ്കും എളുപ്പം ലഭിക്കും.')}</li>
          <li>${T('Pair turmeric with black pepper; it greatly increases curcumin absorption.', 'മഞ്ഞളിനൊപ്പം കുരുമുളക് ചേർക്കുക; കുർക്കുമിന്റെ ആഗിരണം ഏറെ കൂടും.')}</li>
        </ul>
      </div>
      <div class="panel guide-card">
        <h3>📚 ${T('Data sources & limits', 'വിവര സ്രോതസ്സുകളും പരിമിതികളും')}</h3>
        <ul>
          <li>${T('Food composition: <b>Indian Food Composition Tables (IFCT 2017, ICMR-NIN)</b> and <b>USDA FoodData Central</b>.', 'ഭക്ഷ്യഘടന: <b>Indian Food Composition Tables (IFCT 2017, ICMR-NIN)</b>, <b>USDA FoodData Central</b>.')}</li>
          <li>${T('Daily requirements: <b>ICMR-NIN Nutrient Requirements 2020</b>; NIH values for nutrients ICMR does not cover.', 'ദൈനംദിന ആവശ്യങ്ങൾ: <b>ICMR-NIN Nutrient Requirements 2020</b>; ICMR നൽകാത്ത പോഷകങ്ങൾക്ക് NIH മൂല്യങ്ങൾ.')}</li>
          <li>${T('Values are per raw edible weight. Natural variation by variety, soil and cooking can be ±20% or more.', 'മൂല്യങ്ങൾ പാകം ചെയ്യാത്ത, ഭക്ഷ്യയോഗ്യമായ തൂക്കത്തിനാണ്. ഇനം, മണ്ണ്, പാചകം എന്നിവ അനുസരിച്ച് ±20%-ഓ അതിലധികമോ വ്യത്യാസം വരാം.')}</li>
          <li>${T('“—” or “no data” means not measured, not zero. Biotin, chloride, iodine, molybdenum, chromium and fluoride are rarely measured.', '“—” അല്ലെങ്കിൽ “വിവരമില്ല” എന്നാൽ അളന്നിട്ടില്ല എന്നാണ്, പൂജ്യം എന്നല്ല. ബയോട്ടിൻ, ക്ലോറൈഡ്, അയഡിൻ, മോളിബ്ഡിനം, ക്രോമിയം, ഫ്ലൂറൈഡ് എന്നിവ അപൂർവമായേ അളക്കാറുള്ളൂ.')}</li>
        </ul>
        <p style="font-size:13px;color:var(--muted)">${T('This is an educational planning tool, not medical advice. People who are pregnant, have diabetes, kidney disease or other conditions, and children, have different needs. Please consult a registered dietitian.',
          'ഇത് ഒരു പഠന-ആസൂത്രണ സഹായി മാത്രമാണ്, വൈദ്യോപദേശമല്ല. ഗർഭിണികൾ, പ്രമേഹം, വൃക്കരോഗം തുടങ്ങിയ അവസ്ഥകളുള്ളവർ, കുട്ടികൾ എന്നിവർക്ക് ആവശ്യങ്ങൾ വ്യത്യസ്തമാണ്. ദയവായി ഒരു രജിസ്റ്റേർഡ് ഡയറ്റീഷ്യനെ സമീപിക്കുക.')}</p>
      </div>
    </div>
    <h2 style="margin:30px 0 12px;font-size:20px">${T('All 35 nutrients at a glance', '35 പോഷകങ്ങളും ഒറ്റനോട്ടത്തിൽ')}</h2>
    <div class="guide-grid">${CAT_ORDER.map(cat => `<div class="panel guide-card" style="${catVars(cat)}">
      <h3 style="color:var(--c)">${CATEGORIES[cat].icon} ${CATEGORIES[cat].name} (${c(cat).length})</h3>
      <table class="count-table">${c(cat).map(n => `<tr data-goto="${n.id}" style="cursor:pointer"><td><b>${n.name}</b> <small style="color:var(--muted)">${esc(n.alt)}</small></td><td>${fmt(rda(n))} ${n.unit}</td></tr>`).join('')}</table>
    </div>`).join('')}</div>`;
}

/* ================================================================
   NAVIGATION
   ================================================================ */
function setTab(tab) {
  state.tab = tab;
  store.set('np_tab', tab);
  closeModal();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function gotoNutrient(nid) {
  closeModal();
  state.tab = 'explorer'; store.set('np_tab', 'explorer');
  state.cat = 'all'; state.nq = ''; state.open = nid; state.dd.q = ''; state.dd.group = 'all';
  render();
  requestAnimationFrame(() => $(`#card-${nid}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}

/* ================================================================
   EVENTS
   ================================================================ */
document.addEventListener('click', e => {
  const t = e.target;
  const el = sel => t.closest(sel);
  let x;

  if ((x = el('[data-tab]'))) { e.preventDefault(); $('#toast').hidden = true; return setTab(x.dataset.tab); }
  // modal
  if (t.id === 'modal') return closeModal();
  if (el('[data-act="close"]')) return closeModal();
  if ((x = el('[data-q]'))) { state.modal.g = +x.dataset.q; const r = $('#mRange'); if (+r.max < state.modal.g) r.max = state.modal.g; return updateModal(); }
  if ((x = el('[data-mtab]'))) { state.modal.tab = x.dataset.mtab; return updateModal(); }
  if (el('[data-act="add-dish"]')) {
    addToDish(state.modal.id, state.modal.g); closeModal();
    if (state.tab === 'dish') renderDish();
    return;
  }
  if ((x = el('[data-goto]'))) return gotoNutrient(x.dataset.goto);

  // explorer
  if ((x = el('[data-cat]'))) { state.cat = x.dataset.cat; state.open = null; return renderExplorer(); }
  if ((x = el('[data-act="toggle"]'))) {
    const id = x.dataset.nid;
    state.open = state.open === id ? null : id;
    state.dd.q = ''; state.dd.group = 'all';
    renderSections();
    if (state.open) requestAnimationFrame(() => $(`#card-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    return;
  }
  if ((x = el('[data-dd-mode]'))) {
    state.dd.mode = x.dataset.ddMode;
    x.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === x));
    return refreshDDList();
  }

  // library
  if ((x = el('[data-grp]'))) { state.lib.group = x.dataset.grp; return renderLibrary(); }

  // dish
  if ((x = el('[data-add]'))) return addFromSearch(x.dataset.add);
  if ((x = el('[data-remove]'))) { state.dish.splice(+x.dataset.remove, 1); saveDish(); updateDishCount(); renderIngList(); return renderAnalysis(); }
  if (el('[data-act="clear"]')) {
    if (!state.dish.length) return;
    state.dish = []; saveDish(); updateDishCount(); renderIngList(); renderAnalysis();
    return toast(T('Dish cleared', 'വിഭവം മായ്ച്ചു'));
  }
  if (el('[data-act="save"]')) {
    if (!state.dish.length) return toast(T('Add some ingredients first', 'ആദ്യം കുറച്ച് ചേരുവകൾ ചേർക്കുക'));
    const name = state.dishName.trim() || T('My dish', 'എന്റെ വിഭവം');
    const i = state.saved.findIndex(s => s.name === name);
    const rec = { name, items: state.dish.map(d => ({ ...d })), meal: state.meal };
    if (i >= 0) state.saved[i] = rec; else state.saved.unshift(rec);
    store.set('np_saved', state.saved); renderSaved();
    return toast(`💾 ${T(`Saved “${esc(name)}”`, `“${esc(name)}” സേവ് ചെയ്തു`)}`);
  }
  if ((x = el('[data-load]'))) {
    const s = state.saved[+x.dataset.load];
    state.dish = s.items.filter(d => FOOD[d.id]).map(d => ({ ...d })); state.dishName = s.name; state.meal = s.meal ?? 0.33;
    saveDish(); return renderDish();
  }
  if ((x = el('[data-delsaved]'))) { state.saved.splice(+x.dataset.delsaved, 1); store.set('np_saved', state.saved); return renderSaved(); }
  if ((x = el('[data-preset]'))) {
    const p = PRESETS.find(p => p.id === x.dataset.preset);
    state.dish = p.items.map(([id, g]) => ({ id, g })); state.dishName = p.name;
    if (p.meal !== 'Side dish') state.meal = 0.33;
    saveDish(); updateDishCount();
    if (state.tab !== 'dish') return setTab('dish');
    renderDish();
    return toast(`${p.emoji} ${T(`Loaded “${p.name}”. Adjust the grams to match your recipe.`, `“${p.name}” എടുത്തു. നിങ്ങളുടെ പാചകത്തിനനുസരിച്ച് ഗ്രാം മാറ്റുക.`)}`);
  }
  if ((x = el('[data-meal]'))) { state.meal = +x.dataset.meal; saveDish(); document.querySelectorAll('[data-meal]').forEach(b => b.classList.toggle('active', b === x)); return renderAnalysis(); }
  if ((x = el('[data-gapadd]'))) {
    const f = FOOD[x.dataset.gapadd];
    addToDish(f.id, f.srv, true); renderIngList(); renderAnalysis();
    return toast(`${f.emoji} ${T(`Added ${esc(f.name)}`, `${esc(f.name)} ചേർത്തു`)}`);
  }

  // any food → detail
  if ((x = el('[data-food]'))) return openFood(x.dataset.food, x.dataset.g);

  // click outside suggestions closes them
  if (!el('.add-box') && $('#suggest')) $('#suggest').hidden = true;
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'nSearch') { state.nq = t.value; state.open = null; return renderSections(); }
  if (t.dataset.dd === 'q') { state.dd.q = t.value; return refreshDDList(); }
  if (t.id === 'libSearch') { state.lib.q = t.value; return renderLibGrid(); }
  if (t.id === 'mG' || t.id === 'mRange') {
    const g = Math.max(1, Math.min(1000, Math.round(+t.value || 1)));
    state.modal.g = g;
    if (t.id === 'mG' && +$('#mRange').max < g) $('#mRange').max = g;
    return updateModal(t.id);
  }
  if (t.id === 'addInput') { state.sugIdx = 0; return renderSuggest(); }
  if (t.dataset.ing != null) {
    const i = +t.dataset.ing, g = Math.max(0, +t.value || 0);
    state.dish[i].g = g; saveDish();
    const k = $(`#ingK-${i}`); const f = FOOD[state.dish[i].id];
    if (k) k.textContent = `${fmt(f.n.kcal * g / 100)} kcal · ${f.local}`;
    return renderAnalysis();
  }
  if (t.id === 'dishName') { state.dishName = t.value; saveDish(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.dd === 'group') { state.dd.group = t.value; return refreshDDList(); }
  if (t.id === 'libSort') { state.lib.sort = t.value; return renderLibGrid(); }
  if (t.dataset.ing != null) renderIngList();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (state.modal) return closeModal();
    if ($('#suggest') && !$('#suggest').hidden) { $('#suggest').hidden = true; return; }
  }
  if (e.target.id === 'addInput') {
    const items = [...document.querySelectorAll('#suggest [data-add]')];
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      state.sugIdx = (state.sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((b, i) => b.classList.toggle('hl', i === state.sugIdx));
      items[state.sugIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); addFromSearch(items[state.sugIdx].dataset.add); }
  }
});

/* ---------- Boot ---------- */
if (!['explorer', 'library', 'dish', 'planner', 'goals', 'today', 'health', 'guide'].includes(state.tab)) state.tab = 'explorer';
state.R = computeRDA(state.person);
render();
