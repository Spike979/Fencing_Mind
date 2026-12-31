# Fencing Mind — system wizualny

Stan po etapie UI-03. Źródłem rozstrzygającym jest zatwierdzona strona główna z etapu 05D oraz jej rzeczywiste style w `src/dashboard.css`. Ten dokument opisuje wyciągnięte z niej zasady, a nie nową identyfikację. Reakcje ruchowe były pierwszym ekranem używającym wspólnych tokenów w UI-02; UI-03 stosuje je we wszystkich istniejących widokach i w samodzielnym prototypie R06.

## Fundament

- Tło aplikacji: granatowy gradient promienisty `#063b60 → #04263f → #03192c → #021525` z `src/dashboard.css`. Na wszystkich ekranach zachowaj wspólną ramę, zatwierdzone logo, nagłówek, boczną i dolną nawigację.
- Powierzchnie: ciemne, granatowe panele z gradientem promienistym `#0c466a → #062c48 → #041f36`; linia w kolorze turkusowym. Ilustracje kart treningowych są używane wyłącznie tam, gdzie pomagają rozpoznać moduł. Ekrany aktywnego treningu pozostają oszczędne.
- Kroje: `Manrope Variable` dla tekstu i nagłówków ekranów; `Barlow Condensed` dla istniejącego znaku oraz wskazanych elementów nawigacji. Fonty są już lokalnie ładowane w `src/main.tsx`.
- Ikony: obecne SVG z `lucide-react` i `src/components/DashboardIcons.tsx`. Preferuj istniejącą ikonę modułu. Nie dodawaj nowego zestawu ikon.
- Kolory sygnałów treningowych oznaczają czynności i są częścią funkcjonalności. Ich konfiguracja oraz intensywność czerwieni nie zależą od tokenów powierzchni i akcentu.

## Tokeny

Obowiązujące wartości są zdefiniowane w `src/design-system.css`. Alias `--dash-*` w `src/dashboard.css` wskazuje na te same wartości; liczby i wygląd strony głównej nie zostały zmienione.

| Rola | Token | Wartość |
| --- | --- | --- |
| Tło bazowe | `--fm-canvas` | `#031a2d` |
| Powierzchnia, szyna nawigacji | `--fm-surface`, `--fm-rail` | `#06253f`, `#03172a` |
| Panel uniesiony | `--fm-surface-raised` | `radial-gradient(ellipse at 50% 0%, #0c466a, #062c48 52%, #041f36 100%)` |
| Pole i przycisk dodatkowy | `--fm-surface-control` | `#08283f` |
| Linie panelu i obramowanie pola | `--fm-line`, `--fm-control-line` | `#61c6ef`, `#397f9f` |
| Linie wspólnej ramy | `--fm-line-strong`, `--fm-line-soft` | `#5cbde9`, `#245c7d` |
| Akcent | `--fm-accent` | `#34d7fb` |
| Tekst główny i pomocniczy | `--fm-text`, `--fm-muted` | `#f5faff`, `#c6d7e9` |
| Promień panelu i pola | `--fm-radius`, `--fm-radius-control` | `1.15rem`, `.7rem` |
| Odstęp sekcji | `--fm-space` | `1.25rem` |
| Światło panelu i obrys fokusu | `--fm-glow`, `--fm-focus` | cień z `dashboard.css`, `#d6faff` |

Nie używaj starej palety `--color-canvas`, `--color-surface`, `--color-accent` przy nowych widokach. Stare definicje pozostają w bazowym arkuszu dla zgodności z istniejącymi klasami, lecz widoki w `fm-theme` pobierają wartości `--fm-*`. Stosuj tokeny dla funkcji wizualnych; kolor sygnału i stan błędu mają osobne znaczenie.

## Typografia, rytm i stany

- Nagłówek ekranu: Manrope 800, `clamp(1.65rem, 5.3vw, 2.25rem)`, przy szerokości do 430 px `clamp(1.55rem, 7vw, 1.9rem)`; tekst pomocniczy około `.9rem`.
- Nagłówek panelu: Manrope 800, `clamp(1.16rem, 2.1vw, 1.38rem)`. Etykieta pola: `.86rem`, grubość 750. Liczby timerów mają cyfry tablicowe.
- Odstęp między panelami: `1.25rem`; w panelu `1rem`; padding panelu `clamp(1rem, 3.6vw, 1.4rem)`, przy wąskim ekranie `.95rem`. Nie zakładaj stałej liczby kolumn: nagłówek sekcji może zawijać metadane.
- Panel: linia `1.4px`, promień `1.15rem`, wspólny gradient i poświata. Pole: ciemne tło `#08283f`, linia `#397f9f`, promień `.7rem`.
- Główny przycisk: cyjanowe wypełnienie i ciemny tekst. Dodatkowy i ikonowy: granatowe wypełnienie, jasny tekst, cyjanowa linia przy wskazaniu. Wyłączony zachowuje istniejące `:disabled`; fokus klawiatury ma widoczny obrys.
- Wybrana opcja ma cyjanowe obramowanie i gradient; przełącznik ma wyraźną pozycję oraz etykietę. Komunikat błędu jest tekstowy i powiązany z polem (`aria-describedby`), nie opiera się wyłącznie na barwie.
- Kontrola kontrastu: na najjaśniejszym punkcie gradientu `#0c466a` tekst pomocniczy `#c6d7e9` ma 6,81:1, błąd `#ffb6bc` 6,03:1. Na `#041f36` tekst główny ma 15,94:1. Główny przycisk `#042232`/`#34d7fb` ma 9,58:1. Wartości policzone według WCAG dla wskazanych par kolorów, bez symulacji wszystkich stanów zdjęć i sygnałów.

