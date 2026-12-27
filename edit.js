'use strict';
// ---- the teacher walks through the student's own pages and changes any text or picture where it stands
let PV=null,ED=true;const RT=()=>!!ME&&ME.k==='t',root=()=>S&&S._t||S;
function view(r){const s=r.students[0];return{...r,_t:r,me:{name:s?s.name:'سَمِيرٌ',pic:s&&s.pic},teacher:r.me,hw:s?r.hw.filter(h=>h.s===s.id):[],subs:s?r.subs.filter(b=>b.s===s.id):[]}}
function openPV(h){PV=1;ED=true;S=view(root());pvBar();location.hash===(h||'#/')?route():location.hash=h||'#/'}
function closePV(){PV=null;S=root();$('#pv').hidden=true;document.body.classList.remove('ed','pvon');TAB='look';location.hash==='#/look'?route():location.hash='#/look'}
function pvBar(){const b=$('#pv');b.hidden=false;document.body.classList.add('pvon');document.body.classList.toggle('ed',ED);b.innerHTML=`<span>${ED?'اِضْغَطْ عَلَى أَيِّ نَصٍّ أَوْ صُورَةٍ لِتُعَدِّلَهَا':'تَصَفُّحٌ عَادِيٌّ، كَمَا يَرَى الطَّالِبُ'}</span><button class="btn m" id="pe">${ED?ii('eye')+'تَصَفَّحْ':ii('pen')+'عَدِّلْ'}</button><button class="btn s m" id="px">${ii('back')}لَوْحَتِي</button>`;$('#pe').onclick=()=>{ED=!ED;pvBar()};$('#px').onclick=closePV}
const redo=()=>{const y=scrollY;route();scrollTo(0,y)};
document.addEventListener('click',e=>{if(!PV||!ED)return;const t=e.target;if(!t.closest||t.closest('#pv,dialog,select,#toast,audio,textarea,input')||t.closest('#pc'))return;e.preventDefault();e.stopPropagation();
 if(t.closest('.qt'))return toast('نَصُّ الْقُرْءَانِ لَا يُعَدَّلُ');
 const le=t.closest('[data-le]');if(le)return lesEdit(le.dataset.lid||(location.hash.match(/^#\/l\/([\w-]+)/)||[])[1],le.dataset.le);
 const sd=t.closest('[data-sid]');if(sd)return secForm(sec(sd.dataset.sid),redo);
 const im=t.closest('[data-img]');if(im)return pickPic(async d=>{await putImg(im.dataset.img,d);redo()},[600,400,0]);
 const box=t.closest('button,a,h1,h2,h3,p,label,th,summary,small,b,span,div')||t,w=document.createTreeWalker(box,4);let n;while(n=w.nextNode())if(/[\u0621-\u064a]/.test(n.data))return textEdit(n)},true);
const plain=h=>{const d=document.createElement('i');d.innerHTML=h;return d.textContent};
function textEdit(n){const cur=n.data.trim(),orig=n.__o||cur,key=Object.keys(TX).find(k=>plain(tx(k))===cur),val=key?(site().tx||{})[key]||TX[key][1]:cur;
 modal(`<form id="te"><h3>تَعْدِيلُ النَّصِّ</h3><label for="tv">النَّصُّ</label><textarea id="tv" maxlength="600">${esc(val)}</textarea>${key&&/\{الاسم\}/.test(TX[key][1])?'<p class="mut">{الاسم} يَتَحَوَّلُ إِلَى اسْمِ الطَّالِبِ.</p>':''}<p class="err"></p><button class="btn w">اِحْفَظْ</button><button type="button" class="btn s w" id="to" style="margin-top:8px">أَرْجِعِ النَّصَّ الْأَصْلِيَّ</button></form>`);
 const put=(b,v)=>busy(b,async()=>{await saveSite(s=>{if(key){s.tx=s.tx||{};if(v&&v!==TX[key][1])s.tx[key]=v;else delete s.tx[key]}else{s.rep=s.rep||{};if(v&&v!==orig)s.rep[orig]=v;else delete s.rep[orig]}});dlg.close();redo()},$('#te .err'));
 $('#te').onsubmit=e=>{e.preventDefault();put($('#te .btn'),$('#tv').value.trim())};$('#to').onclick=e=>put(e.target,'')}
const lesData=l=>({t:l.t,u:l.u,r:l.r||'',c:[...l.c||[]],d:[...l.d||[]],x:l.x||'',q:[...l.q||[]],w:[...l.w||[]],off:!!l.off});
function lesEdit(id,le){const l=les(id);if(l.s)return toast('أَسْمَاءُ السُّوَرِ لَا تُعَدَّلُ');const D=lesData(l),[f,i]=le.split(':'),arr=i!=null,A=f==='r'?D.r.split('\n'):D[f],val=arr?A[+i]:D[f];
 modal(`<form id="te"><h3>${esc(l.t)}</h3><label for="tv">النَّصُّ</label><textarea id="tv">${esc(val)}</textarea>${f==='d'?'<p class="mut">إِذَا كَانَ النُّطْقُ غَيْرَ الْكِتَابَةِ: الْمَكْتُوبُ|الْمَقْرُوءُ</p>':''}<p class="err"></p><button class="btn w">اِحْفَظْ</button>${arr?'<div class="rowx" style="margin-top:8px"><button type="button" class="btn s m g" id="ta">أَضِفْ سَطْرًا بَعْدَهُ</button><button type="button" class="btn r m g" id="tx">اِحْذِفِ السَّطْرَ</button></div>':''}<button type="button" class="btn s w" id="tl" style="margin-top:8px">عَدِّلْ كُلَّ الدَّرْسِ</button></form>`);
 const put=(b,fn)=>busy(b,async()=>{fn();if(f==='r')D.r=A.join('\n');if(!D.t)throw new Error('name');await act('lesson',{id,data:D});S.lessons[id]=D;LS.set('cache',root());dlg.close();redo()},$('#te .err')),v=()=>$('#tv').value.trim();
 $('#te').onsubmit=e=>{e.preventDefault();put($('#te .btn'),()=>{if(arr)v()?A[+i]=v():A.splice(+i,1);else D[f]=v()})};if(arr){$('#ta').onclick=e=>put(e.target,()=>{A[+i]=v()||A[+i];A.splice(+i+1,0,'سَطْرٌ جَدِيدٌ')});$('#tx').onclick=e=>put(e.target,()=>A.splice(+i,1))}$('#tl').onclick=()=>edit(l)}
// other small texts the teacher has changed are swapped as they appear
function swap(r){const m=site().rep;if(!m||T()||!r)return;const w=document.createTreeWalker(r,4);let n;while(n=w.nextNode()){const t=n.data.trim();if(t&&m[t]&&!(n.parentElement&&n.parentElement.closest('.qt,textarea,[data-le],script,style'))){n.__o=t;n.data=n.data.replace(t,m[t])}}}
const watch=()=>new MutationObserver(l=>{if(site().rep)for(const x of l)for(const n of x.addedNodes)n.nodeType===1?swap(n):n.nodeType===3&&n.parentElement&&swap(n.parentElement)}).observe(document.body,{childList:true,subtree:true});
