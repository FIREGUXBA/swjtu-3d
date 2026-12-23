import {crest} from './identity.js'
import * as T from 'three'
import {canvasMap, rng} from './kit.js'
import {METRES} from './scale.js'

// Tianyouzhai, south group. The position comes from the campus plan. The
// model room combines the university's two 2025 bed prototypes, not a survey
// of a resident's room. References and distinctions in docs/modeling.md.
const PI=Math.PI, m=1/METRES
const white='#e9e7df', chalk='#faf8ef', steel='#a9b4b5', iron='#384147'
const walnut='#a9653f', maple='#dbad79', cedar='#c9905a', shadow='#303837'
const ocean='#2a6777', ink='#243951', wall='#e2e0d7', sage='#a6b8ad'
const brick='#b16751', top='#525961', blue='#296094'
const table=new Map()

function texture(name,w,h,draw,light=.05) {
  if(table.has(name)) return table.get(name)
  const map=canvasMap(w,h,draw)
  map.wrapS=map.wrapT=T.RepeatWrapping
  const material=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:light})
  table.set(name,material)
  return material
}

// Side elevation repeated in groups of four. Deep loggias alternate with
// narrow opening windows and ribbed steel screens for the outside AC units.
function balconyMap() {
  return texture('loggia',1024,1152,(ctx,w,h)=>{
    const r=rng(67)
    const rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b)}
    rect(0,0,w,h,brick)
    rect(0,0,w,192,top)
    for(let j=0;j<192;j++) {
      for(let k=-1;k<58;k++) rect(k*18+j%2*9,6*j,17,5.5,r()<.5?'#55210118':'#ffffff12')
    }
    for(let y=0;y<6;y++) for(let i=0;i<4;i++) {
      ctx.save()
      ctx.translate(256*i,192*y)
      const flip=i%2===1
      if(flip){ctx.translate(256,0);ctx.scale(-1,1)}
      rect(1,0,156,191,'#222d34')
      rect(12,12,135,168,'#455058')
      rect(32,30,86,149,'#1e2c3c')
      rect(35,33,37,140,'#617d83')
      rect(78,33,38,140,'#566774')
      rect(37,38,76,8,'#27344377')
      if(r()<.85) {
        const curtain=['#a7c2bd','#9e9f93','#828f82','#577a89'][Math.floor(r()*4)]
        rect(37,42,12+r()*36,120,curtain)
      }
      rect(14,4,120,25,'#08141e44')
      rect(194,34,43,109,'#dadad4')
      rect(197,37,37,62,'#55828a')
      rect(197,102,37,38,'#3d6269')
      rect(178,143,76,42,iron)
      for(let k=0;k<6;k++)rect(179,145+k*7,76,3,'#71777c')
      if (r()<.6) {
        rect(8,62,132,2,'#181e27')
        for(let k=0;k<3;k++) {
          const col=['#567c9b','#e4cdd4','#b8bdc4','#25445c','#986a5a'][Math.floor(5*r())]
          rect(17+36*k,64,28,35+r()*28,col)
          rect(19+36*k,67,3,35,'#fff1')
        }
      }
      rect(0,142,156,43,'#25282c33')
      for(let k=0;k<5;k++)rect(0,136+10*k,156,4,'#202a32')
      for(let k=0;k<5;k++)rect(3+37*k,132,3,56,'#26383c')
      rect(0,0,256,12,'#25232025')
      ctx.restore()
    }
  })
}

function scaledUV(obj,u,v) {
  const geo=obj.geometry=obj.geometry.clone(),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v)
  return obj
}

// A lightweight version for the neighboring residences. Each side shares
// one texture, and the slabs and vertical mullions stay readable at a distance.
export function balconies(q,x,z,len,side) {
  const edge=x+side*5.225
  const n=Math.round(len*METRES/4.3)
  scaledUV(q.box(edge+side*.1,10.5,z,.21,21,len-.18,balconyMap()),n/4,1)
  for(let j=0;j<=6;j++)q.box(edge+side*.22,.08+3.5*j,z,.6,.21,len,iron)
  for(let j=0;j<=n;j+=2)q.box(edge+side*.26,10.5,z+len*(j/n-.5),.52,21,.12,iron)
  for(const k of [-1,1]) {
    q.box(x,18.9,z+k*len*.5,10.64,4.22,.31,top)
    q.box(x,8.38,z+k*len*.5,10.57,16.77,.3,brick)
    for(let j=0;j<6;j++) {
      q.box(x,1.93+3.5*j,z+k*(len*.5+.168),2.49,1.74,.09,'#55747e')
      q.box(x,1.93+3.5*j,z+k*(len*.5+.23),.09,1.74,.046,steel)
    }
  }
}

