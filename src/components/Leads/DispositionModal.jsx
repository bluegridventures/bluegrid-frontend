import { useEffect, useState } from 'react';
import { Modal, FormModal, Field, SelectField, TextAreaField, CheckboxGroup, Button, ErrorBanner, showToast } from '../shared';
import { useLeadDetailStore } from '../../store/features/leads/useLeadDetailStore';
import { useMyLeadsStore } from '../../store/features/leads/useMyLeadsStore';
import { useFollowUpsStore } from '../../store/features/followups/useFollowUpsStore';
import { useMembersPicker } from '../../store/features/team/useMembersStore';
import { friendlyError } from '../../store/features/leads/errors';
import { BDE_SERVICES, CALL_OUTCOMES, NOT_INTERESTED_REASONS } from '../../utils/data';
import { toIso } from './leadUtils';

const RECONTACT = [
  { value: 'never', label: 'Never again' },
  { value: 'after_3_months', label: 'After 3 months' },
  { value: 'after_6_months', label: 'After 6 months' },
];
const opt = (v) => (v && String(v).trim() ? String(v).trim() : undefined);

/** Form values -> POST /leads/:id/dispositions body. Input names already match the API field names. */
export function buildDispositionBody(outcome, p) {
  const body = { outcome, phones: p.phones, note: (p.note || '').trim() };
  switch (outcome) {
    case 'No response':
      body.voicemailLeft = p.voicemailLeft;
      break;
    case 'Gatekeeper block':
      Object.assign(body, { gatekeeperName: (p.gatekeeperName || '').trim(), followUpAt: toIso(p.followUpAt), replacementPhone: opt(p.replacementPhone) });
      break;
    case 'Wrong number':
      body.replacementPhone = opt(p.replacementPhone);
      break;
    case 'Do not call':
      body.reason = p.reason;
      break;
    case 'Not interested':
      Object.assign(body, { reason: p.reason, recontact: p.recontact });
      break;
    case 'Callback':
      Object.assign(body, { followUpAt: toIso(p.followUpAt), reason: (p.reason || '').trim(), contactPerson: p.contactPerson });
      break;
    case 'Showing interest':
      Object.assign(body, { followUpAt: toIso(p.followUpAt), services: p.services });
      break;
    case 'Appointment scheduled':
      Object.assign(body, {
        email: (p.email || '').trim(), meetingAt: toIso(p.meetingAt), meetingLink: (p.meetingLink || '').trim(), services: p.services,
        ...(p.participants?.length ? { participants: p.participants } : {}),
      });
      break;
    default:
  }
  return body;
}

/** Optional participants = teammates (ids) from GET /team/members?excludeSelf=true. */
function ParticipantsField() {
  const { members, isLoading, error } = useMembersPicker({ excludeSelf: true });
  return (
    <>
      <CheckboxGroup legend="Optional participants" name="participants" options={members.map((m) => ({ value: m.id, label: m.name }))} />
      {isLoading && !members.length && <p className="text-muted">Loading team…</p>}
      {error && <p className="text-danger">Could not load team members: {error}</p>}
    </>
  );
}

function OutcomeFields({ lead, callable, outcome }) {
  return (
    <>
      <CheckboxGroup
        legend={outcome === 'Wrong number' ? 'Identify wrong number(s)' : 'Dialed number(s)'}
        name="phones"
        options={callable.map((p) => p.value)}
        checked={callable.length === 1 ? [callable[0].value] : []}
      />
      {outcome === 'No response' && <SelectField label="Voicemail left" name="voicemailLeft" options={['No', 'Yes']} />}
      {outcome === 'Wrong number' && <Field label="Replacement phone (optional)" name="replacementPhone" type="tel" required={false} />}
      {outcome === 'Gatekeeper block' && (
        <>
          <Field label="Gatekeeper name" name="gatekeeperName" />
          <Field label="Proposed follow-up (optional)" name="followUpAt" type="datetime-local" required={false} />
          <Field label="Additional phone (optional)" name="replacementPhone" type="tel" required={false} />
        </>
      )}
      {outcome === 'Do not call' && <SelectField label="Reason" name="reason" options={['Customer said do not call', 'Requested removal']} />}
      {outcome === 'Not interested' && (
        <>
          <SelectField label="Reason" name="reason" options={NOT_INTERESTED_REASONS} />
          <SelectField label="Recontact" name="recontact" options={RECONTACT} />
        </>
      )}
      {outcome === 'Callback' && (
        <>
          <Field label="Callback (your local time)" name="followUpAt" type="datetime-local" />
          <Field label="Callback reason" name="reason" />
          <SelectField label="Contact person" name="contactPerson" options={['Provider', 'Manager', 'Front desk', 'Other']} />
        </>
      )}
      {outcome === 'Showing interest' && (
        <>
          <Field label="Follow-up (your local time)" name="followUpAt" type="datetime-local" />
          <CheckboxGroup legend="Interested services" name="services" options={BDE_SERVICES} />
        </>
      )}
      {outcome === 'Appointment scheduled' && (
        <>
          <Field label="Provider email" name="email" type="email" defaultValue={lead.email || ''} />
          <Field label="Meeting (your local time)" name="meetingAt" type="datetime-local" />
          <Field label="Meeting link" name="meetingLink" type="url" />
          <CheckboxGroup legend="Services" name="services" options={BDE_SERVICES} />
          <ParticipantsField />
        </>
      )}
      <TextAreaField label={outcome === 'Gatekeeper block' ? 'What did the gatekeeper say?' : 'Call note'} maxLength={1200} />
    </>
  );
}

