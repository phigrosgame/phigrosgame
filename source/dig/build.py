# joins the plain files into one page and embeds only the font characters the game uses
import base64,subprocess,re
src={n:open(n+'.js').read() for n in('art','world','view','game')};page=open('page.html').read()
text=''.join(src.values())+page;chars=''.join(sorted({c for c in text if ord(c)>0x2e7f or 0x20<=ord(c)<0x250 or c in '…—“”‘’×·'}))+'京垓秭穰兆億萬'
open('chars.txt','w').write(chars)
subprocess.run(['pyftsubset','node_modules/@fontpkg/cubic-11/Cubic_11_1.100_R.ttf','--text-file=chars.txt','--flavor=woff2','--output-file=font.woff2','--layout-features='],check=True)
b=base64.b64encode(open('font.woff2','rb').read()).decode()
page=page.replace('/*FONT*/',"/* 俐方體11號 (Cubic 11), free font, only the characters used here */\n@font-face{font-family:\"Cubic 11\";src:url(data:font/woff2;base64,"+b+") format(\"woff2\");font-display:block}")
page=page.replace('<!--SCRIPTS-->','\n'.join('<script>\n'+src[n]+'</script>' for n in('art','world','view','game')))
open('index.html','w').write(page);print('font',len(b)//1024,'KB  page',len(page)//1024,'KB  chars',len(chars))
