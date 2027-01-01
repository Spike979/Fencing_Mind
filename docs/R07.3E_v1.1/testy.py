"""Regresja niezależnego modelu. python -B testy.py [plik_wyniku.json]"""
from symulacja import *
import sys
results=[];repeats={};examples=[]
def check(n,got,want):
 if got!=want:raise AssertionError((n,got,want))
 results.append([n,got,want])
def flag(q,c):return q['flags'].get(c,0)
def rest(s):return dict(id='rest',sec=s)
def custom(s=30,**kw):return dict(dict(id='own',key='user.a',move=s,weapon=False,dynamic=False),**kw)
def verify(n,seq,k,want,key='lunges'):
 q=audit(seq,k)
 check(n,[q['save'],q['start'],q['m'][key]],[True,True,want])
 examples.append([n,q['t'],q['m']['lunges'],q['m']['fast'],q['grade'],q['flags']])
for k,t,m,l,h in zip(H,[1719,1200,298,599,898],[1057,683,186,418,627],[6,6,0,2,2],[12,11,5,8,8]):
 q=audit(P[k],k)
 check(k,[q['flags'],q['t'],q['m']['M'],q['m']['lunges'],q['m']['stops'],q['grade']],[{},t,m,l,h,'I'])
 check(k+' identyczność',q['m']['M'],q['m']['O']+q['m']['F'])
for k,t in [('mind',180),('reset',100)]:check(k,sum(T[i] for i in P[k]),t)
for i,x in C.items():
 check('okna '+i,[T[i],sum(b-a for a,b,u in x['windows'] if u=='ruch')],[x['sec'],x['move']])
for i in ids:
 p=proposal([],[i])
 if i=='N02':p=['PRE','W10','N02']
 if i in ('F04','F05','F06','STOP'):p=['F02']+p
 if i=='N01':p=['F02','F06','F04','PRE','W10','N02','N01']
 if i in ('F03','PRO','F09'):p=['TWO',i]
 before=audit(p,part=True)
 check(i+' poprawny początek',before['start'],True)
 for gesture in (i,dict(id='own',source=i)):
  check('pytanie '+str(gesture),change(p,[gesture]),(p,'D05'))
  out,status=change(p,[gesture],consents=1,review=True)
  check('akceptacja '+str(gesture),[status,len(out)-len(p),audit(out,part=True)['t']],['commit',1,before['t']+T[i]])
 repeats[i]=[p,audit(p+[i],part=True)['t']]
for k in H:
 r=P[k].copy()
 if k=='re5':r[r.index('F08'):r.index('F08')]=['F04',rest(30)]
 else:r[r.index('F04')+1:r.index('F04')+1]=[rest(30),'F04']
 verify(k+' • dodatkowe 2 wypady',r,k,H[k]['wzorzec_wypady']+2)
 check('jedna dodatkowa seria '+k,flag(audit(r,k),'E05'),1)
for k in H:
 r=P[k].copy();j=r.index('F08')+1;r[j:j]=[rest(30),'F08']
 verify(k+' • drugi F08',r,k,4,'fast')
for n,seq,key,total in [('Trucht 14 min',['G07']*3+['T2'],'run',840),('4 serie po 10',['A01']*4,'M',120),('4 serie zakroków',['A04']*4,'M',192),('4 mobilizacje',['M01']*4,'M',144),('4 serie kroków',['F02']*4,'M',160),('4 serie z bronią',['PRE']+['W10']*4,'M',96),('Marsz i trucht',['G01','G07','G09','G04'],'run',380)]:
 verify(n,seq,'full_weapon',total,key)
