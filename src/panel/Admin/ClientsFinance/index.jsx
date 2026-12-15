import { useEffect } from 'react';
import { PageHeader, Panel, Table, Button, StatusBadge, ProviderCell, ErrorBanner, Pagination } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { useAuthStore } from '../../../store/features/auth/useAuthStore';
import { useAdminClientsStore } from '../../../store/features/clients/useClientsStore';
import { fmtZone, money } from '../../../utils/utils';

export default function ClientsFinance() {
  const tenant = useAuthStore((s) => s.user?.tenant);
  const { items, meta, filters, isLoading, hasLoaded, error, setFilters, setPage, fetch } = useAdminClientsStore();
  const { open, modals } = useAdminModals();
  useEffect(() => { fetch(); }, [filters, fetch]);
  return (
    <>
      <PageHeader eyebrow={tenant?.name} title="Clients & finance" subtitle="Track each signed BAA through contract, invoice, payment and work start." />
      <Panel title="Achieved clients">
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Client', cell: (c) => <ProviderCell name={c.lead.name} npi={c.lead.npi} onClick={() => open('lead', c.lead.id)} /> },
            { header: 'BAA signed', cell: (c) => fmtZone(c.signedAt, tenant?.timezone) },
            { header: 'Contract', cell: (c) => <StatusBadge label={c.contract?.sent ? 'Sent' : 'Pending'} /> },
            { header: 'Invoice (USD)', cell: (c) => (c.invoice ? money(c.invoice.amount) : '—') },
            { header: 'Payment', cell: (c) => (c.payment ? <StatusBadge label={c.payment} /> : '—') },
            { header: 'Work', cell: (c) => (c.workStarted ? 'Started' : 'Pending') },
            {
              header: 'Action',
              cell: (c) =>
                c.nextStep === 'Complete' ? <StatusBadge label="Complete" /> : <Button variant="primary" onClick={() => open('apiFinance', c.id)}>{c.nextStep}</Button>,
            },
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
