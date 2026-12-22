import {floorHeight as level,hallHalfWidth as half} from './layout.js'
import {rng} from '../kit.js'
import * as T from 'three'

// Three flights separated by two flat landings. The same profile sets the
// top of the stone, the handrails and the smooth walking surface.
const stairFoot=-43.5,stairHead=-29.4,stairHalf=12.25
const landing=1.35,run=(stairHead-stairFoot-2*landing)/3,rise=level/3
const stepCount=14,tread=run/stepCount,riser=rise/stepCount,bedHalf=.66
const granite='#858688',dark='#4b4d50',wall='#c3c3c0',cap='#dbdcd9'

export const stairProfile={stairFoot,stairHead,stairHalf,bedHalf,run,landing,rise,tread,riser}

export function stairHeight(z){
  const d=z-stairFoot,i=Math.min(2,Math.max(0,Math.floor(d/(run+landing))))
  return rise*(i+Math.max(0,Math.min(1,(d-i*(run+landing))/run)))
}

export function buildPlazaStairs(kit,stainless){
  const {box:B,block,floor,group,cylinder:C}=kit
  floor((x,z)=>{
    if(z<stairFoot||z>0)return null
    if(z<stairHead)return Math.abs(x)<=stairHalf?stairHeight(z):null
    return Math.abs(x)<=(z< -27?stairHalf:half)?level:null
  },[-half,stairFoot,half,0])
  // Shear the cap and its supports instead of rotating the end faces. The
  // joints stay vertical when changing between flights and flat landings.
  function ramp(x,a,b,lo,hi,w,h,m){
    const part=B(x,(lo+hi)/2,(a+b)/2,w,h,b-a,m)
    part.geometry=part.geometry.clone()
    const p=part.geometry.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+p.getZ(i)*(hi-lo)/h)
    part.geometry.computeVertexNormals()
  }
  function parapet(x,a,b,lo,hi){
    ramp(x,a,b,lo+.57,hi+.57,.34,1.31,wall)
    ramp(x,a,b,lo+1.26,hi+1.26,.37,.074,cap)
    ramp(x,a,b,lo+1.45,hi+1.45,.103,.149,stainless)
    const count=Math.ceil((b-a)/.94)
    for(let j=0;j<count;j++){
      const t=j/count,z=a+t*(b-a),y=lo+t*(hi-lo)
      C(x,y+1.36,z,.033,.033,.18,stainless,8)
      B(x,y+.59,z,.346,.86,.012,'#92938e')
    }
  }
  const leaf=new T.IcosahedronGeometry(1,0),random=rng(752)
  function planter(a,b,lo,hi){
    ramp(0,a,b,lo+.23,hi+.23,bedHalf*2,.84,dark)
    for(const s of [-1,1])ramp(s*(bedHalf-.063),a,b,lo+.65,hi+.65,.126,.13,'#a4a5a3')
    const span=b-a-.36,back=a+.18
    ramp(0,back,back+span,lo+.8,hi+.8,1.01,.59,'#465336')
    for(let i=0;i<24;i++)for(let j=-2;j<=2;j++){
      const t=(i+random())/24
      const bush=new T.Mesh(leaf,kit.mat(['#576836','#69793d','#4e6229','#798449'][Math.floor(random()*4)]))
      bush.position.set(j*.192+random()*.07-.035,lo+(hi-lo)*t+1.055,back+t*span)
      bush.scale.set(.16,.12+random()*.09,.175)
      bush.rotation.y=random()*Math.PI;group.add(bush)
    }
  }
  for(let i=0;i<3;i++){
    const a=stairFoot+i*(run+landing),b=a+run,lo=i*rise,hi=lo+rise
    for(let j=0;j<stepCount;j++){
      const z=a+j*tread,y=lo+(j+1)*riser
      B(0,y/2-.07,z+tread/2,2*stairHalf,y+.14,tread,granite)
      B(0,y-.026,z,2*stairHalf,.045,.022,'#b7b7b3')
      for(const s of [-1,1]){
        // The darker stone bands run down the middle of each half flight.
        B(s*6.02,y-.073,z+tread/2-.014,.48,.151,tread+.016,dark)
        B(s*.76,y-.073,z+tread/2-.014,.2,.151,tread+.016,dark)
      }
    }
    if(i<2)B(0,hi/2-.07,b+landing/2,2*stairHalf,hi+.14,landing,granite)
    for(const s of [-1,1]){
      parapet(s*stairHalf,a,b,lo,hi)
      if(i<2)parapet(s*stairHalf,b,b+landing,hi,hi)
    }
    planter(a,b,lo,hi)
    if(i<2)B(0,hi-.023,b+landing/2,bedHalf*2,.05,landing,dark)
  }
  const mid=(stairHead+stairFoot)/2
  for(const s of [-1,1]){
    const x=s*stairHalf
    block(x,mid,.37,stairHead-stairFoot)
    B(x,.69,stairFoot,.45,1.4,.46,wall)
    B(x,1.43,stairFoot,.51,.095,.49,cap)
    C(x,1.54,stairFoot,.14,.24,.15,cap,12)
    parapet(x,stairHead,-26.4,level,level)
    block(x,(stairHead-26.4)/2,.37,-26.4-stairHead)
  }
  for(let i=0;i<3;i++)block(0,stairFoot+i*(run+landing)+run/2,bedHalf*2,run)
  B(0,.36,stairFoot-.012,bedHalf*2,.71,.052,dark)
  B(0,.38,stairFoot-.046,.22,.2,.04,'#c4c4b9')
  B(0,level/2-.13,(stairHead-27)/2,2*stairHalf,level-.08,-27-stairHead,granite)
  B(0,level-.085,(stairHead-27)/2,2*stairHalf,.17,-27-stairHead,'#c7c3ba')
}
