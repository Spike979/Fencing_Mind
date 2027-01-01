"""Kontrola danych pakietu R07B. Python 3.9+. Nie uruchamia aplikacji ani syntezatora."""
from pathlib import Path
from collections import Counter
import csv, json, hashlib, itertools
root=Path(__file__).resolve().parents[1]
def read(n):return (root/n).read_text(encoding="utf-8-sig")
def obj(n):return json.loads(read(n))
def rows(n):return list(csv.DictReader(read(n).splitlines(),delimiter=';'))
def check(c,msg):
 if not c:raise ValueError(msg)
S="Zrodla/Scenariusze_v1.4.json"
src=obj(S)
z=obj("Dane/R07B.json")
check(hashlib.sha256((root/S).read_bytes()).hexdigest()==z['sha256_źródła'],'SHA-256 źródła')
b=z['bloki']
p=z['programy']
check(b==src['bloki'] and len(b)==67 and set(b)==set(z['indeks']),'bloki')
check(Counter(x['rodzaj']for x in z['indeks'].values())=={'ruch':48,'mental':11,'organizacja':8},'kategorie')
check(len(rows('Dane/Bloki.csv'))==len(b),'CSV bloków')
check(not set(b)&set(z['wycofane']+z['poza_audio']),'wykluczenia')
for k,x in b.items():
 ev=x['zdarzenia']
 a=[e['od_s']for e in ev]
 check(a[0]==0 and a==sorted(set(a)) and a[-1]<x['czas_s'],k)
 check(all((e['typ']=='mowa' and e['tekst'].strip())or(e['typ']=='sygnał' and 'tekst' not in e)for e in ev),k)
 if 'odpowiedź_w_myślach'in x:
  w=x['odpowiedź_w_myślach']
  check(0<=w['od_s']==w['do_s']-5 and w['do_s']<=x['czas_s']and not any(w['od_s']<=t<w['do_s']for t in a),'okno '+k)
 for lo,hi in z['indeks'][k]['chronione_odcinki_ruchu_s']:
  check(0<=lo<hi<=x['czas_s'] and lo in z['indeks'][k]['planowane_starty_sygnału_s'],k)
check(Counter(e['typ']for v in b.values()for e in v['zdarzenia'])=={'mowa':223,'sygnał':94},'zdarzenia')
expected={'full_weapon':(1780,6),'short_weapon':(1275,6),'re5':(300,0),'re10':(600,2),'re15':(900,2),'mind':(180,0),'reset':(100,0)}
check(set(p)==set(expected)==set(src['programy']),'programy')
use=set()
events=[]
axis=rows("Dane/Os_solo.csv")
check(len(axis)==566,'liczba wierszy osi')
slots=[]
for k,v in p.items():
 orig=src['programy'][k]
 check(all(v[m]==o for m,o in orig.items() if m!='kroki') and len(v['kroki'])==len(orig['kroki']),k)
 keys=[]
 t=0
 for a,s in zip(orig['kroki'],v['kroki']):
  bid=s['id']
  block=b[bid]
  check(s['wystąpienie']not in use and all(a[q]==s[q]for q in a),bid)
  check(t==s['od_s'] and s['czas_s']==block['czas_s'] and s['nazwa']==block['nazwa'], bid)
  for g in z['kreator']['zależności_wszystkie_po_jednym_z'].get(bid,[]):
   check(any(prev in keys for prev in g), (bid,g))
  keys.append(bid)
  use.add(s['wystąpienie'])
  for e in block['zdarzenia']:
   events.append((k,s['wystąpienie'],bid,t+e['od_s'],e['typ'],e.get('tekst',''),e.get('myśl','')))
   if 'myśl'in e:slots.append((t+e['od_s'],e['myśl'],e['tekst']))
  t+=block['czas_s']
  check(t==s['do_s'],bid)
 check((t,sum(b[q]['obciążenie_wypadami']for q in keys))==expected[k] and t==v['czas_s'] and keys.count('F08')<=1,k)
 if v['szpada']:
  check(keys[-5:]==['WYB_B','K01','P04','K03','END'] and keys[keys.index('PRE')+1]=='W10' and v['kroki'][-5]['do_s']==v['wariant_sparing']['koniec_audio_s'],k)
  check(v['kroki'][keys.index('PRE')]['od_s']==(1245 if k=='full_weapon' else 840),k)
 else:check('PRE' not in keys and not any(o['ze_szpadą'] for o in v['kroki']),k)
 check(all(q['ze_szpadą']==(v['szpada']and q['id']in ['W10','W11','W12','W13','N01','N02']) for q in v['kroki']),k)
 tail=[r for r in axis if r['program']==k and r['wystąpienie']==k+'.fin']
 check([r['typ']for r in tail]==['odliczanie','pauza','zamknięcie','wygaszenie']and tail[0]['do_wymówienia']==z['finał']['odliczanie']and int(tail[0]['plan_s'])==t and tail[2]['do_wymówienia']==z['finał']['zdanie'][v['rodzaj']],k)
