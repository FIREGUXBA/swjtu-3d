import {lanes,onLane,flagX,flagZ,walkYaw} from './promenade.js'
import {METRES} from './scale.js'
import * as T from 'three'
import {canvasMap,rng,indexedGeometry} from './kit.js'

const tau=2*Math.PI, {sin,cos}=Math
const white=new T.Color(1,1,1), up=new T.Vector3(0,1,0)
const polar=(p,r,y,a)=>new T.Vector3(p.x+cos(a)*r,p.y+y,p.z+sin(a)*r)
const spacing=3.35

// Draw sprays in four different silhouettes. The root of each spray is at
// (0.5,0), where it joins an actual twig. All texture maps are local artwork.
function sprays(flush){
  const r=rng(240814)
  return canvasMap(1536,1536,c=>{
    function leaf(x,y,a,size){
      c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
      const v=c.createLinearGradient(0,-.34,0,.34)
      v.addColorStop(0,'#a9bc58');v.addColorStop(.48,'#93a23d')
      v.addColorStop(.5,'#bac66d');v.addColorStop(.53,'#465f25');v.addColorStop(1,'#6a8834')
      c.fillStyle=v;c.beginPath();c.moveTo(0,0)
      c.quadraticCurveTo(.32,-.45,1,0);c.quadraticCurveTo(.35,.52,0,0)
      c.fill();c.restore()
    }
    function blossom(x,y,scale,deep,light){
      c.save();c.translate(x,y);c.rotate(r()*tau);c.scale(scale,scale*(.58+r()*.43))
      const g=c.createRadialGradient(0,0,.5,0,0,1.02)
      g.addColorStop(0,deep?'#d95980':'#f18aa7')
      g.addColorStop(.48,deep?(light?'#f98daa':'#eb7391'):(light?'#ffd1dd':'#f2b1c6'))
      g.addColorStop(1,deep?(light?'#ffd1d8':'#fba4bf'):(light?'#fffaf5':'#ffdce4'))
      c.fillStyle=g
      for(let i=0;i<5;i++){
        c.rotate(tau/5)
        c.beginPath();c.moveTo(0,0)
        c.bezierCurveTo(-.74,-.64,-.35,-1.26,0,-.89)
        c.bezierCurveTo(.28,-1.2,.73,-.61,0,0);c.fill()
      }
      c.fillStyle=deep?'#aa3450':'#c65677'
      c.beginPath();c.arc(0,0,.21,0,tau);c.fill()
      c.fillStyle='#ffd971'
      for(let i=0;i<6;i++){
        c.rotate(tau/6);c.fillRect(-.05,.18,.1,.1)
      }
      c.restore()
    }
    for(let k=0;k<4;k++){
      c.save();c.translate(k%2*768,Math.floor(k/2)*768)
      // Leave a gutter around all but the root to avoid sampling neighbours
      // as the GPU switches to smaller mip levels.
      c.translate(384,766);c.scale(.95,.926);c.translate(-384,-766)
      const deep=k===3, lean=k===1?72:k===2?-58:0
      const stems=[]
      function line(x,y,u,v,w){
        c.strokeStyle=w>3?'#5b4038':deep?'#a03c57':'#8b5a43'
        c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
      }
      let x=384,y=766
      for(let i=0;i<6;i++){
        const x1=384+lean*i/5+54*(r()-.5), y1=637-i*104
        line(x,y,x1,y1,9-i)
        for(const s of [-1,1]){
          const rad=108+132*sin((i+.35)*.53)
          const end=384+s*(rad+44*r())+lean*.28
          let u=x1,w=y1
          for(let j=1;j<=5;j++){
            const h=x1+(end-x1)*j*.2, v=y1-(deep?32:60)*sin(j*.4)-j*(deep?1:5)+r()*27
            line(u,w,h,v,5-j*.68);u=h;w=v
            stems.push([h,v,s])
          }
        }
        x=x1;y=y1
      }
      for(const [u,v,s] of stems){
        const a=s===1?-.44:Math.PI+.44
        for(let j=0;j<(flush?1:4);j++)leaf(u,v,a+2*(r()-.5),38+40*r())
        if(!flush)continue
        const count=3+Math.floor(r()*4)
        for(let j=0;j<count;j++){
          const h=u+67*(r()-.5), q=v+65*(r()-.5)+(deep?23:0)
          line(u,v,h,q,1.6)
          if(r()<.15){
            c.fillStyle=deep?'#ba2852':'#dc6176';c.beginPath()
            c.ellipse(h,q,7,10,r()*tau,0,tau);c.fill()
          }else blossom(h,q,15+14*r(),deep,r()>.23)
        }
      }
      c.restore()
    }
  })
}

