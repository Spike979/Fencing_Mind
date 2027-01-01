# Status projektu

## R07.1 — dane i biblioteka (28.12.2026)

Wdrożono lokalny podgląd rozgrzewki: siedem programów, bibliotekę ćwiczeń i 21 kart myśli, trzy istniejące wejścia. Jeden niemodyfikowalny katalog R07B. 71/71 testów, lint, typecheck i build. D01/D02/D06 zaliczone; D03/D04/D05/D07 częściowe: SSR i dane poprawne, testy interakcji, szerokości i fizycznego telefonu niepotwierdzone. [Raport](audits/R07.1/RAPORT.md). Nie rozpoczęto R07.2.

## R06B — próba nowych naturalnych głosów AI (24.12.2026)

Zmierzono lokalnie cechy akustyczne prywatnych referencji Oscar i Manuela. Sprawdzono VoxCPM2 i Chatterbox Multilingual V3 oraz zasoby komputera. Po potwierdzeniu przez właściciela praw do klonowania na lokalne testy R06 i zgody na przesłanie do demonstratora OpenBMB przesłano tam tylko Oscara. Dwie próby syntezy (Voice Design i klonowanie) zakończyły się błędem bez pliku audio; Manueli nie przesłano. Lokalne uruchomienie VoxCPM2 nie jest uzasadnione przy obecnym budżecie pamięci. **Nie powstały nowe próbki A/B/C, więc ich odsłuch, przełączanie i lokalna dostępność nie zostały zaliczone.** Odrzucone wcześniej głosy Paulina, Darkman, Gosia i MC Speech pozostają tylko historycznym materiałem porównawczym; pozytywnie oceniono wyłącznie tempo MC Speech. Metod A/B ani głównej aplikacji nie zmieniono. [Pomiary, źródła, licencje i punkt wznowienia](prototypes/r06/R06B_AI_GLOSY.md).

## UI-03 — system wizualny całej istniejącej aplikacji (23.12.2026)

Wspólny system ze Startu i pilota UI-02 zastosowano w konfiguracjach, sesjach, pauzach, wynikach, historii, rankingach, ustawieniach, istniejących ekranach planowanych oraz samodzielnym R06. Zachowano pełnoekranowe kolory bodźców, logikę i dane. Przed zmianami UI-03 zapisano lokalny commit UI-02/TECH-01A `ac1270a`; nie wykonano push ani publikacji. [Raport, inwentarz, kadry i testy](audits/UI-03/RAPORT.md).

Po zmianach przeszły 65/65 testów aplikacji, 5/5 testów harmonogramu R06, lint, typecheck i build. Zapisano 30 kadrów bazowych oraz 77 kadrów po zmianach. 42 pomiary tras i szerokości oraz sześć pomiarów dolnych części formularzy nie wykazały nadmiarowej szerokości ani przyciętych widocznych kontrolek. W lokalnym Edge sprawdzono sesje GO/NO-GO, oba tryby Stop-Signal, Schultego i Reakcje ruchowe, zapis ustawienia oraz otwarcie produkcyjnej aplikacji i R06 offline. UI-03 jest gotowe do odbioru wizualnego przez właściciela; test fizycznego iPhone'a pozostaje osobny.

Automatyzacja Computer Use i CUA nadal zwraca błąd katalogu 267: aktywny wątek i projekt Codexa wskazują odłączone `D:\work2021\Fencing_Mind`. Kod jest pod `C:\work2021\Fencing_Mind`; [diagnoza i kroki naprawy](audits/UI-03/DIAGNOZA_267.md). Nie tworzono zastępczego dysku ani dowiązań.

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

## R06F.5 · Lektor mobilny

Właściciel zatwierdził WASM jako domyślny backend R06 oraz WebGPU NCHW tylko w diagnostyce. Szczegóły w prototypes/r06/README.md.

