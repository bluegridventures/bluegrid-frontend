import { create } from 'zustand';
import { registerReset } from '../../resetRegistry';
import { createListSlice } from '../leads/listSlice';
import { useMyLeadsStore } from '../leads/useMyLeadsStore';
import { useAdminLeadsStore } from '../leads/useAdminLeadsStore';
import {
  acceptTransferRequest, adminCancelTransferRequest, adminTransfersRequest, cancelTransferRequest,
  rejectTransferRequest, transfersRequest,
} from './transfersFns';

const initialFilters = { status: '', page: 1, limit: 20 };

/** After a stale decision (already decided / lead changed) the list is refetched, then the error is shown. */
const STALE = ['TRANSFER_NOT_PENDING', 'LEAD_CHANGED'];
const guarded = (get) => async (fn) => {
  try {
    return await fn();
  } catch (err) {
    if (STALE.includes(err.code) || err.status === 404) get().fetch();
    throw err;
  }
};

/** Sales lists. direction = 'incoming' (Incoming Transfers) | 'outgoing' (Transferred Leads). */
const makeSalesStore = (direction) => {
  const store = create((set, get) => {
    const run = guarded(get);
    return {
      ...createListSlice({
        fetcher: transfersRequest,
        toParams: (f) => ({ direction, status: f.status, page: f.page, limit: f.limit }),
        initialFilters,
      })(set, get),

      /** POST /transfers/:id/accept -> { transfer, lead }. Refetches Incoming + My Leads. */
      accept: (id) => run(async () => {
        const data = await acceptTransferRequest(id);
        await get().fetch();
        useMyLeadsStore.getState().fetch();
        return data;
      }),
      /** POST /transfers/:id/reject { note } */
      reject: (id, body) => run(async () => {
        const data = await rejectTransferRequest(id, body);
        await get().fetch();
        return data;
      }),
      /** POST /transfers/:id/cancel (sender) */
      cancel: (id) => run(async () => {
        const data = await cancelTransferRequest(id);
        await get().fetch();
        return data;
      }),
    };
  });
  registerReset(() => store.getState().resetList());
  return store;
};

export const useIncomingTransfersStore = makeSalesStore('incoming');
export const useOutgoingTransfersStore = makeSalesStore('outgoing');

/** Company admin Transfers page (GET /admin/transfers). */
export const useAdminTransfersStore = create((set, get) => ({
  ...createListSlice({
    fetcher: adminTransfersRequest,
    toParams: (f) => ({ status: f.status, page: f.page, limit: f.limit }),
    initialFilters,
  })(set, get),

  /** POST /admin/transfers/:id/cancel { note } */
  cancel: (id, body) => guarded(get)(async () => {
    const data = await adminCancelTransferRequest(id, body);
    await get().fetch();
    useAdminLeadsStore.getState().fetch();
    return data;
  }),
}));

registerReset(() => useAdminTransfersStore.getState().resetList());
