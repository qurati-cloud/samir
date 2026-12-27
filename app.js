'use strict';
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),SB=LOCAL?location.origin:'https://hbphgrwtepxlcloudvpm.supabase.co',SBK='sb_publishable_bDgbaX70Mkt1X2A-VIYziA_srasR_He',SITE='https://samir.wamdah.ca/';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],app=$('#app'),dlg=$('#dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
// counted nouns: درس، درسان، ٣ دروس، ١١ درسًا، ١٠٠ درس
const cnt=(n,o,t,p,a)=>{const m=n%100;return n===0?'لا '+p:n===1?o:n===2?t:ar(n)+' '+(m>=3&&m<=10?p:m>=11?a:o)};
const LS={get(k){try{return JSON.parse(localStorage.getItem('samir_'+k))}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem('samir_'+k):localStorage.setItem('samir_'+k,JSON.stringify(v))}catch(e){}}};
const day=s=>s?new Date(s.length===10?s+'T12:00':s).toLocaleDateString('ar-LB-u-nu-arab',{weekday:'long',day:'numeric',month:'long'}):'';
const ERR={offline:'لا يوجد اتصال بالإنترنت. عملك محفوظ على هذه الشاشة، حاول مرة ثانية.',denied:'انتهى الدخول. ادخل من جديد.',code:'هذا الرمز غير صحيح. اطلب الرابط من أستاذك.',wrong:'الإيميل أو كلمة السر غير صحيحة.',wait:'محاولات كثيرة. انتظر عشر دقائق.',short:'كلمة السر ٨ أحرف على الأقل.',used:'هذا الرابط مستعمل أو انتهى وقته.',email:'اكتب إيميلًا صحيحًا.',name:'اكتب الاسم.',empty:'أضف صورة أو تسجيلًا أو رسالة أولًا.',many:'وصلت إلى الحد المسموح اليوم.',file:'لم أستطع قراءة هذا الملف.',full:'مساحة التخزين امتلأت.'};
const errT=e=>ERR[e.message||e]||'حدث خطأ. حاول مرة ثانية.';
let ME=LS.get('me'),S=null,TAB='work',VC={},PEND={},REC=null;
async function rpc(f,a){let r;const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);
 try{r=await fetch(SB+'/rest/v1/rpc/'+f,{method:'POST',signal:c.signal,headers:{apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify(a||{})})}catch(e){throw new Error('offline')}finally{clearTimeout(t)}
 const x=await r.text();let j=null;try{j=x?JSON.parse(x):null}catch(e){}if(!r.ok)throw new Error(j&&j.message||'err');return j}
const T=()=>ME&&ME.k==='t',auth=()=>({p_token:T()?ME.v:null,p_code:T()?null:ME.v}),act=(op,p)=>rpc('sm_do',{p_token:ME.v,p_op:op,p});
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,3500)}
async function busy(b,f,er){if(b&&b.disabled)return;if(b)b.disabled=true;if(er)er.textContent='';try{return await f()}catch(e){if(!e.message||!ERR[e.message])console.error(e);if(e.message==='denied'&&T()){out();toast(errT(e));return}er?er.textContent=errT(e):toast(errT(e))}finally{if(b)b.disabled=false}}
function modal(h){dlg.innerHTML=h+'<button class="btn s w" data-x style="margin-top:10px">إغلاق</button>';dlg.querySelector('[data-x]').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal()}
dlg.addEventListener('close',()=>stopRec(true));
function ask(t,yes,f){modal(`<h3>${esc(t)}</h3><p class="err"></p><button class="btn r w" id="y">${esc(yes)}</button>`);$('#y').onclick=e=>busy(e.target,async()=>{await f();dlg.close()},$('dialog .err'))}

// lessons: the built-in ones with the teacher's changes over them
function lessons(all){const o=S?S.lessons:{};const l=BASE.map(b=>o[b.id]?{...b,...o[b.id],id:b.id,mod:1}:b).concat(Object.entries(o).filter(([k])=>k!=='_site'&&!BASE.some(b=>b.id===k)).map(([k,v])=>({u:'u9',...v,id:k,own:1})));return all?l:l.filter(x=>!x.off&&!sec(x.u).off)}
const les=id=>lessons(true).find(x=>x.id===id)||{id,u:'',t:'درس محذوف'},two=s=>{const i=s.indexOf('|');return i<0?[s,s]:[s.slice(0,i),s.slice(i+1)]};
const ST={get new(){return tx('wait')},get ok(){return tx('ok')},get redo(){return tx('redo')}},tag=s=>`<span class="tag ${s}">${ST[s]}</span>`;

// sound: the teacher's recording first, then the phone's Arabic voice
let AU=null;
async function loadVoice(keys){const k=keys.filter(x=>S&&S.voice.includes(x)&&!VC[x]);if(k.length)Object.assign(VC,await rpc('sm_voices',{...auth(),p_keys:k}))}
async function say(t,rate){if(AU){AU.pause();AU=null}if(window.speechSynthesis)speechSynthesis.cancel();
 if(S&&S.voice.includes(t)){await loadVoice([t]);if(VC[t]){AU=new Audio(VC[t]);AU.playbackRate=rate||1;return AU.play()}}
 if(!window.speechSynthesis)return toast('هذا الجهاز لا يقرأ العربية. اطلب من أستاذك أن يسجل صوته لهذا الدرس.');
 const v=speechSynthesis.getVoices(),a=v.find(x=>/^ar/i.test(x.lang));if(v.length&&!a)return toast('لا يوجد صوت عربي على هذا الجهاز. اطلب من أستاذك أن يسجل صوته لهذا الدرس.');
 const u=new SpeechSynthesisUtterance(t);u.lang=a?a.lang:'ar-SA';if(a)u.voice=a;u.rate=(rate||1)*.75;speechSynthesis.speak(u)}
if(window.speechSynthesis)speechSynthesis.getVoices();
async function startRec(btn,done,max){if(REC){stopRec();return}
 let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true}})}catch(e){return toast('اسمح للتطبيق باستعمال الميكروفون.')}
 const ty=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(x=>window.MediaRecorder&&MediaRecorder.isTypeSupported(x)),r=new MediaRecorder(st,{...(ty?{mimeType:ty}:{}),audioBitsPerSecond:24000}),ch=[],old=btn.textContent;
 REC={r,drop:false};btn.textContent='أوقف التسجيل';btn.classList.add('rec','r');const tm=setTimeout(()=>stopRec(),(max||240)*1000);
 r.ondataavailable=e=>e.data.size&&ch.push(e.data);r.onstop=()=>{clearTimeout(tm);st.getTracks().forEach(t=>t.stop());const d=REC&&REC.drop;REC=null;btn.textContent=old;btn.classList.remove('rec','r');if(d||!ch.length)return;
  const f=new FileReader();f.onload=()=>done('data:'+(r.mimeType||'audio/webm').replace(/\s/g,'')+f.result.slice(f.result.indexOf(';base64,')));f.readAsDataURL(new Blob(ch))};r.start()}
