# Fencing Mind • R07.3E.2A • Metodyka v1.1

30 grudnia 2026 • Propozycja do zatwierdzenia. Zastępuje reguły v1.0 dla E.3. Zachowuje źródłowy katalog, pięć programów i zasady R07.3D poza opisanymi zabezpieczeniami.

## 1. Dwie niezależne decyzje

**Zalecana dawka ćwiczenia nie jest jego maksymalną dopuszczalną dawką.** Najpierw ustal, co rzeczywiście zaplanowano, potem osobno oceń wysiłek i możliwość wykonania żądanej operacji. Druga seria przyspieszeń z odpoczynkiem może wymagać potwierdzenia powtórki i jednocześnie mieścić się w klasie II.

| Klasa | Znaczenie i warunek | Reakcja |
|---|---|---|
| I | Dawka zalecana w niezmienionym wzorcu albo brak wykrytego zwiększenia przy rozpoznanych danych | Bez alarmu obciążenia. Poza wzorcem nie przypisuj automatycznie etykiety „zalecana”. Osobno pokaż braki. |
| II | Dawka zwiększona, możliwa do uzasadnienia. E03 lub E05 na poziomie 1, znane wykonanie, bez sygnału klasy III. | Pokaż sumy, zapytaj o rzeczywistą powtórkę. Nie wymagaj pisemnego uzasadnienia ani zgody trenera. |
| III | Potencjalny nadmiar. Co najmniej jeden wynik 3/4 w E02–07, E09–11, U04 lub jawne duże zmęczenie. | Ostrzeżenie albo przegląd. Pokaż powód oraz możliwość zmiany lub pozostawienia dawki. |
| IV | Skrajna lub niespójna konfiguracja wejścia. E01, D02 lub U04 w zakresie niewykonalnej osi. | Odrzuć nieprawidłową operację. Nie używaj tej klasy do diagnozy medycznej. |

**Ocena częściowa** to osobna cecha. Nieznanych danych nie zastępuj zerem. Gdy nie można odróżnić I od II, pokaż „Nie znam pełnego obciążenia”. Jeżeli znana część już daje III lub IV, nie ukrywaj ostrzeżenia. Brak sprzętu i brak poprzednika nie są klasą IV. Gęstość, intensywność i brak regeneracji mogą zmienić ocenę tej samej liczby prób. Wydłużenie pauzy nie usuwa sumy dawek. Długi czas oczekiwania może zmienić E08 bez zmiany wysiłku.

## 2. Operacje i priorytety

0 oznacza brak reakcji, 1 informację, 2 propozycję uzupełnienia, 3 ostrzeżenie bez przymusowego okna, 4 świadome zatwierdzenie, 5 blokadę konkretnej operacji. 5A dotyczy tylko odrzuconej zmiany, 5S pozwala zapisać szkic bez startu, 5N wyklucza nowy zapis także w szkicu. Samo L01 nigdy nie wyklucza zapisu lub uruchomienia. Dostępny pozostaje zapis z brakami i powrót do uzupełnienia. Pusty formularz nie jest rozgrzewką. Stop ma natychmiastowe pierwszeństwo.

Kolejność rozstrzygania to aktualność zdarzenia, poprawność danych, możliwość zapisu, możliwość wykonania, zgody na ponowienie, pozostałe zgody, uwagi i sugestie. Nie dodawaj poziomów. Grupuj konsekwencje tego samego ruchu w jeden komunikat, przy remisie najpierw wcześniejszy krok, potem ID. D05 to decyzja o każdej powtórce, a nie ocena obciążenia. Zgody na duplikaty nie można zastąpić jednym ogólnym przyciskiem. Odrębny przegląd 4 można połączyć z ostatnią zgodą, jeżeli podano pełne skutki. Przy przyszłym starcie przelicz aktualne warunki i ponów tylko przegląd utrzymującego się istotnego ryzyka, bez pytań o stare dodania.

