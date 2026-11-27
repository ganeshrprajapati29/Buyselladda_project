# Buyselladda mobile app (Flutter)

Android + iOS app for Buyselladda.

```bash
flutter pub get
# Run against the live server
flutter run --dart-define=API_URL=https://test.buyselladda.com
# Release APK
flutter build apk --release --dart-define=API_URL=https://test.buyselladda.com
# Play Store bundle
flutter build appbundle --release --dart-define=API_URL=https://test.buyselladda.com
```

For a local backend on an Android emulator use `--dart-define=API_URL=http://10.0.2.2:5055` (start the backend with `HOST=0.0.0.0`).

Before publishing to the Play Store, create a release keystore and configure signing in `android/app/build.gradle.kts`.
