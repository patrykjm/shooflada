# SHOOFLADA · jak przygotować obrotowy model

## Dwa pliki na model

- **model.json** to edytowalny opis w formacie SHOOFLADY. Dokument ma pole `version: 1` i publicznie opisany [schemat JSON Schema Draft 7](../schemas/model.schema.json). Można go przygotować ręcznie, w skrypcie lub z innym asystentem. Do zachowania edytowalności wystarczy ten plik i generator z repozytorium.
- **model.glb** to gotowy, samodzielny plik w standardzie Khronos glTF 2.0. Otworzysz go w Blenderze przez Plik → Importuj → glTF 2.0. W podglądzie materiałów zobaczysz kolory. Możesz go też przenieść do innej przeglądarki glTF. Nie wymaga SHOOFLADY ani konkretnego modelu AI.

Każdy typ urządzenia ma własny katalog `biblioteka/models/<marka>_<model>/`. Dla [Casio fx-82MS](../models/casio_fx-82ms/model.json) klucz to `casio_fx-82ms`. Dodatkowe pola `type` i `description` opisują kategorię i cechy wspólne urządzenia. Wyświetlamy je w galerii.

## Przykład

Poniższy fikcyjny, uproszczony pilot demonstruje działającą recepturę `biblioteka/models/demo_pilot-1/model.json`. Więcej szczegółów pokazują [kalkulator poziomy](../models/hp_12c/model.json), [konsola](../models/nintendo_game-boy/model.json) i [telefon](../models/nokia_3310/model.json).

```json
{
  "$schema": "../../schemas/model.schema.json",
  "version": 1,
  "id": "demo_pilot-1",
  "brand": "Demo",
  "model": "Pilot 1",
  "body": {"width": 56, "height": 96, "depth": 14, "radius": 6, "color": "#343441"},
  "front": [
    {"type":"text", "x":7, "y":7, "label":"DEMO", "color":"#f7f5eb"},
    {"type":"display", "x":7, "y":18, "w":42, "h":18, "label":"12", "mode":"lcd"},
    {"type":"button", "x":6, "y":44, "w":20, "h":15, "label":"-", "color":"#bbbaca"},
    {"type":"button", "x":30, "y":44, "w":20, "h":15, "label":"+", "color":"#bbbaca"},
    {"type":"button", "x":6, "y":66, "w":44, "h":16, "label":"OK", "color":"#ff844e"}
  ],
  "back": [
    {"type":"rect", "x":7, "y":58, "w":42, "h":30, "r":3, "color":"#171625"},
    {"type":"rect", "x":8, "y":59, "w":40, "h":28, "r":2, "z":1, "color":"#343441"}
  ]
}
```

## Współrzędne i elementy

`body` opisuje szerokość i wysokość (16–384), grubość (2–80), promień narożników `radius` oraz kolor sRGB `#RRGGBB`. Opcjonalne `bottomRight` zmienia zaokrąglenie prawego dolnego rogu, a `sideSwitch` włącza boczny detal. Przy eksporcie 1 jednostka odpowiada 1 mm. Rozmiary miniatur są umowne.

Tablice `front` i `back` opisują obie strony. Na każdą patrzymy prostopadle z zewnątrz. Punkt (0, 0) jest w lewym górnym rogu oglądanej strony, X rośnie w prawo, Y w dół. Generator odwraca współrzędne tyłu przy eksporcie. Każdy element ma `type`, `x` i `y`. Dla kół, krzyżaka i okrągłych przycisków pozycja oznacza środek. Dla pozostałych elementów oznacza lewy górny róg.

