# Przekazanie prac i przenoszenie projektu

## Aktualny punkt R07.1 — 28.12.2026

Katalog C:/work2021/Fencing_Mind, istniejące zmiany UI-03/R06 zachowane. Podgląd na trasie #/rozgrzewka, biblioteki #/rozgrzewka-cwiczenia i #/rozgrzewka-mysli. Wznowienie: uruchom lokalny serwer, w izolowanym Edge wykonaj brakujące D03/D04/D05/D07 z audits/R07.1/browser.mjs (lub ręcznie), szerokości 320/390/430/1440, dotyk i klawiatura oraz offline w buildzie produkcyjnym. Nie uznawaj SSR za test telefonu. Wyniki w audits/R07.1/RAPORT.md; bez R07.2 do odbioru. Pakiet docs/R07B_v1.0 niezmieniony. Brak Pythona; użyto Node.

## Aktualny punkt R06B — naturalne głosy AI (24.12.2026)

Nowych nagrań nie dodano. [Raport](prototypes/r06/R06B_AI_GLOSY.md) zawiera pomiary Oscar/Manuela, ocenę dwóch modeli, ograniczenia sprzętu i licencje. Referencje `oscar.mp3` i `manuela.mp3` są prywatne, wykluczone z Git i nie trafiły do zasobów prototypu. Właściciel potwierdził prawa do klonowania na lokalne testy R06 i zezwolił na przesłanie obu plików do demonstratora OpenBMB na Hugging Face; faktycznie przesłano tylko Oscara. Dwie próby syntezy nie zwróciły audio. Przy wznowieniu uzyskaj działający bezpłatny zasób GPU albo demonstrator, wygeneruj A/B z referencji i C przez Voice Design, sprawdź wymowę, dodaj tylko lokalne pliki wynikowe do sekcji odsłuchu R06 i wykonaj kontrole wymagane w zadaniu. Przed produkcyjną dystrybucją klonów potwierdź odrębne prawa. Nie rozpoczynaj R07 ani UI-04. Poniższe wpisy są historyczne i nie opisują wyniku tej próby.

## Aktualny punkt po UI-03

Projekt jest pod `C:\work2021\Fencing_Mind`; dysk USB `D:` został odłączony. UI-03 jest wdrożone lokalnie i gotowe do odbioru wizualnego. [Raport i adresy lokalnej aplikacji](audits/UI-03/RAPORT.md). Przed UI-03 zapisano lokalny commit `ac1270a` dla UI-02/TECH-01A; bieżące zmiany UI-03 pozostają w katalogu roboczym. Nie wykonano push ani publikacji.

Aktywny wątek i projekt lokalny Codexa nadal wskazują `D:\work2021\Fencing_Mind`, co blokuje `node_repl`/Computer Use i `cua_repl` błędem 267. [Przyczyna i dokładna procedura otwarcia nowego projektu pod `C:`](audits/UI-03/DIAGNOZA_267.md). Nie edytuj ręcznie baz stanu Codexa ani nie twórz zastępczego dysku. Test fizycznego iPhone'a oraz końcowy odbiór wyglądu pozostają do wykonania.

Poniższe sekcje dokumentują historyczny stan TECH-01A i wcześniejszą procedurę przenoszenia; zawarte w nich ówczesne adresy i punkty kontynuacji nie zastępują aktualnego punktu powyżej.

Stan odczytu: 23.12.2026, etap TECH-01A. Katalog roboczy: `C:\work2021\Fencing_Mind` (lokalny NTFS). Nie porównano go z oryginałem na USB; nie należy deklarować zgodności kopii. Kopia na USB nie była modyfikowana.

## Punkt kontynuacji

