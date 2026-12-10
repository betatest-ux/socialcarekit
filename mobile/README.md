# SocialCareKit for Android and iOS

The apps are built with [Capacitor](https://capacitorjs.com). Each app is a
native shell that shows the live **socialcarekit.com**, so anything published
in the admin panel appears in the app straight away, with no app update. On
top of the website the app adds:

| Feature | How |
|---|---|
| **Offline tools.** All eight tools work with no signal (sleep-ins, nights, rural visits) | `www/offline.html`, shown automatically when the site can't be reached. It is built from the live site by `scripts/build-offline.mjs`. |
| **Template downloads** (DOCX/XLSX) open in the system viewer, ready to save or share | `public/assets/js/app-bridge.js` → in-app browser |
| **Training matrix CSV export** goes to the share sheet | `app-bridge.js` → Filesystem + Share plugins |
| **Body map printing** uses native printing | `app-bridge.js` → `SCKPrint` plugin (`android/.../PrintPlugin.java`, `ios/App/App/CapacitorView.swift`) |
| Links to other websites open in the phone's browser | Capacitor default |

Nothing typed into a tool leaves the device, in the app just as on the website.

```
mobile/
├── capacitor.config.json   app id (com.socialcarekit.app), name, site URL
├── src/offline.template.html   the offline screen (edit this, not www/)
├── scripts/build-offline.mjs   captures the tools from the site → www/offline.html
├── tests/offline-check.mjs     browser test: tools work offline, bridge works
├── assets/                 icon + splash sources (regenerate with capacitor-assets)
├── android/                Android Studio project
└── ios/                    Xcode project
```

`mobile/` is **not uploaded** to the web host. The website needs only
`public/assets/js/app-bridge.js` and the one-line change to
`app/views/layouts/base.php` that loads it. Upload both, then clear the page
cache (saving any article in the admin panel purges it).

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
latest pay rates from the admin panel. (Online, the app always uses the live
rates.) To build from the Docker test site instead: `node scripts/build-offline.mjs http://localhost:8080`.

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
> All eight tools work fully offline: switch on Airplane Mode and open the app.
> Template downloads open in the native viewer with share and save, the training
> matrix exports to the share sheet, and the body map prints with native printing.

If Apple still rejects it, the usual next step is a native home screen or
favourites. Ask before building either.

**Privacy answers.** Both stores ask what data the app collects. The tools
collect nothing. The website's forms, which the app shows, collect:
- *Contact* and *Report an error* forms: name, email, message (to reply to the person)
- *Newsletter*: email address (double opt-in)

There is no tracking, no advertising ID and no third-party analytics. Check
these answers against the site's privacy policy before you submit. Both stores
also need a privacy policy URL: `https://socialcarekit.com/privacy/`.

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
