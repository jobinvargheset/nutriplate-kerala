/* ================================================================
   NutriPlate Kerala: Health readings ("My Health" tab)
   Weight, BMI, blood sugar, BP, haemoglobin and creatinine over time,
   with simple graphs, what each number means, and plan adjustments:
     • weight not moving → eat a little less (person.kcalAdj)
     • a reading in the disease range → suggest the matching health goal
   Stored in localStorage 'np_readings': { [personId]: [reading] }
   reading = { d:'YYYY-MM-DD', w, fs, pp, a1c, sys, dia, hb, cr }
   Height (cm) lives on the person: person.height.
   ================================================================ */
'use strict';

const rd = { tip: null };
const RD_FIELDS = [
  { k: 'w', name: ['Weight', 'ശരീരഭാരം'], unit: 'kg', step: 0.1, min: 2, max: 250 },
  { k: 'fs', name: ['Fasting sugar', 'വെറുംവയറ്റിലെ ഷുഗർ'], unit: 'mg/dL', step: 1, min: 30, max: 600 },
  { k: 'pp', name: ['Sugar 2 h after food', 'ഭക്ഷണശേഷം 2 മണിക്കൂർ ഷുഗർ'], unit: 'mg/dL', step: 1, min: 30, max: 700 },
  { k: 'a1c', name: ['HbA1c', 'HbA1c'], unit: '%', step: 0.1, min: 3, max: 18 },
  { k: 'sys', name: ['BP upper (systolic)', 'BP മുകളിലെ (സിസ്റ്റോളിക്)'], unit: 'mmHg', step: 1, min: 60, max: 260 },
  { k: 'dia', name: ['BP lower (diastolic)', 'BP താഴത്തെ (ഡയസ്റ്റോളിക്)'], unit: 'mmHg', step: 1, min: 30, max: 160 },
  { k: 'hb', name: ['Haemoglobin', 'ഹീമോഗ്ലോബിൻ'], unit: 'g/dL', step: 0.1, min: 3, max: 22 },
  { k: 'cr', name: ['Creatinine', 'ക്രിയാറ്റിനിൻ'], unit: 'mg/dL', step: 0.01, min: 0.1, max: 15 },
];
const RD_BY = Object.fromEntries(RD_FIELDS.map(f => [f.k, f]));

const rdPid = () => (typeof activeMemberId === 'function' ? activeMemberId() : 'me');
function readingsOf(pid = rdPid()) { return (store.get('np_readings', {})[pid] || []).slice().sort((a, b) => a.d.localeCompare(b.d)); }
function saveReadings(list, pid = rdPid()) { const all = store.get('np_readings', {}); all[pid] = list; if (!list.length) delete all[pid]; store.set('np_readings', all); }
const latest = (list, k) => { for (let i = list.length - 1; i >= 0; i--) if (list[i][k] != null) return list[i]; return null; };
const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 864e5);

