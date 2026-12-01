# Dyrygent Dysków: instalacja na koncie

Robisz to **raz na każdym koncie**. Najwygodniej na komputerze. Na telefonie
otwórz przeglądarkę (Chrome) i w menu ⋮ zaznacz **„Wersja na komputer”**, bo
edytor skryptów nie ma wersji mobilnej.

## 1. Zaloguj się na właściwe konto

Wejdź na <https://script.google.com>. W prawym górnym rogu sprawdź awatar:
musi być konto, które porządkujemy (na start **mcratmed@gmail.com**). Jeśli
jesteś zalogowany na kilka kont naraz, najpewniej jest użyć okna incognito
i zalogować się tylko na to jedno.

## 2. Utwórz projekt

1. **Nowy projekt**.
2. Kliknij „Projekt bez tytułu” u góry i nazwij go **Dyrygent**.
3. W pliku `Kod.gs` zaznacz wszystko i usuń.
4. Wklej całą zawartość pliku `Dyrygent.gs`, który dostaniesz ode mnie.
5. **Zapisz** (ikona dyskietki albo Ctrl+S).

## 3. Pierwsze uruchomienie: `spis`

1. Na pasku u góry, obok przycisku **Uruchom**, jest lista funkcji. Wybierz **`spis`**.
2. Kliknij **Uruchom**.
3. Google zapyta o uprawnienia:
   - **Sprawdź uprawnienia** → wybierz konto;
   - pojawi się „Google nie zweryfikował tej aplikacji”. To normalne, bo to
     Twój własny skrypt. Kliknij **Zaawansowane** → **Przejdź do: Dyrygent (niebezpieczne)**;
   - **Zezwól**. Skrypt dostaje dostęp do Dysku tego konta i do arkusza
     sterującego.
4. Na dole otworzy się **Dziennik wykonania**. Czekaj na jeden z komunikatów:
   - `Spis zakończony: N pozycji …`: gotowe;
   - `Nie zdążyłem — uruchom spis ponownie`: kliknij **Uruchom** jeszcze raz
     i powtarzaj, aż zobaczysz „Spis zakończony”. Na dużym dysku może to być
     kilka razy.

Potem daj mi znać, a ja przeczytam spis i zaproponuję foldery.

## 4. Po zatwierdzeniu planu: `wykonaj`

Kiedy w arkuszu „Dyrygent Dysków” wpiszesz decyzje w kolumnie `decyzja`:

| Wpis | Znaczenie |
|---|---|
| `OK` | przenieś tam, gdzie proponuje Claude (`folder_docelowy`) |
| `NIE` albo puste | nie ruszaj |
| `/Moja/Ścieżka` | przenieś tam, gdzie wpisałeś |

wybierz funkcję **`wykonaj`** i kliknij **Uruchom**. Tak samo jak przy spisie:
jeśli zobaczysz „Nie zdążyłem”, uruchom ponownie. Skrypt nie przeniesie
niczego drugi raz.

Skrypt **nigdy niczego nie usuwa**. Każdy ruch zapisuje w zakładce `Dziennik`.

## 5. Cofanie

- **`cofnij`**: cofa ostatnie `wykonaj` na tym koncie.
- Cofnięcie od konkretnej chwili: na dole pliku dopisz tymczasowo

  ```js
  function cofnijMoje() { cofnijOd('2026-12-01T10:00:00.000Z'); }
  ```

  i uruchom `cofnijMoje`. Czas skopiuj z kolumny `czas` w `Dzienniku`.

## Aktualizacja skryptu

Jeśli dostaniesz ode mnie nową wersję `Dyrygent.gs`, wejdź w projekt
**Dyrygent**, zaznacz cały kod, wklej nowy i zapisz. Nie musisz ponownie
nadawać uprawnień, chyba że Google sam o to poprosi.
