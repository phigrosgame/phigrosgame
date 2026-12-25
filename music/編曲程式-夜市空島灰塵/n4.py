# 4  late, most stalls closing: electric piano, erhu, low bamboo flute, zither, a lazy beat. G / E minor, 84
from pal import *
BPM=84.; BARS=32; ck=Clock(BPM,BARS*4+16); END=ck(BARS*4); S=Song(END+5.)
IN,A1,B1,A2,OUT=0,4,12,20,28
D=shapeD([(0,.9),(4,.96),(12,1.),(19.5,1.04),(20,1.06),(27.5,1.06),(28,.98),(32,.9)])
T=lambda i,g,p,r,n,**k: Tr(S,i,g,p,r,name=n,**k)
er=erhu(); fl_=flute(); gz=tranh(.9); ep=rhodes(.16); bs=swag(.07)
tE=T(er,2.4,-.1,.34,'erhu'); tF=T(fl_,2.,.18,.36,'dizi'); tZ=T(gz,-3.5,-.42,.32,'zheng'); tR=T(ep,-3.,.12,.18,'rhodes',human=.007); tB=T(bs,2.8,0,.02,'bass',human=.007); gu=T(gliss('Up_Med|Up_Slw'),-8.,-.4,.4,'gliss up'); gd=T(gliss('Dwn_Med'),-9.,.4,.4,'gliss down'); nul=gz; tC=T(nul,-30.,0,0.,'crackle'); tPd=T(nul,-37.,0,.4,'pad'); tWs=T(K(J+'Hand Chimes','.',1.),-17.,.4,.5,'chime') if False else None
P1=dict(human=.005); BD=Q+'body_percussion/Samples/body'; hit=lambda d,f,r=.2: Inst(d,'hit',filt=f,rel=r)
kc=T(D_('kick_snoff'),2.8,0,.03,'kick',**P1); sn=T(D_('snare_crossstick','_v[3-8]_'),-6.,.05,.2,'stick',**P1); sn2=T(D_('snare_center','_v[45]_'),-2.5,.02,.16,'snare',**P1); sp=T(hit(BD,'^snap_'),-6.,-.12,.3,'snap',**P1); hh=T(D_('hh_closed'),-12.5,.28,.06,'hat',**P1); ho=T(D_('hh_half','.',.1),-15.,.28,.08,'half hat',**P1); sh=T(K(J+'Shaker, Small','HighFaster_Down|Double_Down'),-18.,-.36,.1,'shaker',**P1); wb=T(K(J+'Woodblock','click_mp|click3|click2'),-15.,-.4,.3,'woodblock',**P1); dL=T(K(M+'Tom 2/Stick','HitS'),-9.,-.3,.3,'temple drum',**P1); gS=T(K(J+'Gong 1','gong_(mf|mp|p)\\.',.6),-17.,.35,.4,'small gong',**P1)
CH={'C9':(36,[52,55,59,62]),'D69':(38,[54,57,59,64]),'Bm7':(35,[50,54,57,62]),'Em9':(40,[50,55,59,64]),'Am9':(33,[48,52,55,59]),'D9s':(38,[55,57,60,64]),'G9':(43,[54,57,59,62]),'G/B':(35,[50,55,59,62]),'B7':(35,[51,57,59,62])}
Ha='C9 D69 Bm7 Em9 Am9 D9s G9 G/B'.split(); Hb='Em9 C9 G9 D69 Em9 C9 Am9 D9s'.split(); H='C9 D69 Bm7 Em9'.split()+Ha+Hb+Ha+'C9 D69 Bm7 Em9'.split(); assert len(H)==BARS
TA="""r:.5 B4:.25~ D5:.25~ E5:1.5/~ D5:.25~ B4:.25~ A4:1 | B4:.5/~ A4:.25~ G4:.25~ A4:2 r:.5 B4:.25~ A4:.25~ | D5:1.5/~ E5:.25~ D5:.25~ B4:1~ A4:.5~ G4:.5 | G4:.5/~ A4:.25~ G4:.25~ E4:2.5 r:.5 |
 r:.5 E4:.25~ G4:.25~ A4:1/~ B4:.5~ D5:.5~ E5:1 | G5:1.25/~ E5:.25~ D5:.5~ E5:1~ B4:.5~ A4:.5 | B4:1/~ D5:.5~ B4:.25~ A4:.25~ G4:1.5~ A4:.5 | A4:.5~ B4:.5~ G4:2 r:1"""
