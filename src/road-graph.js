// Distances are in plan units. GAP covers survey error, EPS only roundoff.
const GAP=.2,EPS=1e-7
const vehicle=new Set(['main','branch','internal'])
const cross=(x,z,u,v)=>x*v-z*u
const dot=(x,z,u,v)=>x*u+z*v
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const widthAt=(s,t)=>s.a[2]+(s.b[2]-s.a[2])*t/s.length
const pointAt=(s,t)=>[s.a[0]+s.x*t,s.a[1]+s.z*t,widthAt(s,t)]
function segment(r,i,a,b){
  const length=distance(a,b)
  return {r,i,a,b,length,x:(b[0]-a[0])/length,z:(b[1]-a[1])/length,
    left:Math.min(a[0],b[0]),right:Math.max(a[0],b[0]),top:Math.min(a[1],b[1]),bottom:Math.max(a[1],b[1])}
}
const boundsOverlap=(a,b)=>b.left<=a.right+EPS&&a.left<=b.right+EPS&&b.top<=a.bottom+EPS&&a.top<=b.bottom+EPS

function segments(roads){
  const out=[]
  for(const r of roads){
    r.segments=[]
    for(let i=0;i<r.points.length-1;i++){
      const s={...segment(r,i,r.points[i],r.points[i+1]),cuts:[]}
      r.segments.push(s)
      out.push(s)
    }
  }
  return out
}

function compatible(a,b){
  if(a.vehicle!==b.vehicle)return false
  // A raised footbridge can land on a ground-level pedestrian route.
  return a.layer===b.layer||a.bridge!==b.bridge&&(a.bridge?b.layer:a.layer)===0
}

function usable(s,t){
  return !s.r.bridge||s.i===0&&t<=EPS||s.i===s.r.segments.length-1&&t>=s.length-EPS
}

function onSegment(s,p){
  const dx=p[0]-s.a[0],dz=p[1]-s.a[1],t=dot(dx,dz,s.x,s.z)
  return t>=-EPS&&t<=s.length+EPS&&Math.abs(cross(dx,dz,s.x,s.z))<=EPS&&usable(s,t)
}

// Project along the approach tangent. An existing contact locks the end,
// except that two coincident approaches may need the same overshoot trimmed.
function approach(r,start,lines,landings){
  const own=start?r.segments[0]:r.segments.at(-1),p=start?own.a:own.b
  const x=start?-own.x:own.x,z=start?-own.z:own.z
  const tip={r,start,p,x,z,best:0}
  let best=Infinity,point,trim=false,shared=false,lastCross=Infinity
  for(const s of lines){
    if(s===own||!compatible(r,s.r))continue
    const dx=p[0]-s.a[0],dz=p[1]-s.a[1]
    const along=dot(dx,dz,s.x,s.z),offset=cross(dx,dz,s.x,s.z),sin=cross(x,z,s.x,s.z)
    if(Math.abs(offset)<=EPS&&along>=-EPS&&along<=s.length+EPS&&usable(s,along)){
      if(Math.abs(sin)>EPS||along<=EPS||along>=s.length-EPS||s.r===r)return tip
      shared=true
      continue
    }
    if(Math.abs(sin)<1e-12)continue
    const d=-offset/sin,t=along+d*dot(x,z,s.x,s.z)
    if(t< -EPS||t>s.length+EPS||!usable(s,t))continue
    if(s.r.bridge&&s.r.layer!==r.layer&&landings.has(t<=EPS?s.a:s.b))continue
    if(d<0)lastCross=Math.min(lastCross,-d)
    if(s.r===r||Math.abs(d)>=best||Math.abs(d)<=EPS)continue
    const half=widthAt(s,t)/2
    // A short surveyed tail entirely within a through carriageway is not
    // a fourth arm, even on a skew merge. Keep a real link with both ends inside.
    if(r.vehicle&&d<0&&-d<=half&&-d<own.length-EPS&&Math.abs(sin)>EPS&&
      (r.points.length>2||(own.length+d)*Math.abs(sin)>half+GAP)){
      trim=true;best=-d;point=pointAt(s,t)
      point[2]=widthAt(own,start?-d:own.length+d)
      continue
    }
    if(Math.abs(sin)<Math.SQRT1_2-EPS)continue
    if(Math.abs(d)>GAP+EPS&&(Math.abs(sin)<Math.sqrt(.75)-EPS||Math.abs(offset)>half+GAP+EPS))continue
    // Keep a crossing when both ends lie inside the receiver or when
    // trimming would lose a third or more of the terminal segment.
    if(d<0&&(r.bridge||s.r.bridge||-d>=own.length/3||(own.length+d)*Math.abs(sin)<=half+GAP))continue
    trim=d<0
    best=Math.abs(d)
    point=pointAt(s,t)
    if(trim)point[2]=widthAt(own,start?-d:own.length+d)
  }
  if(shared&&!trim||trim&&best>lastCross+EPS)return tip
  return {...tip,best,point,trim}
}

