# 漫游犀浦 · 三维西南交大

我想试试，能不能只用代码搭一座可以走进去的大学。于是我把西南交通大学犀浦校区做进了浏览器。这个项目用于学习 Three.js 和三维交互开发，从拆解建筑、编写代码到调试漫游和制作演示，**全程使用 GPT6.3Astra 完成**。

从犀湖看过去，图书馆的玻璃幕墙倒映在水里。你可以走上台阶，穿过阅览厅，一直走到临湖露台。等到天色暗下来，回到天佑斋 108，打开台灯，把刚拍的校园照挂在床头。

**[下载离线网页](https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Campus.html)　·　[完整演示视频](https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Tour.mp4)　·　[建筑模型 GLB](https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Architecture.glb)　·　[建模笔记](docs/modeling.md)**

[![晚霞中的犀湖与图书馆，点击下载完整演示视频](docs/tour/twilight.webp)](https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Tour.mp4)

> 个人学习作品，非校方出品。源码公开，**仅限非商业使用**。可免费运行、修改、Fork 和提交 PR。下载后无需登录，也不需要 GPT 账号或 API Key。

## 项目介绍与完整演示

<table>
<tr>
<td width="31%" align="center"><a href="https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Tour.mp4"><img src="docs/tour/construction.gif" width="243" alt="视频节选，路网、南门和图书馆依次组装成校园"></a></td>
<td valign="middle">
<p><strong>《漫游犀浦 · 分层建模与手机漫游》</strong><br>最终版 · 1 分 58 秒 · 1080 × 1920 · 含配乐</p>
<p><a href="https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Tour.mp4"><strong>▶ 下载完整视频（MP4，约 280 MB）</strong></a></p>
<p><code>00:03</code>　从路网开始，拆开南门与图书馆<br>
<code>00:16</code>　转动校园，打开手机地图找楼<br>
<code>00:22</code>　航拍校园里的地标与生活区<br>
<code>01:07</code>　沿着草坪走进春天<br>
<code>01:18</code>　过虹桥，进教室、食堂和阅览厅<br>
<code>01:41</code>　推开 108 室的门，点亮台灯<br>
<code>01:52</code>　从电脑屏幕回到黄昏的犀湖</p>
</td>
</tr>
</table>

左侧动图节选自成片。视频片头的对话与模型菜单为概念演示，镜头和触控经过编排。原片保留了录制时的校徽和界面，当前公开版使用项目自绘图案。下方校园截图均来自公开版实机渲染。

## 下载和运行

