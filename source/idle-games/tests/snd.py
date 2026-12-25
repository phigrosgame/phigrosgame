# real finger touches on a phone-sized page, and what then really comes out of the speaker: python3 snd.py isle3 40  -> /tmp/snd_isle3.wav
import sys,threading,http.server,functools,base64,json,numpy as np,soundfile as sf,time
from playwright.sync_api import sync_playwright
g=sys.argv[1];sec=float(sys.argv[2]) if len(sys.argv)>2 else 30;pre=sys.argv[3] if len(sys.argv)>3 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='out/'+g));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/index.html'
REC="""()=>{const S=Kit.Snd,W=S.wire;window.__r=[];window.__log=[];const T=()=>+(performance.now()/1000).toFixed(2);S.wire=function(c){W.call(this,c);__log.push(['wire',T(),c.state,c.sampleRate]);const p=c.createScriptProcessor(4096,2,2);p.onaudioprocess=e=>{const a=e.inputBuffer;__r.push([a.getChannelData(0).slice(),a.getChannelData(1).slice()])};this.out.connect(p);p.connect(c.destination);c.onstatechange=()=>__log.push(['state',T(),c.state])};const P=S.play;S.play=function(){const b=!!this.src;P.call(this);if(!b&&this.src)__log.push(['music',T()])};const H=S.hit;S.hit=function(k,...a){const r=H.call(this,k,...a);if(r)__log.push([k,T()]);return r}}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);cx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36');pg=cx.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.on('console',lambda m:m.type in('error','warning') and er.append(m.text[:200]));rq=[];pg.on('response',lambda r:rq.append((r.url.split('/')[-1],r.status)))
    pg.goto(url);pg.evaluate(REC)
    for i in range(60):
        pg.wait_for_timeout(500)
        if pg.evaluate("()=>!!(__k.ready||!document.getElementById('load'))"):break
    print('ready after',(i+1)/2,'s',rq);pg.wait_for_timeout(1500);print('raw',pg.evaluate("()=>Object.entries(Kit.Snd.raw).map(([k,v])=>[k,v&&v.byteLength])"),'ctx before any touch:',pg.evaluate("()=>!!Kit.Snd.ctx"))
    if pre:pg.evaluate(pre)
    cd=cx.new_cdp_session(pg)
    def tap(x,y,hold=.05):
        cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});pg.wait_for_timeout(int(hold*1000));cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    t0=time.time();n=0;print('first touch',pg.evaluate("()=>+(performance.now()/1000).toFixed(2)"))
    while time.time()-t0<sec:
        q=pg.evaluate("()=>{const o=document.querySelector('#over.on button.yes, #over.on button');if(o){const r=o.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}const c=[...document.querySelectorAll('#tray .t.ok')].filter(e=>!e.hidden);if(c.length&&Math.random()<.75){const r=c[Math.random()*c.length|0].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}return[195+Math.random()*120-60,330+Math.random()*120-60]}")
        tap(*q);n+=1;pg.wait_for_timeout(420)
    out=pg.evaluate("()=>{const n=__r.length*4096,a=new Float32Array(n*2);__r.forEach((q,i)=>{for(let j=0;j<4096;j++){a[(i*4096+j)*2]=q[0][j];a[(i*4096+j)*2+1]=q[1][j]}});const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return[btoa(s),Kit.Snd.ctx.sampleRate,__log]}")
    x=np.frombuffer(base64.b64decode(out[0]),np.float32).reshape(-1,2);sf.write(f'/tmp/snd_{g}.wav',x,int(out[1]));log=out[2];print([q for q in log if q[0] in('wire','state','music')][:8]);from collections import Counter;print(Counter(q[0] for q in log if q[0] not in('wire','state','music')));print('taps',n,'peak',round(float(20*np.log10(abs(x).max()+1e-9)),1),'len',round(len(x)/out[1],1));print('errors',er[:6])
    # away and back again
    pg.evaluate("()=>{__k.save&&0;Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}");pg.wait_for_timeout(500);a=pg.evaluate("()=>Kit.Snd.ctx.state");pg.evaluate("()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}");pg.wait_for_timeout(600);print('hidden ->',a,' back ->',pg.evaluate("()=>[Kit.Snd.ctx.state,!!Kit.Snd.src]"))
    # a phone that takes the sound away and does not give the old one back
    pg.evaluate("()=>{const c=Kit.Snd.ctx;c.suspend();c.resume=()=>new Promise(()=>{})}");pg.wait_for_timeout(300)
    for i in range(4):tap(195,330);pg.wait_for_timeout(250)
    pg.wait_for_timeout(800);print('after a dead one:',pg.evaluate("()=>[Kit.Snd.ctx.state,!!Kit.Snd.src,Kit.Snd.pos]"))
    b.close()