function project(roads){
  const lines=segments(roads),tips=[],landings=new Set()
  for(const r of roads)if(r.bridge)for(const p of [r.points[0],r.points.at(-1)]){
    if(lines.some(s=>s.r!==r&&s.r.layer===r.layer&&compatible(r,s.r)&&onSegment(s,p)))landings.add(p)
  }
  for(const r of roads){
    if(distance(r.points[0],r.points.at(-1))<=EPS)continue
    if(!r.trimmed?.[0])tips.push(approach(r,true,lines,landings))
    if(!r.trimmed?.[1])tips.push(approach(r,false,lines,landings))
  }
  // Two short approaches can miss each other beyond both finite segments.
  for(let i=0;i<tips.length;i++)for(let j=i+1;j<tips.length;j++){
    const a=tips[i],b=tips[j]
    if(a.r===b.r||!compatible(a.r,b.r)||a.trim||b.trim)continue
    if(a.r.layer!==b.r.layer&&(landings.has(a.p)||landings.has(b.p)))continue
    const d=distance(a.p,b.p)
    if(d<=EPS||d>2*GAP+EPS)continue
    const dx=b.p[0]-a.p[0],dz=b.p[1]-a.p[1],sin=cross(a.x,a.z,b.x,b.z)
    if(d<=GAP+EPS&&dot(dx,dz,a.x,a.z)>.98*d&&dot(dx,dz,b.x,b.z)<-.98*d){
      if(d<Math.max(a.best,b.best)&&!(a.point||b.point)){
        const [move,fixed]=a.best>b.best?[a,b]:[b,a]
        move.point=fixed.p
        move.best=fixed.best=0
      }
    }else if(Math.abs(sin)>=Math.SQRT1_2-EPS){
      const u=cross(dx,dz,b.x,b.z)/sin,v=cross(dx,dz,a.x,a.z)/sin
      if(u>EPS&&v>EPS&&u<=GAP+EPS&&v<=GAP+EPS&&u<a.best&&v<b.best){
        a.point=b.point=[a.p[0]+a.x*u,a.p[1]+a.z*u]
        a.best=b.best=0
      }
    }
  }
  for(const {r,start,p,point,trim} of tips)if(point){
    if(trim){
      r.points[start?0:r.points.length-1]=point
      continue
    }
    const end=[point[0],point[1],p[2]]
    if(start)r.points.unshift(end)
    else r.points.push(end)
  }
}

// Keep each route's width on its own station. Union stations only at an
// actual contact so coincident points on unrelated decks stay independent.
function station(s,t){
  if(t<=EPS)return s.r.stations[s.i]
  if(t>=s.length-EPS)return s.r.stations[s.i+1]
  let k=s.cuts.find(c=>Math.abs(c.t-t)<=EPS)
  if(!k)s.cuts.push(k={t,p:pointAt(s,t),layer:s.r.layer})
  return k
}
function root(k){
  while(k.parent)k=k.parent
  return k
}
function connect(a,u,b,v){
  if(!usable(a,u)||!usable(b,v))return
  const p=root(station(a,u)),q=root(station(b,v))
  if(p===q||p.layer!==undefined&&q.layer!==undefined&&p.layer!==q.layer)return
  if(p.deck!==undefined&&q.deck!==undefined&&p.deck!==q.deck)return
  p.layer=q.layer=p.layer??q.layer
  p.deck=q.deck=p.deck??q.deck
  p.degree=q.degree=(p.degree??(p.stop?1:2))+(q.degree??(q.stop?1:2))
  p.stop=q.stop=true
  if(p.t!==undefined&&q.t===undefined)p.parent=q
  else q.parent=p
}