TA2="""r:.5 B4:.25~ D5:.25~ E5:1.25/~ G5:.25~ E5:.25~ D5:.25~ B4:1 | A4:.5/~ B4:.25~ D5:.25~ A4:2 r:.5 B4:.25~ A4:.25~ | D5:1.25/~ E5:.25~ G5:.25~ E5:.25~ D5:1~ B4:.5~ A4:.5 | B4:.5/~ A4:.25~ G4:.25~ E4:2.5 r:.5 |
 r:.5 E4:.25~ G4:.25~ A4:.5/~ B4:.5~ D5:.5~ E5:.5~ G5:1 | A5:1.25/~ G5:.25~ E5:.5~ G5:1~ E5:.5~ D5:.5 | B4:.75/~ D5:.25~ E5:.5~ D5:.25~ B4:.25~ A4:1.5~ B4:.5 | A4:.5~ B4:.25~ A4:.25~ G4:2 r:1"""
TB="""E5:.75m~ G5:.25~ E5:.5~ D5:.5~ B4:1 D5:.5~ E5:.5~ | G5:1.5m~ E5:.5~ D5:.5~ E5:.5~ D5:1 | B4:.75m~ D5:.25~ B4:.5~ A4:.5~ G4:1 A4:.5~ B4:.5~ | D5:1.5m~ B4:.5~ A4:2 |
 E5:.75m~ G5:.25~ A5:.5~ G5:.5~ E5:1 G5:.5~ A5:.5~ | B5:1.5m~ A5:.5~ G5:.5~ A5:.5~ E5:1 | D5:.5~ E5:.5~ G5:.5~ E5:.5~ D5:1~ B4:1 | A4:3t r:1"""
AN="""r:4 | r:2 B4:.5/~ D5:.5~ B4:1 | r:4 | r:1 F#4:.5/~ A4:.5~ B4:2 | r:4 | r:4 | r:2 E4:.5/~ G4:.5~ A4:1~ | A4:1~ D5:3/"""
for s,n in ((TA,8),(TA2,8),(TB,8),(AN,8)): chk(s,n)
SC=(2,4,7,9,11); eh=dict(scale=SC,vib=(5.5,.33,.16),slide=.085,shape=D,contour=.08,swell=.14,scoop=1.9); dz=dict(lead=.014,scale=SC,vib=(4.9,.16,.28),slide=.035,trill=9.5,shape=D,contour=.06,swell=.08)
lay=lambda b: b # a hair behind the beat
sing(tE,ck,q2(TA),A1*4+.02,.66,0,**eh); sing(tF,ck,q2(TB),B1*4+.02,.62,0,**dz); sing(tE,ck,q2(AN),B1*4+.02,.54,0,**eh); sing(tE,ck,q2(TA2),A2*4+.02,.69,0,**eh)
FL="""r:4 | r:2.5 D5:.25~ E5:.25~ G5:.5~ E5:.5 | r:4 | r:2.5 B4:.25~ D5:.25~ E5:1 | r:4 | r:4 | r:2 D5:.25~ E5:.25~ D5:.25~ B4:.25~ D5:1~ | D5:2.5 r:1.5"""; chk(FL,8); sing(tF,ck,q2(FL),A2*4+.02,.5,0,**dz)
# ---- zither figures, one for every chord
FG={'C9':'- B3 E4 G4 B4 - D5 - E5 D5 - B4 G4 - E4 -','D69':'- D4 F#4 A4 B4 - D5 - F#5 E5 - D5 B4 - A4 -','Bm7':'- B3 D4 F#4 A4 - B4 - D5 B4 - A4 F#4 - D4 -','Em9':'- E4 G4 B4 D5 - E5 - G5 E5 - D5 B4 - G4 -','Am9':'- A3 E4 G4 B4 - C5 - E5 D5 - B4 G4 - E4 -','D9s':'- D4 G4 A4 C5 - D5 - E5 D5 - A4 G4 - D4 -','G9':'- D4 A4 B4 D5 - E5 - A5 E5 - D5 B4 - A4 -','G/B':'- B3 D4 G4 B4 - D5 - G5 D5 - B4 G4 - D4 -'}
SW=.045
def fig(bar,v,thin=False):
    for i,x in enumerate(FG[H[bar]].split()):
        if x=='-' or (thin and i in(8,9,11,12)): continue
        b=bar*4+i*.25+(SW if i%2 else 0); tZ.playb(ck(b),nn(x),1.6,v*(1.1 if i in(4,8) else .95)*D(b),bend=[(0,-1.),(.02,-1.),(.09,0),(1,0)] if i==8 and bar%2==1 else None)
