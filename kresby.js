// Kresby: panáčikovia, ikony políčok a horská mapa
const FARBY=["#d3204b","#1f63b5","#ffb300","#2f8f3a","#8a3fa0","#f2701d","#12908f","#e86aa6"];
const TMA="#12325e";
// Portréty 32 postáv sú v jednom obrázku postavy.webp (8 stĺpcov, 4 riadky)
const figInner=c=>`<svg x="0" y="-5" width="40" height="59" viewBox="${(c%8)*40} ${Math.floor(c/8)%4*50} 40 50"><image href="postavy.webp" width="320" height="200"/></svg>`;
const fig=c=>`<span class="fig" aria-hidden="true" style="background-position:${(c%8)/7*100}% ${Math.floor(c/8)%4/3*100}%"></span>`;

const POLE={
 fwd:["Skratka","Posuň sa o 2 políčka dopredu.","#ffc61a"],
 x2:["Dvojité body","Keď najbližšie uhádneš, ideš o dvojnásobok.","#ffc61a"],
 shield:["Štít","Ochráni ťa pred najbližšou pascou.","#ffc61a"],
 again:["Ťah navyše","V ďalšom kole si tému vyberáš ty.","#ffc61a"],
 back:["Zosuv","Vráť sa o 2 políčka.","#d3204b"],
 skip:["Zaspal si","Vynecháš svoj najbližší ťah pri výbere témy.","#d3204b"],
 half:["Rozbité hodinky","Pri tvojom najbližšom slove majú ostatní len polovicu času.","#d3204b"],
 duel:["Súboj","Kto skôr poskladá prehádzané slovo? Ak vyhráš, vymeníš si miesto s hráčom pred tebou.","#1272dd"],
 lan:["Lanovka","Vyvezie ťa o 3 políčka dopredu.","#ffc61a"],
 med:["Medveď","Utekáš pred ním 3 políčka späť.","#d3204b"],
 del:["Delfín","Odvezie ťa o 3 políčka dopredu.","#ffc61a"],
 vln:["Veľká vlna","Odnesie ťa o 1 až 4 políčka späť.","#d3204b"],
 dier:["Čierna diera","Prenesie ťa na náhodné políčko v okolí.","#7a3fd0"],
 ufo:["UFO","Vymení ti miesto s náhodným hráčom.","#7a3fd0"],
 dar:["Darček","Ukrýva dvojité body, štít alebo ťah navyše.","#ffc61a"],
 lad:["Ľad","Pošmykneš sa o 1 až 3 políčka dopredu alebo späť.","#d3204b"],
 fin:["Cieľ","Uhádni finálové slovo a vyhráš.","#ffffff"]};
// Mapy na výber a názvy, ktoré sú na každej iné
const MAPY={tatry:["Tatry",{}],more:["More",{back:["Odliv","Stiahne ťa o 2 políčka späť.","#d3204b"]}],vesmir:["Vesmír",{back:["Porucha rakety","Vráť sa o 2 políčka.","#d3204b"]}],vianoce:["Vianoce",{back:["Závej","Vráť sa o 2 políčka.","#d3204b"]}]};
const popis=(k,sv)=>MAPY[sv]?.[1][k]||POLE[k];
const IKONA={
 lan:`<path d="M-9-6 9-9M0-7.500V-3M-7-3H7V6H-7ZM0-3V6"/>`,
 med:`<path d="M-5 3Q0-4 5 3 6 8 0 7-6 8-5 3ZM-8-2V-3M-3-7V-8M3-7V-8M8-2V-3"/>`,
 del:`<path d="M-9 3Q-5-7 4-5L9-5Q8 1 2 4-3 6-8 9L-6 4ZM-1-6 0-9 4-5"/>`,
 vln:`<path d="M-9 4Q-6 0-3 4 0 8 3 4 6 0 9 4M-9-4Q-6-8-3-4 0 0 3-4 6-8 9-4"/>`,
 dier:`<path d="M0 0Q3-2 3 1 1 5-3 3-7-1-3-5 3-8 7-3 9 4 3 8-3 10-7 6"/>`,
 ufo:`<path d="M-9 2Q0-3 9 2 0 7-9 2ZM-4-1Q-4-7 0-7 4-7 4-1M-4 8V9M4 8V9"/>`,
 lad:`<path d="M0-9V9M-8-4.500 8 4.500M-8 4.500 8-4.500M-3-8 0-5 3-8M-3 8 0 5 3 8"/>`,
 dar:`<path d="M-8-3H8V8H-8ZM0-3V8M0-3Q-7-4-5-8-1-9 0-3 1-9 5-8 7-4 0-3"/>`,
 fwd:`<path d="M-7 1 0-6l7 7M-7 8l7-7 7 7"/>`,
 x2:`<text y="6" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="800" font-size="17" stroke="none" fill="${TMA}">×2</text>`,
 shield:`<path d="M0-9 8-6V1Q7 7 0 10-7 7-8 1v-7Z"/>`,
 again:`<path d="M7-3A8 8 0 1 0 8 3M8-9v6H2"/>`,
 back:`<path d="M-7-8 0-1l7-7M-7-1 0 6l7-7"/>`,
 skip:`<path d="M3-9A9 9 0 1 0 9 4 8 8 0 0 1 3-9Z"/>`,
 half:`<path d="M-6-9H6M-6 9H6M-5-9Q-5-3 0 0 5 3 5 9M5-9Q5-3 0 0-5 3-5 9"/>`,
 duel:`<path d="M-8-8 6 6M8-8-6 6M3 8l5-5M-3 8l-5-5"/>`,
 fin:`<path d="M-4 9V-9L8-5-4 0"/>`};
