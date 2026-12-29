# SHOOFLADA · jedna kolekcja i biblioteka w jednym repozytorium

## Start

Ta wersja zawiera 41 egzemplarzy 001–041 i 64 modele. Nie trzeba importować ich ponownie. Pracuj w jednym folderze z plikiem `start.mjs`. Jeśli masz własne zmiany w pobranej wcześniej wersji, zachowaj jej kopię. Lokalnych zmian nie widać w Codexie, dopóki nie udostępnisz aktualnych plików.

1. Zainstaluj Node.js LTS w wersji co najmniej 20. Do pracy z GitHubem z własnego komputera zainstaluj także Git.
2. Otwórz terminal w katalogu projektu. W systemie Windows możesz w pasku adresu Eksploratora wpisać `cmd` i nacisnąć Enter.
3. Uruchom `node start.mjs`. Pierwszy start wymaga internetu. Terminal pozostaw otwarty.
4. Wejdź na [stronę kolekcji](http://127.0.0.1:4173/). W pasku **Panel lokalny** znajdziesz **Zarządzaj modelami** i **Własne kolumny**.
5. Użyj Ctrl+C, aby zakończyć pracę serwera.

## Aktualizacja wcześniejszej wersji z 41 egzemplarzami

Wpis 011 ma teraz prawidłowe oznaczenie **Casio SF-4300BX**. Przy podmianie zachowaj katalog `.git`. Jeśli kopiujesz nowe pliki na stare, po wykonaniu kopii zapasowej przenieś poza repozytorium dawny plik `collection/011_casio_sf-4030bx.json` i katalog `biblioteka/models/casio_sf-4030bx/`. Zostaw nowy plik `collection/011_casio_sf-4300bx.json` i katalog `biblioteka/models/casio_sf-4300bx/`. Sprawdź własne notatki oraz ustawienia przed publikacją. W paczce są już gotowe pliki GLB. Do ponownego generowania użyj dołączonej wersji generatora, która obsługuje zawiasy i profilowane obudowy.

## Nawigacja

- **Kolekcja** pozwala przełączać siatkę i listę. Szukaj po marce, modelu, ID, zasilaniu, numerze seryjnym lub wartości własnego pola.
- **Losowy egzemplarz** losuje spośród wszystkich egzemplarzy, niezależnie od filtrów. Gdy jest ich więcej niż jeden, **Losuj ponownie** wybierze inny.
- **Muzeum** pokazuje urządzenia według roku produkcji i grupuje je w dekady. Gdy nie znasz roku produkcji, w panelu możesz podać orientacyjny rok modelu. Jest oznaczony znakiem ≈ i uwzględniany w filtrze dekad. Zobacz [źródła dat i zasilania](docs/ZRODLA.md). Przy tym samym roku decyduje numer wpisu. Na końcu jest sekcja **Rok nieustalony**.
- **O projekcie** zawiera krótki opis. Tekst możesz zmienić w sekcji `data-screen="about"` pliku `index.html`.

## Własne kolumny i numer seryjny

1. W panelu lokalnym kliknij **Własne kolumny**. Wpisz nazwę pierwszego pola, np. „Kraj produkcji”. Następne pola utworzysz przez **Dodaj kolumnę**. Kliknij **Zapisz kolumny**.
2. Otwórz kartę urządzenia i wybierz **Edytuj sprzęt**. Uzupełnij **Numer seryjny** oraz dowolne własne pola i kliknij **Zapisz zmiany**. Możesz też dodać kolumnę bez wychodzenia z formularza. Definicje kolumn są zapisywane niezależnie od egzemplarza.
3. Po zapisie uzupełnione pola widać na karcie i w widoku listy. Są tekstowe, dzięki czemu numer 00042 zachowa początkowe zera. Puste pola są ukryte.
4. Nazwy obowiązują dla całej kolekcji. Możesz zmienić nazwę bez utraty wartości. Aby usunąć kolumnę, najpierw wyczyść jej wartości w egzemplarzach. Limit wynosi 50 kolumn, 60 znaków w nazwie, 500 w wartości i 100 w numerze seryjnym.
5. Przy publikacji uwzględnij plik `config.json` z nazwami i identyfikatorami kolumn oraz zmienione pliki `collection/*.json`. Po publikacji numery seryjne, notatki i własne pola będą dostępne publicznie.

## Dodawanie i edycja

Wybierz **Dodaj sprzęt**. Uzupełnij markę, model, typ i opis. Rok produkcji pozostaw pusty, jeśli znasz jedynie datę premiery. Wybierz stan egzemplarza. W polu zasilania możesz wpisać np. „Panel słoneczny + 1 × LR54”. Przyciski **Edytuj sprzęt** i **Dodaj notatkę** znajdziesz na karcie urządzenia w panelu lokalnym.

Jeśli w bibliotece istnieje właściwa marka i model, SHOOFLADA dopasuje grafikę automatycznie. Możesz też wskazać konkretne ID modelu. Różne egzemplarze mogą mieć tę samą grafikę oraz odrębne notatki, stan i zasilanie. Brak pliku GLB powoduje wyświetlenie bryły zastępczej.

Wybierz **Zarządzaj modelami → Dodaj model**. Możesz wczytać recepturę model.json albo edytować szablon. Po zapisie strona generuje GLB oraz aktualizuje indeks biblioteki. Odśwież otwartą wcześniej kartę kolekcji, aby zobaczyć nową grafikę.

## Pierwsza publikacja

1. Utwórz jedno repozytorium na GitHubie, np. `shooflada`. W wersji publicznej widoczne będą również notatki i dane zapisane w plikach.
2. Jeśli używasz Codexa, połącz GitHub i nadaj dostęp do zapisu w tym repozytorium. Podaj pełny adres i zleć wysłanie projektu. Jeśli gałąź jest chroniona, użyj pull requestu i zatwierdź scalenie na GitHubie.
3. Po przesłaniu projektu sprawdź, czy obok siebie w katalogu głównym są pliki `index.html`, `.nojekyll`, `start.mjs` i foldery `collection` oraz `biblioteka`.
4. W GitHubie wybierz **Settings → Pages → Deploy from a branch → main → /(root) → Save**. Jeśli używasz innej gałęzi publikacji, wskaż ją zamiast main. GitHub pokaże adres po wdrożeniu.
5. Przy nazwie repozytorium shooflada kolekcja będzie pod adresem `https://LOGIN.github.io/shooflada/`, a biblioteka pod `https://LOGIN.github.io/shooflada/biblioteka/`. Domyślna ścieżka w config.json to `./biblioteka/`. Nie musisz jej zmieniać.

### Wariant z własnego komputera

Dla pustego repozytorium bez pliku README i świeżo rozpakowanego ZIP-a wykonaj poniższe polecenia. Zastąp LOGIN swoją nazwą konta.

```sh
git init -b main
git add .
git status
git commit -m "SHOOFLADA z kolekcją i modelami 3D"
git remote add origin https://github.com/LOGIN/shooflada.git
git push -u origin main
```

Jeśli repozytorium na GitHubie ma już pliki, zacznij od jego sklonowania i porównania zmian. Nie wymuszaj nadpisania historii.

## Kolejne aktualizacje

Przy pracy na kilku komputerach lub z Codexem synchronizuj repozytorium przed edycją przez `git pull --ff-only`. Zmiany zapisane w lokalnym panelu możesz następnie przesłać razem jednym zestawem poleceń.

```sh
git status
git add collection catalog.json config.json biblioteka/models biblioteka/catalog.json
git diff --cached --stat
git commit -m "Aktualizacja kolekcji i modeli"
git push
```

Jeżeli poprosisz Codexa o aktualizację podłączonego repozytorium, może przygotować i wysłać zmiany w Twoim imieniu. GitHub Pages publikuje zawartość po aktualizacji wybranej gałęzi. Panel edycji działa wyłącznie lokalnie.

## Przenoszenie własnych zmian ze starszej wersji

Pracuj na kopii. Jeśli wcześniejsza kolekcja była już przez Ciebie edytowana, przenieś jej aktualny zestaw plików z `moja-shooflada/collection/` do `collection/`. Uważaj na powtarzające się numery. Z `shooflada-models/models/` skopiuj własne lub zmienione modele do `biblioteka/models/`. Zachowaj nowy config.json. Po przeniesieniu wykonaj `npm ci`, `npm run build` i `npm test` w katalogu głównym. Przed publikacją sprawdź modele, notatki i liczbę egzemplarzy.
