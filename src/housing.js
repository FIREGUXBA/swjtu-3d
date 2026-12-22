import * as T from 'three'
import {buildDorm,balconies} from './dorm.js'
import {buildDining,diningLocations} from './dining.js'
import {facade} from './teaching/buildings.js'
import {canvasMap,rng} from './kit.js'
import {METRES} from './scale.js'
import {diningSite,dormSite} from './survey.js'
import {housingGrounds} from './housing-grounds.js'

// Roof outlines from the registered satellite image, with numbering from the
// university plan. The detailed interiors keep their original local coordinates.
const pi=Math.PI, half=pi/2
const cream='#ebe4d3',stone='#d1c3ac',brick='#a75c46',steel='#3d5159',bronze='#99543c'
const blue='#275478',paving='#cbc5b9',slab='#a4aba7',roof='#58636b'
const dorm=n=>'天佑斋'+n+'栋',graduate=n=>'鸿哲斋'+n+'号楼'
// Numbered wing of each hall, in x, z, length, width, gallery side, door end, yaw order.
const halls=[
  [350.12,184.85,34.1,8.38,-1,-1], [389.68,242.89,39.96,4.53,1,1],
  [321.44,184.3,35.18,8.24,1,-1], [281.57,246.17,31.2,4.19,-1,1],
  [223,170.55,44.32,9,-1,-1,half], [245.08,184,0,0,0,-1],
  [240.75,239.9,34.88,8.9,1,-1], [208.6,236.38,41.18,8.45,-1,-1],
  [204.65,194.54,28.29,8.32,-1,1],[154.99,169.88,44.42,9.18,1,1,half],
  [173.3,193.9,28.7,9.2,1,1],   [168.8,236,41.5,8.9,1,-1],
  [136.5,240,33.8,8.25,-1,-1], [136.86,198.58,38.42,8.72,-1,1],
  [-161.9,179.6,60.8,8.5,1,1], [-162,233,28.7,8.3,1,-1],
  [-219.6,179.1,60.8,8.4,1,1], [-219.6,232.2,28.5,8.6,1,-1],
  [-277.3,178.45,61,8.62,1,1], [-277.39,232.08,27.94,8.92,1,-1],
  [-334.99,178.12,60.6,8.72,-1,1],[-335.17,231.27,28.05,8.8,-1,-1],
]
const hn=[[293,124],[307.2,141],[234.4,125.8],[202.9,124.9],[169,122.7],[135.5,122.4],
  [-242.1,115.78],[-275.24,123.92],[-308.12,123.63],[-340.94,119.86]]
