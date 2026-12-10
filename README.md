# 幽灵堵车 · GhostQueue Lab

路上没有事故，也没有红灯，为什么车流还是会突然停下来？

这是一个中文互动科普短片。你可以让一辆车短暂减速，观察后车的反应，再把环路上的车辆减半，看看同样的刹车会产生什么结果。

![环路实验界面，红色车辆聚集在环路下方](docs/experiment.png)

## 试一试

1. 在 Windows 10 或 11 上打开 `GhostQueue.exe`。程序使用 .NET Framework 4.8，无需安装其他应用。当前构建未签名，Windows 可能阻止启动。请保留系统安全防护。
2. 播放 2 分 03 秒的短片。约 32 秒时画面暂停，点击刹车继续。
3. 进入「动手实验」，选择 24 辆车，刹车一次。以路边的一棵树为参照，观察 30 秒。
4. 换成 12 辆车再试。车流更稀疏时，同样的扰动会怎样变化？

空格播放或暂停，左右方向键跳转 5 秒，M 静音，F11 全屏。实验中按 B 刹车。旁白由本机已安装且可供 System.Speech 使用的简体中文语音生成。语音不可用时仍可看字幕和操作实验。

## 这个模型能说明什么

车辆沿 288 米的单车道环路顺时针行驶。每辆车根据前车距离和相对速度调整速度。黄标车刹车约 1.6 秒。红色表示时速低于 10 公里，橙色表示低于初速的八成且尚未降至红色范围。

模型展示一种拥堵波形成机制。所有司机使用相同参数，车辆不换道，车速和间距有约束。改变车数也会改变模型的初始平衡速度。动画没有拟合具体道路。相关实验证据见 [Sugiyama 等人，New Journal of Physics，2008](https://doi.org/10.1088/1367-2630/10/3/033001)。

## 从源码构建

在带有 .NET Framework 4.8 的 Windows 环境中，从项目目录运行 PowerShell 命令。

```powershell
.\build.ps1
.\build.ps1 -Test
```

第一条生成 `dist/GhostQueue.exe` 和 SHA-256 校验文件。第二条还会编译并运行测试。GitHub Actions 使用相同脚本。编译器会写入构建标识，不同构建的哈希可能不同。校验时请使用同一次构建的校验文件。

- `src/Traffic.cs` 定义跟车模型。
- `src/Film.cs`、`MapArt.cs` 和 `Player.cs` 绘制地图、动画和交互控件。
- `src/Window.cs` 与 `LocalVoice.cs` 处理窗口和旁白。`cues.txt` 每行包含时间位置和字幕，时间单位为 1/44100 秒。
- `art/` 包含图标及绘制源码。测试位于 `tests/`。
- 代码、插画和文案使用 AI 辅助制作。本仓库的原创内容按 [MIT 许可证](LICENSE) 发布。系统字体、系统语音和外部论文未随程序分发。

## Privacy

程序在本机运行，不收集用户资料，不发送使用统计。旁白在内存中合成。程序不安装服务，不修改系统安全设置。退出后可直接删除 EXE。

## Code signing policy

当前 EXE **未签名**。请参阅[签名与发布政策](docs/SIGNING.md)。

## English

GhostQueue Lab is a Chinese-language interactive Windows lesson about backward-moving traffic waves. Trigger a brief slowdown, follow one car and compare traffic densities on a circular road. The application runs offline and uses optional local Mandarin speech. The repository includes the simulation, drawing code, captions, build script and tests.
