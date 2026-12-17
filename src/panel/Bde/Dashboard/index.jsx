import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader, Panel, AnalyticsCard, StatGrid, FilterDropdown, BarChart, Table, ProviderCell, Button, EmptyState, ErrorBanner } from '../../../components/shared';
import { useLeadModals } from '../../../components/Bde/LeadModals';
import { useBdeDashboardStore } from '../../../store/features/dashboard/useDashboardStores';
import { BDE_PERIOD_OPTIONS } from '../../../store/features/dashboard/dashboardFns';
import { fmtLocal } from '../../../utils/utils';

// [label, API metrics key, drill-down metric (or follow-up tab)]
const CARDS = [
  ['Total dials', 'dials', 'dials'],
  ['Connected', 'connected', 'connected'],
  ['Appointments set', 'appointmentsSet', 'appointments'],
  ['BAA sent', 'baaSent', 'baa'],
  ['Clients achieved', 'clientsAchieved', 'clients'],
  ['Today’s follow-ups', 'todaysFollowUps', 'today'],
  ['Missed follow-ups', 'missedFollowUps', 'missed'],
];

export default function BdeDashboard() {
  const { period, data, isLoading, error, setPeriod, load } = useBdeDashboardStore();
  const { open, modals } = useLeadModals();
  const navigate = useNavigate();
  useEffect(() => { load(); }, [load]);

  const m = data?.metrics;
  const days = (data?.dialActivity || []).map((d) => ({ label: d.label, value: d.count }));
  const queue = data?.followUpQueue || [];
  const recent = data?.recentActivity || [];

  const onCard = (key, label) => {
    if (key === 'today' || key === 'missed') navigate(`/bde/follow-ups?tab=${key === 'today' ? 'Today' : 'Missed'}`);
    else open('metric', key, { period, title: label });
  };

  return (
    <>
      <PageHeader
        title="Sales dashboard"
        subtitle={new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        actions={<FilterDropdown label="Performance period" value={period} onChange={setPeriod} options={BDE_PERIOD_OPTIONS} />}
      />
      <ErrorBanner message={error} onRetry={load} />
      <StatGrid cols={7}>
        {CARDS.map(([label, field, k]) => {
          const n = m ? m[field] : isLoading ? '…' : '—';
          return <AnalyticsCard key={k} label={label} value={n} tone={k === 'missed' && m?.[field] ? 'danger' : undefined} onClick={() => onCard(k, label)} />;
        })}
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
        <Panel title="Dial activity" tone="trend">
          <small className="text-[#c1d6d7]">Last seven days</small>
          <BarChart data={days} />
        </Panel>
        <Panel title="Follow-up queue" actions={<Link to="/bde/follow-ups" className="font-semibold text-brand hover:underline">View all →</Link>}>
          {queue.map((f, i) => (
            <div key={f.followUpId || `${f.lead.id}-${i}`} className="flex items-center justify-between gap-3.5 border-b border-line py-2.5 last:border-0">
              <div>
                <ProviderCell name={f.lead.name} npi={f.lead.npi} onClick={() => open('lead', f.lead.id)} />
                <small className="block text-muted">{fmtLocal(f.dueAt)} · {f.reason}</small>
              </div>
              <Button onClick={() => open('lead', f.lead.id)}>Open</Button>
            </div>
          ))}
          {data && !queue.length && <EmptyState>Your queue is clear.</EmptyState>}
        </Panel>
      </div>

      <Panel title="Recent activity" actions={<Link to="/bde/my-leads" className="font-semibold text-brand hover:underline">Open my leads →</Link>}>
        <Table
          columns={[
            { header: 'Provider', cell: (r) => (r.lead ? <ProviderCell name={r.lead.name} npi={r.lead.npi} onClick={() => open('lead', r.lead.id)} /> : '—') },
            { header: 'Activity', cell: (r) => r.label },
            { header: 'Recorded by', cell: (r) => r.by },
            { header: 'When', cell: (r) => fmtLocal(r.at) },
          ]}
          rows={recent}
          rowKey={(r, i) => `${r.at}-${r.label}-${i}`}
          empty={data ? 'No records match this view.' : ''}
        />
      </Panel>
      {modals}
    </>
  );
}
