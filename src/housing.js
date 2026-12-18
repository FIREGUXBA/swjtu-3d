import * as T from 'three'
import {buildDorm,balconies} from './dorm.js'
import {buildDining} from './dining.js'
import {facade} from './teaching.js'
import {canvasMap,rng} from './kit.js'
import {METRES} from './scale.js'

// Digitised from the university's 5140 by 3601 site plan. Keep the established
// dormitory 6 doorway and the five canteens as control points. See docs/modeling.md.
const pi=Math.PI, half=pi/2
const cream='#ebe4d3',stone='#d1c3ac',brick='#a75c46',steel='#3d5159',bronze='#99543c'
const blue='#275478',paving='#cbc5b9',slab='#a4aba7',roof='#58636b'
const dorm=n=>'天佑斋'+n+'栋',graduate=n=>'鸿哲斋'+n+'号楼'
const tn=[
  [352,188],[388,242],[317,188],[289,242],[221,168.5],[245,189],[245,240],
  [216,241],[207.5,194],[166,168.5],[182.5,194],[174,241],[146.8,241],[146.8,197],
  [-158,188],[-161,242],[-206.5,188],[-209,242],[-267,188],[-270,242],[-323,188],[-323,242],
]
const hn=[[293,124],[307.2,141],[238,133],[210.6,133],[183.2,133],[155.8,133],
  [-233,130],[-266,133],[-298,133],[-330,130]]
export const housingLabels=[
  ...tn.map(([x,z],i)=>[dorm(i+1),x,z]),...hn.map(([x,z],i)=>[graduate(i+2),x,z]),
]
// Face the numbered end wall from a clear area of the entry forecourt.
// Towers 4–7 have the sign set obliquely to the main drive.
export const housingViews={
  [dorm(1)]:[356,151.3,352,7.2,162.7],
  [dorm(2)]:[391.5,269.2,388,7.2,258.8],
  [dorm(3)]:[313.5,152,317,7.2,162.7],
  [dorm(4)]:[285.5,269.6,289,7.2,258.8],
  [dorm(5)]:[193.4,172.4,203.7,7.2,168.5],
  [dorm(6)]:[245,154,245,2.5,168],
  [dorm(7)]:[248.2,215.6,245,7.2,223.7],
  [dorm(8)]:[212.35,214.2,216,7.2,223.7],
  [dorm(9)]:[205.2,220.1,207.5,7.2,209.6],
  [dorm(10)]:[200.2,171.25,189.8,7.2,168.5],
  [dorm(11)]:[185.5,220.1,182.5,7.2,209.6],
  [dorm(12)]:[170.5,214.1,174,7.2,223.7],
  [dorm(13)]:[150.4,216,146.8,7.2,223.7],
  [dorm(14)]:[142.65,222,146.8,7.2,214.4],
  [graduate(2)]:[286.1,135.8,293,11,129.7],
  [graduate(3)]:[302.5,160.4,307.2,12.7,146.7],
}
for(let i=15;i<=22;i++){
  const x=tn[i-1][0]
  housingViews[dorm(i)]=i%2?[x-3.55,223.7,x,7.2,214.33]:[x+3.55,216.6,x,7.2,226.16]
}
for(let i=4;i<=11;i++){
  const [x,z]=hn[i-2]
  housingViews[graduate(i)]=i<8?[x+19.9,z+18.7,x+8.4,12.39,z+8.4]:[x-3.9,155.45,x,12.48,z+7.3]
}
const plan=['校方总平面图','https://www.swjtu.edu.cn/xxgk/xydt.htm']
export const housingSpots=[
  {name:'北区 · 天佑斋',short:'天佑斋北区',pin:[-267,24,188],view:[-247,47,259,-275,10,207],
    walk:[-259,221,-268,5,209],note:'沿横向步道走，长楼与小庭院之间是天佑斋 19 栋、20 栋。向北可到 21 栋和 22 栋，向南经过 17、18 栋。',source:plan},
  {name:'鸿哲斋 · 南区',short:'鸿哲斋',pin:[238,50,133],view:[265,37,167,224,23,132],
    walk:[255,149,238,16,133],note:'虹桥旁的 4 至 7 号楼呈十字形，四栋斜向布置。沿路到另一侧，可见错位排列的 2、3 号楼。',source:plan},
  {name:'北区游泳场',short:'游泳场',pin:[-199.6,5,133],view:[-221,30,160,-190,2,135],
    walk:[-216,148,-200,1,135],note:'北区两座露天泳池沿长边并排，旁边是方形场馆。场馆立面和池畔设施依总图轮廓作示意。',source:plan},
  {name:'北区 · 生活服务街',short:'北区生活街',pin:[-272,14,283],view:[-253,15,256,-272,4,280],
    walk:[-272,265,-272,3,279],note:'四食堂和五食堂之间是 6 号生活用房，底层沿街开店，内部留出小院。店铺招牌和业态为示意。',source:plan},
]

