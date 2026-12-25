# finished loops -> the library's mp3: the loop, then its first quarter second once more (go back to 0.1 s at length + 0.1 s): python3 export.py
import os,subprocess,numpy as np,soundfile as sf
HERE=os.path.dirname(os.path.abspath(__file__)); SR=44100
NAMES={'n1':'夜市-1-廟口鑼鼓','n2':'夜市-2-國風電音','n3':'夜市-3-復古那卡西','n4':'夜市-4-深夜收攤','n5':'夜市-5-霓虹街頭','night':'夜市-舊版-恰恰','city':'空島-圓舞曲','dust':'灰塵-鋼琴與樂團'}
for g,n in NAMES.items():
    if not os.path.exists(g+'_loop.wav'): print('no',g+'_loop.wav, run: python3 final.py',g); continue
    x,_=sf.read(g+'_loop.wav',dtype='float32'); y=np.concatenate([x,x[:SR//4]]); a,b=int(.01*SR),int(.08*SR); y[:a]*=np.linspace(0,1,a)[:,None]; y[-b:]*=np.linspace(1,0,b)[:,None]; sf.write('/tmp/x.wav',y,SR,subtype='PCM_16')
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i','/tmp/x.wav','-map_metadata','-1','-metadata','title='+n,'-c:a','libmp3lame','-b:a','192k',f'{HERE}/../{n}.mp3'],check=True); print(n,round(len(x)/SR,5),'秒')
