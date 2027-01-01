# Historia zmian

## 28.12.2026 — R07.1

- Dodano typowany odczyt i sprawdzenie katalogu R07B, trzy widoki podglądu, grupowane karty ćwiczeń z filtrami i bibliotekę myśli.
- Podłączono trzy wejścia w istniejącej nawigacji bez nowej stałej zakładki, bez zmian bazy i innych modułów.
- Dodano testy danych, kontrolę SSR oraz raport odbioru częściowego w audits/R07.1; przeszły 71/71 testów projektu, lint, typecheck, build. Odbiór przeglądarkowy pozostaje otwarty.

## 24.12.2026 — R06B, rozpoznanie naturalnych głosów AI

- Zmierzono lokalnie długości, pauzy, poziom i F0 prywatnych plików Oscar/Manuela; wynik zapisano w `prototypes/r06/R06B_AI_GLOSY.md`.
- Sprawdzono sprzęt i dwa modele: VoxCPM2 oraz Chatterbox Multilingual V3. Dwie próby generowania przez oficjalny demonstrator VoxCPM2 zakończyły się błędem; żadnych nowych WAV nie wygenerowano.
- Po zgodzie właściciela przesłano demonstratorowi tylko `oscar.mp3`; `manuela.mp3` nie przesłano. Wykluczono oba pliki z Git. Nie dodano referencji do prototypu. Nie zmieniono metod A/B, głównej aplikacji ani stylistyki R06.

Ten plik zapisuje zmiany potwierdzone w bieżącym katalogu. Szczegółową historię wcześniejszych etapów zawiera `STATUS.md` oraz raporty `audits/`. Nie odtwarzano nieudokumentowanych commitów.

## 23.12.2026 — UI-03

- Zapisano lokalnym commitem `ac1270a` wcześniejszy pilot UI-02 i dokumentację TECH-01A, bez push.
- Rozszerzono wspólny system wizualny na istniejące widoki, konfiguracje, sesje, wyniki, ustawienia, historię, rankingi i samodzielny R06. Zachowano semantyczne kolory bodźców, medalów i błędów.
- Ujednolicono ikony nagłówków modułów z kartami Startu, kontrolki oraz programowy fokus nagłówka wyniku.
- Utworzono `audits/UI-03/` z raportem, porównaniem, inwentarzem, zrzutami, pomiarami, testami, odstępstwami i diagnozą błędu katalogu 267.
- Wykonano 65/65 testów aplikacji, 5/5 testów R06, lint, typecheck i build oraz lokalne testy wizualne i offline. Odbiór wizualny właściciela pozostaje otwarty.

## 23.12.2026 — TECH-01A

- Odczytano lokalną kopię projektu, konfigurację, kod i dokumentację etapów UI-01/UI-02 oraz R06.
- Dopisano do `AGENTS.md` obowiązek odczytu dokumentów na początku nowego wątku i ich aktualizacji po etapach wdrożeniowych.
- Uzupełniono `STATUS.md` o stan diagnostyki nowego komputera.
- Utworzono `DECISIONS.md` i `HANDOFF.md` jako rejestr istniejących decyzji i punkt kontynuacji wraz z procedurą przenoszenia.
- Po zgodzie właściciela zainstalowano Node.js 24.24.0 z npm 11.21.3 oraz Git 2.56.1 na nowym komputerze; nie są to zmiany w kodzie projektu.
- Wykonano na nowym komputerze 65/65 testów aplikacji, 5/5 testów harmonogramu R06, lint, typecheck i build; uruchomiono lokalny serwer i sprawdzono HTTP 200 strony głównej i trasy Reakcji ruchowych. Bieżąca kontrola wizualna w przeglądarce pozostała niewykonana z powodu błędu narzędzia automatyzacji.
- Nie zmieniono funkcjonalności ani wyglądu aplikacji.

## R06F.5 · Lektor mobilny

Właściciel zatwierdził WASM jako domyślny backend R06 oraz WebGPU NCHW tylko w diagnostyce. Szczegóły w prototypes/r06/README.md.

## 28.12.2026 — R07.1, uzupełnienie odbioru

- Zapisano obserwacje D03/D04/D05/D07 i zrzuty działającego podglądu oraz skrypt porównania DOM z JSON w `audits/R07.1/odbior-ui/`. Uzupełniono raport, STATUS i HANDOFF. D07 dotyk i odbiór wizualny właściciela pozostają otwarte. Nie zmieniono kodu aplikacji, danych źródłowych ani decyzji.

