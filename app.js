{
const ADRESA_CLAUDE="https://claude.ai/artifact/9usQy3GuFDkdv22mhW21Fs";
const $=s=>document.querySelector(s), app=$("#app"),panel=$("#panel"),okno=$("#okno");
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const sklad={daj(k){try{return JSON.parse(localStorage.getItem("hadaj."+k))}catch{return null}},daj_do(k,v){try{localStorage.setItem("hadaj."+k,JSON.stringify(v))}catch{}}};
const nid=()=>Math.random().toString(36).slice(2,10);
const klud=matchMedia("(prefers-reduced-motion:reduce)").matches;
const dev=sklad.daj("dev")||nid(); sklad.daj_do("dev",dev);

let g=null;            // celý stav hry (len hlavný telefón)
let s=null;            // zobrazený stav
let rola="";           // "" úvod, "host", "hrac"
let ekran="domov";     // domov | hra
let kod="",siet=null,sietStav="",pripojeni=[],spojene=true;
let fronta=[],mojeId=[],poslKluc="",odkryte="",vlastne=false,cHrac=0,koniecCasu=0,bezi=false,zvuk=sklad.daj("zvuk")!==false;
let tv=false;          // toto zariadenie je televízor: iba mapa, nikdy nie tajné slovo
let casPub=0,qrSvg="";

const moj=i=>!tv&&!!s.pl.find(p=>p.i===i&&p.d===dev);
const P=i=>s.pl.find(p=>p.i===i)||{n:"?",c:0,i:""};
const meno=i=>esc(P(i).n);

const moji=()=>tv?[]:s.pl.filter(p=>p.d===dev);

/* ---------- zvuky ---------- */
let ac=null;
const ton=(f,t=0,d=.14,typ="triangle",v=.16)=>{if(!zvuk||!ac)return;const o=ac.createOscillator(),z=ac.createGain(),k=ac.currentTime+t;o.type=typ;o.frequency.value=f;z.gain.setValueAtTime(v,k);z.gain.exponentialRampToValueAtTime(.001,k+d);o.connect(z).connect(ac.destination);o.start(k);o.stop(k+d)};
const hraj={krok:()=>ton(520+Math.random()*60,0,.08),dobre:()=>[523,659,784].forEach((f,i)=>ton(f,i*.1,.25)),zle:()=>[300,220].forEach((f,i)=>ton(f,i*.16,.28,"sawtooth",.08)),viem:()=>[880,1175].forEach((f,i)=>ton(f,i*.09,.2,"square",.07)),tik:()=>ton(950,0,.05,"square",.05),vyhra:()=>[523,659,784,1047,784,1047].forEach((f,i)=>ton(f,i*.14,.35))};
document.addEventListener("pointerdown",()=>{try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
  if(rola&&!zamok)svet()},{capture:true});
let zamok=null;
async function svet(){try{zamok=await navigator.wakeLock.request("screen");zamok.onrelease=()=>zamok=null}catch{}}
let hlT; const hlas=t=>{const h=$("#hlaska");h.textContent=t;h.classList.add("on");clearTimeout(hlT);hlT=setTimeout(()=>h.classList.remove("on"),2800)};

/* ---------- stav a sieť ---------- */
function uloz(){if(rola==="host"&&g){sklad.daj_do("hra",{g,kod,cas:Date.now()});sklad.daj_do("slova",g.uw)}}
const vonS=()=>{const v=Hra.von(g),od=odmeny(g.pl);if(od)v.od=od;return v};
function zverejni(){ if(rola!=="host")return;zapisHru(); const v=vonS(); casPub=Date.now(); prijmi(JSON.parse(JSON.stringify(v))); siet?.posli(v); }
function prijmi(n){
  const pred=s; s=n;
  if(pred&&(pred.un||0)!==(n.un||0)){for(const o of ziv.values()){o.stred=0;o.hotovo=""}poslKolo="";$("#kartaobal").innerHTML="";koniecCasu=0;hlas(n.ph==="had"&&pred.ph==="res"&&!n.bz?"Krok je vrátený. Vyber správneho hráča.":"Krok je vrátený.")}
  if(n.tm){const k=Date.now()+n.tm.left;if(!bezi||!n.tm.run||Math.abs(k-koniecCasu)>1200||pred?.kolo!==n.kolo||pred?.ph!==n.ph)koniecCasu=k;bezi=!!n.tm.run}else bezi=false;
  if(pred&&n.bz&&n.bz!==pred.bz)hraj.viem();
  if(pred&&pred.ph!==n.ph){odkryte="";if(n.ph==="win")hraj.vyhra();else if(n.ph==="res")(n.ok||n.duw)?hraj.dobre():hraj.zle()}
  if(ekran==="hra")kresli();
}
function urob(x){
  if(rola==="host"){if(Hra.akcia(g,x,dev,true)){uloz();zverejni()}}
  else{fronta=[...fronta,[Date.now(),x]].slice(-4);siet?.posli(fronta)}
}
function zoSiete(d,q){
  if(!Array.isArray(q)||d===dev)return; let zmena=false;
  for(const a of q.slice(-4)){if(!Array.isArray(a))continue;const[n,x]=a;if(typeof n!=="number"||!x||typeof x!=="object"||n<=(g.seq[d]||0))continue;g.seq[d]=n;if(Hra.akcia(g,x,d,false))zmena=true}
  if(zmena){uloz();zverejni()}
}
const noviKod=()=>Array.from({length:4},()=>"ABCDEFGHJKLMNPRSTUVXYZ"[Math.floor(Math.random()*22)]).join("");
async function otvorSiet(){
  sietStav="caka";kresli();
  try{
    siet=await Siet.spoj("host",kod,dev,{akcie:zoSiete,pripojeni(z){pripojeni=z;if(ekran==="hra")kresli()},spojenie(){},chyba(){hlas("Spojenie s telefónmi teraz vypadáva.")}});
    sietStav="ide";siet.posli(vonS());
    const u=odkaz();qrSvg=await Siet.qr(u).catch(()=>"");
  }catch(e){sietStav=e.message==="ucet"?"ucet":"chyba"}
  kresli();
}
const odkaz=()=>(Siet.vClaude()?ADRESA_CLAUDE:location.href.split("#")[0])+"#hra-"+kod.toLowerCase();
function zalozit(viac){
  g=Hra.nova(20,svetD());g.uw=sklad.daj("slova")||{};rola="host";kod=viac?noviKod():"";pripojeni=[];ekran="hra";s=Hra.von(g);uloz();zverejni();if(viac)otvorSiet();
}
function pokracuj(){const u=sklad.daj("hra");g=u.g;for(const p of g.pl)p.c%=PANACI;kod=u.kod;rola="host";ekran="hra";zverejni();if(kod)otvorSiet()}
async function pripoj(k){
  kod=k.toUpperCase();rola="hrac";tv=/^#tv/i.test(location.hash);ekran="hra";s=null;sietStav="caka";spojene=false;kresli();
  try{siet=await Siet.spoj("hrac",kod,dev,{stav(n){sietStav="ide";prijmi(n)},spojenie(b){if(b!==spojene){spojene=b;kresli()}},niet(){if(!s){sietStav="niet";kresli()}}});
    setTimeout(()=>{if(rola==="hrac"&&!s&&sietStav==="caka"){sietStav="niet";kresli()}},14000)}
  catch(e){sietStav=e.message==="ucet"?"ucet":"chyba";kresli()}
}
function domov(){siet?.koniec();siet=null;g=s=null;tv=false;rola="";kod="";ekran="domov";qrSvg="";okno.hidden=true;fronta=[];ziv.clear();mapaKluc="";kresli()}

/* ---------- mapa ---------- */
let mapaKluc="",body=[],prehlad=false;const ziv=new Map();
const M3=Mapa3D&&Mapa3D.start($("#mapa3d"),{pole:k=>{const d=popis(k,s?.sv);if(d)hlas(`${d[0]}. ${d[1]}`)},celok:b=>nastavPrehlad(b)})?Mapa3D:null;
if(M3){$("#mapa3d").hidden=false;$("#mapa").remove()}
const svetD=()=>{const v=sklad.daj("svet");return MAPY[v]?v:"tatry"};
const UKAZKA=(()=>{const m=Array(21).fill("");Object.assign(m,{2:"x2",4:"shield",7:"duel",9:"back",12:"fwd",14:"half",17:"again"});return m})();
function nastavPrehlad(b){prehlad=b;const t=$("#prehlad");t.setAttribute("aria-pressed",b);t.textContent=b?"Späť k panáčikovi":"Celá mapa";M3?.prehlad(b)}
function mapa(){
  const len=s?.len||20,m=s?.map||UKAZKA,sv=s?s.sv||"tatry":svetD(),k=sv+len+m.join()+(s?"":"u");
  if(k!==mapaKluc){mapaKluc=k;ziv.clear();if(prehlad)nastavPrehlad(false);
    if(M3){M3.svet(len,m,sv);if(!s)M3.zetony([0,3,4].map((c,i)=>({i:"u"+c,c,n:"",p:i})),"")}
    else kresliSvg(len,m)}
  if(M3){M3.rezim(!s);$("#prehlad").hidden=!s;M3.oslavuj(s?.ph==="win");M3.nalady(nalady())}
  if(!s)return;
  const ids=new Set(s.pl.map(p=>p.i));
  for(const[i,o]of ziv)if(!ids.has(i)){o.el?.remove();ziv.delete(i)}
  for(const p of s.pl)if(!ziv.has(p.i)){const o={p:p.p};
    if(!M3){o.el=document.createElementNS("http://www.w3.org/2000/svg","g");o.el.setAttribute("class","zeton");o.el.innerHTML=`<g>${figInner(p.c)}</g>`;$("#zet").append(o.el)}
    ziv.set(p.i,o)}
  animuj();
}
function kresliSvg(len,m){const c=cesta(len);body=c.b;const r=len>25?16:19;
  $("#mapa").innerHTML=scena()+(s?`<path d="${c.d}" fill="none" stroke="#7a4324" stroke-width="13" stroke-linecap="round" opacity=".55"/><path d="${c.d}" fill="none" stroke="#fff1cf" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 13"/>`:"")+chalupa+
  (s?body.map(([x,y],i)=>i?`<g data-pole="${i===len?"fin":m[i]||""}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${pole(i===len?"fin":m[i],i,i===len?22:r)}</g>`:"").join(""):`<g transform="translate(152 250)scale(2.500)">${figInner(0)}</g><g transform="translate(40 305)scale(1.900)">${figInner(3)}</g><g transform="translate(278 300)scale(2)">${figInner(4)}</g>`)+`<g id="zet"></g><g id="konf"></g>`}
// Čo postava práve robí: rozmýšľa, máva, teší sa, spí…
function nalady(){const n={};if(!s)return n;for(const p of s.pl)if(p.sk)n[p.i]="spi";
  if(s.ph==="lobby")for(const p of s.pl)n[p.i]="mava";
  if(s.ph==="had"||s.ph==="slovo")n[s.who]="mysli";if(s.ph==="bl"||s.ph==="bl0")n[s.who]="mava";if(s.ph==="fin0"||s.ph==="fin"){n[s.fin.p]="mysli"}if(s.bz)n[s.bz]="mava";
  if(s.ph.startsWith("du")){n[s.du.a]="mava";n[s.du.b]="mava"}
  if(s.ph==="res"&&!chodia){if(s.typ==="fin")n[s.ev[0].i]="smutok";else if(s.duw)n[s.duw]="radost";else if(s.ok)n[s.ok]="radost";else if(!s.typ)n[s.who]="smutok"}
  if(s.ph==="win"){for(const p of s.pl)n[p.i]="radost";n[s.win]="tanec"}return n}
const pocetB=()=>Object.values(s.bl.n).reduce((a,b)=>a+b,0),slovB=n=>n+(n===1?" slovo":n>1&&n<5?" slová":" slov");
const komu=()=>s.ph==="fin0"||s.ph==="fin"?s.fin.p:s.ph==="win"?s.win:s.ph.startsWith("du")?s.du.a:s.who||"";
function umiestni(){
  if(M3){M3.zetony(s.pl.map(p=>({i:p.i,c:p.c,n:p.n,p:ziv.get(p.i).p,o:s.od?.[p.i]})),s.ph==="lobby"?"":komu());return}
  const skup={};for(const[,o]of ziv)(skup[o.p]??=[]).push(o);
  const sc=s.len>25?.62:.72;
  for(const k in skup){const a=skup[k],n=a.length,roz=Math.min(15,44/n);a.forEach((o,j)=>{const[x,y]=k==="0"?[96,body[0][1]+4]:body[k];o.el.setAttribute("transform",`translate(${x+(j-(n-1)/2)*roz-20*sc} ${y-46*sc+(j%2)*3})scale(${sc})`)})}
  const na=ziv.get(s.who);if(na)na.el.parentNode.append(na.el);
}
const DAR={x2:"Je v ňom dvojnásobok bodov.",shield:"Je v ňom štít.",again:"Je v ňom ťah navyše."};
function karta(k,bl,e){const d=popis(k,s.sv);if(!d||klud)return;const f=d[2]==="#fffdf8"?"#d3204b":d[2];
  $("#kartaobal").innerHTML=`<div class="karta" style="--k:${f}">${ikona(k)}<b>${d[0]}</b><span>${bl?"Štít ju zastavil.":DAR[e?.g]||d[1]}</span></div>`;const q=$(".karta");q.addEventListener("animationend",()=>q.remove())}
// Kým panáčikovia kráčajú, spodný panel je malý a mapa veľká.
let animT=null,chodia=false,poslKolo="";
const evKluc=()=>s.kolo+"|"+s.ph+s.typ+JSON.stringify(s.ev);
function animuj(){                          // posúva panáčikov po jednom políčku, v poradí udalostí
  if(animT)return; umiestni();
  const krok=()=>{animT=null; if(!s)return; let co=null;const zn=evKluc();
    for(const[j,e]of(s.ph==="res"?s.ev:[]).entries()){const o=ziv.get(e.i);if(!o||o.hotovo===zn&&j<=o.hj)continue;
      const ciel=o.stred?e.c:e.b;
      if(o.p!==ciel){co=[o,ciel,e.k==="sw"];break}
      if(!o.stred){o.stred=1;                // dopad: ukáž kartičku a efekt
        if(POLE[e.k]){if(M3)M3.udalost(e.i,e.k,e.bl);karta(e.k,e.bl,e);((["back","skip","half","med","vln"].includes(e.k)||e.k==="lad"&&e.c<e.b)&&!e.bl?hraj.zle:hraj.dobre)();animT=setTimeout(krok,klud?0:2100);return}}
      if(o.p!==e.c){co=[o,e.c,["dier","ufo"].includes(e.k)];break}
      o.stred=0;o.hotovo=zn;o.hj=j;animT=setTimeout(krok,klud?0:350);return}
    if(!co)for(const p of s.pl){const o=ziv.get(p.i);if(o&&o.p!==p.p){co=[o,p.p];break}}
    if(!co){if(chodia){chodia=false;kresli()}M3?.sleduj(komu());return}
    const[o,c,naraz]=co; if(klud||naraz)o.p=c;else o.p+=Math.sign(c-o.p);
    if(!M3){const v=o.el.firstChild;v.classList.remove("skok");void v.getBoundingClientRect();v.classList.add("skok")}hraj.krok();umiestni();animT=setTimeout(krok,klud?0:naraz?1000:Math.abs(c-o.p)>6?170:360)};
  animT=setTimeout(krok,klud?0:chodia?700:200);
}

/* ---------- sieň slávy a známi hráči: pamätá si ich tento telefón podľa mena ---------- */
const klucM=n=>n.trim().toLocaleLowerCase("sk");
function zapisHru(){
  if(!g?.gid||!g.kolo)return;const l=sklad.daj("slava")||[],z={id:g.gid,cas:Date.now(),v:g.ph==="win"?Hra.hrac(g,g.win)?.n||null:null,pl:g.pl.map(p=>[p.n,p.c,p.u||0])},i=l.findIndex(x=>x.id===z.id),st=l[i];
  if(!z.v&&!z.pl.some(p=>p[2])&&!st)return;if(st&&st.v===z.v&&JSON.stringify(st.pl)===JSON.stringify(z.pl))return;
  if(st){z.cas=st.cas;l[i]=z}else l.push(z);sklad.daj_do("slava",l.slice(-400))}
function slava(){const m=new Map();
  for(const h of sklad.daj("slava")||[])for(const[n,c,u]of h.pl){const k=klucM(n),o=m.get(k)||{n,c,u:0,v:0,h:0};o.n=n;o.c=c;o.u+=u;if(h.v){o.h++;if(klucM(h.v)===k)o.v++}m.set(k,o)}
  return[...m.values()].sort((a,b)=>b.v-a.v||b.u-a.u||a.n.localeCompare(b.n,"sk"))}
// 1 výhra zlatý klobúk, 3 výhry aj plášť, 5 výhier koruna a plášť
const uroven=v=>v>=5?3:v>=3?2:v?1:0;
function odmeny(pl){const m=new Map(slava().map(o=>[klucM(o.n),uroven(o.v)])),r={};let je=0;for(const p of pl){const u=m.get(klucM(p.n));if(u){r[p.i]=u;je=1}}return je?r:null}
const zapamataj=(n,c)=>{const l=(sklad.daj("hraci")||[]).filter(x=>klucM(x[0])!==klucM(n));sklad.daj_do("hraci",[[n,c],...l].slice(0,40))};
const znami=()=>{const je=new Set((s?.pl||[]).map(p=>klucM(p.n))),z=(sklad.daj("hraci")||[]).filter(x=>!je.has(klucM(x[0]))).slice(0,12);
  return z.length?`<div class="stlpec"><p>${rola==="host"?"Ťukni na toho, kto hrá znova":"Hral si už? Ťukni na svoje meno"}</p><div class="znami">${z.map(([n,c],i)=>`<button type="button" data-a="znamy" data-v="${esc(n)}">${fig(c)}${esc(n)}</button>`).join("")}</div></div>`:""};
const vyhier=n=>n+(n===1?" výhra":n>1&&n<5?" výhry":" výhier");
function sien(){const l=slava();okno.hidden=false;okno.innerHTML=`<div>${tl("zavri","Zavrieť","zlte")}<h2>Rodinná sieň slávy</h2>${l.length?`<ol class="hraci slava">${l.map((o,i)=>`<li class="${i<3&&o.v?"m"+(i+1):""}"><b>${i+1}</b>${fig(o.c)}<span>${esc(o.n)}<small>${vyhier(o.v)}, ${slovB(o.u)}</small></span></li>`).join("")}</ol>`:`<p>Zatiaľ tu nikto nie je. Dohrajte prvú hru a víťaz sa zapíše sem.</p>`}
  <p>Za výhry dostane postava odmenu: za prvú zlatý klobúk, za tri plášť a za päť korunu.</p><p class="mal">Výsledky si pamätá telefón, na ktorom ste hru založili. Hráča spozná podľa mena.</p>${plocha()}${l.length?tl("zmazslavu",potvrd==="zmazslavu"?"Naozaj vymazať všetko?":"Vymazať sieň slávy","tich"):""}</div>`}
// Pridanie na plochu telefónu
let instal=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();instal=e});
const naPloche=()=>navigator.standalone===true||matchMedia("(display-mode:standalone)").matches,iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
const plocha=()=>Siet.vClaude()||naPloche()?"":instal?tl("instal","Pridať hru na plochu","tich"):iOS?`<div class="blok"><h2>Pridaj si hru na plochu</h2><p>V Safari ťukni dole na Zdieľať a potom na Pridať na plochu. Hru potom otváraj odtiaľ, aby si Safari výsledky časom nevymazalo.</p></div>`:"";

