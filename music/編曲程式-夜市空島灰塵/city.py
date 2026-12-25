import sys
from score import *
BPM=138.; BAR=3; BARS=80; ck=Clock(BPM,BARS*3+12,[(21,24,1.,.93),(24,27,.96,1.),(117,120,1.,.95),(165,168,1.,.9),(168,171,.95,1.),(213,216,1.,.94),(234,240,1.,.9)])
END=ck(BARS*3); S=Song(END+5.)
def D(b): # the whole band breathes: how loud each stretch is
    bar=b/3
    pts=[(0,.80),(7,.9),(8,.92),(16,1.0),(20,1.02),(24,.92),(32,1.0),(35,1.06),(40,1.0),(41,.86),(48,.98),(55,1.12),(56,1.1),(66,1.2),(71,1.08),(72,.88),(80,.74)]
    return float(np.interp(bar,[p[0] for p in pts],[p[1] for p in pts]))
fl=Inst(O+'Woodwinds/Flute/susvib','sus',skip=.02,skipL=.13,att=.03,attL=.05,rel=.13)
pic=Inst(O+'Woodwinds/Piccolo/Sus','sus',skip=.02,skipL=.12,att=.02,attL=.04,rel=.1)
cl=Inst(O+'Woodwinds/Clarinet/susLong','sus',skip=.03,skipL=.15,att=.04,attL=.06,rel=.14)
ob=Inst(O+'Woodwinds/Oboe/Vib','sus',skip=.02,skipL=.15,att=.03,attL=.05,rel=.12)
vn=Inst(O+'Strings/Violin Section/susVib','sus',skip=.55,skipL=.95,att=.09,attL=.09,rel=.2)
va=Inst(O+'Strings/Viola Section/susvib','sus',skip=.45,skipL=.8,att=.12,attL=.1,rel=.25)
vc=Inst(O+'Strings/Cello Section/susvib','sus',skip=.4,skipL=.75,att=.09,attL=.09,rel=.22)
hn=Inst(O+'Brass/F Horn/sus','sus',skip=.04,skipL=.2,att=.05,attL=.07,rel=.2)
vnP=Inst(O+'Strings/Violin Section/Pizz','pluck',rel=.25); vaP=Inst(O+'Strings/Viola Section/pizz','pluck',rel=.25); vcP=Inst(O+'Strings/Cello Section/pizzT','pluck',rel=.35)
cb=Inst(I+'dsmolken.double-bass/pizz','pluck',rel=.16,off=0,filt=r'^pizz')
hp=Inst(V+'Chordophones/Composite Chordophones/Concert Harp','pluck',rel=1.3,off=0); gl=Inst(V+'Idiophones/Struck Idiophones/Glockenspiel','pluck',rel=1.2); mar=Inst(V+'Idiophones/Struck Idiophones/Marimba','pluck',rel=.5)
gt=Inst(I+'spanish-classical-guitar/samples','pluck',rel=.12,off=0,bright=.6)
pno=Inst(V+'Chordophones/Zithers/Upright Piano, Knight/Sustains','pluck',rel=.25,off=12,bright=.55)
K=lambda d,f: Inst(V+d,'hit',filt=f,rel=.3)
sh=K('Idiophones/Struck Idiophones/Shaker, Small','HighFaster|High'); tri=K('Idiophones/Struck Idiophones/Triangles','Triangle1_Hit_|Triangle1_HitM'); tam=K('Idiophones/Struck Idiophones/Tambourine 1','Hit|Shake'); bd=K('Membranophones/Struck Membranophones/Bass Drum 1','.'); cym=K('Idiophones/Struck Idiophones/Suspended Cymbal 1','cresc_2s'); cymh=K('Idiophones/Struck Idiophones/Suspended Cymbal 1','hit_mp|hit_pp'); 
T=lambda i,g,p,r,n,**k: Track(S,i,g,p,r,name=n,**k)
tFl=T(fl,1,.12,.34,'flute',human=.007); tPic=T(pic,-7,.25,.4,'piccolo'); tCl=T(cl,-4,-.22,.32,'clarinet'); tOb=T(ob,-4,.05,.34,'oboe'); tVn=T(vn,-1.5,-.35,.38,'violins',human=.01); tVa=T(va,-5,.2,.38,'violas',human=.012); tVc=T(vc,0.5,.38,.34,'celli',human=.01); tHn=T(hn,-3.5,-.1,.42,'horn',human=.01)
tVnP=T(vnP,-3,-.3,.28,'vlnPizz'); tVaP=T(vaP,-3,.15,.26,'vlaPizz'); tVcP=T(vcP,-6,.35,.24,'vcPizz'); tCb=T(cb,2.5,.05,.08,'bass'); tHp=T(hp,-8,-.45,.3,'harp'); tGl=T(gl,-10,.4,.4,'glock'); tGt=T(gt,-3,.45,.16,'guitar')
tSh=T(sh,-8,.5,.12,'shaker'); tTri=T(tri,-21,-.5,.3,'triangle'); tTam=T(tam,-10,-.4,.2,'tamb'); tBd=T(bd,-3,0,.18,'bassdrum'); tCy=T(cym,-9,-.2,.3,'cymbal'); tCh=T(cymh,-15,.3,.3,'cymhit')
# ------------------------------------------------------------------ harmony
CH={'D':('D3',['A3','D4','F#4'],['D3','A3','D4','F#4','A4','D5']),'D/C#':('C#3',['A3','C#4','E4'],['C#3','A3','C#4','E4','A4','C#5']),'Bm7':('B2',['A3','D4','F#4'],['B2','F#3','A3','D4','F#4','B4']),'F#m/A':('A2',['A3','C#4','F#4'],['A2','F#3','A3','C#4','F#4','A4']),'Gmaj7':('G2',['B3','D4','F#4'],['G2','D3','B3','D4','F#4','B4']),'Gm6':('G2',['Bb3','D4','E4'],['G2','D3','Bb3','D4','E4','G4']),'D/F#':('F#2',['A3','D4','F#4'],['F#2','D3','A3','D4','F#4','A4']),'A7s':('A2',['A3','D4','G4'],['A2','E3','A3','D4','G4','A4']),'A7':('A2',['G3','C#4','E4'],['A2','E3','G3','C#4','E4','A4']),'Em7':('E3',['B3','D4','G4'],['E2','B2','G3','D4','G4','B4']),'D/A':('A2',['A3','D4','F#4'],['A2','F#3','A3','D4','F#4','A4']),
 'F7/A':('A2',['A3','C4','Eb4'],['A2','F3','A3','C4','Eb4','A4']),'Bbmaj7':('Bb2',['A3','D4','F4'],['Bb2','F3','A3','D4','F4','A4']),'Bb6':('Bb2',['G3','D4','F4'],['Bb2','F3','G3','D4','F4','Bb4']),'F/A':('A2',['A3','C4','F4'],['A2','F3','A3','C4','F4','A4']),'Gm7':('G2',['Bb3','D4','F4'],['G2','D3','Bb3','D4','F4','Bb4']),'Gm7/F':('F2',['Bb3','D4','G4'],['F2','D3','Bb3','D4','G4','Bb4']),'Ebmaj7':('Eb3',['G3','Bb3','D4'],['Eb2','Bb2','G3','Bb3','D4','G4']),'F9s':('F2',['G3','Bb3','Eb4'],['F2','C3','G3','Bb3','Eb4','G4']),'C9':('C3',['G3','Bb3','E4'],['C3','G3','Bb3','D4','E4','Bb4']),'Em7/A':('A2',['G3','B3','D4'],['A2','E3','G3','B3','D4','G4']),'Bb/D':('D3',['Bb3','D4','F4'],['D3','Bb3','D4','F4','Bb4','D5']),'Dmaj7':('D3',['A3','C#4','F#4'],['D3','A3','C#4','F#4','A4','C#5']),'G/D':('D3',['B3','D4','G4'],['D3','G3','B3','D4','G4','B4']),'Gm6/D':('D3',['Bb3','D4','E4'],['D3','G3','Bb3','D4','E4','G4'])}
