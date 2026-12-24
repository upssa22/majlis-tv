const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const MIN=6e4,HOUR=36e5,DAY=864e5,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const native=window.Android||null;       // جسر أندرويد، غير موجود عند المعاينة في المتصفح

/* ---------- الإعدادات المحفوظة ---------- */
const DEF={country:0,city:0,tz:'auto',h24:false,hadj:0,muezzin:'chime',fajr:'chime',vol:80,audioUrl:'',audioFile:'',audioName:'',pre:10,method:'auto',madhab:'shafi',adj:{fajr:0,sunrise:0,dhuhr:0,asr:0,maghrib:0,isha:0},bg:'najd',photo:'',sky:'auto',color:'sand',idle:10,dock:true,apps:[],news:false,feeds:['bbc'],feedUrl:'',speed:8,msg:'',appsPos:'bottom',adhkarVoice:false,wallKind:'all',weather:true};
let S=load();
function load(){let o={};try{o=JSON.parse(localStorage.getItem('majlis-2')||'{}')}catch(e){}
  try{if(!o.msg)o.msg=localStorage.getItem('majlis-msg')||''}catch(e){}
  const s=Object.assign({},DEF,o);s.adj=Object.assign({},DEF.adj,o.adj);if(!PLACES[s.country])s.country=0;if(!PLACES[s.country][3][s.city])s.city=0;return s}
function save(){try{localStorage.setItem('majlis-2',JSON.stringify(S))}catch(e){}}
let off=0;const now=()=>Date.now()+off;

