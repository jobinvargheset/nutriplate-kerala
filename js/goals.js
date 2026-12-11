/* ================================================================
   NutriPlate Kerala: Health Goals (special diets)
   Each goal changes how the Weekly Planner builds the week:
     t       : multiply daily targets (e.g. protein ×1.9 for gym)
     max     : absolute daily upper limits (e.g. potassium 2000 mg in CKD)
     maxRel  : upper limits relative to the normal allowance
     drop    : nutrients the planner should NOT chase (they become limits)
     focus   : extra weight when choosing meals for these nutrients
     avoid   : [[food ids], reason EN, reason ML]: removed from every meal
     prefer  : foods to favour; preferTags / blockTags work on recipes
     sides   : extra side items the planner may add per meal
   Based on ICMR-NIN 2020/2024 dietary guidelines, WHO, KDIGO (kidney),
   ADA/RSSDI (diabetes) and common Indian dietetic practice.
   This is general guidance, not a medical prescription.
   ================================================================ */
'use strict';

const L = a => (Array.isArray(a) ? (ML_ON ? a[1] : a[0]) : a);

const GOAL_GROUPS = {
  fit:  ['💪', ['Fitness & body', 'ഫിറ്റ്നസും ശരീരവും']],
  cond: ['🩺', ['Health conditions', 'രോഗാവസ്ഥകൾ']],
  ill:  ['🤒', ['Illness & recovery', 'അസുഖവും സുഖം പ്രാപിക്കലും']],
  life: ['👪', ['Life stages', 'ജീവിതഘട്ടങ്ങൾ']],
  well: ['✨', ['Beauty & wellbeing', 'സൗന്ദര്യവും സൗഖ്യവും']],
};

/* Re-used recipe tag groups */
const TAGS_JUNK = ['junk food', 'fast food', 'fries', 'fried snack'];
const TAGS_SWEET = ['dessert', 'sweet', 'sweets', 'candy', 'cake', 'cookies', 'chocolate', 'ice cream', 'milkshake', 'chikki'];
const TAGS_HEAVY = ['biryani', 'roast', 'beef', 'fried rice', 'butter masala', 'pizza', 'burger', 'noodles', 'samosa'];

/* Re-used avoid entries */
const AV_SUGAR = [['sugar', 'honey', 'jaggery', 'bananachips', 'dates', 'raisins'], 'Sugars and fried snacks spike blood sugar and add empty calories', 'പഞ്ചസാരയും വറുത്ത പലഹാരങ്ങളും രക്തത്തിലെ പഞ്ചസാര കൂട്ടുകയും വെറും കലോറി നൽകുകയും ചെയ്യുന്നു'];
const AV_MAIDA = [['maida'], 'Refined flour (porotta, bakery items) has little fibre', 'മൈദയിൽ (പൊറോട്ട, ബേക്കറി) നാര് വളരെ കുറവ്'];
const AV_MERCURY = [['tuna', 'seer'], 'Large fish like tuna and seer (neymeen) can carry mercury; choose small fish', 'ചൂര, നെയ്മീൻ പോലുള്ള വലിയ മീനുകളിൽ മെർക്കുറി ഉണ്ടാകാം; ചെറിയ മീനുകൾ തിരഞ്ഞെടുക്കുക'];
const AV_SPICY = [['redchilli', 'greenchilli'], 'Hot chilli irritates the stomach lining', 'എരിവുള്ള മുളക് ആമാശയത്തെ അസ്വസ്ഥമാക്കും'];
const AV_REDMEAT = [['beef', 'mutton', 'pork', 'duck'], 'Red and fatty meats are heavy to digest', 'ചുവന്ന, കൊഴുപ്പുള്ള ഇറച്ചി ദഹിക്കാൻ പ്രയാസം'];

