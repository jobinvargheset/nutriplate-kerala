/* =====================================================================
   NutriPlate Kerala — Nutrient & Food Database
   ---------------------------------------------------------------------
   Values are per 100 g of edible portion (raw unless stated).
   Compiled from IFCT 2017 (ICMR-NIN, Indian Food Composition Tables)
   and USDA FoodData Central. Natural foods vary with variety, soil,
   season and cooking, so treat every number as a good estimate.
   `_` (null) means "no reliable data", which is not the same as zero.
   ===================================================================== */
const _ = null;

/* ---------- 35 essential nutrients ---------- */
const NUTRIENTS = [
  // ===== VITAMINS (13 + choline) =====
  { id:'vitA', badge:'A', name:'Vitamin A', alt:'Retinol · β-carotene', cat:'vit', sub:'Fat-soluble vitamins', unit:'µg', rda:{m:1000,f:840},
    role:'Vision (especially night vision), healthy skin, immunity and growth.',
    lack:'Night blindness, dry eyes, frequent infections.',
    tip:'Cook orange and green vegetables with a little coconut oil or ghee. Plant β-carotene is absorbed much better with fat.' },
  { id:'vitD', badge:'D', name:'Vitamin D', alt:'Calciferol · "sunshine vitamin"', cat:'vit', sub:'Fat-soluble vitamins', unit:'µg', rda:{m:15,f:15},
    role:'Absorbs calcium; strong bones, teeth and muscles; supports immunity.',
    lack:'Weak bones (rickets / osteomalacia), muscle pain, tiredness.',
    tip:'Very few foods contain it. 15–30 min of midday sun on bare arms is the main source; oily fish such as ayala and mathi help.' },
  { id:'vitE', badge:'E', name:'Vitamin E', alt:'Tocopherol', cat:'vit', sub:'Fat-soluble vitamins', unit:'mg', rda:{m:15,f:15},
    role:'Antioxidant that protects cells, skin, eyes and the immune system.',
    lack:'Nerve and muscle weakness (rare).',
    tip:'Nuts, seeds and their oils (sunflower, almonds, groundnut) are the richest sources.' },
  { id:'vitK', badge:'K', name:'Vitamin K', alt:'Phylloquinone', cat:'vit', sub:'Fat-soluble vitamins', unit:'µg', rda:{m:120,f:90},
    role:'Blood clotting and bone strength.',
    lack:'Easy bruising, prolonged bleeding.',
    tip:'Leafy greens are outstanding. One serving of cheera covers several days.' },
  { id:'vitC', badge:'C', name:'Vitamin C', alt:'Ascorbic acid', cat:'vit', sub:'Water-soluble vitamins', unit:'mg', rda:{m:80,f:65},
    role:'Immunity, wound healing, collagen for skin; triples iron absorption from plant foods.',
    lack:'Bleeding gums (scurvy), slow wound healing, frequent colds.',
    tip:'Heat destroys it. Eat amla, guava and fruits raw, and squeeze lemon on at the end of cooking.' },
  { id:'b1', badge:'B1', name:'Vitamin B1', alt:'Thiamine', cat:'vit', sub:'Water-soluble vitamins', unit:'mg', rda:{m:1.4,f:1.4},
    role:'Turns carbohydrates into energy; nerve and heart function.',
    lack:'Fatigue, numbness, beriberi.',
    tip:'Polishing removes thiamine. Choose Kerala matta / unpolished or parboiled rice.' },
  { id:'b2', badge:'B2', name:'Vitamin B2', alt:'Riboflavin', cat:'vit', sub:'Water-soluble vitamins', unit:'mg', rda:{m:2.0,f:1.9},
    role:'Energy production; healthy skin, eyes and lining of the mouth.',
    lack:'Cracked lip corners, sore red tongue.',
    tip:'Milk, curd, eggs, almonds and green leaves.' },
  { id:'b3', badge:'B3', name:'Vitamin B3', alt:'Niacin', cat:'vit', sub:'Water-soluble vitamins', unit:'mg', rda:{m:14,f:11},
    role:'Energy metabolism, healthy skin and nervous system.',
    lack:'Pellagra (skin rash, diarrhoea, confusion).',
    tip:'Fish (choora, netholi), peanuts and chicken are excellent.' },
  { id:'b5', badge:'B5', name:'Vitamin B5', alt:'Pantothenic acid', cat:'vit', sub:'Water-soluble vitamins', unit:'mg', rda:{m:5,f:5},
    role:'Making energy, hormones and cholesterol.',
    lack:'Very rare: tiredness, burning feet.',
    tip:'Found widely. Mushrooms, eggs, pulses, liver and sweet potato are good.' },
  { id:'b6', badge:'B6', name:'Vitamin B6', alt:'Pyridoxine', cat:'vit', sub:'Water-soluble vitamins', unit:'mg', rda:{m:1.9,f:1.9},
    role:'Protein metabolism, brain chemicals (mood), haemoglobin.',
    lack:'Anaemia, irritability, mouth sores.',
    tip:'Fish, chicken, banana, sunflower seeds and pulses.' },
  { id:'b7', badge:'B7', name:'Vitamin B7', alt:'Biotin', cat:'vit', sub:'Water-soluble vitamins', unit:'µg', rda:{m:30,f:30}, sparse:true,
    role:'Fat and carbohydrate metabolism; hair, skin and nails.',
    lack:'Hair thinning, skin rash (rare).',
    tip:'Cooked eggs, peanuts, seeds and liver. Few food tables measure biotin, so data is limited.' },
  { id:'b9', badge:'B9', name:'Vitamin B9', alt:'Folate · folic acid', cat:'vit', sub:'Water-soluble vitamins', unit:'µg', rda:{m:300,f:220},
    role:'DNA and new cell formation; vital before and during pregnancy.',
    lack:'Anaemia, tiredness; birth defects in pregnancy.',
    tip:'Pulses (cherupayar, vanpayar) and dark leafy greens are top Indian sources.' },
  { id:'b12', badge:'B12', name:'Vitamin B12', alt:'Cobalamin', cat:'vit', sub:'Water-soluble vitamins', unit:'µg', rda:{m:2.5,f:2.5},
    role:'Healthy nerves, red blood cells and DNA.',
    lack:'Anaemia, tingling hands and feet, memory problems.',
    tip:'Found almost only in animal foods. Vegetarians should rely on milk, curd and eggs, or ask a doctor about a supplement.' },
  { id:'choline', badge:'Ch', name:'Choline', alt:'Vitamin-like essential nutrient', cat:'vit', sub:'Vitamin-like nutrient', unit:'mg', rda:{m:550,f:425},
    role:'Brain development, memory, liver health and cell membranes.',
    lack:'Fatty liver, muscle damage.',
    tip:'Eggs are the richest everyday source. Liver, fish and pulses also help.' },

  // ===== MINERALS (15) =====
  { id:'ca', badge:'Ca', name:'Calcium', alt:'Bone mineral', cat:'min', sub:'Major minerals', unit:'mg', rda:{m:1000,f:1000},
    role:'Bones and teeth, muscle contraction, heart rhythm, nerve signals.',
    lack:'Weak bones (osteoporosis), muscle cramps.',
    tip:'Ragi, sesame, curry leaves, agathi, milk and small fish eaten with bones (netholi, mathi).' },
  { id:'p', badge:'P', name:'Phosphorus', alt:'Phosphate', cat:'min', sub:'Major minerals', unit:'mg', rda:{m:1000,f:1000},
    role:'Bones, teeth and cell energy (ATP).',
    lack:'Rare: weakness, bone pain.',
    tip:'Common in pulses, seeds, fish, milk and whole grains.' },
  { id:'mg', badge:'Mg', name:'Magnesium', alt:'', cat:'min', sub:'Major minerals', unit:'mg', rda:{m:440,f:370},
    role:'Over 300 enzymes; muscle and nerve function, blood-sugar control, sleep.',
    lack:'Muscle cramps, fatigue, irregular heartbeat.',
    tip:'Pumpkin seeds, nuts, pulses, millets and leafy greens.' },
  { id:'na', badge:'Na', name:'Sodium', alt:'Mainly from salt', cat:'min', sub:'Major minerals', unit:'mg', rda:{m:2000,f:2000}, limit:true,
    role:'Fluid balance and nerve signals.',
    lack:'Too much raises blood pressure. This is a LIMIT, not a goal.',
    tip:'Keep total salt under 5 g a day (about 1 level teaspoon), including pickles and papadam.' },
  { id:'k', badge:'K', name:'Potassium', alt:'', cat:'min', sub:'Major minerals', unit:'mg', rda:{m:3500,f:3500},
    role:'Heartbeat, healthy blood pressure, muscle function.',
    lack:'Weakness, cramps, high blood pressure.',
    tip:'Tender coconut water, banana, tubers (chembu, kappa), pulses and greens.' },
  { id:'cl', badge:'Cl', name:'Chloride', alt:'Mainly from salt', cat:'min', sub:'Major minerals', unit:'mg', rda:{m:2300,f:2300}, sparse:true,
    role:'Stomach acid (digestion) and fluid balance.',
    lack:'Rare. Almost everyone gets enough from salt.',
    tip:'Comes mostly from common salt; milk and coconut water also have some.' },
  { id:'fe', badge:'Fe', name:'Iron', alt:'Haemoglobin builder', cat:'min', sub:'Trace minerals', unit:'mg', rda:{m:19,f:29},
    role:'Carries oxygen in the blood (haemoglobin); energy and concentration.',
    lack:'Anaemia: fatigue, pale skin, breathlessness. Very common in Indian women.',
    tip:'Eat plant iron with vitamin C (lemon, amla, guava) and keep tea and coffee an hour away from meals.' },
  { id:'zn', badge:'Zn', name:'Zinc', alt:'', cat:'min', sub:'Trace minerals', unit:'mg', rda:{m:17,f:13.2},
    role:'Immunity, wound healing, taste and smell, growth.',
    lack:'Frequent infections, slow healing, hair loss.',
    tip:'Pumpkin and sesame seeds, cashews, meat, crab and pulses. Sprouting and fermenting improve absorption.' },
  { id:'cu', badge:'Cu', name:'Copper', alt:'', cat:'min', sub:'Trace minerals', unit:'mg', rda:{m:2,f:2},
    role:'Uses iron, builds collagen, protects nerves.',
    lack:'Anaemia, weak bones (rare).',
    tip:'Sesame, cashew, squid, liver and pulses.' },
  { id:'mn', badge:'Mn', name:'Manganese', alt:'', cat:'min', sub:'Trace minerals', unit:'mg', rda:{m:4,f:4},
    role:'Bone formation, metabolism and antioxidant enzymes.',
    lack:'Rare.',
    tip:'Whole grains, millets, nuts, spices (cloves, cardamom) and pineapple.' },
  { id:'iodine', badge:'I', name:'Iodine', alt:'Thyroid mineral', cat:'min', sub:'Trace minerals', unit:'µg', rda:{m:150,f:150}, sparse:true,
    role:'Thyroid hormones that control metabolism and brain development.',
    lack:'Goitre, hypothyroidism, poor brain development in children.',
    tip:'Use iodised salt (keep it closed and add it after cooking). Seafood is the best natural source.' },
  { id:'se', badge:'Se', name:'Selenium', alt:'', cat:'min', sub:'Trace minerals', unit:'µg', rda:{m:40,f:40},
    role:'Antioxidant enzymes, thyroid function, immunity.',
    lack:'Weak immunity, thyroid problems.',
    tip:'Seafood is exceptional: choora, mussels and squid.' },
  { id:'mo', badge:'Mo', name:'Molybdenum', alt:'', cat:'min', sub:'Trace minerals', unit:'µg', rda:{m:45,f:45}, sparse:true,
    role:'Enzymes that process sulphur amino acids and break down toxins.',
    lack:'Extremely rare.',
    tip:'Pulses and grains. The amount depends on the soil, so values are estimates.' },
  { id:'cr', badge:'Cr', name:'Chromium', alt:'', cat:'min', sub:'Trace minerals', unit:'µg', rda:{m:35,f:25}, sparse:true,
    role:'Helps insulin control blood sugar.',
    lack:'Impaired glucose tolerance (rare).',
    tip:'Broccoli, garlic, whole wheat and meat. Data is limited.' },
  { id:'f', badge:'F', name:'Fluoride', alt:'', cat:'min', sub:'Trace minerals', unit:'µg', rda:{m:4000,f:3000}, sparse:true,
    role:'Hardens tooth enamel and prevents cavities.',
    lack:'Tooth decay.',
    tip:'Mainly from drinking water, tea and fluoride toothpaste rather than food.' },

  // ===== MACRONUTRIENTS & WATER (6) =====
  { id:'protein', badge:'Pro', name:'Protein', alt:'Includes 9 essential amino acids', cat:'mac', sub:'Protein', unit:'g', rda:{m:54,f:46},
    role:'Builds and repairs muscle, skin, enzymes, hormones and antibodies.',
    lack:'Muscle loss, weak immunity, slow growth, hair fall.',
    tip:'Combine cereal with pulse (rice + sambar, puttu + kadala, idli) to get all 9 essential amino acids.' },
  { id:'carbs', badge:'Carb', name:'Carbohydrates', alt:'Starch & sugars', cat:'mac', sub:'Carbohydrates', unit:'g', rda:{m:275,f:220},
    role:'Main fuel for the brain and muscles.',
    lack:'Fatigue, poor concentration.',
    tip:'Prefer whole grains, millets and tubers over maida and sugar.' },
  { id:'fiber', badge:'Fib', name:'Dietary Fibre', alt:'Roughage', cat:'mac', sub:'Carbohydrates', unit:'g', rda:{m:30,f:25},
    role:'Digestion, steady blood sugar, lowers cholesterol, feeds good gut bacteria.',
    lack:'Constipation, blood-sugar spikes, high cholesterol.',
    tip:'Whole pulses, millets, vegetables, guava and leafy greens.' },
  { id:'omega3', badge:'Ω3', name:'Omega-3 fats', alt:'ALA · EPA · DHA (essential fat)', cat:'mac', sub:'Essential fats', unit:'g', rda:{m:1.6,f:1.1},
    role:'Heart, brain and eye health; reduces inflammation.',
    lack:'Dry skin, poor heart health, low mood.',
    tip:'Kerala\'s oily fish (mathi, ayala, netholi) are among the best sources in the world. Vegetarians can use flaxseed, chia and walnuts.' },
  { id:'omega6', badge:'Ω6', name:'Omega-6 fats', alt:'Linoleic acid (essential fat)', cat:'mac', sub:'Essential fats', unit:'g', rda:{m:17,f:12},
    role:'Cell membranes, healthy skin and hormones.',
    lack:'Dry, scaly skin (rare).',
    tip:'Easy to overdo with refined oils. Balance it with omega-3 foods.' },
  { id:'water', badge:'H₂O', name:'Water', alt:'Total water (food + drinks)', cat:'mac', sub:'Water', unit:'g', rda:{m:3700,f:2700}, noScore:true,
    role:'Temperature control, digestion, kidneys; every cell needs it.',
    lack:'Dehydration, headaches, kidney stones, constipation.',
    tip:'Food gives about 20 %. Drink 8–10 glasses of water a day; more in summer.' },
];

