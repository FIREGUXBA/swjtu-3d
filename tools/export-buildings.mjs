// Node 24+. Rebuild the same campus as the viewer and export the architecture
// in metres with Y up. The web app's movement and collision state stay in JS.
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import { mkdir, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCanvas, GlobalFonts, ImageData, loadImage, Path2D } from '@napi-rs/canvas'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {METRES,localUnits} from '../src/scale.js'
import {floorHeight} from '../src/library/layout.js'
import { batch, makeWorld } from '../src/kit.js'
import {observationDeck} from '../src/library/site.js'
import {diningSite,dormSite,gateSite,trainSite,bridgeSite,engineLabels} from '../src/survey.js'
import {teachingSites,classroomPlan,museumPlan} from '../src/teaching/sites.js'

// Resolve Vite image imports on Node.js.
registerHooks({
  load(url,context,next) {
    if (!/\.(jpg|webp|png)$/i.test(url)) return next(url,context)
    return { format:'module',source:'export default import.meta.url',shortCircuit:true }
  },
})
const {campus} = await import('../src/campus.js')
const {campusBuildings,estates:northEstates} = await import('../src/north-buildings.js')
const {housingLabels} = await import('../src/housing.js')
const {diningLocations} = await import('../src/dining.js')
const {eastLabels} = await import('../src/east.js')
const {hongzheSite} = await import('../src/south.js')
if (process.env.SWJTU_FONT) {
  assert(GlobalFonts.registerFromPath(process.env.SWJTU_FONT, 'KaiTi'), 'Cannot read SWJTU_FONT')
}
assert(GlobalFonts.families.some(f=>/Kaiti|YaHei|SimSun|Noto.*CJK|PingFang/i.test(f.family)),
  'Install a Chinese font or set SWJTU_FONT to the path of a CJK font file.')

// Supply real 2D drawing and image encoding for all procedural maps and signs.
globalThis.ImageData = ImageData
globalThis.Path2D = Path2D
globalThis.HTMLCanvasElement = createCanvas(1,1).constructor
globalThis.document = {
  createElement(tag) {
    assert.equal(tag,'canvas')
    const c=createCanvas(1,1)
    // Skia exposes data() as a method. The exporter treats any .data value
    // as raw RGBA bytes, bypassing its normal canvas draw and Y flip.
    Object.defineProperty(c,'data',{value:undefined})
    return c
  },
}
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result=await blob.arrayBuffer()
    this.onloadend()
  }
}

const architecture = new T.Scene()
architecture.name='西南交通大学 · 犀浦校区'
const source=makeWorld(architecture)
const skip=new Set(['道路与绿化','远景','体育区步道','校园边界','南门片区地面'])
const lakeBridges=[
  ['湖桥（北）',-149,71],['湖桥（南）',177,51],
  ['湖桥（七号食堂侧）',328.9,59.7],['湖桥（生活区南侧）',273,320]
]
// Store the kit's original unit scale before giving duplicate areas different
// display names (the two court sets, the stadium and the bridges).
const sourceScale=new WeakMap()
const courtGroups=new Map()
const pendingDetails=[]
const estates=new Map(northEstates)
const housingAnchors=new Map(housingLabels.map(([name,x,z])=>[name,[x,z]]))
const diningAnchors=new Map(Object.entries(diningLocations).map(([name,{x,z}])=>[
  name,name==='第三食堂'?diningSite.point(x,z):[x,z]
]))
const districts=/^天佑斋[南北]区|^东区|^综合楼|^东大门/
const housingDistrict=/^天佑斋[南北]区$/
const isCourt=name=>name==='篮球场'||name==='网球场'
const isGround=o=>o.userData.ground || o.material?.userData?.ground

function keep(name,o) {
  const {y,z}=o.position
  if(isGround(o)) return false
  // Use the source builder's ownership tags, including the thresholds and
  // low slabs that geometrical height filters would otherwise remove.
  if (o.userData.housing) return true
  if (name.startsWith('东区')) return !!o.userData.east
  // District models also generate flat streets, paint stripes and paving.
  if (districts.test(name) && y<.03) return false
  if (name.startsWith('东大门') && z>-230) return false
  if (name==='天佑斋北区' && z>120 && z<150 && y<.24 && o.position.x>-210) return false
  return true
}

