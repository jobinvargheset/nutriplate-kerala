/* =====================================================================
   Recipe library for the Weekly Planner
   ---------------------------------------------------------------------
   Each recipe = one adult portion (grams of raw ingredients). The planner
   scales portions to the person's energy needs.
   meals: B = breakfast, L = lunch, S = evening snack / dessert, D = dinner
   diet : 'veg' (lacto-vegetarian) | 'egg' | 'nonveg'
   boost: extra ingredients that blend into the dish to raise nutrients
          (the planner adds them only when the week needs them)
   Salt is not listed per recipe: the planner counts iodised salt per day.
   ===================================================================== */
const RECIPES = [];
function R(id, name, emoji, meals, diet, tags, items, boost, how) {
  RECIPES.push({ id, name, emoji, meals: meals.split(''), diet, tags, items, boost, how });
}

/* ---------------- Kerala & South Indian breakfasts ---------------- */
R('puttu','Puttu & Kadala Curry','🍚','BD','veg',['puttu','kadala','kerala breakfast','chickpea'],
  [['riceflour',70],['coconut',20],['chickpea',35],['shallot',15],['tomato',20],['coconutoil',5],['curryleaf',2],['corianderseed',2]],
  [['moringa',20],['flax',5]],'Steam rice flour layered with grated coconut. Pressure-cook soaked kadala and simmer with roasted shallots, coriander and coconut.');
R('ragiputtu','Ragi Puttu with Banana','🍚','BD','veg',['puttu','ragi','millet'],
  [['ragi',50],['riceflour',20],['coconut',20],['banana',100],['ghee',3]],
  [['sesame',5],['peanut',10]],'Moisten ragi and rice flour with salted water, steam with coconut layers. Serve with ripe banana.');
R('idli','Idli & Vegetable Sambar','🥘','BD','veg',['idli','sambar','south indian'],
  [['whiterice',45],['blackgram',18],['toor',20],['drumstick',25],['tomato',25],['shallot',15],['brinjal',20],['pumpkin',20],['tamarind',4],['turmeric',1],['coconutoil',3],['curryleaf',2]],
  [['coconut',15],['moringa',20]],'Ferment rice + urad batter overnight and steam. Cook toor dal with vegetables, tamarind and sambar spices.');
R('dosa','Dosa with Coconut & Peanut Chutney','🥞','BD','veg',['dosa','chutney','south indian'],
  [['whiterice',50],['blackgram',15],['methiseed',2],['coconut',20],['peanut',10],['greenchilli',3],['ginger',3],['coconutoil',6],['curryleaf',2]],
  [['coriander',10],['flax',5]],'Ferment rice-urad-methi batter and make thin dosas. Grind coconut, roasted peanut, chilli and ginger for chutney.');
R('masaladosa','Masala Dosa','🥞','BLD','veg',['masala dosa','dosa','potato'],
  [['whiterice',50],['blackgram',15],['potato',80],['onion',30],['greenpeas',15],['carrot',20],['coconut',15],['coconutoil',7],['turmeric',1],['curryleaf',2]],
  [['coriander',10],['peanut',10]],'Fill crisp dosa with a turmeric potato–onion masala (add peas and carrot). Serve with coconut chutney.');
R('pesarattu','Cherupayar Dosa (Pesarattu)','🥞','BD','veg',['pesarattu','green gram','dosa','protein'],
  [['greengram',50],['whiterice',15],['ginger',3],['greenchilli',3],['onion',20],['coconut',15],['coconutoil',5]],
  [['coriander',10],['moringa',15]],'Soak green gram + a little rice, grind with ginger and chilli, make dosas topped with onion.');
R('appamegg','Appam & Egg Roast','🥚','BD','egg',['appam','egg roast','egg curry','egg'],
  [['riceflour',60],['coconut',25],['egg',100],['onion',50],['tomato',30],['ginger',3],['garlic',3],['coconutoil',6],['pepper',1]],
  [['spinach',30]],'Ferment rice-coconut batter for lacy appams. Roast boiled eggs in a slow-cooked onion–tomato masala.');
R('appamstew','Appam & Vegetable Stew','🥥','BD','veg',['appam','stew','ishtu'],
  [['riceflour',60],['coconut',30],['potato',50],['carrot',30],['beans',30],['greenpeas',20],['onion',30],['ginger',3],['coconutoil',5],['pepper',1]],
  [['cashew',8],['broccoli',30]],'Simmer vegetables in thin coconut milk with ginger, pepper and whole spices; finish with thick coconut milk.');
R('upma','Vegetable Rava Upma','🍛','BD','veg',['upma','rava','semolina'],
  [['rava',50],['onion',30],['carrot',30],['beans',20],['greenpeas',20],['peanut',10],['coconutoil',6],['curryleaf',2],['ginger',3]],
  [['cashew',8],['coconut',10]],'Roast rava, then cook in water with tempered vegetables, peanuts and curry leaves.');
R('ragiporridge','Ragi Porridge (Kurukku)','🥣','BS','veg',['ragi','porridge','kurukku','millet'],
  [['ragi',40],['milk',200],['jaggery',10],['almond',10],['banana',60]],
  [['dates',15],['flax',5]],'Whisk ragi into milk and cook 5 minutes; sweeten with jaggery and top with banana and almonds.');
R('oats','Oats & Fruit Bowl','🥣','BS','veg',['oats','oatmeal','porridge','breakfast bowl'],
  [['oats',45],['milk',200],['banana',60],['almond',10],['chia',5],['honey',8]],
  [['walnut',10],['pumpkinseed',10],['papaya',80]],'Cook oats in milk, top with banana, soaked chia and almonds.');
R('aval','Aval Upma (Poha)','🍛','BS','veg',['poha','aval','rice flakes'],
  [['aval',50],['onion',30],['greenpeas',20],['peanut',15],['lemon',10],['turmeric',1],['coconutoil',5],['curryleaf',2]],
  [['coconut',10],['coriander',10]],'Rinse aval, temper with onion, peas, peanuts and turmeric; finish with lemon.');
R('eggchapati','Chapati & Egg Bhurji','🫓','BD','egg',['chapati','omelette','egg bhurji','egg'],
  [['atta',60],['egg',100],['onion',30],['tomato',30],['capsicum',20],['coriander',5],['groundnutoil',6]],
  [['spinach',30],['flax',5]],'Make soft chapatis. Scramble eggs with onion, tomato, capsicum and coriander.');
R('vegsandwich','Paneer Veggie Sandwich','🥪','BS','veg',['sandwich','bread','toast','grilled sandwich'],
  [['wwbread',60],['paneer',30],['cucumber',30],['tomato',30],['capsicum',20],['mint',3],['ghee',3]],
  [['spinach',20],['cheese',10]],'Spread mint-curd chutney on whole-wheat bread, fill with paneer and vegetables, grill.');