function roomTextures() {
  const rand=rng(212)
  const wood=texture('oak boards',768,512,(c,w,h)=>{
    c.fillStyle='#987353';c.fillRect(0,0,w,h)
    for(let j=0;j<16;j++)for(let i=-1;i<4;i++){
      const x=i*192+j%2*96,y=j*32
      c.fillStyle=['#cb9d71','#d4a879','#d6ae81','#c99d78'][Math.floor(rand()*4)]
      c.fillRect(x+1,y+1,191,31)
      for(let k=0;k<39;k++){
        c.fillStyle=rand()<.6?'#753b1511':'#fff2bf22'
        c.fillRect(x+rand()*134,y+rand()*31,15+rand()*43,1)
      }
    }
  },.26)
  const tile=texture('dorm tiles',512,512,(c,w,h)=>{
    c.fillStyle='#d9d9d4';c.fillRect(0,0,w,h)
    for(let i=0;i<29000;i++){
      c.fillStyle=rand()<.46?'#6e73711a':'#fff8'
      c.fillRect(w*rand(),h*rand(),rand()*2,2)
    }
    c.strokeStyle='#a19f96'
    for(let i=0;i<8;i++)for(let j=0;j<8;j++)c.strokeRect(i*64,j*64,64,64)
  },.18)
  const peg=texture('dorm pegboard',512,128,c=>{
    c.fillStyle='#ebe7db';c.fillRect(0,0,512,128)
    c.fillStyle='#61574e'
    for(let i=0;i<40;i++)for(let j=0;j<8;j++)c.fillRect(5+i*13+(j%2)*6,j*16+3,3,7)
    for(const [x,y,color] of [[124,44,'#e1b133'],[357,91,'#b9543c'],[423,29,'#487168']]) {
      c.fillStyle=color;c.beginPath();c.arc(x,y,8,0,2*PI);c.fill()
    }
  },.27)
  const screen=texture('dorm laptop',384,240,(c,w,h)=>{
    const bg=c.createLinearGradient(0,0,0,h)
    bg.addColorStop(0,'#345f8e');bg.addColorStop(1,'#d3def0')
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    for(let j=0;j<4;j++){
      c.beginPath();c.moveTo(0,h)
      for(let x=0;x<=w;x+=8)c.lineTo(x,97+27*j+22*Math.sin(x*.027+j*5)+rand()*10)
      c.lineTo(w,h);c.fillStyle=['#e7f0f1','#96b9c7','#526b85','#2d4458'][j];c.fill()
    }
    for(let j=0;j<14;j++){c.fillStyle=['#6ca6ad','#f7cf77','#e5eff2'][j%3];c.fillRect(101+j*13,222,10,10)}
    c.fillStyle='#fff';c.font='bold 26px sans-serif';c.textAlign='center';c.fillText('SWJTU',192,58)
  },.81)
  const quilt=texture('dorm bedding',256,256,c=>{
    c.fillStyle='#c6d4de';c.fillRect(0,0,256,256)
    for(let j=0;j<16;j++){
      c.fillStyle='#4d7d9b30';c.fillRect(0,j*16,256,8);c.fillRect(j*16,0,8,256)
    }
  },.21)
  const bright=new T.MeshBasicMaterial({color:'#fffde6'})
  // A single atlas of room plates. Numbers are fictional for this model.
  const plates=texture('room numbers',1024,512,(c,w,h)=>{
    c.fillStyle=ocean;c.fillRect(0,0,w,h)
    c.font='bold 47px sans-serif';c.fillStyle=white;c.textAlign='center'
    for(let i=0;i<32;i++)c.fillText(String(i+101),128+i%4*256,46+Math.floor(i/4)*64)
  },.24)
  return {wood,tile,peg,screen,quilt,bright,plates}
}

// Local coordinates below are in meters. Z points down the hall into the
// building, X through the model room. Center of hall beside the room = 0,0.
function roomKit(q) {
  const X=x=>245+m*x, Z=z=>180+m*z
  const box=(x,y,z,w,h,d,c,r=0)=>q.box(X(x),y+.09,Z(z),w*m,h,d*m,c,r)
  const block=(x,z,w,d,r=0)=>q.block(X(x),Z(z),w*m,d*m,r)
  const solid=(x,y,z,w,h,d,c,r=0)=>{block(x,z,w,d,r);return box(x,y,z,w,h,d,c,r)}
  const text=(str,x,y,z,w,h,color,bg=null,r=0)=>{
    const label=q.sign(str,X(x),y+.09,Z(z),w,h,color,bg,r)
    label.scale.x=m
    return label
  }
  const pipe=(x,y,z,r1,r2,h,color,n=12)=>q.cylinder(X(x),y+.09,Z(z),r1*m,r2*m,h,color,n)
  function ball(x,y,z,rx,ry,rz,color) {
    const obj=new T.Mesh(new T.SphereGeometry(1,10,6),q.mat(color))
    obj.position.set(X(x),y+.09,Z(z))
    obj.scale.set(rx*m,ry,rz*m)
    q.group.add(obj)
    return obj
  }
  function pot(x,y,z,scale=1){
    const r=scale
    pipe(x,y+.11*r,z,.126*r,.09*r,.22*r,'#ce8459')
    pipe(x,y+.217*r,z,.113*r,.113*r,.014*r,'#493b2c')
    for(let i=0;i<7;i++){
      const a=2*PI*i/7
      const leaf=ball(x+r*Math.sin(a)*.086,y+r*(.29+i%3*.039),z+r*Math.cos(a)*.086,.044*r,.147*r,.036*r,i%2?'#64884b':'#396c45')
      leaf.rotation.order='YXZ'
      leaf.rotation.y=a
      leaf.rotation.x=.32+i%3*.14
    }
  }
  return {box,block,solid,text,pipe,ball,pot,...roomTextures()}
}

