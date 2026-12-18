import * as THREE from 'three'
import {columnOffset,hallHalfWidth,walkHeight} from './layout.js'

const ivory='#eeeade', joint='#667178', graphite='#38464d'

// The final height pass stretches the shaft in one piece. Thirteen repeats
// on the finished 23.4 m shaft keep the joints 1.8 m apart across the hall.
function brushedSilver(){
  const pixels=new Uint8Array(128*4).fill(255)
  pixels.set([54,61,66,255, 94,101,107,255, 221,227,230,255])
  pixels.set([192,198,203,255],127*4)
  const map=new THREE.DataTexture(pixels,1,128)
  map.colorSpace=THREE.SRGBColorSpace
  map.wrapT=THREE.RepeatWrapping
  map.repeat.y=13
  map.generateMipmaps=true
  map.magFilter=THREE.LinearFilter
  map.minFilter=THREE.LinearMipmapLinearFilter
  map.needsUpdate=true
  return new THREE.MeshStandardMaterial({map,color:'#edf1f3',metalness:.41,roughness:.29})
}
const cladding=brushedSilver()

// The deck and soffit close the ends. Avoid internal caps between sleeves.
const sleeve=(bottom,top=bottom)=>new THREE.CylinderGeometry(top,bottom,1,24,1,true)
const foot=sleeve(.455,.43),base=sleeve(.43),rim=sleeve(.43,.39),shaft=sleeve(.39),cap=sleeve(.39,.46)
export function column(kit,x,z,stainless,head=20.327,yaw=0){
  function piece(bottom,top,geometry,m){
    const mesh=new THREE.Mesh(geometry,kit.mat(m))
    mesh.position.set(x,(bottom+top)/2,z)
    mesh.scale.y=top-bottom
    kit.group.add(mesh)
  }
  piece(walkHeight,.51,foot,graphite)
  piece(.51,1.37,base,'#505a60')
  piece(1.37,1.41,base,'#283238')
  piece(1.41,1.45,rim,stainless)
  piece(1.45,head-.09,shaft,cladding)
  piece(head-.09,head+.09,cap,stainless)
  kit.block(x,z,.8,.8,yaw)
}

// Join the straight bays on the normals of the lake parabola, including the
// return of the existing reading balcony. Only deform private copies of the
// unit cube, leaving Y to the BoxGeometry height pass in build.js.
function mitres({xy,part,w},s){
  const [x0,z0]=xy(0,0),[x1,z1]=xy(1,0)
  const angle=Math.atan2(z1-z0,x1-x0)
  const cut=x=>angle-Math.atan(.02*(x-s*hallHalfWidth))
  const a=cut(x0),b=cut(x1)
  const at=(t,n)=>t+n*((1-t)*Math.sin(a)+t*Math.sin(b))/w
  function strip(y,h,back,front,m){
    const mid=(back+front)/2
    const mesh=part(y,h,front-back,m,mid)
    mesh.geometry=mesh.geometry.clone()
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const n=p.getZ(i)>0?front:back,t=p.getX(i)+.5
      p.setX(i,at(t,n)-.5)
      p.setZ(i,(n*Math.cos(t?b:a)-mid)/(front-back))
    }
    mesh.geometry.computeVertexNormals()
  }
  return {strip,at,yaw:-angle}
}

function lowerGlazing({part},{strip,at},top,stainless){
  strip(.64,.44,.045,.305,'#535c61')
  strip(.892,.064,.035,.349,'#717a7d')
  strip(.95,.052,.02,.199,graphite)
  for(let i=1;i<8;i++){
    const t=i/8
    if(i%2===0)part(.64,.432,.012,graphite,.308,.014,at(t,.305))
    if(i===4)continue // Full-height centre mullion already in face().
    part((top+.976)/2,top-.976,.094,graphite,.066,.045,t)
    part((top+.976)/2,top-.976,.024,stainless,.122,.023,t)
  }
}

