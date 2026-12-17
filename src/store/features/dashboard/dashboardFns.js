import { http } from '../../http';
import { ENDPOINTS } from '../../constant';
import { buildQuery } from '../../query';

const D = ENDPOINTS.dashboard;

export const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Sales dashboard periods (label -> API key). */
export const BDE_PERIOD_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
  { value: 'all_time', label: 'All time' },
];
/** Company admin periods (company timezone, weeks start Monday). */
export const ADMIN_PERIOD_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'last_week', label: 'Last Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'all_time', label: 'All Time' },
];
export const SORT_OPTIONS = [
  { value: 'dials', label: 'Dials' },
  { value: 'connected', label: 'Connected' },
  { value: 'appointments', label: 'Appointments' },
  { value: 'baa', label: 'BAA sent' },
  { value: 'clients', label: 'Clients achieved' },
];

export const bdeDashboardRequest = (period) => http(D.bde + buildQuery({ period, tz: browserZone() }));
/** Resolves { data: rows, meta } so it fits createListSlice. */
export const bdeMetricRequest = async ({ metric, period, page, limit }) => {
  const res = await http(D.bdeMetric(metric) + buildQuery({ period, tz: browserZone(), page, limit }), { meta: true });
  return { data: res.data.rows, meta: res.meta, title: res.data.title };
};
export const adminDashboardRequest = ({ period, sortBy }) => http(D.admin + buildQuery({ period, sortBy }));
export const teamProfileRequest = (id) => http(ENDPOINTS.adminTeamProfile(id));
export const activityRequest = (p) => http(ENDPOINTS.adminActivity + buildQuery(p), { meta: true });

/** Small text under an admin metric card. */
export function changeHint(m, period) {
  if (period === 'all_time') return 'All recorded activity';
  if (m.changePct !== null && m.changePct !== undefined) return `${m.changePct >= 0 ? '+' : ''}${m.changePct}% vs prior period`;
  return m.value > 0 ? 'New this period' : 'No prior activity';
}