1. Sprawdź `AGENTS.md`, `STATUS.md`, `DECISIONS.md`, `CHANGELOG.md`, `DESIGN_SYSTEM.md` oraz raporty `audits/UI-01/RAPORT.md` i `audits/UI-02/RAPORT.md`.
2. Node.js 24.24.0, npm 11.21.3 i Git 2.56.1 są zainstalowane. Git pokazuje `main...origin/main` z niezapisanymi zmianami UI-02 i dokumentacją TECH-01A. Nie wykonuj resetowania ani nadpisania tego stanu.
3. Bieżące `npm test` (65/65), test harmonogramu R06 (5/5), lint, typecheck i build przeszły. Serwer Vite działał pod `http://127.0.0.1:5173/`, a trasa `/#/reakcje-ruchowe` zwróciła HTTP 200. W następnej sesji w razie potrzeby uruchom `npm run dev` ponownie. Automatyzacja przeglądarki była niedostępna, więc bieżąca kontrola wizualna wymaga powtórzenia.
4. Przed kolejnym etapem właściciel powinien ocenić aktywny trening, przerwę i pauzę UI-02. UI-03 i R07 nie są rozpoczęte. Test R06 na fizycznym iPhonie pozostaje niepotwierdzony.

## Odtworzony zakres

- UI-01: audyt wizualny wykonany 21.12.2026; raport, inwentarz i zrzuty istnieją w `audits/UI-01/`.
- UI-02: kod pilota i dokumentacja systemu wizualnego istnieją; raport z 21.12.2026 odnotowuje 65/65 testów i kontrole przeglądarkowe. Ostateczny odbiór wyglądu przez właściciela pozostaje otwarty.
- Reakcje ruchowe, GO / NO-GO, oba warianty Stop-Signal, Tablice Schultego, historia, rankingi, kopie danych i PWA są opisane w `README.md`, `SPEC.md` i `STATUS.md`; trasa Reakcji ruchowych jest zarejestrowana w `src/App.tsx`. Historyczne testy nie zastępują kontroli na nowym komputerze.
- R06: samodzielny prototyp dwóch metod odtwarzania głosu w `prototypes/r06/`, poza buildem aplikacji. Jego README zawiera plan testu na fizycznym iPhonie, lecz nie znaleziono raportu potwierdzającego wykonanie tego testu. Nie znaleziono oddzielnie nazwanego prototypu R06A; metody A/B są częścią R06.
- Nie znaleziono odrębnej dokumentacji realizacji R07–R09, UI-03 ani 03D. Ich statusu wdrożenia nie należy domniemywać.

## Zależności od komputera

- Historyczny `INSTRUKCJA_05D_POPRAWKI.txt` wskazuje dawny katalog `D:\work2021\Fencing_Mind`; kod aplikacji nie zawiera tej bezwzględnej ścieżki.
- `prototypes/r06/README.md` podaje stary adres Wi-Fi i `192.168.0.163`, adres pobrania certyfikatu oraz termin jego ważności 4.01.2027. To instrukcja dla poprzedniego środowiska, nie aktualny adres nowego komputera.
- `prototypes/r06/serve.mjs` wybiera host i port przez `R06_HOST`/`R06_PORT`, a HTTPS przez `R06_CERT`/`R06_KEY`. Lokalny katalog `.local/` z materiałem certyfikatu istnieje i jest wyłączony z Git. Przed testem na nowym iPhonie sprawdź sieć, datę ważności, zgodność nazwy/adresu certyfikatu i odcisk; w razie zmiany IP przygotuj nowy lokalny certyfikat. Nie kopiuj kluczy do repozytorium.
- Adresy `127.0.0.1` w dokumentacji służą wyłącznie do lokalnego podglądu. Konfiguracja `vite.config.ts` używa `/` w trybie dev oraz `/Fencing_Mind/` dla podglądu produkcyjnego.

## Bezpieczna zmiana komputera

