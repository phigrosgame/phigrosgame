# 平面版房間：先抹平細節，再壓成少少幾個顏色
import numpy as np,json
from PIL import Image,ImageFilter
im=Image.open('../../rm.png').convert('RGBA');R=json.load(open('../../rm.json'));A=np.array(im);O=A.copy()
from scipy import ndimage as ND
def torch(f):
    L,k=ND.label(f,np.ones((3,3)));o=np.zeros_like(f)
    for i,sl in enumerate(ND.find_objects(L)):
        q=L[sl]==i+1;h,w=q.shape
        if 5<=q.sum()<=46 and h>=w*.9 and w<=8:o[sl]|=q
    return o
def flat(a,n,shop):
    p=Image.fromarray(a[...,:3]);m=np.array(p.filter(ImageFilter.MedianFilter(3)));a0=np.array(p);p=Image.fromarray((a0*.45+m*.55).astype('uint8'));c=np.array(p).astype('f4')/255;h,w=c.shape[:2]
    l=c.max(2,keepdims=True);mnv=c.min(2,keepdims=True);r0=a[...,:3].astype('f4')/255;l0=r0.max(2);fire=(l0>.86)&((l0-r0.min(2))>.35);fire[int(h*.62):]=False
    g=c.mean(2,keepdims=True);y=np.linspace(0,1,h)[:,None,None]
    d=(g+(c-g)*(.95 if shop else .78))**1.15*np.array([.60,.54,.76],'f4')*(1.15 if shop else .66)
    fl=(y>.62)*(.0 if shop else 1.);gg=d.mean(2,keepdims=True)
    d=d*(1-fl)+(gg*.45*np.array([.95,.85,1.2],'f4')+.075*np.array([1,.82,1.35],'f4')+d*.18)*fl
    fire=torch(fire);b=np.where(fire[...,None],np.minimum(1,r0*1.02),d)
    q=Image.fromarray((np.clip(b,0,1)*255).astype('uint8')).quantize(20 if not shop else 26,method=0,dither=0).convert('RGB')
    o=a.copy();e=np.array(q);r1=(np.round(np.clip(r0*1.02,0,1)*8)/8*255).astype('uint8');e[fire]=r1[fire];o[...,:3]=e;return o
for n,(x,y,w,h) in {k:v[:4] for k,v in R.items()}.items():O[y:y+h,x:x+w]=flat(A[y:y+h,x:x+w],n,n[0]!='r' and n!='lot')
Image.fromarray(O).save('rm_f.png');Image.fromarray(O).convert('RGB').save('/tmp/rm.png')
