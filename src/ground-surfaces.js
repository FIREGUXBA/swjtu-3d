import * as T from 'three'
import {rng} from './kit.js'
import {METRES} from './scale.js'

// Periodic value noise. Work in whole rows so the same small lattice can be
// used for the fines, the stone inclusions and metre-scale colour variation.
function field(n,cells,random,rows=cells){
  const grid=Float32Array.from({length:cells*rows},()=>random()*2-1)
  const out=new Float32Array(n*n)
  for(let y=0;y<n;y++){
    const v=y*rows/n,j=Math.floor(v),b=v-j,t=b*b*(3-2*b)
    const row=j*cells,next=(j+1)%rows*cells
    for(let x=0;x<n;x++){
      const u=x*cells/n,i=Math.floor(u),a=u-i,s=a*a*(3-2*a),k=(i+1)%cells
      out[y*n+x]=((1-s)*grid[row+i]+s*grid[row+k])*(1-t)+((1-s)*grid[next+i]+s*grid[next+k])*t
    }
  }
  return out
}

// Short strokes in small clumps, each about 2–4 cm long on the mown strips.
function blades(n,random){
  const out=new Float32Array(n*n)
  for(let i=0;i<n*n/18;i++){
    const x=random()*n,y=random()*n,heading=random()*Math.PI*2
    for(let j=-2;j<=2;j++){
      const angle=heading+j*.47,dx=Math.cos(angle),dy=Math.sin(angle),length=3+random()*3
      for(let k=0;k<length;k++){
        const u=Math.floor(x+dx*k+n)%n,v=Math.floor(y+dy*k+n)%n
        out[v*n+u]=k/length-.34
      }
    }
  }
  return out
}

function texture(data,n,srgb=false){
  const map=new T.DataTexture(new Uint8Array(data.buffer),n,n)
  if(srgb)map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.anisotropy=srgb?4:2
  map.needsUpdate=true
  return map
}

// Height is in texels. Wrap the finite differences too, especially where a
// bevel or the middle of a herringbone brick runs through the image edge.
function relief(height,normal,n){
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x
    const dx=.5*(height[y*n+(x+n-1)%n]-height[y*n+(x+1)%n])
    const dy=.5*(height[(y+n-1)%n*n+x]-height[(y+1)%n*n+x])
    const scale=127.5/Math.sqrt(1+dx*dx+dy*dy)
    normal[4*i]=127.5+dx*scale
    normal[4*i+1]=127.5+dy*scale
    normal[4*i+2]=127.5+scale
  }
  return texture(normal,n)
}

