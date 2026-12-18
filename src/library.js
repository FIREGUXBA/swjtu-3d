import {crest} from './identity.js'
import {fitParts,METRES} from './scale.js'
import * as THREE from 'three'

// The centre of the lake elevation is (0, 0). The plaza is on the negative Z side.
// The flared plan uses a separate radius for the outer (plaza) row of bays.
const level = 4.2, half = 13.5
const silver = '#c5d0d1', trim = '#80929d', porcelain = '#e3e3dc', bronze = '#ab7641'
const ink = '#2f424c', soffit = '#a3adb0', granite = '#8e958f', oak = '#ae7b48'
const darkOak = '#68412b', birch = '#e2b77c', chalk = '#fff4d7'

function finish(w, h, draw, fallback, luminous = 0) {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({color:fallback})
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'))
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return new THREE.MeshStandardMaterial({
    map, roughness: .72, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: luminous
  })
}

// Glazing has a shadowed head, sky reflections, partly closed blinds and a fine frame.
// They share a small set of atlases so the whole envelope can be batched.
function glazing(seed) {
  return finish(512, 384, c => {
    const g = c.createLinearGradient(0, 0, 0, 384)
    g.addColorStop(0, '#263e51')
    g.addColorStop(.17, '#6792aa')
    g.addColorStop(.44, '#88acb8')
    g.addColorStop(.77, '#4e7482')
    g.addColorStop(1, '#365264')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 4; i++) {
      const x = i*128
      const blind = [0,46,0,213,61,0,123,0,32,9,0,0,0][(i*3+seed*4)%13]
      c.fillStyle = ['#e3eeff0f','#1b2a381a','#bfebfa11','#29303916'][(i+seed)%4]
      c.fillRect(x,0,128,384)
      c.fillStyle = '#c4c7c5b8'
      c.fillRect(x,0,128,blind)
      c.fillStyle = '#41586c5a'
      for(let row = 8; row < blind; row+=7) c.fillRect(x,row,128,1.5)
      c.fillStyle = '#304959'
      c.fillRect(x,0,7,384)
      c.fillStyle = '#d8e1df'
      c.fillRect(x+1,0,3,384)
    }
    c.fillStyle = '#324e5e'
    c.fillRect(0,89,512,6)
    c.fillStyle = '#cddddd'
    c.fillRect(0,89,512,3)
    if(seed===1) {
      c.fillStyle = '#213543'
      c.fillRect(257,95,123,125)
      c.fillStyle = '#8fa8b2'
      c.fillRect(257,95,123,85)
      c.fillStyle = '#d4e1e4'
      c.fillRect(257,179,123,4)
    }
  },'#7195a3',.16)
}

function books(seed) {
  const colors = ['#a54c35','#3c7376','#be8d4f','#dbd6c0','#e0d9c9','#204257','#784657','#698693','#b5b8aa']
  let n = seed+14
  const rnd = () => (n = (n*16807)%2147483647) / 2147483647
  return finish(1024,128,c=>{
    c.fillStyle = '#2a1e17'
    c.fillRect(0,0,1024,128)
    for(let x=0; x < 1024;) {
      const height = Math.round(90 + rnd()*36), width = Math.round(8+rnd()*15)
      c.fillStyle = colors[Math.floor(rnd()*colors.length)]
      c.fillRect(x,128-height,width-1,height)
      c.fillStyle = '#ffffff55'
      c.fillRect(x+1,128-height,1,height)
      c.fillStyle = '#e9d3a8'
      c.fillRect(x,133-height,width-1,2)
      c.fillStyle = '#faf4df'
      c.fillRect(x+1,108,width-3,11)
      c.fillStyle = '#23292b99'
      c.fillRect(x+2,112,width-5,1)
      c.fillStyle = rnd()>.4?'#2a1c21af':'#f8f3e8'
      for(let j=0;j<7;j++) c.fillRect(x+3,145-height+j*5,width-6,2+rnd())
      x+=width
    }
  },darkOak,.09)
}

