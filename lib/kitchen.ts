import { clientId } from "./id.ts";
import { products, recipes, slug, type Product, type Cart } from "./catalog.ts";
import { food, cooking, dish } from "./food.ts";
export type Entry = { qty?: number; unit?: string; expiry?: string };
export type Pantry = Record<number, Entry>;
export type KitchenData = {
  pantry: Pantry;
  saved: string[];
  history: Record<string, number>;
  exclude: number[];
};
export const empty: KitchenData = {
  pantry: {},
  saved: [],
  history: {},
  exclude: [],
};
const groups: Record<string, string> = {
  Vegetables:
    "4 5 6 7 18 19 20 21 22 23 25 Capsicum Green_beans Brinjal Drumstick Okra Mushroom Bottle_gourd Ridge_gourd Snake_gourd Bitter_gourd Pumpkin Zucchini Broccoli Radish Sweet_potato Yam Taro Leek Spring_onion Celery Lettuce Turnip Raw_banana Plantain_flower Jackfruit Lotus_stem Ash_gourd Ivy_gourd Cluster_beans Fenugreek_leaves Red_amaranth Baby_corn",
  Fruits:
    "1 0 2 12 Lemon 3 14 13 15 16 17 Pomegranate Pear Strawberry Blueberry Raspberry Blackberry Kiwi Avocado Sweet_lime Mosambi Plum Peach Cherries Muskmelon Lychee Dragon_fruit Custard_apple Papaya_seeds Sapota Raw_mango Passion_fruit Star_fruit",
  Dairy:
    "8 60 11 9 61 63 55 62 64 65 Condensed_milk Milk_powder Khoya Mozzarella Cottage_cheese Sour_cream Cream_cheese Whipping_cream",
  "Rice & grains":
    "Rice 28 Sona_Masoori_rice 29 30 31 32 33 34 35 36 37 38 39 40 41 42 Broken_wheat Bajra Jowar Ragi Foxtail_millet Little_millet Barnyard_millet Kodo_millet Sago Puffed_rice Idli_rava Cornmeal Sorghum_flour Multigrain_flour",
  "Pulses & lentils":
    "44 45 46 47 48 49 50 51 53 Tofu Black_chickpeas Cowpeas Green_gram Horse_gram Moth_beans Sprouts Lima_beans Whole_urad Roasted_gram Red_lentils White_peas",
  "Spices & masalas":
    "78 79 80 81 82 84 85 Garam_masala Cardamom Biryani_masala Sambar_powder Rasam_powder Curry_powder Fennel Fenugreek_seeds Cloves Bay_leaf Asafoetida Nutmeg Mace Carom_seeds Caraway Dry_red_chilli Chaat_masala Amchur Black_salt Oregano Paprika Chilli_flakes Star_anise Saffron White_pepper",
  "Herbs & aromatics":
    "26 27 24 83 Mint Coriander_leaves Basil Parsley Dill Rosemary Thyme Lemongrass Lemongrass_paste Ginger_garlic_paste Kaffir_lime_leaves Chives",
  "Meat & seafood":
    "10 116 119 117 118 120 121 122 123 Sardines Anchovies Pomfret Mackerel Lamb Turkey Squid_rings Chicken_mince",
  "Oils & essentials":
    "54 57 59 56 58 76 77 Jaggery Sesame_oil Rice_bran_oil Canola_oil Honey Brown_sugar Palm_sugar Rock_salt Vinegar",
  "Bread & bakery":
    "66 67 68 69 70 71 72 73 74 75 Breadcrumbs Brown_bread Pita Chapati Tortilla Pizza_base",
  "Nuts & seeds":
    "52 108 109 110 111 112 113 114 115 Sesame_seeds Pumpkin_seeds Flaxseed Chia Sunflower_seeds Poppy_seeds Watermelon_seeds Makhana Hazelnuts",
  "Sauces & condiments":
    "Soy_sauce Ketchup Chilli_sauce Mayonnaise Mustard_sauce Peanut_butter Coconut_milk Tomato_puree Pickle Green_chutney Jam Tahini Pesto Barbecue_sauce Fish_sauce",
  "Pasta & noodles":
    "100 101 102 107 Spaghetti Penne Fusilli Rice_noodles Hakka_noodles Lasagne Millet_noodles",
  "Frozen foods":
    "Frozen_peas Frozen_corn Frozen_spinach Frozen_berries Frozen_paratha Frozen_fries Frozen_mixed_vegetables Ice_cream",
  "Baking ingredients":
    "43 90 Cocoa Baking_powder Baking_soda Vanilla Yeast Gelatin Agar Chocolate_chips Icing_sugar Custard_powder Desiccated_coconut",
  "Packaged foods":
    "86 87 88 89 91 92 93 95 98 99 103 105 106 Cornflakes Muesli Canned_beans Canned_tomatoes Granola Oat_milk Soy_milk Almond_milk",
};
export const names: Record<number, string> = {};
let next = 300;
export const sections = Object.entries(groups).map(([name, list]) => ({
  name,
  ids: list.split(" ").map((s) => {
    const i = Number.isNaN(Number(s)) ? next++ : Number(s);
    names[i] = products[i]?.name || s.replaceAll("_", " ");
    return i;
  }),
}));
const lookup = (s: string) =>
  Number(Object.keys(names).find((k) => names[+k] === s));
