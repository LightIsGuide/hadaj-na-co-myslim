// 3D mapa: svet, políčka, panáčikovia a kamera. Bez WebGL ostáva kreslená mapa z kresby.js.
const Mapa3D=(()=>{
if(!window.THREE)return null;
const T=THREE,S=2.1,V=1.25,klud=matchMedia("(prefers-reduced-motion:reduce)").matches;
const SIRKA={15:4,20:6,30:7};
const C=h=>new T.Color(h);
let R,scena,kam,svetlo,platno,svet=null,cb={};
const zet=new Map(),dlazby=[],hyb=[],castice=[];
let len=0,cesta=[],ciel=new T.Vector3(),stred=new T.Vector3(),vzd=24,vzdC=24,volne=0,celok=false,aktiv="",uvod=true,bezi=false,naposledy=0,yaw=Math.PI/4,yawC=yaw;
let sem=7;const rnd=()=>{sem=(sem*16807)%2147483647;return sem/2147483647};

/* ---------- stavebnica: všetko nehybné sa spojí do jedného telesa ---------- */
let kopa=[];
const M4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
let rod=new T.Matrix4();
function daj(g,f,m,ostre){let q=g.index?g.toNonIndexed():g.clone();q.applyMatrix4(m?rod.clone().multiply(m):rod);if(ostre)q.computeVertexNormals();
  const n=q.attributes.position.count,a=new Float32Array(n*3);
  if(typeof f==="function"){const p=q.attributes.position;for(let i=0;i<n;i+=3){const c=f((p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,i);for(let j=0;j<3;j++)c.toArray(a,(i+j)*3)}}
  else{const c=C(f);for(let i=0;i<n;i++)c.toArray(a,i*3)}
  kopa.push([q.attributes.position.array,q.attributes.normal.array,a])}
function zlej(mat){const n=kopa.reduce((s,k)=>s+k[0].length,0),g=new T.BufferGeometry();
  ["position","normal","color"].forEach((m,j)=>{const a=new Float32Array(n);let o=0;for(const k of kopa){a.set(k[j],o);o+=k[j].length}g.setAttribute(m,new T.BufferAttribute(a,3))});
  kopa=[];const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;return o}
const v=(m,f)=>{const s=rod.clone();rod.multiply(m);f();rod=s};
const kes=new Map(),ulozG=(k,f)=>{if(!kes.has(k))kes.set(k,f());return kes.get(k)};
function rgeo(w,h,d,r=.12){return ulozG("r"+[w,h,d,r],()=>{const b=Math.min(r*.6,h*.4),W=w/2-b,D=d/2-b,q=Math.max(.01,r-b*.3),s=new T.Shape();
  s.moveTo(-W+q,-D);s.lineTo(W-q,-D);s.quadraticCurveTo(W,-D,W,-D+q);s.lineTo(W,D-q);s.quadraticCurveTo(W,D,W-q,D);s.lineTo(-W+q,D);s.quadraticCurveTo(-W,D,-W,D-q);s.lineTo(-W,-D+q);s.quadraticCurveTo(-W,-D,-W+q,-D);
  const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:4});g.rotateX(-Math.PI/2);g.translate(0,b,0);return g})}
const kv=ulozG("kv",()=>new T.BoxGeometry(1,1,1)),gu=ulozG("gu",()=>new T.SphereGeometry(1,14,10)),gum=ulozG("gum",()=>new T.IcosahedronGeometry(1,1));
const box=(w,h,d,f,x,y,z,ry=0,rx=0,rz=0)=>daj(kv,f,M4(x,y+h/2,z,rx,ry,rz,w,h,d));
const rbox=(w,h,d,f,x,y,z,ry=0,r)=>daj(rgeo(w,h,d,r),f,M4(x,y,z,0,ry));
const valec=(a,b,h,f,x,y,z,n=14,ostre)=>daj(ulozG("v"+[a,b,h,n],()=>new T.CylinderGeometry(a,b,h,n)),f,M4(x,y+h/2,z),ostre);
const gula=(r,f,x,y,z,sy=1)=>daj(gu,f,M4(x,y,z,0,0,0,r,r*sy,r));
const kamen=(r,f,x,y,z,sy=.8)=>daj(gum,f,M4(x,y,z,rnd()*3,rnd()*6,0,r,r*sy,r),true);
const kosos=(s,f,x,y,z,ry=0)=>daj(kv,f,M4(x,y,z,0,ry,Math.PI/4,s,s,.04));
function strecha(w,h,d,f,x,y,z,ry=0,stit){            // sedlová strecha, hrebeň pozdĺž x
  const g=ulozG("s"+[w,h,d],()=>{const s=new T.Shape();s.moveTo(-d/2,0);s.lineTo(d/2,0);s.lineTo(d/2,.08);s.lineTo(0,h);s.lineTo(-d/2,.08);const e=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});e.translate(0,0,-w/2);e.rotateY(Math.PI/2);return e});
  daj(g,f,M4(x,y,z,0,ry));if(stit){const g2=ulozG("t"+[w,h,d],()=>{const s=new T.Shape();s.moveTo(-d/2+.14,0);s.lineTo(d/2-.14,0);s.lineTo(0,h-.1);const e=new T.ExtrudeGeometry(s,{depth:w+.03,bevelEnabled:false});e.translate(0,0,-w/2-.015);e.rotateY(Math.PI/2);return e});daj(g2,stit,M4(x,y,z,0,ry))}}

/* ---------- predmety ---------- */
function smrek(x,y,z,s=1,sneh){v(M4(x,y,z,0,rnd()*6,0,s),()=>{valec(.1,.14,.4,"#6b3c22",0,0,0,7);
  const f=["#1f7a4a","#279058","#1b6b46"][Math.floor(rnd()*3)];[[.78,.9,.3],[.6,.8,.8],[.4,.75,1.28]].forEach(([r,h,b])=>{valec(.02,r,h,f,0,b,0,9,true);if(sneh)valec(.015,r*.62,h*.62,"#f6fbff",0,b+h*.4,0,9,true)})})}
