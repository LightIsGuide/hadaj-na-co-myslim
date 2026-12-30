// Ľudské postavy: skladanie siete s kosťami a ich pohyby
const Ludia=(()=>{
if(!window.THREE||typeof POSTAVY==="undefined")return null;
const T=THREE,POCET=POSTAVY.p.length,kes=new Map(),sur=new Map();
// hlavná farba oblečenia každej postavy, v tejto farbe je aj jej menovka
const HLAVNE=["#d3204b","#ffb91f","#c8263f","#2f8f3a","#12908f","#1f63b5","#8a3fa0","#1f63b5","#e2502f","#8e2f8f","#2f6b4a","#f2701d",
 "#a8232f","#f2701d","#4a3fb0","#c8263f","#56b04a","#d3204b","#c8263f","#d42a20","#1a9a95","#2f7f63","#c8263f","#2f6b8f","#8a3fc0","#1fa3b8","#7a3fd0","#1f63b5","#3fae4e","#8a3fa0","#ff3f9a","#e8364f"];
const farba=c=>HLAVNE[c%POCET];
/* Sieť postavy sa sťahuje až vtedy, keď ju niekto potrebuje, preto hra nečaká na všetkých 32. */
const cakaju=new Map();
function stiahni(i,hotovo){
  i%=POCET;if(sur.has(i)){hotovo?.();return}let z=cakaju.get(i);if(z){if(hotovo)z.push(hotovo);return}
  cakaju.set(i,z=hotovo?[hotovo]:[]);let pokus=0;
  const skus=()=>{const e=document.createElement("script");e.src=`postavy/${i}.js`;e.onload=()=>e.remove();e.onerror=()=>{e.remove();setTimeout(skus,Math.min(15000,800*2**pokus++))};document.head.append(e)};skus()}
function prijmi(i,d){if(!sur.has(i))rozbal(i,d);const z=cakaju.get(i)||[];cakaju.delete(i);for(const f of z)f()}
function rozbal(i,d){                                   // rozbalí sieť postavy
  const p=POSTAVY.p[i],s=atob(d),b=new Uint8Array(s.length);for(let j=0;j<s.length;j++)b[j]=s.charCodeAt(j);
  const n=p.n,B=b.buffer,poz=new Float32Array(n*3),P16=new DataView(B),nor=new Float32Array(n*3),N8=new Int8Array(B,n*6,n*3);let o=n*6;
  for(let j=0;j<n*3;j++){poz[j]=P16.getInt16(j*2,true)/14000;nor[j]=N8[j]/127}o+=n*3;
  const f=b.subarray(o,o+=n),ao=b.subarray(o,o+=n),ki=b.subarray(o,o+=n*2),va=b.subarray(o,o+=n),ix=new Uint16Array(p.t*3);for(let j=0;j<ix.length;j++)ix[j]=P16.getUint16(o+j*2,true);
  const si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let j=0;j<n;j++){si[j*4]=ki[j*2];si[j*4+1]=ki[j*2+1];sw[j*4]=va[j]/255;sw[j*4+1]=1-va[j]/255}
  const r={n,poz,nor,f,ao,ix,si,sw,pal:p.f,vys:p.v,m:p.m};sur.set(i,r)}
const tmavsia=(h,k)=>new T.Color(h).multiplyScalar(k);
function geom(c){
  if(kes.has(c))return kes.get(c);const d=sur.get(c),g=new T.BufferGeometry(),hl=new T.Color(farba(c)),pal=d.pal.map(h=>h==="*"?hl:new T.Color(h)),far=new Float32Array(d.n*3);
  for(let j=0;j<d.n;j++){const q=pal[d.f[j]],a=.42+.58*d.ao[j]/255;far[j*3]=q.r*Math.pow(a,.85);far[j*3+1]=q.g*a;far[j*3+2]=q.b*Math.pow(a,.95)}
  g.setAttribute("position",new T.BufferAttribute(d.poz,3));g.setAttribute("normal",new T.BufferAttribute(d.nor,3));g.setAttribute("color",new T.BufferAttribute(far,3));
  g.setAttribute("skinIndex",new T.BufferAttribute(d.si,4));g.setAttribute("skinWeight",new T.BufferAttribute(d.sw,4));g.setIndex(new T.BufferAttribute(d.ix,1));
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.8);kes.set(c,g);return g}
const mat=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.62,sheen:.35,sheenRoughness:.6,sheenColor:new T.Color("#ffe9d0")});
function nova(c){
  c%=POCET;const m=new T.SkinnedMesh(new T.BufferGeometry(),mat),k={},zoz=[],abs=POSTAVY.k.map(x=>x[2]);
  POSTAVY.k.forEach(([n,r,p],i)=>{const b=new T.Bone();if(r>=0){b.position.set(p[0]-abs[r][0],p[1]-abs[r][1],p[2]-abs[r][2]);zoz[r].add(b)}else b.position.set(...p);zoz.push(b);k[n]=b});
  m.add(zoz[0]);m.bind(new T.Skeleton(zoz));m.castShadow=m.receiveShadow=true;m.userData.kes=1;m.frustumCulled=false;
  const o=new T.Group();o.add(m);m.scale.setScalar(POSTAVY.p[c].v*1.3);m.visible=false;stiahni(c,()=>{m.geometry=geom(c);m.visible=true});
  o.userData={c,k,f:Math.random()*20,zmz:2+Math.random()*3,panva:k.panva.position.y,poza:{},smer:0};return o}
