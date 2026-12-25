# 把錄音整理成樂器：裁掉前面空白、量音高、量音量
import re,os,sys,numpy as np,soundfile as sf,pickle
from scipy.signal import resample_poly,butter,sosfilt
SR=44100
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
V='/home/claude/sgossner/vsco-2-ce/';L='/home/claude/sgossner/vcsl/'
W=L+'Aerophones/Edge-blown Aerophones/';Z=L+'Chordophones/';I=L+'Idiophones/Struck Idiophones/';M=L+'Membranophones/Struck Membranophones/'
INS={ # 名稱:(資料夾, 只要符合, 最長秒數)
'vln':(V+'Strings/Violin Section/susVib',None,7),'vlnT':(V+'Strings/Violin Section/Trem',None,7),'vlnS':(V+'Strings/Violin Section/Spic',None,2),'vlnP':(V+'Strings/Violin Section/Pizz',None,2),
'vla':(V+'Strings/Viola Section/susvib',None,7),'vlaS':(V+'Strings/Viola Section/spic',None,2),'vlaP':(V+'Strings/Viola Section/pizz',None,2),
'vc':(V+'Strings/Cello Section/susvib',None,7),'vcT':(V+'Strings/Cello Section/trem',None,7),'vcS':(V+'Strings/Cello Section/spic',None,2),'vcP':(V+'Strings/Cello Section/pizzT',None,2),
'cb':(V+'Strings/Solo Contrabass/SusVib',None,7),'cbP':(V+'Strings/Solo Contrabass/Pizz',None,3),'cbS':(V+'Strings/Solo Contrabass/Spic',None,2),
'solo':(V+'Strings/Solo Violin/Arco Vib',None,6),
'hrn':(V+'Brass/F Horn/sus',None,6),'hrnS':(V+'Brass/F Horn/stac',None,2),'tbn':(V+'Brass/Tenor Trombone/sus',None,6),'tbnS':(V+'Brass/Tenor Trombone/stac',None,2),'tpt':(V+'Brass/Trumpet/sus',None,6),'tptS':(V+'Brass/Trumpet/stac',None,2),'tba':(V+'Brass/Tuba/sus',None,6),
'cl':(V+'Woodwinds/Clarinet/susLong',None,6),'clS':(V+'Woodwinds/Clarinet/stac',None,2),'fl':(V+'Woodwinds/Flute/susvib',None,6),'flS':(V+'Woodwinds/Flute/stac',None,2),'bn':(V+'Woodwinds/Bassoon/sus',None,6),'bnS':(V+'Woodwinds/Bassoon/stac',None,2),'ob':(V+'Woodwinds/Oboe/Vib',None,6),
'recS':(W+'Baroque Soprano Recorder/Staccato',None,2),'rec':(W+'Baroque Soprano Recorder/Sustain',None,5),'recA':(W+'Baroque Alto Recorder/SusVib',None,5),'recT':(W+'Baroque Tenor Recorder/SusVib',None,5),
'fharp':(Z+'Composite Chordophones/Folk Harp',None,5),'harp':(Z+'Composite Chordophones/Concert Harp',None,5),'lute':(Z+'Composite Chordophones/Strumstick/Finger',None,4),
'zheng':(Z+'Zithers/Dan Tranh/Normal',None,5),'zhengV':(Z+'Zithers/Dan Tranh/Vibrato',None,5),'pno':(Z+'Zithers/Grand Piano, Steinway B/Sus',None,7),
'sax':(L+'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato',None,5),'saxN':(L+'Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato',None,5),
'vib':(I+'Vibraphone/Soft Mallets',None,5),'mar':(I+'Marimba',None,2),'bell':(I+'Tubular Bells 1',None,7)}
def rd(p,mx):
    x,sr=sf.read(p,dtype='float32',always_2d=True)
    if x.shape[1]==1:x=np.repeat(x,2,1)
    x=x[:,:2]
    if sr!=SR:
        from math import gcd
        g=gcd(sr,SR);x=resample_poly(x,SR//g,sr//g,axis=0).astype('float32')
    e=np.abs(x).max(1);pk=e.max()
    if pk<1e-4:return None
    i=int(np.argmax(e>pk*.03));i=max(0,i-int(.004*SR));x=x[i:i+int(mx*SR)].copy();n=int(.003*SR);x[:n]*=np.linspace(0,1,n)[:,None];return x
def f0(x,lo=30,hi=2500):
    m=x.mean(1);a=int(.12*SR);m=m[a:a+int(.35*SR)] if len(m)>int(.5*SR) else m[int(.03*SR):int(.03*SR)+int(.3*SR)]
    if len(m)<4000:return None
    m=m-m.mean();n=1<<int(np.ceil(np.log2(len(m)*2)));F=np.fft.rfft(m*np.hanning(len(m)),n);ac=np.fft.irfft(np.abs(F)**2)[:len(m)//2];w=np.fft.irfft(np.abs(np.fft.rfft(np.hanning(len(m)),n))**2)[:len(m)//2];ac=ac/np.maximum(w,1e-9)/(ac[0]/w[0])
    a,b=int(SR/hi),min(len(ac)-2,int(SR/lo));s=ac[a:b];
    d=np.where((s[1:-1]>s[:-2])&(s[1:-1]>=s[2:]))[0]+1
    if len(d)==0:return None
    mx=s[d].max()
    for k in d:
        if s[k]>.88*mx:break
    k+=a;y0,y1,y2=ac[k-1],ac[k],ac[k+1];k=k+.5*(y0-y2)/(y0-2*y1+y2+1e-12);return SR/k
def label(fn):
    m=re.search(r'(?:^|_|-)([A-G])(#|b)?(-?\d)(?:_|\.|$)',fn)
    return None if not m else N[m[1]]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0)+12*(int(m[3])+1)
def vel(fn):
    m=re.search(r'v[l]?(\d)',fn)
    if m:return int(m[1])
    for k,v in(('pp',1),('ff',4),('mp',2),('mf',3),('_f',4),('_p',2)):
        if k in fn:return v
    return 3
def build(name):
    d,rx,mx=INS[name];out=[];off=[]
    fs=sorted(f for f in os.listdir(d) if f.endswith('.wav'));vs=sorted({vel(f) for f in fs});
    want=vs if name in('hrn','fl') else vs[-2:] if len(vs)>1 else vs
    for f in fs:
        l=label(f)
        if l is None or vel(f) not in want or re.search(r'rr[3-9]',f.lower()):continue
        x=rd(d+'/'+f,mx)
        if x is None or len(x)<2000:continue
        q=f0(x);p=69+12*np.log2(q/440) if q else None
        out.append([l,vel(f)==want[-1],x,p,f]);
        if p:off.append(p-l)
    if not out:print(name,'空');return None
    o=int(np.round(np.median(off)/12)*12) if off else 0
    res=[];bad=0
    for l,h,x,p,f in out:
        m=l+o;ct=0
        if p is not None and abs(p-m)<.6:ct=p-m
        elif p is not None and abs((p-m)%12) not in(0,) and min((p-m)%12,12-(p-m)%12)<.4:ct=((p-m+6)%12)-6
        else:bad+=1
        k=x.mean(1);n=min(len(k),int(.8*SR));r=np.sqrt((k[:n]**2).mean());res.append((m,h,x*(.1/max(r,1e-5)),ct))
    ms=sorted({r[0] for r in res});print(f'{name:6s} {len(res):3d} 個 音域 {ms[0]}-{ms[-1]} 八度修正 {o} 音準差 {np.median([abs(r[3]) for r in res])*100:.0f} 分 量不準 {bad} 平均長 {np.mean([len(r[2]) for r in res])/SR:.1f}s',flush=True);return res
if __name__=='__main__':
    B=pickle.load(open('bank.pkl','rb')) if os.path.exists('bank.pkl') else {}
    for n in sys.argv[1:] or INS:
        if os.path.isdir(INS[n][0]):
            r=build(n)
            if r:B[n]=r
    pickle.dump(B,open('bank.pkl','wb'),4)
