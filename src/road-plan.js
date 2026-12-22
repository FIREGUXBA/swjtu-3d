import * as T from 'three'
import {band,soften} from './ground.js'
import {spatialGrid} from './kit.js'

export const motor=role=>role==='main'||role==='branch'||role==='internal'
const linear=role=>motor(role)||['path','access','sidewalk','bridge'].includes(role)
const hardstand=role=>role==='apron'||role==='courtyard'||role==='plaza'||role==='paving'

function project(matrix){
  const p=new T.Vector3()
  return ([x,z])=>{
    p.set(x,0,z).applyMatrix4(matrix)
    return [p.x,p.z]
  }
}

function outline(mesh){
  const point=project(mesh.matrixWorld),{type,parameters}=mesh.geometry
  if(type==='ShapeGeometry'||type==='ExtrudeGeometry'){
    const {shape,holes}=parameters.shapes.extractPoints(12)
    return [shape,...holes].map(r=>r.map(p=>point([p.x,-p.y])))
  }
  if(type==='CylinderGeometry'){
    const {radialSegments,radiusTop}=parameters
    return [Array.from({length:radialSegments},(_,i)=>{
      const a=i*2*Math.PI/radialSegments
      return point([radiusTop*Math.sin(a),radiusTop*Math.cos(a)])
    })]
  }
  if(type==='BoxGeometry'||type==='PlaneGeometry'){
    const x=parameters.width/2,z=(parameters.depth??parameters.height)/2
    return [[[-x,-z],[x,-z],[x,z],[-x,z]].map(point)]
  }
  throw Error(`Missing pavement outline for ${mesh.parent.name} / ${type}`)
}

export function collectPlan(scene,footprints){
  const sources=[],routes=[],meshes=[],ids=new Set(),counts=new Map()
  let terrain
  function register(group,meta,id,use){
    const point=project(group.matrixWorld),scale=group.scale.x
    if(ids.has(id))throw Error(`Duplicate road ${id}`)
    ids.add(id)
    const points=meta.points.map(p=>[...point(p),(p[2]??meta.width)*scale])
    if(points.length<2||points.some(([x,z,w])=>!Number.isFinite(x+z+w)||w<=0))throw Error(`Invalid road ${id}`)
    const route={id,role:meta.role,points,width:points[0][2],layer:meta.layer??0,ends:meta.ends,use}
    routes.push(route)
    return route
  }
  scene.updateMatrixWorld(true)
  scene.traverse(mesh=>{
    if(mesh.userData.terrain)terrain=mesh
    for(const {role,ring} of mesh.userData.reserves??[]){
      sources.push({role,id:`${mesh.name}/solid/${sources.length}`,rings:[ring.map(project(mesh.matrixWorld))],
        median:true,lines:[]})
    }
    for(const link of mesh.userData.crossings??[])register(mesh,link,link.id,'crossing')
    for(const deck of mesh.userData.decks??[])register(mesh,{...deck,role:'bridge',layer:1},deck.id)
    const kind=mesh.material?.userData?.ground
    if(!kind||kind==='stripe')return
    meshes.push(mesh)
    const meta=mesh.userData.surface??{},group=mesh.parent
    const role=meta.role
    if(!role)throw Error(`Missing surface type ${kind} in ${group.name}`)
    const prefix=`${group.name}/${role}`,n=(counts.get(prefix)??0)+1
    counts.set(prefix,n)
    const id=meta.id??`${prefix}/${n}`
    // Survey identifiers follow the original construction, even when a strip
    // becomes part of a court. A parking aisle only describes circulation.
    const use=meta.use??(role==='parking'?'parking':undefined)
    const axes=meta.routes??(linear(role)&&meta.points?[meta]:[])
    const lines=axes.flatMap((r,i)=>{
      const kind=r.use??use
      if(hardstand(kind))return []
      return [register(group,r,r.id??(axes.length===1?id:`${id}/${i}`),kind)]
    })
    const rings=outline(mesh)
    sources.push({role,id,use,linkParts:meta.linkParts,material:mesh.material,rings,lines,generate:meta.generate,median:meta.median,landing:meta.landing})
  })
  if(terrain){
    const {water,islands,opening}=terrain.userData.terrain
    sources.push({role:'terrain',material:terrain.material,rings:[[[-4200,-4000],[4200,-4000],[4200,4000],[-4200,4000]]]})
    for(const ring of water)sources.push({role:'water',rings:[ring]})
    for(const ring of islands)sources.push({role:'island',material:terrain.material,rings:[ring]})
    sources.push({role:'opening',rings:[opening]})
  }
  for(const {name,ring} of footprints)sources.push({role:'building',id:name,rings:[ring]})
  snapLandings(routes,sources)
  const clipped=cutRoutes(routes,sources)
  const corners=turnSidewalks(clipped,sources)
  // Cut and turn the full pavement before separating individual kerb landings.
  for(const s of sources){
    for(const part of s.linkParts??[]){
      const r=s.lines[part-1]
      if(!r||r.role!=='sidewalk'||!r.original)throw Error(`Invalid kerb landing ${s.id} #${part}`)
      r.use='link'
    }
    if(s.use&&s.use!=='link'&&s.use!==s.role){
      // Reclassification must not close pavement openings in the planted beds.
      s.construction=s.role
      s.role=s.use
    }
    if(s.lines)s.lines=s.lines.filter(r=>!r.use)
  }
  return {sources,routes:clipped.filter(r=>!r.use),links:clipped.filter(r=>r.use),meshes,terrain,corners}
}

