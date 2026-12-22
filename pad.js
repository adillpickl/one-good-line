// PAD: the sheet you draw on. Turns pencil, finger or mouse into strokes.
const VW=1000,VH=750;
function smooth(p){ // points -> one clean SVG path
  if(p.length<3)return'M'+p.map(q=>q[0]+' '+q[1]).join('L');
  let d=`M${p[0][0]} ${p[0][1]}`;
  for(let i=1;i<p.length-1;i++)d+=`Q${p[i][0]} ${p[i][1]} ${(p[i][0]+p[i+1][0])/2} ${(p[i][1]+p[i+1][1])/2}`;
  const e=p[p.length-1];return d+`L${e[0]} ${e[1]}`;
}
function thin(p,tol=1.2){ // drop points that do not change the line
  if(p.length<3)return p;
  const a=p[0],b=p[p.length-1],l=dist(a,b);let k=0,m=0;
  for(let i=1;i<p.length-1;i++){const d=l?Math.abs((b[0]-a[0])*(p[i][1]-a[1])-(b[1]-a[1])*(p[i][0]-a[0]))/l:dist(a,p[i]);if(d>m){m=d;k=i}}
  return m<tol?[a,b]:[...thin(p.slice(0,k+1),tol).slice(0,-1),...thin(p.slice(k),tol)];
}
let penSeen=false; // once a stylus is used, touches are treated as a resting palm
class Pad{
  constructor(host,{paint,start,move,end}){
    this.c=document.createElement('canvas');host.append(this.c);this.x=this.c.getContext('2d');
    this.paint=paint;this.now=null;this.pid=null;
    const c=this.c,at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left-this.ox)/this.k,(e.clientY-r.top-this.oy)/this.k]};
    for(const t of['touchstart','touchmove'])c.addEventListener(t,e=>e.preventDefault(),{passive:false});
    c.addEventListener('pointerdown',e=>{
      if(e.pointerType==='pen'&&!penSeen){penSeen=true;this.pid=null}
      if(this.pid!==null||(e.pointerType==='touch'&&penSeen)||e.button>0)return;
      this.pid=e.pointerId;try{c.setPointerCapture(e.pointerId)}catch{}
      const p=at(e);if(start&&start(p)===false){this.pid=null;return}
      this.now=[p];this.draw();
    });
    c.addEventListener('pointermove',e=>{
      if(e.pointerId!==this.pid)return;
      let ev=e.getCoalescedEvents?.()||[];if(!ev.length)ev=[e];
      for(const q of ev){const p=at(q);if(dist(p,this.now[this.now.length-1])>1.5)this.now.push(p)}
      move?.(at(e));this.draw();
    });
    const stop=ok=>e=>{if(e.pointerId!==this.pid)return;const s=this.now;this.pid=null;this.now=null;if(ok&&s)end?.(s);this.draw()};
    c.addEventListener('pointerup',stop(true));c.addEventListener('pointercancel',stop(false));
    this.ro=new ResizeObserver(()=>this.fit());this.ro.observe(host);this.fit();
  }
  fit(){
    const r=this.c.getBoundingClientRect(),d=Math.min(3,window.devicePixelRatio||1);if(!r.width)return;
    this.c.width=r.width*d;this.c.height=r.height*d;this.d=d;
    this.k=Math.min(r.width/VW,r.height/VH);this.ox=(r.width-VW*this.k)/2;this.oy=(r.height-VH*this.k)/2;this.draw();
  }
  draw(){
    if(!this.k)return;const x=this.x;
    x.setTransform(1,0,0,1,0,0);x.fillStyle='#fff';x.fillRect(0,0,this.c.width,this.c.height);
    x.setTransform(this.k*this.d,0,0,this.k*this.d,this.ox*this.d,this.oy*this.d);x.lineCap=x.lineJoin='round';
    this.paint(this,this.now);
  }
  line(p,color,w,dash=[]){const x=this.x;x.strokeStyle=color;x.lineWidth=w;x.setLineDash(dash);x.stroke(new Path2D(smooth(p)));x.setLineDash([])}
  dot(p,r,color){const x=this.x;x.fillStyle=color;x.beginPath();x.arc(p[0],p[1],r,0,7);x.fill()}
  text(t,p,color,size=26){const x=this.x;x.fillStyle=color;x.font=`700 ${Math.max(size,13/this.k)}px Figtree,sans-serif`;x.textAlign='center';x.fillText(t,p[0],p[1])}
  ink(list){for(const s of list){if(s.fill){this.x.fillStyle=s.c;this.x.fill(new Path2D(smooth(s.p)+'Z'))}else this.line(s.p,s.c,s.w)}}
  close(){this.ro.disconnect()}
}
const inkSVG=list=>`<svg viewBox="0 0 ${VW} ${VH}">${list.map(s=>{const c=/^#[0-9a-f]{6}$/i.test(s.c)?s.c:'#2a1440',d=smooth(s.p.map(q=>[+q[0]||0,+q[1]||0]));return s.fill?`<path d="${d}Z" fill="${c}"/>`:`<path d="${d}" fill="none" stroke="${c}" stroke-width="${+s.w||6}" stroke-linecap="round" stroke-linejoin="round"/>`}).join('')}</svg>`;
