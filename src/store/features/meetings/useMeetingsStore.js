import { create } from 'zustand';
import { registerReset } from '../../resetRegistry';
import { createListSlice } from '../leads/listSlice';
import { useAuthStore } from '../auth/useAuthStore';
import { useMyLeadsStore } from '../leads/useMyLeadsStore';
import { useAdminLeadsStore } from '../leads/useAdminLeadsStore';
import { useLeadDetailStore } from '../leads/useLeadDetailStore';
import { useFollowUpsStore } from '../followups/useFollowUpsStore';
import { useClientsStore, useAdminClientsStore } from '../clients/useClientsStore';
import { createMeetingRequest, meetingActionRequest, meetingRequest, meetingsRequest } from './meetingsFns';

const isSalesRole = (r) => r === 'sales_executive' || r === 'closer';

/**
 * Appointments list for both portals (GET /meetings). The server scopes it: sales = meetings of leads I own,
 * company admin = every meeting (extra filter: ownerId).
 */
export const useMeetingsStore = create((set, get) => ({
  ...createListSlice({
    fetcher: meetingsRequest,
    toParams: (f) => ({ status: f.status, ownerId: f.ownerId, page: f.page, limit: f.limit }),
    initialFilters: { status: '', ownerId: '', page: 1, limit: 20 },
  })(set, get),

  /** GET /meetings/:id -> meeting (fresh allowedActions). */
  getMeeting: async (id) => (await meetingRequest(id)).meeting,

  /** POST /meetings (company admin) -> { meeting }. */
  create: async (body) => {
    const data = await createMeetingRequest(body);
    get().fetch();
    useAdminLeadsStore.getState().fetch();
    return data;
  },

  /**
   * POST /meetings/:id/actions -> { meeting, lead, followUp }. The meeting row is replaced from the response,
   * then whatever the action touched is refetched: leads, follow-ups and (BAA signed) clients.
   */
  act: async (id, body) => {
    let data;
    try {
      data = await meetingActionRequest(id, body);
    } catch (err) {
      if (err.reasonCode === 'INVALID_STATE' || err.code === 'LEAD_CHANGED' || err.status === 404) get().fetch(); // stale view
      throw err;
    }
    set((s) => ({ items: s.items.map((m) => (m.id === id ? data.meeting : m)) }));
    const sales = isSalesRole(useAuthStore.getState().user?.role);
    get().fetch();
    useLeadDetailStore.getState().openLead(data.lead.id, { silent: true });
    if (sales) {
      useMyLeadsStore.getState().fetch();
      useFollowUpsStore.getState().fetch();
      if (body.action === 'record_baa_signed') useClientsStore.getState().fetch();
    } else {
      useAdminLeadsStore.getState().fetch();
      if (body.action === 'record_baa_signed' && useAdminClientsStore.getState().hasLoaded) useAdminClientsStore.getState().fetch();
    }
    return data;
  },
}));

registerReset(() => useMeetingsStore.getState().resetList());
