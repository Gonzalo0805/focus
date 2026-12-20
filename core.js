/* FOCUS · núcleo sin pantalla: fechas, trabajo, gym, plan de estudio, hábitos y calendario (.ics).
   Se carga antes que app.js y se prueba con `node --test` (tests/core.test.js). */
'use strict';

/* ---------- fechas ---------- */
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let NOW = () => new Date();
function setNow(fn){ NOW = fn; }
const todayStr = () => dstr(NOW());
const nowMin = () => { const d = NOW(); return d.getHours() * 60 + d.getMinutes(); };
function addDays(ds, n){ const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n); return dstr(d); }
function dayDiff(a, b){ return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
const weekday = ds => (new Date(ds + 'T12:00:00').getDay() + 6) % 7;     // 0 = lunes … 6 = domingo
const weekStart = ds => addDays(ds, -weekday(ds));                        // lunes de esa semana
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && dstr(new Date(v + 'T12:00:00')) === v;
const isTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const toMin = t => isTime(t) ? +t.slice(0, 2) * 60 + +t.slice(3) : null;
function daysIn(ym){ const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); }
function shiftYm(ym, n){ const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; }
// días que faltan para una fecha (0 = hoy, 1 = mañana, negativo = ya pasó)
const daysUntil = ds => dayDiff(todayStr(), ds);

/* ---------- trabajo ---------- */
// Vacaciones y festivos: [{id, kind:'vac'|'fest', from, to?, name}]
function offOn(off, ds){ return (off || []).find(o => o && ds >= o.from && ds <= (o.to || o.from)) || null; }
// ¿Qué es ese día? 'office' | 'remote' | 'off' (libre puntual) | 'vac' | 'fest' | null (no se trabaja)
function workStatus(work, overrides, ds, off){
  if (overrides && overrides[ds]) return overrides[ds];
  const wd = weekday(ds);
  if (!work || !(work.days || []).includes(wd)) return null;
  const o = offOn(off, ds); if (o) return o.kind === 'fest' ? 'fest' : 'vac';
  return (work.remote || []).includes(wd) ? 'remote' : 'office';
}
// Al tocar un día se va rotando; el primero de la lista es lo que sería sin tocarlo
function nextWork(cur, base){
  const seq = base === 'vac' || base === 'fest' ? [base, 'office', 'remote'] : base ? ['office', 'remote', 'off'] : [null, 'office', 'remote'];
  const i = seq.indexOf(cur ?? null);
  return seq[(i + 1) % seq.length];
}
// ¿Día sin trabajo? (para estudiar más)
const isFreeDay = w => !w || w === 'off' || w === 'vac' || w === 'fest';

/* ---------- eventos ---------- */
// Eventos que caen en un día (los semanales se repiten el mismo día de la semana desde su fecha)
function occursOn(ev, ds){
  if (ev.date === ds) return true;
  if (ev.repeat === 'weekly' && ds > ev.date && (!ev.until || ds <= ev.until)) return weekday(ds) === weekday(ev.date) && !(ev.skip || []).includes(ds);
  return false;
}
function eventsOn(events, ds){
  return (events || []).filter(e => occursOn(e, ds)).sort((a, b) => (a.allDay ? -1 : toMin(a.start) ?? 9999) - (b.allDay ? -1 : toMin(b.start) ?? 9999));
}

/* ---------- gym ---------- */
// Rotación del gym por orden: cada entreno es el siguiente del anterior (o el que se eligió a mano, si tiene `rot`).
// Así, si marcas un entreno olvidado de ayer, los siguientes se recolocan solos.
function gymOrder(log){
  return (log || []).filter(x => x.type === 'gym').slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.ts || 0) - (b.ts || 0));
}
function rotationOf(log, rotLen, entry){
  if (!rotLen) return 0; let prev = -1;
  for (const x of gymOrder(log)){ const r = Number.isInteger(x.rot) ? x.rot % rotLen : (prev + 1) % rotLen; if (x === entry) return r; prev = r; }
  return 0;
}
// Qué toca un día: el siguiente al último entreno anterior a ese día
function nextRotation(log, rotLen, beforeDate){
  if (!rotLen) return 0; let prev = -1;
  for (const x of gymOrder(log)){ if (beforeDate && x.date >= beforeDate) break; prev = Number.isInteger(x.rot) ? x.rot % rotLen : (prev + 1) % rotLen; }
  return (prev + 1) % rotLen;
}
function weekCounts(log, ds){
  const s = weekStart(ds), e = addDays(s, 6), out = {gym:0, run:0, padel:0};
  for (const x of log || []) if (x.date >= s && x.date <= e && x.type in out) out[x.type]++;
  return out;
}

