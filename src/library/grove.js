import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rng} from '../kit.js'
import {METRES} from '../scale.js'
import {columnOffset,walkHeight,wingPlan} from './layout.js'
import {stairProfile} from './stairs.js'
import {libraryMatrix,libraryLocal,libraryScale} from './placement.js'

const {cos,sin,PI}=Math
const polar=(p,a,r,h)=>new T.Vector3(p.x+r*cos(a),p.y+h,p.z+r*sin(a))

// Root each spray at a branch or at the soil, not at a camera-facing pivot.
export function sprays(){
  const pos=[],uv=[],colors=[],index=[]
  function add(base,tip,angle,width,tile,brightness){
    const k=pos.length/3,dx=cos(angle)*width*.5,dz=sin(angle)*width*.5
    const u=tile%2*.5,v=tile<2?.5:0
    for(const p of [base,tip])for(const s of [-1,1]){
      pos.push(p.x+s*dx,p.y,p.z+s*dz)
      uv.push(u+(s<0?.004:.496),v+(p===base?.004:.496))
      const b=brightness*(p===base?.43:1.12)
      colors.push(b*.87,b,b*.93)
    }
    index.push(k,k+1,k+3,k,k+3,k+2)
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(index)
    return g
  }
  return {add,geometry}
}

// A unit tree is scaled to the surveyed planting's height and crown width.
// The trunk, contact shadow and collision still belong to the campus forest.
function crown(willow){
  const r=rng(willow?327:180),wood=[],clusters=sprays(),twigs=sprays()
  const up=new T.Vector3(0,1,0)
  function branch(a,b,radius){
    const delta=b.clone().sub(a),mid=a.clone().lerp(b,.5)
    const g=new T.CylinderGeometry(radius*.56,radius,delta.length()+radius,5,1,true)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
    wood.push(g.translate(mid.x,mid.y,mid.z))
  }
  for(let i=0;i<12;i++){
    const a=i*2.4+r()*.35,reach=(i<8?.3:.14)*(.78+r()*.44)
    const base=new T.Vector3(0,.29+.009*i,0)
    const elbow=polar(base,a+.32,reach*.43,.1+r()*.13)
    const head=polar(elbow,a,reach*.5,i<8?.1+r()*.16:.16+r()*.09)
    branch(base,elbow,.014);branch(elbow,head,.008)
    for(let j=-1;j<=1;j++){
      const az=a+j*.97,tip=polar(head,az,.052+r()*.072,.03+r()*.06)
      branch(head,tip,.004)
      const light=.15+(head.y-.45)*1.17+r()*.24
      clusters.add(head,polar(tip,az,.07,.085+r()*.08),az+PI/2,.29,0,light)
      const len=willow?Math.min(tip.y-.37,.16+r()*.26):.11+r()*.093
      clusters.add(tip,polar(tip,az,.055,-len),az+1.36,.24,willow?1:0,light*.76)
      for(let k=0;k<4;k++){
        const dir=az+(r()-.5)*3.9,drop=willow&&k!==0
        const end=polar(tip,dir,.045+r()*.095,drop?-len*(.75+r()*.3):r()*.31-.145)
        twigs.add(tip,end,dir+1.57,.1+r()*.125,drop?1:0,light*(.64+.67*r()))
      }
    }
  }
  return [mergeGeometries(wood),clusters.geometry(),twigs.geometry()]
}

function flowerBeds(){
  const r=rng(7942),plants=sprays()
  for(const s of [-1,1]){
    const {front,offset}=wingPlan(s)
    const row=front.map(p=>offset(p,columnOffset))
    for(let i=0;i<row.length-1;i++){
      if(s<0&&(i===2||i===4))continue // preserve the HVAC bays
      const [x,z]=row[i],dx=row[i+1][0]-x,dz=row[i+1][1]-z,n=Math.hypot(dx,dz)
      for(let d=.78;d<n-.7;d+=.115+r()*.105){
        const shift=(r()-.5)*.41
        const root=new T.Vector3(x+(d*dx-shift*dz)/n,(walkHeight+.11)/METRES,z+(d*dz+shift*dx)/n)
        const h=.19+.19*r(),tile=(d+i*3)%3<.72?3:2
        for(let k=0;k<3;k++)plants.add(root,polar(root,k*2.1,.08,h),r()+k*1.04,.39,tile,.64+r()*.63)
      }
    }
  }
  return plants.geometry()
}