A='D D/C# Bm7 F#m/A Gmaj7 Gm6 D/F# A7s D D/C# Bm7 D/A Em7 A7 D D'.split(); A2=A[:-1]+['F7/A']
B='Bbmaj7 Bb6 F/A F/A Gm7 Gm7/F Ebmaj7 F9s Bbmaj7 Bb/D Gm7 C9 Em7 Em7/A A7s A7'.split()
IN='D Gmaj7 D Gm6 D Gmaj7 Em7/A A7'.split(); OUT='D Gm6/D D Gm6/D D G/D Em7/A A7'.split()
H=IN+A+A2+B+A+OUT; assert len(H)==BARS,len(H); SA,SA2,SB,SA3,SO=8,24,40,56,72
# ------------------------------------------------------------------ tunes
TA="""A4:1~ | F#5:2~ E5:1~ | D5:1~ E5:1~ F#5:1~ | A5:2~ F#5:1~ | C#5:2 A4:1~ | B4:1~ D5:1~ F#5:1~ | E5:2~ D5:1 | A4:1~ D5:1~ F#5:1~ | E5:2 A4:1~ |
 F#5:2~ E5:1~ | D5:1~ E5:1~ F#5:1~ | B5:2>~ A5:1~ | F#5:2~ D5:1 | G5:1~ F#5:1~ G5:1~ | B5:1>~ A5:1~ C#5:1~ | D5:3~ | D5:2"""