export function buildLibrary(kit) {
  const {group, box:B, cylinder:C, block, floor, sign} = kit
  const glass = [0,1,2,3].map(glazing)
  for(const m of glass){m.roughness=.26;m.metalness=.27;m.envMapIntensity=.72}
  const stacks = [0,1,2,3].map(books)
  const light = new THREE.MeshBasicMaterial({color:'#ffefc8'})
  const mist = new THREE.MeshStandardMaterial({
    transparent:true, opacity:.17, color:'#a9d7e3', depthWrite:false, roughness:.24
  })
  function ribbon(x0,z0,x1,z1) {
    const dx=x1-x0, dz=z1-z0, w=Math.hypot(dx,dz), yaw=-Math.atan2(dz,dx)
    const xy=(t,n)=>[x0+t*dx-n*dz/w,z0+t*dz+n*dx/w]
    function part(y,h,d,m,n=0,width=w,t=.5) {
      const [x,z]=xy(t,n)
      return B(x,y,z,width,h,d,m,yaw)
    }
    function barrier(n=0,thick=.2,width=w) {
      const [x,z]=xy(.5,n)
      block(x,z,width,thick,yaw)
    }
    return {xy,part,barrier,w}
  }
  function slab(points,y,h,m) {
    // Exact polygonal slabs keep the lake and plaza curves continuously joined.
    const shape = new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)))
    const geo = new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false})
    geo.rotateX(-Math.PI/2)
    const obj = new THREE.Mesh(geo,kit.mat(m))
    obj.position.y = y-h
    obj.castShadow = obj.receiveShadow = true
    group.add(obj)
  }
  function louver(side,y,h,width) {
    side.part(y,h,.21,'#71533c',.55,width)
    for(let d=.08; d<h; d+=.22) side.part(y-h/2+d,.11,.19,'#d1a367',.73,width)
    for(const i of [-1,1]) side.part(y,h,.36,bronze,.60,.12,.5+i*width/(2*side.w))
  }
  function railing(side,base,posts=8,isWalkable=true) {
    side.part(base+.1,.095,.1,trim)
    side.part(base+1.08,.081,.092,silver)
    side.part(base+.64,.034,.05,silver)
    for(let i=0;i<=posts;i++)side.part(base+.54,1.08,.06,trim,0,.06,i/posts)
    if(isWalkable) side.barrier(0,.14)
  }
  function face(side,bay,lake,sign) {
    const {w,part,xy}=side
    for(let f=0; f<5;f++) {
      const band=f*level
      part(band+2.1,4.14,.32,glass[(f+bay*3)%4],-.14,w+.13)
      part(band+.23,.46,.46,porcelain,0,w+.09)
      part(band+.47,.07,.48,trim)
      part(band+3.82,.11,.4,trim)
      if(!lake) {
        part(band+3.45,.12,1.02,silver,.38)
        part(band+3.12,.065,.75,soffit,.38)
      }
    }
    part(10.5,21,.62,silver,0,.25,0)
    part(10.5,21,.48,porcelain,.02,.105)
    if(lake) {
      const [x,z]=xy(sign>0?.02:.98,2.52)
      C(x,10.51,z,.41,.41,21.02,silver,16)
      C(x,.23,z,.48,.48,.46,trim,16)
      C(x,20.6,z,.4,.4,.25,trim,16)
      if([2,4,6].includes(bay))louver(side,bay===4?8.5:12.7,bay===4?5.35:6.05,w*.94)
    } else if (bay%3===1) {
      part(10.5,21,1.42,porcelain,0,1.25,.09)
    }
    part(20.83,.58,1.08,porcelain,2.42,w+.12)
    part(21.06,.15,1.22,trim,2.47,w+.15)
    part(21.83,1.74,.44,porcelain,-1.25,.45)
    part(22.52,.42,.38,silver,-.84,w+.09)
  }
  for(const s of [-1,1]) {
    const front=[],back=[]
    for(let i=0;i<=8;i++) {
      const dx=4.95*i, db=6.58*i
      front.push([s*(half+dx),dx*dx*.01])
      back.push([s*(half+db),db*db*.01-24])
    }
    for(let i=0;i<8;i++) {
      const a=front[i], b=front[i+1], d=back[i], e=back[i+1]
      const lake = s>0?ribbon(...a,...b):ribbon(...b,...a)
      const plaza = s>0?ribbon(...e,...d):ribbon(...d,...e)
      face(lake,i,true,s)
      // The last two bays at each end have recessed reading balconies.
      if(i>=6){
        for(let j=1;j<5;j++){
          const y=j*level
          const mat=j%2?'#546c68':'#627a60'
          lake.part(y-.19,.34,3.08,porcelain,1.45,lake.w+.34)
          lake.part(y-.38,.09,2.96,ink,1.42,lake.w+.32)
          lake.part(y+.84,.062,.094,ink,2.9,lake.w+.24)
          lake.part(y+.41,.76,.058,'#799395',2.893,lake.w)
          for(let n=0;n<9;n++)lake.part(y+.42,.88,.05,silver,2.95,.043,n/8)
          for(let n=0;n<3;n++){
            lake.part(y+.21,.46,.62,bronze,2.52,.75,(n+.4)/3)
            lake.part(y+.54,.25,.64,mat,2.49,.77,(n+.4)/3)
          }
        }
        lake.part(10.52,21,.27,porcelain,2.88,.19,.03)
      }
      for(let n=0;n<4;n++)lake.part(21.82,1.53,.12,ink,-1.13,.067,n*.25)
      lake.part(21.75,1.5,.15,glass[i%4],-1.28)
      for(let n=0;n<3;n++)lake.part(20.74-n*.082,.06,.22,'#f9f9ed',2.924,.85*lake.w)
      lake.part(20.31,.36,.44,ink,2.51)
      lake.part(22.72,.12,.47,porcelain,-.79)
      lake.part(22.81,.054,.39,ink,-.79)
      face(plaza,i,false,s)
      lake.barrier(-1.15,2.5,lake.w+.3)
      plaza.barrier(-1.15,2.5,plaza.w+.3)
      const offset=([x,z],distance)=>{
        const slope=(Math.abs(x)-half)*.02
        const depth=distance/Math.hypot(1,slope)
        return [x-s*slope*depth,z+depth]
      }
      const joint=[offset(a,2.94),offset(b,2.94),offset(e,-2.94),offset(d,-2.94)]
      slab([a,b,e,d],level,.25,porcelain)
      slab([a,b,e,d],.1,.64,granite)
      slab(joint,21.04,.34,porcelain)
      slab([a,b,e,d],22.68,.3,silver)
      const ledge = ribbon(...offset(a,3.06),...offset(b,3.06))
      slab([a,b,offset(b,3.1),offset(a,3.1)],.1,.56,granite)
      railing(ledge,.1,3,false)
    }
    // Glazed end bays and projecting balconies alongside the service towers.
    const end=s>0?ribbon(...back[8],...front[8]):ribbon(...front[8],...back[8])
    end.barrier(-.8,1.8)
    for(let i=0;i<5;i++) {
      const y=i*level
      for(let j=0;j<3;j++) end.part(y+2.1,4.2,.32,glass[(i+j)%4],-.14,end.w/3,(j+.5)/3)
      end.part(y+.18,.36,5.53,porcelain,1.92,end.w+4)
      const r=ribbon(...end.xy(-.1,4.57),...end.xy(1.10,4.57))
      railing(r,y+.3,9,false)
    }
    for(let i=0;i<4;i++)end.part(10.5,21,.45,silver,3.88,.44,i/3)
    const tx=58.65*s,tz=16.3
    B(tx,13.35,tz,8.2,26.7,12.8,'#d2d0c4')
    block(tx,tz,8.2,12.8)
    for(let i=0;i<5;i++) {
      const y=3.3+i*4.6
      B(tx+2.21*s,y,22.73,.98,1.34,.12,ink)
      B(tx+2.21*s,y,22.81,1.03,.095,.1,trim)
      B(tx+4.12*s,y,14.75,.13,1.34,1.75,glass[2])
      B(tx,y-1.4,22.71,8.14,.05,.052,soffit)
    }
    for(let j=1;j<9;j++)
      B(tx+(j/9-.5)*8.2,13.35,22.709,.024,26.62,.032,'#a1a4a2')
    for(let j=1;j<29;j++)
      B(tx,j*.92,22.709,8.20,.024,.032,'#a1a4a2')
    B(tx,26.62,13.23,8.6,.42,19.42,silver)
    B(tx+3.85*s,13.28,3.66,.49,26.56,.5,trim)
    B(tx-3.85*s,13.28,3.66,.49,26.56,.5,trim)
    B(tx-4.13*s,13.31,18,.29,26.62,.25,trim)
    B(tx,26.81,22.73,8.6,.1,.62,trim)
  }

  // Broad shallow steps with flush nosings and narrow planted side strips.
  const TAU = Math.PI*2, stairHalf = 11.5
  const stone = '#b8bab6'
  const nSteps = 30
  for(let i=0;i<nSteps;i++) {
    const y=level*(i+1)/nSteps, z=-39+(i+.5)*.4
    B(0,y/2-.09,z,23,y+.18,.4,stone)
    B(0,y-.045,z-.198,23,.065,.024,trim)
    for(const s of [-1,1]) {
      B(s*stairHalf,y/2+.13,z,.47,y+.39,.4,granite)
      if(i>2 && i<nSteps-2) {
        B(s*11.52,y+.51,z,.48,.35,.41,i%3?'#70804e':'#6a7952')
      }
    }
  }
  for (const s of [-1,1]) {
    block(s*stairHalf,-33,.47,12)
    B(s*12.7,2.06,-25.5,1.61,4.28,3,granite)
    block(s*12.7,-25.5,1.61,3)
    C(s*11.37,9.54,-25.68,.64,.64,19.08,porcelain,24)
    block(s*11.37,-25.68,1.25,1.25)
    B(s*12.4,10.9,-26.28,1.41,21.8,1.61,porcelain)
    block(s*12.4,-26.28,1.4,1.61)
    for(let i=0;i<16;i++) B(s*12.4,i*1.18+.65,-27.086,1.42,.024,.04,soffit)
    B(s*12.36,2,-22.65,2.24,4.25,2.73,granite)
  }
  // The plaza, main hall and belvedere form one uninterrupted floor.
  floor((x,z)=>{
    const a=Math.abs(x)
    if(a<=stairHalf && z>=-39 && z< -27)return level*(z+39)/12
    if(a<=half && z>=-27 && z<=0)return level
    if(a<=10 && z>0 && z<=9)return level
    return null
  })
  B(0,1.79,-13.5,27,4.31,27,granite)
  B(0,4.065,-13.5,27,.27,27,'#d8d1bd')
  // Side boundaries and continuous floor trim.
  for(const s of [-1,1]) {
    block(s*12.78,-23.61,1.08,7.05)
    B(s*13.48,10.44,-12,.32,20.92,24,porcelain)
    block(s*13.48,-12,.32,24)
    B(s*13.28,4.44,-10.5,.12,.48,21,darkOak)
    B(s*13.23,8.03,-10.5,.18,.36,21,oak)
    B(s*13.26,11.65,-10.5,.18,.27,21,oak)
    for(let i=0;i<8;i++)B(s*13.23,9.91,-1.4-i*2.61,.13,3.45,.12,soffit)
    B(s*3.09,4.206,-12,.078,.012,24,oak)
    for(let j=0;j<8;j++) B(s*8.12,4.204,-1.5-j*2.98,10.1,.009,.019,'#a9a395')
  }
  // The lake entrance sits in a tall opening. Clear centre aisle aligned with the stair.
  for(const z of [-21,0]) {
    const dir=z<0?-1:1
    const span=z<0?13.5:10
    const door=3.1
    for(const s of [-1,1]) {
      const w=span-door, x=s*(door+w/2)
      B(x,8.41,z,w,8.3,.054,mist).castShadow=false
      block(x,z,w,.18)
      B(x,4.3,z,w,.18,.22,silver)
      B(x,8.53,z,w,.16,.19,silver)
      const n=Math.round(w/1.86)
      for(let i=0;i<=n;i++)B(s*(door+w*i/n),8.41,z,.111,8.42,.33,silver)
      B(s*door,6.17,z,.22,3.95,.44,trim)
      B(s*door,5.45,z+dir*.26,.066,1.28,.11,ink)
    }
    B(0,8.25,z,6.2,.49,.45,trim)
    B(0,10.38,z,6.2,3.76,.33,glass[3])
    B(0,12.61,z,27,.54,.65,porcelain)
    for(let floorIndex=0; floorIndex<2; floorIndex++) {
      const y=12.75+floorIndex*4.2
      for(let i=-2;i<=2;i++) B(5.4*i,y+2.1,z,5.4,4.2,.31,glass[(floorIndex+i+4)%4])
      for(let j=-2.5;j<=2.5;j++) B(5.4*j,y+2.1,z,.19,4.2,.55,porcelain)
      B(0,y+.15,z,27,.35,.57,porcelain)
      B(0,y+.37,z,27,.08,.6,trim)
    }
  }
  // Recessed coffers over the entry, and a warm clerestory behind the shield.
  for(let x=-3;x<=3;x++)for(let j=0;j<3;j++){
    const z=-21.99-1.54*j
    B(3.36*x,12.343,z,3.14,.11,1.39,trim)
    B(3.36*x,12.279,z,2.97,.059,1.22,'#889393')
    B(3.36*x,12.243,z,2.66,.052,1.02,'#e3dfcd')
  }
  for(let x=-9;x<=9;x++){
    if(x===0)continue
    B(x*1.09,11.76,-21.512,1.02,.105,.083,light)
    B(x*1.09,10.69,-21.515,.036,2.87,.038,trim)
  }
  // Portal over the plaza-side canopy.
  B(0,15.54,-25.25,28.8,5.8,1.24,silver)
  B(0,16.77,-25.94,24.5,1.14,.19,glass[2])
  B(0,18.34,-25.97,28.85,.29,.33,trim)
  B(0,17.78,-26.94,28.85,1.12,.84,porcelain)
  B(0,15.6,-25.51,27.2,2.5,.86,silver)
  B(0,10.38,-21.48,2.09,3.95,.25,trim)
  const seal=new THREE.Mesh(new THREE.PlaneGeometry(1.98,3.21),crest())
  seal.position.set(0,10.38,-21.623);seal.rotation.y=Math.PI;group.add(seal)
  B(0,8.17,-21.39,17.9,.47,.3,ink)
  sign('西南交通大学图书馆',0,15.09,-25.993,13.5,1.47,'#203d54',null,Math.PI)
  sign('SOUTHWEST  JIAOTONG  UNIVERSITY   ·   LIBRARY',0,14.015,-25.993,11.8,.39,'#365463',null,Math.PI)
  sign('阅  读  大  厅     /     R E A D I N G   H A L L',0,8.17,-21.56,5.45,.32,chalk,null,Math.PI)
  for(const s of [-1,1]) {
    C(7.94*s,8.45,-22.59,.45,.45,8.5,porcelain,24)
    block(7.94*s,-22.59,.91,.91)
    C(7.94*s,12.43,-22.59,.49,.49,.28,silver,20)
    C(7.94*s,4.33,-22.59,.52,.52,.26,trim,20)
    B(s*8.05,10.45,-21.4,9.9,4.12,.12,glass[s+1])
    B(s*11.8,10.12,.01,3.4,12,.45,porcelain)
    B(s*11.8,2.05,.01,3.4,4.11,.45,granite)
    block(s*11.8,.03,3.4,.6)
    const shade=ribbon(s*11.8-1.74,.1,s*11.8+1.74,.1)
    louver(shade,7.67,12.01,3.53)
    louver(shade,17.66,6.5,3.53)
    B(s*9.92,10.1,.69,.37,20.2,.53,porcelain)
    C(s*9.47,10.37,2.17,.36,.36,20.74,silver,20)
    block(s*9.47,2.17,.73,.73)
  }
  B(0,13.84,1.01,20.21,.58,1.09,silver)
  B(0,13.51,1.01,20.21,.14,1.09,trim)
  sign('图  书  馆',0,15.44,.35,5.8,1.5,'#fff2cd')
  sign('S W J T U    L I B R A R Y',0,14.41,.35,5.78,.34,chalk)
  // Continuous roof, thin floating cap and two glazed clerestories.
  B(0,20.95,-11.95,27,.43,29.71,porcelain)
  B(0,21.07,2.97,27.44,.2,.34,trim)
  B(0,20.96,-26.98,27.44,.69,.52,silver)
  B(0,21.84,-12.11,22.52,1.37,20.99,glass[3])
  B(0,22.55,-11.85,27.25,.43,24.78,silver)
  for(const s of [-1,1]) {
    B(8.45*s,23,-11.75,4.33,.58,13.56,soffit)
    B(8.45*s,23.31,-11.75,4.07,.08,13.13,glass[2])
    for(let j=0;j<7;j++)B(8.45*s,23.41,-17.84+2.04*j,4.16,.12,.12,silver)
  }
  // Suspended ceiling and warm reading lights.
  B(0,12.64,-13.1,27,.48,26.2,porcelain)
  for(let i=0;i<8;i++) {
    const z=-1.5-i*3.26
    B(0,12.23,z-1.52,27,.36,.26,stone)
    for(let j=-2;j<=2;j++)B(5*j,12.34,z+1.12,3.32,.12,.14,light)
  }
  for(let i=-2;i<=2;i++) B(i*5,12.21,-13.09,.23,.39,26.18,stone)
  // Piers and broad viewing terrace over water.
  // Shadow joint at the terrace rim and descending circular landing.
  C(-7.19,1.38,9.19,3.09,3.12,3.53,granite,36)
  C(-7.19,3.17,9.19,3.14,3.14,.12,porcelain,36)
  for(let j=0;j<24;j++){
    const a=j*Math.PI/24,b=a+Math.PI/24
    const p=ribbon(-7.19+3.08*Math.cos(a),9.19+3.08*Math.sin(a),-7.19+3.08*Math.cos(b),9.19+3.08*Math.sin(b))
    p.part(4.17,.071,.076,silver)
    p.part(3.74,.051,.07,silver)
    p.part(3.71,.951,.043,ink,0,.043,0)
  }
  for(let i=-2;i<=2;i++) {
    C(i*4.41,1.7,7.98,.39,.41,4.9,granite,18)
    C(i*4.41,1.7,3.43,.39,.41,4.9,granite,18)
    B(4.4*i,2.12,.13,4.4,3.96,.31,glass[(i+3)%4])
  }
  B(0,3.63,4.51,20,.66,9.02,granite)
  B(0,4.06,4.52,20.18,.28,9.04,'#c6bca8')
  B(0,3.91,9.07,20.18,.175,.16,trim)
  railing(ribbon(-10,8.93,10,8.93),level,13)
  for(let s of [-1,1]) {
    railing(ribbon(s*9.94,0,s*9.94,8.95),level,6)
    for(let x=0;x<5;x++) B(s*(7.27+x*.117),4.663,5.6,.1,.076,3.7,oak)
    for(let z of [4,7.2]) B(s*7.5,4.4,z,.51,.4,.22,ink)
    block(s*7.5,5.6,.6,3.7)
  }
  function shelving(s,z,i) {
    const x=12.75*s
    B(x,5.68,z,.8,2.96,3.74,darkOak)
    for(let j=0;j<6;j++) {
      B(x-.42*s,4.61+j*.419,z,.16,.38,3.54,stacks[(i+3*j)%4])
      B(x-.25*s,4.403+j*.419,z,.59,.052,3.65,oak)
    }
    for(const gap of [-1.81,0,1.81])B(x-.27*s,5.68,z+gap,.63,2.95,.066,oak)
    B(x-.18*s,6.98,z,.86,.2,3.74,oak)
    B(x-.18*s,7.17,z,.91,.12,3.74,birch)
    B(x-.635*s,7.07,z,.03,.044,3.44,light)
    block(x-.11*s,z,1.02,3.74)
  }
  function chair(x,z,d) {
    for(const side of [-1,1]) {
      B(x+side*.243,4.418,z,.047,.424,.45,ink)
      B(x+side*.243,4.85,z+d*.215,.047,.51,.055,ink)
    }
    B(x,4.657,z,.568,.083,.489,'#456568')
    B(x,4.98,z+d*.254,.584,.29,.083,birch)
  }
  function desk(x,z,i) {
    B(x,4.95,z,4.72,.087,1.62,birch)
    B(x,4.872,z,4.62,.104,1.52,oak)
    for(const s of [-1,1]) {
      B(x+s*2.17,4.54,z,.125,.68,1.43,ink)
      B(x+s*1.56,5.224,z,.058,.48,.058,ink)
      B(x+s*1.56,9.64,z,.025,5.57,.025,trim)
      for(const offset of [-1.435,0,1.435]) chair(x+offset,z+s*1.087,s)
    }
    B(x,5.44,z,3.73,.093,.193,ink)
    B(x,5.377,z,3.64,.047,.16,light)
    B(x,5.087,z,3.3,.19,.057,'#72817d')
    B(x,7.072,z,3.8,.17,.24,bronze)
    B(x,6.96,z,3.71,.055,.22,light)
    // Leave an open book and two bound volumes on the surface.
    const bx=x+(i%3-1)*1.47
    B(bx,5.005,z+.475,.51,.02,.337,'#7a4a36')
    for(const s of [-1,1]) B(bx+s*.121,5.023,z+.475,.23,.024,.31,chalk)
    B(bx-.48,5.034,z+.41,.22,.081,.326,'#456568',.16)
    B(bx-.48,5.106,z+.41,.24,.064,.33,'#a5583e',-.11)
    block(x,z,4.77/METRES,2.77/METRES)
  }
  for(let s of [-1,1]) {
    for(let i=0;i<5;i++) shelving(s,-2.78-3.86*i,i)
    for(let i=0;i<7;i++)for(const dx of [3.25,6.6,9.95]){
      const x=s*dx,z=-2.7-i*2.64,first=group.children.length
      desk(x,z,i+(s>0?1:0))
      fitParts(group,first,x,z)
    }
    const yaw=-s*Math.PI/2
    const title=s===1?'交 通 运 输   /   R A I L W A Y   E N G I N E E R I N G':'人 文 艺 术   /   A R T S   &   H U M A N I T I E S'
    sign(title,s*13.19,7.6,-10.5,9.4,.45,ink,null,yaw)
    for(const z of [-19.8,-1.29]) {
      const x=4.78*s
      C(x,4.56,z,.409,.284,.72,porcelain)
      C(x,4.925,z,.387,.374,.023,darkOak)
      block(x,z,.81,.81)
      for(let i=0;i<13;i++) {
        const angle=i*TAU/13
        const leaf=B(x+Math.sin(angle)*.246,5.34+.12*Math.cos(i*3),z+Math.cos(angle)*.246,.104,.95,.071,i%3?'#5e8154':'#385c48',angle)
        leaf.rotation.order='YXZ'
        leaf.rotation.x=.15+.62*(i%4)/4
      }
    }
  }
  // Keep reader, stairs and handrails at human height. Raise upper glazing,
  // roof plant and parapets to match the proportions of the lakeside photograph.
  const high=y=>y<=8.33?y:8.33+(y-8.33)*1.37
  for(const mesh of group.children){
    const {y}=mesh.position, h=mesh.scale.y
    if(mesh.geometry.type==='BoxGeometry' && !mesh.rotation.x && !mesh.rotation.z){
      const top=high(y+h/2), bottom=high(y-h/2)
      mesh.position.y=(top+bottom)/2;mesh.scale.y=top-bottom
    }else if(mesh.geometry.type==='CylinderGeometry'){
      const span=mesh.geometry.parameters.height
      const top=high(y+span/2),bottom=high(y-span/2)
      mesh.position.y=(top+bottom)/2;mesh.scale.y=(top-bottom)/span
    }else mesh.position.y=high(y)
  }
}