function strom(x,y,z,s=1,f="#7cc243"){v(M4(x,y,z,0,rnd()*6,0,s),()=>{valec(.1,.15,.75,"#7a4627",0,0,0,8);gula(.56,f,0,1.1,0);gula(.4,f,.36,.92,.12);gula(.38,f,-.3,.95,.2);gula(.34,C(f).offsetHSL(0,0,.07).getStyle(),.05,1.45,.1)})}
function ker(x,y,z,s=1,f="#5fae3b"){gula(.32*s,f,x,y+.18*s,z);gula(.24*s,f,x+.25*s,y+.14*s,z+.08*s);gula(.22*s,f,x-.22*s,y+.13*s,z+.1*s)}
function kvet(x,y,z){const f=["#ff5d7d","#ffd23f","#ffffff","#b77bff"][Math.floor(rnd()*4)];valec(.02,.02,.16,"#3f8f2e",x,y,z,5);gula(.075,f,x,y+.2,z,.6)}
function drevenica(x,y,z,ry=0,w=2.1){v(M4(x,y,z,0,ry),()=>{
  rbox(w+.2,.22,1.72,"#b9b2a6",0,0,0,0,.08);rbox(w,1.02,1.5,"#5a2e1a",0,.18,0,0,.06);
  for(let i=0;i<4;i++)box(w+.03,.03,1.53,"#46210f",0,.38+i*.2,0);
  const b="#fff8ea";                                    // biele čičmianske ornamenty
  for(let i=0;i<7;i++){const a=-w/2+.17+i*(w-.34)/6;kosos(.11,b,a,1.08,.765);kosos(.09,b,a,.3,.765)}
  for(let i=0;i<5;i++){const a=-.6+i*.3;kosos(.11,b,w/2+.015,1.08,a,Math.PI/2);kosos(.09,b,w/2+.015,.3,a,Math.PI/2)}
  for(const a of[-.62,.62]){box(.38,.36,.05,b,a*w/2.1,.52,.76);box(.29,.27,.06,"#ffd667",a*w/2.1,.565,.765)}
  box(.36,.62,.05,b,0,.2,.76);box(.28,.56,.06,"#c8263f",0,.2,.77);
  box(.05,.36,.38,b,w/2,.52,0);box(.06,.27,.29,"#ffd667",w/2+.005,.565,0);
  strecha(w+.42,.95,2,"#8a4b2a",0,1.18,0,0,"#6b3820");box(w+.46,.07,.16,"#a96238",0,2.08,0);
  kosos(.16,b,w/2+.23,1.5,0,Math.PI/2);kosos(.1,b,w/2+.23,1.32,-.28,Math.PI/2);kosos(.1,b,w/2+.23,1.32,.28,Math.PI/2);
  box(.24,.6,.24,"#d9d2c5",-.55,1.62,-.3);box(.3,.08,.3,"#a49b8c",-.55,2.2,-.3)})}
function kostol(x,y,z){v(M4(x,y,z),()=>{rbox(1.5,1.35,2.3,"#fff4dc",0,0,-.5,0,.06);strecha(2.5,.95,1.8,"#d0472f",0,1.3,-.5,Math.PI/2,"#fff4dc");
  rbox(1.05,2.7,1.05,"#fffaf0",0,0,1,0,.06);box(1.13,.1,1.13,"#e5c99a",0,2.62,1);valec(.02,.82,1.35,"#d0472f",0,2.7,1,4,true);gula(.1,"#ffcf3a",0,4.1,1);box(.05,.4,.05,"#ffcf3a",0,4.15,1);box(.24,.05,.05,"#ffcf3a",0,4.37,1);
  valec(.26,.26,.06,"#6b3820",0,0,0,16);daj(ulozG("hod",()=>new T.CylinderGeometry(.27,.27,.06,18)),"#ffffff",M4(0,2.12,1.53,Math.PI/2));box(.04,.17,.03,"#35170d",0,2.12,1.57);box(.13,.04,.03,"#35170d",.05,2.1,1.57);
  box(.42,.75,.06,"#7a4324",0,0,1.52);for(const a of[-1.1,-.4]){box(.06,.6,.24,"#7fc7ea",.76,.45,a)}})}
function domMesto(x,y,z,f,h=1.9,ry=0){v(M4(x,y,z,0,ry),()=>{rbox(1.24,h,1.35,f,0,0,0,0,.05);const b="#fff8ea";box(1.3,.1,1.41,b,0,h-.08,0);strecha(1.42,.8,1.36,"#cf5436",0,h,0,Math.PI/2,f);
  box(.42,.62,.05,b,-.25,0,.68);box(.32,.54,.06,"#7a3b22",-.25,0,.685);box(.42,.42,.05,b,.3,.2,.68);box(.33,.33,.06,"#8fd4f2",.3,.245,.685);
  for(let r=.88;r<h-.4;r+=.6)for(const a of[-.32,.32]){box(.33,.4,.05,b,a,r,.68);box(.24,.31,.06,"#8fd4f2",a,r+.045,.685);box(.05,.4,.33,b,.62,r,a);box(.06,.31,.24,"#8fd4f2",.625,r+.045,a);box(.36,.09,.12,"#e4506a",a,r-.07,.73)}})}
function stanok(x,y,z,f="#e23b54",ry=0){v(M4(x,y,z,0,ry),()=>{for(const a of[-.6,.6])for(const b of[-.4,.4])valec(.04,.04,1.25,"#8a5a34",a,0,b,6);rbox(1.35,.55,.75,"#c98a4b",0,0,.05,0,.05);
  for(let i=0;i<6;i++)box(.25,.07,1.15,i%2?"#fffaf0":f,-.625+i*.25,1.22,.05,0,.28);
  for(let i=0;i<9;i++)gula(.1,["#ff8c2e","#e0342f","#7cc243"][i%3],-.48+(i%5)*.24,.62,-.02+Math.floor(i/5)*.24)})}
