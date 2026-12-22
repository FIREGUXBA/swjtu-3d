import * as T from 'three'
import {batch,canvasMap,rng} from '../kit.js'
import {METRES} from '../scale.js'
import {gateRoad} from '../plan.js'
import {mallZ} from '../library/site.js'
import {grassHeight} from './index.js'
import {avenueZ,avenuePoint,brickLeft,brickRight} from './layout.js'
import {standingFigure,archPortrait,glassBust,springBust} from './sculptures.js'

const {PI,sin,cos}=Math, sides=[-1,1], yaw=Math.atan(.104), forward=PI/2+yaw
const iron=0x353d40, silver=0xbcc1bf, edge=0x727d80, milk=0xfffae0
const up=new T.Vector3(0,1,0)

// Model once, in metres. Apply the horizontal conversion outside all local
// rotations (especially the inclined rods, sleeves and sloping display faces).
function place(k,world,sites,build){
  if(!sites.length)return
  const local=world.kit(),footprints=[]
  local.block=(x,z,w,d,r=0)=>footprints.push([x,z,w,d,r])
  build(local)
  const poses=sites.map(([x,z,r=0,y=0])=>{
    const pose=new T.Matrix4().makeRotationY(r).scale(new T.Vector3(1/METRES,1,1/METRES)).setPosition(x,y,z)
    for(const [u,v,w,d,a] of footprints){
      const p=new T.Vector3(u,0,v).applyMatrix4(pose)
      k.block(p.x,p.z,w/METRES,d/METRES,a+r)
    }
    return pose
  })
  if(sites.length===1){
    local.group.updateMatrixWorld(true)
    for(const part of local.group.children.slice()){
      part.matrixAutoUpdate=false
      part.matrix.multiplyMatrices(poses[0],part.matrixWorld)
      k.group.add(part)
    }
    return
  }
  for(const part of batch(local.group).children){
    const instances=new T.InstancedMesh(part.geometry,part.material,poses.length)
    poses.forEach((pose,i)=>instances.setMatrixAt(i,pose))
    instances.castShadow=instances.receiveShadow=true
    k.group.add(instances)
  }
}

function rod(k,a,b,r,color){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),axis=q.clone().sub(p)
  const m=k.cylinder(...p.lerp(q,.5).toArray(),r,r,axis.length(),color,6)
  m.quaternion.setFromUnitVectors(up,axis.normalize())
}

function mesh(k,g,color,x=0,y=0,z=0){
  const m=new T.Mesh(g,k.mat(color))
  m.position.set(x,y,z)
  k.group.add(m)
  return m
}

function gateLamp(k){
  const {cylinder}=k
  const ring=(y,r,h,col)=>cylinder(0,y,0,r,r,h,col,12)
  ring(.047,.246,.115,iron)
  ring(.838,.161,1.51,iron)
  for(let i=0;i<16;i++)ring(.149+i*.094,.218,.029,edge)
  for(const s of sides)for(const t of sides){
    cylinder(.115*s,.843,.115*t,.019,.022,1.5,iron,6)
    cylinder(.102*s,4.82,.102*t,.026,.033,6.42,iron,6)
  }
  for(const y of [1.69,3.24,4.79,6.34,7.89,9.94]){
    ring(y,.148,.316,iron)
    for(const q of [-1,0,1])ring(y+.113*q,.186,.027,q?edge:silver)
  }
  ring(8.92,.159,1.77,0xf6f7ef)
  ring(10.12,.172,.092,iron)
  k.block(0,0,.41,.41)
}

function discLamp(k){
  const {cylinder}=k
  cylinder(0,.07,0,.151,.182,.17,edge,8)
  cylinder(0,1.69,0,.051,.082,3.23,silver,9)
  cylinder(0,3.24,0,.087,.06,.18,edge,9)
  cylinder(0,3.35,0,.284,.084,.083,milk,16)
  cylinder(0,3.399,0,.317,.314,.043,edge,16)
  cylinder(0,3.451,0,.094,.315,.063,silver,16)
  k.block(0,0,.23,.23)
}

