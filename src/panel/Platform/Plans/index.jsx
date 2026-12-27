import { useEffect } from 'react';
import { PageHeader, Panel, Table, Button, ErrorBanner } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { usePlansStore } from '../../../store/features/platform/usePlatformStores';
import { money } from '../../../utils/utils';
import usePlatformName from '../usePlatformName';

export default function Plans() {
  const name = usePlatformName();
  const { data, isLoading, error, load } = usePlansStore();
  const { open, modals } = useAdminModals();
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <PageHeader
        eyebrow={name}
        title="Plans"
        subtitle="Configure one-time setup and monthly subscription fees."
        actions={<Button variant="primary" onClick={() => open('plan', '')}>Add plan</Button>}
      />
      <Panel title="Subscription plans">
        <ErrorBanner message={error} onRetry={load} />
        <Table
          loading={isLoading && !data}
          columns={[
            { header: 'Plan', key: 'name' },
            { header: 'Setup fee', cell: (p) => money(p.setupFee) },
            { header: 'Monthly fee', cell: (p) => money(p.monthlyFee) },
            { header: 'Companies', key: 'tenantCount' },
            { header: 'Action', cell: (p) => <Button onClick={() => open('plan', p.id)}>Edit</Button> },
          ]}
          rows={data || []}
          rowKey={(p) => p.id}
        />
      </Panel>
      {modals}
    </>
  );
}
