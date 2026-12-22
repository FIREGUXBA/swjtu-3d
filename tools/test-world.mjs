// Run from any directory with Node 24+: node tools/test-world.mjs
// Real Three.js, campus generation, collision grid and navigation. Only texture
// decoding, canvas painting and the browser event targets are substituted.
import {METRES,metresBetween,localUnits} from '../src/scale.js'
import {bridgeSite,gateSite,dormSite,diningSite,registration} from '../src/survey.js'
import {classroomSite,museumSite} from '../src/teaching/sites.js'
import {trackStraight,trackKerb} from '../src/sports-layout.js'
import {floorHeight as deck,towerPoint,towerTurn,towerHeight,sideCurve,wingPlan,arcPoint,canopy,floors,podiumCorner,podiumEdge,podiumEnd,westShift} from '../src/library/layout.js'
import {shorePath,podiumPath,promenade,landingPath,northWalk,lakeRoad} from '../src/library/site.js'
import {mapRoutes,southFootbridge} from '../src/plan.js'
import {pavingCoverage,topFaces} from '../src/ground.js'
import {checkPaving} from './ground/test-geometry.mjs'
import {campusVisibility,entranceView} from '../src/visibility.js'
import {avenuePoint,avenueZ,gateBeds,gatePoint,railZ} from '../src/avenue/layout.js'
import {eastPoint,eastSection} from '../src/east-ground.js'
import {longWalks,byLibrary,onLane,walkX,lawnX,walkYaw} from '../src/promenade.js'
import {sitePoint,thirdApproach,libraryPoint as lp,libraryPose,libraryXYZ,libraryLocal,libraryScale as scale,libraryYaw} from '../src/library/placement.js'
import {stairPoint} from '../src/library/flank.js'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { registerHooks } from 'node:module'
import * as T from 'three'
import {Path2D} from '@napi-rs/canvas'
globalThis.Path2D=Path2D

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
    measureText:()=>({actualBoundingBoxLeft:0,actualBoundingBoxRight:150,actualBoundingBoxAscent:130,actualBoundingBoxDescent:20}),
    getImageData:(_x,_y,w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
  }
  for (const key of ('clearRect setTransform drawImage roundRect bezierCurveTo arc beginPath closePath ellipse fill fillRect fillText lineTo moveTo putImageData ' +
    'quadraticCurveTo restore rotate save scale stroke strokeRect strokeText translate').split(' ')) ctx[key] = noop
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
const {lakeTrees}=await import('../src/library/grove.js')
const {surfaceMaps}=await import('../src/library/surfaces.js')
const {shadeThird,thirdEnvironment,behindAtrium,atriumVisibility}=await import('../src/teaching/third/quality.js')
const {lakeside}=await import('../src/library/lakeside.js')
const {libraryOcclusion,lakeBehindEntrance}=await import('../src/library/occlusion.js')
const {spots} = await import('../src/spots.js')
const {navigation} = await import('../src/navigation.js')
const {addLife,population}=await import('../src/life.js')
const scene = new T.Scene()
const world = makeWorld(scene)
{
  const probe=makeWorld(),kit=probe.kit(3,6,Math.PI/4,'',.5)
  const room=registration(0,0,4,-5,Math.PI/6,.75)
  let calls=0
  kit.atSite(room,()=>kit.floor((u,v)=>{
    calls++
    return Math.abs(u)<9&&Math.abs(v)<7?-2:null
  },[-9,-7,9,7]))
  assert.equal(probe.height(100,100),0)
  assert.equal(calls,0,'Skip distant floors before running their height functions')
  const site=registration(0,0,3,6,Math.PI/4,.5)
  for(const x of [-8.99,8.99])for(const z of [-6.99,6.99]){
    assert.equal(probe.height(...site.point(...room.point(x,z))),-1)
  }
  kit.floor(()=>3)
  assert.equal(probe.height(...site.point(...room.point(0,0))),1.5)
}
const textures = await assets()
const water = landscape(scene,textures)
const maps=await surfaceMaps(),trees=lakeTrees(scene,maps.leaves)
const roots=[]
const plants = campus(scene,world,textures,t=>{
  if(!t.planter&&t.x> -355)roots.push(t)
  return trees.replace(t)
})
const updateTrees=trees.finish(),occlusion=libraryOcclusion(scene)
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
{
  // Test the batched geometry. The shared scratch vector is reused for normals
  // during batching, so checking UVs before that step misses a solid-colour road.
  const paved=scene.getObjectByName('道路与绿化').children.filter(m=>m.material.userData.ground&&m.material.userData.ground!=='stripe')
  checkPaving(paved)
  const finishes=new Set()
  for(const mesh of paved){
    const {map,userData:{ground,tile}}=mesh.material,{position,uv}=mesh.geometry.attributes
    finishes.add(ground)
    assert(map&&map.wrapS===T.RepeatWrapping&&map.wrapT===T.RepeatWrapping&&tile>0,ground+' repeats')
    for(let i=0;i<position.count;i++){
      assert.equal(position.getY(i),Math.fround(-.004),ground+' joint elevation')
      assert(Math.abs(uv.getX(i)-position.getX(i)*tile)<.0001 && Math.abs(uv.getY(i)+position.getZ(i)*tile)<.0001,ground+' UV')
    }
    const indices=mesh.geometry.index.array
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2],x=position.getX(a),z=position.getZ(a)
      assert((position.getX(b)-x)*(position.getZ(c)-z)<(position.getZ(b)-z)*(position.getX(c)-x),ground+' reversed or collapsed face')
    }
  }
  for(const kind of ['road','pave','brick','granite','stone','concrete','earth','lawn'])assert(finishes.has(kind),kind)
  // The route sweeps only need coverage. Keep full raycasts for material and layer checks.
  const covered=pavingCoverage(paved)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  const at=(x,z)=>{
    ray.ray.origin.set(x,1,z)
    const kind=ray.intersectObjects(paved,false)[0]?.object.material.userData.ground
    assert.equal(covered(x,z),!!kind,`Paving index at ${x},${z}`)
    return kind
  }
  assert.equal(at(-96,-188),undefined,'No paving in the inlet')
  for(const x of [-7,26])for(const dx of [-1.4,0,1.4])for(let z=304;z<=307.5;z+=.5){
    assert(['concrete','pave','stone'].includes(at(x+dx,z)),`Crossing landing at ${x+dx},${z}`)
  }
  // Keep the west crossing on asphalt, clear of both planted islands.
  for(const [x,z] of [[-40,-244.7],[81,-219.9],[182,-199.2],[260,-183.1],[350,-164.6],
    [440,-99.4],[480,-102.3],[98.8,174],[107.8,174],[289,102],[350,302.5]])assert.equal(at(x,z),'road',`carriageway ${x},${z}`)
  assert.equal(at(103.4,174),'lawn')
  assert.equal(at(103.2,325.1),'lawn')
  for(const z of [316.76,318.28,319.8])assert.equal(at(103.25,z),'road')
  assert.equal(at(103.2,325.5),'lawn')
  for(let x=254;x<=268;x+=.25)assert.equal(at(x,108.2),'stone',`Lake sidewalk at ${x}`)
  assert.equal(at(260,112),'lawn')
  assert.equal(at(103,246),'road')
  const lot=scene.getObjectByName('道路与绿化')
  function lotHeight(u,v){
    const [x,z]=sitePoint(u,v)
    ray.ray.origin.set(x,1,z)
    return ray.intersectObject(lot)[0].point.y*METRES
  }
  for(const [u,end] of [[15.1,-12],[26.5,9]])for(const v of [-44,end-1]){
    assert(Math.abs(lotHeight(u,v)-.1625)<.01,'Parking median stays between bays at '+[u,v])
  }
  for(const u of [23.1,26.5,29.9])assert(Math.abs(lotHeight(u,-18.5)-.019)<.002,'Continuous parking crossing')
  console.log('PASS library parking: aligned medians and continuous crossing')
  let samples=0
  for(const [route] of [...mapRoutes.slice(0,8),[lakeRoad]])for(let j=1;j<route.length;j++){
    const [x,z]=route[j-1],[a,b]=route[j],steps=Math.ceil(Math.hypot(x-a,z-b)*2)
    for(let i=0;i<steps;i++){
      const t=(i+.5)/steps,u=x+(a-x)*t,v=z+(b-z)*t
      assert(covered(u,v),`Missing surface at ${u},${v}`)
      assert(!world.blocked(u,v)&&(!wet(u,v)||world.height(u,v)>0),`Closed road at ${u},${v}`)
      samples++
    }
  }
  for(const [x,z] of [[502,104],[501,126],[417,278],[353,116],[122,-373],[-28,-254],[431,154],[438,154]])assert(wet(x,z)&&world.height(x,z)===0,`Open water at ${x},${z}`)
  assert(!wet(434.6,154),'Bank between the two south channels')
  for(const [x,z] of [[369,143],[425.4,155],[417,303],[425,202],[519,74],[346.5,96],[264,319],[282,320],[-30,-242]])assert(wet(x,z)&&world.height(x,z)>0,`Missing bridge at ${x},${z}`)
  console.log('PASS paving: textures, median, ponds, crossings and',samples,'road samples')
  // A nearest-hit test alone hides a second pavement under a road. Test
  // both sides of the flush crossing and the mouths of the service lanes.
  scene.traverse(o=>{
    const kind=o.material?.userData.ground
    if(kind==='stripe')assert(o.material.polygonOffset&&o.material.polygonOffsetUnits<0,'marking depth bias')
    else if(kind)assert(paved.includes(o),'uncut pavement in '+o.parent.name)
  })
  const joints=[
    [248,-85,'stone'],[79,-66,'stone'],[79.7,-59,'brick'],[80,-55,'road'],[83.85,-58.17,'brick'],[141,-69,'stone'],
    [-14,-129,'road'],[-26,-129.8,'road'],[-10,-199,'stone'],[-14,-200,'road'],[136,-155,'road'],
    [249,106,'road'],[19,90,'road'],[-13,93,'road'],[97,101,'road'],[385,-16,'road'],[389,-16,'stone'],[371,161.08,'stone']
  ]
  for(const [x,z,kind] of joints){
    ray.ray.origin.set(x,1,z)
    assert.deepEqual(ray.intersectObjects(paved,false).map(hit=>hit.object.material.userData.ground),[kind],`Paving layers at ${x},${z}`)
  }
  console.log('PASS single pavement at',joints.length,'junction samples')
  // Sweep both former slivers between the three bridge approaches.
  for(const side of [-1,1])for(let z=22;z<35;z+=.25){
    const x=254+(z-16)*.1+side*4.52
    for(const offset of [-2.65,0,2.65])assert.equal(at(x+offset,z),'stone',`Rainbow landing at ${x+offset},${z}`)
  }
  for(const [x,z] of [[-203.2,207],[-202.95,211],[-312,252.5],[263,256],[243,276],[246.3,273.4],
    [337,265.6],[314.05,188],[367.22,156.58],[370.55,156.6],[269.32,325.43],[58.89,-217.09],
    [216.36,-213.42],[233.61,-210.08],[-50.09,-126.31],[29,102.2],[33.5,105.2],[91.98,125.26],[-69,-57]]){
    assert.equal(at(x,z),'stone',`Continuous stone at ${x},${z}`)
  }
  for(const [x,z] of [[-480,-70],[-544,11],[-437,65],[-614,176],[-404,225]]){
    assert.equal(at(x,z),'pave',`Residential court at ${x},${z}`)
  }
  assert.equal(at(253.7,212),'lawn')
  assert.equal(at(302.7,186),'lawn')
  assert.equal(at(-203,201.5),undefined)
  assert.equal(at(262.95,309.9),'brick')
  for(const [x,z,finish] of [[305,302,'road'],[322,309,'lawn'],[322,315,'brick'],[300,314,'brick'],
    [135,24,'stone'],[146,21,'road'],[150,25,'stone'],[162,27,'stone'],[175,25,'stone'],
    [130.6,28.1,undefined],[140,30.3,undefined],[149,30.8,'stone'],[152.9,30,'stone'],[153.1,30,'stone'],
    [92,21,undefined],[93.5,21,'stone'],[96,24,'stone'],[85.1,24.95,undefined],
    [48,-61,'lawn'],[35.8,-59.54,'granite'],[48,-66.3,'stone'],[120,-78,'stone'],[343,-97,'stone'],
    [98,272,'road'],[104,269,'lawn'],[108,273,'road'],[-215,309,'stone'],[150,313,'concrete'],
    [531,76,'road'],[501,38,'stone'],[499,115.75,'stone'],[420,-107,'stone'],[424,-105,'stone'],
    [218,-345,'concrete'],[385,-195,undefined],[476,-76,'earth'],[434.9,-60,undefined],[476,-94.6,'stone'],
    [464,-109.5,'stone'],[144,266,'stone'],[331,256,'stone'],[231,267,'stone'],[-220,272,'road'],
    [249,-224,'stone'],[260.33,83.1,'stone'],[256.24,84.9,'stone'],[384,-135,'road']]){
    assert.equal(at(x,z),finish,`Surface at ${x},${z}`)
  }
  // Two older bare-earth traces are now within occupied building footprints.
  for(const [x,z] of [[385,-195],[434.9,-60]])assert(world.blocked(x,z),`Missing foundation at ${x},${z}`)
  // The shuttle route has a single bond through the former colour changes and cross strips.
  for(const x of [38,60,74.1,74.7,126.08,132,136.7,136.96,137.2,147,182,199,248,288]){
    const [u,v]=avenuePoint(x,8)
    ray.ray.origin.set(u,1,v)
    assert.deepEqual(ray.intersectObjects(paved,false).map(hit=>hit.object.material.name),['人文大道·红人字砖'])
  }
  for(const [x,d] of [[113,-2.6],[288,19]])assert.equal(at(...avenuePoint(x,d)),'stone')
  for(const x of [70,84,94,111,123,132,175,235,257]){
    for(const d of [-1.33,2,5.47])assert.equal(at(...avenuePoint(x,d)),'lawn')
    assert.equal(at(...avenuePoint(x,-2.61)),'stone')
  }
  const bricks=paved.filter(o=>o.material.name.startsWith('人文大道·')&&o.material.userData.ground==='brick')
  const brickLane=pavingCoverage(bricks)
  let sections=0
  for(let x=29.84;x<294.4;x+=.25){
    for(const d of [5.56,6.32,7.95,8.41,9.39,10.58,11.25]){
      const point=avenuePoint(x,d)
      assert(brickLane(...point),`Break in brick lane ${x},${d}`)
      if(d>=6.32&&d<=10.58&&d!==8.41)assert(!world.blocked(...point),`Obstacle on brick lane ${x},${d}`)
    }
    sections++
  }
  for(const x of [39,63,84,106.94,118,140,148,162,181,206.84,234,267,282]){
    for(const d of [5.49,5.54,11.27,11.32])assert.equal(brickLane(...avenuePoint(x,d)),d>5.52&&d<11.29)
  }
  for(const [x,d] of [[88,2],[108,12],[120,13.6],[148,13.4],[110.8,-9.2]]){
    ray.ray.origin.set(x,1,avenueZ(x,d))
    const [hit]=ray.intersectObjects(paved,false)
    assert.equal(hit.object.material.userData.ground,'lawn')
    assert(Math.abs(hit.point.y*METRES-.065)<.001&&Math.abs(world.height(x,avenueZ(x,d))-.065)<.001)
    assert.equal(world.height(x,avenueZ(x,8)),0)
  }
  for(const x of [94.86,95.36,95.92,96.42,118.99,119.6,120.23,120.83])assert(world.blocked(x,avenueZ(x,12.16)))
  const heights=[6,5.52,5.31].map(d=>{
    ray.ray.origin.set(109.7,.09,avenueZ(109.7,d))
    // The raycaster sees whole foliage cards, including the cut-out pixels.
    return ray.intersectObject(lot).find(({object:{material:m}})=>!m.transparent&&!m.alphaTest).point.y*METRES
  })
  assert(heights[0]<.01&&heights[1]>.09&&heights[1]<.1&&heights[2]<heights[1]&&heights[2]>.06)
  console.log('PASS library to Teaching 1:',sections,'brick lane sections, 5 raised lawns, 8 parked bikes, paving / curb / turf (mm)',heights.map(h=>Math.round(1000*h)))
  for(const x of [90.21,106.35,116,129])for(let d=-1.3;d<5.5;d+=.2){
    const [u,z]=avenuePoint(x,d)
    assert.equal(at(u,z),'stone',`Crossing finish at ${u},${z}`)
    assert(!world.blocked(u,z),`Blocked crossing at ${u},${z}`)
  }
  console.log('PASS avenue: continuous stone and brick walks, grass beds and four open crossings')
  // The forecourt is a continuous slab field outside the stone plinth.
  for(const u of [-9,-3,4,10])for(const v of [-4.29,-1.43,1.43,4.29]){
    const c=Math.cos(.103),s=Math.sin(.103)
    assert.equal(at(198.88+u*c+v*s,-78.35-u*s+v*c),'stone')
  }
  assert.equal(at(196.72,-86.17),'stone')
  const hard=pavingCoverage(paved.filter(m=>!['lawn','earth'].includes(m.material.userData.ground)))
  assert(roots.length>0)
  for(const {x,z} of roots)assert(!hard(x,z),`Plant rooted in paving at ${x},${z}`)
  const courses=new Set()
  for(const {type,course} of population(world).members){
    if(type==='run'||courses.has(course))continue
    courses.add(course)
    for(const {x,z} of course.coords)assert(hard(x,z)||world.height(x,z)>0,`${type} off pavement at ${x},${z}`)
  }
  console.log('PASS planting and travel:',roots.length,'roots clear of paving,',courses.size,'supported routes')
  for(const t of [.1,.5,.9,1.1]){
    const [x,z]=diningSite.point(186,285-13.32+1.5*t)
    ray.ray.origin.set(x,1,z)
    const top=ray.intersectObject(scene.getObjectByName('天佑斋南区'))[0].point.y*METRES
    assert(Math.abs(top-world.height(x,z))<.0001&&Math.abs(top-Math.min(.1,-.004+.104*t))<.0001,'Dining entrance ramp')
  }
  const roadSurface=paved.find(o=>o.material.userData.ground==='road')
  const grade=roadSurface.localToWorld(new T.Vector3().fromBufferAttribute(roadSurface.geometry.attributes.position,0)).y
  const terrain=scene.children.find(o=>o.userData.terrain)
  assert(Math.abs(terrain.geometry.attributes.position.getY(0)-grade)<1e-7,'Grass and paving meet at grade')
  let markings=0
  scene.traverse(o=>{
    if(o.material?.userData.ground!=='stripe')return
    topFaces(o,(a,b,c)=>{
      for(const {x,y,z} of [a,b,c]){
        assert(Math.abs((y-grade)*METRES-.002)<1e-6,`Paint height at ${x},${z}`)
        assert(hard(x,z),`Unsupported paint at ${x},${z}`)
      }
      assert(hard((a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3),'Unsupported marking centre')
      markings++
    })
  })
  assert(markings>0)
  console.log('PASS line markings:',markings,'triangles supported, 2 mm above pavement')
  function openWalk(p){
    assert(hard(...p)&&!world.blocked(...p),`Interrupted walk at ${p}`)
  }
  const motor=pavingCoverage(paved.filter(m=>m.material.userData.ground==='road'))
  const turf=pavingCoverage(paved.filter(m=>m.material.userData.ground==='lawn'))
  for(const s of [-1,1])for(const [a,b] of gateBeds){
    for(let x=a+.4;x<b-.4;x+=.25){
      assert(turf(...gatePoint(x,s*5.84)),`Missing soil under south gate trees at ${x}`)
      openWalk(gatePoint(x,s*8.1))
    }
  }
  for(const s of [-1,1]){
    for(const d of [2.65,3.55,4.7,5.75])assert.equal(at(...gateSite.point(515.7,-113+s*d)),'stone')
    for(let x=515.5;x<517.6;x+=.1)openWalk(gateSite.point(x,-113+s*8.36/METRES))
  }
  for(let x=401;x<479;x+=.25)for(const d of [.75,1.9,3.1])openWalk([x,railZ(x)+d])
  for(const [x,z,yaw,span] of [[383.25,-117.7,-1.55,7.84],[385.56,-78.6,-1.57,7.38]]){
    for(const d of [-1.525,0,1.525])for(let u=-span/2;u<=span/2;u+=.08){
      assert(motor(x+d*Math.cos(yaw)+u*Math.sin(yaw),z-d*Math.sin(yaw)+u*Math.cos(yaw)),`Crosswalk outside road at ${x},${z}`)
    }
  }
  for(const side of [-1,1])for(let d=-2.2;d<=2.2;d+=.1){
    assert.equal(at(...avenuePoint(200.057+side*2.22,1.192+d)),'granite')
    assert.equal(at(...avenuePoint(200.057+d,1.192+side*2.22)),'granite')
  }
  const court={x:lawnX(-100),z:-100,angle:walkYaw}
  for(const j of [-1.5,-.5,.5,1.5])for(let v=-25;v<=40;v+=.25){
    for(const d of [-.7,0,.7])openWalk(onLane(court,j*5.42+d,v))
  }
  for(const {side,start,end} of longWalks){
    for(let z=end;z<=start;z+=.25)openWalk([walkX(side,z),z])
    const x=side<0?-25.5:9.9
    for(let v=-11;v<7;v+=.2)openWalk(eastPoint(x,v))
    for(let v=-240;v<=-20;v+=.25){
      const {centre,half}=eastSection(v)
      for(const d of [1.55,2.5,3.45]){
        const p=eastPoint(centre+side*(half+d),v)
        openWalk(p)
        assert(!motor(...p),`Carriageway cuts east walk at ${p}`)
      }
      const lane=eastPoint(centre+side*(half-3),v)
      assert(motor(...lane)&&!world.blocked(...lane),`East avenue blocked at ${lane}`)
    }
    for(let v=-266.9;v< -240;v+=.2){
      const {centre,half}=eastSection(v)
      const t=Math.max(0,Math.min(1,(-v-247)/9))
      const u=(centre+side*(half+2.5))*(1-t)+(-4.39+side*18.8)*t
      for(const d of [-.8,0,.8])openWalk(eastPoint(u+d,v))
      if(v< -255)for(const d of [-1,0,1]){
        const p=eastPoint(-4.39+side*6.14+d,v)
        assert(motor(...p)&&!world.blocked(...p),`East gate clearance at ${p}`)
      }
    }
  }
  assert.equal(at(...eastPoint(-7.35,-132.4)),'lawn')
  assert.equal(at(...eastPoint(-4.39,-257)),'stone')
  console.log('PASS library tree court, both flag walks, Zhixing crossings, sculpture bypass and east gate portals')
  for(let x=70;x<377;x+=.2)for(const d of [-6.65,-7.205,-7.75])openWalk(avenuePoint(x,d))
  for(const x of [106.35,198.6,277.5,280.6,315.75,353.63,356.95,360.25]){
    for(let d=-16.75;d< -6.65;d+=.15)openWalk(avenuePoint(x,d))
  }
  for(let z=-114.7;z< -104.5;z+=.15)openWalk([446.35-(z+114.7)*.06,z])
  // Check the actual pavement through all three arches, including the pier depth.
  for(let x=512.5;x<=515.5;x+=.25)for(const d of [-8.36,-2.9,0,2.9,8.36]){
    const p=gateSite.point(x,-113+d/METRES)
    assert.equal(at(...p),Math.abs(d)>4?'stone':'road',`Gate at ${p}`)
    assert(!world.blocked(...p),`Gate pier at ${p}`)
  }
  const aisles=[
    [[98.5,265],[98.5,318],[95,325]],[[108.3,265],[108.3,319],[112,325]],
    [[130,312.6],[184,313],[190,313],[193.7,310.9],[196.3,307]],
    [[-286,308.5],[-269,308.5],[-268.5,300]],[[-224,309.4],[-169,309.4]],
    [[302,314.5],[330,315.1],[359,315.3],[389,315.8]],
    [[190,319.9],[214.5,319],[229,319],[239,317.7],[251,314.1],[258,312]],
    [[-260,-93.4],[-255.3,-90],[-245.5,-83.4],[-235,-76.3],[-224.6,-69.3],[-219.6,-66],[-216.7,-63.55],[-213.9,-59.52]],
    [[491.85,64.45],[495,66.2],[502.3,68.5],[506.8,71.2],[509.2,74.8],[512.3,74],[529,74]],
    [[461,126.5],[474,125.9],[486,126.7],[489.36,127.3],[490.8,120.2],[492.7,118.4],[495,117.2],
      [499.3,115.72],[506.6,118.1],[514.6,121.1],[518.1,122.2]],
    [[-20,-130],[-8,-132.8],[0,-133],[34,-126.2],[57,-122.3]],
    [[132,-209.4],[133.3,-186],[138.6,-139],[143.4,-88]],
    [[239,-187.4],[241.2,-149],[247,-111],[248,-85]],
    [[217.3,-192.1],[221,-144],[225.4,-100]],
    [[315.8,-172],[317,-154],[321.8,-110]],
    ...Array.from({length:4},(_,i)=>[[341.45+9.7*i,-88.4-i*.75],[341.6+9.7*i,-82.5-i*.84],[342.6+9.7*i,-72-i*.88]]),
    [[450,164],[478,154],[513,149],[554,157]],
    ...[
      [[51,-5],[54,-24],[94,-23],[103,-22],[144,-21],[183,-19.5],[190,-20],[190,-4]],
      [[103,-22],[103,-5]],[[158,-71],[158,-23]],
      [[98,-24],[98,-68],[102,-73],[165,-73],[170,-72],[177,-69.9],[188,-69.9],[191.6,-68],[191,-22]]
    ].map(path=>path.map(p=>eastPoint(...p)))
  ]
  let checks=0
  for(const path of aisles)for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],steps=Math.ceil(Math.hypot(u-x,v-z)*3)
    for(let j=0;j<=steps;j++){
      const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps
      assert(covered(a,b)&&!world.blocked(a,b)&&(!wet(a,b)||world.height(a,b)>0),`Service lane obstructed at ${a},${b}`)
      checks++
    }
  }
  console.log('PASS service lanes:',aisles.length,'paths,',checks,'samples')
}
{
  const view=new T.PerspectiveCamera(56,1.6,.066,5600)
  const mix={value:0},fog=new T.FogExp2(0xc6d9e7,.00218),sun=new T.DirectionalLight(),sky=new T.HemisphereLight()
  const bay=lakeside(scene,water,maps,sun,sky,fog,updateTrees,mix)
  bay.lighting(false)
  const visible=()=>{const shown=[];scene.traverseVisible(o=>{if(o.isMesh)shown.push(o.id)});return shown}
  const before=visible()
  view.position.set(...libraryXYZ(-18,4.8,20))
  occlusion.hide(view.position)
  assert(visible().length<before.length,'Far campus should be occluded behind the wings')
  occlusion.restore()
  assert.deepEqual(visible(),before)
  view.position.set(...libraryXYZ(3,15,130));view.lookAt(...libraryXYZ(0,7,0));view.updateMatrixWorld()
  const leaves=scene.children.filter(m=>m.isInstancedMesh&&m.material.map===maps.leaves&&!m.castShadow)
  const count=()=>leaves.reduce((n,m)=>n+m.count,0)
  bay.update(view,1,false)
  const near=count()
  assert(near>0&&mix.value===1)
  bay.update(view,2,true)
  assert(count()<near,'Reduce leaf detail under load')
  view.position.set(515,12,-110)
  bay.update(view,3,false)
  assert.equal(count(),0);assert.equal(mix.value,0)
  assert.equal(sun.intensity,3.13);assert.equal(sky.intensity,.98)
  const paving=scene.getObjectByName('图书馆').children.find(o=>o.material.name==='临湖铺装')
  const enhanced=paving.material
  assert.equal(enhanced.normalMap,maps.relief)
  bay.setLow(true)
  assert.equal(paving.material.normalMap,null)
  bay.setLow(false)
  assert.equal(paving.material,enhanced,'Reuse high-quality materials when switching back')
  console.log('PASS library: baked paving, wing occlusion, foliage LOD and exit lighting')

  const library=scene.getObjectByName('图书馆'),roads=scene.getObjectByName('道路与绿化')
  const hedge=scene.getObjectByName('馆前花池枝叶')
  const stone=roads.children.find(m=>m.material.name==='浅色花岗岩'),shared=stone.material
  const wall=library.children.find(m=>m.material.vertexColors)
  const glass=library.children.find(m=>m.material.name==='门厅玻璃')
  const sign=library.children.find(m=>m.material.name==='馆名金字')
  const names=[wall,glass,sign],materials=names.map(m=>m.material)
  assert.equal(maps.entranceLight.flipY,false)
  assert.equal(maps.entranceLight.minFilter,T.LinearFilter)
  assert.equal(maps.entranceLight.colorSpace,T.NoColorSpace)
  assert.equal(maps.plaza.colorSpace,T.SRGBColorSpace)
  assert.notEqual(maps.plaza,maps.bank)
  assert.equal(maps.flank.colorSpace,T.SRGBColorSpace)
  assert.notEqual(maps.flank,maps.plaza)
  const facadeShader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'}
  library.children.find(m=>m.material.name==='幕墙').material.onBeforeCompile(facadeShader)
  assert.equal(facadeShader.uniforms.flank.value,maps.flank)
  assert.match(facadeShader.fragmentShader,/textureLod\(flank,/)
  assert.equal(wall.material===roads.children.find(m=>m.material.vertexColors).material,false)
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'}
  wall.material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.entranceLight.value,maps.entranceLight)
  assert.match(shader.fragmentShader,/visibilityAt\(p\+n/)
  view.position.set(...libraryXYZ(1.28,1,-43));view.lookAt(...libraryXYZ(1.28,3,-22));view.updateMatrixWorld()
  assert(lakeBehindEntrance(view))
  bay.update(view,4,false);assert(hedge.visible)
  bay.setLow(true);bay.update(view,5,true);assert(!hedge.visible)
  assert.equal(stone.material,shared,'The library quality switch preserves shared campus paving')
  names.forEach((m,i)=>assert.notEqual(m.material,materials[i]))
  bay.setLow(false);bay.update(view,6,false)
  names.forEach((m,i)=>assert.equal(m.material,materials[i]))
  view.lookAt(...libraryXYZ(57,1,-33));view.updateMatrixWorld();assert(!lakeBehindEntrance(view))
  view.position.set(...libraryXYZ(1.28,4.51,-29));view.lookAt(...libraryXYZ(0,3,8));view.updateMatrixWorld();assert(!lakeBehindEntrance(view))
  view.position.set(0,2,70);view.updateMatrixWorld();assert(!lakeBehindEntrance(view))
  bay.update(view,7,false);assert(!hedge.visible)
  console.log('PASS library entrance: shared stone, glass and letters, hedge LOD and clear views past the wings')
}

{
  const building=scene.getObjectByName('3 教'),env=await thirdEnvironment()
  const pane=building.children.find(m=>m.material.name==='三教窗玻璃')
  const base=pane.material,quality=shadeThird(building,env,maps.leaves),enhanced=pane.material
  const view=new T.PerspectiveCamera(),plants=building.getObjectByName('三教花池枝叶')
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'}
  enhanced.onBeforeCompile(shader)
  assert.equal(shader.uniforms.thirdViews.value,env)
  assert.equal(env.colorSpace,T.SRGBColorSpace)
  assert(shader.uniforms.thirdInverse.value.equals(building.matrixWorld.clone().invert()))
  quality.lighting(true);assert.equal(shader.uniforms.dusk.value,1)
  quality.lighting(false);assert.equal(shader.uniforms.dusk.value,0)
  view.position.copy(building.localToWorld(new T.Vector3(0,1.68,46)))
  quality.update(view,false);assert(plants.visible)
  quality.setLow(true);quality.update(view,true);assert(!plants.visible)
  assert.equal(pane.material,base)
  quality.setLow(false);assert.equal(pane.material,enhanced)
  view.position.set(515,12,-110);quality.update(view,false);assert(!plants.visible)
  console.log('PASS Teaching 3: local reflections, sunset, quality round trip and planter distance')
}

// Drive Three's actual water camera with a counting renderer. A pure turn
// changes the projector without moving the eye, even at a reduced resolution.
{
  const view=new T.PerspectiveCamera(56,16/9,.066,5600)
  const lake=scene.children.find(o=>o.isWater),uniforms=water.material.uniforms
  const mirror=uniforms.mirrorSampler.value.renderTarget
  let passes=0
  const r={domElement:{width:1280,height:720},xr:{},shadowMap:{},autoClear:true,
    state:{buffers:{depth:{setMask:noop}}},getRenderTarget:()=>null,setRenderTarget:noop,
    render(){passes++;assert(!lake.visible)}}
  view.position.set(13,1,74);view.lookAt(0,2,0)
  function draw(ms,live=true){
    view.updateMatrixWorld()
    water.tick(0,view,ms,true,false,live?occlusion.filterMirror:null)
    assert(lake.visible)
    const shown=scene.children.map(o=>o.visible)
    lake.onBeforeRender(r,scene,view)
    assert.deepEqual(scene.children.map(o=>o.visible),shown,'Restore main scene after the mirror pass')
  }
  draw(0)
  const projector=uniforms.textureMatrix.value.clone()
  view.rotation.y+=.08;draw(16)
  assert(!projector.equals(uniforms.textureMatrix.value),'Stale mirror after turn')
  view.position.x+=.2;draw(32)
  assert(uniforms.eye.value.equals(view.position),'Stale mirror after translation')
  draw(48);assert.equal(passes,3,'Still camera should reuse the reflection')
  const pixels=mirror.width*mirror.height
  r.domElement={width:640,height:360};draw(64)
  assert(mirror.width*mirror.height<pixels&&passes===4)
  view.rotation.y+=.1;draw(80);assert.equal(passes,5)
  draw(96,false);assert.equal(mirror.width,1024);assert.equal(mirror.height,768)
  view.rotation.y+=.08;draw(112,false);assert.equal(passes,6,'Preserve the original cache outside the library bay')
  water.refresh();draw(128,false);assert.equal(passes,7)
  water.setLow(true);draw(144)
  const compact=mirror.width
  view.rotation.y+=.08;draw(160)
  assert.equal(passes,9,'Low quality must still track turning every frame')
  water.setLow(false);draw(176)
  assert(mirror.width>compact&&passes===10,'Switch reflection resolution without moving the camera')
  console.log('PASS library: mirror follows rotation and translation every frame, idle cache and adaptive resolution')
  const third=scene.getObjectByName('3 教'),street=scene.getObjectByName('道路与绿化')
  const hall=atriumVisibility(scene,third),local=(x,y,z)=>third.localToWorld(new T.Vector3(x,y,z))
  view.position.copy(local(2.775,2.4,-33))
  view.lookAt(local(2.775,7,-17));view.updateMatrixWorld()
  const state=()=>{const list=[];scene.traverse(o=>list.push(o.visible,o.renderOrder));return list}
  const lights=()=>{const list=[];scene.traverseVisible(o=>{if(o.isLight)list.push(o.id)});return list}
  room.update(0,view)
  const beforeEntry=lights()
  assert(beforeEntry.length>0,'Include the dorm lamp even when its furniture is hidden')
  const original=state()
  hall.hide(view,true,behindAtrium(view));assert(street.visible,'Keep shadow casters');hall.restore()
  assert(hall.hide(view,false,behindAtrium(view))&&third.visible&&!street.visible,'Hide the campus behind the atrium')
  assert.deepEqual(lights(),beforeEntry,'Crossing the glass doors must not recompile materials for a different light count')
  hall.restore();assert.deepEqual(state(),original)
  view.lookAt(local(2.775,2,-60));view.updateMatrixWorld()
  assert(!hall.hide(view,false,behindAtrium(view))&&street.visible&&hall.distantLake)
  const full=mirror.width
  r.render=()=>{passes++;assert(!lake.visible&&!third.visible,'Omit the atrium only in the reflected view')}
  for(const ms of [200,216]){
    view.rotation.y+=.03;view.updateMatrixWorld()
    water.tick(0,view,ms,true,false,occlusion.atriumMirror)
    assert(lake.visible)
    lake.onBeforeRender(r,scene,view)
    assert(third.visible&&mirror.width===full,'Crossing the entrance must not reallocate the reflection')
  }
  assert.equal(passes,12,'Update the distant reflection on each turn')
  hall.restore();assert.deepEqual(state(),original)
  view.position.copy(local(-5,2.4,-13.2));view.lookAt(local(-17,3,-13.2));view.updateMatrixWorld()
  assert(!hall.hide(view,false,behindAtrium(view)),'Keep the side exit open');hall.restore()
  view.position.copy(local(2.775,1.68,-57));view.updateMatrixWorld()
  hall.hide(view,false,behindAtrium(view));assert(!hall.distantLake);hall.restore()
  console.log('PASS Teaching 3: interior culling, shadow casters, live doorway reflections and side exit')
}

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
assert.equal(spots.filter(s=>s.inside).length,8)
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
{
  const culling=campusVisibility(scene)
  const snapshot=()=>{const list=[];scene.traverse(o=>list.push(o.visible,o.geometry?.id,o.renderOrder,o.instanceMatrix?.id,o.count));return list}
  for(const [name,mode,field] of [['图书馆','plaza'],['三教','court'],['校史博物馆','museum'],['校史博物馆','gallery','inside']]){
    visit(name,field)
    camera.updateMatrixWorld()
    assert.equal(entranceView(camera),mode)
    const before=snapshot()
    const visible=culling.hide(camera,mode)
    const actor=new T.Sphere(camera.position.clone().addScaledVector(camera.getWorldDirection(new T.Vector3()),1),.25)
    assert.equal(visible(actor,2),mode!=='gallery')
    assert.notDeepEqual(snapshot(),before)
    let trimmed=0
    scene.traverseVisible(o=>{
      const g=o.geometry
      if(!g?.index||!Number.isFinite(g.drawRange.count))return
      assert(g.drawRange.count<=g.index.count&&g.drawRange.count%3===0)
      if(g.drawRange.count<g.index.count)trimmed++
    })
    assert(trimmed>0,'Reduce visible indices at '+mode)
    culling.restore()
    assert.deepEqual(snapshot(),before,'Return all casters and buffers before a shadow update')
    camera.rotateY(Math.PI);camera.updateMatrixWorld()
    assert.equal(entranceView(camera),undefined,'Restore campus when looking away')
  }
  visit('图书馆','view')
  assert.equal(entranceView(camera),undefined,'Keep real lake reflections')
  visit('图书馆')
  camera.position.set(...libraryXYZ(0,1,-63));camera.updateMatrixWorld()
  assert.equal(entranceView(camera),undefined,'Keep the inlet at the far end of the plaza')
  visit('三教')
  const third=scene.getObjectByName('3 教')
  camera.position.copy(third.localToWorld(new T.Vector3(6,1.68,45)))
  camera.lookAt(third.localToWorld(new T.Vector3(6,1.68,0)));camera.updateMatrixWorld()
  assert.equal(entranceView(camera),undefined,'Keep the sightline through the side doorway')
  console.log('PASS campus floor index, entrance occlusion, turns and buffer restoration')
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
const [lane]=libraryLocal(...library.walk),[towards]=libraryLocal(library.walk[2],library.walk[4])
const walkLibrary=(x,z)=>walk(...lp(x,z)),libBlocked=(x,z)=>world.blocked(...lp(x,z))
assert(lane>0&&Math.abs(lane-towards)<1e-6,'Start facing straight up the stairs beside the hedge')
walkLibrary(lane,-36.45)
assert(Math.abs(p.y*METRES-1.68-scale*deck/2)<.07,'Halfway up the library steps')
walkLibrary(lane,-18)
assert(library.indoor(p.x,p.z) && Math.abs(p.y*METRES-1.68-scale*deck)<.01)
walkLibrary(lane,8);walkLibrary(0,10.3)
assert(wet(p.x,p.z) && !library.indoor(p.x,p.z),'Terrace over lake')
bump(Math.sin(libraryYaw),Math.cos(libraryYaw),'terrace railing')
// Follow both flights around the landing, then walk under the same viewpoint.
const terraceRoute=[[-6,6.5],[-9.575,6.5],[-11.85,6.5],[-11.85,7.9],[-9.575,7.9],[-7.35,7.9],[-7.35,4.55],[0,4.55]]
walkLibrary(0,6.5)
for(const [i,point] of terraceRoute.entries()){
  walkLibrary(...point)
  const expected=[6.32,4.845,3.37,3.37,1.895,.42,.42,.42][i]
  assert(Math.abs(p.y*METRES-1.68-scale*expected)<.12,'Wrong terrace level at '+at())
}
assert(walkingWorld.height(...lp(0,4.55))===deck*scale&&walkingWorld.height(...lp(0,4.55),.42*scale)===.42*scale)
assert(walkingWorld.blocked(...lp(0,2.97),.42*scale)&&!walkingWorld.blocked(...lp(0,2.97),deck*scale),'Lower support obstructs upper terrace')
assert(walkingWorld.blocked(...lp(0,6.15),.42*scale)&&!walkingWorld.blocked(...lp(0,6.15),deck*scale),'Lower rail obstructs upper terrace')
for(const s of [-1,1]){
  const curve=s<0?[[17.1,7.36],[20.9,9],[24.5,11],[28,13.45],[31.15,16.16],[34,19.2],[36.6,22.5],[38.9,26]]:
    [[16.55,9.02],[20.2,11.06],[23.63,13.45],[26.81,16.16],[29.71,19.17],[32.29,22.46],[34.54,25.99]]
  const walkToTower=[[0,4.55],[13.5,4.67],...curve,...[[39.6,28.4],[43,29.9],[47,30],[53.5,29],
    [63.1,25.6],[63.47,24.9],[59.9,14.8]].map(([x,z])=>{
      const t=s<0?Math.min(1,Math.max(0,(x-43)/10.5)):0
      return [x-2.17*s-t*westShift[0],z+t*westShift[1]]
    })]
  for(const [x,z] of [...walkToTower,...walkToTower.slice().reverse()]){
    walkLibrary(s*x,z)
    assert(Math.abs(p.y*METRES-1.68-.42*scale)<.01,'Left the ground-floor promenade at '+at())
  }
}
for(const point of terraceRoute.reverse())walkLibrary(...point)
walkLibrary(0,6.5)
assert(Math.abs(p.y*METRES-1.68-deck*scale)<.01,'Did not return to the upper terrace')
console.log('PASS library: both flights, lower promenade beneath upper deck, return upstairs')
walkLibrary(-lane,6.5);walkLibrary(-lane,-55)
assert(Math.abs(p.y*METRES-1.68)<.01,'Did not descend to the plaza')
for(const z of [-41,-36,-31]){
  assert(libBlocked(0,z)&&libBlocked(-12.25,z)&&libBlocked(12.25,z),'Stair planter and parapets')
  assert(!libBlocked(-lane,z)&&!libBlocked(lane,z),'Clear routes on both sides of the planter')
}
for(const [z,y] of [[-39.025,deck/3],[-33.875,2*deck/3]]){
  assert(!libBlocked(0,z),'Crossing between two planters')
  for(const offset of [-.25,0,.25])assert(Math.abs(world.height(...lp(lane,z+offset))-scale*y)<1e-5,'Flat landing')
}
console.log('PASS library: three stair flights, two landings, up one side and down the other via the reading room')

{
  const [tx,tz]=stairPoint(8.4)
  assert(nav.pose(libraryPose([...stairPoint(-1.4),tx,7.9,tz]),true),'Clear approach to the side stair')
  for(const [d,steps] of [[0,0],[2.4,12],[5.45,26],[8.4,38]]){
    walkLibrary(...stairPoint(d))
    const h=walkingWorld.height(...lp(...stairPoint(d)))
    assert(Math.abs(h-scale*deck*steps/38)<.01,'Side stair landing height')
    assert(Math.abs(p.y*METRES-1.68-h)<.08,'Walk onto each landing')
  }
  for(const d of [.15,1,2.4,4.3,5.45,7,8.4,9.12])for(const s of [-1,1]){
    assert(libBlocked(...stairPoint(d,s*1.04)),'Both handrails must block sideways movement')
    assert(!libBlocked(...stairPoint(d,s*.65)),'Clear width between handrails')
  }
  assert(libBlocked(...stairPoint(9.46)),'Closed upper door')
  walkLibrary(...stairPoint(-1.4))
  assert(Math.abs(p.y*METRES-1.68)<.01,'Back at ground level')
  assert(nav.pose(libraryPose([59,-22.3,29,13.8,-21.5]),true),'Unobstructed view of side gallery')
  console.log('PASS library: exterior stair to upper landing and back, clear gallery viewpoint')
}

// Probe the actual merged facade, not the generator's opening table. From the
// lake the glass must sit behind the stone, with the two windows off axis.
{
  // Probe the merged buffers in their authoring frame. The traversal tests
  // above and the wall separation below use the actual campus transform.
  const building=scene.getObjectByName('图书馆').clone()
  building.position.set(0,0,0);building.rotation.set(0,0,0);building.scale.set(1,1/METRES,1)
  building.updateMatrix();building.updateMatrixWorld(true)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1))
  const shafts=building.children.find(o=>o.material.name==='银灰柱身')
  const columns=[[-17.8,-21.8,-25.7,-29.3,-32.6,-35.7,-38.4],[17.5,21.3,25,28.3,31.3,34]]
  for(const x of columns.flat()){
    ray.ray.origin.set(x,19/METRES,34)
    assert(ray.intersectObject(shafts).length,`Missing colonnade shaft at x=${x}`)
  }
  const positions=shafts.geometry.attributes.position
  // Gaps between shafts exceed one unit. Count clusters independently of
  // cylinder tessellation, excluding the two corner posts beyond each row.
  for(const row of columns){
    const xs=Array.from({length:positions.count},(_,i)=>positions.getX(i))
      .filter(x=>x>=Math.min(...row)-1&&x<=Math.max(...row)+1).sort((a,b)=>a-b)
    assert.equal(xs.filter((x,i)=>!i||x-xs[i-1]>1).length,row.length,'Unexpected number of round shafts')
  }
  // Adjacent triangles in the merged library usually belong to the same bay.
  // Give the raycaster smaller bounding boxes while sharing the original buffers.
  const meshes=building.children.slice(),point=new T.Vector3(),chunk=3*256
  building.clear()
  for(const mesh of meshes){
    const geometry=mesh.geometry
    if(!mesh.isMesh||mesh.isInstancedMesh||mesh.children.length||!geometry.index||geometry.index.count<=chunk||
       geometry.drawRange.start!==0||geometry.drawRange.count!==Infinity||geometry.groups.length){
      building.add(mesh)
      continue
    }
    const {index,attributes}=geometry
    for(let start=0;start<index.count;start+=chunk){
      const end=Math.min(start+chunk,index.count),g=new T.BufferGeometry()
      g.attributes=attributes
      g.setIndex(index)
      g.setDrawRange(start,end-start)
      g.boundingBox=new T.Box3()
      for(let i=start;i<end;i++)g.boundingBox.expandByPoint(point.fromBufferAttribute(attributes.position,index.getX(i)))
      g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
      const part=mesh.clone(false)
      part.geometry=g
      building.add(part)
    }
  }
  building.updateMatrixWorld(true)
  for(const s of [-1,1]){
    const normal=new T.Vector3(s*Math.sin(towerTurn),0,Math.cos(towerTurn))
    function depth(col,row){
      const [x,z]=towerPoint(s,59.95+s*(col-5)*.54,22.7)
      ray.ray.origin.set(x,towerHeight*(1-row/46)/METRES,z).addScaledVector(normal,3)
      ray.ray.direction.copy(normal).negate()
      return ray.intersectObject(building)[0].distance
    }
    const slit=s<0?7.5:6.5
    assert(depth(2.5,7.5)-depth(slit,7.5)>.25,'Recessed upper window')
    assert(depth(slit,12.5)-depth(2.5,12.5)>.25,'Offset vertical opening')
    assert(libBlocked(...towerPoint(s,59.95,16.3)),'Tower footprint')
    // Only one surface should be visible at the roof, terrace and fascia.
    const [tx,tz]=towerPoint(s,55.12,19.73)
    ray.set(new T.Vector3(tx,41/METRES,tz),new T.Vector3(0,-1,0))
    const topHits=ray.intersectObject(building)
    assert(topHits.length && topHits[1].distance-topHits[0].distance>.03,'Tower roof clears wall heads')
    const {front}=wingPlan(s)
    for(let i=1;i<front.length;i++){
      const [x,z]=front[i], [u,v]=front[i-1]
      const w=Math.hypot(x-u,z-v)
      ray.set(new T.Vector3((x+u)/2+s*(z-v)*.12/w,32/METRES,(z+v)/2-s*(x-u)*.12/w),new T.Vector3(0,-1,0))
      const hits=ray.intersectObject(building)
      assert.equal(hits.filter(hit=>Math.abs(hit.point.y*METRES-floors[5])<.01).length,1,'Terrace covers glass heads')
    }
    const angle=.714, [ex,ez]=arcPoint(s,angle,44)
    ray.set(new T.Vector3(ex,(canopy-.22)/METRES,ez),new T.Vector3(s*Math.sin(angle),0,-Math.cos(angle)))
    assert.equal(ray.intersectObject(building).filter(hit=>hit.distance<1.7).length,1,'Single curved fascia')
    function surfaceZ(y){
      ray.ray.origin.set(s*42-2.17,y/METRES,35)
      ray.ray.direction.set(0,0,-1)
      return ray.intersectObject(building)[0].point.z
    }
    for(const y of [6.32,12.2,17.98,23.76]){
      assert(surfaceZ(y-.4)-surfaceZ(y-2)>2,'Overhanging balcony edge')
      assert(surfaceZ(y+.65)>25,'Missing glass balustrade')
    }
  }
  for(const [x,z,min,max] of [[0,0,30,31],[8,0,36,37],[-42,13,36,38],[39,13,36,38],[-58,16,43,44],[54,16,43,44]]){
    ray.set(new T.Vector3(x,40,z),new T.Vector3(0,-1,0))
    const top=ray.intersectObject(building)[0].point.y*METRES
    assert(top>=min&&top<=max,`Roof height ${top} at ${x},${z}`)
  }
  console.log('PASS library: 7 + 6 colonnade shafts, four balcony levels, central roof notch and both tower caps')
  // A level ray through the gallery should meet the back of the entrance
  // bridge. The rising sightline from the bank passes between both bridges.
  ray.set(new T.Vector3(1,14.9/METRES,36),new T.Vector3(0,0,-1))
  const gallery=ray.intersectObject(building)[0].point.z
  assert(gallery< -21&&gallery> -22,'Missing or obstructed entrance bridge')
  for(const x of [-3,0,3]){
    ray.set(new T.Vector3(x,.42/METRES,98),new T.Vector3(0,.147/METRES,-1).normalize())
    assert.equal(ray.intersectObject(building).length,0,'Gallery should be open to the plaza')
  }
  ray.set(new T.Vector3(0,13.8/METRES,-48),new T.Vector3(0,0,1))
  assert(ray.intersectObject(building)[0].point.z>-22,'Shield hidden behind plaza canopy')
  function entryDepth(x,y){
    ray.ray.origin.set(x,y/METRES,-48)
    return ray.intersectObject(building)[0].point.z
  }
  for(const s of [-1,1]){
    for(const x of [6.62,8.27])assert(entryDepth(s*x,26)<-26,'Twin portal columns')
    assert(entryDepth(7.5*s,26)>-25,'Gap between the twin blades')
    assert(entryDepth(19*s,30)<-26&&entryDepth(19*s,24)<-26,'Two stone cross beams')
    assert(entryDepth(19*s,26)>-24,'Upper slot open behind the beams')
    assert(entryDepth(19*s,12)<-27&&entryDepth(19*s,3)>-25,'Glazing recessed below the stone box')
    assert(entryDepth(25.35*s,8.62)>entryDepth(25.72*s,8.62)+.36,'Recessed square vents')
    assert(entryDepth(25.35*s,3)>-25.1,'Ground-floor passage under the stone box')
    // Check both sides of the former slab joint and the angled window head.
    const [start,end]=wingPlan(s).back
    const x=14.43*s,windowZ=start[1]+(end[1]-start[1])*(x-start[0])/(end[0]-start[0])
    for(const z of [-26.7,windowZ,-22.43,-20.34]){
      ray.set(new T.Vector3(x,(deck+1)/METRES,z),new T.Vector3(0,-1,0))
      const landing=ray.intersectObject(building).filter(hit=>Math.abs(hit.point.y*METRES-deck)<.01)
      assert.equal(landing.length,1,`Single entrance landing surface at ${x},${z}`)
    }
    ray.ray.direction.set(0,0,1)
  }
  for(const z of [-23.12,-21.12,-19.12]){
    for(const x of [-4.53,-1.51,1.51,4.53]){
      ray.set(new T.Vector3(x,18/METRES,z),new T.Vector3(0,1,0))
      const ceiling=ray.intersectObject(building)[0].point.y*METRES
      ray.ray.origin.x=x+1.51
      const rib=ray.intersectObject(building)[0].point.y*METRES
      assert(ceiling-rib>.4,'Missing recessed ceiling pocket')
    }
  }
  console.log('PASS library: recessed 4 by 3 ceiling grid and sheltered ground-floor passages')
  console.log('PASS library: paired portal columns, open slots, two lintels, recessed windows and vents')
  console.log('PASS library: open central gallery and recessed entrance bridge')
  console.log('PASS library: recessed tower windows, projecting balconies and glass rails')
  // The two narrow stacks face out across the car park, perpendicular to
  // the independently checked holes in the lake screen.
  function sideDepth(z,y){
    const [u,v]=towerPoint(1,72,z)
    ray.set(new T.Vector3(u,y/METRES,v),new T.Vector3(-Math.cos(towerTurn),0,Math.sin(towerTurn)))
    return ray.intersectObject(building)[0]
  }
  // Look straight into the tower return above and below the curved eave.
  for(const y of [33,38])for(const x of [61.93,62.31]){
    const [u,v]=towerPoint(1,x,5.62)
    ray.set(new T.Vector3(u,y/METRES,v),new T.Vector3(Math.sin(towerTurn),0,Math.cos(towerTurn)))
    const hits=ray.intersectObject(building)
    assert.equal(hits.filter(hit=>Math.abs(hit.distance-1)<.01).length,1,'Single stone face at tower return')
  }
  for(const y of [36.5,32.3,28.1,21]){
    const wall=sideDepth(14.4,y)
    for(const z of [15.82,11.69]){
      const pane=sideDepth(z,y)
      assert.equal(pane.object.material.name,'幕墙')
      assert(pane.distance>wall.distance+.25,'Recessed side light')
    }
  }
  // Sample the centre of three bays along the new bow, below the tower slots.
  for(const t of [.1925,.4675,.7975]){
    const [x,z]=podiumEdge(t),[u,v]=podiumEdge(t+.001)
    const normal=new T.Vector3(v-z,0,x-u).normalize()
    const hit=y=>{
      ray.set(new T.Vector3(x,y/METRES,z).addScaledVector(normal,-5),normal)
      return ray.intersectObject(building)[0]
    }
    const pane=hit(10.2),wall=hit(16.9)
    assert.equal(pane.object.material.name,'幕墙')
    assert(Math.abs(wall.distance-5)<.04&&pane.distance>wall.distance+.21,'Recessed glazing on the podium curve')
    assert(hit(21).distance>pane.distance+4,'Projecting podium')
  }
  function roof(t,offset){
    const [x,z]=sideCurve(t,offset)
    ray.set(new T.Vector3(x,40,z),new T.Vector3(0,-1,0))
    return ray.intersectObject(building)[0].point.y*METRES
  }
  assert(roof(.18,-3.45)>36,'Shelter the last glazed bay')
  for(const t of [.35,.48,.64,.74]){
    assert(roof(t,1)>36&&roof(t,-8.5)>36,'Both sides of the roof aperture')
    for(const offset of [-1,-3.45,-6])assert(Math.abs(roof(t,offset)-30.5)<.01,'Open roof bays behind the curved eave')
  }
  for(const z of [12.3,13.2,14,16.7,19.95,21.3]){
    const [x,v]=towerPoint(1,63.19,z)
    ray.set(new T.Vector3(x,.45/METRES,v),new T.Vector3(0,1,0))
    const overhead=ray.intersectObject(building)[0]
    if(z>podiumEnd+2.4)assert(!overhead,'Open sky at the lake end of the passage')
    else assert(overhead.point.y*METRES>5.5,'Clear promenade beneath the side landing')
  }
  function linkX(y){
    ray.set(new T.Vector3(42,y/METRES,-22),new T.Vector3(-1,0,0))
    return ray.intersectObject(building)[0].point.x
  }
  assert(linkX(3)>28&&linkX(6.2)>29&&linkX(8.45)<19,'Open gallery above ground-floor windows')
  assert(linkX(11.2)>linkX(14)+.08&&linkX(18.8)>linkX(14)+.08,'Bridge window reveals')
  assert(linkX(28.31)>29.6,'Canopy reaches the outside of the gallery')
  for(const x of [23.32,25.44,27.56,29.68]){
    ray.set(new T.Vector3(x,28.4/METRES,-24),new T.Vector3(0,0,1))
    const wall=ray.intersectObject(building).find(hit=>hit.object.material.name==='幕墙')
    ray.set(new T.Vector3(x,26/METRES,wall.point.z-.08),new T.Vector3(0,1,0))
    assert(Math.abs(ray.intersectObject(building)[0].point.y*METRES-27.96)<.01,'Each canopy beam reaches the curtain wall')
  }
  console.log('PASS library: twin window stacks, dark podium, roof apertures and glazed side link')
}

