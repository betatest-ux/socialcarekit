# SocialCareKit for Android and iOS

The apps are built with [Capacitor](https://capacitorjs.com). Each app is a
native shell that opens the live **socialcarekit.com** at **My Kit**
(`/my-kit/`), so anything published in the editor (`/admin/`) appears in the
app straight away, with no app update. Only changes to the native code, the
app icon or the offline screen need a new store release.

On top of the website the app adds:

| Feature | How |
|---|---|
| **Works offline.** Every tool, My Kit, the training record, CPD log, saved pages and course modules open with no signal | The website's service worker (`site/src/sw/sw.template.js`), the same one that makes the site work offline in a browser. On iOS it needs App-Bound Domains (`WKAppBoundDomains` in `ios/App/App/Info.plist`, and `limitsNavigationsToAppBoundDomains` in `capacitor.config.json`). |
| **Offline screen** for the very first launch with no signal | `www/offline.html`: 17 tools bundled into the app by `scripts/build-offline.mjs`. The record-keeping tools are left out because this screen has separate storage. |
| **Downloads** (templates, CSV exports, backups) open the system viewer or share sheet | `site/public/assets/js/app-bridge.js` → in-app browser, Filesystem and Share plugins |
| **Printing** (charts, body map, certificates, CPD log) uses native printing | `app-bridge.js` → `SCKPrint` plugin (`android/.../PrintPlugin.java`, `ios/App/App/CapacitorView.swift`) |
| **Training reminders.** Phone notifications before courses in My training record run out, and on the day (the person turns them on) | `app-bridge.js` → Local Notifications plugin. The logic is in the website, so changes to it need no app update. The Android notification icon is `res/drawable/ic_stat_notify.xml`. |
| **Shift reminders.** A phone notification before each shift on the Shift Rota (the person turns them on and picks how long before) | `app-bridge.js` → Local Notifications plugin, with the rota rules in `site/public/assets/js/rota-core.js`. Training and shift reminders are scheduled as one list, soonest first (iOS keeps at most 64). Each time the app opens, automatic monthly shifts are topped up and the list is refreshed. |
| **Back button** on Android goes to the previous page | `MainActivity.java` |
| Links to other websites open in the phone's browser | Capacitor default |

Nothing typed into a tool leaves the device, in the app just as on the website.
Records stay in the app's own storage. **My Kit → Back up** makes one file to
move them to a new phone.

```
mobile/
├── capacitor.config.json   app id (com.socialcarekit.app), name, start URL
├── src/offline.template.html   the offline screen (edit this, not www/)
├── scripts/build-offline.mjs   captures the tools from the site → www/offline.html
├── tests/offline-check.mjs     browser test: tools work offline, bridge works
├── tests/reminders-check.mjs   browser test: training reminders (needs the site running)
├── store/                  store listing text and screenshots
├── assets/                 icon + splash sources (regenerate with capacitor-assets)
├── android/                Android Studio project
└── ios/                    Xcode project
```

`mobile/` is not part of the website. The website side of the app
(`app-bridge.js`, the service worker, My Kit) lives in `site/` and deploys with
the site.

## What you need

- **Node.js 24+**
- **Android:** [Android Studio](https://developer.android.com/studio) on any computer, and a
  [Google Play developer account](https://play.google.com/console/signup) ($25, one-off)
- **iOS:** a **Mac** with **Xcode 26+**, and an
  [Apple Developer Program](https://developer.apple.com/programs/) membership ($99/year)

```bash
cd mobile
npm install
npm run build      # rebuild the offline screen from the live site, then sync both apps
npm test           # check the offline tools in a browser (needs Playwright)
```

Run `npm run build` before **every** release, so the offline copy has the
latest pay rates from the editor. (Online, the app always uses the live
rates.) To build from a local copy of the site instead, run `npm run preview` in
`site/`, then `node scripts/build-offline.mjs http://localhost:8787`.

## Android

**Try it on a phone:** `npm run android` opens Android Studio. Plug in a phone
with USB debugging on and press ▶ Run. (Or `cd android && ./gradlew assembleDebug`
gives `app/build/outputs/apk/debug/app-debug.apk`, which you can copy to a phone.)

**Release build for Google Play:**

1. Create an upload key once and **back it up somewhere safe**. You need it for every future update.
   ```bash
   keytool -genkey -v -keystore ~/socialcarekit-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
2. Create `mobile/android/keystore.properties` (git ignores it):
   ```
   storeFile=/Users/you/socialcarekit-upload.jks
   storePassword=…
   keyAlias=upload
   keyPassword=…
   ```
3. `cd android && ./gradlew bundleRelease` →
   `app/build/outputs/bundle/release/app-release.aab`
4. In the Play Console, create the app, turn on Play App Signing and upload the
   `.aab` to *Internal testing* first, then to *Production*.

For each new release, increase `versionCode` (and `versionName`) in
`android/app/build.gradle`.

## iOS (on a Mac)

1. Clone the repo on the Mac, then `cd mobile && npm install && npm run build`.
2. `npm run ios` opens Xcode. Select the **App** target → *Signing & Capabilities*
   → choose your team. The bundle ID is `com.socialcarekit.app`.
3. Run on a plugged-in iPhone or a simulator to test.
4. *Product → Archive*, then *Distribute App → App Store Connect*. The build
   then appears in TestFlight. Test it there before submitting for review.

For each new release, increase *Version* and *Build* on the App target's *General* tab.

## Store listings: things to get right

**Apple review (guideline 4.2, "minimum functionality").** Apple rejects apps
that are only a website in a frame. In *App Review Information → Notes*, tell
the reviewer about the native features:
> Open the app once with a connection, then switch on Airplane Mode: My Kit, all
> 20 tools, the training record, CPD log, saved pages and course modules keep
> working. My Kit is a personal home screen (training due, CPD hours, courses,
> certificates, chosen tools) with backup and restore. Downloads and exports go
> to the native share sheet, printing uses native printing, and the Android back
> button navigates within the app. Training reminders: in My training record,
> tap "Turn on reminders" to get notifications before each course runs out.

If Apple still asks for more, point to the training reminders: phone
notifications scheduled from the training record, which a website can't do.

**Privacy answers.** Both stores ask what data the app collects. Answer from
`store/listing.md`, which has the questions and answers set out, and check them
against the privacy policy (`https://socialcarekit.com/privacy/`) before you
submit. In short:
- The tools, My Kit, records and training reminders collect nothing. They stay on the device.
- *Contact* and *Report an error*: name, email and message, sent only when the person sends them, to reply.
- *Newsletter*: email address (double opt-in).
- *Course certificates*: the name and assessment answers are sent to be marked and signed. They are not stored.
- *Cloudflare Web Analytics*: anonymous page counts with no cookies or identifiers. Declare it to be safe. Apple: "Usage Data → Product Interaction, not linked to you, not used for tracking". Google: "App activity → App interactions, collected, not shared, for Analytics".

**Age rating / content:** reference material for professionals. No
user-generated content is shown to other users.

## Changing things

- **Website content:** nothing to do. The app shows the live site.
- **Offline screen look:** edit `src/offline.template.html`, then `npm run build`.
- **Icons/splash:** replace the PNGs in `assets/`, then
  `npx capacitor-assets generate --iconBackgroundColor '#0f5257' --splashBackgroundColor '#ffffff' --splashBackgroundColorDark '#0b2f32'`
  and delete the `icons/` folder and `www/manifest.json` it also creates (those are for websites).
- **A new tool on the site:** it appears in the offline screen at the next `npm run build`.
- **Native code or plugins:** `npm run build` (which runs `cap sync`), then rebuild in Android Studio/Xcode and release.