/* ---------- obrazovky ---------- */
const tl=(a,t,k="",v="")=>`<button class="${k}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
const kroky=n=>n===1?"1 políčko":n<5?n+" políčka":n+" políčok";
const smieSpat=()=>!!s?.sp&&(rola==="host"||s.sp.d===dev);
const vrat=()=>smieSpat()?`<button class="tich vrat" data-a="spat">${$("#spat svg").outerHTML}Krok späť</button>`:"";
const vyber=(a,z)=>`<div class="vyber${z.length>8?" vela":""}">${z.map(p=>`<button data-a="${a}" data-v="${p.i}">${fig(p.c)}<span>${esc(p.n)}</span></button>`).join("")}</div>`;
const caka=(i,t)=>`<div class="udalost">${fig(P(i).c)}<p>${t}</p></div>`;
const PANACI=32,postava=i=>POSTAVY.p[i%PANACI].m;
const figury=()=>{const ob=s?s.pl.map(p=>p.c):[],vs=Array.from({length:PANACI},(_,i)=>i),z=vs.filter(i=>!ob.includes(i)),vol=z.length?z:vs;
  if(!vol.includes(cHrac))cHrac=vol.find(i=>i>cHrac)??vol[0];
  return `<div class="figury" id="figury">${vol.map(i=>`<button type="button" data-a="figura" data-v="${i}" aria-pressed="${i===cHrac}" aria-label="${postava(i)}">${fig(i)}<small>${postava(i)}</small></button>`).join("")}</div>`};
const pridaj=t=>`${znami()}<form id="fpridaj" class="stlpec"><label>${t}<input id="meno" maxlength="14" autocomplete="off" placeholder="Napríklad Babka"></label>${figury()}<button>${rola==="host"?"Pridať hráča":"Vstúpiť do hry"}</button></form>`;

const IKQR=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8.500 8.500h2v2h-2zM13.500 8.500h2v2h-2zM8.500 13.500h2v2h-2zM13.500 13.500h2v2"/></svg>`;
/* ---------- skenovanie QR kódu kamerou ---------- */
let kamera=null;
function zavriKameru(){if(!kamera)return;kamera.zive=false;kamera.prud?.getTracks().forEach(t=>t.stop());kamera=null}
async function skenuj(){
  zavriKameru();const k=kamera={zive:true,prud:null};
  okno.hidden=false;okno.innerHTML=`<div class="kamera"><h2>Namier na QR kód</h2><p id="kamtext">Kód je na hlavnom telefóne. Zapínam kameru…</p><div class="hladacik"><video playsinline muted autoplay></video></div>${tl("zavri","Zavrieť","tich")}</div>`;
  const zle=t=>{if(kamera!==k)return;zavriKameru();const p=$("#kamtext");if(p)p.textContent=t;$(".hladacik")?.remove()};
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw Error("niet");
    const[prud]=await Promise.all([navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280}},audio:false}),window.jsQR?0:Siet.skript("jsqr.js")]);
    if(!k.zive||okno.hidden){prud.getTracks().forEach(t=>t.stop());return}
    k.prud=prud;const v=$(".hladacik video");v.srcObject=prud;await v.play().catch(()=>{});$("#kamtext").textContent="Kód je na hlavnom telefóne.";
    const c=document.createElement("canvas"),x=c.getContext("2d",{willReadFrequently:true});
    const pozri=()=>{if(!k.zive)return;if(v.videoWidth){const q=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));c.width=v.videoWidth*q;c.height=v.videoHeight*q;x.drawImage(v,0,0,c.width,c.height);
        const n=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height,{inversionAttempts:"dontInvert"}),m=n&&/#hra-([a-z]{4})/i.exec(n.data);
        if(m){zavriKameru();okno.hidden=true;hraj.dobre();navigator.vibrate?.(80);pripoj(m[1]);return}
        if(n?.data)$("#kamtext").textContent="Toto nie je kód z tejto hry. Skús kód na hlavnom telefóne."}
      setTimeout(pozri,120)};pozri();
  }catch(e){zle(e.name==="NotAllowedError"?"Kamera nie je povolená. Povoľ ju pre túto stránku v nastaveniach, alebo zadaj štyri písmená.":"Kamera sa tu nedá použiť. Naskenuj kód bežnou appkou Fotoaparát, alebo zadaj štyri písmená.")}
}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&kamera){zavriKameru();okno.hidden=true}});

