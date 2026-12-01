// Dyrygent Dysków: adapter Google Apps Script. Funkcje do uruchamiania: spis, wykonaj, cofnij, cofnijOd.

var ID_ARKUSZA = '__ID_ARKUSZA__';
var BUDZET_MS = 5 * 60 * 1000;
var ZAPYTANIE_WLASNE = "'me' in owners and trashed = false";
var PARTIA = 200;

// ---------- pomocnicze ----------

function konto_() { return Session.getEffectiveUser().getEmail(); }
function teraz_() { return new Date().toISOString(); }
function log_(tekst) { Logger.log(tekst); }

function zegar_() {
  var start = Date.now();
  return function () { return Date.now() - start < BUDZET_MS; };
}

function zakladka_(nazwa) {
  var sh = SpreadsheetApp.openById(ID_ARKUSZA).getSheetByName(nazwa);
  if (!sh) throw new Error('Brak zakładki „' + nazwa + '” w arkuszu sterującym');
  return sh;
}

function wartosc_(v) {
  return v && typeof v.toISOString === 'function' ? v.toISOString() : v;
}

function wczytaj_(sh, ileKolumn) {
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, ileKolumn).getValues().map(function (w) { return w.map(wartosc_); });
}

function dopisz_(sh, wiersze, ileKolumn) {
  if (!wiersze.length) return;
  sh.getRange(sh.getLastRow() + 1, 1, wiersze.length, ileKolumn).setValues(wiersze);
}

function ustawKonto_(kolumna, wartosc) {
  var sh = zakladka_('Konta');
  var konto = konto_();
  var dane = wczytaj_(sh, KOLUMNY_KONTA.length);
  var kol = KOLUMNY_KONTA.indexOf(kolumna);
  for (var i = 0; i < dane.length; i++) {
    if (dane[i][0] === konto) { sh.getRange(i + 2, kol + 1).setValue(wartosc); return; }
  }
  var nowy = KOLUMNY_KONTA.map(function () { return ''; });
  nowy[0] = konto;
  nowy[kol] = wartosc;
  dopisz_(sh, [nowy], KOLUMNY_KONTA.length);
}

function odczytajKonto_(kolumna) {
  var konto = konto_();
  var dane = wczytaj_(zakladka_('Konta'), KOLUMNY_KONTA.length);
  var kol = KOLUMNY_KONTA.indexOf(kolumna);
  for (var i = 0; i < dane.length; i++) if (dane[i][0] === konto) return String(dane[i][kol] || '');
  return '';
}

function pierwszyRodzic_(element) {
  var it = element.getParents();
  return it.hasNext() ? it.next().getId() : '';
}

// ---------- interfejs `drive` dla wykonaj.js / cofnij.js ----------

function drive_() {
  var root = null;
  function element(id, czyFolder) {
    if (czyFolder) return DriveApp.getFolderById(id);
    try { return DriveApp.getFileById(id); } catch (e) { return DriveApp.getFolderById(id); }
  }
  return {
    rootId: function () { if (!root) root = DriveApp.getRootFolder().getId(); return root; },
    rodzicId: function (id) { return pierwszyRodzic_(element(id, false)); },
    przenies: function (id, czyFolder, folderId) { element(id, czyFolder).moveTo(DriveApp.getFolderById(folderId)); },
    znajdzPodfolder: function (rodzicId, nazwa) {
      var it = DriveApp.getFolderById(rodzicId).getFoldersByName(nazwa);
      while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f.getId(); }
      return null;
    },
    utworzFolder: function (rodzicId, nazwa) { return DriveApp.getFolderById(rodzicId).createFolder(nazwa).getId(); }
  };
}

// ---------- zapisy do arkusza po id (wiersze mogą się przesuwać, gdy inne konta robią spis) ----------

var DOPISEK_STARY = ' (stary spis)';

function usunWiersze_(sh, indeksy) {
  bloki(indeksy).forEach(function (b) { sh.deleteRows(b.start + 2, b.n); });
}

