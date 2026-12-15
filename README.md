# Fencing Mind

Aplikacja PWA do treningu koncentracji i reakcji w szermierce. **Reakcje ruchowe** prowadzą pełnoekranowy trening kolorami w rundach. **GO / NO-GO** i ekranowy **Stop-Signal** zapisują odpowiedzi, a **Stop-Signal ruchowy** prowadzi ćwiczenie sygnałami GO i STOP. **Tablice Schultego** mierzą czas odnajdywania liczb. Schulte i GO / NO-GO mają rankingi TOP 10.

## Uruchomienie lokalne

Wymagany Node.js 22.18 lub nowszy.

```sh
npm ci
npm run dev
```

`npm test` sprawdza silniki treningu, obliczanie wyników, retencję i przywracanie danych. `npm run lint` sprawdza kod za pomocą ESLint. `npm run build` sprawdza typy i tworzy w `dist/` gotowe pliki statyczne wraz z wersjonowanym Service Workerem.

## Reakcje ruchowe

- **Start** rozpoczyna pierwszą rundę. Trening automatycznie przechodzi przez przerwy i kolejne rundy. Po powrocie aplikacji z tła użyj **Wznów**.
- Podczas treningu aplikacja prosi przeglądarkę o utrzymanie aktywnego ekranu. Gdy przeglądarka tego nie umożliwi, aplikacja pokazuje instrukcję zmiany ustawień telefonu. [Autoblokada na iPhonie](https://support.apple.com/pl-pl/guide/iphone/-iph7117338a8/ios)
- Łączny czas sesji obejmuje aktywne rundy i automatyczne przerwy. Podsumowanie pokazuje również liczbę wyświetlonych sygnałów i użytych kolorów.
- Zestawy z etapu 01 zachowują zapisane wartości. Nowe pola otrzymują ustawienia domyślne przy odczycie.

## GO / NO-GO i Stop-Signal

- W trakcie sesji w trybie ekranowym dotykaj dużego obszaru reakcji. W Stop-Signal udział prób STOP ustawia się suwakiem od 10% do 50% co 5 punktów procentowych.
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

## Aktualizacje aplikacji

- Fencing Mind sprawdza aktualizacje przy otwarciu z internetem, po odzyskaniu połączenia i po powrocie na pierwszy plan po co najmniej 15 minutach. Automatyczne sprawdzenia są ograniczone do jednego na 30 sekund na otwarte okno.
- Gdy pojawi się **Dostępna aktualizacja Fencing Mind**, wybierz **Aktualizuj teraz** po zakończeniu treningu lub zapisu. Pobrana wersja może zostać uruchomiona także offline. **Później** ukrywa komunikat o tej wersji w bieżącym oknie i pozostawia aplikację otwartą.
- W **Ustawienia → Wersja aplikacji** sprawdzisz aktualny numer i ponownie wyświetlisz oczekującą aktualizację przyciskiem **Sprawdź aktualizacje**. Jeśli nic nie czeka i brakuje połączenia, aplikacja poinformuje, że nie może sprawdzić wersji.
- Na iPhonie i Androidzie system może wstrzymać aplikację w tle. Otwórz ją z ikony, aby umożliwić ponowne sprawdzenie. Na komputerze aktualizacja w jednej karcie pozostawia pozostałe karty otwarte. Mogą same zaproponować przeładowanie. [Cykl życia Service Workera](https://web.dev/articles/service-worker-lifecycle)
- Pierwsze przejście z etapu 05A korzysta z mechanizmu przeglądarki. Otwórz aplikację online, aby przeglądarka mogła pobrać nową wersję. Po pobraniu zamknij wszystkie otwarte okna Fencing Mind i uruchom aplikację ponownie. Dane pozostają w IndexedDB, a dotychczasowa instalacja nadal działa.

Jeśli po aktualizacji aplikacja nadal ma starą ikonę na ekranie początkowym, system może wyświetlać ikonę zapisaną podczas instalacji. Chrome na Androidzie może odświeżyć ją z opóźnieniem. Na iPhonie i w przypadku niektórych skrótów na Androidzie może być potrzebne ponowne dodanie aplikacji z przeglądarki. Przed usunięciem dotychczasowej instalacji wyeksportuj dane do JSON. [Aktualizacje ikon PWA](https://web.dev/learn/pwa/update#updating_metadata)

## Historia i przenoszenie danych

Historia, rankingi, ustawienia i zestawy są przechowywane lokalnie w IndexedDB dla danego adresu. GitHub Pages udostępnia pliki aplikacji. Dane między adresami, przeglądarkami i urządzeniami można przenieść za pomocą kopii zapasowej.

- Historia obejmuje sesje Schultego, GO / NO-GO i ekranowego Stop-Signal przez 7 × 24 godziny od zakończenia. TOP 10, ustawienia i zestawy są przechowywane bezterminowo. Nowe Reakcje ruchowe i ruchowy Stop-Signal pokazują podsumowanie po treningu. Starsze wyniki tych trybów są nadal dostępne w archiwum kopii zapasowej.
- W **Ustawienia → Dane na urządzeniu** wybierz **Eksportuj dane**. Plik JSON zawiera zapisane ustawienia, zestawy, rankingi i zachowane wyniki. Możesz go pobrać także offline.
- Wybierz **Importuj dane** i otwórz plik JSON. Gdy aplikacja potwierdzi sprawdzenie pliku, przejrzyj podgląd i kliknij **Przywróć dane → Zastąp dane**. Import zastępuje komplet danych na bieżącym urządzeniu. Aby móc wrócić do wcześniejszego stanu, najpierw pobierz osobną kopię. Wygasłe sesje z kopii są pomijane.
- Plik UTF-8 JSON w formacie `fencing-mind-backup` ma wersję `1` i datę eksportu. Przechowuje wyniki i ustawienia w czytelnej postaci. Szczegóły danych oraz zasady dodawania kolejnych wersji są w [specyfikacji](SPEC.md#retencja-i-kopie-zapasowe).

## Publikacja aktualizacji

W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source** na **GitHub Actions**. Każdy push do `main` uruchamia workflow **Deploy to GitHub Pages**, który instaluje zależności, testuje kod, uruchamia lint, buduje wersję produkcyjną i publikuje zawartość `dist/`. Wynik wdrożenia jest dostępny na karcie **Actions**. [Konfiguracja źródła GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Do sprawdzenia wersji produkcyjnej lokalnie uruchom `npm run build` i `npm run preview`, a potem otwórz [podgląd pod ścieżką projektu](http://127.0.0.1:4173/Fencing_Mind/). Trasę modułu aplikacja przechowuje po znaku `#`, więc odświeżenie modułu pobiera tę samą stronę wejściową.

## Architektura

- `src/modules/` zawiera konfiguracje modułów, model kolorów i silnik rund. Silnik wyznacza terminy rund, przerw i sygnałów na zegarze monotonicznym. Odstępy przechowujemy jako całkowitą liczbę milisekund.
- `src/data/` zawiera typy i obsługę IndexedDB. Ustawienia modułów, zestawy ruchowe, ukończone sesje i stałe rankingi mają osobne magazyny.
- `scripts/` przygotowuje cache offline dla wersji produkcyjnej, łącznie z fontami oraz grafiką. Numer widoczny w ustawieniach pochodzi z `package.json`, a wersja cache wynika z zawartości buildu.
