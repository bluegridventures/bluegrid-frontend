import { create } from 'zustand';
import { registerReset } from '../../resetRegistry';
import { createListSlice } from '../leads/listSlice';
import { adminClientsRequest, advanceClientRequest, clientsRequest } from './clientsFns';

const initialFilters = { page: 1, limit: 20 };
const params = (f) => ({ page: f.page, limit: f.limit });

/** Sales "Achieved Clients" (GET /clients). */
export const useClientsStore = create((set, get) =>
  createListSlice({ fetcher: clientsRequest, toParams: params, initialFilters })(set, get),
);

/** Company admin "Clients & Finance" (GET /admin/clients) + the advance action. */
export const useAdminClientsStore = create((set, get) => ({
  ...createListSlice({ fetcher: adminClientsRequest, toParams: params, initialFilters })(set, get),

  /**
   * POST /admin/clients/:id/advance -> { client, completedStep }. The row is replaced with data.client.
   * CLIENT_CHANGED / ALREADY_COMPLETE / 404: the list is refetched, then the error is shown.
   */
  advance: async (id, body) => {
    try {
      const data = await advanceClientRequest(id, body);
      set((s) => ({ items: s.items.map((c) => (c.id === id ? data.client : c)) }));
      return data;
    } catch (err) {
      if (err.code === 'CLIENT_CHANGED' || err.reasonCode === 'ALREADY_COMPLETE' || err.status === 404) get().fetch();
      throw err;
    }
  },
}));

registerReset(() => useClientsStore.getState().resetList());
registerReset(() => useAdminClientsStore.getState().resetList());
