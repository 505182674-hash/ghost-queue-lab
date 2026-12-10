using System;
using System.Drawing;
using System.Drawing.Drawing2D;

internal static class MapArt
{
    static Color C(int rgb)
    {
        return Color.FromArgb(unchecked((int)0xff000000) | rgb);
    }

    static void Box(Graphics g, int color, float x, float y, float w, float h)
    {
        using (var b = new SolidBrush(C(color)))
            g.FillRectangle(b, x, y, w, h);
    }

    static void Oval(Graphics g, int color, float x, float y, float w, float h)
    {
        using (var b = new SolidBrush(C(color)))
            g.FillEllipse(b, x - w, y - h, 2 * w, 2 * h);
    }

    static void Disk(Graphics g, int color, float x, float y, float r)
    {
        Oval(g, color, x, y, r, r);
    }

    static void Line(Graphics g, int color, float width, float x, float y, float u, float v)
    {
        using (var p = new Pen(C(color), width))
            g.DrawLine(p, x, y, u, v);
    }

    static void Ring(Graphics g, int color, float width, float x, float y, float r)
    {
        using (var p = new Pen(C(color), width))
            g.DrawEllipse(p, x - r, y - r, r * 2, r * 2);
    }

    static void Round(Graphics g, int color, float x, float y, float w, float h, float r)
    {
        using (var path = new GraphicsPath())
        using (var b = new SolidBrush(C(color)))
        {
            path.AddArc(x, y, 2 * r, 2 * r, 180, 90);
            path.AddArc(x + w - 2 * r, y, 2 * r, 2 * r, 270, 90);
            path.AddArc(x + w - 2 * r, y + h - 2 * r, 2 * r, 2 * r, 0, 90);
            path.AddArc(x, y + h - 2 * r, 2 * r, 2 * r, 90, 90);
            path.CloseFigure();
            g.FillPath(b, path);
        }
    }

    static void Shadow(Graphics g, float x, float y, float w, float h)
    {
        using (var b = new SolidBrush(Color.FromArgb(33, 30, 75, 75)))
            g.FillEllipse(b, x, y, w, h);
    }

    static void Tree(Graphics g, float x, float y, float r, int kind)
    {
        int[] dark =
        {
            0x538a73,
            0x77a87b,
            0x639780,
            0x86a869,
            0xb6985b
        };
        int[] mid =
        {
            0x6baf8c,
            0xa1c987,
            0x83ba9a,
            0xb6cf79,
            0xe3bd69
        };
        int[] light =
        {
            0x90c7a4,
            0xc1df9f,
            0xa6d6ac,
            0xd5e398,
            0xf2d892
        };
        Shadow(g, x - r * .55f, y - r * .43f, r * 1.98f, r * 1.86f);
        Disk(g, dark[kind], x, y, r);
        Disk(g, mid[kind], x - r * .11f, y - r * .14f, r * .87f);
        Disk(g, mid[kind], x + r * .46f, y - r * .15f, r * .43f);
        Disk(g, mid[kind], x - r * .35f, y + r * .43f, r * .38f);
        Disk(g, light[kind], x - r * .37f, y - r * .38f, r * .29f);
        Disk(g, light[kind], x + r * .01f, y - r * .58f, r * .16f);
    }

    static void Roof(Graphics g, float x, float y, float w, float h, int color, bool panels)
    {
        Round(g, 0xb8c6af, x + 7, y + 9, w, h, 3);
        Round(g, 0xb4a692, x, y + 4, w, h, 2);
        Round(g, 0xfff8df, x, y, w, h, 2);
        Box(g, color, x + 3, y + 3, w - 6, h - 6);
        Box(g, 0xffe7c9, x + 3, y + 3, w - 6, 1.3f);
        for (int j = 0; j < (w - 7) / 11; j++)
            Box(g, 0x849398, x + 5 + j * 11, y + h, 6, 2);
        if (panels)
        {
            for (int i = 0; i < (w - 13) / 13; i++)
                for (int j = 0; j < (h - 12) / 10; j++)
                {
                    Box(g, 0x798e95, x + 7 + i * 13, y + 9 + j * 10, 12, 8);
                    Box(g, 0x91acb2, x + 7 + i * 13, y + 8 + j * 10, 12, 7);
                    Line(g, 0xc1d5ce, .7f, x + 12 + i * 13, y + 8 + j * 10, x + 12 + i * 13, y + 15 + j * 10);
                }
        }
        else
        {
            Box(g, 0xcfad91, x + 7, y + 7, w - 14, 2);
            for (int i = 0; i < (w - 10) / 16; i++)
            {
                float u = x + 8 + i * 16;
                Box(g, 0xb7a28e, u + 1, y + h - 14, 10, 9);
                Box(g, 0xf8ebcd, u, y + h - 16, 10, 9);
                Disk(g, 0xb5b6a6, u + 5, y + h - 11.5f, 3);
                Disk(g, 0xe1dbbf, u + 5, y + h - 11.5f, 1);
            }
        }
    }