// Each north building is emitted in order, starting with its textured body.
// Keep attached wings, roof details and thresholds with that body.
function northBodies(parts,sites) {
  const isFacade=o=>o.material.map && o.geometry.type==='BoxGeometry' && !isGround(o)
  const starts=sites.map(([x,z,w,d])=>parts.findIndex(o=>isFacade(o) && o.position.x===x && o.position.z===z &&
    Math.abs(o.scale.x-w)<1e-7 && Math.abs(o.scale.z-d)<1e-7))
  assert(starts.every((index,i)=>index>=0 && (i===0 || index>starts[i-1])),
    'North district facade order or footprint changed')
  assert.equal(parts.slice(starts[0]).filter(isFacade).length,sites.length,'Unassigned northern facade')
  return starts
}

function courtPartition(parts) {
  const paint=parts.filter(o=>o.geometry.type==='PlaneGeometry' && o.material.map)
  assert(paint.length>0,'No playable court surfaces')
  const starts=paint.map(quad=>{
    const index=parts.indexOf(quad)-1,slab=parts[index]
    assert(slab?.geometry.type==='BoxGeometry' && slab.position.x===quad.position.x &&
      slab.position.z===quad.position.z,'Court slab and marking are out of order')
    return index
  })
  assert.equal(starts[0],0,'Unexpected parts before the first court')
  const partsToCourt=new Map(),anchors=new Map()
  for(const [i,start] of starts.entries()) {
    const label='场地 '+String(i+1).padStart(2,'0')
    const {x,z}=paint[i].position
    anchors.set(label,[x,z])
    for(const part of parts.slice(start,starts[i+1])) partsToCourt.set(part,label)
  }
  return {key:o=>partsToCourt.get(o),anchors}
}

// Selectable components for districts with explicit ownership and landmarks
// whose interiors remain in the original model-local coordinate frame.
function partition(name) {
  if (name.startsWith('东区')) return o=>o.userData.east
  if (/^天佑斋[南北]区$/.test(name)) return o=>o.userData.housing||'庭院与车棚'
  if (name==='机车博物园') return o=>{
    if(o.userData.track) return '轨道'
    const {z}=o.position
    return z>2.3 ? '建设 B 型 8328' : z< -3 ? '韶山 1 型 0818' : '东风 4 型 7019'
  }
  if (name==='图书馆') return o=>{
    const {x,y,z}=o.position
    if (z< -27.2 && y<floorHeight+1.6 && Math.abs(x)<12.6) return '入口大台阶'
    if (Math.abs(x)<=13.5 && z>2.4 && y<floorHeight+1.2) return '临湖露台'
    if (Math.abs(x)<13.4 && y>floorHeight+.01 && y<floorHeight+4 && z<0 && z> -21) return '阅览厅'
    if (Math.abs(x)>14) return x<0 ? '左翼' : '右翼'
    return '主体结构'
  }
  if (name==='2 教') return o=>{
    const {x,y,z}=o.position
    const [u,v]=classroomPlan.local(x,z)
    const interior=Math.abs(u)<8.1 && y<4.6 && v>21 && v<35 && o.scale.x<17 && o.scale.z<13
    return interior ? '2101 教室' : '教学楼与内院'
  }
  if (name==='4 教') return o=>{
    const {x,y,z}=o.position
    const [u,v]=museumPlan.local(x,z)
    return Math.abs(u)<=18.1 && y<7.7 && v>=15 && v<=46.3 ?
      '校史博物馆' : '教学楼与内院'
  }
  if (name==='七号食堂') return o=>{
    const {x,y,z}=o.position
    if(y>5.5) return '天幕与楼上'
    if(Math.abs(x)>17.5 || Math.abs(z)>14.9) return '两翼与门廊'
    return '中庭餐区'
  }
  if (name==='天佑斋6栋') return o=>{
    const {x,y,z}=o.position
    if(y>4) return '上部与屋顶'
    if(z< -9.6) return '门厅与车棚'
    if(x>.56 && Math.abs(z)<1.39) return x>4.25 ? '阳台' : '108 我的宿舍'
    return '一层走廊与外墙'
  }
  if (name==='第三食堂') return o=>{
    const {x,y,z}=o.position
    if(Math.abs(x)>10.55 || y>4.5) return '两翼与楼上'
    if(z< -8.4) return '风华苑门厅'
    return z>5.55 ? '供餐窗口' : '就餐区'
  }
  if(name==='综合楼') return o=>{
    const {x,y,z}=o.position
    if(y>23) return '办公塔楼'
    if(z> -132.3 || x> -26.2) return '门厅与雨棚'
    return '低层办公楼与内院'
  }
  return ()=>''
}