const HEALTH_GOALS = [
  /* ---------------- Fitness & body ---------------- */
  { id: 'gym', grp: 'fit', icon: '🏋️', name: ['Gym & muscle building', 'ജിമ്മും മസിൽ വളർച്ചയും'],
    desc: ['High protein (about 1.6 g per kg body weight) spread across the day, enough energy to train, and the minerals muscles use: magnesium, zinc, potassium and B vitamins.',
      'ദിവസം മുഴുവൻ വീതിച്ച ഉയർന്ന പ്രോട്ടീൻ (ശരീരഭാരം ഒരു കിലോയ്ക്ക് ഏകദേശം 1.6 ഗ്രാം), വ്യായാമത്തിന് ആവശ്യമായ ഊർജം, പേശികൾക്ക് വേണ്ട മഗ്നീഷ്യം, സിങ്ക്, പൊട്ടാസ്യം, B വിറ്റാമിനുകൾ.'],
    t: { kcal: 1.1, protein: 1.9 }, focus: { protein: 2.5, mg: 1.3, zn: 1.3, k: 1.2 },
    prefer: ['egg', 'chicken', 'paneer', 'curd', 'milk', 'greengram', 'chickpea', 'soybean', 'peanut', 'sardine', 'tuna', 'oats', 'banana', 'kabuli', 'moongdal'],
    preferTags: ['protein', 'egg', 'chicken', 'paneer', 'fish', 'sprouts', 'soya'],
    blockTags: [...TAGS_JUNK, 'sweets', 'candy', 'cookies'],
    sides: { B: [['egg', 50], ['milk', 200], ['peanut', 20]], L: [['curd', 100], ['egg', 50]], S: [['greengram', 30], ['paneer', 40], ['milk', 200]], D: [['egg', 50], ['paneer', 40], ['curd', 100]] },
    avoid: [[['sugar', 'bananachips'], 'Empty calories that do not build muscle', 'മസിൽ വളർത്താത്ത വെറും കലോറി'], AV_MAIDA],
    tips: [['Eat 20–30 g protein at every meal, and a protein snack (milk + banana, eggs, sprouts) within an hour after training.', 'ഓരോ ഭക്ഷണത്തിലും 20–30 ഗ്രാം പ്രോട്ടീൻ; വ്യായാമം കഴിഞ്ഞ് ഒരു മണിക്കൂറിനകം പ്രോട്ടീൻ ലഘുഭക്ഷണം (പാൽ + പഴം, മുട്ട, മുളപ്പിച്ച പയർ).'],
      ['Drink 3+ litres of water on training days and sleep 7–9 hours: muscles grow during rest.', 'വ്യായാമ ദിവസങ്ങളിൽ 3 ലിറ്ററിലധികം വെള്ളം, 7–9 മണിക്കൂർ ഉറക്കം: വിശ്രമത്തിലാണ് മസിൽ വളരുന്നത്.'],
      ['Protein powder is optional; food can meet the need. Never use steroids or unlabelled "mass gainers".', 'പ്രോട്ടീൻ പൗഡർ നിർബന്ധമല്ല; ഭക്ഷണം കൊണ്ട് ആവശ്യം നിറവേറ്റാം. സ്റ്റിറോയ്ഡുകളും ലേബലില്ലാത്ത "മാസ് ഗെയിനറുകളും" ഒരിക്കലും ഉപയോഗിക്കരുത്.']],
    caution: ['People with kidney disease must not follow a high-protein diet.', 'വൃക്കരോഗമുള്ളവർ ഉയർന്ന പ്രോട്ടീൻ ഭക്ഷണക്രമം പിന്തുടരരുത്.'] },

  { id: 'weightloss', grp: 'fit', icon: '⚖️', name: ['Weight loss', 'ഭാരം കുറയ്ക്കൽ'],
    desc: ['About 20% fewer calories, but more protein and fibre so you stay full and keep muscle. Big portions of vegetables, small portions of rice.',
      'ഏകദേശം 20% കുറവ് കലോറി, പക്ഷേ വയർ നിറഞ്ഞിരിക്കാനും മസിൽ നിലനിർത്താനും കൂടുതൽ പ്രോട്ടീനും നാരും. പച്ചക്കറി കൂടുതൽ, ചോറ് കുറച്ച്.'],
    t: { kcal: 0.8, protein: 1.3, fiber: 1.3 }, focus: { protein: 2, fiber: 2 },
    prefer: ['bananastem', 'ashgourd', 'cucumber', 'cabbage', 'greenamaranth', 'amaranth', 'moringa', 'greengram', 'buttermilk', 'egg', 'sardine', 'oats', 'guava', 'papaya', 'rawjackfruit'],
    preferTags: ['salad', 'soup', 'light dinner', 'thoran', 'sprouts', 'healthy'],
    blockTags: [...TAGS_JUNK, ...TAGS_SWEET, 'biryani', 'fried rice', 'butter masala'],
    sides: { L: [['cucumber', 80], ['buttermilk', 200]], D: [['cucumber', 80], ['cabbage', 60]], S: [['guava', 100], ['buttermilk', 200]] },
    avoid: [AV_SUGAR, AV_MAIDA, [['coconutmilk', 'ghee', 'cheese'], 'Very calorie-dense; use only small amounts', 'കലോറി വളരെ കൂടുതൽ; വളരെ കുറച്ച് മാത്രം']],
    tips: [['Fill half the plate with vegetables or thoran, a quarter with protein (fish, egg, dal), a quarter with rice or chapati.', 'പ്ലേറ്റിന്റെ പകുതി പച്ചക്കറി/തോരൻ, കാൽ ഭാഗം പ്രോട്ടീൻ (മീൻ, മുട്ട, പരിപ്പ്), കാൽ ഭാഗം ചോറ്/ചപ്പാത്തി.'],
      ['No sugary tea, juices, bakery snacks or fried items. Eat dinner by 8 pm.', 'പഞ്ചസാരയിട്ട ചായ, ജ്യൂസ്, ബേക്കറി, വറുത്ത പലഹാരങ്ങൾ വേണ്ട. രാത്രി 8 മണിക്ക് മുമ്പ് അത്താഴം.'],
      ['Walk briskly 45 minutes a day. Aim to lose 0.5–1 kg a week, not faster.', 'ദിവസം 45 മിനിറ്റ് വേഗത്തിൽ നടക്കുക. ആഴ്ചയിൽ 0.5–1 കിലോ മാത്രം കുറയ്ക്കാൻ ലക്ഷ്യമിടുക.']],
    caution: ['Crash diets cause hair fall, weakness and gallstones. Diabetics on medicine should consult their doctor before cutting calories.', 'പെട്ടെന്നുള്ള കടുത്ത ഡയറ്റ് മുടികൊഴിച്ചിൽ, ക്ഷീണം, പിത്തക്കല്ല് എന്നിവ ഉണ്ടാക്കും. മരുന്ന് കഴിക്കുന്ന പ്രമേഹരോഗികൾ കലോറി കുറയ്ക്കുന്നതിന് മുമ്പ് ഡോക്ടറെ കാണുക.'] },

  { id: 'weightgain', grp: 'fit', icon: '🍽️', name: ['Healthy weight gain (underweight)', 'ആരോഗ്യകരമായി ഭാരം കൂട്ടൽ'],
    desc: ['About 15% more calories from nutritious foods (not junk), extra protein, and 5–6 meals a day.',
      'ജങ്ക് ഫുഡ് അല്ലാതെ പോഷകസമൃദ്ധമായ ഭക്ഷണത്തിൽ നിന്ന് ഏകദേശം 15% കൂടുതൽ കലോറി, അധിക പ്രോട്ടീൻ, ദിവസം 5–6 നേരം ഭക്ഷണം.'],
    t: { kcal: 1.15, protein: 1.3 }, focus: { protein: 1.5 },
    prefer: ['peanut', 'banana', 'nendran', 'milk', 'ghee', 'dates', 'egg', 'ragi', 'potato', 'cashew', 'almond', 'paneer', 'curd', 'chicken'],
    preferTags: ['milkshake', 'protein', 'egg', 'paneer'],
    blockTags: TAGS_JUNK,
    sides: { B: [['banana', 100], ['milk', 200], ['peanut', 20]], S: [['dates', 30], ['almond', 20], ['milk', 200]], D: [['milk', 200]] },
    avoid: [],
    tips: [['Add a spoon of ghee or coconut oil to rice, and nuts or banana to snacks, to raise calories without bulk.', 'ചോറിൽ ഒരു സ്പൂൺ നെയ്യോ വെളിച്ചെണ്ണയോ, ലഘുഭക്ഷണത്തിൽ നട്സോ പഴമോ ചേർത്താൽ അളവ് കൂട്ടാതെ കലോറി കൂടും.'],
      ['Strength exercise 3 times a week makes the gained weight muscle, not fat.', 'ആഴ്ചയിൽ 3 തവണ ശക്തി വ്യായാമം ചെയ്താൽ കൂടുന്ന ഭാരം കൊഴുപ്പല്ല, മസിലാകും.']],
    caution: ['Unexplained weight loss needs a medical check-up (thyroid, diabetes, TB, worms).', 'കാരണമില്ലാതെ ഭാരം കുറയുന്നുണ്ടെങ്കിൽ വൈദ്യപരിശോധന വേണം (തൈറോയ്ഡ്, പ്രമേഹം, ക്ഷയം, വിര).'] },

  /* ---------------- Health conditions ---------------- */
  { id: 'diabetes', grp: 'cond', icon: '🩸', name: ['Diabetes (high blood sugar)', 'പ്രമേഹം (ഷുഗർ)'],
    desc: ['Slow-digesting, high-fibre carbohydrates (matta rice, ragi, oats, broken wheat, dals) in controlled portions, no added sugar, and plenty of vegetables.',
      'സാവധാനം ദഹിക്കുന്ന, നാരുള്ള അന്നജം (മട്ട അരി, റാഗി, ഓട്സ്, നുറുക്ക് ഗോതമ്പ്, പരിപ്പ്) നിയന്ത്രിത അളവിൽ, പഞ്ചസാര ഒട്ടും വേണ്ട, പച്ചക്കറി ധാരാളം.'],
    t: { kcal: 0.95, fiber: 1.4 }, focus: { fiber: 2.5, mg: 1.3, protein: 1.3 },
    prefer: ['oats', 'ragi', 'brokenwheat', 'greengram', 'chickpea', 'methiseed', 'bittergourd', 'ivygourd', 'greenamaranth', 'guava', 'amla', 'rawjackfruit', 'curd', 'sardine', 'egg', 'flax'],
    preferTags: ['ragi', 'oats', 'millet', 'sprouts', 'thoran', 'salad', 'dal'],
    blockTags: [...TAGS_JUNK, ...TAGS_SWEET, 'payasam', 'smoothie', 'lassi', 'pudding', 'biryani'],
    avoid: [AV_SUGAR, AV_MAIDA, [['sapota', 'grapes', 'pori', 'tendercoconut'], 'High-sugar fruits, puffed rice and tender-coconut water raise sugar quickly', 'മധുരം കൂടിയ പഴങ്ങൾ, പൊരി, കരിക്കിൻ വെള്ളം എന്നിവ ഷുഗർ പെട്ടെന്ന് കൂട്ടും']],
    tips: [['Rice or chapati should be only a quarter of the plate. Eat at fixed times; never skip meals if you take insulin or tablets.', 'ചോറോ ചപ്പാത്തിയോ പ്ലേറ്റിന്റെ കാൽ ഭാഗം മാത്രം. നിശ്ചിത സമയത്ത് കഴിക്കുക; ഇൻസുലിൻ/ഗുളിക എടുക്കുന്നവർ ഭക്ഷണം ഒഴിവാക്കരുത്.'],
      ['Eat fruit whole (guava, apple, orange, papaya), not as juice. One fruit at a time.', 'പഴം ജ്യൂസാക്കാതെ മുഴുവനായി കഴിക്കുക (പേരയ്ക്ക, ആപ്പിൾ, ഓറഞ്ച്, പപ്പായ). ഒരു സമയം ഒന്ന് മാത്രം.'],
      ['A 15-minute walk after meals lowers sugar. Soaked uluva (fenugreek) and bitter gourd help a little.', 'ഭക്ഷണശേഷം 15 മിനിറ്റ് നടത്തം ഷുഗർ കുറയ്ക്കും. കുതിർത്ത ഉലുവയും പാവയ്ക്കയും അല്പം സഹായിക്കും.']],
    caution: ['Do not stop or change diabetes medicine because of diet. Check sugar regularly; if it falls below 70 mg/dL, take glucose and see a doctor.', 'ഭക്ഷണക്രമം കാരണം പ്രമേഹ മരുന്ന് നിർത്തുകയോ മാറ്റുകയോ ചെയ്യരുത്. ഷുഗർ പതിവായി പരിശോധിക്കുക; 70 mg/dL-ൽ താഴെ പോയാൽ ഗ്ലൂക്കോസ് കഴിച്ച് ഡോക്ടറെ കാണുക.'] },

  { id: 'bp', grp: 'cond', icon: '❤️', name: ['High blood pressure', 'രക്തസമ്മർദ്ദം (BP)'],
    desc: ['Low salt (under 5 g a day), and more potassium, magnesium, calcium and fibre from vegetables, fruits, dals and curd (the DASH pattern).',
      'ഉപ്പ് കുറവ് (ദിവസം 5 ഗ്രാമിൽ താഴെ), പച്ചക്കറി, പഴം, പരിപ്പ്, തൈര് എന്നിവയിൽ നിന്ന് കൂടുതൽ പൊട്ടാസ്യം, മഗ്നീഷ്യം, കാൽസ്യം, നാര് (DASH രീതി).'],
    t: { k: 1.15 }, max: { na: 1800 }, salt: 3, focus: { k: 2, mg: 1.5, ca: 1.3, fiber: 1.5 },
    prefer: ['banana', 'greenamaranth', 'amaranth', 'moringa', 'beetroot', 'curd', 'buttermilk', 'garlic', 'oats', 'flax', 'sardine', 'mackerel', 'tendercoconut', 'papaya', 'greengram'],
    preferTags: ['thoran', 'salad', 'oats', 'sprouts'],
    blockTags: [...TAGS_JUNK, 'pizza', 'burger', 'noodles', 'samosa'],
    avoid: [[['cheese', 'bananachips', 'wwbread'], 'Hidden salt (cheese, chips, bakery bread)', 'മറഞ്ഞിരിക്കുന്ന ഉപ്പ് (ചീസ്, ചിപ്സ്, ബ്രെഡ്)'], [['beef', 'mutton', 'pork'], 'Saturated fat raises heart risk', 'പൂരിത കൊഴുപ്പ് ഹൃദ്രോഗ സാധ്യത കൂട്ടും']],
    tips: [['No pickles, papadam, salted dry fish, chips or extra salt at the table. Flavour with lemon, garlic, pepper and herbs.', 'അച്ചാർ, പപ്പടം, ഉണക്കമീൻ, ചിപ്സ്, ഭക്ഷണത്തിൽ അധിക ഉപ്പ് എന്നിവ വേണ്ട. നാരങ്ങ, വെളുത്തുള്ളി, കുരുമുളക് എന്നിവ കൊണ്ട് രുചി കൂട്ടുക.'],
      ['Walk 30–45 minutes daily, keep weight in check, avoid smoking and alcohol.', 'ദിവസവും 30–45 മിനിറ്റ് നടക്കുക, ഭാരം നിയന്ത്രിക്കുക, പുകവലിയും മദ്യവും ഒഴിവാക്കുക.']],
    caution: ['If you also have kidney disease, do not raise potassium without your doctor. Never stop BP tablets on your own.', 'വൃക്കരോഗവും ഉണ്ടെങ്കിൽ ഡോക്ടറുടെ അനുവാദമില്ലാതെ പൊട്ടാസ്യം കൂട്ടരുത്. BP ഗുളിക സ്വയം നിർത്തരുത്.'] },

  { id: 'heart', grp: 'cond', icon: '🫀', name: ['Heart health & high cholesterol', 'ഹൃദയാരോഗ്യം, കൊളസ്ട്രോൾ'],
    desc: ['More fibre (oats, dals), omega-3 from small oily fish and flax, nuts in moderation, and less saturated fat, fried food and sugar.',
      'കൂടുതൽ നാര് (ഓട്സ്, പരിപ്പ്), ചെറിയ എണ്ണമീനുകളിൽ നിന്നും ചണവിത്തിൽ നിന്നും ഒമേഗ-3, മിതമായ നട്സ്; പൂരിത കൊഴുപ്പ്, വറുത്തവ, പഞ്ചസാര കുറച്ച്.'],
    t: { fiber: 1.3, omega3: 1.3 }, max: { na: 2000 }, focus: { fiber: 2, omega3: 2.5, k: 1.3 },
    prefer: ['oats', 'sardine', 'mackerel', 'anchovy', 'flax', 'walnut', 'almond', 'greengram', 'chickpea', 'garlic', 'amla', 'guava', 'greenamaranth', 'groundnutoil', 'ricebranoil', 'gingellyoil'],
    preferTags: ['oats', 'fish', 'sprouts', 'salad', 'sardine'],
    blockTags: [...TAGS_JUNK, ...TAGS_SWEET, 'beef', 'butter masala', 'pizza', 'burger'],
    avoid: [[['beef', 'mutton', 'pork', 'chickenliver', 'cheese', 'ghee', 'coconutmilk', 'bananachips'], 'High in saturated fat or cholesterol', 'പൂരിത കൊഴുപ്പോ കൊളസ്ട്രോളോ കൂടുതൽ'], AV_MAIDA, [['sugar'], 'Sugar raises triglycerides', 'പഞ്ചസാര ട്രൈഗ്ലിസറൈഡ് കൂട്ടും']],
    tips: [['Use 3–4 teaspoons of oil a day in total. Mix oils (coconut, groundnut, gingelly, rice bran) instead of one.', 'ദിവസം ആകെ 3–4 ടീസ്പൂൺ എണ്ണ. ഒരേ എണ്ണയ്ക്ക് പകരം വെളിച്ചെണ്ണ, കടലെണ്ണ, നല്ലെണ്ണ, തവിടെണ്ണ എന്നിവ മാറിമാറി ഉപയോഗിക്കുക.'],
      ['Eat mathi or ayala 2–3 times a week, curried or steamed, not fried.', 'ആഴ്ചയിൽ 2–3 തവണ മത്തിയോ അയലയോ, വറുക്കാതെ കറിയായോ ആവിയിലോ.'],
      ['One egg a day is fine for most people. Walk daily and stop smoking.', 'മിക്കവർക്കും ദിവസം ഒരു മുട്ട പ്രശ്നമില്ല. ദിവസവും നടക്കുക, പുകവലി നിർത്തുക.']],
    caution: ['Chest pain, breathlessness or sweating on effort needs urgent medical care.', 'നെഞ്ചുവേദന, ശ്വാസംമുട്ടൽ, അധ്വാനത്തിൽ വിയർക്കൽ എന്നിവ ഉണ്ടായാൽ ഉടൻ ചികിത്സ തേടുക.'] },

  { id: 'ckd', grp: 'cond', icon: '🫘', name: ['Kidney disease (CKD, not on dialysis)', 'വൃക്കരോഗം (CKD, ഡയാലിസിസ് ഇല്ലാത്തവർ)'],
    desc: ['Moderate protein (about 0.6–0.8 g/kg), and limits on potassium (about 2000 mg/day), phosphorus (about 800–1000 mg/day) and sodium. Star fruit is completely forbidden.',
      'മിതമായ പ്രോട്ടീൻ (കിലോയ്ക്ക് ഏകദേശം 0.6–0.8 ഗ്രാം), പൊട്ടാസ്യം (ദിവസം ഏകദേശം 2000 mg), ഫോസ്ഫറസ് (ഏകദേശം 800–1000 mg), സോഡിയം എന്നിവയ്ക്ക് പരിധി. ചതുരപ്പുളി പൂർണ്ണമായും നിഷിദ്ധം.'],
    t: { protein: 0.75 }, maxRel: { protein: 1.0 }, max: { k: 2000, p: 1000, na: 1800 }, drop: ['k', 'p'], salt: 3, maxWeight: 25, fluidByDoctor: true,
    sides: { B: [['apple', 100], ['eggwhite', 66]], L: [['cucumber', 80], ['cabbage', 60]], S: [['apple', 100], ['pineapple', 100]], D: [['cauliflower', 60], ['bottlegourd', 60]] },
    energyFoods: [['coconutoil', 8, ['L', 'D']], ['ricebranoil', 6, ['B', 'L', 'D']], ['arrowroot', 25, ['S', 'B']], ['honey', 10, ['S']], ['pori', 20, ['S', 'D']], ['riceflour', 25, ['B', 'D']]],
    lowNote: ['Keeping potassium, phosphorus and protein low also lowers some vitamins and minerals. This is expected in a kidney diet; your nephrologist may prescribe a renal vitamin supplement. Do not take ordinary multivitamins on your own.', 'പൊട്ടാസ്യം, ഫോസ്ഫറസ്, പ്രോട്ടീൻ എന്നിവ കുറയ്ക്കുമ്പോൾ ചില വിറ്റാമിനുകളും ധാതുക്കളും കുറയും. വൃക്കരോഗ ഭക്ഷണക്രമത്തിൽ ഇത് സ്വാഭാവികമാണ്; നെഫ്രോളജിസ്റ്റ് റീനൽ വിറ്റാമിൻ സപ്ലിമെന്റ് നിർദ്ദേശിച്ചേക്കാം. സാധാരണ മൾട്ടിവിറ്റാമിനുകൾ സ്വയം കഴിക്കരുത്.'],
    prefer: ['whiterice', 'riceflour', 'cabbage', 'cauliflower', 'ashgourd', 'bottlegourd', 'snakegourd', 'ridgegourd', 'cucumber', 'ivygourd', 'apple', 'pineapple', 'papaya', 'egg', 'eggwhite', 'coconutoil', 'arrowroot'],
    preferTags: ['idli', 'dosa', 'appam', 'puttu', 'thoran'],
    blockTags: [...TAGS_JUNK, 'pizza', 'burger', 'muthira', 'rajma', 'soya', 'paneer', 'cheese', 'milkshake', 'chocolate'],
    avoid: [[['starfruit'], 'Star fruit contains a toxin that failing kidneys cannot clear: it can cause fits and death', 'ചതുരപ്പുളിയിലെ വിഷാംശം രോഗമുള്ള വൃക്കയ്ക്ക് പുറന്തള്ളാനാവില്ല: അപസ്മാരത്തിനും മരണത്തിനും കാരണമാകാം'],
      [['tendercoconut', 'banana', 'nendran', 'redbanana', 'dates', 'raisins', 'avocado', 'potato', 'sweetpotato', 'tapioca', 'spinach', 'mushroom', 'tomato', 'orange', 'mosambi', 'coconutmilk', 'driedpeas', 'purpleyam', 'breadfruit'], 'High potassium', 'പൊട്ടാസ്യം കൂടുതൽ'],
      [['cheese', 'paneer', 'chickenliver', 'soybean', 'rajma', 'horsegram', 'cocoa', 'sesame', 'pumpkinseed', 'sunflowerseed', 'chia', 'flax', 'peanut', 'almond', 'cashew', 'walnut', 'mattarice', 'oats', 'atta'], 'High phosphorus and/or potassium', 'ഫോസ്ഫറസും/അല്ലെങ്കിൽ പൊട്ടാസ്യവും കൂടുതൽ'],
      [['bananachips', 'cheese'], 'Salty foods worsen BP and swelling; keep cooking salt low', 'ഉപ്പുള്ളവ BP-യും നീരും കൂട്ടും; പാചകത്തിൽ ഉപ്പ് കുറയ്ക്കുക']],
    tips: [['Leach vegetables: peel, cut small, soak in warm water 2 hours or boil and throw away the water. This removes much of the potassium.', 'പച്ചക്കറി ലീച്ച് ചെയ്യുക: തൊലി കളഞ്ഞ് ചെറുതായി അരിഞ്ഞ് ചൂടുവെള്ളത്തിൽ 2 മണിക്കൂർ കുതിർക്കുകയോ വേവിച്ച് വെള്ളം കളയുകയോ ചെയ്യുക. ഇത് പൊട്ടാസ്യം ഏറെ കുറയ്ക്കും.'],
      ['Drink the amount of fluid your doctor advises. Control sugar and BP strictly.', 'ഡോക്ടർ പറയുന്ന അളവിൽ മാത്രം വെള്ളം കുടിക്കുക. ഷുഗറും BP-യും കർശനമായി നിയന്ത്രിക്കുക.'],
      ['Enough energy prevents muscle loss, so this plan adds ⚡ energy extras that are almost free of protein, potassium and phosphorus: a little extra oil, koova (arrowroot) kurukku, pori and, if you are not diabetic, a little honey. Sweeten tea or coffee with stevia powder, not white sugar. Egg white is the best protein for kidneys.', 'ആവശ്യത്തിന് ഊർജം ലഭിച്ചാൽ മസിൽ നഷ്ടം തടയാം. അതിനാൽ ഈ പ്ലാനിൽ പ്രോട്ടീനും പൊട്ടാസ്യവും ഫോസ്ഫറസും ഏറെക്കുറെ ഇല്ലാത്ത ⚡ ഊർജ കൂട്ടിച്ചേർക്കലുകൾ ഉണ്ട്: അല്പം അധികം എണ്ണ, കൂവ കുറുക്ക്, പൊരി, പ്രമേഹമില്ലെങ്കിൽ അല്പം തേൻ. ചായയ്ക്കും കാപ്പിക്കും പഞ്ചസാരയ്ക്ക് പകരം സ്റ്റീവിയ പൊടി ഉപയോഗിക്കുക. വൃക്കയ്ക്ക് ഏറ്റവും നല്ല പ്രോട്ടീൻ മുട്ടയുടെ വെള്ളയാണ്.'],

      ['Never take painkillers (like ibuprofen/diclofenac), herbal or "kidney cleanse" medicines, or salt substitutes (they contain potassium).', 'വേദനസംഹാരികൾ (ഐബുപ്രോഫെൻ/ഡൈക്ലോഫെനാക്), പച്ചമരുന്നുകൾ, "കിഡ്നി ക്ലീൻ" മരുന്നുകൾ, ഉപ്പിന് പകരമുള്ളവ (പൊട്ടാസ്യം ഉള്ളത്) ഒരിക്കലും ഉപയോഗിക്കരുത്.']],
    caution: ['A kidney diet must be set by your nephrologist using your blood reports. Limits change with the stage, and people ON DIALYSIS need MORE protein, not less.', 'വൃക്കരോഗികളുടെ ഭക്ഷണം രക്തപരിശോധനാ ഫലങ്ങൾ നോക്കി നെഫ്രോളജിസ്റ്റ് തീരുമാനിക്കണം. ഘട്ടം അനുസരിച്ച് പരിധികൾ മാറും; ഡയാലിസിസ് ചെയ്യുന്നവർക്ക് കൂടുതൽ പ്രോട്ടീൻ ആണ് വേണ്ടത്, കുറവല്ല.'] },

  { id: 'stone', grp: 'cond', icon: '💎', name: ['Kidney stones', 'മൂത്രക്കല്ല്'],
    desc: ['Lots of water, normal calcium with meals (it binds oxalate), citrus for citrate, and less salt, high-oxalate greens and meat.',
      'ധാരാളം വെള്ളം, ഭക്ഷണത്തോടൊപ്പം സാധാരണ കാൽസ്യം (ഇത് ഓക്സലേറ്റിനെ പിടിച്ചുനിർത്തും), സിട്രേറ്റിനായി നാരങ്ങാവർഗം; ഉപ്പ്, ഓക്സലേറ്റ് കൂടിയ ഇലകൾ, ഇറച്ചി എന്നിവ കുറച്ച്.'],
    max: { na: 1800 }, salt: 3, focus: { ca: 1.3, water: 1 },
    prefer: ['lemon', 'mosambi', 'orange', 'curd', 'milk', 'buttermilk', 'tendercoconut', 'cucumber', 'ashgourd', 'bottlegourd', 'bananastem', 'watermelon'],
    blockTags: [...TAGS_JUNK, 'beef', 'chocolate', 'palak'],
    avoid: [[['spinach', 'chembila', 'beetroot', 'cocoa', 'almond', 'cashew', 'tea'], 'High in oxalate', 'ഓക്സലേറ്റ് കൂടുതൽ'],
      [['beef', 'mutton', 'chickenliver'], 'Large amounts of meat raise uric acid and calcium in urine', 'ഇറച്ചി കൂടുതലായാൽ മൂത്രത്തിൽ യൂറിക് ആസിഡും കാൽസ്യവും കൂടും']],
    tips: [['Drink 2.5–3 litres a day so that urine stays pale. Lemon water (nimbu-pani without sugar) helps prevent stones.', 'മൂത്രം തെളിഞ്ഞിരിക്കാൻ ദിവസം 2.5–3 ലിറ്റർ വെള്ളം. പഞ്ചസാരയില്ലാത്ത നാരങ്ങാവെള്ളം കല്ല് തടയാൻ സഹായിക്കും.'],
      ['Do NOT cut out milk and curd: low calcium actually increases oxalate stones.', 'പാലും തൈരും ഒഴിവാക്കരുത്: കാൽസ്യം കുറഞ്ഞാൽ ഓക്സലേറ്റ് കല്ല് കൂടുകയാണ് ചെയ്യുക.'],
      ['Banana-stem juice is a safe traditional drink, but there is no proof it dissolves stones.', 'വാഴപ്പിണ്ടി ജ്യൂസ് സുരക്ഷിതമായ പരമ്പരാഗത പാനീയമാണ്, പക്ഷേ കല്ല് അലിയിക്കുമെന്നതിന് തെളിവില്ല.']],
    caution: ['Severe pain, fever or blood in urine needs a doctor. Stone type (calcium, uric acid) changes the diet.', 'കടുത്ത വേദന, പനി, മൂത്രത്തിൽ രക്തം എന്നിവയ്ക്ക് ഡോക്ടറെ കാണുക. കല്ലിന്റെ തരം അനുസരിച്ച് ഭക്ഷണം മാറും.'] },

  { id: 'fattyliver', grp: 'cond', icon: '🫁', name: ['Fatty liver', 'ഫാറ്റി ലിവർ'],
    desc: ['Gradual weight loss with fewer calories, no sugar or refined flour, more fibre, omega-3 fish and vegetables, and zero alcohol.',
      'കലോറി കുറച്ച് സാവധാനം ഭാരം കുറയ്ക്കൽ, പഞ്ചസാരയും മൈദയും ഇല്ല, കൂടുതൽ നാര്, ഒമേഗ-3 മീൻ, പച്ചക്കറി; മദ്യം ഒട്ടും വേണ്ട.'],
    t: { kcal: 0.85, protein: 1.1, fiber: 1.3 }, focus: { fiber: 2, omega3: 2, protein: 1.3 },
    prefer: ['oats', 'sardine', 'mackerel', 'flax', 'walnut', 'greenamaranth', 'cabbage', 'cauliflower', 'broccoli', 'garlic', 'greengram', 'egg', 'curd', 'guava', 'amla'],
    preferTags: ['salad', 'soup', 'thoran', 'fish', 'oats', 'sprouts'],
    blockTags: [...TAGS_JUNK, ...TAGS_SWEET, 'biryani', 'fried rice', 'beef', 'butter masala', 'payasam', 'smoothie'],
    avoid: [AV_SUGAR, AV_MAIDA, [['beef', 'mutton', 'pork', 'cheese', 'coconutmilk', 'ghee'], 'Saturated fat adds to liver fat', 'പൂരിത കൊഴുപ്പ് കരളിലെ കൊഴുപ്പ് കൂട്ടും']],
    tips: [['Losing 7–10% of body weight can reverse fatty liver. Walk 45 minutes a day.', 'ശരീരഭാരത്തിന്റെ 7–10% കുറച്ചാൽ ഫാറ്റി ലിവർ മാറ്റാം. ദിവസം 45 മിനിറ്റ് നടക്കുക.'],
      ['Avoid soft drinks, packaged juices and bakery sweets: fructose goes straight to liver fat.', 'സോഫ്റ്റ് ഡ്രിങ്ക്, പാക്കറ്റ് ജ്യൂസ്, ബേക്കറി മധുരം എന്നിവ ഒഴിവാക്കുക: ഫ്രക്ടോസ് നേരെ കരളിലെ കൊഴുപ്പായി മാറും.']],
    caution: ['No alcohol at all. Do not take herbal "liver tonics" without a doctor.', 'മദ്യം ഒട്ടും പാടില്ല. ഡോക്ടറുടെ നിർദ്ദേശമില്ലാതെ "ലിവർ ടോണിക്" പച്ചമരുന്നുകൾ കഴിക്കരുത്.'] },

  { id: 'anaemia', grp: 'cond', icon: '🩸', name: ['Anaemia (low haemoglobin)', 'വിളർച്ച (ഹീമോഗ്ലോബിൻ കുറവ്)'],
    desc: ['Extra iron, folate and vitamin B12, with vitamin C at the same meal to boost iron absorption, and no tea or coffee with meals.',
      'കൂടുതൽ ഇരുമ്പ്, ഫോളേറ്റ്, വിറ്റാമിൻ B12; ഇരുമ്പ് ആഗിരണം കൂട്ടാൻ അതേ ഭക്ഷണത്തിൽ വിറ്റാമിൻ C; ഭക്ഷണത്തോടൊപ്പം ചായയോ കാപ്പിയോ വേണ്ട.'],
    t: { fe: 1.25, b9: 1.2, b12: 1.2, vitC: 1.3 }, focus: { fe: 3, b12: 2, b9: 1.8, vitC: 1.3 },
    prefer: ['chickenliver', 'clams', 'sardine', 'beef', 'mutton', 'egg', 'moringa', 'greenamaranth', 'agathi', 'ragi', 'greengram', 'horsegram', 'sesame', 'dates', 'amla', 'guava', 'lemon', 'pumpkinseed'],
    preferTags: ['ragi', 'muthira', 'sprouts', 'fish', 'mathi'],
    blockTags: TAGS_JUNK,
    sides: { L: [['lemon', 10], ['amla', 30]], D: [['lemon', 10]], S: [['dates', 30], ['sesame', 10], ['guava', 100]] },
    avoid: [[['tea'], 'Tea and coffee block iron absorption: drink them at least 1 hour away from meals', 'ചായയും കാപ്പിയും ഇരുമ്പ് ആഗിരണം തടയും: ഭക്ഷണത്തിൽ നിന്ന് ഒരു മണിക്കൂർ മാറി മാത്രം']],
    tips: [['Squeeze lemon on dal and greens, or eat amla/guava with meals: vitamin C can double iron absorption.', 'പരിപ്പിലും ചീരയിലും നാരങ്ങ പിഴിയുക, അല്ലെങ്കിൽ ഭക്ഷണത്തോടൊപ്പം നെല്ലിക്ക/പേരയ്ക്ക: വിറ്റാമിൻ C ഇരുമ്പ് ആഗിരണം ഇരട്ടിയാക്കും.'],
      ['Cook in an iron kadai; take deworming tablets every 6 months.', 'ഇരുമ്പ് ചീനച്ചട്ടിയിൽ പാചകം ചെയ്യുക; 6 മാസത്തിലൊരിക്കൽ വിരയിളക്കൽ ഗുളിക.'],
      ['Vegetarians: ask a doctor to check vitamin B12.', 'സസ്യാഹാരികൾ: വിറ്റാമിൻ B12 പരിശോധിക്കാൻ ഡോക്ടറോട് ആവശ്യപ്പെടുക.']],
    caution: ['Food alone corrects anaemia slowly. Take the iron tablets your doctor prescribes, and find the cause (heavy periods, worms, piles, ulcers).', 'ഭക്ഷണം കൊണ്ട് മാത്രം വിളർച്ച മാറാൻ സമയമെടുക്കും. ഡോക്ടർ നൽകുന്ന അയൺ ഗുളിക കഴിക്കുക, കാരണം (അമിത ആർത്തവം, വിര, പൈൽസ്, അൾസർ) കണ്ടെത്തുക.'] },

  { id: 'thyroid', grp: 'cond', icon: '🦋', name: ['Thyroid (hypothyroidism)', 'തൈറോയ്ഡ് (ഹൈപ്പോതൈറോയ്ഡിസം)'],
    desc: ['Enough iodine (iodised salt, fish, egg, milk), selenium and zinc, a weight-friendly balanced diet, and correct timing of the thyroid tablet.',
      'ആവശ്യത്തിന് അയഡിൻ (അയഡിൻ ഉപ്പ്, മീൻ, മുട്ട, പാൽ), സെലീനിയം, സിങ്ക്; ഭാരം നിയന്ത്രിക്കുന്ന സമീകൃത ഭക്ഷണം; തൈറോയ്ഡ് ഗുളിക ശരിയായ സമയത്ത്.'],
    t: { kcal: 0.95 }, focus: { iodine: 2, se: 2, zn: 1.5, fe: 1.3 },
    prefer: ['sardine', 'mackerel', 'prawns', 'anchovy', 'egg', 'milk', 'curd', 'mustard', 'sunflowerseed', 'pumpkinseed', 'greengram', 'chicken'],
    preferTags: ['fish', 'egg', 'seafood'],
    blockTags: [...TAGS_JUNK, 'sweets', 'candy'],
    avoid: [[['soybean'], 'Soy reduces absorption of the thyroid tablet; keep it at least 4 hours apart', 'സോയ തൈറോയ്ഡ് ഗുളികയുടെ ആഗിരണം കുറയ്ക്കും; കുറഞ്ഞത് 4 മണിക്കൂർ ഇടവേള വേണം'], [['sugar', 'bananachips'], 'Extra calories make weight gain worse', 'അധിക കലോറി ഭാരം കൂട്ടും']],
    tips: [['Take the thyroxine tablet on an empty stomach with water, 30–60 minutes before breakfast or tea.', 'തൈറോക്സിൻ ഗുളിക വെറുംവയറ്റിൽ വെള്ളത്തോടൊപ്പം, പ്രാതലിനോ ചായയ്ക്കോ 30–60 മിനിറ്റ് മുമ്പ്.'],
      ['Keep calcium or iron tablets, milk and soy 4 hours away from it.', 'കാൽസ്യം/അയൺ ഗുളിക, പാൽ, സോയ എന്നിവ 4 മണിക്കൂർ മാറ്റി കഴിക്കുക.'],
      ['Cabbage and cauliflower are fine when cooked.', 'കാബേജും കോളിഫ്ലവറും വേവിച്ചാൽ പ്രശ്നമില്ല.']],
    caution: ['Diet cannot replace thyroid tablets. Check TSH as your doctor advises.', 'ഭക്ഷണം തൈറോയ്ഡ് ഗുളികയ്ക്ക് പകരമല്ല. ഡോക്ടർ പറയുന്നതുപോലെ TSH പരിശോധിക്കുക.'] },

  { id: 'pcos', grp: 'cond', icon: '🌸', name: ['PCOS / PCOD', 'PCOS / PCOD'],
    desc: ['Low-glycaemic, high-fibre, higher-protein meals that steady insulin, with modest calorie reduction and healthy fats.',
      'ഇൻസുലിൻ നിയന്ത്രിക്കുന്ന, നാരും പ്രോട്ടീനും കൂടിയ, സാവധാനം ദഹിക്കുന്ന ഭക്ഷണം; ചെറിയ കലോറി കുറവും ആരോഗ്യകരമായ കൊഴുപ്പും.'],
    t: { kcal: 0.9, protein: 1.2, fiber: 1.3 }, focus: { fiber: 2, protein: 1.5, mg: 1.3, zn: 1.3 },
    prefer: ['oats', 'ragi', 'greengram', 'chickpea', 'flax', 'pumpkinseed', 'cinnamon', 'greenamaranth', 'egg', 'sardine', 'curd', 'walnut', 'almond', 'guava'],
    preferTags: ['ragi', 'oats', 'sprouts', 'salad', 'millet'],
    blockTags: [...TAGS_JUNK, ...TAGS_SWEET, 'payasam', 'biryani'],
    avoid: [AV_SUGAR, AV_MAIDA],
    tips: [['Losing even 5–10% of weight can restore regular periods.', 'ഭാരത്തിന്റെ 5–10% കുറച്ചാൽ പോലും ആർത്തവം ക്രമമാകാം.'],
      ['Exercise 30–45 minutes most days (walking plus some strength training), sleep 7–8 hours.', 'മിക്ക ദിവസവും 30–45 മിനിറ്റ് വ്യായാമം (നടത്തവും ശക്തി വ്യായാമവും), 7–8 മണിക്കൂർ ഉറക്കം.']],
    caution: ['Consult a gynaecologist for irregular periods, acne or excess hair growth.', 'ക്രമംതെറ്റിയ ആർത്തവം, മുഖക്കുരു, അമിത രോമവളർച്ച എന്നിവയ്ക്ക് ഗൈനക്കോളജിസ്റ്റിനെ കാണുക.'] },

  { id: 'gout', grp: 'cond', icon: '🦶', name: ['High uric acid / gout', 'യൂറിക് ആസിഡ് / ഗൗട്ട്'],
    desc: ['Low-purine foods: avoid organ meat, red meat and many seafoods; favour low-fat milk, curd, vegetables, cereals and vitamin C fruits, with lots of water.',
      'പ്യൂറിൻ കുറഞ്ഞ ഭക്ഷണം: കരൾ, ചുവന്ന ഇറച്ചി, പല കടൽവിഭവങ്ങൾ എന്നിവ ഒഴിവാക്കുക; പാൽ, തൈര്, പച്ചക്കറി, ധാന്യങ്ങൾ, വിറ്റാമിൻ C പഴങ്ങൾ, ധാരാളം വെള്ളം.'],
    focus: { vitC: 1.5 },
    prefer: ['milk', 'curd', 'buttermilk', 'egg', 'amla', 'guava', 'orange', 'cucumber', 'ashgourd', 'cabbage', 'whiterice', 'mattarice', 'ragi', 'banana'],
    blockTags: [...TAGS_JUNK, 'seafood', 'prawn', 'mussels', 'beef', 'kakka', 'duck', 'mathi', 'sardine'],
    avoid: [[['chickenliver', 'beef', 'mutton', 'pork', 'duck'], 'Organ and red meats are very high in purines', 'കരളിലും ചുവന്ന ഇറച്ചിയിലും പ്യൂറിൻ വളരെ കൂടുതൽ'],
      [['sardine', 'anchovy', 'mackerel', 'prawns', 'mussels', 'clams', 'crab', 'tuna'], 'High-purine seafood', 'പ്യൂറിൻ കൂടിയ കടൽവിഭവങ്ങൾ'],
      [['sugar', 'honey'], 'Fructose (sugar, sweet drinks) raises uric acid', 'ഫ്രക്ടോസ് (പഞ്ചസാര, മധുരപാനീയങ്ങൾ) യൂറിക് ആസിഡ് കൂട്ടും']],
    tips: [['Drink 2.5–3 litres of water a day; avoid alcohol, especially beer.', 'ദിവസം 2.5–3 ലിറ്റർ വെള്ളം; മദ്യം, പ്രത്യേകിച്ച് ബിയർ, ഒഴിവാക്കുക.'],
      ['Dals and vegetables like spinach or mushroom are fine in normal amounts; they do not trigger gout like meat does.', 'പരിപ്പും ചീര, കൂൺ പോലുള്ള പച്ചക്കറികളും സാധാരണ അളവിൽ പ്രശ്നമില്ല; ഇറച്ചി പോലെ ഗൗട്ട് ഉണ്ടാക്കില്ല.'],
      ['Lose weight slowly; fasting and crash diets raise uric acid.', 'ഭാരം സാവധാനം കുറയ്ക്കുക; ഉപവാസവും കടുത്ത ഡയറ്റും യൂറിക് ആസിഡ് കൂട്ടും.']],
    caution: ['A hot, swollen joint needs a doctor. Continue uric-acid medicine as prescribed.', 'ചൂടുള്ള, നീരുവന്ന സന്ധിക്ക് ഡോക്ടറെ കാണുക. യൂറിക് ആസിഡ് മരുന്ന് നിർദ്ദേശപ്രകാരം തുടരുക.'] },

  { id: 'acidity', grp: 'cond', icon: '🔥', name: ['Acidity / gastritis', 'അസിഡിറ്റി / ഗ്യാസ്ട്രൈറ്റിസ്'],
    desc: ['Small, regular, mildly spiced meals; soothing foods like banana, curd, buttermilk, rice kanji and ash gourd; no fried, very spicy or late-night food.',
      'ചെറിയ, കൃത്യസമയത്തുള്ള, എരിവ് കുറഞ്ഞ ഭക്ഷണം; പഴം, തൈര്, മോര്, കഞ്ഞി, കുമ്പളങ്ങ പോലുള്ള ശമനമുള്ളവ; വറുത്തതും എരിവേറിയതും രാത്രി വൈകിയുള്ളതും വേണ്ട.'],
    focus: {},
    prefer: ['banana', 'papaya', 'curd', 'buttermilk', 'oats', 'whiterice', 'ashgourd', 'cucumber', 'bottlegourd', 'tendercoconut', 'cumin', 'fennel', 'moongdal'],
    preferTags: ['kanji', 'light food', 'idli', 'porridge', 'stew', 'soup'],
    blockTags: [...TAGS_JUNK, ...TAGS_HEAVY, 'chocolate', 'cold coffee', 'chaat', 'bhel'],
    avoid: [AV_SPICY, [['tea', 'cocoa'], 'Tea, coffee and chocolate relax the food-pipe valve', 'ചായ, കാപ്പി, ചോക്ലേറ്റ് എന്നിവ അന്നനാളത്തിന്റെ വാൽവ് അയയ്ക്കും'], [['bananachips', 'rawmango', 'pineapple', 'tamarind'], 'Fried or very sour foods trigger heartburn', 'വറുത്തതും പുളി കൂടിയതും നെഞ്ചെരിച്ചിൽ ഉണ്ടാക്കും']],
    tips: [['Eat every 3–4 hours in small amounts. Do not lie down for 2–3 hours after eating; have dinner early.', '3–4 മണിക്കൂർ ഇടവിട്ട് ചെറിയ അളവിൽ കഴിക്കുക. ഭക്ഷണശേഷം 2–3 മണിക്കൂർ കിടക്കരുത്; നേരത്തെ അത്താഴം.'],
      ['Raise the head of the bed; avoid smoking and alcohol. Jeera or fennel water after meals soothes.', 'കട്ടിലിന്റെ തലഭാഗം ഉയർത്തുക; പുകവലിയും മദ്യവും ഒഴിവാക്കുക. ഭക്ഷണശേഷം ജീരകവെള്ളമോ പെരുംജീരകവെള്ളമോ ആശ്വാസം നൽകും.']],
    caution: ['See a doctor for black stools, vomiting blood, difficulty swallowing, weight loss or pain lasting more than 2 weeks (H. pylori, ulcer).', 'കറുത്ത മലം, രക്തം ഛർദ്ദിക്കൽ, വിഴുങ്ങാൻ പ്രയാസം, ഭാരക്കുറവ്, 2 ആഴ്ചയിലധികം വേദന എന്നിവയ്ക്ക് ഡോക്ടറെ കാണുക (H. pylori, അൾസർ).'] },

  { id: 'constipation', grp: 'cond', icon: '🌾', name: ['Constipation & gut health', 'മലബന്ധം, ദഹനാരോഗ്യം'],
    desc: ['Plenty of fibre (fruit, greens, whole grains, dals), water, and probiotic curd or buttermilk every day.',
      'ധാരാളം നാര് (പഴം, ഇലക്കറി, മുഴുധാന്യം, പരിപ്പ്), വെള്ളം, ദിവസവും പ്രോബയോട്ടിക് തൈരോ മോരോ.'],
    t: { fiber: 1.4 }, focus: { fiber: 3, mg: 1.3 },
    prefer: ['papaya', 'guava', 'banana', 'ragi', 'oats', 'flax', 'chia', 'greenamaranth', 'moringa', 'greengram', 'horsegram', 'bananastem', 'curd', 'buttermilk', 'raisins', 'brokenwheat'],
    preferTags: ['ragi', 'oats', 'sprouts', 'thoran', 'salad', 'millet'],
    blockTags: [...TAGS_JUNK, 'pizza', 'burger', 'noodles', 'cookies'],
    sides: { B: [['papaya', 150]], S: [['guava', 100], ['raisins', 20]], L: [['buttermilk', 200]] },
    avoid: [AV_MAIDA, [['cheese', 'bananachips'], 'Low-fibre, fatty foods slow the gut', 'നാര് കുറഞ്ഞ, കൊഴുപ്പുള്ളവ ദഹനം മന്ദമാക്കും']],
    tips: [['Increase fibre slowly over 2 weeks and drink 2.5–3 litres of water, or fibre can bloat you.', '2 ആഴ്ച കൊണ്ട് പതുക്കെ നാര് കൂട്ടുക, 2.5–3 ലിറ്റർ വെള്ളം കുടിക്കുക; ഇല്ലെങ്കിൽ വയർ വീർക്കാം.'],
      ['Soaked raisins or a ripe papaya in the morning, and a daily walk, help regularity.', 'രാവിലെ കുതിർത്ത ഉണക്കമുന്തിരിയോ പഴുത്ത പപ്പായയോ, ദിവസവും നടത്തം, ശോധന ക്രമമാക്കും.']],
    caution: ['Blood in stool, weight loss, or a new change in bowel habit after 45 needs a doctor.', 'മലത്തിൽ രക്തം, ഭാരക്കുറവ്, 45 വയസ്സിനു ശേഷം ശോധനയിൽ പുതിയ മാറ്റം എന്നിവയ്ക്ക് ഡോക്ടറെ കാണുക.'] },

  { id: 'bones', grp: 'cond', icon: '🦴', name: ['Bone & joint health (osteoporosis)', 'എല്ല്, സന്ധി ആരോഗ്യം (ഓസ്റ്റിയോപൊറോസിസ്)'],
    desc: ['Extra calcium, vitamin D, magnesium, vitamin K and protein: milk, curd, ragi, sesame, small fish eaten with bones, and green leaves.',
      'കൂടുതൽ കാൽസ്യം, വിറ്റാമിൻ D, മഗ്നീഷ്യം, വിറ്റാമിൻ K, പ്രോട്ടീൻ: പാൽ, തൈര്, റാഗി, എള്ള്, മുള്ളോടെ കഴിക്കുന്ന ചെറുമീൻ, ഇലക്കറി.'],
    t: { ca: 1.2, protein: 1.1 }, max: { na: 2000 }, focus: { ca: 3, mg: 1.5, vitK: 1.3, protein: 1.3, vitD: 1 },
    prefer: ['milk', 'curd', 'ragi', 'sesame', 'agathi', 'sardine', 'anchovy', 'paneer', 'moringa', 'amaranth', 'greenamaranth', 'almond', 'chekkurmanis', 'ponnankanni', 'egg'],
    preferTags: ['ragi', 'paneer', 'fish', 'mathi', 'chikki'],
    blockTags: TAGS_JUNK,
    sides: { B: [['milk', 200]], S: [['sesame', 10], ['milk', 200]], D: [['curd', 100]] },
    avoid: [[['tea'], 'Too much tea/coffee increases calcium loss (keep to 2 cups)', 'അമിത ചായ/കാപ്പി കാൽസ്യം നഷ്ടം കൂട്ടും (2 കപ്പ് മതി)'], [['bananachips', 'cheese'], 'Extra salt pulls calcium out in urine', 'അധിക ഉപ്പ് മൂത്രത്തിലൂടെ കാൽസ്യം നഷ്ടപ്പെടുത്തും']],
    tips: [['Get 20–30 minutes of mid-morning sun on arms and legs for vitamin D.', 'വിറ്റാമിൻ D-ക്കായി 20–30 മിനിറ്റ് രാവിലത്തെ വെയിൽ കൈകാലുകളിൽ ഏൽക്കുക.'],
      ['Weight-bearing exercise (walking, stairs, light weights) builds bone.', 'ഭാരം താങ്ങുന്ന വ്യായാമം (നടത്തം, പടികൾ, ചെറിയ ഭാരം) എല്ലിനെ ബലപ്പെടുത്തും.'],
      ['Eat netholi and mathi with their soft bones for calcium.', 'കാൽസ്യത്തിനായി നത്തോലിയും മത്തിയും മൃദുവായ മുള്ളോടെ കഴിക്കുക.']],
    caution: ['Women after menopause and adults over 60 should ask a doctor about a bone-density test and calcium/vitamin D tablets.', 'ആർത്തവവിരാമം കഴിഞ്ഞ സ്ത്രീകളും 60 കഴിഞ്ഞവരും ബോൺ ഡെൻസിറ്റി പരിശോധനയെക്കുറിച്ചും കാൽസ്യം/വിറ്റാമിൻ D ഗുളികകളെക്കുറിച്ചും ഡോക്ടറോട് ചോദിക്കുക.'] },

  /* ---------------- Illness & recovery ---------------- */
  { id: 'fever', grp: 'ill', icon: '🤒', name: ['Fever / viral infection', 'പനി / വൈറൽ അണുബാധ'],
    desc: ['Light, easy-to-digest meals (kanji, parippu, idli), lots of fluids, and extra protein, vitamin C and zinc for the immune system. No fried, spicy or heavy food.',
      'ലഘുവായ, എളുപ്പം ദഹിക്കുന്ന ഭക്ഷണം (കഞ്ഞി, പരിപ്പ്, ഇഡ്ഡലി), ധാരാളം ദ്രാവകങ്ങൾ, പ്രതിരോധശേഷിക്കായി അധിക പ്രോട്ടീൻ, വിറ്റാമിൻ C, സിങ്ക്. വറുത്തതും എരിവുള്ളതും കനത്തതും വേണ്ട.'],
    t: { protein: 1.15, vitC: 1.5, water: 1.2 }, focus: { vitC: 2, zn: 1.8, protein: 1.5, vitA: 1.3 },
    prefer: ['mattarice', 'whiterice', 'moongdal', 'greengram', 'tendercoconut', 'buttermilk', 'curd', 'banana', 'orange', 'mosambi', 'guava', 'papaya', 'ginger', 'tulsi', 'pepper', 'egg', 'amla'],
    preferTags: ['kanji', 'light food', 'idli', 'porridge', 'soup', 'stew', 'light dinner'],
    blockTags: [...TAGS_JUNK, ...TAGS_HEAVY, 'ice cream', 'frozen dessert', 'chaat', 'bhel', 'salad'],
    sides: { B: [['orange', 130]], S: [['tendercoconut', 250], ['mosambi', 150]], L: [['buttermilk', 200]] },
    avoid: [AV_SPICY, AV_REDMEAT, [['bananachips', 'cheese', 'maida'], 'Fried and heavy foods are hard to digest during fever', 'പനി സമയത്ത് വറുത്തതും കനത്തതും ദഹിക്കാൻ പ്രയാസം']],
    tips: [['Drink every hour: kanji water, tender coconut, buttermilk, ORS, dal water, soups. Urine should stay pale.', 'മണിക്കൂർ ഇടവിട്ട് കുടിക്കുക: കഞ്ഞിവെള്ളം, കരിക്ക്, മോര്, ORS, പരിപ്പുവെള്ളം, സൂപ്പ്. മൂത്രം തെളിഞ്ഞിരിക്കണം.'],
      ['Moong-dal kanji with a little ghee is ideal. Eat small amounts often, even without appetite.', 'അല്പം നെയ്യൊഴിച്ച ചെറുപയർ പരിപ്പ് കഞ്ഞി ഉത്തമം. വിശപ്പില്ലെങ്കിലും ചെറിയ അളവിൽ ഇടയ്ക്കിടെ കഴിക്കുക.'],
      ['Ginger–tulsi–pepper tea (chukku kappi) eases the throat. Rest well.', 'ഇഞ്ചി-തുളസി-കുരുമുളക് ചായ (ചുക്കുകാപ്പി) തൊണ്ടയ്ക്ക് ആശ്വാസം. നന്നായി വിശ്രമിക്കുക.']],
    caution: ['In Kerala, fever may be dengue, leptospirosis (eli pani) or typhoid. See a doctor if fever lasts over 2 days, or for bleeding, severe stomach pain, repeated vomiting, drowsiness or low urine. Do not take ibuprofen or aspirin for suspected dengue; papaya-leaf juice is not a proven treatment.',
      'കേരളത്തിൽ പനി ഡെങ്കി, എലിപ്പനി, ടൈഫോയ്ഡ് എന്നിവയാകാം. 2 ദിവസത്തിലധികം നീളുന്ന പനി, രക്തസ്രാവം, കടുത്ത വയറുവേദന, ആവർത്തിച്ചുള്ള ഛർദ്ദി, മയക്കം, മൂത്രം കുറയൽ എന്നിവയ്ക്ക് ഡോക്ടറെ കാണുക. ഡെങ്കി സംശയിക്കുമ്പോൾ ഐബുപ്രോഫെൻ, ആസ്പിരിൻ കഴിക്കരുത്; പപ്പായ ഇല ജ്യൂസ് തെളിയിക്കപ്പെട്ട ചികിത്സയല്ല.'] },

  { id: 'weakness', grp: 'ill', icon: '😮‍💨', name: ['Weakness & tiredness', 'ക്ഷീണവും തളർച്ചയും'],
    desc: ['Steady energy from whole grains, plus extra protein, iron, vitamin B12, folate and other B vitamins, and good hydration.',
      'മുഴുധാന്യങ്ങളിൽ നിന്ന് സ്ഥിരമായ ഊർജം; കൂടുതൽ പ്രോട്ടീൻ, ഇരുമ്പ്, വിറ്റാമിൻ B12, ഫോളേറ്റ്, മറ്റ് B വിറ്റാമിനുകൾ; ആവശ്യത്തിന് വെള്ളം.'],
    t: { protein: 1.2, fe: 1.15, b12: 1.2 }, focus: { protein: 1.8, fe: 2, b12: 2, b9: 1.5, b1: 1.3, mg: 1.3 },
    prefer: ['egg', 'milk', 'dates', 'banana', 'ragi', 'greengram', 'peanut', 'sardine', 'chickenliver', 'chicken', 'almond', 'moringa', 'curd', 'oats'],
    preferTags: ['protein', 'egg', 'ragi', 'fish', 'sprouts'],
    blockTags: TAGS_JUNK,
    sides: { B: [['egg', 50], ['banana', 100]], S: [['dates', 30], ['peanut', 20], ['milk', 200]] },
    avoid: [[['sugar', 'bananachips'], 'Sugar gives a quick high and then a crash', 'പഞ്ചസാര പെട്ടെന്ന് ഉന്മേഷവും പിന്നെ തളർച്ചയും ഉണ്ടാക്കും']],
    tips: [['Never skip breakfast. Eat something with protein every 3–4 hours.', 'പ്രാതൽ ഒഴിവാക്കരുത്. 3–4 മണിക്കൂർ ഇടവിട്ട് പ്രോട്ടീനുള്ള എന്തെങ്കിലും കഴിക്കുക.'],
      ['Sleep 7–8 hours and drink enough water: mild dehydration itself causes tiredness.', '7–8 മണിക്കൂർ ഉറങ്ങുക, ആവശ്യത്തിന് വെള്ളം കുടിക്കുക: ചെറിയ നിർജലീകരണം പോലും ക്ഷീണം ഉണ്ടാക്കും.']],
    caution: ['Tiredness lasting more than 2–3 weeks needs blood tests: haemoglobin, sugar, thyroid, vitamin B12 and vitamin D.', '2–3 ആഴ്ചയിലധികം നീളുന്ന ക്ഷീണത്തിന് രക്തപരിശോധന വേണം: ഹീമോഗ്ലോബിൻ, ഷുഗർ, തൈറോയ്ഡ്, വിറ്റാമിൻ B12, വിറ്റാമിൻ D.'] },

  { id: 'diarrhoea', grp: 'ill', icon: '🚽', name: ['Diarrhoea / upset stomach', 'വയറിളക്കം / വയറുവേദന'],
    desc: ['Fluids and salts first (ORS, kanji water, tender coconut), then bland, low-fibre foods: rice kanji, idli, banana, curd, moong dal, boiled potato.',
      'ആദ്യം ദ്രാവകങ്ങളും ലവണങ്ങളും (ORS, കഞ്ഞിവെള്ളം, കരിക്ക്), പിന്നെ എരിവും നാരും കുറഞ്ഞ ഭക്ഷണം: കഞ്ഞി, ഇഡ്ഡലി, പഴം, തൈര്, ചെറുപയർ പരിപ്പ്, പുഴുങ്ങിയ ഉരുളക്കിഴങ്ങ്.'],
    t: { kcal: 0.9, fiber: 0.6, water: 1.3 }, focus: { k: 1.5, zn: 1.5 },
    prefer: ['whiterice', 'banana', 'rawbanana', 'curd', 'buttermilk', 'tendercoconut', 'moongdal', 'potato', 'apple', 'arrowroot', 'pomegranate', 'riceflour'],
    preferTags: ['kanji', 'light food', 'idli', 'porridge'],
    blockTags: [...TAGS_JUNK, ...TAGS_HEAVY, ...TAGS_SWEET, 'salad', 'sprouts', 'chaat', 'bhel', 'smoothie', 'rajma', 'muthira', 'soya', 'seafood', 'mussels', 'prawn'],
    avoid: [[['milk', 'buffalomilk', 'cheese'], 'Milk is hard to digest for a few days (curd and buttermilk are fine)', 'കുറച്ച് ദിവസം പാൽ ദഹിക്കാൻ പ്രയാസം (തൈരും മോരും കുഴപ്പമില്ല)'], AV_SPICY, AV_REDMEAT,
      [['flax', 'chia', 'rajma', 'soybean', 'horsegram', 'bananachips', 'coconutmilk', 'raisins', 'dates'], 'High-fibre, gassy or fatty foods worsen loose stools', 'നാര്, ഗ്യാസ്, കൊഴുപ്പ് കൂടിയവ വയറിളക്കം കൂട്ടും']],
    tips: [['Give ORS after every loose stool. Children also need zinc tablets for 14 days (as advised by a doctor).', 'ഓരോ തവണ വയറിളകുമ്പോഴും ORS നൽകുക. കുട്ടികൾക്ക് 14 ദിവസം സിങ്ക് ഗുളികയും വേണം (ഡോക്ടറുടെ നിർദ്ദേശപ്രകാരം).'],
      ['Keep eating small, bland meals; starving slows recovery.', 'ചെറിയ, എരിവില്ലാത്ത ഭക്ഷണം തുടരുക; പട്ടിണി കിടന്നാൽ സുഖപ്പെടാൻ വൈകും.'],
      ['Drink only boiled water; wash hands before eating.', 'തിളപ്പിച്ച വെള്ളം മാത്രം കുടിക്കുക; കഴിക്കുന്നതിന് മുമ്പ് കൈ കഴുകുക.']],
    caution: ['Go to a hospital for blood in stool, high fever, very little urine, sunken eyes, drowsiness, or diarrhoea lasting more than 2 days (sooner for babies and elders).', 'മലത്തിൽ രക്തം, കടുത്ത പനി, മൂത്രം വളരെ കുറവ്, കണ്ണ് കുഴിയൽ, മയക്കം, 2 ദിവസത്തിലധികം വയറിളക്കം എന്നിവയ്ക്ക് ആശുപത്രിയിൽ പോകുക (കുഞ്ഞുങ്ങൾക്കും പ്രായമായവർക്കും നേരത്തെ).'] },

  { id: 'recovery', grp: 'ill', icon: '🩹', name: ['After surgery / wound healing', 'ശസ്ത്രക്രിയയ്ക്ക് ശേഷം / മുറിവുണങ്ങൽ'],
    desc: ['Much more protein, plus vitamin C, zinc, vitamin A and iron, which the body uses to rebuild tissue and fight infection.',
      'വളരെ കൂടുതൽ പ്രോട്ടീൻ; കൂടെ കോശങ്ങൾ പുനർനിർമ്മിക്കാനും അണുബാധ തടയാനും വേണ്ട വിറ്റാമിൻ C, സിങ്ക്, വിറ്റാമിൻ A, ഇരുമ്പ്.'],
    t: { protein: 1.5, vitC: 1.5, zn: 1.3 }, focus: { protein: 2.5, vitC: 2, zn: 2, vitA: 1.5, fe: 1.5 },
    prefer: ['egg', 'sardine', 'chicken', 'milk', 'paneer', 'curd', 'greengram', 'moongdal', 'guava', 'amla', 'orange', 'papaya', 'pumpkinseed', 'carrot', 'moringa'],
    preferTags: ['protein', 'egg', 'soup', 'fish', 'chicken soup', 'paneer'],
    blockTags: [...TAGS_JUNK, 'sweets', 'candy', 'cookies'],
    sides: { B: [['egg', 50], ['milk', 200]], S: [['guava', 100], ['paneer', 40]], D: [['egg', 50]] },
    avoid: [AV_SPICY, [['sugar', 'bananachips'], 'Sugar slows healing, especially in diabetics', 'പഞ്ചസാര മുറിവുണങ്ങുന്നത് വൈകിപ്പിക്കും, പ്രത്യേകിച്ച് പ്രമേഹരോഗികളിൽ']],
    tips: [['Fish and egg do NOT spoil wounds or cause pus: this is a myth. They speed healing.', 'മീനും മുട്ടയും മുറിവ് പഴുപ്പിക്കില്ല: അതൊരു തെറ്റിദ്ധാരണയാണ്. അവ മുറിവുണങ്ങൽ വേഗത്തിലാക്കും.'],
      ['Start with soft foods (kanji, idli, soups) and move to normal meals as your surgeon allows.', 'മൃദുവായ ഭക്ഷണം (കഞ്ഞി, ഇഡ്ഡലി, സൂപ്പ്) കൊണ്ട് തുടങ്ങി, സർജൻ അനുവദിക്കുന്നതനുസരിച്ച് സാധാരണ ഭക്ഷണത്തിലേക്ക് മാറുക.']],
    caution: ['Follow your surgeon\'s instructions first (for example after stomach or bowel surgery, fluids only at first).', 'സർജന്റെ നിർദ്ദേശങ്ങൾ ആദ്യം പാലിക്കുക (ഉദാ: വയറിലെ ശസ്ത്രക്രിയയ്ക്ക് ശേഷം ആദ്യം ദ്രാവകം മാത്രം).'] },

  /* ---------------- Life stages ---------------- */
  { id: 'pregnancy', grp: 'life', icon: '🤰', needs: 'preg', name: ['Pregnancy', 'ഗർഭകാലം'],
    desc: ['Extra iron, folate, calcium, protein, iodine, choline and omega-3 for the baby, with foods that are risky in pregnancy left out.',
      'കുഞ്ഞിനായി കൂടുതൽ ഇരുമ്പ്, ഫോളേറ്റ്, കാൽസ്യം, പ്രോട്ടീൻ, അയഡിൻ, കോളിൻ, ഒമേഗ-3; ഗർഭകാലത്ത് അപകടമുള്ള ഭക്ഷണങ്ങൾ ഒഴിവാക്കി.'],
    focus: { fe: 2, b9: 2, ca: 1.5, protein: 1.5, iodine: 1.5, omega3: 1.5, choline: 1.3 },
    prefer: ['sardine', 'mackerel', 'anchovy', 'egg', 'milk', 'curd', 'greengram', 'greenamaranth', 'moringa', 'ragi', 'sesame', 'dates', 'amla', 'guava', 'orange', 'walnut', 'paneer'],
    preferTags: ['ragi', 'fish', 'egg', 'sprouts', 'mathi'],
    blockTags: [...TAGS_JUNK, 'cold coffee'],
    sides: { B: [['milk', 200]], S: [['dates', 30], ['guava', 100]], D: [['milk', 200]] },
    avoid: [[['rawpapaya'], 'Raw (green) papaya latex can trigger contractions; ripe papaya is safe', 'പച്ച കപ്പളങ്ങയിലെ കറ ഗർഭപാത്രം ചുരുങ്ങാൻ ഇടയാക്കാം; പഴുത്ത പപ്പായ സുരക്ഷിതം'],
      AV_MERCURY,
      [['chickenliver'], 'Liver has very high vitamin A (retinol), which can harm the baby in large amounts', 'കരളിൽ വിറ്റാമിൻ A (റെറ്റിനോൾ) വളരെ കൂടുതൽ; അമിതമായാൽ കുഞ്ഞിന് ദോഷം'],
      [['tea'], 'Limit caffeine to 200 mg a day (about 2 cups of tea)', 'കഫീൻ ദിവസം 200 mg-ൽ (ഏകദേശം 2 കപ്പ് ചായ) കൂടരുത്']],
    tips: [['Take the iron–folic acid and calcium tablets from your doctor daily; food alone is not enough in pregnancy.', 'ഡോക്ടർ നൽകുന്ന അയൺ–ഫോളിക് ആസിഡ്, കാൽസ്യം ഗുളികകൾ ദിവസവും കഴിക്കുക; ഗർഭകാലത്ത് ഭക്ഷണം കൊണ്ട് മാത്രം മതിയാകില്ല.'],
      ['Eat small meals 5–6 times a day. Cook eggs, meat and fish fully; drink only boiled milk and water.', 'ദിവസം 5–6 തവണ ചെറിയ ഭക്ഷണം. മുട്ട, ഇറച്ചി, മീൻ എന്നിവ നന്നായി വേവിക്കുക; തിളപ്പിച്ച പാലും വെള്ളവും മാത്രം.'],
      ['Pineapple, ripe papaya, sesame and dates in normal amounts are safe; the old warnings are myths.', 'സാധാരണ അളവിൽ കൈതച്ചക്ക, പഴുത്ത പപ്പായ, എള്ള്, ഈന്തപ്പഴം എന്നിവ സുരക്ഷിതമാണ്; പഴയ വിലക്കുകൾ തെറ്റിദ്ധാരണകളാണ്.']],
    caution: ['No alcohol or smoking. Report bleeding, severe headache, swelling of face or reduced baby movements immediately.', 'മദ്യവും പുകവലിയും പാടില്ല. രക്തസ്രാവം, കടുത്ത തലവേദന, മുഖത്ത് നീര്, കുഞ്ഞിന്റെ അനക്കം കുറയൽ എന്നിവ ഉടൻ അറിയിക്കുക.'] },

  { id: 'lactation', grp: 'life', icon: '🤱', needs: 'lact', name: ['Breastfeeding mother', 'മുലയൂട്ടുന്ന അമ്മ'],
    desc: ['About 600 extra kcal a day, more protein, calcium, iodine, vitamin B12 and omega-3, and lots of fluids.',
      'ദിവസം ഏകദേശം 600 kcal അധികം, കൂടുതൽ പ്രോട്ടീൻ, കാൽസ്യം, അയഡിൻ, വിറ്റാമിൻ B12, ഒമേഗ-3, ധാരാളം ദ്രാവകങ്ങൾ.'],
    focus: { protein: 1.5, ca: 1.5, iodine: 1.5, omega3: 1.5, b12: 1.5 },
    prefer: ['milk', 'methiseed', 'methileaf', 'moringa', 'garlic', 'sardine', 'mackerel', 'egg', 'oats', 'sesame', 'greengram', 'ragi', 'almond', 'dates', 'curd'],
    preferTags: ['oats', 'ragi', 'fish', 'egg', 'kanji'],
    blockTags: TAGS_JUNK,
    sides: { B: [['milk', 200]], S: [['milk', 200], ['almond', 15], ['dates', 30]] },
    avoid: [AV_MERCURY, [['tea'], 'Caffeine passes into milk; keep to 2 cups a day', 'കഫീൻ മുലപ്പാലിൽ എത്തും; ദിവസം 2 കപ്പ് മതി']],
    tips: [['Drink a glass of water or milk every time you feed the baby.', 'കുഞ്ഞിനെ പാലൂട്ടുമ്പോഴെല്ലാം ഒരു ഗ്ലാസ് വെള്ളമോ പാലോ കുടിക്കുക.'],
      ['Traditional uluva (fenugreek), muringa and garlic are good foods; frequent feeding is what increases milk most.', 'പരമ്പരാഗതമായ ഉലുവ, മുരിങ്ങ, വെളുത്തുള്ളി എന്നിവ നല്ലതാണ്; ഇടയ്ക്കിടെ പാലൂട്ടുന്നതാണ് പാൽ കൂട്ടാൻ ഏറ്റവും സഹായിക്കുന്നത്.']],
    caution: ['No alcohol. Continue calcium and iron tablets for 6 months after delivery as advised.', 'മദ്യം പാടില്ല. പ്രസവശേഷം 6 മാസം നിർദ്ദേശപ്രകാരം കാൽസ്യം, അയൺ ഗുളികകൾ തുടരുക.'] },

  { id: 'kids', grp: 'life', icon: '🧒', needs: 'child', name: ['Growing children & teens', 'വളരുന്ന കുട്ടികളും കൗമാരക്കാരും'],
    desc: ['Calcium, protein, iron, zinc and vitamins A and D for growth, brain and immunity, with less sugar and junk food.',
      'വളർച്ച, ബുദ്ധി, പ്രതിരോധശേഷി എന്നിവയ്ക്ക് കാൽസ്യം, പ്രോട്ടീൻ, ഇരുമ്പ്, സിങ്ക്, വിറ്റാമിൻ A, D; പഞ്ചസാരയും ജങ്ക് ഫുഡും കുറച്ച്.'],
    focus: { ca: 2, protein: 1.5, fe: 1.8, zn: 1.5, vitA: 1.3 },
    prefer: ['milk', 'egg', 'ragi', 'banana', 'peanut', 'sardine', 'greengram', 'dates', 'curd', 'carrot', 'papaya', 'sesame', 'paneer', 'chicken'],
    preferTags: ['ragi', 'egg', 'milkshake', 'puttu', 'chikki'],
    blockTags: ['junk food', 'fries'],
    sides: { B: [['milk', 200], ['banana', 100]], S: [['peanut', 20], ['milk', 200]] },
    avoid: [[['sugar', 'bananachips'], 'Sugar and chips displace real food and cause tooth decay', 'പഞ്ചസാരയും ചിപ്സും യഥാർത്ഥ ഭക്ഷണത്തിന് പകരമാകുകയും പല്ല് കേടാക്കുകയും ചെയ്യും'], [['tea'], 'Tea with meals reduces iron absorption', 'ഭക്ഷണത്തോടൊപ്പം ചായ ഇരുമ്പ് ആഗിരണം കുറയ്ക്കും']],
    tips: [['A good breakfast before school improves attention. Pack fruit and nuts instead of bakery snacks.', 'സ്കൂളിന് മുമ്പുള്ള നല്ല പ്രാതൽ ശ്രദ്ധ കൂട്ടും. ബേക്കറിക്ക് പകരം പഴവും നട്സും കൊടുത്തുവിടുക.'],
      ['At least 1 hour of outdoor play daily (also gives vitamin D). Limit screen time.', 'ദിവസവും കുറഞ്ഞത് 1 മണിക്കൂർ പുറത്ത് കളി (വിറ്റാമിൻ D-യും ലഭിക്കും). സ്ക്രീൻ സമയം കുറയ്ക്കുക.'],
      ['Deworming every 6 months as per the school programme.', 'സ്കൂൾ പദ്ധതി പ്രകാരം 6 മാസത്തിലൊരിക്കൽ വിരയിളക്കൽ.']],
    caution: ['Track height and weight on a growth chart; poor growth needs a paediatrician.', 'ഉയരവും ഭാരവും ഗ്രോത്ത് ചാർട്ടിൽ രേഖപ്പെടുത്തുക; വളർച്ച കുറവാണെങ്കിൽ ശിശുരോഗ വിദഗ്ധനെ കാണുക.'] },

  { id: 'elderly', grp: 'life', icon: '👵', needs: 'senior', name: ['Elderly (60+)', 'പ്രായമായവർ (60+)'],
    desc: ['Soft, easy-to-chew meals with enough protein to keep muscle, plus calcium, vitamin D, vitamin B12 and fibre, and less salt.',
      'ചവയ്ക്കാൻ എളുപ്പമുള്ള മൃദുവായ ഭക്ഷണം; മസിൽ നിലനിർത്താൻ ആവശ്യത്തിന് പ്രോട്ടീൻ, കാൽസ്യം, വിറ്റാമിൻ D, B12, നാര്; ഉപ്പ് കുറച്ച്.'],
    t: { protein: 1.2 }, max: { na: 1800 }, salt: 3, focus: { protein: 1.8, ca: 1.8, b12: 1.8, fiber: 1.3 },
    prefer: ['ragi', 'milk', 'curd', 'egg', 'sardine', 'moongdal', 'oats', 'papaya', 'banana', 'greenamaranth', 'paneer', 'greengram', 'ashgourd'],
    preferTags: ['kanji', 'idli', 'porridge', 'ragi', 'soup', 'stew', 'light food'],
    blockTags: [...TAGS_JUNK, 'pizza', 'burger', 'roast', 'beef'],
    sides: { B: [['milk', 200]], D: [['curd', 100]], S: [['banana', 100]] },
    avoid: [[['bananachips', 'cheese'], 'Salty foods raise BP', 'ഉപ്പുള്ളവ BP കൂട്ടും'], [['beef', 'mutton', 'pork', 'duck'], 'Tough, fatty meats are hard to chew and digest', 'കടുപ്പമുള്ള, കൊഴുപ്പുള്ള ഇറച്ചി ചവയ്ക്കാനും ദഹിക്കാനും പ്രയാസം']],
    tips: [['Drink water on a schedule; thirst weakens with age.', 'ദാഹം തോന്നിയില്ലെങ്കിലും സമയം നോക്കി വെള്ളം കുടിക്കുക; പ്രായത്തോടെ ദാഹം കുറയും.'],
      ['Include protein (egg, dal, fish, curd) at every meal to prevent muscle loss and falls.', 'മസിൽ ക്ഷയവും വീഴ്ചയും തടയാൻ ഓരോ ഭക്ഷണത്തിലും പ്രോട്ടീൻ (മുട്ട, പരിപ്പ്, മീൻ, തൈര്).'],
      ['Ask the doctor to check vitamin B12 and vitamin D once a year.', 'വർഷത്തിലൊരിക്കൽ വിറ്റാമിൻ B12, D എന്നിവ പരിശോധിക്കാൻ ഡോക്ടറോട് ആവശ്യപ്പെടുക.']],
    caution: ['If on medicines for BP, diabetes, kidney or heart, combine this with the matching condition advice from your doctor.', 'BP, പ്രമേഹം, വൃക്ക, ഹൃദയം എന്നിവയ്ക്ക് മരുന്ന് കഴിക്കുന്നവർ ഡോക്ടറുടെ നിർദ്ദേശങ്ങളോടൊപ്പം ഇത് പിന്തുടരുക.'] },

  /* ---------------- Beauty & wellbeing ---------------- */
  { id: 'skin', grp: 'well', icon: '✨', name: ['Glowing skin', 'തിളങ്ങുന്ന ചർമ്മം'],
    desc: ['Vitamin C for collagen, vitamins A and E, zinc, selenium and omega-3 for repair, and plenty of water, with less sugar and fried food.',
      'കൊളാജന് വിറ്റാമിൻ C; കേടുപാട് തീർക്കാൻ വിറ്റാമിൻ A, E, സിങ്ക്, സെലീനിയം, ഒമേഗ-3; ധാരാളം വെള്ളം; പഞ്ചസാരയും വറുത്തതും കുറച്ച്.'],
    t: { vitC: 1.4, vitE: 1.2 }, focus: { vitC: 2, vitA: 1.8, vitE: 1.8, zn: 1.5, omega3: 1.5, se: 1.3 },
    prefer: ['amla', 'guava', 'orange', 'papaya', 'carrot', 'pumpkin', 'sweetpotato', 'tomato', 'almond', 'sunflowerseed', 'walnut', 'flax', 'sardine', 'mackerel', 'egg', 'curd', 'greenamaranth', 'tendercoconut', 'avocado'],
    preferTags: ['salad', 'fruit', 'fish', 'smoothie', 'sprouts'],
    blockTags: [...TAGS_JUNK, 'sweets', 'candy', 'chocolate', 'cookies'],
    sides: { B: [['papaya', 150]], S: [['guava', 100], ['almond', 15], ['tendercoconut', 250]], L: [['carrot', 60]] },
    avoid: [AV_SUGAR, AV_MAIDA],
    tips: [['Sunscreen and 7–8 hours of sleep do more for skin than any food.', 'ഏത് ഭക്ഷണത്തെക്കാളും സൺസ്ക്രീനും 7–8 മണിക്കൂർ ഉറക്കവുമാണ് ചർമ്മത്തിന് നല്ലത്.'],
      ['For acne, cutting sugar and high-GI foods helps; some people also improve with less milk.', 'മുഖക്കുരുവിന് പഞ്ചസാരയും വേഗം ദഹിക്കുന്ന അന്നജവും കുറയ്ക്കുന്നത് സഹായിക്കും; ചിലർക്ക് പാൽ കുറയ്ക്കുന്നതും.'],
      ['One amla or guava a day covers vitamin C.', 'ദിവസം ഒരു നെല്ലിക്കയോ പേരയ്ക്കയോ വിറ്റാമിൻ C നൽകും.']],
    caution: ['Persistent acne, rashes or pigmentation need a dermatologist; skin can reflect thyroid or hormone problems.', 'വിട്ടുമാറാത്ത മുഖക്കുരു, ചൊറിച്ചിൽ, കറുത്ത പാടുകൾ എന്നിവയ്ക്ക് ഡെർമറ്റോളജിസ്റ്റിനെ കാണുക; തൈറോയ്ഡ്, ഹോർമോൺ പ്രശ്നങ്ങൾ ചർമ്മത്തിൽ കാണാം.'] },

  { id: 'hair', grp: 'well', icon: '💇', name: ['Healthy hair / hair fall', 'മുടിയുടെ ആരോഗ്യം / മുടികൊഴിച്ചിൽ'],
    desc: ['Hair is protein, so enough protein first; then iron, zinc, biotin, vitamin B12, vitamin D and omega-3.',
      'മുടി പ്രോട്ടീൻ ആണ്, അതിനാൽ ആദ്യം ആവശ്യത്തിന് പ്രോട്ടീൻ; പിന്നെ ഇരുമ്പ്, സിങ്ക്, ബയോട്ടിൻ, വിറ്റാമിൻ B12, D, ഒമേഗ-3.'],
    t: { protein: 1.2, fe: 1.1 }, focus: { protein: 2, fe: 2, zn: 1.8, b12: 1.5, omega3: 1.3 },
    prefer: ['egg', 'sardine', 'greengram', 'chickpea', 'curryleaf', 'moringa', 'amla', 'pumpkinseed', 'sesame', 'flax', 'walnut', 'dates', 'greenamaranth', 'chicken', 'paneer'],
    preferTags: ['egg', 'protein', 'sprouts', 'fish'],
    blockTags: [...TAGS_JUNK, 'sweets', 'candy'],
    sides: { B: [['egg', 50]], S: [['pumpkinseed', 10], ['dates', 30]], L: [['curryleaf', 5]] },
    avoid: [[['sugar', 'bananachips'], 'Empty calories with no hair nutrients', 'മുടിക്ക് വേണ്ട പോഷകങ്ങളില്ലാത്ത വെറും കലോറി'], [['tea'], 'Tea with meals reduces iron absorption', 'ഭക്ഷണത്തോടൊപ്പം ചായ ഇരുമ്പ് ആഗിരണം കുറയ്ക്കും']],
    tips: [['Common causes of hair fall are low iron, thyroid problems, low vitamin D or B12, stress and crash dieting.', 'ഇരുമ്പ് കുറവ്, തൈറോയ്ഡ്, വിറ്റാമിൻ D/B12 കുറവ്, മാനസിക സമ്മർദ്ദം, കടുത്ത ഡയറ്റ് എന്നിവയാണ് മുടികൊഴിച്ചിലിന്റെ സാധാരണ കാരണങ്ങൾ.'],
      ['Eat curry leaves and amla regularly; oiling helps the scalp, not hair growth.', 'കറിവേപ്പിലയും നെല്ലിക്കയും പതിവായി കഴിക്കുക; എണ്ണ തേക്കുന്നത് തലയോട്ടിക്ക് നല്ലതാണ്, മുടി വളർച്ചയ്ക്ക് അല്ല.']],
    caution: ['Sudden or patchy hair loss needs a doctor. Do not take biotin or hair supplements without testing.', 'പെട്ടെന്നുള്ളതോ പാടുകളായോ ഉള്ള മുടികൊഴിച്ചിലിന് ഡോക്ടറെ കാണുക. പരിശോധനയില്ലാതെ ബയോട്ടിൻ/ഹെയർ സപ്ലിമെന്റുകൾ കഴിക്കരുത്.'] },

  { id: 'brain', grp: 'well', icon: '🧠', name: ['Students: memory & exams', 'വിദ്യാർത്ഥികൾ: ഓർമ്മയും പരീക്ഷയും'],
    desc: ['Omega-3, iron, iodine, choline and B vitamins for the brain, steady energy from whole grains, and regular meals.',
      'തലച്ചോറിന് ഒമേഗ-3, ഇരുമ്പ്, അയഡിൻ, കോളിൻ, B വിറ്റാമിനുകൾ; മുഴുധാന്യങ്ങളിൽ നിന്ന് സ്ഥിരമായ ഊർജം; കൃത്യസമയത്തുള്ള ഭക്ഷണം.'],
    focus: { omega3: 2.5, fe: 1.8, choline: 1.8, iodine: 1.5, b12: 1.5, b9: 1.3 },
    prefer: ['egg', 'sardine', 'mackerel', 'walnut', 'flax', 'ragi', 'banana', 'milk', 'peanut', 'almond', 'greenamaranth', 'curd', 'oats', 'pumpkinseed'],
    preferTags: ['egg', 'fish', 'ragi', 'oats', 'mathi'],
    blockTags: [...TAGS_JUNK, 'sweets', 'candy'],
    sides: { B: [['egg', 50], ['milk', 200]], S: [['walnut', 15], ['banana', 100], ['peanut', 20]] },
    avoid: [[['sugar', 'bananachips'], 'Sugar highs and crashes hurt concentration', 'പഞ്ചസാര ശ്രദ്ധ കുറയ്ക്കും']],
    tips: [['Never skip breakfast on exam days: egg or dal with puttu/dosa and a fruit.', 'പരീക്ഷാ ദിവസം പ്രാതൽ ഒഴിവാക്കരുത്: പുട്ട്/ദോശയോടൊപ്പം മുട്ടയോ പരിപ്പോ, ഒരു പഴവും.'],
      ['Sleep 8 hours: memory is stored during sleep. Avoid energy drinks and too much coffee.', '8 മണിക്കൂർ ഉറങ്ങുക: ഉറക്കത്തിലാണ് ഓർമ്മ ഉറയ്ക്കുന്നത്. എനർജി ഡ്രിങ്കുകളും അമിത കാപ്പിയും ഒഴിവാക്കുക.']],
    caution: ['Poor concentration with tiredness can be due to anaemia; check haemoglobin.', 'ക്ഷീണത്തോടൊപ്പമുള്ള ശ്രദ്ധക്കുറവ് വിളർച്ച കൊണ്ടാകാം; ഹീമോഗ്ലോബിൻ പരിശോധിക്കുക.'] },

  { id: 'immunity', grp: 'well', icon: '🛡️', name: ['Immunity', 'പ്രതിരോധശേഷി'],
    desc: ['Vitamins C, A and D, zinc, selenium and protein, plus probiotic curd and spices like turmeric, ginger and garlic.',
      'വിറ്റാമിൻ C, A, D, സിങ്ക്, സെലീനിയം, പ്രോട്ടീൻ; കൂടെ പ്രോബയോട്ടിക് തൈരും മഞ്ഞൾ, ഇഞ്ചി, വെളുത്തുള്ളി പോലുള്ള സുഗന്ധവ്യഞ്ജനങ്ങളും.'],
    t: { vitC: 1.4, zn: 1.15 }, focus: { vitC: 2, zn: 2, vitA: 1.5, se: 1.5, protein: 1.3 },
    prefer: ['amla', 'guava', 'orange', 'lemon', 'papaya', 'carrot', 'pumpkinseed', 'curd', 'garlic', 'ginger', 'turmeric', 'tulsi', 'egg', 'sardine', 'greengram', 'moringa'],
    preferTags: ['fruit', 'sprouts', 'fish', 'egg', 'soup'],
    blockTags: [...TAGS_JUNK, 'sweets', 'candy'],
    sides: { S: [['guava', 100], ['amla', 30], ['orange', 130]], L: [['curd', 100]] },
    avoid: [[['sugar', 'bananachips'], 'High sugar weakens immune cells', 'അമിത പഞ്ചസാര പ്രതിരോധകോശങ്ങളെ ദുർബലമാക്കും']],
    tips: [['Eat one vitamin-C fruit a day and curd daily.', 'ദിവസവും ഒരു വിറ്റാമിൻ C പഴവും തൈരും കഴിക്കുക.'],
      ['Sleep, exercise, sunlight and vaccinations protect more than any single "immunity booster".', 'ഏതെങ്കിലും ഒരു "ഇമ്മ്യൂണിറ്റി ബൂസ്റ്ററിനെ" ക്കാൾ ഉറക്കം, വ്യായാമം, വെയിൽ, വാക്സിനേഷൻ എന്നിവയാണ് സംരക്ഷിക്കുന്നത്.']],
    caution: ['Frequent infections need a check-up (sugar, haemoglobin, other causes).', 'ഇടയ്ക്കിടെ അണുബാധ വരുന്നുണ്ടെങ്കിൽ പരിശോധന വേണം (ഷുഗർ, ഹീമോഗ്ലോബിൻ, മറ്റ് കാരണങ്ങൾ).'] },
];

