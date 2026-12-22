import * as T from 'three'
import {canvasMap, rng} from '../../kit.js'
import {glazing} from '../../library/build.js'
import {METRES} from '../../scale.js'
import {courtBeds} from './layout.js'

// IMG_8580 and the close pass in IMG_8583 show square, dry-jointed panels.
function tiles(roof) {
  const r = rng(7919)
  const map = canvasMap(512, 512, ctx => {
    ctx.fillStyle = roof ? '#b0a298' : '#9f6555'
    ctx.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = `rgba(70,30,18,${r() * .075})`
      ctx.fillRect(x, y, 64, 64)
      ctx.fillStyle = '#2b16136b'
      ctx.fillRect(x, y, 1.25, 64)
      ctx.fillRect(x, y, 64, 1.25)
      ctx.fillStyle = '#ffddb52b'
      ctx.fillRect(x, y + 1.3, 64, 1)
      ctx.fillRect(x + 1.3, y, 1, 64)
    }
    if (roof) return
    const pixels = ctx.getImageData(0,0,512,512)
    for (let i=0; i<pixels.data.length; i+=4) {
      const grain = (r()+r()-1)*14
      for (let j=0; j<3; j++) pixels.data[i+j]+=grain
    }
    ctx.putImageData(pixels,0,0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const m = new T.MeshStandardMaterial({map, roughness: .87, vertexColors: !roof})
  if (roof) m.userData.tile = .22
  return m
}

// Reuse the procedural blinds. The guard bars sit behind the lower sash.
function windowGlass(seed) {
  const m = glazing(seed), c = m.map.image.getContext('2d')
  for (let i = 0; i < 4; i++) {
    const x = i * 128
    c.fillStyle = '#17232ace'
    c.fillRect(x, 0, 128, 9)
    c.fillRect(x, 0, 6, 384)
    c.fillRect(x + 124, 0, 4, 384)
    c.fillRect(x, 281, 128, 7)
    c.fillRect(x, 172, 128, 8)
    c.fillRect(x, 66, 128, 6)
    c.fillRect(x, 377, 128, 7)
    c.fillStyle = '#dae3deaa'
    for (let j = 10; j < 124; j += 10) c.fillRect(x + j, 289, 2, 86)
    const shade = c.createLinearGradient(0, 0, 0, 148)
    shade.addColorStop(0, '#120e10df')
    shade.addColorStop(.5, '#160c0b44')
    shade.addColorStop(1, '#160c0b00')
    c.fillStyle = shade
    c.fillRect(x, 0, 128, 148)
  }
  m.roughness = .34
  m.metalness = .16
  m.name = '三教窗玻璃'
  return m
}

function curtain(lake) {
  const map = canvasMap(768, 384, c => {
    const g = c.createLinearGradient(0, 0, 0, 384)
    g.addColorStop(0, '#49585d')
    g.addColorStop(.24, lake ? '#c9dcd8' : '#a5b9c9')
    g.addColorStop(.87, lake ? '#aabfbc' : '#8496a1')
    g.addColorStop(1, '#536369')
    c.fillStyle = g
    c.fillRect(0, 0, 768, 384)
    for (let i = 0; i < 6; i++) {
      const x = i * 128
      c.fillStyle = i % 2 ? '#18333e1a' : '#f8ffff13'
      c.fillRect(x, 0, 128, 384)
      if (!lake) {
        c.fillStyle = '#ecf1ecd0'
        for (let k = 6; k < 128; k += 13) c.fillRect(x + k, 298, 3, 86)
        c.fillRect(x, 296, 128, 4)
        if (i % 2) {
          c.fillStyle = '#2a3138'
          c.fillRect(x, 116, 128, 140)
          c.fillStyle = i === 3 ? '#586872' : '#8397a4'
          c.fillRect(x + 6, 123, 116, 122)
        }
      }
    }
  })
  map.wrapS = T.RepeatWrapping
  return new T.MeshStandardMaterial({map, roughness: .18, metalness: .16, emissiveMap: map, emissive: 0x797979, side: T.DoubleSide})
}

// Only the recessed entrance on the library side still uses a painted interior.
function vestibule() {
  const map = canvasMap(2048, 384, c => {
    c.scale(2048/1536,1.5)
    const g = c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#292e30'); g.addColorStop(.42,'#74604b')
    g.addColorStop(.45,'#876659'); g.addColorStop(1,'#41474a')
    c.fillStyle = g; c.fillRect(0,0,1536,256)
    c.strokeStyle = '#ceb58c'; c.lineWidth = 3
    for (let i = -600; i < 2200; i += 11) {
      c.beginPath(); c.moveTo(i,0); c.lineTo(768+(i-768)*.62,111); c.stroke()
    }
    for (let x = 0; x < 1536; x += 52) {
      c.fillStyle = '#1823298c'; c.fillRect(x,147,47,109)
      c.fillStyle = '#d6e1dd52'; c.fillRect(x,149,3,106)
    }
    for (const x of [418,1038]) {
      const column = c.createLinearGradient(x,0,x+63,0)
      column.addColorStop(0,'#526a6b'); column.addColorStop(.3,'#a5c0bd'); column.addColorStop(.75,'#bdd1c9'); column.addColorStop(1,'#849e9c')
      c.fillStyle = column; c.fillRect(x,0,63,256)
    }
    for (const x of [255,584,907,1234]) {
      c.fillStyle = '#ffefc9'; c.fillRect(x,52,45,3)
      c.fillStyle = '#ffdfaa28'; c.fillRect(x-4,48,53,11)
    }
  })
  return new T.MeshStandardMaterial({map, emissiveMap: map, emissive: 0x929292, roughness: .19, metalness: .28, side:T.DoubleSide})
}

function granite() {
  const r=rng(8581)
  const map=canvasMap(512,512,c=>{
    const pixels=c.getImageData(0,0,512,512)
    for(let i=0;i<pixels.data.length;i+=4){
      const grain=177+26*(r()+r()-1)-(r()<.044?38:0)
      pixels.data[i]=grain+3;pixels.data[i+1]=grain+2;pixels.data[i+2]=grain;pixels.data[i+3]=255
    }
    c.putImageData(pixels,0,0)
    for(let i=0;i<512;i+=128){
      c.fillStyle='#3a34306b';c.fillRect(i,0,1.4,512);c.fillRect(0,i,512,1.4)
      c.fillStyle='#fafafa70';c.fillRect(i+1.4,0,1,512);c.fillRect(0,i+1.4,512,1)
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.MeshStandardMaterial({map,roughness:.72})
}

// Bake shelter and contact shade in plan coordinates, shared across the incline.
export function courtPaving(granite,columns,west,east){
  const paving=granite.clone(),tile=METRES/3.6
  paving.userData.tile=tile
  paving.aoMap=canvasMap(256,512,c=>{
    c.scale(256/20.3,512/48);c.translate(8.3,9.5)
    c.fillStyle='white';c.fillRect(-8.3,-9.5,20.3,48)
    const shade=c.createLinearGradient(0,25,0,38.5)
    for(const [t,tone] of [[0,'#fff'],[.33,'#989898'],[.64,'#505050'],[1,'#aaa']])shade.addColorStop(t,tone)
    c.fillStyle=shade;c.fillRect(-8.3,25,20.3,13.5)
    c.fillStyle='#191919'
    for(const blur of [18,4]){
      c.shadowBlur=blur;c.shadowColor='#000b'
      for(const [x,z] of columns)c.fillRect(x-.22,z-.22,.44,.44)
      for(const [x,z] of courtBeds)c.fillRect(x-1.8,z-3.85,3.6,7.7)
      for(const x of [west-.5,east])c.fillRect(x,28.4,.5,10.1)
    }
  })
  paving.aoMap.colorSpace=T.NoColorSpace
  paving.aoMap.repeat.set(1/(tile*20.3),1/(tile*48))
  paving.aoMap.offset.set(8.3/20.3,38.5/48)
  return paving
}

let finishes
export function thirdFinishes() {
  return finishes ??= {
    clay: tiles(false), roof: tiles(true), windows: [0,1,2,3].map(windowGlass),
    frost: curtain(true), glass: curtain(false), lobby: vestibule(), granite: granite(),
    opal: new T.MeshStandardMaterial({map:canvasMap(64,128,c=>{
      const tint=c.createLinearGradient(0,0,0,128)
      tint.addColorStop(0,'#9cabae');tint.addColorStop(.2,'#c9d4d3');tint.addColorStop(1,'#b9c6c5')
      c.fillStyle=tint;c.fillRect(0,0,64,128)
    }),roughness:.41,metalness:.08,emissive:'#717778',side:T.DoubleSide}),
    doorGlass: new T.MeshStandardMaterial({map:canvasMap(64,128,c=>{
      const tint=c.createLinearGradient(0,0,0,128)
      tint.addColorStop(0,'#465456');tint.addColorStop(.3,'#829598');tint.addColorStop(1,'#5c696c')
      c.fillStyle=tint;c.fillRect(0,0,64,128)
    }),roughness:.16,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide}),
    steel: new T.MeshStandardMaterial({color:'#d5dbd9',metalness:.48,roughness:.28,envMapIntensity:1.7,emissive:'#3d403e'}),
    band: new T.MeshStandardMaterial({color:'#66737b',metalness:.23,roughness:.32,emissive:'#272c30'}),
    clear: new T.MeshStandardMaterial({color: '#96c6c2', roughness: .15, transparent: true, opacity: .24, side: T.DoubleSide, depthWrite: false})
  }
}
