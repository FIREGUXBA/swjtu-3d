import * as T from 'three'
import {shadeLibrary} from './surfaces.js'
import {axis,radius,walkDepth} from './layout.js'
import {libraryInverse,libraryLocal,libraryScale} from './placement.js'

// Modify the existing Water shader in the library inlet only. Keep the
// original planar reflection, including its projective coordinates.
function bayWater(material,amount,golden){
  material.uniforms.bayMix=amount
  material.uniforms.golden=golden
  material.uniforms.libraryInverse={value:libraryInverse}
  material.fragmentShader='uniform float bayMix, golden; uniform mat4 libraryInverse;\n'+material.fragmentShader
    .replace('vec3 surfaceNormal =',`
      vec2 localLake=(libraryInverse*vec4(worldPosition.xyz,1.)).xz;
      vec2 edge=abs(localLake-vec2(0.,36.));
      float inlet=bayMix*(1.-smoothstep(65.,96.,edge.x))*(1.-smoothstep(42.,59.,edge.y));
      vec2 fine = texture2D(normalSampler,worldPosition.xz*vec2(.29,.73)+time*vec2(.017,-.058)).rg-.5;
      noise.xy+=fine*inlet*.85;
      vec3 surfaceNormal =`)
    .replace('vec3 reflectionSample =',`
      distortion*=mix(vec2(1.),vec2(.31,.62),inlet);
      vec3 reflectionSample =`)
    .replace('vec3 outgoingLight = albedo;',`
      float shore=min(localLake.y-${walkDepth},${radius-walkDepth}-length(localLake-vec2(${axis},${radius})));
      shore=max(shore,localLake.y-30.);
      float depth=smoothstep(-1.,6.,shore);
      vec3 lake=mix(vec3(.012,.033,.031),vec3(.014,.059,.068),depth);
      float mirror=.18+.65*pow(1.-clamp(theta,0.,1.),3.0);
      vec3 reflected=reflectionSample*mix(vec3(.54,.65,.72),vec3(.85,.76,.73),golden);
      vec3 bay=mix(lake,reflected,mirror);
      bay+=specularLight*vec3(1.,.82,.56)*(.16+.15*golden);
      vec3 outgoingLight=mix(albedo,bay*(.58+.42*depth),inlet);`)
}

export function lakeside(scene,water,maps,sun,ambient,fog,trees,amount){
  const golden={value:0}
  const setLow=shadeLibrary(scene.getObjectByName('图书馆'),maps,golden)
  bayWater(water.material,amount,golden)
  const daySky=new T.Color(0xaccdf2),eveningSky=new T.Color(0x899fd1)
  const dayMist=new T.Color(0xe2e8e8),eveningMist=new T.Color(0xffc29a)
  const baseSun=sun.color.clone(),baseSky=ambient.color.clone(),baseMist=fog.color.clone()
  const daySun=new T.Color(0xffdfab),eveningSun=new T.Color(0xff9b49)
  function lighting(sunset){
    golden.value=Number(sunset)
    baseSun.copy(sun.color);baseSky.copy(ambient.color);baseMist.copy(fog.color)
  }
  function update(camera,t,low){
    const [x,z]=libraryLocal(camera.position.x,camera.position.z),y=camera.position.y/libraryScale
    // Ease back to the campus palette during flights and at both lake exits.
    const distance=Math.max(Math.abs(x),Math.abs(z-35)*.91,y*2)
    const a=amount.value=1-T.MathUtils.smoothstep(distance,88,129)
    const dusk=golden.value
    trees(camera,t,dusk,low)
    sun.color.copy(baseSun).lerp(dusk?eveningSun:daySun,a)
    ambient.color.copy(baseSky).lerp(dusk?eveningSky:daySky,a)
    fog.color.copy(baseMist).lerp(dusk?eveningMist:dayMist,a)
    fog.density*=1+.33*a
    sun.intensity=dusk?3.2+.92*a:3.13+1.02*a
    ambient.intensity=dusk?.76-.15*a:.98-.19*a
    scene.environmentIntensity=dusk?.23-.055*a:.28-.085*a
  }
  return {lighting,update,setLow}
}