/* Foods that behave like ones already on an avoid list inherit the same warning
   (e.g. every banana variety for kidney disease, dried figs/apricots like dates). */
const ALIKE = {
  banana: ['poovan', 'charapoovan', 'palayamkodan', 'njalipoovan'],
  dates: ['anjeer', 'apricot', 'prunes', 'cranberry'],
  raisins: ['anjeer', 'apricot', 'prunes', 'cranberry'],
  sugar: ['sugarcane', 'cranberry'],
  almond: ['pistachio'], cashew: ['pistachio'],
  starfruit: ['bilimbi'],
  tuna: ['barracuda'], seer: ['barracuda'],
  prawns: ['konju', 'lobster'], crab: ['lobster'], mussels: ['oyster'], clams: ['oyster'],
  sardine: ['driedfish'], anchovy: ['driedfish'],
  whiterice: ['basmati'],
  potato: ['makhana'],
};
for (const g of HEALTH_GOALS) {
  for (const a of g.avoid || []) {
    const more = a[0].flatMap(id => ALIKE[id] || []).filter(id => !a[0].includes(id));
    if (more.length) a[0].push(...new Set(more));
  }
  // salted dried fish is a sodium bomb
  if (g.salt || ['heart', 'bp', 'ckd'].includes(g.id)) {
    g.avoid = (g.avoid || []).concat([[['driedfish'], 'Salted dried fish (unakka meen) is very high in sodium', 'ഉണക്കമീനിൽ സോഡിയം (ഉപ്പ്) വളരെ കൂടുതൽ']]);
  }
}
HEALTH_GOALS.find(g => g.id === 'pregnancy')?.avoid.push([['hibiscus'], 'Hibiscus (chembarathi) tea can stimulate the uterus; avoid in pregnancy', 'ചെമ്പരത്തി ചായ ഗർഭപാത്രത്തെ ഉത്തേജിപ്പിച്ചേക്കാം; ഗർഭകാലത്ത് ഒഴിവാക്കുക']);
HEALTH_GOALS.find(g => g.id === 'stone')?.avoid.forEach(a => { if (a[0].includes('spinach') && !a[0].includes('bilimbi')) a[0].push('bilimbi'); });