function finishGroup(group) {
  // Bake local detail once per material, preserving the web mesh's vertex
  // colors, UV sets, rotations and creased normals.
  batch(group)
  group.children.forEach((o,i)=>{
    o.name=group.name+' · '+(o.material.map?'贴图':'构件')+' '+(i+1)
  })
}

// Interior shadow cards and signs are generated last in world coordinates.
// Attach them to the matching model so moving a building keeps its details.
function localDetails(root,hostName,component,select) {
  const host=architecture.getObjectByName(hostName)
  assert(host,'Missing parent model '+hostName)
  const group=new T.Group()
  group.name=hostName+' · '+component
  host.add(group)
  // Match the world transforms that the viewer's kit assigns before placing
  // these pieces under a host whose pivot and scale may have changed.
  root.updateMatrixWorld(true)
  const toMetres=new T.Matrix4().makeScale(METRES,1,METRES)
  for(const part of root.children.filter(o=>!isGround(o)&&select(o))) {
    toMetres.clone().multiply(part.matrixWorld).decompose(part.position,part.quaternion,part.scale)
    part.removeFromParent()
    group.attach(part)
  }
  assert(group.children.length>0,'No parts for '+group.name)
  finishGroup(group)
}

// Promote the dormitory and canteens out of the residential superblocks.
// Their low floor slabs must be retained before roads are filtered out.
function districtBuildings(root) {
  function detach(name,x,z,select,yaw=0) {
    const g=new T.Group()
    g.name=name
    g.position.set(x,0,z)
    g.rotation.y=yaw
    g.updateMatrix()
    const inverse=g.matrix.clone().invert()
    for(const piece of root.children.filter(p=>select(p))) {
      piece.applyMatrix4(inverse)
      g.add(piece)
    }
    assert(g.children.length>0,'Missing '+name)
    root.updateMatrix()
    g.applyMatrix4(root.matrix)
    groupBuilding(g)
  }
  if(root.name==='湖岸栈道与西门') {
    const piers=root.children.filter(o=>o.geometry.type==='BoxGeometry' && o.position.z>300 &&
      o.scale.x===5.86 && o.scale.y===2.92 && o.scale.z===3.08)
    assert.equal(piers.length,2,'Missing west gate piers')
    const [a,b]=piers.map(o=>o.position),x=(a.x+b.x)/2,z=(a.z+b.z)/2
    detach('西门',x,z,o=>Math.abs(o.position.x-x)<24 && (Math.abs(o.position.z-z)<5||Math.abs(o.position.z-280.7)<2) && o.position.y>.03)
    const [cx,cz]=observationDeck
    detach('临湖观景台',cx,cz,o=>Math.abs(o.position.x-cx)<9 && Math.abs(o.position.z-cz)<3 && o.position.y>.022)
    return
  }
  if(root.name==='北门、六食堂与校医院') {
    const parts=[...root.children]
    const starts=northBodies(parts,campusBuildings)
    // Northern roads and landscaping are outside these architectural runs.
    const landmarks=parts.slice(0,starts[0])
    const gateStart=landmarks.findIndex(o=>o.position.x===-326 && o.position.z===-32 && o.scale.x===19.8)
    const gateAndDining=landmarks.slice(gateStart)
    assert(gateStart>=0,'Missing north gate threshold')
    detach('北门',-326,-32,o=>gateAndDining.includes(o) && Math.hypot(o.position.x+326,o.position.z+32)<16)
    detach('第六食堂',-157.5,-79,o=>gateAndDining.includes(o) && Math.hypot(o.position.x+157.5,o.position.z+79)<27)
    for(const [i,[x,z,,,yaw,,label]] of campusBuildings.entries()) {
      const items=new Set(parts.slice(starts[i],starts[i+1]).filter(o=>o.material.color.getHex()!==0x647d43))
      detach(label,x,z,o=>items.has(o),yaw)
    }
    return
  }
  if(root.name==='天佑斋南区') {
    detach('天佑斋6栋',...dormSite.point(245,180),o=>o.userData.housing==='天佑斋6栋',dormSite.yaw)
  }
  for(const [name,[x,z]] of diningAnchors) {
    if((x<0)!==(root.name==='天佑斋北区')) continue
    detach(name,x,z,o=>o.userData.housing===name,name==='第三食堂'?diningSite.yaw:0)
  }
}

