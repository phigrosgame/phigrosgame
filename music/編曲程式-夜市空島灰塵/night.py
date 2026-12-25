import sys
from score import *
BPM=120.; BARS=64; ck=Clock(BPM,BARS*4+16,[(250,256,1.,.96)]); END=ck(BARS*4); S=Song(END+4.); rng2=np.random.default_rng(11)
SI,SA,SA2,SB,SA3,SG,SB2,SA4,ST=0,4,12,20,28,36,44,52,60
PT=[(0,.8),(3.9,.9),(4,.86),(12,.95),(19.5,1.),(20,.98),(27.5,1.08),(28,1.06),(35.5,1.04),(36,.9),(43.5,.98),(44,1.06),(51.5,1.14),(52,1.14),(59.5,1.14),(60,1.),(64,.9)]
D=lambda b: float(np.interp(b/4,[p[0] for p in PT],[p[1] for p in PT]))
hm=Inst(V+'Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Normal','sus',skip=.02,skipL=.12,att=.02,attL=.035,rel=.07); hv=Inst(V+'Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Vib','sus',skip=.02,skipL=.12,att=.025,attL=.04,rel=.09)
ac=Inst(I+'acc','sus',skip=.0,skipL=.06,att=.02,attL=.03,rel=.07,off=0); gt=Inst(I+'spanish-classical-guitar/samples','pluck',rel=.09,off=0,bright=.55)
tm=Inst(O+'Brass/Trumpet/straightM-sus','sus',skip=.0,skipL=.08,att=.012,attL=.03,rel=.07); tp=Inst(O+'Brass/Trumpet/susvib','sus',skip=.0,skipL=.1,att=.012,attL=.03,rel=.08); ts=Inst(O+'Brass/Trumpet/stac','pluck',rel=.1,off=12)
pn=Inst(V+'Chordophones/Zithers/Upright Piano, Knight/Sustains','pluck',rel=.12,off=12,bright=.35); cb=Inst(I+'dsmolken.double-bass/pizz','pluck',rel=.1,off=0,filt=r'^pizz')
vn=Inst(O+'Strings/Violin Section/susVib','sus',skip=.55,skipL=.95,att=.07,attL=.08,rel=.16); mar=Inst(V+'Idiophones/Struck Idiophones/Marimba','pluck',rel=.4)
K=lambda d,f,r=.25: Inst(V+d,'hit',filt=f,rel=r); M='Membranophones/Struck Membranophones/'; J='Idiophones/Struck Idiophones/'
cgO=K(M+'Conga','Conga_HitN'); cgS=K(M+'Conga','Quinto_HitFM1_v2|Conga_HitFM_v2'); cgT=K(M+'Conga','Tumba_HitN_v[234]'); cgG=K(M+'Conga','Conga_HitFM_v1|Quinto_HitFM1_v1')
bH=K(M+'Bongos','BongoH_Hit1'); bM=K(M+'Bongos','BongoH_HitMuted1'); bL=K(M+'Bongos','BongoL_Hit1'); gL=K(J+'Guiro','Guiro_Med'); gS=K(J+'Guiro/Legacy','short5|short2|short4'); cab=K(J+'Cabasa','Rub_v2|Rub_v1'); cow=K(J+'Cowbells','Cowbell2_Normal|Cowbell2_Muted'); cla=K(J+'Claves','Claves1_Hit_v[23]'); clap=K(J+'Claps','^Clap_'); wb=K(J+'Woodblock','click_f|click3'); cy=K(J+'Suspended Cymbal 1','hit_mp|hit_f|hit-|hit_pp|hit')
T=lambda i,g,p,r,n,**k: Track(S,i,g,p,r,name=n,**k)
tH=T(hm,2.5,-.06,.24,'harmonica'); tHv=T(hv,2.5,-.06,.24,'harmonicaV'); tA=T(ac,-.5,.32,.22,'accordion'); tAc=T(ac,-8,.62,.24,'accChords'); tG=T(gt,-1.5,-.62,.13,'guitar'); tGs=T(gt,2.5,-.12,.18,'guitarSolo'); tTm=T(tm,-3,.38,.26,'mutedTpt'); tTp=T(tp,-4.5,.3,.28,'trumpet'); tP=T(pn,-3.5,.5,.16,'piano'); tB=T(cb,3,0,.05,'bass'); tV=T(vn,-5,-.42,.32,'violins',human=.01)
P1=dict(human=.005); tCg=T(cgO,-6,.22,.12,'congaO',**P1); tCs=T(cgS,-8,.22,.12,'congaS',**P1); tCt=T(cgT,-6,.3,.12,'tumba',**P1); tCq=T(cgG,-15,.22,.1,'congaGhost',**P1); tBh=T(bH,-11,-.3,.12,'bongoH',**P1); tBm=T(bM,-14,-.3,.12,'bongoM',**P1); tBl=T(bL,-10,-.36,.12,'bongoL',**P1)
tGl=T(gL,-13,-.55,.1,'guiroL',**P1); tGc=T(gS,-14,-.55,.1,'guiroS',**P1); tCb=T(cab,-16,.55,.08,'cabasa',**P1); tCw=T(cow,-17,.42,.12,'cowbell',**P1); tCl=T(cla,-15,-.15,.22,'claves',**P1); tK=T(clap,-10,.0,.22,'claps',**P1); tCy=T(cy,-14,.2,.25,'cymbal')
VO={'Am':('A2',['E3','A3','C4','E4']),'Am/G':('G2',['E3','A3','C4','E4']),'F':('F2',['F3','A3','C4','E4']),'E7':('E2',['E3','G#3','B3','D4']),'Dm7':('D3',['F3','A3','C4','D4']),'C':('C3',['E3','G3','C4','E4']),'G/B':('B2',['D3','G3','B3','D4']),'Am7':('A2',['E3','G3','C4','E4']),'Em7':('E2',['E3','G3','B3','D4']),'F6':('F2',['F3','A3','C4','D4']),'C/E':('E2',['E3','G3','C4','E4']),'Bm7b5':('B2',['F3','A3','B3','D4'])}
A='Am Am/G F E7 Am Dm7 E7 Am'.split(); B='C G/B Am7 Em7 F6 C/E Dm7 E7'.split(); H='Am Am E7 E7'.split()+A+A+B+A+A+B+A+'Am Dm7 E7 Am'.split(); assert len(H)==BARS
root=lambda bar: nn(VO[H[bar%BARS]][0]); chord=lambda bar: [nn(x) for x in VO[H[bar%BARS]][1]]
FIF={'Am':'E2','Am/G':'E3','F':'C3','E7':'B2','Dm7':'A2','C':'G2','G/B':'D3','Am7':'E2','Em7':'B2','F6':'C3','C/E':'G2','Bm7b5':'F2'}
# ---- melodies
TA="""r:.5 E4:.5~ A4:1 C5:.5~ B4:.5~ A4:1 | B4:.5~ A4:.5~ G4:1~ E4:2 | r:.5 F4:.5~ A4:1 C5:.5~ B4:.5~ A4:1 | B4:1.5>~ G#4:.5~ E4:2 |
 r:.5 E4:.5~ A4:1 C5:.5~ B4:.5~ A4:1 | D5:1.5>~ C5:.5~ A4:1~ F4:1 | r:.5 E4:.5~ G#4:.5~ B4:.5~ D5:1>~ C5:.5~ B4:.5~ | A4:3 r:1"""
