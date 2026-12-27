import { useEffect, useState } from 'react';
import { PageHeader, Panel, Button, SearchBar, FilterDropdown, ErrorBanner, Pagination } from '../../../components/shared';
import { useAdminModals } from '../../../components/Admin/Modals';
import { useTenantsStore } from '../../../store/features/platform/usePlatformStores';
import { TENANT_STATUSES } from '../../../store/features/platform/platformFns';
import useDebounce from '../../../utils/hooks/useDebounce';
import usePlatformName from '../usePlatformName';
import { TenantsTable } from '../Dashboard';

export default function Companies() {
  const name = usePlatformName();
  const { items, meta, filters, isLoading, error, setFilters, setPage, fetch } = useTenantsStore();
  const { open, modals } = useAdminModals();

  const [text, setText] = useState(filters.search);
  const debounced = useDebounce(text, 300);
  useEffect(() => {
    if (debounced.trim() !== filters.search.trim()) setFilters({ search: debounced });
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { fetch(); }, [filters, fetch]);

  return (
    <>
      <PageHeader
        eyebrow={name}
        title="Companies"
        subtitle="Manage tenant accounts, plans and capacity limits."
        actions={<Button variant="primary" onClick={() => open('tenant')}>Create company</Button>}
      />
      <Panel title="Companies">
        <div className="my-3 flex flex-wrap items-center gap-3">
          <SearchBar value={text} onChange={setText} placeholder="Search company or slug" />
          <FilterDropdown
            label="Filter by status"
            value={filters.status}
            onChange={(v) => setFilters({ status: v })}
            options={[{ value: '', label: 'All statuses' }, ...TENANT_STATUSES.map((s) => ({ value: s, label: s }))]}
          />
        </div>
        <ErrorBanner message={error} onRetry={fetch} />
        <TenantsTable rows={items} open={open} loading={isLoading} />
        <Pagination meta={meta} disabled={isLoading} onPage={setPage} onLimit={(limit) => setFilters({ limit })} />
      </Panel>
      {modals}
    </>
  );
}