function groupBuilding(root) {
  const name=root.name
  if(skip.has(name)||root.userData.ground) return
  sourceScale.set(root,localUnits(name))
  if(name==='北门、六食堂与校医院'||name==='湖岸栈道与西门') {
    districtBuildings(root)
    return
  }
  if(housingDistrict.test(name)) districtBuildings(root)
  if(name==='室内光影') {
    pendingDetails.push([root,'图书馆','室内地面',p=>p.position.x<100],
      [root,'2号教学楼 · 2101 教室','室内地面',p=>p.position.x>100])
    return
  }
  if(name==='步行设施') {
    pendingDetails.push([root,'南门','入口指示',p=>{
      const {x,y,z}=p.position
      const [u,v]=gateSite.local(x,z)
      return y>0 && ((x>495 && Math.abs(z+113)<11) || (u>495 && Math.abs(v+113)<11))
    }])
    for(const [x,z,,id] of engineLabels) {
      const [u,v]=trainSite.point(x,z)
      pendingDetails.push([root,'机车博物园 · '+id,'说明牌',p=>
        Math.hypot(p.position.x-x,p.position.z-z)<.25 || Math.hypot(p.position.x-u,p.position.z-v)<.25])
    }
    return
  }
  const parts=root.children.filter(o=>keep(name,o))
  if(!parts.length)return
  let key=partition(name),anchors=housingDistrict.test(name)?housingAnchors:new Map()
  if(isCourt(name)) {
    ;({key,anchors}=courtPartition(root.children))
  }
  if(estates.has(name)) {
    const sites=estates.get(name),original=root.children
    const starts=northBodies(original,sites),ownership=new Map()
    assert.equal(starts[0],0,'Unexpected parts before the first building in '+name)
    for(const [i,[x,z]] of sites.entries()) {
      const label='楼体 '+String(i+1).padStart(2,'0')
      anchors.set(label,[x,z])
      for(const piece of original.slice(starts[i],starts[i+1])) ownership.set(piece,label)
    }
    key=piece=>ownership.get(piece)
  }
  const buckets=new Map()
  for(const piece of parts) {
    const id=key(piece)
    if(!buckets.has(id)) buckets.set(id,[])
    buckets.get(id).push(piece)
  }
  root.clear()
  if(name==='东大门与林荫大道') root.name='东大门'
  if(name==='南区体育场') root.name='主体育场'
  if(/^\d+ 教$/.test(name)) root.name=name.replace(' 教','号教学楼')
  if(name==='湖桥'){
    const {x,z}=root.position
    const distance=([,u,v])=>Math.hypot(x-u,z-v)
    const nearest=lakeBridges.reduce((a,b)=>distance(a)<=distance(b)?a:b)
    assert(distance(nearest)<70,'Unlabelled lake crossing at '+x+','+z)
    root.name=nearest[0]
  }
  if(isCourt(name)) {
    root.name=(root.position.x>350?'南区运动场旁':name==='网球场'?'西门':'主体育场旁')+name
    assert(!courtGroups.has(root.name),'Duplicate court complex '+root.name)
    courtGroups.set(root.name,anchors.size)
  }
  architecture.add(root)
  for(const [id,items] of buckets) {
    const group=id ? new T.Group() : root
    if(id) {
      group.name=housingDistrict.test(name)&&items[0].userData.housing?id:root.name+' · '+id
      root.add(group)
      if(anchors.has(id)) {
        const [x,z]=anchors.get(id)
        group.position.set(x,0,z)
      }else{
        const bounds=new T.Box3()
        for(const part of items) bounds.expandByObject(part)
        bounds.getCenter(group.position)
      }
      group.position.y=0
      for(const part of items) part.position.sub(group.position)
    }
    group.add(...items)
    finishGroup(group)
  }
}

