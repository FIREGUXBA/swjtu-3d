import * as T from 'three'
import {tileMap,planGeometry,indexedGeometry} from './kit.js'
import {METRES} from './scale.js'
import {torso,looks,pants,skin,model} from './life.js'
import {facade} from './teaching/buildings.js'
import {ribbon,roundPaving} from './ground.js'

const m=1/METRES,pi=Math.PI,courtYaw=-.586
const chalk='#edeadf',ivory='#f7f2e7',steel='#9ca9ad',iron='#364d54'
const glass='#426875',oak='#bd7749',brick='#a45c43',honey='#dcb07a',slate='#68736e'
const stone='#c9c3b4',green='#537f4b',ink='#203c48',teal='#256763'
const sides=[-1,1],lit=new T.MeshBasicMaterial({color:0xfff6d9})
const cos=Math.cos(courtYaw),sin=Math.sin(courtYaw)
// The court grid is registered to the north roof in the satellite mosaic.
const courtPoint=(u,v)=>[432+cos*u+sin*v,-9-sin*u+cos*v]
const northRoof=[-.15,-.4,26.7,25.5]
const southRoof=[24.1,28.15,24.3,25.8]
const [northRoofX,northRoofZ]=courtPoint(northRoof[0],northRoof[1])
export const hongzheSite=[478,-44]
export const hongzheApproach=[469.4,-49.7]
const entry=-3.05
const courtPose=(x,z,tx,y,tz)=>{
  const [a,b]=courtPoint(tx,tz)
  return [...courtPoint(x,z),a,y,b]
}
export const southSpots=[
  {name:'七号食堂 · 设计预览',short:'七号食堂',pin:[350,17,0],
    view:[362,18.6,42,350,5.8,1],walk:[350,26,350,4.7,5],
    inside:[350,5.8,347.5,1.84,-3.7],room:'中庭餐区',
    indoor:(x,z)=>Math.abs(x-350)<17.7&&z> -14.7&&z<14.7,
    note:'从湖边走进两翼之间的弧形中庭，天幕下有两条通往就餐区的通道。这里是可进入的设计方案，卫星图上未见食堂主体。'},
  {name:'南区网球场',short:'南区网球场',pin:[northRoofX,12,northRoofZ],
    view:[463,30,26,428,3,10],walk:courtPose(northRoof[0]+entry,14.5,northRoof[0]+entry,2.9,2),
    inside:courtPose(northRoof[0]+entry,10,1,1.3,-3),room:'风雨棚',
    indoor:(x,z)=>{
      const u=cos*(x-432)-sin*(z+9),v=sin*(x-432)+cos*(z+9)
      return [northRoof,southRoof].some(([a,b,w,d])=>Math.abs(u-a)<w/2&&Math.abs(v-b)<d/2)
    },
    note:'从知行路沿斜向支路进入南区网球场。可步行进入北侧风雨棚，沿中间通道还可前往南侧风雨棚和露天场地。棚架和陈设为示意。'}
]

// Local coordinates in metres. World coordinates and route pins use plan units.
function metric(world,x,z,yaw,name){
  const q=world.kit(x,z,yaw,name)
  const box=(x,y,z,w,h,d,c,r=0)=>q.box(m*x,y,m*z,m*w,h,m*d,c,r)
  const block=(x,z,w,d,r=0)=>q.block(m*x,m*z,m*w,m*d,r)
  const solid=(x,y,z,w,h,d,c,r=0)=>{box(x,y,z,w,h,d,c,r);block(x,z,w,d,r)}
  const pipe=(x,y,z,a,b,h,c,n=10)=>q.cylinder(m*x,y,m*z,m*a,m*b,h,c,n)
  function label(str,x,y,z,w,h,c=ivory,bg=null,r=0){
    const o=q.sign(str,m*x,y,m*z,w,h,c,bg,r)
    o.scale.x=m
  }
  function shape(g,c,x=0,y=0,z=0,r=0){
    const o=q.mesh(g,c,m*x,y,m*z,r)
    o.scale.set(m,1,m)
    return o
  }
  function slab(outline,y,h,c){
    shape(planGeometry(outline,h),c,0,y)
  }
  function floor(w,d,y){
    const a=w*m/2,b=d*m/2
    q.floor((x,z)=>Math.abs(x)<a&&Math.abs(z)<b?y:null,[-a,-b,a,b])
  }
  return {q,box,solid,pipe,block,label,shape,slab,floor,finish:q.finish}
}

// Bake a few static poses from the same clothes, silhouettes and proportions
// as the pedestrians. No additional draw calls or live skeletons.
const people=new Map()
function student(k,x,z,r,i,playing=false){
  const key=i+':'+playing
  if(!people.has(key)){
    const p=model(),jacket=looks[i][0],legs=pants[i%pants.length],body=torso(i,false)
    const hip=playing?.844:.89
    p.add(body,0xffffff,0,hip,0)
    // model.add paints one colour per primitive. Restore torso vertex colours.
    for(const s of sides){
      const toe=playing?.274*s:.069*s
      const footX=(playing?.344:.126)*s
      const knee=[footX*.64,.456,toe*.53+.103]
      p.line([s*.103,hip+.042,0],knee,.148,legs)
      p.line(knee,[footX,.091,toe],.119,legs)
      p.ball(0xe5e2da,footX,.071,toe+.048,.135,.115,.268)
      const elbow=[s*.222,hip+.206,.136]
      const hand=playing?[s*.321,hip+.227,.343]:[s*.152,hip+.217,.365]
      p.line([s*.169,hip+.45,0],elbow,.119,jacket)
      p.line(elbow,hand,.094,jacket)
      p.ball(skin,...hand,.098,.084,.116)
    }
    if(playing){
      p.line([.282,1.054,.309],[.54,1.22,.461],.036,0x263e49)
      p.add(new T.TorusGeometry(.131,.012,4,16),0xf4ad43,.606,1.324,.492,1,1.33,1,.27,0,-.67)
      for(let j=-2;j<=2;j++)p.line([.532+j*.033,1.249-j*.023,.462],[.68+j*.033,1.399-j*.023,.521],.004,0xcbd9d4)
    }else{
      p.box(0xb6c5cb,0,1.091,.361,.402,.028,.283)
      p.ball(0xf1efe1,.064,1.142,.373,.162,.113,.153)
      p.ball(0xd88439,-.1,1.127,.385,.123,.075,.092)
    }
    const geo=p.finish()
    geo.attributes.color.array.set(body.attributes.color.array)
    people.set(key,geo)
  }
  k.shape(people.get(key),chalk,x,playing?.057:.1,z,r)
  k.block(x,z,.44,.39)
}

