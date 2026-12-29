export const categories =
  "Fresh Fruits|Fresh Vegetables|Rice & Grains|Atta & Flour|Dal & Pulses|Oils & Ghee|Dairy & Eggs|Bread & Bakery|Masalas & Spices|Snacks & Biscuits|Beverages|Instant Foods|Dry Fruits & Nuts|Meat & Seafood|Cleaning Essentials|Personal Care|Baby Care|Pet Care|Organic Products|Pooja Essentials".split(
    "|",
  );
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");
const names =
  "apple banana mango grapes tomato onion potato carrot milk butter eggs paneer orange papaya coconut watermelon pineapple guava cucumber beetroot cabbage cauliflower spinach gongura curry-leaves chilli ginger garlic basmati-rice brown-rice millet oats poha rava quinoa barley wheat corn atta maida besan ragi-flour rice-flour cornstarch toor-dal moong-dal urad-dal chana-dal chickpeas rajma lentils peas peanuts soybeans sunflower-oil ghee groundnut-oil coconut-oil mustard-oil olive-oil curd cheese buttermilk cream yoghurt lassi sliced-bread buns pav croissant rusk muffin cake cookies baguette bagel salt sugar turmeric chilli-powder cumin mustard-seeds pepper tamarind coriander-powder cinnamon chips crackers namkeen popcorn chocolate bhujia tea coffee cola orange-juice water lemonade mango-juice green-tea noodles pasta vermicelli soup oats idli-batter dosa-batter macaroni almonds cashews raisins dates walnuts pistachios figs apricots chicken fish prawns mutton crab squid tuna salmon detergent dish-soap floor-cleaner broom sponge tissues handwash disinfectant toothpaste shampoo soap toothbrush lotion razor hair-oil facewash baby-powder diapers baby-lotion baby-wipes baby-shampoo feeding-bottle dog-food cat-food birdseed dog-biscuits incense camphor cotton-wicks diya marigold kumkum".split(
    " ",
  );
const ends = [
  18, 28, 38, 44, 54, 60, 66, 76, 86, 92, 100, 108, 116, 124, 132, 140, 146,
  150, 150, 156,
];
const prices = [
  165, 55, 120, 95, 32, 40, 36, 60, 32, 58, 45, 92, 88, 65, 38, 48, 84, 70, 36,
  50, 54, 56, 25, 24, 12, 28, 55, 65, 115, 90, 86, 99, 58, 54, 140, 80, 52, 60,
  58, 48, 90, 76, 55, 62, 145, 120, 135, 95, 115, 150, 108, 90, 110, 105, 145,
  330, 185, 210, 162, 480, 35, 130, 22, 72, 48, 30, 45, 32, 36, 65, 54, 35, 115,
  30, 75, 48, 25, 48, 42, 50, 70, 25, 105, 58, 45, 64,
];
const brands =
  "Orchard Local Daawat Aashirvaad Tata Fortune Amul Britannia Everest Haldiram Tropicana Maggi Happilo Coast Surf-Excel Colgate Himalaya Pedigree Organic-India Mangalam".split(
    " ",
  );
const second =
  "Farmfresh Harvest Kohinoor Pillsbury Sampann Dhara Heritage Modern Catch Parle Real Sunfeast Nutraj Marina Vim Dove Pampers Whiskas Nature Cycle".split(
    " ",
  );
