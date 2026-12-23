import {eastLabels,eastSpots} from './east.js'
import {housingLabels,housingSpots,housingViews} from './housing.js'
import {diningLocations} from './dining.js'
import {southSpots,hongzheSite,hongzheApproach} from './south.js'
import {teachingSites} from './teaching/sites.js'
import {thirdSite,axis,hallWidth,lakeZ,partitionZ} from './teaching/third/layout.js'
import {thirdApproach} from './library/placement.js'
import {observationDeck} from './library/site.js'

const source=['校方总平面图','https://www.swjtu.edu.cn/xxgk/xydt.htm']
const outside=(short,name,x,z,wx,wz,note,h=21,d=42)=>({
  name,short,pin:[x,h,z],walk:[wx,wz,x,Math.min(8,h*.33),z],
  view:[x+(wx-x)*d/Math.hypot(wx-x,wz-z)+d*.36,h*.62+d*.37,z+(wz-z)*d/Math.hypot(wx-x,wz-z),x,h*.32,z],
  note,source,exterior:true
})
const teaching=[
 [0,'零',352,-66,'从南门进入后，沿承唐路就能看到零教。再往湖边走是七号食堂。'],
 [1,'一',290,-74,'两翼在临湖一侧展开，教学楼之间的小径通往虹桥。'],
 [3,'三',...thirdApproach,'临湖玻璃门后是通高中庭。正前方的木台阶通向下沉大厅，两侧楼梯连接各层回廊。沿侧廊可以走到咖啡吧。'],
 [5,'五',199,-94,'红砖外墙围合出狭长内院，南侧步道与四教校史博物馆相连。'],
 [6,'六',278,-103,'沿知行路一侧可以看到东区实验楼，步行大道对面是一教。'],
 [7,'七',356,-109,'体量较小的方形院落，靠近机车博物园和竢实扬华碑。'],
 [8,'八',-137,-27,'教学楼随湖岸转折，隔水可见北区游泳场。'],
 [9,'九',-95,-51,'九教和六食堂靠近唐山钟，沿湖湾可以走到综合楼。']
].map(([n,label,...p])=>outside(label+'教',label+'号教学楼',...teachingSites[n].slice(0,2),...p,n===3?40:23,66))
Object.assign(teaching.find(s=>s.short==='三教'),{
  inside:thirdSite.pose([axis,-34.3,axis,7.8,-17]),room:'三教 · 玻璃中庭',action:'进入玻璃中庭',
  indoor:(x,z)=>{
    const [u,v]=thirdSite.local(x,z)
    return Math.abs(u-axis)<hallWidth/2&&v>lakeZ&&v<partitionZ
  }
})
const publicPlaces=[
  outside('北湖','北湖 · 湖心岛',-305,46,-282,8,'在唐山钟旁的湖岸看北湖，沿岸向西可到北区生活街。',4,65),
  outside('临湖观景台','犀湖 · 临湖观景台',...observationDeck,observationDeck[0],observationDeck[1]+2,'面向图书馆，沿着临湖栈道可以一路走到虹桥。',3,14),
  outside('体育馆','体育馆',23.3,137.6,26,99,'从临湖路朝体育馆走，可以看见椭圆屋面和门前台阶。',27,65),
  outside('双创中心','大学生创新创业教育中心',-88,138,-68,103,'沿主体育场边缘行走，能看到折线形屋顶和院落。',23,66),
  outside('六食堂','第六食堂',-157,-79,-157,-47,'扇形屋面紧挨九教与北湖之间的步道。',14,43),
  outside('校医院','校医院',-390.2,275.4,-389,290,'位于北区公寓旁，低层组团由门诊楼和两侧楼翼围合。',16,45),
  ...['一','二','四','五'].map(n=>{
    const name='第'+n+'食堂',{x,z,walk}=diningLocations[name]
    return outside(n+'食堂',name,x,z,walk[0],walk[1],'从食堂外的生活街可以步行到学生公寓。沿街店铺为示意。',14,35)
  }),
]
export const museum={
  name:'四教 · 校史博物馆',short:'校史博物馆',pin:[97,26,-127],view:[110,15.5,-71,97,9,-106],
  walk:[97,-91,97,4.9,-105],inside:[97,-117,97,2.48,-126],portrait:[97,-113.8,97,2.65,-126],room:'校史博物馆 · 序厅',action:'进入校史馆',
  indoor:(x,z)=>Math.abs(x-97)<17.8&&z<-103.9&&z>-131.5,
  note:'四教内的校史博物馆于 2026 年焕新。这里选取序厅和校史沿革主题，中央展台陈列钱塘江大桥示意模型，两边的展柜串联办学历程。仅开放这一层的示意展厅。',
  source:['校史博物馆 · 学校档案馆','https://dag.swjtu.edu.cn/gqjs/xsg.htm']
}
const others=[
  ...eastLabels.slice(1,10).map(([label,x,z],i)=>[i?label:'十一号教学楼',x,z,i?'K'+i:'十一教']),
  ['科创园西侧组团',...eastLabels[12].slice(1),'科创园西侧'],
  ['鸿哲斋1号楼',...hongzheSite],
  ...housingLabels.filter(([name])=>name!=='天佑斋6栋'),
  ['蓉杏园',-464,-51],['兰枫园',-552,77],['棠蓉园',-438,89],['樟菊园',-604,190],['季柳园',-455,259],
  ['幼儿园',-403.1,214.4],['北区实验楼',-254,-96],['主体育场旁篮球场',-110,253],
  ['西门网球场',85,265],['南端湖桥',328.9,59.7],['北湖桥',-149,71],['犀湖步行桥',177,51]
].map(([name,x,z,short=name])=>{
  const dorm=/天佑|鸿哲/.test(name), plan=/科创|鸿哲斋1号/.test(name), h=dorm&&name.startsWith('鸿')?47:dorm?24:21
  const s=outside(short,name+(plan?' · 方案示意':''),x,z,x,z+(z>160?-22:21),
    (dorm?'可以沿楼外步道逛一圈。可进入的寝室在天佑斋 6 栋，点「我的宿舍」直达。':'位置参照学校总平面图，周边设施和高程为示意。'),h,dorm?39:49)
  s.quiet=true
  if(housingViews[name])s.walk=housingViews[name]
  if(name==='鸿哲斋1号楼')s.walk=[...hongzheApproach,x,8,z]
  if(name.includes('桥')){s.walk=[x,z,x,2,z-12];s.pin[1]=3;s.view=[x-16,9,z+21,x,1,z]}
  return s
})
export const additions=[
  museum,...southSpots,...eastSpots,...housingSpots,...teaching,...publicPlaces,...others
]
for(const place of additions){
  if(place.short==='零教'){
    place.name+=' · 方案示意'
    place.note='位置按总平面图定位，立面按教学区风格推定。零教、七号食堂和鸿哲斋 1 号楼在 2026 年 10 月的校方通知中列为施工区。'
    place.source=['后勤保障部 · 南区通知','https://hbb.swjtu.edu.cn/info/1018/82482.htm']
  }
  if(place.short==='科创园')place.name+=' · 方案示意'
  if(place.short==='七号食堂')place.source=['七号食堂项目效果图','https://jjgh.swjtu.edu.cn/info/1025/3101.htm']
}
