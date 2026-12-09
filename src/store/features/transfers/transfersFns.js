import { http } from '../../http';
import { ENDPOINTS } from '../../constant';
import { buildQuery } from '../../query';

const T = ENDPOINTS.transfers;
const A = ENDPOINTS.adminTransfers;
const R = ENDPOINTS.adminReassign;

export const TRANSFER_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Cancelled', 'Superseded'];

/** Lists resolve { data, meta }; actions resolve `data`. */
export const transfersRequest = (p) => http(T.list + buildQuery(p), { meta: true });
export const createTransferRequest = (leadId, body) => http(T.create(leadId), { method: 'POST', body });
export const acceptTransferRequest = (id) => http(T.accept(id), { method: 'POST' });
export const rejectTransferRequest = (id, body) => http(T.reject(id), { method: 'POST', body });
export const cancelTransferRequest = (id) => http(T.cancel(id), { method: 'POST' });

export const adminTransfersRequest = (p) => http(A.list + buildQuery(p), { meta: true });
export const adminCancelTransferRequest = (id, body) => http(A.cancel(id), { method: 'POST', body });

export const reassignPreviewRequest = (leadIds) => http(R.preview, { method: 'POST', body: { leadIds } });
export const reassignRequest = (body) => http(R.confirm, { method: 'POST', body });

const SKIP_REASONS = {
  LEAD_PROTECTED: 'protected lead',
  SAME_OWNER: 'already owned by that agent',
  NOT_FOUND: 'not found',
  LEAD_CHANGED: 'changed meanwhile',
};
export const skipReason = (code) => SKIP_REASONS[code] || code;

/** "3 reassigned to Maya Lee. 1 skipped (protected lead)." */
export function describeReassign(data) {
  const n = data.reassigned.length;
  const counts = {};
  data.skipped.forEach((s) => { counts[s.reasonCode] = (counts[s.reasonCode] || 0) + 1; });
  const skipped = Object.entries(counts).map(([c, k]) => `${k} ${skipReason(c)}`).join(', ');
  return `${n} reassigned to ${data.newOwner.name}.${data.skipped.length ? ` ${data.skipped.length} skipped (${skipped}).` : ''}`;
}