## 28.12.2026 — R07.1, korekta kafelka Start

- Rozgrzewka zajmuje pełny wiersz siatki modułów, z jej odstępem, również na Wszystkie treningi. Poprawiono układ tekstu i strzałki bez zmian ikon, treści i działania ćwiczeń. Pomiary D03 oraz 71/71, lint, typecheck, build, diff --check OK.

- Na zgłoszenie właściciela dodano dekoracyjny obraz rozgrzewki w istniejącym skrócie bez zmiany jego wymiarów. 71/71, lint, build i diff --check OK; potwierdzono obecność zasobu w buildzie.

- Po uwagach właściciela przywrócono pierwszą ilustrację z białą górą stroju i rozszerzono jej obszar po prawej bez zmiany wymiarów kafelka; poprzednie obrazy zachowano w dowodach. Sprawdzono rzeczywisty widok 320/390/724/1440 px.

- Rozszerzono tło skrótu Rozgrzewka bez zmiany obrazu, wymiaru kafelka, etykiety ani nawigacji; pomiary i zrzut D03 w raporcie.

- Po doprecyzowaniu właściciela rozszerzono kompozycję fotografii o rzeczywiste tło sali po prawej; bez zmian CSS, wymiarów, treści i nawigacji. Zachowano poprzednią ilustrację w dowodach.

- Dopasowano ilustrację sali do wysokości skrótu bez kadrowania i bez zmian wymiaru pola, danych i nawigacji. Zapisano zrzut pełnej kompozycji w aplikacji.

- Do istniejącego zdjęcia zawodniczki dodano lewy fragment sali jako dekoracyjną warstwę, zachowano tło po prawej i lekkie zbliżenie; potwierdzono zrzut w działającej aplikacji bez zmiany wysokości kafelka.


- Usunieto laczenie dwoch obrazow o roznej perspektywie; zachowano jeden obraz zawodniczki w bialym stroju i istniejace wymiary skrotu. Odrzucone warianty zachowano w dowodach.


- Podłączono ostatnią wygenerowaną ilustrację (jedna kompozycja z jednokierunkowymi liniami plansz), bez zmian CSS lub wysokości kafelka.


## Zamknięcie R07.1 — 28.12.2026

Właściciel potwierdził zaliczenie wszystkich sześciu kontroli ręcznych na fizycznym telefonie (w tym dotyk D07, nawigacja, biblioteki, filtry i wygląd) oraz zaakceptował wygląd. R07.1 zamknięty. Zachować rozgrzewka-final.png i zatwierdzony Start; R07.2 zatwierdzony do realizacji. Nie powtarzać odbioru R07.1.

## R07.2 — 29.12.2026
- Kreator planów, czynności biblioteki i własne ćwiczenia, blokady, dopasowanie czasu, Mój plan, własne myśli, ulubione, lokalny zapis i kopie profilu (prace z wcześniejszej sesji).
- Dokończono edycję nazwanych migawek mentalnych i trwałe warunki sprzętowe per plan, dodano bezpośrednie trasy. Poprawiono zgodność podsumowania starszej kopii i lint.
- Dwa dodatkowe testy regresji, 85/85, lint, typecheck, build OK. Odbiór UI odroczony z przyczyn narzędziowych. [Raport](audits/R07.2/RAPORT.md).

## R07.2A — 29.12.2026
- Uproszczono Asystenta, kreator, biblioteki i plan mentalny; podgląd zamiast rozwiniętej chronologii na liście.
- Dodano dobrowolny cel czasowy, wielokrotny wybór, sugestie nieblokujące, ulubione i trwałą kolejność, podsumowanie czasu i przerw; zachowano ochronę bezpieczeństwa i wcześniejsze kopie.
- 4 dodatkowe testy (89/89), lint, typecheck i build OK. [Raport](audits/R07.2A/RAPORT.md).

## R07.2B — 29.12.2026
- Stabilne automatyczne rozmieszczanie pojedynczych/wielu ćwiczeń i świadomych zamian; respektowane zależności i wyjątki wzorców, bez ingerencji w parametry.
- Ręczne przesuwanie z kontrolą sprzeczności i sugestią pozycji; jawny rodzaj własnego ćwiczenia. 6 nowych testów, 95/95; lint, typecheck i build OK. [Raport](audits/R07.2B/RAPORT.md).


