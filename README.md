# Hookstep

A TikTok / Instagram Reels-style web app dedicated exclusively to **hook-step dance tutorials**. Scroll vertically to jump to a new hook step with its song; **slide right on the clip** to smoothly reveal the matching **step-by-step tutorial video** and 8-count breakdown.

## Features
- **Vertical Snap-Scroll Feed:** Full-bleed `100dvh` mobile stage, studio-framed `9:16` viewport on desktop with keyboard shortcut rail and clickable queue.
- **Swipe-Right-to-Tutorial Gesture:** Drag right on any clip (or tap `Slide right for tutorial` / press `→`) with spring physics and an iframe gesture shield so swiping works cleanly over embedded videos. Swipe left or press `←` to return.
- **Practice Tools:** Mirror Mode (`scaleX(-1)`), expandable 8-count beat cues, tempo-synced BPM indicator, Like / Save / Mark Learned persistence (`localStorage`), Share deep-links (`#step=id`), and Mute sync (pauses hidden video automatically).
- **Add Your Own Hook Step:** Paste any YouTube or Shorts clip + tutorial URL right from the `+` button.
- **10 Verified Seeded Hook Steps:** Bollywood, K-Pop, Hip-Hop, Pop, and Afrobeats classics (*Kala Chashma*, *Tauba Tauba*, *Naatu Naatu*, *Dynamite*, *Water*, *APT.*, *Slickback*, *Blinding Lights*, *What Jhumka?*, *Badtameez Dil*).

## Run Locally
```bash
npm install
npm run dev
```

## Keyboard Shortcuts
- `↑` / `↓` (or `j` / `k`): Next / previous hook step
- `→`: Slide right to tutorial video
- `←`: Slide back to performance clip
- `Space`: Play / pause clip
- `S`: Save / bookmark
- `L`: Like
- `M`: Mute / unmute

## Tech Stack
React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Phosphor Icons.