// Teaching 3 has slim grey poles with an angled flat head over the brick path.
function armLamp(k){
  k.box(0,.036,0,.32,.096,.32,edge)
  k.cylinder(0,1.58,0,.061,.084,3.08,edge,8)
  k.box(0,3.316,-.292,.118,.104,.783,edge).rotation.x=.625
  k.box(0,3.311,-.38,.101,.026,.507,milk).rotation.x=.625
  k.block(0,0,.24,.24)
}

function plazaLamp(k){
  const bronze=0x9b744b
  k.cylinder(0,.55,0,.182,.222,1.15,bronze,10)
  k.cylinder(0,4.08,0,.094,.135,6.04,bronze,10)
  const globe=new T.SphereGeometry(.196,10,7)
  for(const [x,z] of [[0,0],[.84,0],[-.84,0],[0,.84],[0,-.84]]){
    if(x||z)rod(k,[0,6.68,0],[x,7.02,z],.071,bronze)
    k.cylinder(x,7.29,z,.112,.072,.83,bronze,8)
    k.cylinder(x,7.67,z,.165,.122,.18,bronze,8)
    mesh(k,globe,0xfff8e9,x,7.89,z)
  }
  k.block(0,0,.44,.44)
}

function groveBench(k){
  for(const s of sides){
    k.box(s*1.26,.196,0,1.34,.426,.51,0xc5bcb0)
    k.box(0,.384,s*.177,1.2,.052,.049,iron)
  }
  k.box(0,.187,0,.052,.394,.32,edge)
  for(let i=-3;i<=3;i++)k.box(0,.437,i*.08,3.94,.056,.072,i%2?0x835c44:0x916a4e)
  k.block(0,0,3.94,.55)
}

function hydrant(k){
  const red=0x993832,rail=0xbaa988
  k.cylinder(0,.32,0,.092,.102,.68,red,8)
  k.cylinder(0,.693,0,.053,.145,.125,red,8)
  k.cylinder(0,.502,0,.073,.073,.408,red,8).rotation.z=PI/2
  for(const s of sides){
    for(const t of sides)k.box(s*.63,.19,t*.56,.058,.42,.058,rail)
    k.box(s*.63,.395,0,.06,.068,1.18,rail)
    k.box(0,.395,s*.56,1.2,.068,.06,rail)
  }
  k.block(0,0,1.32,1.18)
}

function sortingBin(k){
  for(const s of sides){
    k.box(s*.486,.53,0,.086,1.09,.48,0xbab5a9)
    k.box(s*.218,.383,0,.416,.724,.448,iron)
    k.box(s*.218,.371,-.229,.364,.654,.018,s>0?0x257496:0xa2394b)
  }
  k.box(0,1.035,0,1.1,.06,.52,0xdad5c9)
  k.block(0,0,1.06,.48)
}

function stoneBall(k){
  const foot=[[.214,-.016],[.214,.044],[.18,.054],[.197,.074],[.162,.088],[.176,.107],[.117,.132]]
  mesh(k,new T.LatheGeometry(foot.map(([r,y])=>new T.Vector2(r,y)),12),0x969896)
  const stone=canvasMap(256,128,c=>{
    const random=rng(38)
    c.fillStyle='#bababa';c.fillRect(0,0,256,128)
    for(let i=0;i<9200;i++){
      c.fillStyle=i%2?'#27262491':'#faf9fcaf';c.fillRect(random()*256,random()*128,1,1)
    }
    c.fillStyle='#53535566';c.fillRect(0,64,256,1)
  })
  mesh(k,new T.SphereGeometry(.205,20,14),new T.MeshStandardMaterial({map:stone,roughness:.69}),0,.295,0)
  // The grid adds the pedestrian radius on both sides of the narrow foot.
  k.block(0,0,.23,.23)
}

function bollard(k){
  k.cylinder(0,.012,0,.114,.114,.042,iron,8)
  k.cylinder(0,.374,0,.064,.064,.728,iron,8)
  for(const y of [.307,.594])k.cylinder(0,y,0,.066,.066,.105,0xf3bc36,8)
  k.block(0,0,.18,.18)
}