TA3="""r:.5 G4:.5~ C5:1 E5:.5~ D5:.5~ C5:1 | D5:.5~ C5:.5~ B4:1~ G4:2 | r:.5 A4:.5~ C5:1 E5:.5~ D5:.5~ C5:1 | D5:1.5>~ B4:.5~ G#4:2 |
 r:.5 G4:.5~ C5:1 E5:.5~ D5:.5~ C5:1 | F5:1.5>~ E5:.5~ C5:1~ A4:1 | r:.5 G#4:.5~ B4:.5~ D5:.5~ F5:1>~ E5:.5~ D5:.5~ | C5:3 r:1"""
TB="""G4:1.5~ E4:.5~ G4:1~ C5:1~ | B4:3 r:.5 G4:.5~ | A4:1.5~ E4:.5~ A4:1~ C5:1~ | B4:1~ G4:1~ E4:2 | F4:.5~ G4:.5~ A4:1~ C5:1~ A4:1~ | G4:1.5~ A4:.5~ G4:1~ E4:1 | F4:.5~ E4:.5~ D4:1~ F4:1~ A4:1~ | G#4:1~ B4:1~ D5:1~ E5:1"""
ANS="""r:4 | r:2.5 E5:.5. D5:.5. C5:.5. | r:4 | r:2.5 B4:.5. D5:.5. C5:.5. | r:4 | r:4 | r:4 | r:1 C5:.5. E5:.5. A5:1> r:1"""
ANB="""r:4 | r:1 D5:.5. E5:.5. G5:1.5 r:.5 | r:4 | r:2 B4:.5. D5:.5. E5:1 | r:4 | r:4 | r:4 | r:4"""
GS="""A4:.5 C5:.5 E5:.5 C5:.5 A5:1> G5:.5 E5:.5 | G5:.5 E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 G4:1 | F4:.5 A4:.5 C5:.5 E5:.5 F5:1> E5:.5 C5:.5 | D5:.5 B4:.5 G#4:.5 B4:.5 E5:1 r:.5 E5:.5 |
 E5:.25 F5:.25 E5:.5 D#5:.5 E5:.5 A4:.5 C5:.5 E5:1 | F5:.5 E5:.5 D5:.5 A4:.5 F5:.5 E5:.5 D5:.5 C5:.5 | B4:.5 C5:.5 D5:.5 E5:.5 F5:.5 D5:.5 G#4:.5 B4:.5 | A4:1.5 E5:.5 A5:1> r:1"""