// Intercept the normal finalisation point before the viewer merges each
// neighbourhood. Forest meshes are sent to a discarded scene, not the GLB.
const world={
  ...source,
  kit(...args) {
    const k=source.kit(...args)
    k.finish=()=>groupBuilding(k.group)
    return k
  },
}
campus(new T.Scene(),world,{trees:new T.Texture(),pave:new T.Texture(),road:new T.Texture(),soil:new T.Texture()})
// Convert root offsets and local architectural footprints to physical metres.
for(const area of architecture.children){
  const scale=METRES * sourceScale.get(area)
  assert(scale>0 && Number.isFinite(scale),'Invalid unit scale for '+area.name)
  area.position.x*=METRES;area.position.z*=METRES
  area.scale.set(scale,1,scale).multiplyScalar(area.userData.modelScale??1);area.updateMatrix()
}
// The south builders give separately placed wings the same complex name.
// Retain each wing's actual pivot under a single selectable complex.
const complexes=new Map()
for(const area of architecture.children) {
  const sameName=complexes.get(area.name)??[]
  sameName.push(area)
  complexes.set(area.name,sameName)
}
const southComplexes=new Set(['网球场东侧楼','南区场馆东侧附属楼','网球场东南侧联排建筑',
  '知行路南段建筑','1、4号开关站','场馆南侧附属建筑'])
for(const [name,wings] of complexes) {
  if(wings.length===1)continue
  assert(southComplexes.has(name),'Duplicate architectural root '+name)
  const complex=new T.Group()
  complex.name=name
  const bounds=new T.Box3()
  for(const wing of wings)bounds.expandByObject(wing)
  bounds.getCenter(complex.position)
  complex.position.y=0
  architecture.add(complex)
  for(const [i,wing] of wings.entries()) {
    wing.name=name+' · 楼体 '+String(i+1).padStart(2,'0')
    for(const mesh of wing.children)mesh.name=mesh.name.replace(name,wing.name)
    complex.attach(wing)
  }
}
for(const args of pendingDetails)localDetails(...args)
// Snapshot the default furniture pose. Keep interactive behaviours, hit
// volumes, illumination and personal data out of the portable building file.
const {addRoom}=await import('../src/room.js')
const {photoBoard}=await import('../src/postcard.js')
const room=addRoom(new T.Scene(),world)
photoBoard(room)
room.group.updateMatrixWorld(true)
const suite=architecture.getObjectByName('天佑斋6栋 · 108 我的宿舍')
assert(suite,'Missing dorm interior for furniture')
const furniture=new T.Group()
furniture.name='108 · 交互陈设初始状态'
suite.add(furniture)
const meshList=[]
room.group.traverseVisible(part=>{
  if(part.isMesh&&part.material.visible&&!part.material.transparent&&part.material.blending!==T.AdditiveBlending)meshList.push(part)
  else if(part.isMesh&&part.material.transparent&&part.material.map&&part.material.opacity>0&&part.material.blending===T.NormalBlending)meshList.push(part)
})
for(const part of meshList){
  // Room matrices are in world plan units. GLB root coordinates are metres.
  part.matrixWorld.premultiply(new T.Matrix4().makeScale(METRES,METRES,METRES))
  const model=new T.Mesh(part.geometry,part.material)
  part.matrixWorld.decompose(model.position,model.quaternion,model.scale)
  furniture.attach(model)
}
assert(meshList.length>8)
finishGroup(furniture)
const areaNames=architecture.children.map(o=>o.name)
assert.equal(new Set(areaNames).size,areaNames.length,'Duplicate root names: '+areaNames.filter((n,i)=>areaNames.indexOf(n)!==i))
const southCourts=['北侧风雨棚','南侧风雨棚','北侧露天场','西侧露天场','西南露天场','东南露天场','西训练场','东训练场']
for(const name of ['综合楼','图书馆','主体育场','南区运动场','机车博物园','北门','西门','南门','东大门','第六食堂','校医院',
  ...diningAnchors.keys(),...estates.keys(),...southComplexes,...southCourts.map(name=>'南区网球场·'+name)])
  assert(areaNames.includes(name),'Missing model '+name)