// The yellow ring crosses the cast tread. Draw both once on a flush disc.
function cover(k){
  const map=canvasMap(256,256,c=>{
    c.translate(128,128)
    for(const [r,color] of [[128,'#393530'],[125,'#a49b89'],[119,'#514a41'],[116,'#93897b'],
      [111,'#eac23a'],[97,'#857e74'],[20,'#554d41'],[18,'#9a9180']]){
      c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill()
    }
    for(const s of sides){
      c.fillStyle='#4c463e';c.fillRect(s*72-9,-27,18,54)
      c.fillStyle='#a29a8b';c.fillRect(s*72-7,-25,14,50)
      c.fillStyle='#403d38';c.beginPath();c.arc(0,93*s,4,0,2*PI);c.fill()
    }
    for(let x=-105;x<=105;x+=15)for(let y=-105;y<=105;y+=15){
      const r=Math.hypot(x,y)
      if(r>109||r<22||Math.abs(x)===75&&Math.abs(y)<30)continue
      c.fillStyle='#4c433a';c.fillRect(x-4,y,10,2);c.fillRect(x,y-4,2,10)
      c.fillStyle='#c9bfaa';c.fillRect(x-5,y-1,10,1);c.fillRect(x-1,y-5,1,10)
    }
    const random=rng(222)
    for(let i=0;i<3200;i++){
      c.fillStyle=i%3?'#4e42372c':'#e3dac226'
      c.fillRect(random()*256-128,random()*256-128,1+random()*3,1+random()*2)
    }
  })
  mesh(k,new T.CircleGeometry(.414,32).rotateX(-PI/2),new T.MeshStandardMaterial({map,roughness:.8}),0,.004)
}

function greenLamp(k){
  const enamel=0x19735e
  for(const s of sides){
    k.cylinder(s*.31,.18,0,.079,.087,.39,enamel,8)
    rod(k,[s*.31,.2,0],[0,2.48,0],.052,enamel)
  }
  k.cylinder(0,3.475,0,.047,.061,2.08,enamel,8)
  k.box(0,5.063,0,.175,1.19,.191,milk)
  for(const s of sides){
    k.box(s*.104,5.065,0,.038,1.26,.256,iron)
    k.box(0,5.064+s*.612,0,.24,.047,.256,iron)
  }
  k.block(0,0,.7,.19)
}

function cameraArm(k){
  // The transverse arm just inside the gate has three hooded cameras.
  k.cylinder(0,.15,0,.193,.217,.34,edge,10)
  k.cylinder(0,2.735,0,.085,.133,5.48,silver,10)
  k.box(0,4.35,0,.32,.672,.253,edge)
  k.box(0,5.42,4.05,.142,.158,8.25,edge)
  rod(k,[0,4.87,0],[0,5.406,1.16],.046,silver)
  for(const z of [.84,4.75,8.08]){
    k.box(0,5.603,z,.107,.265,.101,edge)
    k.box(-.032,5.746,z,.486,.165,.151,silver).rotation.z=-.23
    k.box(.01,5.832,z,.537,.034,.177,iron).rotation.z=-.23
    k.cylinder(.209,5.69,z,.056,.061,.05,iron,10).rotation.z=-PI/2-.23
  }
  k.block(0,0,.38,.38)
}

function bin(k){
  const paint=0x514641
  k.box(0,.061,0,.95,.153,.385,iron)
  for(const s of sides){
    k.box(s*.238,.438,0,.453,.639,.415,paint)
    k.box(s*.238,.776,0,.422,.045,.37,iron)
    k.box(s*.456,.852,0,.051,.22,.416,paint).rotation.z=-s*.215
    k.box(s*.24,.434,.213,.349,.52,.014,0x62564c)
  }
  k.box(0,.85,0,.073,.239,.416,paint)
  k.box(0,.982,0,1.03,.061,.48,iron)
  k.block(0,0,.97,.4)
}

function railPier(k,x=0){
  k.box(x,1.106,0,.537,2.24,.548,0x954f40)
  for(let j=1;j<=19;j++)k.box(x,j*.11,0,.541,.009,.552,0xb77d64)
  k.box(x,2.224,0,.582,.102,.604,0xb09e8c)
  k.box(x,2.291,0,.625,.059,.648,0x786e65)
  k.block(x,0,.537,.548)
}

