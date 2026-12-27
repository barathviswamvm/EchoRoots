package app.walkwithamma;

/** One instance per uninterrupted sensor subscription. No Android dependencies. */
final class PocketCounter {
    private long last = -1, lastPeak;
    private int baseline = -1, run;
    private boolean ready = true;
    private double gravity, period;

    // A step counter reports a device-wide total since boot. Take only measured
    // changes while subscribed, never the first sample or a pre-resume interval.
    int counter(long ms, float reading) {
        if (ms <= last || !Float.isFinite(reading) || reading < 0 || reading >= Integer.MAX_VALUE) return 0;
        last = ms;
        int current = (int) reading;
        int change = baseline < 0 ? 0 : Math.max(0, current - baseline);
        baseline = current;
        return change;
    }

    // Match lib/walk.mjs: estimate from magnitude only if the step counter
    // is unavailable. A repeatable walking cadence must precede any increase.
    int motion(long ms, float x, float y, float z) {
        double g = Math.hypot(Math.hypot(x, y), z);
        if (!Double.isFinite(g) || ms <= last) return 0;
        long dt = ms - last;
        boolean first = last == -1;
        last = ms;
        if (first || dt > 1400) {
            gravity = g;
            run = 0;
            period = 0;
            ready = true;
            return 0;
        }
        double force = g - gravity;
        gravity += force * (1 - Math.exp(-dt / 480.0));
        if (force < .18) ready = true;
        if (!ready || force < 1.05 || force > 11) return 0;
        ready = false;
        long delay = ms - lastPeak;
        lastPeak = ms;
        if (run > 0 && delay < 300) {
            run = 0;
            period = 0;
            return 0;
        }
        if (run == 0 || delay > 1150 || (period > 0 && Math.abs(delay-period) > period * .42)) {
            run = 1;
            period = 0;
            return 0;
        }
        period = delay;
        run++;
        return run == 3 ? 3 : run > 3 ? 1 : 0;
    }
}