/* ---------- indexes ---------- */
const GOAL = Object.fromEntries(HEALTH_GOALS.map(g => {
  g.avoidSet = new Set((g.avoid || []).flatMap(a => a[0]));
  g.preferSet = new Set(g.prefer || []);
  g.members = [g];
  g.conflicts = [];
  return [g.id, g];
}));
const MAX_GOALS = 4;

/** Selected goal ids (also reads the older single-goal setting) */
function goalIds(prefs) {
  if (!prefs) return [];
  const ids = Array.isArray(prefs.goals) ? prefs.goals : prefs.goal ? [prefs.goal] : [];
  return [...new Set(ids)].filter(id => GOAL[id]).slice(0, MAX_GOALS);
}

/* Several goals are merged into one "combined goal" with the same shape.
   Safety first: the strictest limit wins, and a target that one goal raises
   but another lowers (e.g. protein for gym vs kidney disease) takes the lower value. */
const COMBO_CACHE = new Map();
function combineGoals(ids) {
  const key = ids.join('+');
  if (COMBO_CACHE.has(key)) return COMBO_CACHE.get(key);
  const gs = ids.map(id => GOAL[id]);
  const join = (f, sep) => [gs.map(g => f(g)[0]).join(sep), gs.map(g => f(g)[1]).join(sep)];
  const c = {
    id: key, grp: gs[0].grp, icon: gs.map(g => g.icon).join(''), members: gs,
    name: join(g => g.name, ' + '), desc: join(g => g.desc, ' '), caution: join(g => g.caution, ' '),
    t: {}, max: {}, maxRel: {}, focus: {}, sides: {},
    drop: [...new Set(gs.flatMap(g => g.drop || []))],
    tips: gs.flatMap(g => (g.tips || []).map(t => [`${g.icon} ${t[0]}`, `${g.icon} ${t[1]}`])),
    avoid: gs.flatMap(g => (g.avoid || []).map(a => [a[0], `${g.icon} ${a[1]}`, `${g.icon} ${a[2]}`])),
    preferTags: [...new Set(gs.flatMap(g => g.preferTags || []))],
    blockTags: [...new Set(gs.flatMap(g => g.blockTags || []))],
    fluidByDoctor: gs.some(g => g.fluidByDoctor),
    lowNote: gs.find(g => g.lowNote)?.lowNote,
    conflicts: [],
  };
  const salts = gs.map(g => g.salt).filter(Boolean); if (salts.length) c.salt = Math.min(...salts);
  const mw = gs.map(g => g.maxWeight).filter(Boolean); if (mw.length) c.maxWeight = Math.max(...mw);
  const keys = new Set(gs.flatMap(g => Object.keys(g.t || {})));
  for (const k of keys) {
    const v = gs.filter(g => g.t?.[k] != null).map(g => g.t[k]);
    c.t[k] = v.some(x => x < 1) ? Math.min(...v) : Math.max(...v);
  }
  for (const g of gs) {
    for (const [k, v] of Object.entries(g.max || {})) c.max[k] = Math.min(c.max[k] ?? Infinity, v);
    for (const [k, v] of Object.entries(g.maxRel || {})) c.maxRel[k] = Math.min(c.maxRel[k] ?? Infinity, v);
    for (const [k, v] of Object.entries(g.focus || {})) c.focus[k] = Math.max(c.focus[k] || 1, v);
  }
  // A limit always wins: never push a nutrient that another goal limits, and don't
  // favour the foods/dishes of the goal that wanted more of it (e.g. gym + kidney disease).
  const limited = new Set([...Object.keys(c.max), ...Object.keys(c.maxRel), ...Object.keys(c.t).filter(k => c.t[k] < 1)].filter(k => k !== 'na'));
  const pushers = new Set();
  // bigger portions bring more protein, phosphorus and potassium, so don't raise energy over such a limit
  if (['protein', 'p', 'k'].some(k => limited.has(k)) && c.t.kcal > 1) {
    gs.filter(g => g.t?.kcal > 1).forEach(g => pushers.add(g));
    c.t.kcal = 1;
    c.conflicts.push(['Energy: kept at the normal level, because larger portions would go over the protein / mineral limits.', 'ഊർജം: സാധാരണ നിലയിൽ നിലനിർത്തി, കാരണം വലിയ അളവുകൾ പ്രോട്ടീൻ / ധാതു പരിധി കവിയും.']);
  }
  for (const k of limited) {
    if (c.t[k] > 1) c.t[k] = 1;
    delete c.focus[k];
    gs.filter(g => g.t?.[k] > 1 || (g.focus?.[k] || 0) > 1.5).forEach(g => pushers.add(g));
  }
  const calm = gs.filter(g => !pushers.has(g));
  if (pushers.size && calm.length) c.preferTags = [...new Set(calm.flatMap(g => g.preferTags || []))];
  c.avoidSet = new Set(c.avoid.flatMap(a => a[0]));
  const calmPrefer = new Set(calm.flatMap(g => g.prefer || []));
  c.prefer = [...new Set(gs.flatMap(g => g.prefer || []))].filter(id => !c.avoidSet.has(id) && (!pushers.size || !calm.length || calmPrefer.has(id) || !limited.size));
  c.preferSet = new Set(c.prefer);
  // With a protein / mineral limit (kidney disease) that diet leads: other goals may not raise
  // targets or push foods, since every extra portion adds protein, phosphorus and potassium.
  const strict = gs.filter(g => ['protein', 'p', 'k'].some(k => g.max?.[k] != null || g.maxRel?.[k] != null));
  if (strict.length && strict.length < gs.length) {
    for (const k of Object.keys(c.t)) {
      if (c.t[k] > 1 && k !== 'water') c.t[k] = Math.max(1, ...strict.map(g => g.t?.[k] ?? 1));
    }
    for (const k of Object.keys(c.focus)) c.focus[k] = Math.max(1, ...strict.map(g => g.focus?.[k] ?? 1));
    c.preferTags = [...new Set(strict.flatMap(g => g.preferTags || []))];
    const sp = new Set(strict.flatMap(g => g.prefer || []));
    c.prefer = c.prefer.filter(id => sp.has(id));
    c.preferSet = new Set(c.prefer);
    c.conflicts.push([`${strict.map(g => L(g.name)).join(', ')} leads this plan: the other goals keep their food safety rules, but cannot raise portions or nutrient targets.`,
      `ഈ പ്ലാനിൽ ${strict.map(g => L(g.name)).join(', ')} മുൻഗണന നേടുന്നു: മറ്റ് ലക്ഷ്യങ്ങളുടെ ഭക്ഷണ സുരക്ഷാ നിയമങ്ങൾ പാലിക്കും, പക്ഷേ അളവോ പോഷക ലക്ഷ്യങ്ങളോ കൂട്ടില്ല.`]);
  }
  const sideFrom = strict.length ? strict : gs;
  const ef = gs.find(g => g.energyFoods); if (ef) c.energyFoods = ef.energyFoods;
  for (const mk of ['B', 'L', 'S', 'D']) {
    const seen = new Set();
    c.sides[mk] = sideFrom.flatMap(g => g.sides?.[mk] || []).filter(([id]) => !c.avoidSet.has(id) && !seen.has(id) && seen.add(id));
  }
  // Conflicts the person should know about
  const nm = (k) => k === 'kcal' ? ['Energy', 'ഊർജം'] : [N[k]?.en || N[k]?.name || k, N[k]?.name || k];
  for (const k of new Set([...keys, ...Object.keys(c.max), ...Object.keys(c.maxRel)])) {
    if (k === 'na' || k === 'water') continue;
    const ups = gs.filter(g => g.t?.[k] > 1), downs = gs.filter(g => g.t?.[k] < 1 || g.max?.[k] != null || g.maxRel?.[k] != null);
    if (ups.length && downs.length) {
      const u = ups.map(g => L(g.name)).join(', '), d = downs.map(g => L(g.name)).join(', ');
      c.conflicts.push([`${nm(k)[0]}: “${u}” needs more, but “${d}” limits it. The safer, lower target is used.`,
        `${nm(k)[1]}: “${u}” എന്നതിന് കൂടുതൽ വേണം, പക്ഷേ “${d}” അത് പരിമിതപ്പെടുത്തുന്നു. സുരക്ഷിതമായ കുറഞ്ഞ ലക്ഷ്യം ഉപയോഗിക്കുന്നു.`]);
    }
  }
  const clash = [...new Set(gs.flatMap(g => g.prefer || []))].filter(id => c.avoidSet.has(id) && FOOD[id]);
  if (clash.length) {
    const names = clash.map(id => FOOD[id].name.split(' (')[0]).join(', ');
    c.conflicts.push([`Helpful for one goal but risky for another, so left out: ${names}.`, `ഒരു ലക്ഷ്യത്തിന് നല്ലതെങ്കിലും മറ്റൊന്നിന് അപകടമുള്ളതിനാൽ ഒഴിവാക്കിയവ: ${names}.`]);
  }
  COMBO_CACHE.set(key, c);
  return c;
}
/** The (possibly combined) goal for these preferences, or null */
function goalOf(prefs) {
  const ids = goalIds(prefs);
  if (!ids.length) return null;
  return ids.length === 1 ? GOAL[ids[0]] : combineGoals(ids);
}

