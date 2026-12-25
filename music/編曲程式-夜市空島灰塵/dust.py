from score import *
BPM=72.; BARS=32; ck=Clock(BPM,BARS*4+16,[(28,32,1.,.93),(32,34,.95,1.),(60,64,1.,.94),(64,66,.96,1.),(92,96,1.,.9),(96,98,.94,1.),(116,128,1.,.9)]); END=ck(BARS*4); S=Song(END+6.)
PT=[(0,.72),(4,.8),(7.5,.82),(8,.84),(12,.95),(15.5,1.02),(16,1.1),(21.5,1.28),(23.5,1.16),(24,1.),(28,.88),(29,.78),(32,.66)]
D=lambda b: float(np.interp(b/4,[p[0] for p in PT],[p[1] for p in PT]))
pn=Inst(V+'Chordophones/Zithers/Upright Piano, Knight/Sustains','pluck',rel=.5,off=12,bright=.5); vc=Inst(O+'Strings/Cello Section/susvib','sus',skip=.3,skipL=.75,att=.22,attL=.14,rel=.5); vn=Inst(O+'Strings/Violin Section/susVib','sus',skip=.45,skipL=.95,att=.22,attL=.13,rel=.5); va=Inst(O+'Strings/Viola Section/susvib','sus',skip=.3,skipL=.8,att=.35,attL=.25,rel=.7)
fl=Inst(O+'Woodwinds/Flute/susvib','sus',skip=.02,skipL=.13,att=.05,attL=.06,rel=.2); hn=Inst(O+'Brass/F Horn/sus','sus',skip=.04,skipL=.25,att=.12,attL=.1,rel=.35); hp=Inst(V+'Chordophones/Composite Chordophones/Concert Harp','pluck',rel=2.,off=0); ch=Inst(V+'Idiophones/Struck Idiophones/Hand Chimes','pluck',rel=2.5); gl=Inst(V+'Idiophones/Struck Idiophones/Glockenspiel','pluck',rel=2.)
cb=Inst(I+'dsmolken.double-bass/arco','sus',skip=.15,skipL=.4,att=.25,attL=.2,rel=.5,off=0); so=Inst(O+'Strings/Solo Violin/Arco Vib','sus',skip=.5,skipL=.9,att=.12,attL=.1,rel=.3)
K=lambda d,f,r=.25: Inst(V+d,'hit',filt=f,rel=r); cy=K('Idiophones/Struck Idiophones/Suspended Cymbal 1','cresc_4s'); mk=Inst(V+'Idiophones/Struck Idiophones/Mark Trees/Legacy','hit',rel=1.); 
T=lambda i,g,p,r,n,**k: Track(S,i,g,p,r,name=n,**k)
tP=T(pn,3,-.05,.34,'pianoR',human=.012,lp=9500); tL=T(pn,-.5,-.18,.28,'pianoL',human=.01,lp=6500); tVc=T(vc,1.5,.3,.5,'celli',human=.012); tVn=T(vn,2,-.35,.55,'violins',human=.012); tVa=T(va,-3,.15,.55,'violas',human=.02); tFl=T(fl,-3,.12,.6,'flute',human=.01); tHn=T(hn,-3,-.12,.6,'horn',human=.012); tHp=T(hp,-5,-.5,.45,'harp',human=.01); tCh=T(ch,-12,.4,.6,'chimes',human=.012); tGl=T(gl,-17,.45,.6,'glock',human=.012); tCb=T(cb,1,.05,.25,'bass'); tSo=T(so,-3,.1,.6,'solo violin',human=.012); tCy=T(cy,-13,0,.4,'cymbal'); tMk=T(mk,-13,-.2,.5,'marktree')
# left hand: wide broken chords, eight to a bar
LH={'C':'C2 G2 D3 E3 G3 E3 D3 G2','Em/B':'B1 G2 D3 E3 G3 E3 D3 G2','Am9':'A1 E2 C3 E3 G3 E3 C3 E2','Am/G':'G1 E2 A2 C3 E3 C3 A2 E2','Fmaj9':'F1 C2 A2 C3 E3 G3 E3 C3','Dm9':'D2 A2 F3 A3 E4 A3 F3 A2','G13s':'G1 D2 A2 C3 F3 C3 A2 D2','Fm6':'F1 C2 Ab2 C3 D3 F3 D3 C3','C/G':'G1 E2 G2 D3 E3 G3 E3 D3','C/E':'E2 G2 C3 D3 G3 D3 C3 G2',
 'Eb':'Eb2 Bb2 F3 G3 Bb3 G3 F3 Bb2','Gm/D':'D2 Bb2 F3 G3 Bb3 G3 F3 Bb2','Cm9':'C2 G2 Eb3 G3 Bb3 G3 Eb3 G2','Abmaj9':'Ab1 Eb2 C3 Eb3 G3 Bb3 G3 Eb3','Fm9':'F1 C2 Ab2 C3 Eb3 C3 Ab2 C2','Bb13s':'Bb1 F2 C3 Eb3 Ab3 Eb3 C3 F2','G7s':'G1 D2 F2 C3 D3 F3 D3 F2','G9':'G1 D2 A2 B2 F3 B2 A2 D2','G7':'G1 D2 F2 B2 D3 F3 D3 F2','Bb9':'Bb1 F2 C3 D3 Ab3 D3 C3 F2'}
