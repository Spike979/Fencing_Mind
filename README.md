# Fencing Mind

Aplikacja PWA do treningu koncentracji i reakcji w szermierce. **Reakcje ruchowe** prowadzą pełnoekranowy trening kolorami w rundach. **GO / NO-GO** i ekranowy **Stop-Signal** zapisują odpowiedzi, a **Stop-Signal ruchowy** prowadzi ćwiczenie sygnałami GO i STOP. **Tablice Schultego** mierzą czas odnajdywania liczb. Ukończone treningi trafiają do lokalnej historii, a Schulte i GO / NO-GO mają rankingi TOP 10.

## Uruchomienie lokalne

Wymagany Node.js 22.18 lub nowszy.

```sh
npm ci
npm run dev
```

`npm test` sprawdza silniki treningu, losowanie bodźców i obliczanie wyników. `npm run lint` sprawdza kod za pomocą ESLint. `npm run build` sprawdza typy i tworzy w `dist/` gotowe pliki statyczne wraz z wersjonowanym Service Workerem.

## Reakcje ruchowe

- **Start** rozpoczyna pierwszą rundę. Trening automatycznie przechodzi przez przerwy i kolejne rundy. Po powrocie aplikacji z tła użyj **Wznów**.
- Podczas treningu aplikacja prosi przeglądarkę o utrzymanie aktywnego ekranu. Gdy przeglądarka tego nie umożliwi, aplikacja pokazuje instrukcję zmiany ustawień telefonu. [Autoblokada na iPhonie](https://support.apple.com/pl-pl/guide/iphone/-iph7117338a8/ios)
- Łączny czas sesji obejmuje aktywne rundy i automatyczne przerwy. Historia zapisuje też liczbę wyświetlonych sygnałów i różnych użytych kolorów.
- Zestawy z etapu 01 zachowują zapisane wartości. Nowe pola otrzymują ustawienia domyślne przy odczycie.

## GO / NO-GO i Stop-Signal

- W trakcie sesji w trybie ekranowym dotykaj dużego obszaru reakcji. Na ekranie konfiguracji każdy tryb podaje reguły dla swoich sygnałów.
- Po przejściu aplikacji w tło trening czeka na **Wznów**. Przerwana próba jest wyłączona z oceny, a Stop-Signal ponownie losuje kolejność pozostałych prób. Historia zachowuje kolejność wyświetleń i zarejestrowane odpowiedzi.
- Czasy reakcji są pomiarem przeglądarkowym. Na odczyt wpływają urządzenie, ekran i opóźnienie obsługi wejścia.

## Tablice Schultego i rankingi

- Wybierz 4×4, 5×5 albo 6×6, jedną lub trzy tablice i widoczność stopera. Po ostatnim poprawnym dotknięciu wynik bieżącej tablicy pojawia się automatycznie.
- **Rankingi TOP 10** znajdziesz na ekranie głównym. Schulte porównuje osobno rozmiary tablic, a GO / NO-GO osobno ustawienia trudności, liczby prób i żółtego sygnału.
- Wynik w TOP 3 pokazuje medal od razu po ocenie. Dźwięki nagród można wyłączyć w ustawieniach aplikacji.

## Instalacja i praca offline

Adres testowy GitHub Pages to [Fencing Mind](https://spike979.github.io/Fencing_Mind/).

- **iPhone.** Otwórz aplikację w Safari, stuknij **Udostępnij**, a następnie **Dodaj do ekranu początkowego**.
- **Android.** Otwórz aplikację w Chrome i z menu wybierz **Zainstaluj aplikację** lub **Dodaj do ekranu głównego**.
- **Offline.** Otwórz aplikację z dostępem do internetu. Poczekaj na komunikat **Gotowa do pracy offline** w ustawieniach.

Historia, rankingi, ustawienia i zestawy są przechowywane lokalnie w IndexedDB dla danego adresu. GitHub Pages udostępnia pliki aplikacji. Dane zapisane pod `127.0.0.1` pozostają w lokalnym podglądzie, a adres GitHub Pages zaczyna z osobną bazą.

## Publikacja aktualizacji

W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source** na **GitHub Actions**. Każdy push do `main` uruchamia workflow **Deploy to GitHub Pages**, który instaluje zależności, testuje kod, uruchamia lint, buduje wersję produkcyjną i publikuje zawartość `dist/`. Wynik wdrożenia jest dostępny na karcie **Actions**. [Konfiguracja źródła GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Do sprawdzenia wersji produkcyjnej lokalnie uruchom `npm run build` i `npm run preview`, a potem otwórz [podgląd pod ścieżką projektu](http://127.0.0.1:4173/Fencing_Mind/). Trasę modułu aplikacja przechowuje po znaku `#`, więc odświeżenie modułu pobiera tę samą stronę wejściową.

## Architektura

- `src/modules/` zawiera konfiguracje modułów, model kolorów i silnik rund. Silnik wyznacza terminy rund, przerw i sygnałów na zegarze monotonicznym. Odstępy przechowujemy jako całkowitą liczbę milisekund.
- `src/data/` zawiera typy i obsługę IndexedDB. Ustawienia modułów, zestawy ruchowe, ukończone sesje i stałe rankingi mają osobne magazyny.
- `scripts/` przygotowuje cache offline dla wersji produkcyjnej, łącznie z fontami oraz grafiką. Nowy Service Worker aktywuje się po zamknięciu kart korzystających ze starszej wersji.
