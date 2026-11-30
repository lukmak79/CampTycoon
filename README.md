# Camping Tycoon

Ilustrowana gra ekonomiczna o prowadzeniu pola kempingowego, napisana w TypeScript + Vite z wektorową mapą SVG i syntezą dźwięków Web Audio API.

## Podgląd na żywo (GitHub Pages)
Każdy push na gałąź `main` automatycznie uruchamia testy, buduje paczkę produkcyjną i publikuje grę pod adresem:
https://lukmak79.github.io/CampTycoon/

Przy pierwszym uruchomieniu gra wita właściciela ekranem podania imienia, dzięki czemu goście, maskotka Gienio i raporty zwracają się do gracza bezpośrednio po imieniu.

## Struktura projektu
- `src/config/`: definicje 5 lokalizacji i biomów wizualnych, 9 typów obiektów (poziomy Lvl 1 do 3), kadry, promocji, 30 wyzwań oraz zdarzeń losowych.
- `src/engine/`: czyste moduły ekonomii, systemu rezerwacji, migracji zapisów (`v2` do `v6`), linii kredytowej oraz pętli dobowej.
- `src/render/`: wektorowe ilustracje SVG budynków i pojazdów, mapa dostępna z klawiatury, pasek HUD, panele zakładek oraz natywne okna `<dialog>`.
- `src/audio/`: syntezator efektów dźwiękowych oparty na Web Audio API.
- `src/styles/main.css`: system projektowy z motywem dziennym i nocnym (kontrast WCAG AA), zapytaniami kontenerowymi (`@container`) i układem responsywnym (widok mobilny `100dvh` oraz widok dwukolumnowy na komputerach).
- `tests/`: testy jednostkowe silnika w Vitest.

## Uruchomienie lokalne
```bash
npm install
npm run dev
```

Budowanie wersji produkcyjnej i testy:
```bash
npm test
npm run build
```
