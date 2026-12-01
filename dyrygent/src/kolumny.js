// Dyrygent Dysków: stałe wspólne dla całego skryptu.
// Uwaga: w plikach src używamy `var` i `function`, bo Apps Script łączy pliki w jeden zasięg globalny.

var KOLUMNY_PLIKI = ['konto', 'id', 'nazwa', 'typ', 'rozmiar', 'zmodyfikowano', 'folder_teraz',
  'id_folderu_teraz', 'luzem', 'duplikat_z', 'folder_docelowy', 'uzasadnienie', 'decyzja', 'status'];
var KOLUMNY_DZIENNIK = ['czas', 'konto', 'akcja', 'id', 'nazwa', 'skad_id', 'skad_sciezka',
  'dokad_id', 'dokad_sciezka', 'cofnieto'];
var KOLUMNY_KONTA = ['konto', 'ostatni_spis', 'ostatnie_wykonanie'];

var K = {};
KOLUMNY_PLIKI.forEach(function (nazwa, i) { K[nazwa] = i; });
var KD = {};
KOLUMNY_DZIENNIK.forEach(function (nazwa, i) { KD[nazwa] = i; });

var MIME_FOLDER = 'application/vnd.google-apps.folder';
var POZA_MOJ_DYSK = '(poza Mój Dysk)';
var STATUS = {
  PRZENIESIONY: 'przeniesiony',
  RUSZONY: 'pominięty: plik ruszony od spisu',
  PUSTY: 'pusty (brak własnych plików)'
};

function blad(opis) {
  return 'błąd: ' + opis;
}
