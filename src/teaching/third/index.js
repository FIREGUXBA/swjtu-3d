import * as THREE from 'three'

// Teaching Building 3 has its own massing: a 17-storey slab tower at the
// south-east end, a five-storey U-shaped podium, a four-storey glass atrium
// on the lake side and three street entrances. The plan follows the
// registered roof outline; heights, bay rhythm and the entrance details come
// from the field photographs and the walk-in video of 2026-12-20.
//
// Local frame: x runs from the tower (-x, south-east) to the far wing (+x,
// north-west); z runs from the lake side (-z, south-west) to the forecourt
// (+z, north-east). Horizontal units are campus units, heights are metres.
const S = 3.9, PODIUM = 5, TOWER = 17, BAY = 1.96
const clay = '#9c5847', clayDeep = '#7c4335', trim = '#8a6a5a', stone = '#d3c9b6'
const alum = '#bdc1bf', charcoal = '#374449', steel = '#5b666b', plinth = '#978e80'

const materials = new Map()
function painted(key, w, h, paint, params = {}) {
  if (materials.has(key)) return materials.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  let seed = 7919
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  paint(ctx, random)
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const material = new THREE.MeshStandardMaterial({ map, roughness: .86, ...params })
  materials.set(key, material)
  return material
}

// One texture repeat is eight bays wide and four storeys high.
function terracotta(kind) {
  const tower = kind === 'tower'
  return painted('third-' + kind, 1536, 768, (ctx, r) => {
    const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
    rect(0, 0, 1536, 768, tower ? '#95523f' : clay)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
      ctx.save()
      ctx.translate(192 * i, 192 * j)
      // Square terracotta panels with fine joints.
      rect(0, 0, 192, 192, 'rgba(70,24,12,' + (r() * .09) + ')')
      for (let k = 0; k < 192; k += 48) { rect(k, 0, 1, 192, 'rgba(40,18,10,.3)'); rect(0, k, 192, 1, 'rgba(40,18,10,.24)') }
      const wide = tower ? 122 : 70, high = tower ? 128 : 152
      const x = (192 - wide) / 2, y = tower ? 28 : 20
      rect(x - 8, y - 7, wide + 16, high + 14, 'rgba(34,14,10,.45)')
      rect(x - 3, y - 3, wide + 6, high + 6, '#33241f')
      const grad = ctx.createLinearGradient(0, y, 0, y + high)
      const v = r()
      grad.addColorStop(0, '#273b45')
      grad.addColorStop(.2, v < .4 ? '#4d7182' : '#5b8090')
      grad.addColorStop(.7, '#3a5662')
      grad.addColorStop(1, '#24373f')
      rect(x, y, wide, high, grad)
      if (v < .46) rect(x + 3, y + 3, wide - 6, Math.floor((.22 + r() * .6) * high), 'rgba(216,212,198,.56)')
      else if (v < .6) rect(x + 3, y + 3, (wide - 6) * (.28 + r() * .4), high - 6, 'rgba(228,224,210,.4)')
      else rect(x, y, wide, high, 'rgba(6,20,26,' + (r() * .2) + ')')
      rect(x + wide / 2 - 1.5, y, 3, high, '#22282b')
      rect(x, y + high * (tower ? .5 : .3), wide, 2.5, '#22282b')
      rect(x, y, wide, 2, '#22282b')
      rect(x, y + high - 2, wide, 2, '#22282b')
      rect(x, y, 2, high, '#22282b')
      rect(x + wide - 2, y, 2, high, '#22282b')
      rect(x - 5, y + high + 3, wide + 10, 3, '#d6cfbd')
      rect(x - 5, y + high + 6, wide + 10, 4, 'rgba(30,20,14,.3)')
      if (!tower && r() < .3) { rect(x + 4, y + high - 30, 40, 3, '#c9c6ba'); rect(x + 4, y + high - 12, 40, 3, '#c9c6ba') }
      if (r() < .08) rect(x + wide * .18, y + high - 24, 32, 18, '#c9c7bd')
      ctx.restore()
    }
  })
}