Pozostaw trzy świadome cele z D. Pierwsza walka korzysta z pełnego profilu przy tworzeniu od zera, dogrzanie z re5, nowy wycinek z odniesienia pełnego. Kopia i wycinek z istniejącego planu zachowują bazę. Pokaż użyte odniesienie przy uwadze. Nie wymuszaj zmiany na re10 po pierwszym wypadzie. Nie zmieniaj profilu z powodu liczby minut. Nie używaj ukrytej bazy do blokowania. Wycinek pomija kompletność i proporcje, ale zachowuje liczniki, sprzęt i zależności.

## 3. Powtórzenie a podobny wysiłek

- Dla każdego istniejącego ruchu pokaż w wyborze „W planie ×n”. Klucz obejmuje alias G03/G08 i grupy G07/T2/T10/T15, A01/P3, A04/SHORT, F02/TWO, F03/PRO, F06/STOP. Pozostałe ID mają własne klucze. N02 w obu kontekstach to ten sam klucz z różnymi skutkami. Ulubione, zmiana nazwy, dawki, UID i kopia źródłowa nie zerują tożsamości. Rodzina widoku ani tytuł nie przesądzają o identyczności.
- Dla dodania po raz kolejny pokaż „Trucht już jest w planie. Dodać ponownie?” Dalej „Bieg 4:00 + 4:00 = 8:00. Plan 8:20.” Domyślnie „Anuluj”, drugi przycisk „Dodaj ponownie”. W A01 + P3 pokaż 18 powtórzeń, po dwóch M01 po 12 na nogę. Zatwierdzony dodatkowy odcinek dostaje własny UID. Edycja serii zachowuje UID i aktualizuje n.
- W jednej edycji licz osobno dla każdego klucza max(0, liczba po zmianie − max(1, liczba przed zmianą)). Przy zmianie 1 → 4 wymagane są trzy odrębne potwierdzenia. Pokaż osobne decyzje w jednym widoku lub kolejno. Bez zbiorczego zaznaczenia. Gdy powstają nowe wystąpienia przy usuwaniu starych, licz względem zachowanych wykonań, aby zamiana nie ukryła duplikatu. Samo przeniesienie, zmiana czasu jednego wystąpienia i kopia całego planu do osobnego planu nie są dodaniem ruchu do tej samej sesji.
- Każda zgoda dotyczy jednego powtórzenia w konkretnym kandydacie, wersji danych i rewizji. Odrzucenie choć jednej cofa cały wybór, bez nowego PRE. Nowa edycja unieważnia stary podgląd. Odblokowanie, ponowienie po cofnięciu, skróty i zmiana źródła wymagają aktualnego przeliczenia. Dwuklik nie dodaje ani nie potwierdza. Ponowienie tej samej zakończonej transakcji zwraca poprzedni wynik.
- Podobna funkcja nie jest duplikatem. W10 i W12, M07 i A02 oraz K3 i M05 mają różne klucze. Zsumuj pracę wspólnych okolic. Jeśli własny wpis ma identyczną strukturę wykonania mimo innego tytułu, sprawdź tożsamość w tle. W razie wątpliwości zapytaj „To kolejna seria tego samego ruchu?”. Sam tytuł nie wystarczy.

## 4. Jak liczyć wysiłek

T = suma n × czas bloku + jawne przerwy między seriami + przerwa po wystąpieniu jeden raz. Jeżeli serie już rozpisano na osobne wystąpienia, nie stosuj drugiego mnożnika rodzica. PRE i pauzy wewnętrzne są już na osi. Okna mowy podczas ruchu nie zwiększają czasu dwa razy. M oznacza sumę okien ruchu, O obejmuje trzy fazy ogólne, F pozostałe ruchowe, w tym finał solo. Dla rozpoznanego planu M = O + F. Przy nieznanej fazie raportuj dodatkowy czas niesklasyfikowany i pomiń ocenę proporcji. Nie traktuj czasu okna jako pomiaru rzeczywistej pracy.

Mapa podaje dawkę jednego wykonania. S = stopa i łydka, K = kolano i udo, B = biodro, T w mapie lub Tu w modelu = tułów, R = bark i ramię, D = przedramię i dłoń. Dolicz czas do każdej wskazanej okolicy raz, nie sumuj kolumn. N03 daje 24 s nóg i 42 s ramienia. N02 dodaje D tylko z bronią. Do biegu w G01 zalicz 60 s, do całego rozruchu 85 s. H obejmuje jawne próby F06/STOP, wypady i próby F08 oraz odpowiedniki własne. Brak markera nie oznacza braku fizjologicznej pracy. Nie przypisuj przedniej nogi do prawej. Zasady samej ekspozycji nie mierzą sił, zmęczenia ani ryzyka urazu.

