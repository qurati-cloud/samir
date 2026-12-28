'use strict';
// ---- the teacher's sound desk: opens after every recording. Everything runs on his own device
const AR=48000,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;let ACX=null;
const acx=()=>ACX||(ACX=new(window.AudioContext||window.webkitAudioContext)());
const rest=()=>new Promise(r=>setTimeout(r));
async function pcmOf(url){const s=atob(url.slice(url.indexOf(',')+1)),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
 const c=new OAC(1,1,AR),a=await new Promise((ok,no)=>{const p=c.decodeAudioData(b.buffer,ok,no);if(p&&p.catch)p.catch(no)}),o=new Float32Array(a.length);
 for(let k=0;k<a.numberOfChannels;k++){const d=a.getChannelData(k);for(let i=0;i<o.length;i++)o[i]+=d[i]/a.numberOfChannels}return o}
// noise reduction: the quietest moments show what the room sounds like, and that is taken out of every frame
const FN=1024,FH=256,FW=Float32Array.from({length:FN},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/FN)),FC=new Float32Array(FN/2),FS=new Float32Array(FN/2),FR=new Uint16Array(FN);
for(let i=0;i<FN/2;i++){FC[i]=Math.cos(2*Math.PI*i/FN);FS[i]=Math.sin(2*Math.PI*i/FN)}for(let i=0;i<FN;i++){let r=0;for(let b=0;b<10;b++)r|=(i>>b&1)<<(9-b);FR[i]=r}
function fft(a,b,inv){for(let i=0;i<FN;i++){const j=FR[i];if(j>i){let t=a[i];a[i]=a[j];a[j]=t;t=b[i];b[i]=b[j];b[j]=t}}
 for(let n=2;n<=FN;n<<=1){const h=n>>1,st=FN/n;for(let i=0;i<FN;i+=n)for(let k=0;k<h;k++){const c=FC[k*st],s=inv?FS[k*st]:-FS[k*st],p=i+k,q=p+h,x=a[q]*c-b[q]*s,y=a[q]*s+b[q]*c;a[q]=a[p]-x;b[q]=b[p]-y;a[p]+=x;b[p]+=y}}}
async function denoise(x,lv){if(!lv||x.length<FN*4)return x;const over=[0,1.2,1.8,2.6][lv],fl=[0,.35,.18,.07][lv],pad=FN,L=x.length+pad*2,F=Math.floor((L-FN)/FH),at=i=>i<pad||i>=pad+x.length?0:x[i-pad];
 const en=[];for(let f=4;f<F-4;f++){let e=0;for(let i=0;i<FN;i+=2){const v=at(f*FH+i);e+=v*v}if(e>1e-9)en.push([e,f])}if(en.length<8)return x;en.sort((a,b)=>a[0]-b[0]);
 const q=en.slice(0,Math.max(6,Math.min(300,Math.ceil(en.length*.12)))),N=new Float64Array(FN/2+1),re=new Float32Array(FN),im=new Float32Array(FN);
 for(const[,f]of q){for(let i=0;i<FN;i++){re[i]=at(f*FH+i)*FW[i];im[i]=0}fft(re,im);for(let k=0;k<=FN/2;k++)N[k]+=(re[k]*re[k]+im[k]*im[k])/q.length}
 const out=new Float32Array(L),pr=new Float32Array(FN/2+1).fill(1),g=new Float32Array(FN/2+1);
 for(let f=0;f<F;f++){if(f%1500===1499)await rest();for(let i=0;i<FN;i++){re[i]=at(f*FH+i)*FW[i];im[i]=0}fft(re,im);
  for(let k=0;k<=FN/2;k++){const post=(re[k]*re[k]+im[k]*im[k])/(N[k]*over+1e-12),xi=.94*pr[k]+.06*Math.max(post-1,0);g[k]=Math.max(fl,xi/(1+xi));pr[k]=Math.min(1e4,g[k]*g[k]*post)}
  for(let k=0;k<=FN/2;k++){const v=(g[Math.max(0,k-1)]+2*g[k]+g[Math.min(FN/2,k+1)])/4;re[k]*=v;im[k]*=v;if(k&&k<FN/2){re[FN-k]*=v;im[FN-k]*=v}}
  fft(re,im,1);for(let i=0;i<FN;i++)out[f*FH+i]+=re[i]*FW[i]/FN/1.5}
 return out.slice(pad,pad+x.length)}
