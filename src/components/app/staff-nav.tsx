import { useNavigate } from '@solidjs/router';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { logout } from '~/lib/data';
import { me, signedOut } from '~/lib/session';

export const isActivePath = (pathname: string, href: string) =>
  href === '/admin' ? pathname === '/admin' || pathname === '/admin/' : pathname.startsWith(href);

export function AccountCard() {
  const navigate = useNavigate();
  async function signOut() {
    await logout();
    signedOut();
    navigate('/login', { replace: true });
  }
  return (
    <div class="flex items-center justify-between gap-2 rounded-[12px] bg-secondary/60 p-3">
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold">{me()?.user.email}</p>
        <p class="text-xs text-muted-foreground capitalize">{me()?.user.role}</p>
      </div>
      <Button variant="ghost" size="icon-lg" aria-label="Log out" onClick={() => void signOut()}>
        <Icon name="logOut" />
      </Button>
    </div>
  );
}
