// Reads what a client logged and says what to do next. Plain rules, so it costs nothing and always gives the same answer.
import { KEYS, blocked } from './products.js?v=3';

const n0 = v => Math.round(Number(v) || 0);
const shift = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const add = (rows, k) => rows.reduce((t, r) => t + (Number(r[k]) || 0), 0);
const words = m => `${m.name} ${(m.items || []).map(i => i.name).join(' ')}`.toLowerCase();
const PLAIN = /\b(kosong|unsweetened|zero|diet|no sugar|sugar[- ]free|o kosong)\b/;
const COFFEE = /\b(kopi|coffee|latte|cappuccino|mocha|frappe|frappuccino|macchiato)\b/;
const PROTEIN_COFFEE = /protein/;
const DRINK = /\b(teh tarik|teh ais|teh o|milk tea|bubble tea|boba|milo|sirap|bandung|cola|coke|pepsi|sprite|100 ?plus|soft drink|soda|cordial|ice(?:d)? lemon tea|fruit juice|orange juice|cham)\b/;
const FRIED = /\b(fried|goreng|crispy|karaage|tempura|nuggets?|fries|keropok|katsu)\b/;
const STIR = /\bstir[- ]?fried\b/g;
const VEG = /\b(veg\w*|sayur|salad|ulam|kailan|kangkung|bayam|spinach|broccoli|brokoli|sawi|choy|cabbage|kobis|beans?|carrots?|cucumber|timun|tomato\w*|okra|bendi|lettuce|mushrooms?|papaya|apple|orange|banana|pisang|berr(?:y|ies)|guava|jambu|watermelon|fruits?|mango|pear|kiwi|dragonfruit)\b/;
const FISH = /\b(fish|ikan|salmon|tuna|sardines?|mackerel|kembung|siakap|tenggiri|prawns?|udang|seafood|squid|sotong)\b/;
const sweet = m => { const w = words(m); return !PLAIN.test(w) && !PROTEIN_COFFEE.test(w) && (DRINK.test(w) || (COFFEE.test(w) && (Number(m.carbs_g) || 0) >= 10)); };
const fried = m => FRIED.test(words(m).replace(STIR, ''));
const list = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

// Food ideas that respect what this client avoids
function foods(kind, avoid = []) {
  const no = (...k) => k.some(x => avoid.includes(x));
  return list(({
    protein: [!no('vegetarian') && 'chicken', !no('fish', 'vegetarian') && 'fish', '2 eggs', !no('soy') && 'tofu or tempeh', no('soy', 'vegetarian') && 'dhal'],
    fat: [!no('fish', 'vegetarian') && 'a palm of fish', !no('nuts') && 'a small handful of nuts', 'a quarter of an avocado', '1 spoon of chia seeds'],
    snack: ['2 boiled eggs', !no('milk') && 'plain Greek yogurt', !no('soy') && 'edamame', !no('nuts') && 'a small handful of nuts', 'a cup of dhal'],
    shake: [!no('milk') && 'low-fat milk', !no('soy') && 'unsweetened soy milk', avoid.includes('milk') && avoid.includes('soy') && '2 boiled eggs'],
  })[kind].filter(Boolean).slice(0, 3).map(x => x.replace('tofu or tempeh', 'tofu')));
}

// One meal, shake or snack: what was good, and at most two things to do next time
export function mealTips(m, avoid = []) {
  const p = n0(m.protein_g), c = n0(m.carbs_g), f = n0(m.fibre_g), k = n0(m.kcal), tips = [];
  if (!k && !(m.items || []).length) return { good: '', tips };
  const shake = m.slot === 'Shake', snack = m.slot === 'Snack';
  if (sweet(m)) tips.push('Ask for the drink kosong or less sweet, or have plain water with it.');
  if (shake) {
    if (p < 20) tips.push(`Get this shake to 20 g of protein or more. It has ${p} g now. Have it with ${foods('shake', avoid)}.`);
    if (f < 4) tips.push('Blend in half a cup of berries or papaya, or 1 spoon of chia seeds, for more fibre.');
    if (k > 400) tips.push('Leave out honey, sugar and extra fruit to bring the calories down.');
  } else if (snack) {
    if (fried(m)) tips.push('Pick something not fried next time.');
    if (p < 8 && k >= 100) tips.push(`Choose a snack with protein so you stay full, like ${foods('snack', avoid)}.`);
    else if (k > 300) tips.push('Have half of this portion. It has the calories of a small meal.');
  } else {
    if (p < 20) tips.push(`Add 1 palm of protein: ${foods('protein', avoid)}. This has ${p} g, aim for 20 g or more.`);
    if (c > 70) tips.push('Take half the rice or noodles, and fill that space with veggies.');
    if (f < 5) tips.push('Add 2 fists of veggies.');
    if (fried(m)) tips.push('Choose grilled, steamed or soup next time instead of fried.');
  }
  const gf = n0(m.good_fat_g), good = p >= (snack ? 8 : 20) ? `${p} g of protein, good.` : f >= (snack ? 3 : 5) ? `${f} g of fibre, good.` : VEG.test(words(m)) ? 'You had veggies or fruit, good.' : gf >= 7 ? `${gf} g of healthy fats, good.` : '';
  return { good, tips: tips.slice(0, 2) };
}

