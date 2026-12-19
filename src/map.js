import {longWalks,walkX} from './promenade.js'
import {mainRoad,perimeter,zhixingZ,contextRoads} from './plan.js'
import {lakeLine,islands,inlet,streams} from './nature.js'
import {promenade,lakeRoad,mall,parking,sitePaths,thirdForecourt,sideCourt,rearSteps,plazaOutline} from './library/site.js'
import {spots} from './spots.js'
import {northRoads} from './north.js'
import {METRES,localUnits} from './scale.js'
import * as T from 'three'
const scale=(canvas,full)=>full?Math.min(canvas.width/1400,canvas.height/947):1.11
export const metreScale=(canvas,full,zoom=1)=>scale(canvas,full)*zoom/METRES
let staticCampus,roofImage
export function modelPlan(scene){staticCampus=scene;roofImage=null}

// Project the actual upper faces once. This keeps angled facades, roofs and
// courtyard voids in register with both the walkable scene and the scale bar.
function roofs(){
  if(roofImage)return roofImage
  const out=document.createElement('canvas')
  out.width=2800;out.height=1900
  const c=out.getContext('2d'),v=new T.Vector3()
  c.scale(2,2);c.translate(720,530)
  staticCampus.updateMatrixWorld(true)
  for(const area of staticCampus.children){
    if(!area.isGroup||area.userData.dynamic||['远景','道路与绿化','步行设施','体育区步道','南门片区地面','校园边界'].includes(area.name))continue
    c.fillStyle=area.name.startsWith('天佑')?'#bfaa93':area.name==='图书馆'?'#759095':'#afa99b'
    c.beginPath()
    for(const m of area.children){
      if(!m.isMesh||m.isInstancedMesh||m.material.transparent)continue
      const pos=m.geometry.attributes.position,idx=m.geometry.index?.array
      if(!idx)continue
      const x=[],y=[],z=[]
      for(let j=0;j<pos.count;j++){
        v.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld)
        x.push(v.x);y.push(v.y);z.push(v.z)
      }
      for(let j=0;j<idx.length;j+=3){
        const a=idx[j],b=idx[j+1],d=idx[j+2]
        if(y[a]<1.24||y[b]<1.24||y[d]<1.24)continue
        const winding=(x[b]-x[a])*(z[d]-z[a])-(z[b]-z[a])*(x[d]-x[a])
        if(winding>-.06)continue
        c.moveTo(x[a],z[a]);c.lineTo(x[b],z[b]);c.lineTo(x[d],z[d]);c.closePath()
      }
    }
    c.fill()
  }
  return roofImage=out
}
export function chart(canvas,camera,nav,full,viewport){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  const s=scale(canvas,full)*(viewport?.zoom??1)
  const ctr=viewport??(full?{x:-50,z:-72}:nav.center)
  c.fillStyle='#dce7d4'
  c.fillRect(0,0,w,h)
  c.save()
  c.translate(w/2,h/2)
  c.scale(s,s)
  c.translate(-ctr.x,-ctr.z)
  function line(pts,color,l){
    c.lineWidth=l;c.strokeStyle=color;c.lineJoin='round';c.beginPath();pts.forEach(([x,z])=>c.lineTo(x,z));c.stroke()
  }
  function rect(x,z,a,b,col='#b8bfae'){
    c.fillStyle=col;c.fillRect(x-a/2,z-b/2,a,b)
  }
  c.beginPath()
  perimeter.forEach(([x,z])=>c.lineTo(x,z))
  c.fillStyle='#c6dfbe';c.fill()
  line(perimeter,'#8bb191',2.25)
  for(const road of contextRoads)line(road,'#f6f5ed',8)
  for(const shape of [lakeLine,inlet,...streams,...islands]){
    c.beginPath();shape.forEach(p=>c.lineTo(p.x,p.z));c.closePath()
    c.fillStyle=islands.includes(shape)?'#95b589':'#86c4d2';c.fill()
  }
  const r='#fffdf6'
  for(const [points,width] of northRoads)line(points,r,width)
  line([[-370,325],[566,325]],r,11)
  line(lakeRoad,r,10)
  line(mainRoad,r,9)
  line([[334,104],[334,37],[350,30],[350,21]],r,6)
  line([[397,-19],[424,1],[461,25]],r,5)
  line([[259,321],[259,352]],r,6)
  line([[90,-482],[47,-222]],r,16)
  line([[3,-124],[47,-116]],r,4)
  for(const {side,start,end} of longWalks){
    line([[walkX(side,start),start],[walkX(side,end),end]],'#91b775',10)
    line([[walkX(side,start),start],[walkX(side,end),end]],r,4)
  }
  line([...mall,[515,-113],[554,-113]],r,15)
  line([[-244,-38],[-285,-34],[-346,-44],[-394,-64]],r,6)
  line([[90,-452],[95,-478],[387,-425]],r,14)
  const a=Math.atan2(43,235)
  function east(u,v){return [47+u*Math.cos(a)-v*Math.sin(a),-222+u*Math.sin(a)+v*Math.cos(a)]}
  for(const [x,z,u,v] of [[-163,-123,200,-123],[-163,-123,-163,10],[-37,-123,-37,0],[-125,-119,-125,0],[-70,-121,-70,-18],
    [65,-115,65,0],[200,-117,200,-3],[202,-109,444,-109],[445,-110,445,-14],[303,-109,303,-10],
    [-29,-123,-29,-215],[-153,-126,-153,-203],[-153,-203,-105,-224],[-106,-224,-30,-224],
    [34,-121,34,-222],[34,-222,184,-222],[186,-222,186,-119]])line([east(x,z),east(u,v)],r,5)
  line([[-110,-123],[-89,-127],[-42,-126],[-19,-110]],r,4)
  line([[407,325],[412,260],[416,203],[405,145],[355,101]],r,7)
  line([[411,178],[444,149],[568,145],[575,201],[568,314]],r,7)
  line([[137,304],[128,315],[114,318],[111,354]],r,11)
  for(const x of [70,158,170,251,330,-117,-195])line([[x,x<0?-119:zhixingZ(x)],[x,[70,158,170].includes(x)?-62-.1*x:19]],r,6)
  for(const x of [184,259,-206])line([[x,x===-206?-37:x===184?31:-76],[x,125]],r,x===259?19:6)
  for(const area of [thirdForecourt,sideCourt,rearSteps,parking,plazaOutline]){
    c.beginPath();area.forEach(([x,z])=>c.lineTo(x,z));c.closePath()
    c.fillStyle=area===parking?'#a2aaa7':'#e5dfd1';c.fill()
  }
  for(const [path,width] of sitePaths)line(path,r,width)
  line(promenade,r,4.5)
  for(const x of [-140,137])line([[x,x<0?105:92],[x,325]],r,9)
  for(const [a,b] of [[-358,-148],[147,397]]){
    for(const z of [154,219,265,303])line([[a,z],[b,z]],r,6)
  }
  for(const x of [-313,-267,-220,-151,148,202,259,328,395])line([[x,126],[x,303]],r,5)
  for(const x of [250,259,268])rect(x,44,3,41,'#ba685e')
  for(const [x,z,a] of [[-30,218,.28],[484,247,.54]]){
    c.save();c.translate(x,z);c.rotate(a)
    const q=localUnits('主体育场')
    c.scale(q,q)
    c.beginPath();c.moveTo(-32,-28);c.lineTo(32,-28);c.arc(32,0,28,-Math.PI/2,Math.PI/2)
    c.lineTo(-32,28);c.arc(-32,0,28,Math.PI/2,1.5*Math.PI);c.closePath()
    c.fillStyle='#91b97b';c.fill();c.strokeStyle='#ce927c';c.lineWidth=8;c.stroke()
    c.restore()
  }
  for(const [x,z,a,b] of [[92,244,61,77],[-111,258,30,57],[526,186,61,38]])rect(x,z,a,b,'#83ac93')
  c.drawImage(roofs(),-720,-530,1400,950)
  c.restore()
  const xy=(x,z)=>[w/2+(x-ctr.x)*s,h/2+(z-ctr.z)*s]
  if(!full){
    const [x,z]=xy(ctr.x,ctr.z)
    c.save();c.translate(x,z);c.rotate(-camera.rotation.y)
    c.fillStyle='#155f7e33';c.beginPath();c.moveTo(0,0);c.arc(0,0,72,-2.1,-1.04);c.fill()
    c.lineWidth=4;c.strokeStyle='white';c.fillStyle='#126784';c.beginPath();c.moveTo(0,-23);c.lineTo(16,14);c.lineTo(0,9);c.lineTo(-16,14);c.closePath();c.fill();c.stroke()
    c.restore()
  }else{
    const [x,z]=xy(nav.center.x,nav.center.z)
    c.fillStyle='#ef753c';c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(x,z,10,0,Math.PI*2);c.fill();c.stroke()
  }
  // The published plan has geographic north toward the upper left.
  c.save();c.translate(w-43,57);c.rotate(-.92)
  c.fillStyle='#214750';c.beginPath();c.moveTo(0,-19);c.lineTo(9,14);c.lineTo(0,9);c.lineTo(-9,14);c.fill()
  c.restore();c.fillStyle='#214750';c.font='bold 22px Arial';c.fillText('N',w-72,33)
  const m=full?(viewport?.zoom>4?25:viewport?.zoom>1.8?50:200):100,l=m*s/METRES
  c.fillStyle='#f6faf5e8';c.fillRect(17,h-55,l+28,44)
  c.fillStyle='#183a45';c.fillRect(31,h-27,l,4)
  for(const q of [0,.5,1])c.fillRect(31+q*l,h-32,3,8)
  c.font='600 19px Arial';c.textAlign='center';c.fillText(m+' m',31+l/2,h-33)
  return spots.map(p=>{const [x,z]=xy(p.pin[0],p.pin[2]);return [x/w*100,z/h*100]})
}
