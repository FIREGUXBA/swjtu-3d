import * as T from 'three'
import { canvasMap, rng } from './kit.js'
import { grade, METRES } from './scale.js'

// Reference photographs and distinctions between old and renovated features
// are recorded in docs/modeling.md. Coordinates match residence().
const pi=Math.PI
const cream='#ede6d6', tile='#d7d4c8', steel='#a7b3b4', brown='#7f432e'
const teal='#31565b', gray='#505f60', white='#f5f1e7', clay='#ad6349'
const oak='#c69562', gold='#d3a050', green='#486d55', pepper='#af3f27'
const M=1/METRES  // horizontal metres in campus units, vertical dimensions remain metres

function printed(w,h,draw,brightness=.1) {
  const map=canvasMap(w,h,draw)
  return new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:brightness,roughness:.54})
}

function glazing() {
  // Bake a soft reflection of the opposite Tianyouzhai wings into the glass.
  // The central opening and lower panes are separate, transparent geometry.
  return printed(1536,512,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#78acb8')
    sky.addColorStop(.38,'#92c2c7')
    sky.addColorStop(.67,'#649198')
    sky.addColorStop(1,'#204a53')
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    const random=rng(2025)
    for(let wing=0;wing<2;wing++) {
      c.save()
      c.translate(wing*w,0)
      c.scale(wing?-1:1,1)
      for(let i=0;i<19;i++) {
        const x=i*39, y=139+.5*Math.abs(x-215)
        c.fillStyle=i<6?'#43676b88':'#325c6377'
        c.fillRect(x,y,40,h-y)
        for(let j=0;j<6;j++){
          c.fillStyle='#c3d7c539'
          c.fillRect(x,y+j*46,39,6)
          c.fillStyle=random()>.5?'#25454e63':'#19414846'
          c.fillRect(x+3,y+11+j*46,29,25)
        }
      }
      c.restore()
    }
    for(let i=0;i<32;i++) {
      c.fillStyle=i%3===0?'#173c5310':'#e4e5dd09'
      c.fillRect(i*48,0,48,h)
      c.fillStyle='#24434e'
      c.fillRect(i*48,0,2,h)
    }
    for(let i=1;i<9;i++) {
      c.fillStyle='#203e48'
      c.fillRect(0,i*57,w,2)
    }
  },.19)
}

const windows=[
  ['蒸点','鲜肉包','红糖馒头','养生粗粮'],
  ['风味面食','牛肉面','红油抄手','砂锅米线'],
  ['川味小炒','糖醋里脊','椒盐排骨','紫苏牛柳'],
  ['家常菜','芙蓉蒸蛋','蒜蓉时蔬','红烧肉'],
  ['特色套饭','粉蒸双拼','剁椒鸡','蜀香带鱼'],
  ['汤品','萝卜老鸭汤','紫菜蛋花汤','绿豆汤']
]

// A single board texture contains all six headers and menus, and is shared
// across the full serving line. No claim is made about present-day prices.
function overhead() {
  return printed(3072,206,(c,w,h)=>{
    for(let i=0;i<6;i++) {
      const [title,...dishes]=windows[i]
      const x=(5-i)*512
      c.fillStyle='#1d3333'
      c.fillRect(x,0,512,h)
      c.fillStyle=[green,'#844131','#315457'][i%3]
      c.fillRect(x+6,4,500,h-8)
      c.fillStyle='#f8e2b7'
      c.beginPath()
      c.arc(x+66,58,35,0,2*pi)
      c.fill()
      c.font='bold 38px serif'
      c.textAlign='center'
      c.fillStyle='#1e383c'
      c.fillText('0'+(6-i),x+66,70)
      c.fillStyle='#ffeed0'
      c.font='bold 61px "Microsoft YaHei", sans-serif'
      c.fillText(title.split('').join(' '),x+292,83,376)
      c.fillStyle='#f9eed6'
      c.fillRect(x+21,112,470,73)
      c.fillStyle='#4a3729'
      c.font='bold 25px "Microsoft YaHei", sans-serif'
      dishes.forEach((dish,j)=>c.fillText(dish,x+101+j*155,157,149))
    }
  },.6)
}

