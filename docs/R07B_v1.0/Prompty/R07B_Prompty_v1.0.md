# Fencing Mind • R07B 1.0 • polecenia wdrożeniowe

Używaj po jednym. Wypakuj folder R07B_v1.0 w katalogu dokumentacji lokalnego projektu. Zacznij od R07.1. Każdy kolejny etap wymaga wyników poprzedniego. R07B sam w sobie nie jest wdrożeniem.

## R07.1 • Dane i biblioteka

~~~text
FENCING MIND • R07.1 • Dane i biblioteka
Model zalecany: GPT-6 Sol. Rozumowanie: średnie.
Wątek: nowy wątek „Fencing Mind • R07–R09” w lokalnym projekcie Fencing Mind, z właściwym katalogiem repozytorium.

Cel
Zintegruj dane, wejścia do modułu i biblioteki w zatwierdzonym stylu aplikacji.

Materiały
Odczytaj AGENTS.md i tylko aktualny stan prac związany z modułem. Odszukaj rozpakowany pakiet R07B_v1.0 pod docs lub w dołączonych materiałach. Wiążące są Dane/R07B.json i odpowiednie części Dokumentacja, w tym 01_Funkcje.md §§1–3, 5 i 02_Kreator_i_dane.md §1. Nie ładuj całości PDF, ZIP ani historii. Wybieraj potrzebne pola danych skryptem. Pliki źródłowe służą wyłącznie do porównań. Przy rzeczywistym konflikcie nie nadpisuj nowszej decyzji właściciela.

Zakres
1. Ustal faktyczny katalog repozytorium, stan Git oraz lokalne instrukcje. Odszukaj moduły, wzorzec graficzny strony głównej i Reakcji ruchowych, routing oraz istniejący mechanizm zapisu. Nie dotykaj cudzych zmian.
2. Odczytaj Dane/R07B.json programowo. Jeśli jest Python 3, uruchom Testy/sprawdz.py. Bez Pythona sprawdź te same zależności narzędziami projektu, bez dodatkowych instalacji. Nie przepisuj katalogu z PDF. Wprowadź typowany odczyt i sprawdzenie danych, bez wprowadzania przykładowego profilu. Oryginały mają być niemodyfikowalne.
3. Umieść wejścia do Asystenta w istniejących miejscach, bez nowej stałej zakładki. Pokaż siedem programów, szczegóły i dodatkowe ćwiczenia, cel, czas, pełny opis ruchu i filtry. Dodaj czytelne karty 18 myśli i trzech domyślnych z oboma opisami. Kody są wyłącznie techniczne. Brak tarczy i pracy lustrzanej.
4. Na tym etapie wystarczy podgląd danych. Nie dodawaj martwych przycisków, drugiego silnika, generatora audio ani jeszcze edycji. Nie podpinaj fikcyjnych sesji.

Ograniczenia
Pracuj tylko nad R07.1. Zachowaj zatwierdzony wygląd, inne moduły, prywatne dane, ćwiczenia, teksty i technologię. Bez innych głosów, płatnych usług, publicznej dystrybucji, push i zmian zapory. Nie wykonuj ponownie audytu naukowego ani zaliczonych eksperymentów R06.

Odbiór i wymagane testy
Przyjmij, jeśli wszystkie nazwy, liczby i chronologia odpowiadają danym, a wejście, biblioteka i widok telefonu działają bez regresji.
W Testy/Odbior.csv wybierz wiersze z etapem R07.1, od D01 do D07. Wykonaj dostępne testy, użyj izolowanych danych i zachowaj wyniki. Przestrzegaj wymaganych kontroli repozytorium. Ogranicz dodatkowe przebiegi do zmienionej funkcji. Nie uznawaj symulacji za pomiar telefonu.

Raport
Wykonaj dostępne prace teraz. Krótko podaj zmienione pliki, testy według ID, wynik i dowód, błędy lub blokady, niewykonane próby i stan gotowości. Uzupełnij dokumenty wymagane przez AGENTS.md oraz punkt wznowienia w HANDOFF.md, jeśli jest stosowany. Zakończ na tym etapie.
~~~