## Wspólne elementy i ich użycie

| Element | Kod | Zasada |
| --- | --- | --- |
| Nagłówek ekranu, panel, pusty stan | `src/components/VisualSystem.tsx`: `ScreenHeading`, `SectionPanel`, `EmptyPanel` | Jeden `h1`, kolejno sekcje z unikalnym `id`; pusty stan z krótką wskazówką. |
| Timer, numer rundy, wynik | `VisualSystem.tsx`: `SessionTimer`, `RoundIndicator`, `ResultScreen` | Oddziel prezentację od silnika; zachowaj duży, czytelny licznik i dostępne etykiety. |
| Czas | `src/components/TimeField.tsx`, `format-clock.ts` | Wartość w sekundach, zakres jako `[min,max]`, walidacja minut i sekund. |
| Nawigacja, wybór, przełącznik, lista, dialog, błąd | `src/components/controls.tsx`: `BackLink`, `Choices`, `Toggle`, `SelectField`, `Modal`, `ErrorText` | Użyj istniejącego API; dla dialogu w nowej stylistyce przekaż `visualSystem`. |
| Suwak i dźwięk | `src/components/TrainingSoundFields.tsx` | Wspólne pole głośności z etykietą i akcją odsłuchu. |
| Przyciski | istniejące klasy `.primary-button`, `.secondary-button`, `.icon-button` w `src/styles.css` i wariant w `src/design-system.css` | Wybierz klasę według znaczenia akcji; nie twórz wariantu modułowego. |
| Historia, ranking, nagroda | `src/components/History.tsx`, `Rankings.tsx`, `RankingReward.tsx` | Wspólne widoki i dane różnych modułów; ich powierzchnie i typografia używają `fm-theme`, a barwy medali zachowują znaczenie. |
| Ikony i rama | `DashboardIcons.tsx`, `AppNavigation.tsx` | Korzystaj z istniejących zasobów i nawigacji. |

Wspólna stylistyka jest aktywowana klasą `fm-theme` na korzeniu aplikacji i osobno na dialogach renderowanych do `document.body`. `ModulePage` korzysta z `ScreenHeading` i ikon zgodnych z kartami Startu we wszystkich czterech modułach. Panele, przyciski, wybory, przełączniki, pola, suwaki, historia, ranking i ustawienia dzielą jeden zestaw reguł w `src/design-system.css`. Formularz i sesja Reakcji ruchowych pozostają wzorcem składania komponentów w `ModulePage.tsx`, `MovementFields.tsx`, `MovementPresets.tsx` i `MovementSession.tsx`.

W UI-03 sesje GO/NO-GO i Stop-Signal używają `fm-theme` na pełnoekranowym dialogu. Neutralny obszar odpowiedzi ma granatową powierzchnię, lecz zielony, czerwony i żółty bodziec zachowują pełne pole koloru. Sesja Schultego używa granatowych komórek i cyjanowego wyniku; błąd oraz barwy medali nadal są semantyczne. Samodzielny R06 ma lokalne odpowiedniki tokenów w `prototypes/r06/index.html`, bez importowania kodu aplikacji i bez zmian harmonogramu audio.

```tsx
<main className="config-page fm-theme">
  <ScreenHeading icon={<RunningFencerIcon />} title="Reakcje ruchowe" description="Praca nóg i broni" />
  <SectionPanel id="rounds-title" title="Rundy i przerwy">
    <TimeField label="Czas rundy" value={duration} range={[30, 600]} onChange={setDuration} />
  </SectionPanel>
  <button className="primary-button" type="submit">Rozpocznij</button>
</main>
```

Przykład ilustruje składanie komponentów; rzeczywiste wartości zakresu i szczegóły konfiguracji należy wziąć z modelu danego modułu. `id` nagłówka panelu musi być unikalne w dokumencie.

## Ekran treningu

Na aktywnym sygnale najważniejsze są bodziec i timer. Nie przykrywaj koloru funkcjonalnego gradientem panelu ani ilustracją. Zachowaj kontrast tekstu zależny od sygnału, wymiar licznika, pauzę i wznowienie. W przerwie, pauzie, oknie potwierdzenia i wynikach można użyć paneli, cyjanowych linii i wspólnej typografii. Nie zmieniaj semantyki barw, odliczania głosowego, obsługi widoczności karty, wake lock ani działania przycisku Wstecz podczas zmian wyglądu.

## Kolejny moduł

1. Sprawdź bieżącą lokalną aplikację i porównaj ją z zatwierdzoną stroną główną. Przeczytaj `AGENTS.md`, `STATUS.md`, ten dokument oraz raport UI-01.
2. Ponownie użyj tokenów i komponentów powyżej. Dodaj nowy komponent tylko wtedy, gdy istniejący nie oddaje potrzebnej funkcji; najpierw umieść wspólną prezentację w `src/components`.
3. Utrzymuj dostępne etykiety, fokus, stany disabled/selected/error, czytelność timera i brak poziomego przewijania od 320 px. Testuj 320, 390, 430 i 1440 px.
4. Zrób realne zrzuty przed i po, sprawdź regresję, offline, lint, testy i build. Nie przenoś stylu do innego modułu bez zakresu i zgody właściciela.

Dokumentacja powstania i materiał porównawczy: `audits/UI-02/RAPORT.md` i `audits/UI-02/POROWNANIE.md`.