export const housingLabels=[
  ...halls.map(([x,z],i)=>[dorm(i+1),...(i===5?dormSite.point(x,z):[x,z])]),
  ...hn.map(([x,z],i)=>[graduate(i+2),x,z]),
]
export const housingViews={
  [dorm(6)]:dormSite.pose([245,162.8,245,3.5,166.5]),
  [graduate(2)]:[286.1,135.8,293,11,129.7],
  [graduate(3)]:[302.5,160.4,307.2,12.7,146.7],
}
for(const [i,[x,z,d,,side,front,a=0]] of halls.entries()){
  if(i===5)continue
  const c=Math.cos(a),s=Math.sin(a),end=(d*.5+.34)*front
  const u=x+s*end,v=z+c*end
  const approach=i>=14||i===8||i===10||i===13?5.3:7
  housingViews[dorm(i+1)]=[u+side*3*c+front*approach*s,v-side*3*s+front*approach*c,u,7.2,v]
}
// These two entrances share a narrow gap with the long halls in front of them.
housingViews[dorm(5)]=[195.7,172.8,200.3,7.2,170.6]
housingViews[dorm(7)]=[246.3,218.7,240.4,7.2,222]
housingViews[dorm(8)]=[214.4,212.7,208.8,7.2,214.9]
housingViews[dorm(10)]=[183.3,171.7,177.5,7.2,169.7]
housingViews[dorm(12)]=[165.8,211.7,168.8,7.2,214.9]
housingViews[dorm(13)]=[145.1,219.3,136.7,7.2,221.2]
housingViews[dorm(14)]=[143,215.2,136.7,7.2,218.4]
for(let i=4;i<=11;i++){
  const [x,z]=hn[i-2]
  housingViews[graduate(i)]=i<8?[x+14.5,z+14.2,x+8.6,12.39,z+8.5]:[x-3.9,z+15,x,12.48,z+8.1]
}
const plan=['校方总平面图','https://www.swjtu.edu.cn/xxgk/xydt.htm']
export const housingSpots=[
  {name:'北区 · 天佑斋',short:'天佑斋北区',pin:[-277.6,24,178.1],view:[-252,47,250,-278,10,200],
    walk:[-262,214,-278,5,204],note:'沿横向步道走，长楼与小庭院之间是天佑斋 19 栋、20 栋。沿步道可到 21、22 栋和 17、18 栋。',source:plan},
  {name:'鸿哲斋 · 南区',short:'鸿哲斋',pin:[234.4,50,125.8],view:[260,37,157,222,23,124],
    walk:[248.5,142.7,234.4,16,125.8],note:'虹桥旁的 4 至 7 号楼呈十字形，沿湖边斜向排列。2、3 号楼按校方总平面图展示。',source:plan},
  {name:'北区游泳场',short:'游泳场',pin:[-209.7,5,111.5],view:[-231,28,136,-205,2,112],
    walk:[-225,131,-210,1,113],note:'北区两座露天泳池沿长边并排，旁边是带内院的附馆。场馆立面和池畔设施为示意。',source:plan},
  {name:'北区 · 生活服务街',short:'北区生活街',pin:[-263,14,280],view:[-241,15,254,-263,4,275],
    walk:[-267,255,-265,3,271],note:'四食堂和五食堂之间是 6 号生活用房，底层沿街开店，内部留出小院。店铺招牌和业态为示意。',source:plan},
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
function tagged(q,name,build,site){
  const start=q.group.children.length
  if(site)q.atSite(site,build)
  else build()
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
function bar(q,x,z,d,w,side,number=0,front=1,a=0){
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
function numberedBar(q,n){
  const [x,z,d,w,side,front,a]=halls[n-1]
  bar(q,x,z,d,w,side,n,front,a)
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
function court(q,x,z,w,d,extra=0){
  q.foot(x,z,w+2*extra,d+2*extra,paving,.012,0,{role:'plaza'})
  q.foot(x,z,w-2.4,d-2.4,'#71874c',.019,0,{role:'green'})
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
  for(const [odd,left,z,d,w,tip,endZ] of [[19,-305.52,172.6,49,8.22,-287.2,194.7],
    [17,-247.9,173.2,49.2,8.7,-229.7,195.1],[15,-190.2,173.9,48.8,8.8,-172.5,195.7]]){
    const x=halls[odd-1][0],cx=(x+left)/2
    tagged(q,dorm(odd),()=>{
      numberedBar(q,odd)
      bar(q,left,z,d,w,-1)
      link(q,left+1,endZ,tip,endZ,5.6)
      // Short raised galleries frame the entrances at the upper ends of the courtyards.
      q.box(cx,7.05,151.3,16.2,4.64,4.37,brick)
      facade(q,cx,7.21,151.3,16.15,4.41,4.55,1,'gallery')
      q.box(cx,9.47,151.3,16.7,.39,4.78,cream)
      q.box(cx,4.64,151.3,16.3,.32,4.61,stone)
      sign(q,dorm(odd),cx,6.97,149,4.94,2.13,pi)
    })
    tagged(q,dorm(odd+1),()=>{
      const [,v,len]=halls[odd]
      numberedBar(q,odd+1)
      bar(q,left+5.4,odd===19?231.65:v+.15,len,odd===19?8.92:8.7,-1)
    })
    court(q,cx,173.5,14.4,23)
    court(q,cx+2.5,232,9.3,15.3)
    cycleRack(q,cx+1,205.7,7.2)
  }
  for(const n of [21,22])tagged(q,dorm(n),()=>numberedBar(q,n))
  q.row(-344,155,0,8,7,2,10)
  q.row(-344,221,0,8,4,0,10)
  for(const x of [-321,-265,-203])q.row(x,154,0,9.5,6,2,9)
}
function southHalls(q){
  // The roofs of 1–4 follow two opposed courts with a diagonal pedestrian gap.
  for(const [n,outer,dir] of [[1,387.86,1],[3,283.83,-1]]){
    const inner=halls[n-1][0]
    const cx=(outer+inner)/2,z=n===1?171.64:171.13
    tagged(q,dorm(n),()=>{
      // Both arms narrow immediately behind the transverse gallery.
      // Keep the doorway on its original end wall and the courtyard open.
      const [,centre,len,width,side,front]=halls[n-1],start=centre-len/2
      const neck=n===1?182.1:181.78,end=centre+len/2
      bar(q,inner,(neck+end)/2,end-neck,width,side)
      q.wing(inner-dir*1.56,(start+neck)/2,4.94,neck-start,6,'ochre',brick)
      entrance(local(q,inner-dir*1.56,start-.335),dorm(n),front,11.24)
      const crossEnd=n===1?216.99:216.4
      bar(q,outer,(neck+crossEnd)/2,crossEnd-neck,n===1?7.98:8.1,dir)
      q.wing(outer+dir*1.89,(neck+z-4.4)/2,4.19,neck-z+4.4,6,'ochre',brick)
      q.wing(outer+dir*1.89,217.25,4.19,3.25,6,'ochre',brick)
      if(n===3){
        q.box(282.43,14,224.45,3.08,14,11.05,brick)
        q.box(282.43,21.2,224.45,3.21,.36,11.05,stone)
        q.box(280.11,14,222.1,1.53,14,6.4,brick)
        q.box(280.11,21.2,222.1,1.64,.36,6.45,stone)
      }
      link(q,inner+.77*dir,z,outer+.2*dir,z,n===1?8.96:8.84)
      link(q,inner-.95*dir,n===1?200.11:199.86,inner+19.13*dir,n===1?211.68:210.97,n===1?5.84:5.31)
    })
    const bend=n===1?359.95:311.03,v=n===1?258.73:257.79
    const [stem,stemZ,stemD]=halls[n]
    tagged(q,dorm(n+1),()=>{
      numberedBar(q,n+1)
      bar(q,bend,n===1?235.23:234.96,n===1?28.12:27.57,n===1?8.27:7.86,-dir)
      if(n===1)q.wing(358.86,256.35,6.02,12.84,6,'ochre',brick)
      if(n===3){
        link(q,bend,248,bend,257.9,4.6)
        q.wing(312.8,257.74,4.19,8.52,5,'gallery',brick)
      }
      link(q,bend+dir,v,stem-1.7*dir,v,n===1?8.27:8.28)
      if(n===1)link(q,bend,222.57,345.86,213.99,4.72)
      else link(q,311.28,222.91,324.77,214.98,4.45)
      // Narrow roof steps at the two outer ends. Keep the lane open below.
      if(n===3)return
      const start=219.32,end=stemZ-stemD/2
      const mid=(start+end)/2,span=end-start
      q.box(stem,14,mid,5,14,span,brick)
      for(const side of [-1,1])facade(q,stem+side*2.5,14,mid,.16,13.8,span,4,'gallery')
      q.box(stem,21.17,mid,5.28,.34,span+.15,stone)
      q.box(stem,21.4,mid,5.1,.14,span,roof)
      q.box(stem-.4,3.4,stemZ-stemD/2,5.4,6.8,3.7,cream)
    })
    // Carry the outer rim to the looping walks without moving the beds or benches.
    court(q,cx,187,Math.abs(inner-outer)-15.8,16.4,1.8)
    court(q,(stem+bend)/2,238.8,13.2,16.6,n===1?2.7:1.7)
    cycleRack(q,outer-8*dir,179,6.2)
  }
  q.row(342.5,174,0,8,3,2,9)
  q.row(342,228,0,8,3,2,9)
  tagged(q,'南区自行车棚',()=>{
    for(const [x,w] of [[399.1,1.5],[402.75,2.73],[406.95,2.82],[409.5,1.07]]){
      q.box(x,2.6,192.9,w,.23,17.05,'#a7b6b7')
      for(const z of [185,192.9,200.8]){
        q.box(x,1.29,z,.13,2.58,.17,steel)
        q.block(x,z,.24,.24)
      }
    }
  })

  tagged(q,dorm(6),()=>buildDorm(q),dormSite)
  for(const n of [5,7,10,14])tagged(q,dorm(n),()=>numberedBar(q,n))
  for(const [n,x,z,X,w] of [[8,212.9,253.06,228.45,9.2],[9,208.55,204.2,225.45,9.2],
    [11,168.62,203.69,151.96,9.17],[12,164.64,252.56,154.51,8.92],[13,140.35,252.32,148.5,8.7]]){
    tagged(q,dorm(n),()=>{
      numberedBar(q,n)
      link(q,x,z,X,z,w)
    })
  }
  for(const [x,z,w,d] of [[153.7,185.7,15,15],[150.6,234.5,12.4,13],[223,190,14.5,16],[223.8,235.3,12.4,15]])court(q,x,z,w,d)
  cycleRack(q,154.5,177.3,7.2)
  cycleRack(q,226.7,177.8,8)
  q.row(187.2,223,0,8,4,3,8)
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
        // The north towers have four corner bays around a recessed cross.
        const h=gradWing(q,x,z,7.3,13.84,0,14)
        gradWing(q,x,z,12.28,7.82,0,14)
        for(const side of [-1,1]){
          for(const s of [-1,1]){
            q.wing(x+side*5.24,z+s*6.37,3.14,3.07,14,'cream',stone,0,3.24)
            q.wing(x+side*7.28,z+s*2.05,1.96,1.28,14,'cream',stone,0,3.24)
            q.box(x+side*4.7,h*.5,z+s*4.31,2.51,h,1.08,slab)
            q.block(x+side*4.7,z+s*4.31,2.51,1.08)
          }
          q.box(x+6.17*side,h*.5,z,.25,h,2.56,slab)
          q.box(x+6.3*side,h*.5,z,.13,h,1.11,'#648596')
        }
        q.box(x,h+1.52,z,7.1,2.3,5.27,stone)
        q.box(x,h+2.83,z,7.36,.33,5.71,cream)
        entrance(local(q,x,z+7.04),graduate(n),1,h*.54)
        if(n!==8)cycleRack(q,x-6,z+14.1,7.44)
        // The two middle platforms meet the lane directly along their full width.
        const back=z+9.65,front=n===9||n===10?141.7:z+17.15
        q.foot(x,(front+back)/2,13.6,front-back,paving,.015,0,{role:'apron'})
      }else if(n>=4){
        // Four rotated cross-shaped towers with the characteristic blue
        // number sign, a vertical blue window strip and recessed roof terrace.
        // The eastern pair has shorter arms, particularly along the dark roof.
        const [dx,dz,w,d,a,u,v,b,span,turn]=[
          [.62,-.23,7.12,22.84,.79,-.74,.29,7.01,23.94,-.79],
          [.59,-.27,7.24,22.72,.81,-.65,.23,7.25,23.58,-.785],
          [.09,-.08,7.29,25.5,.816,-.15,.05,7.21,25.15,-.804],
          [.06,-.03,7.11,25.72,.82,.03,.13,7.7,24.86,-.787]
        ][n-4]
        const h=gradWing(q,x+dx,z+dz,w,d,a,14)
        gradWing(q,x+u,z+v,b,span,turn,14)
        const k=local(q,x+dx,z+dz,a)
        for(const f of [-1,1]){
          const end=d/2+.31
          const X=x+dx+Math.sin(a)*end*f,Z=z+dz+Math.cos(a)*end*f
          if(f===1)entrance(local(q,X,Z,a),graduate(n),f,24.2)
          else k.sign(graduate(n),.77,24.2,-end,4,3.42,pi)
          k.box(f*2.47,h+1.72,0,1.02,3.29,7.7,stone)
          for(let j=-1;j<=1;j++)k.box(f*1.4,h+1.82,j*2.55,.31,3.35,.3,cream)
        }
        k.box(0,h+3.49,0,6.62,.3,8.31,cream)
        q.foot(x,z,24.5,28.1,paving,.006,0,{role:'plaza'})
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
        q.foot(x,z,38.4,14.87,paving,.013,0,{role:'plaza'})
        if(n===2){
          q.wing(301.4,132.42,6.83,8.17,2,'glass',cream,0,4)
          q.foot(301,132,30.12,7.1,paving,.012,0,{role:'apron'})
        }
      }
      q.foot(x,z+10.21,4.2,6.67,paving,.017,0,n>=4&&n<=7?{role:'apron'}:{role:'access',use:'apron'})
    })
  }
  if(!north){
    for(const x of [151.4,185.5,218.4]){
      q.foot(x,129.5,2.25,21.8,paving,.02,0,{role:'courtyard'})
      for(const z of [125,136.5])q.tree(x+1.5,z,0,8)
    }
    q.row(265.2,108,0,5.2,10,3,7)
  }
}