Porównuj zgodne jednostki na stronę i segment. Nie sumuj palców z liczbą wypadów. Kolumna „Suma powtórzeń” służy wyłącznie temu samemu kluczowi i kompletnej, niezmienionej strukturze, np. M05 to 8 + 8 + 8, K03 jedna sekwencja dwuczęściowa. Przy zmianie struktury sprawdź również każdą porównywalną składową i stronę osobno. Przy niepewnym dopasowaniu U02, bez wynajdywania wzorca. Nie szacuj liczby kroków z sekund. Zakończenie zadanej liczby przed końcem okna nie jest poleceniem kolejnej próby.

Dynamika obejmuje F04, F05, F08, N01 oraz własne dynamiczne odpowiedniki. Między kolejnymi blokami licz odstęp od końca ostatniego okna ruchu do początku pierwszego kolejnego, odejmij ruch po drodze. Ujemna wartość na poprawnej osi nie powinna wystąpić. Czas na instrukcję może dawać przerwę od ruchu, ale nie dowodzi regeneracji. Sprawdzaj oddzielnie każdą serię. Brak wiadomości o przerwach we własnej dynamice oznacza ocenę częściową. Zgłoszenie „mocniej niż zwykle” dotyczy konkretnego wysiłku. Nie pytaj o nie przy każdym ruchu. Nie sumuj katalogowej skali wysiłku ani nie traktuj jej jak odczytu z urządzenia.

## 5. Własne ćwiczenia bez formularza trenerskiego

Wykorzystaj istniejący edytor. Wystarczą nazwa, czas lub dawka z czasem wykonania oraz kontekst sprzętu. Jeśli istnieje, użyj prostego opisu prowadzenia. Przy wyborze „Jak ćwiczenie z biblioteki” odziedzicz klucz, grupę, strony, warunki i liczniki z wybranego źródła. Nie wymagaj nazw mięśni, klasy wysiłku, liczby hamowań ani ręcznej oceny ryzyka.

Dla zupełnie nowego ruchu pytaj tylko o brakującą informację, która zmienia decyzję. „Ze szpadą?” oraz przy nieznanym rodzaju „Są tu wypady albo szybkie starty?” z odpowiedziami „Nie”, „Wypady”, „Szybkie starty”, „Oba”, „Nie wiem”. Przy wybranym rodzaju pobierz potrzebną liczbę na serię, o ile nie wynika z dawki. „Nie wiem” daje przegląd przed startem i wyłącza automatyczne dokładanie. Nie zmuszaj do zgadywania. Ruch bez mapy anatomicznej może być wykonany po spełnieniu wymagań skryptu. Nieznany czas lub nieustalona broń wymagają uzupełnienia przed prowadzeniem. Niepełny wpis można zachować jako szkic ze znacznikiem brakujących danych.

Ruchy powiązane ze źródłem dziedziczą liczniki odpowiednio do rzeczywistej dawki. Zmiana tytułu nie pozwala zastąpić wypadów zerem. Przy rzeczywistej zmianie techniki utwórz nową migawkę i ponownie oceń. Rozbijanie na własne nazwy nie zeruje czasu, H, wypadów i grup. Nierozpoznane ruchy z porównywalną jednostką sumuj w osobnym zbiorze kontrolnym U04. Nie łącz nieporównywalnych jednostek. Nie ma gwarancji wykrycia celowo fałszywego opisu. W takiej sytuacji nie deklaruj pełnego sprawdzenia.

## 6. Funkcje, zależności i propozycje

