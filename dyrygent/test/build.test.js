'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { KOLEJNOSC } = require('./_zaladuj');

const BUILD = path.join(__dirname, '..', 'build.js');

function zbuduj(args) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'dyrygent-'));
  const r = spawnSync(process.execPath, [BUILD, ...args], { env: { ...process.env, DYRYGENT_DIST: out }, encoding: 'utf8' });
  const plik = path.join(out, 'Dyrygent.gs');
  return { r, tresc: fs.existsSync(plik) ? fs.readFileSync(plik, 'utf8') : null };
}

test('build wpisuje ID arkusza', () => {
  const { r, tresc } = zbuduj(['abc']);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(tresc.includes("'abc'"));
  assert.ok(!tresc.includes('__ID_ARKUSZA__'));
});

test('build zawiera wszystkie pliki źródłowe', () => {
  const { tresc } = zbuduj(['abc']);
  for (const plik of KOLEJNOSC) assert.ok(tresc.includes('// ===== ' + plik), plik);
});

test('w zbudowanym skrypcie nie ma poleceń usuwania', () => {
  const { tresc } = zbuduj(['abc']);
  for (const zakazane of ['setTrashed', 'removeFile', 'removeFolder', 'Files.remove']) {
    assert.ok(!tresc.includes(zakazane), zakazane);
  }
});

test('build bez ID kończy się błędem', () => {
  const { r } = zbuduj([]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Podaj ID arkusza/);
});
