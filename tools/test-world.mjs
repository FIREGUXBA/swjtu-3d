// Run from any directory with Node 24+: node tools/test-world.mjs
// Real Three.js, campus generation, collision grid and navigation. Only texture
// decoding, canvas painting and the browser event targets are substituted.
import {METRES,metresBetween,localUnits} from '../src/scale.js'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { registerHooks } from 'node:module'
import * as T from 'three'

registerHooks({
  load(url, context, next) {
    if (!/\.(jpe?g|webp|png)$/i.test(url)) return next(url, context)
    assert(statSync(new URL(url)).size > 0, 'Missing texture ' + url)
    return { format:'module', source:'export default import.meta.url', shortCircuit:true }
  },
})
const noop = () => {}
const gradient = () => ({addColorStop:noop})
function context2d() {
  const ctx = {
    createLinearGradient:gradient, createRadialGradient:gradient,
    getImageData:(_x,_y,w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
  }
  for (const key of ('clearRect setTransform drawImage roundRect bezierCurveTo arc beginPath closePath ellipse fill fillRect fillText lineTo moveTo putImageData ' +
    'quadraticCurveTo restore rotate save scale stroke strokeRect translate').split(' ')) ctx[key] = noop
  return ctx
}
globalThis.window = new EventTarget()
globalThis.document = {
  querySelector:()=>null,
  createElement(tag) {
    assert.equal(tag,'canvas')
    return {getContext:context2d}
  },
}
globalThis.matchMedia = () => ({matches:false})
T.TextureLoader.prototype.loadAsync = async url => new T.Texture({src:url})

const {makeWorld} = await import('../src/kit.js')
const {assets,landscape,wet} = await import('../src/nature.js')
const {campus} = await import('../src/campus.js')
const {libraryNavigation}=await import('../src/library.js')
const {spots} = await import('../src/spots.js')
const {navigation} = await import('../src/navigation.js')
const {addLife}=await import('../src/life.js')
const scene = new T.Scene()
const world = makeWorld(scene)
const textures = await assets()
const water = landscape(scene,textures)
const plants = campus(scene,world,textures)
const {addSpring}=await import('../src/spring.js')
const {addRoom}=await import('../src/room.js')
const {photoBoard}=await import('../src/postcard.js')
const spring=addSpring(scene,world), room=addRoom(scene,world),board=photoBoard(room)
spring.set(true)
water.tick(3)
scene.updateMatrixWorld(true)

let meshes=0, triangles=0
scene.traverse(o=>{
  if(!o.isMesh) return
  const name = (o.parent.name || o.name || o.type) + ' #' + meshes++
  const {attributes,index} = o.geometry
  const vertices = attributes.position.count
  const count = index?.count ?? vertices
  assert(o.matrixWorld.elements.every(Number.isFinite), name+' invalid world transform')
  assert(vertices > 0 && count > 0 && count%3===0, name+' malformed triangle list')
  for(const [key,a] of Object.entries(attributes)) {
    assert.equal(a.count,vertices,name+' mismatched '+key+' count')
    assert(a.array.every(Number.isFinite),name+' non-finite '+key)
  }
  if(index) assert(index.array.every(i=>i>=0 && i<vertices),name+' invalid vertex index')
  if(o.isInstancedMesh) {
    assert(o.count<=o.instanceMatrix.count,name+' invalid instance count')
    assert(o.instanceMatrix.array.every(Number.isFinite),name+' non-finite instance matrix')
  }
  triangles += count/3 * (o.isInstancedMesh ? o.count : 1)
})
assert(plants>0 && triangles>0)
console.log('PASS geometry:',meshes,'meshes,',triangles,'triangles,',plants,'plants')

const camera = new T.PerspectiveCamera(51,16/9,.15,1850)
const walkingWorld=libraryNavigation(scene,world)
const nav = navigation(camera,new EventTarget(),walkingWorld,noop)
const {housingLabels}=await import('../src/housing.js')
const {eastLabels}=await import('../src/east.js')
const names=new Set(spots.map(s=>s.name.replaceAll(/\s|·/g,'')))
assert.equal(new Set(spots.map(s=>s.short)).size,spots.length,'Ambiguous directory short name')
for(const [label] of housingLabels){
  assert(names.has(label),'Missing mapped residence '+label)
}
assert.equal(housingLabels.length,32)
assert(spots.some(s=>s.short==='鸿哲斋1号楼'))
for(const [label] of eastLabels.slice(2,10))assert(names.has(label.replaceAll(' ','')),label)
assert.equal(spots.filter(s=>s.inside).length,7)
assert.equal(spots.at(-1).short,'全景')
console.log('PASS campus directory: 33 residence numbers, K1 to K8, unique labels')
const p = camera.position
let now = performance.now()
let steps = 0
const at = () => '('+p.x.toFixed(2)+', '+p.z.toFixed(2)+')'
function validFeet() {
  const h = walkingWorld.height(p.x,p.z,p.y*METRES-1.68)
  assert(!walkingWorld.blocked(p.x,p.z,h),'Inside obstacle at '+at())
  assert(h>0 || !wet(p.x,p.z),'Standing in water at '+at())
  assert(Math.abs(p.y*METRES-h-1.68)<1e-5,'Invalid eye height at '+at())
}
function visit(name,field='walk') {
  const id = spots.findIndex(s=>s.short===name)
  assert(id>=0,'Unknown spot '+name)
  const s = spots[id]
  nav.go(id,field!=='view',field==='inside',true)
  assert.equal(nav.id,id)
  assert.equal(nav.walking,field!=='view')
  assert(camera.matrixWorld.elements.every(Number.isFinite),name+' invalid camera transform')
  if(field==='view') {
    assert(p.distanceTo(new T.Vector3(...s.view.slice(0,3)))<1e-5,name+' aerial position')
  } else {
    const [x,z] = s[field]
    assert(Math.hypot(p.x-x,p.z-z)<1e-5,name+' '+field+' spawn')
    validFeet()
    if(field==='inside') assert(s.indoor(p.x,p.z),name+' spawned outside room')
  }
  return s
}
for (const s of spots) {
  visit(s.short,'view')
  visit(s.short)
  if (s.inside) visit(s.short,'inside')
}
console.log('PASS spawns:',spots.length,'aerial and walking presets,',spots.filter(s=>s.inside).length,'indoor presets')

// Exercise the production movement integrator at 40 Hz. Convert a world-space
// heading back to joystick coordinates, leaving actual speed and sliding to nav.
function drive(dx,dz) {
  const c=Math.cos(camera.rotation.y), s=Math.sin(camera.rotation.y)
  const len=Math.hypot(dx,dz)
  nav.stick.x=(c*dx-s*dz)/len
  nav.stick.y=(s*dx+c*dz)/len
  const y=p.y
  nav.tick(now+=25)
  steps++
  nav.stick.x=nav.stick.y=0
  validFeet()
  assert(Math.abs(p.y-y)<.47,'Unexpected height change at '+at())
}
function walk(x,z) {
  const limit=Math.ceil(Math.hypot(x-p.x,z-p.z)*50)+10
  for(let i=0; i<limit; i++) {
    if(Math.hypot(x-p.x,z-p.z)<.12) return
    drive(x-p.x,z-p.z)
  }
  assert.fail('Route blocked at '+at()+' heading to ('+x+', '+z+')')
}
function bump(dx,dz,reason) {
  const start=p.clone()
  for(let i=0;i<180;i++) drive(dx,dz)
  assert(p.distanceTo(start)<5,reason+' did not stop movement')
  const x=p.x+dx*.16, z=p.z+dz*.16
  if(reason==='water') {
    assert(wet(x,z) && !world.blocked(x,z) && world.height(x,z)===0,'Wrong shore obstacle at '+at())
  } else assert(walkingWorld.blocked(x,z,p.y*METRES-1.68),reason+' missing at '+at())
}
nav.tick(now+=25)
const library=visit('图书馆')
walk(0,-33)
assert(Math.abs(p.y*METRES-1.68-2.1)<.06,'Halfway up the library steps')
walk(0,-18)
assert(library.indoor(p.x,p.z) && Math.abs(p.y*METRES-5.88)<.01)
walk(0,8)
assert(wet(p.x,p.z) && !library.indoor(p.x,p.z),'Terrace over lake')
bump(0,1,'terrace railing')
// Follow both flights around the landing, then walk under the same viewpoint.
const terraceRoute=[[-6,6.5],[-9.2,6.5],[-11.2,6.5],[-11.2,7.9],[-9.2,7.9],[-7.35,7.9],[-7.35,4.55],[0,4.55]]
walk(0,6.5)
for(const [i,point] of terraceRoute.entries()){
  walk(...point)
  const expected=[4.2,3.255,2.31,2.31,1.365,.42,.42,.42][i]
  assert(Math.abs(p.y*METRES-1.68-expected)<.12,'Wrong terrace level at '+at())
}
assert(walkingWorld.height(0,4.55)===4.2&&walkingWorld.height(0,4.55,.42)===.42)
assert(walkingWorld.blocked(0,2.97,.42)&&!walkingWorld.blocked(0,2.97,4.2),'Lower support obstructs upper terrace')
assert(walkingWorld.blocked(0,6.15,.42)&&!walkingWorld.blocked(0,6.15,4.2),'Lower rail obstructs upper terrace')
const walkToTower=[[0,4.55],[13.5,4.6],[18,4.82],[22.51,5.49],[27.04,6.62],[31.61,8.2],
  [36.21,10.25],[40.85,12.78],[45.53,15.79],[50.24,19.29],[52.25,20.9],[53.45,22.5],
  [54.05,23.2],[55.5,23.3],[62.45,23.3],[63.04,22.99],[63.04,14.42]]
for(const s of [-1,1]){
  for(const [x,z] of [...walkToTower,...walkToTower.slice().reverse()]){
    walk(s*x,z)
    assert(Math.abs(p.y*METRES-2.1)<.01,'Left the ground-floor promenade at '+at())
  }
}
for(const point of terraceRoute.reverse())walk(...point)
walk(0,6.5)
assert(Math.abs(p.y*METRES-5.88)<.01,'Did not return to the upper terrace')
console.log('PASS library: both flights, lower promenade beneath upper deck, return upstairs')
walk(0,-18)
walk(0,-55)
assert(Math.abs(p.y*METRES-1.68)<.01,'Did not descend to the plaza')
console.log('PASS library: plaza > stairs > reading room > terrace > plaza')

// Probe the actual merged facade, not the generator's opening table. From the
// lake the glass must sit behind the stone, with the two windows off axis.
{
  const building=scene.getObjectByName('图书馆')
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1))
  function surfaceZ(x,y){
    ray.ray.origin.set(x,y,30)
    const hit=ray.intersectObject(building)[0]
    assert(hit,'Missing library surface at '+[x,y])
    return hit.point.z
  }
  for(const [top,slit] of [[-61.18,-58.6],[58.72,60.76]]){
    // Sample mid-panel, away from the horizontal joint at y ≈ 15.66.
    const wall=surfaceZ(slit,15.85)
    assert(wall-surfaceZ(top,15.85)>.25,'Recessed upper window')
    assert(surfaceZ(top,13.85)-surfaceZ(slit,13.85)>.25,'Offset vertical opening')
    assert(world.blocked(top,16.3),'Tower footprint')
  }
  for(const s of [-1,1]){
    const x=49*s
    assert(surfaceZ(x,2.2)-surfaceZ(x,1.6)>2,'Overhanging balcony edge')
    assert(surfaceZ(x,2.7)>16,'Missing glass balustrade')
  }
  console.log('PASS library: recessed tower windows, projecting balconies and glass rails')
}

