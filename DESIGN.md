# DESIGN.md: Kierunek Wizualny Camping Tycoon

## Design Read & Pokrętła (Dials)
Reading this as: mobile-first illustrated campground management simulation (tycoon game) for Polish camping enthusiasts, in a warm cartographic park-ranger handbook style, dial `ENERGY 2 / RHYTHM 2 / MOTION 2`.

- **ENERGY 2 (Zrównoważona):** Ciepły, rzemieślniczy styl ilustrowanego planu kempingu i drewnianych szyldów terenowych bez agresywnych neonów i bez sterylnej szarości.
- **RHYTHM 2 (Spójny z celowymi przełamaniami):** Mapa SVG pełni rolę głównej sceny; panele zarządzania łączą tabelaryczny grafik rezerwacji, zróżnicowane karty rozbudowy, suwaki cennika z etykietami elastyczności oraz dwukolumnowy układ split-screen na komputerach.
- **MOTION 2 (Celowy ruch z kontrolą):** Subtelny ruch wody, kołysanie łódki, płomień ogniska oraz dymki przychodów na mapie informują o żyjącym kempingu; ruch reaguje na pauzę gry, przełącznik animacji w ustawieniach oraz `prefers-reduced-motion: reduce`.

## Paleta Kolorów (2 kolory bazowe + 1 neutralny pergamin + 1 akcent)
1. **Leśny Sosnowy (Core 1):** `#162b1f` / `#1e3829` (ramy nawigacji, nagłówki i przyciski akcji `#1f5c3a`).
2. **Pergamin Piaskowy (Core 2 / Neutral):** `#f5eddc` / `#fbf7ee` w trybie dziennym oraz `#132219` / `#1b3024` w trybie nocnym.
3. **Bursztyn Ogniska (Akcent):** `#b86b14` / `#f5b841` stosowany wyłącznie jako celowy akcent (wskaźnik wybranej zakładki, aktywne tempo symulacji, gotowość do ekspansji).

Wszystkie pary tekstu i tła w obu motywach (Dzień i Noc) spełniają normę WCAG AA (minimum 4.5:1 dla tekstu zwykłego oraz 3.0:1 dla dużego tekstu i obrysów kontrolek).

## Jednozdaniowe uzasadnienia decyzji projektowych (R-31)
- **Dlaczego ta paleta kolorów?** Leśna zieleń, piaskowy pergamin i bursztyn ogniska bezpośrednio oddają materiały prawdziwego pola biwakowego (sosny, żwirowe alejki, drewno i światło lampionu) w trybie dziennym i nocnym.
- **Dlaczego ten układ (layout)?** Na telefonie pełnoekranowa mapa `100dvh` z dolnym paskiem zakładek pozwala grać jedną ręką, a na szerokim ekranie podział split-screen pozwala zarządzać rezerwacjami i cennikiem przy jednoczesnym podglądzie żyjącego kempingu.
- **Dlaczego ta typografia?** Zaokrąglony krój `Fredoka` w nagłówkach nawiązuje do frezowanych drewnianych drogowskazów kempingowych, a `Inter` z cyframi tabelarycznymi (`tabular-nums`) zapewnia czytelność kwot, dni i obłożenia bez skakania szerokości tekstu.
- **Dlaczego taka skala odstępów i zaokrągleń?** Zróżnicowane promienie (`6px` dla komórek grafiku i znaczników statusu, `12px` dla przycisków i pól, `16px` dla kart i arkuszy `<dialog>`) odróżniają kontrolki od kontenerów, a pola dotykowe minimum `44x44px` z odstępami chronią przed przypadkowymi kliknięciami kciukiem.
- **Dlaczego karty w katalogu i biurze mają różną strukturę?** Widoki są dopasowane do decyzji gracza: zakładka Rezerwacje łączy listę zapytań z tabelą 5-dniowego grafiku, Zarządzanie używa suwaków z oceną uczciwości ceny, a Biuro zestawia kartę ekspansji z rachunkiem zysków i strat.
- **Dlaczego autorskie ilustracje i ikony SVG?** Wektorowe kafle kempingu zmieniają detale wraz z poziomem budynku (Lvl 1 do Lvl 3) oraz biomem lokalizacji (rzeka, jezioro, Bałtyk z parawanami, górski potok, alpejski fiord), a lekkie ikony SVG eliminują blokujące renderowanie zewnętrzne arkusze ikon.