function bake(kind,n,base,seed){
  const random=rng(seed),colour=new Uint8ClampedArray(n*n*4),normal=new Uint8ClampedArray(n*n*4)
  const height=new Float32Array(n*n),cloud=field(n,7,random),fleck=field(n,39,random),grit=field(n,n/2,random)
  const brick=kind==='brick',cement=kind==='concrete',stone=kind==='stone'
  const cols=brick?16:cement?2:4,rows=stone?8:cols
  const brush=cement?field(n,9,random,n):kind==='lawn'?blades(n,random):null
  const tones=Float32Array.from({length:cols*rows},()=>random()+random()-1)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,p=i*4,dust=random()+random()-1,g=grit[i],f=fleck[i],c=cloud[i]
    let value,warmth=0,h,rough
    if(stone||brick||cement){
      // The four diagonal phases are the two ends of a horizontal brick,
      // then the two ends of a vertical one. There is no joint at its centre.
      const a=x*cols/n,b=y*rows/n
      let u=Math.floor(a),v=Math.floor(b),w=1,d=1
      if(brick){
        const phase=(u-v)&3
        if(phase<2){u-=phase;w=2}else{v-=3-phase;d=2}
      }
      const tone=tones[((v+rows)%rows)*cols+(u+cols)%cols]
      const dx=Math.min(a-u,w-a+u)*n/cols,dy=Math.min(b-v,d-b+v)*n/rows
      const edge=Math.min(dx,dy)+.16*g+.13*dust
      const joint=Math.max(0,1-Math.abs(edge)/(brick?1.32:1.03))
      const bevel=Math.max(0,1-Math.abs(edge)/(brick?2.3:1.8))
      const mineral=stone?g*11+dust*19:brick?g*8+dust*15:g*5+dust*10+brush[i]*4
      value=tone*(brick?15:cement?3:9)+mineral+f*4+c*(cement?6:3)
      value+=9*(bevel-joint)-joint*(brick?64:cement?45:70)
      warmth=tone*(brick?6:3)+c*2
      h=.004*mineral+.03*f-bevel*(brick?.91:cement?.32:.56)
      rough=.48+.19*bevel-.18*tone-.12*c-.008*mineral
    }else if(kind==='road'){
      // 3 mm per texel. Light chips sit slightly proud of the dark binder.
      const chip=g*.72+dust*.56
      value=chip*20+Math.max(0,chip-.46)*21+f*3+c*1.7
      h=chip*.24+f*.046
      rough=.52-.31*chip-.08*f
    }else if(kind==='lawn'){
      const blade=dust*21+g*17+brush[i]*43
      value=blade+f*16+c*9
      warmth=c*10+g*6
      h=.009*blade+.31*f
      rough=.51-.13*g
    }else{
      value=g*13+dust*22+f*11+c*10
      warmth=4*f+3*c
      h=.21*g+.18*dust+.2*f
      rough=.53-.12*g
    }
    colour[p]=base[0]+value+warmth
    colour[p+1]=base[1]+value
    colour[p+2]=base[2]+value-warmth
    colour[p+3]=255
    height[i]=h
    // Linear alpha shares the normal fetch. RGB remains a standard tangent
    // normal for the library's cloned forecourt and other plain materials.
    normal[p+3]=rough*255
  }
  return {map:texture(colour,n,true),normalMap:relief(height,normal,n)}
}

// Use a separate long period, skewed against the courses, so open areas do
// not repeat the same stains or patches as the fine aggregate.
function weatherMap(){
  const n=128,random=rng(519),data=new Uint8ClampedArray(n*n*4)
  const wide=field(n,6,random),mid=field(n,21,random),small=field(n,57,random)
  for(let i=0;i<n*n;i++){
    data[4*i]=128+72*wide[i]+52*mid[i]+35*small[i]
    data[4*i+1]=128+80*mid[i]-50*wide[i]
    data[4*i+3]=255
  }
  return texture(data,n)
}