function fontana(x,y,z){valec(1.02,1.1,.34,"#cfd3da",x,y,z,20);valec(.88,.88,.03,"#4cc4ec",x,y+.33,z,20);valec(.14,.2,.8,"#e6e9ee",x,y+.3,z,10);valec(.45,.12,.16,"#cfd3da",x,y+1.02,z,14);valec(.37,.37,.03,"#7bdcf7",x,y+1.17,z,14);gula(.13,"#ffcf3a",x,y+1.3,z)}
function lampa(x,y,z){valec(.035,.06,1.5,"#2d4a43",x,y,z,8);gula(.15,"#fff0a8",x,y+1.6,z);valec(.02,.17,.13,"#2d4a43",x,y+1.7,z,8)}
function plot(x,y,z,n,ry=0){v(M4(x,y,z,0,ry),()=>{for(let i=0;i<=n;i++)box(.1,.5,.1,"#a86b3c",i*.6,0,0);for(const h of[.15,.33])box(n*.6,.07,.05,"#bd7d49",n*.3,h,0)})}
function studna(x,y,z){valec(.44,.48,.5,"#b7b2ab",x,y,z,12,true);valec(.34,.34,.02,"#2c7fb0",x,y+.49,z,12);for(const a of[-.38,.38])box(.08,1.1,.08,"#7a4627",x+a,y+.3,z);strecha(1.1,.42,.95,"#a2522f",x,y+1.35,z);daj(ulozG("hr",()=>new T.CylinderGeometry(.07,.07,.7,8)),"#8a5a34",M4(x,y+1.1,z,0,0,Math.PI/2))}
function kopka(x,y,z,s=1){v(M4(x,y,z,0,0,0,s),()=>{valec(.52,.6,.55,"#efc249",0,0,0,12);gula(.53,"#f5cf5c",0,.53,0,.85);valec(.03,.03,.45,"#8a5a34",0,.85,0,5)})}
function hrad(x,y,z,s=1){v(M4(x,y,z,0,0,0,s),()=>{const k="#ddd2bd",t="#cbbda4",str="#c2452f";
  daj(ulozG("sk1",()=>{const g=new T.CylinderGeometry(2.1,3.1,1.7,11,2).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.sin(p.getX(i)*5.1+p.getY(i)*3.7)*.16;p.setX(i,p.getX(i)+a);p.setZ(i,p.getZ(i)-a*.7)}return g}),(h,i)=>C(i%4?"#a59e94":"#948c82"),M4(0,.85,0),true);
  valec(2.05,2.12,.14,"#7fbf4d",0,1.66,0,11,true);
  const mur=(w,h,x,z,ry)=>v(M4(x,1.75,z,0,ry),()=>{box(w,h,.3,k,0,0,0);for(let i=-w/2+.12;i<w/2;i+=.32)box(.17,.17,.32,k,i,h,0)});
  mur(2.4,.85,0,1.3,0);mur(2.4,.85,1.3,0,Math.PI/2);mur(2.4,.85,0,-1.3,0);mur(2.4,.85,-1.3,0,Math.PI/2);
  const veza=(x,z,r,h,sp)=>{valec(r,r*1.08,h,t,x,1.7,z,12);valec(r*1.2,r*1.05,.25,k,x,1.7+h,z,12);if(sp){valec(.02,r*1.3,r*2.3,str,x,1.95+h,z,12);valec(.02,.02,.5,"#7a4627",x,1.9+h+r*2.3,z,4);box(.36,.2,.03,"#ffcf3a",x+.19,2.18+h+r*2.3,z)}else for(let i=0;i<8;i++){const a=i*Math.PI/4;box(.15,.17,.15,k,x+Math.cos(a)*r*1.05,1.95+h,z+Math.sin(a)*r*1.05)}box(.1,.32,.06,"#4b3a2c",x,2.2+h*.4,z+r*1.03);box(.06,.32,.1,"#4b3a2c",x+r*1.03,2.2+h*.4,z)};
  veza(1.3,1.3,.42,1.35);veza(-1.3,1.3,.46,1.75,1);veza(1.3,-1.3,.46,1.75,1);veza(-1.3,-1.3,.42,1.4);veza(-.35,-.35,.72,2.5,1);
  rbox(1.2,1.25,.9,"#efe5d0",.45,1.7,.25,0,.04);strecha(1.35,.6,1.05,str,.45,2.93,.25,0,"#efe5d0");
  box(.62,.72,.1,"#6b3f24",0,1.75,1.43)})}
function stit(x,y,z,r,h,seme){                         // zasnežený tatranský štít
  const g=new T.ConeGeometry(r,h,9,6).toNonIndexed(),p=g.attributes.position,k=(a,b,c)=>{const n=Math.sin(a*12.9+b*78.2+c*37.7+seme)*43758.5;return n-Math.floor(n)-.5};
  for(let i=0;i<p.count;i++){const a=+p.getX(i).toFixed(3),b=+p.getY(i).toFixed(3),c=+p.getZ(i).toFixed(3),u=(b+h/2)/h;if(u<.98&&u>.01){p.setXYZ(i,a+k(a,b,c)*r*.27,b+k(c,a,b)*h*.09,c+k(b,c,a)*r*.27)}}
  daj(g,(yy,i)=>{const u=(yy-y)/h,n=Math.abs(k(i,seme,1));return C(u>.44+n*.24?(n>.28?"#e4f0fb":"#ffffff"):u>.3?(n>.25?"#7d8fae":"#6b7e9f"):(n>.25?"#66799a":"#5a6c8d"))},M4(x,y+h/2,z,0,seme),true)}
function chata(x,y,z,ry=0){v(M4(x,y,z,0,ry),()=>{rbox(1.7,.45,1.4,"#9a958e",0,0,0,0,.05);rbox(1.62,.8,1.32,"#b06a38",0,.42,0,0,.05);strecha(2.1,1.1,1.95,"#b5352f",0,1.15,0,0,"#b06a38");strecha(2.14,1.16,1.99,"#f8fcff",0,1.27,0);for(const a of[-.45,.45]){box(.36,.34,.05,"#fff8ea",a,.65,.67);box(.27,.25,.06,"#ffd667",a,.695,.675)}box(.32,.6,.05,"#5a2e1a",0,.3,.69)})}
function medved(x,y,z,ry){v(M4(x,y,z,0,ry,0,.8),()=>{const f="#8a5230";gula(.42,f,0,.5,0,.95);gula(.3,f,0,.98,.2);gula(.1,f,-.2,1.22,.16);gula(.1,f,.2,1.22,.16);gula(.14,"#d9a878",0,.92,.44,.8);gula(.05,"#22110a",0,.97,.57);gula(.04,"#22110a",-.11,1.06,.45);gula(.04,"#22110a",.11,1.06,.45);for(const a of[-.22,.22]){gula(.15,f,a,.14,.2);gula(.13,f,a*1.6,.55,.25)}})}
function hrib(x,y,z,s=1){valec(.07*s,.1*s,.26*s,"#fff1da",x,y,z,8);gula(.21*s,"#e0342f",x,y+.26*s,z,.7);gula(.045*s,"#fff",x+.1*s,y+.38*s,z+.06*s);gula(.045*s,"#fff",x-.05*s,y+.37*s,z+.12*s)}

/* ---------- svet ---------- */
const bod=(cx,cz,y=0)=>new T.Vector3(cx*S,y,-cz*S);
function trasa(n){
  const W=SIRKA[n],b=[];let r=0,x=0,s=1;
  while(b.length<=n){for(let i=0;i<W&&b.length<=n;i++){b.push({x,z:r*3,y:r*V,r});if(i<W-1)x+=s}
    for(let k=1;k<3&&b.length<=n;k++)b.push({x,z:r*3+k,y:(r+k/3)*V,r,sp:1});r++;s=-s}
  return b}