function railPanel(k){
  railPier(k,-1.79)
  k.box(0,.237,0,3.58,.528,.326,0x954f40)
  k.box(0,.517,0,3.58,.042,.366,0x8b8074)
  for(let j=1;j<=4;j++)k.box(0,j*.11,0,3.08,.01,.331,0xb77d64)
  for(const y of [.658,1.824,1.948])k.box(0,y,0,3.125,.044,.045,iron)
  for(let i=-8;i<=8;i++)k.box(i*.166,1.295,0,.026,1.52,.031,iron)
  for(const s of sides){
    k.box(s*1.43,1.278,0,.035,1.45,.052,iron)
    k.box(s*1.43,1.862,0,.027,.282,.033,iron,s*.04).rotation.z=-s*.72
  }
  k.block(0,0,3.58,.36)
}

function stationCanopy(k){
  // Narrow continuous eave along the satellite image's shorter west wing.
  const wood=0x684632
  for(let i=-2;i<=2;i++){
    const x=i*5.16
    k.box(x,1.682,.75,.32,3.37,.32,0xa58d78)
    k.box(x,.23,.75,.43,.47,.43,0x81756a)
    k.box(x,3.31,.75,.47,.21,.47,wood)
    k.block(x,.75,.43,.43)
    k.box(x,3.56,0,.18,.16,2.47,wood).rotation.x=.17
  }
  k.box(0,3.37,.75,22.8,.16,.19,wood)
  k.box(0,3.71,0,22.88,.15,2.54,0xab5d3e).rotation.x=.17
  for(let i=-40;i<=40;i++)rod(k,[i*.28,4.01,-1.23],[i*.28,3.58,1.23],.04,0xc77a50)
}

function gateFurniture(put,print){
  const gate=(x,d)=>{
    const i=gateRoad.findIndex(p=>p[0]>x),[a,b]=gateRoad[i-1],[c,e]=gateRoad[i]
    const m=(e-b)/(c-a)
    return [x,b+(x-a)*m+d,Math.atan(-m)]
  }
  const lights=[]
  for(const s of sides){
    const [x,z,r]=gate(401.1,s*7.12)
    lights.push([x,z,r])
    put([[x,z,r+PI/2]],m=>banners(m,print))
    // The ribbed columns alternate with the trees. There is no second
    // pair blocking the crossing landing or the gate's turning walks.
    for(const u of [424.84,443.52,461.64,476.14])lights.push(gate(u,s*4.81))
  }
  put(lights,gateLamp)
  put([gate(482.58,-4.61)],cameraArm)
  put([gate(461,-4.88),gate(426.02,4.89),gate(412.1,-4.91)],bin)
  const panels=[]
  // Brick line behind the verge, with a walk-through at x=447.
  for(const [start,n] of [[400.4,22],[449.1,15]]){
    const rail=i=>{
      const x=start+i*3.58*cos(.047)/METRES
      return [x,-114.46-(x-412)*Math.tan(.047),.047]
    }
    for(let j=0;j<n;j++)panels.push(rail(j+.5))
    put([rail(n)],railPier)
  }
  put(panels,railPanel)
  put([[403.48,-124.26,.04]],stationCanopy)
}

function avenueLights(put,world){
  // The pale disc lamps are immediately outside the side walk. The much taller
  // green column lamps stand farther back in the border, on splayed feet.
  const discs=[],green=[],arms=[]
  for(const s of sides){
    for(const x of [33.1,44.1,53.4,64.1,72.2,82.8,93.4,s>0?99.12:101.4,s>0?112.24:113.8,124.2,134.8,148.6,159,169.4,179.9,
      190.65,207.4,218.6,228.8,239.6,254.2,264.1,282.7,293.3,303.9,314.7,325.4,332,344.6,354,364.35,374.5]){
      if(s>0&&(x<75||x>330||x===190.65||x===207.4||x===228.8||x===293.3))continue
      const arm=s>0&&x<160
      const wide=x>=179&&x<=224||x>268&&x<300
      const z=s>0&&x<295?avenueZ(x,brickRight+.59):x<60?-66.96-(x-32.74)*.113:mallZ(x)+s*(wide?8.93:8.59)
      if(world.blocked(x,z))continue
      if(arm)arms.push([x,z,yaw])
      else discs.push([x,z,yaw])
    }
  }
  for(const x of [37.26,58.73,87.48,108.66,131.2,163.8,185.36,210,233.49,254.6,287.3,308.2,323.1]){
    const z=x<60?-67.36-(x-32.74)*.113:mallZ(x)-(x<137?9.37:10.13)
    if(!world.blocked(x,z))green.push([x,z,yaw])
  }
  put(discs,discLamp)
  put(arms,armLamp)
  put(green,greenLamp)
}