PAD={'C':'G3 D4 E4','Em/B':'G3 D4 E4','Am9':'G3 C4 E4','Am/G':'G3 C4 E4','Fmaj9':'G3 A3 E4','Dm9':'F3 A3 C4','G13s':'F3 A3 C4','Fm6':'F3 Ab3 D4','C/G':'G3 C4 E4','C/E':'G3 C4 E4','Eb':'G3 Bb3 F4','Gm/D':'G3 Bb3 F4','Cm9':'G3 Bb3 Eb4','Abmaj9':'G3 C4 Eb4','Fm9':'Ab3 C4 Eb4','Bb13s':'Ab3 C4 Eb4','G7s':'F3 C4 D4','G9':'F3 A3 B3','G7':'F3 B3 D4','Bb9':'Ab3 C4 D4'}
H='C Em/B Am9 Fmaj9 Dm9 G13s C G13s Am9 Fmaj9 C/E G13s Dm9 Am9 Fmaj9 Bb9 Eb Gm/D Cm9 Abmaj9 Fm9 Bb13s Abmaj9 G7s C Em/B Am9 Fmaj9 Fm6 C/G G13s C'.split(); assert len(H)==BARS
S2="""E3:1~ A3:1~ C4:2~ | C4:1~ A3:1~ G3:2 | G3:1~ C4:1~ E4:2~ | D4:1.5~ C4:.5~ B3:2 | F3:1~ A3:1~ D4:1.5~ E4:.5~ | C4:2~ A3:2~ | C4:1.5~ D4:.5~ E4:2~ | D4:2~ F4:2~"""
S2P="""r:2 E5:.5 D5:.5 C5:1 | r:2 C5:.5 A4:.5 G4:1 | r:2 G5:.5 E5:.5 D5:1 | r:4 | r:2.5 A4:.5 D5:.5 F5:.5 | E5:2 r:2 | r:2 G5:.5 E5:.5 C5:1 | r:1 Ab4:.5 C5:.5 F5:2"""
TH="""E4:1.5~ G4:.5~ D5:2~ | C5:1.5~ B4:.5~ G4:2 | E4:1.5~ G4:.5~ E5:2~ | D5:1.5~ C5:.5~ G4:2 | F4:1~ A4:1~ E5:1.5~ D5:.5~ | C5:1~ D5:1~ G4:2 | E5:1.5~ D5:.5~ C5:1~ G4:1 | A4:1~ C5:1~ D5:2"""
T3="""G4:1.5~ Bb4:.5~ F5:2~ | Eb5:1.5~ D5:.5~ Bb4:2 | G4:1.5~ Bb4:.5~ G5:2~ | F5:1.5~ Eb5:.5~ Bb4:2 | Ab4:1~ C5:1~ G5:1.5~ F5:.5~ | Eb5:1~ F5:1~ Bb5:2>~ | G5:1.5~ Eb5:.5~ C5:2 | D5:1~ F5:1~ D5:2"""
T4="""E5:1.5~ G5:.5~ D6:2~ | C6:1.5~ B5:.5~ G5:2 | E5:1.5~ G5:.5~ E6:2~ | D6:1.5~ C6:.5~ G5:2 | D6:2~ C6:1~ Ab5:1~ | G5:4"""
CC0="""E3:4~ | D3:4~ | C3:2~ E3:2~ | A3:4~ | A3:2~ F3:2~ | G3:2~ A3:2~ | G3:2~ E3:2~ | F3:2~ G3:2"""
C3="""Bb3:4~ | Bb3:2~ F3:2~ | Eb3:2~ G3:2~ | C4:4~ | C4:2~ Ab3:2~ | Eb4:2~ D4:2~ | C4:2~ Eb4:2~ | C4:2~ B3:2"""
C4="""G3:4~ | G3:4~ | E3:4~ | A3:4~ | Ab3:4~ | G3:4"""
q=lambda s:seq(s)[0]
for s,n in ((S2,32),(S2P,32),(TH,32),(T3,32),(T4,24),(C3,32),(C4,24)): assert abs(seq(s)[1]-n)<1e-6,(seq(s)[1],s[:30])
HALF={7:'G9',11:'G9',21:'Bb9',23:'G7'}
for bar in range(BARS):
    b=bar*4; ns=[nn(x) for x in LH[H[bar]].split()]; d=D(b); full=16<=bar<24; h2=HALF.get(bar)
    if h2: ns=ns[:4]+[nn(x) for x in LH[h2].split()][4:]
    for k,n in enumerate(ns):
        if bar<1 and k>4: continue
        v=(.42 if k==0 else .3+.05*(k in(3,4)))*(1.12 if full else 1.); tL.play(ck(b+k*.5),n,ck(b+4)-ck(b+k*.5)+.15,v*d)
    if full: tL.play(ck(b),ns[0]+12 if ns[0]<28 else ns[0]-0,ck(b+3.9)-ck(b),.34*d)
    c=[nn(x) for x in PAD[H[bar]].split()]
    if bar>=4 and bar<30:
        w=(.2 if bar<8 else .26 if bar<16 else .44 if full else .28)*d
        if h2:
            for n in c: tVa.play(ck(b)-.12,n,ck(b+2)-ck(b)+.15,w,leg=True)
            for n in PAD[h2].split(): tVa.play(ck(b+2)-.1,nn(n),ck(b+4)-ck(b+2)+.2,w,leg=True)
        else:
            for n in c: tVa.play(ck(b)-.12,n,ck(b+4)-ck(b)+.25,w,leg=bar>4,env=np.array([.8,1.,1.05,.95]))
    if 12<=bar<29: tCb.play(ck(b)-.08,ns[0] if ns[0]>=28 else ns[0]+12,ck(b+4)-ck(b)+.1,(.4 if bar<16 else .56 if full else .42)*d,leg=bar>12)
    if 8<=bar<29: # harp: a slow wave over each bar
        h=[n+12 for n in ns[1:5]]+[c[2]+12]
        if h2: h=[ns[1]+12,ns[2]+12,ns[2]+24,ns[5]+12,ns[4]+12]
        for k,n in enumerate(h): tHp.play(ck(b+.25+k*.5+(.0 if full else .25)),n,2.6,(.36 if bar<16 else .46 if full else .36)*d*(1-.05*k))
