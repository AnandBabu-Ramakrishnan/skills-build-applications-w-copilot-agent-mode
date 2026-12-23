import { CapabilityCard } from './CapabilityCard.js';

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      path="/api/teams"
      collectionKey="teams"
      emptyMessage="No teams yet."
      renderItem={(team) => {
        const memberCount = Array.isArray(team.members) ? team.members.length : 0;
        return `${String(team.name)} - ${memberCount} members`;
      }}
    />
  );
}
