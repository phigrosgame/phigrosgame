# 5  neon street: slap bass, electric piano, scratch guitar, alto sax, a few horns. B minor, 112
from pal import *
BPM=112.; BARS=44; ck=Clock(BPM,BARS*4+16); END=ck(BARS*4); S=Song(END+4.)
IN,A1,A2,B1,BK,A3,OUT=0,4,12,20,28,32,40
D=shapeD([(0,.92),(4,.94),(12,1.),(19.5,1.05),(20,.98),(27.5,1.08),(28,1.),(31.9,1.06),(32,1.1),(40,1.08),(44,1.)])
T=lambda i,g,p,r,n,**k: Tr(S,i,g,p,r,name=n,**k)
ax=altosax(); tn=tenorN(); ts=Inst(V+'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato','sus',skip=.0,att=.006,rel=.05,off=12); tp=Inst(O+'Brass/Trumpet/stac','pluck',rel=.08,off=12); tpS=Inst(O+'Brass/Trumpet/susvib','sus',skip=.0,skipL=.1,att=.012,attL=.03,rel=.08); ep=rhodes(.09); bs=swag(.035); em=emily(.05,.2); ch_g=chick('green'); gz=tranh(.5)
tX=T(ax,1.5,.0,.22,'alto sax'); tR=T(ep,-3.,.24,.14,'rhodes',human=.005); tB=T(bs,2.6,0,.02,'bass',human=.004); tG=T(ch_g,-7.,-.58,.1,'scratch',human=.004); tG2=T(em,-6.5,-.5,.14,'guitar',human=.005); tG3=T(em,-5.,.56,.16,'guitar line',human=.005); tT=T(tp,-7.,.36,.24,'trumpets',human=.008); tTs=T(tpS,-8.,.36,.26,'trumpets long',human=.008); tS=T(ts,-6.,.3,.22,'tenor short',human=.007); tZ=T(gz,-4.,.3,.28,'zheng'); nul=gz; tPd=T(nul,-34.,0,.3,'strings')
P1=dict(human=.003); BD=Q+'body_percussion/Samples/body'; hit=lambda d,f,r=.2: Inst(d,'hit',filt=f,rel=r); SP=Q+'synthesizer-percussion/samples'
kc=T(D_('kick_snoff'),2.,0,.03,'kick',**P1); sn=T(D_('snare_center','_v[678]_'),-2.5,.03,.15,'snare',**P1); sg=T(D_('snare_center','_v[123]_'),-12.,.03,.1,'ghosts',**P1); hh=T(D_('hh_closed'),-11.5,.3,.05,'hat',**P1); ho=T(D_('hh_open','.',.07),-13.,.3,.07,'open hat',**P1); cr=T(D_('crash_crash','.',.8),-11.,-.2,.22,'crash',**P1); clp=T(hit(BD,'handclap_vl2',.15),-9.,.1,.22,'claps',**P1); cl1=T(hit(SP,'Clap01'),-11.,-.05,.2,'clap',**P1); tb=T(K(J+'Tambourine 2','Hit'),-17.,-.4,.1,'tambourine',**P1); cg=T(K(M+'Conga','Conga_HitN|Tumba_HitN_v[234]'),-11.,-.32,.12,'congas',**P1); cgs=T(K(M+'Conga','Quinto_HitFM1_v2|Conga_HitFM_v2'),-12.,-.32,.12,'conga slap',**P1); cw=T(K(J+'Cowbells','Cowbell2_Normal'),-19.,.45,.1,'cowbell',**P1); sp=T(hit(BD,'^snap_'),-10.,.2,.3,'snap',**P1); tl=T(D_('ltom_center','_v[45678]_'),-4.,.3,.14,'tom low',**P1); th=T(D_('htom_center','_v[45678]_'),-5.,-.2,.14,'tom high',**P1)
CH={'G9':(31,[54,57,59,62]),'F#7':(30,[52,58,61,64]),'Bm9':(35,[54,57,61,62]),'Am9':(33,[55,60,64,67]),'D13':(38,[54,60,64,66]),'Em9':(28,[54,55,59,62]),'A13':(33,[55,59,61,66]),'D9':(38,[54,57,61,64]),'C#h':(37,[52,55,59,62]),'B7':(35,[51,57,60,63]),'Bm':(35,[54,57,59,62])}
Ha=['G9','F#7','Bm9','Am9,D13','G9','F#7','Bm9','Bm9']; Hb=['Em9','A13','D9','G9','C#h','F#7','Bm9','B7']
H=['G9','F#7','Bm9','Am9,D13']+Ha+Ha+Hb+['G9','F#7','Bm9','Am9,D13']+Ha+['G9','F#7','Bm9','Am9,D13']; assert len(H)==BARS
cd=lambda bar,h=0: CH[(H[bar%BARS].split(',')*2)[h]]
TA="""r:.5 F#4:.25 A4:.25~ B4:.75~ D5:.75 B4:.5~ A4:.5~ F#4:.5 | E5:.75>/~ D5:.25~ C#5:.5~ A#4:1.5 r:1 | r:.5 B4:.25 C#5:.25~ D5:.75~ F#5:.75 E5:.5~ D5:.5~ B4:.5 | C5:.75>~ B4:.25~ A4:.5~ F#4:1.5 r:1 |
 r:.5 F#4:.25 A4:.25~ B4:.5~ D5:.5 F#5:1>/ E5:.5~ D5:.5 | E5:.5~ F#5:.25~ E5:.25~ C#5:.5~ A#4:.5 C#5:1.5 r:.5 | D5:.75>~ C#5:.25~ B4:.5~ A4:.5 F#4:.5~ A4:.5~ B4:1 | B4:.5. r:3.5"""
