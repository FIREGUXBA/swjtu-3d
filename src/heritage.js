import {crest} from './identity.js'
import {registration} from './survey.js'
import * as THREE from 'three'

// Local axes: +Y up, +Z towards the visitor. All dimensions in metres.
const PI = Math.PI
const sides = [-1, 1]

function mesh(k, geometry, material, x, y, z, yaw = 0) {
  const object = new THREE.Mesh(geometry, material.isMaterial ? material : k.mat(material))
  object.position.set(x, y, z)
  object.rotation.y = yaw
  object.castShadow = object.receiveShadow = true
  k.group.add(object)
  return object
}

function profile(k, points, depth, material, x, y, z, yaw = 0) {
  const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, v)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geometry.translate(0, 0, -depth / 2)
  return mesh(k, geometry, material, x, y, z, yaw)
}

function arc(rx, ry, count = 24) {
  return Array.from({ length: count + 1 }, (_, i) => [
    rx * Math.cos(PI * i / count), ry * Math.sin(PI * i / count),
  ])
}

// A solid spandrel with a clear passage below it, plus the moulding in relief.
function arch(k, x, y, z, radius, rise, height, depth, lip, fill, trim, yaw = 0) {
  const curve = arc(radius, rise)
  profile(k, [...curve, [-radius, height], [radius, height]], depth, fill, x, y, z, yaw)
  const rim = [...curve, ...arc(radius + lip, rise + lip).reverse()]
  profile(k, rim, depth + lip, trim, x, y, z, yaw)
}

function span(k, a, b, width, depth, color) {
  const dir = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2])
  const part = k.box((a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, width, dir.length(), depth, color)
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  return part
}

function disc(k, x, y, z, radius, depth, color, segments = 20) {
  const m = k.cylinder(x, y, z, radius, radius, depth, color, segments)
  m.rotation.x = PI / 2
  return m
}

function grain(color, variation, repeat = 1) {
  // Fine mineral flecks and larger aggregates, reproducible on each visit.
  const n = 256
  const pixels = new Uint8Array(n * n * 4)
  let seed = 4739
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const scale = Array.from({length: n*n / 16}, () => rng() - 0.5)
  for (let i=0; i<n*n; ++i) {
    const f = scale[Math.floor(i / (n*4)) * n/4 + Math.floor(i%n / 4)]
    const l = Math.max(60, Math.min(255, 222 + (rng() + rng() - 1 + f * 0.5) * variation))
    pixels.set([l, l, l, 255], i*4)
  }
  const map = new THREE.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(repeat, repeat)
  map.generateMipmaps = true
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.needsUpdate = true
  return new THREE.MeshStandardMaterial({map, color, roughness: 0.84})
}

function plaque(k, x, y, z, w, h, yaw, text, bg, top, bottom, coverage = .84) {
  if (typeof document === 'undefined') {
    k.sign(text, x, y, z, w, h, top, bg, yaw)
    return
  }
  const c = document.createElement('canvas')
  c.height = 256
  c.width = Math.round(c.height * w / h)
  const ctx = c.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.font = 'bold 189px STXingkai, KaiTi, STKaiti, "Kaiti SC", FangSong, serif'
  const g = ctx.createLinearGradient(0, 36, 0, 218)
  g.addColorStop(0, top)
  g.addColorStop(.45, bottom)
  g.addColorStop(.68, top)
  g.addColorStop(1, bottom)
  ctx.fillStyle = g
  ctx.shadowBlur = 7
  ctx.shadowOffsetX = 4
  ctx.shadowOffsetY = 7
  ctx.shadowColor = '#170e09c0'
  Array.from(text).forEach((char, i) => {
    const px = c.width * (.5 + ((i + .5) / text.length - .5) * coverage)
    ctx.fillText(char, px, c.height * .54)
  })
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const panel = new THREE.MeshStandardMaterial({map, roughness:.78})
  mesh(k, new THREE.PlaneGeometry(w,h), panel, x,y,z,yaw).castShadow = false
}

// The gate carries a carved shield on each projecting pier, on its outer face only.
function shield(k, x, y, z, stone, edge) {
  k.box(x,y,z,1.37,1.51,.052,edge)
  mesh(k,new THREE.PlaneGeometry(1.27,1.41),crest('#efdcbe'),x,y,z+.036)
}

