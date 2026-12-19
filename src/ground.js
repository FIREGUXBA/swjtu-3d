import * as T from 'three'
import {canvasMap,rng,surface} from './kit.js'
import {METRES} from './scale.js'

// One period is in metres. Use the same grain and joint widths on long
// streets, triangular corners and the small slabs of the residential courts.
export function groundMaterials(tex){
  const random=rng(473)
  function aggregate(base,rows,columns,grain,earth=false){
    const size=512
    const map=canvasMap(size,size,c=>{
      const w=size/columns,h=size/rows
      for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
        const v=(random()-.5)*12
        c.fillStyle=`rgb(${base.map(x=>Math.round(x+v)).join(',')})`
        c.fillRect(i*w,j*h,w+1,h+1)
        if(earth)continue
        c.fillStyle='#39373283';c.fillRect(i*w,j*h,w,1);c.fillRect(i*w,j*h,1,h)
        c.fillStyle='#ffffff48';c.fillRect(i*w+1,j*h+1,w-1,.7)
      }
      const image=c.getImageData(0,0,size,size),pixels=image.data
      // Seamless value noise avoids repeating diagonal bands on the dirt lots.
      function field(n){
        const samples=Float32Array.from({length:n*n},()=>random()-.5)
        return (x,y)=>{
          const u=x*n/size,v=y*n/size,a=Math.floor(u),b=Math.floor(v),s=u-a,t=v-b
          const row=j=>samples[j*n+a]*(1-s)+samples[j*n+(a+1)%n]*s
          return row(b)*(1-t)+row((b+1)%n)*t
        }
      }
      const coarse=field(5),fine=field(27),grit=field(96)
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const value=(random()+random()-1)*grain+(earth?29:5)*(coarse(i,j)+.73*fine(i,j)+.61*grit(i,j))
        const p=(j*size+i)*4
        for(let k=0;k<3;k++)pixels[p+k]+=value
      }
      c.putImageData(image,0,0)
    })
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=8
    return map
  }
  function finish(kind,name,map,period,color=0xffffff){
    const m=surface(color,map)
    m.name=name;m.userData.ground=kind;m.userData.tile=METRES/period
    return m
  }
  const road=finish('road','沥青车道',tex.road,5.4,new T.Color(.97,1.04,1.22))
  const pave=finish('pave','人行道铺砖',tex.pave,4.1,new T.Color(1.27,1.44,1.6))
  const brick=finish('brick','红色透水砖',tex.pave,3.2,new T.Color(1.62,.79,.61))
  const stone=finish('stone','浅色花岗岩',aggregate([178,174,163],8,4,23),4.8)
  const granite=finish('granite','深灰花岗岩',stone.map,4.8,new T.Color(.37,.39,.41))
  const concrete=finish('concrete','水泥路面',aggregate([146,147,143],2,2,26),6)
  const earth=finish('earth','裸土与土路',aggregate([145,116,84],1,1,62,true),6.8)
  const grass=tex.soil.clone()
  grass.repeat.set(1,1)
  const lawn=finish('lawn','修剪草坪',grass,13,new T.Color(.65,1.51,1.46))
  // Break up repeated seams in asphalt and repeated tufts in large open areas.
  for(const m of [road,earth,lawn]){
    m.customProgramCacheKey=()=>m.name
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 q=mat2(.39,.27,-.27,.39)*vMapUv;
        vec3 groundTint=mix(texture2D(map,vMapUv).rgb,texture2D(map,q).rgb,.36);
        ${m===road?'groundTint+=.78*max(vec3(.072)-groundTint,vec3(0.));':''}
        ${m===lawn?'groundTint=mix(groundTint,vec3(.145,.172,.078),.58);':''}
        diffuseColor.rgb*=groundTint;
      `)
    }
  }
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
    if(!/^(天佑斋[南北]区|东区|东大门|北门|综合楼|校园边界|体育区步道|南门片区地面|湖岸栈道)/.test(group.name))return
    for(const part of group.children){
      if(!part.material?.userData.plain||part.position.y>.06||part.position.y<-.16)continue
      const m=palette.get(part.material.color.getHex())
      if(part.geometry.type==='BoxGeometry'&&(part.scale.y>.24||m!==stripe&&Math.min(part.scale.x,part.scale.z)<.35))continue
      if(m)part.material=m
    }
  }
  return {road,pave,brick,stone,granite,concrete,earth,lawn,stripe,yellow,district}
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
  return [...edge(from),...edge(to).reverse()]
}
export function ribbon(points,width,offset=0){
  return band(points,offset+width/2,offset-width/2)
}

// Trim each corner on its two tangents. Do not move end points where
// another walk, a dropped kerb or a bridge meets this outline.
export function soften(points,trim,closed=false){
  const n=points.length,result=[]
  for(let i=0;i<n;i++){
    const p=points[i]
    if(!closed&&(i===0||i===n-1)){result.push(p);continue}
    const a=points[(i+n-1)%n],b=points[(i+1)%n]
    const ax=a[0]-p[0],az=a[1]-p[1],bx=b[0]-p[0],bz=b[1]-p[1]
    const u=Math.hypot(ax,az),v=Math.hypot(bx,bz),d=Math.min(trim,u*.48,v*.48)
    if(d<.04||(ax*bx+az*bz)<-.999*u*v){result.push(p);continue}
    const turn=Math.acos(T.MathUtils.clamp(-(ax*bx+az*bz)/(u*v),-1,1))
    const steps=Math.max(2,Math.ceil(turn*Math.sqrt(d)*2.4))
    for(let j=0;j<=steps;j++){
      const t=j/steps,q=(1-t)**2*d/u,r=t*t*d/v
      result.push([p[0]+ax*q+bx*r,p[1]+az*q+bz*r])
    }
  }
  return result
}
export const roundPaving=(outline,trim)=>soften(outline,trim,true)

// A short-lived spatial index for street furniture and planting. Include the
// actual turning aprons and side streets, which have no traffic centreline.
export function pavingClearance(scene,streets){
  const cells=new Map(),cell=v=>Math.floor(v/24)
  function collect(o){
    if(o.material?.userData?.ground!=='road'&&!o.userData.walkway)return
    o.updateWorldMatrix(true,false)
    const {index,attributes:{position}}=o.geometry
    const points=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld))
    for(let i=0;i<index.count;i+=3){
      const a=points[index.getX(i)],b=points[index.getX(i+1)],c=points[index.getX(i+2)]
      // Only the upper face of a slab projects clockwise onto the x,z plane.
      if((b.x-a.x)*(c.z-a.z)>=(b.z-a.z)*(c.x-a.x))continue
      const face=[a,b,c]
      for(let u=cell(Math.min(a.x,b.x,c.x));u<=cell(Math.max(a.x,b.x,c.x));u++){
        for(let v=cell(Math.min(a.z,b.z,c.z));v<=cell(Math.max(a.z,b.z,c.z));v++){
          const key=u+1000*v
          if(!cells.has(key))cells.set(key,[])
          cells.get(key).push(face)
        }
      }
    }
  }
  scene.traverse(collect)
  streets.traverse(collect)
  const inside=(a,b,x,z)=>(b.x-a.x)*(z-a.z)<=(b.z-a.z)*(x-a.x)
  return (x,z)=>cells.get(cell(x)+1000*cell(z))?.some(([a,b,c])=>inside(a,b,x,z)&&inside(b,c,x,z)&&inside(c,a,x,z))??false
}

export function groundTools(k,materials){
  function area(points,m,y){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
    const o=new T.Mesh(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),m)
    o.position.y=y;k.group.add(o)
    return o
  }
  function roadLine(points,width,m=materials.pave,y=-.013,offset=0){
    const strip=area(ribbon(points,width,offset),m,y)
    if(width>=1&&m.userData?.ground!=='stripe')strip.userData.walkway=true
  }
  function pad(x,z,w,d,m=materials.pave,r=0,y=-.013){
    const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m)
    o.position.set(x,y,z);o.rotation.y=r;k.group.add(o)
  }
  // The mouth spans the exact edge of the receiving pavement. Paired
  // quarter circles meet the branch tangentially and share its crossfall.
  function mouth(border,x,side,width,depth,material,y){
    const i=border.findIndex(p=>p[0]>x)
    const [a,b]=border[i-1],[u,v]=border[i],slope=(v-b)/(u-a)
    const z=b+(x-a)*slope,c=1/Math.hypot(1,slope),s=c*slope
    const point=(l,d)=>[x+l*c-side*d*s,z+l*s+side*d*c]
    const curve=(sign,extra)=>Array.from({length:9},(_,j)=>{
      const angle=j*Math.PI/16,r=depth-extra
      return point(sign*(width/2+depth-r*Math.sin(angle)),depth-r*Math.cos(angle))
    })
    const left=curve(-1,0),right=curve(1,0)
    area([...left,...right.slice().reverse()],material,y).userData.walkway=true
    if(material!==materials.stone)for(const [sign,line] of [[-1,left],[1,right]]){
      area([...line,...curve(sign,.2).reverse()],materials.stone,y)
    }
    return [point(0,depth),point(0,depth+1.2)]
  }
  return {pad,roadLine,area,mouth,...materials}
}