export const stores = ["Delta Fresh", "Godavari Mart", "Coastal Pantry"];
export const products = [
  ...names.keys(),
  ...Array.from({ length: 60 }, (_, i) => i),
  66,
  92,
  100,
  124,
  132,
  76,
  77,
  60,
  61,
  62,
  63,
  64,
  65,
  28,
  28,
  38,
  54,
  44,
  45,
  8,
  9,
  10,
  11,
].map((i, id) => {
  let c = i < 8 ? Math.floor(i / 4) : i < 12 ? 6 : ends.findIndex((e) => i < e);
  if (id >= 156 && id < 164) c = 18;
  const name = names[i]
    .replaceAll("-", " ")
    .replace(/\b\w/g, (x) => x.toUpperCase());
  const brand =
    (
      {
        231: "Aashirvaad",
        232: "Fortune",
        233: "Tata",
        234: "Tata",
        235: "Amul",
        236: "Amul",
        237: "Amul",
        238: "Amul",
        216: "Modern",
        217: "Real",
        218: "Sunfeast",
        219: "Ariel",
        220: "Pepsodent",
        221: "Tata",
        229: "India Gate",
        230: "Sona Masoori",

        125: "Vim",
        101: "Bambino",
        102: "Bambino",
        103: "Knorr",
        104: "Quaker",
        105: "Fresh",
        106: "Fresh",
        107: "Bambino",
      } as Record<number, string>
    )[id] || (id >= 156 ? second[c] : brands[c]).replace("-", " ");
  const unit =
    ["5 kg", "5 L", "500 g", "500 g", "1 L", "500 g", "12 pcs", "500 g"][
      id - 231
    ] ||
    (
      {
        8: "500 ml",
        9: "100 g",
        10: "6 pcs",
        11: "200 g",
        14: "1 pc",
        24: "50 g",
        55: "500 ml",
        76: "1 kg",
        77: "1 kg",
        100: "70 g",
      } as Record<number, string>
    )[i] ||
    [
      "1 kg",
      "1 kg",
      "1 kg",
      "1 kg",
      "1 kg",
      "1 L",
      "200 g",
      "1 pack",
      "100 g",
      "150 g",
      "500 ml",
      "200 g",
      "200 g",
      "500 g",
      "1 pack",
      "1 pack",
      "1 pack",
      "1 pack",
      "1 kg",
      "1 pack",
    ][c];
  const base =
    prices[i] ||
    [
      80, 60, 80, 60, 110, 150, 80, 50, 65, 38, 55, 45, 220, 285, 140, 90, 220,
      180, 90, 50,
    ][c] +
      (i % 7) * 3;
  const price =
    [249, 690, 76, 65, 62, 275, 85, 210][id - 231] ||
    (i === 100
      ? 15
      : id === 230
        ? 62
        : Math.round(base * (id >= 156 ? 0.85 : 1)));
  return {
    id,
    i,
    c,
    name: id === 230 ? "Rice" : name,
    brand,
    unit,
    price,
    mrp: price + Math.ceil((price * ((id % 4) + 1)) / 10),
    image: i + 20,
    stock: id % 47 === 39 ? 0 : 40 + (id % 30),
    slug: slug(brand + " " + name) + "-" + id,
  };
});
export type Product = (typeof products)[number];
export type Cart = Record<number, number>;
export const recipes =
  "vegetable-biryani dosa idli lemon-rice curd-rice upma pongal sambar poha chapati dal-fry paneer-curry tomato-rice egg-curry pulao khichdi potato-fry onion-omelette banana-milkshake tomato-dal cucumber-raita potato-curry"
    .split(" ")
    .map((n, i) => ({
      name: n.replaceAll("-", " ").replace(/\b\w/g, (x) => x.toUpperCase()),
      items: [
        [28, 7, 50, 5],
        [42, 46, 76],
        [33, 46, 76],
        [28, 52, 54],
        [28, 60, 76],
        [33, 54, 5],
        [28, 45, 55],
        [44, 4, 83],
        [32, 52, 5],
        [38, 76],
        [44, 4, 5],
        [11, 4, 5],
        [28, 4, 5],
        [10, 4, 5],
        [28, 7, 5],
        [28, 45, 7],
        [6, 54],
        [10, 5],
        [1, 8],
        [44, 4],
        [18, 60],
        [6, 5, 4],
      ][i],
    }));