export const rice = lookup("Rice"),
  sona = lookup("Sona Masoori rice");
const localNames: Record<string, string[]> = {
  Lemon: ["నిమ్మకాయ", "नींबू"],
  Brinjal: ["వంకాయ", "बैंगन"],
  Okra: ["బెండకాయ", "भिंडी"],
  Mint: ["పుదీనా", "पुदीना"],
  Mushroom: ["పుట్టగొడుగు", "मशरूम"],
  Capsicum: ["క్యాప్సికమ్", "शिमला मिर्च"],
  Tofu: ["టోఫు", "टोफू"],
  "Garam masala": ["గరం మసాలా", "गरम मसाला"],
  "Puffed rice": ["మరమరాలు", "मुरमुरे"],
  "Green gram": ["పెసలు", "साबुत मूंग"],
  "Coriander leaves": ["కొత్తిమీర", "धनिया पत्ती"],
  "Raw mango": ["మామిడికాయ", "कच्चा आम"],
  "Green beans": ["బీన్స్", "फली"],
  Cardamom: ["యాలకులు", "इलायची"],
  Jaggery: ["బెల్లం", "गुड़"],
  "Sona Masoori rice": ["సోనా మసూరి బియ్యం", "सोना मसूरी चावल"],
};
export const ingredient = (i: number, l = "EN") =>
  products[i]
    ? food(products[i], l)
    : i === rice
      ? food({ name: "Rice", i: 28 }, l)
      : localNames[names[i]]?.[l === "TE" ? 0 : l === "HI" ? 1 : 2] || names[i];
const alias: Record<string, string> = {
  Potato: "aloo|alu|bangaladumpa|బంగాళదుంప|బంగాళాదుంపలు|ఆలుగడ్డ|potatoes",
  "Green gram": "pesalu|moong beans",
  "Garam masala": "garam masala powder",
  "Moong Dal": "pesarapappu|moong",
  "Urad Dal": "minapappu|urad",
  Peanuts: "groundnuts|palleelu",
  "Rice Flour": "biyyapu pindi",
  "Puffed rice": "murmura|maramaralu",
  "Raw mango": "mamidikaya",
  Rice: "biyyam|chawal|annam|అన్నం|చావల్",
  Milk: "doodh|paalu|palu",
  Onion: "pyaz|pyaaz|ullipaya|ఉల్లి|ఉల్లిపాయలు|प्याज़",
  Tomato: "tomatoes|tamatar|టమోటా|టమాటాలు|టమాట|టమోటాలు",
  Eggs: "egg|guddu|గుడ్డు",
  Lentils: "dal|pappu|lentil|పప్పు|दाल",
  "Coriander leaves": "coriander|cilantro|dhaniya|kothimeera|కొత్తిమీర|धनिया",
  Chilli: "green chilli|green chillies|పచ్చిమిర్చి|hari mirch|green chili",
  Atta: "wheat flour|whole wheat flour",
  Lemon: "నిమ్మకాయ|नींबू|nimbu",
  Curd: "perugu|dahi",
  "Sunflower Oil": "oil|cooking oil|నూనె|तेल",
  "Toor Dal": "kandi pappu|kandipappu|arhar dal",
  "Sliced Bread": "bread",
  Rava: "sooji|suji|semolina",
  Brinjal: "eggplant|vankaya|వంకాయ|बैंगन",
  Okra: "bhindi|bendakaya|బెండకాయ",
  Salt: "uppu|namak",
  Mint: "pudina|పుదీనా|पुदीना",
  Ginger: "allam|adrak",
  Garlic: "vellulli|lahsun",
  Spinach: "palak|palakura",
  Paneer: "panir",
  Sugar: "cheeni|panchadara",
};
const norm = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}]+/gu, " ")
    .trim();
const variants = Object.keys(names)
  .map(Number)
  .map((i) => ({
    i,
    tokens: [
      names[i],
      ingredient(i, "HI"),
      ingredient(i, "TE"),
      ...(alias[names[i]] || "").split("|"),
    ]
      .map(norm)
      .filter(Boolean),
  }));
