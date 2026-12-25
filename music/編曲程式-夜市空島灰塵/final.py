# play it, close the ring (the last echo falls into the first bar), finish it: python3 final.py city
import sys,importlib,subprocess
from score import *
if len(sys.argv)>2: # one process each: the same dice every time, and the memory comes back
    for g in sys.argv[1:]: subprocess.run([sys.executable,__file__,g],check=True)
    sys.exit()
for g in sys.argv[1:]:
    m=importlib.import_module(g); L,R=m.S.mix(**m.MIX); n=int(round(m.END*SR)); out=[]
    q=int(m.S.PRE*SR)
    for x in (L,R): y=x[q:q+n].copy(); t=x[q+n:]; y[:len(t)]+=t; y[-q:]+=x[:q]; out.append(y)
    p=int(4*SR); a=[np.concatenate([y[-p:],y,y[:p]]) for y in out]; l,r,red=master(a[0],a[1],**m.MAS); l,r=l[p:p+n],r[p:p+n]; x=np.stack([l,r],1); sf.write(g+'_loop.wav',x,SR,subtype='PCM_16'); sf.write(g+'.wav',x,SR,subtype='PCM_16')
    k=int(9*SR); f=np.concatenate([x,x[:k]*np.linspace(1,0,k)[:,None]**1.5]); s0=int(.03*SR); f[:s0]*=np.linspace(0,1,s0)[:,None]; sf.write(g+'_demo.wav',f,SR,subtype='PCM_16')
    print(g,'sec',round(n/SR,2),'lufs',round(lufs(l,r),1),'squeeze',round(red,1),'peak',round(float(abs(x).max()),2),'seam',round(float(abs(x[0]-x[-1]).max()),4))