/* Odmeny za výhry: 1 zlatý klobúk, 2 aj plášť, 3 plášť a koruna. Veľkosť sa berie z modelu postavy. */
let zlato,plast;
function miera(c){const d=sur.get(c),h=POSTAVY.k.findIndex(x=>x[0]==="hlava"),q=POSTAVY.k.findIndex(x=>x[0]==="hrud");let vrch=-9,sir=0,zad=0,ram=0,y0=9;
  for(let j=0;j<d.n;j++){const x=d.poz[j*3],y=d.poz[j*3+1],z=d.poz[j*3+2],b=d.si[j*4],w=d.sw[j*4];if(w<.6)continue;if(b===h){vrch=Math.max(vrch,y)}else if(b===q){zad=Math.min(zad,z);ram=Math.max(ram,Math.abs(x))}y0=Math.min(y0,y)}
  let zs=0,n=0;for(let j=0;j<d.n;j++)if(d.si[j*4]===h&&d.poz[j*3+1]>vrch-.13){sir=Math.max(sir,Math.abs(d.poz[j*3]));zs+=d.poz[j*3+2];n++}
  return{vrch,sir:Math.min(.34,Math.max(.16,sir)),z:zs/n,zad,ram,y0}}
function ozdob(o,u){
  if(o.userData.oz===u)return;o.userData.oz=u;for(const m of o.userData.ozd||[])m.parent?.remove(m);o.userData.ozd=[];if(!u)return;const c=o.userData.c;
  stiahni(c,()=>{if(o.userData.oz!==u||o.userData.ozd.length)return;const m=miera(c),abs=n=>POSTAVY.k.find(x=>x[0]===n)[2],
    k=o.userData.k,pridaj=(kost,g,mt,x,y,z,rx=0)=>{const a=abs(kost),q=new T.Mesh(g,mt);q.castShadow=true;q.position.set(x-a[0],y-a[1],z-a[2]);q.rotation.x=rx;k[kost].add(q);o.userData.ozd.push(q);return q};
    zlato??=new T.MeshStandardMaterial({color:"#ffc21a",roughness:.28,metalness:.35,emissive:"#a86a00",emissiveIntensity:.35,side:T.DoubleSide});plast??=new T.MeshStandardMaterial({color:"#c8203f",roughness:.7,side:T.DoubleSide});
    const r=m.sir*.95;
    if(u<3){pridaj("hlava",new T.CylinderGeometry(r*1.75,r*1.75,.03,24),zlato,0,m.vrch-.05,m.z);pridaj("hlava",new T.CylinderGeometry(r*1.08,r,.3,22),zlato,0,m.vrch+.1,m.z);const p=new T.MeshStandardMaterial({color:"#c8203f"});pridaj("hlava",new T.CylinderGeometry(r*1.05,r*1.05,.07,22),p,0,m.vrch+0,m.z)}
    else{const g=new T.CylinderGeometry(r*1.3,r*1.1,.24,30,1,true),q=g.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)>0&&i%31%5<5)q.setY(i,.05+.13*Math.abs((i%31/5%1)*2-1));g.computeVertexNormals();pridaj("hlava",g,zlato,0,m.vrch+.05,m.z);
      const f=["#e0304f","#2f86e0","#2fb35a"];for(let i=0;i<6;i++){const a=i/6*6.283,b=pridaj("hlava",new T.SphereGeometry(.035,8,6),new T.MeshStandardMaterial({color:f[i%3],roughness:.3}),Math.sin(a)*r*1.24,m.vrch+0,m.z+Math.cos(a)*r*1.24)}}
    if(u>1){const v=.78,w=Math.max(.3,Math.min(.42,m.ram+.1)),g=new T.PlaneGeometry(1,v,10,8),q=g.attributes.position,y1=abs("hrud")[1]+.2;for(let i=0;i<q.count;i++){const x=q.getX(i)*2,t=.5-q.getY(i)/v;q.setXYZ(i,x*(w+t*.3),-t*v,(x*x)*.1-t*.24+Math.sin(x*7)*.025*t)}g.computeVertexNormals();pridaj("hrud",g,plast,0,y1,m.zad-.03)}
  })}