const CATEGORIES = {
  vit: { name:'Vitamins',          icon:'💊', color:'#ea580c', soft:'#fff1e6', desc:'13 vitamins plus choline. Small amounts, big jobs: vision, immunity, energy and nerves.' },
  min: { name:'Minerals',          icon:'🪨', color:'#0e7490', soft:'#e3f6fa', desc:'15 minerals: major ones needed in larger amounts, trace ones in tiny amounts.' },
  mac: { name:'Macronutrients & Water', icon:'⚡', color:'#7c3aed', soft:'#f1ebff', desc:'Protein, carbohydrates, fibre, essential fats and water: the bulk of your diet.' },
};

/* ---------- Food groups ---------- */
const GROUPS = {
  leafy:  { name:'Leafy Greens',        icon:'🥬', c1:'#d3f9d8', c2:'#8ce99a' },
  veg:    { name:'Vegetables',          icon:'🥒', c1:'#e6fcf5', c2:'#96f2d7' },
  tuber:  { name:'Roots & Tubers',      icon:'🥕', c1:'#fff4e6', c2:'#ffc078' },
  fruit:  { name:'Fruits',              icon:'🥭', c1:'#fff9db', c2:'#ffe066' },
  cereal: { name:'Cereals & Millets',   icon:'🌾', c1:'#fff8ec', c2:'#f5d6a0' },
  pulse:  { name:'Pulses & Legumes',    icon:'🫘', c1:'#fff0f0', c2:'#ffb4a8' },
  nut:    { name:'Nuts, Seeds & Dry Fruits',        icon:'🥜', c1:'#f8f0e3', c2:'#e0c097' },
  dairy:  { name:'Milk, Dairy & Eggs',  icon:'🥛', c1:'#f1f5ff', c2:'#bac8ff' },
  fish:   { name:'Fish & Seafood',      icon:'🐟', c1:'#e7f5ff', c2:'#74c0fc' },
  meat:   { name:'Meat & Poultry',      icon:'🍗', c1:'#fff0f6', c2:'#fcc2d7' },
  oil:    { name:'Oils & Fats',         icon:'🫗', c1:'#fffbe6', c2:'#ffd43b' },
  spice:  { name:'Spices & Condiments', icon:'🌶️', c1:'#fff4e6', c2:'#ff8787' },
  other:  { name:'Sweeteners & Drinks', icon:'🍯', c1:'#f3f0ff', c2:'#d0bfff' },
};

/* ---------- Food builder ----------
   mac = [kcal, protein g, fat g, carbs g, fibre g, water g, omega-3 g, omega-6 g]
   vit = [vitA µgRAE, β-carotene µg, vitC mg, vitD µg, vitE mg, vitK µg,
          B1 mg, B2 mg, B3 mg, B5 mg, B6 mg, B9 µg, B12 µg, choline mg]
   min = [Ca mg, P mg, Mg mg, Na mg, K mg, Fe mg, Zn mg, Cu mg, Mn mg, Se µg]
   sp  = sparse nutrients {b7 µg, cl mg, iodine µg, mo µg, cr µg, f µg}
   srv = typical serving in grams                                         */
const MAC_KEYS = ['kcal','protein','fat','carbs','fiber','water','omega3','omega6'];
const VIT_KEYS = ['vitA','betaCarotene','vitC','vitD','vitE','vitK','b1','b2','b3','b5','b6','b9','b12','choline'];
const MIN_KEYS = ['ca','p','mg','na','k','fe','zn','cu','mn','se'];
const FOODS = [];
function F(id, name, local, emoji, g, srv, mac, vit, min, sp = {}, note = '') {
  const n = {};
  if (mac.length !== 8 || vit.length !== 14 || min.length !== 10)
    console.error('Data length error in food:', id, mac.length, vit.length, min.length);
  MAC_KEYS.forEach((k, i) => n[k] = mac[i]);
  VIT_KEYS.forEach((k, i) => n[k] = vit[i]);
  MIN_KEYS.forEach((k, i) => n[k] = min[i]);
  Object.assign(n, sp);
  FOODS.push({ id, name, local, emoji, g, srv, n, note });
}

/* ================= LEAFY GREENS ================= */
F('spinach','Spinach','Palak cheera','🥬','leafy',100,
  [23,2.9,0.4,3.6,2.2,91.4,0.138,0.026],[469,5626,28.1,0,2.03,482.9,0.078,0.189,0.724,0.065,0.195,194,0,19.3],[99,49,79,79,558,2.71,0.53,0.13,0.897,1],{b7:1.4},
  'Contains oxalates that reduce calcium absorption. Cook lightly.');
F('amaranth','Red Amaranth','Chuvanna cheera','🥬','leafy',100,
  [23,2.5,0.3,4,2.2,91.7,_,_],[146,1752,43.3,0,_,1140,0.027,0.158,0.658,0.064,0.192,85,0,_],[215,50,55,20,611,2.32,0.9,0.162,0.885,0.9],{},
  'Kerala thoran favourite. One of the richest vitamin K foods.');
F('moringa','Drumstick (Moringa) Leaves','Muringayila','🌿','leafy',50,
  [64,9.4,1.4,8.3,2,78.7,_,_],[378,4536,51.7,0,_,_,0.257,0.66,2.22,0.125,1.2,40,0,_],[185,112,147,9,337,4,0.6,0.105,1.063,0.9],{},
  'A "superfood": protein, vitamin A, calcium and iron together.');
F('curryleaf','Curry Leaves','Kariveppila','🌿','leafy',5,
  [108,6.1,1,18.7,6.4,63.8,_,_],[630,7560,4,0,_,_,0.08,0.21,2.3,_,_,93,0,_],[830,57,44,_,_,0.93,_,_,_,_],{},
  'Very rich per gram. Eat the leaves instead of picking them out!');
F('methileaf','Fenugreek Leaves','Uluva ila / Methi','🌿','leafy',50,
  [49,4.4,0.9,6,1.1,86.1,_,_],[195,2340,52,0,_,_,0.04,0.31,0.8,_,_,57,0,_],[395,51,67,_,_,1.93,_,_,_,_]);
F('coriander','Coriander Leaves','Malliyila','🌿','leafy',10,
  [23,2.1,0.5,3.7,2.8,92.2,0,0.04],[337,3930,27,0,2.5,310,0.067,0.162,1.114,0.57,0.149,62,0,12.8],[67,48,26,46,521,1.77,0.5,0.225,0.426,0.9]);
F('mint','Mint Leaves','Pudina','🌿','leafy',5,
  [70,3.8,0.9,14.9,8,78.6,_,_],[212,2540,31.8,0,_,_,0.082,0.266,1.706,0.338,0.129,114,0,_],[243,73,80,31,569,5.08,1.11,0.329,1.176,_]);
F('chembila','Colocasia Leaves','Chembila','🍃','leafy',50,
  [42,5,0.7,6.7,3.7,85.7,_,_],[241,2895,52,0,2.02,108.6,0.209,0.456,1.513,0.084,0.146,126,0,_],[107,60,45,3,648,2.25,0.41,0.27,0.714,0.9],{},
  'Always cook well (with tamarind/kudampuli) to remove the itchy oxalates.');
F('agathi','Agathi Leaves','Agathi cheera','🍃','leafy',50,
  [93,8.4,1.4,11.8,2.2,73.1,_,_],[450,5400,169,0,_,_,0.21,0.09,1.2,_,_,_,0,_],[1130,80,_,_,_,3.9,_,_,_,_],{},
  'One of the highest-calcium leafy greens in India.');

/* ================= VEGETABLES ================= */
F('tomato','Tomato','Thakkali','🍅','veg',100,
  [18,0.9,0.2,3.9,1.2,94.5,0.003,0.08],[42,449,13.7,0,0.54,7.9,0.037,0.019,0.594,0.089,0.08,15,0,6.7],[10,24,11,5,237,0.27,0.17,0.059,0.114,0],{},
  'Rich in lycopene, an antioxidant better absorbed when cooked with oil.');
F('onion','Onion (Big)','Savala','🧅','veg',50,
  [40,1.1,0.1,9.3,1.7,89.1,0.004,0.013],[0,1,7.4,0,0.02,0.4,0.046,0.027,0.116,0.123,0.12,19,0,6.1],[23,29,10,4,146,0.21,0.17,0.039,0.129,0.5]);
F('shallot','Shallot (Small onion)','Cheriya ulli','🧅','veg',30,
  [72,2.5,0.1,16.8,3.2,79.8,0.002,0.04],[1,4,8,0,0.04,0.8,0.06,0.02,0.2,0.29,0.345,34,0,11.3],[37,60,21,12,334,1.2,0.4,0.088,0.292,1.2]);
F('greenchilli','Green Chilli','Pachamulaku','🌶️','veg',10,
  [40,2,0.2,9.5,1.5,88,0.01,0.1],[59,534,242.5,0,0.69,14.3,0.09,0.086,1.244,0.061,0.506,23,0,10.9],[18,46,25,7,340,1.2,0.3,0.174,0.237,0.5]);
F('drumstick','Drumstick Pods','Muringakka','🫛','veg',50,
  [37,2.1,0.2,8.5,3.2,88.2,_,_],[4,45,141,0,_,_,0.053,0.074,0.62,0.794,0.12,44,0,_],[30,50,45,42,461,0.36,0.45,0.084,0.259,0.7],{},
  'Surprisingly high in vitamin C. Key in sambar and avial.');
F('bittergourd','Bitter Gourd','Pavakka','🥒','veg',100,
  [17,1,0.2,3.7,2.8,94,_,_],[24,190,84,0,0.12,4.8,0.04,0.04,0.4,0.212,0.043,72,0,_],[19,31,17,5,296,0.43,0.8,0.034,0.089,0.2],{},
  'Helps blood-sugar control; rich in vitamin C and folate.');
F('snakegourd','Snake Gourd','Padavalanga','🥒','veg',100,
  [18,0.5,0.3,3.3,0.8,94.6,_,_],[8,96,2,0,_,_,0.04,0.06,0.3,_,_,_,0,_],[26,20,_,_,_,0.3,_,_,_,_]);
F('ashgourd','Ash Gourd','Kumbalanga','🍈','veg',100,
  [13,0.4,0.2,3,2.9,96.1,_,_],[0,0,13,0,_,_,0.04,0.11,0.4,_,0.035,5,0,_],[19,19,10,111,6,0.4,0.61,0.023,0.058,0.2],{},
  'Very low calorie and cooling. Used in pulissery and olan.');
F('pumpkin','Pumpkin','Mathanga','🎃','veg',100,
  [26,1,0.1,6.5,0.5,91.6,0.003,0.002],[426,3100,9,0,1.06,1.1,0.05,0.11,0.6,0.298,0.061,16,0,8.2],[21,44,12,1,340,0.8,0.32,0.127,0.125,0.3],{},
  'Rich orange colour = rich β-carotene (vitamin A).');
F('bottlegourd','Bottle Gourd','Churakka','🥒','veg',100,
  [14,0.6,0,3.4,0.5,95.5,_,_],[1,0,10.1,0,_,_,0.029,0.022,0.32,0.152,0.04,6,0,_],[26,13,11,2,150,0.2,0.7,0.025,0.066,0.2]);
F('ivygourd','Ivy Gourd','Kovakka','🥒','veg',100,
  [18,1.2,0.1,3.1,1.6,93.5,_,_],[26,156,1.4,0,_,_,0.07,0.08,0.7,_,_,_,0,_],[40,30,_,_,_,0.38,_,_,_,_]);
F('okra','Okra / Lady\'s Finger','Vendakka','🫛','veg',100,
  [33,1.9,0.2,7.5,3.2,89.6,0.001,0.027],[36,416,23,0,0.27,31.3,0.2,0.06,1,0.245,0.215,60,0,12.3],[82,61,57,7,299,0.62,0.58,0.109,0.788,0.7]);
F('brinjal','Brinjal','Vazhuthananga','🍆','veg',100,
  [25,1,0.2,5.9,3,92.3,0.004,0.07],[1,14,2.2,0,0.3,3.5,0.039,0.037,0.649,0.281,0.084,22,0,6.9],[9,24,14,2,229,0.23,0.16,0.081,0.232,0.3]);
F('cabbage','Cabbage','Muttakose','🥬','veg',100,
  [25,1.3,0.1,5.8,2.5,92.2,0.023,0.017],[5,42,36.6,0,0.15,76,0.061,0.04,0.234,0.212,0.124,43,0,10.7],[40,26,12,18,170,0.47,0.18,0.019,0.16,0.3]);