function cantilever(kit,{part,xy,w},{strip,at},bay,s,level,stainless,balustrade){
  const rail=1.88
  strip(level-.18,.36,.08,1.836,ivory)
  strip(level-.235,.46,1.836,1.965,ivory)
  strip(level-.488,.046,1.857,1.937,joint)
  strip(level-.536,.05,1.873,1.95,stainless)
  for(const t of [.25,.75]){
    part(level-.429,.138,1.64,ivory,1.014,.107,t)
    part(level-.554,.112,.55,ivory,.469,.107,t)
  }
  strip(level+.048,.083,rail-.045,rail+.045,joint)
  strip(level+.51,.89,rail-.009,rail+.009,balustrade)
  strip(level+.99,.07,rail-.04,rail+.04,stainless)
  const posts=Math.ceil(w/.95)
  for(let i=0;i<posts;i++){
    const t=s>0?i/posts:1-i/posts
    part(level+.49,.99,.054,stainless,rail,.035,at(t,rail))
    if(i)part(level-.235,.45,.011,'#b2b6b2',1.968,.012,at(t,1.965))
  }
  if(bay===0){
    // Turn the glass back to the bronze screen at the central hall.
    const [x,z]=xy(s>0?0:1,0)
    const start=.87
    for(const [height,h,d,m] of [[.048,.083,.09,joint],[.51,.89,.018,balustrade],[.99,.07,.08,stainless]]){
      const span=rail-start-d/2
      kit.box(x,level+height,z+start+span/2,d,h,span,m)
    }
    kit.box(x,level+.49,z+start,.047,.99,.04,stainless)
  }
}

// All blade ends meet solid uprights. Share two uncapped box profiles.
function bladeProfile(axis){
  const g=new THREE.BoxGeometry()
  g.clearGroups()
  g.setIndex([...g.index.array].filter(i=>g.attributes.normal.getComponent(i,axis)===0))
  return g
}
const frontBlade=bladeProfile(0),returnBlade=bladeProfile(2)

function screen({part,w},bottom,top){
  const width=w*.88,frame='#885937',blade='#b37c4d'
  for(const dir of [-1,1]){
    const edge=.5+dir*(width-.068)/(2*w)
    part(dir<0?bottom+.045:top-.045,.09,1.48,frame,.79,width)
    part((top+bottom)/2,top-bottom-.18,.16,frame,1.44,.068,edge)
    part((top+bottom)/2,top-bottom-.18,.25,frame,.175,.068,edge)
  }
  for(const f of [-.25,0,.25]){
    part((top+bottom)/2,top-bottom-.18,.071,frame,1.371,.036,.5+f*width/w)
  }
  // Open returns on both sides. A blade stops at each corner stile so no
  // horizontal faces overlap. Above the hall the Y scale grows by 1.37.
  function rows(lo,hi,pitch){
    const count=Math.round((hi-lo)/pitch)
    for(let i=0;i<count;i++){
      const y=lo+(i+.5)*(hi-lo)/count
      part(y,pitch*.46,.14,blade,1.447,width-.136).geometry=frontBlade
      for(const dir of [-1,1]){
        const t=.5+dir*(width-.068)/(2*w)
        part(y,pitch*.46,1.06,blade,.83,.058,t).geometry=returnBlade
      }
    }
  }
  if(bottom<8.33)rows(bottom+.09,8.33,.166)
  rows(Math.max(bottom+.09,8.33),top-.09,.166/1.37)
}

function soffit({part,w},{strip,at},bay,stainless){
  const y=bay<6?20.47:20.327
  if(bay<6){
    strip(y+.12,.24,.12,2.94,'#d6d8d3')
    strip(20.73,.53,2.94,3.015,stainless)
  }
  for(const n of [1.17,2.27])strip(y-.008,.016,n-.011,n+.011,'#899292')
  const panels=Math.ceil(w/1.5)
  for(let i=1;i<panels;i++)part(y-.006,.012,2.72,'#899292',1.55,.018,at(i/panels,1.55))
}

export function buildColonnadeBay(kit,{side,bay,s,level,stainless,balustrade}){
  const edges=mitres(side,s)
  column(kit,...side.xy(s>0?.02:.98,columnOffset),stainless,bay<6?20.4:20.327,edges.yaw)
  lowerGlazing(side,edges,level-(bay<6?.36:.673),stainless)
  if(bay<6)cantilever(kit,side,edges,bay,s,level,stainless,balustrade)
  if(bay===2)screen(side,9.925,15.575)
  if(bay===4)screen(side,4.71,10.19)
  if(bay===6){
    // The third reading balcony passes through this screen.
    screen(side,9.925,3*level-.673)
    screen(side,3*level,15.575)
  }
  soffit(side,edges,bay,stainless)
}