// The last occupied model room stays at the original origin. The upper
// storeys and the service corridor end at the shorter surveyed rear facade.
const frontWall=-27.48,rearWall=41.51
export function buildDorm(q) {
  const k=roomKit(q)
  const {box,solid,text}=k
  const middle=(frontWall+rearWall)/2,depth=rearWall-frontWall
  const floorEnd=180+(rearWall+.12)*m
  q.floor((x,z)=>x>=239.95&&x<=250.32&&z>=164.22&&z<=floorEnd ? .09 : null,[239.95,164.22,250.32,floorEnd])
  // The projecting entrance and rear ground floor extend beyond the
  // surveyed upper storeys. Keep their footprint and the room unchanged.
  box(.15,3.5,middle,17.94,.19,depth+.23,iron)
  const front=frontWall+2.17,rear=rearWall-1.57
  upperStoreys(k,front,rear)
  lobby(k)
  corridor(k)
  myRoom(k)
  // External window and grille runs behind and ahead of the open balcony.
  for(const [x,z,d] of [[-8.91,middle,depth],[9.18,-14.91,25.12],[9.18,(2.34+rearWall)/2,rearWall-2.34]]){
    scaledUV(box(x,1.76,z,.22,3.41,d,balconyMap()),Math.round(d/4.32)/4,1/6)
    for(let i=0;i<4;i++)box(x+Math.sign(x)*.16,.31+i*.205,z,.06,.037,d,iron)
    for(let i=0;i<d;i+=4.32)box(x+Math.sign(x)*.15,1.73,z-d/2+i,.25,3.46,.16,iron)
  }
  solid(-8.96,1.7,middle,.16,3.4,depth,top)
  cycleParking(k)
}

function upperStoreys({box,text},frontWall,rearWall){
  const middle=(frontWall+rearWall)/2,depth=rearWall-frontWall
  box(.15,12.25,middle,17.67,17.5,depth,brick)
  box(.15,19.32,middle,17.78,3.5,depth+.05,top)
  box(.15,21.1,middle,18.68,.26,depth+.59,iron)
  box(.15,21.27,middle,17.45,.15,depth-.48,'#a6a79e')
  for(const z of [-18,13,35.5]){
    box(0,22.4,z,5.43,2.2,5.8,top)
    box(0,23.57,z,6.04,.2,6.15,steel)
    for(let j=0;j<5;j++)box(0,22.18+j*.15,z-2.94,2.77,.065,.1,iron)
  }
  for(const a of [-1,1]) {
    const side=.14+a*8.96
    const bays=Math.floor(depth/4.34)
    const face=scaledUV(box(side,12.25,middle,.23,17.5,depth,balconyMap()),depth/17.36,5/6)
    // Trim the ground row from the five-storey texture at this elevation.
    const uv=face.geometry.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setY(j,uv.getY(j)+1/6)
    for(let i=0;i<=bays;i++)box(side+.13*a,12.22,frontWall+.02+i*depth/bays,.55,17.5,.123,iron)
    for(let f=1;f<=6;f++){
      box(side+.1*a,f*3.5,middle,.64,.19,depth+.16,iron)
      if(f===6)continue
      for(let j=0;j<4;j++)box(side+.28*a,f*3.5+.27+j*.213,middle,.06,.043,depth,iron)
    }
    for(let j=0;j<bays;j+=2){
      const z=frontWall+(j+.5)*depth/bays
      for(let f=1;f<6;f++){
        box(side+.24*a,f*3.5+.54,z,.59,.92,1.37,iron)
        for(let l=0;l<4;l++)box(side+.57*a,f*3.5+.28+l*.18,z,.09,.055,1.32,'#74818b')
      }
    }
    const front=a<0?frontWall:rearWall
    for(let j=1;j<6;j++) {
      box(.1,3.5*j+1.74,front,5.76,2.22,.21,'#527687')
      for(let i=-3;i<=3;i++)box(.1+i*.956,3.5*j+1.74,front+.117*a,.087,2.34,.09,iron)
      box(.1,3.5*j+2.39,front+.124*a,5.83,.067,.09,iron)
      box(.1,3.5*j+.63,front+.15*a,6.01,.14,.46,steel)
    }
    for(const x of [-3.32,3.32])box(x,12.16,front,.42,17.74,.55,top)
  }
  text('6',-6.05,13.3,frontWall-.05,3.7,3.6,white,null,PI)
  text('天  佑  斋',-6.05,10.85,frontWall-.06,4.2,.83,white,null,PI)
}

function cycleParking(k){
  const {box,solid}=k
  // Sheltered cycle parking, facing the avenue.
  for(const x of [6.5,-6.5]) {
    const z=-32
    box(x,2.5,z,4.55,.16,2.99,'#659aa0')
    for(const a of [-1,1])solid(x+1.98*a,1.25,z,.11,2.5,.14,iron)
    k.block(x,z,3.19,1.28)
    for(let i=0;i<4;i++){
      const u=x-1.27+i*.83
      for(const a of [-1,1])box(u,.43,z+a*.54,.067,.87,.064,steel)
      box(u,.84,z,.066,.084,1.12,steel)
    }
  }
}

