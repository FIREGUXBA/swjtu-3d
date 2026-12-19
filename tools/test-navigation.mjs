// node tools/test-navigation.mjs — deterministic control tests without WebGL.
// The full campus and its walkable surfaces are exercised by test-world.mjs.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from 'three'
import {METRES} from '../src/scale.js'
import {dormSite} from '../src/survey.js'

registerHooks({load(url,context,next){
  if(!/\.(jpe?g|webp|png)$/.test(url))return next(url,context)
  return {format:'module',source:'export default import.meta.url',shortCircuit:true}
}})
const {navigation}=await import('../src/navigation.js')
const {spots}=await import('../src/spots.js')
const dorm=spots.findIndex(s=>s.short==='天佑斋')
const eps=(a,b,tolerance=.0002)=>assert(Math.abs(a-b)<tolerance,`${a} differs from ${b}`)
let reduced=false
globalThis.matchMedia=()=>({matches:reduced})
function setup(fps=60,world={height:()=>0,blocked:()=>false}){
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{querySelector:()=>null})
  const canvas=Object.assign(new EventTarget(),{clientWidth:1280,clientHeight:720,style:{}})
  const camera=new T.PerspectiveCamera(56,16/9,.066,1850)
  const nav=navigation(camera,canvas,world,()=>{},new T.Scene())
  let time=0
  const tick=(n=1)=>{for(let i=0;i<n;i++)nav.tick(time+=1000/fps)}
  const event=(target,type,o)=>target.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),o))
  const key=(code,down=true)=>event(window,down?'keydown':'keyup',{code})
  const pointer=(type,x=640,y=360,id=1)=>event(canvas,'pointer'+type,{clientX:x,clientY:y,pointerId:id,button:0})
  function settle(){
    for(let i=0;i<fps*3&&nav.moving;i++)tick()
    assert(!nav.moving&&!nav.flying,'Control did not settle')
  }
  nav.go(0,true,false,true);nav.tick(time)
  return {nav,camera,p:camera.position,tick,key,pointer,settle,canvas}
}
const results=[]
for(const fps of [24,30,60,144]){
  const {nav,camera,p,tick,key,pointer,settle}=setup(fps)
  key('KeyW');tick(fps)
  const distance=p.z-spots[0].walk[1]
  key('KeyW',false);settle()
  const stopped=p.z-spots[0].walk[1]
  key('ArrowRight');tick(fps)
  const yaw=camera.rotation.y
  key('ArrowRight',false);settle()
  pointer('down');pointer('move',741,302);pointer('up',741,302)
  assert(nav.moving)
  settle()
  const heading=camera.rotation.y
  const saved=p.clone(),rot=camera.quaternion.clone()
  nav.go(0,false);settle()
  const radius=nav.radius
  nav.zoom(.68)
  eps(nav.radius,radius)
  tick();assert(nav.radius<radius&&nav.radius>radius*.68)
  settle()
  eps(nav.radius,radius*.68)
  nav.go(0,true);settle()
  eps(saved.distanceTo(p),0)
  eps(rot.angleTo(camera.quaternion),0)
  nav.go(0);settle()
  eps(p.z,spots[0].walk[1])
  results.push([distance,stopped,yaw,heading])
}
for(const row of results)row.forEach((value,i)=>eps(value,results[0][i]))
console.log('PASS 24/30/60/144 Hz walking, braking, rotation, drag, wheel, restore and reset')

