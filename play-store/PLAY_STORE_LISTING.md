# Hookstep — Google Play Store Submission Pack

Ready-to-paste copy, asset inventory, Data Safety answers, and the signing command needed to upload `com.hookstep.app` to Google Play Console.

## Store Listing Copy

- **App Name (25/30 chars):** `Hookstep: Dance Tutorials`
- **Short Description (78/80 chars):** `Scroll viral dance hook steps and swipe left for matching step-by-step guides.`
- **Category:** `Entertainment` (secondary tags: Dance, Tutorials, Music)
- **Pricing:** Free, No ads, No in-app purchases
- **Full Description:**

```
Learn viral dance hook steps without hunting through long videos.

Hookstep pairs short performance clips with their matching step-by-step tutorials in a clean vertical feed. Scroll vertically to discover a new hook step, then swipe left to break it down right away.

WHAT YOU GET
• 81+ verified hook-step pairs across Bollywood, South Indian, Punjabi, K-Pop, Hip-Hop, Pop, and Afrobeats
• Swipe left for the matching step-by-step tutorial and 8-count breakdown; swipe right to jump back to the clip
• Built-in practice tools: 0.5× / 0.75× / 1× slow-mo speed, A-B section looping, persistent Mirror Mode, and tap-to-highlight 8-count cues
• Auto-refreshing catalog so new verified steps appear automatically without reinstalling
• Filter by style or difficulty, search by song or creator, save your favorites, and mark steps as learned
• Add your own YouTube or Shorts clip + tutorial pair straight from the + button
• Screen stays awake while practicing, with subtle haptics and native Back navigation

NOTE
All videos stream directly through official embedded YouTube players. Hookstep does not download, store, or re-host YouTube content.
```

## Graphic Assets (Ready in `play-store/`)

| Asset | File | Play Console Spec |
| --- | --- | --- |
| App icon | `play-store/icon-512x512.png` | 512 × 512 PNG, RGB (no alpha) |
| Feature graphic | `play-store/feature-graphic-1024x500.png` | 1024 × 500 PNG, RGB |
| Phone screenshots | `play-store/screenshots/` | 2–8 screenshots, 9:16 portrait PNG |

## App Content & Data Safety Answers

- **Privacy Policy URL:** Enable GitHub Pages on `sajin767/hookstep` (serving `/docs` on `main`), then use `https://sajin767.github.io/hookstep/privacy-policy.html` (source file: `docs/privacy-policy.html`).
- **Ads:** No, my app does not contain ads.
- **App Access:** All functionality is available without login / special access.
- **Data Safety:**
  - Does your app collect or share any of the required user data types? **No** (all app state is stored locally on-device; note in Play Console that embedded YouTube players operate under Google/YouTube's own privacy policy).
- **Content Rating (IARC):** General audience / Teen (music & dance tutorials; answer `No` to violence, gambling, user-generated chat/social sharing).
- **Target Audience:** 13+ (avoids Families Policy review friction for embedded YouTube videos).
- **Permissions Used:** `INTERNET` only.
- **YouTube Terms Reminder:** Hookstep uses official `youtube.com/embed/...` players only, with zero background audio extraction or video downloading. Keep it that way to stay compliant with Google Play and YouTube policies.

## Generate Your Private Upload Keystore & Signed `.aab`

Never commit your keystore or passwords to Git (`.gitignore` already blocks `*.jks`, `*.keystore`, `android/key.properties`, and `*.aab`).

1. **Create the upload keystore** (run once locally in `android/`):
   ```bash
   keytool -genkey -v -keystore android/hookstep-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias hookstep
   ```
   Back up `hookstep-upload.jks` and the passwords in a password manager — losing it prevents future updates unless you reset via Play App Signing.

2. **Create `android/key.properties`:**
   ```properties
   storeFile=hookstep-upload.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=hookstep
   keyPassword=YOUR_KEY_PASSWORD
   ```

3. **Build the signed Play Store bundle (`.aab`):**
   ```bash
   npm run build && npx cap sync android
   cd android && ./gradlew bundleRelease
   ```
   Output: `android/app/build/outputs/bundle/release/app-release.aab`

4. **Upload in Google Play Console:**
   - Create app (`Hookstep: Dance Tutorials`, default language English, Free, App).
   - Complete Store Listing, App Content, Data Safety, Content Rating, and Target Audience.
   - Note for new personal Play Console accounts (created after Nov 2023): Google requires **12 testers opted in continuously for 14 days** on a Closed Testing track before applying for Production access.
