import * as T from 'three'
import {canvasMap,rng} from '../kit.js'
import {registerDecks} from './levels.js'
import {glassInfill} from './railing.js'
import {walkHeight as ground,walkDepth as cz,railInset,hallHalfWidth as half} from './layout.js'

// A single running-bond pattern shared by the terrace and the curved walks.
// Each repeat covers four horizontal world units, about seven metres.
export function terracePaving(){
  const random=rng(108)
  const map=canvasMap(768,768,c=>{
    c.fillStyle='#82837f'
    c.fillRect(0,0,768,768)
    for(let row=0;row<24;row++)for(let col=0;col<12;col++){
      const x=col*64-(row%2)*32,y=row*32,v=173+Math.round(random()*15)
      c.fillStyle=`rgb(${v+5},${v+3},${v-5})`
      c.fillRect(x,y,63,31)
      if(x<0)c.fillRect(x+768,y,63,31)
    }
    for(let i=0;i<6500;i++){
      c.fillStyle=i%2?'#4d49441a':'#ffffff22'
      c.fillRect(random()*768,random()*768,1.5,1)
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.MeshStandardMaterial({map,roughness:.9})
}

export function buildTerrace(kit,{level,ribbon,slab,glass,stainless,balustrade,paving}){
  const {box:B,cylinder:C,group}=kit
  const mid=(level+ground)/2
  const stone='#777470',cap='#aaa9a3',joint='#494b4b',base='#555b5b',white='#dedfd9'
  const cx=-9.35,radius=4.05
  const start=-8,turn=-11.15,end=-12.55,back=5.8,divide=7.2,front=8.6
  const count=18,rise=(level-ground)/(2*count),run=(start-turn)/count
  const lip=x=>11.08-.195*x
  const thickness=1.58

  // The landing is over the rounded lower deck. At the mouth of the stairs
  // the two adjacent flights connect to different floors at the same X.
  const {above,below}=registerDecks(kit,mid,(x,z,from=level)=>{
    if(Math.abs(x)>half||z<=0||z>lip(start))return null
    if(x>=end&&x<=start&&z>=back&&z<=front){
      const h=Math.max(0,x-turn)*rise/run
      return mid+(z<divide?h:-h)
    }
    const upper=x>=-10&&x<=9.8&&z<=lip(x)&&(x>=start||z<=back)
    const lower=z<=cz||(x-cx)**2+(z-cz)**2<=radius**2
    if(upper&&(!lower||from>=mid))return level
    return lower?ground:null
  })

  // Straight runs, inclined handrails and glass panels share the same ends.
  const up=new T.Vector3(0,1,0)
  const posts=new Set()
  function rail(a,b,y0,y1,block=kit.block){
    const side=ribbon(...a,...b),n=Math.ceil(side.w/.86)
    const [x,z]=side.xy(.5,0),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0])
    block(x,z,side.w,.075,yaw)
    for(let i=0;i<=n;i++){
      const [u,v]=side.xy(i/n,0),y=y0+(y1-y0)*i/n
      if(i===0||i===n){
        const key=(i===0?a:b).join(',')+','+(i===0?y0:y1)
        if(posts.has(key))continue
        posts.add(key)
      }
      C(u,y+.55,v,.026,.026,1.1,stainless,6)
      C(u,y+.041,v,.051,.051,.082,base,6)
    }
    glassInfill(side,balustrade,y0,y1)
    const vector=new T.Vector3(b[0]-a[0],y1-y0,b[1]-a[1])
    const tube=C(x,(y0+y1)/2+1.09,z,.044,.044,vector.length()+.008,stainless,12)
    tube.quaternion.setFromUnitVectors(up,vector.normalize())
  }
  function edge(a,b,y,h,block,railA=a,railB=b){
    const side=ribbon(...a,...b)
    side.part(y-h/2,h,.086,stone,0,side.w+.012)
    side.part(y-.036,.072,.105,cap)
    side.part(y-h+.04,.08,.091,joint)
    const tiles=Math.max(1,Math.round(side.w/.96))
    for(let j=0;j<tiles;j++)side.part(y-h/2,h-.12,.09,'#5c5b58',0,.012,j/tiles)
    rail(railA,railB,y,y,block)
  }
  const arc=Array.from({length:23},(_,i)=>{
    const angle=Math.PI*(1-i/22)
    return [cx+radius*Math.cos(angle),cz+radius*Math.sin(angle)]
  })
  const shore=[[-half,cz],...arc,[half,cz]]
  const apron=[[-half,0],...shore,[half,0]]
  slab(apron,ground-.065,.73,stone)
  slab(apron,ground,.065,paving)
  // Leave the underside of the projecting round landing open on small piers.
  B(0,-.69,2.93,27,.66,5.86,base)
  for(const [x,z] of [[-12.25,7.34],[-10,9.36],[-7.28,8.57]])C(x,-.82,z,.17,.18,1.06,stone,12)
  const lowerRail=shore.map(([x,z],i)=>{
    if(i===0||i===shore.length-1)return [x,cz-railInset]
    const angle=Math.PI*(1-(i-1)/(arc.length-1))
    return [x-railInset*Math.cos(angle),z-railInset*Math.sin(angle)]
  })
  for(let i=1;i<shore.length;i++){
    edge(shore[i-1],shore[i],ground,.8,below,lowerRail[i-1],lowerRail[i])
  }
  below(0,.14,20,.35)
  for(let i=-2;i<=2;i++){
    B(i*3.4,2.54,.16,3.4,4.3,.29,glass[0])
    B(i*3.4,2.54,.33,.099,4.3,.11,base)
  }
  B(0,4.52,.34,17,.36,.37,base)

  const form=[[-10,0],[9.8,0],[9.8,lip(9.8)],[start,lip(start)],[start,back],[-10,back]]
  slab(form,level-.072,thickness-.072,stone)
  slab(form,level,.072,paving)
  for(const s of [-1,1])above(s*4.55,2.31,.75,.75)
  for(const [a,b] of [[form[0],form[5]],[form[1],form[2]],[form[2],form[3]],[form[3],[start,divide]]]){
    edge(a,b,level,thickness,above)
  }
  edge([-10,back-.04],[start,back-.04],level,thickness,above)
  // The lake-facing shafts continue below the waterline, with a separate
  // charcoal sleeve at the splash zone and pale metal casing above it.
  function pier(x,z){
    C(x,-.12,z,.432,.445,2.49,base,24)
    C(x,2.95,z,.42,.42,3.66,white,24)
    for(const y of [1.13,2.34,3.55,4.65])C(x,y,z,.428,.428,.036,'#8c908e',24)
    below(x,z,.78,.78)
  }
  for(const x of [-4.2,2.9,7.32])pier(x,lip(x)-.92)
  for(const x of [-7.82,-4.4,0,4.4,7.82])pier(x,2.97)
  for(const x of [-4.2,2.9,7.32])B(x,level-thickness-.1,(lip(x)-.6)/2,.78,.37,lip(x)-.6,'#999792')
  for(const x of [-6.9,7.55]){
    const z=x<0?3.45:5.62
    for(let i=-2;i<=2;i++)B(x+i*.115,level+.45,z,.096,.092,2.4,'#976d4c')
    for(const d of [-.85,.85])B(x,level+.21,z+d,.51,.42,.13,base)
    above(x,z,.57,2.4)
  }

  // Two opposing flights. The visible steps use a continuous sloped soffit,
  // while the walking surface above uses the same rise/run as a smooth ramp.
  function flight(x0,z0,dir,y0){
    const shape=new T.Shape()
    shape.moveTo(x0,y0-.27)
    for(let i=0;i<count;i++){
      const x=x0+dir*i*run,y=y0+(i+1)*rise
      shape.lineTo(x,y);shape.lineTo(x+dir*run,y)
      B(x+dir*run/2,y+.009,z0+.7,run+.008,.024,1.4,cap)
      B(x+dir*.019,y+.023,z0+.7,.026,.009,1.37,joint)
    }
    shape.lineTo(x0+dir*run*count,y0+rise*count-.27)
    shape.closePath()
    const geo=new T.ExtrudeGeometry(shape,{depth:1.4,bevelEnabled:false})
    const steps=new T.Mesh(geo,kit.mat('#88857e'))
    steps.position.z=z0
    group.add(steps)
    for(const z of [z0+.026,z0+1.374]){
      rail([x0,z],[x0+dir*run*count,z],y0,y0+rise*count)
    }
  }
  flight(turn,back,1,mid)
  flight(start,divide,-1,ground)
  B((turn+end)/2,mid-.256,divide,turn-end,.408,front-back,stone)
  B((turn+end)/2,mid-.026,divide,turn-end,.052,front-back,cap)
  for(const z of [front,back])rail([turn,z],[end,z],mid,mid)
  rail([end,back],[end,front],mid,mid)
  for(const z of [6.08,8.32])C(end+.28,(ground+mid-.46)/2,z,.144,.144,mid-.46-ground,white,12)
}
