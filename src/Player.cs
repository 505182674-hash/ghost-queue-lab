using System;
using System.Drawing;
using System.Collections.Generic;
using System.Linq;

internal sealed class Player : Film
{
    public bool lab, playing, muted, follow, gate, done, started, labRun = true, resume, full;
    public double pos, rem;
    public int rate = 1, answer = -1;
    public Run exp = new Run(24, -1);
    public Action Audio = delegate
    {
    }, Fullscreen = delegate
    {
    };
    public List<KeyValuePair<RectangleF, string>> hits = new List<KeyValuePair<RectangleF, string>>();
    public Player(Bitmap map, string[] lines, double duration) : base(map, lines, duration)
    {
    }

    public static string Clock(double s)
    {
        int n = (int)(s + .001);
        return (n / 60) + ":" + (n % 60).ToString("00");
    }

    public void Tick(double dt)
    {
        if (lab)
        {
            if (labRun)
            {
                rem += Math.Min(.15, dt) * 60 * rate;
                while (rem >= 1)
                {
                    exp.Step();
                    rem--;
                }
            }

            return;
        }

        if (!playing)
            return;
        if (pos < at[4] && pos + dt >= at[4])
        {
            pos = at[4];
            playing = false;
            gate = true;
            Audio();
            return;
        }

        pos += dt;
        if (pos >= duration)
        {
            pos = duration;
            playing = false;
            done = true;
            answer = -1;
            Audio();
        }
    }

    public void Seek(double p)
    {
        started = true;
        gate = done = false;
        pos = Math.Max(0, Math.Min(duration - .01, p));
        Audio();
    }

    public void Count(float x)
    {
        int n = 12 + (int)Math.Round(Clamp((x - 707) / 500) * 20);
        if (exp.T.X.Length != n)
            Reset(n);
    }

    public void Reset(int n)
    {
        exp = new Run(n, -1);
        rem = 0;
        labRun = true;
    }

    public void Act(string id)
    {
        switch (id)
        {
            case "play":
                if (lab)
                {
                    labRun = !labRun;
                    break;
                }

                if (done)
                {
                    pos = 0;
                    done = false;
                    answer = -1;
                }

                started = true;
                gate = false;
                playing = !playing;
                Audio();
                break;
            case "sound":
                muted = !muted;
                Audio();
                break;
            case "view":
                follow = !follow;
                break;
            case "full":
                Fullscreen();
                break;
            case "lab":
                if (!lab)
                {
                    resume = playing;
                    playing = false;
                    lab = true;
                }
                else
                {
                    lab = false;
                    playing = resume;
                }

                Audio();
                break;
            case "brake":
                exp.T.Brake();
                labRun = true;
                break;
            case "reset":
                Reset(exp.T.X.Length);
                break;
            case "sparse":
                Reset(12);
                break;
            case "dense":
                Reset(24);
                break;
            case "speed":
                rate = rate == 4 ? 1 : rate * 2;
                break;
            case "a":
                answer = 0;
                break;
            case "b":
                answer = 1;
                break;
        }
    }

    void Hit(string id, float x, float y, float w, float h)
    {
        hits.Add(new KeyValuePair<RectangleF, string>(new RectangleF(x, y, w, h), id));
    }

    public string Which(float x, float y)
    {
        for (int i = hits.Count - 1; i >= 0; i--)
            if (hits[i].Key.Contains(x, y))
                return hits[i].Value;
        return "";
    }

    void Btn(string id, string s, float x, float y, float w, float h, Color bg, Color fg)
    {
        Button(s, x, y, w, h, bg, fg);
        Hit(id, x, y, w, h);
    }

    void Bar()
    {
        Box(0, 720, 1280, 80, Paper);
        Btn("play", lab ? (labRun ? "暂停" : "继续") : done ? "重播" : playing ? "暂停" : gate ? "刹车" : "播放", 22, 734, 100, 50, Ink, White);
        if (!lab)
        {
            Text(Clock(pos) + " / " + Clock(duration), 146, 758, 19, Ink, true, 0, true);
            Box(284, 755, 492, 7, Line, 4);
            float w = (float)(492 * pos / duration);
            Box(284, 755, w, 7, Teal, 4);
            foreach (int i in new[]
            {
                2,
                4,
                8,
                11,
                13
            }

            )
                Dot(284 + (float)(492 * at[i] / duration), 758, 3, Ink);
            Dot(284 + w, 758, 8, Teal);
            Hit("seek", 274, 733, 512, 52);
            Btn("sound", muted ? "开声音" : "静音", 799, 735, 97, 48, Line, Ink);
        }
        else
        {
            Btn("speed", rate + " 倍速", 142, 735, 126, 48, Line, Ink);
            Text("模拟时间   " + Clock(exp.T.Time), 304, 758, 20, Muted, true);
        }

        Btn("view", follow ? "俯视全景" : "跟车视角", 910, 735, 121, 48, Line, Ink);
        Btn("lab", lab ? "返回短片" : "动手实验", 1043, 735, 126, 48, Teal, White);
        Btn("full", full ? "还原" : "全屏", 1181, 735, 80, 48, Line, Ink);
    }

