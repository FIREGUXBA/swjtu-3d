// Bake the view out of the library in a separate, local Vite page. No cube
// camera or extra scene pass is needed for the windows during a walk.
import {createRequire} from 'node:module'
import {writeFile} from 'node:fs/promises'
import {texturePath} from './output.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const url=new URL('/',process.argv[2]||'http://127.0.0.1:5174/')
const flank=process.argv.includes('--flank')
// Rebuild after moving Teaching 3 or changing its surroundings:
// node tools/library/capture-entrance.mjs http://127.0.0.1:5186/ --third
const third=process.argv.includes('--third')
if(third)url.search='?spot=30&walk'
if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Use the local Vite server')
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'})
try{
  const page=await browser.newPage({reducedMotion:'reduce'})
  await page.route('**/src/main.js*',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('renderer.setAnimationLoop(frame)','window.probe={T,renderer,scene,camera,canvas}')
    await route.fulfill({response,body})
  })
  await page.goto(url.href)
  await page.waitForFunction(()=>window.probe)
  const image=await page.evaluate(async ({flank,third})=>{
    const {T,scene,renderer,camera,canvas}=window.probe
    const building=scene.getObjectByName(third?'3 教':'图书馆')
    building.visible=false
    for(const obj of scene.children)if(obj.isWater||(obj.userData.dynamic&&obj.name!=='图书馆前花径'))obj.visible=false
    const target=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType})
    const cube=new T.CubeCamera(.1,1500,target)
    const {libraryXYZ}=await import('/src/library/placement.js')
    const mat=new T.ShaderMaterial({
      uniforms:{env:{value:target.texture}},
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 v; uniform samplerCube env;
        void main(){
          vec2 a=(v-.5)*vec2(6.2831853,3.1415926)*${third?'.5':'1.'};
          gl_FragColor=textureCube(env,vec3(sin(a.x)*cos(a.y),sin(a.y),-cos(a.x)*cos(a.y)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})
    const quad=new T.Scene()
    const screen=new T.Mesh(new T.PlaneGeometry(2,2),mat)
    screen.frustumCulled=false
    quad.add(screen)
    renderer.setPixelRatio(1)
    if(third){
      // Outward hemispheres in local order: lake, Teaching 4, Teaching 2, library.
      const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024
      renderer.setSize(1024,512,false)
      const stations=[[2.775,-36.5,0],[1,38.7,Math.PI],[-21.9,-20,Math.PI/2],[25,0,-Math.PI/2]]
      for(const [i,[x,z,yaw]] of stations.entries()){
        cube.position.copy(building.localToWorld(new T.Vector3(x,4,z)))
        cube.quaternion.copy(building.quaternion);cube.rotateY(yaw)
        cube.update(renderer,scene);renderer.render(quad,camera)
        const ctx=atlas.getContext('2d')
        ctx.drawImage(canvas,i%2*1024,Math.floor(i/2)*512)
        if(!ctx.getImageData(i%2*1024+512,Math.floor(i/2)*512+100,1,1).data[2])throw Error('Empty reflection '+i)
      }
      return atlas.toDataURL('image/webp',.88)
    }
    cube.position.set(...libraryXYZ(...(flank?[57,7,-2]:[0,5,-29])))
    cube.quaternion.copy(building.quaternion)
    cube.update(renderer,scene)
    renderer.setSize(1536,768,false)
    renderer.render(quad,camera)
    return canvas.toDataURL('image/webp',.9)
  },{flank,third})
  if(!image.startsWith('data:image/webp;'))throw Error('Expected a WebP panorama')
  await writeFile(texturePath((third?'../third':flank?'flank':'entrance')+'/glass-environment.webp'),Buffer.from(image.split(',')[1],'base64'))
}finally{await browser.close()}
