# short, high, quiet button sounds that sit above the music (all of it high-passed, 70 to 150 ms): python3 clicks.py -> clicks.pkl (and clicks/*.wav to listen to)
# the player picked 1 木魚 3 響棒 4 小鈴 5 三角鐵 6 硬幣 (彈指, 算盤珠, 鍋鏟 were left out, but are still made here)
import numpy as np, soundfile as sf, json, glob, os, pickle
from scipy.signal import butter, sosfilt, resample_poly
SR=44100; I=os.environ.get('RECORDINGS',os.path.dirname(os.path.abspath(__file__))+'/recordings').rstrip('/')+'/'; V=I+'VCSL/Idiophones/Struck Idiophones/'; B=I+'new/body_percussion/Samples/body/'; os.makedirs('clicks',exist_ok=True); OUT={}
def load(f):
    x,sr=sf.read(f,dtype='float64',always_2d=True); x=x.mean(1)
    if sr!=SR: x=resample_poly(x,SR,sr)
    e=np.abs(x); i=int(np.argmax(e>e.max()*.08)); return x[max(0,i-20):]
def shift(x,st):  # pitch by resampling (shorter when higher)
    if not st: return x
    r=2**(st/12); n=int(len(x)/r); return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def hp(x,f,o=4): return sosfilt(butter(o,f,'hp',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'lp',fs=SR,output='sos'),x)
def env(x,L,tau):
    n=int(L*SR); y=np.zeros(n); m=min(n,len(x)); y[:m]=x[:m]; t=np.arange(n)/SR; y*=np.exp(-t/tau); f=int(.012*SR); y[-f:]*=np.linspace(1,0,f); return y
def mix(*parts):  # (signal, delay seconds, gain)
    n=max(int(d*SR)+len(s) for s,d,g in parts); y=np.zeros(n)
    for s,d,g in parts: i=int(d*SR); y[i:i+len(s)]+=s*g
    return y
def norm(x,r=.02,pk=.3): return x*min(r/np.sqrt((x**2).mean()),pk/np.abs(x).max())
def st(x): return np.stack([x,x],1)  # same on both sides: a phone's one speaker adds them, and any delay would cut the highs
C=[]
def add(id,name,desc,vs):
    for i,v in enumerate(vs): x=st(norm(v)).astype(np.float32); OUT[f'c_{id}{i}']=x; sf.write(f'clicks/{id}{i}.wav',x,SR,subtype='PCM_16')
    C.append({'id':id,'name':name,'desc':desc,'n':len(vs),'len':round(max(len(v) for v in vs)/SR,3)})
g=lambda p: sorted(glob.glob(p))
wb=[load(f) for f in g(V+'Woodblock/wood_click_pp*')+g(V+'Woodblock/wood_click_mp*')][:3]
add('wood','高音木魚','叩、叩，乾淨的木頭聲',[env(hp(shift(x,5),900),.09,.025) for x in wb])
sn=[load(f) for f in g(B+'snap_[lr]_rr[12].wav')][:3]
add('snap','彈指','喀，最輕最短',[env(hp(x,1500),.08,.02) for x in sn])
cl=[load(f) for f in g(V+'Claves/Claves2_Hit_v[12]_*')+g(V+'Claves/Claves1_Hit_v2_*')]
add('clave','響棒','嗒，硬一點、比較亮',[env(hp(shift(x,3),1200),.07,.018) for x in cl])
gl={'G6':load(g(V+'Glockenspiel/glock_soft_G6*')[0]),'C7':load(g(V+'Glockenspiel/glock_soft_C7*')[0])}
add('bell','高音小鈴','叮，很高、很快收掉',[env(hp(gl['G6'],1500),.13,.04),env(hp(gl['C7'],1500),.13,.04),env(hp(shift(gl['G6'],5),1500),.13,.04)])
tr=[load(f) for f in g(V+'Triangles/Triangle1_HitM_v1_*')+g(V+'Triangles/Triangle1_Hit_v1_rr1*')][:3]
add('tri','三角鐵輕敲','鈴，有一點尾巴但很快停',[env(hp(x,2000),.15,.045) for x in tr])
c7=gl['C7']
add('coin','硬幣','鏘鏘，兩個高音很快連著',[mix((env(hp(c7,1800),.06,.02),0,1),(env(hp(shift(c7,7),1800),.1,.03),.035,.9)),mix((env(hp(shift(c7,2),1800),.06,.02),0,1),(env(hp(shift(c7,9),1800),.1,.03),.035,.9))])
add('abacus','算盤珠','喀啦，兩下很快的木頭聲',[mix((env(hp(shift(wb[0],7),1200),.05,.012),0,1),(env(hp(shift(cl[0],5),1200),.06,.015),.032,.8)),mix((env(hp(shift(cl[1],5),1200),.05,.012),0,1),(env(hp(shift(wb[1],7),1200),.06,.015),.03,.8))])
cb=[load(f) for f in g(V+'Cowbells/Cowbell1_Muted_v*')+g(V+'Cowbells/Cowbell2_Muted_v2*')]
add('pan','鍋鏟敲鐵板','鏗，金屬但是悶悶的、很短',[env(hp(shift(x,7),1500),.08,.02) for x in cb])
pickle.dump(OUT,open('clicks.pkl','wb')); print(json.dumps(C,ensure_ascii=False))
