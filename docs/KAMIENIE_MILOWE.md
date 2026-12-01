# Kamienie milowe

Plik ciągłości między sesjami. Dopisywać na górze, najnowsze pierwsze.

## Dyrygent Dysków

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
