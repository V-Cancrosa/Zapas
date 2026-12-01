'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { zaladuj } = require('./_zaladuj');
const g = zaladuj();
const FOLDER = 'application/vnd.google-apps.folder';

function wiersz(o) {
  const w = g.KOLUMNY_PLIKI.map(() => '');
  w[g.K.konto] = o.konto || 'ja@x';
  w[g.K.id] = o.id;
  w[g.K.nazwa] = o.nazwa || o.id;
  w[g.K.typ] = o.folder ? FOLDER : 'application/pdf';
  w[g.K.folder_teraz] = o.gdzie || '/';
  w[g.K.id_folderu_teraz] = o.rodzic || 'R';
  w[g.K.folder_docelowy] = o.cel || '';
  w[g.K.decyzja] = o.decyzja || '';
  w[g.K.status] = o.status || '';
  return w;
}

test('celZDecyzji: normalizacja decyzji (RF5)', () => {
  assert.deepEqual({ ...g.celZDecyzji(' ok ', 'RPG') }, { cel: '/RPG', blad: null });
  assert.equal(g.celZDecyzji('Ok', '').blad, 'OK bez folderu docelowego');
  assert.deepEqual({ ...g.celZDecyzji('NIE', '/X') }, { cel: null, blad: null });
  assert.deepEqual({ ...g.celZDecyzji('', '/X') }, { cel: null, blad: null });
  assert.equal(g.celZDecyzji('RPG//X/', '').cel, '/RPG/X');
  assert.equal(g.celZDecyzji('tak', '/X').blad, 'nieznana decyzja');
});

test('cudze konto i wypełniony status są pomijane (RF4)', () => {
  const w = [
    wiersz({ id: 'a', konto: 'inny@x', cel: '/Z', decyzja: 'OK' }),
    wiersz({ id: 'b', cel: '/Z', decyzja: 'OK', status: 'przeniesiony' }),
    wiersz({ id: 'c', cel: '/Z', decyzja: 'OK' }),
  ];
  const r = g.wybierzZadania(w, 'ja@x');
  assert.deepEqual([...r.zadania.map(z => z.id)], ['c']);
  assert.equal(r.bledy.length, 0);
  const z = r.zadania[0];
  assert.equal(z.wiersz, 2);
  assert.equal(z.cel, '/Z');
  assert.equal(z.skadId, 'R');
  assert.equal(z.skadSciezka, '/');
  assert.equal(z.czyFolder, false);
});

test('foldery przed plikami', () => {
  const w = [
    wiersz({ id: 'p', cel: '/Z', decyzja: 'OK' }),
    wiersz({ id: 'f', folder: true, cel: '/Y', decyzja: 'OK' }),
  ];
  const r = g.wybierzZadania(w, 'ja@x');
  assert.deepEqual([...r.zadania.map(z => z.id)], ['f', 'p']);
  assert.equal(r.zadania[0].czyFolder, true);
});

test('folder z celem wewnątrz siebie (RF3)', () => {
  const w = [wiersz({ id: 'f', nazwa: 'A', folder: true, decyzja: '/A/B' })];
  const r = g.wybierzZadania(w, 'ja@x');
  assert.equal(r.zadania.length, 0);
  assert.deepEqual([...r.bledy.map(b => ({ ...b }))], [{ wiersz: 0, status: 'błąd: cel wewnątrz przenoszonego folderu' }]);
});

test('konflikt z przeniesieniem folderu (RF2)', () => {
  const w = [
    wiersz({ id: 'f', nazwa: 'A', folder: true, cel: '/Z', decyzja: 'OK' }),
    wiersz({ id: 'p', gdzie: '/A/sub', rodzic: 's', cel: '/Q', decyzja: 'OK' }),
    wiersz({ id: 'q', gdzie: '/AB', rodzic: 't', cel: '/Q', decyzja: 'OK' }),
  ];
  const r = g.wybierzZadania(w, 'ja@x');
  assert.deepEqual([...r.zadania.map(z => z.id)], ['f', 'q']);
  assert.deepEqual([...r.bledy.map(b => ({ ...b }))], [{ wiersz: 1, status: 'błąd: konflikt z przeniesieniem folderu A' }]);
});

test('nieznana decyzja trafia do błędów', () => {
  const r = g.wybierzZadania([wiersz({ id: 'p', decyzja: 'może' })], 'ja@x');
  assert.deepEqual([...r.bledy.map(b => ({ ...b }))], [{ wiersz: 0, status: 'błąd: nieznana decyzja' }]);
});

test('konflikt wykrywany po przodkach także poza Mój Dysk (I4)', () => {
  const w = [
    wiersz({ id: 'F', nazwa: 'F', folder: true, gdzie: '(poza Mój Dysk)', rodzic: 'obcy', cel: '/A', decyzja: 'OK' }),
    wiersz({ id: 'S', nazwa: 'S', folder: true, gdzie: '(poza Mój Dysk)', rodzic: 'F' }),
    wiersz({ id: 'p', gdzie: '(poza Mój Dysk)', rodzic: 'S', cel: '/B', decyzja: 'OK' }),
  ];
  const r = g.wybierzZadania(w, 'ja@x');
  assert.deepEqual([...r.zadania.map(z => z.id)], ['F']);
  assert.deepEqual([...r.bledy.map(b => ({ ...b }))], [{ wiersz: 2, status: 'błąd: konflikt z przeniesieniem folderu F' }]);
});

test('folder oznaczony jako pusty da się przenieść (I6)', () => {
  const w = [wiersz({ id: 'f', folder: true, cel: '/Z', decyzja: 'OK', status: 'pusty (brak własnych plików)' })];
  assert.deepEqual([...g.wybierzZadania(w, 'ja@x').zadania.map(z => z.id)], ['f']);
});
