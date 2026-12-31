// Lee una tarjeta de cara a cara dentro del dispositivo, sin internet.
// Usa las líneas azules de la tarjeta como guía. Devuelve {question, answers:[{text, points}]};
// lo que no se lee con seguridad vuelve vacío (text '' o points null) para escribirlo a mano.
{
const base=new URL('ocr/',document.baseURI).href;let eng;
const script=u=>new Promise((y,n)=>{if(window.Tesseract)return y();const s=document.createElement('script');s.src=u;s.onload=y;s.onerror=()=>n(Error('no se cargó el lector'));document.head.append(s)});
const engine=()=>eng??=(async()=>{await script(base+'tesseract.min.js');return Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-simd-lstm.wasm.js',langPath:base.slice(0,-1),workerBlobURL:false})})().catch(e=>{eng=null;throw e});
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const ctx=c=>c.getContext('2d',{willReadFrequently:true});
// líneas azules largas y casi horizontales, sobre papel claro
function rules(src,size=900,all=false){
  const k=size/Math.max(src.width,src.height),c=canvas(src.width*k,src.height*k),g=ctx(c);g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);
  const W=c.width,H=c.height,d=g.getImageData(0,0,W,H).data,m=new Uint8Array(W*H),L=(x,y)=>{const i=(y*W+x)*4;return(d[i]+d[i+1]+d[i+2])/3},B=(x,y)=>{const i=(y*W+x)*4;return d[i+2]-d[i]};
  const o=all?7:5,dk=all?14:7,bl=all?4:9;for(let y=o+1;y<H-o-1;y++)for(let x=0;x<W;x++){const u=L(x,y-o),v=L(x,y+o),l=L(x,y),p=(B(x,y-o)+B(x,y+o))/2;if(u>95&&v>95&&Math.abs(u-v)<45&&l<Math.min(u,v)-dk&&B(x,y)>p+bl)m[y*W+x]=1}
  const seen=new Uint8Array(W*H),out=[];
  for(let i=0;i<m.length;i++)if(m[i]&&!seen[i]){const st=[i],pt=[];seen[i]=1;
    while(st.length){const j=st.pop(),x=j%W,y=(j-x)/W;pt.push([x,y]);for(let dy=-2;dy<=2;dy++)for(let dx=-7;dx<=7;dx++){const a=x+dx,b=y+dy;if(a<0||b<0||a>=W||b>=H)continue;const q=b*W+a;if(m[q]&&!seen[q]){seen[q]=1;st.push(q)}}}
    if(pt.length<30)continue;let x0=1e9,x1=0;for(const[x]of pt){x0=Math.min(x0,x);x1=Math.max(x1,x)}
    if(x1-x0<W*(all?.2:.12))continue;const n=pt.length,mx=pt.reduce((a,p)=>a+p[0],0)/n,my=pt.reduce((a,p)=>a+p[1],0)/n;let sxy=0,sxx=0;for(const[x,y]of pt){sxy+=(x-mx)*(y-my);sxx+=(x-mx)**2}
    const s=sxy/sxx;if(Math.abs(s)>.3)continue;const err=pt.reduce((a,p)=>a+Math.abs(p[1]-my-s*(p[0]-mx)),0)/n;if(err>2.2)continue;
    let e0=[x0,my+s*(x0-mx)],e1=[x1,my+s*(x1-mx)];
    if(all){ // sigue la línea hacia los lados aunque el azul se pierda
      const walk=([x,y],dir)=>{let last=[x,y],miss=0;while(miss<16){x+=dir;y+=dir*s;const xi=Math.round(x);if(xi<0||xi>=W||y<14||y>H-15)break;let bd=0,by=y;for(let q=-2;q<=2;q++){const yi=Math.round(y+q),df=(L(xi,yi-9)+L(xi,yi+9))/2-L(xi,yi);if(Math.min(L(xi,yi-9),L(xi,yi+9))>90&&df>bd){bd=df;by=yi}}
        if(bd>11){y+=(by-y)*.12;last=[x,y];miss=0}else miss++}return last};e0=walk(e0,-1);e1=walk(e1,1);
      if(out.some(o=>Math.abs((o.y0+o.y1)/2*k-(e0[1]+e1[1])/2)<7))continue}
    out.push({x0:e0[0]/k,x1:e1[0]/k,y0:e0[1]/k,y1:e1[1]/k})}
  const w=out.map(r=>r.x1-r.x0).sort((a,b)=>a-b);if(!w.length)return[];if(all)return out.sort((a,b)=>a.y0+a.y1-b.y0-b.y1);
  const big=out.filter(r=>r.x1-r.x0>w.at(-1)*.8).sort((a,b)=>a.y0-b.y0);return big}
// recorte enderezado del renglón entre dos líneas; u y v en fracciones del renglón
function strip(src,a,b,u0,u1,v0,v1,H){
  const P=(u,v)=>{const x0=a.x0+(b.x0-a.x0)*v,x1=a.x1+(b.x1-a.x1)*v,y0=a.y0+(b.y0-a.y0)*v,y1=a.y1+(b.y1-a.y1)*v;return[x0+(x1-x0)*u,y0+(y1-y0)*u]};
  const p=P(u0,v0),q=P(u1,v0),r=P(u0,v1),w=Math.hypot(q[0]-p[0],q[1]-p[1]),h=Math.hypot(r[0]-p[0],r[1]-p[1]),W=Math.round(w*H/h),c=canvas(W,H),g=ctx(c);
  const A=(q[0]-p[0])/W,B=(q[1]-p[1])/W,C=(r[0]-p[0])/H,D=(r[1]-p[1])/H,det=A*D-B*C;g.imageSmoothingQuality='high';
  g.setTransform(D/det,-B/det,-C/det,A/det,(C*p[1]-D*p[0])/det,(B*p[0]-A*p[1])/det);g.drawImage(src,0,0);return c}
// blanco y negro, ajustado a la tinta
function clean(c,pad=26){const g=ctx(c),W=c.width,H=c.height,im=g.getImageData(0,0,W,H),d=im.data,v=new Float32Array(W*H);for(let i=0;i<v.length;i++)v[i]=d[i*4]*.5+d[i*4+1]*.4+d[i*4+2]*.1;
  const o=[...v].sort((a,b)=>a-b),hi=o[o.length*.7|0],lo=o[o.length*.004|0];if(hi-lo<45)return null;const t=lo+(hi-lo)*.5;
  const col=new Uint16Array(W),row=new Uint16Array(H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(v[y*W+x]<t){col[x]++;row[y]++}
  const a=(r,n)=>{let i=0,j=r.length-1;while(i<j&&r[i]<n)i++;while(j>i&&r[j]<n)j--;return[i,j]},[x0,x1]=a(col,2),[y0,y1]=a(row,2);if(x1-x0<4||y1-y0<H*.15)return null;
  for(let i=0;i<v.length;i++){const u=Math.max(0,Math.min(255,(v[i]-lo)/(hi-lo)*300-20));d[i*4]=d[i*4+1]=d[i*4+2]=u;d[i*4+3]=255}g.setTransform(1,0,0,1,0,0);g.putImageData(im,0,0);
  const k=48/(y1-y0+1),q=canvas((x1-x0+1)*k+pad*2,48+pad*2),z=ctx(q);z.fillStyle='#fff';z.fillRect(0,0,q.width,q.height);z.imageSmoothingQuality='high';z.drawImage(c,x0,y0,x1-x0+1,y1-y0+1,pad,pad,(x1-x0+1)*k,48);return q}
// separa las cifras; el 1 se reconoce por lo angosto
function glyphs(c){const W=c.width,H=c.height,d=ctx(c).getImageData(0,0,W,H).data,out=[];let g=null;
  for(let x=0;x<=W;x++){let n=0,y0=H,y1=0;if(x<W)for(let y=0;y<H;y++)if(d[(y*W+x)*4]<120){n++;y0=Math.min(y0,y);y1=y}
    if(n){g??={x0:x,y0:H,y1:0};g.x1=x;g.y0=Math.min(g.y0,y0);g.y1=Math.max(g.y1,y1)}else if(g){if(g.y1-g.y0>22)out.push(g);g=null}}
  return out.map(g=>{const r=(g.x1-g.x0+1)/(g.y1-g.y0+1);return{...g,r,one:r<.56}})}
function tile(c,g,h){const w=g.x1-g.x0+1,t=g.y1-g.y0+1,k=h/t,q=canvas(w*k+48,h+48),z=ctx(q);z.fillStyle='#fff';z.fillRect(0,0,q.width,q.height);z.imageSmoothingQuality='high';z.drawImage(c,g.x0,g.y0,w,t,24,24,w*k,h);return q}
// lee un renglón: texto a la izquierda y número a la derecha
async function line(read,src,a,b,u=.84){
    const tc=clean(strip(src,a,b,u>.85?0:.02,u,.14,.9,130)),nc=clean(strip(src,a,b,u+.01,1.02,.14,.9,130));if(!tc)return null;
    const t=await read(tc,'7');let p=null;
    if(nc){const G=glyphs(nc);
      if(G.length===1||G.length===2){const wr=await read(nc,'7','0123456789'),whole=wr.t,ds=[];
        for(let j=0;j<G.length;j++){if(G[j].one){ds.push('1');continue}
          const v=[];for(const[h,m]of[[44,'10'],[60,'10'],[36,'8']])v.push((await read(tile(nc,G[j],h),m,'0123456789')).t);
          if(whole.length===G.length)v.push(whole[j]);
          const n={};v.filter(x=>/^\d$/.test(x)).forEach(x=>n[x]=(n[x]||0)+1);const o=Object.entries(n).sort((x,y)=>y[1]-x[1]);
          ds.push(o[0]&&(o[0][1]>1?!o[1]||o[0][1]>o[1][1]:!o[1]&&whole.length===G.length&&wr.c>85)?o[0][0]:null)}
        if(!ds.includes(null)&&+ds.join('')>0&&ds[0]!=='0')p=+ds.join('')}}
    const text=t.t.replace(/[^\p{L}\p{N}/'&$%.,\- ]/gu,'').replace(/^[^\p{L}\p{N}$]+|[^\p{L}\p{N}%]+$/gu,'');
    return{text,points:p,c:t.c}}
const reader=w=>async(c,mode,list='')=>{await w.setParameters({tessedit_pageseg_mode:mode,tessedit_char_whitelist:list});const r=(await w.recognize(c)).data;return{t:r.text.replace(/\s+/g,' ').trim(),c:r.confidence}};
window.readCard=async blob=>{
  const w=await engine(),bmp=await createImageBitmap(blob),k=Math.min(1,2400/Math.max(bmp.width,bmp.height)),src=canvas(bmp.width*k,bmp.height*k);ctx(src).drawImage(bmp,0,0,src.width,src.height);
  const R=rules(src);if(R.length<3||R.length>8)throw Error('no se ven las líneas');
  // las líneas de una tarjeta están a la misma distancia y miden lo mismo
  const gap=R.slice(1).map((l,i)=>l.y0-R[i].y0),md=[...gap].sort((a,b)=>a-b)[gap.length>>1],len=R[0].x1-R[0].x0;
  if(gap.some(g=>Math.abs(g-md)>md*.16)||md<len*.08||md>len*.32)throw Error('las líneas no cuadran');
  const read=reader(w);
  const out=[];
  for(let i=0;i<R.length-1&&i<6;i++){const a=R[i],b=R[i+1];
    out.push(await line(read,src,a,b)||{text:'',points:null,c:0})}
  if(out.length<2)throw Error('no se leyeron respuestas');
  out.forEach(x=>{if(x.c<70||!/\p{L}{2}/u.test(x.text))x.text=''});if(out.filter(x=>!x.text).length>out.length/2)throw Error('texto poco claro');
  const lab=clean(strip(src,R[0],R[1],-.12,-.005,.14,.9,130));if(lab&&/^[2-6]/.test((await read(lab,'7','123456.')).t))throw Error('falta el primer renglón');
  // de mayor a menor y sin pasar de 100
  out.forEach((r,i)=>{const pr=out.slice(0,i).findLast(x=>x.points!==null);if(r.points!==null&&pr&&r.points>pr.points)r.points=null});
  if(out.reduce((a,r)=>a+(r.points||0),0)>100)out.forEach(r=>r.points=null);
  const a=R[0],b=R[1],up={x0:2*a.x0-b.x0,x1:2*a.x1-b.x1,y0:2*a.y0-b.y0,y1:2*a.y1-b.y1};
  await w.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});const qd=(await w.recognize(strip(src,up,a,-.12,1.06,-.95,.93,330))).data;
  const question=qd.lines.map(l=>l.words.filter(x=>x.confidence>60).map(x=>x.text).join(' ')).filter(l=>/[A-Z]{2}/.test(l)).join(' ');
  return{question,answers:out.map(({text,points})=>({text,points}))}};
// Tarjeta de Dinero rápido: lado 1 trae tres preguntas y lado 2 trae dos.
// Cada pregunta tiene tres líneas interiores parejas; la cuarta respuesta, si hay, va debajo.
window.readFast=async(blob,count)=>{
  const w=await engine(),read=reader(w),bmp=await createImageBitmap(blob),k=Math.max(1,Math.min(3,1800/Math.max(bmp.width,bmp.height)),0)*Math.min(1,3000/Math.max(bmp.width,bmp.height)),src=canvas(bmp.width*k,bmp.height*k);const g=ctx(src);g.imageSmoothingQuality='high';g.drawImage(bmp,0,0,src.width,src.height);
  const R=rules(src,1500,true),len=l=>Math.hypot(l.x1-l.x0,l.y1-l.y0),mid=l=>(l.y0+l.y1)/2,sl=l=>(l.y1-l.y0)/(l.x1-l.x0),same=(a,b)=>Math.abs(len(a)-len(b))<len(a)*.05&&Math.abs(a.x0-b.x0)<len(a)*.05&&Math.abs(sl(a)-sl(b))<.03;
  let T=[];
  for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){if(!same(R[i],R[j]))continue;const p=mid(R[j])-mid(R[i]);if(p<len(R[i])*.035||p>len(R[i])*.1)continue;
    for(let m=j+1;m<R.length;m++)if(same(R[j],R[m])&&Math.abs(mid(R[m])-mid(R[j])-p)<p*.14)T.push({l:[R[i],R[j],R[m]],p,L:len(R[i])})}
  // una tríada por pregunta: descarta las que comparten líneas
  T.sort((a,b)=>mid(a.l[0])-mid(b.l[0]));const box=[];for(const t of T)if(!box.some(b=>b.l.some(x=>t.l.includes(x))))box.push(t);
  if(box.length!==count)throw Error('preguntas vistas: '+box.length);
  const L=box.map(b=>b.L).sort((a,b)=>a-b)[box.length>>1];if(box.some(b=>Math.abs(b.L-L)>L*.08))throw Error('no cuadran');
  const add=(a,b,n)=>({x0:a.x0+(b.x0-a.x0)*n,x1:a.x1+(b.x1-a.x1)*n,y0:a.y0+(b.y0-a.y0)*n,y1:a.y1+(b.y1-a.y1)*n}),out=[];
  for(const{l}of box){const at=n=>add(l[0],l[2],n/2),answers=[];
    for(let n=0;n<4;n++){const a=n?l[n-1]:at(-1),b=n<3?l[n]:at(3),x=await line(read,src,a,b,.86);
      if(n===3&&(!x||x.c<55||x.text.length<2))break;
      answers.push(x&&x.c>=60&&/\p{L}{2}/u.test(x.text)?{text:x.text,points:x.points}:{text:'',points:x?x.points:null})}
    answers.forEach((r,i)=>{const pr=answers.slice(0,i).filter(x=>x.points!==null).pop();if(r.points!==null&&pr&&r.points>pr.points)r.points=null});
    await w.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});const d=(await w.recognize(strip(src,at(-1),l[0],-.02,1.06,-2.15,.02,260))).data;
    const say=d.lines.map(x=>x.words.filter(q=>q.confidence>55||q.text==='|').map(q=>q.text).join(' ').replace(/^(\W*[QO0]?\d{1,2}\W*(?=\s|$))/,'').replace(/^[\s|]+|[\s|]+$/g,'').replace(/ \| /g,' I ')).filter(x=>/[A-Z]{2}/.test(x)).join(' ');
    out.push({question:say,answers})}
  return out};
}
