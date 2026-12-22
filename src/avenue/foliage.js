import * as T from 'three'
import {canvasMap,rng} from '../kit.js'
import {METRES} from '../scale.js'

const {sin,cos,PI}=Math, tau=PI*2
const offset=([x,y,z],a,r,h)=>[x+r*cos(a),y+h,z+r*sin(a)]
const tint=(color,f)=>color.clone().multiplyScalar(f)

// A spray starts at the bottom centre of its cell. Plant colours are set on
// the vertices so a single atlas covers both green and autumn foliage.
function atlas(){
  const rand=rng(3453)
  return canvasMap(1536,768,c=>{
    function stroke(x,y,u,v,w,col){
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    }
    function leaf(x,y,a,l,w,fan=false,green=false){
      c.save();c.translate(x,y);c.rotate(a);c.scale(l,w)
      const v=Math.floor(124+rand()*127)
      c.fillStyle=green?`rgb(${v*.53},${v*.65},${v*.29})`:`rgb(${v},${v},${v-13})`
      c.beginPath();c.moveTo(0,0)
      if(fan){
        c.lineTo(.31,-.06);c.lineTo(.85,-.76);c.quadraticCurveTo(1,-.53,.97,-.09)
        c.lineTo(.87,0);c.lineTo(1,.08);c.quadraticCurveTo(1,.45,.86,.73);c.lineTo(.31,.06)
      }else{
        c.quadraticCurveTo(.31,-1,1,0);c.quadraticCurveTo(.48,.93,0,0)
      }
      c.fill();c.fillStyle='#1b241e40';c.beginPath();c.moveTo(0,0)
      c.quadraticCurveTo(.42,fan?.19:.81,fan?.84:1,fan?.66:0);c.fill()
      stroke(0,0,.77,0,.036,'#fff8c377');c.restore()
    }
    function bloom(x,y,yellow){
      c.save();c.translate(x,y);c.rotate(rand()*tau);c.scale(1,.58+rand()*.45)
      const n=yellow?11:5,r=7+rand()*9
      for(let j=0;j<n;j++){
        c.rotate(tau/n);c.beginPath();c.ellipse(.49*r,0,r*.58,r*(yellow?.19:.46),0,0,tau)
        c.fillStyle=yellow?(j%2?'#ffdf29':'#ffbe18'):(j%2?'#ff5271':'#ee234a');c.fill()
      }
      c.fillStyle=yellow?'#c97c13':'#ffe18b';c.beginPath();c.arc(0,0,r*.24,0,tau);c.fill();c.restore()
    }
    for(let tile=0;tile<8;tile++){
      c.save();c.translate(tile%4*384,Math.floor(tile/4)*384)
      if(tile===6){ // Feathered frond, curved in 3D along the midrib.
        stroke(192,380,192,7,3.8,'#d8cf9a')
        for(let j=0;j<41;j++)for(const s of [-1,1]){
          const t=j/41,a=-(.21+t*.59)
          leaf(192,343-8*j,s>0?a:PI-a,(56+123*sin((t+.09)*PI))*(.9+.1*rand()),3.8+rand()*3)
        }
      }else if(tile===5){
        for(let i=0;i<145;i++){
          const x=65+254*rand(),y=367-rand()*45,h=56+rand()*220,lean=(rand()-.5)*105
          c.fillStyle=['#99a583','#d0d4a7','#dae4bd','#f1edc8'][i%4]
          c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+lean*.12,y-h*.87,x+lean,y-h)
          c.quadraticCurveTo(x+lean*.21+6,y-h*.8,x+8,y);c.fill()
        }
        for(let i=0;i<94;i++)leaf(63+rand()*254,138+rand()*195,-rand()*PI,25+rand()*23,22)
      }else{
        const canopy=tile<2||tile===7,flowers=tile===3||tile===4
        const tips=[]
        for(let i=0;i<(canopy?14:9);i++){
          const sign=i%2?-1:1,t=i/(canopy?14:9),reach=sign*(41+rand()*83)*(1-t*.57)
          const y0=367-215*t,x0=192+sin(i)*14
          stroke(192,379,x0,y0,canopy?4:2,'#927859')
          let x=x0,y=y0
          for(let j=1;j<=6;j++){
            const u=192+reach*j/6+rand()*14-7,v=y0-82*j/6-15*sin(.52*j)+rand()*11
            stroke(x,y,u,v,3-j*.37,'#a59a70');x=u;y=v
            tips.push([x,y,sign])
          }
        }
        for(const [x,y,sign] of tips)for(let j=0;j<(tile===7?8:4);j++){
          const a=(sign>0?-.56:PI+.56)+(rand()-.5)*3.9,l=canopy?16+rand()*26:23+rand()*31
          leaf(x,y,a,l,l*(.36+rand()*.38),tile===1,flowers)
        }
        if(flowers)for(let j=0;j<22;j++){
          const [x,y]=tips[Math.floor((.32+.67*rand())*tips.length)]
          bloom(x+rand()*32-16,y-27*rand(),tile===4)
        }
      }
      c.restore()
    }
  })
}

