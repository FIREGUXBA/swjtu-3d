import * as T from 'three'
import {METRES,grade,localUnits} from './scale.js'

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
export function tileMap(w,h,draw){
  const map=canvasMap(w,h,draw)
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
export function dataTexture(data,width,height=width){
  const map=new T.DataTexture(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),width,height)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
export function surface(color,map){
  return new T.MeshStandardMaterial({color, map, roughness:.98})
}
export function mesh(parent,geometry,material,x=0,y=0,z=0,yaw=0){
  const part=new T.Mesh(geometry,mat(material))
  part.position.set(x,y,z)
  part.rotation.y=yaw
  parent.add(part)
  return part
}
export function localBox(box,x,z,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (u,y,v,w,h,d,m)=>box(x+c*u+s*v,y,z-s*u+c*v,w,h,d,m,yaw)
}
export function rod(k,a,b,r,color){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),axis=q.clone().sub(p)
  const tube=k.cylinder(...p.lerp(q,.5).toArray(),r,r,axis.length(),color,6)
  tube.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,axis.normalize())
}

export function indexedGeometry(attributes,indices){
  const geometry=new T.BufferGeometry()
  for(const [name,values] of Object.entries(attributes)){
    if(!values)continue
    const array=values instanceof Float32Array?values:new Float32Array(values)
    geometry.setAttribute(name,new T.BufferAttribute(array,name==='uv'?2:3))
  }
  geometry.setIndex(indices)
  return geometry
}

// Project a plan onto XZ. Extrusions rise from the same outline as flat paving.
export function planGeometry(points,depth=0,holes=[]){
  const ring=path=>path.map(([x,z])=>new T.Vector2(x,-z))
  const shape=new T.Shape(ring(points))
  for(const hole of holes)shape.holes.push(new T.Path(ring(hole)))
  const geometry=depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new T.ShapeGeometry(shape)
  return geometry.rotateX(-Math.PI/2)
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
    // The campus partition needs the original outlines, local frames and route IDs.
    if(o.material.userData.ground&&o.material.userData.ground!=='stripe')return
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
      // All paint, including the tops of box-shaped parking stripes, sits 2 mm above grade.
      if(material.userData.ground==='stripe'){
        const top=g.type==='BoxGeometry'?o.scale.y/2:0
        matrix.elements[13]=(grade+.002)/(group.userData.modelScale??1)-top
      }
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
    const g=indexedGeometry({position:pos,normal:norm,uv,color:colors},new T.BufferAttribute(idx,1))
    const mesh = new T.Mesh(g,material)
    mesh.castShadow=!material.transparent && !material.isMeshBasicMaterial && material.userData.ground!=='stripe'
    mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    group.add(mesh)
  }
  for(const o of pieces) o.removeFromParent()
  group.updateMatrix()
  group.matrixAutoUpdate=false
  return group
}

// Campus bounds span fewer than 10,000 cells on either axis.
export function spatialGrid(size){
  const cells=new Map(),cell=x=>Math.floor(x/size)
  function insert(item,x0,z0,x1,z1){
    for(let i=cell(x0);i<=cell(x1);i++)for(let j=cell(z0);j<=cell(z1);j++){
      const key=i+j*10000
      const bin=cells.get(key)
      if(bin)bin.push(item)
      else cells.set(key,[item])
    }
  }
  return {insert,at:(x,z)=>cells.get(cell(x)+cell(z)*10000)}
}

