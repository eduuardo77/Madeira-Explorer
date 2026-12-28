"""Lines up the fake touches of `zoom-finger.sh` with the frames on screen (T-384)."""
import sys,re
d=sys.argv[1]
m=[l.split() for l in open(d+'/marks') if 'fingermark' in l][-1];off=float(m[-1])-float(m[0])
R=sorted({int(p[1]) for p in (l.split() for l in open(d+'/frames')) if len(p)==3 and p[1] not in('0','9223372036854775807')});F=[x/1e6 for x in R]
T={}
for l in open(d+'/touch'):
    q=re.match(r'(\S+) (\d) .*?(ACTION_\w+)',l)
    if q:T.setdefault(int(q[2]),[]).append(((float(q[1])-off)*1e3,q[3]))
z=[((float(l.split()[0])-off)*1e3,l.strip()[18:]) for l in open(d+'/fz')] if __import__('os').path.getsize(d+'/fz') else []
for g,t in sorted(T.items()):
    downs=[x for x,a in t if 'DOWN' in a];mv=[x for x,a in t if 'MOVE' in a]
    if not mv: print(g,'no moves',t[:5]);continue
    a,b=mv[0],mv[-1];fr=[x for x in F if a-700<x<b+350]
    gm=[y-x for x,y in zip(mv,mv[1:])]
    pre=[x for x in fr if x<a];inn=[x for x in fr if a<=x<=b+60]
    G=[(y-x,x) for x,y in zip(inn,inn[1:])]
    print(f'gesture {g}: finger moves {len(mv)}, lasting {b-a:.0f} ms, longest finger pause {max(gm):.0f} ms | frames before the drag {[round(x-a) for x in pre]} | first frame {inn[0]-a:.0f} ms after drag starts, {len(inn)} frames, longest gap in drag {max(G)[0]:.0f} ms at +{max(G)[1]-a:.0f}')
    print('    downs',[round(x-a) for x in downs])
for x,l in z: print(l,'at',{g:round(x-[y for y,a in t if 'MOVE' in a][0]) for g,t in T.items() if [1 for y,a in t if 'MOVE' in a] and abs(x-t[0][0])<2500})
