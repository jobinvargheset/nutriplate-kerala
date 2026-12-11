/* =====================================================================
   Recommended Dietary Allowances by age, sex and life stage
   ---------------------------------------------------------------------
   Primary source: ICMR-NIN "Nutrient Requirements for Indians" (2020).
   Where ICMR gives no value (vit K, B5, B7, choline, Mo, Cr, F, Cl,
   omega fats, water) the US NIH/NASEM Dietary Reference Intakes are used.
   Column order:
     0: 1–3 y   1: 4–6 y   2: 7–9 y   3: 10–12 y   4: 13–15 y   5: 16–18 y
     6: adult 19–59 y   7: 60+ y   8: pregnancy   9: breastfeeding
   A cell is one number (same for both sexes) or [male, female].
   ===================================================================== */
const AGE_BANDS = ['1–3 y', '4–6 y', '7–9 y', '10–12 y', '13–15 y', '16–18 y', '19–59 y', '60+ y'];

const RDA_TABLE = {
  protein: [12.5, 16, 23, [32, 33], [45, 43], [55, 46], [54, 46], [54, 46], 55.5, 63],
  vitA:    [390, 510, 630, [770, 790], [930, 890], [1000, 860], [1000, 840], [1000, 840], 900, 950],
  vitD:    [15, 15, 15, 15, 15, 15, 15, 20, 15, 15],
  vitE:    [6, 7, 7, 11, 15, 15, 15, 15, 15, 19],
  vitK:    [30, 55, 55, 60, 75, 75, [120, 90], [120, 90], 90, 90],
  vitC:    [27, 32, 40, [55, 51], [66, 71], [81, 70], [80, 65], [80, 65], 80, 115],
  b1:      [0.5, 0.7, 0.8, [1.1, 1.0], [1.4, 1.2], [1.6, 1.2], 1.4, 1.4, 1.6, 1.6],
  b2:      [0.6, 0.8, 1.0, 1.3, [1.6, 1.4], [1.9, 1.6], [2.0, 1.9], [2.0, 1.9], 2.7, 3.0],
  b3:      [7, 9, 11, 14, [17, 15], [19, 15], [14, 11], [14, 11], 13, 16],
  b5:      [2, 3, 3, 4, 5, 5, 5, 5, 6, 7],
  b6:      [0.9, 0.9, 1.6, 1.6, [2.1, 1.9], [2.0, 1.9], 1.9, 1.9, 2.3, 2.2],
  b7:      [8, 12, 12, 20, 25, 25, 30, 30, 30, 35],
  b9:      [120, 135, 170, [220, 225], [285, 245], [340, 270], [300, 220], [300, 220], 570, 330],
  b12:     [1.2, 1.2, 1.5, 2.0, 2.5, 2.5, 2.5, 2.5, 2.6, 2.8],
  choline: [200, 250, 250, 375, [550, 400], [550, 400], [550, 425], [550, 425], 450, 550],
  ca:      [500, 550, 650, 850, 1000, 1050, 1000, 1200, 1000, 1200],
  p:       [460, 500, 600, 1250, 1250, 1250, 1000, 1000, 1000, 1000],
  mg:      [90, 125, 175, [240, 250], [345, 340], [420, 350], [440, 370], [440, 370], 440, 400],
  na:      [1200, 1500, 1800, 1800, 2000, 2000, 2000, 2000, 2000, 2000],
  k:       [2000, 2300, 2300, [2500, 2300], [3000, 2300], [3000, 2300], 3500, 3500, 3500, 3500],
  cl:      [1500, 1900, 1900, 2300, 2300, 2300, 2300, 2000, 2300, 2300],
  fe:      [8, 11, 15, [16, 28], [22, 30], [26, 32], [19, 29], 19, 27, 23],
  zn:      [3.3, 4.5, 5.9, 8.5, [14.3, 12.8], [17.6, 14.2], [17, 13.2], [17, 13.2], 14.5, 14.1],
  cu:      [0.4, 0.6, 0.8, 1.2, 1.5, 1.8, 2, 2, 2, 2],
  mn:      [1.2, 1.5, 1.5, [1.9, 1.6], [2.2, 1.6], 3, 4, 4, 4, 4],
  iodine:  [90, 90, 120, 120, 150, 150, 150, 150, 250, 280],
  se:      [20, 25, 30, 40, 40, 40, 40, 40, 60, 70],
  mo:      [17, 22, 22, 34, 43, 43, 45, 45, 50, 50],
  cr:      [11, 15, 15, [25, 21], [35, 24], [35, 24], [35, 25], [30, 20], 30, 45],
  f:       [700, 1000, 1000, 2000, 3000, 3000, [4000, 3000], [4000, 3000], 3000, 3000],
  omega3:  [0.7, 0.9, 0.9, [1.2, 1.0], [1.6, 1.1], [1.6, 1.1], [1.6, 1.1], [1.6, 1.1], 1.4, 1.3],
  omega6:  [7, 10, 10, [12, 10], [16, 11], [16, 11], [17, 12], [14, 11], 13, 13],
  water:   [1300, 1700, 1700, [2400, 2100], [3300, 2300], [3300, 2300], [3700, 2700], [3700, 2700], 3000, 3800],
};