// Teaching walk, 183–194 s. Narrow leaves arch out from shared crowns.
// The yellow fans lie across the blades, especially in the 122 s view.
function bedAtlas(){
  const random=rng(190183)
  return canvasMap(512,256,c=>{
    for(let i=0;i<4;i++){
      c.save();c.translate(i*128,0)
      for(let j=0;j<4;j++){
        const x=21+j*28+random()*2,y=125-random()*5,height=86+random()*20
        for(let k=0;k<58;k++){
          const bend=(random()-.5)*38,h=height*(.53+random()*.47),u=x+(random()-.5)*16
          const arch=x+bend*(.05+random()*.53),tip=y-h*(.92+random()*.13-Math.abs(bend)*.036)
          c.fillStyle=['#97b184','#c0cc8e','#e6edba','#819c72','#afc99d'][k%5]
          c.beginPath();c.moveTo(u-1,y)
          c.quadraticCurveTo(arch-1,y-h*1.21,x+bend,tip)
          c.quadraticCurveTo(arch+1,y-h*1.13,u+1,y);c.fill()
        }
      }
      for(let j=0;j<[4,9,43,117][i];j++){
        c.save();c.translate(13+102*random(),141+102*random());c.rotate(random()*tau)
        c.fillStyle=['#eac152','#eede90','#ca993d','#f4d774','#bc9b56'][j%5]
        c.beginPath();c.moveTo(0,6);c.lineTo(-7,-4);c.quadraticCurveTo(-4,-8,-1,-7)
        c.lineTo(0,-4);c.lineTo(1,-7);c.quadraticCurveTo(4,-8,7,-4);c.fill();c.restore()
      }
      c.restore()
    }
  })
}

function materials(){
  const foliage=new T.MeshBasicMaterial({map:atlas(),alphaTest:.33,side:T.DoubleSide,vertexColors:true,alphaToCoverage:true})
  foliage.shadowSide=T.DoubleSide
  const grain=canvasMap(256,512,c=>{
    const rand=rng(456)
    c.fillStyle='#e9e4db';c.fillRect(0,0,256,512)
    for(let i=0;i<4100;i++){
      c.fillStyle=i%3?'#4b372725':'#fffefa5e'
      c.fillRect(rand()*256,rand()*512,1+rand()*5,2+rand()**3*51)
    }
  })
  grain.wrapT=grain.wrapS=T.RepeatWrapping
  const bark=new T.MeshLambertMaterial({map:grain,vertexColors:true})
  const shade=canvasMap(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,47)
    g.addColorStop(0,'#14200b9b');g.addColorStop(.34,'#12200866');g.addColorStop(1,'#1e271400')
    c.fillStyle=g;c.fillRect(0,0,96,96)
  })
  return {foliage,bark,shade:new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})}
}