function swimming(q){
  const x=-209.5,center=110.7,len=50/METRES,w=11.6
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
    q.foot(x,center,34.6,31.4,'#d4d5ca',.146)
    q.floor((u,v)=>Math.abs(u-x)<17.3&&Math.abs(v-center)<15.7?.146:null,[x-17.3,center-15.7,x+17.3,center+15.7])
    for(const z of [103.2,119.1]){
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
      q.box(x+f*17.1,.89,center,.073,.07,30.65,steel)
      for(let j=0;j<=12;j++)q.box(x+f*17.1,.55,center-15.3+2.55*j,.06,.85,.064,steel)
    }
    sign(q,'北 区 游 泳 场',-205.5,1.47,126.5,6.25,1.24)
    q.box(-205.5,.98,126.4,6.36,2.08,.2,steel)
    q.block(-205.5,126.4,6.36,.2)
  })
  tagged(q,'游泳场附馆',()=>{
    const u=-163.7
    for(const [x,z,w,d] of [[-169.65,115.95,3.72,21.9],[-164,108.15,5.96,3.32],[-161,125.08,12.06,3.73]]){
      q.wing(x,z,w,d,2,'cream',cream,0,4.35)
      q.box(x,8.98,z,w-.23,.27,d-.23,'#9daca6')
    }
    q.foot(-159.5,116.1,10.4,10.5,paving,.014,0,{role:'plaza'})
    q.entry(u,126.97,6)
    sign(q,'西南交通大学',u,6.28,127.08,7.2,1.68)
  })
}

