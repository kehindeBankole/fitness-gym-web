import { Title } from '@solidjs/meta';
import { RoleGuard } from '~/components/app/role-guard';
import { createMemo, createSignal, Loading, refresh, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { LoadingBlock, PageHeader, Panel } from '~/components/app/common';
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
import { useNavigate } from '@solidjs/router';
import {
  LocationEditor,
  LocationSummary,
  ResetLocationDialog,
} from '~/components/app/gym-location';
import { doorCodeSvg, getGym, rotateDoorCode } from '~/lib/data';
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
  const [editing, setEditing] = createSignal<false | 'edit' | 'name'>(false);
  const [resetting, setResetting] = createSignal(false);
  const navigate = useNavigate();
  const desktop = () => window.matchMedia('(min-width: 1024px)').matches;
  const startEdit = (focusName: boolean) => {
    if (!desktop()) return navigate(`/admin/door-code/location${focusName ? '?focus=name' : ''}`);
    setEditing(focusName ? 'name' : 'edit');
    document.getElementById('location')?.scrollIntoView({ behavior: 'smooth' });
  };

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
          <SetLocationBanner onSetLocation={() => startEdit(false)} />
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
          <div id="location" class="scroll-mt-6">
            <Panel title="Gym location">
              <LocationCard
                gym={gym()}
                editing={editing()}
                onEdit={startEdit}
                onCancel={() => setEditing(false)}
                onSaved={() => {
                  setEditing(false);
                  refresh(gym);
                }}
                onReset={() => setResetting(true)}
              />
            </Panel>
          </div>
          <ResetLocationDialog
            open={resetting()}
            onOpenChange={setResetting}
            onDone={() => {
              setEditing(false);
              refresh(gym);
            }}
          />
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

function LocationCard(props: {
  gym: Gym;
  editing: false | 'edit' | 'name';
  onEdit: (focusName: boolean) => void;
  onCancel: () => void;
  onSaved: () => void;
  onReset: () => void;
}) {
  const hasLocation = () => props.gym.lat != null && props.gym.lng != null;
  return (
    <Show
      when={!props.editing}
      fallback={
        <LocationEditor
          gym={props.gym}
          focusName={props.editing === 'name'}
          onCancel={props.onCancel}
          onSaved={props.onSaved}
        />
      }
    >
      <Show
        when={hasLocation()}
        fallback={
          <div class="grid justify-items-center gap-3 rounded-input border border-dashed border-border px-6 py-10 text-center">
            <span class="inline-flex size-12 items-center justify-center rounded-full bg-surface-muted">
              <Icon name="mapPin" class="size-6" />
            </span>
            <p class="font-medium">No location set</p>
            <p class="max-w-xs text-sm text-muted-foreground">
              Set where the entrance is so members can check in at the door.
            </p>
            <Button class="mt-1 h-12 rounded-full px-6" onClick={() => props.onEdit(false)}>
              Set location
            </Button>
          </div>
        }
      >
        <LocationSummary gym={props.gym} onChange={props.onEdit} onReset={props.onReset} />
      </Show>
    </Show>
  );
}

export default function DoorCode() {
  return (
    <RoleGuard roles={['admin']}>
      <DoorCodePage />
    </RoleGuard>
  );
}
