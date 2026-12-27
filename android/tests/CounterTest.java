package app.walkwithamma;

public class CounterTest {
    private static void check(int actual, int expected) {
        if (actual != expected) throw new AssertionError(actual + " != " + expected);
    }

    public static void main(String[] args) {
        PocketCounter counter = new PocketCounter();
        check(counter.counter(1000, 945), 0);
        check(counter.counter(2000, 951), 6);
        check(counter.counter(2000, 951), 0);
        check(counter.counter(1999, 960), 0);
        check(counter.counter(2500, Float.NaN), 0);
        check(counter.counter(3000, 953), 2);
        check(counter.counter(4000, 2), 0);
        check(counter.counter(5000, 3), 1);
        check(new PocketCounter().counter(6000, 1204), 0);

        PocketCounter motion = new PocketCounter();
        for (int ms = 0; ms <= 1000; ms += 50) {
            check(motion.motion(ms, 0, 0, 9.81f), 0);
        }
        for (int i = 1; i <= 12; i++) {
            int ms = 1000 + i * 600;
            check(motion.motion(ms, 0, 0, 12.5f), i < 3 ? 0 : i == 3 ? 3 : 1);
            for (int resting = 50; resting < 600; resting += 50) {
                check(motion.motion(ms + resting, 0, 0, 9.81f), 0);
            }
        }
        check(motion.motion(11000, 0, 0, 9.81f), 0);
        check(motion.motion(11600, 0, 0, 12.5f), 0);
        check(motion.motion(11600, 0, 0, 12.5f), 0);
        check(motion.motion(11650, 0, 0, 9.81f), 0);
        check(motion.motion(11700, 0, 0, 12.5f), 0);
        check(motion.motion(11900, Float.NaN, 0, 0), 0);
        System.out.println("Counter checks passed");
    }
}
