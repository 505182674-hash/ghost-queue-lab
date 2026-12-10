using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Drawing.Imaging;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

internal class Run
{
    public Traffic T;
    public List<double[]> H = new List<double[]>();
    public int tick, trigger;
    public Run(int n, int at)
    {
        T = new Traffic(n);
        trigger = at;
        Sample();
    }

    void Sample()
    {
        H.Add(new[] { T.V[0] * 3.6, T.V[T.V.Length - 1] * 3.6, T.V[T.V.Length - 4] * 3.6, T.V.Min() * 3.6 });
        if (H.Count > 301)
            H.RemoveAt(0);
    }

    public void Step()
    {
        if (tick == trigger)
            T.Brake();
        T.Step(1.0 / 60);
        tick++;
        if (tick % 6 == 0)
            Sample();
    }
}

internal class Film
{
    public static Color C(string hex)
    {
        return Color.FromArgb(Convert.ToInt32(hex, 16) | unchecked((int)0xff000000));
    }

    public static readonly Color Ink = C("172E37"), Muted = C("50666A"), Paper = C("FCFAF3"), Teal = C("08776F"), Mint = C("55D9C6"), Red = C("F04E3E"), Rust = C("BA3928"), Gold = C("FFCA47"), Orange = C("FF9D37"), White = Color.White, Line = C("CFDCD5");
    public Graphics g;
    public Bitmap map;
    public string[] lines;
    public double[] at;
    public double duration;
    public int section;
    public Run run;
    int scene = -1;
    public Film(Bitmap bg, string[] cues, double seconds)
    {
        map = bg;
        duration = seconds;
        lines = cues.Select(s => s.Split('|')[1]).ToArray();
        at = cues.Select(s => double.Parse(s.Split('|')[0], CultureInfo.InvariantCulture) / 44100).ToArray();
    }

    public static Bitmap MakeMap(int n)
    {
        var b = new Bitmap(n, n, PixelFormat.Format32bppPArgb);
        using (var v = Graphics.FromImage(b))
        {
            v.SmoothingMode = SmoothingMode.AntiAlias;
            v.ScaleTransform(n / 640f, n / 640f);
            MapArt.Draw(v);
        }

        return b;
    }

    public void Begin(Graphics gr)
    {
        g = gr;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
        g.InterpolationMode = InterpolationMode.HighQualityBilinear;
    }

    public static double Clamp(double x)
    {
        return Math.Min(1, Math.Max(0, x));
    }

    public static double Ease(double x)
    {
        x = Clamp(x);
        return x * x * (3 - 2 * x);
    }

    static Dictionary<string, Font> fonts = new Dictionary<string, Font>();
    static Font F(float size, bool bold, bool num)
    {
        string key = size + "-" + bold + "-" + num;
        Font f;
        if (!fonts.TryGetValue(key, out f))
        {
            f = new Font(num ? "Segoe UI" : "Microsoft YaHei UI", size, bold ? FontStyle.Bold : FontStyle.Regular, GraphicsUnit.Pixel);
            fonts.Add(key, f);
        }

        return f;
    }

    public void Text(string s, float x, float y, float sz, Color c, bool bold = false, int align = 0, bool num = false)
    {
        using (var b = new SolidBrush(c))
        using (var sf = (StringFormat)StringFormat.GenericTypographic.Clone())
        {
            sf.Alignment = align == 0 ? StringAlignment.Near : align == 1 ? StringAlignment.Center : StringAlignment.Far;
            sf.LineAlignment = StringAlignment.Center;
            sf.FormatFlags |= StringFormatFlags.NoWrap;
            g.DrawString(s, F(sz, bold, num), b, new PointF(x, y), sf);
        }
    }

    public void Box(float x, float y, float w, float h, Color c, float r = 0)
    {
        if (w <= 0 || h <= 0)
            return;
        using (var b = new SolidBrush(c))
        {
            if (r <= 0)
            {
                g.FillRectangle(b, x, y, w, h);
                return;
            }

            float d = Math.Min(2 * r, Math.Min(w, h));
            using (var p = new GraphicsPath())
            {
                p.AddArc(x, y, d, d, 180, 90);
                p.AddArc(x + w - d, y, d, d, 270, 90);
                p.AddArc(x + w - d, y + h - d, d, d, 0, 90);
                p.AddArc(x, y + h - d, d, d, 90, 90);
                p.CloseFigure();
                g.FillPath(b, p);
            }
        }
    }

