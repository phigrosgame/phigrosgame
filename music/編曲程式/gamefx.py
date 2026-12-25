from fx import *
import base64,json,io
def out(x,sec,g=.8):
    x=x[:int(sec*SR)].copy();n=int(min(.12,sec*.4)*SR);x[-n:]*=np.linspace(1,0,n)[:,None]**1.4;x=np.tanh(x/np.abs(x).max()*1.5);m=x.mean(1);m=resample_poly(m,1,2);m=m/np.abs(m).max()*g
    b=io.BytesIO();sf.write(b,m,SR//2,format='WAV',subtype='PCM_16');return base64.b64encode(b.getvalue()).decode()
from scipy.signal import resample_poly
D={}
for i in range(3):
    r=(1,.93,1.08)[i]
    D[f'a{i}']=out(cat((0,swish(.05,1500,6500,.3)),(.012,pitch(high(pk('anvS'),600),1.15*r)*.42),(.012,pitch(pk('brkS'),r)*.4),(.012,pitch(pk('bdT'),1.6*r)*.75)),.34)
for i in range(2):
    r=(1,.92)[i]
    D[f'b{i}']=out(cat((0,pitch(pk('bdT'),1.25*r)*1.1),(.004,pitch(pk('caF'),.8*r)*.6),(0,low(pk('cl2'),2500)*.4)),.36)
    D[f'c{i}']=out(cat((0,pitch(pk('wbF'),.8*r)*.7),(0,pitch(pk('frLM'),1.1*r)*.9)),.26)
    D[f'd{i}']=out(cat((0,swish(.06,600,2800,.4)),(.015,pitch(pk('frS'),r)*.9),(.015,low(pk('rs'),3500)*.35)),.3)
    D[f's{i}']=out(swish(.12,800*r,4200*r,.8),.13)
D['ko']=out(cat((0,pitch(pk('frLM'),.72)),(0,low(pk('bdT'),400)*.5)),.3)
D['big']=out(cat((0,pitch(pk('bdL'),1.0)),(0,pitch(pk('tomL'),.8)*.6),(.01,pitch(pk('caF'),.6)*.4)),.8)
D['warn']=out(cat((0,pitch(pk('ti1'),1)*.7),(.17,pitch(pk('ti2'),1))),.6)
D['m8']=base64.b64encode(open('m8.mp3','rb').read()).decode()
json.dump(D,open('game_snd.json','w'));print({k:len(v)//1024 for k,v in D.items()})
