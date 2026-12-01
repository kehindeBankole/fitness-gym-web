import { ApiError } from '~/lib/api';
import { postCheckIn } from '~/lib/data';
import { getPosition, LocationError, type LocationFailure, type Position } from './geolocation';
import type { CheckInResponse } from './types';

export type PermissionState = 'granted' | 'prompt' | 'denied';

export async function locationPermission(): Promise<PermissionState> {
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state;
  } catch {
    return 'prompt';
  }
}

export type CheckInOutcome =
  | { kind: 'result'; data: CheckInResponse }
  | { kind: 'location'; failure: LocationFailure }
  | { kind: 'not-ready' }
  | { kind: 'too-many'; retryAfterSeconds: number }
  | { kind: 'error'; status: number | null };

export async function checkIn(doorCode: string): Promise<CheckInOutcome> {
  let position: Position;
  try {
    position = await getPosition();
  } catch (err) {
    return {
      kind: 'location',
      failure: err instanceof LocationError ? err.failure : 'unavailable',
    };
  }
  try {
    return { kind: 'result', data: await postCheckIn({ doorCode, ...position }) };
  } catch (err) {
    const code = (err as { body?: { code?: unknown } } | undefined)?.body?.code;
    if (err instanceof ApiError && err.status === 409 && code === 'check_in_not_ready') {
      return { kind: 'not-ready' };
    }
    if (err instanceof ApiError && err.status === 429) {
      const fromBody = (err.body as { retryAfterSeconds?: unknown } | undefined)?.retryAfterSeconds;
      const seconds = err.retryAfter ?? (typeof fromBody === 'number' ? fromBody : 10);
      return { kind: 'too-many', retryAfterSeconds: Math.max(1, Math.ceil(seconds)) };
    }
    return { kind: 'error', status: err instanceof ApiError ? err.status : null };
  }
}
