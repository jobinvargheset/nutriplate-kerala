/* ================================================================
   NutriPlate Kerala: Ask by voice (or by typing)
   - 🎤 uses the browser's speech recognition (Chrome / Edge / Safari)
     to turn speech into text. Typing works everywhere, also offline.
   - The request is understood by simple keyword rules (no AI):
     nutrients, meals, diet, health goals, ingredients and actions.
   - Answers come from the app's own dishes and foods, filtered by the
     person's diet and health goals.
   ================================================================ */
'use strict';

const SPEECH = window.SpeechRecognition || window.webkitSpeechRecognition;
const CAN_SPEAK = !!SPEECH && !window.npDesktop; // speech service is not available inside the Windows app
const VOICE = { rec: null, listening: false, spoken: false, last: null };

/* ---------- text helpers ---------- */
const vN = s => ' ' + String(s || '').toLowerCase()
  .replace(/[‌‍]/g, '')
  .replace(/[ൺ-ൿ]/g, c => CHILLU[c])
  .replace(/[^a-z0-9ഀ-ൿ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const isML = w => /[ഀ-ൿ]/.test(w);
/** Does the request contain any of these words? English: whole words; Malayalam: word stem anywhere */
function vHas(t, words) {
  return words.some(w => {
    const n = vN(w).trim();
    if (!n) return false;
    if (!isML(n)) return t.includes(' ' + n + ' ');
    // Malayalam adds endings to words, so match the start of a word (stem without the final ്)
    const stem = n.replace(/്$/, '');
    return t.includes(' ' + n + ' ') || (stem.length >= 4 && t.includes(' ' + stem));
  });
}
const vFind = (table, t) => { for (const [id, words] of table) if (vHas(t, words)) return id; return null; };

/* ---------- vocabulary ---------- */
const V_NUT = [
  ['b12', ['vitamin b12', 'b12', 'b 12', 'vitamin b 12', 'cobalamin', 'ബി12', 'ബി 12']],
  ['b9', ['folate', 'folic acid', 'folic', 'vitamin b9', 'b9', 'ഫോളിക്', 'ഫോളേറ്റ്']],
  ['b6', ['vitamin b6', 'b6', 'pyridoxine', 'ബി6']],
  ['b5', ['vitamin b5', 'b5', 'pantothenic']],
  ['b3', ['vitamin b3', 'b3', 'niacin', 'നിയാസിൻ']],
  ['b2', ['vitamin b2', 'b2', 'riboflavin', 'റൈബോഫ്ലേവിൻ']],
  ['b1', ['vitamin b1', 'b1', 'thiamine', 'thiamin', 'തയാമിൻ']],
  ['vitC', ['vitamin c', 'vit c', 'ascorbic', 'വിറ്റാമിൻ സി', 'ജീവകം സി']],
  ['vitA', ['vitamin a', 'vit a', 'retinol', 'beta carotene', 'വിറ്റാമിൻ എ', 'ജീവകം എ']],
  ['vitD', ['vitamin d', 'vit d', 'വിറ്റാമിൻ ഡി', 'ജീവകം ഡി']],
  ['vitE', ['vitamin e', 'vit e', 'വിറ്റാമിൻ ഇ']],
  ['vitK', ['vitamin k', 'vit k', 'വിറ്റാമിൻ കെ']],
  ['omega3', ['omega 3', 'omega three', 'omega', 'ഒമേഗ']],
  ['protein', ['protein', 'proteins', 'protien', 'high protein', 'മാംസ്യം', 'പ്രോട്ടീൻ', 'പ്രോട്ടിൻ']],
  ['fe', ['iron', 'ഇരുമ്പ്', 'അയൺ', 'അയേൺ']],
  ['ca', ['calcium', 'കാൽസ്യം', 'കാത്സ്യം']],
  ['fiber', ['fibre', 'fiber', 'roughage', 'നാര്', 'നാരുകൾ', 'നാരുള്ള', 'നാരടങ്ങിയ', 'ഫൈബർ']],
  ['mg', ['magnesium', 'മഗ്നീഷ്യം']],
  ['zn', ['zinc', 'സിങ്ക്']],
  ['k', ['potassium', 'പൊട്ടാസ്യം']],
  ['p', ['phosphorus', 'phosphorous', 'ഫോസ്ഫറസ്']],
  ['se', ['selenium', 'സെലീനിയം']],
  ['cu', ['copper', 'ചെമ്പ്']],
  ['mn', ['manganese', 'മാംഗനീസ്']],
  ['iodine', ['iodine', 'അയഡിൻ', 'അയോഡിൻ']],
  ['choline', ['choline', 'കോളിൻ']],
  ['carbs', ['carbohydrate', 'carbohydrates', 'carbs', 'carb', 'അന്നജം']],
  ['fat', ['fat', 'fats', 'fatty', 'oily', 'കൊഴുപ്പ്']],
  ['na', ['salt', 'sodium', 'ഉപ്പ്', 'സോഡിയം']],
  ['kcal', ['calorie', 'calories', 'kcal', 'energy', 'കലോറി', 'ഊർജം', 'ഊർജ്ജം']],
];
const V_LOW = ['low', 'less', 'light', 'lite', 'lower', 'reduced', 'without', 'no', 'കുറഞ്ഞ', 'കുറവുള്ള', 'കുറച്ച്'];
const V_MEAL = [
  ['B', ['breakfast', 'breakfasts', 'morning', 'പ്രാതൽ', 'പ്രഭാത', 'രാവിലെ', 'ബ്രേക്ക്ഫാസ്റ്റ്']],
  ['L', ['lunch', 'lunches', 'noon', 'afternoon meal', 'ഉച്ച', 'ഊണ്', 'ലഞ്ച്']],
  ['S', ['snack', 'snacks', 'evening', 'tea time', 'teatime', 'നാലുമണി', 'വൈകുന്നേര', 'പലഹാര', 'സ്നാക്ക്']],
  ['D', ['dinner', 'dinners', 'supper', 'night', 'tonight', 'അത്താഴ', 'രാത്രി', 'ഡിന്നർ']],
];
const V_DIET = [
  ['nonveg', ['non veg', 'nonveg', 'non vegetarian', 'നോൺ വെജ്', 'മാംസാഹാര']],
  ['egg', ['eggetarian']],
  ['veg', ['vegetarian', 'veg', 'veggie', 'pure veg', 'സസ്യാഹാര', 'വെജിറ്റേറിയൻ', 'വെജ്']],
];
const V_GROUP = [
  ['fish', ['fish', 'fishes', 'seafood', 'sea food', 'മീൻ', 'മത്സ്യ']],
  ['meat', ['meat', 'meats', 'ഇറച്ചി', 'മാംസം']],
  ['fruit', ['fruit', 'fruits', 'പഴ']],
  ['leafy', ['greens', 'leafy', 'leaves', 'ഇലക്കറി', 'ചീര']],
  ['veg', ['vegetable', 'vegetables', 'veggies', 'പച്ചക്കറി']],
  ['pulse', ['pulse', 'pulses', 'dal', 'dals', 'lentil', 'lentils', 'legume', 'legumes', 'beans', 'പയർ', 'പരിപ്പ്']],
  ['nut', ['nut', 'nuts', 'seed', 'seeds', 'dry fruit', 'dry fruits', 'അണ്ടിപ്പരിപ്പ്', 'വിത്ത്']],
  ['cereal', ['cereal', 'cereals', 'grain', 'grains', 'millet', 'millets', 'ധാന്യ']],
  ['dairy', ['dairy', 'milk products', 'പാലുൽപ']],
  ['tuber', ['tuber', 'tubers', 'root vegetables', 'കിഴങ്ങ്']],
];
const V_GOAL = [
  ['stone', ['kidney stone', 'kidney stones', 'stone', 'stones', 'വൃക്കയിലെ കല്ല്', 'മൂത്രക്കല്ല്']],
  ['ckd', ['kidney disease', 'kidney patient', 'kidney problem', 'ckd', 'renal', 'dialysis', 'വൃക്കരോഗ', 'കിഡ്നി']],
  ['diabetes', ['diabetes', 'diabetic', 'sugar patient', 'blood sugar', 'sugar free', 'low sugar', 'no sugar', 'sugar control', 'പ്രമേഹ', 'ഷുഗർ']],
  ['bp', ['blood pressure', 'bp', 'hypertension', 'high pressure', 'രക്തസമ്മർദ്ദ', 'രക്തസമ്മർദ', 'പ്രഷർ', 'ബിപി']],
  ['heart', ['heart', 'cholesterol', 'cardiac', 'ഹൃദയ', 'കൊളസ്ട്രോൾ']],
  ['fattyliver', ['fatty liver', 'liver disease', 'liver problem', 'ഫാറ്റി ലിവർ', 'കരൾ രോഗ']],
  ['anaemia', ['anaemia', 'anemia', 'anaemic', 'anemic', 'low hemoglobin', 'low haemoglobin', 'വിളർച്ച', 'ഹീമോഗ്ലോബിൻ']],
  ['thyroid', ['thyroid', 'hypothyroid', 'hypothyroidism', 'തൈറോയ്ഡ്']],
  ['pcos', ['pcos', 'pcod', 'polycystic']],
  ['gout', ['gout', 'uric acid', 'യൂറിക്']],
  ['acidity', ['acidity', 'gas trouble', 'heartburn', 'ulcer', 'gastritis', 'അസിഡിറ്റി', 'ഗ്യാസ്']],
  ['constipation', ['constipation', 'മലബന്ധ']],
  ['bones', ['bone', 'bones', 'joint', 'joints', 'osteoporosis', 'എല്ല്', 'സന്ധി']],
  ['fever', ['fever', 'flu', 'പനി', 'ജലദോഷ']],
  ['weakness', ['weakness', 'weak', 'tired', 'tiredness', 'fatigue', 'ക്ഷീണ']],
  ['diarrhoea', ['diarrhoea', 'diarrhea', 'loose motion', 'loose motions', 'വയറിളക്ക']],
  ['recovery', ['recovery', 'surgery', 'operation', 'ശസ്ത്രക്രിയ']],
  ['pregnancy', ['pregnancy', 'pregnant', 'expecting mother', 'ഗർഭ']],
  ['lactation', ['breastfeeding', 'breast feeding', 'lactation', 'nursing mother', 'feeding mother', 'മുലയൂട്ട']],
  ['kids', ['kids', 'kid', 'child', 'children', 'school', 'toddler', 'കുട്ടി', 'കുഞ്ഞ']],
  ['elderly', ['elderly', 'old age', 'senior', 'seniors', 'old people', 'പ്രായമായ', 'വയസ്സായ']],
  ['skin', ['skin', 'glowing skin', 'acne', 'pimple', 'pimples', 'ചർമ']],
  ['hair', ['hair', 'hair fall', 'മുടി']],
  ['brain', ['brain', 'memory', 'concentration', 'ഓർമ', 'തലച്ചോറ്']],
  ['immunity', ['immunity', 'immune', 'resistance', 'പ്രതിരോധ']],
  ['gym', ['gym', 'muscle', 'muscles', 'body building', 'bodybuilding', 'workout', 'athlete', 'ജിം', 'മസിൽ']],
  ['weightloss', ['weight loss', 'lose weight', 'losing weight', 'reduce weight', 'slim', 'fat loss', 'തടി കുറ', 'ഭാരം കുറ', 'വണ്ണം കുറ']],
  ['weightgain', ['weight gain', 'gain weight', 'put on weight', 'increase weight', 'underweight', 'തടി കൂട്ട', 'ഭാരം കൂട്ട', 'വണ്ണം കൂട്ട']],
];
const V_TAB = [
  ['today', ['diary', 'food diary', 'today tab', 'reminder', 'reminders', 'ഡയറി', 'ഓർമ്മപ്പെടുത്തൽ']],
  ['goals', ['health goals', 'goals', 'goal', 'ആരോഗ്യ ലക്ഷ്യ']],
  ['health', ['my health', 'health tab', 'weight', 'readings', 'reading', 'bmi', 'graph', 'എന്റെ ആരോഗ്യം', 'തൂക്കം']],
  ['dish', ['dish builder', 'builder', 'my dish', 'ഡിഷ്']],
  ['library', ['food library', 'library', 'foods list', 'ലൈബ്രറി']],
  ['explorer', ['nutrient explorer', 'explorer', 'nutrients list', 'all nutrients', 'പോഷകങ്ങൾ']],
  ['guide', ['guide', 'help', 'backup', 'back up', 'restore', 'ഗൈഡ്', 'ബാക്കപ്പ്']],
  ['planner', ['planner', 'weekly planner', 'my plan', 'the plan', 'weekly plan', 'പ്ലാനർ']],
];
const W_NAV = ['open', 'go to', 'goto', 'show', 'take me', 'switch to', 'navigate', 'display', 'തുറക്ക', 'കാണിക്ക', 'പോക'];
const W_PLAN = ['make a plan', 'make plan', 'make my plan', 'plan my week', 'plan the week', 'plan for the week', 'plan a week', 'create a plan', 'create plan', 'new plan', 'weekly menu', 'diet plan', 'meal plan', 'make a diet', 'generate', 'plan my diet', 'plan my meals', 'പ്ലാൻ ചെയ്യ', 'പ്ലാൻ ഉണ്ടാക്ക', 'ആഴ്ചത്തെ മെനു', 'ഡയറ്റ് പ്ലാൻ'];
const W_SHUFFLE = ['shuffle', 'another plan', 'different plan', 'change plan', 'change the plan', 'change my plan', 'new menu', 'വേറെ പ്ലാൻ', 'പ്ലാൻ മാറ്റ'];
const W_SHOP = ['shopping', 'shopping list', 'grocery', 'groceries', 'what to buy', 'market list', 'buy list', 'സാധനപ്പട്ടിക', 'വാങ്ങേണ്ട', 'ഷോപ്പിംഗ്'];
const W_TODAY = ['today', 'todays', 'ഇന്ന്', 'ഇന്നത്തെ'];
const W_TOMORROW = ['tomorrow', 'tomorrows', 'നാളെ', 'നാളത്തെ'];
const W_NEED = ['how much', 'daily need', 'daily requirement', 'requirement', 'should i take', 'should i eat', 'do i need', 'per day', 'എത്ര', 'ആവശ്യമുണ്ട്'];
const W_INFO = ['what is', 'what are', 'tell me about', 'benefits', 'benefit', 'why is', 'why do', 'deficiency', 'lack of', 'role of', 'uses of', 'എന്താണ്', 'ഗുണ', 'കുറവ്', 'അപര്യാപ്ത'];
const W_FOODS = ['food', 'foods', 'items', 'item', 'source', 'sources', 'ingredients', 'which', 'ഭക്ഷണങ്ങൾ', 'ഭക്ഷ്യവസ്തു', 'സാധനങ്ങൾ', 'ഉറവിട'];
const W_DISH = ['dish', 'dishes', 'recipe', 'recipes', 'meal', 'meals', 'menu', 'cook', 'curry', 'idea', 'ideas', 'വിഭവ', 'പാചക', 'കറി', 'കഴിക്കാൻ'];
const W_HOWTO = ['how to make', 'how to cook', 'how to prepare', 'how do i make', 'recipe of', 'recipe for', 'എങ്ങനെ ഉണ്ടാക്ക', 'ഉണ്ടാക്കുന്ന വിധം'];
const W_STOP = new Set(['i', 'me', 'my', 'a', 'an', 'the', 'to', 'for', 'of', 'and', 'or', 'with', 'in', 'on', 'at', 'is', 'are', 'it', 'some', 'any', 'please', 'want', 'need', 'give', 'get', 'show', 'list', 'suggest', 'tell', 'find', 'can', 'you', 'what', 'which', 'good', 'best', 'healthy', 'rich', 'high', 'low', 'food', 'foods', 'dish', 'dishes', 'recipe', 'recipes', 'meal', 'meals', 'make', 'how', 'cook', 'eat', 'have', 'that', 'this', 'there', 'do', 'does', 'something', 'kerala', 'indian', 'today', 'like', 'would', 'should', 'could', 'more', 'less', 'very', 'easy', 'quick', 'simple']);

/* Everyday words for foods whose full names are longer */
const V_ALIAS = {
  egg: ['egg', 'eggs', 'മുട്ട'], curd: ['curd', 'yogurt', 'yoghurt', 'dahi', 'തൈര്'], milk: ['milk', 'പാല്'], chicken: ['chicken', 'കോഴി', 'ചിക്കൻ'],
  prawns: ['prawn', 'prawns', 'shrimp', 'shrimps', 'ചെമ്മീൻ'], peanut: ['peanut', 'peanuts', 'groundnut', 'groundnuts', 'കപ്പലണ്ടി', 'നിലക്കടല'],
  banana: ['banana', 'bananas'], paneer: ['paneer', 'cottage cheese', 'പനീർ'], oats: ['oats', 'oat', 'ഓട്സ്'], ragi: ['ragi', 'finger millet', 'റാഗി', 'മുത്താറി'],
  beef: ['beef', 'ബീഫ്'], mutton: ['mutton', 'goat meat', 'മട്ടൻ'], soybean: ['soya', 'soy', 'soybean', 'soyabean', 'സോയ'], mushroom: ['mushroom', 'mushrooms', 'കൂൺ'],
};
/* Foods mentioned by name (English, local and Malayalam names) */
let V_FOODIDX = null;
function vFoodIndex() {
  if (V_FOODIDX) return V_FOODIDX;
  V_FOODIDX = FOODS.filter(f => !['oil', 'spice', 'other'].includes(f.g)).map(f => {
    const names = [f.en.split(' (')[0], ...(f.en.match(/\(([^)]+)\)/)?.[1].split(/[\/,]/) || []), ...String(f.tr || '').split(/[\/,]/), ...(typeof ML_FOOD !== 'undefined' && ML_FOOD[f.id] ? ML_FOOD[f.id].split(/[()\/,]/) : [])]
      .map(s => s.trim()).filter(s => s.length >= 3 && !/^(raw|ripe|dried|cooked|fresh|whole)$/i.test(s));
    return { id: f.id, names: [...new Set([...names, ...(V_ALIAS[f.id] || [])])] };
  });
  return V_FOODIDX;
}

/* ---------- understanding the request ---------- */
function vParse(raw) {
  const t = vN(raw);
  const q = { raw: String(raw).trim(), t };
  q.nut = vFind(V_NUT, t);
  q.low = !!q.nut && ['kcal', 'fat', 'na', 'carbs'].includes(q.nut) && vHas(t, V_LOW);
  q.meal = vFind(V_MEAL, t);
  q.diet = vFind(V_DIET, t);
  q.group = vFind(V_GROUP, t);
  q.goal = vFind(V_GOAL.filter(([id]) => GOAL[id]), t);
  q.tab = vFind(V_TAB, t);
  // foods named in the request; "no X" / "without X" excludes them
  q.ingr = []; q.without = [];
  vFoodIndex().forEach(({ id, names }) => {
    const hit = names.find(nm => vHas(t, [nm]));
    if (!hit) return;
    const n = vN(hit).trim();
    if (new RegExp(`(no|without|avoid|except|not) ${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(t)) q.without.push(id); else q.ingr.push(id);
  });
  if (q.goal === 'diabetes' && q.ingr.includes('sugar')) q.ingr = q.ingr.filter(i => i !== 'sugar');
  // what to do
  if (vHas(t, ['malayalam', 'മലയാളം']) && !ML_ON) q.kind = 'lang-ml';
  else if (vHas(t, ['english', 'ഇംഗ്ലീഷ്']) && ML_ON) q.kind = 'lang-en';
  else if (vHas(t, W_SHUFFLE)) q.kind = 'shuffle';
  else if (vHas(t, W_PLAN)) q.kind = 'plan';
  else if (vHas(t, W_SHOP)) q.kind = 'shop';
  else if (q.nut && N[q.nut] && vHas(t, W_NEED)) q.kind = 'need';
  else if (vHas(t, W_HOWTO)) q.kind = 'howto';
  else if (q.tab && vHas(t, W_NAV) && !q.nut && !q.meal) q.kind = 'nav';
  else if ((vHas(t, W_TODAY) || vHas(t, W_TOMORROW)) && !q.nut && !q.goal && !q.ingr.length) q.kind = 'today';
  else if (q.nut && N[q.nut] && !q.meal && vHas(t, W_INFO) && !vHas(t, W_DISH)) q.kind = 'info';
  else if (q.nut && !q.meal && !vHas(t, W_DISH) && (q.group || vHas(t, W_FOODS))) q.kind = 'foods';
  else if (q.nut && !q.meal && !q.goal && !q.ingr.length && !vHas(t, W_DISH)) q.kind = 'both';
  else if (q.nut || q.meal || q.goal || q.ingr.length || q.group || q.diet) q.kind = 'dishes';
  else q.kind = vNameMatches(q).length ? 'name' : 'unknown';
  q.tomorrow = vHas(t, W_TOMORROW);
  return q;
}

/** Dishes whose name or tags match words of the request */
function vNameMatches(q) {
  const words = q.t.trim().split(' ').filter(w => w.length >= 3 && !W_STOP.has(w));
  if (!words.length) return [];
  return RECIPES.map(r => {
    const hay = vN([r.en, r.name, ...r.tags].join(' '));
    const s = words.filter(w => hay.includes(' ' + w) || (w.length >= 4 && hay.includes(w))).length;
    return { r, s };
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6).map(x => x.r);
}

/* ---------- finding answers ---------- */
function vPrefs(q) {
  const base = state.prefs || {};
  const goals = goalIds(base);
  const prefs = { ...base, avoid: base.avoid || [], favs: base.favs || [], goals: q.goal && !goals.includes(q.goal) ? [...goals, q.goal].slice(-MAX_GOALS) : goals };
  if (q.diet) prefs.diet = q.diet;
  else if ((q.group === 'fish' || q.group === 'meat' || q.ingr.some(id => ['fish', 'meat'].includes(FOOD[id].g))) && (base.diet || 'nonveg') !== 'nonveg') prefs.diet = 'nonveg';
  else if (q.ingr.includes('egg') && (base.diet || 'nonveg') === 'veg') prefs.diet = 'egg';
  if (!prefs.diet) prefs.diet = 'nonveg';
  return prefs;
}

/** How well a dish covers the day's needs overall (number of nutrients ≥ 15% of daily need, minus heaviness) */
function vBalance(v) {
  const ids = requiredIds();
  return ids.filter(id => state.R[id] && v[id] >= state.R[id] * 0.15).length / ids.length - Math.max(0, v.kcal - 750) / 2000;
}

function vDishes(q, limit = 8) {
  const prefs = vPrefs(q);
  const g = goalOf(prefs);
  let list = RECIPES.filter(r => recipeAllowed(r, prefs) && !(r.meals.length === 0));
  if (q.meal) list = list.filter(r => r.meals.includes(q.meal));
  if (q.ingr.length) list = list.filter(r => q.ingr.some(id => r.items.some(([i]) => i === id)));
  if (q.group && !q.ingr.length) list = list.filter(r => r.items.some(([i]) => FOOD[i].g === q.group));
  if (q.without.length) list = list.filter(r => !r.items.some(([i]) => q.without.includes(i)));
  const scored = list.map(r => {
    const v = recipeVec(r, 1, prefs);
    let s;
    if (q.nut) s = q.low ? -v[q.nut] / (state.R[q.nut] || 1) + vBalance(v) * 0.2 : v[q.nut] / (state.R[q.nut] || 1) + vBalance(v) * 0.05;
    else s = vBalance(v) + goalPrefScore(r, g) * 2;
    return { r, v, s };
  }).sort((a, b) => b.s - a.s);
  return { items: scored.slice(0, limit), total: scored.length, prefs, g };
}

function vFoods(q, limit = 10) {
  const prefs = vPrefs(q);
  return rankFoods(q.nut, 'serving', q.group || 'all').filter(x => foodAllowed(x.f.id, prefs)).slice(0, limit);
}

/* ---------- showing answers ---------- */
const vMealNames = r => r.meals.map(k => MEAL_BY_K[k]?.name).filter(Boolean).join(' · ');
const vAmt = (id, v) => `${fmt(v)} ${N[id] ? N[id].unit : id === 'kcal' ? 'kcal' : ''}`;
const vNutName = id => id === 'kcal' ? T('calorie', 'കലോറി') : id === 'fat' ? T('fat', 'കൊഴുപ്പ്') : N[id] ? N[id].name : id;
const vPct = (id, v) => state.R[id] ? Math.round(v / state.R[id] * 100) : null;

function vDishCard(r, v, q, i) {
  const main = q.nut && (N[q.nut] || q.nut === 'kcal' || q.nut === 'fat')
    ? `<span class="vc-why"><b>${vAmt(q.nut, v[q.nut])}</b> ${esc(vNutName(q.nut))}${vPct(q.nut, v[q.nut]) != null && !q.low ? ` · ${T(`${vPct(q.nut, v[q.nut])}% of daily need`, `ദിവസ ആവശ്യത്തിന്റെ ${vPct(q.nut, v[q.nut])}%`)}` : ''}</span>`
    : '';
  const tops = requiredIds().filter(id => state.R[id] && id !== q.nut).map(id => [id, v[id] / state.R[id]]).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([id, p]) => `${esc(N[id].name)} ${Math.round(p * 100)}%`).join(' · ');
  const tag = { veg: '🥬', egg: '🥚', nonveg: '🍗' }[r.diet] || '';
  return `<div class="vc-dish" style="animation-delay:${i * 40}ms">
    <button class="vc-dish-top" data-vact="more" data-rid="${r.id}" aria-expanded="false">
      <span class="vc-emoji">${r.emoji}</span>
      <span class="vc-dish-main"><b>${esc(r.name)}</b>
        <small>${tag} ${esc(vMealNames(r))} · ${fmt(v.kcal)} kcal · ${fmt(v.protein)} ${G} ${T('protein', 'പ്രോട്ടീൻ')}</small>
        ${main}
        <small class="vc-tops">${T('Also rich in', 'കൂടാതെ')}: ${tops}</small></span>
      <span class="vc-chev">▾</span>
    </button>
    <div class="vc-more" id="vcm-${r.id}" hidden></div>
  </div>`;
}

function vMoreHtml(r) {
  const prefs = vPrefs(VOICE.last || { ingr: [], without: [] });
  const items = r.items.filter(([id]) => foodAllowed(id, prefs));
  return `<div class="vc-ing">${items.map(([id, g]) => { const f = FOOD[id]; return `<button class="chip" data-food="${id}" data-g="${g}"><span class="emoji">${f.emoji}</span> ${esc(f.name.split(' (')[0])} <small>${g} ${G}</small></button>`; }).join('')}</div>
    ${r.how ? `<p class="vc-how">👩‍🍳 ${esc(r.how)}</p>` : ''}
    <div class="vc-acts"><button class="btn btn-ghost btn-sm" data-vact="build" data-rid="${r.id}">🍲 ${T('Open in Dish Builder', 'ഡിഷ് ബിൽഡറിൽ തുറക്കുക')}</button></div>`;
}

const vFoodChips = list => `<div class="vc-foods">${list.map(x => `<button class="vc-food" data-food="${x.f.id}" data-g="${x.g}">
  <span class="emoji">${x.f.emoji}</span><span><b>${esc(x.f.name.split(' (')[0])}</b><small>${fmt(x.amt)} ${esc(N[VOICE.last.nut]?.unit || '')} ${T('in', '·')} ${x.g} ${G}${x.p != null ? ` · ${Math.round(x.p)}%` : ''}</small></span></button>`).join('')}</div>`;

function vFitNote(q, prefs, g) {
  const bits = [DIETS[prefs.diet] || ''];
  if (g) bits.push(`🎯 ${esc(L(g.name))}`);
  const meal = q.meal ? MEAL_BY_K[q.meal].name : '';
  return `<p class="vc-fit">${T('Chosen for', 'ഇവർക്കായി')} <b>${esc(who())}</b> · ${bits.join(' · ')}${meal ? ` · ${esc(meal)}` : ''}. ${T('Amounts are for one adult portion.', 'അളവുകൾ മുതിർന്ന ഒരാളുടെ ഒരു വിളമ്പിന്.')}</p>`;
}

function vGoalOffer(q) {
  if (!q.goal || goalIds(state.prefs).includes(q.goal)) return '';
  const g = GOAL[q.goal];
  return `<div class="vc-offer">${g.icon} ${T(`Want plans made for <b>${esc(L(g.name))}</b> every week?`, `എല്ലാ ആഴ്ചയും <b>${esc(L(g.name))}</b> അനുസരിച്ചുള്ള പ്ലാൻ വേണോ?`)}
    <button class="btn btn-ghost btn-sm" data-vact="addgoal" data-id="${q.goal}">+ ${T('Add this health goal', 'ഈ ലക്ഷ്യം ചേർക്കുക')}</button></div>`;
}

const vExamples = () => (ML_ON
  ? ['പ്രോട്ടീൻ കൂടുതലുള്ള പ്രാതൽ', 'ഇരുമ്പ് കൂടുതലുള്ള ഭക്ഷണങ്ങൾ', 'പ്രമേഹത്തിന് പറ്റിയ അത്താഴം', 'ഇന്നത്തെ മെനു', 'ആഴ്ചത്തെ മെനു പ്ലാൻ ചെയ്യുക', 'സാധനപ്പട്ടിക കാണിക്കുക']
  : ['I need a protein rich breakfast', 'Foods rich in iron', 'Dinner for diabetes', 'Low calorie snack', "What's on today's menu?", 'Plan my week', 'Show my shopping list', 'What is vitamin B12?', 'Fish dishes for lunch', 'How to make puttu']);
const vExamplesHtml = () => `<div class="vc-ex"><p>${T('Try saying or typing:', 'ഇങ്ങനെ പറഞ്ഞുനോക്കൂ:')}</p>${vExamples().map(x => `<button class="chip" data-vask="${esc(x)}">“${esc(x)}”</button>`).join('')}</div>`;

/** Runs a request and shows the answer. Returns the answer kind. */
function vRun(text, spoken) {
  const raw = String(text || '').trim();
  const out = document.getElementById('vcOut');
  if (!raw) { out.innerHTML = vExamplesHtml(); return 'empty'; }
  if (!spoken) vStatus('');
  const q = vParse(raw);
  VOICE.last = q; VOICE.spoken = !!spoken;
  let html = '', say = '';
  const heard = `<p class="vc-heard">${spoken ? '🎤' : '⌨️'} “${esc(raw)}”</p>`;

  switch (q.kind) {
    case 'lang-ml': setLang('ml'); return q.kind;
    case 'lang-en': setLang('en'); return q.kind;
    case 'plan': {
      if (q.goal && !goalIds(state.prefs).includes(q.goal)) {
        const g = GOAL[q.goal];
        html = `<h3>🗓️ ${T('Plan the week', 'ആഴ്ച പ്ലാൻ ചെയ്യാം')}</h3><div class="vc-acts">
          <button class="btn btn-primary" data-vact="goalplan" data-id="${q.goal}">${g.icon} ${T(`Add "${esc(L(g.name))}" and plan`, `"${esc(L(g.name))}" ചേർത്ത് പ്ലാൻ ചെയ്യുക`)}</button>
          <button class="btn btn-ghost" data-vact="plan">${T('Plan with my current settings', 'ഇപ്പോഴത്തെ ക്രമീകരണത്തിൽ പ്ലാൻ ചെയ്യുക')}</button></div>`;
        say = T('Should I add the health goal and plan?', 'ആരോഗ്യ ലക്ഷ്യം ചേർത്ത് പ്ലാൻ ചെയ്യട്ടെ?');
        break;
      }
      vClose(); setTab('planner'); makePlan(false);
      toast(T('🗓️ Your balanced week is ready.', '🗓️ നിങ്ങളുടെ സമീകൃത ആഴ്ച തയ്യാർ.'));
      vSay(T('Your balanced week is ready.', 'നിങ്ങളുടെ സമീകൃത ആഴ്ച തയ്യാർ.'));
      return q.kind;
    }
    case 'shuffle':
      vClose(); setTab('planner'); makePlan(true);
      toast(T('🔀 Here is a different week.', '🔀 ഇതാ മറ്റൊരു ആഴ്ച.'));
      vSay(T('Here is a different week.', 'ഇതാ മറ്റൊരു ആഴ്ച.'));
      return q.kind;
    case 'nav': {
      vClose();
      setTab(q.tab);
      if (vHas(q.t, ['backup', 'back up', 'restore', 'ബാക്കപ്പ്'])) requestAnimationFrame(() => document.getElementById('backupCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      return q.kind;
    }
    case 'shop': {
      if (!state.plan?.days) { html = vNoPlan(); say = T('Make a weekly plan first.', 'ആദ്യം ആഴ്ചത്തെ പ്ലാൻ ഉണ്ടാക്കുക.'); break; }
      const { byGroup, qty } = planShopping(state.plan);
      html = `<h3>🛒 ${T('Weekly shopping list', 'ആഴ്ചത്തെ സാധനപ്പട്ടിക')}</h3><p class="vc-fit">${T('For one person, from your current weekly plan.', 'ഇപ്പോഴത്തെ ആഴ്ച പ്ലാൻ അനുസരിച്ച് ഒരാൾക്ക്.')}</p>
        <div class="vc-shop">${Object.keys(GROUPS).filter(gk => byGroup[gk]).map(gk => `<div><h4>${esc(GROUPS[gk].name || gk)}</h4>${byGroup[gk].sort((a, b) => b[1] - a[1]).map(([f, gr]) => `<button class="vc-shop-i" data-food="${f.id}" data-g="${f.srv}"><span>${f.emoji} ${esc(f.name.split(' (')[0])}</span><b>${qty(gr)}</b></button>`).join('')}</div>`).join('')}</div>
        <div class="vc-acts"><button class="btn btn-ghost btn-sm" data-share="me">📤 ${T('Share list', 'പങ്കിടുക')}</button><button class="btn btn-ghost btn-sm" data-vact="tab" data-tab-go="planner">🗓️ ${T('Open planner', 'പ്ലാനർ തുറക്കുക')}</button></div>`;
      say = T('Here is your shopping list for the week.', 'ഇതാ ആഴ്ചത്തെ സാധനപ്പട്ടിക.');
      break;
    }
    case 'today': {
      if (!state.plan?.days) { html = vNoPlan(); say = T('Make a weekly plan first.', 'ആദ്യം ആഴ്ചത്തെ പ്ലാൻ ഉണ്ടാക്കുക.'); break; }
      const d = ((new Date().getDay() + 6) % 7 + (q.tomorrow ? 1 : 0)) % 7;
      const meals = PLAN_MEALS.filter(m => (!q.meal || m.k === q.meal) && state.plan.days[d][m.k]);
      html = `<h3>${q.tomorrow ? T("Tomorrow's menu", 'നാളത്തെ മെനു') : T("Today's menu", 'ഇന്നത്തെ മെനു')} · ${esc(DAYS[d])}</h3>
        ${meals.map((m, i) => { const s = state.plan.days[d][m.k]; const r = RECIPE[s.rid]; return `<p class="vc-meal">${m.icon} ${esc(m.name)}</p>${vDishCard(r, slotVec(s, state.plan.prefs), { ...q, nut: null }, i)}`; }).join('')}`;
      say = meals.map(m => `${m.name}: ${RECIPE[state.plan.days[d][m.k].rid].name}`).join('. ');
      break;
    }
    case 'need': {
      const n = N[q.nut];
      const r = state.R[q.nut];
      html = `<h3>${esc(n.name)}</h3><p class="vc-big">${T(`<b>${esc(who())}</b> needs about <b>${fmt(r)} ${n.unit}</b> a day.`, `<b>${esc(who())}</b>ക്ക് ദിവസം ഏകദേശം <b>${fmt(r)} ${n.unit}</b> വേണം.`)}</p>
        <p>${esc(n.role || '')}</p>${vFoodChips(vFoods(q, 8))}`;
      say = T(`About ${fmt(r)} ${n.unit} a day.`, `ദിവസം ഏകദേശം ${fmt(r)} ${n.unit}.`);
      break;
    }
    case 'info': {
      const n = N[q.nut];
      html = `<h3>${esc(n.name)} <small>${esc(n.alt || '')}</small></h3>
        <p><b>${T('What it does', 'ധർമം')}:</b> ${esc(n.role || '')}</p>
        ${n.lack ? `<p><b>${T('If you lack it', 'കുറഞ്ഞാൽ')}:</b> ${esc(n.lack)}</p>` : ''}
        ${n.tip ? `<p class="vc-tip">💡 ${esc(n.tip)}</p>` : ''}
        <p class="vc-meal">${T('Best foods', 'മികച്ച ഭക്ഷണങ്ങൾ')}</p>${vFoodChips(vFoods(q, 8))}
        <div class="vc-acts"><button class="btn btn-ghost btn-sm" data-vact="goto" data-nid="${q.nut}">🔬 ${T('Open in Nutrient Explorer', 'പോഷക പട്ടികയിൽ തുറക്കുക')}</button></div>`;
      say = n.role || '';
      break;
    }
    case 'foods':
    case 'both': {
      const foods = vFoods(q, q.kind === 'foods' ? 12 : 8);
      const grp = q.group ? ` · ${esc(GROUPS[q.group]?.name || q.group)}` : '';
      html = `<h3>${T(`Foods richest in ${esc(vNutName(q.nut))}`, `${esc(vNutName(q.nut))} കൂടുതലുള്ള ഭക്ষണങ്ങൾ`)}${grp}</h3><p class="vc-fit">${T('Per usual serving; % of daily need for', 'ഒരു സാധാരണ വിളമ്പിൽ; ദിവസ ആവശ്യത്തിന്റെ %')} ${esc(who())}.</p>${vFoodChips(foods)}`;
      say = T(`Top foods: ${foods.slice(0, 4).map(x => x.f.name.split(' (')[0]).join(', ')}.`, `മികച്ചവ: ${foods.slice(0, 4).map(x => x.f.name.split(' (')[0]).join(', ')}.`);
      if (q.kind === 'both') {
        const res = vDishes(q, 5);
        html += `<h3 class="vc-h2">${T(`Dishes rich in ${esc(vNutName(q.nut))}`, `${esc(vNutName(q.nut))} കൂടുതലുള്ള വിഭവങ്ങൾ`)}</h3>${res.items.map((x, i) => vDishCard(x.r, x.v, q, i)).join('')}`;
      }
      break;
    }
    case 'howto':
    case 'name': {
      const rs = vNameMatches(q);
      if (!rs.length) { html = vUnknown(); break; }
      const prefs = vPrefs(q);
      html = `<h3>${T('Dishes found', 'കണ്ടെത്തിയ വിഭവങ്ങൾ')}</h3>${rs.map((r, i) => vDishCard(r, recipeVec(r, 1, prefs), q, i)).join('')}`;
      say = rs.slice(0, 3).map(r => r.name).join(', ');
      setTimeout(() => vToggleMore(rs[0].id), 60);
      break;
    }
    case 'dishes': {
      const res = vDishes(q);
      if (!res.items.length) {
        html = `<h3>${T('No matching dishes', 'പൊരുത്തമുള്ള വിഭവങ്ങളില്ല')}</h3><p>${T('Nothing in the app fits all of that together. Try a different meal or fewer conditions.', 'എല്ലാ നിബന്ധനകളും ചേരുന്ന വിഭവമില്ല. മറ്റൊരു നേരമോ കുറച്ച് നിബന്ധനകളോ ശ്രമിക്കുക.')}</p>${vExamplesHtml()}`;
        say = T('I could not find a matching dish.', 'പൊരുത്തമുള്ള വിഭവം കണ്ടെത്തിയില്ല.');
        break;
      }
      const grpName = q.ingr.length ? (!ML_ON && V_ALIAS[q.ingr[0]] ? V_ALIAS[q.ingr[0]][0].replace(/^./, c => c.toUpperCase()) : FOOD[q.ingr[0]].name.split(' (')[0]) : q.group ? (GROUPS[q.group]?.name || '').split(' ')[0] : '';
      const meal = (grpName ? grpName + ' ' : '') + (q.meal ? MEAL_BY_K[q.meal].name.toLowerCase() : T('dishes', 'വിഭവങ്ങൾ'));
      const what = q.nut ? (q.low ? T(`Low ${vNutName(q.nut)} ${meal}`, `${vNutName(q.nut)} കുറഞ്ഞ ${meal}`) : T(`${vNutName(q.nut)}-rich ${meal}`, `${vNutName(q.nut)} കൂടുതലുള്ള ${meal}`))
        : res.g ? T(`${meal} for ${L(res.g.name).toLowerCase()}`, `${L(res.g.name)} - ${meal}`) : grpName ? meal : T(`Balanced ${meal}`, `സമീകൃത ${meal}`);
      html = `<h3>${esc(what.charAt(0).toUpperCase() + what.slice(1))} <small>· ${T(`top ${res.items.length} of ${res.total}`, `${res.total}ൽ മികച്ച ${res.items.length}`)}</small></h3>
        ${vFitNote(q, res.prefs, res.g)}${res.items.map((x, i) => vDishCard(x.r, x.v, q, i)).join('')}${vGoalOffer(q)}`;
      say = T(`Here are ${res.items.length} ideas. Top: ${res.items.slice(0, 3).map(x => x.r.name).join(', ')}.`, `${res.items.length} നിർദ്ദേശങ്ങൾ. മികച്ചവ: ${res.items.slice(0, 3).map(x => x.r.name).join(', ')}.`);
      break;
    }
    default:
      html = vUnknown();
      say = T("Sorry, I didn't understand. Try one of the examples.", 'ക്ഷമിക്കണം, മനസ്സിലായില്ല. ഉദാഹരണങ്ങളിൽ ഒന്ന് ശ്രമിക്കൂ.');
  }
  out.innerHTML = heard + html;
  out.scrollTop = 0;
  if (spoken) vSay(say);
  return q.kind;
}

const vNoPlan = () => `<h3>🗓️ ${T('No weekly plan yet', 'ആഴ്ച പ്ലാൻ ഇല്ല')}</h3><p>${T('Make a plan first, then ask again.', 'ആദ്യം പ്ലാൻ ഉണ്ടാക്കി വീണ്ടും ചോദിക്കൂ.')}</p>
  <div class="vc-acts"><button class="btn btn-primary" data-vact="plan">✨ ${T('Plan my week now', 'ഇപ്പോൾ ആഴ്ച പ്ലാൻ ചെയ്യുക')}</button></div>`;
const vUnknown = () => `<h3>🤔 ${T("Sorry, I didn't catch that", 'ക്ഷമിക്കണം, മനസ്സിലായില്ല')}</h3><p>${T('Ask about a nutrient, a meal, a health condition or a dish name.', 'ഒരു പോഷകം, നേരം, ആരോഗ്യപ്രശ്നം അല്ലെങ്കിൽ വിഭവത്തിന്റെ പേര് ചോദിക്കൂ.')}</p>${vExamplesHtml()}`;

/* ---------- speaking the answer ---------- */
function vSay(text) {
  if (!text || !('speechSynthesis' in window) || store.get('np_vspeak', true) === false) return;
  const lang = ML_ON ? 'ml' : 'en';
  const voices = speechSynthesis.getVoices();
  const voice = voices.find(v => v.lang.toLowerCase().startsWith(lang + '-in')) || voices.find(v => v.lang.toLowerCase().startsWith(lang));
  if (!voice && voices.length) return; // no voice for this language
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, ''));
  u.lang = ML_ON ? 'ml-IN' : 'en-IN';
  if (voice) u.voice = voice;
  u.rate = 1;
  speechSynthesis.speak(u);
}

/* ---------- listening ---------- */
function vStatus(msg, cls = '') { const s = document.getElementById('vcStatus'); if (s) { s.className = 'vc-status ' + cls; s.innerHTML = msg; } }
function vMicUI() {
  const b = document.getElementById('vcMic');
  if (b) { b.classList.toggle('on', VOICE.listening); b.setAttribute('aria-pressed', VOICE.listening); b.title = VOICE.listening ? T('Stop listening', 'കേൾക്കുന്നത് നിർത്തുക') : T('Speak', 'സംസാരിക്കുക'); }
}
function vListen() {
  if (!CAN_SPEAK) return;
  if (VOICE.listening) { VOICE.rec?.stop(); return; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const rec = new SPEECH();
  rec.lang = ML_ON ? 'ml-IN' : 'en-IN';
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  rec.continuous = false;
  const input = document.getElementById('vcInput');
  let done = false;
  rec.onstart = () => { VOICE.listening = true; vMicUI(); vStatus(`<span class="vc-dot"></span> ${T('Listening… speak now', 'കേൾക്കുന്നു… ഇപ്പോൾ പറയൂ')}`, 'on'); };
  rec.onresult = e => {
    let txt = '';
    for (const r of e.results) txt += r[0].transcript;
    input.value = txt;
    const last = e.results[e.results.length - 1];
    if (last.isFinal && !done) {
      done = true;
      // choose the first alternative the app understands
      const alts = [...last].map(a => a.transcript);
      const pick = alts.find(a => vParse(a).kind !== 'unknown') || alts[0];
      input.value = pick;
      vStatus('');
      vRun(pick, true);
    }
  };
  rec.onerror = e => {
    const msg = {
      'not-allowed': T('🎤 Microphone access is blocked. Allow the microphone for this site in the browser settings, or type your request.', '🎤 മൈക്രോഫോൺ അനുമതി ഇല്ല. ബ്രൗസർ ക്രമീകരണത്തിൽ അനുവദിക്കുക, അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.'),
      'service-not-allowed': T('🎤 Voice input is not available in this browser. Please type your request.', '🎤 ഈ ബ്രൗസറിൽ ശബ്ദം ലഭ്യമല്ല. ടൈപ്പ് ചെയ്യുക.'),
      'no-speech': T("🤫 I didn't hear anything. Tap 🎤 and speak again.", '🤫 ഒന്നും കേട്ടില്ല. 🎤 അമർത്തി വീണ്ടും പറയൂ.'),
      'audio-capture': T('🎤 No microphone found. Please type your request.', '🎤 മൈക്രോഫോൺ കണ്ടെത്തിയില്ല. ടൈപ്പ് ചെയ്യുക.'),
      'network': T('📶 Voice needs an internet connection. You can type your request instead; that works offline.', '📶 ശബ്ദത്തിന് ഇന്റർനെറ്റ് വേണം. ടൈപ്പ് ചെയ്യാം; അത് ഇന്റർനെറ്റില്ലാതെയും പ്രവർത്തിക്കും.'),
      'language-not-supported': T('This browser cannot recognise speech in this language. Please type.', 'ഈ ബ്രൗസറിൽ മലയാളം ശബ്ദം തിരിച്ചറിയാനാകില്ല. ടൈപ്പ് ചെയ്യുക.'),
    }[e.error];
    if (msg) vStatus(msg, 'err');
  };
  rec.onend = () => { VOICE.listening = false; VOICE.rec = null; vMicUI(); if (!done && document.getElementById('vcStatus')?.classList.contains('on')) vStatus(''); };
  VOICE.rec = rec;
  try { rec.start(); } catch { vStatus(T('🎤 Could not start the microphone. Please type.', '🎤 മൈക്രോഫോൺ തുടങ്ങാനായില്ല. ടൈപ്പ് ചെയ്യുക.'), 'err'); }
}

/* ---------- panel ---------- */
function vOpen(listen) {
  let box = document.getElementById('voice');
  if (!box) {
    box = document.createElement('div');
    box.id = 'voice';
    box.className = 'vc-overlay';
    document.body.appendChild(box);
  }
  const speakOn = store.get('np_vspeak', true) !== false;
  box.innerHTML = `<div class="vc-card" role="dialog" aria-modal="true" aria-label="${T('Ask NutriPlate', 'NutriPlate-നോട് ചോദിക്കൂ')}">
    <button class="modal-close" data-vact="close" aria-label="${T('Close', 'അടയ്ക്കുക')}">✕</button>
    <h2>${CAN_SPEAK ? '🎤' : '💬'} ${T('Ask NutriPlate', 'NutriPlate-നോട് ചോദിക്കൂ')}</h2>
    <p class="hint">${CAN_SPEAK ? T('Tap the microphone and say what you need, or type it.', 'മൈക്ക് അമർത്തി ആവശ്യം പറയൂ, അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യൂ.') : T('Type what you need. For example: protein rich breakfast.', 'ആവശ്യം ടൈപ്പ് ചെയ്യൂ. ഉദാ: പ്രോട്ടീൻ കൂടുതലുള്ള പ്രാതൽ.')}</p>
    <form class="vc-ask" id="vcForm" autocomplete="off">
      ${CAN_SPEAK ? `<button type="button" class="vc-mic" id="vcMic" data-vact="mic" aria-pressed="false" title="${T('Speak', 'സംസാരിക്കുക')}">🎤</button>` : ''}
      <input id="vcInput" type="search" enterkeyhint="search" placeholder="${T('e.g. I need a protein rich breakfast', 'ഉദാ: പ്രോട്ടീൻ കൂടുതലുള്ള പ്രാതൽ')}" aria-label="${T('Your request', 'നിങ്ങളുടെ ചോദ്യം')}">
      <button type="submit" class="btn btn-primary">${T('Ask', 'ചോദിക്കുക')}</button>
    </form>
    <div class="vc-status" id="vcStatus"></div>
    <div class="vc-out" id="vcOut">${vExamplesHtml()}</div>
    <div class="vc-foot">
      ${CAN_SPEAK ? `<label class="vc-speak"><input type="checkbox" id="vcSpeak" ${speakOn ? 'checked' : ''}> 🔊 ${T('Read answers aloud', 'ഉത്തരം ഉറക്കെ വായിക്കുക')}</label>` : ''}
      <small>${CAN_SPEAK ? T('Voice is turned into text by your browser’s speech service (Google, Microsoft or Apple), which needs internet. Typing works offline.', 'നിങ്ങളുടെ ബ്രൗസറിന്റെ സേവനമാണ് (Google, Microsoft, Apple) ശബ്ദം ടെക്സ്റ്റാക്കുന്നത്; ഇതിന് ഇന്റർനെറ്റ് വേണം. ടൈപ്പ് ചെയ്യുന്നത് ഇന്റർനെറ്റില്ലാതെയും പ്രവർത്തിക്കും.') : T('Works offline. Nothing you type leaves this device.', 'ഇന്റർനെറ്റില്ലാതെയും പ്രവർത്തിക്കും. ടൈപ്പ് ചെയ്യുന്നത് ഉപകരണത്തിന് പുറത്തുപോകില്ല.')}</small>
    </div>
  </div>`;
  box.hidden = false;
  document.body.classList.add('vc-open');
  document.getElementById('vcForm').addEventListener('submit', e => { e.preventDefault(); vRun(document.getElementById('vcInput').value, false); });
  document.getElementById('vcSpeak')?.addEventListener('change', e => { store.set('np_vspeak', e.target.checked); if (!e.target.checked && 'speechSynthesis' in window) speechSynthesis.cancel(); });
  if (listen && CAN_SPEAK) vListen(); else setTimeout(() => document.getElementById('vcInput')?.focus(), 50);
}
function vClose() {
  const box = document.getElementById('voice');
  if (!box || box.hidden) return;
  VOICE.rec?.abort?.();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  box.hidden = true;
  document.body.classList.remove('vc-open');
}
function vToggleMore(rid) {
  const el = document.getElementById('vcm-' + rid);
  if (!el) return;
  const open = el.hidden;
  if (open && !el.innerHTML) el.innerHTML = vMoreHtml(RECIPE[rid]);
  el.hidden = !open;
  el.previousElementSibling?.setAttribute('aria-expanded', open);
}

/* header button */
(function initVoice() {
  const btn = document.getElementById('voiceBtn');
  if (!btn) return;
  btn.title = CAN_SPEAK ? T('Ask by voice', 'ശബ്ദത്തിലൂടെ ചോദിക്കുക') : T('Ask NutriPlate', 'NutriPlate-നോട് ചോദിക്കൂ');
  btn.querySelector('span').textContent = CAN_SPEAK ? '🎤' : '💬';
  btn.querySelector('b').textContent = T('Ask', 'ചോദിക്കൂ');
  if ('speechSynthesis' in window) speechSynthesis.getVoices(); // load voice list early
})();

document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#voiceBtn')) { e.preventDefault(); return vOpen(true); }
  const box = document.getElementById('voice');
  if (!box || box.hidden || !box.contains(t)) return;
  if (t === box) return vClose();
  const a = t.closest('[data-vact]');
  const ask = t.closest('[data-vask]');
  if (ask) { const inp = document.getElementById('vcInput'); inp.value = ask.dataset.vask; vRun(ask.dataset.vask, false); return; }
  if (!a) {
    // links to other parts of the app close the panel first
    if (t.closest('[data-tab], [data-goto], [data-share]')) vClose();
    return;
  }
  e.stopPropagation();
  const act = a.dataset.vact;
  if (act === 'close') return vClose();
  if (act === 'mic') return vListen();
  if (act === 'more') return vToggleMore(a.dataset.rid);
  if (act === 'build') {
    const r = RECIPE[a.dataset.rid];
    const prefs = vPrefs(VOICE.last || { ingr: [], without: [] });
    state.dish = []; r.items.filter(([id]) => foodAllowed(id, prefs)).forEach(([id, g]) => addToDish(id, g, true));
    state.dishName = r.en; saveDish();
    vClose(); setTab('dish');
    return toast(T(`🍲 ${r.name} opened in Dish Builder`, `🍲 ${r.name} ഡിഷ് ബിൽഡറിൽ തുറന്നു`));
  }
  if (act === 'goto') { vClose(); return gotoNutrient(a.dataset.nid); }
  if (act === 'tab') { vClose(); return setTab(a.dataset.tabGo); }
  if (act === 'plan') { vClose(); setTab('planner'); return makePlan(false); }
  if (act === 'addgoal') { addGoal(a.dataset.id); a.disabled = true; a.textContent = '✓ ' + T('Added', 'ചേർത്തു'); return; }
  if (act === 'goalplan') { addGoal(a.dataset.id); vClose(); setTab('planner'); return makePlan(false); }
}, true);

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('voice') && !document.getElementById('voice').hidden && document.getElementById('modal')?.hidden !== false) vClose();
});
