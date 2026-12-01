'use strict';
// Test dymny adaptera: spis → decyzje → wykonaj → cofnij na udawanych usługach Google.
const test = require('node:test');
const assert = require('node:assert/strict');
const { zaladuj } = require('./_zaladuj');

function arkusz(naglowki) {
  const grid = [naglowki.slice()];
  const zakres = (r, c, nr = 1, nc = 1) => ({
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (grid[r - 1 + i] || [])[c - 1 + j] ?? '')),
    setValues: (v) => v.forEach((w, i) => w.forEach((x, j) => { (grid[r - 1 + i] ||= [])[c - 1 + j] = x; })),
    setValue: (x) => { (grid[r - 1] ||= [])[c - 1] = x; },
    clearContent: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (grid[r - 1 + i]) grid[r - 1 + i][c - 1 + j] = ''; },
  });
  return {
    grid,
    getLastRow: () => { let n = grid.length; while (n > 1 && grid[n - 1].every(x => x === '' || x == null)) n--; return n; },
    getRange: zakres,
    deleteRows: (start, n) => { grid.splice(start - 1, n); },
  };
}

function iterator(lista, start = 0) {
  let i = start;
  return { hasNext: () => i < lista.length, next: () => lista[i++], getContinuationToken: () => String(i) };
}

function swiat(g) {
  const elementy = {};
  function el(id, nazwa, rodzic, folder, mime = 'application/pdf', rozmiar = 10) {
    const e = {
      id, nazwa, rodzic, folder, kosz: false,
      getId: () => id, getName: () => e.nazwa, getMimeType: () => mime, getSize: () => rozmiar,
      getLastUpdated: () => new Date('2026-01-01T00:00:00Z'),
      getParents: () => iterator(e.rodzic ? [elementy[e.rodzic]] : []),
      moveTo: (f) => { if (swiat.przyRuchu) swiat.przyRuchu(id); e.rodzic = f.getId(); },
      isTrashed: () => e.kosz,
      getFoldersByName: (n) => iterator(Object.values(elementy).filter(x => x.folder && x.rodzic === id && x.nazwa === n)),
      createFolder: (n) => el('nowy-' + n, n, id, true),
    };
    elementy[id] = e;
    return e;
  }
  el('ROOT', 'Mój Dysk', null, true);
  el('fStare', 'Stare', 'ROOT', true);
  el('p1', 'fallout-notatki.pdf', 'ROOT', false);
  el('p2', 'skan.pdf', 'fStare', false);
  el('p3', 'skan.pdf', 'ROOT', false);

  const wlasne = () => Object.values(elementy).filter(e => e.id !== 'ROOT');
  const zakladki = {
    Pliki: arkusz(g.KOLUMNY_PLIKI), Dziennik: arkusz(g.KOLUMNY_DZIENNIK), Konta: arkusz(g.KOLUMNY_KONTA),
  };
  const logi = [];
  const props = {};
  Object.assign(g, {
    Session: { getEffectiveUser: () => ({ getEmail: () => 'test@x' }) },
    Logger: { log: (t) => logi.push(t) },
    PropertiesService: { getUserProperties: () => ({
      getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; },
    }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: (n) => zakladki[n] || null }) },
    DriveApp: {
      getRootFolder: () => elementy.ROOT,
      getFileById: (id) => { if (!elementy[id] || elementy[id].folder) throw new Error('nie plik'); return elementy[id]; },
      getFolderById: (id) => { if (!elementy[id] || !elementy[id].folder) throw new Error('nie folder'); return elementy[id]; },
      searchFolders: () => iterator(wlasne().filter(e => e.folder)),
      searchFiles: () => iterator(wlasne().filter(e => !e.folder)),
      continueFolderIterator: (t) => iterator(wlasne().filter(e => e.folder), Number(t)),
      continueFileIterator: (t) => iterator(wlasne().filter(e => !e.folder), Number(t)),
    },
  });
  return { elementy, zakladki, logi, props };
}