/* ---------- hábitos ---------- */
// ¿cumplido ese día? check: 1 · count: llega a la meta · amount: llega a la meta (y no pasa del máximo, si hay)
function habitDone(h, v){
  if (v == null || v === '') return false;
  if (h.type === 'check') return !!v;
  return +v >= (h.goal || 1) && (!h.max || +v <= h.max);
}
// racha: días seguidos cumplidos hasta hoy (hoy cuenta si ya está cumplido; si no, desde ayer)
function streak(h, log, today){
  let d = today, n = 0;
  if (!habitDone(h, (log[d] || {})[h.id])) d = addDays(d, -1);
  while (habitDone(h, (log[d] || {})[h.id])){ n++; d = addDays(d, -1); if (n > 3650) break; }
  return n;
}

/* ---------- plan de estudio ----------
   Reparte los temas pendientes de cada examen entre hoy y el día antes del examen.
   - Bloques por día: días de trabajo `weekday`, días libres `weekend` (fin de semana, vacaciones, festivos; `free(ds)` dice cuáles).
   - El día antes de cada examen se reserva un bloque de repaso de ese examen.
   - Cada bloque va al examen más "apretado": el que más temas tiene por bloque disponible hasta su fecha. */
function studyPlan(exams, opts){
  const o = Object.assign({today: todayStr(), weekday: 2, weekend: 3, lead: 21, pace: true}, opts || {});
  const cap = ds => ((o.free ? o.free(ds) : weekday(ds) >= 5) ? o.weekend : o.weekday);
  const list = (exams || []).filter(x => x.kind !== 'entrega' || (x.topics || []).length).filter(x => isDate(x.date) && x.date > o.today)
    .map(x => ({id: x.id, date: x.date, start: addDays(x.date, -o.lead), left: (x.topics || []).filter(t => !t.done).map(t => t.id), review: x.review !== false && (x.topics || []).length > 0}))
    .sort((a, b) => a.date < b.date ? -1 : 1);
  const days = {}, end = list.length ? addDays(list[list.length - 1].date, -1) : o.today;
  const free = {};
  for (let d = o.today; d <= end; d = addDays(d, 1)){ free[d] = cap(d); days[d] = []; }
  // repaso el día antes (si es hoy o después)
  for (const x of list){ const r = addDays(x.date, -1); if (x.review && r >= o.today && free[r] > 0){ days[r].push({exam: x.id, review: true}); free[r]--; } }
  const slotsFrom = (x, d) => { let s = 0; for (let k = d; k < x.date; k = addDays(k, 1)) if (k >= x.start) s += free[k] || 0; return s; };
  // ritmo regular: cada día se estudia lo justo para llegar a tiempo a todos los exámenes, sin adelantarlo todo
  const daysWith = (d, until) => { let n = 0; for (let k = d; k < until; k = addDays(k, 1)) if ((free[k] || 0) > 0) n++; return n; };
  // `owed` acumula el ritmo necesario (temas por día); cuando llega a 1, toca un bloque. Así los temas quedan espaciados.
  let owed = 1 - 1e-9;
  for (let d = o.today; d <= end; d = addDays(d, 1)){
    let rate = 0;
    for (const x of list){
      if (d >= x.date) continue;
      const need = list.filter(y => y.date <= x.date && d < y.date && d >= y.start).reduce((a, y) => a + y.left.length, 0);
      rate = Math.max(rate, need / Math.max(1, daysWith(d, x.date)));
    }
    if ((free[d] || 0) > 0) owed += rate;
    const quota = o.pace ? Math.floor(owed + 1e-9) : Infinity;
    let used = 0;
    while (free[d] > 0 && used < quota){ used++; owed--;
      let best = null, bestScore = -1;
      for (const x of list){
        if (!x.left.length || d >= x.date || d < x.start) continue;
        const sc = x.left.length / Math.max(1, slotsFrom(x, d));
        if (sc > bestScore || (sc === bestScore && x.date < best.date)){ best = x; bestScore = sc; }
      }
      if (!best) break;
      days[d].push({exam: best.id, topic: best.left.shift()}); free[d]--;
    }
  }
  const missing = {}; for (const x of list) if (x.left.length) missing[x.id] = x.left.length;
  // si con ritmo regular no da tiempo, se usan todos los bloques disponibles desde ya
  if (o.pace && Object.keys(missing).length) return studyPlan(exams, Object.assign({}, o, {pace: false}));
  for (const d of Object.keys(days)) if (!days[d].length) delete days[d];
  return {days, missing};
}