TB="""D4:3 | F4:2~ G4:1~ | A4:3 | C5:2~ A4:1~ | Bb4:3 | D5:2~ Bb4:1~ | G4:3 | G4:1~ A4:1~ Bb4:1~ | D5:3> | C5:2~ Bb4:1 | A4:1~ Bb4:1~ D5:1~ | E5:3> | G4:2~ B4:1~ | D5:2~ B4:1~ | A4:1~ D5:1~ E5:1~ | C#5:2"""
F2="""r:1 | r:1 A5:.5~ B5:.5~ C#6:.5~ D6:.5~ | C#6:2 r:1 | r:1 D6:.5~ C#6:.5~ B5:.5~ A5:.5~ | C#6:2 r:1 | D6:3 | r:1 Bb5:.5~ D6:.5~ E6:.5~ D6:.5~ | D6:2~ A5:1 | r:1 G5:.5~ A5:.5~ B5:.5~ C#6:.5~ |
 D6:2~ A5:1~ | C#6:3 | r:1 F#5:.5~ B5:.5~ D6:.5~ F#6:.5~ | F#6:1~ E6:1~ D6:1 | E6:3 | G6:1>~ E6:1~ C#6:1~ | D6:.5~ A5:.5~ F#5:.5~ A5:.5~ D6:.5~ F#6:.5~ | F6:1 r:1"""