function stopRec(drop){if(REC){REC.drop=!!drop;if(REC.r.state!=='inactive')REC.r.stop()}}
function shrink(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);let m=1500,q=.68,d;do{const k=Math.min(1,m/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);d=c.toDataURL('image/jpeg',q);m*=.85;q-=.06}while(d.length>450000&&m>800);ok(d)};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('file'))};i.src=u})}

function head(back,bare){document.body.classList.toggle('bare',!!bare);$('#hd').innerHTML=(back?`<a href="${back}">رجوع</a>`:'')+`<b>${tx('app')}</b>`}
const go=h=>{if(location.hash===h)route();else location.hash=h};
function out(){if(T())rpc('sm_logout',{p_token:ME.v}).catch(()=>{});ME=S=null;LS.set('me',null);LS.set('cache',null);VC={};go('#/')}
function enter(k,v){ME={k,v};LS.set('me',ME);S=null;TAB='work';if(location.hash!=='#/')history.replaceState(null,'',location.pathname+'#/');return refresh()}
async function refresh(){const m=ME;if(!m)return route();
 try{const r=await rpc(T()?'sm_t':'sm_s',T()?{p_token:m.v}:{p_code:m.v});if(ME!==m)return;S=r;LS.set('cache',S);if(S.lessons._site){PUB=S.lessons._site;LS.set('pub',PUB)}}
 catch(e){if(ME!==m)return;if(e.message==='offline'&&!S)S=LS.get('cache');if(e.message==='denied'||e.message==='code'){ME=S=null;LS.set('me',null);LS.set('cache',null)}toast(errT(e));if(ME&&!S){app.innerHTML='<div class="card"><p>لا يوجد اتصال بالإنترنت.</p><button class="btn" id="re">حاول مرة ثانية</button></div>';$('#re').onclick=refresh;return}}
 route()}

