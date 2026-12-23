import {contextRoads,mainRoad,mapRoutes,gateRoad,westRoad,westApproach,stadiumRoad,dormWalk,southFootbridge} from './plan.js'
import {mall,lakeRoad,promenade} from './library/site.js'
import {band,roadEdge,soften,roundPaving} from './ground.js'
import {arcSteps} from './ground-lines.js'
import {teachingGrounds} from './teaching/grounds.js'
import {southMarkings,avenuePaving} from './avenue/index.js'
import {eastPoint,eastYaw} from './east-ground.js'
import {warningTile} from './avenue/tiles.js'

// Coordinates follow the visible pavement edges, including the widened
// junctions. Vehicle paths reuse the centre lines in plan.js and site.js.
export function streetNetwork(ground){
  const {area,roadLine,pad,mouth,road,pave,stone,brick,lawn,concrete,earth,yellow,stripe}=ground
  function circle(x,z,r,start=0,sweep=2*Math.PI){
    const steps=arcSteps(r,sweep)
    return Array.from({length:steps},(_,i)=>{
      const t=start+sweep*i/steps
      return [x+r*Math.cos(t),z+r*Math.sin(t)]
    })
  }
  function bend(outline,mat,level,trim=2.6){
    const mesh=area(roundPaving(outline,trim),mat,level)
    mesh.userData.surface={role:mat===road?'junction':mat===earth?'soil':'apron'}
    return mesh
  }
  function crossing(x,z,yaw,width,landings,count=Math.round(width/.61)){
    ground.crosswalk?.(x,z,yaw,width,3.05,landings)
    for(let i=0;i<count;i++){
      const d=width*((i+.5)/count-.5)
      pad(x+d*Math.sin(yaw),z+d*Math.cos(yaw),3.05,width/count*.49,stripe,yaw,.014)
    }
  }
  function dashed(path,offset=0,paint=stripe){
    let next=2
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-z),a=(u-x)/len,b=(v-z)/len
      for(;next<len;next+=5.8)pad(x+next*a-b*offset,z+next*b+a*offset,2.04,.074,paint,Math.atan2(-b,a),.008)
      next-=len
    }
  }
  function stopLine(x,z,r,width){
    const c=Math.cos(r),s=Math.sin(r)
    const point=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
    pad(x,z,.16,width,stripe,r,.009)
    for(const d of [width*.25,width*.75]){
      const v=d-width/2
      area([[-6,v-.08],[-3.9,v-.08],[-4.13,v-.3],[-3,v],[-4.13,v+.3],[-3.9,v+.08],[-6,v+.08]].map(p=>point(...p)),stripe,.01)
    }
  }
  const standardShoulder=1.88,gutter=.28
  // Fan out to the paved gate forecourt, stopping short of the curved building.
  area(roundPaving([[-208,-131],[-202,-138],[-197,-137],[-190,-130],[-188,-125],[-200,-125],[-205,-127]],1.8),
    concrete,-.017).userData.surface={role:'apron',id:'north-gate-forecourt'}
  // End the service lane at the paved forecourt, clear of the Zhixing footway.
  area([[-160,-130.5],[-149,-128.8],[-154,-120],[-159,-119.9],[-163,-123]],
    concrete,-.017).userData.surface={role:'apron',id:'inlet-forecourt'}
  area([[-150,-143],[-141,-141],[-143,-133],[-149,-130]],stone,-.012).userData.surface={role:'apron'}
  for(const [i,line] of contextRoads.entries()){
    const width=i===1?24:i===8?15:i===0?17:7.6
    const shoulder=i===8?1.2:2.4
    const boundary='校外道路在高分辨率底图边缘截取，保留原测绘方向'
    const ends=({0:[boundary,'河岸道路止于高架南侧辅道，未证实与高架同层通行'],1:[boundary,boundary],4:[null,'K1 侧短支路越过纵向车道后止于楼前绿地'],
      8:[boundary,'图幅南缘，沿既有纵路继续出图'],10:[null,'斜向支路在东界截取']})[i]
    for(const s of [-1,1]){
      // On the fork outside the wind tunnel the narrow kerb gradually
      // widens to the off-campus sidewalk, with no square end in the verge.
      if(i===2){
        const outer=(_,j)=>s*(width/2+([.1,.46,1.28][j]??shoulder))
        area(band(line,outer,s*width/2),concrete,-.032).userData.surface={role:'sidewalk',id:`outer/${i}/${s}`,width:shoulder,
          ends:['风洞外侧路缘由 0.1 图上单位渐宽至人行道，起点为设计收口',null],
          points:band(line,(w,j)=>(outer(w,j)+s*width/2)/2).map((p,j)=>[...p,[.1,.46,1.28][j]??shoulder])}
      }else{
        const walk=band(line,s*(width+shoulder)/2)
        if(i===6&&s<0)walk.unshift([-160.139,-119.856])
        if(i===7&&s>0)walk.unshift([278.498,-453.716])
        const meta={role:'sidewalk',id:`outer/${i}/${s}`,ends}
        if(i===4||i===8&&s>0)meta.linkParts=[3]
        if(i===5)meta.linkParts=[2]
        if(i===0&&s>0){
          // Follow the surviving pavement between 樟菊园 and the junction, keeping the surveyed outline.
          walk.splice(2,0,[-683.92363,213],[-681.55,208.8,.8],[-682.15,207.6,.8],
            [-682.19,205.92,.8],[-677.03,193.87,2.2],[-675.63535,190])
          meta.points=walk
          meta.generate=false
        }
        if(i===5&&s>0){
          // Keep the full apron beyond the T but stop its axis at the other walk.
          meta.points=[walk[0],[-98.758840416,-370.359789767]]
          meta.generate=false
        }
        if(i===6&&s<0||i===7&&s>0)roadLine(walk,shoulder,concrete,-.032,0,meta)
        else roadLine(line,shoulder,concrete,-.032,s*(width+shoulder)/2,meta)
      }
    }
    const meta={role:width>10?'main':'branch',id:`outer/${i}`,ends}
    // The K5 service aisle carries the same traffic east of the crossroads.
    if(i===5){meta.points=[line[0],[-102.5720484365151,-375.94636730325783]];meta.generate=false}
    roadLine(line,width,road,-.026,0,meta)
    if(width>10){
      const pieces=i===8?[line.slice(0,6),line.slice(7,-3),line.slice(-2)]:i===1?[line.slice(0,6),line.slice(7)]:[line]
      for(const stretch of pieces){
        const paint=stretch.slice()
        // Stop the paint inside the cut ends without shifting the estate-side dashes.
        for(const [end,next] of [[0,1],[paint.length-1,paint.length-2]]){
          const [x,z]=stretch[end],[a,b]=stretch[next],t=(i===0&&end?2.2:.35)/Math.hypot(a-x,b-z)
          paint[end]=[x+(a-x)*t,z+(b-z)*t]
        }
        roadLine(paint,.15,yellow,-.002)
        if(i===0)paint[0]=stretch[0]
        for(const s of [-1,1])dashed(paint,width*.24*s)
      }
    }
  }
  // One-based pieces between kerb cuts that serve as turning or crossing pads.
  const landings={
    'campus/0':{'-1':[1,9]},'campus/2':{'-1':[2,9],1:[4,6,9,10]},
    'campus/4':{1:[1]},'campus/5':{1:[2]},'campus/6':{1:[1,3]},
    'campus/9':{'-1':[1]},'campus/10':{1:[2,3]}
  }
  function carriageway(line,width,shoulder,id,role){
    const edge=(side,extra)=>w=>side*((w??width)/2+extra)
    const ends=line===stadiumRoad?[null,'南区体育场末端为回车前场，横向边界带与外围干道分隔（six-grid-15）']:
      id==='campus/8'?['图幅南缘，沿住宅区东侧弯道继续出图',null]:undefined
    for(const side of [-1,1]){
      const walk=band(line,edge(side,(shoulder+gutter)/2))
      const kerb=band(line,edge(side,0),edge(side,gutter))
      // Close the change of section against the outer kerb of northRoads[2].
      if(line===westRoad&&side>0)kerb.push(walk[0],[-466.155206,302.630647],line[0])
      let walkRing=band(line,edge(side,gutter),edge(side,shoulder))
      // The estate sidewalk ends at the hospital. Keep its existing courses up to this joint.
      if(line===westRoad){
        const i=line.findIndex(([x])=>x===-344),n=line.length
        area(walkRing.slice(i,2*n-i),stone,-.03).userData.surface={role:'sidewalk'}
        walkRing=[...walkRing.slice(0,i+1),...walkRing.slice(2*n-i-1)]
      }
      area(walkRing,pave,-.03).userData.surface=line===gateRoad?{role:'sidewalk'}:{
        id:`${id}/walk/${side}`,role:'sidewalk',points:walk,width:shoulder-gutter,ends,linkParts:landings[id]?.[side]}
      area(kerb,stone,-.026).userData.surface={role:'kerb'}
    }
    area(band(line,edge(1,0),edge(-1,0)),road,-.01).userData.surface={id,role,points:line,width,generate:true,ends}
  }
  for(const [i,[line,width]] of [...mapRoutes,[lakeRoad,9.4]].entries()){
    if(line===dormWalk){
      roadLine(line,width,pave,-.014,0,{id:'dorm-walk',generate:false,points:[[123,141],...line.slice(1)]})
      continue
    }
    const role=[mainRoad,westRoad,westApproach,lakeRoad].includes(line)||width>=16?'main':width>=6?'branch':'internal'
    carriageway(line,width,line===gateRoad?2.12:line===westApproach?4.4:width>=8?standardShoulder:1,line===lakeRoad?'lake':`campus/${i}`,role)
    if(width>16){
      for(const stretch of [line.slice(0,6),line.slice(10,-1).concat([[567,339.3]])]){
        roadLine(stretch,.16,yellow,-.002)
        for(const s of [-1,1])for(const d of [3.2,6.6])dashed(stretch,s*d)
      }
    }
  }
  // Pick up the paint at each stop line. Intersections and box junctions
  // have no centre stripe through them. The service lanes have no paint.
  const markedCrossings=[],lanePaint=[]
  function markCrossing(x,z,yaw,length,...rest){
    markedCrossings.push([x,z,Math.cos(yaw),Math.sin(yaw),length/2])
    crossing(x,z,yaw,length,...rest)
  }
  function paint(line,lanes=2.08){
    lanePaint.push([line,.098,yellow,-.003])
    if(lanes)for(const s of [-1,1])lanePaint.push([band(line,s*lanes),.09,stripe,-.002])
  }
  function clearCrossingPaint(line,width,mat,y){
    let run=[line[0]]
    function finish(){
      if(run.length>1)roadLine(run,width,mat,y)
      run=[]
    }
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],cuts=[]
      for(const [x,z,c,s,half] of markedCrossings){
        const u=a[0]-x,v=a[1]-z
        let lo=0,hi=1
        // Clip in the crossing's rotated frame with a 0.325-unit setback from the paint.
        for(const [at,delta,limit] of [[u*c-v*s,dx*c-dz*s,1.85],[u*s+v*c,dx*s+dz*c,half+.06]]){
          if(Math.abs(delta)<1e-9){if(Math.abs(at)>limit)hi=-1;continue}
          const entry=(-limit-at)/delta,exit=(limit-at)/delta
          lo=Math.max(lo,Math.min(entry,exit))
          hi=Math.min(hi,Math.max(entry,exit))
        }
        if(hi>lo)cuts.push([lo,hi])
      }
      const point=t=>[a[0]+dx*t,a[1]+dz*t]
      let from=0
      for(const [lo,hi] of cuts.sort((a,b)=>a[0]-b[0])){
        if(hi<=from+1e-8)continue
        if(lo>from+1e-8){
          if(!run.length)run.push(point(from))
          run.push(point(lo))
        }
        finish()
        from=hi
      }
      if(from<1-1e-8){
        if(!run.length)run.push(point(from))
        run.push(b)
      }
    }
    finish()
  }
  function section(route,from,to){
    return route.slice(route.findIndex(p=>p[0]===from),route.findIndex(p=>p[0]===to)+1)
  }
  const beforeCrossing=section(mainRoad,-212,-160)
  const [x,z]=beforeCrossing.at(-2),[u,v]=beforeCrossing.at(-1),t=2/Math.hypot(x-u,z-v)
  beforeCrossing[beforeCrossing.length-1]=[u+(x-u)*t,v+(z-v)*t]
  paint(beforeCrossing)
  for(const [a,b] of [[-149.6,-115.6],[-109.4,-88.2],[-74.9,-54.8],[-40,14.9],[59.1,383.25]])paint(section(mainRoad,a,b))
  paint(section(mainRoad,385.6,360.1),0)
  southMarkings(ground)
  for(const [a,b,lanes] of [[-221.7,-157,0],[-146.4,85.5,0],[115,239,2.18],[274,333.5,2.04]]){
    paint(section(lakeRoad,a,b),lanes)
  }
  paint(stadiumRoad.slice(1,-2),0)
  for(const [a,b] of [[-344,-76],[-27,80],[124,275],[396,405]])paint(section(westRoad,a,b),2.04)
  paint(section(westRoad,275,396),0)
  dashed([[355,305.2],[391,305.55]],0)
  for(const s of [-1,1])roadLine([[397.5,303],[425,303.2]],.093,stripe,.002,s*2.29)
  // Diamond hatch bounded by a rotated rectangle, clipped at both ends.
  function hatch(x,z,w,d,r,m=yellow,step=3){
    const c=Math.cos(r),s=Math.sin(r)
    for(const sign of [-1,1])for(let t=-w/2-d/2+step;t<(w+d)/2;t+=step){
      const lo=Math.max(-w/2,t-d/2),hi=Math.min(w/2,t+d/2),a=(lo+hi)/2,b=(a-t)*sign
      pad(x+c*a+s*b,z-s*a+c*b,(hi-lo)*Math.SQRT2,.09,m,r-sign*Math.PI/4,.005)
    }
  }
  hatch(-50.7,298.4,30.5,10,-.009)
  hatch(260.3,102.3,19.6,9.2,0)
  function chevrons(x,z,w,d,tilt=1){
    for(const s of [-1,1])pad(x+s*w/2,z,.105,d,stripe,0,.012)
    for(let v=-d/2+w*.54;v<d/2-w*.44;v+=1.08)pad(x,z+v,w*1.35,.19,stripe,.745*tilt,.012)
  }
  chevrons(103.92,115.95,3.59,15.64)
  chevrons(103.55,260.55,3.4,3.5)
  chevrons(103.55,285.7,3.4,5.4)
  const median=[[104,126],[104,178],[103.72,219],[103.61,234.7]]
  for(const line of [median,[[103.55,264.6],[103.55,280.7]]]){
    for(const [width,mat,y] of [[3.94,stone,-.003],[3.53,lawn,.001]]){
      const r=width/2,left=band(line,r),right=band(line,-r).reverse()
      const cap=([x,z],[u,v])=>circle(x,z,r,Math.atan2(v-z,u-x),-Math.PI).slice(1)
      const island=area([...left,...cap(line.at(-1),left.at(-1)),...right,...cap(line[0],right.at(-1))],mat,y)
      island.userData.walkway=true
      island.userData.surface={role:mat===lawn?'green':'kerb',median:true}
    }
  }
  for(const s of [-1,1]){
    dashed(median,s*4.85)
    dashed([[103.55,264],[103.55,287]],s*4.85)
    roadLine(median,.13,stripe,.005,s*2.15)
    roadLine([[103.55,260],[103.55,288.4]],.13,stripe,.005,s*2.15)
  }
  bend([[83,243.1],[88,241.6],[91.3,240.2],[94,237.5],[96.15,232.8],[110.4,235],[110.8,260],
    [96,262],[95,257.5],[93,255.4],[89.4,253.7],[84,252.1]],road,-.008)
  bend([[83,296.4],[88.1,294.7],[91.3,292.2],[93.8,288.3],[96,284.4],[111.1,284.3],[112.6,288.6],
    [116,292.4],[119.6,294.5],[123.8,296.2],[124.2,304.2],[116.7,304.5],[111.5,304.5],[111.12,307.72],
    [109,311.8],[97,311.8],[96.2,308.3],[94.2,305.9],[90.8,304.6],[84.3,303.7]],road,-.008)
  bend([[96.2,282.9],[96.4,288.9],[91,295.6],[84,296.2],[84.5,292.5],[91,283]],stone,-.017)
  bend([[110.7,283.3],[114.9,283.2],[118.8,289.2],[123,295.4],[117,296],[110,288]],stone,-.017)
  bend([[96.2,315],[109.8,315],[111.6,320],[114.8,325.5],[124,331],[125,337],[84,337],[86,330],[94.9,320]],road,-.007)
  area([[84.5,304.3],[95.4,304.3],[96.6,309.6],[96.3,319],[93.2,322.3],[89,318.4],[89,310],[84.5,306.6]],stone,-.014).userData.surface={role:'apron'}
  area([[110,305],[121.1,304.2],[119,308],[117,310],[117,318],[111.6,320.4],[110,317.2]],stone,-.014).userData.surface={role:'apron'}
  area(circle(103.55,325.1,5.05),stone,-.003).userData.surface={role:'kerb',median:true}
  area(circle(103.55,325.1,4.62),lawn,0).userData.surface={role:'green',median:true}
  area([[100.3,308.4],[106.1,308.4],[106.1,315.7],[105.6,316.2],[104.7,316.4],[101.6,316.4],[100.4,315.8]],concrete,-.003).userData.surface={role:'kerb',median:true}
  pad(103.16,313.35,4.99,4.6,pave,0,.001).userData.surface={role:'plaza',median:true}
  pad(103.2,309.85,4.62,2.1,lawn,0,.001).userData.surface={role:'green',median:true}
  pad(107.55,307.55,4.33,.14,stripe,0,.01)
  for(let j=0;j<8;j++)pad(100.98+j*.59,307.65,1.1,.18,stripe,.91,.01)
  area([[114,110],[124,109],[124,135],[116,135]],lawn,-.021)
  area([[116.3,159],[125.1,159],[126,259],[115.9,259],[116,222]],lawn,-.022)
  roadLine([[111.3,137],[117,140],[123,141],[128,141]],3.7,concrete,-.014)
  roadLine([[110.9,152.2],[118.4,151.6],[126.3,151]],2.7,concrete,-.014)
  roadLine([[110.6,269.4],[119.3,269.6],[124,268.4],[128,266]],3.05,stone,-.013)
  // A continuous return on each side of the T, including the footway behind
  // the kerb. The wider apron is cut by the same curved carriageway outline.
  bend([[80,88],[126,90],[131,96],[122,96.4],[118,98],[115.45,101.3],[115.4,109],
    [91.3,109],[91.2,101.5],[90.1,97.2],[87.6,95.3],[84.3,94.8],[80,94.5]],stone,-.016)
  bend([[80,85],[127,87],[127,91.8],[120,92.1],[116.7,92.9],[113.7,94.6],[111.6,97.6],
    [110.9,101],[110.85,106],[95.9,106],[95.8,100.5],[94.8,96.6],[92.8,93.8],[90.3,91.8],[86.4,90.4],[80,89.5]],road,-.008)
  roadLine(soften([[112,105],[112.6,100.9],[114,98],[116.7,95.7],[120.8,94.1],[130,94.8],[141,96],[151,98.1]],2.5),3.9,stone,-.014)
  area([[143,95],[158,96],[191,102],[219,105],[239,107],[245,110],[207,108],[160,101],[143,99]],concrete,-.02).userData.surface={role:'apron'}
  bend([[236,102],[242,97.1],[251,97.45],[265,97.7],[274,97.9],[281,101.4],[280.5,106.5],
    [278.9,107.3],[277.5,108.6],[276.6,111.2],[271.9,111.8],[270.9,109.4],[268.7,107.7],
    [265.8,107.1],[257.1,107.1],[254.3,107.55],[250,109],[245,109],[239,106.4]],road,-.008)
  bend([[238,106],[251.2,107.4],[252,112],[249,116],[245,115],[238,112]],concrete,-.017)
  // Leave the continuous lake-side footway between the two driveway mouths.
  area([[252.5,109.1],[268.7,109.1],[269.6,121],[258,121],[256,115]],lawn,-.012)
  bend([[334,94],[345,92],[351,89],[354,85],[355,77],[361,76],[363,93],[366,104],[361.8,106],[359,102],[353,99.7],[343,101]],road,-.007)
  const lakeSouth=roadEdge(lakeRoad,1),westNorth=roadEdge(westRoad,-1)
  for(const [x,w,d,y] of [[-151.9,7,4.5,-.008],[333.7,4.8,3.15,-.008],[273.6,5.3,2.65,-.007]]){
    mouth(lakeSouth,x,1,w,d,road,y)
  }
  for(const [x,w,d] of [[-151,7,4.2],[273.6,5.3,2.7],[313.6,4.1,2.25],[397.3,4.7,2.5]]){
    mouth(westNorth,x,-1,w,d,road,-.009)
  }
  bend([[423,298.5],[426,297.9],[428,295.8],[429.2,292.5],[434.6,293],[436,309],[435,313],
    [429,313],[427.9,310.3],[425.9,308.4],[422,307.5]],road,-.008)
  bend([[62.5,90.2],[87,90.65],[89.5,94.1],[80.5,93.8],[73,94.62],[66.9,96.35]],stone,-.019)
  bend([[252,107.2],[264,107],[270.9,108.3],[271.5,113.8],[264.1,114.1],[259,111],[252,110.8]],concrete,-.023)
  // A single asphalt surface joins the lab access to the two campus roads.
  bend([[-233,-52.9],[-227,-55.4],[-223.1,-58.2],[-219.9,-61],[-219.4,-63.5],[-216.25,-65.1],
    [-214,-62.5],[-211.5,-62],[-208.6,-61],[-213,-55],[-217.7,-52.3],[-219.3,-48.7],
    [-219.2,-43.5],[-228.4,-43.5],[-228.9,-46.6],[-230.5,-48.1],[-233,-48.55]],road,-.007,2.15)
  // East gate, Zhixing Road and the plaza at the flagpole.
  const axis=points=>points.map(p=>eastPoint(...p))
  // Flare outside the portal, leaving the pedestrian bays behind the piers.
  const left=soften([[-12.14,-267],[-12.14,-269],[-20.9,-274],[-21,-281],[-27.6,-290]],4)
  const right=soften([[3.36,-267],[3.36,-269],[10.4,-274],[10.5,-281],[20.2,-289]],4)
  area(axis([...left,[-18.85,-297.5],[10.76,-296.8],...right.reverse()]),road,-.004).userData.surface={role:'junction',id:'east-gate'}
  area(circle(91.7,-496.3,5.65),stone,-.004).userData.surface={role:'kerb',median:true}
  area(circle(91.7,-496.3,5.14),lawn,-.001).userData.surface={role:'green',median:true}
  // Both returns have a common tangent with the straight face of Zhixing.
  const warning=warningTile(eastYaw,'东门·路口提示砖')
  const lip=x=>-8.968+.024*x
  for(const side of [-1,1]){
    const u=-6.65+side*6.05,end=u+side*15
    const turn=axis(soften([[u,-26],[u,lip(u)],[end,lip(end)]],7.25))
    area([...turn,eastPoint(end,-5.8),eastPoint(u-side,-5.8)],road,-.004).userData.surface={role:'junction',id:`zhixing/return/${side}`}
    const taper=end+side*5
    const back=axis(soften([[u+side*5,-26],[u+side*5,lip(u)-4.1],[end,lip(end)-3.8],[taper,lip(taper)-1.55]],5.5))
    area([...turn,eastPoint(taper,lip(taper)),...back.reverse()],stone,-.004).userData.surface={role:'apron'}
    pad(...eastPoint(u+side*.68,-20.5),.34,3.04,warning,eastYaw,-.004).userData.surface={role:'inlay'}
    // Put both ends of the crossing beyond the turn and on the through walks.
    const x=side<0?-25.5:9.9,z=lip(x)+4.15,yaw=eastYaw-Math.atan(.024)
    const point=d=>eastPoint(x-.024*d,z+d)
    markCrossing(...point(0),yaw,8.25,[point(-6.05),point(6.05)])
    for(const d of [-4.78,4.78])pad(...point(d),3.05,.34,warning,yaw,-.004)
  }
  const landing=roundPaving(axis([[-33,-2],[14.1,-1],[12.7,9],[6,14.5],[-26,13.5],[-33,7]]),2)
  area(landing,stone,-.004).userData.surface={role:'plaza',id:'zhixing/flag'}
  area([[-15,-246.3],[-11.3,-246.9],[-11.7,-242.8],[-15.2,-243.4]],concrete,-.029).userData.surface={role:'apron'}
  markCrossing(...eastPoint(-6.65,-20.5),Math.PI/2+eastYaw,12.1,[eastPoint(-15.2,-20.5),eastPoint(1.9,-20.5)],20)
  pad(...eastPoint(-9.67,-22.95),5.87,.16,stripe,eastYaw,.006)
  ground.crosswalk?.(...eastPoint(-4.39,-252),Math.PI/2+eastYaw,15.5,2.45,[eastPoint(-15.8,-252),eastPoint(7,-252)])
  hatch(-82.1,-242.6,7.1,7.9,.36)
  hatch(-112.5,-216.5,8,7.9,1.09)
  for(const p of [[12.4,-231.9,-.2,4.1],[62.4,-226,Math.PI-.2,4.1],[-36.8,-246.1,Math.PI-.19,4.1],
    [-57.9,-244.5,-.06,4.1],[248.1,104.3,-.02,4.5],[277.1,100.3,Math.PI,4.5]])stopLine(...p)
  for(const s of [-1,1]){
    // The widened Zhixing footway already carries the adjacent campus/0 sidewalk axis.
    roadLine([[-42.3,-244.9],[-17.8,-240.2],[-14.8,-239.6]],3.24,stone,-.013,5.69*s,{routes:[]})
    roadLine([[-143.3,-127.6],[-137.8,-138],[-132.7,-150],[-129.1,-160]],1.7,stone,-.014,5.05*s)
  }
  // Paved running strips link the track-side hardstanding to the west gate.
  area([[-322,298.9],[-315.5,298.9],[-311,303.5],[-310.9,315.5],[-317,315.8],[-316.6,307.2]],concrete,-.015).userData.surface={role:'apron'}
  roadLine([[-319.1,298],[-315,301.7],[-313.1,306],[-313.4,314.2],[-315,320.5],[-317.6,331.7]],3.32,road,-.009)
  area([[-290.6,304],[-271,304],[-270,299],[-266.3,299],[-266.6,313.45],[-290.7,313.4]],concrete,-.015).userData.surface={role:'apron'}
  area([[-227,304.6],[-213,304.6],[-212,299],[-207,299],[-206,304.7],[-191,305],[-190,300],[-185,300],[-184,305],
    [-166,305],[-165,305],[-159,305.3],[-159,312],[-164,311.8],[-164.5,314.1],[-227,314]],concrete,-.016).userData.surface={role:'apron'}
  area([[-159,308.5],[-129,308],[-116,306],[-99,307.9],[-63,307.9],[-63,306],[-47,306],[-45,309],[-34,309],
    [-34,318.7],[-53,318.7],[-53,315.6],[-154,315.3],[-154,312.4],[-159,312.4]],concrete,-.018).userData.surface={role:'apron'}
  for(const x of [-160.6,-83,-56])pad(x,305,14,2.8,lawn,-.01,-.013)
  area([[-20,307],[-7,306.6],[16,307.1],[40,307.2],[42,307],[42,305],[48,304],[66.4,304.5],[66.3,316.1],
    [31,315.8],[0,315.5],[-.2,319],[-20,319]],concrete,-.02).userData.surface={role:'apron'}
  area([[77,315],[89,315],[94,319],[94,322],[88,329],[73,330],[74,324]],stone,-.009).userData.surface={role:'plaza'}
  area([[109,317],[120,316.8],[125.5,319.1],[126,324.2],[132,325.6],[164,325.7],[165,324.5],
    [181,324],[187,322],[182,328.9],[182,331.3],[133,330.3],[114.8,329.8]],stone,-.016).userData.surface={role:'plaza'}
  // Leave a full crossing width through each planted strip to the apron walk.
  for(const [x,bed] of [[-7,-10],[26,28]]){
    for(const [a,b] of [[bed-7,x-1.7],[x+1.7,bed+7]])pad((a+b)/2,305+((a+b)/2-bed)*.01,b-a,2.8,lawn,-.01,-.013)
    const u=x-.11,z=u<1?310.3+.3*(u-1)/30.5:310.3+.2*(u-1)/41
    pad(x-.07,305.4,3.4,5,concrete,-.01).userData.surface={role:'apron',id:`crosswalk-apron/${x}`}
    markCrossing(x,299+x*.01,-.01,8.2,[null,[u,z]])
  }
  roadLine([[-34.5,310],[-29.5,310],[1,310.3],[42,310.5],[57,311.2]],1.3,pave,-.016)
  roadLine([[-29.5,310],[-29.5,304.2]],1.3,pave,-.016,0,{id:'south-apron-walk',use:'link'})
  // Oblique crossings use the actual footway contact beyond the painted bars.
  for(const args of [[-224,-51,.4,10,[[-226.69526523,-57.3069227],[-218.06181687,-46.00602007]]],[-222,-33,-1.3,9.3],
    [-160,-106.2,.87,8.2,[[-163.97231101,-109.57582835],[-154.61500608,-104.57327463]]],[-153.1,-114.49,.88,8.2],
    [-115,-211,1.16,8.2],[-109.8,-221.6,1.02,8.2],[-87.2,-241,.42,8,[[-92.95723102,-244.04253997],[-85.19230078,-236.38022508]]],[-77.5,-244.5,.22,8],
    [-55,-246.2,-.08,8],[-39.3,-244.4,-.19,8,[[-38.3283081,-249.45247881],[-40.28488796,-239.27890601]]],
    [383.25,-117.7,-1.55,7.84,[[388.43053059,-117.65959177],[378.06634185,-117.34031188]]],
    [385.56,-78.6,-1.57,7.38,[[390.65,-78.6],[380.55,-78.6]]],[-213,47.8,-1.26,9.1],
    [-203,67,-1,9.4],[-153.7,100.8,-.22,9.4,[[-152.4,95],[-157.58106795,105.83364318]]],[-138,103,-.05,9.4],[-49.7,96.7,.13,9.3],[-13,91.8,.13,9.4],
    [85.6,85.2,0,9.5],[118.4,86.8,-.11,9.4],[184,96.7,-.15,9.4,[[184.45835234487367,91.02251340602342],null]],[250.8,102.1,0,9.8],
    [274.4,102.4,0,9.8,[[274.4,96.71468212],[278.59093919,108.02603044]]],
    [333.7,98,.18,8.3,[[332.81486348,93.11455675],[337.54826216,102.79883677]]],[103.3,106,Math.PI/2,15.1],
    [103,238,Math.PI/2,15.6,[[93,237],[113.70406055,238]]],[103,256.2,Math.PI/2,15.5],
    [93.05,247.3,0,13.1,[[93,237],[93.47051663,256.2]]],
    [103.3,290.5,Math.PI/2,19.4,[[91,290.5],[116,290.5]]],
    [103.3,305.7,Math.PI/2,15.2,[[92,305.7],[113,305.7]]],
    [84.1,299.7,0,8.1],[123.6,300,0,8.1],
    [-72.8,298,0,10],[-29.5,298.6,0,10],[426.6,303.2,0,10],[432.1,295.4,Math.PI/2,6.4],
    [433.2,310.4,Math.PI/2,6.4,[[429.6994663,313.21233203],[438.35931646,310.4]]],
    // Cross between the two islands, with both ends on the approach sidewalks.
    [103.25,318.28,Math.PI/2,14.4,[[94.420646,318.28],[112.071721,318.28]]],
    [525,-92,-1.49,18,[[534.51183129,-92.77014812],[510.93234556,-90.89497405]]]])markCrossing(...args)
  for(const args of lanePaint)clearCrossingPaint(...args)
  // The dropped kerb runs the full width of the zebra on both pavements.
  for(const [x,z,yaw,half] of [[383.25,-117.7,-1.55,4.1],[385.56,-78.6,-1.57,3.95]]){
    for(const s of [-1,1]){
      const point=d=>[x+s*d*Math.sin(yaw),z+s*d*Math.cos(yaw)]
      pad(...point(half+.82),3.05,1.85,stone,yaw,-.004).userData.surface={role:'apron',landing:true}
      pad(...point(half+.59),3.05,.34,warning,yaw,-.004).userData.surface={role:'inlay',median:true}
    }
  }
  for(const args of [[81.7,301.6,0,4.1],[126.4,298.1,Math.PI,4.1],[97.95,288.2,-Math.PI/2,5.8],
    [98.7,235.4,-Math.PI/2,5.8],[107.7,259.1,Math.PI/2,5.8],[424,305.4,0,4.7],[121.2,85,-Math.PI+.15,4.2]])stopLine(...args)

  // The straight side of the T belongs to the monument forecourt. Only
  // the two turns on the gate side need extra asphalt.
  for(const controls of [
    [[387.35,-117],[387.93,-100.75],[411.4,-101.6]],
    [[389.45,-79],[388.9,-91.72],[411.4,-93.2]]
  ]){
    const edge=soften(controls,10)
    area([[384.1,-96],...edge],road,-.006).userData.surface={role:'junction'}
  }
  bend([[505,-106.45],[508,-109],[510.7,-116.5],[514,-120],[526,-111],[528,-101],
    [515,-92.6],[510,-96.5],[507.5,-100],[505,-101.5]],road,-.01)
  area([[388,-149],[394,-152],[406,-151],[425,-155],[436,-154],[441,-148],[444,-145],[441,-138],
    [433,-136],[414,-133],[404,-133],[395,-128],[391,-129]],earth,-.022)
  roadLine([[384,-130],[393,-129],[400,-130],[402,-131],[408,-131],[412,-132]],2.2,concrete,-.016)
  roadLine([[410,-132],[412,-136.1],[434,-137.1],[439,-136],[441,-130],[449,-126]],2.1,concrete,-.017)
  const museumJoin=[398,-111.05]
  // Start at the transverse museum walk where the paved route leaves the earthen verge.
  const museumApproach=soften([[391.75862069,-129.13793103],[392,-126],[394,-118],[397,-112],museumJoin],2)
  roadLine(museumApproach,2.1,stone,-.017,0,
    {points:museumApproach,generate:false})
  // The access walk turns behind the last fence pier and follows the track bed.
  roadLine(soften([[401,-111.87],[478.8,-115.53],[481,-117.7],[481.6,-125],[479.5,-126.5]],1.8),1.8,concrete,-.01)
  pad(439,-119.65,83.1,10.65,concrete,.047,-.012).userData.surface={role:'plaza',id:'museum/forecourt'}
  // Dark strip along the exhibit, inside the lighter apron and track bed.
  bend([[400,-122.5],[423,-123.45],[459,-125.18],[477.8,-126],[478.1,-121.2],
    [461,-120.5],[423,-118.7],[400.2,-117.85]],road,-.008,1.4).userData.surface={role:'plaza',id:'museum-exhibit'}
  area([[395,-128.55],[403,-130.5],[412,-132],[411.5,-134.5],[438.5,-136.4],[440,-133.2],[441,-130],
    [449,-126],[449,-124.4],[396,-122.3]],stone,-.009).userData.surface={role:'plaza'}
  const museumWalk=soften([[398,-114],museumJoin,[398,-107],[408,-106],[413,-106.5]],1.6)
  roadLine(museumWalk,3.4,stone,-.008,0,{use:'apron'})
  // The central pedestrian axis alternates narrow side aisles and broad
  // aprons at the entrance doors. No regular cross-grid through the courts.
  area(band(mall,w=>w/2,w=>-w/2),pave,-.0115).userData.surface={role:'plaza',id:'mall',routes:[
    {id:'mall/west',points:mall.slice(0,11).concat([[30,-61.8]]),width:11.8,role:'path'},
    {id:'mall/east',points:mall.slice(-5).map(([x,z])=>[x,z+2.1]),width:4.8,role:'path'}]}
  for(const s of [-1,1]){
    area(band(mall,w=>s*w/2,w=>s*(w/2+.45)),stone,-.011).userData.surface={role:'kerb'}
    if(s>0)area(band(mall.slice(9,-2),w=>w/2+.45,w=>w/2+2.7),concrete,-.022).userData.surface={role:'sidewalk'}
  }
  avenuePaving(ground)
  teachingGrounds(ground)
  const outer=roadEdge(mall,1,.45)
  // Continuous brick walk past the library, with a flush granite crossover.
  mouth(outer,79.45,1,7.4,2.85,stone,-.004)
  mouth(outer,141.5,1,5.4,2.15,stone,-.005)
  const bell=area(circle(-249,-25,7.9),stone,-.009)
  bell.userData.walkway=true;bell.userData.surface={role:'plaza',id:'bell'}
  roadLine([[-249,-25],[-239,-26],[-224,-31]],4,stone,-.011)
  // The rainbow bridge has separate paved ribbons approaching its three spans.
  bend([[167,20],[183,19],[203,18],[225,14],[238,10],[246,7.7],[256,10.2],[268,8.5],[281,5],
    [290,7],[297,10],[314,16],[316.1,20.5],[314.7,24.7],[312.2,25.9],[304,24.9],[289,21.45],[273,21.2],[259,22],[245,21.9],
    [226,23.5],[208,26],[192,26],[187,29],[174.6,33.6],[167,33.1]],stone,-.014,3.8).userData.walkway=true
  // The three spans open into a single stone landing on each bank.
  pad(256.1,36.6,26,5.4,stone,.1,-.013).userData.surface={role:'apron',id:'rainbow/north'}
  area(band([[254,16],[256.4,40]],-10.85,10.85),stone,-.008).userData.surface={role:'apron'}
  pad(258.9,65.4,26,5.6,stone,.1,-.013).userData.surface={role:'apron',id:'rainbow/south'}
  for(const s of [-1,0,1]){
    const d=s*9.04
    roadLine([[254+d,16],[256.4+d,40]],3.7,stone,-.008,0,{id:`rainbow/${s}/north`})
    roadLine([[258.6+d,62],[260.4+d,80],[262+d,96.1]],3.85,stone,-.009,0,{id:`rainbow/${s}/south`})
  }
  bend([[248.6,96.96],[249.7,95.8],[250.7,93.8],[272.65,93.4],[273.4,95.45],[275,97.3],[275,99],[248,99]],stone,-.015)
  for(const s of [-1,1]){
    const d=s*4.52
    roadLine([[259+d,66],[260.4+d,80],[262+d,96.1]],5.3,stone,-.012)
    for(const z of [70.4,82.15,91])pad(257.5+(z-51)*.1+d,z,1.48,1.53,lawn,.1,-.006)
  }
  roadLine(soften([[265.9,33.67],[276,31.2],[282,28.2],[286,24],[288,20]],3),3.35,stone,-.015)
  roadLine(soften(promenade,2.5),2.32,stone,-.018,0,{id:'promenade',ends:['西岸观湖步道的铺装止于湖西林缘的座椅旁',null]})
  const lakeLanding=[-1,1].map(s=>[328.9+s*6.5*Math.sin(.155),59.7+s*6.5*Math.cos(.155)])
  for(const pts of [
    [[-158,53],[-153,54.8],[-150.2,57.3],[-149-13*Math.sin(.08),71-13*Math.cos(.08)]],[[-148,83],[-147,92],[-146.4,97.45]],
    [[175,23],[176,41]],[[178,61],[179,69],[182,81],[184.6,91.6]],
    [[350,21],[348,26],[343,31],[337,32],[330,34],[326,39],[326.6,46],lakeLanding[0]],
    [lakeLanding[1],[331.5,76],[332.8,86.2],[333.9,93.7]]
  ])roadLine(soften(pts,3.7),4.2,stone,-.012)
  const lakeNorth=roadEdge(lakeRoad,-1)
  bend([[-205.3,47],[-202,46],[-196,50],[-193,53],[-203.8,53]],stone,-.012,1.3)
  bend([[-196,84],[-188,90],[-185,94],[-193,91],[-195,90]],stone,-.012,1.8)
  bend([[-156,52],[-151,51.8],[-147.5,53.5],[-147.6,57.8],[-152.5,58],[-156,55]],stone,-.01,1.4)
  for(const x of [-146.5,184.5])mouth(lakeNorth,x,-1,4.2,1.65,stone,-.012)
  bend([[-151,95.2],[-148.2,92],[-145.7,96.8],[-149.8,96.3]],stone,-.019,1)
  // These slab returns share the approach axes at the deck ends.
  for(const s of [-1,1]){
    const at=d=>[328.9+s*d*Math.sin(.155),59.7+s*d*Math.cos(.155)]
    roadLine([at(6.35),at(7.65)],4.2,stone,-.011,0,{routes:[]})
  }
  // Narrow diagonal spurs end on the roadside footway. The eastern fork
  // runs inland from the point, then turns back towards the crossing.
  for(const pts of [
    [[-137,80],[-132,85.8],[-119,92.5],[-118,97]],
    [[-110,82],[-109,85.5],[-96,90],[-87,96.4]],
    [[-22,79.6],[-16,82],[-11.24906138,85.40633335]],
    [[38,65.1],[48,71.8],[61,74.7],[61.91532027,79.14556303]],
    [[69,68],[70,71.8],[91.5,75.1],[92.35200506,79.38690322]],
    [[101,70.4],[107,74.3],[113,77.5],[118.24986464,80.84905158]],
    [[184.2,90],[193,84],[205,84.4],[216,86.1],[222,84.6],[224,80.4]],
    [[269.5,80],[280,80.4],[289,78.3],[298,78.5],[305,79.5],[310,79],[312.4,72.6]],
    [[310,79],[313,84.4],[316.2,90.3],[320,94.5]]
  ])roadLine(soften(pts,2.18),1.35,pave,-.021)
  // Public bicycle strip and parking on the outside of the west perimeter.
  bend([[129.8,307.6],[142,307.6],[148,307.7],[150,306.7],[152,304],[156,304.3],[158,307.8],
    [186,307.8],[186,306],[196.3,304.8],[200,306.4],[195.5,311.3],[194.5,316.8],[192.8,318.1],[128.5,317.7]],concrete,-.017).userData.surface={role:'parking'}
  roadLine([[129.5,312.6],[182,313],[190,313],[193.7,310.9],[196.3,307],[214,307.9],[237,308.1],[253,308.15]],3.3,concrete,-.013,0,{use:'parking'})
  area([[189.8,304.9],[194,305],[199,305.6],[259,306],[259,309.8],[195,310.1]],concrete,-.016).userData.surface={role:'parking'}
  area([[254,309.8],[259,309.8],[259,306],[276,306],[276,309],[254,312.3]],stone,-.016).userData.surface={role:'apron'}
  for(let i=0;i<12;i++){
    const x=198+i*5.31,z=307.7+(x-198)*.007
    pad(x,z-1.06,4.4,.09,stripe,-.007,.002);pad(x,z+1.06,4.4,.09,stripe,-.007,.002)
    for(const d of [-2.18,2.18])pad(x+d,z,.09,2.14,stripe,-.007,.002)
  }
  area([[285,305.7],[355,306.1],[359,310],[357.6,311.8],[342,311.9],[299,311.4],[285,310.3]],lawn,-.01)
  bend([[354,304.8],[387,305.1],[393.3,304.9],[396.4,307.7],[390,310.2],[360,309.6],[358,307.3]],road,-.009)
  area([[349,299.6],[353,296.1],[369,296.4],[370.8,300],[386,300],[389.7,295.8],
    [403,295],[423.5,297],[428,294.6],[429,299.5],[396,301],[351,301]],concrete,-.012).userData.surface={role:'apron'}
  bend([[351,300.5],[353.1,298.7],[353.85,296.4],[368.6,296.53],[369.5,298.8],[372,300.65]],road,-.008,1.3)
  roadLine([[389.5,297.2],[424.4,298]],2.5,road,-.008)
  const westWalkJoin=[258,312.1],brickWalkJoin=[301.4,314.38],eastWalkJoin=[389.3,315.8]
  const westBank=soften([[181.4,324.4],[187.7,320.3],[193.5,319.2],[214.5,319],[229,319],[239,317.7],[251,314.1],westWalkJoin],2.8)
  const canalNorth=soften([westWalkJoin,[268.5,309.1],[282,310.1],[288,311.86],[296,313.3],brickWalkJoin],3.2)
  // Offset the entire bank once so all four routes share the same mitres.
  const longBank=[brickWalkJoin,[307,314.53,3.92],[330,315.1,3.92],[359,315.3,3.92],[382,315.68,3.92],[...eastWalkJoin,1.67]]
  const eastBank=[eastWalkJoin,[396,314.6],[401,313.8],[406.3,313.8]]
  const bank=[...westBank,...canalNorth.slice(1),...longBank.slice(1),...eastBank.slice(1).map(p=>[...p,1.67])]
  const walk=area(band(bank,(w=3.12)=>w/2,(w=3.12)=>-w/2),brick,-.012)
  walk.userData.walkway=true
  const bridgeAxis=[...canalNorth.filter(([x])=>x<286),southFootbridge.at(-1),...canalNorth.filter(([x])=>x>293)]
  walk.userData.surface={role:'path',routes:[westBank,bridgeAxis,longBank,eastBank].map((points,i)=>({
    role:'path',points,width:i===3?1.67:3.12
  }))}
  const canalWalkJoin=[274,326.0275862069]
  area([[365,329.7],[411,330.5],[411,333],[365,332]],stone,-.013).userData.surface={role:'apron'}
  roadLine([canalWalkJoin,[278,325.2],[281,325.7],[296,328.9],[303,329.25],[327,329.46],
    [366,329.83],[387,330.05],[402,330.2],[410,330.4],[412,332.44]],2.47,concrete,-.013)
  roadLine([southFootbridge[1],canalWalkJoin,[277.2,326.8],[276.2,331.2]],2,stone,-.015)
  // Carry the complete diagonal deck width into the shared shore landing.
  const deck=southFootbridge.slice(0,2)
  area([band(deck,1.04)[1],band(deck,-1.04)[1],[274,324.72],[277.85,323.92],[280.6,326.7],
    ...soften([[279,326.7],[278.23,326.95],[277.2,331.4]],.65),[275.2,331],
    ...soften([[275.9,328.1],[276.1,327.85],[269.7,326.7]],.65)],stone,-.004).userData.surface={role:'apron'}
  area([[87,297],[119,297],[111,308],[111,319],[121,327],[87,327],[94,318],[94,310]],concrete,-.023).userData.surface={role:'apron'}
  // The bridge approaches and the walks on either side of the branch.
  const bridgeFork=[365.85,160.1]
  const bridgeWalk=soften([[334,162],[349,163],[363,162],bridgeFork],2.5)
  const bridgeTurn=soften([bridgeFork,[368.5,158.4],[368.9,156.5]],1.15)
  // The residence walk already supplies the west approach to this branch.
  roadLine([...bridgeWalk,...bridgeTurn.slice(1)],2.55,concrete,-.008,0,{
    points:[[346.59932763,162.8386574],...bridgeWalk.filter(([x])=>x>347),...bridgeTurn.slice(1)],generate:false})
  roadLine(soften([[368.9,131.5],[368.9,128],[370,126],[374,123]],1.75),3.5,stone,-.012)
  roadLine(soften([bridgeFork,[379,160.1],[390,162],[404,165],[410.78756143,168.87860653]],2.5),2.3,pave,-.014)
  const bridgeApron=soften([[367.15,156.5],[367.15,157.8],[365,158.95],[363.7,160.9],
    [364.9,162.4],[368.2,162.4],[370.3,161.2],[372.5,158.95],[370.65,158.95],[370.65,156.5]],1.32)
  area(bridgeApron,stone,-.004).userData.surface={role:'apron'}
  roadLine(soften([[425.4,148.2],[425.4,142],[429,135],[442,129],[458,127]],1.8),2.6,stone,-.012)
  roadLine(soften([[425.4,161.6],[425.4,166],[426,170],[428,179],[428,193.71766853]],1.8),2.6,stone,-.012)
  area([[424,179.5],[428,179],[429,190],[426,190]],stone,-.012).userData.surface={role:'apron'}
  roadLine([[397,165],[396,186],[397,204],[397,220],[399,236],[403,255],[403,283],[404,300]],2.8,pave,-.012)
  area([[397,234],[403,255],[403,261],[398,261],[397,251]],stone,-.012).userData.surface={role:'apron'}
  roadLine(soften([[398,261],[406,261],[408,264],[407,270],[403,272]],1.85),2.95,stone,-.009)
  roadLine(soften([[426.1,313.8],[429,313.8],[431,313],[435,311]],1.15),2.3,stone,-.008)
  // Leave the open ground around the research buildings unsealed.
  bend([[318,-243],[328,-251],[335,-258],[351,-263],[361,-263],[357,-254],[354,-247],
    [354,-242],[343,-240],[324,-241]],earth,-.035,2)
  bend([[380,-257],[389,-261],[407,-261],[418,-257],[421,-247],[402,-242],[388,-245]],earth,-.035,2)
  bend([[351,-233],[367,-237],[367,-244],[364,-250],[372,-251],[381,-246],[386,-241],[402,-240],
    [432,-235],[450,-234],[466,-231],[470,-224],[478,-220],[489,-212],[485,-202],[481,-202],
    [468,-210],[450,-214],[437,-217],[429,-229],[400,-235],[387,-235],[386,-228],
    [384.1,-219],[381,-219],[380,-231],[367,-227],[354,-229]],earth,-.034,2)
  roadLine([[284.96670059,-451.75832485],[296,-449],[313,-444],[321,-441.5]],2.62,stone,-.021,0,{role:'sidewalk',routes:[]})
  // Two aisles share a turning loop. Keep the river setback permeable.
  const yaw=Math.atan2(10,28),c=Math.cos(yaw),s=Math.sin(yaw)
  const bay=(u,v)=>[450+c*u+s*v,164-s*u+c*v]
  area(roundPaving([bay(-2,-6),bay(28,-6),bay(33,-3),[495,150.1],[508,147.6],[505,152.4],
    [494,159],[482,167],bay(27,16.5),bay(0,16.5),bay(-2,13)],2.6),concrete,-.022).userData.surface={role:'parking',id:'track-service-parking'}
  area([[519,147],[547,151],[552,173],[518,168]],road,-.023).userData.surface={role:'parking'}
  roadLine([[432,243],[453,253],[475,268],[499,284],[527,302]],4.1,concrete,-.017)
  area([[452,254],[507.7,291.4],[507.4,292.6],[485,278],[484.5,278.15],[474.9,271.8],
    [474,270.5],[452,255.85]],stone,-.017).userData.surface={role:'apron'}
  area([[526,290],[549,257],[562,261],[566,286],[557,299],[538,312]],concrete,-.021).userData.surface={role:'parking'}
  roadLine(soften([[450,164],[478,154],[494,152.1],[513,149],[528,155],[541,157],[549.5,156.7]],3.5),4.1,concrete,-.011,0,{role:'internal'})
  roadLine(soften([bay(0,11),bay(26,10.4),[482,164],[490,159],[503.5,150.55]],2),3.75,concrete,-.012,0,{use:'parking'})
  roadLine([[547.6,156.7],[555,157.2]],3.9,road,-.011,0,{use:'parking'})
  bend([[549,154],[553,154.85],[554.6,154.75],[555.6,153.95],[556.2,152.2],
    [558.6,152],[560,163],[558,163],[557,160.95],[555.25,159.45],[549,158.1]],road,-.011,1.5)
  for(const v of [-5.4,2.2,13.1]){
    const depth=3.15
    for(let i=0;i<=13;i++)pad(...bay(4+i*1.7,v+depth/2),.068,depth,stripe,yaw,.002)
    pad(...bay(15.05,v<0?v:v+depth),22.17,.068,stripe,yaw,.002)
  }
  area(roundPaving([bay(3.5,5.5),bay(26.6,5.5),bay(26.6,7.4),bay(3.5,8.9)],1.35),lawn,-.004)
  return [6,12,18,24].map(u=>bay(u,7.3-.032*u))
}
