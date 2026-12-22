import {registration} from '../survey.js'
import * as THREE from 'three'
import {painted,storey,stone,ivory,alum,charcoal,brick} from './facade.js'

export function buildSeventh(kit,{wing,sideWing,between,glassEnd,skin}) {
  const {box,cylinder,group,mat}=kit
  sideWing([-11.9,-9.15],[-11.8,13.45],8.95,5,'lab')
  sideWing([7.85,-9],[8.3,15.9],6.75,5,'lab')
  between([-11.5,-8],[10.2,-8.35],8.25,5,'lab')
  between([-12.85,14.95],[10.9,14.15],6.95,5,'lab')
  wing(-1.1,10,3.95,6.05,4,'lab')
  glassEnd(8.5,15.8,6.05,5.1,5,false)

  // Keep the surveyed diagonal edge. Both the skylight and beam gaps clear the parapet.
  const h=storey*5+.56, edge=x=>-20.7+(x+15.25)*8.4/28.25
  const outline=new THREE.Shape([[-15.25,20.7],[13,12.3],[13,9.5],[-15.25,9.5]].map(([x,y])=>new THREE.Vector2(x,y)))
  const light=new THREE.Path()
  light.absarc(3.3,13.76,1.06,0,2*Math.PI,true)
  outline.holes.push(light)
  for(let i=0;i<8;i++) {
    const x=-8.2+i*1.14, end=x+.87
    const gap=new THREE.Path()
    gap.moveTo(x,12.66);gap.lineTo(end,12.66)
    gap.lineTo(end,-edge(end)-1.52);gap.lineTo(x,-edge(x)-1.52)
    gap.closePath()
    outline.holes.push(gap)
  }
  const canopy=new THREE.ExtrudeGeometry(outline,{depth:.52,bevelEnabled:false,curveSegments:18})
  canopy.rotateX(-Math.PI/2)
  const roof=new THREE.Mesh(canopy,mat(ivory))
  roof.position.y=h
  group.add(roof)
  const cladding=painted('seven-columns',128,1040,ctx=>{
    const metal=ctx.createLinearGradient(0,0,128,0)
    metal.addColorStop(0,'#e6e8ea');metal.addColorStop(.25,'#a2a9b2')
    metal.addColorStop(.55,'#f4f6f6');metal.addColorStop(.8,'#a9aeb4');metal.addColorStop(1,'#e6e8ea')
    ctx.fillStyle=metal;ctx.fillRect(0,0,128,1040)
    ctx.fillStyle='#80858a'
    for(let i=1;i<13;i++) ctx.fillRect(0,i*80,128,2)
  })
  for(const x of [-7.4,-3,1.4]) cylinder(x,h/2-.03,edge(x)+.78,.32,.32,h+.06,cladding,20)
  skin(7.25,-12.3,5.4,1.02,5,'glass')
  box(7.25,h-.3,-12.3,5.4,.6,1.02,charcoal)
  for(let i=1;i<5;i++) box(7.25,i*storey,-12.84,5.42,.11,.09,alum)

  // The open galleries turn back to the brick wing above the clear ground floor.
  skin(-11.4,-10.8,4.7,3.76,4,'gallery',storey)
  box(-11.4,h-.3,-11.13,4.72,.6,3.14,ivory)
  box(-14.23,(h+3.7)/2,-11.6,1.96,h-3.7,5.12,brick)
  const letters=painted('seven-name',160,800,ctx=>{
    ctx.font='bold 124px "STKaiti","KaiTi",serif'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=charcoal
    for(const [i,ch] of [...'7号教学楼'].entries()) ctx.fillText(ch,80,84+i*160)
  })
  letters.alphaTest=.42
  const title=new THREE.Mesh(new THREE.PlaneGeometry(.86,7.75),letters)
  title.position.set(-14.23,14.1,-14.2)
  title.rotation.y=Math.PI
  group.add(title)
  for(let f=1;f<5;f++) {
    const y=f*storey
    box(-10.85,y,-13.01,4.84,.36,2.32,ivory)
    box(-10.85,y+.12,-14.16,4.82,.43,.13,brick)
    for(let i=0;i<4;i++) {
      box(-10.85,y+.4+i*.28,-14.08,4.83,.062,.055,charcoal)
      box(-8.52,y+.4+i*.28,-13.04,.055,.062,2.12,charcoal)
    }
    for(const x of [-13.2,-10.86,-8.52]) box(x,y+.72,-14.08,.07,1.1,.07,charcoal)
    for(let i=0;i<6;i++) box(-10.85,y-.22,-13.96+i*.22,4.78,.1,.07,'#8b755d')
  }

  // Align the glazed entrance with the path and the slight turn of the +Z wall.
  kit.atSite(registration(0,0,-1.95,18.06,Math.atan2(.8,23.75)),()=>{
    skin(0,.12,7.2,.44,2,'glass')
    for(let i=-2;i<=2;i++) box(i*1.2,3.9,.36,.048,7.8,.07,charcoal)
    for(const y of [3.9,5.04,7.76]) box(0,y,.4,7.26,.12,.1,alum)
    for(const s of [-1,1]) {
      box(s*3.68,3.9,.2,.29,7.8,.56,brick)
      box(s*1.29,1.47,.42,.18,2.94,.28,ivory)
      box(s*.61,1.34,.42,1.17,2.68,.09,'#263f49')
      box(s*.1,1.28,.51,.035,.8,.1,alum)
    }
    box(0,2.83,.42,2.76,.31,.29,ivory)
    box(0,7.9,.26,7.68,.21,1.04,stone)
  })
}
