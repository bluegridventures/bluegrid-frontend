import { useEffect, useState } from 'react';
import { Modal, FormModal, Field, SelectField, FormRow, KeyValueList, ErrorBanner } from '../shared';
import {
  useCompanyOptionsStore, usePlansStore, usePlatformSettingsStore, useTenantsStore, useLedgerStore,
} from '../../store/features/platform/usePlatformStores';
import { LEDGER_KINDS, TENANT_STATUSES } from '../../store/features/platform/platformFns';
import { friendlyError } from '../../store/features/leads/errors';

/** Only the fields whose value changed (PATCH is partial). */
const changed = (next, prev) => Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== prev[k]));

/** Server conflicts that belong under a specific input (the input `name` is the API field name). */
const withField = (err, map) => {
  const field = map[err.code] || map[err.reasonCode];
  if (field) err.fieldErrors = { [field]: err.message };
  return err;
};

/** Create (no id) or manage (id) a company: POST / PATCH /platform/tenants. */
export function ApiTenantModal({ id, onClose }) {
  const tenants = useTenantsStore();
  const { data: plans, hasLoaded: plansLoaded, load: loadPlans } = usePlansStore();
  const [state, setState] = useState({ tenant: null, error: '' });
  useEffect(() => { if (!plansLoaded) loadPlans(); }, [plansLoaded, loadPlans]);

  const load = () => {
    if (!id) return;
    tenants.getTenant(id)
      .then((tenant) => setState({ tenant, error: '' }))
      .catch((err) => setState({ tenant: null, error: friendlyError(err) }));
  };
  useEffect(load, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const t = state.tenant;
  if (id && !t) {
    return (
      <Modal title="Manage company" onClose={onClose}>
        {state.error ? <ErrorBanner message={state.error} onRetry={load} /> : <p role="status" className="py-4 text-muted">Loading…</p>}
      </Modal>
    );
  }

  const onSubmit = async (p) => {
    const next = {
      name: p.name.trim(), slug: p.slug.trim(), billingEmail: p.billingEmail.trim(), planId: p.planId, status: p.status,
      seatLimit: Number(p.seatLimit), storageLimitGb: Number(p.storageLimitGb), monthlyImportLimit: Number(p.monthlyImportLimit),
    };
    try {
      if (!t) return await tenants.create({ ...next, ...(p.adminName?.trim() ? { adminName: p.adminName.trim() } : {}) });
      const body = changed(next, { ...t, planId: t.plan?.id });
      if (!Object.keys(body).length) throw Error('No changes to save.');
      return await tenants.update(t.id, body);
    } catch (err) {
      throw withField(err, { DUPLICATE_SLUG: 'slug', DUPLICATE_EMAIL: 'billingEmail', SEAT_LIMIT_BELOW_USAGE: 'seatLimit' });
    }
  };

  return (
    <FormModal
      title={t ? 'Manage company' : 'Create company'}
      submitLabel={t ? 'Save changes' : 'Create company'}
      successMessage={(r) => (r?.invite ? `Company created. Invite sent to ${r.invite.email}.` : 'Company updated.')}
      onClose={onClose}
      onSubmit={onSubmit}
    >
      {t && (
        <KeyValueList
          items={{
            'Lead count': t.leadCount,
            'Seats used': `${t.seatsUsed} / ${t.seatLimit}`,
            'Company admin': t.admin ? `${t.admin.name} · ${t.admin.email} (${t.admin.status})` : 'None yet',
          }}
        />
      )}
      <Field label="Company name" name="name" defaultValue={t?.name} maxLength={120} />
      <Field label="Workspace slug" name="slug" defaultValue={t?.slug} pattern="[a-z0-9\-]+" />
      <Field label="Billing contact" name="billingEmail" type="email" defaultValue={t?.billingEmail} />
      {!t && <Field label="Company admin name (optional)" name="adminName" required={false} />}
      <FormRow>
        <SelectField
          label="Plan"
          name="planId"
          placeholder={plansLoaded ? 'Select plan' : 'Loading plans…'}
          options={(plans || []).map((p) => ({ value: p.id, label: p.name }))}
          defaultValue={t?.plan?.id}
        />
        <SelectField label="Account status" name="status" options={TENANT_STATUSES} defaultValue={t?.status || 'Trial'} />
        <Field label="Seat limit" name="seatLimit" type="number" defaultValue={t?.seatLimit ?? 5} min="1" />
        <Field label="Storage limit (GB)" name="storageLimitGb" type="number" defaultValue={t?.storageLimitGb ?? 10} min="1" />
        <Field label="Monthly import limit" name="monthlyImportLimit" type="number" defaultValue={t?.monthlyImportLimit ?? 4} min="1" />
      </FormRow>
      {!t && <p className="my-2 text-muted">The first company admin is invited at the billing contact address.</p>}
    </FormModal>
  );
}

/** Create (id '') or edit (plan id): POST / PATCH /platform/plans. */
export function ApiPlanModal({ id, onClose }) {
  const { data: plans, create, update } = usePlansStore();
  const plan = id ? (plans || []).find((p) => p.id === id) : null;
  if (id && !plan) return null;

  const onSubmit = async (v) => {
    const next = { name: v.name.trim(), setupFee: Number(v.setupFee), monthlyFee: Number(v.monthlyFee) };
    try {
      if (!plan) return await create(next);
      const body = changed(next, plan);
      if (!Object.keys(body).length) throw Error('No changes to save.');
      return await update(plan.id, body);
    } catch (err) {
      throw withField(err, { DUPLICATE_NAME: 'name' });
    }
  };

  return (
    <FormModal title={plan ? 'Edit plan' : 'Create plan'} successMessage={plan ? 'Plan updated.' : 'Plan created.'} onClose={onClose} onSubmit={onSubmit}>
      <Field label="Plan name" name="name" defaultValue={plan?.name} maxLength={80} />
      <Field label="Setup fee (USD)" name="setupFee" type="number" defaultValue={plan?.setupFee ?? 0} min="0" step=".01" />
      <Field label="Monthly fee (USD)" name="monthlyFee" type="number" defaultValue={plan?.monthlyFee ?? 0} min="0" step=".01" />
    </FormModal>
  );
}

/** POST /platform/ledger. Companies come from GET /platform/tenants. */
export function ApiLedgerModal({ onClose }) {
  const { items, hasLoaded, load } = useCompanyOptionsStore();
  const create = useLedgerStore((s) => s.create);
  useEffect(() => { load(); }, [load]);
  return (
    <FormModal
      title="Record subscription entry"
      successMessage="Entry recorded."
      onClose={onClose}
      onSubmit={(p) => create({ tenantId: p.tenantId, kind: p.kind, amount: Number(p.amount), reference: p.reference.trim() })}
    >
      <SelectField
        label="Company"
        name="tenantId"
        placeholder={hasLoaded ? 'Select company' : 'Loading companies…'}
        options={items.map((t) => ({ value: t.id, label: t.name }))}
      />
      <SelectField label="Charge type" name="kind" options={LEDGER_KINDS} />
      <Field label="Amount (USD)" name="amount" type="number" min=".01" step=".01" />
      <Field label="Payment reference" name="reference" maxLength={120} />
    </FormModal>
  );
}

/** PATCH /platform/settings { displayName }. */
export function ApiPlatformSettingsModal({ onClose }) {
  const { data, save } = usePlatformSettingsStore();
  if (!data) return null;
  return (
    <FormModal title="Platform settings" successMessage="Settings saved." onClose={onClose} onSubmit={(p) => save({ displayName: p.displayName.trim() })}>
      <Field label="Display name" name="displayName" defaultValue={data.displayName} maxLength={120} />
    </FormModal>
  );
}
