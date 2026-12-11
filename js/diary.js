/* ================================================================
   NutriPlate Kerala: Daily food diary ("Today" tab)
   Tick the planned meals you ate, swap a meal for what you really ate,
   add extra foods and water. The app shows today's intake against the
   day's needs, what is still missing, and what to eat next.
   Stored in localStorage 'np_diary': { [personId]: { 'YYYY-MM-DD': day } }
   day = { m: { B|L|S|D: entry }, x: [{id,g}], w: glasses }
   entry = { st: 'ate'|'other'|'skip', amt, rid, items: [{id,g}] }
   ================================================================ */
'use strict';

const PORTIONS = [0.5, 0.75, 1, 1.5, 2];
const PORTION_LABEL = { 0.5: '½', 0.75: '¾', 1: '1', 1.5: '1½', 2: '2' };
const diary = { date: null, q: {}, sugIdx: 0, open: null };

const isoDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); };
const todayIso = () => isoDate(new Date());
const planDayIdx = s => (parseDate(s).getDay() + 6) % 7;   // Monday = 0
const diaryPid = () => (typeof activeMemberId === 'function' ? activeMemberId() : 'me');

function diaryAll() { return store.get('np_diary', {}); }
function diaryDay(date, pid = diaryPid()) {
  const all = diaryAll();
  return all[pid]?.[date] || { m: {}, x: [], w: 0 };
}
function saveDiaryDay(date, day, pid = diaryPid()) {
  const all = diaryAll();
  all[pid] = all[pid] || {};
  const empty = !Object.keys(day.m).length && !day.x.length && !day.w;
  if (empty) delete all[pid][date]; else all[pid][date] = day;
  store.set('np_diary', all);
}

/** The planned dish for a date and meal (from the saved weekly plan) */
function plannedSlot(date, mk) {
  const plan = state.plan;
  if (!plan) return null;
  return plan.days[planDayIdx(date)]?.[mk] || null;
}
function plannedItems(date, mk) {
  const s = plannedSlot(date, mk);
  return s ? slotItems(s, state.plan.prefs).map(i => ({ id: i.id, g: i.g })) : [];
}

/** A recipe portion sized for this person and meal */
function recipePortion(rid, mk, onlyAllowed = false) {
  const r = RECIPE[rid];
  const share = MEAL_BY_K[mk]?.share || 0.25;
  const base = r.items.reduce((s, [id, g]) => s + (FOOD[id]?.n.kcal || 0) * g / 100, 0) || 1;
  const scale = clamp(Math.round(state.R.kcal * share / base * 20) / 20, 0.4, 2.2);
  return r.items.filter(([id]) => !onlyAllowed || foodAllowed(id, state.prefs)).map(([id, g]) => ({ id, g: Math.max(1, Math.round(g * scale)) }));
}

/** Everything eaten on a day, as a nutrient total */
function dayIntake(day, plan = state.plan) {
  const v = zeroVec();
  let any = false;
  Object.values(day.m).forEach(e => { if (e.st !== 'skip') { any = true; e.items.forEach(i => addFood(v, i.id, i.g)); } });
  day.x.forEach(i => { any = true; addFood(v, i.id, i.g); });
  if (any) addFood(v, 'salt', plan?.salt || saltPerDay(state.person.age));
  return { v, any };
}

function dayScore(day) {
  const { R } = planTargets(state.person, state.prefs);
  const req = goalReq(state.prefs);
  const { v, any } = dayIntake(day);
  if (!any) return null;
  return req.filter(id => v[id] >= R[id] * 0.8).length / req.length;
}

/* ---------------- Suggestions ---------------- */
function nextMealKey(day) {
  const order = ['B', 'L', 'S', 'D'];
  const h = new Date().getHours();
  const byClock = h < 10 ? 0 : h < 15 ? 1 : h < 18 ? 2 : 3;
  for (let i = diary.date === todayIso() ? byClock : 0; i < order.length; i++) if (!day.m[order[i]]) return order[i];
  return order.find(k => !day.m[k]) || null;
}

