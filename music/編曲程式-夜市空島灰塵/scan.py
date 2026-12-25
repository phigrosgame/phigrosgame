# is every recording in tune, how long and how loud is it?  python3 scan.py
from lib import *
import collections
Q=I+'new/'; D={'erhuS':Q+'aliexpress-erhu/Samples/sus','erhuT':Q+'aliexpress-erhu/Samples/stac','erhuST':Q+'aliexpress-erhu/Samples/st','tranh':V+'Chordophones/Zithers/Dan Tranh/Normal','tranhV':V+'Chordophones/Zithers/Dan Tranh/Vibrato','tranhT':V+'Chordophones/Zithers/Dan Tranh/Tremolo','strum':V+'Chordophones/Composite Chordophones/Strumstick/Finger','psalt':V+'Chordophones/Zithers/Psaltery, Bowed and Plucked/Pluck','folkharp':V+'Chordophones/Composite Chordophones/Folk Harp','altoW':Q+'karoryfer.weresax/Samples/alto','tenV':V+'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato','tenN':V+'Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato','tenS':V+'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato','saxello':V+'Aerophones/Reed Aerophones/Saxello/Vibrato','swag':Q+'karoryfer.swagbass/notes','emily':Q+'karoryfer.emilyguitar/notes','green':Q+'karoryfer.black-and-green-guitars/Samples/green/ord','greenS':Q+'karoryfer.black-and-green-guitars/Samples/green/stac','black':Q+'karoryfer.black-and-green-guitars/Samples/black/ord','blackS':Q+'karoryfer.black-and-green-guitars/Samples/black/stac','rhodes':Q+'jlearman.jRhodes3d/jRhodes3d-mono','accHN':Q+'button-accordion-HN','oboe':O+'Woodwinds/Oboe/Vib','flute':O+'Woodwinds/Flute/susvib','fluteX':O+'Woodwinds/Flute/expvib','fluteS':O+'Woodwinds/Flute/stac','picc':O+'Woodwinds/Piccolo/Sus','clar':O+'Woodwinds/Clarinet/susLong'}
for k,d in D.items():
    fs=sorted(glob.glob(glob.escape(d)+'/*.wav')+glob.glob(glob.escape(d)+'/*.flac')); L=[]
    for f in fs:
        n,v,rr=parse(f)
        if n is None: continue
        i=info(f,n)
        if 'p' in i: L.append((n,v,rr,round(i['p'],2),round(i['p']-n,2),round(i['end']-i['on'],1),round(i['ld']),round(i['rise'],3),i['sr']))
    if not L: print(k,'NONE',len(fs)); continue
    off=[l[4] for l in L]; o=collections.Counter(int(round(x)) for x in off).most_common(4); c=[(x-round(x))*100 for x in off]
    ns=sorted(set(l[0] for l in L)); print(f"{k:8} n={len(L):3} notes={len(ns):2} {min(ns)}..{max(ns)} offs={o} cents={np.percentile(c,5):.0f}..{np.percentile(c,95):.0f} vel={sorted(set(l[1] for l in L))} len={min(l[5] for l in L)}..{max(l[5] for l in L)} med={np.median([l[5] for l in L])} loud={min(l[6] for l in L)}..{max(l[6] for l in L)} rise={np.median([l[7] for l in L])} sr={L[0][8]}")
savecat()
