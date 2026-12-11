/* ================================================================
   NutriPlate Kerala: printable diet plan (A4)
   Builds a separate, paper-friendly document from the current plan:
   cover summary, weekly timetable (landscape), day-by-day menus with
   portions and recipes, shopping list, nutrient report, expert notes
   and a tick-sheet tracker. Uses the browser's Print / Save as PDF.
   ================================================================ */
'use strict';

const PRINT_SECTIONS = [
  ['cover', '📋', ['Plan summary & how to follow it', 'പ്ലാൻ സംഗ്രഹവും പിന്തുടരേണ്ട വിധവും']],
  ['week', '🗓️', ['Weekly timetable (one landscape page)', 'ആഴ്ചത്തെ ടൈംടേബിൾ (ഒരു വീതിയുള്ള പേജ്)']],
  ['days', '🍽️', ['Day-by-day menus with portions & recipes', 'ഓരോ ദിവസത്തെയും മെനു, അളവുകൾ, പാചകവിധി']],
  ['shop', '🛒', ['Weekly shopping list (with tick boxes)', 'ആഴ്ചത്തെ സാധനപ്പട്ടിക (ടിക്ക് ബോക്സുകളോടെ)']],
  ['nutri', '📊', ['Nutrient report & daily needs (35 nutrients)', 'പോഷക റിപ്പോർട്ടും ദൈനംദിന ആവശ്യവും (35 പോഷകങ്ങൾ)']],
  ['notes', '🩺', ['Expert notes & safety advice', 'വിദഗ്ധ കുറിപ്പുകളും സുരക്ഷാ നിർദ്ദേശങ്ങളും']],
  ['tracker', '✅', ['Weekly tracker to tick off meals, water & exercise', 'ഭക്ഷണം, വെള്ളം, വ്യായാമം ടിക്ക് ചെയ്യാനുള്ള ആഴ്ചത്തെ ട്രാക്കർ']],
];

function printOpts() {
  const saved = store.get('np_print', {});
  return Object.fromEntries(PRINT_SECTIONS.map(([k]) => [k, saved[k] !== false]));
}

function openPrintDialog() {
  if (!state.plan) return toast(T('Create a plan first', 'ആദ്യം ഒരു പ്ലാൻ തയ്യാറാക്കുക'));
  const o = printOpts();
  const m = $('#modal');
  m.hidden = false;
  document.body.style.overflow = 'hidden';
  m.innerHTML = `<div class="modal-card print-dlg" role="dialog" aria-modal="true" aria-label="${T('Print plan', 'പ്ലാൻ പ്രിന്റ് ചെയ്യുക')}">
    <button class="modal-close" data-act="close" aria-label="${T('Close', 'അടയ്ക്കുക')}">✕</button>
    <h2>🖨️ ${T('Print the diet plan', 'ഡയറ്റ് പ്ലാൻ പ്രിന്റ് ചെയ്യുക')}</h2>
    <p class="hint">${T('Choose what to include. The plan is arranged on A4 pages so it can be printed and followed, or saved as a PDF (choose “Save as PDF” as the printer).',
      'ഉൾപ്പെടുത്തേണ്ടവ തിരഞ്ഞെടുക്കുക. പ്രിന്റ് ചെയ്ത് പിന്തുടരാൻ പാകത്തിൽ A4 പേജുകളിൽ ക്രമീകരിക്കും; PDF ആയി സേവ് ചെയ്യാനും കഴിയും (പ്രിന്ററായി “Save as PDF” തിരഞ്ഞെടുക്കുക).')}</p>
    <div class="pr-opts">${PRINT_SECTIONS.map(([k, ic, nm]) => `<label class="pr-opt"><input type="checkbox" data-pr-opt="${k}" ${o[k] ? 'checked' : ''}><span class="emoji">${ic}</span><span>${esc(L(nm))}</span></label>`).join('')}</div>
    <p class="hint pr-tip">💡 ${T('For the best result, turn on “Background graphics” in the print settings.', 'മികച്ച ഫലത്തിന് പ്രിന്റ് സെറ്റിംഗ്സിൽ “Background graphics” ഓണാക്കുക.')}</p>
    <div class="pr-actions">
      <button class="btn btn-ghost" data-act="close">${T('Cancel', 'റദ്ദാക്കുക')}</button>
      <button class="btn btn-primary" data-pr-go>🖨️ ${T('Print / Save as PDF', 'പ്രിന്റ് / PDF ആയി സേവ്')}</button>
    </div>
  </div>`;
}