## R07.2 • Kreator, plan mentalny i zapis

~~~text
FENCING MIND • R07.2 • Kreator, plan mentalny i zapis
Model zalecany: GPT-6 Sol. Rozumowanie: wysokie.
Wątek: kontynuacja wątku R07.1 po przyjęciu danych.

Cel
Wprowadź edycję i przenośny zapis planów bez naruszania fabrycznej wersji.

Materiały
Odczytaj AGENTS.md i tylko aktualny stan prac związany z modułem. Odszukaj rozpakowany pakiet R07B_v1.0 pod docs lub w dołączonych materiałach. Wiążące są Dane/R07B.json i odpowiednie części Dokumentacja, w tym 02_Kreator_i_dane.md oraz 01_Funkcje.md §§4–5. Nie ładuj całości PDF, ZIP ani historii. Wybieraj potrzebne pola danych skryptem. Pliki źródłowe służą wyłącznie do porównań. Przy rzeczywistym konflikcie nie nadpisuj nowszej decyzji właściciela.

Zakres
1. Rozwiń bibliotekę R07.1 o kopie, własne ćwiczenia, powtórzenia, przerwy, warunki sprzętowe i zmianę kolejności bez wymogu przeciągania. Zastosuj stabilne identyfikatory wystąpień i blokadę po edycji. Zapisuj lokalnie wiele zestawów.
2. Zaimplementuj dopasowanie czasu, kontrprzykłady i ochronę obciążeń według dokumentu 02. Zachowaj szablony 29:40 i 21:15, niezależne dogrzewanie i mental, opcję ostatniego sparingu albo dwa zadania solo. Użyj danych kontrolnych Testy/Wektory.json. Nie dodawaj sekund poprzez nowe szybkie ruchy.
3. Dodaj „Mój plan”. Domyślnie trzy pełne zatwierdzone myśli. Umożliwiaj wybór, zmianę kolejności ról z kontekstem we własnej kopii, tworzenie własnych, ulubione, przywracanie. Powraca główna myśl o przebiegu walki. Lekcja po stracie jest niezależna. Nie losuj. Nie pytaj przed każdym startem.
4. Zintegruj z istniejącą kopią profilu zgodnie z Dane/Kopia.schema.json, m.in. migawki, ustawienia, wersjonowanie i odrzucanie niepoprawnego importu. Testuj w profilu izolowanym z Testy/Kopia_przyklad.json. Pozostaw kontrakt do późniejszego odsłuchu i pomiaru, nie uruchamiaj jeszcze R08.

Ograniczenia
Pracuj tylko nad R07.2. Zachowaj zatwierdzony wygląd, inne moduły, prywatne dane, ćwiczenia, teksty i technologię. Bez innych głosów, płatnych usług, publicznej dystrybucji, push i zmian zapory. Nie wykonuj ponownie audytu naukowego ani zaliczonych eksperymentów R06.

Odbiór i wymagane testy
Przyjmij, jeśli kopia przetrwa restart i import, anulowanie nie zmieni wzorca, a niewykonalne budżety mają jawną odpowiedź.
W Testy/Odbior.csv wybierz wiersze z etapem R07.2, od K01 do K12. Wykonaj dostępne testy, użyj izolowanych danych i zachowaj wyniki. Przestrzegaj wymaganych kontroli repozytorium. Ogranicz dodatkowe przebiegi do zmienionej funkcji. Nie uznawaj symulacji za pomiar telefonu.

Raport
Wykonaj dostępne prace teraz. Krótko podaj zmienione pliki, testy według ID, wynik i dowód, błędy lub blokady, niewykonane próby i stan gotowości. Uzupełnij dokumenty wymagane przez AGENTS.md oraz punkt wznowienia w HANDOFF.md, jeśli jest stosowany. Zakończ na tym etapie.
~~~

## R08.1 • Synteza, pamięć i montaż

