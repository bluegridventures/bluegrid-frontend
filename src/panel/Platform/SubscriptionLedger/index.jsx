import { useEffect } from 'react';
import { PageHeader, Panel, Table, Button, FilterDropdown, ErrorBanner, Pagination } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { useLedgerStore, useCompanyOptionsStore } from '../../../store/features/platform/usePlatformStores';
import { fmtLocal, money } from '../../../utils/utils';
import usePlatformName from '../usePlatformName';

export default function SubscriptionLedger() {
  const name = usePlatformName();
  const { items, meta, filters, isLoading, error, setFilters, setPage, fetch } = useLedgerStore();
  const companies = useCompanyOptionsStore();
  const { open, modals } = useAdminModals();
  useEffect(() => { fetch(); }, [filters, fetch]);
  useEffect(() => { if (!companies.hasLoaded) companies.load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <PageHeader
        eyebrow={name}
        title="Subscription ledger"
        subtitle="Record manual setup fees and recurring subscription payments."
        actions={<Button variant="primary" onClick={() => open('ledger')}>Record entry</Button>}
      />
      <Panel title="Billing entries">
        <div className="my-3 flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Filter by company"
            value={filters.tenantId}
            onChange={(v) => setFilters({ tenantId: v })}
            options={[{ value: '', label: 'All companies' }, ...companies.items.map((t) => ({ value: t.id, label: t.name }))]}
          />
          {meta?.totalAmount != null && <span className="font-semibold">Total: {money(meta.totalAmount)}</span>}
        </div>
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Company', key: 'company' },
            { header: 'Type', key: 'kind' },
            { header: 'Amount', cell: (e) => money(e.amount) },
            { header: 'Recorded', cell: (e) => fmtLocal(e.recordedAt) },
            { header: 'Reference', key: 'reference' },
            { header: 'Recorded by', cell: (e) => e.recordedBy?.name || '—' },
          ]}
          rows={items}
          rowKey={(e) => e.id}
        />
        <Pagination meta={meta} disabled={isLoading} onPage={setPage} onLimit={(limit) => setFilters({ limit })} />
      </Panel>
      {modals}
    </>
  );
}