function floorTiles() {
  const mat=printed(768,768,(c,w,h)=>{
    const random=rng(83)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++) {
      c.fillStyle='#aaa28d'
      c.fillRect(i*96,j*96,96,96)
      c.fillStyle=random()>.4?'#e0dacc':'#e8e0d0'
      c.fillRect(i*96,j*96,95,95)
    }
    for(let i=0;i<7200;i++){
      c.fillStyle=i%2?'#a47d632c':'#ffffff5a'
      c.fillRect(random()*w,random()*h,random()*2+1,random()*2+1)
    }
  },.047)
  mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping
  mat.map.repeat.set(7,5)
  return mat
}

// Coordinates of the main roof and the foot of the approach lane.
export const diningLocations={
  第一食堂:{x:335.28,z:281.11,width:37.83,depth:1.025,walk:[334,263,335.28,3,273]},
  第二食堂:{x:257.5,z:274.38,walk:[256,257,257.5,3,270]},
  第三食堂:{x:186,z:285,width:32.6,depth:1},
  第四食堂:{x:-197.03,z:274.95,width:37.3,depth:1.215,walk:[-197,254,-197.03,3,260]},
  第五食堂:{x:-319.15,z:266.76,width:28.12,depth:.94,walk:[-319.15,250.9,-319.15,3,258]},
}

function hallKit(q,x0,z0,depth) {
  // This adapter keeps every floor and obstacle in the district's local grid.
  const B=(x,y,z,w,h,d,m,a=0)=>q.box(x0+x,y,z0+z*depth,w,h,d*depth,m,a)
  const C=(x,y,z,...p)=>q.cylinder(x0+x,y,z0+z*depth,...p)
  const stop=(x,z,w,d,a=0)=>q.block(x0+x,z0+z*depth,w,d*depth,a)
  const text=(a,x,y,z,w,h,col,bg=null,r=pi)=>q.sign(a,x0+x,y,z0+z*depth,w,h,col,bg,r)
  function segment(x0,z0,x1,z1) {
    const dx=x1-x0,dz=(z1-z0)*depth,len=Math.hypot(dx,dz),a=-Math.atan2(dz,dx)
    const xy=(t,n)=>[x0+dx*t+dz*n/len,z0+(dz*t-dx*n/len)/depth]
    function strip(y,h,d,m,n=0,w=len,t=.5){
      const [x,z]=xy(t,n)
      return B(x,y,z,w,h,d/depth,m,a)
    }
    function barrier(){const [x,z]=xy(.5,0);stop(x,z,len,.14/depth,a)}
    return {strip,barrier,len}
  }
  function landing(){
    // Ease the 10 cm entrance rise over 2.66 m. Stop the landing at the indoor tile edge.
    const toe=z0-13.32,run=1.5,rise=.1-grade
    const ramp=B(0,grade,-13.32+run/2,20.92,1,run,'#c3b9a9')
    ramp.geometry=ramp.geometry.clone()
    const p=ramp.geometry.attributes.position
    for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,rise*(p.getZ(i)+.5))
    ramp.geometry.computeVertexNormals()
    ramp.userData.raisedStone=true
    B(0,.015,-11.06,20.92,.17,1.52,'#c3b9a9').userData.raisedStone=true
    q.floor((x,z)=>Math.abs(x-x0)<10.46&&z>=toe&&z<z0+6.5?Math.min(.1,grade+rise*(z-toe)/run):null,
      [x0-10.46,toe,x0+10.46,z0+6.5])
  }
  return {B,C,stop,text,segment,landing}
}

