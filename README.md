# SHOOFLADA

Kolekcja urządzeń i biblioteka obrotowych modeli 3D w jednym repozytorium. Strona działa na GitHub Pages w katalogu głównym lub pod nazwą projektu. Zawiera gotowe zasoby, więc publikacja nie wymaga kompilacji na serwerze.

## Uruchomienie

Zainstaluj Node.js w wersji LTS (minimum 20). W katalogu głównym uruchom `node start.mjs`. Przy pierwszym starcie skrypt pobierze zależności przez npm.

- [Kolekcja](http://127.0.0.1:4173/) — dodawanie sprzętu, ocena stanu, zasilanie i notatki.
- [Zarządzaj modelami](http://127.0.0.1:4173/biblioteka/) — przeglądanie, import receptur JSON i generowanie GLB.

Uruchom `node start.mjs --preview`, aby obejrzeć wersję bez edycji. Zatrzymaj serwer skrótem Ctrl+C. Zapis w lokalnym panelu aktualizuje pliki na dysku. Po wypchnięciu zmian na gałąź publikowaną przez GitHub Pages zaktualizuje się również strona.

## Kolekcja i panel lokalny

Na stronie są cztery zakładki — Kolekcja, Losowy egzemplarz, Muzeum i O projekcie. Muzeum dzieli wpisy na dekady według roku produkcji. Nieznane roczniki trafiają na koniec.

Kliknij **Własne kolumny**, aby dodać pola tekstowe do formularzy wszystkich urządzeń. Numer seryjny jest wbudowany. Wyszukiwarka obejmuje oba rodzaje danych. Wypełnione pola są widoczne na kartach i w widoku listy. Po publikacji ich wartości są publiczne.

## Pliki

| Ścieżka | Zawartość |
| --- | --- |
| `collection/<id>.json` | Jeden egzemplarz, jego stan, rok produkcji, zasilanie, notatki, opcjonalny `serialNumber` i wartości `customFields` |
| `config.json` | Adres biblioteki i opcjonalne definicje kolumn w `customColumns` |
| `catalog.json` | Lista identyfikatorów egzemplarzy |
| `biblioteka/models/<id>/` | Receptura model.json i wygenerowany model.glb |
| `biblioteka/catalog.json` | Indeks modeli |
| `defaults/` | Bryły zastępcze, gdy brakuje modelu |
| `js/` i `vendor/` | Wspólny silnik 3D, biblioteki i czcionki |

Po ręcznej zmianie plików JSON uruchom w katalogu głównym `npm ci` (raz po pobraniu repozytorium), `npm run build` i `npm test`. Generator odtwarza wszystkie pliki GLB z receptur. Zapis w panelu lokalnym odświeża odpowiedni indeks bez dodatkowych poleceń.

Opcjonalne `npm run offline` tworzy dwa samodzielne pliki HTML do przeglądania bez serwera. Każdy zawiera własne modele i działa niezależnie.

[Instrukcja publikacji i edycji](INSTRUKCJA.md) · [Tworzenie modeli](biblioteka/docs/MODEL_GUIDE.md) · [Styl miniaturek](biblioteka/docs/STYLE_GUIDE.md)

## Typy urządzeń

W kolekcji i bibliotece lista „Typ” zawiera Kalkulator, Databank, Translator i Pocket PC (palmtopy), również przed dodaniem pierwszego egzemplarza danego typu. Informacje o przeznaczeniu kalkulatora można umieścić w opisie. Aby przywrócić telefony lub konsole, usuń `hidden: true` przy odpowiednim typie w [js/types.js](js/types.js). Pliki ukrytych modeli pozostają w repozytorium i nadal można pobrać je przez bezpośredni adres.
