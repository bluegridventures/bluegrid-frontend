import { create } from 'zustand';
import { registerReset } from '../../resetRegistry';
import { createListSlice } from '../leads/listSlice';
import { friendlyError } from '../leads/errors';
import { adminDashboardRequest, bdeDashboardRequest, bdeMetricRequest, teamProfileRequest } from './dashboardFns';

/** Generic "load one document, ignore stale responses" slice. */
const docSlice = (set, get, loader) => {
  let seq = 0;
  return {
    data: null, isLoading: false, hasLoaded: false, error: '',
    load: async () => {
      const id = ++seq;
      set({ isLoading: true, error: '' });
      try {
        const data = await loader(get());
        if (id === seq) set({ data, hasLoaded: true });
      } catch (err) {
        if (id === seq) set({ error: friendlyError(err) });
      } finally {
        if (id === seq) set({ isLoading: false });
      }
    },
    clearDoc: () => { seq += 1; set({ data: null, isLoading: false, hasLoaded: false, error: '' }); },
  };
};

/** GET /dashboard/bde. period default last_7_days. */
export const useBdeDashboardStore = create((set, get) => ({
  period: 'last_7_days',
  ...docSlice(set, get, (s) => bdeDashboardRequest(s.period)),
  setPeriod: (period) => { set({ period }); get().load(); },
}));

/** GET /dashboard/bde/metrics/:metric (card drill-down dialog). */
export const useBdeMetricStore = create((set, get) => ({
  title: '',
  ...createListSlice({
    fetcher: async (p) => {
      const res = await bdeMetricRequest(p);
      set({ title: res.title });
      return res;
    },
    toParams: (f) => f,
    initialFilters: { metric: 'dials', period: 'last_7_days', page: 1, limit: 50 },
  })(set, get),
  /** Open for a metric + period: reset to page 1 (the dialog then fetches because the filters changed). */
  start: (metric, period) => set({ items: [], meta: null, title: '', hasLoaded: false, filters: { metric, period, page: 1, limit: 50 } }),
}));

/** GET /admin/dashboard (defaults this_week + dials). Used by Company overview and Reports. */
export const useAdminDashboardStore = create((set, get) => ({
  period: 'this_week',
  sortBy: 'dials',
  ...docSlice(set, get, (s) => adminDashboardRequest({ period: s.period, sortBy: s.sortBy })),
  setPeriod: (period) => { set({ period }); get().load(); },
  setSortBy: (sortBy) => { set({ sortBy }); get().load(); },
}));

/** GET /admin/team/:id/profile (team member modal). */
export const useTeamProfileStore = create((set, get) => ({
  id: '',
  ...docSlice(set, get, (s) => teamProfileRequest(s.id)),
  open: (id) => { get().clearDoc(); set({ id }); return get().load(); },
}));

registerReset(() => {
  useBdeDashboardStore.setState({ period: 'last_7_days' }); useBdeDashboardStore.getState().clearDoc();
  useAdminDashboardStore.setState({ period: 'this_week', sortBy: 'dials' }); useAdminDashboardStore.getState().clearDoc();
  useTeamProfileStore.getState().clearDoc();
  useBdeMetricStore.getState().resetList();
});