function zapiszStatus_(sh, konto, id, status) {
  var n = sh.getLastRow() - 1;
  if (n < 1) return;
  var klucze = sh.getRange(2, K.konto + 1, n, 2).getValues(); // konto, id
  for (var i = 0; i < klucze.length; i++) {
    if (klucze[i][0] === konto && klucze[i][1] === id) { sh.getRange(i + 2, K.status + 1).setValue(status); return; }
  }
}

// ---------- spis ----------

function spis() {
  var props = PropertiesService.getUserProperties();
  var faza = props.getProperty('spis_faza') || 'start';
  var token = props.getProperty('spis_token');
  var konto = konto_();
  var czyZdaze = zegar_();
  var sh = zakladka_('Pliki');
  var ile = KOLUMNY_PLIKI.length;
  var rootId = DriveApp.getRootFolder().getId();

  while (true) {
    if (faza === 'start') {
      // Stary spis tego konta zostaje oznaczony (nie usunięty), żeby przenieść z niego niewykonany plan.
      var stare = [];
      wczytaj_(sh, ile).forEach(function (w, i) { if (w[K.konto] === konto) stare.push(i); });
      bloki(stare).forEach(function (b) {
        var wart = [];
        for (var j = 0; j < b.n; j++) wart.push([konto + DOPISEK_STARY]);
        sh.getRange(b.start + 2, K.konto + 1, b.n, 1).setValues(wart);
      });
      faza = 'foldery';
      token = null;
      props.setProperty('spis_faza', faza);
      props.deleteProperty('spis_token');
      continue;
    }

    if (faza === 'foldery' || faza === 'pliki') {
      var czyFoldery = faza === 'foldery';
      var mapa = czyFoldery ? {} : mapaZArkusza_(sh, konto);
      var it = token
        ? (czyFoldery ? DriveApp.continueFolderIterator(token) : DriveApp.continueFileIterator(token))
        : (czyFoldery ? DriveApp.searchFolders(ZAPYTANIE_WLASNE) : DriveApp.searchFiles(ZAPYTANIE_WLASNE));
      var partia = [];
      var zrzuc = function () {
        dopisz_(sh, partia, ile);
        partia = [];
        props.setProperty('spis_token', it.getContinuationToken());
      };
      while (it.hasNext()) {
        if (!czyZdaze()) {
          zrzuc();
          log_('Nie zdążyłem — uruchom spis ponownie (faza: ' + faza + ').');
          return;
        }
        var e = it.next();
        partia.push(wierszSpisu({
          id: e.getId(),
          nazwa: e.getName(),
          typ: czyFoldery ? MIME_FOLDER : e.getMimeType(),
          rozmiar: czyFoldery ? 0 : e.getSize(),
          zmodyfikowano: e.getLastUpdated(),
          rodzicId: pierwszyRodzic_(e)
        }, konto, mapa, rootId));
        if (partia.length >= PARTIA) zrzuc();
      }
      dopisz_(sh, partia, ile);
      faza = czyFoldery ? 'pliki' : 'koniec';
      token = null;
      props.setProperty('spis_faza', faza);
      props.deleteProperty('spis_token');
      if (!czyZdaze()) { log_('Nie zdążyłem — uruchom spis ponownie (faza: ' + faza + ').'); return; }
      continue;
    }

    // faza 'koniec': bez powtórzeń, ścieżki od nowa, plan ze starego spisu, duplikaty, puste foldery
    var dane = wczytaj_(sh, ile);
    var indeksyStare = [], indeksyNowe = [];
    dane.forEach(function (w, i) {
      if (w[K.konto] === konto + DOPISEK_STARY) indeksyStare.push(i);
      else if (w[K.konto] === konto) indeksyNowe.push(i);
    });
    var stareWiersze = indeksyStare.map(function (i) { return dane[i]; });
    var moje = bezPowtorzen(indeksyNowe.map(function (i) { return dane[i].slice(); }));
    var mapaKoncowa = mapaZArkusza_(sh, konto, moje);
    moje.forEach(function (w) {
      w[K.folder_teraz] = sciezkaFolderu(w[K.id_folderu_teraz], mapaKoncowa, rootId);
      w[K.luzem] = w[K.id_folderu_teraz] === rootId ? 'TAK' : '';
      w[K.duplikat_z] = '';
      w[K.status] = '';
    });
    przeniesPlan(stareWiersze, moje);
    oznaczDuplikaty(moje);
    oznaczPuste(moje);
    usunWiersze_(sh, indeksyStare.concat(indeksyNowe));
    dopisz_(sh, moje, ile);
    ustawKonto_('ostatni_spis', teraz_());
    props.deleteProperty('spis_faza');
    props.deleteProperty('spis_token');
    log_('Spis zakończony: ' + moje.length + ' pozycji dla ' + konto + '.');
    return;
  }
}