function intersect(a,b,hit,overlap){
  const dx=b.a[0]-a.a[0],dz=b.a[1]-a.a[1],sin=cross(a.x,a.z,b.x,b.z)
  const adjacent=a.r===b.r&&Math.abs(a.i-b.i)===1
  if(Math.abs(sin)*Math.max(a.length,b.length)>EPS){
    if(adjacent)return
    // Avoid dividing cancellation noise by a shallow crossing angle.
    if(distance(a.a,b.a)<=EPS)return hit(0,0)
    if(distance(a.a,b.b)<=EPS)return hit(0,b.length)
    if(distance(a.b,b.a)<=EPS)return hit(a.length,0)
    if(distance(a.b,b.b)<=EPS)return hit(a.length,b.length)
    const u=cross(dx,dz,b.x,b.z)/sin,v=cross(dx,dz,a.x,a.z)/sin
    if(u>=-EPS&&u<=a.length+EPS&&v>=-EPS&&v<=b.length+EPS)hit(u,v)
    return
  }
  if(Math.abs(cross(dx,dz,a.x,a.z))>EPS)return
  const t=dot(dx,dz,a.x,a.z),sign=dot(a.x,a.z,b.x,b.z),end=t+sign*b.length
  const lo=Math.max(0,Math.min(t,end)),hi=Math.min(a.length,Math.max(t,end))
  if(hi<lo-EPS||adjacent&&hi-lo<=EPS)return
  hit(lo,(lo-t)*sign)
  if(hi-lo<=EPS)return
  hit(hi,(hi-t)*sign)
  overlap?.((lo+hi)/2)
}

function split(roads){
  for(const r of roads)r.stations=r.points.map((p,i)=>({p,layer:r.bridge?undefined:r.layer,
    deck:r.bridge?r.layer:undefined,stop:i===0||i===r.points.length-1}))
  const lines=segments(roads)
  lines.sort((a,b)=>a.left-b.left)
  const landings=[]
  for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
    const a=lines[i],b=lines[j]
    if(b.left>a.right+EPS)break
    if(!boundsOverlap(a,b)||!compatible(a.r,b.r))continue
    intersect(a,b,(u,v)=>{
      // At a coincident landing, prefer the bridge's own level regardless of sweep order.
      if(a.r.layer!==b.r.layer)landings.push([a,u,b,v])
      else connect(a,u,b,v)
    })
  }
  for(const contact of landings)connect(...contact)
}

const toward=(e,id)=>e.from===id?e.points[1]:e.points.at(-2)
const otherEnd=(e,id)=>e.from===id?e.to:e.from
const endWidth=(e,id)=>(e.from===id?e.points[0]:e.points.at(-1))[2]
const edgeLength=e=>e.points.slice(1).reduce((sum,p,i)=>sum+distance(e.points[i],p),0)
const fixedEnd=(r,i)=>r.ends?.[i]||r.trimmed?.[i]&&r.stops?.[i]?.role!=='junction'
const paired=(arms,a)=>arms.some(b=>b!==a&&b.route===a.route)

function staysSplit(edges,updates,move,compatibleEdge){
  const parts=[],changed=[]
  for(const e of edges){
    if(!compatibleEdge(e))continue
    const line=updates.get(e)??e,last=line.points.length-2
    for(let i=0;i<=last;i++){
      const s=segment(line,i,line.points[i],line.points[i+1])
      parts.push(s)
      if(line!==e&&(i===0&&e.from===move||i===last&&e.to===move))changed.push(s)
    }
  }
  const end=(s,t)=>s.i===0&&t<=EPS?s.r.from:s.i===s.r.points.length-2&&t>=s.length-EPS?s.r.to:undefined
  for(const a of changed)for(const b of parts){
    if(a===b||!boundsOverlap(a,b))continue
    let valid=true
    intersect(a,b,(u,v)=>{
      if(a.r===b.r&&(a.i+1===b.i&&u>=a.length-EPS&&v<=EPS||b.i+1===a.i&&v>=b.length-EPS&&u<=EPS))return
      const from=end(a,u),to=end(b,v)
      if(b.r.role==='bridge'&&to===undefined)return
      if(!from||from!==to)valid=false
    },()=>{valid=false})
    if(!valid)return false
  }
  return true
}