// The atlas shares a single material for all exterior signs in each district.
const shops=['校园书店','咖啡','文印','校园超市','鲜果','烘焙','洗衣','便民服务','自行车维修','快递服务']
const plates=[...housingLabels.map(a=>a[0]),...shops,...Array.from({length:7},(_,i)=>(i+1)+' 号生活用房'),
  '北 区 游 泳 场','鸿 哲 斋','天 佑 斋','西南交通大学']
let atlas
function sign(q,text,x,y,z,w,h,a=0){
  if(!atlas){
    atlas=new T.MeshLambertMaterial({map:canvasMap(2048,1024,c=>{
      c.textAlign='center';c.textBaseline='middle'
      const paints=['#9d5435','#365e65','#526d48','#987e50','#395471']
      plates.forEach((label,i)=>{
        const u=i%8*256,v=Math.floor(i/8)*128
        c.fillStyle=i<22?'#3b505c':i<32?'#e5decf':paints[i%paints.length]
        c.fillRect(u,v,256,128)
        c.fillStyle=i<22?'#fff5d7':i<32?blue:'#fff6e3'
        const font=' "Microsoft YaHei", sans-serif'
        if(i<32){
          c.font='bold 95px'+font
          c.fillText(String(i<22?i+1:i-20),u+66,v+64,110)
          c.font='bold 37px'+font
          c.fillText(i<22?'天佑斋':'鸿哲斋',u+180,v+52,124)
          c.font='bold 11px Arial'
          c.fillText(i<22?'TIANYOU HALL':'HONGZHE HALL',u+181,v+87)
        }else{
          c.font='bold 62px'+font
          c.fillText(label,u+128,v+65,230)
        }
      })
    })})
  }
  const i=plates.indexOf(text),g=new T.PlaneGeometry(w,h)
  const uv=g.attributes.uv
  for(let j=0;j<4;j++)uv.setXY(j,(i%8+.015+.97*uv.getX(j))/8,1-(Math.floor(i/8)+.03+.94*(1-uv.getY(j)))/8)
  const m=new T.Mesh(g,atlas)
  m.position.set(x,y,z);m.rotation.y=a
  q.group.add(m)
}
function tagged(q,name,build){
  const start=q.group.children.length
  build()
  for(let i=start;i<q.group.children.length;i++)q.group.children[i].userData.housing=name
}
function local(q,x,z,a=0,sx=1){
  const c=Math.cos(a),s=Math.sin(a)
  const X=(u,v)=>x+u*sx*c+v*s,Z=(u,v)=>z-u*sx*s+v*c
  return {
    box:(u,y,v,w,h,d,m)=>q.box(X(u,v),y,Z(u,v),w*sx,h,d,m,a),
    block:(u,v,w,d)=>q.block(X(u,v),Z(u,v),w*sx,d,a),
    sign:(t,u,y,v,w,h,r=0)=>sign(q,t,X(u,v),y,Z(u,v),w*sx,h,a+r),
  }
}
function entrance(k,label,front=1,level=10.45){
  const f=front,r=f<0?pi:0
  k.box(0,1.58,.18*f,4.6,3.16,.39,'#344752')
  for(let i=-2;i<=2;i++)k.box(i*.88,1.58,.391*f,.067,3.18,.071,slab)
  k.box(0,3.37,1.04*f,5.82,.32,2.38,roof)
  k.box(0,3.73,1.96*f,5.87,.68,.45,bronze)
  for(const s of [-1,1]){
    k.box(s*2.37,1.64,1.82*f,.23,3.28,.26,stone)
    k.block(s*2.37,1.82*f,.23,.26)
  }
  k.sign(label,0,level,.015*f,4.02,3.12,r)
  k.sign(label,0,3.82,2.192*f,2.27,.98,r)
}

