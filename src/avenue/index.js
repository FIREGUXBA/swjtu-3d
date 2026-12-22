import {gateRoad,mainRoad,mapRoutes} from '../plan.js'
import {gateSite} from '../survey.js'
import {METRES,grade} from '../scale.js'
import {mall,mallZ} from '../library/site.js'
import {libraryPoint} from '../library/placement.js'
import {plazaJoint,walkNormalOffset} from '../promenade.js'
import {band,pavingCoverage,roundPaving,soften} from '../ground.js'
import {canvasMap,tileMap,rng,indexedGeometry,planGeometry} from '../kit.js'
import {avenueTiles,warningTile} from './tiles.js'
import {avenuePoint,avenueZ,gatePoint,gateBeds,railZ,bedLeft,brickLeft,brickRight,walkLeft,pitch} from './layout.js'
import * as T from 'three'

// Digitised return of the lawn at the library. The notch is the recessed
// blue sculpture base. Use the same corners for the cut, kerb and collision.
export const portraitLawn=[[33.02,-63.4],[62.64,-66.77],[62.55,avenueZ(62.55,brickLeft)],[34.12,avenueZ(34.12,brickLeft)],
  [33.67,-58.66],[40.48,-59.37],[40.34,-60.66],[33.51,-59.95]]

// The kerb rises and falls towards the arch (00:36–01:25). Both the
// sloping turf and the stone coping follow the same section in metres.
const crests=[[33.02,.205],[36,.205],[41,.59],[46,.27],[50.5,.72],[54,.34],
  [56.6,.61],[58.5,.31],[60.3,.7],[61.9,.21],[62.64,.19]]
export const lawnEdge=crests.flatMap(([a,h],i)=>{
  const [b,k]=crests[i+1]??[a,h],n=Math.ceil((b-a)/.43)
  return Array.from({length:n||1},(_,j)=>{
    const t=j/(n||1),x=a+t*(b-a)
    const [[u,v],[s,r]]=portraitLawn
    return [x,v+(r-v)*(x-u)/(s-u),h+(k-h)*t*t*(3-2*t)]
  })
})

// The intervals between beds are the through paths to the teaching entrances.
const courtBeds=[[68.16,72.04],[74.42,77.95],[81.9,89.12],[91.3,98.3],[100.43,104.6],
  [108.1,114.68],[117.32,127.86],[130.14,134.3],[143.9,151.88],[153.46,164.32],
  [169.15,176.64],[178.85,185.12]]
const brickStart=29.8,brickEnd=294.4,kerb=brickRight+.3,bay=kerb+1.28
const bikeBays=[[91.57,98.06],[100.68,104.36],[117.63,127.55],[130.45,134.04]]
export const grassHeight=.065
// Break the verge at the drive, both stair flights, and the side doors.
const verges=[
  [84.62,93.26,kerb,14.82],[104.12,112.27,kerb,13.66],
  [117.62,124.14,bay,14.8],[126.04,133.12,kerb,14.78],
  [144.12,150.12,kerb,14.55],[153.84,165.14,kerb,14.55],
  [168.98,184.32,kerb,14.32],
  [68.16,77.95,-6.08,walkLeft],[81.9,89.12,-6.08,walkLeft],
  [91.3,97.71,-6.08,walkLeft],[100.43,104.6,-6.08,walkLeft],
  [108.1,114.68,-6.08,walkLeft],[117.32,127.86,-6.08,walkLeft],
  [130.14,134.3,-6.08,walkLeft],[145.22,164.14,-6.08,walkLeft],
  // The building-side walk passes in front of the projecting stair tower.
  [69.52,97.7,-11.55,-8.33],[102.53,104.6,-11.55,-8.33],[108.1,119.25,-11.55,-8.33],
  [122.3,139.4,-10.08,-8.33],[145.3,155.7,-10.08,-8.33],
  [161.5,191.9,-16.16,-8.33],[205.25,245.95,-16.16,-8.33],
  [251.6,272.45,-16.16,-8.33],[284.1,313.6,-16.16,-8.33],
  [318.05,338.6,-15.12,-8.33],[341.6,349.25,-13.05,-8.33],[363.5,376.7,-13.05,-8.33]
]
export const avenueBeds=[
  ...courtBeds.map(([a,b])=>[a,b,bedLeft,brickLeft]),
  [225.72,240.8,bedLeft,brickLeft],[252.6,263.52,bedLeft,brickLeft],
  [266.9,273.6,-6.08,-1.75],[285.65,300.3,-6.08,-1.75],
  [302.7,310.7,-6.08,-1.75],[313.6,324.32,-6.08,-1.75],[326.8,329.9,-6.08,-1.75]
]

