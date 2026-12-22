import * as T from 'three'
import {libraryLocal,libraryScale,libraryYaw,libraryPoint} from './library/placement.js'
import {thirdSite,axis,partitionZ,lakeZ} from './teaching/third/layout.js'
import {museumSite} from './teaching/sites.js'
import {METRES} from './scale.js'

// Check all four rays. Near a corner the center ray can face a wall while
// the edges of the screen already show the lake or the outside campus.
function faces(camera,yaw,x,distance,left,right){
  const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
    const a=m[0]*i/p[0]+m[4]*j/p[5]-m[8],b=m[2]*i/p[0]+m[6]*j/p[5]-m[10]
    const dz=a*s+b*c
    if(distance*dz<=0)return false
    const hit=x+(a*c-b*s)*distance/dz
    if(hit<left||hit>right)return false
  }
  return true
}

export function entranceView(camera){
  if(!camera.isPerspectiveCamera||camera.projectionMatrix.elements[8]||camera.projectionMatrix.elements[9])return
  const m=camera.matrixWorld.elements,x=m[12],y=m[13],z=m[14]
  if(y<.35||y>4.1)return
  const [a,b]=museumSite.local(x,z)
  if(a>80&&a<114&&b> -131&&b< -105&&faces(camera,museumSite.yaw,a,-132-b,-Infinity,Infinity))return 'gallery'
  if(y<2&&Math.abs(a-97)<10&&b>=-102&&b< -85&&faces(camera,museumSite.yaw,a,-104-b,63,131))return 'museum'
  const [u,v]=thirdSite.local(x,z)
  if(y<2.1&&v>39&&v<55&&Math.abs(u-1)<9&&faces(camera,thirdSite.yaw,u,38.5-v,-21,24)){
    // An oblique sightline through either cafe doorway may reach the far
    // glazing. Only seal the court if both rays run into the side walls.
    const ratio=(v-lakeZ)/(v-partitionZ)
    if((6.8-Math.abs(u-axis))*ratio+Math.abs(u-axis)>8.86)return 'court'
  }
  const [l,r]=libraryLocal(x,z)
  // Beyond the plaza a sliver of the western inlet is visible past the trees.
  if(y<1.25&&r< -28&&r> -58&&Math.abs(l)<6&&faces(camera,libraryYaw,l,-18-r,-85,85))return 'plaza'
}

// Paving is stitched by height. Group non-overlapping triangles in 16-unit tiles.
function pavingOrder(index,p){
  const tiles=new Map()
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    const x=Math.floor((p.getX(a)+p.getX(b)+p.getX(c))/48)
    const z=Math.floor((p.getZ(a)+p.getZ(b)+p.getZ(c))/48)
    const id=x+z*1000
    if(!tiles.has(id))tiles.set(id,[])
    tiles.get(id).push(a,b,c)
  }
  return tiles.values()
}

// Bounds on the eye in each building's local coordinates, including the
// museum interior. Keep a triangle if ANY corner could see its front face.
const approaches={
  '图书馆':[-6,0,-58,6,1.25*METRES/libraryScale,-28],
  '3 教':[-8,0,39,10,2.1*METRES,55],
  '4 教':[-13,0,3,13,4.1*METRES,39],
}
function frontFaces(index,p,[x,y,z,u,v,w]){
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),eye=new T.Vector3()
  const result=new index.constructor(index.length)
  let n=0
  for(let i=0;i<index.length;i+=3){
    a.fromBufferAttribute(p,index[i])
    b.fromBufferAttribute(p,index[i+1]).sub(a)
    c.fromBufferAttribute(p,index[i+2]).sub(a)
    const normal=b.cross(c)
    eye.set(normal.x>0?u:x,normal.y>0?v:y,normal.z>0?w:z)
    if(normal.dot(eye.sub(a))<-.001*normal.length())continue
    result[n++]=index[i];result[n++]=index[i+1];result[n++]=index[i+2]
  }
  return result.subarray(0,n)
}