function wings(k,w,number) {
  const {B,C,stop,text}=k
  const brick=number===5?'#b97e62':number===4?'#a34b3b':clay
  const top=number===3?15.55:13.6
  const span=number===3?10.56:9.5
  B(0,-.048,-11.26,w+.27,.14,6.03,'#d1c3ac').userData.surface={role:'apron'}
  B(0,top+.14,.63,w+.14,.35,18.25,tile)
  B(0,top+.35,.63,w-.45,.12,17.8,'#999f9b')
  B(0,top+.97,2,w*.36,1.31,5.82,'#c3c2b6')
  B(0,top+1.65,2,w*.37,.16,5.93,white)
  B(0,top*.5,9.39,w,top,.33,brick)
  if(number!==3) {
    B(0,top*.5,.25,w-.3,top,17.9,cream)
    stop(0,.25,w,18.44)
  }
  for(const side of [-1,1]) {
    const width=w*.5-span, center=side*(span+width*.5)
    B(center,top*.5,.59,width,top,17.78,brick)
    B(center,top*.5,-8.58,width,top,.64,number===3?cream:brick)
    stop(center,.4,width,18.48)
    B(side*(span+.64),top*.5,-8.98,1.27,top,.93,number===1?'#d89461':tile)
    B(side*(w*.5-.65),top*.5,-8.81,1.29,top,1.32,cream)
    B(center,4.05,-9.17,width,.32,1.74,tile)
    for(let row=0;row<3;row++) {
      const y=2.31+row*(top/3)
      B(center,y,-8.984,width-2.61,2.73,.22,row===0?teal:'#628795')
      B(center,y+1.36,-9.11,width-2.46,.15,.24,steel)
      B(center,y+.68,-9.106,width-2.66,.078,.14,cream)
      B(center,y-.67,-9.08,width-2.66,.052,.11,steel)
      B(side*(w*.5+.012),y,1,.14,2.61,13,teal)
      for(let i=0;i<7;i++) B(side*(w*.5+.088),y,2*i-5,.16,2.62,.14,tile)
      B(w*side*.25,y,9.584,w/2-.94,2.57,.11,teal)
    }
    const n=Math.floor(width/1.25)
    for(let i=0;i<n;i++){
      const x=center+(i/(n-1)-.5)*(width-2.64)
      B(x,top/2,-9.13,.084,top-.25,.18,white)
      B(w*side*.25+(i/n-.5)*(w*.5-.32),top*.5,9.64,.11,top,.13,tile)
    }
    B(center,top+.35,9.49,width,.74,.34,tile)
    for(let j=0;j<4;j++) {
      B(center-2.3+1.5*j,top+.9,5.02,1.19,1.07,1.31,cream)
      C(center-2.3+1.5*j,top+1.48,5.02,.42,.41,.14,gray,9)
    }
  }
}

function secondaryDining(k,w,number,label) {
  const {B,C,stop,text,segment}=k
  const isFour=number===4
  const name=['','黍 园','粱 园','','馨 园','第五食堂'][number]
  const panel=isFour?'#456572':number===1?'#437894':'#568a99'
  for(let i=0;i<12;i++) {
    const x=-9.51+i*1.585, z=x=>-10.1+.0145*x*x
    const {strip,barrier}=segment(x,z(x),x+1.585,z(x+1.585))
    strip(6.31,12.62,.24,panel,0,1.68)
    strip(12.96,1.47,.54,cream,0,1.73)
    strip(6.31,12.66,.31,steel,.13,.059,0)
    strip(6.31,12.66,.24,gray,.1,.029)
    for(const y of [3.05,4.16,8.56,11.67])strip(y,.13,.32,cream,.21,1.72)
    barrier()
  }
  B(0,1.48,-10.21,5.46,2.93,.25,'#264348')
  B(0,3.56,-11.12,7,.24,2.31,isFour?white:steel)
  B(0,3.96,-10.37,5.63,.88,.38,cream)
  text(name,0,3.96,-10.58,4.55,.81,'#265377')
  if(!isFour)text(label,0,12.89,-10.48,4.19,1.14,'#674937',cream)
  for(let j=-3;j<=3;j++)B(j*.9,1.41,-10.39,.074,2.85,.18,steel)
  for(let side of [-1,1]){
    const x=side*(isFour?8.5:3.27)
    C(x,isFour?6.2:1.77,-11.84,.16,.18,isFour?12.4:3.54,steel,12)
    stop(x,-11.84,.33,.33)
    if(number===1||number===5) {
      const n=Math.floor(w*.29)
      for(let j=0;j<n;j++)B(side*(5+j*.92),13.49-.21*Math.sin(j),-9.78,.82,.6+.43*(j%3),.62,green)
    }
  }
  if(isFour) {
    for(let i=0;i<3;i++) {
      const y=4.13+i*4.21
      B(0,y,-10.22,19.84,.34,4.51,cream)
      if(i===2)continue
      for(let j=0;j<5;j++)B(0,y+.26+j*.2,-12.47,11.48,.058,.07,steel)
      for(let s of [-1,1]) C(s*4.25,y+2.1,-11.81,.29,.29,4.2,steel,12)
    }
    text('锦馨苑（二楼）',0,7.88,-12.55,4.72,.95,'#28578e',white)
    for(let s of [-1,1])stop(s*4.25,-11.81,.55,.55)
  }
}


