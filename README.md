# Hookstep

A TikTok / Instagram Reels-style web and Android app dedicated exclusively to **hook-step dance tutorials**. Scroll vertically to jump to a new hook step with its song; **swipe left on the clip** to smoothly reveal the matching **step-by-step tutorial video** and 8-count breakdown.

<p align="center">
  <a href="https://github.com/sajin767/hookstep/releases/latest/download/Hookstep-debug.apk">
    <img src="https://img.shields.io/badge/Download_APK-v3.2_Debug-E11D48?style=for-the-badge&logo=android&logoColor=white" alt="Download Hookstep APK" />
  </a>
  <a href="https://github.com/sajin767/hookstep/releases/latest">
    <img src="https://img.shields.io/badge/Latest_Release-GitHub-18181B?style=for-the-badge&logo=github&logoColor=white" alt="Latest Release" />
  </a>
</p>

## Download Android APK
- **[Download Hookstep-debug.apk (latest)](https://github.com/sajin767/hookstep/releases/latest/download/Hookstep-debug.apk)** (Android 8.0 / API 26+)
- Open the downloaded APK on your phone and allow installing unknown apps if prompted.
- Installed APKs automatically pull updates from `catalog.json` on `main` without rebuilding.

## Features
- **Vertical Snap-Scroll Feed:** Full-bleed `100dvh` mobile stage, studio-framed `9:16` viewport on desktop with keyboard shortcut rail and clickable queue.
- **Swipe-Left-to-Tutorial Gesture:** Swipe left on any clip (or tap `Swipe left for tutorial` / press `→`) with spring physics and an iframe gesture shield so swiping works cleanly over embedded videos. Swipe right or press `←` to return.
- **Practice Tools:** Slow-mo speed control (`0.5×` / `0.75×` / `1×`), A-B section looping, persistent Mirror Mode (`scaleX(-1)`), tap-to-highlight 8-count cues, tempo-synced BPM indicator, Like / Save / Mark Learned persistence (`localStorage`), Share deep-links (`#step=id`), and Mute sync (pauses hidden video automatically).
- **Android Native Polish:** Hardware Back button navigation, keep-screen-on while practicing, subtle native haptics, silent tutorial preloading, and auto-skip for unplayable embeds (with a toggle in Filter).
- **Add Your Own Hook Step:** Paste any YouTube or Shorts clip + tutorial URL right from the `+` button.
- **59 Verified Hook Steps:** Curated Bollywood, South Indian, Punjabi, K-Pop, Hip-Hop, Pop, and Afrobeats dance clips paired with matching step-by-step tutorials (continuously refreshed in `public/catalog.json`).

## Run Locally
```bash
npm install
npm run dev
```

## Keyboard Shortcuts
- `↑` / `↓` (or `j` / `k`): Next / previous hook step
- `→`: Open tutorial video
- `←`: Return to performance clip
- `R`: Refresh and shuffle catalog
- `S`: Save / bookmark
- `L`: Like
- `M`: Mute / unmute

## Tech Stack
React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Phosphor Icons, Capacitor (Android).
