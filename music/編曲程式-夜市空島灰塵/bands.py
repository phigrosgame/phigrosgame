# who fills a stretch of the spectrum: python3 bands.py n1 200 400
import sys,importlib
from score import *
m=importlib.import_module(sys.argv[1]); lo,hi=float(sys.argv[2]),float(sys.argv[3]); r=[]
for t in m.S.T:
    x=(t.L+t.R)/2; l=x.copy(); q=x.copy()
    if t.eq: eq(l,q,*t.eq)
    F=np.fft.rfft(l); fr=np.fft.rfftfreq(len(l),1/SR); P2=np.abs(F)**2; k=(fr>=lo)&(fr<hi); r.append((10*np.log10(P2[k].sum()+1e-9),10*np.log10(P2.sum()+1e-9),t.name))
top=max(a for a,_,_ in r)
for a,b,n in sorted(r,reverse=True)[:12]: print(f"{n:12} in band {a-top:6.1f}   share of itself {a-b:6.1f}")
