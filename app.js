import { DEMO, AREAS, SLOTS, api, newId, parse, today, addDays, diffDays, weekNo, num, by, sum, avg7, bodyChange, cleanItems, mealTotals, shrink } from './data.js?v=5';
import { mountBody } from './body3d.js?v=2';
import { parseWorkout, parseMeals } from './plan.js?v=1';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f1 = n => (n === null || n === undefined ? '–' : Number(n).toFixed(1));
const int = n => Math.round(n || 0).toLocaleString('en');
const day = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString('en-GB', o);
const dayName = s => (s === today() ? 'Today' : s === addDays(today(), -1) ? 'Yesterday' : day(s));
const change = n => (n === null ? '–' : Math.abs(n) < 0.05 ? 'No change' : `${f1(Math.abs(n))} ${n > 0 ? 'lost' : 'gained'}`);
const macros = r => `${int(r.protein_g)} g protein · ${int(r.carbs_g)} g carbs · ${int(r.fibre_g)} g fibre`;
const totals = ms => Object.fromEntries(['kcal', 'protein_g', 'carbs_g', 'fibre_g'].map(k => [k, sum(ms, k)]));
const litres = ml => `${Number(((ml || 0) / 1000).toFixed(2))} L`;
const WATER_GOAL = 4000; // when the coach hasn't set one
const app = $('#app'), sheet = $('#sheet');

const ICON = {
  plate: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#fff" stroke="#111" stroke-width="2"/><path d="M24 11a13 13 0 0 1 13 13H24z" fill="#ffd200"/><path d="M37 24a13 13 0 0 1-13 13V24z" fill="#e30613"/><path d="M24 37a13 13 0 0 1 0-26z" fill="#2f8f57"/></svg>',
  shake: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 15h20l-2.6 28H16.600z" fill="#fff" stroke="#111" stroke-width="2"/><path d="M15.300 26h17.400l-1.500 15.200H16.800z" fill="#e30613"/><path d="M12 9h24v6H12z" fill="#111"/><path d="M27 9V4h7" fill="none" stroke="#111" stroke-width="2.500"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.600"/></svg>',
};

const S = { user: null, coach: false, profile: null, view: 'today', date: today(), client: null, days: 10, mode: 'compare', kind: 'meal' };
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
  if (!S.coach && !S.profile?.start_date) { nav.hidden = true; return setup(); }
  if (S.coach && !S.client) { nav.hidden = true; return clients(live).catch(fail); }
  nav.hidden = false;
  $$('button', nav).forEach(b => { b.dataset.view === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); b.onclick = () => go(b.dataset.view, { date: today() }); });
  function fail(e) { console.error(e); if (live()) app.innerHTML = `<section><h1>Couldn't load this</h1><p>${esc(e.message)}</p><button class="btn" id="again">Try again</button></section>`, $('#again').onclick = render; }
  try {
    const u = uid();
    const [profile, weights, measurements, meals, targets, plans, seen, water] = await Promise.all([api.profile(u), api.list('weights', { uid: u }), api.list('measurements', { uid: u }), api.list('meals', { uid: u }), api.list('targets', { uid: u }), api.list('plans', { uid: u }), api.list('plan_seen', { uid: u }), api.list('water', { uid: u })]);
    if (!live()) return;
    const d = { u, profile: profile || {}, weights: by(weights, 'date'), measurements: by(measurements, 'week'), meals: by(meals, 'time'), target: targets[0] || {}, plans, water };
    d.isNew = k => { const p = plans.find(x => x.kind === k), s = seen.find(x => x.kind === k); return !!p && (!s || Date.parse(s.version) !== Date.parse(p.updated_at)); };
    $('[data-view=plan]', nav).classList.toggle('dot', !S.coach && (d.isNew('meal') || d.isNew('workout')));
    await { today: dayView, plan: planView, diary, body: bodyView }[S.view](d, live);
  } catch (e) { fail(e); }
}

const topRow = d => (S.coach
  ? `<div class="who"><button class="link" id="back">All clients</button><b>${esc(d.profile.full_name || d.profile.email)}</b><button class="link" id="settings">Targets</button></div>`
  : `<div class="who"><b>Hi ${esc((d.profile.full_name || '').split(' ')[0])}</b><button class="link" id="out">Sign out</button></div>`);
