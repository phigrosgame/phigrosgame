# 1  the square in front of the temple: bamboo flute, erhu, zither, drums, cymbals, small gong. D, 132
from pal import *
BPM=132.; BARS=44; ck=Clock(BPM,BARS*4+16); END=ck(BARS*4); S=Song(END+5.)
IN,A1,A2,B,CC,A3,OUT=0,4,12,20,28,32,40
D=shapeD([(0,.9),(4,.88),(11.5,.96),(12,.98),(19.5,1.05),(20,.9),(27.5,1.02),(28,1.08),(32,1.1),(39.5,1.12),(40,1.06),(44,1.)])
T=lambda i,g,p,r,n,**k: Tr(S,i,g,p,r,name=n,**k)
fl_=flute(); er=erhu(); gz=tranh(.7); gzT=tranhT(); st=stick(.05); hs=sheng(); cb=dbass(.12)
tF=T(fl_,.3,.18,.3,'dizi'); tF2=T(fl_,-5.,.32,.34,'dizi high'); tE=T(er,2.,-.16,.28,'erhu'); tEq=T(erhuS(),2.,-.16,.28,'erhu short'); tZ=T(gz,-4.,-.42,.24,'zheng'); tZm=T(gz,-3.,-.3,.26,'zheng tune'); tZt=T(gzT,-13.,-.5,.3,'zheng trem'); tP=T(st,-6.5,.45,.16,'yueqin'); tS=T(hs,-13.5,.1,.35,'sheng'); tB=T(cb,4.,0,.06,'bass')
P1=dict(human=.004)
dB=T(K(M+'Bass Drum 2','bassdrum_hit_(mf|f|mp)',.5),-.5,0,.22,'big drum',**P1); dL=T(K(M+'Tom 2/Stick','HitS'),-5.5,-.12,.2,'drum low',**P1); dH=T(K(M+'Tom 1/Stick','HitS'),-7.,.16,.2,'drum high',**P1)
cS=T(K(J+'Clash Cymbals 1','short',.12),-13.,.34,.22,'cymbals',**P1); cC=T(K(J+'Clash Cymbals 1','mf|ff',.6),-13.,.2,.3,'crash',**P1); gS=T(K(J+'Gong 1','gong_(mf|f)$|gong_(mf|f)\\.',.25),-14.,-.32,.24,'small gong',**P1); gB=T(K(J+'Gong 1','gong_mf',1.2),-13.,-.1,.3,'big gong',**P1)
wb=T(K(J+'Woodblock','click_f|click_ff|click3'),-14.,-.24,.18,'woodblock',**P1); fc=T(K(J+'Finger Cymbals','.',.8),-19.,.4,.3,'finger cymbals',**P1); gu=T(gliss('Up_Med'),-8.,-.45,.3,'gliss up'); gd=T(gliss('Dwn_Med'),-10.,-.45,.3,'gliss down')
CH={'D':('D2','A2','D3 A3 D4 F#4'),'Bm':('B1','F#2','B2 F#3 B3 D4'),'G':('G1','D2','G2 D3 B3 D4'),'A':('A1','E2','A2 E3 A3 E4'),'Em':('E2','B1','E3 G3 B3 E4'),'Dl':('F#2','A2','F#3 A3 D4 F#4')}
Ha='D D,D G A D D,A Bm A,D'.split(); Hb='Bm Bm Em D G A G A'.split(); H='D D D D'.split()+Ha+Ha+Hb+'D G D,G A'.split()+Ha+'D G D,A D'.split(); assert len(H)==BARS
def ch(bar,half=0): h=H[bar%BARS].split(','); return CH[h[min(half,len(h)-1)]]
# ---- tunes
TA="""A4:.5> A4:.25 B4:.25 D5:.5 B4:.5~ D5:1 E5:1m | F#5:.5> F#5:.25~ E5:.25~ D5:.5~ B4:.5~ A4:2 | B4:.5> B4:.25~ D5:.25~ B4:.5~ A4:.5~ F#4:1 A4:1m | E4:.5 F#4:.25~ A4:.25~ B4:.5 D5:.5~ A4:2 |
 A4:.5> A4:.25 B4:.25 D5:.5 B4:.5~ D5:1 E5:1m | F#5:.5> A5:.25~ B5:.25~ A5:.5~ F#5:.5~ E5:2 | F#5:.5> F#5:.25~ E5:.25~ D5:.5 E5:.5 B4:.5 D5:.25~ B4:.25~ A4:.5~ F#4:.5 | A4:.5 B4:.25~ D5:.25~ E5:.5~ D5:.5. D5:2"""