function mallLine(a,b){
  return [[a,avenueZ(a)],[b,avenueZ(b)]]
}

// A single notched bed wraps the bicycle lay-by. Both the grass cut and
// the stonework use this perimeter, including the inside return.
function plantingOutline(a,b,near,far){
  const ring=band(mallLine(a,b),near,far)
  if(b===93.26)ring.splice(2,1,avenuePoint(b,bay),avenuePoint(98.9,bay),avenuePoint(98.9,far))
  if(near< -8)return roundPaving([avenuePoint(a,near),avenuePoint(b,near),avenuePoint(b,far),avenuePoint(a,far)],far-near>4?1.12:.52)
  return roundPaving(ring,a>266?1.35:near===bedLeft?.83:.51)
}

// Sweep the dressed kerb section round the corners. The bevel and the
// small recessed joints are in the stone itself, above the flush paving.
export function lowKerb(k,ring,back=.048,open=false){
  const loop=open?ring:[ring.at(-1),...ring,ring[0],ring[1]]
  const pos=[],colors=[],indices=[]
  const profile=[[-.052,-.012],[-.052,.082],[-.045,.094],[.045,.094],[.052,.082],[.052,back]]
  const lines=profile.map(([d])=>open?band(loop,d):band(loop,d).slice(1,-1))
  const tone=new T.Color(0xb7ad9b)
  const segments=lines[0].length-1
  for(let i=0;i<segments;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],length=Math.hypot(a[0]-b[0],a[1]-b[1])
    const count=Math.ceil(length/.66)
    function station(t,seam){
      const drop=open?Math.min(1,i===0?t*length:1,i===segments-1?(1-t)*length:1):1
      for(let j=0;j<profile.length;j++){
        const [x,z]=lines[j][i],[u,v]=lines[j][i+1],h=profile[j][1]
        const shade=(seam?.48:1)*(j===0?.54:j===5?.7:1)
        colors.push(tone.r*shade,tone.g*shade,tone.b*shade)
        const n=pos.length/3,m=n-profile.length
        pos.push(x+(u-x)*t,(h>0?h*drop:h)-(seam?.005:0),z+(v-z)*t)
        if(m>=0&&j)indices.push(m-1,m,n,n,m-1+profile.length,m-1)
      }
    }
    if(!i)station(0,false)
    for(let j=1;j<count;j++){
      station(j/count-.004/length,false);station(j/count,true);station(j/count+.004/length,false)
    }
    station(1,false)
  }
  const geometry=indexedGeometry({position:pos,color:colors},indices)
  geometry.computeVertexNormals()
  k.mesh(geometry,'#b7ad9b')
}

export function drainGrate(k,x,z,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  k.box(x,.003,z,.47,.019,.267,'#a0937f',yaw)
  k.box(x,.011,z,.44,.012,.243,'#4e493e',yaw)
  for(let i=-5;i<=5;i++)k.box(x+i*.04*c,.017,z-i*.04*s,.029,.011,.245,i%3?'#b5a892':'#afa18e',yaw)
  k.box(x,.017,z,.46,.013,.038,'#b2a58c',yaw)
}