/** Targets for this person with the goal applied: { R (daily), MAX (daily upper limits) } */
function planTargets(person, prefs) {
  const R = computeRDA(person);
  const base = { ...R };
  const MAX = {};
  const g = goalOf(prefs);
  if (!g) return { R, MAX };
  for (const [k, m] of Object.entries(g.t || {})) {
    R[k] = R[k] * m;
    if (k === 'kcal') { R.carbs *= m; R.fat *= m; R.fiber *= m; }
  }
  if (g.t?.fiber && g.t?.kcal) R.fiber = base.fiber * g.t.fiber;
  for (const [k, v] of Object.entries(g.maxRel || {})) MAX[k] = base[k] * v;
  for (const [k, v] of Object.entries(g.max || {})) {
    if (k === 'na') R.na = Math.min(R.na, v);       // sodium is already a limit in the planner
    else MAX[k] = Math.min(MAX[k] ?? Infinity, v);
  }
  // a minimum target can never be above its limit
  for (const k in MAX) if (R[k] > MAX[k] * 0.9) R[k] = MAX[k] * 0.9;
  return { R, MAX };
}
/** Nutrients the planner tries to reach for this goal */
const goalReq = prefs => { const g = goalOf(prefs); return requiredIds().filter(id => !(g?.drop || []).includes(id)); };
/** Preference score of a recipe for the goal (0 … ~0.3) */
function goalPrefScore(r, g) {
  if (!g) return 0;
  let s = Math.min(0.15, r.items.filter(([id]) => g.preferSet.has(id)).length * 0.04);
  if ((g.preferTags || []).some(t => r.tags.includes(t))) s += 0.12;
  return s;
}
const goalBlocksRecipe = (r, g) => !!g && (g.blockTags || []).some(t => r.tags.includes(t));
const sidesFor = (mk, g) => (MEAL_SIDES[mk] || []).concat(g?.sides?.[mk] || []);