F('cauliflower','Cauliflower','Cauliflower','🥦','veg',100,
  [25,1.9,0.3,5,2,92.1,0.167,0.031],[0,0,48.2,0,0.08,15.5,0.05,0.06,0.507,0.667,0.184,57,0,44.3],[22,44,15,30,299,0.42,0.27,0.039,0.155,0.6],{b7:1.5});
F('broccoli','Broccoli','Broccoli','🥦','veg',100,
  [34,2.8,0.4,6.6,2.6,89.3,0.021,0.017],[31,361,89.2,0,0.78,101.6,0.071,0.117,0.639,0.573,0.175,63,0,18.7],[47,66,21,33,316,0.73,0.41,0.049,0.21,2.5],{cr:14,b7:0.9});
F('beans','French Beans','Beans','🫛','veg',100,
  [31,1.8,0.2,7,2.7,90.3,0.039,0.019],[35,379,12.2,0,0.41,43,0.082,0.104,0.734,0.225,0.141,33,0,15.3],[37,38,25,6,211,1.03,0.24,0.069,0.216,0.6],{cr:2});
F('longbeans','Yard-long Beans','Achinga payar','🫛','veg',100,
  [47,2.8,0.4,8.4,3.6,87.9,_,_],[43,516,18.8,0,_,_,0.107,0.11,0.41,0.055,0.024,62,0,_],[50,59,44,4,240,0.47,0.37,0.046,0.205,1.5]);
F('greenpeas','Green Peas (fresh)','Pattani','🫛','veg',75,
  [81,5.4,0.4,14.5,5.7,78.9,0.035,0.152],[38,449,40,0,0.13,24.8,0.266,0.132,2.09,0.104,0.169,65,0,28.4],[25,108,33,5,244,1.47,1.24,0.176,0.41,1.8]);
F('capsicum','Capsicum (Green)','Capsicum','🫑','veg',75,
  [20,0.9,0.2,4.6,1.7,93.9,0.008,0.054],[18,208,80.4,0,0.37,7.4,0.057,0.028,0.48,0.099,0.224,10,0,5.5],[10,20,10,3,175,0.34,0.13,0.066,0.112,0]);
F('redcapsicum','Capsicum (Red)','Chuvanna capsicum','🫑','veg',75,
  [31,1,0.3,6,2.1,92.2,0.025,0.043],[157,1624,127.7,0,1.58,4.9,0.054,0.085,0.979,0.317,0.291,46,0,5.6],[7,26,12,4,211,0.43,0.25,0.017,0.112,0.1]);
F('cucumber','Cucumber','Vellarikka','🥒','veg',100,
  [15,0.7,0.1,3.6,0.5,95.2,0.005,0.028],[5,45,2.8,0,0.03,16.4,0.027,0.033,0.098,0.259,0.04,7,0,6],[16,24,13,2,147,0.28,0.2,0.041,0.079,0.3]);
F('mushroom','Mushroom (Button)','Koon','🍄','veg',100,
  [22,3.1,0.3,3.3,1,92.5,0,0.16],[0,0,2.1,0.2,0.01,0,0.081,0.402,3.607,1.497,0.104,17,0.04,17.3],[3,86,9,5,318,0.5,0.52,0.318,0.047,9.3],{},
  'Sun-dried mushrooms (gills up, 30 min) gain a lot of vitamin D.');
F('sweetcorn','Sweet Corn','Cholam','🌽','veg',100,
  [86,3.3,1.4,18.7,2,76,0.018,0.487],[9,47,6.8,0,0.07,0.3,0.155,0.055,1.77,0.717,0.093,42,0,23],[2,89,37,15,270,0.52,0.46,0.054,0.163,0.6]);
F('bananaflower','Banana Flower','Vazhakoodappan','🌺','veg',100,
  [51,1.6,0.6,9.9,5.7,85,_,_],[_,_,_,0,_,_,_,_,_,_,_,_,0,_],[56,73,48,_,553,0.56,_,_,_,_],{},
  'Traditional Kerala thoran; high fibre. Some values not yet measured.');
F('rawbanana','Raw Banana (Plantain)','Vazhakka','🍌','veg',100,
  [122,1.3,0.4,31.9,2.3,65.3,0.024,0.065],[56,457,18.4,0,0.14,0.7,0.052,0.054,0.686,0.26,0.299,22,0,13.6],[3,34,37,4,499,0.6,0.14,0.081,0.15,1.5],{},
  'Rich in resistant starch, which feeds good gut bacteria.');
F('jackseed','Jackfruit Seeds','Chakkakuru','🌰','veg',50,
  [184,6.6,0.4,38.4,1.5,51.6,_,_],[_,_,_,0,_,_,0.25,0.11,_,_,_,_,0,_],[50,97,_,_,_,1.5,_,_,_,_],{},
  'A protein-rich seasonal Kerala food. Partial data.');

/* ================= ROOTS & TUBERS ================= */
F('carrot','Carrot','Carrot','🥕','tuber',100,
  [41,0.9,0.2,9.6,2.8,88.3,0.002,0.12],[835,8285,5.9,0,0.66,13.2,0.066,0.058,0.983,0.273,0.138,19,0,8.8],[33,35,12,69,320,0.3,0.24,0.045,0.143,0.1],{b7:0.6},
  'One of the best sources of β-carotene. Cook with a little fat for best absorption.');
F('beetroot','Beetroot','Beetroot','🍠','tuber',100,
  [43,1.6,0.2,9.6,2.8,87.6,0.005,0.055],[2,20,4.9,0,0.04,0.2,0.031,0.04,0.334,0.155,0.067,109,0,6],[16,40,23,78,325,0.8,0.35,0.075,0.329,0.7],{},
  'Rich in folate and natural nitrates (good for blood pressure and stamina).');
F('radish','Radish','Mullangi','🌱','tuber',100,
  [16,0.7,0.1,3.4,1.6,95.3,0.031,0.017],[0,4,14.8,0,0,1.3,0.012,0.039,0.254,0.165,0.071,25,0,6.5],[25,20,10,39,233,0.34,0.28,0.05,0.069,0.6]);
F('tapioca','Tapioca / Cassava','Kappa','🍠','tuber',150,
  [160,1.4,0.3,38.1,1.8,59.7,0.018,0.037],[1,8,20.6,0,0.19,1.9,0.087,0.048,0.854,0.107,0.088,27,0,23.7],[16,27,21,14,271,0.27,0.34,0.1,0.384,0.7],{},
  'Energy-dense but low in protein; pair with fish or kadala (kappa-meen curry!).');
F('potato','Potato','Urulakizhangu','🥔','tuber',100,
  [77,2,0.1,17.5,2.1,79.3,0.01,0.032],[0,1,19.7,0,0.01,2,0.081,0.032,1.061,0.295,0.298,15,0,12.1],[12,57,23,6,425,0.81,0.3,0.11,0.153,0.4],{mo:9,cr:1.5});
F('sweetpotato','Sweet Potato (orange)','Madhurakizhangu','🍠','tuber',100,
  [86,1.6,0.1,20.1,3,77.3,0.001,0.013],[709,8509,2.4,0,0.26,1.8,0.078,0.061,0.557,0.8,0.209,11,0,12.3],[30,47,25,55,337,0.61,0.3,0.151,0.258,0.6],{b7:2.4},
  'Values for orange-fleshed variety. White/purple Kerala varieties have much less β-carotene.');
F('yam','Elephant Foot Yam','Chena','🥔','tuber',100,
  [79,1.2,0.1,18.4,4.1,78.7,_,_],[22,260,0,0,_,_,0.06,0.07,0.7,_,_,_,0,_],[50,34,_,_,_,0.6,_,_,_,_]);
F('colocasia','Colocasia / Taro','Chembu','🥔','tuber',100,
  [112,1.5,0.2,26.5,4.1,70.6,0.006,0.034],[4,35,4.5,0,2.38,1,0.095,0.025,0.6,0.303,0.283,22,0,17.3],[43,84,33,11,591,0.55,0.23,0.172,0.383,0.7]);

/* ================= FRUITS ================= */
F('banana','Banana (Robusta)','Robusta / Pacha pazham','🍌','fruit',100,
  [89,1.1,0.3,22.8,2.6,74.9,0.027,0.046],[3,26,8.7,0,0.1,0.5,0.031,0.073,0.665,0.334,0.367,20,0,9.8],[5,22,27,1,358,0.26,0.15,0.078,0.27,1],{b7:0.2,mo:13,cr:0.2});
F('nendran','Nendran Banana (ripe)','Nendran pazham / Etha pazham','🍌','fruit',120,
  [122,1.3,0.4,31.9,2.3,65.3,0.024,0.065],[56,457,18.4,0,0.14,0.7,0.052,0.054,0.686,0.26,0.299,22,0,13.6],[3,34,37,4,499,0.6,0.14,0.081,0.15,1.5],{},
  'Kerala\'s pride. Ripe nendran has more β-carotene than most bananas.');
F('mango','Mango (ripe)','Manga','🥭','fruit',150,
  [60,0.8,0.4,15,1.6,83.5,0.051,0.019],[54,640,36.4,0,0.9,4.2,0.028,0.038,0.669,0.197,0.119,43,0,7.6],[11,14,10,1,168,0.16,0.09,0.111,0.063,0.6]);
F('rawmango','Raw Mango','Pacha manga','🥭','fruit',50,
  [44,0.7,0.1,10.1,1.2,86.8,_,_],[7,90,16,0,_,_,0.04,0.01,0.2,_,_,_,0,_],[10,19,_,_,_,0.33,_,_,_,_]);
F('jackfruit','Jackfruit (ripe)','Chakka','🍈','fruit',100,
  [95,1.7,0.6,23.3,1.5,73.5,_,_],[5,61,13.7,0,0.34,_,0.105,0.055,0.92,0.235,0.329,24,0,_],[24,21,29,2,448,0.23,0.13,0.076,0.043,0.6]);
F('papaya','Papaya','Kappalanga / Omakka','🍈','fruit',150,
  [43,0.5,0.3,10.8,1.7,88.1,0.025,0.006],[47,274,60.9,0,0.3,2.6,0.023,0.027,0.357,0.191,0.038,37,0,6.1],[20,10,21,8,182,0.25,0.08,0.045,0.04,0.6],{},
  'Also rich in other carotenoids (lycopene, β-cryptoxanthin). Great for digestion.');
F('guava','Guava','Pera','🍐','fruit',100,
  [68,2.6,1,14.3,5.4,80.8,0.112,0.288],[31,374,228.3,0,0.73,2.6,0.067,0.04,1.084,0.451,0.11,49,0,7.6],[18,40,22,2,417,0.26,0.23,0.23,0.15,0.6],{},
  'One guava gives about 3× your daily vitamin C. Eat with the skin.');
F('pineapple','Pineapple','Kaithachakka','🍍','fruit',100,
  [50,0.5,0.1,13.1,1.4,86,0.017,0.023],[3,35,47.8,0,0.02,0.7,0.079,0.032,0.5,0.213,0.112,18,0,5.5],[13,8,12,1,109,0.29,0.12,0.11,0.927,0.1]);
F('orange','Orange','Orange','🍊','fruit',130,
  [47,0.9,0.1,11.8,2.4,86.8,0.011,0.02],[11,71,53.2,0,0.18,0,0.087,0.04,0.282,0.25,0.06,30,0,8.4],[40,14,10,0,181,0.1,0.07,0.045,0.025,0.5]);
F('mosambi','Sweet Lime','Mosambi','🍊','fruit',130,
  [43,0.8,0.3,9.3,0.5,88.4,_,_],[_,_,50,0,_,_,0.02,_,_,_,_,_,0,_],[40,30,_,_,_,0.7,_,_,_,_]);
F('lemon','Lemon','Cherunaranga','🍋','fruit',30,
  [29,1.1,0.3,9.3,2.8,89,0.026,0.063],[1,3,53,0,0.15,0,0.04,0.02,0.1,0.19,0.08,11,0,5.1],[26,16,8,2,138,0.6,0.06,0.037,0.03,0.4],{},
  'Squeeze on dal and greens: its vitamin C multiplies iron absorption.');
F('amla','Indian Gooseberry','Nellikka','🫒','fruit',50,
  [58,0.9,0.1,13.7,3.4,81.8,_,_],[_,_,252,0,_,_,0.03,0.01,0.2,_,_,_,0,_],[25,20,_,_,_,1.2,_,_,_,_],{},
  'One of the richest natural sources of vitamin C in the world.');
F('apple','Apple','Apple','🍎','fruit',150,
  [52,0.3,0.2,13.8,2.4,85.6,0.009,0.043],[3,27,4.6,0,0.18,2.2,0.017,0.026,0.091,0.061,0.041,3,0,3.4],[6,11,5,1,107,0.12,0.04,0.027,0.035,0],{cr:0.2});
F('pomegranate','Pomegranate','Mathalam','🍎','fruit',100,
  [83,1.7,1.2,18.7,4,77.9,0,0.08],[0,0,10.2,0,0.6,16.4,0.067,0.053,0.293,0.377,0.075,38,0,7.6],[10,36,12,3,236,0.3,0.35,0.159,0.119,0.5]);
F('grapes','Grapes','Munthiri','🍇','fruit',100,
  [69,0.7,0.2,18.1,0.9,80.5,0.011,0.037],[3,39,3.2,0,0.19,14.6,0.069,0.07,0.188,0.05,0.086,2,0,5.6],[10,20,7,2,191,0.36,0.07,0.127,0.071,0.1]);
F('watermelon','Watermelon','Thannimathan','🍉','fruit',200,
  [30,0.6,0.2,7.6,0.4,91.4,0,0.05],[28,303,8.1,0,0.05,0.1,0.033,0.021,0.178,0.221,0.045,3,0,4.1],[7,11,10,1,112,0.24,0.1,0.042,0.038,0.4]);
