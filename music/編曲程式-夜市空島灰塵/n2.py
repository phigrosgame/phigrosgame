# 2  the same temple square with a sound truck: erhu, zither and temple drums over a dance beat. A minor, 128
from pal import *
BPM=128.; BARS=44; ck=Clock(BPM,BARS*4+16); END=ck(BARS*4); S=Song(END+5.)
IN,VA,BU,D1,BR,D2=0,4,12,16,32,36
D=shapeD([(0,.9),(4,.92),(12,.94),(15.9,1.05),(16,1.06),(32,1.08),(32.1,.92),(35.9,1.02),(36,1.1),(44,1.08)])
T=lambda i,g,p,r,n,**k: Tr(S,i,g,p,r,name=n,**k)
er=erhu(); fl_=flute(); gz=tranh(.5); gzT=tranhT()
tE=T(er,2.6,-.08,.26,'erhu'); tEq=T(erhuS(),2.6,-.08,.26,'erhu short'); tF=T(fl_,-.5,.22,.3,'dizi'); tZ=T(gz,-3.,-.34,.2,'zheng'); tZh=T(gz,-3.5,.3,.22,'zheng hook'); tZt=T(gzT,-9.,.4,.3,'zheng trem')
nul=dbass(); syn_=lambda g,p,r,n: T(nul,g,p,r,n)
tK=syn_(-9.5,0,.02,'kick'); tBs=syn_(-19.,0,.02,'synth bass'); tCh=syn_(-26.5,0,.22,'chords'); tPd=syn_(-31.,0,.35,'pad'); tLd=syn_(-25.5,.05,.25,'lead'); tFx=syn_(-24.,0,.3,'wind')
P1=dict(human=.003); SP=Q+'synthesizer-percussion/samples'
hit=lambda d,f,r=.2: Inst(d,'hit',filt=f,rel=r)
cl1=T(hit(SP,'Clap01'),-7.,0,.2,'clap',**P1); cl2=T(hit(Q+'body_percussion/Samples/body','handclap_vl2'),-9.,.12,.24,'hands',**P1); sn=T(D_('snare_center','_v[678]_'),-8.5,0,.16,'snare',**P1); snr=T(D_('snare_center','_v[3456]_'),-8.,0,.2,'snare roll',**P1); snap=T(hit(Q+'body_percussion/Samples/body','^snap_'),-9.,-.15,.3,'snap',**P1)
hh=T(D_('hh_closed'),-14.,.26,.06,'hat',**P1); ho=T(D_('hh_open','.',.08),-14.,.26,.08,'open hat',**P1); sh=T(K(J+'Shaker, Small','HighFaster_Down|Double_Down'),-19.,-.4,.08,'shaker',**P1); cr=T(D_('crash_crash','.',.8),-12.,-.1,.25,'crash',**P1)
dB=T(K(M+'Bass Drum 2','bassdrum_hit_(mf|f|mp)',.4),-5.,0,.24,'big drum',**P1); dL=T(K(M+'Tom 2/Stick','HitS'),-6.,-.3,.2,'temple low',**P1); dH=T(K(M+'Tom 1/Stick','HitS'),-8.,.34,.2,'temple high',**P1); cS=T(K(J+'Clash Cymbals 1','short',.12),-15.,.4,.22,'cymbals',**P1); gS=T(K(J+'Gong 1','gong_(mf|f)\\.',.25),-14.5,-.36,.26,'small gong',**P1); gB=T(K(J+'Gong 1','gong_mf|gong_f\\.',1.4),-11.,0,.3,'big gong',**P1); wb=T(K(J+'Woodblock','click_f|click_ff|click3'),-15.,.45,.2,'woodblock',**P1); gu=T(gliss('Up_Med'),-7.,.35,.35,'gliss up'); gdn=T(gliss('Dwn_Med'),-8.,.35,.35,'gliss down')
CH={'F':(41,[60,64,69,72]),'G':(43,[59,62,67,74]),'Em':(40,[59,64,67,71]),'Am':(45,[60,64,69,76]),'C':(48,[60,64,67,72]),'Gs':(43,[60,62,67,74]),'E':(40,[59,64,68,71])}
Hv='Am F C G Am F C G'.split(); Hd='F G Em Am F G Am G'.split(); Hd2='F G Em Am F G Am Am'.split()
H='F G Em Am'.split()+Hv+'F G Am G'.split()+Hd+Hd2+'F G Am G'.split()+Hd2; assert len(H)==BARS
# ---- tunes
HK="""A5:.75> G5:.75~ E5:.5 G5:.5 E5:.5~ D5:.5~ E5:.5 | G5:1.5>m E5:.25~ D5:.25~ E5:.5 D5:.5~ C5:.5~ D5:.5 | E5:.75> D5:.75~ B4:.5 D5:.5 B4:.5~ A4:.5~ B4:.5 | C5:1.5>m D5:.25~ C5:.25~ A4:.5 G4:.5~ A4:1 |
 A5:.75> G5:.75~ E5:.5 G5:.5 A5:.5~ C6:.5~ A5:.5 | G5:1.5>m E5:.25~ G5:.25~ A5:.5 G5:.5~ E5:.5~ D5:.5 | E5:.5> C5:.25~ D5:.25~ E5:.5 G5:.5~ E5:.5 D5:.5~ C5:.5~ D5:.5 | A4:2 r:.5 A4:.25 C5:.25~ D5:.5~ E5:.5"""