**Aktualizacja odbioru R07.1 (28.12.2026):** po uruchomieniu Vite na porcie 5194 wykonano D03 (3 wejścia, 21 pomiarów 320/390/1440 px, 7 programów), D04 (12 wariantów), D05 (filtr 9/9 i 21 pełnych kart) oraz część klawiaturową D07 (5/5 programów). Pozostał dotyk i odbiór wizualny właściciela; zrzuty mają ograniczenie narzędzia. Bez zmian kodu, bez powtarzania 71/71. [Aktualne dowody](audits/R07.1/RAPORT.md). Nie rozpoczynać R07.2.

**Korekta D03 (28.12.2026):** na zgłoszenie właściciela skrót Rozgrzewka na Start i Wszystkie treningi zajmuje pełny wiersz siatki modułów, ze wspólnym odstępem. Pomiary 320/390/724/1440 px OK, bez poziomego przewijania i kolizji tekstu. 71/71, lint, typecheck, build i diff --check OK. [Dowody](audits/R07.1/RAPORT.md). Odbiór wizualny i dotyk otwarte.

**R07.1 — ilustracja skrótu:** dodano dekoracyjny motyw rozgrzewki po prawej, bez zmiany układu i wysokości. 71/71, lint, build (typecheck), diff --check OK. Zrzut właściciela pokazuje zmianę; ponowny automatyczny pomiar zablokowany przez narzędzie. Odbiór wyglądu i dotyk otwarte. [Raport](audits/R07.1/RAPORT.md).

**R07.1 — korekta obrazu:** przywrócono pierwszą kompozycję z białym strojem i szerszą grafiką po prawej, bez zmiany rozmiaru kafelka. Pomiary 320/390/724/1440 px potwierdzone. [Raport](audits/R07.1/RAPORT.md); odbiór wyglądu i dotyk otwarte.

**R07.1 — najnowsza korekta tła:** rozszerzono ten sam obraz po prawej z 409 do 659 px przy widoku 724 px, bez zwiększania kafelka; sprawdzono 320/390/724/1440 px. [Raport](audits/R07.1/RAPORT.md). Odbiór wizualny i dotyk otwarte.

**R07.1 — korekta kompozycji:** dodano rzeczywisty fragment sali po prawej stronie zawodniczki; bez zmian CSS lub wymiarów kafelka. [Zrzut](audits/R07.1/odbior-ui/D03-rozgrzewka-sala.jpg), [raport](audits/R07.1/RAPORT.md). Odbiór wyglądu i dotyk otwarte.

**R07.1 — pełny kadr ilustracji:** dopasowano zdjęcie proporcjonalnie do wysokości, bez przycinania i zmian wymiarów kafelka, potwierdzono działający widok przy 724 px. [Raport](audits/R07.1/RAPORT.md). Odbiór wyglądu i dotyk otwarte.

**R07.1 — połączone tło:** zachowano zdjęcie zawodniczki, dodano fragment sali po lewej, pozostawiono zbliżenie 90% kadru. [Raport](audits/R07.1/RAPORT.md). Odbiór wyglądu i dotyk otwarte.


**R07.1 - korekta po uwadze o perspektywie:** usunieto zestawienie dwoch obrazow i przywrocono jeden oryginalny obraz `rozgrzewka-sala.jpg` z lekkim zblizeniem. Wlasciciel potwierdzil aktualny wyglad slowami „no wreszcie”. Pomiar 724 px: jeden obraz zaladowany, kafelek 660,67 x 84,79 px, bez poziomego przewijania. Dotyk D07 nadal otwarty. [Raport](audits/R07.1/RAPORT.md).


**R07.1 - sprostowanie:** właściciel wskazał, że poprzednio nie zastosowano ostatnio wygenerowanej grafiki. Podłączono tę grafikę (jeden obraz `rozgrzewka-final.png`), wycinając wyłącznie czarne pasy szablonu. W działającej aplikacji przy 404 px obraz wczytany, bez poziomego przewijania. Odbiór właściciela aktualnej wersji jeszcze otwarty. [Raport](audits/R07.1/RAPORT.md).