// Reuse the matching six-storey loggias and cap details from building 6,
// rotated with each wing. The shaded gallery faces the planted courtyard.
function bar(q,x,z,d,side,number=0,front=1,a=0,w=8.86){
  q.wing(x,z,w,d,6,'ochre',brick,a)
  const k=local(q,x,z,a,w/10.45)
  balconies(k,0,0,d,side)
  const c=Math.cos(a),s=Math.sin(a),u=-(w*.5+.04)*side
  facade(q,x+u*c,10.5,z-u*s,.29,21,d-.52,6,'gallery',a)
  for(let j=1;j<=6;j++){
    k.box(-side*5.56,j*3.5,0,.96,.21,d-.2,stone)
    if(j!==6)k.box(-side*5.95,j*3.5+.62,0,.094,.56,d-.34,steel)
  }
  if(number){
    const t=(d/2+.335)*front
    entrance(local(q,x+s*t,z+c*t,a),dorm(number),front,11.24)
  }
}
function link(q,x,z,X,Z,w=5.16){
  const d=Math.hypot(X-x,Z-z)
  const a=Math.atan2(X-x,Z-z)
  q.wing((x+X)/2,(z+Z)/2,w,d,5,'gallery',brick,a)
  const k=local(q,(x+X)/2,(z+Z)/2,a)
  for(let j=0;j<6;j++)k.box(0,.12+j*3.5,0,w+.61,.18,d+.15,roof)
}
function bench(q,x,z){
  q.box(x,.25,z,2.1,.42,.65,stone)
  for(let j=-1;j<=1;j++)q.box(x,.501,z+j*.212,2.27,.092,.187,'#996c50')
  q.block(x,z,2.08,.58)
}
function court(q,x,z,w,d){
  q.foot(x,z,w,d,paving,.012)
  q.foot(x,z,w-2.4,d-2.4,'#71874c',.019)
  for(const f of [-1,1]){
    q.tree(x+f*(w*.27),z+d*.13*f,2,8)
    bench(q,x+f*(w*.23),z+f*(d*.5-.78))
  }
}
function cycleRack(q,x,z,w){
  q.box(x,2.43,z,w,.13,2.24,'#70969d')
  for(const f of [-1,1])q.box(x+f*(w*.47),1.19,z,.12,2.45,.15,steel)
  for(let i=0;i<w;i++){
    const u=x-w*.5+i+.46
    for(const f of [-1,1])q.box(u,.47,z+f*.44,.055,.94,.061,steel)
    q.box(u,.91,z,.061,.07,.92,steel)
  }
  q.block(x,z,w,1.14)
}

