from eng import *
def bars(s,ch,fn,L=4):
    for i,c in enumerate(ch):fn(i*L,c,i)
# 1 暗黑遠征：管弦樂、低音弦樂一直往前推，法國號主題
def s1():
    s=Song('a',96,48,2.4,.24)
    s.mix(vcS=(1.0,.25,.8),cbS=(1.1,.35,.6),vlaS=(.55,.1,.9),vlnS=(.5,-.35,1),hrn=(1.4,-.25,1.3),vln=(0.4,-.4,1.2),vla=(0.42,.15,1.2),vc=(.6,.3,1),tbn=(.62,.3,1.2),tba=(.6,.2,1),tpt=(0.7,.15,1.3),ti1=(1.3,.1,1),ti2=(1.3,.1,1),bdL=(1.6,0,1),bd=(.8,0,1),tomL=(1.2,-.2,.9),tomH=(1.1,.25,.9),swell2=(0.6,.2,1),crash=(0.8,-.1,1.2),cb=(.6,.2,.8))
    P=[('D2','A2','D3',['D4','F4','A4']),('D2','A2','D3',['D4','F4','A4']),('Bb1','F2','Bb2',['D4','F4','Bb4']),('C2','G2','C3',['E4','G4','C5']),('D2','A2','D3',['D4','F4','A4']),('F2','C3','F3',['C4','F4','A4']),('G2','D3','G3',['D4','G4','Bb4']),('A2','E3','A3',['C#4','E4','A4']),('Bb1','F2','Bb2',['D4','F4','Bb4']),('C2','G2','C3',['E4','G4','C5']),('D2','A2','D3',['F4','A4','D5']),('A1','E2','A2',['E4','G4','C#5'])]
    for i,(r,f,o,c) in enumerate(P):
        t=i*4
        for k,n in enumerate([r,r,f,r,o,r,f,r]):s.note('vcS',t+k*.5,.45,nt(n)+(12 if nt(n)<36 else 0),.78 if k%4==0 else .55)
        for k in(0,1.5,2,3):s.note('cbS',t+k,.5,nt(r)+(12 if nt(r)<28 else 0),.75)
        s.note('cb',t,3.8,nt(r)+(12 if nt(r)<30 else 0),.5,att=.1)
        if i>=4:
            for k in range(16):s.note('vlaS',t+k*.25,.22,nt(c[[0,1,2,1][k%4]]),.72 if k%4==0 else .42)
            s.ch('vln',t,3.9,[nt(x)+12 for x in c[1:]],.5,att=.25,rel=.5);s.ch('vla',t,3.9,c[:2],.5,att=.25,rel=.5)
        else:s.ch('vla',t,3.9,c[:2],.42,att=.5,rel=.5)
        if i>=8:s.ch('tbn',t,3.7,[nt(f)+12,nt(o)+12],.6,att=.05,rel=.4);s.note('tba',t,3.6,nt(o),.6)
        s.hit('bdL',t,.8);s.hit('ti1',t,.55)
        if i%2:s.hit('ti2',t+3,.5);s.hit('ti1',t+3.5,.6)
        if i>=4:s.pat('tomL',t,'x..o ..o. x..o ..oo' if i%2==0 else 'x..o ..o. x.oo xoxo',.25,.7);s.pat('tomH',t,'.... x... .... x.o.',.25,.55)
    s.seq('hrn',0,'D4:2 A3:1 D4:1 | F4:1.5 E4:.5 D4:2 | D4:2 F4:1 Bb3:1 | G4:3 E4:1 | F4:2 E4:.5 D4:.5 A4:1 | A4:2 F4:1 C4:1 | Bb4:1.5 A4:.5 G4:1 F4:1 | E4:3 A3:1',.8,gap=.97,att=.03,rel=.3)
    s.seq('hrn',32,'F4:2 D4:1 F4:1 | G4:2 E4:1 G4:1 | A4:3 F4:1 | E4:2 C#4:2',.72,gap=.97,att=.03,rel=.3)
    s.seq('vln',32,'D5:1.5 F5:.5 Bb5:2 | C6:1.5 Bb5:.5 G5:2 | A5:3 F5:.5 E5:.5 | E5:2 C#5:2',.8,gap=.98,att=.05,rel=.3)
    s.seq('tpt',32,'r:2 F4:1 Bb4:1 | C5:2 r:2 | D5:2.5 A4:.5 D5:1 | C#5:3 r:1',.68,att=.03,rel=.3)
    s.hit('swell2',28.9,.7);s.hit('crash',32,.7);s.hit('swell2',44.9,.6);s.hit('crash',0,.5)
    return s