/* ================================================================
   HEALTH GOALS PAGE
   ================================================================ */
/** Chips of the chosen goals + a dropdown to add another */
function goalPickerHtml(compact = false) {
  const ids = goalIds(state.prefs);
  const full = ids.length >= MAX_GOALS;
  return `<div class="goal-pick ${compact ? 'compact' : ''}">
    ${ids.length ? `<div class="goal-chips">${ids.map(id => { const g = GOAL[id]; return `<span class="goal-chip">${g.icon} ${esc(L(g.name))}<button data-goal-del="${id}" title="${T('Remove', 'നീക്കുക')}" aria-label="${T('Remove', 'നീക്കുക')}">✕</button></span>`; }).join('')}
      ${ids.length > 1 ? `<button class="link-btn" data-goal-clear>${T('Clear all', 'എല്ലാം നീക്കുക')}</button>` : ''}</div>` : ''}
    <select class="goal-select" data-goal-add ${full ? 'disabled' : ''}>
      <option value="">${full ? T(`Up to ${MAX_GOALS} goals`, `പരമാവധി ${MAX_GOALS} ലക്ഷ്യങ്ങൾ`) : ids.length ? T('➕ Add another goal or condition…', '➕ മറ്റൊരു ലക്ഷ്യം / രോഗാവസ്ഥ ചേർക്കുക…') : T('➕ Choose a health goal or condition…', '➕ ആരോഗ്യ ലക്ഷ്യം / രോഗാവസ്ഥ തിരഞ്ഞെടുക്കുക…')}</option>
      ${Object.entries(GOAL_GROUPS).map(([gk, [ic, nm]]) => `<optgroup label="${ic} ${esc(L(nm))}">
        ${HEALTH_GOALS.filter(g => g.grp === gk && !ids.includes(g.id)).map(g => `<option value="${g.id}">${g.icon} ${esc(L(g.name))}</option>`).join('')}
      </optgroup>`).join('')}
    </select>
  </div>`;
}