// All buffers are in the road kit's frame. A crown can overhang a walk, but
// the root, pit and collision are always at the same surveyed ground point.
function buffer(){
  const pos=[],uv=[],rgb=[],idx=[]
  function vertex(x,y,z,u,v,color,f=1){
    pos.push(x,y,z);uv.push(u,v)
    if(color)rgb.push(color.r*f,color.g*f,color.b*f)
  }
  function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
  function branch(p,q,r,s,col,n=5){
    const start=pos.length/3,axis=new T.Vector3((q[0]-p[0])*METRES,q[1]-p[1],(q[2]-p[2])*METRES).normalize()
    const u=new T.Vector3(0,0,1).cross(axis).normalize(),v=axis.clone().cross(u)
    for(let i=0;i<=n;i++){
      const a=tau*i/n,b=cos(a),c=sin(a),dx=(b*u.x+c*v.x)/METRES,dz=(b*u.z+c*v.z)/METRES,dy=b*u.y+c*v.y
      for(const root of [true,false]){
        const [x,y,z]=root?p:q,w=root?r:s
        vertex(x+w*dx,y+w*dy,z+w*dz,i/n,y*.57,col,.94+.06*cos(3*a))
      }
      const j=start+i*2
      if(i)quad(j-2,j,j+1,j-1)
    }
  }
  function spray(p,q,a,w,tile,color,base=.49,from=0,to=1){
    const j=pos.length/3,u=tile%4,v=1-Math.floor(tile/4),dx=cos(a)*w*.5,dz=sin(a)*w*.5
    for(const t of [0,1])for(const sign of [-1,1]){
      const [x,y,z]=t?q:p
      vertex(x+sign*dx,y,z+sign*dz,(u+.5+.493*sign)/4,(v+.006+.988*(t?to:from))/2,color,t?1:base)
    }
    quad(j,j+1,j+3,j+2)
  }
  function shadow(x,z,w,d,y=0){
    const j=pos.length/3
    for(const s of [-1,1])for(const t of [-1,1])vertex(x+w*s,y+.013,z+d*t,(s+1)/2,(t+1)/2)
    quad(j,j+1,j+3,j+2)
  }
  function mesh(mat,name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if(rgb.length)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    if(mat.isMeshLambertMaterial)g.computeVertexNormals()
    const o=new T.Mesh(g,mat);o.name=name;o.userData.keep=true
    o.castShadow=!mat.transparent;o.receiveShadow=!!mat.isMeshLambertMaterial
    return o
  }
  return {branch,spray,shadow,mesh,idx}
}

