# Kamienie milowe

Plik ciągłości między sesjami. Dopisywać na górze, najnowsze pierwsze.

## Dyrygent Dysków

### 2026-12-01: recenzja kodu zamknięta, plik do instalacji gotowy
- Recenzja: 0 krytycznych, 6 ważnych (wszystkie naprawione, 40 testów), 7 drobnych odłożonych
  (lista w opisie PR / poniżej w historii rozmowy).
- Zasada procesu: Claude wpisuje `folder_docelowy` zawsze po świeżym odczycie arkusza, dopasowując po `id`.
- `dist/Dyrygent.gs` zbudowany z ID arkusza (nie w repo, odtwarzalny: `node dyrygent/build.js <ID>`).
- Czeka na użytkownika: zgoda na udostępnienie arkusza mcratmed (Edytor) → instalacja → `spis`.

### 2026-12-01: kod gotowy (Task 1–5), arkusz sterujący założony
- Kod: `dyrygent/` (30 testów `npm test`), build: `node dyrygent/build.js <ID>` → `dist/Dyrygent.gs`.
- Arkusz „Dyrygent Dysków” na vulpescancrosa, ID `18s6dv4tNPvUPZf3pwTs5XHolgcLfsy1-6MH_q04brTY`,
  zakładki Pliki/Dziennik/Konta z nagłówkami, format komórek: tekst. **Jeszcze nieudostępniony.**
- Następny krok: końcowa recenzja kodu → udostępnienie arkusza mcratmed (za zgodą) → instalacja.

### 2026-12-01: projekt zatwierdzony, plan wdrożenia gotowy
- Zatwierdzone: konto główne vulpescancrosa (arkusz sterujący), test na mcratmed,
  osobny skrypt na każdym koncie, porządkujemy wszystko.
- Plan: `docs/superpowers/plans/2026-12-01-dyrygent-dyskow.md` (6 tasków).
- Następny krok: wybór sposobu wykonania → Task 1.

### 2026-12-01: decyzja: porządkujemy wszystko
- Użytkownik: plan obejmuje **wszystko** (luzem + zawartość folderów + foldery),
  nie tylko pliki luzem. Projekt zaktualizowany (sekcja „Foldery w planie”).

### 2026-12-01: projekt etapu 1 gotowy do akceptacji
- Problem: na 5 kontach Google pliki leżą luzem, nie wiadomo, co gdzie jest.
- Wybrane podejście **B**: skrypt robi spis → Claude planuje foldery → użytkownik
  zatwierdza w arkuszu → skrypt przenosi (z dziennikiem i cofaniem).
- Etap 1 = porządek w obrębie jednego konta, test na **mcratmed**. Bez usuwania,
  bez przenoszenia między kontami.
- Projekt: `docs/superpowers/specs/2026-12-01-dyrygent-dyskow-design.md`
- Uwaga z wcześniejszej rozmowy: łącznik Drive w Claude = tylko konto
  vulpescancrosa. mcratmed udostępnił (pusty) folder
  „Wspólne Dyski - mcratmed@gmail.com” (ID `1hX7YWYE4HRpgT4-EbeWelS-6Zn5iIOSe`).
- Następny krok: akceptacja projektu → plan wdrożenia → kod skryptu.