export function buildGate(k) {
  const {box, block, cylinder} = k
  const stone = grain(0xb4805c, 114, 1.8)
  const mid = grain(0xc6936c, 101)
  const light = grain(0xd8ad83, 100)
  const shade = 0x886041
  const dark = 0x684939
  arch(k,0,5.85,0,3.8,2.91,3.77,2.0,.2,stone,mid)
  profile(k,[...arc(4.09,3.2),...arc(4.21,3.32).reverse()],2.23,mid,0,5.85,0)
  profile(k,[...arc(4.24,3.35),...arc(4.29,3.4).reverse()],2.1,shade,0,5.85,0)
  profile(k,[[-.24,0],[.24,0],[.42,.90],[-.42,.90]],2.44,light,0,8.61,0)
  box(0,9.53,0,1.02,.11,2.53,mid)
  box(0,10.64,0,12.68,2.08,2.04,stone)
  box(0,9.68,0,13.46,.14,2.30,shade)
  box(0,11.57,0,13.5,.15,2.34,shade)
  box(0,11.76,0,14,.25,2.64,mid)
  box(0,11.95,0,14.34,.14,2.93,light)
  box(0,12.12,0,14.62,.18,3.69,dark)
  // The beam and capitals share a continuous coping line. The narrow
  // shadows beside the piers belong to the lower portal, not another cap.
  const copingDepth=4.16
  box(0,12.26,0,14.75,.12,copingDepth,mid)
  for (const [w,y,h] of [[11.7,12.63,.65],[5.32,13.18,.48],[4.19,13.62,.42]]) {
    box(0,y,0,w,h,1.76,stone)
    box(0,y+h*.5,0,w+.13,.08,1.88,shade)
    for(let x=.58; x<w*.48; x+=1.16) for (const s of sides) {
      box(x*s,y,0,.016,h-.04,1.78,shade)
    }
  }
  cylinder(0,15,0,.027,.043,3,0x899391,8)
  for (const s of sides) {
    box(0,10.66,s*1.05,6.98,1.47,.10,shade)
    box(0,10.66,s*1.11,6.89,1.39,.07,0xf0e7d7)
  }
  plaque(k,0,10.66,1.153,6.86,1.36,0,'交通大学','#f6efe1','#c99946','#52331c',.74)
  plaque(k,0,10.66,-1.153,6.86,1.36,PI,'唐山路礦學堂','#ede7dd','#241d19','#111117',.91)

  for (const s of sides) {
    const x = 5.49*s
    // Main pier, column bases, fluted cornice and carved capital.
    block(x,0,3.38,3.74)
    box(x,4.8,0,3.38,9.6,2.06,stone)
    box(x,1.05,0,3.36,2.1,3.60,mid)
    box(x,.15,0,3.48,.30,3.76,shade)
    box(x,2.16,0,3.32,.15,3.66,light)
    box(x,5.83,0,3.74,.17,2.34,mid)
    box(x,5.68,0,3.53,.13,2.23,shade)
    for (const f of sides) {
      box(x,1.2,f*1.811,2.16,1.14,.04,shade)
      box(x,1.2,f*1.84,1.97,.96,.04,stone)
      for(const v of sides){
        const u = x+v*.53
        cylinder(u,5.9,f*1.38,.35,.38,7.24,mid,20)
        for(const [y,r,h] of [[2.33,.45,.17],[2.48,.40,.12],[8.58,.395,.11],
          [9.25,.39,.10],[9.37,.45,.14],[9.48,.49,.09]]) {
          cylinder(u,y,f*1.38,r,r,h,light)
        }
        for(let i=0;i<9;++i) cylinder(u,2.89+i*.68,f*1.38,.38-i*.003,.38-i*.003,.014,shade)
      }
      const sideX = 10.33*s
      for(let i=0;i<12;++i) {
        box(x,2.38+i*.626,1.037*f,3.35,.016,.018,shade)
        if(i<8) box(sideX,.64+i*.65,.881*f,1.34,.018,.026,shade)
      }
    }
    for (const [y,w,h,d,mat] of [
      [9.57,2.48,.15,3.88,shade],[9.71,2.69,.14,4,light],[10.65,2.59,1.77,3.71,mid],
      [11.6,2.85,.17,3.92,shade],[11.77,3.11,.17,3.98,mid],[11.95,3.56,.19,4.04,dark],
      [12.1,3.69,.15,4.10,light],[12.26,3.82,.16,copingDepth,mid],[12.87,1.43,1.1,2.4,stone],
      [12.75,1.50,.19,2.45,shade],
    ]) box(x,y,0,w,h,d,mat)
    profile(k,[[-.72,0],[.72,0],[0,.25]],2.42,stone,x,13.4,0)
    disc(k,x,12.76,0,.15,2.64,light)
    box(x,10.66,1.87,2.39,1.63,.10,shade)
    box(x,10.66,1.94,2.27,1.54,.07,mid)
    shield(k,x,10.66,2.01,light,shade)
    // Lower portals and stone scrolls.
    block(s*10.27,0,1.46,2.1)
    box(10.27*s,3.38,0,1.46,6.76,1.74,stone)
    box(10.27*s,.32,0,1.56,.64,2.08,mid)
    for(const [y,w] of [[5.40,1.58],[6.46,1.62],[6.72,1.85]]) box(10.27*s,y,0,w,.14,2.14,mid)
    arch(k,8.36*s,3.78,0,1.18,1.12,2.98,1.70,.12,stone,mid)
    for(let a=.24; a<PI; a+=.24) {
      const d = Math.min(2.76/Math.sin(a), 2.15 / Math.abs(Math.cos(a)))
      span(k,[s*8.36+Math.cos(a)*1.33,3.78+Math.sin(a)*1.27,0],
        [s*8.36+Math.cos(a)*d,3.78+Math.sin(a)*d,0],.026,1.731,shade)
    }
    box(9.39*s,6.82,0,6.14,.19,2.88,shade)
    box(9.49*s,6.95,0,6.33,.09,3.14,mid)
    const wing = Array.from({length:15},(_,i) => [s*(6.43+3.55*i/14), 7.78+1.93*(1-i/14)**2.85])
    profile(k,[[6.43*s,6.98], ...wing, [9.98*s,6.98]],1.85,mid,0,0,0)
    profile(k,[...wing, ...wing.map(([u,v])=>[u,v+.105]).reverse()],2.04,shade,0,0,0)
    span(k,[6.6*s,7.01,0],[7.9*s,8.06,0],.16,2.06,light)
    disc(k,s*9.99,7.4,0,.43,2.02,mid)
    disc(k,s*9.99,7.4,0,.30,2.1,shade)
    disc(k,s*9.99,7.4,0,.21,2.16,light)
  }
}

