// Adjust render cost only after a sustained run of slow frames. The idle
// throttle is separate so it doesn't masquerade as an overloaded GPU.
export function renderBudget(renderer,camera,sun){
  let ceiling,scale=1,slow=0,fast=0,previous=0,low=false
  function resolution(){
    const pixels=low?1000000:2150000
    ceiling=Math.min(devicePixelRatio*(low?.8:1),low?1:1.55,Math.sqrt(pixels/(innerWidth*innerHeight)))
    renderer.setPixelRatio(ceiling*scale)
    const size=low?1024:innerWidth<800?1536:3072
    if(sun.shadow.mapSize.x!==size){
      sun.shadow.mapSize.set(size,size)
      sun.shadow.map?.setSize(size,size)
      renderer.shadowMap.needsUpdate=true
    }
  }
  function setLow(value){
    low=value
    scale=1;slow=fast=previous=0
    // Changing quality must not reset the lens of an active library preview.
    resolution()
  }
  function resize(){
    resolution()
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.fov=56+Math.min(12,Math.max(0,(1.1-camera.aspect)*21))
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize',resize)
  resize()
  function balance(now,moving){
    const delta=now-previous
    previous=now
    if(!moving||delta<2||document.hidden)return
    // Do not throw away an entire run of frames slower than 170 ms.
    // An isolated loading stall still cannot lower the scale on its own.
    slow=Math.max(0,slow+(delta>110?3:delta>32?1:-.75))
    fast=Math.max(0,fast+(delta<19?1:-4))
    if(slow<10&&fast<135)return
    const next=slow>=10?Math.max(Math.min(1,.7/ceiling),.65,scale-.16):Math.min(1,scale+.08)
    if(Math.abs(scale-next)>.01){
      scale=next
      renderer.setPixelRatio(ceiling*scale)
    }
    slow=fast=0
  }
  return {balance,setLow,get low(){return low}}
}

// Use the existing static batches. Their world-space bounds do not change.
// Behind closed walls no far campus detail is visible from a bedroom or hall.
export function indoorVisibility(scene){
  const groups=scene.children.filter(o=>o.isGroup&&!o.userData.dynamic)
  const cached=groups.map(o=>[o,o.visible])
  const keep=new Set(['天佑斋南区','道路与绿化','步行设施','室内细节','湖岸栈道与西门'])
  let indoor=false
  return (x,y,z)=>{
    const inside=y<1.85&&x>244.44&&x<249.06&&z>171&&z<211
    if(inside===indoor)return
    indoor=inside
    for(const [obj,visible] of cached){
      obj.visible=visible&&(!inside||keep.has(obj.name)||obj.name.includes('室内')||obj.name.includes('宿舍'))
    }
  }
}
