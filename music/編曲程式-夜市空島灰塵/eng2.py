# the second set of tools: slides and vibrato, drum patterns in letters, a small synthesizer, pumping
from score import *
import eng as _e
C2=ctypes.CDLL(HERE+'core2.so'); dp=ctypes.c_double; lg=ctypes.c_long; fl=ctypes.c_float
C2.voiceb.argtypes=[fp,lg,ctypes.c_int,dp,dp,fp,fp]+[lg]*5+[fl]*3+[fp,lg,fp,lg]+[dp]*3
C2.svf.argtypes=[fp,lg,fp,dp,ctypes.c_int]; C2.saw.argtypes=[fp,lg,fp,dp,dp,dp]; C2.sqr.argtypes=[fp,lg,fp,dp,dp,dp,dp]
Q=I+'new/'; KD=I+'kit/'; J='Idiophones/Struck Idiophones/'; M='Membranophones/Struck Membranophones/'
rg=np.random.default_rng(5)
class Tr(Track):
    """a line whose pitch can move: bend = [(share of the note 0..1, semitones)] or a function of the seconds"""
    def playb(s,t,n,d,v=.6,bend=None,leg=False,env=None,rel=None,att=None,skip=None,lead=None,strict=False,cents=0.,loop=None):
        I_=s.inst; v=float(np.clip(v,.03,1)); r=I_.pick(n if n is not None else 0,v); p,_,_,f,i=r; x,sr,cs=audio(f); ra=sr/SR*(2**((n+cents/100-p)/12) if I_.kind!='hit' else 2**(cents/1200))
        sk=(I_.skipL if leg else I_.skip) if skip is None else skip; st=i['on']*sr+sk*sr*(1 if I_.kind=='sus' else 0); a=(I_.attL if leg else I_.att) if att is None else att; rl=I_.rel if rel is None else rel
        ln=max(.04,d); w0=int(st+.02*sr*(I_.kind=='sus')); w1=int(min(len(cs)-1,st+max(.18,min(ln,.7))*sr*max(.5,ra*SR/sr))); e=(cs[max(w0+1,w1)]-cs[w0])/max(1,w1-w0); ld=10*np.log10(e+1e-12)
        if I_.kind!='sus': ld=max(ld,i['ld']-3)
        tgt=-30+s.gain+22*(v-.6)*(1.0 if I_.kind!='sus' else .85); g=10**((min(tgt-ld,46))/20); s.notes.append((t,n,ln,v))
        j=0 if strict else float(np.clip(rg.normal(0,s.human),-2.2*s.human,2.2*s.human)); at=int((s.song.PRE+t+j-(lead if lead is not None else ((a*.75+.012 if I_.skip>=.3 else min(.05,i.get('rise',0)*.35)) if I_.kind=='sus' else (min(.07,i.get('rise',0)*.85) if I_.kind=='hit' and i.get('rise',0)>.012 else 0))))*SR)
        th=(s.pan+1)*np.pi/4; gl,gr=np.cos(th)*1.414*g,np.sin(th)*1.414*g; lpc=1.
        if s.lp or I_.bright: fc=(s.lp or 16000)*(1-I_.bright*(1-v)); lpc=float(1-np.exp(-2*np.pi*min(fc,18000)/SR))
        ev=np.asarray(env,np.float32) if env is not None else None; bd=None
        if bend is not None:
            T_=ln+rl; tt=np.linspace(0,T_,max(3,int(T_*250))); bd=(bend(tt) if callable(bend) else np.interp(tt,[q*ln for q,_ in bend],[q for _,q in bend])); bd=np.ascontiguousarray((2**(bd/12)).astype(np.float32))
        ls=le=xf=0.
        if I_.kind=='sus' and loop is not False:
            en=i['end']*sr; need=(ln+rl)*SR*ra; lo,hi=i['on']*sr+(max(sk,.35)+.1)*sr,en-.35*sr
            if st+need>hi and hi-lo>.7*sr: xf=.22*sr; ls,le=lo,hi
        C2.voiceb(P(x),len(x),x.shape[1],float(st),float(ra),P(s.L),P(s.R),s.song.n,at,int(ln*SR),max(1,int(a*SR)),max(1,int(rl*SR)),gl,gr,lpc,P(ev) if ev is not None else None,len(ev) if ev is not None else 0,P(bd) if bd is not None else None,len(bd) if bd is not None else 0,ls,le,xf)
    def add(s,t,y,g=0.):
        """put a finished stereo sound on the line; g in dB"""
        a=int((s.song.PRE+t)*SR); y=y*10**((s.gain+g)/20); th=(s.pan+1)*np.pi/4; b0=max(0,-a); e=min(len(y),s.song.n-a)
        if e>b0: s.L[a+b0:a+e]+=(y[b0:e,0]*np.cos(th)*1.414).astype(np.float32); s.R[a+b0:a+e]+=(y[b0:e,1]*np.sin(th)*1.414).astype(np.float32)
