import { useEffect } from 'react';
import { PageHeader, Panel, Table, Button, StatusBadge, ProviderCell, ErrorBanner, Pagination, FilterDropdown } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { useAuthStore } from '../../../store/features/auth/useAuthStore';
import { useMeetingsStore } from '../../../store/features/meetings/useMeetingsStore';
import { useMembersPicker } from '../../../store/features/team/useMembersStore';
import { MEETING_STATUSES } from '../../../store/features/meetings/meetingsFns';
import { fmtZone } from '../../../utils/utils';

const STATUS_OPTIONS = [{ value: '', label: 'All statuses' }, ...MEETING_STATUSES.map((s) => ({ value: s, label: s }))];

export default function Appointments() {
  const tenant = useAuthStore((s) => s.user?.tenant);
  const { items, meta, filters, isLoading, hasLoaded, error, setFilters, setPage, fetch } = useMeetingsStore();
  const { members } = useMembersPicker();
  const { open, modals } = useAdminModals();
  useEffect(() => { fetch(); }, [filters, fetch]);
  const ownerOptions = [{ value: '', label: 'All owners' }, ...members.map((m) => ({ value: m.id, label: m.name }))];
  return (
    <>
      <PageHeader
        eyebrow={tenant?.name}
        title="Appointments"
        subtitle="Review scheduled meetings, participants and outcomes."
        actions={<Button variant="primary" onClick={() => open('apiNewMeeting')}>Schedule meeting</Button>}
      />
      <Panel title="Company appointments">
        <div className="my-3 flex flex-wrap items-center gap-3">
          <FilterDropdown label="Filter by status" value={filters.status} onChange={(v) => setFilters({ status: v })} options={STATUS_OPTIONS} />
          <FilterDropdown label="Filter by owner" value={filters.ownerId} onChange={(v) => setFilters({ ownerId: v })} options={ownerOptions} />
        </div>
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Provider', cell: (m) => <ProviderCell name={m.lead.name} npi={m.lead.npi} onClick={() => open('lead', m.lead.id)} /> },
            { header: 'Scheduled time', cell: (m) => fmtZone(m.scheduledAt, tenant?.timezone) },
            { header: 'Organizer', cell: (m) => m.owner?.name || 'Unassigned' },
            { header: 'Participants', cell: (m) => (m.participants || []).map((u) => u.name).join(', ') || '—' },
            { header: 'Status', cell: (m) => <StatusBadge label={m.status} /> },
            { header: 'Actions', cell: (m) => (m.allowedActions?.length ? <Button onClick={() => open('apiMeeting', m.id)}>Manage</Button> : '—') },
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
