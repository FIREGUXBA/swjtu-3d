import * as T from 'three'
import {createElement,DoorOpen,LampDesk,Laptop,Blinds,AirVent,Image as Photo} from 'lucide'
import {METRES} from './scale.js'
import {spots} from './spots.js'
import {photoBoard,printPhoto,takePhoto} from './postcard.js'
import {dormSite} from './survey.js'
import {flip,reveal} from './flip.js'

const $=id=>document.getElementById(id)
const icons={door:DoorOpen,lamp:LampDesk,laptop:Laptop,curtain:Blinds,ac:AirVent,photo:Photo}
const preferences='xipu-108-room-v1',printKey='xipu-108-postcard-v1'
const defaults='我的宿舍'
const doorInside=dormSite.pose([247.14,180.05,245.7,1.61,180])
const doorMarker=dormSite.xyz(245+1.38/METRES,1.75/METRES,180)
const clean=s=>typeof s==='string'?Array.from(s.trim()).slice(0,8).join(''):''
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const write=(k,data)=>{try{localStorage.setItem(k,JSON.stringify(data));return true}catch{return false}}
let toastTimeout
export function say(text){
  const toast=$('toast')
  toast.textContent=text;toast.hidden=false
  reveal(toast)
  clearTimeout(toastTimeout)
  toastTimeout=setTimeout(()=>toast.hidden=true,1900)
}

