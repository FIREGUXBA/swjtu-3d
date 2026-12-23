import * as T from 'three'
import {canvasMap,rng} from '../kit.js'
import {METRES} from '../scale.js'
import {walkHeight as deck,walkDepth,railInset,hallHalfWidth,columnOffset,towerPoint,axis} from './layout.js'
import {glassInfill} from './railing.js'

// Keep one cross-section on each post, including the shorter corner panels.
class RailCurve extends T.CatmullRomCurve3 {
  getPointAt(t,p){return this.getPoint(t,p)}
  getTangentAt(t,p){return this.getTangent(t,p)}
}

// Cut a few gaps through each crown and keep individual leaves visible up
// close without modelling every sprig. Both wings share this small texture.
let foliage
function leafFinish(kit){
  if(typeof document==='undefined')return kit.mat('#627742')
  if(foliage)return foliage
  const rand=rng(235)
  const map=canvasMap(256,128,(c,w,h)=>{
    const greens=['#374e31','#49673a','#627d44','#80924c','#99a85d']
    for(let i=0;i<1250;i++){
      const x=rand()*w,y=rand()*h
      c.fillStyle=greens[Math.floor((rand()*.65+(1-y/h)*.35)*greens.length)]
      c.beginPath()
      c.ellipse(x,y,3+rand()*4,1.4+rand()*2,rand()*Math.PI,0,Math.PI*2)
      c.fill()
    }
  })
  map.wrapS=T.RepeatWrapping
  foliage=new T.MeshStandardMaterial({map,alphaTest:.45,roughness:.94})
  return foliage
}

// The service strip visible from the upper landing interrupts two planting
// beds. Keep the units and their brackets inside the existing kerbs.
function condensers(bay,length){
  const n=Math.floor(length/.99)
  for(let i=0;i<n;i++){
    const t=.5+(i-(n-1)/2)*.99/bay.w
    for(const dir of [-1,1])bay.part(deck+.21,.27,.52,'#747a78',0,.079,t+dir*.33/bay.w)
    bay.part(deck+.63,.63,.61,'#ced1c8',0,.92,t)
    bay.part(deck+.955,.047,.65,'#969e9c',0,.945,t)
    bay.part(deck+.63,.43,.025,'#5b6668',-.31,.75,t)
    for(let j=-3;j<=3;j++)bay.part(deck+.63+j*.061,.026,.038,'#b7c2be',-.33,.76,t)
  }
}

function planting(kit,s,front,offset,ribbon){
  const rand=rng(150+s),leaves=new T.IcosahedronGeometry(1)
  leaves.setAttribute('normal',leaves.attributes.position.clone())
  const finish=leafFinish(kit)
  const row=front.map(p=>offset(p,columnOffset))
  for(let i=1;i<row.length;i++){
    const bay=ribbon(...row[i-1],...row[i]),length=bay.w-1.28
    // End each bed short of the steel shoes, especially at the central joint.
    bay.part(deck+.041,.082,.88,'#474d4b',0,length)
    bay.part(deck+.056,.056,.754,'#504838',0,length-.12)
    for(const n of [-.406,.406])bay.part(deck+.09,.046,.068,'#666c69',n,length)
    bay.barrier(0,.88,length)
    if(s<0&&(i===3||i===5)){
      condensers(bay,length)
      continue
    }
    const count=Math.ceil(length/.42)
    for(let j=0;j<count;j++){
      const u=.5+((j+.5)/count-.5)*length/bay.w
      const [x,z]=bay.xy(u,s*(rand()-.5)*.26)
      const h=.16+.16*rand()
      const bush=kit.mesh(leaves,finish,x,deck+.08+h*.59,z,rand()*Math.PI)
      bush.scale.set(.29+rand()*.09,h,.26+rand()*.08)
    }
  }
}

