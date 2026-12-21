(() => {
'use strict';
// La versión viene de index.html (app.js?v=…): al publicar solo hay que cambiarla allí y en version.json
const APP_VERSION = (document.currentScript && new URL(document.currentScript.src).searchParams.get('v')) || 'dev';
const KEY = 'focus-v1';

/* =================== utilidades =================== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const txt = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
const fmt = (ds, o) => { const s = new Intl.DateTimeFormat('es-ES', o).format(new Date(ds + 'T12:00:00')).replace(/\./g, ''); return s; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const dLong = ds => cap(fmt(ds, {weekday:'long', day:'numeric', month:'long'}));
const dShort = ds => fmt(ds, {weekday:'short', day:'numeric', month:'short'});
const dRel = ds => { const n = daysUntil(ds); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n === -1 ? 'Ayer' : cap(dShort(ds)); };
const ymLabel = ym => cap(new Intl.DateTimeFormat('es-ES', {month:'long', year:'numeric'}).format(new Date(ym + '-01T12:00:00')));
const hm = t => isTime(t) ? t.replace(/^0/, '') : '';
function vib(){ try { navigator.vibrate && navigator.vibrate(6); } catch(e){} }
function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function lsSet(k, v){ try { localStorage.setItem(k, v); return true; } catch(e){ return false; } }

const CATS = {
  carrera: {name:'Carrera', emoji:'🎓', c:'var(--s7)'},
  trabajo: {name:'Trabajo', emoji:'💼', c:'var(--s1)'},
  gym: {name:'Deporte', emoji:'🏋️', c:'var(--s3)'},
  personal: {name:'Personal', emoji:'✨', c:'var(--s5)'},
};
const STUDY_C = 'var(--s4)';
const WD = ['L','M','X','J','V','S','D'];
const WORK_TXT = {office:'Oficina', remote:'Teletrabajo', off:'Libre', vac:'Vacaciones', fest:'Festivo'};
const WORK_EMO = {office:'🏢', remote:'🏠', off:'☕', vac:'🌴', fest:'🎉'};
const MEDAL = {oro:'🥇', plata:'🥈', bronce:'🥉'};
const MEDAL_TXT = {oro:'Oro', plata:'Plata', bronce:'Bronce'};
const GYM_TXT = {gym:'Gym', run:'Running / cardio', padel:'Pádel'};
const GYM_EMO = {gym:'🏋️', run:'🏃', padel:'🎾'};
const IC = {
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  prev:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  next:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  chev:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
};

/* =================== datos =================== */
function defaults(){
  return {
    v:1,
    settings:{
      name:'Gonzalo',
      work:{days:[0,1,2,3,4], start:'08:30', end:'14:30', remote:[0,2,4]},
      gym:{rotation:[
        {id:'r1', name:'Día 1', focus:'Pecho, hombro y tríceps'},
        {id:'r2', name:'Día 2', focus:'Espalda y bíceps'},
        {id:'r3', name:'Día 3', focus:'Pierna'},
        {id:'r4', name:'Día 4', focus:'Pecho, hombro y tríceps'},
        {id:'r5', name:'Día 5', focus:'Espalda y bíceps'},
      ], goalGym:5, goalCardio:2},
      study:{weekday:2, weekend:3, lead:21},
      habits:[
        {id:'agua', name:'Agua', emoji:'💧', type:'count', goal:8, unit:'vasos', hint:'8 vasos ≈ 2 L'},
        {id:'sueno', name:'Sueño', emoji:'😴', type:'amount', goal:7, unit:'h', step:0.5, hint:'Entre 7 y 8 h'},
      ],
    },
    exams:[
      {id:'e1', subject:'Liderazgo y gestión de equipos', kind:'examen', date:'2027-01-11', time:'15:00', topics:[]},
      {id:'e2', subject:'Mantenimiento y evolución del software', kind:'examen', date:'2027-01-12', topics:[]},
      {id:'e3', subject:'Desarrollo de aplicaciones móviles', kind:'examen', date:'2027-01-13', topics:[]},
      {id:'e4', subject:'Metodologías ágiles', kind:'examen', date:'2027-01-14', topics:[]},
    ],
    events:[], work:{}, gym:[], hlog:{},
    off: defaultOff(), challenges:[], reviews:{},
  };
}
// festivos nacionales que caen en días de trabajo estos meses (los demás se añaden en Ajustes)
function defaultOff(){
  return [
    {id:'f1', kind:'fest', from:'2026-12-25', name:'Navidad'},
    {id:'f2', kind:'fest', from:'2027-01-01', name:'Año Nuevo'},
    {id:'f3', kind:'fest', from:'2027-01-06', name:'Reyes'},
  ];
}
const num = (v, d = 0) => typeof v === 'number' && isFinite(v) ? v : d;
// Normaliza (y sanea) los datos: sirve al cargar y al restaurar una copia
function norm(j){
  const d = defaults(); if (!j || typeof j !== 'object') return d;
  const s = j.settings || {}, w = s.work || {}, g = s.gym || {}, st = s.study || {};
  const wdList = a => Array.isArray(a) ? [...new Set(a.filter(x => Number.isInteger(x) && x >= 0 && x <= 6))].sort() : null;
  const out = {
    v:1,
    settings:{
      name: txt(s.name, 30) || d.settings.name,
      work:{days: wdList(w.days) || d.settings.work.days, start: isTime(w.start) ? w.start : d.settings.work.start, end: isTime(w.end) ? w.end : d.settings.work.end, remote: wdList(w.remote) || d.settings.work.remote},
      gym:{rotation: (Array.isArray(g.rotation) && g.rotation.length ? g.rotation : d.settings.gym.rotation).filter(r => r && typeof r === 'object').slice(0, 14).map((r, i) => ({id: txt(r.id, 20) || 'r' + uid(), name: txt(r.name, 20) || 'Día ' + (i + 1), focus: txt(r.focus, 60)})),
        goalGym: Math.min(7, Math.max(0, Math.round(num(g.goalGym, 5)))), goalCardio: Math.min(7, Math.max(0, Math.round(num(g.goalCardio, 2))))},
      study:{weekday: Math.min(6, Math.max(0, Math.round(num(st.weekday, 2)))), weekend: Math.min(8, Math.max(0, Math.round(num(st.weekend, 3)))), lead: Math.min(90, Math.max(3, Math.round(num(st.lead, 21))))},
      habits: (Array.isArray(s.habits) ? s.habits : d.settings.habits).filter(h => h && typeof h === 'object').slice(0, 30).map(h => ({
        id: txt(h.id, 30) || 'h' + uid(), name: txt(h.name, 24) || 'Hábito', emoji: txt(h.emoji, 16) || '⭐', type: ['check','count','amount'].includes(h.type) ? h.type : 'check',
        goal: Math.max(0, num(h.goal, 1)), unit: txt(h.unit, 12), step: Math.max(0.1, num(h.step, 1)), hint: txt(h.hint, 40)})),
    },
    exams: (Array.isArray(j.exams) ? j.exams : d.exams).filter(x => x && isDate(x.date)).slice(0, 200).map(x => ({
      id: txt(x.id, 30) || uid(), subject: txt(x.subject, 60) || 'Asignatura', kind: x.kind === 'entrega' ? 'entrega' : 'examen', date: x.date,
      time: isTime(x.time) ? x.time : undefined, place: txt(x.place, 60) || undefined,
      topics: (Array.isArray(x.topics) ? x.topics : []).filter(t => t && typeof t === 'object').slice(0, 80).map(t => ({id: txt(t.id, 30) || uid(), name: txt(t.name, 80) || 'Tema', done: !!t.done, doneAt: t.done && isDate(t.doneAt) ? t.doneAt : undefined})),
      grade: typeof x.grade === 'number' && isFinite(x.grade) ? Math.min(10, Math.max(0, x.grade)) : undefined, review: x.review === false ? false : undefined, done: isDate(x.done) ? x.done : undefined})),
    events: (Array.isArray(j.events) ? j.events : []).filter(e => e && isDate(e.date)).slice(0, 3000).map(e => ({
      id: txt(e.id, 30) || uid(), title: txt(e.title, 80) || 'Evento', cat: e.cat in CATS ? e.cat : 'personal', date: e.date,
      allDay: !isTime(e.start), start: isTime(e.start) ? e.start : undefined, end: isTime(e.end) ? e.end : undefined,
      repeat: e.repeat === 'weekly' ? 'weekly' : undefined, until: isDate(e.until) ? e.until : undefined, skip: Array.isArray(e.skip) ? e.skip.filter(isDate) : undefined,
      place: txt(e.place, 60) || undefined, note: txt(e.note, 200) || undefined, done: Array.isArray(e.done) ? e.done.filter(isDate) : undefined})),
    work: {}, gym: [], hlog: {},
    off: (Array.isArray(j.off) ? j.off : d.off).filter(o => o && isDate(o.from)).slice(0, 200).map(o => ({
      id: txt(o.id, 30) || uid(), kind: o.kind === 'fest' ? 'fest' : 'vac', from: o.from, to: isDate(o.to) && o.to > o.from ? o.to : undefined, name: txt(o.name, 40) || undefined})),
    challenges: (Array.isArray(j.challenges) ? j.challenges : []).filter(c => c && isDate(c.start)).slice(0, 100).map(c => ({
      id: txt(c.id, 30) || uid(), name: txt(c.name, 40) || 'Reto', emoji: txt(c.emoji, 16) || '🏆', days: Math.min(60, Math.max(3, Math.round(num(c.days, 30)))), start: c.start,
      link: txt(c.link, 30) || undefined, log: Array.isArray(c.log) ? [...new Set(c.log.filter(isDate))].slice(0, 400) : []})),
    reviews: {},
  };
  if (j.reviews && typeof j.reviews === 'object') for (const [k, v] of Object.entries(j.reviews)) if (isDate(k) && v && typeof v === 'object') out.reviews[k] = {note: txt(v.note, 300) || undefined, seen: !!v.seen};
  if (j.work && typeof j.work === 'object') for (const [k, v] of Object.entries(j.work)) if (isDate(k) && ['office','remote','off','vac','fest'].includes(v)) out.work[k] = v;
  if (Array.isArray(j.gym)) out.gym = j.gym.filter(x => x && isDate(x.date) && x.type in GYM_TXT).slice(-3000).map(x => ({id: txt(x.id, 30) || uid(), date: x.date, type: x.type, rot: Number.isInteger(x.rot) ? x.rot : undefined, ts: num(x.ts)}));
  if (j.hlog && typeof j.hlog === 'object') for (const [k, v] of Object.entries(j.hlog)) if (isDate(k) && v && typeof v === 'object'){
    const o = {}; for (const [h, x] of Object.entries(v)) if (typeof x === 'number' && isFinite(x)) o[txt(h, 30)] = Math.min(10000, Math.max(0, x)); out.hlog[k] = o;
  }
  return out;
}
let D = (() => { try { const r = lsGet(KEY); return r ? norm(JSON.parse(r)) : defaults(); } catch(e){ return defaults(); } })();
function save(){
  if (!lsSet(KEY, JSON.stringify(D))) toast('No se ha podido guardar: el móvil no tiene espacio');
}
const S = {tab:'hoy', calMode:'week', ref: todayStr(), sel: todayStr()};
const st = () => D.settings;
const examById = id => D.exams.find(x => x.id === id);
const habitById = id => st().habits.find(h => h.id === id);
const pending = () => D.exams.filter(x => !x.done);
const plan = () => studyPlan(pending(), {today: todayStr(), weekday: st().study.weekday, weekend: st().study.weekend, lead: st().study.lead, free: ds => isFreeDay(wstat(ds))});
const topicName = (x, tid) => ((x.topics || []).find(t => t.id === tid) || {}).name || 'Tema';
const wstat = ds => workStatus(st().work, D.work, ds, D.off);
const wbase = ds => workStatus(st().work, {}, ds, D.off);
const offName = ds => { const o = offOn(D.off, ds); return o ? (o.name || (o.kind === 'fest' ? 'Festivo' : 'Vacaciones')) : ''; };
const wLabel = (w, ds) => (w === 'vac' || w === 'fest') && offName(ds) && offName(ds) !== WORK_TXT[w] ? `${WORK_TXT[w]} · ${offName(ds)}` : WORK_TXT[w];
const upcoming = () => pending().filter(x => daysUntil(x.date) >= 0).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || '99') < (b.time || '99') ? -1 : 1);