R('eggsandwich','Egg & Spinach Sandwich','🥪','BS','egg',['sandwich','bread','toast','egg sandwich'],
  [['wwbread',60],['egg',50],['spinach',20],['cucumber',30],['tomato',30],['pepper',1]],
  [['cheese',10]],'Fill toasted whole-wheat bread with sliced boiled egg, spinach, cucumber and tomato.');
R('smoothiebowl','Banana-Papaya Smoothie Bowl','🥤','BS','veg',['smoothie','smoothie bowl','juice','fruit'],
  [['banana',100],['papaya',100],['curd',120],['oats',20],['chia',5],['almond',10],['dates',15]],
  [['flax',5],['pumpkinseed',10]],'Blend frozen banana, papaya and curd thick; top with oats, chia and almonds.');
R('kanji','Kanji & Cherupayar','🍲','BLD','veg',['kanji','rice porridge','payar','light food'],
  [['mattarice',60],['greengram',40],['coconut',15],['shallot',10],['coconutoil',5]],
  [['amaranth',40],['curd',50]],'Cook matta rice into soft kanji. Serve with green-gram curry (payar) tempered with coconut oil and shallots.');

/* ---------------- Kerala lunches & dinners ---------------- */
R('fishmeals','Kerala Fish Meals (Mathi Curry)','🐟','LD','nonveg',['fish curry','meals','choru','sardine','fish','mathi'],
  [['mattarice',90],['sardine',80],['shallot',15],['ginger',3],['garlic',3],['turmeric',1],['coconutoil',8],['cabbage',60],['coconut',15],['amaranth',50],['buttermilk',150]],
  [['moringa',30]],'Matta rice with a red mathi curry (kudampuli), cabbage thoran, cheera thoran and moru.');
R('sadya','Mini Sadya (Rice, Sambar, Avial, Thoran)','🍛','LD','veg',['sadya','meals','avial','sambar','choru'],
  [['mattarice',90],['toor',25],['drumstick',20],['ashgourd',30],['carrot',25],['beans',30],['yam',30],['coconut',30],['curd',50],['cabbage',40],['coconutoil',8],['tamarind',3],['turmeric',1],['curryleaf',2]],
  [['amaranth',40],['beetroot',40]],'Rice with sambar, avial (vegetables in coconut-curd), cabbage thoran and curd.');
R('erissery','Matta Rice, Erissery & Beetroot Thoran','🎃','LD','veg',['erissery','pumpkin','meals','rice'],
  [['mattarice',80],['pumpkin',80],['cowpea',30],['coconut',25],['cumin',1],['coconutoil',6],['curryleaf',2],['beetroot',60]],
  [['curd',80],['moringa',20]],'Pumpkin and vanpayar cooked with ground coconut-cumin, topped with roasted coconut. Beetroot thoran on the side.');
R('muthira','Matta Rice & Muthira Curry','🍛','LD','veg',['muthira','horse gram','meals'],
  [['mattarice',75],['horsegram',30],['shallot',15],['coconut',15],['tomato',20],['coconutoil',6],['curryleaf',2],['okra',60]],
  [['amaranth',40],['curd',80]],'Pressure-cook horse gram and simmer in a shallot-coconut masala; okra stir-fry on the side.');
R('kappameen','Kappa & Meen Curry','🍠','LD','nonveg',['kappa','tapioca','fish curry','fish','ayala'],
  [['tapioca',200],['mackerel',100],['shallot',20],['tomato',30],['ginger',4],['garlic',4],['coconutoil',8],['turmeric',1],['curryleaf',2]],
  [['amaranth',40],['moringa',20]],'Boiled, mashed tapioca with a spicy ayala curry made with kudampuli.');
R('prawnrice','Matta Rice & Prawn Curry','🦐','LD','nonveg',['prawn','prawns','shrimp','seafood','chemmeen'],
  [['mattarice',85],['prawns',100],['coconut',25],['shallot',15],['tomato',30],['tamarind',3],['coconutoil',8],['okra',50]],
  [['moringa',20]],'Prawns simmered in coconut-tamarind gravy; vendakka stir-fry on the side.');
R('musselroast','Kallumakkaya Roast & Chapati','🦪','LD','nonveg',['mussels','kallumakkaya','seafood'],
  [['atta',60],['mussels',100],['onion',40],['tomato',30],['ginger',3],['garlic',4],['coconutoil',7],['pepper',1],['cucumber',60]],
  [['coconut',10]],'Roast mussels with caramelised onion, ginger-garlic and pepper. Serve with chapati and cucumber salad.');
R('fishchapati','Neymeen Curry & Chapati','🐟','LD','nonveg',['fish curry','seer fish','fish','chapati'],
  [['atta',60],['seer',100],['coconut',20],['tomato',30],['shallot',15],['coconutoil',6],['beans',60]],
  [['spinach',30]],'Seer fish in a mild coconut curry with chapati and beans thoran.');
R('eggcurryrice','Matta Rice & Egg Curry','🥚','LD','egg',['egg curry','egg','rice'],
  [['mattarice',80],['egg',100],['onion',50],['tomato',40],['coconut',15],['ginger',3],['coconutoil',7],['cabbage',60]],
  [['amaranth',40]],'Boiled eggs in an onion-tomato-coconut curry, with rice and cabbage thoran.');
R('beeffry','Kerala Beef Fry & Rice','🥩','LD','nonveg',['beef','beef fry','beef roast','porotta'],
  [['mattarice',80],['beef',90],['onion',40],['coconut',15],['ginger',4],['garlic',4],['pepper',2],['coconutoil',8],['curryleaf',2],['cabbage',60]],
  [['beetroot',40]],'Slow-roast beef with coconut slivers, pepper and curry leaves. Rice and cabbage thoran on the side.');
R('chickencurry','Chicken Curry & Chapati','🍗','LD','nonveg',['chicken curry','chicken','chapati','porotta'],
  [['atta',70],['chicken',100],['onion',50],['tomato',40],['coconut',15],['ginger',4],['garlic',4],['coconutoil',8],['pepper',1],['turmeric',1],['cucumber',40]],
  [['spinach',30],['flax',5]],'Kerala-style chicken curry with roasted coconut. Whole-wheat chapati instead of maida porotta.');
R('chickenstew','Chicken Stew & Appam','🍗','BD','nonveg',['chicken stew','stew','appam','chicken'],
  [['riceflour',60],['chicken',80],['coconut',30],['potato',40],['carrot',30],['onion',30],['ginger',3],['coconutoil',5],['pepper',1]],
  [['greenpeas',20]],'Chicken and vegetables simmered in coconut milk with whole spices.');
