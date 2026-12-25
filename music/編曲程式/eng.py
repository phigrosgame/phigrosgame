import numpy as np,pickle,re,os,glob
from scipy.signal import fftconvolve,butter,sosfilt
from bank import SR,rd,V,L,I,M
B=pickle.load(open('bank.pkl','rb'))
rng=np.random.default_rng(5)
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nt(s):
    m=re.match(r'([A-G])(#|b)?(-?\d)$',s);return NN[m[1]]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0)+12*(int(m[3])+1)
def pitch(x,r):
    if abs(r-1)<1e-4:return x
    n=int(len(x)/r)-3;p=np.arange(n)*r+1;i=p.astype(int);f=(p-i)[:,None].astype('float32');i=np.minimum(i,len(x)-3)
    a,b,c,d=x[i-1],x[i],x[i+1],x[i+2]
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
PERC={}
def perc(n):
    if n not in PERC:
        d,rx,mx=PD[n];fs=sorted(f for f in os.listdir(d) if re.search(rx,f));assert fs,(n,rx)
        o=[]
        for f in fs:
            x=rd(d+'/'+f,mx);k=np.abs(x).max();o.append(x*(.5/k))
        PERC[n]=o
    return PERC[n]
PD={'bd':(M+'Bass Drum 1',r'_v5_',3),'bdS':(M+'Bass Drum 1',r'_v3_',3),'bdL':(M+'Bass Drum 1',r'_v7_',4),
'tomH':(M+'Tom 1/Mallet',r'HitM_v[34]',2),'tomL':(M+'Tom 2/Mallet',r'HitM_v[34]',2.5),
'frL':(M+'Frame Drum',r'HDrumL_Hit_v3',2),'frS':(M+'Frame Drum',r'HDrumS_Hit_v[23]',1.5),'frM':(M+'Frame Drum',r'HDrumS_HitMuted_v2',1),'frLM':(M+'Frame Drum',r'HDrumL_HitMuted_v3',1),
'tam':(I+'Tambourine 1',r'Hit_v',1),'tamS':(I+'Tambourine 1',r'Shake',1),'shD':(I+'Shaker, Small',r'HighFaster_Down',.5),'shU':(I+'Shaker, Small',r'HighFaster_Up',.5),
'caL':(I+'Cajon',r'hit1_f_',1),'caH':(I+'Cajon',r'hit3_mp',1),'caHf':(I+'Cajon',r'hit3_f',1),'caP':(I+'Cajon',r'hit3_p_',1),
'hhC':(I+'Hi-Hat Cymbal',r'HitC_v2',1),'hhCs':(I+'Hi-Hat Cymbal',r'HitC_v1',1),'hhF':(I+'Hi-Hat Cymbal',r'Close_rr',1),
'cymR':(I+'Suspended Cymbal 1',r'hit_stick_pp1|hit_stick_mp1',2.5),'cym':(I+'Suspended Cymbal 1',r'hit_f1',5),'cymP':(I+'Suspended Cymbal 1',r'hit_pp1',4),'swell2':(I+'Suspended Cymbal 1',r'cresc_2s',5),'swell4':(I+'Suspended Cymbal 1',r'cresc_4s',7),
'crash':(I+'Clash Cymbals 1',r'mf[12]',5),'gong':(I+'Gong 1',r'gong_mf|gong_2_mp',8),'gongP':(I+'Gong 1',r'gong_p',8),
'wb':(I+'Woodblock',r'wood_click_mp|wood_click2_mp',.6),'wbL':(I+'Woodblock',r'wood_click3',.6),'clap':(I+'Claps',r'^Clap_rr',.6),
'sn':(M+'Snare Drum, Modern 1',r'HitSN_v5',1),'snS':(M+'Snare Drum, Modern 1',r'HitSN_v3',1),'snT':(M+'Snare Drum, Modern 1',r'stick',1),
'msn':(M+'Legacy Snares/drum3_marching',r'snare3_f_',1),'msnS':(M+'Legacy Snares/drum3_marching',r'snare3_p_',1),'msnP':(M+'Legacy Snares/drum3_marching',r'snare3_pp_',1),
'dk1':(M+'Darbuka',r'Darbuka_1_hit_vl2',1),'dk2':(M+'Darbuka',r'Darbuka_2_hit_vl2',1),'dk3':(M+'Darbuka',r'Darbuka_3_hit_vl',1),
'anv':(I+'Anvil',r'Hit1_v2|Hit2_v2',1.2),'brk':(I+'Brake Drum',r'BrakeDrum1_Hammer_v2|BrakeDrum2_Hammer1_v2',1),'brkY':(I+'Brake Drum',r'YarnM_v[23]',1)}
for k in range(1,6):PD['ti%d'%k]=(M+'Timpani 1/Hit',r'Timpani%d_Hit_v3'%k,3)
SUS={'vln','vlnT','vla','vc','vcT','cb','solo','hrn','tbn','tpt','tba','cl','fl','bn','ob','rec','recA','recT','sax','saxN'}
def ir(sec,seed,bright=1.):
    r=np.random.default_rng(seed);n=int(sec*1.3*SR);t=np.arange(n)/SR;o=np.zeros((n,2))
    for lo,hi,k in((60,400,1.),(400,2000,.85),(2000,6000,.55*bright),(6000,14000,.28*bright)):
        s=butter(2,[lo,hi],'band',fs=SR,output='sos');o+=np.stack([sosfilt(s,r.standard_normal(n)) for _ in(0,1)],1)*np.exp(-6.9*t/(sec*k))[:,None]*(.8 if hi>3000 else 1)
    p=int(.018*SR);o=np.vstack([np.zeros((p,2)),o]);
    for d,g in((.011,.5),(.017,.42),(.026,.34),(.037,.25)):
        i=int(d*SR);o[i,0]+=g*8;o[i+90,1]+=g*8
    return o/np.sqrt((o**2).sum()/2)
