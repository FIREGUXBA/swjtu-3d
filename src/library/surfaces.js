import * as T from 'three'
import {axis,radius,floorHeight} from './layout.js'
import {libraryInverse} from './placement.js'
import {entranceFunctions,entranceStone,forecourt} from './entrance-light.js'
import aoURL from '../assets/library/shared/floor-ao.webp'
import leavesURL from '../assets/library/shared/leaves.webp'
import bayURL from '../assets/library/lakeside/glass-environment.webp'
import stoneURL from '../assets/library/lakeside/paving-color.webp'
import reliefURL from '../assets/library/lakeside/paving-normal.webp'
import lightURL from '../assets/library/entrance/light-volume.webp'
import plazaURL from '../assets/library/entrance/glass-environment.webp'
import grainURL from '../assets/library/entrance/stone-grain.webp'
import flankURL from '../assets/library/flank/glass-environment.webp'

// All library batches keep local Y in metres. The two projections share
// the atlas produced by tools/library/bake-floors.mjs. Direct sun remains dynamic.
const contact=`
  bool upper = localPos.y > 2.;
  vec2 coord = upper ? localPos.xz+vec2(16.,62.) : localPos.xz+vec2(68.,2.);
  float sky = texture2D(occlusion, coord/vec2(136.,76.)).r;
  float shade = mix(.31,1.,sky*sky);
  outgoingLight *= mix(vec3(.74,.84,.96),vec3(1.),sky)*shade;
`

// The three elevations share a material batch. Keep the parking-side probe
// off the lake balconies, including the glass behind their outer columns.
const reflection=`
  vec3 N = localDirection(normal);
  vec3 V = localDirection(normalize(vViewPosition));
  vec3 R = reflect(-V,N);
  vec3 reflected;
  bool plazaSide=localPos.z< -9. || (localPos.z<6. && distance(localPos.xz,vec2(${axis},${radius}))>61.);
  bool flankSide=(localPos.x>37. && localPos.z<22. && N.x>.44 && N.z<.1)
                 || (localPos.x>28.5 && localPos.z< -15. && N.x>.92);
  if(flankSide){
    vec3 offset=vec3(localPos.x-57.,localPos.y/1.775-7.,localPos.z+2.);
    R=normalize(R+offset/52.);
    vec2 uvSide=vec2(atan(R.x,-R.z)*.159155,asin(R.y)*.31831)+.5;
    reflected=textureLod(flank,uvSide,1.28).rgb;
    reflected*=mix(vec3(.92,1.01,1.09),vec3(1.25,.7,.44),golden);
  }else if(plazaSide){
    vec3 offset=vec3(localPos.x,localPos.y/1.775-5.,localPos.z+29.);
    R=normalize(R+offset/64.);
    vec2 uvPlaza=vec2(atan(R.x,-R.z)*.159155,asin(R.y)*.31831)+.5;
    reflected=textureLod(plaza,uvPlaza,1.15).rgb;
    reflected*=mix(vec3(.78,.97,1.07),vec3(1.23,.59,.35),golden);
  }else{
    vec3 offset = vec3(localPos.x,localPos.y/1.775-6.5,localPos.z-11.);
    R = normalize(R + offset/78.);
    vec2 uvBay = vec2(atan(R.x,R.z)*.159155+.5,(asin(R.y)*.31831+.0625)/.5625);
    reflected = textureLod(bank,uvBay,1.7).rgb;
    reflected = mix(vec3(.043,.115,.126),reflected,smoothstep(-.12,-.05,R.y));
    reflected *= mix(vec3(.84,1.,1.09),vec3(1.36,.62,.37),golden);
  }
  float grazing = 1.-abs(dot(N,V));
`
const finishes={
  '幕墙':reflection+`
    vec2 pane=vMapUv*vec2(4.,1.);
    float variation=fract(sin(dot(floor(pane),vec2(12.89,78.23)))*34.23);
    float blind=smoothstep(.09,.49,diffuseColor.r);
    float eave=1.-.55*smoothstep(.72,1.,pane.y);
    vec3 inside=mix(vec3(.34,.42,.46),vec3(.88,.86,.78),blind)*outgoingLight;
    inside += vec3(1.,.45,.13)*golden*blind*(.05+.48*variation);
    float fresnel=.23+.45*grazing*grazing+.075*variation;
    if(flankSide){
      float sky=smoothstep(6.,20.,localPos.y);
      fresnel=.24+.16*sky+.26*grazing*grazing+.055*variation;
      inside+=vec3(.029,.039,.048)*sky*(1.-golden);
      eave=.43+.57*eave;
    }
    outgoingLight=eave*mix(inside,reflected,fresnel*(1.-blind*.44));
  `,
  '门厅玻璃':`if(localPos.z< -17.){
    ${reflection}
    outgoingLight=mix(outgoingLight*.33,reflected,.61+.29*grazing);
    diffuseColor.a=.23+.36*grazing*grazing;
  }`,
  '馆名金字':`
    float shine=smoothstep(.02,.24,vMapUv.y)*(1.-smoothstep(.53,.92,vMapUv.y));
    outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.58)*(.29+.29*shine+.53*golden);
  `,
  '馆名银字':`outgoingLight+=diffuseColor.rgb*(.21+.28*golden);`,
  '临湖栏板':reflection+`
    outgoingLight=mix(outgoingLight*vec3(.78,.99,1.08),reflected,.24+.4*grazing);
    diffuseColor.a=.18+.30*grazing*grazing;
  `,
  '银灰柱身':reflection+`
    float rim=smoothstep(1.42,3.6,localPos.y)*(1.-smoothstep(27.,29.6,localPos.y));
    outgoingLight=(outgoingLight*.82+reflected*.21)*(.54+.46*rim);
  `,
  '临湖铺装':contact,
  '馆前广场铺装':forecourt,
  '主体':`
    float side = abs(localPos.x);
    float wall = side<13.5 ? localPos.z : ${radius}-distance(localPos.xz,vec2(${axis},${radius}));
    float foot = smoothstep(-.6,1.65,localPos.y);
    float cavity = (1.-smoothstep(.18,2.8,wall))*smoothstep(-1.4,0.,wall);
    float floorLight = .68+.32*foot;
    float beneath = (1.-smoothstep(8.,11.2,localPos.z+.195*localPos.x))*(1.-smoothstep(8.8,10.2,side));
    if(localPos.y<4.76){
      floorLight*=1.-.29*beneath;
      outgoingLight+=vec3(.012,.019,.021)*smoothstep(1.,8.,localPos.z)*beneath;
    }
    outgoingLight *= floorLight*(1.-.19*cavity);
    // Expansion joints and recessed linear light along the sheltered walk.
    if(side<10. && localPos.z>0. && abs(localPos.y-4.74)<.015){
      vec2 grid=abs(fract(localPos.xz/vec2(1.37,.92)+.5)-.5);
      float join=1.-smoothstep(.003,.012,min(grid.x,grid.y));
      float strip=abs(localPos.z-5.52);
      outgoingLight*=1.-.36*join;
      outgoingLight+=vec3(.15,.088,.032)*(.18+golden)*exp(-strip*3.);
      outgoingLight+=vec3(1.,.64,.29)*(.4+golden*2.)*(1.-smoothstep(.027,.036,strip));
    }
    if(side>54.&&localPos.z>21.9){
      float grain=texture2D(cladding,localPos.xy*vec2(.054,.028)).g;
      outgoingLight*=.9+.22*grain;
    }
    ${entranceStone}
    if(abs(localPos.y-${floorHeight})<.015 && side<13.5 && localPos.z<.01 && localPos.z>-27.){
      ${contact}
    }
  `
}

