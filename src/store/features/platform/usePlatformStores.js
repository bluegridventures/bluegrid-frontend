import { create } from 'zustand';
import { registerReset } from '../../resetRegistry';
import { createListSlice } from '../leads/listSlice';
import { friendlyError } from '../leads/errors';
import {
  createLedgerRequest, createPlanRequest, createTenantRequest, dashboardRequest, healthRequest, importsRequest,
  jobsRequest, ledgerRequest, plansRequest, runJobRequest, settingsRequest, tenantRequest, tenantsRequest,
  updatePlanRequest, updateSettingsRequest, updateTenantRequest,
} from './platformFns';

/** "load one document / array, ignore stale responses" slice (dashboard, plans, health, settings, jobs). */
const docSlice = (set, loader) => {
  let seq = 0;
  return {
    data: null, isLoading: false, hasLoaded: false, error: '',
    load: async () => {
      const id = ++seq;
      set({ isLoading: true, error: '' });
      try {
        const data = await loader();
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

/** GET /platform/dashboard */
export const usePlatformDashboardStore = create((set) => ({ ...docSlice(set, dashboardRequest) }));

/** GET /platform/plans. data = [{ id, name, setupFee, monthlyFee, tenantCount }] */
export const usePlansStore = create((set, get) => ({
  ...docSlice(set, plansRequest),
  /** POST /platform/plans -> plan. Plans (and the companies' plan names) are refetched. */
  create: async (body) => {
    const data = await createPlanRequest(body);
    await get().load();
    return data.plan;
  },
  /** PATCH /platform/plans/:id (partial) -> plan */
  update: async (id, body) => {
    const data = await updatePlanRequest(id, body);
    await get().load();
    useTenantsStore.getState().fetch();
    usePlatformDashboardStore.getState().load();
    return data.plan;
  },
}));

/** GET /platform/tenants (search, status, pagination) + create / update. */
export const useTenantsStore = create((set, get) => ({
  ...createListSlice({
    fetcher: tenantsRequest,
    toParams: (f) => ({ search: f.search.trim(), status: f.status, page: f.page, limit: f.limit }),
    initialFilters: { search: '', status: '', page: 1, limit: 20 },
  })(set, get),

  /** GET /platform/tenants/:id -> tenant + { leadCount, admin } */
  getTenant: (id) => tenantRequest(id),

  /** POST /platform/tenants (201) -> { tenant, invite }. */
  create: async (body) => {
    const data = await createTenantRequest(body);
    refreshAfterTenantChange();
    return data;
  },
  /** PATCH /platform/tenants/:id (partial) -> { tenant } */
  update: async (id, body) => {
    const data = await updateTenantRequest(id, body);
    refreshAfterTenantChange();
    return data;
  },
}));

function refreshAfterTenantChange() {
  useTenantsStore.getState().fetch();
  usePlatformDashboardStore.getState().load();
  usePlansStore.getState().load(); // tenantCount
}

/** Company dropdown for the ledger / imports filters and the ledger form (GET /platform/tenants?limit=100). */
export const useCompanyOptionsStore = create((set) => ({
  items: [], hasLoaded: false,
  load: async () => {
    try {
      const { data } = await tenantsRequest({ limit: 100 });
      set({ items: data, hasLoaded: true });
    } catch { /* the dropdown just stays short */ }
  },
}));

/** GET /platform/ledger (tenantId filter, pagination; meta.totalAmount) + POST. */
export const useLedgerStore = create((set, get) => ({
  ...createListSlice({
    fetcher: ledgerRequest,
    toParams: (f) => ({ tenantId: f.tenantId, page: f.page, limit: f.limit }),
    initialFilters: { tenantId: '', page: 1, limit: 20 },
  })(set, get),
  /** POST /platform/ledger (201) -> entry; the list is refetched. */
  create: async (body) => {
    const data = await createLedgerRequest(body);
    get().fetch();
    return data.entry;
  },
}));

/** GET /platform/health */
export const useHealthStore = create((set) => ({ ...docSlice(set, healthRequest) }));

/** GET /platform/imports */
export const usePlatformImportsStore = create((set, get) =>
  createListSlice({
    fetcher: importsRequest,
    toParams: (f) => ({ tenantId: f.tenantId, page: f.page, limit: f.limit }),
    initialFilters: { tenantId: '', page: 1, limit: 20 },
  })(set, get),
);

/** GET / PATCH /platform/settings */
export const usePlatformSettingsStore = create((set, get) => ({
  ...docSlice(set, settingsRequest),
  save: async (body) => {
    const data = await updateSettingsRequest(body);
    set({ data, hasLoaded: true });
    return data;
  },
}));

/** GET /platform/jobs + manual runs. */
export const useJobsStore = create((set, get) => ({
  ...docSlice(set, jobsRequest),
  running: '',
  /** POST /platform/jobs/:name/run -> { name, label, result }. The job list is refetched. */
  run: async (name) => {
    set({ running: name });
    try {
      const data = await runJobRequest(name);
      get().load();
      return data;
    } finally {
      set({ running: '' });
    }
  },
}));

registerReset(() => {
  usePlatformDashboardStore.getState().clearDoc();
  usePlansStore.getState().clearDoc();
  useTenantsStore.getState().resetList();
  useCompanyOptionsStore.setState({ items: [], hasLoaded: false });
  useLedgerStore.getState().resetList();
  useHealthStore.getState().clearDoc();
  usePlatformImportsStore.getState().resetList();
  usePlatformSettingsStore.getState().clearDoc();
  useJobsStore.getState().clearDoc();
});
