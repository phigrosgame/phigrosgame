from eng import *
import soundfile as sf
PD.update({'anvS':(I+'Anvil',r'Hit[123]_v2',.5),'brkS':(I+'Brake Drum',r'Hammer.*_v2',.35),'wbF':(I+'Woodblock',r'wood_click_(f|mp)',.5),'caF':(I+'Cajon',r'hit3_fff|hit3_f|hit1_f_',.8),'cl2':(I+'Claps',r'SoloClap_vl[34]',.4),'bdT':(M+'Bass Drum 1',r'_v5_',1),'rs':(M+'Legacy Snares/drum3_marching',r'rimshot_f',.5)})
def swish(sec=.13,a=900,b=5200,g=.5):
    n=int(sec*SR);x=rng.standard_normal((n,2));t=np.linspace(0,1,n);o=np.zeros((n,2))
    for k in range(6):
        c=a*(b/a)**(k/5);w=np.exp(-((t-k/5)/.16)**2)[:,None];o+=sosfilt(butter(2,[c*.7,min(c*1.4,18000)],'band',fs=SR,output='sos'),x,axis=0)*w
    return o/np.abs(o).max()*g
def low(x,f):return sosfilt(butter(2,f,'low',fs=SR,output='sos'),x,axis=0)
def high(x,f):return sosfilt(butter(2,f,'high',fs=SR,output='sos'),x,axis=0)
def cat(*a):
    n=max(int(t*SR)+len(x) for t,x in a);o=np.zeros((n,2))
    for t,x in a:i=int(t*SR);o[i:i+len(x)]+=x
    return o
def pk(n):c=perc(n);return c[rng.integers(len(c))]
def one(k,big):
    r=rng.uniform(.94,1.07)*(0.84 if big else 1)
    if k==0:x=cat((0,swish(.1,1200,6500,.35)),(.05,pitch(high(pk('anvS'),500),1.12*r)*.55),(.05,pitch(pk('brkS'),r)*.4),(.05,pitch(pk('bdT'),1.5*r)*.7))  # 刀劍
    if k==1:x=cat((0,pitch(pk('bdT'),1.25*r)*1.1),(.004,pitch(pk('caF'),.8*r)*.6),(0,low(pk('cl2'),2500)*.4))                    # 重拳
    if k==2:x=cat((0,pitch(pk('wbF'),.8*r)*.8),(0,pitch(pk('frLM'),1.1*r)*.9))                                                      # 木頭
    if k==3:x=cat((0,swish(.12,500,2600,.45)),(.06,pitch(pk('frS'),r)*.9),(.06,low(pk('rs'),3500)*.35))                              # 輕快
    if big:x=cat((0,x),(.02,pitch(pk('bdL'),1.05)*.9))
    return x
R=ir(.9,9)
for k in range(4):
    o=np.zeros((int(4.2*SR),2));t=.1
    for j,(d,big) in enumerate([(.22,0),(.22,0),(.3,0),(.18,0),(.18,0),(.5,1),(.22,0),(.16,0),(.16,0),(.3,0),(.7,1)]):
        x=one(k,big)*(.9 if big else rng.uniform(.55,.8));i=int(t*SR);n=min(len(x),len(o)-i);o[i:i+n]+=x[:n];t+=d
    w=np.stack([fftconvolve(o[:,c],R[:,c])[:len(o)] for c in(0,1)],1)*.12;o=o+w;o=np.tanh(o/np.abs(o).max()*1.6);o*=.8/np.abs(o).max();o[-4000:]*=np.linspace(1,0,4000)[:,None];sf.write(f'x{k+1}.wav',o,SR)
