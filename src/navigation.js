import {METRES,eye} from './scale.js'
import * as T from 'three'
import {spots} from './spots.js'
import {flowerWalk} from './promenade.js'
import {wet} from './nature.js'

const {clamp}=T.MathUtils
const {sin,cos,hypot,abs,exp,log}=Math
const v=(...n)=>new T.Vector3(...n)
const deltaAngle=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
const ease=u=>u*u*(3-2*u)
const lerp=(a,b,t)=>a+(b-a)*t
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const editing=el=>el?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName)

export function navigation(camera,canvas,world,onChange,scene){
  const keys=new Set(), fingers=new Map(), stick={x:0,y:0}
  const p=camera.position, target=v()
  const ray=new T.Raycaster(), screen=new T.Vector2(), ground=new T.Plane(v(0,1,0),0)
  const desired={yaw:0,pitch:0,zoom:0,x:0,z:0}
  let walking=false,id=0,radius=1,yaw=0,pitch=0,goal=null,tween=null,bookmark=null
  let preview=null
  let crouch=0,rising=false
  let vx=0,vz=0,previousTime=null,opacity=1,toastTimer,tapTime=-Infinity
  camera.rotation.order='YXZ'

  // Keep the capsule on the floor exactly. The optical offset is confined to
  // the rig so curbs and short steps don't jerk the view or bias collision.
  const rig=camera.parent?null:new T.Group()
  if(rig){rig.name='步行视线';rig.add(camera)}
  function updateView(offset=0){
    camera.rotation.set(pitch,yaw,0)
    if(rig){
      rig.position.y=abs(offset)>.000025?offset:0
      rig.updateMatrixWorld()
    }else camera.updateMatrixWorld()
  }
  function fade(value){
    if(value===opacity)return
    opacity=value
    if(canvas.style)canvas.style.opacity=value===1?'':String(value)
  }
  function blocked(x,z,h){
    return x< -692 || x>581 || z< -500 || z>358 || world.blocked(x,z,h) || (h<=0&&wet(x,z))
  }
  function stepHeight(x,z,from){
    const h=world.height(x,z,from)
    return abs(h-from)<.47 && !blocked(x,z,h)?h:null
  }
  // Seek a clear apron near each map-only marker once, after all the
  // building footprints and trees have registered their collision shapes.
  for(const s of spots.filter(s=>s.exterior)){
    const [x,z,tx,ty,tz]=s.walk
    const clear=(u,v)=>[[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6]].every(([i,j])=>stepHeight(u+i,v+j,0)!==null)
    if(clear(x,z))continue
    search:for(let r=.6;r<55;r+=.6)for(let a=0;a<32;a++){
      const u=x+r*cos(a*Math.PI/16),v=z+r*sin(a*Math.PI/16)
      if(clear(u,v)&&hypot(u-tx,v-tz)>2.5){s.walk=[u,v,tx,ty,tz];break search}
    }
  }
  const plaza=spots.findIndex(s=>s.plaza)
  function nearest(x,z,limit=Infinity){
    if(flowerWalk(x,z))return plaza
    let best=-1
    for(let i=0;i<spots.length-1;i++){
      const s=spots[i]
      const d=Math.min(hypot(x-s.walk[0],z-s.walk[1]),hypot(x-s.pin[0],z-s.pin[2]))
      if(d<limit){limit=d;best=i}
    }
    return best
  }
  function preset(index,walk,point,floor){
    // Frame the window-side desk inside a portrait view, leaving room for the HUD.
    const location=spots[index]
    if(camera.aspect<1.08&&location.portrait&&point===location.inside)point=location.portrait
    const [x,z,tx,ty,tz,height=1.68]=point||spots[index].walk
    const [a,b,c,u,h,w]=spots[index].view
    const center=walk?v(tx,ty/METRES,tz):v(u,h/METRES,w)
    const offset=walk?clamp(height,.68,2.1)-1.68:0
    const dst=walk?v(x,eye((floor??world.height(x,z))+offset),z):v(a,b,c)
    const d=dst.sub(center)
    if(!walk)d.multiplyScalar(location.short==='全景'?clamp(1.46/camera.aspect,1,4.1):clamp(1.36/camera.aspect,1,1.82))
    const r=d.length()||1
    const turn=hypot(d.x,d.z)>1e-7?Math.atan2(d.x,d.z):yaw
    const angle=clamp(-Math.asin(clamp(d.y/r,-1,1)),-1.54,1.54)
    return {id:index,walk,offset,pos:d.add(center),center,r,yaw:turn,pitch:angle}
  }
  function snapshot(){
    if(tween?.kind==='fade')return tween.swapped?tween.end:tween.start
    const walk=tween?tween.kind==='ground':walking
    const center=walk?target.clone():v(0,0,-radius).applyQuaternion(camera.quaternion).add(p)
    return {id,walk,offset:crouch,pos:p.clone(),center,r:radius,yaw,pitch}
  }
  function sync(){
    desired.yaw=yaw;desired.pitch=pitch;desired.zoom=log(radius)
    desired.x=target.x;desired.z=target.z
    vx=vz=0
    goal=null
  }
  function adopt(s){
    id=s.id;walking=s.walk;radius=s.r
    yaw=s.yaw;pitch=s.pitch;crouch=s.offset;rising=false
    p.copy(s.pos);target.copy(s.center)
    tween=null
    sync();updateView();fade(1)
  }
  function clearInput(){
    keys.clear();fingers.clear();stick.x=stick.y=0
  }
  function stop(){
    clearInput()
    if(tween){
      adopt(snapshot())
      onChange()
    }else sync()
  }

  // Reject a straight glide as soon as the capsule encounters a desk, wall,
  // unbridged water or a step too high to climb. Never loft through a roof.
  function walkableLine(a,b){
    const count=Math.max(1,Math.ceil(a.distanceTo(b)/.065))
    let h=world.height(a.x,a.z,a.y*METRES-1.68)
    for(let i=0;i<=count;i++){
      const x=lerp(a.x,b.x,i/count),z=lerp(a.z,b.z,i/count)
      h=stepHeight(x,z,h)
      if(h===null)return false
    }
    return abs(h-world.height(b.x,b.z,b.y*METRES-1.68))<.47
  }
  function airPoint(out,a,b,t,peak){
    const f=ease(t)
    out.lerpVectors(a,b,f)
    if(peak)out.y+=3*t*(1-t)*(peak-lerp(a.y,b.y,t))
    return out
  }
  function clearFlight(a,b,peak){
    const at=v()
    const steps=Math.ceil(a.distanceTo(b)*3)+4
    for(let i=1;i<steps;i++){
      airPoint(at,a,b,i/steps,peak)
      if(at.y<35&&world.blocked(at.x,at.z))return false
      if(at.y<5&&at.y<world.height(at.x,at.z)/METRES+.21)return false
    }
    return true
  }
  function travel(end,instant){
    if(import.meta.env?.DEV){
      preview?.()
      preview=end.onLeavePreview??null
    }
    const start=snapshot(),a=start.pos,b=end.pos,d=a.distanceTo(b)
    const turn=deltaAngle(start.yaw,end.yaw)
    const angle=hypot(turn,end.pitch-start.pitch)
    clearInput();sync()
    id=end.id;walking=end.walk
    if(instant||reduced()||(d<1e-5&&angle<1e-5)){
      adopt(end);onChange();return
    }
    let kind='fade',duration=350,peak=0
    if(!start.walk&&!end.walk){
      // A high arc leaves and approaches both endpoints almost vertically.
      // Low, obstructed viewpoints use a short concealed switch instead.
      peak=d>28?Math.max(47,a.y,b.y)+Math.min(130,d*.18):0
      if(clearFlight(a,b,peak)){
        kind='air'
        duration=clamp(260+Math.sqrt(d)*36+angle*58,275,1430)
      }
    }else if(start.walk!==end.walk&&d<28&&start.id===end.id&&
        !spots[end.id].indoor?.(a.x,a.z)&&!spots[end.id].indoor?.(b.x,b.z)&&
        walkableLine(a,b)&&clearFlight(a,b,0)){
      kind='air'
      duration=clamp(230+Math.sqrt(d)*82+angle*58,280,740)
    }else if(start.walk&&end.walk&&d<43&&walkableLine(a,b)){
      kind='ground'
      duration=clamp(215+Math.sqrt(d)*145+angle*84,230,1220)
    }
    tween={start,end,kind,peak,turn,duration,at:previousTime??performance.now(),
      fromOpacity:opacity,swapped:false}
    onChange()
  }
  function go(index,walk=walking,room=false,instant=false){
    const n=spots.length
    index=((index%n)+n)%n
    if(!instant&&index===n-1)walk=false
    const current=tween?.end||snapshot()
    // A two-argument mode switch restores the exact last walking position.
    // Explicit room/exterior choices, a new landmark, reset and captures
    // always resolve their own preset, even for the same building.
    const restore=arguments.length===2&&walk&&!walking&&bookmark?.id===index
    const next=restore?bookmark:preset(index,walk,room&&spots[index].inside)
    bookmark=!instant&&!walk&&current.walk&&index===current.id?current:null
    travel(next,instant)
  }
  function pose(point,instant=false,from){
    if(!point||![5,6].includes(point.length)||!point.every(Number.isFinite))return false
    const [x,z]=point
    const h=world.height(x,z,from)
    if(blocked(x,z,h))return false
    bookmark=null
    travel(preset(id,true,point,h),instant)
    return true
  }
  const nextStep=v()
  function animate(now,dt){
    const t=tween,{start:a,end:b}=t
    const u=clamp((now-t.at)/t.duration,0,1)
    const f=ease(u)
    if(t.kind==='ground'){
      // A sliding door may have started closing since this path was chosen.
      nextStep.lerpVectors(a.pos,b.pos,f)
      if(!walkableLine(p,nextStep)){
        if(blocked(b.pos.x,b.pos.z,world.height(b.pos.x,b.pos.z,b.pos.y*METRES-1.68)))stop()
        else travel(b,false)
        return
      }
    }
    if(u>=1){
      adopt(b);onChange();return
    }
    let offset=0
    if(t.kind==='fade'){
      // Drive opacity from the same clock as the camera (including dropped
      // frames). No independently running CSS animation can reveal a wall.
      t.swapped=u>=.5
      const s=t.swapped?b:a
      p.copy(s.pos);crouch=s.offset;yaw=s.yaw;pitch=s.pitch;radius=s.r;target.copy(s.center)
      fade(t.swapped?ease(clamp((u-.53)/.47,0,1)):t.fromOpacity*(1-ease(Math.min(1,u/.47))))
    }else{
      const last=p.y+(rig?.position.y??0)
      if(t.kind==='ground'){
        p.copy(nextStep)
        crouch=lerp(a.offset,b.offset,f)
        p.y=eye(world.height(p.x,p.z,last*METRES-1.68)+crouch)
        offset=clamp((last-p.y)*exp(-dt*24),-.095,.095)
      }else{
        airPoint(p,a.pos,b.pos,f,t.peak)
      }
      yaw=a.yaw+f*t.turn
      pitch=lerp(a.pitch,b.pitch,f)
      radius=lerp(a.r,b.r,f)
      target.lerpVectors(a.center,b.center,f)
      fade(lerp(t.fromOpacity,1,Math.min(1,u*4)))
    }
    updateView(offset)
  }

  function move(dx,dz,h){
    const x0=p.x,z0=p.z
    const n=Math.ceil(hypot(dx,dz)/.075)||1
    dx/=n;dz/=n
    for(let i=0;i<n;i++){
      const hx=dx?stepHeight(p.x+dx,p.z,h):null
      if(hx!==null){p.x+=dx;h=hx}
      const hz=dz?stepHeight(p.x,p.z+dz,h):null
      if(hz!==null){p.z+=dz;h=hz}
    }
    if(hypot(p.x-x0,p.z-z0)<1e-8){goal=null;return h}
    if(crouch)rising=true
    const near=nearest(p.x,p.z,29)
    if(near!==-1&&near!==id){
      id=near;bookmark=null;onChange()
    }
    return h
  }
  function zoom(mult){
    if(walking||!Number.isFinite(mult)||mult<=0)return
    if(tween)stop()
    if(!walking)desired.zoom=clamp(desired.zoom+log(mult),log(2.7),log(3900))
  }
  function pan(dx,dz){
    desired.x=clamp(desired.x+dx,-688,577)
    desired.z=clamp(desired.z+dz,-500,355)
  }
  function tilt(delta){
    desired.pitch=clamp(desired.pitch+delta,-1.54,walking||preview?1.54:-.015)
  }
  const has=key=>Number(keys.has(key))
  function moving(){
    return !!(tween||goal||stick.x||stick.y||rising||rig?.position.y||
      keys.size>has('ShiftLeft')+has('ShiftRight')||vx||vz||
      desired.yaw!==yaw||desired.pitch!==pitch||
      !walking&&(abs(log(radius)-desired.zoom)>1e-7||desired.x!==target.x||desired.z!==target.z))
  }
  // Solve a first-order damped goal exactly even as the target is advancing
  // continuously. Key motion and easing distance don't depend on frame count.
  function follow(now,from,to,k,dt,epsilon){
    const e=exp(-k*dt)
    const next=to+(now-from)*e-(to-from)*(1-e)/(k*dt)
    return abs(next-to)<epsilon?to:next
  }
  function tick(now){
    const dt=clamp((now-(previousTime??now))*.001,0,.12)
    previousTime=now
    if(tween){animate(now,dt);return}
    if(!dt||!moving())return
    const still=reduced()
    const lookRate=still?1e5:27
    const oldYaw=yaw,fromYaw=desired.yaw,fromPitch=desired.pitch
    desired.yaw+=(has('ArrowLeft')-has('ArrowRight'))*dt*1.59
    tilt((has('ArrowUp')-has('ArrowDown'))*dt*1.27)
    yaw=follow(yaw,fromYaw,desired.yaw,lookRate,dt,.000015)
    pitch=follow(pitch,fromPitch,desired.pitch,lookRate,dt,.000015)
    const x=has('KeyD')-has('KeyA')+stick.x,z=has('KeyS')-has('KeyW')+stick.y
    const angle=(oldYaw+yaw)*.5,c=cos(angle),s=sin(angle)
    const speed=walking?(spots[id].indoor?.(p.x,p.z)?1.85:3.35)/METRES:clamp(radius*.58,7,228)
    const scale=(has('ShiftLeft')||has('ShiftRight')?2.7:1)*speed/Math.max(1,hypot(x,z))
    let wx=(x*c+z*s)*scale,wz=(z*c-x*s)*scale
    if(x||z)goal=null
    if(goal){
      const gx=goal.x-p.x,gz=goal.z-p.z,d=hypot(gx,gz)
      const m=Math.min(speed*1.63,9*d)/Math.max(.0001,d)
      wx=gx*m;wz=gz*m
      if(d<.043){goal=null;wx=wz=0}
    }
    const rate=still?1e5:wx||wz?20:33
    const k=1-exp(-dt*rate)
    const dx=wx*dt+(vx-wx)*k/rate,dz=wz*dt+(vz-wz)*k/rate
    vx+=k*(wx-vx);vz+=k*(wz-vz)
    if(abs(vx)<.00015)vx=0
    if(abs(vz)<.00015)vz=0
    if(walking){
      const last=p.y+(rig?.position.y??0)
      const h=world.height(p.x,p.z,p.y*METRES-1.68-crouch)
      const floor=dx||dz?move(dx,dz,h):h
      if(rising){
        crouch*=exp(-dt*12)
        if(abs(crouch)<.0001||still){crouch=0;rising=false}
      }
      p.y=eye(floor+crouch)
      const offset=still?0:clamp((last-p.y)*exp(-dt*22),-.13,.13)
      updateView(offset)
    }else{
      const from=desired.zoom
      if(has('KeyQ')||has('KeyE'))zoom(exp((has('KeyQ')-has('KeyE'))*dt*1.52))
      radius=exp(follow(log(radius),from,desired.zoom,still?1e5:18,dt,1e-6))
      const ox=desired.x,oz=desired.z
      pan(dx,dz)
      target.x=follow(target.x,ox,desired.x,lookRate,dt,1e-5)
      target.z=follow(target.z,oz,desired.z,lookRate,dt,1e-5)
      camera.rotation.set(pitch,yaw,0)
      p.set(0,0,radius).applyQuaternion(camera.quaternion).add(target)
      updateView()
    }
  }

  function notice(text){
    const toast=document.getElementById?.('toast')
    if(!toast)return
    toast.textContent=text;toast.hidden=false
    clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>toast.hidden=true,2100)
  }
  function pointRay(x,y){
    const b=canvas.getBoundingClientRect?.()??{left:0,top:0,width:canvas.clientWidth,height:canvas.clientHeight}
    screen.set((x-b.left)*2/(b.width||1)-1,1-(y-b.top)*2/(b.height||1))
    ray.setFromCamera(screen,camera)
    return ray.ray
  }
  canvas.addEventListener('dblclick',e=>{
    if(walking||tween||!scene||performance.now()-tapTime<420)return
    const r=pointRay(e.clientX,e.clientY)
    const buildings=scene.children.filter(o=>o.isGroup&&o.name!=='远景'&&!o.userData.dynamic)
    const hit=ray.intersectObjects(buildings,true)[0],floor=r.intersectPlane(ground,v())
    const q=hit&&(!floor||hit.distance<p.distanceTo(floor)+.5)?hit.point:floor
    const h=q?stepHeight(q.x,q.z,q.y*METRES):null
    if(h===null)return notice('请选择空旷的路面、草地或桥面')
    const index=nearest(q.x,q.z)
    const dst=preset(index,true,[q.x,q.z,q.x-8*sin(yaw),h+1.68-.32*METRES,q.z-8*cos(yaw)],h)
    bookmark=null
    travel(dst,false)
  })

  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==2)return
    canvas.setPointerCapture?.(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false,pan:e.button===2})
    if(fingers.size>1)for(const f of fingers.values())f.moved=true
  })
  canvas.addEventListener('pointermove',e=>{
    const a=fingers.get(e.pointerId)
    if(!a)return
    const dx=e.clientX-a.x,dy=e.clientY-a.y
    if(!a.moved&&hypot(dx,dy)<(e.pointerType==='touch'?5:3))return
    if(tween){adopt(snapshot());onChange()}
    goal=null
    const b=fingers.size===2?[...fingers.values()].find(other=>other!==a):null
    const old=b?hypot(a.x-b.x,a.y-b.y):0
    a.moved=true;a.x=e.clientX;a.y=e.clientY
    if(fingers.size>2||b&&walking)return
    if(!walking&&(a.pan||b)){
      const next=b?hypot(a.x-b.x,a.y-b.y):0
      if(next>8&&old>8)zoom(clamp(old/next,.55,1.82))
      const height=canvas.clientHeight||canvas.height||720
      const scale=2*exp(desired.zoom)*Math.tan(camera.fov*Math.PI/360)/height*(b?.5:1)
      const c=cos(desired.yaw),s=sin(desired.yaw)
      pan(-(dx*c+dy*s)*scale,-(dy*c-dx*s)*scale)
    }else{
      const touch=e.pointerType==='touch'
      const speed=touch?.0055:walking?.0042:.0048
      desired.yaw-=dx*speed
      tilt(-dy*speed*(walking?1:.85))
    }
  })
  const forget=e=>fingers.delete(e.pointerId)
  canvas.addEventListener('pointerup',e=>{
    const a=fingers.get(e.pointerId)
    forget(e)
    if(!a||a.moved||a.pan||tween||fingers.size||hypot(e.clientX-a.x,e.clientY-a.y)>6)return
    if(nav.onTap?.(e.clientX,e.clientY)){
      goal=null;vx=vz=0;tapTime=performance.now()
      return
    }
    if(!walking)return
    const dir=pointRay(e.clientX,e.clientY).direction
    const len=clamp((1.68+crouch)/METRES/Math.max(.05,-dir.y),.75,16)
    goal=dir.clone().multiplyScalar(len).add(p)
  })
  canvas.addEventListener('lostpointercapture',forget)
  canvas.addEventListener('pointercancel',forget)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight||640:1
    zoom(exp(clamp(e.deltaY*unit*.00135,-.42,.42)))
  },{passive:false})
  canvas.oncontextmenu=e=>e.preventDefault()
  function blur(){clearInput();sync();previousTime=null}
  window.addEventListener('blur',blur)
  document.addEventListener?.('visibilitychange',()=>{if(document.hidden)blur()})
  document.addEventListener?.('focusin',e=>{
    if(editing(e.target)||e.target?.closest?.('dialog')){clearInput();sync()}
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||document.querySelector('dialog[open]')||
      editing(document.activeElement)||editing(e.target))return
    if(/^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){
      if(e.repeat&&!keys.has(e.code))return
      if(tween&&tween.kind!=='fade'&&tween.start.walk===tween.end.walk)stop()
      keys.add(e.code)
      if(!e.code.startsWith('Shift'))e.preventDefault()
    }else if(!e.repeat&&e.code==='KeyF'){
      go(id===spots.length-1&&!walking?0:id,!walking)
    }else if(!e.repeat&&e.code==='KeyR')go(id)
  })
  const nav={go,pose,tick,zoom,stick,stop,onTap:null,
    get walking(){return walking},get id(){return id},
    get flying(){return !!tween},get moving(){return moving()},
    get center(){return walking?p:target},get radius(){return radius}}
  if(import.meta.env?.DEV)nav.orbit=(index,pos,center,onLeavePreview)=>{
    const delta=pos.clone().sub(center),r=delta.length()
    travel({id:index,walk:false,offset:0,pos,center,r,onLeavePreview,
      yaw:Math.atan2(delta.x,delta.z),pitch:-Math.asin(delta.y/r)},true)
  }
  return nav
}