// The two walks have different finishes. The camera crosses the median at
// the car park, the museum and the steps of Teaching 3 (01:44, 02:27, 03:15).
function teachingWalk({area,pad,stripe},tiles){
  const {red,slate}=tiles
  function run(a,b,d,e,finish,level=-.0045,role='apron',use){
    const mesh=area(band(mallLine(a,b),d,e),finish,level)
    if(role==='access'){
      const x=(a+b)/2
      mesh.userData.surface={role,use,id:`avenue.crossing.${a}/${d}`,points:[avenuePoint(x,d),avenuePoint(x,e)],width:(b-a)/Math.cos(pitch)}
    }else mesh.userData.surface={role}
    return mesh
  }
  // Return the stone to the end of the brick path, from the sculpture to the lawn.
  const end=avenuePoint(brickStart,brickLeft),heel=avenuePoint(brickStart,kerb)
  const joint=plazaJoint(walkNormalOffset+2.7)
  area([[24.23,-70.61],[32.24,-70.61],[32.74,-65.95],portraitLawn[0],portraitLawn[7],portraitLawn[4],portraitLawn[3],end,heel,
    libraryPoint(26,-43.5),joint],slate,-.004).userData.surface={role:'apron'}
  area([portraitLawn[1],portraitLawn[2],avenuePoint(68.16,brickLeft),avenuePoint(68.16,-6.08),
    avenuePoint(62.61,-6.08),[62.61,-69.32]],slate,-.004).userData.surface={role:'apron'}
  // Let the paving run across the tree rows without changing bond at each gap.
  for(const [a,b,use] of [[68.16,185.12],[223,266,'plaza']]){
    run(a,b,walkLeft,bedLeft,slate).userData.surface={role:'path',use,id:`avenue.grey.${a}`,
      points:band(mallLine(a,b),(walkLeft+bedLeft)/2),width:bedLeft-walkLeft}
  }
  const bricks=run(brickStart,brickEnd,brickLeft,brickRight,red,-.004,'path')
  bricks.userData.walkway=true
  bricks.userData.surface={role:'path',id:'avenue.brick',width:brickRight-brickLeft,
    points:band(mallLine(brickStart,brickEnd),(brickLeft+brickRight)/2)}
  run(brickStart,brickEnd,brickRight,kerb,slate,-.004,'kerb').userData.walkway=true
  run(137.1,143.9,kerb,14.32,slate)
  for(let i=1;i<courtBeds.length;i++){
    const a=courtBeds[i-1][1],b=courtBeds[i][0]
    run(a,b,bedLeft,brickLeft,slate,-.004,'access','link')
    // Continue the cross-course right up to the curved ends of the two beds.
    for(const x of [a-.83,b])run(x,x+.83,bedLeft,brickLeft,slate,-.004,'apron')
  }
  for(const [a,b] of [[99,104],[112.3,117.56]])run(a,b,kerb,13.32,slate,-.0038)
  for(const [a,b] of [[93.26,98.9],[117.62,124.14]])run(a,b,kerb,bay,slate,-.0038,'parking')
  run(104.6,108.1,-12.24,walkLeft,slate,-.0037,'access','apron')
  // The terminal spur meets the centre bay under the Teaching 1 sign.
  run(286.3,290.9,brickRight,21.45,slate,-.0006,'access','apron').userData.walkway=true
  run(185.8,205.66,kerb,16.4,slate,-.0037,'plaza')
  // White bicycle parking outlines break at the stone crossing. Paint is
  // kept separate from the flush paving so the brick joints remain visible.
  for(const [a,b] of bikeBays){
    run(a,b,brickLeft+1.27,brickLeft+1.31,stripe,.002,'inlay')
    for(const x of [a,b-.04])run(x,x+.04,brickLeft+.22,brickLeft+1.27,stripe,.002,'inlay')
  }
  const map=canvasMap(512,256,c=>{
    c.lineWidth=9;c.strokeStyle=c.fillStyle='#eeeadd'
    for(const x of [98,414]){c.beginPath();c.arc(x,94,65,0,Math.PI*2);c.stroke()}
    c.beginPath()
    for(const [x,y] of [[98,94],[184,18],[237,94],[98,94],[184,18],[352,22],[237,94],[352,22],[414,94]])c.lineTo(x,y)
    c.moveTo(154,14);c.lineTo(210,14);c.moveTo(348,22);c.lineTo(348,8);c.lineTo(313,8);c.stroke()
    c.font='bold 64px sans-serif';c.textAlign='center';c.fillText('非机动车停放区',256,239,490)
    const random=rng(231)
    for(let i=0;i<1750;i++)c.clearRect(random()*512,random()*256,1+random()*5,1+random()*3)
  })
  const marking=stripe.clone()
  marking.color.setHex(0xffffff)
  marking.map=map;marking.alphaTest=.42;delete marking.userData.tile
  pad(...avenuePoint(133.48,brickLeft+.635),1.61,.805,marking,pitch,.003)
}

