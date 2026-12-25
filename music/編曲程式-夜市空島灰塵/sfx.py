# the small sounds, made of the same instruments as each tune, on notes that fit it: python3 sfx.py
from score import *
K=lambda d,f,r=.2: Inst(V+d,'hit',filt=f,rel=r); J='Idiophones/Struck Idiophones/'; M='Membranophones/Struck Membranophones/'
mar=Inst(V+J+'Marimba','pluck',rel=.3); hp=Inst(V+'Chordophones/Composite Chordophones/Concert Harp','pluck',rel=.9,off=0); gt=Inst(I+'spanish-classical-guitar/samples','pluck',rel=.2,off=0,bright=.5); kal=Inst(V+'Idiophones/Plucked Idiophones/Kalimba, Kenya','pluck',rel=.4,off=12); pn=Inst(V+'Chordophones/Zithers/Upright Piano, Knight/Sustains','pluck',rel=.5,off=12,bright=.5); ch=Inst(V+J+'Hand Chimes','pluck',rel=1.2); gl=Inst(V+J+'Glockenspiel','pluck',rel=.8); vib=Inst(V+J+'Vibraphone/Soft Mallets','pluck',rel=.7)
tm=Inst(O+'Brass/Trumpet/straightM-sus','sus',skip=0.,att=.012,rel=.08); ac=Inst(I+'acc','sus',skip=0.,att=.02,rel=.08,off=0); vn=Inst(O+'Strings/Violin Section/susVib','sus',skip=.55,att=.09,rel=.5); va=Inst(O+'Strings/Viola Section/susvib','sus',skip=.45,att=.12,rel=.6); hn=Inst(O+'Brass/F Horn/sus','sus',skip=.04,att=.05,rel=.4); fl=Inst(O+'Woodwinds/Flute/stac','pluck',rel=.1,off=12); vaP=Inst(O+'Strings/Viola Section/pizz','pluck',rel=.25); vnP=Inst(O+'Strings/Violin Section/Pizz','pluck',rel=.25)
wbS=K(J+'Woodblock','click_pp|click_mp|click2'); caj=K(J+'Cajon','hit2_pp|hit3_p'); cla=K(J+'Claves','Claves2_Hit_v2'); tamb=K(J+'Tambourine 2','Hit'); shk=K(J+'Shaker, Small','Double_Down|HighFaster_Down'); cab=K(J+'Cabasa','Rub_v2'); bd=K(M+'Bass Drum 1','.',.6); fr=K(M+'Frame Drum','.',.5); tum=K(M+'Conga','Tumba_HitN_v4|Conga_HitN_v3'); mk=K(J+'Mark Trees/Legacy','.',.8); vc=Inst(O+'Strings/Cello Section/susvib','sus',skip=.4,att=.12,rel=.6); fc=K(J+'Finger Cymbals','.',.6); bH=K(M+'Bongos','BongoH_Hit1_v3|BongoL_Hit1_v3'); clap=K(J+'Claps','^Clap'); guS=K(J+'Guiro/Legacy','short5|short2'); cyS=K(J+'Suspended Cymbal 1','cresc_1.5s',.8)
def clip(sec,parts,rt=1.0,wet=.6,size=.7,peak=-12.,fade=.12):
    """parts: (instrument, dB, pan, [(t,note,dur,vel)...])"""
    S=Song(sec); by=[]
    for i,g,p,ns in parts:
        t=Track(S,i,g,p,.25,human=.002)
        for a,n,d,v in ns: t.play(a,nn(n) if isinstance(n,str) else n,d,v)
    L,R=S.mix(rt=rt,size=size,wet=wet,pre=.01); q=int((S.PRE-.004)*SR); L,R=L[q:],R[q:]; eq(L:=np.ascontiguousarray(L),R:=np.ascontiguousarray(R),('hp',70)); w=int(.05*SR); e=np.convolve((L*L+R*R)/2,np.ones(w)/w,'same'); g=10**((peak-10*np.log10(e.max()+1e-12))/20); L*=g; R*=g; f=int(fade*SR); u=np.linspace(1,0,f)**1.5; L[-f:]*=u; R[-f:]*=u; 
    m=max(abs(L).max(),abs(R).max()); 
    if m>.8: L=np.tanh(L/m*1.1)*m*.8/np.tanh(1.1) if False else L*(.8/m); R=R*(.8/m)
    return np.stack([L,R],1)