function cleanShortEdges(nodes,edges,roads){
  const routes=new Map(roads.map(r=>[r.id,r])),byId=new Map(nodes.map(n=>[n.id,n]))
  const links=new Map(nodes.map(n=>[n.id,[]])),removed=new Set()
  for(const e of edges){
    links.get(e.from).push(e)
    links.get(e.to).push(e)
  }
  const eligible=list=>list.every(e=>e.role!=='bridge'&&e.layer===list[0].layer)
  function remove(e){
    removed.add(e)
    for(const id of [e.from,e.to])links.set(id,links.get(id).filter(a=>a!==e))
  }
  const short=edges.map(e=>[e,edgeLength(e)]).filter(([e,l])=>e.from!==e.to&&l<=Math.max(GAP,e.role==='sidewalk'?e.points[0][2]/2:0)+EPS).sort((a,b)=>a[1]-b[1])
  const tails=[]
  for(const [e,length] of short){
    const tip=links.get(e.from).length===1?e.from:e.to,join=otherEnd(e,tip)
    const arms=links.get(join),route=routes.get(e.route),end=tip===e.from?0:1
    if(links.get(tip).length!==1||arms.length<3||!eligible(arms))continue
    const stop=route.stops?.[end]?.role
    const kerb=e.role==='sidewalk'&&(stop==='junction'||vehicle.has(stop))&&!route.ends?.[end]&&length<=endWidth(e,tip)/2
    if(!kerb&&(fixedEnd(route,end)||length>GAP+EPS))continue
    const continuation=arms.find(a=>a!==e&&a.route===e.route)
    if(!continuation||edgeLength(continuation)<=GAP)continue
    const receivers=arms.filter(a=>a.route!==e.route)
    // A dangling tail inside a through road's width is part of the junction.
    if(receivers.some(a=>(paired(receivers,a)||kerb)&&e.points.every(p=>distance(p,byId.get(join).point)<=endWidth(a,join)/2)))tails.push(e)
  }
  for(const e of tails)remove(e)

  for(const [e,length] of short){
    if(length>GAP/4+EPS)break
    if(removed.has(e)||e.from===e.to||edgeLength(e)>GAP/4+EPS)continue
    for(const move of [e.from,e.to]){
      const keep=otherEnd(e,move),near=links.get(move).filter(a=>a!==e),far=links.get(keep).filter(a=>a!==e)
      if(near.length!==2||far.length<2||!eligible([e,...near,...far]))continue
      const p=byId.get(move).point,q=byId.get(keep).point
      const branch=near.find(a=>a.route!==e.route)
      if(!branch||!near.some(a=>a.route===e.route)||fixedEnd(routes.get(branch.route),branch.from===move?0:1))continue
      const u=toward(branch,move)
      // The extra junction must be a terminal feeding an arm of a through route.
      if(!far.some(a=>{
        const v=toward(a,keep)
        return a.route!==e.route&&paired(far,a)&&length<=endWidth(a,keep)/2&&
          dot(u[0]-p[0],u[1]-p[1],v[0]-q[0],v[1]-q[1])>.98*distance(u,p)*distance(v,q)
      }))continue
      const updates=new Map()
      for(const a of near){
        if(a.from===a.to||otherEnd(a,move)===keep||distance(q,toward(a,move))<=EPS)break
        const points=a.points.slice(),i=a.from===move?0:points.length-1
        points[i]=[...q,points[i][2]]
        updates.set(a,{...a,points,from:a.from===move?keep:a.from,to:a.to===move?keep:a.to})
      }
      if(updates.size!==near.length||!staysSplit(edges,updates,move,
        a=>a!==e&&!removed.has(a)&&compatible(routes.get(e.route),routes.get(a.route))))continue
      remove(e)
      for(const [a,update] of updates)Object.assign(a,update)
      links.get(keep).push(...near)
      links.set(move,[])
      break
    }
  }
  return {nodes:nodes.filter(n=>links.get(n.id).length),edges:edges.filter(e=>!removed.has(e))}
}