    static void Bench(Graphics g, float x, float y, float angle)
    {
        var save = g.Save();
        g.TranslateTransform(x, y);
        g.RotateTransform(angle);
        Box(g, 0x8f926d, -4, -2, 1.5f, 5);
        Box(g, 0x8f926d, 3, -2, 1.5f, 5);
        Box(g, 0xc48d61, -6, -2, 12, 4);
        Box(g, 0xf0be81, -6, -2, 12, 1.3f);
        g.Restore(save);
    }

    static void Court(Graphics g, float x, float y)
    {
        var save = g.Save();
        g.TranslateTransform(x, y);
        Round(g, 0xacc9a6, -5, -5, 89, 140, 6);
        Round(g, 0xebecce, -3, -3, 85, 136, 4);
        Box(g, 0x71b6a2, 0, 0, 79, 130);
        Box(g, 0xe6a47c, 6, 6, 67, 118);
        using (var p = new Pen(C(0xffefd6), 1.1f))
        {
            g.DrawRectangle(p, 6, 6, 67, 118);
            g.DrawLine(p, 6, 65, 73, 65);
            g.DrawEllipse(p, 29, 54.5f, 21, 21);
            for (int i = 0; i < 2; i++)
            {
                var side = g.Save();
                if (i == 1)
                {
                    g.TranslateTransform(79, 130);
                    g.RotateTransform(180);
                }

                Box(g, 0x79b6a9, 29, 7, 21, 22);
                g.DrawRectangle(p, 29, 6, 21, 23);
                g.DrawEllipse(p, 32, 21.5f, 15, 15);
                g.DrawArc(p, 10, 0, 59, 59, 0, 180);
                g.DrawLine(p, 10, 6, 10, 30);
                g.DrawLine(p, 69, 6, 69, 30);
                Line(g, 0x768989, 2, 39.5f, 3, 39.5f, 12);
                Line(g, 0xfff9e0, 2, 34, 12, 45, 12);
                Ring(g, 0xad6850, 1, 39.5f, 15, 2.6f);
                g.Restore(side);
            }
        }

        g.Restore(save);
    }

    static void City(Graphics g)
    {
        Box(g, 0xd3e6c8, 0, 0, 640, 640);
        var rand = new Random(593);
        for (int i = 0; i < 1200; i++)
        {
            int x = rand.Next(640), y = rand.Next(640);
            Line(g, 0xbdd6ae, 1.4f, x, y, x + 2, y - 1);
        }

        // The square blocks terminate at the perimeter promenade.
        for (int i = 0; i < 2; i++)
        {
            var save = g.Save();
            if (i == 1)
            {
                g.TranslateTransform(640, 640);
                g.RotateTransform(180);
            }

            Round(g, 0xf5edd8, -18, -24, 189, 123, 12);
            Round(g, 0xf5edd8, -21, 110, 100, 84, 10);
            Round(g, 0xf5edd8, 188, -55, 138, 85, 10);
            Roof(g, -14, -13, 87, 49, 0xd7c6ac, true);
            Roof(g, -11, 49, 84, 34, 0xe9b18d, false);
            Roof(g, 92, -8, 57, 91, 0xe3be98, false);
            Box(g, 0xf5d2a6, 99, 13, 43, 41);
            Box(g, 0xcc997d, 103, 17, 38, 2);
            Box(g, 0xe29e77, 103, 19, 38, 32);
            for (int j = 0; j < 6; j++)
                Line(g, 0xf0b791, 1, 106 + j * 6, 20, 106 + j * 6, 49);
            Roof(g, -12, 126, 66, 50, 0xc3d0bf, true);
            Roof(g, 206, -16, 93, 33, 0xe5c199, false);
            for (int j = 0; j < 6; j++)
                Tree(g, 12 + j * 27, 102, 7 + j % 3, j % 4);
            for (int j = 0; j < 4; j++)
                Tree(g, 163, 6 + j * 22, 6 + j % 2, j % 3);
            for (int j = 0; j < 7; j++)
                Tree(g, 80, 120 + j * 22, 8 + j % 2, j % 3);
            g.Restore(save);
        }

        // A waterside park with a landing stage, ripples and tiny moored boats.
        Oval(g, 0xf7efd5, 647, -22, 178, 206);
        Oval(g, 0x8fc8bf, 647, -22, 170, 198);
        Oval(g, 0xafdcd5, 647, -22, 165, 193);
        for (int i = 0; i < 60; i++)
        {
            int x = rand.Next(490, 641), y = rand.Next(169);
            if (Math.Pow((x - 647) / 155.0, 2) + Math.Pow((y + 22) / 183.0, 2) < 1)
                Line(g, i % 2 == 0 ? 0xd8eee0 : 0x96cec7, 1.6f, x, y, x + rand.Next(4, 16), y);
        }

        Box(g, 0x93b5a3, 583, 79, 14, 85);
        Box(g, 0xe5bc86, 581, 77, 14, 85);
        for (int i = 0; i < 17; i++)
            Line(g, 0xc79e73, .9f, 581, 80 + i * 5, 595, 80 + i * 5);
        for (int i = 0; i < 3; i++)
        {
            float x = i % 2 == 0 ? 568 : 609, y = 89 + 15 * i;
            Shadow(g, x - 4, y - 10, 12, 28);
            Oval(g, 0xfff5df, x, y, 6, 14);
            Oval(g, i == 1 ? 0xf3bf62 : 0xe98768, x, y, 4, 10);
            Box(g, 0xf9ebcc, x - 4, y - 2, 8, 3);
        }

        Court(g, 19, 485);
        Bench(g, 111, 562, 90);
        Bench(g, 111, 591, 90);
        for (int i = 0; i < 280; i++)
        {
            float x = rand.Next(640), y = rand.Next(640);
            if ((x < 181 && y < 112) || (x < 95 && y < 203) || (x < 122 && y > 466) || (x > 459 && y > 528) || (x > 545 && y > 437) || (x > 190 && x < 320 && y < 37) || (x > 320 && x < 445 && y > 603) || Math.Pow((x - 647) / 189, 2) + Math.Pow((y + 22) / 217, 2) < 1)
                continue;
            if (Math.Pow(x - 320, 2) + Math.Pow(y - 320, 2) > 277 * 277)
                Tree(g, x, y, rand.Next(5, 15), rand.Next(10) == 0 ? 4 : rand.Next(4));
        }

        Ring(g, 0xc1d9b4, 25, 320, 320, 265);
        Ring(g, 0xf6efda, 10, 320, 320, 268);
        for (int i = 0; i < 12; i++)
        {
            var save = g.Save();
            g.TranslateTransform(320, 320);
            g.RotateTransform(30 * i + 10);
            Bench(g, 0, -276, 0);
            for (int j = 0; j < 3; j++)
                Tree(g, 17 + j * 15, -278, 5 + rand.Next(4), rand.Next(4));
            g.Restore(save);
        }
    }

