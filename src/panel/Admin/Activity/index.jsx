import { useEffect, useState } from 'react';
import { PageHeader, Panel, SearchBar, FilterDropdown, Table, ProviderCell, ErrorBanner, Pagination, fieldClass } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { useAuthStore } from '../../../store/features/auth/useAuthStore';
import { useActivityStore } from '../../../store/features/activity/useActivityStore';
import { useTeamStore } from '../../../store/features/team/useTeamStore';
import useDebounce from '../../../utils/hooks/useDebounce';
import { fmtZone } from '../../../utils/utils';

export default function Activity() {
  const tenant = useAuthStore((s) => s.user?.tenant);
  const { items, meta, filters, isLoading, hasLoaded, error, setFilters, setPage, fetch } = useActivityStore();
  const members = useTeamStore((s) => s.members);
  const { open, modals } = useAdminModals();

  // search: type freely, request ~300 ms after the last keystroke
  const [text, setText] = useState(filters.search);
  const debounced = useDebounce(text, 300);
  useEffect(() => {
    if (debounced.trim() !== filters.search.trim()) setFilters({ search: debounced });
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetch(); }, [filters, fetch]);
  useEffect(() => {
    const t = useTeamStore.getState();
    if (!t.hasLoaded) t.fetchTeam(); // user dropdown: GET /admin/team
  }, []);

  const userOptions = [{ value: '', label: 'All users' }, ...members.map((m) => ({ value: m.id, label: m.name }))];

  return (
    <>
      <PageHeader eyebrow={tenant?.name} title="Activity monitoring" subtitle="Inspect agent outreach and administrative decisions." />
      <Panel title="Activity history">
        <div className="my-3 flex flex-wrap items-center gap-3">
          <SearchBar value={text} onChange={setText} placeholder="Search agent, provider or event" />
          <FilterDropdown label="Filter by user" value={filters.userId} onChange={(v) => setFilters({ userId: v })} options={userOptions} />
          <label className="inline-flex items-center gap-1.5 text-muted">
            From
            <input type="date" aria-label="From date" className={fieldClass} value={filters.from} max={filters.to || undefined} onChange={(e) => setFilters({ from: e.target.value })} />
          </label>
          <label className="inline-flex items-center gap-1.5 text-muted">
            To
            <input type="date" aria-label="To date" className={fieldClass} value={filters.to} min={filters.from || undefined} onChange={(e) => setFilters({ to: e.target.value })} />
          </label>
        </div>
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Time', cell: (e) => fmtZone(e.at, tenant?.timezone) },
            { header: 'User', cell: (e) => e.actor?.name },
            { header: 'Provider', cell: (e) => (e.lead ? <ProviderCell name={e.lead.name} npi={e.lead.npi} onClick={() => open('lead', e.lead.id)} /> : '—') },
            { header: 'Activity', key: 'type' },
            { header: 'Details', cell: (e) => e.note || '—' },
          ]}
          rows={items}
          rowKey={(e) => e.id}
          empty={hasLoaded || error ? 'No records match this view.' : ''}
        />
        <Pagination meta={meta} disabled={isLoading} onPage={setPage} onLimit={(limit) => setFilters({ limit })} />
      </Panel>
      {modals}
    </>
  );
}
