// Offline visibility for the three flights and the deeply recessed plaza wall.
// The shader samples adjacent horizontal slices of this atlas. No second UV
// unwrap, scene lights or shadow renders are needed on the phone.
import * as T from 'three'
import sharp from 'sharp'
import {createCanvas,Path2D} from '@napi-rs/canvas'
import {makeWorld,rng} from '../../src/kit.js'
import {METRES} from '../../src/scale.js'
import {buildLibrary} from '../../src/library.js'
import {texturePath} from './output.mjs'

globalThis.Path2D=Path2D
globalThis.document={createElement:()=>createCanvas(1,1)}
const kit=makeWorld(new T.Scene()).kit(0,0,0,'图书馆')
buildLibrary(kit)
const triangles=[]
for(const {geometry,material,castShadow} of kit.finish().children){
  if(!castShadow||material.alphaTest)continue
  const p=geometry.attributes.position,ids=geometry.index.array
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i],b=ids[i+1],c=ids[i+2]
    if(Math.min(p.getZ(a),p.getZ(b),p.getZ(c))> -11)continue
    for(const j of [a,b,c])triangles.push(p.getX(j),p.getY(j)/METRES,p.getZ(j))
  }
}

// Software depth buffer seen from the sample direction. U and V are in
// pixels, and D increases towards the light source, in world coordinates.
const size=1024,depth=new Float32Array(size*size)
const projected=new Float32Array(triangles.length)
function raster(i){
  const p=projected,x=p[i],y=p[i+1],d=p[i+2]
  const u=p[i+3]-x,v=p[i+4]-y,m=p[i+6]-x,n=p[i+7]-y,det=u*n-v*m
  if(Math.abs(det)<1e-5)return
  const x0=Math.max(0,Math.ceil(x+Math.min(0,u,m))),x1=Math.min(size-1,x+Math.max(0,u,m))
  const y0=Math.max(0,Math.ceil(y+Math.min(0,v,n))),y1=Math.min(size-1,y+Math.max(0,v,n))
  for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
    const s=((k-x)*n-(j-y)*m)/det,t=((j-y)*u-(k-x)*v)/det
    if(s<0||t<0||s+t>1)continue
    const ix=j*size+k
    depth[ix]=Math.max(depth[ix],d+s*(p[i+5]-d)+t*(p[i+8]-d))
  }
}

const nx=288,nz=112,ny=80,cols=8,width=nx*cols,height=nz*ny/cols
const atlas=Buffer.alloc(width*height*3)
function expose(dir,channel){
  const u=new T.Vector3(dir.z,0,-dir.x).normalize(),v=u.clone().cross(dir)
  u.multiplyScalar(10);v.multiplyScalar(10)
  const center=new T.Vector3(0,10,-31),du=size/2-u.dot(center),dv=size/2-v.dot(center)
  depth.fill(-Infinity)
  for(let i=0;i<triangles.length;i+=3){
    const x=triangles[i],y=triangles[i+1],z=triangles[i+2]
    projected[i]=x*u.x+z*u.z+du
    projected[i+1]=x*v.x+y*v.y+z*v.z+dv
    projected[i+2]=x*dir.x+y*dir.y+z*dir.z
  }
  for(let i=0;i<projected.length;i+=9)raster(i)
  for(let layer=0;layer<ny;layer++)for(let row=0;row<nz;row++){
    const y=layer*.25+.125,z=row*.25-44.875
    let out=((Math.floor(layer/cols)*nz+row)*width+layer%cols*nx)*3+channel
    for(let col=0;col<nx;col++,out+=3){
      const x=col*.25-35.875
      const a=Math.round(x*u.x+z*u.z+du),b=Math.round(x*v.x+y*v.y+z*v.z+dv)
      if(depth[b*size+a]<x*dir.x+y*dir.y+z*dir.z+.065)atlas[out]++
    }
  }
}
// Red is diffuse skylight. Green and blue are two broad lobes of reflected
// light from the sunlit plaza, from opposite sides at noon and dusk.
const samples=[80,20,20]
for(const [channel,count] of samples.entries())for(let i=0;i<count;i++){
  const t=(i+.5)/count,angle=2.399963*i,r=Math.sqrt(t),x=r*Math.cos(angle),z=r*Math.sin(angle)
  const d=channel===0?[x,Math.sqrt(1-t),z]:channel===1?[1,.88+x*.25,-.74+z*.24]:[-1,.31+x*.13,-.55+z*.19]
  expose(new T.Vector3(...d).normalize(),channel)
}
for(let i=0;i<atlas.length;i++)atlas[i]=Math.round(atlas[i]*255/samples[i%3])
await sharp(atlas,{raw:{width,height,channels:3}}).blur(.55).webp({quality:89}).toFile(texturePath('entrance/light-volume.webp'))

// Seamless, unjointed stone for the already modelled panels. Use the same
// field across the treads, risers and forecourt at different physical scales.
const n=512,noise=new Float32Array(n*n),r=rng(281)
for(const pitch of [128,64,32,16,8,4,2,1]){
  const m=n/pitch,grid=Float32Array.from({length:m*m},()=>r()-.5)
  const at=(x,y)=>grid[y%m*m+x%m]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=Math.floor(x/pitch),b=Math.floor(y/pitch),u=x/pitch-a,v=y/pitch-b
    const near=at(a,b)*(1-u)+at(a+1,b)*u,far=at(a,b+1)*(1-u)+at(a+1,b+1)*u
    noise[y*n+x]+=(near*(1-v)+far*v)*(pitch===1?95:pitch<8?29:18)
  }
}
const grain=Buffer.from(noise.map(v=>Math.max(0,Math.min(255,128+v))))
await sharp(grain,{raw:{width:n,height:n,channels:1}}).webp({quality:87}).toFile(texturePath('entrance/stone-grain.webp'))
