import { DEMO, AREAS, SLOTS, api, newId, parse, today, addDays, diffDays, weekNo, num, by, sum, avg7, bodyChange, cleanItems, mealTotals, shrink, faceShot, dayPoints, streak, POINTS, STEPS_GOAL, WATER_GOAL } from './data.js?v=14';
import { mountBody } from './body3d.js?v=5';
import { parseWorkout, parseMeals } from './plan.js?v=1';
import { unitOf, inches, toInches, oddOne } from './tape.js?v=1';
import { flagHtml, codeOptions, localPart, readPhone } from './phone.js?v=1';
import { AVOID, COUNTRIES, KEYS, product, blocked } from './products.js?v=3';
import { ENOUGH, look, mealTips, weekTips, wins, productIdeas } from './tips.js?v=6';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f1 = n => (n === null || n === undefined ? '–' : Number(n).toFixed(1));
const int = n => Math.round(n || 0).toLocaleString('en');
const day = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString('en-GB', o);
const dayName = s => (s === today() ? 'Today' : s === addDays(today(), -1) ? 'Yesterday' : day(s));
const change = n => (n === null ? '–' : Math.abs(n) < 0.05 ? 'No change' : `${f1(Math.abs(n))} ${n > 0 ? 'lost' : 'gained'}`);
const macros = r => `${int(r.protein_g)} g protein · ${int(r.carbs_g)} g carbs · ${int(r.fibre_g)} g fibre · ${int(r.good_fat_g)} g healthy fats`;
const totals = ms => Object.fromEntries(['kcal', 'protein_g', 'carbs_g', 'fibre_g', 'good_fat_g'].map(k => [k, sum(ms, k)]));
const litres = ml => `${Number(((ml || 0) / 1000).toFixed(2))} L`;
const app = $('#app'), sheet = $('#sheet');

const ICON = {
  plate: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#1e1c21" stroke="#c9a55a" stroke-width="2"/><path d="M24 11a13 13 0 0 1 13 13H24z" fill="#e3c684"/><path d="M37 24a13 13 0 0 1-13 13V24z" fill="#c4262b"/><path d="M24 37a13 13 0 0 1 0-26z" fill="#f6f2e8"/></svg>',
  shake: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 15h20l-2.6 28H16.600z" fill="#1e1c21" stroke="#c9a55a" stroke-width="2"/><path d="M15.300 26h17.400l-1.500 15.200H16.800z" fill="#c4262b"/><path d="M12 9h24v6H12z" fill="#e3c684"/><path d="M27 9V4h7" fill="none" stroke="#e3c684" stroke-width="2.500"/></svg>',
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.500 2c.6 4-4.500 6.200-4.500 11 0 0-1.600-.7-1.800-2.800C4.600 12 4 13.800 4 15.400 4 19.600 7.600 22 12 22s8-2.700 8-7.100C20 9.600 14.600 7.700 12.500 2z" fill="#e3c684"/><path d="M12.200 12c.2 2.200-2.700 3-2.700 5.600 0 1.700 1.200 2.700 2.600 2.700s2.700-1 2.700-2.800c0-2.300-2.100-3.200-2.600-5.500z" fill="#c4262b"/></svg>',
  crown: '<svg viewBox="0 0 40 28" aria-hidden="true"><path d="M3 25 1 7l10 7L20 2l9 12 10-7-2 18z" fill="#e3c684"/><circle cx="20" cy="18" r="3" fill="#c4262b"/></svg>',
  weigh: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.500 10a6.500 6.500 0 0 1 9 0l-2.500 3h-4z"/></svg>',
  food: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-3 0-3-11 1-11v11z"/></svg>',
  drop: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3c4 5 6 8 6 11.500a6 6 0 0 1-12 0C6 11 8 8 12 3z"/></svg>',
  shoe: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 7v10h18v-2c0-2-2-2.500-4-3.200S12.500 9 11.500 6C9.500 8.500 6 9 3 7zM3 14h18"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.600"/></svg>',
};

const S = { user: null, coach: false, profile: null, view: 'today', date: today(), client: null, days: 10, mode: 'compare', kind: 'meal', board: 'month', bdate: today(), prev: null, me: {}, show: 'mine', wide: false };
let tok = 0, body = null, toastT;

function toast(msg, bad) {
  const t = $('#toast'); t.textContent = msg; t.className = bad ? 'bad' : ''; t.hidden = false;
  if (sheet.open) sheet.append(t); else document.body.append(t);
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, bad ? 5500 : 2400);
}
async function busy(btn, fn) {
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
  try { await fn(); } catch (e) { console.error(e); toast(e.message || 'Something went wrong. Try again.', true); }
  finally { if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); } }
}
// Delete needs two taps, so nobody removes something by accident
function twoTap(btn, fn) {
  const label = btn.textContent;
  btn.onclick = () => {
    if (btn.dataset.sure) return busy(btn, fn);
    btn.dataset.sure = 1; btn.textContent = 'Tap again to delete';
    setTimeout(() => { delete btn.dataset.sure; btn.textContent = label; }, 3500);
  };
}
function openSheet(html) {
  document.body.append($('#toast')); // keep the message box: it may be inside the sheet we are about to refill
  sheet.innerHTML = `<button class="x" id="sheet-close" aria-label="Close">×</button>${html}`;
  $('#sheet-close').onclick = () => sheet.close();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener('close', () => { document.body.append($('#toast')); });

const uid = () => (S.coach ? S.client : S.user.id);
function go(view, extra = {}) { Object.assign(S, { view }, extra); scrollTo(0, 0); render(); }

// ------------------------------------------------------------ screens
async function render() {
  const my = ++tok, live = () => my === tok;
  body?.dispose(); body = null;
  const nav = $('#nav');
  if (!S.user) { nav.hidden = true; return login(); }
  if (!S.coach && !(S.profile?.start_date && S.profile.photo && S.profile.phone)) { nav.hidden = true; return setup(); }
  if (S.coach && !S.client) { nav.hidden = true; return (S.view === 'ranks' ? ranks(null, live) : S.view === 'team' && S.founder ? team(live) : clients(live)).catch(fail); }
  nav.hidden = false; $('[data-view=ranks]', nav).hidden = S.coach;
  $$('button', nav).forEach(b => { b.dataset.view === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); b.onclick = () => go(b.dataset.view, { date: today() }); });
  function fail(e) { console.error(e); if (live()) app.innerHTML = `<section><h1>Couldn't load this</h1><p>${esc(e.message)}</p><button class="btn" id="again">Try again</button></section>`, $('#again').onclick = render; }
  try {
    const u = uid();
    const [profile, weights, measurements, meals, targets, plans, seen, water, picks, steps, prefs] = await Promise.all([api.profile(u), api.list('weights', { uid: u }), api.list('measurements', { uid: u }), api.list('meals', { uid: u }), api.list('targets', { uid: u }), api.list('plans', { uid: u }), api.list('plan_seen', { uid: u }), api.list('water', { uid: u }), api.list('picks', { uid: u }), api.list('steps', { uid: u }), api.list('board_prefs', { uid: u })]);
    if (!live()) return;
    const d = { u, profile: profile || {}, weights: by(weights, 'date'), measurements: by(measurements, 'week'), meals: by(meals, 'time'), target: targets[0] || {}, plans, water, picks, steps, prefs: prefs[0] };
    d.avoid = d.target.avoid || []; d.country = d.target.country || (d.profile.flag ? COUNTRIES[d.profile.flag] ? d.profile.flag : 'OTHER' : 'MY'); d.sex = d.profile.sex || 'female';
    d.isNew = k => { const p = plans.find(x => x.kind === k), s = seen.find(x => x.kind === k); return !!p && (!s || Date.parse(s.version) !== Date.parse(p.updated_at)); };
    $('[data-view=plan]', nav).classList.toggle('dot', !S.coach && (d.isNew('meal') || d.isNew('workout')));
    await { today: dayView, plan: planView, diary, body: bodyView, ranks }[S.view](d, live);
  } catch (e) { fail(e); }
}

// An invite link ends in ?amira. Remembered until they have signed in, because signing in can reload the page
// It is also kept in a cookie: an iPhone home screen icon starts with empty storage, but Safari's cookies are copied into it
const INVITE = 'tl-invite', cookieInvite = () => document.cookie.match(/(?:^|; )tl-invite=([a-z0-9]{2,20})(?:;|$)/)?.[1] || '';
const keepInvite = v => {
  document.cookie = `${INVITE}=${v}; path=${location.pathname.replace(/[^/]*$/, '')}; max-age=${v ? 604800 : 0}; SameSite=Lax; Secure`;
  try { v ? localStorage.setItem(INVITE, v) : localStorage.removeItem(INVITE); } catch { /* private mode */ }
};
{ const q = location.search.slice(1).split('&')[0].toLowerCase(); if (/^[a-z0-9]{2,20}$/.test(q)) keepInvite(q); }
const invited = () => { try { return localStorage.getItem(INVITE) || cookieInvite(); } catch { return cookieInvite(); } };
const inviteLink = code => `${DEMO ? 'https://coachwin.github.io/progress/' : location.origin + location.pathname}?${code}`;
const coachName = n => (/^coach\b/i.test(n || '') ? n : `Coach ${n || ''}`.trim());
const initials = n => String(n).trim().split(/\s+/).map(x => [...x][0]).slice(0, 2).join('').toUpperCase();
const face = r => `<span class="av"><span class="face">${/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo || '') ? `<img src="${r.photo}" alt="">` : esc(initials(r.name))}</span>${flagHtml(r.flag)}</span>`;
const topRow = d => (S.coach
  ? `<div class="who"><button class="link" id="back">All clients</button><b>${esc(d.profile.full_name || d.profile.email)}</b><button class="link" id="settings">Targets</button></div>`
  : `<div class="who"><button class="mebtn" id="me" aria-label="My picture and leaderboard settings">${face({ name: d.profile.full_name || 'Me', photo: d.profile.photo, flag: d.profile.flag })}<span><b>Hi ${esc((d.profile.full_name || '').split(' ')[0])}</b>${S.me.coach_name ? `<small>${esc(coachName(S.me.coach_name))}</small>` : ''}</span></button><button class="link" id="out">Sign out</button></div>`);
function wireTop(d) {
  if ($('#back')) $('#back').onclick = () => go('today', { client: null });
  if ($('#me')) $('#me').onclick = () => busy($('#me'), () => meSheet(d));
  if ($('#settings')) $('#settings').onclick = () => busy($('#settings'), () => settings(d));
  if ($('#out')) $('#out').onclick = () => busy($('#out'), () => api.signOut());
}

const bar = (label, got, goal, unit, id) => `
  <div class="meter ${id}"><p>${label}</p><div class="fig"><strong>${int(got)}</strong><span>${goal ? `of ${int(goal)} ${unit}` : unit}</span></div>
  <div class="track"><i style="width:${goal ? Math.min(100, got / goal * 100) : 0}%"></i></div></div>`;
const ring = (got, goal, r = 80) => `<circle class="r0" cx="100" cy="100" r="${r}"/><circle class="r1" cx="100" cy="100" r="${r}" pathLength="100" stroke-dasharray="${goal ? Math.min(100, got / goal * 100).toFixed(1) : 0} 100" transform="rotate(-90 100 100)"/>`;
const kcalRing = (got, goal) => `<div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true">${ring(got, goal)}</svg><div><strong>${int(got)}</strong><span>${goal ? `of ${int(goal)} kcal` : 'kcal'}</span><small>${goal ? got <= goal ? `${int(goal - got)} left` : `${int(got - goal)} over` : ''}</small></div></div>`;
// Lanes of a running track, behind the coloured headers
const BRAND = `<p class="brand"><svg class="peak" viewBox="0 0 200 200" aria-hidden="true"><path fill="#E3C684" d="M0 200L100 0V72L36 200Z"/><path fill="#93702F" d="M100 0L200 200H164L100 72Z"/><path fill="#C4262B" d="M100 116V200H58Z"/><path fill="#8E1418" d="M100 116L142 200H100Z"/></svg><svg class="word" role="img" aria-label="TeraLog" viewBox="0 -6 1456 212"><path fill="#fff" fill-rule="evenodd" d="M0 0H160V24H92V200H68V24H0ZM222 0H354V24H246V88H340V112H246V176H354V200H222ZM416 0H504A56 56 0 0 1 521 109L564 200H537L495 112H440V200H416ZM440 24V88H503A32 32 0 0 0 503 24ZM600 200L678 0H706L784 200H758L692 31L626 200Z"/><path fill="#E3C684" fill-rule="evenodd" d="M850 0H874V176H972V200H850ZM1104 -3A103 103 0 1 1 1103.900 -3ZM1104 21A79 79 0 1 0 1104.100 21ZM1436 42A103 103 0 1 0 1452 160V94H1362V118H1428V151A79 79 0 1 1 1418 58Z"/></svg></p>`;
const LANES = `<svg class="lanes" viewBox="0 0 400 400" aria-hidden="true"><defs><linearGradient id="tera-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0d9a2"/><stop offset="1" stop-color="#b08a45"/></linearGradient></defs>${[0, 46, 92, 138, 184, 230].map(k => `<path d="M${10 + k / 2} 390 200 ${10 + k} ${390 - k / 2} 390"/>`).join('')}</svg>`;

