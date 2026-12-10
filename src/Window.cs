using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Media;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;

[assembly: AssemblyTitle("幽灵堵车")]
[assembly: AssemblyProduct("幽灵堵车")]
[assembly: AssemblyDescription("带中文旁白的互动交通科普短片")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]
[assembly: AssemblyInformationalVersion("1.0.0.0")]
internal sealed class Window : Form
{
    [DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();
    [STAThread]
    static void Main()
    {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Window());
    }

    readonly Player p;
    readonly LocalVoice voice = new LocalVoice();
    bool preparing = true, captionOnly;
    readonly Stopwatch watch = Stopwatch.StartNew();
    double last;
    readonly Timer timer = new Timer();
    SoundPlayer sound;
    MemoryStream audio;
    string drag = "";
    bool wasPlaying;
    Rectangle restore;
    FormWindowState oldState;
    static Stream Resource(string n)
    {
        return Assembly.GetExecutingAssembly().GetManifestResourceStream(n);
    }

    public Window()
    {
        Text = "幽灵堵车   /   生活里的科学";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        DoubleBuffered = true;
        ResizeRedraw = true;
        KeyPreview = true;
        BackColor = Film.Ink;
        AutoScaleMode = AutoScaleMode.None;
        MinimumSize = new Size(680, 460);
        StartPosition = FormStartPosition.CenterScreen;
        var screen = Screen.PrimaryScreen.WorkingArea;
        double k = Math.Min(1, Math.Min((screen.Width - 70) / 1280.0, (screen.Height - 95) / 800.0));
        ClientSize = new Size((int)(1280 * k), (int)(800 * k));
        using (var rd = new StreamReader(Resource("cues")))
            p = new Player(Film.MakeMap(1280), rd.ReadToEnd().Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries), 123.0);
        voice.Start(p.lines, p.at, p.duration);
        p.Audio = Sync;
        p.Fullscreen = ToggleFull;
        timer.Interval = 16;
        timer.Tick += delegate
        {
            double now = watch.Elapsed.TotalSeconds, dt = now - last;
            last = now;
            if (preparing && (voice.Finished || now >= 12))
            {
                preparing = false;
                captionOnly = voice.Track == null;
                Sync();
                Invalidate();
            }

            if ((p.playing && (!preparing || p.muted)) || (p.lab && p.labRun))
            {
                p.Tick(dt);
                Invalidate();
            }
        };
        timer.Start();
    }

    void StopSound()
    {
        if (sound != null)
        {
            try
            {
                sound.Stop();
            }
            catch
            {
            }

            sound.Dispose();
            sound = null;
        }

        if (audio != null)
        {
            audio.Dispose();
            audio = null;
        }
    }

    void Sync()
    {
        StopSound();
        last = watch.Elapsed.TotalSeconds;
        if (!p.playing || p.lab || p.muted || preparing || captionOnly)
            return;
        try
        {
            var pcm = voice.Track;
            int offset = Math.Min(pcm.Length, LocalVoice.Offset(p.pos));
            int end = p.pos < p.at[4] ? LocalVoice.Offset(p.at[4]) : pcm.Length;
            int len = end - offset;
            if (len <= 0)
                return;
            audio = new MemoryStream(len + 44);
            var w = new BinaryWriter(audio);
            w.Write(0x46464952);
            w.Write(len + 36);
            w.Write(0x45564157);
            w.Write(0x20746D66);
            w.Write(16);
            w.Write((short)1);
            w.Write((short)1);
            w.Write(22050);
            w.Write(44100);
            w.Write((short)2);
            w.Write((short)16);
            w.Write(0x61746164);
            w.Write(len);
            w.Write(pcm, offset, len);
            w.Flush();
            audio.Position = 0;
            sound = new SoundPlayer(audio);
            sound.Load();
            sound.Play();
        }
        catch
        {
            StopSound();
            captionOnly = true;
        }
    }

    void ToggleFull()
    {
        if (!p.full)
        {
            oldState = WindowState;
            restore = oldState == FormWindowState.Normal ? Bounds : RestoreBounds;
            var bounds = Screen.FromControl(this).Bounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = restore;
            WindowState = oldState;
        }

        p.full = !p.full;
        Invalidate();
    }

    float ScaleK
    {
        get
        {
            return Math.Max(.01f, Math.Min(ClientSize.Width / 1280f, ClientSize.Height / 800f));
        }
    }

    PointF Local(Point pt)
    {
        float k = ScaleK;
        return new PointF((pt.X - ClientSize.Width / 2f) / k + 640, (pt.Y - ClientSize.Height / 2f) / k + 400);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        if (p == null)
            return;
        float k = ScaleK;
        e.Graphics.Clear(Film.Ink);
        e.Graphics.TranslateTransform((ClientSize.Width - 1280 * k) / 2, (ClientSize.Height - 800 * k) / 2);
        e.Graphics.ScaleTransform(k, k);
        p.Draw(e.Graphics);
        if (!p.lab && (preparing || captionOnly))
        {
            float y = p.follow ? 80 : 18;
            p.Box(18, y, 330, 43, Film.Ink, 10);
            p.Text(preparing ? "正在准备本机中文旁白…" : "中文旁白不可用，仍可观看字幕", 183, y + 20, 18, Film.White, true, 1);
            if (captionOnly)
                p.Button("仅字幕", 799, 735, 97, 48, Film.Line, Film.Muted);
        }
    }

    void Slide(float x)
    {
        if (drag == "count")
            p.Count(x);
        if (drag == "seek")
            p.Seek(Film.Clamp((x - 284) / 492) * p.duration);
        Invalidate();
    }

    protected override void OnMouseDown(MouseEventArgs e)
    {
        if (e.Button != MouseButtons.Left)
            return;
        var pt = Local(e.Location);
        var id = p.Which(pt.X, pt.Y);
        if (id == "seek" || id == "count")
        {
            drag = id;
            Capture = true;
            if (id == "seek")
            {
                wasPlaying = p.playing;
                p.playing = false;
            }

            Slide(pt.X);
        }
        else
            p.Act(id);
        Invalidate();
    }

    protected override void OnMouseMove(MouseEventArgs e)
    {
        var pt = Local(e.Location);
        if (drag != "")
            Slide(pt.X);
        Cursor = p.Which(pt.X, pt.Y) != "" ? Cursors.Hand : Cursors.Default;
    }

    void FinishDrag()
    {
        if (drag == "seek")
        {
            p.playing = wasPlaying;
            Sync();
        }

        drag = "";
        Invalidate();
    }

    protected override void OnMouseUp(MouseEventArgs e)
    {
        FinishDrag();
        Capture = false;
    }

    protected override void OnMouseCaptureChanged(EventArgs e)
    {
        if (!Capture && drag != "")
            FinishDrag();
    }

    protected override bool ProcessCmdKey(ref Message msg, Keys key)
    {
        if ((msg.LParam.ToInt64() & (1L << 30)) != 0 && (key == Keys.Space || key == Keys.F11))
            return true;
        switch (key)
        {
            case Keys.Space:
            case Keys.Enter:
                p.Act("play");
                break;
            case Keys.M:
                p.Act("sound");
                break;
            case Keys.F11:
                p.Act("full");
                break;
            case Keys.Escape:
                if (p.full)
                    p.Act("full");
                else if (p.lab)
                    p.Act("lab");
                else if (p.playing)
                    p.Act("play");
                break;
            case Keys.Left:
            case Keys.Right:
                if (!p.lab)
                    p.Seek(p.pos + (key == Keys.Left ? -5 : 5));
                break;
            case Keys.B:
                if (p.lab)
                    p.Act("brake");
                break;
            default:
                return base.ProcessCmdKey(ref msg, key);
        }

        Invalidate();
        return true;
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        timer.Stop();
        timer.Dispose();
        StopSound();
        p.map.Dispose();
        base.OnFormClosed(e);
    }
}