export function buildMonument(k) {
  const {box, block} = k
  const stone = grain(0xe4c7ae, 109)
  const bronze = 0x4b5d58, green = 0x44726d, raised = 0xd9b796
  const glass = new THREE.MeshStandardMaterial({color:0x609e98, transparent:true, opacity:.64, roughness:.19})
  const z = -.9
  block(0, z, 24, 3.1)
  box(0,.13,z,24,.26,3.16,0x8e918a)
  box(0,.30,z,23.6,.14,2.96,0xc9c1af)
  const wall = [[-8.1,0],[-7.43,4.1],[0,4.8],[7.43,4.1],[8.1,0]]
  profile(k,wall,1.08,stone,0,.36,z)
  box(0,2.42,z+.59,6.87,1.83,.12,0x313b40)
  plaque(k,0,2.42,z+.659,6.76,1.76,0,'華揚實竢','#54616a','#1e292f','#27343d',.96)
  const patina=0x293e48
  // The circular emblems sit in a shallow notch at the ridge. The raised
  // concentric borders catch the light from either direction of approach.
  for(const s of sides){
    disc(k,0,4.31,z+s*.59,.823,.15,patina,40)
    disc(k,0,4.31,z+s*.68,.755,.05,0x778e90,40)
    disc(k,0,4.31,z+s*.72,.71,.05,patina,40)
    for(let i=0;i<48;i++){
      const a=i*PI/24
      box(.62*Math.sin(a),4.31+.62*Math.cos(a),z+s*.755,.042,.105,.028,0x809294).rotation.z=-a
    }
    disc(k,0,4.31,z+s*.75,.512,.026,0x72878a,36)
    disc(k,0,4.31,z+s*.77,.476,.027,patina,36)
    for(let j=-2;j<=2;j++)box(j*.145,4.33,z+s*.792,.072,.59-.038*j*j,.025,0x80989a)
    for(const y of [4.15,4.31,4.52])box(0,y,z+s*.794,.63,.036,.027,0x80989a)
    for(const y of [1.21,2.27,3.33,4.39])box(0,y,z+s*.542,16.15-.33*y,.013,.008,0xba9d85)
    for(let j=-4;j<=4;j++)box(j*1.75,2.67-.08*Math.abs(j),z+s*.542,.012,4.57-.16*Math.abs(j),.008,0xba9d85)
  }
  // Low relief of the old gate, an arched bridge and a train.
  for (const s of sides) {
    const x = 5.32*s
    arch(k,x,1.68,z+.553,.85,.67,1.23,.045,.094,raised,0xd2ad90)
    box(x,3.03,z+.58,2.82,.29,.07,raised)
    box(x,3.32,z+.58,2.24,.22,.074,raised)
    for(const a of sides) {
      box(x+a*.99,1.76,z+.58,.28,2.28,.08,raised)
      box(x+a*.99,2.68,z+.65,.39,.19,.09,0xcfae92)
    }
    for(let i=0;i<4;++i) {
      arch(k,(i+.5)*s,.66,z+.57,.5,.29,.41,.085,.035,raised,0xcaa888)
      box(s*(7.58+(i+.5)*.98),1.91,z,.955,3.08,.1,glass)
    }
    box(9.5*s,3.48,z,4.16,.068,.13,green)
    box(11.64*s,1.93,z,.085,3.22,.15,green)
    box(10.1*s,1.87,z-.1,1.71,2.5,.18,0x415f5a)
  }
  box(0,.37,z+1.07,22,.31,.82,0x673c35)
  const leaves = new THREE.IcosahedronGeometry(1,0)
  for(let i=0;i<132;++i) {
    const flower = mesh(k,leaves,[0x952642,0x712435,0xa43f46,0xba4e4a,0x83243b][i%5],
      -10.93+i/6,.62+.065*Math.cos(i*1.9),z+1.03+.18*Math.sin(i*2.1))
    flower.scale.set(.29,.22,.25)
    flower.rotation.y=i
  }
  // Historical seals on the reverse face, visible from the teaching walk.
  for(const [x,y,r] of [[5.86,2.99,.425],[4.61,1.32,.535],[2.69,1.88,.635],[-2.58,3.15,.51],[-2.66,1.15,.59]]){
    disc(k,x,y,z-.59,r,.108,patina)
    disc(k,x,y,z-.652,r*.83,.031,bronze)
    disc(k,x,y,z-.675,r*.74,.024,patina)
    for(let i=0;i<8;i++)box(x+Math.cos(i*PI/4)*r*.48,y+Math.sin(i*PI/4)*r*.48,z-.69,r*.103,r*.26,.014,bronze).rotation.z=i*PI/4
  }
  for(const [x,y,w,h] of [[0,2.24,1.56,1.53],[3.46,3.4,2.28,.4],[1.46,1.23,.57,.58],[-4.54,3.55,1.52,.32],[-4.41,1.86,.97,1.02],[-6.43,2,.43,2.48]]){
    box(x,y,z-.577,w,h,.09,patina)
    for(let j=-1;j<=1;j++)box(x+j*w*.255,y,z-.63,w*.155,h*.56,.037,bronze)
  }
  const line=[[6.4,1.48],[3,2.92],[1.47,2.5],[-2.15,3.64],[-6.94,2.1]]
  for(let j=1;j<line.length;j++)span(k,[...line[j-1],z-.554],[...line[j],z-.554],.032,.022,0xbba389)
  box(0,.305,z-1.09,22,.22,.81,0x86775d)
}

