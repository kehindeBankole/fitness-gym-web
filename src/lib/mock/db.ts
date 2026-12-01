import type { Announcement } from '~/lib/data/types';

const daysFromNow = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

export const announcements: Announcement[] = [
  {
    id: 'a1',
    title: 'New opening hours from 1 January',
    bodyHtml:
      '<p>From <strong>1 January</strong> we open at <strong>5:30 am</strong> on weekdays.</p><ul><li>Weekdays: 5:30 am to 10 pm</li><li>Saturday: 7 am to 8 pm</li><li>Sunday: 9 am to 5 pm</li></ul>',
    coverImageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&q=70',
    pinned: true,
    emailMembers: true,
    status: 'published',
    publishAt: null,
    publishedAt: daysFromNow(-2),
    authorName: 'Tola Admin',
  },
  {
    id: 'a2',
    title: 'Squat racks being serviced on Saturday',
    bodyHtml: '<p>Racks 3 and 4 are out of use from 9 am to noon. Sorry for the trouble.</p>',
    coverImageUrl: null,
    pinned: false,
    emailMembers: false,
    status: 'published',
    publishAt: null,
    publishedAt: daysFromNow(-5),
    authorName: 'Tola Admin',
  },
  {
    id: 'a3',
    title: 'Holiday bootcamp sign-ups',
    bodyHtml: '<p>Join our 4-week bootcamp. Ask at the front desk.</p>',
    coverImageUrl: null,
    pinned: false,
    emailMembers: true,
    status: 'scheduled',
    publishAt: daysFromNow(4),
    publishedAt: null,
    authorName: 'Tola Admin',
  },
];
