import {registration} from '../survey.js'
// Building origins in campus coordinates, followed by absolute Three.js yaw.
export const teachingSites = [
  [352, -39, Math.PI],
  [290, -32, Math.PI],
  [205, -24, Math.PI + .10],
  [116, -15, Math.PI + .11],
  [99, -128, .14],
  [194, -141, .11],
  [275, -136, .10],
  [354, -132, .10],
  [-153, 9, Math.PI + .13],
  [-86, -98, -.20],
]
// Fit each existing room under its roof with all attached poses and triggers.
function roomSite(n,plan,x,z,angle=0){
  const building=registration(0,0,...teachingSites[n])
  return registration(x,z,...building.point(...plan.point(0,0)),building.yaw-angle,plan.scale)
}
export const classroomPlan=registration(0,0,0,4.86)
export const classroomSite=roomSite(2,classroomPlan,210,-18,Math.PI)
export const museumPlan=registration(0,29,0,13.97,0,.733)
export const museumSite=roomSite(4,museumPlan,97,-147)