for(const name of ['七号食堂','南区网球场']){
  const s=visit(name)
  walk(...s.inside.slice(0,2))
  assert(s.indoor(p.x,p.z),name+' entrance')
  walk(...s.walk.slice(0,2))
}
visit('南端湖桥')
walk(334,39)
walk(334,93)
assert(wet(334,62)&&world.height(334,62)>0)
console.log('PASS south: dining atrium, tennis canopy and southern lake crossing')
const museum=visit('校史博物馆')
walk(97,-117)
assert(museum.indoor(p.x,p.z))
walk(97,-121)
walk(97,-91)
console.log('PASS gallery: 4th teaching building > truss exhibit > plaza')
const teaching=visit('二教')
walk(210,-41)
assert(teaching.indoor(p.x,p.z))
bump(0,1,'classroom wall')
walk(210,-47)
bump(1,0,'classroom desks')
walk(210,-56)
assert(!teaching.indoor(p.x,p.z))
for(const x of [200.9,219.1]) {
  walk(x,-56)
  walk(x,-24)
  walk(x,-56)
  walk(210,-56)
}
walk(210,-82)
console.log('PASS teaching building: classroom, wall, desks and both courtyard routes')

for (const x of [250,259,268]) {
  visit('虹桥')
  walk(x,72)
  walk(x,44)
  assert(wet(p.x,p.z) && world.height(p.x,p.z)>0,'No bridge deck at '+at())
  bump(1,0,'bridge railing')
  walk(x,44)
  walk(x,19)
  walk(x,72)
}
visit('虹桥')
walk(243,72)
walk(243,58)
bump(0,-1,'water')
console.log('PASS water: all three bridge lanes in both directions, railings and unbridged shore')

