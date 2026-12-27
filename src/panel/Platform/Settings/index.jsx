import { PageHeader, Panel, Button, KeyValueList, ErrorBanner } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { usePlatformSettingsStore } from '../../../store/features/platform/usePlatformStores';
import usePlatformName from '../usePlatformName';

export default function PlatformSettings() {
  const name = usePlatformName();
  const { data, error, load } = usePlatformSettingsStore();
  const { open, modals } = useAdminModals();
  return (
    <>
      <PageHeader eyebrow={name} title="Platform settings" subtitle="Manage the platform display identity." />
      <ErrorBanner message={error} onRetry={load} />
      <Panel title="Platform identity" actions={<Button disabled={!data} onClick={() => open('platformSettings')}>Edit</Button>}>
        <KeyValueList items={{ 'Display name': data?.displayName || '—', 'Billing currency': data?.billingCurrency || '—' }} />
      </Panel>
      {modals}
    </>
  );
}