function kind(arms){
  if(arms.length<3)return
  if(arms.length>4)return 'multi'
  if(arms.length===4)return 'cross'
  let opposite=1,branch,through=false
  for(let i=0;i<3;i++){
    const a=arms[(i+1)%3],b=arms[(i+2)%3]
    const d=Math.cos(a.angle-b.angle)
    const sameRoute=d<=-Math.sqrt(.75)&&a.routes.some(id=>b.routes.includes(id))
    if(sameRoute&&!through||sameRoute===through&&d<opposite){opposite=d;branch=i;through=sameRoute}
  }
  if(opposite> -Math.sqrt(.75))return 'Y'
  const side=arms[branch]
  if(arms.some(a=>a!==side&&Math.cos(a.angle-side.angle)>Math.SQRT1_2))return side.start?'diverge':'merge'
  return 'T'
}

export function roadGraph(routes){
  const nodes=[],edges=[],junctions=[],roads=[]
  for(const {id,role,layer=0,width,points:source,trimmed,stops,ends} of [...routes].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
    const points=[]
    for(const [x,z,w=width] of source){
      if(![x,z,w].every(Number.isFinite)||w<0)throw new TypeError(`Invalid road station on ${id}`)
      if(!points.length||distance(points.at(-1),[x,z])>EPS)points.push([x,z,w])
    }
    if(points.length<2)continue
    roads.push({id,role,layer,points,trimmed,stops,ends,vehicle:vehicle.has(role),bridge:role==='bridge'})
  }
  project(roads)
  split(roads)
  const arms=new Map()
  function node(k){
    const ref=root(k)
    if(!ref.node){
      ref.node={id:`n${nodes.length}`,point:ref.p.slice(0,2),edges:[]}
      nodes.push(ref.node)
      arms.set(ref.node,[])
    }
    return ref.node
  }
  function attach(n,e,p,start){
    n.edges.push(e.id)
    // A shared span contributes a single physical arm.
    const angle=Math.atan2(p[1]-n.point[1],p[0]-n.point[0]),list=arms.get(n)
    const existing=list.find(a=>Math.cos(a.angle-angle)>1-1e-12)
    if(existing)existing.routes.push(e.route)
    else list.push({angle,start,routes:[e.route]})
  }
  function edge(r,from,to,points){
    const id=`e${edges.length}`
    edges.push({id,route:r.id,from:from.id,to:to.id,points,role:r.role,layer:r.layer})
  }
  for(const r of roads){
    let from=node(r.stations[0]),points=[[...from.point,r.points[0][2]]]
    for(const s of r.segments){
      s.cuts.sort((a,b)=>a.t-b.t)
      for(const k of [...s.cuts,r.stations[s.i+1]]){
        if(!k.stop){points.push(k.p);continue}
        const to=node(k)
        points.push([...to.point,k.p[2]])
        // Give both arms of a returning loop distinct ids at a junction.
        if(from===to&&root(k).degree>2&&points.length>2){
          const mid=Math.floor(points.length/2),anchor=node({p:points[mid]})
          edge(r,from,anchor,points.slice(0,mid+1))
          from=anchor
          points=points.slice(mid)
        }
        edge(r,from,to,points)
        from=to
        points=[points.at(-1)]
      }
    }
  }
  const cleaned=cleanShortEdges(nodes,edges,roads),byId=new Map(cleaned.nodes.map(n=>[n.id,n]))
  for(const e of cleaned.edges){
    attach(byId.get(e.from),e,e.points[1],true)
    attach(byId.get(e.to),e,e.points.at(-2),false)
  }
  for(const n of cleaned.nodes){
    const type=kind(arms.get(n))
    if(type)junctions.push({...n,kind:type})
  }
  return {...cleaned,junctions}
}
