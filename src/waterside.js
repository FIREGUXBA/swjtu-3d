import {inlet,island,wet,lakeLine} from './nature.js'
import {rng} from './kit.js'
import {observationDeck,promenade} from './library/site.js'
import {westGateSite} from './survey.js'
import * as T from 'three'

// Fill in the small island, the inlet beside the offices, shoreline paths and the west exit.
export function waterside(world,trees,onDeck){
  const k=world.kit(0,0,0,'湖岸栈道与西门')
  const {box,cylinder,block}=k, rand=rng(1697)
  const trunk='#503f30',paving='#cbbeac',steel='#4d5a59'
  function line(x,z,X,Z,y,w,h,c){
    const a=Math.atan2(z-Z,X-x)
    return box((x+X)/2,y,(z+Z)/2,Math.hypot(X-x,Z-z)+.04,h,w,c,a)
  }
  for(const bank of [island,inlet]){
    for(let j=0;j<bank.length;j++){
      const a=bank[j], b=bank[(j+1)%bank.length]
      const covered=onDeck(a.x,a.z)||onDeck(b.x,b.z)||onDeck((a.x+b.x)/2,(a.z+b.z)/2)
      const edging=line(a.x,a.z,b.x,b.z,covered?-.56:-.39,.39,.89,rand()>.5?'#887968':'#766c63')
      if(!covered)edging.userData.surface={role:'kerb'}
      if(j%2)continue
      for(const s of [-1,1]){
        const dx=b.z-a.z,dz=a.x-b.x,r=1/Math.hypot(dx,dz)
        const x=a.x+dx*s*r*1.19,z=a.z+dz*s*r*1.19
        if(!wet(x,z))trees.plant(x,z,1.7+rand()*2,0,true)
        if(j%4===0&&z>-209)trees.plant(x+dx*r*s*2,z+dz*r*s*2,9+rand()*6,j%8?1:0)
      }
    }
  }
  for(let i=0;i<70;i++){
    const x=-324+rand()*24,z=5+rand()*15
    if(!wet(x,z))trees.plant(x,z,5+rand()*7,i%3?0:1)
  }
  // Close-set reeds and weathered stone edges vary the hard line at the water.
  for(let i=0;i<lakeLine.length;i++){
    const a=lakeLine[i],b=lakeLine[(i+1)%lakeLine.length]
    if(onDeck(a.x,a.z)||onDeck(b.x,b.z)||(Math.abs(a.x)<72&&a.z<29)||Math.abs(a.x+149)<6||Math.abs(a.x-259)<15||Math.abs(a.x-177)<5||Math.abs(a.x-329)<6)continue
    if(a.z>41&&a.x>-97&&a.x<52){
      line(a.x,a.z,b.x,b.z,-.41,.28,.91,'#968671').userData.surface={role:'kerb'}
    }
    if(rand()<.62)continue
    const dx=b.x-a.x,dz=b.z-a.z,r=1/Math.hypot(dx,dz)
    for(let j=0;j<8;j++){
      const t=rand(),s=(rand()-.5)*1.06
      const x=a.x+dx*t+dz*s*r,z=a.z+dz*t-dx*s*r,h=.6+rand()*.72
      const g=cylinder(x,-.63+h/2,z,.012,.035+rand()*.046,h,j%3?'#708345':'#af9b5c',4)
      g.rotation.z=(rand()-.5)*.6;g.rotation.x=(rand()-.5)*.7
    }
  }
  // Wooden observation deck set back from the path along the south shore.
  const [cx,cz]=observationDeck,railZ=cz-2.41
  const deckEdge=cz+.08+2.62,walkStation=promenade.find(([x])=>x===cx),accessWidth=2.32
  line(cx,deckEdge,...walkStation,-.05,accessWidth,.08,paving).userData.surface={role:'apron'}
  for(let i=0;i<80;i++)box(cx+(i-39.5)*.2,.062,cz+.08,.197,.15,5.24,'#b0845c')
  for(const z of [cz-2.39,cz+2.44])line(cx-8,z,cx+8,z,.05,.23,.25,trunk)
  for(let i=0;i<13;i++){
    const x=cx-7.91+i*1.31
    cylinder(x,.64,railZ,.047,.054,1.13,steel,9)
    if(i<12)for(const y of [.52,.89,1.16])line(x,railZ,x+1.31,railZ,y,.038,.062,steel)
  }
  block(cx,railZ,16,.11)
  k.floor((x,z)=>Math.abs(x-cx)<8&&Math.abs(z-cz-.08)<2.62?.13:null,[cx-8,cz-2.54,cx+8,cz+2.7])
  // Shelters beside the western approach. The through street stays open.
  k.atSite(westGateSite,()=>{
    for(const s of [-1,1]){
      const x=111+s*10.8
      box(x,1.46,320,5.86,2.92,3.08,'#9e5441')
      box(x,1.86,320,5.92,1.23,3.14,'#40565e')
      box(x,3.18,320.12,6.98,.53,3.51,'#f1e4cc')
      block(x,320,5.92,3.16)
      for(const d of [-1,1])box(x+d*2.88,1.59,321.61,.15,3.1,.17,steel)
      box(x+s*8,.79,320,10.2,1.62,.83,'#b68564')
      block(x+s*8,320,10.2,.83)
      k.sign(s<0?'西 南 交 通 大 学':'犀 浦 校 区   ·   西 门',x+s*8,.94,320.43,8.8,.94,'#fff6d9')
      // Only the top and shadow of this span are visible in the mosaic.
      const u=111+s*12.65
      box(u,3.37,287.25,.7,6.74,1.73,'#975c47')
      block(u,287.25,.7,1.73)
    }
    box(111,6.86,287.25,27.2,.96,2.34,'#915441')
    box(111,7.38,287.25,27.2,.18,2.42,'#704539')
    box(111,7.54,287.25,27.1,.18,.91,'#cfab85')
  })
  k.finish()
}
