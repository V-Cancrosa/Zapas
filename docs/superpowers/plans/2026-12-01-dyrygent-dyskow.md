# Dyrygent Dysków (etap 1): plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Skrypt Google Apps Script, który na danym koncie robi spis plików i folderów do wspólnego arkusza, wykonuje zatwierdzone przeniesienia z dziennikiem i umie je cofnąć.

**Architecture:** Logika jest w czystych funkcjach JS (ścieżki, wiersze spisu, wybór zadań, wykonanie przez interfejs `drive`, cofanie), testowanych w Node. Cienki adapter `gas.js` łączy je z DriveApp, SpreadsheetApp i PropertiesService. `build.js` skleja wszystko w jeden plik `dist/Dyrygent.gs` do wklejenia na script.google.com, z wpisanym ID arkusza.

**Tech Stack:** Google Apps Script (V8), Node 22 (`node:test`, `node:vm`) do testów, bez zależności npm.

**Spec:** `docs/superpowers/specs/2026-12-01-dyrygent-dyskow-design.md`

## Global Constraints

- Wszystko po polsku: nazwy funkcji wejściowych, kolumn, statusów i komunikatów.
- **Żadnego usuwania:** w kodzie nie może wystąpić `setTrashed`, `removeFile`, `removeFolder` ani `Drive.Files.remove`. Pilnuje tego test.
- Skrypt przenosi tylko wiersze własnego konta (`konto` = e-mail bieżącego użytkownika) i tylko pliki, których to konto jest właścicielem.
- Kolumny zakładki `Pliki`, w tej kolejności: `konto, id, nazwa, typ, rozmiar, zmodyfikowano, folder_teraz, id_folderu_teraz, luzem, duplikat_z, folder_docelowy, uzasadnienie, decyzja, status`.
- Kolumny zakładki `Dziennik`: `czas, konto, akcja, id, nazwa, skad_id, skad_sciezka, dokad_id, dokad_sciezka, cofnieto`. `akcja` ∈ {`przeniesienie`, `cofnięcie`}.
- Kolumny zakładki `Konta`: `konto, ostatni_spis, ostatnie_wykonanie`.
- Budżet czasu na jedno uruchomienie: **5 minut** (limit Apps Script to 6). Po przekroczeniu skrypt kończy z komunikatem „Nie zdążyłem — uruchom ponownie”.
- Statusy: `przeniesiony`, `pominięty: plik ruszony od spisu`, `pusty`, `błąd: <opis>`.
- Typ folderu: `application/vnd.google-apps.folder`. Ścieżki zaczynają się od `/`, a `/` oznacza Mój Dysk.

## Review Focus

1. Plik ręcznie przeniesiony między spisem a wykonaniem → nie ruszać, status `pominięty: plik ruszony od spisu` (test w Task 4).
2. Folder przenoszony w całości, a jednocześnie cel wpisany plikowi w środku → plik dostaje `błąd: konflikt z przeniesieniem folderu <nazwa>`, folder jedzie (Task 3).
3. Folder z celem wewnątrz samego siebie (np. `/A` → `/A/B`) → `błąd: cel wewnątrz przenoszonego folderu` (Task 3).
4. Ponowne uruchomienie `wykonaj()` po przekroczeniu czasu nie przenosi niczego drugi raz, bo wiersze z wypełnionym `status` są pomijane (Task 3).
5. Decyzja wpisana niechlujnie (` ok `, `Ok`, `nie`, `RPG/X` bez ukośnika, `/RPG//X/`) jest normalizowana; nieznany tekst → `błąd: nieznana decyzja` (Task 3).

---

## Struktura plików

```
package.json                      # "test": "node --test dyrygent/test/"
dyrygent/src/kolumny.js           # stałe kolumn, statusów, MIME folderu
dyrygent/src/sciezki.js           # normalizacja, łączenie, ścieżka folderu z mapy
dyrygent/src/spis.js              # wiersz z metadanych, duplikaty, puste foldery
dyrygent/src/plan.js              # wybór zadań z wierszy + walidacja
dyrygent/src/wykonaj.js           # wykonanie zadań przez interfejs drive
dyrygent/src/cofnij.js            # zadania cofnięcia z dziennika
dyrygent/src/gas.js               # adapter Apps Script + funkcje spis/wykonaj/cofnij
dyrygent/build.js                 # sklejanie do dist/Dyrygent.gs z ID arkusza
dyrygent/test/_zaladuj.js         # ładuje src/* do jednego kontekstu vm (jak Apps Script)
dyrygent/test/*.test.js
dyrygent/INSTALACJA.md            # instrukcja dla użytkownika
```

