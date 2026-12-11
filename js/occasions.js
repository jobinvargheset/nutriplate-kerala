/* ================================================================
   NutriPlate Kerala: Festival & fasting plans
   An "occasion" changes how the Weekly Planner builds the week:
     diet     strictest diet allowed (veg / egg)
     avoid    food ids left out for the whole week
     noMeals  meal slots that are not eaten (Ramadan: no lunch)
     share    energy share per meal when meal times change
     names    meal names to show instead of Breakfast / Lunch …
     fixed    [mealKey, recipeId, energyShare] placed on the chosen day
     blockDay (recipe) → true if the recipe is not eaten on the chosen day
   Stored in prefs.occ = { id, day } (day: 0 = Monday … 6 = Sunday)
   ================================================================ */
'use strict';

const RICE_IDS = ['mattarice', 'whiterice', 'riceflour', 'aval', 'basmati', 'pori'];

const OCCASIONS = {
  onam: {
    icon: '🌸', name: ['Onam', 'ഓണം'], day: true, defDay: 6,
    desc: ['A full sadya on Thiruvonam, in balanced portions; the rest of the week is planned around it.', 'തിരുവോണത്തിന് സമീകൃത അളവിൽ ഒരു മുഴുവൻ സദ്യ; ആഴ്ചയിലെ മറ്റു ഭക്ഷണം അതിനനുസരിച്ച് ക്രമീകരിക്കും.'],
    fixed: [['L', 'onamsadya', 0.5]],
    tips: [['Sadya: fill half the leaf with vegetable curries (avial, thoran, olan, erissery). Take rice and payasam once, not twice.', 'സദ്യ: ഇലയുടെ പകുതി പച്ചക്കറി കറികൾ (അവിയൽ, തോരൻ, ഓലൻ, എരിശ്ശേരി) കൊണ്ട് നിറയ്ക്കുക. ചോറും പായസവും ഒരു തവണ മാത്രം.'],
      ['Keep dinner light on sadya day, and walk for 15 minutes after the meal.', 'സദ്യ ദിവസം അത്താഴം ലഘുവാക്കുക, ഭക്ഷണശേഷം 15 മിനിറ്റ് നടക്കുക.'],
      ['Diabetes: one small cup of payasam only, eaten with the meal, not on its own.', 'പ്രമേഹം: ഒരു ചെറിയ കപ്പ് പായസം മാത്രം, ഭക്ഷണത്തോടൊപ്പം; വെറുതെ കഴിക്കരുത്.']],
  },
  vishu: {
    icon: '🌼', name: ['Vishu', 'വിഷു'], day: true, defDay: 6,
    desc: ['Vishu kanji in the morning and a balanced sadya at noon on Vishu day.', 'വിഷുദിവസം രാവിലെ വിഷുക്കഞ്ഞിയും ഉച്ചയ്ക്ക് സമീകൃത സദ്യയും.'],
    fixed: [['B', 'vishukanji', 0.25], ['L', 'onamsadya', 0.5]],
    tips: [['Vishu kanji with payar is a good protein start to a feast day.', 'പയറിനൊപ്പമുള്ള വിഷുക്കഞ്ഞി വിരുന്നുദിവസത്തിന് പ്രോട്ടീനുള്ള നല്ല തുടക്കമാണ്.'],
      ['Seasonal fruits from the kani (mango, jackfruit, cucumber) make healthy snacks for the week.', 'കണിയിലെ പഴങ്ങൾ (മാങ്ങ, ചക്ക, വെള്ളരി) ആഴ്ചയിലെ ആരോഗ്യകരമായ ലഘുഭക്ഷണമാക്കാം.']],
  },
  ramadan: {
    icon: '🌙', name: ['Ramadan fasting', 'റമദാൻ നോമ്പ്'],
    desc: ['Suhoor before dawn, Iftar at sunset and dinner at night. No daytime meals.', 'പുലർച്ചെ അത്താഴം (സുഹൂർ), സന്ധ്യയ്ക്ക് നോമ്പുതുറ, രാത്രി ഭക്ഷണം. പകൽ ഭക്ഷണമില്ല.'],
    noMeals: ['L'], share: { B: 0.35, S: 0.25, D: 0.40 },
    names: { B: ['Suhoor (before dawn)', 'അത്താഴം (സുഹൂർ)', '🌌'], S: ['Iftar (sunset)', 'നോമ്പുതുറ', '🌙'], D: ['Dinner (night)', 'രാത്രി ഭക്ഷണം', '🌃'] },
    tips: [['Suhoor: choose slow foods (oats, puttu with kadala, wheat, eggs, curd) so you stay full longer. Do not skip it.', 'സുഹൂർ: ഏറെനേരം വിശക്കാതിരിക്കാൻ സാവധാനം ദഹിക്കുന്നവ (ഓട്സ്, പുട്ടും കടലയും, ഗോതമ്പ്, മുട്ട, തൈര്) കഴിക്കുക. ഒഴിവാക്കരുത്.'],
      ['Break the fast with 2–3 dates and water, then nombu kanji. Go easy on fried snacks (samosa, pazhampori).', '2–3 ഈന്തപ്പഴവും വെള്ളവും കൊണ്ട് നോമ്പ് തുറക്കുക, പിന്നെ നോമ്പുകഞ്ഞി. വറുത്ത പലഹാരങ്ങൾ (സമൂസ, പഴംപൊരി) കുറയ്ക്കുക.'],
      ['Drink 8–10 glasses of water between Iftar and Suhoor. Limit tea and coffee; they make you lose water.', 'നോമ്പുതുറ മുതൽ സുഹൂർ വരെ 8–10 ഗ്ലാസ് വെള്ളം കുടിക്കുക. ചായയും കാപ്പിയും കുറയ്ക്കുക.'],
      ['Diabetes, kidney disease, pregnancy: talk to your doctor before fasting.', 'പ്രമേഹം, വൃക്കരോഗം, ഗർഭം: നോമ്പെടുക്കുന്നതിന് മുമ്പ് ഡോക്ടറോട് സംസാരിക്കുക.']],
  },
  lent: {
    icon: '✝️', name: ['50-day Lent (nombu)', '50 നോമ്പ് (വലിയ നോമ്പ്)'],
    desc: ['No meat, fish, egg, milk or milk products for the week, as in the traditional Kerala Lent.', 'പരമ്പരാഗത വലിയ നോമ്പിലെ പോലെ ഇറച്ചി, മീൻ, മുട്ട, പാൽ, പാലുൽപ്പന്നങ്ങൾ എന്നിവ ഇല്ല.'],
    diet: 'veg', avoid: ['milk', 'buffalomilk', 'curd', 'buttermilk', 'paneer', 'cheese', 'ghee', 'egg', 'duckegg', 'quailegg', 'eggwhite'],
    tips: [['Protein comes from payar, kadala, parippu, soya and peanuts. Have one at every meal.', 'പ്രോട്ടീൻ പയർ, കടല, പരിപ്പ്, സോയ, കടല (നിലക്കടല) എന്നിവയിൽ നിന്ന്. എല്ലാ നേരവും ഒന്ന് ഉൾപ്പെടുത്തുക.'],
      ['Without milk, get calcium from ragi, sesame (ellu), greens and soya.', 'പാലില്ലാതെ, കാൽസ്യം റാഗി, എള്ള്, ഇലക്കറികൾ, സോയ എന്നിവയിൽ നിന്ന്.'],
      ['Vitamin B12 is found only in animal foods. For the 50 days, ask a doctor about a B12 tablet.', 'വിറ്റാമിൻ B12 മൃഗജന്യ ഭക്ഷണങ്ങളിൽ മാത്രം. 50 ദിവസത്തേക്ക് B12 ഗുളികയെക്കുറിച്ച് ഡോക്ടറോട് ചോദിക്കുക.']],
  },
  mandala: {
    icon: '🪔', name: ['Mandala vrutham (Sabarimala)', 'മണ്ഡല വ്രതം (ശബരിമല)'],
    desc: ['41-day vrutham: vegetarian, no egg, and no onion or garlic.', '41 ദിവസത്തെ വ്രതം: സസ്യാഹാരം, മുട്ടയില്ല, ഉള്ളിയും വെളുത്തുള്ളിയും ഇല്ല.'],
    diet: 'veg', avoid: ['onion', 'shallot', 'garlic', 'egg', 'duckegg', 'quailegg', 'eggwhite'],
    tips: [['Curd, buttermilk and milk give protein, calcium and B12 during the vrutham; have them daily.', 'വ്രതകാലത്ത് തൈര്, മോര്, പാൽ എന്നിവ പ്രോട്ടീനും കാൽസ്യവും B12-ഉം നൽകും; ദിവസവും കഴിക്കുക.'],
      ['Without onion and garlic, flavour with ginger, curry leaves, cumin, pepper and coconut.', 'ഉള്ളിയും വെളുത്തുള്ളിയും ഇല്ലാതെ ഇഞ്ചി, കറിവേപ്പില, ജീരകം, കുരുമുളക്, തേങ്ങ എന്നിവ കൊണ്ട് രുചി കൂട്ടുക.'],
      ['Before the climb, eat light, carry water and dates, and avoid heavy fried food.', 'മലകയറ്റത്തിന് മുമ്പ് ലഘുവായി കഴിക്കുക, വെള്ളവും ഈന്തപ്പഴവും കരുതുക, വറുത്ത ഭക്ഷണം ഒഴിവാക്കുക.']],
  },
  ekadashi: {
    icon: '🕉️', name: ['Ekadashi', 'ഏകാദശി'], day: true, defDay: 2,
    desc: ['No rice on the Ekadashi day; wheat, millets, fruit, milk and tubers are used instead.', 'ഏകാദശി ദിവസം അരിയാഹാരമില്ല; പകരം ഗോതമ്പ്, ചെറുധാന്യങ്ങൾ, പഴങ്ങൾ, പാൽ, കിഴങ്ങുകൾ.'],
    blockDay: r => r.items.some(([id]) => RICE_IDS.includes(id)),
    tips: [['On Ekadashi, choose chapati, broken-wheat upma, ragi, kappa or fruit with curd instead of rice.', 'ഏകാദശിക്ക് ചോറിന് പകരം ചപ്പാത്തി, നുറുക്ക് ഗോതമ്പ് ഉപ്പുമാവ്, റാഗി, കപ്പ, അല്ലെങ്കിൽ തൈരും പഴവും.'],
      ['If you fast fully, break the fast the next morning with something light, like kanji or idli.', 'പൂർണ്ണ ഉപവാസമാണെങ്കിൽ പിറ്റേന്ന് രാവിലെ കഞ്ഞി, ഇഡ്ഡലി പോലുള്ള ലഘുഭക്ഷണം കൊണ്ട് നോമ്പ് മുറിക്കുക.']],
  },
};
Object.values(OCCASIONS).forEach(o => { o.avoidSet = new Set(o.avoid || []); });

