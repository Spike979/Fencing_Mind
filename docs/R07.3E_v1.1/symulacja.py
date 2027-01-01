"""R07.3E.2A • model na znormalizowanych krokach, Python 3.10+.
To nie jest parser fm.warmup/1. Użycie i granice opisuje START.md."""
from pathlib import Path
from collections import Counter
import json
d=json.loads(Path(__file__).with_name('dane.json').read_text(encoding='utf8'))
C,P,T,H=d['moves'],d['programs'],d['clock'],d['profiles']
ids=[i for i in C if C[i]['pick']]
budget=dict(zip(H,d['budget']))
hi,rep=Counter(),Counter()
for x in C.values():
 k=x['key'];hi[k]=max(hi[k],x['move']);rep[k]=max(rep[k],x['count'])
class Invalid(Exception):pass
def require(cond,code='D02'):
 if not cond: raise Invalid(code)
def nat(n,minimum=0):require(type(n)==int and minimum<=n<=9007199254740991)
def band(t,b):return 4 if t>max(2*b,b+120) else 3 if 2*t>max(3*b,2*b+120) else 0
def upper(t,a,b):return 4 if t>b else 3 if t>a else 0
def excess(t):return upper(t,2,4) or int(t>0)
def gapflag(t):return 4 if t<8 else 3 if t<16 else 0
def duration(t,b=None):
 if t>3600:return 5
 if t>2700 or (b and t>2*b):return 4
 return 3 if b and t*2>3*b else 0
def balance(m,f):return 3 if m>=300 and 4*min(f,m-f)<m else 0
def low(m,f,ref=None):
 if ref is not None:return 3 if m*3<ref else 1 if m*2<ref else 0
 return 3 if m<240 or f<100 else 1 if m<510 or f<145 else 0
def parse(item,armed):
 if isinstance(item,str):item={'id':item}
 require(type(item)==dict)
 i=item.get('id');require(isinstance(i,str))
 n=item.get('n',1);pause=item.get('pause',0);nat(n,1);nat(pause)
 if i=='own':
  src=item.get('source')
  if src is not None:
   require(src in C and C[src]['pick'])
   # Kopia o tej samej semantyce. Inny skrypt wymaga osobnego adaptera.
   for k in ('move','sec','lunges','count','weapon','acc','run','key','group','regions','dynamic','stops'):
    if k in item:require(item[k]==C[src][k])
   return parse(dict(item,id=src),armed)
  s=item.get('move')
  if s is None:raise Invalid('U01')
  nat(s,1);sec=item.get('sec',s);nat(sec,1);require(sec>=s)
  m=item.get('count',0);nat(m)
  require(m<=10*s,'U04')
  if item.get('singleSignals'):require(m<=s,'U04')
  a=item.get('fast');l=item.get('lunges')
  for f in (a,l):
   if f is not None:nat(f)
  dyn=item.get('dynamic');weapon=item.get('weapon')
  require(type(weapon)==bool,'U01')
  require(type(dyn)==bool or dyn is None)
  require(not ((a or l) and dyn is False))
  a=a or 0;l=l or 0;require(m>=a+l);require(a+l<=s,'U04')
  key=item.get('key');require(isinstance(key,str) and key.startswith('user.') and len(key)>5)
  group=item.get('group','?');rs=item.get('regions','');phase=item.get('phase',None)
  require(isinstance(group,str) and isinstance(rs,str) and set(rs)<=set('SKBTRD'))
  if phase is not None:nat(phase);require(phase<6)
  run=item.get('run',0);nat(run);require(run<=s)
  x=dict(key=key,sec=sec,move=s,phase=phase,regions=rs,group=group,run=run,aero=s if phase==0 else run,weapon=weapon,
     lunges=l,acc=int(a>0),fast=a,count=m,stops=l+a,dynamic=bool(dyn or a or l),windows=[[0,s,'ruch']],
     uncertain=dyn is None or bool(dyn and ('fast' not in item or 'lunges' not in item or (a+l>1 and not item.get('knownGaps')))))
 elif i in C:
  x=dict(C[i]);x['fast']=2*x['acc']
  if i=='N02':
   x['weapon']=item.get('armed',armed);require(type(x['weapon'])==bool,'U01')
   if x['weapon']:x['regions']+='D'
 elif i=='rest':
  sec=item.get('sec');nat(sec,1);x={'sec':sec};require(n==1)
 else:
  require(i in T and n==1);x={'sec':T[i]}
 require(x['sec']>0)
 return i,x,n,pause