function domovHtml(){
  const u=sklad.daj("hra"),ide=u?.g?.pl?.length&&u.g.ph!=="win"&&Date.now()-u.cas<864e5;
  return (ide?tl("pokracuj","Pokračovať v hre","zlte"):"")+tl("nova","Nová hra","hl")+
  `<div class="blok"><h2>Pripojiť sa k hre</h2><form id="fkod"><input id="kod" maxlength="4" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ABCD" aria-label="Štyri písmená z hlavného telefónu"><button class="zlte">Pripojiť</button></form><p class="mal">Štyri písmená vidno na hlavnom telefóne. Alebo z neho naskenuj QR kód.</p>${tl("sken",`${IKQR}Naskenovať QR kód`,"sken")}</div>
  <div class="rad">${tl("sien","Sieň slávy","tich")}${tl("menu","Pravidlá","tich")}</div>`;
}
const IKTV=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v11H3ZM8 21h8"/></svg>`;
const kodKarta=()=>`<div class="kod">${qrSvg}<div><b>${kod}</b><span>Na druhom telefóne naskenujte tento kód, alebo v hre zadajte štyri písmená.</span></div></div>`;
function tvnavod(){okno.hidden=false;okno.innerHTML=`<div>${tl("zavri","Zavrieť","zlte")}<h2>Mapa na televízore</h2>${Siet.vClaude()?`<p>Na televízor sa dá pripojiť hra z webovej adresy lightisguide.github.io/hadaj-na-co-myslim. Hru založ tam.</p>`:`<ol class="kroky"><li>Na televízore otvor internetový prehliadač a napíš adresu <b>${esc(location.host+location.pathname.replace(/index\.html$|\/$/g,""))}</b></li><li>Zadaj písmená <b>${kod}</b></li><li>Vyber <b>Toto je televízor</b></li></ol><p>Funguje to aj na počítači alebo tablete pripojenom k televízoru. Tajné slovo sa na televízore nikdy neukáže.</p><p>Obrazovku telefónu na televízor nezrkadli, na nej by slovo bolo vidno.</p>`}</div>`}
function siethtml(){
  if(!kod)return"";
  if(sietStav==="caka")return `<div class="kod caka"><div><b>${kod}</b><span>Pripravujem QR kód pre ďalšie telefóny…</span></div></div>`;
  if(sietStav==="ide")return `${kodKarta()}<div class="rad">${tl("kopir","Skopírovať odkaz","tich")}${tl("tvnavod","Mapa na televízor","tich")}</div>${Siet.vClaude()?`<p class="mal">Ostatní potrebujú vlastný účet Claude a pozvánku na túto stránku. Kto ho nemá, toho pridaj nižšie a bude hrať na tvojom telefóne.</p>`:""}`;
  return `<p>${sietStav==="ucet"?"Ďalšie telefóny sa tu nedajú pripojiť. Treba byť prihlásený v Claude.":"Ďalšie telefóny sa teraz nedajú pripojiť. Skontroluj internet."} Na tomto telefóne môžete hrať hneď.</p>${tl("siet","Skúsiť znova","tich")}`;
}
const zoznamH=h=>`${s.pl.length?`<ul class="hraci dva">${s.pl.map(p=>`<li>${fig(p.c)}<span>${esc(p.n)}${kod&&p.d!==dev?`<small>${h?(pripojeni.includes(p.d)?"pripojený":"odpojený"):""}</small>`:""}</span>${h||p.d===dev?`<button data-a="von" data-v="${p.i}" aria-label="Odobrať: ${esc(p.n)}">×</button>`:""}</li>`).join("")}</ul>`:""}`;
function lobby(){
  const h=rola==="host",ja=moji();
  if(tv)return `<h2>Pripojte sa telefónom</h2>${kodKarta()}${zoznamH(false)}<p>Hru spustí hlavný telefón.</p>`;
  if(!h&&!ja.length)return `<h2>Hra ${esc(kod)}</h2>${pridaj("Tvoje meno")}${tl("tv",`${IKTV}Toto je televízor, ukáž len mapu`,"tich sken")}`;
  return `<h2>${h?"Kto hrá?":"Si v hre"}</h2>${h?siethtml():`<p>Hrá sa na mape ${MAPY[s.sv||"tatry"][0]}. Počkaj, kým hru spustí hlavný telefón.</p>`}
  ${zoznamH(h)}
  ${h?pridaj("Pridaj hráča na tomto telefóne"):""}
  ${h?`
  <div class="stlpec"><p>Mapa</p><div class="mapy">${Object.keys(MAPY).map((k,i)=>`<button data-a="svet" data-v="${k}" aria-pressed="${(s.sv||"tatry")===k}"><i style="background-position:${i/3*100}% 0"></i>${MAPY[k][0]}</button>`).join("")}</div></div>
  <div class="stlpec"><p>Dĺžka cesty</p><div class="dlzka">${[[15,"krátka"],[20,"stredná"],[30,"dlhá"]].map(([n,t])=>`<button data-a="len" data-v="${n}" aria-pressed="${s.len===n}">${n} políčok<small>${t}</small></button>`).join("")}</div></div>
  <button class="hl start" data-a="start" ${s.pl.length<2?"disabled":""}>${s.pl.length<2?"Pridaj aspoň 2 hráčov":"Začať hru"}</button>`:""}`;
}
// Tajné veci sa na spoločnom telefóne ukážu až po odovzdaní telefónu.
const spolocny=i=>s.pl.some(p=>p.i!==i&&p.d===P(i).d);
const podaj=(i,t)=>`<h2>Podaj telefón: ${meno(i)}</h2><p>${t}</p>${tl("odkry",`Som ${meno(i)}, ukáž mi to`,"hl")}`;

