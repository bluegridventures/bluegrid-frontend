import { http } from '../../http';
import { ENDPOINTS } from '../../constant';
import { buildQuery } from '../../query';

const F = ENDPOINTS.followUps;

/** Follow-ups tabs: UI label -> API value. */
export const FOLLOW_UP_TABS = ['Open', 'Today', 'Upcoming', 'Missed', 'Completed'];

/** "Today" is judged in the rep's own time zone (the UI says "your time"). */
const browserZone = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; }
};

export const followUpsRequest = (f) =>
  http(F.list + buildQuery({ tab: f.tab, tz: browserZone(), page: f.page, limit: f.limit }), { meta: true });
export const rescheduleRequest = (id, body) => http(F.reschedule(id), { method: 'POST', body });
export const completeRequest = (id, body) => http(F.complete(id), { method: 'POST', body });