function serve(k){
  const {box,solid,label,pipe}=k
  solid(0,2.56,-20.35,32.1,5.02,12.7,ivory)
  box(0,3.58,-13.812,28,.96,.37,teal)
  box(0,4.104,-13.784,28.34,.098,.52,honey)
  label('七 号 食 堂',0,3.585,-13.609,4.35,.74)
  const signs=['川味小炒','特色面食','家常小碗菜','时蔬轻食','米线抄手','饮品甜点']
  for(let i=0;i<6;i++){
    const x=(i-2.5)*4.48
    solid(x,.661,-12.65,4.39,1.13,2.9,i%2?oak:'#ba865b')
    box(x,1.22,-12.57,4.472,.116,3.146,ivory)
    box(x,2.129,-13.934,4.28,1.699,.196,iron)
    box(x,2.645,-11.62,4.44,.706,.55,i%2?teal:'#934c36')
    label(signs[i],x,2.645,-11.324,2.49,.461)
    box(x,2.269,-11.713,4.325,.041,.313,lit)
    box(x,1.781,-11.437,4.426,.042,.453,steel)
    for(const a of sides)pipe(x+a*2.11,1.836,-11.431,.039,.039,1.111,steel)
    for(let j=-3;j<=3;j++){
      const u=x+.469*j
      box(u,1.31,-11.67,.412,.065,.531,steel)
      box(u,1.357,-11.67,.385,.04,.49,[green,'#eac15d','#bf5437',ivory,'#a26a3d'][(i+j+5)%5])
    }
    box(x+1.871,1.44,-11.453,.28,.33,.145,ink)
    box(x+1.871,1.51,-11.375,.231,.119,.015,'#9edacc')
  }
  for(const [x,z,r,i] of [[-2.21,-10.48,pi,5],[-2.75,-9.52,-2.8,4],[6.73,-10.32,3.05,0],[-9,-7.56,.38,1],[2.1,-6.62,-.22,7]])
    student(k,x,z,r,i)
}

function tables({box,pipe,block}){
  for(const s of sides){
    for(const x0 of [16.9,21.1,25.3,29.5]){
      const x=s*x0
      for(const z of [-21,-17.6,-9.1,-5.7,-2.3,4.9,8.3,11.7,15.1,18.5,21.9]){
        if(z< -10&&x0===16.9)continue
        block(x,z,2.34,2.1)
        box(x,.834,z,2.34,.088,.824,honey)
        box(x,.477,z,.36,.671,.365,iron)
        for(const a of sides){
          box(x,.54,z+a*.809,2.17,.083,.429,(x0+z)%2>1?oak:teal)
          box(x,.329,z+a*.809,.39,.382,.355,iron)
          box(x,.707,z+a*1.021,2.17,.327,.06,oak)
        }
        if(z===4.9||z===-2.3||z===11.7){
          pipe(x,.961,z,.063,.09,.166,chalk,7)
          pipe(x,1.121,z,.149,.035,.244,green,7)
          for(const r of sides){
            box(x+.581*r,.899,z+.119*r,.476,.041,.302,steel)
            pipe(x+.481*r,.959,z+.119*r,.099,.061,.098,chalk)
            pipe(x+.691*r,.952,z+.119*r,.086,.077,.086,'#c96c38')
          }
        }
      }
    }
    for(const u of [13.9,23.2,31.2])for(const z of [-22,-12,9,22]){
      const x=u*s
      pipe(x,2.627,z,.235,.239,5.09,chalk)
      block(x,z,.454,.454)
    }
    for(const x of [16.9,21.1,25.3,29.5])for(const z of [-20,-15,-8,-3,3,8,13,18,23]){
      box(s*x,4.999,z,2.1,.138,.237,slate)
      box(s*x,4.92,z,2.04,.041,.198,lit)
    }
    // Small round tables on the atrium approach. The centre aisle is clear.
    for(const [x,z] of [[3.41,12.79],[3.51,8.65],[6.63,4.58],[5.3,-4.86],[9.41,-3.12]]){
      pipe(s*x,.836,z,.69,.69,.1,honey,24)
      pipe(s*x,.449,z,.091,.127,.691,iron)
      pipe(s*x,.135,z,.348,.356,.069,iron)
      block(s*x,z,1.83,2.53)
      for(const a of sides){
        pipe(s*x,.301,z+a*.974,.169,.21,.398,oak)
        pipe(s*x,.526,z+a*.974,.252,.254,.068,teal,14)
        box(s*x,.678,z+a*1.199,.45,.383,.064,teal)
      }
      pipe(s*x,.946,z,.087,.069,.121,chalk)
      pipe(s*x,1.087,z,.148,.039,.197,green,7)
    }
  }
}

function canopy(k){
  const {box,pipe,block}=k
  for(const s of sides)for(const a of sides){
    const x=8.51*s,z=8.07*a
    pipe(x,6.752,z,.239,.317,13.38,honey,14)
    block(x,z,.603,.603)
    for(let i=0;i<6;i++){
      const angle=i*pi/3
      const o=pipe(x+.661*Math.sin(angle),12.164,z+.661*Math.cos(angle),.079,.134,2.519,oak)
      o.rotation.order='YXZ';o.rotation.y=angle;o.rotation.x=.301
    }
    pipe(x,.921,z,.376,.473,1.644,teal,14)
  }
  for(const s of sides){
    box(0,13.525,s*16.9,35.184,.598,1.174,honey)
    box(17.027*s,13.525,0,1.174,.598,33.77,honey)
    box(0,13.209,s*16.9,35.16,.063,.22,lit)
    box(17.027*s,13.209,0,.22,.063,33.72,lit)
  }
  for(let i=-8;i<=8;i++){
    box(0,13.473,2*i,33.05,.259,.117,chalk)
    box(2*i,13.419,0,.115,.281,33.04,chalk)
  }
  box(0,13.642,0,33.12,.052,33.04,new T.MeshPhongMaterial({
    color:'#b5dbe5',specular:0xdde8e6,transparent:true,opacity:.33,depthWrite:false
  }))
}