function suggestForMeal(mk, remaining, R, MAX, eaten) {
  const share = MEAL_BY_K[mk].share;
  const req = goalReq(state.prefs);
  const planned = plannedSlot(diary.date, mk)?.rid;
  const score = r => {
    const items = recipePortion(r.id, mk, true);
    const v = zeroVec(); items.forEach(i => addFood(v, i.id, i.g));
    let s = 0;
    for (const id of req) if (remaining[id] > 0) s += Math.min(v[id], remaining[id]) / R[id];
    for (const k in MAX) if (v[k] > 0 && eaten[k] + v[k] > MAX[k]) s -= 3 * (eaten[k] + v[k] - MAX[k]) / MAX[k];
    if (v.kcal > R.kcal * share * 1.4) s -= 0.5;
    if (r.id === planned) s += 0.15;
    return { r, s, items, kcal: v.kcal };
  };
  return RECIPES.filter(r => r.meals.includes(mk) && recipeAllowed(r, state.prefs))
    .map(score).sort((a, b) => b.s - a.s).slice(0, 3);
}

function topUpFoods(gaps, MAX) {
  const fits = f => Object.entries(MAX).every(([k, v]) => !(f.n[k] > 0) || f.n[k] * f.srv / 100 <= v * 0.15);
  const seen = new Set(), out = [];
  for (const id of gaps) {
    const f = FOODS.filter(f => foodAllowed(f.id, state.prefs) && fits(f) && !['oil', 'spice', 'other'].includes(f.g) && f.n[id] > 0 && !seen.has(f.id))
      .sort((a, b) => b.n[id] * b.srv - a.n[id] * a.srv)[0];
    if (f) { seen.add(f.id); out.push([f, id]); }
  }
  return out;
}