// The older photograph shows a convex glazed front, two steel canopies
// and gold lettering. The glazed lift refers to the 2025 renovation.
function entrance(k) {
  const {B,C,stop,text,segment,landing}=k
  const glass=glazing(), clear=new T.MeshStandardMaterial({color:'#659daf',transparent:true,opacity:.25,depthWrite:false})
  const z=x=>-10.39+.0134*x*x
  // The broad curved roof over the entrance extends beyond the glass facade.
  for(let i=0;i<24;i++){
    const x=(i-11.5)*1.32,front=-16.38+.021*x*x,back=-7.9
    B(x,15.56,(front+back)/2,1.3,.3,back-front,'#737d85')
    B(x,15.49,front,1.31,.42,.22,steel)
  }
  for(let i=0;i<14;i++){
    const a=-10.5+i*1.5,b=a+1.5
    const e=segment(a,z(a),b,z(b))
    const panel=e.strip(9.16,10.56,.137,glass,0,e.len+.02)
    // Keep reflection continuous across each joint, without changing the shared cube.
    panel.geometry=panel.geometry.clone()
    const uv=panel.geometry.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setX(j,(13-i+uv.getX(j))/14)
    e.strip(15.16,1.51,.39,cream,.035,e.len+.045)
    e.strip(15.98,.17,.58,tile,.05,e.len+.07)
    e.strip(15.57,.28,2.23,tile,-1.18,e.len+.14)
    e.strip(4.31,.21,2.21,cream,-1.18,e.len+.14)
    e.strip(15.18,1.48,.046,steel,.238,.026,.03)
    e.strip(14.39,.095,.22,gray,.052,e.len+.03)
    e.strip(9.16,10.56,.17,teal,.014,.038,.01)
    if(i%2===0) {
      for(const y of [6.46,10.32]){
        e.strip(y,.56,.147,'#294754',.167,.62)
        const shutter=e.strip(y+.09,.44,.17,steel,.266,.62)
        shutter.rotation.order='YXZ'
        shutter.rotation.x=.27
      }
    }
    const opening=(i===6||i===7)
    if(!opening) {
      e.strip(1.95,3.86,.062,clear)
      e.strip(1.88,3.76,.133,gray,0,.057,.008)
      e.strip(.15,.19,.16,steel)
      e.strip(1.08,.089,.1,teal)
      e.barrier()
    }
    e.strip(3.58,.69,.18,'#497380')
    e.strip(3.12,.21,.23,gray)
  }
  // Eight-bay side elevation and opaque core behind reflective glazing.
  B(0,9.94,-8.42,21.13,11.36,.23,steel)
  B(0,4.42,-8.52,21,.25,.92,cream)
  for(const s of [-1,1]){
    const door=5.8*s
    B(door,3.38,z(door)-.27,3.43,.24,.61,gray)
    B(door,1.54,z(door)-.26,2.37,3.07,.28,teal)
    stop(door,z(door)-.23,2.37,.28)
    for(const x of [-1.18,0,1.18])B(door+x,1.57,z(door)-.42,.084,3.08,.12,steel)
    text(s<0?'风华苑餐厅':'粟 园',door,3.99,z(door)-.56,2.37,.69,s<0?'#ffd6ae':'#e5f0ed',teal)
    B(1.48*s,1.67,-10.39,.148,3.13,.19,steel)
    B(1.36*s,1.28,-10.58,.04,1.04,.046,steel)
    B(1.437*s,1.28,-10.47,.173,.05,.23,steel)
    const x=s*4.58
    B(x,4.38,-11.05,7.91,.11,2.48,clear)
    for(const dz of [-12.28,-11.52,-10.77])B(x,4.43,dz,7.96,.13,.092,gray)
    for(let i=0;i<9;i++)B(x-3.93+i*.982,4.47,-11.05,.086,.12,2.57,gray)
    for(let dx of [-2.57,2.57]) {
      const brace=B(x+dx,4.95,-11.11,.048,.048,2.31,steel)
      brace.rotation.x=-.43
    }
  }
  // Top characters follow the curvature instead of hovering in a flat row.
  for(const [i,t] of [...'风华苑'].entries()) {
    const x=1.86*(1-i)
    text(t,x,15.162,z(x)-.297,.911,1.54,'#b9813f',null,pi-Math.atan(.0268*x))
  }
  B(0,3.46,-10.64,3.32,.79,.31,'#194756')
  text('粟 园   ·   三食堂',0,3.46,-10.81,3.04,.612,'#ffebbf')
  landing()
  // Service lift, fitted in front of the original wing.
  B(13.64,8.43,-10.03,2.71,16.86,2.52,teal)
  stop(13.64,-10.03,2.71,2.52)
  for(let j=-1;j<=1;j++)B(13.64+j*1.29,8.44,-11.37,.096,16.9,.16,steel)
  for(let i=0;i<8;i++)B(13.64,2.1*(i+1),-10.02,2.84,.19,2.76,steel)
  B(13.64,1.41,-11.47,1.19,2.81,.15,steel)
  B(13.64,1.42,-11.561,.034,2.82,.08,gray)
  text('电 梯',13.64,3.42,-11.53,1.83,.55,cream,teal)
}