function seventh(world){
  const k=metric(world,350,0,0,'七号食堂')
  const {box,solid,slab,block,pipe,floor,label}=k
  box(0,.02,0,67.6,.16,54.2,stone)
  floor(67.6,54.2,.1)
  // The architectural rendering shows two planted terraces curving inwards
  // around a shared atrium, and a square skylight carried by tree columns.
  const spline=new T.CatmullRomCurve3([
    [0,-14.5],[5.2,-13.8],[10.2,-9.3],[12,-3],[11.2,3.8],[6.36,12.2],
    [5.3,16.1],[6.677,20.68],[12.2,24.86],[21.21,26.2],[31.8,26.2]
  ].map(([x,z])=>new T.Vector3(x,0,z))).getPoints(36)
  for(const s of sides){
    const edge=spline.map(p=>[p.x*s,p.z])
    const plan=[...edge,[s*31.8,-26.42],[0,-26.42]]
    slab(plan,5.135,.362,chalk)
    slab(plan,10.06,.444,ivory)
    slab(plan,10.504,.143,'#527546')
    for(const [i,[x,z]] of edge.entries()){
      if(!i)continue
      const [px,pz]=edge[i-1],a=(x+px)/2,b=(z+pz)/2
      const width=Math.hypot(x-px,z-pz)+.042,r=Math.atan2(pz-z,x-px)
      const band=(y,h,d,c)=>box(a,y,b,width,h,d,c,r)
      const open=b> -5.3&&b<5.45
      band(10.766,.347,.272,green)
      band(11.331,.058,.065,steel)
      band(10.148,.272,.284,ivory)
      band(7.711,4.36,.105,i%4===0?'#648591':'#507783')
      band(6.49,.133,.227,'#bd9164')
      band(9.713,.18,.5,chalk)
      band(5.306,.459,.301,chalk)
      band(4.91,.217,.364,oak)
      box(x,8.481,z,.112,5.735,.112,ivory)
      if(!open&&b> -12.5){
        band(2.635,4.892,.084,newGlass())
        band(.491,.768,.263,oak)
        band(3.559,.118,.146,iron)
        box(x,2.623,z,.134,5,.134,steel)
        block(a,b,width,.132,r)
      }
    }
    // Side galleries. Translucent panels allow a view into the dining wings.
    const x=31.719*s
    solid(x,2.585,0,.195,5.032,52.6,newGlass())
    box(x,7.709,0,.223,4.693,52.594,glass)
    for(const y of [.35,3.76,5.318,6.488,10.38,11.33])
      box(x,y,0,.401,y===.35?.52:.112,52.65,ivory)
    for(let i=-13;i<=13;i++)box(x,5.733,i*2,.317,11.31,.104,i%3?honey:chalk)
    box(16.83*s,10.678,19.49,9.12,.115,7.144,honey)
    pipe(16.83*s,10.691,16.048,4.56,4.56,.099,honey,24)
    box(25.148*s,11.741,-17.77,8.443,2.388,8.47,ivory)
    box(25.148*s,12.962,-17.77,8.639,.106,8.72,steel)
    for(let j=0;j<5;j++)box(25.148*s,11.641+j*.17,-13.505,5.523,.091,.081,slate)
    for(const z of [-23.1,-18]){
      box(22.936*s,.687,z,2.21,1.162,.846,teal)
      block(22.936*s,z,2.21,.846)
    }
  }
  solid(0,2.599,-26.303,63.41,5.178,.285,chalk)
  box(0,7.752,-26.302,63.52,4.732,.285,glass)
  for(let i=-12;i<=12;i++)box(i*2.594,7.816,-26.461,.153,4.705,.27,ivory)
  serve(k)
  tables(k)
  canopy(k)
  // Thin edge lettering on the curved approach and a low monument at right.
  box(18.92,5.37,26.019,10.41,1.172,.396,teal)
  label('西南交通大学   七号食堂',18.92,5.378,26.232,9.271,.847)
  solid(20.35,.993,30.1,5.668,1.986,.728,'#a05b3e')
  label('七 号 食 堂',20.35,1.18,30.484,4.953,.845)
  label('SWJTU    /    07',20.35,.493,30.484,3.16,.263)
  k.finish()
}
let glassMaterial
function newGlass(){
  return glassMaterial??=new T.MeshPhongMaterial({color:0xa8d0db,specular:0xb6c8d2,transparent:true,opacity:.21,depthWrite:false})
}

let wire
function screen(k,x,y,z,w,h,r=0){
  if(!wire){
    const map=tileMap(128,128,c=>{
      c.strokeStyle='#2a4347';c.lineWidth=2.9
      for(let i=0;i<8;i++)for(const a of sides){
        c.beginPath();c.moveTo(i*32-96,0);c.lineTo(i*32-96+a*128,128);c.stroke()
      }
    })
    wire=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.21})
  }
  const g=new T.PlaneGeometry(w,h)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w,uv.getY(i)*h)
  k.shape(g,wire,x,y,z,r)
}

function courts(world,[u,v,width,depth],title,covered=false,training=false){
  const k=metric(world,...courtPoint(u,v),courtYaw,'南区网球场·'+title)
  const {box,block,pipe,solid,floor,label}=k
  const w=width*METRES,d=depth*METRES
  const side=w/2-(covered?1.35:.17),end=d/2-(covered?1.5:.17)
  const door=entry*METRES
  box(0,-.031,0,w,.166,d,training?'#496d93':'#547772')
  floor(w,d,.057)
  const lineWidth=training?19.2:23.77,half=lineWidth/2
  for(const s of sides){
    const c=s*d/4
    box(0,.056,c,lineWidth,.01,10.97,training?'#557b80':'#476b82')
    for(const a of sides){
      for(const offset of [4.115,5.485])box(0,.065,c+a*offset,lineWidth,.01,.061,ivory)
      box(a*half,.065,c,.06,.01,10.98,ivory)
      box(a*half*.538,.065,c,.06,.01,8.23,ivory)
      pipe(0,.584,c+a*6.378,.055,.061,1.067,teal)
    }
    box(0,.064,c,12.812,.008,.057,ivory)
    screen(k,0,.557,c,12.72,.912,pi/2)
    box(0,1.025,c,.043,.055,12.79,ivory)
    block(0,c,.089,12.826)
    // Backstop mesh, side entry, and a low bench outside the doubles lines.
    screen(k,side*s,1.921,0,end*2,3.801,pi/2)
    block(side*s,0,.099,end*2)
    box(side*s,3.826,0,.069,.062,end*2,teal)
    box(side*s,.605,0,.103,1.012,end*2,'#296258')
    for(let j=-6;j<=6;j++)pipe(side*s,1.91,j*end/6,.049,.054,3.82,teal,7)
    for(const [a,b] of [[-side,door-1.65],[door+1.65,side]]){
      screen(k,(a+b)/2,1.612,end*s,b-a,3.124)
      box((a+b)/2,3.19,end*s,b-a,.076,.065,teal)
      block((a+b)/2,end*s,b-a,.067)
      const n=Math.ceil((b-a)/3.3)
      for(let j=0;j<n;j++)pipe(a+j*(b-a)/n,1.62,end*s,.047,.063,3.21,teal,7)
    }
    solid(8.37*s,.521,.21,2.913,.099,.544,oak)
    for(const a of sides)box(8.37*s+1.106*a,.254,.21,.103,.508,.5,iron)
    box(8.37*s,.792,.461,2.916,.414,.071,oak)
    if(!covered)for(const a of sides){
      pipe(s*(side-.1),4.25,a*d/4,.071,.123,8.5,slate)
      box(s*(side-.2),8.604,a*d/4,.628,.47,1.124,iron)
      box(s*(side-.55),8.577,a*d/4,.061,.364,1.017,lit)
    }
  }
  if(covered){
    const fall=2.4,slope=Math.atan2(fall,w/2),panel=Math.hypot(fall,w/2)
    for(let j=-3;j<=3;j++){
      const z=j*end/3
      box(0,9.265,z,side*2,.216,.213,iron)
      for(const s of sides){
        solid(s*side,4.68,z,.255,9.36,.255,steel)
        box(s*w/4,10.41,z,panel,.213,.267,ivory).rotation.z=-s*slope
        for(let i=1;i<=4;i++){
          const x=side*i/5,h=fall*(1-2*x/w)
          box(x*s,9.265+h/2,z,.124,h,.124,steel)
        }
        box(s*8,9.465,z,4.06,.139,.477,lit)
      }
    }
    for(const s of sides){
      box(s*w/4,10.57,0,panel,.18,d,title==='北侧风雨棚'?'#e0ded2':'#bfcbd6').rotation.z=-s*slope
      box(s*(w/2-.09),9.435,0,.19,.306,d,steel)
      for(let x=1.8;x<w/2;x+=1.8)box(s*x,11.88-fall*2*x/w,0,.095,.093,d,ivory)
    }
    box(door,3.626,end,4.848,.85,.177,teal)
    label('网 球 场',door,3.622,end+.105,3.758,.651)
    for(const s of sides)student(k,s*10.53,-d/4+.65*s,-s*pi/2,s<0?4:7,true)
    const ball=k.shape(new T.SphereGeometry(.047,8,5),'#dcdf46',-9.45,1.225,-d/4)
    ball.name='网球'
  }
  k.finish()
}

