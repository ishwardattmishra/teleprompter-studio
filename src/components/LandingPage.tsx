import React from 'react';
import {
  Video,
  ShieldCheck,
  WifiOff,
  ServerOff,
  HardDrive,
  Gauge,
  Crop,
  FlipHorizontal2,
  Film,
  ArrowRight,
  Lock,
  Sparkles,
  CheckCircle2,
  EyeOff,
  VideoOff,
} from 'lucide-react';

interface LandingPageProps {
  onStartRecording: () => void;
}

const PRO_FEATURES = [
  {
    icon: Video,
    color: 'text-[#0A84FF]',
    title: 'True 4K @ 60fps Capture',
    description:
      'Probes hardware capabilities up to 3840×2160 with live resolution/FPS telemetry, aspect negotiation, and instant camera/mic switching.',
  },
  {
    icon: Film,
    color: 'text-[#FF3B30]',
    title: 'Native MP4 + WebCodecs Engine',
    description:
      'Records hardware H.264/AAC .mp4 (40 Mbps for 4K, 16 Mbps for 1080p) with an automatic WebCodecs + mp4-muxer fallback.',
  },
  {
    icon: Crop,
    color: 'text-[#FF9F0A]',
    title: 'WYSIWYG Native, 16:9 & 9:16',
    description:
      'Switch effortlessly between landscape YouTube and vertical Shorts/Reels framing. What you frame onscreen matches the exported .mp4 1:1.',
  },
  {
    icon: Gauge,
    color: 'text-[#30D158]',
    title: '60fps GPU Prompter Scroll',
    description:
      'Driven by requestAnimationFrame + translate3d for zero-stutter pacing. Includes WPM speed, reading timer, [CUE]/[PAUSE] pills, and **bold** emphasis.',
  },
  {
    icon: FlipHorizontal2,
    color: 'text-[#0A84FF]',
    title: 'Lens-Aligned & Beamsplitter Ready',
    description:
      'Draggable, resizable card anchored below your webcam lens with eye-line ticks, 0–90% opacity, H/V text flip, and unburned selfie preview mirror.',
  },
  {
    icon: HardDrive,
    color: 'text-[#30D158]',
    title: 'Direct-to-Disk 4K Streaming',
    description:
      'Stream long 4K takes straight to a local .mp4 file via showSaveFilePicker() without filling RAM, then review, download, or Retake with auto-rewind.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onStartRecording }) => {
  return (
    <div className="min-h-screen w-full bg-black text-[#F5F5F7]">
      {/* Flat Apple-Style Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-black/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#161618]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#FF3B30]" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">
              4K Teleprompter Studio
            </span>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-medium text-[#98989D] sm:flex">
            <a href="#why-free" className="transition-colors hover:text-white">
              Why It’s Free
            </a>
            <a href="#pro-features" className="transition-colors hover:text-white">
              Pro Features
            </a>
            <a href="#privacy" className="transition-colors hover:text-white">
              Privacy & Offline
            </a>
          </nav>

          <button
            type="button"
            onClick={onStartRecording}
            className="inline-flex items-center gap-2 rounded-full bg-[#FF3B30] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#FF3B30]/90"
          >
            <span className="h-2 w-2 rounded-full bg-white" />
            <span>Record Now</span>
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-5xl px-5 pb-16 pt-16 text-center sm:pt-24">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#30D158]/30 bg-[#30D158]/10 px-3.5 py-1 text-xs font-medium text-[#30D158]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>100% Offline · Zero Server Uploads · Free Forever</span>
        </div>

        <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-6xl sm:leading-[1.06]">
          Pro 4K Teleprompter &amp; MP4 Studio.{' '}
          <span className="text-[#98989D]">Zero Cloud. Zero Cost.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#98989D] sm:text-lg">
          Deliver natural, lens-aligned takes while recording hardware-accelerated 4K `.mp4` video directly inside your browser. No sign-ups, no watermarks, no subscriptions—even with your Wi-Fi turned off.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartRecording}
            className="inline-flex items-center gap-2.5 rounded-full bg-[#FF3B30] px-7 py-3.5 text-sm font-semibold text-white transition-transform hover:bg-[#FF3B30]/90 active:scale-[0.98]"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-white" />
            <span>Start Recording</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <a
            href="#privacy"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#161618] px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#242426]"
          >
            <Lock className="h-4 w-4 text-[#30D158]" />
            <span>How Privacy Works</span>
          </a>
        </div>

        <p className="mt-4 text-xs text-[#636366]">
          Camera &amp; microphone permission is only requested after you enter the studio.
        </p>

        {/* Flat Apple Studio Preview Frame */}
        <div className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-[#161618]">
          {/* Simulated Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5 text-[11px]">
            <div className="flex items-center gap-1 rounded-full bg-[#242426] p-0.5">
              <span className="rounded-full px-2.5 py-0.5 text-[#98989D]">Native</span>
              <span className="rounded-full bg-[#3A3A3C] px-2.5 py-0.5 font-medium text-white">
                16:9
              </span>
              <span className="rounded-full px-2.5 py-0.5 text-[#98989D]">9:16</span>
            </div>

            <div className="flex items-center gap-2 text-[#E5E5EA] tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-[#30D158]" />
              <span>4K · 3840×2160 · 60fps</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-full bg-[#30D158]/15 px-2.5 py-0.5 font-medium text-[#30D158]">
              <ShieldCheck className="h-3 w-3" />
              <span>100% Local</span>
            </div>
          </div>

          {/* Simulated Lens-Aligned Prompter Canvas */}
          <div className="relative flex flex-col items-center justify-between bg-[#0B0B0D] px-6 py-8 sm:py-10">
            <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#18181B]/90 p-5 text-center">
              <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2 text-[11px] text-[#98989D]">
                <span>34px</span>
                <span className="font-medium text-[#FF9F0A]">135 WPM · ~33s</span>
                <span>Ready</span>
              </div>
              <div className="mb-2 inline-block rounded-md bg-[#FF9F0A]/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#FF9F0A]">
                [CUE: Look directly into the lens]
              </div>
              <p className="text-lg font-medium leading-snug text-white sm:text-xl">
                Everything encodes{' '}
                <span className="font-bold underline decoration-[#FF9F0A] decoration-2 underline-offset-4">
                  100% locally
                </span>{' '}
                inside your browser—zero uploads, zero limits.
              </p>
            </div>

            {/* Simulated Apple Shutter Dock */}
            <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-white/10 bg-[#161618] px-4 py-1.5 text-xs text-[#E5E5EA]">
              <span>Scripts</span>
              <span className="text-[#636366]">·</span>
              <span>Devices</span>
              <button
                type="button"
                onClick={onStartRecording}
                aria-label="Open Studio to Record"
                className="mx-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white transition-transform hover:scale-105"
              >
                <span className="h-5 w-5 rounded-full bg-[#FF3B30]" />
              </button>
              <span>Style</span>
              <span className="text-[#636366]">·</span>
              <span>3s</span>
            </div>
          </div>
        </div>
      </section>

      {/* Why It's 100% Free Forever */}
      <section
        id="why-free"
        className="border-y border-white/[0.08] bg-[#0B0B0D] py-16"
      >
        <div className="mx-auto max-w-5xl px-5">
          <div className="mb-10 text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0A84FF]">
              Transparent Economics
            </span>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Why All Pro Features Are 100% Free
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#98989D]">
              Most teleprompter apps charge monthly subscriptions because they upload, store, and transcode your video on cloud servers. We run 100% on your hardware—so our server compute cost is zero.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#161618] p-6">
              <div className="mb-3 text-2xl font-semibold tabular-nums text-white">
                $0 Forever
              </div>
              <h3 className="text-sm font-semibold text-white">
                No Paywalls or Watermarks
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#98989D]">
                Full 4K export, unlimited scripts, unlimited recording length, beamsplitter mirroring, and direct-to-disk streaming are unlocked for everyone from day one.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#161618] p-6">
              <div className="mb-3 text-2xl font-semibold tabular-nums text-[#30D158]">
                0 Bytes Sent
              </div>
              <h3 className="text-sm font-semibold text-white">
                Zero Server Processing
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#98989D]">
                Your browser encodes H.264/AAC `.mp4` locally using `MediaRecorder` or `WebCodecs` + `mp4-muxer`. Nothing is uploaded—not a single frame or script line.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#161618] p-6">
              <div className="mb-3 text-2xl font-semibold tabular-nums text-[#0A84FF]">
                0 Accounts
              </div>
              <h3 className="text-sm font-semibold text-white">
                Instant Studio Access
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#98989D]">
                No email sign-up, no tracking cookies, and no third-party analytics. Scripts stay in your browser’s `localStorage` or run strictly in RAM in Ephemeral mode.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pro Features Grid */}
      <section id="pro-features" className="mx-auto max-w-5xl px-5 py-16">
        <div className="mb-10 text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#FF9F0A]">
            Built for Creators &amp; Engineers
          </span>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Every Pro Studio Feature Included
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRO_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-white/10 bg-[#161618] p-5"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#242426]">
                  <Icon className={`h-4 w-4 ${feat.color}`} />
                </div>
                <h3 className="text-sm font-semibold text-white">{feat.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#98989D]">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy & Offline Architecture Section */}
      <section
        id="privacy"
        className="border-t border-white/[0.08] bg-[#0B0B0D] py-16"
      >
        <div className="mx-auto max-w-5xl px-5">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
            <div>
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#30D158]/15 px-3 py-1 text-xs font-medium text-[#30D158]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Privacy by Architecture</span>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                100% Offline. Verifiable in Your Network Tab.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#98989D]">
                Once the page loads, you can switch off Wi-Fi completely and continue editing scripts, metering your microphone, and exporting 4K `.mp4` videos. Production builds enforce a strict `Content-Security-Policy` (`connect-src 'self'`) and `Referrer-Policy: no-referrer`.
              </p>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={onStartRecording}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0A84FF] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A84FF]/90"
                >
                  <span>Enter Studio &amp; Record</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-[#161618] text-xs">
              <div className="flex items-start gap-3 p-4">
                <ServerOff className="mt-0.5 h-4 w-4 shrink-0 text-[#30D158]" />
                <div>
                  <div className="font-semibold text-white">
                    No External API Calls or Analytics
                  </div>
                  <p className="mt-0.5 leading-relaxed text-[#98989D]">
                    Zero third-party scripts, pixels, or telemetry. Everything executes inside your local browser sandbox.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4">
                <VideoOff className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9F0A]" />
                <div>
                  <div className="font-semibold text-white">
                    Hardware Camera &amp; Mic Kill-Switch
                  </div>
                  <p className="mt-0.5 leading-relaxed text-[#98989D]">
                    Stop all camera and microphone tracks anytime inside the studio Privacy Center—turning off hardware indicator LEDs while you rehearse.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4">
                <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#0A84FF]" />
                <div>
                  <div className="font-semibold text-white">
                    Ephemeral Mode &amp; One-Click Data Wipe
                  </div>
                  <p className="mt-0.5 leading-relaxed text-[#98989D]">
                    Disable `localStorage` persistence on shared computers or erase all saved scripts and settings in one click.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[#30D158]" />
                <div>
                  <div className="font-semibold text-white">
                    Clean Unburned Exports
                  </div>
                  <p className="mt-0.5 leading-relaxed text-[#98989D]">
                    Your `.mp4` records only the raw unmirrored camera stream—never your teleprompter overlay, cues, or framing gridlines.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA & Footer */}
      <section className="border-t border-white/[0.08] py-14 text-center">
        <div className="mx-auto max-w-3xl px-5">
          <div className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#98989D]">
            <Sparkles className="h-3.5 w-3.5 text-[#FF9F0A]" />
            <span>Ready in under 3 seconds</span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Nail Your Next Take Privately.
          </h2>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartRecording}
              className="inline-flex items-center gap-2.5 rounded-full bg-[#FF3B30] px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#FF3B30]/90"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
              <span>Launch Teleprompter &amp; Record</span>
            </button>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#636366]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-[#30D158]" /> 100% Client-Side
            </span>
            <span>·</span>
            <span>Zero Backend</span>
            <span>·</span>
            <span>Free Forever</span>
          </div>
        </div>
      </section>
    </div>
  );
};
