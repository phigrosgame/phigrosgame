# a second pair of ears: scores 10-second pieces of a recording for enjoyment, production quality and complexity (1..10)
import sys,torch,numpy as np,soundfile as sf,torchaudio,json
torch.set_num_threads(2)
from audiobox_aesthetics.infer import initialize_predictor
P=initialize_predictor()
def score(f,step=10):
    x,sr=sf.read(f,dtype='float32',always_2d=True); x=torch.tensor(x.T); n=int(sr*10); out=[]
    B=[{'path':x[:,i:i+n],'sample_rate':sr} for i in range(0,max(1,x.shape[1]-n//2),int(sr*step))]
    r=[]
    for k in range(0,len(B),4): r+=P.forward(B[k:k+4])
    return r
for f in sys.argv[1:]:
    r=score(f); m={k:round(float(np.mean([q[k] for q in r])),2) for k in r[0]}; print(f,'enjoy',m['CE'],'quality',m['PQ'],'complex',m['PC'],'useful',m['CU']); print('   enjoy by 10 s:',[round(q['CE'],1) for q in r]); print('   quality      :',[round(q['PQ'],1) for q in r])
