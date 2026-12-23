import * as T from 'three'
import {surface,planGeometry,spatialGrid} from './kit.js'
import {groundSurfaces} from './ground-surfaces.js'
import {METRES} from './scale.js'
import {arcSteps} from './ground-lines.js'

// One period is in metres. Use the same grain and joint widths on long
// streets, triangular corners and the small slabs of the residential courts.
export function groundMaterials(){
  function finish(kind,name,map,period,color=0xffffff){
    const m=surface(color,map)
    m.name=name;m.userData.ground=kind;m.userData.tile=METRES/period
    return m
  }
  const {road,pave,brick,stone,thirdWalk,granite,concrete,earth,lawn}=groundSurfaces(finish)
  // A sloped threshold uses the plaza's tile grid but keeps its own height profile.
  const raisedStone=stone.clone()
  raisedStone.onBeforeCompile=stone.onBeforeCompile
  raisedStone.customProgramCacheKey=stone.customProgramCacheKey
  delete raisedStone.userData.ground
  const stripe=finish('stripe','交通标线',null,1,0xdad8cc)
  const yellow=finish('stripe','道路分界线',null,1,0xe5b44e)
  for(const paint of [stripe,yellow]){
    // At shallow angles the narrow crosswalk triangles can round to the
    // same depth as the road. Bias the paint without lifting it off the slab.
    paint.polygonOffset=true
    paint.polygonOffsetUnits=-6
  }

  // Local district builders use these palette entries on their ground slabs.
  // Reassign just those pieces before batching, never shared wall materials.
  const palette=new Map()
  for(const [m,values] of [
    [road,'777e80 777e7e 787b7a 7c807f 949597 777e7f'],
    [stone,'c9c3b4 c7c4b8 d1c6b0 d1c3ac c4b8a7'],
    [pave,'cbc5b9 c5bfae c9c4b9 c1b9ab cbbeac'],
    [concrete,'b3b5af cbc8bf b5b3ac b9b6ad c0b9ad aaa99d b8b6aa a4aba7 bfbeb8'],
    [earth,'a98a62'],[lawn,'71874c'],[brick,'b26b53'],[stripe,'ede7d7']
  ])for(const code of values.split(' '))palette.set(parseInt(code,16),m)
  function district(group){
    const mapped=/^(天佑斋[南北]区|东区|东大门|北门|综合楼|校园边界|体育区步道|南门片区地面|湖岸栈道)/.test(group.name)
    for(const part of group.children){
      if(part.userData.raisedStone){part.material=raisedStone;continue}
      const meta=part.userData.surface
      if(meta&&part.material?.userData.plain&&part.geometry.type==='BoxGeometry'&&['green','kerb'].includes(meta.role)&&
        (part.scale.y>.24||part.position.y>.06||part.material.color.getHex()===0xbab5a5)){
        // Keep the sides and cap of physical retaining walls and raised beds.
        part.updateMatrix()
        const ring=[[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]].map(([u,v])=>{
          const p=new T.Vector3(u,0,v).applyMatrix4(part.matrix)
          return [p.x,p.z]
        })
        group.userData.reserves??=[]
        group.userData.reserves.push({role:meta.role,ring})
        continue
      }
      if(!mapped&&!meta)continue
      if(!part.material?.userData.plain||part.position.y>.06||part.position.y<-.16)continue
      const m=palette.get(part.material.color.getHex())
      if(part.geometry.type==='BoxGeometry'&&(part.scale.y>.24||m!==stripe&&Math.min(part.scale.x,part.scale.z)<.35))continue
      if(m)part.material=m
    }
  }
  return {road,pave,brick,stone,thirdWalk,granite,concrete,earth,lawn,stripe,yellow,district}
}

