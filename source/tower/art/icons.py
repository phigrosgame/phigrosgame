from r import *
K=['aLv','aBox','aOdd','aDoor','aBuild','aSeat','aGear','aMerge','aTap','fast','crit','critd','dbl','atk','hp','iron_','iron','walk','boss','tap','tapn','rush','shop','over','exp','join','cheap','lift','keep','off','med']
K[15]='gold'
GL=['c08020','d03040','8a4af0','2a90d0','d07020','a040d0','e06020','30c070','4a90d0','3aa0e0','e0a020','d050b0','a03050','d02030','20a070','e09020','7a50f0','3a8ae0','d03030','40a0e0','c04090','e05a20','c02a40','8a40d0','a040d0','8a4af0','c03040','6a40f0','e09030','4a60b0','e0a030']
def tile(i):
    W=44;y,x=np.mgrid[0:W,0:W];cx=(x-21.5)/22;cy=(y-21.5)/22;r=np.sqrt(cx**2+cy**2)
    g=np.array([int(GL[i][j:j+2],16) for j in(0,2,4)],'f4')/255
    t=np.zeros((W,W,4),'f4');k=np.clip(1.05-r,0,1);k=np.round(k*6)/6
    t[...,:3]=np.array([.07,.045,.12])+g*k[...,None]*.55;t[...,3]=1
    # 光線
    a=np.arctan2(cy,cx);ray=((np.floor(a/ (np.pi/8))%2)==0)&(r>.35)&(r<1.0);t[ray,:3]*=1.22
    e=np.minimum.reduce([x,y,W-1-x,W-1-y]);ga=np.array([.86,.62,.24])
    t[e==0,:3]=(.05,.03,.08);t[e==1,:3]=ga;t[e==2,:3]=ga*.55
    c=np.minimum(np.minimum(x,W-1-x)+np.minimum(y,W-1-y),99);t[c<3]=0;t[c==3,:3]=(.05,.03,.08);t[(c==4)|(c==5),:3]=ga
    return (np.clip(t,0,1)*255).astype('uint8')
def icon(i):
    b=Image.fromarray(tile(i));im=Image.fromarray(rn(2,i,W=44,H=44,S=35,yaw=0,el=8,ax=22,ay=22));b.alpha_composite(im);return b
if __name__=='__main__':
    o=Image.new('RGBA',(8*140,4*140),(30,22,46,255))
    for i in range(31):o.alpha_composite(icon(i).resize((132,132),0),(i%8*140+4,i//8*140+4))
    o.save('/tmp/i.png')
