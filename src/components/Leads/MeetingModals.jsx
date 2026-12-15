import { useEffect, useState } from 'react';
import { Modal, FormModal, Field, SelectField, TextAreaField, CheckboxGroup, KeyValueList, ErrorBanner, Button } from '../shared';
import { useMeetingsStore } from '../../store/features/meetings/useMeetingsStore';
import { useLeadDetailStore } from '../../store/features/leads/useLeadDetailStore';
import { useMembersPicker } from '../../store/features/team/useMembersStore';
import { useAdminClientsStore } from '../../store/features/clients/useClientsStore';
import { adminLeadsRequest } from '../../store/features/leads/leadsFns';
import { friendlyError } from '../../store/features/leads/errors';
import { ACTION_LABELS, CONFIRM_CHANNELS, MEETING_RESULTS, RESULT_NEEDS_FOLLOW_UP } from '../../store/features/meetings/meetingsFns';
import { BDE_SERVICES } from '../../utils/data';
import { fmtLocal, money } from '../../utils/utils';
import { toIso } from './leadUtils';

/** Options of the "Next action" dropdown. Sales: straight from allowedActions. Admin: the old status labels mapped to actions. */
const ADMIN_CONFIRM = { 'Confirmed by phone': 'Phone confirmation', 'Confirmed by email': 'Email reply', 'Calendar accepted': 'Calendar invite accepted' };
const ADMIN_RESULTS = MEETING_RESULTS.filter((r) => r !== 'Not interested');

function buildOptions(allowed, admin) {
  const opts = [];
  allowed.forEach((a) => {
    if (!admin) return opts.push({ label: ACTION_LABELS[a], action: a });
    if (a === 'confirm') Object.entries(ADMIN_CONFIRM).forEach(([label, channel]) => opts.push({ label, action: a, channel }));
    else if (a === 'reschedule') opts.push({ label: 'Rescheduled', action: a });
    else if (a === 'no_show') opts.push({ label: 'No-show', action: a });
    else if (a === 'record_outcome') ADMIN_RESULTS.forEach((r) => opts.push({ label: r, action: a, result: r }));
    else opts.push({ label: ACTION_LABELS[a], action: a });
  });
  return opts;
}

/** Form values -> POST /meetings/:id/actions body (the input names are the API field names). */
export function buildActionBody(opt, p) {
  const body = { action: opt.action, note: (p.note || '').trim() };
  if (opt.action === 'confirm') body.channel = opt.channel || p.channel;
  if (opt.action === 'reschedule') Object.assign(body, { newTime: toIso(p.newTime), reason: (p.reason || '').trim() });
  if (opt.action === 'record_outcome') {
    body.result = opt.result || p.result;
    if (RESULT_NEEDS_FOLLOW_UP.includes(body.result)) body.followUpAt = toIso(p.followUpAt);
  }
  return body;
}

/** Manage a meeting (sales and company admin). `id` = meeting id. */
export function ApiMeetingModal({ id, admin = false, onClose, onBack }) {
  const getMeeting = useMeetingsStore((s) => s.getMeeting);
  const act = useMeetingsStore((s) => s.act);
  const [state, setState] = useState({ meeting: null, error: '' });
  const [sel, setSel] = useState('');
  const [result, setResult] = useState(MEETING_RESULTS[0]);

  const load = () =>
    getMeeting(id)
      .then((meeting) => setState({ meeting, error: '' }))
      .catch((err) => setState({ meeting: null, error: friendlyError(err) }));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const { meeting: m, error } = state;
  if (!m) {
    return (
      <Modal title="Manage meeting" onClose={onClose}>
        {error ? <ErrorBanner message={error} onRetry={load} /> : <p role="status" className="py-4 text-muted">Loading…</p>}
      </Modal>
    );
  }

  const options = buildOptions(m.allowedActions || [], admin);
  const opt = options.find((o) => o.label === sel) || options[0];

  const info = (
    <KeyValueList
      items={{
        Provider: m.lead?.name,
        'Meeting time': fmtLocal(m.scheduledAt),
        'Meeting link': m.link,
        'Provider email': m.providerEmail,
        Services: (m.services || []).join(', '),
        'Meeting participants': (m.participants || []).map((u) => u.name).join(', '),
        Status: m.status,
        'Lead stage': m.leadStage,
        'Confirmed via': m.confirmationChannel,
        'Previous times': (m.previousTimes || []).map(fmtLocal).join(' / '),
        'Meeting comment': m.comment,
      }}
    />
  );

  if (!opt) {
    return (
      <Modal title="Manage meeting" onClose={onClose}>
        {info}
        <p className="my-3 text-muted">No further action is available for this meeting.</p>
        {onBack && <Button onClick={onBack}>Back to lead</Button>}
      </Modal>
    );
  }

  const onSubmit = async (p) => {
    try {
      const data = await act(id, buildActionBody(opt, p));
      if (!data.lead.owner) useLeadDetailStore.getState().close(); // "Not interested" released the lead
      return data;
    } catch (err) {
      if (err.code === 'LEAD_CHANGED' || err.reasonCode === 'INVALID_STATE') {
        await load();
        throw Error(err.code === 'LEAD_CHANGED' ? 'This lead changed meanwhile. The meeting was refreshed, please try again.' : 'That action is no longer available. The meeting was refreshed.');
      }
      throw err; // 422 details land under channel / newTime / reason / result / followUpAt / note
    }
  };

  return (
    <FormModal
      title="Manage meeting"
      subtitle={m.lead?.name}
      submitLabel="Save update"
      successMessage={(d) => (d?.lead?.owner ? 'Meeting updated.' : 'Meeting updated. The lead was released.')}
      onClose={onClose}
      onBack={onBack}
      onSubmit={onSubmit}
    >
      {info}
      <SelectField label={admin ? 'Update' : 'Next action'} name="step" options={options.map((o) => o.label)} onChange={setSel} />
      <div key={opt.label}>
        {opt.action === 'confirm' && !admin && <SelectField label="Confirmation channel" name="channel" options={CONFIRM_CHANNELS} />}
        {opt.action === 'reschedule' && (
          <>
            <Field label="New meeting time (your local time)" name="newTime" type="datetime-local" />
            <Field label="Reason" name="reason" maxLength={200} />
          </>
        )}
        {opt.action === 'record_outcome' && !admin && <SelectField label="Meeting outcome" name="result" options={MEETING_RESULTS} onChange={setResult} />}
        {opt.action === 'record_outcome' && RESULT_NEEDS_FOLLOW_UP.includes(admin ? opt.result : result) && (
          <Field label={(admin ? opt.result : result) === 'Follow-up required' ? 'Follow-up (your local time)' : 'Additional meeting (your local time)'} name="followUpAt" type="datetime-local" />
        )}
        <TextAreaField label="Comment" maxLength={1200} />
      </div>
    </FormModal>
  );
}

