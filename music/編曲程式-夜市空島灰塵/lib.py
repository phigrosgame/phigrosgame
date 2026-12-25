import numpy as np, soundfile as sf, ctypes, os, re, json, glob, sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; SR=44100; I=os.environ.get('RECORDINGS',HERE+'recordings').rstrip('/')+'/'; V=I+'VCSL/'; O=I+'VSCO-2-CE/'
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nn(s):
    m=re.match(r'^([A-Ga-g])([#b]?)(-?\d)$',s); return N[m[1].upper()]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
C=ctypes.CDLL(HERE+'core.so'); fp=ctypes.POINTER(ctypes.c_float)
P=lambda a:a.ctypes.data_as(fp)
C.voice.argtypes=[fp,ctypes.c_long,ctypes.c_int,ctypes.c_double,ctypes.c_double,fp,fp]+[ctypes.c_long]*5+[ctypes.c_float]*3+[fp,ctypes.c_long]
C.biq.argtypes=[fp,ctypes.c_long]+[ctypes.c_double]*5
C.comp.argtypes=[fp,fp,ctypes.c_long]+[ctypes.c_double]*6; C.comp.restype=ctypes.c_double
C.limit.argtypes=[fp,fp,ctypes.c_long,ctypes.c_double]
VEL={'pp':0,'p':1,'soft':1,'mp':2,'mf':3,'med':3,'medium':3,'m':3,'f':4,'loud':4,'ff':5,'fff':6}
def parse(f):
    b=os.path.basename(f).rsplit('.',1)[0].replace(' ',''); note=None; vel=0; rr=0
    for t in re.split(r'[_\s]',b):
        if note is None and re.match(r'^[A-Ga-g][#b]?-?\d$',t): note=nn(t); continue
        m=re.match(r'^v[l]?(\d)$',t)
        if m: vel=int(m[1]); continue
        m=re.match(r'^dyn(\d)$',t)
        if m: vel=int(m[1]); continue
        m=re.match(r'^(pp|p|mp|mf|f|ff|fff|soft|med|medium|loud)(\d?)$',t)
        if m: vel=VEL[m[1]]; rr=int(m[2] or 0); continue
        m=re.match(r'^([pmf])([abcd])$',t)
        if m: vel={'p':1,'m':3,'f':4}[m[1]]; rr='abcd'.index(m[2]); continue
        m=re.match(r'^(?:rr|RR)?(\d+)$',t)
        if m: rr=int(m[1])
    return note,vel,rr
def yin(x,sr,g):
    # fundamental near midi g (octave unsure): cumulative mean normalised difference
    f=440*2**((g-69)/12); W=int(min(len(x)//2,sr*0.09 if f>120 else sr*0.16)); 
    if W<200: return None
    mx=min(W-2,int(sr/(f/2.3))); mn=max(2,int(sr/(f*2.3)))
    a=x[:2*W].astype(np.float64); a=a-a.mean(); n=1<<int(np.ceil(np.log2(3*W))); A=np.fft.rfft(a[:W],n); B=np.fft.rfft(a,n); r=np.fft.irfft(np.conj(A)*B,n)[:mx+2]
    e=np.concatenate([[0],np.cumsum(a*a)]); E0=e[W]; Et=e[W:W+mx+2]-e[:mx+2]; d=E0+Et-2*r; cm=np.cumsum(d[1:]); dn=np.ones(mx+2); dn[1:]=d[1:]*np.arange(1,mx+2)/np.maximum(cm,1e-12)
    s=dn[mn:mx+1]; m=s.min(); th=max(0.12,m*1.6+0.02); k=mn+int(np.argmax(s<th))
    while k<mx and dn[k+1]<dn[k]: k+=1
    y0,y1,y2=dn[k-1],dn[k],dn[k+1]; de=y0-2*y1+y2; t=k+(0.5*(y0-y2)/de if abs(de)>1e-12 else 0); return 69+12*np.log2(sr/t/440), float(dn[k])
CACHE=HERE+'cat.json'; CAT=json.load(open(CACHE)) if os.path.exists(CACHE) else {}
def info(f,guess=None,pitched=True):
    k=f+('' if pitched else '|n')
    if k in CAT: return CAT[k]
    x,sr=sf.read(f,dtype='float32',always_2d=True); m=x.mean(1); h=max(1,int(sr*0.004)); e=np.sqrt(np.convolve(m*m,np.ones(h)/h,'same')+1e-14); pk=e.max(); on=int(np.argmax(e>pk*0.05)); on=max(0,on-int(sr*0.003)); en=len(e)-int(np.argmax(e[::-1]>pk*0.004)); s=m[on+int(sr*0.03):on+int(sr*0.45)]; ld=20*np.log10(np.sqrt(np.mean(s*s))+1e-9) if len(s) else -90
    top=int(np.argmax(e>pk*0.7)); r={'on':on/sr,'end':en/sr,'ld':float(ld),'pk':float(20*np.log10(np.abs(x).max()+1e-9)),'rise':(top-on)/sr,'sr':sr}
    if pitched and guess is not None:
        c=[]
        for q in (0.12,0.2,0.3,0.45,0.7,1.0):
            a=on+int(sr*q); 
            if a+int(sr*0.33)>en: break
            z=yin(m[a:a+int(sr*0.4)],sr,guess)
            if z: c.append(z)
        c=[z for z in c if z[0]==z[0]]; c=[z for z in c if z[1]<0.35] or c
        if c: p=float(np.median([z[0] for z in c])); r['p']=p; r['sp']=float(np.max([abs(z[0]-p) for z in c])); r['q']=float(np.median([z[1] for z in c]))
    CAT[k]=r; return r
def savecat(): json.dump(CAT,open(CACHE,'w'))
