// STORE: everything worth remembering. Saves on this device at once, then to the account.
// Streak, XP and badges are worked out from these facts, never stored, so they cannot drift.
const KEY='oneGoodLine.v1',GKEY=KEY+'.gallery';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}};
const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return iso(new Date(y,m-1,d+n,12))};
const today=()=>iso(new Date());
const blank=()=>({days:{},lessons:{},top:0});
// Two devices can both have news. Keep the best of each.
function merge(a,b){
  const o={days:{...a.days},lessons:{...a.lessons},top:Math.max(a.top||0,b.top||0)};
  for(const[d,x]of Object.entries(b.days||{}))o.days[d]=Math.max(o.days[d]||0,x);
  for(const[id,l]of Object.entries(b.lessons||{})){const m=o.lessons[id];
    o.lessons[id]=!m?l:{...((l.t||0)>(m.t||0)?l:m),stars:Math.max(l.stars,m.stars),best:Math.max(l.best,m.best),pass:!!(l.pass||m.pass)}}
  return o;
}
const same=(a,b)=>{const f=v=>v&&typeof v==='object'?Object.keys(v).sort().map(k=>[k,f(v[k])]):v;return JSON.stringify(f(a))===JSON.stringify(f(b))};
// Two free missed days in any 14. A frozen day holds the streak but does not add to it.
function streak(days,now=today()){
  const on=Object.keys(days).filter(d=>d<=now).sort(),ice=[];let n=0,best=0;
  if(on.length)for(let d=on[0];d<=now;d=addDays(d,1)){
    if(days[d]){n++;best=Math.max(best,n)}
    else if(d<now&&n){if(ice.filter(i=>i>addDays(d,-14)).length<2)ice.push(d);else n=0}
  }
  return{n,best,ice,left:2-ice.filter(i=>i>addDays(now,-14)).length,done:!!days[now]};
}
const Store={
  state:merge(blank(),read(KEY,blank())),shots:read(GKEY,[]),listen:()=>{},status:'Saved on this device',
  save(){keep(KEY,this.state);this.push();this.listen()},
  log(id,r){ // r: score, stars, metrics, pass
    const s=this.state,old=s.lessons[id],xp=(old?5:10)+r.stars*5,d=today();
    s.days[d]=(s.days[d]||0)+xp;
    if(id!=='warm')s.lessons[id]={stars:Math.max(r.stars,old?.stars||0),best:Math.max(r.score,old?.best||0),m:r.m,pass:!!(r.pass||old?.pass),t:Date.now()};
    this.save();return xp;
  },
  restore(b){ // adds a backup to what is here, never erases
    const have=new Set(this.shots.map(x=>x.id));
    this.state=merge(this.state,b.state);
    this.shots=[...this.shots,...(b.shots||[]).filter(x=>x&&!have.has(x.id)).map(x=>({...x,sent:false}))].sort((a,b)=>b.t-a.t);
    keep(GKEY,this.shots);this.save();
  },
  addShot(title,ink){
    const x={id:'g'+Date.now(),title,t:Date.now(),ink:JSON.stringify(ink),sent:false};
    this.shots.unshift(x);keep(GKEY,this.shots);this.pushShots();
  },
  dropShot(id){this.shots=this.shots.filter(x=>x.id!==id);keep(GKEY,this.shots);if(this.db)this.db.doc(this.shotPath+'/'+id).delete().catch(()=>{})},
  async connect(){
    try{
      if(!window.claude?.use)return;
      const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
      const id=user&&await user.id();if(!db||!id)return;
      this.db=db;this.path='data/users/'+id+'/progress';this.shotPath='data/users/'+id+'/lists/gallery';
      db.doc(this.path).onSnapshot(s=>{
        const far=s.exists?s.data():blank();
        this.state=merge(this.state,far);keep(KEY,this.state);
        if(!s.metadata?.fromCache){this.ready=true;this.far=far;this.push()}
        this.listen();
      },()=>this.fail());
      db.collection(this.shotPath).onSnapshot(s=>{
        if(s.metadata?.fromCache)return;
        const far=s.docs.map(d=>({...d.data(),id:d.id,sent:true})),ids=new Set(far.map(x=>x.id));
        this.shots=[...far,...this.shots.filter(x=>!x.sent&&!ids.has(x.id))].sort((a,b)=>b.t-a.t);
        keep(GKEY,this.shots);this.pushShots();this.listen();
      },()=>this.fail());
    }catch{this.fail()}
  },
  fail(){this.status='Saved on this device. Account saving is unavailable right now.';this.listen()},
  async push(){
    if(!this.ready||this.busy)return;
    if(same(this.state,this.far)){this.status='Saved to your account';this.listen();return}
    this.busy=true;const copy=JSON.parse(JSON.stringify(this.state));let ok=true;
    try{await this.db.doc(this.path).set(copy);this.far=copy}catch{ok=false;this.fail()}
    this.busy=false;if(ok)this.push();
  },
  async pushShots(){
    if(!this.db||this.sending)return;this.sending=true;
    for(const x of this.shots.filter(x=>!x.sent))try{await this.db.doc(this.shotPath+'/'+x.id).set({title:x.title,t:x.t,ink:x.ink});x.sent=true}catch{break}
    this.sending=false;keep(GKEY,this.shots);
  }
};
