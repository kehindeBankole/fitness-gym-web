export type CheckInResult = 'granted' | 'denied' | 'duplicate' | 'invalid';

export type CheckInReason =
  | 'membership_expired'
  | 'membership_pending'
  | 'membership_frozen'
  | 'membership_cancelled'
  | 'membership_rejected'
  | 'no_membership'
  | 'invalid_code'
  | 'too_far'
  | 'location_unreliable'
  | null;

export type CheckInRequest = { doorCode: string; lat: number; lng: number; accuracyM: number };

export type CheckInResponse = {
  result: CheckInResult;
  reason: CheckInReason;
  checkIn: { id: string; at: string } | null;
  previousCheckInAt: string | null;
  location?: { distanceM: number; radiusM: number; accuracyM: number } | null;
  member: {
    firstName: string;
    lastName: string;
    photoUrl: string | null;
    membershipEndsAt: string | null;
  } | null;
};