function entryBooth(k){
  const glass=0x63797f
  k.box(0,.43,0,1.51,.88,1.69,silver)
  k.box(0,1.52,0,1.43,1.31,1.58,glass)
  for(const s of sides){
    for(const t of sides)k.box(.727*s,1.52,.804*t,.068,1.39,.066,edge)
    k.box(.35*s,1.52,-.802,.024,1.39,.04,silver)
    k.box(.73*s,1.52,0,.042,1.39,.03,silver)
  }
  k.box(0,2.23,0,1.74,.14,1.9,milk)
  k.box(.92,.58,-.98,.31,1.2,.32,iron)
  for(let i=0;i<10;i++)k.box(.92,1.34+i*.283,-.98,.085,.284,.078,i%2?0x963941:milk)
  k.block(0,0,1.53,1.71)
  k.block(.92,-.98,.31,.32)
}

function serviceCabinet(k){
  k.box(0,1.07,0,1.53,2.15,1.06,0x493339)
  for(const s of sides)k.box(s*.78,1.07,0,.05,2.16,1.14,edge)
  k.box(0,2.18,0,1.69,.074,1.24,silver)
  for(let i=0;i<27;i++)k.box(0,.08+.078*i,-.54,1.52,.052,.05,i<12?silver:0x643442)
  k.box(0,1.59,-.583,.5,.34,.025,0xdfded8)
  k.box(0,1.62,-.6,.43,.064,.016,0x9b4d47)
  k.block(0,0,1.64,1.12)
}

function treeFence(k){
  for(let side=0;side<4;side++){
    const a=side*PI/2,c=cos(a),s=sin(a)
    for(const y of [.09,1.18])k.box(1.24*s,y,1.24*c,2.52,.052,.057,0x927b60,a)
    for(let i=-6;i<=6;i++)k.box(1.24*s+c*i*.19,.62,1.24*c-s*i*.19,.049,1.21,.049,0x8e7256,a)
  }
  k.block(0,0,2.5,2.5)
}

function libraryWalk(put){
  const at=(x,d)=>[x,avenueZ(x,d),yaw]
  put([[20.23,-46.51,-.16]],plazaLamp)
  // The orange seat pads share the collision of the existing plaza ledge.
  put([[22.83,-58.32,-.195]],k=>{
    for(const s of sides)k.box(1.59*METRES,.385,s*2.32,.439,.076,3.17,0xc67843)
  })
  put([at(48.87,-9.36),at(54.86,-13.16)],groveBench)

  // Keep the centre ball in the gap between the two shuttle lanes.
  const balls=[[33.47,-63.99],at(83.85,12.28),at(80.54,12.28)]
  for(const x of [33.3,74.42,144.08])for(const d of [brickLeft+.175,brickLeft+3.15,brickRight+.42]){
    const site=[...avenuePoint(x,d),yaw]
    balls.push(site)
    if(x===144.08)put([site],k=>{
      k.box(-.195,.302,0,.029,.051,.147,0xf5f2ed)
      if(d>brickLeft+.2)k.box(-.211,.302,-.019,.006,.035,.104,0xce2941)
    })
  }
  put(balls,stoneBall)
  put([at(84.39,13.68)],entryBooth)
  put([[...at(127.98,12.92),grassHeight]],serviceCabinet)
  put([[...at(129.62,13.52),grassHeight]],treeFence)
  put([[...at(86.44,12.68),grassHeight],[...at(131.29,12.56),grassHeight]],hydrant)
  put([at(88.4,11.85),at(133.18,11.85)],sortingBin)
  // A short taped barrier at the edge of the bike bays, clear of the through path.
  put([[...avenuePoint(89.63,brickLeft-.23),yaw]],k=>{
    for(const s of sides){
      k.cylinder(.47*s,.025,0,.165,.189,.049,edge,8)
      k.cylinder(.47*s,.337,0,.032,.139,.59,iron,12)
    }
    for(let i=-4;i<=4;i++)k.box(i*.105,.598,0,.106,.046,.02,i%3?milk:0xb94b4b)
    k.block(0,0,1.26,.29)
  })
  put([151.71,152.56,153.41,154.26].map(x=>at(x,11.75)),bollard)
  put([[26.19,-61.08,-.195],[24.81,-55.19,-.195],at(99.96,6.55),at(125.52,8.45),
    at(127.13,6.25),at(143.27,6.25),at(150.46,10.5),at(158.32,6.3)],cover)
}