export const bundles = [
  "Student Essentials",
  "Bachelor Essentials",
  "Couple Essentials",
  "Family of Four",
  "Large Family Pack",
  "South Indian Kitchen Essentials",
].map((name, i) => ({
  name,
  items: [
    [31, 8, 1, 66, 100],
    [28, 10, 54, 5, 38],
    [28, 44, 54, 8, 38, 4],
    [28, 38, 44, 45, 54, 8, 0, 1],
    [28, 38, 44, 45, 54, 8, 0, 1, 11, 6, 5],
    [28, 46, 44, 83, 24, 54, 33],
  ][i],
}));
export const stages = [
  "Placed",
  "Confirmed",
  "Preparing",
  "Packed",
  "Out for delivery",
  "Delivered",
  "Cancelled",
];
const aliases: Record<string, string> = {
  चावल: "rice",
  బియ్యం: "rice",
  दूध: "milk",
  పాలు: "milk",
  चीनी: "sugar",
  చక్కెర: "sugar",
  प्याज: "onion",
  ఉల్లిపాయ: "onion",
  aloo: "potato",
  pyaaz: "onion",
  doodh: "milk",
  chawal: "rice",
  tamatar: "tomato",
  bananas: "banana",
  onions: "onion",
  tomatoes: "tomato",
  potatoes: "potato",
};
export function matches(p: Product, q: string) {
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((w) =>
      (p.brand + " " + p.name + " " + categories[p.c])
        .toLowerCase()
        .includes(aliases[w] || w),
    );
}
export const subtotal = (ps: Product[], cart: Cart) =>
  Object.entries(cart).reduce((s, [id, n]) => s + ps[+id].price * n, 0);
export function bill(amount: number, code: string) {
  const fee = amount && amount < 499 ? 35 : 0,
    discount =
      /^SAVE(10|[1-9])$/.test(code) && amount >= 300
        ? Math.min(150, Math.floor((amount * Number(code.slice(4))) / 100))
        : 0;
  return { fee, discount, total: amount + fee - discount };
}
export function plan(
  ps: Product[],
  ids: number[],
  budget: number,
  count: number,
) {
  const cart: Cart = {};
  for (let j = 0; j < count; j++)
    for (const i of ids) {
      const p = ps[i];
      if (p.price <= budget && (cart[i] || 0) < p.stock) {
        cart[i] = (cart[i] || 0) + 1;
        budget -= p.price;
      }
    }
  return cart;
}
export function parse(ps: Product[], text: string) {
  const cart: Cart = {},
    unknown: string[] = [];
  for (const line of text
    .toLowerCase()
    .split(/[,\n]/)
    .filter((x) => x.trim())) {
    const m = line.match(
        /(\d+(?:\.\d+)?)\s*(kilograms?|kg|grams?|g|ml|litres?|liters?|l|packets?|packs?|pcs)?\b/,
      ),
      q = line.replace(m?.[0] || "", "").trim();
    const list = ps
      .filter((p) => p.stock && q && matches(p, q))
      .sort(
        (a, b) =>
          Number(b.name.toLowerCase() === (aliases[q] || q)) -
          Number(a.name.toLowerCase() === (aliases[q] || q)),
      );
    const p = list[0];
    if (
      !p ||
      (!p.name.toLowerCase().includes(aliases[q] || q) &&
        new Set(list.map((x) => x.i)).size > 1)
    ) {
      unknown.push(line);
      continue;
    }
    const u = m?.[2] || "",
      v = p.unit.toLowerCase(),
      factor = (s: string) => (/^(k|l)/.test(s) ? 1000 : 1);
    if (
      /^[kgml]/.test(u) &&
      (!/[gl]$/.test(v) || /^[ml]/.test(u) !== v.endsWith("l"))
    ) {
      unknown.push(line);
      continue;
    }
    const n = Math.ceil(
      (Number(m?.[1] || 1) * factor(u)) /
        (/^[kgml]/.test(u) ? parseInt(v) * factor(v.split(" ")[1]) : 1),
    );
    if (!n || n + (cart[p.id] || 0) > p.stock) unknown.push(line);
    else cart[p.id] = (cart[p.id] || 0) + n;
  }
  return { cart, unknown };
}