/* Energy (kcal/day), ICMR-NIN 2020. Children's values assume normal activity. */
const ENERGY = {
  kids: [1110, 1360, 1700, [2220, 2060], [2860, 2400], [3320, 2500]],
  adult: { sed: [2110, 1660], mod: [2710, 2130], heavy: [3470, 2720] },
  senior: { sed: [1900, 1500], mod: [2300, 1800], heavy: [2700, 2100] },
  preg: 350, lact: 600,
};
const ACTIVITY = {
  sed:   { label: 'Sedentary', desc: 'Desk job, little exercise' },
  mod:   { label: 'Moderate',  desc: 'On feet most of the day, or exercises 30–60 min' },
  heavy: { label: 'Heavy',     desc: 'Manual labour, farming, athletes' },
};

function ageBand(age) {
  if (age <= 3) return 0;
  if (age <= 6) return 1;
  if (age <= 9) return 2;
  if (age <= 12) return 3;
  if (age <= 15) return 4;
  if (age <= 18) return 5;
  if (age <= 59) return 6;
  return 7;
}
const canBePregnant = p => p.sex === 'f' && p.age >= 18 && p.age <= 50;

/** Returns { nutrientId: dailyValue, kcal } for a person */
function computeRDA(p) {
  const age = Math.max(1, Math.min(100, Math.round(+p.age || 30)));
  const band = ageBand(age);
  const si = p.sex === 'f' ? 1 : 0;
  const stage = canBePregnant({ ...p, age }) ? p.status : 'none';
  const col = stage === 'preg' ? 8 : stage === 'lact' ? 9 : band;
  const pick = v => Array.isArray(v) ? v[si] : v;
  const R = {};
  for (const id in RDA_TABLE) {
    // pregnancy / lactation columns are female-only; fall back to the band value if missing
    R[id] = pick(RDA_TABLE[id][col] ?? RDA_TABLE[id][band]);
  }
  // Energy
  let kcal;
  if (band <= 5) kcal = pick(ENERGY.kids[band]);
  else kcal = pick((band === 7 ? ENERGY.senior : ENERGY.adult)[p.activity || 'sed']);
  if (stage === 'preg') kcal += ENERGY.preg;
  if (stage === 'lact') kcal += ENERGY.lact;
  // personal adjustment from the weight trend (My Health tab), 80–120%
  if (p.kcalAdj) kcal = Math.round(kcal * Math.min(1.2, Math.max(0.8, p.kcalAdj)) / 10) * 10;
  R.kcal = kcal;
  R.carbs = Math.round(kcal * 0.55 / 4);          // 55% of energy from carbohydrate
  R.fiber = Math.round(kcal / 1000 * 14);          // 14 g per 1000 kcal
  R.fat = Math.round(kcal * 0.25 / 9);             // ~25% of energy (reference only)
  return R;
}

/** "a 30-year-old man", "an 8-year-old girl", "a pregnant woman (28 y)" */
function personLabel(p, article = true) {
  const a = Math.round(+p.age || 30);
  const stage = canBePregnant(p) ? p.status : 'none';
  if (stage === 'preg') return `${article ? 'a ' : ''}pregnant woman (${a} y)`;
  if (stage === 'lact') return `${article ? 'a ' : ''}breastfeeding mother (${a} y)`;
  const noun = p.sex === 'f' ? (a < 18 ? 'girl' : 'woman') : (a < 18 ? 'boy' : 'man');
  const an = a === 8 || a === 11 || a === 18 || (a >= 80 && a < 90);
  return `${article ? (an ? 'an ' : 'a ') : ''}${a}-year-old ${noun}`;
}
function personIcon(p) {
  const a = +p.age;
  if (canBePregnant(p) && p.status === 'preg') return '🤰';
  if (canBePregnant(p) && p.status === 'lact') return '🤱';
  if (a < 13) return p.sex === 'f' ? '👧' : '👦';
  if (a >= 60) return p.sex === 'f' ? '👵' : '👴';
  return p.sex === 'f' ? '👩' : '👨';
}
