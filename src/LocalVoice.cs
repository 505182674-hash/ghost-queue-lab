using System;
using System.IO;
using System.Linq;
using System.Speech.AudioFormat;
using System.Speech.Synthesis;
using System.Threading;

// Each launch synthesizes a private, in-memory soundtrack. No speech recording
// is included in the release. Keeping a fixed timeline also makes seeking exact.
internal sealed class LocalVoice
{
    public const int BytesPerSecond = 44100;
    public volatile byte[] Track;
    public volatile bool Finished;
    public static int Offset(double seconds)
    {
        return 2 * (int)Math.Round(seconds * (BytesPerSecond / 2));
    }

    public void Start(string[] lines, double[] starts, double duration)
    {
        Thread worker = new Thread(delegate ()
        {
            try
            {
                Track = Build(lines, starts, duration);
            }
            catch (Exception)
            {
                Track = null;
            } // Caption-only playback remains available.
            finally
            {
                Finished = true;
            }
        });
        worker.IsBackground = true;
        worker.Name = "Local Mandarin narration";
        worker.SetApartmentState(ApartmentState.MTA);
        worker.Start();
    }

    internal static byte[] Build(string[] lines, double[] starts, double duration)
    {
        var pcm = new byte[Offset(duration)];
        var format = new SpeechAudioFormatInfo(22050, AudioBitsPerSample.Sixteen, AudioChannel.Mono);
        using (var speech = new SpeechSynthesizer())
        {
            var voice = speech.GetInstalledVoices().Where(v => v.Enabled && v.VoiceInfo.Culture.Name.Equals("zh-CN", StringComparison.OrdinalIgnoreCase)).OrderByDescending(v => v.VoiceInfo.Name.Contains("Huihui")).FirstOrDefault();
            if (voice == null)
                return null;
            speech.SelectVoice(voice.VoiceInfo.Name);
            for (int i = 0; i < lines.Length; i++)
            {
                int start = Offset(starts[i] + 0.25);
                int end = Offset((i + 1 < lines.Length ? starts[i + 1] : duration) - 0.10);
                // Different installed voices have different speaking rates.
                // Leave a silent margin at every boundary, including the brake prompt.
                bool fitted = false;
                for (int rate = 1; rate <= 10; rate++)
                {
                    using (var raw = new MemoryStream())
                    {
                        speech.Rate = rate;
                        speech.SetOutputToAudioStream(raw, format);
                        try
                        {
                            speech.Speak(lines[i]);
                        }
                        finally
                        {
                            speech.SetOutputToNull();
                        }

                        if (raw.Length == 0)
                            return null;
                        if (raw.Length > end - start)
                            continue;
                        Buffer.BlockCopy(raw.ToArray(), 0, pcm, start, (int)raw.Length);
                        fitted = true;
                        break;
                    }
                }

                if (!fitted)
                    return null;
            }
        }

        return pcm;
    }
}
