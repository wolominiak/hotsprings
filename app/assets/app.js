(()=>{"use strict";
const $=s=>document.querySelector(s),A=window.Android,P=DATA.places,by=Object.fromEntries(P.map(p=>[p.id,p]));
const mem={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let lang=mem.get("lang",null)||((navigator.language||"en").toLowerCase().startsWith("pl")?"pl":"en"),t=T[lang];
let saved=new Set(mem.get("saved",[])),view="map",flt=new Set(),me=null,sel=null,open=null;
const I={map:'<path d="M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7zM9 4v13M15 7v13"/>',list:'<path d="M4 6h16M4 12h16M4 18h10"/>',saved:'<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z"/>',about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/>',back:'<path d="M15 5l-7 7 7 7"/>',go:'<path d="M9 5l7 7-7 7"/>',wild:'<path d="M8 4c-2 2.5 2 4 0 7M12 4c-2 2.5 2 4 0 7M16 4c-2 2.5 2 4 0 7M4 16c2.7 3.5 13.3 3.5 16 0"/>',pool:'<path d="M3 15c2 2 4 2 6 0s4-2 6 0 4 2 6 0M3 19.5c2 2 4 2 6 0s4-2 6 0 4 2 6 0M8 12V6a2 2 0 0 1 4 0M16 12V6"/>',ban:'<path d="M6 6l12 12M18 6 6 18"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'};
I.sun='<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>';I.moon='<path d="M19.5 14.5A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10z"/>';
const CL='<path d="M7 17.500a4 4 0 0 1-.3-8A5.500 5.500 0 0 1 17.300 10a3.800 3.800 0 0 1 .2 7.500z"/>',CU='<path d="M7 13.500a3.700 3.700 0 0 1-.3-7.400A5.200 5.200 0 0 1 16.800 6.700a3.500 3.500 0 0 1 .4 6.800z"/>';
I.cloud=CL;I.part='<path d="M9 6.500A3.500 3.500 0 0 1 15 5M12 1.500v1M18.500 4l-.7.7M5.500 4l.7.7"/><path d="M7 19a3.800 3.800 0 0 1-.3-7.600A5.300 5.300 0 0 1 17 12a3.500 3.500 0 0 1 .3 7z"/>';I.rain=CU+'<path d="M8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>';I.snow=CU+'<path d="M7.500 18v.1M12 17v.1M16.500 18v.1M9.700 21v.1M14.300 21v.1"/>';I.fog='<path d="M4 8h16M6.500 12H20M4 16h13"/>';
I.lagoon=I.spring=I.wild;I.cam='<path d="M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.500"/>';I.pic='<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4 3 2.500 4-4 4.500 4"/>';I.sliders='<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>';I.down='<path d="M5 9l7 7 7-7"/>';
const ic=(n,c="")=>`<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${I[n]}</svg>`;
const norm=s=>s.toLowerCase().replace(/ð/g,"d").replace(/þ/g,"th").replace(/æ/g,"ae").replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const st=p=>{if(vsum[p.id]&&vsum[p.id][0].closed&&hasVis(p))return"rclosed";if(ver(p))return ver(p);if(p.status!=="open"||!p.season)return p.status;const m=new Date().getMonth()+1;return m>=p.season[0]&&m<=p.season[1]?"open":"season"};
const cls=s=>({open:"",permission:"warn",season:"warn",rclosed:"warn",check:"warn",yes:"",cyes:""})[s]??"bad";
/* kolor wedlug temperatury; przy duzej rozpietosci liczy sie najgoretsza woda, bo o nia mozna sie poparzyc */
const heat=p=>{const n=(short(p).match(/\d+/g)||[]).map(Number);if(!n.length)return"wn";const x=short(p),hi=Math.max(...n),m=/^</.test(x)?hi-1:/^>/.test(x)?hi+5:/^≤/.test(x)?hi-3:hi>52?hi:(n[0]+hi)/2;return m<30?"w0":m<36?"w1":m<41.5?"w2":m<=46?"w3":"w4"};
const isOff=p=>["closed","look"].includes(p.status);
let hasPic=()=>false;/* przyjete zdjecie tez potwierdza zrodlo */
let sum=mem.get("sum",{}),vsum=mem.get("vsum",{});const hasVis=p=>!isOff(p)&&(p.status!=="check"||!!sum[p.id]&&sum[p.id].verdict==="yes"),rep=mem.get("rep",{}),ver=p=>rep[p.id]?rep[p.id].ok?"yes":"gone":p.status==="check"?sum[p.id]&&({yes:"cyes",no:"cgone"})[sum[p.id].verdict]||(hasPic(p.id)?"cyes":""):"",isNew=p=>p.status==="check",col=p=>isOff(p)?"off":p.type+" "+heat(p)+({yes:" yes",cyes:" yes",gone:" gone",cgone:" gone"}[ver(p)]||"");
const season=p=>t.months[p.season[0]-1]+" - "+t.months[p.season[1]-1];
const price=p=>p.fee!=="paid"?t["f_"+p.fee]:p.price?(p.ticket||p.type==="lagoon"?t.from:"{x}, "+t.fee1).replace("{x}",t.f_paid).replace("{p}",p.price):p.ticket?t.seeprice:t.f_paid;
const dist=p=>{if(!me)return null;const r=Math.PI/180,a=(p.lat-me[0])*r,b=(p.lon-me[1])*r,h=Math.sin(a/2)**2+Math.cos(me[0]*r)*Math.cos(p.lat*r)*Math.sin(b/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const km=p=>{const d=dist(p);return d==null?"":d<10?d.toFixed(1).replace(".",lang==="pl"?",":".")+" km":Math.round(d)+" km"};
const F={all:()=>1,now:p=>st(p)==="open",free:p=>p.fee!=="paid"&&!isOff(p)&&!isNew(p),lagoon:p=>p.type==="lagoon",wild:p=>p.type==="wild"||p.type==="spring"&&/yes/.test(ver(p)),pool:p=>p.type==="pool",check:p=>isNew(p)&&!ver(p)};
/* filtry: rodzaje sie sumuja (dzikie albo baseny), warunki zawezaja (i dostepne, i darmowe) */
const KINDS=["wild","pool","lagoon","check"],CONDS=["now","free"];
const match=(p,s=flt)=>{const k=KINDS.filter(x=>s.has(x));return(!k.length||k.some(x=>F[x](p)))&&CONDS.every(x=>!s.has(x)||F[x](p))};
/* polozenie z GPS: wlasny pomiar, potem wspolny z bazy; najwyzej 2 km od pinezki z mapy */
const gap=(a,b,c,d)=>Math.hypot((a-c)*111.3,(b-d)*111.3*Math.cos(a*Math.PI/180));
function fixPos(){P.forEach(p=>{if(!isNew(p))return;p.o=p.o||[p.lat,p.lon,p.nav];const r=rep[p.id],u=sum[p.id],ok=g=>g&&g[0]!=null&&gap(p.o[0],p.o[1],g[0],g[1])<=2,
  g=[r&&r.ok&&r.g,u&&u.verdict!=="no"&&[u.lat,u.lon]].find(ok);p.fx=!!g;[p.lat,p.lon,p.nav]=g?[g[0],g[1],g[0]+","+g[1]]:p.o})}
fixPos();
/* mapa */
const map=window.MAP=L.map("map",{zoomControl:false,minZoom:5,maxZoom:18,maxBounds:[[61.5,-29],[68.5,-9]],maxBoundsViscosity:.8});
map.attributionControl.setPrefix(false).setPosition("bottomleft");
const base=L.geoJSON(ICELAND,{interactive:false}).addTo(map);
map.createPane("tiles2").style.zIndex=410;map.getPane("tiles2").style.pointerEvents="none";
const osm=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"© OpenStreetMap",pane:"tiles2",className:"osm"}).addTo(map);
/* mapa offline: wchodzi, gdy nie ma internetu albo kafelki przestaja sie wczytywac */
let theme=mem.get("theme","auto");const dark=()=>theme==="auto"?window.sysDark():theme==="dark";
let mapHas=A&&A.mapHave?A.mapHave():"",offL=null,bad=0,tip=false,ready=false;const net=()=>A?A.isOnline():navigator.onLine;
function mapMode(){if(!ready)return;const off=!net()||bad>=4;if(off&&!mapHas&&!tip&&A&&A.mapHave&&!net()){tip=true;toast(t.m_tip)}
  if(off&&mapHas){if(offL&&offL.dark!==undefined&&offL.dark!==dark()){offL.remove();offL=null}if(offL){if(!map.hasLayer(offL))offL.addTo(map);osm.remove();return}offL=L.layerGroup();const dk=dark();offlineLayer(dk).then(l=>{offL=l;l.dark=dk;mapMode()}).catch(()=>{offL=null;bad=0})}
  else{if(offL&&map.hasLayer(offL))offL.remove();if(!map.hasLayer(osm))osm.addTo(map)}}
osm.on("tileerror",()=>{if(++bad===4)mapMode()}).on("tileload",()=>{bad=0});
map.on("moveend",()=>mapMode());setInterval(()=>document.hidden||mapMode(),10000);
window.addEventListener("online",()=>{bad=0;mapMode()});window.addEventListener("offline",()=>mapMode());document.addEventListener("visibilitychange",()=>{if(!document.hidden){bad=0;mapMode()}});
map.getPane("markerPane").style.zIndex=650;
map.fitBounds([[63.3,-24.4],[66.5,-13.6]]);
map.createPane("route").style.zIndex=500;map.getPane("route").style.pointerEvents="none";let rt=null;
const layer=L.layerGroup().addTo(map);let meM=null,mk={};
const RT={a:"<30",b:"30-36",c:"37-41",d:"42-45",e:">45"};
const short=p=>rep[p.id]&&rep[p.id].t?RT[rep[p.id].t]+"°":ver(p)==="cyes"&&sum[p.id]&&sum[p.id].temp?sum[p.id].temp+"°":p.temp?p.temp.replace(/^(\d+)-(\d+)$/,"$1-$2")+"°":"";
function pins(){layer.clearLayers();mk={};const z=map.getZoom(),vis=P.filter(p=>match(p)),nodes=[],R=z<8?60:46;
  const rank=p=>(p.id===sel?-9:0)+(isOff(p)?3:0)+(isNew(p)?2.5:p.type==="pool"?2:0)+(p.ticket?-1:0);
  const add=(p,dot)=>{const icon=dot?L.divIcon({className:"dot "+col(p),iconSize:[12,12]}):L.divIcon({className:"pin "+col(p)+(p.id===sel?" sel":""),html:`<b>${isOff(p)?ic("ban"):short(p)||ic(p.type)}</b>`,iconSize:[0,0]});
    mk[p.id]=L.marker([p.lat,p.lon],{icon,title:p.name,alt:p.name,zIndexOffset:dot?-500:p.id===sel?9000:0}).on("click",()=>pick(p.id)).addTo(layer)};
  if(rt)return vis.concat(vis.includes(rt.p)?[]:[rt.p]).forEach(p=>add(p,p.id!==rt.p.id));
  [...vis].sort((a,b)=>rank(a)-rank(b)).forEach(p=>{const q=map.latLngToLayerPoint([p.lat,p.lon]);if(p.id===sel)return add(p);
    let n=null,d=R;if(z<13)nodes.forEach(o=>{const e=Math.hypot(o.x-q.x,o.y-q.y);if(e<d){d=e;n=o}});if(n){n.a.push(p);n.sx+=q.x;n.sy+=q.y}else nodes.push({x:q.x,y:q.y,sx:q.x,sy:q.y,a:[p]})});
  nodes.forEach(n=>{const k=n.a.length;if(k<2)return add(n.a[0]);const dx=n.sx/k-n.x,dy=n.sy/k-n.y,f=Math.min(1,6/(Math.hypot(dx,dy)||1));
    L.marker(map.layerPointToLatLng([n.x+dx*f,n.y+dy*f]),{icon:L.divIcon({className:"grp"+(k>29?" l":""),html:`<b>${k}</b>`,iconSize:[0,0]}),alt:t.count.replace("{n}",k),title:t.count.replace("{n}",k)}).on("click",()=>{pick(null);const b=L.latLngBounds(n.a.map(p=>[p.lat,p.lon]));map.setView(b.getCenter(),Math.min(16,Math.max(z+1,Math.min(z+3,map.getBoundsZoom(b,false,[50,60])))))}).addTo(layer)})}
map.on("zoomend",pins);map.on("click",()=>pick(null));
function pick(id){if(rt&&id&&id!==rt.p.id)rtStop();sel=id;const k=$("#peek");k.hidden=!id||!!rt;$("#v-map").classList.toggle("peeking",!!id&&!rt);if(id)k.innerHTML=row(by[id]);nearUi();pins()}
/* panel pod mapa: najblizsze miejsca, a bez polozenia na Islandii kilka na poczatek */
const START=["reykjadalur","blue-lagoon","secret-lagoon","sky-lagoon","hellulaug","landmannalaugar","seljavallalaug"];let nearOn=mem.get("near",true);
function nearUi(){const e=$("#near"),n=!!me&&inIS(me),ok=p=>p&&match(p)&&!isOff(p)&&(flt.has("check")||st(p)==="open"||/yes/.test(ver(p))||!n)&&(p.type!=="pool"||flt.has("pool"));
  const a=(n?P.filter(ok).sort((x,y)=>dist(x)-dist(y)):START.map(i=>by[i]).filter(ok)).slice(0,8),off=!!sel||!!rt||!a.length,was=e.offsetHeight,x=e.querySelector(".ncs"),sx=x?x.scrollLeft:0;e.hidden=off;$("#v-map").classList.toggle("nearon",!off);
  if(!off){e.innerHTML=`<button id="near-t" aria-expanded="${nearOn}">${n?t.near_h:t.start_h}${ic("down")}</button>${nearOn?`<div class="ncs">${a.map(p=>`<button class="nc ${col(p)}" data-id="${p.id}"><span class="n">${short(p)||ic(p.type)}</span><strong>${p.name}</strong><small>${km(p)||t[p.region]}</small></button>`).join("")}</div>`:""}`;
    $("#near-t").onclick=()=>{nearOn=!nearOn;mem.set("near",nearOn);nearUi()};if(x&&nearOn)e.querySelector(".ncs").scrollLeft=sx}
  if(e.offsetHeight!==was)map.invalidateSize({pan:false})}
/* listy */
function row(p){const s=st(p);return `<button class="row ${col(p)}" data-id="${p.id}"><span class="tmp">${isOff(p)?ic("ban"):short(p)||ic(p.type)}</span><span class="t"><strong>${p.name}</strong><small>${t[p.region]}</small><small><span class="st ${cls(s)}">${t["s_"+s]}</span>${isOff(p)||isNew(p)?"":" · "+(p.fee==="paid"?t.f_paid:t.f_free)}</small></span><span class="km">${km(p)}</span></button>`}
const order=a=>me?a.sort((x,y)=>dist(x)-dist(y)):a.sort((x,y)=>x.name.localeCompare(y.name,"is"));
function lists(){const q=norm($("#q").value.trim()),a=order(P.filter(p=>match(p)&&(!q||norm(p.name+" "+p.nav+" "+t[p.region]).includes(q))));
  $("#sum").textContent=a.length?(me?t.near:t.count).replace("{n}",a.length):"";$("#list").innerHTML=a.map(row).join("")||`<p class="empty">${t.nomatch}</p>`;
  if(ready)nearUi();
  $("#saved").innerHTML=order(P.filter(p=>saved.has(p.id))).map(row).join("")||`<p class="empty">${t.nosaved}</p>`}
/* karta miejsca */
function detail(id){open=id;const d=$("#detail");if(!id){d.hidden=true;d.innerHTML="";return}
  const p=by[id],s=st(p),tk=p.ticket&&!isOff(p),n=p.note[lang],sd=t["d_"+s].replace("{m}",p.season?season(p):"");
  const T1=isOff(p)?"":short(p),free=isOff(p)||isNew(p)?"":p.fee==="paid"?t.f_paid:t.f_free,nl=p.name.length,h1=p.photo?null:ph.first(id),h0=p.photo?`photos/${id}.jpg`:h1?h1.src:"";
  const r=[[t.r_access,isOff(p)?"":t["a_"+p.access]],[t.r_change,isOff(p)||isNew(p)?"":t["c_"+p.changing]],[t.r_price,isOff(p)||isNew(p)||p.fee==="free"||price(p)===t.f_paid?"":price(p)],[t.r_temp,T1&&p.temp&&T1!==p.temp+"°"?p.temp+" °C":""],[t.r_year,isNew(p)?p.year||t.unknown:""],[t.r_season,p.season?season(p):""]].filter(x=>x[1]);
  d.innerHTML=`<div class="body"><header class="hero ${col(p)}${h0?" pic":""}">${h0?`<img src="${h0}" alt="">`:`<div class="sc${p.type==="pool"?" pool":["blue-lagoon","earth-lagoon"].includes(id)?" milk":""}" aria-hidden="true"><i class="v${[...id].reduce((x,c)=>x*31+c.charCodeAt(0)>>>0,7)%3+1}"></i><i class="gl"></i><i class="wa"></i><i class="fg"></i></div>`}
  <div class="bar"><button id="back" aria-label="${t.back}">${ic("back")}</button><button id="fav" class="${saved.has(id)?"on":""}" aria-label="${saved.has(id)?t.unsave:t.save}">${ic("saved")}</button></div>
  <div class="ht"><h1 class="${nl>22?"s":nl>14?"m":""}">${p.name}</h1><p>${t["t_"+p.type]} · ${t[p.region]}${me?" · "+km(p):""}</p></div>${h1?ph.credit(h1):""}</header>
  <div class="sheet ${col(p)}"><div class="lead">${T1?`<span class="big${T1.length>6?" l":""}">${T1}</span>`:""}<span><span class="st ${cls(s)}">${t["s_"+s]}</span>${free}</span></div><p class="why ${cls(s)}">${sd}</p>${ph.who(p)}
  <dl class="facts">${r.map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join("")}</dl>
  <p class="desc">${p.desc[lang]}</p>${n?`<p class="note">${n}</p>`:""}${p.status==="closed"?"":`<section class="rep now" id="now"></section>`}<section class="rep" id="pho" hidden></section>${gyg(p)}
  ${isNew(p)?`<section class="rep" id="rep"></section>`:""}${hasVis(p)?`<section class="rep" id="vis"></section>`:""}
  <p class="src">${isNew(p)?(p.fx?t.fixed:t.approx2)+(p.sure?"":" "+t.unsure):(p.exact?"":t.approx+" ")+t.checked.replace("{d}",DATA.checked.split("-").reverse().join("."))}</p></div></div>
  ${p.status==="closed"?"":`<div class="act">${p.access==="boat"?"":`<button class="btn${tk?"":" pri"}" id="nav-rt">${t.r_go}</button>`}<button class="btn" id="nav-go">${isNew(p)&&!p.fx?t.onmap:t.go}</button>${tk?`<button class="btn pri" id="buy">${t.buy}</button>`:""}</div>`}`;
  d.hidden=false;if($("#now"))nowUi(p);ph.ui(p);if(h1)ph.hero(d.querySelector(".hero.pic>img"),id,h1);if(isNew(p))repUi(p);if(hasVis(p))visUi(p);$("#back").onclick=()=>detail(null);
  $("#fav").onclick=()=>{saved.has(id)?saved.delete(id):saved.add(id);mem.set("saved",[...saved]);const b=$("#fav");b.classList.toggle("on",saved.has(id));b.setAttribute("aria-label",saved.has(id)?t.unsave:t.save);lists()};
  if($("#nav-rt"))$("#nav-rt").onclick=()=>rtStart(p);
  if($("#nav-go"))$("#nav-go").onclick=()=>url("https://www.google.com/maps/"+(isNew(p)&&!p.fx?"search/?api=1&query=":"dir/?api=1&destination=")+encodeURIComponent(p.nav));
  if(tk)$("#buy").onclick=()=>{if(A?!A.isOnline():!navigator.onLine)return toast(t.nonet);const u=new URL(p.ticket);u.searchParams.set("partner_id","JIO7LWL");u.searchParams.set("utm_medium","online_publisher");u.searchParams.set("cmp","hotsprings_app");A?A.openTicket(u.href):window.open(u.href)}}
/* zgloszenia uzytkownika: rep[id]={ok,t,d,s} (s = wyslane), del = usuniete, czekaja na wyslanie. Klucz jest publiczny, dostep ograniczaja funkcje w bazie (db/hotsprings_reports.sql) */
const API="https://lnekyylbzndlflgqpeyc.supabase.co/rest/v1/rpc/",KEY="sb_publishable_HQJHJ_70ZzsMJWwq5Efe1w_ii5-E54a";
let del=mem.get("del",[]),busyS=false,again=false;
const dev=()=>{let d=mem.get("dev",null);if(!d){const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;d=[...b].map(x=>x.toString(16).padStart(2,"0")).join("").replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,"$1-$2-$3-$4-$5");mem.set("dev",d)}return d};
const rpc=async(f,b)=>{const c=new AbortController(),k=setTimeout(()=>c.abort(),15000);try{const r=await fetch(API+f,{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify(b),signal:c.signal,referrerPolicy:"no-referrer"});if(!r.ok)throw r.status;return await r.json()}finally{clearTimeout(k)}};
async function sync(){if(busyS){again=true;return}if(A?!A.isOnline():!navigator.onLine)return;busyS=true;
  try{for(const id of [...del]){await rpc("hotsprings_report",{p_place:id,p_device:dev(),p_exists:null});del=del.filter(x=>x!==id);mem.set("del",del)}
    for(const [id,r] of Object.entries(rep))if(!r.s&&by[id]){await rpc("hotsprings_report",{p_place:id,p_device:dev(),p_exists:r.ok,p_temp:r.t?RT[r.t]:null,...(r.g?{p_lat:r.g[0],p_lon:r.g[1],p_acc:r.g[2]}:{})});if(rep[id]===r){r.s=1;mem.set("rep",rep)}}
    for(const k of [...vdel]){const [id,d]=k.split("|");await rpc("hotsprings_visit",{p_place:id,p_device:dev(),p_day:d,p_open:null});vdel=vdel.filter(x=>x!==k);mem.set("vdel",vdel)}
    for(const [k,r] of Object.entries(vis)){const [id,d]=k.split("|");if(ago(d)>13){delete vis[k];mem.set("vis",vis);continue}
      if(!r.s&&by[id]){await rpc("hotsprings_visit",{p_place:id,p_device:dev(),p_day:d,p_open:r.ok,p_temp:r.t?RT[r.t]:null,p_crowd:r.c||null});if(vis[k]===r){r.s=1;mem.set("vis",vis)}}}
    const vs={};(await rpc("hotsprings_visits_recent",{})).forEach(x=>(vs[x.place]=vs[x.place]||[]).push(x));vsum=vs;mem.set("vsum",vsum);
    sum=Object.fromEntries((await rpc("hotsprings_summary",{})).map(x=>[x.place,x]));mem.set("sum",sum);fixPos();lists();sel?pick(sel):pins()}catch{}
  busyS=false;if(open&&!gps&&($("#rep")||$("#vis"))){const y=$("#detail .body").scrollTop;detail(open);$("#detail .body").scrollTop=y}if(again){again=false;sync()}}
/* warunki: pogoda (MET Norway), najblizsza droga (Vegagerdin), zorza (Kp NOAA + chmury + ciemnosc). Funkcja: supabase/functions/hotsprings-now */
const NOW="https://lnekyylbzndlflgqpeyc.supabase.co/functions/v1/hotsprings-now";let nowC=mem.get("now",{}),nowL=null,nowErr=null;
const nkey=p=>p.lat.toFixed(2)+","+p.lon.toFixed(2),hh=s=>s.slice(11,13)+":00",dec=x=>String(Math.round(x*10)/10).replace(".",lang==="pl"?",":".");
async function nowGet(p,k){if(nowL===k)return;nowL=k;nowErr=null;try{const c=new AbortController(),m=setTimeout(()=>c.abort(),25000);try{const [a,b]=k.split(","),r=await fetch(NOW+"?lat="+a+"&lon="+b,{headers:{apikey:KEY},signal:c.signal,referrerPolicy:"no-referrer"});if(!r.ok)throw r.status;const j=await r.json();if(!j.w&&!j.r)throw 0;
    nowC[k]={t:Date.now(),d:j};nowC=Object.fromEntries(Object.entries(nowC).sort((x,y)=>y[1].t-x[1].t).slice(0,25));mem.set("now",nowC)}finally{clearTimeout(m)}}catch{nowErr=k}
  if(nowL===k)nowL=null;if(open===p.id&&$("#now"))nowUi(p,true)}
/* wysokosc slonca w stopniach */
function sunAlt(ms,lat,lon){const r=Math.PI/180,d=ms/864e5-10957.5,g=(357.529+.98560028*d)*r,l=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*r,e=23.439*r,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),dc=Math.asin(Math.sin(e)*Math.sin(l)),ha=(280.46062+360.98564737*d+lon)*r-ra;
  return Math.asin(Math.sin(lat*r)*Math.sin(dc)+Math.cos(lat*r)*Math.cos(dc)*Math.cos(ha))/r}
/* zorza: szacunek 0-3 dla kazdej ciemnej godziny z najblizszej doby */
function aurora(h,kp,p){if(!kp)return null;let b=null;for(const x of h.slice(0,24)){const ms=+new Date(x[0]);if(sunAlt(ms+18e5,p.lat,p.lon)>-9)continue;const k=kp.filter(q=>+new Date(q[0])<=ms).pop();if(!k)continue;
    const s=x[6]>70||x[5]>0?0:Math.max(1,(k[1]>=4?3:k[1]>=2?2:1)-(x[6]>40?1:0));if(!b||s>b.s||s===b.s&&x[6]<b.c)b={s,c:x[6],k:k[1],h:x[0]}}return b}
const sky=s=>{const b=s.replace(/_.*/,""),l=/^light/.test(b)?t.n_light:/^heavy/.test(b)?t.n_heavy:"";return /thunder/.test(b)?[t.n_thunder,"rain"]:/snow/.test(b)?[l+t.n_snow,"snow"]:/sleet/.test(b)?[l+t.n_sleet,"snow"]:/rain/.test(b)?[l+t.n_rain,"rain"]:b==="fog"?[t.n_fog,"fog"]:b==="cloudy"?[t.n_cloudy,"cloud"]:b==="partlycloudy"?[t.n_part,"part"]:[b==="fair"?t.n_fair:t.n_clear,/night|polar/.test(s)?"moon":"sun"]};
const BADR=["LOKAD","OFAERT_ANNAD","OFAERT_VEDUR","FLUGHALT","THUNGFAERT","FAERT_FJALLABILUM"];
function nowUi(p,done){const e=$("#now"),k=nkey(p),c=nowC[k],age=c?(Date.now()-c.t)/6e4:1e9,on=A?A.isOnline():navigator.onLine;
  if(age>20&&on&&!done)nowGet(p,k);const wait=nowL===k;
  if(!c||age>720){e.innerHTML=`<h2>${t.n_h}</h2><p class="sv">${wait?t.n_wait:t.n_none}</p>`;return}
  const d=c.d,h=d.w?d.w.h.filter(x=>+new Date(x[0])>Date.now()-36e5):[];let o="";
  if(h.length){const f=h[0],y=sky(f[4]),cols=[3,6,9,12].map(i=>h[i]).filter(Boolean),mx=h.slice(0,13).reduce((a,x)=>x[2]>a[2]?x:a);
    o+=`<div class="wx">${ic(y[1])}<b>${Math.round(f[1])||0}°</b><span>${y[0]}<br>${t.n_wind.replace("{x}",Math.round(f[2]))}</span></div><div class="hrs">${cols.map(x=>`<div><small>${hh(x[0])}</small>${ic(sky(x[4])[1])}<b>${Math.round(x[1])||0}°</b><small>${Math.round(x[2])} m/s</small></div>`).join("")}</div>`;
    if(mx[2]>=15)o+=`<p class="al ${mx[2]>=20?"bad":"warn"}">${(mx[2]>=20?t.n_storm:t.n_strong).replace("{x}",Math.round(mx[2])).replace("{h}",hh(mx[0]))}</p>`}
  if(d.r)o+=d.r.l.length?d.r.l.map(x=>`<div class="ln"><span>${(x.km<.5?t.n_road0:t.n_road).replace("{n}",x.nr||"").replace("{k}",dec(x.km))}${x.name?`<small></small>`:""}</span><b class="${BADR.includes(x.s)?"bad":["GREIDFAERT"].includes(x.s)?"good":"warn"}">${t.roads[x.s]||t.roads.OTHEKKT}${x.x&&t.rextra[x.x]?`<small>${t.rextra[x.x]}</small>`:""}</b></div>`).join(""):`<p class="sv">${t.n_noroad}</p>`;
  const a=h.length?aurora(h,d.kp,p):null;
  if(a)o+=`<div class="ln"><span>${t.n_aur}<small>${a.s?t.n_best.replace("{h}",hh(a.h)).replace("{c}",a.c).replace("{k}",dec(a.k)):t.n_clouds}</small></span><b class="${a.s>1?"good":""}">${t.n_ch[a.s]}</b></div>`;
  const u=new Date(c.t);
  e.innerHTML=`<h2>${t.n_h}</h2>${o}<div class="lks"><button data-url="https://umferdin.is/en">${t.n_l1}</button><button data-url="https://en.vedur.is/alerts">${t.n_l2}</button></div><p class="sv">${age>60?`<b>${t.n_old}</b> `:""}${t.n_src.replace("{d}",dmy(u.toLocaleDateString("sv"))+", "+u.toLocaleTimeString("pl",{hour:"2-digit",minute:"2-digit"}))}</p>`;
  if(d.r)e.querySelectorAll(".ln>span>small:empty").forEach((s,i)=>s.textContent=d.r.l.filter(x=>x.name)[i].name)}
/* "bylem dzis": vis["id|dzien"]={ok,t,c,s} */
let vis=mem.get("vis",{}),vdel=mem.get("vdel",[]),gps=null;
const today=()=>new Date().toLocaleDateString("sv"),ago=d=>Math.round((new Date(today()+"T12:00")-new Date(d+"T12:00"))/864e5);
const redraw=id=>{if(open===id){const y=$("#detail .body").scrollTop;detail(id);$("#detail .body").scrollTop=y}lists();sel?pick(sel):pins();sync()};
function visUi(p){const e=$("#vis"),k=p.id+"|"+today(),r=vis[k],C={empty:t.v_empty,few:t.v_few,many:t.v_many},temp=["wild","spring"].includes(p.type),u=vsum[p.id];
  const grp=(a,h,on,x="")=>`<div class="opts">${Object.keys(a).map(i=>`<button data-${h}="${i}" aria-pressed="${on===i}">${a[i]}${x}</button>`).join("")}</div>`;
  e.innerHTML=`<h2>${t.v_q}</h2><div class="two">${[[1,t.v_yes],[0,t.v_no]].map(x=>`<button data-o="${x[0]}" aria-pressed="${!!r&&r.ok===!!x[0]}">${ic(x[0]?"ok":"ban")}${x[1]}</button>`).join("")}</div>${r&&r.ok?(temp?`<p>${t.rp_t}</p>${grp(RT,"t",r.t," °C")}`:"")+`<p>${t.v_c}</p>${grp(C,"c",r.c)}`:""}<p class="sv">${r?`${(r.s?t.rp_sent:t.rp_wait).replace("{d}",dmy(today()))} <button id="vis-x">${t.rp_undo}</button>`:t.rp_info}</p>${u?`<div class="all"><b>${t.v_last}</b><ul>${u.map(x=>{const n=Math.max(0,ago(x.day));return `<li>${n<2?t.v_days[n]:t.v_ago.replace("{n}",n)}: ${[x.open_ok?t.v_yes.toLowerCase():t.v_no.toLowerCase(),x.temp?x.temp+" °C":"",x.crowd?C[x.crowd].toLowerCase():""].filter(Boolean).join(", ")}</li>`}).join("")}</ul></div>`:""}`;
  const put=x=>{vdel=vdel.filter(i=>i!==k);if(x)vis[k]=x;else{delete vis[k];vdel.push(k)}mem.set("vis",vis);mem.set("vdel",vdel);redraw(p.id)};
  e.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>put(b.dataset.o==="1"?{ok:true,t:r&&r.t||"",c:r&&r.c||""}:{ok:false,t:"",c:""}));
  e.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>put({ok:true,c:r.c,t:r.t===b.dataset.t?"":b.dataset.t}));
  e.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>put({ok:true,t:r.t,c:r.c===b.dataset.c?"":b.dataset.c}));
  if(r)$("#vis-x").onclick=()=>put(null)}