CV="""E5:4~ | D5:2~ C5:2~ | C5:4~ | B4:2~ G#4:2~ | A4:2~ C5:2~ | D5:4~ | D5:2~ B4:2~ | C5:3 r:1"""
CVB="""E5:4~ | D5:4~ | C5:4~ | B4:4~ | A4:2~ C5:2~ | C5:2~ E5:2~ | F5:2~ D5:2~ | D5:1~ E5:1~ G#5:2"""
q=lambda s:seq(s)[0]
for s in (TA,TA3,TB,ANS,ANB,GS,CV,CVB): assert abs(seq(s)[1]-32)<1e-6,(seq(s)[1],s[:30])
# ---- the hands
def bass(bar,v):
    b=bar*4; r=root(bar); f=nn(FIF[H[bar]]); 
    while f<r-7: f+=12
    n=root(bar+1); z=n+(1 if bar%2 else -1) if abs(n-r)>1 else r+12 if r<41 else r
    if abs(z-r)>12: z=n
    tB.play(ck(b),r,ck(b+1.35)-ck(b),v*D(b)); tB.play(ck(b+1.5),f,ck(b+.42)-ck(b),v*.86*D(b)); tB.play(ck(b+3),z if bar%4==3 else r+(12 if r<40 else 0),ck(b+.85)-ck(b),v*.92*D(b))
def strum(bar,at,v,ln=.16,up=False):
    c=chord(bar); c=c[::-1] if up else c
    for k,n in enumerate(c): tG.play(ck(bar*4+at)+k*.009,n,ln,v*D(bar*4)*(1-.05*k))
def guitar(bar,v): 
    for at,w,l,u in ((1,1.,.13,False),(1.5,.62,.09,True),(3,1.,.15,False),(3.5,.72,.1,True)): strum(bar,at,v*w,l,u)