/* ---------- retos ----------
   Un reto dura `days` días desde `start`. `isDone(ds)` dice si ese día se cumplió.
   Medalla al terminar: oro (todos), plata (80 %), bronce (60 %). */
function challengeStats(ch, isDone, today){
  const end = addDays(ch.start, ch.days - 1);
  const status = today < ch.start ? 'upcoming' : today > end ? 'finished' : 'active';
  let done = 0, best = 0, run = 0;
  for (let i = 0; i < ch.days; i++){
    const d = addDays(ch.start, i); if (d > today) break;
    if (isDone(d)){ done++; run++; if (run > best) best = run; } else run = 0;
  }
  let streak = 0, d = today > end ? end : today;
  if (d >= ch.start && !isDone(d) && d === today) d = addDays(d, -1);
  while (d >= ch.start && isDone(d)){ streak++; d = addDays(d, -1); }
  const elapsed = status === 'upcoming' ? 0 : Math.min(ch.days, dayDiff(ch.start, today) + 1);
  const medalOf = n => n >= ch.days ? 'oro' : n >= Math.ceil(ch.days * 0.8) ? 'plata' : n >= Math.ceil(ch.days * 0.6) ? 'bronce' : null;
  const medal = done >= ch.days ? 'oro' : status === 'finished' ? medalOf(done) : null;
  // lo mejor que aún puede conseguir
  const reachable = status === 'finished' ? medal : medalOf(done + (ch.days - elapsed) + (status === 'active' && !isDone(today) ? 1 : 0));
  return {status, end, done, elapsed, streak, best, medal, reachable, left: Math.max(0, dayDiff(today, end))};
}

/* ---------- calendario del iPhone (.ics) ---------- */
const icsEsc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsDate = ds => ds.replace(/-/g, '');
const icsDT = (ds, t) => icsDate(ds) + 'T' + t.replace(':', '') + '00';
function icsFold(line){ const out = []; while (line.length > 74){ out.push(line.slice(0, 74)); line = ' ' + line.slice(74); } out.push(line); return out.join('\r\n'); }
// items: [{uid, title, date, start?, end?, place?, note?, alarms:[minutos antes]}]
function buildIcs(items, stamp){
  const st = stamp || (dstr(NOW()).replace(/-/g, '') + 'T000000Z');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FOCUS//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const it of items){
    L.push('BEGIN:VEVENT', 'UID:' + it.uid + '@focus', 'DTSTAMP:' + st, 'SUMMARY:' + icsEsc(it.title));
    if (isTime(it.start)){
      L.push('DTSTART:' + icsDT(it.date, it.start));
      const endT = isTime(it.end) && toMin(it.end) > toMin(it.start) ? it.end : (() => { const m = Math.min(toMin(it.start) + 60, 23 * 60 + 59); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); })();
      L.push('DTEND:' + icsDT(it.date, endT));
    } else {
      L.push('DTSTART;VALUE=DATE:' + icsDate(it.date), 'DTEND;VALUE=DATE:' + icsDate(addDays(it.date, 1)));
    }
    if (it.place) L.push('LOCATION:' + icsEsc(it.place));
    if (it.note) L.push('DESCRIPTION:' + icsEsc(it.note));
    for (const m of it.alarms || []) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(it.title), 'TRIGGER:-PT' + m + 'M', 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') module.exports = {pad, dstr, setNow, todayStr, addDays, dayDiff, weekday, weekStart, isDate, isTime, toMin, daysIn, shiftYm, daysUntil, offOn, workStatus, nextWork, isFreeDay, occursOn, eventsOn, gymOrder, rotationOf, nextRotation, weekCounts, habitDone, streak, studyPlan, challengeStats, buildIcs};
