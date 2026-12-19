// Bake the view out of the library in a separate, local Vite page. No cube
// camera or extra scene pass is needed for the windows during a walk.
import {createRequire} from 'node:module'
import {writeFile} from 'node:fs/promises'
import {texturePath} from './output.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const url=new URL('/',process.argv[2]||'http://127.0.0.1:5174/')
const flank=process.argv.includes('--flank')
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
  const image=await page.evaluate(async flank=>{
    const {T,scene,renderer,camera,canvas}=window.probe
    const library=scene.getObjectByName('图书馆')
    library.visible=false
    for(const obj of scene.children)if(obj.isWater||(obj.userData.dynamic&&obj.name!=='图书馆前花径'))obj.visible=false
    const target=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType})
    const cube=new T.CubeCamera(.1,1500,target)
    const {libraryXYZ}=await import('/src/library/placement.js')
    cube.position.set(...libraryXYZ(...(flank?[57,7,-2]:[0,5,-29])))
    cube.quaternion.copy(library.quaternion)
    cube.update(renderer,scene)
    const mat=new T.ShaderMaterial({
      uniforms:{env:{value:target.texture}},
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 v; uniform samplerCube env;
        void main(){
          vec2 a=(v-.5)*vec2(6.2831853,3.1415926);
          gl_FragColor=textureCube(env,vec3(sin(a.x)*cos(a.y),sin(a.y),-cos(a.x)*cos(a.y)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})
    const quad=new T.Scene()
    quad.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
    renderer.setPixelRatio(1);renderer.setSize(1536,768,false)
    renderer.render(quad,camera)
    return canvas.toDataURL('image/webp',.9)
  },flank)
  if(!image.startsWith('data:image/webp;'))throw Error('Expected a WebP panorama')
  await writeFile(texturePath((flank?'flank':'entrance')+'/glass-environment.webp'),Buffer.from(image.split(',')[1],'base64'))
}finally{await browser.close()}