const PASY=["#e8443f","#f59b23","#2f9e57","#4a7fe0"];
const IKF={fwd:"#ffc928",x2:"#ffc928",shield:"#ffc928",again:"#ffc928",back:"#e0304f",skip:"#e0304f",half:"#e0304f",duel:"#2f6fe0"};
function lice(k,n,pas){
  const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d"),f=IKF[k]||"#fff6df",tm="#3a1a0e";
  x.fillStyle=f;x.fillRect(0,0,256,256);
  if(k&&k!=="fin"&&k!=="start"){x.strokeStyle="#ffffffaa";x.lineWidth=9;x.strokeRect(20,20,216,216)}
  else{x.fillStyle=pas;x.fillRect(0,196,256,60);x.fillStyle=tm;x.fillRect(0,192,256,5);x.strokeStyle="#fffdf8";x.lineWidth=5;x.beginPath();for(let i=0;i<=8;i++)x.lineTo(i*32,i%2?212:240);x.stroke()}
  x.translate(k&&k!=="fin"&&k!=="start"?128:122,k&&k!=="fin"&&k!=="start"?128:102);x.rotate(-Math.PI/4);x.lineCap=x.lineJoin="round";x.textAlign="center";x.textBaseline="middle";
  const text=(t,v,b)=>{x.font=`800 ${v}px Grandstander,"Trebuchet MS",sans-serif`;x.fillStyle=b;x.fillText(t,0,v*.08)};
  if(k==="x2")text("×2",118,tm);else if(k==="duel")text("VS",112,"#fffdf8");else if(k==="start")text("Štart",70,tm);else if(k==="fin")text("Cieľ",72,"#d3204b");
  else if(k){const d=/d="([^"]+)"/.exec(IKONA[k])[1],p=new Path2D(d);x.scale(7.6,7.6);x.strokeStyle=f==="#ffc928"?tm:"#fffdf8";x.lineWidth=3;x.stroke(p)}
  else text(n,112,tm);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

