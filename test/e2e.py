import subprocess,hashlib,json,re
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
U='http://localhost:8124/'
def sql(q):return subprocess.run(['psql','-h','/tmp/smpg','-p','5598','-U','postgres','-d','sm','-qAt','-v','ON_ERROR_STOP=1','-c',q],capture_output=True,text=True,check=True).stdout.strip()
def ok(n,c,x=''):print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
im=Image.new('RGB',(3000,4000),'#f4f1ea');d=ImageDraw.Draw(im)
for y in range(300,3900,240):d.line((0,y,3000,y),fill='#9db7d6',width=5)
d.line((600,900,2400,700),fill='#223',width=40);im.save('/tmp/page.jpg')
sql("insert into sm_teachers(setup_hash,setup_until) values ('%s',now()+interval '1 day')"%hashlib.sha256(b'abc123').hexdigest())
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--no-sandbox']);errs=[]
    def ctx():
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='ar',permissions=['microphone','clipboard-read','clipboard-write']);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' and '400' not in m.text else None);return g
    shot=lambda g,n,f=False:g.screenshot(path=f'/tmp/s_{n}.png',full_page=f)
    B=ctx();B.goto(U);B.wait_for_timeout(300);shot(B,'welcome')
    B.goto(U+'#setup=abc123');B.fill('#n','المعلم');B.fill('#a','t@x.com');B.fill('#b','password1');B.click('#lf .btn');B.wait_for_selector('#fs');B.wait_for_timeout(200);ok('setup',True)
    B.click('#fs');B.fill('#sf #n','سمير');B.fill('#m','samir@x.com');B.click('#sf .btn.w');B.wait_for_selector('#ml')
    code=sql('select code from sm_students');ok('mail link has code',code.lower() in B.get_attribute('#ml','href'))
    B.click('#gv');B.select_option('#hl','c1');B.fill('#hn','انتبه للحركات');B.click('#hf .btn.w');B.wait_for_selector('dialog a.btn');B.click('[data-x]');shot(B,'student',True)
    B.goto(U+'#/l/c1');B.wait_for_selector('[data-rec]');B.click('[data-rec] >> nth=0');B.wait_for_timeout(900);B.click('[data-rec] >> nth=0');B.wait_for_selector('#ws');B.click('#ws');B.wait_for_selector('.tag.ok');ok('voice saved',sql('select key from sm_voice')=='كَتَبَ');shot(B,'tlesson',True)
    s=ctx();s.goto(U+'#s='+code);s.wait_for_selector('.hw .btn');s.wait_for_timeout(300);ok('code leaves address bar',code not in s.url);shot(s,'home')
    s.click('.hw .btn');s.wait_for_selector('#go');shot(s,'lesson',True);ok('dictation hidden','زَرَعَ' not in s.inner_text('main'))
    s.click('[data-say] >> nth=0');s.wait_for_timeout(300)
    s.click('#go');ok('empty refused','أَضِفْ' in s.inner_text('#snd .err'))
    s.set_input_files('#cam',['/tmp/page.jpg','/tmp/page.jpg']);s.wait_for_selector('.pics div:nth-child(2)');s.fill('#mg','وجدت الكسرة <b>صعبة</b>')
    s.click('#rc');s.wait_for_timeout(900);s.click('#rc');s.wait_for_selector('#ra');s.click('#go');s.wait_for_selector('text=وَصَلَ عَمَلُكَ');s.click('[data-x]')
    ok('dictation shown after',('زَرَعَ' in s.inner_text('main')));ok('3 files',sql('select count(*) from sm_files')=='3');print('img bytes',sql("select max(length(data)) from sm_files where k='img'"))
    B.goto(U+'#/');B.click('nav [data-t=work]');B.wait_for_selector('a[href^="#/sub/"]');B.click('a[href^="#/sub/"]');B.wait_for_selector('[data-p]');B.wait_for_timeout(500);B.click('[data-p] >> nth=0')
    B.locator('.ph').first.evaluate('e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-120)');B.wait_for_timeout(200);q=B.locator('.ph canvas').first.bounding_box();B.mouse.move(q['x']+80,q['y']+90);B.mouse.down();B.mouse.move(q['x']+220,q['y']+130,steps=6);B.mouse.move(q['x']+90,q['y']+190,steps=6);B.mouse.up()
    B.click('#tg button:nth-child(5)');B.fill('#fb','أحسنت. راجع كلمة رَسَمَ.');shot(B,'review',True);B.click('[data-r=redo]');B.wait_for_selector('text=حُفِظَ التَّصْحِيحُ');B.click('[data-x]')
    ok('review saved',sql("select st||array_to_string(tags,'')||(select count(*) from sm_files where marks<>'[]') from sm_subs")=='redoالْحَرَكَاتُ1',sql("select st||tags::text from sm_subs"));ok('hw still open',sql('select done from sm_hw')=='f')
    s.goto(U+'#/');s.reload();s.wait_for_timeout(500);s.click('.hw .btn');s.wait_for_selector('.fb');s.click('[data-open]');s.wait_for_selector('.ph img');s.wait_for_timeout(500);ok('html escaped',s.locator('main b:has-text("صعبة")').count()==0);shot(s,'fixed',True)
    B.goto(U+'#/l/a2');B.wait_for_timeout(300);B.click('#ed');B.fill('#ef #t','ج ح خ معدّل');B.click('#ef .btn.w');B.wait_for_selector('h1:has-text("معدّل")');ok('edit keeps letter forms',B.locator('.forms').count()==1);shot(B,'letters',True)
    for i in ['b7','k3','m2']:s.goto(U+'#/l/'+i);s.wait_for_timeout(250);shot(s,i,True)
    B.evaluate("window.print=()=>{}");B.click('#pr');B.emulate_media(media='print');B.pdf(path='/tmp/sheet.pdf',format='A4')
    ok('no sideways scroll',s.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    ok('religious words stay whole',s.evaluate("holy('مُؤَذِّنٌ')&&holy('الْمَسْجِدُ')&&holy('اللّٰهُ')&&!holy('كِتَابٌ')&&!holy('وَلَدٌ')"))
    # the link, chosen by the teacher
    B.emulate_media(media='screen');B.goto(U+'#/st/'+sql('select id from sm_students'));B.click('#lk');B.fill('#kc','samir');B.click('#kf .btn');B.wait_for_timeout(300);ok('easy link refused','٨ خَانَاتٍ' in B.inner_text('#kf .err'))
    B.fill('#kc','samir2026x');B.click('#kf .btn');B.wait_for_timeout(500);ok('link changed',sql('select code from sm_students')=='SAMIR2026X' and 'samir2026x' in B.inner_text('main'));shot(B,'student2',True)
    s.goto(U+'#s=samir2026x');s.wait_for_selector('#pc');ok('new link opens','2026' not in s.url)
    # editing in place
    B.goto(U+'#/look');B.click('#pvo');B.wait_for_selector('#pc');B.wait_for_timeout(300);shot(B,'pv')
    B.click('.hws h3');B.wait_for_selector('#tv') if B.locator('#tv').count() else B.wait_for_timeout(300)
    if B.locator('#tv').count():B.click('dialog [data-x]')
    B.click('h2:has-text("وَظَائِفُكَ")');B.fill('#tv','وَظَائِفِي');B.click('#te .btn.w');B.wait_for_selector('h2:has-text("وَظَائِفِي")');ok('heading edited in place',True)
    B.click('.grid .sc >> nth=2');B.wait_for_selector('#q1');B.click('dialog [data-x]')
    B.click('#pe');B.click('.grid .sc >> nth=2');B.wait_for_selector('.ls2');B.click('.ls2 >> nth=0');B.wait_for_selector('.nb');B.click('#pe');B.click('[data-le="c:0"]');B.fill('#tv','كَلِمَةٌ جَدِيدَةٌ');B.click('#te .btn.w');B.wait_for_selector('text=كَلِمَةٌ جَدِيدَةٌ');ok('lesson line edited in place',True)
    B.click('p.mut:has-text("غَطِّ")');B.fill('#tv','اُنْظُرْ وَاكْتُبْ.');B.click('#te .btn.w');B.wait_for_timeout(500);ok('small text swapped','اُنْظُرْ وَاكْتُبْ.' in B.inner_text('main'));shot(B,'pvl',True)
    s.goto(U+'#/');s.reload();s.wait_for_selector('h2:has-text("وَظَائِفِي")');s.goto(U+'#/l/c1');s.wait_for_timeout(400);ok('student sees the edits','كَلِمَةٌ جَدِيدَةٌ' in s.inner_text('main') and 'اُنْظُرْ وَاكْتُبْ.' in s.inner_text('main'));shot(s,'icons',True)
    s.click('header a[href="#/"]');s.wait_for_selector('#pc');ok('home button',True);ok('title is the name alone',s.title()=='سمير',s.title())
    B.click('#px');B.wait_for_selector('#xf');s.goto(U+'#/l/a2');s.wait_for_timeout(300);s.evaluate("()=>{window.print=()=>{}}");s.click('#pr');s.pdf(path='/tmp/sheet.pdf',format='A4',prefer_css_page_size=True)
    s.emulate_media(media='screen');s.goto(U+'#/l/n1');s.wait_for_selector('.qz');s.wait_for_timeout(300);ok('said before sentences','قَدْ يُقَالُ:' in s.inner_text('main'));shot(s,'said',True);ok('logo loads',s.evaluate("document.querySelector('[data-img=logo] img').naturalWidth>0"));B.goto(U+'#/look');B.wait_for_timeout(300);shot(B,'look2',True)
    s.goto(U+'#/l/a3');s.wait_for_timeout(400);shot(s,'a3',True);s.goto(U+'#/l/i2');s.wait_for_timeout(300);shot(s,'i2',True)
    ok('slow pieces',s.evaluate("[slow('بَ').join(),slow('كَتَبَ').join(),slow('كَتَبَ سَامِي.').length,slow('الْمَسْجِدُ').join()].join('|')")=='بَ,بَ|كَ,تَ,بَ,كَتَبَ|2|الْمَسْجِدُ,الْمَسْجِدُ')
    B.goto(U+'#/work');B.click('a[href^="#/sub/"]');B.wait_for_selector('#gr');B.click('#gr [data-g="2"]');B.wait_for_timeout(300);shot(B,'grade',True);B.click('[data-r=ok]');B.wait_for_selector('text=حُفِظَ التَّصْحِيحُ');B.click('[data-x]')
    ok('finished with a grade',sql("select st||grade from sm_subs")=='ok2' and sql('select bool_and(done) from sm_hw')=='t');s.goto(U+'#/');s.reload();s.wait_for_selector('#pc');s.goto(U+'#/l/c1');s.wait_for_timeout(400);ok('student sees the grade','جَيِّدٌ جِدًّا' in s.inner_text('aside'));shot(s,'graded',True)
    ok('bad grade refused',subprocess.run(['psql','-h','/tmp/smpg','-p','5598','-U','postgres','-d','sm','-qAt','-c','update sm_subs set grade=9'],capture_output=True,text=True).returncode!=0)
    s.goto(U+'#/l/c1');s.wait_for_timeout(300);s.click('header a.lk');s.wait_for_selector('#pc');ok('logo goes home on the phone',True)
    s.set_viewport_size({'width':1366,'height':768});s.goto(U+'#/l/c1');s.wait_for_timeout(300);shot(s,'logo_pc');s.click('nav a.lk');s.wait_for_selector('#pc');ok('logo goes home on the computer',True);s.set_viewport_size({'width':390,'height':844})
    B.goto(U+'#/stu');B.wait_for_timeout(300);B.click('header a.lk');B.wait_for_timeout(300);ok('teacher logo goes home',B.locator('nav [data-t=work][aria-current]').count()==1)
    B.goto(U+'#/l/a4');B.wait_for_timeout(300);B.click('#ed');B.click('#hid');B.wait_for_timeout(600);ok('hide a lesson',sql("select data->>'off' from sm_lessons where id='a4'")=='true');B.click('#ed');B.click('#hid');B.wait_for_timeout(600);ok('show it again',sql("select data->>'off' from sm_lessons where id='a4'")=='false')
    # another teacher must not reach this student's things
    sql("insert into sm_teachers(name,email_norm) values('z','z@z')");sql("insert into sm_sess select encode(extensions.digest('tok','sha256'),'hex'),id from sm_teachers where name='z'")
    fid=sql('select id from sm_files limit 1')
    def call(q):
        r=subprocess.run(['psql','-h','/tmp/smpg','-p','5598','-U','postgres','-d','sm','-qAt','-c','set role anon;'+q],capture_output=True,text=True);return r.stdout+r.stderr
    ok('file closed to others','denied' in call(f"select sm_file('tok',null,'{fid}')"));ok('tables closed','permission denied' in call('select * from sm_students'));ok('helpers closed','permission denied' in call("select sm__token(gen_random_uuid())"))
    sid=sql('select id from sm_students');ok('other teacher link','denied' in call(f"select sm_code_set('tok','{sid}','abcd12345')"));[ok('other teacher '+o,'denied' in call(f"select sm_do('tok','{o}','{{\"id\":\"{sid}\",\"s\":\"{sid}\",\"l\":\"a1\",\"name\":\"q\"}}')")) for o in('student','student_del','student_code','hw')]
    s.goto(U+'#/');s.wait_for_selector('#pc');s.click('#pc')
    with s.expect_file_chooser() as fc:s.click('#p1')
    fc.value.set_files('/tmp/page.jpg');s.wait_for_function("document.querySelector('#pc img').src.startsWith('data:')");ok('student photo',sql('select pic is not null from sm_students')=='t')
    s.goto(U+'#/games');s.click('#ga');s.wait_for_selector('.tiles');n=0
    for _ in range(9):
        if s.locator('#nx:visible').count() or not s.locator('.tiles button:visible').count():break
        for i in range(s.locator('.tiles button').count()):
            x=s.locator('.tiles button').nth(i)
            if x.is_visible() and x.evaluate("e=>e.style.visibility")!='hidden':x.click()
    ok('game word done',s.locator('#nx:visible').count()==1);shot(s,'game')
    s.goto(U+'#/trip');s.wait_for_timeout(200);shot(s,'trip');s.goto(U+'#/awards');s.wait_for_timeout(200);shot(s,'awards')
    B.goto(U+'#/look');B.emulate_media(media='screen');B.wait_for_selector('#xf');B.fill('#t_hello','أهلًا يا بطلنا!');B.click('#xf .btn');B.wait_for_timeout(500)
    B.click('[data-se=u1]');B.fill('#q1','حروفي');B.click('#qf .btn.w');B.wait_for_timeout(400);B.click('[data-dn="0"]');B.wait_for_timeout(400);B.click('#ns');B.fill('#q1','قسم جديد');B.click('#qf .btn.w');B.wait_for_timeout(400);shot(B,'look',True)
    with B.expect_file_chooser() as fc:B.click('[data-pk=boy]')
    fc.value.set_files('/tmp/page.jpg');B.wait_for_selector('[data-pd=boy]');ok('picture saved',sql("select count(*) from sm_img")=='1')
    s.goto(U+'#/');s.reload();s.wait_for_selector('text=أهلًا يا بطلنا!');s.wait_for_timeout(300);ok('section renamed and moved',s.locator('.grid .sc b').all_inner_texts()[1]=='حروفي',s.locator('.grid .sc b').all_inner_texts()[:3])
    shot(s,'home',True);ok('phone width',s.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    ok('another teacher cannot set the photo','denied' in call(f"select sm_pic('tok',null,'{sid}',null)"));ok('entry page wording is public','بطلنا' in call('select sm_pub()'))
    for g,n in((s,'pc'),(B,'pct')):
        g.set_viewport_size({'width':1366,'height':768})
    s.goto(U+'#/');s.wait_for_timeout(400);shot(s,'pc_home');s.goto(U+'#/l/n3');s.wait_for_timeout(400);shot(s,'pc_lesson');s.goto(U+'#/u/u12');s.wait_for_timeout(300);shot(s,'pc_sec');B.goto(U+'#/look');B.wait_for_timeout(400);shot(B,'pc_look')
    ok('pc width',s.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    ok('no page errors',not errs,errs);b.close()
# Quran: play with fake timings, word highlight, tap an ayah
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']);g=b.new_page(viewport={'width':390,'height':844});e=[];g.on('pageerror',lambda x:e.append(str(x)))
    import io,wave;f=io.BytesIO();w=wave.open(f,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000);w.writeframes(b'\0'*16000*12);w.close()
    def aud(r):
        d=f.getvalue();h=r.request.headers.get('range');s=int(h[6:].split('-')[0]) if h else 0
        r.fulfill(status=206 if h else 200,body=d[s:],headers={'Content-Type':'audio/wav','Accept-Ranges':'bytes','Content-Range':f'bytes {s}-{len(d)-1}/{len(d)}'})
    g.route('https://download.quranicaudio.com/**',aud)
    ts=[{'verse_key':f'112:{i+1}','timestamp_from':i*3000,'timestamp_to':i*3000+3000,'segments':[[k+1,i*3000+k*3000//n,i*3000+(k+1)*3000//n] for k in range(n)]} for i,n in enumerate([4,2,4,5])]
    g.route('https://api.quran.com/**',lambda r:r.fulfill(json={'audio_file':{'chapter_id':112,'audio_url':'https://download.quranicaudio.com/qdc/siddiq_minshawi/murattal/112.mp3','timestamps':ts}},headers={'Access-Control-Allow-Origin':'*'}))
    g.goto(U+'#/l/q112');g.wait_for_selector('.ay');g.click('#qp');g.wait_for_selector('.qb mark.cur');ok('starts with the basmala',g.locator('.ay mark.cur').count()==0);g.wait_for_selector('.ay mark.cur');ok('then the surah',g.locator('[data-a="1"] mark.cur').count()==1)
    g.click('[data-a="3"]');g.wait_for_selector('[data-a="3"] mark.cur');ok('tap an ayah',True);g.screenshot(path='/tmp/q112.png')
    g.goto(U+'#/l/q78');g.wait_for_timeout(400);g.screenshot(path='/tmp/q78.png');ok('quran errors',not e,e);b.close()

# the install button on each kind of device
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);code=sql('select code from sm_students');IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
    for n,ua,w,name,step in [('iphone',IOS,390,'الْآيْفُونِ','الْمُشَارَكَةِ'),('android','Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',390,'الْهَاتِفِ','⋮'),('mac','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',1366,'الْمَاكِ','Dock'),('windows','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',1366,'وِينْدُوز','شَرِيطِ الْعُنْوَانِ')]:
        c=b.new_context(user_agent=ua,viewport={'width':w,'height':844});g=c.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)));g.goto(U+'#s='+code);g.wait_for_selector('#pc');g.wait_for_timeout(300);v=g.locator('.ins:visible')
        ok(n+' button',v.count()==1 and name in v.first.inner_text(),v.count());g.screenshot(path=f'/tmp/s_ins_{n}.png');v.first.click();g.wait_for_selector('.st');ok(n+' steps',step in g.inner_text('.st'));g.screenshot(path=f'/tmp/s_ins2_{n}.png')
        if n=='iphone':
            ok('icon keeps his link',code in g.url and g.locator('link[rel=manifest]').count()==0);g.reload();g.wait_for_selector('#pc')
        ok(n+' no errors',not e,e);c.close()
    c=b.new_context(viewport={'width':1366,'height':800});g=c.new_page();g.goto(U);g.wait_for_selector('#c');g.evaluate("()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>window.P=1;e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)}");g.click('.ins:visible');ok('own install window opens',g.evaluate('window.P')==1);b.close()

# the sound desk
import json
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']);g=b.new_page(viewport={'width':390,'height':844},has_touch=True);e=[];g.on('pageerror',lambda x:e.append(str(x)));g.goto(U);g.wait_for_selector('#c')
    g.evaluate("""async()=>{const n=AR*6,c=new Float32Array(n),x=new Float32Array(n);let s=5;for(let i=0;i<n;i++){const t=i/AR,on=(t>1&&t<2)||(t>3&&t<4.500)?1:0;for(let h=1;h<9;h++)c[i]+=on*.1/h*Math.sin(2*Math.PI*140*h*t)*(.6+.4*Math.sin(2*Math.PI*4*t));s=(s*16807)%2147483647;x[i]=c[i]+(s/1073741823.5-1)*.02}window.C=c;window.X=x;window.OUT=null;window.U0=await wav(x,16000)}""")
    r=g.evaluate("""async()=>{const rms=(a,f,t)=>{let s=0;for(let i=f*AR|0;i<(t*AR|0);i++)s+=a[i]*a[i];return Math.sqrt(s/((t-f)*AR))},o={};for(const l of[1,2,3]){const t=performance.now(),y=await denoise(X,l);const d=y.map((v,i)=>v-C[i]);o[l]=[20*Math.log10(rms(y,.2,.8)/rms(X,.2,.8)),rms(y,3.2,4.3)/rms(C,3.2,4.3),20*Math.log10(rms(C,3.2,4.3)/rms(d,3.2,4.3)),performance.now()-t]}o.before=20*Math.log10(rms(C,3.2,4.3)/rms(X.map((v,i)=>v-C[i]),3.2,4.3));
      const id=await denoise(C,1);o.len=id.length===C.length;const w=await shape(X,{nm:1});o.peak=Math.max(...w.map(Math.abs).filter((v,i)=>1).reduce((a,v)=>v>a[0]?[v]:a,[0]));const rv=await shape(C,{rv:8});o.tail=[rms(rv,4.6,4.9),rms(await shape(C,{rv:2}),4.6,4.9),rms(C,4.6,4.9)];
      const d=await pack(X),q=await pcmOf(d);o.pack=[d.slice(0,34),d.length,q.length/AR];let best=[0,0];for(let k=-1200;k<=1200;k+=8){let s=0;for(let i=AR*3.2|0;i<AR*4;i+=5)s+=q[i+k]*C[i];if(s>best[0])best=[s,k]}o.shift=best[1]/AR;return o}""")
    print('sound',json.dumps(r));ok('noise goes down with strength',r['1'][0]>r['2'][0]>r['3'][0] and r['2'][0]<-10,r);ok('voice kept',all(.85<r[l][1]<1.1 for l in '123') and r['1'][2]>r['before']);ok('level set',abs(r['peak']-.89)<.01);ok('echo grows',r['tail'][0]>r['tail'][1]>r['tail'][2]*2)
    ok('small file, same length',r['pack'][0].startswith('data:audio/webm') and r['pack'][1]<70000 and abs(r['pack'][2]-6)<.06 and abs(r['shift'])<.012,r['pack'])
    g.evaluate("()=>{deskAudio(U0,async d=>{window.OUT=d})}");g.wait_for_selector('#ws');bx=g.locator('#wv').bounding_box();f=lambda t,l=6:bx['x']+bx['width']*t/l;Y=bx['y']+40
    def dr(a,c2,l=6):g.mouse.move(f(a,l),Y);g.mouse.down();g.mouse.move(f((a+c2)/2,l),Y);g.mouse.move(f(c2,l),Y);g.mouse.up()
    dr(.1,.7);dr(2.2,2.9);g.wait_for_timeout(100);g.screenshot(path='/tmp/s_desk.png');g.click('#wc1');n=g.evaluate('deskAudio.A.src.length/AR');ok('two places cut at once',abs(n-4.7)<.12,n)
    g.click('#wu');ok('undo',abs(g.evaluate('deskAudio.A.src.length/AR')-6)<.01);dr(1,2);g.mouse.click(f(1.5),Y);ok('tap removes a mark',g.is_disabled('#wc1'));dr(3,4.5);g.click('#wk');ok('keep only',abs(g.evaluate('deskAudio.A.src.length/AR')-1.5)<.08);g.click('#wu');g.click('#we');n=g.evaluate('deskAudio.A.src.length/AR');ok('quiet ends cut',3.5<n<3.95,n)
    g.click('#wz');g.click('#wz');ok('zoom',g.is_visible('#wo'));g.click('#wm');g.click('#wm');g.click('#wp');g.wait_for_timeout(500);ok('plays','أَوْقِفْ' in g.inner_text('#wp'));g.click('#wr');g.wait_for_timeout(200);g.click('#wp');g.click('#wn [data-n="3"]');g.evaluate("()=>{const r=document.querySelector('#wv2');r.value=6;r.dispatchEvent(new Event('input'));r.dispatchEvent(new Event('change'))}")
    ok('fits the phone',g.evaluate('dlg.scrollWidth<=dlg.clientWidth'));g.screenshot(path='/tmp/s_desk2.png');g.keyboard.press('Escape');ok('first back does not lose it',g.evaluate('dlg.open'));g.click('#ws');g.wait_for_function('window.OUT');n=g.evaluate('pcmOf(OUT).then(x=>x.length/AR)');ok('saved with its echo',n>4.2,n);g.wait_for_timeout(200);ok('desk closes',not g.evaluate('dlg.open'));ok('sound no errors',not e,e)
    g.evaluate("async()=>{const E=window.AudioEncoder;delete window.AudioEncoder;window.AudioEncoder=undefined;window.W=await pack(X);window.AudioEncoder=E}");ok('works without the encoder',g.evaluate("W.startsWith('data:audio/wav')&&W.length<300000"))
    c=b.new_context(user_agent='Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',viewport={'width':390,'height':844});g=c.new_page();g.goto(U);g.click('.ins:visible');h=g.get_attribute('#insn a','href');ok('goes to Chrome',h.startswith('intent://') and 'package=com.android.chrome' in h,h)
    P="()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>window.P=1;e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)}"
    g.evaluate(P);g.click('.ins2');ok('button appears when ready',g.evaluate('window.P')==1);g.goto(U+'?install=1');g.wait_for_selector('#insn',timeout=5000,state='attached');g.evaluate(P);g.click('.ins2');ok('arrives in Chrome and installs',g.evaluate('window.P')==1 and 'install' not in g.url);b.close()
