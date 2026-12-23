import './style.css'
import * as T from 'three'
import {renderBudget,indoorVisibility} from './budget.js'
import {campusVisibility,entranceView} from './visibility.js'
import {addSpring} from './spring.js'
import {addRoom} from './room.js'
import {residence} from './residence.js'
import {modelPlan} from './map.js'
import {spots} from './spots.js'
import {addBreeze} from './breeze.js'
import {addStudents} from './students.js'
import {addLife} from './life.js'
import {makeWorld} from './kit.js'
import {assets,landscape,atmosphere,sunDir} from './nature.js'
import {campus} from './campus.js'
import {libraryNavigation} from './library.js'
import {lakeside} from './library/lakeside.js'
import {surfaceMaps} from './library/surfaces.js'
import {lakeTrees} from './library/grove.js'
import {thirdEnvironment,shadeThird,behindAtrium,atriumVisibility} from './teaching/third/quality.js'
import {libraryOcclusion,lakeBehindEntrance} from './library/occlusion.js'
import {navigation} from './navigation.js'
import {drawing} from './drawing.js'
import {controls,qualityControl} from './interface.js'

const canvas=document.getElementById('scene'),loading=document.getElementById('loading')
async function start(){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.0
  const camera=new T.PerspectiveCamera(56,innerWidth/innerHeight,.066,5600)
  const scene=new T.Scene()
  const [tex,maps,thirdViews]=await Promise.all([assets(),surfaceMaps(),thirdEnvironment()])
  scene.background=new T.Color(0xc3dbeb)
  scene.backgroundIntensity=1.24
  scene.backgroundRotation.y=-.28
  scene.environment=tex.sky
  scene.environmentIntensity=.33
  const fog=new T.FogExp2(0xd3e3ef,.00295)
  scene.fog=fog
  const bayMix={value:0}
  const skyLight=atmosphere(scene,tex.sky,fog,bayMix)
  const sun=new T.DirectionalLight(0xffe5be,2.5)
  const ambient=new T.HemisphereLight(0xe3f2ff,0xe9dbcc,1.1)
  sun.castShadow=true
  sun.shadow.bias=-.00015;sun.shadow.normalBias=.023
  scene.add(ambient,sun,sun.target)
  const world=makeWorld(scene)
  const water=landscape(scene,tex)
  const trees=lakeTrees(scene,maps.leaves)
  const count=campus(scene,world,tex,trees.replace)
  const thirdBuilding=scene.getObjectByName('3 教')
  const third=shadeThird(thirdBuilding,thirdViews,maps.leaves)
  const bay=lakeside(scene,water,maps,sun,ambient,fog,trees.finish(),bayMix)
  const occlusion=libraryOcclusion(scene)
  const visibility=campusVisibility(scene)
  modelPlan(scene)
  const cull=indoorVisibility(scene)
  const surroundings=scene.children.filter(g=>g.name==='远景')
  const crowns=scene.getObjectByName('高空树冠')
  const season=addSpring(scene,world)
  season.group.userData.dynamic=true
  const room=addRoom(scene,world)
  const life=addLife(scene,world)
  life.group.userData.dynamic=true
  const students=addStudents(scene)
  const breeze=addBreeze(scene)
  const hall=atriumVisibility(scene,thirdBuilding)
  // A ceiling bounce follows the open interiors.
  const bounce=new T.PointLight(0xffefdb,0,7.6,1.8)
  scene.add(bounce)
  let running=true, sim=0,reflected=0
  const shadowTarget=new T.Vector3(0,1000,0)
  let shadowSpan=0
  function lighting(sunset){
    skyLight(sunset)
    sun.color.set(sunset?0xffaa60:0xffe5be)
    sun.intensity=sunset?3.2:3.13
    ambient.color.set(sunset?0xacc6ff:0xe3f2ff)
    ambient.intensity=sunset?.76:.98
    scene.backgroundIntensity=sunset?.7:1.26
    scene.environmentIntensity=sunset?.23:.28
    scene.backgroundRotation.y=sunset?-.16:-.28
    fog.color.set(sunset?0xf6c6aa:0xc6d9e7)
    sunDir.set(sunset?-.62:.57,sunset?.25:.78,.72).normalize()
    bay.lighting(sunset)
    third.lighting(sunset)
    water.refresh()
    shadowSpan=0
  }
  lighting(false)
  let ui
  const nav=navigation(camera,canvas,libraryNavigation(scene,world),()=>ui?.present(),scene)
  const draft=drawing(scene)
  const query=new URLSearchParams(location.search)
  const home=residence({room,nav,camera,draft,canvas,query})
  let spring=false
  function changeSeason(on){
    spring=on
    season.set(on)
    shadowSpan=0
    water.refresh()
  }
  ui=controls(nav,camera,lighting,draft,b=>running=b,home,changeSeason,query)
  const budget=renderBudget(renderer,camera,sun)
  const first=Number(query.get('spot'))
  const bloom=spots.findIndex(s=>s.plaza)
  const dest=query.has('overview')?spots.length-1:query.has('home')?9:Number.isInteger(first)&&first>0&&first<=spots.length?first-1:query.has('spring')?bloom:0
  const indoors=query.has('room')||query.has('home')
  nav.go(dest,query.has('walk')||indoors||(!first&&query.has('spring')),indoors,true)
  let warmMirror=true,previousShadow=false
  qualityControl(low=>{
    budget.setLow(low)
    bay.setLow(low)
    third.setLow(low)
    water.setLow(low)
    warmMirror=true
  })
  function shadows(){
    const span=nav.walking?46:Math.max(75,Math.round(nav.radius/50)*42+38)
    if(nav.flying&&shadowSpan!==0)return
    const ctr=nav.center
    if(shadowSpan===span && shadowTarget.distanceTo(ctr)<span*.26)return
    shadowSpan=span
    shadowTarget.copy(ctr)
    sun.target.position.set(ctr.x,0,ctr.z)
    sun.position.copy(sun.target.position).addScaledVector(sunDir,span*2+100)
    Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:span*4+220})
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate=true
    water.refresh()
  }
  const interiors=spots.filter(s=>s.indoor)
  const atrium=interiors.find(s=>s.short==='三教')
  const modal=document.getElementById('modal')
  let last=0,lastMotion=0
  const prev=new T.Matrix4()
  function frame(t,direct=false){
    if(direct!==true&&modal.open&&t-last<150)return
    if(direct!==true)nav.tick(t)
    // Keep sub-centimetre relief visible at ground level and separate roads
    // from the terrain when the eye is hundreds of metres above the plan.
    const elevation=camera.position.y
    const near=elevation<15?.066:elevation<66?.95:Math.max(3,Math.floor((elevation-40)/20)*13)
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
    const moving=!prev.equals(camera.matrixWorld)||nav.flying
    if(moving) {lastMotion=t;prev.copy(camera.matrixWorld)}
    if(direct!==true){
      budget.balance(t,moving)
      if(!moving&&t-lastMotion>350&&t-last<30&&!home.busy)return
    }
    const delta=last?Math.min(.11,Math.max(0,(t-last)*.001)):0
    const dt=running&&!draft.visible?delta:0
    last=t
    fog.density=.00218/(1+Math.max(0,camera.position.y-48)*.0075)
    bay.update(camera,sim,budget.low||renderer.getPixelRatio()<1)
    third.update(camera,budget.low)
    shadows()
    sim+=dt
    try{
      draw(t,direct,moving,delta,dt)
    }finally{
      occlusion.restore()
      visibility.restore()
      hall.restore()
    }
    home.update()
    ui.update(t,moving)
  }
  function draw(t,direct,moving,delta,dt){
    if(!draft.visible){
      students.update(dt,camera)
      const view=entranceView(camera)
      room.update(running?delta:0,camera)
      const {x,y,z}=camera.position
      const inside=y<6.4&&interiors.some(s=>s.indoor?.(x,z))
      const dorm=spots[9].indoor(x,z)
      cull(x,y,z)
      crowns.visible=y>125&&camera.rotation.x<-.74
      for(const block of surroundings)block.visible=y<270&&!dorm
      const inward=behindAtrium(camera)
      const fullScene=renderer.shadowMap.needsUpdate||warmMirror
      const enclosed=hall.hide(camera,fullScene,inward)
      // Three may reuse the shadow pass's instance buffers on the following frame.
      const visible=view&&!fullScene&&!previousShadow?visibility.hide(camera,view):null
      previousShadow=renderer.shadowMap.needsUpdate
      season.update(sim,camera,visible)
      breeze(sim,camera,spring)
      life.update(dt,camera,enclosed||view==='gallery',visible)
      bounce.position.set(x,y+.79,z)
      bounce.intensity=inside?(dorm?2.15:1.16):0
      const exposure=inside?(dorm?1.23:1.15):1
      const mix=direct===true||!delta?1:1-Math.exp(-delta*9)
      renderer.toneMappingExposure+=(exposure-renderer.toneMappingExposure)*mix
      if(sim-reflected>.32){water.refresh();reflected=sim}
      // Portrait framing can place the library orbit beyond the lake lighting zone.
      const inHall=inside&&atrium.indoor(x,z)
      const liveMirror=nav.id===0||bayMix.value>0||inHall||spots[nav.id]===atrium?occlusion.filterMirror:null
      // Prime reflection shaders under the loading screen or at a quality
      // switch, before the first turn past the edge of the entrance.
      const hiddenWater=(inside&&!inHall&&(dorm||x>120))||(!warmMirror&&(view||enclosed||lakeBehindEntrance(camera)||inward))
      water.tick(sim,camera,t,moving&&direct!==true,hiddenWater,hall.distantLake?occlusion.atriumMirror:liveMirror)
      warmMirror=false
      occlusion.hide(camera.position)
    }
    renderer.render(draft.view(camera),camera)
  }
  // Warm both sides too, so the first swipe doesn't upload the campus mid-turn.
  const plaza=nav.walking&&entranceView(camera)==='plaza'
  if(spots[dest]===atrium&&!indoors){
    // The first sun-map refresh inside the glass doors also draws the lake side.
    const walking=nav.walking
    nav.go(dest,true,true,true)
    frame(0,true)
    nav.go(dest,walking,false,true)
    warmMirror=true
  }else if(plaza||indoors&&spots[dest]===atrium){
    const facing=camera.quaternion.clone()
    const turns=plaza?[.93,-.93]:[Math.PI,Math.PI/2,-Math.PI/2]
    for(const angle of turns){
      camera.quaternion.copy(facing)
      camera.rotateY(angle);camera.updateMatrixWorld()
      frame(0,true)
    }
    camera.quaternion.copy(facing);camera.updateMatrixWorld()
  }
  frame(performance.now())
  loading.style.opacity='0'
  setTimeout(()=>loading.hidden=true,620)
  if(import.meta.env.DEV && query.has('proof')){
    const {proof}=await import('./proof.js')
    await proof({renderer,camera,scene,nav,world,frame,count,lighting,draft,home,room,changeSeason})
  }
  if(import.meta.env.DEV && query.has('reel')){
    const {reel}=await import('./reel.js')
    await reel({renderer,camera,nav,frame,lighting,home,room,changeSeason})
    return
  }
  renderer.setAnimationLoop(frame)
}
start().catch(error=>{
  console.error(error)
  loading.style.opacity=1
  loading.hidden=false
  loading.querySelector('span').textContent=String(error).includes('WebGL')?'当前浏览器无法启动 WebGL 2，请启用硬件加速后重新打开。':'场景载入失败　'+error.message
})
