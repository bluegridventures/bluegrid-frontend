import { http } from '../../http';
import { ENDPOINTS } from '../../constant';
import { buildQuery } from '../../query';

export const clientsRequest = (p) => http(ENDPOINTS.clients + buildQuery(p), { meta: true });
export const adminClientsRequest = (p) => http(ENDPOINTS.adminClients.list + buildQuery(p), { meta: true });
export const advanceClientRequest = (id, body) => http(ENDPOINTS.adminClients.advance(id), { method: 'POST', body });
