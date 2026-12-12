import { Redirect } from 'expo-router';

import { LoadingState } from '../components/ui/loading-state';
import { isCorporateRole } from '../lib/auth/role';
import { t } from '../lib/i18n/i18n';
import { useAuthStore } from '../store/auth-store';

export default function Index() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isGuest = useAuthStore((state) => state.isGuest);
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping);
  const userRole = useAuthStore((state) => state.userRole);
  const user = useAuthStore((state) => state.user);
  const isFreelancer = userRole === 'freelancer' || user?.role === 'freelancer';
  const isCorporate = isCorporateRole(userRole, user?.role);
  if (isBootstrapping) {
    return <LoadingState label={t('common.loading')} />;
  }
  if (accessToken && !isGuest) {
    if (isCorporate) {
      return <Redirect href="/(tabs)/corporate" />;
    }
    if (isFreelancer) {
      return <Redirect href="/(tabs)/freelancer" />;
    }
    return <Redirect href="/(tabs)/home" />;
  }
  return <Redirect href={isGuest ? '/(tabs)/home' : '/(auth)/login'} />;
}
