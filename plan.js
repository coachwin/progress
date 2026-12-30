// Turns the coach's plain text into a tidy plan. The text itself is what gets saved,
// so the coach can paste a plan straight from WhatsApp, a PDF or a document.
const SETS = /^(.*?\S)\s*[,:–-]?\s+(\d+\s*(?:x|×|sets? of)\s*\d+(?:\s*(?:-|–|to)\s*\d+)?(?:\s*(?:secs?|seconds?|mins?|minutes?|reps?)\b)?(?:\s*(?:each|per)\s+(?:leg|side|arm|hand)\b)?)\s*[,.:–-]?\s*(.*)$/i;
const DAY = /^((?:day\s*\d+|week\s*\d+|warm[ -]?up|cool[ -]?down|cardio day|rest day|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b)\s*[,:–-]?\s*(.*)$/i;
const MEAL = /^(?:day\s*\d+|monday|tuesday|wednesday|thursday|friday|saturday|sunday|breakfast|brunch|lunch|dinner|supper|snacks?|tea ?time|shake|morning|mid[ -]?morning|evening|pre[ -]?workout|post[ -]?workout|before (?:bed|workout)|after workout|on waking|avoid|water|notes?|tips?|rules?)\b/i;
const strip = l => l.replace(/^\s*(?:[-•*●▪]|\d+[.)])\s+/, '').replace(/\*+/g, '').trim();
const lines = text => String(text || '').split(/\r?\n/).map(strip).filter(l => l && !/^WDT\s*#/i.test(l)); // skip the PDF letterhead
// PDF copies break long sentences over two lines. A line starting in lower case carries on from the one above.
const join = (a, b) => `${a} ${b}`.trim();
const carries = (a, b) => /^[a-z]/.test(b) || (a.length > 75 && !/[.!?:]$/.test(a));

export function parseWorkout(text) {
  const out = { intro: [], days: [], notes: [] }; let day = null, last = null;
  for (const l of lines(text)) {
    const s = l.match(SETS), d = l.match(DAY);
    if (d && !s) { day = { name: d[1], focus: d[2], moves: [], notes: [] }; out.days.push(day); last = null; continue; }
    if (s) {
      if (!day) { day = { name: 'Workout', focus: '', moves: [], notes: [] }; out.days.push(day); }
      last = { name: s[1], sets: s[2].replace(/\s*[x×]\s*/i, ' × '), tip: s[3] }; day.moves.push(last); continue;
    }
    if (last && /^[a-z0-9(]/.test(l)) { last.tip = join(last.tip, l); continue; }
    last = null;
    const list = day ? day.notes : out.intro;
    if (list.length && carries(list[list.length - 1], l)) list[list.length - 1] = join(list[list.length - 1], l); else list.push(l);
  }
  if (day) { out.notes = day.notes; day.notes = []; } // whatever follows the last day is for the whole plan
  return out;
}

export function parseMeals(text) {
  const out = { intro: [], parts: [] }; let part = null;
  for (const l of lines(text)) {
    const c = l.indexOf(':'), timeColon = /^\D*\d{1,2}:\d{2}/.test(l) ? l.indexOf(':', c + 1) : c; // "Lunch 1:00 pm: rice"
    const head = timeColon > 0 ? l.slice(0, timeColon) : l, rest = timeColon > 0 ? l.slice(timeColon + 1).trim() : '';
    if (MEAL.test(l) && head.length <= 45 && (timeColon > 0 || c > 0 || head.replace(/\(.*?\)/g, '').trim().split(/\s+/).length <= 3)) {
      part = { name: head, items: rest ? [rest] : [] }; out.parts.push(part); continue;
    }
    const list = part ? part.items : out.intro;
    if (list.length && carries(list[list.length - 1], l)) list[list.length - 1] = join(list[list.length - 1], l); else list.push(l);
  }
  return out;
}
