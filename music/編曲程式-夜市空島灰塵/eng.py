from lib import *
from scipy.signal import fftconvolve
rng=np.random.default_rng(7)
_A={}
def audio(f):
    if f not in _A:
        x,sr=sf.read(f,dtype='float32',always_2d=True)
        if x.shape[1]>2: x=x[:,:2]
        m=(x*x).mean(1); _A[f]=(np.ascontiguousarray(x if x.shape[1]==2 else x[:,:1]),sr,np.concatenate([[0],np.cumsum(m,dtype=np.float64)]))
    return _A[f]
class Inst:
    """a set of recordings; kind: pluck (rings by itself), sus (blown or bowed), hit (no pitch)"""
    def __init__(s,d,kind='pluck',ext='*',off=None,skip=0.,skipL=.12,att=.004,attL=.05,rel=.18,lay=None,filt=None,bright=0.,rng_=None):
        fs=sorted(sum([glob.glob(glob.escape(q)+'/*.wav')+glob.glob(glob.escape(q)+'/*.flac') for q in ([d] if isinstance(d,str) else d)],[])); s.kind=kind; s.skip=skip; s.skipL=skipL; s.att=att; s.attL=attL; s.rel=rel; s.bright=bright; s.R=[]; s.last={}
        if filt: fs=[f for f in fs if re.search(filt,os.path.basename(f))]
        raw=[]
        for f in fs:
            n,v,rr=parse(f)
            if kind=='hit': raw.append((0,v,rr,f,info(f,None,False))); continue
            if n is None: continue
            i=info(f,n); 
            if 'p' in i: raw.append((n,v,rr,f,i))
        if kind!='hit':
            o=off if off is not None else int(round(np.median([i['p']-n for n,_,_,_,i in raw])))
            for n,v,rr,f,i in raw:
                p=i['p']; 
                if abs(p-(n+o))>0.45: p=n+o
                s.R.append((p,v,rr,f,i))
        else: s.R=raw
        if lay: s.R=[r for r in s.R if r[1] in lay]
        s.vs=sorted(set(r[1] for r in s.R)); assert s.R,d
    def pick(s,n,vel):
        k=s.vs[min(len(s.vs)-1,int(vel*len(s.vs)))]; L=[r for r in s.R if r[1]==k]
        if s.kind!='hit':
            m=min(abs(r[0]-n) for r in L); L=[r for r in L if abs(r[0]-n)<m+0.3]
        q=(round(n),k); c=[r for r in L if r[3]!=s.last.get(q)] or L; r=c[rng.integers(len(c))]; s.last[q]=r[3]; return r
class Track:
    def __init__(s,song,inst,gain=0.,pan=0.,rev=.2,width=1.,name='',human=.006,lp=None,tilt=None): s.song=song; s.inst=inst; s.L=np.zeros(song.n,np.float32); s.R=np.zeros(song.n,np.float32); s.gain=gain; s.pan=pan; s.rev=rev; s.width=width; s.name=name; s.human=human; s.lp=lp; s.eq=[]; s.notes=[]; song.T.append(s)
    def play(s,t,n,d,v=.6,leg=False,cents=0.,env=None,rel=None,att=None,skip=None,lead=None,strict=False):
        """t, d in seconds"""
        I=s.inst; v=float(np.clip(v,.03,1)); r=I.pick(n if n is not None else 0,v); p,_,_,f,i=r; x,sr,cs=audio(f); ra=sr/SR*(2**((n+cents/100-p)/12) if I.kind!='hit' else 2**(cents/1200))
        sk=(I.skipL if leg else I.skip) if skip is None else skip; st=i['on']*sr+sk*sr*(1 if I.kind=='sus' else 0); a=(I.attL if leg else I.att) if att is None else att; rl=I.rel if rel is None else rel
        ln=max(.05,d); w0=int(st+.02*sr*(I.kind=='sus')); w1=int(min(len(cs)-1,st+max(.18,min(ln,.7))*sr*max(.5,ra*SR/sr))); e=(cs[max(w0+1,w1)]-cs[w0])/max(1,w1-w0); ld=10*np.log10(e+1e-12)
        if I.kind!='sus': ld=max(ld,i['ld']-3)
        tgt=-30+s.gain+22*(v-.6)*(1.0 if I.kind!='sus' else .85); g=10**((min(tgt-ld,46))/20); s.notes.append((t,n,ln,v))
        j=0 if strict else float(np.clip(rng.normal(0,s.human),-2.2*s.human,2.2*s.human)); at=int((s.song.PRE+t+j-(lead if lead is not None else ((a*.75+.012 if I.skip>=.3 else min(.05,i.get('rise',0)*.35)) if I.kind=='sus' else (min(.07,i.get('rise',0)*.85) if I.kind=='hit' and i.get('rise',0)>.012 else 0))))*SR)
        th=(s.pan+1)*np.pi/4; gl,gr=np.cos(th)*1.414*g,np.sin(th)*1.414*g; lpc=1.
        if s.lp or I.bright: fc=(s.lp or 16000)*(1-I.bright*(1-v)); lpc=float(1-np.exp(-2*np.pi*min(fc,18000)/SR))
        ev=np.asarray(env,np.float32) if env is not None else None
        C.voice(P(x),len(x),x.shape[1],float(st),float(ra),P(s.L),P(s.R),s.song.n,at,int(ln*SR),max(1,int(a*SR)),max(1,int(rl*SR)),gl,gr,lpc,P(ev) if ev is not None else None,len(ev) if ev is not None else 0)
