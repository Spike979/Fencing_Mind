# Fencing Mind — etap UI-02

Data: 21.12.2026. Stan: **pilot gotowy do oceny wyglądu przez właściciela**. Aplikacja lokalna: `http://127.0.0.1:5173/#/reakcje-ruchowe` (serwer Vite uruchomiony w tej sesji). Strona główna: `http://127.0.0.1:5173/#/`.

## Zakres i decyzja wizualna

Przeczytano `AGENTS.md`, `STATUS.md`, `audits/UI-01/RAPORT.md`, `ZDJECIA.md`, `INWENTARZ.csv`, kod oraz style aplikacji. Zgodnie z UI-01 wzorcem jest bieżąca, zatwierdzona strona główna. Jej granatowy gradient, Manrope, turkusowy akcent, linie, poświata, logo i ikonografia wyznaczają język pilota. Nie przeniesiono ilustracji i ozdób kart na aktywny bodziec treningowy.

Przed zmianami wnętrze konfiguracji Reakcji ruchowych miało starą paletę `#171e30`/`#28334b`, niebieski akcent i duże nagłówki Barlow Condensed. Po zmianach panele używają tego samego gradientu i obrysów co panele strony głównej, a tytuły i kontrolki używają Manrope oraz cyjanu. Ekran sygnału zachowuje pełne pole koloru treningowego, czarny kontrastowy timer i małą liczbę elementów. Pauza, przerwa, potwierdzenie i wynik korzystają ze wspólnej typografii i powierzchni.

## Zmiany i wspólne elementy

| Pliki | Zmiana |
| --- | --- |
| `src/design-system.css`, `src/App.tsx`, `src/dashboard.css` | Tokeny `--fm-*` wyciągnięte z bieżącej strony głównej, ich import i aliasy dawnych wartości `--dash-*`; style pilota ograniczone klasą `fm-theme`. |
| `src/components/VisualSystem.tsx` | Wspólne `ScreenHeading`, `SectionPanel`, `SessionTimer`, `RoundIndicator`, `ResultScreen`, `EmptyPanel`. |
| `src/components/TimeField.tsx`, `format-clock.ts` | Wspólne pole minut i sekund z walidacją oraz format licznika. Pole odświeża wartość po wczytaniu zewnętrznej konfiguracji. |
| `src/components/ModulePage.tsx`, `controls.tsx` | Pilot używa wspólnego nagłówka i ikony z karty strony głównej; istniejący dialog `Modal` ma opcjonalne `visualSystem`. Pozostałe moduły zachowują dotychczasowe klasy. |
| `src/modules/MovementFields.tsx`, `MovementPresets.tsx`, `MovementSession.tsx`, `MovementStats.tsx` | Panele, zestawy, stany sesji i wyniki składają się ze wspólnych komponentów; silnik, kolory sygnałów i modele danych pozostają bez zmian. |
| `DESIGN_SYSTEM.md`, `AGENTS.md`, `STATUS.md` | Zasady dla kolejnych modułów, wskazanie obowiązkowego dokumentu i status pilota. |
| `tests/visual-system.test.mts` | Test wspólnego formatu czasu dla zera, sekund, minut i dłuższej sesji. |

Istniejące `BackLink`, `Choices`, `Toggle`, `SelectField`, `Modal`, `ErrorText`, `TrainingSoundFields`, przyciski, widoki historii i rankingów oraz `AppNavigation` nadal są wspólnymi elementami aplikacji. Dokument systemu wskazuje sposób użycia i granice migracji. Historia, rankingi i pozostałe moduły nie zostały przebudowane w UI-02.

## Dokumentacja wizualna

[Pełne zestawienie rzeczywistych kadrów przed i po oraz strona główna obok konfiguracji](POROWNANIE.md). W katalogu jest 13 kadrów „przed” i 24 „po”. Baseline skopiowano z uruchomionej aplikacji podczas UI-01, przed edycją UI-02. Kadry „po” zapisano z uruchomionej aplikacji po edycji. Są to ujęcia przeglądarki, nie makiety.

