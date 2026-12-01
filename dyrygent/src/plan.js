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
    if (w[K.konto] !== konto || String(w[K.status]) !== '') return;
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

  // Foldery przenoszone w całości (z ich pełną ścieżką) — do wykrywania konfliktów.
  var przenoszone = [];
  kandydaci.forEach(function (z) {
    if (!z.czyFolder) return;
    var pelna = polaczSciezke(z.skadSciezka, z.nazwa);
    if (czyWewnatrz(z.cel, pelna)) {
      z.odrzucone = true;
      bledy.push({ wiersz: z.wiersz, status: blad('cel wewnątrz przenoszonego folderu') });
      return;
    }
    przenoszone.push({ pelna: pelna, nazwa: z.nazwa });
  });

  var foldery = [];
  var pliki = [];
  kandydaci.forEach(function (z) {
    if (z.odrzucone) return;
    var konflikt = przenoszone.filter(function (f) { return czyWewnatrz(z.skadSciezka, f.pelna); })[0];
    if (konflikt) {
      bledy.push({ wiersz: z.wiersz, status: blad('konflikt z przeniesieniem folderu ' + konflikt.nazwa) });
      return;
    }
    (z.czyFolder ? foldery : pliki).push(z);
  });

  bledy.sort(function (a, b) { return a.wiersz - b.wiersz; });
  return { zadania: foldery.concat(pliki), bledy: bledy };
}