function lobby(k) {
  const {box,solid,text,pot,tile,bright,pipe}=k
  scaledUV(box(0,-.061,-22.43,18,.12,10.47,tile),3,2)
  box(0,-.155,-31.96,18.9,.18,10.6,'#b3ae9f')
  box(0,-.019,-27.74,7.29,.038,1.14,'#97948b')
  box(0,3.37,-22.43,17.9,.21,10.47,white)
  box(0,3.42,-28.72,11.19,.25,3.88,iron)
  box(0,3.77,-30.6,11.19,.74,.25,top)
  text('天 佑 斋  ·  6 栋',0,3.8,-30.74,5.25,.61,'#ffedc7',null,PI)
  for (const a of [-1,1]) {
    solid(5.34*a,1.71,-27.41,7.21,3.42,.21,brick)
    solid(8.91*a,1.7,-22.43,.2,3.4,10.16,wall)
    solid(4.92*a,1.71,-29.57,.32,3.42,.32,iron)
    box(a*3.14,1.52,-27.54,2.76,2.87,.085,'#56727c')
    for(let i=0;i<4;i++)box(a*(1.76+i*.9),1.54,-27.62,.075,2.97,.092,steel)
    box(a*3.14,2.26,-27.64,2.85,.08,.11,steel)
    solid(a*1.78,1.23,-26.78,.13,2.46,1.2,iron)
    box(a*1.72,1.46,-26.78,.075,1.87,1.11,'#82a6a9')
    box(a*1.64,1.14,-26.37,.105,.56,.041,steel)
    for(const z of [-28.8,-25.49,-21.94,-18.1]) {
      box(a*2.47,3.25,z,1.56,.099,.36,steel)
      box(a*2.47,3.183,z,1.44,.045,.29,bright)
    }
    pot(a*2.74,0,-26.17,2.3)
    pot(a*5.98,-.08,-28.26,3.45)
    box(a*1.46,.009,-22.31,.088,.018,9.85,slateColor)
  }
  box(0,2.96,-27.45,3.59,.83,.21,iron)
  box(0,2.82,-27.57,3.34,.37,.06,'#738c8b')
  // Staff counter, notices and study benches.
  solid(-4.5,.53,-21.31,4.67,1.06,.72,walnut)
  solid(-2.48,.53,-20.01,.65,1.06,2.24,walnut)
  box(-4.5,1.086,-21.31,4.9,.092,.89,white)
  for(let j=0;j<32;j++)box(-6.69+j*.14,.55,-21.685,.048,.91,.051,maple)
  box(-4.31,.63,-21.73,2.56,.51,.06,walnut)
  text('公 寓 服 务 台',-4.31,.63,-21.78,2.25,.34,white,null,PI)
  box(-3.8,1.45,-21.34,.69,.4,.071,iron)
  box(-3.8,1.24,-21.34,.071,.27,.071,shadow)
  pot(-5.62,1.139,-21.26,1.1)
  // Individual parcel boxes, with inset pulls and individual tags.
  for(let j=0;j<9;j++)for(let i=0;i<5;i++){
    const x=2.86+j*.56,y=.29+i*.435
    solid(x,y,-17.71,.549,.425,.62,j%3?ocean:'#b59e79')
    box(x+.156,y,-18.026,.093,.095,.024,white)
    box(x+.144,y,-18.055,.055,.041,.038,iron)
  }
  text('自 助 寄 存',5.12,2.64,-17.46,2.2,.34,ocean,null,PI)
  solid(5.65,.34,-23.32,3.54,.68,.86,'#648e8e')
  box(5.65,.78,-23.61,3.54,.59,.29,'#799996')
  for(const x of [4.74,5.65,6.56])box(x,.644,-23.17,.87,.16,.67,'#89aca8')
  solid(5.7,.26,-21.46,2.36,.52,.79,maple)
  for(let i=0;i<4;i++)box(5.5,.55+i*.039,-21.45,.41,.036,.26,i%2?ochreColor:ocean,.17*i)
  pot(6.45,.52,-21.43,1.16)
  pipe(7.93,.55,-20.81,.32,.28,1.1,'#606e73')
  // Arrow faces arrivals. An opening further down the hall leads to the room.
  box(0,2.895,-17.41,2.66,.72,.22,ocean)
  box(0,2.61,-17.53,2.53,.018,.013,'#dca75c')
  text('↑  108   我的宿舍',0,2.92,-17.55,2.23,.34,white,null,PI)
  box(0,.018,-25.27,3.71,.036,1.78,ocean)
}

