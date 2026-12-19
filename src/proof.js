import {walkX} from './promenade.js'
import {dormSite,diningSite,gateSite,bridgeSite} from './survey.js'
import {classroomSite} from './teaching-sites.js'
import {spots} from './spots.js'
import {wet} from './nature.js'
import {entranceLane as lane} from './library/layout.js'
import {libraryPoint,libraryPose} from './library/placement.js'
// Only loaded by the local development build. Export the same camera views without HUD for visual QA.
export async function proof({renderer,nav,world,frame,count,lighting,draft,room,changeSeason,camera,home}){
  const high=new URLSearchParams(location.search).has("high")
  renderer.setPixelRatio(1);renderer.setSize(high?2560:1280,high?1440:720,false)
  camera.aspect=16/9;camera.updateProjectionMatrix()
  const save=(name,data)=>fetch('/__proof/'+name,{method:'POST',body:data})
  const results={trees:count,visits:{},routes:[]}
  for(const s of spots) {
    for(const key of ['walk','inside']){
      if(!s[key])continue
      const [x,z]=s[key]
      results.visits[s.name+key]={x,z,y:world.height(x,z),blocked:world.blocked(x,z),wet:wet(x,z)}
    }
  }
  const entrances=[-lane,lane].map(x=>[...libraryPoint(x,-62),...libraryPoint(x,8)])
  const segment=(site,x,z,u,v)=>[...site.point(x,z),...site.point(u,v)]
  for(const [x1,z1,x2,z2] of [segment(dormSite,245,162.8,245,180),segment(dormSite,245,180,249.55,180),
    segment(diningSite,186,262,186,289.7),...entrances,segment(classroomSite,210,-78,210,-41),
    segment(gateSite,535,-113,505,-113),segment(bridgeSite,259,75,259,19),segment(classroomSite,200.9,-55,200.9,-24)]){
    let prev=0,bad=0
    for(let i=0;i<=500;i++){
      const x=x1+(x2-x1)*i/500,z=z1+(z2-z1)*i/500
      const h=world.height(x,z)
      if(world.blocked(x,z)||(!h&&wet(x,z))||Math.abs(h-prev)>.47)bad++
      prev=h
    }
    results.routes.push({x1,z1,x2,z2,bad})
  }
  await save('check.json',JSON.stringify(results,null,2))
  const which=new URLSearchParams(location.search).get('proof')||'0,9r,10r,9,10,9w,10w,1,0r,4r,5,11,12,13,14,15,15w,16,0w,2,4,6,7,3,8,1w,5w,0s,1b,16r,17,17r,18r,19,20,21,22,23,24,25,99'
  for(const k of which.split(',')){
    lighting(k.endsWith('s'))
    if(k.endsWith('b'))draft.toggle()
    const i=parseInt(k)
    if(i>=150&&i<=157){
      const viewpoints=[
        [walkX(1,-149),-149,walkX(1,-125),4,-125],
        [walkX(-1,-198),-198,walkX(-1,-169),4.38,-169],
        [42.7,-221,5,5.1,-29],
        [walkX(-1,-81),-81,walkX(-1,-102),4.4,-102],
        [walkX(1,-168),-168,walkX(1,-191),5,-191],
        libraryPose([21.72,-46.4,21.72,3.95,-32.5])
      ]
      nav.go(15,i<156,false,true)
      if(i<156)nav.pose(viewpoints[i-150],true)
      else {
        camera.position.set(...(i===156?[70,46,-216]:[10,23,-95]))
        camera.lookAt(...(i===156?[19,2,-99]:[45,2,-151]))
        camera.updateMatrixWorld(true)
      }
    }else if(i>=200&&i<=209){
      const i=parseInt(k)-180
      nav.go(9,true,true,true)
      if(i===29){nav.pose(room.items[2].view,true);room.set('laptop',true,true);room.set('lamp',true,true)}
      else if(i===25)nav.pose(dormSite.pose([245+5.54/1.775,180+.45/1.775,245+5.65/1.775,2.86,180-2.19/1.775,1.89]),true)
      else if(i===26)nav.pose(dormSite.pose([245,165.85,245,1.64,180]),true)
      else if(i===27)nav.pose(dormSite.pose([245,176.8,245.4,1.8,180]),true)
      else if(i===28)nav.pose(dormSite.pose([249.71,180,253.2,1.4,180]),true)
      else{
        const s=room.items[i-20]
        nav.pose(s.view,true);room.set(s.id,!s.initial,true)
      }
    }else nav.go(i,/[rw]/.test(k),k.endsWith('r'),true)
    changeSeason((i===15||i>=150&&i<=157)&&!k.endsWith('r'))
    frame(performance.now()+100,true)
    if(k==='15w')home.proofPhoto({src:renderer.domElement.toDataURL('image/jpeg',.92),title:'图书馆 · 樱花长廊　·　西南交通大学'})
    await save('view-'+k+'.jpg',await new Promise(resolve=>renderer.domElement.toBlob(resolve,'image/jpeg',.94)))
    if(k.endsWith('b'))draft.toggle()
  }
  lighting(false);nav.go(0,false,false,true)
}
