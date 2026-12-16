'use strict';
/* Night Train Station (original art). */
const stGd='#c8a24a',stDk='#1b1e2e',stCr='#ffe9b0',stWm='#ffd98a',stIn='#14142c';
function stR(c,x,y,w,h,r,col){fillRoundRect(c,x,y,w,h,r,col);}
function stL(c,x,y,x2,y2,w,col){strokeLine(c,x,y,x2,y2,w,col);}
function stT(c,s,x,y,z,col,a,b){c.font=(b?'bold ':'')+z+'px '+(b>1?'Georgia':'Verdana');
c.fillStyle=col;c.textAlign=a||'center';c.textBaseline='middle';c.fillText(s,x,y);}
function stPoly(c,p,col){c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);
for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill();}
function stBox(c,x,y,w,h,r,col,lw){c.strokeStyle=col;c.lineWidth=lw;roundRectPath(c,x,y,w,h,r);c.stroke();}
function stWheel(c,x,y,r){fillCircle(c,x,y,r,stDk);c.strokeStyle=stGd;c.lineWidth=3;
c.beginPath();c.arc(x,y,r-2,0,7);c.stroke();
for(let i=0;i<6;i++){const a=i*Math.PI/3;stL(c,x,y,x+Math.cos(a)*(r-4),y+Math.sin(a)*(r-4),3,'#8d94b8');}
fillCircle(c,x,y,6,stGd);}
function stWin(c,x,y,p){stR(c,x-14,y-20,28,40,9,stWm);stR(c,x-14,y-20,28,16,9,stCr);
if(p){fillCircle(c,x,y-3,7,'#4a2c3a');fillEllipse(c,x,y+13,10,9,'#4a2c3a');}
stBox(c,x-14,y-20,28,40,9,'#2a1d2e',3);stL(c,x,y-20,x,y+20,2,'#2a1d2e');}
function stCase(c,x,y,w,h,col){stR(c,x,y,w,h,6,col);stBox(c,x,y,w,h,6,'rgba(0,0,0,.35)',2);
for(const u of[.25,.75])stL(c,x+w*u,y,x+w*u,y+h,5,'rgba(60,35,20,.8)');
stR(c,x+w/2-11,y-5,22,7,3,'#5a3a22');fillCircle(c,x+w/2,y+h/2,4,'#e8c96a');}
function paintNightStation(ctx,variant,t){
const B=variant===1,c=ctx,R=stR,L=stL,T=stT,F=fillCircle,E=fillEllipse,G=glowWash,P=stPoly,X=stBox,W=stWheel,K=stCase;
c.fillStyle=vGrad(c,0,444,[[0,'#101636'],[.55,'#2c386e'],[1,'#2a2438']]);c.fillRect(0,0,592,444);
starField(c,11,110,{x:6,y:6,w:580,h:170},t);G(c,538,44,58,'#f5e6b8',.35);drawMoon(c,538,44,21);
P(c,[0,158,0,140,80,140,105,124,170,124,200,142,300,142,330,128,430,128,460,144,592,144,592,158],'#1c2148');
c.fillStyle='#3a3157';c.fillRect(0,150,592,190);c.strokeStyle='rgba(20,16,40,.35)';c.lineWidth=1;
for(let y=158;y<335;y+=13){c.beginPath();c.moveTo(0,y);c.lineTo(592,y);c.stroke();}
for(const wx of[118,392,452]){R(c,wx-16,152,32,44,16,'#ffca7a');X(c,wx-16,152,32,44,16,'#241c3e',3);
L(c,wx,154,wx,196,2,'#241c3e');}
R(c,22,140,62,72,4,'#1e1836');R(c,27,145,52,62,3,B?'#232a5e':'#f7c873');
if(B){drawMoon(c,53,168,13);for(let i=0;i<7;i++)drawSparkle(c,34+(i*13)%42,152+(i*17)%34,3,stCr,.9);}
else{F(c,53,166,13,'#ffdf7a');for(let i=0;i<8;i++){const a=i*Math.PI/4;
L(c,53+Math.cos(a)*16,166+Math.sin(a)*16,53+Math.cos(a)*21,166+Math.sin(a)*21,2.5,'#e8873a');}}
P(c,[27,207,53,188,79,207],B?'#3d4a8a':'#7a9a6a');T(c,'SEASIDE',53,201,9,'#fff6dd',0,1);
c.fillStyle='rgba(150,180,235,.13)';c.beginPath();c.moveTo(4,168);c.quadraticCurveTo(296,-58,588,168);
c.lineTo(588,196);c.quadraticCurveTo(296,-22,4,196);c.closePath();c.fill();
c.strokeStyle='rgba(16,20,44,.9)';c.lineWidth=5;c.beginPath();c.moveTo(4,182);c.quadraticCurveTo(296,-42,588,182);c.stroke();
c.lineWidth=2.5;c.strokeStyle='rgba(30,36,72,.85)';
for(let i=0;i<=8;i++){const u=i/8,x=lerp(14,578,u),yt=182-Math.sin(u*Math.PI)*150;
c.beginPath();c.moveTo(x,190);c.quadraticCurveTo(x+(296-x)*.12,yt+34,x+(296-x)*.2,yt);c.stroke();}
R(c,208,130,150,50,5,'#17142e');X(c,208,130,150,50,5,stGd,2);T(c,'DEPARTURES',283,140,10,stWm,0,1);
['21:40 Northgate 1','22:05 Port Lumen 2','22:30 Ember Falls 1'].forEach((r,i)=>T(c,r,283,153+i*10,9,'#d8e8e0'));
for(const lx of[196,402]){L(c,lx,58,lx,92,2.5,stIn);G(c,lx,104,44,'#ffca7a',.34+Math.sin(t*7+lx)*.04);
F(c,lx,104,9,'#ffe2a0');P(c,[lx-14,100,lx+14,100,lx+6,90,lx-6,90],'#1c2148');}
c.save();c.translate(105,40);c.rotate(Math.sin(t*.9)*.025);
L(c,-52,0,-52,14,2.5,stIn);L(c,52,0,52,14,2.5,stIn);R(c,-70,14,140,34,7,'#1e3a4a');
X(c,-70,14,140,34,7,stGd,2.5);T(c,B?'MOONVANE':'MOONVALE',0,32,19,stCr,0,2);c.restore();
L(c,300,30,300,52,4,stIn);G(c,300,84,46,stCr,.25);F(c,300,84,32,'#1e3a4a');F(c,300,84,27,'#fff3d6');
for(let i=0;i<12;i++){const a=i*Math.PI/6,s=Math.sin(a),q=Math.cos(a);
L(c,300+s*21,84-q*21,300+s*25,84-q*25,i%3?1.5:3,'#3a2c22');}
const hr=((B?10:9)+5/60)*Math.PI/6,mn=5*Math.PI/30,sc=(t%60)*Math.PI/30;
L(c,300,84,300+Math.sin(hr)*14,84-Math.cos(hr)*14,4.5,'#2a1d2e');
L(c,300,84,300+Math.sin(mn)*21,84-Math.cos(mn)*21,3,'#2a1d2e');
L(c,300,84,300+Math.sin(sc)*23,84-Math.cos(sc)*23,1.4,'#c84a3a');F(c,300,84,3.5,stGd);
L(c,505,32,505,46,3,stIn);F(c,505,68,24,stCr);F(c,505,68,21,'#7a2436');T(c,B?'3':'2',505,70,27,'#fff3d6',0,2);
c.fillStyle='#241f33';c.fillRect(0,322,592,22);for(let x=4;x<592;x+=26)c.fillRect(x,330,16,6);
L(c,0,330,592,330,3,'#9aa2c4');L(c,0,340,592,340,3,'#6a7298');
for(const car of[[-18,150],[140,152]]){const x=car[0],w=car[1];R(c,x,196,w,16,8,'#232038');
R(c,x,208,w,96,8,'#5e2a44');R(c,x,208,w,30,8,'rgba(255,190,150,.18)');
L(c,x+4,272,x+w-4,272,4,stGd);R(c,x+6,300,w-12,14,4,stDk);}
[[24,1],[62,0],[100,1],[162,!B],[198,1],[234,0],[268,1]].forEach(w=>stWin(c,w[0],238,w[1]));
R(c,292,182,70,14,7,stDk);R(c,298,194,58,116,6,'#1f4a44');R(c,308,204,38,42,6,stWm);
F(c,327,228,9,'#3a2c3a');E(c,327,246,13,10,'#3a2c3a');X(c,308,204,38,42,6,stGd,3);
F(c,327,276,15,'#7a2436');T(c,'7',327,277,17,stCr,0,2);
R(c,352,208,158,62,26,'#24554e');
c.fillStyle=vGrad(c,208,270,[[0,'rgba(255,220,170,.35)'],[1,'rgba(0,0,0,.35)']]);
roundRectPath(c,352,208,158,62,26);c.fill();
L(c,360,240,502,240,11,B?'#2a9ab8':'#e0aa3a');
for(let i=0;i<9;i++)F(c,368+i*16,222,2,stGd);
for(const bx of[392,436,478])L(c,bx,210,bx,268,4,'rgba(200,162,74,.85)');
E(c,508,239,15,33,stGd);E(c,508,239,13,31,'#183c38');
E(c,420,206,17,13,'#d8a83a');E(c,384,208,12,10,'#b8892e');
P(c,[462,212,466,176,456,164,490,164,480,176,484,212],stDk);R(c,348,296,168,16,4,stDk);
[[30,322,15],[105,322,15],[168,322,15],[262,322,15],[330,314,29],[398,314,29],[462,320,22],[505,328,14]]
.forEach(w=>W(c,w[0],w[1],w[2]));
L(c,330+Math.cos(t*2.4)*5,314+Math.sin(t*2.4)*5,462+Math.cos(t*2.4)*5,320+Math.sin(t*2.4)*5,6,'#c8cede');
R(c,512,292,26,14,3,'#a83232');F(c,540,299,7,'#3a3f58');F(c,540,320,7,'#3a3f58');
P(c,[514,306,542,340,508,340],'#8a2c2c');
if(!B)G(c,502,228,52,stWm,.75);
R(c,490,214,24,28,5,'#2a2e44');F(c,502,228,11,stGd);F(c,502,228,9,B?'#4a4f66':'#fff0bc');
for(let i=0;i<7;i++){const u=(t*.22+i/7)%1;E(c,473-u*46+Math.sin(u*9+i)*8,156-u*86,10+u*26,7+u*15,
'rgba(235,238,250,'+(.34*(1-u)).toFixed(2)+')');}
L(c,558,128,558,342,7,'#1c2148');L(c,558,140,524,140,5,'#1c2148');
R(c,544,136,28,50,6,'#17142e');X(c,544,136,28,50,6,'#8d94b8',2);
G(c,558,B?150:172,26,B?'#ff5a4a':'#4ae08a',.4+Math.sin(t*3)*.14);
F(c,558,150,8,B?'#ff5a4a':'#4a2430');F(c,558,172,8,B?'#1e3a2c':'#4ae08a');
c.fillStyle=vGrad(c,342,444,[[0,'#6a5f7a'],[1,'#3d3652']]);c.fillRect(0,342,592,102);
c.fillStyle='#e8e0cc';c.fillRect(0,342,592,7);c.fillStyle='#e0aa3a';c.fillRect(0,354,592,4);
c.strokeStyle='rgba(20,16,36,.4)';c.lineWidth=2;
for(let i=0;i<=12;i++){c.beginPath();c.moveTo(i*52,360);c.lineTo(i*66-40,444);c.stroke();}
for(const y of[378,402,428]){c.beginPath();c.moveTo(0,y);c.lineTo(592,y);c.stroke();}
for(const bn of[[8,104],[378,164]]){for(let i=0;i<3;i++)R(c,bn[0],372+i*11,bn[1],7,3,'#7a4a34');
R(c,bn[0],402,bn[1],9,3,'#96684a');L(c,bn[0]+12,402,bn[0]+12,434,7,'#241c3e');
L(c,bn[0]+bn[1]-12,402,bn[0]+bn[1]-12,434,7,'#241c3e');}
drawPottedPlant(c,560,432,1,'#3f7a52','#e88ab0');
[[122,392,118,40,'#8a5a3e'],[134,362,94,32,'#3f6a7a'],[146,336,72,28,'#a8324e'],
[268,392,66,34,'#5e7a3a'],[276,362,52,30,'#c8842e']].forEach(s=>K(c,s[0],s[1],s[2],s[3],s[4]));
if(!B)drawSittingCat(c,182,338,1,'#2c2838','#1c1928',true);
L(c,262,430,246,354,5,'#8d94b8');L(c,262,428,338,428,6,'#8d94b8');
F(c,278,436,8,'#241c3e');F(c,326,436,8,'#241c3e');
if(B){c.save();c.translate(455,394);c.rotate(-.08);R(c,-24,-10,48,20,2,'#f5eedd');
for(let i=0;i<3;i++)L(c,-18,-4+i*6,18,-4+i*6,2,'#8d94a8');L(c,0,-10,0,10,2,'#c8bfa8');c.restore();}
drawBird(c,66,424,1,'#789','#ccd','#569');drawBird(c,352,430,1,'#89a','#ede','#657');
for(let i=0;i<5;i++){const u=(t*.05+i/5)%1;E(c,u*660-40,366+Math.sin(i*7)*12,74,13,'rgba(230,235,250,.10)');}
}
const SCENE_STATION={id:'night-station',name:'Night Train Station',
tagline:'The Moonvale express is boarding tonight.',paint:paintNightStation,differences:[
{x:105,y:68,r:48,label:'The station sign lost its L.'},
{x:300,y:84,r:36,label:'The clock jumped an hour.'},
{x:505,y:68,r:32,label:'The platform became number three.'},
{x:558,y:161,r:30,label:'The signal turned red.'},
{x:502,y:228,r:46,label:'The headlamp went dark.'},
{x:408,y:240,r:36,label:'The boiler stripe turned blue.'},
{x:162,y:238,r:34,label:'A passenger vanished from the window.'},
{x:52,y:175,r:36,label:'The poster sun became a moon.'},
{x:182,y:338,r:40,label:'The cat left the suitcases.'},
{x:455,y:394,r:38,label:'A newspaper appeared on the bench.'}]};
SCENES.push(SCENE_STATION);
