# 幽灵堵车 · 小岚的环岛调查与环岛改造师

四幕中文互动科普故事。观众跟随小岚点选黄车、触发刹车、判断拥堵传播方向，再比较两种车流密度。每段讲解都等待观众推进。答错会进入一段提示，再回到原问题。

## 小岚的新手教学

第一次进入道路闯关和自由修路时，小岚会分别带你完成一次七步练习。按黄色箭头指示操作，完成当前动作后才会进入下一步。测速可以等待模拟结束，也可以直接看结果。点击「重听」可再次播放当前讲解并打开声音。

教学使用临时地图。完成或退出练习后，会恢复练习前的路况、预算、车辆数和撤销记录。教学不计入关卡星级。首次完成或主动跳过后，程序会尝试在本地记住选择。游戏右上角的「小岚教我」可以再次开始当前模式的练习。

tutorial.json 保存两组配音和提示，tutorial.js 负责步骤、目标高亮和恢复现场，tutorial.css 控制教学卡片。修改步骤时请同步更新目标控件、事件和测试。

[Windows 构建记录](https://github.com/505182674-hash/ghost-queue-lab/actions/workflows/build.yml) · [签名与隐私政策](docs/SIGNING.md) · [旧版 1.0](https://github.com/505182674-hash/ghost-queue-lab/releases/tag/v1.0.0)

## 阅读方式

选择「开始调查」。台词整句显示。点普通对话正文、右下角按钮，或按空格、右方向键继续。点「放大文字」切换字号，程序会尝试保留设置。遇到指定操作，请点画面里的黄车、刹车按钮或回答问题。观察动画播放完后，下一步按钮才会亮起。

点「重听」重新播放本句并恢复声音，点「上一句」回看。M 切换声音，F 切换全屏。返回标题可继续。程序尝试把当前台词和回看记录写到本机浏览器存储。若禁止本地存储、换设备、移动 HTML 或清除数据，续看记录可能不可用。从剧情进入小游戏并通关后，剧情记录会清空。

## 片尾小游戏「环岛改造师」

第四幕之后进入小游戏，也可以从标题页直接进入。点击路面或编号选择路段，黄色边框标出选中的路段。点「放大看」观察车辆通过。面板实时更新平均速度和低速车辆数。路上红色高亮表示附近有车时速低于 10 公里。

- 三关分别提供 2、2、4 点预算。可以修复坑洼、移除围挡或调整信号。选中已改造的路段可撤销并退回预算。「撤销上一步」也可以恢复重置前的地图。
- 点击「测试改造效果」后，各方案都从同一初始状态运行 60 秒模拟时间。可看 5 倍速动画，或直接计算结果。结果图对比原路况和新方案，竖线标记目标。达标可进入下一关。程序在本机保存各关最高星级。
- 「自由修路」允许随意布置六个路段，切换畅通、坑洼、施工、普通信号和短红灯。修改路况时保留现有车流。拖动车辆数滑块会按新数量重新排车。可以暂停、调速、清空路况。
- 当前改造方案在窗口内暂存，关闭后需要重新布置。剧情进度和最高星级依赖本机存储。

planner.js 定义关卡、预算和模拟规则。props.js 绘制围挡、坑洼及实时变色的信号灯。game.js 处理选路、预览、计分和近景镜头。每关会枚举预算允许的方案，根据原始和最佳成绩计算目标。全程均速为总行驶距离除以车辆数和模拟时长。

小游戏只模拟单向环路，红绿灯简化为周期性停车点，未计入交叉车流和行人。缩短红灯同时改变了信号相位。施工和坑洼使用局部速度约束。游戏成绩只用于比较这些设定下的方案，不能据此制定实际道路配时。

## 改写剧本

- story.json 保存四幕标题和每句对白。保留 id 即可改文字。action 是一般对话的按钮文案。
- story.js 中的 next 和 options 控制顺序、问题和提示分支。waits 指定需要观察的秒数，tasks 标出必须操作的节点。加入新节点时一并检查这几处。
- scene.js 根据节点安排镜头、光线和模拟时刻。sim.js 计算车流。island.js、road.js、cars.js 和 effects.js 负责场景。
- page.html 和 style.css 控制立绘、对话框及小窗口排版。guide.png 为生成的原创角色插图。music.cjs 可用 FFmpeg 重新合成随附配乐。

## 构建

在本目录安装好 Node.js 后执行

```powershell
node pack.cjs lesson.html
```

生成的 HTML 可以单独用 Edge 或 Chrome 离线打开。默认尝试使用设备上的普通话语音，设备没有可用语音时仍显示完整对白。需要 WebGL 2。

如需内嵌固定录音，请把每句 MP3 放到 voice 目录，文件名与台词 id 一致。也可在装有 Microsoft Huihui Desktop、PowerShell 和 FFmpeg 的 Windows 上运行以下命令制作个人预览。改完台词后记得重新录音。

```powershell
.\voice.ps1 -FFmpeg (Get-Command ffmpeg).Source
.\voice.ps1 -Story .\tutorial.json -FFmpeg (Get-Command ffmpeg).Source
node pack.cjs lesson.html --recorded
```

在 Windows x64 上从公开源码生成 dist/GhostQueue.exe、离线页面和校验文件。此命令始终使用设备本地语音

```powershell
.\build.ps1 -Test
```

首次构建需联网下载并校验 WebView2 SDK。EXE 运行需要 .NET Framework 4.8、WebView2 Runtime 和 WebGL 2。构建脚本不执行签名。系统拦截时可打开 HTML。缓存位置及组件许可见 [Windows 宿主](src/WINDOWS.md)。

可选的端到端测试需要 Edge 和 Playwright

```powershell
npm install --no-save playwright
node test.cjs lesson.html
node tutorial-test.cjs lesson.html
```

## 科学背景与许可

这里用 288 米的单车道环路和简化跟驰模型对比两种情形。两组车以各自的平衡速度出发，黄车接受相同的短暂减速干预。第 30 秒的低速车数由模型计算。真实道路的车速、驾驶行为和拥堵阈值会不同。改动参数时要同步核对对比台词。真实实验背景见 [Sugiyama 等，2008](https://doi.org/10.1088/1367-2630/10/3/033001)。

原创代码按 [MIT](LICENSE) 发布。Three.js 遵循[附带许可](THREE-LICENSE.txt)。微软组件按 src 目录下的许可和声明使用。源码包不含系统语音录音，对外分发配音时请确认相应授权。




## English

GhostQueue Lab 4.2.0 is an offline Chinese interactive lesson with a 3D traffic simulation, a guided road design game and local progress storage. Build on Windows x64 using Node.js, PowerShell and .NET Framework 4.8. Running the EXE requires WebView2 and WebGL 2. Only a verified release explicitly marked as signed should be treated as signed. See the [signing policy](docs/SIGNING.md). The legacy 1.0 implementation remains in the repository for reference. The current Windows host uses only src/Bootstrap.cs and src/Viewer.cs.

