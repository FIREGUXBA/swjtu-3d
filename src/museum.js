import * as T from 'three'
import {crest} from './identity.js'
import {canvasMap} from './kit.js'

// An interpretive ground-floor gallery, located in the south wing of 4 教.
// The exhibition themes follow the university archives. The cases, relief,
// truss model and circulation are original, not a measured interior survey.
export function buildMuseum(k){
  const {box,sign,block,cylinder}=k
  const brass='#cc9d60', dark='#3d3029', stone='#ebdebf',red='#82332a',rail='#374249'
  const lamp=new T.MeshStandardMaterial({color:'#fff4cd',emissive:'#ffe4ae',emissiveIntensity:2.5})
  const solid=(x,y,z,w,h,d,m)=>{box(x,y,z,w,h,d,m);block(x,z,w,d)}
  const marble=canvasMap(512,512,(c,w)=>{
    c.fillStyle='#d5c9b5';c.fillRect(0,0,w,w)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.fillStyle=['#e6ddd0','#f2e9db','#e9e1d2','#eae1d4'][(i*43+j*33+i%3*j)%4]
      c.fillRect(i*64,j*64,63,63)
    }
  })
  marble.wrapT=marble.wrapS=T.RepeatWrapping;marble.repeat.set(8,7)
  box(0,.035,29,37,.1,28.4,new T.MeshStandardMaterial({map:marble,roughness:.36}))
  k.floor((x,z)=>Math.abs(x)<18.5&&z>=14.8&&z<43.2?.085:null)
  box(0,7.45,28.6,37.1,.44,29.2,stone)
  solid(0,3.63,15.5,36,7.25,.66,red)
  for(const s of [-1,1]){
    solid(18*s,3.7,28.75,1,7.4,28.6,stone)
    solid(10.41*s,3.75,42.45,16.15,7.5,1.1,'#53666c')
    for(let j=0;j<9;j++){
      const x=s*(2.45+j*1.94)
      box(x,3.76,43,.145,7.52,.28,dark)
      box(x,3.76,41.86,.118,7.52,.17,dark)
    }
    for(const h of [1.3,3.25,4.22,6.48])box(s*10.4,h,43.03,15.86,.12,.15,brass)
    solid(s*4.86,2.34,44.11,.61,4.68,.64,'#b38b65')
    box(s*2.37,1.7,43.75,.16,3.4,1.6,dark)
    block(s*2.37,43.75,.16,1.6)
    box(s*2.25,1.5,44.11,.09,1,.06,brass)
    box(s*4,.093,33,.077,.012,19.8,brass)
    for(const x of [5.2,12.9])for(const z of [20.6,30.7,39.2]){
      solid(s*x,3.5,z,.72,7,.72,stone)
      box(s*x,.37,z,.81,.67,.81,dark)
      box(s*x,6.87,z,.96,.66,.96,brass)
      box(s*x,6.56,z,.88,.085,.88,lamp)
    }
    for(let j=0;j<12;j++)box(s*(4.2+j*.255),3.49,17.21,.148,6.9,.42,j%2?brass:dark)
    for(let j=0;j<3;j++){
      const z=22.6+j*6.9
      solid(s*10,.49,z,4.7,.88,1.43,dark)
      box(s*10,.96,z,4.76,.11,1.47,brass)
      box(s*10,1.106,z,4.6,.18,1.39,stone)
      box(s*10,2.16,z-.5,4.7,2.21,.27,red)
      for(let i=-3;i<=3;i++){
        const h=.15+(i*i+2*j+5)%5*.062
        box(s*10+i*.51,1.2+h/2,z+.26,.42,h,.55,i%2?stone:'#aa6644')
      }
      sign((s<0?['山海关','唐 山','平 越']:['峨 眉','成 都','犀 浦'])[j],s*10,2.57,z-.338,2.63,.59,'#ffe9bd')
    }
    for(let i=-2;i<=2;i++){
      box(s*16.95,3.5,29+i*5.2,.74,6.2,4.8,i%2?'#a3684b':dark)
      box(s*16.5,6.36,29+i*5.2,.095,.095,4.44,lamp)
    }
  }
  for(let i=-10;i<=10;i++)box(i*1.66,7.13,29,.28,.35,26.87,dark)
  for(let j=0;j<6;j++){
    box(0,6.93,18.5+j*4.53,34,.16,.28,'#aa784e')
    box(0,6.84,18.5+j*4.53,32,.04,.11,lamp)
  }
  box(0,5.68,43.3,13.6,3.44,1.2,red)
  box(0,4.25,44.24,14.2,.47,3.8,dark)
  box(0,4.4,46.15,14.21,.15,.09,brass)
  sign('西南交通大学校史博物馆',0,5.77,43.93,11.5,1.14,'#ffe1a5')
  box(0,3.81,17,8.45,7,.48,red)
  box(0,5.58,17.265,1.05,2.07,.047,crest('#f2e2c7'))
  sign('竢 实 扬 华    自 强 不 息',0,3.63,17.27,7.74,.87,'#ffe2ac')
  sign('1 8 9 6     —     2 0 2 6',0,2.56,17.27,5.51,.47,'#f2d7a6')
  // Double-deck exhibition model. Explicit truss bars cast parallax from both sides.
  solid(0,.45,24.2,8.08,.74,1.85,dark)
  box(0,.83,24.2,8.08,.07,1.85,brass)
  box(0,.905,24.2,7.96,.088,1.77,'#4b8586')
  sign('钱 塘 江 大 桥    ·    桥 梁 模 型',0,.52,25.134,3.1,.31,'#ffe2a7')
  for(let j=-3;j<=3;j++){
    const x=1.24*j
    box(x,1.14,24.2,.104,.48,.64,stone)
    box(x,1.38,24.2,.15,.1,.73,stone)
  }
  for(const y of [1.45,2.054])box(0,y,24.2,7.61,.061,.66,rail)
  for(const s of [-1,1])for(let i=0;i<36;i++){
    const x=-3.72+i*7.44/36
    const at=24.2+s*.294
    box(x,1.75,at,.024,.585,.031,rail)
    box(x+.103,1.75,at,.027,.612,.037,brass).rotation.z=(i%2?1:-1)*.343
    box(x,2.17,at,.014,.18,.014,rail)
    box(x+.103,2.256,at,.21,.023,.023,rail)
  }
  for(let i=0;i<8;i++){
    const x=i*.422-2.24
    box(x,1.59,24.2,.39,.21,.22,red)
    box(x,1.64,24.2,.36,.07,.23,'#cfe4df')
  }
  for(const side of [-1,1])for(const z of [22.94,25.44])for(let i=1;i<4;i++){
    cylinder(side*i*1.34,.56,z,.035,.075,.95,brass,8)
  }
}
