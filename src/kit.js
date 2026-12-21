import * as T from 'three'
import {METRES,localUnits} from './scale.js'

const palette = new Map(), pipes = new Map()
const cube = new T.BoxGeometry()
export function mat(color) {
  if(color?.isMaterial) return color
  if(!palette.has(color)) {
    const material = new T.MeshStandardMaterial({color, roughness:.84})
    material.userData.plain = true
    palette.set(color, material)
  }
  return palette.get(color)
}
export function canvasMap(w,h,draw){
  const canvas = document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function surface(color,map){
  return new T.MeshStandardMaterial({color, map, roughness:.98})
}
const mergedMat = new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
// Pack static details in a single indexed mesh per finish per neighbourhood.
// Transform positions once, retaining UVs, normals and per-vertex colour.
export function batch(group){
  group.updateMatrixWorld(true)
  const bins = new Map()
  const pieces=[]
  group.traverse(o=>{
    if(!o.isMesh || Array.isArray(o.material) || o.isInstancedMesh || o.userData.keep) return
    const m=o.material.userData.plain?mergedMat:o.material
    let bin=bins.get(m)
    if(!bin) bins.set(m,bin={vs:0,is:0,items:[]})
    const g=o.geometry
    bin.vs+=g.attributes.position.count
    bin.is+=g.index?.count??g.attributes.position.count
    bin.items.push(o)
    pieces.push(o)
  })
  const inv = group.matrixWorld.clone().invert(), p=new T.Vector3(), nmat=new T.Matrix3(), matrix=new T.Matrix4()
  for(const [material,{vs,is,items}] of bins){
    const pos=new Float32Array(vs*3), norm=new Float32Array(vs*3), uv=new Float32Array(vs*2)
    const colors=material.vertexColors?new Float32Array(vs*3):null
    const idx=vs>=65535?new Uint32Array(is):new Uint16Array(is)
    let v=0,i=0
    for(const o of items){
      matrix.multiplyMatrices(inv,o.matrixWorld)
      nmat.getNormalMatrix(matrix)
      const g=o.geometry, a=g.attributes, c=o.material.color
      const count=a.position.count
      for(let j=0;j<count;j++){
        const k=v+j
        p.fromBufferAttribute(a.position,j).applyMatrix4(matrix).toArray(pos,3*k)
        if(a.normal) p.fromBufferAttribute(a.normal,j).applyNormalMatrix(nmat).toArray(norm,3*k)
        else norm[k*3+1]=1
        const tile=material.userData.tile
        if(tile){uv[k*2]=pos[3*k]*tile;uv[k*2+1]=-pos[3*k+2]*tile}
        else if(a.uv){uv[k*2]=a.uv.getX(j);uv[k*2+1]=a.uv.getY(j)}
        if(colors){
          if(a.color) p.fromBufferAttribute(a.color,j).toArray(colors,3*k)
          else {
            const ao=.77+.23*Math.min(1,Math.max(0,pos[k*3+1])*.57)
            colors[k*3]=c.r*ao
            colors[k*3+1]=c.g*ao
            colors[k*3+2]=c.b*ao
          }
        }
      }
      if(g.index) for(const id of g.index.array) idx[i++]=id+v
      else for(let id=0;id<count;id++) idx[i++]=id+v
      v+=count
    }
    const g=new T.BufferGeometry()
    g.setIndex(new T.BufferAttribute(idx,1))
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(norm,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    if(colors)g.setAttribute('color',new T.BufferAttribute(colors,3))
    const mesh = new T.Mesh(g,material)
    mesh.castShadow=!material.transparent && !material.isMeshBasicMaterial
    mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    group.add(mesh)
  }
  for(const o of pieces) o.removeFromParent()
  group.updateMatrix()
  group.matrixAutoUpdate=false
  return group
}

export function makeWorld(scene) {
  const grids=new Map(), floors=[]
  let finishGround
  const index=(x,z)=>Math.floor(x/12)+Math.floor(z/12)*10000
  function obstruct(x,z,w,d,r=0,top=Infinity) {
    const b={x,z,w:w/2+.19,d:d/2+.19,c:Math.cos(r),s:Math.sin(r),top}
    const dx=Math.abs(b.c)*b.w+Math.abs(b.s)*b.d,dz=Math.abs(b.c)*b.d+Math.abs(b.s)*b.w
    for(let i=Math.floor((x-dx)/12);i<=Math.floor((x+dx)/12);i++){
      for(let j=Math.floor((z-dz)/12);j<=Math.floor((z+dz)/12);j++){
        const key=i+j*10000
        if(!grids.has(key))grids.set(key,[])
        grids.get(key).push(b)
      }
    }
  }
  function blocked(x,z,feet){
    const candidates=grids.get(index(x,z))
    if(candidates) for(const b of candidates){
      if(feet>=b.top)continue
      const dx=x-b.x,dz=z-b.z
      if(Math.abs(dx*b.c-dz*b.s)<b.w&&Math.abs(dx*b.s+dz*b.c)<b.d) return true
    }
    return false
  }
  function height(x,z,from){
    // A registered floor may be below grade, as in the Teaching 3 auditorium.
    let h=-Infinity
    for(const f of floors) h=Math.max(h, f(x,z,from)??-Infinity)
    return h===-Infinity?0:h
  }
  function kit(ox=0,oz=0,yaw=0,name='',scale=1){
    const group=new T.Group()
    group.name=name
    const step=localUnits(name)*scale
    if(scale!==1)group.userData.modelScale=scale
    group.position.set(ox,0,oz)
    group.rotation.y=yaw
    const c=Math.cos(yaw),s=Math.sin(yaw)
    let site
    const add=(geo,x,y,z,material,ry)=>{
      const o=new T.Mesh(geo,mat(material))
      o.position.set(x,y,z)
      o.rotation.y=ry
      group.add(o)
      return o
    }
    return {
      group,mat,
      atSite(placement,build){
        const first=group.children.length
        site=placement
        try{build()}finally{site=null}
        for(const part of group.children.slice(first)){
          const {x,z}=part.position
          const [a,b]=placement.point(x,z)
          part.position.set(a,part.position.y,b)
          if(placement.scale!==1){
            part.scale.x*=placement.scale
            part.scale.z*=placement.scale
          }
          part.rotateOnWorldAxis(T.Object3D.DEFAULT_UP,placement.yaw)
        }
      },
      box(x,y,z,w,h,d,m,r=0){
        const o=add(cube,x,y,z,m,r)
        o.scale.set(w,h,d)
        return o
      },
      cylinder(x,y,z,t,b,h,m,seg=16){
        const id=t+'/'+b+'/'+h+'/'+seg
        if(!pipes.has(id)) pipes.set(id,new T.CylinderGeometry(t,b,h,seg))
        return add(pipes.get(id),x,y,z,m,0)
      },
      block(x,z,w,d,r=0,top=Infinity){
        if(site){[x,z]=site.point(x,z);r+=site.yaw;w*=site.scale;d*=site.scale}
        obstruct(ox+(x*c+z*s)*step,oz+(z*c-x*s)*step,w*step,d*step,r+yaw,top*scale)
      },
      floor(f){const placement=site;floors.push((x,z,from)=>{
        const u=((x-ox)*c-(z-oz)*s)/step,v=((z-oz)*c+(x-ox)*s)/step
        const h=placement?f(...placement.local(u,v)):f(u,v,from==null?undefined:from/scale)
        return h==null?null:h*scale
      })},
      sign(text,x,y,z,w,h,color,background=null,r=0){
        const map=canvasMap(Math.min(2048,Math.ceil(w/h*196)),196,(ctx,W,H)=>{
          if(background){ctx.fillStyle=background;ctx.fillRect(0,0,W,H)}
          ctx.fillStyle=color
          ctx.font='bold 148px "STKaiti","KaiTi","Microsoft YaHei",serif'
          ctx.textAlign='center';ctx.textBaseline='middle'
          ctx.fillText(text,W/2,H*.54,W*.96)
        })
        return add(new T.PlaneGeometry(w,h),x,y,z,new T.MeshStandardMaterial({map,alphaTest:.42,roughness:.85,emissiveMap:map,emissive:0x444444}),r)
      },
      finish(){finishGround?.(group);scene.add(batch(group));group.scale.set(step,scale/METRES,step);group.updateMatrix();return group}
    }
  }
  return {kit,blocked,height,obstruct,setGround:prepare=>{finishGround=prepare}}
}
export function rng(seed) {
  let n=seed
  return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296)
}