function market(q,north){
  // Each row groups roof bays belonging to one numbered life-services building.
  // The first bay carries its shopfronts and number sign.
  const units=north?[
    [5,[[-166.91,278.72,8.82,17.66],[-160.17,280.61,3.59,13.9],[-155.59,278.17,4.2,8.75]]],
    [6,[[-260.35,282.8,75.25,7.05],[-288.85,267.05,18.65,8.3],[-232,267.7,18.15,9.04],
      [-275.55,267.8,6.48,19.85],[-244.98,267.82,6.61,19.92],[-260.2,261.47,23.8,2.6],
      [-260.2,279.48,37.6,2.85],[-287.55,272.45,13.4,1.21],[-292,275.45,.86,5.1],[-284.72,275.6,.91,4.97],
      [-229.15,272.76,11.72,1.15],[-235.96,275.65,.95,5.4]]],
    // The seventh unit is the strip and rotunda behind the fifth dining hall.
    [7,[[-317.4,283.33,23.8,5.54],[-318.94,278.79,27.42,2.63],[-331.06,282.05,3.4,4.03]]],
  ]:[
    [1,[[371.5,283.89,24.4,13.46],[390.05,284.02,6.06,16.57],[363.34,287.65,9.04,8.36]]],
    [2,[[294.44,283.01,22.4,13.96],[285.55,283.03,5.86,16.33],[309.12,283.36,4.09,14.96]]],
    [3,[[222.55,282.49,31.18,12.6],[222.64,275.34,32.34,2.24],[240.81,282.02,4.82,10.26]]],
    [4,[[152.52,285.04,36.17,11.64],[150.14,279.05,35.5,1.84],[149.65,276.26,28.56,2.87]]],
  ]
  const random=rng(north?436:127)
  for(const [n,bays] of units){
    tagged(q,n+'号生活用房',()=>{
      if(n===7){
        q.cylinder(-334.55,4.33,281.54,5.5,5.5,8.66,stone,32)
        q.cylinder(-334.55,8.88,281.54,5.66,5.66,.38,steel,32)
        q.cylinder(-334.55,9.12,281.54,4.6,4.6,.14,slab,32)
        for(let i=-3;i<=3;i++){
          const v=i*1.57,w=2*Math.sqrt(5.5**2-v*v)
          q.block(-334.55,281.54+v,w,1.57)
        }
      }
      for(const [i,[x,z,w,d]] of bays.entries()){
        q.wing(x,z,w,d,i===0?3:2,i===0?'brick':'cream',stone,0,4)
        if(i!==0)q.box(x,8.4,z,w*.9,.16,d*.91,i%2?roof:bronze)
      }
      const frontage=n===4?2:n===3?1:0
      const [x,z,w,d]=bays[frontage],direction=n>=6?1:-1
      const v=z+direction*(d/2+.36),r=direction<0?pi:0
      const outside=distance=>v+direction*distance
      // The shopfront projects .36 beyond the wall. Carry paving beneath it to the footprint.
      q.foot(x,outside(2.02),w+.52,4.76,paving,.009,0,{role:'apron'})
      const count=Math.max(1,Math.floor(w/5.76)),unit=w/count
      for(let j=0;j<count;j++){
        const u=x-w*.5+(j+.5)*unit
        if(bays.some(([X,Z,W,D],i)=>i!==frontage&&Math.abs(X-u)<W/2+unit*.3&&Math.abs(Z-v)<D/2+1.4))continue
        const awning=[brick,'#41645b','#567387','#b48c58'][Math.floor(random()*4)]
        q.box(u,1.94,v,unit-.07,3.81,.77,'#465960')
        q.block(u,v,unit-.14,.69)
        for(let i=-2;i<=2;i++)q.box(u+i*unit*.22,1.95,outside(.41),.075,3.9,.097,slab)
        q.box(u,3.57,outside(.55),unit-.05,.24,1.35,awning)
        q.box(u,4.53,outside(.32),unit-.15,1.64,.95,awning)
        sign(q,shops[(j+2*n)%shops.length],u,4.52,outside(.82),Math.min(4.45,unit-.3),1.56,r)
        q.box(u+unit*.47,1.9,outside(.46),.19,3.81,.22,stone)
      }
      sign(q,n+' 号生活用房',x,frontage?7:10.32,outside(.04),Math.min(8,w*.91),1.89,r)
    })
  }
}

export function residence(q,left){
  housingGrounds(q,left)
  postgrads(q,left)
  if(left){
    northHalls(q)
    swimming(q)
  }else southHalls(q)
  for(const [label,location] of Object.entries(diningLocations)){
    if(left!==(location.x<0))continue
    tagged(q,label,()=>{
      buildDining(q,label)
      // The straight roof edge over the side bays continues behind the entrance canopy.
      if(label==='第四食堂'||label==='第五食堂'){
        const {x,z,width,depth}=location
        const front=label==='第四食堂'?260:257.2,back=z-8.495*depth
        q.box(x,13.74,(front+back)/2,width+.14,.35,back-front,cream)
        q.box(x,13.95,(front+back)/2,width-.45,.12,back-front-.14,slab)
      }
    },label==='第三食堂'?diningSite:null)
  }
  market(q,left)
  q.finish()
}
