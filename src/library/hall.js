import {buildEntrance} from './plaza.js'
import {floorHeight as level,floors,hallHalfWidth} from './layout.js'

const white='#e4e3dc',metal='#aab7ba',joint='#838e90',stone='#d2d2cd'

export function buildHall(kit,materials){
  const {glass,balustrade,stainless,mist,light}=materials
  const {box:B,cylinder:C,block}=kit
  buildEntrance(kit,materials)
  for(const z of [-21,0]){
    const span=z<0?hallHalfWidth:8.6
    for(const s of [-1,1]){
      const w=span-3.1,x=s*(3.1+w/2),n=Math.ceil(w/1.45)
      B(x,8.56,z,w,4.48,.048,mist).castShadow=false
      block(x,z,w,.18)
      for(let i=0;i<=n;i++)B(s*(3.1+w*i/n),8.56,z,.086,4.48,.18,metal)
      B(x,level+.1,z,w,.2,.2,metal)
    }
    B(0,10.08,z,2*span,.1,.21,metal)
    if(z<0)continue
    for(let i=-2;i<=2;i++)B(i*5.4,25.5,z,5.4,9.28,.24,glass[i===2?2:3])
    for(let i=-13;i<=13;i++)B(i,25.5,z,.042,9.28,.35,metal)
    B(0,23.75,z,27,.91,.45,white)
  }
  // An open reading gallery between the lower lobby and the enclosed bridge.
  // Keep the sight line through the entire building, including the plaza face.
  B(0,11.5,-9.55,27,1.4,23.1,white)
  for(const z of [1.96,-20.92]){
    B(0,12.76,z,17.16,1.1,.036,balustrade)
    B(0,13.32,z,17.2,.066,.086,stainless)
    for(let i=-8;i<=8;i++)B(i,12.76,z,.045,1.1,.044,stainless)
  }
  for(const s of [-1,1]){
    for(const z of [-4,-17])C(s*6.6,16.1,z,.4,.4,7.8,white,20)
    for(let i=0;i<4;i++){
      const x=s*(1.1+i*1.94)
      B(x,12.94,.88,1.42,.083,.57,'#b9946d')
      for(const d of [-1,1]){
        B(x+d*.53,12.57,.88,.054,.74,.075,joint)
        B(x+d*.39,12.63,.29,.32,.07,.34,'#927958')
        B(x+d*.39,12.68,.11,.34,.92,.045,joint)
      }
    }
  }
  // Separate bridges at either end of the atrium. A continuous floor here
  // would close the upper opening when seen from the opposite bank.
  B(0,16.55,-.98,27,.64,4.28,white)
  B(0,18.4,-3,27,3.18,.2,glass[1])
  B(0,18.4,1.03,17.2,3.02,.14,'#c5ccbf')
  B(0,19.56,1.13,17.2,.68,.082,glass[0])
  for(let i=-9;i<=9;i++)B(i*.95,18.5,1.2,.045,3.45,.093,metal)
  B(0,18.5,1.2,17.2,.062,.09,metal)
  B(0,20.55,-8.94,27,1.1,24.58,white)
  for(const s of [-1,1]){
    const cx=s*11.62
    B(cx,10.3,-.28,5.96,20.6,.64,stone)
    block(cx,.05,5.96,.48)
    // In the low oblique views the stone reveals carry a stepped relief.
    B(8.77*s,15.99,-2.29,.42,8.02,4.6,'#c7b698')
    B(8.53*s,15.82,-1.26,.09,7.12,5.76,'#b4a996')
    for(const [u,v] of [[0,0],[1,0],[1,1],[1,2],[2,2],[0,3],[1,3],[1,4]]){
      B(8.43*s,13.88+.95*v,-2.25+u*.86,.18,.93,.84,'#746753')
    }
    for(const edge of [8.76,14.54]){
      B(edge*s,10.5,1.73,.43,21,3.44,white)
      block(edge*s,1.73,.43,3.44)
      for(let j=1;j<16;j++)B(edge*s,j*1.31,3.46,.434,.025,.019,'#b7b7b0')
    }
    for(const [lo,hi] of [[.48,20.31],[21.1,28.5]]){
      const n=Math.round((hi-lo)/.207)
      for(let i=0;i<n;i++){
        const y=lo+(i+.5)*(hi-lo)/n
        B(cx,y,3.19,5.39,.102,.19,'#b58b5c')
        if(lo>20)for(const d of [-1,1])B(cx+d*2.66,y,1.64,.064,.102,3.03,'#a78055')
      }
      for(let j=-2;j<=2;j++)B(cx+j*1.3,(lo+hi)/2,3.06,.067,hi-lo,.18,'#785939')
    }
    for(const y of [level,floors[2],floors[3],28.6])B(cx,y,1.67,5.46,.24,3.12,'#c2af92')
    for(const d of [-1,1])B(cx+d*2.42,29.12,2.97,.46,1.24,.53,white)
    C(s*4.55,17.95,2.31,.375,.375,23.26,stainless,24)
    B(s*11.61,20.66,3.32,6.2,.9,.28,white)
  }
  for(let j=-13;j<=13;j++)B(j*1.05,20.56,3.364,.018,1.02,.03,'#b6b4af')
  for(let j=-4;j<=4;j++)B(1.7*j,19.972,2.16,1.28,.065,.4,light)
}