// Glass curtain wall: four bays by four storeys per repeat.
function curtain() {
  return painted('third-curtain', 768, 768, (ctx, r) => {
    const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      ctx.save()
      ctx.translate(192 * i, 192 * j)
      const grad = ctx.createLinearGradient(0, 0, 192, 192)
      grad.addColorStop(0, r() < .5 ? '#8fb0bd' : '#86a8b6')
      grad.addColorStop(.55, '#628697')
      grad.addColorStop(1, '#4c6c7b')
      rect(0, 0, 192, 192, grad)
      if (r() < .4) rect(6, 26, 180, 40 + r() * 70, 'rgba(226,224,214,.42)')
      rect(0, 0, 192, 22, 'rgba(52,66,72,.55)')
      rect(0, 0, 192, 3, '#3c474c')
      rect(0, 0, 3, 192, '#3c474c')
      rect(94, 22, 3, 170, '#46535a')
      rect(0, 106, 192, 2.5, '#46535a')
      ctx.restore()
    }
  }, { roughness: .24, metalness: .12 })
}

function canopyGlass() {
  if (!materials.has('third-canopy')) {
    const m = new THREE.MeshStandardMaterial({ color: '#d4e6ec', roughness: .12, metalness: .1, transparent: true, opacity: .46, side: THREE.DoubleSide, depthWrite: false })
    materials.set('third-canopy', m)
  }
  return materials.get('third-canopy')
}

