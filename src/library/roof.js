import {axis,radius,arcPoint,wingPlan,towerPoint,canopy,floors,hallHalfWidth as half,bendAngle,sideCurve} from './layout.js'

const stone='#dadbd3',cap='#b9c1c0',seam='#798485',roof='#959e9f',frame='#dce0de'

// Continuous annular strips leave a thin shadow line below the upper eave.
// Use more segments than the glass bays, particularly on the inner radius.
export function buildRoof({box:B,cylinder:C},{ribbon,slab,glass,stainless}){
  const lower=floors[5]
  const rise=canopy-.47-lower,mid=lower+rise/2
  for(const s of [-1,1]){
    const {front,back,offset}=wingPlan(s)
    function arc(r,startAngle,endAngle,n=40){
      return Array.from({length:n+1},(_,i)=>arcPoint(s,startAngle+(endAngle-startAngle)*i/n,r))
    }
    const endAngle=s>0?bendAngle:.91
    const turn=(out,to=1,from=0)=>Array.from({length:25},(_,i)=>sideCurve(from+(to-from)*i/24,out))
    const outside=arc(71.4,Math.asin((half-s*axis)/71.4),endAngle)
    const fascia=arc(71.12,Math.asin((half-s*axis)/71.12),endAngle)
    const innerStart=Math.asin((3.04-s*axis)/45.6)
    const edge=arc(45.6,innerStart,1.054,55)
    // Meet the back of the fascia, leaving its lake-facing arc exposed.
    const roofEdge=arc(45.91,innerStart,1.054,55)
    const rear=towerPoint(s,62.65,10.1),corner=towerPoint(s,54.57,10.5)
    const end=front.at(-1)
    const returnEdge=s>0?turn(-.27).slice(1):[rear]
    slab([...outside,...returnEdge,corner,end,...front.slice(0,-1).reverse()],lower,.79,stone)
    slab([...outside,...fascia.reverse()],lower+.42,.5,cap)
    // One upper plate per wing. The last metre of roof stops short of the
    // projecting stack of reading balconies and its supporting corner column.
    // The centre of the roof sits behind the stone portal. The eave fans
    // out over the glass only after clearing the two end piers.
    const canopyArc=r=>arc(r,Math.asin((half-s*axis)/r),endAngle).map(([x,z])=>{
      const t=Math.max(0,Math.min(1,(Math.abs(x)-half)/21))
      const f=t*t*(3-2*t)
      // The west lip narrows towards the end tower, almost flush with the
      // lower fascia. Keep its full depth where it meets the entrance.
      const p=offset([x,z],(s>0?1.65:2.68)*f)
      return [p[0],p[1]+2.63*(1-f)]
    })
    const backEdge=canopyArc(74.2),slot=.29
    const joint=[[s*3.04,-4],[s*half,-4]]
    if(s>0){
      // The photograph shows a narrow, continuous lip ahead of the two
      // open bays. The roof above the last glazed bay meets its inner edge.
      const opening=turn(-7.46,.84,slot),inner=turn(-.35,.912),rim=turn(1.55,.912)
      const shoulder=turn(-.35,slot)
      slab([...backEdge,...shoulder,...opening,corner,...roofEdge.slice().reverse(),...joint],canopy,.47,roof)
      slab([...rim,...inner.slice().reverse()],canopy,.47,roof)
      slab([...turn(1.59,.912),...turn(1.23,.912).reverse()],canopy+.13,.78,cap)
      ribbon(...rim.at(-1),...inner.at(-1)).part(canopy-.26,.78,.26,cap)
      const tie=(a,b)=>ribbon(...a,...b).part(canopy-.55,.55,.21,cap)
      for(const t of [slot,.57,.84])tie(sideCurve(t,0),sideCurve(t,-7.6))
      for(const d of [-2.45,-4.98]){
        const row=turn(d,.84,slot)
        row.push(towerPoint(1,d>-3?61.24:59.12,6.73))
        for(let j=1;j<row.length;j++)tie(row[j-1],row[j])
      }
      for(let j=1;j<rim.length;j++){
        ribbon(...rim[j],...inner[j]).part(canopy-.48,.025,.023,seam)
        ribbon(...rim[j-1],...rim[j]).part(canopy-.26,.77,.024,seam,-.04,.015,0)
      }
      for(let i=1;i<backEdge.length;i++){
        const a=backEdge[i]
        ribbon(...a,...offset(a,1.9)).part(canopy-.48,.025,.023,seam)
        const lip=ribbon(...backEdge[i-1],...a)
        lip.part(canopy-.26,.77,.028,seam,-.04,.016,0)
      }
      const head=(a,b,count)=>{
        const {part,w}=ribbon(...a,...b)
        part(mid,rise,.18,glass[3],0,w+.05)
        for(let i=0;i<count;i++)part(mid,rise,.24,frame,0,.052,i/count)
        for(const y of [32.98,34.58])part(y,.078,.23,frame)
      }
      for(let j=0;j<3;j++)head(sideCurve(slot*j/3,-.85),sideCurve(slot*(j+1)/3,-.85),3)
      head(sideCurve(slot,-.85),sideCurve(slot,-7.75),6)
      for(let j=0;j<3;j++)head(sideCurve(slot+.2*j,-7.75),sideCurve(slot+.2*(j+1),-7.75),4)
    }else slab([...backEdge,corner,...roofEdge.slice().reverse(),...joint],canopy,.47,roof)
    slab([...edge,...roofEdge.reverse()],canopy+.09,.69,frame)
    for(let i=1;i<edge.length;i++){
      const side=ribbon(...edge[i-1],...edge[i])
      side.part(canopy-.26,.68,.03,seam,0,.013,0)
    }
    slab([...(s>0?canopyArc(74.24):backEdge),...canopyArc(73.85).reverse()],canopy+.13,s>0?.78:.7,cap)
    for(let i=1;i<front.length;i++){
      const a=front[i-1],b=front[i]
      const windows=ribbon(...offset(a,-2.45),...offset(b,-2.45))
      const outer=ribbon(...offset(back[i-1],.85),...offset(back[i],.85))
      for(const side of i<front.length-2?[windows,outer]:[windows]){
        side.part(mid,rise,.18,s>0&&side===outer?glass[3]:glass[0],0,side.w+.11)
        side.part(mid,rise,.33,cap,0,.13,0)
        side.part(31.06,1.12,.4,cap)
        if(s>0&&side===outer){
          for(let j=1;j<6;j++)side.part(mid,rise,.24,frame,0,.047,j/6)
          for(const y of [32.98,34.58])side.part(y,.078,.23,frame)
        }
      }
      const [x,z]=offset(b,.39)
      C(x,mid,z,.2,.2,rise,stainless,14)
      const [u,v]=s>0&&i>=6?sideCurve(i===6?slot:.57,-.14):back[i]
      const base=s>0&&i>=5?.9:0
      C(u,mid+base/2,v,.29,.29,rise-base,stainless,14)
      if(s<0&&i>=front.length-2){
        const p=offset(back[i-1],.85),q=offset(back[i],.85)
        const recess=5
        if(i===front.length-2)ribbon(...p,...offset(p,recess)).part(mid,rise,.26,glass[0])
        ribbon(...offset(p,recess),...offset(q,recess)).part(mid,rise,.26,glass[0])
      }
    }
    const closed=[offset(end,-2.45),corner,s>0?sideCurve(.89,-7.75):offset(back.at(-1),5.85)]
    for(let i=1;i<closed.length;i++){
      const wall=ribbon(...closed[i-1],...closed[i])
      wall.part(mid,rise,.25,glass[1])
      for(let j=0;j<6;j++)wall.part(mid,rise,.33,cap,0,.08,j/6)
    }
    ribbon(s*half,-2.45,s*half,-3.4).part(mid,rise,.28,cap)
    if(s>0)ribbon(half,-21.88,half,-22.96).part(mid,rise,.28,cap)
    else ribbon(-half,-23.7,-half,-24.1).part(mid,rise,.28,cap)
    // A pair of roof lights over the end bays, with cross ribs and a sill.
    for(const r of s>0?[54]:[54,65]){
      const a=.787,mid=arcPoint(s,a,r),yaw=-s*a
      const local=(u,v)=>[mid[0]+Math.cos(a)*u-s*Math.sin(a)*v,mid[1]+s*Math.sin(a)*u+Math.cos(a)*v]
      const pane=(u,v,y,w,h,d,m)=>{
        const [x,z]=local(u,v);B(x,y,z,w,h,d,m,yaw)
      }
      pane(0,0,canopy+.23,7.43,.46,9.4,seam)
      pane(0,0,canopy+.49,7.32,.09,9.28,glass[0])
      for(let i=-2;i<=2;i++)pane(0,i*2.32,canopy+.62,7.47,.19,.13,frame)
      for(let i=-1;i<=1;i++)pane(i*3.65,0,canopy+.59,.11,.17,9.4,cap)
    }
    // Parallel seams, two low plant rooms and a run of vents on the plaza side.
    for(const r of [57.95,58.55])slab([...arc(r,0,.72),...arc(r+.078,0,.72).reverse()],canopy+.055,.06,cap)
    for(let j=0;j<=6;j++){
      const r=49.4+j*1.1
      slab([...arc(r,0,.19,12),...arc(r+.89,0,.19,12).reverse()],canopy+.1,.115,'#a9afad')
    }
    for(const a of [.23,.63])ribbon(...arcPoint(s,a,46.15),...arcPoint(s,a,71.5)).part(canopy+.08,.11,.094,cap)
    const [x,z]=arcPoint(s,.29,67.4)
    B(x,canopy+2.28,z,7.13,4.56,5.12,stone,-s*.29)
    B(x,canopy+4.62,z,7.26,.12,5.25,cap,-s*.29)
    B(x+s*.75,canopy+2.84,z-2.46,5.43,1.82,.14,glass[1],-s*.29)
    for(let j=-3;j<=3;j++)B(x+s*.785+j*.86,canopy+2.84,z-2.53+s*j*.257,.06,1.87,.09,frame,-s*.29)
    for(let i=0;i<4;i++){
      const [u,v]=arcPoint(s,.45+.038*i,51)
      C(u,canopy+.42,v,.48,.48,.84,seam,12)
      C(u,canopy+.89,v,.57,.57,.13,frame,12)
    }
  }
  // The middle skylight is recessed from the two curved roof edges.
  B(0,lower-.4,-10.87,27,.8,28.26,stone)
  B(0,lower-.36,3.22,27,.86,.24,frame)
  B(0,mid,-12.52,27,rise,18.82,glass[0])
  B(0,canopy-.235,-12.975,27,.47,17.95,roof)
  const bow=r=>Array.from({length:33},(_,i)=>{
    const x=half*(i/16-1)
    return [x,radius-Math.sqrt(r*r-(x-axis)**2)+2.63]
  })
  slab([...bow(74.2),[half,-21.95],[-half,-21.95]],canopy,.47,roof)
  slab([...bow(74.2),...bow(73.85).reverse()],canopy+.13,.7,cap)
  for(let i=-2;i<=2;i++)C(i*5.18,mid,-22.84,.23,.23,rise,stainless,14)
  B(0,canopy-.83,-2.78,6.08,1.96,2.47,glass[2])
  for(let i=-4;i<=4;i++)B(i*.73,canopy-.83,-1.51,.073,2.02,.24,frame)
  for(const s of [-1,1]){
    B(8.46*s,31.86,.44,6.94,2.72,2,glass[2])
    for(let j=-3;j<=3;j++)B(8.46*s+j*1.14,31.87,1.47,.08,2.74,.084,stone)
    B(8.46*s,33.24,.48,7.13,.15,2.21,stone)
  }
}