function pole(k,n,r=18){
  const f=k?POLE[k][2]:"#fffdf8",s=k&&f!=="#ffc61a"&&k!=="fin"?"#fffdf8":TMA;
  return `<ellipse cy="4" rx="${r}" ry="${r*.92}" fill="${TMA}" opacity=".45"/><circle r="${r}" fill="${f}" stroke="${TMA}" stroke-width="2.500"/>`+
   (k?`<g fill="none" stroke="${s}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" transform="scale(${r/18})">${IKONA[k]}</g>`
     :`<text y="6" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="800" font-size="${r*.95}" fill="${TMA}">${n}</text>`);
}
const ikona=k=>`<svg viewBox="-23 -23 46 48" aria-hidden="true">${pole(k,1,20)}</svg>`;

// Cesta sa kľukatí od chalúpky dole až na vrchol; políčka sú na nej rozložené rovnomerne.
function cesta(len){
  const r=len<18?3:len<25?4:5, y0=404,y1=128,h=(y0-y1)/(r-1); let d="",b=[];
  for(let i=0;i<r;i++){const y=y0-i*h,w=Math.min(160,182-h/2)-i*(56/(r-1)),a=i%2?200+w:200-w,z=400-a;
    d+=(i?`A${h/2} ${h/2} 0 0 ${i%2?0:1} ${a} ${y}`:`M${a+10} ${y}`)+`L${i===r-1?200+(z-200)*.5:z} ${y}`}
  d+=`Q${200+(r%2?1:-1)*60} 78 206 62`;
  const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d",d);
  const L=p.getTotalLength(); for(let i=0;i<=len;i++){const q=p.getPointAtLength(L*i/len);b.push([q.x,q.y])}
  return{d,b};
}
const strom=(x,y,s=1,f="#2c7a45")=>`<g transform="translate(${x} ${y})scale(${s})"><path d="M-2 0h4v7h-4z" fill="#5b2f1c"/><path d="M0-34 9-18H5l8 12H6L15 3h-30l9-9h-7l8-12h-4Z" fill="${f}"/></g>`;
const oblak=(x,y,s)=>`<path transform="translate(${x} ${y})scale(${s})" d="M0 20a12 12 0 0 1 4-23 18 18 0 0 1 34-4 14 14 0 0 1 20 10 9 9 0 0 1 2 17Z" fill="#fffdf8" opacity=".9"/>`;
function scena(){
  const lesy=[[-60,215],[-20,232],[-92,250],[20,205],[388,214],[420,236],[460,220],[500,250],[372,196],[-130,235]];
  return `<rect x="-900" y="-900" width="2200" height="1200" fill="#9fdcf4"/><circle cx="58" cy="18" r="25" fill="#ffcd2e"/>${oblak(286,-14,1)}${oblak(-170,30,1.500)}${oblak(480,10,1.400)}${oblak(60,-150,1.300)}${oblak(300,-260,1.200)}
  <path d="M-900 250-560 90-420 170-280 70-150 160-40 84 60 170 330 90 420 60 520 150 640 50 800 170 1300 90V450H-900Z" fill="#8fb4d6"/>
  <path d="M-40 270 78 142 118 150 168 72Q190 44 226 52L240 74 268 96 300 152 340 164 450 270Z" fill="#5f7fa6"/>
  <path d="M226 52 240 74 268 96 300 152 340 164 450 270H250L222 180 236 120Z" fill="#4a678f"/>
  <path d="M168 72Q190 44 226 52L240 74 254 85 238 100 226 88 212 112 196 92 180 108 160 84Z" fill="#fffdf8"/>
  <path d="M-900 260Q-500 190-200 238T200 214 600 232 1300 210V900H-900Z" fill="#4f9f4c"/>
  ${lesy.map(([x,y],i)=>strom(x,y,.9+(i%3)*.15,i%2?"#2c7a45":"#236a3c")).join("")}
  <path d="M-900 330Q-300 250 60 292T520 280 1300 300V900H-900Z" fill="#86c94f"/>
  <path d="M-900 420Q-200 350 160 372T700 352 1300 380V1200H-900Z" fill="#6fb53f"/>
  ${[[-70,330],[470,322],[-120,360],[520,372],[-60,418],[466,420],[560,330],[-190,400]].map(([x,y],i)=>strom(x,y,1.100+(i%3)*.2,i%2?"#2c7a45":"#1f6338")).join("")}`;
}
const chalupa=`<g transform="translate(30 380)"><path d="M-26 0V-24H26V0Z" fill="#4b2416"/><path d="M-32-22-18-46H18L32-22Z" fill="#7a4324" stroke="#35170d" stroke-width="2"/><path d="M-24-4l5-5 5 5 5-5 5 5M24-4l-5-5-5 5M-24-20h48" fill="none" stroke="#fffdf8" stroke-width="1.800"/><path d="M4 0v-14h10V0Z" fill="#d3204b"/><rect x="-16" y="-17" width="9" height="7" fill="#ffcd2e"/></g>`;