    public void Dot(float x, float y, float r, Color c)
    {
        using (var b = new SolidBrush(c))
            g.FillEllipse(b, x - r, y - r, r * 2, r * 2);
    }

    public void Seg(float x, float y, float u, float v, Color c, float w = 2)
    {
        using (var p = new Pen(c, w))
        {
            p.StartCap = p.EndCap = LineCap.Round;
            g.DrawLine(p, x, y, u, v);
        }
    }

    public void Poly(Color c, params float[] a)
    {
        var p = new PointF[a.Length / 2];
        for (int i = 0; i < p.Length; i++)
            p[i] = new PointF(a[2 * i], a[2 * i + 1]);
        using (var b = new SolidBrush(c))
            g.FillPolygon(b, p);
    }

    public void Arrow(float x, float y, float end, Color c, float width = 4)
    {
        float d = end > x ? 1 : -1;
        Seg(x, y, end - d * 4, y, c, width);
        Poly(c, end, y, end - d * 15, y - 9, end - d * 15, y + 9);
    }

    public void Button(string s, float x, float y, float w, float h, Color bg, Color fg)
    {
        Box(x, y, w, h, bg, 12);
        Text(s, x + w / 2, y + h / 2 - 1, 22, fg, true, 1);
    }

    public Color Paint(Traffic t, int i)
    {
        return t.V[i] * 3.6 < 10 ? Red : t.V[i] < .8 * t.InitialSpeed ? Orange : Mint;
    }

    public void Car(float x, float y, float angle, float scale, Color color, bool tag, bool braking)
    {
        var st = g.Save();
        g.TranslateTransform(x, y);
        g.RotateTransform(angle);
        g.ScaleTransform(scale, scale);
        Box(-11, -5, 24, 13, Color.FromArgb(100, 0, 0, 0), 4);
        if (tag)
            Box(-13, -8, 26, 16, Gold, 5);
        Box(-11.3f, -6.1f, 22.6f, 12.2f, Ink, 3.5f);
        Box(-10.8f, -5.7f, 21.6f, 11.4f, color, 3.3f);
        Box(-6.8f, -4.7f, 12.7f, 9.4f, Ink, 2.1f);
        Box(-4.4f, -4, 7.2f, 8, color, 1.4f);
        Seg(-3, -3, 1, -3, Color.FromArgb(165, 255, 255, 255), .65f);
        Box(8, -4, 1.7f, 2.7f, White, .6f);
        Box(8, 1.3f, 1.7f, 2.7f, White, .6f);
        for (int j = -1; j <= 1; j += 2)
        {
            if (braking)
                Dot(-11, j * 3, 3.4f, Color.FromArgb(150, 255, 40, 5));
            Box(-10.9f, j * 3 - 1.35f, 1.9f, 2.7f, braking ? Gold : Rust, .35f);
        }

        if (tag)
        {
            Poly(Gold, -3, 17, 3, 17, 0, 10);
            Dot(0, 20, 5, Gold);
            Dot(0, 20, 2, Ink);
        }

        g.Restore(st);
    }

    public void Scene(double s)
    {
        section = 0;
        while (section + 1 < at.Length && s >= at[section + 1])
            section++;
        int k = section < 2 ? 0 : section < 11 ? 1 : section < 13 ? 2 : 3;
        double start = k == 0 ? 0 : k == 1 ? at[2] : k == 2 ? at[11] : at[13];
        int brake = k == 1 ? (int)Math.Round((at[4] - start) * 60) : k == 2 ? 210 : 0;
        int target = (int)Math.Round((s - start + (k == 0 ? 39 : k == 3 ? 36 : 0)) * 60);
        if (k != scene || run == null || target < run.tick)
        {
            scene = k;
            run = new Run(k == 2 ? 12 : 24, brake);
        }

        while (run.tick < target)
            run.Step();
    }

