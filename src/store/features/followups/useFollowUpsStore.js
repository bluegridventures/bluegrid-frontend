import { create } from 'zustand';
import { registerReset } from '../../resetRegistry';
import { createListSlice } from '../leads/listSlice';
import { completeRequest, followUpsRequest, rescheduleRequest } from './followUpsFns';

/** Follow-ups page (GET /follow-ups). filters.tab is the lower-case API value: open | today | upcoming | missed | completed. */
export const useFollowUpsStore = create((set, get) => ({
  ...createListSlice({
    fetcher: followUpsRequest,
    toParams: (f) => f,
    initialFilters: { tab: 'open', page: 1, limit: 20 },
  })(set, get),

  /** POST /follow-ups/:id/reschedule, then refetch the active tab. */
  reschedule: async (id, body) => {
    const data = await rescheduleRequest(id, body);
    await get().fetch();
    return data.followUp;
  },

  /** POST /follow-ups/:id/complete, then refetch the active tab. */
  complete: async (id, body) => {
    const data = await completeRequest(id, body);
    await get().fetch();
    return data.followUp;
  },
}));

registerReset(() => useFollowUpsStore.getState().resetList());