function northHalls(q){
  // The long and short groups alternate on the two sides of the cross path.
  for(const [odd,cx] of [[19,-281],[17,-220.5],[15,-172]]){
    const x=cx+14, left=cx-14
    tagged(q,dorm(odd),()=>{
      bar(q,x,188,52,1,odd)
      bar(q,left,184.15,44.3,-1)
      link(q,left+3,203.5,cx+(odd===17?-6.4:3),203.5,5.1)
      // Elevated gate galleries leave the continuous north-south paths open.
      q.box(cx,7.05,164.2,19.15,4.64,4.37,brick)
      facade(q,cx,7.21,164.2,18.97,4.41,4.55,1,'gallery')
      q.box(cx,9.47,164.2,19.94,.39,4.78,cream)
      q.box(cx,4.64,164.2,19.33,.32,4.61,stone)
      sign(q,dorm(odd),cx,6.97,161.89,4.94,2.13,pi)
    })
    tagged(q,dorm(odd+1),()=>{
      bar(q,x-3,241.7,30.4,1,odd+1,-1)
      bar(q,left+3,241.7,30.4,-1)
      q.box(cx,7.3,254.4,13.28,4.4,4.71,brick)
      q.box(cx,9.68,254.4,13.6,.27,5.05,cream)
      sign(q,dorm(odd+1),cx,7.14,256.79,5.07,2.15)
    })
    if(odd!==17){
      court(q,cx,183,15.4,22.9)
      court(q,cx,239,10.45,18.2)
      cycleRack(q,cx+3,212.6,8)
    }else{
      for(const s of [-1,1]){
        q.row(-220+s*7.55,171,0,7,5,0,8)
        q.foot(-220+s*6.7,183,1.7,39,stone,.01)
      }
    }
  }
  tagged(q,dorm(21),()=>bar(q,-323,188,52,-1,21))
  tagged(q,dorm(22),()=>bar(q,-323,241.7,30.4,-1,22,-1))
  q.row(-338,166,0,8,6,2,10)
  q.row(-337,228,0,8,4,0,10)
  for(const x of [-307,-250,-196])q.row(x,163,0,9.8,6,2,9)
}
function southHalls(q){
  // 1 to 4 frame the diagonal plaza. Keep two gaps where the horizontal
  // pedestrian route crosses the long outer stems on the plan.
  for(const [n,outer,inner,dir] of [[1,388,352,1],[3,289,317,-1]]){
    const cx=(outer+inner)/2
    tagged(q,dorm(n),()=>{
      bar(q,outer,188.5,51,dir)
      bar(q,inner,183.4,40.8,-dir,n,-1)
      link(q,inner+3.95*dir,167.4,outer-3.95*dir,167.4,8.14)
      link(q,inner,202.3,inner+18.2*dir,212.04,5.07)
    })
    const bend=inner+dir*8
    tagged(q,dorm(n+1),()=>{
      bar(q,outer,241.5,34,dir,n+1,1)
      bar(q,bend,243.3,30.4,-dir)
      link(q,bend+3.92*dir,254.1,outer-3.98*dir,254.1,8.04)
      link(q,bend,229.4,inner-2.24*dir,223.81,4.12)
    })
    court(q,cx,187,Math.abs(inner-outer)-14.4,18.42)
    if(n===1)court(q,cx+dir*3.9,239,11.6,15.7)
    else q.tree(outer+9,240,2,8)
    cycleRack(q,outer-9*dir,178,6.41)
    q.row(outer+7.29*dir,169,0,9.4,5,0,8)
  }
  q.foot(339,191,4.1,52,'#d5c7ac',.01)
  q.foot(339,241,4.1,38,'#d5c7ac',.01)
  q.row(343,169,0,8.6,6,2,9)
  q.row(343,226,0,8.6,4,2,9)

  // The old 6 block is fully navigable. Its coordinate anchor and internal
  // geometry are identical to the original first-person room model.
  tagged(q,dorm(6),()=>buildDorm(q))
  tagged(q,dorm(5),()=>bar(q,221,168.5,34,-1,5,-1,half))
  tagged(q,dorm(7),()=>bar(q,245,240,32,1,7,-1))
  tagged(q,dorm(8),()=>{
    bar(q,216,240.5,33,-1,8,-1)
    link(q,220,254,234.5,254,6.2)
  })
  tagged(q,dorm(9),()=>{
    bar(q,207.5,194,30.5,-1,9,1)
    link(q,211.3,206,228.63,206,6)
  })
  tagged(q,dorm(10),()=>bar(q,166,168.5,47,1,10,1,half))
  tagged(q,dorm(11),()=>{
    bar(q,182.5,194,30.5,1,11)
    link(q,178.5,206,164.4,206,6.03)
  })
  for(const [n,x,s] of [[12,174,1],[13,146.8,-1]]){
    tagged(q,dorm(n),()=>{
      bar(q,x,241,34,s,n,-1)
      link(q,x-3.8*s,254.8,x-10.27*s,254.8,5.83)
    })
  }
  tagged(q,dorm(14),()=>bar(q,146.8,196.4,35.4,-1,14))
  for(const [x,z,w,d] of [[165,189,15,19],[160,238,11.4,17],[223,190,18,19],[230.5,240,13.5,16]])court(q,x,z,w,d)
  cycleRack(q,158,178,8)
  cycleRack(q,229,178,8)
  cycleRack(q,230,228,8)
  q.foot(194.5,243,4.3,37.2,paving,.002)
  q.row(190.3,231,0,8,4,3,8)
}

