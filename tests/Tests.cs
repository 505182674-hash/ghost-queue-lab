using System;
using System.Drawing;
using System.IO;
using System.Linq;

public class Tests
{
    static void Expect(bool condition, string message)
    {
        if (!condition)
            throw new Exception(message);
    }

    static void TrafficChecks()
    {
        foreach (int count in Enumerable.Range(12, 21))
        {
            Traffic road = new Traffic(count);
            road.Step(20);
            Expect(road.V.All(v => v == road.InitialSpeed), "Uniform flow drifted.");
            road.Brake();
            for (int k = 0; k < 1800; k++)
                road.Step(1.0 / 60);
            if (count == 12)
                Expect(road.V.Min() * 3.6 > 50, "Sparse perturbation did not decay.");
            if (count == 24)
                Expect(road.V.Count(v => v * 3.6 < 10) >= 5, "Dense queue missing.");
            for (int k = 0; k < 7200; k++)
            {
                if (k % 191 == 0)
                    road.Brake();
                road.Step(1.0 / 60);
                for (int i = 0; i < count; i++)
                {
                    double gap = (road.X[(i + 1) % count] - road.X[i] + road.Length) % road.Length;
                    Expect(gap > 5.59 && road.V[i] >= 0 && road.X[i] >= 0 && road.X[i] < road.Length, "Overlapping cars, invalid position or reverse motion.");
                }
            }
        }
    }

    public static void Main()
    {
        TrafficChecks();
        using (Bitmap map = Film.MakeMap(640))
        using (Bitmap frame = new Bitmap(1280, 800))
        using (Graphics g = Graphics.FromImage(frame))
        {
            var player = new Player(map, File.ReadAllLines("src/cues.txt"), 123);
            player.full = false;
            Expect(player.at.Length == 15 && player.at.SequenceEqual(player.at.OrderBy(x => x)), "Invalid timeline.");
            player.Draw(g);
            player.Act("play");
            player.Tick(33);
            Expect(player.gate && !player.playing, "Missing brake prompt.");
            player.Act("play");
            player.Tick(30);
            player.Draw(g);
            Expect(player.run.T.V.Min() * 3.6 < 10, "No slow vehicles.");
            player.Act("lab");
            player.Act("sparse");
            player.Act("brake");
            player.Act("view");
            for (int k = 0; k < 300; k++)
                player.Tick(.1);
            player.Draw(g);
            Expect(player.exp.T.V.Min() * 3.6 > 50, "Sparse experiment did not recover.");
            player.Act("lab");
            player.Tick(80);
            Expect(player.done, "No quiz.");
            player.Act("b");
            player.Draw(g);
            Expect(player.answer == 1, "Quiz selection failed.");
            player.Act("play");
            Expect(player.pos == 0 && player.playing, "Replay failed.");
            player.Seek(5);
            player.Tick(.5);
            Expect(player.pos == 5.5, "Seek failed.");
        }

        Console.WriteLine("Passed traffic, rendering, playback, experiment and quiz checks.");
    }
}
