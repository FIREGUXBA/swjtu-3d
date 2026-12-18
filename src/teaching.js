import {buildMuseum} from './museum.js'
import {fitParts,METRES} from './scale.js'
import * as THREE from 'three'

// Ground-plan dimensions are taken from the campus plan. The end walls,
// roof lights and different window systems follow photos in docs/modeling.md.
const pi = Math.PI
const storey = 3.9
const stone = '#e0d7c3', ivory = '#eee9db', alum = '#bdc1bf'
const charcoal = '#374449', blue = '#284553', brick = '#934f3f'
const styles = {
  ochre:  [3.15, '#d7cfba', '#bb7951'],
  brick:  [3.7, brick, '#8a4938'],
  tower:  [1.96, '#834838', '#763d32'],
  north:  [3.05, '#995041', '#924734'],
  cream:  [3.4, '#d9cdbc', '#d8c9b6'],
  glass:  [2.65, '#36596a', '#36596a'],
  gallery:[4.0, '#e0d9c7', '#cfc8b7']
}
const surfaces = new Map()

function painted(key, w, h, paint) {
  if (surfaces.has(key)) return surfaces.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  let seed = 1823
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  paint(ctx, random)
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const mat = new THREE.MeshLambertMaterial({map})
  surfaces.set(key, mat)
  return mat
}

// Eight different window bays over three storeys. These continue across
// adjacent facade panels, keeping the mesh footprint small at aerial scale.
function wallMaterial(type) {
  return painted(type, 1536, 576, (ctx, r) => {
    const [ ,base, accent] = styles[type]
    const rect = (x,y,w,h,c) => { ctx.fillStyle = c; ctx.fillRect(x,y,w,h) }
    const darkBrick = ['tower','north','brick'].includes(type)
    rect(0,0,1536,576,base)
    if (darkBrick) {
      for (let j = 0; j < 144; j++) {
        for (let i = -1; i < 128; i++) {
          rect(i*12+j%2*6, j*4, 11.5, 3.7, r() < .5 ? '#370c001b' : '#f5ce8c15')
        }
        rect(0,j*4,1536,.45,'#f1e2a518')
      }
    }
    for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) {
      ctx.save()
      ctx.translate(192*i, 192*row)
      const gallery = type === 'gallery', grid = type === 'tower'
      const glass = type === 'glass', band = type === 'brick'
      const w = glass || band ? 192 : grid ? 143 : type === 'north' ? 95 : 129
      const h = glass ? 192 : grid ? 132 : band ? 99 : 113
      const x = (192-w)/2, y = glass ? 0 : gallery ? 13 : 26
      if (!darkBrick) {
        rect(0,0,192,192,'rgba(26,26,22,' + (r()*.05) + ')')
        rect(0,0,192,1,'#55574759')
        rect(0,0,1,192,'#59574726')
        rect(0,143,192,1,'#59574735')
      }
      if (type === 'ochre') rect(x-4,y+h+4,w+8,75,accent)
      if (gallery) {
        rect(0,0,192,192,'#33353433')
        rect(0,0,192,40,'#000d1344')
        rect(20,56,52,124,'#53443b')
        rect(24,60,44,117,'#784e34')
        rect(29,64,34,46,'#273c42')
        rect(58,119,8,3,'#eff4df')
        rect(95,57,68,85,stone)
        rect(98,60,62,79,'#47626b')
        rect(129,60,2,79,stone)
      }
      const hh = gallery ? 25 : h
      rect(x-6,y-4,w+12,hh+10,'#34291547')
      rect(x,y,w,hh,'#1a2e39')
      const grad = ctx.createLinearGradient(0,y,0,y+hh)
      const variation = r()
      grad.addColorStop(0, glass ? '#426b7a' : '#263a44')
      grad.addColorStop(.17, glass ? '#668995' : variation < .4 ? '#486a77' : '#547584')
      grad.addColorStop(.68, glass ? '#476777' : '#364e58')
      grad.addColorStop(1,'#263c45')
      rect(x+2,y+3,w-4,hh-5,grad)
      const panes = grid ? 1 : band ? 4 : glass ? 2 : 3
      const frame = grid || glass ? '#233237' : '#d4d0bf'
      const a = w/panes
      for (let p = 0; p < panes; p++) {
        const u = x+p*a
        if (r() < .45 && !glass && !gallery) {
          const blind = grid ? 20 + Math.floor(95*r()) : hh-3
          const width = grid ? a-6 : a*(.2+r()*.7)
          rect(u+3,y+3,width,blind,'#c7c3b662')
          for (let k = 0; k < width; k+=5) rect(u+3+k,y+3,2,blind,'#f4f2e517')
        } else rect(u,y,a,hh,'rgba(5,19,25,' + (r()*.19) + ')')
        rect(u,y,3,hh,frame)
        rect(u+3,y,1.5,hh,'#10232799')
        if (!glass && r()<.085) rect(u+3,y+5,a-4,hh-10,'#152229a8')
      }
      rect(x+w-3,y,3,hh,frame)
      if (!gallery) rect(x,y+hh*(grid?.52:.29),w,3,frame)
      if (type === 'ochre') rect(x,y+hh*.8,w,2,frame)
      rect(x,y,w,2,frame)
      rect(x,y+hh-2,w,2,frame)
      if (!glass && !gallery) {
        rect(x-4,y+hh+1,w+8,3,grid ? accent : '#dddbc3')
        rect(x-4,y+hh+4,w+8,5,'#27251f4d')
      }
      if (type === 'north' || (band && r() < .23)) {
        rect(53,148,92,33,'#331f1c77')
        for (let j = 0; j < 6; j++) rect(56,148+j*5,86,2,'#ac8871')
      }
      ctx.restore()
    }
    const data = ctx.getImageData(0,0,1536,576)
    for (let p=0;p<data.data.length;p+=4) {
      const grain = r()*8-4
      for (let j=0;j<3;j++) data.data[p+j] += grain
    }
    ctx.putImageData(data,0,0)
  })
}

