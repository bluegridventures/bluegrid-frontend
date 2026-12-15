import { useEffect } from 'react';
import { PageHeader, Panel, Table, StatusBadge, ProviderCell, ErrorBanner, Pagination } from '../../../components/shared';
import { useLeadModals } from '../../../components/Bde/LeadModals';
import { useClientsStore } from '../../../store/features/clients/useClientsStore';
import { fmtLocal } from '../../../utils/utils';

export default function AchievedClients() {
  const { items, meta, filters, isLoading, hasLoaded, error, setFilters, setPage, fetch } = useClientsStore();
  const { open, modals } = useLeadModals();
  useEffect(() => { fetch(); }, [filters, fetch]);
  return (
    <>
      <PageHeader title="Achieved Clients" subtitle="Your closed-won providers and signed BAA dates." />
      <Panel>
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Provider', cell: (c) => <ProviderCell name={c.lead.name} npi={c.lead.npi} onClick={() => open('lead', c.lead.id)} /> },
            { header: 'BAA signed', cell: (c) => fmtLocal(c.signedAt) },
            { header: 'Services', cell: (c) => (c.services || []).join(', ') },
            { header: 'Credited to', cell: (c) => c.creditedTo?.name },
            { header: 'Status', cell: (c) => <StatusBadge label={c.status} tone="default" /> },
          ]}
          rows={items}
          rowKey={(c) => c.id}
          empty={hasLoaded || error ? 'No records match this view.' : ''}
        />
        <Pagination meta={meta} disabled={isLoading} onPage={setPage} onLimit={(limit) => setFilters({ limit })} />
      </Panel>
      {modals}
    </>
  );
}
