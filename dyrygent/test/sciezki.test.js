'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { zaladuj } = require('./_zaladuj');
const g = zaladuj();

test('stałe kolumn', () => {
  assert.equal(g.K.konto, 0);
  assert.equal(g.K.status, 13);
  assert.equal(g.KOLUMNY_PLIKI.length, 14);
  assert.equal(g.blad('x'), 'błąd: x');
});

test('normalizujSciezke', () => {
  assert.equal(g.normalizujSciezke('RPG/X'), '/RPG/X');
  assert.equal(g.normalizujSciezke('/RPG//X/'), '/RPG/X');
  assert.equal(g.normalizujSciezke('  /A/ '), '/A');
  assert.equal(g.normalizujSciezke(''), '/');
  assert.equal(g.normalizujSciezke('/'), '/');
});

test('polaczSciezke', () => {
  assert.equal(g.polaczSciezke('/', 'A'), '/A');
  assert.equal(g.polaczSciezke('/A', 'B'), '/A/B');
});

test('czyWewnatrz', () => {
  assert.equal(g.czyWewnatrz('/A/B', '/A'), true);
  assert.equal(g.czyWewnatrz('/A', '/A'), true);
  assert.equal(g.czyWewnatrz('/AB', '/A'), false);
});

test('sciezkaFolderu', () => {
  const mapa = g.zbudujMapeFolderow([
    { id: 'f1', nazwa: 'A', rodzicId: 'R' },
    { id: 'f2', nazwa: 'B', rodzicId: 'f1' },
    { id: 'f3', nazwa: 'C', rodzicId: 'obcy' },
    { id: 'p1', nazwa: 'P', rodzicId: 'p2' },
    { id: 'p2', nazwa: 'Q', rodzicId: 'p1' },
  ]);
  assert.equal(g.sciezkaFolderu('f2', mapa, 'R'), '/A/B');
  assert.equal(g.sciezkaFolderu('R', mapa, 'R'), '/');
  assert.equal(g.sciezkaFolderu('f3', mapa, 'R'), '(poza Mój Dysk)');
  assert.equal(g.sciezkaFolderu('p1', mapa, 'R'), '(poza Mój Dysk)');
});

test('bloki: ciągłe zakresy indeksów (do usuwania wierszy od dołu)', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(g.bloki([7, 2, 3, 4, 9, 8]))), [{ start: 7, n: 3 }, { start: 2, n: 3 }]);
  assert.deepEqual(JSON.parse(JSON.stringify(g.bloki([]))), []);
});