function kolo(){
  const w=s.who,ja=moj(w);
  switch(s.ph){
  case"tema": return (s.vyn?.length?`<p class="mal">Ťah vynecháva ${s.vyn.map(meno).join(", ")}.</p>`:"")+(ja?`<h2>${meno(w)}, vyber si tému</h2>`:`<h2>Tému vyberá ${meno(w)}</h2>`)+
    s.th.map((t,i)=>`<button class="tema l${i+1}" data-a="tema" data-v="${i+1}" ${ja?"":"disabled style=opacity:1"}><span>${esc(TEMY[t].n)}<small>${["ľahká","stredná","ťažká"][i]}</small></span><b>+${i+1}<small>${kroky(i+1).slice(2)}</small></b></button>`).join("");
  case"slovo":{
    if(!ja)return `<h2>${esc(TEMY[s.tid].n)}</h2>${caka(w,`${meno(w)} si práve vyberá slovo. Pripravte si otázky.`)}`;
    if(spolocny(w)&&odkryte!=="slovo"+s.kolo)return podaj(w,"Ostatní sa teraz nepozerajú na obrazovku.");
    if(vlastne===s.kolo)return `<h2>Mysli si slovo</h2><p>Téma: ${esc(TEMY[s.tid].n)}</p><form id="fvlastne" class="stlpec"><label>Zapíš ho, aby sa na konci ukázalo<input id="vlastne" maxlength="40" autocomplete="off" placeholder="Nemusíš vyplniť"></label><button class="hl">Začať hádanie</button></form>${tl("vlastne","Späť na ponuku","tich","0")}`;
    return `<h2>Na čo budeš myslieť?</h2><p>Téma: ${esc(TEMY[s.tid].n)}. Po výbere sa spustí čas.</p>${s.ws.map(x=>tl("slovo",esc(x),"",x)).join("")}${tl("vlastne","Vymyslím si vlastné slovo","tich","1")}`}
  case"bl0":return `<h2>Bleskové kolo!</h2>${caka(w,`${meno(w)} opisuje slová, ale nesmie ich povedať. Ostatní hádajú nahlas a všetci naraz.`)}<p>Máte jednu minútu. Každé uhádnuté slovo je jedno políčko dopredu, najviac ${Hra.BLESK_MAX}.</p>`+(ja?(spolocny(w)?`<p>Telefón teraz drží ${meno(w)}. Ostatní sa nepozerajú.</p>`:"")+tl("blesk","Začať minútu","hl"):"");
  case"bl":return ja?`<p class="stred">Opíš slovo z témy ${esc(TEMY[s.bl.t].n)}</p><h2 class="velke stred">${esc(s.w)}</h2><p class="stred">Kto uhádol?</p>${vyber("blok",s.pl.filter(p=>p.i!==w))}${tl("blnie","Iné slovo","tich")}`
    :`<h2>Hádajte nahlas!</h2><p>${meno(w)} opisuje slovo z témy ${esc(TEMY[s.bl.t].n)}.</p><ul class="hraci dva">${s.pl.filter(p=>p.i!==w).map(p=>`<li>${fig(p.c)}<span>${esc(p.n)}</span><b>${s.bl.n[p.i]||0}</b></li>`).join("")}</ul>`;
  case"had":case"fin":{
    const f=s.ph==="fin",m=f?s.fin.by:w,vid=moj(m),kto=f?[P(s.fin.p)]:s.pl.filter(p=>p.i!==w);
    const hl=`<p class="stred">${f?`Finále: ${esc(TEMY[s.fin.t].n)}`:`${esc(TEMY[s.tid].n)}, za ${kroky(s.lv)}`}</p>`;
    if(s.bz){const b=esc(P(s.bz).n);return hl+(vid?`<h2>${b} to vraj vie!</h2><p>${b} povie slovo nahlas. Je to správne?</p><div class="rad">${tl("ano","Správne","dobre",s.bz)}${tl("nie","Nesprávne","zle")}</div>`:`<h2>${b} to vraj vie!</h2><p>Čas stojí. ${b} povie slovo nahlas a ${meno(m)} rozhodne.</p>`)}
    if(vid)return hl+(s.w?`<button class="taj" data-drz="${esc(s.w)}">Podrž a uvidíš slovo</button>`:"")+
      `<h2 class="stred">${f?`Uhádne to ${meno(s.fin.p)}?`:"Kto uhádol?"}</h2><p class="stred">${f?`${meno(s.fin.p)} sa pýta, ${meno(m)} odpovedá len áno alebo nie.`:`${meno(w)} odpovedá len áno alebo nie.`}</p>`+(f?tl("ano",`${meno(s.fin.p)} to má!`,"dobre",s.fin.p):vyber("ano",kto))+tl("nikto",f?"Vzdať finále":"Nikto to neuhádne","tich");
    const k=kto.filter(p=>p.d===dev);
    return hl+(tv?`<h2 class="stred">${f?`Háda ${meno(s.fin.p)}`:"Hádajte!"}</h2>`:"")+`<p${tv?' class="stred"':""}>${f?`${meno(m)} pozná finálové slovo.`:`${meno(w)} si myslí slovo.`} ${k.length?"Pýtaj sa otázky, na ktoré sa odpovedá áno alebo nie.":f?`Háda ${meno(s.fin.p)}, ostatní držia palce.`:""}</p>`+k.map(p=>tl("buzz",k.length>1?`${esc(p.n)}: Viem to!`:"Viem to!","viem",p.i)).join("")}
  case"res":{
    let t,p="";
    if(s.typ==="fin"){t="Finále nevyšlo";p=`Slovo bolo: ${esc(s.w)}`}
    else if(s.typ==="bl"){const n=pocetB();t=n?`Bleskové kolo: ${slovB(n)}`:"Tentoraz ani jedno slovo";if(!n)p="Nikto sa neposúva."}
    else if(s.typ==="du"){t=s.duw?`Súboj vyhráva ${meno(s.duw)}`:"Súboj bez víťaza";p=`Slovo bolo: ${esc(s.w)}`;if(s.duw&&!s.ev.length)p+=". Miesta sa nemenia."}
    else{t=s.ok?`${meno(s.ok)} má správnu odpoveď!`:"Nikto neuhádol";p=s.w?`Slovo bolo: ${esc(s.w)}`:"";if(!s.ok)p+=(p?". ":"")+"Nikto sa neposúva."}
    if(chodia)return `<h2>${t}</h2>${p?`<p>${p}</p>`:""}${vrat()}`;
    return `<h2>${t}</h2>${p?`<p>${p}</p>`:""}`+s.ev.map((e,i)=>{const n=e.b-e.a;let x;
      if(e.k==="sw")x="si vymieňa miesto a je na políčku "+e.c;
      else if(e.k==="pad")x="sa vracia o "+kroky(e.a-e.b)+" a skúsi to znova";
      else x=(n?`ide o ${kroky(n)} dopredu`:"zostáva na mieste")+(i===0&&s.dbl?" (dvojité body)":"");
      const pk=popis(e.k,s.sv),nove=["lan","med","del","vln","dier","ufo","dar","lad"].includes(e.k)&&(DAR[e.g]||(e.s?`Miesto si vymieňa ${meno(e.s)}.`:e.c!==e.b?`Teraz je na políčku ${e.c}.`:"Zostáva tam."));return `<div class="udalost">${fig(P(e.i).c)}<p><b>${meno(e.i)}</b> ${x}.${pk?` <b>${pk[0]}.</b> ${e.bl?"Štít zafungoval.":nove?nove:e.k==="fin"?"Čaká finálové slovo!":e.k==="duel"&&!s.pl.some(o=>o.i!==e.i&&o.p>P(e.i).p)?"Pred tebou nikto nie je, súboj sa nekoná.":pk[1]}`:""}</p></div>`}).join("")+
      (rola==="host"||moji().length?`<div class="${smieSpat()?"koniec":"stlpec"}">${vrat()}${tl("dalej","Ďalej","hl")}</div>`:"")}
  case"fin0":{const f=s.fin,v=moj(f.by);
    if(v&&odkryte==="fin"+s.kolo)return `<h2 class="velke">${esc(s.w)}</h2><p>Téma: ${esc(TEMY[f.t].n)}. Zapamätaj si slovo. ${meno(f.p)} sa bude pýtať, ty odpovedáš áno alebo nie.</p>${tl("fin","Začať finále","hl")}`;
    return `<h2>${meno(f.p)} je v cieli!</h2><p>Na výhru treba uhádnuť finálové slovo z témy ${esc(TEMY[f.t].n)}. Ak to nevyjde, ide o ${Hra.PAD} políčka späť.</p>`+(v?`<p>Slovo uvidí iba ${meno(f.by)}.</p>${tl("odkryfin",`Som ${meno(f.by)}, ukáž mi slovo`,"hl")}`:caka(f.by,`Slovo si práve pozerá ${meno(f.by)}.`))}
  case"du0": return `<h2>Súboj: ${meno(s.du.a)} proti ${meno(s.du.b)}</h2><p>Uvidíte prehádzané písmená. Kto skôr povie správne slovo, vyhráva. Ak to bude ${meno(s.du.a)}, vymenia si miesta.</p>${tl("du","Ukázať písmená","hl")}`;
  case"du": return `<h2 class="stred">Aké je to slovo?</h2><p class="stred">Téma: ${esc(TEMY[s.du.t].n)}</p><div class="pismena" aria-label="Prehádzané písmená">${[...s.du.sc].map(x=>`<b>${esc(x)}</b>`).join("")}</div>${tl("dustop","Niekto to povedal","hl")}`;
  case"du1": return `<p>Správne slovo je</p><h2 class="velke">${esc(s.w)}</h2><p>Kto ho povedal skôr?</p>${vyber("duwin",[P(s.du.a),P(s.du.b)])}${tl("duwin","Nikto z nich","tich","")}`;
  case"win": return `<h2 class="velke">Vyhráva ${meno(s.win)}!</h2><p>Finálové slovo bolo: ${esc(s.w)}</p><ul class="hraci">${[...s.pl].sort((a,b)=>(b.i===s.win)-(a.i===s.win)||b.p-a.p).map((p,i)=>`<li>${fig(p.c)}<span>${i+1}. ${esc(p.n)}<small>${slovB(p.u||0)}</small></span><span>${p.i===s.win?"cieľ":"políčko "+p.p}</span></li>`).join("")}</ul>${rola==="host"?tl("znova","Hrať znova","hl")+tl("sien","Sieň slávy","tich"):`<p>Novú hru spustí hlavný telefón.</p>`}`;
  }return"";
}
let bolo="";
function kresli(){
  if(s&&s.ph==="res"){if(poslKolo!==evKluc()){poslKolo=evKluc();chodia=s.ev.length>0}}else chodia=false;
  app.className=(ekran==="hra"&&s?"hra":"domov")+(tv?" tv":"");
  let h;
  if(ekran!=="hra")h=domovHtml();
  else if(!s)h=`<h2>${sietStav==="caka"?"Pripájam sa k hre "+esc(kod):"Hra "+esc(kod)+" sa nenašla"}</h2><p>${sietStav==="caka"?"Chvíľu to potrvá…":sietStav==="ucet"?"Na pripojenie treba byť prihlásený v Claude a mať pozvánku na túto stránku.":"Skontroluj kód a či je hra na hlavnom telefóne otvorená."}</p>${sietStav==="caka"?"":tl("domov","Skúsiť znova","hl")}`;
  else h=(rola==="hrac"&&!spojene?`<p>Spojenie s hlavným telefónom vypadlo. Skúšam to znova…</p>`:"")+(s.ph==="lobby"?lobby():rola==="hrac"&&!tv&&!moji().length?`<h2>Hra už beží</h2>${pridaj("Pridaj sa. Tvoje meno")}${tl("tv",`${IKTV}Toto je televízor, ukáž len mapu`,"tich sken")}`:kolo());
  if(h!==bolo){
    const st={},a=document.activeElement?.id,sc=$("#figury")?.scrollLeft;panel.querySelectorAll("input").forEach(e=>st[e.id]=e.value);
    const y=panel.scrollTop,kl=s?.ph+"|"+s?.kolo+ekran; panel.innerHTML=h;bolo=h;if(tv)panel.querySelectorAll("button:not(.tema)").forEach(e=>e.remove());
    panel.querySelectorAll("input").forEach(e=>{if(st[e.id])e.value=st[e.id]}); if(sc)$("#figury")&&($("#figury").scrollLeft=sc);
    if(a&&a!=="menu"&&$("#panel #"+a))$("#"+a).focus({preventScroll:true});
    panel.scrollTop=kl===poslKluc?y:0;poslKluc=kl;
  }
  if(s&&ekran==="hra"){
    $("#lista").innerHTML=s.pl.map(p=>`<div class="${p.i===s.who&&s.ph!=="lobby"?"on":""}">${fig(p.c)}<span>${esc(p.n)}</span><b>${p.p}</b>${p.x2?"<i>×2</i>":""}${p.sh?"<i>štít</i>":""}${p.sk?'<i class="zle">spí</i>':""}${p.ht?'<i class="zle">½ času</i>':""}</div>`).join("");
    if(s.ph==="tema")$("#lista .on")?.scrollIntoView({inline:"center",block:"nearest"});
  }
  $("#spat").hidden=!(ekran==="hra"&&smieSpat()&&s.ph!=="res"&&s.ph!=="lobby");
  // hráč na rade stojí veľký na okraji panela
  const v=M3&&s&&ekran==="hra"&&!(rola==="hrac"&&!moji().length)?{tema:s.who,slovo:moj(s.who)?s.who:"",fin0:s.fin?.p,win:s.win}[s.ph]:"",hr=$("#hrdina");hr.hidden=!v;$("#spodok").classList.toggle("sh",!!v);if(v){const c=P(v).c;hr.style.backgroundPosition=`${(c%8)/7*100}% ${Math.floor(c/8)%4/3*100}%`}posunute();
  mapa();
  const k=$("#konf"),win=s?.ph==="win";if(k&&win&&!k.innerHTML)k.innerHTML=Array.from({length:34},(_,i)=>`<g transform="translate(${(i*73)%400} 0)"><rect class="kvapka" style="animation-delay:${-(i%13)*.21}s" width="8" height="12" rx="2" fill="${FARBY[i%8]}"/></g>`).join("");else if(k&&!win)k.innerHTML="";
  hodiny();
}
const posunute=()=>$("#spodok").classList.toggle("dole",panel.scrollTop>6);
panel.addEventListener("scroll",posunute,{passive:true});
let poslS=-1;
function hodiny(){
  const e=$("#cas"),o=$("#hodiny"),ma=!!s?.tm&&["had","fin","du","bl"].includes(s.ph);o.hidden=!ma;$("#spodok").classList.toggle("ma",ma);if(!ma)return;const l=bezi?Math.max(0,koniecCasu-Date.now()):s.tm.left,sek=Math.ceil(l/1000);
  e.textContent=Math.floor(sek/60)+":"+String(sek%60).padStart(2,"0");o.classList.toggle("malo",sek<=20);o.style.setProperty("--p",l/s.tm.max);
  if(bezi&&sek<=10&&sek>0&&sek!==poslS)hraj.tik();poslS=sek;
}
setInterval(()=>{ if(rola==="host"&&g){if(Hra.tik(g)){uloz();zverejni()}else if(siet&&g.tm?.run&&Date.now()-casPub>5000){casPub=Date.now();siet.posli(vonS())}} hodiny()},200);