function gateBed(a,b,s){
  return roundPaving([gatePoint(a,s*4.7),gatePoint(b,s*4.7),gatePoint(b,s*6.98),gatePoint(a,s*6.98)],1.1)
}

// Meet the bypass at its existing kerb and back of walk, perpendicular to the road.
const [bypass,bypassWidth]=mapRoutes[9]
const bypassEdge=band(bypass,bypassWidth/2),bypassBack=band(bypass,bypassWidth/2+1)
function gateVerge(side){
  const p=(x,d)=>gatePoint(x,side*d)
  const frontage=side<0?[[479.3,railZ(479.3)-.45],[481.5,railZ(481.5)-.45],p(486,10.82)]:[p(411.4,10.82)]
  const turn=side<0?gateSite.point(518.86,-119.46):bypassBack[7]
  return soften([...frontage,p(490,10.82),p(499,7.5),turn,bypassBack[side<0?4:8]],3.6)
}

// Keep pedestrians outside the line of trunks. Carry each walk through its
// own arch, with the outer paving flaring into the waiting area at the gate.
function gatePaving({area,lawn,pad},tiles){
  const walk=tiles.slate
  const yaw=Math.atan(4.8/68.6)
  const warning=warningTile(yaw)
  const rail=(x,d)=>[x,railZ(x)+d]
  for(const s of [-1,1]){
    const p=(x,d)=>gatePoint(x,s*d)
    const arch=x=>gateSite.point(x,-113+s*8.36/METRES)
    const landing=[411.3+s*5.34*Math.sin(.068),-97.4+s*5.34*Math.cos(.068)]
    const through=p(411.4,8.93)
    const path=soften([through,p(485,8.93),p(494,6.3),arch(511),arch(518)],3.4)
    const pavement=gateVerge(s)
    const inner=band(gateRoad,w=>s*w/2).slice(1,-3)
    const returnEdge=s<0?[rail(397,-.45),[397,-100.4]]:[]
    const split=pavement.findIndex(([x])=>x>503)
    area([...inner,...pavement.slice(0,split).reverse(),...returnEdge],walk,-.004).userData.surface={
      role:'sidewalk',id:`gate/outer/${s}`,landing:true,points:path.map(([x,z])=>[x,z,x<486?3.78:x<498?2.5:1.46])}
    area([p(409.33,4.2),p(413.27,4.2),p(413.27,9),p(409.33,9)],walk,-.004).userData.surface={
      role:'access',id:`gate/landing/${s}`,use:'link',width:3.94,points:[landing,through]}
    pad(...p(411.4,4.92),6.6/METRES,.6/METRES,warning,yaw,-.004).userData.surface={role:'inlay'}
    for(const [a,b] of gateBeds){
      area(gateBed(a,b,s),lawn,-.004).userData.surface={role:'green',median:true,id:`gate/bed/${s}/${a}`}
    }
    // Turn the edge of the motor lane around the pier and both sign feet.
    const nose=soften([inner.at(-1),gateSite.point(517.45,-113+s*2.03),bypassEdge[s<0?5:7]],1.45)
    area([...nose,bypassEdge[s<0?4:8],...pavement.slice(split-1).reverse()],walk,-.004).userData.surface={role:'apron',median:true}
    const corner=s<0?[[388.43,-117.7],[388.6,-111.4],[394,-107.6],[400,-106.7]]:
      [[390.65,-78.6],[390.82,-83.5],[396.8,-86.5],[402,-87.5]]
    const turn=soften([...corner,through],3)
    const back=s<0?soften([[389.25,-119.35],[389.25,-116.25],[397.8,-116.25],rail(401,-.45),p(411.4,10.82)],1.5):
      soften([[391.25,-77.08],[391.38,-81.45],[396.1,-84.86],[402,-85.94],p(411.4,10.82)],2.8)
    const start=mainRoad.find(([x])=>x===(s<0?383.25:385.6))
    const join=[[start[0],back[0][1]],[384.1,-96],p(411.4,0)]
    area([...back,...join.reverse()],walk,-.004).userData.surface={role:'sidewalk',id:`gate/return/${s}`,points:turn,width:2.56}
  }
  const sill=x=>[x,railZ(x)-.24]
  area([gatePoint(445.2,-4.38),sill(444.95),sill(448.87),gatePoint(449.12,-4.38)],walk,-.004).userData.surface={role:'access',use:'link',
    id:'gate/museum',points:[gatePoint(447.16,-4.38),sill(446.91)],width:3.92}
}