    static void Park(Graphics g)
    {
        Disk(g, 0xe3efde, 320, 320, 203);
        Ring(g, 0xd2e6c8, 43, 320, 320, 178);
        Ring(g, 0xf5efd9, 8, 320, 320, 176);
        var rand = new Random(142);
        for (int i = 0; i < 12; i++)
        {
            var save = g.Save();
            g.TranslateTransform(320, 320);
            g.RotateTransform(i * 30 + 5);
            if (i % 2 == 0)
            {
                Box(g, 0xf5efd9, -3, -201, 6, 26);
                Bench(g, 13, -183, 0);
            }
            else
                Bench(g, -9, -169, 0);
            for (int j = 0; j < 10; j++)
            {
                float x = rand.Next(11, 68), y = -190 + x * x / 386 + rand.Next(-3, 4);
                Tree(g, x, y, rand.Next(4, 9), rand.Next(16) == 0 ? 4 : rand.Next(4));
            }

            int count = i % 3 == 0 ? 6 : 3;
            for (int j = 0; j < count; j++)
            {
                float x = 16 + j * 8, y = -160 + x * x / 320 + rand.Next(-2, 3);
                Tree(g, x, y, rand.Next(4, 9), rand.Next(4));
            }

            for (int j = 0; j < 10; j++)
            {
                float x = rand.Next(34, 76), y = -166 + x * x / 332 + rand.Next(-1, 4);
                Disk(g, j % 2 == 0 ? 0xfffaf0 : 0xecc16a, x, y, 1.1f);
            }

            g.Restore(save);
        }

        Disk(g, 0xe3efde, 320, 320, 146);
    }

    public static void Draw(Graphics g)
    {
        var save = g.Save();
        try
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.SetClip(new RectangleF(0, 0, 640, 640), CombineMode.Intersect);
            City(g);
            Park(g);
            Ring(g, 0x9cafa2, 62, 320, 320, 230);
            Ring(g, 0xfff5dd, 60, 320, 320, 230);
            Ring(g, 0x33434b, 54, 320, 320, 230);
            Ring(g, 0x3c4c54, 46, 320, 320, 230);
            Ring(g, 0xc5ccc1, 1.5f, 320, 320, 207);
            Ring(g, 0xc5ccc1, 1.5f, 320, 320, 253);
        }
        finally
        {
            g.Restore(save);
        }
    }
}
