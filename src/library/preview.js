// Local library photo matching. Both heights are in world units.
import {Vector3} from 'three'
import {walkHeight,floorHeight} from './layout.js'
import {eye} from '../scale.js'

const views={
  front:   [[-3,15.8,101],[-2,8.3,7]],
  left:    [[-36,11.8,64],[-52,12.1,22]],
  right:   [[81,11.9,61],[47,12.1,20]],
  balcony: [[19,8,49],[40,9,22]],
  low:     [[-13,1.4,40],[-34,10,14]],
  deck:    [[-19,5.5,44],[-1,5.3,6]],
  stairs:  [[-18,4.8,20],[-8,1.5,7]],
  walkway: [[-9.36,eye(floorHeight),5.17],[-26,6.3,11.32]],
  lower:   [[-4.2,eye(walkHeight),4.85],[-19,1.48,5.4]],
  entrance:[[0,2.3,-67],[0,8,-24]],
  portico:[[.62,1.25,-49.3],[0,7.74,-24]],
  plaza:[[0,25,-148],[0,9,-12]],
  sign:[[16,2.7,-47],[6.4,7.6,-24]],
  roof:    [[-2.17,124,1],[-2.17,0,-1]],
  aerial:  [[-3,49,152],[-2,9,0]],
  shore:   [[-54,2,77],[-6,8,11]]
}

// Walking targets use metres for the look-at height, just like spots.js.
const starts={
  stairs:[[-6.5,6.5,-11.6,4.06,6.5],floorHeight],
  lower:[[-7.25,4.58,-18,2.1,7.77],walkHeight]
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
    const span={front:.93,walkway:.54,lower:.73,stairs:.48,deck:.55,roof:.72,entrance:.96,portico:.84,plaza:.58,sign:.67,aerial:.59,shore:.91}[name]??.36
    const fov={walkway:53,lower:59,stairs:37,left:39,right:39,roof:42,entrance:43,portico:60,sign:43}[name]??34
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
