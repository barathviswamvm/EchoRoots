# Walk with Amma for Android

Optional Android 14+ companion. Open this directory in Android Studio with SDK 34 and Gradle 8.6, or run `gradle :app:assembleDebug` with the Android SDK configured. The app uses the Android Health Connect framework and requests only read access to steps. There is no network permission, server token, location permission or background service.

1. Use an existing activity tracker that writes steps into Health Connect.
2. Tap **Read today’s steps**. Review the permission request and the total since local midnight.
3. Save the JSON file to a private folder. It contains the local date and step total in plain text.
4. Open [Insights](https://walk-with-amma.vercel.app/#insights) in the same browser profile where you walk. Choose **Bring in steps from Android**, select the file and review the count. Confirm only if you want the higher total to count toward stories and connected family walks.
5. Delete the exported file when finished. Manage permission in Health Connect settings.

Repeated imports never add the same steps twice. A higher daily total can include steps from before a marathon invite if the file is imported after joining. Import before joining for a clean baseline. The file is a personal log and is not proof of activity. This debug build was compiled against SDK 34. Hardware and Health Connect interoperability still require testing with a real tracker.