| Typ | Dalsze pola wymagane | Pola opcjonalne i działanie |
| --- | --- | --- |
| `rect` | `w, h, color` | `r, br, z` dla narożników i wysokości |
| `bevel` | `w, h, color` | `r, br, z` dla panelu z jasną i ciemną krawędzią |
| `text` | `label, color` | `sx, sy` dla skali pisma |
| `button` | `w, h, color` | `label`, domyślnie `r=2` i `z=3` |
| `dot` | `r, color` | `z` określa wysokość koła |
| `display` | `w, h, label` | `mode` przyjmuje `lcd` (domyślnie), `led` lub `vfd` |
| `solar` | `w` | Panel słoneczny wysokości 12 |
| `landscape` | `w, h, green` | `green` wybiera zielony lub kolorowy pejzaż |
| `pad` | `r` | Krzyżak kierunkowy |
| `action` | `color` | Okrągły przycisk, domyślnie `r=8` |

Wszystkie odległości są całkowite. `w, h` oznaczają szerokość i wysokość. `r` oznacza promień, a `br` zastępuje go w prawym dolnym rogu. `z` (0–24) wskazuje bezwzględną wysokość nad daną stroną obudowy. W przypadku pól, okręgów i paneli brak `z` zachowuje wysokość spodniej warstwy. Kolejność na liście decyduje o kolejności nakładania. Zostaw margines na obramowania i cienie.

## Generowanie i kontrola

W katalogu głównym repozytorium po `npm ci` możesz szybko przebudować pojedynczy model, np. `npm run model -- casio_fx-82ms`. Przy dodawaniu modelu uruchom `npm run build`, aby zaktualizować też katalog. Potem wykonaj `npm test`. Przyjrzyj się przodowi i tyłowi urządzenia po obrocie. Przedstawione formy to płaskorzeźby o pikselowej siatce. Ten generator sprawdza się przy prostokątnych obudowach z przyciskami.

Generator scala sąsiednie powierzchnie o jednakowym kolorze. Model ma trzy siatki `Front`, `Back` i `Edges`, indeksowane trójkąty, normalne oraz kolory wierzchołków `COLOR_0`. Podstawowa jednostka glTF to metr. Oś +Y wskazuje górę, +Z przód. Plik nie wymaga dodatkowych tekstur ani rozszerzeń. Kontur i cień pod urządzeniem dodaje strona.

Przebudowa nadpisuje `model.glb` na podstawie `model.json`. Przy modyfikacjach w Blenderze zachowaj osobny plik roboczy. Odtworzenie receptury z dowolnej siatki GLB nie jest częścią generatora.

### Pochylony panel

Opcjonalne pole `body.tiltPanel` podnosi górną część frontu wraz z ekranem i detalami. W modelu privileg Solar 30 wartość `{"height":48,"rise":19}` oznacza nachylenie na 48 wierszach siatki. Górna krawędź jest wyższa o 19 jednostek, a ostatni wiersz leży na poziomie klawiatury.

### Obudowa z zawiasem

W rozkładanych urządzeniach narysuj obie części w pozycji otwartej. Współrzędne liczy się na płasko. Wartość `"hinge": {"y": 103, "angle": 25}` w `body` ustawia zgięcie na linii Y = 103 i podnosi górną część o 25° względem płaszczyzny klawiatury. Kąt może wynosić od 1 do 60°. Przód i tył zginają się razem. Wybierz jedno z pól `hinge` i `tiltPanel` zależnie od konstrukcji.

### Obrys

Opcjonalne pole `body.outline` określa wcięcia brzegów. Każdy punkt ma postać `[wiersz, margines]` albo `[wiersz, lewy, prawy]` dla obudowy asymetrycznej. Przykładowo `[[0, 0], [40, 4], [70, 4, 0]]` zwęża korpus o 4 jednostki z obu stron do wiersza 40 i przywraca prawy brzeg w wierszu 70. Numery wierszy muszą rosnąć, a każdy margines musi być mniejszy niż połowa szerokości. Między punktami generator płynnie zmienia szerokość. Przed pierwszym i za ostatnim punktem stosuje najbliższą wartość. Obrys przycina obie strony wraz z ich detalami.