export function southMarkings({roadLine,pad,area,yellow,stripe}){
  // Local paint only. Break up the white pigment with fine aggregate and
  // hairline cracks at foot level. Keep the campus-wide stripe untouched.
  const random=rng(48561),white=stripe.clone()
  white.map=tileMap(512,512,ctx=>{
    ctx.fillStyle='#faf9f7';ctx.fillRect(0,0,512,512)
    for(let i=0;i<17500;i++){
      ctx.fillStyle=i%7?'#60574d26':'#534c4488'
      ctx.fillRect(random()*512,random()*512,1+random()**4*4,1+random()*2)
    }
    for(let i=0;i<113;i++){
      let x=random()*512,y=random()*512,a=random()*Math.PI*2
      ctx.beginPath();ctx.moveTo(x,y)
      for(let j=0;j<13;j++){
        a+=(random()-.5)*1.45
        x+=Math.cos(a)*4;y+=Math.sin(a)*4;ctx.lineTo(x,y)
      }
      ctx.strokeStyle='#625951a0';ctx.lineWidth=.45+random()*.99;ctx.stroke()
    }
  })
  white.userData.tile=.43
  const line=[[...gatePoint(413.96),8.4],...gateRoad.slice(2).filter(([x])=>x<=501)]
  for(const s of [-1,1]){
    roadLine(line,.087,yellow,.001,s*.09)
    roadLine([line[0],gatePoint(421.93)],.069,white,.002,s*2.12)
    roadLine([gatePoint(422.85),gatePoint(472)],.069,white,.002,s*2.12)
    for(let x=472;x<485;x+=3)roadLine([gatePoint(x,2.12*s),gatePoint(x+1.5,2.12*s)],.069,white,.002)
    roadLine(band(line,w=>s*(w/2-.18)),.065,white,.002)
  }
  // Continue the 14 existing crossing bars on their registered centres.
  const yaw=.068
  for(let i=0;i<14;i++){
    const d=8.45*((i+.5)/14-.5)
    pad(411.3+d*Math.sin(yaw),-97.4+d*Math.cos(yaw),3.94,8.45/14*.49,white,yaw,.026)
  }
  pad(...gatePoint(413.96,-2.12),.17,3.98,white,yaw,.006)
  // Tail stations measured against the floor views at 24 and 35 seconds.
  const arrow=[[0,-.079],[-2.33,-.079],[-2.79,.252],[-2.88,.075],[-3.49,.67],
    [-2.51,.561],[-2.689,.392],[-2.27,.079],[0,.079]]
  for(const x of [421.59,439.48])for(const s of [-1,1]){
    area(arrow.map(([u,v])=>gatePoint(x+u,-2.12+s*(.98+v))),white,.005)
  }
  // Six bands of four narrow rows. The tyre tracks are worn through in
  // places, while the studs continue through the gaps between lane lines.
  for(let j=0;j<6;j++)for(let i=-39;i<=39;i++){
    const d=i*.087
    if(Math.abs(i)===1||Math.abs(Math.abs(d)-2.12)<.06)continue
    const worn=Math.abs(d+.79)<.22||Math.abs(d+1.71)<.17
    for(const dx of [-.081,-.027,.027,.081]){
      if(random()<(worn?.84:.026))continue
      pad(...gatePoint(488.32+j*.49+dx,d),.019+random()*.009,.045+random()*.019,white,.08,.005)
    }
  }
}