R('chickenbiryani','Chicken Biryani with Raita','🍛','LD','nonveg',['biryani','chicken biryani','chicken','pulao'],
  [['whiterice',80],['chicken',100],['onion',60],['tomato',30],['curd',80],['ginger',5],['garlic',5],['mint',5],['coriander',5],['ghee',8],['cinnamon',1],['cardamom',0.5],['cucumber',50]],
  [['cashew',8],['carrot',30]],'Layer half-cooked rice over spiced chicken masala and dum-cook. Serve with cucumber raita.');
R('eggbiryani','Egg Biryani with Raita','🍛','LD','egg',['biryani','egg biryani','egg','pulao'],
  [['whiterice',80],['egg',100],['onion',60],['tomato',30],['curd',80],['ginger',5],['garlic',5],['mint',5],['ghee',8],['cinnamon',1],['cucumber',50]],
  [['greenpeas',30],['carrot',30]],'Dum-cooked spiced rice with roasted boiled eggs, served with cucumber raita.');
R('vegbiryani','Veg Biryani with Paneer & Raita','🍛','LD','veg',['biryani','veg biryani','pulao','fried rice'],
  [['whiterice',80],['greenpeas',30],['carrot',30],['beans',30],['cauliflower',30],['paneer',30],['onion',50],['curd',80],['mint',5],['ghee',8],['cashew',8]],
  [['soybean',15]],'Fragrant rice dum-cooked with vegetables and paneer; cucumber-curd raita.');
R('rajmarice','Rajma Chawal & Salad','🫘','LD','veg',['rajma','rajma chawal','dal rice','beans'],
  [['mattarice',75],['rajma',40],['onion',40],['tomato',50],['ginger',3],['garlic',3],['coriander',5],['groundnutoil',6],['cucumber',50]],
  [['curd',80]],'Soak and pressure-cook rajma, simmer in onion-tomato gravy. Serve with rice and salad.');
R('dalroti','Dal, Roti & Palak','🫓','LD','veg',['dal','roti','chapati','palak','north indian'],
  [['atta',70],['toor',30],['spinach',80],['tomato',30],['onion',30],['ghee',5],['cumin',1],['garlic',3],['coriander',5]],
  [['curd',80],['flax',5]],'Tempered toor dal, spinach stir-fry and whole-wheat rotis.');
R('palakpaneer','Palak Paneer & Roti','🥬','LD','veg',['palak paneer','paneer','north indian','roti'],
  [['atta',60],['spinach',120],['paneer',50],['onion',30],['tomato',30],['garlic',3],['ghee',5]],
  [['flax',5]],'Blanched spinach purée cooked with paneer cubes; serve with rotis.');
R('paneerbutter','Paneer Butter Masala & Roti','🧈','LD','veg',['paneer butter masala','butter masala','paneer','north indian'],
  [['atta',70],['paneer',60],['tomato',80],['onion',40],['cashew',10],['curd',20],['ghee',5],['capsicum',30]],
  [['greenpeas',30]],'A lighter makhani gravy (tomato, cashew, curd, a little ghee) with paneer and capsicum.');
R('soyacurry','Soya Chunk Curry & Chapati','🫘','LD','veg',['soya','soya chunks','meal maker'],
  [['atta',60],['soybean',30],['onion',40],['tomato',40],['greenpeas',20],['coconut',10],['coconutoil',6],['ginger',3]],
  [['spinach',30]],'Soaked soya simmered in a Kerala-style masala with peas.');
R('chapatikurma','Chapati & Vegetable Kurma','🫓','LD','veg',['chapati','kurma','korma'],
  [['atta',70],['potato',40],['carrot',30],['beans',30],['greenpeas',20],['cauliflower',30],['coconut',20],['cashew',5],['onion',30],['coconutoil',6]],
  [['curd',60]],'Mixed vegetables in a coconut-cashew kurma with whole-wheat chapatis.');
R('vegsoup','Vegetable Soup & Toast','🍲','D','veg',['soup','light dinner','vegetable soup'],
  [['wwbread',50],['carrot',40],['beans',30],['cabbage',40],['tomato',50],['greenpeas',20],['spinach',30],['ghee',3],['pepper',1]],
  [['paneer',30],['sweetcorn',30]],'Simmer vegetables, blend half for body, season with pepper; whole-wheat toast on the side.');
R('chickensoup','Chicken Soup & Toast','🍲','D','nonveg',['soup','chicken soup','light dinner','chicken'],
  [['wwbread',50],['chicken',70],['carrot',40],['cabbage',40],['onion',20],['garlic',3],['pepper',1],['spinach',30]],
  [['sweetcorn',30]],'Clear chicken and vegetable soup with garlic and pepper.');
R('ragidosa','Ragi Dosa & Peanut Chutney','🥞','BD','veg',['ragi','ragi dosa','dosa','millet'],
  [['ragi',50],['riceflour',20],['onion',20],['peanut',15],['coconut',10],['coconutoil',5],['curryleaf',2]],
  [['sesame',5]],'Instant ragi-rice dosa with onion; roasted peanut-coconut chutney.');
R('mushroompeas','Mushroom Peas Masala & Roti','🍄','LD','veg',['mushroom','mushroom masala','north indian'],
  [['atta',70],['mushroom',100],['greenpeas',40],['onion',40],['tomato',50],['groundnutoil',6],['coriander',5]],
  [['curd',80]],'Mushroom and peas in an onion-tomato masala. Tip: sun-dry mushrooms 30 min for extra vitamin D.');

/* ---------------- "Favourite" foods, made healthy ---------------- */
R('pizza','Whole-Wheat Veggie Pizza','🍕','LDS','veg',['pizza','fast food','junk food','cheese'],
  [['atta',70],['cheese',30],['tomato',60],['capsicum',30],['onion',20],['mushroom',30],['sweetcorn',20],['paneer',20],['groundnutoil',5]],
  [['spinach',30],['redcapsicum',30],['broccoli',30]],'Whole-wheat base, home-made tomato sauce, lots of vegetables, paneer and a moderate amount of cheese. Bake.');
R('chickenpizza','Chicken Tikka Pizza (whole-wheat)','🍕','LDS','nonveg',['pizza','chicken pizza','fast food','junk food'],
  [['atta',70],['cheese',25],['chicken',60],['tomato',60],['capsicum',30],['onion',20],['groundnutoil',5]],
  [['spinach',30],['mushroom',30]],'Whole-wheat base topped with curd-marinated grilled chicken, vegetables and cheese.');
R('vegburger','Chickpea Veggie Burger','🍔','LDS','veg',['burger','fast food','junk food','veg burger'],
  [['wwbread',70],['chickpea',35],['potato',40],['carrot',20],['onion',20],['tomato',30],['cucumber',20],['spinach',15],['cheese',15],['groundnutoil',5]],
  [['flax',5],['sesame',5]],'Patty of mashed kadala, potato and carrot, pan-seared; whole-wheat bun with salad and a slice of cheese.');