def seq2(s,at=0.):
    """like seq, with more signs after the length: ~ slur . short > accent ^ soft / slide up into it \\ falls off t trill m quick turn g grace note from above"""
    out=[];b=at
    for tok in s.replace('|',' ').split():
        m=re.match(r'^(r|[A-G][#b]?-?\d(?:\+[A-G][#b]?-?\d)*):(\d*\.?\d+)([~.>^/\\tmgv]*)$',tok); assert m,tok
        d=float(m[2])
        if m[1]!='r': out.append((b,d,[nn(x) for x in m[1].split('+')],m[3]))
        b+=d
    return out,b-at
q2=lambda s:seq2(s)[0]
def bars(s): return [round(seq2(x)[1],4) for x in s.strip().strip('|').split('|')]
def chk(s,n,b=4.):
    L=bars(s); bad=[(i+1,x) for i,x in enumerate(L) if abs(x-b)>1e-6]; assert not bad and len(L)==n,(len(L),n,bad,s[:50])
def up_in(scale,n,k=1):
    for _ in range(k):
        n+=1
        while n%12 not in scale: n+=1
    return n
def sing(tr,ck,notes,at=0.,v=.6,up=0,shape=None,scale=(2,4,6,9,11),vib=(5.8,.3,.16),slide=.075,legato=.97,stac=.45,swell=.0,acc=.1,contour=0.,scoop=2.,trill=11.,beat=None,lead=None,quick=None,quicks=.26):
    """a melody the way a bowed or blown voice sings it: it slides between slurred notes, trembles on long ones, turns and trills. vib = (per second, half steps, waits)"""
    hi=max(n for x in notes for n in x[2]); lo=min(n for x in notes for n in x[2]); prev=None; pn=None
    for b,d,ns,f in notes:
        n=ns[0]+up; u=(max(ns)-lo)/max(1,hi-lo); vv=v+contour*(u-.5)+(acc if '>' in f else 0)-(acc if '^' in f else 0)
        if beat and abs((b/beat)%1)<1e-6: vv+=.03
        if shape is not None: vv*=shape(at+b)
        t0=ck(at+b); t1=ck(at+b+d); D_=t1-t0; ln=D_*(stac if '.' in f else legato); leg=prev is not None and '~' in prev
        if '~' in f: ln=D_+.035
        pts=[]; seed=float(rg.uniform(0,6.28)); rate=vib[0]*float(rg.uniform(.94,1.06)); dep=vib[1]*float(rg.uniform(.85,1.12)); sc=[(x+up)%12 for x in scale] if up%12 else scale; hiN=up_in(sc,n)-n
        def bd(t,leg=leg,pn=pn,n=n,ln=ln,f=f,seed=seed,rate=rate,dep=dep,hiN=hiN):
            y=np.zeros_like(t)
            if leg and pn is not None and pn!=n: g=min(slide*(1+abs(pn-n)*.06),ln*.45); w=np.clip(t/g,0,1); y+=(pn-n)*(1-w*w*(3-2*w))*(.85 if abs(pn-n)>7 else 1.)
            if '/' in f and not leg: g=min(.13,ln*.4); w=np.clip(t/g,0,1); y-=scoop*(1-w)**1.6
            if '\\' in f: g=min(.22,ln*.45); w=np.clip((t-(ln-g))/g,0,1.6); y-=3.2*w*w
            if 't' in f: st=min(.1,ln*.15); ph=(t-st)*trill; sq=np.clip(np.sin(2*np.pi*ph)*2.2,-1,1); y+=np.where((t>st)&(t<ln-.07),(sq*.5+.5)*hiN,0)
            if 'm' in f: g=min(.05,ln*.18); y+=np.where((t>=g)&(t<2*g),hiN,0)
            if 'g' in f: g=min(.045,ln*.2); y+=np.where(t<g,hiN,0)
            if vib[1] and ln>.3 and 't' not in f: w=np.clip((t-vib[2])/max(.12,min(.35,ln*.35)),0,1); y+=dep*w*np.sin(2*np.pi*rate*t+seed)
            return y
        env=None
        if swell and D_>.55: env=np.array([.84,1.,1.+swell,1.+swell*.8,.9])
        (quick if quick is not None and not leg and ln<quicks else tr).playb(t0,n,ln,vv,bend=bd,leg=leg,env=env,lead=lead); prev=f; pn=n