// One station grid sets out the two parallel walks, the tree beds and
// the entrance courts. The side lanes keep their own asphalt footprint.
function buildingWalk({area},tiles){
  const panel=(a,b,d,e,role='apron')=>{
    const mesh=area([avenuePoint(a,d),avenuePoint(b,d),avenuePoint(b,e),avenuePoint(a,e)],tiles.slate,-.004)
    mesh.userData.surface={role}
    return mesh
  }
  panel(69.52,145.3,-14.9,-8.33)
  panel(145.3,378.6,-18.03,-8.33)
  // The building and the road diverge at the end of the rear walk.
  area([avenuePoint(378.6,-18.03),[377.9,-116.03],avenuePoint(379.22,-8.33),avenuePoint(378.6,-8.33)],tiles.slate,-.004).userData.surface={role:'apron',landing:true}
  panel(69.52,185.12,-6.08,walkLeft)
  panel(223,266,-6.08,walkLeft)
  // Pave the full width between the brick and the frontage. Cut the tree beds
  // from this same field so no underlying footway can show inside a kerb.
  panel(185.12,223,-6.08,brickLeft).userData.surface.landing=true
  panel(266,294.4,-6.08,brickLeft).userData.surface.landing=true
  panel(294.4,331.1,-6.08,8.8).userData.surface.landing=true
  // Continue past the skewed wall to the return path, leaving the entrance tree bed intact.
  panel(294.4,310,8.8,12.5)
  panel(331.1,378.6,-6.08,5.37).userData.surface.landing=true
  const parkingEdge=area([avenuePoint(331.1,5.37),avenuePoint(378.6,5.37),avenuePoint(378.6,10.08),[367,-86.5],
    [351,-85.6],[333.6,-84.6],avenuePoint(331.1,8.8)],tiles.slate,-.004)
  parkingEdge.userData.surface={role:'apron'}
  parkingEdge.userData.walkway=true
  // Remove the residual wedges at the loading entrances. Keep the mass
  // of the court on the building side of the continuous through path.
  for(const [a,b,d] of [[145.3,192,-20.15],[192,205.25,-22.7],[205.25,245.95,-20.15],
    [251.6,303.2,-24.25],[303.2,337.2,-20.15]]){
    panel(a,b,d,-18.03)
  }
  for(const [a,b] of [[69.52,177],[177,223],[223,266],[266,301],[301,332],[332,378.6]]){
    const mesh=panel(a,b,-8.33,-6.08,'sidewalk')
    Object.assign(mesh.userData.surface,{id:`avenue.sidewalk.${a}`,points:[avenuePoint(a,-7.205),avenuePoint(b,-7.205)],width:2.25})
  }
}