R('chickenburger','Grilled Chicken Burger','🍔','LDS','nonveg',['burger','chicken burger','fast food','junk food'],
  [['wwbread',70],['chicken',80],['tomato',30],['cucumber',20],['spinach',15],['cheese',10],['curd',20],['groundnutoil',4]],
  [['redcapsicum',30]],'Grilled spiced chicken breast in a whole-wheat bun with curd-mint sauce and salad.');
R('pasta','Whole-Wheat Pasta Primavera','🍝','LD','veg',['pasta','spaghetti','macaroni','italian','white sauce','red sauce'],
  [['semiya',70],['tomato',80],['capsicum',30],['broccoli',50],['mushroom',40],['onion',30],['garlic',4],['cheese',15],['sunfloweroil',6]],
  [['paneer',30],['spinach',30]],'Toss pasta with a garlicky tomato sauce, broccoli, mushroom and capsicum; finish with cheese.');
R('chickenpasta','Chicken & Broccoli Pasta','🍝','LD','nonveg',['pasta','chicken pasta','italian'],
  [['semiya',70],['chicken',70],['broccoli',60],['tomato',60],['garlic',4],['milk',80],['cheese',10],['sunfloweroil',5]],
  [['spinach',30]],'Pasta with grilled chicken, broccoli and a light milk-garlic sauce.');
R('vegnoodles','Veg Hakka Noodles with Paneer','🍜','LDS','veg',['noodles','chowmein','maggi','hakka','chinese'],
  [['semiya',70],['cabbage',50],['carrot',30],['capsicum',30],['beans',20],['onion',20],['paneer',40],['garlic',4],['groundnutoil',6]],
  [['soybean',15],['sesame',5]],'Stir-fry wheat noodles with plenty of vegetables and paneer on high heat.');
R('eggnoodles','Egg Hakka Noodles','🍜','LDS','egg',['noodles','chowmein','maggi','hakka','chinese','egg'],
  [['semiya',70],['egg',100],['cabbage',50],['carrot',30],['capsicum',30],['onion',20],['garlic',4],['groundnutoil',6]],
  [['spinach',30],['sesame',5]],'Wheat noodles stir-fried with scrambled egg and crunchy vegetables.');
R('eggfriedrice','Egg Fried Rice','🍳','LD','egg',['fried rice','egg fried rice','chinese','rice'],
  [['whiterice',75],['egg',100],['carrot',30],['beans',30],['greenpeas',20],['cabbage',30],['onion',20],['garlic',4],['groundnutoil',6]],
  [['broccoli',40]],'Day-old rice stir-fried with egg and finely chopped vegetables.');
R('paneerfriedrice','Paneer Fried Rice','🍳','LD','veg',['fried rice','paneer fried rice','chinese','rice'],
  [['whiterice',75],['paneer',40],['carrot',30],['beans',30],['greenpeas',20],['cabbage',30],['onion',20],['garlic',4],['groundnutoil',6]],
  [['broccoli',40],['soybean',15]],'Rice stir-fried with paneer cubes and vegetables.');
R('fries','Oven-Baked Fries & Mint Dip','🍟','S','veg',['french fries','fries','chips','potato'],
  [['potato',120],['groundnutoil',6],['pepper',0.5],['curd',60],['mint',3]],
  [['sweetpotato',60]],'Cut potatoes into wedges, toss with a teaspoon of oil and bake until crisp. Curd-mint dip.');
R('samosa','Baked Samosa & Mint Chutney','🥟','S','veg',['samosa','puff','cutlet','snack'],
  [['atta',30],['potato',60],['greenpeas',20],['onion',15],['groundnutoil',6],['mint',3],['curd',40]],
  [['carrot',20]],'Whole-wheat pastry filled with spiced potato-peas; brush with oil and bake.');
R('chocolateicecream','Chocolate Ragi Ice Cream','🍦','S','veg',['ice cream','icecream','chocolate ice cream','kulfi','dessert','sweet','chocolate'],
  [['milk',150],['ragi',15],['cocoa',6],['dates',25],['almond',10],['banana',60]],
  [['chia',5],['walnut',10]],'Cook ragi in milk, blend with dates, cocoa and frozen banana, freeze 4 h stirring twice.');
R('mangoicecream','Mango-Banana Nice Cream','🍨','S','veg',['ice cream','icecream','mango ice cream','dessert','sweet','frozen dessert'],
  [['banana',120],['mango',80],['curd',60],['almond',10],['dates',15]],
  [['chia',5],['pumpkinseed',10]],'Blend frozen banana and mango with hung curd and dates until creamy. Eat soft-serve or freeze.');
R('kulfi','Pista-Badam Kulfi (jaggery)','🍦','S','veg',['kulfi','ice cream','icecream','dessert','sweet'],
  [['milk',180],['almond',10],['cashew',8],['jaggery',12],['cardamom',0.5]],
  [['sesame',5]],'Reduce milk by half, sweeten lightly with jaggery, add ground nuts and cardamom, freeze in moulds.');
R('sorbet','Guava-Amla Sorbet','🍧','S','veg',['sorbet','popsicle','ice lolly','ice cream','icecream','frozen dessert'],
  [['guava',100],['amla',20],['honey',10],['mint',2],['lemon',10]],
  [['chia',5]],'Blend guava, amla, honey and mint, strain and freeze. A vitamin-C bomb.');
R('ragicake','Ragi Banana Cake (eggless)','🍰','S','veg',['cake','banana cake','muffin','cupcake','tea cake'],
  [['ragi',25],['atta',15],['banana',60],['jaggery',15],['curd',30],['walnut',10],['ghee',5]],
  [['flax',5],['dates',15]],'Mix mashed banana, curd, jaggery and ghee into ragi-atta flour with walnuts; bake 30 min at 180 °C.');
R('carrotcake','Carrot-Date Cake','🎂','S','egg',['cake','carrot cake','muffin','cupcake','birthday cake'],
  [['atta',30],['carrot',50],['dates',20],['egg',25],['walnut',10],['raisins',10],['sunfloweroil',6],['cinnamon',1]],
  [['flax',5]],'Whole-wheat carrot cake sweetened with dates and raisins; bake as muffins.');
R('brownie','Date-Cocoa Brownie','🍫','S','veg',['brownie','chocolate','cake','chocolate cake','cookies','dessert'],
  [['oats',20],['cocoa',8],['dates',30],['walnut',15],['curd',30],['ghee',4]],
  [['flax',5],['almond',10]],'Blend dates, cocoa, oats and curd, fold in walnuts, bake 20 min. Fudgy with no added sugar.');
