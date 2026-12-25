# after the download: mix the drum kit's microphones into one file per hit, and give two instruments names that can be read
import glob,os,re,numpy as np,soundfile as sf
I=os.environ.get('RECORDINGS',os.path.dirname(os.path.abspath(__file__))+'/recordings').rstrip('/')+'/'
b=I+'new/virtuosity_drums/Samples/'; o=I+'kit/'; [os.makedirs(I+k,exist_ok=True) for k in ('kit','rhodes','acchn')]
MIX={'kick':(.75,.5,1.0),'snare':(.8,.9,0),'hh':(.55,1.,0),'ride':(.5,1.,0),'crash':(.5,1.,0),'htom':(.9,.7,0),'ltom':(.9,.7,0)}
for d,(a,c,k) in MIX.items():
    for f in sorted(glob.glob(b+'mid/'+d+'/*.flac')):
        n=os.path.basename(f)[4:-5]; m=re.match(r'^([a-z0-9]+)_([a-z0-9]+)_?(?:vl(\d+))?(?:_rr(\d+))?$',n)
        if not m: print('?',n); continue
        art=m[2]; vl=int(m[3] or 1); rr=int(m[4] or 1); x,sr=sf.read(f,dtype='float32',always_2d=True); y=a*x; z,_=sf.read(b+'oh/'+d+'/oh_'+n+'.flac',dtype='float32',always_2d=True); y[:len(z)]+=c*z[:len(y)]
        if k: q,_=sf.read(b+'kickmic/'+d+'/kickmic_'+n+'.flac',dtype='float32',always_2d=True); y+=k*q[:len(y),:1]
        if not m[4]: # one long ladder of strengths: eight steps, the rest are takes
            top={'center':36,'offcenter':36,'crossstick':16,'muted':16,'halfopen':16,'stickshot2':16,'rimshot':12,'buzz':12,'flam':12,'stickshot1':8,'roll':5}.get(art,16)
            if d in('htom','ltom'): top=16 if art!='crossstick' else 10
            w=min(8,int((vl-1)/top*8)+1); rr=vl; vl=w
        os.makedirs(o+d+'_'+art,exist_ok=True); p=np.abs(y).max(); sf.write(f'{o}{d}_{art}/{d}_{art}_v{vl}_rr{rr}.wav',y/max(1.,p/.95),sr,subtype='PCM_16')
for f in glob.glob(I+'new/jlearman.jRhodes3d/jRhodes3d-mono/A_*.flac'):
    m=re.match(r'A_\d+__([A-G]\d)_(\d)\.flac',os.path.basename(f)); t=I+f'rhodes/EP_{m[1]}_v{m[2]}.flac'; os.path.lexists(t) or os.symlink(os.path.abspath(f),t)
for f in glob.glob(I+'new/button-accordion-HN/Button Accordion HN *.flac'):
    n=os.path.basename(f)[20:-5]; t=I+f'acchn/BA_{n}.flac'; os.path.lexists(t) or os.symlink(os.path.abspath(f),t)
print(sorted(os.listdir(o)),len(os.listdir(I+'rhodes')),sorted(os.listdir(I+'acchn')))
# the reed notes of the cha-cha come from a sound bank, every third key, soft and loud
if os.path.exists(I+'GeneralUser.sf2'):
    import tinysoundfont; os.makedirs(I+'acc',exist_ok=True); N='C C# D D# E F F# G G# A A# B'.split()
    for n in range(48,88,3):
        for v,vel in ((1,60),(2,110)):
            y=tinysoundfont.Synth(gain=-6.,samplerate=44100); y.program_select(0,y.sfload(I+'GeneralUser.sf2'),0,21); y.noteon(0,n,vel); a=np.frombuffer(bytes(y.generate(44100*4)),np.float32); y.noteoff(0,n); b_=np.frombuffer(bytes(y.generate(44100)),np.float32); sf.write(I+f'acc/acc_{N[n%12]}{n//12-1}_v{v}.wav',np.concatenate([a,b_]).reshape(-1,2),44100,subtype='FLOAT')
