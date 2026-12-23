# Status projektu

## TECH-01A — odtworzenie środowiska na nowym komputerze (23.12.2026)

Kopia w `C:\work2021\Fencing_Mind` jest dostępna na lokalnym NTFS. Odczytano kod, dokumentację, audyty UI-01/UI-02, prototyp R06 oraz manifest zależności. W katalogu są `.git`, `node_modules` i `dist`; zgodności z niedostępnym oryginałem na USB nie potwierdzono. Git 2.56.1 pokazuje `main...origin/main` przy commicie `eed068d8889a98f86f55a5caa04a324579adea4a`. Drzewo robocze zawiera wcześniejsze zmiany i pliki UI-02 oraz nowe dokumenty TECH-01A; nie wykonywano operacji zapisu Git.

`package.json` wymaga Node.js `>=22.18.0`, a workflow wdrożeniowy używa Node 24. Po zgodzie właściciela zainstalowano Node.js 24.24.0 z npm 11.21.3 w profilu użytkownika oraz Git 2.56.1; Node.js dodano do ścieżki użytkownika. Skopiowane `node_modules` przeszło `npm ls --depth=0 --offline`; `npm ci` nie było potrzebne do bieżących kontroli. Na nowym komputerze przeszły `npm test` (**65/65**), test harmonogramu R06 (**5/5**), `npm run lint`, `npm run typecheck` i `npm run build` (Vite 7.3.8, 1638 modułów). Serwer Vite uruchomiono pod `http://127.0.0.1:5173/`; strona główna i adres `http://127.0.0.1:5173/#/reakcje-ruchowe` zwróciły HTTP 200, a serwer udostępnił kod modułu. Automatyzacja przeglądarki nie uruchomiła się z powodu błędu pomocniczego procesu, więc nie wykonano bieżącej kontroli wizualnej.

Aktualny punkt pracy i procedura przenoszenia znajdują się w `HANDOFF.md`. Zmiany TECH-01A dotyczą wyłącznie dokumentacji.

## Etap UI-02 — pilotaż do oceny właściciela

Wspólne tokeny wizualne wyprowadzono z zatwierdzonej strony głównej. Reakcje ruchowe używają ich na ekranie konfiguracji, w dialogach, stanach treningu i wynikach. Zasady oraz komponenty są opisane w `DESIGN_SYSTEM.md`, a materiał porównawczy i wyniki kontroli w `audits/UI-02/RAPORT.md`. Pozostałe moduły oraz środowisko R06 nie były przebudowywane. Ostateczna akceptacja wyglądu należy do właściciela; UI-03 i R07 nie rozpoczęto.

## Etap 05D.1

Lokalny podgląd obejmuje nowy ekran główny, boczne menu i mobilny pasek Start, Taktyka, Akademia, Dziennik, Więcej. Ostatnia aktywność korzysta z zapisanej historii, a propozycje prowadzą do dostępnych ćwiczeń. Profil i Kalendarz pokazują stany początkowe zgodne z zakresem etapu.

Wersja `0.2.2` zawiera cztery dostarczone ilustracje WEBP i poprawki mobilne z 18 grudnia 2026 r. Wydanie korzysta z istniejącego workflow GitHub Pages oraz mechanizmu aktualizacji PWA.

- Przeszły 64 testy, lint i build. W Edge sprawdzono szerokości 320, 375, 390, 768, 1280 i 1440 px, obsługę panelu Więcej, start czterech modułów, widoczność przycisków treningowych, import i eksport, historię, TOP 10 oraz działanie po odłączeniu sieci.

## Etap 05C

Wersja `0.2.1` używa zatwierdzonego znaku z pliku `Fencing_Mind_icon.jpeg`. Do ikon trafił zaokrąglony kwadrat z obramowaniem i bez zewnętrznego tła. Wariant Android maskable ma własny margines ochronny. Ikony modułów treningowych oraz identyfikator, adres startowy i zakres PWA zachowano.

- Przeszły 64 testy, lint i build. Sprawdzono adresy i wymiary sześciu ikon oraz strefę bezpieczną wariantu maskable.
- Lokalny test w Edge potwierdził aktualizację `0.2.0 → 0.2.1` z zachowaniem danych, dostęp do sześciu ikon i czterech modułów offline oraz logo w nagłówku przy szerokości 320 px.
- Etap został opublikowany w commicie `d662984`. Odświeżanie ikony na ekranie początkowym pozostaje do sprawdzenia na fizycznych urządzeniach.

