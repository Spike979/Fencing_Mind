import type { LanguageForm } from '../../language.ts'
import { customStep } from '../warmup-plan.ts'

export const invitation = 'Jeżeli masz możliwość rozegrania sparingu, możesz teraz zakończyć prowadzoną rozgrzewkę i przejść do walki treningowej. Jeżeli rozgrzewasz się samodzielnie, pozostań ze szpadą. Za chwilę wykonamy dodatkowe ćwiczenia przygotowujące do walki.'
export const farewell = 'Czas na sparing. Zdejmij słuchawki i przygotuj się do walki treningowej. Powodzenia!'
export const finishSolo = (form:LanguageForm) =>
  `Rozgrzewka zakończona. Jesteś ${form==='female'?'gotowa':'gotowy'} do walki. Skup się na swoim zadaniu i walcz akcja po akcji. Powodzenia, trzymam za Ciebie kciuki!`

export function soloTasks(short:boolean,form?:LanguageForm) {
  const tasks = [
    {name:'Zmiana dystansu', intro:'Zmiana dystansu. Stań w gardzie. Sprawdź wolne miejsce przed sobą i za sobą. Wyobraź sobie, że przeciwnik podchodzi. Cofnij się o mały krok, kierując sztych na jego przedramię. Teraz przeciwnik się cofa. Odzyskaj dystans krótkim krokiem w przód, bez wypadu. Wróć do gardy.'},
    {name:'Zmiana zamiaru', intro:'Zmiana zamiaru. Z gardy pokaż sztychem zagrożenie na dłoń. Wyobraź sobie, że przeciwnik szuka twojej klingi. Zamiast kończyć atak, omiń jego ostrze małym ruchem palców. Skieruj sztych pod jego przedramię, odejdź o krótki krok i wróć w gardzie na miejsce startu.'},
    {name:'Pierwsza akcja', intro:'Pierwsza akcja. Z gardy zrób pół kroku w przód i zagroź sztychem na dłoń. Wyobraź sobie, że przeciwnik cofa rękę i rusza w przód. Zrezygnuj z ataku na dłoń. Cofnij się o pół kroku, prostując rękę w kierunku tułowia przeciwnika. Wróć do gardy.'},
  ]
  if(form) tasks[0].intro=tasks[0].intro.replace('Stań w gardzie.', 'Stań w pozycji szermierczej.')
  if(form==='female'){
    tasks[0].intro=tasks[0].intro.replaceAll('przeciwnik','przeciwniczka').replace('jego przedramię','jej przedramię')
    tasks[1].intro=tasks[1].intro.replace('przeciwnik szuka','przeciwniczka szuka').replace('jego ostrze','jej ostrze').replace('jego przedramię','jej przedramię')
    tasks[2].intro=tasks[2].intro.replace('przeciwnik cofa','przeciwniczka cofa').replace('tułowia przeciwnika','tułowia przeciwniczki')
  }
  const dose=short?'Po sygnale wykonaj całość dwa razy w spokojnym tempie.':'Po sygnale wykonaj całość trzy razy w spokojnym tempie.'
  const end=22+(short?18:27)
  return tasks.flatMap((task,i)=>short && i===1?[]:[customStep({
    id:'user.solo'+i,nazwa:task.name,opis:task.intro,kategoria:'Szpada',wymagania:['szpada'],
    wypady:0,serie_szybkie:0,poziom:'umiarkowana',powtórzenia:dose,liczniki:[short?2:3],
    pochodzenie:'własne',bazowy_id:null,kontrola:'do sprawdzenia',skrypt_fabryczny:true,
    czas_s:end+3,okna:[{od_ms:22000,do_ms:end*1000,rola:'ruch'}],
    zdarzenia:[{typ:'mowa',od_ms:0,tekst:task.intro},{typ:'mowa',od_ms:16000,tekst:dose},
      {typ:'sygnał',od_ms:22000},{typ:'mowa',od_ms:end*1000,
        tekst:i===2?'Zakończ ćwiczenie. Rozluźnij barki i zrób spokojny wydech.':'Wróć do gardy.'}],
  })])
}
