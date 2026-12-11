/* ================================================================
   NutriPlate Kerala: Reminders
   Water, meal times, tablets and "soak the beans tonight" (worked out
   from tomorrow's planned meals).
   • While NutriPlate is open, reminders pop up as notifications.
   • "Add to phone calendar" saves an .ics file with repeating alarms:
     the phone's own calendar then reminds even when the app is closed.
   Settings in localStorage 'np_remind'.
   ================================================================ */
'use strict';

const REM_DEFAULT = {
  notify: false, water: true, waterEvery: 2, start: '07:00', end: '21:00',
  meals: true, times: { B: '08:00', L: '13:00', S: '16:30', D: '20:00' },
  soak: true, soakAt: '21:00', tabs: [],
};
const remCfg = () => { const c = store.get('np_remind', {}); return { ...REM_DEFAULT, ...c, times: { ...REM_DEFAULT.times, ...(c.times || {}) }, tabs: c.tabs || [] }; };
const saveRem = c => store.set('np_remind', c);
const remUI = { open: false };

/** Pulses and seeds that need soaking overnight (hours) */
const SOAK = { chickpea: 8, kabuli: 8, rajma: 8, cowpea: 6, soybean: 8, horsegram: 8, driedpeas: 8, greengram: 6, blackgram: 5 };
/** What to soak tonight for tomorrow's plan: [{id, g, meals:[name]}] */
function soakTonight(date = todayIso()) {
  if (!state.plan) return [];
  const tmr = addDays(date, 1), d = planDayIdx(tmr), out = {};
  Object.entries(state.plan.days[d] || {}).forEach(([mk, s]) => slotItems(s, state.plan.prefs).forEach(i => {
    if (!SOAK[i.id]) return;
    const o = out[i.id] = out[i.id] || { id: i.id, g: 0, meals: new Set() };
    o.g += i.g; o.meals.add(MEAL_BY_K[mk].name);
  }));
  return Object.values(out).map(o => ({ ...o, meals: [...o.meals] }));
}
const soakLine = list => list.map(o => `${FOOD[o.id].name.split(' (')[0]} ${Math.round(o.g)} ${G}`).join(', ');

/** Tablet suggestions from life stage and goals (only if a doctor prescribed them) */
function tabletIdeas() {
  const p = state.person, ids = goalIds(state.prefs), out = [];
  if (p.status === 'preg' || p.status === 'lact' || ids.includes('pregnancy') || ids.includes('lactation') || ids.includes('anaemia'))
    out.push({ name: T('Iron–folic acid tablet', 'അയൺ–ഫോളിക് ആസിഡ് ഗുളിക'), at: '14:00', note: T('after lunch, with lemon or amla; not with tea, milk or calcium', 'ഉച്ചയൂണിന് ശേഷം, നാരങ്ങയോ നെല്ലിക്കയോ കൂടെ; ചായ, പാൽ, കാൽസ്യം എന്നിവയോടൊപ്പം വേണ്ട') });
  if (p.status === 'preg' || p.status === 'lact' || ids.includes('bones') || ids.includes('elderly'))
    out.push({ name: T('Calcium + vitamin D tablet', 'കാൽസ്യം + വിറ്റാമിൻ D ഗുളിക'), at: '20:30', note: T('after dinner, at least 2 hours away from iron', 'അത്താഴത്തിന് ശേഷം, അയൺ ഗുളികയിൽ നിന്ന് കുറഞ്ഞത് 2 മണിക്കൂർ അകലം') });
  if (ids.includes('thyroid')) out.push({ name: T('Thyroid tablet', 'തൈറോയ്ഡ് ഗുളിക'), at: '06:30', note: T('empty stomach, 30–60 min before breakfast', 'വെറുംവയറ്റിൽ, പ്രാതലിന് 30–60 മിനിറ്റ് മുമ്പ്') });
  const have = new Set(remCfg().tabs.map(t => t.name));
  return out.filter(t => !have.has(t.name));
}

const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const time12 = t => new Date(2000, 0, 1, ...t.split(':').map(Number)).toLocaleTimeString(ML_ON ? 'ml-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' });

