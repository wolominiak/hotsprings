/* Zdjecia od uzytkownikow. Kazde czeka na akceptacje na telefonie wlasciciela.
   Serwer: supabase/functions/hotsprings-photo, natywnie: Shots.java i PhotoJob.java
   q[id]={p,m,s}: wlasne zdjecia, s = q (do wyslania), wait (u nas do sprawdzenia), no (odrzucone).
   Po akceptacji zdjecie jest juz na wspolnej liscie pub[miejsce]=[{id}] */
window.Photos=c=>{"use strict";
const {$,A,by,mem,ic,esc,toast,net,gap,today,dmy,dkm,dev,rpc,KEY}=c,HOST="https://lnekyylbzndlflgqpeyc.supabase.co";
let pub=mem.get("pho",{}),q=mem.get("phq",{}),hide=mem.get("phHide",[]),blk=mem.get("phBlk",[]),mine=mem.get("phm",[]),adm=mem.get("adm",false),busy=false,again=false,admN=0,admLast="",shot=null;
const bad=new Set(),seen=new Set(),save=()=>mem.set("phq",q),t=()=>c.t(),drop=id=>{if(A&&A.shotDelete)A.shotDelete(id)};
const list=id=>(pub[id]||[]).filter(x=>!hide.includes(x.id)&&!blk.includes(x.a)&&!bad.has(x.id)),src=id=>HOST+"/storage/v1/object/public/hotsprings-photos/"+id+".jpg";
const api=async(b,meta)=>{const k=new AbortController(),w=setTimeout(()=>k.abort(),meta?90000:20000);
  try{const r=await fetch(HOST+"/functions/v1/hotsprings-photo",{method:"POST",headers:meta?{apikey:KEY,"Content-Type":"image/jpeg","x-meta":JSON.stringify(meta).replace(/[\u007f-\uffff]/g,x=>"\\u"+x.charCodeAt(0).toString(16).padStart(4,"0"))}:{apikey:KEY,"Content-Type":"application/json"},body:meta?b:JSON.stringify({...b,device:dev()}),signal:k.signal,referrerPolicy:"no-referrer"});
    if(!r.ok)throw r.status;return await r.json()}finally{clearTimeout(w)}};

async function send(){let ch=false;
  for(const [id,x] of Object.entries(q)){if(x.s!=="q")continue;let r;
    try{const f=await fetch("/shot?id="+id);if(!f.ok)throw 400;r=await api(await f.blob(),{id,device:dev(),place:x.p,...x.m})}
    catch(e){if([400,409,413].includes(e)){delete q[id];drop(id);save();ch=true;toast(t().ph_err);continue}if(e===429){toast(t().ph_limit);break}throw e}
    if(!q[id]){api({a:"del",id}).catch(()=>{});continue}
    if(r.status==="ok"){adm=true;delete q[id];drop(id);toast(t().ph_live)}
    else{mine.push(id);mem.set("phm",mine);q[id].s=r.status;delete q[id].m;toast(t().ph_sent)}save();ch=true}
  return ch}
async function status(){if(!Object.values(q).some(x=>x.s==="wait"))return false;let ch=false;const l=Object.fromEntries((await api({a:"mine"})).map(x=>[x.id,x.status]));
  for(const id of Object.keys(q))if(q[id].s==="wait"&&l[id]!=="wait"){ch=true;drop(id);if(l[id]==="no")q[id].s="no";else{delete q[id];if(l[id]==="ok")toast(t().ph_acc)}}save();return ch}
async function fresh(){const n={};(await rpc("hotsprings_photos_ok",{})).forEach(x=>{if(by[x.place])(n[x.place]=n[x.place]||[]).push({id:x.id,...(x.author?{a:x.author}:{}),...(x.credit?{c:x.credit}:{}),...(x.credit&&x.link?{l:x.link}:{}),...(x.first?{f:x.day}:{})})});const was=mem.get("pho",null),same=JSON.stringify(n)===JSON.stringify(pub);pub=n;mem.set("pho",n);if(!same)c.changed();if(last&&(!same||was===null))nudge(...last);return!same}
async function sync(){if(busy){again=true;return}if(!net())return;busy=true;let ch=false;
  for(const f of [send,status,fresh])try{if(await f())ch=true}catch{}
  try{if(adm||mem.get("dev",null)&&mem.get("admC","")!==today())await check()}catch{}
  busy=false;if(ch)c.redraw();if(again){again=false;sync()}}

/* podpis: nazwa i link sa dobrowolne. Link: @nick to Instagram, reszta to adres strony */
function site(v){v=v.trim();if(!v)return"";if(/^@?[\w.]{1,30}$/.test(v)&&(v[0]==="@"||!v.includes(".")))return"https://www.instagram.com/"+v.replace("@","")+"/";
  try{const u=new URL(/^https?:\/\//i.test(v)?v:"https://"+v);u.protocol="https:";u.hash="";return/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(u.hostname)&&!u.username&&!u.port&&u.href.length<=150?u.href:null}catch{return null}}
function lname(l){try{const u=new URL(l),h=u.hostname.replace(/^(www|m)\./,""),n=decodeURIComponent(u.pathname.split("/")[1]||"");return h==="instagram.com"&&n?"Instagram: @"+n:h==="tiktok.com"&&n?"TikTok: "+n:h==="facebook.com"?"Facebook":h==="youtube.com"||h==="youtu.be"?"YouTube":h}catch{return""}}
const by1=(x,cl)=>x.c?x.l?`<button class="${cl}" data-url="${esc(x.l)}">${t().ph_by} <b>${esc(x.c)}</b> · <u>${esc(lname(x.l))}</u></button>`:`<span class="${cl}">${t().ph_by} <b>${esc(x.c)}</b></span>`:"";
/* pierwsze potwierdzenie zrodla "do sprawdzenia": zostaje na karcie, jesli autor sie podpisal */
function who(p){const x=p.status==="check"&&list(p.id).find(i=>i.f&&i.c);if(!x)return"";const d=x.f.split("-"),w=`${t().ph_who} <b>${esc(x.c)}</b>, ${t().months[d[1]-1]} ${d[0]}`;return x.l?`<button class="whob" data-url="${esc(x.l)}">${ic("ok")}<span>${w} · <u>${esc(lname(x.l))}</u></span></button>`:`<p class="whob">${ic("ok")}<span>${w}</span></p>`}
/* karta: pasek zdjec i dodawanie */
function ui(p){const e=$("#pho"),l=list(p.id),own=Object.entries(q).filter(x=>x[1].p===p.id),can=!!(A&&A.shotPick),T=t(),S={q:T.ph_q,wait:T.ph_w,no:T.ph_no};
  e.hidden=!l.length&&!own.length&&!can;if(e.hidden)return;
  e.innerHTML=`<h2>${T.ph_h}</h2>${l.length||own.length?`<div class="phs">${own.map(([id,x])=>`<button class="ph" data-own="${id}">${x.s==="no"?"":`<img src="/shot?id=${id}" alt="">`}<span>${S[x.s]}</span></button>`).join("")}${l.map((x,i)=>`<button class="ph" data-ph="${x.id}" aria-label="${T.ph_alt.replace("{n}",i+1).replace("{p}",p.name)}"><img src="${src(x.id)}" alt="" loading="lazy"></button>`).join("")}</div>`:""}${can?`<div class="two"><button data-pick="1">${ic("cam")}${T.ph_cam}</button><button data-pick="0">${ic("pic")}${T.ph_gal}</button></div><p class="sv">${l.length||own.length?T.ph_info:p.status==="check"?T.ph_first2:T.ph_first}</p>`:""}`;
  e.querySelectorAll("img").forEach(i=>i.onerror=()=>i.remove());
  e.querySelectorAll("[data-ph]").forEach(b=>b.onclick=()=>view(p.id,b.dataset.ph));
  e.querySelectorAll("[data-own]").forEach(b=>b.onclick=()=>own1(b.dataset.own));
  e.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{mem.set("shotp",p.id);A.shotPick(b.dataset.pick==="1")})}

/* pelny ekran */
function open(h,title){const e=$("#ov");e.innerHTML=`<div class="ovh"><strong>${title}</strong><button id="ov-x" aria-label="${t().close}">${ic("ban")}</button></div>${h}`;e.hidden=false;$("#ov-x").onclick=close}
function close(){const e=$("#ov");if(e.hidden)return false;if(shot){drop(shot);shot=null}e.hidden=true;e.innerHTML="";return true}
/* wrocilo zdjecie z aparatu albo galerii */
function got(){const w=A&&A.shotTake?A.shotTake():"";if(!w)return;let m;try{m=JSON.parse(w)}catch{return}const p=by[mem.get("shotp","")],T=t();
  if(m.err)return toast(m.small?T.ph_small:T.ph_bad);if(!m.id)return;if(!p)return drop(m.id);
  close();c.show(p.id);shot=m.id;let g={};const put=(a,b)=>{const km=Math.round(gap(p.lat,p.lon,a,b)*100)/100;g=km<=2?{km,lat:+(+a).toFixed(6),lon:+(+b).toFixed(6)}:{km}};
  /* o zgode na polozenie nie pytamy: bierzemy je tylko, gdy apka juz ja ma */
  if(m.lat!=null)put(m.lat,m.lon);else if(m.cam&&A.hasLocation())navigator.geolocation.getCurrentPosition(z=>{put(z.coords.latitude,z.coords.longitude);const x=q[m.id];if(x&&x.s==="q"){Object.assign(x.m,g);save()}},()=>{},{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
  const sg=mem.get("sign",{on:false,n:"",l:""});
  open(`<div class="ovb"><img class="big" src="/shot?id=${m.id}" alt="">
    <button class="tg" id="sg" role="switch" aria-checked="${!!sg.on}"><span>${T.sg_on}<small>${T.sg_info}</small></span><i></i></button>
    <div id="sg-f"${sg.on?"":" hidden"}><label for="sg-n">${T.sg_name}</label><input id="sg-n" maxlength="40" autocomplete="off" value="${esc(sg.n||"")}"><label for="sg-l">${T.sg_link}</label><input id="sg-l" maxlength="150" inputmode="url" autocapitalize="none" autocomplete="off" placeholder="${T.sg_ph}" value="${esc(sg.l||"")}"><p class="sv" id="sg-e"></p></div>
    <p>${T.ph_rule} <button class="mp" data-url="https://github.com/wolominiak/hotsprings/blob/main/RULES.md">${T.ph_rules}</button></p></div><div class="act"><button class="btn" id="ph-no">${T.ph_cancel}</button><button class="btn pri" id="ph-go">${T.ph_send}</button></div>`,p.name);
  const chk=()=>{sg.n=$("#sg-n").value.replace(/\s+/g," ").trim();sg.l=$("#sg-l").value.trim();const u=site(sg.l),e=$("#sg-e");e.classList.remove("bad");e.textContent=u?T.sg_go.replace("{x}",lname(u)):"";return u};
  if(sg.on)chk();$("#sg-n").oninput=$("#sg-l").oninput=chk;
  $("#sg").onclick=()=>{sg.on=!sg.on;$("#sg").setAttribute("aria-checked",sg.on);$("#sg-f").hidden=!sg.on;if(sg.on)$("#sg-n").focus()};
  $("#ph-no").onclick=close;$("#ph-go").onclick=()=>{const u=chk();if(sg.on&&(!sg.n||u===null)){const e=$("#sg-e");e.textContent=sg.n?T.sg_badl:T.sg_non;e.classList.add("bad");$(sg.n?"#sg-l":"#sg-n").focus();return}mem.set("sign",sg);
    q[m.id]={p:p.id,s:"q",m:{...(sg.on?{credit:sg.n,...(u?{link:u}:{})}:{}),cam:!!m.cam,taken:m.taken||(m.cam?today():null),...g}};save();shot=null;close();c.redraw();if(!net())toast(T.ph_later);sync()}}
function own1(id){const x=q[id],T=t();if(!x)return;
  open(`<div class="ovb">${x.s==="no"?"":`<img class="big" src="/shot?id=${id}" alt="">`}<p>${{q:T.ph_qd,wait:T.ph_wd,no:T.ph_nod}[x.s]}</p></div><div class="act"><button class="btn" id="ph-del">${x.s==="no"?T.ph_hide:T.ph_del}</button></div>`,by[x.p].name);const i=$("#ov img");if(i)i.onerror=()=>i.remove();
  $("#ph-del").onclick=async()=>{if(x.s==="wait"){if(!net())return toast(T.nonet);try{await api({a:"del",id})}catch{return toast(T.ph_fail)}}delete q[id];save();drop(id);close();c.redraw()}}
function view(pid,first){const l=list(pid),T=t(),my=id=>adm||mine.includes(id);if(!l.length)return;
  open(`<div class="vw">${l.map(x=>`<figure><img src="${src(x.id)}" alt="">${by1(x,"cr")}${mine.includes(x.id)&&x.c?`<button data-un="${x.id}">${T.sg_del}</button>`:""}<button data-fl="${x.id}">${my(x.id)?T.ph_del:T.ph_flag}</button>${!my(x.id)&&x.a?`<button data-bl="${x.a}">${T.ph_block}</button>`:""}</figure>`).join("")}</div>`,by[pid].name);
  const v=$("#ov .vw");v.scrollLeft=l.findIndex(x=>x.id===first)*v.clientWidth;
  v.querySelectorAll("[data-un]").forEach(b=>b.onclick=async()=>{if(!net())return toast(T.nonet);b.disabled=true;try{await api({a:"unsign",id:b.dataset.un});Object.values(pub).flat().forEach(x=>{if(x.id===b.dataset.un){delete x.c;delete x.l}});mem.set("pho",pub);close();c.redraw();toast(T.sg_gone)}catch{b.disabled=false;toast(T.ph_fail)}});
  v.querySelectorAll("[data-bl]").forEach(b=>b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent=T.ph_blsure;return}blk.push(b.dataset.bl);mem.set("phBlk",blk);close();c.redraw();c.changed();toast(T.ph_bld)});
  v.querySelectorAll("[data-fl]").forEach(b=>b.onclick=async()=>{const id=b.dataset.fl;if(!b.dataset.sure){b.dataset.sure=1;b.textContent=my(id)?T.m_sure:T.ph_flsure;return}if(!net())return toast(T.nonet);b.disabled=true;
    try{await api(adm?{a:"set",id,ok:false}:my(id)?{a:"del",id}:{a:"flag",id});hide.push(id);mem.set("phHide",hide);toast(my(id)?T.ph_gone:T.ph_flagged);close();c.redraw()}catch{b.disabled=false;toast(T.ph_fail)}})}

/* tylko telefon wlasciciela: licznik, powiadomienia i lista do akceptacji */
async function check(){const r=await api({a:"n"}),was=adm;adm=!!r.admin;mem.set("adm",adm);mem.set("admC",today());admN=r.n||0;admLast=r.last||"";if(A&&A.admin&&(adm||was))A.admin(adm?dev():"",c.lang()==="pl");admUi()}
function admUi(){const e=$("#adm"),b=document.querySelector("#nav [data-v=about]"),o=b&&b.querySelector(".bdg");if(o)o.remove();if(b&&adm&&admN)b.insertAdjacentHTML("beforeend",`<i class="bdg">${admN}</i>`);
  const u=$("#blk");if(u){u.hidden=!blk.length;u.innerHTML=blk.length?`<button class="btn" id="blk-go">${t().ph_unbl}: ${blk.length}</button>`:"";if(blk.length)$("#blk-go").onclick=()=>{blk=[];mem.set("phBlk",blk);c.changed();admUi();toast(t().ph_unbld)}}
  if(!e)return;e.hidden=!adm;e.innerHTML=adm?`<button class="btn${admN?" pri":""}" id="adm-go">${t().ad_h}: ${admN}</button>`:"";if(adm)$("#adm-go").onclick=review}
async function review(){const T=t();open(`<div class="ovb" id="adl"><p>${T.n_wait}</p></div>`,T.ad_h);let l;const e=$("#adl");
  try{await check();if(!adm)return close();l=(await api({a:"list"})).l;if(A&&A.adminSeen&&admLast)A.adminSeen(admLast)}catch{e.innerHTML=`<p>${T.ph_fail}</p>`;return}
  const none=()=>{if(!e.querySelector(".ad"))e.innerHTML=`<p>${T.ad_none}</p>`};
  e.innerHTML=l.map(x=>{const p=by[x.place];return `<article class="ad" data-a="${x.id}"><img src="${esc(x.url)}" alt=""><button class="nm">${p?p.name:esc(x.place)}</button>${x.flags?`<p class="why bad">${T.ad_flag.replace("{n}",x.flags)}</p>`:""}<p>${x.km==null?T.ad_nogps:(x.km>2?T.ad_far:T.ad_km).replace("{k}",dkm(x.km))}${x.lat!=null?` <button class="mp" data-url="https://www.google.com/maps/search/?api=1&query=${+x.lat},${+x.lon}">${T.ad_map}</button>`:""}</p><p class="sv">${[x.cam?T.ad_cam:T.ad_gal,x.taken?T.ad_taken.replace("{d}",dmy(x.taken)):"",T.ad_sent.replace("{d}",dmy(x.created_at.slice(0,10)))].filter(Boolean).join(" · ")}</p>${x.credit?`<button class="tg" data-sg role="switch" aria-checked="true"><span>${T.ad_sign.replace("{x}",esc(x.credit))}</span><i></i></button>${x.link?`<button class="mp" data-url="${esc(x.link)}">${esc(x.link)}</button>`:""}`:""}<div class="two"><button data-d="0">${x.flags?T.ph_del:T.ad_no}</button><button class="y" data-d="1">${x.flags?T.ad_keep:T.ad_yes}</button></div></article>`}).join("");none();
  e.querySelectorAll(".nm").forEach(b=>b.onclick=()=>{const x=l.find(i=>i.id===b.closest(".ad").dataset.a);if(by[x.place]){close();c.show(x.place)}});
  e.querySelectorAll("[data-sg]").forEach(b=>b.onclick=()=>b.setAttribute("aria-checked",b.getAttribute("aria-checked")!=="true"));
  e.querySelectorAll("[data-d]").forEach(b=>b.onclick=async()=>{const a=b.closest(".ad"),ok=b.dataset.d==="1",all=a.querySelectorAll(".two button");if(!ok&&!b.dataset.sure){b.dataset.sure=1;b.textContent=T.m_sure;return}all.forEach(z=>z.disabled=true);
    try{const s=a.querySelector("[data-sg]");await api({a:"set",id:a.dataset.a,ok,bare:!!s&&s.getAttribute("aria-checked")!=="true"});a.remove();admN=Math.max(0,admN-1);admUi();none();sync()}catch{all.forEach(z=>z.disabled=false);toast(T.ph_fail)}})}
/* prosba przy zrodle bez zdjecia: raz na miejsce, tylko gdy apka juz zna polozenie. W basenach nie prosimy, bo tam sa ludzie i zakazy zdjec */
let last=null;function nudge(me,acc){last=[me,acc];if(net()&&mem.get("pho",null)===null)return;/* lista zdjec jeszcze sie wczytuje */const e=$("#nudge");if(!A||!A.shotPick||acc>150||!$("#ov").hidden||c.route())return;const nd=mem.get("nudged",[]);let b=null,d=1;
  c.all.forEach(p=>{if(p.type==="pool"||p.status==="closed"||nd.includes(p.id)||list(p.id).length||Object.values(q).some(x=>x.p===p.id))return;const k=gap(me[0],me[1],p.lat,p.lon);if(k<=(p.status==="check"&&!p.fx?.7:p.exact||p.fx?.25:.4)&&k<d){d=k;b=p}});
  e.hidden=!b;if(!b)return;const T=t();e.innerHTML=`<p><b>${T.nd_h.replace("{x}",b.name)}</b><br>${b.status==="check"?T.nd_new:T.nd_t}</p><div class="two"><button id="nd-x">${T.nd_no}</button><button class="y" id="nd-go">${ic("cam")}${T.ph_cam}</button></div>`;
  const done=()=>{nd.push(b.id);mem.set("nudged",nd);e.hidden=true;last=null};$("#nd-x").onclick=done;$("#nd-go").onclick=()=>{done();c.show(b.id);mem.set("shotp",b.id);A.shotPick(true)}}
window.onShot=got;window.onAdmin=()=>{if(A&&A.adminOpen&&A.adminOpen()&&adm)review()};
window.addEventListener("online",()=>{bad.clear();sync()});document.addEventListener("visibilitychange",()=>document.hidden||sync());
return{sync,ui,close,admUi,view,who,nudge,has:id=>list(id).length>0,credit:x=>by1(x,"cr"),first:id=>{const x=list(id)[0];return x&&(net()||seen.has(x.id))?{...x,src:src(x.id)}:null},
  hero(i,id,x){i.onclick=()=>view(id,x.id);i.onload=()=>seen.add(x.id);i.onerror=()=>{bad.add(x.id);c.redraw()}},start(){sync();got();window.onAdmin()}}};
