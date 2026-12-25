const A=require('../art.js'),fs=require('fs');
const ids=Object.keys(A.O);const items=ids.map(i=>[i,A.get(i)]);
const sm=[['dw0',A.str(A.DW[0])],['dw1',A.str(A.DW[1])],['dw2',A.str(A.DW[2])],['kid',A.str(A.KID[0])],['mole',A.str(A.MOLE[0])],['gob',A.str(A.GOB[0])],['bomb',A.str(A.BOMB[0])],['drill',A.drillSpr(0)],['gol0',A.golemSpr(0)],['gol1',A.golemSpr(1)],['w0',A.wormSpr(0)],['w1',A.wormSpr(1)],['dr0',A.dragonSpr(0)],['dr1',A.dragonSpr(1)]];
const all=sm.concat(items),WW=640;let x=4,y=4,rh=0;const pos=[];
for(const [n,s] of all){if(x+s.w+6>WW){x=4;y+=rh+6;rh=0}pos.push([s,x,y]);x+=s.w+6;rh=Math.max(rh,s.h)}
const HH=y+rh+6,buf=Buffer.alloc(WW*HH*3);for(let i=0;i<WW*HH;i++){buf[i*3]=74;buf[i*3+1]=54;buf[i*3+2]=44}
for(const [s,ox,oy] of pos)for(let j=0;j<s.h;j++)for(let i=0;i<s.w;i++){const p=s.px[j*s.w+i];if(!p)continue;const o=((oy+j)*WW+ox+i)*3;buf[o]=p&255;buf[o+1]=p>>8&255;buf[o+2]=p>>16&255}
fs.writeFileSync('sheet.ppm',Buffer.concat([Buffer.from(`P6 ${WW} ${HH} 255\n`),buf]));console.log(WW,HH);
