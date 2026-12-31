import re,json,random,unicodedata,sys,os
def rd(f):return [l.rstrip('\n') for l in open(f) if l.strip()]
def sub(L,a,b):
    n=[i for i,l in enumerate(L) if a in l];assert len(n)==1,(a,len(n));L[n[0]]=L[n[0]].replace(a,b) if not b.startswith('=') else b[1:]
E=rd('e1.txt')+rd('e2.txt')+rd('e3.txt');EF=rd('ef.txt');G=rd('g1.txt')+rd('n3.txt');GF=rd('gf.txt')
sub(E,'El Compadre Garañón(garañon) 14|El Conserje(conserje) 8','El Moti(moti) 13|La Melo(melo) 9')
sub(E,'Caída 39|Limpia 26|Caída y limpia 14|Ronda 11','Caída 34|Limpia 22|Caída y limpia 15|38 que no juega(que no juega) 11|Ronda 9')
sub(E,'Un color de la bandera','=Una bebida que solo encuentras en Ecuador|Güitig 27|Fioravanti 23|Zhumir 18|Pilsener 13|Tropical 9')
sub(EF,'Gordo 25|Flaco 21|Negro 14|Cabezón 13','Gordo 27|Flaco 23|Cabezón 17|Cuatro ojos(gafas) 13')
sub(EF,'Rocky 18|Firulais 17|Negro 15','Rocky 18|Firulais 17|Toby 12')
sub(EF,'Algo que lleva una cholita o mujer indígena','Algo que viste una mujer indígena de la Sierra')
sub(EF,'Barcelona 47|Emelec 41','Barcelona 46|Emelec 40|Guayaquil City 5')
sub(EF,'Un país que limita con Ecuador','=Un país vecino o cercano que visita un ecuatoriano|Colombia 43|Perú 34|Panamá 12|Chile 5')
sub(EF,'Un narrador o frase del fútbol','=Algo que se grita en un partido de la selección|Sí se puede(si se puede) 40|Ecuador, Ecuador(ecuador) 27|¡Gol!(gol) 14|Penal(arbitro) 9')
sub(EF,'La Vecina(vecina) 10|Logan y Logan(logan) 8','Nancy Risol(nancy) 19|Logan y Logan(logan) 7')
sub(EF,'Un mundial al que fue Ecuador','=Un mundial al que fue Ecuador|Corea-Japón 2002(2002;corea;japon) 28|Alemania 2006(2006;alemania) 25|Mundial 2026(2026) 21|Catar 2022(2022;catar;qatar) 16')
sub(EF,'Jugar(taptas) 21','Jugar 21')
EF+=rd('ef2.txt');E+=rd('n1.txt')+rd('n2.txt')
for viejo,nuevo in(l.split(' => ') for l in rd('tono.txt')):
    for L in(E,EF,G,GF):
        for i,l in enumerate(L):
            if l.split('|')[0]==viejo:L[i]=nuevo+l[len(viejo):];break
        else:continue
        break
    else:raise SystemExit('tono sin pregunta: '+viejo)
SIN=re.compile(r'^(Otra palabra|Otra forma|Una forma|Una palabra|La puteada)')
ORIG={n:v for v,n in(l.split(' => ') for l in rd('tono.txt'))}
nm=lambda s:re.sub(r'[^a-z0-9ñ ]','',''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('ñ','\1')) if not unicodedata.combining(c)).replace('\1','ñ'))
bad=0
def parse(l,lo,hi,cat):
    global bad
    p=l.split('|');a=[]
    for x in p[1:]:
        m=re.match(r'^(.*?)(?:\(([^)]*)\))? (\d+)$',x)
        if not m:print('FORMATO',l);bad+=1;return
        a.append([m[1].strip(),int(m[3]),[y.strip() for y in (m[2] or '').split(';') if y.strip()]])
    a.sort(key=lambda x:-x[1]);s=sum(x[1] for x in a)
    k=[nm(x[0]) for x in a]
    if not lo<=len(a)<=hi or s>100 or s<56 or len(set(k))<len(k) or len(p[0])>95:print('REVISAR',len(a),s,p[0]);bad+=1
    seen={}
    for x in a:
        for y in {nm(x[0]),*map(nm,x[2])}:
            if y in seen:print('ALIAS REPETIDO',p[0],y);bad+=1
            seen[y]=1
    return{'q':p[0],'o':ORIG.get(p[0],p[0]),'a':a,'c':cat}
