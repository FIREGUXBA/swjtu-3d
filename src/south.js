import * as T from 'three'
import {canvasMap,rng} from './kit.js'
import {METRES} from './scale.js'
import {torso,looks,pants,skin,model} from './life.js'
import {facade} from './teaching.js'

const m=1/METRES,pi=Math.PI,yaw=-.569
const chalk='#edeadf',ivory='#f7f2e7',steel='#9ca9ad',iron='#364d54'
const glass='#426875',oak='#bd7749',brick='#a45c43',honey='#dcb07a',slate='#68736e'
const stone='#c9c3b4',green='#537f4b',ink='#203c48',teal='#256763'
const sides=[-1,1],lit=new T.MeshBasicMaterial({color:0xfff6d9})
const cos=Math.cos(yaw),sin=Math.sin(yaw)
const shelter=(x,z)=>[439+(cos*x+sin*z)*m,-7+(cos*z-sin*x)*m]
const courtPose=(x,z,tx,y,tz)=>{
  const [a,b]=shelter(tx,tz)
  return [...shelter(x,z),a,y,b]
}
export const southSpots=[
  {name:'七号食堂 · 设计预览',short:'七号食堂',pin:[350,17,0],
    view:[362,18.6,42,350,5.8,1],walk:[350,26,350,4.7,5],
    inside:[350,5.8,347.5,1.84,-3.7],room:'中庭餐区',
    indoor:(x,z)=>Math.abs(x-350)<17.7&&z> -14.7&&z<14.7,
    note:'从湖边走进两翼之间的弧形中庭，天幕下有两条通往就餐区的通道。建筑参考校方设计效果图，室内为示意，尚未核实正式营业。'},
  {name:'南区网球场',short:'南区网球场',pin:[439,14,-7],
    view:[460,21,13,429,3.1,-11],walk:courtPose(-5.4,22,-5.4,2.9,0),
    inside:courtPose(-5.4,.12,0,1.3,-7.85),room:'风雨棚',
    indoor:(x,z)=>Math.abs(cos*(x-439)-sin*(z+7))<9.8&&Math.abs(sin*(x-439)+cos*(z+7))<10.25,
    note:'从知行路转入斜向支路，能走到蓝绿色的网球场。穿过风雨棚入口，在两片场地之间能看到球网和练球的同学。棚架和陈设为示意。'}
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
    const o=new T.Mesh(g,q.mat(c))
    o.position.set(m*x,y,m*z)
    o.scale.set(m,1,m)
    o.rotation.y=r
    q.group.add(o)
    return o
  }
  function slab(outline,y,h,c){
    const profile=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
    const g=new T.ExtrudeGeometry(profile,{bevelEnabled:false,depth:h})
    g.rotateX(-pi/2)
    shape(g,c,0,y)
  }
  function floor(w,d,y){q.floor((x,z)=>Math.abs(x)<w*m/2&&Math.abs(z)<d*m/2?y:null)}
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
  for(let j=-10;j<=10;j++)box(j*3.16,.103,0,.025,.005,53.7,'#ada99f')
  for(let j=-8;j<=8;j++)box(0,.104,j*3.16,66,.005,.028,'#ada99f')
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
    const map=canvasMap(128,128,c=>{
      c.strokeStyle='#2a4347';c.lineWidth=2.9
      for(let i=0;i<8;i++)for(const a of sides){
        c.beginPath();c.moveTo(i*32-96,0);c.lineTo(i*32-96+a*128,128);c.stroke()
      }
    })
    map.wrapS=map.wrapT=T.RepeatWrapping
    wire=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.21})
  }
  const g=new T.PlaneGeometry(w,h)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w,uv.getY(i)*h)
  k.shape(g,wire,x,y,z,r)
}

