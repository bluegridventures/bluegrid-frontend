import { FormModal, Field, TextAreaField } from '../shared';
import { useFollowUpsStore } from '../../store/features/followups/useFollowUpsStore';
import { toIso } from './leadUtils';

/** POST /follow-ups/:id/reschedule. `id` is the follow-up id. */
export function ApiRescheduleModal({ id, name, onClose }) {
  const reschedule = useFollowUpsStore((s) => s.reschedule);
  return (
    <FormModal
      title="Reschedule follow-up"
      subtitle={name}
      submitLabel="Reschedule"
      successMessage="Follow-up rescheduled."
      onClose={onClose}
      onSubmit={(p) => reschedule(id, { dueAt: toIso(p.dueAt), note: p.note.trim() })}
    >
      <Field label="New follow-up (your local time)" name="dueAt" type="datetime-local" />
      <TextAreaField label="Reason for rescheduling" maxLength={1200} />
    </FormModal>
  );
}

/** POST /follow-ups/:id/complete. */
export function ApiCompleteModal({ id, name, onClose }) {
  const complete = useFollowUpsStore((s) => s.complete);
  return (
    <FormModal
      title="Complete follow-up"
      subtitle={name}
      submitLabel="Mark complete"
      successMessage="Follow-up completed."
      onClose={onClose}
      onSubmit={(p) => complete(id, { note: p.note.trim() })}
    >
      <TextAreaField label="Completion note" maxLength={1200} />
    </FormModal>
  );
}