| 我想做什么 | 下载哪个文件 | 怎么打开 |
| --- | --- | --- |
| 直接逛校园 | [Xipu-Campus.html](https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Campus.html) · 约 4.3 MB | 保存到电脑，用支持 WebGL 2 的 Chrome 或 Edge 打开。模型、贴图和六张实景照片均已内嵌。 |
| 在 Blender 里改建筑 | [Xipu-Architecture.glb](https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Architecture.glb) · 约 69 MB | Blender → 文件 → 导入 → glTF 2.0，选择 GLB 文件。 |
| 研究代码或二次开发 | [源码 ZIP](https://github.com/mukiiiina/swjtu-3d/archive/refs/heads/main.zip) 或 Git 克隆 | 解压源码，在有 `package.json` 的目录里按下方步骤启动。 |

所有成品都在 [Releases](https://github.com/mukiiiina/swjtu-3d/releases/tag/v4.1.0)。手机浏览器支持触控，若文件管理器只显示 HTML 文本，请使用浏览器打开本地网页，或在电脑上体验。

### 第一次玩，试试把春天带回宿舍

1. **去图书馆前。** 起点在犀湖上方，按 `F` 切换到广场步行。用鼠标拖动转头，按住 `W` 往前走。手机上点“步行”，再用左下角的摇杆移动。
2. **找到花径。** 在图书馆门外点“樱花长廊”或按 `C`。沿草坪走一段，转身就能拍到花树后面的图书馆。点右上角的太阳还能切到晚霞。
3. **拍一张照。** 等镜头停稳，按 `K` 或点相机。选“挂到宿舍”，也可以点“保存原图”。
4. **回 108。** 按 `J` 或点“我的宿舍”，按 `6` 看照片墙，点照片可以放大。点左上角“改门牌”给房间取个名字。

| 夏天的树荫 | 同一条路，按 `C` 后 |
| --- | --- |
| ![图书馆前夏季林荫步道](docs/tour/summer.webp) | ![切换春天后盛开的花树](docs/tour/spring.webp) |
| **天佑斋 6 栋 · 虚拟 108 室** | **靠窗的书桌** |
| ![宿舍、床铺与阳台](docs/tour/dorm.webp) | ![打开台灯和电脑的书桌](docs/tour/desk.webp) |

## 可以去哪里

### 从全景找到一栋楼

按 `M` 打开地图，试着搜“四教”“0 教”“K6”或“天佑斋19栋”。点击结果前往，按回车会选第一项。地图能拖动和缩放，点“测距”再选两个位置，可以估算平面直线距离。它不会规划路线，也不读取手机位置。

| 100 个地点与视角，含校区全景 | 按楼号或类别搜索 |
| --- | --- |
| ![有地标标签的全景操作界面](docs/tour/interface.webp) | ![地图搜索天佑斋，左侧显示对应楼群](docs/tour/search.webp) |

### 从南门向湖边走

推荐从**南门 → 机车博物园 → 竢实扬华碑 → 二教 → 虹桥 → 图书馆**。途中可以看到跑步的同学、骑车的人和经过路口的小白龙。它们沿预设路线移动。走到带“实景对照”的地标，点开就能拿模型和照片对照。

| 南门的拱券和檐口 | 按 `B` 看同一机位的建筑线框 |
| --- | --- |
| ![南门外侧](docs/tour/gate.webp) | ![南门的蓝色建筑线框](docs/tour/gate-lines.webp) |
| **机车博物园** | **虹桥** |
| ![三辆机车并排陈列](docs/tour/railway.webp) | ![虹桥的红色拱肋与水面](docs/tour/bridge.webp) |

<details>
<summary>展开更多航拍图 · 全景、图书馆、体育场、花径和黄昏的虹桥</summary>

| 从空中看犀浦校区 | 日光下的犀湖 |
| --- | --- |
| ![犀浦校区全景](docs/tour/overview.webp) | ![湖面映出图书馆立面](docs/tour/lake.webp) |
| **主体育场** | **馆前长草坪与双花径** |
| ![体育场和相邻运动设施](docs/tour/stadium.webp) | ![草坪两侧的粉色步道](docs/tour/avenue.webp) |

![日落时的虹桥](docs/tour/bridge-dusk.webp)

</details>

### 走进 7 处室内或有顶空间

在地图里选择“可进入”，点选地点后用左下角的按钮直达，也可以从门口自己走进去。其余楼栋大多只建了外观和周边道路。

| 图书馆 · 穿过阅览厅走上临湖露台 | 二教 · 走进 2101，沿通廊绕到内院 |
| --- | --- |
| ![阅览厅书架、座位与落地玻璃](docs/tour/reading.webp) | ![二教教室内的黑板与课桌](docs/tour/classroom.webp) |
| **四教 · 校史馆序厅和桥梁模型** | **三食堂 · 风华苑选餐区** |
| ![校史馆序厅的桁架桥展品](docs/tour/museum.webp) | ![三食堂一楼的档口和就餐区](docs/tour/canteen.webp) |
| **七号食堂 · 设计方案中的中庭** | **南区网球场 · 风雨棚下的球场** |
| ![七号食堂中庭方案](docs/tour/atrium.webp) | ![网球风雨棚与球网](docs/tour/tennis.webp) |

第七处是上面那间**天佑斋 6 栋的虚拟宿舍**。如果想自己找路，从门厅沿走廊直走，看到“← 108 我的宿舍”就左转。站在门口时，门会停止关闭。进房间可以开空调、拉窗帘、坐到书桌前，再走到阳台看楼下的行人。

## 操作速查

| 场景 | 操作 |
| --- | --- |
| 俯瞰 | 拖动旋转，滚轮缩放，按住右键拖动平移。双击空地，从该处落地步行。 |
| 步行 | `W A S D` 移动，`Shift` 加速，拖动或用方向键转头。点击地面向前走一小段。 |
| 触屏 | 单指转向，双指缩放。步行时用左下摇杆，点右下地图找楼。 |
| 导览 | `F` 切换视角，`M` 地图，`R` 回到当前地标，`Esc` 关闭弹窗。 |
| 观察 | `B` 建筑线框，`H` 隐藏界面，`P` 暂停或恢复校园动态。右上角可切换光照和地标。 |
| 留影 | `C` 在馆前切换春夏，`K` 拍照，`J` 回宿舍，`E` 操作附近标出的物品。 |
| 宿舍 | `1` 房门、`2` 台灯、`3` 电脑、`4` 窗帘、`5` 空调、`6` 照片墙。按移动键从书桌前起身。 |

## 从源码启动

推荐 **Node.js 24 + npm**。如果已下载源码 ZIP，解压后直接从 `npm ci` 开始。使用 Git 时运行以下命令。

```sh
git clone https://github.com/mukiiiina/swjtu-3d.git
cd swjtu-3d
npm ci
npm run dev
```

用浏览器打开终端输出的地址，通常是 `http://127.0.0.1:5173/`。第一次安装依赖需要联网。开发时保持终端运行，按 `Ctrl+C` 停止服务。

在本机地址后面加参数就能直达场景。例如 `http://127.0.0.1:5173/?home` 直接进入宿舍。其他入口有 `/?overview` 全景、`/?map` 地图、`/?spot=2&walk` 南门步行、`/?spot=5&room` 二教教室、`/?spring` 樱花长廊。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 检查建筑几何、碰撞、水岸、楼梯、导航落点、宿舍互动和触控逻辑。 |
| `npm run build` | 生成单文件 `release/漫游犀浦.html` 和 `dist/index.html`。发布附件将前者命名为 `Xipu-Campus.html`。 |
| `npm run preview` | 在本机预览已构建的 `dist/`。 |
| `npm run export:buildings` | 生成 `release/Xipu-Architecture.glb`，重新载入并检查网格、纹理与边界。 |

导出建筑需要本机有中文字体。如果提示找不到，可用 `SWJTU_FONT` 指向已有字体文件。例如在 Windows PowerShell 中先执行 `$env:SWJTU_FONT='C:\Windows\Fonts\msyh.ttc'`，再运行导出命令。

### 想改一栋楼，从哪读起

浏览器启动时，程序按片区创建建筑、道路和植被。平面地图里的屋顶来自同一批三维网格的俯视投影。改完一栋楼，既要检查它在地图上的位置，也要走进门洞检查碰撞。

| 入口 | 负责的部分 |
| --- | --- |
| [main.js](src/main.js) · [campus.js](src/campus.js) · [kit.js](src/kit.js) | 场景装配、基础构件、材质合并、可行走表面 |
| [library.js](src/library.js) · [teaching.js](src/teaching.js) · [heritage.js](src/heritage.js) | 图书馆、教学楼、南门和铁路地标 |
| [spots.js](src/spots.js) · [map.js](src/map.js) · [navigation.js](src/navigation.js) | 地标预设、地图与行走控制 |
| [spring.js](src/spring.js) · [life.js](src/life.js) · [residence.js](src/residence.js) | 花瓣、行人与车辆、宿舍存档 |

[建模与复原指南](docs/modeling.md)以拉远南门镜头为例，讲解坐标、取景、碰撞、材质和批量截图。

## Q&A

<details>
<summary><strong>你是在哪里获取的 GPT？</strong></summary>

本次创作账号在 [Gravity Pass](https://gravity.cheesecat.app/c/CH-DKGTES) 采购。

这是我的个人采购记录，链接带有推荐标识，使用该链接可能为我带来收益。下图是当时的第三方网站截图，页面宣传由该网站提供。请自行核实服务来源、账号安全和适用条款。**下载、运行和修改这个项目都无需购买任何服务。**

<img src="docs/images/gravity-pass.png" width="620" alt="图 1 · 创作账号采购时的 Gravity Pass 网站页面">

</details>

<details>
<summary><strong>为什么双击源码里的 index.html 看不到校园？</strong></summary>

源码入口依赖 Vite 解析模块。只想体验时，请下载 [Xipu-Campus.html](https://github.com/mukiiiina/swjtu-3d/releases/download/v4.1.0/Xipu-Campus.html)。若提示 WebGL 2 无法启动，请更新浏览器和显卡驱动，打开硬件加速后重启浏览器。若行人和花瓣静止，按 `P` 恢复动态，系统的“减少动态效果”设置会影响初始状态。

</details>

<details>
<summary><strong>为什么在 Blender 里看不到湖水和行人？</strong></summary>

GLB 包含 75 个建筑分组和 211 张内嵌贴图，适合分组查看、编辑建筑和部分室内陈设。道路地表、湖面反射、花树、行人、车辆和交互逻辑由网页版运行。修改导出的 GLB 不会自动改写程序生成的校园。

</details>

<details>
<summary><strong>照片和门牌保存在哪里？</strong></summary>

相机只截取三维画面，不会调用设备摄像头。门牌、物品状态和挂在墙上的一张照片保存在当前浏览器的本地存储中。更换浏览器、地址或端口可能无法读取原来的存档，清除网站数据会清掉这些记录。喜欢的照片请单独保存。

</details>

<details>
<summary><strong>校园跟现实一样吗？能拿来导航吗？</strong></summary>

位置和比例参考了[学校公开校园图](https://www.swjtu.edu.cn/xxgk/xydt.htm)及不同时期的照片。楼高、路网细节、室内和花期含有估算或创作，108 是虚拟房号，七号食堂按方案搭建。距离仅供模型体验，请勿用于实地导航、测绘或施工。

</details>

## 非商业许可与贡献

**欢迎大家提 PR。** 如果你熟悉犀浦，欢迎指出楼号、门洞、路口和步道的细节。碰到走不通的地方，可以在 [Issues](https://github.com/mukiiiina/swjtu-3d/issues) 里留下地标、朝向和复现步骤。提交代码前请看[贡献指南](CONTRIBUTING.md)。

项目可用于非商业学习、修改、分享和展示。未经另行书面许可，请勿用于售卖模型、付费服务、商业推广或商业项目交付。分享时请注明作者和项目地址，保留许可和素材署名。具体范围见 [LICENSE](LICENSE)。因含非商业限制，本项目采用源码可用许可。第三方依赖、照片及贴图沿用[各自的许可](THIRD_PARTY.md)。

## 支持作者

如果这段漫游让你想起了在犀浦走过的一条路，欢迎在 Issue 里告诉我。也可以通过微信自愿打赏，支持我继续完善校园。求打赏！感谢感谢~欢迎大家有任何想看的内容都告诉我
全平台同名：芝士奶盖猪

<img src="docs/images/wechat-support.jpg" width="218" alt="图 2 · 芝士奶盖猪的微信自愿打赏收款码">