Pliki `src` piszemy w stylu Apps Script: globalne `function`, bez `require` ani `module.exports`.
`_zaladuj.js` czyta je w kolejności `KOLEJNOSC` (tej samej, której używa `build.js`)
i uruchamia w jednym `vm.createContext({})`, a potem zwraca ten kontekst.

---

### Task 1: Szkielet, stałe i ścieżki

**Files:**
- Create: `package.json`, `dyrygent/src/kolumny.js`, `dyrygent/src/sciezki.js`, `dyrygent/test/_zaladuj.js`, `dyrygent/test/sciezki.test.js`

**Interfaces:**
- Produces:
  - `KOLUMNY_PLIKI: string[]`, `KOLUMNY_DZIENNIK: string[]`, `KOLUMNY_KONTA: string[]` (wartości z Global Constraints)
  - `K: {[nazwaKolumny]: number}`: indeks kolumny w `Pliki` (np. `K.status === 13`)
  - `MIME_FOLDER`, `STATUS = {PRZENIESIONY, RUSZONY, PUSTY}`, `function blad(opis): string` → `'błąd: ' + opis`
  - `KOLEJNOSC: string[]` w `dyrygent/test/_zaladuj.js`, eksportowane też dla `build.js`: `['kolumny.js','sciezki.js','spis.js','plan.js','wykonaj.js','cofnij.js','gas.js']`; brakujące pliki są pomijane, żeby wcześniejsze taski działały.
  - `normalizujSciezke(s: string): string`
  - `polaczSciezke(rodzic: string, nazwa: string): string`
  - `czyWewnatrz(sciezka: string, folder: string): boolean`: `sciezka` to `folder` albo coś pod nim
  - `zbudujMapeFolderow(foldery: {id, nazwa, rodzicId}[]): Object<id, {nazwa, rodzicId}>`
  - `sciezkaFolderu(id: string, mapa, rootId: string): string`: `'/'` dla root; `'(poza Mój Dysk)'`, gdy łańcuch rodziców urywa się poza root; chroni przed pętlą

- [ ] **Step 1: Napisz testy** w `sciezki.test.js`:
  - `normalizujSciezke`: `'RPG/X'`→`'/RPG/X'`, `'/RPG//X/'`→`'/RPG/X'`, `'  /A/ '`→`'/A'`, `''`→`'/'`, `'/'`→`'/'`
  - `polaczSciezke('/', 'A')`→`'/A'`, `polaczSciezke('/A', 'B')`→`'/A/B'`
  - `czyWewnatrz('/A/B','/A')`→true, `czyWewnatrz('/A','/A')`→true, `czyWewnatrz('/AB','/A')`→false
  - `sciezkaFolderu`: mapa `{f1:{nazwa:'A',rodzicId:'R'}, f2:{nazwa:'B',rodzicId:'f1'}}`, root `'R'` → `f2`→`'/A/B'`, `'R'`→`'/'`; folder z rodzicem spoza mapy → `'(poza Mój Dysk)'`; pętla `f1→f2→f1` → `'(poza Mój Dysk)'` bez zawieszenia
  - `K.konto===0`, `K.status===13`, `KOLUMNY_PLIKI.length===14`
- [ ] **Step 2:** `npm test` → FAIL (brak funkcji)
- [ ] **Step 3:** Zaimplementuj powyższe Interfaces
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `Dyrygent: stałe i ścieżki`

### Task 2: Spis: wiersze, duplikaty, puste foldery

**Files:**
- Create: `dyrygent/src/spis.js`, `dyrygent/test/spis.test.js`

**Interfaces:**
- Consumes: `K`, `MIME_FOLDER`, `STATUS`, `polaczSciezke`, `sciezkaFolderu`
- Produces:
  - `wierszSpisu(meta: {id, nazwa, typ, rozmiar, zmodyfikowano, rodzicId}, konto: string, mapa, rootId): any[]`: 14 kolumn; `folder_teraz` = `sciezkaFolderu(rodzicId)`, `luzem` = `'TAK'` gdy `rodzicId === rootId`, inaczej `''`; kolumny Claude, użytkownika i `status` puste; `zmodyfikowano` jako tekst ISO
  - `oznaczDuplikaty(wiersze: any[][]): void`: dla wierszy niebędących folderami z tą samą parą (nazwa, rozmiar) pierwszy w kolejności tablicy zostaje pusty, pozostali dostają w `duplikat_z` jego `id`
  - `oznaczPuste(wiersze: any[][]): void`: folder, którego `id` nie występuje w żadnym `id_folderu_teraz`, dostaje `status = 'pusty'`

