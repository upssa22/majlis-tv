/* الخلفيات المتحركة: سماء مشتركة تتبع الشمس، ولكل خلفية طبقاتها */
const Scene=(()=>{
const cv=document.querySelector('#cv'),g=cv.getContext('2d');let W=0,H=0,sky,mid,fore,stamp='',photo=null,photoSrc='';
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),rgb=(c,a=1)=>`rgba(${c.map(Math.round)},${a})`;
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const rnd=s=>{const x=Math.sin(s*127.1+3.7)*43758.5453;return x-Math.floor(x)};
//         أعلى السماء  وسطها    الأفق     المدينة   البيوت    ظل البيت   الكثيب    القريب   ليل
const SK={
 night:['#120f2b','#241c45','#4a3560','#33284f','#2c1d36','#1f1429','#291a33','#1c1125',1],
 dawn: ['#262559','#6b4a80','#e29a86','#7d5a82','#563551','#3d2540','#4b2e45','#331f33',.55],
 rise: ['#2f5f8f','#9c8fa6','#f6c68c','#b18f98','#96603f','#6b4037','#80503c','#5a3530',.05],
 day:  ['#0f5a86','#2f809f','#e6cfa0','#93a8a8','#b67a4a','#80502f','#8f5a36','#673d28',0],
 asr:  ['#1b5a80','#557f92','#efc27f','#a8998c','#b87042','#7f4a2f','#8d5333','#623626',0],
 set:  ['#38285f','#a8486a','#f58a4b','#8c4a66','#6f3540','#4d2435','#653340','#43222f',.15],
 dusk: ['#1f1a47','#553163','#b9576b','#54345f','#452745','#2f1a35','#40243d','#2b182c',.7]};
for(const k in SK)SK[k]=SK[k].map(v=>typeof v==='string'?hex(v):v);
function pal(t,T){const K=[[T.fajr-30*MIN,'night'],[T.fajr+35*MIN,'dawn'],[T.sunrise+12*MIN,'rise'],[T.sunrise+100*MIN,'day'],[T.dhuhr+60*MIN,'day'],[T.asr+15*MIN,'asr'],[T.maghrib-12*MIN,'set'],[T.maghrib+30*MIN,'dusk'],[T.isha,'night']];
  if(t<=K[0][0]||t>=K[8][0])return SK.night;
  for(let i=1;i<9;i++)if(t<K[i][0]){const k=(t-K[i-1][0])/(K[i][0]-K[i-1][0]),a=SK[K[i-1][1]],b=SK[K[i][1]];return a.map((v,j)=>j<8?mix(v,b[j],k):v+(b[j]-v)*k)}return SK.night}
// وقت ثابت للسماء عند اختياره من الإعدادات
function sceneTime(t,T){switch(S.sky){case'dawn':return T.fajr+38*MIN;case'day':return T.dhuhr+50*MIN;case'asr':return T.asr+25*MIN;case'set':return T.maghrib-14*MIN;case'night':return T.isha+90*MIN}return t}
const xAt=(t,T)=>.93-.86*(t-T.fajr)/(T.isha-T.fajr);
const HZ=.665,AMP=.235;
function yAt(t,T){const p=(t-T.sunrise)/(T.maghrib-T.sunrise);return HZ-AMP*(p<0?p*2.2:p>1?(1-p)*2.2:Math.sin(Math.PI*p))}
const layer=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
const poly=(c,p,f)=>{c.fillStyle=f;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.fill()};

// بيت نجدي: جدار مائل قليلًا، شرفات مثلثة، وفتحات مثلثة تضيء ليلًا
function house(c,x,b,w,h,P,o={}){
  const U=W/100,tp=w*.035,y=b-h,lit=P[8]>.4;
  poly(c,[[x,b],[x+tp,y],[x+w-tp,y],[x+w,b]],rgb(P[4]));
  poly(c,[[x,b],[x+tp,y],[x+w*.3,y],[x+w*.27,b]],rgb(P[5],.55));
  const n=Math.max(3,Math.round(w/(1.15*U))),s=(w-2*tp)/n;
  for(let i=0;i<n;i++){const a=x+tp+i*s;poly(c,[[a+s*.08,y+1],[a+s*.08,y-s*.35],[a+s*.3,y-s*.35],[a+s*.5,y-s*.95],[a+s*.7,y-s*.35],[a+s*.92,y-s*.35],[a+s*.92,y+1]],rgb(i<n*.28?mix(P[4],P[5],.55):P[4]))}
  c.fillStyle=rgb(P[5],.8);c.fillRect(x+tp,y+h*.09,w-2*tp,Math.max(1,U*.12));
  const tri=(a,q,z,l)=>poly(c,[[a-z,q],[a,q-z*1.7],[a+z,q]],l?'#ffc46b':rgb(P[5]));
  const m=Math.floor(w/(1.9*U));for(let i=0;i<m;i++){const a=x+w*(i+.5)/m;tri(a,b-h*.66,U*.36,lit&&rnd(x+i*7)>.45)}
  if(o.win)for(const f of o.win){const a=x+w*f,ww=U*.95,wh=U*1.7,q=b-h*.3;c.fillStyle=lit?'#ffb657':rgb(P[5]);c.fillRect(a-ww/2,q-wh/2,ww,wh);c.fillStyle=rgb(P[5]);c.fillRect(a-U*.06,q-wh/2,U*.12,wh);c.fillRect(a-ww/2,q-U*.06,ww,U*.12)}
  if(o.door){const a=x+w*o.door,dw=U*2,dh=U*3.3;c.fillStyle=rgb(mix(P[5],[70,35,20],.4));c.fillRect(a-dw/2,b-dh,dw,dh);c.fillStyle=rgb(P[4],.8);for(let i=1;i<4;i++)c.fillRect(a-dw/2,b-dh*i/4,dw,U*.14)}
}
function ground(c,y0,a,f,ph,col){c.fillStyle=col;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W+8;x+=8){const u=x/W;c.lineTo(x,H*(y0+a*Math.sin(u*f+ph)+a*.4*Math.sin(u*f*2.3+ph*2)))}c.lineTo(W,H);c.fill()}