export function residence({room,nav,camera,draft,canvas,query}){
  const preview=import.meta.env.DEV&&(query.has('proof')||query.has('reel'))
  const modal=$('modal'),dock=$('objects'),marks=$('targets'),board=photoBoard(room)
  const settings=!preview&&read(preferences)
  const items=[...room.items,board]
  items.find(i=>i.id==='laptop').name='电脑'
  for(const item of room.items){
    for(const prop of ['on','off']){
      if(!item[prop].includes(item.name))item[prop]+=item.name
    }
  }
  const door=items.find(i=>i.id==='door')
  const ray=new T.Raycaster(),pointer=new T.Vector2()
  const pickable=[]
  const pos=new T.Vector3()
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let lastRoom='',name=clean(settings?.name)||defaults,dialog,photo=null,request=false,busyUntil=0
  let generation=0,lastSaved='',target=null
  function saved(){
    return JSON.stringify(room.items.map(i=>i.state))
  }
  function save(){
    lastSaved=saved()
    return preview||write(preferences,{name,switches:Object.fromEntries(room.items.map(i=>[i.id,i.state]))})
  }
  for(const i of room.items){
    const value=settings?.switches?.[i.id]
    if(typeof value==='boolean')room.set(i.id,value,true)
  }
  room.rename(name)
  lastSaved=saved()
  function pin(data){
    const g=++generation
    if(!data){photo=null;board.draw(null);return}
    if(typeof data.src!=='string'||!data.src.startsWith('data:image/jpeg;base64,'))return
    const image=new Image()
    image.onload=()=>{
      if(g!==generation)return
      photo=data
      board.draw(printPhoto(image),data.title)
    }
    image.src=data.src
  }
  pin(!preview&&read(printKey))
  const dormPosition=()=>dormSite.local(camera.position.x,camera.position.z)
  function bedroom(){
    if(!nav.walking||nav.id!==9)return false
    const [x,z]=dormPosition()
    return x>245.7&&x<250.31&&Math.abs(z-180)<1.28
  }
  function byDoor(){
    if(!nav.walking||nav.id!==9)return false
    const [x,z]=dormPosition()
    return Math.abs(x-245)<.8&&Math.abs(z-180)<1.45
  }
  function seeDoor(){
    if(nav.id===9&&nav.walking)nav.pose(door.view)
  }
  function editName(){
    dialog('天佑斋 6 栋 · 108','<form id="rename"><label for="plate">宿舍门牌</label><input id="plate" autocomplete="off" maxlength="8" placeholder="我的宿舍"><small>最多 8 个字。门牌、物品状态和照片保存在当前浏览器里。</small><div class="form-actions"><button type="button" id="default-plate">恢复默认</button><button class="primary">挂上门牌</button></div></form>')
    const input=$('plate')
    input.value=name;input.focus();input.select()
    $('default-plate').onclick=()=>{input.value=defaults;input.focus();input.select()}
    $('rename').onsubmit=e=>{
      e.preventDefault()
      name=clean(input.value)||defaults
      room.rename(name)
      const kept=save()
      modal.close()
      say(kept?'门牌已更新':'已更改，当前浏览器无法长期保存')
      seeDoor()
    }
  }
  function snapshot(){
    if(nav.flying)return say('镜头停稳后再拍照')
    request=true
  }
  function gallery(data,review=false){
    const previewTitle=review?'宿舍里的照片':'校园留影'
    const btn=review?'取下照片':'挂到宿舍'
    dialog(previewTitle,'<img id="print" alt="校园漫游实拍"><p id="caption"></p><small>宿舍墙上展示最近选中的一张照片，画面会居中裁切。原图可以单独保存。</small><div class="form-actions"><a id="download" download="漫游犀浦.jpg">保存原图</a><button id="hang" class="primary"></button></div>')
    $('print').src=data.src;$('download').href=data.src
    $('caption').textContent=data.title
    $('hang').textContent=btn
    $('hang').onclick=()=>{
      const content=review?null:data
      pin(content)
      const ok=write(printKey,content)
      modal.close()
      say(!ok?'浏览器存储不可用，本次有效':review?'已取下照片':'已挂到宿舍，按 J 回去看看')
    }
  }
  function use(i,look){
    if(!i||draft.visible)return
    if(i.id==='photo'){
      const isFacing=pos.fromArray(board.anchor)
      isFacing.y/=METRES
      isFacing.project(camera)
      if(look&&(!photo||isFacing.z>1||Math.abs(isFacing.y)>.5||Math.abs(isFacing.x)>.62)){
        nav.pose(board.view)
        return say(photo?'点照片可放大':'去喜欢的地方按 K，拍下校园')
      }
      if(photo)gallery(photo,true)
      else say('在喜欢的地方按 K，拍照挂到这里')
      return
    }
    const next=!i.state
    const paused=$('activity').getAttribute('aria-pressed')==='false'
    if(room.set(i.id,next,reduce.matches||paused)===false)return say('请先离开门口再关门')
    busyUntil=performance.now()+1250
    if(look){
      const view=i.id==='door'&&bedroom()?doorInside:i.view
      nav.pose(view)
    }
    const ok=save()
    say((next?i.on:i.off)+(ok?'':' · 本次有效'))
  }
  function leave(){
    room.set('door',true,true)
    nav.pose(door.view)
  }
  function enter(){
    if(draft.visible)$('draft').click()
    if(byDoor()){
      room.set('door',true,true)
      nav.pose(spots[9].inside)
    }else nav.go(9,true,true)
  }
  for(const [n,i] of items.entries()){
    const button=document.createElement('button')
    button.append(createElement(icons[i.id],{'stroke-width':1.7}),document.createTextNode(i.name))
    button.onclick=()=>use(i,true)
    dock.append(button)
    const point=document.createElement('button')
    const label=document.createElement('span')
    point.className='hotspot';point.append(label);point.hidden=true
    point.onclick=()=>use(i,false)
    marks.append(point)
    i.button=button;i.dot=point;i.label=label;i.n=n+1
    i.position=new T.Vector3(...i.anchor)
    i.position.y/=METRES
  }
  room.group.traverse(o=>{
    if(!o.isMesh)return
    let parent=o
    while(parent&&!parent.userData.roomItem)parent=parent.parent
    if(parent)pickable.push({object:o,id:parent.userData.roomItem})
  })
  nav.onTap=(x,y)=>{
    if(nav.flying||draft.visible||!bedroom()&&!byDoor())return false
    pointer.set(x/innerWidth*2-1,1-y/innerHeight*2)
    ray.setFromCamera(pointer,camera)
    const hits=ray.intersectObjects(pickable.map(p=>p.object),false)
    const hit=hits.find(h=>h.distance<4.1&&h.object.visible)
    if(!hit)return false
    const item=items.find(i=>i.id===pickable.find(p=>p.object===hit.object)?.id)
    if(!item||!bedroom()&&item!==door)return false
    use(item,false)
    return true
  }
  function describe(i){
    const on=i===board?!!photo:i.state
    const action=i===board?'查看照片':on?i.off:i.on
    if(action===i.action&&on===i.onScreen)return
    i.action=action;i.onScreen=on
    i.button.title=action+' · '+i.n
    if(i!==board)i.button.setAttribute('aria-pressed',String(on))
    i.label.textContent=action
    i.dot.setAttribute('aria-label',action)
  }
  function update(){
    if(request){
      request=false
      const src=takePhoto(canvas)
      const title=$('place').querySelector('h1').textContent+'　·　西南交通大学'
      gallery({src,title})
    }
    if(nav.id===9&&saved()!==lastSaved)save()
    const here=bedroom(),near=byDoor()
    const level=draft.visible?'':here?'room':near?'door':''
    if(level!==lastRoom){
      const play=flip('#place,#mobile-map,#joystick,#mini,#objects,#hint')
      lastRoom=level
      document.body.classList.toggle('at-home',level==='room')
      dock.hidden=level!=='room'
      marks.hidden=!level
      play()
    }
    target=null
    if(!level)return
    const points=[]
    const height=innerHeight,width=innerWidth
    const top=height<530?100:width>740?105:118,bottom=height-(height<530?95:width>740?121:190)
    const [xCam]=dormPosition()
    for(const i of items){
      describe(i)
      const point=i.dot
      if(nav.flying||(!here&&i!==door)){point.hidden=true;continue}
      // The wardrobe hides the desk from the threshold and from the balcony.
      if((i.id==='lamp'||i.id==='laptop')&&(xCam<247.12||xCam>248.93)){
        point.hidden=true;continue
      }
      i.position.fromArray(i.anchor)
      i.position.y/=METRES
      pos.copy(i.position).project(camera)
      const edge=width>740?45:58
      // In portrait the wall switch is just outside the camera. Keep the
      // action on the doorway when the user is facing it from the hall.
      if(i===door&&near&&!here&&(Math.abs(pos.x)>1-edge*2/width||pos.y<-.5)){
        pos.fromArray(doorMarker).project(camera)
      }
      const x=(1+pos.x)*width*.5,y=(1-pos.y)*height*.5
      if(pos.z<0||pos.z>1||x<36||x>width-edge||y<top||y>bottom){
        point.hidden=true;continue
      }
      point.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
      const score=(pos.x**2+pos.y**2)+i.position.distanceToSquared(camera.position)*.018
      points.push({i,point,x,y,score})
    }
    points.sort((a,b)=>a.score-b.score)
    const shown=[]
    for(const p of points){
      const {i,point,x,y}=p
      const hide=shown.some(q=>Math.abs(q.x-x)<39&&Math.abs(q.y-y)<40)
      point.hidden=hide
      if(hide)continue
      shown.push(p)
      if(!target)target=i
      point.classList.toggle('primary',i===target)
      point.classList.toggle('leftward',i===board?x>155:x>width*.57)
    }
  }
  window.addEventListener('keydown',e=>{
    if(modal.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='KeyK')snapshot()
    if(e.code==='KeyJ')enter()
    if(draft.visible)return
    if(e.code==='KeyE'&&target&&!nav.flying){e.preventDefault();use(target,false)}
    if(bedroom()&&/^Digit[1-6]$/.test(e.code))use(items[Number(e.code.at(-1))-1],true)
  })
  return {update,editName,snapshot,enter,leave,seeDoor,bedroom,bind(fn){dialog=fn},
    proofPhoto:preview?pin:null,
    get name(){return name},get busy(){return request||performance.now()<busyUntil}}
}