function goalProfileIssue(g, p) {
  for (const m of (g?.members || [])) {
    if (m.needs === 'preg' && !(canBePregnant(p) && p.status === 'preg'))
      return { msg: T('The pregnancy plan is for a pregnant woman. The profile is not set to pregnant, so pregnancy nutrient needs are not applied yet.', 'ഗർഭകാല പ്ലാൻ ഗർഭിണിക്കുള്ളതാണ്. പ്രൊഫൈൽ ഗർഭിണിയായി സജ്ജമാക്കിയിട്ടില്ല, അതിനാൽ ഗർഭകാല പോഷക ആവശ്യങ്ങൾ ഇതുവരെ ബാധകമല്ല.'), fix: 'preg', btn: T('🤰 Set profile to pregnant', '🤰 പ്രൊഫൈൽ ഗർഭിണിയായി സജ്ജമാക്കുക') };
    if (m.needs === 'lact' && !(canBePregnant(p) && p.status === 'lact'))
      return { msg: T('The breastfeeding plan is for a breastfeeding mother. The profile is not set to breastfeeding yet.', 'മുലയൂട്ടൽ പ്ലാൻ മുലയൂട്ടുന്ന അമ്മയ്ക്കുള്ളതാണ്. പ്രൊഫൈൽ ഇതുവരെ മുലയൂട്ടുന്നു എന്ന് സജ്ജമാക്കിയിട്ടില്ല.'), fix: 'lact', btn: T('🤱 Set profile to breastfeeding', '🤱 പ്രൊഫൈൽ മുലയൂട്ടുന്നു എന്നാക്കുക') };
    if (m.needs === 'child' && p.age >= 18)
      return { msg: T('The children\'s plan is meant for ages 4–17. Set the child\'s age in the profile.', 'കുട്ടികളുടെ പ്ലാൻ 4–17 വയസ്സുകാർക്കുള്ളതാണ്. കുട്ടിയുടെ പ്രായം പ്രൊഫൈലിൽ നൽകുക.'), fix: 'profile', btn: T('👤 Change age', '👤 പ്രായം മാറ്റുക') };
    if (m.needs === 'senior' && p.age < 60)
      return { msg: T('The elderly plan is meant for people aged 60 and above. Set the age in the profile.', 'പ്രായമായവരുടെ പ്ലാൻ 60 വയസ്സിനു മുകളിലുള്ളവർക്കുള്ളതാണ്. പ്രായം പ്രൊഫൈലിൽ നൽകുക.'), fix: 'profile', btn: T('👤 Change age', '👤 പ്രായം മാറ്റുക') };
  }
  return null;
}

