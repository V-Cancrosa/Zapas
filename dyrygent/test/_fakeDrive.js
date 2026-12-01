'use strict';
// Dysk w pamięci implementujący interfejs `drive` używany przez wykonaj.js / cofnij.js.
function fakeDrive(wezly) {
  const drzewo = { R: { nazwa: 'Mój Dysk', rodzic: null, folder: true }, ...wezly };
  let licznik = 0;
  const d = {
    drzewo,
    wywolaniaPrzenies: 0,
    utworzone: 0,
    rzucPrzy: null,
    rootId: () => 'R',
    rodzicId: (id) => drzewo[id].rodzic,
    przenies(id, czyFolder, folderId) {
      d.wywolaniaPrzenies++;
      if (d.rzucPrzy === id) throw new Error('brak uprawnień');
      drzewo[id].rodzic = folderId;
    },
    znajdzPodfolder(rodzicId, nazwa) {
      const hit = Object.keys(drzewo).find(k => drzewo[k].folder && drzewo[k].rodzic === rodzicId && drzewo[k].nazwa === nazwa);
      return hit || null;
    },
    utworzFolder(rodzicId, nazwa) {
      const id = 'nowy' + (++licznik);
      drzewo[id] = { nazwa, rodzic: rodzicId, folder: true };
      d.utworzone++;
      return id;
    },
  };
  return d;
}
module.exports = { fakeDrive };
