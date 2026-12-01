'use strict';
// Ładuje pliki src/* do jednego kontekstu vm, tak jak Apps Script łączy pliki projektu.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KOLEJNOSC = ['kolumny.js', 'sciezki.js', 'spis.js', 'plan.js', 'wykonaj.js', 'cofnij.js', 'gas.js'];
const SRC = path.join(__dirname, '..', 'src');

function zaladuj() {
  const ctx = vm.createContext({});
  for (const plik of KOLEJNOSC) {
    const p = path.join(SRC, plik);
    if (!fs.existsSync(p)) continue;
    vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p });
  }
  return ctx;
}

module.exports = { zaladuj, KOLEJNOSC, SRC };