/* ---------------- Rendering ---------------- */
function renderToday() {
  if (!diary.date) diary.date = todayIso();
  const date = diary.date, day = diaryDay(date);
  const isToday = date === todayIso();
  const d = parseDate(date);
  const dateLabel = d.toLocaleDateString(ML_ON ? 'ml-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const p = state.person;
  app.innerHTML = `
    <div class="page-head"><div>
      <h1>${T('My <span>food diary</span>', 'എന്റെ <span>ഭക്ഷണ ഡയറി</span>')}</h1>
      <p>${T(`Tick what ${p.name ? esc(p.name) : 'you'} actually ate. Swap a meal if it was different. The app shows what is still missing today and what to eat next.`,
        `${p.name ? esc(p.name) + ' ' : ''}ശരിക്കും കഴിച്ചത് അടയാളപ്പെടുത്തുക. വ്യത്യസ്തമായ ഭക്ഷണമാണെങ്കിൽ മാറ്റുക. ഇന്ന് ഇനിയും എന്താണ് കുറവെന്നും അടുത്തതായി എന്ത് കഴിക്കണമെന്നും ആപ്പ് കാണിക്കും.`)}</p>
    </div>${typeof memberSwitchHtml === 'function' ? memberSwitchHtml() : ''}</div>
    <div class="dy-datebar panel">
      <button class="icon-btn up" data-dy-day="-1" title="${T('Previous day', 'മുമ്പത്തെ ദിവസം')}">◀</button>
      <div class="dy-date"><b>${isToday ? T('Today', 'ഇന്ന്') + ' · ' : ''}${esc(dateLabel)}</b>
        <small>${state.plan ? T(`Plan: ${DAYS[planDayIdx(date)]}`, `പ്ലാൻ: ${DAYS[planDayIdx(date)]}`) : T('No weekly plan yet', 'ആഴ്ചത്തെ പ്ലാൻ ഇല്ല')}</small></div>
      <button class="icon-btn up" data-dy-day="1" ${isToday ? 'disabled' : ''} title="${T('Next day', 'അടുത്ത ദിവസം')}">▶</button>
      ${isToday ? '' : `<button class="btn btn-ghost btn-sm" data-dy-day="0">${T('Back to today', 'ഇന്നത്തേക്ക്')}</button>`}
    </div>
    ${state.plan ? '' : `<div class="callout" style="margin-bottom:14px">🗓️ ${T('Make a weekly plan first and each day\'s meals will appear here ready to tick. You can still log what you eat below.', 'ആദ്യം ഒരു ആഴ്ചത്തെ പ്ലാൻ ഉണ്ടാക്കിയാൽ ഓരോ ദിവസത്തെയും ഭക്ഷണം ഇവിടെ അടയാളപ്പെടുത്താൻ തയ്യാറായി കാണാം. എന്നാലും താഴെ കഴിച്ചത് ചേർക്കാം.')} <button class="link-btn" data-tab="planner">${T('Open the planner →', 'പ്ലാനർ തുറക്കുക →')}</button></div>`}
    <div class="dy-layout">
      <div class="dy-left">
        ${PLAN_MEALS.map(m => mealCardHtml(m, day)).join('')}
        ${extrasCardHtml(day)}
        ${waterCardHtml(day)}
        ${typeof remindersCardHtml === 'function' ? remindersCardHtml() : ''}
      </div>
      <div class="dy-right" id="dyRight"></div>
    </div>`;
  renderTodayRight();
}

function mealCardHtml(m, day) {
  const e = day.m[m.k];
  const slot = plannedSlot(diary.date, m.k);
  const pr = slot ? RECIPE[slot.rid] : null;
  const st = e?.st;
  const kcal = e && st !== 'skip' ? e.items.reduce((s, i) => s + FOOD[i.id].n.kcal * i.g / 100, 0) : 0;
  const shown = e?.rid ? RECIPE[e.rid] : st === 'ate' ? pr : null;
  const statusTag = st === 'ate' ? `<span class="dy-st ok">✓ ${T('Ate as planned', 'പ്ലാൻ പോലെ കഴിച്ചു')}${e.amt !== 1 ? ` ×${PORTION_LABEL[e.amt]}` : ''}</span>`
    : st === 'other' ? `<span class="dy-st swap">✎ ${T('Ate something else', 'മറ്റൊന്ന് കഴിച്ചു')}</span>`
    : st === 'skip' ? `<span class="dy-st skip">✕ ${T('Skipped', 'ഒഴിവാക്കി')}</span>` : '';
  const head = `<div class="dy-mhead"><span class="emoji dy-micon">${m.icon}</span><div><b>${m.name}</b>${statusTag}</div>${kcal ? `<span class="dy-kcal">${fmt(kcal)} kcal</span>` : ''}</div>`;
  let body = '';
  if (!e) {
    body = `${pr ? `<div class="dy-plan"><span class="emoji">${pr.emoji}</span><span><small>${T('Planned', 'പ്ലാൻ')}</small><b>${esc(pr.name)}</b></span></div>` : ''}
      <div class="dy-actions">
        ${pr ? `<button class="btn btn-primary btn-sm" data-dy-ate="${m.k}">✓ ${T('Ate it', 'കഴിച്ചു')}</button>` : ''}
        <button class="btn btn-ghost btn-sm" data-dy-other="${m.k}">✎ ${pr ? T('Ate something else', 'മറ്റൊന്ന് കഴിച്ചു') : T('Add what I ate', 'കഴിച്ചത് ചേർക്കുക')}</button>
        <button class="btn btn-ghost btn-sm" data-dy-skip="${m.k}">✕ ${T('Skipped', 'ഒഴിവാക്കി')}</button>
      </div>`;
  } else if (st === 'ate') {
    body = `<div class="dy-plan"><span class="emoji">${pr?.emoji || '🍽️'}</span><span><b>${esc(pr?.name || '')}</b></span></div>
      <div class="dy-row"><small>${T('How much?', 'എത്ര?')}</small><div class="seg">${PORTIONS.map(a => `<button data-dy-amt="${m.k},${a}" class="${e.amt === a ? 'active' : ''}">${PORTION_LABEL[a]}</button>`).join('')}</div>
      <button class="link-btn" data-dy-undo="${m.k}">${T('Undo', 'തിരുത്തുക')}</button></div>`;
  } else if (st === 'other') {
    const rows = e.items.map((i, n) => itemRowHtml(i, `${m.k},${n}`)).join('');
    body = `${shown ? `<div class="dy-plan"><span class="emoji">${shown.emoji}</span><span><b>${esc(shown.name)}</b></span></div>
      <div class="dy-row"><small>${T('How much?', 'എത്ര?')}</small><div class="seg">${PORTIONS.map(a => `<button data-dy-oamt="${m.k},${a}" class="${(e.amt || 1) === a ? 'active' : ''}">${PORTION_LABEL[a]}</button>`).join('')}</div></div>
      <details class="dy-det" ${diary.open === m.k ? 'open' : ''} data-dy-det="${m.k}"><summary>${T(`${e.items.length} ingredients · adjust grams`, `${e.items.length} ചേരുവകൾ · ഗ്രാം മാറ്റാം`)}</summary><div class="dy-items">${rows}</div></details>`
      : `<div class="dy-items">${rows || `<small class="hint">${T('Search a dish or food below.', 'താഴെ ഒരു വിഭവമോ ഭക്ഷണമോ തിരയുക.')}</small>`}</div>`}
      ${searchBoxHtml(m.k)}
      <button class="link-btn" data-dy-undo="${m.k}">${T('Undo', 'തിരുത്തുക')}</button>`;
  } else {
    body = `<button class="link-btn" data-dy-undo="${m.k}">${T('Undo', 'തിരുത്തുക')}</button>`;
  }
  return `<div class="panel dy-meal ${st || ''}">${head}${body}</div>`;
}

function itemRowHtml(i, key) {
  const f = FOOD[i.id];
  return `<div class="dy-item">${thumb(f)}<span class="dy-iname"><b>${esc(f.name)}</b><small>${esc(f.local)}</small></span>
    <span class="g-input"><input type="number" min="1" max="2000" value="${i.g}" data-dy-g="${key}"><span>${G}</span></span>
    <button class="icon-btn" data-dy-del="${key}" title="${T('Remove', 'നീക്കുക')}">✕</button></div>`;
}

function searchBoxHtml(target) {
  return `<div class="dy-search add-box"><input data-dy-q="${target}" placeholder="${T('Search: puttu, fish curry, banana, tea…', 'തിരയുക: പുട്ട്, മീൻകറി, പഴം, ചായ…')}" value="${esc(diary.q[target] || '')}" autocomplete="off">
    <div class="suggest dy-sugg" data-dy-sugg="${target}" hidden></div></div>`;
}

function extrasCardHtml(day) {
  const kcal = day.x.reduce((s, i) => s + FOOD[i.id].n.kcal * i.g / 100, 0);
  return `<div class="panel dy-meal">
    <div class="dy-mhead"><span class="emoji dy-micon">🍌</span><div><b>${T('Other foods & drinks', 'മറ്റു ഭക്ഷണങ്ങളും പാനീയങ്ങളും')}</b><small class="hint" style="display:block;margin:0">${T('Tea, fruit, biscuits, anything extra', 'ചായ, പഴം, ബിസ്കറ്റ്, അധികമായി കഴിച്ചതെന്തും')}</small></div>${kcal ? `<span class="dy-kcal">${fmt(kcal)} kcal</span>` : ''}</div>
    <div class="dy-items">${day.x.map((i, n) => itemRowHtml(i, `X,${n}`)).join('')}</div>
    ${searchBoxHtml('X')}
  </div>`;
}

function waterCardHtml(day) {
  const goal = goalOf(state.prefs);
  const target = Math.round(state.R.water * 0.8 / 250);
  return `<div class="panel dy-meal dy-water">
    <div class="dy-mhead"><span class="emoji dy-micon">💧</span><div><b>${T('Water', 'വെള്ളം')}</b>
      <small class="hint" style="display:block;margin:0">${goal?.fluidByDoctor ? T('Drink only what your doctor advises', 'ഡോക്ടർ പറയുന്ന അളവിൽ മാത്രം') : T(`Aim for about ${target} glasses`, `ഏകദേശം ${target} ഗ്ലാസ് ലക്ഷ്യമിടുക`)}</small></div>
      <div class="dy-wctl"><button class="icon-btn up" data-dy-water="-1">−</button><b>${day.w}</b><button class="icon-btn up" data-dy-water="1">+</button></div></div>
    <div class="dy-glasses">${Array.from({ length: Math.max(target, day.w) }, (_, i) => `<span class="${i < day.w ? 'on' : ''}">🥛</span>`).join('')}</div>
  </div>`;
}

function renderTodayRight() {
  const el = $('#dyRight'); if (!el) return;
  const day = diaryDay(diary.date);
  const { R, MAX } = planTargets(state.person, state.prefs);
  const req = goalReq(state.prefs);
  const { v, any } = dayIntake(day);
  const C = 2 * Math.PI * 54;
  const met = req.filter(id => v[id] >= R[id] * 0.8);
  const ratio = any ? met.length / req.length : 0;
  const color = ratio >= 0.85 ? '#16a34a' : ratio >= 0.6 ? '#65a30d' : '#f59f00';
  const logged = Object.keys(day.m).length;
  const remaining = {}; for (const id of [...req, 'kcal']) remaining[id] = Math.max(0, R[id] - v[id]);
  const gaps = req.filter(id => v[id] < R[id] * 0.8).sort((a, b) => v[a] / R[a] - v[b] / R[b]);
  const over = Object.entries(MAX).filter(([k, lim]) => v[k] > lim * 1.02);
  const na = v.na, naLim = R.na;
  const mk = nextMealKey(day);
  const sugg = mk ? suggestForMeal(mk, remaining, R, MAX, v) : [];
  const tops = topUpFoods(gaps.slice(0, 4), MAX);
  const bar = (id, label, unit) => {
    const p = R[id] ? v[id] / R[id] * 100 : 0;
    const cls = p >= 80 ? 'ok' : p >= 50 ? 'mid' : 'low';
    return `<div class="cov ${cls}"><span class="nm">${label} <small>${fmt(v[id])} / ${fmt(R[id])} ${unit}</small></span><span class="pv">${fmtPct(p)}</span><span class="bar"><i style="width:${Math.min(p, 100)}%"></i></span></div>`;
  };
  el.innerHTML = `
    <div class="panel pl-summary dy-sum">
      <div class="score-ring" style="width:120px;height:120px">
        <svg width="120" height="120" viewBox="0 0 130 130"><circle cx="65" cy="65" r="54" fill="none" stroke="#eef2ea" stroke-width="12"/>
        <circle cx="65" cy="65" r="54" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - ratio)}" transform="rotate(-90 65 65)"/></svg>
        <div class="val"><div><b style="color:${color};font-size:26px">${met.length}/${req.length}</b><small>${T('on track', 'ലഭിച്ചു')}</small></div></div>
      </div>
      <div class="pl-sum-text">
        <h2>${diary.date === todayIso() ? T('Today so far', 'ഇന്ന് ഇതുവരെ') : T('That day', 'ആ ദിവസം')}</h2>
        <p>${T(`${logged} of 4 meals logged · nutrients count as on track at 80% of the day's need`, `4-ൽ ${logged} നേരം രേഖപ്പെടുത്തി · ദിവസ ആവശ്യത്തിന്റെ 80% എത്തിയാൽ ലഭിച്ചതായി കണക്കാക്കുന്നു`)}</p>
        <div class="dy-bars">${bar('kcal', T('Energy', 'ഊർജം'), 'kcal')}${bar('protein', N.protein.name, 'g')}${bar('fiber', N.fiber.name, 'g')}</div>
      </div>
    </div>
    ${over.length || (any && na > naLim * 1.1) ? `<div class="panel panel-pad dy-warn">${over.map(([k, lim]) => `<div class="tip"><span class="emoji">⚠️</span><span>${T(`<b>${esc(N[k].name)}</b> is over today's limit: ${fmt(v[k])} of ${fmt(lim)} ${N[k].unit}. Choose low-${esc(N[k].name.toLowerCase())} foods for the rest of the day.`, `<b>${esc(N[k].name)}</b> ഇന്നത്തെ പരിധി കടന്നു: ${fmt(lim)}-ൽ ${fmt(v[k])} ${N[k].unit}. ഇന്ന് ബാക്കി ഇത് കുറഞ്ഞ ഭക്ഷണങ്ങൾ തിരഞ്ഞെടുക്കുക.`)}</span></div>`).join('')}
      ${any && na > naLim * 1.1 ? `<div class="tip"><span class="emoji">🧂</span><span>${T(`Salt is high today (sodium ${fmtPct(na / naLim * 100)} of the limit). Skip pickles, papadam and salty snacks.`, `ഇന്ന് ഉപ്പ് കൂടുതലാണ് (സോഡിയം പരിധിയുടെ ${fmtPct(na / naLim * 100)}). അച്ചാർ, പപ്പടം, ഉപ്പുള്ള പലഹാരങ്ങൾ ഒഴിവാക്കുക.`)}</span></div>` : ''}</div>` : ''}
    ${mk && sugg.length ? `<div class="panel panel-pad">
      <h3>🍽️ ${T(`Best for ${MEAL_BY_K[mk].name.toLowerCase()} now`, `ഇനി കഴിക്കാൻ ഏറ്റവും നല്ലത് (${MEAL_BY_K[mk].name})`)}</h3>
      <p class="hint">${any ? T('Chosen to fill what is still missing today.', 'ഇന്ന് ഇനിയും കുറവുള്ളത് നികത്താൻ തിരഞ്ഞെടുത്തത്.') : T('Nothing logged yet, so these are well-balanced choices.', 'ഇതുവരെ ഒന്നും രേഖപ്പെടുത്തിയിട്ടില്ല; ഇവ സമീകൃതമായ തിരഞ്ഞെടുപ്പുകളാണ്.')}</p>
      <div class="dy-sugs">${sugg.map(s => `<div class="dy-sug"><span class="emoji">${s.r.emoji}</span><span><b>${esc(s.r.name)}</b><small>${fmt(s.kcal)} kcal${s.r.id === plannedSlot(diary.date, mk)?.rid ? ` · ${T('in your plan', 'പ്ലാനിൽ ഉണ്ട്')}` : ''}</small></span>
        <button class="btn btn-ghost btn-sm" data-dy-pick="${mk},${s.r.id}">✓ ${T('Ate this', 'ഇത് കഴിച്ചു')}</button></div>`).join('')}</div>
    </div>` : ''}
    ${any && gaps.length ? `<div class="panel panel-pad">
      <h3>🧩 ${T('Still low today', 'ഇന്ന് ഇനിയും കുറവ്')}</h3>
      <div class="dy-gaps">${gaps.slice(0, 8).map(id => `<span class="dy-gap" data-goto="${id}">${esc(N[id].name)} <b>${fmtPct(v[id] / R[id] * 100)}</b></span>`).join('')}</div>
      ${tops.length ? `<p class="hint" style="margin:12px 0 6px">${T('Quick foods that fill these gaps:', 'ഈ കുറവുകൾ നികത്തുന്ന ഭക്ഷണങ്ങൾ:')}</p>
      <div class="dy-tops">${tops.map(([f, id]) => `<button class="chip" data-dy-top="${f.id}" title="${T('Add to other foods', 'മറ്റു ഭക്ഷണങ്ങളിൽ ചേർക്കുക')}">${f.emoji} ${esc(f.name.split(' (')[0])} <small class="n">${f.srv} ${G} · ${esc(N[id].name)}</small> ＋</button>`).join('')}</div>` : ''}
      <p class="hint" style="margin-top:10px">${T('One day does not need to be perfect. The weekly plan balances nutrients across 7 days.', 'ഒരു ദിവസം പൂർണ്ണമാകണമെന്നില്ല. ആഴ്ചത്തെ പ്ലാൻ 7 ദിവസം കൊണ്ടാണ് പോഷകങ്ങൾ സന്തുലിതമാക്കുന്നത്.')}</p>
    </div>` : ''}
    ${any ? `<div class="panel cov-section" style="margin-top:0"><div class="cov-head"><span class="emoji" style="font-size:20px">📊</span><h4>${T('All nutrients today', 'ഇന്നത്തെ എല്ലാ പോഷകങ്ങളും')}</h4><span class="avg">${T('% of one day\'s need', 'ഒരു ദിവസത്തെ ആവശ്യത്തിന്റെ %')}</span></div>
      <div class="cov-grid">${req.map(id => bar(id, esc(N[id].name), N[id].unit)).join('')}</div></div>` : ''}
    ${weekStripHtml()}`;
}

function weekStripHtml() {
  const days = Array.from({ length: 7 }, (_, i) => addDays(todayIso(), i - 6));
  const cells = days.map(ds => {
    const day = diaryDay(ds);
    const sc = dayScore(day);
    const planned = Object.values(day.m).filter(e => e.st === 'ate').length;
    const logged = Object.keys(day.m).length;
    const h = sc == null ? 4 : Math.max(8, sc * 60);
    const col = sc == null ? '#e3e9e1' : sc >= 0.85 ? '#16a34a' : sc >= 0.6 ? '#65a30d' : '#f59f00';
    return `<button class="dy-wk ${ds === diary.date ? 'sel' : ''}" data-dy-goto="${ds}" title="${sc == null ? T('Nothing logged', 'ഒന്നും രേഖപ്പെടുത്തിയില്ല') : T(`${Math.round(sc * 100)}% of nutrients on track · ${planned}/${logged} meals as planned`, `${Math.round(sc * 100)}% പോഷകങ്ങൾ ലഭിച്ചു · ${logged}-ൽ ${planned} നേരം പ്ലാൻ പോലെ`)}">
      <span class="dy-wbar"><i style="height:${h}px;background:${col}"></i></span><small>${DAYS_SHORT[planDayIdx(ds)]}</small><small class="dy-wn">${logged ? `${planned}/${logged}` : '·'}</small></button>`;
  });
  return `<div class="panel panel-pad"><h3>📅 ${T('Last 7 days', 'കഴിഞ്ഞ 7 ദിവസം')}</h3>
    <p class="hint">${T('Bar = nutrients on track that day. Numbers = meals eaten as planned / meals logged.', 'ബാർ = ആ ദിവസം ലഭിച്ച പോഷകങ്ങൾ. അക്കങ്ങൾ = പ്ലാൻ പോലെ കഴിച്ച നേരം / രേഖപ്പെടുത്തിയ നേരം.')}</p>
    <div class="dy-week">${cells.join('')}</div></div>`;
}

/* ---------------- Search (dishes + foods) ---------------- */
function diarySearch(q) {
  const t = normTxt(q);
  if (t.length < 2) return [];
  const ql = q.trim().toLowerCase();
  const recs = RECIPES.filter(r => [r.name, r.en, ...r.tags].some(s => normTxt(s).includes(t))).slice(0, 5).map(r => ({ type: 'r', r }));
  const foods = FOODS.filter(f => matchesFood(f, ql)).slice(0, 6).map(f => ({ type: 'f', f }));
  return [...recs, ...foods];
}
function renderDiarySugg(target) {
  const box = document.querySelector(`[data-dy-sugg="${target}"]`); if (!box) return;
  const q = diary.q[target] || '';
  const list = diarySearch(q);
  if (!q.trim()) { box.hidden = true; return; }
  diary.sugIdx = Math.min(diary.sugIdx, Math.max(0, list.length - 1));
  box.hidden = false;
  box.innerHTML = list.length ? list.map((x, i) => x.type === 'r'
    ? `<button data-dy-add="${target},r,${x.r.id}" class="${i === diary.sugIdx ? 'hl' : ''}"><span class="f-thumb">${x.r.emoji}</span><span><b>${esc(x.r.name)}</b><small>${T('Dish · portion sized for you', 'വിഭവം · നിങ്ങൾക്കുള്ള അളവ്')}</small></span></button>`
    : `<button data-dy-add="${target},f,${x.f.id}" class="${i === diary.sugIdx ? 'hl' : ''}">${thumb(x.f)}<span><b>${esc(x.f.name)}</b><small>${esc(x.f.local)} · ${T(`${x.f.srv} g serving`, `ഒരു നേരം ${x.f.srv} ഗ്രാം`)}</small></span></button>`).join('')
    : `<div class="dd-empty">${T(`Nothing found for “${esc(q)}”`, `“${esc(q)}” കണ്ടെത്തിയില്ല`)}</div>`;
}

/* ---------------- Actions ---------------- */
function dyUpdate(fn) {
  const day = diaryDay(diary.date);
  fn(day);
  saveDiaryDay(diary.date, day);
  renderToday();
}
function dyAdd(target, type, id) {
  diary.q[target] = '';
  dyUpdate(day => {
    const list = target === 'X' ? day.x : (day.m[target] = day.m[target]?.st === 'other' ? day.m[target] : { st: 'other', amt: 1, items: [] }).items;
    if (type === 'r') {
      const items = recipePortion(id, target === 'X' ? 'S' : target);
      if (target !== 'X' && !list.length) day.m[target].rid = id;
      items.forEach(i => { const ex = list.find(o => o.id === i.id); if (ex) ex.g += i.g; else list.push(i); });
    } else {
      const ex = list.find(o => o.id === id);
      if (ex) ex.g += FOOD[id].srv; else list.push({ id, g: FOOD[id].srv });
    }
  });
  requestAnimationFrame(() => document.querySelector(`[data-dy-q="${target}"]`)?.focus());
}

document.addEventListener('click', e => {
  const el = s => e.target.closest(s);
  let x;
  if ((x = el('[data-dy-day]'))) { const n = +x.dataset.dyDay; diary.date = n === 0 ? todayIso() : addDays(diary.date, n); if (diary.date > todayIso()) diary.date = todayIso(); return renderToday(); }
  if ((x = el('[data-dy-goto]'))) { diary.date = x.dataset.dyGoto; return renderToday(); }
  if ((x = el('[data-dy-ate]'))) { const k = x.dataset.dyAte; return dyUpdate(day => { day.m[k] = { st: 'ate', amt: 1, rid: plannedSlot(diary.date, k)?.rid, items: plannedItems(diary.date, k) }; }); }
  if ((x = el('[data-dy-other]'))) { const k = x.dataset.dyOther; dyUpdate(day => { day.m[k] = { st: 'other', amt: 1, items: [] }; }); return requestAnimationFrame(() => document.querySelector(`[data-dy-q="${k}"]`)?.focus()); }
  if ((x = el('[data-dy-skip]'))) { const k = x.dataset.dySkip; return dyUpdate(day => { day.m[k] = { st: 'skip', amt: 0, items: [] }; }); }
  if ((x = el('[data-dy-undo]'))) { const k = x.dataset.dyUndo; return dyUpdate(day => { delete day.m[k]; }); }
  if ((x = el('[data-dy-amt]'))) {
    const [k, a] = x.dataset.dyAmt.split(',');
    return dyUpdate(day => { const e = day.m[k]; e.amt = +a; e.items = plannedItems(diary.date, k).map(i => ({ id: i.id, g: Math.max(1, Math.round(i.g * e.amt)) })); });
  }
  if ((x = el('[data-dy-oamt]'))) {
    const [k, a] = x.dataset.dyOamt.split(',');
    return dyUpdate(day => { const e = day.m[k], f = +a / (e.amt || 1); e.items.forEach(i => { i.g = Math.max(1, Math.round(i.g * f)); }); e.amt = +a; });
  }
  if ((x = el('[data-dy-del]'))) {
    const [k, n] = x.dataset.dyDel.split(',');
    return dyUpdate(day => { (k === 'X' ? day.x : day.m[k].items).splice(+n, 1); });
  }
  if ((x = el('[data-dy-add]'))) { const [t, type, id] = x.dataset.dyAdd.split(','); return dyAdd(t, type, id); }
  if ((x = el('[data-dy-pick]'))) {
    const [k, rid] = x.dataset.dyPick.split(',');
    const planned = plannedSlot(diary.date, k)?.rid === rid;
    return dyUpdate(day => { day.m[k] = planned ? { st: 'ate', amt: 1, rid, items: plannedItems(diary.date, k) } : { st: 'other', amt: 1, rid, items: recipePortion(rid, k, true) }; });
  }
  if ((x = el('[data-dy-top]'))) { const id = x.dataset.dyTop; toast(`${FOOD[id].emoji} ${T(`Added ${esc(FOOD[id].name)}`, `${esc(FOOD[id].name)} ചേർത്തു`)}`); return dyAdd('X', 'f', id); }
  if ((x = el('[data-dy-water]'))) { const n = +x.dataset.dyWater; return dyUpdate(day => { day.w = clamp((day.w || 0) + n, 0, 30); }); }
  if (!el('.dy-search')) document.querySelectorAll('.dy-sugg').forEach(b => { b.hidden = true; });
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.dyQ != null) { diary.q[t.dataset.dyQ] = t.value; diary.sugIdx = 0; return renderDiarySugg(t.dataset.dyQ); }
  if (t.dataset.dyG != null) {
    const [k, n] = t.dataset.dyG.split(',');
    const g = clamp(Math.round(+t.value || 0), 0, 2000);
    if (!g) return;
    const day = diaryDay(diary.date);
    (k === 'X' ? day.x : day.m[k].items)[+n].g = g;
    saveDiaryDay(diary.date, day);
    renderTodayRight();
  }
});
document.addEventListener('change', e => { if (e.target.dataset.dyG != null) renderToday(); });
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.dyDet) diary.open = d.open ? d.dataset.dyDet : (diary.open === d.dataset.dyDet ? null : diary.open); }, true);
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t.dataset?.dyQ == null) return;
  const items = [...document.querySelectorAll(`[data-dy-sugg="${t.dataset.dyQ}"] [data-dy-add]`)];
  if (e.key === 'Escape') { document.querySelector(`[data-dy-sugg="${t.dataset.dyQ}"]`).hidden = true; return; }
  if (!items.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    diary.sugIdx = (diary.sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items.forEach((b, i) => b.classList.toggle('hl', i === diary.sugIdx));
  } else if (e.key === 'Enter') { e.preventDefault(); items[diary.sugIdx].click(); }
});
