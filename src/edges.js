import {lawnX,walkYaw,onLane,plazaJoint,walkNormalOffset} from './promenade.js'
import {band,groundTools,roundPaving} from './ground.js'
import {lowKerb,drainGrate} from './avenue/index.js'
import {libraryPoint,libraryYaw} from './library/placement.js'
import {stairProfile} from './library/stairs.js'
import {perimeter} from './plan.js'
import {roadClearance} from './nature.js'
import {rng} from './kit.js'

// The oblique footprint between the subsidiary sports halls and the courts.
// The plan gives its footprint only. Avoid attributing a specific use.
export function sportsAnnex(world){
  const k=world.kit(61.4,198.1,0,'体育馆配楼')
  const {box,block}=k
  const wall='#d3c3a8',steel='#9faaa7',glass='#486875',ivory='#efe8d6'
  const outline=[[-7.72,-24.75],[23.24,-4.02],[10.56,26.82],[-24.17,-.52]]
  function slab(y,h,inset,material) {
    const piece=box(0,y,0,1,h,1,material)
    piece.geometry=piece.geometry.clone()
    const vertices=piece.geometry.attributes.position
    for(let i=0;i<vertices.count;i++){
      const index=vertices.getZ(i)<0?(vertices.getX(i)<0?0:1):(vertices.getX(i)>0?2:3)
      const [x,z]=outline[index]
      vertices.setXYZ(i,x*inset,vertices.getY(i),z*inset)
    }
    piece.geometry.computeVertexNormals()
  }
  slab(4.2,8.4,.96,wall)
  slab(8.2,4,.975,glass)
  slab(10.3,.53,1,ivory)
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
    const dx=u-x,dz=v-z,width=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx)
    block((x+u)*.49,(z+v)*.49,width*.98,1.15,yaw)
    const bays=Math.round(width/2.7)
    for(let j=0;j<bays;j++){
      const t=(j+.5)/bays
      box((x+t*dx)*.977,5.2,(z+t*dz)*.977,.27,10.4,.61,ivory,yaw)
      box((x+(t+.47/bays)*dx)*.967,2.18,(z+(t+.47/bays)*dz)*.967,1.9,3.05,.12,glass,yaw)
    }
    if(i===1||i===3){
      box((x+u)*.53,3.86,(z+v)*.53,11.12,.43,2.46,steel,yaw)
      box((x+u)*.53,4.15,(z+v)*.53,11.4,.16,2.64,ivory,yaw)
    }
  }
  box(0,10.63,0,37,.19,.49,steel,-.59)
  k.finish()
}

