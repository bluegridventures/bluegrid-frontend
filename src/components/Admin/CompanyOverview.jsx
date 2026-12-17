import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Panel, AnalyticsCard, StatGrid, FilterDropdown, ErrorBanner } from '../shared';
import AgentPerformance from './AgentPerformance';
import { useAdminModals } from './Modals';
import { useAuthStore } from '../../store/features/auth/useAuthStore';
import { useAdminDashboardStore } from '../../store/features/dashboard/useDashboardStores';
import { ADMIN_PERIOD_OPTIONS, changeHint } from '../../store/features/dashboard/dashboardFns';
import { fmtZone } from '../../utils/utils';

const METRICS = [
  ['Dials', 'dials'],
  ['Connected', 'connected'],
  ['Appointments', 'appointments'],
  ['BAA sent', 'baaSent'],
  ['Clients achieved', 'clientsAchieved'],
];
const SNAPSHOT = [
  ['Today’s follow-ups', 'todaysFollowUps'],
  ['Missed follow-ups', 'missedFollowUps'],
  ['Available pool', 'availablePool'],
  ['Claimed leads', 'claimedLeads'],
  ['Active sales users', 'activeSalesUsers'],
];
const ATTENTION = [
  ['warmLeadsAwaitingReassignment', 'Warm leads awaiting reassignment', '/admin/lead-management?stage=Admin%20review'],
  ['pendingHandoffs', 'Pending handoffs', '/admin/transfers'],
  ['contractsToSend', 'Contracts to send', '/admin/clients-finance'],
];

/** Shared by the Dashboard and Reports pages (GET /admin/dashboard). `report` hides the "needs attention / recent" row. */
export default function CompanyOverview({ report = false }) {
  const tenant = useAuthStore((s) => s.user?.tenant);
  const { period, sortBy, data, isLoading, error, setPeriod, setSortBy, load } = useAdminDashboardStore();
  const { open, modals } = useAdminModals();
  useEffect(() => { load(); }, [load]);

  const zone = data?.period?.timezone || tenant?.timezone;
  const placeholder = isLoading ? '…' : '—';

  return (
    <>
      <PageHeader
        eyebrow={tenant?.name}
        title={report ? 'Sales reports' : 'Company overview'}
        subtitle={report ? 'Compare outreach and conversions across the sales team.' : 'Sales performance and work awaiting your team.'}
        actions={<FilterDropdown label="Reporting period" value={period} onChange={setPeriod} options={ADMIN_PERIOD_OPTIONS} />}
      />
      <ErrorBanner message={error} onRetry={load} />
      <StatGrid cols={5}>
        {METRICS.map(([label, k]) => {
          const m = data?.metrics?.[k];
          return <AnalyticsCard key={k} label={label} value={m ? m.value : placeholder} hint={m ? changeHint(m, data.period.key) : undefined} />;
        })}
        {SNAPSHOT.map(([label, k]) => (
          <AnalyticsCard key={k} label={label} value={data ? data.snapshot[k] : placeholder} hint="Current snapshot" />
        ))}
      </StatGrid>

      {!report && (
        <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
          <Panel title="Needs attention" tone="dark">
            {ATTENTION.map(([k, label, to]) => (
              <div key={k} className="flex items-center justify-between gap-3.5 border-b border-[#456069] py-2.5 last:border-0">
                <span><b>{data ? data.needsAttention[k] : placeholder}</b> &nbsp;{label}</span>
                <Link to={to} className="font-semibold text-[#b8efd6] hover:underline">Review →</Link>
              </div>
            ))}
          </Panel>
          <Panel title="Recent changes">
            {(data?.recentChanges || []).slice(0, 3).map((e) => (
              <div key={e.id} className="border-b border-line py-2.5 last:border-0">
                <b>{e.type}</b>
                <small className="block text-muted">{e.actor?.name} · {fmtZone(e.at, zone)}</small>
              </div>
            ))}
            {data && !data.recentChanges.length && <p className="py-2.5 text-muted">No recent changes.</p>}
          </Panel>
        </div>
      )}

      <AgentPerformance rows={data?.agentPerformance || []} sortBy={sortBy} onSort={setSortBy} onOpenAgent={(id) => open('agent', id)} />
      {modals}
    </>
  );
}
