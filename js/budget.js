/* ================================================================
   NutriPlate Kerala: Budget mode
   Approximate Kerala retail prices (₹ per kg; milk & oils per litre ≈ kg),
   late 2026. Real prices change with season, place and shop, so every
   cost shown is labelled "about". FOOD[id].n.rs = ₹ per 100 g, so the
   planner adds cost exactly like a nutrient.
   ================================================================ */
'use strict';

const PRICE_KG = {
  // cereals
  mattarice: 55, whiterice: 50, riceflour: 70, aval: 80, atta: 50, maida: 50, rava: 55, oats: 200, ragi: 70, jowar: 60, bajra: 55,
  thina: 120, quinoa: 500, wwbread: 120, semiya: 120, maize: 50, popcorn: 150, brokenwheat: 60, wheat: 40, pori: 100, basmati: 130,
  // milk, eggs
  milk: 56, buffalomilk: 70, curd: 70, buttermilk: 30, paneer: 450, egg: 140, duckegg: 170, cheese: 700, quailegg: 300, eggwhite: 210,
  // fish & meat
  sardine: 150, mackerel: 220, tuna: 250, seer: 800, pomfret: 700, anchovy: 200, karimeen: 600, prawns: 450, crab: 400, mussels: 300,
  squid: 350, clams: 150, tilapia: 200, redsnapper: 500, kilimeen: 250, konju: 900, lobster: 1500, mullet: 400, barracuda: 450,
  ribbonfish: 250, trevally: 350, sole: 300, catfish: 300, rohu: 220, oyster: 400, driedfish: 400,
  chicken: 240, mutton: 900, beef: 400, chickenliver: 200, duck: 450, pork: 400, quail: 500,
  // fruit
  banana: 60, nendran: 70, mango: 100, rawmango: 60, jackfruit: 40, papaya: 40, guava: 80, pineapple: 60, orange: 100, mosambi: 80,
  lemon: 120, amla: 100, apple: 200, pomegranate: 200, grapes: 120, watermelon: 30, sapota: 80, custardapple: 150, dates: 300,
  passionfruit: 150, jamun: 200, redbanana: 100, rambutan: 250, mangosteen: 300, waterapple: 150, starfruit: 80, avocado: 400,
  cashewapple: 40, strawberry: 600, mulberry: 400, litchi: 300, muskmelon: 50, kiwi: 500, bilimbi: 40, poovan: 60, charapoovan: 60,
  palayamkodan: 50, njalipoovan: 80,
  // greens
  spinach: 80, amaranth: 60, moringa: 60, curryleaf: 100, methileaf: 100, coriander: 120, mint: 120, chembila: 40, agathi: 60,
  greenamaranth: 60, tulsi: 200, pumpkinleaf: 40, cowpealeaf: 50, chekkurmanis: 80, ponnankanni: 60, kudangal: 80,
  // nuts & seeds
  coconut: 120, peanut: 160, almond: 900, cashew: 900, walnut: 1200, sesame: 250, flax: 250, pumpkinseed: 900, chia: 700,
  sunflowerseed: 600, raisins: 400, coconutmilk: 150, anjeer: 1200, apricot: 900, prunes: 900, cranberry: 1000, pistachio: 1600, makhana: 1200,
  // oils
  coconutoil: 230, gingellyoil: 350, groundnutoil: 200, mustardoil: 180, sunfloweroil: 150, ricebranoil: 150, ghee: 700,
  // other
  jaggery: 70, honey: 500, tendercoconut: 170, tea: 500, cocoa: 900, sugar: 45, bananachips: 400, stevia: 3000, hibiscus: 300, sugarcane: 60,
  // pulses
  greengram: 130, chickpea: 100, blackgram: 140, toor: 160, masoor: 110, cowpea: 110, rajma: 160, soybean: 120, horsegram: 120,
  chanadal: 100, moongdal: 140, kabuli: 130, driedpeas: 90,
  // spices
  turmeric: 250, pepper: 700, cumin: 500, corianderseed: 200, methiseed: 150, cardamom: 2500, cloves: 1200, cinnamon: 600,
  tamarind: 200, garlic: 200, ginger: 120, salt: 25, mustard: 120, redchilli: 300, fennel: 300, nigella: 400,
  // tubers
  carrot: 60, beetroot: 50, radish: 40, tapioca: 40, potato: 40, sweetpotato: 50, yam: 60, colocasia: 70, koorkka: 150, purpleyam: 80, arrowroot: 100,
  // vegetables
  tomato: 40, onion: 45, shallot: 80, greenchilli: 80, drumstick: 80, bittergourd: 60, snakegourd: 50, ashgourd: 30, pumpkin: 35,
  bottlegourd: 40, ivygourd: 60, brinjal: 50, cabbage: 40, cauliflower: 60, broccoli: 200, beans: 70, longbeans: 60, greenpeas: 120,
  capsicum: 80, redcapsicum: 250, cucumber: 40, mushroom: 300, sweetcorn: 80, bananaflower: 40, rawbanana: 50, jackseed: 60,
  bananastem: 40, rawjackfruit: 40, rawpapaya: 40, ridgegourd: 60, clusterbeans: 70, amara: 60, chowchow: 50, breadfruit: 50,
};
const GROUP_PRICE = { cereal: 60, dairy: 80, fish: 300, fruit: 100, leafy: 70, meat: 400, nut: 500, oil: 200, other: 200, pulse: 130, spice: 300, tuber: 60, veg: 60 };
FOODS.forEach(f => { f.n.rs = (PRICE_KG[f.id] ?? GROUP_PRICE[f.g] ?? 100) / 10; });

