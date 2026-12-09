import { useState } from 'react';
import { FormModal, Field, SelectField, TextAreaField, showToast } from '../shared';
import { errorsFromDetails } from '../shared/Modal/FormErrors';
import { useMyLeadsStore } from '../../store/features/leads/useMyLeadsStore';
import { useLeadDetailStore } from '../../store/features/leads/useLeadDetailStore';
import { useMembersPicker } from '../../store/features/team/useMembersStore';

const leadName = (id) => useLeadDetailStore.getState().detail?.lead.name;

/** POST /leads/:id/contacts. Phone needs a source; Email is just the address. */
export function ApiContactModal({ id, onClose, open }) {
  const addContact = useLeadDetailStore((s) => s.addContact);
  const [kind, setKind] = useState('Phone');
  const onSubmit = (p) =>
    addContact(
      id,
      kind === 'Email'
        ? { kind: 'Email', value: p.value.trim() }
        : { kind: 'Phone', value: p.value.trim(), source: p.source.trim(), verified: p.verified },
    );
  return (
    <FormModal
      title="Add sales contact"
      subtitle={leadName(id)}
      submitLabel="Add contact"
      successMessage="Contact added."
      onClose={onClose}
      onBack={() => open('lead', id)}
      onSubmit={onSubmit}
    >
      <SelectField label="Contact type" name="kind" options={['Phone', 'Email']} onChange={setKind} />
      <Field key={kind} label={kind === 'Email' ? 'Email address' : 'Phone number'} name="value" type={kind === 'Email' ? 'email' : 'tel'} />
      {kind === 'Phone' && (
        <>
          <Field label="Source" name="source" maxLength={120} />
          <SelectField label="Verification" name="verified" options={['Unverified', 'Verified professional contact']} />
        </>
      )}
    </FormModal>
  );
}

const renameField = (err, from, to) => {
  // the form uses one team-member select (toUserId); map the share endpoint's `userId` error onto it
  const fields = errorsFromDetails(err.details);
  if (fields[from]) { fields[to] = fields[from]; delete fields[from]; }
  if (Object.keys(fields).length) err.fieldErrors = fields;
  return err;
};

/**
 * "Share read-only" -> POST /leads/:id/share. "Request transfer" -> POST /leads/:id/transfers (reason + note).
 * "Request transfer" is hidden when GET /leads/:id says permissions.canRequestTransfer === false (one is already pending).
 */
export function ApiShareModal({ id, onClose, open }) {
  const shareLead = useLeadDetailStore((s) => s.shareLead);
  const requestTransfer = useLeadDetailStore((s) => s.requestTransfer);
  const canTransfer = useLeadDetailStore((s) => s.detail?.permissions?.canRequestTransfer) !== false;
  const { members, isLoading, error } = useMembersPicker({ excludeSelf: true });
  const operations = canTransfer ? ['Share read-only', 'Request transfer'] : ['Share read-only'];
  const [operation, setOperation] = useState(operations[0]);
  const isTransfer = operation === 'Request transfer';

  const onSubmit = async (p) => {
    try {
      if (isTransfer) return await requestTransfer(id, { toUserId: p.toUserId, reason: p.reason.trim(), note: p.note.trim() });
      return await shareLead(id, { userId: p.toUserId, note: p.note.trim() });
    } catch (err) {
      if (err.code === 'NOT_OWNER') {
        showToast(err.message || 'This lead is no longer yours.');
        useLeadDetailStore.getState().close();
        useMyLeadsStore.getState().fetch();
        onClose();
        return false;
      }
      if (err.code === 'TRANSFER_ALREADY_PENDING') {
        useLeadDetailStore.getState().openLead(id, { silent: true }); // pendingTransfer appears, option hides
        throw Error('A transfer request is already pending for this lead.');
      }
      if (err.reasonCode === 'INVALID_RECIPIENT') err.fieldErrors = { toUserId: err.message };
      throw renameField(err, 'userId', 'toUserId');
    }
  };

  return (
    <FormModal
      title="Transfer or share"
      subtitle={leadName(id)}
      submitLabel="Confirm"
      successMessage={isTransfer ? 'Transfer requested.' : 'Shared read-only.'}
      onClose={onClose}
      onBack={() => open('lead', id)}
      onSubmit={onSubmit}
    >
      <SelectField label="Action" name="operation" options={operations} onChange={setOperation} />
      <SelectField
        label="Team member"
        name="toUserId"
        placeholder={isLoading && !members.length ? 'Loading team…' : 'Select team member'}
        options={members.map((m) => ({ value: m.id, label: m.name }))}
      />
      {error && <p className="text-danger">Could not load team members: {error}</p>}
      {isTransfer && <Field label="Handoff reason" name="reason" maxLength={200} />}
      <TextAreaField label="Note" maxLength={1200} />
    </FormModal>
  );
}
