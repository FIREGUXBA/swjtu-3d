import {storey,stone,alum,charcoal,brick} from './facade.js'

export function buildFifth(kit,{sideWing,between,glassEnd}) {
  const {box,sign}=kit
  function bandedWing(start,end,width,floors,opts) {
    sideWing(start,end,width,floors,'lab',opts)
    const [x,z]=start,[u,v]=end, yaw=Math.atan2(u-x,v-z)
    const length=Math.hypot(u-x,v-z)-.94
    for(const side of [-1,1]) {
      const offset=side*(width/2+.06)
      const a=(x+u)/2+Math.cos(yaw)*offset,b=(z+v)/2-Math.sin(yaw)*offset
      // Match the sill and head of the 99 px window band on each 192 px storey.
      for(let f=0;f<floors;f++) {
        box(a,storey*(f+67/192)-.045,b,.21,.09,length,'#c5b9a8',yaw)
        box(a,storey*(f+166/192)+.055,b,.16,.11,length,'#653930',yaw)
      }
    }
  }
  bandedWing([-18.3,-36],[-18.6,-18],6.4,4)
  bandedWing([-21.35,-8.6],[-21,14],8.9,5)
  bandedWing([-20.2,14],[-19.95,42.35],10.1,5,{stairs:true})
  bandedWing([12.95,-31.7],[13.2,3],11,5,{stairs:true})
  bandedWing([14,4],[14,43.5],10.35,5)
  glassEnd(15.45,1.2,12.6,7.7,5,false)
  glassEnd(-19.5,-13.15,5.05,10.8,4,false,-.35)
  between([-23,-41.45],[13,-30.65],8.1,5,'lab')
  between([-17.9,18.7],[13.8,18.55],11,2,'lab',{base:storey*3})
  const roof=storey*5+.64
  for(const [x,z,w,d,angle,centres,count] of [
    [-5,-36.05,37.7,8.5,-.291,[-12,-4,1,6],3],
    [-2.05,18.625,32.1,11.5,.005,[-6.8,6.8],6]
  ]) {
    box(x,roof,z,w,.4,d,'#91a6ae',angle)
    for(const centre of centres) for(let i=0;i<count;i++) {
      const at=centre+(i-(count-1)/2)*1.35
      const a=x+Math.cos(angle)*at,b=z-Math.sin(angle)*at
      box(a,roof+.26,b,1.05,.14,d*.62,'#53646b',angle)
      box(a,roof+.38,b,.72,.14,d*.58,'#d6d8cf',angle)
    }
  }

  // Keep the skew of the original link and the full clear passage below it.
  const yaw=Math.atan2(-1.1,37.5),span=Math.hypot(37.5,1.1),base=storey*2
  const c=Math.cos(yaw),s=Math.sin(yaw),mid=-.8,opening=21.4
  function link(a,y,b,w,h,d,color) {
    box(-2.25+c*a+s*b,base+y,42.05-s*a+c*b,w,h,d,color,yaw)
  }
  link(0,0,0,span,.27,2.58,stone)
  link(0,.41,0,span,.55,2.65,brick)
  link(0,3.31,0,span,.16,2.59,'#70534a')
  link(0,4.27,0,span,1.76,2.65,brick)
  link(0,5.22,0,span+.14,.14,2.76,'#ac9e90')
  for(const side of [-1,1]) {
    const edge=mid+side*opening/2, width=span/2-side*edge
    link(edge+side*width/2,1.9575,0,width,2.545,2.65,brick)
    link(edge-side*.045,1.9575,0,.09,2.545,2.48,'#683b32')
    const rail=side*1.06
    link(mid,1.69,rail,opening,.075,.065,alum)
    link(mid,.85,rail,opening,.05,.05,charcoal)
    for(let i=1;i<52;i++) link(mid+opening*(i/52-.5),1.18,rail,.033,1,.035,charcoal)
  }
  sign('5号教学楼',-2.25+c*mid+s*1.35,base+4.27,42.05-s*mid+c*1.35,3.15,1.04,'#fff2d8',null,yaw)
}