// The last 14 finished days. Days with one entry only are left out, because they are usually half logged
export function look({ meals = [], water = [], weights = [], measurements = [], steps = [], target = {}, profile = {} }, today) {
  const from = shift(today, -14), recent = meals.filter(m => m.date >= from && m.date < today), byDay = {};
  for (const m of recent) (byDay[m.date] ||= []).push(m);
  const days = Object.values(byDay).filter(ms => ms.length >= 2), n = days.length, all = days.flat(), av = k => (n ? add(all, k) / n : 0), count = f => days.filter(f).length;
  const w = water.filter(x => x.date >= from && x.date < today && x.ml > 0);
  const st = steps.filter(x => x.date >= from && x.date < today);
  const mean = (a, b) => { const r = weights.filter(x => x.date > shift(today, a) && x.date <= shift(today, b)); return r.length ? add(r, 'kg') / r.length : null; };
  const now = mean(-7, 0), then = mean(-28, -21), goal = Number(profile.goal_weight) || 0;
  const tape = [...measurements].sort((a, b) => a.week - b.week), a = tape[tape.length - 1], b = tape.filter(x => a && x.week <= a.week - 3).pop();
  const inches = a && b ? ['chest', 'waist', 'hip', 'arm', 'thigh'].reduce((t, k) => t + (a[k] && b[k] ? b[k] - a[k] : 0), 0) : null;
  return {
    n, kcal: av('kcal'), protein: av('protein_g'), fibre: av('fibre_g'), goodFat: av('good_fat_g'), target,
    water: w.length >= 3 ? add(w, 'ml') / w.length : null, waterGoal: target.water_ml || 4000, steps: st.length >= 3 ? add(st, 'steps') / st.length : null, stepsGoal: target.steps_goal || 8000,
    late: count(ms => !ms.some(m => (m.time || '') < '11:00')), sweet: count(ms => ms.some(sweet)), coffee: count(ms => ms.some(m => sweet(m) && COFFEE.test(words(m)))),
    fried: count(ms => ms.some(fried)), veg: count(ms => ms.some(m => VEG.test(words(m)))), fish: all.filter(m => FISH.test(words(m))).length,
    shakes: n ? all.filter(m => m.slot === 'Shake').length / n : 0,
    gain: target.goal === 'gain', bigDinner: count(ms => { const d = ms.filter(m => (m.time || '') >= '18:00'); return ms.length > 2 && add(d, 'kcal') > 0.45 * add(ms, 'kcal'); }),
    steady: target.goal !== 'gain' && now !== null && then !== null && then - now < 0.3 && (!goal || now > goal), kg: now !== null && then !== null ? then - now : null, inches,
  };
}
export const ENOUGH = 3;
const L = ml => `${Number((ml / 1000).toFixed(1))} litres`;

