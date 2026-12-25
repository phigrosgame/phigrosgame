const ks=Object.keys(FairArt.F);const w=scene(230,0,20),T=performance.now();
ks.forEach((k,i)=>{const c=i%6,r=i/6|0,X=(c-2.5)*36,Y=r*46-88;/*screen*/const x=(X+Y/.643)/2,z=(Y/.643-X)/2;w.add(FairArt.thing(FairArt.F[k]()),x,0,z);});
w.lights();const T1=performance.now();R.begin();w.draw();R.end(w.list);return [ks.length,T1-T|0,performance.now()-T1|0,R.tri,R.px];
