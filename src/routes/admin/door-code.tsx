import { Title } from '@solidjs/meta';
import { RoleGuard } from '~/components/app/role-guard';
import { createMemo, createSignal, Loading, refresh, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { Field, inputClass, LoadingBlock, PageHeader, Panel } from '~/components/app/common';
import { SetLocationBanner } from '~/components/app/set-location-banner';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog';
import { getPosition } from '~/lib/check-in/geolocation';
import { doorCodeSvg, getGym, rotateDoorCode, updateGym } from '~/lib/data';
import type { Gym } from '~/lib/data/types';
import { errorMessage } from '~/lib/format';
import { pageTitle } from '~/lib/gym';

function DoorCodePage() {
  const gym = createMemo(() => getGym());
  const svg = createMemo(async () => {
    void gym().doorCode.version;
    return (await doorCodeSvg()).text();
  });
  const [confirming, setConfirming] = createSignal(false);
  const scrollToLocation = () =>
    document.getElementById('location')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <>
      <Title>{pageTitle('Door code')}</Title>
      <PageHeader
        title="Door code"
        back={{ href: '/admin/more', label: 'More', phoneOnly: true }}
        description="The QR poster members scan at the entrance, and where check-in works."
      />
      <Loading fallback={<LoadingBlock />}>
        <Show when={!gym().checkInReady}>
          <SetLocationBanner onSetLocation={scrollToLocation} />
        </Show>
        <div class="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr]">
          <Panel title="Poster">
            <Poster name={gym().name} svg={svg()} />
            <p class="mt-4 text-sm text-muted-foreground">Code version {gym().doorCode.version}</p>
            <div class="mt-4 grid gap-2 sm:grid-cols-2">
              <Button
                class="h-12 gap-2 rounded-full"
                onClick={() => printPoster(gym().name, svg())}
              >
                <Icon name="printer" class="size-4" /> Print
              </Button>
              <Button
                variant="outline"
                class="h-12 gap-2 rounded-full"
                title="Opens the print dialog. Choose Save as PDF."
                onClick={() => printPoster(gym().name, svg())}
              >
                <Icon name="download" class="size-4" /> Download PDF
              </Button>
            </div>
            <Button
              variant="destructive"
              class="mt-2 h-12 w-full rounded-full"
              onClick={() => setConfirming(true)}
            >
              Void and make a new code
            </Button>
          </Panel>
          <LocationPanel gym={gym()} onSaved={() => refresh(gym)} />
        </div>
        <Dialog open={confirming()} onOpenChange={setConfirming}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Void the printed code?</DialogTitle>
              <DialogDescription>
                The poster on the door stops working at once. Members who scan it see “Code not
                recognised” until you print and put up the new one.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                class="h-12 rounded-full px-6"
                onClick={() => setConfirming(false)}
              >
                Keep current code
              </Button>
              <Button
                variant="destructive"
                class="h-12 rounded-full px-6"
                onClick={async () => {
                  try {
                    await rotateDoorCode();
                    setConfirming(false);
                    refresh(gym);
                    toast.success('New code made. Print it and replace the poster.');
                  } catch (err) {
                    toast.error(errorMessage(err));
                  }
                }}
              >
                Void and make new code
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Loading>
    </>
  );
}

const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

function Poster(props: { name: string; svg: string }) {
  return (
    <div class="grid aspect-[1/1.414] place-items-center rounded-input bg-white p-8 text-center text-primary ring-1 ring-border">
      <div class="grid justify-items-center gap-4">
        <p class="font-display text-3xl font-bold tracking-wide uppercase">{props.name}</p>
        <img src={svgDataUrl(props.svg)} alt="Door check-in QR code" class="size-56" />
        <p class="font-display text-4xl font-bold">Scan to check in</p>
        <p class="text-sm text-muted-foreground">
          Open your phone camera and point it at the code.
        </p>
      </div>
    </div>
  );
}

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

function printPoster(gymName: string, svg: string) {
  const name = escapeHtml(gymName);
  const w = window.open('', '_blank');
  if (!w) return void toast.error('Allow pop-ups to print the poster.');
  w.document.write(`<!doctype html><title>${name} door code</title>
<style>@page{size:A4;margin:0}body{margin:0;height:100vh;display:grid;place-items:center;font-family:'Barlow Condensed',system-ui,sans-serif;text-align:center;color:#111827}
h1{font-size:56px;margin:0 0 24px;text-transform:uppercase;letter-spacing:.04em}img{width:120mm;height:120mm}h2{font-size:72px;margin:24px 0 8px}p{font:18px system-ui;color:#6B7280}</style>
<div><h1>${name}</h1><img src="${svgDataUrl(svg)}" alt=""><h2>Scan to check in</h2><p>Open your phone camera and point it at the code.</p></div>`);
  w.document.close();
  w.onload = () => w.print();
}

