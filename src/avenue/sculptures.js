import * as T from 'three'
import {batch,mat,canvasMap} from '../kit.js'

const {PI,sin,cos,exp,abs}=Math, sides=[-1,1]
const bronze=0x63544a, dark=0x382f2c, worn=0x846f59
const casting=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.42,color:new T.Color(1.58,1.58,1.58)})
const stainless=new T.MeshStandardMaterial({vertexColors:true,metalness:.71,roughness:.22})
// Only the polished top strip catches the bright sky. Keep the environment
// highlights live as the viewer walks past either end of the bridge.
stainless.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    #ifdef USE_ENVMAP
      vec3 steelNormal = inverseTransformDirection(normal, viewMatrix);
      vec3 skyRay = reflect(-inverseTransformDirection(geometryViewDir, viewMatrix), steelNormal);
      float skyWeight = smoothstep(.72, .96, diffuseColor.b) * smoothstep(-.12, .38, skyRay.y);
      float silver = 1.0 - smoothstep(.51, .83, steelNormal.y);
      vec3 skylight = mix(vec3(.31, .64, 1.58), vec3(7.8, 8.4, 9.5), silver * silver);
      reflectedLight.indirectSpecular += skylight * skyWeight * envMapIntensity;
    #endif
  `)
}

// One atlas for the legible lettering on the bronze monuments. The portrait
// inscription follows the curve of the bridge, the pedestal reads vertically.
const inscriptions=['孫中山先生','天下為公','有道德始有國家','有道德始成世界','林同炎先生','纪念像','1912 – 2003','林同炎先生简介']
let gilding
function inscription(k,i,x,y,z,w,h,yaw=0){
  if(!gilding){
    const map=canvasMap(1024,1024,c=>{
      c.fillStyle='#f1ce84';c.textBaseline='middle';c.textAlign='center'
      inscriptions.forEach((line,j)=>{
        c.font='bold 101px STKaiti, KaiTi, "Kaiti SC", serif'
        if(j>4)c.fillText(line,512,128*j+64,998)
        else for(let n=0;n<line.length;n++){
          const dx=(n+.5)/line.length-.5,arc=j===4
          c.save();c.translate(512+dx*1000,128*j+64+(arc?dx*dx*152-12:0))
          c.rotate(arc?dx*1.06:-PI/2);c.fillText(line[n],0,0,113);c.restore()
        }
      })
    })
    gilding=new T.MeshStandardMaterial({map,alphaTest:.39,emissiveMap:map,emissive:0x484848,roughness:.45})
  }
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
  for(let j=0;j<uv.count;j++){
    let u=uv.getX(j),v=uv.getY(j)
    if(i<4)[u,v]=[1-v,u]
    uv.setXY(j,u,1-(i+1-v)/8)
  }
  const m=add(k.group,g,gilding,x,y,z)
  m.rotation.y=yaw
  return m
}

function add(parent,g,color,x=0,y=0,z=0){
  const mesh=new T.Mesh(g,mat(color))
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}

// Sections run from the sole towards the crown. Keep the seam welded so that
// the highlights on the folds, fingers and face continue across the midline.
function skin(parent,color,n,rows,point){
  const vertices=[],indices=[]
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    vertices.push(...point(j,i*2*PI/n))
    if(!j)continue
    const u=(j-1)*n+i,v=(j-1)*n+(i+1)%n
    indices.push(u,v,u+n,v,v+n,u+n)
  }
  for(let i=1,last=n*(rows-1);i<n-1;i++)indices.push(0,i+1,i,last,last+i,last+i+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return add(parent,g,color)
}

// Cross sections are [height, half width, half depth, forward offset, lateral offset].
function loft(parent,color,rows,n=16,shape){
  return skin(parent,color,n,rows.length,(j,a)=>{
    const [y,w,d,z=0,x=0]=rows[j],p=[x+sin(a)*w,y,z+cos(a)*d]
    return shape?shape(p,a,j):p
  })
}

function sweep(parent,color,points,n=7,fold){
  const path=points.map(p=>new T.Vector3(...p)),up=new T.Vector3(0,1,0)
  let vx=new T.Vector3(1,0,0)
  const frames=path.map((p,i)=>{
    const tangent=new T.Vector3().subVectors(path[i+1]||p,path[i-1]||p).normalize()
    if(abs(tangent.dot(vx))>.97)vx=up.clone()
    vx=vx.clone().addScaledVector(tangent,-vx.dot(tangent)).normalize()
    return [vx,new T.Vector3().crossVectors(vx,tangent)]
  })
  return skin(parent,color,n,path.length,(j,a)=>{
    const [u,v]=frames[j],r=points[j][3],scale=fold?fold(j,a):1
    return path[j].clone().addScaledVector(u,sin(a)*r*scale).addScaledVector(v,cos(a)*(points[j][4]??r)*scale).toArray()
  })
}

const oval=new T.SphereGeometry(1,10,7)
function relief(parent,color,x,y,z,w,h,d){
  const m=add(parent,oval,color,x,y,z)
  m.scale.set(w,h,d)
  return m
}

function portrait(parent,bust,glasses=bust){
  const head=new T.Group()
  parent.add(head)
  const skinTone=bust?0x665d53:0x766253,hair=bust?0x47423e:0x443934
  // Flattened temples, cheekbone, recess under the brow and projecting chin.
  const profile=[
    [0,.023,.027,.056],[.008,.045,.046,.045],[.023,.058,.065,.027],[.038,.067,.077,.013],
    [.052,.072,.084,.007],[.067,.074,.087,.003],[.081,.077,.092,-.002],[.095,.079,.096,-.004],
    [.108,.08,.099,-.006],[.119,.08,.098,-.006],[.128,.081,.101,-.005],[.138,.082,.103,-.005],
    [.147,.081,.102,-.005],[.16,.082,.101,-.006],[.178,.081,.099,-.008],[.197,.077,.092,-.011],
    [.215,.064,.079,-.013],[.229,.044,.055,-.014],[.236,.019,.026,-.014],[.237,.005,.008,-.014],
  ]
  loft(head,skinTone,profile,36,([x,y,z],a)=>{
    const bump=(cx,cy,w,h)=>exp(-(((abs(x)-cx)/w)**2+((y-cy)/h)**2))
    if(cos(a)>0){
      z+=.009*bump(.045,.089,.026,.019)-.011*bump(.033,.112,.023,.012)
        +.006*bump(.036,.133,.023,.01)+.005*bump(0,.019,.019,.013)
        -.004*bump(.034,.058,.008,.024)+.003*bump(.01,.054,.008,.012)
      if(bust)z+=.006*bump(.033,.096,.022,.008)-.004*bump(.036,.081,.023,.009)
        -.004*bump(.036-.26*y,.057,.007,.026)+.004*bump(.012,.028,.021,.019)
    }
    return [x*(bust?1+.095*exp(-(((y-.048)/.037)**2)):1),y,z]
  })
  loft(head,skinTone,[[.069,.006,.005,.098],[.075,.014,.014,.102],[.081,.014,.017,.105],
    [.089,.012,.016,.104],[.109,.009,.01,.098],[.132,.01,.008,.094],[.143,.009,.006,.091]],14)
  for(const s of sides){
    relief(head,skinTone,s*.012,.077,.102,.009,.007,.009)
    relief(head,dark,s*.011,.073,.108,.004,.002,.003)
    // Eyelids follow the orbital rim. The inset below is part of the casting.
    relief(head,bronze,s*.032,.109,.081,.018,.0055,.005).rotation.y=.36*s
    relief(head,dark,s*.031,.11,.086,.0046,.0043,.0014).rotation.y=.36*s
    for(const b of sides)sweep(head,skinTone,[[s*.014,.109,.09,.001],[s*.023,.11+.004*b,.089,.0028],
      [s*.034,.111+.0045*b,.085,.0028],[s*.043,.112+.003*b,.081,.002],[s*.051,.111,.075,.001]],5)
    sweep(head,hair,[[s*.011,.129,.099,.002],[s*.023,.133,.097,.004],
      [s*.038,.135,.09,.004],[s*.052,.133,.08,.003],[s*.063,.126,.066,.001]],6)
    relief(head,skinTone,s*.081,.092,-.003,.014,.028,.018).rotation.x=-.19
    relief(head,dark,s*.091,.094,0,.004,.017,.009)
    sweep(head,skinTone,[[s*.087,.075,.002,.002],[s*.095,.094,-.012,.004],[s*.095,.11,-.012,.0045],
      [s*.091,.117,.002,.0045],[s*.086,.109,.012,.003],[s*.091,.091,.006,.0028]],6)
    if(glasses){
      const wire=0x302e2b,frame=[]
      for(let j=0;j<=16;j++){
        const t=j*PI/8,x=.036+.028*sin(t)
        frame.push([s*x,.11+.019*cos(t),.107-x*.22,.0031])
      }
      sweep(head,wire,frame,5)
      sweep(head,wire,[[s*.062,.12,.093,.004],[s*.079,.123,.074,.004],[s*.088,.121,.003,.0035],[s*.085,.108,-.019,.003]],6)
    }
  }
  if(glasses)sweep(head,dark,[[-.013,.118,.104,.003],[0,.12,.111,.0035],[.013,.118,.104,.003]],6)
  for(const b of sides)sweep(head,skinTone,[[-.026,.046,.086,.001],[-.014,.046+.003*b,.093,.0035],
    [0,.046+.0025*b,.095,.0036],[.013,.046+.003*b,.093,.0035],[.026,.046,.086,.001]],6)
  sweep(head,dark,[[-.026,.046,.088,.0008],[0,.045,.097,.0012],[.026,.046,.088,.0008]],5)

  // The bust has a high, receding hairline. Vary its lower edge at the ears
  // and comb fine ridges from the parting towards the back of the scalp.
  function scalp(a,t,r=0){
    const front=Math.max(0,cos(a)),wave=sin(9*a+4*t)*.002*(1-t)
    const line=.087+.089*front+.032*abs(sin(a))+(bust?.013+.037*front:-.009)+.006*sin(3*a)
    const phi=(1-t)*Math.acos((line-.135)/.116)
    return [(.091+r+wave)*sin(phi)*sin(a),.135+(.116+r+wave)*cos(phi),-.009+(.118+r+wave)*sin(phi)*cos(a)]
  }
  skin(head,hair,36,12,(j,a)=>scalp(a,Math.max(0,j-1)*.099,j?0:-.009))
  for(let i=-12;i<=12;i++){
    const a=i*.205+.02,lock=[]
    for(let j=0;j<=7;j++){
      const t=j/7
      lock.push([...scalp(a+sin(t*PI)*.4,(bust?.6:.88)*t,.0005),.0005+(bust?.001:.0023)*sin(PI*t)])
    }
    sweep(head,i%3?hair:0x594d44,lock,5)
  }
  return head
}

function reader(parent){
  const robe=0x665043,shadow=0x483b33
  for(const s of sides){
    const x=s*.102,z=-.048*s
    loft(parent,shadow,[[.05,.069,.085,z,x],[.13,.072,.083,z,x],[.18,.079,.079,z,x],
      [.21,.073,.076,z,x],[.32,.083,.094,z,x],[.51,.096,.102,0,x]],12)
    loft(parent,dark,[[.006,.066,.149,.055],[.028,.074,.155,.055],[.037,.073,.152,.055],
      [.072,.071,.141,.052],[.084,.067,.113,.031],[.127,.054,.079,-.008]],18)
      .position.set(x,0,z)
  }
  // Hem flares slightly behind the heels. Two different fold wavelengths keep
  // the heavy fabric continuous over the hips, narrowing into the standing collar.
  const cut=[
    [.19,.253,.203,-.023],[.205,.255,.206,-.023],[.224,.251,.202,-.021],[.32,.246,.198,-.018],
    [.47,.236,.188,-.017],[.67,.219,.174,-.012],[.82,.209,.163,-.008],[.96,.196,.157,-.002],
    [1.055,.185,.146],[1.11,.18,.14],[1.18,.185,.139],[1.245,.198,.146],[1.32,.211,.152],
    [1.41,.223,.153],[1.48,.224,.139],[1.53,.196,.119,-.003],[1.558,.132,.098,-.006],[1.575,.089,.081],
  ]
  loft(parent,robe,cut,48,([x,y,z],a)=>{
    const fall=Math.max(0,1.17-y),pull=exp(-(((y-1.14)/.18)**2))
    const crease=(.011+fall*.057)*(sin(9*a+.82*y)+.61*sin(15*a-1.2*y)+.45*sin(6*a+1.7*y))
      +pull*.038*sin(y*48+cos(a*2)*2.4)+.018*sin(14*a-7*y)
    return [x*(1+crease)+.012*sin(y*4),y+fall*(.008*cos(6*a)+.013*sin(a)),z*(1+crease)]
  })
  loft(parent,shadow,[[1.545,.098,.093],[1.56,.098,.092],[1.61,.084,.083],[1.617,.081,.078]],24)
  loft(parent,bronze,[[1.59,.063,.062],[1.64,.062,.064,.009],[1.71,.065,.068,.008]],16)
  const head=portrait(parent,false)
  head.position.set(-.006,1.624,.027)
  head.rotation.set(-.072,.128,-.04)
  sweep(parent,worn,[[0,1.609,.083,.003],[0,1.56,.099,.004],[.035,1.51,.127,.005],[.111,1.445,.132,.005],
    [.174,1.391,.092,.004],[.173,1.26,.066,.003]],6)
  for(const [x,y,z] of [[0,1.58,.092],[.049,1.5,.13],[.133,1.426,.122]]){
    relief(parent,bronze,x,y,z,.022,.005,.006)
    relief(parent,worn,x-.007,y,z+.005,.006,.006,.006)
  }
  for(const s of sides){
    const b=s*.018
    sweep(parent,robe,[[s*.158,1.495,.002,.043],[s*.197,1.447,.005,.091,.097],
      [s*.216,1.361,.009,.096,.108],[s*.231,1.262+b,.027,.081,.094],
      [s*.235,1.215+b,.071,.091,.106],[s*.233,1.204+b,.125,.091,.115],
      [s*.226,1.213+b,.182,.083,.115],[s*.217,1.223+b,.21,.079,.109],
      [s*.21,1.219+b,.24,.087,.112],[s*.194,1.237+b,.303,.08,.107],
      [s*.184,1.246+b,.347,.079,.104],[s*.18,1.251+b,.36,.086,.113]],18,
      (j,a)=>1+.041*sin(5*a+.53*j)+.068*exp(-(((j-5)/2.8)**2))*cos(3*a-2.4*j))
    sweep(parent,shadow,[[s*.18,1.251+b,.357,.082,.107],[s*.179,1.254+b,.365,.081,.104]],16)
    sweep(parent,bronze,[[s*.18,1.281+b,.328,.041],[s*.18,1.3+b,.406,.037],
      [s*.185,1.316+b,.46,.048,.028],[s*.177,1.337+b,.494,.038,.021]],10)
    for(let j=0;j<4;j++){
      const x=s*(.147+j*.019),y=1.328+b-.005*j
      sweep(parent,bronze,[[x,y,.46,.011],[x,y+.002,.497,.011],[x,y+.018,.515-.004*j,.009],
        [x-s*.004,y+.032,.519-.004*j,.006]],6)
    }
    sweep(parent,worn,[[s*.21,1.329+b,.436,.018],[s*.234,1.353+b,.453,.016],[s*.208,1.382+b,.467,.012]],7)
    // Curve the boards and the nested leaves into a shared, sunken spine.
    for(const [dy,d,w,col] of [[0,.016,.236,shadow],[.019,.022,.227,0x88755d],[.032,.006,.23,0x9b8469]]){
      const g=new T.BoxGeometry(w,d,.307,9,1,1),p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)+s*w/2,t=abs(x)/w
        p.setXYZ(i,x,p.getY(i)+dy+.028*sin(2.55*t)+.079*x,p.getZ(i))
      }
      g.computeVertexNormals()
      add(parent,g,col,0,1.312,.458).rotation.x=-.473
    }
  }
  sweep(parent,shadow,[[0,1.238,.322,.013],[0,1.379,.598,.013]],8)
}

function cast(k,build,y,size,name){
  const model=new T.Group()
  build(model)
  const mesh=batch(model).children.find(o=>o.isMesh)
  mesh.material=casting
  mesh.position.y=y
  mesh.scale.setScalar(size)
  mesh.updateMatrix()
  mesh.name=name
  mesh.userData.keep=true
  k.group.add(mesh)
}

function lawnPortrait(parent,glasses){
  const coat=0x443e3b,edge=0x766b60,w=glasses?.143:.177
  loft(parent,coat,[[0,.104,.078],[.04,w,.092],[.067,w,.086],[.089,.108,.072],[.108,.076,.063]],28,
    ([x,y,z],a)=>[x,y*(1-.28*cos(a)),z-.008])
  loft(parent,bronze,[[.064,.074,.063],[.11,.063,.06],[.177,.065,.068,.009]],20)
  for(const s of sides){
    sweep(parent,edge,[[s*.068,.114,-.018,.009],[s*.071,.092,.035,.015],
      [s*.052,.066,.065,.018],[s*.012,.035,.085,.004]],5)
  }
  const head=portrait(parent,glasses,true)
  head.position.set(0,.109,.018)
  head.rotation.x=glasses?-.04:.018
  head.scale.set(glasses?1.07:.99,1,glasses?1.04:.97)
  const skinTone=mat(glasses?0x665d53:0x766253)
  for(const part of head.children)if(part.material===skinTone)part.material=mat(glasses?0x514942:0x554c45)
}

export function glassBust(k){
  const stone=0xc6c1b5,trim=0x8b8980
  loft(k.group,0x93918b,[[-.025,1.37,1.37],[.089,1.26,1.26],[.206,1.07,1.07],
    [.287,.85,.85],[.342,.62,.62],[.352,.48,.48]],40)
  // The cap projects over the glass, leaving both sides of the recess open.
  k.box(0,1.013,-.184,.64,1.33,.292,stone)
  k.box(0,1.799,0,.64,.242,.66,stone)
  for(const y of [.387,1.649])k.box(0,y,.144,.601,.061,.361,trim)
  const glass=new T.MeshStandardMaterial({color:0x96c6b1,transparent:true,opacity:.42,depthWrite:false,roughness:.16})
  k.box(0,1.018,.295,.596,1.202,.021,glass)
  for(const s of sides)k.box(s*.296,1.018,.295,.009,1.202,.023,0x59786e)
  k.box(0,1.979,0,.51,.118,.48,dark)
  cast(k,p=>lawnPortrait(p,true),2.038,2.85,'四教草坪 · 玻璃座胸像')
  k.block(0,0,2.12,2.12)

  // Sloping lens recessed between two wedge-shaped cheeks.
  const side=new T.Shape().moveTo(-.37,-.012).lineTo(.37,-.012).lineTo(.37,.395).lineTo(-.37,.15)
  const cheek=new T.ExtrudeGeometry(side,{depth:.035,bevelEnabled:false})
  for(const x of [-.349,.314])add(k.group,cheek,0x45464a,x,0,1.93).rotation.y=PI/2
  k.box(0,.183,1.93,.636,.079,.72,0x23262a).rotation.x=.32
  k.box(0,.226,1.944,.591,.017,.684,0xdce0df).rotation.x=.32
  k.block(0,1.93,.698,.74)
}

export function springBust(k,plaque){
  const stone=0xadaea6,lip=0xceccc1,steel=0x4a4a48
  // The flared base is open at both ends beneath the spring bearings.
  const arch=new T.Shape().moveTo(-1.02,-.018).lineTo(-.71,.534).lineTo(.71,.534).lineTo(1.02,-.018)
    .lineTo(.63,-.018).quadraticCurveTo(0,.72,-.63,-.018)
  add(k.group,new T.ExtrudeGeometry(arch,{depth:2.04,bevelEnabled:false,curveSegments:16}),0x74757a,-1.02).rotation.y=PI/2
  k.box(0,.554,0,1.89,.046,1.44,steel)
  const coil=[]
  for(let i=0;i<=48;i++){
    const a=i*PI/6
    coil.push([.087*sin(a),.586+i*.004,.087*cos(a),.014])
  }
  for(const x of [-.8,-.48,-.16,.16,.48,.8])for(const z of [-.57,-.19,.19,.57]){
    if(abs(z)<.2&&abs(x)<.7)continue
    sweep(k.group,0xaaa393,coil,5).position.set(x,0,z)
  }
  k.box(0,.829,0,1.94,.084,1.51,stone)
  k.box(0,.891,0,1.58,.04,1.19,lip)
  k.box(0,1.551,0,1.04,1.28,.796,stone)
  // Rectified from the vertical face only, at 04:33 in the original video.
  if(plaque)add(k.group,new T.PlaneGeometry(1.036,1.278),new T.MeshStandardMaterial({map:plaque,roughness:.89}),0,1.551,.401)
  for(let i=-7;i<=7;i++)k.box(i*.05,2.258,0,.043,.133,.625,lip)
  k.box(0,2.211,0,1.07,.04,.82,lip)
  cast(k,p=>lawnPortrait(p,false),2.324,2.55,'三教草坪 · 弹簧座胸像')
  k.block(0,0,2.04,2.04)

  for(const s of sides)k.box(s*.137,.06,1.74,.024,.14,.032,steel)
  k.box(0,.151,1.74,.346,.209,.054,0x29282a).rotation.x=.79
  k.box(0,.174,1.717,.311,.173,.014,0xd4d2c8).rotation.x=.79
  k.block(0,1.74,.346,.2)
}

export function standingFigure(k){
  const stone=0x484443,edge=0x635952,base=0x353233
  // The inscription is read vertically on the front octagonal facet.
  function tier(y,h,r,t,color){
    const g=new T.CylinderGeometry(t,r,h,8,1,false,PI/8).toNonIndexed()
    g.computeVertexNormals()
    add(k.group,g,color,0,y+h/2,0)
  }
  tier(-.025,.204,1.287,1.287,base)
  tier(.179,.048,1.287,1.255,edge)
  tier(.227,.04,1.024,1.024,base)
  tier(.267,.323,1.012,.905,stone)
  tier(.59,.032,.903,.896,edge)
  tier(.622,1.603,.826,.812,stone)
  tier(2.225,.065,.853,.853,base)
  tier(2.29,.06,.87,.947,stone)
  tier(2.35,.138,.966,.966,stone)
  tier(2.488,.05,.966,.93,edge)
  tier(2.538,.077,.84,.663,stone)
  tier(2.615,.09,.506,.475,base)
  tier(2.705,.047,.446,.416,dark)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    const panel=(x,y,z,w,h,color)=>k.box(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a),w,h,.014,color,a)
    for(const s of sides)panel(s*.301,1.425,.761,.013,1.595,edge)
    if(i>2&&i!==7)continue
    panel(0,1.46,.767,.545,1.32,base)
    for(const s of sides){
      panel(s*.264,1.46,.778,.012,1.292,0xa78a64)
      panel(0,1.46+s*.641,.778,.52,.012,0xa78a64)
    }
  }
  inscription(k,0,0,1.46,.789,.235,1.15)
  inscription(k,1,-.558,1.46,.558,.232,1.15,-PI/4)
  for(const s of sides)inscription(k,s>0?2:3,.558+s*.078,1.46,.558-s*.078,.17,1.15,PI/4)
  cast(k,reader,2.752,1.025,'二教与五教之间 · 孙中山立像')
  k.block(0,0,2.35,2.35)
}

function bust(parent){
  // The bronze ends at the lapels. A steep cut below each shoulder leaves
  // a short neck and the shirt and tie visible from the foot of the arch.
  const coat=0x625f59,collar=0x837b70,patina=0x81766a
  loft(parent,coat,[[0,.092,.084],[.032,.112,.087],[.048,.129,.087],
    [.06,.125,.085],[.085,.089,.073],[.101,.075,.065]],32,
    ([x,y,z],a)=>[x,y*(1-.21*cos(a)),z-.005])
  loft(parent,patina,[[.06,.071,.066],[.109,.065,.065],[.177,.067,.07,.009]],24)
  loft(parent,dark,[[0,.018,.01,.085],[.026,.011,.01,.084],[.043,.018,.012,.082],
    [.051,.014,.007,.078]],10)
  for(const s of sides){
    sweep(parent,collar,[[s*.066,.111,-.027,.011,.009],[s*.065,.094,.026,.014,.009],
      [s*.048,.069,.065,.022,.012],[s*.032,.049,.079,.019,.01],[s*.026,.009,.086,.002]],4)
    sweep(parent,coat,[[s*.074,.104,-.022,.009],[s*.085,.08,.032,.012],
      [s*.078,.061,.054,.014],[s*.048,.003,.079,.004]],5)
  }
  const head=portrait(parent,true)
  head.position.set(0,.114,.014)
  head.rotation.set(-.043,-.064,.005)
  head.scale.x=1.067
  for(const part of head.children){
    if(part.material===mat(0x665d53))part.material=mat(patina)
    if(part.material===mat(0x47423e))part.material=mat(0x665f56)
  }
  for(const s of sides){
    sweep(head,worn,[[s*.021,.076,.096,.001],[s*.028,.066,.09,.0025],
      [s*.033,.049,.082,.002],[s*.032,.037,.079,.001]],6)
    sweep(head,bronze,[[s*.012,.127,.106,.002],[s*.034,.131,.101,.003],
      [s*.058,.126,.094,.003],[s*.065,.118,.092,.002]],6)
  }
}

// Each springing widens at the grass. Separate strips give the polished face
// a continuous reflection, and retain the arris along the recessed underside.
function arch(k,s){
  const vertices=[],colors=[],indices=[],steps=40
  function corner(i,j){
    const t=i/steps,x=.57+3.7*t,top=2.4-2.44*(.135*t+.6*t*t+.265*t*t*t)
    const bottom=j===1||j===2
    const w=.51+.325*t*t
    return [s*(x-(bottom?.46*t:0)),top-(bottom?.427*(1-t*t):0),j<2?-w:w]
  }
  for(let j=0;j<4;j++){
    const col=new T.Color([0xbcb8ae,0x797972,0xbcb8ae,0x90b5ff][j])
    const horizon=new T.Color(0xf6fbff)
    for(let i=0;i<=steps;i++){
      const c=vertices.length/3
      vertices.push(...corner(i,j),...corner(i,(j+1)%4))
      const tint=j===3?col.clone().lerp(horizon,(i/steps)**3):col
      colors.push(...tint.toArray(),...tint.toArray())
      if(i)indices.push(...(s>0?[c-2,c,c-1,c-1,c,c+1]:[c-2,c-1,c,c-1,c+1,c]))
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  add(k.group,g,stainless)
  k.block(s*3.14,0,2.23,1.49)
}

export function archPortrait(k){
  for(const s of sides)arch(k,s)
  const g=new T.BoxGeometry(1.237,1.326,1.28),p=g.attributes.position
  for(let j=0;j<p.count;j++)p.setX(j,p.getX(j)*(1+p.getY(j)*.127))
  g.computeVertexNormals()
  add(k.group,g,0x665754,0,2.01,0)
  k.box(0,2.682,0,1.337,.018,1.277,0x514844)
  inscription(k,4,0,2.312,.645,1.104,.213)
  inscription(k,5,0,2.055,.645,1.54,.207)
  inscription(k,6,0,1.903,.645,.92,.079)
  k.box(0,.147,2.64,2.26,.21,1.22,0x535052).rotation.x=.198
  inscription(k,7,0,.327,2.336,1.33,.173).rotation.x=.198-PI/2
  k.block(0,2.64,2.26,1.22)
  cast(k,bust,2.691,3.12,'馆前草地 · 林同炎纪念像')
  k.block(0,0,1.52,1.28)
}