const slateColor='#788888',ochreColor='#b98747'
function corridor({box,solid,text,plates,tile,bright,block}) {
  // Ground floor service spine. Keep all door openings aligned with the
  // actual collision volumes; only the representative room is open.
  const z0=-17.23,z1=rearWall,zMid=(z0+z1)/2,len=z1-z0
  scaledUV(box(0,-.063,zMid,2.85,.126,len,tile),.5,len/5.11)
  box(0,3.31,zMid,2.9,.2,len,white)
  for(const a of [-1,1]) {
    const walls=a<0?[[z0,z1]]:[[z0,-2.34],[2.34,z1]]
    for(const [zA,zB] of walls){
      const at=(zA+zB)/2,d=zB-zA
      solid(a*5.08,1.71,at,7.53,3.42,d,wall)
      box(a*1.296,.52,at,.053,1.04,d,sage)
      box(a*1.263,1.095,at,.041,.11,d,ocean)
      box(a*1.238,.074,at,.057,.148,d,slateColor)
      box(a*5.08,1.718,z0-.043,7.54,3.44,.105,wall)
      box(a*5.08,1.718,z1+.039,7.54,3.44,.12,brick)
    }
    box(a*1.12,.007,zMid,.053,.014,len,slateColor)
    for(let j=-3;j*4.62<z1-1.4;j++){
      const at=j*4.62
      const label=(j+3)*2+(a<0?0:1)
      const x=a*1.253
      if(j!==0||a===-1){
        box(x,1.16,at,.15,2.32,1.25,iron)
        box(a*1.16,1.12,at,.063,2.24,1.11,'#866448')
        box(a*1.117,1.71,at,.04,.36,.58,'#abc2bd')
        box(a*1.101,1.042,at-.398,.043,.25,.097,iron)
        box(a*1.04,1.083,at-.345,.107,.038,.17,steel)
        const sign=box(a*1.193,1.614,at-.922,.064,.172,.48,plates,-a*PI/2)
        const uv=sign.geometry=sign.geometry.clone()
        const aUV=uv.attributes.uv
        for(let i=0;i<aUV.count;i++){
          aUV.setXY(i,(aUV.getX(i)+label%4)/4,(aUV.getY(i)+7-Math.floor(label/4))/8)
        }
      }
      if(a===1){
        box(0,3.16,at,.36,.08,1.94,steel)
        box(0,3.106,at,.31,.057,1.86,bright)
      }
    }
  }
  box(0,2.81,z1,2.8,.89,.12,iron)
  for(const a of [-1,1])box(a*1.17,1.2,z1,.25,2.4,.24,iron)
  // Wall-sized welcome poster is drawn in the scene rather than embedding
  // a copyrighted photograph in the build.
  text('竢实扬华    自强不息',-4.84,2.05,z0-.119,4.38,.64,blue,null,PI)
  box(0,2.84,-1.14,1.94,.5,.069,ocean)
  box(0,2.613,-1.14,1.94,.021,.073,'#e8ba70')
  text('← 108  我的宿舍',0,2.84,-1.19,1.76,.29,white,null,PI)
  text('我的宿舍  108 →',0,2.84,-1.09,1.76,.29,white)
  // A painted stripe ends at the doormat, with chevrons at the turn.
  box(.93,.007,-9.09,.043,.009,15.55,'#bd9054')
  for(let j=0;j<3;j++)for(const a of [-1,1])
    box(.3+j*.23,.008,.075*a,.044,.014,.186,ocean,-a*.71)
  // Service corner beside the model room.
  block(-1.04,1.31,.36,.5)
  box(-1.07,.529,1.31,.49,1.06,.52,white)
  box(-.825,.753,1.31,.058,.386,.394,iron)
  box(-.827,.54,1.31,.161,.047,.41,steel)
}

