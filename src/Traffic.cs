using System;

// Illustrative optimal-velocity car following with a relative-speed term.
// All vehicles have the same parameters. Disturbances propagate through
// local interactions only. These parameters are not fitted to road data.
internal sealed class Traffic
{
    public readonly double Length = 288.0;
    public readonly double[] X, V, A;
    public readonly double InitialSpeed;
    public double Time { get; private set; }

    private readonly double[] next;
    private bool disturbed;
    private double brakeUntil;
    private const double Standstill = 6.0; // centre-to-centre, 4.5 m car
    private static readonly double Baseline = Math.Tanh((Standstill - 11.4) / 5.4);
    private static double Target(double spacing)
    {
        // Smoothly rise from standstill to the 15 m/s free-flow speed.
        return Math.Max(0, 15 * (Math.Tanh((spacing - 11.4) / 5.4) - Baseline) / (1 - Baseline));
    }

    public Traffic(int count)
    {
        if (count < 12 || count > 32)
            throw new ArgumentOutOfRangeException("count");
        X = new double[count];
        V = new double[count];
        A = new double[count];
        next = new double[count];
        InitialSpeed = Target(Length / count);
        for (int i = 0; i < count; i++)
        {
            X[i] = Length * i / count;
            V[i] = InitialSpeed;
        }
    }

    public void Brake()
    {
        disturbed = true;
        brakeUntil = Time + 1.6;
    }

    public void Step(double dt)
    {
        if (!(dt > 0) || double.IsInfinity(dt))
            return;
        int steps = (int)Math.Ceiling(dt * 60);
        for (int k = 0; k < steps; k++)
            Advance(dt / steps);
    }

    private void Advance(double dt)
    {
        int n = X.Length;
        if (!disturbed)
        {
            // Evaluate the exact uniform solution to avoid introducing
            // a tiny numerical disturbance before the viewer brakes.
            Time += dt;
            double offset = (InitialSpeed * Time) % Length;
            for (int i = 0; i < n; i++)
                X[i] = (Length * i / n + offset) % Length;
            return;
        }

        for (int i = 0; i < n; i++)
        {
            int j = (i + 1) % n;
            double spacing = X[j] - X[i];
            if (spacing < 0)
                spacing += Length;
            // Relax toward the spacing-dependent speed, responding also
            // to whether the gap is opening or closing.
            double a = .70 * (Target(spacing) - V[i]) + .18 * (V[j] - V[i]);
            a = Math.Max(-4, Math.Min(2.5, a));
            if (i == 0 && Time < brakeUntil - 1e-9)
                a = Math.Min(a, -2.2);
            // Reserve stopping distance assuming 4 m/s^2 braking. A hard
            // clearance bound also protects repeated manual interventions.
            double safe = Math.Sqrt(V[j] * V[j] + 8 * Math.Max(0, spacing - 5.9));
            safe = Math.Min(safe, (spacing - 5.6) / dt);
            next[i] = Math.Max(0, Math.Min(safe, V[i] + a * dt));
        }

        // Synchronous update: all drivers observe the same instant.
        for (int i = 0; i < n; i++)
        {
            A[i] = (next[i] - V[i]) / dt;
            V[i] = next[i];
            X[i] = (X[i] + V[i] * dt) % Length;
        }

        Time += dt;
    }
}