// Snapping a shore path onto a bridge must leave the deck axis and the surveyed
// shore envelope intact. Only accept contacts within the handrail opening.
function snapLandings(routes,sources){
  const bridges=routes.filter(r=>r.role==='bridge')
  for(const s of sources)for(const r of s.lines??[]){
    if(r.role!=='path'&&r.role!=='access')continue
    for(const start of [true,false]){
      const k=start?0:r.points.length-1,[x,z,w]=r.points[k],[u,v]=r.points[start?1:k-1]
      let nearest=Infinity,target
      for(const bridge of bridges)for(const i of [0,-1]){
        const [a,b]=bridge.points.at(i),[c,d]=bridge.points.at(i?-2:1)
        const len=Math.hypot(c-a,d-b),dx=(c-a)/len,dz=(d-b)/len
        const along=(x-a)*dx+(z-b)*dz,across=(x-a)*dz-(z-b)*dx
        if(Math.abs(across)>bridge.width/2||Math.abs(along)>w*.8||along<-.3*w)continue
        if((x-u)*dx+(z-v)*dz<.65*Math.hypot(x-u,z-v))continue
        const dist=Math.hypot(x-a,z-b)
        if(dist<nearest&&Math.hypot(u-a,v-b)>.1){nearest=dist;target=[a,b,w]}
      }
      if(target){r.points[k]=target;s.generate=false}
    }
  }
}

export function inside([x,z],rings){
  let hit=false
  for(const ring of rings){
    let [u,v]=ring.at(-1)
    for(const [a,b] of ring){
      if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))hit=!hit
      u=a;v=b
    }
  }
  return hit
}

