import re
A=[l.strip().strip('"') for l in open('vsco-2-ce.txt')]
B=[l.strip().strip('"') for l in open('vcsl.txt')]
def sel(L,pre,rx=None):
    r=[x for x in L if x.startswith(pre+'/') and x.count('/')==pre.count('/')+1 and x.lower().endswith('.wav') and (rx is None or re.search(rx,x.split('/')[-1]))]
    if not r: print('空的',pre,rx,[x for x in L if x.startswith(pre+'/')][:4])
    return r
a=[];b=[]
S='Strings/'
for p in('Violin Section/susVib','Violin Section/Trem','Viola Section/susvib','Cello Section/susvib','Cello Section/trem','Solo Contrabass/SusVib','Solo Violin/Arco Vib'): a+=sel(A,S+p)
for p in('Violin Section/Spic','Violin Section/Pizz','Viola Section/spic','Viola Section/pizz','Cello Section/spic','Cello Section/pizzT','Solo Contrabass/Pizz','Solo Contrabass/Spic'): a+=sel(A,S+p)
for p in('F Horn/sus','F Horn/stac','Tenor Trombone/sus','Tenor Trombone/stac','Trumpet/sus','Trumpet/stac','Tuba/sus'): a+=sel(A,'Brass/'+p)
for p in('Clarinet/susLong','Clarinet/stac','Flute/susvib','Flute/stac','Bassoon/sus','Bassoon/stac','Oboe/Vib'): a+=sel(A,'Woodwinds/'+p)
W='Aerophones/Edge-blown Aerophones/'
for p in('Baroque Soprano Recorder/Staccato','Baroque Soprano Recorder/Sustain','Baroque Alto Recorder/SusVib','Baroque Tenor Recorder/SusVib','Baroque Tenor Recorder/Staccato'): b+=sel(B,W+p)
C='Chordophones/'
b+=sel(B,C+'Composite Chordophones/Folk Harp');b+=sel(B,C+'Composite Chordophones/Concert Harp');b+=sel(B,C+'Composite Chordophones/Strumstick/Finger');b+=sel(B,C+'Zithers/Dan Tranh/Normal');b+=sel(B,C+'Zithers/Dan Tranh/Vibrato')
b+=sel(B,C+'Zithers/Grand Piano, Steinway B/Sus');b+=sel(B,'Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato');b+=sel(B,'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato')
I='Idiophones/Struck Idiophones/'
for p in('Vibraphone/Soft Mallets','Marimba','Cajon','Tambourine 1','Shaker, Small','Hi-Hat Cymbal','Suspended Cymbal 1','Gong 1','Tubular Bells 1','Woodblock','Claps','Anvil','Clash Cymbals 1','Brake Drum'): b+=sel(B,I+p)
M='Membranophones/Struck Membranophones/'
for p in('Frame Drum','Bass Drum 1','Bass Drum 2','Timpani 1/Hit','Tom 1/Mallet','Tom 2/Mallet','Darbuka','Snare Drum, Modern 1','Legacy Snares/drum3_marching','Snare Drum, Rope Tension/Low'): b+=sel(B,M+p)
open('a.lst','w').write('\n'.join(a));open('b.lst','w').write('\n'.join(b));print(len(a),len(b))