- [ ] **Step 1: Testy:** wiersz pliku luzem (`luzem==='TAK'`, `folder_teraz==='/'`); plik w `/A` (`luzem===''`); trzy pliki `x.pdf` 100 B → drugi i trzeci wskazują id pierwszego; `x.pdf` 100 B i `x.pdf` 200 B → brak duplikatu; dwa foldery o tej samej nazwie → brak duplikatu; folder bez dzieci → `pusty`, folder z dzieckiem → `''`
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Implementacja
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `Dyrygent: spis`

### Task 3: Plan: wybór zadań z decyzji

**Files:**
- Create: `dyrygent/src/plan.js`, `dyrygent/test/plan.test.js`

**Interfaces:**
- Consumes: `K`, `MIME_FOLDER`, `normalizujSciezke`, `polaczSciezke`, `czyWewnatrz`, `blad`
- Produces:
  - `celZDecyzji(decyzja: string, folderDocelowy: string): {cel: string|null, blad: string|null}`:
    trim i bez rozróżniania wielkości liter; `ok` → `normalizujSciezke(folderDocelowy)` (pusty `folderDocelowy` → `blad: 'OK bez folderu docelowego'`); `nie` lub `''` → `{cel:null, blad:null}`; tekst zawierający `/` → `normalizujSciezke(tekst)`; cokolwiek innego → `blad: 'nieznana decyzja'`
  - `wybierzZadania(wiersze: any[][], konto: string): {zadania: Zadanie[], bledy: {wiersz: number, status: string}[]}`
    - `Zadanie = {wiersz: number, id, nazwa, czyFolder: boolean, skadId, skadSciezka, cel}`; `wiersz` to indeks w tablicy `wiersze`
    - bierze tylko wiersze z `konto` równym argumentowi i z pustym `status`
    - foldery na początku listy zadań, potem pliki, w kolejności tablicy
    - folder z celem, dla którego `czyWewnatrz(cel, polaczSciezke(skadSciezka, nazwa))` → błąd `cel wewnątrz przenoszonego folderu`
    - wiersz, którego `folder_teraz` leży wewnątrz (`czyWewnatrz`) przenoszonego folderu, a sam ma cel → błąd `konflikt z przeniesieniem folderu <nazwa>`
    - błędy z `celZDecyzji` trafiają do `bledy` z `status = blad(opis)`

- [ ] **Step 1: Testy:** `celZDecyzji(' ok ', 'RPG')`→`/RPG`; `('Ok','')`→błąd; `('NIE','/X')`→null bez błędu; `('RPG//X/','')`→`/RPG/X`; `('tak','/X')`→`nieznana decyzja`; cudze konto pominięte; wiersz z `status='przeniesiony'` pominięty (Review Focus 4); folder przed plikiem niezależnie od kolejności w tablicy; folder `/` `A` → cel `/A/B` → błąd (RF 3); folder `A` w `/` z celem `/Z` i plik w `/A/sub` z celem → plik w `bledy` z `konflikt z przeniesieniem folderu A` (RF 2)
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Implementacja
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `Dyrygent: plan zadań`

### Task 4: Wykonanie i cofanie przez interfejs `drive`

**Files:**
- Create: `dyrygent/src/wykonaj.js`, `dyrygent/src/cofnij.js`, `dyrygent/test/wykonaj.test.js`, `dyrygent/test/cofnij.test.js`, `dyrygent/test/_fakeDrive.js`

