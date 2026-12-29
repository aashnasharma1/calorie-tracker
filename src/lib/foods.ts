import type { FoodItem, FoodUnit, Nutrients } from "./nutrients";

// Built-in foods, values per 100 g (or 100 ml for drinks).
// Sources: USDA FoodData Central and Indian Food Composition Tables (IFCT 2017);
// home-cooked dishes are typical-recipe approximations, so treat them as estimates.

type N = number | undefined;

type Row = [
  id: string,
  name: string,
  // kcal, protein, carbs, sugar, fiber, fat, satFat, sodium, potassium, calcium, iron, vitaminC
  // (undefined = not known: it is left out rather than shown as 0)
  v: [number, number, number, N, N, number, N, N, N, N, N, N],
  units: [string, number][],
  extra?: Nutrients,
  basis?: "g" | "ml",
];

const ROWS: Row[] = [
  // Breads & grains
  ["roti", "Roti / Chapati (whole wheat)", [264, 9, 50, 1.5, 6, 3.7, 0.7, 250, 230, 30, 2.8, 0], [["1 roti", 40]]],
  ["paratha", "Paratha (plain)", [326, 6.4, 45, 1.5, 6, 13, 3, 400, 180, 30, 2.2, 0], [["1 paratha", 80]]],
  ["aloo-paratha", "Aloo paratha", [260, 5.5, 36, 2, 4, 10.5, 2.5, 380, 300, 25, 1.8, 4], [["1 paratha", 120]]],
  ["puri", "Puri", [340, 6.5, 42, 1, 3.5, 16, 3, 300, 120, 20, 2, 0], [["1 puri", 25]]],
  ["naan", "Naan (plain)", [291, 9.6, 50.7, 3.2, 2.2, 5.7, 1.3, 465, 125, 75, 3.2, 0], [["1 naan", 90]]],
  ["rice-white", "Rice, white (cooked)", [130, 2.7, 28.2, 0.1, 0.4, 0.3, 0.1, 1, 35, 10, 0.2, 0], [["1 katori", 150], ["1 cup", 158]]],
  ["rice-brown", "Rice, brown (cooked)", [123, 2.7, 25.6, 0.2, 1.6, 1, 0.3, 4, 86, 3, 0.6, 0], [["1 katori", 150], ["1 cup", 195]], { magnesium: 39, zinc: 0.7 }],
  ["jeera-rice", "Jeera rice", [155, 2.8, 27, 0.2, 0.6, 4, 1.8, 200, 50, 12, 0.4, 0], [["1 katori", 150]]],
  ["veg-biryani", "Veg biryani", [160, 3.5, 25, 1.5, 1.8, 5, 1.2, 350, 150, 25, 0.8, 3], [["1 plate", 250]]],
  ["chicken-biryani", "Chicken biryani", [190, 9, 22, 1, 1, 7, 2, 400, 180, 20, 1, 1], [["1 plate", 300]], { cholesterol: 35 }],
  ["poha", "Poha", [160, 3, 28, 1.5, 1.5, 4.5, 0.6, 300, 100, 15, 2.5, 3], [["1 plate", 150]]],
  ["upma", "Upma", [150, 3.5, 22, 1, 1.5, 5.5, 1, 330, 90, 15, 0.8, 2], [["1 plate", 200]]],
  ["idli", "Idli", [130, 4, 27, 0.5, 1.4, 0.6, 0.1, 280, 60, 15, 0.7, 0], [["1 idli", 40]]],
  ["dosa", "Dosa (plain)", [170, 4, 28, 0.5, 1.3, 4.5, 0.8, 290, 70, 12, 0.8, 0], [["1 dosa", 80]]],
  ["masala-dosa", "Masala dosa", [165, 3.5, 25, 1.5, 2, 6, 1.2, 330, 220, 15, 0.9, 5], [["1 dosa", 180]]],
  ["oats", "Oats, rolled (dry)", [379, 13.2, 67.7, 1, 10.1, 6.5, 1.1, 6, 362, 52, 4.3, 0], [["1 cup", 80], ["1 tbsp", 10]], { magnesium: 138, zinc: 3.6 }],
  ["oatmeal", "Oatmeal (cooked in water)", [71, 2.5, 12, 0.3, 1.7, 1.5, 0.3, 4, 70, 9, 0.9, 0], [["1 bowl", 234]]],
  ["bread-white", "Bread, white", [266, 7.6, 50.6, 5.7, 2.4, 3.3, 0.7, 490, 115, 151, 3.6, 0], [["1 slice", 25]]],
  ["bread-brown", "Bread, whole wheat", [252, 12.4, 42.7, 4.4, 6, 3.5, 0.7, 450, 250, 161, 2.5, 0], [["1 slice", 28]]],
  ["cornflakes", "Cornflakes", [357, 7.5, 84, 9.5, 3.3, 0.4, 0.1, 729, 168, 5, 8, 0], [["1 bowl", 30]]],
  ["pasta", "Pasta (cooked)", [158, 5.8, 30.9, 0.6, 1.8, 0.9, 0.2, 1, 44, 7, 0.5, 0], [["1 cup", 140]]],
  ["instant-noodles", "Instant noodles (prepared)", [138, 3, 19, 0.5, 1, 5.5, 2.5, 450, 50, 10, 1, 0], [["1 packet (prepared)", 225]]],
  ["atta", "Whole wheat flour (atta)", [340, 13.2, 72, 0.4, 10.7, 2.5, 0.4, 2, 363, 34, 3.6, 0], [["1 cup", 120], ["1 tbsp", 8]], { magnesium: 137, zinc: 2.6 }],
  ["rice-raw", "Rice, white (raw)", [365, 7.1, 80, 0.1, 1.3, 0.7, 0.2, 5, 115, 28, 0.8, 0], [["1 cup", 185]]],

  // Dals & curries (cooked)
  ["dal-tadka", "Dal tadka (toor/arhar)", [116, 6.5, 15, 1, 3.5, 3.5, 1.5, 300, 250, 25, 1.5, 2], [["1 katori", 150]]],
  ["moong-dal", "Moong dal (cooked)", [105, 7, 15, 1, 3.5, 2, 0.8, 250, 266, 25, 1.4, 1], [["1 katori", 150]]],
  ["chana-dal", "Chana dal (cooked)", [140, 7.5, 18, 1.5, 5, 4, 1, 280, 280, 30, 2, 1], [["1 katori", 150]]],
  ["dal-makhani", "Dal makhani", [160, 6.5, 15, 1.5, 4.5, 8.5, 4.5, 350, 300, 55, 2, 2], [["1 katori", 150]], { cholesterol: 15 }],
  ["rajma", "Rajma curry", [140, 6, 17, 1.5, 5.5, 5, 0.8, 320, 350, 40, 2, 3], [["1 katori", 150]]],
  ["chole", "Chole (chickpea curry)", [165, 7, 20, 2.5, 6, 6.5, 0.9, 350, 290, 50, 2.5, 3], [["1 katori", 150]]],
  ["sambar", "Sambar", [65, 3, 9, 2, 2.5, 2, 0.3, 300, 200, 30, 1, 6], [["1 katori", 150]]],
  ["kadhi", "Kadhi", [90, 3, 7, 3, 0.5, 5.5, 2.5, 330, 150, 90, 0.5, 1], [["1 katori", 150]]],
  ["palak-paneer", "Palak paneer", [165, 7.5, 6, 2, 2, 12.5, 6, 350, 350, 200, 2.5, 15], [["1 katori", 150]], { cholesterol: 25, vitaminA: 300 }],
  ["paneer-butter-masala", "Paneer butter masala", [220, 8, 8, 4, 1.5, 17.5, 9, 400, 200, 180, 1, 6], [["1 katori", 150]], { cholesterol: 40 }],
  ["aloo-sabzi", "Aloo sabzi (dry potato)", [120, 2, 16, 1.5, 2.2, 5.5, 0.8, 300, 380, 15, 0.8, 10], [["1 katori", 150]]],
  ["mixed-veg", "Mixed vegetable curry", [95, 2.5, 9, 3, 3, 5.5, 1, 300, 250, 35, 0.9, 12], [["1 katori", 150]], { vitaminA: 150 }],
  ["bhindi", "Bhindi sabzi (okra)", [100, 2.2, 8, 2, 3.5, 7, 1, 280, 300, 80, 0.8, 15], [["1 katori", 150]]],
  ["chicken-curry", "Chicken curry", [150, 13, 4.5, 2, 1, 9, 2.2, 400, 250, 25, 1.1, 4], [["1 katori", 150]], { cholesterol: 60 }],
  ["butter-chicken", "Butter chicken", [190, 13, 5, 3, 0.8, 13, 6, 420, 250, 40, 1, 4], [["1 katori", 150]], { cholesterol: 75 }],
  ["egg-curry", "Egg curry", [140, 8, 5, 2.5, 1, 10, 2.5, 380, 180, 40, 1.2, 4], [["1 katori", 150]], { cholesterol: 230 }],
  ["fish-curry", "Fish curry", [130, 13, 4, 1.5, 1, 7, 1.5, 400, 300, 30, 0.8, 4], [["1 katori", 150]], { cholesterol: 45 }],
  ["mutton-curry", "Mutton curry", [200, 15, 4, 1.5, 1, 14, 5, 400, 260, 20, 2, 3], [["1 katori", 150]], { cholesterol: 70 }],
  ["pav-bhaji", "Pav bhaji (with 2 pav)", [200, 5, 28, 4, 3.5, 8, 3.5, 480, 250, 50, 1.5, 10], [["1 plate", 300]]],

  // Eggs, meat, fish, plant protein
  ["egg", "Egg, whole (boiled)", [155, 12.6, 1.1, 1.1, 0, 10.6, 3.3, 124, 126, 50, 1.2, 0], [["1 egg", 50]], { cholesterol: 373, vitaminA: 149, vitaminD: 2.2, vitaminB12: 1.1, zinc: 1.1, magnesium: 10 }],
  ["egg-white", "Egg white", [52, 10.9, 0.7, 0.7, 0, 0.2, 0, 166, 163, 7, 0.1, 0], [["1 egg white", 33]], { cholesterol: 0 }],
  ["omelette", "Omelette", [154, 10.6, 0.6, 0.6, 0, 11.7, 3.1, 155, 117, 48, 1.5, 0], [["2-egg omelette", 120]], { cholesterol: 313 }],
  ["chicken-breast", "Chicken breast (cooked)", [165, 31, 0, 0, 0, 3.6, 1, 74, 256, 15, 1, 0], [["1 piece", 120]], { cholesterol: 85, vitaminB12: 0.3, zinc: 1, magnesium: 29 }],
  ["chicken-thigh", "Chicken thigh (cooked)", [209, 26, 0, 0, 0, 10.9, 3, 95, 240, 12, 1.3, 0], [["1 thigh", 100]], { cholesterol: 133 }],
  ["tandoori-chicken", "Tandoori chicken", [165, 25, 3, 1.5, 0.5, 6, 1.8, 450, 300, 30, 1.2, 2], [["1 leg piece", 150]], { cholesterol: 90 }],
  ["salmon", "Salmon (cooked)", [206, 22, 0, 0, 0, 12.4, 2.5, 61, 384, 15, 0.3, 0], [["1 fillet", 150]], { cholesterol: 63, vitaminD: 13, vitaminB12: 2.8 }],
  ["tuna-canned", "Tuna, canned in water", [116, 25.5, 0, 0, 0, 0.8, 0.2, 247, 237, 11, 1, 0], [["1 can (drained)", 120]], { cholesterol: 30, vitaminD: 1.7, vitaminB12: 2.5 }],
  ["paneer", "Paneer", [265, 18.3, 1.2, 1.2, 0, 20.8, 13, 22, 100, 480, 0.2, 0], [["1 cube", 20]], { cholesterol: 66 }],
  ["tofu", "Tofu, firm", [144, 17.3, 2.8, 0.6, 2.3, 8.7, 1.3, 14, 237, 683, 2.7, 0], [["1 block slice", 85]], { magnesium: 58 }],
  ["soya-chunks", "Soya chunks (dry)", [345, 52, 33, 3, 13, 0.5, 0.1, 3, 2000, 350, 9, 0], [["1 katori dry", 30]]],
  ["moong-sprouts", "Moong sprouts", [30, 3, 6, 4, 1.8, 0.2, 0.1, 6, 149, 13, 0.9, 13], [["1 cup", 104]]],
  ["chickpeas", "Chickpeas (boiled)", [164, 8.9, 27.4, 4.8, 7.6, 2.6, 0.3, 7, 291, 49, 2.9, 1.3], [["1 cup", 164]], { magnesium: 48 }],
  ["kidney-beans", "Kidney beans (boiled)", [127, 8.7, 22.8, 0.3, 6.4, 0.5, 0.1, 2, 405, 35, 2.9, 1.2], [["1 cup", 177]]],
  ["toor-dal-raw", "Toor dal (raw)", [343, 21.7, 62.8, 2.9, 15, 1.5, 0.3, 17, 1392, 130, 5.2, 0], [["1 cup", 205]]],
  ["moong-dal-raw", "Moong dal (raw)", [347, 24, 63, 6.6, 16.3, 1.2, 0.3, 15, 1246, 132, 6.7, 4.8], [["1 cup", 207]]],
  ["whey", "Whey protein powder (generic)", [400, 78, 8, 5, 1, 6, 3, 300, 500, 450, 1, 0], [["1 scoop", 30]]],

  // Dairy & fats
  ["milk-toned", "Milk, toned (3% fat)", [60, 3.2, 4.8, 4.8, 0, 3, 1.9, 44, 140, 120, 0, 0], [["1 glass", 250], ["1 cup", 200]], { vitaminB12: 0.45, vitaminA: 46 }, "ml"],
  ["milk-full", "Milk, full cream", [86, 3.2, 4.8, 4.8, 0, 6, 3.8, 44, 140, 120, 0, 0], [["1 glass", 250], ["1 cup", 200]], { vitaminB12: 0.45, vitaminA: 70, cholesterol: 14 }, "ml"],
  ["milk-skim", "Milk, skimmed", [34, 3.4, 5, 5, 0, 0.1, 0.1, 42, 156, 122, 0, 0], [["1 glass", 250], ["1 cup", 200]], { vitaminB12: 0.5 }, "ml"],
  ["curd", "Curd / Dahi (whole milk)", [61, 3.5, 4.7, 4.7, 0, 3.3, 2.1, 46, 155, 121, 0.1, 0.5], [["1 katori", 150], ["1 tbsp", 15]], { vitaminB12: 0.37 }],
  ["greek-yogurt", "Greek yogurt, plain non-fat", [59, 10.2, 3.6, 3.2, 0, 0.4, 0.1, 36, 141, 110, 0.1, 0], [["1 cup", 170]], { vitaminB12: 0.75 }],
  ["buttermilk", "Buttermilk / Chaas (salted)", [25, 1.5, 2.5, 2.5, 0, 1, 0.6, 200, 70, 60, 0, 0], [["1 glass", 250]], {}, "ml"],
  ["lassi-sweet", "Lassi, sweet", [100, 3, 16, 15, 0, 2.8, 1.8, 45, 140, 110, 0.1, 0], [["1 glass", 250]], {}, "ml"],
  ["cheddar", "Cheese, cheddar", [403, 24.9, 1.3, 0.5, 0, 33.1, 18.9, 621, 98, 721, 0.7, 0], [["1 slice", 20]], { cholesterol: 105, vitaminA: 265 }],
  ["cheese-slice", "Cheese slice (processed)", [300, 18, 6, 4, 0, 23, 14, 1200, 150, 600, 0.3, 0], [["1 slice", 20]], { cholesterol: 70 }],
  ["butter", "Butter (salted)", [717, 0.9, 0.1, 0.1, 0, 81, 51, 576, 24, 24, 0, 0], [["1 tsp", 5], ["1 tbsp", 14]], { cholesterol: 215, vitaminA: 684 }],
  ["ghee", "Ghee", [900, 0, 0, 0, 0, 100, 62, 0, 0, 0, 0, 0], [["1 tsp", 5], ["1 tbsp", 13]], { cholesterol: 256, vitaminA: 840 }],
  ["oil", "Cooking oil (vegetable)", [884, 0, 0, 0, 0, 100, 12, 0, 0, 0, 0, 0], [["1 tsp", 4.5], ["1 tbsp", 14]], { cholesterol: 0 }],

  // Fruits
  ["banana", "Banana", [89, 1.1, 22.8, 12.2, 2.6, 0.3, 0.1, 1, 358, 5, 0.3, 8.7], [["1 medium", 118]], { magnesium: 27 }],
  ["apple", "Apple", [52, 0.3, 13.8, 10.4, 2.4, 0.2, 0, 1, 107, 6, 0.1, 4.6], [["1 medium", 182]]],
  ["mango", "Mango", [60, 0.8, 15, 13.7, 1.6, 0.4, 0.1, 1, 168, 11, 0.2, 36.4], [["1 mango (edible part)", 200], ["1 cup sliced", 165]], { vitaminA: 54 }],
  ["orange", "Orange", [47, 0.9, 11.8, 9.4, 2.4, 0.1, 0, 0, 181, 40, 0.1, 53.2], [["1 medium", 131]]],
  ["papaya", "Papaya", [43, 0.5, 10.8, 7.8, 1.7, 0.3, 0.1, 8, 182, 20, 0.3, 60.9], [["1 cup", 145]], { vitaminA: 47 }],
  ["grapes", "Grapes", [69, 0.7, 18.1, 15.5, 0.9, 0.2, 0.1, 2, 191, 10, 0.4, 3.2], [["1 cup", 151]]],
  ["watermelon", "Watermelon", [30, 0.6, 7.6, 6.2, 0.4, 0.2, 0, 1, 112, 7, 0.2, 8.1], [["1 cup diced", 152]]],
  ["pomegranate", "Pomegranate (arils)", [83, 1.7, 18.7, 13.7, 4, 1.2, 0.1, 3, 236, 10, 0.3, 10.2], [["1/2 cup", 87]]],
  ["guava", "Guava", [68, 2.6, 14.3, 8.9, 5.4, 1, 0.3, 2, 417, 18, 0.3, 228], [["1 medium", 100]]],
  ["dates", "Dates", [277, 1.8, 75, 66.5, 6.7, 0.2, 0, 1, 696, 64, 0.9, 0], [["1 date", 8]]],

  // Vegetables
  ["potato", "Potato (boiled)", [87, 1.9, 20.1, 0.9, 1.8, 0.1, 0, 4, 379, 5, 0.3, 13], [["1 medium", 150]]],
  ["onion", "Onion (raw)", [40, 1.1, 9.3, 4.2, 1.7, 0.1, 0, 4, 146, 23, 0.2, 7.4], [["1 medium", 110]]],
  ["tomato", "Tomato (raw)", [18, 0.9, 3.9, 2.6, 1.2, 0.2, 0, 5, 237, 10, 0.3, 13.7], [["1 medium", 123]], { vitaminA: 42 }],
  ["cucumber", "Cucumber", [15, 0.7, 3.6, 1.7, 0.5, 0.1, 0, 2, 147, 16, 0.3, 2.8], [["1 cup sliced", 104]]],
  ["carrot", "Carrot (raw)", [41, 0.9, 9.6, 4.7, 2.8, 0.2, 0, 69, 320, 33, 0.3, 5.9], [["1 medium", 61]], { vitaminA: 835 }],
  ["spinach", "Spinach (raw)", [23, 2.9, 3.6, 0.4, 2.2, 0.4, 0.1, 79, 558, 99, 2.7, 28], [["1 cup", 30]], { vitaminA: 469, magnesium: 79 }],
  ["broccoli", "Broccoli", [34, 2.8, 6.6, 1.7, 2.6, 0.4, 0, 33, 316, 47, 0.7, 89], [["1 cup chopped", 91]], { vitaminA: 31 }],
  ["salad", "Green salad (mixed)", [17, 1.2, 3.3, 1.2, 2.1, 0.3, 0, 28, 240, 40, 0.9, 15], [["1 bowl", 100]]],

  // Nuts & seeds
  ["almonds", "Almonds", [579, 21.2, 21.6, 4.4, 12.5, 49.9, 3.8, 1, 733, 269, 3.7, 0], [["1 almond", 1.2], ["1 handful", 28]], { magnesium: 270, zinc: 3.1 }],
  ["peanuts", "Peanuts (roasted)", [585, 23.7, 21.5, 4.2, 8, 49.7, 6.9, 6, 634, 54, 1.5, 0], [["1 handful", 28]], { magnesium: 176, zinc: 3.3 }],
  ["peanut-butter", "Peanut butter", [588, 25, 20, 9.2, 6, 50, 10, 459, 558, 49, 1.7, 0], [["1 tbsp", 16]], { magnesium: 154 }],
  ["cashews", "Cashews", [553, 18.2, 30.2, 5.9, 3.3, 43.9, 7.8, 12, 660, 37, 6.7, 0.5], [["1 cashew", 1.5], ["1 handful", 28]], { magnesium: 292, zinc: 5.8 }],
  ["walnuts", "Walnuts", [654, 15.2, 13.7, 2.6, 6.7, 65.2, 6.1, 2, 441, 98, 2.9, 1.3], [["1 handful", 28]], { magnesium: 158 }],
  ["chia", "Chia seeds", [486, 16.5, 42.1, 0, 34.4, 30.7, 3.3, 16, 407, 631, 7.7, 1.6], [["1 tbsp", 12]], { magnesium: 335 }],

  // Snacks & sweets
  ["samosa", "Samosa", [290, 5, 32, 2, 3, 16, 3.5, 420, 220, 25, 1.5, 4], [["1 samosa", 90]]],
  ["pakora", "Pakora / Bhajji", [290, 7, 25, 2, 4, 18, 2.5, 400, 250, 40, 2, 0], [["1 piece", 20]]],
  ["dhokla", "Dhokla", [160, 6, 25, 4, 2, 4, 0.8, 450, 150, 30, 1.5, 0], [["1 piece", 30]]],
  ["marie", "Biscuit (Marie type)", [445, 7, 76, 22, 2, 11.5, 5.5, 380, 120, 50, 2, 0], [["1 biscuit", 6]]],
  ["chips", "Potato chips", [536, 7, 53, 0.3, 4.4, 34.6, 11, 525, 1275, 24, 1.6, 15], [["1 small pack", 52]]],
  ["bhujia", "Namkeen / Bhujia", [550, 13, 40, 3, 6, 38, 12, 900, 400, 50, 3, 0], [["1 handful", 30]]],
  ["gulab-jamun", "Gulab jamun", [330, 4, 50, 40, 0.5, 12.5, 6, 60, 100, 90, 0.5, 0], [["1 piece", 50]]],
  ["rasgulla", "Rasgulla", [186, 4, 38, 33, 0, 2, 1.2, 20, 40, 80, 0.2, 0], [["1 piece", 50]]],
  ["jalebi", "Jalebi", [400, 2.5, 60, 45, 0.5, 17, 7, 30, 30, 15, 0.8, 0], [["1 piece", 25]]],
  ["kheer", "Kheer", [140, 3.8, 21, 15, 0.3, 4.5, 2.8, 45, 150, 120, 0.3, 0], [["1 katori", 150]]],
  ["dark-chocolate", "Dark chocolate (70–85%)", [598, 7.8, 45.9, 24, 10.9, 42.6, 24.5, 20, 715, 73, 11.9, 0], [["1 square", 10]], { magnesium: 228 }],
  ["milk-chocolate", "Milk chocolate", [535, 7.7, 59.4, 51.5, 3.4, 29.7, 18.5, 79, 372, 189, 2.4, 0], [["1 bar", 40]], { cholesterol: 23 }],
  ["ice-cream", "Ice cream (vanilla)", [207, 3.5, 23.6, 21.2, 0.7, 11, 6.8, 80, 199, 128, 0.1, 0.6], [["1 scoop", 66]], { cholesterol: 44 }],
  ["sugar", "Sugar", [387, 0, 100, 100, 0, 0, 0, 1, 2, 1, 0, 0], [["1 tsp", 4]]],
  ["honey", "Honey", [304, 0.3, 82.4, 82.1, 0.2, 0, 0, 4, 52, 6, 0.4, 0.5], [["1 tsp", 7], ["1 tbsp", 21]]],
  ["jaggery", "Jaggery (gur)", [383, 0.4, 98, 85, 0, 0.1, 0, 30, 1050, 80, 2.6, 0], [["1 piece", 10]]],

  // Fast food
  ["pizza", "Pizza, cheese", [266, 11.4, 33, 3.6, 2.3, 9.7, 4.5, 598, 172, 188, 2.4, 0], [["1 slice", 107]], { cholesterol: 17 }],
  ["veg-burger", "Veg burger", [240, 7, 32, 5, 3, 9.5, 2.5, 520, 230, 70, 2, 2], [["1 burger", 150]]],
  ["fries", "French fries", [312, 3.4, 41.4, 0.3, 3.8, 14.7, 2.3, 210, 579, 18, 0.8, 4.7], [["1 medium", 117]]],
  // California Burrito (India), Crispy Peri Peri Chicken + Cilantro Rice, Regular. 1 burrito = 400 g.
  // kcal, protein, carbs, fat from the outlet's listing (632 kcal, 30.8 P, 84.2 C, 22.2 F per burrito).
  // The chain publishes no other values: sugar, fiber, sat fat, sodium, minerals, vitamin C and
  // cholesterol are ingredient-based estimates (per burrito ≈ 5 g sugar, 6 g fiber, 7 g sat fat,
  // 1400 mg sodium, 550 mg potassium, 150 mg calcium, 3.5 mg iron, 8 mg vit C, 70 mg cholesterol).
  ["regular-burrito", "California Burrito – Crispy Peri Peri Chicken, Cilantro Rice (Regular)", [158, 7.7, 21.05, 1.25, 1.5, 5.55, 1.75, 350, 137.5, 37.5, 0.875, 2], [["1 burrito", 400]], { cholesterol: 17.5 }],
  ["veg-sandwich", "Veg sandwich (grilled)", [220, 7, 30, 4, 3, 8, 3.5, 480, 200, 100, 1.5, 6], [["1 sandwich", 150]]],

  // Drinks (per 100 ml)
  ["chai", "Tea with milk & sugar (chai)", [50, 1.5, 7, 6.5, 0, 1.8, 1.1, 20, 70, 50, 0, 0], [["1 cup", 150]], {}, "ml"],
  ["coffee-milk", "Coffee with milk & sugar", [50, 1.6, 7, 6.5, 0, 1.7, 1.1, 22, 100, 50, 0, 0], [["1 cup", 150]], {}, "ml"],
  ["black-coffee", "Black coffee", [1, 0.1, 0, 0, 0, 0, 0, 2, 49, 2, 0, 0], [["1 cup", 240]], {}, "ml"],
  ["green-tea", "Green tea", [1, 0.2, 0, 0, 0, 0, 0, 1, 8, 0, 0, 0], [["1 cup", 240]], {}, "ml"],
  ["cola", "Cola (soft drink)", [42, 0, 10.6, 10.6, 0, 0, 0, 4, 2, 2, 0, 0], [["1 can", 330]], {}, "ml"],
  ["orange-juice", "Orange juice", [45, 0.7, 10.4, 8.4, 0.2, 0.2, 0, 1, 200, 11, 0.2, 50], [["1 glass", 250]], {}, "ml"],
  ["coconut-water", "Coconut water", [19, 0.7, 3.7, 2.6, 1.1, 0.2, 0.2, 105, 250, 24, 0.3, 2.4], [["1 glass", 250]], {}, "ml"],
];

export const BUILTIN_FOODS: FoodItem[] = ROWS.map(([id, name, v, units, extra, basis]) => {
  const [calories, protein, carbs, sugar, fiber, fat, satFat, sodium, potassium, calcium, iron, vitaminC] = v;
  const u: FoodUnit[] = units.map(([label, grams]) => ({ label, grams }));
  return {
    id: `b:${id}`,
    name,
    source: "builtin",
    basis: basis ?? "g",
    per100: Object.fromEntries(
      Object.entries({ calories, protein, carbs, sugar, fiber, fat, satFat, sodium, potassium, calcium, iron, vitaminC, ...extra }).filter(([, x]) => x !== undefined),
    ) as Nutrients,
    units: u,
  };
});

export function searchBuiltin(q: string, limit = 20): FoodItem[] {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return BUILTIN_FOODS.filter((f) => {
    const hay = `${f.name} ${f.id}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  }).slice(0, limit);
}
