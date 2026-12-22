import * as T from 'three'
import {rng,surface} from '../kit.js'
import {texture,relief} from '../ground-surfaces.js'
import {METRES} from '../scale.js'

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
  const brick=ground==='brick',slate=ground==='granite',strip=ground==='stone'
  const stone=slate||strip,random=rng(seed),n=strip?256:384,pitch=n/cells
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
    }else if(strip)u=0
    const tone=tones[((v+cells)%cells)*cells+(u+cells)%cells]
    const grit=grain(x,y),dust=random()+random()-1
    const across=Math.min(b-v,v+d-b),along=strip?1:Math.min(a-u,u+w-a)
    const edge=Math.max(0,Math.min(along,across)*pitch+.65*grit+.24*dust)
    const joint=Math.max(0,1-edge/(stone?1.05:1.65))
    const lip=Math.max(0,1-edge/(stone?1.8:2.6))
    const mineral=(stone?28:19)*dust+grit*18+cloud(x,y)*(slate?39:18)
    const value=204+tone*(strip?6:slate?25:16)+mineral+14*(lip-joint)-joint*(strip?47:94)
    colour[4*i]=value+tone*6
    colour[4*i+1]=value
    colour[4*i+2]=value-tone*4
    colour[4*i+3]=255
    height[i]=mineral*.005-lip*(stone?.46:.87)
  }
  const m=surface(0xffffff,texture(colour,n,true))
  m.name='人文大道·'+name
  m.userData={ground,tile:METRES/period}
  m.normalMap=relief(height,n)
  // joinPaving supplies (x,-z). Keep colour and relief on the same axis.
  m.map.rotation=m.normalMap.rotation=.104+(brick?Math.PI/4:slate?Math.PI/2:0)
  m.roughness=brick?.86:slate?.74:.81
  return m
}

export function avenueTiles(){
  // 20 cm squares, 20 × 10 cm herringbone, 30 × 60 cm staggered cross slabs.
  const square=paving('浅灰小方砖','pave',1.6,8,270)
  const red=paving('红人字砖','brick',1.6,16,271),grey=red.clone()
  const slate=paving('错缝横铺石板','granite',2.4,8,272)
  const strip=paving('浅色分隔带','stone',1.6,2,273)
  grey.name='人文大道·灰人字砖'
  square.color.setHex(0xf6f5f2)
  red.color.setHex(0xcda5ac)
  grey.color.setHex(0xbab5b5)
  slate.color.setHex(0xbdbbbc)
  strip.color.setHex(0xeae9e5)
  return {square,red,grey,slate,strip}
}