Pełny i skrócony start obejmują rozgrzanie, mobilność, aktywację, kroki, hamowanie, szybszą akcję i rękę ze szpadą z krokiem. Dogrzanie 5 pomija aktywację i rękę jako wymóg. W 10 i 15 wraca aktywacja (także A02) i koordynacja, także bez broni. Konkretne pierwsze wybory, alternatywy i poprzedniki są w dane.json w profiles, covers i deps. Pola odniesienia nie są limitami. Brak samych wypadów nigdy nie jest powodem automatycznego dokładania. Nie przyznawaj funkcji na podstawie fazy. „Co zastępuje?” wpływa na sugestie, nie na techniczne poprzedniki.

Zachowaj fazy rozgrzanie → mobilizacja → aktywacja → praca nóg → dynamika → praca ręki i dystans → zakończenie solo. Ręczna zmiana bez konfliktu skryptu wymaga uwagi, nie zakazu. F07 przed F04 w fabrycznym pełnym, G07 v1.1 bez przymusu G08. F04 po F06 lub STOP, F05 po F04, F08 po F02 lub TWO oraz F06 lub STOP. W10 po PRE, W11–13 po W10. N01 po F04, W10 i N02. N02 ze szpadą po W10. Dalsza technika własna ze szpadą również po W10, chyba że jest zweryfikowanym odpowiednikiem samego W10. Dla każdego wystąpienia sprawdź rzeczywiste wcześniejsze zależności i kontekst. K01 i K03 jako ruchy są tylko w finale. Takie same kody reguł mają odrębną przestrzeń nazw.

Przy dodawaniu uwzględnij dokładnie jeden PRE przed pierwszą bronią. Przenieś albo usuń tylko automatyczny przy zmianie pierwszego lub ostatniego użycia. Nigdy nie usuwaj po cichu ręcznego, zablokowanego lub starego PRE. W12 od zera daje 35 + 42 + 46 = 123 s. Odczyt lub import nie naprawia oryginału bez decyzji. Brak broni wyklucza wykonanie ruchu wymagającego broni. Brak partnera pozwala wybrać solo. Brak tarczy i pracy z partnerem poza finałem.

Nad i pod kartami pozostają akcje R07.3D. Wszystkie główne widoczne od razu. Opcje osobno. Dla startu kostka M01, biodro M02/M03, bark M05/K3, dłoń M06, dystans F07/N04/N02. Przy całej brakującej mobilności jedna karta przed opcjami. Wycinek dostaje tylko propozycje bezpośrednio związane z wybranymi ruchami. Bez listy startowej w dogrzaniu.

Najpierw rozwiń cały kandydat. Rekurencyjnie wykorzystaj wcześniejszy poprzednik, potem jawny wybór, preferencję celu i pierwszy zgodny wariant. Przesunięcie istniejącego po zgodzie. Scal tylko wspólne wymagania automatu, nigdy świadome odcinki. Po PRE i rozmieszczeniu policz różnicę całej osi i ocenę. Nie proponuj duplikatu ani zwiększenia dynamiki dla samej zgodności z wzorcem. Nie dokładaj automatycznie do ostrzeganej grupy. Zamiast tego pokaż wariant bez nowych opcji lub z krótszym legalnym nowym wariantem. Pokaż pominięcia. W razie A02 najpierw podgląd. Bezkonfliktowy zestaw pozostaje dostępny jednym kliknięciem. Jeden zapis i jedno Cofnij. Nie zatwierdzaj niepokazanego podzbioru.

## 7. Dopasowanie, trwałość i wykonanie

Czas jest opcjonalny. Stosuj wyłącznie sześć zbiorów zamian opisanych w §3 z wyjątkiem aliasu. Zmieniaj elastyczny odpoczynek wyłącznie w potwierdzonym przedziale co 5 s, zgodnie z kontraktem kreatora. Nie zaokrąglaj blokad i nie przeliczaj powtórzeń liniowo. Szukaj po pełnych wariantach, z zachowaniem stanu zależności i obciążenia. Preferuj osiągalny cel, mniej ostrzeżeń, mniej zamian i mniejsze odchylenie od preferencji. Nie usuwaj fazy, nie rozciągaj szybkiej pracy i nie skracaj okien chronionych. Pokaż najbliższe osiągalne sumy, zgoda na rzeczywistą zmianę i ponowna ocena po niej.