// Neighbouring bands share exactly the same vertices at each bend. Distances
// can be functions of the measured width to follow a taper or a turn pocket.
export function band(points,from,to){
  const normals=points.slice(1).map(([x,z],i)=>new T.Vector2(points[i][1]-z,x-points[i][0]).normalize())
  const edge=d=>points.map(([x,z],i)=>{
    const n=normals[i]??normals[i-1],bisector=n.clone().add(normals[i-1]??n).normalize()
    const distance=typeof d==='function'?d(points[i][2],i):d
    bisector.multiplyScalar(distance/Math.max(.45,bisector.dot(n)))
    return [x+bisector.x,z+bisector.y]
  })
  return to===undefined?edge(from):[...edge(from),...edge(to).reverse()]
}
export function roadEdge(line,side,extra=0){
  return band(line,w=>side*(w/2+extra))
}
export function ribbon(points,width,offset=0){
  return band(points,offset+width/2,offset-width/2)
}

// Trim each corner on its two tangents. Do not move end points where
// another walk, a dropped kerb or a bridge meets this outline.
export function soften(points,trim,closed=false){
  const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
  points=points.filter((p,i)=>!i||!same(p,points[i-1]))
  if(closed&&points.length>1&&same(points[0],points.at(-1)))points.pop()
  // Leave a longer straight between the mitres of offset paths.
  const limit=closed ? .48 : .47
  const n=points.length,result=[]
  if(n<3)return points
  for(let i=0;i<n;i++){
    const p=points[i]
    if(!closed&&(i===0||i===n-1)){result.push(p);continue}
    const a=points[(i+n-1)%n],b=points[(i+1)%n]
    const ax=a[0]-p[0],az=a[1]-p[1],bx=b[0]-p[0],bz=b[1]-p[1]
    const u=Math.hypot(ax,az),v=Math.hypot(bx,bz)
    const half=Math.atan2(Math.abs(ax*bz-az*bx),-ax*bx-az*bz)/2
    if(half<Math.PI/200){result.push(p);continue}
    // Match the old quadratic midpoint on outlines, keep the full radius on paths.
    const setback=typeof trim==='function'?trim(p):trim
    const d=Math.min(setback,u*limit,v*limit)*(closed?Math.cos(half/2)**2:1)
    const radius=d/Math.tan(half)
    if(d<.04||radius<.01){result.push(p);continue}
    const steps=arcSteps(radius,half*2)
    // Squared half-chord ratios give the exact circle in the two tangent directions.
    const sine=Math.sin(half),weight=t=>(Math.sin(half*t)/sine)**2
    for(let j=0;j<=steps;j++){
      const t=j/steps,q=weight(1-t)*d/u,r=weight(t)*d/v
      const point=[p[0]+ax*q+bx*r,p[1]+az*q+bz*r]
      if(!closed&&p[2]!==undefined)point.push(p[2]+((a[2]??p[2])-p[2])*q+((b[2]??p[2])-p[2])*r)
      result.push(point)
    }
  }
  return result
}
export const roundPaving=(outline,trim)=>soften(outline,trim,true)

// A short-lived spatial index for street furniture and planting. Include the
// actual turning aprons and side streets, which have no traffic centreline.
export function pavingClearance(...roots){
  const meshes=[]
  function collect(o){
    if(o.material?.userData?.ground==='road'||o.userData.walkway)meshes.push(o)
  }
  for(const root of roots)root.traverse(collect)
  return pavingCoverage(meshes)
}

export function topFaces(mesh,emit){
  mesh.updateWorldMatrix(true,false)
  const {index,attributes:{position}}=mesh.geometry
  const pts=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld))
  for(let i=0;i<index.count;i+=3){
    const a=pts[index.getX(i)],b=pts[index.getX(i+1)],c=pts[index.getX(i+2)]
    const area=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)
    if(area>0)emit(a,b,c,area)
  }
}

