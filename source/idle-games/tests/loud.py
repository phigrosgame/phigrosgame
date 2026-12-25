# how loud is a game really?  python3 loud.py isle3 fair3 dust
import sys
from playwright.sync_api import sync_playwright
from shot import open_page
JS="""async()=>{const S=Kit.Snd,out={};const AC=window.AudioContext;
const run=async(sec,fn)=>{const oc=new OfflineAudioContext(2,44100*sec,44100);window.AudioContext=function(){return oc};S.ctx=null;S.last={};S.on=true;S.start();const can=S.can;S.can=()=>true;try{fn(oc)}finally{S.can=can}const b=await oc.startRendering();S.ctx=null;window.AudioContext=AC;return b};
const lufs=async(b,hp)=>{const o=new OfflineAudioContext(2,b.length,44100),s=o.createBufferSource();s.buffer=b;const a=o.createBiquadFilter();a.type='highshelf';a.frequency.value=1500;a.gain.value=4;const h=o.createBiquadFilter();h.type='highpass';h.frequency.value=hp||38;h.Q.value=.5;s.connect(a);a.connect(h);h.connect(o.destination);s.start();const r=await o.startRendering();const L=r.getChannelData(0),R=r.getChannelData(1),B=17640,v=[];for(let i=0;i+B<=L.length;i+=B/4|0){let m=0;for(let j=i;j<i+B;j++)m+=L[j]*L[j]+R[j]*R[j];v.push(m/B)}const g=v.filter(x=>-0.691+10*Math.log10(x+1e-12)>-70);let m=g.reduce((a,b)=>a+b,0)/(g.length||1);const k=g.filter(x=>x>m*0.1);m=k.reduce((a,b)=>a+b,0)/(k.length||1);return +( -0.691+10*Math.log10(m+1e-12)).toFixed(1)};
const peak=b=>{let p=0;for(let c=0;c<2;c++)for(const x of b.getChannelData(c))p=Math.max(p,Math.abs(x));return +(20*Math.log10(p+1e-9)).toFixed(1)};
const m=await run(24,()=>{let t=.2,i=0;while(t<23)t+=S.mus(S,t,i++)});out.music={lufs:await lufs(m),phoneSpeaker:await lufs(m,350),peak:peak(m)};
for(const k of ['buy','poke','mile','fresh','gift','boom']){const b=await run(1.6,()=>S[k]());out[k]={lufs:await lufs(b),phoneSpeaker:await lufs(b,350),peak:peak(b)}}
return out}"""
with sync_playwright() as p:
    for g in sys.argv[1:]:
        b,pg,er=open_page(p,g,390,844,1,wait=2500)
        if g=='fair3': pg.evaluate("()=>{const e=__k.eco;for(let i=0;i<6;i++)e.st[i].d[0]=10;e.dirty=true}")
        r=pg.evaluate(JS);print(g)
        for k,v in r.items(): print('  ',k,v)
        print(er[:3]);b.close()
