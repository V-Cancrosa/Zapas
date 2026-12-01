'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { zaladuj } = require('./_zaladuj');
const { fakeDrive } = require('./_fakeDrive');
const g = zaladuj();

function zad(id, cel, skadId = 'R', wiersz = 0) {
  return { wiersz, id, nazwa: id, czyFolder: false, skadId, skadSciezka: '/', cel };
}
const opcje = (zdazy = () => true) => ({ konto: 'ja@x', teraz: () => 'T', czyZdaze: zdazy });

test('przenosi do nowej ścieżki, tworzy foldery i wpis w dzienniku', () => {
  const d = fakeDrive({ p1: { nazwa: 'p1', rodzic: 'R' }, p2: { nazwa: 'p2', rodzic: 'R' } });
  const r = g.wykonajZadania([zad('p1', '/RPG/Fallout', 'R', 0), zad('p2', '/RPG/Fallout', 'R', 1)], d, opcje());
  assert.equal(d.utworzone, 2, 'cache: foldery tworzone raz');
  const fallout = d.rodzicId('p1');
  assert.equal(d.drzewo[fallout].nazwa, 'Fallout');
  assert.equal(d.rodzicId('p2'), fallout);
  assert.deepEqual([...r.wyniki.map(w => ({ ...w }))], [{ wiersz: 0, id: 'p1', status: 'przeniesiony' }, { wiersz: 1, id: 'p2', status: 'przeniesiony' }]);
  assert.equal(r.dziennik.length, 2);
  assert.deepEqual([...r.dziennik[0]], ['T', 'ja@x', 'przeniesienie', 'p1', 'p1', 'R', '/', fallout, '/RPG/Fallout', '']);
  assert.equal(r.zostalo, 0);
});

test('używa istniejącego folderu o tej nazwie', () => {
  const d = fakeDrive({ fR: { nazwa: 'RPG', rodzic: 'R', folder: true }, p1: { nazwa: 'p1', rodzic: 'R' } });
  g.wykonajZadania([zad('p1', '/RPG')], d, opcje());
  assert.equal(d.utworzone, 0);
  assert.equal(d.rodzicId('p1'), 'fR');
});

test('plik ruszony od spisu nie jest przenoszony (RF1)', () => {
  const d = fakeDrive({ X: { nazwa: 'X', rodzic: 'R', folder: true }, p1: { nazwa: 'p1', rodzic: 'X' } });
  const r = g.wykonajZadania([zad('p1', '/Z', 'R')], d, opcje());
  assert.equal(d.wywolaniaPrzenies, 0);
  assert.equal(r.wyniki[0].status, 'pominięty: plik ruszony od spisu');
  assert.equal(r.dziennik.length, 0);
});

test('błąd jednego zadania nie zatrzymuje kolejnych', () => {
  const d = fakeDrive({ p1: { nazwa: 'p1', rodzic: 'R' }, p2: { nazwa: 'p2', rodzic: 'R' } });
  d.rzucPrzy = 'p1';
  const r = g.wykonajZadania([zad('p1', '/Z', 'R', 0), zad('p2', '/Z', 'R', 1)], d, opcje());
  assert.equal(r.wyniki[0].status, 'błąd: brak uprawnień');
  assert.equal(r.wyniki[1].status, 'przeniesiony');
});

test('przerwanie po przekroczeniu czasu', () => {
  const d = fakeDrive({ p1: { nazwa: 'p1', rodzic: 'R' }, p2: { nazwa: 'p2', rodzic: 'R' }, p3: { nazwa: 'p3', rodzic: 'R' } });
  let n = 0;
  const r = g.wykonajZadania([zad('p1', '/Z', 'R', 0), zad('p2', '/Z', 'R', 1), zad('p3', '/Z', 'R', 2)], d, opcje(() => n++ < 1));
  assert.equal(r.wyniki.length, 1);
  assert.equal(r.zostalo, 2);
});

test('poKazdym wołane zaraz po każdym zadaniu, przed następnym ruchem (I2)', () => {
  const d = fakeDrive({ p1: { nazwa: 'p1', rodzic: 'R' }, p2: { nazwa: 'p2', rodzic: 'R' } });
  const zapis = [];
  g.wykonajZadania([zad('p1', '/Z', 'R', 0), zad('p2', '/Z', 'R', 1)], d, {
    ...opcje(), poKazdym: (wynik, wpis) => zapis.push([wynik.wiersz, wynik.status, wpis ? wpis[3] : null, d.wywolaniaPrzenies]),
  });
  assert.deepEqual(zapis, [[0, 'przeniesiony', 'p1', 1], [1, 'przeniesiony', 'p2', 2]]);
});
