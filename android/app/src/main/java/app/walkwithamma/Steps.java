package app.walkwithamma;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.health.connect.*;
import android.health.connect.datatypes.StepsRecord;
import android.os.Bundle;
import android.os.OutcomeReceiver;
import android.widget.*;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.*;

public class Steps extends Activity {
    private TextView total;
    private Button export;
    private LocalDate today;
    private long count;

    private TextView line(LinearLayout view, String text, int size) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(size);
        t.setTextColor(0xff123f37);
        t.setPadding(0,32,0,32);
        view.addView(t);
        return t;
    }
    private Button action(LinearLayout view, String text) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(18);
        b.setTextColor(0xffffffff);
        b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xff125047));
        view.addView(b);
        return b;
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        ScrollView canvas = new ScrollView(this);
        canvas.setBackgroundColor(0xfffbf6e9);
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(68,80,68,80);
        canvas.addView(body);
        setContentView(canvas);
        line(body,"Walk with Amma",32);
        line(body,"Steps from Health Connect",22);
        line(body,"This companion reads only today’s step total when you ask. It has no internet access. Your fitness app or wearable must already record steps in Health Connect.",17);
        line(body,"Export saves the date and count in a readable file. Choose a private folder. To use it, open Insights in the walking app and select that file. Paired walks share your updated totals. Delete the file after use. Revoke access in Health Connect anytime.",16);
        if ("android.intent.action.VIEW_PERMISSION_USAGE".equals(getIntent().getAction())) return;
        total = line(body,"",26);
        Button read = action(body,"Read today’s steps");
        export = action(body,"Save private step file");
        export.setEnabled(false);
        read.setOnClickListener(v -> {
            export.setEnabled(false);
            total.setText("");
            if (checkSelfPermission(HealthPermissions.READ_STEPS) == PackageManager.PERMISSION_GRANTED) load();
            else requestPermissions(new String[]{HealthPermissions.READ_STEPS},1);
        });
        export.setOnClickListener(v -> {
            if (!LocalDate.now().equals(today)) { total.setText("Read today’s steps again."); return; }
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                    .putExtra(Intent.EXTRA_TITLE,"walk-"+today+".json"),2);
        });
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants) {
        if (code==1 && grants.length>0 && grants[0]==PackageManager.PERMISSION_GRANTED) load();
        else total.setText("Step access is off.");
    }
    private void load() {
        today=LocalDate.now();
        TimeInstantRangeFilter range=new TimeInstantRangeFilter.Builder()
                .setStartTime(today.atStartOfDay(ZoneId.systemDefault()).toInstant())
                .setEndTime(Instant.now()).build();
        AggregateRecordsRequest<Long> req=new AggregateRecordsRequest.Builder<Long>(range)
                .addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build();
        try {
            getSystemService(HealthConnectManager.class).aggregate(req,getMainExecutor(),
                new OutcomeReceiver<AggregateRecordsResponse<Long>, HealthConnectException>() {
                    public void onResult(AggregateRecordsResponse<Long> result) {
                        Long n=result.get(StepsRecord.STEPS_COUNT_TOTAL);
                        count=n==null?0:n;
                        total.setText(count+" steps today");
                        export.setEnabled(count>0 && count<=100000);
                    }
                    public void onError(HealthConnectException error) { total.setText("Check Health Connect and try again."); }
                });
        } catch(RuntimeException e) { total.setText("Health Connect is unavailable."); }
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        if(code!=2 || result!=RESULT_OK || data==null || data.getData()==null || today==null) return;
        String json="{\"format\":\"amma-steps-1\",\"date\":\""+today+"\",\"steps\":"+count+"}";
        try(OutputStream stream=getContentResolver().openOutputStream(data.getData(),"wt")) {
            stream.write(json.getBytes(StandardCharsets.UTF_8));
            total.setText("Saved. Import from Insights.");
        } catch(Exception e) { total.setText("Could not save. Try another folder."); }
    }
}