/** Today's reminder events: [{at:'HH:MM', key, title, body}] */
function remEvents(date = todayIso()) {
  const c = remCfg(), ev = [];
  if (c.water) for (let m = toMin(c.start); m <= toMin(c.end); m += c.waterEvery * 60)
    ev.push({ at: fromMin(m), key: 'w' + m, title: T('💧 Time for a glass of water', '💧 ഒരു ഗ്ലാസ് വെള്ളം കുടിക്കാൻ സമയമായി'), body: T('Aim for about 8 glasses through the day.', 'ദിവസം ഏകദേശം 8 ഗ്ലാസ് ലക്ഷ്യമിടുക.') });
  if (c.meals) {
    const meals = typeof mealsFor === 'function' && state.plan ? mealsFor(state.plan.prefs) : PLAN_MEALS;
    meals.forEach(m => {
      const s = state.plan?.days[planDayIdx(date)]?.[m.k];
      ev.push({ at: c.times[m.k], key: 'm' + m.k, title: `${m.icon} ${m.name}`, body: s ? `${RECIPE[s.rid].name}` : T('Time to eat', 'ഭക്ഷണ സമയം') });
    });
  }
  c.tabs.forEach((t, i) => ev.push({ at: t.at, key: 't' + i, title: `💊 ${t.name}`, body: t.note || T('As your doctor advised.', 'ഡോക്ടർ നിർദേശിച്ചതുപോലെ.') }));
  if (c.soak) { const s = soakTonight(date); if (s.length) ev.push({ at: c.soakAt, key: 'soak', title: T('🫘 Soak for tomorrow', '🫘 നാളത്തേക്ക് കുതിർക്കുക'), body: soakLine(s) }); }
  return ev.sort((a, b) => a.at.localeCompare(b.at));
}

/* ---------- in-app notifications (while open) ---------- */
async function remFire(e) {
  const c = remCfg();
  if (c.notify && 'Notification' in window && Notification.permission === 'granted') {
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      const opts = { body: e.body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'np-' + e.key };
      if (reg) return reg.showNotification(e.title, opts);
      return new Notification(e.title, opts);
    } catch { /* fall through to toast */ }
  }
  if (document.visibilityState === 'visible') toast(`${e.title}: ${e.body}`);
}
function remTick() {
  const c = remCfg();
  if (!c.notify && document.visibilityState !== 'visible') return;
  const now = new Date(), date = todayIso(), hm = fromMin(now.getHours() * 60 + now.getMinutes());
  const done = JSON.parse(sessionStorage.getItem('np_rem_done') || '{}');
  remEvents(date).filter(e => e.at === hm && !done[date + e.key]).forEach(e => { done[date + e.key] = 1; remFire(e); });
  sessionStorage.setItem('np_rem_done', JSON.stringify(done));
}
setInterval(remTick, 30000);