## R07.2C - 29.12.2026
- Wspólny model sekcji katalogu fizycznego i własnych ćwiczeń dla biblioteki i kreatora, oparty na dotychczasowej klasyfikacji oraz kolejności programów. Zachowano wszystkie warianty i ulubione.
- Rozwinięte grupy wariantów z ręcznym zwijaniem, niezależnym stanem wyboru i zamkniętymi instrukcjami. 4 nowe testy, 99/99; lint, typecheck, build OK. [Raport](audits/R07.2C/RAPORT.md).


## R07.2D - 29.12.2026
- Audyt całego katalogu ruchowego, 49 wierszy z PRE; 8 rodzin, 10 mniej kart, 48 ruchowych ID zachowanych. Wspólna organizacja, jawne różnice techniczne i dawki, wybór niezależnych technik i dyskretnych wariantów czasu.
- 6 nowych testów, 105/105, lint, typecheck i build OK. Porównanie całych przebiegów 7 scenariuszy potwierdza identyczność. Bez migracji danych i zmian mechanizmu planów. [Raport](audits/R07.2D/RAPORT.md).


## R07.2E - 29.12.2026
- Karta wyboru: nazwa + czas/zwarta dawka w górnym wierszu, opis i pełna dawka pod nim, normalne łamanie słów. Opis bez orientacyjnego wysiłku; szczegóły biblioteki bez zmian.
- Podsumowanie i przycisk dodania w osobnym wierszu poza przewijaną listą. 3 testy ukierunkowane i pomiar 10 kart w Edge 320 px; lint/typecheck/build OK. [Raport](audits/R07.2E/RAPORT.md).


- Korekta krótkich opisów 48 bloków ruchowych i PRE na podstawie uwagi o biegu bokiem; usunięto zbędne przejścia, zakończenia i zaprzeczenia, dopisano konkretne opisy ruchu. Bez ingerencji w źródła i logikę.

## R07.3 — przygotowanie testu, 29.12.2026

Dodano tests/warmup-legacy.test.mts dla zapisu R07B zawierającego G03 i G08, zmiany ulubionych oraz eksportu i importu kopii. Kod aplikacji i dane bez zmian.

## R07.3 — kontynuacja po udostępnieniu pakietu, 29.12.2026

Podłączono katalog v1.1 i pięć programów, 28 rodzin, strukturalne dawki, pełne scenariusze i chronione okna. Wersjonowanie kroków zachowuje stare czasy i teksty. Dodano porównanie i tworzenie osobnej kopii, obsługę aliasu w ulubionych oraz podgląd właściwej gałęzi sparingu. Zaktualizowano testy i dowody z Edge. Bez zmian silnika audio i pozostałych modułów. [Raport końcowy](audits/R07.3/RAPORT.md)

## R07.3A — 29.12.2026

Dodano wspólne sugestie dla edytora, potwierdzenia zapisu i list planów. Oddzielono błędy zapisu od warunków treningu, zachowano format kopii. Dodano testy i pomiary mobilne. [Raport](audits/R07.3A/RAPORT.md)

## R07.3B — 29.12.2026

Zastąpiono ogólną kontrolę grup oceną funkcji na podstawie mapy i reguł R07.3B. Dodano wybór celu, ocenę na żywo, oznaczenie wycinka, opcjonalne przypisanie własnego ruchu, wspólne dodawanie, podgląd zależności i kosztu z głosem, przesuwanie istniejących pozycji po potwierdzeniu oraz cofanie. Zaktualizowano testy i materiały odbiorowe. Bez zmian katalogu, programów, mentalu, sparingów i audio. [Raport](audits/R07.3B/RAPORT.md)

## R07.3C — 29.12.2026

Usunięto ukrywanie kart, zaznaczanie i listy wyboru w sugestiach. Dodano zbiorcze uzupełnianie z czasem i podglądem, kompaktowe karty oraz krótki dialog zapisu z powrotem do sugestii. Dodano test Edge i zrzuty. [Raport](audits/R07.3C/RAPORT.md)

## R07.3D — 29.12.2026

