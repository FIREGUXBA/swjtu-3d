import {gateRoad} from '../plan.js'
import {mall,mallZ} from '../library/site.js'
import {band,pavingCoverage} from '../ground.js'
import {canvasMap,rng} from '../kit.js'
import {avenueTiles} from './tiles.js'
import {avenuePoint,avenueZ,bedLeft,brickLeft,brickRight,walkLeft,pitch} from './layout.js'
import * as T from 'three'

// Digitised return of the lawn at the library. The notch is the recessed
// blue sculpture base. Use the same corners for the cut, kerb and collision.
export const portraitLawn=[[33.02,-63.4],[62.64,-66.77],[62.55,avenueZ(62.55,brickLeft)],[34.12,avenueZ(34.12,brickLeft)],
  [33.67,-58.66],[39.28,-59.26],[39.14,-60.57],[33.51,-59.95]]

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
const brickStart=29.8,brickEnd=294.4,kerb=brickRight+.22,bay=kerb+1.28
export const grassHeight=.065
// Break the verge at the drive, both stair flights, and the side doors.
const verges=[
  [84.62,93.26,kerb,14.82],[93.26,98.9,bay,14.82],[104.12,112.27,kerb,13.66],
  [117.62,124.14,bay,14.8],[126.04,133.12,kerb,14.78],
  [144.12,150.12,kerb,14.55],[153.84,165.14,kerb,14.55],
  [168.98,184.32,kerb,14.32],[110.35,113.75,-10.98,-8.21],
  [68.16,77.95,-6.08,walkLeft],[81.9,89.12,-6.08,walkLeft],
  [91.3,97.71,-6.08,walkLeft],[100.43,104.6,-6.08,walkLeft],
  [108.1,114.68,-6.08,walkLeft],[117.32,127.86,-6.08,walkLeft],
  [130.14,134.3,-6.08,walkLeft],[145.22,164.14,-6.08,walkLeft]
]
export const avenueBeds=[
  ...courtBeds.map(([a,b])=>[a,b,bedLeft,brickLeft]),
  [225.72,240.8,bedLeft,brickLeft],[252.6,263.52,bedLeft,brickLeft],
  [302.7,310.7,-5.76,-.25],[311.96,324.32,-5.76,-.25],[325.58,329.1,-5.76,-.25]
]

function mallLine(a,b){
  if(a<brickEnd)return [[a,avenueZ(a)],[b,avenueZ(b)]]
  return [a,...mall.map(p=>p[0]).filter(x=>x>a&&x<b),b].map(x=>[x,mallZ(x)])
}