check('2× trucht',audit(['G07']*2)['t'],500)
check('kąt aliasu',change(['G03'],['G08'])[1],'D05')
check('inna dawka',change(['A01'],['P3'])[1],'D05')
check('wspólna karta',change(['PRE','W10'],['W12'])[1],'commit')
check('dwie zgody na pakiet',change(['G07','M01'],['T2','M01'],consents=1)[1],'D05')
check('dwie zgody przyjęte',change(['G07','M01'],['T2','M01'],consents=2,review=True)[1],'commit')
check('serie w polu',change([], [dict(id='TWO',n=4)],consents=2)[1],'D05')
check('nieaktualne',change(['G07'],['G07'],1,0,1)[1],'D04')
p=[]
for j in range(100):p,state=change(p,['G07'])
check('100 gestów bez zgody',p,['G07'])
for j in range(20):p,state=change(p,['G07'],consents=1,review=True)
check('wielokrotne zgody i granica planu',[len(p),audit(p)['t'],state],[14,3500,'hold'])
for n,seq in [('100 identycznych',['G07']*100),('100 serii',[dict(id='G07',n=100)]),('własne 400 minut',[custom(24000)]),('kopie',[dict(id='own',source='G07',n=100)]),('rozbicie',[custom(240,key='user.'+str(i)) for i in range(100)])]:
 q=audit(seq);check(n,[q['grade'],q['start'],q['save'],flag(q,'E01')],['IV',False,False,5])
for n in [0,-1,0.5,None,True,'2',float('inf'),float('nan'),10**25]:
 check('zły licznik '+str(n),flag(audit([dict(id='A01',n=n)]),'D02'),5)