function counters(k,light,rnd) {
  const {B,C,stop}=k
  const servingZ=6.11
  B(0,1.59,8.33,20.81,3.11,.21,'#c9c1ae')
  B(0,3.75,6.69,20.87,1.01,1.22,cream)
  B(0,2.96,6.018,19.56,1.15,.155,overhead())
  B(0,2.35,6.026,20.44,.086,.17,light)
  B(0,1.77,6.85,20.38,.33,.09,steel)
  B(0,1.84,6.749,20.38,.088,.073,light)
  B(0,.522,servingZ,20.81,.918,.79,'#b67349')
  B(0,.992,servingZ,20.99,.093,.912,steel)
  B(0,.189,5.688,20.81,.144,.09,gray)
  B(0,.877,5.672,20.88,.073,.071,oak)
  stop(0,7.55,20.92,3.89)
  for(let j=0;j<=6;j++){
    B(-9.78+j*3.26,1.646,6.289,.139,1.596,.43,steel)
    B(-9.78+j*3.26,.487,5.71,.083,.763,.115,'#d69d6d')
  }
  const food=[['#be7732','#e5a445','#985025'],['#c4a269','#ffecb1','#997438'],['#a74724','#e57e31','#854425'],['#7b9241','#abb354','#3d752d'],['#af4a26','#e3973b','#b63f20'],['#b46021','#eaaf4a','#5a8337']]
  for(let i=0;i<6;i++) {
    const x=-8.15+i*3.26
    // Point of sale screen, stainless warming trays and ladles.
    B(x-1.23,1.194,5.826,.079,.37,.069,gray)
    B(x-1.23,1.41,5.795,.26,.27,.093,gray)
    B(x-1.23,1.41,5.743,.211,.184,.019,'#66d2bb')
    B(x-1.23,1.307,5.738,.12,.018,.024,white)
    for(let j=0;j<6;j++) {
      const px=x-.864+j*.349
      const [base,a,b]=food[(i+j)%food.length]
      B(px,1.064,5.972,.325,.09,.429,'#7a8986')
      B(px,1.103,5.972,.326,.038,.446,steel)
      B(px,1.129,5.972,.285,.019,.398,base)
      for(let f=0;f<7;f++)B(px+.208*(rnd()-.5),1.145+rnd()*.03,5.98+.29*(rnd()-.5),.04+rnd()*.04,.052,.083,f%2?a:b,rnd()*3)
      if(j%2===0){
        C(px,1.175,6.053,.061,.053,.032,steel,8)
        const handle=B(px+.045,1.227,6.193,.022,.032,.307,steel,.303)
        handle.rotation.order='YXZ'
        handle.rotation.x=-.33
      }
    }
    for(let j=0;j<3;j++)C(x+1.307,1.061+j*.039,5.924,.116,.074,.053,white,12)
    B(x,2.02,6.101,2.82,.112,.56,steel)
    B(x,1.948,5.992,2.74,.036,.12,light)
    for(const s of [-1,1])B(x+s*1.38,1.529,6.18,.053,.96,.08,steel)
    B(x,1.01,7.91,2.89,1.83,.62,steel)
    B(x,1.961,7.91,2.96,.1,.66,white)
  }
}

