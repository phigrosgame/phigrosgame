# 3  the old singing hall: twangy guitar, little organ, tenor sax, a go-go beat. A minor, 140
from pal import *
BPM=140.; BARS=48; ck=Clock(BPM,BARS*4+16); END=ck(BARS*4); S=Song(END+4.)
IN,A1,A2,B1,A3,SO,A4,OUT=0,4,12,20,28,32,40,48
BARS=48
D=shapeD([(0,.95),(4,.92),(11.5,.98),(12,1.),(19.5,1.05),(20,.96),(27.5,1.06),(28,1.04),(32,.98),(39.5,1.06),(40,1.1),(48,1.08)])
T=lambda i,g,p,r,n,**k: Tr(S,i,g,p,r,name=n,**k)
g1=twang('green',.1,.25); g2=chick('black'); g3=twang('black',.06,.5); bs=swag(.05); tx=tenorV(); tn=tenorN(); ac=accHN(); hm_=Inst(Q+'karoryfer.black-and-green-guitars/Samples/green/hammer','pluck',rel=.1,off=-12,bright=.25)
tG=T(g1,-.5,-.12,.12,'lead guitar'); tR=T(g2,-2.5,-.55,.14,'rhythm guitar',human=.007); tR2=T(g3,-9.,.55,.14,'chords'); tB=T(bs,1.5,0,.03,'bass'); tX=T(tx,1.,.16,.24,'tenor sax'); tXn=T(tn,-1.5,.2,.22,'sax fills'); tA=T(ac,-5.,.38,.22,'accordion'); tO=T(ac,-7.5,.36,.2,'reeds'); tH=T(hm_,-.5,-.12,.12,'lead hammer')
P1=dict(human=.004)
kc=T(D_('kick_snoff'),1.,0,.05,'kick',**P1); sn=T(D_('snare_center','_v[5678]_'),-3.5,.04,.14,'snare',**P1); sg=T(D_('snare_center','_v[123]_'),-13.,.04,.12,'ghosts',**P1); hh=T(D_('hh_closed'),-12.,.3,.06,'hat',**P1); ho=T(D_('hh_half','.',.1),-13.,.3,.08,'half hat',**P1); cr=T(D_('crash_crash','.',.8),-11.,-.22,.2,'crash',**P1); tl=T(D_('ltom_center','_v[45678]_'),-4.,.3,.14,'tom low',**P1); th=T(D_('htom_center','_v[45678]_'),-5.,-.2,.14,'tom high',**P1)
tb=T(K(J+'Tambourine 2','Hit'),-15.,-.42,.12,'tambourine',**P1); cw=T(K(J+'Cowbells','Cowbell2_Normal|Cowbell2_Muted'),-18.,.46,.1,'cowbell',**P1); bo=T(K(M+'Bongos','BongoH_Hit1|BongoL_Hit1'),-14.,-.35,.12,'bongos',**P1); clp=T(Inst(Q+'body_percussion/Samples/body','hit',filt='handclap_vl2',rel=.15),-11.,.1,.2,'claps',**P1); vs=T(K(J+'Vibraslap/Legacy'),-15.,.4,.25,'rattle',**P1); wb=T(K(J+'Woodblock','click_f|click_ff|click3'),-14.,.36,.18,'woodblock',**P1)
CH={'Am':('A1','E2','A3 C4 E4'),'Dm':('D2','A1','A3 D4 F4'),'E7':('E1','B1','G#3 B3 D4 E4'),'F':('F1','C2','A3 C4 F4'),'G':('G1','D2','G3 B3 D4'),'C':('C2','G1','G3 C4 E4'),'E':('E1','B1','G#3 B3 E4')}
Ha='Am Am Dm Am F G E7 Am'.split(); Hb='F C Dm Am F C E7 E7'.split(); Hs='Am G F E Am G F E7'.split()
H='Am G F E7'.split()+Ha+Ha+Hb+'Am G F E7'.split()+Hs+Ha; assert len(H)==BARS,len(H)
# ---- tunes
TA="""A4:1> E4:.5 A4:.5 C5:1 B4:.5~ A4:.5 | E5:1.5/> D5:.5~ C5:.5 B4:.5~ A4:1 | F5:1>/ E5:.5~ D5:.5 A4:1 D5:.5~ E5:.5 | C5:.5 D5:.5~ C5:.5 B4:.5~ A4:2 |
 A4:1> F4:.5 A4:.5 C5:1 D5:.5~ C5:.5 | B4:.5 C5:.5~ D5:.5 B4:.5 G4:1 B4:1 | G#4:.5> B4:.5 D5:.5 F5:.5~ E5:1/ D5:.5~ B4:.5 | A4:1.5> E4:.5 A4:1 r:1"""
