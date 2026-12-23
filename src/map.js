import {perimeter} from './plan.js'
import {lakeLine,islands,inlet,streams} from './nature.js'
import {spots} from './spots.js'
import {METRES} from './scale.js'
import {northAngle} from './survey.js'
import * as T from 'three'

const scale=(canvas,full)=>full?Math.min(canvas.width/1400,canvas.height/947):1.11
export const metreScale=(canvas,full,zoom=1)=>scale(canvas,full)*zoom/METRES

const groundColours=new Map([
  ['road',[249,246,236]],['stone',[232,225,208]],['concrete',[211,213,205]],
  ['pave',[222,224,213]],['earth',[202,179,143]],['stripe',[255,254,247]],
  ['brick',[196,137,111]],['lawn',[153,181,126]],['granite',[164,166,158]],
])
const roofExclusions=new Set(['远景','道路与绿化','步行设施','体育区步道','南门片区地面','校园边界','室内光影'])
const tileSize=96,tileLeft=-8,tileRight=7,tileTop=-6,tileBottom=4
const gutter=1
const tileKey=(column,row)=>row*16+column
const pixelBudget=7_000_000
const littleEndian=new Uint8Array(Uint32Array.of(1).buffer)[0]===1
const opaqueColour=(r,g,b)=>littleEndian?0xff000000|b<<16|g<<8|r:r<<24|g<<16|b<<8|0xff
let campus,ground,bins,tilePixels=0
const tiles=new Map()

export function modelPlan(scene){
  // Capture the static roots before the occupants and seasonal layers are added.
  campus={scene,roots:scene.children.slice()}
  bins=null
  ground=null
  tiles.clear()
  tilePixels=0
}

function texturePixels(map,level){
  const image=map.image
  const factor=Math.min(1,768/Math.max(image.width,image.height))*2**-level
  const width=Math.max(1,Math.round(image.width*factor)),height=Math.max(1,Math.round(image.height*factor))
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const c=canvas.getContext('2d')
  c.imageSmoothingQuality='high'
  c.drawImage(image,0,0,width,height)
  return {width,height,rgba:c.getImageData(0,0,width,height).data,flipY:map.flipY}
}