function postav(n,mapa){
  if(svet){scena.remove(svet);svet.traverse(o=>{if(o.isMesh&&!o.userData.kes){o.geometry.dispose();for(const m of[].concat(o.material)){m.map?.dispose();m.dispose()}}})}
  svet=new T.Group();scena.add(svet);dlazby.length=hyb.length=0;kopa=[];rod=new T.Matrix4();sem=11;len=n;
  const W=SIRKA[n],tr=trasa(n),rad=tr[n].r+1,obs=new Set(tr.map(t=>t.x+","+t.z));
  cesta=tr.map(t=>bod(t.x,t.z,t.y+.3));
  const typ=rad===3?["dedina","les","tatry"]:["dedina","mesto","les","tatry"];
  const ZEM={dedina:"#8fd14f",mesto:"#c9c4bb",les:"#4fa84a",tatry:"#eef6fd"},HR={dedina:"#b87a45",mesto:"#a89f92",les:"#8a6a48",tatry:"#8595ad"};
  const x0=-4.6,x1=W+2.3,sx=(x0+x1)/2*S,sw=(x1-x0)*S;
  // terasy
  for(let r=0;r<rad;r++){const t=typ[r],zp=r*3-(r?.62:2.3),zk=r===rad-1?r*3+6:r*3+2.4,d=(zk-zp)*S,z=-(zp+zk)/2*S;
    rbox(sw,r*V+3,d,HR[t],sx,-3.1,z,0,.5);rbox(sw+.12,.34,d+.12,ZEM[t],sx,r*V-.3,z,0,.4);
    if(t==="mesto")for(let i=0;i<70;i++)rbox(.5+rnd()*.3,.05,.45,["#d8d3ca","#bdb7ac","#d0c8ba"][i%3],(x0+.5+rnd()*(W+1.2-x0))*S,r*V+.02,-(zp+.3+rnd()*(zk-zp-.6))*S,0,.05)}
  // potok s vodopádmi vpravo
  const px=(W+1)*S;for(let r=0;r<rad;r++){const zp=r*3-(r?.62:2.3),zk=r===rad-1?r*3+2.2:r*3+2.4,d=(zk-zp)*S,z=-(zp+zk)/2*S;
    box(1.75,.03,d,typ[r]==="tatry"?"#cfe2f1":"#e9d6a4",px,r*V+.035,z);box(1.35,.04,d,"#43b9ea",px,r*V+.045,z);for(let i=0;i<5;i++)box(.34+rnd()*.3,.02,.07,"#c9f1ff",px-.35+rnd()*.7,r*V+.08,z-d/2+rnd()*d);
    box(1.35,V+.06,.1,"#7ad3f5",px,r*V-V,-zp*S+.1);for(const a of[-.4,-.05,.35])box(.12,V,.12,"#ffffff",px+a,r*V-V,-zp*S+.12);for(let i=0;i<5;i++)gula(.2,"#ffffff",px-.5+i*.25,r*V-V+.1,-zp*S+.3,.7)}
  // podstavce políčok
  const roz=S*.965;
  tr.forEach((t,i)=>{const p=cesta[i],h=t.sp?(t.y-t.r*V)+.24:.24;if(i&&i<n)box(S*1.0,h,S*1.0,"#6d4a33",p.x,p.y-.06-h,p.z);
    const k=i===n?"fin":i?mapa[i]||"":"start",g=rgeo(roz,.24,roz,.16),f=IKF[k]||"#fff1d2",vel=i===n?1.25:1;
    const o=new T.Group();o.position.set(p.x,p.y-.2,p.z);o.scale.set(vel,1,vel);
    const t1=new T.Mesh(g,new T.MeshStandardMaterial({color:C(f).multiplyScalar(.82),roughness:.55}));t1.userData.kes=1;t1.castShadow=t1.receiveShadow=true;
    const t2=new T.Mesh(new T.PlaneGeometry(roz-.24,roz-.24),new T.MeshStandardMaterial({map:lice(k,i,PASY[t.r%4]),roughness:.5}));t2.rotation.x=-Math.PI/2;t2.position.y=.243;t2.receiveShadow=true;
    o.add(t1,t2);o.userData={i,k,y:p.y-.2,dr:0};svet.add(o);dlazby.push(o)});
  // hlavné stavby podľa časti krajiny; gx je stĺpec, gz posun v rade
  const mam=[];const L=(r,gx,gz,f,pol=.75)=>{mam.push([gx,r*3+gz,pol]);f(gx*S,r*V+.02,-(r*3+gz)*S)};
  const volno=(gx,gz,o)=>!mam.some(([a,b,c])=>Math.hypot(a-gx,b-gz)<c+o)&&!tr.some(t=>Math.abs(t.x-gx)<.5+o&&Math.abs(t.z-gz)<.5+o)&&Math.abs(gx-W-1)>.55+o*.6;
  for(let r=0;r<rad;r++){const t=typ[r],pr=r%2?0:W-1,o=r%2?1:-1,st=k=>pr+o*k;    // st(k): stĺpec k krokov od spojky
    if(t==="dedina"){L(r,-2.2,.3,(x,y,z)=>drevenica(x,y,z,.25));L(r,st(1.6),1.35,(x,y,z)=>drevenica(x,y,z,0,2));if(W>5)L(r,st(3.6),1.4,(x,y,z)=>studna(x,y,z),.4);L(r,-1.9,1.9,kostol,1.2);
      L(r,1,-1.5,(x,y,z)=>{plot(x-1.5,y,z+.8,7);kopka(x+1.7,y,z)},.9);L(r,3.2,-1.4,(x,y,z)=>stanok(x,y,z,"#e23b54"),.6);
      for(const[a,b]of[[.4,-1.3],[1.1,-1.45],[-3.4,-.8]])ovca(a*S,r*V,-(r*3+b)*S)}
    if(t==="mesto"){[["#ffb84d",2],["#ff8a80",2.45],["#7fc6e8",1.95],["#b7de7a",2.3]].slice(0,W>6?4:3).forEach(([f,h],i)=>L(r,st(1.35+i*.72),1.42,(x,y,z)=>domMesto(x,y,z,f,h),.42));L(r,st(W>6?4.9:4),1.45,fontana,.6);
      L(r,-1.7,.1,(x,y,z)=>domMesto(x,y,z,"#c9a7f0",2.6));L(r,-1.8,1.2,(x,y,z)=>domMesto(x,y,z,"#ffd35c",2.1));L(r,-3.1,.7,(x,y,z)=>domMesto(x,y,z,"#ff9fb5",3));L(r,-1.9,2,(x,y,z)=>stanok(x,y,z,"#2f6fe0"));lampa(.2*S,r*V,-(r*3+.8)*S);lampa(4*S,r*V,-(r*3+.8)*S)}
    if(t==="les"){L(r,-2.9,1.1,(x,y,z)=>hrad(x,y,z,1.02),1.7);L(r,st(1.5),1.4,(x,y,z)=>{medved(x,y,z,.7);hrib(x+.9,y,z+.2,1.2);hrib(x+1.15,y,z-.1,.8)},.6);L(r,W+1.9,.4,(x,y,z)=>smrek(x,y,z,1.2),.3)}
    if(t==="tatry"){const f=tr[n];L(r,f.x+(r%2?-1.7:1.8)*(W<5?1.2:1),.35,(x,y,z)=>chata(x,y,z),.8);
      const y=r*V-.1;[[-3.6,3.6,4.4,8.5,1],[-1,4.4,4,7,2],[W*.5,3.9,4.6,9.6,3],[W+.7,4.3,3.9,7.4,4],[-4,1.6,2.8,4.6,5],[W+2.2,3,2.6,4.8,6]].forEach(([a,b,q,h,e])=>{mam.push([a,r*3+b,q/S*.8]);stit(a*S,y,-(r*3+b)*S,q,h,e)});
      valec(1.35,1.35,.05,"#59c9ef",(W+1)*S,r*V+.04,-(r*3+1.7)*S,20);valec(1.55,1.6,.04,"#cfe2f1",(W+1)*S,r*V+.03,-(r*3+1.7)*S,20)}}
  // drobnosti na voľných miestach
  for(let i=0;i<520;i++){const gx=x0+.5+rnd()*(x1-x0-1),gz=-2+rnd()*(rad*3+2.2),r=Math.max(0,Math.min(rad-1,Math.floor((gz+.62)/3)));
    const kraj=gz-r*3;if(r<rad-1&&kraj>2.05||r&&kraj<-.35)continue;const t=typ[r],x=gx*S,z=-gz*S,y=r*V+.03,pred=kraj<0||gx>W-.4,a=rnd();
    const D=(o,f)=>{if(volno(gx,gz,o)){mam.push([gx,gz,o*.8]);f()}};
    if(t==="dedina")a<.16&&!pred?D(.3,()=>strom(x,y,z,.8+rnd()*.35,["#7cc243","#5fae3b","#f2a93b"][i%3])):a<.3?D(.18,()=>ker(x,y,z,.7+rnd()*.5)):a<.85?D(.04,()=>kvet(x,y,z)):D(.12,()=>kamen(.14+rnd()*.12,"#b9b5ae",x,y,z));
    if(t==="mesto")a<.12&&!pred?D(.3,()=>{valec(.42,.42,.12,"#8a7f70",x,y,z,12);strom(x,y+.1,z,.75,"#69b83f")}):a<.2?D(.16,()=>{rbox(.7,.3,.34,"#a5673c",x,y,z,0,.05);for(let k=0;k<3;k++)gula(.12,["#ff5d7d","#ffd23f","#fff"][k],x-.2+k*.2,y+.36,z)}):0;
    if(t==="les")a<.5?D(.22,()=>smrek(x,y,z,pred?.5+rnd()*.2:.8+rnd()*.5)):a<.62?D(.1,()=>hrib(x,y,z,.6+rnd()*.5)):a<.8?D(.15,()=>ker(x,y,z,.7,"#3f9440")):D(.14,()=>kamen(.18+rnd()*.15,"#9aa09a",x,y,z));
    if(t==="tatry")a<.3?D(.22,()=>smrek(x,y,z,pred?.5:.75+rnd()*.35,1)):a<.6?D(.16,()=>kamen(.2+rnd()*.25,"#8494ad",x,y,z)):a<.72?D(.2,()=>gula(.4+rnd()*.3,"#fff",x,y-.05,z,.5)):0}
  svet.add(zlej(new T.MeshStandardMaterial({vertexColors:true,roughness:.78})));
  // okolitá krajina
  const more=new T.Mesh(new T.CircleGeometry(130,48),new T.MeshStandardMaterial({color:"#78bf4a",roughness:1}));more.rotation.x=-Math.PI/2;more.position.set(sx,-2.2,-10);more.receiveShadow=true;svet.add(more);
  for(let i=0;i<150;i++){const a=rnd()*6.3,d=17+rnd()*30,x=sx+Math.cos(a)*d,z=-rad*3*S/2+Math.sin(a)*d;if(x>x0*S-2&&x<x1*S+2&&z<7&&z>-(rad*3+6)*S)continue;rnd()<.75?smrek(x,-2.2,z,1.1+rnd()*.9):strom(x,-2.2,z,1.3+rnd()*.7)}
  svet.add(zlej(new T.MeshStandardMaterial({vertexColors:true,roughness:.85})));
  // vlajka v cieli
  const c=cesta[n],zr=new T.Mesh(new T.CylinderGeometry(.05,.05,2.6,8),new T.MeshStandardMaterial({color:"#fff8ea"}));zr.position.set(c.x-.75,c.y+1.3,c.z-.75);zr.castShadow=true;
  const vg=new T.PlaneGeometry(1.25,.75,10,1);vg.translate(.62,0,0);const vl=new T.Mesh(vg,new T.MeshStandardMaterial({color:"#e0203f",side:T.DoubleSide,roughness:.6}));vl.position.set(c.x-.7,c.y+2.2,c.z-.75);vl.rotation.y=-.5;vl.castShadow=true;svet.add(zr,vl);
  const z0=Float32Array.from(vg.attributes.position.array);hyb.push(t=>{const p=vg.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(z0[i*3]*5-t*6)*.13*z0[i*3]);p.needsUpdate=true;vg.computeVertexNormals()});
  // oblaky
  const om=new T.MeshStandardMaterial({color:"#fff",transparent:true,opacity:.93,roughness:1});
  for(let i=0;i<5;i++){const o=new T.Group();for(const[a,b,q]of[[0,0,1],[1,-.1,.75],[-1,-.12,.7],[.4,.35,.7]]){const m=new T.Mesh(gu,om);m.userData.kes=1;m.scale.set(q,q*.65,q);m.position.set(a,b,0);o.add(m)}
    const z=-(rad*3+1+(i%3)*1.6)*S,y=rad*V+5.500+i%2;o.scale.setScalar(1.1+i*.12);svet.add(o);hyb.push(t=>o.position.set(sx-24+((t*.55+i*11)%50),y,z))}
}
function ovca(x,y,z){const g=new T.Group(),b=new T.MeshStandardMaterial({color:"#fffaf0",roughness:1}),c=new T.MeshStandardMaterial({color:"#3b2a24"}),a=(m,r,px,py,pz)=>{const o=new T.Mesh(gu,m);o.userData.kes=1;o.scale.setScalar(r);o.position.set(px,py,pz);o.castShadow=true;g.add(o)};
  a(b,.27,0,.36,0);a(b,.23,-.18,.36,.02);a(b,.22,.14,.42,0);a(c,.14,.34,.46,.04);a(c,.06,.15,.08,.12);a(c,.06,-.2,.08,.12);a(c,.06,.15,.08,-.12);a(c,.06,-.2,.08,-.12);
  g.position.set(x,y,z);g.rotation.y=-rnd()*1.6;svet.add(g);const f=rnd()*9;hyb.push(t=>{g.position.y=y+.04+Math.max(0,Math.sin(t*2.1+f)-.75)*.9})}

