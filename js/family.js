/* ================================================================
   NutriPlate Kerala: Family members & one shared family menu
   - Save several people, each with their own profile, diet, goals,
     personal plan and food diary. The active person drives the app.
   - "Family menu": one kitchen menu for everyone. It is planned at a
     nutrient density high enough for the most demanding person, then
     each person gets a portion sized to their own energy need, so the
     same dishes cover every member. Foods a person's health goal rules
     out are left off their plate only.
   Storage: 'np_family' { active, members: [{ id, person, prefs, plan }] }
            'np_famplan' the shared plan
   ================================================================ */
'use strict';

const FAM_K = 2000;                       // reference energy the shared menu is planned at
const DIET_RANK = { veg: 0, egg: 1, nonveg: 2 };
const fam = { view: 'me', sel: null };     // planner view: 'me' (personal) | 'fam'

function famData() {
  let f = store.get('np_family', null);
  if (!f || !Array.isArray(f.members) || !f.members.length) {
    f = { active: 'me', members: [{ id: 'me', person: { ...state.person }, prefs: JSON.parse(JSON.stringify(state.prefs)), plan: state.plan }] };
    store.set('np_family', f);
  }
  return f;
}
const activeMemberId = () => store.get('np_family', null)?.active || 'me';

/** The family with the active person's live state written back */
function famSynced() {
  const f = famData();
  const m = f.members.find(x => x.id === f.active) || f.members[0];
  m.person = { ...state.person };
  m.prefs = JSON.parse(JSON.stringify(state.prefs));
  m.plan = state.plan;
  store.set('np_family', f);
  return f;
}

function loadMember(m) {
  state.person = Object.assign({ sex: 'm', age: 30, activity: 'sed', status: 'none', name: '' }, m.person);
  state.prefs = Object.assign({ diet: 'nonveg', avoid: [], favs: [], goals: [] }, JSON.parse(JSON.stringify(m.prefs || {})));
  state.plan = m.plan || null;
  state.plSel = null;
  state.R = computeRDA(state.person);
  store.set('np_person', state.person);
  store.set('np_prefs', state.prefs);
  store.set('np_plan', state.plan);
}

function switchMember(id) {
  const f = famSynced();
  const m = f.members.find(x => x.id === id);
  if (!m || f.active === id) return;
  f.active = id;
  store.set('np_family', f);
  loadMember(m);
  if (typeof diary !== 'undefined') diary.date = null;
  render();
}

function addMember() {
  const f = famSynced();
  if (f.members.length >= 10) return toast(T('Up to 10 family members', 'പരമാവധി 10 കുടുംബാംഗങ്ങൾ'));
  const id = 'm' + Date.now().toString(36);
  f.members.push({ id, person: { sex: 'f', age: 30, activity: 'sed', status: 'none', name: '' }, prefs: { diet: state.prefs.diet, avoid: [], favs: [], goals: [] }, plan: null });
  f.active = id;
  store.set('np_family', f);
  loadMember(f.members.at(-1));
  render();
  openProfile();
  toast(T('👤 New family member added. Enter their name, age and sex.', '👤 പുതിയ കുടുംബാംഗത്തെ ചേർത്തു. പേര്, പ്രായം, ലിംഗം നൽകുക.'));
}

function removeMember(id) {
  const f = famSynced();
  if (f.members.length <= 1) return;
  const m = f.members.find(x => x.id === id);
  if (!confirm(T(`Remove ${m.person.name || personLabel(m.person)} and their plan and diary from this device?`, `${m.person.name || personLabel(m.person)}-നെയും അവരുടെ പ്ലാനും ഡയറിയും ഈ ഉപകരണത്തിൽ നിന്ന് നീക്കണോ?`))) return;
  f.members = f.members.filter(x => x.id !== id);
  const d = store.get('np_diary', {}); delete d[id]; store.set('np_diary', d);
  if (f.active === id) { f.active = f.members[0].id; loadMember(f.members[0]); }
  store.set('np_family', f);
  render();
}

/** Kidney-type limits (protein, potassium, phosphorus) need their own menu */
const needsOwnPlan = m => goalIds(m.prefs).some(id => ['protein', 'p', 'k'].some(k => GOAL[id].max?.[k] != null || GOAL[id].maxRel?.[k] != null));
const famEaters = members => members.filter(m => !needsOwnPlan(m));

const memberName = p => p.name || personLabel(p, false).replace(/^./, c => c.toUpperCase());

