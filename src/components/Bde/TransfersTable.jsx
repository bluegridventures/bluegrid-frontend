import { useEffect, useState } from 'react';
import { PageHeader, Panel, Table, Button, StatusBadge, ProviderCell, ErrorBanner, Pagination, FilterDropdown, showToast } from '../shared';
import { useLeadModals } from './LeadModals';
import { useIncomingTransfersStore, useOutgoingTransfersStore } from '../../store/features/transfers/useTransfersStore';
import { TRANSFER_STATUSES } from '../../store/features/transfers/transfersFns';
import { friendlyError } from '../../store/features/leads/errors';
import { fmtLocal } from '../../utils/utils';

const STATUS_OPTIONS = [{ value: '', label: 'All statuses' }, ...TRANSFER_STATUSES.map((s) => ({ value: s, label: s }))];

/** "Incoming Transfers" (incoming) and "Transferred Leads" (outgoing), both from GET /transfers. */
export default function TransfersTable({ incoming }) {
  const useStore = incoming ? useIncomingTransfersStore : useOutgoingTransfersStore;
  const { items, meta, filters, isLoading, hasLoaded, error, setFilters, setPage, fetch, accept, cancel } = useStore();
  const { open, modals } = useLeadModals();
  const [busy, setBusy] = useState('');

  useEffect(() => { fetch(); }, [filters, fetch]);

  const act = async (id, fn, okMessage) => {
    setBusy(id);
    try {
      await fn(id);
      showToast(okMessage);
    } catch (err) {
      showToast(friendlyError(err)); // stale decisions were already refetched by the store
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <PageHeader
        title={incoming ? 'Incoming Transfers' : 'Transferred Leads'}
        subtitle={incoming ? 'Review handoffs assigned to you.' : 'Track handoff decisions and provider progress.'}
      />
      <Panel>
        <div className="my-3 flex flex-wrap items-center gap-3">
          <FilterDropdown label="Filter by status" value={filters.status} onChange={(v) => setFilters({ status: v })} options={STATUS_OPTIONS} />
        </div>
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Provider', cell: (t) => <ProviderCell name={t.lead.name} npi={t.lead.npi} onClick={() => open('lead', t.lead.id)} /> },
            { header: incoming ? 'From' : 'To', cell: (t) => (incoming ? t.from.name : t.to.name) },
            { header: 'Handoff reason', cell: (t) => t.reason },
            { header: 'Requested', cell: (t) => fmtLocal(t.createdAt) },
            { header: 'Transfer', cell: (t) => <StatusBadge label={t.status} tone="default" /> },
            { header: 'Lead stage', cell: (t) => <StatusBadge label={t.leadStage} tone="default" /> },
            {
              header: 'Actions',
              cell: (t) =>
                t.status === 'Pending' ? (
                  incoming ? (
                    <span className="inline-flex gap-2">
                      <Button variant="primary" disabled={busy === t.id} onClick={() => act(t.id, accept, 'Lead added to My Leads.')}>Accept</Button>
                      <Button disabled={busy === t.id} onClick={() => open('apiReject', t.id, { name: t.lead.name })}>Reject</Button>
                    </span>
                  ) : (
                    <Button disabled={busy === t.id} onClick={() => act(t.id, cancel, 'Transfer request cancelled.')}>Cancel request</Button>
                  )
                ) : (
                  <Button onClick={() => open('lead', t.lead.id)}>View history</Button>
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