F('sapota','Sapota','Chikku / Sapota','🥝','fruit',100,
  [83,0.4,1.1,20,5.3,78,_,_],[3,36,14.7,0,_,_,0,0.02,0.2,0.252,0.037,14,0,_],[21,12,12,12,193,0.8,0.1,0.086,_,0.6]);
F('custardapple','Custard Apple','Aathachakka','🍏','fruit',100,
  [94,2.1,0.3,23.6,4.4,73.2,_,_],[0,0,36.3,0,_,_,0.11,0.113,0.883,0.226,0.2,14,0,_],[24,32,21,9,247,0.6,0.1,0.086,_,0.6]);
F('dates','Dates (dried)','Eenthapazham','🌴','fruit',30,
  [282,2.5,0.4,75,8,20.5,0,0.019],[0,6,0.4,0,0.05,2.7,0.052,0.066,1.274,0.589,0.165,19,0,6.3],[39,62,43,2,656,1.02,0.29,0.206,0.262,3]);
F('passionfruit','Passion Fruit','Passion fruit','🍈','fruit',50,
  [97,2.2,0.7,23.4,10.4,72.9,_,0.41],[64,743,30,0,0.02,0.7,0,0.13,1.5,_,0.1,14,0,7.6],[12,68,29,28,348,1.6,0.1,0.086,_,0.6]);
F('jamun','Jamun / Java Plum','Njaval pazham','🫐','fruit',100,
  [60,0.7,0.2,15.6,0.6,83.1,_,_],[3,_,14.3,0,_,_,0.006,0.012,0.26,0.16,0.038,_,0,_],[19,17,15,14,79,0.19,_,_,_,_]);

/* ================= CEREALS & MILLETS ================= */
F('mattarice','Kerala Matta Rice (red, parboiled)','Chamba / Matta ari','🍚','cereal',75,
  [350,7.4,1.5,76,3.1,11.5,0.03,0.5],[0,0,0,0,0.6,1.5,0.35,0.07,4.2,1.2,0.4,20,0,30],[15,260,110,4,200,1.4,1.8,0.25,2.8,15],{mo:50},
  'Raw weight. Parboiling keeps much of the B-vitamins and minerals that polishing removes.');
F('whiterice','White Rice (polished, raw)','Pachari','🍚','cereal',75,
  [365,7.1,0.7,80,1.3,11.6,0.02,0.18],[0,0,0,0,0.11,0.1,0.07,0.049,1.6,1.014,0.164,8,0,5.8],[28,115,25,5,115,0.8,1.09,0.22,1.088,15.1],{mo:45});
F('riceflour','Rice Flour (Puttu / Appam podi)','Ari podi','🍚','cereal',70,
  [366,6,1.4,80.1,2.4,11.9,0.02,0.3],[0,0,0,0,0.11,0,0.138,0.021,2.59,0.819,0.436,4,0,5.6],[10,98,35,0,76,0.35,0.8,0.13,1.2,15.1]);
F('aval','Rice Flakes','Aval / Poha','🍚','cereal',50,
  [346,6.6,1.2,77.3,2,12.2,_,_],[0,0,0,0,_,_,0.21,0.05,4,_,_,_,0,_],[20,238,_,_,_,4.5,_,_,_,_]);
F('atta','Whole Wheat Flour','Gothambu podi / Atta','🌾','cereal',60,
  [340,13.2,2.5,72,10.7,10.7,0.07,1.1],[0,5,0,0,0.71,1.9,0.502,0.165,4.957,0.603,0.407,44,0,31.2],[34,357,137,2,363,3.6,2.6,0.41,4.067,30],{cr:4,mo:40});
F('maida','Refined Wheat Flour','Maida','🌾','cereal',60,
  [364,10.3,1,76.3,2.7,11.9,0.02,0.4],[0,0,0,0,0.06,0.3,0.12,0.04,1.25,0.438,0.044,26,0,10.4],[15,108,22,2,107,1.17,0.7,0.144,0.682,20],{},
  'Most fibre, minerals and B-vitamins are removed. Prefer atta.');
F('rava','Semolina','Rava / Sooji','🌾','cereal',60,
  [360,12.7,1.1,72.8,3.9,12.7,0.02,0.4],[0,0,0,0,0.26,0,0.28,0.08,3.31,0.58,0.103,72,0,_],[17,136,47,1,186,1.23,1.05,0.189,0.619,30]);
F('oats','Oats (rolled)','Oats','🥣','cereal',40,
  [379,13.2,6.5,67.7,10.1,8.8,0.1,2.4],[0,0,0,0,0.42,2,0.46,0.155,1.125,1.12,0.1,32,0,40.4],[52,410,138,6,362,4.25,3.64,0.391,3.63,28.9],{},
  'Beta-glucan fibre helps lower cholesterol.');
F('ragi','Finger Millet','Panjapullu / Ragi','🌾','cereal',50,
  [320,7.2,1.9,66.8,11.2,10.9,_,_],[0,0,0,0,_,_,0.37,0.17,1.34,0.29,0.05,35,0,_],[364,210,146,_,_,4.6,2.5,_,_,_],{},
  'The calcium king of cereals: about 10× more than rice. Great for children and elders.');
F('jowar','Sorghum','Jowar / Cholam','🌾','cereal',50,
  [329,10.6,3.5,72.1,6.7,12.4,0.065,1.3],[0,0,0,0,0.5,0,0.35,0.096,3.69,0.367,0.443,20,0,_],[13,289,165,2,363,3.36,1.67,0.284,1.605,12.2]);
F('bajra','Pearl Millet','Kambu / Bajra','🌾','cereal',50,
  [348,11,5.4,61.8,11.5,8.9,_,_],[0,0,0,0,_,_,0.25,0.2,0.86,_,_,36,0,_],[27,289,124,_,_,6.4,2.8,_,_,_],{},
  'One of the most iron-rich cereals.');
F('thina','Foxtail Millet','Thina','🌾','cereal',50,
  [331,12.3,4.3,60.1,6.7,13.6,_,_],[0,0,0,0,_,_,0.59,0.11,3.2,_,_,_,0,_],[31,290,81,_,_,2.8,2.4,_,_,_]);
F('quinoa','Quinoa','Quinoa','🥣','cereal',50,
  [368,14.1,6.1,64.2,7,13.3,0.26,2.98],[1,8,0,0,2.44,0,0.36,0.318,1.52,0.772,0.487,184,0,70.2],[47,457,197,5,563,4.57,3.1,0.59,2.03,8.5]);

/* ================= PULSES & LEGUMES ================= */
F('greengram','Green Gram (whole)','Cherupayar','🫘','pulse',30,
  [347,23.9,1.2,62.6,16.3,9.1,0.03,0.35],[6,68,4.8,0,0.51,9,0.621,0.233,2.251,1.91,0.382,625,0,97.9],[132,367,189,15,1246,6.74,2.68,0.941,1.035,8.2],{mo:150},
  'Dry weight. Sprouting raises vitamin C and makes iron and zinc easier to absorb.');
F('chickpea','Bengal Gram / Black Chickpea','Kadala','🫘','pulse',30,
  [364,19.3,6,60.7,17.4,11.5,0.1,2.6],[3,40,4,0,0.82,9,0.477,0.212,1.541,1.588,0.535,557,0,95.2],[105,366,115,24,875,6.24,3.43,0.847,2.204,8.2],{mo:200},
  'Dry weight. Kadala curry + puttu is a complete-protein classic.');
F('blackgram','Black Gram (Urad)','Uzhunnu','🫘','pulse',25,
  [341,25.2,1.6,59,18.3,10.8,_,_],[1,_,0,0,_,_,0.273,0.254,1.447,_,0.281,628,0,_],[138,379,267,38,983,7.57,3.35,0.981,1.86,8.2],{mo:150},
  'Fermented in idli and dosa batter, which boosts B-vitamins and digestibility.');
F('toor','Pigeon Pea (Toor dal)','Thuvara parippu','🫘','pulse',30,
  [343,21.7,1.5,62.8,15,10.6,0.01,0.8],[1,_,0,0,_,_,0.643,0.187,2.965,1.266,0.283,456,0,_],[130,367,183,17,1392,5.23,2.76,1.057,1.791,8.2],{mo:150});
F('masoor','Red Lentil','Masoor parippu','🫘','pulse',30,
  [358,24,2.2,63,10.8,8.3,0.1,0.4],[3,30,1.7,0,0.49,5,0.51,0.11,1.5,1.6,0.4,204,0,96.4],[48,294,59,7,578,7.39,3.6,0.75,1.4,8.2],{mo:100});
F('cowpea','Cowpea (red)','Vanpayar','🫘','pulse',30,
  [336,23.5,1.3,60,10.6,12,_,_],[3,30,1.5,0,0.39,5,0.853,0.226,2.075,1.496,0.357,633,0,_],[110,424,184,16,1112,8.27,3.37,0.845,1.528,9],{mo:300},
  'Dry weight. Excellent folate and iron; used in erissery and payar thoran.');
F('rajma','Kidney Beans (Rajma)','Rajma / Rajamma payar','🫘','pulse',30,
  [333,23.6,0.8,60,15.2,11.8,0.17,0.11],[0,0,4.5,0,0.21,19,0.529,0.219,2.06,0.78,0.397,394,0,65.9],[143,407,140,24,1406,8.2,2.79,0.958,1.021,3.2],{mo:200},
  'Must be soaked and boiled thoroughly. Never eat undercooked.');
F('soybean','Soybean','Soya','🫛','pulse',30,
  [446,36.5,19.9,30.2,9.3,8.5,1.33,9.93],[1,13,6,0,0.85,47,0.874,0.87,1.623,0.793,0.377,375,0,115.9],[277,704,280,2,1797,15.7,4.89,1.658,2.517,17.8],{mo:200},
  'The highest-protein plant food, with plant omega-3 too.');
F('horsegram','Horse Gram','Muthira','🫘','pulse',30,
  [321,21.7,0.6,57.2,7.9,11.8,_,_],[_,_,1,0,_,_,0.4,0.2,1.5,_,_,_,0,_],[269,293,_,_,_,8.76,_,_,_,_],{},
  'Traditional Kerala monsoon food. Very rich in iron and calcium.');

/* ================= NUTS & SEEDS ================= */
F('coconut','Coconut (fresh, grated)','Thenga','🥥','nut',30,
  [354,3.3,33.5,15.2,9,47,0,0.37],[0,0,3.3,0,0.24,0.2,0.066,0.02,0.54,0.3,0.054,26,0,12.1],[14,113,32,20,356,2.43,1.1,0.435,1.5,10.1],{},
  'High in saturated fat (MCTs) and good fibre. Use in moderation.');
F('peanut','Groundnut / Peanuts','Kappalandi / Nilakkadala','🥜','nut',30,
  [567,25.8,49.2,16.1,8.5,6.5,0.003,15.56],[0,0,0,0,8.33,0,0.64,0.135,12.07,1.767,0.348,240,0,52.5],[92,376,168,18,705,4.58,3.27,1.144,1.934,7.2],{b7:17,mo:39});
F('almond','Almonds','Badam','🌰','nut',30,
  [579,21.2,49.9,21.6,12.5,4.4,0.003,12.3],[0,1,0,0,25.63,0,0.205,1.138,3.618,0.471,0.137,44,0,52.1],[269,481,270,1,733,3.71,3.12,1.031,2.179,4.1],{b7:4.4});
F('cashew','Cashew Nuts','Kashuvandi / Andiparippu','🌰','nut',30,
  [553,18.2,43.9,30.2,3.3,5.2,0.062,7.78],[0,0,0.5,0,0.9,34.1,0.423,0.058,1.062,0.864,0.417,25,0,61],[37,593,292,12,660,6.68,5.78,2.195,1.655,19.9],{},
  'Kerala (Kollam) is India\'s cashew capital. Rich in copper, zinc and magnesium.');
F('walnut','Walnuts','Akrottu','🌰','nut',30,
  [654,15.2,65.2,13.7,6.7,4.1,9.08,38.09],[1,12,1.3,0,0.7,2.7,0.341,0.15,1.125,0.57,0.537,98,0,39.2],[98,346,158,2,441,2.91,3.09,1.586,3.414,4.9]);
F('sesame','Sesame Seeds','Ellu','🌱','nut',10,
  [573,17.7,49.7,23.4,11.8,4.7,0.376,21.4],[0,5,0,0,0.25,0,0.791,0.247,4.515,0.05,0.79,97,0,25.6],[975,629,351,11,468,14.55,7.75,4.082,2.46,34.4],{},
  'A calcium and iron powerhouse. Black ellu with jaggery (ellunda) is a great snack.');
F('flax','Flaxseed','Cheruchana vithu','🌱','nut',10,
  [534,18.3,42.2,28.9,27.3,7,22.8,5.9],[0,0,0.6,0,0.31,4.3,1.644,0.161,3.08,0.985,0.473,87,0,78.7],[255,642,392,30,813,5.73,4.34,1.22,2.482,25.4],{},
  'Grind before eating; whole seeds pass through undigested. Top vegetarian omega-3.');
F('pumpkinseed','Pumpkin Seeds','Mathanga kuru','🎃','nut',15,
  [559,30.2,49,10.7,6,5.2,0.121,20.7],[1,9,1.9,0,2.18,7.3,0.273,0.153,4.987,0.75,0.143,58,0,63],[46,1233,592,7,809,8.82,7.81,1.343,4.543,9.4]);
F('chia','Chia Seeds','Chia','🌱','nut',10,
  [486,16.5,30.7,42.1,34.4,5.8,17.8,5.8],[3,_,1.6,0,0.5,_,0.62,0.17,8.83,_,_,49,0,_],[631,860,335,16,407,7.72,4.58,0.924,2.723,55.2]);