TB="""C5:1.5/~ A4:.5~ C5:1~ F5:1~ | E5:3 D5:.5~ C5:.5~ | D5:1.5~ C5:.5~ D5:1~ F5:1~ | E5:3 r:1 | C5:1.5/~ A4:.5~ C5:1~ F5:1~ | E5:1.5~ G5:.5~ E5:1~ C5:1 | B4:1/~ C5:.5~ D5:.5~ F5:1~ D5:1~ | E5:2.5~ D5:.5~ C5:.5~ B4:.5"""
RI="""A3:.5> C4:.5 E4:.5 A4:.5 G4:.5 E4:.5 C4:.5 A3:.5 | G3:.5> B3:.5 D4:.5 G4:.5 F4:.5 D4:.5 B3:.5 G3:.5 | F3:.5> A3:.5 C4:.5 F4:.5 E4:.5 C4:.5 A3:.5 F3:.5 | E3:.5> G#3:.5 B3:.5 D4:.5 E4:.5> E4:.5 E4:.5 E4:.5"""
FX="""r:4 | r:2 E5:.5. E5:.5. C5:.5. A4:.5. | r:4 | r:2 A4:.5. C5:.5. E5:.5. G5:.5. | r:4 | r:2 D5:.5. B4:.5. G4:.5. D5:.5. | r:4 | r:1.5 E5:.5.> A5:.5.> r:1.5"""
SOL="""E5:.5> E5:.25 E5:.25 E5:.5 G5:.5 E5:.5 D5:.5 C5:.5 A4:.5 | D5:.5> D5:.25 D5:.25 D5:.5 E5:.5 D5:.5 B4:.5 G4:.5 B4:.5 | C5:.5> C5:.25 C5:.25 C5:.5 D5:.5 C5:.5 A4:.5 F4:.5 A4:.5 | B4:.5 G#4:.5 B4:.5 D5:.5 E5:1/> E5:.5 F5:.5 |
 A5:1/> G5:.5 E5:.5 C5:.5 E5:.5 G5:.5 E5:.5 | G5:1/> F5:.5 D5:.5 B4:.5 D5:.5 F5:.5 D5:.5 | F5:1/> E5:.5 C5:.5 A4:.5 C5:.5 E5:.5 C5:.5 | B4:.25> B4:.25 C5:.25 C5:.25 D5:.25 D5:.25 E5:.25 E5:.25 F5:.25 F5:.25 E5:.25 E5:.25 D5:.25 D5:.25 B4:.25 B4:.25"""
