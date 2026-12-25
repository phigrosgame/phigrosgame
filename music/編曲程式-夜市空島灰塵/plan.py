# what the band is doing at every moment, for the page: bars with their chords, and the beats: python3 plan.py  -> plan.json
import json,importlib,sys,gc,eng
from eng import nn
def clean(p,R):  # no two notes a half step apart: they would rub when both still ring
    p=list(dict.fromkeys(x%12 for x in p))
    for x in list(p):
        if x in p and (x+1)%12 in p: p.remove((x+1)%12 if len(p)>3 and (x+1)%12==R%12 else x)
    return sorted(p)
def forget(m): sys.modules.pop(m.__name__,None); m.__dict__.clear(); eng._A.clear(); gc.collect()  # a piece holds a gigabyte of sound
T=lambda v: [nn(x) for x in v.split()] if isinstance(v,str) else [nn(x) if isinstance(x,str) else x for x in v]
out={}
m=importlib.import_module('city'); ck=m.ck; ch=[]
for i,h in enumerate(m.H):
    v=T(m.CH[h][1]); 
    if h=='A7s': v=[x for x in v if x%12 in (9,4,7)]+[nn('A3'),nn('E4')]
    ch.append([round(ck(i*3),2),clean(v,nn(m.CH[h][0]))])
out['city']={'div':2,'beat':[round(ck(b),3) for b in range(m.BARS*3+1)],'ch':ch}; forget(m)
m=importlib.import_module('night'); ck=m.ck
out['night']={'div':4,'beat':[round(ck(b),3) for b in range(m.BARS*4+1)],'ch':[[round(ck(i*4),2),clean(T(m.VO[h][1]),nn(m.VO[h][0]))] for i,h in enumerate(m.H)]}; forget(m)
m=importlib.import_module('dust'); ck=m.ck; ch=[]
for i,h in enumerate(m.H):
    R=nn(m.LH[h].split()[0]); ch.append([round(ck(i*4),2),clean(T(m.PAD[h]),R)])
    if i in m.HALF: ch.append([round(ck(i*4+2),2),clean(T(m.PAD[m.HALF[i]]),R)])
out['dust']={'div':4,'beat':[round(ck(b),3) for b in range(m.BARS*4+1)],'ch':ch}; forget(m)
for g,d in (('n1',4),('n2',4),('n3',2),('n4',4),('n5',4)): # the five market tunes; a bar with a comma has two chords
    m=importlib.import_module(g); ck=m.ck; ch=[]
    for i,h in enumerate(m.H):
        p=h.split(',')
        for k,c in enumerate(p): r=m.CH[c][0]; ch.append([round(ck(i*4+k*4/len(p)),2),clean(T(m.CH[c][-1]),nn(r) if isinstance(r,str) else r)])
    out[g]={'div':d,'beat':[round(ck(b),3) for b in range(m.BARS*4+1)],'ch':ch}; forget(m)
json.dump(out,open('plan.json','w'),separators=(',',':'))
N='C C# D Eb E F F# G Ab A Bb B'.split()
for g in out: print(g,len(out[g]['ch']),' '.join('-'.join(N[x] for x in c[1]) for c in out[g]['ch'][:24]))
