import os,json,sys
os.environ['FL']='2'
from r import *
import icons
from concurrent.futures import ThreadPoolExecutor
from PIL import ImageFilter
FR=[(0,0),(1,0),(-1,0),(0,1),(0,2)]
H=['war','arc','thi','monk','mag','nin','pri','bard','lan','bom','sum','wit','eng','sam','ang','drk','rea'];MN=['slime','bat','mush','bone','ghost','mimic','golem','eye','dragon','boss','drake','frog','turret']
J=[]
for i,n in enumerate(H):
    for ev in range(3):
        for k,(lg,at) in enumerate(FR):J.append((0,f'{n}{ev}_{k}',dict(kind=0,id=i,ev=ev,lg=lg,at=at,fx=k/3 if k<3 else .1,W=124,H=104,S=30,yaw=24,el=12)))
for k,(lg,at) in enumerate(FR):J.append((0,f'rec_{k}',dict(kind=0,id=17,ev=0,lg=lg,at=at,fx=0,W=110,H=90,S=28,yaw=24,el=12)))
SM=dict(slime=26,bat=27,mush=26,bone=28,ghost=29,mimic=26,golem=25,eye=28,dragon=22,frog=28,turret=28);SB=dict(slime=50,bat=46,mush=45,bone=45,ghost=46,mimic=47,golem=43,eye=47,dragon=43,boss=42,drake=44)
for n,S in SM.items():
    for k,(lg,at) in enumerate(FR):J.append((1,f'{n}_{k}',dict(kind=1,id=MN.index(n),lg=lg,at=at,fx=k/3 if k<3 else .15,W=110,H=90,S=S,yaw=36,el=12)))
for n,S in SB.items():
    for k,(lg,at) in enumerate(FR):J.append((1,f'B{n}_{k}',dict(kind=1,id=MN.index(n),lg=lg*.7,at=at,fx=k/3 if k<3 else .15,W=180,H=140,S=S,yaw=36,el=12)))
with ThreadPoolExecutor(2) as p:R=list(p.map(lambda j:rn(rim=(.80,.88,1,.42) if j[0]==0 else (1,.55,.45,.34),**j[2]),J))
it=[[],[]]
def crop(n,im,ax,ay,b):
    ys,xs=np.nonzero(im[...,3]);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    if b!=9 and (x0==0 or y0==0 or x1==im.shape[1] or y1==im.shape[0]):print('切到',n,x0,y0,x1,y1,im.shape)
    it[b%9].append((n,im[y0:y1,x0:x1],x0-ax,y0-ay))
for (b,n,a),im in zip(J,R):crop(n,im,a['W']//2,a['H']-14,b)
# 舊素材壓平、調暗
OA=np.array(Image.open('../../tw.png').convert('RGBA'));OM=json.load(open('../../tw.json'))
def flat(im,k,n,t=(1,1,1)):
    o=im.copy();c=o[...,:3].astype('f4')/255*np.array(t)*k;c=np.clip(c,0,1);q=np.array(Image.fromarray((c*255).astype('uint8')).quantize(n,method=0,dither=0).convert('RGB'));o[...,:3]=q;return o
def old(n):m=OM[n];return OA[m[1]:m[1]+m[3],m[0]:m[0]+m[2]],m[4],m[5]
dkT=(.62,.55,.8)
for n in OM:
    if n.startswith(('side','ladder','ground','tree')):im,ox,oy=old(n);it[0].append((n,flat(im,.95 if n!='ladder' else 1.15,10,dkT),ox,oy))
    elif n.startswith(('tent','sign','ball','chest','flag','coin','i_iron','i_med')):im,ox,oy=old(n);it[0].append((n,flat(im,1,9),ox,oy))
# 加強圖示
os.environ['FL']='1'
for i,k in enumerate(icons.K):
    if k=='iron_':continue
    it[0].append(('u_'+k,np.array(icons.icon(i)),0,0))
# 寶物、裝備：放進同樣的金框
TC=dict(gi=13,tw=9,fl=6,li=12,gg=15,bo=17,fe=6,bm=21,ho=10,fu=16,ca=15,bl=13,cr=30,bk=26,dr=18,sl=14,ec=23,ck=9,cu=30)
def tl(n,g):
    im,_,_=old(n);im=flat(im,1.02,10);b=Image.fromarray(icons.tile(g));s=Image.fromarray(im);k=min(1,34/max(s.size));s=s.resize((round(s.width*k),round(s.height*k)),0) if k<1 else s;b.alpha_composite(s,((44-s.width)//2,(44-s.height)//2));return np.array(b)
for k,g in TC.items():it[0].append(('r_'+k,tl('r_'+k,g),0,0))
for n,g in(('i_wep',12),('i_arm',14),('i_iron',16),('i_med',30)):it[0].append(('t_'+n[2:],tl(n,g),0,0))
M={}
def pack(items,W,b):
    x=y=rh=0;S=np.zeros((4000,W,4),'uint8')
    for n,im,ox,oy in sorted(items,key=lambda t:-t[1].shape[0]):
        h,w=im.shape[:2]
        if x+w+1>W:x=0;y+=rh+1;rh=0
        S[y:y+h,x:x+w]=im;M[n]=[int(x),int(y),w,h,int(ox),int(oy)]+([1] if b else []);x+=w+1;rh=max(rh,h)
    S=S[:y+rh];S[S[...,3]==0]=0;return S
for b,f in((0,'tw'),(1,'mo')):
    S=pack(it[b],1024,b);i=Image.fromarray(S);i.save(f'../{f}.png');i.quantize(256,method=2,dither=0).save(f'../{f}8.png');print(f,S.shape,len(it[b]),os.path.getsize(f'../{f}8.png')//1024,'KB8',os.path.getsize(f'../{f}.png')//1024,'KB32')
json.dump(M,open('../tw.json','w'),separators=(',',':'))
import subprocess;subprocess.run(['python3','rooms2.py']);i=Image.open('rm_f.png').convert('RGB');i.quantize(256,method=0,dither=0).save('../rm8.png');print('rm',os.path.getsize('../rm8.png')//1024)
