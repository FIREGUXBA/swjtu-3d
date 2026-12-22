import {byLibrary,flowerWalk,walkX} from './promenade.js'
import {campusAtlas} from './atlas.js'
import {flip,reveal} from './flip.js'
import {say} from './residence.js'
import {METRES} from './scale.js'
import * as T from 'three'
import {createElement,Pause,Play,Flower2,Camera,KeyRound,PencilLine,Trees,BedDouble,Utensils,Box,Bird,Footprints,Sun,Sunset,MapPin,MapPinOff,SlidersHorizontal,Check,CircleHelp,Maximize,Minimize,Plus,Minus,Scan,ChevronLeft,ChevronRight,DoorOpen,Images,Map,Expand,X,Mouse,Info,Landmark,University,TrainFront,BookOpen,Medal,School,Bell,Waypoints} from 'lucide'
import {spots,photos} from './spots.js'
import {chart} from './map.js'
import {dormSite} from './survey.js'
const icons={Pause,Play,Flower2,Camera,KeyRound,PencilLine,Trees,BedDouble,Utensils,Box,Bird,Footprints,Sun,Sunset,MapPin,MapPinOff,SlidersHorizontal,Check,CircleHelp,Maximize,Minimize,Plus,Minus,Scan,ChevronLeft,ChevronRight,DoorOpen,Images,Map,Expand,X,Mouse,Info,Landmark,University,TrainFront,BookOpen,Medal,School,Bell,Waypoints}
const icon=name=>createElement(icons[name],{'stroke-width':1.8})
const $=id=>document.getElementById(id)

export function qualityControl(onChange){
  const key='swjtu:quality'
  const picker=$('quality-picker'),toggle=$('quality-toggle'),list=$('quality')
  const buttons=list.querySelectorAll('button')
  function setOpen(open){
    list.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    if(open)reveal(list,toggle)
  }
  toggle.onclick=()=>setOpen(list.hidden)
  function dismiss(e){
    if(!list.hidden&&!picker.contains(e.target))setOpen(false)
  }
  document.addEventListener('pointerdown',dismiss)
  document.addEventListener('focusin',dismiss)
  document.addEventListener('keydown',e=>{
    if(!list.hidden&&e.key==='Escape'){
      setOpen(false)
      toggle.focus()
    }
  })
  function select(value){
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.quality===value))
    onChange(value==='low')
  }
  let stored
  try{stored=localStorage.getItem(key)}catch{/* Storage may be disabled. */}
  if(stored==='low')select(stored)
  for(const button of buttons)button.onclick=()=>{
    if(!list.hidden){setOpen(false);toggle.focus()}
    if(button.getAttribute('aria-pressed')==='true')return
    const value=button.dataset.quality
    select(value)
    try{localStorage.setItem(key,value)}catch{/* Keep the selection for this session. */}
  }
}

