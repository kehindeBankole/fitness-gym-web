import { createSignal, onSettled, Show } from 'solid-js';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { extractDoorCode } from '~/lib/check-in/door-code';

type BarcodeDetectorLike = {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
};
declare const BarcodeDetector:
  (new (opts: { formats: string[] }) => BarcodeDetectorLike) | undefined;

type QrScannerProps = { onCode: (code: string) => void; onClose: () => void };

export function QrScanner(props: QrScannerProps) {
  let video!: HTMLVideoElement;
  const [error, setError] = createSignal<string | null>(null);

  onSettled(() => {
    let stopped = false;
    let stop = () => {};
    const found = (text: string) => {
      const code = extractDoorCode(text);
      if (code && !stopped) {
        stopped = true;
        stop();
        props.onCode(code);
      }
    };

    (async () => {
      try {
        if (typeof BarcodeDetector !== 'undefined') {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
          });
          video.srcObject = stream;
          await video.play();
          const detector = new BarcodeDetector({ formats: ['qr_code'] });
          const timer = setInterval(async () => {
            const codes = await detector.detect(video).catch(() => []);
            for (const c of codes) found(c.rawValue);
          }, 200);
          stop = () => {
            clearInterval(timer);
            stream.getTracks().forEach((t) => t.stop());
          };
        } else {
          const { BrowserQRCodeReader } = await import('@zxing/browser');
          const controls = await new BrowserQRCodeReader().decodeFromConstraints(
            { video: { facingMode: 'environment' } },
            video,
            (result) => {
              if (result) found(result.getText());
            },
          );
          stop = () => controls.stop();
        }
        if (stopped) stop();
      } catch {
        setError(
          'Camera unavailable. Allow camera access, or scan the door QR with your phone camera.',
        );
      }
    })();

    return () => {
      stopped = true;
      stop();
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
      <div class="relative flex-1">
        <video
          ref={video}
          class="absolute inset-0 size-full object-cover"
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
        </Show>
      </div>
    </div>
  );
}
