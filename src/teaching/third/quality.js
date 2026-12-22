import * as T from 'three'
import {rng} from '../../kit.js'
import {sprays} from '../../library/grove.js'
import {avenueFoliage} from '../../avenue/foliage.js'
import {METRES} from '../../scale.js'
import {thirdFinishes} from './finishes.js'
import {axis,hallWidth,lakeZ,partitionZ,pitHalf,pitEnd,thirdSite,passageStart,courtBeds,entryLevel} from './layout.js'
import environmentURL from '../../assets/third/glass-environment.webp'

export async function thirdEnvironment(){
  const map=await new T.TextureLoader().loadAsync(environmentURL)
  map.colorSpace=T.SRGBColorSpace
  return map
}

const c=Math.cos(thirdSite.yaw),s=Math.sin(thirdSite.yaw)
// A low eye looking into the hall sees the wings and the enclosed court.
export function behindAtrium(camera){
  const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements
  if(!camera.isPerspectiveCamera || p[8] || p[9] || m[13]>11.4)return false
  const [x,z]=thirdSite.local(m[12],m[14])
  if(z<lakeZ-9 || z>=partitionZ || Math.abs(x-axis)>hallWidth/2-.4)return false
  for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
    const a=m[0]*i/p[0]+m[4]*j/p[5]-m[8],b=m[2]*i/p[0]+m[6]*j/p[5]-m[10]
    const dz=a*s+b*c
    if(dz<=0)return false
    if(z<lakeZ){
      const edge=x+(a*c-b*s)*(lakeZ-z)/dz
      if(edge< -21.5 || edge>24.5)return false
    }
  }
  return true
}

// Near the lake doors the bend in the cafe passage blocks the side exit.
// The tower and sky remain visible through the sloping glass roof.
export function atriumVisibility(scene,building){
  const vp=new T.Matrix4(),frustum=new T.Frustum(),hidden=[]
  const front=new T.Box3(new T.Vector3(axis-hallWidth/2,0,lakeZ-.3),new T.Vector3(axis+hallWidth/2,21,lakeZ+.1))
  // Hiding the dorm lamp changes the light count and recompiles the hall shaders.
  const outside=scene.children.filter(o=>o!==building&&!o.isWater&&(o.isGroup||o.isMesh)&&o.frustumCulled&&
    o.name!=='湖上飞鸟与飘叶'&&!o.getObjectByProperty('isLight',true))
  // Write the entrance depth before shading the rest of the campus and sky.
  const opaque=building.children.filter(m=>m.isMesh&&!m.material.transparent)
  const rear=[],apron=[]
  const inverse=building.matrixWorld.clone().invert()
  for(const o of outside){
    if(o.userData.dynamic)continue
    for(const m of o.isGroup?o.children:[o]){
      if(!m.isMesh||m.isInstancedMesh&&m.instanceMatrix.usage!==T.StaticDrawUsage)continue
      const box=new T.Box3().setFromObject(m).applyMatrix4(inverse)
      if(box.isEmpty())continue
      // Retain tall silhouettes above the roof and everything between the
      // approach and the two wings, including the paving under the camera.
      const behind=box.min.z>lakeZ+.5&&box.max.y<20+Math.max(0,box.min.z+18)*.3
      if(behind)rear.push(m)
      if(behind||box.max.z<lakeZ-10||box.max.x< -22||box.min.x>25)apron.push(m)
    }
  }
  let distantLake=false,priority=false
  function hide(camera,shadowUpdate,inward){
    distantLake=false
    const {x,y,z}=camera.position
    if(y>6.4||!camera.isPerspectiveCamera)return false
    const [u,v]=thirdSite.local(x,z)
    distantLake=y<2.1&&Math.abs(u-axis)<10&&v>=lakeZ-11&&v<partitionZ
    if(Math.abs(u-axis)>8.5||v<lakeZ-9||v>passageStart-10)return false
    const indoor=v>lakeZ+.15
    if(!indoor&&!inward)return false
    priority=true
    for(const m of opaque)m.renderOrder=-101
    // Keep all casters for the shared sun map, including those outside the view.
    if(shadowUpdate)return false
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(building.matrixWorld)
    frustum.setFromProjectionMatrix(vp)
    const enclosed=indoor&&(inward||!frustum.intersectsBox(front))
    for(const o of enclosed?outside:indoor?rear:apron){
      if(o.visible){o.visible=false;hidden.push(o)}
    }
    return enclosed
  }
  function restore(){
    if(priority)for(const m of opaque)m.renderOrder=0
    priority=false
    for(const o of hidden)o.visible=true
    hidden.length=0
  }
  return {hide,restore,get distantLake(){return distantLake}}
}