export function controls(nav,camera,lighting,draft,setRunning,home,changeSeason,query){
  const bloom=spots.findIndex(s=>s.plaza)
  let spring=false
  function season(on,announce=false){
    if(on===spring)return
    spring=on
    changeSeason(on)
    document.body.classList.toggle('spring',on)
    if(announce)say(on?(running?'春日 · 樱花盛开':'已切到春日，按 P 恢复落花'):'绿荫 · 夏日')
  }
  function showSpring(){
    const p=camera.position
    if(!byLibrary(nav,p))return
    if(draft.visible)$('draft').click()
    const enter=!spring&&!flowerWalk(p.x,p.z)
    season(!spring,true)
    if(enter){
      // Put the visitor under the nearest arch, facing down the long path.
      const side=p.x<0?-1:1
      if(side<0)nav.pose([walkX(-1,-77),-77,walkX(-1,-95),4.25,-95])
      else nav.go(bloom,true,false)
    }
    present()
  }
  if(query.has('spring'))season(true)
  home.bind(show)
  document.querySelectorAll('[data-icon]').forEach(el=>el.replaceWith(icon(el.dataset.icon)))
  let labels=true, sunset=false, lastMode='', lastMap='', mini=$('mini').querySelector('canvas')
  const smallOverview=new Set(['图书馆','东门','南门','天佑斋北区','南区运动场','北湖'])
  const overview=new Set([...smallOverview,'唐山钟','体育场','东门','天佑斋','三食堂','综合楼','北门','校史博物馆','虹桥','十教','川藏中心','环材中心','校医院'])
  const pins=spots.slice(0,-1).map((spot,i)=>{
    const btn=document.createElement('button')
    btn.className='pin'
    btn.innerHTML='<span>'+spot.short+'</span>'
    btn.firstChild.prepend(icon(['BookOpen','University','TrainFront','Landmark','School','Waypoints','Bell','Medal','University','BedDouble','Utensils','Landmark','University','Medal','University','MapPin'][i]||(/食堂/.test(spot.short)?'Utensils':/楼|教/.test(spot.short)?'School':/斋/.test(spot.short)?'BedDouble':'Landmark')))
    btn.onclick=()=>nav.go(i,false)
    $('pins').append(btn)
    return btn
  })
  const modal=$('modal'),content=$('content')
  function show(title,html,atlas=false){
    nav.stop()
    const trigger=document.activeElement.closest('button')
    modal.classList.toggle('atlas',atlas)
    modal.querySelector('h2').textContent=title
    content.innerHTML=html
    modal.showModal()
    reveal(modal,trigger)
  }
  function help(){
    show('漫游指南','<dl><dt>俯瞰</dt><dd>拖动旋转，滚轮缩放，右键拖动平移。点击地标飞抵目的地，双击空地直接落地步行。</dd><dt>步行</dt><dd>按 W A S D 移动，按住 Shift 加速。拖动或用方向键环顾，也可点击地面向前走。</dd><dt>触屏</dt><dd>双指缩放，单指转向。步行时使用左下摇杆。</dd><dt>快捷键</dt><dd>F 切换视角　M 校园地图　R 回到地标<br>P 暂停动态　B 建筑线框　H 隐藏界面　Esc 关闭弹窗<br>J 我的宿舍　K 拍照</dd><dt>我的宿舍</dt><dd>天佑斋 6 栋一层，直走到 108 左转。点击物品或按 E 操作标出的物件。下方物品栏和数字 1 至 6 可拉近查看。按 K 拍照，选「挂到宿舍」会替换墙上的照片。</dd><dt>进入建筑</dt><dd>地图中选择图书馆、二教、四教校史博物馆、天佑斋 6 栋、三食堂、七号食堂或南区网球场。可以从门外步行进入，也可以用左下角的按钮直达室内。</dd></dl><small>本作品为非官方三维复原。参考<a target="_blank" rel="noopener" href="https://www.swjtu.edu.cn/xxgk/xydt.htm">校区总平面图</a>和<a target="_blank" rel="noopener" href="https://m.thepaper.cn/newsDetail_forward_25191920">校方步行导览</a>。按图上比例尺估算水平距离，室内和部分楼栋为示意，不用于实际导航。天空与地表来自 <a href="https://polyhaven.com/" target="_blank" rel="noopener">Poly Haven</a>。</small>')
  }
  function atlas(){
    campusAtlas(show,nav,camera,modal,bloom)
  }
  function info(){
    const s=spots[nav.id],p=photos[s.photo]
    const credit=p?'<img alt="'+s.name+'实景参考" src="'+p.src+'"><small>摄影　'+p.author+'　<a href="'+p.url+'" target="_blank" rel="noopener">Wikimedia Commons</a>　<a href="'+p.license+'" target="_blank" rel="noopener">'+p.licenseText+'</a></small>':''
    const source=s.source?'<p><a target="_blank" rel="noopener" href="'+s.source[1]+'">'+s.source[0]+' ↗</a></p>':''
    show(s.name+(p?' · 实景对照':''),credit+'<p>'+s.note+'</p>'+source+(s.inside?'<small>内部空间为示意复原。</small>':''))
  }
  const shortcuts='#visits .rail,#flowers,#home'
  function present(){
    const s=spots[nav.id], walk=nav.walking, p=camera.position
    const inside=walk&&s.indoor?.(p.x,p.z)
    const zone=inside?s.zone?.(p.x,p.z)||s.room:s.name
    const foyer=zone==='天佑斋 · 门厅'||zone==='天佑斋 · 走廊'
    const own=inside&&nav.id===9&&!foyer
    const available=byLibrary(nav,p)
    const flowers=walk&&flowerWalk(p.x,p.z)
    const nearRoom=foyer&&Math.abs(dormSite.local(p.x,p.z)[1]-180)<1.6
    const key=[nav.id,walk,inside,zone,home.name,spring,available,flowers,nearRoom].join('/')
    if(key===lastMode)return
    const play=flip(`${shortcuts},#mode-marker,#zoom .rail,#plus,#minus,#reset,#num,.bar div,#district,#name h1,#prev,#next,#enter,#info,#hint,#mini,#joystick`)
    lastMode=key
    document.body.classList.toggle('walking',walk)
    $('aerial').classList.toggle('active',!walk)
    $('walk').classList.toggle('active',walk)
    $('num').textContent=String(nav.id+1).padStart(2,'0')
    $('total').textContent=String(spots.length)
    const heading=zone==='我的宿舍'?home.name:flowers?(spring?'图书馆 · 樱花长廊':'图书馆 · 林荫长廊'):zone
    $('place').querySelector('h1').textContent=heading
    $('place').classList.toggle('long',heading.length>10)
    $('district').textContent=own?'天佑斋 6 栋 · 108':flowers?(spring?'春日赏樱':'夏日漫步'):inside?'室内漫游':walk?'步行漫游':'校园漫游'
    $('place').querySelector('.bar div').style.width=(nav.id+1)/spots.length*100+'%'
    const has=s.photo!=null
    const flowerButton=$('flowers')
    flowerButton.hidden=!available
    if(available){
      flowerButton.replaceChildren(icon(spring?'Trees':'Flower2'),spring?'切回夏日':flowers?'切到春天':'樱花长廊')
      flowerButton.title='切换春夏 · C'
    }
    $('home').replaceChildren(icon(own?'PencilLine':'KeyRound'),own?'改门牌':'我的宿舍')
    $('home').title=own?'修改宿舍名称':'天佑斋 6 栋 108 · J'
    $('home').onclick=()=>{
      if(draft.visible)$('draft').click()
      if(own)home.editName()
      else home.enter()
    }
    const all=nav.id===spots.length-1&&!walk
    $('overview').classList.toggle('chosen',all)
    document.body.classList.toggle('overview',all)
    const action=all?'找楼与测距':foyer?'进我的宿舍':own?'去走廊':inside?'回到楼外':s.room?s.action||('进入'+(nav.id===4?'教室':s.room)):walk?'切换俯瞰':'到这里步行'
    $('enter').replaceChildren(icon(all?'Map':s.room?'DoorOpen':walk?'Bird':'Footprints'),action)
    $('enter').onclick=()=>{
      if(all)return atlas()
      if(nav.id===9){
        if(own)return home.leave()
        if(foyer)return home.enter()
        return nav.pose(dormSite.pose([245,165.85,245,1.64,180]))
      }
      if(s.room)return nav.go(nav.id,true,!inside)
      nav.go(nav.id===spots.length-1?0:nav.id,!walk)
    }
    $('info').replaceChildren(icon(own?'Footprints':foyer?'DoorOpen':flowers?'Camera':has?'Images':'Info'),own?zone==='生活阳台'?'回到床边':'去阳台':foyer?'回到楼外':flowers?'拍张照片':has?'实景对照':'地标介绍')
    $('info').onclick=own?()=>nav.pose(zone==='生活阳台'?s.inside:dormSite.pose([249.71,180,253.2,1.4,180])):foyer?()=>nav.go(9,true,false):flowers?home.snapshot:info
    $('plus').hidden=$('minus').hidden=walk
    $('hint').innerHTML=walk?'<b>W A S D</b> 移动 <em>·</em> 拖动环顾 <em>·</em> <b>Shift</b> 加速':'拖动旋转 <em>·</em> 滚轮缩放 <em>·</em> 双击地面步行'
    if(foyer)$('hint').textContent=nearRoom?'按 E 开关宿舍门，按 W 进入':'沿走廊直走，在 108 门口向左转'
    if(own)$('hint').textContent='点物品或按 E 互动　·　W 起身移动'
    if(flowers)$('hint').textContent='W 向前走　·　拖动环顾　·　'+(available?'C 切换春夏':'K 拍照')
    if(all)$('hint').textContent='M 搜索楼栋　·　双击空地进入步行'
    $('hint').prepend(icon(walk?'Footprints':'Mouse'))
    pins.forEach((p,i)=>p.classList.toggle('selected',i===nav.id))
    play()
  }
  const click=(id,f)=>$(id).onclick=f
  click('aerial',()=>nav.walking&&nav.go(nav.id,false))
  click('walk',()=>!nav.walking&&nav.go(nav.id===spots.length-1?0:nav.id,true))
  click('reset',()=>nav.go(nav.id))
  click('plus',()=>nav.zoom(.78));click('minus',()=>nav.zoom(1.28))
  click('prev',()=>nav.go(nav.id-1))
  click('next',()=>nav.go(nav.id+1))
  click('overview',()=>nav.go(spots.length-1,false))
  click('brand',()=>nav.go(0,false))
  click('help',help);click('flowers',showSpring);click('snap',home.snapshot);click('mini',atlas);click('mobile-map',atlas)
  click('close',()=>modal.close())
  modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}}
  click('sun',()=>{
    sunset=!sunset
    $('sun').replaceChildren(icon(sunset?'Sunset':'Sun'));$('sun').title=sunset?'切换日光':'切换日落光照'
    lighting(sunset)
  })
  let running=true
  click('activity',()=>{
    running=!running
    setRunning(running)
    $('activity').replaceChildren(icon(running?'Pause':'Play'))
    $('activity').setAttribute('aria-pressed',String(running))
    $('activity').title=running?'暂停校园动态 P':'继续校园动态 P'
  })
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('activity').click()
  click('draft',()=>{
    const on=draft.toggle()
    const play=flip('#modes,#tools .rail,#tools>button,#quality-picker')
    $('draft').title=on?'返回实景渲染':'查看建筑线框'
    $('draft').classList.toggle('drafting',on)
    $('draft').setAttribute('aria-pressed',String(on))
    $('sun').hidden=on
    play()
  })
  click('labels',()=>{
    labels=!labels
    $('labels').replaceChildren(icon(labels?'MapPin':'MapPinOff'));$('labels').title=labels?'隐藏地标':'显示地标'
  })
  $('full').hidden=!document.fullscreenEnabled
  click('full',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
  document.addEventListener('fullscreenchange',()=>{
    $('full').replaceChildren(icon(document.fullscreenElement?'Minimize':'Maximize'))
    $('full').title=document.fullscreenElement?'退出全屏':'全屏'
  })
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('input,textarea,select'))return
    if(e.code==='KeyC'&&!modal.open)showSpring()
    if(e.code==='KeyP'&&!modal.open)$('activity').click()
    if(e.code==='KeyB'&&!modal.open)$('draft').click()
    if(e.code==='KeyM'){if(modal.open)modal.close();else atlas()}
    if(e.code==='KeyH'&&!modal.open)document.body.classList.toggle('clean')
    if(e.code==='Escape')document.body.classList.remove('clean')
  })
  const stick=$('joystick')
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);nav.stop();drag(e)}
  function drag(e){
    if(!stick.hasPointerCapture(e.pointerId))return
    const b=stick.getBoundingClientRect()
    const dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,m=Math.max(32,Math.hypot(dx,dy))
    nav.stick.x=dx/m;nav.stick.y=dy/m
    stick.firstChild.style.transform='translate('+dx*32/m+'px,'+dy*32/m+'px)'
  }
  stick.onpointermove=drag
  stick.onlostpointercapture=()=>{nav.stick.x=nav.stick.y=0;stick.firstChild.style.transform=''}
  let lastPaint=-Infinity,pinVersion='',pinLayout=''
  function update(now,moving){
    if(!nav.flying)present()
    else if(!$('flowers').hidden){
      const play=flip(shortcuts)
      $('flowers').hidden=true;lastMode=''
      play()
    }
    if(document.body.classList.contains('clean')){pinVersion='';return}
    const version=[labels,nav.flying,nav.id,nav.walking,innerWidth,innerHeight].join('/')
    const layout=nav.walking?'':camera.matrixWorld.elements.join()
    if(!moving&&version===pinVersion&&layout===pinLayout&&lastPaint===-Infinity)return
    pinVersion=version;pinLayout=layout
    const occupied=[]
    const visible=labels&&!nav.flying&&!nav.walking
    const order=pins.map((_,i)=>i).sort((a,b)=>a===nav.id?-1:b===nav.id?1:0)
    for(const i of order){
      const pin=pins[i]
      if(!visible||i!==nav.id&&spots[i].quiet&&nav.radius>135){pin.hidden=true;continue}
      const point=new T.Vector3(...spots[i].pin)
      point.y/=METRES
      const dist=point.distanceTo(camera.position)
      const pos=point.project(camera)
      const x=(1+pos.x)*innerWidth/2,y=(1-pos.y)*innerHeight/2
      const wide=nav.id===spots.length-1&&nav.radius>480
      const portrait=innerWidth<=740
      const hide=wide&&!(portrait?smallOverview:overview).has(spots[i].short)||
        i===bloom&&camera.position.z>0&&camera.position.y<34||
        pos.z< -1||pos.z>1||x<52||x>innerWidth-57||y<(wide?88:134)||y>innerHeight-(wide?92:122)||
        occupied.some(p=>Math.abs(x-p.x)<(portrait?84:120)&&Math.abs(y-p.y)<(portrait?55:72))||
        (i!==nav.id&&nav.id!==spots.length-1&&(nav.radius<58||dist>nav.radius*1.75))
      pin.hidden=hide
      if(!hide){
        pin.classList.toggle('below',wide&&y<146)
        pin.style.left=x+'px';pin.style.top=y+'px';occupied.push({x,y})
      }
    }
    const key=[nav.center.x.toFixed(1),nav.center.z.toFixed(1),camera.rotation.y.toFixed(2),nav.id===spots.length-1&&nav.radius>560].join()
    if(key!==lastMap&&innerWidth>740&&!nav.flying&&!home.bedroom()){
      if(now-lastPaint<64)return
      chart(mini,camera,nav,nav.id===spots.length-1&&nav.radius>560);lastMap=key;lastPaint=now
    }
    if(!moving)lastPaint=-Infinity
  }
  if(query.has('map'))requestAnimationFrame(atlas)
  return {update,present}
}