/** The occasion for these preferences (with its chosen day), or null */
function occasionOf(prefs) {
  const o = prefs?.occ && OCCASIONS[prefs.occ.id];
  if (!o) return null;
  return { ...o, id: prefs.occ.id, d: o.day ? (prefs.occ.day ?? o.defDay) : null };
}
/** Strictest of the person's diet and the occasion's diet */
function effDiet(prefs) {
  const o = occasionOf(prefs);
  const rank = { veg: 0, egg: 1, nonveg: 2 };
  return o?.diet && rank[o.diet] < rank[prefs.diet] ? o.diet : prefs.diet;
}
const occShare = (prefs, mk) => occasionOf(prefs)?.share?.[mk] ?? MEAL_BY_K[mk].share;
const occMealOK = (prefs, mk) => !occasionOf(prefs)?.noMeals?.includes(mk);
const occDayOK = (prefs, r, d) => { const o = occasionOf(prefs); return !(o?.blockDay && o.d === d && o.blockDay(r)); };
/** Meal rows to show for a plan (renamed and filtered for the occasion) */
function mealsFor(prefs) {
  const o = occasionOf(prefs);
  return PLAN_MEALS.filter(m => !o?.noMeals?.includes(m.k)).map(m => {
    const n = o?.names?.[m.k];
    return n ? { ...m, name: ML_ON ? n[1] : n[0], icon: n[2] } : m;
  });
}