/* pomiar GPS przy zrodle: do 20 s, konczy przy 10 m, przyjmuje do 50 m */
function measure(p,done){if(gps)return;let best=null;const end=()=>{navigator.geolocation.clearWatch(w);clearTimeout(k);gps=null;
    if(!best)toast(t.noloc);else if(best.accuracy>50)toast(t.g_weak.replace("{m}",Math.round(best.accuracy)));else if(gap(p.o[0],p.o[1],best.latitude,best.longitude)>2)toast(t.g_far);
    else if(rep[p.id]&&rep[p.id].ok)return done([+best.latitude.toFixed(6),+best.longitude.toFixed(6),Math.max(1,Math.round(best.accuracy))]);if(open===p.id)repUi(p)};
  gps=p.id;const k=setTimeout(end,20000),w=navigator.geolocation.watchPosition(g=>{if(!best||g.coords.accuracy<best.accuracy)best=g.coords;if(best.accuracy<=10)end()},x=>{if(x.code===1)end()},{enableHighAccuracy:true,maximumAge:0,timeout:19000});repUi(p)}
const dmy=d=>d.split("-").reverse().join(".");
function repUi(p){const e=$("#rep"),r=rep[p.id],u=sum[p.id];
  e.innerHTML=`<h2>${r?t.rp_mine:t.rp_q}</h2><div class="two">${[[1,t.rp_yes],[0,t.rp_no]].map(x=>`<button data-r="${x[0]}" aria-pressed="${!!r&&r.ok===!!x[0]}">${ic(x[0]?"ok":"ban")}${x[1]}</button>`).join("")}</div>${r&&r.ok?`<p>${t.rp_t}</p><div class="opts">${Object.keys(RT).map(k=>`<button data-k="${k}" aria-pressed="${r.t===k}">${RT[k]} °C</button>`).join("")}</div>`:""}${r&&r.ok?`<button class="gps" id="gps"${gps?" disabled":""}>${gps===p.id?t.g_run:r.g?t.g_again:t.g_go}</button><p class="sv">${r.g?t.g_ok.replace("{m}",r.g[2]):t.g_info}</p>`:""}<p class="sv">${r?`${(r.s?t.rp_sent:t.rp_wait).replace("{d}",dmy(r.d))} <button id="rep-x">${t.rp_undo}</button>`:t.rp_info}</p>${u?`<p class="all"><b>${t.rp_all}</b><br>${t.rp_cnt.replace("{y}",u.yes).replace("{n}",u.no)}${u.temp?" "+t.rp_tmp.replace("{x}",u.temp):""} ${t.rp_last.replace("{d}",dmy(u.last))}</p>`:""}`;
  const put=x=>{if(x)rep[p.id]={...x,d:new Date().toLocaleDateString("sv")};else delete rep[p.id];del=del.filter(i=>i!==p.id);if(!x)del.push(p.id);mem.set("del",del);mem.set("rep",rep);fixPos();redraw(p.id)};
  e.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>put(b.dataset.r==="1"?{ok:true,t:r&&r.t||"",g:r&&r.g}:{ok:false,t:""}));
  e.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>put({ok:true,g:r.g,t:r.t===b.dataset.k?"":b.dataset.k}));
  if($("#gps"))$("#gps").onclick=()=>measure(p,g=>put({ok:true,t:rep[p.id].t,g}));
  if(r)$("#rep-x").onclick=()=>put(null)}