// Index the projected triangles once. World Y is preserved for per-pixel
// depth testing, including at intersections between sloping surfaces.
function collectTriangles(){
  const cells=new Map(),textures=new Map()
  if(!campus)return cells
  campus.scene.updateMatrixWorld(true)
  const point=new T.Vector3(),colour=new T.Color(),neutral=new T.Color(0xb2ada0),srgb={r:0,g:0,b:0}
  function visit(mesh,area){
    if(mesh.userData.dynamic)return
    if(!mesh.isMesh){
      for(const child of mesh.children)visit(child,child.isGroup&&child.name?child.name:area)
      return
    }
    if(mesh.isInstancedMesh||mesh.isSkinnedMesh)return
    const sport=/体育场|运动场|球场|游泳场|体育馆|体育区步道/.test(area)
    const roofHeight=area==='南区体育场'||area==='南区运动场' ? .21 : 1.24
    const bridge=area==='湖桥'||area==='虹桥'
    const roof=area&&!roofExclusions.has(area)
    const roofColour=area.startsWith('天佑')?[191,170,147]:area==='图书馆'?[117,144,149]:[175,169,155]
    const {geometry}=mesh,{position,uv,color}=geometry.attributes
    if(!position)return
    const index=geometry.index?.array,count=index?.length??position.count
    const sections=Array.isArray(mesh.material)?geometry.groups:[{start:0,count,materialIndex:0}]
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material]
    let positions,mirrored
    for(const section of sections){
      const material=materials[section.materialIndex]
      if(!material||material.transparent||!material.visible)continue
      const kind=material.userData.ground
      const stripe=kind==='stripe'&&material.color?.getRGB(srgb,T.SRGBColorSpace)
      const groundColour=stripe?[stripe.r,stripe.g,stripe.b].map(channel=>Math.round(channel*255)):groundColours.get(kind)
      if(!groundColour&&!roof&&!sport)continue
      if(!positions){
        positions=new Float32Array(position.count*3)
        mirrored=mesh.matrixWorld.determinant()<0?-1:1
        for(let i=0;i<position.count;i++)point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).toArray(positions,i*3)
      }
      const map=material.map
      const canSample=uv&&map?.isCanvasTexture&&map.image?.width&&map.image.height&&(sport||area.startsWith('天佑斋北区'))
      const start=Math.max(section.start,geometry.drawRange.start),end=Math.min(section.start+section.count,geometry.drawRange.start+geometry.drawRange.count)
      for(let i=start;i+2<end;i+=3){
        const a=index?index[i]:i,b=index?index[i+1]:i+1,d=index?index[i+2]:i+2
        const ai=3*a,bi=3*b,di=3*d
        const ax=positions[ai],ay=positions[ai+1],az=positions[ai+2]
        const bx=positions[bi],by=positions[bi+1],bz=positions[bi+2]
        const dx=positions[di],dy=positions[di+1],dz=positions[di+2]
        const minY=Math.min(ay,by,dy),maxY=Math.max(ay,by,dy)
        const court=(sport||canSample)&&minY>=-.04&&maxY<.21
        const deck=bridge&&minY>=-.06&&maxY<.7
        const structure=roof&&maxY>=roofHeight
        if(!groundColour&&!court&&!deck&&!structure)continue
        const winding=(bx-ax)*(dz-az)-(bz-az)*(dx-ax)
        if(Math.abs(winding)<.001)continue
        const front=winding*mirrored<0
        if(front?material.side===T.BackSide:material.side===T.FrontSide)continue
        const left=Math.min(ax,bx,dx),right=Math.max(ax,bx,dx),top=Math.min(az,bz,dz),bottom=Math.max(az,bz,dz)
        const firstColumn=Math.max(tileLeft,Math.floor((left-gutter)/tileSize)),lastColumn=Math.min(tileRight,Math.floor((right+gutter)/tileSize))
        const firstRow=Math.max(tileTop,Math.floor((top-gutter)/tileSize)),lastRow=Math.min(tileBottom,Math.floor((bottom+gutter)/tileSize))
        if(firstColumn>lastColumn||firstRow>lastRow)continue

        let texture=null,paint=groundColour
        if(!paint&&court&&canSample){
          if(!textures.has(map))textures.set(map,{map,levels:[]})
          texture=textures.get(map)
        }
        if(!paint&&!texture){
          if(material.vertexColors&&color)colour.fromBufferAttribute(color,a)
          else colour.copy(material.color??neutral)
          const tone=colour.getRGB(srgb,T.SRGBColorSpace)
          const base=deck?groundColours.get('concrete'):roofColour
          const weight=court ? .85 : .32
          paint=[tone.r,tone.g,tone.b].map((channel,j)=>Math.round(base[j]*(1-weight)+channel*255*weight))
        }
        const [[lowX,lowZ],[middleX,middleZ],[highX,highZ]]=[[ax,az],[bx,bz],[dx,dz]].sort((a,b)=>a[1]-b[1])
        const tri={ax,az,ay,left,right,top,bottom,texture,paint:paint&&opaqueColour(...paint),bias:kind==='stripe'?1e-6:0,
          lowX,middleX,middleZ,longEdge:(highX-lowX)/(highZ-lowZ),
          lowerEdge:(middleX-lowX)/(middleZ-lowZ),upperEdge:(highX-middleX)/(highZ-middleZ),
          up:(dz-az)/winding,uq:(ax-dx)/winding,vp:(az-bz)/winding,vq:(bx-ax)/winding,uy:by-ay,vy:dy-ay}
        if(texture){
          tri.au=uv.getX(a);tri.bu=uv.getX(b)-tri.au;tri.du=uv.getX(d)-tri.au
          tri.av=uv.getY(a);tri.bv=uv.getY(b)-tri.av;tri.dv=uv.getY(d)-tri.av
          const {width,height}=map.image
          const samples=(u,v)=>Math.hypot((tri.bu*u+tri.du*v)*width,(tri.bv*u+tri.dv*v)*height)
          tri.textureDensity=Math.max(samples(tri.up,tri.vp),samples(tri.uq,tri.vq))*Math.min(1,768/Math.max(width,height))
        }
        for(let row=firstRow;row<=lastRow;row++)for(let column=firstColumn;column<=lastColumn;column++){
          const key=tileKey(column,row)
          if(!cells.has(key))cells.set(key,[])
          cells.get(key).push(tri)
        }
      }
    }
    for(const child of mesh.children)visit(child,area)
  }
  for(const root of campus.roots){
    if(root.name==='远景')continue
    if(root.isGroup||root.material?.userData?.ground||Array.isArray(root.material))visit(root,root.name)
  }
  return cells
}