for(const [name,count] of [['主体育场旁篮球场',10],['西门网球场',7],['南区运动场旁篮球场',12],['南区运动场旁网球场',6]]) {
  const area=architecture.getObjectByName(name)
  assert(courtGroups.get(name)===count && area?.children.length===count,'Missing individual courts in '+name)
  assert(Math.abs(area.scale.x-1)<1e-7,'Uncalibrated '+area.name)
  assert(area.children.every(court=>court.isGroup && court.children.length>1),'Incomplete court in '+name)
}
for(const [name,sites] of estates) {
  assert.equal(architecture.getObjectByName(name).children.length,sites.length,'Missing individual buildings in '+name)
}
for(const name of southComplexes) {
  assert(architecture.getObjectByName(name)?.children.every(wing=>wing.isGroup && wing.children.length),
    'Missing south district wings for '+name)
}
for(const name of ['天佑斋6栋 · 108 我的宿舍','第三食堂 · 就餐区','图书馆 · 阅览厅','2号教学楼 · 2101 教室','4号教学楼 · 校史博物馆','七号食堂 · 中庭餐区']){
  assert(architecture.getObjectByName(name)?.children.length,'Missing interior '+name)
}
for(const name of [...housingLabels.map(a=>a[0]),...Array.from({length:7},(_,i)=>(i+1)+'号生活用房'),
  '北区游泳场','游泳场附馆','鸿哲斋1号楼','体育馆配楼','虹桥',...lakeBridges.map(([name])=>name),
  ...campusBuildings.map(row=>row[6])]){
  assert(architecture.getObjectByName(name)?.children.length,'Missing independent model '+name)
}
for(const [name] of eastLabels){
  if(name==='郫都先进制造科创园')continue
  const matches=architecture.children.filter(o=>o.name.startsWith('东区'))
    .flatMap(o=>o.children).filter(o=>o.name.endsWith(' · '+name))
  assert.equal(matches.length,1,'Missing or duplicate eastern building '+name)
}
assert.equal(architecture.children.filter(o=>o.name.startsWith('东区')).flatMap(o=>o.children)
  .filter(o=>o.name.includes('郫都先进制造科创园 · 楼体')).length,24,'Missing park buildings')
for(const name of skip) assert(!areaNames.includes(name),'Unexpected landscape '+name)
architecture.updateMatrixWorld(true)
function assertPosition(name,x,z) {
  const part=architecture.getObjectByName(name)
  assert(part,'Missing position for '+name)
  const position=part.getWorldPosition(new T.Vector3())
  assert(Math.hypot(position.x-x*METRES,position.z-z*METRES)<1e-6,'Incorrect plan position for '+name)
}
for(const [i,[x,z,yaw]] of teachingSites.entries()) {
  const name=i+'号教学楼'
  assertPosition(name,x,z)
  assert(Math.abs(architecture.getObjectByName(name).rotation.y-yaw)<1e-6,'Incorrect rotation for '+name)
}
for(const [name,x,z] of housingLabels) {
  if(name!=='天佑斋6栋')assertPosition(name,x,z)
}
for(const [name,[x,z]] of diningAnchors)assertPosition(name,x,z)
assertPosition('天佑斋6栋',...dormSite.point(245,180))
assertPosition('鸿哲斋1号楼',...hongzheSite)
assertPosition('虹桥',...bridgeSite.point(259,44))
const textureSet=new Set()
const convertedMaterials=new Map()
architecture.traverse(o=>{
  if(!o.isMesh) return
  assert(!isGround(o),'Unexpected landscape in '+o.name)
  // Retain classroom glow and the opacity of the glass roofs when translating
  // Lambert/Phong materials to glTF's metallic/roughness shading model.
  if(o.material.isMeshLambertMaterial||o.material.isMeshPhongMaterial) {
    const src=o.material
    if(!convertedMaterials.has(src)) convertedMaterials.set(src,new T.MeshStandardMaterial({
      color:src.color,map:src.map,metalness:0,
      roughness:src.isMeshPhongMaterial?Math.pow(2/(src.shininess+2),.25):1,
      emissive:src.emissive,emissiveMap:src.emissiveMap,emissiveIntensity:src.emissiveIntensity,
      opacity:src.opacity,transparent:src.transparent,side:src.side,alphaTest:src.alphaTest,
      vertexColors:src.vertexColors,depthWrite:src.depthWrite,
    }))
    o.material=convertedMaterials.get(src)
  }
  const {normal}=o.geometry.attributes
  // A few folded canopy tips are mathematically degenerate.
  for(let i=0;i<normal.count;i++) {
    if(!normal.getX(i) && !normal.getY(i) && !normal.getZ(i)) normal.setXYZ(i,0,1,0)
  }
  const {map,aoMap}=o.material
  if(aoMap){
    assert(aoMap.image?.width>0 && aoMap.image.height>0,'Unresolved occlusion map on '+o.name)
    textureSet.add(aoMap)
  }
  if(!map || textureSet.has(map)) return
  assert(map.image?.width>0 && map.image.height>0,'Unresolved texture on '+o.name)
  textureSet.add(map)
  // The mineral-grain generator stores linear grayscale. glTF base-color
  // image files represent sRGB, so encode its RGB channels before writing.
  if(map.isDataTexture && map.colorSpace===T.NoColorSpace) {
    const data=map.image.data
    for(let i=0;i<data.length;i+=4) {
      const f=data[i]/255
      const v=Math.round(255*(f<.0031308?12.92*f:1.055*f**(1/2.4)-.055))
      data[i]=data[i+1]=data[i+2]=v
    }
    map.colorSpace=T.SRGBColorSpace
  }
})

