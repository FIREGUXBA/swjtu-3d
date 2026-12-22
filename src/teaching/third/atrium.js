import * as T from 'three'
import {canvasMap,rng} from '../../kit.js'
import {METRES} from '../../scale.js'
import {thirdFinishes} from './finishes.js'
import {axis,hallWidth,lakeZ,partitionZ,pitStart,pitEnd,pitHalf,entryLevel,lowerLevel,passageStart,passageEnd} from './layout.js'

const rise=4.04, ceiling=20.5, half=hallWidth/2
const depth=partitionZ-lakeZ, midZ=(lakeZ+partitionZ)/2
const roofRise=2.5
const roofY=z=>ceiling+roofRise*(z-lakeZ)/depth
const first=-29.4, run=2.64, rest=1.18, last=first+run*3+rest*2
const frame='#39393c', bronze='#604332', graphite='#22242a'

// Three runs and two intermediate landings between each pair of galleries.
function stairRise(z){
  const d=z-first, section=Math.floor(d/(run+rest))
  return (section+Math.min(1,(d-section*(run+rest))/run))*rise/3
}

function atriumFloor(x,z,from=entryLevel){
  const u=Math.abs(x-axis)
  if(u>half || z<lakeZ || z>partitionZ)return null
  const level=T.MathUtils.clamp(Math.round((from-entryLevel)/rise),0,4)
  if(u<pitHalf && z>=pitStart && z<pitEnd){
    const t=Math.min(1,(z-pitStart)/8.4)
    return entryLevel+(lowerLevel-entryLevel)*t
  }
  if(u>=5.5 && u<=6.98 && z>first && z<last){
    const start=entryLevel+stairRise(z)
    return start+rise*T.MathUtils.clamp(Math.round((from-start)/rise),0,3)
  }
  // Upper walkways follow the U around the void, with a crosswalk at the rear.
  if(level && u<7.03 && z < -14.9){
    const landing=u>5.42 && ((level<4 && z>=first-rest && z<=first) || (z>=last && z<=last+rest))
    if(!landing)return null
  }
  return entryLevel+level*rise
}