class Song:
    def __init__(s,name,bpm,beats,rev=1.8,wet=.2):s.n=name;s.b=60/bpm;s.beats=beats;s.len=beats*s.b;s.N=int(s.len*SR);s.T=int((s.len+9)*SR);s.bus={};s.rev=rev;s.wet=wet;s.set={}
    def mix(s,**k):   # 樂器=(音量, 左右 -1~1, 殘響)
        s.set.update(k)
    def _put(s,inst,t,x):
        if inst not in s.bus:s.bus[inst]=np.zeros((s.T,2),'float32')
        i=int(t*SR);
        if i<0:x=x[-i:];i=0
        n=min(len(x),s.T-i)
        if n>0:s.bus[inst][i:i+n]+=x[:n]
    def note(s,inst,bt,dur,p,v=.7,hum=.007,as_=None,att=0,rel=None,det=0):
        if isinstance(p,str):p=nt(p)
        R=B[inst];hi=v>=.62;c=[r for r in R if r[1]==hi] or R;m=min(abs(r[0]-p) for r in c);
        if m>3:c=R;m=min(abs(r[0]-p) for r in c)
        c=[r for r in c if abs(r[0]-p)==m];r=c[rng.integers(len(c))];x=pitch(r[2],2**((p-r[0]-r[3]+det)/12))
        d=dur*s.b;susp=inst in SUS
        if susp:
            rl=rel or .22;n=min(len(x),int((d+rl)*SR));x=x[:n].copy();k=min(n,int(rl*SR));x[n-k:]*=(np.cos(np.linspace(0,np.pi,k))*.5+.5)[:,None]
            a=int((att or .012)*SR);x[:a]*=np.linspace(0,1,a)[:,None]
        else:
            rl=rel or .5;n=min(len(x),int((d+rl)*SR));x=x[:n].copy();k=min(n,int(rl*SR));x[n-k:]*=np.linspace(1,0,k)[:,None]**1.5
        s._put(as_ or inst,bt*s.b+rng.normal(0,hum),x*(v**1.6)*rng.uniform(.93,1.07))
    def seq(s,inst,bt,txt,v=.7,oct=0,gap=1.,**k):
        for w in txt.replace('|',' ').split():
            q=w.split(':');d=float(q[1]) if len(q)>1 else 1.;vv=v
            if q[0].endswith('!'):vv=min(1,v*1.2);q[0]=q[0][:-1]
            if q[0]!='r':
                for z in q[0].split('+'):s.note(inst,bt,d*gap,nt(z)+12*oct,vv,**k)
            bt+=d
        return bt
    def ch(s,inst,bt,dur,ps,v=.6,strum=0,**k):
        for i,p in enumerate(ps.split() if isinstance(ps,str) else ps):s.note(inst,bt+i*strum,dur-i*strum,p,v,**k)
    def hit(s,n,bt,v=.7,hum=.005):
        c=perc(n);s._put(n,bt*s.b+rng.normal(0,hum),c[rng.integers(len(c))]*(v**1.6))
    def pat(s,n,bt,txt,step,v=.7):   # x 重 o 輕 . 沒有
        for i,c in enumerate(txt.replace(' ','').replace('|','')):
            if c=='x':s.hit(n,bt+i*step,v)
            elif c=='o':s.hit(n,bt+i*step,v*.6)
    def render(s):
        dry=np.zeros((s.T,2));send=np.zeros((s.T,2))
        for k,x in s.bus.items():
            g,pan,w=s.set.get(k,(1,0,1));l=np.cos((pan+1)*np.pi/4)*1.414;r=np.sin((pan+1)*np.pi/4)*1.414;y=x*np.array([l,r])*g;dry+=y;send+=y*w
        R=ir(s.rev,3);wet=np.stack([fftconvolve(send[:,c],R[:,c])[:s.T] for c in(0,1)],1)
        o=dry+wet*s.wet
        o=sosfilt(butter(2,32,'high',fs=SR,output='sos'),o,axis=0)
        L_=o[:s.N].copy();t=o[s.N:];n=min(len(t),s.N);L_[:n]+=t[:n]        # 尾巴接回開頭，可以無縫重播
        k=np.sqrt((L_**2).mean());L_*=.14/k;L_=np.tanh(L_*1.1)/1.1;L_*=min(1,.93/np.abs(L_).max());return L_