/* Zdjecie oferty z oficjalnego widzetu GYG. Znika, gdy miejsce ma wlasne zdjecie w photos/ */
function gyg(p){if(!p.tour||p.photo||isOff(p)||(A?!A.isOnline():!navigator.onLine))return "";
  const u="https://widget.getyourguide.com/default/activities.frame?widget=activities&partner_id=JIO7LWL&number_of_items=1&cmp=hotsprings_app&tour_ids="+p.tour+"&locale_code="+(lang==="pl"?"pl-PL":"en-US");
  return `<iframe class="gyg" title="GetYourGuide" src="${u}" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"></iframe>`}
const url=u=>A?A.openUrl(u):window.open(u);
/* zdjecia od uzytkownikow: photos.js */
const ph=window.PH=Photos({$,A,by,mem,ic,toast:m=>toast(m),net,gap,today,dmy,dev,rpc,KEY,esc:s=>esc(s),dkm:k=>dkm(k),t:()=>t,lang:()=>lang,show:id=>{if(open!==id)detail(id)},all:P,route:()=>!!rt,changed(){lists();sel?pick(sel):pins()},redraw(){if(!open||gps)return;const y=$("#detail .body").scrollTop;detail(open);$("#detail .body").scrollTop=y}});hasPic=ph.has;
let tm;function toast(m){const e=$("#toast");e.textContent=m;e.hidden=false;clearTimeout(tm);tm=setTimeout(()=>e.hidden=true,3500)}
/* polozenie */
function locate(quiet){navigator.geolocation.getCurrentPosition(g=>{me=[g.coords.latitude,g.coords.longitude];if(meM)meM.remove();meM=L.marker(me,{icon:L.divIcon({className:"me",iconSize:[18,18]}),interactive:false,zIndexOffset:9500}).addTo(map);
  const inside=me[0]>63&&me[0]<67&&me[1]>-25&&me[1]<-13;if(inside)map.setView(me,9);else if(!quiet)map.panTo(me);lists();if(sel)pick(sel);ph.nudge(me,g.coords.accuracy)},()=>quiet||toast(t.noloc),{enableHighAccuracy:true,timeout:15000,maximumAge:60000})}
