import * as T from 'three'
import {canvasMap,rng} from '../kit.js'
import {pavingClearance} from '../ground.js'
import {gateRoad} from '../plan.js'
import {mall,mallZ} from '../library/site.js'
import {METRES} from '../scale.js'
import {monumentSite} from '../survey.js'
import {avenueFoliage} from './foliage.js'
import {avenueEdges,portraitLawn,lawnEdge,avenueBeds,grassHeight} from './index.js'
import {avenuePoint,avenueZ,pitch} from './layout.js'

const {sin,cos,PI}=Math
function gateZ(x){
  const i=gateRoad.findIndex(p=>p[0]>x)
  const [u,v]=gateRoad[i-1],[a,b]=gateRoad[i]
  return v+(x-u)*(b-v)/(a-u)
}
const sides=[-1,1]
const evergreen=[0x719d45,0x76923b,0x658937,0x598238,0x8aa345]
const ginkgo=[0x99b343,0xa6bb4d,0x88ae39,0x8cab40,0xadc041]
const bronze=[0x984244,0xaa4e43,0x873846,0x76403b]
const gold=[0xc89330,0xccaa43,0xbda649,0xb79e32]

// South gate to the library forecourt, looking towards decreasing X.
// Every planting stop follows a break in the stone kerb.
export function avenueGarden(k,trees,world){
  const rand=rng(93148),choose=arr=>arr[Math.floor(rand()*arr.length)]
  const {tree,shrub,hedge,palm,bedGrass,finish}=avenueFoliage(k)
  const {box,block,cylinder}=k
  const crossing=pavingClearance(k.group,new T.Group())
  // The gate's strip of lawn is a roadLine too. Only use its inner 2 units,
  // between the asphalt gutter and the patterned outer walk.
  function clear(x,z){
    if(world.blocked(x,z))return false
    if(x>417&&x<489&&Math.abs(Math.abs(z-gateZ(x))-5.72)<1.02)return true
    return !crossing(x,z)
  }
  function clearBox(x,z,w,d,yaw){
    const c=cos(yaw),s=sin(yaw)
    for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2]){
      if(!clear(x+u*c+v*s,z-u*s+v*c))return false
    }
    return true
  }
  function pit(x,z,w,yaw){
    box(x,.021,z,w,.084,w,'#b7b2a1',yaw)
    box(x,.066,z,w-.14,.019,w-.14,'#575333',yaw)
    for(let j=0;j<12;j++){
      const a=j*2.4,d=w*(.17+.22*rand())
      shrub(x+cos(a)*d,z+sin(a)*d,.066,w*.23,.24+rand()*.24,choose(evergreen),j%3?5:2)
    }
  }
  function plant(x,z,height,r,palette,slender=false,well=0,yaw=pitch){
    if(!clearBox(x,z,well||.53,well||.53,yaw))return
    if(well)pit(x,z,well,yaw)
    tree(x,z,well?.075:0,height,r,choose(palette),slender)
    block(x,z,.23,.23,yaw)
  }
  // Dressed stone base, coursed side panels, coping and a recessed soil bed.
  function bed(x,z,w,d,yaw,palette,pair=false){
    if(!clearBox(x,z,w,d,yaw))return
    const c=cos(yaw),s=sin(yaw),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
    box(x,.073,z,w-.11,.19,d-.11,'#938878',yaw)
    box(x,.284,z,w-.07,.26,d-.07,'#958c80',yaw)
    const n=Math.ceil(w/.93)
    for(let j=0;j<n;j++){
      const [u,v]=at(w*((j+.5)/n-.5),0)
      box(u,.289,v,w/n-.009,.235,d-.052,j%3?'#c7bbab':'#c0b5a7',yaw)
    }
    box(x,.429,z,w,.086,d,'#ddd4c5',yaw)
    box(x,.477,z,w-.2,.016,d-.2,'#504329',yaw)
    const length=w-.8,count=Math.ceil(length/.49)
    for(let i=0;i<=count;i++)for(const side of sides){
      const [u,v]=at(length*(i/count-.5),side*(d*.5-.39))
      shrub(u,v,.48,.415,.59+rand()*.12,choose(palette))
    }
    if(pair)for(const side of sides){
      const [u,v]=at(side*w*.27,0)
      tree(u,v,.49,7.8+rand()*1.6,2.18+rand()*.33,choose(evergreen),side<0)
    }
    block(x,z,w,d,yaw)
  }
  function cycad(x,offset,entry=false){
    const z=mallZ(x)+offset,w=.78
    if(!entry&&!clearBox(x,z,w,w,pitch))return
    const c=cos(pitch),s=sin(pitch)
    box(x,.06,z,.61,.14,.61,'#9b8c75',pitch)
    const pot=cylinder(x,.458,z,w/Math.SQRT2,.445,.686,'#d8cbb4',4)
    pot.rotation.y=pitch+PI/4
    box(x,.785,z,w,.047,w,'#a69980',pitch)
    box(x,.843,z,w+.024,.081,w+.024,'#e6dbc2',pitch)
    box(x,.889,z,w-.093,.021,w-.093,'#6a583b',pitch)
    for(const side of sides){
      const ring=new T.Mesh(new T.TorusGeometry(.112,.013,5,20),k.mat('#c1b094'))
      ring.position.set(x+side*.359*s,.474,z+side*.359*c)
      ring.rotation.set(.052*side,pitch,0,'YXZ');ring.scale.y=METRES
      k.group.add(ring)
    }
    palm(x,z,.897,entry?1.18:.79+rand()*.28,entry?1.35:.91+rand()*.19)
    block(x,z,w,w,pitch)
  }
  // Setbacks measured from the outer edge of the variable-width walk.
  // The last stretch turns onto the narrower path beside the portrait lawn.
  function border(from,to,setback,palette,tile=2,h=.7,depth=1.14){
    const grass=tile===5,n=Math.ceil((to-from)/(grass?.36:.294)),random=rng(Math.round(from*113))
    for(let j=0;j<=n;j++){
      const x=from+(to-from)*j/n,i=mall.findIndex(p=>p[0]>x)
      const [u,v,w]=mall[i-1],[a,b,d]=mall[i],slope=(v-b)/(a-u),yaw=Math.atan(slope)
      const width=w+(d-w)*(x-u)/(a-u)
      const edge=x<60?-65.95-(x-32.74)*.113:mallZ(x)-(width*.5+2.7)/cos(yaw)
      const z=edge-(setback+depth*.5)/cos(yaw)
      if(!clearBox(x,z,1.04,depth+.05,yaw))continue
      const phase=j*2.4+random(),color=palette[Math.floor(random()*palette.length)]
      const height=h*(grass?.73+random()*.62:1+.027*sin(x*2.27)+random()*.039)
      const flowers=tile===3&&(sin(x*2.1)+.62*cos(x*4.27)+random()>.6||x>265&&x<268)
      hedge(x,z,yaw,depth,height,color,grass||flowers?tile:2,phase)
    }
  }
  function row(from,to,offset,count,slender=false,palette=slender?ginkgo:evergreen,well=0){
    for(let i=0;i<count;i++){
      const x=from+(to-from)*i/(count-1),z=mallZ(x)+offset+(well?0:(rand()-.5)*.34)
      const h=(slender?10.3:11.2)+rand()*3.1,r=(slender?2.34:3.04)+rand()*.68
      plant(x,z,h,r,palette,slender,well)
    }
  }
  // The two gate arch walks turn around at X=485.78 and 487.07. End the
  // coping before both turns, with a second gap to the rail exhibits at 447.
  const plum=[0x60363b,0x693741,0x583341,0x733f43],gateRand=rng(49124)
  const groundCover=[0x75833c,0x8a893f,0x77703c,0x96914c]
  for(const side of sides){
    for(const x of [483.27,478.58])bed(x,gateZ(x)+side*5.72,3.82,1.64,.071,plum,true)
    for(const x of [418.6,423.13,427.66,432.19,436.72,441.25,445.78,450.31,454.84,459.37,463.9,468.43,472.96]){
      if(side<0&&Math.abs(x-447)<2.6)continue
      const z=gateZ(x)+side*5.72,left=side>0
      if(!clearBox(x,z,1.47,1.47,.071))continue
      // The near row has separate, rounded crowns. In the side views the
      // paving runs right up to each low mound around a whitewashed trunk.
      const height=(left?6.02:6.69)+gateRand()*1.51
      tree(x,z,.015,height,(left?1.63:1.91)+gateRand()*.38,choose(evergreen))
      block(x,z,.23,.23,.071)
      cylinder(x,.004,z,.67,.73,.026,'#685c3e',12)
      for(let j=0;j<11;j++){
        const a=j*2.4,r=.51*Math.sqrt(j/11),h=(left?.29:.48)*(1.13-r*.73)
        shrub(x+cos(a)*r,z+sin(a)*r,.019,.34,h+gateRand()*.09,choose(left?groundCover:evergreen),j%3?2:5)
      }
    }
    // The second row stands beyond the entire slab walk. Keep the paths
    // to the exhibits and the paved returns at the ends free of planting.
    for(let i=0;i<19;i++){
      const x=408.8+i*4.16+(gateRand()-.5)*.81
      if(side<0&&(x<414||Math.abs(x-447)<3.9))continue
      // On the rail side follow the far edge of the diagonal exhibit walk.
      const z=side<0?-111.17-(x-414)*.047:gateZ(x)+11.65+gateRand()*.31
      if(!clearBox(x,z,.91,.91,.071))continue
      const narrow=side>0&&i%3!==1
      plant(x,z,9.4+gateRand()*3.8,narrow?2.03:2.72,narrow?ginkgo:evergreen,narrow)
      for(let j=-2;j<=2;j++){
        const u=x+j*.68,v=z-j*.048
        if(!clearBox(u,v,.96,.96,.071)||side<0&&Math.abs(u-447)<3.1)continue
        shrub(u,v,0,.56,.52+gateRand()*.32,choose(x<420||x>479?plum:evergreen))
      }
    }
  }
  // Frame the museum with taller trees behind the sidings and off their east
  // end. Keep the approach to the exhibits and the three rail beds open.
  function grove(x,z,slender=false){
    plant(x,z,10.7+rand()*4.4,2.89+rand()*.94,slender?ginkgo:evergreen,slender)
    for(let j=0;j<6;j++){
      const a=j*2.4,r=1.1+rand()*.49,u=x+cos(a)*r,v=z+sin(a)*r
      if(clear(u,v))shrub(u,v,0,.76,.55+rand()*.79,choose(j%4?evergreen:bronze),j===2?3:2)
    }
  }
  for(let i=0;i<8;i++){
    const x=447+i*4.34
    grove(x,-130.13-rand()*1.41,i%3===0)
    trees.plant(x+1.81,-136.5-rand()*2,13+rand()*2.4,i%2?0:3)
  }
  for(const side of sides){
    for(let i=0;i<6;i++){
      const x=side<0?486.3+i%2*5.46:483.04+i%2*6.2
      const z=gateZ(x)+side*(14.78+Math.floor(i/2)*4.9+i%2*1.4)
      grove(x,z,i%2===0)
    }
  }
  // The teaching block and worn earth path interrupt the left-hand belt.
  for(const [x,z] of [[401,-80.1],[406.3,-78.3],[411.5,-76.9],[449.3,-77.4],[454.4,-76.95],[458,-73.4]]){
    grove(x,z,x<410||x>454)
  }

  // Monument and Teaching 7. The south parking aisles and both bypasses of
  // the monument stay open. The pots sit back from the edge of the walk.
  // The two pots face each other across the stone ribbon where the
  // route leaves the asphalt, ahead of the four Teaching 7 beds.
  cycad(374.73,-5.92,true)
  cycad(374.96,-1.57,true)
  for(const x of [339.1,336.85,334.6])cycad(x,-8.98)
  const outerRow=rng(96123)
  for(const x of [365.3,369.6,373.52,376.65]){
    const z=mallZ(x)-9.96
    if(world.blocked(x,z))continue
    tree(x,z,0,10.5+outerRow()*2.8,2.99+outerRow()*.81,evergreen[Math.floor(outerRow()*5)])
    block(x,z,.23,.23,pitch)
  }
  border(363.82,374.4,.41,evergreen,3,.71,1.31)
  // Four short beds across the entrance of Teaching 7, perpendicular to the
  // stone band. Their long shadows make the row legible above the wall.
  for(const x of [350.91,354.18,357.55,360.83])bed(x,-105.69-(x-350.91)*.104,3.41,1.72,pitch+PI/2,evergreen)
  for(let i=0;i<7;i++){
    const x=342+i*1.18,z=mallZ(x)-9.36
    if(!clearBox(x,z,.88,.88,pitch))continue
    for(let j=-1;j<=1;j++)shrub(x+j*.35,z+rand()*.24,0,.87,1.11+rand()*.48,choose(i>2?bronze:evergreen))
  }
  row(316.2,331.3,12.22,4,false,gold)
  row(318,332,16.7,4)
  const azalea=[0x889741,0x799139,0x899d43,0x768834,0x889336]
  const shadeGreen=[0x536f37,0x617b38,0x657e3c,0x506d31]
  const undergrowth=[0x92ab48,0x96b541,0x7fa03c,0x88aa37]
  row(285.6,330.4,-11.85,12)
  row(283.9,329.4,-15.46,11,true,shadeGreen)
  border(298.1,330.47,.12,azalea,3,.68,1.45)
  border(285.05,296.8,.13,azalea,3,.71,1.39)
  border(285.1,296.75,1.45,shadeGreen,3,.68,1.02)
  border(309.8,317.45,1.48,azalea,2,.69,1.24)
  border(322.7,330.38,1.49,azalea,3,.66,1.2)
  // Teaching 1, frames 124–133. The two runs start at opposite ends of
  // the pebble arcs. Yellow flowers alternate with low, spreading shrubs.
  const courtRand=rng(174127)
  const olive=[0x716832,0x665532,0x756340,0x665e36]
  for(const [j,[x,z]] of [[278.45,-87.18],[279.92,-85.87],[281.52,-85.17],[283.31,-84.94],
    [286.39,-91.46],[288.04,-91.17],[289.61,-90.35],[290.6,-89.13]].entries()){
    const yellow=j<4?j%2===1:j%2===0
    box(x,.002,z,1.04,.036,.98,'#837969',pitch)
    box(x,.021,z,.86,.008,.8,'#55462f',pitch)
    for(const s of sides){
      const h=(yellow?.46:.33)+rand()*.07,color=choose(yellow?evergreen:olive)
      for(const t of sides){
        const u=.205*s,v=.17*t
        shrub(x+u*cos(pitch)+v*sin(pitch),z-u*sin(pitch)+v*cos(pitch),.025,
          yellow?.297:.379,h+courtRand()*.055,color,yellow?4:2)
      }
    }
    shrub(x,z,.025,.33,yellow?.62:.418,yellow?0x859939:0x70653d,yellow?4:2)
    block(x,z,1,.94,pitch)
  }
  row(277.3,285.4,12.67,3,true,ginkgo,1.09)
  row(294.3,307,14.74,4)

  // Across the display area and two service crossings, the trees stand in
  // deeper rows with an irregular herb layer beneath the whitewashed trunks.
  row(252.3,269.9,-13.24,5)
  row(254.6,270.7,-16.04,5,true,shadeGreen)
  row(210,242.5,-13.22,9,false,shadeGreen)
  row(207,241.2,-15.85,9,true,evergreen)
  row(233,258.2,12.77,7)
  row(234.9,256,16.3,6)
  border(259.73,270.86,.1,azalea,3,.73,1.37)
  border(264.16,270.8,1.38,azalea,3,.7,1.42)
  border(251.26,259.4,.11,undergrowth,5,.59,1.02)
  border(251.26,259.65,1.05,undergrowth,5,.81,1.27)
  for(const x of [256.25,258.69,262.4])plant(x,mallZ(x)-11.56,3.62,1.11,bronze,true)
  border(222.97,242.83,.1,azalea,3,.63,1.34)
  border(207.34,221.72,.11,shadeGreen,3,.57,1.18)
  border(207.48,221.63,1.21,shadeGreen,5,.51,1.1)
  border(222.99,228.43,1.31,azalea,3,.64,1.24)
  for(const [x,z] of [[208.3,11],[211.5,11.9],[224.5,11.8],[226.45,11.94],[230.65,11.41]]){
    for(let j=0;j<6;j++){
      const u=x+.47*cos(j*2.4),v=mallZ(u)-z+.43*sin(j*2.4)
      if(clearBox(u,v,1.17,1.17,pitch))shrub(u,v,0,.63,.81+.25*sin(j),evergreen[j%5])
    }
  }
  // Teaching 2. A regular ginkgo grid to either side of the entrance, and
  // feather palms behind the path. Keep the statue and stair axis clear.
  row(171,184.2,13.33,5,true,ginkgo,1.24)
  row(212.6,225.8,12.83,4,true,ginkgo,1.24)
  // Drooping fronds at 165 s sit immediately beyond the gap in the hedge.
  // The shorter cycads mark the two ends, clear of the passing lane.
  for(const [x,d,h,r] of [[220.96,10.95,3.31,1.92],[217.32,11.2,4.78,2.12],
    [213.69,11.04,4.18,1.93],[209.98,11.14,4.59,2.09],[207.48,10.65,1.09,1.18],
    [187.4,12.6,4.83,2.15],[183.55,12.4,4.48,2.04],[179.6,12.92,4.97,2.2],
    [175.34,12.1,4.2,2.05],[171.92,10.82,1.16,1.35],[170.38,11.83,1.29,1.24],
    [134.08,10.67,1.03,1.13],[131.98,10.39,.96,1.18]]){
    const z=mallZ(x)-d
    if(!clearBox(x,z,.62,.62,pitch))continue
    palm(x,z,0,h,r)
    block(x,z,.26,.26,pitch)
  }
  // The tree rows flank the Sun Yat-sen statue.
  // Keep two through lanes between tree rows, and stop the last row short
  // of the brick walk. The square stone lip is almost flush (frames 172–184).
  function courtTree(cx,cz,u,v){
    const a=.11,c=cos(a),s=sin(a),x=cx+u*c+v*s,z=cz-u*s+v*c
    if(!clearBox(x,z,.9,.9,a))return
    box(x,-.002,z,.9,.034,.9,'#bdb8a7',a)
    box(x,.015,z,.794,.009,.794,'#5b542f',a)
    for(let i=0;i<9;i++){
      const p=.253*(i%3-1),q=.253*(Math.floor(i/3)-1)
      shrub(x+p*c+q*s,z-p*s+q*c,.019,.192,.135+courtRand()*.114,
        evergreen[Math.floor(courtRand()*evergreen.length)],i%3?5:2)
    }
    tree(x,z,.02,7.45+courtRand()*2.38,1.32+courtRand()*.46,
      ginkgo[Math.floor(courtRand()*ginkgo.length)],true)
    block(x,z,.19,.19,a)
  }
  for(const u of [-5,-3,-1,1])for(const v of [-6,-.36,3.44])courtTree(194,-78,u*16/12,v)
  for(const u of [0,3,6,9,12,15]){
    courtTree(206,-78.8,u,-5.84)
    if(u<=6)for(const v of [-.66,3.38])courtTree(206,-78.8,u,v)
  }
  // In the reverse views (180 and 127) the red and green hedges stand
  // end-on at Teaching 5 and 6. The two entrance lanes straddle the centre
  // planter. Leave the bicycle rack in front of Teaching 6 unobstructed.
  for(const [cx,cz,length,palette] of [[199,-90,3.16,bronze],[278,-101.19,2.52,evergreen]]){
    for(const side of [-1,0,1]){
      const x=cx+side*3.31,z=cz-side*.34,w=side?1.45:.96,a=.082,c=cos(a),s=sin(a)
      if(!clearBox(x,z,w,length,a))continue
      box(x,.197,z,w-.06,.434,length-.06,'#8d8070',a)
      const panels=Math.ceil(length/.9)
      for(let i=0;i<panels;i++){
        const d=length*((i+.5)/panels-.5)
        box(x+s*d,.219,z+c*d,w-.037,.337,length/panels-.013,'#c4b39d',a)
      }
      box(x,.421,z,w,.079,length,'#ddd0bd',a)
      box(x,.46,z,w-.15,.016,length-.15,'#52452e',a)
      const n=cx===199&&side?7:6
      for(let i=0;i<n;i++){
        const d=(length-.75)*(i/(n-1)-.5),h=.715+rand()*.091,color=choose(palette)
        for(const sign of sides){
          const u=sign*(w/2-.375)
          shrub(x+s*d+c*u,z+c*d-s*u,.466,.409,h,color)
        }
      }
      block(x,z,w,length,a)
    }
  }
  // Open grass under the darker canopy, a cut through at the blue sign.
  border(169.28,190.1,.15,shadeGreen,5,.23,1.04)
  border(169.58,175.4,1.12,undergrowth,5,.4,.92)
  border(145.1,164.39,.12,shadeGreen,5,.39,1.04)
  border(145.45,163.96,1.05,shadeGreen,5,.25,1.27)
  row(146.7,164.38,-10.48,6,false,shadeGreen)
  row(148.1,164.2,-14.95,5,true,evergreen)
  row(170.5,190.36,-15.45,6,false,shadeGreen)
  row(174.6,190.05,-10.84,5,true,shadeGreen)
  row(146.1,162.8,14.17,5)
  row(147.67,162.8,16.02,4,true)
  // Last shaded stretch by the museum. Stop before the car park mouth and
  // the two intersecting paths leading to the flagstaff and library stairs.
  row(119.7,143.4,-11.55,6,false,shadeGreen)
  row(71.9,96.66,-11.49,7,false,shadeGreen)
  border(113.92,133.44,1.54,shadeGreen,2,.62,1.15)
  border(102.97,103.85,1.65,azalea,2,.65,1.12)
  border(108.22,108.94,1.65,azalea,2,.65,1.12)
  plant(103.38,mallZ(103.38)-9.59,4.8,1.59,bronze,true)
  border(84.43,91.8,1.65,shadeGreen,2,.55,1.02)
  border(92.1,96.78,1.45,olive,2,.67,1.16)
  border(69.95,81.33,1.33,azalea,2,.53,1.02)
  border(70.23,80.97,.92,shadeGreen,5,.31,.65)
  row(42.74,67.4,-10.99,7)
  row(43.2,66.1,-15.24,7,true,evergreen)
  row(44.66,67.4,-18.61,6,false,shadeGreen)
  const purple=[0x9d526d,0x854460,0x984f69,0xa85975]
  border(34.89,36.49,.17,purple,2,.79,1.39)
  border(41.99,44.1,.17,purple,2,.79,1.36)
  border(46.56,52.88,.14,purple,2,.81,1.62)
  border(44.53,46.39,.2,undergrowth,5,.3,1.12)
  border(34.16,34.72,.12,undergrowth,5,.32,1.19)
  border(53.55,56.52,.21,shadeGreen,5,.23,1.05)
  border(63.99,68.92,1.47,shadeGreen,2,.51,1.04)
  // The silver arch and the low blue relief occupy the two ends of the
  // same raised lawn. Leave a cross-path on the Teaching 3 side of the arch.
  const masonry=canvasMap(256,256,c=>{
    const random=rng(6636)
    c.fillStyle='#66645d';c.fillRect(0,0,256,256)
    for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){
      const v=Math.floor(155+random()*25)
      c.fillStyle=`rgb(${v+3},${v+2},${v-4})`;c.fillRect(x+1,y+1,31,31)
    }
    for(let i=0;i<8400;i++){
      c.fillStyle=i%2?'#eff1f22b':'#433c342c';c.fillRect(random()*256,random()*256,1,2)
    }
  })
  masonry.wrapS=masonry.wrapT=T.RepeatWrapping
  const facing=new T.MeshStandardMaterial({map:masonry,roughness:.86})
  for(let i=1;i<lawnEdge.length;i++){
    const [a,b,h]=lawnEdge[i-1],[u,v,top]=lawnEdge[i]
    const w=Math.hypot(u-a,v-b),angle=Math.atan2(b-v,u-a)
    // Shear only the top of the wall. The coping follows the slope on both faces.
    for(const cap of [false,true]){
      const part=box((a+u)/2,0,(b+v)/2,cap?w-.002:w,1,cap?.218:.166,
        cap?(i%3?'#c4c3bc':'#bcbcb7'):facing,angle)
      const g=part.geometry=part.geometry.clone(),p=g.attributes.position
      for(let j=0;j<p.count;j++){
        const end=p.getX(j)>0,y=end?top:h
        p.setY(j,cap?y+(p.getY(j)>0?.036:-.021):p.getY(j)>0?y-.02:-.018)
        if(!cap)g.attributes.uv.setXY(j,(end?u:a)*METRES/1.12,p.getY(j)/1.12)
      }
      g.computeVertexNormals()
    }
  }
  for(const [i,[a,b]] of portraitLawn.entries()){
    const [u,v]=portraitLawn[(i+1)%portraitLawn.length]
    const x=(a+u)/2,z=(b+v)/2,w=Math.hypot(u-a,v-b),angle=Math.atan2(b-v,u-a)
    block(x,z,w,.13,angle)
    if(i===0)continue
    const h=.16
    const n=Math.ceil(w/1.01)
    for(let j=0;j<n;j++){
      const t=(j+.5)/n
      box(a+t*(u-a),h/2-.018,b+t*(v-b),w/n-.006,h,.179,j%3?'#96938a':'#a29f96',angle)
      box(a+t*(u-a),h,b+t*(v-b),w/n-.009,.057,.222,'#c4c3bc',angle)
    }
  }
  for(let j=0;j<28;j++){
    const a=j*PI/14
    shrub(61.97+.42*cos(a),-62.28+.88*sin(a),0,.158,.13+rand()*.1,choose(bronze),3)
  }
  for(const x of [44.95,48.66,54.38,57.11])for(const d of [-1.61,1.6]){
    if(x<49&&d<0)continue
    const z=-60.86-(x-47.85)*.104+d
    tree(x,z,0,9.7+rand()*1.9,(d<0?2.08:2.72)+rand()*.42,choose(evergreen));block(x,z,.22,.22)
  }
  // The grassy islands are set well back from the screen of whitewashed
  // trunks at the road edge. The wider paved cross-paths separate the rows.
  for(const [from,to,near,far] of avenueBeds){
    const columns=Math.max(1,Math.round((to-from)/(from>300?4.3:from<166?2.93:3.23)))
    for(let i=0;i<columns;i++)for(const side of [0,1]){
      const station=from+(to-from)*(i+.5)/columns+(courtRand()-.5)*.12
      const innerGrove=station<166&&station>143
      const d=side?near+1.16:far-(station>300?.92:1.16)
      const [x,center]=station>300?[station,mallZ(station)+d]:avenuePoint(station,d)
      const z=center+(courtRand()-.5)*.14
      if(side&&x>300||world.blocked(x,z))continue
      tree(x,z,from<300?grassHeight:0,9.95+courtRand()*2.5,(innerGrove?2.55:2.67)+courtRand()*.65,choose(x>300?ginkgo:evergreen),x>300)
      block(x,z,.23,.23,pitch)
      if(from===117.32&&i===0&&side){
        for(let j=0;j<3;j++){
          const a=j*2*PI/3
          const stake=cylinder(x+.49*cos(a),1.16,z+.49*sin(a),.048,.058,2.74,'#776451',7)
          stake.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-.9*cos(a),2.25,-.9*sin(a)).normalize())
        }
      }
    }
    if(from<140){
      // Leaf litter gives way to dense strappy grass across the museum walk.
      const x=(from+to)/2,d=(near+far)/2
      bedGrass(...avenuePoint(x,d),grassHeight,(to-from)/cos(pitch)-.19,far-near-.26,pitch,from<98?.82:.09)
    }
  }
  for(const x of [172.35,175.82,179.36,182.89])courtTree(x,avenueZ(x),0,-4.84)
  // Match the second line of trunks on the building side of the narrow walk.
  for(const x of [70.2,73.45,76.65,83.4,86.69,92.82,96,102.27,109.85,113,119.24,122.5,125.83,132.21,146.12,149.46,152.8,156.14,159.48,162.82]){
    const [u,v]=avenuePoint(x,x>91&&x<97?-4.61:-5.34)
    if(world.blocked(u,v))continue
    tree(u,v,grassHeight,10.74,2.94,choose(shadeGreen))
    block(u,v,.23,.23,pitch)
  }
  // The outer row resumes beyond the stair landings, across the side road.
  for(const [x,d] of [[88.9,13.7],[95.42,13.84],[121.8,13.73],[129.62,13.52],
    [145.68,12.53],[149.18,12.53],[155.72,12.53],[161.02,12.53],[164.25,12.53],
    [170.22,12.45],[173.58,12.45],[176.94,12.45],[180.3,12.45],[183.66,12.45]]){
    const z=avenueZ(x,d)
    if(world.blocked(x,z))continue
    tree(x,z,grassHeight,x<140?7.2:10.9,x<140?1.54:2.53,choose(x<140?ginkgo:evergreen),x<140)
    block(x,z,.23,.23,pitch)
  }
  // Short planted return facing the striped library plaza. A low ledge
  // frames the red leaves while keeping the stair approach clear.
  const returnYaw=-.195
  // Estimate the return from the paving seam and keep the back corner
  // clear of the diagonal from the portrait walk into the open square.
  {
    const x=22.83,z=-58.32,w=3.24,d=5.91
    box(x,.14,z,w,.33,d,'#b29d84',returnYaw)
    box(x,.315,z,w+.07,.064,d+.07,'#d2c7ac',returnYaw)
    box(x,.345,z,w-.21,.04,d-.21,'#5f573a',returnYaw)
    block(x,z,w,d,returnYaw)
    for(let i=0;i<Math.round(d/.46);i++){
      const v=i*.46-d/2+.25
      for(const u of [-1,0,1])shrub(x+u*cos(returnYaw)+v*sin(returnYaw),z-u*sin(returnYaw)+v*cos(returnYaw),.35,.62,.68+rand()*.23,choose(i%4?olive:evergreen))
    }
  }
  for(const z of [-60.46,-58.31,-56.16])tree(22.83-(z+58.32)*.19,z,.35,9.7+rand()*1.4,2.82,choose(evergreen))
  // Larger crowns behind the purple border, leaving the transverse paths
  // clear between the raised lawn and Teaching 3.
  for(const [x,d] of [[34.64,5.48],[42.18,6.05],[45.67,5.93],[51.74,6.12],[54.66,6.09],[58.57,6.1]]){
    const z=mallZ(x)-d
    if(world.blocked(x,z))continue
    tree(x,z,0,10.7+rand()*1.56,2.78+rand()*.6,choose(evergreen))
    block(x,z,.23,.23,pitch)
  }
  // The southern edge of the forecourt is screened by deciduous trees.
  for(const d of [10.06,13.43])for(let i=0;i<10;i++){
    const x=332+i*4.26,z=mallZ(x)+d
    if(!clearBox(x,z,.6,.6,pitch))continue
    tree(x,z,0,11.8+rand()*2.31,3.52+rand()*.83,choose(i%3===1?gold:evergreen))
    block(x,z,.25,.25,pitch)
    for(let j=-2;j<=2;j++)shrub(x+j*.72,z-.12*j,0,.69,.51+rand()*.19,choose(evergreen))
  }
  // The crowns along the wall also overhang the car park. Keep the four
  // entrances between the short runs of planting clear of trunks.
  for(const x of [347,356.2,365.95,375.56])for(let j=0;j<4;j++){
    const u=x+.21+j*.43,z=-83.4-(u-346)*.075+2.82*j
    if(!clearBox(u,z,.6,.6,pitch))continue
    tree(u,z,0,11.14+rand()*2.94,3.86+rand()*.98,choose(j===0?gold:evergreen))
    block(u,z,.24,.24,pitch)
  }
  for(const x of [337.52,342.17,348.42,355.41,359.78,363.09,367.21,371.08]){
    const z=-87.37-(x-340)*.092
    if(world.blocked(x,z))continue
    tree(x,z,0,10.74+rand()*2.6,3.71+rand()*.6,choose(x>360?gold:evergreen))
    block(x,z,.24,.24,pitch)
    for(let i=-3;i<=3;i++)if(Math.abs(x+.49*i-352)>2.05)shrub(x+.49*i,z-i*.045,0,.56,.53+rand()*.27,choose(evergreen))
  }
  // Both beds follow the scaled wall. The dark-leaved row faces the gate.
  for(const v of [.21,-2.08])for(let j=0;j<48;j++){
    const u=(j-23.5)*.44
    const [x,z]=monumentSite.point(380+(v+.063*sin(j*2.4))/METRES,-100-u/METRES)
    shrub(x,z,.32,.226,.37+rand()*.18,choose(v>0?bronze:evergreen),j%4===0?4:v>0?3:2)
  }
  avenueEdges(k)
  finish()
}
