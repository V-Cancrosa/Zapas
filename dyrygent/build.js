#!/usr/bin/env node
'use strict';
// Skleja dyrygent/src/* w jeden plik dist/Dyrygent.gs do wklejenia na script.google.com.
// Użycie: node dyrygent/build.js <ID_ARKUSZA>
const fs = require('node:fs');
const path = require('node:path');
const { KOLEJNOSC, SRC } = require('./test/_zaladuj');

const id = process.argv[2];
if (!id) {
  console.error('Podaj ID arkusza: node dyrygent/build.js <ID_ARKUSZA>');
  process.exit(1);
}

const czesci = KOLEJNOSC.map((plik) => {
  const tresc = fs.readFileSync(path.join(SRC, plik), 'utf8');
  return '// ===== ' + plik + ' =====\n' + tresc.trim() + '\n';
});
let wynik = '// Dyrygent Dysków — wygenerowane przez dyrygent/build.js. Nie edytuj ręcznie.\n' +
  '// Funkcje do uruchamiania: spis, wykonaj, cofnij.\n\n' + czesci.join('\n');
wynik = wynik.replace(/__ID_ARKUSZA__/g, id.replace(/'/g, ''));

const dist = process.env.DYRYGENT_DIST || path.join(__dirname, '..', 'dist');
fs.mkdirSync(dist, { recursive: true });
const cel = path.join(dist, 'Dyrygent.gs');
fs.writeFileSync(cel, wynik);
console.log('Zapisano ' + cel);