export function buildBell(k) {
  const {box,cylinder,block} = k
  const posts = 0x623c2c, trim = 0xb08551, shadow = 0x643f28
  const stone = grain(0xe0b877,88)
  const metal = new THREE.MeshStandardMaterial({color:0xa5814d, metalness:.37, roughness:.58})
  for(let i=0;i<3;++i) {
    cylinder(0,.075+.15*i,0,3.13-.24*i,3.13-.24*i,.15,0xb6aa94,40)
    cylinder(0,.142+.15*i,0,3.17-.24*i,3.17-.24*i,.035,0xe2d4bb,40)
  }
  k.floor((x,z)=>{
    const r=Math.hypot(x,z)
    return r < 2.69 ? .45 : r < 2.93 ? .30 : r < 3.17 ? .15 : null
  })
  for (const s of sides) {
    for(const t of sides) {
      const x = 1.45*s, z = 1.45*t
      block(x,z,.45,.45)
      cylinder(x,1.91,z,.161,.185,2.92,posts)
      for(const [y,r,h,mat] of [[.51,.265,.11,trim],[.62,.23,.12,posts],[1.19,.19,.12,trim],
        [2.99,.225,.16,shadow],[3.12,.224,.07,trim],[3.51,.344,.08,posts]]) {
        cylinder(x,y,z,r,r,h,mat)
      }
      cylinder(x,3.32,z,.325,.188,.33,posts,8)
      box(x,3.59,z,.52,.15,.52,trim)
      box(x,4.22,z,.44,1.17,.44,stone)
    }
    for(const [x,z,yaw] of [[0,1.45*s,0],[1.45*s,0,PI/2]]){
      arch(k,x,3.60,z,1.25,.65,1.20,.43,.10,stone,trim,yaw)
      profile(k,[[-.2,0],[.2,0],[.28,.78],[-.28,.78]],.69,trim,x,4.11,z,yaw)
    }
  }
  box(0,4.84,0,3.5,.11,3.5,shadow)
  box(0,4.92,0,3.55,.065,3.55,trim)
  cylinder(0,5.25,0,.056,2.44,.60,0x507c72,4).rotation.y=PI/4
  cylinder(0,5.56,0,.055,.105,.16,trim)
  cylinder(0,4.06,0,.063,.084,1.55,shadow)
  mesh(k,new THREE.TorusGeometry(.185,.064,8,24),metal,0,3.31,0)
  const section = [[.052,3.26],[.37,3.20],[.53,3.09],[.59,2.96],[.61,2.08],[.64,1.85],
    [.73,1.56],[.87,1.31],[.89,1.20],[.81,1.20],[.67,1.50],[.56,1.92],[.49,2.92],[0,3.06]]
  const geometry = new THREE.LatheGeometry(section.reverse().map(([r,h])=>new THREE.Vector2(r,h)),64)
  const pos = geometry.attributes.position
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i)
    if(y<1.6) pos.setY(i,y+.07*(1.6-y)/.4*Math.cos(8*Math.atan2(pos.getX(i),pos.getZ(i))))
  }
  geometry.computeVertexNormals()
  mesh(k,geometry,metal,0,0,0)
  for(const [y,r] of [[3.02,.582],[2.92,.596],[2.85,.599],[2.19,.612],[2.12,.613],[1.96,.637],[1.63,.725]]){
    cylinder(0,y,0,r+.009,r+.012,.032,trim,32)
  }
  for(let i=0;i<24;++i){
    const a=i*PI/12
    box(.605*Math.sin(a),2.53,.605*Math.cos(a),.012,.58,.018,trim,a)
  }
  cylinder(0,1.6,0,.035,.053,1.12,shadow)
  cylinder(0,1.04,0,.113,.125,.16,shadow)
  block(0,0,1.4,1.4)
}