// Preserve the plan UVs used for clipping and tests. Rotate only the finish,
// including the normal, around the surveyed pedestrian and gate road axes.
const courses=`
  vec2 axis=vec2(1.,0.);
  bool mall=abs(plan.y-59.-.103*plan.x)<25.;
  if(mall)axis=plan.x>384.?vec2(.99756,.06983):vec2(.99474,.10246);
  #ifdef THIRD_WALK
    axis=vec2(.99396,.10978);
  #endif
  if(herringbone)axis=vec2(axis.x-axis.y,axis.x+axis.y)*.70710678;
  mat2 frame=mat2(axis.x,-axis.y,axis.y,axis.x);
  vec2 groundUv=frame*vMapUv;
  #ifdef THIRD_WALK
    // Beyond the turning head the lawn-side courses have a half-slab bond.
    if(dot(axis,plan)>147.)groundUv.x+=mod(floor(groundUv.y*blocks.y),2.)*.5/blocks.x;
  #endif
  float across=plan.y-59.-.103*plan.x;
  // Keep the avenue's smaller, darker pavers outside the statue court.
  vec2 court=abs(frame*(plan-vec2(198.88,78.35)));
  bool aisle=mall&&plan.x>25.&&plan.x<379.&&(court.x>12.465||court.y>7.24);
  // Narrow rectangular pavers beside the library, larger transverse
  // courses under the trees, and big panels in the open granite courts.
  if(aisle&&!herringbone&&blocks.y>4.){
    if(plan.x>32.7&&plan.x<69.5&&across>1.3&&across<8.)groundUv*=vec2(3.52,2.42);
    else if(across>5.65&&across<8.55&&plan.x>138.&&plan.x<225.)groundUv*=vec2(1.57,1.13);
    else if(plan.x>350.8&&plan.x<374.8&&across>4.1){
      groundUv=mat2(.7071,-.7071,.7071,.7071)*groundUv*vec2(1.,.5);
    }else if((plan.x>266.&&plan.x<301.)||plan.x>331.)groundUv.y*=.61;
    else if(plan.x<32.7)groundUv*=.49;
  }
`
// Use the original stone and mortar maps for each course, varying the
// finish only within the avenue. Preserve the other campus paving batches.
const avenueTones=`
  if(aisle&&blocks.y>4.){
    vec3 tint=vec3(1.07,1.0,.88);
    if(herringbone){
      if(plan.x<136.)tint=vec3(1.28,1.35,1.14);
    }else if(plan.x<32.7){
      tint=vec3(.83,.795,.742);
    }else if(plan.x>350.8&&plan.x<374.8&&across>2.){
      float edge=abs(across-5.18);
      float inset=length(fract(groundUv*blocks.xy)-.5);
      tint=edge<.22?vec3(.85,.68,.55):vec3(.92,.88,.81)*(1.+.17*smoothstep(.24,.44,.7-inset+wear.y*.19));
    }else if(plan.x>330.&&plan.x<351.&&across>2.4){
      tint=vec3(.81,.75,.63);
    }else if(((plan.x>177.&&plan.x<198.43)||(plan.x>205.7&&plan.x<219.64))&&across>5.5&&across<8.55){
      tint=vec3(.67,.62,.54);
    }else if(plan.x>272.&&plan.x<301.){
      float d=abs(across-7.06);
      if(abs(d-.56)<.145||abs(d-1.52)<.1)tint=vec3(.835,.661,.56);
      else tint=vec3(.926,.851,.784);
    }else if(plan.x>223.&&plan.x<330.&&across>5.64&&across<8.72){
      tint=vec3(1.03,.89,.737);
    }else if(plan.x>134.&&plan.x<177.&&across>5.4){
      tint=vec3(1.46,1.315,1.18);
    }
    diffuseColor.rgb*=tint;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42,.42,.16))),.055);
    diffuseColor.rgb*=1.+.19*wear.x+.068*wear.y;
  }
`
// Light bounced by the two stone edges warms the shadowed path. Use sky
// irradiance and the direct light term, so open squares and dusk stay darker.
const avenueBounce=`
  #if NUM_HEMI_LIGHTS > 0
    if(aisle&&blocks.y>4.&&across>1.25&&across<8.8){
      float fill=smoothstep(.48,.85,hemisphereLights[0].skyColor.g);
      float shade=1.-smoothstep(.035,.52,reflectedLight.directDiffuse.g/max(.001,diffuseColor.g));
      bool sideWalk=plan.x<178.||(plan.x>223.&&plan.x<266.)||(plan.x>301.&&plan.x<330.);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.48,.36,.258)*fill*(sideWalk?1.:.16)*(.29+.71*shade);
    }
  #endif
`
const slabTint=`
  vec2 course=groundUv*blocks.xy;
  vec2 footprint=fwidth(course);
  float visible=1.-smoothstep(.06,.52,max(footprint.x,footprint.y));
  vec2 id=floor(course);
  if(herringbone){
    float phase=mod(id.x-id.y,4.);
    id-=phase<2.?vec2(phase,0.):vec2(0.,3.-phase);
  }
  vec3 cell=fract(id.xyx*vec3(.1031,.1030,.0973));
  cell+=dot(cell,cell.yzx+33.33);
  vec2 vein=fract((cell.xx+cell.yz)*cell.zy)-.5;
  float strength=aisle?(herringbone?.68:.45):1.;
  diffuseColor.rgb*=1.+visible*strength*blocks.z*(vein.x+vec3(.32,.04,-.29)*vein.y);
`