/* Každý pohyb vracia cieľové natočenia kostí; prechody medzi nimi sú plynulé. */
const S=Math.sin,C=Math.cos,pi=Math.PI;
const POHYB={
 stoj:(t)=>({panvaZ:S(t*1.1)*.025,hrudX:.02+S(t*2.2)*.018,hrudZ:-S(t*1.1)*.03,hlavaY:S(t*.45)*.28,hlavaX:S(t*.8)*.05,hlavaZ:S(t*.6)*.05,ramLz:-.50+S(t*2.2)*.03,ramPz:.50-S(t*2.2)*.03,ramLx:S(t*1.1)*.07,ramPx:-S(t*1.1)*.07,lakLx:-.22,lakPx:-.22,y:S(t*2.2)*.006}),
 chodza:(t,u)=>{const a=u.krok;return{panvaY:S(a)*.18,panvaX:.05,hrudX:.14,hrudY:-S(a)*.28,hlavaX:-.1,stLx:S(a)*.85,stPx:-S(a)*.85,kolLx:.2+Math.max(0,-C(a))*.95,kolPx:.2+Math.max(0,C(a))*.95,chLx:-S(a)*.25,chPx:S(a)*.25,ramLx:-S(a)*.95,ramPx:S(a)*.95,ramLz:-.42,ramPz:.42,lakLx:-.85,lakPx:-.85,y:Math.abs(C(a))*.03}},
 skok:(t,u)=>{const p=u.let||0,h=S(p*pi);return{hrudX:.18-h*.2,hlavaX:-.12,stLx:-.95*h,stPx:-.25*h,kolLx:1.25*h,kolPx:.9*h,chLx:.35*h,chPx:.4*h,ramLz:.25+h*.55,ramPz:-.25-h*.55,ramLx:-.35,ramPx:-.35,lakLx:-.5,lakPx:-.5,y:0}},
 mysli:(t)=>({panvaZ:.04,hrudX:.03+S(t*1.7)*.012,hrudY:-.04,hlavaX:.05,hlavaZ:.12+S(t*.9)*.03,hlavaY:.08+S(t*.5)*.14,ramPx:-1.01,ramPy:.22,ramPz:.57,lakPx:-1.24+S(t*2.6)*.03,lakPz:.8,zapPx:-.2,ramLx:-.65,ramLy:-.78,ramLz:-.69,lakLx:-.9,lakLz:-.8,y:0}),
 mava:(t)=>({panvaZ:-.03,hrudZ:.05,hlavaZ:-.1+S(t*3)*.03,hlavaY:.05,ramLz:1.28,ramLx:-.15,lakLz:.55+S(t*9)*.38,lakLx:-.1,zapLz:S(t*9-.6)*.25,ramPz:.48,lakPx:-.3,y:Math.abs(S(t*4.5))*.02}),
 radost:(t)=>{const h=Math.abs(S(t*5.2));return{hrudX:-.08,hrudZ:S(t*5.2)*.10,hlavaX:-.12,hlavaZ:S(t*5.2)*.12,ramLz:1.35+S(t*10)*.18,ramPz:-1.35-S(t*10)*.18,lakLz:.35,lakPz:-.35,lakLx:-.25,lakPx:-.25,stLx:-h*.35,stPx:-h*.35,stLz:h*.16,stPz:-h*.16,kolLx:h*.7,kolPx:h*.7,y:h*.34}},
 tanec:(t)=>{const a=t*6;return{panvaZ:S(a)*.14,panvaY:S(a*.5)*.45,hrudZ:-S(a)*.2,hlavaZ:S(a)*.16,hlavaX:-.06+Math.abs(S(a))*.08,ramLz:.75+S(a)*.55,ramPz:-.75+S(a)*.55,lakLz:.7,lakPz:-.7,lakLx:-.4,lakPx:-.4,stLx:-Math.max(0,S(a))*.6,stPx:-Math.max(0,-S(a))*.6,kolLx:Math.max(0,S(a))*.95,kolPx:Math.max(0,-S(a))*.95,y:Math.abs(C(a))*.05}},
 smutok:(t)=>({panvaX:.03,hrudX:.26+S(t*1.6)*.02,hlavaX:.42,hlavaY:S(t*2.2)*.16,ramLx:-1.75,ramPx:-1.75,ramLz:-.05,ramPz:.05,lakLx:-1.35,lakPx:-1.35,lakLz:-.62,lakPz:.62,kolLx:.16,kolPx:.16,stLx:-.1,stPx:-.1,y:-.015,oci:.35}),
 spi:(t)=>({hrudX:.12+S(t*1.5)*.035,hlavaZ:.38+S(t*1.5)*.04,hlavaX:.16,ramLz:-.55,ramPz:.55,ramLx:-.1,lakLx:-.1,lakPx:-.1,y:S(t*1.5)*.006,oci:.07}),
 beda:(t)=>({hrudY:S(t*7)*.12,hlavaY:S(t*7)*.3,ramLz:.55,ramPz:-.55,ramLx:-.5,ramPx:-.5,lakLz:1.35+S(t*14)*.1,lakPz:-1.35-S(t*14)*.1,lakLx:-.5,lakPx:-.5,kolLx:.25,kolPx:.25,stLx:-.14,stPx:-.14,y:-.02})};