Dodano pionową grupę przycisków radiowych, neutralną ocenę podstaw, osobne karty opcji, podwójne akcje zbiorcze i komunikat z cofaniem. Krok organizacyjny przygotowania szpady wycofano z wyboru w bibliotece i uwzględniono automatycznie w czasie. Dodano obsługę jego pochodzenia w kopiach danych oraz testy i zrzuty. Bez zmian katalogu źródłowego, dawek, programów, mentalu, sparingów i audio. [Raport](audits/R07.3D/RAPORT.md)

## R07.3E.3 — 30.12.2026

Dodano ocenę obciążenia i symulację operacji, liczbę wykonań w bibliotece, oddzielne zgody, kontrolę rewizji, podgląd sumy zestawu i cofanie. Uwzględniono kopie, serie, przerwy, źródła, okna, PRE i poprzedniki, warianty dopasowania, niepewność ruchów własnych oraz aktualizacje grupowe. Usunięto zakazy oparte wyłącznie na liczbach wypadów i serii F08 wzorca. Dodano kontrolę zapisu i importu, zachowanie skrajnego oryginału, naprawę na kopii i kontrakt startu oraz wznowienia. Zaktualizowano regresję i zapisano [raport, mapę, wyniki i zrzuty](audits/R07.3E.3/RAPORT.md).

## R07.3E.5 — 30.12.2026

Powiązano zapisane migawki własnego ruchu przez ID źródła i objęto jawne liczniki obcych wersji kontrolą P12a. Rozszerzono testy E.3, dodano regresję E.5 i próbę Chrome. [Raport](audits/R07.3E.5/RAPORT.md)

## LANG-01 — 30.12.2026

Dodano wybór formy przy pierwszym uruchomieniu, zmianę w profilu, zapis w IndexedDB i przenoszenie ustawienia w kopii. Zastąpiono demonstracyjne dane nagłówka etykietą profilu. Wprowadzono pełne warianty fabrycznych tekstów rozgrzewki, mentalu i bibliotek, podgląd zapisanych planów z zachowaniem źródeł myśli oraz wybór wypowiedzi i klucz zależny od tekstu dla przyszłego lektora. Dodano siedem testów, próby Chrome, kadry i [raport](audits/LANG-01/RAPORT.md).

## LANG-01A — 30.12.2026

Dodano lokalną ilustrację WebP, maskę gradientową i responsywny układ pierwszego wyboru. [Raport](audits/LANG-01A/RAPORT.md)


## R08.1 — 30.12.2026

Dodano lokalny silnik Matcha-TTS-PL Edge v2 z kolejką WASM, pamięcią klipów i segmentów, kompilacją według długości WAV, podkładami R06 i odliczaniem do zera. Podłączono LANG-01 i walidację R07, treści własne, sparing oraz trzy punkty synchronizacji tablic przed spokojnym oddechem. Dodano osobny podgląd #/rozgrzewka-audio z wyborem rozdziałów i propozycją pełnej rozgrzewki bez zmiany fabrycznych dawek. Wprowadzono ładowanie widoków na żądanie, wyłączenie ciężkich zasobów audio z instalacji PWA i ponowne użycie bufora miksera. Dołączono atrybucje, 16 testów, próbki, pomiary i [raport](audits/R08.1/RAPORT.md).

## R08.1A — 30.12.2026

Zastąpiono wariant z marszami i powtórkami osobną propozycją od G07. Wydłużono osiem istniejących ćwiczeń o łącznie 51 s bez nowych powtórzeń. Przywrócono WYB_B 30 s. Skorygowano odstępy w propozycji, skróconej i dogrzewaniu solo. Dodano pomiary Chrome i test na długościach klipów. [Raport](audits/R08.1A/RAPORT.md).

## R08.1B

Zaktualizowano liczniki, teksty, sygnały i opis czasu ruchu w podglądzie. M01 i M02 po 8 na nogę w dwóch oknach po 28 s. M04 i A05 po 10 na stronę w 40 s na ćwiczenie. [Raport](audits/R08.1B/RAPORT.md)

## R08.1C — 31.12.2026

Dodano 172 współdzielone nagrania Matcha, indeks wypowiedzi i skrypty aktualizacji. Wprowadzono grupowy odczyt, kontrolowane pobieranie, pamięć wielu miksów z limitem i automatyczny powrót do odtwarzacza. Uproszczono pętlę miksującą. Dodano Puls i Przypływ, wybór muzyki zależny od programu, wspólne suwaki 70/40 z migracją i resetem, obsługę tłumienia wspólnego oraz dialog przygotowania z rzeczywistymi etapami, anulowaniem i ponowieniem. Uzupełniono atrybucję, testy i pomiary. [Raport](audits/R08.1C/RAPORT.md)