// Reuse the facade textures for the dormitories and engineering buildings.
export function facade(kit, x, y, z, w, h, d, floors, type, angle=0) {
  const body = kit.box(x,y,z,w,h,d,wallMaterial(type),angle)
  body.geometry = body.geometry.clone()
  const uv=body.geometry.attributes.uv
  const cols = length => Math.max(1,Math.round(length*METRES/styles[type][0]))/8
  const u=cols(w), side=cols(d)
  for (let i=0; i<uv.count; i++) {
    uv.setXY(i,uv.getX(i)*(i<8 ? side : u),uv.getY(i)*floors/3)
  }
  return body
}

function chalkboard() {
  return painted('chalk',1536,384,ctx=>{
    const paint = ctx.createLinearGradient(0,0,0,384)
    paint.addColorStop(0,'#27584f')
    paint.addColorStop(1,'#1e423f')
    ctx.fillStyle=paint
    ctx.fillRect(0,0,1536,384)
    ctx.fillStyle='#ecefdb'
    ctx.font='40px KaiTi, serif'
    ctx.fillText('桥梁工程   ·   简支梁的弯矩图',65,65)
    ctx.font='italic 32px Georgia, serif'
    ctx.fillText('R₁ = R₂ = q L / 2',70,160)
    ctx.fillText('M (x) = q x ( L − x ) / 2',70,231)
    ctx.fillText('Mmax = q L² / 8',70,305)
    ctx.lineWidth=3
    ctx.strokeStyle='#e5ecd6'
    const line=(x,y,a,b)=>{
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
    }
    for(const y of [63,147,222]) line(650,y,1400,y)
    for(let x=650;x<=1400;x+=50) {
      line(x,63,x,147);line(x,147,x+6,132);line(x,147,x-6,132)
    }
    for(const x of [650,1400]) {
      line(x,147,x+17,173);line(x,147,x-17,173);line(x-17,173,x+17,173)
    }
    ctx.beginPath()
    ctx.moveTo(650,222)
    ctx.quadraticCurveTo(1025,444,1400,222)
    ctx.stroke()
    ctx.strokeStyle='#f8d284'
    for(let x=675;x<1400;x+=25) line(x,222,x,333-111*((x-1025)/375)**2)
    ctx.fillText('q',1015,41)
    ctx.fillText('M',1450,266)
  })
}