function wireTop(d) {
  if ($('#back')) $('#back').onclick = () => go('today', { client: null });
  if ($('#settings')) $('#settings').onclick = () => settings(d);
  if ($('#out')) $('#out').onclick = () => busy($('#out'), () => api.signOut());
}

const bar = (label, got, goal, unit, id) => `
  <div class="meter ${id}"><div class="fig"><strong>${int(got)}</strong><span>${goal ? `of ${int(goal)} ${unit}` : unit}</span></div>
  <div class="track"><i style="width:${goal ? Math.min(100, got / goal * 100) : 0}%"></i></div>
  <p>${label}${goal ? ` · ${got < goal ? `${int(goal - got)} ${unit === 'kcal' ? '' : 'g '}left` : 'target reached'}` : ''}</p></div>`;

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
  app.innerHTML = `
    <header class="hero">${topRow(d)}
      <div class="dates"><button id="d-prev" aria-label="Day before">‹</button><h1>${dayName(date)}</h1><button id="d-next" aria-label="Next day" ${date >= t ? 'disabled' : ''}>›</button></div>
      <div class="meters">${bar('Calories', sum(meals, 'kcal'), d.target.kcal, 'kcal', 'kcal')}${bar('Protein', sum(meals, 'protein_g'), d.target.protein_g, 'g', 'prot')}${bar('Carbs', sum(meals, 'carbs_g'), d.target.carbs_g, 'g', 'carb')}${bar('Fibre', sum(meals, 'fibre_g'), d.target.fibre_g, 'g', 'fib')}</div>
    </header>
    <div class="add">
      <label class="btn big">${ICON.camera}<span>Snap a meal</span><input type="file" id="snap" accept="image/*"></label>
      <button class="btn line" id="type">Type it</button>
    </div>
    ${S.coach ? '' : ['meal', 'workout'].filter(d.isNew).map(k => `<button class="news" data-news="${k}"><b>Your ${k === 'meal' ? 'meal plan' : 'workout'} is updated</b><span>See it</span></button>`).join('')}
    <div class="cols"><div>
    <section class="water"><div class="wline"><h2>Water</h2><p id="w-text" aria-live="polite"></p></div><div class="wtrack"><i id="w-bar"></i></div>
      <div class="wadd">${[[250, 'Glass'], [500, 'Bottle'], [1000, 'Big bottle']].map(([n, l]) => `<button data-ml="${n}"><b>+ ${n < 1000 ? `${n} ml` : '1 L'}</b><small>${l}</small></button>`).join('')}</div><button class="link" id="w-less">Take off 250 ml</button></section>
    ${again.length ? `<section class="again"><h2>Log again</h2><div class="chips">${again.map((m, i) => `<button data-again="${i}"><b>${esc(m.name)}</b><small>${int(m.kcal)} kcal · ${int(m.protein_g)} g protein</small></button>`).join('')}</div></section>` : ''}
    <section><h2>${date === t ? "Today's meals" : 'Meals'}</h2>${meals.length ? meals.map(m => mealRow(m, urls)).join('') : '<p class="quiet">Nothing logged yet. Snap your plate and the numbers fill in.</p>'}</section>
    </div><div>
    <section><h2>Weight</h2>
      <form id="weigh"><input id="kg" type="number" inputmode="decimal" step="0.1" min="20" max="400" required aria-label="Weight in kg" value="${w ? f1(w.kg) : ''}" placeholder="${prev ? f1(prev.kg) : '0.0'}"><span>kg</span><button class="btn ${w ? 'line' : ''}">${w ? 'Update' : 'Save'}</button></form>
      <p class="quiet">${w && prev ? `${change(num(prev.kg) - num(w.kg)).replace(/^([\d.]+)/, '$1 kg')} since ${day(prev.date, { day: 'numeric', month: 'short' })}.` : prev ? `Last time: ${f1(prev.kg)} kg, ${day(prev.date, { day: 'numeric', month: 'short' })}.` : 'Weigh in the morning, before eating.'}</p>
      ${w ? '<button class="link del" id="del-w">Delete this weigh-in</button>' : ''}</section>
    <section class="tape-card ${tape ? '' : 'due'}"><div><h2>Week ${week} measurements</h2><p>${tape ? 'Done for this week.' : 'Five tape readings, about 2 minutes.'}</p></div>
      <button class="btn ${tape ? 'line' : 'dark'}" id="tape">${tape ? 'Edit' : 'Measure'}</button></section>
    ${S.coach ? '' : '<section id="bell" hidden></section>'}
    </div></div>`;
  wireTop(d); wireMeals(d, urls);
  $$('[data-news]').forEach(b => { b.onclick = () => go('plan', { kind: b.dataset.news }); });
  if ($('#bell')) bell(d);
  waterCard(d, date);
  $('#d-prev').onclick = () => go('today', { date: addDays(date, -1) });
  $('#d-next').onclick = () => go('today', { date: addDays(date, 1) });
  $('#snap').onchange = e => { const file = e.target.files[0]; if (file) snap(d, file); e.target.value = ''; };
  $('#type').onclick = () => mealSheet(d, blank());
  $('#tape').onclick = () => tapeSheet(d, week, date);
  $$('[data-again]').forEach(b => { b.onclick = () => busy(b, async () => {
    const m = again[b.dataset.again];
    await api.save('meals', { ...pick(m), id: newId(), user_id: d.u, date, time: clock(), photo: null });
    toast(`${m.name} added`); render();
  }); });
  $('#weigh').onsubmit = e => { e.preventDefault(); busy($('#weigh button'), async () => {
    const kg = num($('#kg').value); await api.save('weights', { user_id: d.u, date, kg }); toast(`${f1(kg)} kg saved`); render();
  }); };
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
    ml = next; draw();
    line = line.then(() => api.save('water', { user_id: d.u, date, ml: next })).catch(e => { console.error(e); toast("Couldn't save your water. Check your connection.", true); render(); });
  };
  draw();
  $$('[data-ml]').forEach(b => { b.onclick = () => add(+b.dataset.ml); });
  $('#w-less').onclick = () => add(-250);
}