check(events==[(q['program'],q['wystąpienie'],q['blok'],int(q['plan_s']),q['typ'],q['do_wymówienia'],q['rola'])for q in axis if q['typ'] in ('mowa','sygnał')],'oś solo')
check(len(use)==111 and len(events)==530,'sumy')
check(set(b)-set(q[2]for q in events)==set(z['dodatkowe_solo']) and len(z['dodatkowe_solo'])==9,'dodatkowe')
print('OK • 67 bloków / 7 programów / 111 kroków / 530 zdarzeń / 7 finałów')
m=z['mental']
check(len(m['biblioteka'])==18 and len(set(t['sytuacja']for t in m['biblioteka'].values()))==7,'18/7')
check([(i,t)for i,t,_ in slots]==[(25,'presja'),(55,'walka'),(115,'prowadzenie'),(150,'walka')],'role')
for i,r,t in slots:check(t==m['stałe'][r]['tekst'],r)
for x,y in [(m['stałe'],src['wybór_myśli']['domyślny_zestaw']),(m['biblioteka'],src['myśli'])]:
 check(set(x)==set(y),'id myśli')
 for k,v in x.items():
  check(all(v[f]==val for f,val in y[k].items())and all(v[f].strip()for f in ['nazwa','kiedy_stosować','co_ci_to_daje']),k)
check(len(rows('Dane/Mysli.csv'))==21 and z['lekcja']==src['nauka_rutyny'],'karty')
pair=z['sparing']
rs=rows('Dane/Sparingi.csv')
check(len(pair)==10 and len(rs)==20 and len(set((e['program'],e['sparing'])for e in rs))==20,'sparing')
for r in rs:
 v=pair[r['sparing']]
 a=src['sparing'][r['sparing']]
 check(all(v[k]==a[k]for k in a)and not v['audio_w_walce']and v['czas_z_zejściem_s']==v['maks_walka_s']+v['min_zejście_s'],'warunki')
 check(int(r['plan_z_rezerwą_s'])==p[r['program']]['wariant_sparing']['koniec_audio_s']+v['czas_z_zejściem_s']+20 and v['wymiana_zdania_w_WYB_B']==r['zdanie_w_WYB_B_od_9_s'],'budżet')
check(pair['B10']['wymiana_zdania_w_WYB_B']==b['WYB_B']['zdarzenia'][1]['tekst'],'B10')
print('OK • 3 role / 18 kart / 7 sytuacji / 20 przebiegów z przekazaniem do sparingu')
vec=obj('Testy/Wektory.json')
for x in vec['finał']:
 check(x['oczekiwany_koniec_ms']==sum(x[i+'_ms']for i in ('baza','odliczanie','pauza','zdanie','wygaszenie')),'długość finału')
 check(x['pauza_ms']==z['finał']['proponowana_przerwa_ms'] and x['wygaszenie_ms']==(z['finał']['proponowane_wygaszenie_ms']if x['muzyka']else 0),'parametry')
for a in vec['montaż']:
 check(a['koniec_ms']==a['mowa_ms']+30000 if a['blok']=='PRE' else a['do_ms']==a['koniec_mowy_ms']+5000,'okno')
for a in vec['alokacja']:
 lo,hi,pref,total=[a[k]for k in ['min_s','max_s','prefer_s','cel_s']]
 options=[v for v in itertools.product(*(range(u,w+1,5)for u,w in zip(lo,hi)))if sum(v)==total]
 if options:answer=list(min(options,key=lambda row:(sum((u-w)**2 for u,w in zip(row,pref)),tuple(-q for q in row))))
 elif sum(lo)>total:answer='brakuje %d s'%(sum(lo)-total)
 else:answer='rezerwa %d s'%(total-sum(hi))
 check(answer==a['oczekiwane'],a)