// This week's food advice, most useful first
export function weekTips(x, avoid = []) {
  const out = [], t = x.target; if (x.n < ENOUGH) return out;
  const low = x.kcal < 1000;
  if (low) out.push(['Eat a bit more', `You logged about ${n0(x.kcal)} kcal a day. That's very low, or some meals are missing. Log everything, and message your coach if this is all you ate.`]);
  if (!low && x.gain && t.kcal && x.kcal < t.kcal * 0.9) out.push(['Eat enough to gain', `You average ${n0(x.kcal)} kcal a day and your target is ${t.kcal}. Add a snack between meals and a bigger portion of rice at lunch and dinner.`]);
  if (t.protein_g && x.protein < t.protein_g * 0.85) out.push(['Get more protein', `You average ${n0(x.protein)} g a day and your target is ${t.protein_g} g. Add 1 palm of protein to lunch and dinner: ${foods('protein', avoid)}.`]);
  if (x.sweet >= 2) out.push(['Cut the sweet drinks', `You had them on ${x.sweet} of ${x.n} days. Order kosong, or have plain water.`]);
  if (x.fibre < (t.fibre_g || 25) * 0.8) out.push(['Eat more fibre', `You average ${n0(x.fibre)} g a day, aim for ${t.fibre_g || 25} g. Have 2 fists of veggies at lunch and dinner, and 1 fruit a day.`]);
  if (t.good_fat_g && x.goodFat > 0 && x.goodFat < t.good_fat_g * 0.7) out.push(['Add healthy fats', `You average ${n0(x.goodFat)} g a day and your target is ${t.good_fat_g} g. Add one of these a day: ${foods('fat', avoid)}.`]);
  if (x.water !== null && x.water < x.waterGoal * 0.75) out.push(['Drink more water', `You average ${L(x.water)} a day and your target is ${L(x.waterGoal)}. Finish half of it before 2 pm.`]);
  if (!x.gain && x.steps && x.steps < x.stepsGoal * 0.8) out.push(['Walk a little more', `You average ${Math.round(x.steps).toLocaleString('en')} steps and your goal is ${x.stepsGoal.toLocaleString('en')}. A 10-minute walk after lunch and after dinner adds about 2,000.`]);
  if (x.late * 2 >= x.n) out.push(['Have something in the morning', `Nothing was logged before 11 am on ${x.late} of ${x.n} days. A shake or 2 eggs is enough.`]);
  if (x.fried >= 3) out.push(['Less fried food', `It came up on ${x.fried} of ${x.n} days. Go for grilled, steamed or soup.`]);
  if (!low && !x.gain && x.bigDinner * 2 >= x.n) out.push(['Make dinner lighter', `Dinner is nearly half your food on ${x.bigDinner} of ${x.n} days. Move some of it to lunch.`]);
  if (!low && !x.gain && t.kcal && x.kcal > t.kcal * 1.1) out.push(['Bring the calories down a little', `You average ${n0(x.kcal)} kcal a day and your target is ${t.kcal}. Start with a smaller portion of rice or noodles at dinner.`]);
  return out.slice(0, 3).map(([title, text]) => ({ title, text }));
}
export function wins(x) {
  const out = [], t = x.target; if (x.n < ENOUGH) return out;
  if (t.protein_g && x.protein >= t.protein_g * 0.85) out.push(`Protein is on track at about ${n0(x.protein)} g a day.`);
  if (x.fibre >= (t.fibre_g || 25) * 0.8) out.push(`Fibre is good at about ${n0(x.fibre)} g a day.`);
  if (t.good_fat_g && x.goodFat >= t.good_fat_g * 0.8 && x.goodFat <= t.good_fat_g * 1.4) out.push(`Healthy fats are on track at about ${n0(x.goodFat)} g a day.`);
  if (x.water !== null && x.water >= x.waterGoal * 0.75) out.push(`Water is good at about ${L(x.water)} a day.`);
  if (x.steps >= x.stepsGoal) out.push(`You're hitting your steps, about ${Math.round(x.steps).toLocaleString('en')} a day.`);
  if (x.gain && t.kcal && x.kcal >= t.kcal * 0.9) out.push(`You're eating enough to gain, about ${n0(x.kcal)} kcal a day.`);
  if (!x.gain && x.inches > 0.4) out.push(`You lost ${x.inches.toFixed(1)} inches over the last few weeks.`);
  return out.slice(0, 2);
}

// Drafts for the coach: which products fit, and why, in words the client can read. At most three
export function productIdeas(x, country, avoid = []) {
  const t = x.target, why = {}, set = (k, s) => { why[k] ||= s; };
  if (x.n < ENOUGH || avoid.includes('medical') || x.kcal < 1000) return []; // hardly eating: the coach should talk to them first
  if (x.late * 2 >= x.n && x.shakes < 1.5) set('shake', `You had nothing logged before 11 am on ${x.late} of ${x.n} days. A shake is a quick breakfast.`);
  if (x.steady && t.kcal && x.kcal > t.kcal && x.shakes < 1.5) set('shake', `Your weight has stayed about the same for 3 weeks and you average ${n0(x.kcal)} kcal a day. A shake for one meal makes the calories easier to control.`);
  if (t.protein_g && x.protein < t.protein_g * 0.85) {
    const s = `You average ${n0(x.protein)} g of protein a day and your target is ${t.protein_g} g.`;
    if (x.shakes >= 1) set('protein', `${s} Adding this to the shakes you already have helps close the gap.`); else { set('shake', `${s} A shake is an easy way to add some.`); set('protein', `${s} You can stir this into soup or porridge.`); }
  }
  if (x.coffee >= 2) set(blocked('coffee', country, avoid) ? 'tea' : 'coffee', `You had sweet coffee on ${x.coffee} of ${x.n} days. This is an easy swap.`);
  if (x.sweet - x.coffee >= 2) set('tea', `You had sweet drinks on ${x.sweet} of ${x.n} days. This is an easy swap.`);
  if (x.fibre < (t.fibre_g || 25) * 0.8) set('fibre', `You average ${n0(x.fibre)} g of fibre a day, and the aim is ${t.fibre_g || 25} g. This helps on top of your veggies.`);
  if (x.water !== null && x.water < x.waterGoal * 0.75) set('aloe', `You average ${L(x.water)} of water a day and your target is ${L(x.waterGoal)}. Some flavour can make it easier to drink more.`);
  if (x.veg * 2 < x.n) set('vitamin', `Veggies or fruit showed up on only ${x.veg} of ${x.n} days. Add those first, and this helps cover the gaps.`);
  if (x.n >= 5 && !x.fish) set('omega', `You logged no fish in the last 2 weeks.`);
  return Object.keys(why).filter(k => KEYS.includes(k) && !blocked(k, country, avoid)).slice(0, 3).map(key => ({ key, why: why[key] }));
}