// ------------------------------------------------------------ reminders
async function bell(d) {
  const box = $('#bell'), st = await api.reminders().catch(() => 'none'), parts = st === 'on' && await api.bellParts().catch(() => ({ meals: true, water: true }));
  if (!box.isConnected || st === 'none') return;
  const say = {
    off: ['Turn on reminders', 'Weigh-in at 7 am, meals and water through the day, measurements on Sunday, and a note when your plan changes.', '<button class="btn dark" id="bell-on">Turn on</button>'],
    on: ['Reminders are on', 'Weigh-in at 7 am and measurements on Sunday at 8 am. Anything you have already logged is skipped.', '<button class="link" id="bell-off">Turn off</button>'],
    home: ['Get reminders on your iPhone', 'Tap Share, then Add to Home Screen. Open the app from that icon and turn on reminders there.', ''],
    blocked: ['Reminders are blocked', 'Allow notifications for this app in your phone settings, then come back.', ''],
  }[st];
  box.className = 'tape-card'; box.hidden = false;
  box.innerHTML = `<div><h2>${say[0]}</h2><p class="quiet">${say[1]}</p></div>${say[2]}${st === 'on' ? [['meals', 'Meal reminders', 'Breakfast 8:30 am, lunch 12 noon, shake or snack 5 pm, dinner 7:30 pm'], ['water', 'Water reminders', '11 am, 2 pm, 6 pm and 8 pm, only if you are behind']].map(([k, l, s]) => `<label class="check"><input type="checkbox" data-bell="${k}" ${parts[k] ? 'checked' : ''}><span><b>${l}</b><small>${s}</small></span></label>`).join('') : ''}`;
  for (const c of $$('[data-bell]', box)) c.onchange = async () => { const k = c.dataset.bell, on = c.checked; c.disabled = true; try { await api.bellParts({ [k]: on }); toast(`${k === 'meals' ? 'Meal' : 'Water'} reminders are ${on ? 'on' : 'off'}`); } catch (err) { console.error(err); c.checked = !on; toast("Couldn't change that. Try again.", true); } c.disabled = false; };
  if ($('#bell-on')) $('#bell-on').onclick = () => busy($('#bell-on'), async () => { await api.remindersOn(d.u); toast(DEMO ? 'Demo only: real reminders start when the app is live' : 'Reminders are on'); bell(d); });
  if ($('#bell-off')) $('#bell-off').onclick = () => busy($('#bell-off'), async () => { await api.remindersOff(); toast('Reminders are off'); bell(d); });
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
async function planView(d, live) {
  const k = S.kind, p = d.plans.find(x => x.kind === k), fresh = d.isNew(k), word = k === 'meal' ? 'meal plan' : 'workout';
  app.innerHTML = `<header class="hero slim">${topRow(d)}<h1>${S.coach ? 'Plan' : 'My plan'}</h1>
      <div class="seg dark" role="group" aria-label="Which plan">${[['meal', 'Meals'], ['workout', 'Workout']].map(([v, l]) => `<button data-kind="${v}" aria-pressed="${v === k}" class="${!S.coach && v !== k && d.isNew(v) ? 'dot' : ''}">${l}</button>`).join('')}</div></header>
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

async function diary(d, live) {
  const dates = [...new Set([...d.meals, ...d.weights, ...d.water.filter(x => x.ml)].map(r => r.date))].sort().reverse(), show = dates.slice(0, S.days);
  const urls = await urlsFor(d.meals.filter(m => show.includes(m.date)));
  if (!live()) return;
  const t = today(), wk = [...Array(7)].map((_, i) => addDays(t, i - 6)), tot = x => sum(d.meals.filter(m => m.date === x), 'kcal');
  const top = Math.max(d.target.kcal || 0, ...wk.map(tot), 1), logged = wk.filter(x => tot(x)), T = totals(d.meals.filter(m => m.date >= wk[0] && m.date <= t)), avg = k => T[k] / (logged.length || 1);
  app.innerHTML = `<header class="hero slim">${topRow(d)}<h1>Diary</h1>
      <div class="week">${wk.map(x => `<button data-day="${x}" aria-label="${day(x)}: ${int(tot(x))} calories"><span><i style="height:${tot(x) / top * 100}%"></i></span>${day(x, { weekday: 'narrow' })}</button>`).join('')}</div>
      <p class="sumline">${logged.length ? `Last 7 days: about <b>${int(avg('kcal'))} kcal</b>, <b>${int(avg('protein_g'))} g protein</b>, <b>${int(avg('carbs_g'))} g carbs</b> and <b>${int(avg('fibre_g'))} g fibre</b> on days you logged.` : 'No meals in the last 7 days.'}</p></header>
    ${show.map(x => { const ms = d.meals.filter(m => m.date === x), w = d.weights.find(q => q.date === x), ml = d.water.find(q => q.date === x)?.ml; return `
      <section class="day"><button class="dayhead" data-day="${x}"><h2>${dayName(x)}</h2><span>${ms.length ? `${int(sum(ms, 'kcal'))} kcal · ${macros(totals(ms))}` : 'No meals'}${ml ? ` · ${litres(ml)} water` : ''}${w ? ` · ${f1(w.kg)} kg` : ''}</span></button>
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
  wireTop(d);
  const wk = d.profile.start_date ? weekNo(d.profile.start_date, today()) : 1;
  $('#tape').onclick = () => tapeSheet(d, wk, today());
  $$('[data-week]').forEach(b => { b.onclick = () => { const m = d.measurements.find(x => x.week === +b.dataset.week); tapeSheet(d, m.week, m.date); }; });
  if ($('#chart')) chart($('#chart'), d.weights);
  if (!d.measurements.length) return;
  try {
    const now = Object.fromEntries(c.areas.map(a => [a.area, a.now])), start = Object.fromEntries(c.areas.map(a => [a.area, a.start]));
    const b = await mountBody($('#body3d'), { start, now, labels: c.areas.filter(a => a.now !== null).map(a => ({ area: a.area, html: `${a.name}<b>${a.lost === null ? `${f1(a.now)} in` : Math.abs(a.lost) < 0.05 ? 'Same' : `${a.lost > 0 ? '−' : '+'}${f1(Math.abs(a.lost))} in`}</b>` })) });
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
    svg.innerHTML = [lo, (lo + hi) / 2, hi].map(k => `<line x1="34" x2="${W}" y1="${y(k)}" y2="${y(k)}" stroke="#e6e6e6"/><text x="0" y="${y(k) + 4}">${k}</text>`).join('')
      + weights.map(w => `<circle cx="${x(w.date)}" cy="${y(num(w.kg))}" r="2.500" fill="#b9b9b9"/>`).join('')
      + `<polyline fill="none" stroke="#e30613" stroke-width="3" stroke-linejoin="round" points="${weights.map(w => `${x(w.date)},${y(avg7(weights, w.date))}`).join(' ')}"/>`
      + `<text x="34" y="${H - 6}">${day(a, { day: 'numeric', month: 'short' })}</text><text x="${W - 2}" y="${H - 6}" text-anchor="end">${day(weights[weights.length - 1].date, { day: 'numeric', month: 'short' })}</text>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg);
}

// ------------------------------------------------------------ meals
const clock = () => new Date().toTimeString().slice(0, 5);
const slotNow = () => { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 18 ? 'Snack' : 'Dinner'; };
const blank = () => ({ id: newId(), date: S.date, time: clock(), slot: slotNow(), name: '', items: [], photo: null, isNew: true });
const pick = m => ({ id: m.id, date: m.date, time: m.time, slot: m.slot, name: m.name, items: m.items, photo: m.photo, kcal: m.kcal, protein_g: m.protein_g, carbs_g: m.carbs_g, fibre_g: m.fibre_g || 0, fat_g: m.fat_g });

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
    <div class="tot" id="tot"></div><div id="items"></div>
    <form id="more-f"><label for="more-t">${items.length ? 'Anything missing?' : 'Type the food and how much'}</label><div><input id="more-t" maxlength="200" required placeholder="${items.length ? 'e.g. teh tarik, less sugar' : 'e.g. 2 eggs and 1 slice of toast'}"><button class="btn dark">Add</button></div></form>
    <details id="own"><summary>I know the numbers</summary><form id="own-f"><input id="o-name" maxlength="80" required placeholder="Food" aria-label="Food"><input id="o-kcal" type="number" inputmode="numeric" min="0" max="3000" required placeholder="kcal" aria-label="Calories"><input id="o-prot" type="number" inputmode="numeric" min="0" max="300" required placeholder="protein g" aria-label="Protein in grams"><input id="o-carb" type="number" inputmode="numeric" min="0" max="500" placeholder="carbs g" aria-label="Carbs in grams"><input id="o-fib" type="number" inputmode="numeric" min="0" max="150" placeholder="fibre g" aria-label="Fibre in grams"><button class="btn line">Add</button></form></details>
    <div class="pair"><label for="m-name">Name<input id="m-name" maxlength="60" value="${esc(m.name)}" placeholder="Lunch"></label><label for="m-time">Time<input id="m-time" type="time" value="${esc(m.time)}"></label></div>
    <div class="slots" role="group" aria-label="Meal type">${SLOTS.map(s => `<button data-slot="${s}" aria-pressed="${s === m.slot}">${s}</button>`).join('')}</div>
    <p class="quiet">Numbers from a photo are estimates. Change the portion if it looks off.</p>
    <button class="btn big" id="save-m">${m.isNew ? 'Save meal' : 'Save changes'}</button>${m.isNew ? '' : '<button class="link del" id="del-m">Delete this meal</button>'}`);
  const draw = () => {
    const t = mealTotals(items);
    $('#tot').innerHTML = `<div><b>${int(t.kcal)}</b>kcal</div><div><b>${int(t.protein_g)} g</b>protein</div><div><b>${int(t.carbs_g)} g</b>carbs</div><div><b>${int(t.fibre_g)} g</b>fibre</div><div><b>${int(t.fat_g)} g</b>fat</div>`;
    $('#items').innerHTML = items.map((i, n) => `<div class="item"><div><b>${esc(i.name)}</b><small>${esc(i.portion)}</small><small>${macros({ protein_g: i.protein * i.qty, carbs_g: i.carbs * i.qty, fibre_g: (i.fibre || 0) * i.qty })}</small></div><div class="nums"><b>${int(i.kcal * i.qty)}</b><small>kcal</small></div>
      <div class="step"><button data-q="${n}" data-by="-0.5" aria-label="Less ${esc(i.name)}" ${i.qty <= 0.5 ? 'disabled' : ''}>−</button><span>${i.qty === 1 ? 'As shown' : `${i.qty}×`}</span><button data-q="${n}" data-by="0.5" aria-label="More ${esc(i.name)}">+</button></div><button class="link del" data-rm="${n}">Remove</button></div>`).join('');
    $('#save-m').disabled = !items.length;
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
    items.push({ name, portion: '', qty: 1, kcal: num($('#o-kcal').value), protein: num($('#o-prot').value), carbs: num($('#o-carb').value) || 0, fibre: num($('#o-fib').value) || 0, fat: 0 });
    if (!$('#m-name').value) $('#m-name').value = name.slice(0, 60); e.target.reset(); draw(); };
  $$('[data-slot]').forEach(b => { b.onclick = () => { m.slot = b.dataset.slot; $$('[data-slot]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
  $('#save-m').onclick = () => busy($('#save-m'), async () => {
    const name = $('#m-name').value.trim() || m.slot, time = $('#m-time').value || m.time;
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
  const cur = d.measurements.find(m => m.week === week), last = d.measurements.filter(m => m.week < week).pop();
  openSheet(`<h2>Week ${week} measurements</h2><p class="quiet">In inches. Keep the tape flat and snug, and use the same side each week.</p>
    <form id="tape-f">${AREAS.map(([k, n]) => `<label for="t-${k}"><span><b>${n}</b><small>${HOW[k]}${last && num(last[k]) ? ` · last ${f1(last[k])}` : ''}</small></span><input id="t-${k}" type="number" inputmode="decimal" step="0.1" min="4" max="100" value="${cur && num(cur[k]) !== null ? f1(cur[k]) : ''}" placeholder="in"></label>`).join('')}
    <button class="btn big">Save measurements</button></form>${cur ? '<button class="link del" id="del-t">Delete this week</button>' : ''}`);
  $('#tape-f').onsubmit = e => { e.preventDefault(); busy($('#tape-f button'), async () => {
    const row = { user_id: d.u, week, date: cur?.date || date };
    for (const [k] of AREAS) row[k] = num($(`#t-${k}`).value);
    if (AREAS.every(([k]) => row[k] === null)) throw new Error('Fill in at least one measurement.');
    // A jump this big in a week is nearly always a typo or centimetres
    const odd = last && AREAS.find(([k]) => row[k] && num(last[k]) && Math.abs(row[k] - last[k]) > Math.max(3, last[k] * 0.15));
    if (odd && !e.target.dataset.sure) { e.target.dataset.sure = 1; throw new Error(`${odd[1]} is very different from last time (${f1(last[odd[0]])}). Check it's in inches, then save again.`); }
    await api.save('measurements', row); sheet.close(); toast('Measurements saved'); go('body');
  }); };
  if ($('#del-t')) twoTap($('#del-t'), async () => { await api.remove('measurements', { user_id: d.u, week }); sheet.close(); toast('Week deleted'); render(); });
}