/* ---------- what a number means (status: good / warn / bad) ---------- */
function bmiOf(w, p) { const h = +p.height; return h > 50 && w ? w / (h / 100) ** 2 : null; }
function hbLow(p) { return p.status === 'preg' ? 11 : p.age < 12 ? 11.5 : p.sex === 'f' || p.age < 15 ? 12 : 13; }
/** CKD-EPI 2021 eGFR (adults) from creatinine */
function egfr(cr, p) {
  if (!cr || p.age < 18) return null;
  const f = p.sex === 'f', k = f ? 0.7 : 0.9, a = f ? -0.241 : -0.302, x = cr / k;
  return 142 * Math.min(x, 1) ** a * Math.max(x, 1) ** -1.2 * 0.9938 ** p.age * (f ? 1.012 : 1);
}
function judge(k, v, p, r) {
  const S = (s, en, ml, goal) => ({ s, t: T(en, ml), goal });
  if (v == null) return null;
  switch (k) {
    case 'bmi':
      if (p.age < 18) return S('good', 'Children: BMI is judged on growth charts; ask the paediatrician.', 'കുട്ടികളുടെ BMI വളർച്ചാ ചാർട്ടിലാണ് നോക്കുന്നത്; ഡോക്ടറോട് ചോദിക്കുക.');
      if (v < 18.5) return S('warn', 'Underweight (Asian BMI cut-offs)', 'ഭാരക്കുറവ് (ഏഷ്യൻ BMI അളവുകോൽ)', 'weightgain');
      if (v < 23) return S('good', 'Healthy weight (18.5–22.9)', 'ആരോഗ്യകരമായ ഭാരം (18.5–22.9)');
      if (v < 25) return S('warn', 'Overweight (23–24.9 for Indians)', 'അമിതഭാരം (ഇന്ത്യക്കാർക്ക് 23–24.9)', 'weightloss');
      return S('bad', 'Obese (25 or more for Indians)', 'പൊണ്ണത്തടി (ഇന്ത്യക്കാർക്ക് 25-ൽ കൂടുതൽ)', 'weightloss');
    case 'fs':
      if (v < 70) return S('bad', 'Low sugar: eat something sweet now and tell your doctor', 'ഷുഗർ കുറവ്: ഉടൻ മധുരമുള്ളത് കഴിക്കുക, ഡോക്ടറെ അറിയിക്കുക');
      if (v < 100) return S('good', 'Normal (below 100)', 'സാധാരണം (100-ൽ താഴെ)');
      if (v < 126) return S('warn', 'Prediabetes range (100–125)', 'പ്രീ-ഡയബറ്റിസ് (100–125)', 'diabetes');
      return S('bad', 'Diabetes range (126 or more)', 'പ്രമേഹ നില (126-ൽ കൂടുതൽ)', 'diabetes');
    case 'pp':
      if (v < 140) return S('good', 'Normal (below 140)', 'സാധാരണം (140-ൽ താഴെ)');
      if (v < 200) return S('warn', 'Prediabetes range (140–199)', 'പ്രീ-ഡയബറ്റിസ് (140–199)', 'diabetes');
      return S('bad', 'Diabetes range (200 or more)', 'പ്രമേഹ നില (200-ൽ കൂടുതൽ)', 'diabetes');
    case 'a1c':
      if (v < 5.7) return S('good', 'Normal (below 5.7%)', 'സാധാരണം (5.7%-ൽ താഴെ)');
      if (v < 6.5) return S('warn', 'Prediabetes (5.7–6.4%)', 'പ്രീ-ഡയബറ്റിസ് (5.7–6.4%)', 'diabetes');
      return S('bad', v < 7 ? 'Diabetes range; under 7% is a good control target' : 'Diabetes, not well controlled (aim for under 7%)', v < 7 ? 'പ്രമേഹ നില; 7%-ൽ താഴെ നല്ല നിയന്ത്രണം' : 'പ്രമേഹം നന്നായി നിയന്ത്രണത്തിലല്ല (7%-ൽ താഴെ ലക്ഷ്യം)', 'diabetes');
    case 'bp': {
      const [s, d] = v;
      if (s >= 180 || d >= 120) return S('bad', 'Very high: see a doctor today', 'വളരെ കൂടുതൽ: ഇന്നുതന്നെ ഡോക്ടറെ കാണുക', 'bp');
      if (s >= 140 || d >= 90) return S('bad', 'High blood pressure (140/90 or more)', 'ഉയർന്ന രക്തസമ്മർദ്ദം (140/90-ൽ കൂടുതൽ)', 'bp');
      if (s >= 120 || d >= 80) return S('warn', 'Above normal (120–139 / 80–89): cut salt', 'സാധാരണയിലും കൂടുതൽ (120–139 / 80–89): ഉപ്പ് കുറയ്ക്കുക', 'bp');
      if (s < 90) return S('warn', 'Low BP: drink water; see a doctor if dizzy', 'BP കുറവ്: വെള്ളം കുടിക്കുക; തലകറക്കമുണ്ടെങ്കിൽ ഡോക്ടറെ കാണുക');
      return S('good', 'Normal (below 120/80)', 'സാധാരണം (120/80-ൽ താഴെ)');
    }
    case 'hb': {
      const lo = hbLow(p);
      if (v < lo - 3) return S('bad', `Severe anaemia (normal is ${lo} or more): see a doctor`, `കടുത്ത വിളർച്ച (സാധാരണ ${lo}-ൽ കൂടുതൽ): ഡോക്ടറെ കാണുക`, 'anaemia');
      if (v < lo) return S('warn', `Anaemia (normal is ${lo} or more)`, `വിളർച്ച (സാധാരണ ${lo}-ൽ കൂടുതൽ)`, 'anaemia');
      return S('good', `Normal (${lo} or more)`, `സാധാരണം (${lo}-ൽ കൂടുതൽ)`);
    }
    case 'cr': {
      const e = egfr(v, p);
      const hi = p.sex === 'f' ? 1.1 : 1.3;
      if (e != null) {
        if (e < 60) return S('bad', `Kidney function low (eGFR ${Math.round(e)}): see a doctor; the kidney plan may suit`, `വൃക്കയുടെ പ്രവർത്തനം കുറവ് (eGFR ${Math.round(e)}): ഡോക്ടറെ കാണുക; വൃക്ക പ്ലാൻ അനുയോജ്യമായേക്കാം`, 'ckd');
        if (e < 90 && v > hi) return S('warn', `Slightly high (eGFR ${Math.round(e)}): repeat the test and drink enough water`, `അൽപം കൂടുതൽ (eGFR ${Math.round(e)}): ടെസ്റ്റ് ആവർത്തിക്കുക, ആവശ്യത്തിന് വെള്ളം കുടിക്കുക`);
        return S('good', `Normal (eGFR ${Math.round(e)})`, `സാധാരണം (eGFR ${Math.round(e)})`);
      }
      return v > hi ? S('warn', 'Above the usual range: ask your doctor', 'സാധാരണ പരിധിക്ക് മുകളിൽ: ഡോക്ടറോട് ചോദിക്കുക') : S('good', 'In the usual range', 'സാധാരണ പരിധിയിൽ');
    }
  }
  return null;
}