{
  const teaching=scene.getObjectByName('3 教'),spot=visit('三教')
  const across=new T.Vector3(1,0,0).applyQuaternion(teaching.quaternion).negate()
  const [x,z]=lp(...podiumCorner),[sx,sz]=lp(...stairPoint(0))
  const ray=new T.Raycaster(new T.Vector3(x,2,z),across.clone())
  const gap=ray.intersectObject(teaching)[0].distance*METRES
  assert.deepEqual(teaching.position.toArray(),[116,0,-15])
  assert.equal(teaching.rotation.y,Math.PI+.11)
  ray.ray.direction.negate()
  for(const height of [12,50]){
    ray.ray.origin.copy(teaching.localToWorld(new T.Vector3(-24,height,-36.52)))
    const {face,object}=ray.intersectObject(teaching)[0]
    const {color}=object.geometry.attributes
    assert([face.a,face.b,face.c].every(i=>color.getX(i)===1),'Teaching 3 exterior corner has no window shading')
  }
  const wing=scene.getObjectByName('图书馆')
  // The ray meets the recessed wall, about 0.6 m behind the projected eave.
  assert(Math.abs(gap-74.2)<.45&&Math.abs(wing.rotation.y+.16)<.005,'Wall clearance and library angle')
  assert.deepEqual(wing.position.toArray(),[-6.1,0,-9.25])
  assert(Math.abs(wing.scale.x-.85)<.001&&Math.abs(wing.scale.y*METRES-wing.scale.x)<1e-5)
  assert(Math.hypot(x-sx,z-sz)<1.3,'Side stair starts flush with the podium corner')
  assert.deepEqual(spot.walk.slice(0,2),thirdApproach)
  for(const [start,half,end,height] of [
    [[2.775,-40],[2.775,-38.56],[2.775,-32],.72], // Lake entrance to the top of the seating
    [[-26,-20],[-24.56,-20],[-22.5,-20],1.45], // Teaching 2 entrance
    ...[-4.4,8.3].map(x=>[[x,43],[x,41.01],[x,39.5],1.45]), // Teaching 4 stairs
    [[28,.6],[26.43,.6],[22.5,.6],1.45], // Library portico
    [[29,-4.2],[27.17,-4.2],[22.5,-4.2],1.45], // Adjacent ramp
  ]){
    const [a,b,c]=[start,half,end].map(([x,z])=>teaching.localToWorld(new T.Vector3(x,0,z)))
    assert(nav.pose([a.x,a.z,c.x,1.7,c.z],true))
    for(const [target,h] of [[a,0],[b,height/2],[c,height]]){
      walk(target.x,target.z)
      assert(Math.abs(p.y*METRES-1.68-h)<.12,'Teaching 3 floor height at '+at())
    }
  }
  console.log('PASS Teaching 3: lake lobby, Teaching 2 steps, twin Teaching 4 stairs, library portico and ramp')
  const hallWalk=(u,v)=>{
    const point=teaching.localToWorld(new T.Vector3(2.775+u,0,v))
    walk(point.x,point.z)
  }
  const eye=new T.PerspectiveCamera(56,1.6,.066,5600)
  const local=(x,y,z)=>teaching.localToWorld(new T.Vector3(x,y,z))
  const through=new T.Vector3(0,0,-1).applyQuaternion(teaching.quaternion)
  for(const x of [.56,1.31]){
    ray.set(local(x,3.13,39.4),through)
    const sights=ray.intersectObject(teaching).filter(hit=>hit.distance<24)
    assert(sights.length && sights.every(hit=>hit.object.material.transparent),'See the court through the avenue glazing')
    const pane=local(x,0,38.56)
    assert(walkingWorld.blocked(pane.x,pane.z,1.45),'Fixed panes stop pedestrians')
  }
  for(const [door,aisle] of [[-4.85,-4.945],[6.76,10.495]]){
    const start=local(door,0,43),target=local(door,0,22)
    assert(nav.pose([start.x,start.z,target.x,3.13,target.z],true))
    const route=[[door,39.5],[door,33],[door,28.4],[door,21],[door,-3],[aisle,-5],[aisle,-12],[aisle,-31.8],[2.775,-31.8]]
    for(const [u,v] of [...route,...route.toReversed(),[door,43]]){
      hallWalk(u-2.775,v)
      assert(Math.abs(p.y*METRES-1.68-(v>42?0:v>=28.4?1.45:.72))<.12,'Avenue to atrium at '+at())
    }
  }
  console.log('PASS Teaching 3: clear sight through fixed panes, both avenue stairs > court > cafe > atrium and back')
  for(const z of [-34,-19,-18,-11]){
    ray.set(local(3.08,30,z),new T.Vector3(0,-1,0))
    const hit=ray.intersectObject(teaching)[0]
    assert.equal(hit.object.material.transparent,z < -18.37,'Glass covers the front two thirds')
    assert(Math.abs(hit.point.y*METRES-(20.5+2.5*(z+36.3)/26.9))<.25,'Continuous atrium roof slope')
  }
  eye.position.copy(local(2.775,2.4,-33))
  eye.lookAt(local(2.775,7,-17));eye.updateMatrixWorld()
  assert(behindAtrium(eye),'The rear wall hides the lake')
  eye.lookAt(local(2.775,2,-60));eye.updateMatrixWorld()
  assert(!behindAtrium(eye),'Keep the water when looking out of the glass doors')
  for(const [u,z] of [[0,-12.17],[3.8,-13.65],[-4.75,-11.58]]){
    const pt=local(2.775+u,0,z)
    assert(walkingWorld.blocked(pt.x,pt.z,.72)&&!walkingWorld.blocked(pt.x,pt.z,4.76),'Cafe furniture stays on the ground floor')
  }
  visit('三教','inside')
  hallWalk(0,-18)
  assert(Math.abs(p.y*METRES-1.68+3.12)<.02,'Descend into the auditorium')
  ray.set(p.clone().setY(6),new T.Vector3(0,-1,0))
  const floorHit=ray.intersectObjects(scene.children).find(hit=>hit.point.y<.4)
  assert(Math.abs(floorHit.point.y*METRES+3.12)<.02,'No campus ground over the auditorium')
  hallWalk(0,-31.8)
  for(const side of [-1,1]){
    const gallery=side*7.86, stair=side*6.24
    hallWalk(gallery,-31.8);hallWalk(gallery,-10.5);hallWalk(0,-10.5)
    assert(Math.abs(p.y*METRES-2.4)<.02,'Level route to rear partition')
    if(side<0){
      ray.set(local(-5,2.4,-13.2),across)
      assert(ray.intersectObject(teaching)[0].distance>10,'Clear sight line through cafe opening')
      hallWalk(gallery,-10.5);hallWalk(gallery,-13.2);hallWalk(-18,-13.2)
      assert(Math.abs(p.y*METRES-3.13)<.02,'Elevator hall ramp')
      for(const z of [-15.19,-24.84]){
        hallWalk(-18,z);hallWalk(-29,z);hallWalk(-18,z)
      }
      hallWalk(-18,-13.2);hallWalk(gallery,-13.2);hallWalk(gallery,-10.5)
      assert(Math.abs(p.y*METRES-2.4)<.02,'Return to cafe')
    }
    hallWalk(gallery,-10.5);hallWalk(gallery,-29.94)
    for(let i=1;i<=4;i++){
      hallWalk(stair,-29.94);hallWalk(stair,-18.55)
      assert(Math.abs(p.y*METRES-2.4-i*4.04)<.02,'Gallery ascent '+i)
      hallWalk(gallery,-18.55)
      hallWalk(gallery,-13.65);hallWalk(-gallery,-13.65);hallWalk(gallery,-13.65)
      hallWalk(gallery,-29.94)
    }
    for(let i=3;i>=0;i--){
      hallWalk(gallery,-18.55);hallWalk(stair,-18.55);hallWalk(stair,-29.94)
      assert(Math.abs(p.y*METRES-2.4-i*4.04)<.02,'Gallery descent '+i)
      hallWalk(gallery,-29.94)
    }
    hallWalk(gallery,-31.8);hallWalk(0,-31.8)
  }
  hallWalk(0,-40)
  console.log('PASS Teaching 3 atrium: sunken seating, both rear routes, four upper galleries and return to lake')
  assert(Math.hypot(teaching.position.x-spot.pin[0],teaching.position.z-spot.pin[2])<.01)
  for(const route of [shorePath,podiumPath,landingPath,northWalk,promenade.filter(([x])=>x>=-141&&x<=201),
    [sitePoint(34,-59),sitePoint(34,15)]]){
    const [a,b]=route[0],[u,v]=route[1]
    assert(nav.pose([a,b,u,1.7,v],true),'Clear start at '+route[0])
    for(const point of route.slice(1))walk(...point)
  }
  assert(wet(-138,69)&&!wet(-138,53)&&wet(80,45)&&!wet(80,68),'Lake narrows towards both bridges')
  assert(!wet(74,38)&&wet(74,33)&&wet(74,45),'Grove separated from the bank')
  console.log('PASS library site: parking, two shores and side approaches, wall clearance',gap.toFixed(1),'m')
}

