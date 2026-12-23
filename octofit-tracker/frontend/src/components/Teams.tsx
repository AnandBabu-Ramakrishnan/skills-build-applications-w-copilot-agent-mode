import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

function loadTeams() {
  return getJson<{ teams: Record<string, unknown>[] }>('/api/teams')
    .then(({ teams }) => teams);
}

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      loadItems={loadTeams}
      emptyMessage="No teams yet."
      renderItem={(team) => {
        const memberCount = Array.isArray(team.members) ? team.members.length : 0;
        return `${String(team.name)} - ${memberCount} members`;
      }}
    />
  );
}