/** Company admin: POST /meetings. Eligible leads come from GET /admin/leads (owned, not closed, no meeting in the loaded list). */
export function ApiNewMeetingModal({ onClose }) {
  const create = useMeetingsStore((s) => s.create);
  const meetings = useMeetingsStore((s) => s.items);
  const { members } = useMembersPicker();
  const [leads, setLeads] = useState({ items: null, error: '' });

  useEffect(() => {
    adminLeadsRequest({ limit: 100 })
      .then(({ data }) => setLeads({ items: data, error: '' }))
      .catch((err) => setLeads({ items: [], error: friendlyError(err) }));
  }, []);

  const taken = new Set(meetings.map((m) => m.leadId));
  const eligible = (leads.items || []).filter((l) => l.owner && !l.protected && !taken.has(l.id));

  return (
    <FormModal
      title="Schedule appointment"
      submitLabel="Schedule meeting"
      successMessage="Meeting scheduled."
      arrays={['participants']}
      onClose={onClose}
      onSubmit={(p) =>
        create({
          leadId: p.leadId,
          providerEmail: p.providerEmail.trim(),
          scheduledAt: toIso(p.scheduledAt),
          link: p.link.trim(),
          service: p.service,
          ...(p.participants?.length ? { participants: p.participants } : {}),
          note: p.note.trim(),
        })
      }
    >
      <SelectField
        label="Provider"
        name="leadId"
        placeholder={leads.items ? 'Select provider' : 'Loading…'}
        options={eligible.map((l) => ({ value: l.id, label: `${l.name} · ${l.owner.name}` }))}
      />
      {leads.error && <p className="text-danger">Could not load leads: {leads.error}</p>}
      <Field label="Provider email" name="providerEmail" type="email" />
      <Field label="Meeting time (your local time)" name="scheduledAt" type="datetime-local" />
      <Field label="Meeting URL" name="link" type="url" />
      <SelectField label="Service" name="service" options={BDE_SERVICES} />
      <CheckboxGroup legend="Participants (optional)" name="participants" options={members.map((m) => ({ value: m.id, label: m.name }))} />
      <TextAreaField label="Meeting notes" maxLength={1200} />
    </FormModal>
  );
}

/** Company admin: POST /admin/clients/:id/advance. `id` = client id; the button label (nextStep) comes from the API. */
export function ApiFinanceModal({ id, onClose }) {
  const client = useAdminClientsStore((s) => s.items.find((c) => c.id === id));
  const advance = useAdminClientsStore((s) => s.advance);
  if (!client) return null;
  const step = client.nextStep;
  return (
    <FormModal
      title={step}
      subtitle={client.lead.name}
      submitLabel="Record action"
      successMessage="Step recorded."
      onClose={onClose}
      onSubmit={(p) =>
        advance(id, {
          note: p.note.trim(),
          ...(step === 'Send invoice' ? { amount: Number(p.amount) } : {}),
          ...(step === 'Send invoice' && p.dueDate ? { dueDate: p.dueDate } : {}),
        })
      }
    >
      <KeyValueList items={{ Client: client.lead.name, 'BAA signed': fmtLocal(client.signedAt), 'Invoice amount': client.invoice ? money(client.invoice.amount) : '—' }} />
      {step === 'Send invoice' && (
        <>
          <Field label="Invoice amount (USD)" name="amount" type="number" min="0.01" step="0.01" />
          <Field label="Due date (optional)" name="dueDate" type="date" required={false} />
        </>
      )}
      <TextAreaField label="Internal note" maxLength={1200} />
      <p className="my-2 text-muted">Records the step in the ledger. Document delivery is external.</p>
    </FormModal>
  );
}