1. Zatrzymaj pracę na obu kopiach i wykonaj osobną kopię zapasową aktualnego katalogu. Zapisz datę, lokalizację i identyfikator commita, jeśli Git działa. Nie usuwaj źródła.
2. Kopiuj do nowego, pustego katalogu na lokalnym dysku NTFS. Zachowaj ukryty `.git` i dokumentację. Nie nakładaj starszej kopii na nowszą; różnice rozstrzygnij przed kopiowaniem.
3. Porównaj liczbę plików oraz skróty plików źródłowych, dokumentacji, `package.json` i `package-lock.json` po obu stronach. Jeżeli źródło jest niedostępne, oznacz porównanie jako niewykonane.
4. Na docelowym komputerze sprawdź `git status`, aktualny commit i wymagania z `package.json`. Zainstaluj Node.js zgodny z `engines` oraz Git. Wykonaj `npm ci` według pliku blokady, potem testy, lint, typecheck i build.
5. Uruchom lokalny serwer i sprawdź trasę Reakcji ruchowych. Dane użytkownika w IndexedDB są przypisane do adresu przeglądarki; w razie potrzeby przenieś je przez eksport/import opisany w `README.md`, z kopią przed importem.
6. HTTPS i próbę R06 na iPhonie skonfiguruj dla bieżącego IP, sieci i certyfikatu. Nie traktuj starej instrukcji IP jako aktywnej konfiguracji.
7. W nowym wątku Codexa zacznij od dokumentów z punktu 1 i zanotuj wykonane testy oraz blokady. Po każdym etapie aktualizuj `STATUS.md`, `DECISIONS.md` tylko dla zatwierdzonych decyzji, `HANDOFF.md` i `CHANGELOG.md`.

Repozytorium ma już skonfigurowane `origin` na `github.com/Spike979/Fencing_Mind.git`; jego widoczności nie sprawdzano. Prywatne repozytorium Git może ułatwić synchronizację między komputerami, ale przed zmianą istniejącej konfiguracji trzeba sprawdzić historię, wykluczyć sekrety i uzyskać decyzję właściciela. TECH-01A niczego nie publikował ani nie wysyłał.

## R06F.5 · Lektor mobilny

Właściciel zatwierdził WASM jako domyślny backend R06 oraz WebGPU NCHW tylko w diagnostyce. Szczegóły w prototypes/r06/README.md.

## Aktualizacja punktu R07.1 — po odbiorze przeglądarkowym 28.12.2026