/** Cheap, very nutritious Kerala foods the low-budget plan leans on */
const THRIFTY = [
  ['sardine', ['Mathi (sardine): omega-3, calcium (eat the bones), B12, for about ₹150/kg', 'മത്തി: ഒമേഗ-3, കാൽസ്യം (മുള്ളോടെ കഴിക്കുക), B12, കിലോയ്ക്ക് ഏകദേശം ₹150']],
  ['ragi', ['Ragi: the cheapest calcium and iron grain', 'റാഗി: കാൽസ്യവും ഇരുമ്പും ഏറ്റവും വിലകുറഞ്ഞ് ലഭിക്കുന്ന ധാന്യം']],
  ['cowpea', ['Vanpayar & cherupayar: protein, folate and iron at a fraction of meat\'s price', 'വൻപയർ, ചെറുപയർ: ഇറച്ചിയുടെ ചെറിയൊരംശം വിലയ്ക്ക് പ്രോട്ടീൻ, ഫോളേറ്റ്, ഇരുമ്പ്']],
  ['jackfruit', ['Chakka & chakkakuru in season: almost free, with fibre, potassium and B vitamins', 'സീസണിൽ ചക്കയും ചക്കക്കുരുവും: ഏതാണ്ട് സൗജന്യം; നാരുകൾ, പൊട്ടാസ്യം, B വിറ്റാമിനുകൾ']],
  ['moringa', ['Muringayila, cheera, mathanila from the yard: vitamin A, C, calcium and iron', 'വീട്ടുമുറ്റത്തെ മുരിങ്ങയില, ചീര, മത്തനില: വിറ്റാമിൻ A, C, കാൽസ്യം, ഇരുമ്പ്']],
  ['egg', ['Eggs: the cheapest complete protein with B12', 'മുട്ട: B12 അടങ്ങിയ ഏറ്റവും വിലകുറഞ്ഞ സമ്പൂർണ്ണ പ്രോട്ടീൻ']],
  ['tapioca', ['Kappa, chena, kachil: cheap energy; pair with fish or payar for protein', 'കപ്പ, ചേന, കാച്ചിൽ: വിലകുറഞ്ഞ ഊർജ്ജം; പ്രോട്ടീനിനായി മീനോ പയറോ കൂടെ']],
  ['peanut', ['Kadala (peanut) instead of almonds and cashews: same good fats for a fifth of the price', 'ബദാമിനും കശുവണ്ടിക്കും പകരം നിലക്കടല: അഞ്ചിലൊന്ന് വിലയ്ക്ക് അതേ നല്ല കൊഴുപ്പ്']],
];