export async function surfaceMaps(){
  const loader=new T.TextureLoader()
  const urls=[aoURL,bayURL,stoneURL,reliefURL,leavesURL,lightURL,plazaURL,grainURL,flankURL]
  const [ao,bank,stone,relief,leaves,entranceLight,plaza,granite,flank]=await Promise.all(urls.map(url=>loader.loadAsync(url)))
  leaves.colorSpace=bank.colorSpace=stone.colorSpace=plaza.colorSpace=flank.colorSpace=T.SRGBColorSpace
  bank.wrapS=plaza.wrapS=flank.wrapS=T.RepeatWrapping
  ao.flipY=entranceLight.flipY=false
  entranceLight.generateMipmaps=false
  entranceLight.minFilter=T.LinearFilter
  for(const map of [stone,relief,granite]){
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
  }
  return {ao,bank,stone,relief,leaves,entranceLight,plaza,granite,flank}
}

export function shadeLibrary(building,{ao,bank,stone,relief,entranceLight,plaza,granite,flank},golden){
  const finishesByMesh=[]
  const plazaPad=building.parent.getObjectByName('道路与绿化')?.children.find(o=>o.material?.name==='馆前广场铺装')
  for(const mesh of plazaPad?[...building.children,plazaPad]:building.children){
    // The plain vertex-colour material is shared by the whole campus.
    const name=mesh.material.vertexColors?'主体':mesh.material.name
    if(!finishes[name]&&name!=='临湖不锈钢')continue
    const original=mesh.material,m=original.clone()
    finishesByMesh.push({mesh,original,enhanced:m})
    mesh.material=m
    if(name==='临湖铺装'){
      m.map=stone;m.normalMap=relief;m.normalScale.set(.78,.78);m.roughness=.64
    }
    if(name==='临湖不锈钢'){m.metalness=.68;m.roughness=.24;continue}
    if(name==='幕墙'){m.metalness=.36;m.roughness=.25;m.envMapIntensity=.39}
    if(name==='馆名金字'||name==='馆名银字'){
      m.roughness=.31;m.metalness=.48;m.alphaToCoverage=true
    }
    m.customProgramCacheKey=()=>name
    m.onBeforeCompile=shader=>{
      shader.uniforms.occlusion={value:ao}
      shader.uniforms.bank={value:bank}
      shader.uniforms.cladding={value:stone}
      shader.uniforms.entranceLight={value:entranceLight}
      shader.uniforms.plaza={value:plaza}
      shader.uniforms.flank={value:flank}
      shader.uniforms.granite={value:granite}
      shader.uniforms.golden=golden
      shader.uniforms.libraryInverse={value:libraryInverse}
      shader.vertexShader='varying vec3 localPos; uniform mat4 libraryInverse;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        localPos=${name==='馆前广场铺装'?'(libraryInverse*vec4(position,1.)).xyz':'position'};
      `)
      shader.fragmentShader=`varying vec3 localPos;
        uniform sampler2D occlusion, bank, cladding, entranceLight, plaza, granite, flank;
        uniform float golden;
        uniform mat4 libraryInverse;
        vec3 localDirection(vec3 direction){
          return normalize(mat3(libraryInverse)*(direction*mat3(viewMatrix)));
        }
        ${name==='主体'||name==='馆前广场铺装'?entranceFunctions:''}
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`${finishes[name]}
        #include <opaque_fragment>`)
    }
  }
  return low=>{
    for(const {mesh,original,enhanced} of finishesByMesh)mesh.material=low?original:enhanced
  }
}
