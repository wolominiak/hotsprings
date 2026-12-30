/* Warstwa mapy offline (PMTiles, dane OpenStreetMap). Biblioteki laduja sie dopiero, gdy sa potrzebne. */
function offlineLayer(dark){
  const D=c=>dark?({'#f1ede4':'#24394b','#ffffff':'#3d566a','#dddde2':'#33485a','#8fbfd0':'#17364f','#b5d6e0':'#0d2338','#d5cabb':'#4a6072','#9a5b34':'#c79a78','#b9ada0':'#1a2c3c','#b0a496':'#1a2c3c','#fbe3a1':'#a9b9bd','#b98f3c':'#13222f','#f3b562':'#d9c089','#a8682a':'#13222f','#26343a':'#eaf3f6','#2f6d82':'#8fc4e0','#6a5846':'#c3d0d6','#5a3509':'#0a1a2c','#ffe9ab':'#d9c089','#40484b':'#d5e2e8','#fff':'#0a1a2c'})[c]||c:c;
  const load=u=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
  return (window.protomapsL?Promise.resolve():load("vendor/pmtiles.js").then(()=>load("vendor/protomaps-leaflet.js"))).then(()=>{
    const G=protomapsL,src=new pmtiles.PMTiles({getKey:()=>"iceland",getBytes:async(o,l,sig)=>{const r=await fetch("offline/map?o="+o+"&l="+l,{signal:sig});if(!r.ok)throw new Error("map "+r.status);return{data:await r.arrayBuffer()}}});
    const k=(...a)=>(z,f)=>a.includes(f.props.kind),e=(...s)=>G.exp(1.5,s),ln=(color,width,x={})=>new G.LineSymbolizer({color,width,lineCap:"round",lineJoin:"round",...x});
    const road=(kind,color,edge,s)=>[{dataLayer:"roads",symbolizer:ln(edge,z=>e(...s)(z)+1.6),filter:k(kind)},{dataLayer:"roads",symbolizer:ln(color,e(...s)),filter:k(kind)}];
    const paintRules=[
      {dataLayer:"earth",symbolizer:new G.PolygonSymbolizer({fill:D("#f1ede4")}),filter:(z,f)=>f.geomType===3},
      {dataLayer:"landuse",symbolizer:new G.PolygonSymbolizer({fill:dark?"#4a6478":"#ffffff"}),filter:k("glacier")},
      {dataLayer:"landuse",symbolizer:new G.PolygonSymbolizer({fill:D("#dddde2")}),filter:k("aerodrome")},
      {dataLayer:"water",minzoom:13,symbolizer:ln(D("#8fbfd0"),e([13,.6],[18,3])),filter:(z,f)=>f.geomType===2&&f.props.kind==="stream"},
      {dataLayer:"water",symbolizer:ln(D("#8fbfd0"),e([8,.4],[12,1.3],[18,6])),filter:(z,f)=>f.geomType===2&&f.props.kind==="river"},
      {dataLayer:"water",symbolizer:new G.PolygonSymbolizer({fill:D("#b5d6e0")}),filter:(z,f)=>f.geomType===3},
      {dataLayer:"buildings",symbolizer:new G.PolygonSymbolizer({fill:D("#d5cabb")})},
      {dataLayer:"roads",minzoom:11,symbolizer:ln(D("#9a5b34"),e([11,.8],[14,1.4],[18,3]),{dash:[5,4],dashColor:D("#9a5b34"),dashWidth:e([11,.8],[14,1.4],[18,3]),lineCap:"butt",perFeature:true}),filter:k("path")},
      ...road("other",D("#ffffff"),D("#b9ada0"),[[12,.5],[18,6]]),...road("minor_road",D("#ffffff"),D("#b0a496"),[[10,.5],[14,2],[18,9]]),
      ...road("major_road",D("#fbe3a1"),D("#b98f3c"),[[6,.4],[10,1.4],[14,3.500],[18,13]]),...road("highway",D("#f3b562"),D("#a8682a"),[[5,.6],[10,2],[14,4.500],[18,15]])];
    const txt=(size,fill,x={})=>({labelProps:["name"],font:(z,f)=>(typeof size==="function"?size(z,f):size)+"px sans-serif",fill,stroke:dark?"#0a1a2c":"#ffffff",width:1.6,lineHeight:1.3,...x});
    /* numer drogi w srodku jej najdluzszego odcinka w kafelku (biblioteka umie tylko proste odcinki) */
    const sh=new G.ShieldSymbolizer({labelProps:["ref"],font:"700 11px sans-serif",fill:D("#5a3509"),background:D("#ffe9ab"),padding:3}),
      shield={place(lay,geom,f){const g=geom.reduce((p,q)=>q.length>p.length?q:p),r=sh.place(lay,[[g[g.length>>1]]],f);return r&&r.map(o=>({...o,deduplicationKey:f.props.ref,deduplicationDistance:260}))}};
    const labelRules=[
      {dataLayer:"places",symbolizer:new G.CenteredTextSymbolizer(txt((z,f)=>f&&(f.props.population_rank||0)>=6?"700 15":"600 13",D("#26343a"))),filter:(z,f)=>f.props.kind==="locality"&&(z>=11||!["farm","isolated_dwelling"].includes(f.props.kind_detail)),sort:(a,b)=>(a.min_zoom||0)-(b.min_zoom||0)},
      {dataLayer:"roads",minzoom:9,symbolizer:shield,filter:(z,f)=>!!f.props.ref&&k("highway","major_road","minor_road")(z,f)},
      {dataLayer:"water",minzoom:9,symbolizer:new G.CenteredTextSymbolizer(txt("italic 12",D("#2f6d82"))),filter:(z,f)=>f.geomType===1},
      {dataLayer:"pois",minzoom:12,symbolizer:new G.CenteredTextSymbolizer(txt("500 11",D("#6a5846"))),filter:k("peak","glacier","camp_site","attraction")},
      {dataLayer:"water",minzoom:13,symbolizer:new G.LineLabelSymbolizer({labelProps:["name"],font:"italic 11px sans-serif",fill:D("#2f6d82"),stroke:D("#fff"),width:1.500,position:2}),filter:(z,f)=>f.geomType===2},
      {dataLayer:"roads",minzoom:14,symbolizer:new G.LineLabelSymbolizer({labelProps:["name"],font:"500 11px sans-serif",fill:D("#40484b"),stroke:D("#fff"),width:2,position:2}),filter:k("highway","major_road","minor_road","path","other")}];
    const l=G.leafletLayer({url:src,maxDataZoom:13,paintRules,labelRules,backgroundColor:D("#b5d6e0"),attribution:"© OpenStreetMap, Protomaps",pane:"tiles2"});
    return src.getHeader().then(()=>l)})}