# 2 中世紀酒館：直笛、小魯特琴、手鼓，三拍子的舞曲
def s2():
    s=Song('b',318,144,1.3,.17)
    s.mix(recS=(1.0,-.25,1),rec=(.5,-.25,1),lute=(0.55,.35,.8),fharp=(0.45,-.45,.9),solo=(0.85,.25,1),cbP=(1.1,0,.6),frL=(1.2,.05,.7),frM=(1.1,.15,.7),frS=(.6,.15,.7),tam=(0.6,-.35,.7),tamS=(0.4,-.35,.7),clap=(0.5,.4,1),vcP=(.6,.2,.8))
    A='D G D A D G A D'.split();Bc='Bm A G D Bm A G A'.split()
    CH={'D':('D2','A2',['D4','F#4','A4']),'G':('G2','D2',['D4','G4','B4']),'A':('A2','E2',['C#4','E4','A4']),'Bm':('B2','F#2',['D4','F#4','B4'])}
    mA='A4 D5 F#5 A5 F#5 D5 | B4 D5 G5 B5 A5 G5 | F#5 D5 F#5 A5:2 F#5 | E5:2 C#5 A4:3 | A4 D5 F#5 A5 F#5 D5 | G5 F#5 G5 B5 A5 G5 | F#5 E5 D5 E5 C#5 A4 | D5:3 D5:3'
    mB='B5:2 A5 F#5:2 D5 | E5:2 F#5 E5:2 C#5 | B4 D5 E5 G5:2 E5 | F#5:2 E5 D5:3 | B5:2 A5 F#5 G5 A5 | E5:2 A5 C#5 D5 E5 | G5 F#5 E5 D5 C#5 B4 | A4:3 C#5:3'
    prog=A+A+Bc
    for i,c in enumerate(prog):
        t=i*6;r,f,tr=CH[c]
        s.note('cbP',t,2.5,r,.8);s.note('cbP',t+3,2.5,f,.68)
        s.ch('lute',t,2.4,[nt(x) for x in tr],.62,strum=.09);s.ch('lute',t+2,.9,tr[1:],.45,strum=.06);s.ch('lute',t+3,2,tr,.55,strum=.09);s.ch('lute',t+5,.9,tr[1:],.45,strum=.06)
        if i>=8:
            for k,x in enumerate([tr[0],tr[1],tr[2],tr[1],tr[2],tr[1]]):s.note('fharp',t+k,1.4,nt(x)+(0 if i<16 else 12),.5)
        s.pat('frL',t,'x..x..' if i%4!=3 else 'x..xox',1,.8);s.pat('frM',t,'..o..o',1,.7);
        if i>=4:s.pat('tam',t,'o.oo.o' if i<16 else 'x.ox.o',1,.6)
        if i>=16:s.pat('clap',t,'...x..',1,.6)
    s.seq('recS',0,mA,.75,gap=1);s.seq('recS',48,mA,.75);s.seq('solo',48,mA,.62,gap=.9,att=.02,rel=.1)
    s.seq('solo',96,mB,.78,gap=.92,att=.02,rel=.12);s.seq('recS',96,mB,.6)
    s.seq('vcP',96,'B3:3 F#3:3 | A3:3 E3:3 | G3:3 D3:3 | D3:3 A3:3 | B3:3 F#3:3 | A3:3 E3:3 | G3:3 B3:3 | A3:3 E3:3',.6)
    return s
