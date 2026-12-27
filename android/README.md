# Walk with Amma · Pocket walk

[Android 14+ test APK](https://walk-with-amma.vercel.app/walk-pocket.apk) · [Review a walk](https://walk-with-amma.vercel.app/#pocket) · [Two-phone check](https://walk-with-amma.vercel.app/#field)

Pocket walk can estimate steps while the screen is locked. Use the Language button to switch between English, Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. The native app and the website each remember their own language.

## Take a pocket walk

1. Install the test build on Android 14 or later. It has its own test signature. A previous debug build has a different signature. Export a count you want to keep before replacing a different build.
2. Choose **Start walking** and grant Physical activity and Notifications. The notification gives you a way to stop. Denying either permission keeps the walk off. **App settings** lets you change your mind.
3. Wait for the active status before locking the screen. The app runs a visible Android health foreground service. The phone’s step sensor is preferred. When unavailable, a motion estimate needs three rhythmic steps before counting. A non-waking sensor can require more battery because the processor stays awake during the walk.
4. Choose **Stop and save** in the notification or open the app and tap the same button. Resume another walk today to continue from the saved pocket count. Each session is capped at two hours or local midnight. Force-stopping the app interrupts the walk. It never automatically restarts tracking.
5. **Review in browser** shows the date and count before opening the website. In your walking browser, compare both numbers and choose **Keep higher count** or **Cancel**. The higher count can unlock stories and sync to connected family walks and marathons. Counts are never added together. Import stops browser motion and leaves measured walking time and cadence unchanged.
6. Prefer a file? **Save step file** writes a small readable JSON document. Use a private folder. In [Insights](https://walk-with-amma.vercel.app/#pocket) select the file before local midnight and review it. Delete the file afterwards.

**Optional Health Connect.** Use a tracker that already writes steps into Health Connect, then ask to read today’s total. This is the only Health Connect permission. The higher of that total and this app’s count is shown for review. Reading Health Connect is optional and never starts motion sensing.

## Privacy and limits

The native app has no internet, microphone or location permission. It saves the local date and a single cumulative pocket total. **Clear count** removes that local count. It cannot erase exported files, the separate Health Connect record or prior imports. No raw motion stream leaves the device.

The consented browser shortcut opens the date and count in the URL fragment of the official website. This part of the link is omitted from the HTTP request. The browser and the page can still read it, and the browser may retain it in history. The page replaces the fragment with `#pocket` as soon as the review opens. Skip the shortcut and use a private file if you prefer. A link or file is user-provided data, never proof of exercise. The review rejects stale dates and totals outside 1–100,000.

A native walk counts steps only. Voice playback, guided intervals, live family updates and questions need the website open. Sync after a pocket walk. Use one counter for the full outing because a higher-total merge avoids duplication but cannot combine non-overlapping partial walks. A late import can include steps walked before joining a family marathon. Import first for a clean baseline.

## Build and verify

Open this directory in Android Studio with API 34, build tools 34.0.0, JDK 17+ and Gradle 8.6. To build a locally signed debug APK, run `gradle :app:assembleDebug`. The Android app has no third-party runtime dependencies.

Run the sensor checks from this directory.

```sh
mkdir -p build/pocket-tests
javac -d build/pocket-tests app/src/main/java/app/walkwithamma/PocketCounter.java tests/CounterTest.java
java -cp build/pocket-tests app.walkwithamma.CounterTest
cd ..
node --test tests/pocket.test.mjs tests/stepfile.test.mjs
```

For a device check, start from a known total, lock the screen, walk 100 steps counted aloud and stop. Compare the change, then repeat with the phone in a different pocket. Verify that declining review leaves the browser unchanged, importing twice never adds the same steps, and a stopped walk has no active notification or sensor subscription. Try denial, a short interruption and switching the app language. Hardware accuracy, battery management and Health Connect interoperability need real device tests.