**Interfaces:**
- Consumes: `Zadanie` (Task 3), `STATUS`, `blad`, `normalizujSciezke`
- Produces:
  - Interfejs `drive` (implementuje go `gas.js` i `_fakeDrive.js`):
    `rootId(): string`, `rodzicId(id): string`, `przenies(id, czyFolder, folderId): void`,
    `znajdzPodfolder(rodzicId, nazwa): string|null`, `utworzFolder(rodzicId, nazwa): string`
  - `zapewnijSciezke(sciezka: string, drive, cache: Object): string`: zwraca ID folderu i tworzy brakujące; przy kilku o tej samej nazwie bierze pierwszy (to robi `znajdzPodfolder`)
  - `wykonajZadania(zadania: Zadanie[], drive, opcje: {konto, teraz: () => string, czyZdaze: () => boolean}): {wyniki: {wiersz, status}[], dziennik: any[][], zostalo: number}`
    - przed każdym zadaniem sprawdza `czyZdaze()`; jeśli false, przerywa i zwraca `zostalo` = liczba nieprzetworzonych
    - `drive.rodzicId(id) !== skadId` → `pominięty: plik ruszony od spisu`
    - wyjątek z `drive` → `blad(e.message)`, dalej kolejne zadania
    - sukces → `przeniesiony` + wiersz dziennika `[teraz(), konto, 'przeniesienie', id, nazwa, skadId, skadSciezka, celId, cel, '']`
  - `zadaniaCofniecia(dziennik: any[][], konto: string, odKiedy: string): {indeks: number, id, nazwa, czyFolder: boolean, skadId: string, skadSciezka: string, cel: string, celId: string}[]`:
    tylko `akcja==='przeniesienie'`, własne konto, `czas >= odKiedy`, puste `cofnieto`; kolejność odwrotna; zadanie cofa ruch (przenosi z `dokad_id` z powrotem do `skad_id`). `czyFolder` nie jest w dzienniku, więc adapter rozpoznaje go przez `drive`; tutaj zawsze `false`.
  - `wykonajCofniecie(zadania, drive, opcje): {dziennik: any[][], oznaczCofniete: number[], zostalo: number}`: jak `wykonajZadania`, ale z akcją `cofnięcie` i z celem podanym jako ID; `oznaczCofniete` zawiera indeksy oryginalnych wierszy dziennika

- [ ] **Step 1: Napisz `_fakeDrive.js`:** drzewo w pamięci `{id: {nazwa, rodzic, folder}}`, licznik wywołań `przenies`
- [ ] **Step 2: Testy `wykonaj`:** przeniesienie pliku do nieistniejącej `/RPG/Fallout` tworzy dwa foldery i jeden wpis w dzienniku; drugie zadanie do tej samej ścieżki nie tworzy folderów ponownie (cache); plik z innym rodzicem niż `skadId` → `pominięty: plik ruszony od spisu` i 0 wywołań `przenies` (RF 1); `przenies` rzuca `'brak uprawnień'` → `błąd: brak uprawnień`, a następne zadanie i tak się wykonuje; `czyZdaze` zwraca false po 1 zadaniu → `zostalo === 2` przy 3 zadaniach
- [ ] **Step 3: Testy `cofnij`:** dziennik z 3 przeniesieniami (2 własne, 1 cudze) i 1 cofnięciem → 2 zadania w odwrotnej kolejności; `odKiedy` odcina starsze; wiersz z wypełnionym `cofnieto` pominięty; `wykonajCofniecie` przywraca rodzica w fake drive
- [ ] **Step 4:** `npm test` → FAIL
- [ ] **Step 5:** Implementacja
- [ ] **Step 6:** `npm test` → PASS
- [ ] **Step 7:** Commit `Dyrygent: wykonanie i cofanie`

### Task 5: Adapter Apps Script, build i strażnik „bez usuwania”

**Files:**
- Create: `dyrygent/src/gas.js`, `dyrygent/build.js`, `dyrygent/test/build.test.js`, `dyrygent/INSTALACJA.md`
- Modify: `.gitignore` (dodaj `dist/`)

**Interfaces:**
- Consumes: wszystko powyżej
- Produces (funkcje wejściowe widoczne w edytorze Apps Script):
  - `spis()`, `wykonaj()`, `cofnij()`, `cofnijOd(odKiedy: string)`
  - stała `ID_ARKUSZA = '__ID_ARKUSZA__'`; `build.js` podmienia znacznik
- CLI: `node dyrygent/build.js <ID_ARKUSZA>` → `dist/Dyrygent.gs`; bez argumentu kończy się kodem 1 i komunikatem `Podaj ID arkusza`

