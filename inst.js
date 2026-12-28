'use strict';
// ---- one install button that knows the device: it opens the browser's own install window where there is one, and shows the exact steps where there is none
let DEF=null;const FROM=location.search;if(/[?&]install/.test(FROM)){history.replaceState(null,'',location.pathname+location.hash);addEventListener('load',()=>setTimeout(()=>{if(!alone()&&!dlg.open)DEF?modal('<h3>ثَبِّتِ التَّطْبِيقَ</h3><div id="insn"><button class="btn w ins2">ثَبِّتِ الْآنَ</button></div>'):install()},1500))}const UA=navigator.userAgent,TOUCH=navigator.maxTouchPoints>1;
const DEV=/iPhone|iPod/.test(UA)?'iphone':/iPad/.test(UA)||/Macintosh/.test(UA)&&TOUCH?'ipad':/Android/.test(UA)?'android':/Macintosh/.test(UA)?'mac':/Windows/.test(UA)?'windows':'pc';
const APPLE=DEV==='iphone'||DEV==='ipad',FF=/Firefox/.test(UA),SAF=/Safari/.test(UA)&&!/Chrome|Chromium|CriOS|Edg|FxiOS|Android/.test(UA);
const DEVN={iphone:'عَلَى الْآيْفُونِ',ipad:'عَلَى الْآيْبَادِ',android:'عَلَى الْهَاتِفِ',mac:'عَلَى الْمَاكِ',windows:'عَلَى وِينْدُوز',pc:'عَلَى الْكُومْبِيُوتَرِ'};
const alone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||matchMedia('(display-mode: window-controls-overlay)').matches;
const insBtn=()=>alone()||LS_('inst')&&!DEF&&!APPLE?'':`<button class="btn ins">${ii(/iphone|android/.test(DEV)?'phone':DEV==='ipad'?'tab':'pc')}<span>ثَبِّتِ التَّطْبِيقَ ${DEVN[DEV]}</span></button>`;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();DEF=e;const w=document.getElementById('insn');if(w){w.innerHTML='<button class="btn w ins2">ثَبِّتِ الْآنَ</button>'}try{localStorage.removeItem('samir_inst')}catch(x){}if(typeof S!=='undefined'&&!$('.ins')&&!dlg.open&&/^(#\/)?$/.test(location.hash))route()});
addEventListener('appinstalled',()=>{DEF=null;LS.set('inst',1);$$('.ins').forEach(b=>b.remove());toast('تَمَّ التَّثْبِيتُ')});
// Safari keeps an installed app's memory apart from the browser's, so the icon is made from the student's own link and opens straight into his page
function carry(){if(!ME||T()||PV)return'';const l=document.querySelector('link[rel=manifest]');if(l)l.remove();history.replaceState(null,'',location.pathname+'#s='+ME.v);return`<p class="mut">إِذَا طَلَبَ التَّطْبِيقُ رَمْزًا فَاكْتُبْ: <b dir="ltr">${esc(ME.v)}</b></p>`}
const SHARE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg>';
async function install(){if(DEF){const d=DEF;if(dlg.open)dlg.close();DEF=null;d.prompt();const c=await d.userChoice.catch(()=>({}));if(c.outcome!=='accepted')DEF=null;return}
 let st,x='';if(APPLE){st=[...(SAF?[]:['اِفْتَحْ هٰذِهِ الصَّفْحَةَ فِي مُتَصَفِّحِ Safari']),`اِضْغَطْ عَلَى زِرِّ الْمُشَارَكَةِ <i class="ii">${SHARE}</i>`,'اِخْتَرْ «إضافة إلى الشاشة الرئيسية»','اِضْغَطْ «إضافة»'];x=carry()}
 else if(DEV==='mac'&&SAF){st=['مِنْ أَعْلَى الشَّاشَةِ افْتَحْ قَائِمَةَ «ملف» (File)','اِخْتَرْ «إضافة إلى Dock» (Add to Dock)','اِضْغَطْ «إضافة» (Add)'];x=carry()}
 else if(FF&&DEV!=='android')st=['هٰذَا الْمُتَصَفِّحُ قَدْ لَا يُثَبِّتُ التَّطْبِيقَاتِ. اِفْتَحِ الْمَوْقِعَ فِي Chrome أَوْ Edge','اِضْغَطْ زِرَّ التَّثْبِيتِ مَرَّةً ثَانِيَةً'];
 else if(DEV==='android')st=['اِضْغَطْ عَلَى النِّقَاطِ الثَّلَاثِ ⋮ فِي أَعْلَى الْمُتَصَفِّحِ','اِخْتَرْ «تثبيت التطبيق» أَوْ «إضافة إلى الشاشة الرئيسية»','اِضْغَطْ «تثبيت»'];
 else st=['اُنْظُرْ إِلَى آخِرِ شَرِيطِ الْعُنْوَانِ فِي أَعْلَى الْمُتَصَفِّحِ','اِضْغَطْ عَلَى رَمْزِ التَّثْبِيتِ (شَاشَةٌ فِيهَا سَهْمٌ)','اِضْغَطْ «تثبيت» (Install). وَإِذَا لَمْ تَجِدِ الرَّمْزَ فَالتَّطْبِيقُ مُثَبَّتٌ عَلَى جِهَازِكَ'];
 const CH=DEV==='android'&&!/[?&]install/.test(FROM);
 modal(`<h3>ثَبِّتِ التَّطْبِيقَ ${DEVN[DEV]}</h3><div id="insn">${CH?`<a class="btn w" href="intent://${location.host}/?install=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(location.origin+'/')};end">اِفْتَحْ فِي Chrome لِلتَّثْبِيتِ</a>${ME&&!T()&&!PV?`<p class="mut">إِذَا طَلَبَ رَمْزًا فَاكْتُبْ: <b dir="ltr">${esc(ME.v)}</b></p>`:''}<p class="mut">أَوْ مِنَ الْمُتَصَفِّحِ نَفْسِهِ:</p>`:''}</div><ol class="st">${st.map(s=>`<li>${s}</li>`).join('')}</ol>${x}`)}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.ins,.ins2'))install()});