// ------------------------------------------------------------ coach
async function clients(live) {
  const t = today(), [people, weights, tapes, meals, water] = await Promise.all([api.profiles(), api.list('weights'), api.list('measurements'), api.list('meals', { since: addDays(t, -1) }), api.list('water', { since: t })]);
  if (!live()) return;
  const rows = people.filter(p => p.id !== S.user.id).map(p => {
    const w = by(weights.filter(x => x.user_id === p.id), 'date'), m = meals.filter(x => x.user_id === p.id && x.date === t), c = bodyChange(tapes.filter(x => x.user_id === p.id));
    return { p, m, ml: water.find(x => x.user_id === p.id && x.date === t)?.ml, inches: c.total, kg: w.length > 1 ? num(w[0].kg) - num(w[w.length - 1].kg) : null, weighed: w.some(x => x.date === t) };
  }).sort((a, b) => a.m.length - b.m.length || (a.p.full_name || '').localeCompare(b.p.full_name || ''));
  const quiet = rows.filter(r => r.p.start_date && !r.m.length).length;
  app.innerHTML = `<header class="hero"><div class="who"><b>Coach</b><button class="link" id="out">Sign out</button></div><h1>${rows.length} client${rows.length === 1 ? '' : 's'}</h1><p>${quiet ? `${quiet} ${quiet === 1 ? 'has' : 'have'} no meals logged today, shown first.` : 'Everyone has logged a meal today.'}</p></header>
    <section class="list">${rows.map(r => `<button data-client="${esc(r.p.id)}"><span class="what"><b>${esc(r.p.full_name || r.p.email)}</b><small>${!r.p.start_date ? 'Signed up, not set up yet' : `${r.m.length ? `${r.m.length} meals, ${int(sum(r.m, 'kcal'))} kcal · ${macros(totals(r.m))}` : 'No meals today'} · ${r.ml ? `${litres(r.ml)} water` : 'no water'} · ${r.weighed ? 'weighed in' : 'no weigh-in'}`}</small></span>
      <span class="nums"><b>${r.kg === null ? '–' : `${r.kg >= 0 ? '−' : '+'}${f1(Math.abs(r.kg))} kg`}</b><small>${r.inches === null ? '' : `${r.inches >= 0 ? '−' : '+'}${f1(Math.abs(r.inches))} in`}</small></span></button>`).join('') || '<p class="quiet">No clients yet. Send them this page\'s link to sign up.</p>'}</section>`;
  wireTop({});
  $$('[data-client]').forEach(b => { b.onclick = () => go('today', { client: b.dataset.client, date: today() }); });
}

