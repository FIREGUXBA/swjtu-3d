import {registration} from '../survey.js'
import {METRES} from '../scale.js'
import {facade,storey,stone,ivory,alum,charcoal,brick} from './facade.js'

export function buildSixth(kit,{sideWing,between,glassEnd,skin,roofSlab}) {
  const {box,cylinder,sign}=kit
  function sawtoothRoof(left,right,front,back,tip,y) {
    roofSlab([[left,back],[right,tip],[right,front],[left,front]],y,.52,ivory)
    for(let i=0;i<15;i++) {
      const fraction=.19+i*.042
      const x=left+(right-left)*fraction
      const rear=back+(tip-back)*fraction+2.2
      const span=front-rear-2
      if(span>.5) box(x,y+.61,front-2-span/2,.61,.18,span,charcoal)
    }
  }

  sideWing([-14.95,-22],[-14.15,24.3],13.35,5,'lab',{stairs:true})
  sideWing([18.15,-20.45],[17.8,19.5],14.05,5,'lab',{stairs:true})
  between([-17,-19.55],[18.8,-20.2],6.65,5,'lab')
  // Close the wedge between the diagonal eave and the courtyard wing.
  between([-22,-33.95],[20,-20.88],1.6,5,'lab')
  sideWing([-21.75,-34],[-21.75,-18],1.6,5,'lab')
  sawtoothRoof(-23.15,25.85,-16.4,-35.65,-20.4,storey*5+.39)
  const top=storey*5
  skin(-17.16,24.4,7.12,.18,5,'glass',0,Math.atan2(.8,46.3))
  glassEnd(18.2,21.1,8.6,6.6,5,false)
  facade(kit,18.2,top+1.51,21.1,8.56,2.64,6.56,1,'glass')
  box(18.2,top+2.86,21.1,8.74,.14,6.72,charcoal)

  // The raised link runs slightly oblique to both glazed ends.
  kit.atSite(registration(0,0,1.225,22.5,Math.atan2(.8,29.55)),()=>{
    const width=Math.hypot(29.55,.8)
    skin(0,0,width,9.45,4,'lab',storey)
    box(0,storey,0,width+.12,.27,10.05,alum)
    for(const x of [-14.36,14.36]) box(x,3*storey,4.71,.88,4*storey,.24,brick)
    for(let f=1;f<=4;f++) {
      const y=f*storey
      box(0,y+1.29,4.81,28.1,.13,.29,'#824538')
      box(0,y+3.42,4.79,28.1,.09,.24,stone)
    }
    for(const [x,f,offset=0] of [[3.5,2],[4.16,2,.78],[-10.6,3],[-8.8,3],[-8.14,3],[-1.8,3],[3.5,3],[4.16,3,.78],[3.5,4],[4.16,4,.78]]) {
      const h=f*storey+.04+offset
      box(x,h,4.82,.58,.72,.23,ivory)
      const fan=cylinder(x-.06,h,4.94,.15,.15,.05,charcoal,18)
      fan.rotation.x=Math.PI/2
      fan.scale.z=METRES
      for(let i=-2;i<=2;i++) box(x-.06,h+.091*i,4.97,.3,.021,.018,alum)
      box(x,h-.39,4.85,.61,.055,.29,charcoal)
    }
    box(0,top,0,29.77,1,9.77,brick)
    sign('6号教学楼',-3.8,top,4.91,3.15,1.02,'#fffdf3')
    for(const x of [-13.5,-9,-4.5,0,4.5,9,13.5]) {
      for(const z of [-3.65,3.65]) cylinder(x,top+1.75,z,.19,.19,2.58,alum,12)
    }
    box(0,top+3.18,0,29.95,.37,9.95,alum)
    cylinder(-7.52,top+3.44,-.2,1.65,1.65,.19,charcoal,24)
    box(8.85,top-4.7,3.93,.45,21.8,2.08,'#874334')
  })
}
