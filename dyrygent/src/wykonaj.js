// Dyrygent Dysków: wykonanie zadań przeniesienia przez interfejs `drive`:
//   rootId(), rodzicId(id), przenies(id, czyFolder, folderId),
//   znajdzPodfolder(rodzicId, nazwa), utworzFolder(rodzicId, nazwa)

function zapewnijSciezke(sciezka, drive, cache) {
  var s = normalizujSciezke(sciezka);
  if (cache[s]) return cache[s];
  var id = drive.rootId();
  var biezaca = '/';
  s.split('/').filter(function (c) { return c !== ''; }).forEach(function (nazwa) {
    biezaca = polaczSciezke(biezaca, nazwa);
    if (cache[biezaca]) { id = cache[biezaca]; return; }
    id = drive.znajdzPodfolder(id, nazwa) || drive.utworzFolder(id, nazwa);
    cache[biezaca] = id;
  });
  cache[s] = id;
  return id;
}

function wykonajZadania(zadania, drive, opcje) {
  var wyniki = [];
  var dziennik = [];
  var cache = {};
  // poKazdym(wynik, wpisDziennika|null) — adapter zapisuje od razu, żeby żaden ruch nie został bez śladu.
  function zapisz(wynik, wpis) {
    wyniki.push(wynik);
    if (wpis) dziennik.push(wpis);
    if (opcje.poKazdym) opcje.poKazdym(wynik, wpis);
  }
  for (var i = 0; i < zadania.length; i++) {
    if (!opcje.czyZdaze()) return { wyniki: wyniki, dziennik: dziennik, zostalo: zadania.length - i };
    var z = zadania[i];
    try {
      if (drive.rodzicId(z.id) !== z.skadId) {
        zapisz({ wiersz: z.wiersz, id: z.id, status: STATUS.RUSZONY }, null);
        continue;
      }
      var celId = zapewnijSciezke(z.cel, drive, cache);
      drive.przenies(z.id, z.czyFolder, celId);
      zapisz({ wiersz: z.wiersz, id: z.id, status: STATUS.PRZENIESIONY },
        [opcje.teraz(), opcje.konto, 'przeniesienie', z.id, z.nazwa, z.skadId, z.skadSciezka, celId, z.cel, '']);
    } catch (e) {
      zapisz({ wiersz: z.wiersz, id: z.id, status: blad(e && e.message ? e.message : String(e)) }, null);
    }
  }
  return { wyniki: wyniki, dziennik: dziennik, zostalo: 0 };
}
