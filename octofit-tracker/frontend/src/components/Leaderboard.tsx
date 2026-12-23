import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

function loadLeaderboard() {
  return getJson<{ leaderboard: Record<string, unknown>[] }>('/api/leaderboard')
    .then(({ leaderboard }) => leaderboard);
}

export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      loadItems={loadLeaderboard}
      emptyMessage="No leaderboard scores yet."
      renderItem={(entry) => `#${String(entry.rank)} ${String(entry.teamName)} - ${String(entry.totalPoints)} points`}
    />
  );
}
