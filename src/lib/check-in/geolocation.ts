export type Position = { lat: number; lng: number; accuracyM: number };

export type LocationFailure = 'denied' | 'unavailable' | 'timeout' | 'unsupported';

export class LocationError extends Error {
  constructor(readonly failure: LocationFailure) {
    super(`Location ${failure}`);
  }
}

function locate(options: PositionOptions): Promise<Position> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: Math.round(pos.coords.accuracy),
        }),
      (err) => {
        const failure: LocationFailure =
          err.code === err.PERMISSION_DENIED
            ? 'denied'
            : err.code === err.TIMEOUT
              ? 'timeout'
              : 'unavailable';
        reject(new LocationError(failure));
      },
      options,
    );
  });
}

/** Tries a precise GPS fix first, then falls back to the phone's standard (Wi-Fi/cell) location. */
export async function getPosition(): Promise<Position> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new LocationError('unsupported');
  }
  try {
    return await locate({ enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 });
  } catch (err) {
    if (err instanceof LocationError && err.failure === 'denied') throw err;
    return locate({ enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 });
  }
}