function hipRoof(a,b,ridge,rise){
  const position=[-a,0,-b,a,0,-b,a,0,b,-a,0,b,-ridge,rise,0,ridge,rise,0]
  const planes=indexedGeometry({position},[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]).toNonIndexed()
  planes.computeVertexNormals()
  return planes
}

function wing(k,x,z,w,d,n,type='cream',height=3.71,roof){
  const {q,box,block,shape}=k
  const h=n*height
  facade(q,x*m,h/2,z*m,w*m,h,d*m,n,type)
  block(x,z,w,d)
  box(x,.273,z,w+.23,.546,d+.222,slate)
  box(x,h+.201,z,w+.354,.421,d+.401,ivory)
  if(roof){
    const a=w/2+.24,b=d/2+.23,ridge=Math.max(.12,a-b*.64),rise=Math.min(3.3,b*.32)
    shape(hipRoof(a,b,ridge,rise),roof,x,h+.39,z)
    return
  }
  box(x,h+.411,z,w-.43,.147,d-.41,'#929898')
  for(const s of sides){
    box(x+s*(w-.14)/2,h+.684,z,.222,.42,d,ivory)
    box(x,h+.684,z+s*(d-.14)/2,w,.42,.222,ivory)
  }
}
function residences(world){
  const k=metric(world,...hongzheSite,courtYaw,'鸿哲斋1号楼')
  const {box,solid,label}=k
  const h=3.46
  wing(k,0,0,14.85,59.98,12,'cream',h)
  for(let i=-1;i<=1;i++){
    const z=20.35*i
    wing(k,0,z,19.968,17.029,12,'brick',h)
    box(0,43.472,z,9.227,3.213,6.342,chalk)
    for(const a of sides){
      const x=a*10.08
      for(let j=-2;j<=2;j++){
        box(x,h*6,z+j*3.991,.532,h*12,.214,ivory)
      }
      for(let j=1;j<13;j++){
        const y=j*h
        box(x,y,z,1.632,.198,16.227,ivory)
        box(x+a*.797,y-2.951,z,.049,.766,16.146,'#6d8287')
        box(x+a*.798,y-2.551,z,.052,.045,16.14,iron)
      }
    }
  }
  solid(-11.122,1.71,0,2.16,3.401,6.523,iron)
  box(-12.16,1.64,0,.162,3.159,5.888,glass)
  box(-12.28,1.635,0,.117,3.111,.12,steel)
  box(-12.115,3.714,0,5.85,.448,8.579,ivory)
  box(-12.488,4.392,0,.124,1.117,8.264,teal)
  label('鸿 哲 斋    1 号 楼',-12.571,4.392,0,7.438,.872,ivory,null,-pi/2)
  for(const a of sides)solid(-14.533,1.751,a*3.61,.331,3.501,.296,stone)
  box(-10.342,34.63,-20.4,.244,3.632,3.636,teal)
  label('1',-10.485,34.621,-20.4,2.981,2.985,ivory,null,-pi/2)
  k.finish()
}

// The ends describe roof axes in map coordinates. Store unnamed roofs by
// position and appearance until their use can be verified on site.
function surveyedWings(world,name,parts){
  for(const [[x,z],[nx,nz],depth,floors,type,roof,height,returns=[]] of parts){
    const angle=Math.atan2(z-nz,nx-x)
    const k=metric(world,(x+nx)/2,(z+nz)/2,angle,name)
    wing(k,0,0,Math.hypot(nx-x,nz-z)*METRES,depth*METRES,floors,type,height,roof)
    // Short returns share the parent's local axes and building group.
    for(const [u,v,w,d] of returns)wing(k,u*METRES,v*METRES,w*METRES,d*METRES,floors,type,height,roof)
    k.finish()
  }
}