~~~text
FENCING MIND • R08.1 • Synteza, pamięć i montaż
Model zalecany: GPT-6 Sol. Rozumowanie: wysokie.
Wątek: kontynuacja wątku po R07.2.

Cel
Zbuduj lokalną ścieżkę audio z danych R07B na sprawdzonych mechanizmach R06F.5.

Materiały
Odczytaj AGENTS.md i tylko aktualny stan prac związany z modułem. Odszukaj rozpakowany pakiet R07B_v1.0 pod docs lub w dołączonych materiałach. Wiążące są Dane/R07B.json i odpowiednie części Dokumentacja, w tym 03_Lektor_i_final.md, 01_Funkcje.md §4 oraz 02_Kreator_i_dane.md §1. Nie ładuj całości PDF, ZIP ani historii. Wybieraj potrzebne pola danych skryptem. Pliki źródłowe służą wyłącznie do porównań. Przy rzeczywistym konflikcie nie nadpisuj nowszej decyzji właściciela.

Zakres
1. Odszukaj w lokalnym repozytorium prototyp R06F.5 i dokumentację. Zweryfikuj konkretne zasoby, klucze i licencje przed ich użyciem. Zachowaj źródło prototypu. Jeżeli czegoś brakuje, wskaż plik, ukończ niezależne testy kontraktu i nie podstawiaj innego modelu.
2. Zachowaj male_voxcpm_2, Edge v2 INT8, WASM, 2 kroki ODE, konfigurację streaming, korektę „trz”, bez Auto. Synteza nowych lub zmienionych wypowiedzi lokalnie. Pamięć tekstów, WAV i miksu rozdzielona. Bez inicjalizacji TTS przy komplecie. Bez podwójnego głosu. Nie przenoś panelu diagnostycznego.
3. Ułóż jedną ścieżkę metodą B na czas rzeczywisty z próbek. Chroń ruch, sygnały, okna po zdaniu o szpadzie i po pytaniach w mentalu. Zrealizuj wybór myśli, jedno wywołanie na tę samą treść. Mowa i muzyka mają korzystać z ustawień zatwierdzonego prototypu. Zachowaj pełne teksty v1.4.
4. Za podstawą dodaj dokładnie jeden finał zależny od rodzaju, z naturalnym odliczaniem, pauzą, pełnym zdaniem i płynnym wyciszeniem. Koniec zegara nie kończy WAV. Osobny wariant przed sparingiem z ciszą od kontaktu. Nie dopisuj komunikatu po sparingu. Nie montuj gotowych programów z archiwalnych plików Auto.
5. Użyj Testy/Wektory.json i Dane/Os_solo.csv jako kontroli. Testuj montaż na podanych długościach i kontrolowanych danych. Dla realnego połączenia z prototypem wystarczy krótki test nowego finału, bez powtarzania porównań głosów. Nie uruchamiaj masowej syntezy wszystkich planów ani prac nad ekranami R08.2.

Ograniczenia
Pracuj tylko nad R08.1. Zachowaj zatwierdzony wygląd, inne moduły, prywatne dane, ćwiczenia, teksty i technologię. Bez innych głosów, płatnych usług, publicznej dystrybucji, push i zmian zapory. Nie wykonuj ponownie audytu naukowego ani zaliczonych eksperymentów R06.

Odbiór i wymagane testy
Przyjmij, jeśli montaż obejmuje każde wymagane zdarzenie, nie ucina końca, a ponowne przygotowanie nie ładuje silnika. Podaj oddzielnie wyniki na danych testowych i na rzeczywistym pliku.
W Testy/Odbior.csv wybierz wiersze z etapem R08.1, od M01 do M08. Wykonaj dostępne testy, użyj izolowanych danych i zachowaj wyniki. Przestrzegaj wymaganych kontroli repozytorium. Ogranicz dodatkowe przebiegi do zmienionej funkcji. Nie uznawaj symulacji za pomiar telefonu.

