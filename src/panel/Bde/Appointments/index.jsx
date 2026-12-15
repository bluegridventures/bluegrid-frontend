import { useEffect } from 'react';
import { PageHeader, Panel, Table, Button, StatusBadge, ProviderCell, ErrorBanner, Pagination, FilterDropdown } from '../../../components/shared';
import { useLeadModals } from '../../../components/Bde/LeadModals';
import { useMeetingsStore } from '../../../store/features/meetings/useMeetingsStore';
import { MEETING_STATUSES } from '../../../store/features/meetings/meetingsFns';
import { fmtLocal } from '../../../utils/utils';

const STATUS_OPTIONS = [{ value: '', label: 'All statuses' }, ...MEETING_STATUSES.map((s) => ({ value: s, label: s }))];

export default function Appointments() {
  const { items, meta, filters, isLoading, hasLoaded, error, setFilters, setPage, fetch } = useMeetingsStore();
  const { open, modals } = useLeadModals();
  useEffect(() => { fetch(); }, [filters, fetch]);
  return (
    <>
      <PageHeader title="Appointments" subtitle="Manage meeting confirmations, outcomes and BAA progress." />
      <Panel>
        <div className="my-3 flex flex-wrap items-center gap-3">
          <FilterDropdown label="Filter by status" value={filters.status} onChange={(v) => setFilters({ status: v })} options={STATUS_OPTIONS} />
        </div>
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Provider', cell: (m) => <ProviderCell name={m.lead.name} npi={m.lead.npi} onClick={() => open('lead', m.lead.id)} /> },
            { header: 'Meeting time', cell: (m) => fmtLocal(m.scheduledAt) },
            { header: 'Services', cell: (m) => (m.services || []).join(', ') },
            { header: 'Meeting status', cell: (m) => <StatusBadge label={m.status} tone="default" /> },
            { header: 'Sales stage', cell: (m) => <StatusBadge label={m.leadStage} tone="default" /> },
            { header: 'Action', cell: (m) => (m.allowedActions?.length ? <Button onClick={() => open('apiMeeting', m.id)}>Manage meeting</Button> : '—') },
          ]}
          rows={items}
          rowKey={(m) => m.id}
          empty={hasLoaded || error ? 'No records match this view.' : ''}
        />
        <Pagination meta={meta} disabled={isLoading} onPage={setPage} onLimit={(limit) => setFilters({ limit })} />
      </Panel>
      {modals}
    </>
  );
}
