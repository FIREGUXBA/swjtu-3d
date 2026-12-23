import triangulate from 'cdt2d'
import {METRES} from './scale.js'

// Binary grid, 0.87 mm on site. Coordinates and determinants stay exact through Float32 upload.
const scale=2048
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
const key=(a,b)=>a<b?a*2**24+b:b*2**24+a

// Split the entire arrangement at crossings and at both ends of collinear overlaps.
// The labels crossed by a shared segment are its symmetric difference (even-odd fill).
function arrange(sources){
  const points=[],vertices=new Map()
  function vertex(x,z){
    x=Math.round(x*scale)/scale;z=Math.round(z*scale)/scale
    if(!Number.isFinite(x+z)||Math.max(Math.abs(x),Math.abs(z))>5000)throw Error(`Invalid ground point ${x},${z}`)
    const code=x*scale*2**25+z*scale
    if(!vertices.has(code)){vertices.set(code,points.length);points.push([x,z])}
    return vertices.get(code)
  }
  let lines=new Map()
  function insert(i,j,labels){
    if(i===j)return
    const id=key(i,j)
    let line=lines.get(id)
    if(!line){
      const a=points[i],b=points[j]
      line={i,j,a,b,x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),z0:Math.min(a[1],b[1]),z1:Math.max(a[1],b[1]),labels:new Set()}
      lines.set(id,line)
    }
    for(const label of labels)if(!line.labels.delete(label))line.labels.add(label)
  }
  for(const source of sources)for(const ring of source.rings){
    if(ring.length<3)continue
    let i=vertex(...ring.at(-1))
    for(const p of ring){const j=vertex(...p);insert(i,j,[source]);i=j}
  }
  function split(line,i,snapped=false){
    if(line.i===i||line.j===i)return
    const [x,z]=points[i]
    if(!snapped&&(x<line.x0||x>line.x1||z<line.z0||z>line.z1))return
    line.cuts??=new Set()
    line.cuts.add(i)
  }
  for(let pass=0;pass<24;pass++){
    const sorted=[...lines.values()].sort((a,b)=>a.x0-b.x0)
    for(let n=0;n<sorted.length;n++){
      const f=sorted[n],{a,b}=f
      for(let m=n+1;m<sorted.length;m++){
        const g=sorted[m]
        if(g.x0>f.x1)break
        if(g.z0>f.z1||g.z1<f.z0)continue
        const c=orient(a,b,g.a),d=orient(a,b,g.b)
        if(c*d>0)continue
        const u=orient(g.a,g.b,a),v=orient(g.a,g.b,b)
        if(u*v>0)continue
        if(!c)split(f,g.i)
        if(!d)split(f,g.j)
        if(!u)split(g,f.i)
        if(!v)split(g,f.j)
        if(c*d<0&&u*v<0){
          const t=u/(u-v),x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1])
          // Use an existing endpoint at a grazing hit to avoid walking along the grid.
          // Two nearly tangent cuts may keep advancing by (1,2) lattice steps.
          // Weld the nearest endpoint on repeat passes before splitting again.
          let near,limit=(pass>2?9:4)/scale**2
          for(const k of [f.i,f.j,g.i,g.j]){
            const d=(points[k][0]-x)**2+(points[k][1]-z)**2
            if(d<limit){limit=d;near=k}
          }
          const i=near??vertex(x,z)
          split(f,i,true);split(g,i,true)
        }
      }
    }
    const changed=sorted.filter(l=>l.cuts)
    if(!changed.length)return {points,lines}
    // Recheck the snapped subsegments. A rounded intersection can meet a third boundary.
    for(const {i,j} of changed)lines.delete(key(i,j))
    for(const {i,j,a,b,cuts,labels} of changed){
      const dx=b[0]-a[0],dz=b[1]-a[1]
      let prev=i
      for(const next of [...cuts].sort((p,q)=>(points[p][0]-points[q][0])*dx+(points[p][1]-points[q][1])*dz)){
        insert(prev,next,labels);prev=next
      }
      insert(prev,j,labels)
    }
  }
  throw Error('Ground boundaries did not converge')
}

