// Calibrated against the 100 m scale bar (~221 px on the 5140 px plan).
// Plan units are 0.64 per 2048 px source pixel. Heights and floors use metres.
export const METRES=1.775
export const grade=-.004 // metres below the walking datum
const surveyedProps=new Set(['南门','机车博物园','唐山钟','竢实扬华碑'])
// Lane one follows the measurement line 30 cm outside the kerb.
const track= (400-2*Math.PI*.30) / ((128+2*Math.PI*23.8)*METRES)
export const localUnits=name=>name==='南区体育场'||name==='主体育场'||name==='南区运动场'?track:
  surveyedProps.has(name)||name==='篮球场'||name==='网球场'?1/METRES:1
export const eye=h=>(h+1.68)/METRES
export const metresBetween=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*METRES
// Rebase a kit's most recent pieces around a local anchor for metre-sized furniture.
export function fitParts(group,first,x,z,factor=1/METRES){
  for(let i=first;i<group.children.length;i++){
    const part=group.children[i]
    part.position.x=x+(part.position.x-x)*factor
    part.position.z=z+(part.position.z-z)*factor
    part.scale.x*=factor
    part.scale.z*=factor
  }
}
