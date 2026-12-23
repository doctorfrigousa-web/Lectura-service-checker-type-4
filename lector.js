// Lee la tabla del Service Checker dentro del teléfono (Tesseract), sin enviar la foto a ningún sitio.
// Se presenta a la página con la misma forma que las funciones de claude.ai: sample.json y downloads.save.
{
const base=new URL('.',document.currentScript.src).href;
let wk=null,names=null;
const boot=()=>wk||=(async()=>{const w=await Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base,langPath:base.replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none'});return w})().catch(e=>{wk=null;throw e});
// gris, iluminación pareja, sin las rayas de la tabla
function clean(bm){const q=Math.min(2,Math.max(1,2700/bm.width)),k=bm.width<1500?q:1,W=Math.round(bm.width*k),H=Math.round(bm.height*k),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(bm,0,0,W,H);const im=x.getImageData(0,0,W,H),d=im.data,n=W*H,g=new Float32Array(n);
 for(let i=0;i<n;i++)g[i]=.3*d[4*i]+.59*d[4*i+1]+.11*d[4*i+2];
 const I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let s=0;for(let i=0;i<W;i++){s+=g[y*W+i];I[(y+1)*(W+1)+i+1]=I[y*(W+1)+i+1]+s}}
 const r=28,o=new Uint8ClampedArray(n);for(let y=0;y<H;y++){const a=Math.max(0,y-r),b=Math.min(H,y+r+1);for(let i=0;i<W;i++){const l=Math.max(0,i-r),e=Math.min(W,i+r+1),m=(I[b*(W+1)+e]-I[a*(W+1)+e]-I[b*(W+1)+l]+I[a*(W+1)+l])/((b-a)*(e-l));o[y*W+i]=g[y*W+i]/Math.max(20,m)*235}}
 const dk=170,ho=70,ve=34,kill=new Uint8Array(n);
 for(let y=0;y<H;y++)for(let i=0;i<W;){if(o[y*W+i]>=dk){i++;continue}let j=i;while(j<W&&o[y*W+j]<dk)j++;if(j-i>ho)for(let t=i;t<j;t++)kill[y*W+t]=1;i=j}
 for(let i=0;i<W;i++)for(let y=0;y<H;){if(o[y*W+i]>=dk){y++;continue}let j=y;while(j<H&&o[j*W+i]<dk)j++;if(j-y>ve)for(let t=y;t<j;t++)kill[t*W+i]=1;y=j}
 for(let i=0;i<n;i++){const v=kill[i]?255:o[i];d[4*i]=d[4*i+1]=d[4*i+2]=v;d[4*i+3]=255}x.putImageData(im,0,0);return c}
const nk=s=>s.toLowerCase().replace(/^\[[^\]jl]*[\]jl]/,'').replace(/crtl/g,'ctrl').replace(/[^a-z0-9]/g,'');
const lev=(a,b)=>{const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!==b[j-1]));p=t}}return d[b.length]};
function value(t){t=t.replace(/[|\[\]{}_~“”"'‘’«»]/g,' ').replace(/\s+/g,' ').trim();if(!t)return null;let m;const u=t.replace(/\s/g,'');
 if(/^[O0Qo][NHn]$/.test(u)||/^ON\b/.test(t))return'ON';if(/^[O0Qo](F|P|E){1,2}[FEP]?$/i.test(u)||/^OFF/i.test(t))return'OFF';if(/^C[o0]{2}[l1I]/i.test(u))return'Cool';if(/^Heat/i.test(u))return'Heat';if(/^(Fan|Dry|Auto)/i.test(u))return u.slice(0,4).replace(/^(Fan|Dry).*/,'$1');
 t=t.replace(/^[Oo](?=\s*(rps|pls|pis|p1s|A\b|$))/,'0').replace(/^[Oo](?=\.\d)/,'0').replace(/(\d)\s*[,.]\s*(\d)/,'$1.$2');
 if((m=t.match(/^(-?\d+(?:\.\d+)?)\s*(MPa|mpa|psi|kgf?|rps|p[l1Ii]s|HP|[°º]?\s?C\b|F\b|A\b)?/i))){let v=m[1],q=(m[2]||'').replace(/^p.s$/i,'pls').replace(/^mpa$/i,'MPa').replace(/^f$/,'F');return v+(q?' '+q:'')}return null}
// decimales perdidos: solo se corrige cuando el resultado sin punto es imposible, y se marca dudoso
function sane(v,nm){const m=v&&v.match(/^(-?\d+)( F| MPa)$/);if(m){if(m[2]===' F'&&+m[1]>250&&!/disch/i.test(nm))return[m[1].slice(0,-1)+'.'+m[1].slice(-1)+' F',false];if(m[2]===' MPa'&&m[1].length>=3)return[(+m[1]/100).toFixed(2)+' MPa',false]}return[v,true]}
// ajuste lineal o cuadrático con descarte de puntos raros
function fit(P,g,tol){const solve=Q=>{const m=Math.min(g,Math.max(0,new Set(Q.map(p=>p[0])).size-1))+1,A=[...Array(m)].map(()=>Array(m+1).fill(0));for(const[x,y]of Q)for(let r=0;r<m;r++){for(let c=0;c<m;c++)A[r][c]+=x**(r+c);A[r][m]+=y*x**r}for(let c=0;c<m;c++){let b=c;for(let r=c;r<m;r++)if(Math.abs(A[r][c])>Math.abs(A[b][c]))b=r;[A[c],A[b]]=[A[b],A[c]];for(let r=0;r<m;r++)if(r!==c){const f=A[r][c]/(A[c][c]||1e-9);for(let k=c;k<=m;k++)A[r][k]-=f*A[c][k]}}const k=A.map((r,n)=>r[m]/(r[n]||1e-9));return x=>k.reduce((s,v,n)=>s+v*x**n,0)};
 let Q=P,f=solve(P);for(let t=0;t<4&&P.length>3;t++){const e=P.map(p=>Math.abs(p[1]-f(p[0]))).sort((a,b)=>a-b),lim=Math.max(tol,2.2*e[e.length>>1]),q=P.filter(p=>Math.abs(p[1]-f(p[0]))<=lim);if(q.length<3||q.length===Q.length&&t)break;Q=q;f=solve(Q)}return f}
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
// recorta una celda enderezada y borra las manchas que tocan el borde (rayas de la tabla)
function cell(c,x,y,w,h,ang,dark){const s=Math.max(1.6,Math.min(4,62/h)),W=Math.round(w*s),H=Math.round(h*s),k=document.createElement('canvas');k.width=W+40;k.height=H+30;const q=k.getContext('2d',{willReadFrequently:true});q.fillStyle='#fff';q.fillRect(0,0,k.width,k.height);q.save();q.beginPath();q.rect(20,15,W,H);q.clip();q.translate(20,15+H/2);q.scale(s,s);q.rotate(-ang);q.imageSmoothingQuality='high';q.drawImage(c,-x,-y);q.restore();
 const im=q.getImageData(20,15,W,H),d=im.data,n=W*H,seen=new Uint8Array(n),st=[];const go=i=>{if(!seen[i]&&d[4*i]<150){seen[i]=1;st.push(i)}};for(let i=0;i<W;i++){go(i);go((H-1)*W+i)}for(let j=0;j<H;j++){go(j*W);go(j*W+W-1)}
 while(st.length){const i=st.pop(),a=i%W;d[4*i]=d[4*i+1]=d[4*i+2]=255;for(const e of[i-1,i+1,i-W,i+W])if(e>=0&&e<n&&d[4*e]>=150)d[4*e]=d[4*e+1]=d[4*e+2]=255;if(a)go(i-1);if(a<W-1)go(i+1);if(i>=W)go(i-W);if(i<n-W)go(i+W)}const hist=new Uint32Array(256);for(let i=0;i<n;i++)hist[d[4*i]]++;let acc=0,dk=0;while(dk<200&&(acc+=hist[dk])<n*.012)dk++;dk=Math.min(150,dark??dk);for(let i=0;i<n;i++){const v=Math.max(0,Math.min(255,(d[4*i]-dk)/(205-dk)*255));d[4*i]=d[4*i+1]=d[4*i+2]=v}q.putImageData(im,20,15);let ink=0;for(let i=0;i<n;i++)if(d[4*i]<130)ink++;return{k,dk,ink:ink/(H*H)}}
const strip=t=>t.replace(/^[^0-9A-Za-z\-|]*/,'').replace(/^\d{0,3}\s*[|\])}]?\s*(?:[OI0Q1l|i]?\s*[-–]\s*[({\[]?\s*[OQ0]{0,2}\s*[\dIl|]{1,2}\s*[)}\]]?)[\s._]*/,'');
function known(t){const k=nk(strip(t));if(k.length<4)return null;let b=null;for(const p of names){const d=lev(nk(p.e),k)/Math.max(6,k.length);if(!b||d<b.d)b={d,p}}return b.d<=.3?b:null}
async function read(blob,sig){names=window.__SC_NAMES;const stop=()=>{if(sig?.aborted)throw{code:'aborted'}},w=await boot(),c=clean(await createImageBitmap(blob));stop();
 await w.setParameters({tessedit_pageseg_mode:'11'});const {data}=await w.recognize(c);stop();
 const L=[];for(const l of data.lines||[])if(l.words?.length)L.push({t:l.text.trim(),x:l.bbox.x0,X:l.bbox.x1,y:(z=>(z.bbox.y0+z.bbox.y1)/2)(l.words.find(z=>/^\W{0,2}\d{2,3}\W?$/.test(z.text))||l.words[0]),ws:l.words});
 const H=L.map(l=>({l,m:known(l.t)})).filter(z=>z.m&&z.l.t.length>5).sort((a,b)=>a.l.y-b.l.y);if(H.length<2)return{serie:'',rows:[]};
 // renglones: numera los nombres hallados y completa los que faltan entre ellos
 const gs=H.slice(1).map((z,i)=>z.l.y-H[i].l.y).filter(g=>g>9).sort((a,b)=>a-b);let rh=gs[Math.floor(gs.length*.3)]||40;rh=med(gs.filter(g=>g<rh*1.5));
 const tm=L.flatMap(l=>l.ws).filter(z=>/\d{1,2}[:;.]\d\d[:;.]\d\d/.test(z.text)).map(z=>({x:z.bbox.x0,y:(z.bbox.y0+z.bbox.y1)/2})),tx=tm.length?med(tm.map(t=>t.x)):0;
 // rejilla de renglones: paso, deriva por perspectiva y fase que mejor explican todos los nombres hallados
 let id=0;{const y1=H[0].l.y,span=H[H.length-1].l.y-y1,ys=H.map(z=>z.l.y-y1);let best=null;for(let q=.88;q<=1.12;q+=.0025)for(let c=-.16;c<=.161;c+=.02)for(let f=-.4;f<=.41;f+=.1){const p=rh*q,N=Math.max(1,span/p);let e=Math.abs(c)*H.length*.12+Math.abs(q-1)*H.length*.2;for(const y of ys){const u=y/p+f,v=u-c*u*u/(2*N);e+=Math.min(.3,Math.abs(v-Math.round(v)))}if(!best||e<best[0])best=[e,p,c,f,N]}const[,p,c,f,N]=best;for(const z of H){const u=(z.l.y-y1)/p+f;z.i=Math.round(u-c*u*u/(2*N))}const o=H[0].i;for(const z of H)z.i-=o;id=H[H.length-1].i}
 const Y=fit(H.map(z=>[z.i,z.l.y]),2,rh*.12);
 const lead=[];for(const z of H){let x=null;if(/^[^0-9A-Za-z]*\d{2,3}\s/.test(z.l.t)){const f=z.l.ws.find(q=>/\d{2}/.test(q.text));x=f?.bbox.x0}else{const a=L.find(q=>/^\d{2,3}$/.test(q.t)&&Math.abs(q.y-z.l.y)<rh*.45&&z.l.x-q.x>0&&z.l.x-q.x<rh*2.6);if(a)x=a.x}if(x!=null)lead.push([z.i,x])}
 const X=lead.length>1?fit(lead,1,rh*.25):fit(H.map(z=>[z.i,z.l.x-rh]),1,rh*.4);
 // inclinación por renglón, con la columna de horas y la de datos
 const pr=[],vx=[];for(const z of H){for(const t of tm)if(t.x>X(z.i)+rh*9&&Math.abs(t.y-Y(z.i))<rh*1.6)pr.push([z.i,(t.y-Y(z.i))/(t.x-X(z.i)),t])}
 let sl=()=>0;if(pr.length>2){let best=null;const N=Math.max(1,id),far=tm.map(t=>({...t}));for(let a=-.09;a<=.0901;a+=.004)for(let b=-.09;b<=.0901;b+=.004){let e=(Math.abs(a)+Math.abs(b))*rh*H.length*.12;for(const z of H){const g=a+(b-a)*z.i/N,x0=X(z.i),y0=Y(z.i);let m=rh*.5;for(const t of far)if(t.x>x0+rh*9){const v=Math.abs(t.y-y0-g*(t.x-x0));if(v<m)m=v}e+=m}if(!best||e<best[0])best=[e,a,b]}const g=i=>best[1]+(best[2]-best[1])*i/N,q=pr.filter(p=>Math.abs(p[1]-g(p[0]))*(p[2].x-X(p[0]))<rh*.4);sl=q.length>2?fit(q.map(p=>[p[0],p[1]]),1,.006):g}
 for(const z of H)for(const l of L)if(l.x>X(z.i)+rh*8&&l.x<X(z.i)+rh*18&&Math.abs(l.y-Y(z.i)-sl(z.i)*(l.x-X(z.i)))<rh*.42&&!/:/.test(l.t)&&/^\W{0,2}([oO0]FF|ON|Cool|Heat|\d+[.\d]*\s*(F|pls|rps|A|MPa))/i.test(l.t))vx.push([z.i,l.x]);
 const D=vx.length>1?fit(vx,1,rh*.2):i=>X(i)+rh*12.4;
 const lo=Math.floor(H[0].i-1),hi=id+1;if(hi-lo>60)return{serie:'',rows:[]};await w.setParameters({tessedit_pageseg_mode:'7'});
 const seen=L.flatMap(l=>l.ws),R=[];
 for(let i=lo;i<=hi;i++){stop();window.__SC_PROG?.((i-lo+1)/(hi-lo+1));const y=Y(i);if(y<rh*.3||y>c.height-rh*.3)continue;const g=i<H[H.length-1].i?Y(i+1)-Y(i):Y(i)-Y(i-1),a=sl(i),x=X(i),dx=D(i);
  const A=cell(c,x-g*.55,y-a*g*.55,dx-x+g*.35,g*.9,a);if(A.ink<.4)continue;const nt=(await w.recognize(A.k)).data.text.trim(),h=H.find(z=>z.i===i),k1=known(nt),k=[k1,h?.m].filter(Boolean).sort((p,q)=>p.d-q.d)[0];
  const num=[nt,h?.l.t].map(t=>t&&t.match(/^\D{0,3}(\d{2,3})(?=\D)/)?.[1]).filter(Boolean).map(Number);
  const vy=y+a*(dx-x),V=cell(c,dx-g*.2,vy-a*g*.2,g*3.55,g*.86,a,A.dk);let b=null,cf=0;if(V.ink>.045){const e=(await w.recognize(V.k)).data;b=value(e.text);cf=e.confidence}
  const v1=value(seen.filter(z=>z.bbox.x0>dx-g*.45&&z.bbox.x0<dx+g*3&&Math.abs((z.bbox.y0+z.bbox.y1)/2-vy-a*(z.bbox.x0-dx))<g*.4).sort((p,q)=>p.bbox.x0-q.bbox.x0).map(z=>z.text).join(' '));
  R.push({i,nt,k,num,a:v1,b,cf,ink:V.ink})}
 // los números de renglón son consecutivos: se decide por mayoría
 const vote=new Map();for(const r of R)for(const n of r.num)vote.set(n-r.i,(vote.get(n-r.i)||0)+1);const top=[...vote].sort((a,b)=>b[1]-a[1])[0],off=top&&top[1]>=2?top[0]:null;
 const cat=n=>n>=75?names.filter(p=>p.i)[(n-75)%12]:names.find(p=>!p.i&&p.n===String(n));
 let hit=0,tot=0;if(off!=null)for(const r of R)if(r.k&&r.i+off>=33){tot++;if(cat(r.i+off)===r.k.p||nk(cat(r.i+off)?.e||'')===nk(r.k.p.e))hit++}const std=tot>=4&&hit/tot>=.6;
 const rows=[];for(const r of R){const n=off!=null?r.i+off:r.num[0]??null,p=std&&n>=33?cat(n):r.k?.p;if(!p&&!/[A-Za-z]{4}/.test(strip(r.nt)))continue;if((r.i===lo||r.i===hi)&&!r.k)continue;
  let un=1;const um=r.nt.match(/([OI0Q1l|])\s*[-–]\s*[({\[]?\s*[OQ0]?\s*(\d{1,2})/),ind=p?p.i:!/O[1I]?\)|\(/.test(r.nt.slice(0,12));if(std&&ind)un=Math.floor((n-75)/12)+1;else if(um)un=+um[2]||1;
  const nf=z=>z&&z.match(/^-?\d+(\.\d+)?/)?.[0],A=r.a,B=r.b,eq=A&&B&&(A===B||nf(A)&&nf(A)===nf(B));const sc=z=>/\./.test(z)*2+/[A-Za-z]/.test(z);let v=eq?(sc(A)>=sc(B)?A:B):A&&B?(sc(A)>sc(B)?A:B):B||A||'';const nm=p?p.e:strip(r.nt).replace(/\s+/g,'_');
  // el tipo de dato debe cuadrar con el parámetro
  const bin=p&&p.b,bad=v&&(bin?!/^(ON|OFF)$/.test(v):p&&!p.b&&!p.t&&/^(ON|OFF|Cool|Heat)$/.test(v));let ok=eq||(!!B&&!A&&r.cf>90)||(!!B&&/^(ON|OFF|Cool|Heat)$/.test(B)&&r.cf>82)||(!v&&r.ink<=.045&&/error_code/i.test(nm));if(bad){const o=[A,B].find(z=>z&&(bin?/^(ON|OFF)$/.test(z):/^\d|^-/.test(z)));v=o||'';ok=false}
  if(/^\d/.test(v)&&!/[A-Za-z]/.test(v)&&p?.u)v+=' '+p.u;const[z,s2]=sane(v,nm);rows.push({n,unit:(ind?'I':'O')+un,name:nm,value:z,ok:!!(ok&&s2)})}
 const sr=data.text.match(/VRV[-\s]?[0-9IVXSAH]{1,4}/);return{serie:sr?sr[0].replace(/\s/,'-'):'',rows}}
const sample=Object.assign(async()=>{throw{code:'unsupported'}},{limits:async()=>({images:true}),json:async(p,o)=>{if(!o?.images)throw{code:'unsupported'};return read(o.images[0],o.signal)}});
const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}};
window.claude={use:async n=>({sample,downloads})[n]||null};
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