// The aerial footprint includes the deep platform eaves. Only the recessed
// yellow waiting room and the piers occupy the platform at walking height.
function stationBuilding(world){
  const k=metric(world,423.94,-129.46,.04,'机车博物园旁红顶建筑')
  const {box,solid,shape}=k,wood='#71462e',trim='#b49b82',tile='#b65d38'
  wing(k,-36.65,3.48,22.8,6.2,1,'brick',3.95,'#ad7059')
  box(-.25,.38,0,37.3,.8,17.82,'#afa697')
  box(-.25,.79,0,37.58,.22,18.12,'#b57850')
  box(-.25,.749,8.89,37.66,.31,.38,'#d7d1c6')
  box(-.25,.914,8.31,37.5,.023,.14,'#edc25a')
  k.q.floor((x,z)=>Math.abs(x/m+.25)<18.79&&Math.abs(z/m)<9.06?.9:null,[-19.04*m,-9.06*m,18.54*m,9.06*m])
  for(const s of sides)for(let i=0;i<4;i++){
    const x=-.25+s*(18.99+i*.4),h=.72-i*.18
    box(x,h/2,5.22,.4,h,3.48,stone)
    k.q.floor((u,v)=>Math.abs(u/m-x)<.201&&Math.abs(v/m-5.22)<1.74?h:null,[(x-.201)*m,3.48*m,(x+.201)*m,6.96*m])
  }
  solid(0,2.92,-1.77,32.6,4.04,12.12,'#efd49a')
  box(0,1.08,-1.77,32.75,.36,12.24,trim)
  for(const s of sides){
    const z=-1.77+s*6.06
    for(let i=-3;i<=3;i++){
      const x=i*4.46,door=i===0||i===-2,y=door?2.32:2.72,h=door?2.84:1.95
      box(x,y,z+s*.064,2.35,h+.17,.18,wood)
      box(x,y,z+s*.164,2.15,h-.08,.055,door?'#834032':'#485859')
      box(x,y+h/2+.13,z+s*.14,2.59,.135,.31,trim)
      box(x,y-h/2,z+s*.14,2.49,.123,.3,trim)
      for(const u of [-.57,0,.57])box(x+u,y,z+s*.21,.062,h,.064,honey)
      box(x,y+h/2-.44,z+s*.21,2.22,.078,.07,honey)
    }
    for(const z of [-5.7,-2.1,1.5]){
      box(s*16.33,2.64,z,.14,2.14,2.07,wood)
      box(s*16.42,2.64,z,.08,1.93,1.89,glass)
      box(s*16.48,2.64,z,.07,1.98,.073,honey)
      box(s*16.48,3.15,z,.07,.07,1.92,honey)
    }
  }
  for(let i=0;i<8;i++){
    const x=(i-3.5)*4.74
    solid(x,2.84,7.48,.56,3.88,.56,'#a58d78')
    box(x,1.21,7.48,.78,.62,.78,'#887160')
    box(x,4.33,7.48,.73,.26,.73,trim)
    box(x,4.68,6.27,.31,.32,4.22,wood)
    for(let j=-2;j<=2;j++)box(x+j*.091,2.87,7.77,.032,2.68,.035,trim)
  }
  box(0,4.73,7.48,35.9,.28,.37,wood)
  box(0,4.96,0,36.74,.26,18.2,'#985c39')
  for(let i=0;i<18;i++)box(0,4.825,4.34+i*.214,36.47,.019,.019,wood)
  for(const s of sides)box(0,5.036,s*9.09,36.82,.24,.135,'#795039')

  // Four hip planes, two tiled triangular dormers on each long slope.
  const a=18.4,b=9.14,r=10.8,rise=3.52
  shape(hipRoof(a,b,r,rise),tile,0,5.105)
  function batten(p,q,width,color){
    const v=new T.Vector3(...p),d=new T.Vector3(...q).sub(v)
    const g=new T.BoxGeometry(width,width,d.length())
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d.normalize()))
    shape(g,color,...v.lerp(new T.Vector3(...q),.5).toArray())
  }
  box(0,8.65,0,2*r+.17,.2,.23,'#955034')
  for(const s of sides){
    for(const t of sides)batten([a*t,5.13,b*s],[r*t,8.64,0],.17,'#9a4e31')
    for(let j=-65;j<=65;j++){
      const x=j*.28,f=Math.min(1,(a-Math.abs(x))/(a-r))
      batten([x,5.12,b*s],[x,5.12+rise*f,b*s*(1-f)],.059,'#d17b4d')
    }
    for(const x of [-7.46,1.36]){
      const z=s*7.38
      const g=new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-2.22,0),new T.Vector2(2.22,0),new T.Vector2(0,2.13)]),{depth:5.64,bevelEnabled:false})
      shape(g,'#543d34',x,5.77,z,s>0?pi:0)
      box(x,6.59,z,.094,2.15,.14,trim)
      box(x,6.39,z,3.08,.094,.14,trim)
      for(const t of sides){
        const e=[x+t*2.34,5.73,z],top=[x,7.99,z]
        batten(e,top,.157,trim)
        const panel=new T.BoxGeometry(3.29,.145,5.95).rotateZ(-t*.768)
        shape(panel,tile,x+t*1.17,6.89,z-s*2.89)
        for(let j=0;j<14;j++)batten([e[0],5.84,z-s*j*.29],[x,8.1,z-s*j*.29],.055,'#d17b4d')
      }
    }
  }
  k.finish()
}