const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const costOf = (id, g) => (FOOD[id]?.n.rs || 0) * g / 100;
/** Small grey ₹ label after a shopping-list quantity */
const rupees = (id, g) => ` <small class="rs">${inr(Math.max(1, costOf(id, g)))}</small>`;

/** Summary box over a shopping list: weekly cost, per day, priciest groups */
function budgetHtml(byGroup, prefs) {
  let total = 0;
  const groups = Object.entries(byGroup).map(([g, list]) => {
    const c = list.reduce((s, [f, gr]) => s + costOf(f.id, gr), 0);
    total += c;
    return [g, c];
  }).sort((a, b) => b[1] - a[1]);
  const low = prefs?.budget === 'low';
  return `<div class="bud">
    <div class="bud-top"><div><small>${T('This week will cost about', 'ഈ ആഴ്ചയ്ക്ക് ഏകദേശം ചെലവ്')}</small><b>${inr(total)}</b></div>
      <div><small>${T('per day', 'ദിവസം')}</small><b>${inr(total / 7)}</b></div>
      <div><small>${T('per month', 'മാസം')}</small><b>${inr(total * 30 / 7)}</b></div>
      ${low ? `<span class="bud-low">💰 ${T('Low-budget plan', 'കുറഞ്ഞ ചെലവിലുള്ള പ്ലാൻ')}</span>` : ''}</div>
    <div class="bud-bar">${groups.filter(([, c]) => c / total > 0.02).map(([g, c]) => `<span style="flex:${c}" title="${esc(GROUPS[g].name)} ${inr(c)}">${GROUPS[g].icon} ${Math.round(c / total * 100)}%</span>`).join('')}</div>
    <p class="hint">${T('Approximate Kerala market prices; your shop and the season will differ.', 'കേരളത്തിലെ ഏകദേശ വിപണി വില; കടയും സീസണും അനുസരിച്ച് മാറും.')}
      ${low ? '' : T(' Want to spend less? Turn on <b>Low budget</b> in the plan settings.', ' ചെലവ് കുറയ്ക്കണോ? പ്ലാൻ ക്രമീകരണത്തിൽ <b>കുറഞ്ഞ ബജറ്റ്</b> ഓണാക്കുക.')}</p>
    ${low ? `<details class="bud-tips"><summary>💡 ${T('Cheap foods that do the most', 'ഏറ്റവും ഗുണമുള്ള വിലകുറഞ്ഞ ഭക്ഷണങ്ങൾ')}</summary><ul>${THRIFTY.map(([id, t]) => `<li>${FOOD[id].emoji} ${esc(L(t))}</li>`).join('')}</ul></details>` : ''}
  </div>`;
}

/** Switch in the planner's settings panel */
function budgetToggleHtml() {
  const on = state.prefs.budget === 'low';
  return `<div class="pf-row"><label>${T('Budget', 'ബജറ്റ്')}</label>
    <div class="seg"><button data-budget="" class="${on ? '' : 'active'}">${T('Normal', 'സാധാരണ')}</button><button data-budget="low" class="${on ? 'active' : ''}">💰 ${T('Low budget', 'കുറഞ്ഞ ബജറ്റ്')}</button></div>
    ${on ? `<small class="pf-band">${T('Prefers mathi, payar, ragi, eggs, chakka, kappa and home-grown greens. Nutrients come first; cost second.', 'മത്തി, പയർ, റാഗി, മുട്ട, ചക്ക, കപ്പ, വീട്ടിലെ ഇലക്കറികൾ എന്നിവയ്ക്ക് മുൻഗണന. ആദ്യം പോഷകം, പിന്നെ ചെലവ്.')}</small>` : ''}</div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-budget]');
  if (!b) return;
  if (b.dataset.budget) state.prefs.budget = 'low'; else delete state.prefs.budget;
  savePrefs();
  renderPlanner();
});