for bar in range(IN,A1): fig(bar,.62)
for bar in range(A1,B1): fig(bar,.5,True)
for bar in range(B1,A2): fig(bar,.5,bar%2==0)
for bar in range(A2,OUT): fig(bar,.54,True)
for bar in range(OUT,BARS): fig(bar,.6)
# ---- electric piano, bass, a soft bed
def keys(bar,v):
    r,c=CH[H[bar]]; f4=bar%4
    for at,ln,w in (((0,1.6,1.),(1.75,.5,.62),(2.5,1.4,.82)) if f4%2==0 else ((0,1.35,1.),(1.5,.9,.7),(2.75,1.15,.8))):
        b=bar*4+at+(SW if (at*4)%2 else 0)
        for k,n in enumerate(c): tR.playb(ck(b)+k*.011,n,ck(ln)-ck(0),v*w*(1.+.04*k)*D(b))
    if f4==3: 
        for i,x in enumerate((c[1]+12,c[2]+12,c[3]+12)): tR.playb(ck(bar*4+3.25+i*.25),x,.5,v*.62*D(bar*4))
for bar in range(BARS): keys(bar,.56 if bar<A1 or bar>=OUT else .52)
def bass(bar,v):
    r=CH[H[bar]][0]; r+=12 if r<33 else 0; nx=CH[H[(bar+1)%BARS]][0]; nx+=12 if nx<33 else 0
    for at,n,ln,w in ((0,r,1.3,1.),(1.5,r+(7 if r<40 else -5),.4,.75),(1.75,r+12 if r<38 else r,.6,.8),(2.5,r,.9,.9),(3.5,nx+(2 if nx<r else -2) if abs(nx-r)>2 else r+7 if r<40 else r-5,.42,.72)): b=bar*4+at+(SW if (at*4)%2 else 0); tB.playb(ck(b)+.008,n,ck(ln)-ck(0),v*w*D(b),bend=[(0,-.6),(.04,0),(1,0)] if at==0 and bar%2 else None)
for bar in range(2,BARS): bass(bar,.66)
for bar in range(A1,BARS):
    for n in (CH[H[bar]][1][1]+12,CH[H[bar]][1][3]+12): tPd.add(ck(bar*4),syn(n,ck(3.9)-ck(0),'saw',4,1.,9.,(420,820,2.),.05,(.35,1.,.9,.6)),(0 if B1<=bar<A2 else -3))
