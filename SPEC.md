# Fencing Mind

Prywatna aplikacja PWA do treningu koncentracji i reakcji w szermierce. Zestawy, ustawienia, rankingi i historia są przechowywane lokalnie w IndexedDB.

## Ekran główny i nawigacja

- Ekran główny używa jednej siatki kart. Na szerokim ekranie pokazuje cztery moduły w rzędzie, dwa równe panele informacji i pełny panel propozycji. W układzie mobilnym karty tworzą siatkę 2 × 2, a przy wąskim ekranie panele informacji układają się pionowo.
- Karty używają ikon modułów i czterech dostarczonych ilustracji WEBP.
- Ostatnia aktywność odczytuje trzy najnowsze sesje z historii, z uwzględnieniem jej retencji. Propozycje i katalog prowadzą do rzeczywistych modułów. Kalendarz, profil, Dziennik, Akademia Szpady i Taktyka mają stan „Wkrótce”. Historia i rankingi TOP 10 są dostępne z ekranu głównego oraz z katalogu treningów.
- Nawigacja boczna działa od 1024 px. Pasek mobilny zawiera Start, Taktykę, Akademię, Dziennik i Więcej. Panel Więcej udostępnia Kalendarz, Profil zawodnika, Wszystkie treningi i Ustawienia. Natywny dialog obsługuje fokus, klawisz Escape i zamknięcie poza panelem. Pasek uwzględnia bezpieczny obszar u dołu, a aktywne sesje otwierają się w dialogach ponad nim.

## Reakcje ruchowe

- Sesja ma od 1 do 10 rund. Czas rundy wynosi od 00:30 do 05:00, a przerwa od 00:00 do 03:00. Czas ustawia się w osobnych polach minut i sekund. Zestawy przechowują go w sekundach.
- Aktywny trening wypełnia ekran bieżącym kolorem. Czerwień używana w treningu i jego konfiguracji ma wartość `#E85B65`. Nagłówek pokazuje numer rundy i licznik `MM:SS`. Przerwa ma duży licznik centralny.
- Sygnały dźwiękowe oznaczają początek rundy, koniec rundy, ostatnie pięć sekund przerwy i koniec sesji. Krótsza przerwa wykorzystuje tylko odpowiednie sekundy. Spóźnione ostrzeżenia są pomijane. Pauza wstrzymuje odliczanie i przerywa zaplanowane dźwięki.
- Konfiguracja zawiera przełącznik dźwięku, suwak 0–100% i próbkę sygnału startowego. Domyślna głośność to 70%. Zestawy bez zapisanego poziomu dostają wartość domyślną przy odczycie.
- Ukończenie sesji pokazuje podsumowanie bieżącego treningu bez zapisu w historii. Wyjście z rozpoczętej sesji przyciskiem „Zakończ” wymaga potwierdzenia.

## GO / NO-GO

Domyślnie sesja ma 30 prób, poziom normalny i opcjonalny żółty wyłączony. Dostępne są 20, 30, 50 oraz własna liczba od 10 do 100. Zielony wymaga dotknięcia, czerwony i żółty wymagają powstrzymania reakcji. Pula docelowa to 70% GO i 30% NO-GO, po zaokrągleniu liczby prób NO-GO. Przy włączonym żółtym różnica liczby czerwonych i żółtych prób wynosi najwyżej jeden. Losowanie ogranicza serie do czterech prób GO i trzech NO-GO.

| Poziom | Okno odpowiedzi | Losowe oczekiwanie na bodziec |
| --- | ---: | ---: |
| Łatwy | 1100 ms | 1000–1800 ms |
| Normalny | 900 ms | 650–1550 ms |
| Trudny | 650 ms | 450–1800 ms |

Między próbami dochodzi neutralna przerwa 280–450 ms. Parametry są wartościami projektowymi aplikacji. Dźwięk jest opcjonalny i towarzyszy ukończeniu sesji. Głośność domyślna wynosi 70%.

## Stop-Signal

