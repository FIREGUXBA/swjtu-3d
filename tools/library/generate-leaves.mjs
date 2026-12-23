// Four cutouts with a shared stem at the bottom centre. Generated offline so
// the mobile viewer never needs to stroke thousands of leaves at startup.
import {createCanvas} from '@napi-rs/canvas'
import {rng} from '../../src/kit.js'
import sharp from 'sharp'
import {texturePath} from './output.mjs'

const r=rng(8215),sheet=createCanvas(1024,1024),c=sheet.getContext('2d')
function blade(x,y,length,width,angle,shade){
  c.save();c.translate(x,y);c.rotate(angle)
  for(const s of [-1,1]){
    c.fillStyle=`hsl(${shade[0]},${shade[1]}%,${shade[2]+s*3}%)`
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(length*.45,s*width,length,0);c.fill()
  }
  c.restore()
}
function stem(x,y,u,v,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle='#594b30';c.stroke()
}
for(let k=0;k<4;k++){
  c.save();c.translate(k%2*512,Math.floor(k/2)*512)
  c.beginPath();c.rect(5,5,502,502);c.clip()
  if(k===0){
    for(let j=0;j<41;j++){
      const y=110+r()*257,x=256+(r()-.5)*386*Math.sin((y-20)/422*3.14)
      stem(256,506,x,y,1.5+r()*3)
      const light=22+24*r()
      for(let i=0;i<68;i++){
        const a=i*2.4,d=Math.sqrt(r())*(45+r()*60)
        blade(x+Math.cos(a)*d,y+Math.sin(a)*d*.82,12+r()*24,7+r()*10,a+(r()-.5)*2,[70+r()*29,28+r()*25,light+r()*19])
      }
    }
  }else if(k===1){
    for(let j=0;j<33;j++){
      let x=256,y=506
      const lean=(r()-.5)*449,h=193+r()*284,angle=r()*6,light=26+23*r()
      for(let i=1;i<36;i++){
        const t=i/35,u=256+lean*(1-(1-t)**3)+t*19*Math.sin(t*5+angle),v=505-h*t
        stem(x,y,u,v,1.25);x=u;y=v
        for(const side of [-1,1])blade(u,v,17+r()*30,4+6*r(),-1.57+side*(.3+r()*.94),[70+r()*26,39+r()*18,light+14*r()])
      }
    }
  }else{
    for(let i=0;i<270;i++){
      const x=80+r()*352,dx=(x-256)*.45+(r()-.5)*166,h=90+r()*(k===2?330:214)
      const light=26+29*r(),g=c.createLinearGradient(0,500,0,500-h)
      g.addColorStop(0,'#242f1a');g.addColorStop(1,`hsl(${63+38*r()},43%,${light}%)`)
      c.fillStyle=g;c.beginPath();c.moveTo(x-6,511);c.quadraticCurveTo(x-9,506-h*.67,x+dx,506-h)
      c.quadraticCurveTo(x+5,506-h*.64,x+6,511);c.fill()
    }
    for(let i=0;i<17;i++){
      const u=74+364*r(),v=31+200*r()
      stem(157+198*r(),510,u,v,2)
      for(let j=0;j<38;j++){
        const x=u+(r()-.5)*28,y=v+j*1.8
        blade(x,y,k===2?16:12,5+r()*8,-2.8+r()*2.5,k===2?[42,43,54+23*r()]:[260+r()*22,48,60+32*r()])
      }
    }
  }
  c.restore()
}
await sharp(sheet.toBuffer('image/png')).resize(768).webp({quality:85,alphaQuality:68}).toFile(texturePath('shared/leaves.webp'))