// A single indexed mesh per surface keeps the small forks and tufts cheap.
function buffer(light=false){
  const p=[],n=[],uv=[],rgb=[],idx=[]
  function point(a,b,u,v,col=white){
    p.push(a.x,a.y,a.z);n.push(b.x,b.y,b.z)
    uv.push(u,v);rgb.push(col.r,col.g,col.b)
    return p.length/3-1
  }
  function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
  const geometry=()=>indexedGeometry({position:p,normal:n,uv,color:rgb},idx)
  return {point,quad,geometry,light}
}
function barkMap(){
  const r=rng(6172)
  const m=canvasMap(256,512,c=>{
    c.fillStyle='#d9d4cf';c.fillRect(0,0,256,512)
    for(let j=0;j<3200;j++){
      c.fillStyle=j%2?'#422d2628':'#fff4df55'
      c.fillRect(256*r(),512*r(),1+r()*4,r()*35)
    }
    for(let j=0;j<750;j++){
      const x=r()*256,y=r()*512,w=3+23*r()
      c.fillStyle='#49353188';c.fillRect(x,y,w,.6+r()*1.6)
      c.fillStyle='#f6e9cd88';c.fillRect(x,y+2,w*.92,1.4)
    }
  })
  m.wrapS=m.wrapT=T.RepeatWrapping
  return m
}
function wood(buf,points,radii,sides,base=false){
  if(buf.light&&radii[0]<.028)return
  if(buf.light)sides=base?6:3
  const x=new T.Vector3(), y=new T.Vector3(), tan=new T.Vector3(), dir=new T.Vector3()
  const ref=new T.Vector3(0,0,1), coord=new T.Vector3()
  const paint=new T.Color('#dedbd1'), bark=new T.Color('#654844')
  let t=0
  for(let j=0;j<points.length;j++){
    if(j)t+=points[j].distanceTo(points[j-1])
    tan.subVectors(points[Math.min(j+1,points.length-1)],points[Math.max(0,j-1)]).normalize()
    if(!j&&Math.abs(tan.z)>.88)ref.set(1,0,0)
    x.crossVectors(tan,ref).normalize();y.crossVectors(tan,x).normalize()
    ref.copy(y).negate()
    for(let k=0;k<=sides;k++){
      const a=tau*k/sides
      dir.copy(x).multiplyScalar(cos(a)).addScaledVector(y,sin(a))
      coord.copy(points[j]).addScaledVector(dir,radii[j])
      const id=buf.point(coord,dir,k/sides,t,base&&j<=2?paint:bark)
      if(j&&k)buf.quad(id-sides-2,id-sides-1,id,id-1)
    }
  }
}
// Shoot directions are independent of the camera, so the tree has depth
// overhead, between adjacent trunks, and from the upper library terraces.
function tree(woodwork,flowers,x,z,deep,r){
  const a0=tau*r(), scale=(deep?.87:1)*(.88+.21*r()), gap=.85+.19*r()
  const root=new T.Vector3(x,0,z)
  const fork=polar(root,.06,gap,a0)
  const lime=polar(root,.04,.55+.07*r(),a0)
  wood(woodwork,[root,polar(root,.015,.13,a0),lime,polar(lime,0,.015,0),fork],
    [.122,.082,.073,.073,.069],10,true)
  const tint=new T.Color().setScalar(.86+r()*.26)
  let count=0
  function spray(p,az,tilt,size){
    // Preserve the same branch layout and random sequence in both meshes.
    // In distant crowns, one larger spray represents a cluster of four.
    if(flowers.light&&count++%4){
      if(!deep)r()
      r()
      return
    }
    if(flowers.light){
      const d=size*.26
      p=polar(p,-d*cos(tilt),-d*sin(tilt),az)
      size*=1.68
    }
    const side=new T.Vector3(-sin(az),0,cos(az)).multiplyScalar(size*.51)
    const end=polar(p,size*cos(tilt),size*sin(tilt),az)
    const tile=deep?3:Math.floor(3*r())
    const u=.5*(tile%2),v=tile>=2?0:.5
    const b=.68+.29*r()+.31*(end.y-2.6)
    const low=tint.clone().multiplyScalar(Math.max(.43,b*.72))
    const high=tint.clone().multiplyScalar(Math.max(.63,b+.22))
    const normal=new T.Vector3(cos(az)*.49,.84,sin(az)*.49).normalize()
    const id=flowers.point(p.clone().sub(side),normal,u+.001,v+.001,low)
    flowers.point(p.clone().add(side),normal,u+.499,v+.001,low)
    flowers.point(end.clone().add(side),normal,u+.499,v+.499,high)
    flowers.point(end.clone().sub(side),normal,u+.001,v+.499,high)
    flowers.quad(id,id+1,id+2,id+3)
  }
  for(let i=0;i<8;i++){
    const az=a0+i*2.400+.33*r()
    const high=i>4
    const reach=(high?.46:.9)*(.9+.34*r())*scale
    const rise=(high?1.97:1.01)*(.93+.29*r())*scale
    const start=polar(fork,.033,.08*r()-.073,az)
    const first=polar(start,reach*.31,rise*.48,az+.6*r()-.3)
    const mid=polar(start,reach*.65,rise*.74,az+.42*r()-.21)
    const tip=polar(start,reach,rise,az)
    wood(woodwork,[start,first,mid,tip],[.043,.034,.026,.018],6)
    for(let j=0;j<3;j++){
      const angle=az+(j-1)*.92+.4*r()-.2
      const origin=[first,tip,mid][j]
      const dy=(high?.18:.24)+r()*.29
      const bend=polar(origin,.22,dy*.65,angle+.4*r()-.2)
      const node=polar(origin,(.45+.2*r())*scale,dy,angle)
      wood(woodwork,[origin,bend,node],[.022,.015,.009],4)
      for(const s of [-1,0,1]){
        const anchor=s<0?bend:node, a=angle+s*(.55+r()*.55)
        const e=polar(anchor,(.18+.19*r())*scale,.04+.28*r(),a)
        wood(woodwork,[anchor,e],[.01,.004],3)
        const len=(.61+.30*r())*scale
        spray(anchor,a,.48+r()*.78,len)
        const outerAngle=a+(r()-.5)*1.8, offset=deep?-.12+r()*.86:r()*.94
        const outer=e.clone().lerp(anchor,.13)
        if(offset<.33)wood(woodwork,[outer,polar(outer,len*.34,len*.34*sin(offset),outerAngle)],[.007,.002],3)
        spray(outer,outerAngle,offset,len*.95)
        if(s===0)spray(e,a+1.7,1.03+r()*.89,len*.75)
      }
    }
  }
}

