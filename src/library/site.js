import {libraryPoint,sitePoint} from './placement.js'

// Lot stations use the fixed Teaching 3 grid. The two tower approaches
// and the side court follow the library's local plan instead.
const survey=points=>points.map(p=>sitePoint(...p))
const local=points=>points.map(p=>libraryPoint(...p))
export const observationDeck=[-48,56]
export const parking=survey([
  [-9,-41],[1,-46],[6,-55],[9,-56],[24,-56],[28,-58],[29,-62],
  [39,-62],[40,-51],[40,21],[31,17],[23,12],[21,8],[15,5],[10,1],
  [8,-6],[5,-22],[2,-31],[-.5,-37],[-8,-36]
])
export const parkingEntry=survey([[34,-73],[34,-56]])
export const sideDrive=survey([[96,-79],[96,28]])
export const thirdForecourt=survey([[40,-62],[57,-62],[57,-76],[76,-78],[76,-62],[96,-62],[96,-50],[40,-50]])
export const landingPath=[...local([[-61.7,12.4],[-66,14.8],[-71,14],[-76,12],[-85,8]]),[-78,-33],[-86,-35],[-102,-31],[-117,-24]]
export const shorePath=[...survey([[2,1],[5,5],[13,9],[26,14],[36,21.5],[44,26.5],[56,27.4],[72,28],[95,28]]),[169,30],[184,29],[184,33]]
export const podiumPath=survey([[-10,-39],[-7,-31],[-2,-25],[1,-18],[3,-9],[4,-2],[3,2]])
export const northWalk=local([[-66,14.8],[-67,4],[-63,-7],[-55,-17],[-42,-26],[-33,-32]])
export const sideCourt=local([[26,-39],[42,-40],[51,-34],[58,-28],[61,-22],[57,-15],[41,-5],[26,-14]])
export const plazaOutline=local([[-35,-60],[35,-60],[35,-29],[26,-29],[26,-10],[-26,-10],[-26,-29],[-35,-29]])
export const rearSteps=survey([[42,22],[92,22],[96,28],[91,31],[68,32],[51,30],[42,26]])
export const sitePaths=[
  [parkingEntry,7],[sideDrive,5.4],[landingPath,4.1],[northWalk,3.3],[podiumPath,2.8],[shorePath,3.6],
  [[...local([[61,16.3],[66,16.1],[72,13.5]]),shorePath[0]],2.9],
  [local([[44,-32],[49,-42],[54,-53],[54,-66]]),3.5]
]
export const promenade=[[-363,88],[-342,104],[-291,111],[-231,91],[-184,89],[-141,84],[-110,74],[-80,63],[-48,61],[-22,60],[5,57],[32,53],[55,52],[80,53],[109,60],[142,66],[174,69],[201,69],[269,68],[312,72],[353,95]]
export const lakeRoad=[[-375,116],[-151,108.5],[-141,106],[-110,91],[-80,79],[-48,78],[-6,76],[36,74],[78,77],[112,84],[143,93],[184,100],[241,104],[352,102.3],[369,102]]
export const mall=[[-251,-36.9],[-66,-55.4],[-34,-67],[50,-70],[88,-70.8],[385,-100.5]]

// Keep generic trees and scattered shrubs off surveyed paving. The narrower
// strips inside this area have their own rows in grounds.js.
export function reservedGround(x,z){
  if(x>34&&x<181&&z>-64&&z<47)return true
  return x< -26&&x> -121&&z>-54&&z<18
}