function oak(){
  const random=rng(603)
  const map=canvasMap(512,512,c=>{
    c.fillStyle='#916c4d';c.fillRect(0,0,512,512)
    for(let i=0;i<4200;i++){
      c.fillStyle=random()<.5?'#ffe0a818':'#44210a14'
      c.fillRect(random()*512,random()*512,random()*2,random()*130)
    }
    for(let i=0;i<512;i+=128){
      c.fillStyle='#6b4832';c.fillRect(i,0,2,512)
      c.fillStyle='#dfb47d';c.fillRect(i+2,0,2,512)
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.MeshStandardMaterial({map,roughness:.57,emissiveMap:map,emissive:0x766e65})
}

// Lake elevation in the 23–32 s approach. A silver-framed opal curtain above
// clear entrance leaves, with the cantilever supported entirely from the wall.
function entrance({block},lake,{steel,clear,opal,doorGlass}){
  const {part,panel,landing,flight}=lake
  const pitch=hallWidth/30, canopy=6.7
  const black='#26252a'
  for(let i=0;i<=30;i++){
    const u=i*pitch, bottom=i>10&&i<20 ? 3.47 : entryLevel
    part(u,(bottom+ceiling)/2,.09,.043,ceiling-bottom,.145,steel)
    part(u,(bottom+ceiling)/2,.169,.016,ceiling-bottom,.014,frame)
    if(i===30)break
    const x=u+pitch/2
    if(i<13||i>=17){
      panel(x,2.095,.04,pitch,2.75,doorGlass)
      part(x,1.88,.058,pitch,.12,.013,'#94a5a6')
      part(x,.77,.058,pitch,.1,.07,frame)
    }
    panel(x,4.79,.04,pitch,2.64,i<3||i>=27?doorGlass:opal)
    part(x,6.38,.05,pitch,.56,.1,'#6c7375')
    for(let row=0;row<3;row++){
      const base=canopy+row*4.32
      const edge=(i===1||i===2||i===27||i===28)
      panel(x,base+1.66,.04,pitch,3.32,edge?doorGlass:opal)
      part(x,base+3.82,.038,pitch,1,.055,'#73828b')
      part(x,base+3.53,.074,pitch,.36,.025,steel)
    }
    part(x,20.08,.05,pitch,.84,.065,'#c7c8bf')
  }
  for(const y of [3.47,6.1,6.7,10.02,11.02,14.34,15.34,18.66,19.66,20.5]){
    part(half,y,.091,hallWidth,.066,.093,frame)
    part(half,y+.036,.143,hallWidth,.03,.02,steel)
  }
  part(half,3.53,.2,pitch*10+.19,.32,.28,black)
  for(const s of [-1,1]){
    block(axis+s*8.5*pitch,lakeZ,13*pitch,.16)
    part(half+s*5*pitch,2.1,.2,.12,2.76,.28,black)
    part(half+s*2*pitch,2.06,.16,.06,2.68,.11,black)
    part(half+s*3.5*pitch,1.85,.18,3*pitch,.13,.03,steel)
    for(const offset of [0,1])part(half+s*(9+offset)*pitch,2.02,.18,.025,.74,.032,steel)
  }
  part(half,.73,.04,pitch*4,.024,.32,black)
  part(half,canopy,1.36,hallWidth+.4,.065,2.72,clear)
  part(half,canopy-.06,2.72,hallWidth+.4,.095,.062,steel)
  for(let i=0;i<=30;i++){
    const x=i*pitch
    part(x,canopy-.17,1.38,.049,.23,2.55,frame)
    part(x,canopy-.294,1.38,.092,.035,2.55,steel)
    for(const d of [.36,1.4,2.55])part(x,canopy+.026,d,.084,.103,.075,steel)
  }
  landing(half,hallWidth,1.8,entryLevel)
  flight(half,hallWidth-1.4,1.8,5,entryLevel)
  const caution=canvasMap(128,64,c=>{
    c.fillStyle='#fada34';c.fillRect(0,0,128,64);c.fillStyle='#262426'
    for(let y=0;y<64;y++)c.fillRect(y, y,64,1)
  })
  caution.wrapS=T.RepeatWrapping;caution.repeat.x=103
  const tape=new T.MeshBasicMaterial({map:caution})
  part(half,entryLevel+.005,1.73,hallWidth-1.4,.009,.075,tape)
  part(half,entryLevel+.005,lakeZ-pitStart-.015,2*pitHalf,.009,.035,tape)
}

export function buildAtrium(kit,lake){
  const {box,block,cylinder,floor}=kit
  const finishes=thirdFinishes(),{clear,steel,roof}=finishes
  entrance(kit,lake,finishes)
  floor(atriumFloor)
  const wood=oak(),light=new T.MeshBasicMaterial({color:'#fff8e5'})
  const ivory=new T.MeshStandardMaterial({color:'#e4e0d3',emissive:'#807d72',roughness:.74})
  const slats=canvasMap(128,128,c=>{
    c.fillStyle='#281f19';c.fillRect(0,0,128,128)
    for(let i=0;i<128;i+=16){
      c.fillStyle='#705442';c.fillRect(i,0,10,128)
      c.fillStyle='#97745a';c.fillRect(i,0,2,128)
    }
  })
  slats.wrapS=slats.wrapT=T.RepeatWrapping
  const soffit=new T.MeshStandardMaterial({map:slats,emissiveMap:slats,emissive:0x686868})
  soffit.userData.tile=1.65
  const tile=canvasMap(256,256,c=>{
    c.fillStyle='#ece9df';c.fillRect(0,0,256,256)
    c.fillStyle='#b7b3ab';c.fillRect(0,0,1.6,256);c.fillRect(0,0,256,1.6)
  })
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  const porcelain=new T.MeshStandardMaterial({map:tile,roughness:.29,emissiveMap:tile,emissive:0x77746c})
  porcelain.userData.tile=METRES/1.2
  function deck(x,z,w,d,y){box(x,y-.11,z,w,.22,d,porcelain)}
  for(const m of [wood,ivory,porcelain])m.name='三教中庭'
  // The side of each flight is a continuous vertical wood panel. Shearing its
  // top and bottom together keeps the panel joints and landing ends plumb.
  function panel(x,y,z,w,h,d,m,slope=0){
    const b=box(x,y,z,w,h,d,m)
    if(!slope && m!==wood)return b
    const g=b.geometry=b.geometry.clone(),{position:p,uv,normal}=g.attributes
    for(let i=0;i<p.count;i++){
      const u=normal.getX(i)?z+p.getZ(i)*d:x+p.getX(i)*w
      uv.setXY(i,u/1.68,uv.getY(i))
      p.setY(i,p.getY(i)+p.getZ(i)*slope/h)
    }
    if(slope)g.computeVertexNormals()
    return b
  }
  function rail(x,y,z,w,d){
    const along=w>d,n=Math.ceil(Math.max(w,d)/1.25)
    box(x,y+.53,z,w,1.04,d,clear)
    box(x,y+1.06,z,w+.022,.055,d+.022,steel)
    for(let i=0;i<=n;i++)box(x+(along?w:0)*(i/n-.5),y+.52,z+(along?0:d)*(i/n-.5),.027,1.04,.027,steel)
  }
  const rearEdge=-14.9, rearDepth=partitionZ-rearEdge
  const pitMid=(pitStart+pitEnd)/2, pitDepth=pitEnd-pitStart
  deck(axis,(lakeZ+pitStart)/2,hallWidth,pitStart-lakeZ,entryLevel)
  deck(axis,(pitEnd+partitionZ)/2,hallWidth,partitionZ-pitEnd,entryLevel)
  deck(axis,pitMid,2*pitHalf,pitDepth,lowerLevel)
  for(const s of [-1,1]){
    deck(axis+s*(half+pitHalf)/2,pitMid,half-pitHalf,pitDepth,entryLevel)
    box(axis+s*(pitHalf+.04),-1.2,pitMid,.08,3.84,pitDepth,ivory)
    for(const [a,b] of s<0?[[lakeZ,passageStart],[passageEnd,partitionZ]]:[[lakeZ,partitionZ]]){
      box(axis+s*8.79,ceiling/2,(a+b)/2,.13,ceiling,b-a,ivory)
      block(axis+s*8.83,(a+b)/2,.22,b-a)
    }
    if(s<0)box(axis-8.79,(ceiling+3.8)/2,-13.2,.13,ceiling-3.8,passageEnd-passageStart,ivory)
    for(let j=0;j<5;j++){
      const z=pitEnd-.76-j*1.25
      box(axis+s*5.32,-1.72,z,.05,2.65,1.18,frame)
      for(const k of [-1,1])box(axis+s*5.28,-1.72,z+k*.28,.036,2.5,.51,j%2?'#555d63':'#394147')
    }
    box(axis+s*5.28,-.14,pitEnd-3.24,.17,.58,6.48,ivory)
    box(axis+s*5.24,-.48,pitEnd-3.24,.2,.08,6.48,steel)
    for(const z of [-33.35,-11.58]){
      panel(axis+s*4.75,1.16,z,1.05,.88,.55,wood)
      box(axis+s*4.75,1.86,z,1.05,.52,.55,clear)
      box(axis+s*4.75,1.61,z,1.05,.04,.55,ivory)
      for(let j=-2;j<=2;j++)cylinder(axis+s*4.75+j*.176,1.73,z,.063,.052,.21,j<0?'#be4033':ivory,10)
      block(axis+s*4.75,z,1.05,.55,0,2.12)
    }
  }
  // The two ground-floor aisles pass the cafe and open onto the inner court.
  const lintel=3.8,top=ceiling+roofRise,opening=1.84,back=6.8,jamb=half-back-opening
  box(axis,(lintel+top)/2,partitionZ-.09,hallWidth,top-lintel,.18,ivory)
  for(const [x,w] of [[axis,2*back],[axis-half+jamb/2,jamb],[axis+half-jamb/2,jamb]]){
    box(x,lintel/2,partitionZ+.36,w,lintel,1.08,ivory)
    block(x,partitionZ+.36,w,1.1)
  }
  for(const s of [-1,1]){
    const x=axis+s*(back+opening/2)
    for(const side of [-1,1])box(x+side*opening/2,2.26,partitionZ+.36,.09,3.08,1.1,frame)
    box(x,3.76,partitionZ+.36,opening,.08,1.1,frame)
    box(x,3.49,partitionZ+.88,opening,.5,.04,clear)
    box(x,3.23,partitionZ+.88,opening,.06,.08,frame)
  }
  box(axis,4.68,partitionZ+.45,hallWidth,1.78,.9,ivory)
  for(let i=-5;i<=5;i++){
    box(axis+i*1.22,2.26,-8.49,1.22,3.08,.04,frame)
    box(axis+i*1.22,2.25,-8.46,1.16,2.96,.02,i%3?'#47555a':'#606d70')
    box(axis+i*1.22,3.21,-8.45,1.2,.055,.04,frame)
  }
  for(const z of [lakeZ+.12,partitionZ-.23])box(axis,20.02,z,hallWidth,.092,.058,'#753736')
  box(axis,-1.2,pitEnd+.05,2*pitHalf,3.84,.1,ivory)
  // Broad stepped seating with shallow side aisles down to the screen.
  for(let i=0;i<12;i++){
    const y=entryLevel-i*.32, z=pitStart+i*.7
    panel(axis,y-.17,z+.35,8.34,.34,.7,wood)
    box(axis,y-.015,z+.69,8.34,.03,.02,bronze)
    for(const s of [-1,1])for(let k=0;k<2;k++){
      const x=axis+s*4.76
      box(x,y-.18-.16*k,z+.175+k*.35,1.18,.36,.35,wood)
      box(x,y+.004-.16*k,z+.32+k*.35,1.18,.008,.022,bronze)
    }
  }
  for(const s of [-1,1]){
    const x=axis+s*pitHalf
    panel(x,-.82,-25.8,.1,1.31,8.4,wood,-3.84)
    panel(x-s*.06,-.27,-25.8,.067,.09,8.4,bronze,-3.84)
    rail(x,entryLevel,-22.5,.034,14.96)
    block(x,pitMid,.07,pitDepth)
    const stair=axis+s*6.24
    block(stair+s*.72,(first+last)/2,.066,last-first)
    block(stair-s*.72,(first+last)/2,.066,last-first+2*rest)
    for(const z of [first-rest,last+rest])block(stair,z,1.52,.08)
  }
  const screenZ=pitEnd-.17
  box(axis,-.5,screenZ,8.68,4.54,.18,'#28272b')
  box(axis,-.5,screenZ-.1,8.54,4.39,.028,new T.MeshBasicMaterial({color:'#39383c'}))
  for(let i=-6;i<=6;i++)box(axis+i*.66,-2.94,screenZ,.645,.36,.18,'#8c8985')
  block(axis,pitEnd,2*pitHalf,.14)
  for(const s of [-1,1])rail(axis+s*4.83,entryLevel,pitEnd,.99,.035)

  // 58–62 s: four open galleries around a clear central volume.
  for(let level=0;level<=4;level++){
    const y=entryLevel+level*rise
    if(level){
      deck(axis,(partitionZ+rearEdge)/2,14.1,rearDepth,y)
      box(axis,y-.33,(partitionZ+rearEdge)/2,14.04,.09,rearDepth-.14,soffit)
      box(axis,y-.59,rearEdge,14.12,1.18,.14,ivory)
      box(axis,y-1.21,rearEdge,14.12,.065,.18,steel)
      box(axis,y-1.28,rearEdge+.08,14.12,.06,.13,graphite)
      rail(axis,y,rearEdge,14.1,.032)
      for(let i=-7;i<=7;i++){
        box(axis+i*1.09,y+1.34,partitionZ-.21,1.035,2.68,.05,i%4?'#737974':'#34373d')
        box(axis+i*1.09,y+2.13,partitionZ-.25,1.035,.055,.04,frame)
        if(i%2===0)box(axis+i*1.09,y+rise-.396,partitionZ-2.4,.033,.05,3.4,light)
      }
    }
    for(const s of [-1,1]){
      const sx=axis+s*7.91, edge=axis+s*7.03
      if(level){
        deck(sx,midZ,1.76,depth,y)
        box(sx,y-.33,midZ,1.72,.09,depth-.1,soffit)
        for(let j=0;j<9;j++)box(sx,y-.4,lakeZ+1.4+j*3,.81,.045,.041,light)
        box(edge,y-.59,(lakeZ+rearEdge)/2,.14,1.18,rearEdge-lakeZ,ivory)
        box(edge,y-1.21,(lakeZ+rearEdge)/2,.18,.065,rearEdge-lakeZ,steel)
        box(edge+s*.08,y-1.28,(lakeZ+rearEdge)/2,.13,.06,rearEdge-lakeZ,graphite)
        const spans=level===4?[[lakeZ,last]]:[[lakeZ,first-rest],[first,last]]
        for(const [a,b] of [...spans,[last+rest,rearEdge]])rail(edge,y,(a+b)/2,.03,b-a)
      }
      for(let i=0;i<15;i++){
        const z=lakeZ+1.04+i*1.77
        if(!level && s<0 && z+.75>passageStart && z-.75<passageEnd)continue
        box(axis+s*8.7,y+1.46,z,.063,2.47,1.5,frame)
        for(const k of [-1,1])box(axis+s*8.65,y+1.46,z+k*.356,.04,2.34,.67,i%3?'#485257':'#29333d')
        box(axis+s*8.614,y+2.08,z,.04,.048,1.44,graphite)
      }
      if(level===4)continue
      const stair=axis+s*6.24
      for(let j=0;j<3;j++){
        const z=first+j*(run+rest), bottom=y+j*rise/3
        for(let i=0;i<8;i++){
          box(stair,bottom+i*rise/24+.04,z+run*(i+.5)/8,1.48,.255,run/8,wood)
        }
        panel(stair,bottom+rise/6-.175,z+run/2,1.48,.19,run,ivory,rise/3)
        for(const side of [-1,1]){
          const x=stair+side*.72
          panel(x,bottom+rise/6+.39,z+run/2,.083,1.38,run,wood,rise/3)
          panel(x-side*.062,bottom+rise/6+.93,z+run/2,.044,.067,run,bronze,rise/3)
        }
      }
      for(let j=0;j<=3;j++){
        const z=first-rest/2+j*(run+rest), land=y+j*rise/3
        box(stair,land-.13,z,1.43,.26,rest,ivory)
        panel(stair-s*.72,land+.39,z,.083,1.38,rest,wood)
        if(j===0||j===3){
          panel(stair,land+.39,z+(j?1:-1)*rest/2,1.52,1.38,.08,wood)
          panel(stair-s*.66,land+.93,z,.044,.067,rest,bronze)
        }
        else panel(stair+s*.72,land+.39,z,.083,1.38,rest,wood)
      }
    }
  }

  // Slatted soffit, round air diffusers and counter behind the screen.
  for(let i=-44;i<=44;i++)box(axis+i*.185,3.68,-12.19,.074,.24,5.26,bronze)
  box(axis,3.51,-14.9,14.1,.44,.16,'#44362e')
  for(let i=-6;i<=6;i++){
    const x=axis+i*1.27
    cylinder(x,3.47,-14.97,.11,.11,.38,steel,16).rotation.x=Math.PI/2
    cylinder(x,3.47,-15.18,.078,.078,.045,graphite,16).rotation.x=Math.PI/2
  }
  panel(axis,1.25,-12.17,5.84,1.06,.64,wood)
  box(axis,1.82,-12.17,5.96,.1,.76,ivory)
  block(axis,-12.17,5.96,.76,0,2.23)
  for(let i=-3;i<=3;i++){
    const x=axis+i*.76
    box(x,2.64,-9.68,.733,.72,.09,i%2?'#714234':'#b18057')
    if(i%2){
      box(x,2.02,-12.18,.37,.32,.28,frame)
      box(x,2.2,-12.23,.35,.055,.26,steel)
      box(x,2.09,-12.33,.31,.089,.035,graphite)
    }else for(let j=-2;j<=2;j++){
      cylinder(x+j*.125,2,-12.18,.048,.041,.27,j%2?ivory:'#be4033',10)
    }
  }
  box(axis,2.89,-13.13,4.64,.82,.055,'#564b41')
  for(const s of [-1,1])box(axis+s*1.72,3.46,-13.13,.025,.42,.035,frame)
  const logo=canvasMap(768,128,ink=>{
    ink.font='bold 108px sans-serif';ink.fillStyle='#fff';ink.textAlign='center';ink.textBaseline='middle'
    ink.fillText('Cotti Coffee',384,66,740)
  })
  lake.panel(half,2.87,lakeZ+13.18,3.36,1.01,new T.MeshBasicMaterial({map:logo,alphaTest:.42,toneMapped:false}))
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=axis+s*(3.8+i*1.28)
    cylinder(x,1.46,-13.65,.43,.43,.065,ivory,12)
    cylinder(x,1.08,-13.65,.035,.059,.72,frame,8)
    for(const j of [-1,1]){
      box(x,1.16,-13.65+j*.56,.37,.08,.36,bronze)
      box(x,1.34,-13.65+j*.72,.37,.54,.06,wood)
      box(x,.92,-13.65+j*.56,.074,.45,.1,frame)
    }
    block(x,-13.65,.8,1.52,0,1.61)
  }

  // The building group converts vertical metres to campus units after batching.
  const angle=Math.atan2(roofRise,depth), seam=lakeZ+depth*2/3
  function pitched(x,z0,z1,w,h,offset,material){
    const z=(z0+z1)/2
    box(x,roofY(z)+offset,z,w,h,(z1-z0)/Math.cos(angle),material).rotation.x=-angle
  }
  pitched(axis,lakeZ-.15,seam,hallWidth+.1,.055,.07,finishes.doorGlass)
  pitched(axis,seam,partitionZ+.1,hallWidth+.1,.22,.11,roof)
  for(let i=0;i<=30;i++){
    const x=axis-half+i*hallWidth/30
    pitched(x,lakeZ-.15,seam,.043,.16,.06,steel)
    pitched(x,lakeZ-.15,seam,.016,.018,.145,frame)
  }
  for(let i=0;i<=12;i++){
    const z=lakeZ-.15+(seam-lakeZ+.15)*i/12
    box(axis,roofY(z)+.06,z,hallWidth+.1,i===12?.36:.19,.07,steel)
  }
  for(const s of [-1,1])pitched(axis+s*8.79,lakeZ,partitionZ,.13,roofRise,-roofRise/2,ivory)
  for(let i=-8;i<=8;i++){
    const x=axis+i*1.08
    pitched(x,seam,partitionZ,1.04,.04,-.02,ivory)
    if(i%2)continue
    pitched(x,lakeZ,partitionZ,.094,.29,-.16,graphite)
    for(let j=0;j<6;j++){
      const z=lakeZ+2.4+j*4.28
      cylinder(x,roofY(z)-.52,z,.02,.02,.55,frame,6)
      cylinder(x,roofY(z)-.85,z,.065,.146,.23,steel,10)
      cylinder(x,roofY(z)-.974,z,.13,.13,.03,light,10)
    }
  }
  for(let i=61;i<90;i++){
    const z=lakeZ+i*depth/90
    box(axis,roofY(z)-.055,z,17.72,.03,.019,'#bcb7ae')
  }
}
