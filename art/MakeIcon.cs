using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Collections.Generic;

class MakeIcon
{
    static void Round(Graphics g, Color color, float x, float y, float w, float h, float r)
    {
        using (var p = new GraphicsPath())
        using (var b = new SolidBrush(color))
        {
            p.AddArc(x, y, r * 2, r * 2, 180, 90);
            p.AddArc(x + w - r * 2, y, r * 2, r * 2, 270, 90);
            p.AddArc(x + w - r * 2, y + h - r * 2, r * 2, r * 2, 0, 90);
            p.AddArc(x, y + h - r * 2, r * 2, r * 2, 90, 90);
            p.CloseFigure();
            g.FillPath(b, p);
        }
    }

    static void IconArt(Graphics g)
    {
        g.SmoothingMode = SmoothingMode.AntiAlias;
        Color dark = Color.FromArgb(29, 52, 61), red = Color.FromArgb(247, 83, 57), cream = Color.FromArgb(255, 244, 206);
        Round(g, dark, 2, 2, 252, 252, 58);
        using (var p = new Pen(Color.FromArgb(163, 221, 185), 15))
            g.DrawArc(p, 37, 37, 182, 182, 65, 260);
        g.FillPolygon(new SolidBrush(Color.FromArgb(163, 221, 185)), new[] { new Point(180, 50), new Point(225, 51), new Point(215, 94) });
        Round(g, dark, 54, 95, 148, 97, 28);
        Round(g, red, 74, 88, 108, 73, 25);
        Round(g, cream, 86, 99, 84, 46, 15);
        Round(g, Color.FromArgb(58, 91, 104), 92, 105, 72, 35, 10);
        Round(g, dark, 65, 159, 29, 41, 8);
        Round(g, dark, 162, 159, 29, 41, 8);
        Round(g, red, 57, 131, 142, 53, 14);
        Round(g, cream, 71, 143, 30, 15, 5);
        Round(g, cream, 155, 143, 30, 15, 5);
        Round(g, dark, 107, 163, 42, 8, 4);
    }

    static void Main()
    {
        int[] sizes =
        {
            16,
            24,
            32,
            48,
            64,
            128,
            256
        };
        var data = new List<byte[]>();
        foreach (int n in sizes)
            using (var big = new Bitmap(512, 512))
            using (var g = Graphics.FromImage(big))
            using (var small = new Bitmap(n, n))
            using (var gg = Graphics.FromImage(small))
            using (var stream = new MemoryStream())
            {
                g.ScaleTransform(2, 2);
                IconArt(g);
                gg.InterpolationMode = InterpolationMode.HighQualityBicubic;
                gg.DrawImage(big, 0, 0, n, n);
                small.Save(stream, ImageFormat.Png);
                data.Add(stream.ToArray());
            }

        using (var w = new BinaryWriter(File.Create("jam.ico")))
        {
            w.Write((short)0);
            w.Write((short)1);
            w.Write((short)sizes.Length);
            int offset = 6 + 16 * sizes.Length;
            for (int i = 0; i < sizes.Length; i++)
            {
                w.Write((byte)sizes[i]);
                w.Write((byte)sizes[i]);
                w.Write((short)0);
                w.Write((short)1);
                w.Write((short)32);
                w.Write(data[i].Length);
                w.Write(offset);
                offset += data[i].Length;
            }

            foreach (byte[] b in data)
                w.Write(b);
        }
    }
}