F('sunflowerseed','Sunflower Seeds','Sooryakanthi vithu','🌻','nut',15,
  [584,20.8,51.5,20,8.6,4.7,0.074,23.05],[3,30,1.4,0,35.17,0,1.48,0.355,8.335,1.13,1.345,227,0,55.1],[78,660,325,9,645,5.25,5,1.8,1.95,53],{b7:7.8});
F('raisins','Raisins (golden / black)','Unakka munthiri','🍇','nut',20,
  [299,3.1,0.5,79.2,3.7,15.4,0.006,0.03],[0,0,2.3,0,0.12,3.5,0.106,0.125,0.766,0.095,0.174,5,0,11.1],[50,101,32,26,749,1.88,0.22,0.318,0.299,0.6]);

/* ================= MILK, DAIRY & EGGS ================= */
F('milk','Cow\'s Milk (whole)','Pasuvin paal','🥛','dairy',200,
  [61,3.2,3.3,4.8,0,88.1,0.075,0.12],[46,7,0,0.1,0.07,0.3,0.046,0.169,0.089,0.373,0.036,5,0.45,14.3],[113,84,10,43,132,0.03,0.37,0.025,0.004,3.7],{iodine:15,cl:100,mo:9});
F('buffalomilk','Buffalo Milk','Erumappaal','🥛','dairy',200,
  [97,3.8,6.9,5.2,0,81.1,0.08,0.15],[53,_,2.3,0.1,0.11,0.3,0.052,0.135,0.091,0.192,0.023,6,0.36,_],[169,117,31,52,178,0.12,0.22,0.046,0.018,1],{iodine:15});
F('curd','Curd / Yogurt','Thairu','🥣','dairy',100,
  [61,3.5,3.3,4.7,0,88,0.03,0.07],[27,5,0.5,0.1,0.06,0.2,0.029,0.142,0.075,0.389,0.032,7,0.37,15.2],[121,95,12,46,155,0.05,0.59,0.009,0.004,2.2],{iodine:15,mo:11,cl:100},
  'Probiotic. Good bacteria support gut health and immunity.');
F('buttermilk','Buttermilk (salted)','Moru / Sambharam','🥛','dairy',200,
  [40,3.3,0.9,4.8,0,90.1,_,_],[14,_,1,0,0.05,0.1,0.034,0.154,0.058,0.275,0.034,5,0.22,_],[116,89,11,105,151,0.05,0.42,0.011,0.002,2],{iodine:10,cl:170});
F('paneer','Paneer (cottage cheese)','Paneer','🧀','dairy',50,
  [265,18.3,20.8,1.2,0,57,0.2,0.5],[180,_,0,0.2,0.4,1,0.03,0.25,0.1,0.3,0.06,10,0.8,15],[420,280,25,22,100,0.2,2.7,0.03,0.01,10],{iodine:20});
F('egg','Hen Egg (whole)','Kozhimutta','🥚','dairy',50,
  [143,12.6,9.5,0.7,0,76.2,0.07,1.6],[160,0,0,2,1.05,0.3,0.04,0.457,0.075,1.533,0.17,47,0.89,293.8],[56,198,12,142,138,1.75,1.29,0.072,0.028,30.7],{b7:20,iodine:50,mo:18,cl:180},
  'One of the most complete foods: top-quality protein, choline, B12, vitamin D. 1 egg ≈ 50 g.');
F('duckegg','Duck Egg','Thaaravu mutta','🥚','dairy',70,
  [185,12.8,13.8,1.5,0,70.8,0.12,1.2],[194,0,0,1.7,1.34,0.4,0.156,0.404,0.2,1.862,0.25,80,5.4,263],[64,220,17,146,222,3.85,1.41,0.062,0.038,36.4],{iodine:50},
  'Popular in Kuttanad. Far more vitamin B12 and iron than a hen egg.');

/* ================= FISH & SEAFOOD ================= */
F('sardine','Oil Sardine','Mathi / Chaala','🐟','fish',100,
  [169,21,9.5,0,0,68,2.5,0.15],[30,0,0,4.8,2,2,0.03,0.23,6.5,0.64,0.3,10,8.9,75],[90,300,35,100,340,2.5,1.3,0.15,0.05,40],{iodine:35,b7:5},
  'Kerala\'s superstar fish: cheap, rich in omega-3, B12 and vitamin D. Eating the soft bones adds much more calcium.');
F('mackerel','Indian Mackerel','Ayala','🐟','fish',100,
  [150,19.5,7.5,0,0,71,1.6,0.15],[40,0,0.4,12,1.5,5,0.15,0.3,8.5,0.8,0.4,2,8.7,65],[20,220,60,90,320,1.6,0.6,0.08,0.02,44],{iodine:40,b7:5},
  'One of the best food sources of vitamin D and omega-3.');
F('tuna','Tuna','Choora','🐟','fish',100,
  [109,24.4,0.5,0,0,71,0.24,0.01],[18,0,0,1.7,0.5,0.1,0.43,0.115,18.4,1.05,0.933,2,2.08,65],[4,278,35,45,441,0.77,0.37,0.04,0.01,90.6],{iodine:15},
  'Lean, very high protein, niacin and selenium.');
F('seer','Seer Fish / King Fish','Neymeen / Ayakkoora','🐟','fish',100,
  [105,20.3,2,0,0,75.9,0.32,0.05],[75,0,1.6,6,_,_,0.11,0.49,8.4,_,0.44,9,15,_],[32,248,32,158,435,2.28,0.6,_,_,36.5],{iodine:30});
F('pomfret','Pomfret','Avoli','🐠','fish',100,
  [120,19.5,4.5,0,0,75,0.6,0.1],[20,0,0,_,_,_,0.1,0.15,4,_,0.3,_,1.5,_],[50,230,_,80,300,0.8,0.5,_,_,35],{iodine:30});
F('anchovy','Anchovy','Netholi / Kozhuva','🐟','fish',100,
  [131,20.4,4.8,0,0,73.4,1.45,0.1],[15,0,0,1.7,0.57,0.1,0.055,0.256,14.02,0.645,0.143,9,0.62,65],[147,174,41,104,383,3.25,1.72,0.21,0.07,36.5],{iodine:30},
  'Eaten whole with bones, so calcium is even higher than shown.');
F('karimeen','Pearl Spot','Karimeen','🐠','fish',100,
  [110,19.5,3.2,0,0,76,0.5,0.1],[20,0,0,_,_,_,0.05,0.1,3,_,_,_,2,_],[120,200,_,60,300,1.2,_,_,_,30],{},
  'Kerala\'s state fish. Partial data.');
F('prawns','Prawns / Shrimp','Chemmeen','🦐','fish',100,
  [85,20.1,0.5,0,0,78.5,0.3,0.02],[0,0,0,0,1.1,0,0.02,0.015,2.59,0.3,0.1,19,1.11,80.9],[64,214,22,119,264,0.21,1.34,0.264,0.03,38],{iodine:35});
F('crab','Crab','Njandu','🦀','fish',100,
  [87,18.1,1.1,0,0,79,0.32,0.02],[2,0,3,0,_,_,0.08,0.04,2.7,0.35,0.15,44,9,_],[89,229,34,293,329,0.74,3.54,0.669,0.03,37.4],{iodine:30});
F('mussels','Mussels','Kallumakkaya / Kadukka','🦪','fish',100,
  [86,11.9,2.2,3.7,0,80.6,0.48,0.02],[48,0,8,0,0.55,0.1,0.16,0.21,1.6,0.5,0.05,42,12,65],[26,197,34,286,320,3.95,1.6,0.094,3.4,44.8],{iodine:140},
  'Malabar speciality. Packed with B12, iron, selenium and iodine.');
F('squid','Squid','Koonthal','🦑','fish',100,
  [92,15.6,1.4,3.1,0,78.6,0.49,0.01],[10,0,4.7,0,1.2,0,0.02,0.412,2.175,0.5,0.056,5,1.3,65],[32,221,33,44,246,0.68,1.53,1.891,0.035,44.8],{iodine:20});

/* ================= MEAT & POULTRY ================= */
F('chicken','Chicken (breast, skinless)','Kozhi irachi','🍗','meat',100,
  [120,22.5,2.6,0,0,74.8,0.03,0.4],[9,0,0,0.1,0.56,0,0.094,0.177,9.6,1.5,0.811,9,0.21,82],[5,213,28,45,334,0.37,0.68,0.037,0.011,22.8]);
F('mutton','Mutton / Goat Meat','Aattirachi','🍖','meat',100,
  [109,20.6,2.3,0,0,75.8,0.02,0.1],[0,0,0,_,_,_,0.11,0.49,3.75,_,_,5,1.13,_],[13,180,_,82,385,2.83,4,0.26,0.04,8.8]);
F('beef','Beef (lean)','Beef / Pothirachi','🥩','meat',100,
  [143,21,6,0,0,72,0.05,0.2],[0,0,0,0.1,0.2,1.2,0.07,0.16,5.2,0.6,0.5,6,2.5,75],[11,200,21,58,330,2.2,4.7,0.08,0.01,20],{b7:4.5,mo:9,cr:2.5},
  'Rich in easily absorbed (heme) iron, zinc and B12. Choose lean cuts.');
F('chickenliver','Chicken Liver','Kozhi karal','🍖','meat',50,
  [119,16.9,4.8,0.7,0,76.5,0.03,0.6],[3296,_,17.9,0,0.7,_,0.305,1.778,9.728,6.233,0.853,588,16.58,194.4],[8,297,19,71,230,8.99,2.67,0.492,0.255,54.6],{b7:60,mo:110},
  'Extremely nutrient-dense. Limit to once a week (very high vitamin A); avoid in pregnancy.');

/* ================= OILS & FATS ================= */
F('coconutoil','Coconut Oil','Velichenna','🥥','oil',10,
  [892,0,99.1,0,0,0,0,1.8],[0,0,0,0,0.11,0.6,0,0,0,0,0,0,0,0.3],[1,0,0,0,0,0.05,0.02,0,0,0],{},
  'Mostly saturated fat. ICMR suggests mixing oils and keeping total visible fat about 20–30 g a day.');
F('gingellyoil','Gingelly (Sesame) Oil','Nallenna','🫗','oil',10,
  [884,0,100,0,0,0,0.3,41.3],[0,0,0,0,1.4,13.6,0,0,0,0,0,0,0,0.2],[0,0,0,0,0,0,0,0,0,0]);
F('groundnutoil','Groundnut Oil','Kappalandi enna','🫗','oil',10,
  [884,0,100,0,0,0,0,32],[0,0,0,0,15.69,0.7,0,0,0,0,0,0,0,0],[0,0,0,0,0,0.03,0.01,0,0,0]);
F('mustardoil','Mustard Oil','Kaduku enna','🫗','oil',10,
  [884,0,100,0,0,0,5.9,15.3],[0,0,0,0,_,_,0,0,0,0,0,0,0,_],[0,0,0,0,0,0,0,0,0,0],{},
  'Good omega-3 : omega-6 balance among Indian oils.');
F('sunfloweroil','Sunflower Oil','Sunflower oil','🌻','oil',10,
  [884,0,100,0,0,0,0.2,65.7],[0,0,0,0,41.08,5.4,0,0,0,0,0,0,0,0.2],[0,0,0,0,0,0,0,0,0,0]);
F('ricebranoil','Rice Bran Oil','Rice bran oil','🫗','oil',10,
  [884,0,100,0,0,0,1.6,33.4],[0,0,0,0,32.3,24.7,0,0,0,0,0,0,0,_],[0,0,0,0,0,0,0,0,0,0]);
F('ghee','Ghee','Neyy','🧈','oil',10,
  [876,0.3,99.5,0,0,0.2,0.6,2.2],[824,193,0,1.5,2.8,8.6,0.001,0.005,0.003,0.01,0.001,0,0.01,22.3],[4,3,0,2,5,0,0.01,0,0,0]);

/* ================= SPICES & CONDIMENTS ================= */
F('turmeric','Turmeric (powder / fresh)','Manjal / Manjal podi','🫚','spice',2,
  [312,9.7,3.3,67.1,22.7,12.9,_,_],[0,0,0.7,0,4.43,13.4,0.058,0.15,1.35,0.542,0.107,20,0,49.2],[168,299,208,27,2080,55,4.5,1.3,19.8,6.2],{},
  'Curcumin is anti-inflammatory. Black pepper increases its absorption greatly.');
F('pepper','Black Pepper','Kurumulaku','⚫','spice',2,
  [251,10.4,3.3,64,25.3,12.5,0.15,0.6],[27,310,0,0,1.04,163.7,0.108,0.18,1.143,1.399,0.291,17,0,11.3],[443,158,171,20,1329,9.71,1.19,1.33,12.75,4.9],{},
  'Kerala\'s "black gold".');
F('cumin','Cumin Seeds','Jeerakam','🌾','spice',2,
  [375,17.8,22.3,44.2,10.5,8.1,0.18,3.28],[64,762,7.7,0,3.33,5.4,0.628,0.327,4.579,_,0.435,10,0,24.7],[931,499,366,168,1788,66.4,4.8,0.867,3.33,5.2]);
F('corianderseed','Coriander Seeds','Malli','🟤','spice',5,
  [298,12.4,17.8,55,41.9,8.9,_,_],[0,0,21,0,_,_,0.239,0.29,2.13,_,_,_,0,_],[709,409,330,35,1267,16.3,4.7,0.975,1.9,26.2]);
F('methiseed','Fenugreek Seeds','Uluva','🟡','spice',5,
  [323,23,6.4,58.4,24.6,8.8,_,_],[3,_,3,0,_,_,0.322,0.366,1.64,_,0.6,57,0,_],[176,296,191,67,770,33.5,2.5,1.11,1.228,6.3],{},
  'Soluble fibre helps blood-sugar control (soak overnight).');