// A material batch can span the whole campus. Share its vertex buffers,
// compacting only visible runs of indices when the set of runs changes.
function ranges(mesh,approach){
  const g=mesh.geometry,position=g.attributes.position
  const indices=g.index.array
  const p=new T.Vector3(),box=new T.Box3(),runs=[]
  const pavement=mesh.material.userData.ground&&mesh.material.userData.ground!=='stripe'
  const chunks=pavement?pavingOrder(indices,position):[indices]
  const step=pavement?Infinity:192
  for(const chunk of chunks)for(let start=0;start<chunk.length;start+=step){
    const end=Math.min(start+step,chunk.length)
    box.makeEmpty()
    for(let j=start;j<end;j++)box.expandByPoint(p.fromBufferAttribute(position,chunk[j]))
    const data=pavement?new indices.constructor(chunk):indices.subarray(start,end)
    const front=approach?frontFaces(data,position,approach):data
    runs.push({data,front,bounds:box.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.15),keep:null})
  }
  // Reject whole stretches of a street or facade before testing individual runs.
  const groups=[]
  for(let i=0;i<runs.length;i+=16){
    const bounds=new T.Box3(),parts=runs.slice(i,i+16)
    for(const run of parts)bounds.union(run.bounds)
    groups.push({bounds,parts,active:false})
  }
  const subset=new T.BufferGeometry()
  subset.attributes=g.attributes
  if(!g.boundingSphere)g.computeBoundingSphere()
  subset.boundingSphere=g.boundingSphere
  return function select(visible,own){
    let changed=false,count=0
    for(const group of groups){
      const active=visible(group.bounds)
      if(group.active!==active){group.active=active;changed=true}
      if(!active)continue
      for(const run of group.parts){
        const keep=visible(run.bounds)?(own?run.front:run.data):null
        if(keep)count+=keep.length
        if(run.keep!==keep){run.keep=keep;changed=true}
      }
    }
    if(!count||count===g.index.count)return count?g:null
    if(changed){
      if(!subset.index)subset.setIndex(new T.BufferAttribute(new indices.constructor(indices.length),1).setUsage(T.DynamicDrawUsage))
      const index=subset.index
      let at=0
      for(const group of groups)if(group.active)for(const {keep} of group.parts)if(keep){
        index.array.set(keep,at)
        at+=keep.length
      }
      index.clearUpdateRanges()
      index.addUpdateRange(0,count)
      index.needsUpdate=true
      subset.setDrawRange(0,count)
    }
    return subset
  }
}

// Lake trees of the same species span both banks. Keep the original matrices
// for shadow maps and other cameras, and stream only the visible instances.
function instances(mesh){
  const {geometry,instanceMatrix,count}=mesh
  const subset=instanceMatrix.clone().setUsage(T.DynamicDrawUsage)
  const matrix=new T.Matrix4(),boxes=[]
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  for(let i=0;i<count;i++){
    mesh.getMatrixAt(i,matrix)
    boxes.push(geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld)).expandByScalar(.3))
  }
  return {instanceMatrix,count,filter(visible){
    let n=0
    for(let i=0;i<count;i++)if(visible(boxes[i]))subset.copyAt(n++,instanceMatrix,i)
    if(n===count)return false
    mesh.count=n
    mesh.instanceMatrix=subset
    subset.needsUpdate=true
    return true
  }}
}

