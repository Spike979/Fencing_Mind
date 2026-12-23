# Przekazanie prac i przenoszenie projektu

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