def measure(seq,k):
 r={};m=Counter();groups=Counter();copies=Counter();moves=Counter();counts=Counter();unmatched=Counter()
 def flag(i,v):
  if v:r[i]=max(v,r.get(i,0))
 steps=[];total=0;incomplete=False
 for item in seq:
  try:i,x,n,pause=parse(item,H[k]['N02_z_bronią'])
  except Invalid as exc:
   if str(exc)!='U01':raise
   incomplete=True
   n=item.get('n',1);pause=item.get('pause',0)
   seconds=item.get('sec')
   if seconds is None:seconds=item.get('move')
   if seconds is None:seconds=T.get(item.get('id'),0)
   nat(seconds);nat(item.get('count',0))
   total+=seconds*n+pause
   require(total<=3600,'E01')
   continue
  total+=x['sec']*n+pause
  require(total<=3600,'E01')
  steps.append((i,x,n,pause))
 if incomplete:raise Invalid('U01')
 prev=None;between=0;cluster=0;gaps=[];seen=set();first=None;phase=-1;pre=[]
 for i,x,n,pause in steps:
  for _ in range(n):
   t=m['T'];m['T']+=x['sec']
   if i=='PRE':pre.append(t)
   if 'key' not in x:seen.add(i);continue
   key=x['key'];s=x['move'];copies[key]+=1;moves[key]+=s;counts[key]+=x['count']
   if i=='own':
    flag('U02',4 if x['uncertain'] else 1);unmatched[x['group']]+=x['count']
   if x['phase'] is None:m['unknown']+=s
   else:
    if x['phase']<phase:flag('K03',3)
    phase=max(phase,x['phase']);m['O' if x['phase']<3 else 'F']+=s
   m['M']+=s
   for region in set(x['regions']):m['Tu' if region=='T' else region]+=24 if i=='N03' and region in 'SKB' else s
   groups[x['group']]+=s
   for f in ('lunges','stops','run','aero','fast','acc'):m[f]+=x[f]
   if x['weapon'] and first is None:first=t
   deps=d['deps'].get(i,[])+([['W10']] if i in ('N02','own') and x['weapon'] else [])
   if any(not seen.intersection(opt) for opt in deps):flag('K04',5)
   if i in ('F04','F06','STOP','F03','PRO','F09') and not seen.intersection({'F02','TWO'}):flag('K05',3)
   seen.add(i)
   if x['dynamic']:
    if prev is not None:gaps.append(max(0,t+x['windows'][0][0]-prev-between))
    cluster=cluster+1 if prev is not None and gaps[-1]<30 else 1
    m['peak']=max(m['peak'],cluster);prev=t+x['windows'][-1][1];between=0
   else:between+=s
  m['T']+=pause
 if not copies:flag('D01',5)
 if (first is not None and (len(pre)!=1 or pre[0]>=first)) or (first is None and pre):flag('K02',5)
 for key,n in copies.items():
  flag('E02',upper(n,3,6))
  if n>1:flag('E03',1)
  for t,b in [(moves[key],hi[key]),(counts[key],rep[key])]:
   if b:
    flag('E02',upper(t,3*b,6*b))
    if t>b:flag('E03',1)
 for t in unmatched.values():flag('U04',upper(t,60,120))
 return m,groups,copies,gaps,r,seen,first