CT="""E5:4~ | C5:2~ E5:2~ | D5:2~ F5:2~ | E5:3 r:1 | C5:2~ A4:2~ | D5:2~ B4:2~ | D5:2~ G#4:2~ | A4:3 r:1"""
for s,n in ((TA,8),(TB,8),(RI,4),(FX,8),(SOL,8),(CT,8)): chk(s,n)
gk=dict(shape=D,ring=1.0,contour=.1,acc=.12,ham=tH); sx=dict(scale=(0,2,4,5,7,9,11),vib=(5.4,.12,.3),slide=.05,shape=D,contour=.08,swell=.12,scoop=1.2,lead=.02)
pick(tG,ck,q2(RI),IN*4,.66,0,**gk); pick(tG,ck,q2(TA),A1*4,.7,0,**gk); pick(tG,ck,q2(TA),A2*4,.7,0,**gk); sing(tXn,ck,q2(FX),A2*4,.62,0,stac=.62,**{k:v for k,v in sx.items() if k!='swell'})
sing(tX,ck,q2(TB),B1*4,.72,0,**sx); pick(tG,ck,q2(RI),A3*4,.7,0,**gk); pick(tG,ck,q2(SOL),SO*4,.72,0,**gk)
pick(tG,ck,q2(TA),A4*4,.72,0,**gk); sing(tX,ck,q2(TA),A4*4,.66,0,**sx); line(tA,ck,seq(re.sub(r'[/tmg\\]','',TA))[0],A4*4,.56,12,D,contour=.08); sing(tXn,ck,q2(CT),SO*4,.5,0,**sx)
# ---- the band
def org(bar,pat,v,ln=.34):
    c=[nn(x)+12 for x in CH[H[bar%BARS]][2].split()]
    for i,ch_ in enumerate(pat):
        if ch_ in 'xo': 
            for n in c: tO.play(ck(bar*4+i*.5),n,(ck(ln)-ck(0)) if ch_=='x' else ck(1.6)-ck(0),v*(1 if i%2 else .85)*D(bar*4))
def orgline(s,at,v,up=0):
    for b,d,ns,f in q2(s): tO.play(ck(at+b),ns[0]+up,(ck(at+b+d)-ck(at+b))*.92,v+.12)
def rhythm(bar,v): # chack on two and four, a scratch before it
    c=[nn(x) for x in CH[H[bar%BARS]][2].split()]
    for at,w in ((1,1.),(1.5,.55),(3,1.),(3.5,.62)):
        for k,n in enumerate(c if at%2 else c[::-1]): tR.play(ck(bar*4+at)+k*.007,n,.11,v*w*D(bar*4))
def bass(bar,v,walk=False):
    r,f=nn(CH[H[bar%BARS]][0]),nn(CH[H[bar%BARS]][1]); nx=nn(CH[H[(bar+1)%BARS]][0]); r+=12 if r<28 else 0; f+=12 if f<r-7 else 0; f-=12 if f>r+9 else 0
    o=r+12; tr3=r+(3 if H[bar%BARS] in('Am','Dm') else 4); ap=nx+(12 if nx<28 else 0); ap=ap-1 if ap>r else ap+1 if ap<r else r+7
    P_=((0,r,.9),(1,r,.42),(1.5,tr3,.42),(2,f if f>r else f+12,.9),(3,o,.42),(3.5,ap if bar%2 else f if f>r else f+12,.42)) if not walk else ((0,r,.45),(.5,r,.45),(1,tr3,.45),(1.5,r,.45),(2,r+7,.45),(2.5,r+7,.45),(3,o,.45),(3.5,ap,.45))
    for at,n,l in P_: tB.play(ck(bar*4+at),n,ck(l)-ck(0),v*(1.05 if at in(0,2) else .9)*D(bar*4))
for bar in range(BARS):
    bass(bar,.7,walk=(SO<=bar<A4)); 
    if bar>=IN+2: rhythm(bar,.6)
    if A1<=bar<A2: org(bar,'...x...x',.62) if bar%2 else org(bar,'...x..xx',.62)
    elif A2<=bar<B1: org(bar,'.x.x.x.x',.62)
    elif SO<=bar<A4: org(bar,'..x...x.',.66)
    elif bar>=A4: org(bar,'.x.x.x.x',.62)
for b0,bars_ in ((B1,range(B1,A3)),): # held chords under the singer
    for bar in bars_:
        for n in [nn(x)+12 for x in CH[H[bar]][2].split()]: tA.play(ck(bar*4),n,ck(3.85)-ck(0),.46*D(bar*4)); 
        c=[nn(x) for x in CH[H[bar]][2].split()]
        for i,j in enumerate((0,1,2,1,2,1,0,1)): tR2.play(ck(bar*4+i*.5),c[j]+12,.5,(.6 if i%4==0 else .5)*D(bar*4))