for(const z of [-113,-113-8.36/METRES,-113+8.36/METRES]) {
  visit('南门')
  walk(527,z)
  walk(503,z)
  walk(527,z)
}
visit('南门')
walk(445,-106.5)
walk(445,-128)
walk(445,-106.5)
walk(395,-101.5)
walk(391,-84.5)
walk(368,-84.5)
walk(360,-98)
walk(210,-83)
walk(0,-62)
walk(-232,-38.8)
visit('体育场')
walk(-30,239)
console.log('PASS outdoors: three south gate arches, railway garden, monument bypass, central avenue, stadium')
const {longWalks,byLibrary,onLane,walkX}=await import('../src/promenade.js')
for(const path of longWalks){
  const {length,start,end,side}=path
  const check=(z)=>[walkX(side,z),z]
  const a=check(start),b=check(end)
  assert(length*METRES>230)
  for(let q=-length/2;q<length/2;q+=.085){
    for(const offset of [-.81,0,.81]){
      const [x,z]=onLane(path,offset,q)
      assert(!world.blocked(x,z)&&!wet(x,z),'Blocked avenue at '+x+','+z)
    }
  }
  visit('图书馆')
  assert(byLibrary(nav,p))
  walk(...a)
  assert(byLibrary(nav,p))
  walk(...b)
  assert(!byLibrary(nav,p))
  walk(...a)
  assert(byLibrary(nav,p))
  walk(0,-55)
  walk(0,-18)
  assert(!byLibrary(nav,p))
  visit('馆前广场','view')
  assert(!byLibrary(nav,p))
  console.log('PASS library green',side,Math.round(length*METRES),'m out and back')
}
visit('馆前广场')
assert(byLibrary(nav,p))
assert(!byLibrary({...nav,flying:true},p))
visit('南门')
assert(!byLibrary(nav,p))
const dorm=visit('天佑斋')
walk(245,180);walk(249.55,180)
assert(dorm.indoor(p.x,p.z))
walk(245,180);walk(245,154)
const dining=visit('三食堂')
walk(186,289.7)
assert(dining.indoor(p.x,p.z))
walk(186,262)
console.log('PASS residence lobby > corridor > bedroom > balcony and dining hall > counter, both ways')
console.log('PASS',steps,'navigation frames')