Zachowanie adaptera (bez testów automatycznych, sprawdzane w Task 6):
- `spis()` działa w fazach zapisanych w `PropertiesService.getUserProperties()` (`faza`, `token`):
  1. `foldery`: `DriveApp.searchFolders("'me' in owners and trashed = false")` z tokenem kontynuacji. Na starcie usuwa z `Pliki` wiersze tego konta. Zapisuje wiersze folderów partiami (`setValues`).
  2. `pliki`: `DriveApp.searchFiles(` to samo `)`. Mapę folderów buduje z wierszy folderów tego konta w arkuszu.
  3. `koniec`: wczytuje wiersze konta, przelicza ścieżki folderów, wywołuje `oznaczDuplikaty` i `oznaczPuste`, zapisuje, aktualizuje `Konta.ostatni_spis` i czyści właściwości.
  Każda faza respektuje 5-minutowy budżet; po przerwaniu loguje „Nie zdążyłem — uruchom ponownie”.
- `wykonaj()`: wczytuje `Pliki` → `wybierzZadania` → `wykonajZadania` → zapisuje `status` (błędy też) i dopisuje `Dziennik` → aktualizuje `Konta.ostatnie_wykonanie` → loguje podsumowanie (przeniesione, pominięte, błędy, zostało).
- `cofnij()` cofa ostatnie `wykonaj()` tego konta, czyli wszystko od czasu z `Konta.ostatnie_wykonanie`. `cofnijOd(czas)` cofa od podanej chwili.
- `drive.przenies` używa `DriveApp.getFileById(id).moveTo(folder)` albo `getFolderById(id).moveTo(folder)`; `rodzicId` pierwszy rodzic z `getParents()`.
- Arkusz otwierany przez `SpreadsheetApp.openById(ID_ARKUSZA)`, zakładki po nazwach `Pliki`, `Dziennik`, `Konta`; brak zakładki → wyjątek z jej nazwą.

- [ ] **Step 1: Testy `build.test.js`:** build z ID `abc` tworzy plik zawierający `'abc'` i niezawierający `__ID_ARKUSZA__`; zawiera wszystkie pliki z `KOLEJNOSC`; **nie zawiera** `setTrashed`, `removeFile`, `removeFolder`, `Files.remove`; build bez argumentu → kod wyjścia 1
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Zaimplementuj `gas.js` i `build.js`
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Napisz `INSTALACJA.md`: zaloguj się na konto, otwórz script.google.com, Nowy projekt, nazwa „Dyrygent”, wklej `dist/Dyrygent.gs`, Zapisz, wybierz `spis` i kliknij Uruchom, nadaj uprawnienia (ekran „Google nie zweryfikował aplikacji”: Zaawansowane → Przejdź), czytaj dziennik wykonania, przy komunikacie „uruchom ponownie” uruchom jeszcze raz. Z telefonu: edytor działa w przeglądarce w trybie „Wersja na komputer”.
- [ ] **Step 6:** Commit `Dyrygent: adapter Apps Script i build`

### Task 6: Arkusz sterujący i test na mcratmed (operacyjny)

Wykonuje Claude przez łączniki Google oraz użytkownik. To nie jest kod.

- [ ] **Step 1 (Claude):** Utwórz na vulpescancrosa arkusz „Dyrygent Dysków” z zakładkami `Pliki`, `Dziennik`, `Konta` i nagłówkami z Global Constraints. Udostępnij go mcratmed@gmail.com jako Edytor (po zgodzie użytkownika: to udostępnienie na zewnątrz).
- [ ] **Step 2 (Claude):** `node dyrygent/build.js <ID>` i przekaż użytkownikowi `dist/Dyrygent.gs` (plik w katalogu roboczym albo w artefakcie). Zapisz ID w kamieniach milowych.
- [ ] **Step 3 (użytkownik):** Instalacja na mcratmed według `INSTALACJA.md`; uruchamiaj `spis()` aż do komunikatu o zakończeniu.
- [ ] **Step 4 (Claude):** Sprawdź w `Pliki`: liczba wierszy mcratmed > 0, ścieżki wyglądają sensownie, `luzem` ustawione. Zaproponuj strukturę w rozmowie, a po akceptacji wpisz `folder_docelowy` i `uzasadnienie`.
- [ ] **Step 5 (użytkownik):** Wpisz decyzje i uruchom `wykonaj()`.
- [ ] **Step 6 (razem):** Porównaj Dysk z arkuszem. Sprawdź `cofnij()` na jednym przeniesieniu, potem przenieś je ponownie.
- [ ] **Step 7 (Claude):** Wnioski do `docs/KAMIENIE_MILOWE.md`, commit, push.