function otherBuildings(world){
  stationBuilding(world)
  const hall=metric(world,432,-63,.066,'承唐路南侧建筑')
  wing(hall,1.4,-1.1,50.41,75.4,3,'cream',4.519)
  wing(hall,-25.34,0,5.3,68.4,3,'brick',4.422)
  for(let j=-3;j<=3;j++){
    hall.box(1.64,14.402,j*7.92,13.876,.431,1.999,steel)
    hall.box(1.64,14.653,j*7.92,13.261,.11,1.705,glass)
    for(const x of [-6,-3,0,3,6])hall.box(1.64+x,14.717,j*7.92,.092,.062,1.721,ivory)
  }
  for(const s of sides){
    hall.box(1.4,7.384,-1.1+s*37.819,20.42,12.383,.416,glass)
    for(let i=-4;i<=4;i++)hall.box(1.4+2.442*i,7.522,-1.1+s*38.117,.184,12.683,.517,ivory)
    hall.box(1.4,4.341,-1.1+s*39.162,21.144,.272,3.165,steel)
    for(const a of sides)hall.solid(1.4+a*9.748,2.12,-1.1+s*40.225,.344,4.24,.372,ivory)
  }
  hall.finish()
  surveyedWings(world,'网球场东侧楼',[
    [[510.8,3.03],[514.38,22.39],5.55,3,'cream'],
    [[516.38,19.35],[528.58,17.18],5.49,3,'cream'],
    [[525.36,-2.48],[529.28,-2.99],4.66,1,'cream']
  ])
  surveyedWings(world,'南区场馆东侧附属楼',[
    [[468.3,27.77],[486.36,20.31],10.8,2,'brick'],
    [[488.55,13.57],[498.27,9.56],3.02,2,'brick','#b18a69',3.71,[[-3.7,5,2.8,7.1]]],
    [[498.05,9.47],[504.66,24.6],2.81,2,'brick','#c89e75',3.71,[[6.96,2.3,2.25,1.98]]],
    [[494.22,26.79],[500.5,24.23],6.95,2,'brick','#c89e75'],
    [[515.84,23.72],[518.59,41.43],9.67,2,'cream'],
    [[521.99,25.18],[532.28,23.16],6.17,2,'cream',null,3.71,[[-3.16,5.3,7.12,4.58]]],
    [[523.76,38.14],[539.97,35.15],5.48,2,'cream'],
    [[542.04,86.72],[543.86,103.56],10.59,2,'cream'],
    [[543.44,103.78],[544.5,112.26],9.47,1,'cream','#b7c5d4']
  ])
  // The tree-covered breaks are uncertain. Recess the southern wall to
  // keep the existing service lane clear beneath the projecting roof.
  const courtside=metric(world,455.91,32.73,-1.456,'南区场馆东侧附属楼')
  wing(courtside,0,0,13.65,6.62,1)
  wing(courtside,16.53,0,7,6.44,1)
  wing(courtside,34.6,0,5.72,6.78,1)
  courtside.box(29.14,3.91,0,5.36,.4,7.18,ivory)
  courtside.box(29.14,4.12,0,5.36,.14,6.37,'#929898')
  courtside.finish()
  surveyedWings(world,'网球场东南侧联排建筑',[
    [[464.52,51.78],[472.82,58.09],11.8,3,'cream'],
    [[485.96,46.4],[479.07,55.41],11.32,3,'cream'],
    [[477.08,58.66],[489.64,64.81],6.49,2,'cream',null,3.71,[[-1.23,3.68,6.81,1.14]]],
    [[482.47,66.21],[477.19,73.2],5.26,2,'cream'],
    [[490.37,69.4],[483.17,78.64],10.54,3,'cream'],
    [[480.02,77.2],[473.04,85.55],10.24,3,'cream']
  ])
  surveyedWings(world,'知行路南段建筑',[
    [[402.26,105.23],[419.44,90.72],12.93,3,'cream','#b9765c',4.37],
    [[419.87,83.16],[427.86,92.37],9.58,3,'cream','#bb8062',4.37],
    [[389.55,108.28],[406.23,127.5],10.33,3,'cream','#b9765c',4.37]
  ])
  // The shared roof above the corner has a clipped return between the two ridges.
  const corner=metric(world,398.65,107.87,0,'知行路南段建筑')
  const rim=[[-5.52,4.27],[2.61,4.87],[7.82,2.16],[-.84,-7.24],[-5.09,-3.02]]
  const cap=rim.map(([u,v])=>[u*METRES,v*METRES])
  corner.slab(cap,0,12.94,ivory)
  corner.slab(cap,12.94,.53,'#b9765c')
  for(const [i,[u,v]] of rim.entries()){
    const [a,b]=rim[(i+1)%rim.length]
    corner.block((a+u)*METRES/2,(b+v)*METRES/2,Math.hypot(a-u,b-v)*METRES,.72,Math.atan2(v-b,a-u))
  }
  corner.finish()
  surveyedWings(world,'1、4号开关站',[
    [[374.3,75.2],[390.7,85.1],5.5,1,'brick',null,4.912],
    [[372.2,79.9],[383.3,86.8],6.3,1,'brick',null,4.912]
  ])
  surveyedWings(world,'场馆南侧附属建筑',[
    [[381.4,102.86],[378.12,107.82],7.08,1,'cream','#aebbc2']
  ])
  // The blue roof follows the bend before widening at its southwest end.
  const bend=metric(world,410,132,0,'场馆南侧附属建筑')
  const outline=[[-5.6,-.3],[-2.6,-3],[-.1,-1.9],[3.1,-2.8],[9.8,-7.7],[12.2,-5.1],[6.8,-.6],[4.8,2],[5.8,4.7],[5.4,8.5],[3.3,11.6],[-5.2,3.2],[-3.9,1.8]].map(([x,z])=>[x*METRES,z*METRES])
  bend.slab(outline,0,3.71,ivory)
  bend.slab(outline,3.71,.42,'#7493a4')
  bend.block(11.7,-6.2,18.4,6.8,.65)
  bend.block(-1,.2,13.4,6.9,-.1)
  bend.block(2.3,9.6,19.4,11.6,-.77)
  bend.finish()
  surveyedWings(world,'场馆南侧附属建筑',[
    [[455.26,80.66],[450.49,111.2],14.8,3,'cream']
  ])
  const roofDetail=metric(world,451.8,105.5,0,'场馆南侧附属建筑屋顶')
  roofDetail.pipe(0,11.63,0,5.1,5.1,.29,ivory,32)
  roofDetail.pipe(0,11.79,0,4.06,4.06,.14,'#697775',32)
  roofDetail.finish()
  const pavilion=metric(world,449.5,115.3,-.15,'场馆南侧扇形屋面')
  const pavilionOutline=[[-4.8,-7.3],[5.7,-7.3],[13.3,8.6],[8.6,11],[1.8,12],[-5.7,10.8],[-12.5,8.9]]
  pavilion.slab(pavilionOutline,0,4.2,ivory)
  pavilion.slab(pavilionOutline,4.2,.39,'#c9996d')
  pavilion.block(0,3.2,19,13.9)
  pavilion.finish()
}