const glb=await new GLTFExporter().parseAsync(architecture,{binary:true,trs:true})
const header=new DataView(glb)
assert.equal(header.getUint32(0,true),0x46546c67)
assert.equal(header.getUint32(4,true),2)
assert.equal(header.getUint32(8,true),glb.byteLength)
const manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(glb,20,header.getUint32(12,true))))
assert(manifest.images.length===textureSet.size && manifest.images.every(i=>i.bufferView!==undefined && !i.uri))
assert(manifest.buffers.length===1 && !manifest.buffers[0].uri)
assert(manifest.meshes.every(m=>m.primitives.every(p=>p.attributes.TEXCOORD_0!==undefined)))

// Parse the binary and decode every embedded PNG before making the file
// available. This also catches empty textures and broken object offsets.
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>{
  const img=await loadImage(Buffer.from(await blob.arrayBuffer()))
  const c=createCanvas(64,32).getContext('2d')
  c.drawImage(img,0,0,64,32)
  const rgba=c.getImageData(0,0,64,32).data
  assert(rgba.some((v,i)=>v!==rgba[i%4]),'An embedded texture is blank')
  return img
}
const imported=await new GLTFLoader().parseAsync(glb,'')
function stats(scene) {
  let meshes=0, triangles=0, vertices=0, textured=0
  scene.traverse(o=>{
    if(!o.isMesh) return
    meshes++
    const {attributes,index}=o.geometry
    const n=attributes.position.count
    assert(attributes.uv.count===n && index.array.every(i=>i<n))
    for(const a of Object.values(attributes)) assert(a.array.every(Number.isFinite))
    triangles+=index.count/3
    vertices+=n
    if(o.material.map) {
      assert(o.material.map.image?.width>0 && o.material.map.image.height>0)
      textured++
    }
  })
  return {groups:scene.children.length,meshes,vertices,triangles,textured}
}
const summary=stats(imported.scene)
assert.deepEqual(summary,stats(architecture))
// Validate every editable subgroup as well as the large district roots.
// Bounds are measured after decoding the glTF node transforms, in metres.
function compareGroups(group,loaded){
  assert(loaded && loaded.children.length===group.children.length,'Missing parts for '+group.name)
  const originalBox=new T.Box3().setFromObject(group)
  const loadedBox=new T.Box3().setFromObject(loaded)
  assert(!originalBox.isEmpty(),'Empty group '+group.name)
  assert(originalBox.min.distanceTo(loadedBox.min)<.001 && originalBox.max.distanceTo(loadedBox.max)<.001,
    'Different bounds after round-trip for '+group.name)
  for(const [i,item] of group.children.entries())if(item.isGroup)compareGroups(item,loaded.children[i])
}
for(const [i,group] of architecture.children.entries())compareGroups(group,imported.scene.children[i])
const report=await validator.validateBytes(new Uint8Array(glb))
assert.equal(report.issues.numErrors,0,JSON.stringify(report.issues.messages.slice(0,3)))
console.log('Khronos glTF validation:',report.issues.numErrors,'errors,',report.issues.numWarnings,'warnings')
const release=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../release/',import.meta.url))
const output=join(release,'Xipu-Architecture.glb')
await mkdir(release,{recursive:true})
await writeFile(output,new Uint8Array(glb))
console.log('PASS '+output, {
  ...summary,nodes:manifest.nodes.length,images:manifest.images.length,bytes:glb.byteLength,
})