/** Picker row for the planner's preferences panel */
function occasionPickerHtml() {
  const occ = state.prefs.occ;
  const o = occ && OCCASIONS[occ.id];
  return `<div class="pf-row"><label>${T('Festival / fasting <small>(optional)</small>', 'ഉത്സവം / നോമ്പ് <small>(നിർബന്ധമില്ല)</small>')}</label>
    <select class="goal-select" data-occ>
      <option value="">${T('🍽️ A normal week', '🍽️ സാധാരണ ആഴ്ച')}</option>
      ${Object.entries(OCCASIONS).map(([k, x]) => `<option value="${k}" ${occ?.id === k ? 'selected' : ''}>${x.icon} ${esc(L(x.name))}</option>`).join('')}
    </select>
    ${o ? `<small class="pf-band">${esc(L(o.desc))}</small>` : ''}
    ${o?.day ? `<div class="occ-day"><small>${T('Which day?', 'ഏത് ദിവസം?')}</small><div class="seg seg-days">${DAYS_SHORT.map((d, i) => `<button data-occ-day="${i}" class="${(occ.day ?? o.defDay) === i ? 'active' : ''}">${d}</button>`).join('')}</div></div>` : ''}
  </div>`;
}

document.addEventListener('change', e => {
  const s = e.target.closest('[data-occ]');
  if (!s) return;
  state.prefs.occ = s.value ? { id: s.value, day: OCCASIONS[s.value].defDay } : null;
  if (!s.value) delete state.prefs.occ;
  savePrefs();
  renderPlanner();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-occ-day]');
  if (!b || !state.prefs.occ) return;
  state.prefs.occ.day = +b.dataset.occDay;
  savePrefs();
  renderPlanner();
});
