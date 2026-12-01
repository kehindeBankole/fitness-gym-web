import { createSignal, onSettled, Show } from 'solid-js';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { extractDoorCode } from '~/lib/check-in/door-code';

type BarcodeDetectorLike = {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
};
declare const BarcodeDetector:
  (new (opts: { formats: string[] }) => BarcodeDetectorLike) | undefined;

const NO_CAMERA =
  'Camera unavailable. Allow camera access, or scan the door QR with your phone camera.';
const NO_PICTURE =
  "The camera didn't start. Try again, or scan the door QR with your phone camera.";

type QrScannerProps = { onCode: (code: string) => void; onClose: () => void };

export function QrScanner(props: QrScannerProps) {
  let video!: HTMLVideoElement;
  const [error, setError] = createSignal<string | null>(null);

  let stopCurrent = () => {};

  function start() {
    stopCurrent();
    setError(null);
    let stopped = false;
    let stream: MediaStream | undefined;
    let stopDecoder = () => {};
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    let frames = 0;

    const stop = () => {
      stopped = true;
      clearTimeout(watchdog);
      stopDecoder();
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    };
    const fail = (message: string) => {
      if (stopped) return;
      stop();
      setError(message);
    };
    const found = (text: string) => {
      const code = extractDoorCode(text);
      if (code && !stopped) {
        stop();
        props.onCode(code);
      }
    };
    const canCountFrames = () =>
      typeof (video as { requestVideoFrameCallback?: unknown }).requestVideoFrameCallback ===
      'function';
    const countFrames = () => {
      if (stopped || !canCountFrames()) return;
      video.requestVideoFrameCallback(() => {
        frames++;
        countFrames();
      });
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        const track = stream.getVideoTracks()[0];
        track?.addEventListener('ended', () => fail(NO_PICTURE));

        video.muted = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.srcObject = stream;
        countFrames();
        await video.play().catch(() => undefined);

        watchdog = setTimeout(() => {
          const noFrames = canCountFrames() ? frames < 5 : video.paused;
          if (video.videoWidth === 0 || track?.muted || noFrames) fail(NO_PICTURE);
        }, 4000);

        if (typeof BarcodeDetector !== 'undefined') {
          const detector = new BarcodeDetector({ formats: ['qr_code'] });
          const timer = setInterval(async () => {
            if (video.readyState < 2) return;
            const codes = await detector.detect(video).catch(() => []);
            for (const c of codes) found(c.rawValue);
          }, 200);
          stopDecoder = () => clearInterval(timer);
        } else {
          const { BrowserQRCodeReader } = await import('@zxing/browser');
          if (stopped) return;
          const controls = await new BrowserQRCodeReader().decodeFromVideoElement(
            video,
            (result) => {
              if (result) found(result.getText());
            },
          );
          stopDecoder = () => controls.stop();
          if (stopped) controls.stop();
        }
      } catch {
        fail(NO_CAMERA);
      }
    })();

    stopCurrent = stop;
  }

  onSettled(() => {
    start();
    return () => stopCurrent();
  });

  return (
    <div class="fixed inset-0 z-50 flex flex-col bg-surface-inverse text-white">
      <div class="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
        <h1 class="font-display text-2xl font-bold">Scan the door code</h1>
        <Button
          variant="ghost"
          size="icon-lg"
          class="text-white hover:bg-white/10 hover:text-white"
          aria-label="Close scanner"
          onClick={() => props.onClose()}
        >
          <Icon name="x" class="size-6" />
        </Button>
      </div>
      <div class="relative flex-1">
        <video
          ref={video}
          class="absolute inset-0 size-full object-cover"
          autoplay
          muted
          playsinline
          aria-label="Camera view for scanning the door QR code"
        />
        <div aria-hidden="true" class="absolute inset-0 flex items-center justify-center">
          <div class="size-64 rounded-[28px] shadow-[0_0_0_100vmax_rgb(11_15_23/0.55)] ring-4 ring-lime" />
        </div>
      </div>
      <div class="px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
        <Show
          when={error()}
          fallback={<p class="text-white/80">Point your camera at the QR code by the entrance.</p>}
        >
          <p role="alert" class="text-white">
            {error()}
          </p>
          <Button
            variant="outline"
            class="mt-4 h-12 rounded-full border-white/30 bg-transparent px-6 text-white hover:bg-white/10 hover:text-white"
            onClick={() => start()}
          >
            Try again
          </Button>
        </Show>
      </div>
    </div>
  );
}
