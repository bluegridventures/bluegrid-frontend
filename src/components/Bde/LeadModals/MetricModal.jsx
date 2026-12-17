import { useEffect } from 'react';
import { Modal, Table, ProviderCell, ErrorBanner, Pagination } from '../../shared';
import { useBdeMetricStore } from '../../../store/features/dashboard/useDashboardStores';
import { BDE_PERIOD_OPTIONS } from '../../../store/features/dashboard/dashboardFns';
import { fmtLocal } from '../../../utils/utils';

/** Card drill-down: GET /dashboard/bde/metrics/:metric (dials | connected | appointments | baa | clients). */
export default function MetricModal({ metric, period, title, onClose, open }) {
  const { items, meta, filters, isLoading, hasLoaded, error, title: apiTitle, setPage, fetch, start } = useBdeMetricStore();
  useEffect(() => { start(metric, period); }, [metric, period, start]);
  // fetch whenever the filters (page) change, but only once they belong to this metric + period
  useEffect(() => {
    if (filters.metric === metric && filters.period === period) fetch();
  }, [filters, metric, period, fetch]);
  const periodLabel = BDE_PERIOD_OPTIONS.find((o) => o.value === period)?.label || period;
  return (
    <Modal title={apiTitle || title || 'Details'} onClose={onClose}>
      <p className="mb-2 text-muted">{periodLabel}</p>
      <ErrorBanner message={error} onRetry={fetch} />
      <Table
        loading={isLoading}
        columns={[
          { header: 'Provider', cell: (r) => (r.lead ? <ProviderCell name={r.lead.name} npi={r.lead.npi} onClick={() => open('lead', r.lead.id)} /> : '—') },
          { header: 'When', cell: (r) => fmtLocal(r.at) },
          { header: 'Outcome', cell: (r) => r.outcome },
        ]}
        rows={items}
        empty={hasLoaded || error ? 'No records match this view.' : ''}
      />
      <Pagination meta={meta} disabled={isLoading} onPage={setPage} />
    </Modal>
  );
}
