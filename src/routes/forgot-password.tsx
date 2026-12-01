import { Title } from '@solidjs/meta';
import { AuthLayout } from '~/components/app/auth-layout';
import { bigButton } from '~/components/app/common';
import { Button } from '~/components/ui/button';
import { pageTitle } from '~/lib/gym';

export default function ForgotPassword() {
  return (
    <AuthLayout
      back={{ href: '/login', label: 'Log in' }}
      title="Forgot password?"
      subtitle="Ask the front desk to reset your password. Resetting it by email is coming soon."
    >
      <Title>{pageTitle('Forgot password')}</Title>
      <Button as="a" href="/login" variant="outline" class={bigButton + ' sm:w-full'}>
        Back to log in
      </Button>
    </AuthLayout>
  );
}