def notes(c,k,ps,f):  # one clip for every third or fourth half step; the page bends the nearest one the last bit
    for m in ps: c[f'{k}{m}']=f(m)
def city():
    c={}
    notes(c,'r',range(69,88,3),lambda m: clip(.62,[(mar,0,-.08,[(0,m,.35,.6)]),(vaP,-5,.2,[(0,m-12,.25,.5)])],rt=1.1,peak=-20))
    notes(c,'h',range(62,87,4),lambda m: clip(1.1,[(hp,0,-.2,[(0,m,1.,.6)])],rt=1.6,wet=.8,peak=-21,fade=.35))
    notes(c,'s',range(60,77,4),lambda m: clip(1.75,[(vn if m>62 else va,0,-.15,[(0,m,1.05,.6)]),(hn,-7,.1,[(.02,m-(12 if m>70 else 0),1.,.55)])],rt=1.9,wet=.9,peak=-23,fade=.5))
    c['p0']=clip(.3,[(wbS,0,-.1,[(0,None,.2,.42)])],peak=-27); c['p1']=clip(.3,[(wbS,-1,.1,[(0,None,.2,.36)]),(caj,-9,0,[(0,None,.2,.4)])],peak=-27); c['p2']=clip(.3,[(caj,0,0,[(0,None,.2,.42)]),(wbS,-7,0,[(0,None,.2,.4)])],peak=-26)
    c['k0']=clip(.5,[(tamb,0,.2,[(0,None,.3,.5),(.09,None,.3,.42)])],peak=-29); c['o0']=clip(.7,[(bd,-7,0,[(0,None,.5,.6)]),(caj,0,0,[(0,None,.3,.7)])],peak=-17)
    return c
def night():
    c={}
    notes(c,'r',range(64,86,3),lambda m: clip(.6,[(gt,0,-.08,[(0,m,.4,.66)])],rt=.9,wet=.5,peak=-20))
    notes(c,'h',range(69,82,3),lambda m: clip(.42,[(tm,0,.15,[(0,m,.14,.7)])],rt=.9,wet=.6,peak=-21))
    notes(c,'s',range(57,77,4),lambda m: clip(1.25,[(ac,0,.2,[(0,m,.95,.64)])],rt=1.,wet=.55,peak=-23,fade=.2))
    bM=K(M+'Bongos','BongoH_HitMuted1'); c['p0']=clip(.3,[(bM,0,.1,[(0,None,.2,.5)])],peak=-27); c['p1']=clip(.3,[(guS,0,-.1,[(0,None,.2,.45)])],peak=-29); c['p2']=clip(.3,[(bH,0,0,[(0,None,.2,.4)])],peak=-27)
    c['k0']=clip(.5,[(clap,0,0,[(0,None,.2,.6)]),(tamb,-3,.3,[(0,None,.3,.5)])],peak=-26); c['k1']=clip(.6,[(bH,0,.2,[(0,None,.2,.5),(.115,None,.2,.55),(.23,None,.2,.62)])],peak=-24)
    c['o0']=clip(.8,[(tum,0,0,[(0,None,.4,.8)]),(bd,0,0,[(0,None,.5,.6)])],peak=-18)
    return c
def dust():
    c={}
    notes(c,'r',range(67,89,3),lambda m: clip(1.05,[(pn,0,-.08,[(0,m,.75,.52)]),(hp,-7,.2,[(0,m,.7,.45)])],rt=1.9,wet=.95,size=1.2,peak=-21,fade=.35))
    notes(c,'h',range(55,88,4),lambda m: clip(1.35,[(hp,0,-.15,[(0,m,1.2,.5)])],rt=2.2,wet=1.,size=1.3,peak=-22,fade=.5))
    notes(c,'s',range(55,76,4),lambda m: clip(2.2,[(vn if m>62 else va,0,-.15,[(0,m,1.35,.55)]),(vc if m<60 else va,-6,.2,[(0,m,1.35,.5)])],rt=2.8,wet=1.1,size=1.5,peak=-24,fade=.8))
    c['k0']=clip(1.6,[(mk,0,.2,[(0,None,1.5,.5)])],rt=2.2,peak=-33,fade=.7)
    c['o0']=clip(1.5,[(fr,0,0,[(0,None,.8,.7)]),(bd,-2,0,[(0,None,1.,.5)])],rt=2.4,wet=.9,size=1.4,peak=-19,fade=.5)
    return c