// A sidewalk offset can cross the carriageway of a side street. End it at
// the actual kerb on each side, leaving crossings to the surveyed links.
function cutRoutes(routes,sources){
  const grid=spatialGrid(20),owners=new Map()
  for(const s of sources){
    for(const r of s.lines??[])owners.set(r,s)
    if(!motor(s.role)&&s.role!=='junction'&&s.role!=='building'&&s.role!=='green')continue
    const xs=s.rings[0].map(p=>p[0]),zs=s.rings[0].map(p=>p[1])
    grid.insert(s,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs))
  }
  return routes.flatMap(r=>{
    const source=owners.get(r)
    if(!source||r.role==='bridge')return [r]
    const parts=[],stops=[]
    let current,changed=false,cut
    for(let k=1;k<r.points.length;k++){
      const [x,z,w]=r.points[k-1],[a,b,h]=r.points[k],dx=a-x,dz=b-z
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/10)),near=new Set(),cuts=[0,1]
      const at=t=>[x+t*dx,z+t*dz,w+t*(h-w)]
      for(let i=0;i<=steps;i++){
        const [u,v]=at(i/steps)
        for(let l=-1;l<=1;l++)for(let j=-1;j<=1;j++)for(const s of grid.at(u+l*20,v+j*20)??[]){
          if(s!==source&&(s.role==='building'||r.role==='sidewalk'&&(s.role!=='green'||!source.landing)))near.add(s)
        }
      }
      for(const s of near)for(const ring of s.rings){
        let [u,v]=ring.at(-1)
        for(const [p,q] of ring){
          const d=dx*(q-v)-dz*(p-u)
          if(d){
            const t=((u-x)*(q-v)-(v-z)*(p-u))/d,m=((u-x)*dz-(v-z)*dx)/d
            if(t>0&&t<1&&m>=0&&m<=1)cuts.push(t)
          }
          u=p;v=q
        }
      }
      cuts.sort((i,j)=>i-j)
      for(let i=1;i<cuts.length;i++){
        const lo=cuts[i-1],hi=cuts[i]
        if(hi-lo<1e-9)continue
        const p=at((lo+hi)/2)
        const blocker=[...near].find(s=>inside(p,s.rings))
        if(blocker){
          cut={role:blocker.role,id:blocker.id}
          if(current)stops.at(-1)[1]=cut
          current=null;changed=true;continue
        }
        if(!current){
          current=[at(lo)];parts.push(current);stops.push([cut,null])
        }
        current.push(at(hi))
      }
    }
    if(!changed||!parts.length)return [r]
    const pieces=parts.map((points,i)=>({...r,id:i?`${r.id}#${i+1}`:r.id,points,original:r.id,
      stops:stops[i],trimmed:stops[i].map(Boolean),ends:[i?null:r.ends?.[0],i+1===parts.length?r.ends?.[1]:null]}))
    source.lines.splice(source.lines.indexOf(r),1,...pieces)
    return pieces
  })
}