function settings(d) {
  const p = d.profile, t = d.target;
  openSheet(`<h2>${esc(p.full_name || p.email)}</h2><form id="set-f">
    <label for="s-kcal"><span><b>Calories a day</b></span><input id="s-kcal" type="number" inputmode="numeric" min="800" max="5000" value="${t.kcal ?? ''}"></label>
    <label for="s-prot"><span><b>Protein a day (g)</b></span><input id="s-prot" type="number" inputmode="numeric" min="20" max="400" value="${t.protein_g ?? ''}"></label>
    <label for="s-carb"><span><b>Carbs a day (g)</b></span><input id="s-carb" type="number" inputmode="numeric" min="0" max="600" value="${t.carbs_g ?? ''}"></label>
    <label for="s-fib"><span><b>Fibre a day (g)</b></span><input id="s-fib" type="number" inputmode="numeric" min="0" max="100" value="${t.fibre_g ?? ''}"></label>
    <label for="s-water"><span><b>Water a day (litres)</b></span><input id="s-water" type="number" inputmode="decimal" step="0.1" min="0.5" max="8" value="${(t.water_ml || WATER_GOAL) / 1000}"></label>
    <label for="s-goal"><span><b>Goal weight (kg)</b></span><input id="s-goal" type="number" inputmode="decimal" step="0.1" min="20" max="400" value="${p.goal_weight ?? ''}"></label>
    <label for="s-start"><span><b>Start date</b><small>Week numbers count from here</small></span><input id="s-start" type="date" value="${esc(p.start_date || today())}"></label>
    <label for="s-ai"><span><b>Meal photo reader</b><small>Each photo costs you a little. Turn on for paying clients.</small></span><input id="s-ai" type="checkbox" ${t.photo_reader ? 'checked' : ''}></label>
    <button class="btn big">Save</button></form>`);
  $('#set-f').onsubmit = e => { e.preventDefault(); busy($('#set-f button'), async () => {
    await api.saveProfile({ id: d.u, goal_weight: num($('#s-goal').value), start_date: $('#s-start').value || null });
    await api.save('targets', { user_id: d.u, kcal: num($('#s-kcal').value), protein_g: num($('#s-prot').value), carbs_g: num($('#s-carb').value), fibre_g: num($('#s-fib').value), water_ml: num($('#s-water').value) ? Math.round(num($('#s-water').value) * 1000) : null, photo_reader: $('#s-ai').checked });
    sheet.close(); toast('Saved'); render();
  }); };
}