let sharedMaterials
export function avenueFoliage(k,originX=0){
  const rand=rng(2969),chunks=new Map()
  const mats=sharedMaterials??=materials()
  const wood=new T.Color(0x827062),lime=new T.Color(0xfffcf0)
  function section(x){
    const i=Math.floor((x-originX)/48)
    if(!chunks.has(i))chunks.set(i,{shade:buffer(),trunks:buffer(),twigs:buffer(),near:buffer(),far:buffer()})
    return chunks.get(i)
  }
  function tree(x,z,y,height,radius,color,slender=false){
    const {trunks,shade,near,far,twigs}=section(x),a=rand()*tau,leaf=new T.Color(color)
    const r=height*(slender?.012:.016)*(.87+rand()*.25),paint=1.1+rand()*.21
    const base=[x,y-.046,z],foot=offset(base,a,.009,.24),white=offset(foot,a,.023+rand()*.038,paint-.24)
    const fork=offset(white,a,.04+rand()*.11,Math.max(1.28,height*.245-paint)),top=offset(fork,a,radius*.1,height*.49)
    const trunk=tint(wood,.73+.4*rand())
    trunks.branch(base,foot,r*1.53,r*1.08,tint(lime,.76),9)
    trunks.branch(foot,white,r*1.08,r,lime,9)
    trunks.branch(white,fork,r,r*.86,trunk,9)
    trunks.branch(fork,top,r*.86,r*.15,trunk,6)
    shade.shadow(x,z,radius*1.22,radius*1.18);shade.shadow(x,z,.71,.69,y<.1?y:0)
    const count=slender?13:11
    for(let i=0;i<count;i++){
      const t=i/count,az=a+i*2.4+rand()*.37,span=radius*(.78+.21*rand())*(1-t*(slender?.69:.37))
      const root=fork.map((v,j)=>v+(top[j]-v)*t*(slender?.96:.69))
      const elbow=offset(root,az-.51+rand()*.88,span*.34,height*(.04+rand()*.078))
      const end=offset(elbow,az,span*.32,height*(.034+rand()*.086))
      twigs.branch(root,elbow,r*.49,r*.31,trunk);twigs.branch(elbow,end,r*.32,r*.14,trunk,4)
      const sun=.57+.29*cos(az-.9)+t*.58
      for(let j=-1;j<=1;j++){
        const angle=az+.94*j,tip=offset(end,angle,span*.18,height*(.024+.058*rand()))
        twigs.branch(end,tip,r*.16,.013,trunk,3)
        const col=tint(leaf,(sun+.22*rand())*(j?.89:1.21)),tile=slender?1:0
        const size=radius*(.62+rand()*.24)*(1-.24*t)
        near.spray(end,offset(tip,angle,size*.36,height*(.105+.12*rand())),angle+PI/2,size,tile,col)
        near.spray(tip,offset(tip,angle,size*.51,-height*(.05+.078*rand())),angle+1.48,size*.81,tile,tint(col,.76),.73)
        near.spray(tip,offset(tip,angle+.9,size*.36,height*(rand()-.35)*.26),angle+.4,size*.63,tile,tint(col,1.28))
      }
      // A few deep inner sprays keep the sky visible between adjacent boughs.
      near.spray(elbow,offset(end,az,.1,height*.26),az+1.35,radius*.98,7,tint(leaf,sun*.73))
      if(i<6)near.spray(elbow,offset(end,az+.53,span*.29,-.042*height),az+1.32,radius*.72,0,tint(leaf,sun*.74))
      far.spray(root,offset(end,az,span*.5,height*.24),az+1.57,radius*1.45,7,tint(leaf,sun))
    }
    for(let j=0;j<4;j++){
      const angle=a+j*1.57,tip=offset(top,angle,radius*.37,height*(.21+.067*rand()))
      near.spray(top,tip,angle+1.57,radius*.98,slender?1:0,tint(leaf,1.27))
      far.spray(top,tip,angle+1.57,radius*1.41,7,leaf)
    }
  }
  // Several overlapping shoots make up one trimmed mound. Flowers occur on
  // the outer shoots, interspersed with foliage rather than a coloured band.
  function shrub(x,z,y,r,h,color,tile=2){
    const {near,far,shade}=section(x),angle=rand()*tau,leaf=new T.Color(color),root=[x,y-.026,z]
    const count=tile===5?5:13
    for(let i=0;i<count;i++){
      const a=angle+2.4*i,d=Math.sqrt(i/count),top=offset(root,a,r*d*.89,h*(1.14-.35*d*d+.11*rand()))
      const edge=offset(root,a,r*d*.61,0),type=tile===5?5:tile!==2&&rand()<.46?tile:2
      const tinting=type===3||type===4?new T.Color(0xffffff):leaf
      near.spray(edge,top,a+1.57,r*(1.05+rand()*.53),type,tint(tinting,.72+.52*rand()))
      if(i<3)far.spray(root,offset(root,angle+i*2.1,r*.52,h*1.09),angle+i*2.1+1.57,r*2.25,tile,tinting)
    }
    if(tile!==5&&y<.1)shade.shadow(x,z,r*1.51,r*1.41)
  }
  // One overlapping slice of a sheared hedge. The two shoulders turn over
  // the top, with transverse shoots closing the view along the path.
  function hedge(x,z,yaw,d,h,color,tile,phase){
    const {near,far,shade}=section(x),leaf=new T.Color(color),c=cos(yaw),s=sin(yaw)
    const at=(u,v,y)=>[x+c*u+s*v,y,z-s*u+c*v],a=-yaw
    const grass=tile===5,flower=tile===3||tile===4
    const lit=tint(leaf,1.16+.31*sin(phase)),dark=tint(leaf,.67+.13*cos(phase))
    if(grass){
      for(let i=0;i<5;i++){
        const v=(i-2)*d*.18,u=.1*sin(phase+i*4.7),angle=phase+i*2.4
        near.spray(at(u,v,-.095),at(u+.07*sin(angle),v+.034*cos(angle),h*(1.1+.25*cos(angle))),angle,.68,5,i%2?leaf:lit)
      }
      far.spray(at(0,0,0),at(0,0,h),a,.97,5,dark)
      return
    }
    for(const sign of [-1,1]){
      near.spray(at(0,sign*d*.29,-.02),at(0,sign*d*.42,h*1.12),a+sign*.08,1.02,2,dark,.32)
      near.spray(at(0,-sign*d*.22,h*.86),at(.055*sin(phase),sign*d*.5,h*1.04),a,.99,2,lit,.79)
    }
    near.spray(at(-.12,0,-.018),at(.14,0,h*1.18),a+PI/2,d,2,leaf,.34)
    for(let i=-1;i<=1;i++){
      const angle=phase+i*2.4,v=d*i*.32,u=.09*sin(angle)
      near.spray(at(u,v,h*.66),at(u+.13*cos(angle),v+.12*sin(angle),h*(1.21+.09*sin(angle))),angle,.58,2,i?lit:leaf,.67)
    }
    if(flower){
      const white=new T.Color(0xffefe0)
      near.spray(at(0,d*.29,h*.24),at(.025,d*.46,h*1.18),a,.72,tile,white)
      near.spray(at(.09,d*.13,h*.74),at(.17,d*.24,h*1.28),a+.62,.62,tile,white)
    }
    far.spray(at(0,0,0),at(0,d*.28,h*1.26),a,1.25,2,leaf)
    far.spray(at(-.1,0,0),at(.15,0,h*1.24),a+PI/2,d,2,leaf)
    shade.shadow(x,z,.63,d*.86)
  }
  function bedGrass(x,z,y,w,d,yaw,litter=.1){
    const c=cos(yaw),s=sin(yaw),random=rng(Math.round(x*1137+z*319))
    const cols=Math.ceil(w/.36),rows=Math.ceil(d/.36),step=Math.min(w/cols,d/rows)
    const shade=new T.Color(0x486344),light=new T.Color(0x9eb355),fallen=new T.Color(0xf9eecb)
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const u=(i+.41+.18*random())*w/cols-w/2,v=(j+.41+.18*random())*d/rows-d/2
      // Even the outer corner of a leaning spray must stay inside the kerb.
      const size=Math.min(step,1.2*(w/2-Math.abs(u)),1.2*(d/2-Math.abs(v)))
      const p=[x+c*u+s*v,y-.014,z-s*u+c*v],chunk=section(p[0])
      const grass=chunk.grass??=buffer()
      const a=random()*tau,h=.16+random()*.106
      const sun=.5+.25*sin(p[0]*1.78+p[2])+.25*cos(p[2]*2.52-p[0])
      const color=shade.clone().lerp(light,sun)
      for(const angle of [a,a+tau/3,a-tau/3]){
        grass.spray(offset(p,angle,-size*.19,0),offset(p,angle,size*.37,h),angle+PI/2,size*1.47,Math.floor(random()*4),color,.34)
      }
      if(random()<litter){
        const tile=4+Math.floor(random()*2)+(random()<litter?2:0)
        grass.spray(offset(p,a,-size*.49,h*.4),offset(p,a,size*.49,h*.64),a+PI/2,size,tile,fallen,.8)
      }
    }
  }
  function palm(x,z,y,h,r){
    const {near,far,trunks,shade}=section(x),angle=rand()*tau,p=[x,y+h,z]
    trunks.branch([x,y-.04,z],p,.16,.23,new T.Color(0x705635),9)
    shade.shadow(x,z,r,r)
    for(let j=0;j<31;j++){
      const a=angle+j*2.4,t=j/31,len=r*(.87+rand()*.18)*(1-.52*t*t)
      const leaf=new T.Color(j<3?0x7a7937:j<18?0x487035:0x83a443)
      let prev=p
      for(let i=1;i<=5;i++){
        const u=i/5,next=offset(p,a,u*len,r*METRES*u*(1.18+.88*t-1.65*u))
        near.spray(prev,next,a+PI/2,r*.32,6,tint(leaf,.52+.63*u),.96,u-.2,u)
        prev=next
      }
      if(j%2===0)far.spray(p,prev,a+PI/2,r*.72,6,leaf)
    }
  }
  function finish(){
    for(const {shade,trunks,twigs,near,far,grass} of chunks.values()){
      const root=shade.mesh(mats.shade,'林下阴影'),lod=new T.LOD()
      const close=new T.Group(),distant=new T.Group()
      let bounds=root.geometry
      if(trunks.idx.length)root.add(trunks.mesh(mats.bark,'行道树 · 白干'))
      if(twigs.idx.length)close.add(twigs.mesh(mats.bark,'行道树 · 分枝'))
      if(grass){
        if(!mats.grass){mats.grass=mats.foliage.clone();mats.grass.map=bedAtlas()}
        const cover=grass.mesh(mats.grass,'教学区 · 细叶地被与落叶')
        cover.castShadow=false
        if(!shade.idx.length)bounds=cover.geometry
        close.add(cover)
      }
      bounds.computeBoundingSphere()
      lod.position.copy(bounds.boundingSphere.center)
      for(const group of [close,distant])group.position.copy(lod.position).negate()
      close.add(near.mesh(mats.foliage,'银杏道 · 叶簇与花草'))
      distant.add(far.mesh(mats.foliage,'银杏道 · 远景树冠'))
      lod.addLevel(close,0);lod.addLevel(distant,82,.09)
      root.add(lod);k.group.add(root)
    }
  }
  return {tree,shrub,hedge,palm,bedGrass,finish}
}