## Zamknięcie R07.1 — 28.12.2026

Właściciel potwierdził zaliczenie wszystkich sześciu kontroli ręcznych na fizycznym telefonie (w tym dotyk D07, nawigacja, biblioteki, filtry i wygląd) oraz zaakceptował wygląd. R07.1 zamknięty. Zachować rozgrzewka-final.png i zatwierdzony Start; R07.2 zatwierdzony do realizacji. Nie powtarzać odbioru R07.1.

## R07.2 — 29.12.2026
Kreator, plan mentalny, zapis i integracja kopii wdrożone. Dokończono trwałość warunków sprzętowych i rewizję nazwanych migawek mentalnych. 85/85, lint, typecheck i build OK. K08/K10 zaliczone automatycznie, odbiór UI, pomiary i restart przeglądarki otwarte z powodu timeoutu narzędzia. [Raport](audits/R07.2/RAPORT.md). Nie rozpoczynać R08.1.

## R07.2A — 29.12.2026
Wdrożono uproszczenie Asystenta zgodnie z decyzją właściciela: fizyczne i mentalne oddzielnie, szybki wybór, prosty kreator bez obowiązkowego celu, wielokrotny wybór, sugestie vs błędy, serduszka i kolejność, uproszczony mental. 89/89, lint, typecheck i build OK. Główny ekran na 5196 odczytany; wcześniejszy plan testowy 4 min 50 s zachowany. Odbiór UI, pomiary i restart otwarte. [Raport](audits/R07.2A/RAPORT.md). Nie rozpoczynać R08.

## R07.2B — 29.12.2026
Automatyczne stabilne wstawianie ćwiczeń według katalogu R07B, zależności i wzorców, kontrola ręcznych zmian, jawny wybór rodzaju własnego ćwiczenia. 95/95, lint, typecheck i build OK. Bez migracji, zmian grafiki, audio i R08. [Raport](audits/R07.2B/RAPORT.md). Odbiór właściciela otwarty.


## R07.2C - 29.12.2026
Wspólna organizacja biblioteki i wyboru ćwiczeń według faz R07B, otwarte domyślnie warianty, zachowane filtry, ulubione i wybór. 99/99, lint, typecheck, build OK. Odbiór UI po stronie właściciela. [Raport](audits/R07.2C/RAPORT.md). Bez R08.


## R07.2D - 29.12.2026
Audyt 48 ruchów i PRE, 0 jednoznacznych rzeczywistych duplikatów, 8 rodzin skonsolidowało 10 kart (40→30 ruchowych, 48 ID bez zmian). Jawne opisy różnic, niezależny wybór technik, 12 rozwiniętych grup. Jedna para E (G08/G03) zachowana do decyzji właściciela. Przebieg 7/7 programów identyczny. 105/105, lint, typecheck, build OK. [Raport](audits/R07.2D/RAPORT.md). Bez R08.


## R07.2E - 29.12.2026
Poprawiono wyłącznie okno wyboru ćwiczeń w kreatorze: nagłówek z nazwą i czasem/dawką, pełnoszeroki opis bez orientacyjnego wysiłku, podsumowanie poza przewijaną listą. 3/3 testy ukierunkowane, lint/typecheck/build OK. Edge: izolowany komponent przy 320 px, 10/10 kart bez przepełnienia, stopka nie zasłania listy. Bez zmiany danych ani biblioteki, bez R08. [Raport](audits/R07.2E/RAPORT.md).


**R07.2E — korekta opisów po uwadze właściciela:** przejrzano 48 bloków ruchowych i PRE. Usunięto zbędne zapowiedzi, zakończenia i zaprzeczenia, uzupełniono krótkie opisy techniki w miejsce samych celów. 10/10 testów ukierunkowanych, lint/typecheck/build OK; ponowny test opisów 4/4. Źródło i scenariusze bez zmian.

## R07.3 — przygotowanie testu, 29.12.2026