TE="""A4:.5/> A4:.5 D5:.5~ B4:.5~ D5:1~ E5:1 | F#5:1/> D5:.5~ B4:.5~ A4:2 | B4:1/> B4:.5~ A4:.5~ F#4:1~ A4:1 | E4:.5~ F#4:.5~ B4:.5~ D5:.5~ A4:2 |
 A4:.5/> A4:.5 D5:.5~ B4:.5~ D5:1~ E5:1 | F#5:.5/> A5:.5~ A5:.5~ F#5:.5~ E5:2 | F#5:1/> D5:.5~ E5:.5~ B4:.5~ D5:.25~ B4:.25~ A4:.5~ F#4:.5 | A4:.5~ B4:.25~ D5:.25~ E5:.5~ D5:.5. D5:2"""
TB="""F#5:1.5/~ E5:.5~ D5:1~ B4:1 | D5:.5/~ E5:.5~ B4:3 | E5:1.5/~ D5:.5~ B4:1~ A4:1 | B4:.5/~ D5:.5~ A4:3 | F#4:1/~ A4:1~ B4:1~ D5:1 | E5:1.5/~ F#5:.5~ E5:1~ D5:1 | B4:.5/ D5:.5~ E5:.5 F#5:.5~ A5:1> F#5:.5~ E5:.5~ | E5:3 r:1"""
TBf="""r:4 | r:1.5 F#5:.25~ E5:.25~ D5:.5. E5:.25~ F#5:.25~ B5:1t | r:4 | r:1.5 E5:.25~ D5:.25~ B4:.5. D5:.25~ E5:.25~ F#5:1t | r:4 | r:4 | r:4 | r:1 E5:.25 F#5:.25 A5:.25 B5:.25 A5:.5. F#5:.5. E5:1t"""
TC="""D5:.5>. D5:.5. r:.5 B4:.25 D5:.25 E5:.5>. E5:.5. r:1 | F#5:.5>. F#5:.5. r:.5 E5:.25 F#5:.25 A5:.75> r:1.25 | B5:.25> A5:.25 F#5:.25 A5:.25 F#5:.25 E5:.25 D5:.25 E5:.25 D5:.25> B4:.25 A4:.25 B4:.25 A4:.25 F#4:.25 E4:.25 F#4:.25 | A4:.5>. A4:.5. A4:.5. A4:.25 B4:.25 A4:.75> r:1.25"""
TO="""D5:.5>. D5:.5. r:.5 E5:.25 F#5:.25 A5:.5>. A5:.5. r:1 | B5:.5>. A5:.5. F#5:.5. E5:.5. D5:.5>. B4:.5. r:1 | A4:.25> B4:.25 D5:.25 B4:.25 D5:.25 E5:.25 F#5:.25 E5:.25 F#5:.25> A5:.25 F#5:.25 E5:.25 D5:.25 E5:.25 B4:.25 E5:.25 | D5:.5>. r:.5 A4:.5. A4:.25 A4:.25 D5:.75> r:1.25"""
for s,n in ((TA,8),(TE,8),(TB,8),(TBf,8),(TC,4),(TO,4)): chk(s,n)
SC=(2,4,6,9,11); dz=dict(lead=.014,scale=SC,vib=(5.2,.13,.25),slide=.03,trill=10.5,shape=D,contour=.1,beat=4); eh=dict(quick=tEq,scale=SC,vib=(5.9,.34,.12),slide=.075,shape=D,contour=.1,swell=.1,scoop=1.8)
sing(tF,ck,q2(TA),A1*4,.6,0,**dz); sing(tF,ck,q2(TA),A2*4,.62,0,**dz); sing(tE,ck,q2(TE),A2*4,.6,0,**eh)
sing(tE,ck,q2(TB),B*4,.68,0,**eh); sing(tF,ck,q2(TBf),B*4,.5,0,**dz)
sing(tE,ck,q2(TC),CC*4,.62,0,**eh); sing(tF,ck,q2(TC),CC*4,.58,0,**dz); pluck(tZm,ck,q2(TC),CC*4,.62,0,D,ring=1.3)
sing(tF,ck,q2(TA),A3*4,.62,0,**dz); sing(tF2,ck,q2(TA),A3*4,.55,12,**dz); sing(tE,ck,q2(TE),A3*4,.66,0,**eh); pluck(tZm,ck,q2(TA),A3*4,.56,0,D,ring=1.3)
sing(tE,ck,q2(TO),OUT*4,.64,0,**eh); sing(tF,ck,q2(TO),OUT*4,.6,0,**dz); pluck(tZm,ck,q2(TO),OUT*4,.62,0,D,ring=1.3)
# ---- zither, moon lute, mouth organ, bass
RUN={1:'A5 F#5 E5 D5 B4 A4 F#4 E4',3:'E4 F#4 A4 B4 D5 E5 F#5 A5',5:'B5 A5 F#5 E5 D5 B4 A4 F#4',7:'D4 E4 F#4 A4 B4 D5 E5 F#5'}
def zheng(bar,v,run=True,busy=False):
    k=bar-A1 if bar<B else bar-A3
    for h in (0,1):
        c=[nn(x) for x in ch(bar,h)[2].split()]; 
        if h and run and k%8 in RUN:
            for i,x in enumerate(RUN[k%8].split()): tZ.play(ck(bar*4+2+i*.25),nn(x),.5,(v+.06*(i/7))*D(bar*4))
            return
        for i,j in enumerate((0,2,1,3)): tZ.play(ck(bar*4+h*2+i*.5),c[j]+(12 if c[j]<50 else 0),.7,v*(1.12 if i==0 else .9)*D(bar*4))