T sparingu zastępuje finał solo. Koniec WYB_B + organizacja + czas wybranego sparingu z zejściem, bez powtórnego dodania zejścia. Bez K01/K03 w gałęzi sparingowej. Liczba wypadów w samej walce nieznana. Mental, czas po zerze i bufor organizacyjny poza podstawą fizyczną. Nie zmieniaj scenariuszy, lektora i muzyki.

Biblioteka, edycja, ulubione, zbiorczy wybór, sugestie, dopasowanie, aktualizowanie wielu planów, historia zmian, kopia, import i późniejszy start używają tej samej oceny. Sprawdź typ, wersję, UID, odcinki, bezpieczną arytmetykę oraz rozmiar przed rozwijaniem. Nie ufaj importowanym sumom i zgodom. Awaria zapisu, konflikt lub jedno błędne wejście wycofuje całą transakcję. Zachowaj zgodność fm.warmup/1. Zastane skrajne dane tylko do odczytu, eksportu ratunkowego i naprawienia na kopii roboczej. Własne wpisy osobno od źródła. Nie zapisuj danych zdrowotnych.

Przed wznowieniem uwzględnij wykonaną część oraz rzeczywiście pozostałą pracę. Pominięty poprzednik nie jest wykonany. Samo odtworzenie instrukcji nie jest powtórzeniem. Nie odtwarzaj ponownie ruchu po przerwie bez decyzji. Jeśli wykonanie nie jest jeszcze dostępne, testuj kontrakt dopuszczenia bez budowania odtwarzacza.

## 8. Najważniejszy komunikat

Jeden pasek z czasem i najważniejszą uwagą, szczegóły na żądanie. Tekst ma pokazać czynność, skutek i rozwiązanie. Bez technicznych ID, czerwonego alarmu za samą obecność powtórki, procentów gotowości i ocen medycznych. Trójkąt z opisem dla utrzymujących się braków, ostrzeżeń lub konfliktów, nie dla samej informacji. Przyciski co najmniej 44 px zgodnie z dotychczasowym odbiorem, test także przy 320 px. Progi P1–P17 w zestawieniu właściciela stanowią część specyfikacji. W razie rozbieżności pierwszeństwo ma tabela progów dla liczb, tabela reguł dla skutku operacji i decyzja o osobnej zgodzie na każde ponowienie.


## 9. Dodatkowe ustalenia techniczne

P12 i P12a dotyczą wyłącznie jawnych liczników. Wykonanie rozdzielone sygnałami potrzebuje osobnych punktów czasu, dla liczonych prób dynamicznych z powrotem rezerwujemy co najmniej jedną pozycję sekundową na start. Dla innych liczników bez osobnego sygnału proponujemy pomocniczą rozdzielczość 0,1 s, czyli do 10 jednostek na sekundę okna. To założenie o obsługiwanej reprezentacji, nie przepis na tempo ruchu. Przed akceptacją sprawdź każde okno i całość. Czas mowy poza ruchem nie dodaje miejsca na licznik. Przy błędzie zachowaj dane robocze i poproś o poprawę jednostki lub czasu. Nie rozciągaj ćwiczenia automatem.

W re5 pełen dodatkowy blok F04 może wystąpić po STOP lub F06. W re10 i re15 wolno powtórzyć go po zgodzie. Wzorcowy F08 zachowuje dwie próby i wewnętrzny odpoczynek. Można uruchomić kolejną pełną serię. Po zmianie celu przelicz wszystkie ekspozycje i progi, zachowując rzeczywiste wykonania. Nie istnieje globalna blokada czwartego odcinka ani odmowa po 12 minutach truchtu.

Wykonanie z większą niż zwykle intensywnością daje E07 = 3, a z innym ostrzeżeniem ilościowym lub czasem między seriami poniżej 16 s daje 4. Katalogowe wartości intensywności pozostają opisem, nie zakładaj, że każda seria dynamiczna jest wykonywana mocniej niż zwykle. Przy nieznanej fazie lub oknie nie prezentuj obliczeń wymagających tych danych jako pewnych.

Nie kończ walidacji na pierwszym brakującym polu. Najpierw sprawdź wszystkie znane dolne granice czasu i wszystkie dostępne błędy strukturalne. U01 nie może przesłonić 5N także w imporcie i edycji zbiorczej.