/* ---------- pravidlá a menu ---------- */
let potvrd="";
function menu(){
  okno.hidden=false;okno.innerHTML=`<div>${tl("zavri","Zavrieť","zlte")}
  <h2>Ako sa hrá</h2>
  <p>Hráč na ťahu si vyberie jednu z troch tém a myslí na slovo. Ostatní sa pýtajú otázky, na ktoré odpovedá iba áno alebo nie. Na uhádnutie majú 3 minúty.</p>
  <p>Kto uhádne, ide o 1, 2 alebo 3 políčka podľa obtiažnosti. Hráč, ktorý si slovo myslel, ide o 1. Ak nikto neuhádne, nikto sa nepohne.</p>
  <p>Kto prvý príde do cieľa a uhádne finálové slovo, vyhráva. Ak ho neuhádne, vráti sa o ${Hra.PAD} políčka.</p>
  <p>Občas príde bleskové kolo. Hráč na ťahu minútu opisuje slová a ostatní hádajú nahlas. Každé uhádnuté slovo je políčko dopredu, najviac ${Hra.BLESK_MAX}. Hráč, ktorý opisuje, ide o 1.</p>
  <p>Ťukli ste zle? Tlačidlo Krok späť vráti posledné kroky aj panáčikov.</p>
  <h2>${s?`Políčka na mape ${MAPY[s.sv||"tatry"][0]}`:"Políčka na mapách"}</h2><ul class="leg">${Object.keys(POLE).filter(k=>!s||!Object.entries(Hra.SVETY).some(([m,z])=>m!==(s.sv||"tatry")&&z.includes(k))).map(k=>[k,popis(k,s?.sv)]).map(([k,v])=>`<li>${ikona(k)}<span><b>${v[0]}.</b> ${v[1]}</span></li>`).join("")}</ul>
  <p>Ak ťa políčko posunie na ďalšie, to už neplatí.</p><p>Je vás veľa? Hrajte v tímoch, každý tím má jedného panáčika.</p>
  ${plocha()}<h2>Nastavenia</h2>${tl("zvuk",zvuk?"Vypnúť zvuky":"Zapnúť zvuky","tich")}
  ${rola==="host"&&s?.ph!=="lobby"&&s?.ph!=="win"?tl("skip","Preskočiť toto kolo","tich")+`<p>Odobrať hráča</p><div class="vyber">${s.pl.map(p=>`<button data-a="von" data-v="${p.i}">${fig(p.c)}<span>${esc(p.n)}</span></button>`).join("")}</div>`:""}
  ${rola?tl("koniec",potvrd==="koniec"?"Naozaj odísť z hry?":"Odísť z hry","zle"):""}</div>`;
}
const vstup=()=>{const n=$("#meno").value.trim();if(!n){hlas("Najprv napíš meno.");$("#meno").focus();return}
  zapamataj(n,cHrac);urob({t:"join",p:nid(),n,c:cHrac});$("#meno").value="";cHrac=(cHrac+1)%PANACI;bolo="";if(rola==="host")kresli()};