# 3 安靜的夜：鋼琴＋大提琴
def s3():
    s=Song('c',70,36,2.8,.26)
    s.mix(pno=(.95,-.1,1),vc=(0.95,.3,1.2),vla=(0.22,.2,1.3),vln=(0.24,-.4,1.4),cb=(.4,.1,.8))
    P=[('A2',['E3','A3','C4','E4','B4']),('F2',['C3','F3','A3','C4','G4']),('C3',['G3','C4','D4','E4','G4']),('G2',['D3','G3','B3','D4','A4']),('A2',['E3','A3','C4','E4','B4']),('F2',['C3','F3','A3','C4','E4']),('D3',['A3','C4','F4','A4','E4']),('E2',['B2','E3','A3','B3','E4']),('E2',['B2','E3','G#3','B3','E4'])]
    for i,(r,a) in enumerate(P):
        t=i*4;q=[r,a[0],a[1],a[2],a[4],a[3],a[2],a[1]]
        for k,n in enumerate(q):s.note('pno',t+k*.5,4-k*.5,n,(.62 if k==0 else .46)+(.06 if k==4 else 0),rel=.9)
        s.ch('vla',t,3.9,a[1:3],.4,att=.6,rel=.9);
        if i>=4:s.ch('vln',t,3.9,[nt(a[2])+12,nt(a[3])+12],.36,att=.8,rel=.9)
        s.note('cb',t,3.9,nt(r) if nt(r)<48 else nt(r)-12,.38,att=.4,rel=.7)
    s.seq('pno',0,'r:1 E5:2 D5:1 | C5:3 A4:1 | G4:1 E5:2 D5:1 | D5:3 r:1',.66,rel=1)
    s.seq('vc',16,'E4:2.5 D4:.5 C4:1 | A3:3 C4:1 | F4:2 E4:1 D4:1 | E4:3 D4:1 | B3:4',.72,gap=1,att=.12,rel=.35)
    s.seq('pno',16,'r:3 B5:1 | A5:1 G5:1 E5:2 | r:2 C6:1 A5:1 | B5:2 A5:2 | G#5:3 r:1',.5,rel=1)
    return s
# 4 幽暗地城：很低的弦、豎琴、遠方的鐘
def s4():
    s=Song('d',62,32,4.2,.42)
    s.mix(vcT=(0.65,.3,1.2),cb=(.75,.1,.8),harp=(0.9,-.35,1.3),cl=(0.85,.25,1.5),recT=(0.7,-.2,1.7),gongP=(0.7,0,1.2),bell=(0.35,.45,1.8),bdS=(1.4,0,1),vla=(0.24,.2,1.4),bn=(0.6,.35,1.2),vlnT=(0.2,-.45,1.6),brkY=(.18,-.5,2))
    P=[('C2',['C3','G3','C4','Eb4','D4']),('C2',['C3','G3','C4','Eb4','G4']),('Ab1',['Ab2','Eb3','C4','Eb4','G4']),('F2',['C3','F3','Ab3','C4','Eb4']),('C2',['C3','G3','C4','Eb4','D4']),('Db2',['Ab2','Db3','F3','Ab3','C4']),('F2',['C3','F3','Ab3','C4','G4']),('G2',['D3','G3','B3','D4','F4'])]
    for i,(r,a) in enumerate(P):
        t=i*4;rr=nt(r)+(12 if nt(r)<30 else 0)
        s.note('cb',t,4,rr,.62,att=.5,rel=1.1);s.ch('vcT',t,4,[rr+12,nt(a[1])],.4,att=.8,rel=1.1);s.ch('vla',t,4,a[2:4],.36,att=1,rel=1.2)
        for k,n in enumerate(a):s.note('harp',t+k*.5,5,n,.6 if k==0 else .48)
        s.note('harp',t+3,3,nt(a[2])+12,.42)
        s.hit('bdS',t,.75);s.hit('bdS',t+.45,.5)
        if i%2:s.hit('brkY',t+2.5,.5)
    s.ch('vlnT',16,8,['C6','G5'],.4,att=2,rel=1.5);s.ch('vlnT',24,8,['Ab5','D6'],.4,att=2,rel=1.5)
    s.seq('cl',0,'r:2 G4:2 | Eb4:3 D4:1 | C4:4 | r:1 F4:1 Eb4:1 C4:1',.62,gap=1,att=.15,rel=.6);s.seq('recT',16,'r:1 G4:2 C5:1 | Db5:3 C5:1 | Ab4:2 G4:1 F4:1 | G4:4',.6,gap=1,att=.12,rel=.6)
    s.seq('bn',16,'C3:4 | Db3:4 | F3:4 | G2:4',.5,att=.3,rel=.8)
    s.note('bell',0,8,'C5',.6);s.note('bell',16,8,'G4',.5);s.hit('gongP',0,.7);s.hit('gongP',20,.6)
    return s