for bar in range(A1,B): zheng(bar,.5 if bar<A2 else .52)
for bar in range(A3,OUT): zheng(bar,.5,run=False)
for bar in range(B,CC): # soft shaking of the strings, then broken chords
    c=[nn(x) for x in ch(bar)[2].split()]
    for i,j in enumerate((0,1,2,3,2,3,1,2)): tZ.play(ck(bar*4+i*.5),c[j]+(12 if c[j]<50 else 0),.8,(.48 if i%4 else .56)*D(bar*4))
    if bar%2==0: tZt.playb(ck(bar*4),c[3]+12,ck(bar*4+7.6)-ck(bar*4),.5,env=[.3,.8,1,.8,.5])
def lute(bar,v): # the "chack" between the beats
    for h in (0,1):
        c=[nn(x) for x in ch(bar,h)[2].split()][1:]
        for at in (.5,1.5): 
            for i,x in enumerate(c[-2:]): tP.play(ck(bar*4+h*2+at)+i*.008,x+12,.12,v*D(bar*4)*(1 if at==.5 else .88))
for bar in list(range(A2,B))+list(range(A3,OUT)): lute(bar,.55)
for bar in list(range(A2,CC))+list(range(A3,OUT)): 
    n=2 if ',' in H[bar] else 1
    for h in range(n):
        for x in ch(bar,h)[2].split()[1:]: tS.play(ck(bar*4+h*(4/n)),nn(x)+12,ck(4/n*.94)-ck(0),.5*D(bar*4))
