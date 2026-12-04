export type Role = 'member' | 'staff' | 'admin';

export type MembershipStatus =
  'pending' | 'active' | 'frozen' | 'expired' | 'cancelled' | 'rejected';
export type MemberStatus = MembershipStatus | 'no_plan';
export type MemberFilter = MemberStatus | 'expiring' | 'all';

export type DurationUnit = 'day' | 'week' | 'month';

export type Plan = {
  id: string;
  name: string;
  durationValue: number;
  durationUnit: DurationUnit;
  description: string | null;
  visitLimit: number | null;
  priceMinor: number;
  currency: string;
  isActive: boolean;
  createdAt?: string;
};

export type PlanInput = Omit<Plan, 'id' | 'createdAt'>;

export type Membership = {
  id: string;
  planId: string;
  status: MembershipStatus;
  planName: string;
  priceMinor: number | null;
  currency: string | null;
  startsAt: string | null;
  endsAt: string | null;
  daysLeft: number | null;
  frozenUntil: string | null;
  frozenDays: number;
  approvedBy: { id: string; name: string } | null;
  approvedAt: string | null;
  rejectedReason: string | null;
  cancelReason: string | null;
  cancelDetails: string | null;
  createdAt: string;
  durationValue?: number;
  durationUnit?: DurationUnit;
  paymentId?: string | null;
};

export type PaymentMethod = 'cash' | 'transfer' | 'pos';

export type MyPayment = {
  id: string;
  membershipId: string;
  amountMinor: number;
  currency: string;
  method: PaymentMethod;
  paidOn: string;
  reference: string | null;
  planName: string;
  voided: boolean;
};

export type Payment = {
  id: string;
  membershipId: string;
  member: { id: string; name: string; memberNo: string | null };
  planName: string;
  amountMinor: number;
  currency: string;
  method: PaymentMethod;
  paidOn: string;
  reference: string | null;
  note: string | null;
  evidence: { url: string; contentType: string } | null;
  recordedBy: { id: string; name: string };
  recordedAt: string;
  voided: { at: string; by: { id: string; name: string }; reason: string } | null;
};

export type PaymentInput = {
  method: PaymentMethod;
  paidOn?: string;
  reference?: string;
  note?: string;
};

export type PaymentPage = {
  items: Payment[];
  page: number;
  pageSize: number;
  total: number;
  totals: {
    count: number;
    amountMinor: number;
    byMethod: { method: PaymentMethod; count: number; amountMinor: number }[];
  };
};

export type ManualReason = 'no_signal' | 'phone_unavailable' | 'app_problem' | 'other';
export type CheckInResultKind = 'granted' | 'denied' | 'duplicate' | 'invalid';

export type MemberCheckIn = {
  id: string;
  at: string;
  source: 'door' | 'manual';
  result: CheckInResultKind;
  reason: string | null;
  distanceM: number | null;
  accuracyM?: number | null;
  manualReason: ManualReason | null;
  manualNote: string | null;
  checkedInBy?: string | null;
};

export type CheckInItem = MemberCheckIn & {
  accuracyM: number | null;
  checkedInBy: string | null;
  member: { id: string; firstName: string; lastName: string; photoUrl: string | null };
};

export type MemberStats = {
  totalVisits: number;
  visitsThisMonth: number;
  lastVisitAt: string | null;
  memberSince: string;
};

export type Member = {
  id: string;
  status: MemberStatus;
  memberNo: string | null;
  email: string;
  hasPassword: boolean;
  firstName: string;
  lastName: string;
  phone: string | null;
  dob: string | null;
  photoUrl: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  memberSince: string;
  currentMembership: Membership | null;
  memberships: Membership[];
  checkIns: MemberCheckIn[];
  stats: MemberStats;
  payments?: Payment[];
};

export type MemberListItem = {
  id: string;
  memberNo: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  photoUrl: string | null;
  status: MemberStatus;
  membership: {
    id: string;
    planId: string;
    status: MembershipStatus;
    planName: string;
    endsAt: string | null;
    requestedAt: string;
  } | null;
};

export type StatusCounts = Record<Exclude<MemberFilter, never>, number>;

export type User = { id: string; email: string; role: Role; mustChangePassword?: boolean };

export type StaffRole = Exclude<Role, 'member'>;

export type StaffMember = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole;
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  createdBy: { id: string; name: string } | null;
  roleSetBy: { id: string; name: string } | null;
  roleSetAt: string | null;
  deactivatedBy?: { id: string; name: string } | null;
  deactivatedAt?: string | null;
};
export type Me = { user: User; member: Member | null };

export type Note = {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string };
};

export type Gym = {
  name: string;
  lat: number | null;
  lng: number | null;
  locationName: string | null;
  radiusM: number;
  checkInReady: boolean;
  doorCode: { code: string; url: string; version: number };
};

export type Page<T> = { items: T[]; page: number; pageSize: number; total: number };

export type CancelReason = 'moved_away' | 'not_using' | 'health_or_injury' | 'other_gym' | 'other';

export type AnnouncementStatus = 'draft' | 'scheduled' | 'published';
export type Announcement = {
  id: string;
  title: string;
  bodyHtml: string;
  coverImageUrl: string | null;
  pinned: boolean;
  emailMembers: boolean;
  status: AnnouncementStatus;
  publishAt: string | null;
  publishedAt: string | null;
  authorName: string;
};