    void Lab()
    {
        Box(0, 0, 1280, 720, Paper);
        Ring(exp, follow, false, false);
        Header("自由实验", "一次刹车，能传多远？");
        Text("拖动滑杆会重置车流。试试 24 辆和 12 辆的区别。", 693, 206, 20, Muted);
        int n = exp.T.X.Length;
        Text("环路车辆", 694, 266, 22, Ink, true);
        Text(n + " 辆", 1223, 266, 26, Teal, true, 2);
        float w = 500 * (n - 12) / 20f;
        Box(707, 309, 500, 8, Line, 4);
        Box(707, 309, w, 8, Teal, 4);
        Dot(707 + w, 313, 13, Teal);
        Dot(707 + w, 313, 5, White);
        Hit("count", 687, 290, 540, 48);
        Btn("sparse", "稀疏   12 辆", 694, 353, 172, 46, Line, Ink);
        Btn("dense", "密集   24 辆", 877, 353, 172, 46, Line, Ink);
        Btn("reset", "重置车流", 1060, 353, 163, 46, Line, Ink);
        Btn("brake", "让黄标车刹车    /    1.6 秒", 694, 424, 529, 66, Rust, White);
        Text("黄标车时速   " + (exp.T.V[0] * 3.6).ToString("0.0") + " km/h", 694, 535, 20, Ink, true);
        Text("低速车   " + exp.T.V.Count(v => v * 3.6 < 10) + " 辆", 1223, 535, 20, Rust, true, 2);
        Legend(696, 594);
        Caption("先踩一次刹车，再观察约 30 秒。可以加速播放，看看红色车群往哪里移动。");
    }

    void Quiz()
    {
        Box(640, 0, 640, 640, Paper);
        Header("片尾小测", "车往前开，拥堵往哪走？");
        Text("刚才的环路中，车辆顺时针行驶。低速区呢？", 694, 214, 21, Muted);
        Btn("a", "A    顺时针，和车一起走", 694, 269, 526, 60, answer == 0 ? C("FFDCCF") : Line, Ink);
        Btn("b", "B    逆时针，向车流后方移动", 694, 346, 526, 60, answer == 1 ? C("BCE9D8") : Line, Ink);
        if (answer >= 0)
        {
            Text(answer == 1 ? "答对了！" : "再想想低速区两端的车。", 694, 461, 25, answer == 1 ? Teal : Rust, true);
            Text("前端有车驶离，后端有车加入，低速区就向后移动。", 694, 510, 20, Ink);
        }

        Btn("lab", "自己做一次实验", 694, 554, 259, 56, Teal, White);
        Btn("play", "重播短片", 969, 554, 251, 56, Ink, White);
        Caption("模型用于展示拥堵波的形成。实际路况还会受到车道、驾驶行为等因素影响。");
    }

    public void Draw(Graphics gr)
    {
        Begin(gr);
        hits.Clear();
        if (lab)
            Lab();
        else
        {
            Movie(gate ? at[4] - .001 : pos, follow);
            if (done)
                Quiz();
            else if (gate)
            {
                Box(655, 525, 612, 110, Paper);
                Btn("play", "点击刹车，观察后车", 694, 539, 530, 71, Rust, White);
                Caption("轮到你了。点击刹车或按空格，让黄标车短暂减速。");
            }
            else if (!started)
            {
                Box(680, 478, 559, 128, Paper);
                Btn("play", "播放短片    ·    " + Clock(duration), 694, 492, 301, 73, Ink, White);
                Btn("lab", "直接做实验", 1012, 492, 211, 73, Teal, White);
                Caption("带中文旁白的互动短片    /    按空格播放或暂停，拖动进度条回看");
            }
            else
                Hit("play", 0, 0, 1280, 720);
        }

        Bar();
    }
}