// The three engines in the university's rail garden. X runs parallel to the tracks.
const iron=0x21262b, rubber=0x192029, rim=0x8e969c, red=0xab2722
const cream=0xece7d6, brass=0xd3a355, glass=0x263d49
const railY=.248

function wheel(k, x, z, radius, spoked=false) {
  const y = railY + radius
  disc(k,x,y,z,.098,1.64,iron,10)
  for(const s of sides) {
    const h = z+s*.735
    disc(k,x,y,h,radius,.18,iron)
    disc(k,x,y,h+s*.093,radius*.964,.05,rim)
    disc(k,x,y,h+s*.127,radius*.87,.045,spoked ? red : rubber)
    if(spoked) {
      disc(k,x,y,h+s*.159,radius*.775,.03,iron)
      for(let i=0;i<8;++i) {
        k.box(x,y,h+s*.19,.058,radius*1.59,.072,red).rotation.z = i*PI/8
      }
    }
    disc(k,x,y,z+s*.958,.153,.16,spoked ? red : iron,12)
    disc(k,x,y,z+s*1.061,.084,.066,rim,12)
  }
}

function axial(k,x,y,z,r,d,color,segments=24) {
  k.cylinder(x,y,z,r,r,d,color,segments).rotation.z=PI/2
}

function headlamp(k,x,y,z,r,s) {
  axial(k,x,y,z,r,.13,iron,16)
  axial(k,x+s*.073,y,z,r*.86,.036,rim,16)
  axial(k,x+s*.105,y,z,r*.7,.04,0xf9e5ae,16)
}

function coupler(k,x,z,s) {
  k.box(x,.89,z,.67,.23,.24,iron)
  k.box(x+s*.34,.89,z,.19,.32,.4,0x34383b)
  for(const t of sides) {
    axial(k,x,.89,z+t*.75,.10,.53,iron,10)
    axial(k,x+s*.23,.89,z+t*.75,.18,.11,0x3b4041,12)
  }
}

