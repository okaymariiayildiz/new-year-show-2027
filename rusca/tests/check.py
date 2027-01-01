"""Vurgu ve cinsiyeti OpenRussian sözlüğüne karşı denetler: python3 -I check.py SÖZLÜK_KLASÖRÜ SRC_KLASÖRÜ"""
import csv,re,sys,glob
import pymorphy3
d,src=sys.argv[1:3]
acc={}; gen={}
for f in glob.glob(d+'/*.csv'):
    rows=csv.reader(open(f,encoding='utf-8'),delimiter='\t',quoting=csv.QUOTE_NONE); h=next(rows)
    for r in rows:
        for i,c in enumerate(r[:len(h)]):
            if h[i].startswith('translations') or h[i]=='bare': continue
            for w in re.findall(r"[а-яёА-ЯЁ'-]+",c): acc.setdefault(w.replace("'",'').lower(),set()).add(w.lower())
        if 'gender' in h: gen.setdefault(r[0].lower(),set()).add(r[h.index('gender')])
m=pymorphy3.MorphAnalyzer()
V='аеёиоуыэюя'
t=''.join(open(src+'/'+f,encoding='utf-8').read() for f in ('content.ts','listening.ts','packs.ts'))
t=re.sub(r'^//.*$','',t,flags=re.M).replace('\\n','\n')
bad={}
for w in sorted({x.lower().strip('-') for x in re.findall(r"[а-яёА-ЯЁ][а-яёА-ЯЁ'-]*",t)}):
    b=w.replace("'",''); n=sum(c in V for c in b)
    if n==0: continue
    mark = "'" in w or 'ё' in w
    a={x for x in acc.get(b,())}
    norm=lambda x: x if sum(c in V for c in x.replace("'",''))>1 else x.replace("'",'')
    a2={norm(x).replace("ё'",'ё') for x in a}
    if n>1 and not mark: print('VURGUSUZ',w, a2); continue
    if not a: print('SOZLUKTE YOK',w, m.parse(b)[0].tag if not m.word_is_known(b) else 'bilinen')
    elif norm(w) not in a2: print('FARKLI',w,a2)
for w,g in re.findall(r"^([^|\n]*?)\|[^|\n]*\|([mfn])(?:$|\")",re.sub(r'words: ["`]','\n',t),flags=re.M):
    b=w.replace("'",'').lower(); G={'m':'masc','f':'femn','n':'neut'}[g]
    ps=[p for p in m.parse(b) if 'NOUN' in p.tag]
    if not any(p.tag.gender==G for p in ps) : print('CINSIYET',w,g,[str(p.tag) for p in ps][:3])