## Etap 05B

Wersja `0.2.0` rozszerza istniejący Service Worker o wykrywanie, odkładanie i ręczne zastosowanie aktualizacji. Publikację na GitHub Pages uruchamia workflow po wysłaniu zatwierdzonych zmian do `main`.

- `npm test` zakończył się wynikiem 64/64. `npm run lint` i `npm run build` przeszły.
- W Edge przy szerokości 320 px lokalny serwer przełączył dwa rzeczywiste buildy PWA z `0.2.0` na testową `0.2.1`. Sprawdzono pobranie po odzyskaniu sieci, odrzucenie niespójnego HTML, zablokowanie aktualizacji podczas treningu, odłożenie i późniejszą aktywację offline. Okno przeładowało się raz, trening w drugiej karcie pozostał otwarty, a eksport IndexedDB przed przeładowaniem i po nim zawierał te same dane.
- Osobny test odtworzył przejście z commita `9f32a73` do `0.2.0` po zamknięciu starego klienta. Potwierdzono ponowne otwarcie offline i zachowanie ustawień. Fizyczne urządzenia pozostają do sprawdzenia.

## Etap 05A

Historia Schultego, GO / NO-GO i ekranowego Stop-Signal obejmuje ostatnie 7 × 24 godziny. TOP 10, ustawienia i presety są poza retencją. Nowe sesje Reakcji ruchowych i ruchowego Stop-Signal mają podsumowanie bez zapisu historii. Starsze sesje obu trybów pozostają w archiwum kopii. Schemat IndexedDB nadal ma wersję 2.

- Stop-Signal ma suwak od 10% do 50% z krokiem 5 punktów procentowych i wartością domyślną 25%. Przy niskim udziale STOP losowanie i wznowienie zachowują wybraną kwotę.
- Kopię JSON można pobrać i przywrócić w ustawieniach, również offline. Aplikacja sprawdza plik, pokazuje podgląd i czeka na potwierdzenie. Przywracanie wszystkich magazynów odbywa się w jednej transakcji.
- Czyszczenie historii korzysta z zegara urządzenia i działa, gdy aplikacja jest otwarta. Dane wygasłe podczas jej zamknięcia są usuwane przy kolejnym uruchomieniu.
- `npm test` zakończył się wynikiem 54/54. Lint i build przeszły. Testy obejmują granicę retencji, odczyt bazy v1, zachowanie presetów i TOP 10, odrzucanie niepoprawnych kopii oraz wycofanie całej operacji po błędzie zapisu.
- W podglądzie produkcyjnym Edge przy szerokości 320 px sprawdzono suwak, podgląd kopii, anulowanie, przywracanie i eksport na podstawie pobranego pliku. Po odłączeniu sieci ukończono tablicę Schultego oraz oba treningi ruchowe, sprawdzono ranking i ponownie przywrócono kopię. Testy na fizycznych telefonach pozostają do wykonania.
- Sekcja danych używa etykiet „Eksportuj dane” i „Importuj dane” oraz pokazuje osobne komunikaty po sprawdzeniu pliku i po zapisaniu przywróconych danych. Test wydania przy 320 px objął również odrzucenie pliku, błąd transakcji i odczyt danych po ponownym uruchomieniu przeglądarki.

## Etap 04A

Tablice Schultego działają w rozmiarach 4×4, 5×5 i 6×6, w trybie jednej lub trzech tablic oraz z widocznym albo ukrytym stoperem. Każda ukończona tablica otrzymuje osobny wynik. Rankingi Schultego i GO / NO-GO mają osobny magazyn w IndexedDB. Migracja z wersji 1 zachowuje ustawienia, zestawy i historię. Medale TOP 3 pojawiają się po zapisie wyniku, a dźwięki nagród mają osobny przełącznik.

- `npm test`: 45/45. `npm run lint` i `npm run build` przeszły.
- W mobilnej emulacji Edge i po przeładowaniu offline sprawdzono tablicę 6×6 przy szerokości 320 px oraz w układzie poziomym, pauzę, sesję trzech tablic, nagrody, wyciszenie i odczyt rankingu po odświeżeniu.
- Ukończono sesję GO / NO-GO offline i zweryfikowano kwalifikację w zapisanej konfiguracji. Sprawdzono uruchamianie ekranowego i ruchowego Stop-Signal, potwierdzenie Wstecz oraz Reakcje ruchowe. Testy obejmują migrację i równoległy zapis tego samego wyniku.
- Precyzję pomiaru, działanie dźwięku i ergonomię dotyku na fizycznych iPhone’ach i urządzeniach z Androidem pozostawiono do weryfikacji sprzętowej.
- Oddzielne magazyny historii, rankingów i zestawów umożliwiły wdrożenie retencji i kopii zapasowych w etapie 05A.