export function groundSurfaces(finish){
  const weather=weatherMap()
  const slabs=bake('stone',512,[174,173,176],716)
  function material(kind,name,maps,period,roughness,strength,variation,color,blocks){
    const m=finish(kind,name,maps.map,period,color)
    if(kind==='thirdWalk')m.defines.THIRD_WALK=1
    m.normalMap=maps.normalMap
    m.normalScale.setScalar(strength)
    m.roughness=roughness
    const brick=kind==='brick'
    m.customProgramCacheKey=()=>brick?'ground-brick':blocks?'ground-blocks':'ground-grain'
    m.onBeforeCompile=shader=>{
      shader.uniforms.weatherMap={value:weather}
      shader.uniforms.groundScale={value:new T.Vector2(period/METRES,variation)}
      if(!blocks)shader.uniforms.turf={value:kind==='lawn'}
      if(blocks)shader.uniforms.blocks={value:new T.Vector3(...blocks)}
      shader.fragmentShader=`
        uniform sampler2D weatherMap;
        uniform vec2 groundScale;
        uniform vec3 blocks;
        uniform bool turf;
        const bool herringbone=${brick};
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 plan=vMapUv*groundScale.x;
        ${blocks?courses:'vec2 groundUv=vMapUv;'}
        vec2 wear=texture2D(weatherMap,mat2(.041,.027,-.027,.041)*plan).rg-.5;
        vec4 relief=texture2D(normalMap,groundUv);
        diffuseColor.rgb*=texture2D(map,groundUv).rgb;
        diffuseColor.rgb*=1.+groundScale.y*(wear.x+vec3(.28,0.,-.24)*wear.y);
        ${blocks?slabTint:''}
        ${brick?`if(!mall)diffuseColor.rgb*=vec3(.92,.69,.64);
          else if(plan.x>328.&&plan.x<380.)diffuseColor.rgb*=vec3(.34,.44,.39);`:''}
        ${blocks?avenueTones:`if(turf&&plan.x>28.&&plan.x<380.&&abs(plan.y-59.-.103*plan.x)<16.){
          vec2 grass=texture2D(map,groundUv*.41+wear*.23).rg;
          diffuseColor.rgb*=vec3(1.53,1.37,.67)*(.71+.68*grass.g+.52*wear.y);
        }`}
      `).replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=clamp(roughness+.37*(relief.a-.5)-.09*wear.x,.5,1.);
      `).replace('#include <normal_fragment_maps>',`
        vec2 slope=(2.*relief.xy-1.)*normalScale;
        ${blocks?'slope=slope*frame;':''}
        float nearWeight=1.-smoothstep(64.,576.,dot(vViewPosition,vViewPosition));
        normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,-slope.y)*nearWeight);
      `)
      if(blocks)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n'+avenueBounce)
    }
    return m
  }
  return {
    road:material('road','沥青车道',bake('road',512,[99,99,104],535),1.536,.86,.86,.33),
    pave:material('pave','人行道铺砖',slabs,2.4,.79,.77,.22,new T.Color(.76,.75,.75),[4,8,.22]),
    stone:material('stone','浅色花岗岩',slabs,3.6,.72,.88,.2,0xffffff,[4,8,.24]),
    thirdWalk:material('thirdWalk','三教临湖花岗岩',slabs,2.4,.82,.65,.09,0xffffff,[4,8,.045]),
    granite:material('granite','深灰花岗岩',slabs,3.6,.69,.75,.22,new T.Color(.35,.37,.39),[4,8,.2]),
    brick:material('brick','红色透水砖',bake('brick',384,[179,150,147],923),1.6,.88,.94,.24,0xffffff,[16,16,.23]),
    concrete:material('concrete','水泥路面',bake('concrete',384,[151,152,155],310),5.6,.84,.74,.23,0xffffff,[2,2,.1]),
    earth:material('earth','裸土与土路',bake('earth',256,[144,119,91],147),2.3,.94,1,.42),
    lawn:material('lawn','修剪草坪',bake('lawn',384,[99,129,64],193),2.6,.96,1,.65)
  }
}