function steamEngine(k,z) {
  const {box,block,cylinder,sign}=k
  const steel=0x32383c, jacket=0x29343b, band=0x565c61
  block(-10.05,z,22.1,3.13)
  box(-6,1.43,z,13.5,.27,2.28,iron)
  for(const x of [-7.91,-6.45,-4.99,-3.53]) wheel(k,x,z,.706,true)
  for(const x of [-10.9,-9.58,-2.1,-.89]) wheel(k,x,z,.44)
  box(-5.85,1.76,z,13.49,.16,2.91,steel)
  box(.63,1.28,z,.24,.64,2.87,red)
  coupler(k,.82,z,1)
  for(let i=-5;i<=5;i++) {
    span(k,[.68,.96,z+i*.227],[.97,.53,z+i*.252],.071,.076,iron)
  }
  box(.97,.53,z,.16,.13,2.73,red)
  axial(k,-4.57,2.72,z,.97,9.44,jacket,32)
  axial(k,-.9,2.72,z,.996,2.22,iron,32)
  for (let i=0;i<6;i++) axial(k,-8.61+i*1.24,2.72,z,1,.062,band,32)
  // Front smokebox hatch, hand wheel, headlight and locomotive number.
  axial(k,.206,2.72,z,.98,.14,steel,32)
  axial(k,.293,2.72,z,.806,.091,iron,32)
  axial(k,.346,2.72,z,.64,.062,jacket,32)
  for (let i=0;i<16;i++) {
    const a=i*PI/8
    axial(k,.306,2.72+Math.cos(a)*.876,z+Math.sin(a)*.876,.039,.08,rim,6)
  }
  mesh(k,new THREE.TorusGeometry(.226,.033,6,16),band,.462,2.64,z,PI/2)
  axial(k,.418,2.64,z,.07,.21,band,12)
  for(let i=0;i<3;i++) box(.46,2.64,z,.05,.45,.04,band).rotation.x=i*PI/3
  box(.406,3.15,z,.087,.254,.88,red)
  sign('JS 8328',.458,3.15,z,.8,.213,'#fff1da',null,PI/2)
  headlamp(k,.16,3.82,z,.205,1)
  cylinder(-.90,3.87,z,.293,.338,.62,iron)
  cylinder(-.90,4.15,z,.343,.31,.15,steel)
  cylinder(-.90,4.245,z,.256,.26,.043,0x0f1113)
  for(const [x,r] of [[-3.69,.40],[-5.27,.52],[-7.31,.37]]) {
    cylinder(x,3.73,z,r*.87,r,.49,jacket)
    cylinder(x,4,z,r*.57,r*.90,.096,steel)
  }
  for(const x of [-6.20,-6.69]){
    cylinder(x,3.85,z,.086,.122,.47,brass,10)
    cylinder(x,4.08,z,.13,.11,.057,brass,10)
  }
  // Cab, tender, and six-wheeled tender bogies.
  box(-10.73,2.78,z,3.5,2.21,2.86,jacket)
  profile(k,[[-1.61,0],[-1.61,.12],[-1.03,.32],[1.03,.32],[1.61,.12],[1.61,0]],
    3.99,iron,-10.73,3.86,z,PI/2)
  box(-16.86,1.28,z,8.15,.28,2.92,steel)
  box(-16.86,2.29,z,7.99,1.8,2.85,jacket)
  box(-17.45,3.29,z,6.78,.29,2.78,iron)
  for(const x of [-20.1,-19,-17.9,-15.9,-14.8,-13.7]) wheel(k,x,z,.438)
  coupler(k,-21.06,z,-1)
  for(const s of sides) {
    const yaw=s===1 ? 0 : PI
    box(-5.88,1.74,z+s*1.465,13.5,.087,.045,cream)
    box(-6.84,1.14,z+s*1.135,7.72,.135,.113,0xb9b4a2)
    for(let i=0;i<4;++i){
      const x=-7.91+i*1.46
      disc(k,x,1.14,z+s*1.222,.105,.08,band,12)
    }
    span(k,[-6.45,1.14,z+s*1.25],[-1.737,.922,z+s*1.25],.10,.087,cream)
    axial(k,-1.68,.946,z+s*1.173,.32,1.182,steel)
    axial(k,-1.17,.946,z+s*1.173,.33,.061,rim)
    box(-.95,2.79,z+s*1.193,1.97,1.82,.056,jacket)
    box(-.95,3.7,z+s*1.21,2,.064,.09,steel)
    for(let i=0;i<7;i++) {
      const x=-8.45+i*.966
      box(x,2.895,z+s*1.047,.046,.077,.294,band)
      box(x,2.275,z+s*1.02,.083,.36,.148,steel)
    }
    axial(k,-5.18,2.905,z+s*1.14,.034,7.27,brass,10)
    axial(k,-5.19,2.23,z+s*1.072,.084,7.24,iron,10)
    for(let i=0;i<3;++i) {
      const x=-11.79+i*1.05
      box(x,3.286,z+s*1.442,.9,.833,.065,band)
      box(x,3.286,z+s*1.49,.781,.73,.061,glass)
      box(x,3.29,z+s*1.53,.039,.73,.045,iron)
    }
    box(-10.71,2.43,z+s*1.455,1.62,.343,.065,red)
    sign('建设 8328',-10.71,2.43,z+s*1.499,1.515,.302,'#fff2d1',null,yaw)
    sign('建设 B 型',-16.89,2.29,z+s*1.452,2.55,.50,'#f5f1db',null,yaw)
    for (const x of [-19,-14.8]){
      box(x,.892,z+s*1.084,3.23,.3,.24,steel)
      for(let j=-1;j<=1;j++) disc(k,x+j*1.1,.91,z+s*1.24,.176,.172,iron,12)
    }
    for(let i=0;i<12;i++) box(-20.73+i*.69,2.295,z+s*1.432,.029,1.78,.04,steel)
    for(let i=0;i<5;i++) box(-12.015,.55+i*.225,z+s*1.472,.646,.058,.16,band)
    for(const t of sides) box(-12.015+t*.35,1.41,z+s*1.491,.047,1.88,.063,rim)
  }
}

function pantograph(k,x,z) {
  // Articulated collectors, raised just above the roof.
  for(const s of sides){
    const p=z+s*.518
    k.box(x,4.369,p,2.26,.103,.135,iron)
    for(const t of sides){
      const u=x+t*.851
      k.cylinder(u,4.24,p,.089,.089,.23,0x874f37,8)
      for(let j=0;j<3;j++) k.cylinder(u,4.20+j*.052,p,.141,.141,.035,0x573128,8)
      span(k,[x+t*.33,4.4,p],[x+t*1.15,4.77,p],.067,.071,brass)
      span(k,[x+t*1.15,4.77,p],[x+t*.15,5.21,p],.067,.071,brass)
      disc(k,x+t*1.15,4.77,p,.075,.106,iron,8)
    }
    k.box(x+s*.15,5.225,z,.078,.069,2.18,iron)
  }
}