function paintTile(triangles,x,z,density){
  const size=tileSize*density+2*gutter,step=1/density
  x-=gutter*step
  z-=gutter*step
  const canvas=document.createElement('canvas')
  canvas.width=size
  canvas.height=size
  const c=canvas.getContext('2d'),image=c.createImageData(size,size),rgba=image.data,pixels=new Uint32Array(rgba.buffer)
  const depth=new Float32Array(size*size).fill(-Infinity)
  for(const t of triangles){
    if(t.right<x||t.left>=x+size*step)continue
    const top=Math.max(0,Math.ceil((t.top-z)*density-.5)),bottom=Math.min(size-1,Math.ceil((t.bottom-z)*density-.5)-1)
    const du=t.up*step,dv=t.vp*step,dy=du*t.uy+dv*t.vy
    let texture
    if(t.texture){
      const {map,levels}=t.texture
      const level=Math.min(5,Math.max(0,Math.ceil(Math.log2(t.textureDensity/density)-.25)))
      texture=levels[level]??=texturePixels(map,level)
    }
    for(let row=top;row<=bottom;row++){
      const worldZ=z+(row+.5)*step,fromTop=worldZ-t.top
      const edge=t.lowX+fromTop*t.longEdge
      const other=worldZ<t.middleZ?t.lowX+fromTop*t.lowerEdge:t.middleX+(worldZ-t.middleZ)*t.upperEdge
      const left=Math.max(0,Math.ceil((Math.min(edge,other)-x)*density-.5000001))
      const right=Math.min(size-1,Math.floor((Math.max(edge,other)-x)*density-.4999999))
      if(left>right)continue
      const dx=x+(left+.5)*step-t.ax,dz=worldZ-t.az
      let u=t.up*dx+t.uq*dz,v=t.vp*dx+t.vq*dz
      let y=t.ay+u*t.uy+v*t.vy+t.bias
      const first=row*size+left,last=row*size+right
      if(texture){
        const {width,height,rgba:source,flipY}=texture
        for(let pixel=first;pixel<=last;pixel++,u+=du,v+=dv,y+=dy){
          if(Math.fround(y)<depth[pixel])continue
          const texU=t.au+u*t.bu+v*t.du,texV=t.av+u*t.bv+v*t.dv
          const sx=Math.min(width-1,Math.max(0,texU*width-.5)),sy=Math.min(height-1,Math.max(0,(flipY?1-texV:texV)*height-.5))
          const px=sx|0,py=sy|0,fx=sx-px,fy=sy-py
          const a=4*(py*width+px),b=a+(px+1<width?4:0),stride=py+1<height?4*width:0
          const wa=(1-fx)*(1-fy),wb=fx*(1-fy),wc=(1-fx)*fy,wd=fx*fy
          const alpha=source[a+3]*wa+source[b+3]*wb+source[a+stride+3]*wc+source[b+stride+3]*wd
          if(alpha<128)continue
          const offset=4*pixel
          for(let j=0;j<3;j++)rgba[offset+j]=source[a+j]*wa+source[b+j]*wb+source[a+stride+j]*wc+source[b+stride+j]*wd
          rgba[offset+3]=alpha
          depth[pixel]=y
        }
      }else{
        for(let pixel=first;pixel<=last;pixel++,y+=dy){
          if(Math.fround(y)<depth[pixel])continue
          pixels[pixel]=t.paint
          depth[pixel]=y
        }
      }
    }
  }
  c.putImageData(image,0,0)
  return canvas
}

