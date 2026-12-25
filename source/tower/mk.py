import base64
h=open('page.html').read()
b=lambda f:'data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()
for k,v in(('SNDJ',open('snd.json').read()),('TWJ',open('tw.json').read()),('RMJ',open('rm.json').read()),('TWP',b('tw8.png')),('MOP',b('mo8.png')),('RMP',b('rm8.png')),('SIM',open('sim.js').read()),('GAME',open('game.js').read())):
    assert h.count('/*'+k+'*/')==1,k; h=h.replace('/*'+k+'*/',v)
open('打一層蓋一層.html','w').write(h);print(len(h)//1024,'KB')