## Etap 03A

Zakończono poprawki Stop-Signal po audycie. Przeglądarka może dostarczyć odpowiedź po zniknięciu bodźca. Silnik rozlicza ją według znacznika zdarzenia i okna właściwej próby, a przed następnym STOP uwzględnia korektę w adaptacji. Pauza wyłącza przerwaną prezentację z wyniku i przelosowuje kolejność pozostałych prób bez zmiany kwot GO/STOP. Początkowe opóźnienie jest walidowane przy odczycie i tworzeniu silnika sesji.

- `npm test` zakończył się wynikiem 35/35. `npm run lint` i `npm run build` przeszły.
- W Edge sprawdzono Wstecz, zmianę trasy z linku i w adresie, anulowanie, wznowienie po przejściu aplikacji w tło oraz potwierdzone odrzucenie sesji.
- Po przeładowaniu offline ukończono po 10 prób w GO / NO-GO oraz w ekranowym i ruchowym Stop-Signal. Sprawdzono zapis w IndexedDB, korektę spóźnionego dotknięcia i walidację starszych ustawień. Osobno sprawdzono start, pauzę i zakończenie Reakcji ruchowych.
- Końcowe okno na dostawę zdarzeń trwa 300 ms po ostatniej próbie. Weryfikacja korzystała z emulacji mobilnej Edge. Pomiar na fizycznych telefonach oraz zachowanie gestów systemowych PWA pozostają do sprawdzenia.

## Etap 03

GO / NO-GO oraz oba tryby Stop-Signal działają offline. Trening ekranowy zapisuje kolejność bodźców i odpowiedzi, z których są obliczane wyniki. Tryb ruchowy zapisuje przebieg prób. Konfigurator Tablic Schultego zachowuje zakres etapu 01.

- Kompilacja produkcyjna i lint przechodzą. Testy jednostkowe zakończyły się wynikiem 18/18.
- W Edge wykonano pełne sesje offline na dziesięciu próbach w każdym z trzech trybów. Sprawdzono reakcje na GO i NO-GO, zachowanie odpowiedzi przed i po STOP, zmianę opóźnienia adaptacyjnego, stałe opóźnienie w trybie ruchowym, podsumowania i zapis w IndexedDB.
- Sprawdzono wczytywanie ustawień z wcześniejszych etapów, zachowanie istniejącej historii, działanie Reakcji ruchowych oraz konfigurator Tablic Schultego.
- Test odtwarzania dźwięku i pomiaru na fizycznych telefonach pozostaje do wykonania.

## Etap 02A

Etap 02A jest zakończony. Moduł Reakcje ruchowe ma większy nagłówek treningu, czerwień `#E85B65`, dwupolowy wybór czasu oraz regulację i próbkę dźwięku. Wczytywanie starszych zestawów uzupełnia głośność przy odczycie. Historia zachowuje dotychczasowe rekordy.

## Weryfikacja

- `npm run build` i `npm run lint` przeszły. `npm test` zakończył się wynikiem 11/11.
- W Edge sprawdzono licznik, położenie nagłówka i brak poziomego przewijania przy szerokościach 320, 375, 390 i 430 px.
- Dwie rundy w czasie rzeczywistym potwierdziły pauzę i wznowienie, pięć ostrzeżeń podczas sześciu sekund przerwy oraz 16 tonów bez nakładania. Testy silnika objęły także krótszą przerwę, opóźniony timer i pomijanie zaległych ostrzeżeń.
- Sprawdzono edycję i walidację pól czasu, próbkę dźwięku, ponowny odczyt zestawu z głośnością oraz zachowanie starszego zestawu i rekordu historii. Wersja produkcyjna uruchomiła trening po przeładowaniu offline.
- Odsłuch i test obszarów bezpiecznych na fizycznym iPhonie pozostają do wykonania.

## Podgląd

Użyj `npm run dev` do pracy lokalnej. Do sprawdzenia wersji produkcyjnej uruchom `npm run build`, a następnie `npm run preview`.
