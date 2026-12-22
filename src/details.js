import {fitParts,METRES} from './scale.js'
import {avenueFurniture} from './avenue/furniture.js'
import {gateSite,trainSite,engineLabels} from './survey.js'
import {classroomSite} from './teaching/sites.js'
import {floorHeight} from './library/layout.js'
import {libraryXYZ,libraryScale,libraryYaw} from './library/placement.js'
import {avenueZ,brickRight} from './avenue/layout.js'
import * as T from 'three'
import {rng,canvasMap} from './kit.js'

// Small-scale landmarks for eye-level walking.
export function details(world,plaque){
  const rnd=rng(862)
  const k=world.kit(0,0,0,'步行设施')
  const {box,cylinder,sign,block}=k
  const panel='#10416f',frame='#a4a69e'
  function directory(x,z,angle,line1,line2){
    for(const s of [-1,1]){
      const u=x+s*.78*Math.cos(angle),v=z-s*.78*Math.sin(angle)
      cylinder(u,1.21,v,.056,.065,2.42,frame,9)
      cylinder(u,.059,v,.13,.13,.14,'#7b7771',10)
    }
    block(x,z,1.69,.14,angle)
    box(x,1.74,z,1.68,1.21,.15,panel,angle)
    box(x,2.36,z,1.81,.07,.22,frame,angle)
    box(x,1.26,z,1.68,.05,.17,'#e7b44f',angle)
    for(const s of [-1,1]){
      const u=x+Math.sin(angle)*.087*s,v=z+Math.cos(angle)*.087*s
      const a=angle+(s===1?0:Math.PI)
      sign('西南交通大学',u,2.143,v,1.03,.19,'#d0e3ed',null,a)
      sign(line1,u,1.82,v,1.22,.32,'white',null,a)
      sign(line2,u,1.49,v,1.22,.225,'#b8def0',null,a)
    }
  }
  directory(479,-111,1.57,'机车博物园','铁路文化')
  directory(227,-69,Math.PI,'二号教学楼','教学区')
  directory(28,-46,Math.PI,'图书馆','犀  湖')
  directory(274,72,0,'虹   桥','教学区')
  directory(-239,-35,1.57,'唐山钟','北  湖')
  k.atSite(gateSite,()=>{for(const s of [-1,1]){
    directory(515.7,-113+s*5.52/METRES,Math.PI/2,s>0?'出  口':'入  口','非机动车道')
    for(let j=0;j<6;j++){
      const x=511-j*2.85,z=-113+s*4.2
      cylinder(x,.38,z,.063,.087,.76,'#505456',10)
      cylinder(x,.615,z,.075,.076,.085,'#f9c548',10)
    }
    box(517,-.002,-113+s*6.35,20,.018,.07,'#eed581')
  }})
  function link(start,end,r,col){
    const a=new T.Vector3(...start),b=new T.Vector3(...end)
    const d=b.clone().sub(a)
    const m=cylinder((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,r,d.length(),col,6)
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
  }
  const rim=new T.TorusGeometry(.329,.028,5,24)
  const wire=new T.TorusGeometry(.303,.012,4,24)
  const tire='#20262c',steel='#89939b'
  function bike(x,z,i,angle=0){
    const first=k.group.children.length
    const paint=['#eaa117','#3f94a2','#edb538','#348995','#f48a2e'][i%5]
    for(const s of [-1,1]){
      const u=x+s*.51
      for(const [g,c] of [[rim,tire],[wire,steel]]){
        const m=new T.Mesh(g,k.mat(c));m.position.set(u,.37,z);k.group.add(m)
      }
      for(let j=0;j<5;j++){
        const dx=.306*Math.sin(j*.628),dy=.306*Math.cos(j*.628)
        link([u-dx,.37-dy,z],[u+dx,.37+dy,z],.005,steel)
      }
    }
    const a=[x-.51,.37,z],b=[x-.02,.33,z],c=[x-.15,.87,z],d=[x+.42,.81,z]
    for(const [p,q] of [[a,b],[b,c],[c,a],[b,d],[d,[x+.51,.37,z]],[d,[x+.39,1.021,z]]])link(p,q,.024,paint)
    box(x-.15,.902,z,.212,.065,.174,tire)
    box(x+.39,1.04,z,.036,.035,.528,tire)
    box(x+.606,.78,z,.277,.195,.284,'#434747')
    for(let j=0;j<4;j++)box(x+.605,.72+j*.04,z,.286,.01,.295,steel)
    box(x-.25,.37,z-.043,.52,.072,.068,'#313b41')
    fitParts(k.group,first,x,z)
    if(angle){
      const pivot=new T.Vector3(x,0,z),up=new T.Vector3(0,1,0)
      for(const part of k.group.children.slice(first)){
        part.position.sub(pivot).applyAxisAngle(up,angle).add(pivot)
        part.rotateOnWorldAxis(up,angle)
      }
    }
    block(x,z,1.65/METRES,.45/METRES,angle)
  }
  for(let i=0;i<6;i++){
    const x=187.12+i*.56
    bike(x,avenueZ(x,12.43)+rnd()*.15,i,1.35)
  }
  for(const [x,z,n] of [[305,-72,5],[34,-39,5],[-41,-43,5]]){
    for(let i=0;i<n;i++)bike(x+rnd()*.36,z+i*.86,i)
  }
  // Shared bicycles grouped along the sides of the teaching entrances.
  for(const [x,z,n] of [[273.05,-98.7,5],[103.4,-81.6,4]]){
    for(let i=0;i<n;i++)bike(x+i*.56,z-i*.059+rnd()*.19,i+1,1.08+rnd()*.21)
  }
  // Two small clusters flank the path to the glass doors (02:07 and 03:06).
  for(const [x,i,a] of [[94.86,3,1.33],[95.36,0,1.16],[95.92,1,1.26],[96.42,2,1.42],
    [118.99,3,1.09],[119.6,1,1.36],[120.23,2,1.57],[120.83,1,1.21]]){
    bike(x,avenueZ(x,brickRight+.87),i,a)
  }
  // The enamel plates face out along the rails on the cab end of each engine.
  k.atSite(trainSite,()=>{for(const [x,z,txt,id,angle] of engineLabels){
    const u=Math.sin(angle),v=Math.cos(angle),red='#c4422d'
    box(x,.56,z,.155,1.04,.102,red,angle)
    box(x,.092,z,.283,.11,.236,red,angle)
    const tilt=-.52
    box(x,1.246,z,.436,.49,.053,red,angle).rotateX(tilt)
    const map=canvasMap(480,304,c=>{
      c.fillStyle='#f3f0e9';c.fillRect(0,0,480,304)
      c.strokeStyle='#395669';c.lineWidth=4;c.strokeRect(10,10,460,284)
      c.fillStyle='#30343b';c.textAlign='center';c.font='bold 41px sans-serif';c.fillText(txt,240,81,418)
      c.font='bold 33px sans-serif';c.fillText(id,240,157,422)
      c.fillStyle='#923a2b';c.fillRect(61,191,358,3)
      c.font='25px sans-serif';c.fillText('西南交通大学　机车博物园',240,248,390)
    })
    const panel=new T.Mesh(new T.PlaneGeometry(.422,.47),new T.MeshStandardMaterial({map,roughness:.62}))
    panel.position.set(x+.026*u,1.261,z+.026*v)
    panel.rotation.set(tilt,angle,0,'YXZ');k.group.add(panel)
    block(x,z,.426,.229,angle)
  }})
  avenueFurniture(k,world,plaque)
  k.finish()
}

// A soft lighting pass for the two interior floors. These decals stay just above
// the floor, so the furniture stays firmly in contact even away from direct sun.
export function indoorDetails(world){
  const k=world.kit(0,0,0,'室内光影')
  const contact=canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,7,64,64,64)
    g.addColorStop(0,'#221614bf');g.addColorStop(.53,'#3020107b');g.addColorStop(1,'#27201100')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const aoMat=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,opacity:.62})
  function ao(x,y,z,w,d){
    const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),aoMat)
    o.position.set(x,y,z);k.group.add(o)
  }
  const rnd=rng(42)
  const marble=canvasMap(1024,1024,c=>{
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      const v=195+rnd()*13
      c.fillStyle='rgb('+v+','+(v-6)+','+(v-13)+')';c.fillRect(x*64,y*64,64,64)
      c.strokeStyle='#b9b2a6';c.lineWidth=.84;c.strokeRect(x*64,y*64,64,64)
    }
    for(let i=0;i<47000;i++){
      c.fillStyle=i%2?'#ffffff20':'#74543519'
      c.fillRect(rnd()*1024,rnd()*1024,rnd()*3+.4,1)
    }
  })
  marble.wrapS=marble.wrapT=T.RepeatWrapping;marble.repeat.set(2.3,2.3)
  const floor=new T.Mesh(new T.PlaneGeometry(26.85,26.86).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map:marble,roughness:.41,metalness:.02}))
  floor.position.set(0,floorHeight+.003,-13.48);k.group.add(floor)
  for(const s of [-1,1]){
    for(let j=0;j<7;j++)for(const dx of [3.25,6.6,9.95]){
      const z=-2.7-j*2.64
      ao(s*dx,floorHeight+.024,z,4.6,3.2)
      for(const dz of [-.61,.61])for(const t of [-.8,0,.8])ao(dx*s+t,floorHeight+.026,z+dz,.77,.63)
    }
    for(let j=0;j<6;j++)ao(12.45*s,floorHeight+.02,-1.8-j*3.85,4.5,7.2)
  }
  for(const part of k.group.children){
    part.position.set(...libraryXYZ(...part.position.toArray()))
    part.rotation.y+=libraryYaw;part.scale.multiplyScalar(libraryScale)
  }
  k.atSite(classroomSite,()=>{
    for(let row=0;row<9;row++)
      for(const x of [-5.88,-4.18,-2.48,-.96,.96,2.48,4.18,5.88])ao(210+x,.092,-43.55-row*.86,1.99,1.42)
    ao(212.39,.094,-41.82,2.66,1.98)
  })
  k.finish()
}