function near(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let x = 0;
  while (a[x] === b[x] && x < a.length) x++;
  return (
    a.slice(x + 1) === b.slice(x) ||
    a.slice(x) === b.slice(x + 1) ||
    a.slice(x + 1) === b.slice(x + 1) ||
    (a[x] === b[x + 1] &&
      a[x + 1] === b[x] &&
      a.slice(x + 2) === b.slice(x + 2))
  );
}
export function suggest(text: string) {
  const q = norm(text);
  if (!q) return [];
  return variants
    .map(({ i, tokens }) => ({
      i,
      score: Math.min(
        ...tokens.map((v) =>
          v === q || v + "s" === q || v === q + "s"
            ? 0
            : v.startsWith(q)
              ? 1
              : v.includes(q)
                ? 2
                : near(v, q)
                  ? 3
                  : 4,
        ),
      ),
    }))
    .filter((x) => x.score < 4)
    .sort((a, b) => a.score - b.score)
    .map((x) => x.i);
}
export function recognize(text: string) {
  let q = " " + norm(text) + " ";
  const result = new Set<number>();
  for (const { v, i } of variants
    .flatMap(({ i, tokens }) =>
      tokens.flatMap((v) => [v, v + "s"].map((v) => ({ v, i }))),
    )
    .sort((a, b) => b.v.length - a.v.length)) {
    if (q.includes(" " + v + " ")) {
      result.add(i);
      q = q.replaceAll(" " + v + " ", " ");
    }
  }
  return [...result];
}
export const basics = [54, 76, 78, 80, 79];
const measures: Record<number, number> = {
  4: 90,
  5: 90,
  6: 150,
  7: 80,
  8: 200,
  9: 20,
  10: 3,
  11: 200,
  14: 60,
  24: 4,
  25: 1,
  26: 8,
  27: 6,
  28: 150,
  38: 160,
  44: 100,
  45: 100,
  46: 50,
  48: 140,
  49: 140,
  51: 80,
  52: 30,
  54: 15,
  55: 15,
  57: 10,
  59: 15,
  60: 150,
  61: 40,
  63: 40,
  66: 1,
  76: 3,
  77: 30,
  78: 1,
  79: 2,
  80: 3,
  81: 2,
  82: 1,
  83: 15,
  84: 3,
  85: 1,
  109: 25,
  116: 350,
  117: 300,
  118: 250,
};
export const unit = (i: number) =>
  [8, 54, 56, 57, 58, 59, 62, lookup("Soy sauce")].includes(i)
    ? "ml"
    : [10, 25, lookup("Lemon")].includes(i)
      ? "pcs"
      : i === 66
        ? "pack"
        : "g";
export const weight = (id: number, q: number, u: string) =>
  q *
  (u === "kg" || u === "L"
    ? 1000
    : u === "pcs" && unit(id) === "g"
      ? (
          { 4: 90, 5: 90, 6: 150, 7: 80, 1: 100, 0: 150, 14: 300 } as Record<
            number,
            number
          >
        )[id] || 1
      : 1);
const keys: Record<string, string> = {
  R: "Rice",
  L: "Lemon",
  B: "Brinjal",
  K: "Okra",
  C: "Coriander leaves",
  M: "Mint",
  G: "Garam masala",
  F: "Green gram",
  P: "Puffed rice",
  A: "Cardamom",
  Y: "Soy sauce",
  H: "Baking powder",
  X: "Cocoa",
  U: "Mushroom",
  N: "Raw mango",
  T: "Tofu",
};
export const resolve = (s: string) => (keys[s] ? lookup(keys[s]) : Number(s));
const extra =
  "Vegetable Upma|Masala Dosa|Rasam|Coconut Chutney|Pesarattu|Palakura Pappu|Gongura Pachadi|Pulihora|Andhra Chicken Curry|Gutti Vankaya|Pappu Charu|Bendakaya Fry|Punugulu|Uggani|Paneer Butter Masala|Chole Masala|Rajma Curry|Aloo Paratha|Dal Tadka|Jeera Rice|Palak Paneer|Masala Omelette|Vegetable Sandwich|Egg Fried Rice|Masala Maggi|Bread Upma|Vegetable Fried Rice|Chicken Biryani|Tomato Pasta|Pancakes|Banana Smoothie|Fruit Salad|Chocolate Mug Cake|Carrot Halwa|Rice Kheer|Moong Dal Chilla|Lemon Poha|Vegetable Cutlets|Curd Sandwich|Egg Bhurji|Chicken Pepper Fry|Fish Curry|Prawn Masala|Cabbage Poriyal|Beetroot Pachadi|Carrot Kosambari|Peanut Chutney|Tomato Chutney|Mint Chutney|Ragi Porridge|Mango Lassi|Watermelon Cooler|Coconut Rice|Tamarind Rasam|Potato Masala|Cauliflower Roast|Cucumber Salad|Garlic Bread|French Toast|Cheese Toast|Oats Porridge|Egg Sandwich|Chickpea Salad|Rajma Rice Bowl|Spinach Soup|Tomato Soup|Peas Pulao|Mushroom Stir Fry|Paneer Tikka|Corn Chaat|Vermicelli Payasam|Rava Kesari|Besan Ladoo|Date Nut Balls|Apple Cinnamon Oats|Mango Rice|Coconut Ladoo|Chicken Sandwich".split(
    "|",
  );

