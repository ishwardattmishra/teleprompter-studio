# 4K Teleprompter Studio

A 100% client-side, zero-backend **4K Teleprompter & Video Recording Studio** built with React, TypeScript, Tailwind CSS, and browser-native media APIs. Camera capture, audio metering, 60fps prompter scrolling, aspect-ratio cropping, and `.mp4` encoding all run locally inside your browser—nothing is ever uploaded to a server.

---

## Key Features

- **True 4K Camera Probing (`useMediaStream`):** Requests up to `3840×2160 @ 60fps` with `aspectRatio` negotiation (preventing accidental portrait selection on dual-orientation webcams) and graceful fallback to 1080p/720p. Displays live hardware telemetry (`tier · width×height · fps`) and switches cameras/microphones on the fly.
- **Browser-Native MP4 Recording (`useMp4Recorder`):**
  - Probes `MediaRecorder.isTypeSupported()` for hardware-accelerated H.264/AAC MP4 (`avc1.640033,mp4a.40.2`, `avc1.42E01E,mp4a.40.2`, `avc1.4D401F,mp4a.40.2`, `video/mp4`).
  - Automatic **WebCodecs (`VideoEncoder` + `AudioEncoder`) + `mp4-muxer`** fallback for browsers without native `MediaRecorder` MP4 support.
  - **Resolution-aware bitrate scaling:** `40 Mbps` (4K), `16 Mbps` (1080p), `8 Mbps` (720p and below).
  - **Direct-to-disk streaming** via `window.showSaveFilePicker()` (with in-memory `Blob` fallback) so long 4K recordings do not exhaust browser RAM.
- **1:1 WYSIWYG Output Modes (`Native` · `16:9` · `9:16`):** Switches hardware orientation via `applyConstraints()` when supported or center-crops via an offscreen canvas (`computeOutputCrop`), ensuring what you frame onscreen matches the exported `.mp4`.
- **60fps GPU-Accelerated Prompter (`usePrompterScroll`):** Drives scrolling via `requestAnimationFrame` mutating `translate3d(0, -offsetY, 0)` directly on the DOM ref with zero React re-renders per frame.
- **Smart Script Studio:** Multi-script `localStorage` persistence, `.txt` / `.md` local import & drag-and-drop, WPM + estimated reading time (`135 WPM · ~33s`), `[PAUSE]` / `[CUE]` amber tags (excluded from spoken word count), and `**bold**` vocal emphasis.
- **100% Offline & Privacy Center (`PrivacyModal`):**
  - Clickable **`100% Local`** shield badge in the top bar explaining zero server uploads, zero telemetry/cookies, and offline readiness.
  - **Hardware Camera & Mic Kill Switch:** Stop/resume hardware tracks anytime (`Stop Feed` turns off webcam/mic indicator LEDs while editing scripts).
  - **Ephemeral Session Mode:** Pause saving scripts and preferences to `localStorage` on shared devices.
  - **One-Click Clear Saved Local Data:** Erase all locally stored scripts and preferences immediately.
  - **Strict Browser-Enforced Isolation (`public/_headers`):** Ships with `Content-Security-Policy` (`connect-src 'self'`), `Referrer-Policy: no-referrer`, `Permissions-Policy`, `COOP`, and `COEP`.
- **Teleprompter-Only Mode (Mac & Windows Desktop App Exclusive):**
  - Available exclusively inside the native Electron desktop app (hidden in standard web browsers, which cannot block entire-screen capture).
  - Runs with zero webcam/microphone lock so Microsoft Teams, Zoom, Google Meet, or OBS can use your camera normally.
  - Enables OS-level screen-share invisibility (`win.setContentProtection(true)` — macOS `NSWindow.sharingType = .none` and Windows `WDA_EXCLUDEFROMCAPTURE`), **Always on Top** floating over full-screen presentations, and a **Compact** webcam-aligned strip mode.
- **Beamsplitter & Studio Controls:** Draggable/resizable lens-aligned prompter card, upper-third eye-line ticks, opacity (`0%–90%`), font size, line spacing, horizontal/vertical text flip for beamsplitter rigs, mirror video preview toggle (exported `.mp4` stays unmirrored), `Off / 3s / 5s` countdown ring, auto-hiding bottom dock, and an Instant Take Review Modal.

---

## Design Principles

The interface follows **Apple Flat Design (macOS / iPadOS Pro Camera HIG)** tailored for low-glare studio recording:

