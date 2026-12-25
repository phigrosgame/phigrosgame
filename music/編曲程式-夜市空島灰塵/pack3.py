# 空島 and 灰塵 get the night market's short clicks: python3 pack3.py   (needs clicks.pkl; no recordings)
# it keeps each game's tune and its fx.mp3 as they are, and adds the clicks at the end of fx.mp3, so idx.json gains c_* entries, click and cn
# safe to run again: whatever came after the game's own sounds is cut off first
import pickle,json,subprocess,os,numpy as np,soundfile as sf
HERE=os.path.dirname(os.path.abspath(__file__)); SR=44100; CK=pickle.load(open('clicks.pkl','rb'))
CLICK={'earn':'bell','buy':'coin','poke':'wood','knock':'clave','spark':'tri'}  # the same as the night market (pack2.py): tapping 小鈴, buying 硬幣, tabs 木魚, side buttons 響棒, shine 三角鐵
CN={k:sum(1 for q in CK if q.startswith('c_'+k) and q[len('c_'+k):].isdigit()) for k in set(CLICK.values())}
for game in ('isle3','dust'):
    d=f'{HERE}/../../source/idle-games/snd/{game}'; o=json.load(open(d+'/idx.json'))
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',d+'/fx.mp3','-ar',str(SR),'-ac','2','/tmp/fx0.wav'],check=True); x,_=sf.read('/tmp/fx0.wav',dtype='float32')
    n=int(.1*SR); late=int(np.argmax(abs(x[:n,0])))-int(round(o['mark']*SR)); x=x[max(0,late):]  # the decoder's delay: take it off so the old offsets still hold
    own={k:v for k,v in o['fx'].items() if not k.startswith('c_')}; end=max(a+l for a,l in own.values())+.09; x=x[:int(end*SR)]
    parts=[x]; at=len(x)/SR; fx=dict(own)
    for k,c in CK.items():
        if k[2:].rstrip('0123456789') in CN: parts+=[c.astype(np.float32),np.zeros((int(.09*SR),2),np.float32)]; fx[k]=[round(at,4),round(len(c)/SR,3)]; at=sum(len(q) for q in parts)/SR
    sf.write('/tmp/fx1.wav',np.concatenate(parts),SR,subtype='PCM_16')
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i','/tmp/fx1.wav','-map_metadata','-1','-c:a','libmp3lame','-b:a','96k','-write_xing','0','-id3v2_version','0',d+'/fx.mp3'],check=True)
    o.update(fx=fx,click=CLICK,cn=CN); json.dump(o,open(d+'/idx.json','w'),separators=(',',':'),ensure_ascii=False)
    print(game,'decoder delay',late,'samples; fx',os.path.getsize(d+'/fx.mp3')//1024,'KB, clicks',sum(CN.values()))