function courts(world,x,z,title,covered=false,players=false){
  const k=metric(world,x,z,yaw,'南区网球场·'+title)
  const {box,block,pipe,solid,floor,label}=k
  box(0,-.031,0,34.28,.166,36.16,'#496d93')
  floor(34.28,36.16,.057)
  for(const s of sides){
    const c=s*8.94
    box(0,.056,c,23.77,.01,10.97,'#438c79')
    for(const a of sides){
      for(const offset of [4.115,5.485])box(0,.065,c+a*offset,23.84,.01,.061,ivory)
      for(const d of [6.4,11.885])box(a*d,.065,c,.06,.01,d>10?10.98:8.23,ivory)
      pipe(0,.584,c+a*6.378,.055,.061,1.067,teal)
    }
    box(0,.064,c,12.812,.008,.057,ivory)
    screen(k,0,.557,c,12.72,.912,pi/2)
    box(0,1.025,c,.043,.055,12.79,ivory)
    block(0,c,.089,12.826)
    // Backstop mesh, side entry, and a low bench outside the doubles lines.
    screen(k,16.97*s,1.921,0,36,3.801,pi/2)
    block(16.97*s,0,.099,36)
    box(s*16.97,3.826,0,.069,.062,36,teal)
    box(s*16.97,.605,0,.103,1.012,35.9,'#296258')
    for(let j=-6;j<=6;j++)pipe(s*16.97,1.91,j*3,.049,.054,3.82,teal,7)
    for(const [a,b] of [[-17,-6.91],[-3.86,17]]){
      screen(k,(a+b)/2,1.612,17.98*s,b-a,3.124)
      box((a+b)/2,3.19,17.98*s,b-a,.076,.065,teal)
      block((a+b)/2,17.98*s,b-a,.067)
      const n=Math.ceil((b-a)/3.3)
      for(let j=0;j<n;j++)pipe(a+j*(b-a)/n,1.62,17.98*s,.047,.063,3.21,teal,7)
    }
    solid(8.37*s,.521,.21,2.913,.099,.544,oak)
    for(const a of sides)box(8.37*s+1.106*a,.254,.21,.103,.508,.5,iron)
    box(8.37*s,.792,.461,2.916,.414,.071,oak)
    if(covered){
      for(let j=-3;j<=3;j++){
        solid(s*16.763,4.68,j*5.96,.238,9.36,.238,steel)
        const truss=box(s*15.146,8.597,j*5.96,3.771,.148,.172,ivory)
        truss.rotation.z=-.868*s
        box(s*16.763,9.54,j*5.96,.358,.452,.358,steel)
      }
    } else for(const a of sides){
      pipe(s*16.87,4.25,a*9,.071,.123,8.5,slate)
      box(s*16.77,8.604,a*9,.628,.47,1.124,iron)
      box(s*16.416,8.577,a*9,.061,.364,1.017,lit)
    }
  }
  if(covered){
    for(let j=-3;j<=3;j++){
      const z=j*5.96
      box(0,9.613,z,33.8,.216,.213,iron)
      for(const s of sides){
        box(s*8.43,10.704,z,17.551,.314,.287,ivory).rotation.z=-s*.277
        box(s*8.43,10.917,z,17.727,.179,5.952,'#d2d7d4').rotation.z=-s*.277
        for(let i=0;i<5;i++){
          const x=(i+.5)*2.992
          box(x*s,10.842-.08*x,z,.124,Math.max(.079,2.474-.16*x),.124,steel)
        }
        box(s*8,9.465,z,4.06,.139,.477,lit)
      }
    }
    for(const a of sides)box(a*16.914,9.426,0,.372,.612,41.74,teal)
    box(-5.431,3.626,17.953,4.848,.85,.177,teal)
    label('网 球 场',-5.431,3.622,18.054,3.758,.651)
  }
  if(players){
    for(const s of sides)student(k,s*10.53,s<0?-9.404:-7.796,-s*pi/2,s<0?4:7,true)
    const ball=k.shape(new T.SphereGeometry(.047,8,5),'#dcdf46',-9.45,1.225,-9.14)
    ball.name='网球'
  }
  k.finish()
}