F('cardamom','Cardamom','Elakkaya','🫛','spice',1,
  [311,10.8,6.7,68.5,28,8.3,_,_],[0,0,21,0,_,_,0.198,0.182,1.102,_,0.23,_,0,_],[383,178,229,18,1119,13.97,7.47,0.383,28,_]);
F('cloves','Cloves','Grampu','🌸','spice',1,
  [274,6,13,65.5,33.9,9.9,_,_],[8,_,0.2,0,8.82,141.8,0.158,0.22,1.56,0.509,0.391,25,0,37.4],[632,104,259,277,1020,11.83,2.32,0.369,60.1,7.2]);
F('cinnamon','Cinnamon','Karuvapatta','🪵','spice',2,
  [247,4,1.2,80.6,53.1,10.6,_,_],[15,112,3.8,0,2.32,31.2,0.022,0.041,1.332,0.358,0.158,6,0,11],[1002,64,60,10,431,8.32,1.83,0.339,17.47,3.1]);
F('tamarind','Tamarind','Valanpuli','🫛','spice',10,
  [239,2.8,0.6,62.5,5.1,31.4,_,_],[2,18,3.5,0,0.1,2.8,0.428,0.152,1.938,0.143,0.066,14,0,8.6],[74,113,92,28,628,2.8,0.1,0.086,_,1.3]);
F('garlic','Garlic','Veluthulli','🧄','spice',5,
  [149,6.4,0.5,33.1,2.1,58.6,0.02,0.23],[0,5,31.2,0,0.08,1.7,0.2,0.11,0.7,0.596,1.235,3,0,23.2],[181,153,25,17,401,1.7,1.16,0.299,1.672,14.2],{cr:60},
  'Allicin supports heart health. Crush and wait 10 minutes before cooking.');
F('ginger','Ginger','Inji','🫚','spice',5,
  [80,1.8,0.8,17.8,2,78.9,0.034,0.12],[0,0,5,0,0.26,0.1,0.025,0.034,0.75,0.203,0.16,11,0,28.8],[16,34,43,13,415,0.6,0.34,0.226,0.229,0.7]);
F('salt','Iodised Salt','Uppu','🧂','spice',3,
  [0,0,0,0,0,0.2,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0],[24,0,1,38758,8,0.33,0.1,0.03,0.1,0.1],{cl:59700,iodine:1500},
  'Limit to 5 g a day. Iodised salt is India\'s main iodine source.');

/* ================= SWEETENERS & DRINKS ================= */
F('jaggery','Jaggery','Sharkara / Vellam','🟫','other',20,
  [383,0.4,0.1,95,0,3.9,_,_],[_,_,0,0,_,_,0.02,0.06,0.5,_,_,_,0,_],[80,40,70,30,450,2.6,_,_,_,_],{},
  'Slightly more minerals than sugar but still a sugar. Use sparingly.');
F('honey','Honey','Then','🍯','other',15,
  [304,0.3,0,82.4,0.2,17.1,0,0],[0,0,0.5,0,0,0,0,0.038,0.121,0.068,0.024,2,0,2.2],[6,4,2,4,52,0.42,0.22,0.036,0.08,0.8]);
F('tendercoconut','Tender Coconut Water','Karikku vellam','🥥','other',250,
  [19,0.7,0.2,3.7,1.1,95,0,0],[0,0,2.4,0,0,0,0.03,0.057,0.08,0.043,0.032,3,0,1.1],[24,20,25,105,250,0.29,0.1,0.04,0.142,1],{cl:118},
  'Nature\'s electrolyte drink, rich in potassium.');
F('tea','Tea (brewed, no milk)','Kattan chaya','☕','other',150,
  [1,0,0,0.3,0,99.7,0,0],[0,0,0,0,0,0,0,0.014,0,0.011,0,5,0,0.4],[0,1,3,3,37,0.02,0.02,0.01,0.22,0],{f:373},
  'Tannins block iron absorption. Drink tea at least 1 hour away from meals.');

/* ================= EXTRAS (for healthy versions of favourite foods) ================= */
F('cocoa','Cocoa Powder (unsweetened)','Cocoa','🍫','other',5,
  [228,19.6,13.7,57.9,37,3,0.01,0.4],[0,0,0,0,0.1,2.5,0.078,0.241,2.185,0.254,0.118,32,0,12],[128,734,499,21,1524,13.86,6.81,3.788,3.837,14.3],{},
  'Pure cocoa is rich in iron, magnesium and copper. Chocolate bars are mostly sugar.');
F('cheese','Cheese (cheddar)','Cheese','🧀','dairy',20,
  [403,24.9,33.1,1.3,0,36.8,0.37,0.6],[265,85,0,0.6,0.29,2.8,0.027,0.375,0.08,0.41,0.074,18,0.83,16.5],[721,512,28,621,98,0.68,3.11,0.031,0.01,13.9],{iodine:30},
  'Very rich in calcium but also salty. A little goes a long way.');
F('wwbread','Whole-Wheat Bread','Gothambu bread','🍞','cereal',60,
  [247,13,3.4,41.3,6,38.7,0.08,1.2],[0,3,0,0,0.3,7.8,0.39,0.17,4.4,0.6,0.21,42,0,27],[110,212,75,450,250,2.5,1.8,0.23,2,25]);
F('semiya','Wheat Vermicelli / Pasta','Semiya','🍝','cereal',50,
  [371,13,1.5,74.7,3.2,9.9,0.02,0.6],[0,0,0,0,0.1,0.1,0.09,0.06,1.7,0.43,0.14,18,0,15],[21,189,53,6,223,1.3,1.4,0.29,0.92,30]);

/* ================= MORE KERALA FOODS (added v3) =================
   Values per 100 g from IFCT 2017 / Nutritive Value of Indian Foods (NIN)
   and USDA FoodData Central. "_" = no reliable data.               */

/* --- Leafy greens --- */
F('greenamaranth','Green Amaranth','Pacha cheera','🥬','leafy',100,
  [43,4,0.5,6.1,2,85.7,_,_],[460,5520,99,0,_,_,0.03,0.3,1.2,_,_,_,0,_],[397,83,_,_,_,3.5,_,_,_,_],{},
  'Everyday Kerala cheera: rich in calcium, vitamin A and vitamin C.');
F('tulsi','Holy Basil (Tulsi)','Thulasi','🌿','leafy',5,
  [23,3.2,0.6,2.7,1.6,92.1,_,_],[264,3142,18,0,0.8,414.8,0.034,0.076,0.902,0.209,0.155,68,0,11.4],[177,56,64,4,295,3.17,0.81,0.385,1.148,0.3],{},
  'Used in small amounts (tea, kashayam), so it adds flavour more than nutrients. Values from basil, a close relative.');
F('pumpkinleaf','Pumpkin Leaves','Mathan ila','🍃','leafy',50,
  [19,3.2,0.4,2.3,_,92.9,_,_],[97,1156,11,0,_,108,0.094,0.128,0.92,0.042,0.207,36,0,_],[39,104,38,11,436,2.22,0.2,0.133,0.355,0.9],{},
  'Tender leaves make a good thoran. Free from your own pumpkin plant!');
F('cowpealeaf','Cowpea (Payar) Leaves','Payar ila','🍃','leafy',50,
  [29,4.1,0.3,4.8,_,89.8,_,_],[_,_,36,0,_,_,0.35,0.175,1.1,0.133,0.177,101,0,_],[63,9,43,7,455,1.92,0.29,0.133,_,_],{},
  'Tender payar leaves are a good source of folate and vitamin C.');
F('chekkurmanis','Chekkurmanis (Multivitamin Cheera)','Chekkurmanis / Madhura cheera','🌿','leafy',50,
  [103,6.8,3.2,11.6,1.4,73.6,_,_],[475,5700,247,0,_,_,0.48,0.32,2.6,_,_,_,0,_],[570,200,_,_,_,_,_,_,_,_],{},
  'Very rich in vitamin C, vitamin A and calcium. Eat it cooked in normal amounts. Never drink large amounts of the raw juice: that has caused serious lung damage.');
F('ponnankanni','Ponnankanni Cheera','Ponnankanni','🌿','leafy',50,
  [73,5,0.7,11.6,2.8,77.4,_,_],[161,1926,17,0,_,_,0.02,0.14,1.2,_,_,_,0,_],[510,60,_,_,_,_,_,_,_,_],{},
  'Traditional thoran green, high in calcium.');
F('kudangal','Indian Pennywort (Kudangal / Brahmi)','Kudangal / Muthil','🌿','leafy',30,
  [37,2.1,0.6,6,1.7,89.3,_,_],[221,2649,48,0,_,_,0.09,0.19,0.1,_,_,_,0,_],[170,30,_,_,_,_,_,_,_,_],{},
  'Used in thoran, chammanthi and kanji. A good source of vitamin A and vitamin C.');

/* --- Vegetables --- */
F('bananastem','Banana Stem','Vazhapindi','🎋','veg',100,
  [42,0.5,0.1,9.7,0.7,88.3,_,_],[_,_,7,0,_,_,0.02,0.01,0.2,_,_,_,0,_],[10,10,_,_,_,1.1,_,_,_,_],{},
  'Very low in calories, high in water and filling: a great weight-friendly thoran. Not a rich source of vitamins or minerals, so eat it alongside greens and dal.');
F('rawjackfruit','Raw Jackfruit','Idichakka / Pacha chakka','🍈','veg',100,
  [51,2.6,0.3,9.4,2.8,84,_,_],[_,_,14,0,_,_,0.05,0.05,0.4,_,_,_,0,_],[50,97,_,_,_,1.7,_,_,_,_],{},
  'Tender jackfruit (idichakka thoran) is high in fibre and a good rice replacement for blood-sugar control.');
F('rawpapaya','Raw Papaya','Pacha kappalanga / Omakka','🍈','veg',100,
  [27,0.7,0.2,5.7,0.9,92.1,_,_],[_,_,12,0,_,_,0.02,0.04,0.3,_,_,_,0,_],[28,40,_,_,_,0.9,_,_,_,_],{},
  'Light, cheap and easy to grow. Pregnant women should avoid large amounts of raw (green) papaya.');
F('ridgegourd','Ridge Gourd','Peechinga','🥒','veg',100,
  [20,1.2,0.2,4.4,1.1,93.9,_,_],[25,300,12,0,_,_,0.05,0.06,0.4,0.218,0.043,7,0,_],[20,32,14,3,139,0.36,0.07,0.035,0.092,0.2]);
F('clusterbeans','Cluster Beans','Kothavara','🫛','veg',100,
  [47,3.2,0.4,7,4.5,82.5,_,_],[17,198,49,0,_,_,0.09,0.03,0.6,_,_,144,0,_],[130,57,_,_,_,1.1,_,_,_,_],{},
  'High in fibre and folate; one of the more protein-rich vegetables.');
F('amara','Flat Beans (Amara)','Amara payar / Avara','🫛','veg',100,
  [48,3.8,0.7,6.7,1.8,86.1,_,_],[16,187,12,0,_,_,0.1,0.06,0.7,_,_,_,0,_],[210,68,_,_,_,1.7,_,_,_,_],{},
  'Kerala\'s backyard bean: good calcium for a vegetable.');
F('chowchow','Chow Chow (Chayote)','Chow chow / Seemakathiri','🥒','veg',100,
  [19,0.8,0.1,4.5,1.7,94.2,_,_],[0,0,7.7,0,0.12,4.1,0.025,0.029,0.47,0.249,0.076,93,0,9.2],[17,18,12,2,125,0.34,0.74,0.123,0.189,0.2],{},
  'Mild and watery; good folate. Works in sambar, avial and thoran.');
F('breadfruit','Breadfruit','Kadachakka / Sheemachakka','🍈','veg',100,
  [103,1.1,0.2,27.1,4.9,70.7,_,_],[0,0,29,0,0.1,0.5,0.11,0.03,0.9,0.457,0.1,14,0,9.8],[17,30,25,2,490,0.54,0.12,0.084,0.06,0.6],{},
  'Starchy like a tuber, with good fibre, potassium and vitamin C. Count it as a carbohydrate food.');

/* --- Roots & tubers --- */
F('koorkka','Chinese Potato','Koorkka','🥔','tuber',100,
  [91,1.3,0.2,21,1,76,_,_],[_,_,_,0,_,_,_,_,_,_,_,_,0,_],[29,39,_,_,_,_,_,_,_,_],{},
  'Seasonal Kerala favourite (koorkka mezhukkupuratti). Only partial data available.');
F('purpleyam','Purple Yam','Kachil','🍠','tuber',100,
  [118,1.5,0.2,27.9,4.1,69.6,_,_],[7,83,17.1,0,0.35,2.3,0.112,0.032,0.552,0.314,0.293,23,0,16.5],[17,55,21,9,816,0.54,0.24,0.178,0.397,0.7],{},
  'Rich in potassium and fibre; purple types also carry antioxidant pigments. Values for yam (Dioscorea).');
F('arrowroot','Arrowroot Powder','Koova podi','🥣','tuber',10,
  [357,0.3,0.1,88.2,3.4,11.4,_,_],[0,0,0,0,0,0,0,0,0,0.13,0,7,0,0],[40,5,3,2,11,0.33,0.07,0.04,0.47,0.7],{},
  'Easy to digest (koova kurukku for children and the sick), but it is almost pure starch with very little protein or vitamins. Cook it in milk.');

/* --- Fruits --- */
F('redbanana','Red Banana','Chenkadali','🍌','fruit',100,
  [98,1.3,0.3,22.6,2,74,_,_],[_,_,12,0,_,_,0.04,0.06,0.6,_,_,_,0,_],[8,25,_,_,_,0.4,_,_,_,_],{},
  'Values are approximate. Like other bananas it gives potassium and quick energy.');