HK2=HK.replace("A4:2 r:.5 A4:.25 C5:.25~ D5:.5~ E5:.5","A4:.5> A4:.25 G4:.25~ A4:.5 C5:.5~ A4:2")
VS="""r:.5 E5:.5/ A4:.5~ C5:.5~ D5:1~ E5:1 | C5:1.5/~ D5:.5~ A4:2 | r:.5 G4:.5/ C5:.5~ D5:.5~ E5:1~ G5:1 | D5:3 r:1 | r:.5 E5:.5/ A4:.5~ C5:.5~ D5:1~ E5:1 | A5:1.5/~ G5:.5~ E5:1~ C5:1 | D5:1/~ E5:.5~ D5:.5~ C5:1~ G4:1 | A4:3/ r:1"""
BL="""A4:.5 A4:.5 C5:.5 A4:.5 D5:1~ C5:1 | B4:.5 B4:.5 D5:.5 B4:.5 G5:1~ D5:1 | C5:.5 C5:.5 E5:.5 C5:.5 A5:1~ E5:1 | D5:.5> D5:.5 D5:.5 D5:.5 G5:1> r:1"""
FL1="""r:4 | r:3 A5:.25 G5:.25 E5:.25 D5:.25 | r:4 | r:3 E5:.25 G5:.25 A5:.25 C6:.25 | r:4 | r:3 A5:.25 G5:.25 E5:.25 D5:.25 | r:4 | r:2 E5:.25 G5:.25 A5:.25 G5:.25 E5:.5 G5:.5"""
FLB="""A5:1.5m~ G5:.5~ E5:1~ G5:1 | D5:1.5m~ E5:.5~ D5:1~ B4:1 | C5:1.5m~ D5:.5~ E5:1~ G5:1 | D5:2t r:2"""
FLH="""A5:4~ | G5:2~ B5:2~ | G5:4~ | E5:2~ G5:2~ | A5:4~ | B5:2~ D6:2~ | C6:4~ | A5:3 r:1"""
for s,n in ((HK,8),(HK2,8),(VS,8),(BL,4),(FL1,8),(FLB,4),(FLH,8)): chk(s,n)
SC=(0,2,4,7,9); eh=dict(quick=tEq,scale=SC,vib=(5.9,.32,.13),slide=.06,shape=D,contour=.08,swell=.08,scoop=1.8); dz=dict(lead=.014,scale=SC,vib=(5.2,.13,.25),slide=.03,trill=10.5,shape=D,contour=.08)
sing(tE,ck,q2(VS),VA*4,.66,0,**eh); sing(tE,ck,q2(HK),D1*4,.68,0,**eh); sing(tE,ck,q2(HK2),(D1+8)*4,.7,0,**eh); sing(tE,ck,q2(HK2),D2*4,.7,0,**eh)
sing(tF,ck,q2(FL1),(D1+8)*4,.5,0,**dz); sing(tF,ck,q2(FLB),BR*4,.6,0,**dz); sing(tF,ck,q2(FLH),D2*4,.46,0,**dz); sing(tF,ck,q2(BL),BU*4,.5,0,**dz)
def lead(s,at,g=0.): # a synthesizer voice under the fiddle, same notes
    N_=q2(s); prev=None
    for b,d,ns,f in N_:
        n=ns[0]; t0=ck(at+b); ln=(ck(at+b+d)-t0)*.92; p=prev if prev and abs(prev-n)<8 else n
        y=syn(n,ln,'saw',3,.5,9.,(900,5200,.25),.12,(.006,.4,.75,.07),bend=lambda t,p=p,n=n: (p-n)*np.clip(1-t/.045,0,1)**2+.12*np.sin(2*np.pi*5.6*t)*np.clip((t-.2)/.2,0,1)); tLd.add(t0,y,g); prev=n