/* ---------- weight trend → energy adjustment ---------- */
function weightAdvice(list, p) {
  const ws = list.filter(r => r.w != null);
  if (ws.length < 2) return null;
  const last = ws[ws.length - 1];
  const base = [...ws].reverse().find(r => daysBetween(r.d, last.d) >= 21) || null;
  if (!base) return { msg: T('Keep weighing once a week, same time, before breakfast. Advice appears after 3 weeks of readings.', 'ആഴ്ചയിലൊരിക്കൽ, ഒരേ സമയം, പ്രാതലിന് മുമ്പ് ഭാരം നോക്കുക. 3 ആഴ്ചത്തെ അളവുകൾക്ക് ശേഷം നിർദേശം കാണിക്കും.') };
  const weeks = daysBetween(base.d, last.d) / 7, perWk = (last.w - base.w) / weeks;
  const ids = goalIds(state.prefs), bmi = bmiOf(last.w, p);
  const wantLoss = ids.includes('weightloss') || (bmi != null && bmi >= 23 && p.age >= 18 && !ids.includes('weightgain') && p.status !== 'preg');
  const wantGain = ids.includes('weightgain') || (bmi != null && bmi < 18.5 && p.age >= 18);
  const adj = p.kcalAdj || 1;
  const ch = `${perWk >= 0 ? '+' : ''}${perWk.toFixed(2)} kg/${T('week', 'ആഴ്ച')}`;
  // after a change, give it 3 weeks before judging again
  if (p.kcalAdjOn && daysBetween(p.kcalAdjOn, last.d) < 21) {
    const left = 21 - Math.max(0, daysBetween(p.kcalAdjOn, todayIso()));
    return { good: true, msg: T(`Energy was changed on ${parseDate(p.kcalAdjOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}. Follow the new plan and keep weighing weekly; the next check is in about ${Math.max(1, left)} days.`, `${parseDate(p.kcalAdjOn).toLocaleDateString('ml-IN', { day: 'numeric', month: 'short' })}-ന് ഊർജ്ജം മാറ്റി. പുതിയ പ്ലാൻ പിന്തുടർന്ന് ആഴ്ചതോറും ഭാരം നോക്കുക; അടുത്ത പരിശോധന ഏകദേശം ${Math.max(1, left)} ദിവസത്തിനുള്ളിൽ.`) };
  }
  if (wantLoss) {
    if (perWk > -0.15 && adj > 0.81) return { msg: T(`Weight is not coming down (${ch} over ${Math.round(weeks)} weeks). Eat about 10% less: smaller rice portions, no second helping.`, `ഭാരം കുറയുന്നില്ല (${Math.round(weeks)} ആഴ്ചയിൽ ${ch}). ഏകദേശം 10% കുറച്ച് കഴിക്കുക: ചോറിന്റെ അളവ് കുറയ്ക്കുക, രണ്ടാമത് വിളമ്പരുത്.`), adj: Math.max(0.8, adj - 0.1) };
    if (perWk < -1) return { msg: T(`Losing too fast (${ch}). Aim for ½–1 kg a week to keep muscle; eat a little more.`, `വളരെ വേഗം കുറയുന്നു (${ch}). പേശി നിലനിർത്താൻ ആഴ്ചയിൽ ½–1 കിലോ മതി; അൽപം കൂടുതൽ കഴിക്കുക.`), adj: Math.min(1.2, adj + 0.05) };
    return { good: true, msg: T(`Good progress: ${ch}. Keep going.`, `നല്ല പുരോഗതി: ${ch}. തുടരുക.`) };
  }
  if (wantGain) {
    if (perWk < 0.1 && adj < 1.19) return { msg: T(`Weight is not going up (${ch}). Eat about 10% more: an extra snack of banana, milk, peanuts or egg.`, `ഭാരം കൂടുന്നില്ല (${ch}). ഏകദേശം 10% കൂടുതൽ കഴിക്കുക: പഴം, പാൽ, കടല, മുട്ട എന്നിവ കൊണ്ട് ഒരു അധിക ലഘുഭക്ഷണം.`), adj: Math.min(1.2, adj + 0.1) };
    return { good: true, msg: T(`Gaining steadily: ${ch}.`, `ക്രമമായി കൂടുന്നു: ${ch}.`) };
  }
  if (Math.abs(perWk) > 0.5 && p.status !== 'preg' && p.age >= 18) return { msg: T(`Weight is changing fast without a goal (${ch}). If you are not trying, see a doctor.`, `ലക്ഷ്യമില്ലാതെ ഭാരം വേഗത്തിൽ മാറുന്നു (${ch}). മനഃപൂർവമല്ലെങ്കിൽ ഡോക്ടറെ കാണുക.`) };
  return { good: true, msg: T(`Weight is steady (${ch}).`, `ഭാരം സ്ഥിരമാണ് (${ch}).`) };
}
function setKcalAdj(v) {
  const p = state.person;
  if (Math.abs(v - 1) < 0.01) { delete p.kcalAdj; delete p.kcalAdjOn; } else { p.kcalAdj = Math.round(v * 100) / 100; p.kcalAdjOn = todayIso(); }
  onProfileChange();
  if (typeof famSynced === 'function') famSynced();
  render();
  toast(T(`Daily energy is now ${fmt(state.R.kcal)} kcal. Re-plan the week to use it.`, `ദിവസ ഊർജ്ജം ഇനി ${fmt(state.R.kcal)} kcal. ഉപയോഗിക്കാൻ ആഴ്ച വീണ്ടും പ്ലാൻ ചെയ്യുക.`));
}

