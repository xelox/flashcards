# Flashcards

Offline flashcards for Android 8.0 and up. Add a card, tap to reveal its answer, then choose Missed it or Knew it. Expand Cards in this category below the practice card to edit or delete cards. The deck starts empty. Cards and scores live in WebView local storage on this device. Clearing app data or uninstalling erases them.

Tap the current category to open the category panel. Choose ＋ New to create a category or Edit selected to rename or delete the selected category. Deleting a category moves its cards and scores to another category you choose. Keep at least one category. Change a card’s category in the editor to move it with its score. Existing uncategorized cards appear in Study. Open Settings from the sliders icon to select System, Light or Dark, enlarge card text or disable flip animations. Preferences are saved locally.

Scores begin at 4. A miss adds 2 and a hit subtracts 1, bounded to 1–20. Each draw uses the score as its weight, multiplying the most recently reviewed card’s weight by 0.15 for that draw. Immediate repeats are possible. Editing keeps the score.

## Build

Use JDK 17, Gradle 8.9 and Android SDK platform 35 with the SDK location configured through ANDROID_HOME or local.properties. Run `gradle :app:assembleDebug` from the project root. The first build needs internet access to download dependencies. Install with `adb install -r app/build/outputs/apk/debug/app-debug.apk` on a connected device. The included GitHub Actions workflow also builds a downloadable debug artifact when pushed to GitHub.

## Test

Run `node --test` with Node 20 or newer. These tests cover selection and simulated page interactions. On a device, also check keyboard resizing, Back navigation, long card scrolling, and persistence after closing the app.

## GitHub releases

Push a new tag like `v1.0.1` to create a release with Flashcards-debug.apk, or publish a release in GitHub using a commit that includes this workflow. Branch pushes only produce Actions artifacts.

For an existing release, open Actions → Android debug APK → Run workflow on the default branch. Enter the exact release tag. The build uses the tagged source and skips an existing Flashcards-debug.apk. The APK uses a temporary debug signing key. Different builds may require uninstalling the previous app, which erases local cards.