# 5 東方仙俠：箏、笛、鼓
def s5():
    s=Song('e',86,40,2.2,.24)
    s.mix(zheng=(0.7,-.3,1),zhengV=(0.7,-.3,1),fl=(0.95,.25,1.4),vc=(.5,.3,1.1),cb=(.55,.1,.8),frL=(1.4,0,.9),frM=(0.9,.2,.9),wb=(0.35,-.4,1),bdS=(1.2,0,1),vla=(.35,.15,1.2),gongP=(.35,0,1.2),harp=(.45,.45,1.1),tomL=(0.9,-.2,1),shD=(0.5,.4,.6))
    P=[('A2',['A3','C4','E4','G4','A4']),('A2',['A3','C4','D4','E4','A4']),('F2',['A3','C4','D4','F4','A4']),('G2',['G3','B3','D4','E4','G4']),('A2',['A3','C4','E4','G4','A4']),('D3',['A3','D4','E4','F4','A4']),('C3',['G3','C4','D4','E4','G4']),('E2',['G3','B3','D4','E4','G4']),('F2',['A3','C4','E4','G4','A4']),('G2',['G3','B3','D4','E4','G4'])]
    for i,(r,a) in enumerate(P):
        t=i*4
        for k,j in enumerate([0,2,3,4,3,2,1,2]):s.note('zheng',t+k*.5,1.6,a[j],.66 if k%4==0 else .5)
        if i%2:
            for k,x in enumerate(['E5','G5','A5','C6']):s.note('zheng',t+3+k*.09,1.4,x if nt(x)<=83 else nt(x)-12,.5)
        s.note('vc',t,3.9,nt(r)+12 if nt(r)<43 else r,.45,att=.3,rel=.6);s.note('cb',t,3.9,nt(r)-(12 if nt(r)>=43 else 0),.45,att=.3,rel=.6);s.ch('vla',t,3.9,a[1:3],.36,att=.6,rel=.7)
        s.pat('frL',t,'x...o.x.',.5,.75);s.pat('frM',t,'..o.o..o',.5,.7);s.pat('wb',t,'..x...x.',.5,.55)
        if i>=4:s.pat('shD',t,'o.o.o.o.',.5,.6);s.pat('tomL',t,'x..o..x.',.5,.5)
        s.hit('bdS',t,.7)
    s.seq('fl',0,'r:4 | r:2 E5:1 G5:1 | A5:2.5 G5:.5 E5:1 | D5:3 E5:.5 D5:.5 | C5:1.5 D5:.5 E5:2 | A5:1.5 C6:.5 A5:1 G5:1 | E5:1 G5:1 D5:1 C5:1 | B4:1 D5:1 E5:2 | A4:1 C5:1 E5:1.5 G5:.5 | D5:1.5 E5:.5 D5:2',.72,gap=1,att=.06,rel=.3)
    s.seq('zhengV',0,'A4:1.5 C5:.5 E5:2 | D5:1 C5:.5 A4:.5 r:2',.7);s.hit('gongP',0,.6)
    s.seq('harp',32,'A5:.5 G5:.5 E5:.5 C5:.5 A4:2 | G5:.5 E5:.5 D5:.5 B4:.5 G4:2',.5)
    return s
