import * as T from 'three'
import {canvasMap,rng} from './kit.js'
import {METRES} from './scale.js'
import {dormSite} from './survey.js'

// Above the window-side bunk, in the dorm's own metre coordinates.
export function photoBoard(room){
  const m=1/METRES
  const wall=new T.Group()
  wall.position.set(5.65,2.77,-2.212)
  room.group.add(wall)
  const wood=new T.Mesh(new T.BoxGeometry(1.584,.762,.029),new T.MeshLambertMaterial({color:0x995c37}))
  wall.add(wood)
  const map=canvasMap(1450,672,()=>{})
  const face=new T.Mesh(new T.PlaneGeometry(1.54,.719),new T.MeshBasicMaterial({map,toneMapped:false}))
  face.position.z=.016;face.userData.roomItem='photo';wall.add(face)
  function draw(image,label=''){
    const r=rng(382),c=map.image.getContext('2d')
    c.fillStyle='#c49363';c.fillRect(0,0,1450,672)
    for(let i=0;i<31000;i++){
      c.fillStyle=r()<.5?'#8e4c2638':'#ffe5ae52'
      c.fillRect(1450*r(),672*r(),r()*6+1,r()*4+1)
    }
    function paper(x,y,w,h,a,col){
      c.save();c.translate(x,y);c.rotate(a)
      c.shadowColor='#4b2617a3';c.shadowBlur=15;c.shadowOffsetY=11
      c.fillStyle=col;c.fillRect(-w/2,-h/2,w,h)
      c.shadowColor='transparent'
    }
    function text(s,y,size,col='#3e5057',width=385){
      c.fillStyle=col;c.font='bold '+size+'px "Microsoft YaHei",sans-serif'
      c.textAlign='center';c.fillText(s,0,y,width)
    }
    function pin(y){
      c.fillStyle='#69260a71';c.beginPath();c.arc(1,y+7,17,0,7);c.fill()
      c.fillStyle='#bb4937';c.beginPath();c.arc(0,y,16,0,7);c.fill()
      c.fillStyle='#ffe6bd';c.beginPath();c.arc(-4,y-6,4,0,7);c.fill()
      c.restore()
    }
    paper(281,322,410,415,-.074,'#fff4b8')
    text('我的犀浦',-74,58)
    text('SWJTU   /   108',-14,26,'#907251')
    text('去图书馆前',74,38)
    text('看一场樱花雨',133,38)
    pin(-176)
    paper(974,338,794,584,.036,'#fffef8')
    if(image){
      c.drawImage(image,-366,-259,732,466)
      text(label,265,35,'#24404a',690)
    }else{
      const gradient=c.createLinearGradient(0,-270,0,205)
      gradient.addColorStop(0,'#83bacf');gradient.addColorStop(.7,'#ffeed9')
      gradient.addColorStop(1,'#8baaaa')
      c.fillStyle=gradient;c.fillRect(-365,-260,730,464)
      c.fillStyle='#fff4cb';c.beginPath();c.arc(187,-102,60,0,7);c.fill()
      for(let i=0;i<3;i++){
        c.beginPath();c.moveTo(-365,180)
        for(let x=-365;x<=365;x+=5)c.lineTo(x,25+i*46+41*Math.sin(.01*x+i*4)+25*Math.cos(.017*x+2*i)+11*r())
        c.lineTo(365,196);c.lineTo(-365,196)
        c.fillStyle=['#7c9aae','#51788c','#2d5666'][i];c.fill()
      }
      text('按 K 拍一张校园照',267,35,'#344e5f')
    }
    pin(-271)
    map.needsUpdate=true
  }
  draw(null)
  return {draw,object:face,id:'photo',name:'相片',anchor:dormSite.xyz(245+4.90*m,3.14,180-2.19*m),
    view:dormSite.pose([245+5.54*m,180+.45*m,245+5.65*m,2.86,180-2.19*m,1.89])}
}

// Copy the rendered 3D image before the browser discards its colour buffer.
// Keep the full field of view in the original photo, crop only the print.
export function takePhoto(canvas){
  const {width:w,height:h}=canvas
  const k=Math.min(1,1440/Math.max(w,h))
  const photo=document.createElement('canvas')
  photo.width=Math.round(w*k);photo.height=Math.round(h*k)
  photo.getContext('2d').drawImage(canvas,0,0,photo.width,photo.height)
  return photo.toDataURL('image/jpeg',.91)
}
export function printPhoto(source){
  const print=document.createElement('canvas')
  print.width=732;print.height=466
  const w=source.naturalWidth,h=source.naturalHeight
  const k=Math.max(print.width/w,print.height/h)
  print.getContext('2d').drawImage(source,(732-w*k)*.5,(466-h*k)*.5,w*k,h*k)
  return print
}