function refrigerator(k,light) {
  const {B,C,stop,text}=k
  B(9.94,1.432,-1.64,.97,2.664,5.81,teal)
  B(9.48,1.394,-1.64,.074,2.51,5.58,'#213f46')
  B(9.4,2.56,-1.64,.108,.48,5.56,cream)
  stop(9.91,-1.64,1.11,5.81)
  text('冷 藏 饮 品',9.329,2.55,-1.64,3.14,.39,teal,null,-pi/2)
  for(let j=0;j<=5;j++)B(9.382,1.296,-4.405+1.106*j,.098,2.16,.042,steel)
  for(let j=0;j<4;j++) {
    const y=.41+j*.459
    B(9.444,y,-1.64,.21,.067,5.562,white)
    B(9.4,y+.412,-1.64,.06,.028,5.56,light)
    for(let i=0;i<29;i++){
      const z=-4.248+i*.185
      B(9.411,y+.215,z,.092,.319,.114,[pepper,'#86aea8',green,gold,'#e2d5bd'][(Math.floor(i/6)+j)%5])
      B(9.411,y+.374,z,.077,.061,.073,cream)
    }
  }
  B(-9.93,.581,-2.2,1.13,.961,5.17,oak)
  B(-9.93,1.106,-2.2,1.16,.092,5.24,steel)
  stop(-9.93,-2.2,1.16,5.24)
  text('餐 具 回 收',-10.277,2.41,-2.2,3.4,.7,white,teal,pi/2)
  for(let j=0;j<5;j++) {
    for(let a=0;a<3+j%2;a++)B(-9.97,1.158+.064*a,-3.966+.886*j,.31,.046,.26,steel)
    C(-9.62,1.263,-3.96+.89*j,.107,.097,.19,tile,10)
  }
}