R('cookies','Ragi-Oat Cookies','🍪','S','veg',['cookies','biscuits','cookie'],
  [['ragi',15],['oats',15],['jaggery',10],['ghee',6],['almond',8]],
  [['sesame',5],['flax',5]],'Mix flours with powdered jaggery and ghee, press into cookies with chopped almonds, bake 15 min.');
R('payasam','Cherupayar Payasam','🍮','S','veg',['payasam','kheer','pradhaman','dessert','sweet'],
  [['greengram',30],['jaggery',20],['coconut',25],['cardamom',0.5],['cashew',6],['raisins',6],['ghee',4]],
  [['sesame',5]],'Roast and cook green gram, simmer in jaggery syrup and coconut milk; garnish with ghee-fried cashews.');
R('semiyapayasam','Semiya Payasam','🍮','S','veg',['payasam','kheer','semiya','dessert','sweet'],
  [['semiya',25],['milk',200],['dates',15],['cashew',6],['raisins',6],['ghee',3],['cardamom',0.5]],
  [['almond',10]],'Roast vermicelli in ghee, cook in milk, sweeten with date paste.');
R('chocoballs','Choco Date-Nut Energy Balls','🍫','S','veg',['chocolate','ladoo','laddu','sweets','energy balls','candy','dessert'],
  [['dates',30],['almond',10],['sesame',10],['cocoa',5],['coconut',10],['peanut',10]],
  [['flax',5],['pumpkinseed',10]],'Grind dates, nuts, sesame and cocoa; roll into balls and coat with coconut.');
R('chikki','Peanut-Sesame Chikki','🥜','S','veg',['chikki','ellunda','sweets','candy','ladoo'],
  [['peanut',15],['sesame',15],['jaggery',15]],
  [['pumpkinseed',10]],'Melt jaggery to soft-ball stage, stir in roasted peanuts and sesame, set and cut.');
R('unniyappam','Unniyappam (less oil)','🟤','S','veg',['unniyappam','snack','sweets','kerala snack'],
  [['riceflour',30],['banana',40],['jaggery',15],['coconut',10],['sesame',3],['ghee',5]],
  [['ragi',10]],'Rice-banana-jaggery batter with coconut bits, cooked in a lightly greased appam pan.');
R('pazhampori','Pan-Seared Pazham Pori','🍌','S','veg',['pazham pori','pazhampori','banana fritter','fried snack','snack'],
  [['nendran',120],['atta',20],['riceflour',10],['groundnutoil',6]],
  [['sesame',5]],'Dip nendran slices in atta-rice batter and shallow-fry with little oil instead of deep-frying.');
R('sundal','Kadala Sundal','🫘','S','veg',['sundal','chaat','chana','snack'],
  [['chickpea',30],['coconut',10],['curryleaf',2],['coconutoil',3],['lemon',10]],
  [['carrot',30],['amla',10]],'Boiled kadala tempered with mustard and curry leaves, tossed with coconut and lemon.');
R('bhel','Aval Bhel / Chaat','🥗','S','veg',['chaat','bhel','pani puri','street food','snack'],
  [['aval',30],['peanut',15],['onion',20],['tomato',30],['cucumber',30],['coriander',5],['lemon',10],['pomegranate',20]],
  [['greengram',15]],'Toss roasted aval with peanuts, chopped vegetables, pomegranate, lemon and chaat masala.');
R('fruitsalad','Fruit Salad with Curd','🍓','BS','veg',['fruit salad','salad','fruits','fruit'],
  [['papaya',80],['banana',60],['apple',60],['pomegranate',40],['grapes',40],['curd',80]],
  [['chia',5],['almond',10],['guava',50]],'Chop seasonal fruits and toss with thick curd; a little honey if needed.');
R('sproutsalad','Sprouts Salad','🥗','LSD','veg',['salad','green salad','sprouts','healthy','sprouts salad'],
  [['greengram',30],['cucumber',60],['tomato',50],['carrot',40],['onion',20],['lemon',10],['coriander',5],['peanut',10],['pepper',0.5]],
  [['pomegranate',30],['sesame',5],['moringa',15]],'Sprout green gram overnight; toss with chopped vegetables, lemon, pepper and roasted peanuts.');
R('chickensalad','Grilled Chicken Salad','🥗','LD','nonveg',['salad','chicken salad','healthy'],
  [['chicken',80],['cucumber',60],['tomato',50],['capsicum',30],['spinach',30],['sweetcorn',30],['lemon',10],['sesame',5],['curd',30]],
  [['pumpkinseed',10],['redcapsicum',30]],'Grilled spiced chicken over greens and vegetables with a curd-lemon dressing.');
R('eggsalad','Egg & Greens Salad','🥗','LSD','egg',['salad','egg salad','healthy'],
  [['egg',100],['spinach',40],['cucumber',50],['tomato',50],['sweetcorn',30],['lemon',10],['pepper',0.5],['sunflowerseed',8]],
  [['pumpkinseed',10]],'Sliced boiled eggs on spinach with vegetables, sunflower seeds and lemon-pepper dressing.');
R('paneersalad','Paneer Tikka Salad','🥗','LSD','veg',['salad','paneer salad','paneer tikka','healthy'],
  [['paneer',50],['capsicum',40],['onion',20],['tomato',50],['cucumber',50],['curd',30],['lemon',10],['pumpkinseed',8]],
  [['spinach',30],['greengram',15]],'Grill curd-marinated paneer and capsicum; toss with fresh vegetables.');
R('milkshake','Banana-Date Milkshake','🥤','BS','veg',['milkshake','shake','smoothie','banana shake'],
  [['milk',200],['banana',80],['dates',15],['almond',10]],
  [['chia',5],['oats',15]],'Blend chilled milk, banana, dates and almonds. No sugar needed.');
R('chocomilkshake','Chocolate Milkshake (cocoa-date)','🥤','BS','veg',['milkshake','chocolate milkshake','shake','chocolate','cold coffee'],
  [['milk',200],['cocoa',6],['dates',20],['banana',50],['peanut',10]],
  [['flax',5]],'Blend milk with cocoa, dates, banana and a spoon of peanuts for a protein-rich chocolate shake.');
R('lassi','Mango Lassi','🥭','BS','veg',['lassi','mango lassi','shake','mango'],
  [['curd',150],['mango',100],['cardamom',0.3]],
  [['chia',5],['almond',10]],'Blend curd with ripe mango and a pinch of cardamom.');
R('eggfruit','Boiled Egg & Guava','🥚','S','egg',['egg','boiled egg','snack'],
  [['egg',50],['guava',100]],
  [['peanut',15]],'A simple protein + vitamin C snack.');
R('tendercoconutpudding','Tender Coconut Pudding (light)','🥥','S','veg',['pudding','tender coconut','dessert','sweet'],
  [['tendercoconut',150],['milk',120],['coconut',20],['jaggery',10]],
  [['almond',10]],'Set tender-coconut water and milk with agar; fold in soft coconut flesh.');

