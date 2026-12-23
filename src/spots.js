import {additions} from './destinations.js'
import {dormSite,diningSite,gateSite,trainSite,monumentSite,bellSite,bridgeSite,westGateSite} from './survey.js'
import {classroomSite,museumSite} from './teaching/sites.js'
import {entranceLane,floorHeight,towerHeight} from './library/layout.js'
import {libraryXYZ,libraryLocal,libraryPose,libraryScale} from './library/placement.js'
import {bloomSpot} from './promenade.js'
import lib from './assets/photos/lib3.jpg'
import gate from './assets/photos/gate1.jpg'
import hall from './assets/photos/building10.jpg'
import rainbow from './assets/photos/bridge2.jpg'
import bell from './assets/photos/building6.jpg'
import mall from './assets/photos/gate5.jpg'
const cc='https://creativecommons.org/licenses/'
const attribution=[
  [lib,'Kcx36','西南交通大学犀浦校区-图书馆_2023-11-16_01.jpg','by-sa/4.0'],
  [gate,'Kcx36','Southern_Gate_of_Southwest_Jiaotong_University_(the_Main_Xipu_Campus)_THE_BACK_SIDE.jpg','by-sa/4.0'],
  [hall,'jason_she','二教_-_panoramio.jpg','by-sa/3.0'],
  [rainbow,'liuzusai刘祖赛','西南交大2014-03_-_panoramio_(11).jpg','by/3.0'],
  [bell,'jason_she','Beiqu_zhonglou_-_panoramio.jpg','by-sa/3.0'],
  [mall,'liuzusai刘祖赛','西南交大2014-03_-_panoramio_(3).jpg','by/3.0']
]
export const photos=attribution.map(([src,author,file,l])=>({src,author,url:'https://commons.wikimedia.org/wiki/File:'+file,license:cc+l+'/',licenseText:'CC '+l.replace('/',' ').toUpperCase()}))
// view: camera coordinates and focal point. walk: feet x,z, followed by the gaze target.
export const spots=[
 {name:'犀湖 · 图书馆',short:'图书馆',pin:libraryXYZ(0,towerHeight,0),view:[...libraryXYZ(9,18,115),...libraryXYZ(-1,12,5)],walk:libraryPose([entranceLane,-55,entranceLane,11.1,-20]),photo:0,
  note:'从犀湖对岸看图书馆，弧形立面向水面展开。切换到步行，从广场沿大台阶直行，可穿过阅览厅到临湖露台。',
  inside:libraryPose([0,-18,0,floorHeight+1.62/libraryScale,-4]),room:'阅览厅',indoor:(x,z)=>{
    const [u,v]=libraryLocal(x,z)
    return Math.abs(u)<13.5&&v>-22&&v<.28
  }},
 {name:'南门',short:'南门',pin:[514,14,-113],view:[530.4,6.2,-106.8,514,5.1,-113],walk:[526.1,-113,514,5.4,-113],photo:1,
  note:'面向校外的一侧写着「交通大学」。穿过三拱门再回头，可看到照片中「唐山路礦學堂」的匾额。'},
 {name:'机车博物园',short:'机车博物园',pin:[439,6,-137],view:[456,6.6,-125.3,443,2,-139.3],walk:[452.85,-137.69,449.14,2.2,-143.87],photo:5,
  note:'从南门沿大道往前，右侧能看到三辆机车。照片是从大道上回望南门的视角。'},
 {name:'竢实扬华碑',short:'竢实扬华碑',pin:[380,7,-100],view:[393,3.9,-97,380,2.3,-100],walk:[391,-100,380,2.2,-100],
  note:'碑体两侧是透光的玻璃墙。沿步行大道继续向前，穿过银杏树列就能到达中央广场。'},
 {name:'二号教学楼',short:'二教',pin:[210,24,-22],view:[228,23,-107,210,8,-33],walk:[210,-82,210,4,-55],photo:2,
  note:'穿过门厅直走，可到 2101 教室。在门厅转向两侧，还能沿着连廊进入内院。',
  inside:[210,-50.5,210,1.68,-40],room:'2101 教室',indoor:(x,z)=>Math.abs(x-210)<7.7&&z> -52.1&&z< -39.8},
 {name:'虹桥',short:'虹桥',pin:[259,5,44],view:[226,6.6,50,259,2,43],walk:[259,72,259,2,24],photo:3,
  note:'三条桥面并排跨过水道。沿着红色拱肋之间向前走，可以从生活区回到教学区。'},
 {name:'唐山钟',short:'唐山钟',pin:[-243,6,-38],view:[-240.9,1.58,-31.4,-243,2.5,-38],walk:[-239.6,-33.35,-243,2.6,-38],photo:4,
  note:'步行道北端的钟亭由四根立柱托起。穿过拱门，近看亭内悬挂的铜钟。'},
 {name:'主体育场',short:'体育场',pin:[-30,7,218],view:[42,79,295,-30,2,221],walk:[-30,200,-30,3,248],
  note:'从草坪走到橡胶跑道，朝看台望去。体育馆和双创中心就在体育场与犀湖之间。'},
 {name:'东门',short:'东门',pin:[89.65,13,-480.65],view:[103,12,-509,89.65,4,-480.65],walk:[81.1,-462.8,89.65,5,-480.65],
  note:'东门连接校园的另一条主轴，沿林荫大道穿过环岛，前方便是中央广场和图书馆。'},
 {name:'天佑斋 · 6 栋',short:'天佑斋',pin:[245,24,184],view:[258,8.9,143,245,8,175],walk:[245,162.8,245,3.5,166.5],
  note:'沿门厅直走，在指示牌处左转进入 108。可以改门牌、开关台灯和电脑、拉窗帘，把漫游时拍的照片贴在宿舍里。108 为虚拟房号，陈设参考南区样板间。',inside:[247.37,180.23,248.58,1.32,179.53],portrait:[247.54,180.24,248.35,1.27,179.09],room:'我的宿舍',action:'进入宿舍楼',
  source:['南区样板间照片与改造说明','https://jjgh.swjtu.edu.cn/info/1025/3451.htm'],
  zone:(x,z)=>x>249.2?'生活阳台':x>245.7&&Math.abs(z-180)<1.28?'我的宿舍':z<170.1?'天佑斋 · 门厅':'天佑斋 · 走廊',
  indoor:(x,z)=>x>239.8&&x<250.4&&z>164.5&&z<213.5},
 {name:'第三食堂 · 风华苑',short:'三食堂',pin:[186,18,282],view:[184.4,4.4,258.5,186,5,278],walk:[186,262,186,2,280],
  note:'穿过内凹的玻璃门厅，直行至选餐区。外立面参考风华苑实景，室内以校方食堂改造资料和餐厅照片为依据。',inside:[186,283,191,1.9,291],room:'三食堂 · 就餐区',action:'进入食堂',
  source:['第三食堂修缮工程实景','https://jjgh.swjtu.edu.cn/info/1025/3091.htm'],
  zone:(x,z)=>z>288?'三食堂 · 选餐区':'三食堂 · 就餐区',
  indoor:(x,z)=>Math.abs(x-186)<10.65&&z>273.18&&z<291.5},
 {name:'综合楼',short:'综合楼',pin:[-32.84,54,-183.52],view:[14,26,-119,-33,17,-180],walk:[-11.76,-180.38,-16,6,-181],
  note:'红砖办公楼围合出内院，高楼从后排升起。西侧是弯曲的水湾，东侧步道连接中央广场。'},
 {name:'西门',short:'西门',pin:[111,5,320],view:[112,6,341,111,1.8,320],walk:[111,336,111,2,320],
  note:'西门位于体育区与南区学生公寓之间，穿过入口向前可以到达生活区。门岗造型为示意。'},
 {name:'南区运动场',short:'南区运动场',pin:[495.8,5,250],view:[548,48,312,495.8,1,250],walk:[495.8,250,478,2,238],
  note:'跑道沿着校园边界斜向布置，球场和看台位于两侧。沿外侧道路可回到宿舍区和食堂。'},
 {name:'北门',short:'北门',pin:[-326,8,-32],view:[-349,8,-21,-326,3.6,-32],walk:[-342,-29.3,-326,2.53,-32],
  note:'由教师住宅区一侧进入，前方可到唐山钟和北湖。北门位置依据总平面图，门楼造型为示意。'},
 bloomSpot,
 ...additions,
 {name:'犀浦校区全景',short:'全景',pin:[54,0,-58],view:[-46,922,86,-46,0,-60],walk:libraryPose([0,-57,0,8,-20]),
  note:'打开地图可以按楼号查找、筛选可进入的地点，或在任意两点之间测距。左上方路网内为校图所示实验中学，位于本次建模范围之外。校内采用总图比例尺，楼高与道路为估算。'}
]

// Rebase all preset poses and local interaction bounds together.
const sites={南门:gateSite,机车博物园:trainSite,竢实扬华碑:monumentSite,唐山钟:bellSite,虹桥:bridgeSite,
  天佑斋:dormSite,三食堂:diningSite,二教:classroomSite,校史博物馆:museumSite,西门:westGateSite}
for(const spot of spots){
  const site=sites[spot.short]
  if(!site)continue
  spot.pin=site.xyz(...spot.pin)
  spot.view=site.view(spot.view)
  for(const field of ['walk','inside','portrait'])if(spot[field])spot[field]=site.pose(spot[field])
  for(const field of ['indoor','zone']){
    const fn=spot[field]
    if(fn)spot[field]=(x,z)=>fn(...site.local(x,z))
  }
}