const OSI=["x","y","z"],MENA=POSTAVY.k.map(k=>k[0]).filter(n=>n!=="oci");
function hyb(o,co,t,dt,rych=11){
  const u=o.userData,tt=t+u.f,c=(POHYB[co]||POHYB.stoj)(tt,u),q=1-Math.exp(-dt*rych),z=u.poza;
  for(const n of MENA)for(const a of OSI){const id=n+(n==="hlava"||n==="hrud"||n==="panva"?a.toUpperCase():a),v=(c[id]||0)+(id==="hlavaX"?u.hore||0:0),s=z[id]||0,r=s+(v-s)*q;z[id]=r;u.k[n].rotation[a]=r}
  z.y=(z.y||0)+((c.y||0)-(z.y||0))*q;u.k.panva.position.y=u.panva+z.y;
  u.zmz-=dt;if(u.zmz<-.13)u.zmz=1.8+Math.random()*3.5;const m=u.zmz<0?.08:c.oci||1;u.k.oci.scale.y+=(m-u.k.oci.scale.y)*Math.min(1,dt*32)}
return{nova,ozdob,hyb,farba,stiahni,prijmi,POCET,vyska:c=>POSTAVY.p[c%POCET].h,meno:c=>POSTAVY.p[c%POCET].m}
})();
