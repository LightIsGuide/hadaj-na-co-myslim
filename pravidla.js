// Pravidlá hry bez kreslenia. Beží iba na hlavnom telefóne.
const Hra=(TEMY=>{
const CAS=180000, KROK=2, PAD=3;           // čas na hádanie, posun na políčkach, pád po neúspešnom finále
const PASCE=["back","skip","half"];
const nah=n=>Math.floor(Math.random()*n);
const mies=a=>{a=[...a];for(let i=a.length;i>1;){const j=nah(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const hrac=(s,i)=>s.pl.find(p=>p.i===i);
const nova=(len=20)=>({ph:"lobby",len,map:mapa(len),pl:[],t:-1,kolo:0,tm:null,ev:[],q:[],ut:[],uw:{},seq:{}});

function mapa(len){
  const m=Array(len+1).fill(""), druhy=["fwd","back","x2","skip","shield","half","again","duel"];
  const pocet=len<18?6:len<25?8:12;
  let typy=mies(druhy); while(typy.length<pocet)typy=typy.concat(mies(druhy));
  if(pocet===6)typy=["duel",...mies(["fwd","x2","shield","again"]).slice(0,3),...mies(PASCE).slice(0,2)];
  typy=mies(typy.slice(0,pocet));
  // Rozdelí špeciálne políčka rovnomerne, aby neboli nahustené na jednom mieste.
  const od=2, k=(len-1-od)/pocet;
  typy.forEach((t,j)=>{m[Math.floor(od+j*k+Math.random()*(k-1>0?k-1:0.01))]=t});
  for(let i=len-KROK;i<len;i++)if(m[i]==="fwd")m[i]="x2";
  return m;
}
function slova(s,ti,n){
  const w=TEMY[ti].w; let u=s.uw[ti]||[];
  let ost=w.map((_,i)=>i).filter(i=>!u.includes(i));
  if(ost.length<n){u=[];ost=w.map((_,i)=>i)}
  const v=mies(ost).slice(0,n); s.uw[ti]=u.concat(v); return v.map(i=>w[i]);
}
function tema(s,l){
  let k=TEMY.map((t,i)=>i).filter(i=>TEMY[i].l===l), v=k.filter(i=>!s.ut.includes(i));
  if(!v.length){s.ut=s.ut.filter(i=>!k.includes(i));v=k}
  const x=v[nah(v.length)]; s.ut.push(x); return x;
}
const zostava=s=>!s.tm?0:Math.max(0,s.tm.left-(s.tm.run?Date.now()-s.tm.at:0));
const cas=(s,ms)=>{s.tm={left:ms,run:1,at:Date.now(),max:ms}};
const stop=s=>{if(s.tm){s.tm.left=zostava(s);s.tm.run=0}};
const bez=s=>{if(s.tm&&!s.tm.run&&s.tm.left>0){s.tm.run=1;s.tm.at=Date.now()}};

function tah(s,ti){                        // začne ťah hráča s poradím ti
  const p=s.pl[ti];
  Object.assign(s,{ph:"tema",who:p.i,kolo:s.kolo+1,ev:[],q:[],bz:null,w:"",ws:[],own:0,tm:null,fin:null,du:null,
    th:[1,2,3].map(l=>tema(s,l)),pol:p.ht?1:0});
  p.ht=0;
}
function dalsi(s){
  s.vyn=[];
  if(s.extra){const k=s.pl.findIndex(p=>p.i===s.extra);s.extra=null;if(k>=0)return tah(s,k)}
  for(let n=0;n<s.pl.length*2+2;n++){
    s.t=(s.t+1)%s.pl.length; const p=s.pl[s.t];
    if(p.sk){p.sk=0;s.vyn.push(p.i);continue}
    return tah(s,s.t);
  }
}
function posun(s,p,n){
  const a=p.p,b=Math.min(s.len,a+n),k=b===s.len?"fin":s.map[b],e={i:p.i,a,b,c:b,k};
  if(PASCE.includes(k)&&p.sh){p.sh=0;e.bl=1}
  else if(k==="fwd")e.c=Math.min(s.len-1,b+KROK);
  else if(k==="back")e.c=Math.max(0,b-KROK);
  else if(k==="x2")p.x2=1;
  else if(k==="shield")p.sh=1;
  else if(k==="again")s.extra=p.i;
  else if(k==="skip")p.sk=1;
  else if(k==="half")p.ht=1;
  p.p=e.c; s.ev.push(e);
  if(k==="fin")s.q.unshift(["fin",p.i]);
  if(k==="duel")s.q.push(["duel",p.i]);
}
const pred=(s,p)=>s.pl.filter(o=>o.i!==p.i&&o.p>p.p).sort((a,b)=>a.p-b.p)[0];
function front(s){                         // po posune: finále, súboj alebo ďalší hráč
  while(s.q.length){
    const [d,i]=s.q.shift(),p=hrac(s,i); if(!p)continue;
    if(d==="fin"&&p.p>=s.len){
      const l=s.pl.findIndex(x=>x.i===i),by=s.pl[(l+1)%s.pl.length].i,t=tema(s,2);
      Object.assign(s,{ph:"fin0",fin:{p:i,by,t},w:slova(s,t,1)[0],bz:null,tm:null,ev:[]});return;
    }
    if(d==="duel"){
      const o=pred(s,p); if(!o)continue;
      let t,w,n=0; do{t=tema(s,1);w=slova(s,t,3).find(x=>/^\S{4,7}$/.test(x))}while(!w&&n++<30);
      w=w||"jablko"; let sc; do sc=mies([...w]).join("");while(sc===w);
      Object.assign(s,{ph:"du0",du:{a:i,b:o.i,t,sc},w,tm:null,ev:[]});return;
    }
  }
  dalsi(s);
}
function uhadol(s,i){
  const p=hrac(s,i),m=hrac(s,s.who); s.ev=[];s.bz=null;s.tm=null;s.ok=i;s.dbl=p.x2?1:0;
  const n=s.lv*(p.x2?2:1); p.x2=0; posun(s,p,n); if(m)posun(s,m,1); s.ph="res";
}
function finale(s,ok){
  const p=hrac(s,s.fin.p); s.tm=null;s.bz=null;
  if(ok){s.ph="win";s.win=p.i;return}
  const a=p.p;p.p=Math.max(0,a-PAD);
  s.ev=[{i:p.i,a,b:p.p,c:p.p,k:"pad"}];s.ok=null;s.ph="res";s.typ="fin";
}
/* Krok späť: pred každým dôležitým ťuknutím sa odloží celý stav hry. */
const VRATNE=["tema","slovo","ano","nikto","dalej","fin","du","dustop","duwin","skip"],KROKOV=12,ZVYSOK=15000;
function odloz(s){const{hi,seq,uw,un,hn,...v}=s;return JSON.stringify({...v,tm:s.tm&&{...s.tm,left:zostava(s)}})}
function zapis(s,o,t,d){s.hn=(s.hn||0)+1;s.hi=[...(s.hi||[]),{o,t,d,n:s.hn}].slice(-KROKOV)}
function spat(s,x,dev,host){
  const h=s.hi?.at(-1);if(!h||h.n!==x.k||!host&&h.d!==dev)return false;
  const{hi,seq,uw,hn}=s,un=(s.un||0)+1;for(const k in s)delete s[k];
  Object.assign(s,JSON.parse(h.o),{seq,uw,hn,un,hi:hi.slice(0,-1)});
  if(s.tm){s.tm.at=Date.now();if(s.tm.left<ZVYSOK)s.tm.left=Math.min(ZVYSOK,s.tm.max)}   // nech je čas opraviť voľbu
  return true;
}
function akcia(s,x,dev,host){
  if(x.t==="spat")return spat(s,x,dev,host);
  const o=VRATNE.includes(x.t)?odloz(s):"",ok=vykonaj(s,x,dev,host);
  if(ok){if(o)zapis(s,o,x.t,dev);else if(["join","leave","start","znova"].includes(x.t))s.hi=[]}
  return ok;
}
// dev = zariadenie, z ktorého akcia prišla; host = hlavný telefón smie všetko
function vykonaj(s,x,dev,host){
  const p=hrac(s,x.p),smie=i=>host||hrac(s,i)?.d===dev,hra=s.ph!=="lobby"&&s.ph!=="win";
  switch(x.t){
  case"join":{
    if(typeof x.p!=="string"||!x.p||x.p.length>12||p||s.pl.length>=200)return false;
    const n=String(x.n||"").trim().slice(0,14)||"Hráč";
    let c=Number.isInteger(x.c)&&x.c>=0&&x.c<48?x.c:0; for(let k=0;k<48&&s.pl.some(o=>o.c===c);k++)c=(c+1)%48;
    s.pl.push({i:x.p,n,c,d:dev,p:hra&&s.pl.length?Math.min(...s.pl.map(o=>o.p)):0,x2:0,sh:0,sk:0,ht:0});break}
  case"leave":{
    if(!p||!smie(x.p))return false;
    const k=s.pl.indexOf(p),dol=[s.who,s.fin?.p,s.fin?.by,s.du?.a,s.du?.b].includes(p.i);
    s.pl.splice(k,1); if(k<=s.t)s.t--; if(s.bz===p.i){s.bz=null;bez(s)}
    if(s.extra===p.i)s.extra=null;
    if(hra){ if(s.pl.length<2){Object.assign(s,{ph:"lobby",t:-1,tm:null,ev:[],q:[]});s.pl.forEach(o=>o.p=0)}
      else if(dol||s.ph==="res"){s.q=[];dalsi(s)} }
    break}
  case"len": if(!host||s.ph!=="lobby")return false; s.len=[15,20,30].includes(x.v)?x.v:20;s.map=mapa(s.len);break;
  case"start":
    if(!host||s.pl.length<2||s.ph!=="lobby")return false;
    s.pl=mies(s.pl);s.pl.forEach(o=>Object.assign(o,{p:0,x2:0,sh:0,sk:0,ht:0}));
    Object.assign(s,{t:-1,kolo:0,win:null,extra:null});dalsi(s);break;
  case"tema": if(s.ph!=="tema"||!smie(s.who)||![1,2,3].includes(x.v))return false;
    s.lv=x.v;s.tid=s.th[x.v-1];s.ws=slova(s,s.tid,3);s.ph="slovo";break;
  case"slovo": if(s.ph!=="slovo"||!smie(s.who))return false;
    s.w=String(x.v||"").trim().slice(0,40);s.own=x.own?1:0;s.ph="had";s.typ="";cas(s,s.pol?CAS/2:CAS);break;
  case"buzz": if(s.bz||!p||!smie(x.p)||!(s.ph==="had"&&x.p!==s.who||s.ph==="fin"&&x.p===s.fin.p))return false;
    s.bz=x.p;stop(s);break;
  case"nie": if(!s.bz||!smie(s.ph==="fin"?s.fin.by:s.who))return false; s.bz=null;bez(s);if(!zostava(s))return tik(s);break;
  case"ano": if(s.ph==="had"&&p&&x.p!==s.who&&smie(s.who))uhadol(s,x.p);
    else if(s.ph==="fin"&&smie(s.fin.by))finale(s,1); else return false; break;
  case"nikto": if(s.ph==="had"&&smie(s.who)){s.ok=null;s.ev=[];s.tm=null;s.bz=null;s.ph="res"}
    else if(s.ph==="fin"&&smie(s.fin.by))finale(s,0); else return false; break;
  case"dalej": if(s.ph!=="res"||x.k!==s.kolo)return false; s.typ="";front(s);break;
  case"fin": if(s.ph!=="fin0"||!smie(s.fin.by))return false; s.ph="fin";cas(s,CAS);break;
  case"du": if(s.ph!=="du0")return false; s.ph="du";cas(s,60000);break;
  case"dustop": if(s.ph!=="du")return false; s.ph="du1";s.tm=null;break;
  case"duwin":{ if(s.ph!=="du1")return false;
    const a=hrac(s,s.du.a),b=hrac(s,s.du.b); s.ev=[];s.ok=null;s.typ="du";s.duw=x.v===a.i?a.i:x.v===b.i?b.i:null;
    if(s.duw===a.i&&b.p>a.p){const x0=a.p,y0=b.p;a.p=y0;b.p=x0;s.ev=[{i:a.i,a:x0,b:y0,c:y0,k:"sw"},{i:b.i,a:y0,b:x0,c:x0,k:"sw"}]}
    s.ph="res";break}
  case"skip": if(!host||!hra)return false; s.q=[];dalsi(s);break;
  case"znova": if(!host)return false; Object.assign(s,{ph:"lobby",map:mapa(s.len),win:null,tm:null,ev:[],q:[]});s.pl.forEach(o=>Object.assign(o,{p:0,x2:0,sh:0,sk:0,ht:0}));break;
  default:return false}
  return true;
}
function tik(s){                           // vráti true, ak práve vypršal čas
  if(!s.tm||!s.tm.run&&s.tm.left>0||s.bz||zostava(s)>0)return false;
  const o=["had","fin","du"].includes(s.ph)?odloz(s):"";s.tm=null;if(o)zapis(s,o,"cas","");
  if(s.ph==="had"){s.ok=null;s.ev=[];s.ph="res"} else if(s.ph==="fin")finale(s,0); else if(s.ph==="du")s.ph="du1"; else return false;
  return true;
}
const von=s=>{const{ut,uw,seq,q,hi,hn,...v}=s,h=hi?.at(-1);return{...v,sp:h?{n:h.n,d:h.d}:null,tm:s.tm&&{left:zostava(s),run:s.tm.run,max:s.tm.max}}};
return{nova,akcia,tik,von,zostava,hrac,CAS,KROK,PAD};
})(typeof TEMY!=="undefined"?TEMY:require("./slova.js"));
if (typeof module!=="undefined") module.exports=Hra;
