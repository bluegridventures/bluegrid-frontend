import { Panel, Table, Button, FilterDropdown } from '../shared';
import { SORT_OPTIONS } from '../../store/features/dashboard/dashboardFns';

/** Rows come sorted from GET /admin/dashboard (agentPerformance). Changing the sort re-requests with sortBy. */
export default function AgentPerformance({ rows, sortBy, onSort, onOpenAgent }) {
  return (
    <Panel title="Agent performance" actions={<FilterDropdown label="Sort agents by metric" value={sortBy} onChange={onSort} options={SORT_OPTIONS} />}>
      <Table
        columns={[
          { header: 'Team member', cell: (r) => <Button variant="link" onClick={() => onOpenAgent(r.userId)}>{r.name}</Button> },
          { header: 'Dials', cell: (r) => r.dials },
          { header: 'Connected', cell: (r) => r.connected },
          { header: 'Appointments', cell: (r) => r.appointments },
          { header: 'BAA sent', cell: (r) => r.baaSent },
          { header: 'Clients achieved', cell: (r) => r.clientsAchieved },
          { header: 'Active leads', cell: (r) => r.activeLeads },
          { header: 'Missed', cell: (r) => r.missed },
        ]}
        rows={rows}
        rowKey={(r) => r.userId}
      />
    </Panel>
  );
}
