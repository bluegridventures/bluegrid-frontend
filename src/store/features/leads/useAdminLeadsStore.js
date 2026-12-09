import { create } from 'zustand';
import { registerReset } from '../../resetRegistry';
import { adminLeadsRequest, adminParams } from './leadsFns';
import { createListSlice } from './listSlice';
import { reassignPreviewRequest, reassignRequest } from '../transfers/transfersFns';
import { useAdminTransfersStore } from '../transfers/useTransfersStore';

const initialFilters = { search: '', stage: '', ownerId: '', page: 1, limit: 20 };

/** Company admin Lead Management list (GET /admin/leads). */
export const useAdminLeadsStore = create((set, get) => ({
  ...createListSlice({ fetcher: adminLeadsRequest, toParams: adminParams, initialFilters })(set, get),

  /** POST /admin/leads/reassign/preview -> { eligible, ineligible } */
  previewReassign: (leadIds) => reassignPreviewRequest(leadIds),

  /** POST /admin/leads/reassign -> { reassigned, skipped, newOwner } (200 even when some are skipped). Refetches leads + transfers. */
  reassign: async (body) => {
    const data = await reassignRequest(body);
    get().fetch();
    if (useAdminTransfersStore.getState().hasLoaded) useAdminTransfersStore.getState().fetch();
    return data;
  },
}));

registerReset(() => useAdminLeadsStore.getState().resetList());
