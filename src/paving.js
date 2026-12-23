import * as T from 'three'
import {indexedGeometry} from './kit.js'
import {grade,METRES} from './scale.js'
import {collectPlan,junctionPlans,motor,ownership,rank} from './road-plan.js'
import {roadGraph} from './road-graph.js'
import {groundCells,partition} from './partition.js'

export {topFaces} from './ground.js'

function groundGeometry(faces,points,tile,y=grade){
  const vertices=new Map(),index=[],position=[],normal=[],uv=[]
  for(const ids of groundCells(faces,points))for(let i=2;i>=0;i--){
    const k=ids[i]
    if(!vertices.has(k)){
      vertices.set(k,vertices.size)
      const [x,z]=points[k]
      position.push(x,y,z);normal.push(0,1,0);uv.push(x*tile,-z*tile)
    }
    index.push(vertices.get(k))
  }
  return indexedGeometry({position,normal,uv},index)
}

// Keep paving between walls and short kerb fragments without inventing a traversable link.
function separateRemnants(graph,plan){
  const nodes=new Map(graph.nodes.map(n=>[n.id,n])),routes=new Map(plan.routes.map(r=>[r.id,r]))
  const excluded=new Set(),tips=new Set()
  for(const e of graph.edges){
    const r=routes.get(e.route)
    if(!r.stops?.every(Boolean)||nodes.get(e.from).edges.length!==1||nodes.get(e.to).edges.length!==1)continue
    const length=e.points.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-e.points[i][0],z-e.points[i][1]),0)
    const walls=r.stops.every(s=>s.role==='building')
    if(!walls&&!(r.role==='sidewalk'&&length<r.width/2))continue
    excluded.add(r.id);tips.add(e.from);tips.add(e.to)
  }
  graph.nodes=graph.nodes.filter(n=>!tips.has(n.id))
  graph.edges=graph.edges.filter(e=>!excluded.has(e.route))
  plan.routes=plan.routes.filter(r=>!excluded.has(r.id))
  for(const s of plan.sources)if(s.lines)s.lines=s.lines.filter(r=>!excluded.has(r.id))
}

export function joinPaving(scene,streets,footprints=[],materials){
  // The architecture exporter uses its own unbatched scene.
  if(streets.parent!==scene)return
  const plan=collectPlan(scene,footprints),{terrain,sources,meshes}=plan
  const graph=roadGraph(plan.routes)
  separateRemnants(graph,plan)
  junctionPlans(graph,sources,plan.corners)
  for(const s of sources){
    if(s.role==='cut')continue
    s.rank=rank(s)
    if(!Number.isFinite(s.rank))throw Error(`No ground ownership rule for ${s.role}`)
    // Resolve priority using the original construction. Only the exposed finish changes.
    if(!materials||!s.material||motor(s.role)||['junction','parking','bridge','inlay'].includes(s.role))continue
    if(!['pave','concrete','thirdWalk','granite'].includes(s.material.userData.ground))continue
    // Keep the five estates and the shared approach to their perimeter intact.
    if(s.rings[0].every(([x])=>x< -343)&&s.role==='sidewalk')continue
    if((s.id.startsWith('northRoads[')||s.id.startsWith('北门、六食堂与校医院/'))&&s.rings[0].some(([x])=>x< -350))continue
    s.material=materials.stone
  }
  const {faces,points}=partition(sources,ownership)
  const batches=new Map()
  for(const f of faces){
    const material=f.source?.material
    if(!material)continue
    if(!batches.has(material))batches.set(material,[])
    batches.get(material).push(f)
  }
  for(const o of meshes)o.removeFromParent()
  for(const [material,parts] of batches){
    if(material===terrain?.material){
      terrain.geometry.dispose()
      terrain.geometry=groundGeometry(parts,points,1,grade/METRES)
      terrain.rotation.x=0;terrain.position.y=0
      continue
    }
    // Flush grass strips share the meadow's world UVs and shading. Raised beds keep their finish.
    let finish=material
    if(terrain&&material===materials?.lawn){
      finish=terrain.material.clone()
      finish.onBeforeCompile=terrain.material.onBeforeCompile
      finish.userData={ground:'lawn',tile:1}
      finish.name=material.name
    }
    const mesh=new T.Mesh(groundGeometry(parts,points,finish.userData.tile),finish)
    mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
    streets.add(mesh)
  }
}