// Square paving, shallow granite edging and the low clipped groundcover from
// the campus photographs. Petals collect at the edges and in uneven drifts.
function paving(flowered){
  const r=rng(7592)
  const m=canvasMap(512,2048,c=>{
    c.fillStyle='#817e76';c.fillRect(0,0,512,2048)
    for(let i=0;i<8;i++)for(let j=0;j<32;j++){
      const v=168+Math.floor(r()*22)
      c.fillStyle='rgb('+[v+5,v+2,v-5].join(',')+')'
      c.fillRect(i*64+1,j*64+1,63,63)
      c.fillStyle='#cecabd';c.fillRect(i*64+1,j*64+1,63,1)
    }
    for(let i=0;i<45000;i++){
      c.fillStyle=r()>.47?'#100c171f':'#eee3ca4d'
      c.fillRect(r()*512,r()*2048,1+r()*2,1.25)
    }
    for(let s=0;s<2;s++){
      const g=c.createLinearGradient(s*512,0,s?430:82,0)
      g.addColorStop(0,'#24201860');g.addColorStop(1,'#24201800')
      c.fillStyle=g;c.fillRect(0,0,512,2048)
    }
    if(!flowered)return
    for(let j=0;j<473;j++){
      const a=r(),u=(r()<.5?256*a*a:512-256*a*a),v=r()*2048
      for(let i=0;i<2+r()*7;i++){
        const px=u+36*(r()-.5), py=v+64*(r()-.5), rot=r()*tau
        const size=2.25+r()*3.75
        c.fillStyle='#492b3659';c.beginPath();c.ellipse(px-1,py+1,size*.58,size,rot,0,tau);c.fill()
        c.fillStyle=['#fff3ed','#f6c3d7','#fdaacc','#ffe1eb','#f397ae'][i%5]
        c.beginPath();c.ellipse(px,py,size*.58,size,rot,0,tau);c.fill()
      }
    }
  })
  m.wrapT=T.RepeatWrapping;m.anisotropy=8
  return m
}
function groundcover(){
  const r=rng(639)
  return canvasMap(512,256,c=>{
    for(let j=0;j<825;j++){
      const x=r()*512,h=78+169*r(),dx=59*(r()-.5),w=2+6*r()
      c.fillStyle=['#59792a','#72903a','#8ca63a','#9cb047','#3f6422'][j%5]
      c.beginPath();c.moveTo(x-w,256)
      c.quadraticCurveTo(x-w,256-h*.66,x+dx,256-h)
      c.quadraticCurveTo(x+w,256-h*.66,x+w,256);c.fill()
    }
  })
}
function bed(grass,x,z,len,r){
  function tuft(u,v,a,w,h,sway,light){
    const dark=new T.Color('#536346'), tip=new T.Color().setScalar(light)
    const left=new T.Vector3(u-cos(a)*w,.033,v-sin(a)*w)
    const right=new T.Vector3(u+cos(a)*w,.033,v+sin(a)*w)
    const id=grass.point(left,up,0,0,dark)
    grass.point(right,up,1,0,dark)
    grass.point(polar(right,sway,h,a+1.5),up,1,1,tip)
    grass.point(polar(left,sway,h,a+1.5),up,0,1,tip)
    grass.quad(id,id+1,id+2,id+3)
  }
  for(let j=0;j<len*21;j++){
    const du=r()-.5,dv=r()-.5, a=tau*r(), w=.2+r()*.112
    const u=x+du*(1.38-2*w*Math.abs(cos(a))),v=z+dv*(len-.21-2*w*Math.abs(sin(a)))
    tuft(u,v,a,w,.22+r()*.13,.035*r(),.73+.42*r())
  }
  // Much shorter blades surround the bed, behind the kerb rather than
  // projecting through it. A separate seed preserves the trees' silhouettes.
  const trim=rng(Math.round(347*x+59*z))
  for(const s of [-1,1]){
    for(let j=.24;j<len-.14;j+=.24){
      const a=Math.PI*.5+(trim()-.5)*.62
      tuft(x+s*(.586+.03*trim()),z-len/2+j,a,.168,.148+.13*trim(),.021,.84+trim()*.27)
    }
    for(let j=-2;j<=2;j++)
      tuft(x+j*.24,z+s*(len*.5-.18),trim()*.27,.158,.16+.08*trim(),.017,.9+trim()*.2)
  }
}