export function avenuePaving(ground){
  const {area,concrete,granite,pad,lawn}=ground
  const tiles=avenueTiles()
  teachingWalk(ground,tiles)
  gatePaving(ground,tiles)
  buildingWalk(ground,tiles)
  // Transition from the variable library frontage to the teaching axis.
  const path=mall.slice(9,13)
  const courseAt=offset=>{
    const [a,b,c]=band(path,w=>-w/2-offset)
    const joint=b.map((v,i)=>v+(c[i]-v)*26/30)
    return [a,b,joint,c,avenuePoint(69.52,-5.63-offset)]
  }
  const inner=courseAt(.45),outer=courseAt(2.7),middle=courseAt(1.575)
  for(const [i,start,finish] of [[0,-20,concrete],[2,39,tiles.slate]]){
    const part=points=>points.slice(i,i+3)
    const mesh=area([...part(inner),...part(outer).reverse()],finish,-.004)
    mesh.userData.surface={role:'sidewalk',id:`avenue.sidewalk.${start}`,points:part(middle),width:2.25}
  }
  const grass=lawn.clone()
  grass.name='教学区 · 路缘内草坪'
  grass.onBeforeCompile=lawn.onBeforeCompile
  grass.customProgramCacheKey=lawn.customProgramCacheKey
  for(const [a,b,near,far] of [...avenueBeds,...verges]){
    area(plantingOutline(a,b,near,far),grass,-.001).userData.surface={role:'green'}
  }
  // Keep the outside limit of the registered pavement. Subdivide the
  // interior around the arch, with a narrow central slot for the blue relief.
  area(portraitLawn,lawn,-.002).userData.surface={role:'green',median:true}
  // Keep this bank out of joinPaving, which flattens road surfaces.
  const turf=lawn.clone()
  delete turf.userData.ground
  turf.onBeforeCompile=lawn.onBeforeCompile
  turf.customProgramCacheKey=lawn.customProgramCacheKey
  // Terminate the bank on the two end walls at its actual run of 2.6.
  const inset=([x,z],[u,v])=>2.6*(u-x)/(v-z)
  const left=inset(portraitLawn[0],portraitLawn[7]),right=inset(portraitLawn[1],portraitLawn[2])
  const toe=(x,z)=>[x+T.MathUtils.lerp(left,right,(x-lawnEdge[0][0])/(lawnEdge.at(-1)[0]-lawnEdge[0][0])),z+2.6]
  for(let i=1;i<lawnEdge.length;i++){
    const [a,b,h]=lawnEdge[i-1],[x,z,k]=lawnEdge[i]
    const slope=area([[a,b],[x,z],toe(x,z),toe(a,b)],turf,0)
    slope.userData.surface={role:'green'}
    const bank=slope.geometry
    const p=bank.attributes.position
    p.setY(0,h-.055);p.setY(1,k-.055);p.setY(2,-.012);p.setY(3,-.012)
    bank.computeVertexNormals()
  }
  area(portraitLawn.slice(4),granite,-.003).userData.surface={role:'inlay'}
  area([[33.02,-63.4],[62.64,-66.77],[62.61,-69.32],[32.74,-65.95]],tiles.slate,-.004).userData.surface={
    role:'path',id:'avenue.portrait',points:[[32.88,-64.675],[62.625,-68.045]],width:2.53
  }
  for(const [a,b,start,depth] of [[33.66,36.75,3.97,1.99],[41.47,53.35,4.27,2.61],[53.35,61.31,4.39,2.36]]){
    const x=(a+b)/2
    pad(x,mallZ(x)-start-depth*.5,b-a,depth,lawn,.104,-.001).userData.surface={role:'green'}
  }
}

// joinPaving cuts every material on a common plane. Lift just the trimmed
// lawns afterwards and use their final triangles as the walking surface.
export function raiseAvenueLawns(k){
  const grass=k.group.children.find(o=>o.material?.name==='教学区 · 路缘内草坪')
  if(!grass)return
  grass.position.y=grassHeight-grade
  grass.updateMatrix()
  const inside=pavingCoverage([grass],2)
  k.floor((x,z)=>inside(x,z)?grassHeight:null,[65,-115,378,-47])
}