// Two walks ending at each other's carriageway are one street corner. Their
// short overlapping tails would give a false four-way pedestrian junction.
function turnSidewalks(routes,sources){
  const byId=new Map(sources.filter(s=>s.lines?.length).map(s=>[s.id,s]))
  const ends=[],corners=[]
  for(const r of routes)if(r.role==='sidewalk'&&r.stops){
    for(const i of [0,1]){
      const stop=r.stops[i]
      if(!motor(stop?.role))continue
      const [x,z,w]=r.points.at(-i),p=r.points.at(i?-2:1)
      const length=Math.hypot(p[0]-x,p[1]-z)
      ends.push({r,i,stop,x,z,w,p,length,dx:(p[0]-x)/length,dz:(p[1]-z)/length})
    }
  }
  function join(end,arc){
    if(end.i)end.r.points.splice(-1,1,...arc)
    else end.r.points.splice(0,1,...arc.reverse())
    end.joined=true;end.r.stops[end.i]=null
  }
  for(const [i,a] of ends.entries())for(const b of ends.slice(i+1)){
    if(a.joined||b.joined||a.stop.id===b.stop.id||a.r.original===b.r.original||a.r.layer!==b.r.layer)continue
    const sin=a.dx*b.dz-a.dz*b.dx,cos=a.dx*b.dx+a.dz*b.dz
    if(Math.abs(sin)<.6)continue
    const x=b.x-a.x,z=b.z-a.z,t=(x*b.dz-z*b.dx)/sin,u=(x*a.dz-z*a.dx)/sin
    if(t<=0||u<=0||t>=a.length||u>=b.length||Math.abs(t*sin)>b.w/2+.4||Math.abs(u*sin)>a.w/2+.4)continue
    const side=byId.get(a.r.original),other=byId.get(b.r.original)
    if(!side||!other)continue
    const wa=byId.get(a.stop.id)?.lines[0]?.width,wb=byId.get(b.stop.id)?.lines[0]?.width
    if(!wa||!wb)continue
    const p=[a.x+t*a.dx,a.z+t*a.dz,(a.w+b.w)/2]
    const radius=Math.max(a.w,b.w,Math.min(wa,wb)*.42-p[2]/2)
    const available=(end,d)=>(end.length-d)*(end.r.points.length===2 ? .47 : .95)
    const setback=Math.min(radius*Math.abs(sin)/(1-cos),available(a,t),available(b,u))
    const arc=fillet(p,a,b,setback)
    if(arc.length<3)continue
    for(const [i,q] of arc.entries())q.push(a.w+(b.w-a.w)*i/(arc.length-1))
    const mid=Math.floor(arc.length/2)
    join(a,arc.slice(0,mid+1));join(b,arc.slice(mid).reverse())
    const edge=s=>band([a.p,...arc,b.p],w=>s*w/2).slice(1,-1)
    const outer=edge(1),inner=edge(-1)
    corners.push({roads:[a.stop.id,b.stop.id],edge:sin>0?outer:inner})
    for(const [start,end,owner] of [[0,mid+1,side],[mid,arc.length,other]]){
      sources.push({role:'sidewalk',turn:true,id:`corner/${a.r.id}/${b.r.id}/${start}`,material:owner.material,
        rings:[[...outer.slice(start,end),...inner.slice(start,end).reverse()]]})
    }
  }
  return corners
}

// Intersect the local junction envelope with the inward half-plane of each arm.
// The resulting stations also cut the mainline, so a branch has no internal end cap.
function envelope([x,z],arms){
  const radius=Math.max(...arms.map(a=>a.width))*.82
  let ring=Array.from({length:24},(_,i)=>[x+radius*Math.cos(i*Math.PI/12),z+radius*Math.sin(i*Math.PI/12)])
  for(const {dx,dz,length} of arms){
    const setback=Math.min(radius*.93,length*.48)
    const side=p=>(p[0]-x)*dx+(p[1]-z)*dz-setback
    const next=[]
    let a=ring.at(-1),u=side(a)
    for(const b of ring){
      const v=side(b)
      if(u*v<0)next.push([a[0]+(b[0]-a[0])*u/(u-v),a[1]+(b[1]-a[1])*u/(u-v)])
      if(v<=0)next.push(b)
      a=b;u=v
    }
    ring=next
  }
  return ring
}

function fillet([x,z],a,b,setback){
  const handle=arm=>[x+arm.dx*setback*3,z+arm.dz*setback*3]
  return soften([handle(a),[x,z],handle(b)],setback).slice(1,-1)
}