/** Chips to switch person (+ add); used on the planner and diary pages */
function memberSwitchHtml(withFamily = false) {
  const f = famSynced();
  return `<div class="fam-bar">
    <span class="fam-lbl">👨‍👩‍👧 ${T('Family', 'കുടുംബം')}</span>
    ${f.members.map(m => `<span class="fam-chip ${m.id === f.active && fam.view !== 'fam' ? 'on' : ''}"><button data-fam-pick="${m.id}" title="${esc(personLabel(m.person))}"><span class="emoji">${personIcon(m.person)}</span>${esc(memberName(m.person))}</button>${f.members.length > 1 ? `<button class="fam-x" data-fam-del="${m.id}" title="${T('Remove', 'നീക്കുക')}">✕</button>` : ''}</span>`).join('')}
    <button class="fam-add" data-fam-add>＋ ${T('Add member', 'അംഗത്തെ ചേർക്കുക')}</button>
    ${withFamily ? `<button class="fam-menu ${fam.view === 'fam' ? 'on' : ''}" data-fam-view="fam" ${f.members.length < 2 ? `title="${T('Add at least 2 people first', 'ആദ്യം കുറഞ്ഞത് 2 പേരെ ചേർക്കുക')}"` : ''}>🍲 ${T('Family menu', 'കുടുംബ മെനു')}</button>` : ''}
  </div>`;
}

/* ---------------- The shared plan ---------------- */
function famPrefs(members) {
  const diet = members.map(m => m.prefs.diet || 'nonveg').sort((a, b) => DIET_RANK[a] - DIET_RANK[b])[0];
  const avoid = [...new Set(members.flatMap(m => m.prefs.avoid || []))];
  const lists = members.map(m => m.prefs.favs || []);
  const favs = [];
  for (let i = 0; favs.length < 8 && i < 8; i++) lists.forEach(l => { if (l[i] && favs.length < 8 && !favs.some(x => normTxt(x) === normTxt(l[i]))) favs.push(l[i]); });
  const out = { diet, avoid, favs, goals: [] };
  if (members.some(m => m.prefs.budget === 'low')) out.budget = 'low';
  return out;
}

/** Nutrient density that covers every member, scaled to FAM_K kcal */
function famTargets(members) {
  const per = members.map(m => planTargets(m.person, m.prefs).R);
  const R = {};
  for (const k of Object.keys(per[0])) {
    const dens = per.map(r => (r[k] || 0) / r.kcal);
    R[k] = (k === 'na' ? Math.min(...dens) : Math.max(...dens)) * FAM_K;
  }
  R.kcal = FAM_K;
  return { R, MAX: {} };
}

const famKey = members => JSON.stringify(members.map(m => [m.id, m.person.age, m.person.sex, m.person.activity, m.person.status, m.prefs.diet, m.prefs.avoid, m.prefs.goals, m.prefs.favs, m.prefs.budget || '']));

/** Combined shopping list of a family plan for these planned members */
function famShopping(plan, pm) {
  const shop = {};
  plan.days.forEach(day => Object.values(day).forEach(s => pm.forEach(m => memberItems(s, plan, m).forEach(i => { if (!i.skip) shop[i.id] = (shop[i.id] || 0) + i.g; }))));
  shop.salt = (shop.salt || 0) + pm.reduce((t, m) => t + memberSalt(m) * 7, 0);
  const byGroup = {};
  Object.entries(shop).forEach(([id, g]) => { const fd = FOOD[id]; (byGroup[fd.g] = byGroup[fd.g] || []).push([fd, g]); });
  const qty = g => g >= 1000 ? `${(g / 1000).toFixed(g >= 10000 ? 0 : 1)} ${T('kg', 'കിലോ')}` : `${Math.round(g)} ${G}`;
  return { byGroup, qty };
}

function makeFamilyPlan(shuffle) {
  const members = famEaters(famSynced().members);
  if (members.length < 2) return toast(T('At least 2 people need to share the menu', 'കുറഞ്ഞത് 2 പേരെങ്കിലും മെനു പങ്കിടണം'));
  const prefs = famPrefs(members);
  const seed = shuffle ? Math.floor(Math.random() * 1e9) : 11;
  const ref = { sex: 'm', age: 30, activity: 'sed', status: 'none', name: '' };
  const plan = planWeek(ref, prefs, seed, famTargets(members));
  plan.fam = { key: famKey(members), members: members.map(m => ({ id: m.id, person: { ...m.person }, prefs: JSON.parse(JSON.stringify(m.prefs)) })) };
  store.set('np_famplan', plan);
  fam.sel = null;
  renderPlanner();
}