lead(HK,D1*4); lead(HK2,(D1+8)*4); lead(HK2,D2*4,.5)
for s,at,v in ((HK,D1*4,.56),(HK2,(D1+8)*4,.6),(HK2,D2*4,.62)): pluck(tZh,ck,q2(s),at,v,0,D,ring=1.2,contour=.06)
pluck(tZh,ck,q2(BL),BU*4,.56,0,D,ring=1.2)
# ---- the zither's own figure
RF={'Am':'A3 - E4 - A4 C5 - D5 - C5 - A4 - G4 E4 -','F':'F3 - C4 - A4 C5 - D5 - C5 - A4 - G4 C4 -','C':'C4 - G4 - C5 D5 - E5 - D5 - C5 - G4 E4 -','G':'G3 - D4 - G4 B4 - D5 - B4 - G4 - D4 B3 -','Em':'E3 - B3 - G4 B4 - D5 - B4 - G4 - E4 B3 -'}
def fig(bar,v,oct_=0):
    for i,x in enumerate(RF[H[bar]].split()):
        if x!='-': tZ.playb(ck(bar*4+i*.25),nn(x)+oct_,.7,v*(1.12 if i%8==0 else 1.)*D(bar*4))
pluck(tZh,ck,[x for x in q2(HK) if x[0]<16],IN*4,.6,0,D,ring=1.5,contour=.06)
for bar in range(IN,VA): fig(bar,.36)
for bar in range(VA,BU): fig(bar,.46)
for bar in range(BR,D2): fig(bar,.54)
for bar in range(D2,BARS): fig(bar,.44,12)
for i,bar in enumerate(range(BU,D1)): tZt.playb(ck(bar*4),[69,71,72,74][i],ck(3.9)-ck(0),.56+.05*i,env=[.4,.7,.9,1.])
# ---- synthesizer
def pad(bar,c1,v,cut=(500,900,2.),ln=3.95): 
    for n in CH[H[bar]][1]: tPd.add(ck(bar*4),syn(n,ck(ln)-ck(0),'saw',4,1.,11.,cut,.08,(.12,1.,.9,.3)),20*np.log10(v))
for bar in range(IN,VA): pad(bar,0,.75+.08*bar,(350,480+110*bar,2.))
for bar in range(VA,BU): pad(bar,0,.95,(500,1100,1.5))
for i,bar in enumerate(range(BU,D1)): pad(bar,0,1.+.12*i,(500+700*i,1100+900*i,1.))
for bar in range(BR,D2): pad(bar,0,.95,(500,1300,1.5))
def stabs(bar,v): 
    c=CH[H[bar]][1]; r=CH[H[bar]][0]
    for at,ln in ((0,.62),(.75,.62),(1.5,.42),(2,1.9)):
        for n in c+[r+24]: tCh.add(ck(bar*4+at),syn(n,ck(ln)-ck(0),'saw',5,1.,13.,(700,5200 if at<2 else 3800,.28),.1,(.004,.5,.7,.06)),20*np.log10(v))
for bar in list(range(D1,BR))+list(range(D2,BARS)): stabs(bar,1.)
def bassline(bar,pat,v):
    r=CH[H[bar]][0]; r-=12 if r>43 else 0
    for i,c in enumerate(pat):
        if c in 'xo5': n=r+(7 if c=='5' else 12 if c=='o' else 0); tBs.add(ck(bar*4+i*.25),syn(n,(ck(.22)-ck(0)),'saw',2,.0,6.,(110,1500,.09),.25,(.003,.2,.7,.03),sub=.7,drive=.35),20*np.log10(v*(1. if i%4==2 else .85)))
for bar in list(range(D1,BR))+list(range(D2,BARS)): bassline(bar,'..xx..xx..xx..xo' if bar%2==0 else '..xx..xx..xx.5xo',1.)
for bar in range(VA,BU): 
    r=CH[H[bar]][0]; r-=12 if r>43 else 0
    for at,ln in ((0,1.4),(1.5,.45),(2.5,1.3)): tBs.add(ck(bar*4+at),syn(r,ck(ln)-ck(0),'saw',1,0,0,(90,520,.2),.15,(.006,.4,.8,.05),sub=.9),-2.5)