document.addEventListener("submit",e=>{e.preventDefault();const f=e.target.id;
  if(f==="fpridaj")vstup();
  if(f==="fkod"){const k=$("#kod").value.trim();/^[a-z]{4}$/i.test(k)?pripoj(k):hlas("Kód má štyri písmená.")}
  if(f==="fvlastne")urob({t:"slovo",v:$("#vlastne").value,own:1})});
document.addEventListener("input",e=>{if(e.target.id==="kod"&&/^[a-z]{4}$/i.test(e.target.value.trim()))pripoj(e.target.value.trim())});
document.addEventListener("click",e=>{
  const pk=e.target.closest("[data-pole]");if(pk){const d=popis(pk.dataset.pole,s?.sv);if(d)hlas(`${d[0]}. ${d[1]}`);return}
  const b=e.target.closest("[data-a]");if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v;
  if(!["koniec","von","spat","zmazslavu"].includes(a))potvrd="";
  const ak={
    nova:()=>zalozit(true),pokracuj,domov,menu,siet:otvorSiet,
    figura(){cHrac=+v;if(M3)Ludia.stiahni(cHrac);kresli()},len:()=>urob({t:"len",v:+v}),start:()=>urob({t:"start"}),
    von(){if(!okno.hidden&&potvrd!==v){potvrd=v;hlas("Ťukni ešte raz a hráč odíde z hry.");return}potvrd="";urob({t:"leave",p:v});okno.hidden=true},
    tema:()=>urob({t:"tema",v:+v}),slovo:()=>urob({t:"slovo",v}),vlastne(){vlastne=v==="1"?s.kolo:false;kresli()},
    odkry(){odkryte="slovo"+s.kolo;kresli()},odkryfin(){odkryte="fin"+s.kolo;kresli()},
    ano:()=>urob({t:"ano",p:v}),nie:()=>urob({t:"nie"}),nikto:()=>urob({t:"nikto"}),buzz:()=>urob({t:"buzz",p:v}),
    dalej:()=>urob({t:"dalej",k:s.kolo}),blesk:()=>urob({t:"blesk"}),blok(){hraj.dobre();urob({t:"blok",p:v,k:s.bl.p})},blnie:()=>urob({t:"blnie",k:s.bl.p}),svet(){sklad.daj_do("svet",v);urob({t:"svet",v})},fin:()=>urob({t:"fin"}),du:()=>urob({t:"du"}),dustop:()=>urob({t:"dustop"}),duwin:()=>urob({t:"duwin",v}),
    spat(){if(!s?.sp)return;if(bezi&&potvrd!=="spat"+s.sp.n){potvrd="spat"+s.sp.n;hlas("Čas beží. Ťukni ešte raz a vrátiš posledný krok.");return}potvrd="";urob({t:"spat",k:s.sp.n})},
    znova:()=>urob({t:"znova"}),skip(){okno.hidden=true;urob({t:"skip"})},znamy(){const h=(sklad.daj("hraci")||[]).find(x=>x[0]===v);if(!h)return;zapamataj(...h);urob({t:"join",p:nid(),n:h[0],c:h[1]});bolo="";if(rola==="host")kresli()},sien,zmazslavu(){if(potvrd!=="zmazslavu"){potvrd="zmazslavu";sien();return}potvrd="";sklad.daj_do("slava",[]);sien()},async instal(){const e=instal;instal=null;await e?.prompt();okno.hidden=true},
    zavri(){potvrd="";zavriKameru();okno.hidden=true},sken:skenuj,tvnavod,async tv(){tv=true;bolo="";document.documentElement.requestFullscreen?.().catch(()=>{});svet();kresli();if(!qrSvg){qrSvg=await Siet.qr(odkaz()).catch(()=>"");bolo="";kresli()}},prehlad:()=>nastavPrehlad(!prehlad),
    zvuk(){zvuk=!zvuk;sklad.daj_do("zvuk",zvuk);menu()},
    koniec(){if(potvrd!=="koniec"){potvrd="koniec";const y=okno.scrollTop;menu();okno.scrollTop=y;return}potvrd="";
      if(rola==="hrac")moji().forEach(p=>urob({t:"leave",p:p.i}));setTimeout(domov,rola==="hrac"?400:0)},
    async kopir(){try{await navigator.clipboard.writeText(odkaz());hlas("Odkaz je skopírovaný.")}catch{hlas(odkaz())}}
  }[a];ak?.()});
