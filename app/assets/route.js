/* Trasa offline: siec drog z routes.bin (tools/build_routes.py, dane OpenStreetMap). Auto, potem w razie potrzeby pieszo. */
const Router=(()=>{"use strict";
const ONEWAY=1,ROUGH=2,CAR=4,FOOT=8,FERRY=16,FORD=32,TRACK=64,WALK=4.500,OFF=3;let G=null,busy=null;
const seg=(y1,x1,y2,x2,c)=>Math.hypot((y1-y2)*1.113e-3,(x1-x2)*c*1.113e-3),cs=y=>Math.cos(y*Math.PI/180e5);
function parse(buf){const b=new Uint8Array(buf);let p=4;if(String.fromCharCode(...b.subarray(0,4))!=="HSR1")throw new Error("routes");
  const vi=()=>{let r=0,s=1,x;do{x=b[p++];r+=(x&127)*s;s*=128}while(x>127);return r},zz=()=>{const n=vi();return n%2?-(n+1)/2:n/2};
  const refs=[],td=new TextDecoder();for(let n=vi();n--;){const l=vi();refs.push(td.decode(b.subarray(p,p+l)));p+=l}
  const N=vi(),Y=new Int32Array(N),X=new Int32Array(N);let y=0,x=0;for(let i=0;i<N;i++){Y[i]=y+=zz();X[i]=x+=zz()}
  const E=vi(),U=new Int32Array(E),W=new Int32Array(E),V=new Uint8Array(E),F=new Uint8Array(E),R=new Uint16Array(E),S=new Int32Array(E+1),L=new Float32Array(E),gy=[],gx=[];let u=0;
  for(let e=0;e<E;e++){u+=vi();U[e]=u;const w=W[e]=u+zz();V[e]=b[p++];F[e]=b[p++];R[e]=vi();S[e]=gy.length;y=Y[u];x=X[u];const c=cs(y);let l=0;
    for(let n=vi();n--;){const a=y+zz(),d=x+zz();l+=seg(y,x,a,d,c);y=a;x=d;gy.push(y);gx.push(x)}L[e]=l+seg(y,x,Y[w],X[w],c)}
  S[E]=gy.length;const H=new Int32Array(N+1);for(let e=0;e<E;e++){H[U[e]+1]++;H[W[e]+1]++}for(let i=0;i<N;i++)H[i+1]+=H[i];
  const A=new Int32Array(2*E),k=H.slice();for(let e=0;e<E;e++){A[k[U[e]]++]=e;A[k[W[e]]++]=e}
  return{refs,N,Y,X,E,U,W,V,F,R,S,L,H,A,gy:Int32Array.from(gy),gx:Int32Array.from(gx)}}
const load=()=>busy=busy||fetch("routes.bin").then(r=>r.arrayBuffer()).then(b=>{G=parse(b)}).catch(e=>{busy=null;throw e});
/* punkty odcinka od U do W */
function pts(e){const o=[[G.Y[G.U[e]],G.X[G.U[e]]]];for(let i=G.S[e];i<G.S[e+1];i++)o.push([G.gy[i],G.gx[i]]);o.push([G.Y[G.W[e]],G.X[G.W[e]]]);return o}
/* najblizsze odcinki: [{e, off km, at km od U, i, q}] */
function snap(la,lo,ok,max,n){const y=la*1e5,x=lo*1e5,c=cs(y),k=1.113e-3,o=[];let lim=max;
  for(let e=0;e<G.E;e++){if(!ok(G.F[e]))continue;const dy=Math.abs(G.Y[G.U[e]]-y)*k,dx=Math.abs(G.X[G.U[e]]-x)*k*c;if(dy>lim+G.L[e]||dx>lim+G.L[e])continue;
    let py=G.Y[G.U[e]],px=G.X[G.U[e]],al=0,b=null;const s=G.S[e],m=G.S[e+1];
    for(let i=s;i<=m;i++){const qy=i<m?G.gy[i]:G.Y[G.W[e]],qx=i<m?G.gx[i]:G.X[G.W[e]],ey=qy-py,ex=(qx-px)*c,t=Math.max(0,Math.min(1,((y-py)*ey+(x-px)*c*ex)/(ey*ey+ex*ex||1))),d=Math.hypot(y-py-t*ey,(x-px)*c-t*ex)*k,l=Math.hypot(ey,ex)*k;
      if(!b||d<b.off)b={e,off:d,at:al+t*l,i:i-s,q:[py+t*ey,px+t*(qx-px)]};al+=l;py=qy;px=qx}
    if(b.off<=lim){o.push(b);if(o.length>n*4){o.sort((p,q)=>p.off-q.off);o.length=n;lim=o[n-1].off}}}
  return o.sort((p,q)=>p.off-q.off).slice(0,n)}
/* a,b: [lat,lon]; opt.rough: wolno jechac drogami 4x4. Zwraca {legs,km,...} albo null */
function solve(a,b,opt){const {N,U,W,V,F,L,H,A}=G,D=new Float64Array(2*N).fill(Infinity),P=new Int32Array(2*N).fill(-1),Q=[],WM=2;/* godzina marszu liczy sie jak dwie jazdy */
  const canCar=f=>f&CAR&&(opt.rough||!(f&ROUGH)),t=(e,m)=>F[e]&FERRY?L[e]/25+3:m?L[e]/WALK*WM:L[e]/V[e]*(F[e]&TRACK?10:1),usable=(e,m)=>m?F[e]&FOOT:canCar(F[e]);
  const push=(c,s)=>{let i=Q.length;Q.push([c,s]);while(i){const j=i-1>>1;if(Q[j][0]<=c)break;Q[i]=Q[j];i=j}Q[i]=[c,s]};
  const pop=()=>{const r=Q[0],x=Q.pop();if(Q.length){let i=0;for(;;){let j=2*i+1;if(j>=Q.length)break;if(j+1<Q.length&&Q[j+1][0]<Q[j][0])j++;if(Q[j][0]>=x[0])break;Q[i]=Q[j];i=j}Q[i]=x}return r};
  const st=[],off=d=>d/OFF*WM*1.500;
  for(const s of snap(a[0],a[1],canCar,30,6))st.push({...s,m:0});for(const s of snap(a[0],a[1],f=>f&FOOT&&!(f&FERRY),1.500,4))st.push({...s,m:1});
  if(!st.length)return null;const seed={};
  const relax=(s,c,from)=>{if(c<D[s]){D[s]=c;P[s]=from;push(c,s)}};
  st.forEach((s,k)=>{const c=off(s.off);if(s.m||!(F[s.e]&ONEWAY))relax(2*U[s.e]+s.m,c+t(s.e,s.m)*s.at/(L[s.e]||1),-2-k);relax(2*W[s.e]+s.m,c+t(s.e,s.m)*(1-s.at/(L[s.e]||1)),-2-k)});
  const near=snap(b[0],b[1],f=>f&(CAR|FOOT)&&!(f&FERRY),12,24),goals=new Map();let best=Infinity,end=null;
  near.forEach(g=>{for(const m of[0,1]){if(!usable(g.e,m))continue;const x=off(g.off),r=g.at/(L[g.e]||1);
    st.forEach((s,k)=>{if(s.e===g.e&&s.m===m&&(m||!(F[g.e]&ONEWAY)||g.at>=s.at)){const c=off(s.off)+x+t(g.e,m)*Math.abs(r-s.at/(L[g.e]||1));if(c<best){best=c;end={g,m,same:k}}}});
    const add=(n,c,side)=>{const s=2*n+m;(goals.get(s)||goals.set(s,[]).get(s)).push({c,g,m,side})};
    add(U[g.e],x+t(g.e,m)*r,0);if(m||!(F[g.e]&ONEWAY))add(W[g.e],x+t(g.e,m)*(1-r),1)}});
  while(Q.length){const [c,s]=pop();if(c>=best)break;if(c>D[s])continue;const gs=goals.get(s);if(gs)for(const q of gs)if(c+q.c<best){best=c+q.c;end={...q,s}}
    const n=s>>1,m=s&1;if(!m)relax(s+1,c+.02,-1e9);
    for(let i=H[n];i<H[n+1];i++){const e=A[i],fw=U[e]===n;if(!usable(e,m)||!fw&&!m&&F[e]&ONEWAY)continue;relax(2*(fw?W[e]:U[e])+m,c+t(e,m),2*e+(fw?0:1))}}
  if(!end)return null;
  /* odtworzenie: kawalki [e, od km, do km, tryb] */
  const parts=[];let s0;
  if(end.same!=null){s0=st[end.same];parts.push([end.g.e,s0.at,end.g.at,end.m])}
  else{const ge=end.g;parts.push([ge.e,end.side?L[ge.e]:0,ge.at,end.m]);let s=end.s;
    for(;;){const f=P[s];if(f===-1e9){s--;continue}if(f<=-2){s0=st[-2-f];parts.push([s0.e,s0.at,U[s0.e]===s>>1&&!(U[s0.e]===W[s0.e])&&D[s]===off(s0.off)+t(s0.e,s0.m)*s0.at/(L[s0.e]||1)?0:L[s0.e],s0.m]);break}
      const e=f>>1,rev=f&1;parts.push([e,rev?L[e]:0,rev?0:L[e],s&1]);s=2*(rev?W[e]:U[e])+(s&1)}parts.reverse()}
  const legs=[],put=(k,p,km,h)=>{let l=legs[legs.length-1];if(!l||l.k!==k)legs.push(l={k,p:[],km:0,h:0});for(const q of p){const z=l.p[l.p.length-1];if(!z||z[0]!==q[0]||z[1]!==q[1])l.p.push(q)}l.km+=km;l.h+=h};
  const ll=q=>[q[0]/1e5,q[1]/1e5],R={rough:0,ford:false,ferry:false,refs:[]};
  if(s0.off>.03)put("off",[a,ll(s0.q)],s0.off,s0.off/OFF);
  for(const [e,x,y,m] of parts){const g=pts(e),c=cs(g[0][0]),z=[];let al=0;const lo=Math.min(x,y),hi=Math.max(x,y),cut=(p,q,l,d)=>{const r=l?(d-al)/l:0;return[p[0]+(q[0]-p[0])*r,p[1]+(q[1]-p[1])*r]};
    for(let i=1;i<g.length;i++){const l=seg(...g[i-1],...g[i],c);if(al+l>=lo-1e-9&&al<=hi+1e-9){if(!z.length)z.push(al>=lo?g[i-1]:cut(g[i-1],g[i],l,lo));z.push(al+l<=hi?g[i]:cut(g[i-1],g[i],l,hi))}al+=l}
    if(x>y)z.reverse();const d=hi-lo,fe=F[e]&FERRY;put(fe?"ferry":m?"foot":"car",z.map(ll),d,fe?d/25:d/(m?WALK:V[e]));
    if(fe)R.ferry=true;else if(!m){if(F[e]&ROUGH)R.rough+=d;if(F[e]&FORD)R.ford=true;const r=G.refs[G.R[e]];if(r){const w=R.refs[R.refs.length-1];if(w&&w[0]===r)w[1]+=d;else R.refs.push([r,d])}}}
  if(end.g.off>.03)put("off",[ll(end.g.q),b],end.g.off,end.g.off/OFF);
  const sm=(k,f)=>legs.filter(l=>k.includes(l.k)).reduce((x,l)=>x+l[f],0);
  const big={};R.refs.forEach(([r,d])=>big[r]=(big[r]||0)+d);const tot=sm(["car"],"km");
  return{...R,refs:[...new Set(R.refs.filter(([r])=>big[r]>Math.max(1,tot*.03)).map(x=>x[0]))],legs,car:tot,carH:sm(["car","ferry"],"h"),foot:sm(["foot","off"],"km"),footH:sm(["foot","off"],"h"),off:end.g.off}}
return{load,solve:(a,b,o)=>load().then(()=>solve(a,b,o)),parse}})();
