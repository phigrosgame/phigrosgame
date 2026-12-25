# clicks: sudden jumps that do not belong to the beginning of a note: python3 jumps.py n1 n2
import sys,importlib,numpy as np
from eng2 import *
for g in sys.argv[1:]:
    m=importlib.import_module(g); out=[]
    for t in m.S.T:
        x=(t.L+t.R)/2; p=np.abs(x).max(); 
        if p<1e-5: continue
        d=np.abs(np.diff(x)); k=np.convolve(d,np.ones(400)/400,'same'); w=np.where(d>np.maximum(k*14,p*.12))[0]
        # does it sit at the beginning of a note, or at an end?
        st=np.array(sorted((a[0]+m.S.PRE)*SR for a in t.notes)) if t.notes else np.array([0]); c=0; e=[]
        for q in w:
            i=np.searchsorted(st,q+300); near=q-st[i-1] if i else 9e9
            if near>2600: c+=1; e.append(round(q/SR-m.S.PRE,2))
        if len(w): out.append((t.name,len(w),'not at a note start:',c,e[:6]))
    print(g,out)
