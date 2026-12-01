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
  for (var i = 0; i < zadania.length; i++) {
    if (!opcje.czyZdaze()) return { wyniki: wyniki, dziennik: dziennik, zostalo: zadania.length - i };
    var z = zadania[i];
    try {
      if (drive.rodzicId(z.id) !== z.skadId) {
        wyniki.push({ wiersz: z.wiersz, status: STATUS.RUSZONY });
        continue;
      }
      var celId = zapewnijSciezke(z.cel, drive, cache);
      drive.przenies(z.id, z.czyFolder, celId);
      wyniki.push({ wiersz: z.wiersz, status: STATUS.PRZENIESIONY });
      dziennik.push([opcje.teraz(), opcje.konto, 'przeniesienie', z.id, z.nazwa, z.skadId, z.skadSciezka, celId, z.cel, '']);
    } catch (e) {
      wyniki.push({ wiersz: z.wiersz, status: blad(e && e.message ? e.message : String(e)) });
    }
  }
  return { wyniki: wyniki, dziennik: dziennik, zostalo: 0 };
}