export function buildTeaching(kit, number) {
  const { group, box, block, cylinder, sign, mat } = kit
  function skin(x,z,w,d,floors,type,y=0,angle=0) {
    return facade(kit,x,y+floors*storey/2,z,w,floors*storey,d,floors,type,angle)
  }
  function solid(x,y,z,w,h,d,color,angle=0) {
    box(x,y,z,w,h,d,color,angle)
    block(x,z,w,d,angle)
  }

  // Local coordinate system on each wing. The court and street elevations
  // have different treatments, especially in the connected first buildings.
  function wing(x,z,w,d,n,type,yaw=0,opts={}) {
    const y0 = opts.base ?? 0
    const h=n*storey, top=y0+h
    const red=['north','brick','tower'].includes(type)
    const trim = opts.trim ?? (red ? styles[type][1] : stone)
    const c=Math.cos(yaw), s=Math.sin(yaw)
    const X=(a,b)=>x+c*a+s*b, Z=(a,b)=>z-s*a+c*b
    function panel(a,y,b,ww,hh,dd,col) {
      box(X(a,b),y,Z(a,b),ww,hh,dd,col,yaw)
    }
    if (type==='north') {
      skin(x,z,w,d,n-1,type,y0,yaw)
      skin(x,z,w+.04,d+.04,1,'cream',top-storey,yaw)
    } else skin(x,z,w,d,n,type,y0,yaw)
    if(y0) panel(0,y0-.065,0,w,.14,d,stone)
    if (!y0) block(x,z,w,d,yaw)
    panel(0,y0+.23,0,w+.2,.46,d+.2,y0?trim:'#978e80')
    panel(0,top+.03,0,w+.32,.6,d+.3,trim)
    panel(0,top+.34,0,w+.51,.13,d+.5,red?'#8b7765':ivory)
    panel(0,top+.41,0,w-.34,.08,d-.33,'#a8a398')
    for (const side of [-1,1]) {
      for (const j of [-1,1]) panel((w/2-.19)*side,y0+h/2,(d/2-.19)*j,.62,h,.62,trim)
      const step=styles[type][0]
      const facade = (wide,len,depth) => {
        const reps = Math.max(1, Math.round(len/step))
        const edge = (u,y,dist,l,height,thick,col)=>{
          if(wide) panel(u,y,dist*side,l,height,thick,col)
          else panel(dist*side,y,u,thick,height,l,col)
        }
        const repeat=type==='brick'?4:type==='north'?3:1
        for(let i=repeat;i<reps;i+=repeat) {
          const u=len*(i/reps-.5)
          edge(u,y0+h/2,depth/2+.05,red?.32:.44,h,.28,trim)
        }
        if (type!=='ochre') for(let f=1;f<n;f++) {
          const stripe = type==='tower' ? .57 : type==='north' ? .24 : .17
          edge(0,y0+storey*f,depth/2+.1,len+.12,stripe,.4,trim)
        }
      }
      facade(true,w,d)
      facade(false,d,w)
    }
    if (opts.stairs) {
      // Enclosed roof stair and screened mechanical vents.
      const b=d*.12
      panel(0,top+1.53,b,Math.min(7,w*.65),2.4,Math.min(9,d*.45),trim)
      panel(0,top+2.78,b,Math.min(7,w*.65)+.4,.19,Math.min(9,d*.45)+.4,alum)
      for(let i=0;i<6;i++) panel(0,top+1.3+i*.15,b+Math.min(9,d*.45)/2,3.8,.078,.09,charcoal)
      for (let j=0;j<4;j++) {
        const px=w*.25-j*1.45
        panel(px,top+.95,-d*.32,1.16,1.02,1.36,alum)
        cylinder(X(px,-d*.32),top+1.5,Z(px,-d*.32),.43,.43,.086,charcoal,10)
      }
    }
  }

  function glassEnd(x,z,w,d,n,shade=true) {
    const h=n*storey
    skin(x,z,w,d,n,'glass')
    block(x,z,w,d)
    box(x,h+.08,z,w+.28,.29,d+.28,alum)
    for(let f=0;f<n;f++) {
      box(x,f*storey+.08,z,w+.12,.24,d+.12,shade?alum:charcoal)
      if(!shade)continue
      for(let i=0;i<4;i++) {
        const y=f*storey+1.16+i*.7
        box(x,y,z+d/2+.26,w+.16,.11,.68,alum)
        for(const dx of [-1,1]) box(x+dx*(w/2+.12),y,z,.41,.095,d+.12,alum)
      }
    }
  }

  function portico(z,width,h,style=stone) {
    const depth=3.85
    box(0,h,z+depth/2,width+.7,.5,depth+.4,style)
    box(0,h+.34,z+depth/2,width+.93,.17,depth+.5,alum)
    box(0,h-.5,z+depth-.16,width,.66,.55,style)
    for (let i=0;i<4;i++) {
      const u=(i/3-.5)*(width-1.3)
      solid(u,h/2,z+depth-.3,.64,h,.64,style)
      box(u,.25,z+depth-.3,.79,.5,.79,'#928977')
    }
    for(let j=-1;j<=1;j++) box(j*width/3,h-.26,z+1.8,width*.19,.12,.24,ivory)
  }

  // The second teaching building and its neighbor have projected metal
  // eaves with a circular cutout and a single free-standing column.
  function oculus(x,z,w) {
    const h=storey*5+.67
    const outline = new THREE.Shape()
    outline.moveTo(-w/2,-5)
    outline.lineTo(w/2,-5)
    outline.lineTo(w/2,5)
    outline.lineTo(-w/2,5)
    outline.closePath()
    const light = new THREE.Path()
    light.absarc(0,-1.72,1.99,0,2*pi,true)
    outline.holes.push(light)
    const geo = new THREE.ExtrudeGeometry(outline,{depth:.43,bevelEnabled:false,curveSegments:18})
    geo.rotateX(-pi/2)
    const mesh = new THREE.Mesh(geo,mat(alum))
    mesh.position.set(x,h,z)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    const px=x-Math.sign(x)*3.2
    cylinder(px,h/2,z+.96,.29,.32,h,alum,20)
    for(let k=0;k<12;k++) cylinder(px,k*1.72+.44,z+.96,.33,.33,.045,'#838786')
    cylinder(px,.26,z+.96,.53,.56,.52,'#a7a194')
    block(px,z+.96,.86,.86)
  }

  function barrel(z,width) {
    const radius=5.66
    const cladding=painted('barrel',768,512,(ctx)=>{
      ctx.fillStyle='#bcc2c4'
      ctx.fillRect(0,0,768,512)
      for(let i=0;i<12;i++){
        ctx.fillStyle='#748084';ctx.fillRect(i*64,0,i%3===0?5:1,512)
        ctx.fillStyle='#e2e7e7';ctx.fillRect(i*64+5,0,1,512)
      }
      for(let i=0;i<10;i++) {
        ctx.fillStyle='#747e81';ctx.fillRect(0,i*51.2,768,1)
      }
      for(let i=0;i<4;i++) for(let v=3;v<7;v++) {
        ctx.fillStyle='#495a5e';ctx.fillRect(i*192+67,v*51.2,58,51)
        ctx.fillStyle='#577b75';ctx.fillRect(i*192+71,v*51.2+4,50,43)
      }
    })
    // The barrel runs along X, with its curved edge projecting toward -Z.
    const shell=new THREE.CylinderGeometry(radius,radius,width,32,1,true,pi/2,pi)
    shell.rotateZ(pi/2)
    const uv=shell.attributes.uv
    for(let i=0; i<uv.count;i++)uv.setXY(i,1-uv.getY(i),1-uv.getX(i))
    const mesh=new THREE.Mesh(shell,cladding)
    mesh.position.set(0,radius,z)
    mesh.receiveShadow=mesh.castShadow=true
    group.add(mesh)
    block(0,z-radius/2,width,radius)
    for (const f of [-.5,-.25,0,.25,.5]){
      const rib=cylinder(width*f,radius,z,radius+.043,radius+.043,.125,'#747d80',48)
      rib.rotation.z=pi/2
    }
    box(0,radius,z+2,width,2*radius,4.1,alum)
    block(0,z+2,width,4.1)
  }

  function gallery(side,edge,z,len,n) {
    const center=side*(edge-1.25)
    skin(side*edge,z,.23,len,n,'gallery')
    for(let f=1;f<=n;f++){
      box(center,f*storey,z,2.7,.28,len,stone)
      if(f===n)break
      for(let i=0;i<3;i++) box(side*(edge-2.53),f*storey+.45+i*.33,z,.056,.065,len,charcoal)
    }
    const bays=Math.ceil(len/6)
    for(let k=0;k<=bays;k++) {
      const at=z+len*(k/bays-.5)
      solid(side*(edge-2.42),n*storey/2,at,.32,n*storey,.4,stone)
      if(k===bays) continue
      for(let f=1;f<n;f++) box(side*(edge-2.53),f*storey+.6,at+len/bays/2,.055,1.1,.056,charcoal)
    }
  }

  function nameplate(at,y,w=9) {
    box(0,y,at,w+1.13,1.27,.18,'#67493a')
    sign(number+' 号 教 学 楼',0,y,at+.107,w,.85,'#fff2d8')
  }

  if(number===1 || number===2) {
    const two=number===2
    const off=two?20.45:20.03
    for (const side of [-1,1]) {
      const a=side*(two?0:-.104)
      const xx=side*off
      wing(xx,-3,12,70,5,'ochre',a,{stairs:true})
      const end=xx+Math.sin(a)*36.6
      glassEnd(end,33.92,11.92,5.4,5)
      oculus(end,38.1,13.55)
      if(two) gallery(side,14.39,11,42,5)
    }
    wing(0,-32, two?29:40,11.7,5,'ochre')
    barrel(-37.97,20.35)
    if(two) {
      wing(0,0,29,9,4,'ochre')
      wing(0,36.66,29.7,9.65,3,'ochre',0,{base:storey*2})
      portico(37.45,25.5,storey*2,stone)
      nameplate(41.66,8.37)
      classroom(kit,solid)
    } else {
      wing(0,15.65,26.6,11,5,'ochre')
      wing(0,34.1,25.7,5.7,2,'cream',0,{base:storey*2})
      portico(36.8,22.5,storey*2)
      nameplate(40.96,8.33)
    }
    return
  }

  if(number===3) {
    wing(0,-20,50,34,5,'tower')
    wing(0,-25.4,49.7,19.9,10,'tower',0,{base:5*storey,stairs:true})
    for(const s of [-1,1]) {
      wing(s*19.63,12.36,10.7,30.89,5,'tower')
      box(s*24.77,10*storey,-25.45,.63,10*storey+.95,20.5,'#a76249')
    }
    wing(0,30.9,50,9.6,5,'tower',0,{trim:'#884c3d'})
    glassEnd(0,36,14,.63,3,false)
    box(0,5.04,36.6,17.87,.38,2.1,charcoal)
    nameplate(36.56,6.05)
    return
  }

  // South teaching group, arranged as a trapezoidal court, two rectangular
  // courts and a smaller square court. Glass blocks enclose the stairs.
  if ([4,5,6,7].includes(number)) {
    const [w,d,n]=({4:[59,94,6],5:[48,78,5],6:[46,52,5],7:[29.3,38,5]})[number]
    const half=d/2, end=half-4
    const side=number===7?6.5:10
    const taper = number===4 ? 7 : 0
    const skinType = number===4?'cream':'brick'
    const span = d-24
    const rot = Math.atan(taper/span)
    for (const s of [-1,1]){
      wing(s*(w-side-taper)/2,-1.9,side,span+.5,n,skinType,s*rot,{stairs:number!==7})
      glassEnd(s*(w/2-side*.4),end-4.55,side*.8,11.5,n,false)
      if(number===4) {
        box(s*23.7,11,end,.81,22,1.1,'#975137')
      }
    }
    wing(0,-half+5.7,w-2*taper,9.76,n,skinType)
    if(number===4){
      wing(0,end-5,w-1.55*side,10,n-2,skinType,0,{base:2*storey})
      buildMuseum(kit)
    }else{
      wing(0,end-5,w-1.55*side,10,n,skinType)
      const exitWidth = (w-side*1.55)*.58
      glassEnd(0,end+.15,exitWidth,.65,1,false)
      box(0,4.19,end+.94,exitWidth+1.4,.35,2,stone)
    }
    const top=n*storey
    box(0,top+2.45,end-5,w-1.2*side,.46,13,alum)
    for(let s=-3; s<=3; s++)cylinder(s*(w-1.4*side)/6,top+1.23,end-.88,.21,.21,2.38,alum)
    box(0,top+1.28,end-6,w-2*side,2.39,7.8,charcoal)
    box(w*.23,top*.59,end-3.9,.54,top*1.18,9.78,brick)
    nameplate(end+.23,top-.15,number===7?6.4:8.2)
    if(number===4) {
      wing(0,10,35,8,3,'cream')
    }
    return
  }

  if(number===9) {
    for(const s of [-1,1]) wing(s*20.4,-.8,11.1,67,5,'north',0,{stairs:true})
    wing(0,-28,29.85,12.58,5,'north')
    wing(0,1.75,30.1,8,4,'north')
    wing(0,25.4,30,10.4,2,'cream',0,{base:2*storey})
    portico(30.56,30.8,2*storey)
    box(0,storey,32.2,30,.89,4.2,stone)
    nameplate(34.45,storey,8)
  } else if(number===8) {
    wing(-25.5,3.5,10,47,5,'cream',.092,{stairs:true})
    wing(25,-4,11.6,46,5,'cream',-.08,{stairs:true})
    wing(0,-20,43,10.4,5,'cream',.128)
    wing(0,18.34,43.5,10,5,'cream',.092)
    wing(0,-3.7,41,7.65,3,'north')
    glassEnd(0,22.98,13,3.7,5)
    nameplate(25,4.25)
  } else {
    for(const s of [-1,1]) wing(s*17.88,-.56,10,35.3,4,'cream',0,{stairs:true})
    wing(0,-13.77,25.8,8.75,4,'cream')
    wing(0,11.18,25.8,9.56,4,'cream')
    glassEnd(0,16.25,12,1,2,false)
    box(0,4.77,17.56,14,.35,3.67,alum)
    nameplate(16.91,5.63)
  }
}