function mainline(k, x, z, electric) {
  const {box,block,cylinder,sign}=k
  const paint = electric?0x566465:0x32565a
  const stripe = electric?cream:0xe1aa58
  const roof = electric?0x616663:0xaab2ba
  const number = electric ? 'SS1 0818' : 'DF4 7019'
  const lower = electric?0x465355:0x84929f
  block(x,z,20.4,3.36)
  box(x,1.29,z,19.78,.42,2.99,iron)
  box(x,1.792,z,19.91,.79,3.145,lower)
  box(x,2.69,z,20.06,1.77,3.25,paint)
  box(x,3.49,z,19.92,.72,3.12,electric?cream:paint)
  box(x,1.89,z,20.12,electric?.16:.115,3.278,stripe)
  box(x,2.902,z,20.13,electric?.249:.112,3.284,stripe)
  if(electric)box(x,3.36,z,20.09,.86,3.267,cream)
  profile(k,[[-1.65,0],[-1.57,.233],[-1.09,.396],[1.09,.396],[1.57,.233],[1.65,0]],20.13,roof,x,3.775,z,PI/2)
  for(const s of sides){
    const xf=x+s*10.036
    const yaw = s*PI/2
    const sideYaw=s>0 ? 0:PI
    for(let i=-1;i<=1;++i) wheel(k,x+s*6.37+i*1.726,z,.498)
    box(x+s*9.727,1.033,z,.69,.78,2.948,electric?iron:red)
    for(let i=0;i<3;++i)box(x+s*10.098,.68+i*.16,z,.085,.084,2.86,electric?red:iron)
    coupler(k,xf+s*.12,z,s)
    headlamp(k,xf,3.938,z,.194,s)
    box(xf+s*.048,1.89,z,.075,electric?.16:.24,3.21,stripe)
    box(xf+s*.105,1.89,z,.106,.264,1.166,red)
    sign(number,xf+s*.168,1.89,z,1.104,.218,'#fff7dc',null,yaw)
    if(electric)profile(k,[[-.85,2.98],[0,2.08],[.85,2.98]],.058,cream,xf+s*.094,0,z,yaw)
    for(const t of sides){
      box(xf+s*.014,3.347,z+t*.736,.084,.763,1.389,iron)
      box(xf+s*.068,3.342,z+t*.736,.046,.679,1.273,glass)
      span(k,[xf+s*.112,3.055,z+t*.553],[xf+s*.112,3.229,z+t*1.206],.045,.032,iron)
      if(!electric)span(k,[xf+s*.085,2.889,z+t*1.562],[xf+s*.085,2.191,z],.091,.204,stripe)
      box(xf+s*.031,2.368,z+t*1.112,.106,.26,.469,iron)
      for(const a of sides) headlamp(k,xf+s*.116,2.36,z+t*1.112+a*.103,.082,s)
      box(x+t*6.37,.934,z+s*1.181,5.017,.284,.34,iron)
      for(let j=-1;j<=1;j++){
        const u=x+t*6.37+j*1.726
        disc(k,u,.909,z+s*1.347,.198,.126,lower,12)
        disc(k,u,.909,z+s*1.422,.112,.065,rim,10)
        for (let n=0;n<4;n++) cylinder(u+.483,.784+n*.092,z+s*1.339,.153,.153,.055,lower,8)
      }
      const cab=x+t*8.976
      box(cab,3.354,z+s*1.58,1.47,.734,.113,rim)
      box(cab,3.354,z+s*1.644,1.326,.63,.052,glass)
      box(cab,3.354,z+s*1.675,.057,.633,.035,iron)
      const door=x+t*7.501
      box(door,2.635,z+s*1.648,1.022,2.166,.055,lower)
      box(door,2.638,z+s*1.687,.946,2.1,.056,paint)
      box(door,3.237,z+s*1.725,.61,.682,.05,glass)
      for (const j of sides) box(door+j*.59,2.192,z+s*1.704,.044,1.68,.061,rim)
      for (let j=0;j<4;j++) box(door,.534+j*.236,z+s*1.489,.779,.066,.255,iron)
    }
    axial(k,xf+s*.166,2.535,z,.266,.034,electric?red:cream)
    for(const t of sides) {
      box(xf+s*.202,2.406,z+t*.07,.053,.242,.049,electric?cream:paint)
    }
    axial(k,xf+s*.208,2.594,z,.136,.048,electric?cream:paint)
    axial(k,xf+s*.244,2.598,z,.081,.043,electric?red:cream)
    box(x,1.13,z+s*1.03,5.33,.626,.613,lower)
    for(let i=-4;i<=4;i++) {
      const u=x+i*1.481
      const vent = electric||Math.abs(i)>=3
      box(u,3.33,z+s*1.634,1.239,.61,.061,vent ? iron : glass)
      if (vent) for(let j=0;j<6;j++) box(u,3.077+j*.097,z+s*1.681,1.23,.044,.061,electric?cream:paint)
      else box(u,3.33,z+s*1.679,.054,.61,.033,rim)
      box(u-.712,2.723,z+s*1.626,.019,1.561,.015,lower)
    }
    box(x,2.391,z+s*1.647,2.09,.385,.061,red)
    sign(number,x,2.396,z+s*1.687,1.945,.308,'#fff3e0',null,sideYaw)
    for(const i of [-1,1]) box(x+i*4.86,2.291,z+s*1.638,3.132,.045,.052,stripe)
  }
  if(electric){
    for(const s of sides) {
      pantograph(k,x+s*6.041,z)
      box(x+s*1.961,4.258,z,3.049,.241,1.726,lower)
      for(let i=-3;i<=3;i++) box(x+s*1.961+i*.374,4.417,z,.111,.11,1.653,roof)
    }
    axial(k,x,4.382,z-.926,.047,10.86,brass,8)
  }else {
    for(let i=-2;i<=2;i++) {
      const u=x+i*2.539
      cylinder(u,4.191,z,.963,.981,.104,rim,18)
      cylinder(u,4.26,z,.829,.82,.047,lower,18)
      for(let j=-4;j<=4;j++) box(u+j*.174,4.302,z,.044,.046,Math.sqrt(.71-(j*.174)**2)*2,rim)
    }
  }
}