// Meet the offset tangents, then inscribe a circular return in the available
// distance to the next node. The centreline and both road widths stay fixed.
function corner(j,a,b,vehicle,surfaces,corners){
  const left=surfaces.get(a.edge.route),right=surfaces.get(b.edge.route)
  if(!left||!right||left===right||left.role==='parking'||right.role==='parking')return
  if(!vehicle&&(!left.generate||!right.generate||left.material!==right.material||
    !['path','access'].includes(left.role)||!['path','access'].includes(right.role)))return
  const sin=a.dx*b.dz-a.dz*b.dx,cos=a.dx*b.dx+a.dz*b.dz
  if(sin<.3||cos>.7)return
  const t=(b.width+a.width*cos)/(2*sin),u=(a.width+b.width*cos)/(2*sin)
  if(t<0||u<0)return
  // The road and the two walking widths must use the very same tangent arc,
  // especially if the short leg changes direction just beyond the junction.
  if(vehicle)for(const {roads,edge} of corners){
    if(!roads.includes(left.id)||!roads.includes(right.id))continue
    const [u,v]=edge[Math.floor(edge.length/2)],x=u-j.point[0],z=v-j.point[1]
    if(a.dx*z>a.dz*x&&x*b.dz>z*b.dx&&Math.hypot(x,z)<2*Math.max(a.width,b.width)){
      return {role:'junction',material:left.material,rings:[[j.point,...edge]],junction:j}
    }
  }
  const radius=Math.min(a.width,b.width)*(vehicle ? .42 : .18)
  const setback=Math.min(radius*sin/(1-cos),a.length*.48-t,b.length*.48-u)
  if(setback<.06)return
  const x=j.point[0]+a.dx*t-a.dz*a.width/2,z=j.point[1]+a.dz*t+a.dx*a.width/2
  const arc=fillet([x,z],a,b,setback)
  if(arc.length<3)return
  return {role:vehicle?'junction':'path',material:left.material,rings:[[j.point,...arc]],junction:j}
}

export function junctionPlans(graph,sources,corners=[]){
  const edges=new Map(graph.edges.map(e=>[e.id,e]))
  const chains=Map.groupBy(graph.edges,e=>e.route)
  const surfaces=new Map()
  for(const s of sources)for(const route of s.lines??[]){
    surfaces.set(route.id,s)
    const chain=chains.get(route.id)
    if(!chain)continue
    // Generate the full ribbon once, retaining the offset vertices at a bend.
    const path=chain.flatMap((e,i)=>i?e.points.slice(1):e.points)
    if(s.generate&&s.lines.length===1&&!route.original){
      // A split on a straight has no bearing change. Keep its node on the axis
      // without adding an independently rounded vertex on each shared kerb.
      const outline=path.filter(([x,z,w],i)=>{
        if(!i||i===path.length-1)return true
        const [a,b,c]=path[i-1],[u,v,h]=path[i+1]
        const t=Math.hypot(x-a,z-b)/Math.hypot(u-a,v-b)
        return !(t<1&&Math.hypot(a+(u-a)*t-x,b+(v-b)*t-z,c+(h-c)*t-w)<1e-7)
      })
      s.rings[0]=band(outline,w=>w/2,w=>-w/2)
    }
    route.points=path
  }
  for(const j of graph.junctions){
    const arms=[]
    for(const id of j.edges){
      const edge=edges.get(id),points=edge.from===j.id?edge.points:edge.points.slice().reverse()
      const [x,z,width]=points[0]
      let length=0,dir
      for(let i=1;i<points.length;i++){
        const [u,v]=points[i],prev=points[i-1]
        length+=Math.hypot(u-prev[0],v-prev[1])
        const d=Math.hypot(u-x,v-z)
        if(!dir&&d>1e-6)dir={dx:(u-x)/d,dz:(v-z)/d}
      }
      if(dir)arms.push({...dir,width,length,edge})
    }
    if(!arms.length)continue
    const vehicle=motor(arms[0].edge.role)
    sources.push({role:'cut',junction:j,rings:[envelope(j.point,arms)]})
    arms.sort((a,b)=>Math.atan2(a.dz,a.dx)-Math.atan2(b.dz,b.dx))
    for(let i=0;i<arms.length;i++){
      const patch=corner(j,arms[i],arms[(i+1)%arms.length],vehicle,surfaces,corners)
      if(patch)sources.push({...patch,id:`return/${j.id}/${i}`})
    }
  }
  // An arrival court is an area, so its connections have a throat on the
  // incoming edge rather than a fictitious centreline across the whole square.
  const courts=sources.filter(s=>s.role==='parking'||hardstand(s.role))
  const carriageways=sources.filter(s=>motor(s.role)||s.role==='junction'&&s.material?.userData.ground==='road')
  for(const n of graph.nodes){
    if(n.edges.length!==1)continue
    const e=edges.get(n.edges[0]),road=surfaces.get(e.route)
    if(!road||e.role==='sidewalk'||e.role==='bridge')continue
    const end=e.from===n.id?0:1,route=road.lines.find(r=>r.id===e.route)
    if(route.stops?.[end]?.role==='building')continue
    const tip=e.points.at(-end),[x,z,w]=tip,[a,b,h]=e.points.at(end?-2:1)
    const length=Math.hypot(x-a,z-b),dx=(x-a)/length,dz=(z-b)/length
    const point=(t,u)=>[x+dx*t-dz*u,z+dz*t+dx*u]
    const court=courts.find(c=>c!==road&&inside(point(.04,0),c.rings)&&inside(point(.04,w*.18),c.rings)&&inside(point(.04,-w*.18),c.rings))
    if(!court)continue
    // A forecourt outline may continue underneath a driveway. Terminate an
    // unmarked footway at the actual asphalt edge, never on the hidden court.
    if(!motor(e.role)&&!route.ends?.[end]){
      const asphalt=p=>carriageways.some(s=>inside(p,s.rings))
      if(asphalt(point(.04,0))){
        const limit=Math.min(w/2,length*.9)
        if(asphalt(n.point)&&!asphalt(point(-limit,0))){
          let lo=0,hi=limit
          while(hi-lo>1e-6){
            const mid=(lo+hi)/2
            if(asphalt(point(-mid,0)))lo=mid
            else hi=mid
          }
          n.point=point(-hi,0)
          tip.splice(0,3,...n.point,w+(h-w)*hi/length)
        }
        continue
      }
    }
    const half=w/2,d=Math.min(half,length*.48)
    const j={...n,kind:e.role==='access'?'entry':'plaza',receiving:court.id}
    sources.push({role:'cut',junction:j,
      rings:[[point(-d,-half),point(-d,half),point(0,half),point(d,.75*w),point(d,-.75*w),point(0,-half)]]})
  }
}

