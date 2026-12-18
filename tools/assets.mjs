import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { FloatType } from 'three'
import sharp from 'sharp'
import fs from 'node:fs'
// Optional refresh from local source textures. See docs/modeling.md.
const base='texture-sources/'
const buf=fs.readFileSync(base+'sky.hdr')
const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length))
const out=Buffer.alloc(width*height*3)
for(let y=0;y<height;y++) for(let x=0;x<width;x++) for(let c=0;c<3;c++){
 const v=data[4*((y)*width+x)+c]*1.4
 out[(y*width+x)*3+c]=Math.min(255,Math.round(255*(v/(v+.59))**.5))
}
fs.mkdirSync('src/assets',{recursive:true})
await sharp(out,{raw:{width,height,channels:3}}).modulate({saturation:1.52}).jpeg({quality:93}).toFile('src/assets/sky.jpg')
for (const name of ['pavement_03','asphalt_02','aerial_grass_rock']){
 await sharp(base+name+'.jpg').resize(768).webp({quality:82}).toFile('src/assets/'+name+'.webp')
}
await sharp(base+'trees.png').webp({quality:89}).toFile('src/assets/trees.webp')
const images=['aerial_grass_rock','pavement_03','asphalt_02']
await sharp({create:{width:768,height:256,channels:3,background:'#ccc'}}).composite(await Promise.all(images.map(async (name,i)=>({input:await sharp(base+name+'.jpg').resize(256).png().toBuffer(),top:0,left:i*256})))).jpeg().toFile(base+'contact.jpg')