// Only Hongzhezai 1 and the switching building are labelled on the plan.
// The other footprints use architectural descriptions instead of assigning
// institutions to them. Their massing follows the plan, detailing is inferred.
function wing(k,x,z,w,d,n,type='cream',height=3.71){
  const {q,box,block}=k
  const h=n*height
  facade(q,x*m,h/2,z*m,w*m,h,d*m,n,type)
  block(x,z,w,d)
  box(x,.273,z,w+.23,.546,d+.222,slate)
  box(x,h+.201,z,w+.354,.421,d+.401,ivory)
  box(x,h+.411,z,w-.43,.147,d-.41,'#929898')
  for(const s of sides){
    box(x+s*(w-.14)/2,h+.684,z,.222,.42,d,ivory)
    box(x,h+.684,z+s*(d-.14)/2,w,.42,.222,ivory)
  }
}
function residences(world){
  const k=metric(world,408,26,yaw,'鸿哲斋1号楼')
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

function otherBuildings(world){
  const hall=metric(world,434,-57,.066,'承唐路南侧建筑')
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
  const quad=metric(world,440,30,yaw,'网球场东侧楼')
  for(const s of sides){
    wing(quad,12.352*s,0,8.37,38.148,3,'brick')
    wing(quad,0,s*15.718,16.2,6.732,3,'cream')
  }
  quad.box(0,4.161,-18.58,14.261,.256,4.063,steel)
  quad.finish()
  const end=metric(world,394,69,yaw,'知行路南段建筑')
  wing(end,0,0,70.948,42.77,3,'cream',4.37)
  for(const s of sides){
    end.box(0,6.56,21.47*s,21.61,12.99,.211,glass)
    for(let i=-4;i<=4;i++)end.box(i*2.57,6.61,21.61*s,.251,13.21,.32,ivory)
    end.box(0,4.229,22.437*s,20.99,.412,3.681,ivory)
    for(let i=0;i<5;i++)end.box(s*(20.3+i*2.1),13.75,0,1.3,.346,32.82,steel)
  }
  end.finish()
  const station=metric(world,388,90,yaw,'1、4号开关站')
  wing(station,0,-4.7,28.7,9.91,1,'brick',4.912)
  wing(station,6.63,4.611,15.42,8.71,1,'brick',4.912)
  station.finish()
}

function paths(world,trees){
  const q=world.kit(0,0,0,'南门片区地面')
  const {box,block,cylinder}=q,rand=rng(715)
  const dark='#777e7e',edge='#c0b9ad'
  function ground(x,z,w,d,c,y=.008,r=0){box(x,y-.047,z,w,.094,d,c,r)}
  function line(x,z,X,Z,width,c=stone,y=.009){
    const r=Math.atan2(z-Z,X-x),len=Math.hypot(X-x,Z-z)
    ground((x+X)/2,(z+Z)/2,len+.24,width,c,y,r)
  }
  function link(points,w,c=stone,y=.018){
    for(let i=1;i<points.length;i++)line(...points[i-1],...points[i],w,c,y+(i%2)*.003)
  }
  function tree(x,z,h=8,type=0){trees.plant(x,z,h,type)}
  function lamp(x,z){
    cylinder(x,2.31,z,.043,.078,4.62,iron,7)
    cylinder(x,4.789,z,.228,.11,.421,lit,9)
    cylinder(x,5.044,z,.09,.254,.124,iron,9)
    block(x,z,.135,.135)
  }
  // Lake approach. The middle of the esplanade lines up with the new bridge.
  ground(350,.2,41.27,36.86,stone,.004)
  ground(353,23.11,32.16,11.57,stone,.012)
  link([[371,1],[388,1]],5.41)
  link([[350,26],[326,26],[314,17]],3.1)
  link([[366,24],[380,24]],4.03)
  link([[330,-17.51],[355,-17.51],[394,-17.51]],3.16)
  for(const x of [332,369]){
    for(let i=0;i<5;i++)lamp(x,-14+i*7.5)
    for(let i=0;i<7;i++)tree(x+(x<350?-2:2),-13+i*5.2,8+i%4,i%2?0:2)
  }
  for(const [x,z,r] of [[340,21,2.18],[363,24,2.72],[376,12,2.83]]){
    cylinder(x,.221,z,r,r+.13,.431,edge,22)
    cylinder(x,.439,z,r-.113,r-.113,.042,green,22)
    for(let i=0;i<7;i++)trees.plant(x+Math.cos(i*.897)*r*.674,z+Math.sin(i*.897)*r*.674,1.45,0,true)
    block(x,z,r*1.678,r*1.678)
    cylinder(x,.581,z,r*.34,r*.42,.331,'#6e8b46',10)
  }
  // Under the long roof by Chengtang Road. Keep an access strip around it.
  ground(434,-57,39.7,52.423,edge,.003,.066)
  link([[434,-79],[433,-96]],4.15)
  link([[417,-55],[392,-55]],4.54)
  link([[450,-30],[459,-40],[456,-79],[451,-95]],4.2)
  for(let i=0;i<6;i++){
    tree(411,-77+i*8,9+i%4,i%3?0:3)
    tree(462,-79+i*7.18,8+rand()*4,i%3?0:2)
  }
  // The sports and residential blocks sit on a second, oblique grid.
  const at=(u,v)=>[421+cos*u+sin*v,6-sin*u+cos*v]
  const strip=(u,v,w,d,c,y)=>ground(...at(u,v),w,d,c,y,yaw)
  const lane=(x,z,w,d)=>{
    strip(x,z,w+1.51,d+1.51,edge,.01)
    strip(x,z,w,d,dark,.021)
  }
  lane(2,-5.74,69.7,4.976)
  lane(12.814,21.61,4.316,54.62)
  lane(-15.175,21.351,4.35,54.1)
  lane(5.21,48.33,59.43,4.62)
  for(let i=0;i<14;i++)strip(-29+i*4.8,-5.74,2.04,.067,chalk,.026)
  strip(-2.36,-21.54,42.748,21.7,edge,.006)
  strip(-.12,23.845,18.98,38.085,stone,.005)
  strip(28.852,20.43,21.54,44.06,stone,.004)
  strip(11.22,67.458,42.81,26.867,stone,.004)
  strip(17.49,88.31,18.157,12.14,stone,.005)
  strip(3,2.227,32.56,2.28,stone,.013)
  strip(8.6,24.29,2.531,43.55,stone,.011)
  strip(-6.441,23.4,16.022,4.36,stone,.017)
  strip(-14.039,65.61,3.935,35.661,stone,.007)
  strip(10.792,53.405,5.8,7.272,stone,.008)
  strip(18.49,31.56,6.953,2.87,stone,.009)
  link([[387,-21],[407,-26],[421,-36]],2.724)
  link([at(-15.175,23.61),[383,21.05]],3.281)
  link([at(-14.039,66.451),[368.25,56.45]],3.17)
  for(const u of [-19.1,16.389])for(let j=0;j<6;j++){
    const v=3.749+j*7.348
    tree(...at(u,v),8.2+j%4,j%2?2:0)
    if(j%2)lamp(...at(u+.77,v+2.166))
  }
  for(let j=0;j<6;j++){
    lamp(...at(-28.24+j*12.11,-2.495))
    tree(...at(-24.579+j*11.146,-1.4),10+j%2,3)
    if(j!==1)tree(...at(-7.432+j*7.11,51.968),7+j%4,0)
  }
  // Marked parking bays and a short cycle rack beside the residence.
  strip(-11.424,12.344,3.53,15.776,dark,.026)
  for(let j=0;j<=10;j++)strip(-11.424,4.566+j*1.558,3.51,.043,chalk,.033)
  for(let j=0;j<10;j++){
    if(j===2||j===5||j===8)continue
    const z=5.345+j*1.558,x=-11.442
    const paint=[glass,chalk,'#bc5538','#3e4a4c'][j%4]
    const car=(u,v,y,w,h,d,c)=>{
      const [x,z]=at(u,v)
      box(x,y,z,w,h,d,c,yaw)
    }
    car(x,z,.658,2.442,.674,1.039,paint)
    car(x-.029,z,1.075,1.536,.467,.972,ink)
    car(x-.036,z,1.344,1.267,.141,.948,paint)
    for(const a of sides){
      car(x-.042,z+.472*a,1.1,.082,.452,.063,paint)
      car(x-1.225,z+.309*a,.714,.048,.181,.237,lit)
      for(const b of sides)car(x+.747*a,z+.482*b,.333,.338,.467,.143,iron)
    }
    block(...at(x,z),2.417,1.068,yaw)
  }
  for(let i=0;i<4;i++){
    const p=at(-11.141,29.7+2.14*i)
    cylinder(p[0],1.231,p[1],.046,.056,2.462,iron,7)
  }
  box(at(-11.141,32.9)[0],2.511,at(-11.141,32.9)[1],2.351,.139,7.633,teal,yaw)
  block(...at(-11.141,32.9),2.223,7.162,yaw)
  const ring=new T.TorusGeometry(.172,.014,4,14)
  for(let j=0;j<14;j++){
    const v=29.953+j*.459
    const bike=(u,y,w,h,c)=>box(at(u,v)[0],y,at(u,v)[1],w,h,.043,c,yaw)
    for(const s of sides){
      const wheel=new T.Mesh(ring,q.mat(iron))
      const p=at(-11.164+s*.307,v)
      wheel.position.set(p[0],.352,p[1]);wheel.rotation.y=yaw;wheel.scale.y=METRES
      q.group.add(wheel)
    }
    bike(-11.161,.481,.603,.083,j%2?oak:teal)
    bike(-11.468,.752,.038,.754,iron)
    bike(-11.468,1.127,.121,.079,slate)
    bike(-11.031,.718,.043,.497,steel)
    bike(-11.021,.979,.136,.053,iron)
  }
  // South-gate lawn. Do not put fictitious station entrances on the green.
  link([[458,-38],[470,-27],[492,-20],[519,-25]],2.87)
  link([[474,-26],[486,-49],[490,-83],[494,-98]],2.81)
  for(let i=0;i<43;i++){
    const x=466+rand()*47,z=-78+rand()*60
    if(x>487&&x<498||z> -34&&z< -20||Math.abs(x-486-(z+49)*-.255)<4)continue
    tree(x,z,7+rand()*8,i%3?0:3)
  }
  for(let i=0;i<17;i++)tree(520+i*.87,-84+5.479*i,7+rand()*6,i%3?0:2)
  for(let i=0;i<18;i++)tree(464+i*3.97,19-.42*i+Math.sin(i*.471)*3,7+rand()*5,i%4?0:3)
  q.finish()
}

export function buildSouth(world,trees){
  seventh(world)
  courts(world,422,-19,'北场',false,true)
  courts(world,439,-7,'风雨棚',true,true)
  courts(world,429,48,'南场')
  residences(world)
  otherBuildings(world)
  paths(world,trees)
}
