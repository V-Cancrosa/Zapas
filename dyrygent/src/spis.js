// Dyrygent Dysków: budowanie wierszy spisu i oznaczenia (duplikaty, puste foldery).

function wierszSpisu(meta, konto, mapa, rootId) {
  var w = KOLUMNY_PLIKI.map(function () { return ''; });
  w[K.konto] = konto;
  w[K.id] = meta.id;
  w[K.nazwa] = meta.nazwa;
  w[K.typ] = meta.typ;
  w[K.rozmiar] = meta.rozmiar;
  w[K.zmodyfikowano] = meta.zmodyfikowano && typeof meta.zmodyfikowano.toISOString === 'function' ? meta.zmodyfikowano.toISOString() : String(meta.zmodyfikowano || '');
  w[K.folder_teraz] = sciezkaFolderu(meta.rodzicId, mapa, rootId);
  w[K.id_folderu_teraz] = meta.rodzicId;
  w[K.luzem] = meta.rodzicId === rootId ? 'TAK' : '';
  return w;
}

function oznaczDuplikaty(wiersze) {
  var pierwszy = {};
  wiersze.forEach(function (w) {
    if (w[K.typ] === MIME_FOLDER) return;
    var klucz = w[K.nazwa] + '\u0000' + w[K.rozmiar];
    if (pierwszy[klucz] === undefined) {
      pierwszy[klucz] = w[K.id];
    } else {
      w[K.duplikat_z] = pierwszy[klucz];
    }
  });
}

function oznaczPuste(wiersze) {
  var rodzice = {};
  wiersze.forEach(function (w) { rodzice[w[K.id_folderu_teraz]] = true; });
  wiersze.forEach(function (w) {
    if (w[K.typ] === MIME_FOLDER && !rodzice[w[K.id]]) w[K.status] = STATUS.PUSTY;
  });
}

// Przenosi niewykonany plan (cel, uzasadnienie, decyzja) ze starego spisu do nowego, po id.
function przeniesPlan(stare, nowe) {
  var plan = {};
  stare.forEach(function (w) {
    if (String(w[K.status]) !== '' && w[K.status] !== STATUS.PUSTY) return;
    plan[w[K.id]] = w;
  });
  nowe.forEach(function (w) {
    var s = plan[w[K.id]];
    if (!s) return;
    w[K.folder_docelowy] = s[K.folder_docelowy];
    w[K.uzasadnienie] = s[K.uzasadnienie];
    w[K.decyzja] = s[K.decyzja];
  });
}

// Usuwa powtórzone wiersze tego samego id (np. po przerwanym spisie), zostawia pierwszy.
function bezPowtorzen(wiersze) {
  var widziane = {};
  return wiersze.filter(function (w) {
    if (widziane[w[K.id]]) return false;
    widziane[w[K.id]] = true;
    return true;
  });
}