{
  const world={
    height:(x,z)=>dormSite.local(x,z)[1]>180.6?.15:0,
    blocked(x,z){
      const [a]=dormSite.local(x,z)
      return a>246.65&&a<246.85
    }
  }
  const {nav,p,camera,key,tick,settle,canvas}=setup(60,world)
  nav.go(dorm,true,true,true)
  // Start on the near side of the fake obstacle, independent of the bedroom preset.
  assert(nav.pose(dormSite.pose([246.25,180.12,249.2,1.32,179.85]),true))
  assert(!nav.pose(dormSite.pose([246.7,180,249,1.25,180])))
  assert(nav.pose(dormSite.pose([247.4,180,249,1.32,180,1.29])))
  let hidden=false
  while(nav.flying){
    tick()
    assert(!world.blocked(p.x,p.z))
    if(canvas.style.opacity==='0')hidden=true
  }
  assert(hidden)
  eps(p.y*METRES,1.29)
  nav.go(dorm,false);settle();nav.go(dorm,true);settle()
  eps(p.y*METRES,1.29)
  assert(nav.pose(dormSite.pose([247.4,180.5,247.4,1.32,183,1.29])))
  tick(8)
  const [,z]=dormSite.local(p.x,p.z)
  assert(z>180&&z<180.5)
  settle()
  key('KeyW');tick()
  assert(p.y*METRES>1.29&&p.y*METRES<1.68)
  let previous=camera.getWorldPosition(new T.Vector3()).y
  for(let i=0;i<30;i++){
    tick()
    const value=camera.getWorldPosition(new T.Vector3()).y
    assert(Math.abs(value-previous)*METRES<.085,'Step caused a vertical jolt')
    previous=value
  }
  key('KeyW',false);settle()
  eps(p.y*METRES,1.83)
  nav.go(dorm,true,false);settle()
  eps(p.x,spots[dorm].walk[0])
  eps(p.z,spots[dorm].walk[1])
}
console.log('PASS inaccessible poses, concealed wall transitions, desk height, standing and stairs')

{
  let closed=false
  const world={height:()=>0,blocked(x,z){
    const [a]=dormSite.local(x,z)
    return closed&&a>246.7&&a<247
  }}
  const {nav,p,tick,canvas}=setup(60,world)
  nav.go(dorm,true,true,true)
  assert(nav.pose(dormSite.pose([246.25,180.12,249.2,1.32,179.85]),true))
  nav.pose(dormSite.pose([248,180.2,249.5,1.62,180]))
  tick(5)
  closed=true
  let hidden=false
  for(let i=0;nav.flying&&i<90;i++){
    tick()
    assert(!world.blocked(p.x,p.z),'Camera entered a closing door')
    if(canvas.style.opacity==='0')hidden=true
  }
  assert(hidden&&!nav.flying)
  const [x,z]=dormSite.local(p.x,p.z)
  eps(x,248);eps(z,180.2)
  nav.go(0,false,false,true)
  nav.go(1,false)
  tick(24)
  const prev=p.clone()
  nav.stop()
  eps(p.distanceTo(prev),0)
  assert(!nav.flying&&!nav.moving,'Interrupted orbit still active')
}
console.log('PASS dynamic door and mid-flight interruption')

{
  const {nav,p,key,tick,pointer,settle}=setup()
  let hits=0
  nav.onTap=(x,y)=>{hits++;return x===640&&y===360}
  pointer('down');pointer('up');tick(60)
  eps(p.z,spots[0].walk[1]);assert.equal(hits,1)
  pointer('down',300,400);pointer('down',600,400,2)
  pointer('move',700,400,2);pointer('up',700,400,2);pointer('up',300,400)
  assert.equal(hits,1)
  nav.go(0,false);settle()
  const r=nav.radius
  pointer('down',300,400);pointer('down',600,400,2)
  pointer('move',700,400,2);pointer('up',700,400,2);pointer('up',300,400)
  settle();assert(nav.radius<r)
  document.activeElement={tagName:'INPUT'}
  key('KeyF');tick(30);assert(!nav.walking)
  document.activeElement=null;document.querySelector=()=>({})
  key('KeyF');tick(30);assert(!nav.walking)
  document.querySelector=()=>null;reduced=true
  key('KeyF');assert(nav.walking&&!nav.flying)
  key('KeyW');tick(10);window.dispatchEvent(new Event('blur'))
  const z=p.z;tick(30);eps(p.z,z)
}
console.log('PASS tap interception, pinch, focus, modal, reduced motion and blur')