/* ---------- panáčikovia ---------- */
const kovm=(c,r=.42)=>new T.MeshStandardMaterial({color:c,roughness:r});
const teloG=()=>ulozG("telo",()=>new T.LatheGeometry([[0,0],[.5,0],[.54,.06],[.5,.14],[.46,.2],[.36,.55],[.25,.88],[.2,.98],[0,1.02]].map(a=>new T.Vector2(...a)),24));
function panacik(c){
  const g=new T.Group(),f=FARBY[c%8],h=(c*5+(c>>3))%6,p=(geo,m,x,y,z,sx=1,sy=sx,sz=sx,rx=0,rz=0)=>{const o=new T.Mesh(geo,m);o.userData.kes=1;o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,0,rz);o.castShadow=true;g.add(o);return o};
  const mf=kovm(f,.35),bi=kovm("#fffaf0"),tm=kovm("#2a120a",.3),pl=kovm("#ffd3ab",.55),zl=kovm("#ffc928",.3),hn=kovm("#8a4b2a",.8);
  p(teloG(),mf,0,0,0);const zz=ulozG("zz",()=>{const b=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,u=i%4<2?i%4/2:2-i%4/2,y=.24+u*.13,r=.475-(y-.2)*.3;b.push(new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r))}return new T.TubeGeometry(new T.CatmullRomCurve3(b,true,"catmullrom",.1),96,.026,5,true)});p(zz,bi,0,0,0);
  p(gu,mf,-.32,.68,.1,.11,.19,.11,0,-.5);p(gu,mf,.32,.68,.1,.11,.19,.11,0,.5);p(gu,pl,-.4,.52,.14,.09);p(gu,pl,.4,.52,.14,.09);
  p(gu,pl,0,1.28,0,.37);p(gu,tm,-.13,1.31,.34,.05,.065,.04);p(gu,tm,.13,1.31,.34,.05,.065,.04);p(gu,bi,-.115,1.335,.375,.016);p(gu,bi,.145,1.335,.375,.016);p(gu,kovm("#ff9f86"),0,1.23,.38,.055);p(gu,kovm("#ffab95"),-.23,1.2,.28,.06,.045,.03);p(gu,kovm("#ffab95"),.23,1.2,.28,.06,.045,.03);
  p(ulozG("usm",()=>new T.TorusGeometry(.1,.018,6,12,Math.PI)),tm,0,1.17,.35,1,1,1,-.15,Math.PI);
  const cy=(a,b,v)=>ulozG("v"+[a,b,v,20],()=>new T.CylinderGeometry(a,b,v,20)),pol=ulozG("pol",()=>new T.SphereGeometry(1,18,9,0,Math.PI*2,0,Math.PI/2));
  if(h===0){p(pol,bi,0,1.36,-.02,.39,.4,.39);p(cy(.4,.4,.12),mf,0,1.42,-.02);p(gu,mf,0,1.82,-.02,.11)}
  if(h===1){p(cy(.58,.58,.05),tm,0,1.5,0);p(cy(.3,.34,.27),tm,0,1.64,0);p(cy(.345,.35,.07),zl,0,1.56,0);p(ulozG("pero",()=>new T.ConeGeometry(.05,.5,6)),bi,.3,1.84,0,1,1,1,0,-.4)}
  if(h===2){p(cy(.33,.31,.14),zl,0,1.57,0);for(let i=0;i<6;i++){const a=i*Math.PI/3+.52;p(ulozG("zub",()=>new T.ConeGeometry(.1,.24,4)),zl,Math.cos(a)*.27,1.73,Math.sin(a)*.27);p(gu,kovm("#e0203f"),Math.cos(a)*.27,1.87,Math.sin(a)*.27,.045)}}
  if(h===3){p(pol,hn,0,1.32,-.04,.42,.4,.42);p(gu,hn,-.4,1.22,-.03,.15);p(gu,hn,.4,1.22,-.03,.15);p(gu,kovm("#e0203f"),-.33,1.33,.08,.07);p(gu,kovm("#e0203f"),.33,1.33,.08,.07)}
  if(h===4){p(pol,kovm("#e2b04a",.8),0,1.31,-.05,.41,.38,.41);for(let i=0;i<9;i++){const a=i/9*Math.PI*2;p(gu,kovm(["#fff","#e0203f","#ff8fb0"][i%3]),Math.sin(a)*.3,1.6,Math.cos(a)*.3-.05,.095)}}
  if(h===5){const mo=kovm("#2f6fe0");p(pol,mo,0,1.38,-.02,.39,.36,.39);p(cy(.3,.3,.04),mo,0,1.4,.3,1,1,.8);p(gu,bi,0,1.75,-.02,.05)}
  return g}
