# try mixes of one piece without playing it again, and ask the two listeners: python3 vary.py n3 "name: python statements" ...
import sys,importlib,os
from eng2 import *
import torch,torchaudio
from transformers import ClapModel,ClapProcessor
from audiobox_aesthetics.infer import initialize_predictor
torch.set_num_threads(2)
N_='laion/clap-htsat-unfused'; Mo=ClapModel.from_pretrained(N_,local_files_only=True).eval(); Pz=ClapProcessor.from_pretrained(N_,local_files_only=True); AX=initialize_predictor()
QL=['a professional studio recording','a live band recording','a cheap MIDI file with fake instruments','an amateur computer generated melody']
with torch.no_grad(): o=Mo.get_text_features(**Pz(text=['This is a sound of '+x+'.' for x in QL],return_tensors='pt',padding=True)); o=o if torch.is_tensor(o) else o.pooler_output; TQ=torch.nn.functional.normalize(o,dim=-1)
def ask(x):
    y=torchaudio.functional.resample(torch.tensor(x.mean(1)),SR,48000).numpy(); n=480000; seg=[y[i:i+n] for i in range(0,max(1,len(y)-n//2),n)]
    with torch.no_grad(): a=Mo.get_audio_features(**Pz(audio=seg,sampling_rate=48000,return_tensors='pt')); a=a if torch.is_tensor(a) else a.pooler_output; a=torch.nn.functional.normalize(a,dim=-1)
    p=torch.softmax((a@TQ.T).mean(0)*30,0); z=torch.tensor(x.T); k=SR*10; r=AX.forward([{'path':z[:,i:i+k],'sample_rate':SR} for i in range(0,z.shape[1]-k//2,k*2)]); return [int(round(float(q)*100)) for q in p],round(float(np.mean([q['CE'] for q in r])),2),round(float(np.mean([q['PQ'] for q in r])),2)
if __name__=='__main__':
    m=importlib.import_module(sys.argv[1]); base={t.name:(t.L.copy(),t.R.copy(),t.gain,list(t.eq),t.rev) for t in m.S.T}; TT={t.name:t for t in m.S.T}
    print('            studio live midi amateur | enjoy quality')
    for s in ['as it is:']+sys.argv[2:]:
        k,c=s.split(':',1); c=c.strip()
        for t in m.S.T: L,R,g,e,rv=base[t.name]; t.L=L.copy(); t.R=R.copy(); t.eq=list(e); t.rev=rv
        MIX,MAS=dict(m.MIX),dict(m.MAS); G=lambda n,db: [setattr(TT[x],a,getattr(TT[x],a)*np.float32(10**(db/20))) for x in n.split(',') for a in ('L','R')]
        exec(c,dict(globals(),m=m,T=TT,G=G,MIX=MIX,MAS=MAS)); L,R=m.S.mix(**MIX); q=int(m.S.PRE*SR); n=int(m.END*SR); L,R,_=master(L[q:q+n],R[q:q+n],**MAS); x=np.stack([L,R],1); print(f'{k:24}',*ask(x),flush=True)