def bass(bar,v,full=True):
    for h in (0,1):
        r,f=nn(ch(bar,h)[0]),nn(ch(bar,h)[1]); r+=12 if r<33 else 0; f+=12 if f<33 else 0; b=bar*4+h*2
        tB.play(ck(b),r,ck(b+.95)-ck(b),v*D(b)); 
        if full: tB.play(ck(b+(1 if h==0 else 1)),f,ck(b+.45)-ck(b),v*.82*D(b)); 
        if h and full and bar%2: tB.play(ck(b+1.5),f+2 if f+2<nn(ch(bar+1)[0])+12 else r,ck(b+.4)-ck(b),v*.7*D(b))
for bar in range(A1,CC): bass(bar,.66)
for bar in range(A3,OUT): bass(bar,.72)
for s,at in ((TC,CC),(TO,OUT)):
    for i in range(4):
        r=nn(ch(at+i)[0]); r+=12 if r<33 else 0; tB.play(ck((at+i)*4),r,.3,.75); tB.play(ck((at+i)*4+.5),r,.2,.62); tB.play(ck((at+i)*4+2),nn(ch(at+i,1)[1])+(12 if nn(ch(at+i,1)[1])<33 else 0),.3,.7)
# ---- drums and brass
b_=lambda t,bar,p,v=1.,**k: beat(t,ck,bar,p,v,shape=D,**k)
def small(bar): beat(gS,ck,bar,'x...x...' if bar%2 else 'x.......',.9,cents=1000,bend=[(0,-1.2),(.5,0),(1,.2)],ln=.5)
for i,(dl,dh,bd,cy,g_) in enumerate((('X..X..X.x.x.X...','..x..x...x.x..xx','X.......X.......','X..X..X.....X...','x.......x.......'),('X..X..X.x.xxX...','..x..x...x....xx','X.......X.......','X..X..X.....X...','x.......x.......'),('X.xxX.xxX.xxX.xx','..x...x...x...x.','X.......X.......','....X.......X...','x...x...x...x...'),('X.X.X.X.XXXXXXXX','.x.x.x.x..x.x.xx','X...X...X.......','X...X...X.X.X.X.','x...x...x.x.x...'))): b_(dL,i,dl); b_(dH,i,dh); b_(dB,i,bd); b_(cS,i,cy); beat(gS,ck,i,g_,.95,cents=1000,bend=[(0,-1.2),(.5,0),(1,.2)],ln=.5)
gB.play(ck(0),None,3.5,.7)
for bar in range(A1,A2): b_(wb,bar,'x.o.x.oox.o.x.oo',.8); b_(dL,bar,'x.....o.x.o.....' if bar%2==0 else 'x.....o.........',.85); b_(dH,bar,'....o.......o.o.' if bar%2==0 else '....o...x.xxx.x.',.85); beat(dB,ck,bar,'x.......',.8); bar%2==0 and b_(fc,bar,'....x...')
for bar in range(A2,B): b_(wb,bar,'x.o.x.oox.o.x.oo',.8); b_(dL,bar,'x..xx.o.x..xx.o.' if bar%2==0 else 'x..xx.o.x.x.....',.9); b_(dH,bar,'..o...x...o...x.' if bar%2==0 else '..o...x.....xxx.',.9); b_(dB,bar,'x.......o.......',.9); b_(cS,bar,'..o...o...o...x.' if bar%2==0 else '..o...o.x...x...',.8); small(bar)
for k,bar in enumerate(range(B,CC)): # the drums only answer
    b_(wb,bar,'x...o...x...o.o.',.8)
    if k in (1,3): b_(dL,bar,'......x.x.x.x...',.85); b_(dH,bar,'.......x.x.x....',.7); b_(cS,bar,'............x...',.8)
    elif k==7: b_(dL,bar,'x...x...x.x.xxxx',.95); b_(dH,bar,'..x...x..x.xxxxx',.9); b_(cS,bar,'....x...x...x...',.9)
    else: b_(dL,bar,'x.......o.......',.8)
    beat(dB,ck,bar,'x.......',.75)