1. **Zero Glare Dark Canvas:** Uses pure obsidian `#000000` around the camera stage and flat `#161618` translucent surfaces with `1px` `rgba(255,255,255,0.10)` hairlines so the screen does not cast harsh light onto the speaker's face.
2. **Restrained Semantic Color:** Neutral grayscale chrome with strict functional accents—System Red (`#FF3B30`) exclusively for recording state/shutter, System Amber (`#FF9F0A`) for prompter cues and eye-line ticks, System Green (`#30D158`) for live audio/disk readiness, and System Blue (`#0A84FF`) for active switches.
3. **Lens-Aligned Ergonomics:** The prompter card anchors centered near the top edge directly under the webcam lens to keep eye movement natural, while the bottom control bar dims automatically 2 seconds after recording starts and wakes on mouse or keyboard activity.
4. **WYSIWYG Framing & Clean Export:** The live preview stage reflects the exact exported aspect ratio (`Native`, `16:9`, or `9:16`), and the teleprompter overlay and selfie preview mirror are never burned into the recorded `.mp4`.
5. **Zero-Jank 60fps Execution:** Per-frame animations (prompter scroll, progress bar, and Web Audio `AnalyserNode` VU segments) mutate DOM styles directly inside `requestAnimationFrame` rather than triggering React state reconciliations.

---

## Tech Stack

- **Framework:** React 19 + TypeScript 5.8 (`strict: true`)
- **Build Tool:** Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide React
- **MP4 Muxing (WebCodecs fallback):** `mp4-muxer`

---

## Project Structure

```text
teleprompter-studio/
├── public/
│   └── _headers                  # Cloudflare Pages Permissions-Policy & COOP/COEP headers
├── src/
│   ├── components/
│   │   ├── BottomDock.tsx        # Auto-hiding 5-control dock + Devices & Style popovers
│   │   ├── FramingGuides.tsx     # Apple Camera-style rule-of-thirds overlay
│   │   ├── LandingPage.tsx       # Zero-permission landing page (Pro features, Privacy, Free)
│   │   ├── OnboardingHint.tsx    # Dismissible 3-step studio quick tour
│   │   ├── PrivacyModal.tsx      # 100% offline guarantees & hardware/storage privacy controls
│   │   ├── PrompterCard.tsx      # Draggable/resizable lens-aligned prompter & countdown ring
│   │   ├── ReviewModal.tsx       # Instant MP4 playback, metadata, Download & Retake
│   │   ├── ScriptDrawer.tsx      # Slide-over multi-script editor & .txt/.md importer
│   │   ├── ShortcutsModal.tsx    # Keyboard shortcuts reference modal
│   │   ├── StudioPage.tsx        # Main teleprompter & 4K recording studio page
│   │   └── TopStatusPill.tsx     # Aspect segmented control, telemetry, mic VU meter & REC timer
│   ├── hooks/
│   │   ├── useLocalStorage.ts    # Persistent localStorage state hook
│   │   ├── useMediaStream.ts     # 4K camera probing, device switching & AnalyserNode setup
│   │   ├── useMp4Recorder.ts     # MediaRecorder MP4 + WebCodecs fallback + showSaveFilePicker
│   │   └── usePrompterScroll.ts  # 60fps requestAnimationFrame translate3d scroll controller
│   ├── types/studio.ts           # Shared TypeScript domain interfaces
│   ├── utils/
│   │   ├── croppedStream.ts      # Single-source-of-truth aspect crop & canvas capture pipeline
│   │   └── scriptParser.ts       # [CUE]/[PAUSE] & **bold** tokenizer, WPM & time estimators
│   ├── App.tsx                   # Main studio orchestrator & global keyboard shortcuts
│   ├── index.css                 # Flat dark studio base theme & slider styles
│   └── main.tsx                  # React root entry point
├── index.html
├── package.json
└── vite.config.ts
```

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause teleprompter scroll |
| `R` | Start / Stop MP4 recording |
| `↑` / `↓` | Adjust scroll speed live (`±5 WPM`) |
| `+` / `-` | Adjust font size (`±2px`) |
| `M` | Toggle horizontal prompter text flip (beamsplitter) |
| `0` | Reset scroll to top |
| `?` | Toggle keyboard shortcuts modal |
| `Esc` | Close active modal/panel or cancel countdown |

---

