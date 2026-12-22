import * as T from 'three'
import {rng,surface} from '../kit.js'
import {texture,relief} from '../ground-surfaces.js'
import {METRES} from '../scale.js'
import {pitch as axis} from './layout.js'

// Periodic patches of worn aggregate, sampled in texels like the bevels.
function patches(n,step,random){
  const width=n/step,grid=Float32Array.from({length:width*width},()=>random()-.5)
  return (x,y)=>{
    const u=Math.floor(x/step),v=Math.floor(y/step),right=(u+1)%width
    const a=v*width,b=(v+1)%width*width,t=x/step-u
    return T.MathUtils.lerp(T.MathUtils.lerp(grid[a+u],grid[a+right],t),
      T.MathUtils.lerp(grid[b+u],grid[b+right],t),y/step-v)
  }
}

function paving(name,ground,period,cells,seed){
  const brick=ground==='brick',slate=ground==='granite'
  const random=rng(seed),n=cells>16?1024:512,pitch=n/cells
  const grain=patches(n,4,random),cloud=patches(n,32,random)
  const tones=Float32Array.from({length:cells*cells},()=>random()+random()-1)
  const colour=new Uint8ClampedArray(n*n*4),height=new Float32Array(n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,a=x/pitch,b=y/pitch
    let u=Math.floor(a),v=Math.floor(b),w=1,d=1
    if(brick){
      // Both halves of an interlocked brick share a tone and an unbroken face.
      const phase=(u-v)&3
      if(phase<2){u-=phase;w=2}else{v-=3-phase;d=2}
    }else if(slate){
      v-=(u+v)&1;d=2
    }
    const tone=tones[((v+cells)%cells)*cells+(u+cells)%cells]
    const grit=grain(x,y),dust=random()+random()-1
    const across=Math.min(b-v,v+d-b),along=Math.min(a-u,u+w-a)
    const edge=Math.max(0,Math.min(along,across)*pitch+.65*grit+.24*dust)
    const joint=Math.max(0,1-edge/(slate?1.15:1.55))
    const lip=Math.max(0,1-edge/(slate?2.1:3.1))
    const mineral=(slate?31:18)*dust+grit*16+cloud(x,y)*(slate?28:19)
    const value=211+tone*(slate?15:25)+mineral+21*(lip-joint)-joint*83
    colour[4*i]=value+tone*6
    colour[4*i+1]=value
    colour[4*i+2]=value-tone*4
    colour[4*i+3]=255
    height[i]=mineral*.005-lip*(slate?.46:.87)
  }
  const m=surface(0xffffff,texture(colour,n,true))
  m.name='人文大道·'+name
  m.userData={ground,tile:METRES/period}
  m.normalMap=relief(height,n)
  // joinPaving supplies (x,-z). Keep colour and relief on the same axis.
  m.map.rotation=m.normalMap.rotation=axis+(brick?Math.PI/4:slate?Math.PI/2:0)
  m.map.anisotropy=m.normalMap.anisotropy=8
  m.roughness=brick?.86:slate?.74:.81
  return m
}

// One 300 mm warning tile with a 5 × 5 grid of truncated domes.
export function warningTile(yaw,name='人文大道·提示盲道砖'){
  const n=160,colour=new Uint8ClampedArray(n*n*4),height=new Float32Array(n*n),random=rng(647)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,r=Math.hypot(x%32-16,y%32-16)
    const lip=Math.max(0,1-Math.min(x,y,n-x,n-y)/2)
    const dot=T.MathUtils.smoothstep(8-r,0,3),v=(random()-.5)*14-51*lip+dot*9
    colour.set([209+v,166+v,88+v,255],i*4)
    height[i]=dot*2.6-lip
  }
  const m=surface(0xffffff,texture(colour,n,true))
  m.name=name;m.userData={ground:'stone',tile:METRES/1.2}
  m.normalMap=relief(height,n);m.normalMap.rotation=m.map.rotation=yaw
  for(const map of [m.map,m.normalMap])map.repeat.set(4,4)
  return m
}

export function axisTiles(yaw){
  const field=paving('花岗岩','granite',3.6,8,381)
  field.name='东门轴线·花岗岩'
  field.map.rotation=field.normalMap.rotation=yaw+Math.PI/2
  field.color.setHex(0xd7d2c6)
  return {field}
}

export function avenueTiles(){
  const red=paving('红人字砖','brick',1.6,16,271)
  const slate=paving('错缝横铺石板','granite',9.6,32,272)
  red.color.setHex(0xc3927c)
  slate.color.setHex(0xd2cec3)
  return {red,slate}
}
