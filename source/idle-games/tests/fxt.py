# every small sound in turn, over the band and alone: python3 fxt.py isle3 [seconds into the tune]  -> /tmp/fx_isle3_mix.wav /tmp/fx_isle3_solo.wav
import os,sys,threading,http.server,functools,base64,json,numpy as np,soundfile as sf
from playwright.sync_api import sync_playwright
exec(open(os.path.dirname(os.path.abspath(__file__))+'/snd.py').read().split('with sync_playwright()')[0].split("g=sys.argv[1]")[0]); g=sys.argv[1]; at=float(sys.argv[2]) if len(sys.argv)>2 else 0
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='out/'+g));threading.Thread(target=srv.serve_forever,daemon=True).start()
REC=open(os.path.dirname(os.path.abspath(__file__))+'/snd.py').read().split('REC="""')[1].split('"""')[0]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=cx.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html');pg.evaluate(REC);pg.wait_for_function("()=>!!(__k.ready||!document.getElementById('load'))",timeout=60000);pg.wait_for_timeout(1500);pg.evaluate("at=>{__k.paused=true;Kit.Snd.pos=at}",at);pg.touchscreen.tap(195,300);pg.wait_for_timeout(2500)
    for mode in('mix','solo'):
        r=pg.evaluate("""async m=>{const S=Kit.Snd,c=S.ctx,W=ms=>new Promise(r=>setTimeout(r,ms));if(m==='solo'){S.mg.gain.cancelScheduledValues(c.currentTime);S.mg.gain.value=0}__r.length=0;const t0=c.currentTime,p0=S.where(),ev=[];await W(300);const N=S.note,P=S.put;S.put=function(k,v=1,at=0,rate=1){ev.push([k,+(c.currentTime+at-t0).toFixed(3),+v.toFixed(2),+rate.toFixed(3),+S.where(at).toFixed(3)]);return P.call(this,k,v,at,rate)};
          for(let i=0;i<5;i++){S.buy(i);await W(420)}await W(600);for(let i=0;i<38;i++){S.buy(i);await W(80)}await W(700);S.mile();await W(1900);S.fresh();await W(3000);S.gift();await W(900);for(let i=0;i<4;i++){S.poke();await W(260)}await W(400);S.boom(.4);await W(900);if(S.o.fx.song){S.song0=1;S.hit('song',1,1)&&S.duck(.3,5.2);await W(7000)}if(S.o.fx.wh){S.hit('wh',.8,2);await W(1600);S.hit('elise',.8,1)&&S.duck(.5,2.4);await W(3300)}S.put=P;const n=__r.length*4096,a=new Float32Array(n*2);__r.forEach((q,i)=>{for(let j=0;j<4096;j++){a[(i*4096+j)*2]=q[0][j];a[(i*4096+j)*2+1]=q[1][j]}});const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return[btoa(s),c.sampleRate,ev,p0,S.busy,(c.currentTime-t0)]}""",mode)
        x=np.frombuffer(base64.b64decode(r[0]),np.float32).reshape(-1,2)*2;sf.write(f'/tmp/fx_{g}_{mode}.wav',x,int(r[1]));ev=r[2];print(g,mode,'sec',round(len(x)/r[1],1),'of',round(r[5],1),'peak',round(float(20*np.log10(abs(x).max())),1),'still sounding',r[4],'events',len(ev))
        if mode=='solo':
            o=json.load(open(f'snd/{g}/idx.json'));B=np.array(o['beat']);N='C C# D Eb E F F# G Ab A Bb B'.split()
            def ph(t): i=min(len(B)-2,int(np.searchsorted(B,t,'right'))-1); return (t-B[i])/(B[i+1]-B[i])*o['div']
            run=[e for e in ev if e[0][0]=='r'][10:]; print('  hold: beats off (in small beats):',[round(ph(e[4])-round(ph(e[4])),2) for e in run[:14]])
            bad=0
            for k,t,v,rt,w in ev:
                if k[0] in 'rhs' and k[1:].isdigit():
                    m=int(k[1:])+round(12*np.log2(rt)); c=[q for q in o['ch'] if q[0]<=w+.25][-1][1]; c0=[q for q in o['ch'] if q[0]<=max(0,w-.6)][-1][1]; bad+= m%12 not in c and m%12 not in c0
            print('  notes',sum(k[0] in 'rhs' and k[1:].isdigit() for k,*_ in ev),'outside the chord',bad); print('  ',[f"{e[0]}@{e[1]}" for e in ev if e[1]<3.2])
    print(er[:3]);b.close()