$("#locate").onclick=()=>{if(rt&&me&&!rt.kef){rt.follow=true;map.setView(me,Math.max(14,map.getZoom()))}else locate(false)};
/* trasa na mapie: liczona w telefonie (route.js), dziala bez internetu */
const rtL=L.layerGroup().addTo(map),KEF=[63.9957,-22.6239],inIS=q=>q[0]>63&&q[0]<67&&q[1]>-25&&q[1]<-13,esc=s=>String(s).replace(/[&<>"]/g,c=>"&#"+c.charCodeAt(0)+";");
const dkm=k=>k<1?Math.max(10,Math.round(k*100)*10)+" m":(k<10?dec(k):Math.round(k))+" km",dh=h=>{let m=Math.max(1,Math.round(h*60));if(m>=60)m=Math.round(m/5)*5;return m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":"")};
function setMe(q){me=q;if(meM)meM.setLatLng(q);else meM=L.marker(q,{icon:L.divIcon({className:"me",iconSize:[18,18]}),interactive:false,zIndexOffset:9500}).addTo(map)}
function rtStart(p){rtStop();detail(null);show("map");rt={p,x4:mem.get("x4",false),t:0,follow:false};$("#maptop").hidden=true;pick(p.id);rtUi();if(A&&A.keepOn)A.keepOn(true);const my=rt;
  const go=(q,kef)=>{if(rt!==my||rt.a)return;rt.a=q;rt.kef=kef;rtCalc(true)};
  if(me&&inIS(me))go(me,false);
  rt.w=navigator.geolocation.watchPosition(g=>{if(rt!==my)return;const q=[g.coords.latitude,g.coords.longitude];if(!inIS(q))return go(KEF,true);setMe(q);if(!rt.a)go(q,false);else if(!rt.kef)rtMove(q,g.coords.accuracy)},()=>go(KEF,true),{enableHighAccuracy:true,maximumAge:5000,timeout:15000})}
function rtStop(){if(!rt)return;if(rt.w!=null)navigator.geolocation.clearWatch(rt.w);rt=null;rtL.clearLayers();$("#route").hidden=true;$("#maptop").hidden=false;pins();$("#mbtn").style.bottom="";if(A&&A.keepOn)A.keepOn(false)}
function rtCalc(fit){const my=rt,b=[my.p.lat,my.p.lon];my.t=Date.now();my.busy=true;rtUi();
  setTimeout(()=>Router.solve(my.a,b,{rough:my.x4}).then(async r=>{if(r&&!my.x4&&r.foot>2){const q=await Router.solve(my.a,b,{rough:true});my.hint=q&&q.foot<r.foot*.6?q.foot:null}else my.hint=null;
    if(rt!==my)return;my.busy=false;my.r=r;my.left=null;rtDraw(fit)}).catch(()=>{if(rt===my){my.busy=false;my.r=null;rtUi()}}),30)}
function rtDraw(fit){rtL.clearLayers();const r=rt.r;rtUi();if(!r)return;const ln=(p,o)=>L.polyline(p,{pane:"route",interactive:false,lineCap:"round",lineJoin:"round",...o}).addTo(rtL);
  r.legs.forEach(l=>{if(l.k==="car"||l.k==="foot")ln(l.p,{color:dark()?"#0a1a2c":"#fff",weight:9,opacity:.9})});
  const C=dark()?["#ffc46b","#ff8f82","#eaf3f6"]:["#1a5fd0","#a8431d","#17262b"];r.legs.forEach(l=>ln(l.p,l.k==="car"?{color:C[0],weight:5.500}:l.k==="foot"?{color:C[1],weight:4.500,dashArray:"1 9"}:l.k==="ferry"?{color:C[0],weight:3.500,dashArray:"9 9"}:{color:C[2],weight:3,dashArray:"2 8"}));
  if(fit)map.fitBounds(L.latLngBounds(r.legs.flatMap(l=>l.p)),{paddingTopLeft:[36,56],paddingBottomRight:[36,$("#route").offsetHeight+36],maxZoom:15})}
/* ile zostalo: rzut polozenia na trase; po zjechaniu ponad 300 m liczy od nowa */
function rtMove(q,acc){if(rt.follow)map.panTo(q);const r=rt.r;if(!r||rt.busy)return;let best=null;
  r.legs.forEach((l,i)=>{let al=0;for(let j=1;j<l.p.length;j++){const a=l.p[j-1],b=l.p[j],k=Math.cos(a[0]*Math.PI/180),dy=(b[0]-a[0])*111.3,dx=(b[1]-a[1])*111.3*k,y=(q[0]-a[0])*111.3,x=(q[1]-a[1])*111.3*k,u=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(x-u*dx,y-u*dy),s=Math.hypot(dx,dy);if(!best||d<best.d)best={d,i,f:al+u*s};al+=s}});
  if(best.d>.3&&acc<80&&Date.now()-rt.t>20000&&(r.legs[best.i].k!=="off"||best.d>1)){rt.a=q;return rtCalc(false)}
  const L0={car:0,carH:0,foot:0,footH:0};r.legs.forEach((l,i)=>{if(i<best.i)return;const s=i===best.i?Math.max(0,1-best.f/(l.km||1)):1,c=l.k==="car"||l.k==="ferry";if(l.k!=="ferry")L0[c?"car":"foot"]+=l.km*s;L0[c?"carH":"footH"]+=l.h*s});L0.here=L0.car+L0.foot<.06;rt.left=L0;rtUi()}
function rtUi(){const e=$("#route"),r=rt.r,p=rt.p,v=rt.left||r;e.hidden=false;let b="";
  if(rt.busy||!rt.a)b=`<p class="sv">${rt.a?t.r_calc:t.r_gps}</p>`;else if(!r)b=`<p>${t.r_none}</p>`;
  else{const w=[];if(rt.kef)w.push(t.r_kef);if(r.rough>.05)w.push(t.r_rough.replace("{x}",dkm(r.rough)));if(r.ferry)w.push(t.r_ferry);if(r.ford)w.push(t.r_ford);if(r.off>.15)w.push(t.r_off.replace("{x}",dkm(r.off)));if(isNew(p)&&!p.fx)w.push(t.r_apx);
    b=(v.here?`<div class="big2">${t.r_here}</div>`:`<div class="big2">${v.car>.05?dkm(v.car)+" · "+dh(v.carH):dkm(v.foot)+" · "+dh(v.footH)}</div>${v.car>.05&&v.foot>.05?`<p>${t.r_foot.replace("{x}",dkm(v.foot)).replace("{h}",dh(v.footH))}</p>`:v.car>.05?"":`<p>${t.r_walk}</p>`}`)+(r.refs.length&&v.car>1?`<p class="sv">${t.r_via} ${r.refs.slice(0,8).map(esc).join(", ")}</p>`:"")+(w.length?`<ul>${w.map(x=>`<li>${x}</li>`).join("")}</ul>`:"")+(rt.hint!=null?`<p class="hint">${t.r_hint.replace("{x}",dkm(rt.hint))}</p>`:"")}
  e.innerHTML=`<div class="rh"><strong>${p.name}</strong><button id="rt-x" aria-label="${t.r_stop}">${ic("ban")}</button></div>${b}<div class="rf"><button id="rt-4" aria-pressed="${rt.x4}">${t.r_4x4}</button><small>${t.r_note}</small></div>`;
  $("#rt-x").onclick=()=>{const id=rt.p.id;rtStop();pick(id)};$("#rt-4").onclick=()=>{rt.x4=!rt.x4;mem.set("x4",rt.x4);if(rt.a)rtCalc(true);else rtUi()};$("#mbtn").style.bottom=e.offsetHeight+28+"px"}
map.on("dragstart",()=>{if(rt)rt.follow=false});
/* mapa offline w "O aplikacji" */
let mapI=null;const mb=n=>Math.round(n/1e6)+" MB";
function mapUi(){const e=$("#omap");if(!e)return;if(!A||!A.mapHave){e.innerHTML="";return}const p=A.mapProgress(),nw=mapHas&&mapI&&mapI.d>mapHas;
  e.innerHTML=`<h2>${t.m_h}</h2><p>${mapHas?t.m_have:t.m_info}</p>${p>=0?`<div class="mbar"><i style="width:${p}%"></i></div><p>${t.m_load.replace("{p}",p)}</p><button class="btn" id="m-stop">${t.m_stop}</button>`:
    (!mapHas||nw?`<button class="btn pri" id="m-get">${(nw?t.m_upd:t.m_get).replace("{s}",mb(mapI?mapI.s:33e6))}</button>`:"")+(mapHas?`<button class="btn" id="m-del">${t.m_del}</button>`:"")}`;
  if($("#m-stop"))$("#m-stop").onclick=()=>A.mapStop();if($("#m-get"))$("#m-get").onclick=()=>net()?A.mapDownload():toast(t.nonet);
  if($("#m-del"))$("#m-del").onclick=ev=>{const b=ev.currentTarget;if(b.dataset.sure)A.mapDelete();else{b.dataset.sure=1;b.textContent=t.m_sure}}}
window.onMap=(ev,v)=>{if(ev==="info"){const x=v.split("|");mapI={d:x[0],s:+x[1]}}else if(ev==="load"){const i=$("#omap .mbar i");if(i&&+v){i.style.width=v+"%";$("#omap .mbar+p").textContent=t.m_load.replace("{p}",v);return}}
  else{const h=A.mapHave();if(ev==="done"||ev==="gone"){if(offL&&map.hasLayer(offL))offL.remove();offL=null}mapHas=h;mapMode();if(ev!=="gone"&&ev!=="stop")toast(t["m_"+ev])}mapUi()};
/* wyglad: jasny, ciemny albo taki jak w telefonie */
function look(){const d=dark();document.documentElement.dataset.theme=d?"dark":"light";if(A&&A.theme)A.theme(d);
  base.setStyle({color:d?"#4d6d80":"#8fa79f",weight:1,fillColor:d?"#24394b":"#f1f3ec",fillOpacity:1});$("#thm").innerHTML=ic(d?"sun":"moon");$("#thm").setAttribute("aria-label",d?t.l_tolight:t.l_todark);
  document.querySelectorAll("#theme button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.th===theme));mapMode();if(rt&&rt.r&&!rt.busy)rtDraw(false)}
const setLook=v=>{theme=v;mem.set("theme",v);look()};$("#thm").onclick=()=>setLook(dark()?"light":"dark");window.onSys=()=>{if(theme==="auto")look()};matchMedia("(prefers-color-scheme:dark)").addEventListener("change",window.onSys);
$("#sm").onclick=()=>{show("list");$("#q").focus()};
/* widoki */
function show(v){view=v;$("#toast").hidden=true;["map","list","saved","about"].forEach(x=>$("#v-"+x).hidden=x!==v);document.querySelectorAll("#nav button").forEach(b=>b.dataset.v===v?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));if(v==="map"&&ready){nearUi();map.invalidateSize({pan:false})}if(v==="about"&&A&&A.mapHave&&!mapI)A.mapCheck()}
const names=()=>[...KINDS,...CONDS].filter(x=>flt.has(x)).map(x=>t[x]).join(", ");
function chips(){const n=flt.size;document.querySelectorAll(".fb").forEach(b=>{b.innerHTML=`${ic("sliders")}<span>${t.fl_h}</span>${n?`<i>${n}</i>`:""}`;b.classList.toggle("on",!!n);b.setAttribute("aria-label",n?`${t.fl_h}: ${names()}`:t.fl_h)});
  document.querySelectorAll(".fs").forEach(e=>{e.hidden=!n;e.innerHTML=n?`<button data-flt="1"><b>${P.filter(p=>match(p)).length}</b> · ${names()}</button><button data-flx="1" aria-label="${t.fl_clr}">${ic("ban")}</button>`:""})}
/* wysuwana lista filtrow */
function fltOpen(){const e=$("#fsh"),y=e.querySelector(".fbd"),top=y?y.scrollTop:0,cnt=x=>{const s=new Set(flt);(KINDS.includes(x)?KINDS:[]).forEach(k=>s.delete(k));s.add(x);return P.filter(p=>match(p,s)).length},n=P.filter(p=>match(p)).length;
  const o=x=>`<button class="fo" role="checkbox" data-f="${x}" aria-checked="${flt.has(x)}"><i>${ic("ok")}</i><span>${t[x]}</span><small>${cnt(x)}</small></button>`,was=e.hidden;
  e.innerHTML=`<div class="shade" data-flc="1"></div><div class="fp${was?" in":""}" role="dialog" aria-label="${t.fl_h}"><div class="ovh"><strong>${t.fl_h}</strong><button data-flc="1" aria-label="${t.close}">${ic("ban")}</button></div><div class="fbd"><h2>${t.fl_k}</h2>${KINDS.map(o).join("")}<h2>${t.fl_c}</h2>${CONDS.map(o).join("")}</div><div class="act"><button class="btn" data-flx="1"${flt.size?"":" disabled"}>${t.fl_clr}</button><button class="btn pri" data-flc="1">${t.fl_go.replace("{n}",n)}</button></div></div>`;
  e.hidden=false;e.querySelector(".fbd").scrollTop=top}
const fltClose=()=>{const e=$("#fsh");if(e.hidden)return false;e.hidden=true;e.innerHTML="";return true};
function fltSet(){chips();lists();if(sel&&!match(by[sel]))pick(null);else{nearUi();pins()}$("#v-list").scrollTop=0;if(!$("#fsh").hidden)fltOpen()}
function render(){t=T[lang];document.documentElement.lang=lang;$("#nav").innerHTML=["map","list","saved","about"].map(v=>`<button data-v="${v}">${ic(v)}<span>${t[v]}</span></button>`).join("");
  $("#t-list").textContent=t.h_list;$("#t-saved").textContent=t.saved;$("#q").placeholder=t.search;$("#sm span").textContent=t.search;$("#q").setAttribute("aria-label",t.search);$("#locate").setAttribute("aria-label",t.locate);
  $("#v-about").innerHTML=t.aboutHtml(A?A.version():"dev");mapUi();$("#v-about").querySelectorAll(".lnk").forEach(b=>b.insertAdjacentHTML("beforeend",ic("go")));
  if(A&&A.updatesOn()){$("#v-about").insertAdjacentHTML("beforeend",`<button class="btn" id="chk" style="width:100%">${t.u_check}</button>`);$("#chk").onclick=()=>A.checkUpdate()}upd();
  if(rt)rtUi();$("#lang").innerHTML=[["pl","Polski"],["en","English"]].map(l=>`<button data-l="${l[0]}" aria-pressed="${l[0]===lang}">${l[1]}</button>`).join("");$("#theme").innerHTML=["light","dark","auto"].map(v=>`<button data-th="${v}">${t["l_"+v]}</button>`).join("");chips();lists();show(view);if(sel)pick(sel);look();ph.admUi()}
document.addEventListener("click",e=>{const b=e.target.closest("button,.shade");if(!b)return;const d=b.dataset;
  if(d.v)show(d.v);else if(d.f){flt.has(d.f)?flt.delete(d.f):flt.add(d.f);fltSet();const f=$(`#fsh [data-f=${d.f}]`);if(f)f.focus()}else if(d.flt)fltOpen();else if(d.flx){flt.clear();fltSet()}else if(d.flc)fltClose();else if(d.id)detail(d.id);else if(d.th)setLook(d.th);else if(d.l){lang=d.l;mem.set("lang",lang);render()}else if(d.url)url(d.url)});
$("#q").oninput=lists;
/* aktualizacje (tylko poza Google Play) */
let up=null,busy="",pct=0;
function upd(){const e=$("#upd");e.hidden=!up;if(!up)return;e.classList.toggle("busy",!!busy);e.classList.toggle("inst",busy==="inst");$("#upd-bar").style.width=pct+"%";e.querySelector("span").textContent=busy==="load"?t.u_load.replace("{p}",pct):busy==="inst"?t.u_inst:t.u_new.replace("{v}",up);$("#upd-go").textContent=t.u_go;$("#upd-x").innerHTML=ic("ban");$("#upd-x").setAttribute("aria-label",t.u_later)}
$("#upd-go").onclick=()=>{busy="load";pct=0;upd();A.installUpdate()};$("#upd-x").onclick=()=>{up=null;upd()};
window.onUpdate=(ev,v)=>{if(ev==="new"){if(!busy)up=v}else if(ev==="load"||ev==="inst"){busy=ev;pct=ev==="inst"?100:+v}else{busy="";if(ev!=="idle")toast(t["u_"+ev])}upd()};
window.onBack=()=>{if(ph.close()||fltClose())return true;if(open){detail(null);return true}if(rt&&view==="map"){const id=rt.p.id;rtStop();pick(id);return true}if(sel&&view==="map"){pick(null);return true}if(view!=="map"){show("map");return true}return false};
/* po powrocie do apki sprawdza, czy uzytkownik jest teraz przy zrodle bez zdjecia; o zgode na polozenie nie pyta */
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!rt&&A&&A.hasLocation())navigator.geolocation.getCurrentPosition(g=>{if(!rt)ph.nudge([g.coords.latitude,g.coords.longitude],g.coords.accuracy)},()=>{},{enableHighAccuracy:true,timeout:15000,maximumAge:60000})});
render();ready=true;nearUi();map.fitBounds([[63.3,-24.4],[66.5,-13.6]],{paddingTopLeft:[0,90],animate:false});pins();mapMode();if(A&&A.hasLocation())locate(true);sync();ph.start();window.addEventListener("online",sync);document.addEventListener("visibilitychange",()=>document.hidden||sync());
})();