/* =================== agenda de un día =================== */
// Todo lo que hay un día, ordenado: trabajo, exámenes/entregas y eventos
function dayItems(ds){
  const out = [], w = wstat(ds), W = st().work;
  if (w === 'office' || w === 'remote') out.push({k:'work', time: W.start, end: W.end, title: w === 'office' ? 'Trabajo en la oficina' : 'Teletrabajo', cat:'trabajo', emoji: WORK_EMO[w]});
  for (const x of D.exams) if (x.date === ds && !x.done) out.push({k:'exam', id:x.id, time:x.time, title:(x.kind === 'entrega' ? 'Entrega: ' : 'Examen: ') + x.subject, cat:'carrera', emoji: x.kind === 'entrega' ? '📤' : '📝', place:x.place});
  for (const e of eventsOn(D.events, ds)) out.push({k:'event', id:e.id, time:e.start, end:e.end, title:e.title, cat:e.cat, emoji:CATS[e.cat].emoji, place:e.place, done:(e.done || []).includes(ds), repeat:e.repeat});
  return out.sort((a, b) => (toMin(a.time) ?? -1) - (toMin(b.time) ?? -1));
}
function itemRow(it, ds){
  const time = it.time ? `${hm(it.time)}${it.end ? '–' + hm(it.end) : ''}` : 'Todo el día';
  const act = it.k === 'event' ? `data-act="editev" data-id="${esc(it.id)}" data-date="${ds}"` : it.k === 'exam' ? `data-act="editexam" data-id="${esc(it.id)}"` : `data-act="worktoggle" data-date="${ds}"`;
  return `<button class="ag ${it.done ? 'done' : ''}" ${act} style="--c:${CATS[it.cat].c}"><span class="agt">${esc(time)}</span><i></i><span class="agm"><b>${esc(it.emoji)} ${esc(it.title)}</b>${it.place ? `<small>📍 ${esc(it.place)}</small>` : ''}${it.repeat ? '<small>↻ Cada semana</small>' : ''}${it.k === 'work' ? '<small>Toca para cambiar oficina / teletrabajo / libre</small>' : ''}</span></button>`;
}