// End each kerb before its cross-path so the landings stay flush.
export function avenueEdges(k){
  const random=rng(1796)
  const trim=['#bbb1a1','#b7aa98','#b9ae9d','#c0b6a7']
  for(const bed of [...avenueBeds,...verges])lowKerb(k,plantingOutline(...bed))
  for(const s of [-1,1]){
    for(const [a,b] of gateBeds)lowKerb(k,gateBed(a,b,s),-.012)
    const verge=gateVerge(s)
    if(s<0)verge.splice(0,verge.findIndex(([x])=>x>484))
    lowKerb(k,verge,-.012,true)
  }
  // Keep the gutter inside the pavement and leave a gap at the crosswalk.
  for(const side of [-1,1]){
    for(let x=415;x<487;x+=2){
      const [a,b]=gatePoint(x,4.34*side),[u,v]=gatePoint(x+2,4.34*side)
      const yaw=Math.atan2(b-v,u-a)
      k.box((a+u)/2,.043,(b+v)/2,Math.hypot(a-u,b-v)-.008,.108,.14,trim[x%4],yaw).userData.surface={role:'kerb'}
    }
  }
  // Shallow, ribbed rubber modules with ramps on both edges.
  for(let j=0;j<30;j++){
    const d=(j-14.5)*.27,tone=j%2?'#343438':'#ded9cc'
    const [cx,cz]=gatePoint(422.4,d)
    k.box(cx,.021,cz,.113,.057,.269,tone,.068)
    for(const s of [-1,1]){
      const [x,z]=gatePoint(422.4+s*.086,d)
      k.box(x,.02,z,.073,.027,.269,tone,.068).rotation.set(0,.068,-s*.46,'YXZ')
      const [u,v]=gatePoint(422.4,d+s*.083)
      k.box(u,.05,v,.11,.004,.009,j%2?'#58575a':'#b4aea2',.068)
      k.cylinder(u,.052,v,.009,.009,.004,'#5a5955',6)
    }
  }
  const drain=drainGrate.bind(null,k)
  for(const x of [418.3,438,459.5,479.8])for(const s of [-1,1])drain(...gatePoint(x,3.78*s),.071)
  // Recess each grate 8 mm below the pavement in a sloping stone surround.
  for(const station of [354.8,362.4,370]){
    const offset=-5.38
    const [x,z]=avenuePoint(station,offset)
    const square=r=>[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>avenuePoint(station+a*Math.cos(pitch),offset+b))
    const rim=square(.68),opening=square(.36)
    k.group.userData.reserves??=[]
    k.group.userData.reserves.push({role:'kerb',ring:rim})
    const surround=planGeometry(rim,0,[opening]),points=surround.attributes.position
    for(let i=0;i<points.count;i++){
      const inside=Math.hypot(points.getX(i)-x,points.getZ(i)-z)<.6
      points.setY(i,inside?-.012:-.004)
    }
    surround.computeVertexNormals()
    k.mesh(surround,'#b4ae9e')
    k.box(x,-.036,z,.724,.028,.724,'#403e35',pitch)
    for(let j=-9;j<=9;j++)k.box(x+j*.0375*Math.cos(pitch),-.019,z-j*.0375*Math.sin(pitch),.018,.014,.72,'#8d8374',pitch)
    k.box(x,-.021,z,.72,.015,.032,'#716a60',pitch)
  }
  drain(196.74,-86.18,.103)
  for(const x of [39.39,46.6,53.57,60.74])drain(x,-65.75-(x-33)*.114,.113)
  for(const x of [40.62,61.26,87,110.5,130.9,154.34,175.02,195.7,221.55,242.23,262.91,283.59])drain(...avenuePoint(x,(brickRight+kerb)/2),pitch)
  for(const x of [71.5,87,96,112,132,146.5,159,180,233,260])drain(...avenuePoint(x,walkLeft+.26),pitch)
  for(const x of [78,96,115,132,153,173,190,215,238,258,285,307,329,344,368])drain(...avenuePoint(x,-8.02),pitch)
  for(const [x,z] of [gatePoint(450.5,1.89),gatePoint(421.3,.65),[394.05,-99.71],[247,-89.4]]){
    k.cylinder(x,.003,z,.244,.244,.016,'#474641',28)
    k.cylinder(x,.012,z,.223,.223,.012,'#73716a',28)
    for(let i=-3;i<=3;i++)k.box(x,.018,z+i*.055,2*Math.sqrt(.04-(i*.055)**2),.007,.021,'#515453',.007)
  }
  // A few folded leaves on the ground under the trees, concentrated at
  // the kerb. The whole scatter goes into the static vertex colour batch.
  const pos=[],cols=[],faces=[],tint=new T.Color()
  for(let i=0;i<420;i++){
    const x=40+random()*289
    if((x>180&&x<224)||(x>263&&x<307))continue
    const z=x>68&&x<165?avenueZ(x,walkLeft+.1+random()**2*2.2):avenueZ(x,-6.25-random()**2*1.94)
    const a=random()*Math.PI*2,c=Math.cos(a),s=Math.sin(a),r=.022+random()*.038
    tint.setHex([0xb27834,0x94753c,0xcda355,0xa29849,0xc29a5e][i%5])
    const base=pos.length/3
    for(const [u,v,y] of [[-1,0,.01],[.12,.48,.003],[1,0,.02],[.12,-.48,.004],[.06,0,.014]]){
      pos.push(x+r*(c*u+s*v),y,z+r*(c*v-s*u));cols.push(tint.r,tint.g,tint.b)
    }
    for(let j=0;j<4;j++)faces.push(base+j,base+(j+1)%4,base+4)
  }
  const geometry=indexedGeometry({position:pos,color:cols},faces)
  geometry.computeVertexNormals()
  k.mesh(geometry,'#b78f48')
}
