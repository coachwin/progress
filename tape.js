// Works out if tape measurements were typed in centimetres, and turns them into inches.
// [smallest, usual, biggest] in inches. Waist 86 can't be inches, but is an ordinary waist in cm.
const SIZE = { chest: [26, 38, 65], waist: [20, 34, 65], hip: [26, 42, 75], arm: [7, 13, 25], thigh: [13, 24, 42] };
const CM = 2.54, HALF = Math.log(CM) / 2;
const fits = (k, v) => v >= SIZE[k][0] && v <= SIZE[k][2];
const filled = row => Object.keys(SIZE).filter(k => Number(row[k]) > 0);

// 'cm' or 'in'. One person uses one tape, so all the numbers vote together
export function unitOf(row) {
  const ks = filled(row);
  return ks.length && ks.reduce((s, k) => s + Math.log(row[k] / SIZE[k][1]) - HALF, 0) > 0 ? 'cm' : 'in';
}
// One number in inches. A number that only makes sense in the other unit is left in that one
export function inches(k, v, unit) {
  v = Number(v); if (!(v > 0)) return null;
  const cm = unit === 'cm' ? fits(k, v / CM) || !fits(k, v) : !fits(k, v) && fits(k, v / CM);
  return Math.round((cm ? v / CM : v) * 10) / 10;
}
export const toInches = (row, unit = unitOf(row)) => Object.fromEntries(Object.keys(SIZE).map(k => [k, inches(k, row[k], unit)]));
// The first measurement (already in inches) that no body has: 'small', 'big', or a thigh close to the hips
export function oddOne(row) {
  for (const k of filled(row)) if (!fits(k, row[k])) return [k, row[k] < SIZE[k][0] ? 'small' : 'big'];
  return row.thigh && row.hip && row.thigh > row.hip * 0.8 ? ['thigh', 'legs'] : null;
}