/** Record a call on a real lead: POST /leads/:id/dispositions. */
export default function ApiDispositionModal({ id, onClose, open }) {
  const detail = useLeadDetailStore((s) => (s.detail?.lead.id === id ? s.detail : null));
  const error = useLeadDetailStore((s) => s.error);
  const openLead = useLeadDetailStore((s) => s.openLead);
  const record = useLeadDetailStore((s) => s.recordDisposition);
  const [outcome, setOutcome] = useState(CALL_OUTCOMES[0]);

  useEffect(() => { openLead(id, { silent: true }); }, [id, openLead]);

  if (!detail) {
    return (
      <Modal title="Record disposition" onClose={onClose}>
        {error ? <ErrorBanner message={error} onRetry={() => openLead(id)} /> : <p role="status" className="py-4 text-muted">Loading…</p>}
      </Modal>
    );
  }

  const lead = detail.lead;
  const callable = (lead.phones || []).filter((p) => p.ok !== false);
  if (!callable.length) {
    // no callable number: send the rep to add a contact first
    return (
      <Modal title="Record disposition" onClose={onClose}>
        <p className="my-2 text-danger">{lead.name} has no callable phone. Add a callable phone first.</p>
        <div className="flex gap-3">
          <Button variant="primary" onClick={() => open('apiContact', id)}>Add contact</Button>
          <Button onClick={() => open('lead', id)}>Back to lead</Button>
        </div>
      </Modal>
    );
  }

  const refreshAll = () => {
    useMyLeadsStore.getState().fetch();
    useFollowUpsStore.getState().fetch();
  };

  const onSubmit = async (p) => {
    try {
      const data = await record(id, buildDispositionBody(outcome, p));
      if (data.lead.released) {
        // Do not call / Not interested: the lead has left My Leads, so leave the lead dialog too
        useLeadDetailStore.getState().close();
        showToast('Disposition saved. The lead was released from your list.');
        onClose();
      } else {
        showToast('Disposition saved.');
        open('lead', id); // show the updated stage and history
      }
      return false; // we already closed / navigated
    } catch (err) {
      if (err.code === 'NOT_OWNER') {
        showToast(err.message || 'This lead is no longer yours.');
        useLeadDetailStore.getState().close();
        refreshAll();
        onClose();
        return false;
      }
      if (err.code === 'LEAD_CHANGED') {
        openLead(id, { silent: true });
        refreshAll();
        throw Error('This lead changed while you were editing. It was refreshed, please review and try again.');
      }
      if (err.code === 'NOT_FOUND') throw Error(friendlyError(err));
      throw err; // 422 details -> under their fields; NO_CALLABLE_PHONE -> form-level
    }
  };

  return (
    <FormModal
      title="Record disposition"
      subtitle={lead.name}
      submitLabel="Save disposition"
      successMessage=""
      arrays={['phones', 'services', 'participants']}
      onClose={onClose}
      onBack={() => open('lead', id)}
      onSubmit={onSubmit}
    >
      <SelectField label="Call outcome" name="outcome" options={CALL_OUTCOMES} onChange={setOutcome} />
      <OutcomeFields key={outcome} lead={lead} callable={callable} outcome={outcome} />
    </FormModal>
  );
}