// The triangulation and the dual graph use one vertex table. Crossing a constraint
// enters or leaves its source polygons, including holes and coincident boundaries.
export function partition(sources,owner){
  const {points,lines}=arrange(sources)
  const cells=triangulate(points,Array.from(lines.values(),l=>[l.i,l.j]))
  const outside={active:new Set(),edges:[]},adjacent=new Map(),faces=[]
  for(const ids of cells){
    const [a,b,c]=ids.map(i=>points[i]),area=orient(a,b,c)/2
    if(!(area>0))throw Error(`Invalid triangle at ${a}`)
    const face={ids,area,edges:[]}
    faces.push(face)
    for(let i=0;i<3;i++){
      const u=ids[i],v=ids[(i+1)%3],k=key(u,v),twin=adjacent.get(k)
      const constraint=lines.get(k)
      if(constraint)constraint.used=true
      const e={u,v,face,labels:constraint?.labels,twin}
      if(twin){twin.twin=e;adjacent.delete(k)}else adjacent.set(k,e)
      face.edges.push(e)
    }
  }
  for(const line of lines.values())if(line.labels.size&&!line.used)throw Error(`Missing constrained edge at ${line.a}`)
  for(const e of adjacent.values()){
    e.twin={face:outside,twin:e,labels:e.labels}
    outside.edges.push(e.twin)
  }
  const queue=[outside]
  for(const f of queue)for(const edge of f.edges){
    const next=edge.twin.face
    if(next.active)continue
    let active=f.active
    if(edge.labels){
      active=new Set(active)
      for(const s of edge.labels)if(!active.delete(s))active.add(s)
    }
    next.active=active
    next.source=owner(active)
    queue.push(next)
  }
  if(queue.length!==faces.length+1)throw Error('Disconnected ground triangulation')
  // Only reassign complete detached regions, never a narrow edge of a larger lawn.
  const min=.01/METRES**2
  for(const f of faces){
    if(f.region||!f.source?.material)continue
    const region={area:0,faces:[f]}
    f.region=region
    for(const part of region.faces){
      region.area+=part.area
      for(const e of part.edges){
        const g=e.twin.face
        if(!g.region&&g.source?.material===f.source.material){g.region=region;region.faces.push(g)}
      }
    }
  }
  for(const f of faces){
    if(!f.region||f.region.faces[0]!==f)continue
    // Unassigned soil trapped inside construction can be too narrow to plant.
    // Explicit beds, islands, the estate and the banks retain their own outlines.
    const soil=f.source.role==='terrain'&&f.region.area*METRES**2<12&&points[f.ids[0]][0]>-355
    if(!soil&&f.region.area>=min)continue
    const lengths=new Map()
    let perimeter=0,bank=false
    for(const part of f.region.faces)for(const {u,v,twin} of part.edges){
      const g=twin.face
      if(g.region===f.region)continue
      const a=points[u],b=points[v],length=Math.hypot(a[0]-b[0],a[1]-b[1])
      perimeter+=length
      if(g.source?.role==='water')bank=true
      if(soil&&!['sidewalk','apron','plaza','courtyard','path','access','kerb','parking'].includes(g.source?.role))continue
      if(g.region?.area>=min)lengths.set(g.source,(lengths.get(g.source)??0)+length)
    }
    if(soil&&(bank||2*f.region.area*METRES>1.2*perimeter))continue
    const [winner]=[...lengths].sort((a,b)=>b[1]-a[1])[0]??[]
    if(winner)for(const part of f.region.faces)part.source=winner
  }
  return {faces,points}
}

// Within one finish, remove construction edges inside a continuous hardstand.
// Keep every boundary station, including holes and edges shared with other batches.
export function* groundCells(faces,points){
  const areas=new Map()
  for(const f of faces){
    const {role}=f.source
    if(!['apron','courtyard','paving','plaza','parking'].includes(role)){
      yield f.ids
      continue
    }
    if(!areas.has(role))areas.set(role,[])
    areas.get(role).push(f)
  }
  for(const [role,parts] of areas){
    const ids=[],local=new Map(),edges=[]
    function index(id){
      if(!local.has(id)){local.set(id,ids.length);ids.push(id)}
      return local.get(id)
    }
    let area=0
    for(const f of parts){
      area+=f.area
      for(const {u,v,twin} of f.edges){
        const other=twin.face.source
        if(other?.role!==role||other.material!==f.source.material)edges.push([index(u),index(v)])
      }
    }
    for(const [i,j,k] of triangulate(ids.map(id=>points[id]),edges,{exterior:false})){
      const a=ids[i],b=ids[j],c=ids[k]
      area-=orient(points[a],points[b],points[c])/2
      yield [a,b,c]
    }
    if(area!==0)throw Error(`Ground area changed while merging ${role}: ${area}`)
  }
}