// Each row defines cuisine, meal, prep/cook minutes, required quantities for two and optional garnish.
const rows = `NL 15 35 28 7 50:60 5 G:4 54 76|M
SB 500 15 42:160 46 76|54
SB 500 15 33:150 46 76|55
SL 5 20 R:150 52 54 L:1 76|24
SL 5 20 R:120 60 76|81
SB 5 15 33:140 54 5 76|25
SB 5 25 R:120 45:60 55 76|82
SL 10 35 44 4 83 76 84|24
SB 5 12 32:140 52 5 54 76|L
ND 20 10 38 76|55
NL 8 30 44 4 5 54 76|80
ND 10 20 11 4 5 54 76|G
SL 5 20 R:150 4:180 5 54 76|24 81
AD 10 20 10 4 5 54 76|79
NL 10 25 R:150 7 5 54 76|51
ND 5 25 R:100 45:70 7 76|55
AL 5 18 6:300 54 76|79
SB 3 7 10 5:50 76 54:5|25
IB 5 0 1:200 8:300|77
AL 5 25 44 4:180 76 78|24
NL 6 0 18:150 60 76|80
AD 8 22 6:300 5 4 54 76|79
SB 10 15 33:140 7 51 5 54 76|24|Dry roast rava until fragrant. Fry diced onion and carrot in oil, add peas, salt and 360 ml water. Bring to a boil and whisk in rava slowly. Cover on low heat until fluffy.
SB 15 25 106:350 6:250 5 54 76 81|24|Boil potatoes until tender and mash roughly. Pop mustard seeds in oil, soften sliced onion and fold in salted potato. Spread batter thinly on a hot griddle and drizzle oil at the edges. When crisp, spoon the mash down the centre and fold.
SL 5 15 4:180 83 82 80 27 76|C|Soak tamarind in hot water and strain. Pound cumin, pepper and garlic together. Simmer crushed tomatoes with the spices, salt and 500 ml tamarind water until fragrant. Serve steaming with rice.
SB 8 2 14:100 52 25 76|24|Dry roast peanuts and cool. Blend grated coconut, peanuts, chilli and salt with a splash of water. Scrape down the sides and pulse to a soft paste. Spoon beside hot idlis.
AB 250 15 F:160 26 25 54 76|5|Soak whole green gram for four hours and drain. Blend with ginger, chilli, salt and a little water to pouring consistency. Spread thinly on a hot pan and oil the edges. Flip and cook until golden on both sides.
AL 8 30 22:180 44 25 78 76|27|Rinse dal and simmer in 400 ml water with turmeric until soft. Wash and chop spinach, then add it with split chilli. Cook until the leaves are tender and mash with salt. Serve with warm rice.
AL 10 15 23:180 27 25 54 76|81|Wash gongura and dry the leaves thoroughly. Wilt them in half the oil until dark and pulpy. Fry garlic and chillies in the remaining oil, then cool and pound with the leaves and salt. Serve a spoonful with rice.
AL 10 25 R:160 83 52 54 81 78 76|24|Cook rice and spread on a tray. Soak tamarind and strain its pulp. Fry peanuts and mustard in oil, add turmeric and pulp and reduce to a thick glaze. Toss with rice and salt.
AD 15 35 116 5 4 26 27 79 54 76|24|Brown chopped onion in oil and stir in crushed ginger and garlic. Cook chopped tomato and chilli powder down to a thick paste. Add chicken pieces, salt and 150 ml water and simmer covered until fully cooked. Uncover and reduce the sauce.
AD 15 30 B:350 52 14 83 79 54 76|24|Roast peanuts and grind with coconut, chilli powder, salt and tamarind pulp. Slit small brinjals crosswise keeping the stem attached. Stuff with the paste and sear gently in oil. Add a splash of water, cover and cook until tender throughout.
AL 10 35 44 83 5 4 78 76|C|Simmer rinsed dal with turmeric until soft. Mash and loosen with 400 ml water. Add sliced onion, tomato and strained tamarind pulp and boil until the onion is tender. Season and serve as a thin broth.
AL 10 18 K:300 54 79 76|52|Wash okra and pat completely dry. Slice into thin rounds and spread in a wide oiled pan. Fry uncovered, turning occasionally until crisp. Finish with salt and chilli powder.
AS 8 15 106:250 42:35 5:50 25 54:250 76|24|Stir rice flour, minced onion, chilli and salt into thick dosa batter. Heat oil in a deep pan over medium heat. Lower small spoonfuls of batter gently in batches. Turn until golden with fully cooked centres and drain.
AB 8 10 P:100 5 25 54 78 76|L|Rinse puffed rice briefly and squeeze out excess water. Fry sliced onion and green chilli in oil. Stir in turmeric, salt and softened rice. Toss on low heat until warm and serve immediately.
ND 10 25 11 9 4:250 109 63 76 G:3|C|Simmer tomatoes and cashews with a little water until soft. Cool and blend smooth. Melt butter, stir in the puree, garam masala and salt and reduce. Add paneer cubes and finish gently with cream.
NL 490 75 48 5 4 G:5 54 76|C|Soak chickpeas overnight, drain and boil in fresh water until tender. Brown onion in oil, then soften tomatoes with garam masala. Stir in chickpeas, salt and a cup of cooking liquid. Crush a few chickpeas and simmer until thick.
ND 490 80 49 5 4 26 54 76|G|Soak kidney beans overnight, discard the water and rinse. Boil vigorously in fresh water for at least 30 minutes, then simmer until completely tender. Fry onion, ginger and tomato into a paste. Add beans, salt and cooking broth and simmer until creamy.
NB 20 25 38:200 6:220 80 54 76|C|Boil and mash the potatoes with cumin and salt. Knead flour with water into soft dough and rest briefly. Enclose small portions of mash in dough balls and roll gently. Cook both sides on a lightly oiled griddle until browned.
NL 5 30 44 80 27 55 76|79|Simmer washed dal in water until soft. Mash and season with salt. Heat ghee, crackle cumin and toast sliced garlic until golden. Pour over the dal just before serving.
NL 5 20 R:160 80:5 55 76|C|Rinse rice and drain well. Toast cumin in ghee until aromatic. Stir in rice, salt and 320 ml water. Cover and simmer until absorbed, then rest and fluff.
ND 12 20 22:300 11 27 5 54 76|63|Blanch washed spinach briefly and cool. Blend to a thick puree. Sauté garlic and onion in oil until soft and stir in the puree. Season and simmer with paneer cubes until hot.
NB 4 7 10 5:50 4:60 25 54:8 76|C|Beat eggs and salt until frothy. Finely chop onion, tomato and green chilli and stir into the eggs. Heat oil in a small skillet and pour in the mixture. Cook gently, flip and finish until fully set.
IS 10 0 66 18:80 4 9 76|82|Wash and thinly slice cucumber and tomato. Butter four slices of bread. Layer the vegetables with a pinch of salt and close the sandwiches. Cut into triangles and serve immediately.
ID 8 20 R:150 10:2 5 54 76|Y|Cook rice and spread it out to release steam. Scramble eggs in hot oil until set and transfer to a plate. Stir fry chopped onion and rice over high heat. Fold the eggs back in and season.
IS 4 8 100:140 5:50 4 51:40|25|Dice onion and tomato. Simmer them with peas in 360 ml water until softened. Add noodles with their seasoning sachets and stir to separate strands. Cook until the liquid coats the noodles.
SB 5 10 66 5 4 54 81 76|24|Cube four bread slices and toast dry. Pop mustard seeds in oil and fry chopped onion. Add tomato and salt and cook until pulpy. Toss in bread cubes just long enough to coat.
ID 10 20 R:150 7 51 20:100 54 76|Y|Cook rice until just tender and spread out on a plate. Finely shred cabbage and dice carrots. Stir fry vegetables and peas in hot oil until tender but crisp. Add rice and salt and toss over high heat.
AD 40 45 28:180 116 60:80 5 G:6 54 76|M|Marinate chicken with curd, garam masala and salt in the fridge for 30 minutes. Parboil rice in salted water and drain. Brown onions in oil and cook the marinated chicken thoroughly. Layer with rice, cover tightly and steam on low until the grains are tender.
ID 8 18 101:180 4:250 27 59 76|61|Boil pasta in salted water until just tender and reserve some water. Sauté garlic in olive oil and add crushed tomatoes. Simmer until glossy and toss in drained pasta. Loosen with cooking water and serve.
IB 8 12 39:140 8:180 10:1 H:5 77:15 9|1|Mix flour with baking powder and sugar. Beat milk and egg together and fold into the dry mixture. Pour small ladles onto a buttered skillet. Turn when bubbles appear and cook until the centres are set.
IB 5 0 1:200 64:200 31:30|85|Peel and slice bananas. Pulse oats to a fine powder. Blend with banana, yoghurt and a splash of cold water until creamy. Pour into two chilled glasses.
IT 10 0 0:150 1:100 3:100 12:150|L|Wash and dry the fruit. Peel oranges and banana and core the apple. Halve grapes and dice the remaining fruit. Toss gently and serve chilled.
IT 4 3 39:50 X:15 77:30 8:70 54:15 H:2|90|Whisk flour, cocoa, baking powder and sugar together. Stir in milk and oil until smooth. Divide into two wide microwave-safe mugs, leaving space to rise. Microwave separately for 60 seconds each, extending in short bursts until fully cooked. Cool briefly before serving.
NT 10 30 7:350 8:250 55 77|109|Grate peeled carrots finely. Soften in ghee and pour in milk. Simmer and stir frequently until the liquid evaporates. Stir in sugar and cook until glossy.
NT 5 35 R:50 8:500 77 A:1|110|Rinse rice and add to simmering milk. Stir over low heat until rice is very soft. Sweeten with sugar and crushed cardamom. Cool slightly and spoon into bowls.
NB 130 15 45:150 26 25 54 76|5|Soak moong dal for two hours and drain. Blend with ginger, chilli, salt and water to a smooth batter. Spread in thin rounds on an oiled skillet. Cook both sides until golden.
AB 6 10 32:140 L:1 81 54 76|24|Rinse thick poha briefly and drain. Crackle mustard seeds in hot oil. Stir in the poha and salt and steam covered until tender. Remove from heat before squeezing over fresh lemon.
IS 15 20 6:250 7 51 42:30 54 76|82|Boil and drain potatoes, carrots and peas. Mash with salt and just enough rice flour to bind. Shape into small flat patties. Pan fry in oil until golden on both sides.
IS 10 0 66 60:150 7 18:80 76|82|Drain excess liquid from curd. Grate carrot and squeeze moisture from grated cucumber. Mix vegetables with thick curd and salt. Spread between bread slices and serve promptly.
NB 5 9 10 5 4 54 78 76|C|Sauté chopped onion in oil until soft. Add tomato, turmeric and salt and cook until thick. Pour in beaten eggs and stir slowly into soft curds. Cook until fully set.
AD 10 25 116 82:5 27 54 76|24|Coarsely crush black pepper and garlic. Toss chicken pieces with salt and half the pepper. Sauté garlic in oil and add chicken. Cover and cook through, then uncover and finish with the remaining pepper.
AL 12 25 117 83 4 5 79 54 76|24|Extract tamarind pulp in warm water. Sauté onion and tomatoes in oil, then add chilli, salt and tamarind water. Simmer to form a gravy. Slide in fish pieces and simmer gently until cooked through.
AD 10 15 118 5 4 27 79 54 76|C|Clean and devein prawns. Sauté onion and garlic in oil. Stir in chopped tomatoes, salt and chilli powder and cook down to a paste. Add prawns and cook until firm and opaque.
SL 8 12 20:300 14:40 81 54 76|24|Shred cabbage finely. Pop mustard seeds in oil and add cabbage and salt. Sprinkle water and cover until just tender. Fold in grated coconut before serving.
SL 10 15 19:200 60 81 54 76|24|Peel and grate beetroot. Steam until tender and let it cool. Stir into whisked salted curd. Crackle mustard seeds in oil and spoon over the top.
SS 35 0 7:180 45:60 L:1 76|14|Soak moong dal in clean water for 30 minutes, rinse and drain. Grate carrots coarsely. Combine carrot, soaked dal and salt. Squeeze over lemon just before serving.
SB 6 8 52:100 25 83:8 76|27|Dry roast peanuts until golden and cool. Soften tamarind in warm water. Blend peanuts, chilli and tamarind with salt and enough water for a smooth chutney. Serve with dosa.
AB 5 15 4:300 27 25 54 76|81|Sauté garlic and chilli in oil. Add chopped tomatoes and salt and cook until jammy. Allow to cool before pulsing to a coarse chutney. Pair with rice or idli.
NS 8 0 M:40 C:30 25 L:1 76|26|Pick and rinse mint and coriander leaves. Chop chilli and squeeze the lemon. Blend everything with salt and just enough cold water to turn the blades. Chill until serving.
SB 3 10 41:60 8:250 77:20|A|Make a lump-free slurry of ragi flour and 150 ml cold water. Whisk it into simmering milk. Stir continuously until thick and fully cooked. Sweeten and serve warm.
NB 5 0 2:250 60:250 77:15|A|Peel a ripe mango and remove the stone. Purée the flesh with sugar. Add chilled curd and a splash of water. Blend briefly and serve cold.
IS 6 0 15:500 M:8 L:1|77|Cut away watermelon rind and remove seeds. Blend the flesh with mint leaves. Strain and stir in lemon juice. Pour into chilled glasses.
SL 8 20 R:150 14:100 81 57 76|24|Cook rice and loosen the grains. Warm coconut oil and pop mustard seeds. Stir in grated coconut until fragrant but still pale. Fold in rice and salt.
SL 5 18 83:25 80 82 27 76|24|Soak tamarind in hot water and strain into a pot. Crush garlic, pepper and cumin together. Add to the pulp with salt and 450 ml water. Simmer gently until aromatic and serve in cups.
SB 8 20 6:300 5 25 78 81 54 76|24|Boil potatoes, peel and crumble. Pop mustard seeds in oil and soften sliced onion and chilli. Add turmeric, salt and a splash of water. Fold in potatoes and mash lightly to fill dosas.
IS 10 25 21:350 59 82 76|27|Preheat oven to 220°C. Cut cauliflower into equal florets and dry well. Toss with olive oil, pepper and salt. Roast in one layer for 25 minutes, turning halfway.
IS 8 0 18:250 5:40 L:1 76|M|Wash cucumber and slice into half moons. Cut onion very thin and rinse briefly. Toss together with lemon juice. Season just before eating to retain crunch.
IS 5 8 66 9:30 27:10|61|Crush garlic finely and mash into softened butter. Spread on four bread slices. Toast buttered side down in a skillet on medium heat. Flip to crisp the other side and cut into strips.
IB 5 10 66 10:2 8:80 9 85|77|Beat eggs with milk and cinnamon. Dip bread slices briefly on both sides. Melt butter in a skillet and cook the soaked slices until golden and set through. Serve warm.
IS 4 8 66 61:80 9:15|25|Butter four bread slices on one side. Place buttered side down in a pan and top with grated cheese. Cover on low heat until melted. Cut into triangles.
IB 2 8 31:90 8:300|77|Warm milk with 100 ml water. Stir in rolled oats and lower the heat. Cook while stirring until creamy. Let stand briefly to thicken and divide into bowls.
IB 5 12 10:3 66 9 82 76|18|Boil eggs until hard set, cool and peel. Mash with butter, pepper and salt. Toast bread lightly. Divide the filling between two sandwiches and slice.
IS 490 60 48 18:120 5:50 4 L:1 76|C|Soak chickpeas overnight, drain and boil in fresh water until tender. Cool and drain thoroughly. Dice cucumber, onion and tomato. Toss with chickpeas, lemon and salt.
NL 490 85 49:120 R:130 4 80 54 76|5|Soak kidney beans overnight, discard the water, rinse and boil vigorously for 30 minutes before simmering until tender. Cook rice separately. Toast cumin in oil and soften tomatoes. Fold in beans with salt and ladle over rice.
ID 8 15 22:250 5 27 9 76|63|Soften onion and garlic in butter. Add spinach, salt and 400 ml water and simmer just until tender. Cool slightly and blend smooth. Reheat gently and serve in warm bowls.
ID 8 25 4:450 7 27 59 76|82|Soften chopped carrots and garlic in olive oil. Add quartered tomatoes, salt and 300 ml water. Simmer until everything is tender. Cool slightly, purée and return to a gentle simmer.
NL 5 20 R:150 51:120 80 55 76|M|Wash and drain rice. Sizzle cumin in ghee and sauté peas briefly. Stir in rice, salt and 310 ml water. Cover and cook until tender, then rest for five minutes.
ID 8 12 U:300 27 Y:15 54|82|Wipe mushrooms and slice evenly. Heat oil in a wide pan and sear mushrooms in batches. Add chopped garlic when the edges brown. Toss with soy sauce and cook until glazed.
NS 35 15 11:250 60:80 G:4 79 76 54|5|Mix thick curd with garam masala, chilli, oil and salt. Coat large paneer cubes and refrigerate for 30 minutes. Arrange on skewers or a hot griddle. Turn gently until browned on each face.
NS 5 10 37:250 5:40 4 L:1 76|79|Steam corn kernels until tender. Drain and transfer to a bowl. Toss with finely chopped onion and tomato. Dress with lemon and salt and serve warm.
ST 3 18 102:75 8:450 55 77 109|110|Fry cashews in ghee and set aside. Roast broken vermicelli in the same pan. Pour in hot milk and simmer until soft. Dissolve sugar and top with cashews.
ST 5 15 33:100 55:40 77:80 109|A|Toast cashews in ghee and remove. Roast rava in the same pan until fragrant. Gradually stir in 250 ml hot water and cook until tender. Fold in sugar and cashews until glossy.
NT 12 22 40:150 55:70 77:80|A|Powder sugar finely. Roast besan in ghee over low heat, stirring until deeply fragrant and golden. Cool until just warm and mix in powdered sugar. Press into small round sweets.
IT 10 4 111:160 108:40 109:40|14|Pit the dates. Toast almonds and cashews briefly and allow to cool. Pulse nuts coarsely, then blend with dates until sticky. Roll into bite-sized balls.
IB 5 10 0:150 31:90 85 8:280|110|Core and dice the apple. Simmer the pieces with cinnamon and a little water until tender. Stir in milk and oats and cook until thick. Spoon into bowls with the softened fruit.
AL 10 20 R:150 N:100 52 81 54 76|24|Cook rice and let steam escape. Peel and grate raw mango. Toast peanuts and mustard seeds in oil, then soften the mango briefly. Mix through rice with salt.
ST 10 20 14:180 8:180 77:80|A|Reserve a spoonful of grated coconut. Simmer the rest with milk and sugar in a wide pan. Stir until the mixture pulls away from the sides. Cool slightly, shape into balls and coat with reserved coconut.
IS 10 20 116:220 66 82 9 76|18|Poach chicken in lightly salted water until fully cooked. Shred on a clean board and season with pepper. Butter bread slices and layer with warm chicken. Toast both sides until golden and serve immediately.`;
export const book = rows
  .trim()
  .split("\n")
  .map((line, i) => {
    const [head, garnish, method] = line.split("|"),
      [code, prep, cook, ...parts] = head.split(" ");
    const required = parts.map((x) => {
      const [s, n] = x.split(":"),
        id = resolve(s);
      return { id, q: Number(n) || measures[id] || 100 };
    });
    const name = recipes[i]?.name || extra[i - recipes.length];
    const ids = required.map((a) => a.id);
    const cuisine = (
      {
        I: "International",
        N: "North Indian",
        S: "South Indian",
        A: "Andhra",
      } as Record<string, string>
    )[code[0]];
    const meal = (
      {
        T: "Desserts",
        B: "Breakfast",
        L: "Lunch",
        D: "Dinner",
        S: "Snacks",
      } as Record<string, string>
    )[code[1]];
    const diet = ids.some((id) => id === 10 || (id >= 116 && id <= 123))
      ? "Non-vegetarian"
      : ids.some((id) =>
            [8, 9, 11, 55, 60, 61, 63, 64, 66, 100, 101, 102].includes(id),
          )
        ? "Vegetarian"
        : "Vegan";
    return {
      i,
      name,
      slug: slug(name),
      required,
      optional: garnish.split(" ").map(resolve),
      prep: +prep,
      cook: +cook,
      time: +prep + +cook,
      level: +prep + +cook > 40 ? "Moderate" : "Easy",
      cuisine,
      meal,
      diet,
      method: method || cooking[i][2],
      photo: i < 16 ? 176 + i : 192 + i - 16,
    };
  });