// clearer voice, room echo, then one level for all recordings
async function shape(x,o){let y=x;if(o.en||o.rv){const tail=o.rv?Math.round(AR*(.25+o.rv*.13)):0,c=new OAC(1,x.length+tail,AR),b=c.createBuffer(1,x.length,AR);b.getChannelData(0).set(x);const s=c.createBufferSource();s.buffer=b;let n=s;
  const to=m=>{n.connect(m);n=m},bq=(t,f,g,q)=>{const m=c.createBiquadFilter();m.type=t;m.frequency.value=f;if(g!=null)m.gain.value=g;if(q)m.Q.value=q;to(m)};
  if(o.en){bq('highpass',85,null,.7);bq('peaking',280,-2.5,1);bq('peaking',3200,3.5,.9);bq('highshelf',8000,2.5);const k=c.createDynamicsCompressor();k.threshold.value=-26;k.knee.value=12;k.ratio.value=3;k.attack.value=.005;k.release.value=.18;to(k)}
  n.connect(c.destination);
  if(o.rv){const T=.35+o.rv*.17,ir=c.createBuffer(1,Math.round(T*AR),AR),d=ir.getChannelData(0);let sd=7,lp=0;for(let i=0;i<d.length;i++){sd=(sd*16807)%2147483647;const t=i/AR,w=(sd/1073741823.5-1)*Math.exp(-6.9*t/T),a=.55-.35*t/T;lp+=a*(w-lp);d[i]=t<.012?0:lp}
   const v=c.createConvolver();v.buffer=ir;const g=c.createGain();g.gain.value=.05+o.rv*.075;n.connect(v);v.connect(g);g.connect(c.destination)}
  s.start();const r=await new Promise((ok,no)=>{c.oncomplete=e=>ok(e.renderedBuffer);const p=c.startRendering();if(p&&p.catch)p.catch(no)});y=r.getChannelData(0).slice()}
 let p=0;for(let i=0;i<y.length;i++){const a=Math.abs(y[i]);if(a>p)p=a}const k=o.nm&&p>.002?.89/p:p>.98?.98/p:1;if(k!==1){if(y===x)y=x.slice();for(let i=0;i<y.length;i++)y[i]*=k}return y}
