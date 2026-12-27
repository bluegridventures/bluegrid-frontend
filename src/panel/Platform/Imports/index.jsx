import { useEffect } from 'react';
import { PageHeader, Panel, Table, FilterDropdown, ErrorBanner, Pagination } from '../../../components/shared';
import { usePlatformImportsStore, useCompanyOptionsStore } from '../../../store/features/platform/usePlatformStores';
import usePlatformName from '../usePlatformName';

export default function Imports() {
  const name = usePlatformName();
  const { items, meta, filters, isLoading, error, setFilters, setPage, fetch } = usePlatformImportsStore();
  const companies = useCompanyOptionsStore();
  useEffect(() => { fetch(); }, [filters, fetch]);
  useEffect(() => { if (!companies.hasLoaded) companies.load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <PageHeader eyebrow={name} title="Import catalog" subtitle="Platform-level source inventory across companies." />
      <Panel title="Source catalog">
        <div className="my-3 flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Filter by company"
            value={filters.tenantId}
            onChange={(v) => setFilters({ tenantId: v })}
            options={[{ value: '', label: 'All companies' }, ...companies.items.map((t) => ({ value: t.id, label: t.name }))]}
          />
        </div>
        <ErrorBanner message={error} onRetry={fetch} />
        <Table
          loading={isLoading}
          columns={[
            { header: 'Company', key: 'company' },
            { header: 'Batch', key: 'name' },
            { header: 'Source type', key: 'kind' },
            { header: 'Source rows', key: 'totalRows' },
            { header: 'Format verification', cell: (b) => b.verification || '—' },
          ]}
          rows={items}
          rowKey={(b) => b.id}
        />
        <Pagination meta={meta} disabled={isLoading} onPage={setPage} onLimit={(limit) => setFilters({ limit })} />
      </Panel>
    </>
  );
}