orgline(RI,IN*4,.5,12); orgline(RI,A3*4,.55,12)
# ---- drums
b_=lambda t,bar,p,v=1.,**k: beat(t,ck,bar,p,v,shape=D,**k)
def fill(bar,big=True): b_(th,bar,'........xxx.....' if big else '............x...',.95); b_(tl,bar,'...........xxxxx' if big else '.............xxx',.95); b_(sn,bar,'....X...xx......' if big else '....X.....X.....',.95)
for bar in range(BARS):
    endb=bar in (A1-1,A2-1,B1-1,A3-1,SO-1,A4-1,BARS-1)
    if bar==0: b_(kc,bar,'X.......X.......'); b_(sn,bar,'....X.......X...'); b_(hh,bar,'x.x.x.x.x.x.x.x.',.8); b_(tb,bar,'x.x.X.x.x.x.X.x.',.8); continue
    b_(kc,bar,'X.....x.X.....x.' if not endb else 'X.....x.X.......',.95)
    if endb: fill(bar,bar in(A1-1,B1-1,SO-1,A4-1,BARS-1))
    else: b_(sn,bar,'....X.......X...' if B1<=bar<A3 else '....X..x....X...' if bar%2==0 else '....X.....x.X...',.95); b_(sg,bar,'..g....g.g.....g',.9)
    b_(hh,bar,'x.o.x.o.x.o.x.o.' if not endb else 'x.o.x.o.........',.85); b_(tb,bar,'o.o.X.o.o.o.X.o.',.85 if bar>=A2 else .7)
    if A2<=bar<B1 or bar>=A4: b_(clp,bar,'....x.......x...',.8); b_(cw,bar,'x...x...x...x...',.75)
    if B1<=bar<A3 or SO<=bar<A4: b_(bo,bar,'x.oxo.x.x.oxo.xo',.75); b_(wb,bar,'x..x..x...x.x...',.8)
for bar in (A1,A2,B1,A3,SO,A4): cr.play(ck(bar*4),None,1.8,.6 if bar!=A4 else .75)
for bar in (B1,SO): vs.play(ck(bar*4-1),None,1.2,.6)

for t in (tG,tH): t.eq=[('hp',110),('pk',2400,3.,.8),('hs',6500,-3.)]; warm(t,1.25); wobble(t,6.1,.16); through(t,spring(),.34,200,4200)

tR.eq=[('hp',220),('pk',1800,2.,.8),('hs',7000,-4.)]; through(tR,spring(1.,9),.16,300,3500); tR2.eq=[('hp',200),('hs',5000,-3.)]; wobble(tR2,5.1,.3); through(tR2,spring(1.4,11),.3)
tB.eq=[('hp',34),('pk',90,2.5,.8),('pk',750,3.,1.),('lp',4200)]; warm(tB,1.3); tX.eq=[('hp',130),('pk',2800,-1.5,1.),('hs',7000,-2.)]; tXn.eq=[('hp',150),('hs',7000,-2.)]; tA.eq=[('hp',220),('pk',1100,-2.,1.)]; tO.eq=[('hp',240),('pk',1200,-2.,1.),('hs',6000,-2.)]; kc.eq=[('hp',38),('pk',62,3.,.9),('pk',350,-4.,1.),('pk',3000,2.,1.)]; sn.eq=[('hp',120),('pk',200,2.,1.),('hs',7000,1.)]; tb.eq=[('hp',2500)]; hh.eq=[('hp',3500)]; cr.eq=[('hp',350)]
MIX=dict(rt=1.4,size=.9,wet=1.08,bright=.5,pre=.014); MAS=dict(target=-15.5,glue=(-20,2.4),bands=(('pk',300,-1.,.8),('hs',9000,.5)))