function myRoom(k) {
  const {box,solid,block,text,wood,bright,pot,pipe,tile}=k
  scaledUV(box(4.398,-.059,0,6.25,.121,4.73,wood),1.25,1.5)
  box(5.22,3.37,0,8.31,.24,4.81,white)
  for(const a of [-1,1]){
    solid(1.326,1.67,a*1.528,.18,3.34,1.646,white)
    box(1.306,1.18,a*.7,.23,2.36,.091,iron)
    box(1.209,.537,1.536*a,.051,1.062,1.61,sage)
    box(1.174,1.092,1.541*a,.05,.117,1.601,ocean)
    box(1.17,.074,1.537*a,.05,.148,1.605,slateColor)
    solid(5.31,1.67,a*2.319,8.07,3.34,.133,'#aeaba5')
    box(5.147,.088,a*2.243,7.488,.18,.068,iron)
    box(4.76,1.39,a*2.23,6.46,.098,.079,white)
    // Deep metal window reveal and transom, with a clear opening between.
    solid(7.415,.426,a*1.552,.158,.852,1.616,white)
    box(7.415,1.59,2.031*a,.158,3.19,.57,white)
    box(7.415,2.915,a*1.552,.158,.902,1.616,white)
    box(7.364,1.668,a*1.737,.105,1.678,.088,iron)
    box(7.364,1.667,a*1.217,.089,1.653,.056,iron)
    box(7.364,.858,a*1.217,.165,.067,1.052,iron)
    box(7.364,2.017,a*1.207,.118,.066,1.078,'#4e626c')
    box(7.345,1.214,.696*a,.17,2.441,.085,iron)
    box(7.31,2.445,1.276*a,.18,.087,1.163,iron)
    box(7.237,1.207,a*.696,.115,.229,.043,'#a5b0ab')
    for(const [i,bx] of [[0,2.971],[1,5.659]]) berth(k,bx,a,i)
    // Shared steel ladder between the two beds.
    for(const x of [4.105,4.514]){
      box(x,.968,a*1.084,.041,1.93,.055,white).rotation.x=a*.073
      box(x,.038,a*.959,.057,.073,.072,iron)
    }
    for(let i=0;i<6;i++)box(4.309,.26+i*.293,a*(.997+i*.037),.422,.038,.084,white)
    block(4.309,1.09*a,.47,.301)
    // A soft folded curtain at the outer bunk and hanging fabric.
    for(let j=0;j<8;j++){
      const x=6.471+.035*j
      const fabric=a<0?(j%2?'#bd8065':'#e6af83'):(j%2?'#9eaeb5':'#c8d7dc')
      box(x,2.396,a*(1.119+.024*Math.sin(3*j)),.043,1.057,.035,fabric)
    }
    box(5.72,2.968,1.118*a,2.181,.035,.035,steel)
    for(const x of [4.683,6.79])box(x,2.527,a*1.118,.028,.895,.035,steel)
  }
  box(1.324,2.799,0,.18,.986,1.445,white)
  box(1.306,2.326,0,.23,.1,1.49,iron)
  // The editable name fits the enamel inset over the door. It and the
  // sliding door are runtime meshes so changing them never requires a GLB.
  const brass='#e8bd77'
  box(1.209,2.604,0,.097,.387,1.375,walnut)
  box(1.16,2.604,0,.022,.355,1.334,brass)
  box(1.154,2.604,0,.012,.329,1.307,'#254950')
  for(const a of [-1,1]){
    k.ball(1.144,2.604,.622*a,.007,.013,.013,brass)
    box(1.174,1.156,.704*a,.036,2.309,.037,walnut)
  }
  box(1.192,1.66,-1.176,.109,.411,.653,walnut)
  box(1.135,1.66,-1.176,.018,.386,.625,brass)
  box(1.124,1.66,-1.176,.011,.36,.601,'#254950')
  text('108',1.114,1.708,-1.176,.484,.217,chalk,null,-PI/2)
  text('天 佑 斋   /   6 栋',1.114,1.561,-1.176,.474,.067,brass,null,-PI/2)
  for(const [x,z] of [[1.154,.849],[1.44,-.849]]){
    box(x,1.231,z,.041,.161,.13,steel)
    box(x+(x>1.3?1:-1)*.022,1.231,z,.009,.141,.113,iron)
  }
  box(1.493,2.311,.682,.149,.132,2.837,walnut)
  box(1.492,.01,.682,.07,.019,2.809,steel)
  box(.984,.011,0,.438,.02,1.209,'#364d50')
  for(let i=0;i<11;i++)box(.792+i*.038,.023,0,.012,.008,1.162,'#c59364')
  box(4.595,.01,0,3.733,.014,1.056,'#966449')
  box(4.595,.018,0,3.657,.009,.989,'#cb9361')
  box(4.595,.024,0,3.59,.006,.922,'#436b6c')
  for(const a of [-1,1]){
    box(4.595,.028,.391*a,3.437,.003,.018,'#cfa979')
    for(let i=0;i<7;i++)box(4.595+a*(1.712-.044*i),.028,0,.016,.003,.673,i%3?ocean:'#e9bd88')
  }
  box(7.417,2.977,0,.17,.638,1.501,wall)
  box(7.358,2.451,0,.131,.084,1.467,iron)
  box(7.358,2.65,0,.131,.051,1.467,iron)
  // Air conditioner and two warm white fixtures.
  box(7.203,2.93,.204,.302,.383,1.23,chalk)
  box(7.047,2.817,.213,.023,.082,1.073,'#505b60')
  for(let j=0;j<13;j++)box(7.034,2.817,-.28+.082*j,.011,.064,.006,'#77858a')
  box(7.048,2.968,-.246,.011,.101,.192,'#343c3f')
  text('SWJTU',7.046,2.975,.516,.152,.039,'#4a6f7a',null,-PI/2)
  // Curtain guides on the two side lights leave access to the balcony.
  for(const a of [-1,1]){
    box(7.148,2.588,1.279*a,.047,.038,1.318,walnut)
    for(const u of [.677,1.881]){
      box(7.254,2.588,u*a,.247,.046,.041,walnut)
      k.ball(7.147,2.588,u*a,.038,.036,.043,brass)
    }
  }
  for(const x of [2.95,5.73]) {
    box(x,3.174,0,1.354,.11,.24,white)
    box(x,3.103,0,1.317,.054,.216,bright)
  }
  // Open balcony, guardrail, drying rack, sink and mirror.
  scaledUV(box(8.394,-.051,0,1.771,.098,4.659,tile),.4,1)
  block(9.197,0,.165,4.618)
  box(9.183,.099,0,.188,.2,4.569,iron)
  for (let i=0;i<5;i++)box(9.183,.32+i*.198,0,.067,.053,4.565,iron)
  for (let i=0;i<8;i++)box(9.183,.59,-2.239+.64*i,.053,1.138,.051,iron)
  box(9.189,1.172,0,.084,.064,4.583,iron)
  solid(8.282,.417,-1.883,1.315,.814,.568,white)
  box(8.282,.864,-1.883,1.392,.095,.663,stoneColor)
  box(8.303,.914,-1.852,.687,.027,.391,'#abd0d3')
  pipe(8.302,1.023,-2.093,.02,.022,.253,steel)
  box(8.302,1.15,-2.015,.044,.047,.18,steel)
  box(8.278,1.71,-2.239,1.29,.975,.062,steel)
  box(8.278,1.71,-2.196,1.221,.91,.039,'#a9c1c3')
  for(let i=0;i<3;i++)pipe(7.751+i*.111,.987,-1.95,.033,.042,.146+i*.03,[ocean,white,'#e19277'][i])
  pipe(8.548,.197,1.622,.268,.193,.387,blue)
  pipe(8.548,.39,1.622,.234,.223,.027,'#123e58')
  block(8.548,1.622,.56,.56)
  pot(8.59,0,.965,1.17)
  box(8.71,2.58,0,.033,.034,4.451,steel)
  for(const z of [-1.92,1.92])pipe(8.713,2.921,z,.017,.017,.682,steel,8)
  for(const [z,color] of [[1.722,'#84aebf'],[1.196,'#e2b395']]){
    box(8.712,2.076,z,.059,.989,.394,color)
    for(let i=0;i<2;i++)box(8.673,1.702+i*.08,z,.04,.016,.398,white)
  }
}