export function buildLakeWalk(kit,{s,front,offset,ribbon,slab,stainless,balustrade,paving}){
  // The walk flattens out beyond the last curved bay, then turns with the
  // tower and runs back along its outer face to dry land.
  const pt=(x,z)=>new T.Vector2(x*s,z)
  const bow=new T.SplineCurve(front.map(p=>new T.Vector2(...offset(p,walkDepth))))
  const rim=bow.getSpacedPoints(4*(front.length-1))
  const tower=(x,z)=>new T.Vector2(...towerPoint(s,x,z))
  const bend=new T.CubicBezierCurve(rim.at(-1),pt(s*axis+39,33),pt(s*axis+47,32),tower(55.5,24.6))
  rim.push(...bend.getSpacedPoints(16).slice(1))
  for(let i=1;i<=10;i++)rim.push(tower(55.5+i*.73,24.6))
  for(let i=1;i<=3;i++)rim.push(tower(62.8+.8*Math.sin(i*Math.PI/6),23.48+1.12*Math.cos(i*Math.PI/6)))
  for(let i=1;i<=12;i++)rim.push(tower(63.6,23.48-i*.94))

  const normals=rim.map((p,i)=>{
    if(!i)return new T.Vector2(0,-1)
    const d=(rim[i+1]??p).clone().sub(rim[i-1]).normalize()
    return new T.Vector2(s*d.y,-s*d.x)
  })
  const inset=d=>rim.map((p,i)=>p.clone().addScaledVector(normals[i],d).toArray())
  const plan=edge=>[...front,towerPoint(s,54.7,10.5),...edge.slice().reverse()]
  const outer=inset(0),inner=inset(.36),rail=inset(railInset)

  // A recessed, wet plinth down to -0.93 m. The paving and the capstones
  // meet edge to edge so their top faces never compete for depth.
  slab(plan(inset(.125)),-.16,.77,'#424f4c')
  slab(plan(inner),deck,.58,paving)
  slab([...inner,...inset(.015).reverse()],deck-.012,.568,'#8d908a')
  const stones=['#d2d1c7','#d7d6ca','#cecec5','#d5d4cb','#d9d8cf']
  const joint=(a,b)=>new T.Vector2(...a).lerp(new T.Vector2(...b),.005).toArray()
  for(let i=1;i<outer.length;i++){
    const a=outer[i-1],b=outer[i],c=inner[i],d=inner[i-1]
    slab([joint(a,b),joint(b,a),joint(c,d),joint(d,c)],deck,.49,stones[i%stones.length])
  }

  // Use the actual slab outline, including its mirrored central edge. No
  // collision crosses this edge between the central platform and either wing.
  const outline=plan(outer)
  const farEdge=Math.max(...outline.map(([x])=>s*x))
  const farBank=Math.max(...outline.map(([,z])=>z))
  // Only edges spanning the current row can cross the horizontal walking ray.
  const rows=Array.from({length:Math.floor(farBank)+1},()=>[])
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [a,b]=outline[j],[u,v]=outline[i]
    const edge={a,b,u,v}
    for(let k=Math.max(0,Math.floor(Math.min(b,v)));k<=Math.max(b,v);k++)rows[k].push(edge)
  }
  kit.floor((x,z)=>{
    if(s*x<hallHalfWidth||s*x>farEdge||z<0||z>farBank)return null
    let inside=false
    for(const {a,b,u,v} of rows[Math.floor(z)]){
      if((b>z)!==(v>z)&&s*(a+(u-a)*(z-b)/(v-b)-x)>0)inside=!inside
    }
    return inside?deck:null
  },outline)
  planting(kit,s,front,offset,ribbon)

  for(let i=1;i<rail.length;i++){
    const [x,z]=rail[i-1],[u,v]=rail[i],side=ribbon(x,z,u,v)
    side.barrier(0,.085)
    glassInfill(side,balustrade,deck)
    function post(t){
      side.part(deck+.041,.082,.092,'#555b5b',0,.09,t)
      side.part(deck+.546,1.092,.043,stainless,0,.039,t)
      for(const y of [.22,.935])side.part(deck+y,.054,.034,stainless,0,.096,t)
    }
    post(0)
    if(i===rail.length-1)post(1)
  }
  // The kit scales only Y. Compensate before batching to retain a round tube.
  const path=new RailCurve(rail.map(([x,z])=>new T.Vector3(x,0,z)))
  const radius=.044/METRES
  const {x,z}=path.points.at(-1),y=deck+1.09
  kit.mesh(new T.TubeGeometry(path,rail.length-1,radius,8,false),stainless,0,y).scale.y=METRES
  kit.mesh(new T.CircleGeometry(radius,8),stainless,x,y,z,Math.PI).scale.y=METRES
}
