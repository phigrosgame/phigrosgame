# the night market's two tunes -> what the game loads: python3 pack2.py   (needs sfx2.pkl and clicks.pkl; the music comes from the library's mp3, so no recordings are needed)
# the taps play short clicks (clicks.py), the ones the player picked: CLICK says which kind of tap plays which
# writes source/idle-games/snd/fair3/: music.mp3 fx.mp3 (夜市-4-深夜收攤, the default), music2.mp3 fx2.mp3 (夜市-2-國風電音), idx.json with both
import pickle,json,subprocess,os,numpy as np,soundfile as sf
HERE=os.path.dirname(os.path.abspath(__file__)); SR=44100; X=pickle.load(open('sfx2.pkl','rb')); CK=pickle.load(open('clicks.pkl','rb')); P=json.load(open('plan.json'))
TUNES=(('n4','夜市-4-深夜收攤','深夜收攤',91.42857,'',{'lohi':[64,85],'slow':.07,'loud':[.8,.7]}),
       ('n2','夜市-2-國風電音','國風電音',82.5,'2',{'lohi':[64,85],'brass':1,'loud':[.62,.5]}))
def ff(src,dst,br): subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',src,'-map_metadata','-1','-c:a','libmp3lame','-b:a',br,'-joint_stereo','1','-write_xing','0','-id3v2_version','0',dst],check=True)
CLICK={'earn':'bell','buy':'coin','poke':'wood','knock':'clave','spark':'tri'}  # tapping the street 小鈴, buying 硬幣, tabs 木魚, side buttons 響棒, the shine on a feast 三角鐵
CN={k:sum(1 for q in CK if q.startswith('c_'+k) and q[len('c_'+k):].isdigit()) for k in set(CLICK.values())}
d=f'{HERE}/../../source/idle-games/snd/fair3'; os.makedirs(d,exist_ok=True); out=[]
for g,lib,name,L,suf,extra in TUNES:
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',f'{HERE}/../{lib}.mp3','-ar',str(SR),'-ac','2','/tmp/lib.wav'],check=True); x,_=sf.read('/tmp/lib.wav',dtype='float32')
    n=int(round(L*SR)); a=int(.01*SR); y=x[:n].copy(); y[:a]=x[n:n+a]  # the library's file is the loop, its first quarter second again, and a 10 ms fade in: take the clean copy of the start
    p=int(.7*SR); sf.write('/tmp/m.wav',np.concatenate([y[-p:],y,y[:p]]),SR,subtype='PCM_16'); ff('/tmp/m.wav',f'{d}/music{suf}.mp3','112k')
    lead=np.zeros((int(.12*SR),2),np.float32); i0=int(.03*SR); lead[i0:i0+60]=(.5*np.sin(np.arange(60)/60*3*2*np.pi)*np.hanning(60))[:,None]; mark=float((i0+np.argmax(abs(lead[i0:i0+60,0])))/SR)  # one tick that is never played: it tells the page how late its decoder is
    parts=[lead]; at=.12; idx={}
    for k,c in {**X[g],**{q:v for q,v in CK.items() if q[2:].rstrip('0123456789') in CN}}.items(): parts+=[c.astype(np.float32),np.zeros((int(.09*SR),2),np.float32)]; idx[k]=[round(at,4),round(len(c)/SR,3)]; at=sum(len(q) for q in parts)/SR
    sf.write('/tmp/f.wav',np.concatenate(parts),SR,subtype='PCM_16'); ff('/tmp/f.wav',f'{d}/fx{suf}.mp3','96k')
    out.append({'name':name,'mark':round(mark,5),'from':.45,'len':round(len(y)/SR,5),**P[g],**extra,'click':CLICK,'cn':CN,'fx':idx,'files':[f'fx{suf}.mp3',f'music{suf}.mp3']})
    print(g,name,'music',os.path.getsize(f'{d}/music{suf}.mp3')//1024,'KB  fx',os.path.getsize(f'{d}/fx{suf}.mp3')//1024,'KB',round(len(y)/SR,3),'s')
json.dump({'tunes':out},open(d+'/idx.json','w'),separators=(',',':'),ensure_ascii=False)
