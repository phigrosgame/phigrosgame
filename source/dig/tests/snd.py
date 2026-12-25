from playwright.sync_api import sync_playwright
from tour import BOT
import time
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    pg=b.new_page(viewport={'width':412,'height':800});er=[];pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.goto('file://'+__import__('os').path.abspath('index.html'));pg.wait_for_timeout(500)
    for tag,stop in (('layer 1',[0,.3]),('layer 5',[4,.4]),('layer 9',[8,.4])):
        pg.evaluate("()=>{__dig.paused=true}");pg.evaluate("a=>("+BOT+")(400000,a)",stop);pg.evaluate("()=>{__dig.paused=false;__dig.Snd.start()}");pg.wait_for_timeout(400)
        r=pg.evaluate("""()=>new Promise(res=>{const S=__dig.Snd,c=S.ctx;if(!c)return res('no ctx');const a=c.createAnalyser();a.fftSize=2048;S.out.connect(a);const d=new Float32Array(2048);let pk=0,sum=0,n=0;const t0=performance.now();const f=()=>{a.getFloatTimeDomainData(d);for(const v of d){pk=Math.max(pk,Math.abs(v));sum+=v*v;n++}if(performance.now()-t0<9000)setTimeout(f,40);else res({state:c.state,peak:+pk.toFixed(2),rms:+Math.sqrt(sum/n).toFixed(3)})};f()})""")
        print(tag,r)
    print(er);b.close()
