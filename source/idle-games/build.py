# python3 build.py space  ->  out/space/index.html (plain files joined, only the used font characters embedded)
import base64,subprocess,sys,os,json
g=sys.argv[1];C=json.load(open('games.json'))[g];v2=C.get('v2');v3=C.get('v3');page=open('page3.html' if v3 else 'page2.html' if v2 else 'page.html').read();files=(['core','shell3'] if v3 else ['spr','core','shell'] if v2 else ['spr','kit'])+C['js'];src=[open(f+'.js').read() for f in files]
if v3:
    import re
    page=re.sub(r'(<style>)(.*?)(</style>)',lambda m:m[1]+re.sub(r'(?<![\w.#-])(-?\d*\.?\d+)px',lambda q:'0' if float(q[1])==0 else 'var(--u)' if q[1]=='1' else f'calc({q[1]}*var(--u))',m[2]).replace('--u:var(--u)','--u:1px')+m[3],page,flags=re.S)  # every size follows one unit, so that letters can sit on whole dots
for k in('TITLE','META','THEME'):page=page.replace('{{'+k+'}}',C[k.lower()])
text=''.join(src)+page;chars=''.join(sorted({c for c in text if ord(c)>0x2e7f or 0x20<=ord(c)<0x250 or c in '…—“”‘’×·・'}));open('chars.txt','w').write(chars)
subprocess.run(['pyftsubset','node_modules/@fontpkg/cubic-11/Cubic_11_1.100_R.ttf','--text-file=chars.txt','--flavor=woff2','--output-file=font.woff2','--layout-features='],check=True,stderr=subprocess.DEVNULL)
b=base64.b64encode(open('font.woff2','rb').read()).decode()
page=page.replace('/*FONT*/','/* 俐方體11號 (Cubic 11), free font, only the characters used here */\n@font-face{font-family:"Cubic 11";src:url(data:font/woff2;base64,'+b+') format("woff2");font-display:block}').replace('<!--SCRIPTS-->','\n'.join('<script>\n'+s+'</script>' for s in src))
if os.path.exists(f'snd/{g}/idx.json'):
    import shutil
    i=page.index('<script>\n'+src[0][:200]);page=page[:i]+'<script>window.__snd='+open(f'snd/{g}/idx.json').read()+'</script>\n'+page[i:]
    os.makedirs('out/'+g,exist_ok=True)
    for k in sorted(os.listdir(f'snd/{g}')):  # music.mp3 and fx.mp3, and music2.mp3 fx2.mp3 when the game has a second tune
        if k.endswith('.mp3'):shutil.copy(f'snd/{g}/{k}',f'out/{g}/{k}')
os.makedirs('out/'+g,exist_ok=True);open(f'out/{g}/index.html','w').write(page);print(g,len(page)//1024,'KB, font',len(b)//1024,'KB')