F('rambutan','Rambutan','Rambutan','🍒','fruit',100,
  [68,0.9,0.2,16.5,0.9,82,_,_],[_,_,40,0,_,_,0.01,0.02,1.35,_,0.02,8,0,_],[22,9,7,11,42,0.35,0.08,0.07,0.34,_],{},
  'Kerala-grown seasonal fruit; a good source of vitamin C.');
F('mangosteen','Mangosteen','Mangosteen','🍇','fruit',100,
  [73,0.4,0.6,17.9,1.8,80.9,_,_],[2,_,2.9,0,_,_,0.054,0.054,0.286,0.032,0.018,31,0,_],[12,8,13,7,48,0.3,0.21,0.069,0.102,_]);
F('waterapple','Water Apple','Chambakka','🍎','fruit',100,
  [25,0.6,0.3,5.7,_,93,_,_],[17,_,22.3,0,_,_,0.02,0.03,0.8,_,_,_,0,_],[29,8,5,0,123,0.07,0.06,0.016,0.029,_],{},
  'Juicy and low in calories; decent vitamin C.');
F('starfruit','Star Fruit','Chathurappuli / Carambola','⭐','fruit',100,
  [31,1,0.3,6.7,2.8,91.4,_,_],[3,25,34.4,0,0.15,0,0.014,0.016,0.367,0.391,0.017,12,0,7.6],[3,12,10,2,133,0.08,0.12,0.137,0.037,0],{},
  'Good vitamin C. Anyone with kidney disease must NOT eat star fruit: it contains a toxin the kidneys cannot clear.');
F('avocado','Avocado (Butter Fruit)','Butter fruit','🥑','fruit',100,
  [160,2,14.7,8.5,6.7,73.2,0.111,1.674],[7,62,10,0,2.07,21,0.067,0.13,1.738,1.389,0.257,81,0,14.2],[12,52,29,7,485,0.55,0.64,0.19,0.142,0.4],{},
  'Grown in Wayanad and Idukki. Healthy fats, fibre, folate and potassium.');
F('cashewapple','Cashew Apple','Kasumanga / Parankimavu','🍎','fruit',100,
  [51,0.2,0.1,12.3,0.9,86.3,_,_],[_,_,180,0,_,_,0.02,0.05,0.4,_,_,_,0,_],[10,10,_,_,_,0.2,_,_,_,_],{},
  'Seasonal and usually wasted, yet it has several times the vitamin C of an orange.');

/* --- Cereals --- */
F('maize','Maize (dry whole corn)','Cholam','🌽','cereal',50,
  [365,9.4,4.7,74.3,7.3,10.4,0.065,2.097],[11,97,0,0,0.49,0.3,0.385,0.201,3.627,0.424,0.622,19,0,_],[7,210,127,35,287,2.71,2.21,0.314,0.485,15.5],{},
  'Whole-grain cereal with good fibre and magnesium. Maize protein lacks lysine, so pair it with dal or milk.');
F('popcorn','Popcorn (plain)','Popcorn / Cholam pori','🍿','cereal',20,
  [387,12.9,4.5,77.8,14.5,3.3,_,_],[10,_,0,0,0.29,_,0.106,0.087,2.31,0.5,0.157,31,0,_],[7,358,144,8,329,3.19,3.08,0.267,1.1,6.6],{},
  'Plain popcorn is a whole-grain, high-fibre snack. Avoid butter-and-salt or caramel versions.');
F('brokenwheat','Broken Wheat (Dalia)','Nurukku gothambu','🌾','cereal',50,
  [342,12.3,1.3,75.9,12.5,9,0.026,0.536],[0,5,0,0,0.06,1.9,0.232,0.115,5.114,1.045,0.342,27,0,28.1],[35,300,164,17,410,2.46,1.93,0.335,3.048,2.3],{},
  'Whole wheat, just cracked: more fibre and minerals than rava or maida. Great for kanji, upma and payasam.');
F('wheat','Whole Wheat Grain','Gothambu','🌾','cereal',50,
  [327,12.6,1.5,71.2,12.2,13.1,0.027,0.582],[0,5,0,0,1.01,1.9,0.383,0.115,5.464,0.954,0.3,38,0,31.2],[29,288,126,2,363,3.19,2.65,0.434,3.985,_],{},
  'Whole wheat (gothambu kanji / payasam). Same goodness as atta.');
F('pori','Puffed Rice','Pori / Malar','🍚','cereal',20,
  [325,7.5,0.1,73.6,_,14.7,_,_],[_,_,0,0,_,_,0.21,0.01,4.1,_,_,_,0,_],[23,150,_,_,_,_,_,_,_,_],{},
  'Light snack, but mostly starch. Mix with peanuts and roasted gram for protein.');

/* --- Pulses --- */
F('chanadal','Bengal Gram Dal (split)','Kadala parippu','🫘','pulse',30,
  [360,20.8,5.6,59.8,11,9.9,_,_],[_,_,1,0,_,_,0.48,0.18,2.4,_,_,_,0,_],[56,331,_,_,_,5.3,_,_,_,_],{},
  'Dry weight. Used in vada, payasam and tempering; a good protein and iron source.');
F('moongdal','Green Gram Dal (split, yellow)','Cherupayar parippu','🫘','pulse',30,
  [348,24.5,1.2,59.9,8.2,10.1,_,_],[4,49,0,0,_,_,0.47,0.27,2.4,_,_,140,0,_],[75,405,_,_,_,3.9,_,_,_,_],{},
  'Dry weight. The easiest dal to digest: good for children, the elderly and the sick (parippu kanji).');
F('kabuli','White Chickpeas (Kabuli chana)','Vella kadala','🫘','pulse',30,
  [378,20.5,6,63,12.2,7.7,0.101,2.6],[3,40,4,0,0.82,9,0.477,0.212,1.541,1.588,0.535,557,0,95.2],[57,252,79,24,718,4.31,2.76,0.656,2.204,8.2],{},
  'Dry weight. Very rich in folate.');
F('driedpeas','Dried Peas','Pattani / Vella pattani','🫛','pulse',30,
  [341,24.6,1.2,60.4,25.5,11.3,_,_],[7,89,1.8,0,0.09,15.9,0.726,0.215,2.889,1.758,0.174,274,0,95],[55,366,115,15,981,4.43,3.01,0.989,1.391,1.6],{},
  'Dry weight. Very high in fibre, protein and folate (pattani curry, chaat).');

/* --- Coconut, fish, meat, eggs --- */
F('coconutmilk','Coconut Milk (fresh)','Thenga paal','🥥','nut',50,
  [230,2.3,23.8,5.5,2.2,67.6,0,0.261],[0,0,2.8,0,0.15,0.1,0.026,0,0.76,0.183,0.033,16,0,8.5],[16,100,37,15,263,1.64,0.67,0.266,0.916,6.2],{},
  'Gives taste, energy and some iron and manganese, but it is mostly saturated fat. Use thin milk generously, thick milk sparingly.');
F('clams','Clams','Kakka / Erunthu','🐚','fish',60,
  [86,14.7,1,3.6,0,79,0.198,0.071],[90,_,0,_,_,_,0.08,0.213,1.765,0.36,0.06,16,11.28,65],[39,198,19,601,46,1.62,1.37,0.344,_,24.3],{},
  'Backwater kakka is one of the richest vitamin B12 foods. Always cook well.');
F('tilapia','Tilapia','Thilopia','🐟','fish',100,
  [96,20.1,1.7,0,0,78.1,0.13,0.3],[0,0,0,3.1,0.4,1.4,0.041,0.063,3.903,0.487,0.162,24,1.58,42.5],[10,170,27,52,302,0.56,0.33,0.06,0.04,41.8],{},
  'Cheap, lean protein with selenium and vitamin D; lower in omega-3 than sardine or mackerel.');
F('duck','Duck Meat','Tharavu irachi','🦆','meat',100,
  [132,18.3,6,0,0,73.8,_,_],[24,0,5.8,0.1,0.7,_,0.36,0.45,5.3,1.5,0.34,25,0.4,53.6],[11,203,19,74,271,2.4,1.9,0.253,0.019,13.9],{},
  'Kuttanad favourite. Skinless duck meat is rich in iron and B vitamins; the skin is very fatty.');
F('pork','Pork (lean)','Panni irachi','🥩','meat',100,
  [143,21.2,5.7,0,0,72.7,_,_],[2,0,0.6,0.5,0.2,0,0.877,0.232,5.35,0.7,0.6,1,0.5,70],[18,220,25,50,380,0.8,2,0.07,0.01,33],{},
  'The richest meat source of vitamin B1 (thiamine). Choose lean cuts and cook thoroughly.');
F('quailegg','Quail Egg','Kaada mutta','🥚','dairy',30,
  [158,13.1,11.1,0.4,0,74.4,_,_],[156,0,0,1.4,1.08,0.3,0.13,0.79,0.15,1.761,0.15,66,1.58,263],[64,226,13,141,132,3.65,1.47,0.062,0.038,32],{},
  'Like hen eggs but richer in iron and vitamin B2 per gram. 5 quail eggs ≈ 1 hen egg.');

/* --- Spices --- */
F('mustard','Mustard Seeds','Kaduku','⚫','spice',3,
  [508,26.1,36.2,28.1,12.2,5.3,_,_],[2,18,7.1,0,5.07,5.4,0.805,0.261,4.733,0.81,0.397,162,0,122.7],[266,828,370,13,738,9.21,6.08,0.645,2.448,208.1],{},
  'Used in tiny amounts for tempering, but very rich in selenium.');
F('redchilli','Red Chilli (dry / powder)','Unakka mulaku / Mulaku podi','🌶️','spice',3,
  [318,12,17.3,56.6,27.2,8.1,_,_],[2081,21840,76.4,0,29.83,80.3,0.328,0.919,8.701,_,2.45,106,0,51.5],[148,293,152,30,2014,7.8,2.48,0.373,2,8.8],{},
  'Gives colour (β-carotene) to Kerala curries. Too much can upset the stomach.');
F('fennel','Fennel Seeds','Perumjeerakam','🌱','spice',3,
  [345,15.8,14.9,52.3,39.8,8.8,_,_],[7,_,21,0,_,_,0.408,0.353,6.05,_,0.47,_,0,_],[1196,487,385,88,1694,18.54,3.7,1.067,6.533,_],{},
  'Aids digestion after meals. High in calcium and iron, though used in small amounts.');

/* --- Sweeteners & snacks --- */
F('sugar','Sugar (white)','Panchasara','🍬','other',10,
  [387,0,0,100,0,0,0,0],[0,0,0,0,0,0,0,0.019,0,0,0,0,0,0],[1,0,0,1,2,0.05,0.01,0.007,0.004,0.6],{},
  'Empty calories: energy only, no vitamins or minerals. WHO advises under 25 g (5 tsp) of added sugar a day. In this app, use stevia powder instead: a pinch sweetens like a spoon of sugar.');
F('bananachips','Banana Chips (fried)','Kaya varuthathu / Upperi','🍌','other',30,
  [519,2.3,33.6,58.4,7.7,4.3,_,_],[4,46,6.3,0,0.25,_,0.085,0.017,0.71,_,0.26,14,0,_],[18,56,76,6,536,1.25,0.75,0.21,1.5,1.5],{},
  'Deep-fried, so very high in fat and calories; shop chips are also salty. An occasional treat.');

/* ================= MORE KERALA FOODS (batch 3) ================= */
// --- Fruits & banana varieties ---
F('strawberry','Strawberry','Strawberry','🍓','fruit',100,
  [32,0.7,0.3,7.7,2,91,0.065,0.09],[1,7,58.8,0,0.29,2.2,0.024,0.022,0.386,0.125,0.047,24,0,5.7],[16,24,13,1,153,0.41,0.14,0.048,0.386,0.4],{},
  'Grown in Munnar and Wayanad. As much vitamin C as an orange.');
F('mulberry','Mulberry','Mulberry pazham','🫐','fruit',100,
  [43,1.4,0.4,9.8,1.7,87.7,_,_],[1,9,36.4,0,0.87,7.8,0.029,0.101,0.62,_,0.05,6,0,12.3],[39,38,18,10,194,1.85,0.12,0.06,_,0.6],{},
  'Rich in iron and vitamin C for a fruit.');
F('litchi','Litchi','Litchi','🍒','fruit',100,
  [66,0.8,0.4,16.5,1.3,81.8,_,_],[0,0,71.5,0,0.07,0.4,0.011,0.065,0.603,_,0.1,14,0,7.1],[5,31,10,1,171,0.31,0.07,0.148,0.055,0.6]);
F('muskmelon','Muskmelon','Thayikumbalam / Musk melon','🍈','fruit',150,
  [34,0.8,0.2,8.2,0.9,90.2,0.046,0.035],[169,2020,36.7,0,0.05,2.5,0.041,0.019,0.734,0.105,0.072,21,0,7.6],[9,15,12,16,267,0.21,0.18,0.041,0.041,0.4]);
F('kiwi','Kiwi Fruit','Kiwi','🥝','fruit',75,
  [61,1.1,0.5,14.7,3,83.1,0.042,0.246],[4,52,92.7,0,1.46,40.3,0.027,0.025,0.341,0.183,0.063,25,0,7.8],[34,34,17,3,312,0.31,0.14,0.13,0.098,0.2]);
F('bilimbi','Bilimbi','Irumbanpuli / Pulinchikka','🍏','fruit',30,
  [30,0.6,0.3,4.6,0.6,94.7,_,_],[3,35,15.5,0,_,_,0.01,0.026,0.302,_,_,_,0,_],[3.4,11.1,_,_,_,1.01,_,_,_,_],{},
  'Very sour and very high in oxalate. Use only a little in curries; people with kidney disease or kidney stones should avoid it.');
F('poovan','Poovan Banana','Poovan pazham','🍌','fruit',100,
  [104,1.2,0.3,25,2,72,_,_],[3,26,9,0,0.1,0.5,0.03,0.07,0.6,0.33,0.37,20,0,9.8],[6,25,30,1,350,0.4,0.15,0.08,0.27,1],{},
  'Kerala\'s everyday small banana, slightly sour-sweet. Values are estimates close to other dessert bananas.');