export function makeWorld(scene) {
  const obstacles=spatialGrid(12), floors=spatialGrid(3), unbounded=[]
  const footprints=[]
  let finishGround
  function obstruct(x,z,w,d,r=0,top=Infinity) {
    const b={x,z,w:w/2+.19,d:d/2+.19,c:Math.cos(r),s:Math.sin(r),top}
    const dx=Math.abs(b.c)*b.w+Math.abs(b.s)*b.d,dz=Math.abs(b.c)*b.d+Math.abs(b.s)*b.w
    obstacles.insert(b,x-dx,z-dz,x+dx,z+dz)
  }
  function blocked(x,z,feet){
    const candidates=obstacles.at(x,z)
    if(candidates) for(const b of candidates){
      if(feet>=b.top)continue
      const dx=x-b.x,dz=z-b.z
      if(Math.abs(dx*b.c-dz*b.s)<b.w&&Math.abs(dx*b.s+dz*b.c)<b.d) return true
    }
    return false
  }
  function height(x,z,from){
    // A registered floor may be below grade, as in the Teaching 3 auditorium.
    const nearby=floors.at(x,z)
    if(!unbounded.length){
      if(!nearby)return 0
      if(nearby.length===1)return nearby[0](x,z,from)??0
    }
    let h=-Infinity
    if(nearby)for(const f of nearby)h=Math.max(h,f(x,z,from)??-Infinity)
    for(const f of unbounded)h=Math.max(h,f(x,z,from)??-Infinity)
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
    const add=mesh.bind(null,group)
    return {
      group,mat,mesh:add,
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
        const o=add(cube,m,x,y,z,r)
        o.scale.set(w,h,d)
        return o
      },
      cylinder(x,y,z,t,b,h,m,seg=16){
        const id=t+'/'+b+'/'+h+'/'+seg
        if(!pipes.has(id)) pipes.set(id,new T.CylinderGeometry(t,b,h,seg))
        return add(pipes.get(id),m,x,y,z)
      },
      block(x,z,w,d,r=0,top=Infinity){
        if(site){[x,z]=site.point(x,z);r+=site.yaw;w*=site.scale;d*=site.scale}
        const a=ox+(x*c+z*s)*step,b=oz+(z*c-x*s)*step
        obstruct(a,b,w*step,d*step,r+yaw,top*scale)
        if(top===Infinity&&Math.min(w,d)*step>=2.5&&w*d*step*step>=30){
          const u=Math.cos(r+yaw)*step/2,v=Math.sin(r+yaw)*step/2
          footprints.push({name,ring:[[-w,-d],[w,-d],[w,d],[-w,d]].map(([i,j])=>[a+i*u+j*v,b-i*v+j*u])})
        }
      },
      floor(f,outline){
        const placement=site
        function sample(x,z,from){
          const u=((x-ox)*c-(z-oz)*s)/step,v=((z-oz)*c+(x-ox)*s)/step
          const h=placement?f(...placement.local(u,v)):f(u,v,from==null?undefined:from/scale)
          return h==null?null:h*scale
        }
        if(!outline){unbounded.push(sample);return}
        // Local bounds or an existing polygon. Rotate all corners, even in nested rooms.
        if(typeof outline[0]==='number'){
          const [a,b,u,v]=outline
          outline=[[a,b],[u,b],[u,v],[a,v]]
        }
        const bounds=new T.Box2(),p=new T.Vector2()
        for(let [x,z] of outline){
          if(placement)[x,z]=placement.point(x,z)
          bounds.expandByPoint(p.set(ox+(x*c+z*s)*step,oz+(z*c-x*s)*step))
        }
        bounds.expandByScalar(1e-6)
        floors.insert(sample,bounds.min.x,bounds.min.y,bounds.max.x,bounds.max.y)
      },
      sign(text,x,y,z,w,h,color,background=null,r=0){
        const map=canvasMap(Math.min(2048,Math.ceil(w/h*196)),196,(ctx,W,H)=>{
          if(background){ctx.fillStyle=background;ctx.fillRect(0,0,W,H)}
          ctx.fillStyle=color
          ctx.font='bold 148px "STKaiti","KaiTi","Microsoft YaHei",serif'
          ctx.textAlign='center';ctx.textBaseline='middle'
          ctx.fillText(text,W/2,H*.54,W*.96)
        })
        return add(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,alphaTest:.42,roughness:.85,emissiveMap:map,emissive:0x444444}),x,y,z,r)
      },
      finish(){finishGround?.(group);scene.add(batch(group));group.scale.set(step,scale/METRES,step);group.updateMatrix();return group}
    }
  }
  return {kit,blocked,height,obstruct,footprints,setGround:prepare=>{finishGround=prepare}}
}
export function rng(seed) {
  let n=seed
  return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296)
}