def rbj(kind,f,g=0.,q=.707):
    A=10**(g/40); w=2*np.pi*f/SR; c,s_=np.cos(w),np.sin(w); al=s_/(2*q)
    if kind=='hp': b=[(1+c)/2,-(1+c),(1+c)/2]; a=[1+al,-2*c,1-al]
    elif kind=='lp': b=[(1-c)/2,1-c,(1-c)/2]; a=[1+al,-2*c,1-al]
    elif kind=='pk': b=[1+al*A,-2*c,1-al*A]; a=[1+al/A,-2*c,1-al/A]
    elif kind=='ls': r=2*np.sqrt(A)*al; b=[A*((A+1)-(A-1)*c+r),2*A*((A-1)-(A+1)*c),A*((A+1)-(A-1)*c-r)]; a=[(A+1)+(A-1)*c+r,-2*((A-1)+(A+1)*c),(A+1)+(A-1)*c-r]
    elif kind=='hs': r=2*np.sqrt(A)*al; b=[A*((A+1)+(A-1)*c+r),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-r)]; a=[(A+1)-(A-1)*c+r,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-r]
    return [b[0]/a[0],b[1]/a[0],b[2]/a[0],a[1]/a[0],a[2]/a[0]]
def eq(L,R,*bands):
    for b in bands:
        c=rbj(*b)
        for x in (L,R): C.biq(P(x),len(x),*c)
def room(rt=1.9,pre=.02,size=1.,bright=.55,seed=3):
    """a wooden hall: early reflections from the walls, then a tail whose top fades sooner than its body"""
    g=np.random.default_rng(seed); n=int(SR*(rt*1.25+.1)); out=[]
    for ch in range(2):
        h=np.zeros(n); 
        for k in range(26): t=(.007+.075*size*(k/26)**1.25+g.uniform(0,.004)); h[int(t*SR)]+=g.choice([-1,1])*.75*(1-t*6)*(.85 if (k+ch)%2 else 1)
        w=g.normal(0,1,n); t=np.arange(n)/SR; F=np.fft.rfft(w); fr=np.fft.rfftfreq(n,1/SR); tail=np.zeros(n)
        for lo,hi,m in ((0,220,1.1),(220,700,1.05),(700,2200,.95),(2200,5200,.7),(5200,11000,.42*bright/.55),(11000,20000,.2)):
            z=np.where((fr>=lo)&(fr<hi),F,0); tail+=np.fft.irfft(z,n)*np.exp(-6.9*t/(rt*m))
        tail*=np.clip((t-.012)/.05,0,1); h+=tail*.115; h=np.concatenate([np.zeros(int(pre*SR)),h])[:n]; out.append(h)
    a=np.array(out); return a/np.sqrt((a*a).sum(1).mean())
class Song:
    PRE=.5 # room before the first beat, for fingers that come in a hair early
    def __init__(s,sec): s.n=int((sec+s.PRE)*SR); s.T=[]
    def mix(s,rt=1.9,size=1.,wet=1.,bright=.55,solo=None,revhp=180,pre=.02):
        L=np.zeros(s.n,np.float32); R=np.zeros(s.n,np.float32); sl=np.zeros(s.n,np.float32); sr_=np.zeros(s.n,np.float32); s.stat={}
        for t in s.T:
            if solo and t.name not in solo: continue
            l,r=t.L.copy(),t.R.copy()
            if t.width!=1: m,d=(l+r)/2,(l-r)/2*t.width; l,r=(m+d).astype(np.float32),(m-d).astype(np.float32)
            if t.eq: l,r=np.ascontiguousarray(l),np.ascontiguousarray(r); eq(l,r,*t.eq)
            L+=l; R+=r; sl+=l*t.rev; sr_+=r*t.rev; e=l*l+r*r; k=e>e.max()*1e-4; s.stat[t.name]=round(float(10*np.log10(e[k].mean()/2+1e-12)),1) if k.any() else -99
        eq(sl,sr_,('hp',revhp),('hs',7000,-3.)); h=room(rt,pre,size,bright); a=sl*.8+sr_*.2; b=sr_*.8+sl*.2
        L+=(fftconvolve(a,h[0])[:s.n]*wet).astype(np.float32); R+=(fftconvolve(b,h[1])[:s.n]*wet).astype(np.float32); return L,R
def lufs(L,R):
    import pyloudnorm as pl; return pl.Meter(SR).integrated_loudness(np.stack([L,R],1).astype(np.float64))
def master(L,R,target=-16.,glue=(-20,1.8),bands=()):
    L=np.ascontiguousarray(L.astype(np.float32)); R=np.ascontiguousarray(R.astype(np.float32)); eq(L,R,('hp',32),*bands); g=10**((-20-lufs(L,R))/20); L*=g; R*=g
    red=C.comp(P(L),P(R),len(L),glue[0]+8.,glue[1],.02,.25,8.,0.)
    for _ in range(3): g=10**((target-lufs(L,R))/20); L*=g; R*=g; C.limit(P(L),P(R),len(L),.89)
    return L,R,red
