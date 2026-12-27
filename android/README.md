# PureTalk for Android

The web app in this repository, as an app: its pages are files inside the APK, and it talks to the
PureTalk server people pick (puretalk.chat at first). No libraries, no Google services.

What the app adds to the web app is in `app/src/main/java/chat/puretalk/app/`:

- `MainActivity`: shows the pages under a policy that only allows scripts from the APK, opens links
  outside, file picker, back button, dark mode.
- `WebBridge`: what the page may ask for (`src/lib/native.ts` is the other end).
- `StayConnectedService`: with notifications on, keeps the connection open in the background.

## Build

Node 18 or newer, JDK 17 or 21, and the Android SDK (platform 36).

```sh
npm ci
npm run build:android            # the pages, into android/app/src/main/assets/web
cd android
./gradlew assembleDebug          # app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

A debug build also connects to a server on your computer: `adb reverse tcp:8787 tcp:8787`, then type
`http://localhost:8787` in the server menu.

## Sign your own releases

Once: make a key and keep a copy of it somewhere safe. Android only accepts updates signed with the
same key.

```sh
cd android
keytool -genkeypair -v -keystore release.jks -alias puretalk -keyalg RSA -keysize 4096 -validity 10000
cat > keystore.properties <<EOF
storeFile=release.jks
storePassword=your password
keyAlias=puretalk
EOF
./gradlew assembleRelease        # app/build/outputs/apk/release/app-release.apk
```

Git ignores both files.

## Release

1. Raise `versionCode` (by 1) and `versionName` in `app/build.gradle`.
2. Say what's new in `../fastlane/metadata/android/en-US/changelogs/<versionCode>.txt` (500 characters).
3. Commit, tag `v<versionName>`, push both. F-Droid finds new tags by itself.

## F-Droid

`fdroid/chat.puretalk.app.yml` is the recipe for [fdroiddata](https://gitlab.com/fdroid/fdroiddata):
fork it, copy the file to `metadata/`, and open a merge request titled "New App: chat.puretalk.app".
The store page comes from `../fastlane/`.

F-Droid signs with its own key, so people can't switch between its version and one you signed
without uninstalling first.