// Grow leaves from the existing three sloping hedge cores. The two level
// crossings are kept open and the underlying bushes serve as the distant LOD.
function entranceHedges(){
  const r=rng(1532),plants=sprays(),{stairFoot,run,landing,rise,bedHalf}=stairProfile
  for(let flight=0;flight<3;flight++){
    const start=stairFoot+flight*(run+landing)+.18
    for(let j=-2;j<36;j++)for(let i=-4;i<=4;i++){
      const t=(j+r())/34,x=i*.117+(r()-.5)*.068,z=start+t*(run-.36)
      const end=j<0||j>=34
      const root=new T.Vector3(x,((flight+Math.max(0,Math.min(1,t)))*rise+(end?.74:.94))/METRES,z)
      const edge=Math.abs(x)/(bedHalf-.13),height=(end?.29:.18)+r()*.096-.045*edge
      const a=r()*PI,brightness=(.23+r()*.36)*(1.-.32*edge)*(j<0?.66:1.)
      for(let k=0;k<2;k++)plants.add(root,polar(root,a+k*PI,.056,height),a+k*1.58,.24,0,brightness)
    }
  }
  return plants.geometry()
}

export function lakeTrees(scene,map){
  const time={value:0},dusk={value:0},foliage=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.36,alphaToCoverage:true})
  foliage.onBeforeCompile=shader=>{
    shader.uniforms.wind=time;shader.uniforms.dusk=dusk
    shader.vertexShader=`uniform float wind,dusk; varying float foliageFade;\n`+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 p=position;
      #ifdef USE_INSTANCING
        p=(instanceMatrix*vec4(p,1.)).xyz;
      #endif
      float gust=sin(wind*1.28+p.x*.6+p.z*.7)+.36*sin(wind*2.9+p.z*1.6);
      transformed.x+=gust*.007*fract(uv.y*2.);
      float sunward=.03;
      foliageFade=1.;
      #ifdef USE_INSTANCING
        sunward=dot(normalize(instanceMatrix[0].xz)*position.x+normalize(instanceMatrix[2].xz)*position.z,vec2(mix(.78,-.78,dusk),.62));
        foliageFade=smoothstep(1.6,3.9,length(p-cameraPosition));
      #endif
      vColor.rgb*=mix(vec3(.29,.46,.66),vec3(1.38,1.12,1.04),smoothstep(-.3,.4,sunward));
      vColor.rgb*=mix(vec3(1.),vec3(.98,.54,.42),dusk);
    `)
    shader.fragmentShader='varying float foliageFade;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
      diffuseColor.a*=foliageFade;
      #include <alphatest_fragment>`)
  }
  const bark=new T.MeshLambertMaterial({color:'#5e4936'})
  const trees=[[],[]],obj=new T.Object3D(),details=[]
  function replace({x,z,w,h,ang,type,bush}){
    const side=Math.abs(x)
    if(bush||!((side<55&&z>54&&z<90)||(x>34&&x<62&&z>10&&z<27)||(x< -58&&x> -79&&z> -18&&z<8)))return false
    obj.position.set(x,0,z);obj.scale.set(w,h,w);obj.rotation.y=ang;obj.updateMatrix()
    trees[Number(type===1)].push(obj.matrix.clone())
    return true
  }
  function finish(){
    trees.forEach((matrices,type)=>{
      if(!matrices.length)return
      crown(type).forEach((geometry,i)=>{
        const mesh=new T.InstancedMesh(geometry,i?foliage:bark,matrices.length)
        matrices.forEach((m,j)=>mesh.setMatrixAt(j,m))
        mesh.castShadow=i!==2;mesh.receiveShadow=i===0
        if(i===2){
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
          details.push({mesh,matrices})
        }
        mesh.computeBoundingSphere();scene.add(mesh)
      })
    })
    const beds=new T.Mesh(flowerBeds(),foliage)
    const hedge=new T.Mesh(entranceHedges(),foliage)
    for(const mesh of [beds,hedge])mesh.applyMatrix4(libraryMatrix)
    hedge.name='馆前花池枝叶'
    scene.add(beds,hedge)
    const frustum=new T.Frustum(),projection=new T.Matrix4(),bound=new T.Sphere()
    return (camera,t,sunset,low)=>{
      time.value=t;dusk.value=sunset
      const {x,y,z}=camera.position
      const [u,v]=libraryLocal(x,z)
      beds.visible=y<34&&Math.abs(u)<103&&v<115&&v>-30
      hedge.visible=!low&&u*u+(y/libraryScale)**2+(v+36)**2<52**2
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      for(const {mesh,matrices} of details){
        let n=0
        for(const m of matrices){
          if((m.elements[12]-x)**2+(m.elements[14]-z)**2+y*y>(low?23:49)**2)continue
          bound.copy(mesh.geometry.boundingSphere).applyMatrix4(m)
          if(frustum.intersectsSphere(bound))mesh.setMatrixAt(n++,m)
        }
        mesh.visible=n>0;mesh.count=n
        if(n)mesh.instanceMatrix.needsUpdate=true
      }
    }
  }
  return {replace,finish}
}
