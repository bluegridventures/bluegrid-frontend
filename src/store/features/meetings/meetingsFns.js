import { http } from '../../http';
import { ENDPOINTS } from '../../constant';
import { buildQuery } from '../../query';

const M = ENDPOINTS.meetings;

export const MEETING_STATUSES = [
  'Pending confirmation', 'Confirmed', 'Rescheduled', 'No-show', 'Follow-up required', 'Proposal sent',
  'Decision pending', 'Additional meeting required', 'Not interested', 'Move to onboarding',
];
export const MEETING_RESULTS = [
  'Follow-up required', 'Proposal sent', 'Decision pending', 'Additional meeting required', 'Not interested', 'Move to onboarding',
];
/** Results that need followUpAt. */
export const RESULT_NEEDS_FOLLOW_UP = ['Follow-up required', 'Additional meeting required'];
export const CONFIRM_CHANNELS = ['Calendar invite accepted', 'Email reply', 'Phone confirmation'];

/** allowedActions value -> label shown in the "Next action" dropdown. */
export const ACTION_LABELS = {
  confirm: 'Confirm meeting',
  reschedule: 'Reschedule meeting',
  no_show: 'Mark no-show',
  record_outcome: 'Record outcome',
  record_baa_sent: 'Record BAA sent',
  record_baa_signed: 'Record BAA signed',
};

export const meetingsRequest = (p) => http(M.list + buildQuery(p), { meta: true });
export const meetingRequest = (id) => http(M.one(id));
export const createMeetingRequest = (body) => http(M.list, { method: 'POST', body });
export const meetingActionRequest = (id, body) => http(M.actions(id), { method: 'POST', body });