// The grey seats are splayed folded panels. The short returns form two low
// L-shaped groups at either end of the longer bench facing the walk.
function seats(k){
  function folded(x,z,w,h,d,r=0){
    const g=new T.BoxGeometry(w,h,d),p=g.attributes.position
    for(let i=0;i<p.count;i++)if(p.getY(i)<0){
      p.setX(i,p.getX(i)*(1-.148/w))
      p.setZ(i,p.getZ(i)*(1-.11/d))
    }
    g.computeVertexNormals()
    mesh(k,g,h>.5?0x9ba7b0:0xa9b4bb,x,h/2,z).rotation.y=r
    k.box(x,.018,z,w-.19,.051,d-.162,0x444e54,r)
    k.block(x,z,w,d,r)
  }
  folded(0,0,3.14,.452,.609)
  k.box(0,.626,-.19,1.712,.41,.188,0x9daab3).rotation.x=-.139
  for(const s of sides){
    folded(s*2.97,-.58,.79,.445,1.79)
    folded(s*3.71,-1.087,.792,.797,.81)
    folded(s*5.127,-.973,1.936,.445,.719)
    folded(s*5.783,-.231,.744,.79,.798)
  }
}

function skyline(k){
  // The stepped end, the large rounded crest and the low lobes form one
  // continuous folded outline. Keep both tips inside the original plinth.
  const p=new T.Shape()
  p.moveTo(-5.62,0)
  let ledge=0
  for(const [x,y,r] of [[-5.38,.22,.05],[-5.13,.59,.066],[-4.72,1.08,.09],
    [-3.91,1.56,.143],[-2.91,1.84,.165]]){
    p.lineTo(x-.065,ledge)
    p.quadraticCurveTo(x,ledge,x,ledge+.065)
    p.lineTo(x,y-r)
    p.quadraticCurveTo(x,y,x+r,y)
    ledge=y
  }
  p.quadraticCurveTo(-2.3,1.82,-2.09,1.74)
  p.bezierCurveTo(-1.84,1.69,-1.57,2.19,-1.04,2.19)
  p.bezierCurveTo(-.54,2.19,-.49,1.73,-.43,1.31)
  p.lineTo(-.29,1.31)
  p.quadraticCurveTo(-.16,1,.14,1)
  for(const [x,y,end,h] of [[.53,1.21,.87,.95],[1.28,1.14,1.88,.79],
    [2.07,.95,2.4,.83],[2.82,1,3.27,.88],[3.46,.91,3.72,.76],[3.92,.83,4.22,.63]]){
    p.quadraticCurveTo(x-.15,y,x,y)
    p.bezierCurveTo(end-.17,y,end-.23,h,end,h)
  }
  p.bezierCurveTo(4.81,.585,4.42,.22,5.13,.126)
  p.lineTo(5.62,0)
  p.closePath()
  const g=new T.ExtrudeGeometry(p,{depth:1.48,curveSegments:8,bevelThickness:.028,bevelSize:.025,bevelSegments:3})
  const paint=new T.MeshStandardMaterial({color:0x344dbe,emissive:0x09114b,roughness:.34,metalness:.12})
  mesh(k,g,paint,0,.082,-.74)
  k.box(0,.03,0,11.27,.094,1.25,0x525763)
  k.block(0,0,11.4,1.48)
}

