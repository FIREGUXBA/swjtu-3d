import {inlet,island,wet,lakeLine} from './nature.js'
import {rng} from './kit.js'
import {observationDeck} from './library/site.js'
import * as T from 'three'

// Fill in the small island, the inlet beside the offices, shoreline paths and the west exit.
export function waterside(world,trees){
  const k=world.kit(0,0,0,'湖岸栈道与西门')
  const {box,cylinder,block}=k, rand=rng(1697)
  const trunk='#503f30',paving='#cbbeac',steel='#4d5a59'
  function line(x,z,X,Z,y,w,h,c){
    const a=Math.atan2(z-Z,X-x)
    box((x+X)/2,y,(z+Z)/2,Math.hypot(X-x,Z-z)+.04,h,w,c,a)
  }
  for(const bank of [island,inlet]){
    for(let j=0;j<bank.length;j++){
      const a=bank[j], b=bank[(j+1)%bank.length]
      line(a.x,a.z,b.x,b.z,-.39,.39,.89,rand()>.5?'#887968':'#766c63')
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
    const x=-317+rand()*24,z=29+rand()*15
    if(!wet(x,z))trees.plant(x,z,5+rand()*7,i%3?0:1)
  }
  // Close-set reeds and weathered stone edges vary the hard line at the water.
  for(let i=0;i<lakeLine.length;i++){
    const a=lakeLine[i],b=lakeLine[(i+1)%lakeLine.length]
    if((Math.abs(a.x)<65&&a.z<29)||Math.abs(a.x+206)<6||Math.abs(a.x-259)<15||Math.abs(a.x-184)<5)continue
    if(a.z>41&&a.x>-97&&a.x<52){
      line(a.x,a.z,b.x,b.z,-.41,.28,.91,'#968671')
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
  for(let j=0;j<80;j++)box(cx-7.89+j*.2,.062,cz+.08,.195,.15,5.24,j%3?'#ac8058':'#b78c64')
  for(const z of [cz-2.39,cz+2.44])line(cx-8,z,cx+8,z,.05,.23,.25,trunk)
  for(let i=0;i<13;i++){
    const x=cx-7.91+i*1.31
    cylinder(x,.64,railZ,.047,.054,1.13,steel,9)
    if(i<12)for(const y of [.52,.89,1.16])line(x,railZ,x+1.31,railZ,y,.038,.062,steel)
  }
  block(cx,railZ,16,.11)
  k.floor((x,z)=>Math.abs(x-cx)<8&&Math.abs(z-cz-.08)<2.62?.13:null)
  // Shelters beside the western approach. The through street stays open.
  for(const s of [-1,1]){
    const x=111+s*8
    box(x,1.46,320,3,2.92,3.7,'#9e5441')
    box(x,1.86,320,3.04,1.23,3.74,'#40565e')
    box(x,3.18,320,4.22,.53,4.62,'#f1e4cc')
    block(x,320,3.1,3.8)
    for(const d of [-1,1])box(x+d*1.43,1.59,321.91,.15,3.1,.17,steel)
    box(x+s*8,.79,320,12,1.62,.83,'#b68564')
    block(x+s*8,320,12,.83)
    k.sign(s<0?'西 南 交 通 大 学':'犀 浦 校 区   ·   西 门',x+s*8,.94,320.43,8.8,.94,'#fff6d9')
  }
  for(let j=0;j<12;j++)box(106.7+j*.78,.023,330,.44,.018,3.58,'#f8f3e6')
  k.finish()
}