// Curved, notched petals. Each blade pitches and rolls at its own rate and
// shares a slower gust with its neighbours. Keep all motion in world space.
function rain(group){
  // Stable samples live all along both walks, but only nearby petals have
  // an instance on the GPU. This also prevents a reset when crossing a seam.
  const r=rng(2127), count=1800
  const petal=new T.BufferGeometry()
  petal.setAttribute('position',new T.Float32BufferAttribute([
    0,-.09,-.55, -.31,.02,-.17, -.32,.10,.29, -.14,.13,.50,
    0,.03,.38, .16,.11,.50, .31,.09,.27, .32,.02,-.13, 0,-.07,.07
  ],3))
  const indices=[]
  for(let i=0;i<8;i++)indices.push(i,(i+1)%8,8)
  petal.setIndex(indices);petal.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,emissive:0x904c61})
  const flakes=new T.InstancedMesh(petal,mat,count)
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  flakes.frustumCulled=false;group.add(flakes)
  const hues=['#ffd2e1','#ffc3d5','#fff1ec','#ed7397','#ffa7c0'].map(s=>new T.Color(s))
  for(let i=0;i<count;i++)flakes.setColorAt(i,hues[i%hues.length])
  const particles=lanes.flatMap(path=>Array.from({length:Math.round(path.length*16)},()=>{
    const [x,z]=onLane(path,(r()-.5)*4.35-.38,(r()-.5)*path.length)
    return {x,z,start:r(),a:r()*tau,speed:.09+r()*.065,h:1.9+r()*1.63,size:.025+.032*r()}
  }))
  const obj=new T.Object3D()
  return (t,camera)=>{
    let k=0
    const p=camera.position
    for(const f of particles){
      if(k===count)break
      const distance2=(p.x-f.x)**2+(p.z-f.z)**2+p.y*p.y
      if(distance2>900)continue
      const life=(t*f.speed+f.start)%1
      const flutter=t*(2.3+f.speed*8)+f.a, gust=t*.85-f.z*.26
      const x=f.x+life*.83+.34*sin(gust)+.11*cos(flutter)
      const y=.026+(1-life)*f.h+.052*sin(flutter)*sin(life*Math.PI)
      const z=f.z+.26*cos(gust+f.a)+.08*sin(flutter*1.44)
      const w=f.size*Math.min(1,(900-distance2)/220,life*14,(1-life)*18,Math.hypot(p.x-x,p.y-y,p.z-z)*5)
      obj.position.set(x,y,z)
      obj.rotation.set(flutter*.71,flutter*.51+f.a,1.1*sin(flutter),'YXZ')
      obj.scale.setScalar(w);obj.updateMatrix()
      flakes.setMatrixAt(k++,obj.matrix)
    }
    flakes.count=k;flakes.visible=k>0
    if(k)flakes.instanceMatrix.needsUpdate=true
  }
}