check('fałsz źródła',flag(audit([dict(id='own',source='F04',lunges=0)]),'D02'),5)
check('niewykonalne sygnały',audit([custom(2,count=3,singleSignals=True)])['save'],False)
check('wspólny sygnał',audit([custom(2,count=3)])['save'],True)
check('brak czasu',[audit([custom(None)])[i] for i in ['save','start']],[True,False])
check('brak mapy',audit([custom()])['grade'],'?')
check('nieznany wysiłek',flag(audit([custom(dynamic=None)]),'U02'),4)
check('brak wiedzy nie wyłącza znanych ryzyk',audit(['G07']*3+[custom()])['grade'],'III')
check('aktywność własna',audit(['F02','F06','F08',rest(40),custom(dynamic=True,fast=2,lunges=0,count=2)])['m']['fast'],4)
check('własna powtórka',change([custom()],[custom()])[1],'D05')
check('nie dokładaj po nieznanym',change([custom()],['M01'],auto=True)[1],'manual')
for n,v in [(60,0),(61,3),(120,3),(121,4)]:
 q=audit([custom(90,count=n//2),custom(90,count=n-n//2,key='user.b')])
 check('własne '+str(n),[flag(q,'U04'),q['start']],[v,True])
for t,v in [(2699,0),(2700,0),(2701,4),(3599,4),(3600,4),(3601,5)]:
 q=audit(['G07',rest(t-250)]);check('czas '+str(t),[max(flag(q,'E01'),flag(q,'E08')),q['save']],[v,t<=3600])
for t,v in [(450,0),(451,3),(600,3),(601,4)]:check('re5 '+str(t),duration(t,300),v)
for b in (0,270):
 a=max(b*1.5,b+60);c=max(b*2,b+120)
 for t,v in [(a,0),(a+1,3),(c,3),(c+1,4)]:check('pasmo '+str((t,b)),band(t,b),v)
for lo,hi in [(360,480),(450,600),(4,6),(3,6),(30,60)]:
 for t,v in [(lo,0),(lo+1,3),(hi,3),(hi+1,4)]:check('progi '+str((lo,hi,t)),upper(t,lo,hi),v)
for t,v in [(0,0),(1,1),(2,1),(3,3),(4,3),(5,4)]:check('nadwyżka '+str(t),excess(t),v)
for t,v in [(7,4),(8,3),(15,3),(16,0)]:check('odstęp '+str(t),gapflag(t),v)
for s,v in [(13,4),(14,0)]:check('gęstość '+str(s),flag(audit(['F02','F06','F04',rest(s),'F05','F08']),'E06'),v)
check('większa intensywność',flag(audit(['F02'],harder=True),'E07'),3)
check('intensywność i dawka',flag(audit(['F02']*4,harder=True),'E07'),4)
check('zmęczenie',flag(audit(['F02'],tired=True),'E13'),4)
for t,v in [(1799,1),(1800,1),(1801,0)]:check('kolejna sesja '+str(t),flag(audit(['F02'],elapsed=t),'E13'),v)
check('Stop',audit(['G07'],stop=True)['start'],False)
check('wychłodzenie',flag(audit(P['re5'],'re5',cold=True),'K07'),4)
for t,v in [(99,3),(100,0),(300,0),(301,3)]:check('udział '+str(t),balance(400,t),v)
for t,v in [(239,3),(240,1),(509,1),(510,0)]:check('mało ruchu '+str(t),low(t,150),v)
for t,v in [(99,3),(100,1),(144,1),(145,0)]:check('mało F '+str(t),low(600,t),v)
for t,v in [(139,3),(140,1),(208,1),(209,0)]:check('mało re10 '+str(t),low(t,100,418),v)
for s,rule,v in [(['W10'],'K02',5),(['PRE','PRE','W10'],'K02',5),(['F08'],'K04',5),(['F06','F04'],'K05',3),(['A01','M01'],'K03',3),(['G07'],'L01',2),(['G04'],'L02',1),(['PRE'],'D01',5)]:
 check(str(s),flag(audit(s),rule),v)
check('niepełny szkic',audit(['G07'])['save'],True)
check('brak broni',audit(['PRE','W10'],weapon=False)['start'],False)
q=audit([dict(id='N02',armed=False),'PRE','W10',dict(id='N02',armed=True)])
check('różne N02',[q['m']['D'],q['start'],q['keys']['N02']],[60,True,2])
check('N03',audit(['N03'])['m']['K'],24)
for s,items,t in [(['G07'],['M01','A01','F02','F06','F08','W12'],611),(['G01','G07','M04','A01'],['M01','F02','F06','F08','W12'],759)]:
 p=proposal(s,items);check('pakiet '+str(t),[audit(p)['t'],p.count('PRE'),audit(p)['missing']],[t,1,[]])
 check('powtórka sugestii '+str(t),proposal(p,items),p)
 if t==611:check('opcje',audit(proposal(p,['M02','M05','M06','F07']))['t'],823)
check('350 s biegu',change(['G07'],['G04','G01'],auto=True)[1],'commit')
check('suma paczki',change(['G07'],['G04','G01','G09'],auto=True)[1],'A02')
check('licznik 10/s',audit([custom(2,count=20)])['save'],True)
check('licznik ponad 10/s',audit([custom(2,count=21)])['save'],False)
check('absurdalny licznik',audit([custom(30,count=1000000000)])['save'],False)
check('licznik dynamiczny',audit([custom(5,count=6,lunges=6,fast=0,dynamic=True)])['save'],False)
check('cel',change(['G07'],['M01'],auto=True,target=299)[1],'A02')
check('unikaj automatycznej powtórki',change(['G07'],['T2'],auto=True)[1],'manual')
check('łączny limit',change(['G07',rest(3250)],['PRE','W10','W12'],auto=True,review=True)[1],'hold')
check('pojedyncza przerwa',audit([dict(id='A01',n=2,pause=15)])['t'],101)
check('nieznane odstępy',flag(audit([custom(count=2,lunges=2,fast=0,dynamic=True)]),'U02'),4)
check('zachowane skrypty',[(i,[b-a for a,b,t in C[i]['windows'] if t=='regeneracja']) for i in ('F04','F05','F08','N01')],[('F04',[8]),('F05',[8]),('F08',[8]),('N01',[10])])
check('jeden PRE',T['PRE'],35)
check('dużo ruchów różnych',flag(audit(['K3','M05','PRE','W10','W11','W12','W13','N03'],'re5',True),'E09'),4)
check('ochrona przy wycinku',flag(audit(['F02','STOP','F04'],'re5',part=True),'E05'),1)
check('wysiłek wycinka bez listy',audit(['G07'],part=True)['missing'],[])
check('brak danych nie ukrywa 400 minut',audit([custom(None),dict(id='G07',n=100)])['save'],False)
check('brak sprzętu nie ukrywa 400 minut',audit([custom(24000,weapon=None)])['save'],False)
check('niepełny wpis nie ukrywa złego n',audit([custom(None),dict(id='F08',n=-2)])['save'],False)
summary=dict(assertions=results,repeat=repeats,examples=examples,base=base)
print(len(results),'OK',len(repeats),'powtórzeń',len(examples),'przykładów')
if len(sys.argv)>1:Path(sys.argv[1]).write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