## How to Build & Run Locally

### Prerequisites

- **Node.js** `>= 20` and **npm** `>= 10`
- A modern browser (Chrome, Edge, Safari, or Firefox) over `localhost` or `HTTPS` (required by browser `getUserMedia` and WebCodecs APIs)

### Installation & Development

```bash
# Install dependencies
npm install

# Start the local Vite dev server (default: http://localhost:5173/)
npm run dev
```

### Typecheck & Production Build

```bash
# Run strict TypeScript check without emitting files
npm run typecheck

# Typecheck and bundle static assets into dist/
npm run build

# Preview the production dist/ build locally
npm run preview
```

---

## How to Build & Download Mac & Windows Desktop Apps

The desktop wrapper (`electron/main.cjs` + `electron/preload.cjs`) bundles the Vite build into native macOS (`.dmg`/`.zip`) and Windows (`.exe`) apps with OS-level capture protection (`setContentProtection(true)`), making the teleprompter window invisible to Teams, Zoom, Google Meet, and entire-screen capture.

### Direct Download URLs (via GitHub Releases)

Triggered automatically on `v*` tags or manually from the **Actions** tab via [`.github/workflows/release-desktop.yml`](.github/workflows/release-desktop.yml):

- **Latest Release Page:** `https://github.com/ishwardattmishra/teleprompter-studio/releases/latest`
- **macOS (Apple Silicon):** `https://github.com/ishwardattmishra/teleprompter-studio/releases/latest/download/Teleprompter-Studio-mac-arm64.dmg`
- **macOS (Intel):** `https://github.com/ishwardattmishra/teleprompter-studio/releases/latest/download/Teleprompter-Studio-mac-x64.dmg`
- **Windows (Installer):** `https://github.com/ishwardattmishra/teleprompter-studio/releases/latest/download/Teleprompter-Studio-Setup-win-x64.exe`
- **Windows (Portable):** `https://github.com/ishwardattmishra/teleprompter-studio/releases/latest/download/Teleprompter-Studio-Portable-win-x64.exe`

### Code Signing & Self-Signing Notes

- **Default (No Secrets Required):** GitHub Actions automatically applies **ad-hoc macOS self-signing** (via [`electron/afterPack.cjs`](electron/afterPack.cjs) with camera/mic entitlements) and an ephemeral **Windows self-signed Authenticode `.pfx`**. Note that self-signed builds still trigger macOS Gatekeeper (*Privacy & Security → Open Anyway*) and Windows SmartScreen (*More info → Run anyway*) on public machines.
- **Full Production Signing (Optional Secrets):** To eliminate Gatekeeper/SmartScreen prompts for public users, add these repository secrets and the workflow will use them automatically:
  - **macOS:** `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`
  - **Windows:** `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`

### Local Desktop Commands

```bash
# Run Electron desktop app against local Vite server (starts in Teleprompter-Only mode)
npm run dev:desktop

# Build macOS installer (.dmg / .zip in release/)
npm run build:mac

# Build Windows installer (.exe NSIS / portable in release/)
npm run build:win
```

---

## How to Deploy (Cloudflare Pages)

The project is pre-configured for static hosting on **Cloudflare Pages**, including [`public/_headers`](public/_headers) with:

```text
/*
  Permissions-Policy: camera=(self), microphone=(self)
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; img-src 'self' data: blob:; connect-src 'self';
  Referrer-Policy: no-referrer
```

### Option 1: Git Integration (Recommended)

1. Push this repository to GitHub.
2. In the **Cloudflare Dashboard**, go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Select your repository and use these build settings:
   - **Framework preset:** `Vite` (or `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Click **Save and Deploy**. Cloudflare automatically serves `dist/_headers` for camera/microphone permissions and cross-origin isolation.
5. *(SEO & AI Search)*: If you attach a custom domain, update the canonical URL in `index.html`, `public/robots.txt`, and `public/sitemap.xml` (`public/llms.txt` is also included for AI answer engines).

### Option 2: Direct CLI Deploy via Wrangler

```bash
npm run build
npx wrangler pages deploy dist --project-name=teleprompter-studio
```

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

---

## License (Zero Liability)

Released into the public domain under **[The Unlicense](LICENSE)** (`https://unlicense.org/`). You are free to use, copy, modify, publish, distribute, or host this software however you please, for any purpose—provided **"as is"** without warranty or liability of any kind.