// removing pieces: the joins are blended so that no click is heard
const joinR=r=>{const o=[];for(const[a,b]of r.map(x=>x.slice()).sort((p,q)=>p[0]-q[0])){const l=o[o.length-1];if(l&&a<=l[1])l[1]=Math.max(l[1],b);else o.push([a,b])}return o};
function cutOut(x,rs){const keep=[];let p=0;for(const[a,b]of joinR(rs)){if(a>p)keep.push([p,a]);p=Math.max(p,b)}if(p<x.length)keep.push([p,x.length]);return glue(x,keep)}
function glue(x,keep){const X=288,o=new Float32Array(keep.reduce((n,[a,b])=>n+b-a,0));let w=0;for(const[a,b]of keep){const f=w?Math.min(X,w,b-a):0;w-=f;for(let i=a;i<b;i++,w++){const j=i-a;o[w]=j<f?o[w]*(1-j/f)+x[i]*j/f:x[i]}}return o.slice(0,w)}
function edges(x){const H=480,e=[];for(let i=0;i+H<=x.length;i+=H){let s=0;for(let j=0;j<H;j++)s+=x[i+j]*x[i+j];e.push(Math.sqrt(s/H))}if(e.length<5)return null;const t=e.slice().sort((a,b)=>a-b),th=Math.max(t[Math.floor(t.length*.1)]*2.5,t[Math.floor(t.length*.95)]*.06);let a=e.findIndex((v,i)=>v>th&&e[i+1]>th),b=e.length-1;while(b>0&&!(e[b]>th&&e[b-1]>th))b--;if(a<0||b<=a)return null;return[Math.max(0,(a-10)*H),Math.min(x.length,(b+16)*H)]}
// small files: Opus in WebM where the browser can encode it, otherwise the recorder, otherwise plain WAV
const b64=async u=>new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result.slice(f.result.indexOf(',')+1));f.onerror=no;f.readAsDataURL(new Blob([u]))});
function webm(pk,head,dur){const cat=l=>{const n=l.reduce((s,a)=>s+a.length,0),o=new Uint8Array(n);let p=0;for(const a of l){o.set(a,p);p+=a.length}return o},idb=i=>{const o=[];for(;i;i=Math.floor(i/256))o.unshift(i%256);return Uint8Array.from(o)},sz=n=>{const o=new Uint8Array(8);o[0]=1;for(let i=7;i>0;i--){o[i]=n%256;n=Math.floor(n/256)}return o},
 E=(i,...c)=>{const d=cat(c);return cat([idb(i),sz(d.length),d])},U=n=>{const o=[];do{o.unshift(n%256);n=Math.floor(n/256)}while(n);return Uint8Array.from(o)},S_=s=>new TextEncoder().encode(s),D=v=>{const b=new Uint8Array(8);new DataView(b.buffer).setFloat64(0,v);return b};
 const cl=[];let cur=null;for(const p of pk){const t=Math.round(p.t/1000);if(!cur||t-cur.t>=5000){cur={t,b:[]};cl.push(cur)}const r=t-cur.t;cur.b.push(E(0xA3,Uint8Array.from([0x81,r>>8,r&255,0x80]),p.d))}
 return cat([E(0x1A45DFA3,E(0x4286,U(1)),E(0x42F7,U(1)),E(0x42F2,U(4)),E(0x42F3,U(8)),E(0x4282,S_('webm')),E(0x4287,U(4)),E(0x4285,U(2))),
  E(0x18538067,E(0x1549A966,E(0x2AD7B1,U(1000000)),E(0x4489,D(dur*1000)),E(0x4D80,S_('samir')),E(0x5741,S_('samir'))),E(0x1654AE6B,E(0xAE,E(0xD7,U(1)),E(0x73C5,U(1)),E(0x9C,U(0)),E(0x83,U(2)),E(0x86,S_('A_OPUS')),E(0x56AA,U(6500000)),E(0x56BB,U(80000000)),E(0x63A2,head),E(0xE1,E(0xB5,D(AR)),E(0x9F,U(1))))),...cl.map(c=>E(0x1F43B675,E(0xE7,U(c.t)),...c.b)))])}
async function pack(x){const sec=x.length/AR,br=sec>150?32000:48000;
 try{if(window.AudioEncoder){const cf={codec:'opus',sampleRate:AR,numberOfChannels:1,bitrate:br};if((await AudioEncoder.isConfigSupported(cf)).supported){const pk=[];let head=null,bad=null;const e=new AudioEncoder({output:(c,m)=>{if(!head&&m&&m.decoderConfig&&m.decoderConfig.description){const d=m.decoderConfig.description;head=new Uint8Array(d.buffer?d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength):d.slice(0))}const d=new Uint8Array(c.byteLength);c.copyTo(d);pk.push({t:c.timestamp,d})},error:er=>bad=er});e.configure(cf);
   const y=new Float32Array(x.length+960);y.set(x);for(let i=0;i<y.length;i+=AR){const p=y.slice(i,i+AR),a=new AudioData({format:'f32-planar',sampleRate:AR,numberOfFrames:p.length,numberOfChannels:1,timestamp:Math.round(i/AR*1e6),data:p});e.encode(a);a.close()}await e.flush();e.close();
   if(!bad&&pk.length){if(!head||head.length<19)head=Uint8Array.from([79,112,117,115,72,101,97,100,1,1,56,1,128,187,0,0,0,0,0]);const t0=pk[0].t;pk.forEach(p=>p.t=Math.max(0,p.t-t0));return'data:audio/webm;codecs=opus;base64,'+await b64(webm(pk,head,sec))}}}}catch(e){console.warn(e)}
 if(sec<=40)return wav(x,16000);
 const ty=['audio/mp4','audio/webm;codecs=opus'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));if(!ty)return wav(x,8000);
 const c=acx(),d=c.createMediaStreamDestination(),b=c.createBuffer(1,x.length,AR);b.getChannelData(0).set(x);const s=c.createBufferSource();s.buffer=b;s.connect(d);const r=new MediaRecorder(d.stream,{mimeType:ty,audioBitsPerSecond:br}),ch=[];r.ondataavailable=e=>e.data.size&&ch.push(e.data);toast('يُحْفَظُ التَّسْجِيلُ. اِنْتَظِرْ قَلِيلًا.');
 await new Promise(ok=>{r.onstop=ok;s.onended=()=>r.stop();r.start();s.start()});return'data:'+r.mimeType.replace(/\s/g,'')+';base64,'+await b64(await new Blob(ch).arrayBuffer())}
