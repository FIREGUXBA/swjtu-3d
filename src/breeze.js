import * as T from 'three'
import {rng} from './kit.js'
// Lightweight articulated wings. Bank into the arc over the water, glide
// between strokes, and keep each pair on the same shoulder frame.
export function addBreeze(scene){
  const group=new T.Group(),random=rng(724),tau=Math.PI*2
  group.userData.dynamic=true;group.name='湖上飞鸟与飘叶';scene.add(group)
  const grey=new T.MeshLambertMaterial({color:'#e7e1ce',side:T.DoubleSide})
  const charcoal=new T.MeshLambertMaterial({color:'#4a4c4a',side:T.DoubleSide})
  const wing=new T.BufferGeometry()
  wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.12, .30,.016,-.12, .34,.026,.062,0,0,.062],3))
  wing.setIndex([0,1,2,0,2,3]);wing.computeVertexNormals()
  const tip=new T.BufferGeometry()
  tip.setAttribute('position',new T.Float32BufferAttribute([0,0,-.14,.13,0,-.20,.28,0,-.263,.125,.015,-.01,0,0,.05],3))
  tip.setIndex([0,1,4,1,3,4,2,3,1]);tip.computeVertexNormals()
  function batch(geometry,mat,n){
    const m=new T.InstancedMesh(geometry,mat,n)
    m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);return m
  }
  const small=new T.SphereGeometry(1,8,6)
  const count=17,mid=batch(wing,grey,count*2),tips=batch(tip,charcoal,count*2)
  const body=batch(small,grey,count*2),beak=batch(small,charcoal,count)
  const birds=Array.from({length:count},(_,i)=>({
    x:i<10?0:-304,z:i<10?40:39,rx:i<10?55:34,rz:i<10?17:22,
    dx:random()*11-5,dy:random()*3,dz:random()*7-3,phase:random()*tau,
    start:(i<10?2.03:1.1)+i*.088,rate:i<10?.075:.105
  }))
  const part=new T.Object3D(),root=new T.Object3D(),hinge=new T.Object3D()
  function put(m,i,parent,x,y,z,w,h,d,angle=0){
    part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(0,0,angle)
    part.updateMatrix();part.matrix.premultiply(parent.matrix)
    m.setMatrixAt(i,part.matrix)
  }
  // Gingko leaves along the principal tree-lined walk. Seed in world
  // coordinates, so they stay fixed in space as the observer turns.
  const ginkgo=new T.Shape()
  ginkgo.moveTo(0,0);ginkgo.quadraticCurveTo(-.35,.29,-.47,.65)
  ginkgo.quadraticCurveTo(-.21,.91,-.056,.77);ginkgo.lineTo(.02,.62)
  ginkgo.quadraticCurveTo(.10,.95,.49,.69);ginkgo.lineTo(0,0)
  const falling=batch(new T.ShapeGeometry(ginkgo,3),new T.MeshLambertMaterial({side:T.DoubleSide}),320)
  const colors=[0xe3a431,0xd89127,0xd3a32e,0xe2b445,0xb47525].map(c=>new T.Color(c))
  const leaves=[]
  for(let i=0;i<320;i++){
    const x=random()*590-225
    leaves.push({x,z:-62-x*.1+(i%2?1:-1)*(2.4+random()*5.6),start:random(),f:.063+random()*.059,size:.047+random()*.045})
    falling.setColorAt(i,colors[i%5])
  }
  const reset=()=>{for(const m of [mid,tips,body,beak,falling])m.instanceMatrix.needsUpdate=true}
  return function update(t,camera,spring=false){
    const {x,y,z}=camera.position
    group.visible=y<160&&z>-200&&z<224
    if(!group.visible)return
    let n=0
    for(const b of birds){
      const a=b.start+t*b.rate
      const px=b.x+b.dx+b.rx*Math.cos(a), pz=b.z+b.dz+b.rz*Math.sin(a)
      if((px-x)**2+(pz-z)**2>205*205)continue
      const f=t*12.3+b.phase, beat=Math.max(0,Math.sin(t*1.33+b.phase)*1.75+.25)
      const flap=Math.sin(f)*.36*beat+.13
      root.position.set(px,3.36+b.dy+Math.sin(t*.72+b.phase)*.73-Math.cos(f)*.023*beat,pz)
      root.rotation.set(.055*Math.cos(f),Math.atan2(-b.rx*Math.sin(a),b.rz*Math.cos(a)),.21*Math.sin(a),'YXZ')
      root.updateMatrix()
      put(body,n*2,root,0,0,0,.065,.055,.224)
      put(body,n*2+1,root,0,.033,.161,.048,.044,.066)
      put(beak,n,root,0,.027,.236,.018,.017,.053)
      for(const s of [-1,1]){
        const idx=n*2+(s+1)/2
        put(mid,idx,root,0,0,0,s,1,1,flap*s)
        hinge.matrix.copy(part.matrix)
        put(tips,idx,hinge,.30,.015,0,1,1,1,-.32-.16*beat*Math.cos(f))
      }
      n++
    }
    beak.count=n;mid.count=body.count=tips.count=n*2
    let visible=0
    for(let i=0;!spring&&i<leaves.length;i++){
      const a=leaves[i]
      if((x-a.x)**2+(z-a.z)**2>66*66)continue
      const u=(a.start+t*a.f)%1,j=t*1.39+i*1.6
      part.position.set(a.x+u*2.3+.61*Math.sin(j),.023+(1-u)*6.8,a.z+.4*Math.cos(j*.8))
      part.rotation.set(j*.9,j*.45,j*1.8);part.scale.setScalar(a.size*Math.min(1,u*9,(1-u)*13))
      part.updateMatrix();falling.setMatrixAt(visible++,part.matrix)
    }
    falling.count=visible;reset()
  }
}