Raport
Wykonaj dostępne prace teraz. Krótko podaj zmienione pliki, testy według ID, wynik i dowód, błędy lub blokady, niewykonane próby i stan gotowości. Uzupełnij dokumenty wymagane przez AGENTS.md oraz punkt wznowienia w HANDOFF.md, jeśli jest stosowany. Zakończ na tym etapie.
~~~

## R08.2 • Prowadzenie sesji

~~~text
FENCING MIND • R08.2 • Prowadzenie sesji
Model zalecany: GPT-6 Sol. Rozumowanie: wysokie.
Wątek: kontynuacja wątku po R08.1.

Cel
Połącz ekran odtwarzania i stany aplikacji z gotowym torem audio.

Materiały
Odczytaj AGENTS.md i tylko aktualny stan prac związany z modułem. Odszukaj rozpakowany pakiet R07B_v1.0 pod docs lub w dołączonych materiałach. Wiążące są Dane/R07B.json i odpowiednie części Dokumentacja, w tym 01_Funkcje.md §§2–5, 03_Lektor_i_final.md i 04_Stany.md. Nie ładuj całości PDF, ZIP ani historii. Wybieraj potrzebne pola danych skryptem. Pliki źródłowe służą wyłącznie do porównań. Przy rzeczywistym konflikcie nie nadpisuj nowszej decyzji właściciela.

Zakres
1. Podepnij „Przygotuj” dla braków, „Start” dla gotowych ścieżek, odsłuch przed zapisem myśli, stan przygotowania i ponawianie. Pokaż rzeczywisty czas razem z finałem. Bez uruchamiania na próbę starej wersji po zmianie.
2. Prowadź kroki i oba liczniki pozycją jednego odtwarzacza. Obsłuż pauzę, wznowienie, zmianę zadania, sterowanie podkładem i głośnością, synchronizację po powrocie i przerwanie. Zachowaj dotykowy styl aplikacji. Prowadzenie domyślne bez patrzenia na ekran.
3. Dodaj stan „Zakończenie” po zerze. Wypowiedziany finał i wyciszenie są w pliku. Ukończenie dopiero po naturalnym końcu. Nie dodawaj osobnej syntezy w tle, powtórzeń ani wyzerowania przez odmontowanie widoku. Pauza i zmiana miksu nie mogą uruchamiać końca starego odtwarzacza. Odróżnij przerwanie i przekazanie do sparingu.
4. Zintegruj lokalne przechowywanie podkładów i gotowych nagrań z PWA. Przy utracie połączenia i brakach pokaż konkretny stan. Utrzymaj wybór muzyki, wyłączenie i oba poziomy, także zero. Przetestuj aktualizację samego modułu oraz izolowany powrót do przygotowanej sesji. Zostaw próby sprzętowe na R09.

Ograniczenia
Pracuj tylko nad R08.2. Zachowaj zatwierdzony wygląd, inne moduły, prywatne dane, ćwiczenia, teksty i technologię. Bez innych głosów, płatnych usług, publicznej dystrybucji, push i zmian zapory. Nie wykonuj ponownie audytu naukowego ani zaliczonych eksperymentów R06.

Odbiór i wymagane testy
Przyjmij, jeśli jeden tor prowadzi także w czasie końcówki, powrót do ekranu jest spójny i nic nie ogłasza sukcesu podczas przerwania.
W Testy/Odbior.csv wybierz wiersze z etapem R08.2, od O01 do O06. Wykonaj dostępne testy, użyj izolowanych danych i zachowaj wyniki. Przestrzegaj wymaganych kontroli repozytorium. Ogranicz dodatkowe przebiegi do zmienionej funkcji. Nie uznawaj symulacji za pomiar telefonu.

Raport
Wykonaj dostępne prace teraz. Krótko podaj zmienione pliki, testy według ID, wynik i dowód, błędy lub blokady, niewykonane próby i stan gotowości. Uzupełnij dokumenty wymagane przez AGENTS.md oraz punkt wznowienia w HANDOFF.md, jeśli jest stosowany. Zakończ na tym etapie.
~~~

## R09 • Odbiór zintegrowanego modułu

