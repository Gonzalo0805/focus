// Pruebas del núcleo de FOCUS. Ejecutar con:  node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');

const hoy = (y, m, d) => C.setNow(() => new Date(y, m - 1, d, 12));
const exams = n => [['a', '2027-01-11'], ['b', '2027-01-12'], ['c', '2027-01-13'], ['d', '2027-01-14']]
  .map(([id, date]) => ({id, date, kind: 'examen', topics: Array.from({length: n}, (_, i) => ({id: id + (i + 1), done: false}))}));
const count = p => Object.values(p.days).flat().filter(x => !x.review).length;

test('fechas y semanas (lunes primero)', () => {
  assert.equal(C.weekday('2026-12-21'), 0);   // lunes
  assert.equal(C.weekday('2026-12-20'), 6);   // domingo
  assert.equal(C.weekStart('2026-12-20'), '2026-12-14');
  assert.equal(C.addDays('2026-12-31', 1), '2027-01-01');
  hoy(2026, 12, 20); assert.equal(C.daysUntil('2027-01-11'), 22);
  assert.ok(C.isDate('2027-02-28') && !C.isDate('2027-02-30'));
});

test('trabajo: oficina, teletrabajo y cambios de un día', () => {
  const w = {days: [0, 1, 2, 3, 4], remote: [0, 2, 4]};
  assert.equal(C.workStatus(w, {}, '2026-12-21'), 'remote');   // lunes
  assert.equal(C.workStatus(w, {}, '2026-12-22'), 'office');   // martes
  assert.equal(C.workStatus(w, {}, '2026-12-26'), null);       // sábado
  assert.equal(C.workStatus(w, {'2026-12-22': 'remote'}, '2026-12-22'), 'remote');
  assert.equal(C.workStatus(w, {'2026-12-24': 'off'}, '2026-12-24'), 'off');
});

test('eventos semanales', () => {
  const ev = {id: 'p', date: '2026-12-23', repeat: 'weekly', start: '19:00'};
  assert.ok(C.occursOn(ev, '2026-12-30'));
  assert.ok(!C.occursOn(ev, '2026-12-29'));
  assert.ok(!C.occursOn(ev, '2026-12-16'));   // antes de empezar no
  assert.ok(!C.occursOn({...ev, skip: ['2026-12-30']}, '2026-12-30'));
});

test('gym: rotación y semana', () => {
  assert.equal(C.nextRotation([], 5), 0);
  const log = [{date: '2026-12-21', type: 'gym', rot: 0}, {date: '2026-12-22', type: 'run'}, {date: '2026-12-23', type: 'gym', rot: 1}];
  assert.equal(C.nextRotation(log, 5), 2);
  assert.equal(C.nextRotation([{date: '2026-12-21', type: 'gym', rot: 4}], 5), 0);   // vuelve al Día 1
  assert.equal(C.nextRotation(log, 5, '2026-12-23'), 1);   // lo que tocaba ese día
  assert.deepEqual(C.weekCounts(log, '2026-12-24'), {gym: 2, run: 1, padel: 0});
});

test('gym: marcar un entreno olvidado recoloca la rotación', () => {
  const log = [{date: '2026-12-20', type: 'gym'}, {date: '2026-12-21', type: 'gym'}];
  assert.equal(C.rotationOf(log, 5, log[1]), 1);
  log.push({date: '2026-12-19', type: 'gym'});              // el de ayer, olvidado
  assert.equal(C.rotationOf(log, 5, log[2]), 0);
  assert.equal(C.rotationOf(log, 5, log[1]), 2);            // el de hoy pasa a Día 3
  assert.equal(C.nextRotation(log, 5), 3);
  assert.equal(C.nextRotation(log, 5, '2026-12-21'), 2);    // lo que tocaba el 21
});

test('hábitos: cumplido y racha', () => {
  const agua = {id: 'agua', type: 'count', goal: 8}, med = {id: 'm', type: 'check'};
  assert.ok(C.habitDone(agua, 8) && !C.habitDone(agua, 7));
  assert.ok(C.habitDone(med, 1) && !C.habitDone(med, 0));
  const log = {'2026-12-18': {agua: 8}, '2026-12-19': {agua: 9}, '2026-12-20': {agua: 3}};
  assert.equal(C.streak(agua, log, '2026-12-20'), 2);   // hoy aún no, cuenta hasta ayer
  log['2026-12-20'].agua = 8; assert.equal(C.streak(agua, log, '2026-12-20'), 3);
});

test('plan de estudio: todo cabe, repaso el día antes, nada el día del examen', () => {
  hoy(2026, 12, 20);
  const p = C.studyPlan(exams(6), {weekday: 2, weekend: 3});
  assert.deepEqual(p.missing, {});
  assert.equal(count(p), 24);
  for (const [id, date] of [['a', '2027-01-11'], ['b', '2027-01-12']]){
    assert.ok(p.days[C.addDays(date, -1)].some(x => x.exam === id && x.review));
    assert.ok(Object.entries(p.days).every(([d, l]) => !l.some(x => x.exam === id && !x.review && d >= date)));
  }
  // nunca más bloques que los disponibles
  for (const [d, l] of Object.entries(p.days)) assert.ok(l.length <= (C.weekday(d) >= 5 ? 3 : 2));
});