F('charapoovan','Chara Poovan Banana','Chara poovan pazham','🍌','fruit',100,
  [104,1.2,0.3,25,2,72,_,_],[3,26,9,0,0.1,0.5,0.03,0.07,0.6,0.33,0.37,20,0,9.8],[6,25,30,1,350,0.4,0.15,0.08,0.27,1],{},
  'A Poovan type; nutrition taken as Poovan banana.');
F('palayamkodan','Palayamkodan Banana','Palayamkodan pazham','🍌','fruit',100,
  [96,1.1,0.3,22.5,2.2,74.5,_,_],[3,26,10,0,0.1,0.5,0.03,0.07,0.6,0.33,0.36,20,0,9.8],[7,24,29,1,340,0.4,0.15,0.08,0.27,1],{},
  'Hardy, mildly sour Kerala banana; easy to digest. Values are estimates.');
F('njalipoovan','Njalipoovan Banana','Njalipoovan pazham','🍌','fruit',100,
  [116,1.3,0.3,27.5,1.9,70,_,_],[4,30,8,0,0.1,0.5,0.03,0.07,0.6,0.33,0.38,20,0,9.8],[5,26,31,1,370,0.4,0.15,0.08,0.27,1],{},
  'Small, very sweet Kerala banana. Values are estimates.');
// --- Dry fruits & nuts ---
F('anjeer','Fig (dried)','Anjeer / Unakka athipazham','🟤','nut',30,
  [249,3.3,0.9,63.9,9.8,30,_,_],[0,6,1.2,0,0.35,15.6,0.085,0.082,0.619,0.434,0.106,9,0,15.8],[162,67,68,10,680,2.03,0.55,0.287,0.51,0.6],{},
  'Very rich in fibre and calcium for a fruit; naturally sweet, so keep to 2–3 pieces.');
F('apricot','Apricot (dried)','Unakka apricot / Khubani','🍑','nut',30,
  [241,3.4,0.5,62.6,7.3,30.9,_,_],[180,2163,1,0,4.33,3.1,0.015,0.074,2.589,0.516,0.143,10,0,13.9],[55,71,32,10,1162,2.66,0.39,0.343,0.235,2.2],{},
  'One of the best plant sources of vitamin A and potassium among dry fruits.');
F('prunes','Prunes (dried plums)','Prunes / Unakka plum','🫐','nut',30,
  [240,2.2,0.4,63.9,7.1,30.9,_,_],[39,394,0.6,0,0.43,59.5,0.051,0.186,1.882,0.422,0.205,4,0,10.1],[43,69,41,2,732,0.93,0.44,0.281,0.299,0.3],{},
  'A gentle natural remedy for constipation; good vitamin K for bones.');
F('cranberry','Cranberries (dried, sweetened)','Unakka cranberry','🍒','nut',20,
  [308,0.2,1.1,82.4,5.3,15.8,_,_],[0,_,0.2,0,2.1,7.6,0.007,0.02,0.55,0.2,0.04,0,0,_],[9,8,4,5,49,0.39,0.1,0.06,0.27,0.5],{},
  'Usually sold with added sugar, so treat it as a sweet.');
F('pistachio','Pistachio','Pista','🥜','nut',20,
  [560,20.2,45.3,27.2,10.6,4.4,0.29,14.1],[26,305,5.6,0,2.86,13.2,0.87,0.16,1.3,0.52,1.7,51,0,71.4],[105,490,121,1,1025,3.92,2.2,1.3,1.2,7],{},
  'Choose unsalted. Highest vitamin B6 of the common nuts.');
F('makhana','Fox Nut (Makhana)','Makhana / Thamara vithu','⚪','nut',20,
  [332,15.4,2,64.5,_,14.2,_,_],[2,_,0,0,_,_,0.64,0.15,1.6,0.23,0.63,104,0,_],[163,626,210,5,1368,3.53,1.05,0.35,2.86,_],{},
  'Dried lotus seeds. Roasted with a little ghee it is a light, low-fat snack.');
// --- Cereals, spices, sweeteners ---
F('basmati','Basmati Rice (white, raw)','Basmati ari','🍚','cereal',75,
  [356,8.1,0.6,78,1.3,12,_,_],[0,0,0,0,0.11,0.1,0.07,0.05,1.6,1,0.16,8,0,_],[10,110,25,1,100,0.8,1.1,0.22,1,15],{},
  'Long-grain rice for biryani and ghee rice. Slightly lower glycaemic index than ordinary white rice.');
F('nigella','Black Seed (Nigella)','Karinjeerakam','⚫','spice',3,
  [400,20.8,35,33,8,6,0.2,20],[_,_,_,0,_,_,1.5,0.1,5.7,_,_,_,0,_],[570,543,265,_,_,9.7,6,_,_,_],{},
  'Traditional Kerala seed for digestion. Used in small amounts; values are estimates from research data.');
F('stevia','Stevia (sweetener)','Stevia / Madhura thulasi','🌿','other',1,
  [0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0],{},
  'Zero-calorie plant sweetener; does not raise blood sugar. A pinch replaces a spoon of sugar.');
F('hibiscus','Hibiscus Flower','Chembarathi poovu','🌺','other',5,
  [36,0.6,0.4,7.4,1.6,89.8,_,_],[_,_,4.2,0,_,_,0.03,0.048,0.6,_,_,_,0,_],[4,26.7,_,_,_,1.69,_,_,_,_],{},
  'Used as a herbal tea. Should be avoided in pregnancy; may lower blood pressure.');
F('sugarcane','Sugarcane Juice','Karimbin juice','🎋','other',200,
  [58,0.2,0.1,14.6,0,84.6,_,_],[_,_,_,0,_,_,0.02,0.01,0.1,_,_,_,0,_],[11,9,13,10,150,0.37,_,_,_,_],{},
  'About 30 g of sugar in a glass, so not for diabetes. Drink fresh and hygienic.');
// --- Meat ---
F('eggwhite','Egg White','Mutta vella','🥚','dairy',66,
  [52,10.9,0.2,0.7,0,87.6,0,0],[0,0,0,0,0,0,0.004,0.439,0.105,0.19,0.005,4,0.09,1.1],[7,15,11,166,163,0.08,0.03,0.023,0.011,20],{},
  'Pure high-quality protein with very little phosphorus: the protein of choice in kidney disease. Two egg whites ≈ 66 g.');
F('quail','Quail Meat','Kaada irachi','🐦','meat',100,
  [134,21.8,4.5,0,0,74.3,_,_],[13,0,7,_,_,_,0.283,0.285,8.2,0.8,0.6,7,0.47,_],[13,307,23,51,237,4.51,2.7,0.6,0.02,16.6],{},
  'Lean and rich in iron for a bird meat.');
// --- Fish & seafood ---
F('redsnapper','Red Snapper','Chemballi','🐠','fish',100,
  [100,20.5,1.3,0,0,76.9,0.31,0.03],[30,0,1.6,10,0.63,0.1,0.046,0.004,0.285,0.76,0.4,5,3,65],[32,198,32,64,417,0.18,0.36,0.03,0.014,38.2],{iodine:30});
F('kilimeen','Pink Perch (Threadfin Bream)','Kilimeen','🐟','fish',100,
  [90,18.6,1.5,0,0,78.5,0.3,0.05],[10,0,_,_,_,_,0.05,0.07,3.2,_,0.25,_,1.5,_],[60,220,30,80,300,0.8,0.6,0.05,_,30],{iodine:30},
  'Popular small fish for fry and curry. Values are estimates.');
F('konju','Tiger Prawn / Scampi','Konju','🦐','fish',100,
  [90,19.5,1,0.5,0,78,0.3,0.03],[0,0,0,0,1.1,0,0.03,0.03,2.6,0.3,0.1,15,1.1,80],[70,220,35,150,250,0.5,1.3,0.26,0.03,38],{iodine:35},
  'Large prawn; like chemmeen it is high in cholesterol but low in fat.');
F('lobster','Lobster','Lobster / Kadal konju','🦞','fish',100,
  [112,20.6,1.5,2.4,0,74.1,0.4,0.02],[6,0,2,_,_,_,0.007,0.006,4.24,0.25,0.17,1,3.5,_],[49,238,40,177,180,1.22,5.93,0.41,0.03,59],{iodine:40});
F('mullet','Mullet','Kanambu','🐟','fish',100,
  [117,19.4,3.8,0,0,77,0.52,0.1],[42,0,1.2,_,_,_,0.09,0.08,5.2,0.76,0.42,9,0.22,65],[41,221,29,65,357,1.02,0.51,0.06,0.02,36.5],{iodine:30});
F('barracuda','Barracuda','Sheelavu','🐟','fish',100,
  [110,21,2.5,0,0,75,0.4,0.05],[20,0,_,_,_,_,0.05,0.1,4,_,0.3,_,2,_],[30,210,30,70,380,0.5,0.5,0.05,_,35],{iodine:30},
  'A large fish; eat it in moderation. Values are estimates.');
F('ribbonfish','Ribbon Fish','Vaala','🐟','fish',100,
  [100,18.5,2.8,0,0,77.5,0.4,0.05],[15,0,_,_,_,_,0.05,0.08,3,_,0.25,_,1.5,_],[40,200,30,80,300,0.9,0.5,0.05,_,30],{iodine:30},
  'Bony, mild sea fish. Values are estimates.');
F('trevally','Trevally','Vatta / Para','🐟','fish',100,
  [110,20.5,3,0,0,75,0.6,0.05],[15,0,_,_,_,_,0.1,0.1,6,_,0.35,_,2,_],[40,220,30,60,380,0.7,0.6,0.05,_,40],{iodine:30},
  'Firm sea fish, good omega-3. Values are estimates.');
F('sole','Sole Fish','Manthal','🐟','fish',100,
  [70,12.4,1.9,0,0,84.6,0.3,0.02],[10,0,0,2.8,0.6,0.1,0.02,0.05,2.1,0.3,0.2,5,1.1,60],[21,252,18,296,160,0.2,0.3,0.02,0.02,26.6],{iodine:30});
F('catfish','Catfish','Etta / Kari meen','🐟','fish',100,
  [95,16.4,2.8,0,0,80.4,0.37,0.1],[15,0,0.7,12.5,0.2,0.2,0.21,0.07,1.9,0.77,0.12,10,2.23,65],[14,209,23,43,358,0.3,0.5,0.02,0.02,12.6]);
F('rohu','Rohu (freshwater)','Rohu','🐟','fish',100,
  [90,17.6,2.1,0,0,79,0.2,0.1],[_,_,_,_,_,_,0.05,0.07,0.7,_,_,_,_,_],[80,220,25,60,290,1,0.6,0.05,_,30],{},
  'Common farmed freshwater fish. Values are estimates.');
F('oyster','Oyster','Muringa / Kadal muringa','🦪','fish',100,
  [51,5.7,1.7,2.7,0,89,0.53,0.04],[8,0,0,8,0.85,0.1,0.1,0.1,1.4,0.2,0.06,10,16,65],[59,97,22,211,156,6.7,39.3,4.46,0.4,63.7],{iodine:60},
  'The richest natural source of zinc. Eat only well cooked.');
F('driedfish','Dried Fish (salted)','Unakka meen','🐟','fish',20,
  [290,55,6,0,0,20,1.2,0.2],[30,0,0,_,_,_,0.05,0.2,6,_,_,_,6,_],[1200,900,120,3500,900,6,3,0.2,_,80],{iodine:60},
  'Very salty. A small piece adds a lot of calcium and protein, but people with high BP, heart or kidney disease should avoid it. Values are estimates.');

/* ---------- Kerala dish templates (grams) ---------- */
const PRESETS = [
  { id:'puttu', name:'Puttu & Kadala Curry', emoji:'🍚', meal:'Breakfast',
    items:[['riceflour',70],['coconut',25],['chickpea',40],['shallot',20],['tomato',20],['coconutoil',5],['curryleaf',2],['corianderseed',3],['salt',2],['banana',100]] },
  { id:'idli', name:'Idli, Sambar & Chutney', emoji:'🥘', meal:'Breakfast',
    items:[['whiterice',50],['blackgram',20],['toor',20],['drumstick',25],['tomato',25],['shallot',15],['brinjal',20],['tamarind',5],['turmeric',1],['coconut',20],['coconutoil',4],['curryleaf',2],['salt',2]] },
  { id:'appam', name:'Appam & Egg Roast', emoji:'🥚', meal:'Breakfast',
    items:[['riceflour',70],['coconut',30],['egg',100],['onion',60],['tomato',40],['ginger',4],['garlic',4],['coconutoil',8],['pepper',1],['salt',2]] },
  { id:'meals', name:'Kerala Fish Meals (Choru)', emoji:'🐟', meal:'Lunch',
    items:[['mattarice',90],['sardine',80],['shallot',15],['ginger',3],['garlic',3],['turmeric',1],['coconutoil',8],['cabbage',60],['coconut',15],['amaranth',50],['buttermilk',150],['salt',3]] },
  { id:'avial', name:'Avial (mixed vegetable)', emoji:'🥗', meal:'Side dish',
    items:[['drumstick',30],['rawbanana',40],['yam',40],['carrot',30],['beans',30],['ashgourd',30],['coconut',40],['curd',30],['cumin',1],['greenchilli',5],['curryleaf',2],['coconutoil',5],['turmeric',1],['salt',2]] },
  { id:'kappa', name:'Kappa & Meen Curry', emoji:'🍠', meal:'Lunch / Dinner',
    items:[['tapioca',200],['mackerel',100],['shallot',20],['tomato',30],['ginger',4],['garlic',4],['coconutoil',8],['turmeric',1],['curryleaf',2],['salt',3]] },
];
