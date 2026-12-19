import {creek,branch,perimeter} from './plan.js'
import * as T from 'three'
import {Water} from 'three/addons/objects/Water.js'
import { canvasMap, rng } from './kit.js'
import {libraryPoint} from './library/placement.js'
import skyURL from './assets/sky.jpg'
import treeURL from './assets/trees.webp'
import soilURL from './assets/aerial_grass_rock.webp'
import paveURL from './assets/pavement_03.webp'
import roadURL from './assets/asphalt_02.webp'

const wind={value:0}
const PI=Math.PI
export const sunDir=new T.Vector3(.57,.78,.72).normalize()
export async function assets(){
  const loader = new T.TextureLoader()
  const [sky,trees,soil,pave,road]=await Promise.all([skyURL,treeURL,soilURL,paveURL,roadURL].map(url=>loader.loadAsync(url)))
  sky.mapping=T.EquirectangularReflectionMapping
  for(const tex of [sky,trees,soil,pave,road]) tex.colorSpace=T.SRGBColorSpace
  for(const tex of [soil,pave,road]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=8
  }
  return {sky,trees,soil,pave,road}
}
const bank=[
 [-357,11],[-325,-9],[-293,-10],[-278,4],[-260,29],[-242,61],[-208,65],[-174,65],
 // Narrow neck beneath the trees, then the sloping edge below Teaching 8.
 [-156,67],[-140,64],[-122,55],[-111,37],[-99,18],[-84,6],[-69,-4],[-62,-11],
 // The curved walk and two platforms overhang the water.
 ...[[-65,20],[-48,10],[-32,3],[-16,-1],[0,-1],[16,-1],[32,3],[48,10],[59,20]].map(p=>libraryPoint(...p)),
 // Wooded point behind the stair, two coves and the lawn behind Teaching 3.
 [43,13],[48,18],[54,16.8],[58,12.6],[63,13.7],[67,19.5],[69,26],[75,29],[79,25],
 [87,26.7],[92,30.5],[98,37],[109,39],[122,43],[137,45],[150,44],[162,42],
 [175,39],[184,39],[204,39],[245,35],[283,32],[310,40],[334,48],[345,58],[351,78],
 [339,73],[325,62],[308,58],[270,54],[233,58],[205,57],[184,59],[167,60],[146,59],
 [126,57],[108,53],[96,50],[81,47],[65,43],[48,42],[33,44],[16,48],[3,50],[-18,52],
 [-36,53],[-54,53.4],[-73,54],[-97,59],[-114,65],[-141,75],[-175,78],[-232,80],[-269,87],[-301,102],[-339,95],[-361,76],[-376,39]
]
const rim=new T.CatmullRomCurve3(bank.map(([x,z])=>new T.Vector3(x,0,z)),true).getPoints(440).slice(0,-1)
const loop=p=>new T.CatmullRomCurve3(p.map(([x,z])=>new T.Vector3(x,0,z)),true).getPoints(96).slice(0,-1)
export const inlet=loop([[-114,-130],[-111,-150],[-105,-184],[-92,-208],[-65,-214],[-34,-215],[-45,-205],[-60,-202],[-70,-194],[-73,-180],[-90,-166],[-97,-146]])
export const island=loop([[-319,40],[-307,36],[-296,26],[-293,35],[-298,43],[-309,46]])
const groveIsland=loop([[77,32],[80,30],[84,30.4],[87,33],[85,36],[81,37.2],[78,35.3]])
export const islands=[island,groveIsland]
const xy=points=>points.map(p=>new T.Vector2(p.x,-p.z))
const outline=xy(rim)
export const streams=[creek,branch].map(path=>path.map(([x,z])=>new T.Vector3(x,0,z)))
export function wet(x,z) {
  if(x>=-116&&x<=-32&&z>=-218&&z<=-127)return contains(inlet,x,z)
  if(x>185&&z>57&&streams.some(shape=>contains(shape,x,z)))return true
  if(z>104||z< -30||x< -378||x>353)return false
  if(x>-323&&x< -291&&z>23&&z<49&&contains(island,x,z))return false
  if(x>76&&x<88&&z>28&&z<39&&contains(groveIsland,x,z))return false
  return contains(rim,x,z)
}
function contains(poly,x,z){
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j]
    if((a.z>z)!=(b.z>z) && x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside
  }
  return inside
}
export const lakeLine=rim
function ripple(){
  const n=256,raw=new Uint8Array(n*n*4),rnd=rng(3)
  const a=Array.from({length:18},()=>[Math.floor(rnd()*27),Math.floor(rnd()*62),rnd()*6])
  for(let x=0;x<n;x++) for(let y=0;y<n;y++){
    let u=0,v=0
    for(const [p,q,h] of a){
      const w=2*PI/n
      u+=Math.sin(x*p*w+y*q*w+h)
      v+=Math.cos(x*q*w-y*p*w+h)
    }
    raw.set([128+u*5,128+v*6,253,255],4*(x+y*n))
  }
  const tex=new T.DataTexture(raw,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
export function landscape(scene,textures){
  const ground=new T.Shape([[-4200,-4000],[4200,-4000],[4200,4000],[-4200,4000]].map(p=>new T.Vector2(...p)))
  ground.holes.push(new T.Path(outline))
  for(const ring of [inlet,...streams])ground.holes.push(new T.Path(xy(ring)))
  const grass=new T.ShapeGeometry([ground,...islands.map(ring=>new T.Shape(xy(ring)))])
  textures.soil.repeat.set(.058,.058)
  const lawn=new T.Mesh(grass,new T.MeshLambertMaterial({map:textures.soil,color:new T.Color(.87,1.59,1.34)}))
  // Use the plan outline to mute the surrounding land at survey altitude.
  const boundary=canvasMap(2048,1536,(c,w,h)=>{
    c.fillStyle='#000';c.fillRect(0,0,w,h)
    c.fillStyle='#fff';c.beginPath()
    for(const [x,z] of perimeter)c.lineTo(1024+x*1.36,800+z*1.36)
    c.closePath();c.fill()
  })
  boundary.colorSpace=T.NoColorSpace
  lawn.material.onBeforeCompile=shader=>{
    shader.uniforms.boundary={value:boundary}
    shader.fragmentShader='uniform sampler2D boundary;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 micro=texture2D(map,vMapUv).rgb;
      vec3 macro=texture2D(map,vMapUv*.173).rgb;
      vec3 mid=texture2D(map,vec2(-vMapUv.y,vMapUv.x)*.57).rgb;
      vec3 albedo=mix(micro,mid,.38);
      albedo=mix(albedo,macro,.19);
      albedo=mix(albedo,vec3(.165,.155,.054),.32+.42*smoothstep(180.,600.,vFogDepth));
      vec2 point=vMapUv/.058;
      vec2 pos=(vec2(1024.,736.)+1.36*point)/vec2(2048.,1536.);
      float inside=texture2D(boundary, pos).r;
      float aerial=smoothstep(115.,630.,cameraPosition.y);
      diffuseColor.rgb*=mix(albedo,albedo*vec3(.88,1.06,1.19),inside*aerial);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.365,.438,.347),.75*aerial*(1.-inside));
    `)
  }
  lawn.position.y=-.035
  lawn.rotation.x=-PI/2
  lawn.receiveShadow=true
  scene.add(lawn)
  const edges=[], faces=[]
  for(const poly of [rim,inlet,...islands,...streams]) for(let i=0;i<poly.length;i++){
    const {x,z}=poly[i]
    const a=edges.length/3,b=i+1===poly.length?a-i*2:a+2
    edges.push(x,-.78,z,x,-.035,z)
    faces.push(a,b,b+1,a,b+1,a+1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(edges,3));geo.setIndex(faces);geo.computeVertexNormals()
  scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:0x776e54,side:T.DoubleSide})))
  const lake=new T.Shape(outline)
  for(const ring of islands)lake.holes.push(new T.Path(xy(ring)))
  const water=new Water(new T.ShapeGeometry([lake,...[inlet,...streams].map(ring=>new T.Shape(xy(ring)))]),{
    waterNormals:ripple(),textureWidth:1024,textureHeight:768,
    sunDirection:sunDir,waterColor:0x155049,sunColor:0xffefd3,distortionScale:1.03,fog:true,
  })
  water.position.y=-.46
  water.rotation.x=-PI/2
  water.material.uniforms.size.value=4.6
  water.material.fragmentShader=water.material.fragmentShader
    .replace('float rf0 = 0.3;', 'float rf0 = 0.46;')
    .replace('vec3( 0.1 ) + reflectionSample * 0.9','vec3(0.006,0.021,0.028) + reflectionSample * vec3(.65,.77,.81)')
    .replace('vec3 albedo = mix( ( sunColor * diffuseLight * 0.3 + scatter ) * getShadowMask()', 'vec3 albedo = mix( ( waterColor * 1.03 + vec3(.015,.032,.035) + scatter*.21 ) * getShadowMask()')
  // Mirror the static campus only after camera changes. The wave normals animate independently.
  const renderReflection=water.onBeforeRender, last=new T.Matrix4(), proj=new T.Matrix4()
  // The water mesh spans 730 plan units. Its single bounding sphere used to
  // trigger a second render of the whole campus even inside the dormitory.
  const pieces=[]
  for(const poly of [rim,inlet,...streams]){
    const lo=Math.min(...poly.map(p=>p.x)),hi=Math.max(...poly.map(p=>p.x))
    for(let x=lo;x<=hi;x+=30){
      const edge=poly.filter(p=>p.x>=x-10&&p.x<x+40)
      if(!edge.length)continue
      const z=edge.map(p=>p.z)
      pieces.push(new T.Box3(new T.Vector3(x,-.5,Math.min(...z)-2),new T.Vector3(x+30,-.41,Math.max(...z)+2)))
    }
  }
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  const mirror=water.material.uniforms.mirrorSampler.value.renderTarget
  const fullWidth=mirror.width,fullHeight=mirror.height
  let fresh=true,lastRender=-Infinity,delay=0,time=0,filterMirror=null,low=false
  water.onBeforeRender=(r,s,c)=>{
    // Keep the eye and reflection projector in step with every camera change.
    // Follow the main resolution budget, retaining the cache for still views.
    let w=fullWidth,h=fullHeight
    if(filterMirror||low){
      const {width,height}=r.domElement
      const scale=Math.min(low?.45:.65,(low?512:fullWidth)/Math.max(width,height))
      w=Math.max(1,Math.round(width*scale));h=Math.max(1,Math.round(height*scale))
    }
    if(w!==mirror.width||h!==mirror.height){
      mirror.setSize(w,h)
      fresh=true
    }
    if(!fresh&&proj.equals(c.projectionMatrix) && (last.equals(c.matrixWorld)||time-lastRender<delay))return
    last.copy(c.matrixWorld);proj.copy(c.projectionMatrix);fresh=false;lastRender=time
    const restore=filterMirror?.(c.position)
    try{renderReflection.call(water,r,s,c)}finally{restore?.()}
  }
  function tick(t,camera,ms=0,moving=false,hiddenWater=false,liveMirror=null){
    wind.value=t;water.material.uniforms.time.value=t*.36
    if(!camera)return
    time=ms
    filterMirror=liveMirror
    delay=moving&&!filterMirror?(camera.position.y<4?95:46):0
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const visible=!hiddenWater&&pieces.some(b=>frustum.intersectsBox(b))
    if(visible&&!water.visible)fresh=true
    water.visible=visible
  }
  scene.add(water)
  return {tick,material:water.material,refresh:()=>fresh=true,setLow(value){low=value;fresh=true}}
}

export function atmosphere(scene,sky,fog,bayMix={value:0}){
  const uniforms={ wind, sky:{value:sky}, mist:{value:fog.color}, sunset:{value:0},bayMix,sun:{value:sunDir} }
  const dome=new T.Mesh(new T.SphereGeometry(1500,48,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:true,uniforms,
    vertexShader:`varying vec3 d;
      void main(){
        d=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`varying vec3 d;
      uniform vec3 mist;
      uniform sampler2D sky;
      uniform float sunset;
      uniform float bayMix;
      uniform vec3 sun;
      uniform float wind;
      void main(){
        vec3 dir=normalize(d);
        float y=clamp(dir.y,0.,1.);
        float h=asin(y);
        vec2 uv=vec2(fract(atan(dir.z,dir.x)*.159155+.53+wind*.00019),.513+h*.314);
        // Longitude wraps at the zenith in the overhead reflection. A screen
        // derivative across that seam selected the last mip and drew a stripe.
        vec3 col=textureLod(sky,uv,0.).rgb;
        col=mix(col*vec3(.87,1.04,1.28),col*vec3(1.24,.72,.55),sunset);
        col=mix(mist,col,smoothstep(.002,.20,y));
        if(bayMix>0.){
          vec3 clouds=col;
          vec3 zenith=mix(vec3(.66,.91,1.08),vec3(.52,.38,.53),sunset);
          vec3 horizon=mix(vec3(.84,.85,.79),vec3(1.,.39,.16),sunset);
          float glow=max(dot(dir,sun),0.);
          vec3 air=mix(horizon,clouds*zenith,smoothstep(-.04,.35,y));
          air+=mix(vec3(1.,.89,.64),vec3(1.,.51,.14),sunset)*(pow(glow,17.)*.42+pow(glow,240.)*.79+smoothstep(.99987,.99995,glow));
          col=mix(col,air,bayMix);
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  dome.frustumCulled=false
  dome.renderOrder=-100
  scene.add(dome)
  return s=>uniforms.sunset.value=s?1:0
}
export function forest(scene,world,tex,replaceTree){
  const random=rng(4235)
  const data=[],seen=new Set()
  const leaf = new T.MeshBasicMaterial({map:tex.trees,alphaTest:.855,side:T.DoubleSide,vertexColors:true})
  leaf.shadowSide=T.DoubleSide
  // Remove pale edge pixels from the atlas before tonemapping, including on mip levels.
  leaf.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind
    shader.vertexShader='uniform float wind; varying float alignment;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      float gust=sin(wind*1.39+position.x*.56+position.z*.24)*.62+sin(wind*2.32-position.x*.21)*.38;
      transformed.x+=gust*.014*max(position.y-.4,0.);
      transformed.z+=gust*.006*max(position.y-.4,0.);
      #include <project_vertex>
      vec3 faceNormal=normalMatrix*normal;
      alignment=abs(dot(normalize(faceNormal),normalize(mvPosition.xyz)));
    `)
    shader.fragmentShader='varying float alignment;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      if(alignment<.24)discard;
      vec4 sampleTree=texture2D(map,vMapUv);
      if(sampleTree.b>0.34 || (sampleTree.b>0.19 && sampleTree.g-sampleTree.b<.12))discard;
      sampleTree.rgb *= vec3(.79,.88,.91)*(1.0-smoothstep(.08,.36,sampleTree.b)*.6);
      diffuseColor *= sampleTree;
    `)
  }
  const shadowMap=canvasMap(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,47)
    g.addColorStop(0,'#111e09cd');g.addColorStop(.24,'#13211381');g.addColorStop(.72,'#19261235');g.addColorStop(1,'#18271000')
    c.fillStyle=g;c.fillRect(0,0,96,96)
  })
  const shade=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.88})
  const trunkMat=new T.MeshLambertMaterial({color:0x614f3c})
  function plant(x,z,h=9+rnd()*4,type=0,bush=false){
    const key=Math.round(x/2)+'/'+Math.round(z/2)
    if(seen.has(key)||wet(x,z)||world.blocked(x,z)) return
    seen.add(key)
    h*=bush?.64:.78
    const w=h*(type===2?.73:.9)*(.85+random()*.3)
    data.push({x,z,h,w,type,bush,ang:random()*PI})
    if(!bush)world.obstruct(x,z,.33,.33)
  }
  const rnd=random
  function finish(){
    const batches=new Map()
    // The crossed tree cards turn edge-on directly overhead. Use one extra
    // draw for irregular crowns viewed from above, hidden at walking height.
    const rnd=rng(714)
    const texture=canvasMap(192,192,c=>{
      for(let j=0;j<430;j++){
        const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*76
        const x=96+Math.cos(a)*r,y=96+Math.sin(a)*r
        const lum=Math.min(254,Math.floor(215-r*.96+37*rnd()+.25*(x-y)))
        c.fillStyle='rgb('+lum+','+lum+','+lum+')'
        c.beginPath();c.arc(x,y,5+rnd()*14,0,Math.PI*2);c.fill()
      }
    })
    const shadeTop=new T.MeshBasicMaterial({map:texture,alphaTest:.34})
    const cover=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),shadeTop,data.length)
    const scratch=new T.Object3D(),tint=new T.Color()
    let j=0
    for(const t of data){
      if(t.bush)continue
      scratch.position.set(t.x,t.h*.74,t.z)
      scratch.rotation.y=t.ang
      scratch.scale.set(t.w*.85,1,t.w*.81)
      scratch.updateMatrix()
      cover.setMatrixAt(j,scratch.matrix)
      tint.setHSL(t.type===2?.125+rnd()*.09:.209+rnd()*.079,.33+rnd()*.21,.31+rnd()*.18,T.SRGBColorSpace)
      cover.setColorAt(j++,tint)
    }
    cover.count=j;cover.name='高空树冠';cover.visible=false;scene.add(cover)
    for(const t of data){
      const id=Math.floor(t.x/105)+'/'+Math.floor(t.z/105)
      if(!batches.has(id))batches.set(id,[])
      batches.get(id).push(t)
    }
    for(const items of batches.values()){
      const pos=[],uv=[],col=[],idx=[],v=new T.Object3D()
      const trunks=new T.InstancedMesh(new T.CylinderGeometry(.68,1,1,7,1,true),trunkMat,items.length)
      const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),shade,items.length)
      let n=0
      items.forEach(({x,z,w,h,type,bush,ang},i)=>{
        const c0=.61+random()*.37
        const hue=.82+random()*.18
        const red=random()<.047 && !bush
        const c=red?new T.Color(1.1,.35,.15):new T.Color(c0*hue,c0,c0*(1+random()*.14))
        const u=(type%2)*.5,v0=type<2?.5:0
        const planes=replaceTree?.(items[i])?0:bush?3:4
        for(let j=0;j<planes;j++){
          const theta=ang+j*PI/planes
          const cs=Math.cos(theta),sn=Math.sin(theta)
          const start=pos.length/3
          const pitch=j%2===0?.28:-.36
          for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
            const tx=(a-.5)*w*(j>1?.91:1),tz=(b-.27)*w*pitch
            const y=h*((b*(j>1?.92:1))-.022-(bush?.228:0))
            pos.push(x+cs*tx+tz*sn,y,z-sn*tx+tz*cs)
            uv.push(u+.005+a*.49, v0+.007+b*.487)
            const brightness=b?1:.41
            col.push(c.r*brightness,c.g*brightness,c.b*brightness)
          }
          idx.push(start,start+1,start+2,start,start+2,start+3)
        }
        if(!bush){
          v.position.set(x,h*.206,z)
          v.scale.set(h*.0165,h*.43,h*.0165);v.updateMatrix()
          trunks.setMatrixAt(n++,v.matrix)
        }
        v.position.set(x,.018,z);v.scale.set(w*1.45,1,w*1.34);v.updateMatrix()
        shadows.setMatrixAt(i,v.matrix)
      })
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setAttribute('color',new T.Float32BufferAttribute(col,3))
      g.setIndex(idx)
      g.computeVertexNormals()
      const foliage=new T.Mesh(g,leaf)
      foliage.castShadow=true;trunks.count=n
      trunks.receiveShadow=trunks.castShadow=true
      scene.add(foliage,shadows,trunks)
    }
    return data.length
  }
  return {plant,finish}
}
