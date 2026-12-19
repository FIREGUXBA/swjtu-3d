import * as T from 'three'
import {canvasMap} from '../kit.js'
import {floorHeight as level} from './layout.js'

const limestone='#dededb',edge='#9d9fa1',graphite='#78808a',metal='#b7c0c4',joint='#585e64'
const lintel=27.75,crown=32.2,crossbar=22.9,windowBase=25.03
const opening=22.3,outer=33.1,wingTop=19.15
// The freestanding entrance screen bows in the opposite direction to the
// curtain wall. All of the front-facing courses use this same shallow curve.
const front=x=>-26.42-.00172*x*x
const inside=x=>-24.55+.00638*x*x

function screen({box:B,block},{ribbon,slab,mist}){
  function band(left,right,base,top,depth,rows){
    const n=Math.round((right-left)/.91)
    const points=Array.from({length:n+1},(_,i)=>{
      const x=left+(right-left)*i/n
      return [x,front(x)]
    })
    slab([...points,...points.map(([x,z])=>[x,z+depth]).reverse()],top,top-base,limestone)
    for(const [x,z] of points)B(x,(base+top)/2,z,.017,top-base,.026,edge)
    for(let i=0;i<n;i+=4){
      const side=ribbon(...points[i],...points[Math.min(n,i+4)])
      for(let j=1;j<rows;j++)side.part(base+(top-base)*j/rows,.033,.042,edge,0,side.w+.01)
    }
  }
  band(-outer,outer,lintel,crown,1.16,4)
  band(-outer,outer,crossbar,windowBase,1.16,2)
  for(const s of [-1,1]){
    // A tall slit in each end wall continues above the lower beam.
    for(const [from,to] of [[opening,29.07],[29.92,outer]]){
      const l=s>0?from:-to,r=s>0?to:-from
      // Only the outer pier reaches the ground. The inner panel lands
      // on the projecting stone box, leaving a passage beneath its soffit.
      const pier=to===outer
      band(l,r,pier?0:wingTop,crossbar,1.16,pier?21:4)
      band(l,r,windowBase,lintel,1.16,3)
      if(pier)ribbon(l,front(l),r,front(r)).barrier(.58,1.16)
    }
    for(const x of [6.62,8.27]){
      const depth=1.46
      const z=front(x)-.067
      B(s*x,(level+lintel)/2,z+depth/2,.938,lintel-level,depth,limestone)
      block(s*x,z+depth/2,.938,depth)
      for(let j=1;j<20;j++){
        const y=level+(lintel-level)*j/20
        B(s*x,y,z+depth/2,.947,.029,depth+.018,edge)
      }
    }
  }
  // Open horizontal slots under a glazed canopy. The ends are entirely open
  // between the frame and the recessed hall, revealing the sky from below.
  for(let i=-10;i<=10;i++){
    const x=i*2.12,z=front(x)+1.16,back=inside(x)+.9
    B(x,lintel+.14,(z+back)/2,.48,1.08,back-z,'#999fa0')
    if(i===10)break
    const next=x+2.12,end=inside(next)+.9
    slab([[x,z],[next,front(next)+1.16],[next,end],[x,back]],lintel+.83,.07,mist)
    B(x+1.06,lintel+.72,(z+back)/2,2.13,.108,.085,metal)
    B(x+1.06,lintel+.59,(z+back)/2,.079,.15,back-z,metal)
  }
}

