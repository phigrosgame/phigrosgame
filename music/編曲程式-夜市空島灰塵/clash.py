# notes a semitone apart that sound together for a while: python3 clash.py city beats_per_bar
import sys,importlib,collections
from score import *
m=importlib.import_module(sys.argv[1]); bpb=int(sys.argv[2]); N=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']; nm=lambda n:N[int(n)%12]+str(int(n)//12-1)
ev=[(t0,t0+d,n,v+t.gain/22,t.name) for t in m.S.T if t.inst.kind!='hit' for t0,n,d,v in t.notes if n is not None]; ev.sort()
bt=[m.ck(b) for b in range(m.BARS*bpb+1)]; import bisect; out=collections.OrderedDict()
for i,a in enumerate(ev):
    for b in ev[i+1:]:
        if b[0]>=a[1]: break
        iv=abs(a[2]-b[2]); ov=min(a[1],b[1])-b[0]
        if iv%12 in(1,11) and iv<26 and ov>.38 and a[4]!=b[4]:
            w=ov*(1.6 if iv==1 else 1.2 if iv==13 else .6 if iv==11 else .4)*min(a[3],b[3])
            if w>.12: bar=bisect.bisect_right(bt,b[0]+.03)-1; out.setdefault((bar//bpb,),[]).append((round(w,2),nm(a[2]),nm(b[2]),a[4],b[4],round(ov,1)))
for k,v in out.items():
    v.sort(reverse=True); print('bar',k[0],m.H[k[0]%len(m.H)],v[:3])
