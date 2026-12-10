# 幽灵堵车剧情版 的 Windows 宿主

宿主在独立窗口中显示自包含 HTML。运行环境为 Windows 10 或 11 x64、.NET Framework 4.8、支持 WebGL 2 的图形环境和较新的 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。页面本身无需启动服务器。若缺少运行时，可以直接用浏览器打开另行提供的 HTML 版本。

## 构建

在 PowerShell 中传入已生成的完整 HTML 路径和输出路径。例如，在本目录执行

```powershell
.\build.ps1 -Html ..\lesson.html -Output ..\GhostQueue.exe
```

第一次构建会从 [NuGet 官方仓库](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3912.50) 下载指定版本的软件包，校验 SHA-256，再用系统自带的 .NET Framework 编译器构建。后续可以使用 `.build` 中的同一软件包离线构建。请勿将此缓存目录提交到版本库。构建过程不执行代码签名。若系统阻止打开未签名程序，请保留系统安全设置并使用 HTML 版。

## 运行

- 按 F11 进入或退出全屏，按 Esc 退出全屏，按 F1 查阅 WebView2 SDK 许可。
- 分发 Windows 版只需一个 EXE。启动时程序将 SDK 的两个微软组件解压到当前用户的 `%LOCALAPPDATA%\GhostQueueLab\Story\sdk`，逐字节校验后加载。WebView2 在同一应用目录的 `WebView2` 子目录维护自己的用户数据。程序不要求管理员权限。
- HTML 从内存提供。宿主仅允许打开内置页面，阻止弹出新窗口和外部网页请求。运行时组件和语音服务本身遵循系统设置。
- 若程序已能启动但无法初始化 WebView2，可按错误对话框提示另存 HTML。移除时关闭程序，删除 EXE。如不再需要本地缓存，确认其他副本也已关闭后，可自行删除上述应用专用目录。

## 第三方声明

程序随附 Microsoft.Web.WebView2 1.0.3912.50 中的 Microsoft.Web.WebView2.Core.dll 和 WebView2Loader.dll，保留原始二进制内容。这些组件遵守微软的 [LICENSE](WebView2-LICENSE.txt) 和 [NOTICE](WebView2-NOTICE.txt)。两份文件均已嵌入 EXE。WebView2 Runtime 本身由系统另行提供。