// A protected island is a hole in the vehicle corridor. A flush walk opens a kerb.
// Finish is only a tie-break within an already compatible functional area.
const priorities={terrain:0,water:1,island:2,soil:5,plaza:15,courtyard:14,paving:14,parking:18,apron:20,kerb:25,sidewalk:30,
  path:40,access:42,inlay:45,green:35,bridge:60,internal:65,branch:66,main:67,junction:68,building:100,opening:101}
export function rank(s){
  const m=s.material
  // Reserve the walking width around a corner before adding its car fillet.
  // Neither may displace the measured carriageway or a protected island.
  if(s.turn)return 64
  if(s.junction&&s.role==='junction')return 63
  if(s.median)return s.role==='inlay'?91:s.role==='green'?90:89
  if(s.role==='junction'&&m?.userData.ground==='concrete')return 43
  if(s.role==='inlay'&&m?.userData.ground==='stone'&&!m.name.startsWith('人文大道·'))return 46
  if(s.landing)return 44
  if(m?.name.startsWith('人文大道·')){
    if(m.userData.ground==='stone')return 75
    if(m.userData.ground==='brick')return 74
    return m.userData.ground==='granite'?52:51
  }
  if(m?.name==='教学区 · 路缘内草坪')return 53
  if(m?.userData.ground==='thirdWalk')return 47
  if(s.id==='mall')return 12
  return priorities[s.construction??s.role]+(m?.userData.ground==='pave' ? .1 : 0)
}

export function ownership(active){
  let best,field
  for(const s of active){
    if(s.role==='cut')continue
    if(!best||s.rank>best.rank||s.rank===best.rank&&s.id<best.id)best=s
    if(!s.construction&&hardstand(s.role)&&(!field||s.rank>field.rank||s.rank===field.rank&&s.id<field.id))field=s
  }
  // A former walk within a larger paved area inherits that area's finish.
  if(field&&best.construction&&hardstand(best.role)&&best.rank<priorities.inlay)return field
  return best
}