/* ---------- graph: one reading over time, with the healthy band ---------- */
function rdChart(list, keys, band, opts = {}) {
  const pts = keys.map(k => list.filter(r => r[k] != null).map(r => ({ d: r.d, v: r[k] })));
  const all = pts.flat();
  if (all.length < 2) return '';
  const W = 600, H = 170, L0 = 40, R0 = opts.labels ? 64 : 14, T0 = 10, B0 = 24;
  const t0 = parseDate(all.reduce((a, p) => p.d < a ? p.d : a, all[0].d)), t1 = parseDate(all.reduce((a, p) => p.d > a ? p.d : a, all[0].d));
  const span = Math.max(1, t1 - t0);
  let lo = Math.min(...all.map(p => p.v), band ? band[0] : Infinity), hi = Math.max(...all.map(p => p.v), band ? band[1] : -Infinity);
  const pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
  const x = d => L0 + (parseDate(d) - t0) / span * (W - L0 - R0);
  const y = v => T0 + (hi - v) / (hi - lo) * (H - T0 - B0);
  const ticks = [lo + pad, (lo + hi) / 2, hi - pad];
  const COL = ['#16865a', '#7c5cd6'];
  const fmtV = v => (Math.abs(v) < 10 ? v.toFixed(1) : Math.round(v)).toString();
  const dl = s => parseDate(s).toLocaleDateString(ML_ON ? 'ml-IN' : 'en-IN', { day: 'numeric', month: 'short' });
  return `<svg class="rd-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.title || '')}">
    ${band ? `<rect x="${L0}" y="${y(band[1])}" width="${W - L0 - R0}" height="${Math.max(0, y(band[0]) - y(band[1]))}" fill="#16865a" opacity=".09"/>
      <text x="${W - R0 - 4}" y="${y(band[1]) + 12}" text-anchor="end" class="rd-band">${T('healthy range', 'ആരോഗ്യകരമായ പരിധി')}</text>` : ''}
    ${ticks.map(v => `<line x1="${L0}" x2="${W - R0}" y1="${y(v)}" y2="${y(v)}" class="rd-grid"/><text x="${L0 - 6}" y="${y(v) + 4}" text-anchor="end" class="rd-ax">${fmtV(v)}</text>`).join('')}
    <text x="${L0}" y="${H - 6}" class="rd-ax">${dl(isoDate(t0))}</text><text x="${W - R0}" y="${H - 6}" text-anchor="end" class="rd-ax">${dl(isoDate(t1))}</text>
    ${pts.map((ps, i) => ps.length ? `<polyline fill="none" stroke="${COL[i]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${ps.map(p => `${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}"/>
      ${ps.map(p => `<circle cx="${x(p.d).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4" fill="${COL[i]}" stroke="#fff" stroke-width="2"/>
        <circle cx="${x(p.d).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="14" fill="transparent" data-rd-pt="${esc(`${dl(p.d)} · ${opts.labels ? opts.labels[i] + ' ' : ''}${fmtV(p.v)} ${opts.unit || ''}`)}"/>`).join('')}
      ${opts.labels ? `<text x="${x(ps[ps.length - 1].d) + 8}" y="${y(ps[ps.length - 1].v) + 4}" class="rd-ax rd-lab">${esc(opts.labels[i])}</text>` : ''}` : '').join('')}
  </svg>`;
}

