# is every line in tune, on time, and above the band? python3 check.py city
import sys,importlib
from score import *
m=importlib.import_module(sys.argv[1]); S=m.S
def melcheck(t):
    x=(t.L+t.R)/2; out=[]; late=[]
    ns=sorted(t.notes)
    for k,(t0,n,d,v) in enumerate(ns):
        if n is None or d<.28: continue
        same=[q for q in ns if abs(q[0]-t0)<.02]
        if len(same)>1: continue
        t0+=m.S.PRE; a=int((t0+min(.12,d*.4))*SR); w=int(min(d*.55,.35)*SR); s=x[a:a+w]
        if len(s)<2000: continue
        z=yin(s,SR,n); 
        if z: c=(z[0]-n)*100; out.append(c-1200*round(c/1200))
        seg=np.abs(x[max(0,int((t0-.08)*SR)):int((t0+min(d,.6))*SR)]); h=220; e=np.sqrt(np.convolve(seg**2,np.ones(h)/h,'same')); 
        pk=np.percentile(e,85); prev=ns[k-1][0]+ns[k-1][2]+m.S.PRE if k else -9
        if t0-prev>.05: late.append((int(np.argmax(e>pk*.5))/SR-.08)*1000)
    o=np.array(out or [0.]); return f"{t.name:9} notes {len(ns):4} cents med {np.median(o):5.1f}  p95 {np.percentile(np.abs(o),95):6.1f}  >30: {(abs(o)>30).sum():3}  late(ms) med {np.median(late) if late else 0:5.0f} max {max(late) if late else 0:5.0f}"
for t in S.T:
    if t.inst.kind=='sus' and t.notes: print(melcheck(t))
# loudness by stretch, dB, melody against the rest
W=int(SR*(m.END/20)); names=[t.name for t in S.T]; print('\nloudness every 1/20 of the piece'); 
for t in S.T:
    r=[]
    for i in range(20):
        e=float(np.mean(t.L[i*W:(i+1)*W]**2+t.R[i*W:(i+1)*W]**2)/2); r.append(f"{10*np.log10(e+1e-9):4.0f}" if e>1e-8 else '   .')
    print(f"{t.name:9}",' '.join(r))

import os
f=sys.argv[1]+'.wav'
if os.path.exists(f):
    x,_=sf.read(f); m=x.mean(1); n=1<<16; P2=np.zeros(n//2+1)
    for i in range(0,len(m)-n,n//2): P2+=np.abs(np.fft.rfft(m[i:i+n]*np.hanning(n)))**2
    fr=np.fft.rfftfreq(n,1/SR); b=[63,125,250,500,1000,2000,4000,8000,16000]; e=[10*np.log10(P2[(fr>=c/1.414)&(fr<c*1.414)].sum()) for c in b]; print('\noctaves vs 1k:',{c:round(v-e[4],1) for c,v in zip(b,e)},' (a finished record is about 63:+3 125:+5 250:+4 500:+3 2k:-4 4k:-8 8k:-13 16k:-22)')
    mid=x.mean(1); side=(x[:,0]-x[:,1])/2; print('width (side/mid dB):',round(10*np.log10((side**2).mean()/(mid**2).mean()),1))