Tryb ekranowy domyślnie używa 30 prób i 25% prób STOP. Liczbę prób można ustawić w zakresie 10–100. Suwak udziału STOP obejmuje 10–50% co 5 punktów procentowych w obu trybach. Wcześniejsza wartość jest odczytywana jako najbliższa wartość suwaka. Liczba prób STOP wynika z zaokrąglenia wybranego udziału. Przy niskim udziale silnik dopuszcza dłuższe serie GO w zakresie niezbędnym do zachowania kwoty, również po pauzie. Zielony oznacza GO. W próbie STOP czerwony pojawia się po zielonym. Pierwsze dotknięcie w próbie STOP pozostaje w historii także wtedy, gdy nastąpiło przed zmianą koloru.

Opóźnienie jest regulowane od 100 do 600 ms co 25 ms. Domyślne opóźnienie wynosi 250 ms. Skończone liczby są zaokrąglane do najbliższego kroku i ograniczane do zakresu, a brak wartości lub wartość nienumeryczna daje 250 ms. Reguła obowiązuje przy odczycie ustawień i przy tworzeniu silnika sesji.

W trybie adaptacyjnym udane powstrzymanie wydłuża kolejne opóźnienie STOP o 25 ms, a dotknięcie w próbie STOP skraca je o 25 ms, w granicach 100–600 ms. Okno próby wynosi 1000 ms, z co najmniej 300 ms widoczności STOP w razie spóźnionego renderowania. Neutralna przerwa wynosi 280–450 ms, a oczekiwanie na sygnał 650–1500 ms.

Tryb ruchowy używa stałego opóźnienia. Zielony nakazuje rozpocząć ruch, a czerwony go przerwać. Podsumowanie pokazuje liczbę wyświetlonych sygnałów według typu próby bez zapisu w historii.

## Pomiar i historia prób

- Aplikacja używa zegara monotonicznego. Znacznik prezentacji bierze z momentu zatwierdzenia sygnału w klatce przeglądarki, a czas odpowiedzi ze zdarzenia dotknięcia. Wyświetlacz i przetwarzanie wejścia ograniczają dokładność pomiaru. [Cykl renderowania przeglądarki](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)
- Statystyki czasu GO obejmują odpowiedzi w próbach bez zaplanowanego STOP. Poprawność to udział poprawnych reakcji GO i prawidłowych powstrzymań w ukończonych próbach. Średnia, mediana i minimum są wyliczane z historii prób.
- Ukończona sesja ekranowa zachowuje faktyczną kolejność prób, znaczniki prezentacji GO i STOP oraz znacznik pierwszej odpowiedzi, jeśli wystąpiła.
- W ekranowym Stop-Signal przydział dotknięcia zależy od znacznika zdarzenia. Ostatnia chwila okna jest włączona. Przeglądarka może dostarczyć dotknięcie po przełączeniu ekranu na neutralny lub pokazaniu następnego bodźca. Podczas sesji silnik może wtedy uzupełnić wcześniejszą próbę i uwzględnić korektę przy ustalaniu opóźnienia kolejnych, jeszcze nierozpoczętych prób STOP. Pierwszeństwo ma najwcześniejszy dopuszczalny znacznik, także przy innej kolejności dostawy.
- Po ostatniej próbie ekranowy Stop-Signal pozostaje neutralny przez 300 ms, by zebrać zdarzenia już wykonane w jej oknie. Po utrwaleniu sesji wynik jest zamknięty. Zdarzenia niedostarczone do tego czasu lub pozbawione znacznika porównywalnego z zegarem sesji pozostają poza pomiarem.
- Pauza po przejściu w tło lub przy potwierdzaniu wyjścia odkłada pokazaną próbę Stop-Signal jako przerwaną. Taka próba jest wyłączona z wyniku i adaptacji. Przed wznowieniem silnik losuje kolejność pozostałych prób z tej samej puli GO/STOP. Gdy w puli pozostał tylko jeden możliwy typ, następna próba wynika z kwoty.
- Podczas Stop-Signal przycisk Zakończ, standardowe Wstecz w historii bieżącej aplikacji i przejście do innego jej ekranu proszą o potwierdzenie. Anulowanie pozostawia sesję na pauzie z przyciskiem Wznów. Potwierdzone przerwanie odrzuca sesję w toku. Opuszczanie dokumentu korzysta z mechanizmu przeglądarki, którego dostępność zależy od przeglądarki i gestu systemowego. [Ograniczenia `beforeunload`](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event)

