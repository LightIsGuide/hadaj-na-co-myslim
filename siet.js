// Spojenie telefónov. Hlavný telefón zdieľa stav hry, ostatní posielajú svoje akcie.
// Na claude.ai ide cez "room", na bežnej webovej adrese cez PeerJS.
const Siet=(()=>{
const vClaude=()=>!!window.claude?.use;
const cakaj=(p,ms)=>Promise.race([p,new Promise((_,x)=>setTimeout(()=>x(Error("cas")),ms))]);
const skript=u=>new Promise((ok,zle)=>{const s=document.createElement("script");s.src=u;s.onload=ok;s.onerror=()=>zle(Error("skript"));document.head.append(s)});

// cb: {stav(s), akcie(dev,zoznam), pripojeni([dev]), spojenie(bool)}
async function room(rola,kod,dev,cb){
  const r=await cakaj(window.claude.use("room"),15000); if(!r)throw Error("ucet");
  const m=await cakaj(r.join("hra-"+kod.toLowerCase()),12000);
  let dok=null;
  m.onPeers(({peers})=>{
    if(rola==="host"){
      const z=[];for(const p of peers){const d=p.presence;if(d.r==="hrac"&&typeof d.dev==="string"&&!p.sameTab){z.push(d.dev);cb.akcie(d.dev,d.q)}}
      cb.pripojeni(z);
    }else{const h=peers.find(p=>p.presence.r==="host");cb.spojenie(!!h);if(h&&typeof h.presence.s==="string"){try{cb.stav(JSON.parse(h.presence.s))}catch{}}}
  },()=>cb.spojenie(false));
  if(rola==="hrac")m.presence({r:"hrac",dev,q:[]});
  return{posli(x){dok=x;m.presence(rola==="host"?{r:"host",s:JSON.stringify(x)}:{q:x}).catch(()=>cb.chyba?.())},koniec(){m.leave().catch(()=>{})}};
}
async function peer(rola,kod,dev,cb){
  if(!window.Peer)await skript("https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js");
  const id="hadajnaco-"+kod.toLowerCase(),opt=window.HADAJ_PEER||{}; let P,zive=true,dok=null,hotovo;
  const prve=new Promise(r=>hotovo=r);
  if(rola==="host"){
    const kon=new Map(); // spojenie -> [zariadenie, naposledy]
    const zoznam=()=>cb.pripojeni([...new Set([...kon.values()].map(v=>v[0]).filter(Boolean))]);
    const start=()=>{ if(!zive)return; P=new Peer(id,opt);
      P.on("open",()=>hotovo(true));
      P.on("connection",c=>{kon.set(c,[null,Date.now()]);
        c.on("open",()=>dok&&c.send({s:dok}));
        c.on("data",d=>{if(!d||typeof d.dev!=="string")return;const n=kon.get(c)?.[0]!==d.dev;kon.set(c,[d.dev,Date.now()]);if(n)zoznam();cb.akcie(d.dev,d.q)});
        const pa=()=>{if(kon.delete(c))zoznam()};c.on("close",pa);c.on("error",pa)});
      P.on("disconnected",()=>setTimeout(()=>{if(zive&&!P.destroyed)try{P.reconnect()}catch{}},1500));
      P.on("error",e=>{if(e.type==="unavailable-id"||P.destroyed){P.destroy();setTimeout(start,3000)}});
    };start();
    const iv=setInterval(()=>{for(const[c,v]of kon){if(Date.now()-v[1]>20000){kon.delete(c);c.close();zoznam()}else if(c.open&&dok)c.send({s:dok})}},4000);
    await cakaj(prve,20000).catch(e=>{zive=false;clearInterval(iv);P.destroy();throw e});
    return{posli(x){dok=x;for(const c of kon.keys())if(c.open)c.send({s:x})},koniec(){zive=false;clearInterval(iv);P.destroy()}};
  }
  let c=null,nap=0,zac=0; dok=[];
  const daj=()=>{if(c?.open)c.send({dev,q:dok})};
  const spoj=()=>{ if(!zive||!P||P.destroyed||P.disconnected)return; zac=Date.now();try{c?.close()}catch{}
    const k=c=P.connect(id,{reliable:true}); if(!k)return;
    k.on("open",daj);k.on("close",()=>{if(k===c)nap=zac=0});k.on("data",d=>{if(k!==c||!d?.s)return;nap=Date.now();cb.spojenie(true);cb.stav(d.s)})};
  const novy=()=>{P=new Peer(opt);P.on("open",spoj);P.on("error",e=>{if(e.type==="peer-unavailable")cb.niet?.()})};novy();
  const iv=setInterval(()=>{const t=Date.now();daj();
    if(t-nap>9500&&t-zac>6000){cb.spojenie(false);zac=t;if(P.destroyed)novy();else if(P.disconnected){try{P.reconnect()}catch{P.destroy();novy()}}else spoj()}},2500);
  return{posli(x){dok=x;daj()},koniec(){zive=false;clearInterval(iv);P.destroy()}};
}
const spoj=(...a)=>(vClaude()?room:peer)(...a);
async function qr(text){
  if(!window.qrcode)await skript("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js");
  const q=qrcode(0,"M");q.addData(text);q.make();const n=q.getModuleCount();let d="";
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-1 -1 ${n+2} ${n+2}" role="img" aria-label="QR kód na pripojenie"><path d="${d}" fill="#000" shape-rendering="crispEdges"/></svg>`;
}
return{spoj,qr,vClaude,skript};
})();
