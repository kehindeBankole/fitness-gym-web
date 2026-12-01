import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPosition, LocationError } from './geolocation';

const ERR = { PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };
const fix = { coords: { latitude: 6.44, longitude: 3.45, accuracy: 35.4 } };

function mockGeolocation(...outcomes: Array<'ok' | 1 | 2 | 3>) {
  const calls: PositionOptions[] = [];
  vi.stubGlobal('navigator', {
    geolocation: {
      getCurrentPosition: (ok: PositionCallback, fail: PositionErrorCallback, o: PositionOptions) => {
        calls.push(o);
        const next = outcomes.shift();
        if (next === 'ok') ok(fix as GeolocationPosition);
        else fail({ ...ERR, code: next, message: '' } as GeolocationPositionError);
      },
    },
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe('getPosition', () => {
  it('falls back to standard accuracy when GPS times out', async () => {
    const calls = mockGeolocation(3, 'ok');
    await expect(getPosition()).resolves.toEqual({ lat: 6.44, lng: 3.45, accuracyM: 35 });
    expect(calls.map((c) => c.enableHighAccuracy)).toEqual([true, false]);
  });

  it('does not retry when permission is denied', async () => {
    const calls = mockGeolocation(1);
    await expect(getPosition()).rejects.toEqual(new LocationError('denied'));
    expect(calls).toHaveLength(1);
  });

  it('reports unavailable when both attempts fail', async () => {
    mockGeolocation(2, 2);
    await expect(getPosition()).rejects.toMatchObject({ failure: 'unavailable' });
  });
});