const stoneColor='#d4cabc'
function berth(k,x,a,i) {
  const {box,block,pipe,ball,text,quilt,screen,peg,bright,pot}=k
  const mine=a===-1&&i===1
  const s=i?1:-1, z=a*1.7
  const cabinet=x-s*.769, desk=x+s*.263
  const varnish=a===-1?maple:white
  const edge=a===-1?cedar:'#cecec9'
  const linen=i?(a>0?'#b1c4bf':'#d89768'):(a>0?quilt:'#d6b198')
  // White metal frame with safety rails and wood-grain fascia.
  block(x,z,2.11,1.083)
  for(const u of [-1.042,1.042])for(const b of [-.505,.505])box(x+u,.968,z+b,.057,1.934,.061,white)
  box(x,1.77,z,2.131,.085,1.101,white)
  for(let u=0;u<7;u++)box(x-.908+u*.3,1.7,z,.051,.067,1.014,steel)
  box(x,1.823,a*1.15,2.117,.241,.074,varnish)
  box(x,2.136,a*1.15,2.048,.048,.042,white)
  for(const u of [-1,0,1])box(x+u,2.025,a*1.15,.046,.238,.049,white)
  if(a<0){
    text('西南交通大学',x+.072,1.827,-1.107,.76,.13,blue)
    text('SOUTHWEST  JIAOTONG  UNIVERSITY',x+.072,1.763,-1.106,.737,.033,blue)
    box(x-.405,1.818,-1.104,.138,.154,.009,crest('#dcba87'))
  }
  box(x,1.91,z,2.02,.145,.951,linen)
  box(x+s*.59,2.016,z,.52,.125,.816,chalk)
  ball(x+s*.597,2.068,z,.245,.079,.389,chalk)
  for(let j=0;j<3;j++)box(x-s*.609,2.028+.072*j,z,.636-j*.019,.076,.813,linen)
  box(x-s*.71,2.273,z,.327,.217,.501,i?'#708b96':'#dbb8ad')
  // Wardrobe, L-shaped desktop, cabinet and pegboard.
  box(cabinet,.866,z,.507,1.724,.986,varnish)
  box(cabinet,.681,a*1.188,.463,1.17,.034,white)
  box(cabinet,1.469,a*1.188,.463,.36,.034,white)
  box(cabinet+.131*s,.922,a*1.161,.022,.146,.023,iron)
  box(cabinet+.131*s,1.475,a*1.161,.022,.098,.023,iron)
  box(desk,.759,a*1.865,1.544,.055,.651,maple)
  box(desk+s*.592,.757,a*1.39,.346,.051,.321,maple)
  box(desk+s*.56,.376,a*1.779,.412,.747,.772,white)
  for(let j=0;j<3;j++) {
    box(desk+s*.56,.166+j*.221,a*1.38,.391,.207,.026,varnish)
    box(desk+s*.56,.192+j*.221,a*1.354,.109,.019,.031,steel)
  }
  box(desk,1.247,a*2.172,1.49,.913,.056,'#a29180')
  box(desk,1.259,a*2.132,1.458,.367,.051,peg)
  box(desk,1.457,a*2.006,1.526,.044,.356,edge)
  box(desk,1.426,a*1.932,.571,.019,.059,mine?iron:bright)
  box(desk+s*.567,1.25,a*1.85,.354,.037,.652,maple)
  box(desk+s*.763,1.235,a*1.84,.042,.914,.657,varnish)
  const books=[ocean,white,'#bb614e','#c9954b',ink,white,'#78937d']
  for(let j=0;j<8;j++){
    const h=.143+((j+i)%4)*.018
    box(desk-s*.63+j*s*.048,1.486+h/2,a*1.948,.044,h,.151,books[(i+j+(a===1?2:0))%7])
    box(desk-s*.63+j*s*.048,1.523,a*1.867,.034,.011,.012,maple)
  }
  for(let j=0;j<3;j++)box(desk+s*.556,1.284+j*.04,a*1.773,.28,.035,.185,books[j+i],j*.093)
  // Books, laptop and task lamp create small-scale cues at eye level.
  const laptop=desk-s*.159
  if(i===0 || a===-1){
    box(laptop,.804,a*1.783,.386,.023,.249,steel)
    box(laptop,.818,a*1.824,.348,.009,.137,iron)
    box(laptop,.818,a*1.695,.113,.009,.067,'#909695')
    if(mine) {
      decorateDesk(k)
    } else {
      const lid=box(laptop,.931,a*1.951,.382,.246,.021,iron)
      lid.rotation.x=a*.137
      const display=box(laptop,.931,a*1.932,.367,.217,.012,screen,a>0?PI:0)
      display.rotation.order='YXZ'
      display.rotation.x=.137*-1
    }
  } else {
    box(laptop,.815,a*1.836,.422,.048,.29,chalk,-.15)
    box(laptop+.07,.844,a*1.84,.012,.011,.2,blue,.4)
  }
  const lamp=desk-s*.547
  pipe(lamp,.809,a*1.849,.092,.108,.052,mine?ocean:steel)
  pipe(lamp,.995,a*1.849,.014,.014,.397,iron)
  box(lamp+s*.092,1.196,a*1.849,.195,.022,.029,iron)
  if(mine){
    pipe(lamp+s*.178,1.204,a*1.849,.03,.044,.021,ocean)
    pipe(lamp,.837,a*1.789,.017,.017,.01,'#d99c5a')
  }else{
    pipe(lamp+s*.178,1.16,a*1.849,.041,.081,.087,white)
    pipe(lamp+s*.178,1.116,a*1.849,.077,.077,.019,bright)
  }
  if(i)pot(desk+s*.531,.79,a*1.558,.7)
  else {
    pipe(desk+s*.491,.881,a*1.632,.047,.044,.188,blue)
    pipe(desk+s*.491,.97,a*1.632,.043,.043,.024,steel)
  }
  const chair=desk-s*.118,seatColor=i?'#608791':'#809cb1'
  block(chair,a*1.287,.476,.418)
  box(chair,.468,a*1.301,.456,.061,.45,seatColor)
  box(chair,.683,a*1.079,.45,.401,.067,seatColor).rotation.x=-a*.096
  for(let j=-1;j<=1;j+=2)for(let r=-1;r<=1;r+=2) {
    const rx=chair+.189*j,rz=a*1.301+.189*r
    pipe(rx,.228,rz,.014,.013,.456,steel,7)
    pipe(rx,.027,rz,.018,.018,.048,iron,7)
  }
}

