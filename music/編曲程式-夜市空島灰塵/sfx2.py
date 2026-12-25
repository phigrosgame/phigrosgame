# the small sounds for the two night market tunes the player can switch between, same instruments as each tune: python3 sfx2.py  ->  sfx2.pkl
# n4 (深夜收攤, the default): electric piano, zither, erhu, soft temple percussion
# n2 (國風電音, the other one): zither, short erhu stabs, claps and temple drums
from pal import *
import ast  # borrow clip, notes, whistle and elise from sfx.py without building every instrument it names at the top
_t=ast.parse(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sfx.py')).read()); exec(compile(ast.Module([n for n in _t.body if isinstance(n,ast.FunctionDef) and n.name in ('clip','notes','whistle','elise')],[]),'sfx.py','exec'))
J='Idiophones/Struck Idiophones/'; M='Membranophones/Struck Membranophones/'
BD=Q+'body_percussion/Samples/body'; SP=Q+'synthesizer-percussion/samples'
hit=lambda d,f,r=.2: Inst(d,'hit',filt=f,rel=r)
gl=Inst(V+J+'Glockenspiel','pluck',rel=.8); ch=Inst(V+J+'Hand Chimes','pluck',rel=1.2)  # elise plays these
def n4():
    c={}; ep=rhodes(.35); gz=tranh(.9); er=erhu()
    notes(c,'r',range(64,86,3),lambda m: clip(.9,[(ep,0,-.08,[(0,m,.6,.55)])],rt=1.6,wet=.75,peak=-21,fade=.3))
    notes(c,'h',range(55,88,4),lambda m: clip(1.2,[(gz,0,.15,[(0,m,1.,.55)])],rt=1.8,wet=.8,peak=-22,fade=.4))
    notes(c,'s',range(57,77,4),lambda m: clip(1.6,[(er,0,-.1,[(0,m,1.2,.55)]),(ep,-8,.15,[(0,m-12,1.,.45)])],rt=1.9,wet=.85,peak=-23,fade=.5))
    wb=K(J+'Woodblock','click_mp|click2'); sp=hit(BD,'^snap_'); tm=K(M+'Tom 2/Stick','HitS'); mk=K(J+'Mark Trees/Legacy','.',.8); gS=K(J+'Gong 1','gong_(mp|p)\\.',.6); bd=K(M+'Bass Drum 1','.',.6)
    c['p0']=clip(.3,[(wb,0,-.1,[(0,None,.2,.4)])],peak=-28); c['p1']=clip(.3,[(sp,0,.1,[(0,None,.2,.5)])],peak=-28); c['p2']=clip(.35,[(tm,0,0,[(0,None,.25,.4)])],peak=-27)
    c['k0']=clip(1.4,[(mk,0,.2,[(0,None,1.3,.5)])],rt=1.8,peak=-31,fade=.6); c['k1']=clip(.6,[(wb,0,.2,[(0,None,.2,.45),(.12,None,.2,.5),(.24,None,.2,.58)])],peak=-25)
    c['o0']=clip(1.2,[(tm,0,0,[(0,None,.5,.7)]),(bd,-3,0,[(0,None,.8,.5)]),(gS,-12,.3,[(.02,None,1.,.4)])],rt=1.8,wet=.8,peak=-19,fade=.4)
    return c
def n2():
    c={}; gz=tranh(.5); es=erhuS(); er=erhu()
    notes(c,'r',range(64,86,3),lambda m: clip(.55,[(gz,0,-.08,[(0,m,.4,.65)])],rt=1.,wet=.55,peak=-20))
    notes(c,'h',range(69,82,3),lambda m: clip(.42,[(es,0,.15,[(0,m,.16,.7)])],rt=1.,wet=.6,peak=-21))
    notes(c,'s',range(57,77,4),lambda m: clip(1.25,[(er,0,.2,[(0,m,.95,.62)])],rt=1.1,wet=.6,peak=-23,fade=.2))
    cl=hit(SP,'Clap01'); wb=K(J+'Woodblock','click_f|click3'); t1=K(M+'Tom 1/Stick','HitS'); t2=K(M+'Tom 2/Stick','HitS'); cy=K(J+'Clash Cymbals 1','short',.12); hc=hit(BD,'handclap_vl2'); bd=K(M+'Bass Drum 2','bassdrum_hit_(mf|f)',.4); gS=K(J+'Gong 1','gong_(mf|f)\\.',.25)
    c['p0']=clip(.3,[(cl,0,0,[(0,None,.2,.5)])],peak=-28); c['p1']=clip(.3,[(wb,0,-.1,[(0,None,.2,.45)])],peak=-28); c['p2']=clip(.3,[(t1,0,.1,[(0,None,.2,.42)])],peak=-27)
    c['k0']=clip(.6,[(hc,0,0,[(0,None,.2,.6)]),(cy,-4,.3,[(0,None,.3,.5)])],peak=-25); c['k1']=clip(.6,[(t1,0,.2,[(0,None,.2,.5)]),(t2,0,-.2,[(.117,None,.2,.55)]),(t1,0,.2,[(.234,None,.2,.62)])],peak=-24)
    c['o0']=clip(1.,[(bd,0,0,[(0,None,.5,.75)]),(t2,-4,0,[(0,None,.4,.7)]),(gS,-10,-.3,[(.01,None,.8,.5)])],rt=1.4,peak=-18,fade=.3)
    return c
if __name__=='__main__':
    import pickle; out={}; w=whistle(); e=elise()
    for g,f in (('n4',n4),('n2',n2)):
        c=f(); c['wh']=w; c['elise']=e; out[g]=c; print(g,{k:(round(len(x)/SR,2),round(float(20*np.log10(abs(x).max()+1e-9)))) for k,x in c.items()},'total',round(sum(len(x) for x in c.values())/SR,1),'s')
    pickle.dump(out,open('sfx2.pkl','wb'))