    public void Ring(Run r, bool follow, bool wave, bool marker, double zoom = 1, bool intro = false)
    {
        Traffic t = r.T;
        var clip = g.Save();
        g.SetClip(new RectangleF(0, 0, 640, 640));
        double origin = t.X[0] * 2 * Math.PI / t.Length - Math.PI / 2;
        if (follow)
        {
            g.TranslateTransform(320, 320);
            g.ScaleTransform(2.45f, 2.45f);
            g.TranslateTransform(-320 - 188 * (float)Math.Cos(origin), -320 - 188 * (float)Math.Sin(origin));
        }
        else if (zoom != 1)
        {
            g.TranslateTransform(320, 320);
            g.ScaleTransform((float)zoom, (float)zoom);
            g.TranslateTransform(-320, -320);
        }

        g.DrawImage(map, new Rectangle(0, 0, 640, 640));
        for (int i = 0; i < t.X.Length; i++)
        {
            double a = t.X[i] * 2 * Math.PI / t.Length - Math.PI / 2;
            float x = 320 + 230 * (float)Math.Cos(a), y = 320 + 230 * (float)Math.Sin(a);
            if (Paint(t, i) == Red)
                Dot(x, y, 20, Color.FromArgb(72, 255, 65, 33));
            Car(x, y, (float)(a * 180 / Math.PI + 90), 1, Paint(t, i), i == 0, t.A[i] < -.35);
        }

        if (marker)
        {
            Poly(Ink, 320, 67, 311, 49, 329, 49);
            Box(269, 16, 102, 33, Ink, 8);
            Text("观察点", 320, 32, 18, White, true, 1);
        }

        if (!follow)
        {
            int slow = t.V.Count(v => v * 3.6 < 10);
            if (intro)
            {
                Text("单  向  环  路", 320, 273, 20, Teal, true, 1);
                Text("288 m", 320, 323, 53, Ink, true, 1, true);
                Text("无路口   ·   无事故", 320, 375, 18, Muted, false, 1);
            }
            else
            {
                Text(t.X.Length + " 辆车    /    288 米", 320, 246, 19, Muted, true, 1);
                Text((t.V.Average() * 3.6).ToString("0.0"), 320, 305, 67, Ink, true, 1, true);
                Text("平均车速   km/h", 320, 353, 18, Muted, false, 1);
                Box(243, 380, 154, 38, slow > 0 ? C("FFDECE") : C("C5E4D5"), 19);
                Text("低速车   " + slow + " 辆", 320, 398, 19, slow > 0 ? Rust : Teal, true, 1);
            }

            if (wave)
            {
                using (var p = new Pen(Rust, 5))
                {
                    g.DrawArc(p, 148, 148, 344, 344, 145, -55);
                }

                Poly(Rust, 338, 492, 315, 481, 315, 503);
                using (var p = new Pen(Teal, 5))
                {
                    g.DrawArc(p, 148, 148, 344, 344, 215, 55);
                }

                Poly(Teal, 338, 148, 315, 137, 315, 159);
            }
        }

        g.Restore(clip);
        if (follow)
        {
            Box(22, 22, 255, 42, Ink, 10);
            Text("跟车镜头    ·    黄标车居中", 149, 42, 18, White, true, 1);
        }
    }

    public void Header(string n, string title)
    {
        Box(692, 54, 28, 6, Red, 3);
        Box(692, 66, 17, 6, Red, 3);
        Text("生活里的科学     /     " + n, 736, 63, 20, Teal, true);
        Text(title, 690, 144, 43, Ink, true);
    }

    public void Legend(float x, float y)
    {
        Dot(x + 7, y, 7, Teal);
        Text("正常", x + 23, y, 18, Muted);
        Dot(x + 106, y, 7, Orange);
        Text("低于初速八成", x + 122, y, 18, Muted);
        Dot(x + 288, y, 7, Red);
        Text("低于 10 km/h", x + 304, y, 18, Muted);
    }

