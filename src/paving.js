import * as T from 'three'

// Heights on the plan specify which finish continues through an intersection.
// Cut away the hidden parts before rendering. Millimetre height differences
// alone cannot separate parallel surfaces at the far end of a street.
const eps=1e-9
const cross=(a,b,p)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)
const cell=x=>Math.floor(x/24)

function separated(edges,points){
  let a=edges[edges.length-1]
  for(const b of edges){
    // A cut through a vertex can leave a repeated corner. A zero-length
    // edge has no separating axis and must not hide a later intersection.
    if(Math.abs(a.x-b.x)+Math.abs(a.z-b.z)<1e-8){a=b;continue}
    let outside=true
    for(const p of points)if(cross(a,b,p)<-eps){outside=false;break}
    if(outside)return true
    a=b
  }
  return false
}

// Both polygons are convex and clockwise in x,z. At each edge keep the
// outside piece and pass only the remaining inside piece to the next edge.
function subtract(poly,cutter,out){
  if(separated(cutter,poly)||separated(poly,cutter)){out.push(poly);return}
  let a=cutter[2]
  for(const b of cutter){
    const inside=[],outside=[]
    let p=poly[poly.length-1],d=cross(a,b,p)
    for(const q of poly){
      const e=cross(a,b,q)
      if(d>eps&&e<-eps||d<-eps&&e>eps){
        const t=d/(d-e),hit={x:p.x+t*(q.x-p.x),z:p.z+t*(q.z-p.z)}
        inside.push(hit);outside.push(hit)
      }
      if(e<=eps)inside.push(q)
      if(e>=-eps)outside.push(q)
      p=q;d=e
    }
    if(outside.length>=3)out.push(outside)
    if(inside.length<3)return
    poly=inside;a=b
  }
}

function collect(mesh,faces){
  mesh.updateWorldMatrix(true,false)
  const {index,attributes:{position}}=mesh.geometry
  const pts=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld))
  const {material}=mesh
  for(let i=0;i<index.count;i+=3){
    const a=pts[index.getX(i)],b=pts[index.getX(i+1)],c=pts[index.getX(i+2)]
    const area=-cross(a,b,c)
    if(area<=eps)continue // sides and underside of thin pavement boxes
    faces.push({points:[a,b,c],material,area,level:Math.round((a.y+b.y+c.y)*1e6/3),
      x0:Math.min(a.x,b.x,c.x),x1:Math.max(a.x,b.x,c.x),z0:Math.min(a.z,b.z,c.z),z1:Math.max(a.z,b.z,c.z)})
  }
}

function cut(faces,emit){
  // Use the original cutters, even for fully covered triangles. Their union
  // is identical to the visible cover and considerably less fragmented.
  const grid=new Map()
  faces.sort((a,b)=>b.level-a.level||b.area-a.area)
  for(const f of faces){
    let pieces=[f.points],next=[]
    for(let x=cell(f.x0);x<=cell(f.x1);x++)for(let z=cell(f.z0);z<=cell(f.z1);z++){
      const key=x+z*4096
      let nearby=grid.get(key)
      if(!nearby){nearby=[];grid.set(key,nearby)}
      for(const g of nearby){
        if(!pieces.length)break
        if(g.seen===f||f.x1<=g.x0||f.x0>=g.x1||f.z1<=g.z0||f.z0>=g.z1)continue
        g.seen=f
        for(const p of pieces)subtract(p,g.points,next)
        const tmp=pieces;pieces=next;next=tmp;next.length=0
      }
      nearby.push(f)
    }
    for(const p of pieces)emit(f.material,p)
  }
}

