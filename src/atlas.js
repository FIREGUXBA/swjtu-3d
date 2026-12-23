import {spots} from './spots.js'
import {metreScale,chart} from './map.js'
import {METRES} from './scale.js'
import {flip} from './flip.js'

const $=id=>document.getElementById(id)
const clean=s=>s.toLowerCase().normalize('NFKC').replace(/十一|十|[一二三四五六七八九零]/g,t=>t==='十一'?11:'零一二三四五六七八九十'.indexOf(t)).replace(/[\s·第号栋]/g,'').replaceAll('教学楼','教')
function category(s){
  if(/食堂/.test(s.name))return '食堂'
  if(/天佑|鸿哲|生活|校医院|幼儿|[杏菊蓉柳枫]园/.test(s.name))return '生活'
  if(/教|实验|工程|中心|科创|综合楼/.test(s.name))return '教学科研'
  if(/场|体育馆/.test(s.name))return '运动'
  return '景观'
}
const labels=spots.map((s,id)=>({s,id,group:category(s),key:clean(s.name+' '+s.short+(s.short==='校史博物馆'?'4教校史馆':'')+(s.short==='天佑斋'?'我的宿舍108':'')+(/天佑|鸿哲/.test(s.name)?'宿舍':''))}))
const types=['全部','可进入','教学科研','生活','食堂','运动','景观']
const initial=()=>({zoom:1,x:-48,z:-72})
export function campusAtlas(show,nav,camera,modal,bloom){
  show('犀浦校区 · 校园地图',`<div class="finder">
    <div class="atlasPanel">
      <div id="atlas"><canvas aria-label="犀浦校区平面图"></canvas><div id="tags"></div></div>
      <div id="mapbar"><button id="measure" aria-pressed="false">测距</button><span id="distance">拖动地图 · 滚轮缩放</span>
        <button id="less" aria-label="缩小地图">−</button><button id="fit">全图</button><button id="more" aria-label="放大地图">＋</button></div>
    </div>
    <section id="directory">
      <input type="search" id="keyword" aria-label="搜索楼栋或地点" placeholder="搜楼号、食堂、校史馆…" autocomplete="off">
      <div id="categories">${types.map(t=>'<button>'+t+'</button>').join('')}</div>
      <div id="results"></div>
      <div id="links"></div>
    </section></div>`,true)
  const pane=$('atlas'),sheet=pane.querySelector('canvas'),tags=$('tags'),search=$('keyword')
  const msg=$('distance'),c=sheet.getContext('2d'),links=$('links')
  let vp=initial(),measuring=false,points=[],group='全部',filtered=[],pointer=null
  const scale=()=>metreScale(sheet,true,vp.zoom)*METRES
  const go=i=>{
    modal.close()
    nav.go(i,i===spots.length-1?false:i===bloom||nav.walking,false)
  }
  function paint(){
    const w=pane.clientWidth,h=pane.clientHeight
    if(!w||!h)return
    if(sheet.width!==w*2||sheet.height!==h*2){sheet.width=w*2;sheet.height=h*2}
    const coords=chart(sheet,camera,nav,true,vp)
    if(vp.zoom<1.3&&w>550){
      c.save()
      c.font='22px Microsoft YaHei';c.textAlign='center';c.fillStyle='#607968'
      c.fillText('实验中学 · 校外',w+(-334-vp.x)*scale(),h+(-263-vp.z)*scale())
      c.restore()
    }
    tags.replaceChildren()
    if(measuring){
      const xy=([u,v])=>[w+(u-vp.x)*scale(),h+(v-vp.z)*scale()]
      const p=points.map(xy)
      if(p.length===2){
        c.beginPath();c.moveTo(...p[0]);c.lineTo(...p[1])
        c.strokeStyle='#c8482f';c.lineWidth=5;c.setLineDash([12,7]);c.stroke();c.setLineDash([])
      }
      for(const [x,y] of p){
        c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fillStyle='#c8482f';c.fill()
        c.strokeStyle='#fff';c.lineWidth=4;c.stroke()
      }
      return
    }
    const areas=[]
    const priority=({id,s})=>id===nav.id?-1:s.inside?0:s.quiet?3:id<16?1:2
    for(const item of filtered.slice().sort((a,b)=>priority(a)-priority(b))){
      const {s,id}=item
      if(id===spots.length-1)continue
      const [u,v]=coords[id],x=u*w/100,y=v*h/100
      if(x<0||x>w||y<0||y>h)continue
      const width=32+11*s.short.length
      const px=Math.max(width*.5+1,Math.min(x,w-width*.5-1))
      const py=Math.max(15,Math.min(y,h-15))
      if(areas.some(([a,b,r])=>Math.abs(a-px)<(r+width)*.5&&Math.abs(b-py)<27)){
        c.fillStyle=s.inside?'#b3613e':'#336862'
        c.beginPath();c.arc(2*x,2*y,5,0,2*Math.PI);c.fill()
        continue
      }
      areas.push([px,py,width])
      const btn=document.createElement('button')
      btn.textContent=s.short;btn.title=s.name
      btn.classList.toggle('chosen',id===nav.id);btn.classList.toggle('indoors',!!s.inside)
      btn.style.left=px+'px';btn.style.top=py+'px';btn.onclick=()=>go(id)
      tags.appendChild(btn)
    }
  }
  const rows=spots.map((s,id)=>{
    const btn=document.createElement('button')
    btn.classList.toggle('chosen',id===nav.id)
    btn.innerHTML='<span>'+s.name+'</span><small>'+(s.inside?'可进入':s.quiet?'定位':'')+'　›</small>'
    btn.onclick=()=>go(id)
    return btn
  })
  function list(){
    const play=links.childElementCount?flip(rows,links):null
    const q=clean(search.value)
    filtered=labels.filter(({group:g,key,s})=>(group==='全部'||(group==='可进入'?s.inside:g===group))&&key.includes(q))
    if(q)filtered.sort((a,b)=>Number(clean(b.s.short)===q)-Number(clean(a.s.short)===q))
    $('results').textContent=filtered.length?filtered.length+' 个地点　·　点击前往':'没有匹配地点，试试楼号或简称'
    Array.from($('categories').children).forEach(b=>b.setAttribute('aria-pressed',b.textContent===group))
    links.replaceChildren(...filtered.map(({id})=>rows[id]))
    links.scrollTop=0
    play?.()
    if(q&&filtered.length){
      const [x,,z]=filtered[0].s.pin
      vp={x,z,zoom:filtered.length>6?1.8:3}
    }else vp=initial()
    paint()
  }
  search.oninput=list
  search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&filtered.length)go(filtered[0].id)}
  for(const b of $('categories').children)b.onclick=()=>{group=b.textContent;search.value='';list()}
  const constrain=()=>{vp.x=Math.max(-680,Math.min(vp.x,580));vp.z=Math.max(-495,Math.min(vp.z,345))}
  function zoom(f,x=0,y=0){
    const prev=scale()
    vp.zoom=Math.min(9,Math.max(1,vp.zoom*f))
    if(vp.zoom===1)vp=initial()
    else{vp.x+=x*(1/prev-1/scale());vp.z+=y*(1/prev-1/scale());constrain()}
    paint()
  }
  $('more').onclick=()=>zoom(1.6)
  $('less').onclick=()=>zoom(1/1.6)
  $('fit').onclick=()=>{vp=initial();paint()}
  pane.onwheel=e=>{
    e.preventDefault()
    const r=sheet.getBoundingClientRect()
    zoom(Math.exp(-e.deltaY*.0023),2*(e.clientX-r.left)-r.width,2*(e.clientY-r.top)-r.height)
  }
  sheet.onpointerdown=e=>{
    sheet.setPointerCapture(e.pointerId)
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,u:vp.x,v:vp.z,moved:false}
  }
  sheet.onpointermove=e=>{
    if(e.pointerId!==pointer?.id)return
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
    if(Math.hypot(dx,dy)<4&&!pointer.moved)return
    pointer.moved=true
    vp.x=pointer.u-2*dx/scale();vp.z=pointer.v-2*dy/scale()
    constrain();paint()
  }
  sheet.onpointerup=e=>{
    if(e.pointerId!==pointer?.id)return
    const tap=!pointer.moved
    pointer=null
    if(!tap||!measuring)return
    const r=sheet.getBoundingClientRect()
    if(points.length===2)points=[]
    points.push([vp.x+(2*(e.clientX-r.left)-r.width)/scale(),vp.z+(2*(e.clientY-r.top)-r.height)/scale()])
    const [a,b]=points
    msg.textContent=b?'直线约 '+Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])*METRES)+' 米':'再选一个位置'
    paint()
  }
  sheet.onpointercancel=()=>{pointer=null}
  $('measure').onclick=()=>{
    const play=flip('#measure,#distance')
    measuring=pane.classList.toggle('measuring')
    $('measure').setAttribute('aria-pressed',String(measuring))
    $('measure').textContent=measuring?'退出测距':'测距'
    msg.textContent=measuring?'点选两个位置':'拖动地图 · 滚轮缩放'
    points=[];paint();play()
  }
  list()
  const resize=new ResizeObserver(paint)
  resize.observe(pane)
  modal.addEventListener('close',()=>resize.disconnect(),{once:true})
}