/* ---------------- More Kerala dishes (new foods) ---------------- */
R('vazhapindi','Rice, Vazhapindi Thoran & Parippu','🎋','LD','veg',['vazhapindi','banana stem','thoran','meals','rice','parippu'],
  [['mattarice',80],['bananastem',80],['coconut',15],['moongdal',25],['greenamaranth',50],['curd',80],['coconutoil',6],['mustard',1],['turmeric',1],['curryleaf',2]],
  [['moringa',20]],'Chop banana stem finely (soak in buttermilk-water so it stays white), make thoran with coconut. Serve with rice, parippu curry, cheera and curd.');
R('idichakka','Rice, Idichakka Thoran & Payar','🍈','LD','veg',['idichakka','jackfruit','chakka','thoran','meals','rice'],
  [['mattarice',70],['rawjackfruit',80],['coconut',20],['cowpea',30],['pumpkinleaf',40],['coconutoil',6],['mustard',1],['curryleaf',2]],
  [['curd',80]],'Boil and crush tender jackfruit, mix with ground coconut and garlic for thoran. Serve with rice and vanpayar curry.');
R('dalia','Broken Wheat Upma','🌾','BD','veg',['upma','broken wheat','nurukku gothambu','dalia','wheat'],
  [['brokenwheat',50],['onion',30],['carrot',30],['beans',20],['greenpeas',20],['peanut',10],['coconutoil',6],['mustard',1],['curryleaf',2]],
  [['coconut',10],['cashew',8]],'Roast broken wheat, then cook in water with tempered vegetables, peanuts and curry leaves.');
R('gothambukanji','Gothambu Kanji & Cherupayar','🍲','BLD','veg',['kanji','wheat','gothambu kanji','porridge','light food'],
  [['brokenwheat',55],['greengram',35],['coconut',15],['shallot',10],['coconutoil',5]],
  [['amaranth',40],['curd',50]],'Cook broken wheat into soft kanji. Serve with green-gram curry tempered with shallots. A higher-fibre option than rice kanji.');
R('chole','Chapati & Vella Kadala Curry','🫓','BLD','veg',['chapati','chole','chana','kadala curry','roti'],
  [['atta',60],['kabuli',35],['onion',30],['tomato',30],['ginger',3],['garlic',3],['coconutoil',5],['corianderseed',2]],
  [['spinach',30]],'Pressure-cook soaked white chickpeas, simmer in an onion-tomato masala. Serve with soft chapatis.');
R('kakka','Rice & Kakka Irachi Roast','🐚','LD','nonveg',['kakka','clam','seafood','fish','meals'],
  [['mattarice',80],['clams',70],['onion',40],['coconut',15],['ginger',3],['garlic',3],['coconutoil',8],['pepper',1],['cabbage',60],['curryleaf',2]],
  [['amaranth',40]],'Boil cleaned clam meat, then roast with onion, coconut slivers, pepper and curry leaves. Rice and cabbage thoran on the side.');
R('duckroast','Appam & Duck Roast','🦆','LD','nonveg',['duck','tharavu','duck roast','appam','roast'],
  [['riceflour',60],['coconut',20],['duck',80],['onion',50],['tomato',20],['ginger',3],['garlic',3],['coconutoil',6],['pepper',1]],
  [['spinach',30]],'Slow-cook skinless duck with onion, ginger, garlic and pepper until dark and dry. Serve with appam.');
R('cornchaat','Masala Corn & Peanut Chaat','🌽','S','veg',['corn','maize','chaat','snack','cholam'],
  [['sweetcorn',80],['peanut',15],['onion',15],['tomato',20],['lemon',5],['coriander',5]],
  [['pomegranate',30]],'Toss boiled corn with roasted peanuts, onion, tomato, lemon and a pinch of chaat masala.');
R('gothambupayasam','Gothambu Payasam','🍮','S','veg',['payasam','kheer','dessert','sweet','wheat'],
  [['brokenwheat',25],['jaggery',20],['coconutmilk',80],['cashew',5],['raisins',5],['ghee',3]],
  [['almond',10]],'Cook broken wheat soft, melt in jaggery, add coconut milk and finish with ghee-fried cashews and raisins.');

/* ---------------- More Kerala fish & seafood ---------------- */
R('chemballicurry','Rice, Chemballi Mulakittathu & Beans Thoran','🐠','LD','nonveg',['fish curry','fish','chemballi','snapper','meals','rice','mulakittathu'],
  [['mattarice',80],['redsnapper',90],['shallot',20],['tomato',20],['redchilli',3],['tamarind',5],['ginger',3],['garlic',3],['methiseed',1],['coconutoil',8],['curryleaf',2],['beans',60],['coconut',10]],
  [['amaranth',40]],'Cook chemballi in a red chilli, shallot and tamarind gravy (mulakittathu) finished with coconut oil and curry leaves. Beans thoran with a little coconut on the side.');
R('kilimeenpollichathu','Rice, Kilimeen Pollichathu & Cabbage Thoran','🐟','LD','nonveg',['fish','kilimeen','pollichathu','meals','rice'],
  [['mattarice',80],['kilimeen',90],['onion',30],['tomato',20],['ginger',3],['garlic',3],['redchilli',2],['turmeric',1],['coconutoil',8],['cabbage',70],['coconut',10],['curryleaf',2]],
  [['moringa',30]],'Coat kilimeen in a chilli–onion–tomato masala, wrap in banana leaf and cook on a tawa (pollichathu). Rice and cabbage thoran on the side.');
R('konjumasala','Chapati & Konju Masala','🦐','LD','nonveg',['prawn','konju','seafood','fish','masala','chapati'],
  [['atta',70],['konju',80],['onion',50],['tomato',30],['ginger',4],['garlic',4],['pepper',1],['turmeric',1],['coconutoil',7],['cucumber',60],['curryleaf',2]],
  [['spinach',30]],'Sauté onion, ginger and garlic, add tomato, pepper and turmeric, then cook the cleaned konju just 4–5 minutes so it stays tender. Serve with chapati and cucumber.');
R('vaalapeera','Kappa & Vaala Meen Peera','🐟','LD','nonveg',['fish','vaala','ribbon fish','meen peera','kappa','tapioca'],
  [['tapioca',180],['ribbonfish',80],['coconut',30],['shallot',20],['greenchilli',5],['ginger',3],['turmeric',1],['tamarind',3],['coconutoil',6],['curryleaf',2]],
  [['amaranth',40]],'Cook small pieces of vaala with crushed coconut, shallot, green chilli, ginger and a little tamarind until dry (peera). Serve with boiled kappa.');