TB="""G4:1.5/~ B4:.5~ D5:1~ F#5:1 | E5:2.5 r:.5 C#5:.5~ E5:.5~ | F#5:1.5/~ E5:.5~ D5:1~ A4:1 | B4:2.5 r:.5 A4:.5~ B4:.5 | E5:.75~ D5:.25~ B4:.5~ G4:.5 B4:1~ D5:1 | C#5:1.5~ E5:.5~ A#4:1~ F#4:1 | D5:.5>. D5:.25 C#5:.25~ B4:.5~ F#4:.5 A4:1~ B4:1 | D#5:1>/~ F#5:1~ A5:1.5\\ r:.5"""
LICK="""r:4 | r:3 F#5:.25. E5:.25. C#5:.25. E5:.25. | r:4 | r:3 D5:.25. C5:.25. A4:.25. F#4:.25. | r:4 | r:3.5 A#4:.25. C#5:.25. | r:4 | r:.5 F#4:.25. A4:.25. B4:.25. D5:.25. E5:.25. F#5:.25. r:.5 E5:.25. D5:.25. B4:1."""
HN="""r:4 | r:2.5 C#5:.25. E5:.25. F#5:.5.> r:.5 | r:4 | r:2.5 C5:.25. E5:.25. F#5:.5.> r:.5 | r:4 | r:2.5 C#5:.25. E5:.25. F#5:.5.> r:.5 | r:4 | r:1 F#5:.5.> r:.25 F#5:.25.> r:.5 F#5:.5.> r:1"""
ZG="""B5:.25> A5:.25 F#5:.25 E5:.25 D5:.25 B4:.25 A4:.25 F#4:.25 r:2 | r:2 F#4:.25 A#4:.25 C#5:.25 E5:.25 F#5:.25 A#5:.25 C#6:.25 E6?:.25 | r:4 | r:4""".replace('E6?','E6')
for s,n in ((TA,8),(TB,8),(LICK,8),(HN,8),(ZG,4)): chk(s,n)
sx=dict(scale=(1,2,4,6,7,9,11),vib=(5.6,.17,.24),slide=.045,shape=D,contour=.1,swell=.12,scoop=1.5,lead=.008,stac=.6)
sing(tX,ck,q2(TA),A1*4+.01,.68,0,**sx); sing(tX,ck,q2(TA),A2*4+.01,.7,0,**sx); sing(tX,ck,q2(TB),B1*4+.01,.7,0,**sx); sing(tX,ck,q2(TA),A3*4+.01,.73,0,**sx)
OV="""r:.5 F#5:.25> D5:.25 B4:.25 D5:.25 F#5:.5~ E5:.25~ D5:.25 B4:.5 A4:.5 B4:.5 | C#5:.75>~ E5:.25~ C#5:.5~ A#4:.5 F#4:1 r:1 | r:.5 B4:.25 D5:.25 F#5:.5>~ G5:.25~ F#5:.25~ E5:.5 D5:.5 B4:.5 A4:.5 | B4:.5>~ C5:.25~ B4:.25~ A4:.5 E5:.5~ D5:1 r:1"""; chk(OV,4); sing(tX,ck,q2(OV),OUT*4+.01,.7,0,**sx)
pick(tG3,ck,q2(LICK),A2*4,.66,0,D,ring=1.,stac=1.1,loose=.005); pick(tG3,ck,q2(LICK),A3*4,.66,0,D,ring=1.,stac=1.1,loose=.005); pluck(tZ,ck,q2(ZG),BK*4,.64,0,D,ring=1.6)
def horns(s,at,v,third=-3):
    for b,d,ns,f in q2(s):
        n=ns[0]; vv=v+(.1 if '>' in f else 0); pc=[x%12 for x in cd(int((at+b)//4))[1]]; low=n-1
        while low%12 not in pc or n-low<3: low-=1
        for t_,m_ in ((tT,n),(tT,low),(tS,n-12),(tS,low-12)): t_.playb(ck(at+b),m_,max(.09,(ck(at+b+d)-ck(at+b))*(.55 if '.' in f else .95)),vv*D(at+b))
horns(HN,A2*4,.66); horns(HN,A3*4,.7)
for i,bar in enumerate(range(B1,BK)): # long horns under the tune
    c=cd(bar)[1]; 
    for n in (c[2]+12,c[3]+12): tTs.playb(ck(bar*4),n,ck(3.6)-ck(0),.46*D(bar*4),env=[.5,.9,1.,.8])
# ---- the band
def keys(bar,v):
    for at,h,ln,w in ((0,0,.35,1.),(.75,0,.6,.86),(1.75,0,.2,.6),(2.5,1,.35,.95),(3.25,1,.55,.8)) if bar%2==0 else ((0,0,.9,1.),(1.5,0,.3,.8),(2.25,1,.2,.6),(2.75,1,.9,.92)):
        for k,n in enumerate(cd(bar,h)[1]): tR.playb(ck(bar*4+at)+k*.006,n,ck(ln)-ck(0),v*w*D(bar*4))
for bar in range(BARS): keys(bar,.56)
def bass(bar,v): # thumb on the root, a snap of the octave
    A=((0,0,.42,1.),(.75,12,.16,.95),(1,-1,.12,.45),(1.5,0,.3,.85),(1.75,12,.16,.8),(2.5,0,.36,.95),(3,7,.3,.8),(3.5,10,.2,.8),(3.75,12,.2,.85)) if bar%2==0 else ((0,0,.6,1.),(.75,12,.16,.9),(1.5,12,.16,.85),(1.75,10,.2,.75),(2,7,.3,.8),(2.5,0,.36,.95),(3.25,0,.2,.8),(3.5,'n',.4,.9))
    nx=cd(bar+1)[0]
    for at,k,ln,w in A:
        r=cd(bar,1 if at>=2 else 0)[0]; r+=12 if r<30 else 0
        if k=='n': n=(nx+12 if nx<30 else nx); n=n-1 if n>r else n+1
        elif k==-1: tB.playb(ck(bar*4+at),r,.05,v*.5*D(bar*4)); continue
        else: n=r+k
        tB.playb(ck(bar*4+at),n,ck(ln)-ck(0),v*w*(1.08 if k==12 else 1.)*D(bar*4))
for bar in range(BARS): 
    if bar!=BK+3 or True: bass(bar,.7)
SCR='x.gxg.xg..xgx.xg'
def scratch(bar,v):
    c=cd(bar)[1]
    for i,x in enumerate(SCR if bar%2==0 else 'g.xgx.gx..xgxgx.'):
        if x=='.': continue
        cc=cd(bar,1 if i>=8 else 0)[1]
        for k,n in enumerate(cc[1:] if x=='x' else cc[2:]): tG.playb(ck(bar*4+i*.25)+k*.004,n+12,.07 if x=='x' else .035,v*(1. if x=='x' else .55)*D(bar*4))
for bar in range(2,BARS): scratch(bar,.6)
for bar in list(range(B1,BK))+list(range(A3,OUT)):
    c=cd(bar)[1]
    for n in c[1:]: tPd.add(ck(bar*4),syn(n+12,ck(3.95)-ck(0),'saw',5,1.,12.,(700,1900,1.6),.05,(.25,1.,.95,.35)),20*np.log10(D(bar*4)))
# ---- drums
b_=lambda t,bar,p,v=1.,**k: beat(t,ck,bar,p,v,swing=.1,shape=D,**k)
for bar in range(BARS):
    f=bar%4; brk=BK<=bar<A3; last=bar in (A1-1,A2-1,B1-1,BK-1,A3-1,BARS-1)
    b_(kc,bar,('x.....x.x..x....','x..x....x.x...x.','x.....x.x..x....','x..x....x.x..x..')[f] if not brk else 'x...x...x...x...'); 
    if not brk: b_(sn,bar,'....X.......X...' if not last else '....X.......X.XX'); b_(sg,bar,('..g....g.g.....g','.......g.g...g..')[f%2],.9)
    else: b_(clp,bar,'....X.......X...' if f<3 else '....X.......X.XX'); b_(cl1,bar,'....X.......X...'); b_(sp,bar,'..x...x...x...x.',.7)
    b_(hh,bar,'x.xox.xox.xox.xo' if bar%2==0 else 'x.xox.x.x.xox.x.',.85)
    if bar%2: b_(ho,bar,'......x.......x.',.85)
    if bar>=A2 and not brk: b_(clp,bar,'....x.......x...',.9); b_(tb,bar,'o.o.x.o.o.o.x.o.',.8)
    if B1<=bar<A3 or bar>=A3: b_(cgs,bar,'....x.......x...',.8); b_(cg,bar,'..o...xx..o...xx',.75)
    if B1<=bar<BK: b_(cw,bar,'x...x...x...x...',.7)
    if last and bar!=BARS-1: b_(th,bar,'........xx......',.9); b_(tl,bar,'..........xxxx..' if bar in(BK-1,A3-1,A1-1) else '..........xx....',.95)
for bar in (A1,A2,B1,BK,A3,OUT): cr.play(ck(bar*4),None,1.8,.62 if bar!=A3 else .75)
tX.eq=[('hp',150),('pk',2600,-2.,1.),('hs',7000,-2.)]; echo(tX,ck(.75)-ck(0),.35,.13,3,2600); tR.eq=[('hp',130),('pk',300,-2.,1.),('hs',5000,1.5)]; wobble(tR,5.3,.28,np.pi); warm(tR,1.2); tB.eq=[('hp',34),('pk',85,2.,.9),('pk',420,-2.5,1.),('pk',1900,5.,.8),('lp',6500)]; warm(tB,1.35); tG.eq=[('hp',350),('pk',2600,3.,.8),('hs',8000,-2.)]; tG3.eq=[('hp',200),('pk',2000,2.,.8)]; echo(tG3,ck(.75)-ck(0),.3,.18,2,3200); tT.eq=[('hp',260),('pk',3000,-2.,1.)]; tTs.eq=[('hp',260),('pk',3000,-3.,1.)]; tS.eq=[('hp',150)]; tPd.eq=[('hp',300)]; kc.eq=[('hp',38),('pk',62,3.,.9),('pk',350,-4.,1.),('pk',3200,3.,1.)]; sn.eq=[('hp',130),('pk',200,2.5,1.),('hs',7000,2.)]; warm(sn,1.4); hh.eq=[('hp',4000)]; ho.eq=[('hp',4000)]; tb.eq=[('hp',3000)]; cr.eq=[('hp',400)]; echo(tZ,ck(.75)-ck(0),.4,.25,3,3500)
MIX=dict(rt=1.45,size=.9,wet=1.05,bright=.6,pre=.016); MAS=dict(target=-15.5,glue=(-20,2.4),bands=(('ls',80,1.),('pk',320,-1.,.8),('hs',9000,1.5)))
