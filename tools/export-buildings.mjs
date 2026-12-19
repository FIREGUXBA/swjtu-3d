// Node 24+. Rebuild the same campus as the viewer and export the architecture
// in metres with Y up. The web app's movement and collision state stay in JS.
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import { mkdir, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { createCanvas, GlobalFonts, ImageData, loadImage } from '@napi-rs/canvas'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {METRES,localUnits} from '../src/scale.js'
import {floorHeight} from '../src/library/layout.js'
import { batch, makeWorld } from '../src/kit.js'
import {observationDeck} from '../src/library/site.js'

// Resolve Vite image imports on Node.js.
registerHooks({
  load(url,context,next) {
    if (!/\.(jpg|webp|png)$/i.test(url)) return next(url,context)
    return { format:'module',source:'export default import.meta.url',shortCircuit:true }
  },
})
const {campus} = await import('../src/campus.js')
const {campusBuildings} = await import('../src/north.js')
const {housingLabels} = await import('../src/housing.js')
const {eastLabels} = await import('../src/east.js')
if (process.env.SWJTU_FONT) {
  assert(GlobalFonts.registerFromPath(process.env.SWJTU_FONT, 'KaiTi'), 'Cannot read SWJTU_FONT')
}
assert(GlobalFonts.families.some(f=>/Kaiti|YaHei|SimSun|Noto.*CJK|PingFang/i.test(f.family)),
  'Install a Chinese font or set SWJTU_FONT to the path of a CJK font file.')

// Supply real 2D drawing and image encoding for all procedural maps and signs.
globalThis.ImageData = ImageData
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
const bridgeNames=new Map([
  ['-206,71.5','湖桥（北）'],['184,49','湖桥（南）'],
  ['334,62','湖桥（七号食堂侧）'],['259,337','湖桥（生活区南侧）']
])
// Store the kit's original unit scale before giving duplicate areas different
// display names (the two court sets, the stadium and the bridges).
const sourceScale=new WeakMap()
const courtCounts=new Map()
const estates=new Set(['蓉杏园','兰枫园','棠蓉园','樟菊园','季柳园'])
const districts=/^天佑斋[南北]区|^东区|^综合楼|^东大门/

function keep(name,o) {
  const {y,z}=o.position
  // Use the source builder's ownership tags, including the thresholds and
  // low slabs that geometrical height filters would otherwise remove.
  if (o.userData.housing) return true
  if (name.startsWith('东区')) return !!o.userData.east
  // District models also generate flat streets, paint stripes and paving.
  if (districts.test(name) && y<.03) return false
  if (name.startsWith('东大门') && z>-230) return false
  if (name==='天佑斋北区' && z>120 && z<150 && y<.24 && o.position.x>-210) return false
  if (name==='竢实扬华碑' && o.material.color.getHex()===0x719d9b) return false
  return true
}

// Keep freestanding buildings and vehicles separately selectable in a DCC.
// Each district reuses a facade box per structural wing. Associate trim and
// entry canopies with the closest wing, never moving the original geometry.
function partition(name,parts) {
  if (name.startsWith('东区')) return o=>o.userData.east
  if (/^天佑斋[南北]区$/.test(name)) return o=>o.userData.housing||'庭院与车棚'
  if (name==='机车博物园') return o=>{
    const {x,y,z}=o.position
    if(y<.32 || Math.abs(x)>35) return '轨道'
    return z>3 ? '建设 B 型 8328' : z< -3 ? '韶山 1 型 0818' : '东风 4 型 7019'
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
    const interior=Math.abs(x)<8.1 && y<4.6 && z>21 && z<35 && o.scale.x<17 && o.scale.z<13
    return interior ? '2101 教室' : '教学楼与内院'
  }
  if (name==='4 教') return o=>{
    const {x,y,z}=o.position
    return Math.abs(x)<=18.1 && y<7.7 && z>=15 && z<=46.3 ?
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
    if(z< -18.6) return '门厅与车棚'
    if(x>.56 && Math.abs(z+9)<1.39) return x>4.25 ? '阳台' : '108 我的宿舍'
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
  if (estates.has(name)) {
    const wings=parts.filter(o=>o.material.map && o.geometry.type==='BoxGeometry' &&
      o.scale.y>=8 && o.scale.x>=5 && o.scale.z>=5)
    assert(wings.length>0,'No wings found for '+name)
    return o=>{
      let nearest=Infinity, index=0
      for(const [i,b] of wings.entries()) {
        const p=b.worldToLocal(o.getWorldPosition(new T.Vector3()))
        const dx=Math.max(0,Math.abs(p.x)-.5)*b.scale.x
        const dz=Math.max(0,Math.abs(p.z)-.5)*b.scale.z
        const distance=dx*dx+dz*dz
        if(distance<nearest || b===o) {
          nearest=distance
          index=i
        }
        if(b===o) break
      }
      return '楼体 '+String(index+1).padStart(2,'0')
    }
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
  let anchor=host
  while(anchor.parent!==architecture) anchor=anchor.parent
  // Sign positions are in plan units, but the historical prop geometry is
  // authored in local metres. Convert about the landmark's pivot, not (0,0).
  const factor=1/sourceScale.get(anchor)
  for(const part of root.children.filter(select)) {
    for(const axis of ['x','y','z']) {
      const origin=anchor.position[axis]
      const f=(axis==='y'?1:factor)/(anchor.userData.modelScale??1)
      part.position[axis]=origin+(part.position[axis]-origin)*f
      part.scale[axis]*=f
    }
    group.attach(part)
  }
  assert(group.children.length>0,'No parts for '+group.name)
  finishGroup(group)
}

// Promote the dormitory and canteens out of the residential superblocks.
// Their low floor slabs must be retained before roads are filtered out.
function districtBuildings(root) {
  const south=root.name==='天佑斋南区'
  function detach(name,x,z,select) {
    const g=new T.Group()
    g.name=name
    g.position.set(x,0,z)
    for(const piece of root.children.filter(p=>select(p.position.x,p.position.z,p))) {
      piece.position.sub(g.position)
      g.add(piece)
    }
    assert(g.children.length>0,'Missing '+name)
    groupBuilding(g)
  }
  if(root.name==='湖岸栈道与西门') {
    detach('西门',111,320,(x,z,p)=>z>310 && z<325 && p.position.y>.03)
    const [cx,cz]=observationDeck
    detach('临湖观景台',cx,cz,(x,z,p)=>Math.abs(x-cx)<9 && Math.abs(z-cz)<3 && p.position.y>.022)
    return
  }
  if(root.name==='北门、六食堂与校医院') {
    // Exclude street meshes, line paint and hedges while retaining thresholds.
    for(const p of [...root.children]) if((p.position.y<.025 &&
        !(p.position.x===-326 && p.position.z===-32)) || p.material.color.getHex()===0x647d43) p.removeFromParent()
    detach('北门',-326,-32,(x,z)=>Math.abs(x+326)<9 && Math.abs(z+32)<16)
    detach('第六食堂',-157.5,-79,(x,z)=>Math.hypot(x+157.5,z+79)<27)
    // Remaining buildings use an independent facade box per wing. Snap trim,
    // roof and sign pieces to those pivots while keeping the real positions.
    const bodies=root.children.filter(o=>o.material.map && o.geometry.type==='BoxGeometry')
    assert.equal(bodies.length,campusBuildings.length,'North district changed, check building labels')
    const buckets=new Map()
    for(const p of root.children) {
      const dist=b=>(p.position.x-b.position.x)**2+(p.position.z-b.position.z)**2
      buckets.set(p,bodies.reduce((a,b)=>dist(a)<=dist(b)?a:b))
    }
    for(const [x,z,,,,,label] of campusBuildings) {
      const body=bodies.find(p=>p.position.x===x && p.position.z===z)
      assert(body,'Missing north facade '+label)
      detach(label,x,z,(u,v,p)=>buckets.get(p)===body)
    }
    return
  }
  if(south) detach('天佑斋6栋',245,189,(x,z,o)=>o.userData.housing==='天佑斋6栋')
  const halls=south ? [['第三食堂',186,62],['第二食堂',243,36],['第一食堂',361,52]]
    : [['第五食堂',-332,44],['第四食堂',-191,59]]
  for(const [name,cx,width] of halls) {
    detach(name,cx,285,(x,z,o)=>!o.userData.housing && Math.abs(x-cx)<width*.5+.48 && z>270.6 && z<297)
  }
}

function groupBuilding(root) {
  const name=root.name
  if(skip.has(name)) return
  sourceScale.set(root,localUnits(name))
  if(name==='北门、六食堂与校医院'||name==='湖岸栈道与西门') {
    districtBuildings(root)
    return
  }
  if(/^天佑斋[南北]区$/.test(name)) districtBuildings(root)
  if(name==='室内光影') {
    localDetails(root,'图书馆','室内地面',p=>p.position.x<100)
    localDetails(root,'2号教学楼 · 2101 教室','室内地面',p=>p.position.x>100)
    return
  }
  if(name==='步行设施') {
    localDetails(root,'南门','入口指示',p=>p.position.x>495 && p.position.y>0)
    for(const [id,x] of [['建设 B 型 8328',439],['东风 4 型 7019',453.45],['韶山 1 型 0818',441]]) {
      localDetails(root,'机车博物园 · '+id,'说明牌',p=>Math.abs(p.position.x-x)<.6 && p.position.z< -129)
    }
    return
  }
  const parts=root.children.filter(o=>keep(name,o))
  const key=partition(name,parts)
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
    const key=root.position.x+','+root.position.z
    assert(bridgeNames.has(key),'Unlabelled lake crossing at '+key)
    root.name=bridgeNames.get(key)
  }
  if(name==='篮球场'||name==='网球场') {
    const area=root.position.x<0?'北区':root.position.x<350?'中区':'南区'
    const key=name+area,seq=(courtCounts.get(key)??0)+1
    courtCounts.set(key,seq)
    root.name=name+'（'+area+' '+seq+'）'
  }
  architecture.add(root)
  for(const [id,items] of buckets) {
    const group=id ? new T.Group() : root
    if(id) {
      group.name=/^天佑斋[南北]区$/.test(name)&&items[0].userData.housing?id:root.name+' · '+id
      root.add(group)
      const bounds=new T.Box3()
      for(const part of items) bounds.expandByObject(part)
      bounds.getCenter(group.position)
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
campus(new T.Scene(),world,{trees:new T.Texture(),pave:new T.Texture(),road:new T.Texture()})
// Convert root offsets and local architectural footprints to physical metres.
for(const area of architecture.children){
  const scale=METRES * sourceScale.get(area)
  assert(scale>0 && Number.isFinite(scale),'Invalid unit scale for '+area.name)
  area.position.x*=METRES;area.position.z*=METRES
  area.scale.set(scale,1,scale).multiplyScalar(area.userData.modelScale??1);area.updateMatrix()
}
// Snapshot the default furniture pose. Keep interactive behaviours, hit
// volumes, illumination and personal data out of the portable building file.
const {addRoom}=await import('../src/room.js')
const {photoBoard}=await import('../src/postcard.js')
const room=addRoom(new T.Scene(),world)
photoBoard(room)
room.group.updateMatrixWorld(true)
const suite=architecture.getObjectByName('天佑斋6栋 · 108 我的宿舍')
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
for(const name of ['综合楼','图书馆','主体育场','南区运动场','机车博物园','北门','西门','南门','东大门','第三食堂','第六食堂','校医院',...estates])
  assert(areaNames.includes(name),'Missing model '+name)
assert(courtCounts.size>0,'Missing basketball and tennis courts')
for(const area of architecture.children) if(/^[篮网]球场（/.test(area.name))
  assert(Math.abs(area.scale.x-1)<1e-7,'Uncalibrated '+area.name)
for(const name of ['天佑斋6栋 · 108 我的宿舍','第三食堂 · 就餐区','图书馆 · 阅览厅','2号教学楼 · 2101 教室','4号教学楼 · 校史博物馆','七号食堂 · 中庭餐区']){
  assert(architecture.getObjectByName(name)?.children.length,'Missing interior '+name)
}
for(const name of [...housingLabels.map(a=>a[0]),...Array.from({length:7},(_,i)=>(i+1)+'号生活用房'),
  '北区游泳场','游泳场附馆','鸿哲斋1号楼','体育馆配楼',...bridgeNames.values()]){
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
const textureSet=new Set()
const convertedMaterials=new Map()
architecture.traverse(o=>{
  if(!o.isMesh) return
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
  const map=o.material.map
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
const release=new URL('../release/',import.meta.url)
await mkdir(release,{recursive:true})
await writeFile(new URL('Xipu-Architecture.glb',release),new Uint8Array(glb))
console.log('PASS release/Xipu-Architecture.glb', {
  ...summary,nodes:manifest.nodes.length,images:manifest.images.length,bytes:glb.byteLength,
})