def pluck(tr,ck,notes,at=0.,v=.6,up=0,shape=None,ring=1.0,stac=.4,acc=.1,contour=0.,slide=None,roll=.012,strict=False):
    """plucked notes: / presses the string up into the note after the pluck"""
    hi=max(n for x in notes for n in x[2]); lo=min(n for x in notes for n in x[2])
    for b,d,ns,f in notes:
        for k,n in enumerate(ns):
            u=(n-lo)/max(1,hi-lo); vv=v+contour*(u-.5)+(acc if '>' in f else 0)-(acc if '^' in f else 0)
            if shape is not None: vv*=shape(at+b)
            t0=ck(at+b)+k*roll; ln=(ck(at+b+d)-ck(at+b))*(stac if '.' in f else ring); bd=[(0,-2.),(min(.9,.03/max(ln,.05)),-2.),(min(.95,.16/max(ln,.05)),0.),(1,0)] if '/' in f else None
            tr.playb(t0,n+up,ln,vv,bend=bd,strict=strict)
VL={'X':.88,'x':.68,'o':.5,'g':.32,'.':0,'-':0,' ':0}
def beat(tr,ck,bar,pat,v=1.,bpb=4,swing=0.,ln=.4,cents=0.,shape=None,bend=None):
    """one bar in letters, X loud x normal o soft g ghost; the bar is cut into as many steps as there are letters"""
    pat=pat.replace(' ','').replace('|',''); n=len(pat); st=bpb/n
    for i,c in enumerate(pat):
        if VL[c]: b=i*st+(swing*st if i%2 else 0); w=VL[c]*v*(shape(bar*bpb+b) if shape else 1); (tr.playb(ck(bar*bpb+b),None,ln,w,cents=cents,bend=bend) if (cents or bend is not None) else tr.play(ck(bar*bpb+b),None,ln,w))
def pump(tr,ck,beats,depth=.75,t=.24,hold=.02):
    """everything ducks when the big drum lands"""
    n=tr.song.n; g=np.ones(n,np.float32); L=int(t*SR); w=np.linspace(0,1,L); sh=(1-depth*(1-w)**1.7).astype(np.float32); pre=int(.004*SR)
    for b in beats:
        a=int((tr.song.PRE+ck(b)+hold*0)*SR)-pre; 
        if 0<=a<n-L-1: g[a:a+pre]=np.minimum(g[a:a+pre],np.linspace(1,1-depth,pre,dtype=np.float32)); g[a+pre:a+pre+L]=np.minimum(g[a+pre:a+pre+L],sh)
    tr.L*=g; tr.R*=g
# ---- a small synthesizer
hz=lambda n:440*2**((n-69)/12)
def adsr(n,a,d,s,r,ln): t=np.arange(n)/SR; e=np.where(t<a,t/max(a,1e-4),s+(1-s)*np.exp(-(t-a)/max(d,1e-3))); k=np.clip(1-(t-ln)/r,0,1); return (e*np.where(t>ln,k*k,1)).astype(np.float32)
def syn(n,ln,wave='saw',voices=1,spread=.0,det=.0,cut=(400,3000,.2),res=.2,env=(.004,.3,.6,.08),sub=0.,bend=None,pw=.5,key=.0,drive=0.):
    """cut = (floor Hz, reach Hz, seconds to fall)"""
    a,d,s_,r=env; N_=int((ln+r+.01)*SR); f=np.full(N_,hz(n),np.float32); t=np.arange(N_)/SR
    if bend is not None: f=(f*2**(bend(t)/12)).astype(np.float32)
    f=np.ascontiguousarray(f); out=np.zeros((2,N_),np.float32); k=2**((n-60)/12*key)
    for i in range(voices):
        o=(i/(voices-1)*2-1) if voices>1 else 0; b=np.zeros(N_,np.float32); ph=float(rg.uniform(0,1)); mul=2**(o*det/1200)
        (C2.saw(P(b),N_,P(f),ph,mul,1.) if wave=='saw' else C2.sqr(P(b),N_,P(f),ph,mul,pw,1.) if wave=='sq' else None)
        if wave=='sin': b=np.sin(2*np.pi*np.cumsum(f)*mul/SR).astype(np.float32)
        if wave=='tri': p=(np.cumsum(f)*mul/SR+ph)%1; b=(4*np.abs(p-.5)-1).astype(np.float32)
        p=(o*spread+1)*np.pi/4; out[0]+=b*np.cos(p)*1.414/np.sqrt(voices); out[1]+=b*np.sin(p)*1.414/np.sqrt(voices)
    if sub: z=np.sin(2*np.pi*np.cumsum(f)*.5/SR if sub<0 else 2*np.pi*np.cumsum(f)/SR).astype(np.float32)*abs(sub)
    fc=np.ascontiguousarray(((cut[0]+(cut[1]-cut[0])*np.exp(-t/max(cut[2],1e-3)))*k).astype(np.float32))
    for c in (0,1): x=np.ascontiguousarray(out[c]); C2.svf(P(x),N_,P(fc),res,0); out[c]=x
    if sub: out+=z
    if drive: out=np.tanh(out*(1+drive*3))/np.tanh(1+drive*3)
    return (out*adsr(N_,a,d,s_,r,ln)).T