// ------------------------------------------------------------ sign in
function login() {
  const cover = '<header class="hero cover"><h1>Snap it. Log it. See it shrink.</h1><p>Meals, weight and inches in one place, shared with your coach.</p></header>';
  if (DEMO) {
    app.innerHTML = `${cover}<section class="login"><h2>Try the demo as</h2>${api.users.map(u => `<button class="btn big ${u.id === 'coach' ? 'line' : ''}" data-u="${u.id}">${u.name}</button>`).join('')}<p class="quiet">Sample people and numbers. What you add stays in this browser.</p><button class="link" id="reset">Reset the demo</button></section>`;
    $$('[data-u]').forEach(b => { b.onclick = () => api.enter(b.dataset.u); });
    $('#reset').onclick = () => { api.reset(); toast('Demo reset'); };
    return;
  }
  let saved = ''; try { saved = localStorage.getItem('pt-login-email') || ''; } catch { /* private mode */ }
  app.innerHTML = `${cover}<section class="login"><form id="mail-f"><label for="email">Your email</label><input id="email" type="email" required autocomplete="email" value="${esc(saved)}"><button class="btn big">Send me a code</button><p class="quiet">You only do this once on each phone.</p></form>
    <form id="code-f" hidden><label for="code">Code we sent to <b id="sent"></b></label><input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="14" required><button class="btn big">Sign in</button><button type="button" class="link" id="redo">Send a new code or change email</button></form></section>`;
  const email = () => $('#email').value.trim().toLowerCase();
  $('#mail-f').onsubmit = e => { e.preventDefault(); busy($('#mail-f button'), async () => {
    await api.sendCode(email()); try { localStorage.setItem('pt-login-email', email()); } catch { /* private mode */ }
    $('#mail-f').hidden = true; $('#code-f').hidden = false; $('#sent').textContent = email(); $('#code').focus();
  }); };
  $('#redo').onclick = () => { $('#code-f').hidden = true; $('#mail-f').hidden = false; };
  $('#code-f').onsubmit = e => { e.preventDefault(); busy($('#code-f button'), async () => {
    try { await api.verify(email(), $('#code').value.replace(/\D/g, '')); }
    catch (err) { throw new Error(/expired|invalid/i.test(err.message) ? 'That code is wrong or too old. Use the newest email, or send a new code.' : err.message); }
  }); };
}
function setup() {
  app.innerHTML = `<header class="hero cover"><h1>Welcome</h1><p>Two quick things and you're in.</p></header><section class="login"><form id="start-f"><label for="n">Your name</label><input id="n" required maxlength="80" autocomplete="name" value="${esc(S.profile?.full_name)}"><label for="sd">Day you started with your coach</label><input id="sd" type="date" required max="${today()}" value="${today()}"><button class="btn big">Start</button></form></section>`;
  $('#start-f').onsubmit = e => { e.preventDefault(); busy($('#start-f button'), async () => {
    await api.saveProfile({ id: S.user.id, email: S.user.email, full_name: $('#n').value.trim(), start_date: $('#sd').value });
    S.profile = await api.profile(S.user.id); render();
  }); };
}