export function buildTrains(k) {
  const {box} = k
  const gravel=grain(0x928e85,222,4.5)
  // Platform road and its turnout. SS1 lies on the diverging line, with
  // the straight through road still visible beside it in the yard photos.
  const platform=-4.76,split=-4,join=38,slope=.094
  const branch=x=>platform-slope*(Math.min(join,x)-split)
  const tracks=[platform,0,4.45]
  function rails(length,z,offset=0){
    const n=Math.ceil(length/8),w=length/n
    for(let i=0;i<n;i++)box((i+.5)*w-length/2,.048+offset,z,w,.096,3.61,gravel)
    for(const s of sides){
      box(0,.198,z+s*.7175,length,.102,.091,0x7d5d46)
      box(0,.249+offset,z+s*.7175,length,.031,.102,0x999088)
    }
  }
  for (const z of tracks) {
    rails(143.5,z)
    for(let i=0;i<205;i++){
      const x=-71.4+i*.70,d=z===platform&&x>split?z-branch(x):0
      const c=[0x715c48,0x62534b,0x5d4e44][i%3]
      if(d>2.65)box(x,.123,branch(x),.237,.096,2.541,c)
      const extra=d>2.65?0:d
      box(x,.123,z-extra/2,.237,.096,2.541+extra,c)
    }
    for (const s of sides) {
      for(const f of sides){
        span(k,[s*71.55,.24,z+.72*f],[s*70.8,1.09,z+.72*f],.128,.128,iron)
        box(s*70.81,.658,z+.72*f,.12,.865,.124,iron)
      }
      box(s*70.80,1.106,z,.161,.193,2.006,0x9f3721)
      k.block(s*71.13,z,.94,1.93)
    }
  }
  const mid=(split+join)/2,angle=Math.atan(slope)
  k.atSite(registration(0,0,mid,branch(mid),angle),()=>rails((join-split)/Math.cos(angle),0,.003))
  k.atSite(registration(0,0,(71.75+join)/2,branch(join)),()=>rails(71.75-join,0,.003))
  box(70.8,.57,branch(join),.48,1.13,2.03,0xc5bcb0)
  k.block(70.8,branch(join),.48,2.03)
  // Switch stand with the yellow and black direction board.
  k.cylinder(split,.82,-2.83,.045,.084,1.52,iron,8)
  axial(k,split,1.56,-2.83,.15,.21,iron,12)
  axial(k,split-.113,1.56,-2.83,.096,.04,rubber,12)
  box(split,.795,-2.37,.065,.87,.39,0xe3ae45)
  for(const s of sides)box(split,.81,-2.37+s*.096,.078,.075,.249,iron).rotation.x=-s*.62
  k.block(split,-2.61,.22,.88)
  const first=k.group.children.length
  k.atSite(registration(0,0,-44.1,0),()=>steamEngine(k,tracks[2]))
  mainline(k,51,tracks[1],false)
  k.atSite(registration(0,0,16.4,branch(16.4),angle),()=>mainline(k,0,0,true))
  for(let i=0;i<first;i++)k.group.children[i].userData.track=true
  k.floor((x,z)=>Math.abs(x)<71.75&&(tracks.some(axis=>Math.abs(z-axis)<1.79)||
    (x>split&&Math.abs(z-branch(x))<1.79))?.175:null)
}
