import { create } from 'zustand';
import { registerReset } from '../../resetRegistry';
import { createListSlice } from '../leads/listSlice';
import { activityRequest } from '../dashboard/dashboardFns';

/** GET /admin/activity. Search is debounced by the page; any filter change resets to page 1 (setFilters). */
export const useActivityStore = create((set, get) =>
  createListSlice({
    fetcher: activityRequest,
    toParams: (f) => ({ search: f.search.trim(), userId: f.userId, from: f.from, to: f.to, page: f.page, limit: f.limit }),
    initialFilters: { search: '', userId: '', from: '', to: '', page: 1, limit: 20 },
  })(set, get),
);
registerReset(() => useActivityStore.getState().resetList());
