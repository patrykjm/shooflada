# SHOOFLADA

To jedno repozytorium. Przed edycją sprawdź oba indeksy i aktualne pliki na dysku. Nie usuwaj istniejących egzemplarzy, ich notatek ani modeli bez polecenia.

Każdy egzemplarz ma własny plik collection/<id>.json zgodny ze schemas/collection.schema.json. Używaj makeId z js/ids.js i kolejnego numeru po największym istniejącym. Przy edycji zachowaj numer. Opis po polsku, dwa lub trzy zdania. Nieznany rok produkcji to null. Orientacyjny rok modelu zapisuj osobno jako modelYear. Stan egzemplarza zapisuj jako working, intermittent (przerywa), broken albo untested. Bez potwierdzenia wybierz untested. W power wymień wszystkie źródła zasilania, niepewne oznaczenia wyraźnie zaznacz. Nieznane zasilanie to null. Notatki dotyczą fizycznego egzemplarza i są publiczne po publikacji.

Sprawdź biblioteka/catalog.json przed tworzeniem grafiki. Ponownie używaj pasujących modeli przez model3d. Dla nowych modeli przeczytaj biblioteka/docs/MODEL_GUIDE.md, biblioteka/docs/STYLE_GUIDE.md oraz biblioteka/schemas/model.schema.json. Dane wspólne i opis kształtu umieszczaj w biblioteka/models/<id>/model.json. Pomijaj dane właściciela, numery seryjne i zdjęcia referencyjne. Zachowuj istniejące klucze i ścieżki. Identyfikator modelu tworzą znormalizowane przez idPart marka i model połączone podkreśleniem. Zachowaj zastępstwa przy niedostępnych GLB.

Uruchamiaj polecenia z katalogu głównego. Node.js 20+, npm ci, npm run build i npm test. Uwzględnij oba indeksy oraz wygenerowane model.glb w zmianach. Sprawdź obrót, nawigację, filtry i ścieżki względne w podkatalogu GitHub Pages. Wersje offline wygenerujesz przez npm run offline. Nie dodawaj eksportów do repozytorium.

Panel zapisu działa lokalnie przez node start.mjs. Zachowaj weryfikację pochodzenia żądania, token sesji, walidację i wykrywanie konfliktów. Strona publiczna oraz npm start służą do odczytu. Zapis w panelu nie wykonuje poleceń Git.

Lista aktywnych typów jest wspólna dla biblioteki i kolekcji w js/types.js. Używaj wartości Kalkulator, Databank, Translator albo Pocket PC (palmtopy). Wyspecjalizowane zastosowanie kalkulatora opisuj w opisie. Zachowuj ukryte modele telefonów i konsol.
