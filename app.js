// APP: screens. Reads LESSONS, scores with scoring.js, remembers with Store.
{
const $=s=>document.querySelector(s),el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;
const INK='#2a1440',HOT='#ff4b2e',BLUE='#1f5eff';
const star=on=>`<svg viewBox="0 0 46 46" aria-hidden="true"><path d="M23 4L29 17 43 18.500 32 28 35.500 42 23 34.500 10.500 42 14 28 3 18.500 17 17Z" fill="${on?'#ffb21a':'none'}" stroke="${on?'#ffb21a':'currentColor'}" stroke-width="2.500" stroke-linejoin="round"/></svg>`;
const lessons=()=>Store.state.lessons;
const current=()=>LESSONS.find(l=>!lessons()[l.id]||(l.check&&!lessons()[l.id].pass));
const open=i=>i===0||!!lessons()[LESSONS[i-1].id];

function home(){
  const s=Store.state,st=streak(s.days),now=current(),any=Object.keys(s.lessons).length;
  $('#xp').textContent=Object.values(s.days).reduce((a,b)=>a+b,0)+' XP';
  $('#heroTitle').textContent=st.done?'Today’s line is drawn':'Draw one good line today';
  $('#heroText').textContent=st.done?'Your streak is safe. Keep going, or come back tomorrow.':any?'One short lesson or warm-up keeps your streak going.':'Short lessons that train your hand, then turn those strokes into flat vector art.';
  $('#next').textContent=now?(any?'Continue: ':'Start: ')+now.name:'Practice all skills';
  $('#next').onclick=()=>now?run(now):warm();
  $('#warm').hidden=!any||!now;$('#warm').onclick=warm;
  $('#streakN').textContent=st.n;$('#streakT').textContent='day streak'+(st.best>st.n?`, best ${st.best}`:'');
  $('#freeze').textContent=`${st.left} streak freeze${st.left===1?'':'s'} ready. They cover missed days automatically.`;
  const t=today();$('#days').innerHTML=[-6,-5,-4,-3,-2,-1,0].map(n=>{const d=addDays(t,n),[y,m,q]=d.split('-').map(Number),nm=new Date(y,m-1,q).toLocaleDateString(undefined,{weekday:'short'}).slice(0,3),c=s.days[d]?'on':st.ice.includes(d)?'ice':'';
    return`<li class="${c} ${n?'':'now'}" aria-label="${esc(nm)}: ${c==='on'?'practiced':c==='ice'?'freeze used':'no practice'}"><i></i>${esc(nm)}</li>`}).join('');
  // winding path
  const gapY=128,X=[50,68,60,38,30,46,62],hgt=LESSONS.length*gapY;
  const pts=LESSONS.map((_,i)=>[X[i%7],60+i*gapY]);
  const route=k=>pts.slice(0,k).map((p,i)=>i?`C${pts[i-1][0]} ${pts[i-1][1]+64} ${p[0]} ${p[1]-64} ${p[0]} ${p[1]}`:`M${p[0]} ${p[1]}`).join('');
  const at=now?LESSONS.indexOf(now)+1:LESSONS.length;
  $('#path').style.height=hgt+'px';
  $('#path').innerHTML=`<svg viewBox="0 0 100 ${hgt}" preserveAspectRatio="none" aria-hidden="true">${[[7,'var(--line)'],[at,'var(--hot)']].map(([k,c])=>`<path d="${route(k)}" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`+
  LESSONS.map((l,i)=>{const d=lessons()[l.id],ok=open(i),cls=l===now?'now':d?'done':'shut',left=X[i%7]>=50;
    return`<button class="node ${cls}" data-i="${i}" ${ok?'':'disabled'} style="left:${pts[i][0]}%;top:${pts[i][1]}px" aria-label="${esc(l.name)}${ok?'':', locked'}"><svg viewBox="0 0 46 46"><path d="${l.icon}" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div class="lab ${left?'l':''}" style="top:${pts[i][1]}px;${left?`right:calc(${100-pts[i][0]}% + 62px)`:`left:calc(${pts[i][0]}% + 62px)`}">${esc(l.name)}<small>${d?`${d.stars} of 3 stars, best ${d.best}`:esc(l.sub)}</small></div>`}).join('');
  $('#path').querySelectorAll('.node').forEach(b=>b.onclick=()=>run(LESSONS[b.dataset.i]));
  const ms=Object.values(s.lessons).map(l=>l.m||{});
  $('#skills').innerHTML=[['aim','Aim','start and land where you meant to'],['shape','Shape','straight lines, even curves'],['flow','Flow','smooth, without wobble']].map(([k,n,w])=>{const v=avg(ms.map(m=>m[k]).filter(v=>v!=null));return`<div class="bar"><div><span>${n}: ${w}</span><span>${v||'–'}</span></div><i><u style="width:${v}%"></u></i></div>`}).join('');
  $('#badges').innerHTML=[['First lesson finished',any>0],['Three-day streak',st.best>=3],['Seven-day streak',st.best>=7],['A stroke scoring 95 or more',s.top>=95],['Three stars on three lessons',Object.values(s.lessons).filter(l=>l.stars===3).length>=3],['Unit 1 checkpoint passed',!!s.lessons.u1c?.pass]].map(([t,on])=>`<li class="${on?'on':''}">${t}</li>`).join('');
  $('#units').innerHTML=LATER.map(([a,b])=>`<div><h3>${a}</h3><p>${b}</p></div>`).join('');
  $('#sync').textContent=Store.status;
}

// ---------- lesson player ----------
function warm(){
  const done=LESSONS.filter(l=>lessons()[l.id]&&!l.check).sort((a,b)=>(lessons()[a.id].m?.flow??99)+lessons()[a.id].best-(lessons()[b.id].m?.flow??99)-lessons()[b.id].best).slice(0,3);
  const pick=done.map(l=>l.drills[Math.floor(Math.random()*l.drills.length)]);
  if(pick.length<2)pick.push(...LESSONS[0].drills.filter(d=>!pick.includes(d)).slice(0,2));
  run({id:'warm',name:'Warm-up',drills:pick});
}
function run(L){
  const box=$('#lesson'),steps=[...(L.idea?['idea']:[]),...(L.quiz?['quiz']:[]),...L.drills.map(d=>D[d]),...(L.doodle?['doodle']:[]),'end'],marks=[];
  let n=0,pad=null;
  box.hidden=false;$('#home').inert=true;
  box.innerHTML=`<div class="bartop"><button class="x" aria-label="Leave lesson">×</button><div class="prog"><i></i></div></div><div id="step" style="flex:1;display:flex;flex-direction:column;min-height:0"></div>`;
  const step=$('#step');
  const leave=()=>{pad?.close();box.hidden=true;box.innerHTML='';$('#home').inert=false;home()};
  box.querySelector('.x').onclick=()=>{
    if(steps[n]==='end'||n===0)return leave();
    const p=el(`<div class="pop" role="dialog" aria-label="Leave lesson"><div><h2>Leave now?</h2><p>This lesson starts over next time.</p><button class="go">Keep drawing</button><button class="ghost">Leave</button></div></div>`);
    const[a,b]=p.querySelectorAll('button');a.onclick=()=>p.remove();b.onclick=leave;box.append(p);a.focus();
  };
  const next=()=>{n++;show()};
  const card=(html,label,fn)=>{step.innerHTML=`<div class="body"><div class="mid">${html}</div></div><div class="foot"><span class="msg" aria-live="polite"></span><button class="go">${label}</button></div>`;const b=step.querySelector('.go');b.onclick=fn;return b};
  function show(){
    pad?.close();pad=null;box.querySelector('.prog i').style.width=100*n/(steps.length-1)+'%';
    const s=steps[n];
    if(s==='idea')card(`<h2>${L.idea[0]}</h2><p>${L.idea[1]}</p><div class="sheet">${L.demo}</div>`,'Got it',next);
    else if(s==='quiz')quiz();else if(s==='doodle')doodle();else if(s==='end')finish();
    else [D.pen1,D.pen2,D.pen3].includes(s)?bezier(s):drill(s);
  }
  function quiz(){
    const[q,a,b,right,why]=L.quiz,flip=Math.random()<.5,o=flip?[b,a]:[a,b],ans=flip?1-right:right;
    const go=card(`<h2>${q}</h2><div class="opts">${o.map((x,i)=>`<button aria-label="Option ${i+1}">${x}</button>`).join('')}</div>`,'Continue',next);go.disabled=true;
    const bs=step.querySelectorAll('.opts button');
    bs.forEach((x,i)=>x.onclick=()=>{bs.forEach((y,j)=>{y.disabled=true;y.style.opacity=1;y.classList.add(j===ans?'yes':'no')});step.querySelector('.msg').textContent=(i===ans?'Yes. ':'Not that one. ')+why;go.disabled=false});
  }
  const frame=(s,count)=>{step.innerHTML=`<div class="ask"><h2>${s.title}</h2><p>${s.ask}</p></div><div class="stage"></div><div class="foot"><span class="msg" aria-live="polite">${count||''}</span><button class="ghost" id="undo" disabled>Undo</button><button class="ghost" id="redo" hidden>Try again</button><button class="go" id="ok" disabled>Continue</button></div>`;return[step.querySelector('.stage'),step.querySelector('.msg'),$('#undo'),$('#redo'),$('#ok')]};
  function drill(s){
    const T=s.make(),done=[];
    const[stage,msg,undo,redo,ok]=frame(s,`${T.length} strokes to go`);
    const paint=(p,now)=>{
      if(T[0].ref)p.line(T[0].ref,BLUE,8);
      T.forEach((t,i)=>{
        const d=done[i],on=i===done.length;
        if(d){p.line(t.pts,'#9db9ff',5,t.k==='line'?[]:[2,12]);p.line(d.p,INK,7)}
        else t.dots.forEach((q,j)=>p.dot(q,on?13:8,on?(t.k!=='ring'&&j===0?HOT:'#ff9c8b'):'#d8cfe0'));
      });
      done.forEach((d,i)=>{const t=T[i],e=t.k==='ring'?[t.pts.reduce((a,q)=>a+q[0],0)/t.pts.length,t.pts.reduce((a,q)=>a+q[1],0)/t.pts.length+9]:[(t.pts[t.pts.length-1][0]+38>970?970:t.pts[t.pts.length-1][0]+38),t.pts[t.pts.length-1][1]-14];p.text(d.r.score,e,d.r.score>=85?BLUE:d.r.score>=60?'#6b3f66':'#c92f1c')});
      if(now)p.line(now,INK,7);
    };
    const upd=()=>{
      undo.disabled=!done.length;const all=done.length===T.length;ok.disabled=!all;redo.hidden=!all;
      const m={};for(const k of['aim','shape','flow'])m[k]=avg((all?done:done.slice(-1)).map(d=>d.r[k]));
      const left=T.length-done.length;
      msg.textContent=!done.length?`${T.length} strokes to go`:(all?`Average ${avg(done.map(d=>d.r.score))}. `:`${left} to go. `)+tipFor(m,T[done.length-1].k,T[0].show);
    };
    pad=new Pad(stage,{paint,end:p=>{
      if(done.length>=T.length)return;
      if(lengthOf(p)<30){msg.textContent='That was only a tap. Draw the whole stroke.';return}
      const t=T[done.length],r=scoreStroke(p,t);done.push({p,r});upd()}});
    undo.onclick=()=>{done.pop();upd();pad.draw()};
    redo.onclick=()=>{pad.close();drill(s)};
    ok.onclick=()=>{for(const d of done){marks.push(d.r);Store.state.top=Math.max(Store.state.top||0,d.r.score)}next()};
  }
  function bezier(s){
    const t=s.make()[0],[p0,,,p3]=t.c,c=[p0,[p0[0]+150,p0[1]],[p3[0]-150,p3[1]],p3];let grab=0,r=null,off=[0,0];
    if(s===D.pen3){c[1]=[p0[0]+150,p0[1]-20];c[2]=[p3[0]-150,p3[1]+20]}
    const[stage,msg,undo,redo,ok]=frame(s,'Drag a blue handle');undo.hidden=true;ok.disabled=false;ok.textContent='Check';
    const mine=()=>along(u=>bezAt(c,u));
    pad=new Pad(stage,{
      paint:p=>{p.line(t.pts,'#c9bfd4',16);p.line(mine(),INK,7);
        if(r){p.line([p0,t.c[1]],'#9db9ff',3,[4,10]);p.line([p3,t.c[2]],'#9db9ff',3,[4,10])}
        for(const[a,h]of[[c[0],c[1]],[c[3],c[2]]]){p.line([a,h],BLUE,4);p.dot(h,20,BLUE);p.dot(h,9,'#fff');p.dot(a,13,HOT)}},
      start:p=>{if(r)return false;const d1=dist(p,c[1]),d2=dist(p,c[2]);grab=d1<d2?1:2;if(Math.min(d1,d2)>30/pad.k+30){grab=0;return false}off=[c[grab][0]-p[0],c[grab][1]-p[1]]},
      move:p=>{c[grab]=[Math.max(20,Math.min(980,p[0]+off[0])),Math.max(20,Math.min(730,p[1]+off[1]))];msg.textContent=''}});
    ok.onclick=()=>{
      if(!r){r=scoreBezier(mine(),t.pts);msg.textContent=`${r.score}. `+(r.score>=85?'Two points, one clean curve.':TIPS.shape.bez+' The dashed lines show one answer.');ok.textContent='Continue';redo.hidden=false;pad.draw()}
      else{marks.push(r);next()}};
    redo.onclick=()=>{pad.close();bezier(s)};
  }
  let photo=null,art=[];
  function doodle(){
    art=[];photo=null;let col=INK,fill=false,w=8;
    const cols=[INK,HOT,'#ffb21a',BLUE,'#1fa37a','#ffffff'],names=['Plum','Red','Yellow','Blue','Green','White'];
    step.innerHTML=`<div class="ask"><h2>${L.check?'Draw a mug':'Now play'}</h2><p>${L.doodle}${L.check?'':' No score here.'}</p></div><div class="stage"></div>
    <div class="foot"><div class="tools"><button data-t="0" aria-pressed="true">Line</button><button data-t="1" aria-pressed="false">Shape</button>${cols.map((c,i)=>`<button class="sw" style="background:${c}" data-c="${c}" aria-label="${names[i]}" aria-pressed="${!i}"></button>`).join('')}<button id="thick" aria-pressed="false">Thick</button><button id="un" disabled>Undo</button>${L.check?'<label class="file" style="min-height:44px">Use a photo<input type="file" id="photo" accept="image/*"></label>':''}</div><span class="msg" aria-live="polite"></span><button class="go" id="ok">Skip</button></div>`;
    const ok=$('#ok'),un=$('#un'),msg=step.querySelector('.msg');
    const upd=()=>{un.disabled=!art.length;ok.textContent=art.length||photo?'Done':'Skip';if(L.check)ok.disabled=!(art.length||photo)};upd();
    pad=new Pad(step.querySelector('.stage'),{paint:(p,now)=>{p.ink(art);if(now)p.ink([{p:now,c:col,w,fill}])},end:p=>{if(lengthOf(p)<4)p=[p[0],[p[0][0]+1,p[0][1]]];art.push({p:thin(p).map(q=>q.slice(0,2).map(Math.round)),c:col,w,fill});upd()}});
    step.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{col=b.dataset.c;step.querySelectorAll('[data-c]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
    step.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{fill=b.dataset.t==='1';step.querySelectorAll('[data-t]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(fill)msg.textContent='Draw an outline. It closes and fills itself.';else msg.textContent=''});
    $('#thick').onclick=e=>{w=w===8?22:8;e.target.setAttribute('aria-pressed',w===22)};
    un.onclick=()=>{art.pop();upd();pad.draw()};
    $('#photo')?.addEventListener('change',e=>{photo=e.target.files[0]||null;msg.textContent=photo?window.claude?.use?'Photo ready. It is used for feedback only and is not saved.':'Photo noted. Photos are not saved.':'';upd()});
    ok.onclick=()=>{if(art.length)Store.addShot(L.check?'Checkpoint mug':L.name,art);next()};
  }
  async function picture(){ // the drawing as an image for Claude to look at
    const c=document.createElement('canvas'),x=c.getContext('2d');
    if(photo){const u=URL.createObjectURL(photo),i=new Image();i.src=u;await i.decode();const k=Math.min(1,1200/Math.max(i.width,i.height));c.width=i.width*k;c.height=i.height*k;x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u)}
    else{c.width=VW;c.height=VH;x.fillStyle='#fff';x.fillRect(0,0,VW,VH);x.lineCap=x.lineJoin='round';Pad.prototype.ink.call({x,line:Pad.prototype.line},art)}
    return new Promise(r=>c.toBlob(r,'image/jpeg',.88));
  }
  function finish(){
    const score=avg(marks.map(m=>m.score)),m={},pass=!L.check||score>=L.check;
    for(const k of['aim','shape','flow']){const v=marks.map(x=>x[k]).filter(v=>v!=null);if(v.length)m[k]=avg(v)}
    const stars=starsFor(score),xp=Store.log(L.id,{score,stars,m,pass}),st=streak(Store.state.days);
    card(`<div class="stars" role="img" aria-label="${stars} of 3 stars">${[1,2,3].map(i=>star(i<=stars)).join('')}</div>
      <h2>${L.check?(pass?'Unit 1 passed':'Almost there'):L.name+' done'}</h2>
      <p>${pass?'':`You averaged ${score}. You need ${L.check} to pass, so try the drills again when you are ready. `}You earned ${xp} XP. Your streak is ${st.n} day${st.n===1?'':'s'}.</p>
      <div>${[['aim','Aim'],['shape','Shape'],['flow','Flow']].filter(([k])=>m[k]!=null).map(([k,n])=>`<div class="bar"><div><span>${n}</span><span>${m[k]}</span></div><i style="background:var(--card)"><u style="width:${m[k]}%"></u></i></div>`).join('')}</div>
      ${L.check&&window.claude?.use?'<div id="coach"><button class="ghost" id="askC">Get feedback from Claude</button><p id="fb" style="white-space:pre-line;margin-top:12px" aria-live="polite"></p></div>':''}`,'Finish',leave);
    if($('#askC'))$('#askC').onclick=coach;
  }
  async function coach(){
    const b=$('#askC'),out=$('#fb');b.disabled=true;out.textContent='Looking at your mug…';
    try{
      const sample=await Promise.race([window.claude?.use?window.claude.use('sample'):null,new Promise(r=>setTimeout(r,15000,null))]);
      if(!sample||!(await sample.limits()).images)throw{code:'none'};
      const v=await sample.json('You are a drawing tutor for an adult beginner heading toward flat vector art. The image is their drawing of a mug seen from the side: ellipse rim, straight sides, C-curve handle. Judge only what is visible. If it is not a mug or is unclear, say so kindly in "strength". Be specific and honest, no flattery. Reply as JSON: {"strength": one sentence naming one thing that works and where, "fix": one or two sentences naming the single most useful change and how to do it}.',{images:[await picture()]});
      out.textContent=`What works: ${v.strength}\n\nWork on next: ${v.fix}`;b.hidden=true;
    }catch(e){out.textContent=e?.code==='none'?'Claude feedback is not available in this view. Your score is saved.':e?.code==='rate_limited'?'Claude is busy. Wait a minute, then try again.':'Feedback did not come through. Your score is saved, and you can try again.';b.disabled=false}
  }
  show();
}

// ---------- gallery ----------
function gallery(){
  const g=$('#gallery'),list=Store.shots;g.hidden=false;$('#home').inert=true;
  const day=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
  const fig=(s,cap)=>{let ink=[];try{ink=JSON.parse(s.ink)}catch{}return`<figure><div class="sheet">${inkSVG(ink)}</div><figcaption><span>${cap?cap+': ':''}${esc(s.title)}, ${esc(day(s.t))}</span>${cap?'':`<button data-id="${esc(s.id)}">Delete</button>`}</figcaption></figure>`};
  g.innerHTML=`<div class="bartop"><button class="x" aria-label="Close gallery">×</button><h2>Gallery</h2></div><div class="body">${!list.length?'<div class="mid"><h2>Nothing here yet</h2><p>The drawing at the end of each lesson lands here, so you can look back at where you started.</p></div>':''}${list.length>1?`<div class="shots">${fig(list[list.length-1],'Then')}${fig(list[0],'Now')}</div>`:''}<div class="shots">${list.map(s=>fig(s)).join('')}</div></div>`;
  g.querySelector('.x').onclick=()=>{g.hidden=true;g.innerHTML='';$('#home').inert=false};
  g.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{if(b.dataset.sure){Store.dropShot(b.dataset.id);gallery()}else{b.dataset.sure=1;b.textContent='Tap again to delete'}});
}
$('#openGallery').onclick=gallery;
// Outside Claude there is no account to save to, so offer a backup file and an offline copy.
if(!window.claude?.use){
  $('#backup').hidden=false;
  $('#save').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({app:KEY,state:Store.state,shots:Store.shots})],{type:'application/json'})),a=el(`<a download="one-good-line-${today()}.json"></a>`);a.href=u;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
  $('#load').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const b=JSON.parse(await f.text());if(b.app!==KEY||typeof b.state?.days!=='object')throw 0;Store.restore(b);$('#backMsg').textContent='Progress restored.'}
    catch{$('#backMsg').textContent='That file is not a One Good Line backup.'}
  };
  if('serviceWorker'in navigator&&location.protocol==='https:'||location.hostname==='127.0.0.1')navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.storage?.persist?.().catch(()=>{});
}
Store.listen=home;home();Store.connect();
}