function doPrint() {
  const o = {};
  document.querySelectorAll('[data-pr-opt]').forEach(c => { o[c.dataset.prOpt] = c.checked; });
  if (!Object.values(o).some(Boolean)) return toast(T('Choose at least one section', 'കുറഞ്ഞത് ഒരു ഭാഗമെങ്കിലും തിരഞ്ഞെടുക്കുക'));
  store.set('np_print', o);
  closeModal();
  let doc = $('#printDoc');
  if (!doc) { doc = document.createElement('div'); doc.id = 'printDoc'; document.body.appendChild(doc); }
  doc.innerHTML = buildPrintDoc(state.plan, o);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); doc.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  // let fonts and layout settle before opening the print dialog
  setTimeout(() => window.print(), 250);
}

/* ---------- the printable document ---------- */
function buildPrintDoc(plan, o) {
  const S = planSummary(plan);
  const { P, R, MAX, goal, TG, week, dayKcal, req, cov, met, unmet, avgKcal, favServed, adv } = S;
  const prefs = plan.prefs;
  const short = f => esc(f.name.split(' (')[0]);
  const today = new Date().toLocaleDateString(ML_ON ? 'ml-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const who = `${P.name ? esc(P.name) + ' · ' : ''}${personLabel(P).replace(/^./, c => c.toUpperCase())}`;
  const title = ML_ON ? `${P.name ? esc(P.name) + 'യുടെ ' : ''}7 ദിവസത്തെ സമീകൃത ഭക്ഷണ പ്ലാൻ` : `${P.name ? esc(P.name) + "'s " : ''}7-Day Balanced Diet Plan`;
  const avoids = prefs.avoid.map(a => AVOID[a].label.replace(/^\S+\s/, '')).join(', ');
  const members = goal ? goal.members : [];
  const glasses = Math.round(R.water * 0.8 / 250);
  const brand = (sub) => `<div class="pp-brand"><span class="pp-logo">🥗</span><b>NutriPlate</b> <em>Kerala</em><span class="pp-sub">${sub}</span><span class="pp-date">${who} · ${today}</span></div>`;
  const foot = `<div class="pp-foot">${T('NutriPlate Kerala · Values from IFCT 2017 (ICMR-NIN) & USDA · Needs from ICMR-NIN 2020 · General guidance, not medical advice.', 'NutriPlate Kerala · മൂല്യങ്ങൾ IFCT 2017 (ICMR-NIN), USDA · ആവശ്യങ്ങൾ ICMR-NIN 2020 · പൊതു നിർദ്ദേശം, വൈദ്യ ഉപദേശമല്ല.')}</div>`;
  const parts = [];

  /* ---- 1. Cover / summary ---- */
  const howBox = howToFollow(plan, goal, glasses);
  if (o.cover) {
    const kpi = (v, l) => `<div class="pp-kpi"><b>${v}</b><small>${l}</small></div>`;
    const ring = (() => {
      const C = 2 * Math.PI * 40, ratio = met.length / req.length;
      return `<svg width="104" height="104" viewBox="0 0 104 104"><circle cx="52" cy="52" r="40" fill="none" stroke="#e6efe9" stroke-width="10"/>
        <circle cx="52" cy="52" r="40" fill="none" stroke="#16865a" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - ratio)}" transform="rotate(-90 52 52)"/>
        <text x="52" y="50" text-anchor="middle" font-size="20" font-weight="800" fill="#0f5132">${met.length}/${req.length}</text>
        <text x="52" y="66" text-anchor="middle" font-size="8.5" fill="#557">${T('nutrients met', 'പോഷകങ്ങൾ')}</text></svg>`;
    })();
    const goalBox = goal ? `<div class="pp-box pp-goals">
        <h3>🎯 ${T('Health goals', 'ആരോഗ്യ ലക്ഷ്യങ്ങൾ')}</h3>
        ${members.map(m => `<div class="pp-goal"><b>${m.icon} ${esc(L(m.name))}</b><span>${esc(L(m.desc))}</span></div>`).join('')}
        ${goal.conflicts.length ? `<div class="pp-conf">⚖️ ${goal.conflicts.map(c => esc(L(c))).join(' ')}</div>` : ''}
      </div>
      <div class="pp-box pp-good"><h3>✅ ${T('Eat more of', 'കൂടുതൽ കഴിക്കേണ്ടവ')}</h3><p>${goal.prefer.filter(id => FOOD[id]).map(id => `${FOOD[id].emoji} ${short(FOOD[id])}`).join(' · ')}</p></div>
      <div class="pp-box pp-bad"><h3>🚫 ${T('Avoid or limit', 'ഒഴിവാക്കേണ്ടവ / കുറയ്ക്കേണ്ടവ')}</h3>
        ${goal.avoid.length ? `<div class="pp-avl">${goal.avoid.map(([ids, en, ml]) => `<p><b>${ids.filter(id => FOOD[id]).map(id => short(FOOD[id])).join(', ')}</b><br><small>${esc(ML_ON ? ml : en)}</small></p>`).join('')}</div>` : `<p>${T('Nothing special to avoid.', 'പ്രത്യേകം ഒഴിവാക്കേണ്ടതില്ല.')}</p>`}
      </div>` : '';
    parts.push(`<section class="pp-page">
      ${brand(T('Balanced Diet Planner', 'സമീകൃതാഹാര പ്ലാനർ'))}
      <div class="pp-hero">
        <div><h1>${title}</h1>
          <p class="pp-who">${personLabel(P).replace(/^./, c => c.toUpperCase())} · ${DIETS[prefs.diet]}${avoids ? ` · ${T('avoids', 'ഒഴിവാക്കുന്നത്')}: ${esc(avoids)}` : ''}</p>
          ${goal ? `<div class="pp-goalchips">${members.map(m => `<span>${m.icon} ${esc(L(m.name))}</span>`).join('')}</div>` : ''}
          <p class="pp-start">${T('Week starting', 'ആഴ്ച തുടങ്ങുന്നത്')}: ____ / ____ / ________ &nbsp;&nbsp; ${T('Weight at start', 'തുടക്കത്തിലെ ഭാരം')}: ______ kg</p>
        </div>
        <div class="pp-ring">${ring}</div>
      </div>
      <div class="pp-kpis">
        ${kpi(`${fmt(avgKcal)}`, T(`kcal / day (need ${fmt(R.kcal)})`, `kcal / ദിവസം (ആവശ്യം ${fmt(R.kcal)})`))}
        ${kpi(`${fmt(week.protein / 7)} ${G}`, T(`protein / day (need ${fmt(R.protein)})`, `പ്രോട്ടീൻ / ദിവസം (ആവശ്യം ${fmt(R.protein)})`))}
        ${kpi(`${fmt(week.fiber / 7)} ${G}`, T(`fibre / day (need ${fmt(R.fiber)})`, `നാര് / ദിവസം (ആവശ്യം ${fmt(R.fiber)})`))}
        ${kpi(`${plan.salt} ${G}`, T('iodised salt / day', 'അയഡിൻ ഉപ്പ് / ദിവസം'))}
        ${kpi(goal?.fluidByDoctor ? '🩺' : `${glasses}`, goal?.fluidByDoctor ? T('fluids as advised', 'നിർദ്ദേശപ്രകാരം വെള്ളം') : T('glasses of water', 'ഗ്ലാസ് വെള്ളം'))}
      </div>
      ${favServed.length ? `<p class="pp-favs">⭐ ${T('Favourites included', 'ഉൾപ്പെടുത്തിയ ഇഷ്ടഭക്ഷണങ്ങൾ')}: ${favServed.map(f => `${esc(f.text)} ×${f.placed}`).join(', ')}</p>` : ''}
      ${goalBox}
      ${o.shop || o.tracker ? '' : howBox}
      ${foot}
    </section>`);
  }

  /* ---- 2. Weekly timetable (landscape) ---- */
  if (o.week) {
    const cell = (d, mk) => {
      const s = plan.days[d][mk];
      if (!s) return '<td class="pp-empty">—</td>';
      const r = RECIPE[s.rid];
      const items = slotItems(s, prefs);
      const base = items.filter(i => i.kind === 'base').sort((a, b) => b.g - a.g).slice(0, 5);
      const adds = items.filter(i => i.kind !== 'base');
      const kc = slotVec(s, prefs).kcal;
      return `<td class="${s.fav ? 'fav' : ''}"><div class="pp-dish">${s.fav ? '⭐ ' : ''}${r.emoji} ${esc(r.name)}</div>
        <div class="pp-ing">${base.map(i => `${short(FOOD[i.id])} <b>${i.g}</b>`).join(' · ')}</div>
        ${adds.length ? `<div class="pp-add">${adds.map(i => `${i.kind === 'energy' ? '⚡' : '🌱'} ${short(FOOD[i.id])} <b>${i.g}</b>`).join(' · ')}</div>` : ''}
        <div class="pp-kc">${fmt(kc)} kcal</div></td>`;
    };
    parts.push(`<section class="pp-page pp-landscape">
      ${brand(T('Weekly timetable', 'ആഴ്ചത്തെ ടൈംടേബിൾ'))}
      <h2 class="pp-h2">🗓️ ${title}</h2>
      <table class="pp-tt">
        <thead><tr><th></th>${DAYS.map(d => `<th>${d}</th>`).join('')}</tr></thead>
        <tbody>${PLAN_MEALS.map(m => `<tr><th class="pp-meal">${m.icon}<br>${m.name}</th>${DAYS.map((_, d) => cell(d, m.k)).join('')}</tr>`).join('')}</tbody>
        <tfoot><tr><th>${T('Total', 'ആകെ')}</th>${dayKcal.map(k => `<td>${fmt(k)} kcal</td>`).join('')}</tr></tfoot>
      </table>
      <p class="pp-legend">${T(`Grams are raw weights for one person · ⭐ favourite · 🌱 boost / side item · ⚡ energy extra · plus ${plan.salt} g iodised salt a day`, `ഗ്രാം = ഒരാൾക്കുള്ള പാകം ചെയ്യാത്ത തൂക്കം · ⭐ ഇഷ്ടഭക്ഷണം · 🌱 ബൂസ്റ്റ് / കൂടെയുള്ളത് · ⚡ ഊർജ കൂട്ട് · ദിവസം ${plan.salt} ഗ്രാം അയഡിൻ ഉപ്പ്`)}</p>
    </section>`);
  }

  /* ---- 3. Day-by-day menus ---- */
  if (o.days) {
    const dayCard = d => `<div class="pp-day">
      <div class="pp-dayhead"><b>${DAYS[d]}</b><span>${fmt(dayKcal[d])} kcal · ${T(`${plan.salt} g salt`, `${plan.salt} ഗ്രാം ഉപ്പ്`)}</span></div>
      <div class="pp-meals">${PLAN_MEALS.map(m => {
        const s = plan.days[d][m.k];
        if (!s) return '';
        const r = RECIPE[s.rid];
        const items = slotItems(s, prefs);
        const dropped = removedItems(r, prefs);
        return `<div class="pp-mealbox">
          <div class="pp-mealname">${m.icon} ${m.name} <span>${fmt(slotVec(s, prefs).kcal)} kcal</span></div>
          <div class="pp-dish">${s.fav ? '⭐ ' : ''}${r.emoji} ${esc(r.name)}</div>
          <ul>${items.map(i => `<li class="${i.kind}"><span>${i.kind === 'base' ? '' : i.kind === 'energy' ? '⚡ ' : '🌱 '}${short(FOOD[i.id])}</span><b>${i.g} ${G}</b></li>`).join('')}</ul>
          ${dropped.length ? `<div class="pp-note">${T(`Made without ${esc(dropped.join(', '))}`, `${esc(dropped.join(', '))} ഇല്ലാതെ`)}</div>` : ''}
          <div class="pp-how">👩‍🍳 ${esc(r.how)}</div>
        </div>`;
      }).join('')}</div>
    </div>`;
    for (let d = 0; d < 7; d += 2) {
      parts.push(`<section class="pp-page">
        ${brand(T('Day-by-day menu', 'ഓരോ ദിവസത്തെയും മെനു'))}
        ${dayCard(d)}${d + 1 < 7 ? dayCard(d + 1) : ''}
        ${foot}
      </section>`);
    }
  }

  /* ---- 4. Shopping list ---- */
  if (o.shop) {
    const { byGroup, qty } = planShopping(plan);
    parts.push(`<section class="pp-page">
      ${brand(T('Shopping list', 'സാധനപ്പട്ടിക'))}
      <h2 class="pp-h2">🛒 ${T('Weekly shopping list', 'ആഴ്ചത്തെ സാധനപ്പട്ടിക')} <small>${T('raw weights, one person, 7 days', 'പാകം ചെയ്യാത്ത തൂക്കം, ഒരാൾ, 7 ദിവസം')}</small></h2>
      <div class="pp-shop">${Object.keys(GROUPS).filter(g => byGroup[g]).map(g => `<div class="pp-shopg">
        <h4>${GROUPS[g].icon} ${GROUPS[g].name}</h4>
        ${byGroup[g].sort((a, b) => b[1] - a[1]).map(([f, gr]) => `<div class="pp-shopi"><span class="pp-box-tick"></span><span>${f.emoji} ${short(f)}</span><b>${qty(gr)}</b></div>`).join('')}
      </div>`).join('')}</div>
      <p class="pp-legend">${T('Tip: buy fish, leafy greens and fruit twice a week so they stay fresh.', 'നിർദ്ദേശം: മീൻ, ഇലക്കറി, പഴം എന്നിവ പുതുമയോടെ കിട്ടാൻ ആഴ്ചയിൽ രണ്ടു തവണ വാങ്ങുക.')}</p>
      ${o.tracker ? '' : howBox}
      ${foot}
    </section>`);
  }

  /* ---- 5. Nutrient report ---- */
  if (o.nutri) {
    const row = n => {
      const isReq = req.includes(n.id);
      const gLim = MAX[n.id] != null && !isReq;
      const perDay = week[n.id] / 7;
      const target = gLim ? MAX[n.id] : R[n.id];
      const p = target ? perDay / target * 100 : 0;
      const isLimit = n.limit || gLim;
      let st, cls;
      if (isLimit) { st = p > 100 ? T('Over limit', 'പരിധി കവിഞ്ഞു') : T('Within limit', 'പരിധിക്കുള്ളിൽ'); cls = p > 100 ? 'bad' : 'ok'; }
      else if (n.id === 'vitD' && p < 100) { st = T('+ sunlight', '+ വെയിൽ'); cls = 'sun'; }
      else if (!isReq) { st = T('Not targeted', 'ലക്ഷ്യമിടുന്നില്ല'); cls = 'nd'; }
      else if (p >= metThreshold(n.id) * 100) { st = T('Met', 'ലഭിച്ചു'); cls = 'ok'; }
      else { st = T('Low', 'കുറവ്'); cls = p >= 70 ? 'mid' : 'bad'; }
      return `<tr class="${cls}"><td>${esc(n.name)}</td><td class="num">${fmt(target)} ${n.unit}${isLimit ? ` <small>${T('max', 'പരമാവധി')}</small>` : ''}</td><td class="num">${fmt(perDay)} ${n.unit}</td>
        <td class="pp-barc"><span class="pp-bar"><i style="width:${Math.min(p, 100)}%"></i></span><span class="pct">${fmtPct(p)}</span></td><td class="st">${st}</td></tr>`;
    };
    parts.push(`<section class="pp-page">
      ${brand(T('Nutrient report', 'പോഷക റിപ്പോർട്ട്'))}
      <h2 class="pp-h2">📊 ${T('Nutrient report & daily needs', 'പോഷക റിപ്പോർട്ടും ദൈനംദിന ആവശ്യവും')} <small>${T(`for ${personLabel(P)} · average per day over the week`, `${personLabel(P, false, 'dat')} · ആഴ്ചയിലെ ദിവസ ശരാശരി`)}</small></h2>
      <div class="pp-nutri">${CAT_ORDER.map(c => `<table class="pp-nt">
        <thead><tr><th>${CATEGORIES[c].icon} ${CATEGORIES[c].name}</th><th class="num">${T('Daily need', 'ദൈനംദിന ആവശ്യം')}</th><th class="num">${T('Plan gives', 'പ്ലാൻ നൽകുന്നത്')}</th><th>%</th><th></th></tr></thead>
        <tbody>${NUTRIENTS.filter(n => n.cat === c).map(row).join('')}</tbody></table>`).join('')}</div>
      <p class="pp-legend">${T('Needs: ICMR-NIN 2020 (adjusted for the health goals). Choline, vitamins E & K, B5 and iodine count as met at 75% because many foods have no recorded value.', 'ആവശ്യങ്ങൾ: ICMR-NIN 2020 (ആരോഗ്യ ലക്ഷ്യങ്ങൾക്കനുസരിച്ച് ക്രമീകരിച്ചത്). പല ഭക്ഷണങ്ങളിലും മൂല്യം രേഖപ്പെടുത്താത്തതിനാൽ കോളിൻ, വിറ്റാമിൻ E, K, B5, അയഡിൻ എന്നിവ 75%-ൽ ലഭിച്ചതായി കണക്കാക്കുന്നു.')}</p>
      ${foot}
    </section>`);
  }

  /* ---- 6. Expert notes ---- */
  if (o.notes) {
    parts.push(`<section class="pp-page">
      ${brand(T('Expert notes', 'വിദഗ്ധ കുറിപ്പുകൾ'))}
      <h2 class="pp-h2">🩺 ${T('Expert notes for this plan', 'ഈ പ്ലാനിനുള്ള വിദഗ്ധ കുറിപ്പുകൾ')}</h2>
      <div class="pp-notes">${adv.map(([e, t]) => `<div class="pp-tip"><span>${e}</span><div>${t}</div></div>`).join('')}</div>
      <div class="pp-box pp-warn">⚕️ ${T('This plan is general dietary guidance. People with medical conditions, pregnancy, or on medicines should review it with their doctor or dietitian.', 'ഈ പ്ലാൻ പൊതുവായ ഭക്ഷണ നിർദ്ദേശമാണ്. രോഗാവസ്ഥകളുള്ളവരും ഗർഭിണികളും മരുന്ന് കഴിക്കുന്നവരും ഡോക്ടറുമായോ ഡയറ്റീഷ്യനുമായോ ഇത് പരിശോധിക്കണം.')}</div>
      ${foot}
    </section>`);
  }

  /* ---- 7. Tracker ---- */
  if (o.tracker) {
    const box = '<span class="pp-box-tick"></span>';
    const water = goal?.fluidByDoctor ? 0 : Math.min(glasses, 12);
    parts.push(`<section class="pp-page">
      ${brand(T('Weekly tracker', 'ആഴ്ചത്തെ ട്രാക്കർ'))}
      <h2 class="pp-h2">✅ ${T('My weekly tracker', 'എന്റെ ആഴ്ചത്തെ ട്രാക്കർ')} <small>${T('tick each box as you go', 'ചെയ്യുന്നതനുസരിച്ച് ഓരോ ബോക്സും ടിക്ക് ചെയ്യുക')}</small></h2>
      ${howBox}
      <table class="pp-track">
        <thead><tr><th>${T('Day', 'ദിവസം')}</th>${PLAN_MEALS.map(m => `<th>${m.icon}<br>${m.name}</th>`).join('')}<th>💧 ${goal?.fluidByDoctor ? T('Fluids (ml)', 'വെള്ളം (ml)') : T('Water (glasses)', 'വെള്ളം (ഗ്ലാസ്)')}</th><th>🚶 ${T('Exercise', 'വ്യായാമം')}</th><th>😴 ${T('Sleep (h)', 'ഉറക്കം (മ.)')}</th><th>${T('Notes', 'കുറിപ്പുകൾ')}</th></tr></thead>
        <tbody>${DAYS.map(d => `<tr><th>${d}</th>${PLAN_MEALS.map(() => `<td class="c">${box}</td>`).join('')}
          <td class="pp-water">${water ? Array.from({ length: water }, () => '<i></i>').join('') : ''}</td><td class="c">${box}</td><td></td><td></td></tr>`).join('')}</tbody>
      </table>
      <div class="pp-2col pp-measure">
        <div class="pp-box"><h3>⚖️ ${T('Measurements', 'അളവുകൾ')}</h3>
          <p>${T('Weight at start', 'തുടക്കത്തിലെ ഭാരം')}: ________ kg &nbsp; ${T('at end', 'അവസാനം')}: ________ kg</p>
          ${members.some(m => ['diabetes'].includes(m.id)) ? `<p>${T('Fasting sugar', 'ഫാസ്റ്റിംഗ് ഷുഗർ')}: ______ → ______ mg/dL</p>` : ''}
          ${members.some(m => ['bp', 'ckd', 'heart', 'elderly'].includes(m.id)) ? `<p>${T('Blood pressure', 'രക്തസമ്മർദ്ദം')}: ______ → ______ mmHg</p>` : ''}
          <p>${T('Energy level (1–5)', 'ഊർജനില (1–5)')}: ____ → ____</p></div>
        <div class="pp-box"><h3>📝 ${T('My notes for next week', 'അടുത്ത ആഴ്ചയ്ക്കുള്ള കുറിപ്പുകൾ')}</h3><div class="pp-lines"><i></i><i></i><i></i><i></i></div></div>
      </div>
      ${foot}
    </section>`);
  }

  return `<div class="pp-doc ${ML_ON ? 'ml' : ''}">${parts.join('')}</div>`;
}

function howToFollow(plan, goal, glasses) {
  const how = [
    T('Follow the timetable meal by meal. Days can be swapped, but keep the whole week: the nutrients are balanced over 7 days.', 'ടൈംടേബിൾ അനുസരിച്ച് ഓരോ നേരവും കഴിക്കുക. ദിവസങ്ങൾ മാറ്റാം, പക്ഷേ ആഴ്ച മുഴുവൻ പിന്തുടരുക: പോഷകങ്ങൾ 7 ദിവസം കൊണ്ടാണ് സന്തുലിതമാകുന്നത്.'),
    T('Weights are raw (uncooked) amounts for one person. A kitchen scale helps in the first week; after that you will know the portions by eye.', 'തൂക്കങ്ങൾ ഒരാൾക്കുള്ള പാകം ചെയ്യാത്ത അളവുകളാണ്. ആദ്യ ആഴ്ച അടുക്കളത്തുലാസ് ഉപയോഗിക്കുക; പിന്നീട് കണ്ടാൽ അളവ് അറിയാം.'),
    T('🌱 Boost items are small extras (greens, seeds, fruit) that complete the week\'s nutrients. Do not skip them.', '🌱 ബൂസ്റ്റ് ഇനങ്ങൾ ആഴ്ചയിലെ പോഷകങ്ങൾ പൂർത്തിയാക്കുന്ന ചെറിയ കൂട്ടിച്ചേർക്കലുകളാണ് (ഇലക്കറി, വിത്തുകൾ, പഴം). ഒഴിവാക്കരുത്.'),
    T(`Use about ${plan.salt} g of iodised salt a day in cooking (1 level teaspoon ≈ 5 g). No extra salt, pickles or papadam.`, `പാചകത്തിൽ ദിവസം ഏകദേശം ${plan.salt} ഗ്രാം അയഡിൻ ഉപ്പ് (1 നിരപ്പ് ടീസ്പൂൺ ≈ 5 ഗ്രാം). അധിക ഉപ്പ്, അച്ചാർ, പപ്പടം വേണ്ട.`),
    goal?.fluidByDoctor ? T('Fluids: drink only the amount your doctor advises.', 'വെള്ളം: ഡോക്ടർ നിർദ്ദേശിക്കുന്ന അളവിൽ മാത്രം.') : T(`Drink about ${glasses} glasses of water a day.`, `ദിവസം ഏകദേശം ${glasses} ഗ്ലാസ് വെള്ളം കുടിക്കുക.`),
    T('Use the tracker page to tick each meal. Review progress at the end of the week and print a new plan.', 'ഓരോ ഭക്ഷണവും ട്രാക്കർ പേജിൽ ടിക്ക് ചെയ്യുക. ആഴ്ചാവസാനം പുരോഗതി വിലയിരുത്തി പുതിയ പ്ലാൻ പ്രിന്റ് ചെയ്യുക.'),
  ];
  return `<div class="pp-box pp-how"><h3>📌 ${T('How to follow this plan', 'ഈ പ്ലാൻ പിന്തുടരേണ്ട വിധം')}</h3><ol>${how.map(h => `<li>${h}</li>`).join('')}</ol></div>`;
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-pr-go]')) doPrint();
});