# formas.txt: "inicio de pregunta|inicio de respuesta: otra, otra|..."
F=[]
for n in'1234':
    for l in rd(f'formas{n}.txt'):
        q,*x=l.split('|');F.append((nm(q),[(nm(y.split(':',1)[0]),[z.strip() for z in y.split(':',1)[1].split(',') if z.strip()]) for y in x if ':' in y]))
def extra(al):
    global bad
    for q,xs in F:
        n0=lambda t:nm(t).replace('ñ','n');q=q.replace('ñ','n')
        m=[x for x in al if any(n0(o).startswith(q) for o in(x['q'],x['o']))]
        if len(m)!=1:print('FORMA sin pregunta unica',len(m),q);bad+=1;continue
        for a,z in xs:
            a=a.replace('ñ','n');h=[y for y in m[0]['a'] if n0(y[0]).startswith(a)];h=[y for y in h if n0(y[0])==a] or h
            if len(h)!=1:print('FORMA sin respuesta',len(h),q,'|',a);bad+=1;continue
            o={nm(w) for y in m[0]['a'] if y is not h[0] for w in[y[0],*y[2]]}
            h[0][2]+=[w for w in z if nm(w) not in o and w not in h[0][2]]
r=[parse(l,4,6,'E') for l in E];g=[parse(l,4,6,'G') for l in G];ef=[parse(l,3,4,'E') for l in EF];gf=[parse(l,3,4,'G') for l in GF]
al=[x for x in r+g+ef+gf if x];extra(al)
# salen preguntas suaves y entran las de r1..r4, que van sin censura
FUERTE={l.split('|')[0] for f in('n1','n2','n3') for l in rd(f+'.txt')}|set(ORIG);azar=random.Random(31)
def cambia(L,f,lo,hi,cat):
    N=[parse(l,lo,hi,cat) for l in rd(f)];suaves=[x for x in L if x['q'] not in FUERTE];fuera=set(id(x) for x in azar.sample(suaves,len(N)));L[:]=[x for x in L if id(x) not in fuera]+N;FUERTE.update(x['q'] for x in N if x)
cambia(r,'r1.txt',3,6,'E');cambia(g,'r2.txt',3,6,'G');cambia(ef,'r3.txt',3,4,'E');cambia(gf,'r4.txt',3,4,'G')
al=[x for x in r+g+ef+gf if x];print('sin censura: rondas',sum(x['q'] in FUERTE for x in r+g),'rapido',sum(x['q'] in FUERTE for x in ef+gf));stop=set('algo que un una el la los las de del en y a se con lo le al para por hay ecuatoriano ecuatoriana ecuador nombra cuando te haces hace hacen'.split())
T=[set(nm(x['q']).split())-stop for x in al]
for i in range(len(al)):
    for j in range(i):
        if T[i] and T[j] and (nm(al[i]['q'])==nm(al[j]['q']) or len(T[i]&T[j])/len(T[i]|T[j])>=.67):print('PARECIDAS:',al[j]['q'],'<>',al[i]['q'])
print('rondas',len(r),len(g),'rapido',len(ef),len(gf),'total',len(al),'problemas',bad)
if len(sys.argv)>1 and not bad:
    assert (len(r),len(g),len(ef),len(gf))==(315,105,150,50)
    R=random.Random(2027);c=r+g;R.shuffle(c);R.shuffle(ef);R.shuffle(gf);S=[]
    for i in range(40):
        k=2 if i%4==3 else 1;s=[ef.pop() for _ in range(5-k)]+[gf.pop() for _ in range(k)];R.shuffle(s);S.append(s)
    pk=lambda x:[x['q'],x['c'],[[a[0],a[1]]+([a[2]] if a[2] else []) for a in x['a']]]+([1] if SIN.match(x['o']) else [])
    J=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'))
    with open(sys.argv[1],'w') as f:
        f.write('window.SINO='+J(rd('sinonimos.txt'))+';\n// Preguntas de cultura ecuatoriana (75%) y general (25%). Los puntos son estimados, no salen de una encuesta.\n// [pregunta, E o G, [[respuesta, puntos, otras formas de decirla], ...], 1 si no se usan sinónimos generales]\nwindow.BANK={rondas:[\n'+',\n'.join(J(pk(x)) for x in c)+'\n],rapido:[\n'+',\n'.join('['+',\n '.join(J(pk(x)) for x in s)+']' for s in S)+'\n]};\n')
    print('escrito',os.path.getsize(sys.argv[1]))
