using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Text;
using System.Windows.Forms;

[assembly: AssemblyTitle("幽灵堵车 · 环岛改造师")]
[assembly: AssemblyProduct("幽灵堵车")]
[assembly: AssemblyDescription("小岚的环岛调查 · 互动科普与道路改造小游戏")]
[assembly: AssemblyVersion("4.2.0.0")]
[assembly: AssemblyFileVersion("4.2.0.0")]
[assembly: AssemblyInformationalVersion("4.2.0")]

internal static class Bootstrap
{
    public const string Title = "幽灵堵车 · 环岛改造师";
    public static readonly string Cache = Path.Combine(Environment.GetFolderPath(
        Environment.SpecialFolder.LocalApplicationData), "GhostQueueLab", "Story");
    public static string SdkFolder;
    static Assembly sdk;

    public static byte[] Read(string name)
    {
        using (Stream input = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using (var memory = new MemoryStream())
        {
            if (input == null) throw new InvalidDataException(name);
            input.CopyTo(memory);
            return memory.ToArray();
        }
    }

    static string Digest(byte[] data)
    {
        using (var sha = SHA256.Create())
            return BitConverter.ToString(sha.ComputeHash(data)).Replace("-", "");
    }

    // Keep signed SDK files byte-for-byte intact. Never load a mismatched cache entry.
    static string Materialize(string file, byte[] data)
    {
        string path = Path.Combine(SdkFolder, file);
        if (!File.Exists(path))
        {
            string temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllBytes(temporary, data);
                try { File.Move(temporary, path); }
                catch (IOException) { if (!File.Exists(path)) throw; }
            }
            finally { if (File.Exists(temporary)) File.Delete(temporary); }
        }
        if (!File.ReadAllBytes(path).SequenceEqual(data))
            throw new InvalidDataException("组件校验失败。请关闭程序后清理此缓存文件，再重试。\n" + path);
        return path;
    }

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
            byte[] managed = Read("sdk.core");
            byte[] native = Read("sdk.loader");
            SdkFolder = Path.Combine(Cache, "sdk", Digest(managed).Substring(0, 16)
                + "-" + Digest(native).Substring(0, 16));
            Directory.CreateDirectory(SdkFolder);
            Materialize("WebView2Loader.dll", native);
            string assemblyPath = Materialize("Microsoft.Web.WebView2.Core.dll", managed);
            sdk = Assembly.LoadFrom(assemblyPath);
            AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs args)
            {
                return args.Name == sdk.FullName ? sdk : null;
            };
            ShowPlayer();
        }
        catch (Exception ex) { Report(ex); }
    }

    // Keep initialization of WebView2 types after the assembly resolver is installed.
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void ShowPlayer()
    {
        using (var form = new Viewer()) Application.Run(form);
    }

    public static void Report(Exception ex)
    {
        string message = "无法启动 3D 播放器。请确认已安装微软 WebView2 运行时。\n"
            + "https://developer.microsoft.com/microsoft-edge/webview2/\n\n"
            + ex.GetBaseException().Message + "\n\n要另存离线 HTML，改用支持 WebGL 的浏览器打开吗？";
        if (MessageBox.Show(message, Title, MessageBoxButtons.YesNo, MessageBoxIcon.Warning) != DialogResult.Yes)
            return;
        using (var save = new SaveFileDialog { Filter = "HTML (*.html)|*.html", FileName = "幽灵堵车 · 环岛改造师.html" })
        {
            if (save.ShowDialog() != DialogResult.OK) return;
            try { File.WriteAllBytes(save.FileName, Read("lesson")); }
            catch (Exception err) { MessageBox.Show(err.Message, Title); }
        }
    }

    public static void Notices(IWin32Window owner)
    {
        using (var dialog = new Form { Text = "WebView2 SDK · 第三方许可", StartPosition = FormStartPosition.CenterParent,
                                      ClientSize = new Size(670, 470), MinimizeBox = false })
        {
            var box = new TextBox { ReadOnly = true, Multiline = true, Dock = DockStyle.Fill,
                                    ScrollBars = ScrollBars.Vertical, BackColor = Color.White };
            box.Text = ("Microsoft.Web.WebView2 1.0.3912.50\n\n" + Encoding.UTF8.GetString(Read("sdk.license"))
                + "\n\n" + Encoding.UTF8.GetString(Read("sdk.notice"))).Replace("\r\n","\n").Replace("\n","\r\n");
            dialog.Controls.Add(box);
            dialog.ShowDialog(owner);
        }
    }
}




