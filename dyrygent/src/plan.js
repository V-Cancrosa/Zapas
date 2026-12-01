// Dyrygent Dysków: z wierszy arkusza i decyzji użytkownika wybiera zadania przeniesienia.

function celZDecyzji(decyzja, folderDocelowy) {
  var d = String(decyzja == null ? '' : decyzja).trim();
  var mala = d.toLowerCase();
  if (mala === '' || mala === 'nie') return { cel: null, blad: null };
  if (mala === 'ok') {
    if (String(folderDocelowy == null ? '' : folderDocelowy).trim() === '') {
      return { cel: null, blad: 'OK bez folderu docelowego' };
    }
    return { cel: normalizujSciezke(folderDocelowy), blad: null };
  }
  if (d.indexOf('/') !== -1) return { cel: normalizujSciezke(d), blad: null };
  return { cel: null, blad: 'nieznana decyzja' };
}

function wybierzZadania(wiersze, konto) {
  var kandydaci = [];
  var bledy = [];

  wiersze.forEach(function (w, i) {
    if (w[K.konto] !== konto) return;
    if (String(w[K.status]) !== '' && w[K.status] !== STATUS.PUSTY) return;
    var r = celZDecyzji(w[K.decyzja], w[K.folder_docelowy]);
    if (r.blad) { bledy.push({ wiersz: i, status: blad(r.blad) }); return; }
    if (!r.cel) return;
    kandydaci.push({
      wiersz: i,
      id: w[K.id],
      nazwa: w[K.nazwa],
      czyFolder: w[K.typ] === MIME_FOLDER,
      skadId: w[K.id_folderu_teraz],
      skadSciezka: w[K.folder_teraz],
      cel: r.cel
    });
  });

  // Rodzic każdego folderu tego konta — konflikty wykrywamy po przodkach (działa też poza Mój Dysk).
  var rodzicFolderu = {};
  wiersze.forEach(function (w) {
    if (w[K.konto] === konto && w[K.typ] === MIME_FOLDER) rodzicFolderu[w[K.id]] = w[K.id_folderu_teraz];
  });

  // Foldery przenoszone w całości — do wykrywania konfliktów.
  var przenoszone = {};
  var sciezkiPrzenoszonych = [];
  kandydaci.forEach(function (z) {
    if (!z.czyFolder) return;
    var pelna = polaczSciezke(z.skadSciezka, z.nazwa);
    if (czyWewnatrz(z.cel, pelna)) {
      z.odrzucone = true;
      bledy.push({ wiersz: z.wiersz, status: blad('cel wewnątrz przenoszonego folderu') });
      return;
    }
    przenoszone[z.id] = z.nazwa;
    sciezkiPrzenoszonych.push({ pelna: pelna, nazwa: z.nazwa });
  });

  var foldery = [];
  var pliki = [];
  kandydaci.forEach(function (z) {
    if (z.odrzucone) return;
    var konflikt = przenoszonyPrzodek_(z.skadId, rodzicFolderu, przenoszone);
    if (konflikt === null) {
      // zapas: po ścieżce, gdy łańcuch folderów w spisie jest niepełny
      var poSciezce = sciezkiPrzenoszonych.filter(function (f) { return czyWewnatrz(z.skadSciezka, f.pelna); })[0];
      if (poSciezce) konflikt = poSciezce.nazwa;
    }
    if (konflikt !== null) {
      bledy.push({ wiersz: z.wiersz, status: blad('konflikt z przeniesieniem folderu ' + konflikt) });
      return;
    }
    (z.czyFolder ? foldery : pliki).push(z);
  });

  bledy.sort(function (a, b) { return a.wiersz - b.wiersz; });
  return { zadania: foldery.concat(pliki), bledy: bledy };
}

// Nazwa najbliższego przodka (licząc od folderu-rodzica), który jest przenoszony w całości, albo null.
function przenoszonyPrzodek_(rodzicId, rodzicFolderu, przenoszone) {
  var widziane = {};
  var biezacy = rodzicId;
  while (biezacy && !widziane[biezacy]) {
    if (Object.prototype.hasOwnProperty.call(przenoszone, biezacy)) return przenoszone[biezacy];
    widziane[biezacy] = true;
    biezacy = rodzicFolderu[biezacy];
  }
  return null;
}