## R08.1D — 31.12.2026

Dodano dwa odsłuchy z samoczynną kontynuacją solo, zapowiedzią i 12 s na przejście. Trzy zadania ze szpadą w pełnej, dwa w skróconej, naturalne finały, gotowe pożegnanie sparingowe i lista propozycji. Dodano 10 WAV Matcha, aktualizację generatora biblioteki, kontrole obciążenia i testy. Zachowano poprzednie programy. [Raport](audits/R08.1D/RAPORT.md)

## R08.1D.1

Dodano wybór próbek, 28 WAV Matcha, czasy mowy i fragmentów oraz odtwarzanie z mikserem i pamięcią R08.1C. Rozszerzono LANG-01. [Raport](audits/R08.1D.1/RAPORT.md)

## R08.1D.2 — 31.12.2026

Wprowadzono wspólne profile B, bibliotekę fizyczną 152 WAV, obsługę własnych tekstów, klucze nagrań, odstępy na przygotowanie i zmiany strony, korekty form solo i pięć odsłuchów z czasami. Dodano generator, pomiary i kontrole harmonogramów. [Raport](audits/R08.1D.2/RAPORT.md)

## R08.1D.3

Dodano skrypt pomiarowy, dwie serie Chrome, mediany i kontrolę zgodności WAV oraz harmonogramu. [Raport](audits/R08.1D.3/RAPORT.md)

## R08.1E.3 • 31.12.2026

Rozpakowano pakiet 1.0 do docs/R08.1E_v1.0. Dodano do podglądu odsłuch obu scenariuszy, harmonogram z PCM, wybór formy, rozdziały i symulację tablic. 81 nowych syntez, jeden komunikat z próbki B. Dodano generator oraz kontrole odsłuchu i personalizacji. [Raport](audits/R08.1E.3/RAPORT.md)

## R08.1E.4

Przygotowano 82 warianty PCM z zachowaniem odstępów i osobny klucz dla myśli własnych oraz miksów w odsłuchu mentalnym. [Raport](audits/R08.1E.4/RAPORT.md)

## R08.2 • 31.12.2026

Podłączono start i aktywną sesję do Asystenta i zarządzania planami. Dodano oś rzeczywistych nagrań, odczyt zgodnego miksu przed klipami, zmianę poziomów z pauzą, trzy tablice Schultego, odsłuch myśli, domyślne solo i przekazanie do sparingu. Dodano zapis ostatniego przebiegu, ochronę przy zmianie warunków, ograniczenie pomijania i powtarzania, zgodę na dodatkowy ruch i powrót do pauzy fizycznej. Zmieniono podgląd mentalu w kreatorze. Dodano [testy, kadry i raport](audits/R08.2/RAPORT.md).

Po próbie zamknięcia procesu dodano kopię ostatniej pauzy w transakcji IndexedDB oraz odtwarzanie nowszego zapisu przed otwarciem treningu.

## UI-04B
Usunięto sygnet z nagłówka, zestawiono napis i hasło, ukryto podpis profilu na telefonach. Zmieniono tytuł i kolejność Startu, dopasowano wiersze propozycji. Zachowano ikony PWA i grafikę rozgrzewki.

## UI-04C • Personalizacja nawigacji
Dodano Pasek nawigacji z podglądem, wyborem i zmianą kolejności trzech skrótów, resetem oraz automatycznym zapisem w preferencjach. Menu Więcej i panel boczny stosują zapisany układ. Dodano walidację kopii v1 i testy nawigacji.

## PWA-ICON — 01.01.2027

Dodano `public/icons/fencing-mind-maskable-v2.png` (512 × 512, bez wewnętrznego obramowania, większy znak, pełne tło). Podmieniono wskazanie wariantu maskable w manifeście, zachowując wszystkie pozostałe ikony i dane PWA. Zmiana zasobu automatycznie zmienia wersję precache przy budowaniu.

## R09 • Asystent rozgrzewki

Przywrócono pomijanie i powtarzanie po wyborze początku. Historia sesji zachowuje zakresy po zmianie nagrania. Częściowy ruch obciąża sesję i nie odblokowuje następnego ćwiczenia. Wycofano trasę podglądu audio, dodano odsyłacz do autorstwa w HTML i dwie regresje R09.