// Low wall sections, planting belts and the long parking strips on the west
// side. Only the mapped perimeter is reproduced, with openings at the gates.
export function edges(world,trees,stone){
  const inRoad=roadClearance()
  const k=world.kit(0,0,0,'校园边界'),{box,block}=k
  const rand=rng(1023)
  const openings=[[103,311,20],[502,-104,24],[90,-481,48],[-576,21,13],[-347,-114,14],[-478,313,16],
    [-144,-117,18],[405,107,23],[440,148,29],[419,321,17],[566,320,14],[259,316,8],[-156,318,9]]
  for(let j=1;j<perimeter.length;j++){
    const [x,z]=perimeter[j-1],[X,Z]=perimeter[j]
    const L=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x),c=Math.cos(a),s=Math.sin(a)
    const n=Math.ceil(L/6.2),step=L/n
    for(let i=0;i<n;i++){
      const u=x+c*step*(i+.5),v=z-s*step*(i+.5)
      if(openings.some(([h,t,d])=>Math.hypot(h-u,t-v)<d))continue
      if(u>44&&u<388&&Math.abs(v+494.2-u*.18)<8)continue
      if(v>300&&u>-375||u>365&&v>99||u>500&&v< -100&&v> -130)continue
      if(i%3!==1)trees.plant(u-2.25*s,v-2.25*c,8+rand()*9,i%5?0:2)
      if(world.blocked(u,v)||inRoad(u,v)||inRoad(u+step*c*.5,v-step*s*.5)||inRoad(u-step*c*.5,v+step*s*.5))continue
      box(u,.46,v,step+.04,.92,.39,'#aa8065',a)
      box(u,.98,v,step+.04,.135,.5,'#ddcfb5',a)
      box(u,1.38,v,step+.03,.71,.13,'#5c644e',a)
      box(u-step*c*.5,1,v+step*s*.5,.52,2.1,.54,'#c6ab8c',a)
      block(u,v,step,.34,a)
    }
  }
  // Along the west edge of the central sports complex and the canteens.
  const paint=['#d5d4cb','#667683','#a1533f','#efece4','#537581','#394652']
  // Each interval ends at the break between rows or at a driveway. The
  // long strip beside the canal beyond the footbridge is a belt of trees.
  for(const [lo,hi,z,occupied] of [[-289,-267,311.6,.81],[-287,-273,305.65,.51],
    [-225,-165,312.4,.72],[-224,-204,306.3,.76],[-193,-168,306.4,.31],
    [49,61.5,308,.3],[52,66,314.4,.34],[131,150,309.6,.78],[156,191,309.9,.84],
    [130,151,316,.72],[154,192.5,316.2,.8],[360.6,388.8,309.9,.47]]){
    const n=Math.round((hi-lo)/1.69),pitch=(hi-lo)/n
    box((lo+hi)/2,-.042,z,hi-lo+.12,.1,3.55,'#b5b3ac').userData.surface={role:'parking'}
    for(let i=0;i<=n;i++){
      const u=lo+i*pitch
      box(u,.023,z,.052,.012,3.48,'#ede7d7')
      if(i===n||rand()>occupied)continue
      const p=u+pitch/2,q=z
      const color=paint[Math.floor(rand()*paint.length)]
      box(p,.62,q,1.08,.8,2.58,color)
      box(p,1.18,q+.13,1,.6,1.6,'#33434e')
      box(p,1.52,q+.08,1.01,.12,1.24,color)
      block(p,q,1.08,2.59)
      for(const side of [-1,1]){
        box(p,.27,q+.81*side,1.15,.53,.46,'#333633')
        box(p,.75,q-1.3*side,.89,.17,.032,side===1?'#fcf5cf':'#9f4038')
      }
    }
  }
  for(let i=0;i<23;i++){
    const x=286.3+i*3.12
    trees.plant(x,308.3+.013*(x-286),7.3+rand()*2.2,i%4?0:3)
  }
  for(const [lo,hi] of [[-360,-145],[-133,95],[141,247],[269,400]]){
    for(let i=lo;i<hi;i+=5.5){
      if(Math.abs(i-259)<7)continue
      if(i<123||i>197&&i<248)trees.plant(i,i>197?313.4:318.1,9+rand()*4,i%4?0:3)
      if(i>0&&i<90||i< -146)trees.plant(i,291,7+rand()*7,2)
    }
  }
  // Gardens flanking the library axis and the alleys between teaching blocks.
  // The centre strip is planted. The four aisles meet the crosswalk in front of the beds.
  const pitch=5.42
  const frame={x:lawnX(-100),z:-100,angle:walkYaw}
  const {area}=groundTools(k)
  const aisle=[-81,-121].map(z=>[lawnX(z),z])
  const front=u=>libraryPoint(u,-60),back=u=>onLane(frame,u,-26)
  const half=walkNormalOffset-2.7
  area([plazaJoint(-half),plazaJoint(half),back(half),back(-half)],stone,-.004).userData.surface={
    role:'plaza',id:'library-axis-garden',landing:true,routes:[
      {role:'path',use:'plaza',width:7.8,points:[band(aisle,-14.3)[0],band(aisle,14.3)[0]]},
      ...[-1.5,-.5,.5,1.5].map(j=>({role:'path',width:pitch-2.6,points:band(aisle,j*pitch)}))
    ]
  }
  // The stair landing and all four aisles use one continuous stone field.
  const foot=u=>libraryPoint(u,stairProfile.stairFoot)
  area([foot(-35),foot(35),front(35),front(-23),[-16.6,-67],[-27,-67]],stone,-.004).userData.surface={role:'apron',landing:true}
  for(const u of [-12,-6.02,0,6.02,12])drainGrate(k,...front(u),libraryYaw)
  for(let j=-2;j<=2;j++){
    const point=(u,v)=>onLane(frame,j*pitch+u,v)
    const ring=roundPaving([point(-1.3,-15.5),point(1.3,-15.5),point(1.3,15.5),point(-1.3,15.5)],1.23)
    area(ring,'#71874c',-.004).userData.surface={role:'green',median:true}
    lowKerb(k,ring,-.012)
    for(let i=-2;i<=2;i++)trees.plant(...point(0,6.25*i),10.1+1.4*rand(),2,false,true)
  }
  for(const [x,z,w,d] of [[141,-143,15,59],[238,-143,24,58],[317,-138,24,40],[252,-7,17,55],
    [-208,-15,10,34]]){
    for(let j=0;j<w*d/29;j++){
      const u=x+(rand()-.5)*w,v=z+(rand()-.5)*d
      if(Math.abs(u-259)<14||Math.abs(v+62+.1*u)<13)continue
      trees.plant(u,v,5+rand()*8,j%4?0:2)
    }
  }
  // Shade along the spectator approaches, without crossing the track.
  for(const [x,z,dx,dz,n] of [[-129,186,0,5,7],[-91,205,0,4,9],[-63,278,5,1.39,20],[47,223,0,5,12],
    [130,127,0,5,34],[-25,116,5,0,31],[-116,117,6,0,15],[48,112,4,0,22],[71,127,5,0,10],
    [86,138,4,0,9],[22,298,4,0,23],[-116,197,4,0,5],[433,177,0,4,9],[561,229,0,4,19],
    [70,-204,5,.85,12],[138,-196,5,.78,13],[231,-181,5,.79,19],[300,-169,5,.82,11],
    [-105,38,4,-2.45,11],[-191,55,4,-.46,12],[210,32,4,-.4,9]]){
    for(let i=0;i<n;i++){
      const u=x+dx*i,v=z+dz*i
      if(Math.abs(u-52)<4||Math.abs(u-30)<7&&v<130||Math.abs(u)<6)continue
      trees.plant(u,v,8+rand()*6,i%6?0:2)
      if(i%3===1)trees.plant(u+1,v+1,2.47,0,true)
    }
  }
  k.finish()
}
