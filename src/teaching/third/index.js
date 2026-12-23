import * as T from 'three'
import {canvasMap} from '../../kit.js'
import {shieldWidth} from '../../identity.js'
import shieldContours from '../../assets/swjtu-relief.js'
import {METRES} from '../../scale.js'
import {thirdFinishes,courtPaving} from './finishes.js'
import {buildAtrium} from './atrium.js'
import {lakeZ,partitionZ,hallWidth,passageStart,passageEnd,entryLevel,courtBeds} from './layout.js'

// Local -Z faces the lake, -X Teaching 2, +Z Teaching 4 and +X the library.
// Horizontal dimensions use campus units. Heights are in metres.
const lift = 1.45, storey = 4.12, parapet = lift + 5 * storey + 1.52
const towerStep = 3.86, belt = parapet + 1.78, top = belt + 11 * towerStep + 1.05
const frame = '#424950', dark = '#252024'
const pi = Math.PI

export function buildThird(kit) {
  const {group, box, cylinder, block, sign, floor} = kit
  const {clay, roof, windows, glass, frost, clear, lobby, doorGlass, granite, steel:metal, band:spandrel} = thirdFinishes()
  const quad = new T.PlaneGeometry()
  const panes = windows.map((_, i) => {
    const g = quad.clone(), uv = g.attributes.uv
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / 4)
    return g
  })

  // Each elevation is read left to right from the photographer's viewpoint.
  // Positive depth points towards the camera, including on the two end walls.
  function face(x, z, yaw) {
    const c = Math.round(Math.cos(yaw)), s = Math.round(Math.sin(yaw))
    const point = (u, d) => [x + c*u + s*d, z - s*u + c*d]
    function part(u, y, d, w, h, depth, material = clay) {
      const [a,b] = point(u,d)
      const mesh = box(a,y,b,w,h,depth,material,yaw)
      if (material === clay || material === granite) {
        // Keep joints aligned across piers, spandrels and the sides of reveals.
        const geo = mesh.geometry = mesh.geometry.clone()
        const {position:p, normal:n, uv} = geo.attributes
        const period = material === clay ? 4.8 : 3.6
        const color = material.vertexColors && new T.BufferAttribute(new Float32Array(p.count*3),3)
        for (let i = 0; i < p.count; i++) {
          const horizontal = n.getX(i) ? d + depth*p.getZ(i) : u + w*p.getX(i)
          const vertical = n.getY(i) ? (d + depth*p.getZ(i))*METRES : y + h*p.getY(i)
          uv.setXY(i, horizontal*METRES/period, vertical/period)
          const shade = n.getZ(i) ? 1 : p.getZ(i) < 0 ? .36 : .86
          if (color) color.setXYZ(i,shade,shade,shade)
        }
        if (color) geo.setAttribute('color',color)
      }
      return mesh
    }
    function corner(u, size, bottom, height) {
      const post = part(u,bottom+height/2,size/2,size,height,size)
      // Both exposed sides continue the facade, so neither is a recessed window reveal.
      post.geometry.attributes.color.array.fill(1)
    }
    function panel(u, y, d, w, h, material, geometry = quad) {
      const [a,b] = point(u,d)
      kit.mesh(geometry,material,a,y,b,yaw).scale.set(w,h,1)
    }
    function beam(a, b, size, material = metal) {
      const start = new T.Vector3(...a), end = new T.Vector3(...b)
      const dir = end.clone().sub(start), center = start.lerp(end,.5)
      const bar = part(center.x,center.y,center.z,size,dir.length(),size,material)
      bar.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,dir.normalize()).premultiply(new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,yaw))
    }
    function footprint(u,w,from,to){
      return [u-w/2,u+w/2].flatMap(x=>[point(x,from),point(x,to)])
    }
    function landing(u, w, depth, height = lift) {
      part(u,height/2,depth/2,w,height,depth,granite)
      floor((a,b) => Math.abs((a-x)*c-(b-z)*s-u) <= w/2 && (a-x)*s+(b-z)*c >= 0 && (a-x)*s+(b-z)*c <= depth ? height : null,
        footprint(u,w,0,depth))
    }
    function flight(u, w, from, count, height = lift, ramp = false) {
      const run = count * .185, rise = height/count
      if (ramp) {
        part(u,height/2-.09,from+run/2,w,.18,Math.hypot(run,height),granite).rotateX(Math.atan2(height,run))
      } else for (let i = 0; i < count; i++) {
        const h = height - i*rise, d = from + (i+.5)*.185
        part(u,(h-.046)/2,d,w,h-.046,.185,'#636366')
        part(u,h-.023,d+.004,w,.046,.193,granite)
        part(u,h+.001,d+.067,w,.005,.016,'#535455')
      }
      for (const edge of [u-w/2+.04,u+w/2-.04]) {
        const n = Math.ceil(run/.52)
        for (let i = 0; i <= n; i++) {
          const foot = height - rise*(ramp ? count*i/n : Math.floor(count*i/n))
          const head = height*(1-i/n)+1
          part(edge,(foot+head)/2,from+run*i/n,.026,head-foot,.026,metal)
        }
        for (const y of [.48,1]) beam([edge,height+y,from],[edge,y,from+run],.036)
      }
      floor((a,b) => {
        const t = ((a-x)*s+(b-z)*c-from)/run
        return Math.abs((a-x)*c-(b-z)*s-u) <= w/2 && t >= 0 && t <= 1 ? height*(1-t) : null
      },footprint(u,w,from,from+run))
    }
    return {part,corner,panel,beam,landing,flight}
  }

  // The central bays of several lower floors are removed for recessed glazing.
  // A cut is [first bay, past last bay, number of floors].
  function grid({part,panel}, width, count, {tower=false, cut, blank=[], stair=-1, shaft, rows=5, base=0} = {}) {
    const pitch = (width-.72)/count, edge = i => .36+i*pitch
    const step = tower ? towerStep : storey, start = tower ? belt : base+lift
    const end = start+rows*step, depth = tower ? .38 : .34
    const [first,last,levels] = cut || [0,0,0]
    const openingTop = start + levels*step - .34
    for (let i = 0; i <= count; i++) {
      if (stair >= 0 && i === stair+1) continue
      const lo = i > first && i < last ? openingTop : (tower || base ? start : 0)
      const w = i === 0 || i === count ? .72 : i % 4 === 0 ? (shaft ? .42 : .34) : .225
      part(edge(i), (lo+end)/2, depth/2, w, end-lo, depth)
    }
    for (let row = 0; row <= rows; row++) {
      const y = start+row*step
      const lower = row ? y-.34 : (tower || base ? start : 0)
      const upper = row === rows ? end+(tower ? 1.05 : base ? 0 : 1.52) : y+.34
      const spans = row < levels ? [[0,edge(first)],[edge(last),width]] : [[0,width]]
      for (const [a,b] of spans) if (b > a) part((a+b)/2,(upper+lower)/2,depth/2,b-a,upper-lower,depth+.008)
      if (row === rows) break
      for (let i = 0; i < count; i++) {
        if (row < levels && i >= first && i < last || stair >= 0 && i === stair+1) continue
        const u = edge(i)+pitch/2, variant = Math.floor(Math.abs(Math.sin(i*73+row*97))*997)
        if (i === stair) {
          part(u+pitch/2,y+step/2,.05,2*pitch-.18,step-.68,.1)
          if (row) panel(u+pitch/2,y+1.15,.11,.67,1.38,windows[1],panes[0])
          continue
        }
        if (shaft?.includes(i)) {
          panel(u,y+step/2,.014,pitch-.18,step-.66,darkMaterial)
          if (i === shaft[0]) {
            if (row % 2 === 0) panel(u,y+2.37,.03,.53,1,windows[0],panes[0])
            part(u,y+.88,.17,pitch-.2,1,.035,frame)
          } else part(u+(i-shaft[0])*.14,y+step/2,.11,pitch-.47,step-.67,.2)
          continue
        }
        const ground = !row && !tower && !base
        if (ground) {
          // The ground-floor reveals terminate in sloping terracotta sills.
          part(u,y+.52,.195,pitch-.21,.055,.44).rotateX(.81)
        }
        if (blank.includes(i) || ground && (i % 16 === 8 || i % 16 === 9)) {
          part(u,y+step/2,.04,pitch-.18,step-.68,.08)
          continue
        }
        const bottom = y + (ground ? 1.1 : .36)
        const high = y + step - (row === rows-1 ? .78 : .38)
        panel(u,(bottom+high)/2,.014,pitch-.16,high-bottom,windows[variant%4],panes[Math.floor(variant/7)%4])
        if (ground) {
          part(u,y+.72,.035,pitch-.19,.78,.07)
          if (!(i%3)) {
            part(u,.69,.36,.36,.37,.025,frame)
            for (let j=0; j<5; j++) part(u,.54+j*.073,.38,.32,.038,.018,metal)
          }
        }
      }
    }
    if (cut) return [edge(first)+.12,edge(last)-.12,openingTop]
  }

  const darkMaterial = kit.mat('#1f1a19')
  function body(x0,x1,z0,z1,y0,y1,cap=false) {
    const x=(x0+x1)/2, z=(z0+z1)/2, w=x1-x0, d=z1-z0
    box(x,(y0+y1)/2,z,w,y1-y0,d,'#874b3b')
    if (!y0) block(x,z,w,d)
    if (cap) box(x,y1+.055,z,w,.11,d,roof)
  }

  // IMG_8576/78/82: twelve bays across each end. A recessed glazed belt
  // separates the five-storey base from eleven full rows of tower windows.
  const lakeEnd = face(-6.45,-36.35,pi), farEnd = face(-21.55,-2.65,0)
  const two = face(-21.55,-36.35,-pi/2), court = face(-6.45,-2.65,pi/2)
  body(-21.55,-6.45,-36.35,-2.65,5.23,parapet)
  body(-21.55,-6.45,-36.35,-26.6,0,5.23)
  body(-12,-6.45,-26.6,passageStart,0,5.23)
  body(-21.55,-6.45,passageEnd,-2.65,0,5.23)
  body(-21.31,-6.69,-36.11,-2.89,parapet,belt)
  body(-21.55,-6.45,-36.35,-2.65,belt,top,true)
  for (const u of [-.19,15.29]) {
    lakeEnd.corner(u,.38,belt,top-belt)
    farEnd.corner(u,.38,belt,top-belt)
  }
  lakeEnd.corner(15.27,.34,0,parapet)
  for (const wall of [lakeEnd,farEnd,two,court]) {
    const short = wall === lakeEnd || wall === farEnd
    const width = short ? 15.1 : 33.7, n = short ? 3 : 8
    const shaft = wall === lakeEnd ? [8,9] : wall === farEnd ? [3,2] : null
    grid(wall,width,short ? 12 : 32,{tower:true,shaft,rows:11})
    const {part,panel} = wall
    part(width/2,belt-.04,.05,width+.75,.12,.72)
    for (let i = 0; i < n; i++) {
      const u = (i+.5)*width/n, w = width/n-.6
      if (short && i === 1) panel(u,parapet+.89,-.215,w,1.78,darkMaterial)
      else for (let j=0; j<6; j++) panel(u+(j-2.5)*w/6,parapet+.89,-.215,w/6,1.78,windows[2],panes[j%4])
      part(i*width/n,parapet+.89,-.07,.61,1.78,.37)
    }
    part(width,parapet+.89,-.07,.61,1.78,.37)
  }
  grid(lakeEnd,15.1,12,{blank:[2]})
  grid(court,33.7,32,{cut:[8,12,1]})
  const entry = grid(two,33.7,32,{cut:[9,22,2]})
  const lettering = canvasMap(1024,192,c=>{
    c.font='900 160px Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
    c.fillStyle=c.strokeStyle='#fff9e9'
    c.lineWidth=3
    // Match the visible height of the numeral and the four Chinese characters.
    Array.from('3号教学楼').forEach((char,i)=>{
      const {actualBoundingBoxLeft:l,actualBoundingBoxRight:r,actualBoundingBoxAscent:a,actualBoundingBoxDescent:d}=c.measureText(char)
      c.save()
      c.translate([88,266,470,674,878][i],96)
      c.scale((i===0?108:158)/(l+r),148/(a+d))
      c.strokeText(char,(l-r)/2,(a-d)/2)
      c.fillText(char,(l-r)/2,(a-d)/2)
      c.restore()
    })
  })
  const nameplate=new T.MeshStandardMaterial({map:lettering,alphaTest:.42,roughness:.85,emissiveMap:lettering,emissive:0x444444})
  kit.mesh(quad,nameplate,-18.88,parapet-.74,-36.73,pi).scale.set(3.52,1.25,1)
  for (const x of [-21.3,-6.7]) for (const z of [-36.1,-2.9]) cylinder(x,top+.38,z,.022,.022,.68,metal,6)
  box(-14,top+.85,-15,5,1.7,7.5,'#935442')
  box(-14,top+1.75,-15,5.3,.14,7.8,roof)

  // The Teaching 2 side has a three-storey pocket beside the stair core.
  const flank = face(-21.55,-2.65,-pi/2)
  const [left,right,head] = grid(flank,41.15,36,{cut:[4,8,3],stair:12,blank:[9,10,15,16,24,25,26,27,31]})
  body(-21.55,-8.3,-2.65,38.5,head,parapet,true)
  body(-21.55,-8.3,-2.65,left-2.65,0,head)
  body(-21.55,-8.3,right-2.65,38.5,0,head)
  body(-19.1,-8.3,left-2.65,right-2.65,0,head)
  for (const u of [left,right]) flank.part(u,head/2,-1.04,.06,head,2.8)
  flank.part((left+right)/2,head-.04,-1.04,right-left,.08,2.8,dark)
  grid(face(-8.3,28.4,pi/2),31.05,26)
  const rearOpening=grid(face(12,28.4,pi),20.3,17,{cut:[3,16,1]})
  const front = face(-21.55,38.5,0)
  for (const u of [-.17,46.32]) front.corner(u,.34,0,parapet)
  const frontOpening = grid(front,46.15,40,{cut:[13,26,5],stair:7,blank:[4,5,31,32,36,37]})

  // IMG_8586: broad blank corner, paired stair bays and a recessed ground
  // floor with three open spans underneath the upper classrooms.
  const library = face(24.6,7.6,pi/2)
  const [l,r,h] = grid(library,36,31,{cut:[0,12,1],stair:12,blank:[15,16]})
  body(12,24.6,-35.9,7.6,h,parapet,true)
  body(12,24.6,-35.9,7.6-r,0,h)
  body(12,21.6,7.6-r,7.6,0,h)
  library.part(39.75,parapet/2,.17,7.5,parapet,.34)
  library.corner(43.67,.34,0,parapet)
  // The wall shows through every opening, including the lettering.
  const points=ring=>ring.map(([x,y])=>new T.Vector2(x/3656-.5,.5-y/4096))
  const relief=new T.ExtrudeGeometry(shieldContours.map(([outline,...holes])=>{
    const shape=new T.Shape(points(outline))
    shape.holes=holes.map(ring=>new T.Path(points(ring)))
    return shape
  }),{depth:.06/METRES,bevelEnabled:false})
  const enamel=new T.MeshStandardMaterial({color:0x0075b8,roughness:.42,metalness:.12})
  library.panel(41.82,19.85,.339,shieldWidth(4.74),4.74,enamel,relief)
  body(12,23,7.6,12,0,parapet-.85,true)
  body(12,24.6,12,38.5,0,parapet,true)
  grid(face(24.6,38.5,pi/2),26.5,22,{stair:9})
  grid(face(12,-35.9,-pi/2),64.3,54)
  grid(face(24.6,-35.9,pi),12.6,10,{blank:[0,1,2]})
  box(19.8,parapet+.67,-31.7,8,1.34,6.8,'#955845')
  box(19.8,parapet+1.36,-31.7,8.16,.08,6.96,roof)
  body(-6.45,12,partitionZ,-8.5,storey+lift,5*storey+lift,true)
  grid(face(-6.45,-8.5,0),hallWidth,16,{base:storey,rows:4})

  // The spandrel glass is darker on the Teaching 4 side. Keep its mullions
  // continuous from the doors to the top of the curtain wall.
  function glazing({part,panel}, a,b,bottom,high,d,cols,rows,material=glass) {
    const mid = (a+b)/2, span = b-a, step = (high-bottom)/rows
    const g = quad.clone(), uv = g.attributes.uv
    for (let i=0; i<uv.count; i++) uv.setX(i,uv.getX(i)*cols/6)
    for (let j=0; j<rows; j++) {
      const y = bottom + j*step, band = material === frost ? .42 : .78
      panel(mid,y+(step-band)/2,d,span,step-band,material,g)
      part(mid,y+step-band/2,d,span,band,.055,material === frost ? '#99acac' : spandrel)
      for (const v of [y,y+step-band]) part(mid,v,d+.035,span,.055,.07,frame)
    }
    for (let i=0; i<=cols; i++) part(a+i*span/cols,(bottom+high)/2,d+.065,.038,high-bottom,.104,frame)
  }
  function doors({part,panel},a,b,y,d,cols) {
    const mid = (a+b)/2
    panel(mid,y+1.84,d+.02,b-a,3.68,lobby)
    for (let i=0; i<=cols; i++) part(a+i*(b-a)/cols,y+1.84,d+.054,.044,3.68,.075,frame)
    for (const v of [0,1.18,2.55,3.68]) part(mid,y+v,d+.068,b-a,.064,.05,v===1.18 ? metal : frame)
    for (const u of [a+1.75,b-1.75]) {
      for (const k of [-1,0,1]) part(u+k*.61,y+1.28,d+.099,.059,2.56,.07,frame)
      for (const k of [-1,1]) {
        part(u+k*.12,y+1.2,d+.16,.024,.72,.038,metal)
        for (const height of [.93,1.47]) part(u+k*.12,y+height,d+.093,.026,.046,.14,metal)
      }
    }
  }
  function canopy({part,beam}, a,b,y,depth) {
    const w = b-a, n = Math.round(w/.7)
    part((a+b)/2,y,depth/2,w,.06,depth,clear)
    part((a+b)/2,y-.08,depth-.08,w,.1,.065,metal)
    for (let i=0; i<=n; i++) {
      const u = a+i*w/n
      part(u,y-.11,depth/2,.052,.16,depth-.08,frame)
      part(u,y-.185,depth/2,.086,.024,depth-.08,metal)
      for (const d of [.16,depth/2,depth-.16]) {
        part(u,y+.045,d,.076,.045,.084,metal)
        part(u,y+.085,d,.029,.045,.034,frame)
      }
    }
    for (let i=0; i<3; i++) {
      const u = a+(i+.5)*w/3
      part(u,y+3.12,.12,.18,.28,.16,metal)
      for (const side of [-1,1]) {
        const foot=u+side*w*.092
        part(foot,y+.075,depth-.15,.16,.12,.16,metal)
        beam([u,y+3.12,.15],[foot,y+.1,depth-.15],.043)
      }
    }
  }
  function railing({part},a,b,y,d) {
    part((a+b)/2,y+.54,d,b-a,1.08,.024,clear)
    for(const h of [.12,.87]) part((a+b)/2,y+h,d,b-a,.026,.022,metal)
    part((a+b)/2,y+1.1,d,b-a,.056,.05,metal)
    const n = Math.ceil((b-a)/1.25)
    for (let i=0; i<=n; i++) {
      const u=a+(b-a)*i/n
      part(u,y+.55,d,.035,1.1,.035,metal)
      part(u,y+.06,d,.092,.12,.087,metal)
    }
  }
  function stairDoor({part},u,y) {
    part(u,y+1.28,.17,1.74,2.56,.35)
    part(u,y+1.13,.37,1.05,2.26,.08,'#572c2c')
    part(u+.38,y+1.1,.43,.032,.22,.043,metal)
    part(u,y+2.54,.74,2.14,.18,.91)
  }
  glazing(flank,left,right,lift,head,-2.4,6,3)
  flank.part((left+right)/2,lift/2,-1.04,right-left,lift,2.8)
  stairDoor(flank,14.9,0)
  const [a,b,ceiling] = entry, mid = (a+b)/2
  // Two open double doors flank the fixed glazing.
  for(const [lo,hi] of [[a,a+1.14],[a+2.36,b-2.36],[b-1.14,b]]){
    two.part((lo+hi)/2,lift+1.84,.06,hi-lo,3.68,.035,clear)
    const n=Math.round((hi-lo)/.65)
    for(let i=0;i<=n;i++)two.part(lo+i*(hi-lo)/n,lift+1.84,.1,.044,3.68,.075,frame)
    two.part((lo+hi)/2,lift+1.18,.1,hi-lo,.064,.05,metal)
    block(-21.55,-36.35+(lo+hi)/2,.14,hi-lo)
  }
  for(const u of [a+1.75,b-1.75])two.part(u,lift+3.12,.06,1.22,1.12,.04,clear)
  two.part(mid,lift+2.56,.1,b-a,.07,.08,frame)
  block(-21.55,-12.45,.15,2.1)
  glazing(two,a,b,lift+3.68,ceiling,.065,20,1,frost)
  canopy(two,a,b,6.62,3.38)
  two.landing(mid,b-a,2.18)
  two.flight(mid,b-a-1.35,2.18,9)

  const wall='#ddd6c9', light=new T.MeshBasicMaterial({color:'#fff7dc'})
  const slope=lift-entryLevel, run=5.55, width=passageEnd-passageStart
  box(-16.775,lift-.1,-19.05,9.55,.2,15.1,granite)
  box(-9.225,entryLevel+slope/2-.1,-13.2,Math.hypot(run,slope),.2,width,granite).rotation.z=-Math.atan2(slope,run)
  floor((x,z)=>{
    if(x< -21.55 || x> -6.45 || z>passageEnd || z< -26.6)return null
    if(x<=-12)return lift
    return z>=passageStart?entryLevel+(-6.45-x)*slope/run:null
  },[-21.55,-26.6,-6.45,passageEnd])
  box(-14,5.16,-19.05,15.1,.12,15.1,wall)
  box(-16.775,3.3,-26.55,9.55,3.8,.1,wall)
  box(-13.75,2.9,-11.55,15.6,4.6,.1,wall)
  box(-9,2.9,-14.85,6,4.6,.1,wall)
  box(-6.22,4.46,-13.2,.45,1.34,width,wall)
  box(-12.06,3.3,-20.75,.12,3.8,11.7,wall)
  box(-21.5,3.3,-12.45,.12,3.8,2.1,wall)
  for(const z of [-24,-20.7,-17.4]){
    box(-12.15,2.81,z,.13,2.72,1.48,frame)
    for(const s of [-1,1])box(-12.23,2.73,z+s*.32,.05,2.56,.623,metal)
    box(-12.16,4.41,z,.1,.29,.52,frame)
    box(-12.22,4.41,z,.04,.16,.036,light)
    box(-12.16,2.61,z+.95,.1,.44,.16,frame)
    for(const y of [2.54,2.68])box(-12.22,y,z+.95,.04,.052,.052,light)
  }
  for(const x of [-19,-15,-9])for(const z of [-24,-20.4,-16.8,-13.2]){
    if(x<-12 || z>passageStart)box(x,5.06,z,1.65,.09,.24,light)
  }

  // IMG_8583: a long planter and glass balustrade separate unequal stairs.
  const [f0,f1,fh] = frontOpening
  // Open the ground floor between the two facades, keeping the classrooms above.
  const west=f0-21.55,east=f1-21.55,span=east-west,centre=(west+east)/2
  const soffit=rearOpening[2],bay=span/20
  body(-8.3,12,28.4,38.5,soffit,parapet,true)
  body(-8.3,west,28.4,38.5,0,soffit)
  body(east,12,28.4,38.5,0,soffit)
  for(const x of [west,east]){
    box(x,3.3,33.45,.08,3.8,10.1,'#ada79e')
    box(x,1.57,33.45,.13,.24,10.1,frame)
    for(let i=1;i<10;i++)box(x,3.35,28.4+i*1.01,.086,3.32,.012,'#80786f')
  }
  // Only the two pairs of doors are open. Fixed glazing and its safety rail
  // end at the jambs, so neither crosses the walking path.
  for(const [i,j] of [[0,1],[3,17],[19,20]]){
    const u=f0+(i+j)*bay/2,w=(j-i)*bay
    front.panel(u,lift+1.28,.06,w,2.56,doorGlass)
    for(const h of [.03,1.18])front.part(u,lift+h,.108,w,.06,.054,h<1?frame:metal)
    block(u-21.55,38.56,w,.11)
  }
  front.panel((f0+f1)/2,lift+3.12,.06,span,1.12,doorGlass)
  front.part((f0+f1)/2,lift+2.56,.1,span,.07,.08,frame)
  for(let i=0;i<=20;i++){
    const h=i===2||i===18?1.12:3.68
    front.part(f0+i*bay,lift+3.68-h/2,.1,.044,h,.075,frame)
  }
  for(const i of [1,3,17,19]){
    const x=west+i*bay,z=38.56-bay/2
    box(x,lift+1.28,z,.026,2.56,bay,clear)
    for(const h of [.04,2.52])box(x,lift+h,z,.05,.08,bay,frame)
    box(x,lift+1.28,z-bay/2,.05,2.56,.046,frame)
    box(x+(i%4===1?.07:-.07),lift+1.2,z-.22,.032,.72,.03,metal)
    block(x,z,.052,bay)
  }
  const columns=[]
  for(const x of [centre-3*bay,centre+3*bay])for(const z of [30,36.2]){
    columns.push([x,z])
    cylinder(x,3.33,z,.29,.29,3.76,'#bdbab1',24)
    cylinder(x,lift+.13,z,.31,.31,.26,metal,24)
    block(x,z,.58,.58)
  }
  box(centre,5.16,33.45,span,.12,10.1,'#44362e')
  for(let i=-40;i<=40;i++)box(centre+i*span/81,5.045,33.45,.075,.12,10.1,'#967257')
  for(const z of [29.7,33.45,37.2])for(const i of [-3,-1,1,3])box(centre+i*1.68,4.98,z,1.12,.034,.068,light)
  // The incline connects the 1.45 m landing to the 0.72 m cafe gallery.
  const paving=courtPaving(granite,columns,west,east),depth=7,angle=Math.atan2(slope,depth)
  box(centre,lift-.12,33.45,span,.24,10.1,paving)
  box(1.85,entryLevel-.12,(partitionZ+21.4)/2,20.3,.24,21.4-partitionZ,paving)
  box(1.85,entryLevel+slope/2-.12*Math.cos(angle),24.9+.12*Math.sin(angle),20.3,.24,Math.hypot(depth,slope),paving).rotateX(-angle)
  floor((x,z)=>{
    if(z<partitionZ||z>38.5||x< -8.3||x>12)return null
    if(z>=28.4)return x>=west&&x<=east?lift:null
    return entryLevel+slope*Math.max(0,(z-21.4)/depth)
  },[-8.3,partitionZ,12,38.5])
  for(const [x,z] of courtBeds){
    box(x,entryLevel+.18,z,3.5,.36,7.6,'#aaa195')
    box(x,entryLevel+.39,z,3.62,.095,7.72,granite)
    box(x,entryLevel+.44,z,3.34,.04,7.44,'#526338')
    block(x,z,3.62,7.72)
  }
  front.part((f0+f1)/2,5.6,.08,f1-f0,.94,.12,spandrel)
  for(let i=1;i<20;i++)front.part(f0+(f1-f0)*i/20,5.6,.144,.014,.94,.012,frame)
  glazing(front,f0,f1,6.07,fh,.065,20,4)
  canopy(front,f0,f1,6.12,2.1)
  front.landing((f0+f1)/2+.8,f1-f0+1.6,1.68)
  front.flight(f0+2.1,4.2,1.68,9)
  front.flight(f1-.12,3.44,1.68,9)
  stairDoor(front,f1+.86,lift)
  const p0 = f0+4.22, p1 = f1-1.86, pc = (p0+p1)/2
  railing(front,p0,p1,lift,1.64)
  front.part(pc,lift/2,1.71,p1-p0,lift,.06)
  front.part(pc,.32,2.19,p1-p0,.64,.84,'#773f36')
  for (let i=0; i<4; i++) front.part(pc,.09+.15*i,2.62,p1-p0,.115,.052,'#a05a4b')
  front.part(pc,.64,2.19,p1-p0,.055,.91,'#3e3330')
  for (let i=0; i<=13; i++) front.part(p0+(p1-p0)*i/13,.32,2.65,.016,.64,.015,dark)
  for (let i=0; i<36; i++) {
    const h = .24+.035*Math.sin(i*2)+.04*Math.cos(i*.67)
    front.part(p0+(p1-p0)*(i+.5)/36,.64+h/2,2.18,(p1-p0)/36,h,.55,i%3 ? '#625735' : '#79593b')
  }
  group.userData.planter={x:pc-21.55,z:40.68,width:p1-p0}
  block(-21.55+pc,40.69,p1-p0,.84)
  stairDoor(front,8.32,0)

  glazing(face(23,12,pi/2),0,4.4,lift,parapet-2.4,.06,6,5)
  doors(library,l,r,lift,-2.94,20)
  library.part((r+l)/2,h-.05,-1.31,r-l,.1,3.28,dark)
  for (let i=0; i<=3; i++) {
    const u = l+(r-l)*i/3
    library.part(u,h/2,.02,.42,h,.64)
    block(24.62,7.6-u,.64,.42)
  }
  library.landing((r+l)/2,r-l,1)
  library.part((r+l)/2,lift/2,-1.5,r-l,lift,3,granite)
  floor((x,z) => x>=21.6 && x<=24.6 && z>=7.6-r && z<=7.6-l ? lift : null,[21.6,7.6-r,24.6,7.6-l])
  library.flight((r+l)/2-2.1,r-l-4.2,1,9)
  library.flight(r-2.08,4.12,1,17,lift,true)
  stairDoor(library,15.05,0)

  const lake = face(12,lakeZ,pi)
  buildAtrium(kit,lake)
  for (const u of [-5.4,hallWidth+5.4]) {
    lake.part(u,.42,1.03,10.8,.84,1.16)
    railing(lake,u-5.4,u+5.4,.84,1.61)
  }

  // Low glazed cover over the parking ramp in IMG_8581/82.
  const garage = face(-30,19,0)
  for (const u of [-2.9,2.9]) {
    garage.part(u,.52,-6.4,.17,1.04,12.8)
    garage.part(u,1.84,-6.4,.05,1.6,12.8,clear)
    for (let j=0; j<=8; j++) garage.part(u,1.36,-j*1.6,.075,2.72,.075,frame)
    block(-30+u,12.6,.17,12.8)
  }
  garage.part(0,2.65,-6.4,6,.12,12.98,metal)
  garage.part(0,2.52,0,6,.54,.12,'#284276')
  sign('入口     P     入口',-30,2.52,19.08,4.3,.43,'#f4f7ff')
}