/* =================== vistas =================== */
function render(){
  const v = $('#view');
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === S.tab));
  const T = {hoy:'Hoy', cal:'Calendario', est:'Estudios', hab:'Hábitos'};
  $('#ttl').textContent = T[S.tab];
  $('#sub').textContent = S.tab === 'hoy' ? dLong(todayStr()) : '';
  v.innerHTML = S.tab === 'hoy' ? viewHoy() : S.tab === 'cal' ? viewCal() : S.tab === 'est' ? viewEst() : viewHab();
}
function greet(){ const h = NOW().getHours(); return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'; }

/* ---- Hoy ---- */
function examHero(){
  const up = upcoming();
  if (!up.length) return `<section class="card hero"><div class="lbl">${greet()}, ${esc(st().name)}</div><div class="hbig sm">Sin exámenes a la vista</div><p class="hsub">Cuando tengas fechas, añádelas en Estudios y aquí verás la cuenta atrás.</p></section>`;
  const x = up[0], n = daysUntil(x.date), tt = x.topics || [], done = tt.filter(t => t.done).length;
  const big = n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n;
  const rest = up.slice(1, 4);
  return `<section class="card hero" data-act="editexam" data-id="${esc(x.id)}">
    <div class="lbl">${greet()}, ${esc(st().name)} · ${x.kind === 'entrega' ? 'próxima entrega' : 'próximo examen'}</div>
    <div class="cd"><span class="hbig">${big}</span>${typeof big === 'number' ? '<span class="cdu">días</span>' : ''}</div>
    <div class="hsubj">${esc(x.subject)}</div>
    <p class="hsub">${esc(cap(fmt(x.date, {weekday:'long', day:'numeric', month:'long'})))}${x.time ? ' · ' + hm(x.time) : ''}${x.place ? ' · ' + esc(x.place) : ''}</p>
    ${tt.length ? `<div class="pace"><i style="width:${Math.round(done / tt.length * 100)}%"></i></div><div class="pace-l"><span>${done} de ${tt.length} temas estudiados</span><span>${Math.round(done / tt.length * 100)} %</span></div>` : `<div class="pchip">Añade los temas para tener tu plan de estudio ›</div>`}
    ${rest.length ? `<div class="nexts">${rest.map(r => `<span><b>${daysUntil(r.date) === 1 ? 'mañana' : daysUntil(r.date) + ' d'}</b> ${esc(r.subject)}</span>`).join('')}</div>` : ''}
  </section>`;
}
function studyCard(ds, full){
  const p = plan(), items = p.days[ds] || [];
  if (!items.length){
    if (!full) return '';
    return '';
  }
  const rows = items.map(it => {
    const x = examById(it.exam); if (!x) return '';
    if (it.review) return `<div class="chk on-rev" style="--c:${STUDY_C}"><span class="box rev">↻</span><span class="mid"><b>Repaso general</b><small>${esc(x.subject)} · ${x.kind === 'entrega' ? 'entrega' : 'examen'} ${dRel(x.date).toLowerCase()}</small></span></div>`;
    return `<button class="chk" data-act="topic" data-ex="${esc(x.id)}" data-id="${esc(it.topic)}"><span class="box"></span><span class="mid"><b>${esc(topicName(x, it.topic))}</b><small>${esc(x.subject)}</small></span></button>`;
  }).join('');
  return `<section class="card"><div class="ch"><h3>📚 Estudio ${ds === todayStr() ? 'de hoy' : dRel(ds).toLowerCase()}</h3><span class="sub">${items.length} bloque${items.length === 1 ? '' : 's'}</span></div>${rows}<p class="hint">Marca cada tema al estudiarlo. Lo que no hagas hoy pasa solo a los próximos días.</p></section>`;
}
function gymCard(compact){
  const g = st().gym, rot = g.rotation, today = todayStr(), log = D.gym;
  const doneToday = log.filter(x => x.date === today);
  const ni = nextRotation(log, rot.length, today), nx = rot[ni] || {name:'', focus:''};
  const wc = weekCounts(log, today);
  const gymDone = doneToday.find(x => x.type === 'gym'), r0 = gymDone && rot[rotationOf(log, rot.length, gymDone)];
  const bar = (v, goal) => `<div class="bar"><i style="width:${goal ? Math.min(100, v / goal * 100) : 0}%;--c:var(--s3)"></i></div>`;
  return `<section class="card">
    <div class="ch"><h3>🏋️ Deporte</h3><span class="sub">Semana: ${wc.gym}/${g.goalGym} gym · ${wc.run}/${g.goalCardio} cardio${wc.padel ? ` · ${wc.padel} pádel` : ''}</span></div>
    ${gymDone ? `<div class="gnow done"><span class="gi">✓</span><div><small>Hoy has entrenado</small><b>${esc(r0 ? r0.name : 'Gym')}${r0 && r0.focus ? ' · ' + esc(r0.focus) : ''}</b></div><button class="link" data-act="gymundo" data-id="${esc(gymDone.id)}">Deshacer</button></div>`
      : `<div class="gnow"><span class="gi">${esc(nx.name.replace(/\D/g, '') || '•')}</span><div><small>Hoy toca</small><b>${esc(nx.name)}${nx.focus ? ' · ' + esc(nx.focus) : ''}</b></div></div>`}
    <div class="gweek"><div><span>Gym</span>${bar(wc.gym, g.goalGym)}<b>${wc.gym}/${g.goalGym}</b></div><div><span>Cardio</span>${bar(wc.run, g.goalCardio)}<b>${wc.run}/${g.goalCardio}</b></div>${wc.padel ? `<div><span>Pádel</span>${bar(wc.padel, wc.padel)}<b>${wc.padel}</b></div>` : ''}</div>
    ${compact ? '<p class="hint">Márcalo como hecho en “Tu día”.</p>' : `<div class="sec-t" style="margin:14px 0 2px">Hoy</div>${sportTasks(today)}`}
  </section>`;
}
// Deporte como tareas del día: gym (con lo que toca de la rotación), running y pádel. Hoy y días pasados.
function sportTasks(ds){
  if (ds > todayStr()) return '';
  const rot = st().gym.rotation, l = D.gym.filter(x => x.date === ds), g = l.find(x => x.type === 'gym');
  const r = g ? rot[rotationOf(D.gym, rot.length, g)] : rot[nextRotation(D.gym, rot.length, ds)];
  const row = (t, title, sub, done) => `<button class="chk ${done ? 'on' : ''}" data-act="sport" data-t="${t}" data-date="${ds}"><span class="box">${done ? IC.check : ''}</span><span class="mid"><b>${title}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
  return `<div class="stasks">${row('gym', `🏋️ Gym · ${esc(r ? r.name : '')}`, r && r.focus, !!g)}${row('run', '🏃 Running / cardio', '', l.some(x => x.type === 'run'))}${row('padel', '🎾 Pádel', '', l.some(x => x.type === 'padel'))}</div>`;
}
// versión corta para la vista de semana
function sportChips(ds){
  if (ds > todayStr()) return '';
  const l = D.gym.filter(x => x.date === ds);
  return `<div class="schips">${['gym','run','padel'].map(t => { const on = l.some(x => x.type === t); return `<button class="${on ? 'on' : ''}" data-act="sport" data-t="${t}" data-date="${ds}">${on ? '✓ ' : ''}${GYM_EMO[t]} ${t === 'run' ? 'Cardio' : GYM_TXT[t]}</button>`; }).join('')}</div>`;
}
function habitControl(h, ds){
  const v = (D.hlog[ds] || {})[h.id], ok = habitDone(h, v);
  if (h.type === 'check') return `<button class="hchk ${ok ? 'on' : ''}" data-act="hcheck" data-id="${esc(h.id)}" aria-label="Hecho">${ok ? IC.check : ''}</button>`;
  const val = v || 0, lab = h.type === 'count' ? `${val}<small>/${h.goal}</small>` : `${String(val).replace('.', ',')}<small> ${esc(h.unit)}</small>`;
  return `<div class="hstep ${ok ? 'on' : ''}"><button data-act="hstep" data-id="${esc(h.id)}" data-d="-1" aria-label="Menos">${IC.minus}</button><b class="tn">${lab}</b><button data-act="hstep" data-id="${esc(h.id)}" data-d="1" aria-label="Más">${IC.plus}</button></div>`;
}
function habitsCard(ds){
  const H = st().habits; if (!H.length) return '';
  const done = H.filter(h => habitDone(h, (D.hlog[ds] || {})[h.id])).length;
  return `<section class="card"><div class="ch"><h3>✅ Hábitos</h3><span class="sub">${done} de ${H.length} hoy</span></div>
    ${H.map(h => `<div class="hrow"><span class="tile" style="background:var(--card2)">${esc(h.emoji)}</span><span class="mid"><b>${esc(h.name)}</b><small>${h.hint ? esc(h.hint) : h.type === 'count' ? `${h.goal} ${esc(h.unit)}` : h.type === 'amount' ? `Meta: ${String(h.goal).replace('.', ',')} ${esc(h.unit)}` : 'Cada día'}</small></span>${habitControl(h, ds)}</div>`).join('')}</section>`;
}
function agendaCard(ds, title){
  const items = dayItems(ds), sp = sportTasks(ds);
  return `<section class="card"><div class="ch"><h3>${title}</h3><button class="link" data-act="newev" data-date="${ds}">+ Añadir</button></div>
    ${items.length ? items.map(it => itemRow(it, ds)).join('') : `<p class="hint" style="margin:0">${sp ? 'Sin eventos.' : 'No tienes nada apuntado.'}</p>`}
    ${sp ? `<div class="sec-t" style="margin:14px 0 2px">Deporte</div>${sp}` : ''}</section>`;
}
function viewHoy(){
  const t = todayStr(), w = wstat(t);
  let h = examHero();
  if (w) h += `<button class="wchip" data-act="worktoggle" data-date="${t}"><span>${WORK_EMO[w]}</span><b>${esc(wLabel(w, t))}${w === 'office' || w === 'remote' ? ` · ${hm(st().work.start)}–${hm(st().work.end)}` : ''}</b><small>Cambiar</small></button>`;
  h += reviewPrompt();
  const goal = (D.reviews[addDays(weekStart(t), -7)] || {}).note;
  if (goal) h += `<div class="wgoal"><span>🎯</span><span class="mid"><small>Tu propósito esta semana</small><b>${esc(goal)}</b></span></div>`;
  h += agendaCard(t, '📅 Tu día');
  h += studyCard(t);
  h += gymCard(true);
  h += habitsCard(t);
  h += challengesCard(t);
  // próximos 7 días
  const rows = [];
  for (let i = 1; i <= 7; i++){
    const d = addDays(t, i), its = dayItems(d).filter(x => x.k !== 'work');
    if (its.length) rows.push(`<div class="nd"><div class="ndh">${esc(dRel(d))}</div>${its.map(it => itemRow(it, d)).join('')}</div>`);
  }
  if (rows.length) h += `<section class="card"><div class="ch"><h3>🔜 Próximos 7 días</h3></div>${rows.join('')}</section>`;
  return h;
}

/* ---- Calendario ---- */
function calHead(){
  const isW = S.calMode === 'week', ws = weekStart(S.ref);
  const lab = isW ? (() => { const e = addDays(ws, 6); return ws.slice(0, 7) === e.slice(0, 7) ? `${+ws.slice(8)}–${+e.slice(8)} ${fmt(e, {month:'short'})}` : `${fmt(ws, {day:'numeric', month:'short'})} – ${fmt(e, {day:'numeric', month:'short'})}`; })() : ymLabel(S.ref.slice(0, 7));
  const showToday = isW ? ws !== weekStart(todayStr()) : S.ref.slice(0, 7) !== todayStr().slice(0, 7);
  return `<div class="seg" style="margin-bottom:10px"><button class="${isW ? 'on' : ''}" data-act="calmode" data-m="week">Semana</button><button class="${isW ? '' : 'on'}" data-act="calmode" data-m="month">Mes</button></div>
    <div class="calnav"><div class="mpill"><button data-act="calmove" data-d="-1" aria-label="Anterior">${IC.prev}</button><span class="mlab">${esc(lab)}</span><button data-act="calmove" data-d="1" aria-label="Siguiente">${IC.next}</button></div>${showToday ? '<button class="today" data-act="caltoday">Hoy</button>' : ''}</div>`;
}
function viewCal(){
  let h = calHead();
  const p = plan();
  if (S.calMode === 'week'){
    const ws = weekStart(S.ref);
    for (let i = 0; i < 7; i++){
      const d = addDays(ws, i), its = dayItems(d), w = wstat(d), sp = (p.days[d] || []).length, isT = d === todayStr();
      h += `<section class="card wday ${isT ? 'tod' : ''} ${d < todayStr() ? 'past' : ''}"><div class="wdh"><b>${esc(cap(fmt(d, {weekday:'long'})))} <span>${+d.slice(8)}</span></b>
        ${w ? `<button class="wtag ${w}" data-act="worktoggle" data-date="${d}">${WORK_EMO[w]} ${esc(wLabel(w, d))}</button>` : ''}
        <button class="addd" data-act="newev" data-date="${d}" aria-label="Añadir">${IC.plus}</button></div>
        ${its.filter(x => x.k !== 'work').map(it => itemRow(it, d)).join('')}
        ${sp ? `<button class="ag" data-act="studyday" data-date="${d}" style="--c:${STUDY_C}"><span class="agt">Tarde</span><i></i><span class="agm"><b>📚 Estudio · ${sp} bloque${sp === 1 ? '' : 's'}</b><small>${esc([...new Set((p.days[d] || []).map(x => (examById(x.exam) || {}).subject))].join(', '))}</small></span></button>` : ''}
        ${!its.filter(x => x.k !== 'work').length && !sp && d > todayStr() ? '<p class="wempty">Libre</p>' : ''}${sportChips(d)}</section>`;
    }
    return h;
  }
  // mes
  const ym = S.ref.slice(0, 7), first = ym + '-01', n = daysIn(ym), off = weekday(first);
  let cells = '';
  for (let i = 0; i < off; i++) cells += '<span></span>';
  for (let k = 1; k <= n; k++){
    const d = `${ym}-${pad(k)}`, its = dayItems(d), dots = [...new Set(its.filter(x => x.k !== 'work').map(x => x.k === 'exam' ? 'exam' : x.cat))].slice(0, 3);
    const hasStudy = (p.days[d] || []).length;
    const ow = offOn(D.off, d);
    cells += `<button class="mday ${d === todayStr() ? 'tod' : ''} ${d === S.sel ? 'on' : ''} ${its.some(x => x.k === 'exam') ? 'ex' : ''} ${ow ? 'o-' + ow.kind : ''}" data-act="selday" data-date="${d}"><b>${k}</b><span>${dots.map(c => `<i style="background:${c === 'exam' ? 'var(--bad)' : CATS[c].c}"></i>`).join('')}${hasStudy ? `<i style="background:${STUDY_C}"></i>` : ''}</span></button>`;
  }
  h += `<section class="card"><div class="mhead">${WD.map(x => `<span>${x}</span>`).join('')}</div><div class="mcal">${cells}</div>
    <div class="legend" style="margin:12px 0 0">${Object.values(CATS).map(c => `<span><i style="background:${c.c}"></i>${c.name}</span>`).join('')}<span><i style="background:var(--bad)"></i>Examen</span><span><i style="background:${STUDY_C}"></i>Estudio</span><span><i class="sq vac"></i>Vacaciones</span><span><i class="sq fest"></i>Festivo</span></div></section>`;
  if (S.sel.slice(0, 7) === ym){
    if (offOn(D.off, S.sel)) h += `<button class="wchip" data-act="editoff" data-id="${esc(offOn(D.off, S.sel).id)}"><span>${WORK_EMO[offOn(D.off, S.sel).kind]}</span><b>${esc(offName(S.sel))}</b><small>Editar</small></button>`;
    h += agendaCard(S.sel, '📅 ' + esc(dRel(S.sel)) + (daysUntil(S.sel) > 1 || daysUntil(S.sel) < -1 ? '' : ' · ' + esc(fmt(S.sel, {day:'numeric', month:'short'}))));
    h += studyCard(S.sel);
  }
  return h;
}

/* ---- Estudios ---- */
function examCard(x){
  const n = daysUntil(x.date), tt = x.topics || [], done = tt.filter(t => t.done).length, pctv = tt.length ? Math.round(done / tt.length * 100) : 0;
  return `<div class="exam" role="button" data-act="editexam" data-id="${esc(x.id)}">
    <div class="exl"><b class="tn">${n === 0 ? 'Hoy' : n === 1 ? '1' : n}</b><small>${n === 0 ? '' : n === 1 ? 'día' : 'días'}</small></div>
    <div class="exm"><span class="kind">${x.kind === 'entrega' ? '📤 Entrega' : '📝 Examen'}</span><b>${esc(x.subject)}</b><small>${esc(cap(dShort(x.date)))}${x.time ? ' · ' + hm(x.time) : ''}${x.place ? ' · ' + esc(x.place) : ''}</small>
      ${tt.length ? `<div class="bar" style="margin-top:8px"><i style="width:${pctv}%;--c:${STUDY_C}"></i></div><small>${done}/${tt.length} temas</small>` : '<small class="warnt">Sin temas: añádelos para el plan de estudio</small>'}</div>
    <button class="exdone" data-act="exdone" data-id="${esc(x.id)}" aria-label="Marcar como ${doneTxt(x).toLowerCase()}">${IC.check}</button></div>`;
}
function viewEst(){
  const up = upcoming(), past = D.exams.filter(x => x.done || daysUntil(x.date) < 0).sort((a, b) => (a.done || a.date) < (b.done || b.date) ? 1 : -1);
  let h = `<div class="rowb" style="margin-bottom:12px"><button class="btn" data-act="newexam" data-k="examen">+ Examen</button><button class="btn soft" data-act="newexam" data-k="entrega">+ Entrega</button></div>`;
  h += `<div class="sec-t" style="margin-top:4px">Próximos</div>`;
  h += up.length ? `<section class="card" style="padding:6px 14px">${up.map(examCard).join('')}</section>${up.length > 1 ? `<button class="btn soft block" data-act="icsall" style="margin:-4px 0 4px">📅 Añadir los ${up.length} al calendario del iPhone</button><p class="hint" style="margin:6px 2px 0">Con aviso el día antes y 2 horas antes de cada uno.</p>` : ''}` : '<div class="empty"><div class="e">🎉</div>No tienes exámenes ni entregas a la vista.</div>';
  // plan de estudio
  const p = plan(), t = todayStr(), days = Object.keys(p.days).sort();
  h += `<div class="sec-t">Plan de estudio</div><section class="card">`;
  if (!days.length) h += `<p class="hint" style="margin:0">Añade los temas de cada examen y la app los repartirá entre hoy y la fecha del examen, con un repaso el día antes.</p>`;
  else {
    h += days.slice(0, 10).map(d => `<button class="pday" data-act="studyday" data-date="${d}"><span class="pdl">${esc(dRel(d))}</span><span class="pdm">${p.days[d].map(it => { const x = examById(it.exam); return `<i style="--c:${STUDY_C}">${it.review ? '↻ Repaso ' : ''}${esc(it.review ? short(x.subject) : topicName(x, it.topic))}</i>`; }).join('')}</span></button>`).join('');
    if (days.length > 10) h += `<p class="hint">…y ${days.length - 10} días más.</p>`;
  }
  const miss = Object.entries(p.missing);
  if (miss.length) h += `<p class="hint" style="color:var(--bad)">⚠ No da tiempo a todo: ${miss.map(([id, k]) => `${k} tema${k === 1 ? '' : 's'} de ${esc(short((examById(id) || {}).subject || ''))}`).join(', ')}. Sube los bloques por día o empieza antes.</p>`;
  h += `<div class="g3" style="margin-top:14px"><label class="field">Bloques L–V<select data-study="weekday">${[0,1,2,3,4,5,6].map(v => `<option value="${v}" ${v === st().study.weekday ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="field">Bloques S–D<select data-study="weekend">${[0,1,2,3,4,5,6,7,8].map(v => `<option value="${v}" ${v === st().study.weekend ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="field">Días antes<select data-study="lead">${[7,10,14,21,28,35,45,60].map(v => `<option value="${v}" ${v === st().study.lead ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <p class="hint">Un bloque es un tema (o un repaso). Los días de trabajo estudias por la tarde; los fines de semana, vacaciones y festivos cuentan como S–D. “Días antes”: cuándo empieza el plan de cada examen.</p></section>`;
  // notas
  if (past.length){
    const g = past.filter(x => typeof x.grade === 'number');
    h += `<div class="sec-t">Completados y notas</div><section class="card">${past.map(x => `<div class="grow"><button class="gundo ${x.done ? 'on' : ''}" data-act="exdone" data-id="${esc(x.id)}" aria-label="${x.done ? 'Desmarcar' : 'Marcar como ' + doneTxt(x).toLowerCase()}">${x.done ? IC.check : ''}</button><button class="mid hname" data-act="editexam" data-id="${esc(x.id)}"><b>${esc(x.subject)}</b><small>${x.kind === 'entrega' ? '📤' : '📝'} ${x.done ? `${doneTxt(x)} ${esc(dRel(x.done).toLowerCase())}${x.done < x.date ? ` · era el ${esc(fmt(x.date, {day:'numeric', month:'short'}))}` : ''}` : `${esc(cap(dShort(x.date)))} · ${x.kind}`}</small></button><input class="inp gin" inputmode="decimal" data-grade="${esc(x.id)}" value="${typeof x.grade === 'number' ? String(x.grade).replace('.', ',') : ''}" placeholder="Nota"></div>`).join('')}
      <p class="hint">Toca ✓ para desmarcar si te equivocaste: vuelve a Próximos y al calendario.</p>
      ${g.length ? `<p class="hint">Media: <b>${(g.reduce((a, x) => a + x.grade, 0) / g.length).toFixed(2).replace('.', ',')}</b> (${g.length} asignatura${g.length === 1 ? '' : 's'})</p>` : ''}</section>`;
  }
  return h;
}
const doneTxt = x => x.kind === 'entrega' ? 'Entregada' : 'Hecho';
const short = s => String(s || '').length > 26 ? String(s).slice(0, 24).trim() + '…' : String(s || '');

/* ---- Hábitos ---- */
function viewHab(){
  const t = todayStr();
  let h = gymCard(false);
  // historial de deporte: últimas 2 semanas
  const ws = addDays(weekStart(t), -7);
  let cells = '';
  for (let i = 0; i < 14; i++){
    const d = addDays(ws, i), l = D.gym.filter(x => x.date === d);
    cells += `<span class="gc ${d === t ? 'tod' : ''} ${d > t ? 'fut' : ''}"><small>${WD[i % 7]}</small><b>${l.map(x => GYM_EMO[x.type]).join('') || '·'}</b></span>`;
  }
  const rot = st().gym.rotation, ni = nextRotation(D.gym, rot.length, addDays(t, 1));
  h = h.replace('</section>', `<div class="ghist">${cells}</div><div class="sec-t" style="margin:14px 0 6px">Tu rotación</div>${rot.map((r, i) => `<div class="rrow ${i === ni ? 'on' : ''}"><b>${esc(r.name)}</b><span>${esc(r.focus)}</span>${i === ni ? '<em>siguiente</em>' : ''}</div>`).join('')}<p class="hint">Pesos y series, en Symmetry. Cambia la rotación y las metas en Ajustes.</p></section>`);
  h += challengesSection(t);
  // hábitos con historial
  const H = st().habits;
  h += `<div class="sec-t">Hábitos</div>`;
  h += H.map(hb => {
    let dots = '';
    for (let i = 6; i >= 0; i--){ const d = addDays(t, -i), ok = habitDone(hb, (D.hlog[d] || {})[hb.id]); dots += `<span class="hd ${ok ? 'on' : ''} ${d === t ? 'tod' : ''}"><small>${WD[weekday(d)]}</small><i></i></span>`; }
    const sk = streak(hb, D.hlog, t);
    return `<section class="card"><div class="hrow" style="padding:0"><button class="tile" style="background:var(--card2);border:0" data-act="edithabit" data-id="${esc(hb.id)}">${esc(hb.emoji)}</button><button class="mid hname" data-act="edithabit" data-id="${esc(hb.id)}"><b>${esc(hb.name)}</b><small>${sk ? `🔥 ${sk} día${sk === 1 ? '' : 's'} seguido${sk === 1 ? '' : 's'}` : 'Sin racha todavía'}</small></button>${habitControl(hb, t)}</div><div class="hdots">${dots}</div></section>`;
  }).join('');
  h += `<button class="btn soft block" data-act="newhabit" style="margin-top:4px">+ Nuevo hábito</button>`;
  h += `<button class="btn soft block" data-act="review" data-ws="${weekStart(t)}" style="margin-top:8px">🗓️ Repaso de esta semana</button>`;
  return h;
}

/* =================== toast =================== */
let undoFn = null;
function toast(msg, undo){
  $('#toastTxt').textContent = msg; undoFn = undo || null; $('#toastBtn').hidden = !undo;
  const t = $('#toast'); t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => { t.classList.remove('show'); undoFn = null; }, undo ? 4500 : 2600);
}
$('#toastBtn').addEventListener('click', () => { if (undoFn){ const f = undoFn; undoFn = null; f(); $('#toast').classList.remove('show'); } });
// cambios con deshacer: guarda una foto de los datos antes de tocar nada
function change(fn, msg, canUndo = true){
  const before = JSON.stringify(D);
  fn(); save(); render();
  if (msg) toast(msg, canUndo ? () => { D = norm(JSON.parse(before)); save(); render(); if (!$('#sw').hidden && F && F.refresh) F.refresh(); } : null);
}

/* =================== hojas (igual que Mis cuentas) =================== */
let F = null;
function openSheet(title, body, extraHead = ''){
  $('#sheet').innerHTML = `<div class="shead"><div class="grab"></div><div class="r"><h2>${title}</h2>${extraHead}</div></div>${body}`;
  $('#sw').hidden = false; $('#sheet').scrollTop = 0; hPush(); fitVV();
}
function closeSheet(fromBack){ $('#sw').hidden = true; $('#sheet').innerHTML = ''; F = null; if (!fromBack) hPop(); }
// botón/gesto "atrás" (Android): cierra la ventana abierta en vez de salir de la app
let hEntry = false, hPending = false, hWant = false;
function hPush(){ if (hPending){ hWant = true; return; } if (hEntry) return; try { history.pushState({fSheet:1}, ''); hEntry = true; } catch(e){} }
function hPop(){ if (!hEntry) return; hEntry = false; hPending = true; try { history.back(); } catch(e){ hPending = false; } }
window.addEventListener('popstate', () => {
  if (hPending){ hPending = false; if (hWant){ hWant = false; if (!$('#sw').hidden) hPush(); } return; }
  if (hEntry){ hEntry = false; if (!$('#sw').hidden) closeSheet(true); }
});
// con el teclado abierto, la ventana se ajusta al hueco visible (que no tape el botón de guardar)
function fitVV(){
  const vv = window.visualViewport, sw = $('#sw'); if (!vv || !sw) return;
  const kb = window.innerHeight - vv.height > 80;
  if (kb && !sw.hidden){ sw.style.top = vv.offsetTop + 'px'; sw.style.height = vv.height + 'px'; sw.style.bottom = 'auto'; }
  else { sw.style.top = sw.style.height = sw.style.bottom = ''; }
}
if (window.visualViewport){ visualViewport.addEventListener('resize', fitVV); visualViewport.addEventListener('scroll', fitVV); }
document.addEventListener('focusin', e => {
  const t = e.target; if (!t.closest || !t.closest('#sheet') || !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  setTimeout(() => { fitVV(); try { t.scrollIntoView({block:'center', behavior:'smooth'}); } catch(_){} }, 320);
});
// iconos: un solo emoji, aunque sea compuesto
function graphemes(v){ v = String(v || ''); try { return [...new Intl.Segmenter('es', {granularity:'grapheme'}).segment(v)].map(x => x.segment); } catch(e){ return Array.from(v); } }
function oneEmoji(v){ const g = graphemes(String(v || '').trim()).filter(x => x.trim()); return g.length ? g[g.length - 1] : ''; }
document.addEventListener('input', e => { const t = e.target; if (t.id === 'hEmoji'){ const v = oneEmoji(t.value); if (v !== t.value) t.value = v; } });
// arrastrar hacia abajo para cerrar
(() => {
  const sh = $('#sheet'), bd = () => $('#sw .bd');
  let y0 = null, x0 = 0, t0 = 0, dy = 0, mode = '';
  const NO = 'input,textarea,select,.chips,.wdpick,.seg';
  const begin = (x, y, target) => {
    const inHead = !!target.closest('.shead');
    if (!inHead && target.closest(NO)) return;
    if (!inHead && sh.scrollTop > 0) return;
    y0 = y; x0 = x; t0 = Date.now(); dy = 0; mode = inHead ? 'drag' : '';
  };
  const move = (x, y, ev) => {
    if (y0 == null) return;
    const ddy = y - y0, ddx = x - x0;
    if (mode === ''){
      if (Math.abs(ddy) < 8 && Math.abs(ddx) < 8) return;
      mode = (ddy > 0 && Math.abs(ddy) > Math.abs(ddx) && sh.scrollTop <= 0) ? 'drag' : 'no';
      if (mode === 'drag'){ y0 = y; }
    }
    if (mode !== 'drag') return;
    if (ev && ev.cancelable) ev.preventDefault();
    dy = Math.max(0, y - y0); sh.classList.add('dragging'); sh.style.transform = `translateY(${dy}px)`;
    const b = bd(); if (b) b.style.opacity = String(Math.max(.25, 1 - dy / 500));
  };
  const end = () => {
    if (y0 == null) return; const was = mode === 'drag'; y0 = null; mode = '';
    if (!was) return;
    const fast = dy > 40 && dy / Math.max(1, Date.now() - t0) > .6;
    sh.classList.remove('dragging'); sh.style.transition = 'transform .2s';
    const b = bd(); if (b){ b.style.transition = 'opacity .2s'; b.style.opacity = ''; }
    if (dy > 110 || fast){ sh.style.transform = 'translateY(100%)'; setTimeout(() => { closeSheet(); sh.style.transform = ''; sh.style.transition = ''; }, 180); }
    else { sh.style.transform = ''; setTimeout(() => sh.style.transition = '', 220); }
  };
  sh.addEventListener('touchstart', e => { if (e.touches.length === 1) begin(e.touches[0].clientX, e.touches[0].clientY, e.target); }, {passive:true});
  sh.addEventListener('touchmove', e => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e); }, {passive:false});
  sh.addEventListener('touchend', end); sh.addEventListener('touchcancel', end);
  sh.addEventListener('mousedown', e => { if (e.target.closest('.shead') && !e.target.closest('button')) begin(e.clientX, e.clientY, e.target); });
  window.addEventListener('mousemove', e => move(e.clientX, e.clientY, null));
  window.addEventListener('mouseup', end);
})();
function shakeEl(sel){ const el = $(sel); if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); vib(); }

/* ---- añadir ---- */
function openAdd(){
  F = {kind:'add'};
  openSheet('Añadir', `<div class="addgrid">
    <button data-act="newev" data-date="${S.tab === 'cal' && S.calMode === 'month' ? S.sel : todayStr()}"><span>📅</span><b>Evento</b><small>Plan, cita, clase, partido…</small></button>
    <button data-act="newexam" data-k="examen"><span>📝</span><b>Examen</b><small>Con cuenta atrás y plan de estudio</small></button>
    <button data-act="newexam" data-k="entrega"><span>📤</span><b>Entrega</b><small>Trabajo o presentación</small></button>
    <button data-act="newhabit"><span>✅</span><b>Hábito</b><small>Algo que quieres hacer cada día</small></button>
    <button data-act="newchal"><span>🏆</span><b>Reto</b><small>7 a 30 días seguidos, con medalla</small></button>
    <button data-act="newoff"><span>🌴</span><b>Vacaciones</b><small>O un festivo: sin trabajo esos días</small></button></div>`);
}

/* ---- evento ---- */
function openEvent(ev, date){
  const e = ev || {id:'', title:'', cat:'personal', date: date || todayStr(), allDay:false, start:'', end:'', repeat:undefined, note:'', place:''};
  F = {kind:'event', id:e.id, cat:e.cat, allDay: ev ? e.allDay : false, occ: date || e.date};
  const occDone = ev && (ev.done || []).includes(F.occ);
  openSheet(ev ? 'Editar evento' : 'Nuevo evento', `
    <label class="field">Qué<input id="eTitle" value="${esc(e.title)}" maxlength="80" placeholder="Dentista, cena con amigos, presentación…" autocomplete="off" enterkeyhint="done"></label>
    <div class="chips" style="margin:12px -16px 2px">${Object.entries(CATS).map(([k, c]) => `<button class="fc ${k === e.cat ? 'on' : ''}" data-act="evcat" data-c="${k}">${c.emoji} ${c.name}</button>`).join('')}</div>
    <div class="g2" style="margin-top:12px"><label class="field">Día<input type="date" id="eDate" value="${esc(e.date)}"></label>
      <label class="field">Repetir<select id="eRep"><option value="">No</option><option value="weekly" ${e.repeat === 'weekly' ? 'selected' : ''}>Cada semana</option></select></label></div>
    <label class="tgl" style="margin-top:12px"><input type="checkbox" id="eAll" ${F.allDay ? 'checked' : ''}> Todo el día</label>
    <div class="g2" id="eTimes" style="margin-top:10px" ${F.allDay ? 'hidden' : ''}><label class="field">Empieza<input type="time" id="eStart" value="${esc(e.start || '')}"></label><label class="field">Termina<input type="time" id="eEnd" value="${esc(e.end || '')}"></label></div>
    <label class="field" style="margin-top:12px">Dónde (opcional)<input id="ePlace" value="${esc(e.place || '')}" maxlength="60" autocomplete="off"></label>
    <label class="field" style="margin-top:12px">Nota (opcional)<input id="eNote" value="${esc(e.note || '')}" maxlength="200" autocomplete="off"></label>
    <div class="rowb" style="margin-top:18px">${ev ? '<button class="btn danger" data-act="delev">Eliminar</button>' : ''}<button class="btn" data-act="saveev">Guardar</button></div>
    ${ev ? `<button class="btn soft block" data-act="evdone" style="margin-top:8px">${occDone ? '↩︎ Marcar como pendiente' : '✓ Marcar como hecho'}</button>` : ''}
    <button class="btn soft block" data-act="icsev" style="margin-top:8px">📅 Añadir al calendario del iPhone</button>
    <p class="hint">Así el iPhone te avisa 30 minutos antes (o el día antes, si es de todo el día).</p>`);
  if (!ev) setTimeout(() => { const i = $('#eTitle'); if (i) i.focus(); }, 280);
}
function readEvent(){
  const title = $('#eTitle').value.trim(), date = $('#eDate').value, all = $('#eAll').checked, start = $('#eStart').value, end = $('#eEnd').value;
  if (!title){ shakeEl('#eTitle'); return null; }
  if (!isDate(date)){ shakeEl('#eDate'); return null; }
  if (!all && !isTime(start)){ shakeEl('#eStart'); return null; }
  return {title, date, cat:F.cat, allDay:all, start: all ? undefined : start, end: !all && isTime(end) && end > start ? end : undefined, repeat: $('#eRep').value || undefined, place: $('#ePlace').value.trim() || undefined, note: $('#eNote').value.trim() || undefined};
}
function saveEvent(){
  const v = readEvent(); if (!v) return;
  const id = F.id;
  change(() => {
    if (id){ const e = D.events.find(x => x.id === id); if (e){ Object.assign(e, v); for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k]; } }
    else D.events.push(Object.assign({id: uid()}, v));
  }, id ? 'Evento guardado' : `Añadido: ${v.title} · ${dRel(v.date)}`);
  closeSheet();
}

/* ---- examen / entrega ---- */
function openExam(x, kind){
  const e = x || {id:'', subject:'', kind: kind || 'examen', date:'', time:'', place:'', topics:[]};
  F = {kind:'exam', id:e.id, k:e.kind};
  const past = x && (x.done || daysUntil(x.date) < 0);
  openSheet(x ? (e.kind === 'entrega' ? 'Entrega' : 'Examen') : (e.kind === 'entrega' ? 'Nueva entrega' : 'Nuevo examen'), `
    <div class="seg" style="margin-bottom:12px"><button class="${e.kind === 'examen' ? 'on' : ''}" data-act="exkind" data-k="examen">📝 Examen</button><button class="${e.kind === 'entrega' ? 'on' : ''}" data-act="exkind" data-k="entrega">📤 Entrega</button></div>
    <label class="field">Asignatura<input id="xSub" value="${esc(e.subject)}" maxlength="60" placeholder="Metodologías ágiles" autocomplete="off"></label>
    <div class="g2" style="margin-top:12px"><label class="field">Día<input type="date" id="xDate" value="${esc(e.date)}"></label><label class="field">Hora (opcional)<input type="time" id="xTime" value="${esc(e.time || '')}"></label></div>
    <label class="field" style="margin-top:12px">Dónde (opcional)<input id="xPlace" value="${esc(e.place || '')}" maxlength="60" placeholder="Aula 2.3, online…" autocomplete="off"></label>
    <label class="field" style="margin-top:12px">Temas para estudiar (uno por línea)<textarea class="ta" id="xTopics" rows="6" placeholder="Tema 1: Introducción&#10;Tema 2: Scrum&#10;Tema 3: Kanban">${esc((e.topics || []).map(t => t.name).join('\n'))}</textarea></label>
    ${(e.topics || []).length ? `<div class="tlist">${e.topics.map(t => `<button class="chk ${t.done ? 'on' : ''}" data-act="topic" data-ex="${esc(e.id)}" data-id="${esc(t.id)}"><span class="box">${t.done ? IC.check : ''}</span><span class="mid"><b>${esc(t.name)}</b></span></button>`).join('')}</div>` : ''}
    <p class="hint">La app reparte los temas entre los días que quedan y deja un repaso para el día antes. Marca cada tema cuando lo estudies.</p>
    ${past ? `<label class="field" style="margin-top:12px">Nota final<input id="xGrade" inputmode="decimal" value="${typeof e.grade === 'number' ? String(e.grade).replace('.', ',') : ''}" placeholder="7,5"></label>` : ''}
    ${x ? `<button class="btn ${x.done ? 'soft' : 'good'} block" data-act="exdone" data-id="${esc(x.id)}" style="margin-top:16px">${x.done ? `↩︎ Desmarcar (${doneTxt(x).toLowerCase()} ${esc(dRel(x.done).toLowerCase())})` : `✓ Marcar como ${doneTxt(x).toLowerCase()}`}</button>${x.done ? '' : `<p class="hint">Desaparece del calendario, de Hoy y del plan de estudio. Lo verás en “Completados y notas”.</p>`}` : ''}
    <div class="rowb" style="margin-top:18px">${x ? '<button class="btn danger" data-act="delexam">Eliminar</button>' : ''}<button class="btn" data-act="saveexam">Guardar</button></div>
    ${x && x.done ? '' : `<button class="btn soft block" data-act="icsexam" style="margin-top:8px">📅 Añadir al calendario del iPhone</button>
    <p class="hint">Con aviso el día antes y 2 horas antes.</p>`}`);
  F.refresh = () => { const cur = examById(F.id); if (cur) openExam(cur); };
}
function saveExam(silent){
  const subject = $('#xSub').value.trim(), date = $('#xDate').value, time = $('#xTime').value, place = $('#xPlace').value.trim();
  if (!subject){ shakeEl('#xSub'); return false; }
  if (!isDate(date)){ shakeEl('#xDate'); return false; }
  const names = $('#xTopics').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 80);
  const g = $('#xGrade') ? parseFloat($('#xGrade').value.replace(',', '.')) : NaN;
  const id = F.id || uid(), k = F.k, isNew = !F.id;
  change(() => {
    let x = examById(id);
    if (!x){ x = {id, topics:[]}; D.exams.push(x); }
    // los temas que ya existían conservan si estaban estudiados
    const old = x.topics || [];
    x.topics = names.map(n => { const o = old.find(t => t.name === n); return o ? o : {id: uid(), name: n, done: false}; });
    Object.assign(x, {subject, kind:k, date});
    if (isTime(time)) x.time = time; else delete x.time;
    if (place) x.place = place; else delete x.place;
    if (isFinite(g)) x.grade = Math.min(10, Math.max(0, Math.round(g * 100) / 100)); else if ($('#xGrade')) delete x.grade;
  }, silent ? '' : isNew ? `Añadido: ${subject} · ${dRel(date)}` : 'Guardado');
  F.id = id;
  return true;
}

/* ---- hábitos ---- */
const HTPL = [
  {name:'Leer', emoji:'📖', type:'amount', goal:20, unit:'págs', step:5},
  {name:'Estudiar', emoji:'🧠', type:'amount', goal:2, unit:'h', step:0.5},
  {name:'Pasos', emoji:'👟', type:'amount', goal:10000, unit:'pasos', step:1000},
  {name:'Sin móvil al despertar', emoji:'📵', type:'check'},
  {name:'Meditar', emoji:'🧘', type:'check'},
  {name:'Creatina', emoji:'💊', type:'check'},
  {name:'Fruta', emoji:'🍎', type:'count', goal:3, unit:'piezas'},
];
function openHabit(h){
  const x = h || {id:'', name:'', emoji:'⭐', type:'check', goal:1, unit:'', step:1};
  F = {kind:'habit', id:x.id, type:x.type};
  openSheet(h ? 'Editar hábito' : 'Nuevo hábito', `
    ${h ? '' : `<div class="sec-t" style="margin-top:0">Ideas</div><div class="chips" style="margin:0 -16px 12px">${HTPL.map((t, i) => `<button class="fc" data-act="htpl" data-i="${i}">${t.emoji} ${esc(t.name)}</button>`).join('')}</div>`}
    <div class="g2" style="grid-template-columns:76px 1fr"><label class="field">Icono<input id="hEmoji" value="${esc(x.emoji)}" style="text-align:center;font-size:20px" autocomplete="off"></label><label class="field">Nombre<input id="hName" value="${esc(x.name)}" maxlength="24" autocomplete="off"></label></div>
    <div class="sec-t" style="margin:14px 0 6px">Cómo se cumple</div>
    <div class="seg" id="hType"><button class="${x.type === 'check' ? 'on' : ''}" data-act="htype" data-t="check">Marcar</button><button class="${x.type === 'count' ? 'on' : ''}" data-act="htype" data-t="count">Contar</button><button class="${x.type === 'amount' ? 'on' : ''}" data-act="htype" data-t="amount">Cantidad</button></div>
    <div class="g3" id="hGoalW" style="margin-top:12px" ${x.type === 'check' ? 'hidden' : ''}><label class="field">Meta<input id="hGoal" inputmode="decimal" value="${esc(String(x.goal || '').replace('.', ','))}"></label><label class="field">Unidad<input id="hUnit" value="${esc(x.unit || '')}" maxlength="12" placeholder="vasos, h…" autocomplete="off"></label><label class="field">De … en …<input id="hStep" inputmode="decimal" value="${esc(String(x.step || 1).replace('.', ','))}"></label></div>
    <p class="hint">Marcar: hecho o no. Contar: tocas + cada vez (vasos de agua). Cantidad: apuntas cuánto (horas de sueño, páginas).</p>
    <div class="rowb" style="margin-top:18px">${h ? '<button class="btn danger" data-act="delhabit">Eliminar</button>' : ''}<button class="btn" data-act="savehabit">Guardar</button></div>`);
}
function saveHabit(){
  const name = $('#hName').value.trim(), emoji = oneEmoji($('#hEmoji').value) || '⭐';
  if (!name){ shakeEl('#hName'); return; }
  const n = s => parseFloat(String(s || '').replace(',', '.'));
  const type = F.type, goal = type === 'check' ? 1 : n($('#hGoal').value), step = type === 'check' ? 1 : n($('#hStep').value) || 1, unit = type === 'check' ? '' : $('#hUnit').value.trim();
  if (type !== 'check' && !(goal > 0)){ shakeEl('#hGoal'); return; }
  const id = F.id;
  change(() => {
    if (id){ const h = habitById(id); if (h) Object.assign(h, {name, emoji, type, goal, unit, step}); }
    else st().habits.push({id:'h' + uid(), name, emoji, type, goal, unit, step});
  }, id ? 'Hábito guardado' : `Nuevo hábito: ${name}`);
  closeSheet();
}

/* ---- estudio de un día ---- */
function openStudyDay(ds){
  F = {kind:'study', ds};
  const items = plan().days[ds] || [];
  openSheet(`📚 Estudio · ${esc(dRel(ds))}`, items.length ? items.map(it => {
    const x = examById(it.exam); if (!x) return '';
    if (it.review) return `<div class="chk"><span class="box rev">↻</span><span class="mid"><b>Repaso general</b><small>${esc(x.subject)}</small></span></div>`;
    return `<button class="chk" data-act="topic" data-ex="${esc(x.id)}" data-id="${esc(it.topic)}"><span class="box"></span><span class="mid"><b>${esc(topicName(x, it.topic))}</b><small>${esc(x.subject)}</small></span></button>`;
  }).join('') + (daysUntil(ds) > 0 ? '<p class="hint">Si lo estudias antes, márcalo: el plan se recoloca solo.</p>' : '') : '<p class="hint">Nada planificado ese día.</p>');
  F.refresh = () => openStudyDay(ds);
}

/* ---- ajustes ---- */
function openSettings(){
  F = {kind:'settings'};
  const w = st().work, g = st().gym;
  openSheet('Ajustes', `
    <label class="field">Tu nombre<input id="sName" value="${esc(st().name)}" maxlength="30" autocomplete="off"></label>
    <div class="sec-t" style="margin:20px 0 8px">💼 Trabajo</div>
    <div class="g2"><label class="field">Entras<input type="time" id="sWs" value="${esc(w.start)}"></label><label class="field">Sales<input type="time" id="sWe" value="${esc(w.end)}"></label></div>
    <div class="field" style="margin-top:12px">Días de trabajo<div class="wdpick" id="sWd">${WD.map((x, i) => `<button class="${w.days.includes(i) ? 'on' : ''}" data-act="wdp" data-i="${i}">${x}</button>`).join('')}</div></div>
    <div class="field" style="margin-top:12px">Teletrabajo normalmente<div class="wdpick" id="sWr">${WD.map((x, i) => `<button class="${w.remote.includes(i) ? 'on' : ''}" data-act="wdp" data-i="${i}">${x}</button>`).join('')}</div></div>
    <p class="hint">Si una semana cambia, toca el día en Hoy o en el Calendario: oficina → teletrabajo → libre.</p>
    <div class="sec-t" style="margin:20px 0 8px">🌴 Vacaciones y festivos</div>
    <div id="offList">${offList()}</div>
    <button class="btn soft block" data-act="newoff" style="margin-top:8px">+ Añadir vacaciones o festivo</button>
    <p class="hint">Esos días no cuentan como trabajo y el plan de estudio pone los bloques de S–D.</p>
    <div class="sec-t" style="margin:20px 0 8px">🏋️ Deporte</div>
    <label class="field">Tu rotación (un día por línea: nombre: músculos)<textarea class="ta" id="sRot" rows="5">${esc(g.rotation.map(r => r.name + (r.focus ? ': ' + r.focus : '')).join('\n'))}</textarea></label>
    <div class="g2" style="margin-top:12px"><label class="field">Gym por semana<select id="sGg">${[1,2,3,4,5,6,7].map(v => `<option ${v === g.goalGym ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="field">Cardio por semana<select id="sGc">${[0,1,2,3,4,5,6,7].map(v => `<option ${v === g.goalCardio ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <button class="btn block" data-act="savesettings" style="margin-top:18px">Guardar ajustes</button>
    <div class="sec-t" style="margin:24px 0 8px">Tus datos</div>
    <button class="btn soft block" data-act="backup">💾 Copia de seguridad</button>
    <p class="hint">Tus datos solo están en este móvil. Haz una copia de vez en cuando.</p>
    <div class="credit">FOCUS · versión ${esc(APP_VERSION)}</div>`);
}
function saveSettings(){
  const name = $('#sName').value.trim(), ws = $('#sWs').value, we = $('#sWe').value;
  if (!isTime(ws) || !isTime(we) || we <= ws){ shakeEl('#sWe'); toast('Revisa el horario de trabajo'); return; }
  const pick = id => [...document.querySelectorAll(`#${id} button`)].map((b, i) => b.classList.contains('on') ? i : -1).filter(i => i >= 0);
  const rot = $('#sRot').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 14).map((l, i) => { const m = l.split(':'); const old = st().gym.rotation[i]; return {id: old ? old.id : 'r' + uid(), name: m[0].trim().slice(0, 20) || 'Día ' + (i + 1), focus: m.slice(1).join(':').trim().slice(0, 60)}; });
  if (!rot.length){ shakeEl('#sRot'); return; }
  change(() => {
    Object.assign(st(), {name: name || st().name});
    Object.assign(st().work, {start: ws, end: we, days: pick('sWd'), remote: pick('sWr')});
    Object.assign(st().gym, {rotation: rot, goalGym: +$('#sGg').value, goalCardio: +$('#sGc').value});
  }, 'Ajustes guardados');
  closeSheet();
}

/* ---- vacaciones y festivos ---- */
function offRange(o){ const to = o.to || o.from; return o.from === to ? cap(dShort(o.from)) : `${cap(fmt(o.from, {day:'numeric', month:'short'}))} – ${fmt(to, {day:'numeric', month:'short'})} · ${dayDiff(o.from, to) + 1} días`; }
function offList(){
  const t = todayStr(), l = D.off.filter(o => (o.to || o.from) >= t).sort((a, b) => a.from < b.from ? -1 : 1);
  if (!l.length) return '<p class="hint" style="margin:0">Nada apuntado.</p>';
  return l.map(o => `<button class="list-row offr" data-act="editoff" data-id="${esc(o.id)}"><span class="tile" style="background:var(--card2)">${WORK_EMO[o.kind]}</span><span class="mid"><b>${esc(o.name || WORK_TXT[o.kind])}</b><small>${esc(offRange(o))}</small></span>${IC.chev}</button>`).join('');
}
function openOff(o, back){
  const x = o || {id:'', kind:'vac', from: todayStr(), to:'', name:''};
  F = {kind:'off', id:x.id, k:x.kind, back};
  openSheet(o ? 'Editar' : 'Vacaciones o festivo', `
    <div class="seg" style="margin-bottom:12px"><button class="${x.kind === 'vac' ? 'on' : ''}" data-act="offkind" data-k="vac">🌴 Vacaciones</button><button class="${x.kind === 'fest' ? 'on' : ''}" data-act="offkind" data-k="fest">🎉 Festivo</button></div>
    <div class="g2"><label class="field">Desde<input type="date" id="oFrom" value="${esc(x.from)}"></label><label class="field">Hasta (si son varios días)<input type="date" id="oTo" value="${esc(x.to || '')}"></label></div>
    <label class="field" style="margin-top:12px">Nombre (opcional)<input id="oName" value="${esc(x.name || '')}" maxlength="40" placeholder="Navidad, puente, viaje…" autocomplete="off"></label>
    <p class="hint">Esos días no cuentan como trabajo (aunque caigan entre semana) y estudias con los bloques de fin de semana.</p>
    <div class="rowb" style="margin-top:18px">${o ? '<button class="btn danger" data-act="deloff">Eliminar</button>' : ''}<button class="btn" data-act="saveoff">Guardar</button></div>`);
}
function saveOff(){
  const from = $('#oFrom').value, to = $('#oTo').value, name = $('#oName').value.trim().slice(0, 40);
  if (!isDate(from)){ shakeEl('#oFrom'); return; }
  if (to && (!isDate(to) || to < from)){ shakeEl('#oTo'); toast('“Hasta” tiene que ser después de “Desde”'); return; }
  if (to && dayDiff(from, to) > 120){ shakeEl('#oTo'); toast('Como mucho 4 meses seguidos'); return; }
  const id = F.id || uid(), k = F.k, back = F.back, n = to && to > from ? dayDiff(from, to) + 1 : 1;
  change(() => {
    let o = D.off.find(x => x.id === id); if (!o){ o = {id}; D.off.push(o); }
    Object.assign(o, {kind: k, from, to: to && to > from ? to : undefined, name: name || undefined});
    // lo que hubieras cambiado a mano esos días deja paso a las vacaciones
    for (let d = from; d <= (o.to || from); d = addDays(d, 1)) delete D.work[d];
  }, `${WORK_EMO[k]} ${name || WORK_TXT[k]} · ${n} día${n === 1 ? '' : 's'}`);
  closeSheet(); if (back) setTimeout(openSettings, 0);
}

/* ---- retos ---- */
const CTPL = [
  {name:'Beber 2 L de agua', emoji:'💧', days:30, link:'agua'},
  {name:'Dormir 7 h', emoji:'😴', days:21, link:'sueno'},
  {name:'Sin azúcar', emoji:'🍬', days:30},
  {name:'Leer cada día', emoji:'📖', days:21},
  {name:'Sin móvil en la cama', emoji:'📵', days:14},
  {name:'Estudiar cada día', emoji:'🧠', days:14},
  {name:'Sin comida rápida', emoji:'🍔', days:30},
  {name:'10.000 pasos', emoji:'👟', days:7},
];
// ¿se cumplió el reto ese día? Si va unido a un hábito, lo dice el hábito; si no, lo marcas tú
function chalDone(c){ const h = c.link && habitById(c.link); return h ? ds => habitDone(h, (D.hlog[ds] || {})[h.id]) : ds => c.log.includes(ds); }
const chalStats = c => challengeStats(c, chalDone(c), todayStr());
function chalGrid(c){
  const t = todayStr(), done = chalDone(c), cells = [];
  for (let i = 0; i < c.days; i++){
    const d = addDays(c.start, i), on = d <= t && done(d), fut = d > t, miss = d < t && !on;
    const cls = `${on ? 'on' : ''} ${fut ? 'fut' : ''} ${miss ? 'miss' : ''} ${d === t ? 'tod' : ''}`;
    cells.push(c.link || fut ? `<span class="${cls}">${on ? '✓' : i + 1}</span>` : `<button class="${cls}" data-act="chday" data-id="${esc(c.id)}" data-date="${d}">${on ? '✓' : i + 1}</button>`);
  }
  return `<div class="cgrid">${cells.join('')}</div>`;
}
function chalCard(c, full){
  const s = chalStats(c), t = todayStr(), done = chalDone(c)(t), h = c.link && habitById(c.link);
  const pct = Math.round(s.done / c.days * 100);
  const head = `<div class="chh"><span class="tile" style="background:var(--card2)">${esc(c.emoji)}</span><button class="mid hname" data-act="editchal" data-id="${esc(c.id)}"><b>${esc(c.name)}</b><small>${s.status === 'upcoming' ? `Empieza ${dRel(c.start).toLowerCase()}` : s.status === 'finished' ? `Terminado · ${s.done}/${c.days} días` : `Día ${s.elapsed} de ${c.days}${s.streak ? ` · 🔥 ${s.streak}` : ''}`}</small></button>`;
  const right = s.medal ? `<span class="medal">${MEDAL[s.medal]}</span>` : s.status === 'active' ? (h ? `<span class="cauto ${done ? 'on' : ''}">${done ? '✓ Hoy' : 'Con ' + esc(h.name)}</span>` : `<button class="hchk ${done ? 'on' : ''}" data-act="chday" data-id="${esc(c.id)}" data-date="${t}" aria-label="Hecho hoy">${done ? IC.check : ''}</button>`) : '';
  return `<section class="card chal">${head}${right}</div>
    <div class="bar" style="margin-top:12px"><i style="width:${pct}%;--c:var(--acc)"></i></div>
    ${full ? chalGrid(c) : ''}
    ${full && s.status !== 'upcoming' ? `<p class="hint">${s.medal ? `${MEDAL[s.medal]} Medalla de ${MEDAL_TXT[s.medal].toLowerCase()}. Mejor racha: ${s.best} días.` : s.status === 'finished' ? `Sin medalla esta vez (hacía falta el 60 %). Mejor racha: ${s.best} días.` : s.reachable ? `Si no fallas más: ${MEDAL[s.reachable]} ${MEDAL_TXT[s.reachable].toLowerCase()}. ${s.left ? `Quedan ${s.left} día${s.left === 1 ? '' : 's'}.` : 'Hoy es el último día.'}` : 'Ya no llegas a medalla, pero cada día cuenta.'}${h ? ` Se marca solo con el hábito ${esc(h.emoji)} ${esc(h.name)}.` : ''}</p>` : ''}
  </section>`;
}
function challengesCard(t){
  const act = D.challenges.filter(c => chalStats(c).status === 'active');
  if (!act.length) return '';
  return `<div class="sec-t">🏆 Retos</div>` + act.map(c => chalCard(c, false)).join('');
}
function challengesSection(t){
  const all = D.challenges.map(c => ({c, s: chalStats(c)}));
  const act = all.filter(x => x.s.status !== 'finished').sort((a, b) => a.c.start < b.c.start ? -1 : 1), fin = all.filter(x => x.s.status === 'finished').sort((a, b) => a.s.end < b.s.end ? 1 : -1);
  const med = {oro:0, plata:0, bronce:0}; all.forEach(x => { if (x.s.medal) med[x.s.medal]++; });
  let h = `<div class="sec-t">🏆 Retos</div>`;
  h += act.length ? act.map(x => chalCard(x.c, true)).join('') : `<section class="card"><p class="hint" style="margin:0">Un reto es algo que haces cada día durante 7 a 30 días. Si lo completas, te llevas medalla: 🥇 todos los días, 🥈 el 80 %, 🥉 el 60 %.</p></section>`;
  h += `<button class="btn soft block" data-act="newchal" style="margin:-2px 0 6px">+ Nuevo reto</button>`;
  if (fin.length) h += `<section class="card"><div class="ch"><h3>Medallero</h3><span class="sub">🥇 ${med.oro} · 🥈 ${med.plata} · 🥉 ${med.bronce}</span></div>${fin.slice(0, 12).map(x => `<button class="list-row" data-act="editchal" data-id="${esc(x.c.id)}"><span class="tile" style="background:var(--card2)">${esc(x.c.emoji)}</span><span class="mid"><b>${esc(x.c.name)}</b><small>${x.s.done}/${x.c.days} días · ${esc(cap(fmt(x.s.end, {day:'numeric', month:'short'})))}</small></span><span class="medal">${x.s.medal ? MEDAL[x.s.medal] : '—'}</span></button>`).join('')}</section>`;
  return h;
}
function openChallenge(c){
  const x = c || {id:'', name:'', emoji:'🏆', days:30, start: todayStr(), link:'', log:[]};
  F = {kind:'chal', id:x.id, days:x.days, link:x.link || ''};
  const H = st().habits;
  openSheet(c ? 'Reto' : 'Nuevo reto', `
    ${c ? chalGrid(c) + '<p class="hint" style="margin-bottom:14px">' + (c.link ? 'Se marca solo con el hábito.' : 'Toca un día para marcarlo o desmarcarlo.') + '</p>' : `<div class="sec-t" style="margin-top:0">Ideas</div><div class="chips" style="margin:0 -16px 12px">${CTPL.map((t, i) => `<button class="fc" data-act="ctpl" data-i="${i}">${t.emoji} ${esc(t.name)}</button>`).join('')}</div>`}
    <div class="g2" style="grid-template-columns:76px 1fr"><label class="field">Icono<input id="cEmoji" value="${esc(x.emoji)}" style="text-align:center;font-size:20px" autocomplete="off"></label><label class="field">Reto<input id="cName" value="${esc(x.name)}" maxlength="40" placeholder="Sin azúcar" autocomplete="off"></label></div>
    <div class="sec-t" style="margin:14px 0 6px">Duración</div>
    <div class="seg">${[7,14,21,30].map(n => `<button class="${n === x.days ? 'on' : ''}" data-act="cdays" data-n="${n}">${n} días</button>`).join('')}</div>
    <div class="g2" style="margin-top:12px"><label class="field">Empieza<input type="date" id="cStart" value="${esc(x.start)}"></label>
    <label class="field">Se cumple con<select id="cLink"><option value="">Lo marco yo</option>${H.map(h => `<option value="${esc(h.id)}" ${h.id === x.link ? 'selected' : ''}>${esc(h.emoji)} ${esc(h.name)}</option>`).join('')}</select></label></div>
    <p class="hint">Si lo unes a un hábito (agua, sueño…), el día cuenta solo cuando cumples ese hábito.</p>
    <div class="rowb" style="margin-top:18px">${c ? '<button class="btn danger" data-act="delchal">Eliminar</button>' : ''}<button class="btn" data-act="savechal">${c ? 'Guardar' : 'Empezar reto'}</button></div>`);
  F.refresh = () => { const cur = D.challenges.find(y => y.id === F.id); if (cur){ const sc = $('#sw .bd') && $('#sw .bd').scrollTop; openChallenge(cur); if ($('#sw .bd')) $('#sw .bd').scrollTop = sc || 0; } };
}
function saveChallenge(){
  const name = $('#cName').value.trim(), emoji = oneEmoji($('#cEmoji').value) || '🏆', start = $('#cStart').value, link = $('#cLink').value;
  if (!name){ shakeEl('#cName'); return; }
  if (!isDate(start)){ shakeEl('#cStart'); return; }
  const id = F.id, days = F.days || 30;
  change(() => {
    const c = id && D.challenges.find(x => x.id === id);
    if (c) Object.assign(c, {name, emoji, start, days, link: link || undefined});
    else D.challenges.push({id: uid(), name, emoji, start, days, link: link || undefined, log: []});
  }, id ? 'Reto guardado' : `${emoji} ¡Reto en marcha! ${days} días`);
  closeSheet();
}

/* ---- repaso semanal ---- */
// Domingo: repaso de esta semana. Lunes: el de la semana pasada, si no lo hiciste.
function reviewWeek(){
  const t = todayStr(), wd = weekday(t);
  if (wd === 6) return weekStart(t);
  if (wd === 0){ const ws = addDays(weekStart(t), -7); return ws; }
  return null;
}
function reviewPrompt(){
  const ws = reviewWeek(); if (!ws || (D.reviews[ws] && D.reviews[ws].seen)) return '';
  return `<button class="card rvp" data-act="review" data-ws="${ws}"><span class="rvi">🗓️</span><span class="mid"><b>Tu repaso de la semana</b><small>${weekday(todayStr()) === 6 ? 'Domingo: mira cómo ha ido y prepara la siguiente' : 'Aún no has repasado la semana pasada'}</small></span>${IC.chev}</button>`;
}
function weekLabel(ws){ const e = addDays(ws, 6); return ws.slice(0, 7) === e.slice(0, 7) ? `${+ws.slice(8)}–${+e.slice(8)} de ${fmt(e, {month:'long'})}` : `${fmt(ws, {day:'numeric', month:'short'})} – ${fmt(e, {day:'numeric', month:'short'})}`; }
function weekSummary(ws){
  const we = addDays(ws, 6), t = todayStr(), days = [];
  for (let i = 0; i < 7; i++) days.push(addDays(ws, i));
  const g = st().gym, wc = weekCounts(D.gym, ws);
  const topics = []; D.exams.forEach(x => (x.topics || []).forEach(tp => { if (tp.done && tp.doneAt >= ws && tp.doneAt <= we) topics.push({x, tp}); }));
  const work = {office:0, remote:0, vac:0, fest:0, off:0}; days.forEach(d => { const w = wstat(d); if (w) work[w]++; });
  const habits = st().habits.map(h => ({h, n: days.filter(d => d <= t && habitDone(h, (D.hlog[d] || {})[h.id])).length, dots: days.map(d => d <= t && habitDone(h, (D.hlog[d] || {})[h.id]))}));
  const chals = D.challenges.filter(c => c.start <= we && addDays(c.start, c.days - 1) >= ws).map(c => { const f = chalDone(c), inR = days.filter(d => d >= c.start && d <= addDays(c.start, c.days - 1) && d <= t); return {c, n: inR.filter(f).length, of: inR.length, s: chalStats(c)}; });
  const nws = addDays(ws, 7), nwe = addDays(nws, 6), p = plan();
  const nextExams = pending().filter(x => x.date >= nws && x.date <= nwe).sort((a, b) => a.date < b.date ? -1 : 1);
  let nextBlocks = 0; for (let d = nws; d <= nwe; d = addDays(d, 1)) nextBlocks += (p.days[d] || []).length;
  let nextEvents = 0; for (let d = nws; d <= nwe; d = addDays(d, 1)) nextEvents += eventsOn(D.events, d).length;
  const nextOff = D.off.filter(o => o.from <= nwe && (o.to || o.from) >= nws);
  return {we, wc, g, topics, work, habits, chals, nws, nextExams, nextBlocks, nextEvents, nextOff};
}
function openReview(ws){
  F = {kind:'review', ws};
  const s = weekSummary(ws), prev = D.reviews[addDays(ws, -7)], cur = D.reviews[ws] || {};
  const ok = (v, goal) => goal && v >= goal ? '<em class="ok">✓ meta</em>' : '';
  const stat = (n, l, extra) => `<div><b class="tn">${n}</b><span>${l}</span>${extra || ''}</div>`;
  const hab = s.habits.map(x => `<div class="rvh"><span>${esc(x.h.emoji)} ${esc(x.h.name)}</span><span class="rvd">${x.dots.map(o => `<i class="${o ? 'on' : ''}"></i>`).join('')}</span><b>${x.n}/7</b></div>`).join('');
  const workTxt = [['office', 'oficina'], ['remote', 'teletrabajo'], ['vac', 'vacaciones'], ['fest', 'festivo'], ['off', 'libre']].filter(([k]) => s.work[k]).map(([k, l]) => `${WORK_EMO[k]} ${s.work[k]} ${l}`).join(' · ');
  openSheet(`Repaso · ${esc(weekLabel(ws))}`, `
    ${prev && prev.note ? `<div class="rvprev"><small>La semana pasada te propusiste</small><b>“${esc(prev.note)}”</b></div>` : ''}
    <div class="sec-t" style="margin-top:0">🏋️ Deporte</div>
    <div class="rvg">${stat(s.wc.gym + '/' + s.g.goalGym, 'gym', ok(s.wc.gym, s.g.goalGym))}${stat(s.wc.run + '/' + s.g.goalCardio, 'cardio', ok(s.wc.run, s.g.goalCardio))}${stat(s.wc.padel, 'pádel')}</div>
    <div class="sec-t">📚 Estudio</div>
    ${s.topics.length ? `<p class="rvt"><b>${s.topics.length} tema${s.topics.length === 1 ? '' : 's'}</b> estudiado${s.topics.length === 1 ? '' : 's'}: ${esc([...new Set(s.topics.map(o => short(o.x.subject)))].join(', '))}</p>` : '<p class="rvt">Ningún tema marcado esta semana.</p>'}
    ${s.habits.length ? `<div class="sec-t">✅ Hábitos</div>${hab}` : ''}
    ${s.chals.length ? `<div class="sec-t">🏆 Retos</div>${s.chals.map(o => `<div class="rvh"><span>${esc(o.c.emoji)} ${esc(o.c.name)}</span><b>${o.n}/${o.of} días</b>${o.s.medal ? `<span>${MEDAL[o.s.medal]}</span>` : ''}</div>`).join('')}` : ''}
    ${workTxt ? `<div class="sec-t">💼 Trabajo</div><p class="rvt">${workTxt}</p>` : ''}
    <div class="sec-t">🔜 La semana que viene</div>
    <p class="rvt">${s.nextExams.length ? s.nextExams.map(x => `${x.kind === 'entrega' ? '📤' : '📝'} <b>${esc(x.subject)}</b> · ${esc(fmt(x.date, {weekday:'long'}))}${x.time ? ' ' + hm(x.time) : ''}`).join('<br>') + '<br>' : ''}📚 ${s.nextBlocks} bloque${s.nextBlocks === 1 ? '' : 's'} de estudio · 📅 ${s.nextEvents} evento${s.nextEvents === 1 ? '' : 's'}${s.nextOff.length ? '<br>' + s.nextOff.map(o => `${WORK_EMO[o.kind]} ${esc(o.name || WORK_TXT[o.kind])}`).join(' · ') : ''}</p>
    <label class="field" style="margin-top:16px">Una cosa para la semana que viene<input id="rvNote" value="${esc(cur.note || '')}" maxlength="300" placeholder="Ir al gym antes de estudiar, no saltarme el agua…" autocomplete="off"></label>
    <button class="btn block" data-act="savereview" style="margin-top:14px">Hecho</button>`);
}

/* ---- copia de seguridad ---- */
function markBackup(){ lsSet('focus-last-backup', String(Date.now())); }
function openBackup(){
  F = {kind:'backup'};
  const last = +lsGet('focus-last-backup') || 0;
  openSheet('Copia de seguridad', `
    <p class="hint" style="margin-top:0">Guarda una copia (en Archivos, Drive, tu email…). Si cambias de móvil o borras la app, podrás recuperarlo todo.${last ? `<br>Última copia: <b>${esc(new Date(last).toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'}))}</b>` : ''}</p>
    <button class="btn block" data-act="bkfile" style="margin-top:12px">⬇️ Descargar copia</button>
    <button class="btn soft block" data-act="bkcopy" style="margin-top:8px">📋 Copiar como texto</button>
    <div class="sec-t" style="margin:20px 0 8px">Restaurar</div>
    <label class="btn soft block" style="position:relative">📂 Elegir archivo de copia<input type="file" id="bkf" accept=".json,application/json,text/plain" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
    <details class="tbl" style="margin-top:10px"><summary>…o pegar el texto de una copia ›</summary><textarea class="big" id="bk" spellcheck="false" placeholder="Pega aquí el texto de la copia" style="margin-top:8px"></textarea><button class="btn danger block" data-act="bkrestore" style="margin-top:8px">Restaurar desde texto</button></details>
    <p class="hint">Restaurar reemplaza todos los datos actuales por los de la copia.</p>`);
}
function backupJson(){ return JSON.stringify(Object.assign({app:'focus', date:new Date().toISOString()}, D)); }
function restoreBackup(text){
  let j; try { j = JSON.parse(text); } catch(e){ toast('No es una copia válida'); return; }
  if (!j || j.app !== 'focus'){ toast('No es una copia de FOCUS'); return; }
  const before = JSON.stringify(D);
  D = norm(j); save(); markBackup(); closeSheet(); render();
  toast('Copia restaurada', () => { D = norm(JSON.parse(before)); save(); render(); });
}

/* ---- calendario del iPhone ---- */
function sendIcs(items, name){
  const ics = buildIcs(items), file = name.replace(/[^\wáéíóúñ -]/gi, '').trim().slice(0, 40) || 'evento';
  const blob = new Blob([ics], {type:'text/calendar;charset=utf-8'});
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const url = URL.createObjectURL(blob);
  if (ios){ location.href = url; }   // Safari abre el archivo y ofrece "Añadir al calendario"
  else { const a = document.createElement('a'); a.href = url; a.download = file + '.ics'; document.body.appendChild(a); a.click(); a.remove(); }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast('Abriendo el calendario…');
}

/* =================== acciones =================== */
function armed(el, msg){ if (el.dataset.armed) return true; el.dataset.armed = '1'; const old = el.innerHTML; el.textContent = msg; setTimeout(() => { if (el.isConnected){ delete el.dataset.armed; el.innerHTML = old; } }, 3000); return false; }
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, today = todayStr();
  switch (a){
    case 'tab': S.tab = el.dataset.tab; if (S.tab === 'cal'){ S.ref = today; S.sel = today; } render(); $('#scroller').scrollTop = 0; break;
    case 'add': openAdd(); break;
    case 'close': closeSheet(); break;
    case 'settings': openSettings(); break;
    case 'savesettings': saveSettings(); break;
    case 'wdp': el.classList.toggle('on'); break;
    // trabajo
    case 'worktoggle': {
      const d = el.dataset.date, cur = wstat(d), base = wbase(d);
      const nx = nextWork(cur, base);
      change(() => { if (nx === base) delete D.work[d]; else D.work[d] = nx; }, `${dRel(d)}: ${nx ? wLabel(nx, d) : 'sin trabajo'}`);
      vib(); break;
    }
    // calendario
    case 'calmode': S.calMode = el.dataset.m; S.ref = S.sel = today; render(); break;
    case 'calmove': { const d = +el.dataset.d; S.ref = S.calMode === 'week' ? addDays(S.ref, 7 * d) : shiftYm(S.ref.slice(0, 7), d) + '-01'; if (S.calMode === 'month') S.sel = S.ref.slice(0, 7) === today.slice(0, 7) ? today : S.ref; render(); break; }
    case 'caltoday': S.ref = S.sel = today; render(); break;
    case 'selday': S.sel = el.dataset.date; render(); break;
    // eventos
    case 'newev': if (F && F.kind === 'add') closeSheet(); setTimeout(() => openEvent(null, el.dataset.date || today), F ? 0 : 0); break;
    case 'editev': { const ev = D.events.find(x => x.id === el.dataset.id); if (ev) openEvent(ev, el.dataset.date); break; }
    case 'evcat': F.cat = el.dataset.c; document.querySelectorAll('[data-act=evcat]').forEach(b => b.classList.toggle('on', b === el)); break;
    case 'saveev': saveEvent(); break;
    case 'delev': if (armed(el, '¿Seguro?')){ const id = F.id, t0 = (D.events.find(x => x.id === id) || {}).title; change(() => { D.events = D.events.filter(x => x.id !== id); }, `Eliminado: ${t0}`); closeSheet(); } break;
    case 'evdone': { const id = F.id, d = F.occ; change(() => { const ev = D.events.find(x => x.id === id); if (!ev) return; const s = new Set(ev.done || []); s.has(d) ? s.delete(d) : s.add(d); ev.done = [...s]; if (!ev.done.length) delete ev.done; }, 'Hecho'); closeSheet(); break; }
    case 'icsev': { const v = readEvent(); if (!v) break; sendIcs([{uid: F.id || uid(), title: v.title, date: v.date, start: v.start, end: v.end, place: v.place, note: v.note, alarms: v.allDay ? [] : [30]}], v.title); break; }
    // exámenes
    case 'newexam': if (F && F.kind === 'add') closeSheet(); openExam(null, el.dataset.k); break;
    case 'editexam': { const x = examById(el.dataset.id); if (x) openExam(x); break; }
    case 'exdone': {
      const x = examById(el.dataset.id); if (!x) break;
      const was = !!x.done, id = x.id, inSheet = F && F.kind === 'exam' && F.id === id;
      // si estás editando, guarda antes lo que hayas cambiado en la ficha
      if (inSheet && !was && !saveExam(true)) break;
      change(() => { const y = examById(id); if (was) delete y.done; else y.done = todayStr(); },
        was ? `${x.subject}: otra vez pendiente` : `✓ ${x.subject}: ${doneTxt(x).toLowerCase()}`);
      if (!was) vib();
      if (inSheet){ if (was) openExam(examById(id)); else closeSheet(); }
      break;
    }
    case 'exkind': F.k = el.dataset.k; document.querySelectorAll('[data-act=exkind]').forEach(b => b.classList.toggle('on', b === el)); break;
    case 'saveexam': if (saveExam()) closeSheet(); break;
    case 'delexam': if (armed(el, '¿Seguro?')){ const id = F.id, s0 = (examById(id) || {}).subject; change(() => { D.exams = D.exams.filter(x => x.id !== id); }, `Eliminado: ${s0}`); closeSheet(); } break;
    case 'icsexam': {
      const sub = $('#xSub').value.trim(), date = $('#xDate').value, time = $('#xTime').value;
      if (!sub){ shakeEl('#xSub'); break; } if (!isDate(date)){ shakeEl('#xDate'); break; }
      const k = F.k === 'entrega' ? 'Entrega' : 'Examen';
      sendIcs([{uid: F.id || uid(), title: `${k}: ${sub}`, date, start: isTime(time) ? time : undefined, place: $('#xPlace').value.trim(), alarms: isTime(time) ? [1440, 120] : []}], `${k} ${sub}`); break;
    }
    case 'topic': {
      const x = examById(el.dataset.ex), t = x && (x.topics || []).find(y => y.id === el.dataset.id); if (!t) break;
      // si estás editando el examen, guarda primero lo escrito
      if (F && F.kind === 'exam' && $('#xSub')){ if (!saveExam(true)) break; }
      const nv = !t.done;
      change(() => { const xx = examById(el.dataset.ex), tt = xx && xx.topics.find(y => y.id === el.dataset.id); if (tt){ tt.done = nv; if (nv) tt.doneAt = todayStr(); else delete tt.doneAt; } }, nv ? `✓ ${t.name}` : `Pendiente: ${t.name}`);
      vib(); if (F && F.refresh) F.refresh(); break;
    }
    case 'studyday': openStudyDay(el.dataset.date); break;
    // deporte
    case 'sport': {
      const ds = el.dataset.date, t = el.dataset.t, ex = D.gym.find(x => x.date === ds && x.type === t), len = st().gym.rotation.length;
      if (ex){ const id = ex.id; change(() => { D.gym = D.gym.filter(x => x.id !== id); }, `${GYM_TXT[t]} desmarcado`); }
      else {
        const rot = t === 'gym' ? nextRotation(D.gym, len, ds) : undefined, r = rot != null ? st().gym.rotation[rot] : null;
        change(() => { D.gym.push({id: uid(), date: ds, type: t, ts: Date.now()}); }, t === 'gym' ? `💪 ${r ? r.name : 'Gym'} hecho${ds !== today ? ' · ' + dRel(ds).toLowerCase() : ''}` : `${GYM_EMO[t]} ${GYM_TXT[t]} hecho${ds !== today ? ' · ' + dRel(ds).toLowerCase() : ''}`);
      }
      vib(); break;
    }
    case 'gymundo': { const id = el.dataset.id; change(() => { D.gym = D.gym.filter(x => x.id !== id); }, 'Quitado'); break; }
    // hábitos
    case 'hstep': case 'hcheck': {
      const h = habitById(el.dataset.id); if (!h) break;
      const day = D.hlog[today] || (D.hlog[today] = {});
      const cur = day[h.id] || 0;
      let nv = a === 'hcheck' ? (cur ? 0 : 1) : Math.max(0, Math.round((cur + (+el.dataset.d) * (h.type === 'count' ? 1 : h.step || 1)) * 100) / 100);
      day[h.id] = nv; if (!nv) delete day[h.id];
      save(); render(); vib();
      if (!habitDone(h, cur) && habitDone(h, nv)) toast(`${h.emoji} ¡${h.name} cumplido hoy!`);
      break;
    }
    case 'newhabit': if (F && F.kind === 'add') closeSheet(); openHabit(null); break;
    case 'edithabit': { const h = habitById(el.dataset.id); if (h) openHabit(h); break; }
    case 'htype': F.type = el.dataset.t; document.querySelectorAll('[data-act=htype]').forEach(b => b.classList.toggle('on', b === el)); $('#hGoalW').hidden = F.type === 'check'; break;
    case 'htpl': { const t = HTPL[+el.dataset.i]; $('#hName').value = t.name; $('#hEmoji').value = t.emoji; F.type = t.type; document.querySelectorAll('[data-act=htype]').forEach(b => b.classList.toggle('on', b.dataset.t === t.type)); $('#hGoalW').hidden = t.type === 'check'; if (t.type !== 'check'){ $('#hGoal').value = String(t.goal).replace('.', ','); $('#hUnit').value = t.unit || ''; $('#hStep').value = String(t.step || 1).replace('.', ','); } break; }
    case 'savehabit': saveHabit(); break;
    case 'delhabit': if (armed(el, '¿Seguro?')){ const id = F.id, n0 = (habitById(id) || {}).name; change(() => { st().habits = st().habits.filter(h => h.id !== id); }, `Eliminado: ${n0}`); closeSheet(); } break;
    case 'icsall': {
      const up = upcoming(); if (!up.length) break;
      sendIcs(up.map(x => ({uid: x.id, title: `${x.kind === 'entrega' ? 'Entrega' : 'Examen'}: ${x.subject}`, date: x.date, start: x.time, place: x.place, alarms: x.time ? [1440, 120] : [720]})), 'Exámenes');
      break;
    }
    // vacaciones y festivos
    case 'newoff': if (F && F.kind === 'add') closeSheet(); openOff(null, F && F.kind === 'settings'); break;
    case 'editoff': { const o = D.off.find(x => x.id === el.dataset.id); if (o) openOff(o, F && F.kind === 'settings'); break; }
    case 'offkind': F.k = el.dataset.k; document.querySelectorAll('[data-act=offkind]').forEach(b => b.classList.toggle('on', b === el)); break;
    case 'saveoff': saveOff(); break;
    case 'deloff': if (armed(el, '¿Seguro?')){ const id = F.id, back = F.back; change(() => { D.off = D.off.filter(x => x.id !== id); }, 'Eliminado'); closeSheet(); if (back) setTimeout(openSettings, 0); } break;
    // retos
    case 'newchal': if (F && F.kind === 'add') closeSheet(); openChallenge(null); break;
    case 'editchal': { const c = D.challenges.find(x => x.id === el.dataset.id); if (c) openChallenge(c); break; }
    case 'ctpl': { const t = CTPL[+el.dataset.i]; $('#cName').value = t.name; $('#cEmoji').value = t.emoji; F.days = t.days; F.link = t.link && habitById(t.link) ? t.link : ''; document.querySelectorAll('[data-act=cdays]').forEach(b => b.classList.toggle('on', +b.dataset.n === F.days)); $('#cLink').value = F.link; break; }
    case 'cdays': F.days = +el.dataset.n; document.querySelectorAll('[data-act=cdays]').forEach(b => b.classList.toggle('on', b === el)); break;
    case 'savechal': saveChallenge(); break;
    case 'delchal': if (armed(el, '¿Seguro?')){ const id = F.id; change(() => { D.challenges = D.challenges.filter(x => x.id !== id); }, 'Reto eliminado'); closeSheet(); } break;
    case 'chday': {
      const c = D.challenges.find(x => x.id === el.dataset.id), d = el.dataset.date; if (!c || c.link || d > today || d < c.start) break;
      const was = c.log.includes(d), before = challengeStats(c, x => c.log.includes(x), today);
      change(() => { const cc = D.challenges.find(x => x.id === c.id); cc.log = was ? cc.log.filter(x => x !== d) : [...cc.log, d]; }, '', false);
      const after = challengeStats(c, x => D.challenges.find(y => y.id === c.id).log.includes(x), today);
      if (!was && after.medal && !before.medal) toast(`${MEDAL[after.medal]} ¡Reto completado! Medalla de ${MEDAL_TXT[after.medal].toLowerCase()}`);
      else if (!was) toast(`${c.emoji} Día ${after.done} de ${c.days}${after.streak > 1 ? ` · 🔥 ${after.streak} seguidos` : ''}`);
      vib(); if (F && F.refresh) F.refresh(); break;
    }
    // repaso semanal
    case 'review': openReview(el.dataset.ws); break;
    case 'savereview': { const ws = F.ws, note = $('#rvNote').value.trim().slice(0, 300); change(() => { D.reviews[ws] = {note: note || undefined, seen: true}; }, 'Repaso guardado', false); closeSheet(); break; }
    // copia
    case 'backup': openBackup(); break;
    case 'bkfile': { const blob = new Blob([backupJson()], {type:'application/json'}); const u = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = u; l.download = `focus-copia-${today}.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); markBackup(); toast('Copia descargada'); break; }
    case 'bkcopy': try { await navigator.clipboard.writeText(backupJson()); markBackup(); toast('Copia copiada: pégala en una nota o en un email'); } catch(err){ const b = $('#bk'); b.closest('details').open = true; b.value = backupJson(); b.focus(); b.select(); toast('Selecciona y copia el texto'); } break;
    case 'bkrestore': if (armed(el, '¿Seguro? Toca otra vez')) restoreBackup($('#bk').value); break;
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'eAll'){ $('#eTimes').hidden = t.checked; return; }
  if (t.id === 'bkf' && t.files && t.files[0]){ const fr = new FileReader(); fr.onload = () => restoreBackup(String(fr.result)); fr.readAsText(t.files[0]); return; }
  if (t.dataset.study){ const k = t.dataset.study, v = +t.value; change(() => { st().study[k] = v; }, 'Plan de estudio recalculado', false); return; }
  if (t.dataset.grade){
    const x = examById(t.dataset.grade), g = parseFloat(t.value.replace(',', '.'));
    if (!x) return; if (t.value.trim() === ''){ change(() => { delete x.grade; }); return; }
    if (!isFinite(g) || g < 0 || g > 10){ shakeEl(`[data-grade="${t.dataset.grade}"]`); toast('La nota va de 0 a 10'); return; }
    change(() => { x.grade = Math.round(g * 100) / 100; }, `Nota de ${x.subject}: ${String(x.grade).replace('.', ',')}`);
  }
});
document.addEventListener('keydown', e => {
  const open = !$('#sw').hidden;
  if (e.key === 'Escape' && open){ closeSheet(); return; }
  if (e.key === 'Enter' && open && e.target.tagName === 'INPUT' && F){
    e.preventDefault();
    if (F.kind === 'event') saveEvent(); else if (F.kind === 'exam'){ if (saveExam()) closeSheet(); } else if (F.kind === 'habit') saveHabit(); else if (F.kind === 'off') saveOff(); else if (F.kind === 'chal') saveChallenge();
  }
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.grade) e.target.blur();
});

/* =================== al volver a la app =================== */
let hiddenAt = 0, lastDay = todayStr();
function onEnter(){
  const away = hiddenAt ? Date.now() - hiddenAt : Infinity, newDay = todayStr() !== lastDay;
  lastDay = todayStr();
  if ((away > 60000 || newDay) && $('#sw').hidden){ S.ref = S.sel = todayStr(); render(); }
  checkUpdate();
}
async function checkUpdate(){
  if (!navigator.onLine || location.protocol !== 'https:') return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), {cache:'no-store'}); if (!r.ok) return;
    const {v} = await r.json(); if (!v || v === APP_VERSION) return;
    const busy = !$('#sw').hidden || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
    if (busy){ setTimeout(checkUpdate, 15000); return; }
    let tries = 0; try { tries = +sessionStorage.getItem('focus-upd-' + v) || 0; sessionStorage.setItem('focus-upd-' + v, tries + 1); } catch(e){}
    if (tries >= 2) return;
    try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch(e){}
    location.reload();
  } catch(e){}
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else onEnter(); });
window.addEventListener('pageshow', e => { if (e.persisted) onEnter(); });
window.addEventListener('focus', () => { if (hiddenAt && Date.now() - hiddenAt > 60000) onEnter(); });
// cabecera compacta al hacer scroll (con margen para que no tiemble)
$('#scroller').addEventListener('scroll', () => { const y = $('#scroller').scrollTop; if (y > 40) document.body.classList.add('scrolled'); else if (y < 6) document.body.classList.remove('scrolled'); }, {passive:true});

// Igual que Mis cuentas: sin zoom al pellizcar ni con doble toque, y sin selección de texto ni menú al mantener pulsado
['gesturestart','gesturechange','gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), {passive:false}));
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, {passive:false});
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea,[contenteditable]')) e.preventDefault(); });
document.addEventListener('selectstart', e => { if (!e.target.closest || !e.target.closest('input,textarea,[contenteditable]')) e.preventDefault(); });

if (!lsGet(KEY)) save();
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch(e){}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
render();
setTimeout(checkUpdate, 1500);
})();