// ------------------------------------------------------------ points
// Remember the points before a save, so the next screen can celebrate what it earned
const before = (d, date) => { if (!S.coach) S.prev = { date, pts: dayPoints(d, date).total }; };
function cheer(d) {
  const p = S.prev; S.prev = null; if (!p || S.coach) return;
  const won = dayPoints(d, p.date).total - p.pts; if (won <= 0) return;
  toast(`+${won} points`); $('#toast').classList.add('win');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'burst'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = [...Array(28)].map((_, i) => `<i style="--x:${Math.round((Math.random() - 0.5) * 340)}px;--y:${-Math.round(160 + Math.random() * 380)}px;--r:${Math.round(Math.random() * 900 - 450)}deg;--d:${Math.round(Math.random() * 160)}ms;background:${['#e3c684', '#c4262b', '#93702f', '#fff'][i % 4]}"></i>`).join('');
  document.body.append(box); setTimeout(() => box.remove(), 1700);
}
function pointsCard(d, date) {
  const p = dayPoints(d, date), box = $('#points'); if (!box) return;
  const run = streak(d, today()), tile = (to, icon, label, got, done, note) => `<button data-to="${to}" class="${done ? 'done' : ''}">${ICON[icon]}<b>${label}</b><small>${note}</small></button>`;
  const st = d.steps.find(x => x.date === date)?.steps, goal = d.target.steps_goal || STEPS_GOAL;
  box.innerHTML = `<div class="ptop"><p><strong>${p.total}</strong> points ${date === today() ? 'today' : 'this day'}</p>${run > 1 ? `<span class="run">${ICON.flame}${run} days in a row</span>` : ''}</div>
    <div class="tiles">${tile('w-sec', 'weigh', 'Weigh in', p.weigh, p.weigh, p.weigh ? 'Done' : `+${POINTS.weigh}`)}${tile('m-sec', 'food', 'Meals', p.meals, p.n >= POINTS.meals, p.n >= POINTS.meals ? 'Done' : p.n ? `${p.n} in, +${POINTS.meal}` : `+${POINTS.meal} each`)}${tile('water-sec', 'drop', 'Water', p.water, p.water, p.water ? 'Done' : `+${POINTS.water}`)}${tile('s-sec', 'shoe', 'Steps', p.steps, st >= goal, st >= goal ? 'Done' : st ? `Goal +${POINTS.stepsGoal}` : `+${POINTS.steps + POINTS.stepsGoal}`)}</div>
    ${S.coach ? '' : '<button class="rankline" id="to-ranks"><span id="my-rank">See the leaderboard</span><b aria-hidden="true">›</b></button>'}`;
  $$('[data-to]', box).forEach(b => { b.onclick = () => $(`#${b.dataset.to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  if (S.coach) return;
  $('#to-ranks').onclick = () => go('ranks', { board: 'month', bdate: today() });
  if (S.rankText) $('#my-rank').textContent = S.rankText;
}
async function myRank() {
  const me = (await api.board('month', today(), !S.me.coach_id).catch(() => [])).find(r => r.me);
  S.rankText = me?.place ? `Number ${me.place} this month, ${int(me.value)} points` : 'See the leaderboard';
  if ($('#my-rank')) $('#my-rank').textContent = S.rankText;
}

const mealRow = (m, urls) => `
  <button class="meal" data-meal="${esc(m.id)}">
    <span class="pic">${m.photo && urls[m.photo] ? `<img src="${esc(urls[m.photo])}" alt="" loading="lazy">` : ICON[m.slot === 'Shake' ? 'shake' : 'plate']}</span>
    <span class="what"><b>${esc(m.name)}</b><small>${esc(m.slot)} · ${esc(m.time || '')}</small><small>${macros(m)}</small></span>
    <span class="nums"><b>${int(m.kcal)}</b><small>kcal</small></span>
  </button>`;
const urlsFor = meals => api.photoUrls([...new Set(meals.map(m => m.photo).filter(Boolean))]).catch(() => ({}));
const wireMeals = (d, urls) => $$('[data-meal]').forEach(b => { b.onclick = () => { const m = d.meals.find(x => x.id === b.dataset.meal); mealSheet(d, m, { url: urls[m.photo] }); }; });

async function dayView(d, live) {
  const t = today(), date = S.date, meals = d.meals.filter(m => m.date === date), urls = await urlsFor(meals);
  if (!live()) return;
  const w = d.weights.find(x => x.date === date), prev = d.weights.filter(x => x.date < date).pop();
  const week = d.profile.start_date ? weekNo(d.profile.start_date, date) : 1, tape = d.measurements.find(m => m.week === week);
  // Things this client eats often, newest first, one tap to log again
  const seen = new Set(), again = [];
  for (const m of [...d.meals].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))) {
    const k = m.name.toLowerCase(); if (seen.has(k)) continue; seen.add(k); again.push(m); if (again.length === 8) break;
  }
  const st = d.steps.find(x => x.date === date)?.steps, stGoal = d.target.steps_goal || STEPS_GOAL;
  const lastMeal = meals[meals.length - 1], tip = lastMeal && mealTips(lastMeal, d.avoid), newPick = !S.coach && picked(d).some(x => Date.now() - Date.parse(x.updated_at) < 3 * 864e5);
  app.innerHTML = `
    <header class="hero race">${LANES}${topRow(d)}
      <div class="dates"><button id="d-prev" aria-label="Day before">‹</button><h1>${dayName(date)}</h1><button id="d-next" aria-label="Next day" ${date >= t ? 'disabled' : ''}>›</button></div>
      <div class="gauge">${kcalRing(sum(meals, 'kcal'), d.target.kcal)}<div class="meters">${bar('Protein', sum(meals, 'protein_g'), d.target.protein_g, 'g', 'prot')}${bar('Carbs', sum(meals, 'carbs_g'), d.target.carbs_g, 'g', 'carb')}${bar('Fibre', sum(meals, 'fibre_g'), d.target.fibre_g, 'g', 'fib')}${bar('Healthy fats', sum(meals, 'good_fat_g'), d.target.good_fat_g, 'g', 'fats')}</div></div>
    </header>
    <div class="add">
      <label class="btn big">${ICON.camera}<span>Snap a meal</span><input type="file" id="snap" accept="image/*"></label>
      <button class="btn line" id="type">Type it</button>
    </div>
    <section class="points" id="points"></section>
    ${S.coach ? '' : ['meal', 'workout'].filter(d.isNew).map(k => `<button class="news" data-news="${k}"><b>Your ${k === 'meal' ? 'meal plan' : 'workout'} is updated</b><span>See it</span></button>`).join('')}
    ${!S.coach && d.target.user_id && !d.prefs ? '<button class="news" id="nudge"><b>You\'re on the leaderboard. Choose what others see</b><span>Set up</span></button>' : ''}
    ${newPick ? '<button class="news" data-news="tips"><b>Your coach picked something for you</b><span>See it</span></button>' : ''}
    <div class="cols"><div>
    <section class="water" id="water-sec"><div class="wline"><h2>Water</h2><p id="w-text" aria-live="polite"></p></div><div class="wtrack"><i id="w-bar"></i></div>
      <div class="wadd">${[[250, 'Glass'], [500, 'Bottle'], [1000, 'Big bottle']].map(([n, l]) => `<button data-ml="${n}"><b>+ ${n < 1000 ? `${n} ml` : '1 L'}</b><small>${l}</small></button>`).join('')}</div><button class="link" id="w-less">Take off 250 ml</button></section>
    ${again.length ? `<section class="again"><h2>Log again</h2><div class="chips">${again.map((m, i) => `<button data-again="${i}"><b>${esc(m.name)}</b><small>${int(m.kcal)} kcal · ${int(m.protein_g)} g protein</small></button>`).join('')}</div></section>` : ''}
    <section id="m-sec"><h2>${date === t ? "Today's meals" : 'Meals'}</h2>${meals.length ? meals.map(m => mealRow(m, urls)).join('') : '<p class="quiet">Nothing logged yet. Snap your plate and the numbers fill in.</p>'}${tip && (tip.good || tip.tips.length) ? `<div class="better"><h3>${esc(lastMeal.name)}: ${tip.tips.length ? 'make it better' : 'nice one'}</h3>${tipHtml(tip)}<button class="link" id="to-tips">See this week's tips</button></div>` : ''}</section>
    </div><div>
    <section id="w-sec"><h2>Weight</h2>
      <form id="weigh" class="oneline"><input id="kg" type="number" inputmode="decimal" step="0.1" min="20" max="400" required aria-label="Weight in kg" value="${w ? f1(w.kg) : ''}" placeholder="${prev ? f1(prev.kg) : '0.0'}"><span>kg</span><button class="btn ${w ? 'line' : ''}">${w ? 'Update' : 'Save'}</button></form>
      <p class="quiet">${w && prev ? `${change(num(prev.kg) - num(w.kg)).replace(/^([\d.]+)/, '$1 kg')} since ${day(prev.date, { day: 'numeric', month: 'short' })}.` : prev ? `Last time: ${f1(prev.kg)} kg, ${day(prev.date, { day: 'numeric', month: 'short' })}.` : 'Weigh in the morning, before eating.'}</p>
      ${w ? '<button class="link del" id="del-w">Delete this weigh-in</button>' : ''}</section>
    <section id="s-sec"><h2>Steps</h2>
      <form id="walk" class="oneline"><input id="steps" type="number" inputmode="numeric" step="1" min="1" max="100000" required aria-label="Steps" value="${st || ''}" placeholder="0"><span>of ${int(stGoal)}</span><button class="btn ${st ? 'line' : ''}">${st ? 'Update' : 'Save'}</button></form>
      <div class="strack"><i style="width:${Math.min(100, (st || 0) / stGoal * 100)}%"></i></div>
      <p class="quiet">${st >= stGoal ? 'Goal reached.' : st ? `${int(stGoal - st)} to go.` : 'Type the total from your phone or watch, like Apple Health or Samsung Health.'}</p>
      ${st ? '<button class="link del" id="del-s">Delete these steps</button>' : ''}</section>
    <section class="tape-card ${tape ? '' : 'due'}"><div><h2>Week ${week} measurements</h2><p>${tape ? 'Done for this week.' : 'Five tape readings, about 2 minutes.'}</p></div>
      <button class="btn ${tape ? 'line' : 'dark'}" id="tape">${tape ? 'Edit' : 'Measure'}</button></section>
    ${S.coach ? '' : '<section id="bell" hidden></section>'}
    </div></div>`;
  wireTop(d); wireMeals(d, urls);
  if ($('#nudge')) $('#nudge').onclick = () => busy($('#nudge'), () => meSheet(d));
  $$('[data-news]').forEach(b => { b.onclick = () => go('plan', { kind: b.dataset.news }); });
  if ($('#to-tips')) $('#to-tips').onclick = () => go('plan', { kind: 'tips' });
  if ($('#bell')) bell(d);
  waterCard(d, date); pointsCard(d, date); if (!S.coach) myRank(); cheer(d);
  $('#d-prev').onclick = () => go('today', { date: addDays(date, -1) });
  $('#d-next').onclick = () => go('today', { date: addDays(date, 1) });
  $('#snap').onchange = e => { const file = e.target.files[0]; if (file) snap(d, file); e.target.value = ''; };
  $('#type').onclick = () => mealSheet(d, blank());
  $('#tape').onclick = () => tapeSheet(d, week, date);
  $$('[data-again]').forEach(b => { b.onclick = () => busy(b, async () => {
    const m = again[b.dataset.again]; before(d, date);
    await api.save('meals', { ...pick(m), id: newId(), user_id: d.u, date, time: clock(), photo: null });
    toast(`${m.name} added`); render();
  }); });
  $('#weigh').onsubmit = e => { e.preventDefault(); busy($('#weigh button'), async () => {
    const kg = num($('#kg').value); before(d, date); await api.save('weights', { user_id: d.u, date, kg }); toast(`${f1(kg)} kg saved`); render();
  }); };
  $('#walk').onsubmit = e => { e.preventDefault(); busy($('#walk button'), async () => {
    const n = Math.round(num($('#steps').value)); before(d, date); await api.save('steps', { user_id: d.u, date, steps: n }); toast(`${int(n)} steps saved`); render();
  }); };
  if ($('#del-s')) twoTap($('#del-s'), async () => { await api.remove('steps', { user_id: d.u, date }); toast('Steps deleted'); render(); });
  if ($('#del-w')) twoTap($('#del-w'), async () => { await api.remove('weights', { user_id: d.u, date }); toast('Weigh-in deleted'); render(); });
}

// ------------------------------------------------------------ water
function waterCard(d, date) {
  const goal = d.target.water_ml || WATER_GOAL; let ml = d.water.find(x => x.date === date)?.ml || 0, line = Promise.resolve();
  const draw = () => {
    if (!$('#w-text')?.isConnected) return;
    $('#w-text').innerHTML = `<b>${litres(ml)}</b> of ${litres(goal)}${ml >= goal ? ' · done' : ''}`;
    $('#w-bar').style.width = `${Math.min(100, ml / goal * 100)}%`; $('#w-less').hidden = !ml;
  };
  // Shows at once and saves in order, so quick taps all count
  const add = n => {
    const next = Math.min(10000, Math.max(0, ml + n)); if (next === ml) return;
    before(d, date); ml = next; draw();
    const row = d.water.find(x => x.date === date); row ? row.ml = ml : d.water.push({ user_id: d.u, date, ml });
    pointsCard(d, date); cheer(d);
    line = line.then(() => api.save('water', { user_id: d.u, date, ml: next })).catch(e => { console.error(e); toast("Couldn't save your water. Check your connection.", true); render(); });
  };
  draw();
  $$('[data-ml]').forEach(b => { b.onclick = () => add(+b.dataset.ml); });
  $('#w-less').onclick = () => add(-250);
}

// ------------------------------------------------------------ reminders
async function bell(d) { // on the coach's client list d is {}
  const box = $('#bell'), st = await api.reminders().catch(() => 'none'), parts = st === 'on' && await api.bellParts().catch(() => ({ meals: true, water: true, steps: true, weighs: true }));
  if (!box.isConnected || st === 'none') return;
  const c = S.coach, home = 'Tap Share, then Add to Home Screen. Open the app from that icon and turn on ' + (c ? 'notifications' : 'reminders') + ' there.';
  const say = c ? {
    off: ['Get notified when clients log', 'Your phone tells you when one of your clients logs something, and when someone new joins.', '<button class="btn dark" id="bell-on">Turn on</button>'],
    on: ['Client notifications are on', 'You also hear when someone new joins.', '<button class="link" id="bell-off">Turn off</button>'],
    home: ['Get notified on your iPhone', home, ''],
    blocked: ['Notifications are blocked', 'Allow notifications for this app in your phone settings, then come back.', ''],
  }[st] : {
    off: ['Turn on reminders', 'Weigh-in at 7 am, meals and water through the day, measurements on Sunday, and a note when your plan changes.', '<button class="btn dark" id="bell-on">Turn on</button>'],
    on: ['Reminders are on', 'Weigh-in at 7 am and measurements on Sunday at 8 am. Anything you have already logged is skipped.', '<button class="link" id="bell-off">Turn off</button>'],
    home: ['Get reminders on your iPhone', home, ''],
    blocked: ['Reminders are blocked', 'Allow notifications for this app in your phone settings, then come back.', ''],
  }[st];
  box.className = 'tape-card'; box.hidden = false; if (c && st === 'on') box.parentNode.append(box); // settled: below the list
  box.innerHTML = `<div><h2>${say[0]}</h2><p class="quiet">${say[1]}</p></div>${say[2]}${st === 'on' ? (c ? [['weighs', 'Weigh-ins and measurements', ''], ['meals', 'Meals', ''], ['water', 'Water', 'Only the first glass of the day'], ['steps', 'Steps', '']] : [['meals', 'Meal reminders', 'Breakfast 8:30 am, lunch 12 noon, shake or snack 5 pm, dinner 7:30 pm'], ['water', 'Water reminders', '11 am, 2 pm, 6 pm and 8 pm, only if you are behind'], ['steps', 'Steps reminder', '9 pm, if you have not keyed them in']]).map(([k, l, s]) => `<label class="check"><input type="checkbox" data-bell="${k}" ${parts[k] ? 'checked' : ''}><span><b>${l}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('') : ''}`;
  for (const x of $$('[data-bell]', box)) x.onchange = async () => { const k = x.dataset.bell, on = x.checked; x.disabled = true; try { await api.bellParts({ [k]: on }); toast(`${{ meals: 'Meal', water: 'Water', steps: 'Steps', weighs: 'Weigh-in' }[k]} ${c ? 'notifications' : 'reminders'} are ${on ? 'on' : 'off'}`); } catch (err) { console.error(err); x.checked = !on; toast("Couldn't change that. Try again.", true); } x.disabled = false; };
  if ($('#bell-on')) $('#bell-on').onclick = () => busy($('#bell-on'), async () => { await api.remindersOn(d.u || S.user.id, c); toast(DEMO ? `Demo only: real ${c ? 'notifications' : 'reminders'} start when the app is live` : c ? 'Notifications are on' : 'Reminders are on'); bell(d); });
  if ($('#bell-off')) $('#bell-off').onclick = () => busy($('#bell-off'), async () => { await api.remindersOff(); toast(c ? 'Notifications are off' : 'Reminders are off'); bell(d); });
}

// ------------------------------------------------------------ plans
const para = xs => xs.map(x => `<p>${esc(x)}</p>`).join('');
function planHtml(kind, text) {
  if (kind === 'meal') {
    const p = parseMeals(text);
    return `${p.intro.length ? `<div class="words">${para(p.intro)}</div>` : ''}${p.parts.map(x => `<div class="part"><h3>${esc(x.name)}</h3>${x.items.length ? `<ul>${x.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}</div>`).join('')}`;
  }
  const p = parseWorkout(text);
  return `${p.intro.length ? `<div class="words">${para(p.intro)}</div>` : ''}${p.days.map(x => `<div class="part"><h3>${esc(x.name)}${x.focus ? `<span>${esc(x.focus)}</span>` : ''}</h3>${x.moves.map(m => `<div class="move"><b>${esc(m.name)}</b><strong>${esc(m.sets)}</strong>${m.tip ? `<small>${esc(m.tip)}</small>` : ''}</div>`).join('')}${x.notes.length ? `<div class="words">${para(x.notes)}</div>` : ''}</div>`).join('')}${p.notes.length ? `<div class="part"><h3>Notes from coach</h3><div class="words">${para(p.notes)}</div></div>` : ''}`;
}
const planTabs = d => `<div class="seg dark" role="group" aria-label="Which page">${[['meal', 'Meals'], ['workout', 'Workout'], ['tips', 'Tips']].map(([v, l]) => `<button data-kind="${v}" aria-pressed="${v === S.kind}" class="${!S.coach && v !== S.kind && v !== 'tips' && d.isNew(v) ? 'dot' : ''}">${l}</button>`).join('')}</div>`;
async function planView(d, live) {
  if (S.kind === 'tips') return tipsView(d);
  const k = S.kind, p = d.plans.find(x => x.kind === k), fresh = d.isNew(k), word = k === 'meal' ? 'meal plan' : 'workout';
  app.innerHTML = `<header class="hero slim">${topRow(d)}<h1>${S.coach ? 'Plan' : 'My plan'}</h1>
      ${planTabs(d)}</header>
    <section class="plan">${p ? `<div class="planhead"><p class="quiet">Updated ${day(p.updated_at.slice(0, 10) === new Date().toISOString().slice(0, 10) ? today() : p.updated_at.slice(0, 10), { day: 'numeric', month: 'long' })}${S.coach ? fresh ? ' · not opened yet' : ' · opened by client' : ''}</p>${!S.coach && fresh ? '<b class="new">New</b>' : ''}</div>${planHtml(k, p.body)}`
      : `<p class="quiet">${S.coach ? `No ${word} yet. Paste one in and it shows up in their app straight away.` : `Your coach hasn't added your ${word} yet.`}</p>`}</section>
    ${S.coach ? `<div class="add one"><button class="btn big" id="edit-p">${p ? `Edit ${word}` : `Add ${word}`}</button></div>` : ''}`;
  wireTop(d);
  $$('[data-kind]').forEach(b => { b.onclick = () => go('plan', { kind: b.dataset.kind }); });
  if ($('#edit-p')) $('#edit-p').onclick = () => busy($('#edit-p'), () => planSheet(d, k, p));
  if (!S.coach && fresh) { // opened: clear the dot, but leave "New" showing for this visit
    await api.save('plan_seen', { user_id: d.u, kind: k, version: p.updated_at }).catch(console.error);
    if (live()) $('[data-view=plan]').classList.toggle('dot', d.isNew(k === 'meal' ? 'workout' : 'meal'));
  }
}
async function planSheet(d, k, p) {
  const [all, people] = await Promise.all([api.list('plans'), api.profiles()]);
  const others = all.filter(x => x.kind === k && x.user_id !== d.u).map(x => ({ ...x, name: people.find(q => q.id === x.user_id)?.full_name || 'Client' }));
  const word = k === 'meal' ? 'meal plan' : 'workout', first = (d.profile.full_name || 'Client').split(' ')[0];
  openSheet(`<h2>${esc(first)}'s ${word}</h2>
    <label class="tall" for="p-text">${k === 'meal' ? 'Start each meal on a new line, like "Lunch:", with the food under it.' : 'Write it like your PDFs: "Day 1, Legs", then "Goblet squat 3 x 10-12 6 kg".'}</label>
    ${others.length ? `<select id="p-copy" aria-label="Start from another client's plan"><option value="">Start from another client's plan</option>${others.map((o, i) => `<option value="${i}">${esc(o.name)}</option>`).join('')}</select>` : ''}
    <textarea id="p-text" rows="11" maxlength="20000" placeholder="Type or paste here">${esc(p?.body)}</textarea>
    <h3 class="see">How ${esc(first)} will see it</h3><div class="plan" id="p-see"></div>
    <button class="btn big" id="p-save">Save and update ${esc(first)}</button>${p ? '<button class="link del" id="p-del">Remove this plan</button>' : ''}`);
  const box = $('#p-text'), see = () => { $('#p-see').innerHTML = box.value.trim() ? planHtml(k, box.value) : '<p class="quiet">Nothing yet.</p>'; $('#p-save').disabled = !box.value.trim(); };
  see(); box.oninput = see;
  if ($('#p-copy')) $('#p-copy').onchange = e => { if (e.target.value !== '') { box.value = others[e.target.value].body; see(); } };
  $('#p-save').onclick = () => busy($('#p-save'), async () => {
    await api.save('plans', { user_id: d.u, kind: k, body: box.value.trim() });
    const sent = await api.tellPlan(d.u, k);
    sheet.close(); toast(sent ? `Saved. ${first} got a notification.` : `Saved. ${first} will see it next time the app is opened.`); render();
  });
  if ($('#p-del')) twoTap($('#p-del'), async () => { await api.remove('plans', { user_id: d.u, kind: k }); sheet.close(); toast('Plan removed'); render(); });
}

// ------------------------------------------------------------ tips and products
const tipHtml = t => `${t.good ? `<p class="good">${esc(t.good)}</p>` : ''}${t.tips.length ? `<ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
// What the client may see: picked by the coach, sold in their country, and nothing they avoid
const picked = d => d.picks.filter(x => !blocked(x.product, d.country, d.avoid));
const CARE = 'Picked by your coach to go with your meals. It is not medicine. Pregnant, breastfeeding, on medicine or have a health condition? Ask your doctor or pharmacist first. Always read the label.';
const GENUINE = `<aside class="genuine"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 22.500 21h-21z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v6M12 17.300v.4" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg><div><h3>Do not buy these on Shopee, Lazada or TikTok</h3><p>Get back to your coach on how to get genuine products.</p></div></aside>`;
// The drawn tub sits behind the photo, so something shows while it loads or if it can't
const packshot = p => `<figure class="pack"><svg viewBox="0 0 80 100" aria-hidden="true"><path d="M18 8h44v14H18z" fill="#c9a55a"/><path d="M14 24h52v62a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z" fill="#26242a" stroke="#c9a55a" stroke-width="2"/><path d="M40 42 56 74H24z" fill="#e3c684"/></svg>${p.pic ? `<img src="${esc(p.pic)}" alt="${esc(p.name)} pack" style="transform:scale(${p.zoom})" decoding="async" referrerpolicy="no-referrer">` : ''}</figure>`;
function tipsView(d) {
  const x = look({ ...d, target: d.target, profile: d.profile }, today()), tips = weekTips(x, d.avoid), good = wins(x), mine = picked(d), first = (d.profile.full_name || 'Client').split(' ')[0];
  const ideas = S.coach ? productIdeas(x, d.country, d.avoid).filter(i => !d.picks.some(q => q.product === i.key)) : [];
  const spare = KEYS.filter(k => !d.picks.some(q => q.product === k) && !ideas.some(i => i.key === k) && !blocked(k, d.country, d.avoid));
  const card = (key, why, tail = '') => { const p = product(key, d.country, d.sex); return `<article class="prod"><div class="prodtop">${packshot(p)}<h3>${esc(p.name)}</h3></div><dl><dt>Why ${S.coach ? esc(first) : 'you'}</dt><dd>${esc(why)}</dd><dt>What it does</dt><dd>${esc(p.does)}</dd><dt>How to have it</dt><dd>${esc(p.how)}</dd>${p.has.filter(h => h !== 'vegetarian').length ? `<dt>Contains</dt><dd>${p.has.filter(h => h !== 'vegetarian').join(', ')}</dd>` : ''}</dl>${tail}</article>`; };
  const coachBits = key => { const p = product(key, d.country, d.sex); return `${p.unlisted ? '<p class="quiet">Herbalife\'s page lists no allergens for this one. Check the label.</p>' : ''}<a class="link" href="${esc(p.url)}" target="_blank" rel="noopener">See it on Herbalife ${esc(COUNTRIES[d.country])}</a>`; };
  const off = d.picks.filter(q => blocked(q.product, d.country, d.avoid));
  app.innerHTML = `<header class="hero slim">${topRow(d)}<h1>${S.coach ? 'Tips' : 'Tips for you'}</h1>${planTabs(d)}</header>
    <section class="weektips"><h2>This week</h2>${x.n < ENOUGH ? `<p class="quiet">Log at least 2 meals a day for ${ENOUGH} days and tips show up here. ${x.n ? `${x.n} done so far.` : ''}</p>`
      : `${good.map(g => `<p class="good">${esc(g)}</p>`).join('')}${tips.length ? `<ol>${tips.map(t => `<li><b>${esc(t.title)}</b><p>${esc(t.text)}</p></li>`).join('')}</ol>` : '<p>Nothing to fix. Keep doing what you are doing.</p>'}<p class="quiet">From ${x.n} logged days in the last 2 weeks.</p>`}</section>
    ${mine.length ? `<section><h2>${S.coach ? `${esc(first)} sees these` : 'Products your coach picked'}</h2>${GENUINE}${mine.map(q => card(q.product, q.why, S.coach ? `${coachBits(q.product)}<div class="acts"><button class="btn line" data-edit="${q.product}">Change the reason</button><button class="link del" data-drop="${q.product}">Remove</button></div>` : '')).join('')}<p class="quiet care">${CARE}</p></section>` : ''}
    ${S.coach ? `<section><h2>Product ideas for ${esc(first)}</h2><p class="quiet">Only you see these until you tap Show. Products sold in ${esc(COUNTRIES[d.country])}.</p>
      ${off.map(q => `<p class="note">Hidden from ${esc(first)}: ${esc(q.product)}. ${esc(blocked(q.product, d.country, d.avoid))}.</p>`).join('')}
      ${d.avoid.includes('medical') ? `<p class="note">${esc(first)} needs a doctor or pharmacist to say yes before any product. Untick it in Targets once that's done.</p>` : d.country === 'OTHER' ? '<p class="note">No product list for this country yet, so nothing is suggested.</p>'
        : ideas.map(i => card(i.key, i.why, `${coachBits(i.key)}<div class="acts"><button class="btn" data-show="${i.key}">Show to ${esc(first)}</button><button class="link" data-edit="${i.key}">Change the reason first</button></div>`)).join('') || `<p class="quiet">${x.n < ENOUGH ? 'Not enough meals logged yet.' : x.kcal < 1000 ? `Only about ${int(x.kcal)} kcal a day is logged. Check with ${esc(first)} that everything is logged and there's enough food in the day, before any product.` : 'Nothing in the data points to a product right now.'}</p>`}
      ${spare.length ? `<label class="tall" for="more-p">Add another product yourself</label><select id="more-p"><option value="">Choose a product</option>${spare.map(k => `<option value="${k}">${esc(product(k, d.country, d.sex).name)}</option>`).join('')}</select>` : ''}
      <p class="quiet care">Ask about allergies, medicine and pregnancy before you show a product, and tick them in Targets.</p></section>` : ''}`;
  wireTop(d);
  $$('[data-kind]').forEach(b => { b.onclick = () => go('plan', { kind: b.dataset.kind }); });
  $$('.pack img').forEach(async i => { try { await i.decode(); i.parentNode?.classList.add('ok'); } catch { i.remove(); } });
  const save = async (key, why) => { await api.save('picks', { user_id: d.u, product: key, why, updated_at: new Date().toISOString() }); if (sheet.open) sheet.close(); toast(`${first} can see it now`); render(); };
  const edit = (key, why) => {
    openSheet(`<h2>${esc(product(key, d.country, d.sex).name)}</h2><label class="tall" for="p-why">Why this is good for ${esc(first)}. ${esc(first)} reads this. Keep it about food habits, and don't promise results or cures.</label><textarea id="p-why" rows="5" maxlength="400">${esc(why)}</textarea><button class="btn big" id="p-ok">Show to ${esc(first)}</button>`);
    $('#p-ok').onclick = () => busy($('#p-ok'), async () => { const v = $('#p-why').value.trim(); if (!v) throw new Error('Write a short reason first.'); await save(key, v); });
  };
  const whyOf = k => d.picks.find(q => q.product === k)?.why || ideas.find(i => i.key === k)?.why || '';
  $$('[data-show]').forEach(b => { b.onclick = () => busy(b, () => save(b.dataset.show, whyOf(b.dataset.show))); });
  $$('[data-edit]').forEach(b => { b.onclick = () => edit(b.dataset.edit, whyOf(b.dataset.edit)); });
  $$('[data-drop]').forEach(b => twoTap(b, async () => { await api.remove('picks', { user_id: d.u, product: b.dataset.drop }); toast('Removed'); render(); }));
  if ($('#more-p')) $('#more-p').onchange = e => { if (e.target.value) edit(e.target.value, ''); e.target.value = ''; };
}

// ------------------------------------------------------------ leaderboard
async function ranks(d, live) {
  const t = today(), loss = S.board === 'weight', daily = S.board === 'day', canLose = S.coach || d.target.weight_board !== false;
  if (loss && !canLose) { S.board = 'month'; return ranks(d, live); }
  const split = !!S.me.coach_id, wide = S.wide || !split;
  const [rows, mine] = await Promise.all([api.board(S.board, S.bdate, wide), S.coach ? null : api.list('board_prefs', { uid: d.u }).then(r => r[0])]);
  if (!live()) return;
  const thisOne = daily ? S.bdate === t : S.bdate.slice(0, 7) === t.slice(0, 7), when = daily ? dayName(S.bdate) : day(S.bdate, S.bdate.slice(0, 4) === t.slice(0, 4) ? { month: 'long' } : { month: 'short', year: 'numeric' });
  const open = rows.filter(r => !r.hidden), me = rows.find(r => r.me), pod = open.slice(0, 3), rest = open.slice(3), hid = rows.filter(r => r.hidden && !r.me);
  const val = r => (loss ? `${f1(r.value)}%` : int(r.value)), unit = r => (loss ? r.gain ? 'gained' : 'lost' : 'points'), top = open[0]?.value || 1, noTargets = !S.coach && !d.target.user_id;
  const step = (r, i) => (r ? `<div class="pod p${i} ${r.me ? 'me' : ''}">${i === 1 ? `<span class="crown">${ICON.crown}</span>` : ''}${face(r)}<b>${esc(r.name)}${r.me ? ' (you)' : ''}</b>${wide && r.coach ? `<small class="by">${esc(coachName(r.coach))}</small>` : ''}<div class="block"><strong>${r.place}</strong><span>${val(r)} ${unit(r)}</span></div></div>` : `<div class="pod p${i} none"><div class="block"><strong>${i}</strong><span>Open</span></div></div>`);
  const line = r => `<li class="${r.me ? 'me' : ''}"><b class="n">${r.place ?? '–'}</b>${face(r)}<span class="who2"><b>${esc(r.name)}${r.me ? ' (you)' : ''}</b>${wide && r.coach ? `<small>${esc(coachName(r.coach))}</small>` : ''}<i style="width:${Math.min(100, r.value / top * 100)}%"></i></span><b class="v">${val(r)}${loss ? `<small>${unit(r)}</small>` : ''}</b></li>`;
  const gap = me?.place > 1 && open.filter(r => r.value > me.value).pop();
  const say = noTargets ? 'Your coach needs to set your targets first, then this opens up.' : loss
    ? me ? me.place ? `You're number ${me.place}, ${me.gain ? 'up' : 'down'} ${f1(me.value)}%${thisOne ? ' this month' : ''}.` : `You're ${me.gain ? 'up' : 'down'} ${f1(me.value)}%${thisOne ? ' this month' : ''}, and only you can see it.` : 'Weigh in at least 4 times, over 7 days or more, to get a place here.'
    : me?.place === 1 ? `You're on top${thisOne ? '. Keep logging to stay there.' : '.'}` : gap ? `You're number ${me.place}. ${thisOne ? `${int(gap.value - me.value + POINTS.meal)} more points put you ahead of ${gap.name}.` : ''}` : me ? `You have ${int(me.value)} points, and only you can see them.` : daily && thisOne ? 'Nothing from you yet today. Log one thing to get on the board.' : 'No points from you here.';
  app.innerHTML = `<header class="hero gold">${LANES}${S.coach ? '<div class="who"><button class="link" id="back">All clients</button><b>Leaderboard</b><span></span></div>' : topRow(d)}
      <div class="seg" role="group" aria-label="Which leaderboard">${[['day', 'Daily'], ['month', 'Monthly'], ...(canLose ? [['weight', 'Weight']] : [])].map(([k, l]) => `<button data-board="${k}" aria-pressed="${k === S.board}">${l}</button>`).join('')}</div>
      ${split ? `<div class="seg" role="group" aria-label="Whose clients">${[['', S.coach ? 'My clients' : esc(coachName(S.me.coach_name))], ['1', 'All of TERA']].map(([k, l]) => `<button data-wide="${k}" aria-pressed="${!!k === S.wide}">${l}</button>`).join('')}</div>` : ''}
      <div class="dates"><button id="b-prev" aria-label="Earlier">‹</button><h1>${when}</h1><button id="b-next" aria-label="Later" ${thisOne ? 'disabled' : ''}>›</button></div>
      ${open.length ? `<div class="podium">${step(pod[1], 2)}${step(pod[0], 1)}${step(pod[2], 3)}</div>` : `<p class="empty">${loss ? 'No results for this month yet.' : thisOne ? 'No one is on the board yet. The first to log takes the top.' : 'No one was on the board.'}</p>`}</header>
    ${S.coach ? '' : `<p class="myline">${esc(say)}</p>`}
    ${!S.coach && !noTargets && !mine ? `<section class="join"><h2>You're on the leaderboard</h2><p>Other clients can see your name, picture and points here. Choose if your weight progress shows too.</p><button class="btn dark big" id="join">Set up my profile</button></section>` : ''}
    ${rest.length || (me && !me.place) ? `<section class="board"><ol>${rest.map(line).join('')}${me && !me.place ? line(me) : ''}</ol></section>` : ''}
    ${hid.length ? `<section class="board"><h2>Hidden from the others</h2><p class="quiet">They haven't said yes to showing on this board. Only you see this list.</p><ol>${hid.map(line).join('')}</ol></section>` : ''}
    <section class="how"><h2>${loss ? 'How this works' : 'How to get points'}</h2>${loss
      ? '<p>It shows how much of their body weight people lost this month, or gained if that\'s their goal. Never anyone\'s kg. We compare the average of the first 3 weigh-ins with the last 3, so one odd morning won\'t change much.</p><p>Slow and steady wins: anything over 5% in a month counts as 5%. Crash dieting or overeating won\'t get you higher.</p>'
      : `<dl>${[['Weigh in', POINTS.weigh], [`Each meal or shake, up to ${POINTS.meals} a day`, POINTS.meal], ['Reach your water goal', POINTS.water], ['Key in your steps', POINTS.steps], ['Reach your step goal', POINTS.stepsGoal], ['Weekly measurements', POINTS.tape]].map(([l, n]) => `<div><dt>${l}</dt><dd>+${n}</dd></div>`).join('')}</dl>`}
      ${mine ? '<button class="link" id="join">Change my picture or what others see</button>' : ''}</section>`;
  wireTop(d); if (S.coach) $('#back').onclick = () => go('today', { client: null });
  $$('[data-wide]').forEach(b => { b.onclick = () => go('ranks', { wide: !!b.dataset.wide }); });
  $$('[data-board]').forEach(b => { b.onclick = () => go('ranks', { board: b.dataset.board, bdate: t }); });
  const move = n => { let x; if (daily) x = addDays(S.bdate, n); else { const m = parse(`${S.bdate.slice(0, 7)}-15`); m.setMonth(m.getMonth() + n); x = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-15`; } go('ranks', { bdate: x > t ? t : x }); };
  $('#b-prev').onclick = () => move(-1); $('#b-next').onclick = () => move(1);
  if ($('#join')) $('#join').onclick = () => meSheet(d);
}
// Picture and contact number: asked for at the start, changed later from the client's own sheet
const picBox = `<div class="mepic"><span id="me-face"></span><div><label class="btn line">Take a selfie<input type="file" data-pic accept="image/*" capture="user"></label><label class="btn line">Choose from gallery<input type="file" data-pic accept="image/*"></label></div></div>`;
const phoneBox = p => `<label class="tall" for="ph-n">WhatsApp number<small>Only your coach sees the number. Others see your country's flag.</small></label><div class="phone"><select id="ph-c" aria-label="Country code">${codeOptions(p?.flag || 'MY')}</select><input id="ph-n" type="tel" inputmode="tel" autocomplete="tel" required maxlength="24" placeholder="12 345 6789" value="${esc(localPart(p?.phone, p?.flag))}"></div>`;
function wirePic(photo, p, set) {
  const draw = () => { const tel = readPhone($('#ph-n').value, $('#ph-c').value); $('#me-face').innerHTML = face({ name: p?.full_name || $('#n')?.value || '?', photo, flag: tel ? tel.flag : $('#ph-c').value }); };
  draw(); $('#ph-c').onchange = draw;
  $('#ph-n').oninput = () => { const tel = /^(\+|00)/.test($('#ph-n').value.trim()) && readPhone($('#ph-n').value, $('#ph-c').value); if (tel) $('#ph-c').value = tel.flag; draw(); };
  $$('[data-pic]').forEach(i => { i.onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) busy(null, async () => { photo = await faceShot(f); if ($('#me-face')) { set(photo); draw(); $('#toast').hidden = true; } }); }; });
}
const needPic = photo => { if (!photo) throw new Error('Add your picture first. Take a selfie or choose one from your gallery.'); };
const needPhone = () => { const tel = readPhone($('#ph-n').value, $('#ph-c').value); if (!tel) throw new Error('Check your WhatsApp number and country.'); return tel; };

const WHO_SEES = () => `<p class="quiet">${esc(S.me.coach_name ? coachName(S.me.coach_name) : 'Your coach')} and TERA's founder can see what you log. Other clients can't.</p>`;
// The client's own picture and what others see
async function meSheet(d) {
  const mine = (await api.list('board_prefs', { uid: d.u }))[0], canLose = d.target.weight_board !== false, gain = d.target.goal === 'gain'; let photo = d.profile.photo || null;
  openSheet(`<h2>${esc(d.profile.full_name || 'Me')}</h2><form id="me-f">
      ${picBox}
      ${phoneBox(d.profile)}
      <p class="quiet">Other clients see your name, picture and points on the leaderboard.</p>
      <label class="tick2"><input type="checkbox" id="j-points" ${mine?.points === false ? '' : 'checked'}><span><b>Show me on the points boards</b><small>Untick to hide yourself</small></span></label>
      ${canLose ? `<fieldset class="sexes"><legend>Show my weight progress too?</legend>${[['yes', 'Yes'], ['no', 'No']].map(([k, n]) => `<label><input type="radio" name="wt" value="${k}" required ${mine && (mine.weight ? 'yes' : 'no') === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}<p class="quiet">Others see the % you ${gain ? 'gained' : 'lost'} this month. Never your weight in kg.</p></fieldset>` : ''}
      <button class="btn big">Save</button><p class="quiet">You can change this any time.</p>${WHO_SEES()}</form>`);
  wirePic(photo, d.profile, p => { photo = p; });
  $('#me-f').onsubmit = e => { e.preventDefault(); busy($('#me-f .btn.big'), async () => {
    const tel = needPhone(); needPic(photo);
    await api.saveProfile({ id: d.u, photo, ...tel }); S.profile = { ...S.profile, photo, ...tel };
    await api.save('board_prefs', { user_id: d.u, points: $('#j-points').checked, weight: canLose ? $('[name=wt]:checked').value === 'yes' : !!mine?.weight });
    sheet.close(); toast('Saved'); render();
  }); };
}

async function diary(d, live) {
  const dates = [...new Set([...d.meals, ...d.weights, ...d.water.filter(x => x.ml), ...d.steps].map(r => r.date))].sort().reverse(), show = dates.slice(0, S.days);
  const urls = await urlsFor(d.meals.filter(m => show.includes(m.date)));
  if (!live()) return;
  const t = today(), wk = [...Array(7)].map((_, i) => addDays(t, i - 6)), tot = x => sum(d.meals.filter(m => m.date === x), 'kcal');
  const top = Math.max(d.target.kcal || 0, ...wk.map(tot), 1), logged = wk.filter(x => tot(x)), T = totals(d.meals.filter(m => m.date >= wk[0] && m.date <= t)), avg = k => T[k] / (logged.length || 1);
  app.innerHTML = `<header class="hero slim">${topRow(d)}<h1>Diary</h1>
      <div class="week">${wk.map(x => `<button data-day="${x}" aria-label="${day(x)}: ${int(tot(x))} calories"><span><i style="height:${tot(x) / top * 100}%"></i></span>${day(x, { weekday: 'narrow' })}</button>`).join('')}</div>
      <p class="sumline">${logged.length ? `Last 7 days: about <b>${int(avg('kcal'))} kcal</b>, <b>${int(avg('protein_g'))} g protein</b>, <b>${int(avg('carbs_g'))} g carbs</b>, <b>${int(avg('fibre_g'))} g fibre</b> and <b>${int(avg('good_fat_g'))} g healthy fats</b> on days you logged.` : 'No meals in the last 7 days.'}</p></header>
    ${show.map(x => { const ms = d.meals.filter(m => m.date === x), w = d.weights.find(q => q.date === x), ml = d.water.find(q => q.date === x)?.ml, st = d.steps.find(q => q.date === x)?.steps; return `
      <section class="day"><button class="dayhead" data-day="${x}"><h2>${dayName(x)}</h2><span>${ms.length ? `${int(sum(ms, 'kcal'))} kcal · ${macros(totals(ms))}` : 'No meals'}${ml ? ` · ${litres(ml)} water` : ''}${st ? ` · ${int(st)} steps` : ''}${w ? ` · ${f1(w.kg)} kg` : ''}</span></button>
      ${ms.map(m => mealRow(m, urls)).join('')}</section>`; }).join('') || '<section><p class="quiet">Your meals and weigh-ins will build up here, day by day.</p></section>'}
    ${dates.length > show.length ? '<div class="more"><button class="btn line" id="more">Show older days</button></div>' : ''}`;
  wireTop(d); wireMeals(d, urls);
  $$('[data-day]').forEach(b => { b.onclick = () => go('today', { date: b.dataset.day }); });
  if ($('#more')) $('#more').onclick = () => { S.days += 14; render(); };
}

async function bodyView(d, live) {
  const c = bodyChange(d.measurements), two = d.measurements.length > 1, w0 = d.weights[0], w1 = d.weights[d.weights.length - 1];
  const best = c.areas.filter(a => a.lost > 0).sort((a, b) => b.lost - a.lost)[0];
  const title = !d.measurements.length ? 'Your body, in 3D' : !two ? 'Your starting point' : c.total > 0 ? `${f1(c.total)} inches lost` : c.total < 0 ? `${f1(-c.total)} inches gained` : 'Holding steady';
  app.innerHTML = `<header class="hero slim">${topRow(d)}<h1>${title}</h1>
      <p>${two ? `Since ${day(c.first.date, { day: 'numeric', month: 'long' })}, added up across five places.${best ? ` Most from the ${best.name.toLowerCase()}.` : ''}` : d.measurements.length ? 'Measure again next week and this body shows what changed.' : 'Add your tape measurements and this page builds your body shape.'}</p></header>
    <div class="cols"><div>
    ${d.measurements.length ? `<div class="stage"><div id="body3d"><p class="quiet" id="b-wait">Building your body…</p></div>
      ${two ? `<div class="seg" role="group" aria-label="Which body to show">${[['start', 'Start'], ['compare', 'Compare'], ['now', 'Now']].map(([m, l]) => `<button data-mode="${m}" aria-pressed="${S.mode === m}">${l}</button>`).join('')}</div>
      <p class="quiet">Drag to turn. The red outline is where you started.</p>` : '<p class="quiet">Drag to turn.</p>'}</div>` : ''}
    <div class="add one"><button class="btn big" id="tape">${d.measurements.length ? 'Add this week' : 'Add measurements'}</button></div>
    </div><div>
    ${d.measurements.length ? `<section><h2>Inches by area</h2><table><thead><tr><th>Area</th><th>Start</th><th>Now</th><th>Change</th></tr></thead><tbody>${c.areas.map(a => `<tr><td>${a.name}</td><td>${f1(a.start)}</td><td>${f1(a.now)}</td><td class="${a.lost > 0 ? 'good' : ''}">${change(a.lost)}</td></tr>`).join('')}</tbody></table>
      <details><summary>All weeks</summary>${[...d.measurements].reverse().map(m => `<button class="wk" data-week="${m.week}"><b>Week ${m.week}</b><span>${AREAS.map(([k, n]) => `${n} ${f1(m[k])}`).join(', ')}</span></button>`).join('')}</details></section>` : ''}
    <section><h2>Weight</h2>${w0 ? `<div class="kgline"><b>${f1(w1.kg)} kg</b><span>${d.weights.length > 1 ? `${change(num(w0.kg) - num(w1.kg)).replace(/^([\d.]+)/, '$1 kg')} since the start` : 'First weigh-in'}${d.profile.goal_weight ? ` · goal ${f1(d.profile.goal_weight)} kg` : ''}</span></div><svg id="chart" role="img" aria-label="Weight over time"></svg><p class="quiet">Dots are weigh-ins. The line is the 7-day average, which is the one to watch.</p>` : '<p class="quiet">No weigh-ins yet. Add one on the Today page.</p>'}</section>
    </div></div>`;
  wireTop(d); cheer(d);
  const wk = d.profile.start_date ? weekNo(d.profile.start_date, today()) : 1;
  $('#tape').onclick = () => tapeSheet(d, wk, today());
  $$('[data-week]').forEach(b => { b.onclick = () => { const m = d.measurements.find(x => x.week === +b.dataset.week); tapeSheet(d, m.week, m.date); }; });
  if ($('#chart')) chart($('#chart'), d.weights);
  if (!d.measurements.length) return;
  try {
    const now = Object.fromEntries(c.areas.map(a => [a.area, a.now])), start = Object.fromEntries(c.areas.map(a => [a.area, a.start]));
    const b = await mountBody($('#body3d'), { start, now, sex: d.sex, labels: c.areas.filter(a => a.now !== null).map(a => ({ area: a.area, html: `${a.name}<b>${a.lost === null ? `${f1(a.now)} in` : Math.abs(a.lost) < 0.05 ? 'Same' : `${a.lost > 0 ? '−' : '+'}${f1(Math.abs(a.lost))} in`}</b>` })) });
    if (!live()) return b.dispose();
    body = b; $('#b-wait')?.remove(); b.setMode(two ? S.mode : 'now');
    $$('[data-mode]').forEach(x => { x.onclick = () => { S.mode = x.dataset.mode; b.setMode(S.mode); $$('[data-mode]').forEach(y => y.setAttribute('aria-pressed', y === x)); }; });
  } catch (e) { console.error(e); if (live()) $('#b-wait').textContent = "The 3D body can't show on this phone. Your numbers are below."; }
}

function chart(svg, weights) {
  const draw = () => {
    const W = svg.clientWidth, H = 190; if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const kgs = weights.map(w => num(w.kg)), lo = Math.floor(Math.min(...kgs) - 0.5), hi = Math.ceil(Math.max(...kgs) + 0.5), a = weights[0].date, span = Math.max(1, diffDays(a, weights[weights.length - 1].date));
    const x = s => 34 + diffDays(a, s) / span * (W - 46), y = k => 10 + (hi - k) / (hi - lo) * (H - 40);
    svg.innerHTML = [lo, (lo + hi) / 2, hi].map(k => `<line x1="34" x2="${W}" y1="${y(k)}" y2="${y(k)}" stroke="#2f2c33"/><text x="0" y="${y(k) + 4}">${k}</text>`).join('')
      + weights.map(w => `<circle cx="${x(w.date)}" cy="${y(num(w.kg))}" r="2.500" fill="#8d8577"/>`).join('')
      + `<polyline fill="none" stroke="#e3c684" stroke-width="3" stroke-linejoin="round" points="${weights.map(w => `${x(w.date)},${y(avg7(weights, w.date))}`).join(' ')}"/>`
      + `<text x="34" y="${H - 6}">${day(a, { day: 'numeric', month: 'short' })}</text><text x="${W - 2}" y="${H - 6}" text-anchor="end">${day(weights[weights.length - 1].date, { day: 'numeric', month: 'short' })}</text>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg);
}

// ------------------------------------------------------------ meals
const clock = () => new Date().toTimeString().slice(0, 5);
const slotNow = () => { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 18 ? 'Snack' : 'Dinner'; };
const blank = () => ({ id: newId(), date: S.date, time: clock(), slot: slotNow(), name: '', items: [], photo: null, isNew: true });
const pick = m => ({ id: m.id, date: m.date, time: m.time, slot: m.slot, name: m.name, items: m.items, photo: m.photo, kcal: m.kcal, protein_g: m.protein_g, carbs_g: m.carbs_g, fibre_g: m.fibre_g || 0, fat_g: m.fat_g, good_fat_g: m.good_fat_g || 0 });

async function snap(d, file) {
  const m = blank(); let url;
  try {
    const big = await shrink(file, 1024, 0.8); url = URL.createObjectURL(big);
    openSheet(`<div class="shot"><img src="${url}" alt="Your meal"></div><p class="reading" role="status">Working out your meal…</p>`);
    const wait = $('.reading'); let got;
    try { got = await api.readMeal({ blob: big }); } catch (e) { toast(e.message, true); }
    if (!wait.isConnected || !sheet.open) return; // closed while waiting
    m.items = got ? cleanItems(got) : []; m.name = String(got?.meal_name || '').slice(0, 60);
    if (/shake/i.test(m.name)) m.slot = 'Shake';
    const note = got && (!got.is_food || !m.items.length) ? "I can't see food in this photo. Add it below, or close this and take another." : got?.sample ? 'Sample numbers: this offline demo does not read your photo.' : '';
    mealSheet(d, m, { url, file, note });
  } catch (e) { sheet.close(); toast(e.message, true); }
}

function mealSheet(d, m, { url, file, note } = {}) {
  const items = (m.items || []).map(i => ({ ...i }));
  openSheet(`${url ? `<div class="shot"><img src="${esc(url)}" alt="Your meal"></div>` : `<h2>${m.isNew ? 'What did you have?' : 'Edit meal'}</h2>`}
    ${note ? `<p class="note">${esc(note)}</p>` : ''}
    <div class="tot" id="tot"></div><div id="better" aria-live="polite"></div><div id="items"></div>
    <form id="more-f"><label for="more-t">${items.length ? 'Anything missing?' : 'Type the food and how much'}</label><div><input id="more-t" maxlength="200" required placeholder="${items.length ? 'e.g. teh tarik, less sugar' : 'e.g. 2 eggs and 1 slice of toast'}"><button class="btn dark">Add</button></div></form>
    <details id="own"><summary>I know the numbers</summary><form id="own-f"><input id="o-name" maxlength="80" required placeholder="Food" aria-label="Food"><input id="o-kcal" type="number" inputmode="numeric" min="0" max="3000" required placeholder="kcal" aria-label="Calories"><input id="o-prot" type="number" inputmode="numeric" min="0" max="300" required placeholder="protein g" aria-label="Protein in grams"><input id="o-carb" type="number" inputmode="numeric" min="0" max="500" placeholder="carbs g" aria-label="Carbs in grams"><input id="o-fib" type="number" inputmode="numeric" min="0" max="150" placeholder="fibre g" aria-label="Fibre in grams"><input id="o-good" type="number" inputmode="numeric" min="0" max="300" placeholder="healthy fats g" aria-label="Healthy fats in grams"><button class="btn line">Add</button></form></details>
    <div class="pair"><label for="m-name">Name<input id="m-name" maxlength="60" value="${esc(m.name)}" placeholder="Lunch"></label><label for="m-time">Time<input id="m-time" type="time" value="${esc(m.time)}"></label></div>
    <div class="slots" role="group" aria-label="Meal type">${SLOTS.map(s => `<button data-slot="${s}" aria-pressed="${s === m.slot}">${s}</button>`).join('')}</div>
    <p class="quiet">Numbers from a photo are estimates. Change the portion if it looks off.</p>
    <button class="btn big" id="save-m">${m.isNew ? 'Save meal' : 'Save changes'}</button>${m.isNew ? '' : '<button class="link del" id="del-m">Delete this meal</button>'}`);
  const draw = () => {
    const t = mealTotals(items);
    $('#tot').innerHTML = `<div><b>${int(t.kcal)}</b>kcal</div><div><b>${int(t.protein_g)} g</b>protein</div><div><b>${int(t.carbs_g)} g</b>carbs</div><div><b>${int(t.fibre_g)} g</b>fibre</div><div><b>${int(t.good_fat_g)} g</b>healthy fats</div>`;
    $('#items').innerHTML = items.map((i, n) => `<div class="item"><div><b>${esc(i.name)}</b><small>${esc(i.portion)}</small><small>${macros({ protein_g: i.protein * i.qty, carbs_g: i.carbs * i.qty, fibre_g: (i.fibre || 0) * i.qty, good_fat_g: (i.good || 0) * i.qty })}</small></div><div class="nums"><b>${int(i.kcal * i.qty)}</b><small>kcal</small></div>
      <div class="step"><button data-q="${n}" data-by="-0.5" aria-label="Less ${esc(i.name)}" ${i.qty <= 0.5 ? 'disabled' : ''}>−</button><span>${i.qty === 1 ? 'As shown' : `${i.qty}×`}</span><button data-q="${n}" data-by="0.5" aria-label="More ${esc(i.name)}">+</button></div><button class="link del" data-rm="${n}">Remove</button></div>`).join('');
    $('#save-m').disabled = !items.length;
    const tip = items.length ? mealTips({ ...m, ...t, items, name: $('#m-name').value }, d.avoid) : null;
    $('#better').innerHTML = tip && (tip.good || tip.tips.length) ? `<div class="better">${tip.tips.length ? '<h3>Make it better</h3>' : ''}${tipHtml(tip)}</div>` : '';
    $$('[data-q]').forEach(b => { b.onclick = () => { const i = items[b.dataset.q]; i.qty = Math.min(5, Math.max(0.5, i.qty + Number(b.dataset.by))); draw(); }; });
    $$('[data-rm]').forEach(b => { b.onclick = () => { items.splice(b.dataset.rm, 1); draw(); }; });
  };
  draw();
  $('#more-f').onsubmit = e => { e.preventDefault(); const box = $('#more-t'), btn = $('#more-f button'); btn.textContent = 'Working…'; busy(btn, async () => {
    try {
      const got = await api.readMeal({ text: box.value.trim() }), add = cleanItems(got);
      if (!box.isConnected) return;
      if (!add.length) throw new Error("I don't recognise that food. Describe it another way, or type the numbers yourself.");
      items.push(...add); if (!$('#m-name').value) $('#m-name').value = String(got.meal_name || add[0].name).slice(0, 60);
      box.value = ''; draw(); if (got.sample) toast('Sample numbers in this offline demo');
    } catch (err) { if ($('#own')) $('#own').open = true; throw err; } finally { btn.textContent = 'Add'; }
  }); };
  $('#own-f').onsubmit = e => { e.preventDefault(); const name = $('#o-name').value.trim();
    items.push({ name, portion: '', qty: 1, kcal: num($('#o-kcal').value), protein: num($('#o-prot').value), carbs: num($('#o-carb').value) || 0, fibre: num($('#o-fib').value) || 0, fat: num($('#o-good').value) || 0, good: num($('#o-good').value) || 0 });
    if (!$('#m-name').value) $('#m-name').value = name.slice(0, 60); e.target.reset(); draw(); };
  $$('[data-slot]').forEach(b => { b.onclick = () => { m.slot = b.dataset.slot; $$('[data-slot]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }; });
  $('#save-m').onclick = () => busy($('#save-m'), async () => {
    const name = $('#m-name').value.trim() || m.slot, time = $('#m-time').value || m.time;
    before(d, m.date);
    const photo = file ? await api.savePhoto(d.u, await shrink(file, 720, 0.72)) : m.photo;
    try { await api.save('meals', { ...pick(m), user_id: d.u, name, time, photo, items, ...mealTotals(items) }); }
    catch (e) { if (file) api.dropPhoto(photo); throw e; }
    sheet.close(); toast(m.isNew ? 'Meal saved' : 'Changes saved'); render();
  });
  if ($('#del-m')) twoTap($('#del-m'), async () => { await api.remove('meals', { id: m.id }); if (m.photo) await api.dropPhoto(m.photo); sheet.close(); toast('Meal deleted'); render(); });
}

// ------------------------------------------------------------ measurements
const HOW = { chest: 'Around the fullest part', waist: 'Narrowest part, above the belly button', hip: 'Around the widest part', arm: 'Halfway from shoulder to elbow', thigh: 'Halfway from hip to knee' };
function tapeSheet(d, week, date) {
  const cur = d.measurements.find(m => m.week === week), was = d.measurements.filter(m => m.week < week).pop(), last = was && toInches(was);
  openSheet(`<h2>Week ${week} measurements</h2><p class="quiet">Keep the tape flat and snug, and use the same side each week.</p>
    <div class="slots" role="group" aria-label="Inches or centimetres"><button type="button" data-unit="in">Inches</button><button type="button" data-unit="cm">Centimetres</button></div><p class="note" id="cm-note" role="status" hidden></p>
    <form id="tape-f">${AREAS.map(([k, n]) => `<label for="t-${k}"><span><b>${n}</b><small>${HOW[k]}${last && num(last[k]) ? ` · last ${f1(last[k])} in` : ''}</small><small class="conv" id="c-${k}"></small></span><input id="t-${k}" type="number" inputmode="decimal" step="0.1" min="4" max="250" value="${cur && num(cur[k]) !== null ? f1(cur[k]) : ''}" ></label>`).join('')}
    <button class="btn big">Save measurements</button></form>${cur ? '<button class="link del" id="del-t">Delete this week</button>' : ''}`);
  // Picks the unit from the numbers, until someone taps Inches or Centimetres
  let unit = 'in', chosen = false;
  const typed = () => Object.fromEntries(AREAS.map(([k]) => [k, num($(`#t-${k}`).value)]));
  const show = () => {
    const row = typed(); if (!chosen) unit = unitOf(row);
    $$('[data-unit]', sheet).forEach(b => b.setAttribute('aria-pressed', b.dataset.unit === unit));
    $('#cm-note').hidden = unit !== 'cm'; $('#cm-note').textContent = chosen ? 'We turn these into inches for you.' : 'These look like centimetres, so we turn them into inches for you. Used inches? Tap Inches.';
    AREAS.forEach(([k]) => { $(`#t-${k}`).placeholder = unit; const i = inches(k, row[k], chosen && unit === 'in' ? 'in' : unit); $(`#c-${k}`).textContent = i && Math.abs(i - row[k]) > 0.05 ? `Saves as ${f1(i)} inches` : ''; });
  };
  $$('[data-unit]', sheet).forEach(b => { b.onclick = () => { unit = b.dataset.unit; chosen = true; show(); }; });
  $('#tape-f').oninput = () => { delete $('#tape-f').dataset.sure; show(); }; show();
  $('#tape-f').onsubmit = e => { e.preventDefault(); busy($('#tape-f button'), async () => {
    const row = { user_id: d.u, week, date: cur?.date || date, ...toInches(typed(), unit) }, form = $('#tape-f');
    if (AREAS.every(([k]) => row[k] === null)) throw new Error('Fill in at least one measurement.');
    const bad = !form.dataset.sure && oddOne(row);
    if (bad) {
      const n = AREAS.find(([k]) => k === bad[0])[1];
      form.dataset.sure = 1; throw new Error(bad[1] === 'legs' ? 'Your thigh is almost as big as your hips. Measure one leg only. If it is right, save again.' : `${n} looks too ${bad[1]} at ${f1(row[bad[0]])} inches. Check it. If it is right, save again.`);
    }
    // A jump this big in a week is nearly always a typo
    const odd = last && AREAS.find(([k]) => row[k] && num(last[k]) && Math.abs(row[k] - last[k]) > Math.max(3, last[k] * 0.15));
    if (odd && !form.dataset.sure) { form.dataset.sure = 1; throw new Error(`${odd[1]} is very different from last time (${f1(last[odd[0]])} inches, now ${f1(row[odd[0]])}). Check it. If it is right, save again.`); }
    before(d, row.date); await api.save('measurements', row); sheet.close(); toast('Measurements saved'); go('body');
  }); };
  if ($('#del-t')) twoTap($('#del-t'), async () => { await api.remove('measurements', { user_id: d.u, week }); sheet.close(); toast('Week deleted'); render(); });
}

// ------------------------------------------------------------ coach
async function clients(live) {
  const t = today(), [coaches, people, weights, tapes, meals, water, steps] = await Promise.all([S.founder ? api.team() : [], api.profiles(), api.list('weights'), api.list('measurements'), api.list('meals', { since: addDays(t, -1) }), api.list('water', { since: t }), api.list('steps', { since: addDays(t, -1) })]);
  if (!live()) return;
  const staff = new Set([S.user.id, ...coaches.map(c => c.user_id)]), every = people.filter(p => !staff.has(p.id));
  if (!['mine', 'all', 'none'].includes(S.show) && !coaches.some(c => c.id === S.show)) S.show = 'mine';
  const rows = every.filter(p => !S.founder || S.show === 'all' || (S.show === 'none' ? !p.coach_id : p.coach_id === (S.show === 'mine' ? S.me.coach_id : S.show))).map(p => {
    const w = by(weights.filter(x => x.user_id === p.id), 'date'), m = meals.filter(x => x.user_id === p.id && x.date === t), c = bodyChange(tapes.filter(x => x.user_id === p.id));
    return { p, m, steps: [t, addDays(t, -1)].map(x => steps.find(s => s.user_id === p.id && s.date === x)?.steps), ml: water.find(x => x.user_id === p.id && x.date === t)?.ml, inches: c.total, kg: w.length > 1 ? num(w[0].kg) - num(w[w.length - 1].kg) : null, weighed: w.some(x => x.date === t) };
  }).sort((a, b) => a.m.length - b.m.length || (a.p.full_name || '').localeCompare(b.p.full_name || ''));
  const quiet = rows.filter(r => r.p.start_date && !r.m.length).length, lost = S.founder ? every.filter(p => !p.coach_id).length : 0, nameOf = id => coaches.find(c => c.id === id)?.name;
  const opts = S.founder ? [['mine', 'My clients'], ['all', 'Everyone in TERA'], ...(lost || S.show === 'none' ? [['none', `No coach yet (${lost})`]] : []), ...coaches.filter(c => c.id !== S.me.coach_id).map(c => [c.id, `${coachName(c.name)}'s clients`])] : [];
  app.innerHTML = `<header class="hero race">${LANES}<div class="who"><button class="mebtn" id="my-card" aria-label="My name and picture">${face({ name: S.me.coach_name || 'Coach', photo: S.me.coach_photo })}<span><b>${esc(coachName(S.me.coach_name))}</b>${S.founder ? '<small>Founder</small>' : ''}</span></button><button class="link" id="out">Sign out</button></div><h1>${rows.length} client${rows.length === 1 ? '' : 's'}</h1><p>${!rows.length ? 'Share your invite link to add the first one.' : quiet ? `${quiet} ${quiet === 1 ? 'has' : 'have'} no meals logged today, shown first.` : 'Everyone has logged a meal today.'}</p>
      <div class="coachbar"><button class="btn gold" id="invite">Invite clients</button><button class="btn line" id="to-ranks">${ICON.crown}Leaderboard</button>${S.founder ? '<button class="btn line" id="to-team">Coaches</button>' : ''}</div></header>
    ${lost && S.show !== 'none' ? `<button class="news" id="see-lost"><b>${lost} ${lost === 1 ? 'person has' : 'people have'} no coach yet</b><span>See who</span></button>` : ''}
    <section id="bell" hidden></section>
    ${S.founder ? `<section class="pick"><label for="whose">Show</label><select id="whose">${opts.map(([k, l]) => `<option value="${esc(k)}" ${k === S.show ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></section>` : ''}
    <section class="list">${rows.map(r => `<button data-client="${esc(r.p.id)}">${face({ name: r.p.full_name || r.p.email || '?', photo: r.p.photo, flag: r.p.flag })}<span class="what"><b>${esc(r.p.full_name || r.p.email)}</b>${S.show === 'all' ? `<small class="by">${r.p.coach_id ? esc(coachName(nameOf(r.p.coach_id))) : 'No coach yet'}</small>` : ''}<small>${!r.p.start_date ? 'Signed up, not set up yet' : `${r.m.length ? `${r.m.length} meals, ${int(sum(r.m, 'kcal'))} kcal · ${macros(totals(r.m))}` : 'No meals today'} · ${r.ml ? `${litres(r.ml)} water` : 'no water'} · ${r.steps[0] ? `${int(r.steps[0])} steps` : r.steps[1] ? `${int(r.steps[1])} steps yesterday` : 'no steps'} · ${r.weighed ? 'weighed in' : 'no weigh-in'}`}</small></span>
      <span class="nums"><b>${r.kg === null ? '–' : `${r.kg >= 0 ? '−' : '+'}${f1(Math.abs(r.kg))} kg`}</b><small>${r.inches === null ? '' : `${r.inches >= 0 ? '−' : '+'}${f1(Math.abs(r.inches))} in`}</small></span></button>`).join('') || '<p class="quiet">No clients here yet.</p>'}</section>`;
  bell({}); wireTop({}); $('#my-card').onclick = () => coachSheet({ id: S.me.coach_id, name: S.me.coach_name, photo: S.me.coach_photo, code: S.me.coach_code }); $('#invite').onclick = () => inviteSheet(S.me.coach_name, S.me.coach_code);
  if ($('#to-team')) $('#to-team').onclick = () => go('team'); if ($('#see-lost')) $('#see-lost').onclick = () => { S.show = 'none'; go('today'); }; if ($('#whose')) $('#whose').onchange = e => { S.show = e.target.value; render(); }; $('#to-ranks').onclick = () => go('ranks', { board: 'month', bdate: today() });
  $$('[data-client]').forEach(b => { b.onclick = () => go('today', { client: b.dataset.client, date: today() }); });
}

async function settings(d) {
  const p = d.profile, t = d.target, coaches = S.founder ? await api.team() : [];
  openSheet(`<h2>${esc(p.full_name || p.email)}</h2>${p.phone ? `<p>WhatsApp: <a class="link" href="https://wa.me/${esc(p.phone.slice(1))}" target="_blank" rel="noopener">${esc(p.phone)}</a></p>` : '<p class="quiet">No WhatsApp number yet. TeraLog asks for it next time this client opens the app.</p>'}<form id="set-f">
    <label for="s-kcal"><span><b>Calories a day</b></span><input id="s-kcal" type="number" inputmode="numeric" min="800" max="5000" value="${t.kcal ?? ''}"></label>
    <label for="s-prot"><span><b>Protein a day (g)</b></span><input id="s-prot" type="number" inputmode="numeric" min="20" max="400" value="${t.protein_g ?? ''}"></label>
    <label for="s-carb"><span><b>Carbs a day (g)</b></span><input id="s-carb" type="number" inputmode="numeric" min="0" max="600" value="${t.carbs_g ?? ''}"></label>
    <label for="s-fib"><span><b>Fibre a day (g)</b></span><input id="s-fib" type="number" inputmode="numeric" min="0" max="100" value="${t.fibre_g ?? ''}"></label>
    <label for="s-good"><span><b>Healthy fats a day (g)</b><small>Fish, avocado, nuts, seeds, olive oil</small></span><input id="s-good" type="number" inputmode="numeric" min="0" max="200" value="${t.good_fat_g ?? ''}"></label>
    <label for="s-water"><span><b>Water a day (litres)</b></span><input id="s-water" type="number" inputmode="decimal" step="0.1" min="0.5" max="8" value="${(t.water_ml || WATER_GOAL) / 1000}"></label>
    <label for="s-steps"><span><b>Steps a day</b></span><input id="s-steps" type="number" inputmode="numeric" step="500" min="1000" max="50000" value="${t.steps_goal || STEPS_GOAL}"></label>
    <label for="s-sex"><span><b>Male or female</b><small>Sets the 3D body</small></span><select id="s-sex">${[['female', 'Female'], ['male', 'Male']].map(([k, n]) => `<option value="${k}" ${k === d.sex ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label for="s-way"><span><b>Goal</b><small>Changes the tips and the weight board</small></span><select id="s-way">${[['lose', 'Lose weight'], ['gain', 'Gain weight']].map(([k, n]) => `<option value="${k}" ${k === (t.goal || 'lose') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label for="s-goal"><span><b>Goal weight (kg)</b></span><input id="s-goal" type="number" inputmode="decimal" step="0.1" min="20" max="400" value="${p.goal_weight ?? ''}"></label>
    <label for="s-start"><span><b>Start date</b><small>Week numbers count from here</small></span><input id="s-start" type="date" value="${esc(p.start_date || today())}"></label>
    ${S.founder ? `<label for="s-ai"><span><b>Meal photo reader</b><small>Each photo costs you a little. Turn on for paying clients.</small></span><input id="s-ai" type="checkbox" ${t.photo_reader ? 'checked' : ''}></label>
    <label for="s-coach"><span><b>Coach</b><small>Who looks after this client</small></span><select id="s-coach">${p.coach_id ? '' : '<option value="">No coach yet</option>'}${coaches.map(c => `<option value="${esc(c.id)}" ${c.id === p.coach_id ? 'selected' : ''}>${esc(coachName(c.name))}</option>`).join('')}</select></label>` : ''}
    <label for="s-board"><span><b>Weight leaderboard</b><small>Turn off to keep this client out, for example if pregnant</small></span><input id="s-board" type="checkbox" ${t.weight_board === false ? '' : 'checked'}></label>
    <label for="s-country"><span><b>Country</b><small>Only products sold there are suggested</small></span><select id="s-country">${Object.entries(COUNTRIES).map(([k, n]) => `<option value="${k}" ${k === d.country ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <fieldset><legend><b>Things to avoid</b><small>Tips and products leave these out</small></legend>${AVOID.map(([k, l]) => `<label class="tick"><input type="checkbox" data-avoid="${k}" ${(t.avoid || []).includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
    <button class="btn big">Save</button></form>${p.photo ? '<button class="link del" id="s-nopic">Delete profile picture</button>' : ''}
    <div class="acts"><button class="btn line" id="s-name">Change name</button><button class="link del" id="s-gone">Delete client</button></div>`);
  $('#s-name').onclick = () => rename(d); $('#s-gone').onclick = () => deleteClient(d);
  if ($('#s-nopic')) twoTap($('#s-nopic'), async () => { await api.saveProfile({ id: d.u, photo: null }); sheet.close(); toast('Picture deleted'); render(); });
  $('#set-f').onsubmit = e => { e.preventDefault(); busy($('#set-f button'), async () => {
    await api.saveProfile({ id: d.u, goal_weight: num($('#s-goal').value), start_date: $('#s-start').value || null, sex: $('#s-sex').value });
    await api.save('targets', { user_id: d.u, kcal: num($('#s-kcal').value), protein_g: num($('#s-prot').value), carbs_g: num($('#s-carb').value), fibre_g: num($('#s-fib').value), good_fat_g: num($('#s-good').value), water_ml: num($('#s-water').value) ? Math.round(num($('#s-water').value) * 1000) : null, photo_reader: S.founder ? $('#s-ai').checked : !!t.photo_reader, steps_goal: num($('#s-steps').value), weight_board: $('#s-board').checked, goal: $('#s-way').value, country: $('#s-country').value, avoid: $$('[data-avoid]').filter(c => c.checked).map(c => c.dataset.avoid) });
    const to = S.founder && $('#s-coach').value; if (to && to !== p.coach_id) await api.moveClient(d.u, to);
    sheet.close(); toast('Saved'); render();
  }); };
}

function rename(d) {
  openSheet(`<h2>Change name</h2><form id="name-f"><label class="tall" for="new-n">Name<small>Other clients see this on the leaderboard</small></label><input id="new-n" required maxlength="80" autocomplete="off" value="${esc(d.profile.full_name || '')}"><button class="btn big">Save name</button></form>`);
  $('#name-f').onsubmit = e => { e.preventDefault(); busy($('#name-f button'), async () => {
    const v = $('#new-n').value.trim(); if (!v) throw new Error('Type a name first.');
    await api.saveProfile({ id: d.u, full_name: v }); sheet.close(); toast('Name changed'); render();
  }); };
}

function deleteClient(d) {
  const name = (d.profile.full_name || d.profile.email || 'Client').trim(), same = v => v.trim().replace(/\s+/g, ' ').toLowerCase() === name.replace(/\s+/g, ' ').toLowerCase();
  const n = (x, one, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;
  openSheet(`<h2>Delete ${esc(name)}?</h2><p>This deletes ${esc(name)}'s account and everything logged: ${n(d.weights.length, 'weigh-in')}, ${n(d.meals.length, 'meal')}, ${n(d.measurements.length, 'week')} of measurements, plans, photos and points.</p><p class="note">This can't be undone.</p>
    <form id="gone-f"><label class="tall" for="gone-n">Type <b>${esc(name)}</b> to confirm</label><input id="gone-n" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn big danger" disabled>Delete for good</button></form><button class="btn line" id="gone-no">Keep ${esc(name.split(' ')[0])}</button>`);
  const b = $('#gone-f button'); $('#gone-n').oninput = e => { b.disabled = !same(e.target.value); };
  $('#gone-no').onclick = () => sheet.close();
  $('#gone-f').onsubmit = e => { e.preventDefault(); if (!same($('#gone-n').value)) return; busy(b, async () => {
    const clean = await api.deleteClient(d.u); sheet.close();
    go('today', { client: null }); toast(clean ? `${name} is deleted` : `${name} is deleted, but some meal photos are still in storage.`, !clean);
  }); };
}

// The link and message a coach sends to new clients
function inviteSheet(name, code) {
  const link = inviteLink(code), text = `Hi! This is my TeraLog link. Open it, sign in with your email, and you can start logging your meals, weight and inches with me: ${link}`;
  openSheet(`<h2>${name === S.me.coach_name ? 'Your invite link' : `${esc(coachName(name))}'s invite link`}</h2>${code ? `<p>Anyone new who joins with this link becomes ${name === S.me.coach_name ? 'your' : `${esc(coachName(name))}'s`} client.</p><p class="linkbox" id="the-link">${esc(link)}</p>
    <div class="stack"><button class="btn big" id="copy-l">Copy link</button><a class="btn line big" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Send on WhatsApp</a></div>` : '<p>The founder needs to give you a link name first.</p>'}`);
  if (code) $('#copy-l').onclick = () => busy($('#copy-l'), async () => {
    try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { getSelection().selectAllChildren($('#the-link')); throw new Error("Couldn't copy by itself. The link is selected, so copy it from there."); }
  });
}
const CODE = v => { const c = v.trim().toLowerCase().replace(/[^a-z0-9]/g, ''); if (c.length < 2 || c.length > 20) throw new Error('The link name needs 2 to 20 letters or numbers.'); return c; };
// A coach's name, picture and link. Coaches open their own, the founder can open everyone's
function coachSheet(c) {
  let photo = c.photo || null; const own = c.id === S.me.coach_id;
  openSheet(`<h2>${own ? 'My details' : esc(coachName(c.name))}</h2><form id="coach-f">${picBox}
    <label class="tall" for="c-name">Name<small>Clients see this in the app</small></label><input id="c-name" required maxlength="60" autocomplete="off" value="${esc(c.name || '')}">
    ${S.founder ? `<label class="tall" for="c-code">Link name<small>The end of the invite link. If you change it, the old link stops working.</small></label><input id="c-code" required maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(c.code || '')}">` : ''}
    <button class="btn big">Save</button></form>
    ${own ? '' : `<div class="acts"><button class="btn line" id="c-link">Invite link</button><button class="btn line" id="c-see">See clients</button></div>${c.founder ? '' : '<button class="link del" id="c-gone">Remove from team</button>'}`}`);
  const draw = () => { $('#me-face').innerHTML = face({ name: $('#c-name').value || '?', photo }); }; draw();
  $$('[data-pic]').forEach(i => { i.onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) busy(null, async () => { photo = await faceShot(f); if ($('#me-face')) draw(); }); }; });
  $('#coach-f').onsubmit = e => { e.preventDefault(); busy($('#coach-f .btn.big'), async () => {
    const name = $('#c-name').value.trim(); if (!name) throw new Error('Type a name first.');
    await api.saveCoach({ id: c.id, name, photo, code: S.founder ? CODE($('#c-code').value) : c.code });
    S.me = await api.whoAmI(); sheet.close(); toast('Saved'); render();
  }); };
  if (own) return;
  $('#c-link').onclick = () => inviteSheet(c.name, c.code); $('#c-see').onclick = () => { sheet.close(); S.show = c.id; go('today'); };
  if ($('#c-gone')) $('#c-gone').onclick = () => {
    openSheet(`<h2>Remove ${esc(coachName(c.name))}?</h2><p>${c.clients ? `${c.clients === 1 ? 'The 1 client moves' : `All ${c.clients} clients move`} to you, with everything they logged.` : 'This coach has no clients.'} ${esc(coachName(c.name))} can't open any client's data after this, and the invite link stops working.</p><div class="stack"><button class="btn big danger" id="gone-y">Remove coach</button><button class="btn line big" id="gone-n2">Keep</button></div>`);
    $('#gone-n2').onclick = () => sheet.close();
    $('#gone-y').onclick = () => busy($('#gone-y'), async () => { await api.removeCoach(c.id); sheet.close(); toast(`${coachName(c.name)} is removed`); render(); });
  };
}
async function team(live) {
  const list = await api.team(); if (!live()) return;
  app.innerHTML = `<header class="hero race">${LANES}<div class="who"><button class="link" id="back">All clients</button><b>Coaches</b><span></span></div><h1>${list.length} coach${list.length === 1 ? '' : 'es'}</h1><p>Each coach sees only their own clients. You see everyone.</p><div class="coachbar"><button class="btn gold" id="add-c">Add a coach</button></div></header>
    <section class="list">${list.map(c => `<button data-c="${esc(c.id)}">${face({ name: c.name || c.email, photo: c.photo })}<span class="what"><b>${esc(coachName(c.name))}${c.founder ? ' (founder)' : ''}</b><small>${esc(c.email)} · ${c.user_id ? `link name: ${esc(c.code || 'none')}` : "hasn't signed in yet"}</small></span><span class="nums"><b>${c.clients}</b><small>client${c.clients === 1 ? '' : 's'}</small></span></button>`).join('')}</section>`;
  $('#back').onclick = () => go('today'); $('#add-c').onclick = addCoach;
  $$('[data-c]').forEach(b => { b.onclick = () => coachSheet(list.find(c => c.id === b.dataset.c)); });
}
function addCoach() {
  openSheet(`<h2>Add a coach</h2><form id="add-f"><label class="tall" for="a-name">Name<small>Clients see this in the app</small></label><input id="a-name" required maxlength="60" autocomplete="off">
    <label class="tall" for="a-mail">Email<small>They sign in to TeraLog with this</small></label><input id="a-mail" type="email" required autocomplete="off">
    <label class="tall" for="a-code">Link name<small>The end of their invite link, for example amira</small></label><input id="a-code" required maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false">
    <button class="btn big">Add coach</button></form>`);
  let typed = false; $('#a-code').oninput = () => { typed = true; };
  $('#a-name').oninput = e => { if (!typed) $('#a-code').value = e.target.value.toLowerCase().replace(/^coach\s+/, '').split(' ')[0].replace(/[^a-z0-9]/g, '').slice(0, 20); };
  $('#add-f').onsubmit = e => { e.preventDefault(); busy($('#add-f button'), async () => {
    const c = { name: $('#a-name').value.trim(), email: $('#a-mail').value.trim().toLowerCase(), code: CODE($('#a-code').value) }; if (!c.name) throw new Error('Type a name first.');
    await api.addCoach(c); render();
    openSheet(`<h2>${esc(coachName(c.name))} is added</h2><p>Send them the app link and ask them to sign in with <b>${esc(c.email)}</b>. Their client page opens by itself.</p><p class="linkbox">${esc(inviteLink('').slice(0, -1))}</p><p class="quiet">Their own link for clients: ${esc(inviteLink(c.code))}</p><div class="stack"><button class="btn big" id="ok-c">Done</button></div>`);
    $('#ok-c').onclick = () => sheet.close();
  }); };
}

// ------------------------------------------------------------ sign in
function login() {
  const cover = `<header class="hero race cover">${LANES}${BRAND}<h1>Snap it. Log it. See it shrink.</h1><p>Meals, weight and inches in one place, shared with your coach.</p></header>`;
  if (DEMO) {
    app.innerHTML = `${cover}<section class="login"><h2>Try the demo as</h2>${api.users.map(u => `<button class="btn big ${u.id === 'coach' ? 'line' : ''}" data-u="${u.id}">${u.name}</button>`).join('')}<p class="quiet">Sample people and numbers. What you add stays in this browser.</p><button class="link" id="reset">Reset the demo</button></section>`;
    $$('[data-u]').forEach(b => { b.onclick = () => api.enter(b.dataset.u); });
    $('#reset').onclick = () => { api.reset(); toast('Demo reset'); };
    return;
  }
  let saved = ''; try { saved = localStorage.getItem('pt-login-email') || ''; } catch { /* private mode */ }
  app.innerHTML = `${cover}<section class="login"><div id="host"></div><form id="mail-f"><label for="email">Your email</label><input id="email" type="email" required autocomplete="email" value="${esc(saved)}"><button class="btn big">Send me a code</button><p class="quiet">You only do this once on each phone.</p></form>
    <form id="code-f" hidden><label for="code">Code we sent to <b id="sent"></b></label><input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="14" required><button class="btn big">Sign in</button><button type="button" class="link" id="redo">Send a new code or change email</button></form></section>`;
  if (invited()) api.invite(invited()).then(c => { if (c && $('#host')) $('#host').innerHTML = `<div class="host">${face(c)}<span><small>You're joining</small><b>${esc(coachName(c.name))}</b></span></div>`; }).catch(console.error);
  const email = () => $('#email').value.trim().toLowerCase();
  $('#mail-f').onsubmit = e => { e.preventDefault(); busy($('#mail-f button'), async () => {
    await api.sendCode(email(), invited()); try { localStorage.setItem('pt-login-email', email()); } catch { /* private mode */ }
    $('#mail-f').hidden = true; $('#code-f').hidden = false; $('#sent').textContent = email(); $('#code').focus();
  }); };
  $('#redo').onclick = () => { $('#code-f').hidden = true; $('#mail-f').hidden = false; };
  $('#code-f').onsubmit = e => { e.preventDefault(); busy($('#code-f button'), async () => {
    try { await api.verify(email(), $('#code').value.replace(/\D/g, '')); }
    catch (err) { throw new Error(/expired|invalid/i.test(err.message) ? 'That code is wrong or too old. Use the newest email, or send a new code.' : err.message); }
  }); };
}
function setup() {
  const p = S.profile, old = !!p?.start_date; let photo = p?.photo || null; // old: already using the app, only the new parts are missing
  app.innerHTML = `<header class="hero race cover">${LANES}${BRAND}<h1>${old ? 'Finish your profile' : 'Welcome'}</h1><p>${old ? 'Add your picture and number, then carry on. Everything you logged is still here.' : "A few quick things and you're in."}</p></header><section class="login">${S.me.coach_name ? `<div class="host">${face({ name: S.me.coach_name, photo: S.me.coach_photo })}<span><small>Your coach</small><b>${esc(coachName(S.me.coach_name))}</b></span></div>` : ''}<form id="start-f">
    <h2>Your picture</h2>${picBox}<p class="quiet">Other clients see your name, picture and points on the leaderboard.</p>
    <label for="n">Your name</label><input id="n" required maxlength="80" autocomplete="name" value="${esc(p?.full_name)}">
    ${phoneBox(p)}
    ${old ? '' : `<label for="sd">Day you started with your coach</label><input id="sd" type="date" required max="${today()}" value="${today()}">`}
    <fieldset class="sexes"><legend>You are</legend>${[['female', 'Female'], ['male', 'Male']].map(([k, n]) => `<label><input type="radio" name="sex" value="${k}" required ${p?.sex === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}<p class="quiet">So your 3D body looks right.</p></fieldset>${WHO_SEES()}<button class="btn big">${old ? 'Save and carry on' : 'Start'}</button></form><button class="link" id="out2">Sign out</button></section>`;
  wirePic(photo, p, x => { photo = x; });
  $('#out2').onclick = () => api.signOut();
  $('#start-f').onsubmit = e => { e.preventDefault(); busy($('#start-f .btn.big'), async () => {
    const tel = needPhone(); needPic(photo);
    await api.saveProfile({ id: S.user.id, email: S.user.email, full_name: $('#n').value.trim(), start_date: old ? p.start_date : $('#sd').value, sex: $('[name=sex]:checked').value, photo, ...tel });
    S.profile = await api.profile(S.user.id); scrollTo(0, 0); render();
  }); };
}

// Tapping a notification opens the right page, or for a coach the right client
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
function open(view) { if (view === 'workout') Object.assign(S, { view: 'plan', kind: 'workout' }); else if (view === 'plan') Object.assign(S, { view, kind: 'meal' }); else if (view === 'today') Object.assign(S, { view, date: today() }); }
if (!DEMO && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
  navigator.serviceWorker.addEventListener('message', e => { if (S.user && S.coach) { if (UUID.test(e.data?.client)) { sheet.close(); go('today', { client: e.data.client, date: today() }); } } else if (S.user) { open(e.data?.view); sheet.close(); render(); } });
}
async function enter(user) {
  Object.assign(S, { user, coach: false, profile: null, client: null, me: {}, founder: false, show: 'mine', wide: false, view: 'today', date: today(), days: 10, kind: 'meal', board: 'month', bdate: today(), prev: null, rankText: '' });
  if (!user) return;
  [S.me, S.profile] = await Promise.all([api.whoAmI(), api.profile(user.id)]); 
  // Came through an invite link and has no coach yet. Anyone who already has one stays where they are
  if (invited()) { try { if (S.me.role === 'client' && !S.me.coach_id) { await api.joinCoach(invited()); S.me = await api.whoAmI(); } keepInvite(''); } catch (e) { console.error(e); } }
  S.founder = S.me.role === 'founder'; S.coach = S.me.role !== 'client';
  const to = location.hash.slice(1), one = to.replace('client=', ''); if (!S.coach) open(to); else if (UUID.test(one)) S.client = one;
  if (to.startsWith('client=')) history.replaceState(null, '', location.pathname + location.search);
}
api.onAuth(async u => { if ((u?.id || null) === (S.user?.id || null)) return; try { await enter(u); } catch (e) { toast(e.message, true); } scrollTo(0, 0); render(); });
// Left open overnight: move on to the new day when they come back
let shown = today();
document.addEventListener('visibilitychange', () => { if (document.hidden || shown === today()) return; if (S.date === shown) S.date = today(); shown = today(); if (!sheet.open) render(); });
try { await enter(await api.me()); } catch (e) { toast(e.message, true); }
render();