Porównano konfigurację i stronę główną przy 320, 390, 430 i 1440 px. Zapisano aktywną sesję w czterech szerokościach oraz pauzę, przerwę, potwierdzenie i wynik przy 390 px. Długi formularz przewinięto i zapisano jego dalszą część. Zapisano także sześć kontrolnych kadrów innych tras. Nowa konfiguracja zachowuje granatowe tło ramy, cyjanowe linie i akcenty oraz czytelną hierarchię zgodną ze stroną główną. Przy 320 px nagłówek i metadane naturalnie się zawijają; nie wykryto poziomego przewijania.

## Testy i pomiary

| Kontrola | Wynik |
| --- | --- |
| Testy automatyczne | `npm test`: **65/65**; istniejąca regresja aplikacji oraz nowy test wspólnego licznika. |
| Lint i typy | `npm run lint`, `npm run typecheck`: bez błędów. |
| Build | `npm run build`: zakończony poprawnie, wygenerowano produkcyjne zasoby i Service Worker. |
| Pilot w przeglądarce | Konfiguracja, aktywna sesja, pauza, wznowienie, potwierdzenie, przerwa i wynik; ukończono 2 rundy po 00:30 z przerwą 00:06, wynik 01:06, 2 rundy, 17 sygnałów i 3 kolory. Sprawdzono okno zestawów. |
| Wspólne kontrolki | Pole czasu odrzuca 99 sekund komunikatem i `aria-invalid=true`; po poprawie znika błąd. Przełącznik sygnału zmienia 3/8 na 4/8 i z powrotem. Zmiany konfiguracji zapisują się po przeładowaniu. |
| Responsywność i timer | Przy 320/390/430/1440 px nie było nadmiarowej szerokości dokumentu na stronie głównej ani konfiguracji, ani nadmiarowej szerokości dialogu sesji. Timer aktywnej rundy miał font 28/29,25/32/32 px i wysokość 41,5/42,75/45,5/45,5 px. |
| Kontrast | Liczone metodą WCAG: tekst `#f5faff` na `#041f36`: 15,94:1; pomocniczy `#c6d7e9` na najjaśniejszym końcu panelu `#0c466a`: 6,81:1; główny przycisk `#042232` na `#34d7fb`: 9,58:1; dodatkowy tekst `#f5faff` na `#08283f`: 14,43:1; błąd `#ffb6bc` na `#0c466a`: 6,03:1. |
| Offline | Otworzono build produkcyjny pod `127.0.0.1:4173/Fencing_Mind/`, zatrzymano serwer podglądu, przeładowano tę samą kartę i otworzono konfigurację Reakcji ruchowych z danymi. PWA obsłużyło trasę bez serwera. |
| Pozostałe ekrany | GO/NO-GO, Stop-Signal, Schulte, Ustawienia, Historia, Rankingi: po zmianach nadal używają starego `.panel` (`rgb(23,30,48)`, linia `rgb(40,51,75)`, promień 16 px), bez poziomego przewijania przy 390 px. Kadry w `after/kontrola-*.jpg`. |
| Konsola | Brak błędów i ostrzeżeń podczas kontroli przeglądarkowej. |

## Problemy i ograniczenia

- Nie stwierdzono regresji funkcjonalnej w wykonanych testach. `TimeField` otrzymał synchronizację wartości przy zmianie presetu, aby wspólny komponent nie pokazywał starego czasu.
- Kontrola kontrastu dotyczy podanych par jednolitych kolorów oraz najjaśniejszego punktu gradientu panelu. Nie jest pełną analizą każdego kadru sygnału, ilustracji i wszystkich stanów interakcji.
- Dźwięk, odliczanie głosowe, wake lock, precyzja timera i ergonomia dotyku nie były mierzone na fizycznych urządzeniach. Logika i konfiguracja tych funkcji nie były zmieniane.
- Offline sprawdzono ponowne otwarcie i odczyt konfiguracji po zatrzymaniu serwera podglądu. Pełnej sesji treningowej offline w tym etapie nie powtórzono; poprzednie testy funkcjonalne i automatyczne pozostają w `STATUS.md`.
- Zrzuty przy 320–430 px pokazują obszar widoku, nie cały długi formularz; osobny kadr `reakcje-ruchowe-dol-390.jpg` dokumentuje jego dół.
- Pliki `prototypes/r06` i jego środowisko techniczne nie były modyfikowane. UI-03, R07 ani przebudowa innych modułów nie zostały rozpoczęte.

Właściciel może ocenić pilot pod lokalnym adresem powyżej. Ostateczna akceptacja wyglądu pozostaje po jego stronie.
