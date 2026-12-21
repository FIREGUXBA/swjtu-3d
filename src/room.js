import * as T from 'three'
import {batch,canvasMap,mat} from './kit.js'
import {METRES} from './scale.js'
import {dormSite} from './survey.js'

// Room 108 shares the metre-based local frame of dorm.js. Only articulated
// pieces and user-controlled finishes live here, outside the baked district.
const X=x=>245+x/METRES, Z=z=>180+z/METRES
const anchor=(x,y,z)=>dormSite.xyz(X(x),y+.09,Z(z))
const view=(x,z,tx,ty,tz,eye)=>dormSite.pose([X(x),Z(z),X(tx),ty+.09,Z(tz),...(eye?[eye]:[])])
const PI=Math.PI
const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry()
const invisible=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide})
function mesh(parent,geometry,material,x,y,z){
  const part=new T.Mesh(geometry,mat(material))
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
function box(parent,x,y,z,w,h,d,c){
  const part=mesh(parent,cube,c,x,y,z)
  part.scale.set(w,h,d)
  return part
}
function panel(parent,x,y,z,w,h,material,yaw=0){
  const part=mesh(parent,plane,material,x,y,z)
  part.scale.set(w,h,1)
  part.rotation.y=yaw
  return part
}
function pivot(parent,x,y,z){
  const part=new T.Group()
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
function basic(color,options){
  return new T.MeshBasicMaterial({color,toneMapped:false,...options})
}
function controls(){
  return [
    {id:'door',name:'宿舍门',on:'打开',off:'关上',initial:true,
      anchor:anchor(1.116,1.231,.849),view:view(-.83,-.15,1.33,2.08,.02)},
    {id:'lamp',name:'台灯',on:'点亮',off:'熄灭',initial:true,
      anchor:anchor(5.51,1.156,-1.795),view:view(5.528,-.685,5.551,1.048,-1.818,1.29)},
    {id:'laptop',name:'笔记本电脑',on:'翻开',off:'合上',initial:true,
      anchor:anchor(5.763,.976,-1.861),view:view(5.846,-.685,5.771,.991,-1.852,1.29)},
    {id:'curtain',name:'窗帘',on:'拉上',off:'拉开',initial:false,
      anchor:anchor(7.079,1.79,-1.668),view:view(5.907,.41,7.144,1.648,-1.073)},
    {id:'ac',name:'空调',on:'开启',off:'关闭',initial:false,
      anchor:anchor(7.025,2.951,.16),view:view(5.218,.05,7.06,2.707,.195)}
  ]
}

const doorX=1.498,travel=1.438
export function addRoom(scene,world){
  const group=pivot(scene,...dormSite.xyz(X(0),.09/METRES,Z(0)))
  group.rotation.y=dormSite.yaw
  group.scale.setScalar(1/METRES)
  group.name='天佑斋 6 栋 · 108'
  group.userData.dynamic=true
  const live=pivot(group,0,0,0)
  const items=controls()
  const animations={},builders={door:doorPanel,lamp:taskLight,laptop:notebook,curtain:windowFabric,ac:airConditioner}
  for(const item of items){
    const mount=pivot(live,0,0,0)
    mount.name=item.name
    const apply=builders[item.id](mount,item)
    mount.traverse(part=>{
      if(!part.isMesh)return
      part.userData.roomItem=item.id
      part.castShadow=false
    })
    item.state=item.initial
    animations[item.id]={apply,phase:Number(item.state),item}
    apply(Number(item.state),0)
  }
  // Keep the scene's light count constant to avoid recompiling all material
  // variants on the threshold. This lamp only reaches the desktop.
  const lamp=live.getObjectByProperty('type','PointLight')
  if(lamp)group.add(lamp)
  const rename=namePlate(live)
  let time=0, cameraPosition=null
  function doorwayBusy(){
    if(!cameraPosition)return false
    const [x,z]=dormSite.local(cameraPosition.x,cameraPosition.z)
    return Math.abs(x-X(doorX))<.462/METRES && Math.abs(z-Z(0))<1.13/METRES && cameraPosition.y<2.65/METRES
  }
  const blocked=world.blocked
  const smooth=t=>t*t*(3-2*t)
  world.blocked=(x,z,feet)=>{
    if(blocked(x,z,feet))return true
    const [a,b]=dormSite.local(x,z)
    return Math.abs(a-X(doorX))<.371/METRES &&
      Math.abs(b-Z(travel*smooth(animations.door.phase)))<1.026/METRES
  }
  function set(id,value,instant=false){
    const animation=animations[id]
    if(!animation?.item)return false
    if(id==='door'&&!value&&animation.phase>0&&doorwayBusy())return false
    animation.item.state=!!value
    if(instant){
      animation.phase=Number(!!value)
      animation.apply(animation.phase,time)
      live.updateMatrixWorld(true)
    }
    return true
  }
  const seconds={door:.91,lamp:.34,laptop:.72,curtain:1.12,ac:.63}
  function update(dt,camera){
    cameraPosition=camera.position
    const [x,z]=dormSite.local(cameraPosition.x,cameraPosition.z)
    const near=Math.abs(x-247)<11&&Math.abs(z-Z(0))<11&&cameraPosition.y<7
    const entering=near&&!live.visible
    live.visible=near
    const door=animations.door
    const inside=x>X(doorX)
    const [anchorX,anchorZ]=dormSite.point(X(inside?1.475:1.116),Z(inside?-.849:.849))
    door.item.anchor[0]=anchorX
    door.item.anchor[2]=anchorZ
    if(!dt&&!entering)return
    time+=dt
    if(!door.item.state&&door.phase>0&&doorwayBusy())door.item.state=true
    for(const {id,state} of items){
      const animation=animations[id]
      const old=animation.phase
      const delta=dt/seconds[id]
      animation.phase=state?Math.min(1,old+delta):Math.max(0,old-delta)
      if(near && (entering||old!==animation.phase||id==='ac'&&state))
        animation.apply(smooth(animation.phase),time)
    }
  }
  group.updateMatrixWorld(true)
  return {group,items,set,update,rename,nameAnchor:anchor(1.147,2.604,0)}
}

function namePlate(root){
  const map=canvasMap(1024,224,()=>{})
  panel(root,1.146,2.604,0,1.181,.258,basic('white',{map,transparent:true}),-PI/2)
  const rename=text=>{
    const name=Array.from(String(text??'').trim()).slice(0,8).join('')||'我的宿舍'
    const ctx=map.image.getContext('2d')
    ctx.clearRect(0,0,1024,224)
    ctx.fillStyle='#fff1ce'
    ctx.font='bold '+Math.min(178,918/Array.from(name).length)+'px "Microsoft YaHei", sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(name,512,116,952)
    map.needsUpdate=true
    return name
  }
  rename()
  return rename
}

function doorPanel(root){
  const leaf=pivot(root,doorX,0,0)
  const walnut='#845039',oak='#b17b52',brass='#d8af73'
  box(leaf,0,1.136,0,.061,2.231,1.376,walnut)
  box(leaf,0,1.146,0,.065,2.159,1.291,oak)
  for(const z of [-.588,-.544,.588,.544])box(leaf,0,1.146,z,.068,2.159,.016,walnut)
  for(const y of [.218,1.233,2.074])box(leaf,0,y,0,.068,.017,1.073,walnut)
  box(leaf,0,1.679,0,.072,.284,.526,brass)
  box(leaf,0,1.679,0,.074,.261,.503,'#214955')
  const digits=canvasMap(384,164,c=>{
    c.fillStyle='#ffedcc';c.font='bold 140px sans-serif';c.textAlign='center'
    c.fillText('108',192,134)
  })
  const label=basic('white',{map:digits,transparent:true})
  for(const side of [-1,1]){
    panel(leaf,.038*side,1.68,0,.441,.183,label,side*PI/2)
    box(leaf,.034*side,1.025,-.47,.009,.279,.087,brass)
    box(leaf,.039*side,1.025,-.47,.005,.231,.054,'#4d3b34')
    box(leaf,.05*side,1.025,-.483,.022,.203,.016,brass)
  }
  batch(leaf)
  leaf.matrixAutoUpdate=true
  const indicator=basic('#6be4b9')
  for(const [x,z] of [[1.122,.849],[1.469,-.849]]){
    box(root,x,1.231,z,.006,.021,.078,indicator)
    box(root,x,1.236,z,.093,.303,.227,invisible)
  }
  box(root,1.3,2.312,0,.27,.151,1.465,invisible)
  return t=>{
    leaf.position.z=travel*t
    indicator.color.set(t>.8?'#75e7b4':'#ff9957')
  }
}

function taskLight(root){
  const shade=new T.MeshStandardMaterial({color:'#d78442',emissive:'#ff943d',roughness:.51})
  const bulb=basic('white')
  const light=new T.PointLight('#ffb258',0,.518,2)
  light.position.set(5.521,1.064,-1.804)
  root.add(light)
  const cone=(top,bottom,h,y,c)=>mesh(root,new T.CylinderGeometry(top,bottom,h,24),c,5.553,y,-1.849)
  cone(.041,.085,.091,1.157,shade)
  cone(.082,.084,.012,1.108,bulb)
  cone(.044,.044,.004,1.201,'#b46d32')
  box(root,5.922,1.414,-1.932,.566,.006,.054,bulb)
  box(root,5.454,1.012,-1.847,.336,.442,.215,invisible)
  const halo=canvasMap(128,128,c=>{
    const glow=c.createRadialGradient(64,64,0,64,64,63)
    glow.addColorStop(0,'#fff1c0cb');glow.addColorStop(.42,'#ffb64352')
    glow.addColorStop(1,'#ff981600')
    c.fillStyle=glow;c.fillRect(0,0,128,128)
  })
  const warm=basic('white',{map:halo,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
  const glow=panel(root,5.553,1.109,-1.828,.342,.243,warm)
  glow.raycast=()=>{}
  const pool=panel(root,5.482,.79,-1.864,.617,.604,warm)
  pool.rotation.x=-PI/2
  pool.raycast=()=>{}
  const dim=new T.Color('#b8b5a8'),bright=new T.Color('#ffefa5')
  return t=>{
    bulb.color.lerpColors(dim,bright,t)
    shade.emissiveIntensity=.91*t
    warm.opacity=.68*t
    light.intensity=.127*t
  }
}

// Original desktop illustration of the lake at dusk, confined to a single
// texture so it stays legible at the close desk view without a video stream.
function desktop(c,w,h){
  const sky=c.createLinearGradient(0,0,0,h)
  for(const [stop,color] of [[0,'#174e72'],[.39,'#e98f76'],[.615,'#f8cd85'],[1,'#356872']])sky.addColorStop(stop,color)
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.fillStyle='#ffe4a4';c.beginPath();c.arc(654,231,66,0,2*PI);c.fill()
  for(let i=0;i<3;i++){
    c.beginPath();c.moveTo(0,325)
    for(let x=0;x<=w;x+=8)c.lineTo(x,242+21*i+24*Math.sin(.009*x+i*3)+14*Math.cos(.027*x)+7*Math.sin(.046*x+i))
    c.lineTo(w,325);c.fillStyle=['#c67a6e','#9c6464','#485e70'][i];c.fill()
  }
  c.fillStyle='#1c4053'
  c.fillRect(0,321,w,12)
  // A library with a taller roof at the ends.
  for(let x=166;x<545;x+=9){
    const y=266-.00095*(x-355)**2
    c.fillStyle='#233b52';c.fillRect(x,y,10,323-y)
    c.fillStyle='#fbcf92'
    for(let j=0;j<4;j++)if((j+x)%5)c.fillRect(x+1,y+8+j*11,6,5)
  }
  for(const x of [145,545]){
    c.fillStyle='#233b52';c.fillRect(x,202,33,122);c.fillRect(x-3,197,39,6)
    c.fillStyle='#fbcf92';c.fillRect(x+7,211,4,92)
  }
  for(let i=0;i<56;i++){
    c.fillStyle=i%3?'#fdcd8877':'#47758b66'
    c.fillRect((i*167)%w,333+i*2.8,18+17*Math.sin(i)+21,3)
  }
  c.fillStyle='#fef3db';c.font='bold 49px sans-serif'
  c.fillText('SWJTU',55,88)
  c.font='25px "Microsoft YaHei",sans-serif';c.fillText('犀 浦   ·   竢 实 扬 华',57,133)
  c.fillStyle='#19364c99';c.fillRect(231,h-58,402,50)
  for(let i=0;i<10;i++){
    c.fillStyle=['#fac989','#c8ede0','#85bfe8','#fff1ce','#d78670'][i%5]
    c.fillRect(243+i*39,h-46,27,27)
  }
}
function notebook(root,item){
  const hinge=pivot(root,5.763,.836,-1.898)
  box(hinge,0,.122,0,.384,.245,.015,'#818d98')
  box(hinge,0,.122,.007,.379,.241,.004,'#141a20')
  box(hinge,0,.121,-.008,.046,.023,.002,'#d8e0df')
  box(hinge,0,.121,-.009,.039,.016,.002,'#567d8a')
  const monitor=basic('white',{map:canvasMap(864,504,desktop)})
  panel(hinge,0,.122,.0094,.36,.214,monitor)
  const diode=basic('white')
  box(hinge,0,.236,.009,.004,.004,.002,diode)
  box(root,5.763,.805,-1.784,.424,.057,.262,invisible)
  box(root,6.136,.832,-1.78,.129,.11,.18,invisible)
  return t=>{
    const rot=PI/2-(PI/2+.162)*t
    hinge.rotation.x=rot
    const brightness=T.MathUtils.smoothstep(t,.42,.87)
    monitor.color.setScalar(.005+.995*brightness)
    diode.color.set(t>.75?'#80e7be':'#23292b')
    item.anchor[1]=.926+.141*Math.cos(rot)
    item.anchor[2]=Z(-1.898+.141*Math.sin(rot)+.017)
  }
}

function windowFabric(root,item){
  const linen=canvasMap(256,512,(c,w,h)=>{
    c.fillStyle='#e2b37e';c.fillRect(0,0,w,h)
    c.fillStyle='#f8d19a'
    for(let i=0;i<w;i+=4)c.fillRect(i,0,1,h)
    c.fillStyle='#96604f26'
    for(let i=0;i<h;i+=3)c.fillRect(0,i,w,1)
    for(const y of [0,448]){
      c.fillStyle='#3f747a';c.fillRect(0,y,w,15);c.fillRect(0,y+21,w,5)
      c.fillStyle='#fff2cc';c.fillRect(0,y+17,w,2)
    }
    c.fillStyle='#a36043';c.fillRect(0,499,w,2)
  })
  const fabric=new T.MeshLambertMaterial({map:linen,emissiveMap:linen,emissive:'#443628',side:T.DoubleSide})
  const rings=new T.InstancedMesh(new T.BoxGeometry(.026,.066,.018),mat('#c9a25d'),18)
  const loop=new T.Matrix4()
  root.add(rings)
  const sides=[-1,1].map(side=>{
    const part=mesh(root,new T.PlaneGeometry(1,1,64,8),fabric,7.142,2.551,side*1.848)
    return {part,side}
  })
  return t=>{
    // Keep the outer edge tied to the wall. The inner hems fan out a little
    // under gravity, but leave the full-width balcony doorway walkable.
    const width=.215+.973*t
    let k=0
    for(const {part,side} of sides){
      const g=part.geometry,{position,uv}=g.attributes
      for(let i=0;i<position.count;i++){
        const u=uv.getX(i),v=1-uv.getY(i),a=u*16*PI
        const pleat=Math.cos(a+.051*v*Math.sin(2*PI*u))*(.035+.019*v)
        const fall=v*(1.801-.018*Math.cos(a)+.011*Math.sin(a*.5))
        position.setXYZ(i,pleat-.018*v,-fall,-side*u*(width+.035*v*(1-t)))
      }
      for(let i=0;i<=8;i++)rings.setMatrixAt(k++,loop.makeTranslation(7.144,2.566,side*(1.848-width*i/8)))
      position.needsUpdate=true
      g.computeVertexNormals()
      g.computeBoundingSphere()
    }
    rings.instanceMatrix.needsUpdate=true
    rings.computeBoundingSphere()
    item.anchor[2]=Z(-1.848+width*.72)
  }
}

function airConditioner(root){
  const hinge=pivot(root,7.026,2.774,.213)
  box(hinge,0,.044,0,.016,.091,1.087,'#e6ebe9')
  box(hinge,-.006,.078,0,.006,.007,1.074,'#c6d0d4')
  box(root,7.189,2.935,.204,.36,.446,1.28,invisible)
  const display=canvasMap(320,160,c=>{
    c.fillStyle='#9dffd9';c.font='bold 128px sans-serif';c.fillText('26°',19,125)
    for(let i=0;i<3;i++)c.fillRect(231+22*i,117-22*i,14,17+22*i)
  })
  const temperature=basic('white',{map:display,transparent:true})
  panel(root,7.039,2.968,-.246,.178,.093,temperature,-PI/2)
  // Narrow, translucent streaks trace the moving air. Each pulse follows a
  // short curved path towards the centre of the room, below the upper bunk.
  const flow=canvasMap(128,16,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,0)
    for(const [at,color] of [[0,'#b8faff00'],[.4,'#87ecffb6'],[.61,'#ebfefeef'],[1,'#efffff00']])
      gradient.addColorStop(at,color)
    c.fillStyle=gradient;c.fillRect(0,0,w,h)
  })
  const streams=[]
  for(let i=0;i<6;i++){
    const z=-.209+i*.17
    const fan=(z-.213)*.51
    const path=new T.CatmullRomCurve3([
      new T.Vector3(6.958,2.787,z),
      new T.Vector3(6.782,2.557,z+.34*fan),
      new T.Vector3(6.458,2.299,z+.64*fan),
      new T.Vector3(5.955,1.886-.092*Math.sin(i*2),z+fan)
    ])
    const streak=mesh(root,new T.TubeGeometry(path,32,.011,5,false),
      basic('white',{map:flow,transparent:true,depthWrite:false}),0,0,0)
    streak.raycast=()=>{}
    streams.push(streak)
  }
  return (t,time)=>{
    temperature.opacity=t
    hinge.rotation.z=t*(1.14+.225*Math.sin(time*1.63))
    streams.forEach((part,i)=>{
      const u=(time*(.89+.031*i)+i*.357)%1
      part.visible=t>.04
      part.material.opacity=.67*t*Math.sin(PI*u)
      // Tube UVs run the length of the curve. Reveal a moving 10-segment
      // portion of each path instead of rebuilding the geometry every tick.
      const start=Math.floor(22*u)*5*6
      part.geometry.setDrawRange(start,10*5*6)
    })
  }
}
