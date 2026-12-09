import { useEffect, useState } from 'react';
import { Modal, FormModal, Table, SelectField, TextAreaField, ErrorBanner } from '../../shared';
import { useAdminLeadsStore } from '../../../store/features/leads/useAdminLeadsStore';
import { useMembersPicker } from '../../../store/features/team/useMembersStore';
import { describeReassign, skipReason } from '../../../store/features/transfers/transfersFns';
import { friendlyError } from '../../../store/features/leads/errors';

/**
 * Preview (POST /admin/leads/reassign/preview) then confirm (POST /admin/leads/reassign).
 * `ids` = lead ids (strings). `onDone` runs after a successful reassignment (e.g. to clear the page selection).
 */
export default function ApiReassignModal({ ids, onClose, onDone }) {
  const preview = useAdminLeadsStore((s) => s.previewReassign);
  const reassign = useAdminLeadsStore((s) => s.reassign);
  const { members, isLoading: membersLoading, error: membersError } = useMembersPicker();
  const [state, setState] = useState({ loading: true, error: '', data: null });

  const load = () => {
    setState({ loading: true, error: '', data: null });
    preview(ids)
      .then((data) => setState({ loading: false, error: '', data }))
      .catch((err) => setState({ loading: false, error: friendlyError(err), data: null }));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.loading || state.error) {
    return (
      <Modal title="Preview reassignment" onClose={onClose}>
        {state.error ? <ErrorBanner message={state.error} onRetry={load} /> : <p role="status" className="py-4 text-muted">Loading preview…</p>}
      </Modal>
    );
  }

  const { eligible, ineligible } = state.data;

  const onSubmit = async (p) => {
    try {
      return await reassign({ leadIds: eligible.map((l) => l.id), newOwnerId: p.newOwnerId, reason: p.reason.trim() });
    } catch (err) {
      const lead = (err.details || []).find((d) => d.field === 'leadIds');
      if (lead) throw Error(lead.message);
      throw err; // newOwnerId / reason details land under their fields
    }
  };

  return (
    <FormModal
      title="Preview reassignment"
      submitLabel="Confirm reassignment"
      submitDisabled={!eligible.length}
      successMessage={describeReassign}
      onClose={onClose}
      onSubmit={async (p) => {
        const data = await onSubmit(p);
        onDone?.();
        return data;
      }}
    >
      <Table
        columns={[
          { header: 'Provider', key: 'name' },
          { header: 'Current owner', cell: (l) => l.currentOwner?.name || 'Unassigned' },
          { header: 'Stage', key: 'stage' },
        ]}
        rows={eligible}
        rowKey={(l) => l.id}
        empty="No eligible leads."
      />
      {ineligible.length > 0 && (
        <p role="status" className="my-2 text-muted">
          {ineligible.length} not eligible: {ineligible.map((l) => `${l.name || l.id} (${skipReason(l.reasonCode)})`).join(', ')}
        </p>
      )}
      <SelectField
        label="New owner"
        name="newOwnerId"
        placeholder={membersLoading && !members.length ? 'Loading team…' : 'Select team member'}
        options={members.map((m) => ({ value: m.id, label: m.name }))}
      />
      {membersError && <p className="text-danger">Could not load team members: {membersError}</p>}
      <TextAreaField label="Reason" name="reason" maxLength={1200} />
    </FormModal>
  );
}