/** One member's plate for a shared slot */
function memberItems(slot, plan, m) {
  const items = slotItems(slot, plan.prefs);
  const kc = i => FOOD[i.id].n.kcal * i.g / 100;
  const all = items.reduce((t, i) => t + kc(i), 0);
  const kept = items.filter(i => foodAllowed(i.id, m.prefs)).reduce((t, i) => t + kc(i), 0);
  // food left off the plate: the rest of the portion grows a little so energy stays the same
  const f = memberShare(m) * (kept > 0 ? clamp(all / kept, 1, 1.5) : 1);
  return items.map(i => ({ ...i, g: foodAllowed(i.id, m.prefs) ? Math.max(1, Math.round(i.g * f)) : 0, skip: !foodAllowed(i.id, m.prefs) }));
}
const memberShare = m => planTargets(m.person, m.prefs).R.kcal / FAM_K;
const memberSalt = m => { const g = goalOf(m.prefs); return g?.salt ? Math.min(g.salt, saltPerDay(m.person.age)) : saltPerDay(m.person.age); };

function memberWeek(plan, m) {
  const week = zeroVec(); addFood(week, 'salt', memberSalt(m) * 7);
  const skipped = new Set();
  plan.days.forEach(day => Object.values(day).forEach(s => memberItems(s, plan, m).forEach(i => { if (i.skip) skipped.add(i.id); else addFood(week, i.id, i.g); })));
  const { R, MAX } = planTargets(m.person, m.prefs);
  const req = goalReq(m.prefs);
  const met = req.filter(id => week[id] >= R[id] * 7 * metThreshold(id));
  const over = Object.entries(MAX).filter(([k, v]) => week[k] / 7 > v * 1.03).map(([k, v]) => [k, week[k] / 7, v]);
  return { week, R, MAX, req, met, over, skipped: [...skipped] };
}

