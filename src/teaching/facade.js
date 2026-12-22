import * as THREE from 'three'
import {METRES} from '../scale.js'

export const storey = 3.9
export const stone = '#e0d7c3', ivory = '#eee9db', alum = '#bdc1bf'
export const charcoal = '#374449', blue = '#284553', brick = '#934f3f'
export const styles = {
  ochre:  [3.15, '#d7cfba', '#bb7951'],
  brick:  [3.7, brick, '#8a4938'],
  lab:    [3.7, brick, '#8a4938'],
  tower:  [1.96, '#834838', '#763d32'],
  north:  [3.05, '#995041', '#924734'],
  cream:  [3.4, '#d9cdbc', '#d8c9b6'],
  court:  [3.2, '#a29e97', '#878987'],
  glass:  [2.65, '#36596a', '#36596a'],
  gallery:[4.0, '#e0d9c7', '#cfc8b7']
}
const surfaces = new Map()

export function painted(key, w, h, paint) {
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
    const lab=type==='lab'
    const darkBrick = lab || ['tower','north','brick'].includes(type)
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
      const glass = type === 'glass', band = lab || type === 'brick'
      const court = type === 'court'
      const w = glass || band ? 192 : court ? 166 : grid ? 143 : type === 'north' ? 95 : 129
      const h = glass ? 192 : court ? 124 : grid ? 132 : band ? 99 : 113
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
      const frame = grid || glass ? '#233237' : court ? '#4d5658' : '#d4d0bf'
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
      if (lab) {
        // Separate the narrow opening lights from the main windows with a brick header.
        rect(0,y+20,192,10,base)
        rect(0,y+19,192,2,'#e3ddd4')
        rect(0,y+31,192,5,'#171f295e')
        rect(0,y-4,9,hh+12,base)
        rect(9,y,3,hh,'#eee8de')
      }
      if (type === 'north' || (type === 'brick' && r() < .23)) {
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
