// Local library photo matching. Both heights are in world units.
import {Vector3} from 'three'
import {walkHeight,floorHeight} from './layout.js'

const views={
  front:   [[3,15,102],[0,7.7,7]],
  left:    [[-36,10,58],[-50,9,16]],
  right:   [[85,9,55],[46,9,13]],
  balcony: [[28,8,37],[49,7,14]],
  low:     [[-13,1.4,32],[-36,8,6]],
  deck:    [[-21,4.9,42],[-1,3.8,5]],
  stairs:  [[-18,4.8,20],[-8,1.5,7]],
  walkway: [[-9.36,3.32,5.17],[-26,5.18,5.82]],
  lower:   [[-4.2,1.19,4.85],[-19,1.48,4.5]]
}

// Walking targets use metres for the look-at height, just like spots.js.
const starts={
  stairs:[[-6.5,6.5,-10.85,3.06,6.5],floorHeight],
  lower:[[-7.25,4.58,-18,2.1,4.83],walkHeight]
}

export function previewLibrary(nav,camera,query){
  const names=Object.keys(views)
  let name=names.includes(query.get('library'))?query.get('library'):'front'
  const sun=document.getElementById('sun')
  let sunset=false
  sun.addEventListener('click',()=>{sunset=!sunset})
  let standardFov
  function resize(){
    standardFov=camera.fov
    // Widen the lens rather than retreating into the trees on the opposite bank.
    const span={front:.88,walkway:.54,lower:.73,stairs:.48,deck:.55}[name]??.36
    const fov={walkway:53,lower:59,stairs:37}[name]??34
    camera.fov=Math.max(fov,2*Math.atan(span/camera.aspect)*180/Math.PI)
    camera.updateProjectionMatrix()
  }
  function leave(){
    window.removeEventListener('resize',resize)
    camera.fov=standardFov
    camera.updateProjectionMatrix()
  }
  function show(key,saved){
    name=key
    const [eye,look]=views[key].map(a=>new Vector3(...a))
    if(saved){
      eye.fromArray(saved.eye);look.fromArray(saved.look)
    }
    nav.orbit(0,eye,look,leave)
    resize()
    window.addEventListener('resize',resize)
  }
  const storageKey='library-preview:'+location.search
  let saved
  try{
    if(performance.getEntriesByType('navigation')[0]?.type==='reload'){
      saved=JSON.parse(sessionStorage.getItem(storageKey))
    }
    sessionStorage.removeItem(storageKey)
  }catch{/* Storage can be disabled. */}
  if(!names.includes(saved?.name)||![saved.eye,saved.look].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)))saved=null
  show(saved?.name??name,saved)
  if(saved?.sunset??query.has('sunset'))sun.click()
  const start=query.has('walk')&&starts[name]
  if(start)nav.pose(start[0],true,start[1])
  if(!nav.walking)document.body.classList.add('clean')
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||nav.walking)return
    const key=names[Number(e.key)-1]
    if(key)show(key)
    if(e.code==='KeyL')sun.click()
  })
  // Preserve only this tab's orbit on Vite reloads. A fresh link starts at its preset.
  window.addEventListener('pagehide',()=>{
    if(nav.id!==0||nav.walking||nav.flying)return
    try{
      sessionStorage.setItem(storageKey,JSON.stringify({name,eye:camera.position.toArray(),look:nav.center.toArray(),sunset}))
    }catch{/* The preset will still work on the next load. */}
  })
}
