/* ================================================================
   NutriPlate Kerala: Personal profile (age-based RDA) & Weekly Planner
   Uses helpers defined in app.js (state, FOOD, N, esc, fmt, …) at call time.
   ================================================================ */
'use strict';

const RECIPE = Object.fromEntries(RECIPES.map(r => [r.id, r]));
const PLAN_MEALS = [
  { k: 'B', name: T('Breakfast', 'പ്രാതൽ'), icon: '🌅', share: 0.25 },
  { k: 'L', name: T('Lunch', 'ഉച്ചയൂണ്'), icon: '☀️', share: 0.35 },
  { k: 'S', name: T('Evening snack', 'നാലുമണി പലഹാരം'), icon: '🍵', share: 0.12 },
  { k: 'D', name: T('Dinner', 'അത്താഴം'), icon: '🌙', share: 0.28 },
];
const MEAL_BY_K = Object.fromEntries(PLAN_MEALS.map(m => [m.k, m]));
const DAYS = ML_ON ? ['തിങ്കളാഴ്ച', 'ചൊവ്വാഴ്ച', 'ബുധനാഴ്ച', 'വ്യാഴാഴ്ച', 'വെള്ളിയാഴ്ച', 'ശനിയാഴ്ച', 'ഞായറാഴ്ച']
  : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAYS_SHORT = ML_ON ? ['തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി', 'ഞായർ'] : DAYS.map(d => d.slice(0, 3));
// Not targeted by the optimiser: water (drinks), sodium/chloride (limits/salt), sparse-data minerals, vit D (sunlight)
const PLAN_EXCLUDE = new Set(['water', 'na', 'cl', 'b7', 'mo', 'cr', 'f', 'vitD']);
// Many food tables don't record these, so real intake is higher than counted: 75% counts as met
const SOFT_DATA = new Set(['choline', 'vitE', 'vitK', 'b5', 'iodine']);
const AVOID = {
  nuts:    { label: T('🥜 Nuts', '🥜 നട്സ്'), ids: ['peanut', 'almond', 'cashew', 'walnut', 'pistachio'] },
  dairy:   { label: T('🥛 Milk & dairy', '🥛 പാലും പാലുൽപ്പന്നങ്ങളും'), ids: ['milk', 'buffalomilk', 'curd', 'buttermilk', 'paneer', 'cheese', 'ghee'] },
  gluten:  { label: T('🌾 Wheat / gluten', '🌾 ഗോതമ്പ് / ഗ്ലൂട്ടൻ'), ids: ['atta', 'maida', 'rava', 'wwbread', 'semiya', 'oats', 'wheat', 'brokenwheat'] },
  seafood: { label: T('🦐 Fish & seafood', '🦐 മീനും കടൽവിഭവങ്ങളും'), ids: FOODS.filter(f => f.g === 'fish').map(f => f.id) },
};
const DIETS = { veg: T('🥬 Vegetarian', '🥬 സസ്യാഹാരം'), egg: T('🥚 Eggetarian', '🥚 മുട്ട കഴിക്കും'), nonveg: T('🍗 Non-vegetarian', '🍗 മാംസാഹാരം') };
// 'rs' = approximate cost in ₹ (prices set in budget.js), carried along so low-budget plans can weigh it
const VEC_KEYS = [...new Set(['kcal', 'fat', 'rs', ...NUTRIENTS.map(n => n.id)])];