// Check model primitives independently of their transformed instances. A bad
// parameter order can otherwise give a single sleeve a campus-sized extent.
const life=addLife(scene,world)
const data=life.group.userData
console.log('Activity',data.population,'skipped routes',data.closedRoutes)
assert.deepEqual(data.closedRoutes,[])
for(const m of life.group.children){
  m.geometry.computeBoundingBox()
  const size=m.geometry.boundingBox.getSize(new T.Vector3())
  assert(size.toArray().every(a=>Number.isFinite(a)&&a>=0&&a<6),m.name+' invalid life mesh dimensions '+size.toArray())
}
let changed=false
for(const [i,spot] of spots.entries()){
  visit(spot.short)
  life.update(.016,camera)
  const sample=()=>life.group.children.map(m=>Array.from(m.instanceMatrix.array.subarray(0,m.count*16)))
  const previous=sample()
  life.update(0,camera)
  assert.deepEqual(previous,sample(),'Moved while paused')
  for(let j=0;j<18;j++)life.update(.05,camera)
  for(const [index,m] of life.group.children.entries()){
    assert(m.count<=m.instanceMatrix.count)
    for(const [j,x] of m.instanceMatrix.array.subarray(0,m.count*16).entries()){
      assert(Number.isFinite(x) && Math.abs(x)<800,'Invalid instance on '+m.name)
      if(x!==previous[index][j])changed=true
    }
  }
}
assert(changed,'Animation did not advance')
console.log('PASS moving people and vehicles, pause and geometry bounds')

