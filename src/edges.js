import {lawnX,walkYaw} from './promenade.js'
import {perimeter} from './plan.js'
import {rng} from './kit.js'

// The oblique footprint between the subsidiary sports halls and the courts.
// The plan gives its footprint only. Avoid attributing a specific use.
export function sportsAnnex(world){
  const k=world.kit(94,175,-.55,'体育馆配楼')
  const {box,block}=k
  const wall='#d3c3a8',steel='#9faaa7',glass='#486875',ivory='#efe8d6'
  block(0,0,39,19)
  for(const [y,w,h,d,m] of [[4.2,39,8.4,19,wall],[8.2,39.3,4,19.2,glass],[10.3,40.2,.53,20.4,ivory]]){
    box(0,y,0,w,h,d,m)
  }
  for(let s of [-1,1]){
    for(let i=-7;i<=7;i++){
      box(i*2.7,5.2,s*9.74,.28,10.4,.61,ivory)
      box(i*2.7,10.74,0,.156,.41,20.06,steel)
      if(i!==7)box(i*2.7+1.35,2.18,s*9.65,1.9,3.05,.12,glass)
    }
    for(let i=-3;i<=3;i++)box(s*19.62,5.2,i*3,.51,10.43,.25,ivory)
    box(0,3.86,s*10.7,11.12,.43,2.46,steel)
    box(0,4.15,s*10.7,11.4,.16,2.64,ivory)
    box(0,11.22,s*4,32,.78,1.36,'#809699')
    for(let i=-6;i<=6;i++)box(i*2.58,11.65,s*4,.13,.06,1.46,ivory)
  }
  k.finish()
}

// Low wall sections, planting belts and the long parking strips on the west
// side. Only the mapped perimeter is reproduced, with openings at the gates.
export function edges(world,trees,{roadLine,stone,pave,light,bench}){
  const k=world.kit(0,0,0,'校园边界'),{box,block}=k
  const rand=rng(1023)
  const openings=[[111,318,20],[514,-113,24],[90,-457,48],[-576,21,13],[-347,-114,14],[-478,313,16],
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
      if(world.blocked(u,v))continue
      box(u,.46,v,step+.04,.92,.39,'#aa8065',a)
      box(u,.98,v,step+.04,.135,.5,'#ddcfb5',a)
      box(u,1.38,v,step+.03,.71,.13,'#5c644e',a)
      box(u-step*c*.5,1,v+step*s*.5,.52,2.1,.54,'#c6ab8c',a)
      block(u,v,step,.34,a)
    }
  }
  // Along the west edge of the central sports complex and the canteens.
  const paint=['#d5d4cb','#667683','#a1533f','#efece4','#537581','#394652']
  for(const [x,z,n] of [[-321,307,22],[-242,311,44],[-92,312,47],[8,312,55],[193,312,42],[333,310,58],[212,322,26]]){
    box(x,-.04,z,n*1.65,.102,5.8,'#949597')
    for(let i=0;i<=n;i++){
      const u=x+(i-n/2)*1.65
      box(u,.025,z+.44,.046,.012,3.73,'#f0ede1')
      if(i===n||rand()<.56)continue
      const p=u+.81,q=z+.37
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
  for(const [lo,hi] of [[-360,-145],[-133,95],[141,247],[269,400]]){
    for(let i=lo;i<hi;i+=5.5){
      if(Math.abs(i-259)<7)continue
      trees.plant(i,318.1,9+rand()*4,i%4?0:3)
      if(i>0&&i<95||i< -146)trees.plant(i,298.3,7+rand()*7,2)
    }
  }
  // Gardens flanking the library axis and the alleys between teaching blocks.
  roadLine([[lawnX(-75),-75],[lawnX(-121),-121]],26,stone,-.012)
  for(let j=-4;j<=4;j++){
    const z=-100-1.28*Math.abs(j),len=34-2.5*Math.abs(j)
    const u=lawnX(z)+j*2.4,v=z+j*.46
    box(u,.11,v,1.83,.27,len,'#c3b99e',walkYaw)
    box(u,.27,v,1.52,.2,len-.3,'#668338',walkYaw)
    for(let i=0;i<len-1;i+=1.6){
      const a=i-(len-1)/2
      trees.plant(u-.191*a,v+.982*a,1.72,i%2?0:1,true)
    }
  }
  for(const [x,z,u,v] of [[55,-89,73,-99],[57,-184,72,-168],[136,-109,160,-135],[128,-161,150,-118],
    [128,-134,158,-164],[220,-144,251,-127],[303,-159,337,-120],[303,-119,335,-155],
    [162,-9,177,-43],[147,-48,184,-19],[242,-52,258,-39],[85,-27,101,-7],[-33,-116,-5,-90],[-16,-80,-42,-104]]){
    roadLine([[x,z],[u,v]],2.1,pave,-.013)
  }
  for(const [x,z,w,d] of [[141,-143,15,59],[238,-143,24,58],[317,-138,24,40],[163,-18,19,63],[252,-7,17,55],
    [75,-18,19,46],[-39,-100,20,30],[-217,-15,17,34]]){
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
    [-105,38,4,-2.45,11],[-191,55,4,-.46,12],[119,31,4,.24,14],[210,32,4,-.4,9]]){
    for(let i=0;i<n;i++){
      const u=x+dx*i,v=z+dz*i
      if(Math.abs(u-52)<4||Math.abs(u-30)<7&&v<130||Math.abs(u)<6)continue
      trees.plant(u,v,8+rand()*6,i%6?0:2)
      if(i%3===1)trees.plant(u+1,v+1,2.47,0,true)
    }
  }
  k.finish()
}
