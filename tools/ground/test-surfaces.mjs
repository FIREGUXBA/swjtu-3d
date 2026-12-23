// node tools/ground/test-surfaces.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {groundMaterials} from '../../src/ground.js'
import {METRES} from '../../src/scale.js'

const materials=groundMaterials()
const textures=new Set(),programs=new Map()
for(const kind of ['road','pave','brick','stone','granite','concrete','earth','lawn']){
  const material=materials[kind],{map,normalMap}=material
  assert.equal(material.userData.ground,kind)
  assert.equal(map.colorSpace,T.SRGBColorSpace)
  assert.equal(normalMap.colorSpace,T.NoColorSpace)
  assert.equal(map.image.width,normalMap.image.width)
  const shader={...T.ShaderLib.standard,uniforms:{}}
  material.onBeforeCompile(shader)
  const key=material.customProgramCacheKey()
  if(programs.has(key))assert.equal(shader.fragmentShader,programs.get(key))
  programs.set(key,shader.fragmentShader)
  for(const texture of [map,normalMap,shader.uniforms.weatherMap.value]){
    textures.add(texture)
    assert.equal(texture.wrapS,T.RepeatWrapping)
    assert.equal(texture.wrapT,T.RepeatWrapping)
    assert(texture.generateMipmaps&&texture.minFilter===T.LinearMipmapLinearFilter)
  }
}

// A 20 × 10 cm brick spans two small squares. Each square must have exactly
// one open edge, including when its other half wraps to the opposite side.
const {brick}=materials,{width,data}=brick.map.image
const pitch=width*.1*brick.userData.tile/METRES,step=Math.round(pitch)
assert(Math.abs(step-pitch)<1e-6&&width%step===0)
const red=(x,y)=>data[4*((x+width)%width+width*((y+width)%width))]
const counts=[0,0,0,0]
for(let x=step/2;x<width;x+=step)for(let y=step/2;y<width;y+=step){
  let open=0
  for(const [side,[u,v]] of [[1,0],[-1,0],[0,1],[0,-1]].entries()){
    let sum=0
    for(let j=-4;j<=4;j++)sum+=red(x+u*step/2+v*j,y+v*step/2+u*j)
    if(sum/9>151){open++;counts[side]++}
  }
  assert.equal(open,1,`Split or unbounded brick at ${x},${y}`)
}
assert(counts.every(n=>n===counts[0]),'Both brick directions must be equally frequent')
const bytes=[...textures].reduce((total,map)=>total+map.image.data.byteLength,0)
console.log(`PASS ${2*counts[0]} interlocked bricks, ${programs.size} programs, ${(bytes*4/3/1024**2).toFixed(2)} MiB including mipmaps`)