function menovka(t,f){const c=document.createElement("canvas"),x=c.getContext("2d");c.width=360;c.height=80;const pis='800 42px Grandstander,"Trebuchet MS",sans-serif';x.font=pis;const w=Math.min(350,x.measureText(t).width+44);
  x.fillStyle="#fffdf8";x.strokeStyle=f;x.lineWidth=7;x.beginPath();x.roundRect(180-w/2,8,w,62,31);x.fill();x.stroke();x.font=pis;x.fillStyle="#35170d";x.textAlign="center";x.textBaseline="middle";x.fillText(t,180,43,w-24);
  const k=new T.CanvasTexture(c);k.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:k,depthTest:false,transparent:true}));s.scale.set(2.8,.62,1);s.renderOrder=5;return s}
function zetony(z,na){                                 // z: [{i,c,n,p}]
  aktiv=na;const su=new Set(z.map(a=>a.i));for(const[i,o]of zet)if(!su.has(i)){scena.remove(o.g);zet.delete(i)}
  const sk={};for(const a of z){let o=zet.get(a.i);if(!o){o={g:new T.Group(),t:panacik(a.c),p:a.p,novy:1};o.m=menovka(a.n,FARBY[a.c%8]);o.m.position.y=2.3;o.g.add(o.t,o.m);scena.add(o.g);zet.set(a.i,o)}(sk[a.p]??=[]).push([o,a])}
  for(const k in sk){const q=sk[k],n=q.length,m=cesta[k],r=n===1?0:n<4?.42:.6,vel=n===1?1:n<4?.8:n<9?.6:.46;
    q.forEach(([o,a],j)=>{const u=j/n*Math.PI*2+Math.PI*.75,rr=n>8&&j%2?r*.45:r,c=m.clone().add(new T.Vector3(Math.cos(u)*rr,.05,Math.sin(u)*rr));
      const skok=o.p!==a.p;o.p=a.p;if(o.novy||klud){o.g.position.copy(c);o.novy=0;o.an=null}else if(skok||o.g.position.distanceTo(c)>.05)o.an={od:o.g.position.clone(),do:c,t:0,d:skok?.32:.25,v:skok?1.1:.15,pol:skok?+k:-1};
      o.vel=vel;o.por=n>1?j:0;if(skok){naKoho(a.i);if(!celok){ciel.copy(c);volne=0}}})}
  if(!volne&&!celok)zaostri()}
let koho="";const naKoho=i=>{koho=i};
function zaostri(){const o=zet.get(koho)||zet.get(aktiv);if(o)ciel.copy(cesta[o.p]||ciel)}

/* ---------- efekty ---------- */
const kg=new T.PlaneGeometry(.2,.28),pg=new T.SphereGeometry(.12,6,5);
function vybuch(p,fs,n,sila=1){if(klud)return;for(let i=0;i<n;i++){const m=new T.Mesh(kg,new T.MeshBasicMaterial({color:fs[i%fs.length],side:T.DoubleSide,transparent:true}));m.position.copy(p);const a=Math.random()*6.3,r=(1+Math.random()*2.2)*sila;scena.add(m);castice.push({m,v:new T.Vector3(Math.cos(a)*r,(4+Math.random()*4)*sila,Math.sin(a)*r),r:Math.random()*9,z:1.7})}}
function prach(p){if(klud)return;for(let i=0;i<7;i++){const m=new T.Mesh(pg,new T.MeshBasicMaterial({color:"#fff6df",transparent:true}));m.position.copy(p);const a=i/7*6.3;scena.add(m);castice.push({m,v:new T.Vector3(Math.cos(a)*1.7,.9,Math.sin(a)*1.7),r:0,z:.45,p:1})}}
const ZLTE=["#ffc928","#ff5d7d","#43b9ea","#7cc243","#fffdf8"],TMAVE=["#5b3a2a","#8a6a55","#e0304f"];
function udalost(i,k){const o=zet.get(i);if(!o)return;const p=cesta[o.p].clone();p.y+=.6;const zle=["back","skip","half"].includes(k);vybuch(p,zle?TMAVE:ZLTE,k==="fin"?90:zle?26:46,k==="fin"?1.2:.9);const d=dlazby[o.p];if(d)d.userData.dr=1;if(zle)otras=.4}
let otras=0,oslava=0;