/* ---------- phone calendar (.ics) ---------- */
function remIcs() {
  const c = remCfg(), now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const dt = (date, at) => date.replace(/-/g, '') + 'T' + at.replace(':', '') + '00';
  const icsEsc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const today = todayIso(), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NutriPlate Kerala//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  let n = 0;
  const add = (date, at, title, body, daily) => {
    out.push('BEGIN:VEVENT', `UID:np-${stamp}-${n++}@nutriplate`, `DTSTAMP:${stamp}`, `DTSTART:${dt(date, at)}`, `DTEND:${dt(date, fromMin(toMin(at) + 5))}`,
      `SUMMARY:${icsEsc(title)}`, `DESCRIPTION:${icsEsc(body)}`, ...(daily ? ['RRULE:FREQ=DAILY'] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  };
  // daily repeating: water, meals, tablets (meal names only; the dish changes every day)
  remEvents(today).filter(e => e.key !== 'soak').forEach(e => add(today, e.at, e.title, e.key[0] === 'm' ? T('Check today\'s menu in NutriPlate.', 'ഇന്നത്തെ മെനു NutriPlate-ൽ നോക്കുക.') : e.body, true));
  // the coming week's soaking, from the current plan
  if (c.soak) for (let i = 0; i < 7; i++) { const d = addDays(today, i), s = soakTonight(d); if (s.length) add(d, c.soakAt, T('🫘 Soak for tomorrow', '🫘 നാളത്തേക്ക് കുതിർക്കുക'), soakLine(s), false); }
  out.push('END:VCALENDAR');
  const blob = new Blob([out.join('\r\n')], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'nutriplate-reminders.ics';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(T('Calendar file saved. Open it to add the reminders to your phone calendar.', 'കലണ്ടർ ഫയൽ സേവ് ചെയ്തു. ഫോൺ കലണ്ടറിൽ ചേർക്കാൻ അത് തുറക്കുക.'));
}

/* ---------- card in the Today tab ---------- */
function remindersCardHtml() {
  const c = remCfg(), ev = remEvents(diary.date || todayIso());
  const isToday = (diary.date || todayIso()) === todayIso();
  const nowHm = fromMin(new Date().getHours() * 60 + new Date().getMinutes());
  const next = isToday ? ev.find(e => e.at > nowHm) : null;
  const soak = c.soak ? soakTonight(diary.date || todayIso()) : [];
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  const ideas = tabletIdeas();
  const chk = (k, label) => `<label class="rem-chk"><input type="checkbox" data-rem-on="${k}" ${c[k] ? 'checked' : ''}> ${label}</label>`;
  const tm = (path, v) => `<input type="time" class="rem-time" data-rem-t="${path}" value="${v}">`;
  return `<div class="panel panel-pad rem-card">
    <div class="tt-head"><h3>⏰ ${T('Reminders', 'ഓർമ്മപ്പെടുത്തലുകൾ')}</h3><button class="btn btn-ghost btn-sm" data-rem-toggle>${remUI.open ? T('Done', 'കഴിഞ്ഞു') : '⚙️ ' + T('Set up', 'ക്രമീകരിക്കുക')}</button></div>
    ${soak.length ? `<div class="rem-soak">🫘 <b>${T(`Tonight, soak: ${esc(soakLine(soak))}`, `ഇന്ന് രാത്രി കുതിർക്കുക: ${esc(soakLine(soak))}`)}</b><small>${T(`for tomorrow's ${soak.flatMap(s => s.meals).filter((v, i, a) => a.indexOf(v) === i).join(', ').toLowerCase()}`, `നാളത്തെ ${soak.flatMap(s => s.meals).filter((v, i, a) => a.indexOf(v) === i).join(', ')}-ന്`)}</small></div>` : ''}
    ${next ? `<p class="rem-next">${T('Next', 'അടുത്തത്')}: <b>${time12(next.at)}</b> · ${esc(next.title)}</p>` : ''}
    ${remUI.open ? `<div class="rem-set">
      ${chk('water', T('💧 Water', '💧 വെള്ളം'))} <span class="rem-row">${T('every', 'ഓരോ')} <select data-rem-every>${[1, 1.5, 2, 3].map(h => `<option value="${h}" ${c.waterEvery === h ? 'selected' : ''}>${h}</option>`).join('')}</select> ${T('h, from', 'മണിക്കൂർ, മുതൽ')} ${tm('start', c.start)} ${T('to', 'വരെ')} ${tm('end', c.end)}</span>
      ${chk('meals', T('🍽️ Meal times', '🍽️ ഭക്ഷണ സമയം'))} <span class="rem-row rem-meals">${(typeof mealsFor === 'function' && state.plan ? mealsFor(state.plan.prefs) : PLAN_MEALS).map(m => `<span>${m.icon} ${tm('times.' + m.k, c.times[m.k])}</span>`).join('')}</span>
      ${chk('soak', T('🫘 Soak beans the night before', '🫘 തലേന്ന് രാത്രി പയർ കുതിർക്കാൻ'))} <span class="rem-row">${T('at', 'സമയം')} ${tm('soakAt', c.soakAt)}</span>
      <div class="rem-tabs"><b>💊 ${T('Tablets', 'ഗുളികകൾ')}</b>
        ${c.tabs.map((t, i) => `<div class="rem-tab"><span>${esc(t.name)}</span>${tm('tabs.' + i, t.at)}<button class="link-btn" data-rem-deltab="${i}">✕</button></div>`).join('')}
        ${ideas.map(t => `<button class="chip" data-rem-addtab='${esc(JSON.stringify(t))}' title="${esc(t.note)}">＋ ${esc(t.name)} · ${time12(t.at)}</button>`).join('')}
        <div class="rem-tab"><input class="pf-input" id="remTabName" placeholder="${T('Other tablet, e.g. Vitamin B12', 'മറ്റു ഗുളിക, ഉദാ: വിറ്റാമിൻ B12')}" maxlength="40"><input type="time" class="rem-time" id="remTabAt" value="09:00"><button class="btn btn-sm btn-ghost" data-rem-newtab>＋</button></div>
        <small class="hint">${T('Take only the tablets your doctor prescribed.', 'ഡോക്ടർ നിർദേശിച്ച ഗുളികകൾ മാത്രം കഴിക്കുക.')}</small></div>
    </div>` : ''}
    <div class="rem-btns">
      ${perm === 'unsupported' ? '' : c.notify && perm === 'granted' ? `<button class="btn btn-sm btn-ghost" data-rem-notify="off">🔕 ${T('Turn off pop-ups', 'പോപ്പ്-അപ്പ് ഓഫ്')}</button>` : `<button class="btn btn-sm btn-primary" data-rem-notify="on">🔔 ${T('Turn on pop-ups', 'പോപ്പ്-അപ്പ് ഓൺ')}</button>`}
      <button class="btn btn-sm btn-ghost" data-rem-ics>📅 ${T('Add to phone calendar', 'ഫോൺ കലണ്ടറിൽ ചേർക്കുക')}</button>
    </div>
    <p class="hint">${perm === 'denied' ? T('Pop-ups are blocked in the browser settings for this site. ', 'ഈ സൈറ്റിന് ബ്രൗസർ ക്രമീകരണത്തിൽ പോപ്പ്-അപ്പ് തടഞ്ഞിരിക്കുന്നു. ') : ''}${T('Pop-ups work while NutriPlate is open. For reminders when it is closed, add them to your phone calendar (add again after changing the plan, for new soaking days).', 'NutriPlate തുറന്നിരിക്കുമ്പോൾ പോപ്പ്-അപ്പ് വരും. അടച്ചിരിക്കുമ്പോഴും ഓർമ്മിപ്പിക്കാൻ ഫോൺ കലണ്ടറിൽ ചേർക്കുക (പ്ലാൻ മാറ്റിയാൽ പുതിയ കുതിർക്കൽ ദിവസങ്ങൾക്കായി വീണ്ടും ചേർക്കുക).')}</p>
  </div>`;
}

const remRedraw = () => { if (state.tab === 'today') renderToday(); };
document.addEventListener('click', async e => {
  const t = e.target;
  if (t.closest('[data-rem-toggle]')) { remUI.open = !remUI.open; return remRedraw(); }
  if (t.closest('[data-rem-ics]')) return remIcs();
  const nb = t.closest('[data-rem-notify]');
  if (nb) {
    const c = remCfg();
    if (nb.dataset.remNotify === 'on') {
      const p = await Notification.requestPermission();
      c.notify = p === 'granted';
      if (!c.notify) toast(T('Pop-ups were not allowed', 'പോപ്പ്-അപ്പ് അനുവദിച്ചില്ല'));
      else remFire({ key: 'hello', title: '🔔 NutriPlate', body: T('Reminders are on.', 'ഓർമ്മപ്പെടുത്തലുകൾ ഓണാണ്.') });
    } else c.notify = false;
    saveRem(c); return remRedraw();
  }
  const add = t.closest('[data-rem-addtab]');
  if (add) { const c = remCfg(); c.tabs.push(JSON.parse(add.dataset.remAddtab)); saveRem(c); return remRedraw(); }
  const del = t.closest('[data-rem-deltab]');
  if (del) { const c = remCfg(); c.tabs.splice(+del.dataset.remDeltab, 1); saveRem(c); return remRedraw(); }
  if (t.closest('[data-rem-newtab]')) {
    const name = $('#remTabName').value.trim(), at = $('#remTabAt').value || '09:00';
    if (!name) return toast(T('Type the tablet name', 'ഗുളികയുടെ പേര് നൽകുക'));
    const c = remCfg(); c.tabs.push({ name, at }); saveRem(c); return remRedraw();
  }
});
document.addEventListener('change', e => {
  const t = e.target, c = remCfg();
  if (t.dataset.remOn) { c[t.dataset.remOn] = t.checked; saveRem(c); return remRedraw(); }
  if (t.dataset.remEvery != null && t.matches('[data-rem-every]')) { c.waterEvery = +t.value; saveRem(c); return remRedraw(); }
  if (t.dataset.remT && t.value) {
    const [a, b] = t.dataset.remT.split('.');
    if (b == null) c[a] = t.value; else if (a === 'times') c.times[b] = t.value; else if (c.tabs[+b]) c.tabs[+b].at = t.value;
    saveRem(c); return remRedraw();
  }
});
