import { http } from '../../http';
import { ENDPOINTS } from '../../constant';
import { buildQuery } from '../../query';

const P = ENDPOINTS.platform;

export const TENANT_STATUSES = ['Trial', 'Active', 'Past due', 'Suspended'];
export const LEDGER_KINDS = ['Setup fee', 'Monthly subscription'];

export const dashboardRequest = () => http(P.dashboard);
export const tenantsRequest = (p) => http(P.tenants + buildQuery(p), { meta: true });
export const tenantRequest = (id) => http(P.tenant(id));
export const createTenantRequest = (body) => http(P.tenants, { method: 'POST', body });
export const updateTenantRequest = (id, body) => http(P.tenant(id), { method: 'PATCH', body });
export const plansRequest = () => http(P.plans);
export const createPlanRequest = (body) => http(P.plans, { method: 'POST', body });
export const updatePlanRequest = (id, body) => http(P.plan(id), { method: 'PATCH', body });
export const ledgerRequest = (p) => http(P.ledger + buildQuery(p), { meta: true });
export const createLedgerRequest = (body) => http(P.ledger, { method: 'POST', body });
export const healthRequest = () => http(P.health);
export const importsRequest = (p) => http(P.imports + buildQuery(p), { meta: true });
export const settingsRequest = () => http(P.settings);
export const updateSettingsRequest = (body) => http(P.settings, { method: 'PATCH', body });
export const jobsRequest = () => http(P.jobs);
export const runJobRequest = (name) => http(P.runJob(name), { method: 'POST' });

/** Health statuses that get the warn style (everything else uses the normal tag). */
export const HEALTH_WARN = ['Unavailable', 'Not running', 'Degraded', 'Stale', 'Not configured'];
