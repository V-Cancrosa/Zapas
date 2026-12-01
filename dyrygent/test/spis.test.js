'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { zaladuj } = require('./_zaladuj');
const g = zaladuj();

const mapa = { fA: { nazwa: 'A', rodzicId: 'R' } };
const FOLDER = 'application/vnd.google-apps.folder';
function meta(id, nazwa, rozmiar, rodzicId, typ) {
  return { id, nazwa, typ: typ || 'application/pdf', rozmiar, zmodyfikowano: new Date('2026-01-02T03:04:05Z'), rodzicId };
}

test('wiersz pliku luzem', () => {
  const w = g.wierszSpisu(meta('p1', 'x.pdf', 100, 'R'), 'a@b', mapa, 'R');
  assert.equal(w.length, 14);
  assert.equal(w[g.K.konto], 'a@b');
  assert.equal(w[g.K.folder_teraz], '/');
  assert.equal(w[g.K.luzem], 'TAK');
  assert.equal(w[g.K.id_folderu_teraz], 'R');
  assert.equal(w[g.K.zmodyfikowano], '2026-01-02T03:04:05.000Z');
  assert.equal(w[g.K.status], '');
  assert.equal(w[g.K.decyzja], '');
});

test('wiersz pliku w folderze', () => {
  const w = g.wierszSpisu(meta('p1', 'x.pdf', 100, 'fA'), 'a@b', mapa, 'R');
  assert.equal(w[g.K.folder_teraz], '/A');
  assert.equal(w[g.K.luzem], '');
});

test('duplikaty: ta sama nazwa i rozmiar wskazują na pierwszy', () => {
  const w = ['p1', 'p2', 'p3'].map(id => g.wierszSpisu(meta(id, 'x.pdf', 100, 'R'), 'a', mapa, 'R'));
  g.oznaczDuplikaty(w);
  assert.equal(w[0][g.K.duplikat_z], '');
  assert.equal(w[1][g.K.duplikat_z], 'p1');
  assert.equal(w[2][g.K.duplikat_z], 'p1');
});

test('duplikaty: inny rozmiar to nie duplikat', () => {
  const w = [g.wierszSpisu(meta('p1', 'x.pdf', 100, 'R'), 'a', mapa, 'R'),
    g.wierszSpisu(meta('p2', 'x.pdf', 200, 'R'), 'a', mapa, 'R')];
  g.oznaczDuplikaty(w);
  assert.equal(w[1][g.K.duplikat_z], '');
});

test('duplikaty: foldery o tej samej nazwie pomijane', () => {
  const w = [g.wierszSpisu(meta('f1', 'Nowy', 0, 'R', FOLDER), 'a', mapa, 'R'),
    g.wierszSpisu(meta('f2', 'Nowy', 0, 'R', FOLDER), 'a', mapa, 'R')];
  g.oznaczDuplikaty(w);
  assert.equal(w[1][g.K.duplikat_z], '');
});

test('puste foldery', () => {
  const w = [g.wierszSpisu(meta('fA', 'A', 0, 'R', FOLDER), 'a', mapa, 'R'),
    g.wierszSpisu(meta('fB', 'B', 0, 'R', FOLDER), 'a', mapa, 'R'),
    g.wierszSpisu(meta('p1', 'x.pdf', 1, 'fA'), 'a', mapa, 'R')];
  g.oznaczPuste(w);
  assert.equal(w[0][g.K.status], '');
  assert.equal(w[1][g.K.status], 'pusty');
  assert.equal(w[2][g.K.status], '');
});