// The four half panoramas are rendered from the campus, in capture-entrance.mjs.
// Clamp before selecting a quadrant so oblique rays can't sample the next facade.
const reflection=`
  vec3 N=normalize(wallNormal);
  vec3 V=normalize(eyeOffset);
  vec3 R=reflect(-V,N);
  bool side=abs(N.x)>.5;
  bool positive=side?N.x>0.:N.z>0.;
  vec2 station=side?(positive?vec2(25.,0.):vec2(-21.9,-20.)):
                    (positive?vec2(1.,38.7):vec2(2.775,-36.5));
  vec2 right=vec2(-N.z,N.x);
  float u=dot(wallPos.xz-station,right);
  float reach=side?39.:positive?30.:23.;
  R=normalize(R+vec3(right.x*u,(wallPos.y-4.)/${METRES},right.y*u)/reach);
  vec2 direction=vec2(atan(dot(R.xz,right),max(.001,dot(R,N))),asin(clamp(R.y,-1.,1.)));
  vec2 uv=clamp(.5+direction*vec2(.31831,.63662),.012,.988);
  uv=.5*(uv+vec2(positive?1.:0.,side?0.:1.));
  vec3 outside=textureLod(thirdViews,uv,blur).rgb;
  outside=mix(outside,vec3(.31,.43,.52),smoothstep(.58,.88,R.y));
  outside=mix(outside,vec3(dot(outside,vec3(.21,.72,.07))),.29);
  outside*=mix(vec3(.73,.84,.93),vec3(.97,.47,.29),dusk);
  float angle=1.-abs(dot(N,V));
  if(wallPos.z>38.5 && wallPos.y<5.14 && abs(N.z)>.9){
    diffuseColor.a=gl_FrontFacing ? .15+.41*angle*angle : .075;
  }
  float edge=1.-smoothstep(.7,1.,vMapUv.y);
  float frameMask=smoothstep(.024,.091,diffuseColor.g);
  float blind=smoothstep(.25,.54,diffuseColor.r);
  float f=reflectance+.29*angle*angle;
  vec3 inside=outgoingLight+diffuseColor.rgb*(.09+.22*dusk)*vec3(1.,.93,.81);
  inside+=vec3(.11,.05,.016)*dusk*blind;
  outgoingLight=mix(inside,outside,f*mix(.32,1.,frameMask)*(1.-blind*screening));
  outgoingLight*=mix(.53,1.,edge);
`

function hedge({x,z,width},map){
  const r=rng(8583), cluster=sprays()
  for(let i=0;i<104;i++) for(let j=0;j<5;j++){
    const a=(r()-.5)*Math.PI, h=.28+.24*r()
    const root=new T.Vector3(x+width*((i+r())/104-.5),.65,z+(j-2)*.144)
    const tip=root.clone().add(new T.Vector3(.13*Math.sin(a),h,.085*Math.cos(i)))
    cluster.add(root,tip,a,.25,0,.49+r()*.54)
  }
  const mesh=new T.Mesh(cluster.geometry(),new T.MeshBasicMaterial({map,vertexColors:true,color:'#d48b56',side:T.DoubleSide,alphaTest:.38,alphaToCoverage:true}))
  mesh.name='三教花池枝叶'
  mesh.geometry.computeBoundingSphere()
  return mesh
}

