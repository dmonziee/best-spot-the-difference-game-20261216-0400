'use strict';
/* Snowy Cabin. */
const cbF=fillCircle,cbE=fillEllipse,cbL=strokeLine,cbR=fillRoundRect,cbG=glowWash,cbM=makeRng,cbQ=randRange,cbSi=Math.sin;
const cbSn='#eef8ff',cbSh='#5a82af66';
function cbP(c,p,col){c.fillStyle=col;c.beginPath();
for(let i=0;i<p.length;i+=2)i?c.lineTo(p[i],p[i+1]):c.moveTo(p[i],p[i+1]);c.closePath();c.fill();}
function cbT(c,x,y,s,col){
cbE(c,x,y+3,s*.3,s*.045,'#5078aa59');c.fillStyle='#4a3220';c.fillRect(x-s*.035,y-s*.15,s*.07,s*.15);
for(let i=0;i<4;i++){const w=s*(.54-i*.1),by=y-i*s*.19,ty=by-s*.4;
c.fillStyle=col;c.beginPath();c.moveTo(x,ty);c.lineTo(x-w/2,by);
c.quadraticCurveTo(x,by-s*.08,x+w/2,by);c.closePath();c.fill();
cbL(c,x-w*.27,ty+s*.18,x+w*.29,ty+s*.17,Math.max(1.3,s*.022),'#e8f6ffcc');}}
function cbA(c,t,B){
for(const[base,amp,th,col,ph]of[[34,16,58,'#40ffb326',0],[64,22,74,'#2dd2dc21',2.1],[98,18,52,'#966eff1c',4.2]]){
c.fillStyle=col;c.beginPath();
for(let x=-20;x<=612;x+=16){const y=base+cbSi(x*.011+ph+t*.22)*amp;x<0?c.moveTo(x,y):c.lineTo(x,y);}
for(let x=612;x>=-20;x-=16)c.lineTo(x,base+th+cbSi(x*.011+ph+t*.22)*amp);
c.closePath();c.fill();}
for(let x=8;x<592;x+=17){const y=30+cbSi(x*.011+t*.22)*16;
c.globalAlpha=.025+.03*(1+cbSi(t*1.6+x*.09))/2;
cbL(c,x,y,x-14,y+78+18*cbSi(x*.05),7,'#6effcd');}
c.globalAlpha=1;c.lineCap='round';
for(const[w,col]of[[34,B?'#c65cff30':'#37ffb330'],[20,B?'#c65cff52':'#37ffb352'],[10,B?'#e8a0ff80':'#aaffdc80']]){
c.strokeStyle=col;c.lineWidth=w;c.beginPath();
for(let x=138;x<=194;x+=8){const y=52+cbSi(x*.02+t*.22)*9;x===138?c.moveTo(x,y):c.lineTo(x,y);}
c.stroke();}}
function cbW(c,x,y,lit,t,star){
if(lit)cbG(c,x+21,y+21,42,'#ffb347',.34+.035*cbSi(t*7+x));
cbR(c,x-4,y-4,50,50,5,'#5a3a22');
c.fillStyle=lit?vGrad(c,y,y+42,[[0,'#ffe9a8'],[1,'#e07f35']]):vGrad(c,y,y+42,[[0,'#33506b'],[1,'#16283e']]);
c.fillRect(x,y,42,42);
if(lit){for(const s of[0,1])cbP(c,[x+s*42,y,x+13+s*16,y,x+5+s*32,y+30,x+s*42,y+34],'#a52d37d9');
if(star)drawSparkle(c,x+21,y+17,9,'#fff6cf',.95);
else cbF(c,x+21,y+34,8,'#2e6b3e');}
else cbL(c,x+6,y+36,x+30,y+8,5,'#bedcf547');
cbL(c,x+21,y,x+21,y+42,4,'#5a3a22');cbL(c,x,y+21,x+42,y+21,4,'#5a3a22');cbR(c,x-7,y+44,56,7,3,cbSn);}
function cbO(c,x,y){
cbE(c,x,y+8,17,23,'#7a5636');cbE(c,x,y+14,10,14,'#e8d3ac');cbF(c,x,y-13,15,'#8a653f');
for(const s of[-1,1]){cbE(c,x+s*14,y+9,7,16,'#5d4026',-s*.25);
cbP(c,[x+s*13,y-22,x+s*7,y-32,x+s*3,y-21],'#5d4026');
cbF(c,x+s*6,y-14,6.5,'#fff6df');cbF(c,x+s*6,y-14,3,'#1c140c');}
cbP(c,[x-3,y-8,x+3,y-8,x,y-3],'#e8a13a');}
function paintSnowyCabin(ctx,variant,t){
const c=ctx,B=variant===1;
c.fillStyle=vGrad(c,0,444,[[0,'#06182f'],[.45,'#0e3a52'],[.72,'#8fb4c0'],[1,'#eaf6ff']]);
c.fillRect(0,0,PANEL_W,PANEL_H);starField(c,7101,140,{x:0,y:0,w:592,h:255},t);cbA(c,t,B);
cbG(c,508,60,74,'#cfe8ff',.32);const mr=B?21:31;cbF(c,508,60,mr,'#f7ecd0');
for(const[dx,dy,r]of[[-.35,-.2,.16],[.3,.35,.12],[.45,-.4,.09]])cbF(c,508+dx*mr,60+dy*mr,r*mr,'#e3d3ae');
cbP(c,[-10,308,70,205,128,258,196,178,268,262,338,196,420,272,486,214,602,308],'#274b66');
for(const[x,y]of[[196,178],[338,196],[70,205]])
cbP(c,[x-18,y+22,x,y,x+20,y+24,x+8,y+18,x,y+28,x-8,y+17],'#e8f4fc');
cbP(c,[-10,316,92,246,176,300,300,238,418,302,502,252,602,316],'#1a3a50');
const rngF=cbM(4242);
for(let x=6;x<596;x+=26)cbT(c,x+cbQ(rngF,-6,6),314,cbQ(rngF,52,104),x%52<26?'#123c46':'#0e3342');
c.fillStyle=vGrad(c,296,444,[[0,'#dceef9'],[.4,'#eef7fe'],[1,'#c9e2f4']]);
c.fillRect(0,304,592,140);cbE(c,296,304,330,17,'#e2f0fa');
cbE(c,96,348,110,17,'#ffffff8c');
cbE(c,365,412,98,25,'#8fc6de');cbE(c,365,410,90,21,'#bfe6f4');
if(B){cbE(c,365,411,21,7.5,'#ee782deb',-.18);cbP(c,[384,405,397,398,396,414],'#ee782deb');
cbF(c,352,409,2.4,'#17303e');cbL(c,362,404,360,417,2.5,'#aa4619cc');cbE(c,365,410,90,21,'#d7f2ff4d');}
const rngC=cbM(918);
for(let i=0;i<9;i++){const a=rngC()*6.28,r1=cbQ(rngC,8,30),r2=r1+cbQ(rngC,18,48);
cbL(c,365+Math.cos(a)*r1,411+Math.sin(a)*r1*.26,365+Math.cos(a)*r2,411+Math.sin(a)*r2*.26,1.4,'#ffffffd9');}
for(let i=0;i<10;i++){const u=i/9;cbE(c,262-118*u*u+(i%2?7:-7),362+76*u,5,8,'#78a0c28c',.5-u*.5);}
for(const fx of[8,44,80,116,540,572]){c.fillStyle='#5a4030';c.fillRect(fx,326,6,30);cbR(c,fx-2,322,10,6,3,cbSn);}
cbL(c,2,338,132,334,4,'#6b4c34');
cbT(c,70,342,258,'#0f3d3a');cbT(c,564,354,242,'#0d383c');
cbL(c,66,186,122,176,6,'#4a3220');cbE(c,96,176,30,4,'#eef8ffd9');if(!B)cbO(c,96,143);
cbE(c,272,356,138,15,cbSh);
c.fillStyle='#6e625a';c.fillRect(324,148,27,64);c.fillStyle='#584c44';
for(let y=156;y<208;y+=13)c.fillRect(324,y,27,3);
cbR(c,320,140,35,11,4,cbSn);drawSmoke(c,337,136,t,99);
for(let i=0;i<8;i++){cbR(c,168,238+i*13.5,204,11,5,i%2?'#8a5c39':'#96683f');
cbF(c,172,243+i*13.5,5.5,'#c49a68');cbF(c,368,243+i*13.5,5.5,'#c49a68');}
cbP(c,[192,238,348,238,270,184],'#6e4729');
cbG(c,270,216,30,'#ffb347',.35);cbF(c,270,216,12,'#5a3a22');cbF(c,270,216,9,'#ffca6e');
cbL(c,261,216,279,216,2.5,'#5a3a22');cbL(c,270,207,270,225,2.5,'#5a3a22');
cbP(c,[146,242,270,164,394,242,376,242,270,180,164,242],'#4b2e25');
cbP(c,[146,242,270,160,394,242,380,244,270,176,160,244],'#f2f9ff');
const rngI=cbM(555);
for(let x=158;x<388;x+=13)cbP(c,[x,243,x+6,243,x+3,243+cbQ(rngI,8,23)],'#cdeefceb');
cbW(c,184,264,true,t,false);cbW(c,318,264,!B,t,true);
cbR(c,236,264,48,86,8,'#4e2f1c');cbR(c,241,269,38,81,6,'#7a3b2e');
for(let x=250;x<=270;x+=10)cbL(c,x,272,x,347,2,'#28120a8c');
cbF(c,274,312,3.5,'#e8c15a');cbR(c,232,348,56,7,3,cbSn);
for(let i=0;i<14;i++){const a=i/14*6.283,x=260+Math.cos(a)*16,y=288+Math.sin(a)*16;
cbF(c,x,y,6,i%2?'#2e6b3e':'#357a46');if(i%3===0)cbF(c,x,y,2.4,'#e0343c');}
const bow=B?'#2f7fe0':'#d92332';
cbP(c,[260,304,244,296,246,312],bow);cbP(c,[260,304,276,296,274,312],bow);
cbP(c,[257,307,252,320,259,318],bow);cbP(c,[263,307,268,320,261,318],bow);cbF(c,260,304,4.5,bow);
cbL(c,298,248,300,282,3,'#3c2a1a');cbG(c,300,300,42,'#ffb347',.4+.04*cbSi(t*6));
drawPaperLantern(c,300,300,14,'#ffca6e','#d98a3a',cbSi(t*1.4)*.06);
drawBulbString(c,388,240,548,206,30,9,['#ffd166','#ff8fa3','#8be9d8','#fff3b0'],t,1.7);
for(let r=0;r<(B?2:3);r++)for(let i=0;i<4-(r===2?1:0);i++){
const x=396+i*15+(r===2?7:0),y=338-r*14;
cbF(c,x,y,8,'#a97a4c');cbF(c,x,y,5,'#c49a68');cbF(c,x,y,2,'#8a5c39');}
cbE(c,418,B?316:302,34,6,cbSn);
cbE(c,486,420,46,9,cbSh);
cbL(c,464,344,436,322,4.5,'#5d4026');cbL(c,508,344,534,320,4.5,'#5d4026');
cbF(c,486,386,35,'#f4faff');cbF(c,486,340,26,'#f8fcff');cbF(c,486,304,20,'#fff');
for(const y of[336,350,378])cbF(c,486,y,3,'#26313c');
cbE(c,486,323,19,7,'#d92332');cbR(c,496,324,11,26,4,'#d92332');cbL(c,496,337,507,337,3,'#ffd166');
cbF(c,479,300,2.6,'#26313c');cbF(c,493,300,2.6,'#26313c');
cbF(c,472,309,4,'#ff96a0a6');cbF(c,500,309,4,'#ff96a0a6');
c.strokeStyle='#26313c';c.lineWidth=2;c.beginPath();c.arc(486,306,8,.5,2.2);c.stroke();
if(!B)cbP(c,[500,301,530,307,500,311],'#f07d1e');
cbR(c,464,284,44,7,3,'#26313c');cbR(c,472,258,28,28,4,'#2e3a46');
c.fillStyle='#d92332';c.fillRect(472,276,28,6);cbE(c,486,258,15,4,cbSn);
cbE(c,112,416,58,8,cbSh);
c.strokeStyle='#6e4729';c.lineWidth=5;c.lineCap='round';c.beginPath();
c.moveTo(58,410);c.lineTo(152,410);c.quadraticCurveTo(170,408,168,394);c.stroke();
for(const x of[76,104,132])cbL(c,x,396,x,410,5,'#6e4729');
for(let i=0;i<3;i++)cbR(c,66,380+i*7,88,6,3,B?(i===1?'#1f8a94':'#27a3ad'):(i===1?'#c62f3b':'#dc4453'));
cbR(c,60,378,98,5,2,cbSn);cbR(c,112,356,30,27,3,'#2e6b8a');
cbL(c,127,356,127,383,5,'#ffd166');cbL(c,112,369,142,369,5,'#ffd166');
c.fillStyle='#5a4030';c.fillRect(58,300,8,68);
cbP(c,[16,290,102,290,116,303,102,316,16,316],'#7c5233');cbP(c,[16,290,102,290,108,296,16,296],cbSn);
c.fillStyle='#fff3d6';c.font='bold 15px Verdana,sans-serif';c.textAlign='center';c.textBaseline='middle';
c.fillText(B?'SORTH':'NORTH',60,307);
const rngS=cbM(2024);
for(let i=0;i<46;i++)drawSparkle(c,rngS()*592,312+rngS()*126,3.2,'#fff',.25+.55*Math.abs(cbSi(t*1.8+rngS()*6.28)));
const rngN=cbM(777);
for(let i=0;i<150;i++){const x0=rngN()*592,y0=rngN()*444,sp=cbQ(rngN,22,58),r=cbQ(rngN,.9,2.7),ph=rngN()*6.28;
c.globalAlpha=.45+r*.18;cbF(c,x0+cbSi(t*.9+ph)*9,(y0+t*sp)%444,r,'#fff');}
c.globalAlpha=1;
}
const SCENE_CABIN={id:'snowy-cabin',name:'Snowy Cabin',tagline:'Aurora over a lamplit cabin.',
paint:paintSnowyCabin,differences:[
{x:166,y:52,r:38,label:'The aurora band turned violet.'},
{x:508,y:60,r:36,label:'The moon shrank.'},
{x:96,y:143,r:34,label:'The owl vanished.'},
{x:260,y:304,r:32,label:'The wreath bow turned blue.'},
{x:339,y:285,r:34,label:'The right window went dark.'},
{x:418,y:318,r:34,label:'The top firewood row vanished.'},
{x:62,y:303,r:34,label:'The sign letter changed to S.'},
{x:110,y:392,r:38,label:'The sled was repainted teal.'},
{x:365,y:410,r:36,label:'A fish appeared under the ice.'},
{x:514,y:306,r:30,label:'The snowman lost his carrot nose.'}]};
SCENES.push(SCENE_CABIN);