// At T junctions a long edge may meet several shorter edges. Split both
// sides at the same vertices *before* Float32 conversion. Otherwise even a
// mathematically perfect cut can leave hairlines as the camera moves.
function stitch(pieces){
  const lines=new Map(),batches=new Map()
  for(const piece of pieces){
    const {poly}=piece
    piece.edges=poly.map((a,i)=>{
      const b=poly[(i+1)%poly.length],dx=b.x-a.x,dz=b.z-a.z
      if(Math.abs(dx)+Math.abs(dz)<1e-7)return null
      const x=Math.abs(dx)>=Math.abs(dz),axis=x?'x':'z'
      const slope=x?dz/dx:dx/dz,origin=x?a.z-slope*a.x:a.x-slope*a.z
      const key=axis+Math.round(slope*1e7)+'/'+Math.round(origin*1e6)
      let line=lines.get(key)
      if(!line){line={axis,points:new Map()};lines.set(key,line)}
      line.points.set(Math.round(a[axis]*1e8),a);line.points.set(Math.round(b[axis]*1e8),b)
      return line
    })
  }
  for(const {poly,edges,material} of pieces){
    const boundary=[]
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],line=edges[i]
      boundary.push(a)
      if(!line||line.points.size<=2)continue
      const {axis}=line
      if(!line.sorted)line.sorted=[...line.points.values()].sort((a,b)=>a[axis]-b[axis])
      const lo=Math.min(a[axis],b[axis])+1e-8,hi=Math.max(a[axis],b[axis])-1e-8
      const mid=line.sorted.filter(p=>p[axis]>lo&&p[axis]<hi)
      if(a[axis]>b[axis])mid.reverse()
      boundary.push(...mid)
    }
    if(boundary.length===poly.length){
      for(let i=2;i<poly.length;i++)triangle(material,poly[0],poly[i-1],poly[i])
    }else{
      // All pieces are convex. An interior fan preserves every edge segment.
      const center={x:0,z:0}
      for(const p of poly){center.x+=p.x/poly.length;center.z+=p.z/poly.length}
      for(let i=0;i<boundary.length;i++)triangle(material,center,boundary[i],boundary[(i+1)%boundary.length])
    }
  }
  return batches
  function triangle(material,a,b,c){
    if(cross(a,b,c)>=-eps)return
    // Reject slivers that collapse or reverse winding at GPU precision.
    const ax=Math.fround(a.x),az=Math.fround(a.z)
    if((Math.fround(b.x)-ax)*(Math.fround(c.z)-az)>=(Math.fround(b.z)-az)*(Math.fround(c.x)-ax))return
    let batch=batches.get(material)
    if(!batch){batch={positions:[],index:[],vertices:new Map()};batches.set(material,batch)}
    const {positions,index,vertices}=batch
    for(const p of [a,b,c]){
      const x=Math.fround(p.x),z=Math.fround(p.z),key=x+'/'+z
      let id=vertices.get(key)
      if(id===undefined){id=positions.length/3;positions.push(x,-.004,z);vertices.set(key,id)}
      index.push(id)
    }
  }
}

export function joinPaving(scene,streets){
  // The standalone architecture exporter consumes the unbatched buildings.
  if(streets.parent!==scene)return
  const faces=[],sources=[],pieces=[]
  scene.traverse(mesh=>{
    const kind=mesh.material?.userData?.ground
    if(!kind||kind==='stripe')return
    collect(mesh,faces);sources.push(mesh)
  })
  cut(faces,(material,poly)=>pieces.push({material,poly}))
  const batches=stitch(pieces)
  for(const o of sources){o.removeFromParent();o.geometry.dispose()}
  for(const [material,{positions,index}] of batches){
    const geometry=new T.BufferGeometry(),position=new T.Float32BufferAttribute(positions,3)
    const normals=new Float32Array(position.count*3),uv=new Float32Array(position.count*2)
    const tile=material.userData.tile
    for(let i=0;i<position.count;i++){
      normals[i*3+1]=1
      uv[i*2]=position.getX(i)*tile;uv[i*2+1]=-position.getZ(i)*tile
    }
    geometry.setIndex(index);geometry.setAttribute('position',position)
    geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    const mesh=new T.Mesh(geometry,material)
    mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
    streets.add(mesh)
  }
}
