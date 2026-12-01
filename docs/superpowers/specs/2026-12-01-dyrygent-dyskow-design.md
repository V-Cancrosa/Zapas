# Dyrygent Dysków — projekt (etap 1: porządek w obrębie konta)

Status: **do akceptacji**
Data: 2026-12-01

## Po co

Na pięciu kontach Google pliki leżą luzem i nie wiadomo, co gdzie jest.
Chodzi o to, żeby dało się znaleźć rzeczy, wchodząc do folderu tematycznego
(projekt, sprawa), a nie przeszukując jeden wielki stos.

Claude przez łącznik Dysku widzi tylko jedno konto i nie może przenosić plików,
których właścicielem jest inne konto. Dlatego na każdym koncie wykonawcą jest
skrypt Google Apps Script, uruchamiany **jako to konto**, czyli z prawami
właściciela. Myślenie (jakie foldery, co dokąd) odbywa się w rozmowie z Claude,
a skrypt tylko wykonuje to, co zostało zatwierdzone.

Konta:

| Konto | Rola |
|---|---|
| vulpescancrosa@gmail.com | główne: tu leży arkusz sterujący |
| mcratmed@gmail.com | **konto testowe etapu 1** |
| kilokero1@gmail.com | kolejne |
| miloszcichonuber@gmail.com | kolejne |
| a.r.foxesproduction@gmail.com | kolejne |

## Cele, nie-cele, anty-cele

**Cele (etap 1)**
- Spis wszystkich plików należących do danego konta, zapisany do arkusza.
- Propozycja folderów tematycznych i przypisanie każdego pliku i folderu konta,
  także tych już leżących w folderach (Claude).
- Zatwierdzenie i poprawki przez użytkownika w arkuszu.
- Wykonanie przeniesień przez skrypt, z dziennikiem pozwalającym je cofnąć.
- Najpierw tylko na mcratmed; po udanym teście kolejne konta.

**Nie-cele (etap 1)**
- Przenoszenie plików między kontami.
- Usuwanie czegokolwiek, także duplikatów (duplikaty są tylko oznaczane).
- Zmiana nazw plików.
- Automatyczna klasyfikacja przez AI w skrypcie (wariant C, ewentualnie później).
- Ruszanie plików udostępnionych przez innych (właściciel ≠ dane konto).
- Działanie według harmonogramu: w teście wszystko uruchamiane ręcznie.

**Anty-cele: porażka, nawet jeśli technicznie działa**
- Skrypt przenosi coś, czego użytkownik nie zatwierdził.
- Ruch, którego nie da się cofnąć albo prześledzić w dzienniku.
- Rozbicie folderów, które już mają sens (np. „Fallout of Equestria”).
- Konieczność ręcznego przeklikiwania setek plików przez użytkownika.

## Podejścia (rozważone)

| | Podejście | Zysk | Koszt | Decyzja |
|---|---|---|---|---|
| A | Sztywne reguły po typie/dacie | pełna automatyka | sortuje szuflady, nie tematy; nie rozwiązuje problemu | odrzucone |
| **B** | **Skrypt robi spis → Claude planuje → użytkownik zatwierdza → skrypt wykonuje** | porządek tematyczny, pełna kontrola, myślenie spisane | wymaga przeglądu planu przez użytkownika | **wybrane przez użytkownika** |
| C | Jak B, ale skrypt sam pyta AI | pełna automatyka | płatny klucz API, decyzje bez wglądu | odłożone na później |

Dodatkowo rozważony był rclone (jedno narzędzie, wszystkie konta). Odłożony,
bo wymaga urządzenia, które go uruchamia. Wróci, gdy dojdzie przenoszenie
między kontami.

## Jak to działa

### Arkusz sterujący „Dyrygent Dysków”

Jeden arkusz Google, właściciel: vulpescancrosa (konto, które widzi Claude).
Udostępniony pozostałym czterem kontom jako **Edytor**, bo ich skrypty
zapisują do niego spis i dziennik.

Zakładki:

**`Pliki`**: jeden wiersz na plik; wspólna dla wszystkich kont.

| Kolumna | Kto wypełnia | Opis |
|---|---|---|
| konto | skrypt | e-mail konta |
| id | skrypt | ID pliku na Dysku |
| nazwa | skrypt | |
| typ | skrypt | MIME |
| rozmiar | skrypt | bajty |
| zmodyfikowano | skrypt | |
| folder_teraz | skrypt | ścieżka od Mój Dysk, np. `/` lub `/Stare/Skany` |
| id_folderu_teraz | skrypt | ID bieżącego rodzica (do kontroli i cofania) |
| luzem | skrypt | TAK, jeśli plik leży bezpośrednio w Mój Dysk |
| duplikat_z | skrypt | ID innego pliku o tej samej nazwie i rozmiarze, jeśli taki jest |
| folder_docelowy | Claude | ścieżka, np. `/RPG/Fallout of Equestria`; puste = nie ruszać |
| uzasadnienie | Claude | krótko, dlaczego tam |
| decyzja | użytkownik | `OK` / `NIE` / własna ścieżka (nadpisuje folder_docelowy) |
| status | skrypt | `przeniesiony` / `pominięty: …` / `błąd: …` |

### Foldery w planie

Spis obejmuje wszystko, co należy do konta: pliki (luzem i w folderach) oraz
same foldery, czyli wiersze z typem `application/vnd.google-apps.folder`.
Claude może zaproponować dla danego folderu jedną z dwóch rzeczy:

- **przenieść folder w całości**: `folder_docelowy` w wierszu folderu; zawartość
  jedzie razem z nim i wiersze jego plików zostają bez celu;
- **rozebrać folder**: wiersz folderu bez celu, cele wpisane pojedynczym plikom
  w środku.

Dla jednego folderu nigdy obu naraz. Skrypt przenosi najpierw foldery, potem
pliki. Kontrola „czy plik nadal leży tam, gdzie w spisie” działa dalej, bo
przeniesienie folderu nie zmienia ID rodzica plików w środku.

Foldery, które po porządkach zostaną puste, skrypt tylko oznacza
(`status` = `pusty`) przy następnym spisie. Nie usuwa ich.

**`Dziennik`**: każde przeniesienie: czas, konto, id, nazwa, skąd (ID i ścieżka),
dokąd (ID i ścieżka). Na tej podstawie działa cofanie.

**`Konta`**: lista kont i data ostatniego spisu i wykonania (podgląd stanu).

### Skrypt (jeden kod, kopia na każdym koncie)

Samodzielny projekt Apps Script, instalowany raz na każdym koncie (wklejenie kodu
na script.google.com po zalogowaniu na to konto, nadanie uprawnień). W kodzie
stała z ID arkusza sterującego. Konto rozpoznaje się przez
`Session.getEffectiveUser().getEmail()`.

Funkcje uruchamiane ręcznie:

1. **`spis()`**: przechodzi przez pliki należące do konta (bez kosza), zapisuje
   je do zakładki `Pliki`, a wcześniejsze wiersze tego konta zastępuje.
   Wykrywa duplikaty (ta sama nazwa i rozmiar).
2. **`wykonaj()`**: dla wierszy tego konta z `decyzja` = `OK` (albo z własną
   ścieżką) i pustym `status`:
   - sprawdza, czy plik nadal leży w `id_folderu_teraz`; jeśli nie, oznacza go
     jako `pominięty: plik ruszony od spisu`;
   - tworzy brakujące foldery na ścieżce docelowej i używa istniejących,
     jeśli mają tę samą nazwę;
   - przenosi plik (`moveTo`), wpisuje `status` i dodaje wiersz do `Dziennik`.
3. **`cofnij(od_kiedy)`**: przenosi z powrotem wszystko z `Dziennik` od danej
   chwili, w odwrotnej kolejności.

### Przepływ etapu 1 (mcratmed)

1. Claude zakłada arkusz sterujący na vulpescancrosa i udostępnia go mcratmed.
2. Użytkownik instaluje skrypt na mcratmed i uruchamia `spis()`.
3. Claude czyta spis, proponuje strukturę folderów i wypełnia `folder_docelowy`
   i `uzasadnienie`. Strukturę przedstawia też w rozmowie.
4. Użytkownik przegląda arkusz i wpisuje decyzje.
5. Użytkownik uruchamia `wykonaj()`.
6. Wspólnie sprawdzamy wynik; w razie potrzeby `cofnij()`.
7. Wnioski trafiają do kamieni milowych i dopiero potem kolejne konta.

## Ograniczenia

- **Limit 6 minut na jedno uruchomienie Apps Script.** Duży dysk nie przejdzie
  w jednym podejściu. Spis i wykonanie muszą umieć przerwać pracę i wznowić ją
  od miejsca, w którym skończyły (token kontynuacji zapisany we właściwościach
  skryptu), z komunikatem „uruchom ponownie”.
- **Dzienne limity Apps Script dla kont Gmail**: przy tysiącach plików
  wykonanie może się rozłożyć na więcej niż jeden dzień.
- Pliki natywne Google (Dokumenty, Arkusze) i wgrane pliki przenosi się tak samo.
- Skrót (`application/vnd.google-apps.shortcut`) traktujemy jak zwykły plik.
- Arkusz Google ma limit 10 mln komórek; przy 5 kontach to nie problem.
- Łącznik Claude nie zmieni plików innych kont, ale **może edytować arkusz
  sterujący**, bo sam go założy.

## Decyzje podjęte przez Claude (do sprawdzenia przez użytkownika)

1. Konto testowe to **mcratmed**, a nie główne.
2. Jeden wspólny arkusz sterujący na koncie głównym zamiast osobnych na każdym koncie,
   żeby Claude miał wszystko w jednym miejscu, z pełnymi prawami.
3. Skrypt samodzielny, zainstalowany na każdym koncie osobno, a nie przypięty do
   arkusza. Menu w arkuszu nie działa w aplikacji mobilnej, a samodzielny skrypt
   da się później podpiąć pod harmonogram.
4. ~~Tylko pliki luzem~~ → **decyzja użytkownika (2026-12-01): plan obejmuje
   wszystko**, czyli pliki luzem, pliki w istniejących folderach i same foldery.
   Szczegóły w sekcji „Foldery w planie”.
5. Wszystko po polsku: nazwy kolumn, folderów i komunikaty skryptu.
6. Kod, ten dokument i kamienie milowe leżą w repo `Zapas`.

## Zostawione wykonawcy

- Dokładny sposób wznawiania pracy po limicie czasu.
- Wydajny zapis do arkusza (zapis partiami, a nie wiersz po wierszu).
- Instrukcja instalacji krok po kroku dla użytkownika (z telefonu i z komputera).