C2="F#4:3 | E4:3 | D4:3 | C#4:3 | D4:3 | D4:3 | D4:3 | D4:2~ C#4:1 | F#4:3 | E4:3 | F#4:3 | A4:3 | G4:3 | G4:2~ E4:1 | F#4:3 | C4:3"; C2b=C2[:-4]+"F#4:3"
C3="A3:3 | A3:2~ C#4:1~ | D4:3 | E4:2~ C#4:1 | B3:3 | Bb3:3 | A3:3 | G3:1~ A3:1~ C#4:1~ | D4:3 | E4:2~ F#4:1~ | F#4:2~ D4:1~ | A3:3 | B3:2~ D4:1~ | E4:2~ G3:1~ | F#3:3 | A3:3"
FB="""r:3 | r:1 F5:.5~ G5:.5~ A5:.5~ C6:.5~ | C6:3 | r:1 A5:.5~ C6:.5~ F6:.5~ E6:.5~ | D6:3 | r:1 D6:.5~ C6:.5~ Bb5:.5~ A5:.5~ | G5:3 | r:3 | r:1 F5:.5~ A5:.5~ D6:.5~ F6:.5~ | F6:2~ D6:1 | r:3 | r:1 G5:.5~ Bb5:.5~ D6:.5~ E6:.5~ | E6:3 | D6:2~ B5:1 | r:1 A5:.5~ B5:.5~ C#6:.5~ D6:.5~ | E6:1.5~ C#6:.5~ A5:.5~ B5:.5~"""
q=lambda s:seq(s)[0]
for s,l in ((TA,48),(TB,47),(F2,48),(C2,48),(C3,48),(FB,48)): print(seq(s)[1],l,end=' ; ')
print()
def arp(tr,bar,pat,v,step=.5,ring=2.6): 
    for k,i in enumerate(pat): c=[nn(x) for x in cho(bar,k*step)[2]]; tr.play(ck(bar*3+k*step),c[i],ck(bar*3+3)-ck(bar*3+k*step)+.25,v*D(bar*3)*(1.05 if k==0 else .9+.05*(i/5)))
def cho(bar,b=0): return CH['A7' if H[bar]=='A7s' and b>=2 else H[bar]]
def pah(tr,bar,v,up=0,beats=(1,2),ln=.3):
    for b in beats:
        c=[nn(x)+up for x in cho(bar,b)[1]]
        for k,n in enumerate(c): tr.play(ck(bar*3+b)+k*.006,n,ln,v*D(bar*3)*(1. if b==beats[0] else .86))
def bassl(tr,bar,v,walk=True,up=0):
    a=nn(CH[H[bar]][0])+up; tr.play(ck(bar*3),a,ck(bar*3+2)-ck(bar*3),v*D(bar*3))
    if walk and bar+1<BARS and bar%2==1:
        z=nn(CH[H[bar+1]][0])+up; m=a+int(round((z-a)/2)) if abs(z-a)>2 else (a+7 if a<45 else a-5)
        sc={2,4,6,7,9,11,1} if bar not in range(SB,SB+11) else {10,0,2,3,5,7,9}
        ct=[nn(x)%12 for x in CH[H[bar]][1]]
        while m%12 not in sc or any((m-x)%12 in(1,11) for x in ct): m+=1
        tr.play(ck(bar*3+2),m,ck(bar*3+3)-ck(bar*3+2),v*.8*D(bar*3))