// Tapping a notification opens the right page
function open(view) { if (view === 'workout') Object.assign(S, { view: 'plan', kind: 'workout' }); else if (view === 'plan') Object.assign(S, { view, kind: 'meal' }); else if (view === 'today') Object.assign(S, { view, date: today() }); }
if (!DEMO && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
  navigator.serviceWorker.addEventListener('message', e => { if (S.user && !S.coach) { open(e.data?.view); sheet.close(); render(); } });
}
async function enter(user) {
  Object.assign(S, { user, coach: false, profile: null, client: null, view: 'today', date: today(), days: 10, kind: 'meal' });
  if (user && !S.coach) open(location.hash.slice(1));
  if (user) { S.coach = await api.isCoach(); S.profile = await api.profile(user.id); }
}
api.onAuth(async u => { if ((u?.id || null) === (S.user?.id || null)) return; try { await enter(u); } catch (e) { toast(e.message, true); } scrollTo(0, 0); render(); });
// Left open overnight: move on to the new day when they come back
let shown = today();
document.addEventListener('visibilitychange', () => { if (document.hidden || shown === today()) return; if (S.date === shown) S.date = today(); shown = today(); if (!sheet.open) render(); });
try { await enter(await api.me()); } catch (e) { toast(e.message, true); }
render();
