package app.walkwithamma;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.LocaleManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Sensor;
import android.health.connect.*;
import android.health.connect.datatypes.StepsRecord;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.LocaleList;
import android.os.Looper;
import android.os.OutcomeReceiver;
import android.provider.Settings;
import android.view.View;
import android.widget.*;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.*;

import static android.view.View.GONE;
import static android.view.View.VISIBLE;

public class Steps extends Activity {
    private static final int GREEN = 0xff104a40, PAPER = 0xfffff9ee, PEACH = 0xffffbb83;
    private static final int MOTION = 1, HEALTH = 2, SAVE = 3;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Button start, settings, health;
    private LinearLayout transfer;
    private TextView count, status;
    private LocalDate readDay, exportDay;
    private int healthSteps, exportSteps;
    private boolean available, reading;

    private int dp(int size) { return Math.round(size * getResources().getDisplayMetrics().density); }
    private GradientDrawable surface(int color, int radius) {
        GradientDrawable shape = new GradientDrawable();
        shape.setCornerRadius(dp(radius));
        shape.setColor(color);
        return shape;
    }
    private LinearLayout block(LinearLayout parent, int color) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(20), dp(16), dp(20), dp(16));
        box.setBackground(surface(color, 24));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.setMargins(0, dp(12), 0, 0);
        parent.addView(box, params);
        return box;
    }
    private TextView line(LinearLayout parent, int label, int size, int color) {
        TextView t = new TextView(this);
        if (label != 0) t.setText(label);
        t.setTextSize(size);
        t.setTextColor(color);
        if (size >= 22) t.setTypeface(Typeface.SERIF, Typeface.BOLD);
        t.setPadding(0, dp(3), 0, dp(3));
        parent.addView(t);
        return t;
    }
    private Button button(LinearLayout parent, int label, int bg, int fg, View.OnClickListener action) {
        Button button = new Button(this);
        button.setAllCaps(false);
        button.setText(label);
        button.setTextSize(16);
        button.setMinHeight(dp(50));
        button.setBackground(surface(bg, 18));
        button.setTextColor(fg);
        button.setPadding(dp(14), dp(10), dp(14), dp(10));
        button.setOnClickListener(action);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.setMargins(0, dp(8), 0, dp(6));
        parent.addView(button, params);
        return button;
    }
    private void languages() {
        String[] codes = {"en","hi","ta","te","kn","ml","bn","mr","gu","pa","or"};
        String[] names = {"English","हिन्दी","தமிழ்","తెలుగు","ಕನ್ನಡ","മലയാളം",
                "বাংলা","मराठी","ગુજરાતી","ਪੰਜਾਬੀ","ଓଡ଼ିଆ"};
        new AlertDialog.Builder(this).setTitle(R.string.language).setItems(names, (dialog, i) ->
                getSystemService(LocaleManager.class).setApplicationLocales(
                        LocaleList.forLanguageTags(codes[i]))).show();
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(GREEN);
        getWindow().setNavigationBarColor(GREEN);
        ScrollView canvas = new ScrollView(this);
        canvas.setBackgroundColor(PAPER);
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(18), dp(16), dp(18), dp(24));
        canvas.addView(body);
        setContentView(canvas);
        LinearLayout header = new LinearLayout(this);
        header.setGravity(android.view.Gravity.CENTER_VERTICAL);
        body.addView(header);
        TextView name = line(header, R.string.app_name, 22, GREEN);
        name.setLayoutParams(new LinearLayout.LayoutParams(0, -2, 1));
        Button language = button(header, R.string.language, 0xffe6efe5, GREEN, v -> languages());
        language.setLayoutParams(new LinearLayout.LayoutParams(-2, -2));
        if ("android.intent.action.VIEW_PERMISSION_USAGE".equals(getIntent().getAction())) {
            line(body, R.string.health_hint, 17, GREEN);
            line(body, R.string.limit, 17, GREEN);
            line(body, R.string.privacy, 17, GREEN);
            line(body, R.string.file_hint, 17, GREEN);
            return;
        }
        LinearLayout hero = block(body, GREEN);
        TextView title = line(hero, R.string.pocket, 24, PAPER);
        title.setCompoundDrawablesWithIntrinsicBounds(R.drawable.ic_foot, 0, 0, 0);
        title.setCompoundDrawablePadding(dp(8));
        count = line(hero, 0, 54, PEACH);
        line(hero, R.string.today, 16, PAPER);
        status = line(hero, 0, 16, PAPER);
        start = button(hero, R.string.start, PEACH, GREEN, v -> toggle());
        settings = button(hero, R.string.settings, PAPER, GREEN, v ->
            open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:"+getPackageName()))));
        Sensor sensor = PocketService.sensor(this);
        available = sensor != null;
        if (available) line(hero, sensor.getType() == Sensor.TYPE_STEP_COUNTER
                ? R.string.counter : R.string.fallback, 14, 0xffc1e7d6);
        transfer = block(body, 0xffffe9ce);
        button(transfer, R.string.review, GREEN, PAPER, v -> review());
        line(transfer, R.string.privacy, 15, GREEN);
        button(transfer, R.string.save, PAPER, GREEN, v -> save());
        line(transfer, R.string.file_hint, 15, GREEN);
        button(transfer, R.string.clear, PAPER, GREEN, v -> new AlertDialog.Builder(this)
                .setMessage(R.string.delete).setNegativeButton(R.string.cancel, null)
                .setPositiveButton(R.string.clear, (d,i) -> {
                    PocketService.prefs(this).edit().clear().apply();
                    healthSteps = 0;
                    render();
                }).show());
        line(body, R.string.limit, 15, GREEN);
        LinearLayout sync = block(body, 0xffe6efe5);
        health = button(sync, R.string.health, GREEN, PAPER, v -> {
            if (checkSelfPermission(HealthPermissions.READ_STEPS) == PackageManager.PERMISSION_GRANTED)
                loadHealth();
            else requestPermissions(new String[]{HealthPermissions.READ_STEPS}, HEALTH);
        });
        line(sync, R.string.health_hint, 15, GREEN);
        if (saved != null && saved.containsKey("exportDay")) {
            exportDay = LocalDate.parse(saved.getString("exportDay"));
            exportSteps = saved.getInt("exportSteps");
        }
    }
    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        if (exportDay != null) {
            state.putString("exportDay", exportDay.toString());
            state.putInt("exportSteps", exportSteps);
        }
    }

    private int total() {
        // Preview only. Never add overlapping Health Connect and pocket counts.
        int local = PocketService.today(this);
        return LocalDate.now().equals(readDay) ? Math.max(healthSteps, local) : local;
    }

    private void render() {
        int n = total();
        boolean walking = PocketService.active, failure = PocketService.failed;
        if (walking && !PocketService.allowed(this)) {
            PocketService.failed = true;
            stopService(new Intent(this, PocketService.class));
        }
        count.setText(NumberFormat.getIntegerInstance().format(n));
        status.setText(!available ? R.string.unavailable : failure ? R.string.failure :
                walking ? R.string.active : R.string.ready);
        start.setVisibility(available ? VISIBLE : GONE);
        start.setEnabled(!reading);
        start.setText(walking ? R.string.stop : n > 0 ? R.string.resume : R.string.start);
        settings.setVisibility(failure ? VISIBLE : GONE);
        health.setEnabled(!walking && !reading);
        health.setAlpha(health.isEnabled() ? 1f : .5f);
        transfer.setVisibility(n > 0 && !walking && !reading ? VISIBLE : GONE);
    }
    private void tick() { render(); main.postDelayed(this::tick, 600); }
    @Override protected void onResume() {
        super.onResume();
        if (count != null) tick();
    }
    @Override protected void onPause() {
        main.removeCallbacksAndMessages(null);
        super.onPause();
    }
    private void toggle() {
        if (PocketService.active) {
            stopService(new Intent(this, PocketService.class));
        } else if (PocketService.allowed(this)) {
            begin();
        } else {
            requestPermissions(new String[]{Manifest.permission.ACTIVITY_RECOGNITION,
                    Manifest.permission.POST_NOTIFICATIONS}, MOTION);
        }
    }
    private void begin() {
        try {
            if (!PocketService.allowed(this)) throw new SecurityException();
            PocketService.failed = false;
            healthSteps = 0;
            startForegroundService(new Intent(this, PocketService.class));
        } catch (RuntimeException e) { PocketService.failed = true; }
        render();
    }
    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] grants) {
        if (request == MOTION) {
            if (grants.length > 0) begin();
        } else if (request == HEALTH) {
            if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED) loadHealth();
            else tell(R.string.health_error);
        }
    }

    private void tell(int message) { Toast.makeText(this, message, Toast.LENGTH_LONG).show(); }
    private void loadHealth() {
        reading = true;
        render();
        LocalDate date = LocalDate.now();
        try {
            TimeInstantRangeFilter range = new TimeInstantRangeFilter.Builder()
                    .setStartTime(date.atStartOfDay(ZoneId.systemDefault()).toInstant())
                    .setEndTime(Instant.now()).build();
            AggregateRecordsRequest<Long> req = new AggregateRecordsRequest.Builder<Long>(range)
                    .addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build();
            getSystemService(HealthConnectManager.class).aggregate(req, getMainExecutor(),
                    new OutcomeReceiver<AggregateRecordsResponse<Long>, HealthConnectException>() {
                        public void onResult(AggregateRecordsResponse<Long> result) {
                            Long n = result.get(StepsRecord.STEPS_COUNT_TOTAL);
                            reading = false;
                            readDay = date;
                            healthSteps = n == null || n < 1 || n > 100000 ? 0 : n.intValue();
                            if (healthSteps == 0) tell(R.string.health_error);
                            render();
                        }
                        public void onError(HealthConnectException error) { healthFailure(); }
                    });
        } catch (RuntimeException e) { healthFailure(); }
    }
    private void healthFailure() { reading = false; tell(R.string.health_error); render(); }

    private void open(Intent intent) {
        try { startActivity(intent); }
        catch (RuntimeException e) { tell(R.string.retry); }
    }

    private void review() {
        int n = total();
        LocalDate date = LocalDate.now();
        if (n < 1 || PocketService.active) return;
        new AlertDialog.Builder(this).setTitle(R.string.review).setMessage(getString(R.string.privacy)
                + "\n\n" + date + "   ·   " + NumberFormat.getIntegerInstance().format(n))
                .setNegativeButton(R.string.cancel, null)
                .setPositiveButton(R.string.review, (d,i) -> {
                    if (!LocalDate.now().equals(date) || total() != n) { tell(R.string.retry); return; }
                    // Only the local date and count, in a fragment. Never put them in
                    // the path, logs, analytics or query string.
                    Uri link = Uri.parse("https://walk-with-amma.vercel.app/#pocket=" + date + "." + n);
                    open(new Intent(Intent.ACTION_VIEW, link).addCategory(Intent.CATEGORY_BROWSABLE));
                }).show();
    }

    private void save() {
        exportDay = LocalDate.now();
        exportSteps = total();
        if (exportSteps < 1 || PocketService.active) return;
        try {
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                    .putExtra(Intent.EXTRA_TITLE,"walk-"+exportDay+".json"), SAVE);
        } catch (RuntimeException e) { tell(R.string.retry); }
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code != SAVE || result != RESULT_OK || data == null || data.getData() == null) return;
        if (!LocalDate.now().equals(exportDay) || exportSteps < 1 || exportSteps > 100000) {
            tell(R.string.retry);
            return;
        }
        String json = "{\"format\":\"amma-steps-1\",\"date\":\""+exportDay+"\",\"steps\":"+exportSteps+"}";
        try (OutputStream stream = getContentResolver().openOutputStream(data.getData(),"wt")) {
            stream.write(json.getBytes(StandardCharsets.UTF_8));
            tell(R.string.saved);
        } catch (Exception e) { tell(R.string.retry); }
    }
}
