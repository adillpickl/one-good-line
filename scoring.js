// SCORING: pure maths. Takes a stroke and the ideal it was aiming at, returns 0-100 marks.
// All coordinates are on a virtual 1000 x 750 sheet, so scores match on any screen size.
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clamp=v=>Math.max(0,Math.min(1,v));
// full marks up to `good`, zero at `bad`
const grade=(v,good,bad)=>clamp(1-(v-good)/(bad-good));
const lengthOf=p=>{let s=0;for(let i=1;i<p.length;i++)s+=dist(p[i-1],p[i]);return s};
function resample(p,n){
  const total=lengthOf(p),out=[p[0].slice(0,2)];let i=1,run=0;
  for(let k=1;k<n;k++){
    const want=total*k/(n-1);
    while(i<p.length-1&&run+dist(p[i-1],p[i])<want){run+=dist(p[i-1],p[i]);i++}
    const d=dist(p[i-1],p[i])||1,t=clamp((want-run)/d);
    out.push([p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t]);
  }
  return out;
}
// total = all bending, net = bending that adds up. Wobble shows as extra total.
function turning(p){
  let total=0,net=0;
  for(let i=1;i<p.length-1;i++){
    let d=Math.atan2(p[i+1][1]-p[i][1],p[i+1][0]-p[i][0])-Math.atan2(p[i][1]-p[i-1][1],p[i][0]-p[i-1][0]);
    while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
    total+=Math.abs(d);net+=d;
  }
  return{total,net:Math.abs(net)};
}
const nearest=(a,B)=>Math.min(...B.map(b=>dist(a,b)));
// average gap measured both ways, so missing part of the shape also costs marks
const gap=(A,B)=>(A.reduce((s,a)=>s+nearest(a,B),0)/A.length+B.reduce((s,b)=>s+nearest(b,A),0)/B.length)/2;

function scoreStroke(raw,target){
  let p=raw;const T=target.pts,L=lengthOf(T);
  const closed=target.k==='ring';
  if(!closed&&target.show!=='start'&&dist(p[0],T[0])>dist(p[p.length-1],T[0]))p=[...p].reverse();
  const loops=closed?Math.max(1,Math.round(lengthOf(p)/L)):1;
  const s=resample(p,closed?36*loops:26),turn=turning(s);
  let aim,shape,wobble;
  if(target.k==='line'){
    const a=s[0],b=s[s.length-1],len=dist(a,b)||1;
    const bend=Math.max(...s.map(q=>Math.abs((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))/len))/len;
    shape=grade(bend,.008,.07);
    if(target.show==='start'){
      let e=Math.abs(Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(T[T.length-1][1]-T[0][1],T[T.length-1][0]-T[0][0]));
      if(e>Math.PI)e=2*Math.PI-e;
      aim=grade(e*57.3,1.5,15)*.8+grade(dist(a,T[0]),10,70)*.2;
      if(len<L*.5)aim*=len/(L*.5);
    }else aim=grade((dist(a,T[0])+dist(b,T[T.length-1]))/2,8,60);
    wobble=turn.total;
  }else if(closed){
    aim=turn.net>7?1:grade(dist(p[0],p[p.length-1]),14,110);
    shape=grade(gap(s,T),4,Math.max(22,L*.026));
    wobble=turn.total-turn.net;
  }else{
    aim=grade((dist(p[0],T[0])+dist(p[p.length-1],T[T.length-1]))/2,8,60);
    shape=grade(gap(s,T),4,28);
    wobble=Math.max(0,turn.total-turning(resample(T,26)).total);
  }
  const flow=grade(wobble,.45,3.2);
  const m={aim:Math.round(aim*100),shape:Math.round(shape*100),flow:Math.round(flow*100)};
  // a smooth stroke in the wrong place should not pass, so a very weak aim or shape drags the whole mark down
  const weak=Math.min(1,.4+Math.min(m.aim,m.shape)/80);
  return{...m,score:Math.round((m.aim*.35+m.shape*.4+m.flow*.25)*weak)};
}
const scoreBezier=(mine,want)=>{const s=Math.round(grade(gap(mine,want),3,42)*100);return{shape:s,score:s}};
const TIPS={
  aim:{line:'Look at the finish dot, not your pencil tip.',angle:'Check the angle against the line above before you commit.',ring:'Go round a second time without lifting. It closes the gap.',curve:'Land on the last dot. Rehearse the move in the air first.'},
  shape:{line:'It bowed a little. Lock your wrist and swing from the elbow or shoulder.',ring:'Touch all four dots. Think of a rounded path, not four corners.',curve:'Spread the bend evenly along the whole curve.',bez:'Drag a handle further to push the curve out. Its angle sets the direction.'},
  flow:{line:'Some wobble. Go a bit faster and trust the stroke.',ring:'Keep one steady speed all the way round.',curve:'Some wobble. Draw it in one quick, relaxed sweep.'}
};
function tipFor(avg,k,show){
  const worst=['aim','shape','flow'].filter(x=>avg[x]!=null).sort((a,b)=>avg[a]-avg[b])[0];
  if(avg[worst]>=88)return'Clean work. Try the next one slightly faster.';
  return TIPS[worst][worst==='aim'&&show==='start'?'angle':k]||TIPS[worst].curve;
}
const starsFor=s=>s>=85?3:s>=68?2:1;