base={k:measure(P[k],k)[:2] for k in H}
def audit(seq,k='full_weapon',part=False,weapon=True,harder=False,tired=False,elapsed=None,cold=False,stop=False):
 try:m,g,u,gaps,r,seen,first=measure(seq,k)
 except Invalid as exc:
  code=str(exc);return dict(flags={code:5},save=code=='U01',start=False,grade='?' if code=='U01' else 'IV',level=5)
 ref,gr=base[k];profile=H[k]
 def flag(i,v):
  if v:r[i]=max(v,r.get(i,0))
 if first is not None and not weapon:flag('K01',5)
 if stop:flag('E12',5)
 if cold and k.startswith('re'):flag('K07',4)
 if tired:flag('E13',4)
 elif elapsed is not None and 0<=elapsed<=1800:flag('E13',1)
 flag('E04',max(upper(m['run'],360,480),upper(m['aero'],450,600)))
 flag('E05',max(excess(m['lunges']-profile['wzorzec_wypady']),excess(m['fast']-2),4 if m['acc']>=4 else 3 if m['acc']==3 else int(m['acc']==2)))
 if m['peak']>=3:flag('E06',4)
 for t in gaps:flag('E07',gapflag(t))
 flag('E08',duration(m['T'],None if part else budget[k]))
 for f in ['M','S','K','B','Tu','R','D']:flag('E09',band(m[f],ref[f]))
 for f,t in g.items():
  if f!='?':flag('E10',band(t,gr[f]))
 flag('E11',upper(m['stops']-ref['stops'],4,6))
 load=('E02','E03','E04','E05','E06','E07','E09','E10','E11','U04')
 if harder:flag('E07',4 if any(r.get(i,0)>=3 for i in load) else 3)
 missing=[] if part else [f for f in profile['kolejność'] if not seen.intersection(d['covers'][f]+profile['dodatkowo_zalicza'].get(f,[]))]
 if missing:flag('L01',2)
 if not part and not m['unknown']:
  reheat=k.startswith('re')
  if not reheat:
   if seen.intersection({'G04','G01'}) and not seen.intersection({'T2','T10','T15','G07'}):flag('L02',1)
   flag('L03',balance(m['M'],m['F']))
  if not missing:
   v=low(m['M'],m['F'],ref['M'] if reheat else None)
   flag('L04' if v==3 or reheat else 'L05',v)
 v=max([r.get(i,0) for i in load]+[4 if tired else 0])
 grade='III' if v>=3 else '?' if 'U02' in r else 'II' if v else 'I'
 level=max(r.values(),default=0)
 return dict(flags=dict(sorted(r.items())),t=m['T'],m=m,groups=g,keys=u,gaps=gaps,missing=missing,grade=grade,
   partial='U02' in r,save='D01' not in r,start=level<5,level=level)
def change(seq,items,rev=0,expected=0,consents=0,review=False,auto=False,k='full_weapon',target=None,part=True):
 # Adapter testowy. Licznik consents reprezentuje oddzielne świadome zgody na tej samej rewizji.
 if rev!=expected:return seq,'D04'
 a=audit(seq,k,part);out=seq+items;q=audit(out,k,part)
 if not q['save'] or not q['start']:return seq,'hold'
 need=sum(max(0,n-max(1,a.get('keys',{}).get(key,0))) for key,n in q['keys'].items())
 if auto and (need or q['partial']):return seq,'manual'
 if consents<need:return seq,'D05'
 if auto and not review and ((target is not None and q['t']>target) or q['level']>=3):return seq,'A02'
 if q['level']==4 and not review:return seq,'review'
 return out,'commit'
def proposal(seq,requested,k='full_weapon'):
 # Tylko warianty bez blokad, z poprawną kolejnością istniejących ruchów.
 out=list(seq)
 def ensure(i):
  if i in out:return
  for opts in d['deps'].get(i,[]):
   if not set(opts).intersection(out):ensure(next((x for x in H[k]['pierwszy_wybór'].values() if x in opts),opts[0]))
  out.append(i)
 for i in requested:ensure(i)
 out.sort(key=lambda i:C[i]['phase'] if i in C else 4.5)
 return out