R07.3 wstrzymane przed integracją. Brak R07_3_Pakiet_Wdrozeniowy_v1.1.zip i WDROZENIE.md. Test zgodności zapisów G03/G08 na dotychczasowym R07B 1/1 i ESLint pliku testu OK. Nie potwierdzono migracji na v1.1. [Raport częściowy](audits/R07.3/RAPORT.md).

## R07.3 — kontynuacja po udostępnieniu pakietu, 29.12.2026

Wdrożenie lokalne zakończone. 67 ID, 48 rekordów ruchowych, 47 aktualnych ruchów, 45 wariantów w 28 rodzinach. Czasy bazowe 28:39, 20:00, 4:58, 9:59, 14:58. 117/117 testów, lint, typecheck, build i diff --check OK. Edge 8/8 pomiarów, anulowanie, kopia i ponowne otwarcie offline potwierdzone. Odbiór na fizycznym telefonie i czas rzeczywistej mowy niepotwierdzone. [Raport końcowy](audits/R07.3/RAPORT.md)

## R07.3A — 29.12.2026

Wdrożono sugestie z bezpośrednim dodawaniem, zapis mimo braków i dynamiczne oznaczenia planów. 30/30 ukierunkowanych, 6/6 pomiarów Edge przy 320 i 390 px, lint, typecheck i build OK. Telefon fizyczny niepotwierdzony. [Raport](audits/R07.3A/RAPORT.md)

## R07.3B — 29.12.2026

Zakończono lokalne wdrożenie oceny funkcji i podpowiedzi zależnych od celu. Potwierdzono 46/46 scenariuszy, 10 125 kombinacji, 45 wariantów, 5 wzorców, 172/172 testów projektu, 18/18 prób UI w Edge i 12 pomiarów przy 320, 390 i 1440 px. Lint, typecheck, build i git diff --check zaliczone. Podgląd LAN na porcie 5197 odpowiada z komputera. Fizyczny telefon i odbiór właściciela niepotwierdzone. [Raport](audits/R07.3B/RAPORT.md)

## R07.3C — 29.12.2026

Wdrożono uproszczone sugestie. 55/55 testów ukierunkowanych, 14 kryteriów UI, cztery pomiary Edge przy 320 i 390 px, lint, typecheck i build zaliczone. Trucht 4:10 po uzupełnieniu trwa 10:11, plan 7:21 trwa 12:39. [Raport](audits/R07.3C/RAPORT.md)

## R07.3D — 29.12.2026

Wdrożenie lokalne R07.3D zakończone. 34/34 ukierunkowane testy, regresja pięciu wzorców, 19 kryteriów oraz 7 pomiarów Edge przy 320, 390 i 1440 px. Potwierdzono dodanie 35 s na przygotowanie szpady tylko raz, wliczenie do wyboru, dopasowania i planu, usuwanie i cofanie. Lint, typecheck, build i git diff --check zaliczone. HTTP 200 na porcie 5197. [Raport](audits/R07.3D/RAPORT.md)

## R07.3E.3 — 30.12.2026

Wdrożono lokalnie ocenę R07.3E.2A-1.1 i odrębne zgody na każde ponowienie. Katalog R07.3-1.1 i wzorce bez zmian. Potwierdzono 14 sum manifestu i zgodność base, pięć baz, 17 przykładów, 45 powtórek wraz z kopiami, 20 gałęzi sparingu i oba mentale. Testy projektu 242/242, lint, typecheck, build i git diff --check poprawne. Vite ostrzega o rozmiarze głównego pliku JS. Chrome w izolacji obejmował cztery szerokości, dwie karty, offline i błędy transakcji. Telefon fizyczny i odbiór właściciela niepotwierdzone. Start i wznowienie sprawdzone jako kontrakt. [Raport](audits/R07.3E.3/RAPORT.md) · [Mapa prób](audits/R07.3E.3/MAPA.md)

## R07.3E.5 — 30.12.2026