export type Recipe = (typeof book)[number];
export const titleOf = (r: Recipe, lang: string) =>
  r.i < 22 ? dish(r.i, r.name, lang) : r.name;
export const mapped = (p: Product) =>
  p.id === 230 ? sona : p.i === 104 ? 31 : p.i;
export function compatible(id: number) {
  return id === rice ? [rice, 28, sona] : id === 54 ? [54] : [id];
}
export function size(p: Product) {
  return p.i === 25
    ? Math.floor((parseInt(p.unit) * 1000) / 5)
    : p.i === 14
      ? 300
      : parseInt(p.unit) * (/kg| L/.test(p.unit) ? 1000 : 1);
}
export function today() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
}
export function amount(id: number, e: Entry) {
  return e.qty == null ? Infinity : weight(id, e.qty, e.unit || unit(id));
}
export function evaluate(
  r: Recipe,
  data: KitchenData,
  cart: Cart,
  ps: Product[],
  servings = 2,
  date = today(),
) {
  const lines = r.required.map(({ id, q }) => {
    const need =
      unit(id) === "pcs" || unit(id) === "pack"
        ? Math.ceil((q * servings) / 2)
        : (q * servings) / 2;
    const ids = compatible(id).filter((k) => !data.exclude.includes(k));
    const sources = ids
      .filter(
        (k) =>
          data.pantry[k] &&
          (!data.pantry[k].expiry || data.pantry[k].expiry! >= date),
      )
      .sort((a, b) =>
        (data.pantry[a].expiry || "z").localeCompare(
          data.pantry[b].expiry || "z",
        ),
      );
    const have = sources.reduce((v, k) => v + amount(k, data.pantry[k]), 0);
    const packs = ps.filter((p) => ids.includes(mapped(p)));
    const inCart = packs.reduce(
      (v, p) => v + size(p) * Math.min(p.stock, cart[p.id] || 0),
      0,
    );
    const gap = Math.max(0, need - have - inCart);
    const options = packs
      .map((p) => ({
        p,
        n: Math.ceil(gap / size(p)),
        left: p.stock - (cart[p.id] || 0),
      }))
      .filter((x) => x.left >= x.n && x.left > 0)
      .sort(
        (a, b) =>
          a.p.price * a.n - b.p.price * b.n ||
          size(a.p) * a.n - size(b.p) * b.n,
      );
    return {
      id,
      need,
      have,
      inCart,
      gap,
      options,
      sources,
      missing: have < need,
    };
  });
  const missing = lines.filter((l) => l.missing),
    available = lines.length - missing.length,
    percent = Math.round((100 * available) / lines.length);
  const cost = lines.reduce(
    (v, l) =>
      v +
      (l.gap
        ? l.options.length
          ? l.options[0].p.price * l.options[0].n
          : Infinity
        : 0),
    0,
  );
  return {
    r,
    lines,
    missing,
    available,
    percent,
    cost,
    expiry:
      lines
        .flatMap((l) => l.sources.map((k) => data.pantry[k].expiry || "z"))
        .sort()[0] || "z",
  };
}
export type Result = ReturnType<typeof evaluate>;