R('kanambumolee','Appam & Kanambu Molee','🐟','LD','nonveg',['fish','kanambu','mullet','molee','stew','appam','fish curry'],
  [['riceflour',60],['coconut',15],['mullet',90],['coconutmilk',80],['onion',40],['greenchilli',5],['ginger',4],['turmeric',1],['coconutoil',6],['curryleaf',2],['tomato',20]],
  [['carrot',40]],'Lightly sear kanambu, then simmer in thin coconut milk with onion, green chilli, ginger and turmeric; finish with thick milk and tomato slices. Serve with appam.');
R('ettacurry','Rice, Etta Curry & Achinga Thoran','🐟','LD','nonveg',['fish curry','fish','etta','catfish','meals','rice'],
  [['mattarice',80],['catfish',90],['tomato',30],['shallot',20],['redchilli',3],['tamarind',5],['coconut',20],['coconutoil',7],['longbeans',60],['curryleaf',2]],
  [['moringa',30]],'Simmer etta in a roasted coconut–chilli gravy soured with tamarind. Achinga payar thoran and rice on the side.');
R('vattafry','Chapati, Vatta Tawa Fry & Salad','🐟','LD','nonveg',['fish','vatta','trevally','fish fry','chapati','salad'],
  [['atta',70],['trevally',90],['onion',30],['redchilli',3],['ginger',3],['garlic',3],['lemon',10],['coconutoil',8],['cucumber',60],['carrot',40]],
  [['beetroot',40]],'Marinate vatta in chilli, ginger, garlic and lemon, then shallow-fry on a tawa with a little coconut oil. Serve with chapati and a cucumber–carrot salad.');
R('manthalmoru','Rice, Manthal Fry & Moru Curry','🐟','LD','nonveg',['fish','manthal','sole','fish fry','moru curry','meals','rice'],
  [['mattarice',80],['sole',90],['curd',60],['coconut',15],['turmeric',1],['redchilli',2],['coconutoil',8],['pumpkin',60],['curryleaf',2],['cumin',1]],
  [['amaranth',40]],'Pan-fry manthal rubbed with chilli and turmeric. Make moru curry with curd, ground coconut, cumin and cooked pumpkin. Serve with rice.');
R('muringaroast','Appam & Kadal Muringa Roast','🦪','LD','nonveg',['oyster','muringa','seafood','fish','roast','appam'],
  [['riceflour',60],['coconut',15],['oyster',70],['onion',50],['tomato',20],['pepper',1],['ginger',3],['garlic',3],['coconutoil',7],['curryleaf',2]],
  [['spinach',30]],'Boil cleaned oysters well, then roast with onion, tomato, ginger, garlic, pepper and curry leaves. Serve with appam.');
R('sheelavumappas','Idiyappam & Sheelavu Meen Mappas','🐟','LD','nonveg',['fish','sheelavu','barracuda','mappas','idiyappam','fish curry'],
  [['riceflour',70],['barracuda',80],['coconutmilk',70],['onion',40],['tomato',30],['ginger',3],['garlic',3],['greenchilli',5],['pepper',1],['coconutoil',6],['curryleaf',2]],
  [['carrot',40]],'Simmer sheelavu in a coconut-milk mappas gravy with onion, tomato, ginger, garlic and pepper. Serve with steamed idiyappam.');
R('rohucurry','Chapati & Rohu Fish Curry','🐟','LD','nonveg',['fish curry','fish','rohu','chapati'],
  [['atta',70],['rohu',90],['tomato',40],['onion',40],['ginger',3],['garlic',3],['turmeric',1],['redchilli',2],['coconutoil',6],['beans',50]],
  [['spinach',30]],'Cook rohu pieces in an onion–tomato curry with ginger, garlic and chilli. Serve with chapati and a beans stir-fry.');

/* ---------------- Kerala banana dishes ---------------- */
R('pazhampuzhungiyathu','Steamed Nendran & Boiled Egg','🍌','BS','egg',['banana','nendran','pazham puzhungiyathu','kerala breakfast','egg'],
  [['nendran',150],['egg',50]],
  [['milk',150]],'Steam a ripe nendran (etha pazham) in its skin for 10 minutes and serve warm with a boiled egg: a classic Kerala breakfast.');
R('kayaerissery','Rice & Kaya Erissery','🍌','LD','veg',['erissery','kaya','raw banana','banana','meals','rice','pumpkin'],
  [['mattarice',80],['rawbanana',70],['pumpkin',50],['cowpea',15],['coconut',25],['cumin',1],['garlic',2],['pepper',1],['coconutoil',6],['curryleaf',2]],
  [['amaranth',40],['sesame',5]],'Cook raw banana, pumpkin and soaked vanpayar with pepper; mash lightly with ground coconut and cumin, and top with coconut roasted in coconut oil.');
R('pazhampulissery','Rice, Pazham Pulissery & Cabbage Thoran','🍌','LD','veg',['pulissery','moru curry','banana','nendran','meals','rice'],
  [['mattarice',80],['nendran',60],['curd',100],['coconut',20],['cumin',1],['greenchilli',3],['methiseed',1],['coconutoil',5],['curryleaf',2],['cabbage',60]],
  [['moringa',30]],'Cook ripe nendran pieces, add ground coconut, cumin and green chilli, then whisked curd; temper with fenugreek and curry leaves. Do not boil after adding curd.');
R('kayathoran','Rice, Kaya Thoran & Parippu','🍌','LD','veg',['thoran','kaya','raw banana','banana','parippu','meals','rice'],
  [['mattarice',80],['rawbanana',80],['coconut',20],['moongdal',25],['shallot',10],['turmeric',1],['mustard',1],['coconutoil',6],['curryleaf',2]],
  [['amaranth',40]],'Stir-fry chopped raw banana with crushed coconut, shallot and turmeric. Serve with rice and a simple moong dal parippu curry.');
R('avalpoovan','Aval Nanachathu with Poovan Pazham','🍌','BS','veg',['aval','poha','banana','poovan','kerala breakfast','snack'],
  [['aval',40],['poovan',100],['coconut',15],['jaggery',10],['cardamom',0.5]],
  [['peanut',15]],'Mix washed aval with grated coconut, jaggery and cardamom and leave 10 minutes to soften; eat with mashed poovan pazham.');
R('ragipazham','Ragi Kurukku with Palayamkodan Pazham','🍌','BS','veg',['ragi','kurukku','porridge','banana','light food','kids'],
  [['ragi',30],['milk',150],['palayamkodan',100],['jaggery',8]],
  [['almond',10]],'Cook ragi flour in milk to a smooth kurukku, sweeten lightly with jaggery and mash in a ripe palayamkodan: gentle for children, elders and the sick.');