/* ---------- المكان والوقت ---------- */
const place=()=>PLACES[S.country],city=()=>place()[3][S.city],cityTz=()=>city()[3]||place()[1],zone=()=>S.tz==='auto'?cityTz():S.tz;
const NAMES={fajr:'الفجر',sunrise:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'},KEYS=Object.keys(NAMES);
const fmts={};
function parts(t,z){const f=fmts[z]||(fmts[z]=new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'})),o={};f.formatToParts(t).forEach(p=>{o[p.type]=+p.value});o.hour%=24;return o}
function hm(t){const p=parts(t,zone()),m=String(p.minute).padStart(2,'0');return S.h24?{s:p.hour+':'+m,a:''}:{s:(p.hour%12||12)+':'+m,a:p.hour<12?'ص':'م'}}
const hf={};
function hijri(t){const z=zone(),f=hf[z]||(hf[z]=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{timeZone:z,day:'numeric',month:'numeric',year:'numeric'})),o={};f.formatToParts(t+S.hadj*DAY).forEach(p=>o[p.type]=parseInt(p.value));return o}
const HM=['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
function gdate(t){return new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn',{timeZone:zone(),weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(t)}
let cache={};
function params(){const m=S.method==='auto'?place()[2]:S.method,C=adhan.CalculationMethod,own={Morocco:[19,17],Algeria:[18,17],Tunisia:[18,18]}[m];
  const p=own?C.Other():(C[m]||C.MuslimWorldLeague)();if(own){p.fajrAngle=own[0];p.ishaAngle=own[1]}
  p.madhab=S.madhab==='hanafi'?adhan.Madhab.Hanafi:adhan.Madhab.Shafi;return[p,m]}
function times(t){const d=parts(t,cityTz()),k=d.year+'-'+d.month+'-'+d.day;if(cache[k])return cache[k];
  const c=city(),co=new adhan.Coordinates(c[1],c[2]),[p,m]=params();p.highLatitudeRule=adhan.HighLatitudeRule.recommended(co);
  const r=new adhan.PrayerTimes(co,new Date(d.year,d.month-1,d.day),p),o={};KEYS.forEach(n=>o[n]=+r[n]);
  if(m==='UmmAlQura'&&hijri(o.dhuhr).month===9)o.isha+=30*MIN;      // العشاء في رمضان بعد المغرب بساعتين
  KEYS.forEach(n=>o[n]+=S.adj[n]*MIN);return cache[k]=o}
function units(n,one,two,few,many){return n===1?one:n===2?two:n%100>=3&&n%100<=10?n+' '+few:n+' '+many}
const mins=n=>units(n,'دقيقة واحدة','دقيقتان','دقائق','دقيقة');
function left(m){const h=Math.floor(m/60),r=m%60;return[h&&units(h,'ساعة','ساعتين','ساعات','ساعة'),(r||!h)&&units(r,'دقيقة واحدة','دقيقتين','دقائق','دقيقة')].filter(Boolean).join(' و')}
function nextP(t){const T=times(t);for(const k of KEYS)if(k!=='sunrise'&&T[k]>t)return{k,at:T[k]};return{k:'fajr',at:times(t+DAY).fajr}}
function ramadan(t){for(let i=0;i<356;i++)if(hijri(t+i*DAY).month===9)return i}

/* ---------- الصوت ---------- */
const muezzin=id=>MUEZZINS.find(m=>m[0]===id)||MUEZZINS[0];
const mName=id=>{const m=muezzin(id);return id==='file'?(S.audioName||'ملف من الجهاز'):m[1]+(m[2]&&m[3]?'، '+m[2]:'')};
function source(id){return id==='chime'?'chime':id==='none'?'':id==='file'?S.audioFile:id==='url'?S.audioUrl:muezzin(id)[3]}
function soundFor(k){return k==='fajr'?(S.fajr==='same'?S.muezzin:S.fajr):S.muezzin}
function playId(id){const u=source(id);if(!u){if(id!=='none')toast('لم يُحدَّد ملف صوتي بعد');return}
  if(native)native.playAudio(u,S.vol);else if(u==='chime')new Audio('chime.wav').play().catch(()=>{});else toast('يعمل صوت المؤذن في التطبيق على التلفاز')}
function stopAudio(){if(native)native.stopAudio()}
window.onAudio=(st)=>{if(st==='loading')toast('يجري تحميل الصوت للمرة الأولى');else if(st==='ready')toast('الصوت محفوظ على الجهاز');else if(st==='error')toast('تعذّر تحميل الصوت، واستُخدم التنبيه الهادئ')};

/* ---------- الأذكار ---------- */
let set='m',ai=0,rem=[];
function openAdhkar(){const T=times(now());set=now()>=T.fajr&&now()<T.asr?'m':'e';ai=0;rem=ADH[set].map(x=>x[1]);drawAd()}
function drawAd(){const L=ADH[set],x=L[ai];$('#adH').textContent=(set==='m'?'أذكار الصباح':'أذكار المساء')+'، '+(ai+1)+' من '+L.length;
  $('#adX').textContent=x[0];$('#adX').classList.toggle('long',x[0].length>110);$('#adR').textContent=x[2];$('#count').textContent=rem[ai]?'المتبقي '+rem[ai]:'تم';if(S.adhkarVoice&&view==='adhkar')say(x[0])}
function step(d){ai=clamp(ai+d,0,ADH[set].length-1);drawAd()}
function tap(){if(rem[ai]>0)rem[ai]--;drawAd();if(!rem[ai]&&ai<ADH[set].length-1){const i=ai;setTimeout(()=>view==='adhkar'&&ai===i&&step(1),500)}}

/* ---------- الشريط السفلي والتطبيقات ---------- */
const I={adhkar:'<path d="M4 5.5C7 4 10 4.5 12 6.5 14 4.500 17 4 20 5.500V19c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6.500V20"/>',wall:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M4 17l5-5 4 4 3-3 4 4"/><circle cx="15.500" cy="8.500" r="1.500"/>',msg:'<path d="M4 5h16v11H11l-4 4v-4H4z"/>',gear:'<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',pin:'<path d="M12 21c5-5.500 7-8.500 7-11.500a7 7 0 10-14 0C5 12.500 7 15.500 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',bell:'<path d="M6 17V11a6 6 0 1112 0v6l2 1H4zM10 21h4"/>',brush:'<path d="M20 4L10 14M8 13c-3 0-3 4-5 5 4 2 8 0 8-3z"/>',apps:'<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>',news:'<path d="M5 19a0 0 0 010 0M5 12a7 7 0 017 7M5 5a14 14 0 0114 14"/><circle cx="5.500" cy="18.500" r="1"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.500v.500"/>'};
const svg=n=>'<svg viewBox="0 0 24 24">'+I[n]+'</svg>';
let apps=[],dock=[],sel=0;
window.onApps=j=>{apps=typeof j==='string'?JSON.parse(j):j;drawDock();if(view==='set')paintItems()};
function drawDock(){const T=times(now()),mo=now()>=T.fajr&&now()<T.asr,row=$('#row'),arow=$('#arow');row.textContent='';arow.textContent='';
  const nav=[['adhkar',mo?'أذكار الصباح':'أذكار المساء'],['wall','اللوحة الجدارية'],['msg','رسالة العائلة'],['gear','الإعدادات']];
  if(apps.length)nav.push(['apps','التطبيقات']);
  dock=nav.map(([id,n])=>{const b=el('button');b.innerHTML=svg(id);b.append(n);row.append(b);return{b,go:()=>show(id==='gear'?'set':id==='apps'?'applist':id)}});
  const mine=S.dock?S.apps.map(p=>apps.find(a=>a.p===p)).filter(Boolean):[],sep=(S.appsPos==='top'||S.appsPos==='bottom')&&mine.length;
  if(mine.length){if(!sep)row.append(el('span','sep'));mine.forEach(a=>{const b=el('button','app');b.append(icon(a),a.n);(sep?arow:row).append(b);dock.push({b,go:()=>native?native.launch(a.p):toast('يفتح '+a.n+' على التلفاز')})})}
  $('#appbar').hidden=!sep;document.body.classList.toggle('apps-top',sep&&S.appsPos==='top');document.body.classList.toggle('apps-bottom',sep&&S.appsPos==='bottom');
  dock.forEach((d,i)=>d.b.onclick=()=>{sel=i;mark();d.go()});sel=clamp(sel,0,dock.length-1);mark()}
function icon(a){if(a.i){const m=el('img');m.src=a.i;m.alt='';return m}return el('i','',a.n.replace(/^ال/,'').slice(0,1))}
function mark(){dock.forEach((d,i)=>d.b.classList.toggle('sel',i===sel));const b=dock[sel]&&dock[sel].b;if(!b)return;
  const strip=b.parentElement,vw=innerWidth,extra=Math.max(0,strip.offsetWidth-vw),right=strip.offsetWidth-b.offsetLeft-b.offsetWidth;      // المسافة من بداية الشريط
  strip.style.transform=`translateX(${clamp(right+b.offsetWidth/2-vw/2,0,extra)}px)`}
/* ---------- صوت قراءة الأذكار ---------- */
function say(t){if(native&&native.speak)native.speak(t);else toast('قراءة الأذكار بالصوت تعمل على التلفاز')}
function stopSay(){if(native&&native.stopSpeak)native.stopSpeak()}
window.onSpeak=s=>{if(s==='no')toast('صوت القراءة غير متوفّر على هذا الجهاز')};
/* ---------- الطقس ---------- */
let weatherAt=0;
function loadWeather(){const w=$('#weather');if(!S.weather){w.hidden=true;return}weatherAt=Date.now();const c=city();if(native)native.fetchWeather(c[1],c[2]);else onWeather(JSON.stringify({current:{temperature_2m:24,weather_code:2}}),null)}
window.onWeather=(json,err)=>{const w=$('#weather');if(err||!json||!S.weather){w.hidden=true;return}try{const d=JSON.parse(json).current,x=WX[d.weather_code]||WX['-'];w.hidden=false;w.textContent=`${Math.round(d.temperature_2m)}° · ${x[0]} ${x[1]} — ${city()[0]}`}catch(e){w.hidden=true}};
/* ---------- محتوى اللوحة الجدارية ---------- */
function wallPool(){const k=S.wallKind,a=[];if(k==='all'||k==='tasbeeh')a.push(...TASBEEH);if(k==='all'||k==='names')a.push(...NAMES99.map(n=>'يا '+n));if(k==='all'||k==='duas')a.push(...DUAS);return a.length?a:TASBEEH}

/* ---------- العروض ---------- */
let view='home',dismissed='',touched=Date.now(),adDock='';
function show(v){stopSay();if(view==='set'&&v!=='set')closePick(true);view=v;['home','adhkar','wall','msg','set','applist'].forEach(i=>$('#'+i).classList.toggle('off',i!==v));
  if(v==='adhkar')openAdhkar();if(v==='set')openSet();if(v==='applist')openApps();if(v==='home')drawDock();newsBar();tick()}
let gi=0;const GCOLS=5;
function openApps(){const box=$('#agrid');box.textContent='';apps.forEach((a,i)=>{const b=el('button','tile'+(i===gi?' sel':''));b.append(icon(a),el('span','',a.n));b.onclick=()=>{gi=i;markGrid();native?native.launch(a.p):toast('يفتح '+a.n+' على التلفاز')};box.append(b)});gi=clamp(gi,0,apps.length-1);markGrid()}
function markGrid(){const t=$$('#agrid .tile');t.forEach((b,i)=>b.classList.toggle('sel',i===gi));if(t[gi])t[gi].scrollIntoView({block:'nearest'})}
function drawMsg(){$('#msgX').textContent=S.msg||'لا توجد رسالة بعد'}
let onText=null;
function ask(title,value,kind,cb){onText=cb;if(native)native.editText(title,value||'',kind);else{onText=null;toast('تُكتب من لوحة مفاتيح التلفاز')}}
window.textDone=v=>{const f=onText;onText=null;if(f)f(v.trim())};
const editMsg=()=>ask('رسالة العائلة',S.msg,'text',v=>{S.msg=v;save();drawMsg()});
let tt;function toast(x){const e=$('#toast');e.textContent=x;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3500)}

/* ---------- الأخبار ---------- */
let heads=[],hi=0,nt,newsAt=0,newsErr='',got={};
const feedList=()=>FEEDS.filter(f=>S.feeds.includes(f[0])).concat(S.feedUrl?[['own','',S.feedUrl]]:[]);
function newsBar(){const on=S.news&&view!=='adhkar'&&view!=='set'&&(feedList().length>0);$('#ticker').classList.toggle('off',!on);$('#tv').classList.toggle('news',on);
  if(on&&!nt)roll();if(!on){clearTimeout(nt);nt=0;$('#track').textContent=''}}
function loadNews(){newsAt=Date.now();newsErr='';got={};const L=feedList();if(!S.news||!L.length){heads=[];return}
  if(native)L.forEach(f=>native.fetchFeed(f[0],f[2]));
  else{heads=L.flatMap(f=>['عنوان تجريبي أول يظهر هنا من المصدر الذي تختاره','عنوان تجريبي ثانٍ، وتتحدث الأخبار كل ربع ساعة'].map(t=>({s:f[1]||'مصدرك الخاص',t})));newsBar()}}
window.onFeed=(id,xml,err)=>{const f=feedList().find(x=>x[0]===id);if(!f)return;
  try{if(err||!xml)throw err;const d=new DOMParser().parseFromString(xml.trim(),'text/xml');if(d.querySelector('parsererror'))throw 'xml';
    const own=d.querySelector('channel > title, feed > title'),L=[...d.getElementsByTagName('item'),...d.getElementsByTagName('entry')].slice(0,15).map(i=>{const t=i.getElementsByTagName('title')[0];return t?plain(t.textContent):''}).filter(Boolean);
    if(!L.length)throw 'empty';got[id]=L.map(t=>({s:f[1]||(own?plain(own.textContent).slice(0,28):'خبر'),t}))}
  catch(e){newsErr=(f[1]||'مصدرك الخاص');if(view==='set')toast('تعذّرت قراءة أخبار '+newsErr)}
  const A=Object.values(got);if(A.length){heads=[];for(let i=0;i<15;i++)A.forEach(a=>a[i]&&heads.push(a[i]))}      // عنوان من كل مصدر بالتناوب
  newsBar();if(view==='set')paintItems()};
function plain(s){const d=new DOMParser().parseFromString(s,'text/html');return(d.body.textContent||'').replace(/\s+/g,' ').trim().slice(0,220)}
function roll(){const tr=$('#track');if(!heads.length){tr.textContent='';const w=el('span','',newsErr?'تعذّر تحديث الأخبار، تحقق من الإنترنت':'يجري تحميل الأخبار');w.style.cssText='transform:none;left:auto;right:2vw';tr.append(w);nt=setTimeout(roll,2000);return}
  $$('#track span').forEach(s=>{if(s.style.right)s.remove()});const h=heads[hi++%heads.length],s=el('span');s.append(el('em','',h.s),h.t);tr.append(s);
  const W=tr.offsetWidth,w=s.offsetWidth,v=S.speed*innerWidth/100;
  if(Scene.calm){$$('#track span').forEach(x=>x!==s&&x.remove());s.style.cssText='transform:none;left:auto;right:2vw';nt=setTimeout(roll,8000);return}
  const a=s.animate([{transform:`translateX(${-w}px)`},{transform:`translateX(${W}px)`}],{duration:(W+w)/v*1000,easing:'linear'});a.onfinish=()=>s.remove();
  nt=setTimeout(roll,(w+innerWidth*.045)/v*1000)}
function rerollNews(){clearTimeout(nt);nt=0;$('#track').textContent='';newsBar()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){rerollNews();tick()}});

/* ---------- شاشة الإعدادات ---------- */
const pick=(id,label,opts,get,put,o)=>Object.assign({id,label,opts,get,put},o);
const reset=()=>{cache={};adDock=''};
const simple=(id,label,opts,key,after,o)=>pick(id,label,()=>opts,()=>S[key],v=>{S[key]=v;after&&after()},o);
const tog=(id,label,key,after,sub)=>({id,label,sub,tog:()=>S[key],act(){S[key]=!S[key];save();after&&after()}});
const SECS=[
['المدينة والوقت','pin',()=>[
  pick('country','الدولة',()=>PLACES.map((p,i)=>[i,p[0]]),()=>S.country,v=>{if(v!==S.country){S.country=v;S.city=0;reset()}}),
  pick('city','المدينة',()=>place()[3].map((c,i)=>[i,c[0]]),()=>S.city,v=>{S.city=v;reset()}),
  pick('tz','المنطقة الزمنية',()=>[['auto','تلقائي حسب المدينة',gmt(cityTz())],...ZONES.map(z=>[z[0],z[1],gmt(z[0])])],()=>S.tz,v=>{S.tz=v;reset()}),
  tog('h24','نظام 24 ساعة','h24'),
  simple('hadj','ضبط التاريخ الهجري',[-2,-1,0,1,2].map(n=>[n,n?(n>0?'تقديم ':'تأخير ')+units(Math.abs(n),'يوم','يومين','',''):'بدون تعديل']),'hadj',reset)]],
['الصلاة والأذان','bell',()=>[
  pick('muezzin','المؤذن',()=>MUEZZINS,()=>S.muezzin,v=>chooseSound('muezzin',v),{val:()=>mName(S.muezzin)}),
  pick('fajr','أذان الفجر',()=>[['same','نفس المؤذن','قد يخلو من «الصلاة خير من النوم»'],...MUEZZINS.filter(m=>['chime','none','file'].includes(m[0]))],()=>S.fajr,v=>chooseSound('fajr',v),{val:()=>S.fajr==='same'?'نفس المؤذن':mName(S.fajr)}),
  simple('vol','مستوى الصوت',[20,40,60,80,100].map(n=>[n,n+'%']),'vol'),
  {id:'try',label:'تجربة الصوت',val:()=>'تشغيل',act(){playId(S.muezzin)}},
  {id:'stop',label:'إيقاف الصوت',act:stopAudio},
  simple('pre','التنبيه قبل الصلاة',[[0,'بدون']].concat([5,10,15,20,30].map(n=>[n,mins(n)])),'pre'),
  pick('method','طريقة الحساب',()=>METHODS,()=>S.method,v=>{S.method=v;reset()}),
  simple('madhab','وقت العصر',[['shafi','الجمهور'],['hanafi','المذهب الحنفي']],'madhab',reset),
  ...['fajr','dhuhr','asr','maghrib','isha'].map(k=>pick('a'+k,'تعديل '+NAMES[k],()=>Array.from({length:31},(_,i)=>[i-15,i===15?'بدون تعديل':(i>15?'+':'−')+Math.abs(i-15)+' د']),()=>S.adj[k],v=>{S.adj[k]=v;reset()},{val:()=>hm(times(now())[k]).s+(S.adj[k]?` (${S.adj[k]>0?'+':'−'}${Math.abs(S.adj[k])})`:'')}))]],
['المظهر','brush',()=>[
  pick('bg','الخلفية',()=>BGS,()=>S.bg,v=>{S.bg=v;if(v==='photo'&&!S.photo)pickFile('photo')},{live:1}),
  ...(S.bg==='photo'?[{id:'photo',label:'تغيير الصورة',val:()=>S.photo?'اختيار صورة':'لم تُحدَّد',act(){pickFile('photo')}}]:[]),
  pick('sky','ألوان السماء',()=>SKIES,()=>S.sky,v=>{S.sky=v},{live:1}),
  pick('color','لون الواجهة',()=>COLORS.map(c=>[c[0],c[1],'',c[2]]),()=>S.color,v=>{S.color=v;paint()},{live:1}),
  simple('idle','الانتقال إلى اللوحة الجدارية',[[0,'أبدًا'],[5,'بعد 5 دقائق'],[10,'بعد 10 دقائق'],[30,'بعد 30 دقيقة']],'idle'),
  simple('wallKind','محتوى اللوحة الجدارية',[['all','الكل'],['tasbeeh','التسبيح'],['names','أسماء الله الحسنى'],['duas','أدعية']],'wallKind'),
  tog('adhkarVoice','قراءة الأذكار بالصوت','adhkarVoice'),
  tog('weather','عرض الطقس','weather',loadWeather)]],
['التطبيقات','apps',()=>[
  tog('dock','إظهار التطبيقات في الشاشة الرئيسية','dock'),
  simple('appsPos','موضع شريط التطبيقات',[['bottom','شريط مستقل أسفل'],['top','شريط مستقل أعلى'],['inline','مع الأزرار']],'appsPos',drawDock),
  {id:'home',label:'اجعل التطبيق الشاشة الرئيسية للتلفاز',val:()=>'اختيار',act(){native&&native.setHome?native.setHome():toast('يُضبط من إعدادات التلفاز')}},
  ...(apps.length?apps.map(a=>({id:'p'+a.p,label:a.n,app:a,tog:()=>S.apps.includes(a.p),act(){S.apps=S.apps.includes(a.p)?S.apps.filter(x=>x!==a.p):[...S.apps,a.p];save()}})):[{note:'لا توجد تطبيقات مثبتة يمكن فتحها'}])]],
['الأخبار','news',()=>[
  tog('news','إظهار شريط الأخبار','news',loadNews),
  ...FEEDS.map(f=>({id:'f'+f[0],label:f[1],tog:()=>S.feeds.includes(f[0]),act(){S.feeds=S.feeds.includes(f[0])?S.feeds.filter(x=>x!==f[0]):[...S.feeds,f[0]];save();loadNews()}})),
  {id:'own',label:'رابط RSS خاص',val:()=>S.feedUrl?S.feedUrl.replace(/^https?:\/\//,''):'إضافة',act(){ask('رابط RSS',S.feedUrl||'https://','url',v=>{const u=webUrl(v);if(v&&v!=='https://'&&!u){toast('الرابط غير صحيح');return}S.feedUrl=u;save();loadNews();paintItems()})}},
  simple('speed','سرعة الشريط',[[5,'بطيئة'],[8,'متوسطة'],[12,'سريعة']],'speed'),
  {note:newsErr?'تعذّرت قراءة أخبار '+newsErr+'. تحقق من الرابط والإنترنت.':S.news&&heads.length?'يعرض الشريط الآن '+units(heads.length,'عنوانًا واحدًا','عنوانين','عناوين','عنوانًا')+'، ويتحدث كل ربع ساعة.':'تتحدث الأخبار كل ربع ساعة. تبقى حقوق المحتوى لأصحاب المصادر.'}]],
['عن التطبيق','info',()=>[
  {id:'msg',label:'رسالة العائلة',val:()=>S.msg||'إضافة',act:editMsg},
  pick('reset','إعادة الضبط',()=>[[0,'إلغاء'],[1,'حذف كل الإعدادات']],()=>0,v=>{if(v){S=JSON.parse(JSON.stringify(DEF));reset();heads=[];paint();drawMsg()}},{val:()=>''}),
  {note:'شاشة المجلس، الإصدار '+(native?native.version():'2.1 للمعاينة')+'. المواقيت محسوبة، فقارنها بالتقويم الرسمي في مدينتك واستخدم التعديل بالدقائق عند الحاجة.'},
  {note:'تسجيلات الأذان من موقع AlAdhan للاستخدام الشخصي، وحقوقها لأصحابها. حساب المواقيت بمكتبة adhan، والخطوط برخصة OFL.'}]]];
function webUrl(v){try{const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);return u.hostname.includes('.')?u.href:''}catch(e){return''}}
function gmt(z){const t=now(),a=parts(t,z),d=Math.round((Date.UTC(a.year,a.month-1,a.day,a.hour,a.minute)-t)/9e5)/4,h=Math.floor(Math.abs(d)),m=Math.abs(d)%1*60;return'\u200eGMT'+(d<0?'−':'+')+h+(m?':'+m:'')}
function chooseSound(key,v){if(v==='file'){pickFile('audio',()=>{S[key]=v;save();paintItems()});return}
  if(v==='url'){ask('رابط ملف صوتي MP3',S.audioUrl||'https://','url',x=>{const u=webUrl(x);if(!u){toast('الرابط غير صحيح');return}S.audioUrl=u;S[key]=v;save();playId(v);paintItems()});return}
  S[key]=v;if(v!=='same')v==='none'?stopAudio():playId(v)}
let onPick=null;
function pickFile(kind,cb){onPick=cb||null;if(native)native.pickFile(kind);else toast('تُختار الملفات من التلفاز أو ذاكرة USB')}
window.onFile=(kind,path,name)=>{if(!path){toast(name||'لم يُختر ملف');return}if(kind==='photo'){S.photo=path;S.bg='photo'}else{S.audioFile=path;S.audioName=name}save();if(onPick)onPick();onPick=null;if(view==='set')paintItems()};
let foc='sec',si=0,ri=0,pi=0,pk=null,rows=[];
function openSet(){foc='sec';pk=null;if(native)native.listApps();paintSecs();paintItems()}
function paintSecs(){const L=$('#sl');L.textContent='';SECS.forEach((s,i)=>{const b=el('button',i===si?(foc==='sec'?'sel cur':'cur'):'');b.innerHTML=svg(s[1]);b.append(s[0]);b.onclick=()=>{closePick(true);si=i;ri=0;foc='row';paintSecs();paintItems()};L.append(b)})}
function paintItems(){const box=$('#items');box.textContent='';let f=null;
  if(pk){$('#lh').textContent=pk.label;rows=[];pk.list.forEach((o,i)=>{const b=el('button',i===pi?'sel':'');if(o[3]&&/^#/.test(o[3])){const d=el('i');d.style.background=o[3];b.append(d)}const n=el('div','n',o[1]);if(o[2])n.append(el('small','',o[2]));b.append(n);if(o[0]===pk.old)b.append(el('span','','الحالي'));b.onclick=()=>{pi=i;choose()};box.append(b);if(i===pi)f=b})}
  else{$('#lh').textContent=SECS[si][0];rows=[];SECS[si][2]().forEach(r=>{if(r.note){box.append(el('p','',r.note));return}const i=rows.push(r)-1,on=foc==='row'&&i===ri,b=el('button',on?'sel':'');if(r.app)b.append(icon(r.app));const n=el('div','n',r.label);if(r.sub)n.append(el('small','',r.sub));b.append(n);
    if(r.tog)b.append(el('div','sw'+(r.tog()?' on':'')));else{let v=r.val?r.val():'';if(!r.val&&r.opts){const o=r.opts().find(o=>o[0]===r.get());v=o?o[1]:''}b.append(el('span','',v))}
    b.onclick=()=>{ri=i;foc='row';paintSecs();enter()};box.append(b);if(on)f=b})
    if(foc==='row'&&ri>=rows.length&&rows.length){ri=rows.length-1;return paintItems()}}
  const vh=$('#list').offsetHeight-$('#lh').offsetHeight,max=Math.max(0,box.scrollHeight-vh);box.style.transform=`translateY(${f?-clamp(f.offsetTop+f.offsetHeight/2-vh/2,0,max):0}px)`}
function enter(){const r=rows[ri];if(!r)return;if(r.opts){const list=r.opts(),old=r.get();pk={r,label:r.label,list,old,snap:JSON.stringify(S)};pi=Math.max(0,list.findIndex(o=>o[0]===old));foc='pick'}else r.act();paintItems();tick()}
function preview(){if(pk&&pk.r.live){const k=pk.r.id,v=pk.list[pi][0];if(k==='bg'&&v==='photo'&&!S.photo)return;S[k]=v;paint()}}
function choose(){const p=pk,v=p.list[pi][0];if(p.r.live){S=JSON.parse(p.snap)}pk=null;foc='row';p.r.put(v);save();paint();paintItems();newsBar();tick()}
function closePick(revert){if(!pk)return;if(revert&&pk.r.live){S=JSON.parse(pk.snap);paint()}pk=null;foc='row'}
function setKey(k){
  if(foc==='sec'){if(k==='ArrowUp')si=Math.max(0,si-1);else if(k==='ArrowDown')si=Math.min(SECS.length-1,si+1);else if(k==='ArrowLeft'||k==='Enter'){foc='row';ri=0}else if(k==='Escape'){show('home');return}}
  else if(foc==='row'){if(k==='ArrowUp')ri=Math.max(0,ri-1);else if(k==='ArrowDown')ri=Math.min(rows.length-1,ri+1);else if(k==='ArrowRight'||k==='Escape')foc='sec';else if(k==='Enter'){enter();return}}
  else{if(k==='ArrowUp')pi=Math.max(0,pi-1);else if(k==='ArrowDown')pi=Math.min(pk.list.length-1,pi+1);else if(k==='Enter'){choose();return}else if(k==='Escape'||k==='ArrowRight')closePick(true);if(pk)preview()}
  paintSecs();paintItems()}
function paint(){const c=COLORS.find(c=>c[0]===S.color)||COLORS[0],r=document.documentElement.style;r.setProperty('--acc',c[2]);r.setProperty('--on',c[3])}

/* ---------- الريموت ---------- */
function key(k){touched=Date.now();
  if(!$('#alert').hidden&&(k==='Enter'||k==='Escape')){dismissed=$('#alert').dataset.id;stopAudio();tick();return true}
  if(k==='Menu'){show(view==='set'?'home':'set');return true}
  if(view==='set'){setKey(k);return true}
  if(view==='wall'){show('home');return true}
  if(view==='home'){if(k==='ArrowLeft')sel=Math.min(dock.length-1,sel+1);else if(k==='ArrowRight')sel=Math.max(0,sel-1);else if(k==='Enter'){dock[sel].go();return true}else return false;mark();return true}
  if(k==='Escape'){show('home');return true}
  if(view==='msg'){if(k==='Enter')editMsg();return true}
  if(view==='applist'){const n=apps.length;if(!n){if(k==='Escape'||k==='Enter')show('home');return true}
    if(k==='ArrowLeft')gi=Math.min(n-1,gi+1);else if(k==='ArrowRight')gi=Math.max(0,gi-1);else if(k==='ArrowDown')gi=Math.min(n-1,gi+GCOLS);else if(k==='ArrowUp')gi=gi<GCOLS?gi:gi-GCOLS;else if(k==='Enter'){const a=apps[gi];if(a)native?native.launch(a.p):toast('يفتح '+a.n+' على التلفاز');return true}else if(k==='Escape'){show('home');return true}else return true;markGrid();return true}
  if(k==='ArrowLeft')step(1);else if(k==='ArrowRight')step(-1);else if(k==='Enter')tap();return true}
window.tvKey=key;      // يعيد false إن لم يُستخدم الزر، فيخرج زر الرجوع من التطبيق
addEventListener('keydown',e=>{const k={Backspace:'Escape',ContextMenu:'Menu',m:'Menu'}[e.key]||e.key;if(/^(Arrow|Enter|Escape|Menu)/.test(k)&&key(k))e.preventDefault()});
$$('.back').forEach(b=>b.onclick=()=>show('home'));$('#wall').onclick=()=>show('home');
$('#prev').onclick=()=>step(-1);$('#nxt').onclick=()=>step(1);$('#count').onclick=tap;$('#say').onclick=()=>say(ADH[set][ai][0]);$('#edit').onclick=editMsg;$('#alert').onclick=()=>key('Enter');
$('#mini').onclick=$('#hint').onclick=()=>show('home');

/* ---------- التحديث كل ثانية ---------- */
const PH=['الحمد لله','سبحان الله','لا إله إلا الله','الله أكبر'];let called='';
function tick(){
  const t=now(),T=times(t),c=hm(t),n=nextP(t),m=Math.ceil((n.at-t)/MIN);
  $$('.hm').forEach(e=>e.textContent=c.s);$$('.ap').forEach(e=>e.textContent=c.a);
  const h=hijri(t),dk=[h.day,h.month,zone(),parts(t,zone()).day].join();
  if(dk!==tick.d){tick.d=dk;const r=ramadan(t),D=$('#date');D.textContent=gdate(t);D.append(el('br'),`${h.day} ${HM[h.month-1]} ${h.year} هـ${r?'، ورمضان بعد '+units(r,'يوم','يومين','أيام','يومًا'):''}`)}
  $('#nlabel').textContent='الصلاة القادمة في '+city()[0];$('#nname').textContent=NAMES[n.k];$('#nleft').textContent='بعد '+left(m);$('#wnext').textContent=NAMES[n.k]+' '+hm(n.at).s;
  $('#mtext').textContent=`${city()[0]}، ${NAMES[n.k]} ${hm(n.at).s}`;
  const row=KEYS.map(k=>`<div style="left:${Scene.xAt(T[k],T)*100}%" class="${k===n.k?'on':T[k]<t?'past':''}">${NAMES[k]}<b>${hm(k===n.k?n.at:T[k]).s}</b></div>`).join('');if(row!==tick.r)$('#times').innerHTML=tick.r=row;
  const mo=String(t>=T.fajr&&t<T.asr);if(mo!==adDock){adDock=mo;drawDock()}
  let id='',tx='';const cur=KEYS.find(k=>k!=='sunrise'&&t>=T[k]&&t<T[k]+5*MIN);
  if(cur){id='in'+T[cur];tx='حان وقت صلاة '+NAMES[cur];if(called!==id&&t<T[cur]+MIN){called=id;if(view==='set')show('home');const s=soundFor(cur);if(s!=='none')playId(s)}}
  else if(S.pre&&m<=S.pre){id='pre'+n.at;tx='بقي على صلاة '+NAMES[n.k]+' '+mins(m)}
  const A=$('#alert');if(id&&id!==dismissed&&view!=='set'){if(A.dataset.id!==id||A.dataset.tx!==tx){A.dataset.id=id;A.dataset.tx=tx;A.textContent=tx;A.append(el('small','','اضغط OK للإخفاء'))}A.hidden=false}else A.hidden=true;
  const mi=Math.floor(t/MIN),p=$('.phrase'),pool=wallPool(),w=pool[(mi>>1)%pool.length];
  if(tick.w!==w){const first=!tick.w;tick.w=w;p.style.opacity=0;setTimeout(()=>{p.textContent=w;p.style.fontSize=w.length>22?'5vw':w.length>12?'7.5vw':'11vw';p.style.opacity=1},first?0:1200)}
  if(S.weather&&Date.now()-weatherAt>30*MIN)loadWeather();
  $('#wall .low').style.transform=`translate(${-(mi%4)*.6}vw,${-(mi%3)*.5}vw)`;      // إزاحة خفيفة تحمي الشاشة من الاحتراق
  if(S.idle&&view==='home'&&Date.now()-touched>S.idle*MIN)show('wall');
  if(S.news&&Date.now()-newsAt>(heads.length?15:2)*MIN)loadNews()}
const App={start(){paint();drawMsg();drawDock();if(native)native.listApps();loadNews();loadWeather();newsBar();tick();setInterval(tick,1000)},
  shift(v){off=v;dismissed='';show(view==='set'?'set':'home')}};
/* المعاينة في المتصفح فقط: أزرار الريموت المرسومة خارج الشاشة */
if(!native)addEventListener('message',e=>{const d=e.data||{};if(d.key)key(d.key);if(d.at){const T=times(Date.now()),m={fajr:T.fajr+25*MIN,day:T.dhuhr+40*MIN,asr:T.asr+20*MIN,set:T.maghrib-14*MIN,night:T.isha+70*MIN,pre:nextP(Date.now()).at-10*MIN+500};App.shift(d.at==='now'?0:m[d.at]-Date.now())}
  if(d.demo){S.apps=S.apps.length?S.apps:['a','b','c'];S.news=true;onApps([{p:'a',n:'مشغل الفيديو'},{p:'b',n:'الصور'},{p:'c',n:'المتصفح'},{p:'d',n:'القرآن الكريم'},{p:'e',n:'الطقس'}]);loadNews()}});