Nowsze niż pierwsza sekcja R07.1: D03 funkcjonalnie i pomiary OK, D04/D05 OK, D07 klawiatura OK. Brakują wyłącznie dotyk pięciu kart i właścicielski odbiór wyglądu (w tym ikony i czytelność). Podgląd uruchomiony przez właściciela: [Start](http://192.168.0.112:5194/), [Asystent](http://192.168.0.112:5194/#/rozgrzewka). Po restarcie `npm.cmd run dev -- --host 192.168.0.112 --port 5194 --strictPort` w katalogu projektu, o ile IP bez zmian. [Raport](audits/R07.1/RAPORT.md). Nie powtarzać D01/D02/D06, 71/71 ani zaliczonych kontroli bez przyczyny. Nie sprawdzać offline/audio/kreatora w R07.1. Bez R07.2 przed odbiorem.

**Korekta D03 (28.12.2026):** poprawiono szerokość oraz odstęp kafelka Rozgrzewka na Start i Wszystkie treningi. Sprawdzono 320/390/724/1440 px i nawigację; po zmianie 71/71, lint, typecheck, build, diff --check OK. [Raport](audits/R07.1/RAPORT.md). Dalej tylko odbiór wyglądu i dotyk; nie rozpoczynać R07.2.

**R07.1 — ilustracja skrótu:** użytkownik poprosił o element graficzny bez powiększenia kafelka; dodano go i udokumentowano w [raporcie](audits/R07.1/RAPORT.md). R07.2 (kreator, zapis, własne ćwiczenia) i R08 (przygotowanie, odtwarzanie) nadal przed wdrożeniem. Odbiór wyglądu i dotyk pozostają do potwierdzenia.

**R07.1 — aktualny wariant ilustracji:** pierwsza kompozycja z białą górą stroju, szersza po prawej, bez zmiany wysokości kafelka. [Zrzut i pomiary](audits/R07.1/RAPORT.md). Bez R07.2 do odbioru.

**Aktualny wygląd skrótu R07.1:** ta sama biała ilustracja jako szerokie tło, z zanikiem po lewej. Zapisano nowe pomiary i zrzut w [raporcie](audits/R07.1/RAPORT.md). Bez R07.2 do odbioru.

**Najnowszy wariant ilustracji R07.1:** rozszerzona scena sali po prawej od zawodniczki, potwierdzona zrzutem działającego podglądu. [Raport](audits/R07.1/RAPORT.md). Nie rozpoczynać R07.2 do odbioru.

**R07.1 — ostatnia korekta:** pełny kadr obrazu sali w naturalnych proporcjach, do wysokości kafelka. [Zrzut i pomiary](audits/R07.1/RAPORT.md). Bez R07.2 do odbioru.

**R07.1 — aktualny wygląd:** oryginalna ilustracja z zawodniczką i dodatkowe tło po obu stronach w jednej kompozycji, lekkie zbliżenie. [Raport](audits/R07.1/RAPORT.md). Bez R07.2 do odbioru.


**R07.1 - aktualna ilustracja:** pozostawic pojedynczy oryginalny obraz `rozgrzewka-sala.jpg`, bez doklejania, odbicia lub podmiany; wlasciciel pozytywnie ocenil te wersje. Dotyk D07 i pozostaly odbior wizualny nadal otwarte. Nie rozpoczynac R07.2. [Raport](audits/R07.1/RAPORT.md).


**R07.1 - aktualna grafika:** najnowsza ilustracja `public/illustrations/rozgrzewka-final.png` została podłączona; nie wracać do poprzedniego pliku `rozgrzewka-sala.jpg`. Potwierdzono wczytanie i wygląd w przeglądarce przy 404 px. Właściciel nie zatwierdził jeszcze aktualnej wersji. R07.2 nierozpoczęte.


## Zamknięcie R07.1 — 28.12.2026

Właściciel potwierdził zaliczenie wszystkich sześciu kontroli ręcznych na fizycznym telefonie (w tym dotyk D07, nawigacja, biblioteki, filtry i wygląd) oraz zaakceptował wygląd. R07.1 zamknięty. Zachować rozgrzewka-final.png i zatwierdzony Start; R07.2 zatwierdzony do realizacji. Nie powtarzać odbioru R07.1.

## R07.2 — punkt wznowienia 29.12.2026
Implementacja zakończona, 85/85; nie powtarzać zaliczonych kontroli bez powodu. Pozostały wyłącznie ręczne K08/K10 w przeglądarce, 320/390/1440, restart i fizyczny telefon. Vite zgłosił port 5195, dostęp HTTP niepotwierdzony. Szczegóły, adresy i lista prób w [raporcie](audits/R07.2/RAPORT.md). Czekać na odbiór właściciela; bez R08.1.

## R07.2A — punkt wznowienia 29.12.2026
89/89; lint, typecheck i build OK. W istniejącej przeglądarce na porcie 5196 widoczny nowy Asystent i stary zapisany plan. Odczyt przeglądarki trwał 135 s, nie powtarzać nieskutecznych długich prób. Pozostałe kontrole ręczne nowych ekranów i fizycznego telefonu w [raporcie](audits/R07.2A/RAPORT.md). Czekać na odbiór właściciela, nie zaczynać R08.

## R07.2B — punkt wznowienia 29.12.2026
95/95, lint, typecheck i build OK. Odbiór nowych interakcji kreatora u właściciela, nie powtarzać zaliczonych audytów przeglądarkowych. Port 5196 zajęty przez istniejący podgląd (nie zatrzymywano); HTTP z narzędzia niepotwierdzony. [Raport](audits/R07.2B/RAPORT.md). Nie rozpoczynać R08.


## R07.2C - punkt wznowienia 29.12.2026
99/99, lint, typecheck i build OK. Port 5196 zajęty (nie zatrzymywano procesu); próba HTTP z narzędzia zakończona timeoutem. Do odbioru właściciela: otwarcie i zwijanie wariantów, filtry i zachowanie wielokrotnego wyboru w działającej aplikacji. [Raport](audits/R07.2C/RAPORT.md). Nie rozpoczynać R08.


## R07.2D - punkt wznowienia 29.12.2026
105/105, lint, typecheck i build OK; 7/7 scenariuszy zgodnych z migawką przed zmianami. Do odbioru właściciela: nowa organizacja i jawne opisy; pytanie o ewentualne przyszłe ujednolicenie nazewnictwa G08/G03, obecnie oddzielne warianty jednej karty z oryginalnymi ID i instrukcjami. Port 5196 zajęty, HTTP z narzędzia niepotwierdzony; procesu nie zatrzymano. [Raport](audits/R07.2D/RAPORT.md). Nie rozpoczynać R08.


## R07.2E - punkt wznowienia 29.12.2026
3/3 ukierunkowane, lint/typecheck/build OK. Edge izolowany komponent 320 px: 10/10, stopka poza przewijaniem; nie jest to odbiór fizycznego telefonu ani pełnej aplikacji. Port 5196 zajęty, HTTP z narzędzia timeout; nie zatrzymano istniejącego procesu. [Raport](audits/R07.2E/RAPORT.md). Odbiór właściciela, bez R08.


**R07.2E — korekta opisów:** 49/49 pozycji z krótkim opisem techniki, 10/10 ukierunkowanych, 4/4 ponowna kontrola opisu, lint/typecheck/build OK. Odbiór właściciela; bez R08.

## R07.3 — przygotowanie testu, 29.12.2026

Po udostępnieniu R07_3_Pakiet_Wdrozeniowy_v1.1.zip zacząć od WDROZENIE.md. Ponownie uruchomić tests/warmup-legacy.test.mts po integracji. Dotychczas potwierdzono tylko stan wyjściowy. Bez powtarzania audytu naukowego, prób R06 i bez R08.

## R07.3 — kontynuacja po udostępnieniu pakietu, 29.12.2026

Poprzednia blokada usunięta. Pakiet w docs/R07_3_Pakiet_Wdrozeniowy_v1.1. [Podgląd LAN](http://192.168.0.112:5197/Fencing_Mind/#/rozgrzewka) na tym samym Wi-Fi. Port 5196 pozostawiono bez zmian. Port 5197 ma osobną pamięć przeglądarki. Po restarcie przy tym samym IP użyj `npm.cmd run preview -- --host 192.168.0.112 --port 5197 --strictPort`. Do odbioru właściciela cztery próby z raportu na telefonie. Nie powtarzać zaliczonych kontroli bez przyczyny. Bez R08. [Raport końcowy](audits/R07.3/RAPORT.md)

## R07.3A — 29.12.2026

[Podgląd](http://192.168.0.112:5197/Fencing_Mind/#/rozgrzewka-kreator) na dotychczasowym porcie 5197. Do odbioru na telefonie zapis krótkiego planu, dotknięcie trójkąta i dodanie wariantu z podglądu. Brak migracji danych. Nie rozpoczynać R08. [Raport](audits/R07.3A/RAPORT.md)

## R07.3B — 29.12.2026

Do odbioru właściciela pozostawiono [kreator](http://192.168.0.112:5197/Fencing_Mind/#/rozgrzewka-kreator) i [listę planów](http://192.168.0.112:5197/Fencing_Mind/#/rozgrzewka) na dotychczasowym adresie. Z komputera potwierdzono HTTP 200 i aktualną kompilację. Na telefonie w tej samej sieci do potwierdzenia dostęp i dotyk. W Edge sprawdzono 4:10, 7:21 → 9:57, zapis, edycję i import. Stare plany swobodne bez pewnego celu pytają o niego w edycji. Nie ma migracji przy odczycie. Brak blokad wdrożeniowych. Nie rozpoczynać R08. [Raport](audits/R07.3B/RAPORT.md)

## R07.3C — 29.12.2026

[Podgląd R07.3C](http://192.168.0.112:5197/Fencing_Mind/#/rozgrzewka-kreator) sprawdzony z komputera. Fizyczny telefon i odbiór właściciela niepotwierdzone. Bez migracji zapisów. Zakończenie na R07.3C. [Raport](audits/R07.3C/RAPORT.md)

## R07.3D — 29.12.2026

[Podgląd R07.3D](http://192.168.0.112:5197/Fencing_Mind/#/rozgrzewka-kreator) pozostaje na porcie 5197. W sieci lokalnej potwierdzono z komputera działanie nowej wersji. Na fizycznym telefonie do odbioru wybór celu, zbiorcze dodawanie i czas przygotowania szpady. Dawne zapisy są zachowane bez automatycznej migracji. Zakończenie na R07.3D. [Raport](audits/R07.3D/RAPORT.md)

## R07.3E.3 — 30.12.2026

Punkt kontynuacji to odbiór R07.3E.3 przez właściciela. [Kreator na tym komputerze](http://127.0.0.1:5297/Fencing_Mind/#/rozgrzewka-kreator) zwrócił HTTP 200. Adres działa lokalnie przy uruchomionym podglądzie. Na telefonie fizycznym nie sprawdzono. Warto potwierdzić liczbę wykonań, anulowanie ostatniej z trzech zgód, dwa truchty 8:20 i naprawę na kopii. Oryginały zachowano bez migracji. Cofnięcie po zapisie jest dostępne w pamięci karty. Nie ma odtwarzacza, gotowy jest kontrakt admission. Bez publikacji, LANG-01 i R08. [Raport i ograniczenia](audits/R07.3E.3/RAPORT.md)

## R07.3E.5 — 30.12.2026

Kolejny krok to odbiór właściciela na telefonie według raportu. Obowiązkowe próby odtwarzacza zapisano dla R08. Punkt kontrolny znajduje się na lokalnej gałęzi checkpoint/r07-3e-5. [Raport](audits/R07.3E.5/RAPORT.md)

## LANG-01 — 30.12.2026

R07 zaakceptowany przez właściciela. Do odbioru pozostaje LANG-01 według [raportu i prób na telefonie](audits/LANG-01/RAPORT.md). [Wi-Fi](http://192.168.0.112:5197/Fencing_Mind/) i [ten komputer](http://127.0.0.1:5297/Fencing_Mind/) zwróciły HTTP 200 dla index-DrhjmbPz.js. Po zatrzymaniu podglądu przy tym samym IP uruchom odpowiednio `npm.cmd run preview -- --host 192.168.0.112 --port 5197 --strictPort` lub `npm.cmd run preview -- --host 127.0.0.1 --port 5297 --strictPort`. HTTP po Wi-Fi nie zapewnia Service Workera. Kopie sprzed LANG-01 nie zmieniają bieżącej formy. Stare migawki nie przechowywały źródła myśli, szczegóły w raporcie. Lokalny punkt checkpoint/lang-01 na 4402206, aktywny main i jego wcześniejsze zmiany zachowane. Bez R08, publikacji i push. Czekać na odbiór właściciela.

## LANG-01A — 30.12.2026

Odbiór telefonu w tej samej sieci na http://192.168.0.112:5198/Fencing_Mind/ w karcie prywatnej. Punkt checkpoint/lang-01a. [Raport](audits/LANG-01A/RAPORT.md)


## R08.1 — 30.12.2026

Punkt zatrzymania po wdrożeniu silnika i podglądu. Lokalna gałąź checkpoint/r08-1 od ca20538. [Raport i próby telefoniczne](audits/R08.1/RAPORT.md) · [HTTPS w Wi-Fi](https://192.168.0.112:5201/Fencing_Mind/#/rozgrzewka-audio) · [HTTP online](http://192.168.0.112:5200/Fencing_Mind/#/rozgrzewka-audio). Serwer lokalny wymaga działającego komputera. Czekamy na odsłuch Android/iPhone i decyzję o oddzielnym wariancie 21:02 ruchu, w tym odstępach na zmiany pozycji. Bez zatwierdzenia nie przenosić zmian do katalogu.

R08.2 nie rozpoczęto. Do integracji istniejące trzy tablice przed P01, zdarzenia sesji, ochrona i odtworzenie rzeczywistego stanu, rejestr dawki oraz wszystkie cztery grupy odbioru z R07.3E.5 opisane w raporcie. Testy modelu i symulacja tablic w odsłuchu nie zamykają odbioru sesji. Dystrybucja komercyjna i jej warunki licencyjne pozostają poza tym etapem.

## R08.1A — 30.12.2026

Zatrzymanie do odbioru osobnej propozycji checkpoint/r08-1a. Sprawdzić na telefonie wejście w trucht, podparcie M03, przejścia między ćwiczeniami, rytm spokojnej pracy nóg i 30 s WYB_B. Fabryczna pełna pozostaje bez zmian. R08.2 nie rozpoczęto. [Raport](audits/R08.1A/RAPORT.md).

## R08.1B

Odsłuch wariantu pełnego przed decyzją o zastąpieniu fabrycznego. checkpoint/r08-1b. [Raport](audits/R08.1B/RAPORT.md)

## R08.1C — 31.12.2026

Odbiór właściciela na Androidzie i iPhonie. [Telefon HTTPS](https://192.168.0.112:5201/Fencing_Mind/#/rozgrzewka-audio) · [Komputer](http://127.0.0.1:5300/Fencing_Mind/#/rozgrzewka-audio) · [HTTP online](http://192.168.0.112:5200/Fencing_Mind/#/rozgrzewka-audio). Przy tej samej sieci i adresie po zatrzymaniu podglądu użyj `node audits/R08.1/serve.mjs`. Pełna • wariant do oceny → Sprawdź wariant. Zmierzyć pierwszy i ponowny start, powrót z innego programu, offline i blokadę ekranu. Nie usuwać danych witryny. Osobny punkt checkpoint/r08-1c od eb90e59, aktywny main bez przełączenia. Bez publikacji, push, R08.1D, R08.1E i R08.2. [Raport](audits/R08.1C/RAPORT.md)

## R08.1D — 31.12.2026

Lokalny checkpoint/r08-1d od 264400a. [Komputer](http://127.0.0.1:5300/Fencing_Mind/#/rozgrzewka-audio) · [Telefon HTTPS](https://192.168.0.112:5201/Fencing_Mind/#/rozgrzewka-audio) · [HTTP online](http://192.168.0.112:5200/Fencing_Mind/#/rozgrzewka-audio). Pełna • R08.1D → Sprawdź wariant lub Skrócona • R08.1D → przygotowanie → Przejdź do fragmentu → Możliwość sparingu → Wznów. Odbiór instrukcji, tempa, przejścia i blokady ekranu na Androidzie i iPhonie po stronie właściciela. [Raport](audits/R08.1D/RAPORT.md). Nie rozpoczynano R08.1E ani R08.2. Bez publikacji i push.

## R08.1D.1

[Odsłuch](http://127.0.0.1:5300/Fencing_Mind/#/rozgrzewka-audio) → Program → Porównanie tempa. Oczekujemy na wybór fizyczny i mentalny oraz ocenę wymowy na urządzeniu. [Pomiary i adresy telefonu](audits/R08.1D.1/RAPORT.md)

## R08.1D.2 — 31.12.2026

Odbiór właściciela na checkpoint/r08-1d-2 od 9eb5ba0. [Telefon](https://192.168.0.112:5201/Fencing_Mind/#/rozgrzewka-audio) · [Komputer](http://127.0.0.1:5300/Fencing_Mind/#/rozgrzewka-audio). Program → Narracja B. Sprawdzić czas startu, komfort długiej sesji, zmianę strony, „wróć w gardzie”, blokadę ekranu i sparing. Przed decyzją o długości obowiązują pełne dawki. [Raport i ograniczenia](audits/R08.1D.2/RAPORT.md)

## R08.1D.3

Diagnostyka zakończona. Osiągnięto orientacyjny cel 3 s. Pozostaje nierozstrzygnięte źródło historycznego skoku. [Podgląd i pomiary](audits/R08.1D.3/RAPORT.md)

## R08.1E.3 • 31.12.2026

[Przed walką](http://127.0.0.1:5300/Fencing_Mind/?mental=mind#/rozgrzewka-audio) • [Po stracie](http://127.0.0.1:5300/Fencing_Mind/?mental=reset#/rozgrzewka-audio) • [Telefon HTTPS](https://192.168.0.112:5201/Fencing_Mind/?mental=mind#/rozgrzewka-audio). Serwer lokalny z dist. Po zamknięciu uruchom node audits/R08.1/serve.mjs. Właściciel ocenia oba pełne scenariusze, tempo B i czas przerw. Trzy przejścia po tablicach są symulowane przyciskiem. R08.2 czeka na odbiór. [Raport](audits/R08.1E.3/RAPORT.md)

## R08.1E.4

Właściciel ocenia tempo B +6%, artykulację i intonację. Panel odsłuchowy i adresy w raporcie. R08.2 czeka na decyzję. [Raport](audits/R08.1E.4/RAPORT.md)

## R08.2 • odbiór właściciela

[Asystent na komputerze](http://127.0.0.1:5300/Fencing_Mind/#/rozgrzewka) • [Asystent na telefonie](https://192.168.0.112:5201/Fencing_Mind/#/rozgrzewka). Użyj właściwego Asystenta. Po ewentualnym zatrzymaniu lokalnego serwera przy niezmienionym IP uruchom `node audits/R08.1/serve.mjs` z katalogu projektu. Zachowaj dane witryny. Potrzebne są ta sama sieć Wi-Fi i zaufanie telefonu do lokalnego CA. Serwer odczytuje dist. Sprawdzony pakiet główny `index-B2iuHsEL.js`.

Aktywny main na ac1270a nie zawierał punktu b14668d w historii. Stan roboczy porównano przez osobny indeks z b14668d. Przed pracami jedyna różnica w plikach tego punktu dotyczyła .gitignore. Zachować lokalne pliki użytkownika i zwykły indeks. Kolejny punkt kontrolny checkpoint/r08-2 opiera się bezpośrednio na b14668d. Nie wykonywano scalenia, publikacji ani push. Następny krok to [próby na Androidzie i iPhonie](audits/R08.2/RAPORT.md) oraz decyzja właściciela. Nie rozpoczęto R09.

Priorytetem jest telefon z dostępem do internetu na turnieju wyjazdowym. Odbiór lokalny wymaga Wi-Fi serwera, a wersja robocza nie ma adresu publicznego. Offline jest funkcją dodatkową. Ograniczyć kolejne próby w Chrome do konkretnych usterek.

## UI-04B
Odbiór UI-04B przez właściciela. Raport UI-04B.html i lokalny checkpoint/ui-04b (zmienione pliki). R09 po UI-04. UI-04C czeka.

## UI-04C • Personalizacja nawigacji
Odbiór UI-04C. Zrzuty i wyniki w UI-04C.html. Sprawdzić na fizycznym telefonie. UI-04D czeka na zgodę właściciela.

## PWA-ICON — 01.01.2027

Poprawka ikony adaptacyjnej przygotowana bez zmian kodu aplikacji; sprawdzić wynik workflow Pages i wygląd ikony na fizycznym Androidzie po odświeżeniu PWA. Jeżeli system nadal pokazuje stary znak, przed ewentualnym ponownym dodaniem aplikacji wykonać eksport JSON. Zmiana w zdalnym `main`: przed kolejną lokalną publikacją pobrać i bezpiecznie zintegrować nowe zmiany, zachowując lokalne prace.

## R09 • Asystent rozgrzewki

Punkt kodu ec86904. Przed publikacją potwierdzić źródła eSpeak i warunki konta Sound, uzgodnić lokalne ikony v2, wykonać próby telefonu z [R09](R09.html) i uzyskać akceptację. Push na main uruchamia Pages.
