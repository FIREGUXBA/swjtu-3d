import {entranceLane,floorHeight,walkHeight} from './layout.js'

// A test-only overlay, also available in the offline build via ?trial=deck.
// Time completed render submissions, excluding still-camera throttling.
export function trial(nav,query,canvas){
  const stops={
    entrance:['馆前广场',[entranceLane,-55,entranceLane,11.1,-20],0],
    portico:['入口门廊',[entranceLane,-28.7,0,12.6,-21],floorHeight],
    sign:['馆名墙',[15,-46,17.7,12,-28],0],
    deck:['二楼平台',[-9.36,5.17,-26,10.2,11.32],floorHeight],
    stairs:['折返梯',[-6.5,6.5,-11.6,4.06,6.5],floorHeight],
    lower:['一楼柱廊',[-7.25,4.58,-18,2.1,7.77],walkHeight],
    bank:['对岸树下',[13,74,0,11,0],0],
    front:['全景']
  }
  const panel=document.createElement('details')
  panel.id='lake-trial'
  panel.innerHTML=`<summary></summary><div></div><section></section><button class="compare"></button>`
  const summary=panel.querySelector('summary'),stats=panel.querySelector('div')
  const sun=document.getElementById('sun'),baseline=query.has('baseline')
  const version=baseline?'原版':'试点'
  const intervals=[],histogram=new Uint32Array(1001)
  let last=0,painted=0,stop,elapsed=0,frames=0,long=0,sunset=false
  function reset(){
    intervals.length=last=elapsed=frames=long=0
    histogram.fill(0)
    summary.textContent=`${version} · 移动测速`
    stats.textContent='拖动画面或行走，停下后可查看结果'
  }
  sun.addEventListener('click',()=>{sunset=!sunset;reset()})
  if(query.has('sunset'))sun.click()
  function go(key){
    const [,point,height]=stops[key]
    if(nav.id!==0||!point)nav.go(0,false,false,true)
    if(point&&!nav.pose(point,true,height))return
    stop=key;panel.open=false
    reset()
    for(const btn of panel.querySelectorAll('[data-stop]'))btn.setAttribute('aria-pressed',String(key===btn.dataset.stop))
  }
  for(const [key,[label]] of Object.entries(stops)){
    const btn=document.createElement('button')
    btn.dataset.stop=key;btn.textContent=label;btn.onclick=()=>go(key)
    panel.querySelector('section').append(btn)
  }
  const compare=panel.querySelector('.compare')
  compare.textContent=`同起点切换到${baseline?'试点':'原版'}`
  compare.onclick=()=>{
    const url=new URL(location.href)
    url.searchParams.set('trial',stop)
    if(baseline)url.searchParams.delete('baseline');else url.searchParams.set('baseline','1')
    if(sunset)url.searchParams.set('sunset','1');else url.searchParams.delete('sunset')
    location.replace(url)
  }
  document.body.append(panel)
  canvas.addEventListener('pointerdown',()=>{panel.open=false})
  document.addEventListener('visibilitychange',()=>{last=0})
  const start=query.get('trial')
  go(Object.hasOwn(stops,start)?start:'deck')
  function record(moving){
    const now=performance.now(),dt=now-last
    if(moving&&last){
      elapsed+=dt;frames++
      histogram[Math.min(1000,Math.ceil(dt))]++
      if(dt>50)long++
      intervals.push(dt)
      if(intervals.length>120)intervals.shift()
    }
    last=moving?now:0
    if(now-painted<500||intervals.length<5)return
    painted=now
    const sorted=intervals.slice().sort((a,b)=>a-b),p95=sorted[Math.ceil(sorted.length*.95)-1]
    const fps=intervals.length*1000/intervals.reduce((sum,d)=>sum+d,0)
    summary.textContent=`${version} · ${fps.toFixed(1)} FPS · P95 ${p95.toFixed(0)} ms`
    let p=0,rank=Math.ceil(.95*frames)
    while(rank>histogram[p])rank-=histogram[p++]
    stats.textContent=`移动 ${(elapsed/1000).toFixed(1)} 秒 · 平均 ${(frames*1000/elapsed).toFixed(1)} FPS\n整段 P95 ${p===1000?'≥1000':p} ms · 超过 50 ms 共 ${long} 帧\n${sunset?'日落':'日光'} · ${canvas.width} × ${canvas.height}`
  }
  return {record,reset}
}
