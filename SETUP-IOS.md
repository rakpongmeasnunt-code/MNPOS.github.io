# MN POS on iPhone / iPad and the App Store

## Fastest: install from Safari (free, today)

1. Open your MN POS URL in **Safari** on the iPhone or iPad.
2. Tap **Share → Add to Home Screen**.
3. It opens full-screen with the MN POS icon, like an app.

This needs no Apple account and no App Store. The app already includes the iOS meta tags, the web app manifest and the icons.

## If you want it on the App Store (free to download)

The app can be free for users, but **publishing on the App Store is not free for you**:

- **Apple Developer Program: $99 per year** (required, even for free apps).
- A **Mac with Xcode** to build and upload the app.
- App Review approval before it goes live.

### Steps

1. **Enroll** at https://developer.apple.com/programs (as an individual or company).
2. **Wrap the web app with Capacitor** on a Mac:
   ```bash
   cd mn-pos
   npm init -y
   npm install @capacitor/core @capacitor/cli @capacitor/ios
   npx cap init "MN POS" com.yourname.mnpos --web-dir=.
   npx cap add ios
   npx cap open ios
   ```
   Put `index.html`, `styles.css`, `app.js`, `config.js` and the icon files in the web folder Capacitor copies.
3. In **Xcode**: set your team, bundle ID, app icon (use `icon-1024.png`) and launch screens, then run on a real iPhone to test.
4. **TestFlight**: upload the build and test it with your staff first.
5. **App Store Connect**: create the app, add screenshots, a description and a privacy policy, then submit for review.

### Important for approval

Apple rejects apps that are just a website with nothing extra (Guideline 4.2). To improve your chances:

- Add genuinely native features. The best fit here is **Bluetooth receipt printing** via a Capacitor ESC/POS plugin, which also fixes iPhone printing (see below).
- Keep everything working offline.
- Add proper app icons and splash screens.
- Provide a simple privacy policy (the app stores data on the phone and in your own Supabase project).

### Bluetooth receipt printing on iPhone

Safari cannot use Bluetooth printers. Two ways to fix that:

- **Now:** open MN POS in the **Bluefy** browser (supports Web Bluetooth) and connect the printer in Settings.
- **Native app:** in the Capacitor build, use a native ESC/POS Bluetooth plugin so the app can print directly, exactly like your current POS app does.

## Which should I choose?

| | Add to Home Screen | App Store |
| --- | --- | --- |
| Cost | Free | $99/year + Mac |
| Time | 1 minute | Days–weeks (review) |
| Bluetooth printing | Via Bluefy | Native, full support |
| Updates | Instant (just deploy) | New review each update |

Most small shops start with **Add to Home Screen**, then move to the App Store later if they want the native Bluetooth printing and the store listing.
