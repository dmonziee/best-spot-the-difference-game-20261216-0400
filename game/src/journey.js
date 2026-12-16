const GUIDE_NAME = 'Lumi'; const RIVAL_NAME = 'Nox';
const STORY=[
['Lantern Lane',"I'm Lumi! Six lanterns went dark. Spot the changes!",'One relit! Onward — something smells sweet.'],
['Cozy Bakery','The bakery lantern hides in bread and jam!','Flame restored! Next: koi pond.'],
['Koi Pond Garden','Shh... the pond lantern sleeps under leaves.','The koi shine! Harbour next.'],
['Harbour at Dawn','Gulls, salt air, one dark harbour lantern!','Harbour light burns bright. Brr, snow!'],
['Snowy Cabin','Snow muffles changes. The cabin needs us!','Warm again! Last: night train.'],
['Night Train Station','Last lantern, last train! Nox is close!','All six glow! Journey complete!'],
].map(([place,intro,outro])=>({place,intro,outro}));
const storyLine=(i,p)=>STORY[i<0?0:i>5?5:i|0][p=='outro'?'outro':'intro'];
const el=id=>typeof document!='undefined'&&document.getElementById(id);
function renderJourney(stars,cur){
const map=el('journey-map');
if(map)map.innerHTML=STORY.map((s,i)=>{
const d=stars?.[i]>0?' done':'';
return (i?`<span class="journey-link${d}"></span>`:'')+
`<span class="journey-node${d}${i==cur?' current':''}" title="${s.place}">${i+1}</span>`;
}).join('');}
const ALBUM_KEY='twin-lanterns-album';
function albumLoad(){
try{const a=JSON.parse(localStorage.getItem(ALBUM_KEY)||'[]');
return new Set(Array.isArray(a)?a.filter(k=>typeof k=='string'&&/:\d+$/.test(k)&&SCENES.some(s=>k.startsWith(s.id+':')&&+k.slice(s.id.length+1)<s.differences.length)):[]);
}catch{return new Set();}}
function albumSave(set){try{localStorage.setItem(ALBUM_KEY,JSON.stringify([...set]));}catch{}}
function albumRecord(set,id,i){
const key=id+':'+i;
if(!set||set.has(key))return false;
set.add(key);albumSave(set);return true;
}
const albumCount=set=>set?set.size:0;
const mkEl=(t,cls,x)=>{const e=document.createElement(t);e.className=cls;e.textContent=x??'';return e;};
function renderAlbum(set,scenes){
if(!Array.isArray(scenes))return;
const grid=el('album-grid'),sum=el('album-summary');
let f=0,t=0;
if(grid)grid.textContent='';
scenes.forEach((sc,i)=>{
const ds=sc.differences||[];t+=ds.length;
const gr=mkEl('section','album-scene'),ul=mkEl('ul','album-list');
gr.append(mkEl('h3','',sc.name||STORY[i]?.place));
ds.forEach((d,j)=>{
const hit=!!set?.has(sc.id+':'+j);if(hit)f++;
ul.append(mkEl('li','album-item '+(hit?'found':'missing'),hit?d.label:'? ? ? — undiscovered'));
});
gr.append(ul);grid?.append(gr);
});
if(sum)sum.textContent=`${f} of ${t} differences journaled · ${t?Math.round(100*f/t):0}%`;
}
const raceInterval=(d,i)=>Math.max(5,
({casual:20,classic:16,expert:12}[(d+'').toLowerCase()]||16)
+[0,.8,-.6,.5,-.4,.7][((i|0)%6+6)%6]);
function rivalLine(f,t){
const lines=['Catch me if you can!','Quicker than you look.','Halfway? Warming up.',
"Almost there — don't blink!",'You win — light suits you.'];
const i=t>0&&f>=t?4:f<=0?0:f>=t-2?3:f>=t/2?2:1;
return RIVAL_NAME+': '+lines[i];
}
// Lumi art: centre x,y; height s; mood.
function drawGuide(ctx,x,y,s,mood){
if(!ctx)return;
const c=ctx,u=(s||100)/100,m=mood,ink='#263238';
const C=(a,b,r,f)=>{c.beginPath();c.arc(a,b,r,0,7);c.fillStyle=f;c.fill();};
const P=(p,f)=>{c.beginPath();p.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](a,b));c.closePath();c.fillStyle=f;c.fill();};
const L=(a,b,d,e,w,f)=>{c.strokeStyle=f;c.lineWidth=w;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();};
c.save();c.translate(x,y);c.scale(u,u);
const gr=m=='happy'?44:m=='sleepy'?25:35;
C(34,12,gr,'#ffc45629');C(34,12,gr*.62,'#ffc45638');
[-1,1].forEach(d=>P([[8*d,-36],[20*d,-52],[22*d,-30]],'#e8873a'));
C(0,-20,25,'#0f766e');C(0,-19,19,'#ffe8d2');
c.strokeStyle=ink;c.lineWidth=2.2;
[-7,7].forEach(e=>{
if(m=='happy'){c.beginPath();c.arc(e,-19,3.4,3.5,6);c.stroke();}
else if(m=='sleepy')L(e-3,-20,e+3,-20,2.2,ink);
else C(e,-20,m=='wow'?3:2.4,ink);
});
if(m=='wow')C(0,-9,3.4,ink);
else if(m=='sleepy')L(-3,-10,3,-10,2.2,ink);
else{c.beginPath();c.arc(0,-13,6,.5,2.7);c.stroke();}
P([[-14,-2],[14,-2],[23,46],[-23,46]],'#12808a');
c.fillStyle='#f59e0b';c.fillRect(-15,-5,30,9);
L(14,12,30,2,7,'#0f766e');
c.fillStyle='#8a5a2b';c.fillRect(25,0,18,4);c.fillRect(25,20,18,4);
C(34,12,8,m=='sleepy'?'#fbbf24':'#ffd166');C(34,12,3.4,'#fff7d6');
c.restore();
}