for bar in range(BARS):
    b=bar*3; d=D(b)
    # harp all the way through: it is the wind under the island
    if bar<SA: arp(tHp,bar,[0,1,2,3,4,5],.55)
    elif bar<SA2: arp(tHp,bar,[0,2,3,4,3,2],.36) if bar%2==0 or bar>SA+7 else tHp.play(ck(b),nn(CH[H[bar]][2][0]),1.2,.36*d)
    elif bar<SB: arp(tHp,bar,[0,2,4,5,4,2],.4)
    elif bar<SA3: arp(tHp,bar,[0,1,2,3,4,5],.52)
    elif bar<SO: arp(tHp,bar,[0,2,4,5,4,3],.46)
    else: arp(tHp,bar,[0,1,2,3,4,5],.5)
    # the lilt: bass on one, plucked strings on two and three
    if bar<SA:
        bassl(tCb,bar,.44,False); c=[nn(x) for x in CH[H[bar]][1]]
        for k,(bt,n) in enumerate(((0,c[0]),(1,c[1]),(1.5,c[2]),(2,c[1]),(2.5,c[2]))): tGt.play(ck(b+bt),n,ck(b+3)-ck(b+bt),(.44 if k else .54)*d)
        if bar>=2: pah(tVaP,bar,.34)
        if bar in (0,2,4,6): tTri.play(ck(b),None,2.,.4*d)
    if SA<=bar<SB: bassl(tCb,bar,.56); pah(tVaP,bar,.44 if bar<SA2 else .5); 
    if SA2<=bar<SB or SA3<=bar<SO: 
        for bt in (1,2): tVnP.play(ck(b+bt),nn(cho(bar,bt)[1][2])+12,.25,.36*d); 
    if SB<=bar<SA3: tCb.play(ck(b),nn(CH[H[bar]][0]),ck(b+2.6)-ck(b),.5*d)
    if SB+8<=bar<SA3: pah(tVaP,bar,.34)
    if SA3<=bar<SO: bassl(tCb,bar,.64); pah(tVaP,bar,.54); tVcP.play(ck(b),nn(CH[H[bar]][0]),.8,.5*d)
    if SO<=bar<BARS-1: bassl(tCb,bar,.46,False); (pah(tVaP,bar,.3) if bar<SO+4 else None)
    # guitar keeps a soft broken chord from the second verse on
    if SA2<=bar<SB or SA3<=bar<SO:
        c=[nn(x) for x in CH[H[bar]][1]]; e=[nn(x) for x in cho(bar,2)[1]]
        for k,(bt,n) in enumerate(((0,c[0]-0),(1,c[1]),(1.5,c[2]),(2,e[1]),(2.5,e[2]))): tGt.play(ck(b+bt),n,ck(b+3)-ck(b+bt),(.42 if k else .5)*d)
    # hand percussion, never on top of the tune
    if SA+8<=bar<SB or SA3<=bar<SO:
        for k in range(3): tSh.play(ck(b+k),None,.2,(.5 if k==0 else .38)*d); tSh.play(ck(b+k+.5),None,.2,.24*d)
    if bar%4==0 and SA<=bar: tTri.play(ck(b),None,2.,.4*d)
    if SA2+8<=bar<SB or SA3<=bar<SO: tTam.play(ck(b+1),None,.3,.34*d); tTam.play(ck(b+2),None,.3,.42*d)
    if SA2<=bar<SB and bar%2==0 or SA3<=bar<SO: tBd.play(ck(b),None,1.,(.4 if bar<SB else .52)*d)
for bar in (SA2,SA3): tCy.play(ck(bar*3)-2.05,None,2.4,.42 if bar==SA2 else .6); tCh.play(ck(bar*3),None,3.,.45 if bar==SA2 else .62)
# strings that hold the harmony together
def pad(tr,bars,idx,v,up=0):
    for bar in bars:
        c=[nn(x) for x in CH[H[bar]][1]]
        e=[nn(x) for x in cho(bar,2)[1]]
        for i in idx:
            if H[bar]=='A7s' and e[i]!=c[i]: tr.play(ck(bar*3)-.03,c[i]+up,ck(bar*3+2)-ck(bar*3)+.03,v*D(bar*3),leg=bar>bars[0]); tr.play(ck(bar*3+2)-.03,e[i]+up,ck(bar*3+3)-ck(bar*3+2)+.08,v*D(bar*3),leg=True)
            else: tr.play(ck(bar*3)-.03,c[i]+up,ck(bar*3+3)-ck(bar*3)+.08,v*D(bar*3),leg=bar>bars[0])