# 6 輕鬆開店：撥弦、單簧管、低音管，俏皮
def s6():
    s=Song('f',118,48,1.2,.16)
    s.mix(cbP=(1.0,.1,.6),vcP=(.55,.3,.8),vlaP=(.6,.15,.8),vlnP=(.6,-.35,.9),clS=(.62,-.15,.9),cl=(.5,-.15,1),bnS=(.7,.35,.8),flS=(.5,-.35,1),mar=(.35,.4,.8),caL=(0.95,0,.5),caH=(0.9,.1,.5),caP=(0.8,.1,.5),shD=(0.5,.35,.4),shU=(0.5,.35,.4),vln=(.28,-.4,1.2),wb=(.2,-.45,.8),tam=(.2,.4,.6))
    CH={'C':('C3','G2',['E4','G4','C5']),'Am':('A2','E2',['E4','A4','C5']),'Dm':('D3','A2',['F4','A4','D5']),'G':('G2','D3',['F4','G4','B4']),'E7':('E2','B2',['D4','G#4','B4']),'F':('F2','C3',['F4','A4','C5']),'A7':('A2','E2',['E4','G4','C#5'])}
    pr='C Am Dm G C E7 Am F Dm G C G'.split()
    for i,c in enumerate(pr):
        t=i*4;r,f,tr=CH[c]
        s.note('cbP',t,.9,nt(r)-(12 if nt(r)>=43 else 0),.8);s.note('cbP',t+2,.9,nt(f)-(12 if nt(f)>=43 else 0),.7)
        for k in(1,3):s.ch('vlaP',t+k,.5,tr[:2],.66);s.ch('vlnP',t+k,.5,[tr[2]],.6)
        if i>=4:
            for k in(1.66,3.66):s.note('vlnP',t+k,.4,nt(tr[1])+12,.45)
        s.hit('caL',t,.75);s.hit('caH',t+1,.65);s.hit('caL',t+2,.6);s.hit('caH',t+3,.7);s.hit('caP',t+1.66,.6);s.hit('caP',t+3.66,.6)
        for k in range(4):s.hit('shD',t+k,.6);s.hit('shU',t+k+.66,.45)
    m='G4:.66 C5:.34 E5:.66 C5:.34 G5:1 E5:1 | A5:.66 G5:.34 E5:.66 C5:.34 A4:1 r:1 | D5:.66 E5:.34 F5:.66 D5:.34 A5:1 F5:1 | D5:.66 B4:.34 G4:.66 A4:.34 B4:1 r:1 | G4:.66 C5:.34 E5:.66 C5:.34 G5:1 E5:1 | G#5:.66 B5:.34 E5:1 D5:1 r:1 | C5:.66 E5:.34 A5:1 G5:.66 E5:.34 C5:1 | F5:.66 A5:.34 C6:1 A5:1 F5:1'
    s.seq('clS',0,m,.75);s.seq('flS',16,m.split('|')[4]+'|'+m.split('|')[5]+'|'+m.split('|')[6]+'|'+m.split('|')[7],.55,oct=1)
    s.seq('flS',32,'F5:.66 A5:.34 D6:1 C6:.66 A5:.34 F5:1 | G5:.66 B5:.34 D6:1 B5:1 G5:1 | E5:.66 G5:.34 C6:.66 G5:.34 E5:.66 D5:.34 C5:1 | D5:.66 E5:.34 F5:.66 D5:.34 B4:1 G4:1',.72,oct=0)
    s.seq('clS',32,'A4:1 D5:1 F5:1 D5:1 | B4:1 D5:1 G4:1 B4:1 | C5:1 E5:1 G4:1 E4:1 | G4:1 r:1 F4:1 r:1',.6)
    s.seq('bnS',0,'r:3 G3:.66 E3:.34 | A3:1 r:2 E3:.66 G3:.34 | F3:1 r:3 | G3:.66 F3:.34 D3:.66 B2:.34 G2:1 r:1 | r:3 G3:.66 E3:.34 | E3:1 G#3:1 B3:1 r:1 | A3:1 E3:1 A2:1 r:1 | F3:1 A3:1 C4:1 A3:1 | D3:1 F3:1 A3:1 F3:1 | G3:1 F3:1 D3:1 B2:1 | C3:1 E3:1 G3:1 r:1 | G2:.66 A2:.34 B2:.66 D3:.34 G3:1 r:1',.72)
    s.seq('mar',16,'r:2 C5:.33 E5:.33 G5:.34 r:1 | r:4 | r:2 A4:.33 C5:.33 E5:.34 r:1 | r:4 | r:2 D5:.33 F5:.33 A5:.34 r:1 | r:4 | r:2 C5:.33 E5:.33 G5:.34 r:1 | r:4',.55)
    return s
