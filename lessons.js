// LESSONS: content only. To add a lesson, add an object here; the app builds the screens.
const rnd=(a,b)=>a+Math.random()*(b-a);
const along=(f,n=60)=>Array.from({length:n+1},(_,i)=>f(i/n));
const LN=(a,b,show)=>({k:'line',show,pts:[a,b],dots:show==='start'?[a]:[a,b]});
// circular-looking arc from a to b, rising h to the left of travel
const ARC=(a,b,h)=>{const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,l=dist(a,b),nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;
  const r=(l*l/4+h*h)/(2*h),cx=mx+nx*(h-r),cy=my+ny*(h-r),A=Math.atan2(a[1]-cy,a[0]-cx),half=2*Math.atan2(2*Math.abs(h),l),s=Math.sign(h);
  const pts=along(t=>[cx+Math.abs(r)*Math.cos(A+s*2*half*t),cy+Math.abs(r)*Math.sin(A+s*2*half*t)]);
  return{k:'curve',pts,dots:[pts[0],pts[30],pts[60]]}};
const WAVE=(x,y,w,h,waves)=>{const pts=along(t=>[x+w*t,y-h*Math.sin(t*waves*2*Math.PI)],80),q=waves*4;
  return{k:'curve',pts,dots:Array.from({length:q+1},(_,i)=>i).filter(i=>i%2||i===0||i===q).map(i=>pts[Math.round(80*i/q)])}};
const RING=(cx,cy,rx,ry,rot=0)=>{const f=t=>{const a=t*2*Math.PI,x=rx*Math.cos(a),y=ry*Math.sin(a);return[cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)]};
  const pts=along(f,72);return{k:'ring',pts,dots:[0,18,36,54].map(i=>pts[i])}};
const bezAt=(c,t)=>{const u=1-t;return[0,1].map(i=>u*u*u*c[0][i]+3*u*u*t*c[1][i]+3*u*t*t*c[2][i]+t*t*t*c[3][i])};
const BEZ=c=>({k:'bez',c,pts:along(t=>bezAt(c,t))});

