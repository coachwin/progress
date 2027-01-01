// Herbalife products by country, from Herbalife's own website for each country (herbalife.com/en-my and so on).
// A product with no entry for a country is never suggested there. Wording stays inside what those pages say.
export const CHECKED = '2026-12-30'; // the day these lists were last compared with the official sites
export const COUNTRIES = { MY: 'Malaysia', SG: 'Singapore', ID: 'Indonesia', AU: 'Australia', GB: 'United Kingdom', OTHER: 'Another country' };
const SITE = { MY: 'en-my', SG: 'en-sg', ID: 'en-id', AU: 'en-au', GB: 'en-gb' };

// What to keep away from, ticked by the coach
export const AVOID = [['vegetarian', 'Vegetarian'], ['milk', 'No milk'], ['soy', 'No soy'], ['fish', 'No fish or seafood'], ['gluten', 'No gluten'], ['nuts', 'No nuts'], ['caffeine', 'No caffeine'], ['medical', 'Pregnant, breastfeeding, on medicine, or has a health condition']];

// in: country → [name there, page, how to take it, what it contains]. '?' means that page lists no allergens
const P = {
  shake: { does: 'A quick meal with protein, fibre, vitamins and minerals, and the calories already counted.', in: {
    MY: ['Formula 1 Nutritious Mixed Soy Protein Drink', 'formula-1-nutritious-mixed-soy-protein-drink-creamy-vanilla-550-g-4466', '2 heaping tablespoons (25 g) in 240 ml low-fat milk, soy milk or water.', 'soy'],
    SG: ['Formula 1 Nutritional Shake Mix', 'formula-1-nutritional-shake-mix-vanilla-cream-550g-4466', '2 heaping tablespoons (26 g) in 250 ml water, non-fat milk or soy milk.', 'soy'],
    ID: ['Formula 1 Shake Mix', 'formula-1-shake-mix-french-vanilla-550g-0118', '2 scoops (25 g) in 240 ml non-fat milk or soy milk.', 'soy milk ?'],
    AU: ['Formula 1 Nutritional Shake Mix', 'formula-1-nutritional-shake-mix-french-vanilla-560g-0141', 'Mix with 300 ml skim milk, as on the label.', 'soy milk gluten'],
    GB: ['Formula 1 Healthy Meal', 'formula-1-healthy-meal-vanilla-cream-550g-4466', '2 scoops (26 g) in 250 ml semi-skimmed milk or fortified soy drink.', 'soy'] } },
  protein: { does: 'Extra protein to stir into a shake, soup or porridge. Protein helps build and maintain muscle.', in: {
    MY: ['Formula 3 Blended Soy and Whey Protein Powder', 'personalized-protein-powder-0242', 'Stir into your shake, soup, yogurt or cereal. 2 to 4 servings a day in total.', 'soy milk'],
    SG: ['Formula 3 Personalized Protein Powder', 'formula-3-personalized-protein-powder-240g-0242', '2 to 4 tablespoons (12 to 24 g) in your shake, soup or yogurt.', 'soy milk'],
    ID: ['Personalized Protein Powder', 'personalized-protein-powder-240g-0242', 'Add to your shake, as on the label.', 'soy milk'],
    AU: ['Personalised Protein Powder', 'personalised-protein-powder-360g-0194', '1 to 4 servings a day. One dessert spoon gives 5 g of protein.', 'soy milk'],
    GB: ['Formula 3 Personalised Protein Powder', 'personalised-protein-powder-240g-0242', '1 to 4 level tablespoons a day in drinks or food. Each gives 5 g of protein.', 'soy milk'] } },
  fibre: { does: 'Soluble and insoluble fibre in one scoop, to support digestion.', in: {
    MY: ['Mixed Fibres with Inulin Powder Drink', 'active-fiber-complex-2864', '1 scoop (7 g, gives 5 g of fibre) in 240 ml water. 1 to 2 times a day.', 'soy'],
    SG: ['Active Fibre Complex', 'active-fiber-complex-apple-210g-2864', '1 scoop (gives 5 g of fibre) in 240 ml water. 1 to 2 times a day.', 'soy'],
    ID: ['Herbalife Mixed Fiber', 'herbalife-mixed-fiber-apple-210g-2864', '1 scoop (7 g) in 240 ml water. 1 to 2 times a day.', 'soy ?'],
    AU: ['Active Fibre Complex', 'active-fibre-complex-apple-210g-2864', '7 g (gives 5 g of fibre) in 240 ml water. 1 to 2 times a day.', 'soy ?'],
    GB: ['Oat Apple Fibre', 'oat-apple-fibre-drink-204g-2554', '1 scoop (gives 5 g of fibre) in 150 ml water, or in your shake.', 'soy gluten'] } },
  aloe: { does: 'Made from aloe vera. Gives plain water some flavour, an easy swap for sweet drinks.', in: {
    MY: ['Herbal Aloe Concentrate Mix', 'herbal-aloe-concentrate-0006', '3 capfuls (15 ml) in 120 ml water, 2 times a day.', '?'],
    SG: ['Herbal Aloe Concentrated Aloe Vera', 'herbal-aloe-concentrated-aloe-vera-original-473ml-0006', '3 capfuls (15 ml) in 120 ml water, 1 to 2 times a day.', '?'],
    ID: ['Herbal Aloe Concentrate', 'herbal-aloe-concentrate-original-473ml-0238', '3 capfuls (15 ml) in 120 ml water.', '?'],
    AU: ['Herbal Aloe Concentrate', 'herbal-aloe-concentrate-original-473ml-0006', '3 capfuls (15 ml) in 120 ml water, 1 to 2 times a day.', '?'],
    GB: ['Herbal Aloe Concentrate Drink', 'herbal-aloe-concentrate-mango-473ml-1065', '3 capfuls (15 ml) in 120 ml water.', '?'] } },
  tea: { does: 'A low-calorie tea, hot or cold, to have in place of sweet drinks. Contains caffeine.', in: {
    MY: ['Tea Mix with Hibiscus', 'herbal-tea-concentrate-lemon-hibiscus-0105', 'Half a teaspoon in 200 to 240 ml hot or cold water.', 'caffeine ?'],
    SG: ['Herbal Concentrate', 'herbal-concentrate-original-51g-0105', 'Half a teaspoon in 200 to 240 ml hot or cold water.', 'caffeine ?'],
    ID: ['Green Tea Pomegranate', 'green-tea-pomegranate-48g-0084', 'Half a teaspoon in 240 ml hot or cold water.', 'caffeine ?'],
    GB: ['Instant Herbal Beverage with Tea Extracts', 'instant-herbal-beverage-tea-extracts-original-51g-178k', 'Half a teaspoon in 200 to 240 ml hot or cold water. 1 to 2 glasses a day.', 'caffeine ?'] } },
  coffee: { does: '15 g of protein and 80 kcal a cup, in place of sweet coffee. Has 80 mg of caffeine.', in: {
    MY: ['High Protein Premix Coffee', 'high-protein-premix-coffee-latte-308g-012k', '2 scoops (22 g) in 250 ml cold or warm water.', 'milk caffeine'],
    AU: ['High Protein Iced Coffee', 'high-protein-iced-coffee-latte-macchiato-flavour-322g-012k', '2 scoops in 320 ml cold water.', 'milk caffeine ?'],
    GB: ['High Protein Iced Coffee', 'high-protein-iced-coffee-latte-macchiato-308g-012k', '2 scoops (22 g) in 250 ml cold water.', 'milk caffeine'] } },
  vitamin: { does: 'Vitamins and minerals to help fill the gaps on days your meals are not balanced. Food comes first.', in: {
    MY: ['Multivitamin & Minerals', 'formula-2-multivitamin-complex-3115', '1 tablet, 3 times a day, with meals.', '?'],
    SG: ['Formula 2 Multivitamin Complex', 'formula-2-multivitamin-complex-90-tablets-3115', '1 tablet, 2 times a day, with meals.', 'soy gluten'],
    ID: ['Multivitamin, Mineral and Herbal Tablets', 'multivitamin-mineral-and-herbal-90-tablets-3115', 'As on the label.', '?'],
    AU: ['Formula 2 Multivitamin Complex', 'formula-2-multivitamin-complex-90-tablets-3115', '1 tablet, 3 times a day.', '?'],
    GB: ['Formula 2 Vitamin & Mineral Complex Women', 'formula2-vitamins-women-85-3g-1819', '1 to 2 tablets a day with meals.', '?'] },
    men: { GB: ['Formula 2 Vitamin & Mineral Complex Men', 'formula-2-vitamin-and-mineral-complex-men-85-3g-1800', '1 to 2 tablets a day with meals.', '?'] } },
  omega: { does: 'Omega-3 (EPA and DHA) from fish oil, for people who rarely eat fish.', in: {
    MY: ['Omega 3 Fish Oil', 'herbalifeline-0065', '1 softgel, 2 to 3 times a day, with a meal.', 'fish vegetarian ?'],
    SG: ['Herbalifeline', 'herbalifeline-60-softgels-0065', '1 softgel, 2 to 3 times a day, with a meal.', 'fish vegetarian soy'],
    ID: ['Herbalifeline 1000', 'herbalifeline-1000-30-softgels-104k', '1 softgel, as on the label.', 'fish vegetarian ?'],
    AU: ['Herbalifeline', 'herbalifeline-90-softgel-capsules-0065', '1 to 2 softgels, 3 times a day, with meals.', 'fish vegetarian soy'],
    GB: ['Herbalifeline Max', 'herbalifeline-max-42g-0043', 'As on the label, with meals.', 'fish vegetarian'] } },
};
// Pack photos, shown straight from Herbalife's own website (not copied). Each is the pack on that country's product page, checked 2027-01-01
const PIC_BASE = 'https://www.herbalife.com/assets/market-reusable-assets/';
const PIC = {
  aloe: { AU: 'en-sg/images/pc-0006-sg.png', GB: 'emea/united-kingdom/images/canister/pc-1065-gb.png', ID: 'apac/indonesia/images/canister/pc-0238-id.png', MY: 'apac/malaysia/images/canister/pc-0006-my.png', SG: 'en-sg/images/pc-0006-sg.png' },
  coffee: { AU: 'apac/australia/images/pc-012k-au.png', GB: 'emea/united-kingdom/images/canister/pc-012k-gb.png', MY: 'apac/malaysia/images/canister/pc-012k-my.png' },
  fibre: { AU: 'apac/australia/images/pc-2864-au.png', GB: 'emea/united-kingdom/images/canister/pc-2554-gb.png', ID: 'apac/indonesia/images/canister/pc-2864-id.png', MY: 'apac/malaysia/images/canister/pc-2864-my.png', SG: 'apac/singapore/images/canister/pc-2864-sg.png' },
  omega: { AU: 'apac/australia/images/pc-0065-au.png', GB: 'emea/united-kingdom/images/canister/pc-0043-gb.png', ID: 'apac/indonesia/images/canister/pc-104k-id.png', MY: 'apac/malaysia/images/canister/pc-0065-my.png', SG: 'en-sg/images/pc-0065-sg.png' },
  protein: { AU: 'apac/australia/images/pc-0194-au.png', GB: 'emea/united-kingdom/images/canister/pc-0242-gb.png', ID: 'apac/indonesia/images/canister/pc-0242-id.png', MY: 'apac/malaysia/images/canister/pc-0242-my.png', SG: 'en-sg/images/pc-0242-sg.png' },
  shake: { AU: 'apac/australia/images/pc-0141-au.png', GB: 'emea/united-kingdom/images/canister/pc-4466-gb.png', ID: 'apac/indonesia/images/canister/pc-0118-id.png', MY: 'apac/malaysia/images/canister/pc-4466-my.png', SG: 'apac/singapore/images/canister/pc-4466-sg.png' },
  tea: { GB: 'emea/united-kingdom/images/canister/pc-178k-gb.png', ID: 'apac/indonesia/images/canister/pc-0084-id.png', MY: 'apac/malaysia/images/canister/pc-0105-my.png', SG: 'en-sg/images/pc-0105.sg.png' },
  vitamin: { AU: 'apac/australia/images/canister/pc-3115-au.png', GB: 'emea/united-kingdom/images/canister/pc-1819-gb.png', GBm: 'emea/united-kingdom/images/canister/pc-1800-gb.png', ID: 'apac/indonesia/images/canister/pc-3115-id.png', MY: 'apac/malaysia/images/canister/pc-3115-my.png', SG: 'apac/singapore/images/canister/pc-3115-sg.png' },
};
// Their photos leave different amounts of empty space, so each one is enlarged to fill its tile
const ZOOM = {shake: {MY: 1.3, SG: 1.28, ID: 1.3, AU: 1.36, GB: 1.28}, protein: {MY: 1.4, SG: 1.82, ID: 1.4, AU: 2.6, GB: 2.6}, fibre: {MY: 1.4, SG: 1.4, ID: 1.4, AU: 2.6, GB: 1.36}, aloe: {MY: 2.6, SG: 2.55, ID: 2.5, AU: 2.55, GB: 1.3}, tea: {MY: 2.6, SG: 2.32, ID: 2.6, GB: 2.6}, coffee: {MY: 2.4, AU: 2.5, GB: 1.36}, vitamin: {MY: 2.6, SG: 1.3, ID: 2.6, AU: 2.31, GB: 2.6, GBm: 2.6}, omega: {MY: 2.6, SG: 2.22, ID: 2.6, AU: 2.4, GB: 2.6}};
export const KEYS = Object.keys(P);

// The product as sold in one country, or null when it isn't sold there
export function product(key, country, sex) {
  const x = (sex === 'male' && P[key]?.men?.[country]) || P[key]?.in[country]; if (!x) return null;
  const has = x[3].split(' ').filter(Boolean);
  const spot = sex === 'male' && P[key]?.men?.[country] ? `${country}m` : country, pic = PIC[key]?.[spot];
  return { key, pic: pic ? PIC_BASE + pic : null, zoom: ZOOM[key]?.[spot] || 1, name: x[0], does: P[key].does, how: x[2], url: `https://www.herbalife.com/${SITE[country]}/u/products/${x[1]}`, has: has.filter(h => h !== '?'), unlisted: has.includes('?') };
}
// Null when it's fine for this client, or the reason it isn't
export function blocked(key, country, avoid = []) {
  const p = product(key, country);
  if (!p) return SITE[country] ? `Not on Herbalife's list for ${COUNTRIES[country]}` : 'No product list for this country yet';
  if (avoid.includes('medical')) return 'Needs a doctor or pharmacist to say yes first';
  const hit = p.has.find(h => avoid.includes(h));
  return hit ? `Doesn't fit: ${AVOID.find(a => a[0] === hit)[1].toLowerCase()}` : null;
}
