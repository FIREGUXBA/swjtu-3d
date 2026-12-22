import {METRES} from './scale.js'

// Radius is in campus coordinates. Reserve 2 mm of sagitta for the mesh weld.
export function arcSteps(radius,angle){
  // The first and last chords depart from the analytic tangent by half a step.
  const step=Math.min(Math.PI/52,4*Math.asin(Math.sqrt(Math.min(1,.008/(2*radius*METRES)))))
  return Math.max(1,Math.ceil(Math.abs(angle)/step))
}

// Fit between fixed stations. Keep station order and width samples for all
// offsets, crossings and markings that use the same survey line.
export function straighten(points,tolerance,locked=()=>false){
  const out=points.slice()
  function fit(start,end){
    if(end<=start+1)return
    const [x,z]=points[start],[u,v]=points[end],dx=u-x,dz=v-z
    const axis=Math.abs(dx)>=Math.abs(dz)?0:1
    let worst=tolerance/METRES,split=-1,prev=0
    for(let i=start+1;i<end;i++){
      const p=points[i],t=(p[axis]-points[start][axis])/(axis?dz:dx)
      if(locked(p)||!(t>prev&&t<1)){split=i;break}
      prev=t
      const distance=Math.abs(axis?p[0]-x-t*dx:p[1]-z-t*dz)
      if(distance>worst){worst=distance;split=i}
    }
    if(split!==-1){fit(start,split);fit(split,end);return}
    for(let i=start+1;i<end;i++){
      const p=out[i]=points[i].slice()
      if(axis)p[0]=x+(p[1]-z)*dx/dz
      else p[1]=z+(p[0]-x)*dz/dx
    }
  }
  fit(0,points.length-1)
  return out
}