~~~text
FENCING MIND • R09 • Odbiór zintegrowanego modułu
Model zalecany: GPT-6 Sol. Rozumowanie: średnie.
Wątek: kontynuacja wątku po R08.2.

Cel
Przygotuj odbiór lokalny i uzupełnij protokół tylko o faktyczne obserwacje.

Materiały
Odczytaj AGENTS.md i tylko aktualny stan prac związany z modułem. Odszukaj rozpakowany pakiet R07B_v1.0 pod docs lub w dołączonych materiałach. Wiążące są Dane/R07B.json i odpowiednie części Dokumentacja, w tym 03_Lektor_i_final.md §§1, 4–5 i Testy/Odbior.csv, tylko H01–H06. Nie ładuj całości PDF, ZIP ani historii. Wybieraj potrzebne pola danych skryptem. Pliki źródłowe służą wyłącznie do porównań. Przy rzeczywistym konflikcie nie nadpisuj nowszej decyzji właściciela.

Zakres
1. Zbierz istniejące wyniki wcześniejszych etapów. Wykonaj brakujące kontrole integracyjne dotyczące pełnych ścieżek na oddzielnym profilu. Nie powtarzaj porównań głosów ani pięciominutowego prototypu R06. Nie uznawaj testu danych za odsłuch. Zanotuj czasy pierwszego i ponownego przygotowania, liczbę syntez i tam, gdzie możliwe, pamięć.
2. Uruchom właściwą aplikację z nowym modułem w istniejącym środowisku testowym HTTPS LAN. Ustal bieżący adres, zweryfikuj serwer i zaufanie certyfikatu dostępnymi środkami. Nie zakładaj starej ścieżki, adresu IP ani portu prototypu. Nie wyłączaj zabezpieczeń, nie publikuj. Podaj działający link i zachowaj dostęp na czas testu właściciela, jeśli środowisko pozwala.
3. Przygotuj krótkie kroki z Testy/Odbior.csv i zapisz wyniki w roboczej kopii Testy/Protokol_R09.csv. Rozdziel iPhone, Android i trening. W szczególności pełny i skrócony plan, odblokowanie oraz ostatnie „jeden”, pauza, całe zdanie i wyciszenie przy zablokowanym ekranie. Po pierwszym przebiegu nie powtarzaj bez przyczyny. Brak telefonu oznacz „oczekuje na właściciela”. Nie zgłaszaj wtedy pełnego odbioru.
4. Po otrzymaniu wyników w tym samym wątku wpisz je do raportu. Przy usterce popraw tylko wskazany mechanizm i sprawdź jego regresję. Nie modyfikuj treści. Nie zaczynaj kolejnego modułu.

Ograniczenia
Pracuj tylko nad R09. Zachowaj zatwierdzony wygląd, inne moduły, prywatne dane, ćwiczenia, teksty i technologię. Bez innych głosów, płatnych usług, publicznej dystrybucji, push i zmian zapory. Nie wykonuj ponownie audytu naukowego ani zaliczonych eksperymentów R06.

Odbiór i wymagane testy
Zamknij odbiór dopiero po rzeczywistych wynikach. W razie ograniczeń podaj konkretne niepotwierdzone kryteria. Zastrzeżenia licencyjne przed dystrybucją pozostają oddzielne.
W Testy/Odbior.csv wybierz wiersze z etapem R09, od H01 do H06. Wykonaj dostępne testy, użyj izolowanych danych i zachowaj wyniki. Przestrzegaj wymaganych kontroli repozytorium. Ogranicz dodatkowe przebiegi do zmienionej funkcji. Nie uznawaj symulacji za pomiar telefonu.

Raport
Wykonaj dostępne prace teraz. Krótko podaj zmienione pliki, testy według ID, wynik i dowód, błędy lub blokady, niewykonane próby i stan gotowości. Uzupełnij dokumenty wymagane przez AGENTS.md oraz punkt wznowienia w HANDOFF.md, jeśli jest stosowany. Zakończ na tym etapie.
~~~