// Use already selected packs first, without pulling unrelated groceries into checkout.
export function recipeSelection(
  result: Result,
  cart: Cart,
  ps: Product[],
  extras?: Cart,
) {
  const selected: Cart = { ...extras },
    reserved: Cart = {};
  const unavailable: number[] = [];
  for (const l of result.missing) {
    let remaining = l.need - l.have;
    for (const p of ps) {
      if (remaining <= 0) break;
      if (!cart[p.id] || !compatible(l.id).includes(mapped(p))) continue;
      const n = Math.min(cart[p.id], p.stock, Math.ceil(remaining / size(p)));
      if (!n) continue;
      remaining -= size(p) * n;
      reserved[p.id] = n;
      selected[p.id] = (selected[p.id] || 0) + n;
    }
    if (remaining > 0 && !l.options.length) unavailable.push(l.id);
    if (extras === undefined && l.gap && l.options.length) {
      const { p, n } = l.options[0];
      selected[p.id] = (selected[p.id] || 0) + n;
    }
  }
  return { selected, reserved, unavailable };
}
export type DirectOrder = ReturnType<typeof recipeSelection> & {
  store: number;
  slug: string;
  uid: string;
  id: string;
};
export function startOrder(
  result: Result,
  cart: Cart,
  ps: Product[],
  store: number,
  uid: string,
  extras?: Cart,
) {
  const order: DirectOrder = {
    ...recipeSelection(result, cart, ps, extras),
    store,
    slug: result.r.slug,
    uid,
    id: clientId(),
  };
  if (!Object.keys(order.selected).length) return;
  sessionStorage.setItem("recipe-order:" + order.id, JSON.stringify(order));
  const destination = new URL("/checkout", window.location.origin);
  destination.searchParams.set("recipe", order.id);
  window.location.assign(destination);
}
export function afterOrder(cart: Cart, direct: DirectOrder) {
  const copy = { ...cart };
  for (const [id, n] of Object.entries(direct.reserved)) {
    if (!copy[+id]) continue;
    copy[+id] -= Math.min(n, direct.selected[+id] || 0);
    if (copy[+id] <= 0) delete copy[+id];
  }
  return copy;
}
export function quickPantry(values: number[]) {
  const pantry: Pantry = {};
  for (const id of values) {
    const k = id === 28 ? rice : id === 239 ? lookup("Lemon") : id;
    if (names[k]) pantry[k] = {};
  }
  return { ...empty, pantry };
}