function renderFamilyView() {
  const el = $('#famOut'); if (!el) return;
  const f = famSynced();
  const plan = store.get('np_famplan', null);
  const own = f.members.filter(needsOwnPlan);
  const members = famEaters(f.members);
  const fp = famPrefs(members.length ? members : f.members);
  const stale = plan && plan.fam?.key !== famKey(members);
  const dietNote = members.some(m => m.prefs.diet !== fp.diet)
    ? T(`The menu is <b>${DIETS[fp.diet]}</b> so that everyone can eat it, because of ${members.filter(m => m.prefs.diet === fp.diet).map(m => esc(memberName(m.person))).join(', ')}. Others can add fish, meat or egg on the side.`, `${members.filter(m => m.prefs.diet === fp.diet).map(m => esc(memberName(m.person))).join(', ')} കാരണം എല്ലാവർക്കും കഴിക്കാൻ മെനു <b>${DIETS[fp.diet]}</b> ആക്കി. മറ്റുള്ളവർക്ക് മീനോ ഇറച്ചിയോ മുട്ടയോ കൂടെ ചേർക്കാം.`) : '';
  const intro = `<div class="panel panel-pad fam-intro">
    <h3>🍲 ${T('One menu for the whole family', 'മുഴുവൻ കുടുംബത്തിനും ഒരു മെനു')}</h3>
    <p class="hint">${T('Cook once for everyone. The menu is planned so that the same dishes give each person what they need; only the portion size changes. Foods that a person\'s health goal rules out are left off their plate.',
      'എല്ലാവർക്കും ഒരിക്കൽ പാചകം ചെയ്യുക. ഒരേ വിഭവങ്ങൾ ഓരോരുത്തർക്കും ആവശ്യമുള്ളത് നൽകുന്ന രീതിയിലാണ് മെനു; അളവ് മാത്രം മാറും. ഒരാളുടെ ആരോഗ്യ ലക്ഷ്യത്തിന് പറ്റാത്ത ഭക്ഷണങ്ങൾ അവരുടെ പ്ലേറ്റിൽ നിന്ന് ഒഴിവാക്കും.')}</p>
    <div class="fam-people">${f.members.map(m => { const g = goalOf(m.prefs); return `<div class="fam-person"><span class="emoji">${personIcon(m.person)}</span><span><b>${esc(memberName(m.person))}</b><small>${esc(personLabel(m.person))} · ${fmt(planTargets(m.person, m.prefs).R.kcal)} kcal · ${DIETS[m.prefs.diet || 'nonveg']}${g ? ` · ${g.icon} ${esc(L(g.name))}` : ''}</small></span>${needsOwnPlan(m) ? `<span class="fam-own">${T('own plan', 'സ്വന്തം പ്ലാൻ')}</span>` : ''}<button class="link-btn" data-fam-edit="${m.id}">${T('edit', 'മാറ്റുക')}</button></div>`; }).join('')}</div>
    ${dietNote ? `<p class="hint" style="margin-top:10px">🥬 ${dietNote}</p>` : ''}
    ${own.length ? `<div class="fam-ownnote">🫘 ${T(`<b>${esc(own.map(m => memberName(m.person)).join(', '))}</b> needs limits on protein, potassium or phosphorus (kidney disease). The family menu cannot keep those limits with normal portions, so they follow their own kidney-safe plan. Cook their portions separately, with less salt.`, `<b>${esc(own.map(m => memberName(m.person)).join(', '))}</b>-ന് പ്രോട്ടീൻ, പൊട്ടാസ്യം, ഫോസ്ഫറസ് എന്നിവയിൽ നിയന്ത്രണം വേണം (വൃക്കരോഗം). സാധാരണ അളവുകളിൽ കുടുംബ മെനുവിന് ആ പരിധികൾ പാലിക്കാനാവില്ല, അതിനാൽ അവർ സ്വന്തം വൃക്ക-സുരക്ഷിത പ്ലാൻ പിന്തുടരും. അവരുടെ ഭക്ഷണം ഉപ്പ് കുറച്ച് വേറെ പാകം ചെയ്യുക.`)}
      ${own.map(m => `<button class="btn btn-primary btn-sm" data-fam-edit="${m.id}">${personIcon(m.person)} ${T(`Open ${esc(memberName(m.person))}'s plan`, `${esc(memberName(m.person))}-ന്റെ പ്ലാൻ തുറക്കുക`)}</button>`).join(' ')}</div>` : ''}
    ${members.length < 2 ? `<p class="hint" style="margin-top:10px">${T('Add at least 2 people who can share one menu.', 'ഒരു മെനു പങ്കിടാൻ കഴിയുന്ന കുറഞ്ഞത് 2 പേരെ ചേർക്കുക.')}</p>` : `<button class="btn btn-primary btn-plan" data-fam-plan style="margin-top:12px">✨ ${plan ? T('Re-plan family menu', 'കുടുംബ മെനു വീണ്ടും പ്ലാൻ ചെയ്യുക') : T('Plan family menu', 'കുടുംബ മെനു പ്ലാൻ ചെയ്യുക')}</button>`}
  </div>`;
  if (!plan) { el.innerHTML = intro; return; }

  const pm = plan.fam.members.filter(pmb => members.some(m => m.id === pmb.id));
  const stats = pm.map(m => ({ m, s: memberWeek(plan, m) }));
  if (!fam.sel) fam.sel = [0, 'L'];
  const cell = (d, mk) => {
    const s = plan.days[d][mk];
    if (!s) return `<td class="tt-empty">—</td>`;
    const r = RECIPE[s.rid];
    const sel = fam.sel[0] === d && fam.sel[1] === mk;
    return `<td><button class="tt-cell ${s.fav ? 'fav' : ''} ${sel ? 'sel' : ''}" data-fam-cell="${d},${mk}">${s.fav ? '<span class="star">⭐</span>' : ''}<span class="emoji">${r.emoji}</span><b>${esc(r.name)}</b></button></td>`;
  };
  const { byGroup, qty } = famShopping(plan, pm);

  el.innerHTML = `${intro}
    ${stale ? `<div class="stale">🔄 ${T('Family members or their preferences changed since this menu was made.', 'ഈ മെനു ഉണ്ടാക്കിയ ശേഷം കുടുംബാംഗങ്ങളോ അവരുടെ മുൻഗണനകളോ മാറി.')} <button class="btn btn-primary btn-sm" data-fam-plan>${T('Re-plan now', 'വീണ്ടും പ്ലാൻ ചെയ്യുക')}</button></div>` : ''}
    <div class="panel panel-pad"><div class="tt-head"><h3>✅ ${T('Does it work for everyone?', 'എല്ലാവർക്കും യോജിക്കുന്നുണ്ടോ?')}</h3><span class="tt-btns"><button class="btn btn-ghost btn-sm" data-share="fam">📤 ${T('Share', 'ഷെയർ')}</button><button class="btn btn-ghost btn-sm" data-fam-shuffle>🔀 ${T('Shuffle menu', 'മെനു മാറ്റുക')}</button></span></div>
      <div class="fam-checks">${stats.map(({ m, s }) => { const ratio = s.met.length / s.req.length; const col = ratio >= 0.97 ? '#16a34a' : ratio >= 0.85 ? '#65a30d' : '#f59f00'; return `<div class="fam-check">
        <div class="fam-ck-head"><span class="emoji">${personIcon(m.person)}</span><b>${esc(memberName(m.person))}</b><span class="fam-ck-n" style="color:${col}">${s.met.length}/${s.req.length}</span></div>
        <small>${T(`${fmt(s.week.kcal / 7)} of ${fmt(s.R.kcal)} kcal/day · portion ×${memberShare(m).toFixed(2)}`, `ദിവസം ${fmt(s.R.kcal)}-ൽ ${fmt(s.week.kcal / 7)} kcal · അളവ് ×${memberShare(m).toFixed(2)}`)}</small>
        ${m.person.status === 'preg' || m.person.status === 'lact' ? `<div class="fam-skip">💊 ${T('Keep taking the iron–folic acid and calcium tablets the doctor gave.', 'ഡോക്ടർ നൽകിയ അയൺ–ഫോളിക് ആസിഡ്, കാൽസ്യം ഗുളികകൾ തുടരുക.')}</div>` : ''}
        ${s.over.map(([k, v, lim]) => `<div class="fam-warn">⚠️ ${esc(N[k].name)}: ${fmt(v)} / ${fmt(lim)} ${N[k].unit} ${T('a day', 'ദിവസം')}</div>`).join('')}
        ${s.skipped.length ? `<div class="fam-skip">🚫 ${T('Leave off their plate', 'അവരുടെ പ്ലേറ്റിൽ വേണ്ട')}: ${s.skipped.map(id => esc(FOOD[id].name.split(' (')[0])).join(', ')}</div>` : ''}
        ${s.req.length - s.met.length ? `<div class="fam-low">${T('Below target', 'ലക്ഷ്യത്തിൽ താഴെ')}: ${s.req.filter(id => !s.met.includes(id)).map(id => `${esc(N[id].name)} ${fmtPct(s.week[id] / (s.R[id] * 7) * 100)}`).join(', ')}</div>` : ''}
      </div>`; }).join('')}</div></div>
    <div class="panel tt-panel"><div class="tt-head"><h3>🗓️ ${T('Family timetable', 'കുടുംബ ടൈംടേബിൾ')}</h3><span class="hint">${T('Tap a meal to see each person\'s portion', 'ഓരോരുത്തരുടെയും അളവ് കാണാൻ ഭക്ഷണത്തിൽ തൊടുക')}</span></div>
      <div class="tt-wrap"><table class="tt"><thead><tr><th></th>${DAYS.map((d, i) => `<th>${DAYS_SHORT[i]}</th>`).join('')}</tr></thead>
      <tbody>${PLAN_MEALS.map(m => `<tr><th class="tt-meal"><span class="emoji">${m.icon}</span>${m.name}</th>${DAYS.map((_, d) => cell(d, m.k)).join('')}</tr>`).join('')}</tbody></table></div></div>
    <div id="famDetail"></div>
    <div class="panel panel-pad" style="margin-top:16px"><h3>🛒 ${T('Family shopping list', 'കുടുംബത്തിന്റെ സാധനപ്പട്ടിക')}</h3><p class="hint">${T(`Raw weights for the whole week, for all ${pm.length} people.`, `${pm.length} പേർക്കും ഒരാഴ്ചത്തേക്ക് വേണ്ട പാകം ചെയ്യാത്ത തൂക്കം.`)}</p>
      ${typeof budgetHtml === 'function' ? budgetHtml(byGroup, fp) : ''}
      <div class="shop">${Object.keys(GROUPS).filter(g => byGroup[g]).map(g => `<div class="shop-g"><h5>${GROUPS[g].icon} ${GROUPS[g].name}</h5>
        ${byGroup[g].sort((a, b) => b[1] - a[1]).map(([fd, gr]) => `<div class="shop-i" data-food="${fd.id}" data-g="${fd.srv}"><span>${fd.emoji} ${esc(fd.name.split(' (')[0])}</span><b>${qty(gr)}${typeof rupees === 'function' ? rupees(fd.id, gr) : ''}</b></div>`).join('')}</div>`).join('')}</div></div>`;
  renderFamDetail();
}

function renderFamDetail() {
  const el = $('#famDetail'); const plan = store.get('np_famplan', null);
  if (!el || !plan) return;
  const [d, mk] = fam.sel;
  const s = plan.days[d][mk]; if (!s) { el.innerHTML = ''; return; }
  const r = RECIPE[s.rid];
  const members = famEaters(famData().members);
  const pm = plan.fam.members.filter(x => members.some(m => m.id === x.id));
  const per = pm.map(m => memberItems(s, plan, m));
  const base = slotItems(s, plan.prefs);
  const total = base.map((_, i) => per.reduce((t, it) => t + (it[i].skip ? 0 : it[i].g), 0));
  el.innerHTML = `<div class="panel pl-detail">
    <div class="pd-head"><div class="pd-emoji">${r.emoji}</div><div><small class="pd-when">${DAYS[d]} · ${MEAL_BY_K[mk].icon} ${MEAL_BY_K[mk].name}</small><h3>${esc(r.name)}</h3></div></div>
    <div class="fam-tbl-wrap"><table class="fam-tbl"><thead><tr><th>${T('Ingredient', 'ചേരുവ')}</th>${pm.map(m => `<th><span class="emoji">${personIcon(m.person)}</span>${esc(memberName(m.person))}</th>`).join('')}<th>${T('Cook in total', 'ആകെ പാകം ചെയ്യേണ്ടത്')}</th></tr></thead>
      <tbody>${base.map((it, i) => `<tr><td>${FOOD[it.id].emoji} ${esc(FOOD[it.id].name.split(' (')[0])}</td>${per.map(p => `<td class="${p[i].skip ? 'skip' : ''}">${p[i].skip ? T('skip', 'വേണ്ട') : `${p[i].g} ${G}`}</td>`).join('')}<td><b>${Math.round(total[i])} ${G}</b></td></tr>`).join('')}</tbody>
      <tfoot><tr><th>kcal</th>${per.map(p => `<td>${fmt(p.reduce((t, i) => t + (i.skip ? 0 : FOOD[i.id].n.kcal * i.g / 100), 0))}</td>`).join('')}<td></td></tr></tfoot></table></div>
    <h4 style="margin:14px 0 6px">👩‍🍳 ${T('How to make it', 'തയ്യാറാക്കുന്ന വിധം')}</h4><p class="pd-how">${esc(r.how)}</p>
    ${per.some(p => p.some(i => i.skip)) ? `<p class="pd-how" style="background:#fff4e6">🚫 ${T('Where it says <b>skip</b>, serve that person their share before adding the ingredient, or keep it on the side for the others.', '<b>വേണ്ട</b> എന്ന് കാണിക്കുന്നിടത്ത്, ആ ചേരുവ ചേർക്കുന്നതിന് മുമ്പ് അവരുടെ പങ്ക് മാറ്റിവയ്ക്കുക, അല്ലെങ്കിൽ മറ്റുള്ളവർക്ക് വേറെ വിളമ്പുക.')}</p>` : ''}
  </div>`;
}

/* ---------------- Events ---------------- */
document.addEventListener('click', e => {
  const el = s => e.target.closest(s);
  let x;
  if ((x = el('[data-fam-pick]'))) { const id = x.dataset.famPick; if (fam.view === 'fam') { fam.view = 'me'; if (id === activeMemberId()) return render(); } return switchMember(id); }
  if ((x = el('[data-fam-del]'))) return removeMember(x.dataset.famDel);
  if (el('[data-fam-add]')) { fam.view = 'me'; return addMember(); }
  if ((x = el('[data-fam-view]'))) {
    if (famData().members.length < 2) return toast(T('Add at least 2 family members first', 'ആദ്യം കുറഞ്ഞത് 2 കുടുംബാംഗങ്ങളെ ചേർക്കുക'));
    fam.view = 'fam'; if (state.tab !== 'planner') return setTab('planner'); return renderPlanner();
  }
  if ((x = el('[data-fam-edit]'))) { fam.view = 'me'; switchMember(x.dataset.famEdit); if (state.tab !== 'planner') setTab('planner'); else renderPlanner(); return; }
  if (el('[data-fam-plan]')) return makeFamilyPlan(false);
  if (el('[data-fam-shuffle]')) return makeFamilyPlan(true);
  if ((x = el('[data-fam-cell]'))) {
    const [d, mk] = x.dataset.famCell.split(',');
    fam.sel = [+d, mk];
    document.querySelectorAll('[data-fam-cell]').forEach(b => b.classList.toggle('sel', b === x));
    renderFamDetail();
    return $('#famDetail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});