function decorateDesk({box,ball,pipe,text}) {
  // The base and peripherals stay on the desk when the laptop is closed.
  const keys=texture('108 keyboard',768,264,c=>{
    c.fillStyle='#252c34';c.fillRect(0,0,768,264)
    c.font='bold 16px sans-serif';c.textAlign='center'
    const rows=['1234567890-+=','QWERTYUIOP[]','ASDFGHJKL;','ZXCVBNM,./']
    for(const [i,row] of rows.entries()){
      const y=i*52+4,start=124-i%2*24-(row.length-10)*23
      c.fillStyle='#52616d'
      c.fillRect(6,y,start-11,46)
      c.fillRect(start+row.length*52,y,761-start-row.length*52,46)
      for(let j=0;j<row.length;j++){
        const x=start+j*52
        c.fillStyle='#455560';c.fillRect(x,y,47,46)
        c.fillStyle='#faf5e7';c.fillText(row[j],x+23,y+30)
      }
    }
    c.fillStyle='#52616d'
    for(let i=0;i<13;i++)c.fillRect(i*58+9,212,54,44)
    c.fillRect(183,212,286,44)
  },.4)
  box(5.763,.823,-1.824,.344,.0018,.133,keys)
  box(5.763,.823,-1.695,.106,.0018,.062,'#bdc7c9')
  box(5.763,.8,-1.656,.078,.006,.003,iron)
  box(6.136,.79,-1.773,.265,.006,.309,'#34535b')
  box(6.137,.794,-1.635,.219,.002,.005,'#e5af61')
  ball(6.136,.803,-1.784,.04,.017,.068,ink)
  ball(6.136,.814,-1.785,.039,.023,.065,chalk)
  box(6.136,.835,-1.812,.002,.002,.039,iron)
  ball(6.136,.838,-1.801,.005,.006,.013,iron)
  // Cup, colored pencils and small notebooks tucked into the side shelf.
  pipe(6.481,.851,-1.87,.052,.046,.122,ocean)
  pipe(6.481,.913,-1.87,.049,.049,.005,ink)
  for(let j=0;j<5;j++){
    const y=.93+j%3*.013, x=6.449+j*.014
    pipe(x,y,-1.87+.011*Math.sin(j*2),.005,.005,.134,[walnut,chalk,blue,cedar,ink][j],6)
  }
  for(let i=0;i<3;i++)box(6.441,.799+.026*i,-2.034,.232,.025,.117,[blue,chalk,walnut][i])
  // A little desk calendar and notes on the pegboard, below the photo wall.
  box(6.166,.837,-2.025,.188,.1,.019,chalk).rotation.x=-.15
  box(6.166,.884,-2.034,.188,.016,.022,'#ae4a34')
  text('1 8 9 6',6.166,.837,-2.001,.13,.048,iron)
  for(let i=0;i<3;i++){
    const u=5.683+i*.183,y=1.304+.022*Math.sin(i*4)
    box(u,y,-2.101,.135,.131,.005,['#efb678','#cfe3d2','#eac77e'][i]).rotation.z=(i-1)*.052
    ball(u,y+.052,-2.094,.009,.009,.005,i?ocean:'#c75141')
    for(let j=0;j<3;j++)box(u-.009,y+.017-.022*j,-2.096,.091-.016*j,.004,.002,'#846753')
  }
  for(let i=0;i<4;i++)box(6.01,1.499+.043*i,-1.982,.281,.042,.171,[white,ocean,cedar,ink][i],i*.042)
  // Throw with a woven border and a bear tucked against the pillow.
  box(5.299,2.172,-1.694,.213,.029,.827,'#557e80')
  box(5.299,2.085,-1.279,.213,.19,.024,'#557e80')
  for(const x of [5.22,5.242,5.356,5.378]) {
    box(x,2.188,-1.694,.008,.004,.83,'#f7e4c3')
    box(x,2.086,-1.265,.008,.19,.004,'#f7e4c3')
  }
  const fur='#b77246', honey='#f2c995'
  ball(6.178,2.233,-1.552,.101,.121,.101,fur)
  ball(6.178,2.365,-1.52,.141,.127,.122,fur)
  for(const sign of [-1,1]) {
    ball(6.178+sign*.105,2.458,-1.52,.056,.055,.043,fur)
    ball(6.178+sign*.105,2.458,-1.493,.034,.035,.022,honey)
    ball(6.178+sign*.048,2.384,-1.41,.012,.014,.009,shadow)
    ball(6.178+sign*.086,2.183,-1.463,.052,.051,.071,fur)
  }
  ball(6.178,2.332,-1.409,.062,.043,.033,honey)
  ball(6.178,2.345,-1.376,.02,.014,.013,shadow)
  pipe(6.178,2.273,-1.53,.107,.111,.036,'#913b2c')
}
