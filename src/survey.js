// Campus grid in the north-up Google Maps satellite image. Its X axis
// points 55.6 degrees clockwise from east, with positive Z to its right.
export const northAngle=55.6*Math.PI/180
export function registration(x,z,u,v,yaw=0,scale=1){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const point=(a,b)=>[u+scale*((a-x)*c+(b-z)*s),v+scale*((b-z)*c-(a-x)*s)]
  const local=(a,b)=>[x+((a-u)*c-(b-v)*s)/scale,z+((b-v)*c+(a-u)*s)/scale]
  const xyz=(a,h,b)=>{const [i,j]=point(a,b);return [i,h,j]}
  const pose=([a,b,p,h,q,...rest])=>[...point(a,b),...xyz(p,h,q),...rest]
  const view=([a,h,b,p,k,q])=>[...xyz(a,h,b),...xyz(p,k,q)]
  return {yaw,scale,point,local,xyz,pose,view}
}

// Keep the detailed interiors and their interaction coordinates together.
export const dormSite=registration(245,180,240.6,194.5)
export const diningSite=registration(186,282,188.6,279.1)
export const gateSite=registration(514,-113,502.59,-103.42,.118,1.16)
export const trainSite=registration(445,-141,439,-119.65,.047)
export const monumentSite=registration(380,-100,340,-94,.103)
export const bellSite=registration(-243,-38,-249,-25)
export const bridgeSite=registration(259,44,257.5,51,.10)
export const westGateSite=registration(111,320,103.2,313.25,-.009)