const ridge=(c,y0,amp,seed,rough,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,H);for(let i=0;i<=120;i++){const u=i/120;let y=0;for(let o=1;o<5;o++)y+=Math.sin(u*rough*o*1.9+seed*o*1.7)/o;y=Math.abs(y)*.5+rnd(i+seed*31)*.05;c.lineTo(u*W,H*(y0-amp*y))}c.lineTo(W,H);c.fill()};
/* build: c طبقة خلف الأجسام المتحركة، F طبقة أمامها. live: ما يتحرك بينهما. top: ما يتحرك فوقهما */
const BG={
najd:{build(c,F,P){const U=W/100;
const b=H*.7,city=rgb(P[3]);
  // أفق الرياض الحديث
  for(let i=0;i<34;i++){const x=W*(.02+i*.029),w=U*(1.3+rnd(i)*1.6),h=H*(.045+rnd(i+50)*.06);c.fillStyle=city;c.fillRect(x,b-h,w,h);
    if(P[8]>.4)for(let k=0;k<4;k++)if(rnd(i*9+k)>.5){c.fillStyle='rgba(255,205,130,.7)';c.fillRect(x+w*(.2+.5*rnd(i+k)),b-h+U*(.4+k*.6),U*.16,U*.16)}}
  {const x=W*.415,h=H*.235,w=U*3;c.fillStyle=city;c.beginPath();c.moveTo(x-w/2,b);c.quadraticCurveTo(x-w*.62,b-h*.6,x-w*.5,b-h);c.quadraticCurveTo(x-w*.42,b-h*.7,x,b-h*.69);c.quadraticCurveTo(x+w*.42,b-h*.7,x+w*.5,b-h);c.quadraticCurveTo(x+w*.62,b-h*.6,x+w/2,b);c.fill();c.fillRect(x-w*.5,b-h,w,U*.4)}
  {const x=W*.6,h=H*.2,w=U*2.6;poly(c,[[x-w/2,b],[x-w*.32,b-h*.6],[x,b-h],[x+w*.32,b-h*.6],[x+w/2,b]],city);c.fillStyle=rgb(P[2]);c.beginPath();c.arc(x,b-h*.73,U*.34,0,7);c.fill()}
  // الحي النجدي
  const y=H*.715;
  house(c,W*.0,y,U*10,H*.12,P);house(c,W*.2,y,U*9,H*.09,P);house(c,W*.075,y,U*14,H*.155,P,{win:[.3,.7]});
  house(c,W*.285,y,U*8,H*.065,P,{win:[.6]});
  house(c,W*.66,y,U*9,H*.085,P,{win:[.4]});house(c,W*.9,y,U*11,H*.13,P,{win:[.4]});
  house(c,W*.725,y,U*20,H*.135,P,{win:[.25,.8],door:.52});house(c,W*.712,y,U*5,H*.205,P);
  c=F;
  ground(c,.7,.008,7,1,rgb(P[6]));
  c.lineWidth=U*.1;for(let i=0;i<16;i++){c.strokeStyle=rgb(P[4],.17);c.beginPath();for(let x=0;x<=W;x+=12){const u=x/W,q=H*(.722+i*.0095+.005*Math.sin(u*9+i*.7));x?c.lineTo(x,q):c.moveTo(x,q)}c.stroke()}
  ground(c,.865,.013,5,3.4,rgb(P[7]));
},
 live(P,s){palm(W*.255,H*.72,H*.17,P,s,1);palm(W*.29,H*.72,H*.12,P,s,4);palm(W*.655,H*.72,H*.15,P,s,2.5);palm(W*.955,H*.725,H*.19,P,s,5);if(P[8]>.4){glow(.829,.65,P,s);glow(.19,.655,P,s)}},top:sand},
sea:{build(c,F,P){const U=W/100;
  ridge(c,.672,.05,2,3,rgb(mix(P[3],P[2],.25)));
  if(P[8]>.4)for(let i=0;i<46;i++){c.fillStyle='rgba(255,205,130,.75)';c.fillRect(W*rnd(i+4),H*(.655+rnd(i+60)*.01),U*.16,U*.16)}
  const q=F.createLinearGradient(0,H*.665,0,H);q.addColorStop(0,rgb(mix(P[2],P[1],.45)));q.addColorStop(.16,rgb(mix(P[1],P[0],.45)));q.addColorStop(1,rgb(mix(P[0],[4,16,34],.55)));F.fillStyle=q;F.fillRect(0,H*.665,W,H)},
 live(){},
 top(P,s,sun){const U=W/100;
  if(sun)for(let i=0;i<34;i++){const y=.672+i*.0098,w=U*(1.2+i*.16)*(.5+.5*Math.sin(s*1.6+i*2.1));g.fillStyle=rgb(sun.c,.5-.011*i);g.fillRect(sun.x*W-w+Math.sin(s*.9+i)*U*.5,y*H,Math.max(0,w*2),U*.16)}
  for(let i=0;i<15;i++){const y=.685+Math.pow(i/15,1.5)*.3,a=.0016+i*.0005;g.strokeStyle=rgb(mix(P[2],[255,255,255],.35),.13+.012*i);g.lineWidth=U*(.07+i*.014);g.beginPath();for(let x=0;x<=W+20;x+=20){const u=x/W,q=H*(y+a*Math.sin(u*(34-i)+s*(.5+i*.05)+i*2)+a*.8*Math.sin(u*(15-i*.4)-s*.35+i));x?g.lineTo(x,q):g.moveTo(x,q)}g.stroke()}
  dhow(((s*.0035+.18)%1.3)-.15,.688,.62,P,s);dhow(1.12-((s*.005+.35)%1.3),.708,1,P,s+3)}},
dunes:{build(c,F,P){const U=W/100;
  const dune=(k,y0,h,px,col,sh)=>{k.fillStyle=rgb(col);k.beginPath();k.moveTo(0,H);k.lineTo(0,H*(y0+h*.7));k.quadraticCurveTo(W*px*.55,H*(y0+h*.65),W*px,H*y0);k.quadraticCurveTo(W*(px+(1-px)*.35),H*(y0+h*.75),W,H*(y0+h*.55));k.lineTo(W,H);k.fill();
   k.fillStyle=rgb(sh,.75);k.beginPath();k.moveTo(W*px,H*y0);k.quadraticCurveTo(W*(px+(1-px)*.35),H*(y0+h*.75),W,H*(y0+h*.55));k.lineTo(W,H);k.lineTo(W*(px-.12),H);k.quadraticCurveTo(W*(px+.1),H*(y0+h*.9),W*px,H*y0);k.fill()};
  dune(c,.545,.16,.27,mix(P[4],P[2],.5),mix(P[5],P[2],.42));dune(c,.585,.14,.8,mix(P[4],P[2],.25),mix(P[5],P[2],.2));
  dune(F,.665,.09,.5,P[4],P[5]);dune(F,.79,.1,.16,P[6],P[7]);
  const x=W*.63,y=H*.672;poly(c,[[x-U*3.6,y],[x-U*1.5,y-U*2.3],[x+U*1.6,y-U*2.2],[x+U*3.6,y]],rgb(mix(P[7],[20,10,20],.45)));poly(c,[[x-U*.7,y],[x,y-U*1.8],[x+U*.8,y]],P[8]>.4?'#ffb657':rgb(P[5]))},
 live(P,s){for(let i=0;i<5;i++){const u=((s*.0042+.3)%1.25)-.05-i*.047;if(u>-.05&&u<1.05)camel(u,.652+.028*Math.pow(Math.abs(u-.5)*2,1.4),P,s+i*.7)}},
 top(P,s){if(P[8]>.4)glow(.63,.655,P,s);sand(P,s)}},
mount:{build(c,F,P){const U=W/100;
  ridge(c,.66,.2,4.2,4,rgb(mix(P[3],P[2],.5)));ridge(c,.69,.16,7.7,5,rgb(mix(P[3],P[2],.15)));
  const gr=mix(P[5],[38,62,52],.55*(1-P[8]*.7));ridge(F,.715,.1,1.3,6,rgb(mix(gr,P[3],.4)));ridge(F,.79,.07,9.1,5,rgb(gr));ridge(F,.9,.05,3.3,4,rgb(mix(gr,[10,8,16],.35)));
  for(let i=0;i<30;i++){const x=W*rnd(i+11),l=i%3,y=H*(.735+l*.012+rnd(i+90)*.012),h=U*(1.5+rnd(i+5)*1.6+l*.5);if(x>W*.02)for(let k=0;k<3;k++)poly(F,[[x-h*(.32-k*.07),y-h*k*.27],[x,y-h*(.5+k*.27)],[x+h*(.32-k*.07),y-h*k*.27]],rgb(mix(gr,[8,16,20],.3+.12*k)))}},
 live(P,s){fog(.6,P,s,0)},top(P,s){fog(.705,P,s,9)}},
pattern:{plain:1,build(c,F,P){const U=W/100,q=c.createLinearGradient(0,0,W*.4,H);q.addColorStop(0,rgb(P[0]));q.addColorStop(.6,rgb(mix(P[1],P[0],.55)));q.addColorStop(1,rgb(mix(P[7],P[0],.35)));c.fillStyle=q;c.fillRect(0,0,W,H);
  const n=this.n=W/9,t=this.tile=document.createElement('canvas');t.width=t.height=Math.round(n);const k=t.getContext('2d'),r=n/2;k.strokeStyle=rgb(mix(P[2],[255,255,255],.25),.3+.2*P[8]);k.lineWidth=Math.max(1,U*.09);
  const star=(x,y,R,m)=>{k.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,z=i%2?R*m:R;k[i?'lineTo':'moveTo'](x+Math.cos(a)*z,y+Math.sin(a)*z)}k.closePath();k.stroke()};
  star(r,r,r,.765);star(r,r,r*.62,.765);for(const[x,y]of[[0,0],[n,0],[0,n],[n,n]])star(x,y,r*.414,.765)},
 live(P,s){const n=this.tile.width,ox=(s*W*.0022)%n,oy=(s*W*.0013)%n;for(let x=-n+ox;x<W;x+=n)for(let y=-n+oy;y<H;y+=n)g.drawImage(this.tile,x,y);
  for(let i=0;i<9;i++){const a=.5+.5*Math.sin(s*.5+i*1.9),x=(Math.floor(rnd(i)*9)+.5)*n+ox-n*.0,y=(Math.floor(rnd(i+40)*5)+.5)*n+oy,R=n*.7,q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,rgb(mix(P[2],[255,240,210],.5),.2*a));q.addColorStop(1,rgb(P[2],0));g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R)}},top(){}},