const D={ // drills, shared by lessons, warm-ups and checkpoints. Each call gives fresh positions.
  hops:{title:'Short hops',ask:'Join each pair of dots with one quick stroke.',make:()=>[0,1,2,3,4].map(i=>{const x=rnd(200,330),y=115+i*130;return LN([x,y],[x+rnd(300,420),y+rnd(-25,25)])})},
  reach:{title:'Long reach',ask:'Longer lines need your elbow. Rehearse in the air, then go.',make:()=>[0,1,2,3].map(i=>LN([90,130+i*160+rnd(-40,40)],[910,130+i*160+rnd(-60,60)]))},
  spokes:{title:'Every direction',ask:'Start at the middle dot and pull each line outward.',make:()=>{const o=rnd(0,.5);return[0,1,2,3,4,5,6].map(i=>{const a=o+i*2*Math.PI/7;return LN([500+50*Math.cos(a),375+50*Math.sin(a)],[500+320*Math.cos(a),375+320*Math.sin(a)])})}},
  hatch:{title:'Match the angle',ask:'Start on each dot. Keep every line parallel to the blue one.',make:()=>{const s=rnd(-150,150),y=i=>150+i*95+(s<0?90:-60);return[0,1,2,3,4].map(i=>({...LN([180,y(i+1)],[820,y(i+1)+s*.8],'start'),ref:[[180,y(0)],[820,y(0)+s*.8]]}))}},
  steep:{title:'Steep hatch',ask:'Same idea, steeper. Pull each line down from its dot.',make:()=>{const s=rnd(-120,120);return[0,1,2,3,4].map(i=>({...LN([300+i*110,120],[300+i*110+s,630],'start'),ref:[[190,120],[190+s,630]]}))}},
  boxes:{title:'Flat boxes',ask:'Four separate strokes per box. Crisp corners, no rounding.',make:()=>[[130,rnd(170,230),310,rnd(260,360)],[580,rnd(130,200),290,rnd(340,430)]].flatMap(([x,y,w,h])=>[LN([x,y],[x+w,y]),LN([x+w,y],[x+w,y+h]),LN([x,y+h],[x+w,y+h]),LN([x,y],[x,y+h])])},
  arcs:{title:'Shallow arcs',ask:'Sweep through all three dots without stopping at the middle.',make:()=>[0,1,2,3].map(i=>ARC([200,180+i*150],[800,180+i*150],rnd(45,95)*(i%2?-1:1)))},
  bowls:{title:'Deep curves',ask:'These bend more. Keep the bend even from start to end.',make:()=>[ARC([120,330],[430,330],rnd(110,150)),ARC([570,330],[880,330],rnd(110,150)),ARC([120,450],[430,450],-rnd(110,150)),ARC([570,450],[880,450],-rnd(110,150))]},
  rainbow:{title:'Rainbow',ask:'Nest each arc inside the last with an even gap.',make:()=>[380,300,220,140].map(r=>ARC([500-r,600],[500+r,600],r*.98))},
  waves:{title:'Gentle S',ask:'One stroke through every dot. The bend flips halfway.',make:()=>[0,1,2,3].map(i=>WAVE(200,150+i*150,600,rnd(35,60)*(i%2?-1:1),1))},
  tall:{title:'Tall S',ask:'Bigger swing. Let your whole forearm move.',make:()=>[WAVE(110,240,340,rnd(100,130),1),WAVE(550,240,340,-rnd(100,130),1),WAVE(110,540,340,-rnd(80,110),1),WAVE(550,540,340,rnd(80,110),1)]},
  ribbon:{title:'Ribbon',ask:'Two waves in one breath. Keep both the same size.',make:()=>[0,1,2].map(i=>WAVE(100,190+i*185,800,rnd(50,75),2))},
  circles:{title:'Circles',ask:'Touch all four dots. You can go round twice without lifting.',make:()=>[[250,220,125],[700,235,170],[260,560,90],[700,580,112]].map(([x,y,r])=>{r*=rnd(.88,1.08);return RING(x,y,r,r)})},
  ovals:{title:'Ellipses',ask:'Rounded at the ends, never pointed. Think of a cup rim.',make:()=>[70,105,140].map((ry,i)=>RING(500,[130,330,590][i],rnd(230,290),ry*rnd(.85,1)))},
  tilts:{title:'Tilted ellipses',ask:'Same shape, leaning. Turn your forearm, not just your wrist.',make:()=>[RING(240,240,170,80,rnd(.3,.7)),RING(730,240,170,80,-rnd(.3,.7)),RING(270,560,150,60,-rnd(.2,.5)),RING(730,560,150,90,rnd(.4,.8))]},
  pen1:{title:'Bend it',ask:'Drag the two round handles until your line sits on the grey one.',make:()=>[BEZ([[180,520],[rnd(200,300),rnd(170,260)],[rnd(700,800),rnd(170,260)],[820,520]])]},
  pen2:{title:'Flip it',ask:'Now an S. Pull the handles to opposite sides.',make:()=>[BEZ([[160,380],[rnd(330,430),rnd(60,140)],[rnd(570,670),rnd(610,690)],[840,380]])]},
  pen3:{title:'Lean it',ask:'Uneven handles make a leaf edge. Match it with only two points.',make:()=>[BEZ([[220,620],[rnd(150,240),rnd(240,330)],[rnd(480,580),rnd(120,180)],[800,130]])]},
  leaf:{title:'Leaf, by hand',ask:'Two clean curves and a centre line. That is a finished flat leaf.',make:()=>[ARC([200,560],[800,190],rnd(120,160)),ARC([200,560],[800,190],-rnd(120,160)),LN([200,560],[800,190])]}
};
const S=(d,x='')=>`<path d="${d}" fill="none" stroke="#2a1440" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const pic=(s,h=190)=>`<svg viewBox="0 0 400 ${h}" aria-hidden="true">${s}</svg>`;
const dot=(x,y,c='#ff4b2e')=>`<circle cx="${x}" cy="${y}" r="9" fill="${c}"/>`;
const note=(x,y,t)=>`<text x="${x}" y="${y}" font-family="Figtree,sans-serif" font-size="17" font-weight="600" fill="#6b3f66">${t}</text>`;
const LESSONS=[
 {id:'u1l1',name:'Straight lines',sub:'Ghost it, then commit',icon:'M8 38L38 8',
  idea:['Speed beats care','Slow lines wobble. Hover over the path a few times, then draw it in one quick stroke. A clean line that misses slightly looks better than a shaky one that lands.'],
  demo:pic(note(30,38,'Slow and careful')+S('M30 70q15-12 30 0t28 3 30-8 28 9 32-5 30 6 28-8 32 6 30-5 40 4')+note(30,118,'Rehearsed, then quick')+S('M30 152L370 146')),
  quiz:['Which side of the roof was drawn with confidence?',pic(S('M40 150L200 40')+S('M200 40L360 150','opacity=".18"')),pic(S('M40 150q14-22 28-20t26-24 30-14 26-26 22-10 28-16')+S('M200 40L360 150','opacity=".18"')),0,'One smooth stroke, even at a steep angle. The other was corrected as it went.'],
  drills:['hops','reach','spokes'],doodle:'Draw a city skyline using only straight lines.'},
 {id:'u1l2',name:'Parallel lines',sub:'Keep angles matching',icon:'M8 14H38M8 24H38M8 34H38',
  idea:['Copy the angle, not the line','Flat art looks tidy because its edges agree with each other. Before each stroke, glance at the line next to it and match its tilt.'],
  demo:pic([0,1,2,3].map(i=>S(`M50 ${40+i*34}L350 ${28+i*34}`)).join('')),
  quiz:['Which set stays parallel?',pic(S('M50 40L350 60M50 90L350 85M50 140L350 160')),pic(S('M50 40L350 60M50 90L350 110M50 140L350 160')),1,'Every line in this set has the same tilt, so the gaps stay even.'],
  drills:['hatch','steep','boxes'],doodle:'Draw a bookshelf. Match the angles of the shelves and the books.'},
 {id:'u1l3',name:'C-curves',sub:'One even bend',icon:'M10 36Q23 2 38 36',
  idea:['One curve, one bend','A good curve bends the same amount all the way along. Flat spots and sudden corners are what make a curve look lumpy.'],
  demo:pic(S('M50 150C90 30 310 30 350 150')+dot(50,150)+dot(200,60)+dot(350,150)),
  quiz:['Which curve would you use in a logo?',pic(S('M50 150C90 30 310 30 350 150')),pic(S('M50 150L90 85Q110 55 170 58L240 60Q290 60 312 95L350 150')),0,'Its bend is even. The other has flat stretches joined by corners.'],
  drills:['arcs','bowls','rainbow'],doodle:'Draw an umbrella or a mushroom from C-curves.'},
 {id:'u1l4',name:'S-curves',sub:'Change direction smoothly',icon:'M6 30C16 0 30 46 40 16',
  idea:['Two bends, no corner','An S-curve is two C-curves that hand over in the middle. Keep moving through the flip. If you slow down there, you get a kink.'],
  demo:pic(S('M40 95C120 -30 280 220 360 95')+dot(200,95)+note(214,82,'the flip')),
  quiz:['Which one flips without a kink?',pic(S('M40 95Q120 0 200 95L210 110Q290 190 360 95L350 105')),pic(S('M40 95C120 -30 280 220 360 95')),1,'The bend fades out, then fades in the other way.'],
  drills:['waves','tall','ribbon'],doodle:'Draw a swan, a snake or a wisp of steam using S-curves.'},
 {id:'u1l5',name:'Circles and ellipses',sub:'Close the loop',icon:'M23 8A15 15 0 1 0 23.1 8',
  idea:['Go round twice','Draw the loop two times without lifting. The second pass smooths out the first, and there is no awkward join where you started.'],
  demo:pic(`<ellipse cx="200" cy="95" rx="120" ry="62" fill="none" stroke="#2a1440" stroke-width="6"/><ellipse cx="202" cy="94" rx="116" ry="65" fill="none" stroke="#2a1440" stroke-width="4" opacity=".6"/>`),
  quiz:['Which is a true ellipse?',pic(S('M60 95Q200 0 340 95Q200 190 60 95Z')),pic('<ellipse cx="200" cy="95" rx="140" ry="55" fill="none" stroke="#2a1440" stroke-width="7"/>'),1,'An ellipse is round at its ends. The other is a lens with two points.'],
  drills:['circles','ovals','tilts'],doodle:'Stack ellipses and circles into a potted plant, a snowman or a teapot.'},
 {id:'u1l6',name:'Curves with two points',sub:'Your first pen tool',icon:'M8 36C8 8 38 8 38 36M8 36V14M38 36V14',
  idea:['Fewer points, smoother curves','Vector apps store a curve as two anchor points with handles. The handle’s angle sets where the curve heads. Its length sets how far it goes before bending back.'],
  demo:pic(S('M70 150C90 20 310 20 330 150')+`<path d="M70 150L90 45M330 150L310 45" stroke="#1f5eff" stroke-width="3"/>`+dot(90,45,'#1f5eff')+dot(310,45,'#1f5eff')+dot(70,150)+dot(330,150)),
  quiz:['Which arch will be easier to edit and stay smooth?',pic(S('M70 150C90 20 310 20 330 150')+[[70,150],[330,150]].map(p=>dot(...p)).join('')),pic(S('M70 150L80 108 108 70 150 52 200 48 250 55 290 68 322 110 330 150')+[[70,150],[80,108],[108,70],[150,52],[200,48],[250,55],[290,68],[322,110],[330,150]].map(p=>dot(...p)).join('')),0,'Two points do the whole job. Nine points give you nine places for a bump.'],
  drills:['pen1','pen2','pen3','leaf'],doodle:'Draw a flat leaf or flower. Try the Shape tool to fill it with color.'},
 {id:'u1c',name:'Checkpoint',sub:'Mixed strokes and a mug',icon:'M10 12H30V36H10ZM30 18C42 18 42 30 30 30',check:65,
  idea:['Put it all together','Five short drills, then draw a mug. Average 65 or more on the drills to pass the unit.'],
  demo:pic(`<path d="M120 50H250V150Q250 170 230 170H140Q120 170 120 150Z" fill="#ff4b2e"/><ellipse cx="185" cy="50" rx="65" ry="16" fill="#c92f1c"/><path d="M250 75C310 72 310 138 250 135" fill="none" stroke="#ff4b2e" stroke-width="16"/>`),
  drills:['reach','hatch','bowls','waves','ovals'],doodle:'Draw a mug from the side. Use an ellipse for the rim, straight sides and a C-curve handle.'}
];
const LATER=[
 ['Unit 2: Shapes and silhouettes','Basic shapes, combining and cutting, readable outlines'],
 ['Unit 3: Seeing','Contours, negative space, drawing what is really there'],
 ['Unit 4: Proportion','Measuring, comparing, simplifying a photo'],
 ['Unit 5: Simple depth','Overlap, scale, boxes and cylinders, basic perspective'],
 ['Unit 6: The pen tool','Anchor placement, smooth and corner points, tracing your sketch'],
 ['Unit 7: Flat color and light','Limited palettes, value, shadow shapes without gradients'],
 ['Unit 8: Flat illustration','Icon sets, scenes, composition, one finished piece']];