check(len(set(tuple(x['role']) for x in vec['warianty_mentalne']))==11,'warianty ról')
for a in vec['warianty_mentalne']:
 roles=a['role']
 check('walka'in roles and len(roles)==len(set(roles)) and a['wypowiedzi']==roles+['walka'],'role')
 check(a['czas_bazowy_s']==sum(b[i]['czas_s']for i in ['P01','P04','P05']+[m['bloki_przenoszone'][k] for k in roles]),'czas mentalu')
cases=rows('Testy/Odbior.csv')
check(len(cases)==len({r['test'] for r in cases})==39,'testy')
for k in {r['etap'] for r in cases}:
 subset=[r for r in cases if r['etap']==k]
 prompt=read('Prompty/'+k+'.txt')
 check(all(t in prompt for t in (k,'Model zalecany','Rozumowanie','Wątek','Cel','Zakres','Ograniczenia','Odbiór','Raport',subset[0]['test'],subset[-1]['test'])),k)
print('OK • wektory kontrolne, 5 promptów, 39 testów do późniejszego odbioru')
t=z['audio']
check((t['silnik'],t['głos'],t['backend'],t['kwantyzacja'],t['ode'],t['metoda'])==('Matcha-TTS Edge v2','male_voxcpm_2','WASM','INT8',2,'B'),'technologia')
check(z['komunikaty_systemowe']==src['komunikaty_systemowe'],'system')
check(z['finał']['zdanie']=={'rozgrzewka':'Rozgrzewka zakończona.','dogrzewanie':'Dogrzewanie zakończone.','mental':'Trening mentalny zakończony.'}and z['finał']['poza_czasem_bazowym']and z['finał']['dopisz_raz'],'koniec')
check(m['kolejność_domyślna']==['presja','walka','prowadzenie']and m['powtórka']==m['główna']=='walka'and not m['losuj']and not m['mów_opisy'],'domyślne')
check([x['id']for x in src['hierarchia_dla_Ali']['pozycje']]==list(m['biblioteka']),'kolejność')
for a in rows('Dane/Mysli.csv'):
 q={**m['stałe'],**m['biblioteka']}[a['id']]
 check((q['nazwa'],q.get('tekst',q.get('zdanie')),q['kiedy_stosować'],q['co_ci_to_daje'])==(a['nazwa'],a['treść'],a['kiedy'],a['korzyść']),'widok myśli')
for q in rows('Dane/Bloki.csv'):
 key=q['blok']
 u=z['indeks'][key]
 g=b[key]
 check((q['nazwa'],int(q['czas_s']),q['zasada'],q['cel'],q['dawka'],q['warunki'])==(g['nazwa'],g['czas_s'],g['zasada'],u['cel_na_ekran'],u['dawka_na_ekran'],u['warunek']),key)
 check(u['cel_na_ekran'].strip()and all(a in b for a in u['alternatywy_czasu']),key)
windows=[]
for k,v in p.items():
 for st in v['kroki']:
  q=b[st['id']]
  if st['id']=='PRE':windows.append((st['wystąpienie'],st['od_s']+5))
  if 'odpowiedź_w_myślach'in q:windows.append((st['wystąpienie'],st['od_s']+q['odpowiedź_w_myślach']['od_s']))
check(len(windows)==8 and windows==[(q['wystąpienie'],int(q['plan_s']))for q in axis if q['typ']=='okno'],'8 okien')
check(set(q['próba']for q in rows('Testy/Protokol_R09.csv'))=={v['test']for v in cases if v['etap']=='R09'},'protokół')
print('OK • technologia w opisie, słownik zakończeń, treści widoków, 8 okien i protokół')

try:import jsonschema
except ImportError:print('POMINIĘTO • opcjonalna walidacja schematu (brak jsonschema)')
else:
 schema=obj('Dane/Kopia.schema.json')
 j=jsonschema.Draft202012Validator
 j.check_schema(schema)
 target=j(schema)
 sample=obj('Testy/Kopia_przyklad.json')
 target.validate(sample)
 sample['ustawienia']['aktywne']=['presja']
 check(not target.is_valid(sample),'brak głównej')
 print('OK • przykładowa kopia i odrzucenie braku roli głównej')
print('Kontrole dotyczą plików. Nie zastępują testów integracji ani odsłuchu.')
