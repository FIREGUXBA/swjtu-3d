import * as T from 'three'
import {canvasMap} from './kit.js'
import shieldPaths from './assets/swjtu-shield.js'
import {METRES} from './scale.js'

export const shieldWidth=height=>height*225.92081/253.08148/METRES
let shieldMaterial
export function universityShield(){
  if(shieldMaterial)return shieldMaterial
  const map=canvasMap(914,1024,(c,w,h)=>{
    c.scale(w/225.92081,h/253.08148)
    shieldPaths.forEach((path,i)=>{
      c.fillStyle=i===1||i===2?'#0075b8':'#fff'
      c.fill(new Path2D(path),'evenodd')
    })
  })
  shieldMaterial=new T.MeshStandardMaterial({map,alphaTest:.4,roughness:.52,emissiveMap:map,emissive:0x414141})
  return shieldMaterial
}

// Project motif: a single arch and its reflection on the lake.
export function crest(ground='#e8e5d8'){
  const canvas=document.createElement('canvas')
  canvas.width=396;canvas.height=440
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=ground;ctx.fillRect(0,0,396,440)
  ctx.lineCap='round'
  ctx.strokeStyle='#19495a';ctx.lineWidth=19
  ctx.beginPath();ctx.arc(198,232,113,Math.PI,2*Math.PI);ctx.stroke()
  ctx.beginPath();ctx.arc(198,232,69,Math.PI,2*Math.PI);ctx.stroke()
  ctx.fillStyle='#d38043';ctx.beginPath();ctx.arc(198,213,18,0,Math.PI*2);ctx.fill()
  ctx.strokeStyle='#268583';ctx.lineWidth=15
  for(const [y,length] of [[260,137],[296,94],[332,47]]){
    ctx.beginPath();ctx.moveTo(198-length,y);ctx.lineTo(198+length,y);ctx.stroke()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshStandardMaterial({map,roughness:.74,emissiveMap:map,emissive:0x414141})
}
