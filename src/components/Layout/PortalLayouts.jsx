import Layout from './index';
import HeaderAccount from '../Auth/HeaderAccount';
import { useAuthStore } from '../../store/features/auth/useAuthStore';
import { useAdminStore } from '../../store/features/admin/useAdminStore';
import usePlatformName from '../../panel/Platform/usePlatformName';
import { adminNav, platformNav, bdeNav } from '../../router/config';

const LIVE_FOOTER = 'Connected to the Bluegrid API';

export function AdminLayout() {
  const tenantName = useAuthStore((s) => s.user?.tenant?.name);
  const demoName = useAdminStore((s) => s.name);
  return (
    <Layout workspace={tenantName || demoName} headerRight={<HeaderAccount />} navItems={adminNav} navLabel="Administration" footer={LIVE_FOOTER} />
  );
}

export function PlatformLayout() {
  const platformName = usePlatformName(useAdminStore((s) => s.platformName));
  return (
    <Layout workspace={platformName} headerRight={<HeaderAccount />} navItems={platformNav} navLabel="Platform administration" footer={LIVE_FOOTER} />
  );
}

export function BdeLayout() {
  const tenantName = useAuthStore((s) => s.user?.tenant?.name);
  const demoName = useAdminStore((s) => s.name);
  return (
    <Layout workspace={tenantName || demoName} headerRight={<HeaderAccount />} navItems={bdeNav} navLabel="BDE workspace" footer={LIVE_FOOTER} />
  );
}