// Shared print sheet for wayfinding signs and gate banners.
function artwork(){
  const W=960,H=384
  const map=canvasMap(W,H,c=>{
    const white='#fffefb'
    function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
    function poly(points,color){
      c.beginPath();c.moveTo(...points[0])
      for(const p of points.slice(1))c.lineTo(...p)
      c.closePath();c.fillStyle=color;c.fill()
    }
    function text(label,x,y,size,color,maxWidth){
      c.font=`bold ${size}px "PingFang SC","Microsoft YaHei",sans-serif`
      c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
      c.fillText(label,x,y,maxWidth)
    }
    rect(0,0,W,H,'#104f8d')
    text('4号教学楼',193,34,43,white,331)
    poly([[39,190],[323,86],[346,147],[309,163],[331,302],[243,313],[210,193],[130,222],[146,290],[69,308]],'#d2e1ed')
    rect(108,305,196,17,'#76d8f6')
    text('校史博物馆',200,347,29,white,308)
    for(const [i,title] of ['↑  图书馆','↙  二号教学楼','↘  五号教学楼','↓  南门'].entries()){
      const y=i*96
      rect(400,y,392,88,i%2?'#006fad':'#0464a5')
      text(title,596,y+44,48,white,354)
    }
    const banner=c.createLinearGradient(0,0,0,H)
    banner.addColorStop(0,'#b72422');banner.addColorStop(1,'#dc4630')
    rect(800,0,152,H,banner)
    for(const [i,ch] of [...'西南交通大学'].entries())text(ch,876,40+i*48,38,'#fff0bb',97)
    poly([[800,321],[883,346],[952,315],[952,360],[877,373],[800,343]],'#f5bd6a')
  })
  const finish=new T.MeshStandardMaterial({map,roughness:.75})
  return (k,[u,v,w,h],x,y,z,width,height,ry=0)=>{
    const g=new T.PlaneGeometry(width,height),a=g.attributes.uv
    for(let i=0;i<a.count;i++)a.setXY(i,(u+w*a.getX(i))/W,1-(v+h*(1-a.getY(i)))/H)
    mesh(k,g,finish,x,y,z).rotation.y=ry
  }
}

function guidepost(k,print){
  k.box(0,1.383,0,.23,2.79,.23,silver)
  k.box(0,.053,0,.351,.12,.296,edge)
  for(let i=0;i<4;i++){
    const y=2.303-i*.296
    k.box(0,y,0,.47,.281,.403,0x0b406d)
    print(k,[403,1+96*i,385,85],0,y,.205,.459,.232)
  }
  k.block(0,0,.351,.295)
}

function directory(k,print){
  k.box(0,1.148,0,.937,2.313,.142,0xaab2b4)
  k.box(0,.289,0,.945,.623,.168,0x918877)
  k.box(0,1.349,.084,.928,.965,.094,0x123962)
  print(k,[2,0,379,382],0,1.349,.135,.923,.95)
  k.block(0,0,.937,.185)
}

function banners(k,print){
  for(const s of sides){
    k.box(s*.571,4.13,0,.598,2.388,.027,0xb33226)
    for(const t of sides){
      print(k,[803,1,145,381],s*.571,4.13,t*.018,.593,2.374,t<0?PI:0)
      k.box(s*.503,4.13+t*1.212,0,.876,.041,.044,iron)
    }
  }
}

export function avenueFurniture(k,world,plaque){
  const put=(sites,build)=>place(k,world,sites,build)
  const at=(x,offset,r=forward)=>[x,mallZ(x)+offset,r]
  // The statue stands at the end of the square grid between Teaching 2 and 5.
  // Both portraits face the south gate. The arch spans the grass across the
  // path from the history museum, immediately beyond the transverse walk.
  put([[200.18,-78.22,forward]],standingFigure)
  put([[60.55,-62.13,forward]],archPortrait)
  put([[...at(111.5,-9.75,yaw),grassHeight]],glassBust)
  put([[157.65,avenueZ(157.65,12.73),PI+yaw,grassHeight]],m=>springBust(m,plaque))
  put([[35.78,-59.54,PI+yaw]],skyline)
  put([[295.4,-90.47,PI+yaw]],seats)
  libraryWalk(put)
  const print=artwork()
  put([[133.38,avenueZ(133.38,13.04),PI+yaw,grassHeight]],m=>guidepost(m,print))
  put([at(168.4,-8.94)],m=>guidepost(m,print))
  put([at(135.75,-9.29,yaw+.22)],m=>directory(m,print))
  gateFurniture(put,print)
  avenueLights(put,world)
}