function mapaZArkusza_(sh, konto, dane) {
  var wiersze = dane || wczytaj_(sh, KOLUMNY_PLIKI.length);
  return zbudujMapeFolderow(wiersze
    .filter(function (w) { return w[K.konto] === konto && w[K.typ] === MIME_FOLDER; })
    .map(function (w) { return { id: w[K.id], nazwa: w[K.nazwa], rodzicId: w[K.id_folderu_teraz] }; }));
}

// ---------- wykonaj ----------

function wykonaj() {
  var sh = zakladka_('Pliki');
  var shDziennik = zakladka_('Dziennik');
  zakladka_('Konta');
  var props = PropertiesService.getUserProperties();
  var start = props.getProperty('wykonaj_start') || teraz_();
  props.setProperty('wykonaj_start', start);
  var konto = konto_();
  var dane = wczytaj_(sh, KOLUMNY_PLIKI.length);

  var plan = wybierzZadania(dane, konto);
  plan.bledy.forEach(function (b) { zapiszStatus_(sh, konto, dane[b.wiersz][K.id], b.status); });
  var r = wykonajZadania(plan.zadania, drive_(), {
    konto: konto,
    teraz: teraz_,
    czyZdaze: zegar_(),
    poKazdym: function (wynik, wpis) {
      if (wpis) dopisz_(shDziennik, [wpis], KOLUMNY_DZIENNIK.length);
      zapiszStatus_(sh, konto, wynik.id, wynik.status);
    }
  });
  ustawKonto_('ostatnie_wykonanie', start);

  var policz = function (warunek) { return r.wyniki.filter(function (x) { return warunek(x.status); }).length; };
  log_('Przeniesione: ' + policz(function (s) { return s === STATUS.PRZENIESIONY; }) +
    ', pominięte: ' + policz(function (s) { return s === STATUS.RUSZONY; }) +
    ', błędy: ' + (plan.bledy.length + policz(function (s) { return s.indexOf('błąd') === 0; })) +
    ', zostało: ' + r.zostalo + '.');
  if (r.zostalo > 0) {
    log_('Nie zdążyłem — uruchom wykonaj ponownie.');
  } else {
    props.deleteProperty('wykonaj_start');
  }
}

// ---------- cofnij ----------

function cofnij() {
  var od = odczytajKonto_('ostatnie_wykonanie');
  if (!od) { log_('Brak zapisanego wykonania do cofnięcia.'); return; }
  cofnijOd(od);
}

function cofnijOd(odKiedy) {
  var konto = konto_();
  var sh = zakladka_('Dziennik');
  var dane = wczytaj_(sh, KOLUMNY_DZIENNIK.length);
  var zadania = zadaniaCofniecia(dane, konto, String(odKiedy));
  var r = wykonajCofniecie(zadania, drive_(), { konto: konto, teraz: teraz_, czyZdaze: zegar_() });
  var czas = teraz_();
  r.oznaczCofniete.forEach(function (i) { sh.getRange(i + 2, KD.cofnieto + 1).setValue(czas); });
  dopisz_(sh, r.dziennik, KOLUMNY_DZIENNIK.length);
  log_('Cofnięte: ' + r.oznaczCofniete.length + ', pominięte: ' + r.pominiete.length + ', zostało: ' + r.zostalo + '.');
  r.pominiete.forEach(function (p) { log_('  pominięto wiersz dziennika ' + (p.indeks + 2) + ': ' + p.powod); });
  if (r.zostalo > 0) log_('Nie zdążyłem — uruchom cofnij ponownie.');
}