I-1 i I-2 naprawione. Regresja 250/250, lint, typecheck, build oraz próby Chrome zaliczone. Rekomendowany odbiór techniczny R07. [Raport](audits/R07.3E.5/RAPORT.md)

## LANG-01 — 30.12.2026

Właściciel potwierdził odbiór techniczny i użytkowy R07 na fizycznym telefonie. LANG-01 wdrożony lokalnie i gotowy do odbioru. Wybór przy pierwszym uruchomieniu, zmiana w profilu, 68 par tekstów, zgodność kopii i wybór treści dla lektora. Pełna regresja 257/257, R06 5/5, lint, typecheck, build i git diff --check OK. Izolowany Chrome potwierdził obie formy, 18 pomiarów, zapis, import i działanie offline. Ostrzeżenie Vite o wielkości JS. Telefon w LANG-01 niezweryfikowany. [Raport, kadry i ograniczenia starszych migawek](audits/LANG-01/RAPORT.md). Bez R08 i publikacji.

## LANG-01A — 30.12.2026

Powitanie gotowe do odbioru na telefonie. [Raport](audits/LANG-01A/RAPORT.md)


## R08.1 — 30.12.2026

Właściciel potwierdził odbiór techniczny i użytkowy R07, LANG-01 oraz LANG-01A na fizycznym telefonie. R08.1 gotowy do lokalnego odbioru. Siedem programów fabrycznych, treści własne i sparing skompilowane w Chrome. Pełna solo ma 17:37 ruchu i 28:38,19 audio. Osobna propozycja ma 21:02 ruchu i 30:02,49 audio. Odbiór propozycji oraz próby R08.1 na Androidzie i iPhonie pozostają otwarte. Regresja 273/273, harmonogram R06 5/5, lint, typecheck, build i git diff --check OK. Vite ostrzega o rozmiarze głównego JS. [Raport, pomiary i odsłuch](audits/R08.1/RAPORT.md).

## R08.1A — 30.12.2026

Propozycja solo gotowa do odsłuchu. WAV 29:21,42, ruch 18:28, sześć wypadów i dwie szybkie próby. 75 z 78 nagrań wykorzystano ponownie. Testy audio 17/17, lint, typecheck i build poprawne. Odbiór fizyczny otwarty. [Raport](audits/R08.1A/RAPORT.md).

## R08.1B

Ruch 19:04, WAV 29:57,66. Odbiór audio otwarty. [Raport](audits/R08.1B/RAPORT.md)

## R08.1C — 31.12.2026

R08.1C gotowy do lokalnego odbioru. Na pustym profilu Chrome Windows pełna R08.1B w 2,58 s, 78 klipów z biblioteki i zero TTS. Ponowne otwarcie 0,118 s. Po restarcie offline odtworzono ruch i mental. 22/22 audio, 279/279 aplikacji, 5/5 R06, lint, typecheck, build i git diff --check OK. Vite ostrzega o rozmiarze JS. Fizyczne telefony pozostają do sprawdzenia. [Raport](audits/R08.1C/RAPORT.md)

## R08.1D — 31.12.2026

W podglądzie gotowe do odbioru pełna i skrócona ze szpadą, automatyczne solo i opcjonalne przejście do sparingu. 26/26 testów audio, Chrome, lint, typecheck i build poprawne. 182 nagrania. Czas solo około 30:52 oraz 19:38. Ocena nowych ruchów w R07.3E częściowa (U02 poziomu 1). Odbiór telefonu otwarty. [Raport](audits/R08.1D/RAPORT.md)

## R08.1D.1

Osiem porównań A/B/C w podglądzie i dwie dodatkowe serie męskie. Chrome 24 starty, kontrola 30 harmonogramów, lint i build poprawne. Do oceny naturalność i oba tempa. [Raport](audits/R08.1D.1/RAPORT.md)

## R08.1D.2 — 31.12.2026