function paths(world){
  const q=world.kit(0,0,0,'南门片区地面')
  const {box}=q
  const dark='#777e7e',edge='#c0b9ad',bare='#a98a62'
  function ground(x,z,w,d,c,y=.008,r=0){box(x,y-.047,z,w,.094,d,c,r)}
  function link(id,points,width,c,y=.018,meta={}){
    const strip=area(roundPaving(ribbon(points,width),width*1.3),c,y)
    strip.userData.surface={role:'path',id:'south-'+id,points,width,...meta}
  }
  function area(points,c,y=.004){
    return q.mesh(planGeometry(points),c,0,y)
  }

  // Canteen approach connects the retained proposal to the on-site paths.
  area(roundPaving([[331,14.9],[372,14.9],[368,24.9],[331,24.9]],2),edge,-.018).userData.surface={role:'plaza'}
  link('canteen',[[368,3],[377,1]],2.6,edge,-.018,{role:'apron'})
  // Teaching 0 encloses the old crossing. The canteen and teaching walls leave z=-15.3 to -20.8 open.
  link('canteen-walk',[[322,-35],[326.5,-34.7],[326.5,-21],[327.5,-19],[330,-18],[374,-18],
    [376.5,-18.9],[377.6,-21],[378,-39],[382,-38.43]],2.4,edge,-.018)
  area([[377.6,-21],[378,-39],[382,-38.43],[379.3,-24.86],[378.4,-20.5]],edge,-.018).userData.surface={role:'apron'}

  // Worn garden paths between the entrance road and the perimeter of the courts.
  area(roundPaving([[399,-87],[408,-88],[423,-89],[446,-89],[464,-91],[477.9,-91.8],[479,-86],[480,-79],[483,-71],
    [476,-70],[468,-71],[463,-72],[460,-79],[445,-82],[430,-82],[417,-80],[406,-81]],2.2),bare).userData.surface={role:'soil'}
  area(roundPaving([[431,-66],[437,-64],[443,-61],[441,-56],[438,-54],[434,-54],[433,-60]],1.8),bare).userData.surface={role:'soil'}
  area([[435,-47],[444,-47],[449,-44],[454,-43],[457,-38],[455,-31],[451,-29],[447,-31],[443,-35],[438,-36],[432,-40]],bare).userData.surface={role:'soil'}
  const courtCorner=courtPoint(-26,-18.3),gardenJunction=[450,-39]
  link('court-perimeter',[[387,-43],[401,-45],[411,-43],courtCorner,courtPoint(15,-18.3),
    courtPoint(26,-17),courtPoint(30.8,-11)],2.25,edge,-.018)
  // Keep the link in the existing bare strip before turning north to the gate footway.
  const gateGardenFork=[478.9,-82.5]
  link('gate-garden',[[477.6,-93.2],[478,-88],gateGardenFork],1.7,bare)
  link('garden-diagonal',[gardenJunction,[453,-45],[457,-53],[460,-59],[464,-67],[469,-78],
    [472.6,-81.5],gateGardenFork],1.28,bare)
  // The two garden traces share the court perimeter between the glass frontage and the brick wing.
  link('garden-frontage',[gardenJunction,[446,-40.9],[442,-41.25],[440.4,-40.12],courtCorner],1.24,bare,-.018)
  link('garden-crossing',[[415.3,-41.01],[415.3,-44],[414.5,-54.8],[412.5,-56.9],[402,-59],[388,-61]],1.24,bare,-.018)
  link('hongzhe',[[455.5,-50],[463.4,-51],hongzheApproach],2.12,edge,.018,{role:'apron'})
  const courtSide=[courtPoint(30.8,-11),courtPoint(30.8,13.8)]
  link('court-side',[courtPoint(30.8,-12.2),courtSide[1]],3.4,edge,.012,{points:courtSide})

  // The central aisle, the crossings between roofs, and the paved turning area.
  // Taper the turning apron onto the axis of the court entrance.
  const courtFork=courtPoint(12,14.08)
  const courtYard=[418.74,76.3]
  const axis=[courtPoint(-35,15.6),courtPoint(-13,15.4),courtFork]
  const entrance=ribbon(axis,3.15)
  area([[385.8,-21],[388.1,-18.8],[389.2,-18.2],[391,-17.95],[393.4,-17.72],...entrance.slice(1,-1).reverse(),
    [396,-12.31],[395.1,-12.74],[394.3,-12.86],[392.2,-12.95],[390.3,-12.75],
    [388.6,-12.22],[386.8,-11.1],[385.3,-9.8],[384.4,-9]],edge,-.014).userData.surface={
     role:'access',id:'south-court-entry',width:3.15,points:[[385.1,-15,Math.hypot(1.4,12)],[390.3,-15.35,5.2],...axis]
   }
  link('court-aisle',[courtFork,courtPoint(11.55,20),courtPoint(11.4,82),courtPoint(9,90)],2,edge,.006)
  link('court-west',[courtPoint(-12,15.3),courtPoint(-12,83.5),[413.04,77.4],courtYard,[423,75.3]],2.15,edge,.011)
  const courtEast=courtPoint(36.9,13.6)
  link('court-crossing',[courtFork,courtSide[1],courtEast,[462,20],[465,24.5],[469,33.8]],2,edge,.014)
  link('court-east',[courtEast,courtPoint(36.9,75),courtYard,[418,79]],2.45,edge,.009,
    {points:[courtEast,courtPoint(36.9,75),courtYard]})
  area(roundPaving([[359,68],[377,69],[389,67],[401,75],[414,78],[418,78],[422,76],
    [421,79],[416,81],[405,84],[392,82],[375,76],[366,78],[359,83]],4),dark,.017).userData.surface={role:'junction'}

  // The service lane turns south at the red roofs. The two pale yards
  // are separated by the buildings, with a narrow passage to the east.
  link('red-roof-lane',[[447,34],[449,45],[452,56],[452,65],[444,75],[436,83],[430.8,91.1],
    [427.8,95.9],[415.2,106.9],[417.5,112],[418.6,120.1],[423,125.3],[432.3,126.4],[443,126.5],[454,126.1],[461.6,126.5]],2.8,edge,.018,{role:'internal'})
  // Keep the service road continuous through both yards, clear of the bays.
  link('service-road',[[403,80.7],[408,80.8],[414,79.7],[421,78],[427,73],[440,59],[447,53],[453,51],[460,46],
    [469,40],[477,37.1],[479.6,37.35],[484,40.4],[491,43.4],
    [508.9,46.3],[522.4,43.3],[534,41],[540,39.5]],3.24,dark,.019,{role:'internal'})
  area(roundPaving([[467.3,34],[485,26.2],[490,33.7],[484,39.8],[479,36.9],[469.7,40.1]],1),edge,.009).userData.surface={role:'parking'}
  area(roundPaving([[493.4,29.8],[502.2,25.6],[506.9,22.4],[510.9,43.2],[510.5,46.3],[501,54.4],
    [497,56],[491.1,51.5],[487.7,46.2],[491,42.6]],2),edge,.007).userData.surface={role:'plaza'}
  // The paving overlaps the bridge. Join the pedestrian routes at its two deck ends.
  const fanFork=[498.2,67.2]
  // The north end reaches the east wall of the orange-roofed courtyard wing (S48).
  const passage=[[500.12,10.65],[503.65,10.9],[506.4,17.3],[508.9,32.2],[510.5,46.3],[501,54.4],[494.4,59.6],[492.2,64.25],
    [495,66.2],fanFork,[502.3,68.5],[506.8,71.2],[509.2,73.8]]
  link('east-passage',[...passage,[512.3,74]],2.62,edge,.008,{role:'access',points:[...passage,[511,74]]})
  area(roundPaving([[513,7.3],[528.1,4.3],[536,3],[537,7.1],[530.2,8.3],[529.8,18.1],[525.7,18.4],
    [524.7,9.1],[514,11.6]],1.4),edge,-.027).userData.surface={role:'apron'}
  // Turn within the apron before the long wing's corner at (528.1,14.48).
  link('east-buildings',[[525.95,.45],[526.4,7.3],[527.2,12.1],[528.2,12.85],[529.7,13.2],
    [530.9,15.8],[532,16.45],[535.1,16],[538.2,15.2]],2.2,edge,-.028,{role:'access',
      ends:['网球场东侧楼一层短翼的临院外墙在 z≈−0.2，通道止于墙前',null]})
  // Radial spaces on the outside of the bend, stopping short of the bridge.
  area([[523.4,76.5],[524.3,69.9],[527.9,62.7],[532.3,58.6],[534.3,60.5],[534.7,73.3],
    [541.2,73.6],[549.3,73],[551.5,81.9],[539.6,83.3],[528.5,84.8],[524.9,82.5]],dark,.009).userData.surface={
    role:'parking',routes:[
      {role:'access',use:'link',id:'south-bridge-landing',width:2.3,points:[[524.2,74],[529,74]],
        ends:[null,'东桥头在停车场共用铺面上止于内道西缘（z=74，轴线 x=531.5，半宽 2.5）']},
      {role:'internal',id:'south-parking-aisle',width:5,points:[[532,70],[531.5,74],[532,78.5],[540,78.4,9.6],[550.4,77.45,9.2]]}
    ]
  }
  const bays=[[525,82.4],[524.6,80.6],[524.2,78.8],[524,77],[524.4,75.1],[524.7,73.3],
    [525,71.6],[525.6,69.8],[526.3,68.1],[527,66.4],[527.9,64.8],[529,63.3],[530.2,61.9],[531.5,60.6]]
  function spaces(row,depth){
    const ends=[]
    for(let i=0;i<row.length;i++){
      const [x,z]=row[i],[a,b]=row[Math.max(0,i-1)],[u,v]=row[Math.min(row.length-1,i+1)]
      const angle=Math.atan2(a-u,b-v),dx=depth*Math.cos(angle),dz=-depth*Math.sin(angle)
      ground(x+dx/2,z+dz/2,depth,.075,'#ede7d7',.026,angle)
      ends.push([x+dx,z+dz])
    }
    area(ribbon(ends,.08),'#ede7d7',.026)
  }
  spaces(bays,3.88)
  spaces(Array.from({length:8},(_,i)=>[469.5+i*1.5,34.29-i*.61]),3.2)
  // Red-roofed courtyard, planting islands and the path around the fan.
  area(roundPaving([[396,108],[423.6,84.2],[433,89.8],[428.8,99.2],[418.2,107.8],[420.1,117.2],[424.1,126.7],
    [418.8,128.4],[414.9,124.3],[406.4,123.8],[399.1,118.9]],3),edge,.002).userData.surface={role:'plaza'}
  // Carry the reversing aisle to the service drive, with a clear walk around the walls.
  const bay=(u,v)=>[405.07+u*Math.cos(.7)+v*Math.sin(.7),116.32-u*Math.sin(.7)+v*Math.cos(.7)]
  area(roundPaving([bay(-.4,-3.25),bay(15,-3.25),bay(14,0),bay(12,3.6),bay(-.4,3.6)],.8),edge,.009).userData.surface={role:'parking'}
  for(let j=0;j<=5;j++)ground(...bay(j*1.68,1.6),.07,3.2,'#ede7d7',.002,.7)
  ground(...bay(4.2,3.2),8.47,.07,'#ede7d7',.002,.7)
  area(roundPaving([[447.2,80.4],[456.1,80.8],[465.3,83.6],[463.2,101.2],[459.1,126],[448.2,126],
    [440.1,120.4],[443.4,109.3]],2),edge,.003).userData.surface={role:'plaza'}
  // The pool junction clears the projecting corner of the last terraced building.
  const poolJunction=[476.7,90.65]
  link('fan-walk',[[462.9,85.13],[464.9,86],[470.3,88.4],poolJunction,[484.8,86.4],[491.6,81.3],[496.2,73.8],fanFork],2.46,edge,.015)
  link('fan-drive',[[464.9,86],[463.5,97.1],[462.5,108.9],[460.3,120.8],[457.8,126]],3.42,dark,.013,{role:'internal'})
  // Follow the coping of each pool. Keep the land between the pools open.
  const poolCrossing=[491.32,119.71],poolShore=[497.8,116.24],poolLanding=[518.1,122.2]
  link('pool-shore',[[461,126.5],[474,125.9],[486,126.7],[489.36,127.3],[490.8,120.2],poolCrossing,[492.7,118.4],[495,117.2],
    poolShore,[499.3,115.72],[506.6,118.1],[514.6,121.1],poolLanding],1.55,edge,.016)
  area(roundPaving([[516.15,120.8],[517.2,121.1],[517.07,120.05],[518.65,120.65],
    [520.35,121.6],[520.35,123.1],[518.6,123.2],[516.15,122.39]],1.1),edge,.02).userData.surface={role:'apron'}
  const poolEast=[511.92,100.02],poolWest=[497.65,112.3]
  link('pool-loop',[poolShore,poolWest,[494.3,110],[494.1,107.9],[497.7,96.5],[499.2,94.2],
    [501.1,93.8],[511.3,97.5],poolEast],1.04,edge,.012)
  const poolReturn=[poolEast,[508.7,112.4],[507.1,114.4],[504,113.9],poolWest]
  link('pool-return',[[511.84,99.4],...poolReturn,[497.22,112.19]],1.04,edge,.013,{points:poolReturn})
  link('pool-north-walk',[[494.1,107.9],[488.1,103.7],[485.1,98.8],[481.3,93.1],poolJunction],1.26,bare,.01)
  // Let the paved shore take precedence over the dirt surface up to the shared route node.
  const crossing={role:'path',id:'south-pool-crossing',points:[[462.5,108.9],[471.5,102],[475.8,105.6],
    [477,111.9],[482.1,115.5],poolCrossing],width:1.18}
  area(roundPaving(ribbon(crossing.points,crossing.width),crossing.width*1.3),bare,.01)
    .userData.surface={role:'soil',routes:[crossing]}
  const eastWalk=[poolEast,[515.2,103.4],[512.1,115.6],[517.6,118],poolLanding]
  link('pool-east-walk',[[511.44,99.52],...eastWalk],1.52,edge,.011,{points:eastWalk})
  // Southeast stand access and the apron beyond the diagonal joint.
  area([[521.5,303.5],[525,300],[530,302.5],[536.5,306.5],[538,310],
    [534,312],[528,311.5],[522,309]],edge,.006).userData.surface={role:'apron'}
  area([[537,304],[545,301],[555,303],[557,307],[556,311],[552,312],
    [549,315.5],[541,317],[538,313]],edge,.007).userData.surface={role:'apron'}
  q.finish()
}

export function buildSouth(world){
  seventh(world)
  courts(world,northRoof,'北侧风雨棚',true)
  courts(world,southRoof,'南侧风雨棚',true)
  courts(world,[-23.45,-.12,19.3,21.7],'北侧露天场')
  courts(world,[.2,28.2,20.6,24.6],'西侧露天场')
  courts(world,[.12,50.9,20.6,21.9],'西南露天场')
  courts(world,[23.35,51.35,21.9,22.1],'东南露天场')
  courts(world,[.15,72.9,20.7,22.1],'西训练场',false,true)
  courts(world,[23.05,73.05,21.3,22.0],'东训练场',false,true)
  residences(world)
  otherBuildings(world)
  paths(world)
}