pad(tVa,range(SA2+8,SB),(0,1),.38); pad(tVa,range(SB,SA3),(0,1,2),.44); pad(tVn,range(SB+4,SA3),(1,2),.12,12); pad(tVa,range(SA3,SO),(0,1,2),.5); pad(tVa,range(4,SA),(0,2),.3); pad(tVa,range(SO,BARS),(0,1,2),.32)
# first the flute alone, then the violins with the flute dancing above, then everybody
line(tFl,ck,q(TA),SA*3-1,.62,0,D,contour=.16,swell=.12,beat=3)
line(tVn,ck,q(TA),SA2*3-1,.62,0,D,contour=.14,swell=.15,beat=3); line(tFl,ck,q(F2),SA2*3-1,.5,0,D,contour=.1); line(tCl,ck,q(C2),SA2*3,.5,0,D,swell=.1)
line(tVc,ck,q(TB),SB*3,.68,0,D,contour=.14,swell=.18); line(tHn,ck,q(TB),SB*3,.46,0,D,contour=.1,swell=.15); line(tFl,ck,q(FB),SB*3,.46,0,D,contour=.1)
line(tCl,ck,q("r:21 D5:1~ Eb5:1~ F5:1~ | F5:3 | r:3 | F4:1~ G4:1~ Bb4:1~ | C5:3 | B4:3 | G4:3 | r:3"),SB*3,.46,0,D)
line(tVn,ck,q(TA),SA3*3-1,.72,0,D,contour=.14,swell=.15,beat=3); line(tFl,ck,q(TA),SA3*3-1,.6,12,D,contour=.08); line(tHn,ck,q(C3),SA3*3,.56,0,D,swell=.12); line(tVc,ck,q(C3),SA3*3,.58,0,D,swell=.12); line(tOb,ck,q(TA),SA3*3-1,.42,0,D,contour=.1); line(tCl,ck,q(C2b),SA3*3,.5,0,D)
for b,d,ns,f in q(TA):
    for s0,v in ((SA2,.34),(SA3,.44)):
        if d>=2 or '>' in f: tGl.play(ck(s0*3-1+b),ns[0]+12,.9,v)
# the way in and the way out: the first three notes of the tune, passed around
line(tOb,ck,q("F#5:2~ E5:1~ | D5:3 | r:3 | r:3 | F#5:2~ E5:1~ | D5:1~ E5:1~ F#5:1~ | E5:3 | r:2"),0,.5,0,D,swell=.1); line(tVn,ck,q("A5:12~ | A5:6~ | G5:3~ | E5:2"),0,.2,0,D); line(tCl,ck,q("r:6 A4:1~ D5:1~ F#5:1~ | E5:3 | r:3 | r:3 | D5:2~ B4:1~ | A4:2"),0,.5,0,D,swell=.1); line(tPic,ck,q("r:3 r:1.5 A6:.25 B6:.25 A6:1 r:3 r:3 r:1.5 F#6:.25 A6:.25 F#6:1"),6,.3)
line(tOb,ck,q("F#5:2~ E5:1~ | D5:3 | F#5:2~ E5:1~ | D5:3 | A5:2~ F#5:1~ | D5:3 | r:3 | r:2"),SO*3,.52,0,D,swell=.1); line(tFl,ck,q("r:6 | r:3 | r:1 A5:1~ D6:1~ | C#6:3 | B5:3 | D5:1~ E5:1~ G5:1~ | E5:2"),SO*3,.46,0,D,swell=.1); line(tGl,ck,q("r:3 | r:2 D6:1 | r:3 | r:1 E6:1 D6:1 | r:3 | r:3 | r:3 | r:2"),SO*3,.36)
# ------------------------------------------------------------------ desk
tVn.eq=[('hp',190),('pk',3200,-2.,1.),('hs',9000,1.5)]; tFl.eq=[('hp',220),('pk',2600,-1.5,1.)]; tVa.eq=[('hp',130),('pk',400,-2.,1.)]; tVc.eq=[('hp',70),('pk',250,-1.5,1.),('pk',2500,1.5,1.)]; tHn.eq=[('hp',90),('pk',500,-2,1.)]; tHp.eq=[('hp',80),('pk',300,-2.,1.)]; tCb.eq=[('hp',34),('ls',120,3.5),('pk',900,1.5,1.2)]; tVaP.eq=[('hp',150),('pk',2200,2.,1.)]; tVnP.eq=[('hp',250)]; tGt.eq=[('hp',120),('pk',250,-3.,1.),('hs',5000,1.5)]; tGl.eq=[('hp',500),('hs',9000,-3.)]; tOb.eq=[('hp',220),('pk',1200,-2,1.)]; tBd.eq=[('lp',2500),('ls',90,3.)]; tSh.eq=[('hp',1500)]
MIX=dict(rt=2.1,size=1.15,wet=.9); MAS=dict(target=-16.5,bands=(('ls',140,2.),('pk',320,-1.,.8),('hs',8500,2.)))