for i,bar in enumerate(range(BU,D1)): 
    r=CH[H[bar]][0]; r-=12 if r>43 else 0
    for k in range(8): tBs.add(ck(bar*4+k*.5),syn(r,ck(.4)-ck(0),'saw',1,0,0,(100,500+350*i,.12),.2,(.004,.3,.7,.04),sub=.6),-3.5)
# ---- drums
kk=kick808(165,48,.04,.3,.3,.35); kb=[]
def kick(bar,pat,g=0.):
    for i,c in enumerate(pat):
        if c=='x': tK.add(ck(bar*4+i*4/len(pat)),kk,g); kb.append(bar*4+i*4/len(pat))
b_=lambda t,bar,p,v=1.,**k: beat(t,ck,bar,p,v,shape=D,**k)
def small(bar,p='x...x...'): beat(gS,ck,bar,p,.9,cents=1000,bend=[(0,-1.2),(.5,0),(1,.2)],ln=.5)
for bar in range(IN,VA):
    b_(dB,bar,('X.......','X.......','X.....x.','X...x.x.')[bar]); b_(dL,bar,('..........x...x.','......x...x.....','x.....x.x...x.x.','x...x...x.x.xxxx')[bar],.85); b_(dH,bar,('............x...','..............xx','....x.....x...x.','..x...x..x.x.x.x')[bar],.75); b_(cS,bar,('................','............x...','................','............X...')[bar],.8); b_(sh,bar,'o.x.o.x.o.x.o.x.',.6)
    if bar>=2: b_(snap,bar,'....x.......x...',.8)
    if bar in(1,3): small(bar,'x.......')
for bar in range(VA,BU):
    kick(bar,'x.....x...x.....' if bar%2==0 else 'x.....x...x..x..',-1.); b_(snap,bar,'....X.......X...',.95); b_(cl2,bar,'....o.......x...',.8); b_(sh,bar,'o.x.o.x.o.x.o.x.',.75); b_(hh,bar,'x.g.o.g.x.g.o.gg',.8); b_(dL,bar,'..........x..x..' if bar%2 else '......x.........',.75); b_(dH,bar,'..............xx' if bar%4==3 else '...........x....',.7)
    if bar%4==3: small(bar,'....x...')
for i,bar in enumerate(range(BU,D1)):
    kick(bar,'x...x...x...x...' if i<3 else 'x...x...........',-1.5); n=(4,8,16,16)[i] 
    for k in range(n): 
        if i==3 and k>=12: break
        snr.play(ck(bar*4+k*4/n),None,.2,(.34+.12*i+.16*k/n)*1.)
    b_(cl2,bar,'x...x...x...x...' if i<2 else 'x.x.x.x.x.x.x.x.' if i==2 else 'xxxxxxxxxxxx....',.62+.08*i); b_(dL,bar,('x.......x.......','x...x...x...x...','x.x.x.x.x.x.x.x.','xxxxxxxxxxxx....')[i],.7+.08*i); b_(sh,bar,'o.x.o.x.o.x.o.x.',.8)
b_(dL,D1-1,'............X.XX',1.); b_(dH,D1-1,'.............X..',1.); b_(cS,D1-1,'............X...',1.)
tFx.add(ck(BU*4),noise(ck(15)-ck(0),350,7000,lambda u:u**2.2)*1.); tFx.add(ck((D2-2)*4),noise(ck(7.5)-ck(0),350,6500,lambda u:u**2.2)*.8); tFx.add(ck(D1*4),noise(1.8,7000,500,lambda u:(1-u)**2)*.7); tFx.add(ck(D2*4),noise(1.8,7000,500,lambda u:(1-u)**2)*.7)
for bar in list(range(D1,BR))+list(range(D2,BARS)):
    f4=(bar-D1)%4 if bar<BR else (bar-D2)%4; last=bar in (BR-1,BARS-1)
    kick(bar,'x...x...x...x...' if not last else 'x...x...x.......'); b_(cl1,bar,'....X.......X...'); b_(cl2,bar,'....x.......x...' if f4<3 else '....x.......x.xx'); b_(sn,bar,'....x.......x...',.9); b_(ho,bar,'..x...x...x...x.',.85); b_(hh,bar,'x.gox.gox.gox.go',.8); b_(sh,bar,'oxoxoxoxoxoxoxox',.7)
    b_(dL,bar,('X..x..x.....x...','X..x..x...x.....','X..x..x.....x...','X..x..x.x.xxX.X.')[f4],.85); b_(dH,bar,('......x...x...x.','......x.....x.x.','......x...x...x.','....x..x.x..x.xx')[f4],.8); b_(cS,bar,('..............x.','................','..............x.','X..X..X.....X...')[f4],.85); b_(wb,bar,'x..x..x.x..x..x.',.8)
    if f4 in(1,3): small(bar,'x.......' if f4==1 else 'x...x...')
