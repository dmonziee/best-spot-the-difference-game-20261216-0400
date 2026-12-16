'use strict';
/* Harbour at Dawn. */
const hbC=fillCircle,hbE=fillEllipse,hbL=strokeLine,hbR=fillRoundRect,hbPi=Math.PI;
function hbP(c,p,f){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=f;c.fill();}
function hbGull(c,x,y,s,f,col){c.strokeStyle=col;c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.moveTo(x-s,y);c.quadraticCurveTo(x-s*.45,y-s*.6-f,x,y);c.quadraticCurveTo(x+s*.45,y-s*.6-f,x+s,y);c.stroke();hbE(c,x,y+1,s*.32,s*.16,col);}
function hbBoat(c,x,y,s,hull,sail,pat,flag,num,t,ph){c.save();c.translate(x,y+Math.sin(t*1.25+ph)*3);c.rotate(Math.sin(t*.85+ph)*.016);c.scale(s,s);
hbL(c,0,-94,-52,-4,1,'#4a4060');hbL(c,0,-94,56,-5,1,'#4a4060');
hbP(c,[-3,-86,-3,-7,-40,-7],'#f4e8d6');hbP(c,[3,-94,3,-7,45,-7],sail);
if(pat){c.save();c.beginPath();c.moveTo(3,-94);c.lineTo(3,-7);c.lineTo(45,-7);c.closePath();c.clip();for(let i=0;i<4;i++){c.fillStyle=i%2?'#d95f5f':'#f7b267';c.fillRect(0,-80+i*20,48,9);}c.restore();}
hbL(c,0,-100,0,2,4,'#5a4030');hbL(c,0,-7,47,-7,3,'#5a4030');
if(flag)hbP(c,[0,-102,38,-93,0,-82],'#ff6b5e');
hbP(c,[-57,-5,58,-6,44,18,34,24,-36,24,-49,15],hull);
hbL(c,-55,-3,56,-4,4,'#f4e3c2');hbL(c,-48,12,47,11,3,'#d8c8c8');
hbR(c,-34,-14,20,10,2,'#8a6844');hbC(c,-24,8,3,'#ffe9b0');hbC(c,26,7,3,'#ffe9b0');
if(num){c.fillStyle='#fff7e6';c.font='bold 16px Verdana';c.textAlign='center';c.fillText(num,1,16);}
glowWash(c,-50,-16,13,'#ffca7a',.55);hbC(c,-50,-16,3.4,'#ffe2a0');c.restore();}
function hbCrate(c,x,y,w,h,col){hbR(c,x,y,w,h,3,col);c.strokeStyle='#5a3a26';c.lineWidth=2;c.strokeRect(x+2,y+2,w-4,h-4);hbL(c,x+3,y+3,x+w-3,y+h-3,2,'#7a5a3e');hbL(c,x+w-3,y+3,x+3,y+h-3,2,'#7a5a3e');}
function hbBarrel(c,x,y,w,h,col){hbR(c,x,y,w,h,7,col);hbE(c,x+w/2,y+3,w/2,5,'#e8d8b8');hbL(c,x+2,y+h*.34,x+w-2,y+h*.34,3,'#4c3a30');hbL(c,x+2,y+h*.72,x+w-2,y+h*.72,3,'#4c3a30');}
function hbHouse(c,x,y,w,h,wall,roof){hbR(c,x,y,w,h,2,wall);hbP(c,[x-4,y,x+w/2,y-17,x+w+4,y],roof);hbR(c,x+w-11,y-24,7,13,1,'#6b4a4a');drawWindow(c,x+6,y+9,10,13,true,'#43303a');drawWindow(c,x+w-17,y+9,10,13,true,'#43303a');hbR(c,x+w/2-5,y+h-17,10,17,4,'#4a3348');}
function paintHarbourDawn(ctx,variant,t){
const B=variant===1,c=ctx,rng=makeRng(seedFromWord('harbour-dawn'));
c.fillStyle=vGrad(c,0,258,[[0,'#171e42'],[.34,'#4b3468'],[.62,'#a44e6e'],[.84,'#e07a63'],[1,'#f7b267']]);c.fillRect(0,0,592,258);
for(let i=0;i<80;i++){const x=rng()*592,y=rng()*120;c.globalAlpha=(1-y/130)*(.35+.5*rng());hbC(c,x,y,rng()*1.4+.5,'#fff4d6');}
c.globalAlpha=1;
for(const k of[[105,108,1,'#7a4a72',.55],[330,72,1.25,'#5d3d68',.5],[455,128,.85,'#c96a72',.5],[225,150,.8,'#e58a72',.45]]){c.globalAlpha=k[4];hbE(c,k[0],k[1],52*k[2],11*k[2],k[3]);hbE(c,k[0]-30*k[2],k[1]+5*k[2],34*k[2],8*k[2],k[3]);hbE(c,k[0]+34*k[2],k[1]+5*k[2],38*k[2],9*k[2],k[3]);}
c.globalAlpha=1;glowWash(c,168,198,86,'#ffb267',.75);hbC(c,168,198,B?27:38,'#ffcf7d');hbC(c,168,198,B?21:31,'#ffe9b0');
const ba=hbPi-.02+Math.sin(t*.4)*.16,bx=502+Math.cos(ba)*360,by=84+Math.sin(ba)*360;
hbP(c,[502,84,bx,by-24,bx,by+24],'rgba(255,224,150,.07)');hbP(c,[502,84,bx,by-10,bx,by+10],'rgba(255,236,180,.07)');
if(!B)hbGull(c,88+Math.sin(t*.5)*6,62+Math.cos(t*.7)*3,17,Math.sin(t*6)*4,'#2c2a4a');
for(const g of[[180,50,15,0],[258,80,12,2],[362,52,16,4],[432,96,11,1],[312,118,9,3]])hbGull(c,g[0]+Math.sin(t*.45+g[3])*7,g[1]+Math.cos(t*.6+g[3])*3,g[2],Math.sin(t*6+g[3]*2)*4,'#35315a');
hbP(c,[0,252,0,232,90,218,190,234,300,222,410,240,592,230,592,252],'#5a446e');
hbP(c,[0,254,0,214,58,196,128,220,168,254],'#3d2c56');
for(let i=0;i<16;i++){const x=8+rng()*130,y=206+rng()*26;hbP(c,[x,y-13,x+5,y,x-5,y],'#2c2145');}
hbHouse(c,14,222,42,32,'#7a5570','#3c2a4e');hbHouse(c,62,230,36,26,'#8a5f63','#46304e');hbHouse(c,104,238,30,20,'#6e4f6e','#382a4c');
drawSmoke(c,45,196,t,7);drawSmoke(c,88,204,t,11);
c.fillStyle=vGrad(c,252,444,[[0,'#c96a5e'],[.14,'#7a5570'],[.42,'#35506e'],[1,'#1d3350']]);c.fillRect(0,252,592,192);
c.fillStyle='#e8b888';c.fillRect(0,252,592,2);
for(let i=0;i<64;i++){const y=258+rng()*138,w=8+rng()*30*(1+(y-258)/90),x=168+(rng()-.5)*(26+(y-258)*.9);c.globalAlpha=.25+.55*Math.abs(Math.sin(t*1.6+i));hbL(c,x-w/2,y,x+w/2,y,2.2,'#ffd98e');}
for(let i=0;i<95;i++){const x=rng()*592,y=258+rng()*140;c.globalAlpha=.1+.22*rng();hbL(c,x,y,x+10+rng()*26,y,1.6,rng()>.5?'#bfe3ea':'#ffd9b0');}
c.globalAlpha=1;
hbP(c,[352,250,352,232,364,250],'#463a5e');hbP(c,[344,252,370,252,364,257,350,257],'#463a5e');
const hbRefl=(x,y,w,col)=>{for(let i=0;i<9;i++){const ww=w*(1-i*.07)*(.75+.25*Math.sin(t*2+i*1.7));c.globalAlpha=.34-i*.03;hbL(c,x-ww/2,y+i*7,x+ww/2,y+i*7,3,col);}c.globalAlpha=1;};
hbRefl(122,356,74,'#7a4a56');hbRefl(292,368,92,'#2e5a6e');hbRefl(428,350,60,'#8a5a3a');hbRefl(502,296,30,'#e8dcc8');
hbP(c,[446,292,462,258,492,248,528,252,556,266,574,292,560,300,470,300],'#3a3350');
hbP(c,[462,292,486,262,516,258,548,274,560,292],'#4c4266');
for(let i=0;i<12;i++){c.globalAlpha=.35+.4*rng();c.strokeStyle='#eaf6f4';c.lineWidth=2;c.beginPath();c.arc(452+rng()*112,288+rng()*10,5+rng()*7,hbPi*1.05,hbPi*1.95);c.stroke();}
c.globalAlpha=1;c.save();c.beginPath();c.moveTo(486,262);c.lineTo(490,112);c.lineTo(514,112);c.lineTo(520,262);c.closePath();c.clip();
c.fillStyle='#f6ead2';c.fillRect(484,110,40,154);c.fillStyle='#d94f4f';c.fillRect(484,124,40,24);c.fillRect(484,214,40,26);
c.fillStyle=B?'#1f7a78':'#d94f4f';c.fillRect(484,168,40,28);c.fillStyle='#c8b0a8';c.fillRect(508,110,16,154);c.restore();
hbL(c,486,262,490,112,2,'#6a5a72');hbL(c,520,262,514,112,2,'#6a5a72');
drawWindow(c,497,190,10,14,true,'#43303a');hbR(c,494,238,15,24,6,'#43304e');hbR(c,484,104,36,9,3,'#2e2a4c');
hbL(c,486,96,518,96,2.4,'#2e2a4c');if(!B)glowWash(c,502,84,34,'#ffe2a0',.95);
hbR(c,491,70,22,27,3,B?'#33404f':'#ffe9a3');hbL(c,502,70,502,97,2,'#2e2a4c');
c.strokeStyle='#2e2a4c';c.lineWidth=2.4;c.strokeRect(491,70,22,27);
hbP(c,[487,70,502,52,517,70],'#2e2a4c');hbC(c,502,50,3.4,'#e4574f');
hbBoat(c,428,322,.72,'#a85a34','#f2c063',false,!B,null,t,4.1);
hbBoat(c,122,330,.82,'#7a3b4e','#bcd8e8',false,false,B?'9':'7',t,1.3);
hbBoat(c,292,338,1.02,'#24586b','#f7ead0',!B,false,null,t,2.6);
const hbBuoy=(x,y,col,ph)=>{const bob=Math.sin(t*1.7+ph)*3;c.globalAlpha=.35;hbE(c,x,y+13,17,4,'#bfe3ea');c.globalAlpha=1;hbP(c,[x-11,y+9+bob,x+11,y+9+bob,x+6,y-9+bob,x-6,y-9+bob],col);hbR(c,x-9,y-2+bob,18,6,2,'#fff4e0');hbL(c,x,y-9+bob,x,y-18+bob,3,'#4c3a30');hbC(c,x,y-20+bob,4,'#ffd98e');};
hbBuoy(560,374,'#e88a3a',.5);hbBuoy(352,374,'#d94f4f',2.2);hbBuoy(206,352,B?'#2e9e6b':'#d94f4f',4);
c.fillStyle=vGrad(c,400,444,[[0,'#4c4266'],[1,'#2c2748']]);c.fillRect(0,400,592,44);
c.fillStyle='#6e5a72';c.fillRect(0,400,592,7);c.fillStyle='#e8b888';c.fillRect(0,400,592,2);
for(let x=14;x<592;x+=34)hbL(c,x,408,x-5,444,2,'#241f42');
hbL(c,0,424,592,424,2,'#241f42');
for(const bx of[58,196,452,566]){hbR(c,bx,386,11,17,4,'#332c50');hbE(c,bx+5,387,6,3,'#8a7a92');}
drawBulbString(c,30,346,368,348,20,11,['#ffd98a','#ff9d8a','#9adbe8'],t,0);
hbL(c,30,402,30,346,4,'#332c50');glowWash(c,30,342,17,'#ffca7a',.7);hbC(c,30,342,4.4,'#ffe2a0');
hbCrate(c,22,364,56,38,'#9a7048');hbCrate(c,32,332,42,34,'#b08254');hbCrate(c,80,374,40,28,'#86603e');
hbBarrel(c,126,362,30,40,'#7a5a72');hbBarrel(c,158,368,27,34,'#5f6e7a');
for(let i=0;i<4;i++){c.strokeStyle=i%2?'#c9a876':'#a8855c';c.lineWidth=3;c.beginPath();c.ellipse(214,394-i*3,24-i*4,7-i,0,0,hbPi*2);c.stroke();}
for(let i=0;i<3;i++){const y=398-i*17;c.strokeStyle='#6e5138';c.lineWidth=2.6;c.beginPath();c.arc(262,y,24,hbPi,0);c.stroke();hbL(c,238,y,286,y,2.6,'#6e5138');for(let k=-2;k<=2;k++)hbL(c,262+k*10,y,262+k*7,y-22,1.4,'#7a5c40');}
drawBird(c,53,330,.8,'#e8eef2','#ffffff','#7d93a8');
hbL(c,368,402,368,348,5,'#332c50');glowWash(c,368,344,17,'#ffca7a',.7);hbC(c,368,344,4.4,'#ffe2a0');
drawHangingSign(c,289,374,158,34,B?'GULLWANG HARBOUR':'GULLWING HARBOUR','#274156','#ffe8b8');
hbCrate(c,480,364,78,38,'#9a7048');hbCrate(c,492,340,52,26,'#b08254');hbBarrel(c,452,370,26,32,'#6e5a4a');
drawSittingCat(c,518,342,1,B?'#8a93a6':'#d98243',B?'#5d6577':'#a85a2c',true);
}
const SCENE_HARBOUR={id:'harbour-dawn',name:'Harbour at Dawn',tagline:'First light over the fishing fleet.',paint:paintHarbourDawn,differences:[
{x:88,y:62,r:34,label:'A gull vanished.'},{x:502,y:84,r:34,label:'The lighthouse lamp went dark.'},
{x:168,y:198,r:40,label:'The rising sun shrank.'},{x:502,y:182,r:36,label:'One lighthouse stripe turned teal.'},
{x:305,y:290,r:42,label:"The middle boat's sail lost its stripes."},{x:442,y:252,r:30,label:'The little boat lost its red flag.'},
{x:122,y:340,r:34,label:"The left boat's number changed from 7 to 9."},{x:206,y:352,r:32,label:'The red buoy turned green.'},
{x:368,y:391,r:48,label:"The harbour sign's spelling changed."},{x:518,y:318,r:36,label:'The harbour cat turned grey.'}]};
SCENES.push(SCENE_HARBOUR);
