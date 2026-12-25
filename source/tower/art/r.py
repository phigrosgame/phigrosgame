import subprocess,numpy as np
from PIL import Image
def rn(kind,id,ev=0,lg=0,at=0,fx=0,W=96,H=88,S=31,yaw=32,el=22,ax=None,ay=None,glow=1,rim=None):
    ax=W//2 if ax is None else ax; ay=H-14 if ay is None else ay
    b=subprocess.run(['./dk']+[str(x) for x in(kind,id,ev,lg,at,fx,W,H,S,yaw,el,ax,ay)],capture_output=True).stdout
    n=W*H;o=np.frombuffer(b,'f4',n*5).reshape(H,W,5);z=np.frombuffer(b,'f4',n,n*20).reshape(H,W)
    a=o[...,3];c=o[...,:3].copy();em=o[...,4]*(a>.3)
    c=np.clip(c,0,1);c=np.round(c*15)/15
    sol=a>.42
    # 內部輪廓
    zz=np.where(sol,z,99);edge=np.zeros((H,W),bool)
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        s=np.roll(zz,(dy,dx),(0,1));edge|=sol&(s<90)&(zz-s>.16)
    c[edge&(em<.4)]*=.38
    out=np.zeros((H,W,4),'f4');out[...,:3]=c;out[...,3]=sol
    # 外框
    ol=np.zeros((H,W),bool)
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):ol|=np.roll(sol,(dy,dx),(0,1))
    ol&=~sol;out[ol]=(.035,.02,.07,1)
    if rim is not None:   # 外面再一圈淡淡的亮邊，暗背景也看得清楚
        r2=np.zeros((H,W),bool);body=sol|ol
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):r2|=np.roll(body,(dy,dx),(0,1))
        r2&=~body;out[r2]=rim
    if glow:
        E=np.zeros((H,W,3),'f4');m=(em>.4)&sol;E[m]=c[m]
        k=np.array([1,2,3,4,3,2,1],'f4');k/=k.sum()
        for ax_ in(0,1):E=np.apply_along_axis(lambda v_:np.convolve(v_,k,'same'),ax_,E)
        s=E.max(2);sa=np.round(np.clip(s*1.5,0,.62)*6)/6;em2=(~sol)&(sa>.05)
        col=E/(s[...,None]+1e-6)
        o2=em2&ol;out[o2,:3]=out[o2,:3]*(1-sa[o2,None])+col[o2]*sa[o2,None]
        o3=em2&~ol&(out[...,3]<sa*.8);out[o3,:3]=col[o3];out[o3,3]=sa[o3]*.8
    return (np.clip(out,0,1)*255+.5).astype('uint8')