// A one-metre dining station, drawn in metres here and converted on placement.
function table(k,cx,cz,leaf,index) {
  const {B,C,stop}=k
  const box=(x,y,z,w,h,d,m,a=0)=>B(cx+x*M,.1+y,cz+z*M,w*M,h,d*M,m,a)
  const cup=(x,y,z,r,b,h,m)=>C(cx+x*M,.1+y,cz+z*M,r*M,b*M,h,m,10)
  box(0,.749,0,1.68,.059,.83,leaf?oak:cream)
  box(0,.697,0,1.63,.049,.77,brown)
  for(let side of [-1,1]){
    box(side*.699,.337,0,.067,.675,.66,gray)
    for(let s of [-1,1]){
      const x=side*.43,z=.664*s
      box(x,.215,z,.335,.43,.299,gray)
      box(x,.451,z,.437,.072,.443,leaf?'#8aa58e':'#c58c55')
      box(x,.682,s*.872,.436,.4,.065,leaf?'#447665':'#dca46c')
    }
  }
  stop(cx,cz,1.67*M,1.82*M)
  if(index%3===1||index===0){
    // Orange tray, porcelain bowl, side dishes, rice, chopsticks and a tumbler.
    box(.33,.793,0,.605,.028,.391,'#d78b39')
    cup(.376,.858,.013,.089,.054,.112,white)
    cup(.376,.914,.013,.077,.086,.035,'#fbf4d8')
    cup(.165,.842,.09,.089,.051,.075,'#efa829')
    cup(.165,.886,.09,.077,.078,.021,'#9e4526')
    cup(.165,.842,-.1,.084,.061,.075,white)
    cup(.165,.888,-.1,.071,.078,.028,'#689339')
    for(const x of [.53,.554])box(x,.822,0,.012,.014,.266,brown,.07)
    cup(-.084,.857,.207,.051,.047,.154,teal)
  }
  if(index%4===2){
    box(0,.859,.04,.205,.151,.128,'#9a633e')
    box(0,.969,.04,.133,.087,.025,white)
  }
}

function interior(k) {
  const {B,C,stop,text}=k
  const light=new T.MeshBasicMaterial({color:'#fff2ce'})
  const rnd=rng(1896)
  B(0,-.021,-.91,20.93,.242,18.78,floorTiles())
  B(0,4.216,-.834,20.94,.217,18.87,'#d9d3c6')
  B(0,4.45,.1,20.93,.29,18.83,cream)
  B(0,7.12,8.61,21.1,14.25,.22,cream)
  for(let s of [-1,1]){
    B(s*10.51,7.16,-.15,.25,14.32,18.05,white)
    B(s*10.36,.65,-.36,.12,1.1,17.38,oak)
    stop(s*10.51,-.15,.25,18.05)
    B(s*1.21,.108,-.97,.058,.016,17.23,oak)
    for(let i=0;i<4;i++){
      const x=s*[2.23,4.04,6.67,8.37][i]
      for(let j=0;j<6;j++){
        const z=-6.84+j*1.963
        table(k,x,z,i%2,(i*6+j+(s<0?1:0)))
      }
    }
    for(const z of [-6.92,-1.04,4.87]){
      const x=5.29*s
      B(x,2.095,z,.402,4.19,.4,tile)
      B(x,.818,z,.454,1.48,.45,'#b58355')
      B(x,1.59,z,.471,.12,.47,oak)
      stop(x,z,.469,.469)
    }
    B(s*7.38,3.89,-1.144,.39,.241,16.8,steel)
    for(let i=0;i<5;i++){
      const z=-7.26+i*2.902
      B(s*6.62,3.995,z,7.76,.141,.194,cream)
      for(let j=0;j<3;j++){
        const x=s*(1.91+j*2.8)
        B(x,3.672,z,2.245,.112,.094,gray)
        B(x,3.597,z,2.231,.053,.076,light)
        for(let a of [-1,1])B(x+a*.87,3.916,z,.016,.422,.014,gray)
      }
    }
  }
  for(let j=0;j<8;j++){
    const z=-8.21+j*1.77
    B(0,3.81,z,1.89,.162,.068,oak)
    B(0,3.693,z,1.76,.108,.055,light)
    for(let side of [-1,1]){
      B(.921*side,3.81,z+.854,.059,.162,1.725,oak)
      B(.921*side,3.693,z+.854,.047,.108,1.725,light)
    }
  }
  // A pair of red lanterns on each dining bay, matching the renovation views.
  for(let x of [-5.28,5.28])for(let z of [-4.85,1.1]){
    C(x,3.83,z,.009,.009,.52,brown,6)
    C(x,3.55,z,.108,.108,.103,gold,10)
    C(x,3.401,z,.109,.176,.213,pepper,12)
    C(x,3.193,z,.176,.109,.203,pepper,12)
    C(x,3.08,z,.104,.104,.06,gold,10)
    C(x,2.934,z,.025,.059,.231,pepper,7)
  }
  B(0,3.378,-9.93,3.67,.52,.17,green)
  text('出 口   /   EXIT',0,3.378,-9.828,1.5,.42,white,null,0)
  counters(k,light,rnd)
  refrigerator(k,light)
}