line(tP,ck,q(TH),0,.6,0,D,contour=.16,legato=1.25)
line(tVc,ck,q("r:16 | A3:2~ F3:2~ | G3:4~ | G3:2~ E3:2~ | F3:2~ G3:2"),0,.34,0,D,swell=.2)
line(tVc,ck,q(S2),32,.64,0,D,contour=.14,swell=.15); line(tP,ck,q(S2P),32,.46,0,D,contour=.1,legato=1.5)
line(tVn,ck,q("r:16 | A4:4~ | C5:4~ | C5:2~ G4:2~ | Ab4:2~ F4:2"),32,.34,0,D,swell=.2)
line(tVn,ck,q(T3),64,.66,0,D,contour=.14,swell=.15); line(tFl,ck,q(T3),64,.5,12,D,contour=.1); line(tP,ck,q(T3),64,.6,0,D,contour=.1,legato=1.2); line(tP,ck,q(T3),64,.44,12,D,legato=1.2); line(tVc,ck,q(C3),64,.6,0,D,swell=.15); line(tHn,ck,q(C3),64,.5,0,D,swell=.15)
line(tSo,ck,q(T4),96,.56,0,D,contour=.12,swell=.1); line(tCh,ck,q(T4),96,.4,0,D); line(tP,ck,q(T4),96,.44,-12,D,legato=1.2); line(tVc,ck,q(C4),96,.46,0,D,swell=.1); line(tVn,ck,q("G4:4~ | G4:4~ | C5:4~ | A4:4~ | Ab4:4~ | G4:4"),96,.36,0,D)
line(tP,ck,q("E4:1.5~ G4:.5~ D5:2~ | C5:3 r:1"),120,.5,0,D,legato=1.4)
for b,n,v in ((15,'G5',.24),(47,'G5',.26)): tCh.play(ck(b),nn(n),4.,v)
for b,d_,ns,f in q(T3):
    if d_>=2: tGl.play(ck(64+b),ns[0]+12,3.,.4); tCh.play(ck(64+b),ns[0]+12,3.,.44)
tCy.play(ck(64)-4.1,None,5.,.5); tMk.play(ck(64)-.9,None,6.,.5); tCy.play(ck(96)-4.1,None,5.,.34)
tL.eq=[('hp',38),('ls',130,3.),('pk',300,-2.5,.9)]; tP.eq=[('hp',120),('pk',450,-1.5,1.)]; tVn.eq=[('hp',190),('pk',3000,-2,1.),('hs',9000,1.)]; tVa.eq=[('hp',130),('pk',380,-2.5,1.)]; tVc.eq=[('hp',65),('pk',250,-1.5,1.)]; tFl.eq=[('hp',300)]; tHn.eq=[('hp',90),('pk',480,-2.,1.)]; tHp.eq=[('hp',110)]; tCb.eq=[('hp',32),('ls',100,3.),('lp',2200)]; tSo.eq=[('hp',250),('pk',2800,-2.5,1.),('hs',8000,-2.)]; tGl.eq=[('hp',600),('hs',8000,-4.)]; tMk.eq=[('hp',1500)]
MIX=dict(rt=3.2,size=1.6,wet=1.15,bright=.7,revhp=200,pre=.035); MAS=dict(target=-17.,glue=(-20,1.6),bands=(('ls',150,2.5),('pk',320,-1.,.8),('hs',6500,3.)))