## Tablice Schultego

- Tablice 4×4, 5×5 i 6×6 zawierają odpowiednio wszystkie liczby od 1 do 16, 25 i 36. Każda liczba pojawia się raz, a kolejność w siatce jest losowana osobno dla każdej tablicy. W ćwiczeniu wybiera się liczby rosnąco.
- Pierwsze wyświetlenie tablicy rozpoczyna pomiar na zegarze monotonicznym. Ostatnie poprawne dotknięcie od razu kończy próbę. Wynik jest prezentowany do 0,01 s. Stoper widoczny i ukryty korzystają z tego samego zegara. Gdy aplikacja przechodzi w tło, zasłania tablicę i pauzuje pomiar do świadomego wznowienia.
- Błędne dotknięcie zwiększa licznik błędów i na krótko zmienia wygląd dotkniętej komórki. Oczekiwana liczba pozostaje ta sama. Wynik czasowy nie zawiera kar.
- W sesji trzech tablic każda tablica jest zapisywana i oceniana w rankingu od razu. Po trzeciej aplikacja pokazuje trzy czasy i ich średnią.

## Rankingi i nagrody

- Każdy rozmiar tablicy ma osobny TOP 10. Czas jest porównywany do 0,01 s. Przy równym czasie rozstrzyga mniejsza liczba błędów. Tryb stopera i długość sesji nie zmieniają rankingu.
- GO / NO-GO ma osobne zestawienia według trudności, liczby prób i ustawienia żółtego NO-GO. Kwalifikuje się ukończona sesja z poprawnością co najmniej 90% i co najmniej pięcioma poprawnymi odpowiedziami GO. Sortowanie uwzględnia średni czas reakcji GO do 0,01 ms, a przy remisie wyższą poprawność. Sesje bez pełnej konfiguracji zachowują zapisane metryki w okresie retencji historii.
- Przy pełnym remisie w obu modułach pierwszeństwo zachowuje wcześniej zapisany wynik. Pierwsze trzy pozycje w momencie zapisu dają odpowiednio złoty, srebrny lub brązowy medal. Medale są przyznawane także przy ponownym wejściu do TOP 3. Napis **Nowy rekord!** oznacza poprawę istniejącej pierwszej pozycji.
- Każde miejsce na podium ma krótki dźwięk. Przełącznik **Dźwięki nagród** działa niezależnie od dźwięków treningu. Dźwięk korzysta z interakcji rozpoczęcia lub wznowienia sesji i jest odtwarzany, gdy przeglądarka udostępnia aktywny kontekst audio. Medale respektują ograniczenie animacji.
- Ranking jest przechowywany niezależnie od historii i bezterminowo. Zapis wyniku i aktualizacja rankingu w IndexedDB są jedną transakcją.

## Retencja i kopie zapasowe

- Historia obejmuje wyłącznie Tablice Schultego, GO / NO-GO i ekranowy Stop-Signal. Sesja wygasa po przekroczeniu 7 × 24 godzin od `completedAt` według zegara urządzenia. Sesja dokładnie na granicy pozostaje w historii.
- Aplikacja usuwa wygasłe sesje przy uruchomieniu, odczycie historii, powrocie na pierwszy plan i co minutę, gdy dokument jest widoczny. Po zamknięciu aplikacji czyszczenie następuje przy jej następnym otwarciu. Odczyt i usuwanie z historii korzystają z jednej transakcji.
- Wcześniejsze wyniki Reakcji ruchowych i ruchowego Stop-Signal pozostają w bazie oraz w kopiach w sekcji `archivedSessions`. Ekran historii ich nie pokazuje. Nowe treningi w obu trybach mają wyłącznie podsumowanie bieżącej sesji.
- Ustawienia, presety i TOP 10 pozostają w osobnych magazynach i są poza retencją. Wersja schematu IndexedDB pozostaje 2.
- Kopia UTF-8 JSON używa pól `format` z wartością `fencing-mind-backup`, `version` z wartością `1`, daty UTC `exportedAt` w ISO 8601 oraz `data`. Sekcja `data` zawiera `settings`, `presets`, `rankings`, `sessions` i `archivedSessions`. Zachowuje identyfikatory, daty zakończenia, metryki, próby i kolejność TOP 10. Ustawienia mogą zawierać tylko grupy zapisane na danym urządzeniu. Brakujące starsze opcje otrzymują obowiązujące wartości domyślne. Kopia pomija wygasłą historię oraz zasoby i cache PWA.
- W ustawieniach wybór pliku sprawdza jego wersję, strukturę, typy, rozpoznawane wartości, zakresy i identyfikatory. Przed zapisem aplikacja pokazuje datę i liczby danych do odtworzenia. Dopiero „Zastąp dane” uruchamia jedną transakcję dla czterech magazynów. Przerwana transakcja cofa całą operację. Podczas importu wygasłe sesje są pomijane, a TOP 10 i archiwum pozostają.
- Kopia zawiera dane w czytelnym JSON. Przy dużych plikach odczyt i zapis zależą od pamięci i limitu miejsca przeglądarki. Wersjonowanie kopii działa niezależnie od IndexedDB. Nowe sekcje danych wymagają kolejnej wersji kopii, walidatora i jawnej migracji obsługiwanej wersji wejściowej do aktualnego modelu. Starsza aplikacja zgłasza nieobsługiwaną wersję przed zapisem.

