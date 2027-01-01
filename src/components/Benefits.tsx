import { Info } from 'lucide-react'
import { useState } from 'react'
import { Modal } from './controls'
import './benefits.css'

const benefits = {
  'reakcje-ruchowe': {
    title: 'Reakcje ruchowe',
    summary: 'Ćwiczysz szybkie rozpoczęcie ruchu i koordynację po sygnale.',
    details: [
      ['Reakcja na sygnał', 'Rozpoznajesz kolor i zaczynasz przypisane mu ćwiczenie. W szpadzie możesz wykorzystać podobną koordynację przy zmianie kierunku kroku. Odczytywanie zamiarów rywala wymaga osobnej praktyki na planszy.'],
    ],
  },
  'go-no-go': {
    title: 'GO / NO-GO',
    summary: 'Rozróżniasz sygnały i decydujesz, kiedy zareagować, a kiedy się powstrzymać.',
    details: [
      ['Wybór reakcji', 'Na GO dotykasz ekranu, na NO-GO wstrzymujesz dotknięcie. Na planszy podobnej kontroli może wymagać czekanie na odsłonięcie rywala mimo jego zwodu.'],
    ],
  },
  'tablice-schultego': {
    title: 'Tablice Schultego',
    summary: 'Ćwiczysz koncentrację i sprawne wyszukiwanie kolejnych liczb wzrokiem.',
    details: [
      ['Przeszukiwanie wzrokowe', 'Ćwiczysz sprawne przeszukiwanie wzrokowe, utrzymywanie koncentracji i przenoszenie uwagi na kolejne elementy zadania. Trening może wspierać ogólne przygotowanie uwagi przed walką. Wynik na tablicy pokazuje jednak sprawność wykonania tego konkretnego ćwiczenia, a nie umiejętność obserwowania przeciwnika na planszy.'],
    ],
  },
  'stop-signal': {
    title: 'Stop-Signal',
    summary: 'Po sygnale do działania może pojawić się STOP. Ćwiczysz wycofanie reakcji, którą już przygotowujesz.',
    details: [
      ['Wariant ekranowy', 'Po GO przygotowujesz dotknięcie ekranu. Jeśli pojawi się STOP, spróbuj zatrzymać palec przed dotknięciem. W walce podobnej zmiany decyzji może wymagać rezygnacja z przygotowanej odpowiedzi.'],
      ['Wariant fizyczny', 'Po sygnale GO rozpoczynasz ustalony ruch. Jeżeli pojawi się STOP, powstrzymujesz reakcję lub bezpiecznie przerywasz rozpoczęty ruch. Ćwiczysz kontrolę impulsów ruchowych i zmianę decyzji po pojawieniu się nowej informacji. W szpadzie podobne umiejętności są potrzebne, gdy sytuacja zmienia się w trakcie przygotowywania akcji.'],
    ],
  },
  rozgrzewka: {
    title: 'Asystent rozgrzewki',
    summary: 'Przygotowujesz ciało i uwagę do walki lub ćwiczysz powrót do zadania po stracie trafienia.',
    details: [
      ['Asystent rozgrzewki', 'Stopniowo przechodzisz od rozgrzania i mobilizacji do pracy nóg. W planie ze szpadą łączysz też ruch ręki z krokiem. Przed walką możesz sprawdzić, czy swobodnie wykonujesz krok w przód i w tył.'],
      ['Mental przed walką', 'Porządkujesz myśli i wyobrażasz sobie początek walki. Wybierasz zadanie na pierwsze akcje. Na planszy możesz na przykład obserwować, jak rywal reaguje na Twój krok.'],
      ['Mental po stracie trafienia', 'Ćwiczysz spokojny powrót do walki po stracie trafienia. Robisz spokojny wydech, krótko analizujesz poprzednią akcję i wybierasz zadanie na kolejne starcie. Jeżeli nie potrafisz szybko ustalić przyczyny straty trafienia, nie analizujesz jej na siłę. Skupiasz się na kontroli dystansu, obserwacji i kolejnej decyzji.'],
    ],
  },
}

export function Benefits({ id, compact = false }: { id: keyof typeof benefits; compact?: boolean }) {
  const [open, setOpen] = useState(false)
  const { title, summary, details } = benefits[id]
  const label = 'Co daje Ci ten trening?'
  return <>
    <button type="button" className={compact ? 'benefit-icon' : 'secondary-button benefits-wide'}
      aria-label={compact ? label + ' ' + title : label} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Info aria-hidden="true" size={22} />{!compact && label}
    </button>
    {open && <Modal title={compact ? title : label} onClose={() => setOpen(false)}>
      {compact ? <p>{summary}</p> : details.map(([heading, body]) =>
        <section key={heading}><h3>{heading}</h3><p>{body}</p></section>)}
      <button type="button" className="secondary-button" onClick={() => setOpen(false)}>Zamknij</button>
    </Modal>}
  </>
}