function ovalDining(q,x,z,label){
  const yaw=-.43,c=Math.cos(yaw),s=Math.sin(yaw),w=10.7,d=12.4
  const position=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
  const oval=(y,h,rx,rz,material)=>{
    const o=q.cylinder(x,y,z,1,1,h,material,40)
    o.scale.set(rx,1,rz);o.rotation.y=yaw
  }
  q.wing(257.84,286.33,27.48,10.77,1,'cream',tile,0,4.1)
  q.wing(269.86,276.55,3.1,8.42,1,'cream',tile,0,4.1)
  q.wing(245.22,278.67,2.36,4.75,1,'cream',tile,0,4.1)
  oval(6.18,12.36,w,d,'#828d8f')
  oval(12.59,.49,w+.25,d+.3,'#606775')
  oval(12.9,.17,w-.28,d-.29,'#6b7280')
  for(let i=0;i<14;i++){
    const v=d*(2*i/14-1)+d/14,u=w*Math.sqrt(1-(v/d)**2)
    const [X,Z]=position(0,v)
    q.block(X,Z,u*2,d/7+.03,yaw)
  }
  for(let i=0;i<36;i++){
    const a=i*2*pi/36,u=Math.cos(a),v=Math.sin(a)
    const [X,Z]=position(w*u,d*v),r=yaw-Math.atan2(d*u,-w*v)
    q.box(X,7.65,Z,1.58,7.7,.15,'#486a78',r)
    q.box(X,7.65,Z,.1,7.76,.24,cream,r)
  }
  const [X,Z]=position(0,-d)
  q.box(X,2.11,Z,4.65,3.95,.3,teal,yaw)
  q.box(X-s*1.1,4.15,Z-c*1.1,6.1,.31,2.43,cream,yaw)
  q.sign('粱 园 · '+label,X-s*.45,4.54,Z-c*.45,5.3,1.01,'#f5ead1',teal,pi+yaw)
}

export function buildDining(q,label) {
  const number=['','第一食堂','第二食堂','第三食堂','第四食堂','第五食堂'].indexOf(label)
  const {x,z,width,depth}=diningLocations[label]
  if(number===2){
    ovalDining(q,x,z,label)
    return
  }
  const k=hallKit(q,x,z,depth)
  wings(k,width,number)
  if(number!==3) {
    secondaryDining(k,width,number,label)
    if(number===1){
      // The offset canopy rises over the forecourt on the east side.
      for(let i=0;i<12;i++){
          const X=x-9.78+i*1.72,t=Math.min(1,Math.max(0,(i-1)/8)),edge=267.65-4.49*t*t*(3-2*t)
          q.box(X,13.82,(edge+272.5)/2,1.72,.34,272.5-edge,'#6d7480')
      }
    }else if(number===4){
      q.box(x+6,13.93,z+2,25.7,.47,18.5,'#957065')
      q.box(x-11.8,14.26,z-4.9,12.8,.17,12.8,tile)
    }
    return
  }
  entrance(k)
  interior(k)
}
