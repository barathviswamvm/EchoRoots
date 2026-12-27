package app.walkwithamma;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import java.time.LocalDate;
import java.time.ZonedDateTime;

/** Started only while the user is in Steps. Never auto-start or resume after a process death. */
public final class PocketService extends Service implements SensorEventListener {
    private static final String CHANNEL = "pocket";
    private static final long MAX_WALK = 2 * 60 * 60 * 1000L;
    private static final int ID = 12;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final PocketCounter counter = new PocketCounter();
    private SensorManager sensors;
    private PowerManager.WakeLock wake;
    private long deadline, started;
    private LocalDate day;
    private int steps;
    // Main thread only. Unlike a persisted "running" flag these reset on process death.
    static boolean active, failed;

    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("walk", MODE_PRIVATE);
    }

    static int today(Context context) {
        SharedPreferences prefs = prefs(context);
        return LocalDate.now().toString().equals(prefs.getString("date", ""))
                ? prefs.getInt("steps", 0) : 0;
    }

    static Sensor sensor(Context context) {
        SensorManager manager = context.getSystemService(SensorManager.class);
        Sensor count = manager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        return count != null ? count : manager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
    }

    static boolean allowed(Context context) {
        NotificationManager notifications = context.getSystemService(NotificationManager.class);
        NotificationChannel channel = notifications.getNotificationChannel(CHANNEL);
        return context.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION)
                    == PackageManager.PERMISSION_GRANTED && notifications.areNotificationsEnabled()
                && (channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE);
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || "stop".equals(intent.getAction())) {
            finishWalk();
            return START_NOT_STICKY;
        }
        if (active) return START_NOT_STICKY;
        try {
            Sensor sensor = sensor(this);
            if (sensor == null || !allowed(this)) throw new IllegalStateException();
            NotificationManager manager = getSystemService(NotificationManager.class);
            manager.createNotificationChannel(new NotificationChannel(CHANNEL,
                    getString(R.string.pocket), NotificationManager.IMPORTANCE_LOW));
            PendingIntent open = PendingIntent.getActivity(this, 1,
                    new Intent(this, Steps.class), PendingIntent.FLAG_IMMUTABLE);
            PendingIntent stop = PendingIntent.getService(this, 2,
                    new Intent(this, PocketService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
            Notification notification = new Notification.Builder(this, CHANNEL)
                    .setSmallIcon(R.drawable.ic_foot)
                    .setContentTitle(getString(R.string.pocket))
                    .setContentText(getString(R.string.active))
                    .setContentIntent(open)
                    .setOngoing(true)
                    .setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
                    .setVisibility(Notification.VISIBILITY_PRIVATE)
                    .addAction(new Notification.Action.Builder(null, getString(R.string.stop), stop).build())
                    .build();
            startForeground(ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
            sensors = getSystemService(SensorManager.class);
            ZonedDateTime now = ZonedDateTime.now();
            day = now.toLocalDate();
            steps = today(this);
            long duration = Math.min(MAX_WALK, day.plusDays(1).atStartOfDay(now.getZone())
                    .toInstant().toEpochMilli() - now.toInstant().toEpochMilli());
            started = SystemClock.elapsedRealtime();
            deadline = started + duration;
            if (!sensor.isWakeUpSensor()) {
                // Non-wake-up sensors can go silent on screen lock. Bound the
                // CPU hold to this user-initiated walk, never illuminate the screen.
                wake = getSystemService(PowerManager.class)
                        .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "WalkWithAmma:Pocket");
                wake.acquire(duration);
            }
            if (!sensors.registerListener(this, sensor, 40000, 0))
                throw new IllegalStateException();
            main.postDelayed(this::finishWalk, duration);
            failed = false;
            active = true;
        } catch (RuntimeException e) {
            failed = true;
            finishWalk();
        }
        return START_NOT_STICKY;
    }

    @Override public void onSensorChanged(SensorEvent event) {
        if (!active) return;
        if (SystemClock.elapsedRealtime() >= deadline || !LocalDate.now().equals(day)) {
            finishWalk();
            return;
        }
        long ms = event.timestamp / 1000000L;
        if (ms < started) return;
        int delta = event.sensor.getType() == Sensor.TYPE_STEP_COUNTER
                ? counter.counter(ms, event.values[0])
                : counter.motion(ms, event.values[0], event.values[1], event.values[2]);
        if (delta <= 0 || delta > 100000 - steps) return;
        steps += delta;
        prefs(this).edit().putString("date", day.toString()).putInt("steps", steps).apply();
    }
    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    private void release() {
        active = false;
        main.removeCallbacksAndMessages(null);
        if (sensors != null) sensors.unregisterListener(this);
        if (wake != null && wake.isHeld()) wake.release();
    }

    private void finishWalk() {
        release();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override public void onDestroy() {
        release();
        super.onDestroy();
    }
}