async function wav(x,sr){const c=new OAC(1,Math.max(1,Math.floor(x.length*sr/AR)),sr),b=c.createBuffer(1,x.length,AR);b.getChannelData(0).set(x);const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start();const y=(await new Promise(ok=>{c.oncomplete=e=>ok(e.renderedBuffer);c.startRendering()})).getChannelData(0),o=new DataView(new ArrayBuffer(44+y.length*2)),w=(p,t)=>{for(let i=0;i<4;i++)o.setUint8(p+i,t.charCodeAt(i))};
 w(0,'RIFF');o.setUint32(4,36+y.length*2,true);w(8,'WAVE');w(12,'fmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,1,true);o.setUint32(24,sr,true);o.setUint32(28,sr*2,true);o.setUint16(32,2,true);o.setUint16(34,16,true);w(36,'data');o.setUint32(40,y.length*2,true);for(let i=0;i<y.length;i++)o.setInt16(44+i*2,Math.max(-1,Math.min(1,y[i]))*32767,true);return'data:audio/wav;base64,'+await b64(o.buffer)}
const NRL=['بِلَا','خَفِيفٌ','مُتَوَسِّطٌ','قَوِيٌّ'];
async function deskAudio(url,save){let src;try{src=await pcmOf(url)}catch(e){console.warn(e);return save(url)}
 const o={nr:2,en:1,nm:1,rv:0,...LS_('snd')},A={src,o};deskAudio.A=A;let sel=[],hist=[],z=1,off=0,head=0,node=null,t0=0,h0=0,plen=0,raw=false,nrC={},res=null,job=0,drag=null,raf=0,changed=true;
 modal(`<h3>${ii('wave')}تَحْرِيرُ الصَّوْتِ</h3><p class="mut" style="margin:0 0 6px">اِسْحَبْ عَلَى الْمَوْجَةِ لِتُحَدِّدَ مَوْضِعًا أَوْ أَكْثَرَ. وَاضْغَطْ عَلَى الْمُحَدَّدِ لِتُلْغِيَهُ.</p>
 <canvas id="wv" aria-label="مَوْجَةُ الصَّوْتِ"></canvas><input type="range" id="wo" dir="ltr" min="0" max="1000" value="0" aria-label="حَرِّكِ الْمَوْجَةَ" hidden>
 <div class="wt"><button class="btn s m" id="wm" aria-label="صَغِّرِ الْمَوْجَةَ">−</button><button class="btn s m" id="wz" aria-label="كَبِّرِ الْمَوْجَةَ">+</button><span id="wd" class="g"></span></div>
 <div class="wt"><button class="btn" id="wp"></button><button class="btn s" id="wr" aria-pressed="false">${ii('ear')}قَارِنْ بِالْأَصْلِ</button></div>
 <div class="wt"><button class="btn s m" id="wc1">${ii('cut')}قُصَّ الْمُحَدَّدَ</button><button class="btn s m" id="wk">أَبْقِ الْمُحَدَّدَ فَقَطْ</button><button class="btn s m" id="we">قُصَّ صَمْتَ الطَّرَفَيْنِ</button><button class="btn s m" id="wu">${ii('rep')}تَرَاجَعْ</button></div>
 <b>إِزَالَةُ الضَّجِيجِ</b><div class="chips" id="wn">${NRL.map((t,i)=>`<button data-n="${i}" aria-pressed="${o.nr===i}">${t}</button>`).join('')}</div>
 <label class="sw"><input type="checkbox" id="wh" ${o.en?'checked':''}>تَحْسِينُ الصَّوْتِ</label><label class="sw"><input type="checkbox" id="wl" ${o.nm?'checked':''}>ضَبْطُ مُسْتَوَى الصَّوْتِ (Normalize)</label>
 <label for="wv2">الصَّدَى (Reverb): <b id="wx"></b></label><input type="range" id="wv2" min="0" max="10" step="1" value="${o.rv}">
 <p class="err"></p><button class="btn w" id="ws">${ii('check')}اِعْتَمِدِ الصَّوْتَ</button>`);
 dlg.classList.add('desk');const q=s=>dlg.querySelector(s),cv=q('#wv'),x2=cv.getContext('2d');q('[data-x]').innerHTML=ii('x')+'إِلْغَاءٌ';
 const len=()=>A.src.length,vis=()=>len()/z,fmt=n=>{const s=n/AR;const m=Math.floor(s/60);return(m?ar(m)+' د ':'')+ar((Math.floor((s-m*60)*10)/10).toFixed(1).replace('.','٫').replace('٫0',''))+' ث'},px=n=>(n-off)/vis()*cv.clientWidth,sm=p=>Math.max(0,Math.min(len(),Math.round(off+p/cv.clientWidth*vis())));
 function draw(){const W=cv.clientWidth,H=cv.clientHeight,r=devicePixelRatio||1;if(!W)return;if(cv.width!==Math.round(W*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r)}x2.setTransform(r,0,0,r,0,0);x2.fillStyle='#eef6fd';x2.fillRect(0,0,W,H);
  const s=A.src;if(A.pk!==s){A.pk=s;A.mx=.01;for(let i=0;i<s.length;i++){const a=Math.abs(s[i]);if(a>A.mx)A.mx=a}}for(const[a,b]of sel){x2.fillStyle='#ffd0d0';x2.fillRect(px(a),0,px(b)-px(a),H)}
  x2.fillStyle='#2068a8';for(let p=0;p<W;p+=1){const a=Math.floor(off+p/W*vis()),b=Math.min(s.length,Math.floor(off+(p+1)/W*vis())+1),st=Math.max(1,Math.floor((b-a)/200));let m=0;for(let i=a;i<b;i+=st){const v=Math.abs(s[i]);if(v>m)m=v}const h=Math.max(1,m/A.mx*(H-14));x2.fillRect(p,(H-h)/2,1,h)}
  for(const[a,b]of sel){x2.fillStyle='#c02832';x2.fillRect(px(a)-1.5,0,3,H);x2.fillRect(px(b)-1.5,0,3,H);for(const e of[a,b]){x2.beginPath();x2.arc(px(e),H-9,7,0,7);x2.fill()}}
  x2.fillStyle='#e08a00';x2.fillRect(px(Math.min(head,len()))-1,0,2.5,H);q('#wd').innerHTML=fmt(len())+(sel.length?' — الْمُحَدَّدُ '+fmt(joinR(sel).reduce((n,[a,b])=>n+b-a,0)):'')}
 function ui(){const on=sel.length>0;q('#wc1').disabled=q('#wk').disabled=!on;q('#wu').disabled=!hist.length;q('#wm').disabled=z<=1;q('#wz').disabled=z>=64||vis()<AR/4;off=Math.max(0,Math.min(off,len()-vis()));const w=q('#wo');w.hidden=z<=1;if(z>1)w.value=Math.round(off/(len()-vis())*1000);q('#wx').textContent=ar(+q('#wv2').value)+' مِنْ ١٠';q('#wp').innerHTML=node?ii('stop')+'أَوْقِفْ':ii('play')+'اِسْمَعْ';draw()}
 async function render(){if(res&&!changed)return res;const me=++job,s=A.src;if(!nrC[o.nr])nrC[o.nr]=await denoise(s,o.nr);if(s!==A.src)return render();const r=await shape(nrC[o.nr],{...o});if(me===job){res=r;A.res=r;changed=false}return r}
 function halt(){cancelAnimationFrame(raf);if(node){const n=node;node=null;n.onended=null;try{n.stop()}catch(e){}}}
 async function play(){const c=acx();if(c.state!=='running')c.resume();const b=q('#wp');b.disabled=true;try{const s=raw?A.src:await render();if(!dlg.open||!cv.isConnected)return;const u=c.createBuffer(1,s.length,AR);u.getChannelData(0).set(s);if(head>=len()-500)head=0;halt();node=c.createBufferSource();node.buffer=u;node.connect(c.destination);h0=head;t0=c.currentTime;plen=s.length;node.onended=()=>{node=null;cancelAnimationFrame(raf);head=0;ui()};node.start(0,h0/AR);const tick=()=>{if(!node)return;head=Math.min(len(),h0+(c.currentTime-t0)*AR);if(z>1&&(head>off+vis()||head<off)){off=Math.max(0,Math.min(head,len()-vis()));q('#wo').value=Math.round(off/(len()-vis())*1000)}draw();raf=requestAnimationFrame(tick)};tick()}finally{b.disabled=false;ui()}}
 const set=()=>{changed=true;LS.set('snd',o);if(node&&!raw)play();else ui()},put=s=>{hist.push(A.src);if(hist.length>8)hist.shift();halt();A.src=s;nrC={};res=null;changed=true;sel=[];head=0;z=1;off=0;ui()};
 q('#wp').onclick=()=>{if(node){halt();ui()}else play()};q('#wr').onclick=e=>{raw=!raw;e.target.setAttribute('aria-pressed',raw);if(node)play()};
 const few=s=>{if(s.length<AR*.1){toast('لَا يَبْقَى شَيْءٌ مِنَ الصَّوْتِ.');return}put(s)};
 q('#wc1').onclick=()=>few(cutOut(A.src,sel));q('#wk').onclick=()=>few(glue(A.src,joinR(sel)));q('#we').onclick=()=>{const e=edges(A.src);if(e&&(e[0]>0||e[1]<len()))put(A.src.slice(e[0],e[1]));else toast('لَا يُوجَدُ صَمْتٌ فِي الطَّرَفَيْنِ.')};
 q('#wu').onclick=()=>{const s=hist.pop();put(s);hist.pop();ui()};
 const zoom=k=>{const m=sel.length?(sel[sel.length-1][0]+sel[sel.length-1][1])/2:off+vis()/2;z=Math.max(1,Math.min(64,z*k));off=m-vis()/2;ui()};q('#wz').onclick=()=>zoom(2);q('#wm').onclick=()=>zoom(.5);q('#wo').oninput=e=>{off=e.target.value/1000*(len()-vis());draw()};
 q('#wn').onclick=e=>{const n=e.target.dataset.n;if(n==null)return;o.nr=+n;dlg.querySelectorAll('#wn button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.n===n));set()};
 q('#wh').onchange=e=>{o.en=+e.target.checked;set()};q('#wl').onchange=e=>{o.nm=+e.target.checked;set()};q('#wv2').oninput=()=>ui();q('#wv2').onchange=e=>{o.rv=+e.target.value;set()};
 const X=e=>e.clientX-cv.getBoundingClientRect().left;
 cv.onpointerdown=e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(x){}const p=X(e);let hit=null,best=16;sel.forEach((s,i)=>[0,1].forEach(k=>{const d=Math.abs(px(s[k])-p);if(d<best){best=d;hit={s,k}}}));drag=hit?{...hit,p,mv:0}:{p,a:sm(p),mv:0}};
 cv.onpointermove=e=>{if(!drag)return;const p=X(e);if(!drag.mv&&Math.abs(p-drag.p)<6)return;drag.mv=1;if(!drag.s){drag.s=[drag.a,drag.a];drag.k=1;sel.push(drag.s)}drag.s[drag.k]=sm(p);if(drag.s[0]>drag.s[1]){drag.s.reverse();drag.k=1-drag.k}draw()};
 cv.onpointerup=cv.onpointercancel=e=>{if(!drag)return;const d=drag;drag=null;if(!d.mv){const n=sm(d.p),i=sel.findIndex(s=>n>=s[0]&&n<=s[1]);if(i>=0)sel.splice(i,1);else if(!d.s){const was=node;head=n;if(was)play()}}else sel=joinR(sel.filter(s=>s[1]-s[0]>AR*.02));ui()};
 q('#ws').onclick=e=>busy(e.target,async()=>{halt();ui();const d=await pack(await render());if(d.length>1990000)throw new Error('file');await save(d);dlg.close()},q('.err'));
 let sure=0;const esc_=e=>{if(!sure){e.preventDefault();sure=1;toast('اِضْغَطْ مَرَّةً ثَانِيَةً لِتُلْغِيَ التَّسْجِيلَ.')}};dlg.addEventListener('cancel',esc_);const rz=()=>draw();addEventListener('resize',rz);
 dlg.addEventListener('close',()=>{halt();dlg.classList.remove('desk');dlg.removeEventListener('cancel',esc_);removeEventListener('resize',rz)},{once:true});ui()}
