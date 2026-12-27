import { useEffect } from 'react';
import { PageHeader, Panel, Table, Button, StatusBadge, AnalyticsCard, StatGrid, ErrorBanner } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { usePlatformDashboardStore } from '../../../store/features/platform/usePlatformStores';
import { money } from '../../../utils/utils';
import usePlatformName from '../usePlatformName';

/** Shared by Dashboard (companiesList) and Companies (GET /platform/tenants). */
export function TenantsTable({ rows, open, loading }) {
  return (
    <Table
      loading={loading}
      columns={[
        { header: 'Company', key: 'name' },
        { header: 'Slug', key: 'slug' },
        { header: 'Plan', cell: (t) => (typeof t.plan === 'string' ? t.plan : t.plan?.name) || '—' },
        { header: 'Seats', cell: (t) => `${t.seatsUsed} / ${t.seatLimit}` },
        { header: 'Subscription', cell: (t) => <StatusBadge label={t.status} /> },
        { header: 'Action', cell: (t) => <Button onClick={() => open('tenant', t.id)}>Manage</Button> },
      ]}
      rows={rows}
      rowKey={(t) => t.id}
    />
  );
}

export default function PlatformDashboard() {
  const name = usePlatformName();
  const { data, isLoading, error, load } = usePlatformDashboardStore();
  const { open, modals } = useAdminModals();
  useEffect(() => { load(); }, [load]);
  const d = data || {};
  const v = (x) => (data ? x : '—');
  return (
    <>
      <PageHeader eyebrow={name} title="Platform overview" subtitle="Subscription and capacity across customer companies." />
      <ErrorBanner message={error} onRetry={load} />
      <StatGrid cols={5}>
        <AnalyticsCard label="Companies" value={v(d.companies)} />
        <AnalyticsCard label="Active" value={v(d.active)} />
        <AnalyticsCard label="Trial accounts" value={v(d.trialAccounts)} />
        <AnalyticsCard label="Allocated seats" value={v(d.allocatedSeats)} />
        <AnalyticsCard label="Active plan MRR" value={data ? money(d.activePlanMrr) : '—'} />
      </StatGrid>
      <Panel title="Client companies">
        <TenantsTable rows={d.companiesList || []} open={open} loading={isLoading && !data} />
      </Panel>
      {modals}
    </>
  );
}