for k,at in ((0,CC),(1,OUT)): # stop and go
    for i,(dl,dh,cy) in enumerate((('X.X...xxX.X.x.xx','....xxx.....x.x.','X.X.....X.X.....'),('X.X...xxX...xxxx','....xxx.....x.x.','X.X.....X.......'),('x.x.x.x.x.x.x.x.','..x...x...x...x.','X.......X.......'),('X.X.X.xxX...xxxx' if not k else 'X...X.XXX...x.xx','....x.x.....xxxx' if not k else '.........xxx.x.x','X.X.X...X.......' if not k else 'X...X...X.......'))): b_(dL,at+i,dl); b_(dH,at+i,dh); b_(cS,at+i,cy); b_(dB,at+i,'X.......X.......'); beat(gS,ck,at+i,'x...x...',.95,cents=1000,bend=[(0,-1.2),(.5,0),(1,.2)],ln=.5)
for bar in range(A3,OUT): b_(wb,bar,'x.o.x.oox.o.x.oo',.9); b_(dL,bar,'X.xxx.x.X.xxx.x.' if bar%2==0 else 'X.xxx.x.X.x.X...',.95); b_(dH,bar,'..x..xx...x..xx.' if bar%2==0 else '..x..xx.....xxx.',.9); b_(dB,bar,'X.......x.......'); b_(cS,bar,'..x...x...x...x.' if bar%2==0 else '..x...x.X...X...',.92); small(bar)
for bar in (A2,A3,OUT): cC.play(ck(bar*4),None,2.2,.55 if bar==A2 else .7)
gB.play(ck(CC*4),None,3.,.6); gB.play(ck(A3*4),None,3.5,.66); gB.play(ck((BARS-1)*4+2),None,3.,.6)
def gl_to(tr,bar,v,cents,last,beat_=0): tr.play(ck(bar*4+beat_)-last/2**(cents/1200),None,2.2,v); tr.song.T
for t,bar,last in ((gu,A1,1.28),(gu,B,1.28),(gu,A3,1.28)):
    f=[r for r in t.inst.R]; t.playb(ck(bar*4)-last/2**(300/1200),None,2.4,.6,cents=300,lead=0.)
gd.playb(ck((B+3)*4+2.5),None,1.6,.5,cents=300,lead=0.)
tF.eq=[('hp',300),('pk',3200,2.5,.9),('hs',8000,-2.)]; tF2.eq=[('hp',500),('hs',7000,-5.)]; tE.eq=tEq.eq=[('hp',180),('pk',900,1.5,1.),('pk',3000,-2.5,1.),('hs',7000,-4.)]; tZ.eq=[('hp',150),('pk',350,-1.5,1.),('hs',6000,1.5)]; tZm.eq=[('hp',180),('hs',6000,1.)]; tP.eq=[('hp',220),('pk',900,2.,1.)]; tS.eq=[('hp',260),('pk',2600,-4.,.8),('lp',3600),('lp',4200)]; tB.eq=[('hp',36),('ls',110,2.),('pk',800,2.,1.)]; dL.eq=[('hp',60),('pk',160,3.,1.)]; dH.eq=[('hp',90),('pk',260,2.5,1.)]; cS.eq=[('hp',500),('hs',9000,-3.)]; cC.eq=[('hp',350),('hs',9000,-3.)]; gS.eq=[('hp',350)]
buzz(tF,5.,1500,4200,.10)
MIX=dict(rt=1.5,size=.9,wet=.85,bright=.55,pre=.016); MAS=dict(target=-15.5,glue=(-20,2.2),bands=(('ls',90,2.),('pk',300,-1.,.8),('hs',9000,1.)))