for(const name of ['七号食堂','南区网球场']){
  const s=visit(name)
  walk(...s.inside.slice(0,2))
  assert(s.indoor(p.x,p.z),name+' entrance')
  walk(...s.walk.slice(0,2))
}
visit('南端湖桥')
walk(326,39)
walk(328.9,59.7)
walk(334,93)
assert(wet(328.9,59.7)&&world.height(328.9,59.7)>0)
assert(nav.pose([257.8,313.1,269.5,1.6,324.7],true))
for(const p of [...southFootbridge.slice(1),...southFootbridge.slice(0,-1).reverse()])walk(...p)
console.log('PASS south: dining atrium, tennis canopy and southern lake crossing')
const museum=visit('校史博物馆')
const tour=site=>(x,z)=>walk(...site.point(x,z))
const galleryWalk=tour(museumSite),classWalk=tour(classroomSite),bridgeWalk=tour(bridgeSite)
galleryWalk(97,-117)
assert(museum.indoor(p.x,p.z))
galleryWalk(97,-121)
galleryWalk(97,-91)
console.log('PASS gallery: 4th teaching building > truss exhibit > plaza')
{
  const fourth=scene.getObjectByName('4 教')
  assert.deepEqual(fourth.position.toArray(),[99,0,-128])
  assert.equal(fourth.rotation.y,.14)
  const point=(x,y,z)=>fourth.localToWorld(new T.Vector3(x,y,z))
  const ray=new T.Raycaster(point(-10.25,1.68,46),new T.Vector3(0,0,-1).applyQuaternion(fourth.quaternion),0,6)
  for(const [x,solid] of [[-12.45,true],[-10.25,false],[-8.05,true],[0,false]]){
    const p=point(x,0,42.96+x*.022)
    assert.equal(world.blocked(p.x,p.z),solid,'Fourth building pier collision at '+x)
    for(const y of [1.68,17,19.7]){
      ray.ray.origin.copy(point(x,y,46))
      assert.equal(ray.intersectObject(fourth).length>0,solid||y>19,'Fourth building pier or lintel at '+x+','+y)
    }
  }
  ray.ray.set(point(0,30,12),new T.Vector3(0,-1,0))
  ray.far=Infinity
  const roof=30-ray.intersectObject(fourth)[0].distance*METRES
  assert(roof>9&&roof<11,'Museum roof should sit below the colonnade')
  console.log('PASS Teaching 4: registered pose, open colonnade, piers and low museum roof')
}
const teaching=visit('二教')
assert(world.blocked(200.18,-78.22),'Missing Sun Yat-sen pedestal')
classWalk(207.8,-69)
classWalk(207.8,-65)
classWalk(210,-64)
classWalk(210,-41)
assert(teaching.indoor(p.x,p.z))
bump(0,1,'classroom wall')
classWalk(210,-47)
bump(1,0,'classroom desks')
classWalk(210,-56)
assert(!teaching.indoor(p.x,p.z))
for(const x of [200.9,219.1]) {
  classWalk(x,-56)
  classWalk(x,-24)
  classWalk(x,-56)
  classWalk(210,-56)
}
classWalk(210,-64)
classWalk(212.5,-65)
classWalk(212.5,-69)
classWalk(212.5,-81.6)
classWalk(210,-82)
console.log('PASS teaching building: classroom, wall, desks and both courtyard routes')