Pięć programów B do odbioru. Pełna Ż 35:03 i skrócona Ż 22:48. Zachowano wszystkie okna ruchowe i regeneracyjne. Dziesięć miksów fabrycznych bez syntezy. Pierwsze przygotowanie pełnej w Chrome 7,750 s, odtworzenie z pamięci 0,148 s. Oba zakończenia, testy ukierunkowane i kompilacja poprawne. [Raport](audits/R08.1D.2/RAPORT.md)

## R08.1D.3

Pełna B 2,965 s, powtórzenie 2,995 s i odzyskanie 0,078 s. Przyczyna historycznego wyniku 7,750 s otwarta. [Raport](audits/R08.1D.3/RAPORT.md)

## R08.1E.3 • 31.12.2026

Przygotowano do odbioru oba treningi w obu formach. Domyślne czasy z podkładem Ż/M przed walką 5:51/5:49 plus trzy próby, po stracie 5:03/5:02. 82 klipy, 11 układów w obu formach, Chrome, 33 testy, lint, typecheck oraz build OK. Odbiór właściciela otwarty. [Raport](audits/R08.1E.3/RAPORT.md)

## R08.1E.4

Oba mentalne treningi w obu formach z tempem +6% czekają na odsłuch. Pomiary 82/82, harmonogramy, pamięć miksu, lint, typecheck i build OK. [Raport](audits/R08.1E.4/RAPORT.md)

## R08.2 • 31.12.2026

Właściciel zaakceptował tempo mentalne R08.1E.4. Właściwy Asystent udostępnia siedem treningów, zapisane rozgrzewki, personalizację, trzy rzeczywiste tablice, pauzę i zakończenia. Pełna solo z muzyką w formie żeńskiej trwa 35:02,935, skrócona 22:48,113. Regresja 290/290 oraz R06 5/5, lint, typecheck, build i git diff --check poprawne. Chrome Windows potwierdził przebiegi integracyjne i PWA offline. Vite ostrzega o rozmiarze JS. Fizyczne telefony, odbiór właściciela i zachowanie po blokadzie pozostają niepotwierdzone. [Czasy, próby R07.3E.5 i ograniczenia](audits/R08.2/RAPORT.md).

Po regresji wykryto utratę pozycji przy wymuszonym zakończeniu Chrome tuż po pauzie. Po dodaniu trwałego zapisu IndexedDB powrót offline z tym samym identyfikatorem i pozycją przeszedł. Po poprawce 7/7 testów odtwarzacza, lint, typecheck oraz build OK.

## UI-04B
UI-04B do odbioru. Edge 320/390/430/1440 px, pojedynczy wiersz propozycji, profil, lint, typecheck, build i diff --check OK. Telefon fizyczny do sprawdzenia.

## UI-04C • Personalizacja nawigacji
UI-04C do odbioru. Edge 320, 390, 430 i 1440 px, zmiana trzech pól, strzałki, menu, przeładowanie, reset, eksport i import IndexedDB oraz starsza kopia. 210 układów sprawdzono w testach podziału skrótów. Lint, typecheck, build i git diff --check OK.

## PWA-ICON — 01.01.2027

Przygotowano nową ikonę adaptacyjną Androida z zatwierdzonego znaku 512 px: bez wewnętrznej ramki, z nieprzezroczystym granatowym tłem i znakiem szerszym o ok. 35%. PNG 512 × 512, RGB 8-bit; symulacja okręgu bezpieczeństwa o promieniu 40% nie przycina istotnych elementów znaku. Manifest wskazuje nowy plik `fencing-mind-maskable-v2.png`; zachowano poprzednią ikonę, identyfikator PWA i pozostałe zasoby. Test na fizycznym Androidzie oraz wynik CI po publikacji pozostają do potwierdzenia.

## R09 • Asystent rozgrzewki

Właściciel zaakceptował UI-04E. R09 • kod ec86904, 298/298, lint, typecheck, build i Chrome offline po skoku i pominięciu. Do odbioru na urządzeniu i wyjaśnienia dystrybucja audio. [Raport](R09.html).