// The lobby, inner courtyard and classroom are an illustrative, navigable
// interior. The real building's room arrangements are not surveyed.
function classroom({group,box,cylinder,block,floor,sign},solid) {
  const wall='#eee7d9', baseboard='#858981', steel='#717c82'
  const timber='#bb7342', honey='#d7a469', oak='#9c5738'
  const lit=new THREE.MeshBasicMaterial({color:'#fff8da'})
  const tile=painted('tile',256,256,(c,r)=>{
    c.fillStyle='#dcd6ca'
    c.fillRect(0,0,256,256)
    for(let i=0;i<3200;i++){
      c.fillStyle = i%2 ? '#846c5438':'#ffffff65'
      c.fillRect(r()*256,r()*256,r()*4,2)
    }
    c.strokeStyle='#7e796d'
    c.lineWidth=1
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)c.strokeRect(64*i,64*j,64,64)
  })
  tile.map.repeat.set(9,12)
  box(0,.027,23.7,29,.105,38.4,tile)
  floor((x,z)=>Math.abs(x)<=14.5 && z>=4.5 && z<=42.9 ? .08 : null)
  solid(0,.216,13.5,12,.29,6,'#aaa293')
  box(0,.365,13.5,11.6,.062,5.6,'#788944')
  for (let j=0;j<2;j++) {
    const dir=j?1:-1
    box(0,.428,13.5+2.91*dir,12.2,.13,.31,stone)
    box(5.91*dir,.428,13.5,.31,.13,5.56,stone)
    for (let i=0;i<13;i++) {
      const v=2.14+.09*Math.sin(i*5.9)
      const r=.44+.04*Math.sin(i*7.8)
      cylinder(-5+i*.83,.55,13.5+dir*v,r*.75,r,.38+.07*Math.sin(i*2.1),
        ['#58733c','#627d41','#688549'][(i+j)%3],8)
    }
  }
  for (const x of [-6,6]) {
    box(x,.084,37.7,.23,.01,10.45,baseboard)
    box(x,.084,37.7,.05,.016,10.45,ivory)
  }
  // Classroom doors face the colonnade. The central pair is open.
  solid(0,2.03,21.91,15.72,4.06,.29,wall)
  box(0,4.16,27.93,16.14,.35,12.71,wall)
  box(0,4.39,26.6,16.3,.18,10.53,alum)
  box(0,5.98,33.25,15.75,3.56,2.05,stone)
  box(0,3.47,34.1,15.72,1.44,.25,wall)
  box(0,2.76,34.1,2.94,.13,.32,oak)
  box(0,3.28,34.28,1.45,.53,.07,blue)
  sign('2101',0,3.28,34.32,1.13,.4,ivory)
  sign('竢实扬华    自强不息',0,5.86,34.297,8,.95,'#952f21')
  box(0,1,22.07,15.43,1.8,.085,'#cec6b2')
  box(0,.18,22.14,15.43,.2,.09,baseboard)
  box(0,2.12,22.19,8.55,2.17,.15,steel)
  box(0,2.12,22.276,8.35,2.01,.04,chalkboard())
  box(0,1.06,22.27,8.68,.083,.17,alum)
  box(2.15,1.14,22.315,.2,.095,.095,'#d39d49')
  box(-1.25,1.123,22.307,.12,.039,.041,ivory)
  box(0,3.54,22.34,6.62,.18,.2,ivory)
  // Hanging projector, fluorescent fixtures and a large wall clock.
  box(0,3.76,27.05,.07,.64,.07,alum)
  box(0,3.41,27.05,.57,.16,.42,ivory)
  cylinder(.12,3.41,26.83,.061,.061,.07,charcoal).rotation.x=pi/2
  cylinder(5.72,2.96,22.12,.31,.31,.12,steel,28).rotation.x=pi/2
  cylinder(5.72,2.96,22.19,.279,.279,.03,ivory,28).rotation.x=pi/2
  box(5.72,3.063,22.218,.016,.206,.018,charcoal)
  box(5.64,2.96,22.218,.177,.018,.018,charcoal)
  for(const x of [-5.5,-2,2,5.5]) for(const z of [24.25,27.8,31.45,37.5]) {
    const y=z>34?7.42:3.8
    box(x,y,z,.32,.12,1.78,alum)
    box(x,y-.07,z,.25,.04,1.71,lit)
    box(x,y+.15,z,.055,.22,1.31,steel)
  }
  // Pairs of chest-height window sills with open transoms toward the courts.
  for(const s of [-1,1]) {
    const x=s*7.71
    solid(x,.54,28,.27,1.08,12.23,wall)
    box(x,3.71,28,.3,.58,12.23,wall)
    box(x,1.06,28,.39,.09,12.21,stone)
    box(x,2.98,28,.1,.064,12.15,steel)
    box(x,.19,28,.35,.21,12.21,baseboard)
    for(let j=0;j<=12;j++){
      const thick=j%3 ? .061 : .32
      box(x,2.25,22+j,thick,2.38,thick,j%3?steel:ivory)
    }
    solid(s*4.62,1.4,34.1,6.42,2.85,.26,wall)
    solid(s*1.395,1.37,33.45,.1,2.73,1.31,oak)
    box(s*1.395,1.7,33.21,.108,1.27,.53,blue)
    box(s*1.34,1.19,32.94,.12,.062,.22,alum)
    box(s*5,.75,34.255,4.8,1.35,.08,'#cfbf9e')
    box(s*5,2.032,34.28,4.21,1.1,.08,'#99724b')
    for(let j=0;j<7;j++) {
      const px=s*5-1.7+j*.56
      box(px,2.03,34.335,.46,.71,.035,j%3?'#fcf4da':'#dfedf1')
      for(let i=0;i<5;i++) box(px,2.24-i*.075,34.356,i?.35:.26,.018,.016,i?'#91a3aa':'#b7543e')
    }
    // Benches and planters under the open gallery.
    for(const z of [14,38.8]) {
      const u=10.25*s
      solid(u,.538,z,.62,.12,3.3,timber)
      for(const az of [-1,1]) box(u,.26,z+az*1.15,.55,.52,.18,charcoal)
      box(u+s*.27,.85,z,.1,.47,3.32,timber)
    }
    const u=7.98*s
    cylinder(u,.49,36,.52,.37,.83,'#c9bb9a')
    cylinder(u,.923,36,.47,.47,.026,'#504737')
    block(u,36,.9,.9)
    for(let k=0;k<14;k++) {
      const a=pi*k/7
      const leaf=cylinder(u+.23*Math.cos(a),1.29+(k%2)*.18,36+.23*Math.sin(a),
        .008,.116,1.07,k%2?'#578246':'#335e36',6)
      leaf.rotation.order='YXZ'
      leaf.rotation.x=.42+k%4*.17
      leaf.rotation.y=pi/2-a
    }
  }
  // One low lectern and a clear central aisle to the blackboard.
  solid(-2.39,.64,23.82,1.53,1.18,.79,oak)
  box(-2.39,1.26,23.82,1.69,.1,.92,timber)
  box(-2.39,.77,24.225,1.14,.71,.06,honey)
  box(-2.4,1.47,23.86,.6,.36,.087,charcoal).rotation.x=-.37
  box(-2.4,1.37,23.86,.18,.22,.18,charcoal)
  const colors=['#447598','#ad5037','#63866a','#d7aa52']
  for(let row=0;row<9;row++) {
    const z=25.4+row*.86
    for (const x of [-5.88,-4.18,-2.48,-.96,.96,2.48,4.18,5.88]) {
      const start=group.children.length
      block(x,z+.1,2.27/METRES,1.07/METRES)
      box(x,.848,z,2.34,.079,.55,honey)
      box(x,.655,z-.203,2.19,.315,.064,timber)
      box(x,.533,z+.548,2.14,.082,.407,timber)
      box(x,.796,z+.723,2.15,.346,.059,honey)
      for(const s of [-1,1]){
        const pos=x+s*.91
        box(pos,.45,z,.095,.754,.3,steel)
        box(pos,.484,z+.651,.068,.79,.067,steel)
        box(pos,.128,z+.29,.13,.095,.989,steel)
      }
      if ((row+Math.sign(x))%3 || Math.abs(x)>4) {
        const px=x+.47*Math.sign(x), a=Math.sign(x)*row*.056
        box(px,.914,z,.312,.047,.367,colors[(row+(x<0?2:0))%4],a)
        box(px,.932,z,.304,.022,.357,ivory,a)
        box(px,.953,z,.324,.02,.369,colors[(row+(x<0?2:0))%4],a)
      }
      fitParts(group,start,x,z)
    }
  }
}
