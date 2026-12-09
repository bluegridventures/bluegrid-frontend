import { useEffect } from 'react';
import { PageHeader, Panel, Table, Button, StatusBadge, ProviderCell, ErrorBanner, Pagination, FilterDropdown } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { useAuthStore } from '../../../store/features/auth/useAuthStore';
import { useAdminTransfersStore } from '../../../store/features/transfers/useTransfersStore';
import { TRANSFER_STATUSES } from '../../../store/features/transfers/transfersFns';

const STATUS_OPTIONS = [{ value: '', label: 'All statuses' }, ...TRANSFER_STATUSES.map((s) => ({ value: s, label: s }))];

export default function Transfers() {
  const tenantName = useAuthStore((s) => s.user?.tenant?.name);
  const { items, meta, filters, isLoading, hasLoaded, error, setFilters, setPage, fetch } = useAdminTransfersStore();
  const { open, modals } = useAdminModals();

  useEffect(() => { fetch(); }, [filters, fetch]);

  return (
    <>
      <PageHeader eyebrow={tenantName} title="Transfers" subtitle="Monitor handoffs and intervene when ownership needs to change." />
      <Panel title="Transfer requests">
        <div className="my-3 flex flex-wrap items-center gap-3">
          <FilterDropdown label="Filter by status" value={filters.status} onChange={(v) => setFilters({ status: v })} options={STATUS_OPTIONS} />
        </div>
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Provider', cell: (t) => <ProviderCell name={t.lead.name} npi={t.lead.npi} onClick={() => open('lead', t.lead.id)} /> },
            { header: 'Sender', cell: (t) => t.from.name },
            { header: 'Recipient', cell: (t) => t.to.name },
            { header: 'Status', cell: (t) => <StatusBadge label={t.status} /> },
            { header: 'Lead stage', cell: (t) => <StatusBadge label={t.leadStage} /> },
            { header: 'Reason', key: 'reason' },
            {
              header: 'Actions',
              cell: (t) =>
                t.status === 'Pending' ? (
                  <span className="inline-flex gap-2">
                    <Button onClick={() => open('apiReassign', [t.lead.id])}>Reassign directly</Button>
                    <Button onClick={() => open('apiCancelTransfer', t.id, { name: t.lead.name })}>Cancel request</Button>
                  </span>
                ) : (
                  'Resolved'
                ),
            },
          ]}
          rows={items}
          rowKey={(t) => t.id}
          empty={hasLoaded || error ? 'No records match this view.' : ''}
        />
        <Pagination meta={meta} disabled={isLoading} onPage={setPage} onLimit={(limit) => setFilters({ limit })} />
      </Panel>
      {modals}
    </>
  );
}
