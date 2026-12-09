import { FormModal, TextAreaField } from '../shared';
import { useIncomingTransfersStore, useAdminTransfersStore } from '../../store/features/transfers/useTransfersStore';

/** POST /transfers/:id/reject (recipient). `id` is the transfer id. */
export function ApiRejectTransferModal({ id, name, onClose }) {
  const reject = useIncomingTransfersStore((s) => s.reject);
  return (
    <FormModal
      title="Reject transfer"
      subtitle={name}
      submitLabel="Reject transfer"
      successMessage="Transfer rejected."
      onClose={onClose}
      onSubmit={(p) => reject(id, { note: p.note.trim() })}
    >
      <TextAreaField label="Reason for rejecting" maxLength={1200} />
    </FormModal>
  );
}

/** POST /admin/transfers/:id/cancel (company admin). */
export function ApiAdminCancelTransferModal({ id, name, onClose }) {
  const cancel = useAdminTransfersStore((s) => s.cancel);
  return (
    <FormModal
      title="Cancel handoff"
      subtitle={name}
      submitLabel="Cancel request"
      successMessage="Transfer cancelled."
      onClose={onClose}
      onSubmit={(p) => cancel(id, { note: p.note.trim() })}
    >
      <TextAreaField label="Reason" maxLength={1200} />
    </FormModal>
  );
}