export function pavingCoverage(meshes,cellSize=24){
  const cells=spatialGrid(cellSize)
  for(const mesh of meshes)topFaces(mesh,(a,b,c)=>{
    cells.insert([a,b,c],Math.min(a.x,b.x,c.x),Math.min(a.z,b.z,c.z),Math.max(a.x,b.x,c.x),Math.max(a.z,b.z,c.z))
  })
  const inside=(a,b,x,z)=>(b.x-a.x)*(z-a.z)<=(b.z-a.z)*(x-a.x)
  return (x,z)=>cells.at(x,z)?.some(([a,b,c])=>inside(a,b,x,z)&&inside(b,c,x,z)&&inside(c,a,x,z))??false
}

export function groundTools(k,materials={}){
  function area(points,m,y,hole){
    const mesh=k.mesh(planGeometry(points,0,hole?[hole]:[]),m,0,y)
    if(m===materials.lawn)mesh.userData.surface={role:'green'}
    if(m===materials.earth)mesh.userData.surface={role:'soil'}
    return mesh
  }
  function roadLine(points,width,m=materials.pave,y=-.013,offset=0,meta={}){
    const strip=area(ribbon(points,width,offset),m,y)
    if(m.userData?.ground!=='stripe'){
      if(width>=1)strip.userData.walkway=true
      const role=width<1?'inlay':m===materials.lawn?'green':m===materials.road?'internal':'path'
      strip.userData.surface={role,points:offset?band(points,offset):points.map(([x,z])=>[x,z]),width,generate:true,...meta}
    }
    return strip
  }
  function pad(x,z,w,d,m=materials.pave,r=0,y=-.013){
    const mesh=k.mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m,x,y,z,r)
    if(m.userData?.ground!=='stripe'&&Math.min(w,d)<.6)mesh.userData.surface={role:'inlay'}
    if(m===materials.lawn)mesh.userData.surface={role:'green'}
    return mesh
  }
  // The mouth spans the exact edge of the receiving pavement. Paired
  // quarter circles meet the branch tangentially and share its crossfall.
  function mouth(border,x,side,width,depth,material,y){
    const i=border.findIndex(p=>p[0]>x)
    const [a,b]=border[i-1],[u,v]=border[i],slope=(v-b)/(u-a)
    const z=b+(x-a)*slope,c=1/Math.hypot(1,slope),s=c*slope
    const point=(l,d)=>[x+l*c-side*d*s,z+l*s+side*d*c]
    const steps=arcSteps(depth,Math.PI/2)
    const curve=(sign,extra)=>Array.from({length:steps+1},(_,j)=>{
      const angle=j*Math.PI/(2*steps),r=depth-extra
      return point(sign*(width/2+depth-r*Math.sin(angle)),depth-r*Math.cos(angle))
    })
    const left=curve(-1,0),right=curve(1,0)
    const fan=area([...left,...right.slice().reverse()],material,y)
    fan.userData.walkway=true
    fan.userData.surface={role:material===materials.road?'junction':'apron'}
    if(material!==materials.stone)for(const [sign,line] of [[-1,left],[1,right]]){
      area([...line,...curve(sign,.2).reverse()],materials.stone,y).userData.surface={role:'kerb'}
    }
    return [point(0,depth),point(0,depth+1.2)]
  }
  function crosswalk(x,z,yaw,length,width,landings){
    const links=k.group.userData.crossings??=[]
    const dx=Math.sin(yaw),dz=Math.cos(yaw)
    const points=[-1,1].flatMap((side,i)=>{
      const end=[x+side*length/2*dx,z+side*length/2*dz],landing=landings?.[i]
      if(!landing)return [end]
      const u=landing[0]-end[0],v=landing[1]-end[1]
      // Keep the painted approach through the carriageway when the kerb ramp turns away from it.
      const turn=side*(u*dx+v*dz)>.2&&Math.abs(u*dz-v*dx)>.2
      return turn?(i?[end,landing]:[landing,end]):[landing]
    })
    links.push({id:`crossing/${x}/${z}`,role:'path',points,width})
  }
  return {pad,roadLine,area,mouth,crosswalk,...materials}
}