const FALLBACK = { lat: 6.5244, lng: 3.3792 };

function LocationPanel(props: { gym: Gym; onSaved: () => void }) {
  const [lat, setLat] = createSignal<number | null>(() => props.gym.lat);
  const [lng, setLng] = createSignal<number | null>(() => props.gym.lng);
  const [radius, setRadius] = createSignal(() => props.gym.radiusM);
  const [locating, setLocating] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
  const center = () => ({ lat: lat() ?? FALLBACK.lat, lng: lng() ?? FALLBACK.lng });
  const mapUrl = () => {
    const d = 0.004;
    const c = center();
    const marker = lat() != null && lng() != null ? `&marker=${c.lat},${c.lng}` : '';
    return `https://www.openstreetmap.org/export/embed.html?bbox=${c.lng - d},${c.lat - d},${c.lng + d},${c.lat + d}&layer=mapnik${marker}`;
  };

  return (
    <div id="location" class="scroll-mt-6">
      <Panel title="Gym location">
        <div class="relative overflow-hidden rounded-input ring-1 ring-border">
          <iframe
            title="Map of the gym location"
            src={mapUrl()}
            class="aspect-[4/3] w-full"
            loading="lazy"
          />
          <Show when={lat() != null}>
            <span
              aria-hidden="true"
              class="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-success bg-success/15"
              style={{ width: `${((radius() * 2) / 890) * 100}%`, 'aspect-ratio': '1' }}
            />
          </Show>
        </div>
        <Button
          variant="outline"
          class="mt-3 h-12 w-full gap-2 rounded-full"
          disabled={locating()}
          onClick={async () => {
            setLocating(true);
            try {
              const p = await getPosition();
              setLat(p.lat);
              setLng(p.lng);
              toast.success(`Location found (±${p.accuracyM} m). Save to use it.`);
            } catch {
              toast.error(
                "Couldn't get your location. Allow location for this site and try again.",
              );
            } finally {
              setLocating(false);
            }
          }}
        >
          <Icon name="locate" class="size-4" />{' '}
          {locating() ? 'Finding you…' : 'Use my current location'}
        </Button>
        <div class="mt-4 grid grid-cols-2 gap-3">
          <Field label="Latitude" for="lat">
            <input
              id="lat"
              type="number"
              step="0.000001"
              min="-90"
              max="90"
              value={lat() ?? ''}
              onChange={(e) =>
                setLat(e.currentTarget.value === '' ? null : Number(e.currentTarget.value))
              }
              class={inputClass}
            />
          </Field>
          <Field label="Longitude" for="lng">
            <input
              id="lng"
              type="number"
              step="0.000001"
              min="-180"
              max="180"
              value={lng() ?? ''}
              onChange={(e) =>
                setLng(e.currentTarget.value === '' ? null : Number(e.currentTarget.value))
              }
              class={inputClass}
            />
          </Field>
        </div>
        <div class="mt-4">
          <label for="radius" class="flex justify-between text-[13px] leading-[18px] font-medium">
            Check-in radius <span class="tabular-nums">{radius()} m</span>
          </label>
          <input
            id="radius"
            type="range"
            min="50"
            max="300"
            step="10"
            value={radius()}
            onInput={(e) => setRadius(Number(e.currentTarget.value))}
            class="mt-3 w-full accent-primary"
          />
          <p class="mt-1 text-xs text-muted-foreground">
            Members must be within this distance of the entrance. 50 to 300 m.
          </p>
        </div>
        <Button
          class="mt-5 h-12 w-full rounded-full"
          disabled={saving() || lat() == null || lng() == null}
          onClick={async () => {
            const la = lat();
            const ln = lng();
            if (la == null || ln == null) return;
            setSaving(true);
            try {
              await updateGym({ lat: la, lng: ln, radiusM: radius() });
              toast.success('Location saved. Door check-in is on.');
              props.onSaved();
            } catch (err) {
              toast.error(errorMessage(err));
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving() ? 'Saving…' : 'Save location'}
        </Button>
      </Panel>
    </div>
  );
}

export default function DoorCode() {
  return (
    <RoleGuard roles={['admin']}>
      <DoorCodePage />
    </RoleGuard>
  );
}
