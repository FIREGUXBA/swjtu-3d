// Project the actual library from a cosine-weighted sky hemisphere onto
// the two walking surfaces. Re-run after moving piers, stairs or furniture.
import {createCanvas,Path2D} from '@napi-rs/canvas'
import sharp from 'sharp'
import * as T from 'three'
import {makeWorld,rng} from '../../src/kit.js'
import {buildLibrary} from '../../src/library.js'
import {floorHeight,walkHeight} from '../../src/library/layout.js'
import {METRES} from '../../src/scale.js'
import {texturePath} from './output.mjs'

globalThis.Path2D=Path2D
globalThis.document={createElement:()=>createCanvas(1,1)}
const kit=makeWorld(new T.Scene()).kit(0,0,0,'图书馆')
buildLibrary(kit)
const objects=kit.finish().children.filter(m=>m.castShadow&&!m.material.alphaTest)
const samples=256, scale=16

// Scan-convert a projected triangle into a binary shadow mask. Drawing the
// union makes the result independent of mesh order and overlapping parts.
function triangle(mask,w,h,ax,ay,bx,by,cx,cy){
  if(ay>by){let t=ay;ay=by;by=t;t=ax;ax=bx;bx=t}
  if(ay>cy){let t=ay;ay=cy;cy=t;t=ax;ax=cx;cx=t}
  if(by>cy){let t=by;by=cy;cy=t;t=bx;bx=cx;cx=t}
  const long=(cx-ax)/(cy-ay),low=(bx-ax)/(by-ay),high=(cx-bx)/(cy-by)
  for(let y=Math.max(0,Math.ceil(ay));y<cy&&y<h;y++){
    const a=ax+long*(y-ay),b=y<by?ax+low*(y-ay):bx+high*(y-by)
    const l=Math.max(0,Math.ceil(Math.min(a,b))),r=Math.min(w,Math.ceil(Math.max(a,b)))
    if(l<r)mask.fill(1,y*w+l,y*w+r)
  }
}

async function bake(height,x0,z0,width,depth){
  const w=width*scale,h=depth*scale,mask=new Uint8Array(w*h),hits=new Uint16Array(w*h)
  const points=[]
  for(const {geometry:g} of objects){
    const a=g.attributes.position,ids=g.index.array
    for(let i=0;i<ids.length;i+=3){
      const y=[0,1,2].map(k=>(a.getY(ids[i+k])-height)/METRES)
      if(Math.max(...y)<.025||Math.min(...y)>6)continue
      for(let k=0;k<3;k++)points.push((a.getX(ids[i+k])-x0)*scale-.5,(a.getZ(ids[i+k])-z0)*scale-.5,Math.max(0,y[k])*scale)
    }
  }
  for(let i=0;i<samples;i++){
    const u=(i+.5)/samples,slope=Math.sqrt(u/(1-u)),dx=Math.cos(i*2.399963)*slope,dz=Math.sin(i*2.399963)*slope
    const range=scale*(.25+5.75*((i*73)%samples/samples)**2)/Math.hypot(1,slope)
    mask.fill(0)
    for(let j=0;j<points.length;j+=9){
      const a=points[j+2],b=points[j+5],c=points[j+8]
      if(Math.min(a,b,c)>range)continue
      triangle(mask,w,h,points[j]+a*dx,points[j+1]+a*dz,points[j+3]+b*dx,points[j+4]+b*dz,points[j+6]+c*dx,points[j+7]+c*dz)
    }
    for(let k=0;k<hits.length;k++)hits[k]+=mask[k]
  }
  const pixels=Uint8Array.from(hits,n=>Math.round(255*(1-n/samples)))
  return sharp(pixels,{raw:{width:w,height:h,channels:1}}).blur(.7).png().toBuffer()
}

const lower=await bake(walkHeight,-68,-2,136,34)
const upper=await bake(floorHeight,-16,-28,32,42)
const map=await sharp({create:{width:136*scale,height:76*scale,channels:3,background:'#ffffff'}})
  .composite([{input:lower,left:0,top:0},{input:upper,left:0,top:34*scale}]).png().toBuffer()
await sharp(map).removeAlpha().resize(1632).webp({quality:90}).toFile(texturePath('shared/floor-ao.webp'))

// Tileable granite. Keep the existing 12 x 24 running bond in one UV repeat.
const n=768,r=rng(983),tiles=Array.from({length:288},()=>r()-.5)
const noise=new Float32Array(n*n)
for(const pitch of [128,64,32,16,8,4,2,1]){
  const m=n/pitch,grid=Float32Array.from({length:m*m},()=>r()-.5)
  const at=(x,y)=>grid[(y%m)*m+x%m]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=Math.floor(x/pitch),b=Math.floor(y/pitch),u=x/pitch-a,v=y/pitch-b
    noise[y*n+x]+=((1-u)*at(a,b)+u*at(a+1,b))*(1-v)+((1-u)*at(a,b+1)+u*at(a+1,b+1))*v
  }
}
const rgb=Buffer.alloc(n*n*3),height=new Float32Array(n*n),normal=Buffer.alloc(rgb.length)
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const row=y>>5,u=(x+(row%2)*32)%n,i=y*n+x,tile=tiles[row*12+(u>>6)]
  const edge=Math.min(u%64,64-u%64,y%32,32-y%32)
  const grain=noise[i]*7+(r()-.5)*23
  const tone=edge===0?104+grain:178+tile*24+grain+(edge===1?8:0)
  height[i]=edge===0?-.37:tile*.13+grain*.004
  rgb.set([tone+6,tone+2,tone-8-tile*7],i*3)
}
const h=(x,y)=>height[((n+y)%n)*n+(n+x)%n]
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=h(x-1,y)-h(x+1,y),dy=h(x,y+1)-h(x,y-1)
  normal.set([128+dx*118,128+dy*118,255-60*(dx*dx+dy*dy)],3*(x+y*n))
}
for(const [name,data] of [['color',rgb],['normal',normal]]){
  await sharp(data,{raw:{width:n,height:n,channels:3}}).webp({quality:86}).toFile(texturePath(`lakeside/paving-${name}.webp`))
}
