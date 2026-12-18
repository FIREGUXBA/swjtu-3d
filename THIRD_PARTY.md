# 素材来源与第三方许可

本项目的非商业使用条款仅适用于作者有权许可的部分。第三方照片、贴图、软件及其他受保护的内容保留各自的权利和许可。单独使用这些素材时，请遵守相应的原始条款。

## 校园实景照片

地标介绍使用 Wikimedia Commons 提供的 960 像素宽预览图。仓库中的文件已改为短文件名，保留原构图。点击作品名称可查看摄影者、原图及许可详情。应用内的署名和链接见 [src/spots.js](src/spots.js)。

| 仓库文件 | 作品与出处 | 摄影者 | 许可 |
| --- | --- | --- | --- |
| [图书馆 · lib3.jpg](src/assets/photos/lib3.jpg) | [西南交通大学犀浦校区-图书馆 2023-11-16 01.jpg](https://commons.wikimedia.org/wiki/File:西南交通大学犀浦校区-图书馆_2023-11-16_01.jpg) | Kcx36 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [南门内侧 · gate1.jpg](src/assets/photos/gate1.jpg) | [Southern Gate of Southwest Jiaotong University (the Main Xipu Campus) THE BACK SIDE.jpg](https://commons.wikimedia.org/wiki/File:Southern_Gate_of_Southwest_Jiaotong_University_%28the_Main_Xipu_Campus%29_THE_BACK_SIDE.jpg) | Kcx36 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [二教 · building10.jpg](src/assets/photos/building10.jpg) | [二教 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:二教_-_panoramio.jpg) | jason_she | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [虹桥 · bridge2.jpg](src/assets/photos/bridge2.jpg) | [西南交大2014-03 - panoramio (11).jpg](https://commons.wikimedia.org/wiki/File:西南交大2014-03_-_panoramio_%2811%29.jpg) | liuzusai刘祖赛 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [唐山钟 · building6.jpg](src/assets/photos/building6.jpg) | [Beiqu zhonglou - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Beiqu_zhonglou_-_panoramio.jpg) | jason_she | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [大道回望南门 · gate5.jpg](src/assets/photos/gate5.jpg) | [西南交大2014-03 - panoramio (3).jpg](https://commons.wikimedia.org/wiki/File:西南交大2014-03_-_panoramio_%283%29.jpg) | liuzusai刘祖赛 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

分享照片时，请保留作者、作品名称、来源和许可链接，并说明所做的修改。分享 CC BY-SA 照片的改编作品时，请按对应版本的相同方式共享条款选择许可。六张照片各自独立授权，项目的非商业条款不对这些照片另加限制。

## 天空、地表与植被

下列四项来自 [Poly Haven](https://polyhaven.com/license)，以 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 提供。天空从 HDR 环境图转换为 JPEG，并调整了色调和饱和度。三种地表材质缩放为 768 × 768 像素，转为 WebP。

| 仓库文件 | 原始素材 |
| --- | --- |
| [sky.jpg](src/assets/sky.jpg) | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) |
| [aerial_grass_rock.webp](src/assets/aerial_grass_rock.webp) | [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) |
| [pavement_03.webp](src/assets/pavement_03.webp) | [Pavement 03](https://polyhaven.com/a/pavement_03) |
| [asphalt_02.webp](src/assets/asphalt_02.webp) | [Asphalt 02](https://polyhaven.com/a/asphalt_02) |

项目用图像生成工具制作了 [树木图集](src/assets/trees.webp)。门匾、窗格、黑板、书脊等细节由程序绘制。

## 软件依赖

[package.json](package.json) 列出直接依赖，[package-lock.json](package-lock.json) 记录安装版本和间接依赖。以下许可分别适用于相应软件包，完整条款以各版本随附的许可文件为准。

| 依赖 | 用途 | 许可 |
| --- | --- | --- |
| [three](https://www.npmjs.com/package/three) | 三维渲染、交互和模型导出 | MIT |
| [lucide](https://www.npmjs.com/package/lucide) | 界面图标 | ISC，源自 Feather 的部分适用 MIT |
| [vite](https://www.npmjs.com/package/vite) | 开发服务器与构建 | MIT |
| [vite-plugin-singlefile](https://www.npmjs.com/package/vite-plugin-singlefile) | 生成单文件网页 | MIT |
| [@napi-rs/canvas](https://www.npmjs.com/package/@napi-rs/canvas) | 在 Node.js 中绘制纹理 | MIT |
| [gltf-validator](https://www.npmjs.com/package/gltf-validator) | 校验导出的 glTF 模型 | Apache-2.0 |
| [sharp](https://www.npmjs.com/package/sharp) | 图像预处理 | Apache-2.0 |

运行 `npm run build` 时，[打包脚本](tools/package.mjs) 将 Three.js 与 Lucide 随附的版权声明及许可全文嵌入离线网页的 `third-party-notices` 区域。分发构建产物时，请保留这些声明及应用内的照片署名。生成中文标牌时使用本机字体，仓库不附带字体文件。

## 校园资料、演示影片和说明图片

- **校园资料**　建筑布局和尺度参考[西南交通大学校园地图](https://www.swjtu.edu.cn/xxgk/xydt.htm)，部分室内设计参考[宿舍样板间](https://jjgh.swjtu.edu.cn/info/1025/3451.htm)和[第三食堂修缮资料](https://jjgh.swjtu.edu.cn/info/1025/3091.htm)。应用中的平面图由模型投影绘制。模型及距离估算仅供体验，不用于实地导航、测绘或施工。引用资料的原图、图纸与文字仍由各权利人享有相应权利。
- **历史演示影片**　《漫游犀浦 · 分层建模与手机漫游》记录早期版本。片头对话和模型选择菜单为概念演示，镜头和操作经过编排，界面细节可能与当前版本不同。影片和截图中出现的校名、校徽、商标及其他标识归各自权利人所有。本项目由个人创作，与校方或相关品牌无官方合作关系，项目许可不授予这些标识的使用权。
- **采购页面截图**　[Gravity Pass 页面](docs/images/gravity-pass.png)由作者提供，用于说明个人采购经历。网页内容和标识的权利归相关权利人所有。截图仅反映拍摄时的页面，项目不保证其中的服务或宣传承诺。运行项目无需购买该服务。
- **自愿打赏**　[微信收款码](docs/images/wechat-support.jpg)由作者提供，仅用于读者自愿支持原作者。打赏与下载、运行、提交贡献及授权范围无关。请勿冒用该收款码或将其用于其他收款场景。