function signWing(kit,s,{glass,stainless}){
  const {box:B,sign,block}=kit
  // Stone box projecting over the ground-floor glazing. The ribbon window
  // is on the return facing the portico, not across the front of the sign.
  const x0=15.85,x1=29.06,z=-27.96,base=5.27,top=wingTop
  const width=x1-x0,cx=(x0+x1)/2
  const panel=new T.Shape(),dx=width/16,dy=(top-base)/14
  panel.moveTo(-width/2,base);panel.lineTo(width/2,base);panel.lineTo(width/2,top);panel.lineTo(-width/2,top);panel.closePath()
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x=(i+3.5)*dx*s,y=base+(3.5+j)*dy
    const hole=new T.Path()
    hole.moveTo(x-.15,y-.23);hole.lineTo(x-.15,y+.23);hole.lineTo(x+.15,y+.23);hole.lineTo(x+.15,y-.23);hole.closePath()
    panel.holes.push(hole)
  }
  const wall=new T.Mesh(new T.ExtrudeGeometry(panel,{depth:.44,bevelEnabled:false}),kit.mat(graphite))
  wall.position.set(s*cx,0,z);kit.group.add(wall)
  B(s*(cx+5*dx),10,z+.6,4.2,5.1,.13,'#262b30')
  for(let i=1;i<16;i++)B(s*(x0+dx*i),(base+top)/2,z,.015,top-base,.026,joint)
  for(let j=1;j<14;j++)B(s*cx,base+dy*j,z,width,.022,.03,joint)
  if(s<0)B(s*26.4,15.74,z-.032,2.13,2.31,.07,'#a9b2b3')
  else B(s*26.4,14.68,z-.032,.49,4.02,.07,glass[0])
  for(const [lo,hi] of [[base,12.13],[14.85,top]]){
    B(x0*s,(lo+hi)/2,-23.09,.39,hi-lo,9.62,graphite)
    for(let i=1;i<11;i++)B((x0-.195)*s,(lo+hi)/2,z+i*.88,.015,hi-lo,.017,joint)
    for(let y=lo+dy;y<hi;y+=dy)B((x0-.195)*s,y,-23.09,.017,.02,9.62,joint)
  }
  B(s*x0,13.49,-27.12,.39,2.72,1.57,graphite)
  for(let i=0;i<3;i++)B(s*(x0+.17),13.49,-24.98+i*2.68,.1,2.72,2.69,glass[0])
  for(let i=0;i<10;i++)B(s*(x0+.08),13.49,-27.84+i*1.03,.18,2.72,.064,metal)
  B(s*cx,top-.25,-22.42,width,.5,10.94,graphite)
  B(s*cx,base+.3,-22.42,width,.6,10.94,graphite)
  B(28.87*s,(base+top)/2,-22.42,.39,top-base,10.94,graphite)
  for(let i=0;i<=10;i++)B(s*x0,top+.48,-27.68+i*.88,.044,.97,.044,stainless)
  for(const y of [.31,.63,.96])B(x0*s,top+y,-23.28,.047,.049,8.84,stainless)
  for(let i=0;i<5;i++)B(s*(x0+width*(i+.5)/5),2.63,-24.57,width/5,5.26,.23,glass[0])
  block(s*cx,-24.57,width,.23)
  for(let i=0;i<=15;i++)B(s*(x0+i*width/15),2.66,-24.74,.054,5.31,.16,metal)
  for(const y of [.97,2.54,3.79,4.87])B(s*cx,y,-24.75,width,.086,.15,metal)
  B(s*cx,.48,-24.79,width,.96,.26,graphite)
  // Return the glazing to the curved wing at both ends of the window run.
  for(const [x,end] of [[x0,-21.55],[x1,-15.8]]){
    const depth=end+24.57
    block(s*x,end-depth/2,.22,depth)
    const n=Math.ceil(depth/2.64)
    for(let j=0;j<n;j++){
      B(s*x,2.63,end-(j+.5)*depth/n,.22,5.26,depth/n,glass[0])
      B(s*x,2.63,end-j*depth/n,.27,5.26,.086,metal)
    }
  }
  for(let i=0;i<6;i++){
    B(s*cx,.18+i*.077,-24.94,width,.042,.07,metal)
    const x=s*(x0+width*i/5)
    B(x,2.62,-24.78,.34,5.24,.46,graphite)
  }
  // Connect the box to the stair landing over the sheltered side passage.
  B(14.05*s,5.795,-25.18,3.6,1.05,5.56,graphite)
  B(14.05*s,6.83,-27.845,3.6,1.02,.23,graphite)
  for(let i=0;i<5;i++){
    B((12.45+i*.8)*s,7.42,-27.845,.046,.18,.046,stainless)
    B((12.45+i*.8)*s,6.30,-27.96,.015,2.04,.02,joint)
  }
  B(14.05*s,7.53,-27.845,3.6,.1,.105,stainless)
  if(s<0)return
  for(const [i,text] of [...'圖書館'].entries()){
    const y=16.64-2.71*i
    sign(text,17.81,y,z-.05,1.26,3.02,'#543e22',null,Math.PI)
    sign(text,17.77,y+.064,z-.14,1.26,3.02,'#ffdc83',null,Math.PI).material.name='馆名金字'
  }
  const label=canvasMap(512,162,c=>{
    c.fillStyle='#f5f1e9';c.font='bold 143px Arial, sans-serif';c.textAlign='center'
    c.fillText('Library',256,121,500)
  })
  const letters=new T.Mesh(new T.PlaneGeometry(3.66,1.55),new T.MeshStandardMaterial({map:label,alphaTest:.4,emissiveMap:label,emissive:0x444444}))
  letters.material.name='馆名银字'
  letters.position.set(18.52,7.64,z-.09);letters.rotation.y=Math.PI;kit.group.add(letters)
}

