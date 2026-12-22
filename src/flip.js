const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const running=new Map()
const enabled=()=>!reduced.matches&&document.getElementById('loading').hidden&&!!Element.prototype.animate

function stop(element){
  running.get(element)?.cancel()
  running.delete(element)
}
function reset(){
  for(const element of running.keys())stop(element)
}
reduced.addEventListener('change',reset)
window.addEventListener('resize',reset)

function play(element,x,y,sx,sy,fade,duration=240,delay=0){
  const frames={translate:[`${x}px ${y}px`,'0px 0px'],scale:[`${sx} ${sy}`,'1 1']}
  if(fade)frames.opacity=[0,1]
  const animation=element.animate(frames,{id:'ui-flip',duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'})
  running.set(element,animation)
  animation.onfinish=()=>{if(running.get(element)===animation)running.delete(element)}
}

// Read all current visual bounds before cancelling an interrupted transition.
// The caller commits the layout synchronously, then we invert the displacement.
export function flip(targets,viewport){
  if(!enabled())return ()=>{}
  const elements=typeof targets==='string'?[...document.querySelectorAll(targets)]:targets
  function measure(){
    const area=viewport?.getBoundingClientRect()
    return elements.map(el=>{
      const r=el.getBoundingClientRect()
      if(!r.width||!r.height||area&&(r.bottom<=area.top||r.top>=area.bottom))return null
      return {r,text:el.textContent}
    })
  }
  const first=measure()
  return ()=>{
    elements.forEach(stop)
    const last=measure()
    last.forEach((to,i)=>{
      if(!to)return
      const el=elements[i],from=first[i]
      if(!from){play(el,0,6,1,1,true,160,viewport?50:70);return}
      const a=from.r,b=to.r,changed=from.text!==to.text
      const size=el.matches('.rail,.pill,.bar div,#measure,#mini')
      const x=a.left-b.left+(size?(a.width-b.width)/2:0)
      const y=a.top-b.top+(a.height-b.height)/2
      if(!changed&&Math.abs(x)<.25&&Math.abs(y)<.25&&(!size||a.width===b.width&&a.height===b.height))return
      // Keep cross-column results inside their own cell as the list reflows.
      if(viewport&&(Math.abs(x)>1||Math.abs(y)>b.height*1.5)){
        play(el,0,Math.sign(y)*8,1,1,true,170,50)
        return
      }
      play(el,x,y+(changed&&!size?4:0),size?a.width/b.width:1,size?a.height/b.height:1,changed&&!size)
    })
  }
}

// Start near the trigger without scaling an entire map down to a tiny icon.
export function reveal(panel,trigger){
  stop(panel)
  if(!enabled())return
  const end=panel.getBoundingClientRect(),start=trigger?.getBoundingClientRect()
  if(!end.width||!end.height)return
  if(!start?.width){play(panel,0,8,.98,.98,true);return}
  const dx=start.left-end.left+(start.width-end.width)/2
  const dy=start.top-end.top+(start.height-end.height)/2
  const amount=Math.min(.32,36/Math.max(1,Math.hypot(dx,dy)))
  play(panel,dx*amount,dy*amount,1-amount*(1-start.width/end.width),1-amount*(1-start.height/end.height),true,220)
}