// Indirect daylight falls off under the galleries and below the seating.
// Use the batched local positions so the contacts stay fixed in both light modes.
function atriumLight(material,dusk){
  material.onBeforeCompile=shader=>{
    shader.uniforms.dusk=dusk
    shader.vertexShader='varying vec3 hall;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      hall=position;`)
    shader.fragmentShader='varying vec3 hall; uniform float dusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float side=abs(hall.x-${axis});
      float depth=hall.z-(${lakeZ});
      float well=1.-smoothstep(-2.9,1.2,hall.y);
      float margin=min(8.76-side,(${partitionZ})-hall.z);
      float daylight=smoothstep(0.,2.7,margin);
      float entrance=1.-smoothstep(.1,8.,depth);
      float overhead=1.-smoothstep(18.,20.5,hall.y);
      float gallery=smoothstep(5.1,7.9,side)*overhead;
      float stage=1.-smoothstep(.1,1.6,min(${pitHalf}-side,(${pitEnd.toFixed(2)})-hall.z));
      float light=(.43+.52*daylight)*(1.-.27*gallery)*(1.-well*(.36+.31*stage));
      light*=1.-.36*smoothstep(19.,26.,depth);
      light+=.22*entrance+.07*smoothstep(3.,18.,hall.y);
      vec3 n=normal*mat3(viewMatrix);
      light*=.81+.19*n.y;
      outgoingLight*=light*mix(vec3(1.,.99,.96),vec3(.86,.71,.58),dusk);
      float shine=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
      outgoingLight+=vec3(.1,.105,.11)*shine*max(n.y,0.)*(1.-well);
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=> 'teaching3-atrium'
}

export function shadeThird(building,environment,leaves){
  const {clay,granite,windows,frost,glass,lobby,opal,doorGlass}=thirdFinishes()
  building.updateWorldMatrix(true,false)
  const inverse={value:building.matrixWorld.clone().invert()}, dusk={value:0}
  const profiles=new Map([[lobby,[.52,.28,0]],[glass,[.38,.58,.15]],[frost,[.46,1.1,0]],
    [opal,[.14,2.1,0]],[doorGlass,[.72,.45,0]],
    ...windows.map(m=>[m,[.19,.87,.6]])])
  const swaps=[]
  for(const mesh of building.children){
    const base=mesh.material, profile=profiles.get(base)
    if(base.name==='三教中庭'){
      const m=base.clone()
      atriumLight(m,dusk)
      swaps.push({mesh,base,m});mesh.material=m
      continue
    }
    if(!profile && base!==clay && base!==granite)continue
    const m=base.clone()
    if(profile){
      const [reflectance,blur,screening]=profile
      m.envMapIntensity=.33
      if(base===frost)m.color.set('#9eafb2')
      m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{thirdViews:{value:environment},thirdInverse:inverse,dusk,
          reflectance:{value:reflectance},blur:{value:blur},screening:{value:screening}})
        const varyings='varying vec3 wallPos, wallNormal, eyeOffset;\n'
        shader.vertexShader=varyings+'uniform mat4 thirdInverse;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          wallNormal=normal;
          wallPos=position;
          eyeOffset=(thirdInverse*vec4(cameraPosition,1.)).xyz-position;
          eyeOffset.y/=${METRES};`)
        shader.fragmentShader=varyings+`uniform sampler2D thirdViews; uniform float dusk, reflectance, blur, screening;
          `+shader.fragmentShader.replace('#include <opaque_fragment>',reflection+'\n#include <opaque_fragment>')
      }
      m.customProgramCacheKey=()=> 'teaching3-glass'
    }else{
      m.bumpMap=m.map
      m.bumpScale=base===clay ? .005 : .002
      m.roughness=base===clay ? .78 : .64
      m.emissiveMap=m.map
      m.emissive.set(base===clay?0x52504e:0x424242)
    }
    // Keep the eye-level door reflections on both quality settings.
    if(base!==lobby && base!==doorGlass)swaps.push({mesh,base,m})
    mesh.material=m
  }
  const plants=hedge(building.userData.planter,leaves)
  building.add(plants)
  // The court is visible through the cafe doors even when the campus is culled.
  const garden=avenueFoliage({group:building},-8.3),random=rng(8586)
  for(const [x,z] of courtBeds){
    const soil=entryLevel+.46
    for(const side of [-1,1])garden.tree(x,z+side*1.97,soil,7+random()*2.3,2.26,side<0?0x70933e:0x91ae47)
    for(let j=0;j<44;j++)garden.shrub(x+(random()-.5)*2.76,z+(random()-.5)*6.9,soil,.52,.46+random()*.52,j%3?0x729c48:0x527636)
  }
  garden.finish()
  const center=building.localToWorld(plants.geometry.boundingSphere.center.clone())
  return {
    lighting(sunset){dusk.value=Number(sunset)},
    setLow(low){for(const {mesh,base,m} of swaps)mesh.material=low?base:m},
    update(camera,low){plants.visible=!low && center.distanceToSquared(camera.position)<38**2}
  }
}
