import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createEffect, createSignal, For, onSettled, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { Field, inputClass } from '~/components/app/common';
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
import { ApiError } from '~/lib/api';
import {
  resetGymLocation,
  reversePlace,
  searchPlaces,
  updateGym,
  type PlaceResult,
} from '~/lib/data';
import type { Gym } from '~/lib/data/types';
import { errorMessage } from '~/lib/format';
import { cn } from '~/lib/utils';

const FALLBACK = { lat: 6.5244, lng: 3.3792 };
const NAME_MAX = 200;

export const coords = (lat: number, lng: number) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

const pinIcon = L.divIcon({
  className: '',
  html: '<span class="gym-pin"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

export function LocationMap(props: {
  lat: number | null;
  lng: number | null;
  radiusM: number;
  editable?: boolean;
  onMove?: (lat: number, lng: number) => void;
  class?: string;
}) {
  let el!: HTMLDivElement;
  let map: L.Map | undefined;
  let marker: L.Marker | undefined;
  let circle: L.Circle | undefined;

  const sync = (lat: number | null, lng: number | null, radius: number) => {
    if (!map) return;
    if (lat == null || lng == null) {
      marker?.remove();
      circle?.remove();
      marker = circle = undefined;
      return;
    }
    const at = L.latLng(lat, lng);
    if (!marker) {
      marker = L.marker(at, { icon: pinIcon, draggable: !!props.editable, keyboard: false });
      marker.on('dragend', () => {
        const p = marker!.getLatLng();
        props.onMove?.(p.lat, p.lng);
      });
      marker.addTo(map);
      circle = L.circle(at, {
        radius,
        color: '#16A34A',
        weight: 2,
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);
    } else {
      marker.setLatLng(at);
      circle!.setLatLng(at).setRadius(radius);
    }
    if (!map.getBounds().pad(-0.2).contains(at)) map.panTo(at);
  };

  onSettled(() => {
    const start = props.lat != null && props.lng != null ? props : FALLBACK;
    map = L.map(el, { zoomControl: true, attributionControl: false, scrollWheelZoom: false });
    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);
    map.setView([start.lat!, start.lng!], props.lat != null ? 17 : 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
    }).addTo(map);
    if (props.editable) map.on('click', (e) => props.onMove?.(e.latlng.lat, e.latlng.lng));
    sync(props.lat, props.lng, props.radiusM);
    const ro = new ResizeObserver(() => map?.invalidateSize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      map?.remove();
      map = undefined;
    };
  });

  createEffect(
    () => [props.lat, props.lng, props.radiusM] as const,
    ([lat, lng, radius]) => sync(lat, lng, radius),
  );

  return (
    <div
      ref={el}
      role="region"
      aria-label={
        props.editable ? 'Map. Drag the pin to the gym entrance.' : 'Map of the gym location'
      }
      class={cn(
        'aspect-[4/3] w-full overflow-hidden rounded-input ring-1 ring-border',
        props.class,
      )}
    />
  );
}

type Place = PlaceResult;

const MIN_QUERY = 3;

function PlaceSearch(props: { near: { lat: number; lng: number }; onPick: (p: Place) => void }) {
  const [query, setQuery] = createSignal('');
  const [results, setResults] = createSignal<Place[]>([]);
  const [open, setOpen] = createSignal(false);
  const [active, setActive] = createSignal(-1);
  const [state, setState] = createSignal<'idle' | 'loading' | 'done' | 'unavailable'>('idle');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let lastQuery = '';

  async function run(q: string) {
    clearTimeout(timer);
    if (q.length < MIN_QUERY || q === lastQuery) return;
    controller?.abort();
    controller = new AbortController();
    lastQuery = q;
    setState('loading');
    try {
      const places = await searchPlaces(q, props.near, controller.signal);
      setResults(places);
      setActive(-1);
      setState('done');
      setOpen(true);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      lastQuery = '';
      setResults([]);
      setState(err instanceof ApiError && err.status !== 503 ? 'idle' : 'unavailable');
      if (err instanceof ApiError && err.status !== 503) toast.error(errorMessage(err));
    }
  }

  function onType(value: string) {
    setQuery(value);
    clearTimeout(timer);
    const q = value.trim();
    if (q.length < MIN_QUERY) {
      controller?.abort();
      lastQuery = '';
      setResults([]);
      setOpen(false);
      setState('idle');
      return;
    }
    timer = setTimeout(() => void run(q), 400);
  }

  const pick = (p: Place) => {
    setQuery(p.name);
    lastQuery = p.name;
    setOpen(false);
    props.onPick(p);
  };

  const hint = () => {
    const q = query().trim();
    if (q && q.length < MIN_QUERY) return 'Type at least 3 characters.';
    if (state() === 'unavailable')
      return "Search isn't available right now. Type the address instead.";
    if (state() === 'done' && !results().length)
      return 'No places found. Type the address in Location name instead.';
    return null;
  };

  return (
    <div class="relative">
      <label for="place-search" class="sr-only">
        Search for a place
      </label>
      <Icon
        name="search"
        class="pointer-events-none absolute top-6 left-4 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        id="place-search"
        type="search"
        role="combobox"
        autocomplete="off"
        placeholder="Search for a place"
        aria-autocomplete="list"
        aria-controls="place-results"
        aria-expanded={open() && results().length > 0 ? 'true' : 'false'}
        aria-activedescendant={open() && active() >= 0 ? `place-${active()}` : undefined}
        aria-describedby={hint() ? 'place-hint' : undefined}
        value={query()}
        onInput={(e) => onType(e.currentTarget.value)}
        onFocus={() => results().length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          const n = results().length;
          if (e.key === 'ArrowDown' && n) {
            e.preventDefault();
            setOpen(true);
            setActive((i) => (i + 1) % n);
          } else if (e.key === 'ArrowUp' && n) {
            e.preventDefault();
            setActive((i) => (i - 1 + n) % n);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            if (open() && active() >= 0 && results()[active()]) pick(results()[active()]);
            else void run(query().trim());
          } else if (e.key === 'Escape' && open()) {
            e.preventDefault();
            setOpen(false);
          }
        }}
        class={inputClass + ' pr-10 pl-10'}
      />
      <Show when={state() === 'loading'}>
        <span
          role="status"
          class="absolute top-6 right-4 size-4 -translate-y-1/2 animate-spin rounded-full border-2 border-muted-foreground border-r-transparent"
        >
          <span class="sr-only">Searching</span>
        </span>
      </Show>
      <Show when={open() && results().length}>
        <div class="absolute inset-x-0 top-full z-[1000] mt-1 rounded-[16px] bg-popover p-1 shadow-lg ring-1 ring-border">
          <ul
            id="place-results"
            role="listbox"
            aria-label="Places"
            class="max-h-72 overflow-y-auto"
          >
            <For each={results()}>
              {(p, i) => (
                <li
                  id={`place-${i()}`}
                  role="option"
                  aria-selected={active() === i() ? 'true' : 'false'}
                  class="flex cursor-pointer items-start gap-3 rounded-[12px] px-3 py-2.5 hover:bg-muted aria-selected:bg-muted"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(p)}
                >
                  <Icon name="mapPin" class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span class="min-w-0">
                    <span class="block truncate text-sm font-semibold">{p.name}</span>
                    <span class="block truncate text-xs text-muted-foreground">{p.address}</span>
                  </span>
                </li>
              )}
            </For>
          </ul>
          <p class="px-3 pt-1 pb-2 text-[11px] text-muted-foreground">
            Search by © OpenStreetMap contributors
          </p>
        </div>
      </Show>
      <Show when={hint()}>
        <p id="place-hint" class="mt-1.5 text-xs text-muted-foreground">
          {hint()}
        </p>
      </Show>
    </div>
  );
}