def montuno(bar,v):
    c=chord(bar); hi=sorted(n+12 for n in c); o=hi[-1]; ins=hi[1:3]; pat=((0,'o'),(1,'i'),(1.5,'o'),(2.5,'i'),(3.5,'o')) if bar%2==0 else ((.5,'i'),(1.5,'o'),(2.5,'i'),(3,'i'),(3.5,'o'))
    for at,w in pat:
        t=ck(bar*4+at); l=ck(.42)-ck(0)
        cc=c if at<3.5 or bar+1>=BARS else chord(bar+1); hh=sorted(n+12 for n in cc)
        for n in ((hh[-1],hh[-1]-12) if w=='o' else hh[1:3]): tP.play(t,n,l,v*D(bar*4)*(1. if w=='o' else .86))
def perc(bar,lv):
    b=bar*4; d=D(b); p=lambda t,at,v,ln=.4: t.play(ck(b+at),None,ln,v*d)
    p(tGl,0,.5,.7); p(tGc,1,.5); p(tGc,1.5,.42); p(tGl,2,.46,.7); p(tGc,3,.52); p(tGc,3.5,.44)
    p(tCs,1,.62); p(tCg,3,.6); p(tCg,3.5,.66)
    for at,v in ((0,.36),(.5,.26),(1.5,.28),(2,.34),(2.5,.26)): p(tCq,at,v)
    if bar%2: p(tCt,2.5,.5); p(tCt,3,.3)
    if lv>1:
        for k in range(8): p(tCb,k*.5,(.62 if k in(2,6) else .4 if k%2==0 else .3))
        for at,t,v in ((0,tBh,.55),(.5,tBm,.3),(1,tBh,.36),(1.5,tBm,.3),(2,tBh,.52),(2.5,tBm,.32),(3,tBl,.56),(3.5,tBm,.34)): p(t,at,v)
    if lv>2:
        for k in range(4): p(tCw,k,.55 if k%2==0 else .38)
def fill(bar): # bongos run into the next part
    b=bar*4; 
    for k,(at,t,v) in enumerate(((2,tBh,.6),(2.25,tBh,.45),(2.5,tBh,.6),(2.75,tBl,.5),(3,tBl,.62),(3.25,tBh,.5),(3.5,tBl,.7),(3.75,tBl,.55))): t.play(ck(b+at),None,.3,v*D(b)*1.1)
def cha(bar): # cha - cha - cha
    b=bar*4
    for at,v in ((2,.62),(2.5,.62),(3,.8)): 
        tK.play(ck(b+at),None,.3,v*D(b)); strum(bar,at,.7,.09); tB.play(ck(b+at),root(bar),.12,.7)
for bar in range(BARS):
    lv=1 if bar<SA2 or bar>=ST or SG<=bar<SG+4 else 2 if bar<SA3 or SG+4<=bar<SB2 else 3
    if bar>=2: perc(bar,lv)
    elif bar>=0: p=lambda t,at,v: t.play(ck(bar*4+at),None,.5,v*D(bar*4)); p(tGl,0,.5); p(tGc,1,.5); p(tGc,1.5,.42); p(tGl,2,.46); p(tGc,3,.52); p(tGc,3.5,.44)
    last=bar in (SA2-1,SA3-1,SG-1,ST-1,BARS-1)
    if last and bar!=BARS-1: cha(bar); tB.play(ck(bar*4),root(bar),ck(1.3)-ck(0),.6*D(bar*4)); strum(bar,1,.45)
    else: bass(bar,.66); guitar(bar,.5 if bar<SA2 else .46)
    if SA3<=bar<SG and not last or bar>=SB2 and bar<ST and not last: montuno(bar,.44)
    if bar in (SB-1,SB2-1,SA4-1): fill(bar)
    if SB<=bar<SA3 or SB2<=bar<SA4: 
        for n in chord(bar): tAc.play(ck(bar*4),n+12,ck(3.8)-ck(0),.5*D(bar*4),leg=bar not in (SB,SB2))