function drawTiles(c,left,top,right,bottom,s){
  if(!campus)return
  bins??=collectTriangles()
  const density=s>6.4?8:s>3.2?4:s>1.65?2:1
  const firstColumn=Math.max(tileLeft,Math.floor(left/tileSize)),lastColumn=Math.min(tileRight,Math.floor(right/tileSize))
  const firstRow=Math.max(tileTop,Math.floor(top/tileSize)),lastRow=Math.min(tileBottom,Math.floor(bottom/tileSize))
  for(let row=firstRow;row<=lastRow;row++)for(let column=firstColumn;column<=lastColumn;column++){
    const key=tileKey(column,row),triangles=bins.get(key)
    if(!triangles)continue
    const id=`${density}/${key}`,x=column*tileSize,z=row*tileSize
    let canvas=tiles.get(id)
    if(canvas)tiles.delete(id)
    else {
      canvas=paintTile(triangles,x,z,density)
      tilePixels+=canvas.width*canvas.height
      while(tilePixels>pixelBudget&&tiles.size){
        const oldest=tiles.keys().next().value,removed=tiles.get(oldest)
        tilePixels-=removed.width*removed.height
        tiles.delete(oldest)
      }
    }
    tiles.set(id,canvas)
    // The one-pixel bleed keeps fractional screen transforms from exposing a seam.
    const bleed=gutter/density,span=tileSize+2*bleed
    c.drawImage(canvas,x-bleed,z-bleed,span,span)
  }
}

function drawGround(c){
  if(!ground){
    const boundary=new Path2D(),water=new Path2D(),land=new Path2D()
    boundary.moveTo(...perimeter[0])
    for(const [x,z] of perimeter.slice(1))boundary.lineTo(x,z)
    boundary.closePath()
    for(const shape of [lakeLine,inlet,...streams,...islands]){
      const path=islands.includes(shape)?land:water
      path.moveTo(shape[0].x,shape[0].z)
      for(let i=1;i<shape.length;i++)path.lineTo(shape[i].x,shape[i].z)
      path.closePath()
    }
    ground={boundary,water,land}
  }
  c.fillStyle='#c6dfbe';c.fill(ground.boundary)
  c.lineWidth=2.25;c.strokeStyle='#8bb191';c.lineJoin='round';c.stroke(ground.boundary)
  c.fillStyle='#86c4d2';c.fill(ground.water)
  c.fillStyle='#95b589';c.fill(ground.land)
}

export function chart(canvas,camera,nav,full,viewport){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  const s=scale(canvas,full)*(viewport?.zoom??1)
  const ctr=viewport??(full?{x:-50,z:-72}:nav.center)
  c.fillStyle='#dce7d4'
  c.fillRect(0,0,w,h)
  c.save()
  c.translate(w/2,h/2)
  c.scale(s,s)
  c.translate(-ctr.x,-ctr.z)
  drawGround(c)
  drawTiles(c,ctr.x-w/(2*s),ctr.z-h/(2*s),ctr.x+w/(2*s),ctr.z+h/(2*s),s)
  c.restore()
  const xy=(x,z)=>[w/2+(x-ctr.x)*s,h/2+(z-ctr.z)*s]
  if(!full){
    const [x,z]=xy(ctr.x,ctr.z)
    c.save();c.translate(x,z);c.rotate(-camera.rotation.y)
    c.fillStyle='#155f7e33';c.beginPath();c.moveTo(0,0);c.arc(0,0,72,-2.1,-1.04);c.fill()
    c.lineWidth=4;c.strokeStyle='white';c.fillStyle='#126784';c.beginPath();c.moveTo(0,-23);c.lineTo(16,14);c.lineTo(0,9);c.lineTo(-16,14);c.closePath();c.fill();c.stroke()
    c.restore()
  }else{
    const [x,z]=xy(nav.center.x,nav.center.z)
    c.fillStyle='#ef753c';c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(x,z,10,0,Math.PI*2);c.fill();c.stroke()
  }
  c.save();c.translate(w-43,57);c.rotate(-northAngle)
  c.fillStyle='#214750';c.beginPath();c.moveTo(0,-19);c.lineTo(9,14);c.lineTo(0,9);c.lineTo(-9,14);c.fill()
  c.restore();c.fillStyle='#214750';c.font='bold 22px Arial';c.fillText('N',w-72,33)
  const m=full?(viewport?.zoom>4?25:viewport?.zoom>1.8?50:200):100,l=m*s/METRES
  c.fillStyle='#f6faf5e8';c.fillRect(17,h-55,l+28,44)
  c.fillStyle='#183a45';c.fillRect(31,h-27,l,4)
  for(const q of [0,.5,1])c.fillRect(31+q*l,h-32,3,8)
  c.font='600 19px Arial';c.textAlign='center';c.fillText(m+' m',31+l/2,h-33)
  return spots.map(p=>{const [x,z]=xy(p.pin[0],p.pin[2]);return [x/w*100,z/h*100]})
}