def glide(f,p0,pts,sec,g=1.):
    """one bowed note whose pitch wanders: pts = [(second, midi)]"""
    x,sr,_=audio(f); m=x.mean(1); on=int((CAT[f]['on']+.8)*sr); n=int(sec*SR); t=np.arange(n)/SR; mid=np.interp(t,[a for a,_ in pts],[b for _,b in pts]); k=np.ones(4001)/4001; mid=np.convolve(np.pad(mid,2000,mode='edge'),k,'valid')[:n]; mid=mid+.12*np.sin(2*np.pi*4.6*t)*np.clip(t-.3,0,1)
    r=2**((mid-p0)/12)*sr/SR; pos=on+np.cumsum(r); lim=len(m)-2; lo,hi=on,int(on+(lim-on)*.9); w=hi-lo; pos=lo+np.abs(((pos-lo)%(2*w))-w); pos=np.clip(pos,0,lim-1); a=pos.astype(int); u=pos-a; y=m[a]*(1-u)+m[a+1]*u; e=np.clip(t/.35,0,1)*np.clip((sec-t)/.6,0,1); return (y*e*e*(3-2*e)*g).astype(np.float32)
def whale():
    c=[r for r in Inst(O+'Strings/Cello Section/susvib','sus').R]; h=[r for r in Inst(O+'Brass/F Horn/sus','sus').R]; pk=lambda L,p:min(L,key=lambda r:abs(r[0]-p)); a=pk(c,45); b=pk(h,50); n=int(6.6*SR); L=np.zeros(n,np.float32)
    for t0,pts,sec in ((0,[(0,45),(.9,52),(1.8,50)],1.9),(1.7,[(0,52),(.8,47),(1.6,45)],1.8),(3.2,[(0,45),(1.,54),(1.7,57),(2.3,55)],2.5)):
        i=int(t0*SR); y=glide(a[3],a[0],pts,sec); z=glide(b[3],b[0],[(q,w+12) for q,w in pts],sec); y/=np.sqrt((y*y).mean())+1e-9; z/=np.sqrt((z*z).mean())+1e-9; L[i:i+len(y)]+=y*.09+z*.035
    R=L.copy(); eq(L,R,('hp',70),('lp',2600)); rm=room(3.4,.04,1.6,.5); l=fftconvolve(L,rm[0])[:n]; r=fftconvolve(R,rm[1])[:n]; X=np.stack([L*.55+l*.75,R*.55+r*.75],1); f=int(1.*SR); X[-f:]*=np.linspace(1,0,f)[:,None]; return (X*(.22/np.sqrt((X**2).mean(1).max()+1e-9))).clip(-.8,.8).astype(np.float32)
def whistle():
    x,sr=sf.read(V+'Aerophones/Edge-blown Aerophones/Ball Whistle/Main_BallWhistle_Short-001.wav',dtype='float32',always_2d=True); m=x.mean(1); import scipy.signal as ss; m=ss.resample_poly(m,SR,sr) if sr!=SR else m; e=np.abs(m); a=int(np.argmax(e>e.max()*.05)); m=m[a:a+int(.32*SR)].copy(); m[-900:]*=np.linspace(1,0,900); n=int(1.25*SR); L=np.zeros(n,np.float32)
    for t in (0,.3,.6): i=int(t*SR); L[i:i+len(m)]+=m
    L*=.13/np.abs(L).max()*1.2; R=L.copy(); rm=room(.9,.01,.6,.6); l=fftconvolve(L,rm[0])[:n]*.4+L; r=fftconvolve(R,rm[1])[:n]*.4+R; return np.stack([l,r],1).astype(np.float32)
def elise():
    N_=['E5','D#5','E5','D#5','E5','B4','D5','C5','A4']; return clip(3.0,[(gl,-2,.1,[(i*.2,n,.5,.5) for i,n in enumerate(N_)]),(ch,-9,-.1,[(i*.2,n,.4,.5) for i,n in enumerate(N_)])],rt=1.4,peak=-22,fade=.6)
if __name__=='__main__':
    import pickle; out={}
    for g,f in (('city',city),('night',night),('dust',dust)):
        c=f(); 
        if g=='city': c['song']=whale()
        if g=='night': c['wh']=whistle(); c['elise']=elise()
        out[g]=c; print(g,{k:(round(len(x)/SR,2),round(float(20*np.log10(abs(x).max()+1e-9)))) for k,x in c.items()},'total',round(sum(len(x) for x in c.values())/SR,1),'s')
    pickle.dump(out,open('sfx.pkl','wb'))
