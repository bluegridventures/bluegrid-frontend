import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, Panel, Table, Tabs, Button, ProviderCell, ErrorBanner, Pagination } from '../../../components/shared';
import { useLeadModals } from '../../../components/Bde/LeadModals';
import { useFollowUpsStore } from '../../../store/features/followups/useFollowUpsStore';
import { FOLLOW_UP_TABS } from '../../../store/features/followups/followUpsFns';
import { fmtLocal } from '../../../utils/utils';

export default function FollowUps() {
  const { items, meta, filters, isLoading, hasLoaded, error, setFilters, setPage, fetch } = useFollowUpsStore();
  const { open, modals } = useLeadModals();
  const [params, setParams] = useSearchParams();
  const tab = FOLLOW_UP_TABS.includes(params.get('tab')) ? params.get('tab') : 'Open'; // the URL stays the source of truth
  const apiTab = tab.toLowerCase();
  const completed = apiTab === 'completed';

  useEffect(() => {
    if (useFollowUpsStore.getState().filters.tab !== apiTab) setFilters({ tab: apiTab });
  }, [apiTab, setFilters]);
  useEffect(() => { fetch(); }, [filters, fetch]);

  const provider = (f) => <ProviderCell name={f.lead.name} npi={f.lead.npi} onClick={() => open('lead', f.lead.id)} />;
  const columns = completed
    ? [
        { header: 'Provider', cell: provider },
        { header: 'Completed', cell: (f) => fmtLocal(f.completedAt) },
        { header: 'Reason', cell: (f) => f.reason },
        { header: 'Completion note', cell: (f) => f.completionNote || '—' },
      ]
    : [
        { header: 'Provider', cell: provider },
        { header: 'Due (your time)', cell: (f) => fmtLocal(f.dueAt) },
        { header: 'Reason', cell: (f) => f.reason },
        { header: 'Status', cell: (f) => (f.isMissed ? <b className="text-danger">Missed</b> : 'Scheduled') },
        {
          header: 'Actions',
          cell: (f) => (
            <span className="inline-flex gap-2">
              <Button onClick={() => open('apiCall', f.lead.id)}>Record call</Button>
              <Button onClick={() => open('apiReschedule', f.id, { name: f.lead.name })}>Reschedule</Button>
              <Button onClick={() => open('apiComplete', f.id, { name: f.lead.name })}>Complete</Button>
            </span>
          ),
        },
      ];

  return (
    <>
      <PageHeader title="Follow-ups" subtitle="Review scheduled calls and record what happens next." />
      <Panel>
        <Tabs tabs={FOLLOW_UP_TABS} value={tab} onChange={(t) => setParams({ tab: t })} />
        <ErrorBanner message={error} onRetry={fetch} />
        <Table columns={columns} rows={items} rowKey={(f) => f.id} loading={isLoading} empty={hasLoaded || error ? 'No records match this view.' : ''} />
        <Pagination meta={meta} disabled={isLoading} onPage={setPage} onLimit={(limit) => setFilters({ limit })} />
      </Panel>
      {modals}
    </>
  );
}