// Scale-bar check and camera-height consistency in the four interior spaces.
const barInPlanUnits=221*2048/5140*.64
assert(Math.abs(barInPlanUnits*METRES-100)<.2)
assert(Math.abs((128+2*Math.PI*23.8)*localUnits('南区体育场')*METRES+2*Math.PI*.3-400)<.01)
assert(wet(-88,-188)&&!wet(-306,39),'Inlet or island mask')
const {addStudents}=await import('../src/students.js')
const {addBreeze}=await import('../src/breeze.js')
const students=addStudents(scene),breeze=addBreeze(scene)
let active=0
for(const s of spots.filter(s=>['图书馆','二教','三食堂'].includes(s.short))){
  visit(s.short,'inside')
  const snap=()=>students.group.children.map(m=>Array.from(m.instanceMatrix.array.subarray(0,m.count*16)))
  students.update(.064,camera)
  const a=snap()
  students.update(0,camera)
  assert.deepEqual(a,snap())
  students.update(.08,camera)
  if(s.short!=='天佑斋') {
    assert.notDeepEqual(a,snap(),'No interior motion '+s.short)
    active++
  }
}
visit('图书馆','view')
for(let n=0;n<50;n++)breeze(n*.06,camera)
for(const m of scene.getObjectByName('湖上飞鸟与飘叶').children)assert(m.instanceMatrix.array.every(Number.isFinite))
console.log('PASS scale bar, track, inlet, foliage, birds and',active,'animated interiors')
for(const s of spots.filter(s=>['南门','东门','西门','北门','二教','三食堂'].includes(s.short)))
  console.log('Distance (m)',s.short,Math.round(metresBetween([0,0],[s.pin[0],s.pin[2]])))

visit('馆前广场')
spring.update(1,camera)
const rain=spring.group.children.find(o=>o.isGroup)
const falling=rain.children[0]
assert(rain.visible&&falling.count>0)
const frames=()=>Array.from(falling.instanceMatrix.array.slice(0,falling.count*16))
const startRain=frames()
spring.update(1,camera)
assert.deepEqual(startRain,frames())
spring.update(1.3,camera)
assert.notDeepEqual(startRain,frames())
for(const path of longWalks)for(const f of [-.46,-.25,0,.25,.46]){
  const [x,z]=onLane(path,0,f*path.length)
  camera.position.set(x,1,z)
  spring.update(2,camera)
  assert(falling.count>240&&falling.count<falling.instanceMatrix.count)
}
const closeCount=()=>spring.group.children.filter(o=>o.userData.nearBlossom).reduce((n,m)=>n+m.count,0)/2
assert(closeCount()>0&&closeCount()<44)
camera.position.set(0,250,0)
spring.update(3,camera)
assert.equal(falling.count,0)
assert.equal(closeCount(),0)
visit('馆前广场')
spring.update(4,camera)
assert(closeCount()>0&&closeCount()<44)
console.log('PASS close/far branches, petal coverage,',spring.group.userData.trees,'flower trees')
spring.set(false)
assert(!rain.visible)
for(const sign of [-1,1]){
  const x=21.72*sign
  for(let z=-52;z< -26;z+=.075){
    assert(!world.blocked(x,z)&&!wet(x,z))
  }
}
visit('天佑斋','inside')
room.update(0,camera)
camera.aspect=.66
nav.go(9,true,true,true)
validFeet()
assert(Math.abs(p.x-dorm.portrait[0])<1e-6)
camera.aspect=16/9
assert.equal(room.rename('交大花房'),'交大花房')
assert.equal(room.rename(''),'我的宿舍')
assert(nav.pose([245,165.85,245,1.64,180],true))
assert(nav.pose([249.71,180,253.2,1.4,180],true))
for(const item of room.items){
  assert(nav.pose(item.view,true),'Unusable '+item.id)
  room.update(.016,camera)
  assert.equal(room.set(item.id,!item.initial),true)
  for(let n=0;n<72;n++)room.update(1/60,camera)
  assert.equal(item.state,!item.initial)
  assert(item.anchor.every(Number.isFinite))
  if(item.id==='door')assert(world.blocked(245.84,180))
  room.set(item.id,item.initial,true)
}
assert(nav.pose(board.view,true))
assert(!world.blocked(245.84,180))
assert(nav.pose([245.84,180,247,1.68,180],true))
room.update(.016,camera)
assert(!room.set('door',false),'Door shut on visitor')
console.log('PASS flower walks, petal animation, room views, 5 interactions, 108 sign, door safety')
