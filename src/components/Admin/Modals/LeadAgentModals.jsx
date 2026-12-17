import { useEffect } from 'react';
import { Modal, Button, Table, StatusBadge, ProviderCell, KeyValueList, ErrorBanner } from '../../shared';
import AuditTable from '../AuditTable';
import { useAdminStore } from '../../../store/features/admin/useAdminStore';
import { isFixed } from '../../../store/features/admin/adminFns';
import { useTeamStore } from '../../../store/features/team/useTeamStore';
import { useAuthStore } from '../../../store/features/auth/useAuthStore';
import { useTeamProfileStore } from '../../../store/features/dashboard/useDashboardStores';
import { ROLE_LABELS } from '../../../store/constant';
import { agentName, countEvents, fmtDate, fmtZone } from '../../../utils/utils';

export function LeadDetailModal({ id, onClose, open }) {
  const { leads, agents, events, zone } = useAdminStore();
  const l = leads.find((x) => x.id === Number(id));
  if (!l) return null;
  return (
    <Modal title={l.name} onClose={onClose}>
      <KeyValueList
        items={{
          NPI: l.npi,
          Specialty: l.specialty,
          'Practice phone': l.phone,
          State: l.state,
          Score: l.score,
          Owner: agentName(agents, l.owner),
          Stage: l.stage,
          'Next follow-up': fmtZone(l.due, zone),
        }}
      />
      {!isFixed(l) && <Button className="mt-3" onClick={() => open('assign', l.id)}>Reassign lead</Button>}
      <h3 className="mt-4 text-[15px] font-semibold">Lead history</h3>
      <AuditTable events={events.filter((e) => e.lead === l.id)} />
    </Modal>
  );
}

/** Team member profile: GET /admin/team/:id/profile (user, stats, assigned leads, activity, recent calls). */
export function AgentDetailModal({ id, onClose, open }) {
  const { data: p, error, isLoading, open: openProfile, load } = useTeamProfileStore();
  const member = useTeamStore((s) => s.members.find((x) => x.id === id));
  const zone = useAuthStore((s) => s.user?.tenant?.timezone);
  useEffect(() => { openProfile(id); }, [id, openProfile]);

  if (!p || p.user.id !== id) {
    return (
      <Modal title="Team member" onClose={onClose}>
        {error ? <ErrorBanner message={error} onRetry={load} /> : <p role="status" className="py-4 text-muted">{isLoading ? 'Loading…' : ''}</p>}
      </Modal>
    );
  }
  const u = p.user;
  const lead = (l) => (l ? <ProviderCell name={l.name} npi={l.npi} onClick={() => open('lead', l.id)} /> : '—');
  return (
    <Modal title={u.name} onClose={onClose}>
      <KeyValueList
        items={{
          'Work email': u.email,
          Phone: u.phone,
          Role: ROLE_LABELS[u.role] || u.role,
          Status: u.status,
          'Hourly claim limit': u.claimLimitPerHour,
          'Last login': u.lastLoginAt ? fmtDate(u.lastLoginAt) : '',
          'All-time dials': p.stats.allTimeDials,
          'Connected calls': p.stats.connectedCalls,
        }}
      />
      {member && member.status !== 'Revoked' && <Button className="mt-3" onClick={() => open('editAgent', member.id)}>Edit profile</Button>}
      <h3 className="mt-4 text-[15px] font-semibold">Assigned leads</h3>
      <Table
        columns={[
          { header: 'Provider', cell: lead },
          { header: 'Stage', cell: (l) => <StatusBadge label={l.stage} /> },
        ]}
        rows={p.assignedLeads}
        rowKey={(l) => l.id}
        empty="No assigned leads."
      />
      <h3 className="mt-4 text-[15px] font-semibold">Activity</h3>
      <Table
        columns={[
          { header: 'Time', cell: (e) => fmtZone(e.at, zone) },
          { header: 'Provider', cell: (e) => lead(e.lead) },
          { header: 'Activity', key: 'type' },
          { header: 'Details', key: 'note' },
        ]}
        rows={p.activity}
        rowKey={(e) => e.id}
        empty="No activity yet."
      />
      <h3 className="mt-4 text-[15px] font-semibold">Recent calls</h3>
      <Table
        columns={[
          { header: 'Time', cell: (c) => fmtZone(c.at, zone) },
          { header: 'Provider', cell: (c) => lead(c.lead) },
          { header: 'Outcome', key: 'outcome' },
          { header: 'Connected', cell: (c) => (c.connected ? 'Yes' : 'No') },
          { header: 'Phone', key: 'phone' },
        ]}
        rows={p.recentCalls}
        rowKey={(c) => c.id}
        empty="No calls yet."
      />
    </Modal>
  );
}