photo:{plain:1,build(){},live(P,s){g.fillStyle='#1b1424';g.fillRect(0,0,W,H);if(photo&&photo.naturalWidth){const z=1.05+.045*Math.sin(s*.03),k=Math.max(W/photo.naturalWidth,H/photo.naturalHeight)*z,w=photo.naturalWidth*k,h=photo.naturalHeight*k;g.drawImage(photo,(W-w)/2+Math.sin(s*.021)*(w-W)*.45,(H-h)/2+Math.cos(s*.017)*(h-H)*.45,w,h)}
  const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(14,8,20,.62)');q.addColorStop(.42,'rgba(14,8,20,.18)');q.addColorStop(.62,'rgba(14,8,20,.3)');q.addColorStop(1,'rgba(14,8,20,.8)');g.fillStyle=q;g.fillRect(0,0,W,H)},top(){}}
};
function glow(x,y,P,s){const U=W/100,f=.8+.12*Math.sin(s*5+x*40)+.08*Math.sin(s*8.3),R=U*5,q=g.createRadialGradient(x*W,y*H,0,x*W,y*H,R);q.addColorStop(0,`rgba(255,184,92,${.5*f*P[8]})`);q.addColorStop(1,'rgba(255,184,92,0)');g.fillStyle=q;g.fillRect(x*W-R,y*H-R,2*R,2*R)}
function fog(y,P,s,k){const U=W/100;for(let i=0;i<5;i++){const w=W*(.35+rnd(i+k)*.3),x=((rnd(i+k+20)*1.8+s*(.003+rnd(i+k)*.003))%1.8)*W-w*.6;for(let j=0;j<3;j++){g.fillStyle=rgb(mix(P[2],[255,255,255],.3*(1-P[8])),.09);g.beginPath();g.ellipse(x+w*(.2+j*.25),H*(y+rnd(i+k+7)*.03)+Math.sin(s*.2+i+j)*U*.3,w*.36,U*(1.5-j*.25),0,0,7);g.fill()}}}
function dhow(x,y,z,P,s){const U=W/100*z,X=x*W,Y=y*H+Math.sin(s*1.1)*U*.16;g.save();g.translate(X,Y);g.rotate(Math.sin(s*.9)*.018);
  g.fillStyle=rgb(mix(P[2],[255,255,255],.45*(1-P[8]*.7)));g.beginPath();g.moveTo(-U*.3,-U*1.1);g.quadraticCurveTo(U*3.4,-U*3.2,U*.5,-U*7.4);g.quadraticCurveTo(-U*2.4,-U*4,-U*2.7,-U*1.1);g.closePath();g.fill();
  g.fillStyle=rgb(mix(P[5],[20,10,16],.3));g.fillRect(-U*.12,-U*6.2,U*.22,U*6);g.beginPath();g.moveTo(-U*4.2,-U*1.5);g.quadraticCurveTo(0,-U*.3,U*4.6,-U*1.7);g.quadraticCurveTo(U*3.2,U*.55,U*2,U*.6);g.lineTo(-U*2.6,U*.6);g.quadraticCurveTo(-U*3.8,U*.2,-U*4.2,-U*1.5);g.fill();
  if(P[8]>.4){g.fillStyle='#ffc46b';g.beginPath();g.arc(-U*3.2,-U*1.9,U*.2,0,7);g.fill()}g.restore()}
function camel(x,y,P,s){const U=W/100*.52;g.save();g.translate(x*W,y*H);g.fillStyle=g.strokeStyle=rgb(mix(P[5],[24,12,20],.4));g.lineCap='round';g.lineWidth=U*.34;
  for(let i=0;i<4;i++){const a=Math.sin(s*2.2+i*1.57)*U*.42,lx=(i<2?-1.2:1.05)*U+(i%2)*U*.35;g.beginPath();g.moveTo(lx,-U*2.4);g.lineTo(lx+a*.4,-U*1.2);g.lineTo(lx+a,0);g.stroke()}
  g.beginPath();g.ellipse(0,-U*2.9,U*1.9,U*.85,0,0,7);g.fill();g.beginPath();g.moveTo(-U*1.2,-U*3.2);g.quadraticCurveTo(-U*.1,-U*5.4,U*1,-U*3.2);g.fill();
  g.lineWidth=U*.55;g.beginPath();g.moveTo(U*1.6,-U*3);g.quadraticCurveTo(U*2.9,-U*2.7,U*2.8,-U*4.7);g.stroke();g.beginPath();g.ellipse(U*3.15,-U*4.8,U*.68,U*.32,.15,0,7);g.fill();g.restore()}
function sand(P,s){const U=W/100;g.lineCap='round';for(let i=0;i<70;i++){const v=.035+rnd(i)*.06,u=((rnd(i+40)-s*v)%1.1+1.1)%1.1,y=.705+rnd(i+90)*.27+.006*Math.sin(u*14+i);g.strokeStyle=rgb(mix(P[4],[255,225,180],.5),.13+.2*rnd(i+8)*(.6+.4*Math.sin(s*.6+i)));g.lineWidth=U*(.06+rnd(i+3)*.08);g.beginPath();g.moveTo(u*W,y*H);g.lineTo((u+.012+v*.25)*W,y*H-U*.08);g.stroke()}}
function size(){const w=Math.min(1280,Math.round(cv.offsetWidth*Math.min(devicePixelRatio||1,1.5)));if(w&&w!==W){W=cv.width=w;H=cv.height=Math.round(w*9/16);stamp=''}}
function palm(x,b,h,P,s,seed){const U=W/100,sw=Math.sin(s*.7+seed)*U*.35,tx=x+U*.8+sw,ty=b-h;
  g.strokeStyle=rgb(P[5]);g.lineCap='round';g.lineWidth=U*.62;g.beginPath();g.moveTo(x,b);g.quadraticCurveTo(x-U*.3,b-h*.5,tx,ty);g.stroke();
  const gc=mix(P[5],[46,92,60],.55*(1-P[8]*.75));
  for(let i=0;i<11;i++){const a=-Math.PI*(1.12-i*.124)+Math.sin(s*1.1+i*.8+seed)*.05,L=U*(3.7+rnd(i+seed)*.9),ex=tx+Math.cos(a)*L,ey=ty+Math.sin(a)*L*.62+L*.42,mx=tx+Math.cos(a)*L*.55,my=ty+Math.sin(a)*L*.85-L*.05;
    g.fillStyle=rgb(i%2?gc:mix(gc,P[5],.35));g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(mx,my-U*.35,ex,ey);g.quadraticCurveTo(mx,my+U*.75,tx,ty+U*.25);g.fill()}}
function moon(x,y,r,day,a){ // طور القمر بحسب اليوم الهجري
  const ph=((day-.5)%29.53)/29.53,f=Math.cos(2*Math.PI*ph),wax=ph<.5;g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(-.35);
  const q=g.createRadialGradient(0,0,r,0,0,r*4);q.addColorStop(0,'rgba(240,228,255,.22)');q.addColorStop(1,'rgba(240,228,255,0)');g.fillStyle=q;g.fillRect(-r*4,-r*4,r*8,r*8);
  g.fillStyle='rgba(255,245,225,.1)';g.beginPath();g.arc(0,0,r,0,7);g.fill();
  if(!wax)g.scale(-1,1);g.fillStyle='#fdf1d8';g.beginPath();g.arc(0,0,r,-Math.PI/2,Math.PI/2);g.ellipse(0,0,Math.abs(f)*r,r,0,Math.PI/2,-Math.PI/2,f>0);g.fill();g.restore()}
function draw(ms){
  size();if(!W)return;const rt=now(),T=times(rt),t=sceneTime(rt,T),P=pal(t,T),s=ms/1000,U=W/100,B=BG[S.bg]||BG.najd,k=[Math.floor(t/2e4),W,S.bg,S.sky,S.city].join();let sun=null;
  if(S.bg==='photo'&&S.photo!==photoSrc){photoSrc=S.photo;photo=new Image();photo.src=S.photo}
  if(k!==stamp){stamp=k;let c,gr;
  sky=layer();c=sky.getContext('2d');gr=c.createLinearGradient(0,0,0,H*HZ);
  gr.addColorStop(0,rgb(P[0]));gr.addColorStop(.58,rgb(P[1]));gr.addColorStop(1,rgb(P[2]));c.fillStyle=gr;c.fillRect(0,0,W,H);
  c.strokeStyle=`rgba(255,244,225,${.5*(1-P[8])})`;c.lineWidth=U*.14;c.setLineDash([U*.1,U*.75]);c.lineCap='round';c.beginPath();
  for(let i=0;i<=80;i++){const q=T.sunrise+(T.maghrib-T.sunrise)*i/80,x=xAt(q,T)*W,y=yAt(q,T)*H;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
  mid=layer();fore=layer();B.build(mid.getContext('2d'),fore.getContext('2d'),P)}
  if(B.plain){g.drawImage(mid,0,0);B.live(P,s);return}
  g.drawImage(sky,0,0);

  if(P[8]>.2)for(let i=0;i<130;i++){const y=rnd(i+9)*.6;g.fillStyle=`rgba(255,246,230,${P[8]*(.45+.4*Math.sin(s*(.5+rnd(i)*1.4)+i))*(1-y*1.2)})`;const z=U*(.07+rnd(i+300)*.12);g.beginPath();g.arc(rnd(i+77)*W,y*H,z,0,7);g.fill()}
  if(P[8]>.7){const c=s%17;if(c<.8){const x=W*(.75-c*.35),y=H*(.12+c*.16);g.strokeStyle=`rgba(255,250,235,${.8*(1-c/.8)})`;g.lineWidth=U*.13;g.beginPath();g.moveTo(x,y);g.lineTo(x+U*5,y-U*1.3);g.stroke()}}
  if(t>T.sunrise-25*MIN&&t<T.maghrib+25*MIN){const x=xAt(t,T)*W,y=yAt(t,T)*H,low=1-Math.min(1,(HZ*H-y)/(AMP*H)),r=U*(2+low*1.1),R=r*(5.5+.35*Math.sin(s*.8)),q=g.createRadialGradient(x,y,r*.6,x,y,R),c=mix([255,240,200],[255,176,96],low);
    q.addColorStop(0,rgb(c,.6));q.addColorStop(.4,rgb(c,.18));q.addColorStop(1,rgb(c,0));g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R);g.fillStyle=rgb(mix([255,248,226],[255,206,132],low));g.beginPath();g.arc(x,y,r,0,7);g.fill();sun={x:x/W,c:mix([255,244,214],[255,176,96],low)}}
  if(P[8]>.3){const a=t>T.dhuhr?T.maghrib:T.maghrib-DAY,b=t>T.dhuhr?T.fajr+DAY:T.fajr,p=(t-a)/(b-a);sun=sun||{x:.57-.3*p,c:[214,206,240]};moon(W*(.57-.3*p),H*(.47-.08*Math.sin(Math.PI*Math.min(1,Math.max(0,p)))),U*2,hijri(t).day,Math.min(1,(P[8]-.3)*2))}
  // سحب رقيقة
  for(let i=0;i<6;i++){const w=U*(20+rnd(i)*18),x=((rnd(i+20)*1.6-s*(.0022+rnd(i+5)*.002))%1.6+1.6)%1.6*W-w*.6,y=H*(.36+rnd(i+31)*.2);
    for(let j=0;j<4;j++){g.fillStyle=rgb(mix(P[2],[255,255,255],.35*(1-P[8])),.1+.05*(1-P[8]));g.beginPath();g.ellipse(x+w*(.2+j*.2),y+Math.sin(j*2+i)*U*.4,w*(.34-Math.abs(j-1.5)*.06),U*(.75-j*.08),0,0,7);g.fill()}}
  // طيور النهار
  if(P[8]<.2){const x=W*(1.15-(s*.018)%1.4),y=H*.47;g.strokeStyle=rgb(P[5],.75);g.lineWidth=U*.16;for(let i=0;i<7;i++){const a=x+(i%2?1:-1)*0+Math.ceil(i/2)*U*2,b=y+(i%2?1:-1)*Math.ceil(i/2)*U*.7+Math.sin(s+i)*U*.2,f=Math.sin(s*6+i*1.3)*U*.45;g.beginPath();g.moveTo(a-U*.75,b-f);g.quadraticCurveTo(a-U*.3,b-U*.25,a,b);g.quadraticCurveTo(a+U*.3,b-U*.25,a+U*.75,b-f);g.stroke()}}
  g.drawImage(mid,0,0);B.live(P,s);g.drawImage(fore,0,0);B.top(P,s,sun)}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let last=-1e3;
function loop(ms){if(ms-last>(calm?1000:31)){last=ms;draw(calm?4000:ms)}requestAnimationFrame(loop)}
return{start(){requestAnimationFrame(loop)},xAt,calm};
})();
