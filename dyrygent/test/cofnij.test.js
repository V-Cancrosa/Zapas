'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { zaladuj } = require('./_zaladuj');
const { fakeDrive } = require('./_fakeDrive');
const g = zaladuj();

// czas, konto, akcja, id, nazwa, skad_id, skad_sciezka, dokad_id, dokad_sciezka, cofnieto
const dziennik = [
  ['2026-12-01T10:00:00Z', 'ja@x', 'przeniesienie', 'p0', 'p0', 'R', '/', 'Z', '/Z', ''],
  ['2026-12-01T11:00:00Z', 'ja@x', 'przeniesienie', 'p1', 'p1', 'R', '/', 'Z', '/Z', ''],
  ['2026-12-01T11:01:00Z', 'inny@x', 'przeniesienie', 'q', 'q', 'R', '/', 'Z', '/Z', ''],
  ['2026-12-01T11:02:00Z', 'ja@x', 'przeniesienie', 'p2', 'p2', 'R', '/', 'Z', '/Z', ''],
  ['2026-12-01T11:03:00Z', 'ja@x', 'cofnięcie', 'p9', 'p9', 'Z', '/Z', 'R', '/', ''],
  ['2026-12-01T11:04:00Z', 'ja@x', 'przeniesienie', 'p3', 'p3', 'R', '/', 'Z', '/Z', '2026-12-01T12:00:00Z'],
];

test('zadaniaCofniecia: własne przeniesienia od chwili, odwrotnie', () => {
  const z = g.zadaniaCofniecia(dziennik, 'ja@x', '2026-12-01T11:00:00Z');
  assert.deepEqual([...z.map(x => x.id)], ['p2', 'p1']);
  assert.deepEqual([...z.map(x => x.indeks)], [3, 1]);
  assert.equal(z[0].skadId, 'Z');
  assert.equal(z[0].celId, 'R');
  assert.equal(z[0].cel, '/');
});

test('wykonajCofniecie przywraca rodzica i oznacza wiersze', () => {
  const d = fakeDrive({ Z: { nazwa: 'Z', rodzic: 'R', folder: true }, p1: { nazwa: 'p1', rodzic: 'Z' }, p2: { nazwa: 'p2', rodzic: 'Z' } });
  const z = g.zadaniaCofniecia(dziennik, 'ja@x', '2026-12-01T11:00:00Z');
  const r = g.wykonajCofniecie(z, d, { konto: 'ja@x', teraz: () => 'T', czyZdaze: () => true });
  assert.equal(d.rodzicId('p1'), 'R');
  assert.equal(d.rodzicId('p2'), 'R');
  assert.deepEqual([...r.oznaczCofniete], [3, 1]);
  assert.deepEqual([...r.dziennik[0]], ['T', 'ja@x', 'cofnięcie', 'p2', 'p2', 'Z', '/Z', 'R', '/', '']);
});

test('wykonajCofniecie pomija plik ruszony po przeniesieniu', () => {
  const d = fakeDrive({ Z: { nazwa: 'Z', rodzic: 'R', folder: true }, Y: { nazwa: 'Y', rodzic: 'R', folder: true }, p1: { nazwa: 'p1', rodzic: 'Y' } });
  const z = g.zadaniaCofniecia([dziennik[1]], 'ja@x', '2026-12-01T00:00:00Z');
  const r = g.wykonajCofniecie(z, d, { konto: 'ja@x', teraz: () => 'T', czyZdaze: () => true });
  assert.equal(d.rodzicId('p1'), 'Y');
  assert.equal(r.oznaczCofniete.length, 0);
  assert.equal(r.pominiete.length, 1);
});