test('plan de estudio: pocos temas quedan espaciados, no todos al principio', () => {
  hoy(2026, 12, 20);
  const p = C.studyPlan([{id: 'a', date: '2027-01-11', kind: 'examen', topics: [1, 2, 3, 4].map(i => ({id: 'a' + i}))}], {});
  const ds = Object.entries(p.days).filter(([, l]) => l.some(x => !x.review)).map(([d]) => d);
  assert.equal(ds.length, 4);
  for (let i = 1; i < ds.length; i++) assert.ok(C.dayDiff(ds[i - 1], ds[i]) >= 3, ds.join(' '));
});

test('plan de estudio: los temas hechos no se planifican y avisa si no da tiempo', () => {
  hoy(2026, 12, 20);
  const ex = exams(3); ex[0].topics[0].done = true;
  assert.equal(count(C.studyPlan(ex, {})), 11);
  const p = C.studyPlan(exams(20), {weekday: 1, weekend: 1});
  assert.ok(Object.keys(p.missing).length > 0);
});

test('archivo .ics para el calendario del iPhone', () => {
  const ics = C.buildIcs([{uid: 'x', title: 'Examen: Ágiles, 2º', date: '2027-01-14', start: '09:30', alarms: [1440, 120]}, {uid: 'y', title: 'Entrega', date: '2027-01-09'}], '20261220T000000Z');
  assert.match(ics, /SUMMARY:Examen: Ágiles\\, 2º/);
  assert.match(ics, /DTSTART:20270114T093000\r\nDTEND:20270114T103000/);
  assert.match(ics, /TRIGGER:-PT1440M/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270109\r\nDTEND;VALUE=DATE:20270110/);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});

test('vacaciones y festivos: no se trabaja y el ciclo vuelve a ellas', () => {
  const C = require('../core.js');
  const work = {days:[0,1,2,3,4], remote:[0,2,4]}, off = [{kind:'vac', from:'2026-12-28', to:'2026-12-31'}, {kind:'fest', from:'2027-01-06'}];
  assert.equal(C.workStatus(work, {}, '2026-12-28', off), 'vac');
  assert.equal(C.workStatus(work, {}, '2026-12-31', off), 'vac');
  assert.equal(C.workStatus(work, {}, '2027-01-04', off), 'remote');
  assert.equal(C.workStatus(work, {}, '2027-01-06', off), 'fest');
  assert.equal(C.workStatus(work, {}, '2027-01-02', off), null);            // sábado
  assert.equal(C.workStatus(work, {'2026-12-29':'office'}, '2026-12-29', off), 'office');
  assert.equal(C.nextWork('vac', 'vac'), 'office');
  assert.equal(C.nextWork('remote', 'vac'), 'vac');
  assert.equal(C.nextWork('off', 'office'), 'office');
  assert.equal(C.nextWork(null, null), 'office');
  assert.equal(C.nextWork('remote', null), null);
});

test('plan de estudio: los días libres llevan los bloques de fin de semana', () => {
  const C = require('../core.js');
  const ex = [{id:'a', kind:'examen', date:'2027-01-04', topics: Array.from({length:12}, (_, i) => ({id:'t' + i, name:'T' + i, done:false}))}];
  const free = new Set(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']);
  const p = C.studyPlan(ex, {today:'2026-12-28', weekday:1, weekend:3, lead:21, pace:false, free: ds => free.has(ds) || C.weekday(ds) >= 5});
  assert.equal(p.days['2026-12-28'].length, 3);
  assert.deepEqual(p.missing, {});
});

test('retos: racha, medallas y lo que aún se puede conseguir', () => {
  const C = require('../core.js');
  const ch = {start:'2026-12-01', days:10};
  const done = new Set(['2026-12-01','2026-12-02','2026-12-03','2026-12-05','2026-12-06']);
  let s = C.challengeStats(ch, d => done.has(d), '2026-12-06');
  assert.equal(s.status, 'active'); assert.equal(s.done, 5); assert.equal(s.streak, 2); assert.equal(s.best, 3); assert.equal(s.medal, null);
  assert.equal(s.reachable, 'plata');                                     // 5 + 4 restantes = 9 de 10
  s = C.challengeStats(ch, d => done.has(d), '2026-12-07');                 // hoy sin marcar: la racha sigue viva
  assert.equal(s.streak, 2);
  for (const d of ['2026-12-07','2026-12-08','2026-12-09','2026-12-10']) done.add(d);
  s = C.challengeStats(ch, d => done.has(d), '2026-12-15');
  assert.equal(s.status, 'finished'); assert.equal(s.done, 9); assert.equal(s.medal, 'plata');
  done.add('2026-12-04');
  assert.equal(C.challengeStats(ch, d => done.has(d), '2026-12-10').medal, 'oro');
  assert.equal(C.challengeStats(ch, () => false, '2026-11-20').status, 'upcoming');
  assert.equal(C.challengeStats({start:'2026-12-01', days:10}, d => d <= '2026-12-05', '2026-12-15').medal, null); // 50 %
});