for bar in (SA3,SB2,SA4): tCy.play(ck(bar*4),None,2.,.6)
for bar in range(SG,SB2): # the son clave under the guitar
    for at in ((1,2) if bar%2==0 else (0,1.5,3)): tCl.play(ck(bar*4+at),None,.3,.5)
def tune(s,at,v,up=0,t1=tH,t2=tHv):
    n=q(s); a=[x for x in n if x[1]<1.4]; b=[x for x in n if x[1]>=1.4]
    line(t1,ck,a,at*4,v,up,D,contour=.12,beat=4); line(t2,ck,b,at*4,v,up,D,contour=.12,swell=.1,beat=4)
line(tGs,ck,q("A3:.5 E4:.5 A4:.5 C5:.5 B4:.5 A4:.5 E4:1 | A3:.5 E4:.5 A4:.5 C5:.5 E5:1 C5:1 | B3:.5 E4:.5 G#4:.5 B4:.5 D5:.5 C5:.5 B4:1 | E5:.5 D5:.5 B4:.5 G#4:.5 E4:1 r:1"),0,.56,0,D,contour=.12)
tune(TA,SA,.62); tune(TA,SA2,.64); line(tTm,ck,q(ANS),SA2*4,.6,0,D,contour=.06)
line(tA,ck,q(TB),SB*4,.64,0,D,contour=.12,swell=.1); line(tTm,ck,q(ANB),SB*4,.5,0,D); line(tV,ck,q(CVB),SB*4,.42,0,D)
tune(TA,SA3,.7); line(tA,ck,q(TA),SA3*4,.5,12,D,contour=.08); line(tTm,ck,q(ANS),SA3*4,.6,0,D)
line(tGs,ck,q(GS),SG*4,.68,0,D,contour=.14)
line(tA,ck,q(TB),SB2*4,.66,0,D,contour=.12,swell=.1); line(tV,ck,q(TB),SB2*4,.62,12,D,contour=.1,swell=.12); line(tTm,ck,q(ANB),SB2*4,.58,0,D); line(tH,ck,q(CVB),SB2*4,.36,-12,D)
tune(TA,SA4,.72); line(tTp,ck,q(TA3),SA4*4,.62,0,D,contour=.1); line(tA,ck,q(TA),SA4*4,.5,12,D); line(tV,ck,q(CV),SA4*4,.56,0,D,swell=.1)
line(tH,ck,q("r:4 | r:.5 F4:.5~ A4:.5~ D5:.5~ C5:1~ A4:1 | r:.5 E4:.5~ G#4:.5~ B4:.5~ D5:1~ B4:1 | A4:1.5 r:2.5"),ST*4,.58,0,D); line(tTm,ck,q("r:1 A4:.5. C5:.5. E5:1 r:1 | r:4 | r:4 | r:2 E5:.5. E5:.5. E5:.5> r:.5"),ST*4,.55,0,D)
tH.eq=tHv.eq=[('hp',200),('pk',2900,-4.5,.8),('hs',4600,-12.),('lp',9500)]; tA.eq=[('hp',180),('pk',1100,-2.,1.)]; tAc.eq=[('hp',250),('pk',1200,-3,1.)]; tG.eq=[('hp',140),('pk',280,-3.,1.),('hs',5000,2.5)]; tGs.eq=[('hp',90),('pk',300,-2.,1.),('hs',4500,2.)]; tB.eq=[('hp',36),('ls',110,2.5),('pk',800,2.,1.)]; tP.eq=[('hp',200),('pk',400,-2.,1.)]; tV.eq=[('hp',220),('hs',9000,1.5)]; tTm.eq=[('hp',250),('pk',3000,-2.,1.)]; tTp.eq=[('hp',200)]
MIX=dict(rt=1.1,size=.6,wet=.8,bright=.6,pre=.012); MAS=dict(target=-16.,glue=(-20,2.2),bands=(('pk',300,-1.,.8),('hs',9000,1.)))