for (const x of [250,259,268]) {
  visit('虹桥')
  bridgeWalk(x,72)
  bridgeWalk(x,44)
  assert(wet(p.x,p.z) && world.height(p.x,p.z)>0,'No bridge deck at '+at())
  bump(1,0,'bridge railing')
  bridgeWalk(x,44)
  bridgeWalk(x,19)
  bridgeWalk(x,72)
}
visit('虹桥')
bridgeWalk(243,72)
bridgeWalk(243,57)
bump(0,-1,'water')
console.log('PASS water: all three bridge lanes in both directions, railings and unbridged shore')

for(const z of [-113,-113-8.36/METRES,-113+8.36/METRES]) {
  visit('南门')
  tour(gateSite)(527,z)
  tour(gateSite)(503,z)
  tour(gateSite)(527,z)
}
visit('南门')
walk(447,-100)
walk(447,-113)
walk(447,-100)
walk(384,-96)
walk(348,-94)
walk(346,-85)
walk(334,-85)
walk(325,-91)
walk(302,-88.1)
// Cross the planted row at the gap beside the last bench, then use the through walk.
walk(...avenuePoint(301.5,1.5))
walk(...avenuePoint(301.5,-7.2))
walk(...avenuePoint(264.65,-7.2))
walk(264.6,-83.3)
walk(224,-79.35)
walk(210,-79)
walk(210,-82.45)
walk(204,-81.6)
walk(195,-80.7)
walk(173,-79.1)
walk(168,-78.6)
walk(165.5,-73.4)
walk(99.38,-66.7)
walk(99.38,-75)
walk(66,-68.1)
walk(32,-64.9)
walk(0,-58)
walk(-217,-38)
visit('体育场')
walk(-30,239)
console.log('PASS outdoors: three south gate arches, railway garden, monument bypass, central avenue, stadium')