export function LocationEditor(props: {
  gym: Gym;
  focusName?: boolean;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [lat, setLat] = createSignal<number | null>(() => props.gym.lat);
  const [lng, setLng] = createSignal<number | null>(() => props.gym.lng);
  const [name, setName] = createSignal(() => props.gym.locationName ?? '');
  const [radius, setRadius] = createSignal(() => props.gym.radiusM);
  const [nameError, setNameError] = createSignal<string | null>(null);
  const [locating, setLocating] = createSignal(false);
  const [pinError, setPinError] = createSignal(false);
  let nameInput!: HTMLInputElement;

  onSettled(() => {
    if (props.focusName) nameInput.focus();
  });

  // Pin moves fill the name with the address, unless the admin wrote the name themselves.
  let nameIsAuto = !props.gym.locationName;
  let lookup = 0;
  let lookupTimer: ReturnType<typeof setTimeout> | undefined;

  const fillName = (value: string) => {
    setName(value.slice(0, NAME_MAX));
    setNameError(null);
    nameIsAuto = true;
  };

  const lookUpAddress = (la: number, ln: number, delay: number) => {
    clearTimeout(lookupTimer);
    const id = ++lookup;
    if (!nameIsAuto && name().trim()) return;
    lookupTimer = setTimeout(async () => {
      const place = await reversePlace(la, ln).catch(() => null);
      if (id === lookup && place?.address && (nameIsAuto || !name().trim()))
        fillName(place.address);
    }, delay);
  };

  const move = (la: number, ln: number, delay = 500) => {
    setLat(la);
    setLng(ln);
    setPinError(false);
    lookUpAddress(la, ln, delay);
  };

  const checkName = (v: string) =>
    !v.trim()
      ? 'Enter a name or address for the location.'
      : v.trim().length > NAME_MAX
        ? `Use ${NAME_MAX} characters or fewer.`
        : null;

  async function save() {
    const la = lat();
    const ln = lng();
    const err = checkName(name());
    setNameError(err);
    setPinError(la == null || ln == null);
    if (err) {
      nameInput.focus();
      return;
    }
    if (la == null || ln == null) return;
    try {
      await updateGym({ lat: la, lng: ln, locationName: name().trim(), radiusM: radius() });
      toast.success('Location saved. Door check-in is on.');
      props.onSaved();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div class="grid gap-4">
      <PlaceSearch
        near={{ lat: lat() ?? FALLBACK.lat, lng: lng() ?? FALLBACK.lng }}
        onPick={(p) => {
          setLat(p.lat);
          setLng(p.lng);
          setPinError(false);
          clearTimeout(lookupTimer);
          lookup++;
          fillName(p.address || p.name);
        }}
      />
      <Field label="Location name" for="locationName" error={nameError()}>
        <input
          ref={nameInput}
          id="locationName"
          maxlength={NAME_MAX}
          value={name()}
          placeholder="For example: Fitness Gym, 12 Admiralty Way, Lekki"
          aria-invalid={nameError() ? 'true' : undefined}
          aria-describedby={nameError() ? 'locationName-error' : undefined}
          onInput={(e) => {
            setName(e.currentTarget.value);
            nameIsAuto = false;
            lookup++;
            if (nameError()) setNameError(checkName(e.currentTarget.value));
          }}
          class={inputClass}
        />
      </Field>
      <div>
        <LocationMap
          lat={lat()}
          lng={lng()}
          radiusM={radius()}
          editable
          onMove={(la, ln) => move(la, ln)}
        />
        <p class={cn('mt-2 text-xs', pinError() ? 'text-destructive' : 'text-muted-foreground')}>
          {lat() != null && lng() != null
            ? `${coords(lat()!, lng()!)} · Drag the pin to the entrance.`
            : 'Search, tap the map or use your current location to place the pin.'}
        </p>
      </div>
      <Button
        variant="outline"
        class="h-12 w-full gap-2 rounded-full"
        loading={locating()}
        onClick={async () => {
          setLocating(true);
          try {
            const p = await getPosition();
            move(p.lat, p.lng, 0);
            toast.success(`Location found (±${p.accuracyM} m). Save to use it.`);
          } catch {
            toast.error("Couldn't get your location. Allow location for this site and try again.");
          } finally {
            setLocating(false);
          }
        }}
      >
        <Icon name="locate" class="size-4" /> Use my current location
      </Button>
      <div>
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
      <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" class="h-12 rounded-full px-6" onClick={() => props.onCancel()}>
          Cancel
        </Button>
        <Button class="h-12 rounded-full px-6" onClick={() => save()}>
          Save location
        </Button>
      </div>
    </div>
  );
}

export function LocationSummary(props: {
  gym: Gym;
  onChange: (focusName: boolean) => void;
  onReset: () => void;
}) {
  return (
    <div class="grid gap-4">
      <LocationMap lat={props.gym.lat} lng={props.gym.lng} radiusM={props.gym.radiusM} />
      <div class="flex items-start gap-3">
        <span class="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-muted">
          <Icon name="mapPin" class="size-5" />
        </span>
        <div class="min-w-0">
          <Show
            when={props.gym.locationName}
            fallback={
              <p class="font-medium">
                Unnamed location ·{' '}
                <button
                  type="button"
                  class="font-semibold underline underline-offset-2"
                  onClick={() => props.onChange(true)}
                >
                  Add a name
                </button>
              </p>
            }
          >
            <p class="font-medium break-words">{props.gym.locationName}</p>
          </Show>
          <p class="mt-0.5 text-sm text-muted-foreground tabular-nums">
            {coords(props.gym.lat!, props.gym.lng!)} · Check-in radius {props.gym.radiusM} m
          </p>
        </div>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          variant="outline"
          class="h-12 rounded-full px-6"
          onClick={() => props.onChange(false)}
        >
          Change location
        </Button>
        <Button
          variant="ghost"
          class="h-12 rounded-full px-6 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => props.onReset()}
        >
          Reset location
        </Button>
      </div>
    </div>
  );
}

export function ResetLocationDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  return (
    <Dialog open={props.open} onOpenChange={(o) => props.onOpenChange(o)}>
      <DialogContent
        showCloseButton={false}
        class="max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:rounded-t-[24px] max-sm:p-6 max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <DialogHeader>
          <DialogTitle>Reset the gym location?</DialogTitle>
          <DialogDescription>
            Members won't be able to check in at the door until you set a new location.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            class="h-12 rounded-full px-6"
            onClick={() => props.onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            class="h-12 rounded-full bg-destructive px-6 text-white hover:bg-destructive/90"
            onClick={async () => {
              try {
                await resetGymLocation();
                props.onOpenChange(false);
                toast.success('Location reset. Door check-in is off.');
                props.onDone();
              } catch (err) {
                toast.error(errorMessage(err));
              }
            }}
          >
            Reset location
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
