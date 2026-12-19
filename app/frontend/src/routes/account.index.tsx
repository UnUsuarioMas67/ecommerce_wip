import { createFileRoute } from '@tanstack/react-router';

import { ProfilePage } from '@/pages/account/ProfilePage';

export const Route = createFileRoute('/account/')({
  component: ProfilePage,
});