// Slovo je vidno len počas držania.
const skry=()=>document.querySelectorAll("[data-drz].vid").forEach(b=>{b.classList.remove("vid");b.textContent="Podrž a uvidíš slovo"});
const ukaz=b=>{b.classList.add("vid");b.textContent=b.dataset.drz};
document.addEventListener("pointerdown",e=>{const b=e.target.closest("[data-drz]");if(b)ukaz(b)});
for(const u of["pointerup","pointercancel","blur"])addEventListener(u,skry);
document.addEventListener("keydown",e=>{const b=e.target.closest?.("[data-drz]");if(b&&e.key===" "&&!e.repeat)ukaz(b);if(e.key==="Escape"){zavriKameru();okno.hidden=true}});
document.addEventListener("keyup",skry);
document.addEventListener("contextmenu",e=>{if(e.target.closest("button"))e.preventDefault()});

/* ---------- štart ---------- */
if(M3)document.fonts?.load('800 40px "Baloo 2"').then(()=>{mapaKluc="";mapa()},()=>{});
const zHash=()=>/^#(?:hra|tv)-([a-z]{4})$/i.exec(location.hash)?.[1];
addEventListener("hashchange",()=>{const k=zHash();if(k&&!rola)pripoj(k)});
const h=window.claude?.hot; h?.snapshot?.(()=>rola==="host"?{g,kod}:rola==="hrac"?{pr:kod}:{});
const start=d=>{ if(d?.g){sklad.daj_do("hra",{g:d.g,kod:d.kod,cas:Date.now()});g=d.g;kod=d.kod;rola="host";ekran="hra";zverejni();if(kod)otvorSiet();return}
  const k=d?.pr||zHash(); k&&sklad.daj("hra")?.kod!==k.toUpperCase()?pripoj(k):kresli()};
h?.ready?h.ready(start):start(h?.data);
if("serviceWorker"in navigator&&location.protocol==="https:"&&!Siet.vClaude())navigator.serviceWorker.register("sw.js").catch(()=>{});
navigator.storage?.persist?.().catch(()=>{});
}