/* ---------- small utils ---------- */
const zeroVec = () => Object.fromEntries(VEC_KEYS.map(k => [k, 0]));
function addFood(vec, id, g, k = 1) {
  const f = FOOD[id]; if (!f) return vec;
  for (const key of VEC_KEYS) { const v = f.n[key]; if (v != null) vec[key] += k * v * g / 100; }
  return vec;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const saltPerDay = age => age <= 3 ? 1.5 : age <= 6 ? 2.5 : age <= 9 ? 3 : 3.5;
const requiredIds = () => NUTRIENTS.filter(n => !PLAN_EXCLUDE.has(n.id)).map(n => n.id);
const metThreshold = id => SOFT_DATA.has(id) ? 0.75 : 0.995;

/* ---------- diet filters ---------- */
function foodAllowed(id, prefs) {
  const f = FOOD[id]; if (!f) return false;
  const diet = effDiet(prefs);
  if ((f.g === 'fish' || f.g === 'meat') && diet !== 'nonveg') return false;
  if ((id === 'egg' || id === 'duckegg' || id === 'quailegg' || id === 'eggwhite') && diet === 'veg') return false;
  if (occasionOf(prefs)?.avoidSet.has(id)) return false;
  const g = goalOf(prefs);
  if (g && g.avoidSet.has(id)) return false;
  return !prefs.avoid.some(a => AVOID[a].ids.includes(id));
}
function recipeAllowed(r, prefs) {
  const diet = effDiet(prefs);
  const dietOK = diet === 'nonveg' || r.diet === 'veg' || (diet === 'egg' && r.diet === 'egg');
  if (!dietOK) return false;
  if (goalBlocksRecipe(r, goalOf(prefs))) return false;
  // Avoid-list foods are dropped from a recipe if they are a minor part of it (e.g. the curd dip with fries)
  const kc = ([id, g]) => FOOD[id].n.kcal * g / 100 + 1;
  const total = r.items.reduce((s, it) => s + kc(it), 0);
  const removed = r.items.filter(([id]) => !foodAllowed(id, prefs));
  return removed.reduce((s, it) => s + kc(it), 0) <= total * 0.35 && r.items.length - removed.length >= 2;
}
const removedItems = (r, prefs) => r.items.filter(([id]) => !foodAllowed(id, prefs)).map(([id]) => FOOD[id].name.split(' (')[0]);

/* ---------- favourite matching ---------- */
function matchFav(text, prefs) {
  const t = normTxt(text);
  if (t.length < 2) return { recipes: [], none: true };
  const keys = (FAV_ALIASES[t] || [text]).map(normTxt);
  const scoreOf = r => {
    let best = 0;
    for (const k of keys) {
      for (const tag of r.tags) {
        const g = normTxt(tag);
        if (g === k) best = Math.max(best, 3);
        else if (k.length >= 3 && g.includes(k)) best = Math.max(best, 2);
        else if (g.length >= 4 && k.includes(g)) best = Math.max(best, 2);
      }
      if (k.length >= 3 && (normTxt(r.name).includes(k) || normTxt(r.en).includes(k))) best = Math.max(best, 1);
    }
    return best;
  };
  let scored = RECIPES.map(r => ({ r, s: scoreOf(r) })).filter(x => x.s > 0);
  let viaIngredient = false;
  if (!scored.length && t.length >= 3) {
    const fids = FOODS.filter(f => [f.name, f.en, f.tr].some(s => normTxt(s).includes(t))).map(f => f.id);
    scored = RECIPES.map(r => ({ r, s: r.items.some(([i]) => fids.includes(i)) ? 1 : 0 })).filter(x => x.s > 0);
    viaIngredient = scored.length > 0;
  }
  if (!scored.length) return { recipes: [], none: true };
  const max = Math.max(...scored.map(x => x.s));
  const top = scored.filter(x => x.s === max).map(x => x.r).filter(r => recipeAllowed(r, prefs));
  if (top.length) return { recipes: top, viaIngredient };
  const alt = scored.sort((a, b) => b.s - a.s).map(x => x.r).filter(r => recipeAllowed(r, prefs));
  return { recipes: alt, blocked: true };
}

/* ================================================================
   THE PLANNER (greedy nutrient optimiser)
   ================================================================ */
function recipeVec(r, scale, prefs) { const v = zeroVec(); r.items.forEach(([id, g]) => { if (foodAllowed(id, prefs)) addFood(v, id, g * scale); }); return v; }
function slotItems(slot, prefs) {
  const r = RECIPE[slot.rid];
  return r.items.filter(([id]) => foodAllowed(id, prefs)).map(([id, g]) => ({ id, g: Math.max(1, Math.round(g * slot.scale)), kind: 'base' }))
    .concat(slot.adds.map(a => ({ ...a })));
}
function slotVec(slot, prefs) { const v = zeroVec(); slotItems(slot, prefs).forEach(i => addFood(v, i.id, i.g)); return v; }

function planWeek(person, prefs, seed, targets) {
  const rnd = rng32(seed);
  const { R, MAX } = targets || planTargets(person, prefs);
  const goal = goalOf(prefs);
  const T = {}; for (const k in R) T[k] = R[k] * 7;
  const TM = {}; for (const k in MAX) TM[k] = MAX[k] * 7;
  const MK = Object.keys(TM);
  // Goal upper limits (e.g. potassium in kidney disease): how far over, summed
  const overOf = c => MK.reduce((s, k) => s + Math.max(0, c[k] - TM[k]) / TM[k], 0);
  const breaksMax = v => MK.some(k => v[k] > 0 && cur[k] + v[k] > TM[k]);
  // A meal over its share of a daily limit (e.g. a high-potassium lunch in kidney disease)
  const mealOver = (v, mk) => MK.reduce((s, k) => s + Math.max(0, v[k] - MAX[k] * occShare(prefs, mk) * 1.1) / MAX[k], 0);
  const occ = occasionOf(prefs);
  const mealOK = mk => occMealOK(prefs, mk);
  const dayOK = (r, d) => occDayOK(prefs, r, d);
  const MAXW = goal?.maxWeight || 3;
  const req = goalReq(prefs);
  const pool = RECIPES.filter(r => recipeAllowed(r, prefs));
  // Scarcity weighting: nutrients that few allowed recipes supply (e.g. B12 for vegetarians) count more
  const W = {};
  for (const id of req) {
    const avg = pool.reduce((s, r) => s + recipeVec(r, 1, prefs)[id] / R[id], 0) / (pool.length || 1);
    W[id] = clamp(0.3 / Math.max(avg, 0.01), 1, 4) * ((id === 'protein' || id === 'fiber') ? 1.5 : 1) * (goal?.focus?.[id] || 1);
  }
  const weight = id => W[id];
  const salt = goal?.salt ? Math.min(goal.salt, saltPerDay(person.age)) : saltPerDay(person.age);
  const cur = zeroVec();
  addFood(cur, 'salt', salt * 7);
  const days = Array.from({ length: 7 }, () => ({}));
  const uses = {};
  const kcalOf = r => r.items.reduce((s, [id, g]) => s + (foodAllowed(id, prefs) ? FOOD[id].n.kcal * g / 100 : 0), 0);
  const scaleFor = (r, mk, share) => Math.round(clamp(R.kcal * (share || occShare(prefs, mk)) * 0.85 / kcalOf(r), 0.35, 2.2) * 100) / 100;
  // Low budget: each rupee costs a little score; costRef ≈ a thrifty balanced day for this person
  const BUD = prefs.budget === 'low' ? 1 : 0, costRef = 90 * R.kcal / 2100;
  const gain = (v, mk) => {
    let g = -BUD * 0.6 * v.rs / costRef;
    for (const id of req) { const def = T[id] - cur[id]; if (def > 0) g += weight(id) * Math.min(def, v[id]) / T[id]; }
    const naOver = cur.na + v.na - T.na; if (naOver > 0) g -= naOver / T.na * 2;
    if (MK.length) { const c2 = {}; MK.forEach(k => { c2[k] = cur[k] + v[k]; }); g -= (overOf(c2) - overOf(cur)) * MAXW + (mk ? mealOver(v, mk) * MAXW : 0); }
    return g;
  };
  const place = (d, mk, r, fav, share) => {
    const scale = scaleFor(r, mk, share);
    days[d][mk] = { rid: r.id, scale, fav: fav || null, adds: [] };
    const v = recipeVec(r, scale, prefs);
    for (const k of VEC_KEYS) cur[k] += v[k];
    uses[r.id] = (uses[r.id] || 0) + 1;
  };

  // 0) Festival meals on their day (e.g. Onam sadya)
  if (occ?.fixed && occ.d != null) occ.fixed.forEach(([mk, rid, share]) => { if (RECIPE[rid]) { place(occ.d, mk, RECIPE[rid], null, share); days[occ.d][mk].fixed = occ.id; } });

  // 1) Favourites first, by priority
  const favRes = prefs.favs.map(text => ({ text, ...matchFav(text, prefs), placed: 0 }));
  const quotas = [4, 3, 2, 2, 1, 1, 1, 1, 1, 1];
  let favTotal = 0;
  favRes.forEach((fv, i) => {
    if (!fv.recipes.length) return;
    const q = Math.min(quotas[i] ?? 1, 14 - favTotal);
    const off = Math.floor(rnd() * fv.recipes.length);
    for (let k = 0; k < q; k++) {
      const r = fv.recipes[(k + off) % fv.recipes.length];
      const ideal = (Math.round(k * 7 / q) + i * 2) % 7;
      for (let s = 0; s < 7; s++) {
        const d = (ideal + s) % 7;
        if (Object.values(days[d]).some(sl => sl.fav === fv.text) || !dayOK(r, d)) continue;
        const mk = r.meals.find(m => !days[d][m] && mealOK(m));
        if (!mk) continue;
        if (MK.length && mealOver(recipeVec(r, scaleFor(r, mk), prefs), mk) > 0.25) { fv.limitSkip = true; break; }
        place(d, mk, r, fv.text); fv.placed++; favTotal++;
        break;
      }
    }
  });

  // 2) Fill remaining slots with the recipe that best closes the nutrient gaps
  for (let d = 0; d < 7; d++) {
    for (const mk of ['L', 'D', 'B', 'S']) {
      if (days[d][mk] || !mealOK(mk)) continue;
      const today = new Set(Object.values(days[d]).map(s => s.rid));
      const prev = new Set(Object.values(days[(d + 6) % 7]).map(s => s.rid));
      let cands = pool.filter(r => r.meals.includes(mk) && !today.has(r.id) && (uses[r.id] || 0) < 2 && dayOK(r, d));
      if (!cands.length) cands = pool.filter(r => r.meals.includes(mk) && !today.has(r.id) && dayOK(r, d));
      if (!cands.length) continue;
      let best = null, bs = -Infinity;
      for (const r of cands) {
        const s = gain(recipeVec(r, scaleFor(r, mk), prefs), mk) - 0.1 * (uses[r.id] || 0) - (prev.has(r.id) ? 0.1 : 0)
          - (r.meals[0] !== mk ? 0.03 : 0) + rnd() * 0.06 + goalPrefScore(r, goal) + seasonScore(r);
        if (s > bs) { bs = s; best = r; }
      }
      place(d, mk, best);
    }
  }

  // 3) Boost: add nutrient-dense extras / sides until every required nutrient is met for the week
  const sideScale = clamp(R.kcal / 2100, 0.5, 1.2);
  const boost = caps => {
    for (const cap of caps) {
      for (let iter = 0; iter < 160; iter++) {
        const unmet = req.filter(id => cur[id] < T[id] * metThreshold(id));
        if (!unmet.length) return;
        let best = null, bs = 0;
        for (let d = 0; d < 7; d++) for (const mk of Object.keys(days[d])) {
          const slot = days[d][mk];
          if (slot.adds.length >= 3) continue;
          const r = RECIPE[slot.rid];
          const opts = r.boost.map(([id, g]) => ({ id, g: Math.round(g * clamp(slot.scale, 0.6, 1.5)), kind: 'boost' }))
            .concat(sidesFor(mk, goal).map(([id, g]) => ({ id, g: Math.round(g * sideScale), kind: 'side' })));
          for (const o of opts) {
            if (!foodAllowed(o.id, prefs) || slot.adds.some(a => a.id === o.id) || r.items.some(([i]) => i === o.id)) continue;
            const v = addFood(zeroVec(), o.id, o.g);
            if (cur.kcal + v.kcal > T.kcal * cap) continue;
            if (v.na > 5 && cur.na + v.na > T.na) continue;
            if (breaksMax(v)) continue;
            let g = 0;
            for (const id of unmet) { const def = T[id] * metThreshold(id) - cur[id]; g += weight(id) * (def / T[id]) * Math.min(def, v[id]) / T[id]; }
            if (g <= 0) continue;
            const sc = g / (v.kcal + 15) * (1 + rnd() * 0.15) * (goal?.preferSet.has(o.id) ? 1.4 : 1) / (1 + BUD * v.rs / 6);
            if (sc > bs) { bs = sc; best = { slot, o, v }; }
          }
        }
        if (!best) break;
        best.slot.adds.push(best.o);
        for (const k of VEC_KEYS) cur[k] += best.v[k];
      }
    }
  };
  // How far the week is from complete (lower = better)
  const deficit = c => {
    let s = 0;
    for (const id of req) s += weight(id) * Math.max(0, T[id] * metThreshold(id) - c[id]) / T[id];
    s += Math.max(0, c.kcal - T.kcal * 1.05) / T.kcal * 6 + Math.max(0, T.kcal * 0.95 - c.kcal) / T.kcal * 3;
    s += Math.max(0, c.na - T.na) / T.na * 3;
    s += overOf(c) * MAXW * 1.5;
    s += BUD * 0.25 * c.rs / (costRef * 7);
    return s;
  };
  // 4) Local search: swap non-favourite meals when it shrinks the remaining gaps
  const swapPass = () => {
    for (let iter = 0; iter < 40; iter++) {
      const base = deficit(cur);
      if (base < 1e-6) return;
      let best = null, bestScore = base - 1e-4;
      for (let d = 0; d < 7; d++) for (const mk of Object.keys(days[d])) {
        const slot = days[d][mk];
        if (slot.fav || slot.fixed) continue;
        const oldV = slotVec(slot, prefs);
        const today = new Set(Object.values(days[d]).map(s => s.rid));
        for (const r of pool) {
          if (!r.meals.includes(mk) || today.has(r.id) || (uses[r.id] || 0) >= 2 || !dayOK(r, d)) continue;
          const sc = scaleFor(r, mk), nv = recipeVec(r, sc, prefs);
          const c2 = {}; for (const k of VEC_KEYS) c2[k] = cur[k] - oldV[k] + nv[k];
          const score = deficit(c2) - (goalPrefScore(r, goal) + seasonScore(r)) * 0.4 + (goalPrefScore(RECIPE[slot.rid], goal) + seasonScore(RECIPE[slot.rid])) * 0.4;
          if (score < bestScore) { bestScore = score; best = { d, mk, r, sc, oldV, nv, slot }; }
        }
      }
      if (!best) return;
      uses[best.slot.rid]--; uses[best.r.id] = (uses[best.r.id] || 0) + 1;
      for (const k of VEC_KEYS) cur[k] += best.nv[k] - best.oldV[k];
      days[best.d][best.mk] = { rid: best.r.id, scale: best.sc, fav: null, adds: [] };
    }
  };
  // 5) Targeted finish: chase each nutrient still short with its best allowed source
  let shrinks = 0;
  const shrinkOne = () => {
    const met = req.filter(id => cur[id] >= T[id] * metThreshold(id));
    let best = null;
    for (let d = 0; d < 7; d++) for (const mk of Object.keys(days[d])) {
      const slot = days[d][mk];
      if (slot.scale <= 0.5) continue;
      const dv = recipeVec(RECIPE[slot.rid], 0.1, prefs);
      if (met.some(id => cur[id] - dv[id] < T[id] * metThreshold(id))) continue;
      if (!best || dv.kcal > best.dv.kcal) best = { slot, dv };
    }
    if (!best) return false;
    best.slot.scale = Math.round((best.slot.scale - 0.1) * 100) / 100;
    for (const k of VEC_KEYS) cur[k] -= best.dv[k];
    return true;
  };
  const targeted = () => {
    const skip = new Set();
    for (let iter = 0; iter < 80; iter++) {
      const unmet = req.filter(id => !skip.has(id) && cur[id] < T[id] * metThreshold(id))
        .sort((x, y) => cur[x] / T[x] - cur[y] / T[y]);
      if (!unmet.length) return;
      const id = unmet[0], def = T[id] * metThreshold(id) - cur[id];
      let best = null, bs = 0;
      for (let d = 0; d < 7; d++) for (const mk of Object.keys(days[d])) {
        const slot = days[d][mk];
        if (slot.adds.length >= 5) continue;
        const r = RECIPE[slot.rid];
        const opts = r.boost.map(([fid, g]) => ({ id: fid, g: Math.round(g * clamp(slot.scale, 0.6, 1.5)), kind: 'boost' }))
          .concat(sidesFor(mk, goal).map(([fid, g]) => ({ id: fid, g: Math.round(g * sideScale), kind: 'side' })));
        for (const o of opts) {
          if (!foodAllowed(o.id, prefs) || slot.adds.some(a => a.id === o.id) || r.items.some(([i]) => i === o.id)) continue;
          const v = addFood(zeroVec(), o.id, o.g);
          if (!(v[id] > 0) || cur.kcal + v.kcal > T.kcal * 1.06) continue;
          if (v.na > 5 && cur.na + v.na > T.na * 1.05) continue;
          if (breaksMax(v)) continue;
          const sc = Math.min(def, v[id]) / T[id] / (v.kcal + 15) / (1 + BUD * v.rs / 30);
          if (sc > bs) { bs = sc; best = { slot, o, v }; }
        }
      }
      if (!best) {
        // Make room: trim 10% off the most energy-dense portion, if no met nutrient falls short
        if (shrinks < 20 && shrinkOne()) { shrinks++; continue; }
        skip.add(id); continue;
      }
      best.slot.adds.push(best.o);
      for (const k of VEC_KEYS) cur[k] += best.v[k];
    }
  };
  boost([1.05]);
  swapPass();
  boost([1.03]);
  targeted();
  // 6) Safety net for goal limits (e.g. kidney disease): if the week still goes over a limit,
  // drop the extra item or trim the portion that adds the most of it.
  for (let iter = 0; iter < 80 && MK.length; iter++) {
    const k = MK.filter(k => cur[k] > TM[k] * 1.01).sort((a, b) => cur[b] / TM[b] - cur[a] / TM[a])[0];
    if (!k) break;
    let best = null;
    for (let d = 0; d < 7; d++) for (const mk of Object.keys(days[d])) {
      const slot = days[d][mk];
      slot.adds.forEach((o, i) => {
        const v = zeroVec(); addFood(v, o.id, o.g);
        if (v[k] > 0 && (!best || v[k] > best.v[k])) best = { slot, i, v };
      });
      if (slot.scale > 0.6) {
        const v = recipeVec(RECIPE[slot.rid], 0.1, prefs);
        if (v[k] > 0 && (!best || v[k] > best.v[k])) best = { slot, v };
      }
    }
    if (!best) break;
    if (best.i != null) best.slot.adds.splice(best.i, 1);
    else best.slot.scale = Math.round((best.slot.scale - 0.1) * 100) / 100;
    for (const key of VEC_KEYS) cur[key] -= best.v[key];
  }
  // 7) Energy top-up (kidney disease): when protein and minerals are capped, fill the energy gap
  // with foods that carry almost no protein, potassium or phosphorus, so muscle is not lost.
  if (goal?.energyFoods && cur.kcal < T.kcal * 0.95) {
    const dayK = days.map((day, d) => Object.values(day).reduce((s, sl) => s + (sl ? recipeVec(RECIPE[sl.rid], sl.scale, prefs).kcal + sl.adds.reduce((t, o) => t + FOOD[o.id].n.kcal * o.g / 100, 0) : 0), 0));
    const full = new Set();
    for (let iter = 0; iter < 120 && cur.kcal < T.kcal * 0.97 && full.size < 7; iter++) {
      const d = [...dayK.keys()].filter(i => !full.has(i)).sort((a, b) => dayK[a] - dayK[b])[0];
      let done = false;
      for (const [id, g, meals] of goal.energyFoods) {
        if (!foodAllowed(id, prefs)) continue;
        for (const mk of meals) {
          const slot = days[d][mk];
          if (!slot || slot.adds.some(o => o.id === id)) continue;
          if (FOOD[id].g === 'oil') {
            // at most one extra oil per meal, and only where the dish itself is not already oily
            const baseOil = RECIPE[slot.rid].items.reduce((t, [fid, fg]) => t + (FOOD[fid].g === 'oil' ? fg * slot.scale : 0), 0);
            if (baseOil >= 10 || slot.adds.some(o => o.kind === 'energy' && FOOD[o.id].g === 'oil')) continue;
          }
          const v = zeroVec(); addFood(v, id, g);
          if (MK.some(k => v[k] > 0 && cur[k] + v[k] > TM[k] * 1.015) || cur.kcal + v.kcal > T.kcal * 1.02) continue;
          slot.adds.push({ id, g, kind: 'energy' });
          for (const key of VEC_KEYS) cur[key] += v[key];
          dayK[d] += v.kcal; done = true; break;
        }
        if (done) break;
      }
      if (!done) full.add(d);
    }
  }

  return {
    v: 1, seed, created: Date.now(),
    person: { ...person }, prefs: JSON.parse(JSON.stringify(prefs)), salt,
    days, favRes: favRes.map(f => ({ text: f.text, placed: f.placed, none: !!f.none, blocked: !!f.blocked, limit: !f.placed && !!f.limitSkip, n: f.placed || !f.limitSkip ? f.recipes.length : 0 })),
  };
}

function planTotals(plan) {
  const week = zeroVec(); addFood(week, 'salt', plan.salt * 7);
  const dayKcal = plan.days.map(day => {
    const v = zeroVec(); addFood(v, 'salt', plan.salt);
    Object.values(day).forEach(s => { const sv = slotVec(s, plan.prefs); for (const k of VEC_KEYS) { v[k] += sv[k]; week[k] += sv[k]; } });
    return v.kcal;
  });
  return { week, dayKcal };
}

/* ================================================================
   PROFILE UI (header button, modal, shared form)
   ================================================================ */
function profileFormHtml() {
  const p = state.person;
  const seg = (attr, val, cur, label) => `<button data-${attr}="${val}" class="${cur === val ? 'active' : ''}">${label}</button>`;
  return `<div class="pf">
    <div class="pf-row"><label>${T('Name <small>(optional)</small>', 'പേര് <small>(നിർബന്ധമില്ല)</small>')}</label><input class="pf-input" data-pf="name" value="${esc(p.name || '')}" placeholder="${T('e.g. Anu', 'ഉദാ: അനു')}" maxlength="30"></div>
    <div class="pf-row"><label>${T('Sex', 'ലിംഗം')}</label><div class="seg">${seg('pf-sex', 'm', p.sex, T('👨 Male', '👨 പുരുഷൻ'))}${seg('pf-sex', 'f', p.sex, T('👩 Female', '👩 സ്ത്രീ'))}</div></div>
    <div class="pf-row"><label>${T('Age', 'പ്രായം')}</label>
      <div class="age-ctl"><input type="range" min="1" max="90" data-pf="age" value="${Math.min(p.age, 90)}">
      <span class="g-input"><input type="number" min="1" max="100" data-pf="age" value="${p.age}"><span>${T('years', 'വയസ്സ്')}</span></span></div>
      <small class="pf-band" data-pf-band></small></div>
    <div class="pf-row" data-pf-row="activity"><label>${T('Activity level', 'അധ്വാനത്തിന്റെ തോത്')}</label>
      <div class="seg seg-3">${Object.entries(ACTIVITY).map(([k, a]) => seg('pf-act', k, p.activity, a.label)).join('')}</div>
      <small class="pf-band" data-pf-actdesc></small></div>
    <div class="pf-row" data-pf-row="status"><label>${T('Life stage', 'ജീവിതഘട്ടം')}</label>
      <div class="seg seg-3">${seg('pf-status', 'none', p.status, T('Not pregnant', 'ഗർഭിണിയല്ല'))}${seg('pf-status', 'preg', p.status, T('🤰 Pregnant', '🤰 ഗർഭിണി'))}${seg('pf-status', 'lact', p.status, T('🤱 Breastfeeding', '🤱 മുലയൂട്ടുന്നു'))}</div></div>
  </div>`;
}

function syncProfileUI(src) {
  const p = state.person;
  document.querySelectorAll('[data-pf="age"]').forEach(i => { if (i !== src) i.value = i.type === 'range' ? Math.min(p.age, 90) : p.age; });
  document.querySelectorAll('[data-pf="name"]').forEach(i => { if (i !== src) i.value = p.name || ''; });
  document.querySelectorAll('[data-pf-sex]').forEach(b => b.classList.toggle('active', b.dataset.pfSex === p.sex));
  document.querySelectorAll('[data-pf-act]').forEach(b => b.classList.toggle('active', b.dataset.pfAct === p.activity));
  document.querySelectorAll('[data-pf-status]').forEach(b => b.classList.toggle('active', b.dataset.pfStatus === p.status));
  document.querySelectorAll('[data-pf-row="activity"]').forEach(r => { r.hidden = p.age < 18; });
  document.querySelectorAll('[data-pf-row="status"]').forEach(r => { r.hidden = !canBePregnant(p); });
  document.querySelectorAll('[data-pf-band]').forEach(s => {
    s.textContent = T(`ICMR age group: ${AGE_BANDS[ageBand(p.age)]}${p.age < 18 ? ' · energy assumes a normally active child' : ''}`,
      `ICMR പ്രായവിഭാഗം: ${AGE_BANDS[ageBand(p.age)]}${p.age < 18 ? ' · സാധാരണ ഓടിച്ചാടി നടക്കുന്ന കുട്ടിയുടെ ഊർജ ആവശ്യം' : ''}`);
  });
  document.querySelectorAll('[data-pf-actdesc]').forEach(s => { s.textContent = ACTIVITY[p.activity]?.desc || ''; });
  updateProfileBtn();
  if ($('#rdaTable')) renderRdaTable();
  if ($('#plRda')) renderPlRda();
  if ($('#plOut') && state.plan) renderPlanOut();
}

function updateProfileBtn() {
  const b = $('#profileBtn'); if (!b) return;
  const p = state.person;
  const label = personLabel(p, false);
  b.innerHTML = `<span class="emoji pi">${personIcon(p)}</span><span class="pt"><b>${esc(p.name ? p.name + ' · ' : '')}${label.charAt(0).toUpperCase() + label.slice(1)}</b><small>${T(`${fmt(state.R.kcal)} kcal/day · tap to change`, `ദിവസം ${fmt(state.R.kcal)} kcal · മാറ്റാൻ തൊടുക`)}</small></span><span class="chev">▾</span>`;
}

function onProfileChange(src) {
  const p = state.person;
  p.age = clamp(Math.round(+p.age || 1), 1, 100);
  if (!canBePregnant(p)) p.status = 'none';
  state.R = computeRDA(p);
  store.set('np_person', p);
  syncProfileUI(src);
}

function openProfile() {
  state.pmodal = true;
  const m = $('#modal');
  m.hidden = false;
  document.body.style.overflow = 'hidden';
  m.innerHTML = `<div class="modal-card pmodal" role="dialog" aria-modal="true" aria-label="${T('Personal profile', 'വ്യക്തിഗത പ്രൊഫൈൽ')}">
    <button class="modal-close" data-act="close" aria-label="${T('Close', 'അടയ്ക്കുക')}">✕</button>
    <div class="pm-left">
      <h2>👤 ${T('Personal profile', 'വ്യക്തിഗത പ്രൊഫൈൽ')}</h2>
      <p class="hint">${T('Nutrient needs change with age, sex and life stage. Every percentage in the app is recalculated for this person.', 'പ്രായം, ലിംഗം, ജീവിതഘട്ടം എന്നിവ അനുസരിച്ച് പോഷക ആവശ്യങ്ങൾ മാറും. ആപ്പിലെ എല്ലാ ശതമാനവും ഈ വ്യക്തിക്കായി വീണ്ടും കണക്കാക്കും.')}</p>
      ${profileFormHtml()}
      <button class="btn btn-primary btn-block" data-act="close">✓ ${T('Apply to the whole app', 'ആപ്പിൽ മുഴുവൻ ബാധകമാക്കുക')}</button>
    </div>
    <div class="pm-right" id="rdaTable"></div>
  </div>`;
  syncProfileUI();
}

function renderRdaTable() {
  const R = state.R, p = state.person;
  const adult = computeRDA({ sex: p.sex, age: 30, activity: 'sed', status: 'none' });
  const diff = id => {
    const r = R[id] / adult[id];
    if (Math.abs(r - 1) < 0.03) return '';
    return `<span class="diff ${r > 1 ? 'up' : 'down'}">${r > 1 ? '▲' : '▼'} ${Math.round(Math.abs(r - 1) * 100)}%</span>`;
  };
  const act = p.age >= 18 && p.status === 'none' ? ACTIVITY[p.activity].label : '';
  $('#rdaTable').innerHTML = `
    <h3>${T('Recommended Dietary Allowances <span class="muted">per day</span>', 'ശുപാർശ ചെയ്യുന്ന പോഷക അളവുകൾ <span class="muted">ഒരു ദിവസം</span>')}</h3>
    <p class="hint">${T(`For <b>${personLabel(p)}</b>${act ? `, ${act.toLowerCase()} activity` : ''}. ▲▼ compare with a 30-year-old sedentary ${p.sex === 'f' ? 'woman' : 'man'}.`,
      `<b>${personLabel(p, false, 'dat')}</b>${act ? ` (${act})` : ''}. ▲▼ കുറഞ്ഞ അധ്വാനമുള്ള 30 വയസ്സുള്ള ${p.sex === 'f' ? 'സ്ത്രീയുമായുള്ള' : 'പുരുഷനുമായുള്ള'} താരതമ്യം.`)}</p>
    <div class="kpis rda-kpis">
      <div class="kpi"><b>${fmt(R.kcal)}</b><small>${T('Energy (kcal)', 'ഊർജം (kcal)')}</small></div>
      <div class="kpi"><b>${fmt(R.protein)} ${G}</b><small>${T('Protein', 'പ്രോട്ടീൻ')}</small></div>
      <div class="kpi"><b>${fmt(R.carbs)} ${G}</b><small>${T('Carbohydrate', 'അന്നജം')}</small></div>
      <div class="kpi"><b>${fmt(R.fiber)} ${G}</b><small>${T('Fibre', 'നാരുകൾ')}</small></div>
    </div>
    <div class="rda-cols">${CAT_ORDER.map(c => `<div style="${catVars(c)}">
      <h4>${CATEGORIES[c].icon} ${CATEGORIES[c].name}</h4>
      <table class="rda-t">${NUTRIENTS.filter(n => n.cat === c).map(n => `<tr><td>${n.name}${n.limit ? ` <small>(${T('limit', 'പരിധി')})</small>` : ''}</td><td><b>${fmt(R[n.id])}</b> ${n.unit}</td><td>${diff(n.id)}</td></tr>`).join('')}</table>
    </div>`).join('')}</div>
    <p class="hint" style="margin-top:10px">${T('Source: ICMR-NIN Nutrient Requirements for Indians 2020; NIH Dietary Reference Intakes where ICMR gives none.', 'സ്രോതസ്സ്: ICMR-NIN Nutrient Requirements for Indians 2020; ICMR നൽകാത്തവയ്ക്ക് NIH Dietary Reference Intakes.')}
      ${p.status === 'preg' ? T('Pregnancy values are for the 2nd–3rd trimester. Iron-folic acid tablets prescribed by your doctor are still needed.', 'ഗർഭകാല മൂല്യങ്ങൾ 2-ഉം 3-ഉം ത്രൈമാസങ്ങൾക്കുള്ളതാണ്. ഡോക്ടർ നിർദ്ദേശിക്കുന്ന അയൺ-ഫോളിക് ആസിഡ് ഗുളികകൾ തുടർന്നും ആവശ്യമാണ്.') : ''}</p>`;
}

/* ================================================================
   WEEKLY PLANNER UI
   ================================================================ */
function renderPlanner() {
  const pr = state.prefs;
  if (typeof fam !== 'undefined' && fam.view === 'fam') {
    app.innerHTML = `<div class="page-head"><div>
      <h1>${T('Family <span>menu</span>', 'കുടുംബ <span>മെനു</span>')}</h1>
      <p>${T('One weekly menu for everyone at home, with each person\'s portion.', 'വീട്ടിലെ എല്ലാവർക്കും ഒരു ആഴ്ചത്തെ മെനു, ഓരോരുത്തരുടെയും അളവോടെ.')}</p></div></div>
      ${memberSwitchHtml(true)}<section id="famOut"></section>`;
    return renderFamilyView();
  }
  app.innerHTML = `
    ${typeof memberSwitchHtml === 'function' ? memberSwitchHtml(true) : ''}
    <div class="page-head"><div>
      <h1>${T('Weekly <span>Balanced Diet Planner</span>', 'ആഴ്ചത്തെ <span>സമീകൃതാഹാര പ്ലാനർ</span>')}</h1>
      <p>${T('Tell us who the plan is for and what they love to eat. We build a 7-day timetable around their favourite foods, made healthier, that still supplies all the essential nutrients within the week.',
        'പ്ലാൻ ആർക്കാണെന്നും അവർക്ക് എന്ത് കഴിക്കാനാണ് ഇഷ്ടമെന്നും പറയൂ. അവരുടെ ഇഷ്ടഭക്ഷണങ്ങൾ ആരോഗ്യകരമാക്കി, ആഴ്ചയ്ക്കുള്ളിൽ എല്ലാ അവശ്യ പോഷകങ്ങളും ലഭിക്കുന്ന 7 ദിവസത്തെ ടൈംടേബിൾ തയ്യാറാക്കാം.')}</p>
    </div></div>
    <div class="planner-layout">
      <aside class="pl-left">
        <div class="panel panel-pad"><h3><span class="step">1</span> ${T('Who is this plan for?', 'പ്ലാൻ ആർക്കാണ്?')}</h3>${profileFormHtml()}<div id="plRda"></div></div>
        <div class="panel panel-pad"><h3><span class="step">2</span> ${T('Food preferences', 'ഭക്ഷണ മുൻഗണനകൾ')}</h3>
          <div class="pf-row"><label>${T('Diet', 'ഭക്ഷണരീതി')}</label><div class="seg seg-3">${Object.entries(DIETS).map(([k, l]) => `<button data-pl-diet="${k}" class="${pr.diet === k ? 'active' : ''}">${l}</button>`).join('')}</div></div>
          <div class="pf-row"><label>${T('Health goals <small>(optional)</small>', 'ആരോഗ്യ ലക്ഷ്യങ്ങൾ <small>(നിർബന്ധമില്ല)</small>')}</label><div id="goalPick">${goalPickerHtml(true)}</div></div>
          ${occasionPickerHtml()}
          ${typeof budgetToggleHtml === 'function' ? budgetToggleHtml() : ''}
          <div class="pf-row"><label>${T('Avoid <small>(allergy / dislike)</small>', 'ഒഴിവാക്കേണ്ടവ <small>(അലർജി / ഇഷ്ടമില്ലാത്തവ)</small>')}</label><div class="chips">${Object.entries(AVOID).map(([k, a]) => `<button class="chip ${pr.avoid.includes(k) ? 'active' : ''}" data-pl-avoid="${k}">${a.label}</button>`).join('')}</div></div>
        </div>
        <div class="panel panel-pad"><h3><span class="step">3</span> ${T('Favourite foods', 'ഇഷ്ടഭക്ഷണങ്ങൾ')}</h3>
          <p class="hint">${T('Add what they like most, most loved first. Higher priority means it appears more often in the week (up to 4 times).', 'ഏറ്റവും ഇഷ്ടമുള്ളത് ആദ്യം എന്ന ക്രമത്തിൽ ചേർക്കുക. മുൻഗണന കൂടുന്തോറും ആഴ്ചയിൽ കൂടുതൽ തവണ (4 തവണ വരെ) വരും.')}</p>
          <div class="fav-add"><input id="favInput" placeholder="${T('Type a favourite, e.g. ice cream, cake, salad…', 'ഇഷ്ടഭക്ഷണം ടൈപ്പ് ചെയ്യുക, ഉദാ: ഐസ്ക്രീം, കേക്ക്, പായസം…')}" maxlength="40"><button class="btn btn-primary btn-sm" data-pl-act="addfav">${T('Add', 'ചേർക്കുക')}</button></div>
          <div id="favList"></div>
          <div class="fav-sugg"><small>${T('Quick add:', 'പെട്ടെന്ന് ചേർക്കാൻ:')}</small>${FAV_SUGGESTIONS.map(([e, t]) => `<button class="chip" data-pl-fav="${esc(t)}"><span class="emoji">${e}</span> ${esc(t)}</button>`).join('')}</div>
        </div>
        <button class="btn btn-primary btn-plan" data-pl-act="plan">✨ ${T('Plan Balanced Diet', 'സമീകൃതാഹാരം പ്ലാൻ ചെയ്യുക')}</button>
      </aside>
      <section id="plOut"></section>
    </div>`;
  syncProfileUI();
  renderFavList();
  renderPlanOut();
}

function renderPlRda() {
  const R = state.R;
  $('#plRda').innerHTML = `<div class="pl-rda">
    <div><b>${fmt(R.kcal)}</b><small>${T('kcal / day', 'kcal / ദിവസം')}</small></div><div><b>${fmt(R.protein)} ${G}</b><small>${T('Protein', 'പ്രോട്ടീൻ')}</small></div>
    <div><b>${fmt(R.ca)} mg</b><small>${N.ca.name}</small></div><div><b>${fmt(R.fe)} mg</b><small>${N.fe.name}</small></div>
  </div><button class="link-btn" data-act="profile">${T('See all 35 daily allowances →', '35 ദൈനംദിന അളവുകളും കാണുക →')}</button>`;
}

function renderFavList() {
  const el = $('#favList'); if (!el) return;
  const favs = state.prefs.favs;
  if (!favs.length) { el.innerHTML = `<div class="fav-empty">${T('No favourites yet. Add one above or tap a quick pick.', 'ഇഷ്ടഭക്ഷണങ്ങൾ ഒന്നും ചേർത്തിട്ടില്ല. മുകളിൽ ടൈപ്പ് ചെയ്യുകയോ താഴെ നിന്ന് തിരഞ്ഞെടുക്കുകയോ ചെയ്യുക.')}</div>`; return; }
  el.innerHTML = favs.map((t, i) => {
    const m = matchFav(t, state.prefs);
    const n = m.recipes.length;
    const status = m.none ? `<span class="fs bad">✗ ${T('No recipe found. Try another word.', 'പാചകക്കുറിപ്പ് കണ്ടെത്തിയില്ല. മറ്റൊരു വാക്ക് നോക്കൂ.')}</span>`
      : !n ? `<span class="fs bad">✗ ${T('Not possible with the chosen diet / avoid list', 'തിരഞ്ഞെടുത്ത ഭക്ഷണരീതി / ഒഴിവാക്കൽ പട്ടിക പ്രകാരം സാധ്യമല്ല')}</span>`
      : m.blocked ? `<span class="fs warn">⚠ ${T(`${n} alternative${n > 1 ? 's' : ''} that fit the diet`, `ഭക്ഷണരീതിക്ക് യോജിച്ച ${n} പകരം വിഭവങ്ങൾ`)}</span>`
      : `<span class="fs ok">✓ ${T(`${n} healthy recipe${n > 1 ? 's' : ''}`, `${n} ആരോഗ്യകരമായ പാചകക്കുറിപ്പുകൾ`)}: ${m.recipes.slice(0, 2).map(r => esc(r.name)).join(', ')}${n > 2 ? '…' : ''}</span>`;
    return `<div class="fav-chip"><span class="prio">${i + 1}</span><div class="fav-main"><b>${esc(t)}</b>${status}</div>
      <button class="icon-btn up" data-pl-up="${i}" title="${T('Higher priority', 'മുൻഗണന കൂട്ടുക')}" ${i === 0 ? 'disabled' : ''}>↑</button>
      <button class="icon-btn up" data-pl-down="${i}" title="${T('Lower priority', 'മുൻഗണന കുറയ്ക്കുക')}" ${i === favs.length - 1 ? 'disabled' : ''}>↓</button>
      <button class="icon-btn" data-pl-del="${i}" title="${T('Remove', 'നീക്കുക')}">✕</button></div>`;
  }).join('');
}

function addFav(text) {
  text = String(text).trim().replace(/\s+/g, ' ');
  if (!text) return;
  if (state.prefs.favs.some(f => normTxt(f) === normTxt(text))) return toast(T('Already in the list', 'ഇത് പട്ടികയിൽ ഉണ്ട്'));
  if (state.prefs.favs.length >= 8) return toast(T('Up to 8 favourites', 'പരമാവധി 8 ഇഷ്ടഭക്ഷണങ്ങൾ'));
  state.prefs.favs.push(text);
  savePrefs(); renderFavList();
}
const savePrefs = () => store.set('np_prefs', state.prefs);

function makePlan(newSeed) {
  if (!state.prefs.favs.length) toast(T('No favourites added, so we\'ll plan a balanced Kerala week', 'ഇഷ്ടഭക്ഷണങ്ങൾ ചേർത്തിട്ടില്ല, അതിനാൽ ഒരു സമീകൃത കേരള ആഴ്ച പ്ലാൻ ചെയ്യുന്നു'));
  const seed = newSeed ? Math.floor(Math.random() * 1e9) : 7;
  state.plan = planWeek(state.person, state.prefs, seed);
  state.plSel = null;
  store.set('np_plan', state.plan);
  renderPlanOut();
  requestAnimationFrame(() => $('#plOut')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}

function planIsStale(plan) {
  const a = plan.person, b = state.person;
  return a.age !== b.age || a.sex !== b.sex || a.activity !== b.activity || a.status !== b.status
    || JSON.stringify(plan.prefs) !== JSON.stringify(state.prefs);
}

/** Everything needed to show or print a plan */
function planSummary(plan) {
  const P = plan.person;
  const { R, MAX } = planTargets(P, plan.prefs);
  const goal = goalOf(plan.prefs);
  const TG = {}; for (const k in R) TG[k] = R[k] * 7;
  const { week, dayKcal } = planTotals(plan);
  const req = goalReq(plan.prefs);
  const cov = id => week[id] / TG[id] * 100;
  const met = req.filter(id => cov(id) >= metThreshold(id) * 100);
  const unmet = req.filter(id => cov(id) < metThreshold(id) * 100);
  const allMet = !unmet.length;
  const avgKcal = dayKcal.reduce((a, b) => a + b, 0) / 7;
  const favServed = plan.favRes.filter(f => f.placed);
  // advice
  const adv = [];
  if (goal) {
    const removed = [...goal.avoidSet].filter(id => FOOD[id]).map(id => FOOD[id].name.split(' (')[0]);
    adv.push(['🎯', T(`Plan adapted for <b>${esc(L(goal.name))}</b>. Left out: ${esc(removed.join(', ') || 'nothing')}.`, `<b>${esc(L(goal.name))}</b> എന്നതിനായി ക്രമീകരിച്ച പ്ലാൻ. ഒഴിവാക്കിയവ: ${esc(removed.join(', ') || 'ഒന്നുമില്ല')}.`)]);
    Object.entries(MAX).forEach(([k, v]) => { const d = week[k] / 7; adv.push([d > v * 1.02 ? '⚠️' : '✅', T(`<b>${esc(N[k].name)}</b>: ${fmt(d)} ${N[k].unit}/day (limit ${fmt(v)}).`, `<b>${esc(N[k].name)}</b>: ദിവസം ${fmt(d)} ${N[k].unit} (പരിധി ${fmt(v)}).`)]); });
    (goal.tips || []).forEach(t => adv.push(['💡', esc(L(t))]));
    adv.push(['⚕️', `<b>${T('Important:', 'ശ്രദ്ധിക്കുക:')}</b> ${esc(L(goal.caution))}`]);
  }
  const oc = occasionOf(plan.prefs);
  if (oc) {
    adv.push([oc.icon, `<b>${esc(L(oc.name))}</b>${oc.d != null ? ` (${DAYS[oc.d]})` : ''}: ${esc(L(oc.desc))}`]);
    oc.tips.forEach(t => adv.push(['💡', esc(L(t))]));
  }
  const seasonUsed = [...new Set(plan.days.flatMap(day => Object.values(day).flatMap(s => slotItems(s, plan.prefs).map(i => i.id))))].filter(id => inSeason(id));
  if (seasonUsed.length) adv.push(['🌿', T(`In season now and used this week: ${esc(seasonUsed.map(id => FOOD[id].name.split(' (')[0]).join(', '))}. Fresher and cheaper.`, `ഇപ്പോൾ സീസണിലുള്ളതും ഈ ആഴ്ച ഉപയോഗിക്കുന്നതും: ${esc(seasonUsed.map(id => FOOD[id].name.split(' (')[0]).join(', '))}. കൂടുതൽ പുതിയതും വിലകുറഞ്ഞതും.`)]);
  if (fishBan() && plan.prefs.diet === 'nonveg') adv.push(['🚫', T('Trawling ban (June–July): if sea fish is hard to find, use karimeen, tilapia, rohu, mussels or eggs instead.', 'ട്രോളിംഗ് നിരോധനം (ജൂൺ–ജൂലൈ): കടൽമീൻ കിട്ടാനില്ലെങ്കിൽ കരിമീൻ, തിലാപ്പിയ, രോഹു, കല്ലുമ്മക്കായ, മുട്ട എന്നിവ ഉപയോഗിക്കുക.')]);
  const favList = favServed.map(f => `“${esc(f.text)}” ×${f.placed}`).join(', ');
  if (allMet) adv.push(['🎉', T(`<b>All ${req.length} targeted nutrients are fully supplied within the week</b> for ${personLabel(P)}, while eating favourites ${favList}.`,
    `${personLabel(P, false, 'dat')} <b>ലക്ഷ്യമിട്ട ${req.length} പോഷകങ്ങളും ആഴ്ചയ്ക്കുള്ളിൽ പൂർണ്ണമായി ലഭിക്കുന്നു</b>, ഇഷ്ടഭക്ഷണങ്ങൾ ${favList} കഴിച്ചുകൊണ്ടുതന്നെ.`)]);
  const lowGrouped = goal?.lowNote && unmet.length > 2;
  if (lowGrouped) adv.push(['⚠️', `${T('Below target this week:', 'ഈ ആഴ്ച ലക്ഷ്യത്തിൽ താഴെ:')} <b>${unmet.map(id => `${esc(N[id].name)} ${fmtPct(cov(id))}`).join(', ')}</b>. ${esc(L(goal.lowNote))}`]);
  // foods that would break a goal limit are not suggested
  const fitsLimits = f => Object.entries(MAX).every(([k, v]) => !(f.n[k] > 0) || f.n[k] * f.srv / 100 <= v * 0.15);
  (lowGrouped ? [] : unmet).forEach(id => {
    const n = N[id];
    const tops = FOODS.filter(f => foodAllowed(f.id, plan.prefs) && fitsLimits(f) && !['oil', 'spice', 'other'].includes(f.g) && f.n[id] > 0)
      .sort((a, b) => b.n[id] * b.srv - a.n[id] * a.srv).slice(0, 3).map(f => f.name.split(' (')[0]);
    const extra = id === 'b12' && plan.prefs.diet === 'veg' ? T(' Vitamin B12 is hard to get on a vegetarian diet; ask a doctor about a B12 supplement.', ' സസ്യാഹാരത്തിൽ വിറ്റാമിൻ B12 ലഭിക്കാൻ പ്രയാസമാണ്; B12 സപ്ലിമെന്റിനെക്കുറിച്ച് ഡോക്ടറോട് ചോദിക്കുക.')
      : id === 'iodine' ? T(' Use only iodised salt and store it closed.', ' അയഡിൻ ഉപ്പ് മാത്രം ഉപയോഗിക്കുക, അടച്ചു സൂക്ഷിക്കുക.')
      : id === 'fe' && P.status === 'preg' ? T(' In pregnancy iron needs are too high for diet alone; ICMR advises daily iron–folic acid tablets.', ' ഗർഭകാലത്ത് ഇരുമ്പിന്റെ ആവശ്യം ഭക്ഷണം കൊണ്ടു മാത്രം നിറവേറ്റാനാവില്ല; ദിവസവും അയൺ–ഫോളിക് ആസിഡ് ഗുളിക കഴിക്കാൻ ICMR നിർദ്ദേശിക്കുന്നു.') : '';
    const soft = SOFT_DATA.has(id) ? T(' (Many foods have no recorded value for this, so the real intake is likely higher.)', ' (പല ഭക്ഷണങ്ങളിലും ഇതിന്റെ അളവ് രേഖപ്പെടുത്തിയിട്ടില്ല, അതിനാൽ യഥാർത്ഥത്തിൽ ലഭിക്കുന്നത് കൂടുതലാകാനാണ് സാധ്യത.)') : '';
    const more = tops.length ? T(` Add more ${tops.join(', ')}.`, ` ${tops.join(', ')} എന്നിവ കൂടുതൽ ചേർക്കുക.`) : '';
    adv.push(['⚠️', T(`<b>${n.name}</b> reaches ${fmtPct(cov(id))} of the weekly need.${more}${extra}${soft}`,
      `<b>${n.name}</b> ആഴ്ചയിലെ ആവശ്യത്തിന്റെ ${fmtPct(cov(id))} വരെയേ എത്തുന്നുള്ളൂ.${more}${extra}${soft}`)]);
  });
  const dP = cov('vitD');
  if (dP < 100) adv.push(['☀️', T(`<b>Vitamin D</b>: food gives ${fmtPct(dP)}. The rest comes from sunlight: 15–30 min of midday sun on arms and face daily${P.age >= 60 ? ' (older skin makes less; a doctor may advise a supplement)' : ''}.`,
    `<b>വിറ്റാമിൻ D</b>: ഭക്ഷണം ${fmtPct(dP)} നൽകുന്നു. ബാക്കി സൂര്യപ്രകാശത്തിൽ നിന്ന്: ദിവസവും 15–30 മിനിറ്റ് ഉച്ചവെയിൽ കൈകളിലും മുഖത്തും${P.age >= 60 ? ' (പ്രായമായവരുടെ ചർമ്മം കുറച്ചേ ഉണ്ടാക്കൂ; ഡോക്ടർ സപ്ലിമെന്റ് നിർദ്ദേശിച്ചേക്കാം)' : ''}.`)]);
  adv.push(['🧂', T(`Use <b>iodised salt, about ${plan.salt} g a day</b> in cooking (already counted). Avoid extra salt, pickles and papadam.`,
    `പാചകത്തിൽ <b>ദിവസം ഏകദേശം ${plan.salt} ഗ്രാം അയഡിൻ ഉപ്പ്</b> (ഇതിനകം കണക്കാക്കിയിട്ടുണ്ട്). അധിക ഉപ്പ്, അച്ചാർ, പപ്പടം ഒഴിവാക്കുക.`)]);
  const glasses = Math.round(R.water * 0.8 / 250);
  if (goal?.fluidByDoctor) adv.push(['💧', T('<b>Fluids:</b> drink only the amount your doctor advises.', '<b>വെള്ളം:</b> ഡോക്ടർ നിർദ്ദേശിക്കുന്ന അളവിൽ മാത്രം കുടിക്കുക.')]);
  else adv.push(['💧', T(`Drink about <b>${glasses} glasses of water</b> a day (${fmt(R.water * 0.8 / 1000)} L); food supplies the rest.`,
    `ദിവസം ഏകദേശം <b>${glasses} ഗ്ലാസ് വെള്ളം</b> കുടിക്കുക (${fmt(R.water * 0.8 / 1000)} ലിറ്റർ); ബാക്കി ഭക്ഷണത്തിൽ നിന്ന് ലഭിക്കും.`)]);
  if (P.status === 'preg' || P.status === 'lact') adv.push(['🤰', T('Continue iron–folic acid and calcium tablets as prescribed by your doctor; this plan does not replace them.', 'ഡോക്ടർ നിർദ്ദേശിച്ച അയൺ–ഫോളിക് ആസിഡ്, കാൽസ്യം ഗുളികകൾ തുടരുക; ഈ പ്ലാൻ അവയ്ക്ക് പകരമല്ല.')]);
  if (P.age < 13) adv.push(['🧒', T(`Portions are sized for a child's need of ${fmt(R.kcal)} kcal/day. Serve smaller helpings more often if needed.`, `കുട്ടിയുടെ ദിവസേനയുള്ള ${fmt(R.kcal)} kcal ആവശ്യത്തിനനുസരിച്ചാണ് അളവുകൾ. ആവശ്യമെങ്കിൽ ചെറിയ അളവിൽ പല തവണയായി നൽകുക.`)]);
  plan.favRes.filter(f => !f.placed).forEach(f => adv.push(['🔎', T(`Couldn't fit “${esc(f.text)}” ${f.none ? '(no matching recipe; try a different word)' : f.limit ? '(too high in nutrients this health goal limits)' : f.n ? '(week already full of favourites)' : goal ? '(not suitable for the health goal, diet or avoid list)' : '(not allowed by the chosen diet / avoid list)'}.`,
    `“${esc(f.text)}” ഉൾപ്പെടുത്താനായില്ല ${f.none ? '(യോജിക്കുന്ന പാചകക്കുറിപ്പില്ല; മറ്റൊരു വാക്ക് നോക്കൂ)' : f.limit ? '(ഈ ആരോഗ്യ ലക്ഷ്യം പരിമിതപ്പെടുത്തുന്ന പോഷകങ്ങൾ കൂടുതൽ)' : f.n ? '(ആഴ്ചയിൽ ഇതിനകം ഇഷ്ടഭക്ഷണങ്ങൾ നിറഞ്ഞു)' : goal ? '(ആരോഗ്യ ലക്ഷ്യത്തിനോ ഭക്ഷണരീതിക്കോ ഒഴിവാക്കൽ പട്ടികയ്ക്കോ യോജിക്കുന്നില്ല)' : '(തിരഞ്ഞെടുത്ത ഭക്ഷണരീതി / ഒഴിവാക്കൽ പട്ടിക അനുവദിക്കുന്നില്ല)'}.`)]));
  const ratio = met.length / req.length;
  return { P, R, MAX, goal, TG, week, dayKcal, req, cov, met, unmet, allMet, avgKcal, favServed, adv, ratio };
}
function planShopping(plan) {
  const shop = {};
  plan.days.forEach(day => Object.values(day).forEach(s => slotItems(s, plan.prefs).forEach(i => { shop[i.id] = (shop[i.id] || 0) + i.g; })));
  shop.salt = (shop.salt || 0) + plan.salt * 7;
  const byGroup = {};
  Object.entries(shop).forEach(([id, g]) => { const f = FOOD[id]; (byGroup[f.g] = byGroup[f.g] || []).push([f, g]); });
  const qty = g => g >= 1000 ? `${(g / 1000).toFixed(g >= 10000 ? 0 : 1)} ${T('kg', 'കിലോ')}` : `${Math.round(g)} ${G}`;
  return { byGroup, qty };
}

function renderPlanOut() {
  const el = $('#plOut'); if (!el) return;
  const plan = state.plan;
  if (!plan) {
    el.innerHTML = `<div class="panel pl-empty">
      <div class="emoji" style="font-size:70px">🗓️</div>
      <h3>${T('Your 7-day timetable will appear here', '7 ദിവസത്തെ ടൈംടേബിൾ ഇവിടെ കാണാം')}</h3>
      <p class="hint">${T('Set the age and favourites on the left, then press <b>Plan Balanced Diet</b>. Every favourite is turned into a healthier version and combined with Kerala meals so that <b>all essential nutrients are covered within the week</b>.',
        'ഇടതുവശത്ത് പ്രായവും ഇഷ്ടഭക്ഷണങ്ങളും നൽകി <b>സമീകൃതാഹാരം പ്ലാൻ ചെയ്യുക</b> അമർത്തുക. ഓരോ ഇഷ്ടഭക്ഷണവും ആരോഗ്യകരമായ രൂപത്തിലാക്കി കേരള ഭക്ഷണങ്ങളോടൊപ്പം ചേർക്കും, അങ്ങനെ <b>ആഴ്ചയ്ക്കുള്ളിൽ എല്ലാ അവശ്യ പോഷകങ്ങളും ലഭിക്കും</b>.')}</p>
      <div class="how-steps"><div><span>1</span>${T('Age & sex → daily allowances (ICMR 2020)', 'പ്രായം, ലിംഗം → ദൈനംദിന അളവുകൾ (ICMR 2020)')}</div><div><span>2</span>${T('Favourites placed first, by priority', 'ഇഷ്ടഭക്ഷണങ്ങൾ ആദ്യം, മുൻഗണനാക്രമത്തിൽ')}</div><div><span>3</span>${T('Other meals chosen to fill nutrient gaps', 'പോഷകക്കുറവ് നികത്തുന്ന മറ്റു ഭക്ഷണങ്ങൾ')}</div><div><span>4</span>${T('Nutrient boosts added until the week is complete', 'ആഴ്ച സമ്പൂർണ്ണമാകുന്നതുവരെ പോഷക ബൂസ്റ്റുകൾ')}</div></div>
    </div>`;
    return;
  }
  const { P, R, MAX, goal, TG, week, dayKcal, req, cov, met, unmet, allMet, avgKcal, favServed, adv, ratio } = planSummary(plan);
  const C = 2 * Math.PI * 54;
  const color = allMet ? '#16a34a' : ratio > 0.85 ? '#65a30d' : '#f59f00';
  if (!state.plSel) {
    // default: first favourite slot, else Monday lunch
    let sel = [0, 'L'];
    outer: for (let d = 0; d < 7; d++) for (const m of PLAN_MEALS) if (plan.days[d][m.k]?.fav || plan.days[d][m.k]?.fixed) { sel = [d, m.k]; break outer; }
    if (!plan.days[sel[0]][sel[1]]) sel = [0, 'D'];
    state.plSel = sel;
  }

  const cell = (d, mk) => {
    const s = plan.days[d][mk];
    if (!s) return `<td class="tt-empty">—</td>`;
    const r = RECIPE[s.rid];
    const kc = slotVec(s, plan.prefs).kcal;
    const sel = state.plSel[0] === d && state.plSel[1] === mk;
    const nb = s.adds.length;
    return `<td><button class="tt-cell ${s.fav ? 'fav' : ''} ${s.fixed ? 'fest' : ''} ${sel ? 'sel' : ''}" data-pl-cell="${d},${mk}">
      ${s.fav ? `<span class="star" title="${T('Favourite', 'ഇഷ്ടഭക്ഷണം')}">⭐</span>` : s.fixed ? `<span class="star">${OCCASIONS[s.fixed].icon}</span>` : ''}
      <span class="emoji">${r.emoji}</span><b>${esc(r.name)}</b>
      <small>${fmt(kc)} kcal${nb ? ` · <i>+${nb} ${T(`boost${nb > 1 ? 's' : ''}`, 'ബൂസ്റ്റ്')}</i>` : ''}</small></button></td>`;
  };

  const ofLimit = T(' of limit', ' (പരിധി)');
  const covRow = n => {
    const isReq = req.includes(n.id);
    const gLim = MAX[n.id] != null && !isReq;
    const p = gLim ? week[n.id] / (MAX[n.id] * 7) * 100 : cov(n.id);
    let cls, label = fmtPct(p);
    if (gLim) cls = p > 100 ? 'over' : 'ok';
    else if (n.id === 'vitD') { cls = p >= 100 ? 'ok' : 'sun'; if (p < 100) label = `${fmtPct(p)} + ☀️`; }
    else if (n.limit) cls = p > 100 ? 'over' : 'ok';
    else if (!isReq) cls = 'nd';
    else cls = p >= metThreshold(n.id) * 100 ? 'ok' : p >= 70 ? 'mid' : 'low';
    return `<div class="cov ${cls}" data-goto="${n.id}" title="${esc(n.name)}: ${T(`${fmt(week[n.id])} ${n.unit} this week; target ${fmt(TG[n.id])} ${n.unit}`, `ഈ ആഴ്ച ${fmt(week[n.id])} ${n.unit}; ലക്ഷ്യം ${fmt(TG[n.id])} ${n.unit}`)}">
      <span class="nm">${cls === 'ok' && !n.limit && !gLim ? '✅ ' : ''}${n.name} <small>${fmt(week[n.id] / 7)} ${n.unit}/${T('day', 'ദിവസം')}</small></span>
      <span class="pv">${label}${n.limit || gLim ? ofLimit : ''}</span>
      <span class="bar"><i style="width:${Math.min(p, 100)}%"></i></span></div>`;
  };

  const { byGroup, qty } = planShopping(plan);
  const avoids = plan.prefs.avoid.map(a => AVOID[a].label.replace(/^\S+\s/, '')).join(', ');
  const title = ML_ON ? `${P.name ? esc(P.name) + 'യുടെ ' : ''}7 ദിവസത്തെ സമീകൃതാഹാരം` : `${esc(P.name ? P.name + "'s" : 'Your')} 7-day balanced diet`;

  el.innerHTML = `
    ${planIsStale(plan) ? `<div class="stale">🔄 ${T('You changed the profile or preferences since this plan was made.', 'ഈ പ്ലാൻ ഉണ്ടാക്കിയ ശേഷം പ്രൊഫൈലോ മുൻഗണനകളോ മാറ്റിയിട്ടുണ്ട്.')} <button class="btn btn-primary btn-sm" data-pl-act="plan">${T('Re-plan now', 'വീണ്ടും പ്ലാൻ ചെയ്യുക')}</button></div>` : ''}
    <div class="panel pl-summary">
      <div class="score-ring" style="width:130px;height:130px">
        <svg width="130" height="130" viewBox="0 0 130 130"><circle cx="65" cy="65" r="54" fill="none" stroke="#eef2ea" stroke-width="12"/>
        <circle cx="65" cy="65" r="54" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - ratio)}" transform="rotate(-90 65 65)"/></svg>
        <div class="val"><div><b style="color:${color};font-size:30px">${met.length}/${req.length}</b><small>${T('nutrients met', 'പോഷകങ്ങൾ ലഭിച്ചു')}</small></div></div>
      </div>
      <div class="pl-sum-text">
        <h2>${title}</h2>
        ${goal ? `<span class="goal-badge">${goal.icon} ${esc(L(goal.name))}</span>` : ''}
        ${occasionOf(plan.prefs) ? `<span class="goal-badge occ-badge">${occasionOf(plan.prefs).icon} ${esc(L(occasionOf(plan.prefs).name))}</span>` : ''}
        <p>${personLabel(P).replace(/^./, c => c.toUpperCase())} · ${DIETS[effDiet(plan.prefs)]}${avoids ? T(` · avoids ${avoids}`, ` · ഒഴിവാക്കുന്നത്: ${avoids}`) : ''}</p>
        <div class="kpis">
          <div class="kpi"><b>${fmt(avgKcal)}</b><small>${T(`avg kcal/day (need ${fmt(R.kcal)})`, `ശരാശരി kcal/ദിവസം (ആവശ്യം ${fmt(R.kcal)})`)}</small></div>
          <div class="kpi"><b>${fmt(week.protein / 7)} ${G}</b><small>${T(`protein/day (need ${fmt(R.protein)})`, `പ്രോട്ടീൻ/ദിവസം (ആവശ്യം ${fmt(R.protein)})`)}</small></div>
          <div class="kpi"><b>${fmt(week.fiber / 7)} ${G}</b><small>${T(`fibre/day (need ${fmt(R.fiber)})`, `നാരുകൾ/ദിവസം (ആവശ്യം ${fmt(R.fiber)})`)}</small></div>
          <div class="kpi"><b>${favServed.reduce((s, f) => s + f.placed, 0)}</b><small>${T('favourite meals', 'ഇഷ്ടഭക്ഷണ നേരങ്ങൾ')}</small></div>
        </div>
        <div class="fav-served">${favServed.map(f => `<span>⭐ ${esc(f.text)} ×${f.placed}</span>`).join('')}</div>
      </div>
      <div class="pl-actions">
        <button class="btn btn-ghost btn-sm" data-pl-act="regen" title="${T('Create a different combination', 'മറ്റൊരു കോമ്പിനേഷൻ ഉണ്ടാക്കുക')}">🔀 ${T('Shuffle plan', 'പ്ലാൻ മാറ്റുക')}</button>
        <button class="btn btn-ghost btn-sm" data-pl-act="print">🖨️ ${T('Print plan', 'പ്ലാൻ പ്രിന്റ്')}</button>
        <button class="btn btn-ghost btn-sm" data-share="me">📤 ${T('Share on WhatsApp', 'വാട്സ്ആപ്പിൽ ഷെയർ')}</button>
      </div>
    </div>

    <div class="panel tt-panel">
      <div class="tt-head"><h3>🗓️ ${T('Weekly timetable', 'ആഴ്ചത്തെ ടൈംടേബിൾ')}</h3><span class="hint">${T('⭐ = favourite · tap any meal for ingredients & recipe', '⭐ = ഇഷ്ടഭക്ഷണം · ചേരുവകളും പാചകവിധിയും കാണാൻ ഏതെങ്കിലും ഭക്ഷണത്തിൽ തൊടുക')}</span></div>
      <div class="tt-wrap"><table class="tt">
        <thead><tr><th></th>${DAYS.map((d, i) => `<th>${DAYS_SHORT[i]}<small>${d}</small></th>`).join('')}</tr></thead>
        <tbody>${mealsFor(plan.prefs).map(m => `<tr><th class="tt-meal"><span class="emoji">${m.icon}</span>${m.name}</th>${DAYS.map((_, d) => cell(d, m.k)).join('')}</tr>`).join('')}</tbody>
        <tfoot><tr><th>${T('Total', 'ആകെ')}</th>${dayKcal.map(k => `<td>${fmt(k)} kcal</td>`).join('')}</tr></tfoot>
      </table></div>
    </div>
    <div id="plDetail"></div>

    <div class="panel panel-pad" style="margin-top:16px"><h3>🩺 ${T('Expert notes for this plan', 'ഈ പ്ലാനിനുള്ള വിദഗ്ധ കുറിപ്പുകൾ')}</h3>
      <div class="tips">${adv.map(([e, t]) => `<div class="tip"><span class="emoji">${e}</span><span>${t}</span></div>`).join('')}</div></div>

    ${CAT_ORDER.map(c => `<div class="panel cov-section" style="${catVars(c)};margin-top:16px">
      <div class="cov-head"><span class="emoji" style="font-size:20px">${CATEGORIES[c].icon}</span><h4>${CATEGORIES[c].name}: ${T('weekly supply', 'ആഴ്ചയിലെ ലഭ്യത')}</h4><span class="avg">${T('target = 7 × daily allowance', 'ലക്ഷ്യം = 7 × ദൈനംദിന അളവ്')}</span></div>
      <div class="cov-grid">${NUTRIENTS.filter(n => n.cat === c).map(covRow).join('')}</div></div>`).join('')}
    <p class="hint" style="margin-top:10px">${T('✅ = fully supplied this week. Choline, vitamins E & K, B5 and iodine count as met at 75%, because many foods in the tables have no value recorded, so real intake is higher. Water, chloride, biotin, molybdenum, chromium and fluoride are shown but not targeted (they come mainly from drinks, salt and soil). Sodium is a limit.',
      '✅ = ഈ ആഴ്ച പൂർണ്ണമായി ലഭിച്ചു. കോളിൻ, വിറ്റാമിൻ E, K, B5, അയഡിൻ എന്നിവ 75% എത്തിയാൽ ലഭിച്ചതായി കണക്കാക്കുന്നു; പട്ടികകളിൽ പല ഭക്ഷണങ്ങളുടെയും മൂല്യം രേഖപ്പെടുത്തിയിട്ടില്ലാത്തതിനാൽ യഥാർത്ഥത്തിൽ ലഭിക്കുന്നത് കൂടുതലാണ്. വെള്ളം, ക്ലോറൈഡ്, ബയോട്ടിൻ, മോളിബ്ഡിനം, ക്രോമിയം, ഫ്ലൂറൈഡ് എന്നിവ കാണിക്കുന്നുണ്ടെങ്കിലും ലക്ഷ്യമിടുന്നില്ല (ഏറെയും പാനീയങ്ങൾ, ഉപ്പ്, മണ്ണ് എന്നിവയിൽ നിന്ന്). സോഡിയം ഒരു പരിധിയാണ്.')}</p>

    <div class="panel panel-pad" style="margin-top:16px"><h3>🛒 ${T('Weekly shopping list', 'ആഴ്ചത്തെ സാധനപ്പട്ടിക')}</h3><p class="hint">${T('Raw weights for the whole week (one person).', 'ഒരാൾക്ക് ഒരാഴ്ചത്തേക്ക് വേണ്ട പാകം ചെയ്യാത്ത തൂക്കം.')}</p>
      ${typeof budgetHtml === 'function' ? budgetHtml(byGroup, plan.prefs) : ''}
      <div class="shop">${Object.keys(GROUPS).filter(g => byGroup[g]).map(g => `<div class="shop-g"><h5>${GROUPS[g].icon} ${GROUPS[g].name}</h5>
        ${byGroup[g].sort((a, b) => b[1] - a[1]).map(([f, gr]) => `<div class="shop-i" data-food="${f.id}" data-g="${f.srv}"><span>${f.emoji} ${esc(f.name.split(' (')[0])}</span><b>${qty(gr)}${typeof rupees === 'function' ? rupees(f.id, gr) : ''}</b></div>`).join('')}</div>`).join('')}</div>
    </div>`;
  renderPlDetail();
}

function renderPlDetail() {
  const el = $('#plDetail'); if (!el || !state.plan) return;
  const [d, mk] = state.plSel;
  const s = state.plan.days[d][mk];
  if (!s) { el.innerHTML = ''; return; }
  const r = RECIPE[s.rid];
  const { R } = planTargets(state.plan.person, state.plan.prefs);
  const items = slotItems(s, state.plan.prefs);
  const v = slotVec(s, state.plan.prefs);
  const dropped = removedItems(r, state.plan.prefs);
  const hl = NUTRIENTS.filter(n => !['water', 'na', 'cl'].includes(n.id))
    .map(n => ({ n, p: v[n.id] / R[n.id] * 100 })).filter(x => x.p >= 5).sort((a, b) => b.p - a.p).slice(0, 8);
  const kindTag = k => k === 'boost' ? `<span class="ktag boost">🌱 ${T('Nutrient boost', 'പോഷക ബൂസ്റ്റ്')}</span>` : k === 'side' ? `<span class="ktag side">➕ ${T('On the side', 'കൂടെ')}</span>` : k === 'energy' ? `<span class="ktag energy">⚡ ${T('Energy extra', 'ഊർജ കൂട്ട്')}</span>` : '';
  el.innerHTML = `<div class="panel pl-detail">
    <div class="pd-head">
      <div class="pd-emoji">${r.emoji}</div>
      <div><small class="pd-when">${DAYS[d]} · ${(mealsFor(state.plan.prefs).find(m => m.k === mk) || MEAL_BY_K[mk]).icon} ${(mealsFor(state.plan.prefs).find(m => m.k === mk) || MEAL_BY_K[mk]).name}</small>
        <h3>${esc(r.name)}</h3>
        ${s.fixed ? `<span class="fav-tag" style="background:#fff0f6;color:#a61e4d">${OCCASIONS[s.fixed].icon} ${T(`${esc(L(OCCASIONS[s.fixed].name))} special, balanced portion`, `${esc(L(OCCASIONS[s.fixed].name))} വിശേഷം, സമീകൃത അളവിൽ`)}</span> ` : ''}
        ${dropped.length ? `<span class="fav-tag" style="background:#e7f5ff;color:#1c6fb8">${T(`Made without ${esc(dropped.join(', '))}`, `${esc(dropped.join(', '))} ഇല്ലാതെ തയ്യാറാക്കിയത്`)}</span> ` : ''}
        ${s.fav ? `<span class="fav-tag">⭐ ${T(`Their favourite: “${esc(s.fav)}”, healthy version`, `ഇഷ്ടഭക്ഷണം: “${esc(s.fav)}”, ആരോഗ്യകരമായ രൂപത്തിൽ`)}</span>` : ''}
      </div>
      <div class="pd-kcal"><b>${fmt(v.kcal)}</b><small>kcal</small></div>
    </div>
    <div class="pd-body">
      <div>
        <h4>${T('Ingredients', 'ചേരുവകൾ')} <small>(${T(`portion sized for ${personLabel(state.plan.person)}`, `${personLabel(state.plan.person, false, 'dat')} വേണ്ട അളവ്`)})</small></h4>
        <div class="pd-ing">${items.map(i => { const f = FOOD[i.id]; return `<div class="pd-i ${i.kind}" data-food="${f.id}" data-g="${i.g}">${thumb(f)}<span><b>${esc(f.name)}</b><small>${esc(f.local)}</small></span><span class="pd-g">${i.g} ${G}</span>${kindTag(i.kind)}</div>`; }).join('')}</div>
      </div>
      <div>
        <h4>👩‍🍳 ${T('How to make it', 'തയ്യാറാക്കുന്ന വിധം')}</h4><p class="pd-how">${esc(r.how)}</p>
        ${s.adds.some(a => a.kind === 'energy') ? `<p class="pd-how" style="background:#fff4e6">⚡ ${T('<b>Energy extras</b> add calories with almost no protein, potassium or phosphorus: use the oil in cooking, take koova (arrowroot) as kurukku, and honey in porridge. Sweeten tea with stevia powder instead of sugar.', '<b>ഊർജ കൂട്ടുകൾ</b> പ്രോട്ടീനോ പൊട്ടാസ്യമോ ഫോസ്ഫറസോ ഏറെക്കുറെ ഇല്ലാതെ കലോറി നൽകുന്നു: എണ്ണ പാചകത്തിൽ, കൂവ കുറുക്കായി, തേൻ കുറുക്കിൽ. ചായയ്ക്ക് പഞ്ചസാരയ്ക്ക് പകരം സ്റ്റീവിയ പൊടി.')}</p>` : ''}
        ${s.adds.some(a => a.kind === 'boost') ? `<p class="pd-how" style="background:#ebfbee">🌱 ${T('<b>Boosts</b> are blended or sprinkled into the dish to supply nutrients the week still needed. Taste stays the same.', 'ആഴ്ചയിൽ ഇനിയും വേണ്ട പോഷകങ്ങൾ നൽകാൻ <b>ബൂസ്റ്റുകൾ</b> വിഭവത്തിൽ അരച്ചു ചേർക്കുകയോ മുകളിൽ വിതറുകയോ ചെയ്യുന്നു. രുചി മാറില്ല.')}</p>` : ''}
        <h4>${T('This meal gives (% of daily need)', 'ഈ ഭക്ഷണം നൽകുന്നത് (ദിവസേന ആവശ്യത്തിന്റെ %)')}</h4>
        <div class="rich">${hl.map(x => `<span style="${catVars(x.n.cat)}">${fmtPct(x.p)} ${x.n.name}</span>`).join('')}</div>
        <button class="btn btn-ghost btn-sm" style="margin-top:14px" data-pl-act="openday">🍲 ${T(`Open ${DAYS[d]} in Dish Builder`, `${DAYS[d]} വിഭവം തയ്യാറാക്കലിൽ തുറക്കുക`)}</button>
      </div>
    </div>
  </div>`;
}

function openDayInDish(d) {
  const plan = state.plan;
  const agg = {};
  Object.values(plan.days[d]).forEach(s => slotItems(s, plan.prefs).forEach(i => { agg[i.id] = (agg[i.id] || 0) + i.g; }));
  agg.salt = (agg.salt || 0) + plan.salt;
  state.dish = Object.entries(agg).map(([id, g]) => ({ id, g: Math.round(g) }));
  state.dishName = T(`${DAYS[d]}: full day plan`, `${DAYS[d]}: ഒരു ദിവസത്തെ മുഴുവൻ പ്ലാൻ`);
  state.meal = 1;
  saveDish();
  setTab('dish');
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const t = e.target, el = s => t.closest(s);
  let x;
  if ((x = el('[data-act="profile"]'))) return openProfile();
  if ((x = el('[data-pf-sex]'))) { state.person.sex = x.dataset.pfSex; return onProfileChange(); }
  if ((x = el('[data-pf-act]'))) { state.person.activity = x.dataset.pfAct; return onProfileChange(); }
  if ((x = el('[data-pf-status]'))) { state.person.status = x.dataset.pfStatus; return onProfileChange(); }
  if ((x = el('[data-pl-diet]'))) {
    state.prefs.diet = x.dataset.plDiet; savePrefs();
    document.querySelectorAll('[data-pl-diet]').forEach(b => b.classList.toggle('active', b === x));
    if (state.tab === 'goals') return renderGoals();
    renderFavList(); return renderPlanOut();
  }
  if ((x = el('[data-pl-avoid]'))) {
    const k = x.dataset.plAvoid, a = state.prefs.avoid;
    state.prefs.avoid = a.includes(k) ? a.filter(v => v !== k) : [...a, k];
    savePrefs(); x.classList.toggle('active'); renderFavList(); return renderPlanOut();
  }
  if ((x = el('[data-pl-fav]'))) { addFav(x.dataset.plFav); return renderPlanOut(); }
  if (el('[data-pl-act="addfav"]')) { const i = $('#favInput'); addFav(i.value); i.value = ''; i.focus(); return renderPlanOut(); }
  if ((x = el('[data-pl-up]')) || (x = el('[data-pl-down]'))) {
    const up = 'plUp' in x.dataset, i = +(up ? x.dataset.plUp : x.dataset.plDown), j = up ? i - 1 : i + 1;
    const f = state.prefs.favs; if (j < 0 || j >= f.length) return;
    [f[i], f[j]] = [f[j], f[i]]; savePrefs(); renderFavList(); return renderPlanOut();
  }
  if ((x = el('[data-pl-del]'))) { state.prefs.favs.splice(+x.dataset.plDel, 1); savePrefs(); renderFavList(); return renderPlanOut(); }
  if (el('[data-pl-act="plan"]')) return makePlan(false);
  if (el('[data-pl-act="regen"]')) return makePlan(true);
  if (el('[data-pl-act="print"]')) return openPrintDialog();
  if (el('[data-pl-act="openday"]')) return openDayInDish(state.plSel[0]);
  if ((x = el('[data-pl-cell]'))) {
    const [d, mk] = x.dataset.plCell.split(',');
    state.plSel = [+d, mk];
    document.querySelectorAll('.tt-cell').forEach(b => b.classList.toggle('sel', b === x));
    renderPlDetail();
    return $('#plDetail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.pf === 'age') { if (t.value === '') return; state.person.age = +t.value; return onProfileChange(t); }
  if (t.dataset.pf === 'name') { state.person.name = t.value.trim(); store.set('np_person', state.person); updateProfileBtn(); }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'favInput' && e.key === 'Enter') { e.preventDefault(); addFav(e.target.value); e.target.value = ''; renderPlanOut(); }
});