// fresh data on the two entry pages, redrawn only when something changed
const ENTRY=/^(#\/(work|stu)?)?$/;let PL=0;async function poll(){if(!ME||PL||REC||dlg.open||document.hidden||!ENTRY.test(location.hash))return;PL=1;const m=ME;try{const r=await rpc(T()?'sm_t':'sm_s',T()?{p_token:m.v}:{p_code:m.v}),k=x=>JSON.stringify([x.hw,x.subs,x.lessons,x.imgs,x.voice,(x.students||[]).length,x.me]);if(ME===m&&S&&k(r)!==k(S)){S=r;LS.set('cache',S);if(ENTRY.test(location.hash)&&!dlg.open){const y=scrollY;route();scrollTo(0,y)}}}catch(e){}finally{PL=0}}setInterval(poll,60000);
function route(){stopRec(true);if(QA){QA.pause();QA=null}if(AU){AU.pause();AU=null}let h=location.hash,m;
 if(m=h.match(/^#s=([A-Za-z0-9-]+)/))return enter('s',m[1].toUpperCase());
 if(m=h.match(/^#setup=(\w+)/))return setup(m[1]);
 document.body.classList.remove('hasnav');$('#nv').innerHTML='';if(ME&&!S)return refresh();window.scrollTo(0,0);paint();loadImgs();
 if(m=h.match(/^#\/u\/(\w+)/))return section(m[1]);
 if(m=h.match(/^#\/l\/([\w-]+)/))return lesson(m[1]);
 if(T()){if(m=h.match(/^#\/sub\/([\w-]+)/))return review(m[1]);if(m=h.match(/^#\/st\/([\w-]+)/))return student(m[1]);if(m=h.match(/^#\/(work|stu|les|look|me)$/))TAB=m[1];teacher();if(TAB==='work')poll();return}
 if(h==='#/browse')return browse();if(h==='#/login')return login();if(ME)return h==='#/games'?games():h==='#/trip'?trip():h==='#/awards'?awards():home();welcome()}
window.addEventListener('hashchange',route);

function welcome(){head('',true);app.innerHTML=`<h1 class="big">${star2}<span>${tx('app')}</span>${star2}</h1><div class="boy"><button disabled>${face()}</button></div><h2 style="text-align:center;margin:0">${tx('wt')}</h2><p class="mut" style="text-align:center">${tx('ws')}</p>
 <form class="card" id="cf"><label for="c">رمز الطالب</label><input id="c" autocomplete="off" autocapitalize="characters" dir="ltr" required><p class="err"></p><button class="btn w">دخول الطالب</button></form>
 <div class="rowx"><a class="btn s g" href="#/login">دخول الأستاذ</a><a class="btn s g" href="#/browse">تصفّح الدروس</a></div>${foot}`;
 $('#cf').onsubmit=e=>{e.preventDefault();busy($('#cf .btn'),async()=>{const v=$('#c').value.toUpperCase().replace(/[^A-Z0-9]/g,'');await rpc('sm_s',{p_code:v});await enter('s',v)},$('#cf .err'))}}
const foot='<footer>Developed by <a href="https://wamdah.ca">wamdah.ca</a></footer>';
function login(){head('#/');app.innerHTML=`<h1>دخول الأستاذ</h1><form class="card" id="lf"><label for="a">الإيميل</label><input id="a" type="email" dir="ltr" autocomplete="username" required><label for="b">كلمة السر</label><input id="b" type="password" dir="ltr" autocomplete="current-password" required><p class="err"></p><button class="btn w">دخول</button></form>`;
 $('#lf').onsubmit=e=>{e.preventDefault();busy($('#lf .btn'),async()=>{const r=await rpc('sm_login',{p_email:$('#a').value,p_pass:$('#b').value});if(r.err)throw new Error(r.err);await enter('t',r.token)},$('.err'))}}
function setup(code){head();$('#nv').innerHTML='';app.innerHTML=`<h1>أهلًا بك</h1><p class="mut">افتح حساب الأستاذ مرة واحدة فقط.</p><form class="card" id="lf"><label for="n">اسمك كما يراه الطالب</label><input id="n" required><label for="a">إيميلك</label><input id="a" type="email" dir="ltr" autocomplete="username" required><label for="b">كلمة سر جديدة، ٨ أحرف على الأقل</label><input id="b" type="password" dir="ltr" autocomplete="new-password" required><p class="err"></p><button class="btn w">افتح الحساب</button></form>`;
 $('#lf').onsubmit=e=>{e.preventDefault();busy($('#lf .btn'),async()=>enter('t',await rpc('sm_setup',{p_code:code,p_name:$('#n').value,p_email:$('#a').value,p_pass:$('#b').value})),$('.err'))}}

const stateOf=sid=>id=>{const b=S.subs.find(x=>x.l===id&&(!sid||x.s===sid));return b&&b.st};
function browse(){head('#/');app.innerHTML=`<h1>${tx('all')}</h1>${secGrid()}`}
const mail=(to,s,b)=>`mailto:${encodeURIComponent(to).replace(/%40/g,'@')}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;

function formsT(f){const no='ادذرزو';return`<table class="forms"><tr><th>وحده</th><th>أول الكلمة</th><th>وسطها</th><th>آخرها</th></tr>${f.map(c=>`<tr><td>${esc(c)}</td><td>${esc(c)}${no.includes(c)?'':'ـ'}</td><td>ـ${esc(c)}${no.includes(c)?'':'ـ'}</td><td>ـ${esc(c)}</td></tr>`).join('')}</table>`}
const lines=(a,sm)=>`<div class="nb ${sm?'sm':''}">${a.map((x,i)=>`<div><i>${ar(i+1)}</i>${esc(x)}</div>`).join('')}</div>`;
function lesson(id){const l=les(id),t=T(),hw=S&&!t&&S.hw.find(h=>h.l===id&&!h.done),my=S&&!t?S.subs.filter(b=>b.l===id):[],sent=my.length>0&&my[0].st!=='redo',d=(l.d||[]).map(two);head('#/u/'+l.u);if(t)teachNav('les');else if(S)kidNav('');
 const P=PEND[id]=PEND[id]||{imgs:[],aud:null,msg:''};
 app.innerHTML=`<h1>${esc(l.t)}</h1><p class="mut">${esc(sec(l.u).t)}</p>
 ${t?`<div class="rowx">${l.s?'':'<button class="btn m" id="ed">عدّل الدرس</button>'}<button class="btn s m" id="gv">أعطه واجبًا</button>${l.s?'':'<button class="btn s m" id="pr">اطبع ورقة</button>'}</div>`:''}
 ${hw&&hw.note?`<div class="card"><b>من أستاذك:</b> ${esc(hw.note)}</div>`:''}
 <div class="two"><div>${l.s?quran(l.s):''}
 ${l.r?`<h2>${tx('sR')}</h2><div class="rule">${l.r.split('\n').map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}
 ${l.f?`<h2>أشكال الحرف</h2>${formsT(l.f)}<h2>جرّب بإصبعك</h2><div class="chips" id="pl">${l.f.map((c,i)=>`<button aria-pressed="${!i}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}<button id="cl">امسح</button></div><div class="pad"><span>${esc(l.f[0])}</span><canvas></canvas></div>`:''}
 ${l.x?`<h2>${tx('sX')}</h2><div class="rule" style="font-size:25px;line-height:2.15">${esc(l.x)}</div><p><button class="btn s m" data-say="${esc(l.x)}">استمع إلى النص</button></p>${t?recRow(l.x):''}`:''}
 ${l.q&&l.q.length?`<h2>أجب على دفترك</h2>${lines(l.q,1)}`:''}
 ${l.f&&l.u==='u1'?`<h2>${tx('sC')}</h2><p class="mut">اكتب كل حرف سطرًا كاملًا.</p>${lines(l.f)}`:''}
 ${l.c&&l.c.length?`<h2>${l.cl?esc(l.cl):tx('sC')}</h2><p class="mut">${l.cl?'اكتب الجواب بجانب الرقم.':'انظر، ثم غطِّ الكلمة واكتبها من ذاكرتك.'}</p>${lines(l.c)}`:''}
 ${l.w&&l.w.length?`<h2>${tx('sW')}</h2>${lines(l.w,1)}`:''}
 ${d.length?`<h2>${tx('sD')}</h2><p class="mut">${t?'اضغط «سجّل» ليسمع الطالب صوتك بدل صوت الجهاز.':'اسمع واكتب على دفترك من غير أن ترى الكلمة.'}</p><div class="card">${d.map(([w,s],i)=>`<div class="d"><i>${ar(i+1)}</i><button class="btn s m" data-say="${esc(s)}">اسمع</button><button class="btn s m" data-say="${esc(s)}" data-r=".7">ببطء</button><span class="g">${t||sent?esc(w):''}</span></div>${t?recRow(s):''}`).join('')}</div>${!t&&!sent?`<p class="mut">${S?my.length?'اكتبها مرة ثانية من السمع. تظهر الكلمات بعد أن ترسل عملك.':'تظهر الكلمات هنا بعد أن ترسل عملك، لتقارن دفترك بها.':'تظهر الكلمات للطالب بعد أن يرسل عمله.'}</p>`:''}`:''}
 </div><aside>${t||!S?'':`<h2>${l.s?'سجّل تلاوتك وأرسلها':tx('sS')}</h2><div class="card" id="snd"></div>${l.s?'':'<p><button class="btn s m" id="pr">اطبع ورقة تدريب</button></p>'}`}
 ${my.length?`<h2>ما أرسلته</h2>${my.map(subCard).join('')}`:''}</aside></div>`;
 $$('[data-say]').forEach(b=>b.onclick=()=>{$$('.d.on').forEach(x=>x.classList.remove('on'));const r=b.closest('.d');if(r)r.classList.add('on');busy(null,()=>say(b.dataset.say,+b.dataset.r||1))});
 if(l.f)pad();if($('#pr'))$('#pr').onclick=()=>sheet(l);if($('#snd'))sender(l,P);
 if(l.s)wireQuran(l.s);if(t){if($('#ed'))$('#ed').onclick=()=>edit(l);$('#gv').onclick=()=>assign(null,id);wireRec(id)}
 my.forEach(b=>{$(`[data-open="${b.id}"]`).onclick=e=>{const box=$(`[data-box="${b.id}"]`);e.target.remove();files(b,box)}});
 if(S&&d.length)loadVoice(d.map(x=>x[1])).catch(()=>{})}
const recRow=k=>`<div class="rowx" style="padding:0 0 8px"><button class="btn m s" data-rec="${esc(k)}">${S.voice.includes(k)?'سجّل من جديد':'سجّل'}</button>${S.voice.includes(k)?`<span class="tag ok">بصوتك</span><button class="btn m r" data-rdel="${esc(k)}">احذف</button>`:''}</div>`;
function wireRec(id){const again=()=>{const y=scrollY;lesson(id);scrollTo(0,y)};$$('[data-rec]').forEach(b=>b.onclick=()=>startRec(b,d=>busy(b,async()=>{const k=b.dataset.rec;await act('voice',{key:k,data:d});VC[k]=d;if(!S.voice.includes(k))S.voice.push(k);again()}),120));
 $$('[data-rdel]').forEach(b=>b.onclick=()=>busy(b,async()=>{const k=b.dataset.rdel;await act('voice_del',{key:k});delete VC[k];S.voice=S.voice.filter(x=>x!==k);again()}))}
function pad(){const c=$('.pad canvas'),r=c.getBoundingClientRect(),g=c.getContext('2d');c.width=r.width*2;c.height=r.height*2;g.scale(2,2);g.lineWidth=9;g.lineCap=g.lineJoin='round';g.strokeStyle='#1f3f77';let on=false;const p=e=>{const q=c.getBoundingClientRect();return[e.clientX-q.left,e.clientY-q.top]};
 c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);g.beginPath();g.moveTo(...p(e));g.lineTo(...p(e));g.stroke()};c.onpointermove=e=>{if(on){g.lineTo(...p(e));g.stroke()}};c.onpointerup=c.onpointercancel=()=>on=false;const cl=()=>g.clearRect(0,0,r.width,r.height);
 $('#cl').onclick=cl;$$('#pl [data-c]').forEach(b=>b.onclick=()=>{$$('#pl [data-c]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('.pad span').textContent=b.dataset.c;cl()})}
function sheet(l){const m=[...(l.u==='u1'&&l.f||[]),...(l.cl?[]:l.c||[])],n=(l.d||[]).length;
 $('#print').innerHTML=`<h1>${esc(l.t)}</h1>${(l.cl?l.c:[]).map(x=>`<div class="pr"><span>${esc(x)}</span></div>`).join('')}${m.map(x=>{const k=x.length>14?0:x.length>6?1:3;return`<div class="pr"><span>${esc(x)}</span>${`<s>${esc(x)}</s>`.repeat(k)}</div><div class="pr"></div>`}).join('')}${(l.w||l.q||[]).map(x=>`<div class="pr" style="font-size:20px"><span>${esc(x)}</span></div>`+'<div class="pr"></div>'.repeat(2)).join('')}${n?'<h1 style="margin-top:8mm">إملاء</h1>'+(l.d.map((x,i)=>`<div class="pr"><span>${ar(i+1)}</span></div>`).join('')):''}`;print()}
function sender(l,P){const b=$('#snd');if(!b)return;const m=$('#mg');if(m)P.msg=m.value;
 b.innerHTML=`<p>${l.s?'اسمع السورة أولًا، ثم اقرأها وسجّل صوتك.':PC?'صوّر الدفتر بالكاميرا، أو اسحب الصورة إلى هنا.':'صوّر صفحة الدفتر في ضوء جيد، من فوق مباشرة.'}</p>${P.imgs.length?`<div class="pics">${P.imgs.map((d,i)=>`<div><img src="${d}" alt="صفحة ${ar(i+1)}"><button data-i="${i}" aria-label="احذف الصورة">×</button></div>`).join('')}</div>`:''}
 <p class="rowx">${PC&&!l.s?`<button class="btn s g" id="wc">صوّر بالكاميرا</button>`:''}<label class="btn s g" style="margin:0" for="cam">${P.imgs.length?'أضف صورة':PC?'اختر صورة':'صوّر الدفتر'}</label><input id="cam" type="file" accept="image/*" multiple style="position:absolute;width:1px;height:1px;min-height:0;opacity:0;padding:0"><button class="btn s g" id="rc">${P.aud?'سجّل من جديد':l.s?'سجّل تلاوتك':'سجّل قراءتك'}</button></p>
 ${P.aud?`<audio controls src="${P.aud}"></audio><button class="btn m r" id="ra">احذف التسجيل</button>`:''}
 <label for="mg">رسالة إلى أستاذك، إن أردت</label><textarea id="mg" maxlength="4000">${esc(P.msg)}</textarea><p class="err"></p><button class="btn w" id="go">${tx('send')}</button>`;
 const add=fs=>busy(null,async()=>{for(const f of [...fs].filter(f=>/^image\//.test(f.type)).slice(0,5-P.imgs.length))P.imgs.push(await shrink(f));P.id=null;sender(l,P)},$('#snd .err'));$('#cam').onchange=e=>add(e.target.files);if($('#wc'))$('#wc').onclick=()=>webcam(add);b.ondragover=e=>{e.preventDefault();b.classList.add('drop')};b.ondragleave=()=>b.classList.remove('drop');b.ondrop=e=>{e.preventDefault();b.classList.remove('drop');add(e.dataTransfer.files)};document.onpaste=e=>{if($('#snd')&&e.clipboardData.files.length)add(e.clipboardData.files)};
 $$('#snd [data-i]').forEach(x=>x.onclick=()=>{P.imgs.splice(+x.dataset.i,1);P.id=null;sender(l,P)});
 $('#rc').onclick=e=>startRec(e.target,d=>{P.aud=d;P.id=null;sender(l,P)},l.s?480:240);if($('#ra'))$('#ra').onclick=()=>{P.aud=null;P.id=null;sender(l,P)};
 $('#mg').oninput=e=>{P.msg=e.target.value;P.id=null};
 $('#go').onclick=e=>busy(e.target,async()=>{if(REC)throw new Error('empty');const f=[...P.imgs.map(d=>({k:'img',d})),...(P.aud?[{k:'aud',d:P.aud}]:[])];if(!f.length&&!P.msg.trim())throw new Error('empty');P.id=P.id||crypto.randomUUID();e.target.textContent='جارٍ الإرسال';
  try{await rpc('sm_send',{p_code:ME.v,p_id:P.id,p_lesson:l.id,p_msg:P.msg,p_files:f})}finally{if(e.target.isConnected)e.target.innerHTML=tx('send')}
  delete PEND[l.id];await refresh();const to=S&&S.teacher.email;modal(`<h3>وصل عملك إلى أستاذك</h3><p>${(l.d||[]).length?'ظهرت الآن كلمات الإملاء. قارنها بدفترك قبل أن يصلك التصحيح.':'ستجد التصحيح هنا في صفحة الدرس.'}</p>${to?`<a class="btn w" href="${mail(to,'أرسلت واجبي: '+l.t,`السلام عليكم،\n\nأرسلت واجب «${l.t}» في تطبيق سمير.\n\n${SITE}\n\n${S.me.name}`)}">أخبر أستاذك بالإيميل</a>`:''}`)},$('#snd .err'))}
const PC=matchMedia('(hover:hover) and (pointer:fine)').matches;
const subCard=b=>`<div class="card"><div class="rowx"><span class="g mut">${day(b.at)}</span>${tag(b.st)}</div>${b.msg?`<p style="white-space:pre-wrap">${esc(b.msg)}</p>`:''}${b.fb?`<div class="fb">${esc(b.fb)}</div>`:''}${b.tags.length?`<div class="rowx">${b.tags.map(x=>`<span class="tag redo">${esc(x)}</span>`).join('')}</div>`:''}<div data-box="${b.id}"></div>${b.files.length?`<button class="btn s m" data-open="${b.id}" style="margin-top:8px">${b.rev?'اعرض التصحيح':'اعرض ما أرسلته'}</button>`:''}</div>`;
async function files(b,box,pen){box.innerHTML=b.files.map(f=>f.k==='img'?`<div class="ph" data-f="${f.id}"></div>`:`<div data-f="${f.id}"><p class="mut">${f.k==='fb'?'صوت الأستاذ':'تسجيل الطالب'}</p></div>`).join('')||(b.msg?'':'<p class="mut">حُذفت الصور القديمة.</p>');
 for(const f of b.files){try{const r=await rpc('sm_file',{...auth(),p_id:f.id}),e=box.querySelector(`[data-f="${f.id}"]`);if(!e)return;if(f.k==='img')photo(e,r,pen&&(pen[f.id]={m:r.m.slice()}));else e.insertAdjacentHTML('beforeend',`<audio controls src="${esc(r.d)}"></audio>`)}catch(e){toast(errT(e))}}}
// the teacher's red pen: strokes are kept in thousandths of the photo, so they fit any screen
function photo(e,r,P){e.innerHTML='<img alt="صفحة الدفتر"><canvas></canvas>';const i=e.querySelector('img'),c=e.querySelector('canvas'),g=c.getContext('2d'),m=P?P.m:r.m;
 const draw=()=>{g.clearRect(0,0,c.width,c.height);g.strokeStyle='#c9242f';g.lineCap=g.lineJoin='round';g.lineWidth=c.width/170;for(const s of m){g.beginPath();for(let k=0;k<s.length;k+=2)g[k?'lineTo':'moveTo'](s[k]/1000*c.width,s[k+1]/1000*c.height);if(s.length===2)g.lineTo(s[0]/1000*c.width+.1,s[1]/1000*c.height);g.stroke()}};
 i.onload=()=>{c.width=Math.min(1500,i.naturalWidth);c.height=c.width*i.naturalHeight/i.naturalWidth;draw()};i.src=r.d;if(!P)return;P.draw=draw;let on=null;const p=v=>{const q=c.getBoundingClientRect();return[(v.clientX-q.left)/q.width*1000|0,(v.clientY-q.top)/q.height*1000|0]};
 c.onpointerdown=v=>{if(!e.classList.contains('pen'))return;on=p(v);m.push(on);P.ch=true;c.setPointerCapture(v.pointerId);draw()};c.onpointermove=v=>{if(on){on.push(...p(v));draw()}};c.onpointerup=c.onpointercancel=()=>on=null;
 const w=document.createElement('div');w.className='rowx';w.innerHTML='<button class="btn m r" data-p>القلم الأحمر</button><button class="btn m s" data-u>تراجع</button>';e.after(w);w.querySelector('[data-p]').onclick=b=>{const o=e.classList.toggle('pen');b.target.textContent=o?'أوقف القلم':'القلم الأحمر'};w.querySelector('[data-u]').onclick=()=>{if(m.length){m.pop();P.ch=true;draw()}}}

// Quran: the same recitation (al-Minshawi, murattal), word timings and mushaf pages as in محمد وحبيبة
let QA=null;const QK={};
const quran=n=>{const s=AMMA.find(x=>x.n===n),pg=[...new Set(s.a.map(a=>a[0]))];return`<h2>اقرأ واستمع</h2><p class="mut">بصوت محمد صديق المنشاوي. اضغط على أي آية لتسمعها.</p><div class="rowx"><button class="btn g" id="qp">استمع</button><button class="btn s g" id="qr" aria-pressed="false">كرّر الآية</button></div><p class="err" id="qe" role="status"></p><div class="rule qt"><p class="qb">${BASMALA}</p>${s.a.map(([,t],i)=>`<span class="ay" data-a="${i+1}">${t.split(/ (?=\S*\p{Lo})/u).map(w=>`<mark>${w}</mark>`).join(' ')} <b>﴿${ar(i+1)}﴾</b></span>`).join(' ')}</div><details id="qm"><summary>اقرأ من صفحة المصحف<small>${cnt(pg.length,'صفحة واحدة','صفحتان','صفحات','صفحة')}</small></summary><div data-p="${pg.join()}"></div></details>`};
function wireQuran(n){const url='https://download.quranicaudio.com/qdc/siddiq_minshawi/murattal/'+n+'.mp3',A=QA=new Audio();A.preload='none';A.src=url;let tr=null,rep=0,hot=null,want=0;const er=t=>{if(QA===A)$('#qe').textContent=t||''},ays=$$('.ay'),b=$('#qp');
 const load=()=>QK[n]?Promise.resolve(QK[n]):fetch('https://api.quran.com/api/v4/chapter_recitations/9/'+n+'?segments=true').then(r=>r.json()).then(j=>{const f=j.audio_file;if(f.chapter_id!==n||f.audio_url!==url||f.timestamps.length!==ays.length)throw 0;return QK[n]=f.timestamps});
 const mark=e=>{if(e===hot)return;if(hot)hot.classList.remove('cur');hot=e;if(e){e.classList.add('cur');const q=e.getBoundingClientRect();if(q.top<80||q.bottom>innerHeight-40)e.scrollIntoView({block:'center',behavior:'smooth'})}};
 A.ontimeupdate=()=>{if(!tr||QA!==A)return;const t=A.currentTime*1000;if(rep){const v=tr[rep-1];if(t>=v.timestamp_to-40){A.currentTime=v.timestamp_from/1000;return}}
  const i=tr.findIndex(v=>t>=v.timestamp_from&&t<v.timestamp_to);if(i<0)return mark(null);const w=ays[i].querySelectorAll('mark'),sg=(tr[i].segments||[]).filter(x=>x.length>2),fit=sg.length&&Math.max(...sg.map(x=>x[0]))===w.length,c=fit&&sg.find(x=>t>=x[1]&&t<x[2]);mark(fit?(c?w[c[0]-1]:hot):ays[i])};
 A.onplay=()=>{b.textContent='أوقف'};A.onpause=()=>{b.textContent='استمع'};A.onended=()=>mark(null);A.onerror=()=>er('تعذّر تشغيل السورة. تأكد من الإنترنت وحاول مرة ثانية.');
 const play=i=>{er();if(A.error)A.load();const p=A.play();p.catch(()=>{});load().then(x=>{tr=x;if(i){want=i;A.currentTime=x[i-1].timestamp_from/1000;if($('#qr').getAttribute('aria-pressed')==='true')rep=i}}).catch(()=>er('الصوت يعمل، لكن تعذّر تحميل توقيت الكلمات.'))};
 b.onclick=()=>A.paused?play():A.pause();ays.forEach(e=>e.onclick=()=>play(+e.dataset.a));
 $('#qr').onclick=e=>{const o=e.target.getAttribute('aria-pressed')!=='true';e.target.setAttribute('aria-pressed',o);rep=0;if(o&&tr){const i=tr.findIndex(v=>A.currentTime*1000>=v.timestamp_from&&A.currentTime*1000<v.timestamp_to);rep=i<0?1:i+1}};
 $('#qm').ontoggle=()=>{const d=$('#qm [data-p]');if(d&&!d.innerHTML)d.innerHTML=d.dataset.p.split(',').map(p=>`<img src="https://cdn.quran.ws/svg/pages/v1.1.1/hafs-kfqc/${p.padStart(3,'0')}.svg" alt="صفحة المصحف ${ar(p)}" style="width:100%;display:block;background:#fff"><p class="mut" style="text-align:center">${ar(p)}</p>`).join('')}}

// ---- teacher
const stu=id=>S.students.find(x=>x.id===id)||{name:''},link=s=>SITE+'#s='+s.code;
function teachNav(c){const n=S.subs.filter(b=>b.st==='new').length;navTo([['work','check',n?`للتصحيح ${ar(n)}`:'للتصحيح'],['stu','kids','الطلاب'],['les','book','الدروس'],['look','look','الشكل'],['me','me','حسابي']],c);}
function teacher(){head();
 teachNav(TAB);if(TAB==='look')return look();
 const row=b=>`<a class="ls card" href="#/sub/${b.id}" style="border:0"><span>${esc(stu(b.s).name)}: ${esc(les(b.l).t)}<br><small class="mut">${day(b.at)}</small></span>${tag(b.st)}</a>`;
 if(TAB==='work'){const w=S.subs.filter(b=>b.st==='new'),o=S.subs.filter(b=>b.st!=='new').slice(0,30);app.innerHTML=`<h1>للتصحيح</h1>${w.length?w.map(row).join(''):`<div class="card"><p>${S.students.length?'لا يوجد عمل جديد.':'ابدأ بإضافة طالبك الأول، ثم أرسل له رابطه بالإيميل.'}</p>${S.students.length?'':'<button class="btn" id="fs">أضف طالبًا</button>'}</div>`}${o.length?`<h2>صُحّح</h2>${o.map(row).join('')}`:''}`;if($('#fs'))$('#fs').onclick=()=>stuForm()}
 if(TAB==='stu'){app.innerHTML=`<div class="rowx"><h1 class="g">الطلاب</h1><button class="btn m" id="ad">أضف طالبًا</button></div>${S.students.map(s=>`<a class="ls card" href="#/st/${s.id}" style="border:0"><span>${esc(s.name)}<br><small class="mut">${s.seen?'آخر دخول: '+day(s.seen):'لم يدخل بعد'}</small></span><span class="tag">${cnt(S.hw.filter(h=>h.s===s.id&&!h.done).length,'واجب واحد','واجبان','واجبات','واجبًا')}</span></a>`).join('')||'<div class="card"><p>لا يوجد طلاب بعد.</p></div>'}`;$('#ad').onclick=()=>stuForm()}
 if(TAB==='les'){app.innerHTML=`<div class="rowx"><h1 class="g">الدروس</h1><button class="btn m" id="nl">درس جديد</button></div><p class="mut">افتح أي قسم ثم أي درس لتعدّله أو تسجّل صوتك أو تعطيه واجبًا.</p>${secGrid()}`;$('#nl').onclick=()=>edit(null)}
 if(TAB==='me'){app.innerHTML=`<h1>حسابي</h1><div class="card"><h3>${esc(S.me.name)}</h3><p dir="ltr" style="text-align:right">${esc(S.me.email)}</p></div><form class="card" id="pf"><h3>تغيير كلمة السر</h3><label for="o">الحالية</label><input id="o" type="password" dir="ltr" autocomplete="current-password" required><label for="w">الجديدة</label><input id="w" type="password" dir="ltr" autocomplete="new-password" required><p class="err"></p><button class="btn w">احفظ</button></form><button class="btn s w" id="lo">خروج</button>${foot}`;$('#lo').onclick=out;
  $('#pf').onsubmit=e=>{e.preventDefault();busy($('#pf .btn'),async()=>{try{await act('pass',{old:$('#o').value,new:$('#w').value})}catch(x){if(x.message==='wrong'){$('#pf .err').textContent='كلمة السر الحالية غير صحيحة.';return}throw x}toast('تغيّرت كلمة السر');e.target.reset()},$('#pf .err'))}}}
function stuForm(s){modal(`<form id="sf"><h3>${s?'تعديل الطالب':'طالب جديد'}</h3><label for="n">الاسم</label><input id="n" value="${esc(s&&s.name)}" required><label for="m">الإيميل</label><input id="m" type="email" dir="ltr" value="${esc(s&&s.email)}"><p class="err"></p><button class="btn w">احفظ</button></form>`);
 $('#sf').onsubmit=e=>{e.preventDefault();busy($('#sf .btn'),async()=>{const id=await act('student',{id:s?s.id:null,name:$('#n').value,email:$('#m').value});dlg.close();await refresh();go('#/st/'+id)},$('#sf .err'))}}
const TAGS=['النقاط','وصل الحروف','شكل الحرف','حروف متشابهة الصوت','الحركات','السكون','المد','التنوين','الشدة','ال التعريف','التاء المربوطة','الهمزة','ترك فراغ بين الكلمات','نقص حرف','زيادة حرف','ترتيب الجملة'];
function student(id){const s=S.students.find(x=>x.id===id);if(!s){TAB='stu';return teacher()}head('#/stu');teachNav('stu');TAB='stu';const w=S.subs.filter(b=>b.s===id),hw=S.hw.filter(h=>h.s===id&&!h.done),c={};w.forEach(b=>b.tags.forEach(t=>c[t]=(c[t]||0)+1));const top=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,6);
 app.innerHTML=`<div class="rowx"><span class="boy sm"><button id="sp" aria-label="غيّر صورة الطالب">${face(s.pic)}</button></span><h1 class="g">${esc(s.name)}</h1>${s.pic?'<button class="btn s m" id="sq">احذف الصورة</button>':''}<button class="btn s m" id="es">تعديل</button></div>
 <div class="card"><h3>رابط الدخول الخاص به</h3><p class="mut">من يملك هذا الرابط يدخل باسم الطالب.</p><p dir="ltr" style="overflow-wrap:anywhere">${esc(link(s))}</p><div class="rowx"><a class="btn g" id="ml" href="${mail(s.email,'رابطك في تطبيق سمير',`السلام عليكم ${s.name}،\n\nهذا رابطك الخاص في تطبيق سمير لتعلّم القراءة والإملاء والتعبير:\n\n${link(s)}\n\nافتح الرابط، واقرأ الدرس، واكتب على دفترك، ثم صوّر الصفحة وأرسلها من التطبيق.\n\n${S.me.name}`)}">أرسله بالإيميل</a><button class="btn s g" id="cp">انسخ الرابط</button></div></div>
 <div class="rowx"><h2 class="g">الواجب الحالي</h2><button class="btn m" id="gv">أضف واجبًا</button></div>${hw.map(h=>`<div class="card rowx"><div class="g"><h3>${esc(les(h.l).t)}</h3>${h.note?`<p>${esc(h.note)}</p>`:''}${h.due?`<p class="mut">${day(h.due)}</p>`:''}</div><button class="btn r m" data-hd="${h.id}">احذف</button></div>`).join('')||'<div class="card"><p>لا يوجد واجب.</p></div>'}
 ${top.length?`<h2>أكثر أخطائه</h2><div class="card">${top.map(([t,n])=>`<div class="d"><span class="g" style="font-size:19px">${esc(t)}</span><span>${cnt(n,'مرة واحدة','مرتان','مرات','مرة')}</span></div>`).join('')}</div>`:''}
 <h2>أعماله</h2>${w.map(b=>`<a class="ls card" href="#/sub/${b.id}" style="border:0"><span>${esc(les(b.l).t)}<br><small class="mut">${day(b.at)}</small></span>${tag(b.st)}</a>`).join('')||'<div class="card"><p>لم يرسل شيئًا بعد.</p></div>'}
 <p class="rowx" style="margin-top:26px"><button class="btn s m" id="nc">رابط جديد</button><button class="btn r m" id="dl">احذف الطالب</button></p>`;
 $('#sp').onclick=()=>pickPic(async d=>{await setPic(id,d);s.pic=d;student(id)},[400,400,1]);if($('#sq'))$('#sq').onclick=e=>busy(e.target,async()=>{await setPic(id,null);s.pic=null;student(id)});$('#es').onclick=()=>stuForm(s);$('#gv').onclick=()=>assign(id);$('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(link(s));toast('نُسخ الرابط')}catch(e){toast('انسخ الرابط باليد من الشاشة')}};
 $$('[data-hd]').forEach(b=>b.onclick=()=>busy(b,async()=>{await act('hw_del',{id:b.dataset.hd});await refresh()}));
 $('#nc').onclick=()=>ask('سيتوقف الرابط القديم، وعليك أن ترسل له الجديد.','اعمل رابطًا جديدًا',async()=>{await act('student_code',{id});await refresh()});
 $('#dl').onclick=()=>ask(`سيُحذف ${s.name} وكل أعماله نهائيًا.`,'احذف',async()=>{await act('student_del',{id});await refresh()})}
function assign(sid,lid){if(!S.students.length){TAB='stu';toast('أضف طالبًا أولًا');return go('#/')}
 modal(`<form id="hf"><h3>واجب جديد</h3><label for="hs">الطالب</label><select id="hs">${S.students.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.name)}</option>`).join('')}</select><label for="hl">الدرس</label><select id="hl">${sections().map(({id:u,t:n})=>`<optgroup label="${esc(n)}">${lessons().filter(x=>x.u===u).map(x=>`<option value="${x.id}" ${x.id===lid?'selected':''}>${esc(x.t)}</option>`).join('')}</optgroup>`).join('')}</select><label for="hn">ملاحظة للطالب</label><textarea id="hn" maxlength="1000"></textarea><label for="hd2">موعد التسليم، إن أردت</label><input id="hd2" type="date"><p class="err"></p><button class="btn w">أعطه الواجب</button></form>`);
 $('#hf').onsubmit=e=>{e.preventDefault();busy($('#hf .btn'),async()=>{const s=stu($('#hs').value),l=les($('#hl').value),n=$('#hn').value.trim(),d=$('#hd2').value;await act('hw',{s:s.id,l:l.id,note:n,due:d});await refresh();
  modal(`<h3>صار الواجب عند ${esc(s.name)}</h3><p>يظهر له عندما يفتح التطبيق.</p><a class="btn w" href="${mail(s.email,'واجب جديد: '+l.t,`السلام عليكم ${s.name}،\n\nواجبك الجديد: ${l.t}${n?'\n'+n:''}${d?'\nموعد التسليم: '+day(d):''}\n\n${link(s)}\n\n${S.me.name}`)}">أخبره بالإيميل</a>`)},$('#hf .err'))}}
function review(id){const b=S.subs.find(x=>x.id===id);if(!b){TAB='work';return teacher()}const s=stu(b.s),l=les(b.l);head('#/work');teachNav('work');const pen={},pick=new Set(b.tags);let voice;
 app.innerHTML=`<h1>${esc(s.name)}: ${esc(l.t)}</h1><div class="rowx"><span class="mut g">${day(b.at)}</span>${tag(b.st)}</div>${b.msg?`<div class="card" style="white-space:pre-wrap">${esc(b.msg)}</div>`:''}<div id="fl"></div>
 <details><summary>المطلوب في الدرس</summary><div style="padding:0 16px 12px;font:20px/2 Naskh">${[l.u==='u1'&&l.f&&'النسخ: '+l.f.join(' '),l.c&&'النسخ: '+l.c.join('، '),l.d&&'الإملاء: '+l.d.map(x=>two(x)[0]).join('، '),l.q&&l.q.join(' '),l.w&&l.w.join(' '),l.s&&'تلاوة السورة'].filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('')}<a href="#/l/${esc(l.id)}">افتح الدرس</a></div></details>
 <h2>أين أخطأ؟</h2><div class="chips" id="tg">${TAGS.map(t=>`<button aria-pressed="${pick.has(t)}">${t}</button>`).join('')}</div>
 <label for="fb">ملاحظتك للطالب</label><textarea id="fb" maxlength="3000">${esc(b.fb)}</textarea><div id="vb"></div><p class="err"></p><div class="rowx"><button class="btn g" data-r="ok">ممتاز</button><button class="btn r g" data-r="redo">أعد الكتابة</button></div><p style="margin-top:26px"><button class="btn s m" id="dl">احذف هذا العمل</button></p>`;
 files(b,$('#fl'),pen);$$('#tg button').forEach(x=>x.onclick=()=>{const t=x.textContent,o=!pick.has(t);o?pick.add(t):pick.delete(t);x.setAttribute('aria-pressed',o)});
 const vb=()=>{$('#vb').innerHTML=`<p><button class="btn s m" id="vr">${voice||b.files.some(f=>f.k==='fb')?'سجّل ملاحظة جديدة':'سجّل ملاحظة بصوتك'}</button></p>${voice?`<audio controls src="${voice}"></audio>`:''}`;$('#vr').onclick=e=>startRec(e.target,d=>{voice=d;vb()})};vb();
 $$('[data-r]').forEach(x=>x.onclick=()=>busy(x,async()=>{const st=x.dataset.r,p={id,st,fb:$('#fb').value,tags:[...pick],marks:Object.entries(pen).filter(([,v])=>v.ch).map(([k,v])=>({id:k,m:v.m}))};if(voice)p.voice=voice;await act('review',p);TAB='work';history.replaceState(null,'','#/');await refresh();
  modal(`<h3>حُفظ التصحيح</h3><p>يراه ${esc(s.name)} في صفحة الدرس.</p><a class="btn w" href="${mail(s.email,'وصل تصحيح: '+l.t,`السلام عليكم ${s.name}،\n\nصححت لك «${l.t}». النتيجة: ${ST[st]}.\n\nافتح التطبيق لترى التصحيح:\n\n${link(s)}\n\n${S.me.name}`)}">أخبره بالإيميل</a>`)},$('#app .err')));
 $('#dl').onclick=()=>ask('سيُحذف هذا العمل نهائيًا.','احذف',async()=>{await act('sub_del',{id});history.replaceState(null,'','#/');await refresh()})}
function edit(l){const n=!l;l=l||{id:'x'+Date.now().toString(36),u:'u9',t:'',own:1};const j=a=>esc((a||[]).join('\n'));
 modal(`<form id="ef"><h3>${n?'درس جديد':'تعديل الدرس'}</h3><label for="t">العنوان</label><input id="t" value="${esc(l.t)}" required><label for="u">القسم</label><select id="u">${sections(true).filter(x=>x.id!=='q').map(({id:u,t:x})=>`<option value="${u}" ${u===l.u?'selected':''}>${esc(x)}</option>`).join('')}</select><label for="r">القاعدة</label><textarea id="r">${esc(l.r)}</textarea><label for="c">للنسخ، كل كلمة أو جملة على سطر</label><textarea id="c">${j(l.c)}</textarea><label for="d">للإملاء، كل كلمة أو جملة على سطر</label><textarea id="d">${j(l.d)}</textarea><p class="mut">إذا كان النطق غير الكتابة: المكتوب|المقروء</p><label for="x">نص للقراءة</label><textarea id="x">${esc(l.x)}</textarea><label for="q">أسئلة النص، كل سؤال على سطر</label><textarea id="q">${j(l.q)}</textarea><label for="w">للتعبير، كل طلب على سطر</label><textarea id="w">${j(l.w)}</textarea><p class="err"></p><button class="btn w">احفظ</button>${n?'':`<div class="rowx" style="margin-top:10px"><button type="button" class="btn s m g" id="hd">${l.off?'أظهر الدرس':'أخفِ الدرس'}</button>${l.own||l.mod?`<button type="button" class="btn r m g" id="rs">${l.own?'احذف الدرس':'أرجع الأصل'}</button>`:''}</div>`}</form>`);
 const ln=i=>$('#ef #'+i).value.split('\n').map(x=>x.trim()).filter(Boolean),data=off=>({t:$('#ef #t').value.trim(),u:$('#ef #u').value,r:$('#ef #r').value.trim(),c:ln('c'),d:ln('d'),x:$('#ef #x').value.trim(),q:ln('q'),w:ln('w'),off:!!off});
 const save=(b,off)=>busy(b,async()=>{await act('lesson',{id:l.id,data:data(off)});dlg.close();await refresh();if(n)go('#/l/'+l.id)},$('#ef .err'));
 $('#ef').onsubmit=e=>{e.preventDefault();save($('#ef .btn'),l.off)};if(n)return;$('#hd').onclick=e=>save(e.target,!l.off);if($('#rs'))$('#rs').onclick=()=>ask(l.own?'سيُحذف هذا الدرس نهائيًا.':'سترجع نسخة الدرس الأصلية وتذهب تعديلاتك.',l.own?'احذف':'أرجع الأصل',async()=>{await act('lesson_del',{id:l.id});TAB='les';history.replaceState(null,'',l.own?'#/':location.hash);await refresh()})}

const SW='serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!LOCAL;if(SW)navigator.serviceWorker.register('sw.js').catch(()=>{});
document.addEventListener('visibilitychange',poll);
if(ME){S=LS.get('cache');if(S&&!/^#s(etup)?=/.test(location.hash)){route();if(/^(#\/)?$/.test(location.hash))refresh()}else route()}else route();
if(!ME)rpc('sm_pub').then(p=>{const a=JSON.stringify(PUB||{});PUB=p||{};LS.set('pub',PUB);if(!ME&&a!==JSON.stringify(PUB)&&/^(#\/)?$/.test(location.hash)&&!$('#c')?.value)route()}).catch(()=>{});