// Round blue and white seal mounted high on the north-west wing.
function seal() {
  if (!materials.has('third-seal')) {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 320
    const ctx = canvas.getContext('2d')
    const disc = (r, c) => { ctx.beginPath(); ctx.arc(160, 160, r, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill() }
    disc(158, '#f4f1e8')
    disc(146, '#27508f')
    disc(104, '#f4f1e8')
    disc(96, '#e9eef2')
    ctx.fillStyle = '#f4f1e8'
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12
      ctx.save()
      ctx.translate(160 + 125 * Math.cos(a), 160 + 125 * Math.sin(a))
      ctx.rotate(a + Math.PI / 2)
      ctx.fillRect(-7, -9, 14, 18)
      ctx.restore()
    }
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#19495a'
    ctx.lineWidth = 12
    ctx.beginPath(); ctx.arc(160, 168, 52, Math.PI, 2 * Math.PI); ctx.stroke()
    ctx.beginPath(); ctx.arc(160, 168, 30, Math.PI, 2 * Math.PI); ctx.stroke()
    ctx.fillStyle = '#d38043'
    ctx.beginPath(); ctx.arc(160, 158, 10, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#268583'
    ctx.lineWidth = 9
    for (const [y, len] of [[186, 62], [204, 44], [222, 24]]) { ctx.beginPath(); ctx.moveTo(160 - len, y); ctx.lineTo(160 + len, y); ctx.stroke() }
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    materials.set('third-seal', new THREE.MeshStandardMaterial({ map, roughness: .7, transparent: true, alphaTest: .4 }))
  }
  return materials.get('third-seal')
}

export function buildThird(kit) {
  const { group, box, cylinder, block, floor, sign, mat } = kit

  // Textured block whose texture repeats in whole bays and storeys.
  function skin(x, z, w, d, y0, storeys, material, yaw = 0) {
    const h = storeys * S
    const body = box(x, y0 + h / 2, z, w, h, d, material, yaw)
    body.geometry = body.geometry.clone()
    const uv = body.geometry.attributes.uv
    const bays = len => Math.max(1, Math.round(len / BAY)) / 8
    const u = bays(w), side = bays(d), v = storeys / 4
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (i < 8 ? side : u), uv.getY(i) * v)
    return body
  }

  // A block of the building with its projecting terracotta frame grid.
  // faces: x and X are the faces at x0 and x1, z and Z the faces at z0 and z1.
  function mass({ x0, x1, z0, z1 }, y0, storeys, kind, faces = 'xXzZ', fin = .3) {
    const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = storeys * S, top = y0 + h
    skin(x, z, w, d, y0, storeys, terracotta(kind))
    if (!y0) { block(x, z, w, d); box(x, .23, z, w + .2, .46, d + .2, plinth) }
    const nx = Math.max(1, Math.round(w / BAY)), nz = Math.max(1, Math.round(d / BAY))
    for (const face of faces) {
      const alongX = face === 'z' || face === 'Z', s = face === 'x' || face === 'z' ? -1 : 1
      const len = alongX ? w : d, n = alongX ? nx : nz, off = (alongX ? d : w) / 2 + fin / 2 - .03
      for (let i = 0; i <= n; i++) {
        const u = -len / 2 + len * i / n
        if (alongX) box(x + u, y0 + h / 2, z + s * off, .36, h, fin, trim)
        else box(x + s * off, y0 + h / 2, z + u, fin, h, .36, trim)
      }
      for (let f = 0; f <= storeys; f++) {
        const y = y0 + f * S
        if (alongX) box(x, y, z + s * (off - .04), w + .26, .42, fin - .02, trim)
        else box(x + s * (off - .04), y, z, fin - .02, .42, d + .26, trim)
      }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(x + sx * (w / 2 - .12), y0 + h / 2, z + sz * (d / 2 - .12), .68, h, .68, trim)
    box(x, top + .3, z, w + .5, .6, d + .5, trim)
    box(x, top + .66, z, w + .7, .14, d + .7, stone)
    return top
  }

  // Flight of steps with handrails. dir is the unit step direction in x or z.
  function steps(x, z, width, y, count, dir, tread = .24) {
    const rise = y / (count + 1)
    for (let i = 0; i < count; i++) {
      const top = y - (i + 1) * rise, along = (i + .5) * tread
      if (dir === '-z') box(x, top / 2, z - along, width, top, tread, stone)
      else if (dir === '-x') box(x - along, top / 2, z, tread, top, width, stone)
      else if (dir === '+x') box(x + along, top / 2, z, tread, top, width, stone)
      else if (dir === '+z') box(x, top / 2, z + along, width, top, tread, stone)
    }
    const run = count * tread
    for (const side of [-1, 1]) {
      const o = side * (width / 2 - .08)
      for (let i = 0; i <= count; i += 2) {
        const along = i * tread, py = y - i * rise + .45
        if (dir === '-z') box(x + o, py, z - along, .05, .9, .05, steel)
        else if (dir === '-x') box(x - along, py, z + o, .05, .9, .05, steel)
        else if (dir === '+x') box(x + along, py, z + o, .05, .9, .05, steel)
        else if (dir === '+z') box(x + o, py, z + along, .05, .9, .05, steel)
      }
      const len = Math.hypot(run, y), tilt = Math.atan2(y / 1.775, run)
      if (dir === '-z') { const rail = box(x + o, y / 2 + .92, z - run / 2, .06, .06, len, steel); rail.rotation.x = -tilt }
      else if (dir === '+z') { const rail = box(x + o, y / 2 + .92, z + run / 2, .06, .06, len, steel); rail.rotation.x = tilt }
      else { const rail = box(x + (dir === '-x' ? -run / 2 : run / 2), y / 2 + .92, z + o, len, .06, .06, steel); rail.rotation.z = dir === '-x' ? -tilt : tilt }
    }
    return run
  }

  const lit = new THREE.MeshBasicMaterial({ color: '#fff6dc' })

  // ---------------------------------------------------------------- tower
  // The end face is about a quarter of the height in the lake photographs, so
  // the slab is slender: 9.6 units wide (17 m) and 30 units long (53 m).
  const T = { x0: -21.55, x1: -11.95, z0: -36.35, z1: -6.35 }
  const tx = (T.x0 + T.x1) / 2, tz = (T.z0 + T.z1) / 2
  // The podium storeys of the tower have taller, wider-spaced windows than
  // the deep grid of the floors above.
  mass(T, 0, PODIUM, 'podium', 'xXzZ', .4)
  const towerTop = mass(T, PODIUM * S, TOWER - PODIUM, 'tower', 'xXzZ', .44)
  // Stair enclosure, vents and masts on the tower roof.
  box(tx, towerTop + 1.6, tz + 6, 5.2, 3.2, 8.5, trim)
  box(tx, towerTop + 3.3, tz + 6, 5.6, .2, 8.9, alum)
  for (let i = 0; i < 3; i++) box(tx, towerTop + 1.1 + i * .5, tz - 4 - i * 3.4, 1.5, 1.1, 1.7, alum)
  for (const [x, z] of [[T.x0 + 1.6, T.z0 + 1.6], [T.x1 - 1.6, T.z0 + 1.6], [T.x0 + 1.6, T.z1 - 1.6], [T.x1 - 1.6, T.z1 - 1.6]]) cylinder(x, towerTop + 2.4, z, .05, .05, 4.6, steel, 6)
  // Name and number on the lake-side end of the tower.
  box(tx, PODIUM * S + 2.3, T.z0 - .5, 8.4, 1.4, .2, '#67493a')
  sign('3 号 教 学 楼', tx, PODIUM * S + 2.3, T.z0 - .62, 7.4, .92, '#fff2d8', null, Math.PI)
  sign('3', tx, PODIUM * S + 11.5, T.z0 - .5, 2.8, 4.4, '#f7f3e8', null, Math.PI)

  // ------------------------------------------------------- podium masses
  // Five-storey podium beside and beyond the tower along the south-east side.
  mass({ x0: T.x1, x1: -6.85, z0: T.z0, z1: T.z1 }, 0, PODIUM, 'podium', 'Xz')
  const NE = { x0: -21.5, x1: -8.3, z0: T.z1, z1: 38.6 }
  mass(NE, 0, PODIUM, 'podium', 'xXZ')
  const BAR = { x0: -8.3, x1: 13.9, z0: 28.4, z1: 38.5 }
  mass(BAR, 0, PODIUM, 'podium', 'zZ')
  const NW = { x0: 13.9, x1: 24.6, z0: -35.9, z1: 22 }
  mass(NW, 0, PODIUM, 'podium', 'xXzZ')
  // The forecourt end of the far wing rises one storey above the bar.
  mass({ x0: NW.x0, x1: NW.x1, z0: 22, z1: 38.5 }, 0, PODIUM + 1, 'podium', 'xXzZ')
  // Raised bridge across the court, with a passage underneath.
  mass({ x0: -6.85, x1: 13.9, z0: -9.4, z1: -8.5 }, S, 2, 'podium', 'zZ', .22)

  // University seal high on the lake end and the parking side of the wing.
  for (const [x, z, turn] of [[(NW.x0 + NW.x1) / 2, NW.z0 - .5, Math.PI], [NW.x1 + .5, -27, Math.PI / 2]]) {
    const emblem = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), seal())
    emblem.position.set(x, 15.3, z)
    emblem.rotation.y = turn
    group.add(emblem)
  }

  // ------------------------------------------- lake-side glass atrium
  const A = { x0: -6.85, x1: 13.9, z0: -36.3, z1: -26.3 }
  const ah = 4 * S, glass = curtain(), ax = (A.x0 + A.x1) / 2, aw = A.x1 - A.x0
  const door = { x0: 1.9, x1: 4.7 }, lobbyTop = 2 * S + .9
  // Lake facade: full-height glass either side of the door, upper floors above it.
  const panel = (x0, x1, y0, y1, z, depth, material) => {
    const b = skin((x0 + x1) / 2, z, x1 - x0, depth, y0, (y1 - y0) / S, material)
    block((x0 + x1) / 2, z, x1 - x0, depth)
    return b
  }
  panel(A.x0, door.x0, 0, ah, A.z0 + .13, .26, glass)
  panel(door.x1, A.x1, 0, ah, A.z0 + .13, .26, glass)
  skin((door.x0 + door.x1) / 2, A.z0 + .13, door.x1 - door.x0, .26, S, 3, glass)
  panel(A.x0, A.x1, 0, ah, A.z1 - .13, .26, glass)
  const nb = Math.round(aw / BAY)
  for (let i = 0; i <= nb; i++) {
    const x = A.x0 + aw * i / nb
    const inDoor = x > door.x0 + .1 && x < door.x1 - .1
    box(x, (inDoor ? S + ah : ah) / 2, A.z0 - .05, .14, inDoor ? ah - S : ah, .2, alum)
    box(x, ah / 2, A.z1 + .05, .14, ah, .2, alum)
  }
  for (let f = 1; f < 4; f++) {
    box(ax, f * S, A.z0 - .05, aw, .2, .2, alum)
    box(ax, f * S, A.z1 + .05, aw, .2, .2, alum)
  }
  box(ax, ah + .12, (A.z0 + A.z1) / 2, aw + .3, .28, A.z1 - A.z0 + .3, alum)
  // Low curved translucent roof over the atrium.
  {
    const R = (A.z1 - A.z0) / 2, shell = new THREE.CylinderGeometry(R, R, aw, 20, 1, true, 0, Math.PI)
    shell.rotateZ(Math.PI / 2)
    const roof = new THREE.Mesh(shell, canopyGlass())
    roof.position.set(ax, ah + .26, (A.z0 + A.z1) / 2)
    roof.scale.y = 1.9 / 1.775 / R
    group.add(roof)
    for (let i = 0; i <= 6; i++) {
      const rib = new THREE.Mesh(shell, mat(steel))
      rib.position.set(A.x0 + aw * i / 6, ah + .26, (A.z0 + A.z1) / 2)
      rib.scale.set(.012, 1.9 / 1.775 / R * 1.03, 1.02)
      group.add(rib)
    }
  }
  // Lobby: raised floor, ceiling, columns, desk and lights.
  const lobby = { x0: A.x0 + .2, x1: A.x1 - .2, z0: A.z0 + .26, z1: A.z1 - .26 }
  box(ax, .45, (A.z0 + A.z1) / 2, aw - .4, .9, A.z1 - A.z0 - .5, '#d9d3c6')
  box(ax, lobbyTop + .15, (A.z0 + A.z1) / 2, aw - .4, .3, A.z1 - A.z0 - .5, '#e9e5da')
  for (const x of [-2.4, 2.2, 6.8, 10.6]) for (const z of [-33.4, -29.2]) cylinder(x, .9 + (lobbyTop - .9) / 2, z, .32, .32, lobbyTop - .9, stone, 14)
  box(8.8, 1.45, -28.4, 5.2, 1.1, 1.1, '#7a4a36')
  box(8.8, 2.04, -28.4, 5.5, .08, 1.3, '#e8e2d2')
  for (const x of [-3, 1.4, 5.8, 10.2]) for (const z of [-33.6, -29.4]) {
    box(x, lobbyTop - .04, z, 2.6, .08, .5, lit)
  }
  box(-14.2 + 17.5, 3.6, A.z1 - .32, 7.5, 2.2, .06, '#b5553f')
  // Door frame and the coffee shop sign above the entrance.
  for (const x of [door.x0, door.x1]) box(x, .9 + 3.1 / 2, A.z0 + .1, .16, 3.1, .3, charcoal)
  box((door.x0 + door.x1) / 2, 4.0, A.z0 + .1, door.x1 - door.x0, .16, .3, charcoal)
  sign('COTTI COFFEE', (door.x0 + door.x1) / 2, 4.55, A.z0 - .07, 5.6, .66, '#f3efe6', '#2b2422', Math.PI)
  // Landing, steps, ramp, glass balustrade and the canopy on angled braces.
  const land = { x0: -2.6, x1: 9.2, z0: A.z0 - 3.4, z1: A.z0 }, lift = .9
  box((land.x0 + land.x1) / 2, lift / 2, (land.z0 + land.z1) / 2, land.x1 - land.x0, lift, land.z1 - land.z0, stone)
  const run = steps(3.3, land.z0, 6, lift, 6, '-z')
  box(land.x0 + .06, lift + .55, (land.z0 + land.z1) / 2, .08, 1.1, land.z1 - land.z0, canopyGlass())
  for (const x of [land.x0 + .06, 6.4, land.x1 - .06]) for (const z of [land.z0 + .1, land.z1 - .1]) box(x, lift + .55, z, .08, 1.1, .08, steel)
  box((land.x0 + land.x1) / 2, lift + 1.12, land.z0 + .06, land.x1 - land.x0, .06, .08, steel)
  const ramp = { x0: land.x1, x1: land.x1 + 6.2 }
  const slope = Math.atan2(lift / 1.775, ramp.x1 - ramp.x0)
  const rampSlab = box((ramp.x0 + ramp.x1) / 2, lift / 2 - .1, (land.z0 + land.z1) / 2, Math.hypot(ramp.x1 - ramp.x0, lift / 1.775), .2, land.z1 - land.z0 - .3, stone)
  rampSlab.rotation.z = -slope
  for (const z of [land.z0 + .1, land.z1 - .1]) {
    box((ramp.x0 + ramp.x1) / 2, lift / 2 + .2, z, ramp.x1 - ramp.x0, .5, .12, stone)
    const rail = box((ramp.x0 + ramp.x1) / 2, lift / 2 + 1.05, z, Math.hypot(ramp.x1 - ramp.x0, lift / 1.775), .06, .06, steel)
    rail.rotation.z = -slope
  }
  {
    const c = box(3.3, 4.95, A.z0 - 1.75, 11.4, .12, 3.5, canopyGlass())
    c.rotation.x = .05
    box(3.3, 4.86, A.z0 - 3.46, 11.4, .14, .14, steel)
    for (const x of [-2.2, 1.4, 5.2, 8.8]) {
      const brace = cylinder(x, 5.75, A.z0 - 1.7, .055, .055, 6.1, steel, 8)
      brace.rotation.x = Math.atan2(3.3, 1.5 / 1.775)
    }
  }
  // Planter between the landing and the path.
  box(3.3, .3, land.z0 - run - 1.5, 9, .6, 1.6, '#9c5a48')
  box(3.3, .62, land.z0 - run - 1.5, 8.6, .1, 1.2, '#6d7a4a')
  floor((x, z) => {
    if (x > lobby.x0 && x < lobby.x1 && z > lobby.z0 && z < lobby.z1) return lift
    if (x >= land.x0 && x <= land.x1 && z >= land.z0 && z <= A.z0 + .3) return lift
    if (x > door.x0 - .2 && x < door.x1 + .2 && z > A.z0 - .3 && z < A.z0 + .6) return lift
    if (x > 3.3 - 3 && x < 3.3 + 3 && z < land.z0 && z >= land.z0 - run) return lift * (1 - (land.z0 - z) / run)
    if (x >= ramp.x0 && x <= ramp.x1 && z >= land.z0 && z <= land.z1) return lift * (ramp.x1 - x) / (ramp.x1 - ramp.x0)
    return null
  })

  // ------------------------------------------------ south-east entrance
  // Between Teaching 2 and this building, at the foot of the tower: glass
  // front, sloping canopy on angled braces and a wide flight of steps.
  {
    const face = T.x0, z = -12, w = 11
    box(face - .1, .9 + 1.85, z, .2, 3.7, w, glass)
    box(face - .22, .9 + 1.3, z, .1, 2.6, 2.8, charcoal)
    box(face - .24, .9 + 2.72, z, .12, .14, 3, alum)
    for (const dz of [-5.5, -2.75, 0, 2.75, 5.5]) box(face - .2, .9 + 1.85, z + dz, .16, 3.7, .14, alum)
    const c = box(face - 2.1, 4.85, z, 4.2, .12, w + 2.4, canopyGlass())
    c.rotation.z = Math.atan2(.75 / 1.775, 4.2)
    box(face - 4.14, 4.5, z, .14, .14, w + 2.4, steel)
    for (const dz of [-6.2, -3.1, 0, 3.1, 6.2]) {
      const brace = cylinder(face - 1.95, 5.55, z + dz, .055, .055, 6.6, steel, 8)
      brace.rotation.z = -Math.atan2(3.7, 1.9 / 1.775)
    }
    box(face - 1.4, .45, z, 2.8, .9, w - 1, stone)
    const r = steps(face - 2.8, z, 7, .9, 5, '-x')
    floor((x, zz) => {
      if (zz > z - (w - 1) / 2 && zz < z + (w - 1) / 2 && x <= face && x >= face - 2.8) return .9
      if (zz > z - 3.5 && zz < z + 3.5 && x < face - 2.8 && x >= face - 2.8 - r) return .9 * (1 - (face - 2.8 - x) / r)
      return null
    })
  }

  // ------------------------------------------------- forecourt front
  // Glass front with the building name on the end block and the bar.
  {
    const face = 38.5
    box(1, 1.5 * S, face + .13, 14, 3 * S, .26, glass)
    for (let i = 0; i <= 7; i++) box(-6 + i * 2, 1.5 * S, face + .3, .14, 3 * S, .16, alum)
    box(1, 3 * S + .2, face + .8, 16.2, .38, 1.6, charcoal)
    box(1, 6.05, face + .1, 10.13, 1.27, .18, '#67493a')
    sign('3 号 教 学 楼', 1, 6.05, face + .21, 9, .85, '#fff2d8')
  }

  // ------------------------------------------------ parking-side entrance
  // On the north-west face of the far wing: steps between two ramps.
  {
    const z = 2, face = NW.x1
    box(face + .1, .9 + 1.85, z, .2, 3.7, 10, glass)
    box(face + .22, .9 + 1.3, z, .1, 2.6, 3.2, charcoal)
    for (const dz of [-5, -1.7, 1.7, 5]) box(face + .2, .9 + 1.85, z + dz, .16, 3.7, .14, alum)
    box(face + 1.5, 4.7, z, 3.2, .22, 12, stone)
    box(face + 1.5, 4.86, z, 3.4, .1, 12.2, alum)
    box(face + 1.3, .45, z, 2.6, .9, 10.4, stone)
    const r = steps(face + 2.6, z, 6, .9, 5, '+x')
    for (const s of [-1, 1]) {
      const slab = box(face + 1.2, .35, z + s * 8.2, 2.2, .2, 6.06, stone)
      slab.rotation.x = s * Math.atan2(.9 / 1.775, 6)
      box(face + 2.3, .5, z + s * 8.2, .12, .5, 6, stone)
    }
    floor((x, zz) => {
      if (x >= face && x <= face + 2.6 && zz > z - 5.2 && zz < z + 5.2) return .9
      if (zz > z - 3 && zz < z + 3 && x > face + 2.6 && x <= face + 2.6 + r) return .9 * (1 - (x - face - 2.6) / r)
      if (x >= face && x <= face + 2.4 && Math.abs(zz - z) >= 5.2 && Math.abs(zz - z) <= 11.2) return .9 * (1 - (Math.abs(zz - z) - 5.2) / 6)
      return null
    })
  }

  // ------------------------------------------------- car park gantry
  {
    const gz = 42, gx = -30
    for (const x of [gx - 4.9, gx + 4.9]) { box(x, 2.8, gz, .3, 5.6, .3, steel); block(x, gz, .5, .5) }
    box(gx, 5.35, gz, 10.1, .34, .34, steel)
    box(gx, 5.35, gz + .2, 7.4, 1.5, .12, '#2f5fa8')
    sign('地下车库  入口  P', gx, 5.35, gz + .27, 6.6, .9, '#f5f7fb')
    box(gx + 3.9, 1.2, gz + 2.4, 1.7, 2.4, 1.7, '#e9e4d6')
    box(gx + 3.9, 2.48, gz + 2.4, 2.1, .14, 2.1, charcoal)
    block(gx + 3.9, gz + 2.4, 1.7, 1.7)
    box(gx + 2.1, 1.05, gz + 2.4, .24, 1.1, .24, '#d9d6cc')
    box(gx - .4, 1.0, gz + 2.4, 4.6, .1, .1, '#d8452f')
  }
}