## Cykl aktualizacji PWA

- Produkcyjny Vite publikuje aplikację i własny Service Worker pod `/Fencing_Mind/`. Manifest uruchamia stronę z tego zakresu w trybie `standalone`. Ten sam mechanizm działa na karcie i w uruchomieniu z ikony. Podgląd deweloperski nie rejestruje Workera.
- Worker pobiera komplet plików buildu do odrębnego cache wersjonowanego skrótem zawartości. Sprawdza zgodność pobranego HTML ze skrótem wygenerowanym przez build. Błąd pobierania lub rozbieżność HTML pozostawia działający cache obecnej wersji. Nawigacja nadal korzysta z buforowanej aplikacji i routingu po znaku `#`.
- Sprawdzanie wykorzystuje bieżącą rejestrację oraz `ServiceWorkerRegistration.update()`. Następuje przy uruchomieniu z siecią, po odzyskaniu połączenia i po powrocie po co najmniej 15 minutach w tle. Aplikacja nie używa ciągłego odpytywania. Automatyczne sprawdzenia w jednym oknie mają co najmniej 30 sekund odstępu.
- Komunikat pojawia się po ukończeniu instalacji oczekującego Workera. **Później** ukrywa go dla tej instalacji w bieżącym oknie. Ręczne **Sprawdź aktualizacje** w sekcji **Wersja aplikacji** może pokazać go ponownie. Informacja o aktualnej wersji wymaga udanego sprawdzenia online. Numer aplikacji pochodzi z `package.json`.
- Po wybraniu **Aktualizuj teraz** otwarty trening lub dialog, podgląd importu i zapisy danych w bieżącym oknie blokują przeładowanie. Aplikacja prosi oczekującego Workera o aktywację i przeładowuje okno raz, dopiero po przejęciu kontroli i ponownym sprawdzeniu blokad. Jeśli inna operacja rozpoczęła się w międzyczasie, użytkownik może ponowić próbę po jej zakończeniu. Zmiana kontrolera w innej karcie pozostawia jej dokument otwarty.
- Aktualizacja jest możliwa offline po pobraniu wszystkich zasobów. Błąd aktywacji lub brak odpowiedzi pozwala ponowić próbę. Worker porządkuje wyłącznie swój cache zasobów i zachowuje poprzedni cache dla zasobów z hashem używanych przez otwarte dokumenty. Aktualizacja nie zmienia schematu IndexedDB ani danych w magazynach użytkownika.
- iOS i Android mogą wstrzymywać aplikację w tle, a dostępność aktualizacji zależy także od chwili dostarczenia plików przez CDN. Starsze klienty z etapu 05A pozwalają przeglądarce aktywować Worker po zamknięciu ich otwartych dokumentów. [Cykl życia Service Workera](https://web.dev/articles/service-worker-lifecycle) · [Aplikacje z ekranu początkowego iOS](https://webkit.org/blog/17333/)
