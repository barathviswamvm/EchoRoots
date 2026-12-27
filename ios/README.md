# Pocket walk for iPhone

This folder contains an iOS 17+ SwiftUI companion for development builds. It works alongside [Walk with Amma](https://walk-with-amma.vercel.app/#pocket). There is no App Store or TestFlight distribution here. Physical-device verification is pending.

## Try it on your iPhone

1. Open `WalkPocket.xcodeproj` on a Mac with Xcode. Select **WalkPocket**, select your signing team in Signing & Capabilities, use a unique bundle ID if requested, then choose your iPhone and Run. This scheme only uses Core Motion.
2. For the optional Apple Health version, select **WalkPocketHealth** with a team provisioned for HealthKit. This adds a separate read-only choice. Neither scheme writes to Health.
3. Choose your language with the globe. Choose a source and grant access if you want to use it. The app reads today's total since local midnight. It never adds the two sources together.
4. Carry your phone, lock the display and walk. Reopen the companion to query the latest total. Tap **Refresh** if the source is still updating. If the app restarted, choose your source again. Browser counters and voice prompts do not run through this companion in the background.
5. Tap **Save to Files** and select **On My iPhone** to avoid cloud storage. Tap **Open Walk with Amma**, choose the JSON file in Pocket walk and review it before confirming. Use the same browser where your walk lives. The web app keeps the higher daily total. A paired walker may see your updated progress.

All eleven languages ship with the app. The in-app language changes instantly. iOS chooses the system permission prompt language independently. Translation and device layout review with native speakers is pending.

## Data boundaries

Only the selected source is queried. The app uses [Core Motion historical queries](https://developer.apple.com/documentation/coremotion/cmpedometer/querypedometerdata%28from%3Ato%3Awithhandler%3A%29) or an optional [HealthKit read permission](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data) for step count. Empty or denied reads may look identical. No GPS, account, analytics, server upload or background service is used by the companion. The browser link contains no step count.

**Stop and clear** clears the current reading in memory. To revoke access, use iOS privacy or Health settings. Delete any exported files separately. Treat them as sensitive. The only payload is the format marker, local date and total.

```json
{"format":"amma-steps-1","date":"2026-12-27","steps":719}
```

## Verification

Run `./Checks/check.sh` from this folder on macOS with Swift and Node. It checks the project plist, permission strings, type-checks both variants against the host SDK, then exercises date boundaries, localization decoding, allowed totals, and compatibility with the actual web parser in [step-file.mjs](../lib/step-file.mjs).

The checked-in project opens directly. Regeneration with `ruby project.rb` is optional and uses the xcodeproj gem 1.25.0. It resets local project and scheme edits.

Once your Xcode environment is ready, build each unsigned target before device testing.

```sh
for scheme in WalkPocket WalkPocketHealth
do
  xcodebuild -project WalkPocket.xcodeproj -scheme "$scheme" \
    -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO build || exit 1
done
```

Test denial and cancellation, large Dynamic Type, VoiceOver, mid-walk screen lock, return after midnight, repeated file import and changing sources. Record the iOS version and source for any measured results. A successful compile or simulated count alone provides no evidence of sensor accuracy.