# 7 爵士小酒館：低音提琴走路、鋼琴、薩克斯風
def s7():
    s=Song('g',104,48,1.5,.18)
    s.mix(cbP=(1.25,.05,.5),pno=(.72,-.35,.8),saxN=(0.75,.2,1),sax=(0.9,.2,1),cymR=(0.6,.4,.5),hhF=(0.55,-.3,.4),snS=(0.45,-.05,.6),vib=(0.65,.45,1),bdS=(0.6,0,.4))
    W=['D2 F2 A2 C3','G2 B2 D3 C#3','C3 B2 G2 E2','A2 G2 E2 C#2','D2 E2 F2 A2','G2 F2 D2 B1','C2 E2 G2 B2','E2 G2 A2 C#3','D3 C3 A2 F2','G2 A2 B2 G2','E2 G2 B2 G#2','A2 E2 A2 C#2']
    V_=[['F3','A3','C4','E4'],['F3','A3','B3','E4'],['E3','G3','B3','D4'],['G3','B3','C#4','F4'],['F3','A3','C4','E4'],['F3','A3','B3','D4'],['E3','G3','B3','D4'],['G3','C#4','E4','B4'],['F3','A3','C4','E4'],['F3','A3','B3','E4'],['G3','B3','D4','F#4'],['G3','B3','C#4','F4']]
    for i in range(12):
        t=i*4
        for k,n in enumerate(W[i].split()):s.note('cbP',t+k,.95,nt(n)+(12 if nt(n)<28 else 0),.76 if k%2==0 else .68)
        for k,d in ([(0,.6),(1.66,.5)],[(.66,.4),(2.66,1)],[(1,.4),(2.66,.6)])[i%3]:s.ch('pno',t+k,d,V_[i],.5,strum=.015,rel=.35)
        for k in range(4):
            s.hit('cymR',t+k,.62 if k%2 else .5)
            if k%2:s.hit('cymR',t+k+.66,.42);s.hit('hhF',t+k,.6)
        for k in(1,3):s.hit('snS',t+k,.35)
        if i%4==3:s.hit('snS',t+2.66,.55);s.hit('snS',t+3.33,.45)
        s.hit('bdS',t,.45)
    s.seq('saxN',0,'r:1 A4:.66 C5:.34 E5:1 C5:1 | D5:1.66 B4:.34 A4:2 | r:.66 G4:.34 B4:.66 D5:.34 E5:1.5 D5:.5 | C#5:1 Bb4:.66 G4:.34 E4:2 | r:1 F4:.66 A4:.34 C5:.66 E5:.34 D5:1 | F5:.66 E5:.34 D5:.66 B4:.34 G4:2 | r:1 E4:.66 G4:.34 B4:1 A4:1 | G4:2 r:2',.7,gap=.95,att=.02,rel=.14)
    s.seq('vib',32,'F5:.66 A5:.34 C6:1 A5:.66 F5:.34 E5:1 | D5:.66 F5:.34 B5:1 A5:2 | G5:.66 F#5:.34 D5:1 B4:1 G#4:1 | A4:1 C#5:.66 E5:.34 G5:2',.62);s.seq('sax',38,'r:1 G4:1 | B4:1.5 A4:.5 G4:2 | E4:3 r:1',.55,att=.05,rel=.3)
    return s