/* ---------- kamera a slučka ---------- */
const SKLON=.68;
function rozmer(){const w=platno.clientWidth,h=platno.clientHeight;if(!w||!h)return;R.setSize(w,h,false);kam.aspect=w/h;kam.updateProjectionMatrix()}
function kameruj(dt){
  const uzky=Math.min(1,kam.aspect),W=(SIRKA[len]||6),rad=(cesta.length?trasa(len)[len].r+1:3);
  let c=ciel,v0;if(celok){c=new T.Vector3((W-1)/2*S-.8,rad*V/2,-(rad*3-2)/2*S-.6);v0=(W+rad*2.2)*S*1.62/Math.max(.75,Math.min(1.25,kam.aspect))}
  else if(uvod){c=new T.Vector3(cesta[1].x,1.3,cesta[1].z);v0=16/Math.max(.72,uzky)}
  else v0=(vzdC)/Math.max(.72,Math.pow(uzky,.8));
  const k=1-Math.exp(-dt*(uvod?9:3.6));stred.lerp(c,k);vzd+=(v0-vzd)*k;yaw+=(yawC-yaw)*k;
  const s=vzd,h=Math.sin(SKLON)*s,r=Math.cos(SKLON)*s,ot=otras>0?Math.sin(otras*70)*otras*.35:0;
  kam.position.set(stred.x+Math.sin(yaw)*r+ot,stred.y+h,stred.z+Math.cos(yaw)*r);kam.lookAt(stred.x+ot,stred.y+(uvod?1.6:.4),stred.z);
  const q=celok?26:15;svetlo.position.set(stred.x+7,stred.y+20,stred.z+3);svetlo.target.position.copy(stred);const sc=svetlo.shadow.camera;if(sc.right!==q){sc.left=sc.bottom=-q;sc.right=sc.top=q;sc.updateProjectionMatrix()}
}
let t0=0,fps=0,pomaly=0;
function krok(ms){
  requestAnimationFrame(krok);if(!bezi||document.hidden||!platno.clientWidth)return;
  const zive=castice.length||Math.abs(stred.distanceTo(ciel))>.03&&!celok||[...zet.values()].some(o=>o.an)||volne;if(!zive&&ms-naposledy<30)return; // v pokoji stačí 30 snímok
  const dt=Math.min(.05,(ms-naposledy)/1000);naposledy=ms;const t=ms/1000;
  if(zive&&(pomaly=pomaly*.96+dt*.04)>.032&&fps%60===0&&R.getPixelRatio()>1){R.setPixelRatio(Math.max(1,R.getPixelRatio()-.35));rozmer()} // slabší telefón: menej bodov, plynulejší pohyb
  if(volne>0){volne-=dt;if(volne<=0){volne=0;if(!celok)zaostri()}}otras=Math.max(0,otras-dt);
  for(const[i,o]of zet){const a=o.an;let sy=1;if(a){a.t=Math.min(1,a.t+dt/a.d);const u=a.t,e=u*u*(3-2*u);o.g.position.lerpVectors(a.od,a.do,e);o.g.position.y+=Math.sin(u*Math.PI)*a.v;sy=1+Math.sin(u*Math.PI)*.16;if(u>=1){o.an=null;o.dop=.22;if(a.pol>=0){prach(a.do);const d=dlazby[a.pol];if(d)d.userData.dr=Math.max(d.userData.dr,.5)}}}
    if(o.dop>0){o.dop-=dt;sy=1-Math.max(0,o.dop)*1.4}const akt=i===aktiv;if(!a&&akt&&!klud)sy*=1+Math.sin(t*4)*.03;
    const q=o.vel*(akt?1.12:1);o.t.scale.x+=(q*(2-sy)-o.t.scale.x)*Math.min(1,dt*14);o.t.scale.z=o.t.scale.x;o.t.scale.y+=(q*sy-o.t.scale.y)*Math.min(1,dt*20);o.t.rotation.y=yaw;o.m.visible=!uvod&&(akt||i===koho||zet.size<6&&!celok);o.m.position.y=1.95*q+.5+(o.por||0)*.62+(akt?Math.sin(t*4)*.06:0);const mk=celok?1.5:1;o.m.scale.set(2.8*mk,.62*mk,1)}
  for(const d of dlazby){const u=d.userData;if(u.dr>0){u.dr=Math.max(0,u.dr-dt*2.4);d.position.y=u.y-Math.sin(u.dr*Math.PI)*.16*(u.dr>.5?1:1)}}
  for(let i=castice.length;i--;){const c=castice[i];c.z-=dt;c.v.y-=(c.p?2:9)*dt;c.m.position.addScaledVector(c.v,dt);if(!c.p)c.m.rotation.set(c.r+t*7,c.r*2+t*5,t*3);c.m.material.opacity=Math.min(1,c.z*2.5);if(c.z<=0){scena.remove(c.m);c.m.material.dispose();castice.splice(i,1)}}
  if(oslava&&!klud&&t-t0>.55){t0=t;const p=cesta[len].clone();p.x+=(Math.random()-.5)*7;p.z+=(Math.random()-.5)*7;p.y+=1.5;vybuch(p,ZLTE,26,.9)}
  if(!klud)for(const f of hyb)f(t);else if(!fps)for(const f of hyb)f(0);fps++;
  kameruj(dt);R.render(scena,kam)}

function ovladanie(){
  const pr=new Map();let ob=0,pos=null,tah=0;
  platno.addEventListener("pointerdown",e=>{platno.setPointerCapture(e.pointerId);pr.set(e.pointerId,[e.clientX,e.clientY]);tah=0;ob=0});
  platno.addEventListener("pointermove",e=>{const a=pr.get(e.pointerId);if(!a||uvod)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];tah+=Math.abs(dx)+Math.abs(dy);pr.set(e.pointerId,[e.clientX,e.clientY]);if(tah<8)return;
    if(pr.size===2){const[p,q]=[...pr.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(ob)vzdC=Math.max(11,Math.min(44,vzdC*ob/d));ob=d;volne=6;return}
    if(celok){celok=false;ciel.copy(stred);cb.celok?.(false)}
    const m=2*vzd*Math.tan(kam.fov*Math.PI/360)/platno.clientHeight,s=Math.sin(yaw),c=Math.cos(yaw),u=dy*m/Math.sin(SKLON);ciel.x-=c*dx*m+s*u;ciel.z-=-s*dx*m+c*u;
    const W=SIRKA[len],K=cesta[len];ciel.x=Math.max(-7,Math.min((W+1)*S,ciel.x));ciel.z=Math.max(K.z-6,Math.min(5,ciel.z));ciel.y=Math.max(0,-ciel.z/S/3*V);stred.copy(ciel);volne=6});
  const kon=e=>{if(!pr.delete(e.pointerId))return;ob=0;if(tah<8&&e.type==="pointerup"){const b=platno.getBoundingClientRect(),r=new T.Raycaster();r.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),kam);const h=r.intersectObjects(dlazby,true)[0];if(h&&!uvod){const u=h.object.parent.userData;u.dr=1;cb.pole?.(u.k)}}};
  platno.addEventListener("pointerup",kon);platno.addEventListener("pointercancel",kon);
  platno.addEventListener("wheel",e=>{if(uvod)return;e.preventDefault();vzdC=Math.max(11,Math.min(44,vzdC*(1+e.deltaY*.001)));volne=6},{passive:false})}

function start(el,spat){
  cb=spat;platno=el;try{R=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:"high-performance"})}catch{return false}
  R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.98;
  scena=new T.Scene();scena.background=C("#9bdcf5");scena.fog=new T.Fog("#b5e6f7",44,105);kam=new T.PerspectiveCamera(30,1,1,220);
  scena.add(new T.HemisphereLight("#e6f6ff","#b99a62",1.45));svetlo=new T.DirectionalLight("#ffe9c2",3.3);svetlo.castShadow=true;svetlo.shadow.mapSize.set(2048,2048);Object.assign(svetlo.shadow.camera,{near:1,far:60});svetlo.shadow.bias=-.0006;svetlo.shadow.normalBias=.035;svetlo.shadow.radius=3;scena.add(svetlo,svetlo.target);
  new ResizeObserver(rozmer).observe(el);rozmer();ovladanie();bezi=true;requestAnimationFrame(krok);return true}
return{start,zetony,udalost,cesta:()=>cesta,
  svet(n,m){postav(n,m);for(const o of zet.values())scena.remove(o.g);zet.clear();koho="";volne=0;zaostri();if(!uvod)stred.copy(cesta[0])},
  rezim(u){if(uvod!==u){uvod=u;if(!u){ciel.copy(cesta[0])}}},
  sleduj(i){koho=i;if(!celok&&!volne)zaostri()},
  prehlad(b){celok=b;volne=0;if(!b)zaostri()},
  oslavuj(b){oslava=b;yawC=Math.PI/4},
  info:()=>({volania:R.info.render.calls,troj:R.info.render.triangles,fps})};
})();