/* ---------- page ---------- */
function renderReadings() {
  const app = $('#app');
  const p = state.person, list = readingsOf();
  const today = todayIso();
  const lw = latest(list, 'w'), bmi = lw ? bmiOf(lw.w, p) : null;
  const ids = goalIds(state.prefs);
  const cards = [];
  const card = (title, valueHtml, j, chart, extra = '') => cards.push(`<div class="panel rd-card">
      <div class="rd-head"><h4>${title}</h4><div class="rd-val">${valueHtml}</div></div>
      ${j ? `<div class="rd-judge ${j.s}">${j.s === 'good' ? '✅' : j.s === 'warn' ? '⚠️' : '🔴'} ${j.t}
        ${j.goal && !ids.includes(j.goal) && GOAL[j.goal] ? `<button class="btn btn-sm btn-ghost" data-rd-goal="${j.goal}">＋ ${T('Add goal', 'ലക്ഷ്യം ചേർക്കുക')}: ${esc(L(GOAL[j.goal].name))}</button>` : ''}</div>` : ''}
      ${extra}${chart}</div>`);
  // weight & BMI
  if (lw) {
    const adv = weightAdvice(list, p);
    const bmiBand = p.height > 50 ? [18.5 * (p.height / 100) ** 2, 22.9 * (p.height / 100) ** 2] : null;
    card(`⚖️ ${T('Weight', 'ശരീരഭാരം')}`, `<b>${lw.w} kg</b>${bmi ? `<small>BMI ${bmi.toFixed(1)}</small>` : ''}`,
      bmi ? judge('bmi', bmi, p) : null, rdChart(list, ['w'], p.age >= 18 ? bmiBand : null, { unit: 'kg', title: T('Weight over time', 'ഭാരത്തിലെ മാറ്റം') }),
      `${!(p.height > 50) ? `<p class="hint">${T('Add your height below to see BMI.', 'BMI കാണാൻ താഴെ ഉയരം ചേർക്കുക.')}</p>` : ''}
       ${adv ? `<div class="rd-adv ${adv.good ? 'good' : ''}">📉 ${adv.msg}${adv.adj ? ` <button class="btn btn-sm btn-primary" data-rd-adj="${adv.adj}">${T(`Set daily energy to ${fmt(computeRDA({ ...p, kcalAdj: adv.adj }).kcal)} kcal`, `ദിവസ ഊർജ്ജം ${fmt(computeRDA({ ...p, kcalAdj: adv.adj }).kcal)} kcal ആക്കുക`)}</button>` : ''}</div>` : ''}`);
  }
  // sugar
  const ls = latest(list, 'fs'), lp = latest(list, 'pp'), la = latest(list, 'a1c');
  if (ls || lp || la) {
    const worst = [ls && judge('fs', ls.fs, p), lp && judge('pp', lp.pp, p), la && judge('a1c', la.a1c, p)].filter(Boolean).sort((a, b) => ['good', 'warn', 'bad'].indexOf(b.s) - ['good', 'warn', 'bad'].indexOf(a.s))[0];
    card(`🩸 ${T('Blood sugar', 'രക്തത്തിലെ ഷുഗർ')}`, [ls && `<b>${ls.fs}</b><small>${T('fasting', 'വെറുംവയർ')}</small>`, lp && `<b>${lp.pp}</b><small>${T('after food', 'ഭക്ഷണശേഷം')}</small>`, la && `<b>${la.a1c}%</b><small>HbA1c</small>`].filter(Boolean).join(''),
      worst, (list.filter(r => r.fs != null).length >= 2 ? rdChart(list, ['fs'], [70, 99], { unit: 'mg/dL', title: T('Fasting sugar', 'വെറുംവയറ്റിലെ ഷുഗർ') }) : '')
        + (list.filter(r => r.a1c != null).length >= 2 ? `<small class="rd-sub">HbA1c</small>${rdChart(list, ['a1c'], [4, 5.6], { unit: '%', title: 'HbA1c' })}` : ''));
  }
  const lb = list.slice().reverse().find(r => r.sys != null && r.dia != null);
  if (lb) card(`💓 ${T('Blood pressure', 'രക്തസമ്മർദ്ദം')}`, `<b>${lb.sys}/${lb.dia}</b><small>mmHg</small>`, judge('bp', [lb.sys, lb.dia], p),
    rdChart(list, ['sys', 'dia'], null, { unit: 'mmHg', labels: [T('upper', 'മുകളിൽ'), T('lower', 'താഴെ')], title: T('Blood pressure', 'രക്തസമ്മർദ്ദം') }));
  const lh = latest(list, 'hb');
  if (lh) card(`🔴 ${T('Haemoglobin', 'ഹീമോഗ്ലോബിൻ')}`, `<b>${lh.hb}</b><small>g/dL</small>`, judge('hb', lh.hb, p), rdChart(list, ['hb'], [hbLow(p), hbLow(p) + 4], { unit: 'g/dL', title: T('Haemoglobin', 'ഹീമോഗ്ലോബിൻ') }));
  const lc = latest(list, 'cr');
  if (lc) card(`🫘 ${T('Creatinine (kidney)', 'ക്രിയാറ്റിനിൻ (വൃക്ക)')}`, `<b>${lc.cr}</b><small>mg/dL</small>`, judge('cr', lc.cr, p), rdChart(list, ['cr'], p.sex === 'f' ? [0.6, 1.1] : [0.7, 1.3], { unit: 'mg/dL', title: T('Creatinine', 'ക്രിയാറ്റിനിൻ') }));

  app.innerHTML = `
    <div class="page-head"><div>
      <h1>${T('My <span>health readings</span>', 'എന്റെ <span>ആരോഗ്യ അളവുകൾ</span>')}</h1>
      <p>${T('Note weight weekly and test results monthly. The graphs show the trend, each number is explained, and the plan adjusts when the trend asks for it.', 'ഭാരം ആഴ്ചതോറും, ടെസ്റ്റ് ഫലങ്ങൾ മാസംതോറും രേഖപ്പെടുത്തുക. ഗ്രാഫ് മാറ്റം കാണിക്കും, ഓരോ അളവും വിശദീകരിക്കും, ആവശ്യമെങ്കിൽ പ്ലാൻ ക്രമീകരിക്കും.')}</p>
    </div>${typeof memberSwitchHtml === 'function' ? memberSwitchHtml() : ''}</div>
    <div class="rd-layout">
      <aside class="panel panel-pad rd-form">
        <h3>＋ ${T('Add a reading', 'ഒരു അളവ് ചേർക്കുക')}</h3>
        <p class="hint">${T('Fill only what you measured. Values from a lab report or a home machine are fine.', 'അളന്നത് മാത്രം നൽകുക. ലാബ് റിപ്പോർട്ടിലെയോ വീട്ടിലെ മെഷീനിലെയോ അളവുകൾ മതി.')}</p>
        <label class="rd-f"><span>${T('Date', 'തീയതി')}</span><input type="date" id="rdDate" value="${today}" max="${today}"></label>
        <label class="rd-f"><span>${T('Height', 'ഉയരം')} <small>cm</small></span><input type="number" id="rdHeight" min="40" max="230" step="1" value="${p.height || ''}" placeholder="${T('e.g. 165', 'ഉദാ: 165')}"></label>
        ${RD_FIELDS.map(f => `<label class="rd-f"><span>${esc(L(f.name))} <small>${f.unit}</small></span><input type="number" data-rd-in="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" inputmode="decimal"></label>`).join('')}
        <button class="btn btn-primary" data-rd-save style="width:100%;margin-top:10px">💾 ${T('Save reading', 'അളവ് സേവ് ചെയ്യുക')}</button>
        ${p.kcalAdj ? `<div class="rd-adj">🔧 ${T(`Daily energy adjusted to ${Math.round(p.kcalAdj * 100)}% (${fmt(state.R.kcal)} kcal).`, `ദിവസ ഊർജ്ജം ${Math.round(p.kcalAdj * 100)}% ആക്കി (${fmt(state.R.kcal)} kcal).`)} <button class="link-btn" data-rd-adj="1">${T('Reset', 'പഴയപടി')}</button></div>` : ''}
        ${!store.get('np_lastbackup', 0) && list.length ? `<p class="hint" style="margin-top:12px">💾 ${T('Readings are saved only on this device.', 'അളവുകൾ ഈ ഉപകരണത്തിൽ മാത്രമാണ് സേവ് ചെയ്തിരിക്കുന്നത്.')} <button class="link-btn" data-bk="save">${T('Back up to Google Drive', 'ഗൂഗിൾ ഡ്രൈവിലേക്ക് ബാക്കപ്പ്')}</button></p>` : ''}
        <p class="hint" style="margin-top:12px">${T('This explains numbers; it does not diagnose. Always follow your doctor.', 'ഇത് അളവുകൾ വിശദീകരിക്കുന്നു; രോഗനിർണയം ചെയ്യുന്നില്ല. എപ്പോഴും ഡോക്ടറുടെ നിർദേശം പാലിക്കുക.')}</p>
      </aside>
      <section class="rd-main">
        ${cards.length ? cards.join('') : `<div class="panel pl-empty"><div class="emoji" style="font-size:64px">📈</div><h3>${T('No readings yet', 'അളവുകൾ ഇല്ല')}</h3><p class="hint">${T('Add your weight and height today. Add sugar, BP, haemoglobin or creatinine whenever you get them tested.', 'ഇന്ന് ഭാരവും ഉയരവും ചേർക്കുക. ഷുഗർ, BP, ഹീമോഗ്ലോബിൻ, ക്രിയാറ്റിനിൻ എന്നിവ ടെസ്റ്റ് ചെയ്യുമ്പോഴെല്ലാം ചേർക്കുക.')}</p></div>`}
        ${list.length ? `<div class="panel panel-pad rd-list"><h3>📋 ${T('All readings', 'എല്ലാ അളവുകളും')}</h3><div class="tt-wrap"><table class="rd-tbl">
          <thead><tr><th>${T('Date', 'തീയതി')}</th><th>${T('Weight', 'ഭാരം')}</th><th>${T('Fasting', 'വെറുംവയർ')}</th><th>${T('After food', 'ഭക്ഷണശേഷം')}</th><th>HbA1c</th><th>BP</th><th>Hb</th><th>${T('Creat.', 'ക്രിയാ.')}</th><th></th></tr></thead>
          <tbody>${list.slice().reverse().map(r => `<tr><td>${parseDate(r.d).toLocaleDateString(ML_ON ? 'ml-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
            <td>${r.w ?? ''}</td><td>${r.fs ?? ''}</td><td>${r.pp ?? ''}</td><td>${r.a1c ?? ''}</td><td>${r.sys != null ? `${r.sys}/${r.dia ?? '–'}` : ''}</td><td>${r.hb ?? ''}</td><td>${r.cr ?? ''}</td>
            <td><button class="link-btn" data-rd-del="${r.d}" title="${T('Delete', 'നീക്കുക')}">✕</button></td></tr>`).join('')}</tbody></table></div></div>` : ''}
      </section>
    </div>
    <div class="rd-tip" id="rdTip" hidden></div>`;
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-rd-save]')) {
    const d = $('#rdDate').value || todayIso();
    const h = +$('#rdHeight').value;
    const p = state.person;
    if (h >= 40 && h <= 230 && h !== p.height) { p.height = h; store.set('np_person', p); if (typeof famSynced === 'function') famSynced(); }
    const r = {};
    document.querySelectorAll('[data-rd-in]').forEach(i => {
      const f = RD_BY[i.dataset.rdIn], v = parseFloat(i.value);
      if (!isNaN(v) && v >= f.min && v <= f.max) r[f.k] = v;
    });
    if (!Object.keys(r).length) { renderReadings(); return toast(h ? T('Height saved', 'ഉയരം സേവ് ചെയ്തു') : T('Enter at least one reading', 'കുറഞ്ഞത് ഒരു അളവ് നൽകുക')); }
    const list = readingsOf();
    const old = list.find(x => x.d === d);
    if (old) Object.assign(old, r); else list.push({ d, ...r });
    saveReadings(list);
    renderReadings();
    return toast(T('Reading saved', 'അളവ് സേവ് ചെയ്തു'));
  }
  const del = e.target.closest('[data-rd-del]');
  if (del) {
    if (!confirm(T('Delete the readings of this date?', 'ഈ തീയതിയിലെ അളവുകൾ നീക്കണോ?'))) return;
    saveReadings(readingsOf().filter(r => r.d !== del.dataset.rdDel));
    return renderReadings();
  }
  const adj = e.target.closest('[data-rd-adj]');
  if (adj) return setKcalAdj(+adj.dataset.rdAdj);
  const g = e.target.closest('[data-rd-goal]');
  if (g) {
    const ids = goalIds(state.prefs);
    if (ids.length >= MAX_GOALS) return toast(T(`At most ${MAX_GOALS} goals; remove one in Health Goals first`, `പരമാവധി ${MAX_GOALS} ലക്ഷ്യങ്ങൾ; ആദ്യം ഒന്ന് നീക്കുക`));
    state.prefs.goals = [...ids, g.dataset.rdGoal];
    savePrefs();
    if (typeof famSynced === 'function') famSynced();
    renderReadings();
    toast(T(`Goal added: ${L(GOAL[g.dataset.rdGoal].name)}. Re-plan the week to use it.`, `ലക്ഷ്യം ചേർത്തു: ${L(GOAL[g.dataset.rdGoal].name)}. ഉപയോഗിക്കാൻ ആഴ്ച വീണ്ടും പ്ലാൻ ചെയ്യുക.`));
  }
});
// hover tooltip on graph points
document.addEventListener('pointerover', e => {
  const pt = e.target.closest?.('[data-rd-pt]');
  const tip = $('#rdTip');
  if (!tip) return;
  if (!pt) { tip.hidden = true; return; }
  tip.textContent = pt.dataset.rdPt;
  const b = pt.getBoundingClientRect();
  tip.hidden = false;
  tip.style.left = `${b.left + b.width / 2 + scrollX}px`;
  tip.style.top = `${b.top + scrollY - 6}px`;
});