// The two walks have different finishes. The camera crosses the median at
// the car park, the museum and the steps of Teaching 3 (01:44, 02:27, 03:15).
function teachingWalk({area,pad,stripe},tiles){
  const {square,red,grey,slate,strip}=tiles
  function run(a,b,d,e,finish,level=-.0045){
    return area(band(mallLine(a,b),d,e),finish,level)
  }
  for(const x of [20.35,23.35])pad(x,-59,1.08,12.7,slate,-.195,-.0037)
  run(29.8,33.4,-5.35,brickLeft,square)
  run(30.4,36.9,kerb,13.34,square)
  run(62.52,74.42,-8.05,brickLeft,square)
  run(69.52,185.12,walkLeft,bedLeft,grey,-.0038)
  run(223,266,walkLeft,bedLeft,grey,-.0038)
  for(const x of [73.45,82.1,89.72,98.51,105.43,113.72,121.35,129.24,139.83,145.55,149.34,158.83,165.11]){
    run(x,x+.29,walkLeft,bedLeft,strip,-.0022)
  }
  for(const x of [39.52,46.76,53.71,60.87]){
    pad(x,-64.64-(x-33)*.114,.62,2.55,slate,.113,-.0026)
  }
  // Colour changes fall under the existing stone bands by the arch, the
  // first row of bollards and the drive at the end of Teaching 3 (03:56).
  const roseGrey=grey.clone()
  roseGrey.name='人文大道·红灰人字砖'
  roseGrey.color.setHex(0xc5afae)
  for(const [a,b,finish] of [[brickStart,50.94,grey],[50.94,74.42,roseGrey],
    [74.42,136.96,red],[136.96,brickEnd,grey]]){
    run(a,b,brickLeft,brickRight,finish,-.0008).userData.walkway=true
  }
  run(brickStart,brickEnd,brickRight,kerb,strip,-.0007).userData.walkway=true
  run(137.1,143.9,kerb,14.32,square)
  const joints=[30.1,35.46,40.62,45.78,50.94,56.1,61.26,66.42,71.58,74.42,80,85.1,90.21,95.02,99.37,106.35,111.16,116,121.28,126.08,131.4,136.96,144.08,149.01,154.34,159.51]
  for(let x=164.68;x<brickEnd;x+=5.17)joints.push(x)
  for(const x of joints){
    run(x-.145,x+.145,brickLeft,brickRight,strip,-.0004)
  }
  for(let i=1;i<courtBeds.length;i++){
    const a=courtBeds[i-1][1],b=courtBeds[i][0]
    run(a,b,bedLeft,brickLeft,a===134.3||a===72.04?square:slate,-.0035)
  }
  for(const [a,b] of [[99,104],[112.3,117.56]])run(a,b,kerb,13.32,slate,-.0038)
  for(const [a,b] of [[93.26,98.9],[117.62,124.14]])run(a,b,kerb,bay,slate,-.0038)
  run(104.6,108.1,-12.24,walkLeft,slate,-.0037)
  // The terminal spur meets the centre bay under the Teaching 1 sign.
  run(286.3,290.9,brickRight,21.45,grey,-.0006).userData.walkway=true
  run(185.8,205.66,kerb,16.4,slate,-.0037)
  // White bicycle parking outlines break at the stone crossing. Paint is
  // kept separate from the flush paving so the brick joints remain visible.
  for(const [a,b] of [[91.57,98.06],[100.68,104.36],[117.63,127.65],[130.35,135.78]]){
    run(a,b,brickLeft+1.27,brickLeft+1.329,stripe,.002)
    for(const x of [a,b])run(x,x+.059,brickLeft+.13,brickLeft+1.329,stripe,.002)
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

// Progressing into campus decreases X. Positive offsets are to the rider's left.
function gatePoint(x,offset=0){
  const i=gateRoad.findIndex(p=>p[0]>x)
  const [a,b]=gateRoad[i-1],[u,v]=gateRoad[i]
  const slope=(v-b)/(u-a),d=offset/Math.hypot(1,slope)
  return [x-slope*d,b+(x-a)*slope+d]
}

export function southMarkings({roadLine,pad,area,yellow,stripe,stone}){
  // Local paint only. Break up the white pigment with fine aggregate and
  // hairline cracks at foot level. Keep the campus-wide stripe untouched.
  const random=rng(48561),canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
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
  const white=stripe.clone(),map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  white.map=map;white.userData.tile=.43
  const line=[gatePoint(413.96),...gateRoad.slice(2,-2),gatePoint(500)]
  for(const s of [-1,1]){
    roadLine(line,.087,yellow,.001,s*.09)
    roadLine([line[0],gatePoint(421.93)],.069,white,.002,s*2.12)
    roadLine([gatePoint(422.85),...line.slice(1)],.069,white,.002,s*2.12)
    roadLine(line,.044,white,.002,s*4.02)
    // The paving continues between the root mounds on both sides.
    const walk=[gatePoint(412.65),...gateRoad.slice(2,-2),gatePoint(487.9)]
    area(band(walk,4.4*s,6.54*s),stone,-.005)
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
  for(let j=0;j<6;j++)for(let i=-45;i<=45;i++){
    const d=i*.087
    if(Math.abs(i)===1||Math.abs(Math.abs(d)-2.12)<.06)continue
    const worn=Math.abs(d+.79)<.22||Math.abs(d+1.71)<.17
    for(const dx of [-.081,-.027,.027,.081]){
      if(random()<(worn?.84:.026))continue
      pad(...gatePoint(488.32+j*.49+dx,d),.019+random()*.009,.045+random()*.019,white,.08,.005)
    }
  }
}

// Use the mitres of the registered pavement itself. Every change of finish
// splits the original strip by interpolation, including its tapered ends.
export function avenuePaving(ground){
  const {area,stone,concrete,granite,pave,pad,lawn}=ground
  const tiles=avenueTiles()
  teachingWalk(ground,tiles)
  const path=mall.slice(9)
  const outline=band(path,w=>-w/2-.45,w=>-w/2-2.7)
  const inner=outline.slice(0,path.length),outer=outline.slice(path.length).reverse()
  function edge(x,points){
    const j=Math.max(1,path.findIndex(p=>p[0]>=x)),a=points[j-1],b=points[j]
    const t=(x-path[j-1][0])/(path[j][0]-path[j-1][0])
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  }
  function section(start,end,material,level){
    const stations=[start,...path.map(p=>p[0]).filter(x=>x>start&&x<end),end]
    area([...stations.map(x=>edge(x,inner)),...stations.reverse().map(x=>edge(x,outer))],material,level)
  }
  // From the library towards the gate. Retain the existing heights through
  // the side roads. Courses across the aisles terminate at the stone border.
  let start=path[0][0]
  for(const [end,finish,level=-.022] of [
    [39,concrete],[69.52,tiles.square],[177,pave,-.006],
    [223,stone],[266,pave,-.006],[301,stone],[332,pave,-.006],[382,concrete],
  ]){
    section(start,end,finish,level)
    start=end
  }
  // Align the transverse bands with the narrow gully on the outside. These
  // occur at different intervals in the four sections of the walk.
  for(const x of [176.9,184.6,191.55,208.61,215.85,222.04,228.95,236.4,243.8,251.17,258.62,265.68,
    301.9,307.82,311.92,318.09,324.72,330.53])section(x,x+.34,stone,-.0024)
  // Carry the dark grid out to the drain at the Teaching 5 entrance.
  section(177,198.43,pave,-.0034)
  section(205.7,219.64,pave,-.0034)
  section(241.06,251.33,concrete,-.0047)
  section(184.13,184.43,stone,-.0021)
  // Long warm inlays in the first teaching court and the finer return at
  // the library. Cut into the slab field, never paint over an asphalt mouth.
  for(const x of [273,279.8,290,295.4])pad(x,mallZ(x),.31,12.6,concrete,.103,-.0068)
  for(const d of [-5.05,5.05])pad(286,mallZ(286)+d,37.5,.31,concrete,.103,-.0067)
  const grass=lawn.clone()
  grass.name='教学区 · 路缘内草坪'
  grass.onBeforeCompile=lawn.onBeforeCompile
  grass.customProgramCacheKey=lawn.customProgramCacheKey
  for(const [a,b,near,far] of [...avenueBeds,...verges]){
    area(band(mallLine(a,b),near,far),a<brickEnd?grass:lawn,-.001)
  }
  // Keep the outside limit of the registered pavement. Subdivide the
  // interior around the arch, with a narrow central slot for the blue relief.
  area(portraitLawn,lawn,-.002)
  // Keep this bank out of joinPaving, which flattens road surfaces.
  const turf=lawn.clone()
  delete turf.userData.ground
  turf.onBeforeCompile=lawn.onBeforeCompile
  turf.customProgramCacheKey=lawn.customProgramCacheKey
  for(let i=1;i<lawnEdge.length;i++){
    const [a,b,h]=lawnEdge[i-1],[x,z,k]=lawnEdge[i]
    const bank=area([[a,b],[x,z],[x,z+2.6],[a,b+2.6]],turf,0).geometry
    const p=bank.attributes.position
    p.setY(0,h-.055);p.setY(1,k-.055);p.setY(2,-.012);p.setY(3,-.012)
    bank.computeVertexNormals()
  }
  area([[32.55,-59.84],portraitLawn[6],portraitLawn[5],[32.7,-58.55]],granite,-.003)
  area([[33.02,-63.4],[62.64,-66.77],[62.61,-69.32],[32.74,-65.95]],tiles.square,-.004)
  for(const [a,b,start,depth] of [[102.53,104.25,8.26,2.85],[108.2,109.36,8.26,2.85],[113.75,118.85,8.26,2.75],
    [33.66,36.75,3.97,1.99],[41.47,53.35,4.27,2.61],[53.35,61.31,4.39,2.36]]){
    const x=(a+b)/2
    pad(x,mallZ(x)-start-depth*.5,b-a,depth,lawn,.104,-.001)
  }
  for(const x of [26.3,29.21])pad(x,mallZ(x)-1.21,1.05,11.9,tiles.slate,-.195,-.005)
}

// joinPaving cuts every material on a common plane. Lift just the trimmed
// lawns afterwards and use their final triangles as the walking surface.
export function raiseAvenueLawns(k){
  const grass=k.group.children.find(o=>o.material?.name==='教学区 · 路缘内草坪')
  if(!grass)return
  grass.position.y=grassHeight+.004
  grass.updateMatrix()
  const inside=pavingCoverage([grass])
  k.floor((x,z)=>x>65&&x<266&&z< -47&&z> -90&&inside(x,z)?grassHeight:null)
}

// The lip on the garden side of the right walk occupies the existing stone
// border. Each run ends before a cross-path so that the landings stay flush.
export function avenueEdges(k){
  const random=rng(1796)
  function border(x){
    const i=mall.findIndex(p=>p[0]>=x)
    const [a,,w]=mall[i-1],[b,,d]=mall[i]
    return mallZ(x)-.23-.504*(w+(d-w)*(x-a)/(b-a))
  }
  // Flush stone at the outer edge of the brickwork. Preserve each crossing
  // and the gaps for surface water, visible in the 04:05 and 04:10 views.
  for(const [start,end] of [[186.2,189.96],[223.12,240.81],[252.7,263.1],[302.47,329.31]]){
    const n=Math.ceil((end-start)/1.2),step=(end-start)/n
    for(let i=0;i<n;i++){
      const x=start+(i+.5)*step
      k.box(x,.006,border(x)-2.38,step-.001,.04,.114,i%4?'#7e766a':'#897f73',.103)
    }
  }
  const trim=['#bbb1a1','#b7aa98','#b9ae9d','#c0b6a7']
  for(const [a,b,near,far] of [...avenueBeds,...verges]){
    const line=mallLine(a,b)
    const ring=band(line,near,far),raised=a>=brickEnd
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
      // The bicycle bay is a notch in a single lawn. Stop its return kerb at the notch.
      if(a===93.26&&i===ring.length-1)continue
      const len=b===93.26&&i===line.length-1?bay-near:Math.hypot(u-x,v-z),r=Math.atan2(z-v,u-x)
      const back=i>=line.length&&i!==ring.length-1
      if(raised&&back)continue
      const n=Math.ceil(len/(raised?1.04:.69)),h=raised?.37:.112
      for(let j=0;j<n;j++){
        const t=(j+.5)*len/n,px=x+t*Math.cos(r),pz=z-t*Math.sin(r)
        k.box(px,h/2-.018,pz,len/n-.004,h,raised?.239:.094,raised?trim[j%4]:j%3?'#817e74':'#908d81',r)
        if(raised)k.box(px,h,pz,len/n-.006,.048,.281,'#c6b9aa',r)
      }
      if(raised)k.block((x+u)/2,(z+v)/2,len,.236,r)
    }
  }
  // Keep the gutter inside the pavement and leave a gap at the crosswalk.
  for(const side of [-1,1]){
    for(let x=415;x<487;x+=2){
      const [a,b]=gatePoint(x,4.34*side),[u,v]=gatePoint(x+2,4.34*side)
      const yaw=Math.atan2(b-v,u-a)
      k.box((a+u)/2,.043,(b+v)/2,Math.hypot(a-u,b-v)-.008,.108,.14,trim[x%4],yaw)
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
  function drain(x,z,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    k.box(x,.003,z,.47,.019,.267,'#a0937f',yaw)
    k.box(x,.011,z,.44,.012,.243,'#4e493e',yaw)
    for(let i=-5;i<=5;i++)k.box(x+i*.04*c,.017,z-i*.04*s,.029,.011,.245,i%3?'#b5a892':'#afa18e',yaw)
    k.box(x,.017,z,.46,.013,.038,'#b2a58c',yaw)
  }
  for(const x of [418.3,438,459.5,479.8])for(const s of [-1,1])drain(...gatePoint(x,3.78*s),.071)
  // Two ranks of square grilles in the darker brick court, visible to
  // the left of the camera between the entrance pots and the stone wall.
  for(const x of [353.04,356.85,360.66])for(const d of [-1.43,1.19]){
    const z=-94.88-(x-340.43)*.103+d
    k.box(x,.004,z,.78,.016,.78,'#beb19b',.103)
    k.box(x,.013,z,.687,.015,.687,'#403e35',.103)
    for(let j=-9;j<=9;j++)k.box(x+j*.0357,.023,z-j*.00369,.014,.011,.682,'#8d8374',.103)
    k.box(x,.026,z,.68,.011,.032,'#716a60',.103)
  }
  drain(196.74,-86.18,.103)
  for(const x of [39.39,46.6,53.57,60.74])drain(x,-65.75-(x-33)*.114,.113)
  for(const x of [40.62,61.26,85.1,111.16,131.4,154.34,175.02,195.7,221.55,242.23,262.91,283.59])drain(...avenuePoint(x,brickRight-.41),pitch)
  for(const x of [73.6,89.87,98.66,113.87,129.39,145.7,158.98])drain(...avenuePoint(x,walkLeft+.22),pitch)
  for(const x of [191.02,215.19,258.01,307.21,317.47]){
    // These are world-space grate centres. Bands use the mall's station
    // before its perpendicular offset, about 0.8 units farther south.
    const z=border(x)-2.08
    drain(x,z,.103)
  }
  for(const [x,z] of [gatePoint(450.5,1.89),gatePoint(421.3,.65),[394.05,-99.71],[358,-95.4],[247,-89.4]]){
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
    const z=x>68&&x<165?avenueZ(x,walkLeft+.1+random()**2*2.2):border(x)-.22-random()**2*1.94
    const a=random()*Math.PI*2,c=Math.cos(a),s=Math.sin(a),r=.022+random()*.038
    tint.setHex([0xb27834,0x94753c,0xcda355,0xa29849,0xc29a5e][i%5])
    const base=pos.length/3
    for(const [u,v,y] of [[-1,0,.01],[.12,.48,.003],[1,0,.02],[.12,-.48,.004],[.06,0,.014]]){
      pos.push(x+r*(c*u+s*v),y,z+r*(c*v-s*u));cols.push(tint.r,tint.g,tint.b)
    }
    for(let j=0;j<4;j++)faces.push(base+j,base+(j+1)%4,base+4)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  geometry.setIndex(faces);geometry.computeVertexNormals()
  k.group.add(new T.Mesh(geometry,k.mat('#b78f48')))
}