    public void Chart(Run r, float x, float y, float w, float h, bool multi)
    {
        Text(multi ? "三辆车的速度变化" : "车队最低时速", x, y, 21, Ink, true);
        Text("km/h", x + w, y, 17, Muted, false, 2, true);
        float top = y + 45, bot = y + h - 37;
        int max = 60;
        for (int i = 0; i < 4; i++)
        {
            float yy = bot - (bot - top) * i / 3;
            Seg(x + 40, yy, x + w, yy, Line, 1);
            Text((i * max / 3).ToString(), x + 26, yy, 16, Muted, false, 2, true);
        }

        Color[] colors =
        {
            C("B37900"),
            Teal,
            C("9255AE"),
            Rust
        };
        for (int j = multi ? 0 : 3; j <= (multi ? 2 : 3); j++)
        {
            var pts = new PointF[r.H.Count];
            for (int i = 0; i < pts.Length; i++)
                pts[i] = new PointF(x + w - (pts.Length - 1 - i) * (w - 40) / 300, bot - (bot - top) * (float)r.H[i][j] / max);
            if (pts.Length > 1)
                using (var p = new Pen(colors[j], 3.2f))
                {
                    p.LineJoin = LineJoin.Round;
                    g.DrawLines(p, pts);
                }

            var last = pts[pts.Length - 1];
            Dot(last.X, last.Y, 4.5f, colors[j]);
        }

        Text("30 秒前", x + 40, bot + 21, 15, Muted);
        Text("现在", x + w, bot + 21, 15, Muted, false, 2);
        if (multi)
        {
            string[] names =
            {
                "黄标车",
                "后面第 1 辆",
                "后面第 3 辆"
            };
            for (int i = 0; i < 3; i++)
            {
                Seg(x + i * 170, y + h + 19, x + i * 170 + 21, y + h + 19, colors[i], 4);
                Text(names[i], x + i * 170 + 30, y + h + 18, 17, Ink);
            }
        }
    }

    public void Road(float y, double time, bool arrows)
    {
        Box(692, y, 532, 94, Ink, 14);
        for (int i = 0; i < 12; i++)
        {
            Box(707 + i * 43, y + 12, 23, 2, Muted);
            Box(707 + i * 43, y + 80, 23, 2, Muted);
        }

        var st = g.Save();
        g.SetClip(new RectangleF(693, y, 530, 94));
        for (int i = 0; i < 8; i++)
        {
            double u = i * 80 + time * 70, phase = u * 2 * Math.PI / 640;
            double p = u - 0.35 * 640 / (2 * Math.PI) * Math.Sin(phase) - time * 38;
            float x = 650 + (float)((p % 640 + 640) % 640);
            Car(x, y + 47, 0, 1.78f, Math.Cos(phase) > .48 ? Red : Mint, false, false);
        }

        g.Restore(st);
        if (arrows)
        {
            Arrow(698, y - 26, 1002, Teal);
            Text("车向前开", 1219, y - 28, 22, Teal, true, 2);
            Arrow(1218, y + 123, 915, Rust);
            Text("低速区向后移", 693, y + 121, 22, Rust, true);
        }
    }