let gradMap
function dormFacade(){
  if(gradMap)return gradMap
  const map=canvasMap(1024,768,c=>{
    const random=rng(754)
    const paint=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.save();c.translate(i*256,j*192)
      paint(0,0,256,192,'#a6a5a0')
      paint(9,6,162,181,'#282f30')
      paint(19,23,129,152,'#65757b')
      paint(70,23,3,152,cream)
      paint(19,53,129,3,cream)
      if(random()>.4)paint(19,23,random()*49+24,123,random()>.4?'#b8a592':'#93a9af')
      paint(7,124,166,10,steel)
      for(let k=0;k<8;k++)paint(15+k*21,125,3,54,steel)
      paint(6,146,168,41,'#dabe91')
      paint(181,25,55,65,cream)
      paint(185,28,46,58,'#677882')
      paint(207,25,3,65,cream)
      paint(0,186,256,6,'#696961')
      paint(0,0,256,7,'#484d4a55')
      c.restore()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  gradMap=new T.MeshLambertMaterial({map})
  return gradMap
}
function gradWing(q,x,z,w,d,a,n){
  const h=n*3.24,k=local(q,x,z,a)
  const o=k.box(0,h*.5,0,w,h,d,dormFacade())
  const g=o.geometry=o.geometry.clone(),uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round((i<8?d:w)*METRES/4.01)/4,uv.getY(i)*n/4)
  k.block(0,0,w,d)
  k.box(0,.33,0,w+.24,.66,d+.24,roof)
  k.box(0,h+.18,0,w+.53,.33,d+.55,cream)
  k.box(0,h+.41,0,w-.26,.17,d-.27,slab)
  for(let j=1;j<n;j++)k.box(0,j*3.24,0,w+.3,.143,d+.3,'#99988f')
  for(const f of [-1,1]){
    k.box(0,h*.5,d*.5*f,w+.28,h,.22,cream)
    k.box(-.96,h*.5,(d*.5+.163)*f,.81,h,.153,'#8b9fab')
    for(let j=0;j<n;j+=2)k.box(-.96,1.6+j*3.24,(d*.5+.24)*f,.59,1.41,.065,steel)
  }
  return h
}
function postgrads(q,north){
  for(const [i,[x,z]] of hn.entries()){
    const n=i+2
    if(north!==(n>=8))continue
    tagged(q,graduate(n),()=>{
      if(n>=8){
        // Squarer notched towers follow the north shore.
        const h=gradWing(q,x,z,12.38,13.98,0,14)
        for(const side of [-1,1]){
          for(const dz of [-4.6,4.6])q.wing(x+side*6.8,z+dz,3.9,5.78,14,'cream',stone,0,3.24)
          q.box(x+7.5*side,h*.5,z,2.7,h,2.56,slab)
          q.box(x+8.87*side,h*.5,z,.13,h,1.11,'#648596')
        }
        q.box(x,h+1.52,z,7.1,2.3,5.27,stone)
        q.box(x,h+2.83,z,7.36,.33,5.71,cream)
        entrance(local(q,x,z+7.287),graduate(n),1,h*.54)
        cycleRack(q,x-6,146.7,7.44)
        q.foot(x,144,22.22,9.11,paving,.015)
      }else if(n>=4){
        // Four rotated cross-shaped towers with the characteristic blue
        // number sign, a vertical blue window strip and recessed roof terrace.
        const a=pi*.25,d=23.13
        const h=gradWing(q,x,z,7.19,d,a,14)
        gradWing(q,x,z,7.17,d,-a,14)
        const k=local(q,x,z,a)
        for(const f of [-1,1]){
          const end=d/2+.31
          const X=x+Math.sin(a)*end*f,Z=z+Math.cos(a)*end*f
          if(f===1)entrance(local(q,X,Z,a),graduate(n),f,24.2)
          else k.sign(graduate(n),.77,24.2,-end,4,3.42,pi)
          k.box(f*2.47,h+1.72,0,1.02,3.29,7.7,stone)
          for(let j=-1;j<=1;j++)k.box(f*1.4,h+1.82,j*2.55,.31,3.35,.3,cream)
        }
        k.box(0,h+3.49,0,6.62,.3,8.31,cream)
        q.foot(x,133,25.2,28.6,paving,.006)
      }else{
        // The two newer blocks are staggered slabs on the site plan.
        const h=13*3.24
        for(let j=-1;j<=1;j++){
          const cx=x+j*10.87,cz=z-j*1.47
          gradWing(q,cx,cz,10.43,10.82,half,13)
          q.box(cx-4.38,h/2,cz+5.32,1.29,h,.46,cream)
          q.box(cx-2.8,h/2,cz+5.39,.52,h,.49,slab)
          q.box(cx,h+1.34,cz,4.44,1.98,3.38,stone)
        }
        q.box(x,h*.51,z+5.41,6.78,h*.981,.44,cream)
        entrance(local(q,x,z+5.68),graduate(n),1,20.44)
        q.foot(x,z,38.4,14.87,paving,.013)
        if(n===2){
          q.wing(301.4,132.42,6.83,8.17,2,'glass',cream,0,4)
          q.foot(301,132,30.12,7.1,stone,.012)
        }
      }
      q.foot(x,z+10.31,4.2,6.47,paving,.017)
    })
  }
  if(!north){
    for(const x of [169.5,197,224.4]){
      q.foot(x,133,2.4,30.2,paving,.02)
      for(const z of [122,144])q.tree(x+1.49,z,0,10)
    }
    q.row(269,121,0,5.2,6,3,8)
  }
}

function swimming(q){
  const x=-199.65,len=50/METRES,w=11.68
  const map=canvasMap(1024,448,c=>{
    const rnd=rng(48)
    const g=c.createLinearGradient(0,0,1024,360)
    g.addColorStop(0,'#73c7d2');g.addColorStop(.72,'#348eb8');g.addColorStop(1,'#2e6f8a')
    c.fillStyle=g;c.fillRect(0,0,1024,448)
    c.fillStyle='#125788'
    for(let i=0;i<8;i++){
      c.fillRect(38,26+i*56,948,4)
      for(const u of [38,983])c.fillRect(u,18+i*56,4,20)
    }
    for(let i=0;i<11800;i++){
      c.fillStyle=rnd()<.52?'#f5ffff30':'#0432581d'
      c.fillRect(rnd()*1024,rnd()*448,3+rnd()*13,.55+rnd()*1.45)
    }
    c.fillStyle='#d5f2ea88'
    for(let i=0;i<1024;i+=10)c.fillRect(i,0,1,448)
    for(let i=0;i<448;i+=10)c.fillRect(0,i,1024,1)
  })
  const surface=new T.MeshStandardMaterial({map,roughness:.24,metalness:.08})
  tagged(q,'北区游泳场',()=>{
    q.foot(x,133,35.56,31.86,'#d4d5ca',.146)
    q.floor((u,v)=>Math.abs(u-x)<17.78&&Math.abs(v-133)<15.93?.146:null)
    for(const z of [126.2,140]){
      q.box(x,.153,z,len+.68,.135,w+.68,cream)
      q.box(x,.233,z,len,.027,w,surface)
      q.block(x,z,len,w)
      for(let i=1;i<8;i++){
        const zz=z-w*.5+i*w/8
        q.box(x,.293,zz,len,.086,.072,i===1||i===7?'#409e78':'#eddc62')
        for(const s of [-1,1])q.box(x+s*(len/2-1.43),.318,zz,2.86,.087,.091,'#e15e42')
      }
      for(let j=0;j<8;j++){
        const u=x+len*.5+.33,v=z-w*.5+(j+.5)*w/8
        q.box(u,.444,v,.237,.51,.294,steel)
        q.box(u,.744,v,.46,.091,.458,cream)
        q.box(u,.809,v,.425,.05,.43,blue)
      }
      for(const f of [-1,1]){
        const u=x-len*.5,v=z+f*3.9
        for(const d of [-.18,.18]){
          q.cylinder(u-.21,.56,v+d,.027,.027,.84,slab,6)
          q.box(u,.98,v+d,.51,.07,.04,slab)
          q.cylinder(u+.21,.64,v+d,.027,.027,.73,slab,6)
        }
      }
    }
    for(const f of [-1,1]){
      q.box(x+f*17.15,.89,133,.073,.07,30.65,steel)
      for(let j=0;j<=12;j++)q.box(x+f*17.15,.55,117.72+2.55*j,.06,.85,.064,steel)
    }
    sign(q,'北 区 游 泳 场',-194.1,1.47,148.62,6.25,1.24)
    q.box(-194.1,.98,148.51,6.36,2.08,.2,steel)
    q.block(-194.1,148.51,6.36,.2)
  })
  tagged(q,'游泳场附馆',()=>{
    const u=-166.8
    q.wing(u,133.5,28.42,25.43,2,'cream',cream,0,4.35)
    q.box(u,9.82,133.5,29.83,2.27,26.89,'#768b8a')
    q.box(u,11.04,133.5,30.3,.34,27.56,cream)
    q.box(u,11.31,133.5,28.82,.22,26.18,'#9daca6')
    for(let j=-8;j<=8;j++){
      q.box(u+j*1.71,11.48,133.5,.063,.21,26.1,cream)
      q.box(u+j*1.71,9.93,147,.15,1.9,.21,slab)
    }
    for(let j=-2;j<=2;j++)q.box(u+j*5.86,4.56,146.22,.55,8.89,.81,stone)
    q.entry(u,146.54,8)
    sign(q,'西南交通大学',u,6.28,146.78,8.23,1.68)
  })
}

function market(q,north){
  // Position and ground plan of each residential service unit. Shop names
  // are generic so the visual model does not imply current tenants.
  const units=north?[[5,-154.1,10.7],[6,-272,65],[7,-360,8.76]]:
    [[1,393.1,9.47],[2,298,43],[3,221,6.03],[4,148,10.16]]
  const random=rng(north?436:127)
  for(const [n,x,w] of units){
    tagged(q,n+'号生活用房',()=>{
      const court=n===6,large=w>30
      if(court){
        q.wing(x,291,w,6.47,3,'brick',stone,0,4)
        q.wing(x,278.8,33.6,6.7,3,'cream',bronze,0,4)
        for(const s of [-1,1]){
          q.wing(x+s*(w/2-2.89),281.55,5.78,12.5,3,'brick',stone,0,4)
          q.wing(x+s*14.1,284.94,5.42,5.51,3,'ochre',brick,0,4)
          q.box(x+s*21.91,8.72,278.64,10.51,6.5,5.27,bronze)
          q.box(x+s*21.91,12.09,278.64,10.7,.31,5.37,cream)
          q.tree(x+s*23.6,285,3,6)
        }
        q.foot(x,284,w,21,paving,.022)
      }else q.wing(x,285,w,19,3,'brick',stone,0,4)
      const v=275.14
      q.foot(x,273,w+.52,5.2,paving,.009)
      const count=Math.max(1,Math.floor(w/5.76)),unit=w/count
      for(let j=0;j<count;j++){
        const u=x-w*.5+(j+.5)*unit
        if(court&&Math.abs(u-x)>17&&Math.abs(u-x)<26.9)continue
        const awning=[brick,'#41645b','#567387','#b48c58'][Math.floor(random()*4)]
        q.box(u,1.94,v,unit-.07,3.81,.77,'#465960')
        q.block(u,v,unit-.14,.69)
        for(let i=-2;i<=2;i++)q.box(u+i*unit*.22,1.95,v-.41,.075,3.9,.097,slab)
        q.box(u,3.57,v-.55,unit-.05,.24,1.35,awning)
        q.box(u,4.53,v-.32,unit-.15,1.64,.95,awning)
        sign(q,shops[(j+2*n)%shops.length],u,4.52,v-.82,Math.min(4.45,unit-.3),1.56,pi)
        q.box(u+unit*.47,1.9,v-.46,.19,3.81,.22,stone)
        if(large){
          q.box(u+unit*.29,.49,273.4,1.18,.98,.55,'#9c8265')
          q.cylinder(u+unit*.29,1.28,273.4,.38,.49,.7,'#5a804e',7)
          q.block(u+unit*.29,273.4,1.12,.55)
        }
      }
      sign(q,n+' 号生活用房',x,10.32,274.86,Math.min(8,w*.91),1.89,pi)
      q.row(x-w*.41,298,7,0,Math.floor(w/7),2,9)
    })
  }
}

export function residence(q,left){
  const {foot,road,row}=q
  const middle=left?-253:272,width=left?210:250
  road(middle,154,width,6.4)
  road(middle,303,width,8.2)
  foot(middle,265,width,8,'#d1c6b0',.009)
  foot(middle,219,width,5.4,paving,.011)
  for(const x of left?[-220]:[259,328])road(x,214.5,7.8,177)
  for(const x of left?[-313,-253,-195,-151]:[194,399]){
    foot(x,207,3.6,112,paving,-.002)
    row(x+2.8,165,0,8.1,7,0,9)
    row(x+2.8,226,0,8.1,5,0,9)
  }
  postgrads(q,left)
  if(left){
    northHalls(q)
    swimming(q)
  }else southHalls(q)
  for(const [x,w,label] of left?[[-332,44,'第五食堂'],[-191,59,'第四食堂']]:
    [[186,62,'第三食堂'],[243,36,'第二食堂'],[361,52,'第一食堂']]){
    buildDining(q,x,w,label)
    row(x-w*.45,298,7,0,Math.floor(w/7),2,9)
  }
  market(q,left)
  q.finish()
}
