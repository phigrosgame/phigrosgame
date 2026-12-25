# what does it sound like to a model that has heard a lot of music with descriptions? python3 clap.py files...
import sys,torch,numpy as np,soundfile as sf,torchaudio
from transformers import ClapModel,ClapProcessor
torch.set_num_threads(2); N='laion/clap-htsat-unfused'
M=ClapModel.from_pretrained(N).eval(); Pz=ClapProcessor.from_pretrained(N)
SETS={'style':['traditional Chinese festival music with gongs and drums','Chinese erhu and guzheng music','Taiwanese night market street music','Latin cha-cha dance music','gypsy jazz with acoustic guitars','1960s Taiwanese enka pop ballad with accordion and saxophone','city pop funk with electric piano and slap bass','lo-fi hip hop beats with Chinese instruments','electronic dance music with Chinese instruments','video game background music','orchestral film music'],'mood':['happy and lively','relaxing and calm','sad and melancholic','aggressive and loud','boring and repetitive','festive and exciting'],'quality':['a professional studio recording','a cheap MIDI file with fake instruments','a live band recording','an amateur computer generated melody']}
T={}
for k,L in SETS.items():
    with torch.no_grad(): o=M.get_text_features(**Pz(text=['This is a sound of '+x+'.' if k!='style' else x for x in L],return_tensors='pt',padding=True)); o=o if torch.is_tensor(o) else o.pooler_output; T[k]=torch.nn.functional.normalize(o,dim=-1)
for f in sys.argv[1:]:
    x,sr=sf.read(f,dtype='float32',always_2d=True); x=torchaudio.functional.resample(torch.tensor(x.mean(1)),sr,48000).numpy(); n=480000; seg=[x[i:i+n] for i in range(0,max(1,len(x)-n//2),n)]
    with torch.no_grad(): i=Pz(audio=seg,sampling_rate=48000,return_tensors='pt') if 'audio' in Pz.__call__.__code__.co_varnames else Pz(audios=seg,sampling_rate=48000,return_tensors='pt'); a=M.get_audio_features(**i); a=a if torch.is_tensor(a) else a.pooler_output; a=torch.nn.functional.normalize(a,dim=-1)
    print('==',f)
    for k,L in SETS.items():
        s=(a@T[k].T).mean(0); p=torch.softmax(s*M.logit_scale_a.exp().clamp(max=30),0); o=p.argsort(descending=True)[:4]; print('  ',k,' | '.join(f'{L[j]} {p[j]*100:.0f}%' for j in o))
