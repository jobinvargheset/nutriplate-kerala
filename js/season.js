/* ================================================================
   NutriPlate Kerala: Seasonal produce
   Peak months (1 = January) for Kerala markets. Foods not listed are
   available all year. In-season foods are fresher, tastier and cheaper:
   the planner leans on them a little and budget prices drop ~25%.
   June–July: the monsoon trawling ban makes sea fish scarce and costly.
   ================================================================ */
'use strict';

const SEASON = {
  // fruit
  mango: [3, 4, 5, 6], rawmango: [2, 3, 4, 5], jackfruit: [3, 4, 5, 6, 7], rawjackfruit: [3, 4, 5, 6, 7], jackseed: [4, 5, 6, 7, 8],
  cashewapple: [2, 3, 4], rambutan: [5, 6, 7, 8], mangosteen: [5, 6, 7, 8], jamun: [4, 5, 6], litchi: [5, 6], waterapple: [3, 4, 5],
  watermelon: [2, 3, 4, 5], muskmelon: [2, 3, 4, 5], mulberry: [3, 4], avocado: [6, 7, 8], passionfruit: [7, 8, 9, 10],
  guava: [8, 9, 10, 11, 12], custardapple: [8, 9, 10, 11], starfruit: [8, 9, 10, 11], kiwi: [9, 10, 11, 12], apple: [8, 9, 10, 11],
  orange: [11, 12, 1, 2], mosambi: [10, 11, 12, 1], amla: [11, 12, 1, 2], sapota: [10, 11, 12, 1, 2, 3], strawberry: [12, 1, 2, 3], grapes: [1, 2, 3, 4],
  breadfruit: [4, 5, 6, 7, 8],
  // vegetables & tubers
  drumstick: [2, 3, 4, 5], cucumber: [3, 4, 5], pumpkin: [7, 8, 9, 1, 2], ashgourd: [7, 8, 9, 1, 2], longbeans: [7, 8, 9, 10],
  bittergourd: [7, 8, 9, 10], snakegourd: [7, 8, 9, 10], ridgegourd: [7, 8, 9, 10],
  cabbage: [11, 12, 1, 2], cauliflower: [11, 12, 1, 2], carrot: [11, 12, 1, 2], beetroot: [11, 12, 1, 2], radish: [11, 12, 1, 2],
  broccoli: [11, 12, 1, 2], greenpeas: [11, 12, 1, 2], tomato: [12, 1, 2, 3], sweetpotato: [11, 12, 1, 2],
  yam: [12, 1, 2, 3], purpleyam: [12, 1, 2], arrowroot: [1, 2, 3], colocasia: [9, 10, 11, 12], koorkka: [10, 11, 12, 1],
  // fish (after the monsoon ban, shoals return)
  sardine: [8, 9, 10, 11, 12], mackerel: [8, 9, 10, 11, 12], anchovy: [9, 10, 11, 12], prawns: [6, 7, 8, 9],
};
const SEA_FISH = new Set(['sardine', 'mackerel', 'tuna', 'seer', 'pomfret', 'anchovy', 'redsnapper', 'kilimeen', 'barracuda', 'ribbonfish', 'trevally', 'sole', 'lobster', 'squid', 'crab']);
const MONTH_NOW = new Date().getMonth() + 1;
const MONTHS = ML_ON ? ['ജനുവരി', 'ഫെബ്രുവരി', 'മാർച്ച്', 'ഏപ്രിൽ', 'മേയ്', 'ജൂൺ', 'ജൂലൈ', 'ഓഗസ്റ്റ്', 'സെപ്റ്റംബർ', 'ഒക്ടോബർ', 'നവംബർ', 'ഡിസംബർ']
  : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const inSeason = (id, m = MONTH_NOW) => !!SEASON[id]?.includes(m);
const fishBan = (m = MONTH_NOW) => m === 6 || m === 7;
const offSeason = (id, m = MONTH_NOW) => fishBan(m) && SEA_FISH.has(id);
const seasonalNow = (m = MONTH_NOW) => FOODS.filter(f => inSeason(f.id, m));

// in-season produce is cheaper; sea fish during the ban costs more
FOODS.forEach(f => { if (f.n.rs == null) return; if (inSeason(f.id)) f.n.rs *= 0.75; else if (offSeason(f.id)) f.n.rs *= 1.4; });

/** Planner nudge for a recipe (about −0.05 … +0.05): share of its produce that is in season now */
function seasonScore(r) {
  let s = 0, tot = 0;
  for (const [id, g] of r.items) {
    const f = FOOD[id]; if (!f || !['fruit', 'veg', 'tuber', 'leafy', 'fish'].includes(f.g)) continue;
    tot += g;
    if (inSeason(id)) s += g; else if (offSeason(id)) s -= g;
  }
  return tot ? 0.05 * s / tot : 0;
}

/** Strip for the Food Library and Guide */
function seasonStripHtml() {
  const now = seasonalNow();
  return `<div class="season-strip"><b>🌿 ${T(`In season in ${MONTHS[MONTH_NOW - 1]}`, `${MONTHS[MONTH_NOW - 1]}-ൽ സീസണിലുള്ളവ`)}:</b>
    ${now.map(f => `<button class="chip" data-food="${f.id}" data-g="${f.srv}"><span class="emoji">${f.emoji}</span> ${esc(f.name.split(' (')[0])}</button>`).join('')}
    ${fishBan() ? `<span class="season-ban">🚫🐟 ${T('Trawling ban (June–July): sea fish is scarce and costly. Choose karimeen, tilapia, rohu, mussels, dried fish or eggs.', 'ട്രോളിംഗ് നിരോധനം (ജൂൺ–ജൂലൈ): കടൽമീൻ കുറവും വിലക്കൂടുതലും. കരിമീൻ, തിലാപ്പിയ, രോഹു, കല്ലുമ്മക്കായ, ഉണക്കമീൻ, മുട്ട എന്നിവ തിരഞ്ഞെടുക്കുക.')}</span>` : ''}
  </div>`;
}

/** 12-month calendar card for the Guide */
function seasonCalendarHtml() {
  return `<div class="panel guide-card" id="seasonCard">
    <h2>🗓️ ${T('Kerala seasonal calendar', 'കേരളത്തിലെ സീസൺ കലണ്ടർ')}</h2>
    <p class="hint">${T('Fruit and vegetables in season are fresher, richer in vitamins and cheaper. The planner leans towards them. Foods not shown are available all year.', 'സീസണിലുള്ള പഴങ്ങളും പച്ചക്കറികളും കൂടുതൽ പുതിയതും വിറ്റാമിൻ കൂടിയതും വിലകുറഞ്ഞതുമാണ്. പ്ലാനർ അവയ്ക്ക് മുൻഗണന നൽകും. ഇവിടെ ഇല്ലാത്തവ വർഷം മുഴുവൻ ലഭിക്കും.')}</p>
    <div class="season-cal">${MONTHS.map((mn, i) => `<div class="season-m ${i + 1 === MONTH_NOW ? 'now' : ''}"><b>${mn}</b>
      <span>${seasonalNow(i + 1).map(f => `<span title="${esc(f.name)}">${f.emoji}</span>`).join('')}</span>
      ${fishBan(i + 1) ? `<small>🚫🐟 ${T('fishing ban', 'ട്രോളിംഗ് നിരോധനം')}</small>` : ''}</div>`).join('')}</div>
  </div>`;
}