def kick808(f0=150.,f1=47.,sweep=.045,dec=.34,click=.25,drive=.3):
    n=int((dec*2.2)*SR); t=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-t/sweep)+260*np.exp(-t/.006); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/dec*1.6)*np.clip((dec*2.2-t)/.05,0,1); x+=click*rg.normal(0,1,n)*np.exp(-t/.0022); x=np.tanh(x*(1+drive*2))*.8; return np.stack([x,x],1).astype(np.float32)
def noise(sec,lo,hi,curve=lambda u:u): # wind that rises or falls
    n=int(sec*SR); out=[]
    for _ in (0,1): x=np.ascontiguousarray(rg.normal(0,.3,n).astype(np.float32)); u=np.linspace(0,1,n); fc=np.ascontiguousarray((lo*(hi/lo)**u).astype(np.float32)); C2.svf(P(x),n,P(fc),.35,1); out.append(x*curve(u))
    return np.stack(out,1).astype(np.float32)
def shapeD(pts): return lambda b: float(np.interp(b/4,[p[0] for p in pts],[p[1] for p in pts]))
def buzz(t,drive=6.,lo=1400,hi=4200,mix=.12): # the thin skin of a bamboo flute: it rattles along above the note
    for a in ('L','R'):
        x=getattr(t,a).copy(); eq(x,x.copy(),('hp',lo),('lp',hi)); r=np.sqrt((x*x).mean()+1e-12)*3; y=np.tanh(x/r*drive)*r; y=np.ascontiguousarray(y.astype(np.float32)); eq(y,y.copy(),('hp',2600),('lp',9500)); setattr(t,a,(getattr(t,a)+y*mix).astype(np.float32))
def warm(t,drive=1.5): # a touch of tube
    for a in ('L','R'):
        x=getattr(t,a); r=np.abs(x).max()+1e-9; r=np.percentile(np.abs(x[np.abs(x)>r*.01]),98) if (np.abs(x)>r*.01).any() else r; setattr(t,a,(np.tanh(x/r*drive)/np.tanh(drive)*r).astype(np.float32))
def wobble(t,rate=5.2,depth=.25,stereo=0.): # tremolo
    k=np.arange(len(t.L))/SR; t.L*=(1-depth*(.5+.5*np.sin(2*np.pi*rate*k))).astype(np.float32); t.R*=(1-depth*(.5+.5*np.sin(2*np.pi*rate*k+stereo))).astype(np.float32)
def echo(t,sec,fb=.35,mix=.25,n=4,lp=3500): # repeats, wandering side to side
    L,R=t.L.copy(),t.R.copy(); a,b=L.copy(),R.copy()
    for k in range(n):
        d=int(sec*SR); a,b=np.concatenate([np.zeros(d,np.float32),b[:-d]]),np.concatenate([np.zeros(d,np.float32),a[:-d]]); a=np.ascontiguousarray(a); b=np.ascontiguousarray(b); eq(a,b,('lp',lp),('hp',250)); L+=a*mix*fb**k; R+=b*mix*fb**k
    t.L,t.R=L,R