    public void Movie(double s, bool follow = false)
    {
        Scene(s);
        int i = section;
        double dt = s - at[i];
        Box(0, 0, 1280, 720, Paper);
        Ring(run, follow, i == 9 || i == 10 || i == 14, i >= 8 && i <= 10, i < 2 ? 1.10 - .10 * Ease(s / at[2]) : 1, i < 2);
        var st = g.Save();
        g.TranslateTransform(0, (float)(9 * (1 - Ease(dt / .42))));
        Traffic t = run.T;
        if (i < 2)
        {
            Box(694, 70, 160, 38, Ink, 19);
            Text("生活里的科学", 774, 88, 18, White, true, 1);
            Text("TRAFFIC   /   01", 878, 88, 17, Teal, true, 0, true);
            Text("幽灵堵车", 686, 204, 88, Ink, true);
            Box(694, 271, 97, 8, Red, 4);
            Text(i == 0 ? "明明没有事故，" : "没有红灯，也没有路口。", 694, 344, 33, Ink, true);
            Text(i == 0 ? "为什么还会堵车？" : "让我们跟着一辆车找答案。", 694, 396, 33, Ink, true);
            Road(487, s, false);
        }
        else if (i <= 3)
        {
            Header("01   环路实验", i == 2 ? "先让车流匀速行驶" : "如果有一辆车刹车呢？");
            Text(i == 2 ? "所有车沿顺时针方向行驶，起初间距相同。" : "跟着黄色标记，观察它身后的三辆车。", 693, 220, 23, Muted);
            Box(692, 280, 532, 148, C("E7EFE8"), 18);
            for (int j = 0; j < 3; j++)
            {
                Car(789 + j * 168, 318, 0, 2.85f, Mint, j == 2, false);
                Text(new[] { "后面第 2 辆", "后面第 1 辆", "黄标车" }[j], 789 + j * 168, 405, 18, Ink, true, 1);
            }

            Arrow(694, 474, 1220, Teal);
            Text("行驶方向", 958, 504, 18, Teal, true, 1);
            Text(i == 2 ? "初始车速约 26.7 km/h" : "黄标车将减速约 1.6 秒", 694, 574, 23, Ink, true);
        }
        else if (i <= 7)
        {
            Header("02   连锁反应", new[] { "一次短暂的刹车", "后车也要减速", "减速会逐辆放大", "低速车开始聚集" }[i - 4]);
            Text(new[] { "黄标车慢下来，后车与它的距离缩短。", "跟车需要时间，后车可能减速得更猛。", "对比曲线的最低点，哪辆车减速最多？", "看左边的环路，红色车辆正逐渐增多。" }[i - 4], 693, 215, 22, Muted);
            Chart(run, 694, 294, 524, 211, true);
            Legend(695, 589);
        }
        else if (i <= 10)
        {
            Header("03   拥堵波", i == 8 ? "低速区往哪边走？" : i == 9 ? "车向前，拥堵向后" : "同一段拥堵，车在更替");
            Text(i == 8 ? "以路边的观察点为参照，留意红色车群。" : i == 9 ? "在左侧环路上，车流顺时针，拥堵波逆时针。" : "前端有车加速驶离，后端有车减速加入。", 693, 215, 22, Muted);
            if (i == 8)
            {
                Text("顺时针，还是逆时针？", 693, 355, 34, Ink, true);
                Text("提示    追踪整片红色区域的位置。", 694, 426, 21, Teal);
            }
            else
            {
                Road(342, s, true);
                Text("直路示意   ·   颜色表示车速", 694, 550, 18, Muted);
            }

            Legend(695, 595);
        }
        else if (i <= 12)
        {
            Header("04   对照实验", i == 11 ? "把车辆减到一半" : "这次，扰动逐渐消散");
            Text("同一条环路，同样的刹车动作，车间距更大。", 693, 215, 22, Muted);
            Chart(run, 694, 297, 524, 218, false);
            Text("初始车心间距     12 米    →    24 米", 693, 570, 23, Teal, true);
        }
        else if (i == 13)
        {
            Header("05   真实研究", "没有瓶颈，也能堵车");
            Text("研究人员曾让 22 辆车在约 230 米长的", 693, 227, 24, Ink);
            Text("环道上行驶，观察到了自发形成的拥堵。", 693, 270, 24, Ink);
            Box(692, 335, 534, 110, C("E7EFE8"), 16);
            Text("左侧是简化的跟车模型，参数与实验不同。", 712, 373, 21, Teal, true);
            Text("动画用于解释现象，不能预测实际路况。", 712, 412, 20, Muted);
            Text("Sugiyama et al.   /   New Journal of Physics   (2008)", 693, 533, 19, Ink, false, 0, true);
            Text("DOI   10.1088/1367-2630/10/3/033001", 693, 569, 18, Muted, false, 0, true);
        }
        else
        {
            Header("回顾", "幽灵堵车是怎样形成的？");
            string[] a =
            {
                "车流密集，调整空间变小",
                "一次减速被后车逐渐放大",
                "车辆向前，低速区向后传播"
            };
            for (int j = 0; j < 3; j++)
            {
                float y = 253 + 94 * j;
                Dot(716, y, 22, j == 2 ? Red : Teal);
                Text((j + 1).ToString(), 716, y, 22, White, true, 1, true);
                Text(a[j], 761, y, 26, Ink, true);
            }

            Text("并非每次刹车都会造成拥堵。", 693, 564, 23, Teal, true);
        }

        g.Restore(st);
        Caption(lines[i]);
    }

    public void Caption(string s)
    {
        Box(0, 640, 1280, 80, Ink);
        Text(s, 640, 678, s.Length > 43 ? 24 : 26, White, false, 1);
    }
}
