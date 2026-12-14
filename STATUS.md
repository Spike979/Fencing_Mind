# Status projektu

## Etap 04A

Tablice Schultego działają w rozmiarach 4×4, 5×5 i 6×6, w trybie jednej lub trzech tablic oraz z widocznym albo ukrytym stoperem. Każda ukończona tablica otrzymuje osobny wynik. Rankingi Schultego i GO / NO-GO mają osobny magazyn w IndexedDB. Migracja z wersji 1 zachowuje ustawienia, zestawy i historię. Medale TOP 3 pojawiają się po zapisie wyniku, a dźwięki nagród mają osobny przełącznik.

- `npm test`: 45/45. `npm run lint` i `npm run build` przeszły.
- W mobilnej emulacji Edge i po przeładowaniu offline sprawdzono tablicę 6×6 przy szerokości 320 px oraz w układzie poziomym, pauzę, sesję trzech tablic, nagrody, wyciszenie i odczyt rankingu po odświeżeniu.
- Ukończono sesję GO / NO-GO offline i zweryfikowano kwalifikację w zapisanej konfiguracji. Sprawdzono uruchamianie ekranowego i ruchowego Stop-Signal, potwierdzenie Wstecz oraz Reakcje ruchowe. Testy obejmują migrację i równoległy zapis tego samego wyniku.
- Precyzję pomiaru, działanie dźwięku i ergonomię dotyku na fizycznych iPhone’ach i urządzeniach z Androidem pozostawiono do weryfikacji sprzętowej.
- Etap 04B obejmie 7-dniową historię Schultego, GO / NO-GO i ekranowego Stop-Signal, zmianę zasad historii trybów ruchowych oraz eksport i import. Stałe rankingi i zestawy są już oddzielone od historii.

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
