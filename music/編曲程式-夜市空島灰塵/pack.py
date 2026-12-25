# tune + short sounds -> what the game loads: python3 pack.py   (needs *_loop.wav and sfx.pkl)
import pickle,json,subprocess,os,numpy as np,soundfile as sf
HERE=os.path.dirname(os.path.abspath(__file__))
SR=44100; X=pickle.load(open('sfx.pkl','rb'))
for g,game,br in (('city','isle3','112k'),('dust','dust','112k')):  # the night market (fair3) now has two tunes: pack2.py makes its files
    d=f'{HERE}/../../source/idle-games/snd/{game}'; os.makedirs(d,exist_ok=True); x,_=sf.read(g+'_loop.wav',dtype='float32'); p=int(.7*SR); y=np.concatenate([x[-p:],x,x[:p]]); sf.write('/tmp/m.wav',y,SR,subtype='PCM_16')
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i','/tmp/m.wav','-map_metadata','-1','-c:a','libmp3lame','-b:a',br,'-joint_stereo','1','-write_xing','0','-id3v2_version','0',d+'/music.mp3'],check=True)
    lead=np.zeros((int(.12*SR),2),np.float32); i0=int(.03*SR); lead[i0:i0+60]=(.5*np.sin(np.arange(60)/60*3*2*np.pi)*np.hanning(60))[:,None]; mark=float((i0+np.argmax(abs(lead[i0:i0+60,0])))/SR)  # one tick that is never played: it tells the page how late its decoder is
    parts=[lead]; at=.12; idx={}
    for k,c in X[g].items(): parts+= [c.astype(np.float32),np.zeros((int(.09*SR),2),np.float32)]; idx[k]=[round(at,4),round(len(c)/SR,3)]; at=sum(len(q) for q in parts)/SR
    sf.write('/tmp/f.wav',np.concatenate(parts),SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i','/tmp/f.wav','-map_metadata','-1','-c:a','libmp3lame','-b:a','96k','-write_xing','0','-id3v2_version','0',d+'/fx.mp3'],check=True)
    json.dump({'mark':round(mark,5),'from':.45,'len':round(len(x)/SR,5),**json.load(open('plan.json'))[g],**{'city':{'lohi':[69,88],'loud':[.76,.72]},'night':{'lohi':[64,85],'brass':1,'loud':[.62,.5]},'dust':{'lohi':[67,88],'slow':.075,'loud':[.95,.82]}}[g],'fx':idx},open(d+'/idx.json','w'),separators=(',',':')); print(game,'music',os.path.getsize(d+'/music.mp3')//1024,'KB  fx',os.path.getsize(d+'/fx.mp3')//1024,'KB',round(len(x)/SR,2),'s')
