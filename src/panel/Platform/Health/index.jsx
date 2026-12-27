import { useEffect } from 'react';
import { PageHeader, Panel, Table, StatusBadge, Button, ErrorBanner, showToast } from '../../../components/shared';
import { useHealthStore, useJobsStore } from '../../../store/features/platform/usePlatformStores';
import { HEALTH_WARN } from '../../../store/features/platform/platformFns';
import { friendlyError } from '../../../store/features/leads/errors';
import { fmtLocal } from '../../../utils/utils';
import usePlatformName from '../usePlatformName';

const RUNNABLE = ['expire-leads', 'recycle-leads'];

const summary = (r) => Object.entries(r || {}).map(([k, v]) => `${k}: ${v}`).join(', ') || '—';

function JobsPanel() {
  const { data, isLoading, error, load, running, run } = useJobsStore();
  useEffect(() => { load(); }, [load]);
  const onRun = async (j) => {
    try {
      const res = await run(j.name);
      showToast(`${res.label || j.label}: ${summary(res.result)}`);
    } catch (err) {
      showToast(friendlyError(err));
    }
  };
  return (
    <Panel title="Background jobs" actions={<Button onClick={load} disabled={isLoading}>Refresh</Button>}>
      <ErrorBanner message={error} onRetry={load} />
      <Table
        loading={isLoading && !data}
        columns={[
          { header: 'Job', cell: (j) => j.label || j.name },
          { header: 'Interval', cell: (j) => `${j.intervalMinutes} min` },
          { header: 'Scheduled', cell: (j) => (j.scheduled ? 'Yes' : 'No') },
          { header: 'Running', cell: (j) => (j.running ? 'Yes' : 'No') },
          { header: 'Last finished', cell: (j) => fmtLocal(j.lastFinishedAt) },
          { header: 'Duration', cell: (j) => (j.lastDurationMs != null ? `${j.lastDurationMs} ms` : '—') },
          { header: 'Last result', cell: (j) => (j.lastResult ? summary(j.lastResult) : '—') },
          { header: 'Last error', cell: (j) => j.lastError || '—' },
          {
            header: 'Action',
            cell: (j) => RUNNABLE.includes(j.name)
              ? <Button disabled={!!running} onClick={() => onRun(j)}>{running === j.name ? 'Running…' : 'Run now'}</Button>
              : '—',
          },
        ]}
        rows={data || []}
        rowKey={(j) => j.name}
      />
    </Panel>
  );
}

export default function Health() {
  const name = usePlatformName();
  const { data, isLoading, error, load } = useHealthStore();
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <PageHeader
        eyebrow={name}
        title="System health"
        subtitle="Live service checks for the platform operator."
        actions={<Button onClick={load} disabled={isLoading}>Refresh</Button>}
      />
      <Panel title="Service checks">
        <ErrorBanner message={error} onRetry={load} />
        <Table
          loading={isLoading && !data}
          columns={[
            { header: 'Service', key: 'service' },
            { header: 'Status', cell: (r) => <StatusBadge label={r.status} tone={HEALTH_WARN.includes(r.status) ? 'warn' : undefined} /> },
            { header: 'Last check', cell: (r) => fmtLocal(r.lastCheckAt) },
            { header: 'Detail', key: 'detail' },
          ]}
          rows={data || []}
          rowKey={(r) => r.service}
        />
      </Panel>
      <JobsPanel />
    </>
  );
}
