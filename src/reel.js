import {walkX} from './promenade.js'
import {museumSite} from './teaching-sites.js'
import {dormSite} from './survey.js'
import {libraryXYZ} from './library/placement.js'
// Dev-only. Same material, lighting, room state and geometry as the viewer.
import * as T from 'three'
import {METRES as m} from './scale.js'

export async function reel({renderer,camera,nav,frame,lighting,home,room,changeSeason}){
  const fps=24
  renderer.setPixelRatio(1);renderer.setSize(1280,720,false)
  camera.aspect=16/9;camera.fov=56;camera.updateProjectionMatrix()
  const h=1.68/m,eye=1.77/m
  const selected=new URLSearchParams(location.search).get('reel')
  const flowers=selected==='flowers'
  const steps=flowers?[
    [15,84,[67,43,-216],[56,32,-192],[21,1.6,-103],[14,2,-91]],
    [15,120,[walkX(1,-78),h,-78],[walkX(1,-88),h,-88],[walkX(1,-96),2.15,-96],[walkX(1,-106),3.05,-106]],
    [15,96,[walkX(1,-157),h,-157],[walkX(1,-149),h,-149],[walkX(1,-134),2.85,-134],[walkX(1,-126),2.3,-126]],
    [15,84,[38,3.5,-225],[42.7,2.4,-220],[9,3.3,-49],[8,2.65,-49]]
  ]:[
    [99,84,[-46,962,81],[-25,814,170],[-46,0,-61],[-42,0,-69]],
    [21,60,[69,106,-201],[34,76,-223],[80,3,-351],[80,5,-366]],
    [23,60,[-219,59,266],[-254,41,242],[-274,7,189],[-285,7,180]],
    [17,60,[371,20,43],[353,13.3,38],[351,3,1],[350,3,1]],
    [17,60,[350,eye,8.4],[350,eye,3.2],[346,1.12,-3],[349,1.67,-6]],
    [16,60,...[[99.45,eye,-117.9],[95.97,eye,-119.7],[97,1.25,-125],[97,1.26,-124]].map(p=>museumSite.xyz(...p))],
    [15,72,[walkX(1,-78),h,-78],[walkX(1,-85),h,-85],[walkX(1,-96),2.11,-96],[walkX(1,-103),2.77,-103]],
    [9,60,...[[246.25,eye,180.13],[247.48,eye,180.22],[249.5,.92,179.69],[248.4,.701,179.37]].map(p=>dormSite.xyz(...p))],
    [0,60,...[[38,24,108],[6,14,93],[2,3.5,2],[0,4.7,-1]].map(p=>libraryXYZ(...p))]
  ]
  const from=new T.Vector3(),to=new T.Vector3(),target=new T.Vector3()
  const mix=(a,b,t)=>from.fromArray(a).lerp(to.fromArray(b),t)
  let t=performance.now(),id=flowers?576:0
  for(const key of ['door','lamp','laptop'])room.set(key,true,true)
  for(const [j,[i,n,a,b,c,d]] of steps.entries()){
    if(!flowers&&selected&&!selected.split(',').includes(String(j))){id+=n;continue}
    nav.go(i,flowers?j!==0:[4,5,6,7].includes(j),!flowers&&[4,5,7].includes(j),true)
    changeSeason(i===15);lighting(j===8)
    for(let f=0;f<n;f++){
      const u=f/(n-1),s=.58*u+.42*u*u*(3-2*u)
      camera.position.copy(mix(a,b,s))
      target.copy(mix(c,d,s));camera.lookAt(target);camera.updateMatrixWorld(true)
      frame(t+=1000/fps,true)
      if(j===6&&f===33)home.proofPhoto({title:'图书馆 · 樱花长廊　·　西南交通大学',src:renderer.domElement.toDataURL('image/jpeg',.93)})
      const body=await new Promise(resolve=>renderer.domElement.toBlob(resolve,'image/jpeg',.94))
      const r=await fetch('/__proof/reel-'+String(id).padStart(4,'0')+'.jpg',{method:'POST',body})
      if(!r.ok)throw new Error('Cannot save preview '+id)
      id++
    }
  }
  document.title='渲染完成 · '+id
}
