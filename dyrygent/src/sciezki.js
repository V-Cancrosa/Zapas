// Dyrygent Dysków: operacje na ścieżkach. '/' oznacza Mój Dysk.

function normalizujSciezke(s) {
  var czesci = String(s == null ? '' : s).trim().split('/')
    .map(function (c) { return c.trim(); })
    .filter(function (c) { return c !== ''; });
  return '/' + czesci.join('/');
}

function polaczSciezke(rodzic, nazwa) {
  return rodzic === '/' ? '/' + nazwa : rodzic + '/' + nazwa;
}

function czyWewnatrz(sciezka, folder) {
  if (folder === '/') return true;
  return sciezka === folder || sciezka.indexOf(folder + '/') === 0;
}

function zbudujMapeFolderow(foldery) {
  var mapa = {};
  foldery.forEach(function (f) { mapa[f.id] = { nazwa: f.nazwa, rodzicId: f.rodzicId }; });
  return mapa;
}

function sciezkaFolderu(id, mapa, rootId) {
  var nazwy = [];
  var widziane = {};
  var biezacy = id;
  while (biezacy !== rootId) {
    var f = mapa[biezacy];
    if (!f || widziane[biezacy]) return POZA_MOJ_DYSK;
    widziane[biezacy] = true;
    nazwy.unshift(f.nazwa);
    biezacy = f.rodzicId;
  }
  return '/' + nazwy.join('/');
}

// Ciągłe zakresy indeksów, od końca: do usuwania wierszy arkusza bez przesuwania jeszcze nieusuniętych.
function bloki(indeksy) {
  var posortowane = indeksy.slice().sort(function (a, b) { return b - a; });
  var wynik = [];
  posortowane.forEach(function (i) {
    var ostatni = wynik[wynik.length - 1];
    if (ostatni && ostatni.start === i + 1) { ostatni.start = i; ostatni.n++; } else { wynik.push({ start: i, n: 1 }); }
  });
  return wynik;
}
