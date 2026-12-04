# Contributing to 4K Teleprompter Studio

Thank you for helping improve **4K Teleprompter Studio**! Please follow the setup, engineering, and design guidelines below so the studio stays fast, reliable, and 100% client-side.

---

## Getting Started

1. **Fork & clone** the repository:
   ```bash
   git clone https://github.com/ishwardattmishra/teleprompter-studio.git
   cd teleprompter-studio
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Create a feature branch:**
   ```bash
   git checkout -b feat/your-feature-name
   ```
4. **Run the dev server:**
   ```bash
   npm run dev
   ```

---

## Engineering Principles & Guardrails

1. **100% Client-Side Only:**
   - Do not introduce backend APIs, telemetry calls, external CDN runtime dependencies, or network fetches. All media capture, audio metering, and MP4 encoding must stay strictly inside the browser.
2. **Zero Per-Frame React State Updates:**
   - High-frequency animations (prompter scrolling in `src/hooks/usePrompterScroll.ts`, scroll progress bar, and Web Audio `AnalyserNode` meters in `src/components/TopStatusPill.tsx`) must run inside `requestAnimationFrame` and mutate DOM `style.transform` / `style.opacity` directly via refs. Never call `setState` at 60fps.
3. **WYSIWYG Preview & Recording Parity:**
   - Both the live camera stage (`src/App.tsx`) and the aspect-ratio crop pipeline (`src/utils/croppedStream.ts`) must derive geometry from `computeOutputCrop()` using true decoded `<video>` dimensions (`videoWidth × videoHeight`).
   - Always record the raw, unmirrored camera stream without burning in the teleprompter overlay or preview mirror transform.
4. **Browser Compatibility & Graceful Fallbacks:**
   - Preserve both the native `MediaRecorder` MP4 probing path and the WebCodecs (`VideoEncoder` + `AudioEncoder`) + `mp4-muxer` fallback in `src/hooks/useMp4Recorder.ts`.
   - Keep `window.showSaveFilePicker()` optional with clean fallback to in-memory `Blob` export, and ensure user-activation sensitive calls (such as `showSaveFilePicker`) execute before asynchronous countdown timers.
5. **Strict TypeScript:**
   - All code must pass `tsconfig.app.json` (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`) without `any` escapes.
6. **Cloudflare Pages Headers:**
   - Keep `public/_headers` intact so `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and `Cross-Origin-Embedder-Policy` ship in `dist/_headers`.

---

## UI & UX Guidelines

- Follow the **Apple Flat Design** dark studio aesthetic:
  - Canvas `#000000`, flat elevated panels `#161618`, secondary controls `#242426`, `1px` `rgba(255,255,255,0.10)` hairlines, no heavy neon glows.
  - Keep semantic accents consistent: `#FF3B30` (recording/stop), `#FF9F0A` (cues/eye-line), `#30D158` (audio/disk active), `#0A84FF` (active controls/switches).
- Any new keyboard shortcut added to `src/App.tsx` must:
  - Ignore events when focus is inside `<input>`, `<textarea>`, `<select>`, or `contentEditable` elements (except `Escape`).
  - Be documented in `src/components/ShortcutsModal.tsx` and `README.md`.

---

## Verification Before Opening a PR

Run both checks and confirm zero errors:

```bash
npm run typecheck
npm run build
```

If you modify camera probing, aspect-ratio cropping, MP4 encoding, or prompter scrolling, manually verify in the browser:
- `Native`, `16:9`, and `9:16` modes all frame and export MP4 files with matching orientation and resolution.
- `Mirror Video` flips only the live preview while keeping the exported `.mp4` unmirrored.
- `Flip Text H` / `Flip Text V` flip only the prompter reading viewport.
- Instant Review Modal plays back the exported `.mp4`, downloads cleanly, and `Retake` rewinds the script to the top.

---

## Commit & Pull Request Guidelines

- Use clear conventional commit messages (e.g., `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`).
- Keep PRs focused on a single concern and describe how you tested media capture/build changes.
