import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowDownRight,
  ShieldCheck,
  WifiOff,
  HardDrive,
  Sliders,
} from 'lucide-react';
import { formatReadingEstimate, estimateReadingSeconds } from '../utils/scriptParser';

interface LandingPageProps {
  onStartRecording: () => void;
  onOpenTeleprompterOnly?: () => void;
}

const SPECIMEN_WORDS = 42;

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartRecording,
  onOpenTeleprompterOnly,
}) => {
  const [demoWpm, setDemoWpm] = useState<number>(135);
  const [demoAlign, setDemoAlign] = useState<'left' | 'center'>('left');
  const [demoFont, setDemoFont] = useState<'serif' | 'sans'>('serif');

  const demoSeconds = estimateReadingSeconds(SPECIMEN_WORDS, demoWpm);

  return (
    <div className="min-h-screen w-full bg-[#F7F5F0] text-[#1C1B18] selection:bg-[#D94426]/20 selection:text-[#1C1B18]">
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1C1B18]/10 bg-[#F7F5F0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D94426]" />
            <span className="font-display text-lg font-medium tracking-tight text-[#1C1B18]">
              Teleprompter Studio
            </span>
          </div>

          <nav className="hidden items-center gap-8 text-[13px] font-medium text-[#5C5850] sm:flex">
            <a href="#why-free" className="transition-colors hover:text-[#1C1B18]">
              Why It’s Free
            </a>
            <a href="#craft" className="transition-colors hover:text-[#1C1B18]">
              The Studio
            </a>
            <a href="#privacy" className="transition-colors hover:text-[#1C1B18]">
              Privacy
            </a>
            <a href="#faq" className="transition-colors hover:text-[#1C1B18]">
              FAQ
            </a>
          </nav>

          <button
            type="button"
            onClick={onStartRecording}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1C1B18] px-4 py-2 text-[13px] font-medium text-[#F7F5F0] transition-colors hover:bg-[#312F2A]"
          >
            <span className="h-2 w-2 rounded-full bg-[#D94426]" />
            <span>Open Studio</span>
          </button>
        </div>
      </header>

      <main>
      {/* Asymmetric Editorial Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-14 sm:pt-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <p className="font-mono-studio text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C5850]">
              100% Offline · Local 4K MP4 · Always Free
            </p>

            <h1 className="font-display mt-4 text-4xl font-normal leading-[1.08] tracking-[-0.02em] text-[#1C1B18] sm:text-5xl lg:text-[54px]">
              Speak to the lens, not the screen.
            </h1>

            <p className="mt-5 max-w-xl text-[16px] leading-[1.65] text-[#4E4A43]">
              A quiet, lens-aligned teleprompter and 4K MP4 recorder that lives entirely inside your browser. Write on warm paper, rehearse at your natural speaking pace, and export clean takes straight to your drive—with zero accounts, zero watermarks, and nothing sent to a server.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartRecording}
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#D94426] px-6 py-3 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#C1381C] active:translate-y-[0.5px]"
              >
                <span>Start Recording</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {onOpenTeleprompterOnly && (
                <button
                  type="button"
                  onClick={onOpenTeleprompterOnly}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#1C1B18]/18 bg-[#FCFBF8] px-5 py-3 text-sm font-medium text-[#1C1B18] transition-colors hover:bg-white"
                >
                  <span>Teleprompter Only</span>
                </button>
              )}

              <a
                href="#privacy"
                className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium text-[#4E4A43] underline decoration-[#1C1B18]/25 underline-offset-4 transition-colors hover:text-[#1C1B18] hover:decoration-[#1C1B18]"
              >
                <span>Privacy guarantees</span>
                <ArrowDownRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <p className="mt-4 text-xs text-[#736E65]">
              {onOpenTeleprompterOnly ? (
                'Use Teleprompter Only during Teams/Zoom calls without locking your webcam. Camera permission is only requested in recording mode.'
              ) : (
                <>
                  Camera and microphone access are only requested once you open the studio. Need an invisible Teleprompter-Only overlay for Teams/Zoom?{' '}
                  <a
                    href="https://github.com/ishwardattmishra/teleprompter-studio/releases/latest"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#1C1B18] underline decoration-[#1C1B18]/25 underline-offset-2 hover:decoration-[#1C1B18]"
                  >
                    Download the Mac / Windows app
                  </a>
                  .
                </>
              )}
            </p>
          </div>

          {/* Right Interactive Reading Specimen */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-[#1C1B18]/12 bg-[#1A1815] text-[#F4F1EA]">
              {/* Specimen Controls Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F1EA]/10 px-4 py-2.5 text-[11px]">
                <div className="flex items-center gap-2">
                  <Sliders className="h-3.5 w-3.5 text-[#A8A297]" />
                  <span className="font-medium text-[#D6D0C4]">Live Reading Specimen</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDemoFont((f) => (f === 'serif' ? 'sans' : 'serif'))}
                    className="rounded border border-[#F4F1EA]/15 px-2 py-0.5 text-[#D6D0C4] transition-colors hover:border-[#F4F1EA]/35 hover:text-white"
                  >
                    {demoFont === 'serif' ? 'Serif' : 'Sans'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoAlign((a) => (a === 'left' ? 'center' : 'left'))}
                    className="rounded border border-[#F4F1EA]/15 px-2 py-0.5 text-[#D6D0C4] transition-colors hover:border-[#F4F1EA]/35 hover:text-white"
                  >
                    {demoAlign === 'left' ? 'Left' : 'Center'}
                  </button>
                </div>
              </div>

              {/* Eye-line & Script Sample */}
              <div className="relative px-7 py-8 sm:px-9 sm:py-10">
                <div className="pointer-events-none absolute inset-x-0 top-[46%] flex items-center justify-between">
                  <span className="h-[2px] w-3 bg-[#D94426]" />
                  <span className="h-[2px] w-3 bg-[#D94426]" />
                </div>

                <div
                  className={`${
                    demoFont === 'serif' ? 'font-display' : 'font-ui'
                  } ${
                    demoAlign === 'left' ? 'text-left' : 'text-center'
                  } text-[21px] leading-[1.5] text-[#F4F1EA] sm:text-[23px]`}
                >
                  <div className="mb-3">
                    <span className="font-mono-studio inline-block rounded bg-[#A6681B]/25 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-[#F2B76B]">
                      [CUE · Look at lens]
                    </span>
                  </div>
                  <p>
                    Good tools stay out of your way. Every frame here encodes{' '}
                    <strong className="font-semibold text-white underline decoration-[#D94426] decoration-2 underline-offset-4">
                      directly on your machine
                    </strong>
                    , keeping your pacing steady and your footage private.
                  </p>
                </div>
              </div>

              {/* Interactive Pacing Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F1EA]/10 bg-[#141311] px-4 py-3 text-xs">
                <div className="flex items-center gap-2">
                  {[115, 135, 160].map((wpm) => (
                    <button
                      key={wpm}
                      type="button"
                      onClick={() => setDemoWpm(wpm)}
                      className={`rounded px-2 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                        demoWpm === wpm
                          ? 'bg-[#F4F1EA] text-[#1C1B18]'
                          : 'text-[#A8A297] hover:text-white'
                      }`}
                    >
                      {wpm} WPM
                    </button>
                  ))}
                </div>
                <span className="font-mono-studio text-[11px] tabular-nums text-[#D6D0C4]">
                  {SPECIMEN_WORDS} words · {formatReadingEstimate(demoSeconds)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Free & Private — Borderless 3-Column Typographic Ledger */}
      <section
        id="why-free"
        className="border-y border-[#1C1B18]/10 bg-[#EFECE5]"
      >
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 max-w-2xl">
            <p className="font-mono-studio text-[11px] uppercase tracking-[0.14em] text-[#5C5850]">
              Why It’s Free
            </p>
            <h2 className="font-display mt-2 text-3xl font-normal tracking-tight text-[#1C1B18]">
              Zero server bills means zero paywalls.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8 border-t border-[#1C1B18]/10 pt-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#1C1B18]/10">
            <div className="md:pr-8">
              <div className="font-display text-3xl text-[#1C1B18]">$0 forever</div>
              <h3 className="mt-2 text-sm font-semibold text-[#1C1B18]">
                No 720p caps or watermarks
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5850]">
                Cloud recording apps charge subscriptions to pay for server storage and transcoding. Because your browser does all the encoding locally, every pro feature stays unlocked for everyone.
              </p>
            </div>

            <div className="md:px-8">
              <div className="font-display text-3xl text-[#2E6F4E]">0 bytes sent</div>
              <h3 className="mt-2 text-sm font-semibold text-[#1C1B18]">
                Nothing leaves your computer
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5850]">
                Hardware H.264 MP4 recording, WebCodecs fallback, audio metering, and script storage stay strictly inside your browser tab—or stream straight to your disk.
              </p>
            </div>

            <div className="md:pl-8">
              <div className="font-display text-3xl text-[#D94426]">0 accounts</div>
              <h3 className="mt-2 text-sm font-semibold text-[#1C1B18]">
                Open, write, and press record
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5850]">
                No login walls, no tracking cookies, and no onboarding friction. Your scripts save only on your own device—and you can turn off auto-saving anytime on shared computers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Crafted Studio Capabilities — Clean Editorial Two-Column Breakdown */}
      <section id="craft" className="mx-auto max-w-6xl px-6 py-18">
        <div className="mb-12 max-w-2xl">
          <p className="font-mono-studio text-[11px] uppercase tracking-[0.14em] text-[#5C5850]">
            The Studio
          </p>
          <h2 className="font-display mt-2 text-3xl font-normal tracking-tight text-[#1C1B18]">
            Designed separately for writing, reading, and recording.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Column 1: Prompter & Writing */}
          <div>
            <h3 className="border-b border-[#1C1B18]/15 pb-3 font-display text-xl text-[#1C1B18]">
              Calm Teleprompter &amp; Script Paper
            </h3>
            <dl className="divide-y divide-[#1C1B18]/10">
              <div className="py-4">
                <dt className="text-sm font-semibold text-[#1C1B18]">
                  60fps GPU-driven scroll
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#5C5850]">
                  Powered by requestAnimationFrame and hardware translate3d transforms so lines glide smoothly without frame jitter at any reading speed.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-sm font-semibold text-[#1C1B18]">
                  Reader-first typography controls
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#5C5850]">
                  Choose Sans, Editorial Serif, or Mono typefaces, left or centered alignment, comfortable margins, line spacing, font size, and background opacity.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-sm font-semibold text-[#1C1B18]">
                  Cues excluded from timing math
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#5C5850]">
                  Wrap stage directions like [PAUSE] or [CUE: smile] in brackets and emphasize key phrases in bold—your WPM estimate counts only spoken words.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-sm font-semibold text-[#1C1B18]">
                  Lens alignment &amp; beamsplitter flip
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#5C5850]">
                  Positioned right below your webcam lens by default, draggable and resizable anywhere, with horizontal and vertical text flip for glass rigs.
                </dd>
              </div>
            </dl>
          </div>

          {/* Column 2: 4K Capture & MP4 Pipeline */}
          <div>
            <h3 className="border-b border-[#1C1B18]/15 pb-3 font-display text-xl text-[#1C1B18]">
              Browser-Native 4K MP4 Capture
            </h3>
            <dl className="divide-y divide-[#1C1B18]/10">
              <div className="py-4">
                <dt className="text-sm font-semibold text-[#1C1B18]">
                  True 4K hardware probing
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#5C5850]">
                  Probes up to 3840×2160 at 60fps with explicit aspect-ratio negotiation and live Web Audio microphone metering before you hit record.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-sm font-semibold text-[#1C1B18]">
                  Native MP4 + WebCodecs fallback
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#5C5850]">
                  Probes hardware H.264/AAC MediaRecorder first and falls back to client-side WebCodecs + mp4-muxer, scaling bitrate up to 40 Mbps in 4K.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-sm font-semibold text-[#1C1B18]">
                  True 16:9, 9:16 &amp; Native output
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#5C5850]">
                  Frame cleanly for YouTube landscape or vertical Reels and Shorts. What you see inside the frame matches your exported MP4 without burning in the script.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-sm font-semibold text-[#1C1B18]">
                  Direct-to-disk streaming &amp; instant retake
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#5C5850]">
                  Stream long 4K takes straight to disk via the File System Access API, review playback immediately, download, or click Retake to rewind to the top.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Privacy & Offline Architecture */}
      <section
        id="privacy"
        className="border-t border-[#1C1B18]/10 bg-[#EFECE5] py-16"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono-studio text-[11px] uppercase tracking-[0.14em] text-[#2E6F4E]">
                Privacy &amp; Offline Architecture
              </p>
              <h2 className="font-display mt-2 text-3xl font-normal tracking-tight text-[#1C1B18]">
                Verifiably offline. Nothing to hide.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5C5850]">
                Once loaded, you can switch off Wi-Fi completely and continue editing, rehearsing, and exporting 4K MP4 takes. Production headers enforce strict isolation so no third-party connections can run.
              </p>
              <button
                type="button"
                onClick={onStartRecording}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1C1B18] px-5 py-2.5 text-xs font-medium text-[#F7F5F0] transition-colors hover:bg-[#312F2A]"
              >
                <span>Open Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[#1C1B18]/10 border-t border-[#1C1B18]/10 lg:col-span-7 lg:border-t-0">
              <div className="flex items-start gap-3.5 py-4 lg:pt-0">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6F4E]" />
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1B18]">
                    Strict Content-Security-Policy
                  </h3>
                  <p className="mt-1 text-sm text-[#5C5850]">
                    Production deployments ship with <span className="font-mono-studio text-xs">connect-src &apos;self&apos;</span> and <span className="font-mono-studio text-xs">Referrer-Policy: no-referrer</span>, eliminating external analytics, pixels, or outbound API requests.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-4">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[#1C1B18]" />
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1B18]">
                    Hardware Camera &amp; Microphone Kill-Switch
                  </h3>
                  <p className="mt-1 text-sm text-[#5C5850]">
                    Turn off your camera and microphone LEDs directly from the studio Privacy Center while writing or reviewing takes, and resume in one click.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-4">
                <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#D94426]" />
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1B18]">
                    Private Session &amp; Instant Reset
                  </h3>
                  <p className="mt-1 text-sm text-[#5C5850]">
                    Using a shared computer? Turn on Private Session so nothing you write is saved after you close the tab, or erase all saved scripts and settings in one click.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions (aligned with JSON-LD FAQPage) */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="border-t border-[#1C1B18]/10 bg-[#F7F5F0] py-16"
      >
        <div className="mx-auto max-w-4xl px-6">
          <p className="font-mono-studio text-[11px] uppercase tracking-[0.14em] text-[#5C5850]">
            Questions &amp; Answers
          </p>
          <h2
            id="faq-heading"
            className="font-display mt-2 text-3xl font-normal tracking-tight text-[#1C1B18]"
          >
            Common questions before your first take.
          </h2>

          <div className="mt-8 divide-y divide-[#1C1B18]/10 border-y border-[#1C1B18]/10">
            {[
              {
                q: 'Is Teleprompter Studio really 100% free with no watermarks?',
                a: 'Yes. Every feature—including 4K MP4 export, unlimited scripts, beamsplitter mirroring, and direct-to-disk streaming—is completely free with no watermarks, subscriptions, or time limits because your own browser performs all video encoding locally.',
              },
              {
                q: 'Does my video or script ever get uploaded to a server?',
                a: 'No. Camera capture, microphone metering, teleprompter scrolling, and MP4 encoding happen 100% locally in your browser. Zero bytes of video, audio, or script text leave your device.',
              },
              {
                q: 'Does Teleprompter Studio work offline?',
                a: 'Yes. Once the page loads, you can disconnect Wi-Fi completely and continue editing scripts, rehearsing, and recording 4K MP4 videos.',
              },
              {
                q: 'Does the exported MP4 show the teleprompter text?',
                a: 'No. The recorder captures only your raw, unmirrored camera feed. Your teleprompter script, cues, framing guides, and mirror preview never appear in the exported MP4 file.',
              },
              {
                q: 'What browsers and aspect ratios are supported?',
                a: 'Teleprompter Studio runs on modern Chrome, Edge, Safari, and Firefox using native MP4 MediaRecorder or a built-in WebCodecs plus mp4-muxer fallback, supporting Native, 16:9 landscape, and 9:16 vertical recording.',
              },
            ].map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#1C1B18]">
                  <span>{item.q}</span>
                  <span className="font-mono-studio text-base font-normal text-[#5C5850] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2.5 pr-6 text-sm leading-relaxed text-[#5C5850]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
      </main>

      {/* Quiet Editorial Footer & Zero-Liability License */}
      <footer className="border-t border-[#1C1B18]/10 bg-[#F7F5F0] py-12">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="font-display text-xl text-[#1C1B18]">
                Ready for a clean take?
              </div>
              <p className="mt-1 text-xs text-[#5C5850]">
                100% browser-based · Zero backend · Free forever
              </p>
            </div>

            <button
              type="button"
              onClick={onStartRecording}
              className="inline-flex items-center gap-2.5 rounded-lg bg-[#D94426] px-6 py-3 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#C1381C]"
            >
              <span className="h-2 w-2 rounded-full bg-white" />
              <span>Launch Teleprompter Studio</span>
            </button>
          </div>

          <div
            id="license"
            className="mt-10 border-t border-[#1C1B18]/10 pt-6 text-xs leading-relaxed text-[#5C5850]"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p>
                <span className="font-semibold text-[#1C1B18]">
                  Public Domain (The Unlicense) · Zero Liability:
                </span>{' '}
                Use, copy, modify, or host this software however you please, for personal or commercial use. Provided “as is” with no warranty and no liability of any kind.
              </p>
              <a
                href="https://unlicense.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-medium text-[#1C1B18] underline decoration-[#1C1B18]/25 underline-offset-4 hover:decoration-[#1C1B18]"
              >
                unlicense.org
              </a>
            </div>

            <details className="mt-3">
              <summary className="cursor-pointer select-none text-[11px] font-medium text-[#736E65] hover:text-[#1C1B18]">
                Read full zero-liability disclaimer
              </summary>
              <p className="mt-2 max-w-4xl text-[11px] leading-relaxed text-[#736E65]">
                This is free and unencumbered software released into the public domain under The Unlicense. Anyone is free to copy, modify, publish, use, compile, sell, or distribute this software for any purpose, commercial or non-commercial, and by any means. THE SOFTWARE IS PROVIDED &ldquo;AS IS&rdquo;, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
              </p>
            </details>
          </div>
        </div>
      </footer>
    </div>
  );
};