def spring(sec=1.6,seed=4): # the coil inside an old guitar amplifier: every bounce arrives as a little falling chirp
    g=np.random.default_rng(seed); n=int(sec*SR); out=[]
    for ch in (0,1):
        h=np.zeros(n); d0=.037+.004*ch
        for k in range(28):
            at=int((k+1)*d0*SR*(1+.002*g.normal())); L_=int((.02+.0045*k)*SR); L_=min(L_,int(.11*SR)); 
            if at+L_>=n: break
            t=np.arange(L_)/SR; u=t/(L_/SR); f=3600*(1-u)**1.6+180; c=np.sin(2*np.pi*np.cumsum(f)/SR+g.uniform(0,6))*np.sin(np.pi*np.clip(u,0,1))**.7; h[at:at+L_]+=c*(.80**k)*(1 if k%2 else -1)
        w=g.normal(0,1,n)*np.exp(-np.arange(n)/SR/.38)*.10; h+=w; out.append(h/np.sqrt((h*h).sum()))
    return out
def through(t,ir,mix=.3,hp=180,lp=4500):
    a=(t.L+t.R)/2; a=np.ascontiguousarray(a.astype(np.float32)); eq(a,a.copy(),('hp',hp),('lp',lp)); n=len(a); t.L+=(fftconvolve(a,ir[0])[:n]*mix).astype(np.float32); t.R+=(fftconvolve(a,ir[1])[:n]*mix).astype(np.float32)
def organ(n,ln,mix=((1,.8),(2,.55),(4,.25)),vib=(6.6,.14),bright=3200,att=.006,rel=.03): # a small transistor organ
    N_=int((ln+rel+.01)*SR); t=np.arange(N_)/SR; f=np.ascontiguousarray((hz(n)*2**(vib[1]*np.sin(2*np.pi*vib[0]*t)/12)).astype(np.float32)); x=np.zeros(N_,np.float32)
    for m,g in mix: C2.sqr(P(x),N_,P(f),float(rg.uniform(0,1)),m,.5,g*.7); C2.saw(P(x),N_,P(f),float(rg.uniform(0,1)),m,g*.35)
    fc=np.full(N_,bright,np.float32); C2.svf(P(x),N_,P(fc),.05,0); e=adsr(N_,att,.05,.9,rel,ln); y=x*e; return np.stack([y,y],1)
def pick(tr,ck,notes,at=0.,v=.6,up=0,shape=None,ring=1.0,stac=.4,acc=.1,contour=0.,arm=(5.3,.16,.18),slide=.05,loose=.008,vary=.05,scoop=1.,ham=None,over=.03,ghost=0.):
    """a guitarist's right and left hand: ~ slides or hammers into the next note, / bends up to it, long notes shiver on the arm, nothing is ever twice the same"""
    hi=max(n for x in notes for n in x[2]); lo=min(n for x in notes for n in x[2]); prev=None; pn=None; dr=0.
    for b,d,ns,f in notes:
        dr=.6*dr+float(rg.normal(0,loose)) ; leg=prev is not None and '~' in prev and pn is not None and len(ns)==1
        for k,n0 in enumerate(ns):
            n=n0+up; u=(n0-lo)/max(1,hi-lo); vv=v+contour*(u-.5)+(acc if '>' in f else 0)-(acc if '^' in f else 0)+float(rg.normal(0,vary))
            if shape is not None: vv*=shape(at+b)
            t0=ck(at+b)+k*.012+float(np.clip(dr,-2.5*loose,2.5*loose)); D_=ck(at+b+d)-ck(at+b); ln=D_*(stac if '.' in f else ring)+(over if '.' not in f else 0); rate=arm[0]*float(rg.uniform(.92,1.08)); dep=arm[1]*float(rg.uniform(.7,1.25)); ph=float(rg.uniform(0,6.28))
            def bd(t,leg=leg,pn=pn,n=n,ln=ln,f=f,rate=rate,dep=dep,ph=ph):
                y=np.zeros_like(t)
                if leg and pn!=n: g=slide; w=np.clip(t/g,0,1); y+=(pn-n)*(1-w)**2*(1. if abs(pn-n)<4 else .45)
                if '/' in f: g=min(.14,ln*.4); w=np.clip((t-.015)/g,0,1); y-=scoop*(1-w*w*(3-2*w))
                if '\\' in f: g=min(.25,ln*.5); w=np.clip((t-(ln-g))/g,0,1.5); y-=5*w*w
                if ln>.32 and dep: w=np.clip((t-arm[2])/.22,0,1); y+=dep*w*np.sin(2*np.pi*rate*t+ph)-dep*.3*w
                return y
            if leg and ham is not None: ham.playb(t0,n,ln,vv*.92,bend=bd,strict=True)
            elif leg: tr.playb(t0,n,ln,vv*.86,bend=bd,strict=True,att=.012)
            else: tr.playb(t0,n,ln,vv,bend=bd,strict=True)
        prev=f; pn=ns[-1]+up
