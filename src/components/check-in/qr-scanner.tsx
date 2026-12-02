import QrScannerLib from 'qr-scanner';
import { createSignal, onSettled, Show } from 'solid-js';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { extractDoorCode } from '~/lib/check-in/door-code';

const NO_CAMERA =
  'Camera unavailable. Allow camera access, or scan the door QR with your phone camera.';
const NO_PICTURE = "The camera didn't start. Try again, or scan the door QR with your phone camera.";

type QrScannerProps = { onCode: (code: string) => void; onClose: () => void };

export function QrScanner(props: QrScannerProps) {
  let host!: HTMLDivElement;
  // Built with createElement: on iOS 26+ a <video> cloned from a <template> (how Solid renders
  // JSX) plays but never paints, so the camera shows black.
  const video = document.createElement('video');
  video.className = 'block h-full w-full object-cover';
  video.autoplay = true;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('aria-label', 'Camera view for scanning the door QR code');
  const [error, setError] = createSignal<string | null>(null);
  let stopCurrent = () => {};

  function start() {
    stopCurrent();
    setError(null);
    let stopped = false;
    let watchdog: ReturnType<typeof setTimeout> | undefined;

    const scanner = new QrScannerLib(
      video,
      (result) => {
        const code = extractDoorCode(result.data);
        if (code && !stopped) {
          stop();
          props.onCode(code);
        }
      },
      {
        preferredCamera: 'environment',
        maxScansPerSecond: 5,
        highlightScanRegion: false,
        highlightCodeOutline: false,
        returnDetailedScanResult: true,
      },
    );

    const stop = () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(watchdog);
      scanner.stop();
      scanner.destroy();
    };
    const fail = (message: string) => {
      if (stopped) return;
      stop();
      setError(message);
    };

    scanner
      .start()
      .then(() => {
        watchdog = setTimeout(() => {
          if (video.videoWidth === 0 || video.paused) fail(NO_PICTURE);
        }, 4000);
      })
      .catch(() => fail(NO_CAMERA));

    stopCurrent = stop;
  }

  onSettled(() => {
    host.append(video);
    start();
    return () => {
      stopCurrent();
      video.remove();
    };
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
      <div ref={host} class="min-h-0 flex-1 overflow-hidden bg-black" />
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