export function campusVisibility(scene){
  const batches=[],hidden=[],changed=[],frustum=new T.Frustum(),vp=new T.Matrix4()
  const identity=new T.Matrix4(),dynamic=new T.Box3()
  scene.updateMatrixWorld(true)
  for(const root of scene.children){
    if(root.userData.dynamic)continue
    root.traverse(mesh=>{
      if(!mesh.isMesh||mesh.isWater||!mesh.frustumCulled||mesh.isSkinnedMesh||mesh.children.length)return
      if(mesh.isInstancedMesh&&mesh.instanceMatrix.usage!==T.StaticDrawUsage)return
      const geometry=mesh.geometry
      const bounds=new T.Box3().setFromObject(mesh).expandByScalar(.2)
      const split=!mesh.isInstancedMesh&&!geometry.groups.length&&geometry.index?.count>9000&&!Array.isArray(mesh.material)
      const approach=mesh.parent===root&&mesh.matrix.equals(identity)&&mesh.material.side===T.FrontSide&&approaches[root.name]
      const trees=mesh.isInstancedMesh&&!mesh.instanceColor&&mesh.count*geometry.index?.count>9000
      batches.push({mesh,geometry,root,bounds,select:split?ranges(mesh,approach):null,trees:trees?instances(mesh):null})
    })
  }
  const normal=new T.Vector3(),along=new T.Vector3(),wall=new T.Plane(),point=new T.Vector3(),eye=new T.Vector3()
  function facade(yaw,[x,z],side){
    normal.set(Math.sin(yaw)*side,0,Math.cos(yaw)*side)
    wall.setFromNormalAndCoplanarPoint(normal,point.set(x,0,z))
  }
  function hide(camera,view){
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const library=view==='plaza',court=view==='court',gallery=view==='gallery'
    const building=library?'图书馆':court?'3 教':'4 教'
    if(library)facade(libraryYaw,libraryPoint(0,-8),-1)
    else if(court)facade(thirdSite.yaw,thirdSite.point(0,38.5),1)
    else facade(museumSite.yaw,museumSite.point(97,-104),1)
    eye.setFromMatrixPosition(camera.matrixWorld)
    const distance=wall.distanceToPoint(eye),y=eye.y
    const height=library?2.98:court?12:5.1
    const slope=(height-y)/distance
    along.set(normal.z,0,-normal.x)
    const centre=along.x*(eye.x-point.x)+along.z*(eye.z-point.z)
    const half=library?32:17.6*museumSite.scale
    const inFrame=box=>frustum.intersectsBox(box)
    function outside(box,back=0){
      if(!inFrame(box))return false
      const {min,max}=box
      const depth=-wall.distanceToPoint(point.set(normal.x>0?max.x:min.x,0,normal.z>0?max.z:min.z))
      if(depth<back+.5)return true
      if(court)return max.y>height+depth*slope
      const x=along.x*((min.x+max.x)*.5-eye.x)+along.z*((min.z+max.z)*.5-eye.z)
      const radius=(Math.abs(along.x)*(max.x-min.x)+Math.abs(along.z)*(max.z-min.z))*.5
      const t=distance/(distance+depth)
      const projected=centre+x*t
      if(Math.abs(projected)+radius*t>half)return true
      if(library){
        // The far edge projects closer to the glass lobby than the near one.
        // Only use the taller wall beyond the recessed first bay on either side.
        const far=depth+Math.abs(normal.x)*(max.x-min.x)+Math.abs(normal.z)*(max.z-min.z)
        const inner=centre+(x-Math.sign(projected)*radius)*distance/(distance+far)
        if(Math.sign(projected)*inner>20.3*libraryScale)return max.y>8+depth*(8-y)/distance
      }
      return max.y>height+depth*slope
    }
    // The lobby plinth blocks the lake parapets, but keep the entire
    // entrance, reading room and both wings up to the lake wall.
    const beyondLobby=box=>outside(box,8*libraryScale)
    for(const batch of batches){
      const {mesh,root,select,bounds,trees}=batch
      if(!mesh.visible||!root.visible)continue
      const own=root.name===building
      const visible=own?(library?beyondLobby:inFrame):outside
      if((gallery&&!own)||!visible(bounds)){
        mesh.visible=false;hidden.push(mesh)
        continue
      }
      if(trees&&trees.filter(visible))changed.push(batch)
      if(select){
        const subset=select(visible,own)
        if(!subset){mesh.visible=false;hidden.push(mesh)}
        else if(subset!==batch.geometry){mesh.geometry=subset;changed.push(batch)}
      }
    }
    // Apply the same wall and frustum to moving instances before assembling
    // their draw buffers. Include contact shadows in the horizontal extent.
    return (sphere,padding=0)=>{
      if(gallery)return false
      sphere.getBoundingBox(dynamic)
      dynamic.min.x-=padding;dynamic.min.z-=padding
      dynamic.max.x+=padding;dynamic.max.z+=padding
      return outside(dynamic)
    }
  }
  function restore(){
    for(const o of hidden)o.visible=true
    for(const {mesh,geometry,trees} of changed){
      if(trees){mesh.instanceMatrix=trees.instanceMatrix;mesh.count=trees.count}
      else mesh.geometry=geometry
    }
    hidden.length=changed.length=0
  }
  return {hide,restore}
}