R('kanjikaya','Kanji, Payar & Kaya Mezhukkupuratti','🍲','LD','veg',['kanji','porridge','light food','kaya','raw banana','banana','payar'],
  [['whiterice',60],['greengram',25],['rawbanana',70],['shallot',10],['redchilli',1],['turmeric',0.5],['coconutoil',5],['curryleaf',2]],
  [['moringa',30]],'Cook rice kanji and cherupayar separately. Toss sliced raw banana with shallot, chilli flakes and turmeric in coconut oil (mezhukkupuratti). Light and easy to digest.');
R('bananafruitsalad','Chara Poovan & Papaya Fruit Curd','🍌','BS','veg',['fruit','fruit salad','banana','poovan','curd','salad'],
  [['charapoovan',100],['papaya',80],['curd',80],['pomegranate',40],['honey',5]],
  [['chia',5]],'Chop chara poovan, papaya and pomegranate into chilled curd and drizzle a little honey.');

/* ---------------- Festivals & fasting (placed by the Festival / fasting setting) ---------------- */
// meals '' = only placed on the festival day, never chosen for ordinary meals
R('onamsadya','Onam Sadya, Balanced','🌸','','veg',['sadya','sadhya','onam','vishu','festival','meals','avial','olan','payasam'],
  [['mattarice',110],['toor',25],['ghee',3],['drumstick',20],['brinjal',15],['ashgourd',40],['tomato',15],['tamarind',3],['rawbanana',20],['carrot',15],['beans',15],['yam',25],['coconut',25],['curd',50],
   ['cabbage',40],['cowpea',12],['coconutmilk',35],['pumpkin',30],['beetroot',20],['pineapple',20],['bananachips',10],['riceflour',12],['jaggery',12],['poovan',40],['buttermilk',150],['coconutoil',8],['curryleaf',2],['turmeric',1]],
  [['amaranth',30],['sesame',5]],'A full sadya in balanced portions: matta rice with parippu and ghee, sambar, avial, cabbage thoran, olan, erissery, kalan, beetroot-pineapple pachadi, a few banana chips, a small cup of ada pradhaman (sweetened with jaggery), a poovan banana and sambharam. Take a second helping of vegetables, not rice or payasam.');
R('vishukanji','Vishu Kanji with Payar & Thoran','🌼','B','veg',['vishu','kanji','vishu kanji','festival','porridge','payar'],
  [['mattarice',55],['cowpea',20],['coconutmilk',40],['cumin',1],['shallot',10],['cabbage',50],['coconut',10],['coconutoil',4],['curryleaf',2]],
  [['moringa',25],['sesame',5]],'Cook rice and soaked vanpayar together until soft, finish with thin coconut milk and crushed cumin-shallot. Serve with a quick cabbage thoran.');
R('nombukanji','Iftar: Dates, Nombu Kanji & Fruit','🌙','S','veg',['nombu kanji','iftar','ramadan','kanji','dates','fruit'],
  [['dates',20],['whiterice',30],['moongdal',15],['coconutmilk',30],['carrot',20],['onion',10],['ginger',3],['garlic',2],['methiseed',1],['turmeric',0.5],['coconutoil',3],['watermelon',120],['mint',2]],
  [['chia',5],['almond',10]],'Break the fast with 2–3 dates and water. Then a bowl of nombu kanji: rice and moong dal cooked soft with carrot, onion, ginger, garlic and fenugreek, finished with thin coconut milk. End with watermelon.');

/* Side items the planner may add to a meal to complete the week's nutrients */
const MEAL_SIDES = {
  B: [['banana',100],['poovan',100],['guava',100],['papaya',150],['milk',200],['egg',50],['orange',130],['amla',30]],
  L: [['amaranth',60],['sesame',8],['moringa',40],['curd',100],['buttermilk',200],['cucumber',60],['carrot',60],['beetroot',60],['agathi',40],['sardine',50],['greenamaranth',60],['pumpkinleaf',40]],
  S: [['guava',100],['njalipoovan',100],['orange',130],['peanut',20],['sesame',10],['amla',30],['tendercoconut',250],['almond',15],['pumpkinseed',10],['papaya',150],['dates',20],['milk',200],['sunflowerseed',15],['waterapple',100],['popcorn',20]],
  D: [['milk',200],['spinach',60],['curd',100],['chembila',40],['broccoli',60],['mushroom',60],['greenpeas',40],['egg',50],['anchovy',50],['cowpealeaf',40],['quailegg',30]],
};

/* Quick-pick favourite suggestions */
const FAV_SUGGESTIONS = [
  ['🍦','Ice cream'],['🎂','Cake'],['🥗','Salad'],['🍕','Pizza'],['🍔','Burger'],['🍝','Pasta'],
  ['🍜','Noodles'],['🍛','Biryani'],['🐟','Fish curry'],['🍗','Chicken curry'],['🥞','Dosa'],['🍚','Puttu'],
  ['🍮','Payasam'],['🍫','Chocolate'],['🥤','Milkshake'],['🍟','French fries'],['🥪','Sandwich'],['🍳','Fried rice'],
];

/* Words people use → tags in the library */
const FAV_ALIASES = {
  icecream: ['ice cream'], icecreams: ['ice cream'], sweets: ['sweet', 'dessert'], sweet: ['sweet', 'dessert'], desserts: ['dessert'],
  junkfood: ['junk food', 'fries'], fastfood: ['fast food', 'fries'], chocolates: ['chocolate'], choco: ['chocolate'],
  chips: ['fries'], frenchfry: ['fries'], fish: ['fish'], seafood: ['seafood', 'fish'], meat: ['chicken', 'beef'],
  nonveg: ['chicken', 'fish'], eggs: ['egg'], fruits: ['fruit'], juice: ['smoothie'], shake: ['milkshake'],
  porotta: ['porotta'], parotta: ['porotta'], roti: ['roti', 'chapati'], chapathi: ['chapati'], chappathi: ['chapati'],
  meals: ['meals'], rice: ['rice', 'meals'], curry: ['curry'], snacks: ['snack'], cakes: ['cake'], pastry: ['cake'],
  noodle: ['noodles'], maggi: ['noodles'], burgers: ['burger'], pizzas: ['pizza'], salads: ['salad'], kheer: ['payasam'],
  coffee: ['cold coffee'], corn: ['corn'], makka: ['corn'], cholam: ['corn'], chana: ['chana'], chole: ['chole'],
  duck: ['duck'], tharavu: ['duck'], bananafry: ['pazhampori'], erissery: ['erissery'], pulissery: ['pulissery'], pollichathu: ['pollichathu'], prawns: ['prawn'], konju: ['konju'], chemmeen: ['prawn'], kappa: ['kappa'], molee: ['molee'], mappas: ['mappas'], clam: ['clam'], kakka: ['kakka'], upma: ['upma'], wheat: ['wheat'], gothambu: ['wheat'], softdrink: ['smoothie'], cooldrinks: ['smoothie', 'milkshake'],
};