# 8 熱血進行曲：小鼓、小號、弦樂
def s8():
    s=Song('h',126,64,1.9,.2)
    s.mix(tpt=(0.92,.1,1.1),tptS=(.6,.1,1.1),hrn=(.7,-.3,1.2),tbn=(.55,.35,1),tba=(.6,.2,.9),vlnS=(0.45,-.4,.9),vln=(0.42,-.4,1.2),vlaS=(.55,.1,.9),vcS=(.9,.3,.8),cbS=(1,.3,.7),msn=(1.1,0,.8),msnS=(0.9,0,.8),msnP=(.35,0,.8),bd=(1.4,0,.8),ti1=(1.2,.1,1),ti3=(1.2,.1,1),crash=(0.8,-.1,1.2),fl=(.4,-.2,1.2),swell2=(0.6,.2,1),cym=(.3,.2,1))
    CH={'C':('C3','G2',['E4','G4','C5']),'G':('G2','D3',['D4','G4','B4']),'Am':('A2','E2',['E4','A4','C5']),'F':('F2','C3',['F4','A4','C5']),'Em':('E2','B2',['E4','G4','B4'])}
    pr='C G Am F C Em F G Am F C G F G C G'.split()
    for i,c in enumerate(pr):
        t=i*4;r,f,tr=CH[c]
        for k,n in enumerate([r,r,f,r]*2):s.note('vcS',t+k*.5,.4,n,.75 if k%4==0 else .55)
        s.note('cbS',t,.6,nt(r)-(12 if nt(r)>=43 else 0),.8);s.note('cbS',t+2,.6,nt(f)-(12 if nt(f)>=43 else 0),.7)
        for k in range(8):s.note('vlaS',t+k*.5,.4,tr[k%3],.55);
        if i>=8:
            for k in range(16):s.note('vlnS',t+k*.25,.2,nt(tr[[0,1,2,1][k%4]])+12,.62 if k%4==0 else .42)
        s.ch('hrn',t,3.6,[tr[0],tr[1]],.5,att=.08,rel=.3)
        if i>=8:s.ch('tbn',t,3.5,[nt(tr[1])-12,nt(tr[2])-12],.62,rel=.3);s.note('tba',t,3.5,nt(r),.6)
        s.pat('msn',t,'x... x... x... x...' if i%2==0 else 'x... x... x... x.xx',.25,.62);s.pat('msnS',t,'..o. ..oo ..o. ..oo',.25,.7)
        s.hit('bd',t,.8);s.hit('bd',t+2,.65);s.hit('ti1' if c in('C','F','Am') else 'ti3',t,.6)
    s.seq('tpt',0,'G4:1 C5:1.5 C5:.5 D5:1 | D5:2.5 B4:.5 G4:1 | C5:1.5 D5:.5 E5:1 C5:1 | A4:3 A4:1 | G4:1 C5:1.5 D5:.5 E5:1 | G5:2 E5:1 B4:1 | C5:1.5 D5:.5 F5:1 E5:1 | D5:3 G4:1',.76,gap=.94,att=.02,rel=.16)
    s.seq('tpt',32,'E5:1.5 D5:.5 C5:1 A4:1 | C5:1.5 D5:.5 F5:1 A5:1 | G5:2 E5:1 C5:1 | D5:3 G4:1 | A4:1 C5:1 F5:1 A5:1 | G5:1.5 F5:.5 D5:1 B4:1 | C5:3 G4:.5 C5:.5 | D5:2 G4:2',.82,gap=.94,att=.02,rel=.18)
    s.seq('vln',32,'C6:2 A5:2 | A5:2 C6:2 | E6:2 G5:2 | B5:3 B5:1 | A5:2 C6:2 | B5:2 D6:2 | E6:3 D6:1 | B5:4',.66,att=.06,rel=.3)
    s.hit('swell2',28.4,.7);s.hit('crash',32,.75);s.hit('crash',0,.6);s.hit('cym',48,.6);s.hit('swell2',60.4,.55)
    return s
ALL=[s1,s2,s3,s4,s5,s6,s7,s8]
if __name__=='__main__':
    import soundfile as sf,sys,time
    for i,f in enumerate(ALL):
        if len(sys.argv)>1 and str(i+1) not in sys.argv[1:]:continue
        t=time.time();s=f();o=s.render();ex=int(.25*SR);sf.write(f'm{i+1}.wav',np.vstack([o,o[:ex]]),SR)
        m=o.mean(1);env=np.array([np.sqrt((m[k:k+SR]**2).mean()) for k in range(0,len(m)-SR,SR)])
        lv={k:round(20*np.log10(np.sqrt((x**2).mean())*s.set.get(k,(1,))[0]+1e-9)) for k,x in s.bus.items()}
        print(i+1,f'{s.len:.1f}s',f'{time.time()-t:.0f}s 峰 {np.abs(o).max():.2f} 每秒音量 {env.min():.3f}-{env.max():.3f}',dict(sorted(lv.items(),key=lambda x:-x[1])),flush=True)