export function addSpring(scene,world){
  const group=new T.Group(), r=rng(2992), time={value:0}
  group.name='图书馆前花径';group.userData.dynamic=true;scene.add(group)
  const mesh=(g,m,shadow=false)=>{
    const part=new T.Mesh(g,m)
    part.receiveShadow=true;part.castShadow=shadow;group.add(part)
    return part
  }
  const stone=new T.MeshLambertMaterial({map:paving(false)})
  const green=sprays(false), clean=stone.map
  const leaves=new T.MeshLambertMaterial({
    map:green,side:T.DoubleSide,vertexColors:true,alphaTest:.23,alphaToCoverage:true
  })
  const shoots=new T.MeshLambertMaterial({
    map:groundcover(),side:T.DoubleSide,vertexColors:true,alphaTest:.34,alphaToCoverage:true
  })
  const bark=new T.MeshLambertMaterial({map:barkMap(),vertexColors:true})
  leaves.shadowSide=T.DoubleSide
  shoots.onBeforeCompile=leaves.onBeforeCompile=shader=>{
    shader.uniforms.bloomTime=time
    shader.vertexShader='uniform float bloomTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 localBloom=position;
      #ifdef USE_INSTANCING
        localBloom=(instanceMatrix*vec4(position,1.)).xyz;
      #endif
      float gust=.6*sin(bloomTime*1.35-localBloom.z*.71)+.4*sin(bloomTime*2.21+localBloom.x*.93);
      float flex=fract(uv.y*2.0)*smoothstep(.25,1.5,position.y);
      transformed.x+=gust*.015*position.y*flex;
      transformed.y+=gust*.012*flex;
    `)
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal*=faceDirection;
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*.24;
      `)
  }
  // Four different silhouettes in each colour. A trunk and its sprays share
  // the same transform, so the crowns can meet without duplicating branch data.
  const shapes=Array.from({length:8},(_,i)=>{
    const make=light=>{
      const trunk=buffer(light),flower=buffer(light)
      tree(trunk,flower,0,0,i>4,rng(1234+i*601))
      return [trunk.geometry(),flower.geometry()]
    }
    return {detail:make(false),distant:make(true),instances:[]}
  })
  const grasses=[]
  const beds=[],obj=new T.Object3D()
  for(const path of lanes){
    const {angle,length}=path, half=length/2
    const pavingPlane=new T.PlaneGeometry(1.92,length).rotateX(-Math.PI/2)
    const uv=pavingPlane.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*length/7.68)
    const surface=mesh(pavingPlane,stone)
    surface.rotation.y=angle;surface.position.set(path.x,.011,path.z)
    const grass=buffer()
    for(const side of [-1,1]){
      const u=side*1.76, sections=Math.round(length/11.5),pitch=length/sections
      for(let j=0;j<sections;j++){
        const v=(j+.5)*pitch-half
        const len=pitch-1.28
        bed(grass,u,v,len,r)
        const [x,z]=onLane(path,u,v)
        beds.push([x,z,1.58,len,.062,0x948f81,angle],[x,z,1.42,len-.16,.081,0x55682d,angle])
      }
      const n=Math.round(length/spacing)
      for(let j=0;j<n;j++){
        let v=(j+.5)*length/n-half
        // Crossings between planters are kept free of trunks.
        const gap=Math.round((v+half)/pitch)*pitch-half
        if(Math.abs(v-gap)<.9)v=gap+(v>gap?1:-1)*1.02
        if(length>50&&Math.abs(v)<.7)v+=v<0?-1:1
        const [x,z]=onLane(path,u+.14*(r()-.5),v+.13*(r()-.5))
        const deep=r()<.21
        const shape=shapes[(deep?5:0)+Math.floor(r()*(deep?3:5))]
        const scale=.97+.12*r()
        obj.position.set(x,0,z);obj.scale.set(scale,scale*(.95+r()*.15),scale)
        obj.rotation.y=r()*tau;obj.updateMatrix()
        shape.instances.push(obj.matrix.clone())
        world.obstruct(x,z,.19,.19)
      }
    }
    const planting=mesh(grass.geometry(),shoots)
    grasses.push(planting)
    planting.position.set(path.x,0,path.z);planting.rotation.y=angle
  }
  for(const item of shapes){
    const batch=(geometry,material,close)=>{
      const part=new T.InstancedMesh(geometry,material,item.instances.length)
      part.userData.nearBlossom=close
      part.instanceMatrix.setUsage(T.DynamicDrawUsage)
      item.instances.forEach((matrix,i)=>part.setMatrixAt(i,matrix))
      part.computeBoundingSphere()
      if(close)part.count=0
      part.castShadow=part.receiveShadow=true
      group.add(part)
      return part
    }
    item.near=item.detail.map((g,i)=>batch(g,i?leaves:bark,true))
    item.far=item.distant.map((g,i)=>batch(g,i?leaves:bark,false))
    item.batches=[...item.near,...item.far]
    item.close=new Array(item.instances.length).fill(false)
  }
  group.userData.trees=shapes.reduce((n,item)=>n+item.instances.length,0)
  const flag=flagCloth(time)
  group.add(flag)
  const ledges=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),beds.length)
  beds.forEach(([x,z,w,d,h,color,angle],i)=>{
    obj.rotation.y=angle
    obj.position.set(x,h/2-.02,z);obj.scale.set(w,h+.04,d);obj.updateMatrix()
    ledges.setMatrixAt(i,obj.matrix);ledges.setColorAt(i,new T.Color(color))
  })
  ledges.receiveShadow=true;group.add(ledges)
  const falling=new T.Group()
  group.add(falling);falling.visible=false
  let petals=null, drift=null, updateRain=null
  function set(active){
    if(active&&!petals){
      petals=sprays(true);drift=paving(true);updateRain=rain(falling)
    }
    leaves.map=active?petals:green
    stone.map=active?drift:clean
    falling.visible=!!active
  }
  const last=new T.Vector3(0,9999,0),bounds=new T.Sphere()
  let clipped=false
  function update(t,camera,visible){
    const {x,y,z}=camera.position
    const moved=last.distanceToSquared(camera.position)>.7
    if(moved){
      last.copy(camera.position)
      for(const planting of grasses){
        planting.visible=y<18&&Math.abs(x-planting.position.x)<48&&Math.abs(z-planting.position.z)<100
      }
    }
    // Keep complete batches for shadow and reflection passes. A long avenue
    // otherwise submits all 182 crowns even when only one tree is in view.
    if(moved||visible||clipped){
      for(const {instances,near,far,close,batches} of shapes){
        let changed=visible||clipped
        if(moved)for(let i=0;i<instances.length;i++){
          const a=instances[i].elements
          const d=(a[12]-x)**2+(a[14]-z)**2+(y-2)**2
          const useDetail=d<(close[i]?32*32:28*28)
          if(close[i]!==useDetail){changed=true;close[i]=useDetail}
        }
        if(!changed)continue
        for(const batch of batches)batch.count=0
        for(let i=0;i<instances.length;i++){
          for(const batch of close[i]?near:far){
            if(visible){
              bounds.copy(batch.geometry.boundingSphere).applyMatrix4(instances[i])
              bounds.radius+=.3
              if(!visible(bounds))continue
            }
            batch.setMatrixAt(batch.count++,instances[i])
          }
        }
        for(const batch of batches){
          batch.visible=batch.count>0
          if(batch.visible)batch.instanceMatrix.needsUpdate=true
        }
      }
      clipped=!!visible
    }
    time.value=t
    if(falling.visible)updateRain(t,camera)
  }
  return {group,set,update}
}