function renderGoals() {
  const g = goalOf(state.prefs);
  const ids = goalIds(state.prefs);
  const p = state.person;
  const foodChip = id => { const f = FOOD[id]; return f ? `<button class="chip g-food" data-food="${f.id}" data-g="${f.srv}"><span class="emoji">${f.emoji}</span> ${esc(f.name.split(' (')[0])}</button>` : ''; };
  const head = `<div class="page-head"><div>
      <h1>${T('Health Goals <span>& Special Diets</span>', 'ആരോഗ്യ ലക്ഷ്യങ്ങളും <span>പ്രത്യേക ഭക്ഷണക്രമവും</span>')}</h1>
      <p>${T(`Choose one goal or health condition, or combine up to ${MAX_GOALS} (for example diabetes + high BP + elderly). We adjust the nutrient targets, leave out foods that are risky, favour the foods that help, and predict a 7-day Kerala diet automatically.`,
        `ഒരു ലക്ഷ്യമോ രോഗാവസ്ഥയോ തിരഞ്ഞെടുക്കുക, അല്ലെങ്കിൽ ${MAX_GOALS} എണ്ണം വരെ ഒരുമിച്ച് (ഉദാ: പ്രമേഹം + BP + പ്രായമായവർ). പോഷക ലക്ഷ്യങ്ങൾ മാറ്റി, അപകടമുള്ള ഭക്ഷണങ്ങൾ ഒഴിവാക്കി, സഹായിക്കുന്നവയ്ക്ക് മുൻഗണന നൽകി 7 ദിവസത്തെ കേരള ഭക്ഷണക്രമം സ്വയം തയ്യാറാക്കും.`)}</p>
    </div></div>`;
  const picker = `<div class="panel panel-pad goal-picker">
      <label class="goal-lbl">🎯 ${T('Health goals or conditions', 'ആരോഗ്യ ലക്ഷ്യങ്ങൾ / രോഗാവസ്ഥകൾ')} <small>${T(`(up to ${MAX_GOALS})`, `(${MAX_GOALS} എണ്ണം വരെ)`)}</small></label>
      ${goalPickerHtml()}
      <div class="goal-who">
        <span>${T('Plan for', 'ആർക്ക്')}: <b>${esc(p.name ? p.name + ' · ' : '')}${personLabel(p)}</b> <button class="link-btn" data-act="profile">${T('change', 'മാറ്റുക')}</button></span>
        <div class="seg seg-3">${Object.entries(DIETS).map(([k, l]) => `<button data-pl-diet="${k}" class="${state.prefs.diet === k ? 'active' : ''}">${l}</button>`).join('')}</div>
      </div>
    </div>`;
  const cards = `<div class="goal-grid">${Object.entries(GOAL_GROUPS).map(([gk, [ic, nm]]) => `
      <div class="goal-grp"><h3>${ic} ${esc(L(nm))}</h3><div class="goal-cards">
        ${HEALTH_GOALS.filter(x => x.grp === gk).map(x => `<button class="goal-card ${ids.includes(x.id) ? 'on' : ''}" data-goal="${x.id}"><span class="emoji">${x.icon}</span><b>${esc(L(x.name))}</b><small>${esc(L(x.desc).split(/[.:;](?:\s|$)|,\s/)[0])}</small><i class="gc-tick">${ids.includes(x.id) ? '✓' : '+'}</i></button>`).join('')}
      </div></div>`).join('')}</div>`;

  if (!g) {
    app.innerHTML = head + picker + `<p class="hint goal-tip">👇 ${T('Tap a card to add it. You can pick several.', 'ചേർക്കാൻ കാർഡിൽ തൊടുക. ഒന്നിലധികം തിരഞ്ഞെടുക്കാം.')}</p>` + cards
      + `<p class="hint" style="margin-top:14px">⚕️ ${T('General guidance based on ICMR-NIN and international guidelines. It does not replace advice from your doctor or dietitian.', 'ICMR-NIN, അന്താരാഷ്ട്ര മാർഗനിർദ്ദേശങ്ങൾ എന്നിവ അടിസ്ഥാനമാക്കിയുള്ള പൊതു നിർദ്ദേശം. ഡോക്ടറുടെയോ ഡയറ്റീഷ്യന്റെയോ ഉപദേശത്തിന് പകരമല്ല.')}</p>`;
    return;
  }

  const multi = g.members.length > 1;
  const issue = goalProfileIssue(g, p);
  const { R, MAX } = planTargets(p, state.prefs);
  const base = computeRDA(p);
  const changes = [];
  Object.keys(g.t || {}).forEach(k => {
    if (k === 'water') return;
    const nm = k === 'kcal' ? T('Energy', 'ഊർജം') : N[k]?.name || k;
    const pc = Math.round((R[k] / base[k] - 1) * 100);
    if (pc) changes.push(`<span class="g-chg ${pc > 0 ? 'up' : 'down'}">${pc > 0 ? '▲' : '▼'} ${esc(nm)} ${pc > 0 ? '+' : ''}${pc}% <small>(${fmt(R[k])} ${k === 'kcal' ? 'kcal' : N[k]?.unit || ''})</small></span>`);
  });
  Object.entries(MAX).forEach(([k, v]) => changes.push(`<span class="g-chg lim">⛔ ${esc(N[k]?.name || k)} ${T('max', 'പരമാവധി')} ${fmt(v)} ${N[k]?.unit || ''}</span>`));
  if (g.max?.na) changes.push(`<span class="g-chg lim">🧂 ${esc(N.na.name)} ${T('max', 'പരമാവധി')} ${fmt(R.na)} mg</span>`);
  const focus = Object.entries(g.focus || {}).filter(([, w]) => w > 1).sort((a, b) => b[1] - a[1]).map(([k]) => N[k]).filter(Boolean);

  const headHtml = multi
    ? `<div class="gi-head"><span class="gi-icon">${g.icon}</span><div><small>🎯 ${T(`${g.members.length} goals combined`, `${g.members.length} ലക്ഷ്യങ്ങൾ ഒരുമിച്ച്`)}</small><h2>${esc(L(g.name))}</h2>
        <ul class="gi-members">${g.members.map(m => `<li><b>${m.icon} ${esc(L(m.name))}:</b> ${esc(L(m.desc))}</li>`).join('')}</ul></div></div>`
    : `<div class="gi-head"><span class="gi-icon">${g.icon}</span><div><small>${GOAL_GROUPS[g.grp][0]} ${esc(L(GOAL_GROUPS[g.grp][1]))}</small><h2>${esc(L(g.name))}</h2><p>${esc(L(g.desc))}</p></div></div>`;

  app.innerHTML = head + picker + `
    <div class="panel goal-info">
      ${headHtml}
      ${issue ? `<div class="stale">⚠️ ${issue.msg} <button class="btn btn-primary btn-sm" ${issue.fix === 'profile' ? 'data-act="profile"' : `data-goal-fix="${issue.fix}"`}>${issue.btn}</button></div>` : ''}
      ${g.conflicts.length ? `<div class="g-conflict"><b>⚖️ ${T('How the goals were balanced', 'ലക്ഷ്യങ്ങൾ എങ്ങനെ സന്തുലിതമാക്കി')}</b>${g.conflicts.map(c => `<div>• ${esc(L(c))}</div>`).join('')}</div>` : ''}
      <div class="gi-cols">
        <div>
          <h4>🎯 ${T('Nutrient targets', 'പോഷക ലക്ഷ്യങ്ങൾ')}</h4>
          <div class="g-chgs">${changes.join('') || `<span class="hint">${T('Normal daily allowances', 'സാധാരണ ദൈനംദിന അളവുകൾ')}</span>`}</div>
          ${focus.length ? `<h5>${T('Given extra priority', 'കൂടുതൽ മുൻഗണന')}</h5><div class="rich">${focus.map(n => `<span style="${catVars(n.cat)}">${esc(n.name)}</span>`).join('')}</div>` : ''}
          <h4 style="margin-top:14px">✅ ${T('Eat more of', 'കൂടുതൽ കഴിക്കേണ്ടവ')}</h4>
          <div class="chips g-foods">${g.prefer.map(foodChip).join('')}</div>
        </div>
        <div>
          <h4>🚫 ${T('Avoid or limit', 'ഒഴിവാക്കേണ്ടവ / കുറയ്ക്കേണ്ടവ')}</h4>
          ${g.avoid.length ? `<div class="g-avoid">${g.avoid.map(([fids, en, ml]) => `<div class="g-av"><div class="chips">${fids.map(id => FOOD[id] ? `<span class="chip bad" data-food="${id}" data-g="${FOOD[id].srv}">${FOOD[id].emoji} ${esc(FOOD[id].name.split(' (')[0])}</span>` : '').join('')}</div><small>${esc(ML_ON ? ml : en)}</small></div>`).join('')}</div>`
            : `<p class="hint">${T('No foods need to be removed. Simply follow the balanced plan.', 'ഒരു ഭക്ഷണവും ഒഴിവാക്കേണ്ടതില്ല. സമീകൃത പ്ലാൻ പിന്തുടർന്നാൽ മതി.')}</p>`}
          <h4 style="margin-top:14px">💡 ${T('Expert tips', 'വിദഗ്ധ നിർദ്ദേശങ്ങൾ')}</h4>
          <div class="tips">${g.tips.map(t => `<div class="tip"><span class="emoji">💡</span><span>${esc(L(t))}</span></div>`).join('')}</div>
        </div>
      </div>
      <div class="g-caution">⚕️ <span><b>${T('Important:', 'ശ്രദ്ധിക്കുക:')}</b> ${g.members.map(m => esc(L(m.caution))).join(' ')} ${T('This is general guidance, not a medical prescription.', 'ഇത് പൊതു നിർദ്ദേശമാണ്, വൈദ്യ കുറിപ്പടിയല്ല.')}</span></div>
    </div>
    <p class="hint goal-favnote">${T(`Uses the diet type and favourites from the Weekly Planner${state.prefs.favs.length ? ` (${state.prefs.favs.map(esc).join(', ')})` : ''}; favourites that are unsafe for these goals are skipped.`,
      `ആഴ്ചത്തെ പ്ലാനറിലെ ഭക്ഷണരീതിയും ഇഷ്ടഭക്ഷണങ്ങളും${state.prefs.favs.length ? ` (${state.prefs.favs.map(esc).join(', ')})` : ''} ഉപയോഗിക്കുന്നു; ഈ ലക്ഷ്യങ്ങൾക്ക് സുരക്ഷിതമല്ലാത്ത ഇഷ്ടഭക്ഷണങ്ങൾ ഒഴിവാക്കും.`)}</p>
    <section id="plOut"></section>
    <details class="goal-more"><summary>➕ ${T('Add more goals', 'കൂടുതൽ ലക്ഷ്യങ്ങൾ ചേർക്കുക')}</summary>${cards}</details>`;
  if (!state.plan || planIsStale(state.plan)) makeGoalPlan();
  else renderPlanOut();
}

function makeGoalPlan() {
  state.plan = planWeek(state.person, state.prefs, 7);
  state.plSel = null;
  store.set('np_plan', state.plan);
  renderPlanOut();
}

function setGoals(ids) {
  state.prefs.goals = [...new Set(ids)].filter(id => GOAL[id]).slice(0, MAX_GOALS);
  delete state.prefs.goal;
  savePrefs();
  if (state.tab === 'goals') renderGoals();
  else if (state.tab === 'planner') {
    const el = $('#goalPick'); if (el) el.innerHTML = goalPickerHtml(true);
    renderFavList(); renderPlanOut();
  }
}
function addGoal(id) {
  const ids = goalIds(state.prefs);
  if (ids.includes(id)) return;
  if (ids.length >= MAX_GOALS) return toast(T(`Up to ${MAX_GOALS} goals can be combined`, `പരമാവധി ${MAX_GOALS} ലക്ഷ്യങ്ങൾ ഒരുമിച്ച് ചേർക്കാം`));
  setGoals([...ids, id]);
}
const removeGoal = id => setGoals(goalIds(state.prefs).filter(x => x !== id));

document.addEventListener('change', e => {
  const s = e.target.closest('[data-goal-add]');
  if (s && s.value) addGoal(s.value);
});
document.addEventListener('click', e => {
  let x;
  if ((x = e.target.closest('[data-goal]'))) { const id = x.dataset.goal; return goalIds(state.prefs).includes(id) ? removeGoal(id) : addGoal(id); }
  if ((x = e.target.closest('[data-goal-del]'))) return removeGoal(x.dataset.goalDel);
  if (e.target.closest('[data-goal-clear]')) return setGoals([]);
  if ((x = e.target.closest('[data-goal-fix]'))) {
    const p = state.person;
    p.sex = 'f';
    if (!canBePregnant(p)) { p.age = 28; toast(T('Age set to 28; change it in the profile if needed', 'പ്രായം 28 ആക്കി; ആവശ്യമെങ്കിൽ പ്രൊഫൈലിൽ മാറ്റുക')); }
    p.status = x.dataset.goalFix;
    onProfileChange();
    renderGoals();
  }
});