test('spis → wykonaj → cofnij na udawanym Dysku', () => {
  const g = zaladuj();
  const s = swiat(g);
  g.spis();
  const pliki = s.zakladki.Pliki.grid.slice(1).filter(w => w[0]);
  assert.equal(pliki.length, 4, s.logi.join('\n'));
  const wiersz = (id) => pliki.find(w => w[g.K.id] === id);
  assert.equal(wiersz('p2')[g.K.folder_teraz], '/Stare');
  assert.equal(wiersz('p1')[g.K.luzem], 'TAK');
  assert.equal(wiersz('p3')[g.K.duplikat_z] || wiersz('p2')[g.K.duplikat_z], wiersz('p3')[g.K.duplikat_z] ? 'p2' : 'p3');
  assert.equal(s.props.spis_faza, undefined);

  // decyzje: p1 do /RPG/Fallout, folder Stare w całości do /Archiwum
  const grid = s.zakladki.Pliki.grid;
  const r1 = grid.findIndex(w => w[g.K.id] === 'p1');
  const rS = grid.findIndex(w => w[g.K.id] === 'fStare');
  grid[r1][g.K.decyzja] = '/RPG/Fallout';
  grid[rS][g.K.folder_docelowy] = '/Archiwum';
  grid[rS][g.K.decyzja] = 'OK';
  g.wykonaj();
  assert.equal(s.elementy.p1.rodzic, 'nowy-Fallout', s.logi.join('\n'));
  assert.equal(s.elementy.fStare.rodzic, 'nowy-Archiwum');
  assert.equal(s.elementy.p2.rodzic, 'fStare');
  assert.equal(grid[r1][g.K.status], 'przeniesiony');
  assert.equal(s.zakladki.Dziennik.getLastRow(), 3);

  g.cofnij();
  assert.equal(s.elementy.p1.rodzic, 'ROOT', s.logi.join('\n'));
  assert.equal(s.elementy.fStare.rodzic, 'ROOT');
  assert.equal(s.zakladki.Dziennik.getLastRow(), 5);
});

function przygotuj() {
  const g = zaladuj();
  const s = swiat(g);
  swiat.przyRuchu = null;
  return { g, s, grid: s.zakladki.Pliki.grid };
}
const wierszId = (g, grid, id) => grid.findIndex(w => w[g.K.id] === id);

test('wykonaj zapisuje status po id, nawet gdy wiersze przesuną się w trakcie (I1)', () => {
  const { g, s, grid } = przygotuj();
  const obcy = g.KOLUMNY_PLIKI.map(() => ''); obcy[g.K.konto] = 'inny@x'; obcy[g.K.id] = 'obcy1';
  grid.splice(1, 0, obcy);
  g.spis();
  grid[wierszId(g, grid, 'p1')][g.K.decyzja] = '/A';
  grid[wierszId(g, grid, 'p3')][g.K.decyzja] = '/A';
  // inne konto w międzyczasie usuwa swój wiersz nad naszymi
  swiat.przyRuchu = (id) => { if (id === 'p1') grid.splice(wierszId(g, grid, 'obcy1'), 1); };
  g.wykonaj();
  assert.equal(grid[wierszId(g, grid, 'p1')][g.K.status], 'przeniesiony', s.logi.join('\n'));
  assert.equal(grid[wierszId(g, grid, 'p3')][g.K.status], 'przeniesiony');
  assert.equal(grid[wierszId(g, grid, 'fStare')][g.K.status], '');
});

test('dziennik zapisany przed kolejnym ruchem (I2)', () => {
  const { g, s, grid } = przygotuj();
  g.spis();
  grid[wierszId(g, grid, 'p1')][g.K.decyzja] = '/A';
  grid[wierszId(g, grid, 'p3')][g.K.decyzja] = '/A';
  const stanDziennika = [];
  swiat.przyRuchu = () => stanDziennika.push(s.zakladki.Dziennik.getLastRow());
  g.wykonaj();
  assert.deepEqual(stanDziennika, [1, 2]);
});

test('brak zakładki Dziennik: nic nie jest przenoszone (I2)', () => {
  const { g, s, grid } = przygotuj();
  g.spis();
  grid[wierszId(g, grid, 'p1')][g.K.decyzja] = '/A';
  delete s.zakladki.Dziennik;
  assert.throws(() => g.wykonaj(), /Dziennik/);
  assert.equal(s.elementy.p1.rodzic, 'ROOT');
});

test('ponowny spis: bez powtórzeń i z zachowanym niewykonanym planem (I3, I5)', () => {
  const { g, s, grid } = przygotuj();
  g.spis();
  grid[wierszId(g, grid, 'p1')][g.K.folder_docelowy] = '/RPG';
  grid[wierszId(g, grid, 'p1')][g.K.decyzja] = 'OK';
  // symulacja przerwanego spisu: faza 'pliki' bez tokenu, część wierszy już zapisana
  g.spis();
  s.props.spis_faza = 'pliki';
  const kopia = grid[wierszId(g, grid, 'p2')].slice();
  grid.push(kopia);
  g.spis();
  const moje = grid.slice(1).filter(w => String(w[g.K.konto]).startsWith('test@x'));
  assert.equal(moje.length, 4, JSON.stringify(moje.map(w => [w[0], w[1]])));
  assert.ok(moje.every(w => w[g.K.konto] === 'test@x'));
  assert.equal(grid[wierszId(g, grid, 'p1')][g.K.decyzja], 'OK');
  assert.equal(grid[wierszId(g, grid, 'p1')][g.K.folder_docelowy], '/RPG');
});