// The cloth is anchored on its hoist edge. Keep the waves independent of the
// season and drive them with the same pause-aware clock as falling petals.
function flagCloth(time){
  const map=canvasMap(600,400,c=>{
    c.fillStyle='#d92224';c.fillRect(0,0,600,400)
    c.fillStyle='#ffde42'
    for(const [x,y,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
      const start=r===3?-Math.PI/2:Math.atan2(5-y,5-x)
      c.beginPath()
      for(let j=0;j<10;j++){
        const a=start+Math.PI*j/5,b=r*(j%2?.382:1)
        c.lineTo(20*(x+b*cos(a)),20*(y+b*sin(a)))
      }
      c.closePath();c.fill()
    }
  })
  const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0x454545})
  material.onBeforeCompile=shader=>{
    shader.uniforms.breezeClock=time
    shader.vertexShader='uniform float breezeClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float t=uv.x;
      float a=5.6*t-3.4*breezeClock+uv.y*.48;
      transformed.z+=t*(.19*sin(a)+.09*sin(1.83*a+1.39));
      transformed.y-=t*t*(.17+.08*cos(a));
    `)
  }
  const cloth=new T.Mesh(new T.PlaneGeometry(2.36,1.574,30,10).translate(1.19,0,0),material)
  cloth.position.set(flagX,18.3/METRES,flagZ)
  cloth.rotation.y=walkYaw
  return cloth
}