// Draw the badge as vector line work on a separate, raised shield. No
// photographs are loaded into the campus or embedded in the building export.
function shield({group,box:B}){
  const map=canvasMap(360,440,c=>{
    const blue='#133566',ivory='#eee9d9'
    function outline(){
      c.beginPath();c.moveTo(40,9);c.lineTo(320,9);c.quadraticCurveTo(322,41,355,47)
      c.lineTo(355,231);c.quadraticCurveTo(355,366,180,433)
      c.quadraticCurveTo(5,366,5,231);c.lineTo(5,47);c.quadraticCurveTo(38,41,40,9);c.closePath()
    }
    outline();c.fillStyle=ivory;c.fill();c.lineWidth=14;c.strokeStyle=blue;c.stroke()
    c.fillStyle=blue;c.fillRect(9,147,342,51);c.fillRect(158,196,44,221)
    c.fillRect(180,37,12,114);c.fillRect(190,37,105,55);c.fillRect(190,112,156,16)
    c.fillStyle=ivory;c.font='bold 32px "STKaiti",serif';c.textAlign='center';c.fillText('西 南 交 通 大 學',180,183,295)
    c.font='30px serif';c.fillText('山 唐',243,76);c.fillText('交',180,265);c.fillText('大',180,350)
    c.font='15px serif';c.fillText('1896',220,125)
    c.strokeStyle=blue;c.lineCap='round'
    function line(x,y,u,v,w){c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
    line(35,129,144,58,12);c.beginPath();c.moveTo(122,40);c.quadraticCurveTo(157,80,153,123);c.stroke()
    line(218,221,307,221,9);line(231,241,294,241,7)
    for(const x of [231,294])line(x,221,x,241,7)
    for(let i=-1;i<=1;i++)line(264,243,264+i*25,344-Math.abs(i)*14,5)
    c.beginPath();c.moveTo(91,342);c.bezierCurveTo(114,284,62,259,93,220);c.stroke()
    for(let i=0;i<4;i++)for(const s of [-1,1]){
      const y=242+i*26,x=90+s*(26+i*5)
      c.beginPath();c.moveTo(87,y);c.quadraticCurveTo(x,y-33,x+s*9,y-11);c.stroke()
      c.beginPath();c.ellipse(x,y-18,5,11,-s*.8,0,2*Math.PI);c.fillStyle=blue;c.fill()
    }
  })
  const mat=new T.MeshStandardMaterial({map,alphaTest:.4,roughness:.65,emissiveMap:map,emissive:0x555555})
  const emblem=new T.Mesh(new T.PlaneGeometry(1.67,3.47),mat)
  emblem.position.set(0,14.09,-21.62);emblem.rotation.y=Math.PI;group.add(emblem)
  B(0,13.73,-21.53,2.12,5.09,.12,'#856849')
}

export function buildEntrance(kit,materials){
  const {box:B,cylinder:C,block}=kit
  const {ribbon,glass,stainless,light}=materials
  screen(kit,materials)
  for(const s of [-1,1]){
    signWing(kit,s,materials)
    for(const [x,z,head] of [[5.78,-23.74,19.22],[5.05,-21.88,11.08]]){
      C(x*s,(level+head)/2,z,.39,.39,head-level,'#e9e8e1',24)
      C(x*s,level+.38,z,.401,.401,.76,joint,24)
      C(x*s,head-.17,z,.4,.4,.34,stainless,24)
      for(let y=level+.82;y<head-.5;y+=1.74)C(x*s,y,z,.394,.394,.024,edge,20)
      block(x*s,z,.8,.8)
    }
    B(11.96*s,11.52,-21.65,.26,12.74,.26,'#b13923')
    // Inset stone panel with a deep reveal on the return into the lobby.
    B(12.71*s,12.83,-23.68,.54,13.02,4.76,'#cec4b0')
    for(const d of [-1,1]){
      B(12.32*s,12.83,-23.68+d*2.09,.24,13.02,.58,'#cec4b0')
      B(12.32*s,12.83+d*5.73,-23.68,.24,1.56,3.6,'#cec4b0')
    }
    B(14.44*s,12.83,-19.16,2.98,13.02,.32,glass[1])
    for(const y of [9.1,12.12,15.14,18.16])B(14.44*s,y,-19.34,2.98,.08,.16,metal)
    B(14.44*s,5.795,-20.75,2.98,1.05,3.4,graphite)
    B(14.44*s,18.88,-21.34,2.98,.54,4.64,metal)
    B(11.98*s,12.91,-21.21,.18,13.17,.74,glass[1])
    B(12.41*s,12.83,-23.68,.062,9.94,3.6,'#a8a396')
    for(const d of [-1,1])B(12.19*s,17.12,-23.68+d*1.28,.24,.14,.43,joint)
  }
  // Curved stone spandrel, clerestory and glass in the recess behind the frame.
  const fascia=[]
  for(let i=-12;i<12;i++){
    const a=i*1.86,b=a+1.86,side=ribbon(a,inside(a),b,inside(b))
    const central=Math.abs(i+.5)<7
    if(central){
      fascia.push([a,inside(a)])
      side.part(20.65,3.42,.34,'#bac3c5',0,side.w+.04)
      for(const y of [20.08,21.22])side.part(y,.035,.032,joint,-.176)
      side.part(20.65,3.42,.026,joint,-.176,.019,0)
    }else{
      side.part(20.5,.85,.49,'#b8c0c1',-.15,side.w+.05)
    }
    const lo=central?22.36:wingTop
    side.part((lo+30.5)/2,30.5-lo,.19,central?'#3c515f':glass[3],.13,side.w+.04)
    for(const u of [0,.5])side.part((lo+30.5)/2,30.5-lo,.19,metal,.025,.036,u)
  }
  // Three by four actual ceiling pockets. Keep an air gap above the
  // bridge so the higher sightline from the lake still clears its roof.
  fascia.push([13.02,inside(13.02)])
  materials.slab([...fascia,[13.02,-17.96],[-13.02,-17.96]],20.11,.68,'#848c91')
  for(let i=-2;i<=2;i++)B(i*3.02,19.19,-21.12,.41,.48,6.32,limestone)
  for(let i=0;i<4;i++)B(0,19.19,-24.12+i*2,12.36,.48,.32,limestone)
  for(const s of [-1,1]){
    const rim=fascia.filter(([x])=>s*x>6).map(([x,z])=>[x,z+.05])
    if(s<0)rim.reverse()
    materials.slab([[6*s,inside(6)],...rim,[13.02*s,-17.96],[6*s,-17.96]],19.48,.53,'#d3d4ce')
  }
  B(0,16.34,-21.42,24.25,.28,.48,'#ae3428')
  for(let i=-9;i<=9;i++){
    B(i*1.26,15.11,-21.31,1.26,2.36,.24,i%3?'#485862':'#43535c')
    B(i*1.26,12.49,-21.31,1.26,2.88,.24,'#c2cdca')
    B(i*1.26+.63,13.68,-21.46,.043,5.24,.11,metal)
  }
  for(const y of [11.06,13.94,15.21,16.2])B(0,y,-21.45,24,.089,.15,edge)
  for(let i=-3;i<=3;i++)B(i*1.83,10.73,-20.36,.11,.07,2.01,light)
  B(0,9.42,-20.38,23.65,1.03,1.1,'#cacac1')
  for(let j=-10;j<=10;j++){
    B(j*1.11,9.42,-20.938,.015,1.01,.019,edge)
    B(j*1.11,10.32,-20.88,.042,.78,.052,stainless)
  }
  B(0,10.65,-20.88,23.58,.065,.071,stainless)
  shield(kit)
}