for bar in range(BR,D2): 
    f4=bar-BR; b_(dB,bar,'X.......x.......'); b_(dL,bar,('x...x.xx..x.x...','x...x.xx..x.x.x.','x.xxx.xxx.xxx.xx','X.X.X.X.xxxx....')[f4],.9); b_(dH,bar,('..x...x..x....xx','..x...x..x....xx','..x..x..x..x..x.','.x.x.x.x....xxxx')[f4],.8); b_(cS,bar,('....x.......x...','....x.......x...','..x...x...x...x.','X...X...X...X...')[f4],.85); b_(sh,bar,'oxoxoxoxoxoxoxox',.7); small(bar); b_(snap,bar,'....x.......x...',.8)
for bar,v in ((D1,.75),(D1+8,.6),(D2,.75),(VA,.4)): cr.play(ck(bar*4),None,2.6,v)
for bar,v in ((IN,.56),(D1,.72),(D2,.7)): gB.play(ck(bar*4),None,4.,v)
for bar in (VA,D1+8): gu.playb(ck(bar*4)-1.28/2**(100/1200),None,2.4,.6,cents=100,lead=0.)
gu.playb(ck(BR*4)-1.28/2**(100/1200),None,2.4,.55,cents=100,lead=0.); gdn.playb(ck((D1+15)*4+3)-.1,None,2.,.5,cents=100,lead=0.)
# ---- the pump and the finish of each line
kd=[b for b in kb if D1*4<=b<BR*4 or b>=D2*4]; pump(tCh,ck,kd,.82,.3); pump(tPd,ck,kb,.45,.3); pump(tBs,ck,kd,.7,.16); pump(tLd,ck,kd,.3,.2); pump(tZ,ck,kd,.25,.2)
tE.eq=tEq.eq=[('hp',200),('pk',900,1.,1.),('pk',3000,-2.,1.),('hs',7000,-3.5)]; tF.eq=[('hp',300),('pk',3200,2.,.9),('hs',8000,-2.)]; buzz(tF,5.,1500,4200,.08)
for t in (tZ,tZh): t.eq=[('hp',180),('pk',350,-2.,1.),('hs',6000,2.)]
echo(tZ,ck(.75)-ck(0),.42,.3,4,4200); echo(tZh,ck(.75)-ck(0),.35,.16,3,3800); echo(tE,ck(.75)-ck(0),.35,.14,3,2600); echo(tEq,ck(.75)-ck(0),.35,.14,3,2600); echo(tLd,ck(.75)-ck(0),.35,.18,3,3000); echo(tF,ck(.75)-ck(0),.35,.16,3,3000)
tCh.eq=[('hp',190),('pk',320,-2.,1.),('hs',7000,-2.)]; tPd.eq=[('hp',170)]; tLd.eq=[('hp',300),('hs',6000,-3.)]; tBs.eq=[('hp',34),('pk',220,-1.5,1.)]; tFx.eq=[('hp',300)]; ho.eq=[('hp',5000)]; hh.eq=[('hp',4500)]; sh.eq=[('hp',4000)]; cl1.eq=[('hp',350)]; sn.eq=[('hp',150),('pk',210,2.,1.)]; dL.eq=[('hp',70),('pk',160,2.,1.)]; dH.eq=[('hp',100)]; cS.eq=[('hp',600),('hs',9000,-3.)]; cr.eq=[('hp',400)]
MIX=dict(rt=1.7,size=1.,wet=.8,bright=.55,pre=.02); MAS=dict(target=-15.5,glue=(-20,2.),bands=(('ls',70,-1.5),('pk',300,-1.,.8),('hs',9000,1.5)))
