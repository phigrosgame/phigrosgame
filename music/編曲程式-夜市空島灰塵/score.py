from eng import *
def seq(s,at=0.):
    out=[];b=at
    for tok in s.replace('|',' ').split():
        m=re.match(r'^(r|[A-G][#b]?-?\d(?:\+[A-G][#b]?-?\d)*):(\d*\.?\d+)([~.>^\-]*)$',tok); assert m,tok
        d=float(m[2]); 
        if m[1]!='r': out.append((b,d,[nn(x) for x in m[1].split('+')],m[3]))
        b+=d
    return out,b-at
class Clock:
    """beats to seconds; bends = [(beat, factor)] small changes of pace"""
    def __init__(s,bpm,beats,bends=()):
        q=16; k=np.ones(int(beats*q)+q*8); 
        for a,b,f0,f1 in bends: i,j=int(a*q),int(b*q); k[i:j]*=np.linspace(f0,f1,j-i)
        s.t=np.concatenate([[0],np.cumsum(60/bpm/q/k)]); s.q=q
    def __call__(s,b): 
        x=b*s.q; i=int(x); i=min(max(i,0),len(s.t)-2); return float(s.t[i]+(s.t[i+1]-s.t[i])*(x-i))
def line(tr,ck,notes,at=0.,v=.6,up=0,shape=None,legato=.98,stac=.45,swell=0.,acc=.1,contour=.0,leadin=0.,first=None,beat=None):
    """play a melody the way a person would: slurs, accents, a little more on high notes"""
    hi=max(n for x in notes for n in x[2]); lo=min(n for x in notes for n in x[2]); prev=None
    for k,(b,d,ns,fl) in enumerate(notes):
        u=(max(ns)-lo)/max(1,hi-lo); vv=v+contour*(u-.5)+(acc if '>' in fl else 0)-(acc if '^' in fl else 0)
        if beat and abs((b/beat)%1)<1e-6: vv+=.03
        if shape is not None: vv*=shape(at+b)
        t0=ck(at+b); t1=ck(at+b+d); ln=(t1-t0)*(stac if '.' in fl else legato); leg=prev is not None and '~' in prev
        if '~' in fl: ln=(t1-t0)+.03
        env=None
        if swell and (t1-t0)>.7: env=np.array([.86,1.,1.+swell,1.+swell*.8,.92])
        for q in ns: tr.play(t0,q+up,ln,vv,leg=leg,env=env)
        prev=fl
