// Dyrygent Dysków: cofanie przeniesień zapisanych w zakładce Dziennik.

function zadaniaCofniecia(dziennik, konto, odKiedy) {
  var zadania = [];
  dziennik.forEach(function (w, i) {
    if (w[KD.akcja] !== 'przeniesienie' || w[KD.konto] !== konto) return;
    if (String(w[KD.cofnieto]) !== '' || String(w[KD.czas]) < String(odKiedy)) return;
    zadania.push({
      indeks: i,
      id: w[KD.id],
      nazwa: w[KD.nazwa],
      czyFolder: false,
      skadId: w[KD.dokad_id],
      skadSciezka: w[KD.dokad_sciezka],
      celId: w[KD.skad_id],
      cel: w[KD.skad_sciezka]
    });
  });
  return zadania.reverse();
}

function wykonajCofniecie(zadania, drive, opcje) {
  var dziennik = [];
  var oznaczCofniete = [];
  var pominiete = [];
  for (var i = 0; i < zadania.length; i++) {
    if (!opcje.czyZdaze()) {
      return { dziennik: dziennik, oznaczCofniete: oznaczCofniete, pominiete: pominiete, zostalo: zadania.length - i };
    }
    var z = zadania[i];
    try {
      if (drive.rodzicId(z.id) !== z.skadId) {
        pominiete.push({ indeks: z.indeks, powod: STATUS.RUSZONY });
        continue;
      }
      drive.przenies(z.id, z.czyFolder, z.celId);
      oznaczCofniete.push(z.indeks);
      dziennik.push([opcje.teraz(), opcje.konto, 'cofnięcie', z.id, z.nazwa, z.skadId, z.skadSciezka, z.celId, z.cel, '']);
    } catch (e) {
      pominiete.push({ indeks: z.indeks, powod: blad(e && e.message ? e.message : String(e)) });
    }
  }
  return { dziennik: dziennik, oznaczCofniete: oznaczCofniete, pominiete: pominiete, zostalo: 0 };
}