// The video follows the opposite side of the monument from the main route
// above, then the narrow aisle past the teaching entrances to the forecourt.
for(const [name,x,z] of [['东风',467.7,-122.29],['韶山',448.05,-125.13],['建设',408.64,-117],
  ['站房',423.94,-129.46],['竢实扬华墙',340.44,-94.87],['林同炎纪念像',60.55,-62.13],['蓝色剪影',35.78,-59.54]]){
  assert(world.blocked(x,z),'Missing landmark at '+name)
}
const southWalk=[[495,-103],[467,-103.2],[442,-102.2],[413,-100.6],[386,-98.7],
  [372,-100.7],[350,-101.4],[341,-101.5],[333,-100.4],[316,-98.4],[292,-96],
  [268,-93.5],[247,-91.35],[215,-87.96],[194,-85.7],[166,-82.75],[142,-80.4],
  [110,-77],[80,-73.8],[69,-72.5],[61,-67.87],[48,-66.35],[35,-64.86],[29,-64.2],[13,-60]]
visit('南门')
tour(gateSite)(508,-113)
for(const point of southWalk)walk(...point)
walkLibrary(lane,-55)
for(const point of southWalk.slice().reverse())walk(...point)
tour(gateSite)(526,-113)
console.log('PASS south gate > east aisle of monument > teaching courts > library and return')
// Follow the handheld video, switching aisles at the three cross paths.
visit('馆前广场')
assert(nav.pose([30,-64.8,37,1.3,-65.4],true))
for(const [x,z] of [[36,-65.12],[48,-66.35],[61,-67.87]])walk(x,z)
for(const [x,d] of [[73.18,-2.61],[73.18,7.28],[106.35,7.28],[106.35,-2.61],[116,-2.61],[116,7.28],[186,7.28]])walk(...avenuePoint(x,d))
console.log('PASS video walk: library > Teaching 3 > museum > Teaching 3 > Teaching 2 approach')
const redWalk=[29.9,66,106,144,175,201,229,256,288.6].map(x=>avenuePoint(x,7.95))
assert(nav.pose([...redWalk[0],redWalk[1][0],1.68,redWalk[1][1]],true))
for(const point of [...redWalk,avenuePoint(288.6,21),[290,-67.75],...redWalk.toReversed()])walk(...point)
console.log('PASS uninterrupted walk: library > Teaching 3 > Teaching 2 > Teaching 1 portico and back')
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
  walkLibrary(lane*side,-55)
  walkLibrary(lane*side,-18)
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
const dormWalk=tour(dormSite)
dormWalk(245,180);dormWalk(249.55,180)
assert(dorm.indoor(p.x,p.z))
dormWalk(245,180);dormWalk(245,162.8)
const dining=visit('三食堂')
tour(diningSite)(186,289.7)
assert(dining.indoor(p.x,p.z))
tour(diningSite)(186,262)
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
assert(Math.abs((4*trackStraight+2*Math.PI*trackKerb)*localUnits('南区体育场')*METRES+2*Math.PI*.3-400)<.01)
assert(wet(-96,-188)&&!wet(-314,16)&&wet(-306,39),'Inlet or island mask')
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
visit('校史博物馆','inside')
const treeCount=()=>spring.group.children.reduce((n,m)=>n+(m.userData.nearBlossom===undefined?0:m.count),0)
spring.update(5,camera)
const total=treeCount()
spring.update(5,camera,()=>false)
assert(treeCount()<total)
spring.update(5,camera)
assert.equal(treeCount(),total,'Restore off-screen trees for the next shadow or reflection pass')
for(const sign of [-1,1]){
  for(let v=-48;v< -27;v+=.075){
    const [x,z]=lp(21.72*sign,v)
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
assert(nav.pose(dormSite.pose([245,165.85,245,1.64,180]),true))
assert(nav.pose(dormSite.pose([249.71,180,253.2,1.4,180]),true))
for(const item of room.items){
  assert(nav.pose(item.view,true),'Unusable '+item.id)
  room.update(.016,camera)
  assert.equal(room.set(item.id,!item.initial),true)
  for(let n=0;n<72;n++)room.update(1/60,camera)
  assert.equal(item.state,!item.initial)
  assert(item.anchor.every(Number.isFinite))
  if(item.id==='door')assert(world.blocked(...dormSite.point(245.84,180)))
  room.set(item.id,item.initial,true)
}
assert(nav.pose(board.view,true))
assert(!world.blocked(...dormSite.point(245.84,180)))
assert(nav.pose(dormSite.pose([245.84,180,247,1.68,180]),true))
room.update(.016,camera)
assert(!room.set('door',false),'Door shut on visitor')
console.log('PASS flower walks, petal animation, room views, 5 interactions, 108 sign, door safety')