# ---- the drummer is half asleep
b_=lambda t,bar,p,v=1.,**k: beat(t,ck,bar,p,v,swing=.18,shape=D,**k)
for bar in range(BARS):
    if bar<2: b_(wb,bar,'x.....x...x.....',.8); continue
    f=bar%4; stop=bar in (A1-1,A2-1); 
    b_(kc,bar,('X..x......x..x..','X..x......x.....','X..x......x..x..','X..x..x...x.....')[f] if not stop else 'X..x............'); b_(sn,bar,'....x.......x...'if bar<A1 or bar>=OUT else '....o.......o...',.95); b_(sp,bar,'....x.......x...',.85)
    if A1<=bar<OUT: b_(sn2,bar,('....x.......x...','....x.......x..g','....x.......x...','....x..g....x.xx')[f] if not stop else '....x...........',.9)
    if not stop: b_(hh,bar,('x.xxx.xgx.xxx.x.','x.xgx.xxx.xgx.x.')[f%2],.82); b_(sh,bar,'oxoxoxoxoxoxoxox',.62 if bar>=A1 else .5)
    if f==1: b_(ho,bar,'..............x.',.8)
    if bar>=B1: b_(wb,bar,('......x...x.....','..............x.')[f%2],.7)
    if bar%8==7: b_(dL,bar,'..........x.x.xx',.75)
for bar in (B1,A2,OUT): gu.playb(ck(bar*4)-1.28/2**(-4/12),None,2.6,.52,cents=-400,lead=0.)
gd.playb(ck((OUT)*4+7.2),None,2.2,.42,cents=-400,lead=0.)
for bar in (A1,B1,A2): beat(gS,ck,bar,'x...',.75,cents=500,ln=1.4)
rr=np.random.default_rng(8); n_=int(END*SR); cx=np.zeros((n_,2),np.float32); m_=int(END*9); at_=rr.integers(0,n_-400,m_); 
for a in at_: L_=int(rr.integers(8,60)); w=rr.normal(0,1,L_)*np.exp(-np.arange(L_)/8.)*rr.pareto(2.4)*.25; p=rr.uniform(.2,.8); cx[a:a+L_,0]+=w*p; cx[a:a+L_,1]+=w*(1-p)
cx+=rr.normal(0,.012,(n_,2)); tC.add(0,np.clip(cx,-1.2,1.2).astype(np.float32),0)
echo(tE,ck(.75)-ck(0),.35,.16,3,2200); echo(tF,ck(.75)-ck(0),.35,.18,3,2600); echo(tZ,ck(.75)-ck(0),.4,.24,4,3000)
tE.eq=[('hp',180),('pk',900,1.,1.),('pk',3000,-3.,1.),('hs',6000,-5.)]; tF.eq=[('hp',260),('pk',3200,1.,.9),('hs',7000,-3.)]; buzz(tF,4.,1500,4200,.05); tZ.eq=[('hp',150),('pk',350,-1.5,1.),('hs',5000,-1.)]
wobble(tR,4.6,.2,np.pi); tR.eq=[('hp',110),('pk',280,-2.,1.),('hs',4500,-3.)]; warm(tR,1.2); tB.eq=[('hp',32),('pk',80,2.5,.8),('lp',1800)]; warm(tB,1.2); kc.eq=[('hp',34),('pk',58,3.5,.9),('pk',350,-3.,1.),('lp',7000)]; hh.eq=[('hp',3000),('lp',9500)]; sn.eq=[('hp',200),('lp',8000)]; sn2.eq=[('hp',130),('pk',190,2.,1.),('lp',8500)]; warm(sn2,1.6); sh.eq=[('hp',3500),('lp',10000)]; sp.eq=[('hp',350),('lp',9000)]; tC.eq=[('hp',400),('lp',9000)]; tPd.eq=[('hp',220)]; ho.eq=[('hp',3000),('lp',9000)]
MIX=dict(rt=1.8,size=1.,wet=.8,bright=.42,pre=.02); MAS=dict(target=-15.5,glue=(-20,2.6),bands=(('ls',90,1.),('pk',320,-1.,.8),('hs',10000,-1.5)))
